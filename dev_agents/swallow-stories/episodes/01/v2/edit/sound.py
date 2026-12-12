"""EP01 — dialogue, plucked music, comic cues. Python stdlib and ffmpeg."""
import json, math, array, sys, random, subprocess, wave, pathlib
from math import sin, exp, pi
here = pathlib.Path(__file__).resolve().parent
tmp = pathlib.Path(sys.argv[1])
tmp.mkdir(parents=True, exist_ok=True)
seq = json.loads((here/'timing.json').read_text())
sr = 48000
n = 30*sr
dialog = array.array('f',[0])*n
score = array.array('f',[0])*n
fx = array.array('f',[0])*n
rng = random.Random(707)
starts = []
frame = 0
for i, shot in enumerate(seq):
    starts.append(frame/30)
    dur = shot['frames']/30
    if not shot['take']:
        frame += shot['frames']
        continue
    a,b = shot['take']
    pitch = [1.036,1.045,1.0,1.0,1.0,1.005,1.0,1.0,1.012,.986,.985,.985,1.01][i]
    rate = max(.96,(b-a+.052)/(dur-(.23 if i in (6,12) else .17)))
    chain = (f"asetrate={round(22050*pitch)},aresample={sr},atempo={rate/pitch:.6f},"
             "highpass=f=92,equalizer=f=3300:t=q:w=1.5:g=-1.8,acompressor=threshold=0.09:ratio=2.4:attack=6:release=90")
    samples = array.array('f',subprocess.check_output(['ffmpeg','-v','error','-ss',str(max(0,a-.038)),'-to',str(b+.044),
            '-i',str(here/'bell.aiff'),'-af',chain,'-ac','1','-ar',str(sr),'-f','f32le','-']))
    start = int(sr*(starts[i]+(.075 if i!=11 else .105)))
    gain = min(.59/max(abs(s) for s in samples),.117/(sum(s*s for s in samples)/len(samples))**.5)
    for k,x in enumerate(samples):
        if start+k>=n: break
        dialog[start+k] += gain*x*min(1,k/230,(len(samples)-1-k)/560)
    print('Shot',i+1,'speech ends at',round((start+len(samples))/sr,2),'cut at',round(starts[i]+dur,2))
    frame += shot['frames']
assert frame == 900
def pluck(t,midi,amp,length=.31,chime=False):
    freq = 440*2**((midi-69)/12)
    h = round(t*sr)
    for j in range(min(round(length*sr),n-h)):
        s=j/sr
        p=2*pi*s*freq
        env=amp*min(1,s/.004)*exp(-4.8*s/length)*min(1,(length-s)*44)
        s1=sin(p)+.27*sin(p*(3.01 if chime else 2.0))+.11*sin(p*(5.04 if chime else 3.0))
        score[h+j]+=env*s1
def swoop(t,f0,f1,amp,d,grit=0,soft=0):
    h=round(t*sr)
    phase=0
    noise=0
    for j in range(min(round(d*sr),n-h)):
        x=j/(sr*d)
        phase+=2*pi*f0/sr*(f1/f0)**x
        noise=.83*noise+.17*rng.uniform(-1,1)
        fx[h+j]+=amp*min(1,x*18)*(1-x)**(1.6-soft)*((1-grit)*(sin(phase)+.15*sin(2*phase))+grit*2.6*noise)
def twotweets(t,amp=.06):
    swoop(t,1240,2130,amp,.092)
    swoop(t+.09,1830,1120,amp*.95,.14)
# Light steps, a 2-pitch front door chime, silence, then a much slower response.
chords=[(48,64,67,72),(45,64,69,72),(41,65,69,72),(43,62,67,71)]
for k in range(60):
    t=k*.246
    if t>15: break
    c=chords[(k//8)%4]
    if k%4==0: pluck(t,c[0],.041,.54)
    if k%4==2:
        for note in c[1:]: pluck(t,note,.015,.28)
    if k%8 in (0,3,5): pluck(t,c[[2,1,3][[0,3,5].index(k%8)]]+12,.027,.37,True)
twotweets(.01,.04)
for j,k in enumerate([81,85,88]):pluck(starts[1]+1.49+j*.087,k,.054,.43,True)
for j in range(3):swoop(starts[2]+j*.14,275,101,.079,.115,.33)
for j,k in enumerate([74,79]):pluck(starts[3]+.19+j*.21,k,.036,.4)
swoop(starts[4],361,114,.071,.41)
for j in range(4):swoop(starts[5]+.18*j,226,92,.066,.106,.4)
# The second bell rings a third lower. Three partials plus a short room reflection.
for lag,hz in [(.055,784),(.42,622.25)]:
    for echo,amp in [(0,.133),(.062,.028)]:
        pos=round(sr*(starts[7]+lag+echo))
        for j in range(round(sr*1.12)):
            t=j/sr
            phase=2*pi*t*hz
            note=sin(phase)+.23*sin(2.006*phase)*exp(-6*t)+.17*sin(3.96*phase)*exp(-10*t)
            fx[pos+j]+=amp*note*min(1,t/.006)*exp(-4.9*t)
for k,t in enumerate([20.3,21.7,22.56,23.54,24.27,25.17,26.06,27.52,28.57,29.13]):
    key=[69,67,65,64,60,64,67,69,64,60][k]
    pluck(t,key,.04,1.12,False)
    pluck(t,key-12,.023,1.23,False)
    if k>3: pluck(t+.09,key+12,.021,.73,True)
# Short stereo reflections are only applied to the music.
for vo,name in [(True,'mix')]:
    with wave.open(str(tmp/(name+'.wav')),'wb') as f:
        f.setparams((2,2,sr,0,'NONE','not compressed'))
        buf=array.array('h')
        for j in range(n):
            env=min(1,(n-j)/3500)
            center = (dialog[j] if vo else 0)+fx[j]+score[j]
            for k in [3500,5240]:
                s=center+(score[j-k]*.217 if j>=k else 0)
                buf.append(round(32000*env*math.tanh(1.45*s)))
        f.writeframes(buf.tobytes())
