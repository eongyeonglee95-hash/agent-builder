const symbols = {
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  bag:'<path d="M5.3 7h13.4l1.4 13.5H3.9L5.3 7Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  minus:'<path d="M5 12h14"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  check:'<path d="m4 12 5 5 11-11"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  bookmark:'<path class="fill" d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z"/>',
  home:'<path class="fill" d="M2.5 11h19c0 4.5-3.4 8-9.5 8s-9.5-3.5-9.5-8Z"/><path d="M8.5 21h7M7 7.4c1.7-2-.8-3 .6-5M12 7.4c1.7-2-.8-3 .6-5M17 7.4c1.7-2-.8-3 .6-5"/>',
  fridge:'<rect x="5" y="2.3" width="14" height="18.4" rx="2"/><path class="fill" d="M5 10h14v8.5q0 2.2-2.2 2.2H7.2Q5 20.7 5 18.5Z"/><path d="M8 5.6v1.5M8 13v2m-1 6v1m10-1v1"/>',
  history:'<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4m8-4v4"/><path d="m8.5 15 2.4 2.4 4.6-4.6"/>',
  saved:'<path class="fill" d="M12 6Q7 3 2.5 4.6v14Q7 17 12 20q5-3 9.5-1.4v-14Q17 3 12 6Z"/><path d="M12 6v14M6 9l2 .4m-2 3 2 .4"/>',
  family:'<circle class="fill" cx="9.5" cy="7.5" r="3.7"/><path d="M2 20c.3-4.3 3-6.5 7.5-6.5S16.7 15.7 17 20M16 4.5q6 3 0 6m2 4q4 1.2 4 5.5"/>',
  settings:'<path d="M4 6h6m5 0h5M4 12h10m5 0h1M4 18h1m5 0h10"/><circle cx="12.5" cy="6" r="2.1"/><circle cx="16.5" cy="12" r="2.1"/><circle cx="7.5" cy="18" r="2.1"/>',
  reset:'<path d="M4 9a8.5 8.5 0 1 1 .2 6.5M4 4v5h5"/>',
  compare:'<rect x="1.5" y="5" width="5" height="14" rx="1"/><rect x="9.5" y="5" width="5" height="14" rx="1"/><rect x="17.5" y="5" width="5" height="14" rx="1"/>',
  single:'<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M10.5 18.5h3"/>',
  door:'<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M12 5v14m-3-8v2m6-2v2"/>',
  edit:'<path d="M4 20h4L20 8 16 4 4 16Zm9-13 4 4"/>',
  upper:'<rect x="5" y="2.3" width="14" height="19" rx="2"/><path fill="currentColor" d="M5 4q0-1.7 1.7-1.7h10.6Q19 2.3 19 4v6H5Z"/>',
  lower:'<rect x="5" y="2.3" width="14" height="19" rx="2"/><path fill="currentColor" d="M5 11h14v8q0 2.3-2.3 2.3H7.3Q5 21.3 5 19Z"/>',
  ice:'<path d="M12 2v20M3.4 7l17.2 10m0-10L3.4 17M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-.5-1-4M20 10l-4-.5 1-4M4 14l4 .5-1 4M20 14l-4 .5 1 4"/>',
  room:'<path d="m3 10 9-7 9 7v10h-7v-6h-4v6H3Z"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 15V5q0-2 2-2h9"/>',
  pin:'<path d="M7 3h10l-2 3v5l4 4H5l4-4V6ZM12 15v6"/>'
};
export const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">${symbols[name]}</svg>`;
export const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const btn = (action,content,cls='',attrs='') => `<button type="button" data-act="${esc(action)}" class="${cls}" ${attrs}>${content}</button>`;
export const only = (act,glyph,label,cls='',attrs='')=>btn(act,icon(glyph),'icon-btn '+cls,`aria-label="${esc(label)}" title="${esc(label)}" ${attrs}`);
export const art = r=>!r.photo?'<span class="dish-photo" aria-hidden="true"></span>':`<img class="dish-photo" src="assets/food/${r.photo}.jpg" alt="${esc(r.name)}" draggable="false">`;
export const jar = (name,cls='')=>{
  const value=String(name),count=value.replace(/\s/g,'').length;
  const chunks=value.trim().split(/\s+/);
  const single=count<=3||count===4&&chunks.length===1;
  const text=single?esc(value):chunks.length===2&&chunks.every(s=>s.length<=3)?chunks.map(esc).join('<br>'):esc(value.replaceAll(' ','').slice(0,Math.ceil(count/2)))+'<br>'+esc(value.replaceAll(' ','').slice(Math.ceil(count/2)));
  return `<span class="porcelain ${single?'single-line':''} ${cls} n${Math.min(5,count)}"><img src="assets/jar.png" draggable="false" alt=""><span class="jar-name">${text}</span></span>`;
};
