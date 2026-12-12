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
def dump(path, data):
    with wave.open(str(path),'wb') as f:
        f.setparams((1,2,sr,0,'NONE','not compressed'))
        f.writeframes(array.array('h',(int(max(-1,min(1,s))*32765) for s in data)).tobytes())
for i, shot in enumerate(seq):
    starts.append(frame/30)
    dur = shot['frames']/30
    a,b = shot['take']
    pitch = [1.115,1.047,1.054,1.0,1.0,1.02,.977,1.01,1.0,1.026,1.0,1.04][i]
    rate = max(.96,(b-a+.052)/(dur-(.31 if i in (2,11) else .20)))
    chain = (f"asetrate={round(22050*pitch)},aresample={sr},atempo={rate/pitch:.6f},"
             "highpass=f=92,equalizer=f=3300:t=q:w=1.5:g=-1.8,acompressor=threshold=0.09:ratio=2.4:attack=6:release=90")
    samples = array.array('f',subprocess.check_output(['ffmpeg','-v','error','-ss',str(max(0,a-.038)),'-to',str(b+.044),
            '-i',str(here/'narration.aiff'),'-af',chain,'-ac','1','-ar',str(sr),'-f','f32le','-']))
    start = int(sr*(starts[i]+(.11 if i!=11 else .13)))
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
# Light original marimba / bass counterpoint. Leave space around the two comic reversals.
chords=[(48,64,67,72),(45,64,69,72),(41,65,69,72),(43,62,67,71)]
for t0,stop,beat in [(0,12.88,.25),(17.43,27.56,.255)]:
    for k in range(55):
        t=t0+k*beat
        if t>stop:break
        chord=chords[(k//8)%4]
        if k%4==0:
            pluck(t,chord[0],.050,.46)
            pluck(t,chord[0]+12,.024,.28)
        if k%4==2:
            for note in chord[1:]:
                pluck(t,note,.016,.2)
        if k%16 in [0,3,5,7,8,10,12,15]:
            motif=[2,0,0,1,0,2,0,3,2,0,1,0,2,0,0,1]
            pluck(t,chord[motif[k%16]]+12,.027 if k%4 else .033,.33,True)
twotweets(.008)
swoop(starts[1]-.05,380,800,.068,.145)
for j,key in enumerate([84,88,91,96]):pluck(starts[2]+1.72+j*.082,key,.057,.54,True)
swoop(starts[3],375,115,.093,.34,.02)
for j in [0,.13,.26]:swoop(starts[3]+2.36+j,290,108,.074,.10,.32)
for j,key in enumerate([76,81,84]):pluck(starts[4]+.87+j*.093,key,.043,.62,True)
swoop(starts[5]-.08,900,107,.115,.37,.25)
for offset in [.22,.4,1.72,1.89,2.42]:
    swoop(starts[5]+offset,195,69,.116,.14,.3)
swoop(starts[6],436,185,.087,.43,.04,1)
for j in range(10):
    swoop(starts[7]+j*.192,220 if j%2==0 else 176,63,.095,.135,.55)
swoop(starts[7]+1.65,309,655,.054,.34,.93)
for j,key in enumerate([79,83,86,91]):pluck(starts[8]+.06+j*.094,key,.06,.62,True)
twotweets(starts[9]+.035,.055)
twotweets(starts[9]+1.86,.045)
swoop(starts[11]-.09,645,86,.161,.34,.34)
for x in [.19,.46,1.53,1.76]:
    swoop(starts[11]+x,163,58,.186,.185,.46)
for j,key in enumerate([72,67,60]):pluck(29.43+.112*j,key,.087,.32)
# Short stereo reflections are only applied to the music.
for vo,name in [(True,'full'),(False,'music')]:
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
