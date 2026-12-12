const $ = selector => document.querySelector(selector);
const tones = {
  teal: ['청록','#07695A','#EAF5F2','#DCEAE7'],
  blue: ['파랑','#244BBB','#EFF3FF','#DFE6F6'],
  plum: ['자주','#8A3658','#FBF0F5','#EEE1E7']
};
const params = new URLSearchParams(location.search);
let view = params.get('view') === 'fridge' ? 'fridge' : 'today';
let tone = ['original',...Object.keys(tones)].includes(params.get('tone')) ? params.get('tone') : 'teal';
const before = $('#original iframe');
const after = $('#sample iframe');
const narrow = matchMedia('(max-width: 708px)');
const files = {today:'today.html', fridge:'../fridge-directions.html'};
const parts = {};
const palette = key => {
  const [title,accent,tint,rim] = tones[key];
  return {title,colors:{base:'#FFFFFF',ink:'#181B1D',muted:'#5D646B',line:'#E4E8EB',subtle:'#F4F6F7',accent,tint,rim}};
};

function swatch(label, color) {
  return `<li><i style="--color:${color}"></i>${label}<code>${color}</code></li>`;
}
function repaint() {
  if (!narrow.matches && tone === 'original') tone = 'teal';
  const original = tone === 'original';
  const {title,colors} = palette(original ? 'teal' : tone);
  const fridge = view === 'fridge';
  const base = fridge ? '#FCFAF6' : '#FBF8F3';
  const ink = fridge ? '#26241E' : '#1F1B16';
  const set = original ? {base,ink,muted:fridge?'#706F64':'#7A7268',line:fridge?'#E6E5DE':'#ECE6DC',subtle:fridge?'#F1EDE5':'#F3EEE6',accent:fridge?'#68846A':'#A34430'} : colors;
  document.documentElement.style.setProperty('--accent',set.accent);
  for (const el of document.querySelectorAll('[data-tone]')) {
    const key=el.dataset.tone;
    el.style.setProperty('--color',key==='original' ? '#EDDFCC' : tones[key][1]);
    el.setAttribute('aria-pressed',key===tone);
  }
  for (const el of document.querySelectorAll('[data-view]')) el.setAttribute('aria-pressed',el.dataset.view===view);
  $('#base-name').textContent = (fridge ? '선반 시안' : '오늘 한끼') + ' · ' + base;
  $('#name').textContent = original ? '기존' : title;
  $('#accent').textContent = set.accent;
  $('#swatches').innerHTML = [['바탕','base'],['제목과 본문','ink'],['보조 글자','muted'],['구분선','line'],['보조 배경','subtle'],['강조','accent']].map(([label,key])=>swatch(label,set[key])).join('');
  $('#note').textContent = original ? '기존 배색' : fridge
    ? '선반과 찬장은 밝은 회색으로 통일했어요. 기한은 날짜 옆 작은 점으로 구분해요.'
    : '사진과 글자 크기가 같은 색상 견본입니다. 로고와 하단 메뉴, 레시피 링크에 강조색을 썼어요.';
  after.contentWindow.postMessage(original ? {} : colors,'*');
  history.replaceState(null,'',`?view=${view}&tone=${tone}`);
}

async function show() {
  const key = view;
  repaint();
  if (!parts[key]) {
    const [markup,css]=await Promise.all([files[key],'sample.css'].map(async path=>{
      const r=await fetch(path);
      if (!r.ok) throw Error(path);
      return r.text();
    }));
    // Keep each preview isolated from stored family data and the original fridge demo.
    const base=key==='fridge' ? '<base href="../">' : '';
    parts[key]=markup.replace('<head>','<head>'+base).replace('</head>',`<style>${css}</style></head>`)
      .replace('</body>',`<script>
        if(document.querySelector('.direction-tabs')) {
          document.addEventListener('DOMContentLoaded',()=>document.documentElement.classList.add('focus'));
        }
        window.addEventListener('message',event=>{
          if(event.source!==parent)return;
          const root=document.documentElement;
          root.toggleAttribute('data-preview',Boolean(event.data.accent));
          for(const [k,v] of Object.entries(event.data))root.style.setProperty('--preview-'+k,v);
        });
      </script></body>`);
  }
  if (key!==view) return;
  after.onload=repaint;
  before.srcdoc=after.srcdoc=parts[key];
}
document.querySelectorAll('[data-view]').forEach(btn=>btn.onclick=()=>{
  if (btn.dataset.view!==view) { view=btn.dataset.view; show(); }
});
document.querySelectorAll('[data-tone]').forEach(btn=>btn.onclick=()=>{tone=btn.dataset.tone;repaint()});
narrow.addEventListener('change',repaint);
show().catch(()=>{$('#note').textContent='로컬 서버에서 색상 비교 페이지를 열어 주세요.'});
