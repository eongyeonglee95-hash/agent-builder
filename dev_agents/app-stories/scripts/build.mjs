import { buildTalk } from './talk.mjs'
import { cpSync, mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { root, stories, brand, esc } from './stories.mjs'

const paths = {
  link: '<path d="M9 15l6-6M10.6 5.4l1.2-1.2a5.7 5.7 0 0 1 8 8l-2.6 2.6a5.7 5.7 0 0 1-6.5 1.1M13.4 18.6l-1.2 1.2a5.7 5.7 0 0 1-8-8l2.6-2.6a5.7 5.7 0 0 1 6.5-1.1"/>',
  plane: '<path fill="currentColor" stroke="none" d="M21.7 3.28c.36.32.33.88.2 1.76l-2.75 14.28c-.27 1.43-1 1.85-2.17 1.12l-6.15-4.51c-.86-.65-.66-1.16-.08-1.73l6.48-6.36c.47-.5.24-.84-.34-.46l-8.61 5.56c-.74.47-1.44.54-2.34.27l-4.01-1.26C.6 11.52.81 10.6 2.32 10L20 3.12c.72-.25 1.32-.22 1.7.16Z"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  open: '<path d="M5 19 19 5M6 5h13v13"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  close: '<path d="m5 5 14 14M5 19 19 5"/>',
  grow: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7 10.5h7"/><path class="vertical" d="M10.5 7v7"/>',
}
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'

const emphasis = text => esc(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
const prose = paragraphs => paragraphs.map(p=>'<p>'+emphasis(p)+'</p>').join('')

function details(s,base,sections=s.aside) {
  return sections.map(({summary, paragraphs, frameIndex}) => {
    const frame = s.frames[frameIndex]
    return `<details${frame ? ' class="illustrated" open' : ''}>
    <summary>${esc(summary)}${icon(s.id==='why'?'down':'plus')}</summary>
    <div class="answer">
      ${frame ? `<button type="button" class="frame" data-illustration="${frameIndex}" aria-haspopup="dialog" aria-label="${esc(frame.label)} 시안 크게 보기">
        <img src="${base+frame.path}" alt="${esc(frame.caption)}">
        <span>${icon('grow')}</span>
      </button>` : ''}
      <div>${prose(paragraphs)}
      ${s.credit?'<small>'+esc(s.credit)+'</small>':''}</div>
    </div>
  </details>`
  }).join('')
}

function comparison(s) {
  if (!s.compare) return ''
  const { intro,fields,items,score,scopes } = s.compare
  const columns = [fields[0],fields[2],fields[3],fields[4]]
  const rows = items.map(({title,state,goal,applied,limit,paragraphs,frame,checks,score},i) => {
    const id = 'example-'+i
    const photo = s.frames[frame]
    return `<tbody>
      <tr class="feature">
        <th scope="row"><button type="button" aria-expanded="false" aria-controls="${id}">
          <span>${esc(title)}</span><span class="status"><small data-state="${esc(state)}">${esc(state)}</small><b>${score.percent}%</b></span>${icon('down')}
        </button></th>
        <td class="goal"><span class="field">기획</span><div>${esc(goal)}</div></td>
        <td class="applied"><span class="field">적용</span><div>${emphasis(applied)}</div></td>
        <td class="limit"><span class="field">범위</span><div>${esc(limit)}</div>${icon('down')}</td>
      </tr>
      <tr class="example" id="${id}" hidden><td colspan="4">
        <div class="explanation">
          <div><div class="criteria"><b>동작 ${score.done}/${score.total}개 확인</b>
            <ul>${checks.map(c=>`<li class="${c.done?'met':'pending'}">${c.done?'확인':'남음'} · ${esc(c.name)}${c.scope==='고도화'?' (고도화)':''}</li>`).join('')}</ul>
          </div>${prose(paragraphs)}</div>
          ${photo ? `<button type="button" class="evidence" data-illustration="${frame}" aria-haspopup="dialog">${icon('grow')}${esc(photo.label)} 보기</button>` : ''}
        </div>
      </td></tr>
    </tbody>`
  }).join('')
  return `<section class="comparison" id="comparison" aria-labelledby="comparison-title">
    <div class="table-heading"><h2 id="comparison-title">기획과 구현 비교</h2>
      <button type="button" class="expand-all">${icon('down')}<span>모두 펼치기</span></button>
    </div>
    <div class="score-line"><strong>기능 공정률 ${score.percent}%</strong>
      <span>${score.total}개 중 ${score.done}개 확인${scopes.length>1?'　'+scopes.map(g=>g.label+' '+g.done+'/'+g.total).join(' · '):''}</span>
      <span>${esc(intro)}</span>
    </div>
    <table aria-labelledby="comparison-title">
      <thead><tr>${columns.map(c=>'<th scope="col">'+esc(c)+'</th>').join('')}</tr></thead>
      ${rows}
    </table>
    <p class="method">2026. 12. 17. 기준 · 구상한 동작을 하나씩 같은 비중으로 셌습니다. 각 행에서 확인 기준을 볼 수 있습니다. 개발 시간과 출시 준비도는 계산에서 뺐습니다.</p>
  </section>`
}

function learnings(s){
  const [titles,...rows]=s.lessons
  return `<table class="insights"><thead><tr>${titles.map(t=>'<th scope="col">'+esc(t)+'</th>').join('')}</tr></thead>
    <tbody>${rows.map(([lesson,...cases])=>`<tr><th scope="row">${esc(lesson)}</th>
      ${cases.map((c,i)=>`<td><span>${esc(titles[i+1])}</span>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
}

function start(s, base, local) {
  const cards = stories.filter(t => t.cover).map((t,i)=>{
    const [name,,problem,reason]=s.needs[i]
    if (name!==t.title) throw Error('앱별 시작한 이유의 순서를 확인하세요.')
    return `<div class="origin">
      <a class="cover ${t.id}" href="${base+t.route}">
        <div class="art${t.id==='meal'?' handset':''}"><img src="${base+t.cover.path}" alt="${esc(t.cover.label)}" fetchpriority="high"></div>
        <div class="cover-copy"><h2>${esc(t.title)}</h2><p>${esc(t.question)}</p></div>
        <span>${icon('arrow')}</span>
      </a>
      <p>${esc(problem)} → <b>${esc(reason)}</b></p>
    </div>`
  }).join('')
  return `<section class="intro">
    ${local?`<strong class="prompt">${esc(s.opening[0])}</strong>`:''}
    <h1>${esc(s.first)}<br>${esc(s.last)}</h1>
    <p>${esc(local?s.opening[1]:s.intro)}</p>
    <div class="start-links">${local?`<a href="${base}talk/">아이디어 발표 9장 ${icon('arrow')}</a>`:''}
      <a href="#lessons">두 앱을 만들며 배운 점 ${icon('down')}</a>
      <a href="#making">바이브 코딩 과정 ${icon('down')}</a>
    </div>
  </section>
  <section class="covers" aria-label="두 앱의 이야기">${cards}</section>
  <section id="lessons" class="overview">
    <h2>정보를 모은 다음, 무슨 결정을 도울까?</h2>
    ${learnings(s)}
    <div class="score-links">${stories.filter(app=>app.compare).map(app=>{
      const {percent,done,total}=app.compare.score
      return `<a href="${base+app.route}#comparison">${esc(app.title)} <b>${percent}%</b> <span>기능 ${done}/${total}</span>${icon('arrow')}</a>`
    }).join('')}</div>
  </section>
  <section id="making" class="overview">
    <h2>바이브 코딩으로 기획부터 배포까지</h2>
    <p>혼자 여러 역할을 오가다 보니, 제가 한 일과 AI가 확인한 일을 구분해 둘 곳이 필요했습니다.</p>
    <div class="stages">${s.process.map(({label,explanation},i)=>`<details name="stage"${i===0?' open':''}>
      <summary><b>0${i+1}</b>${esc(label)}${icon('down')}</summary>
      <div class="stage-text">${esc(explanation)}</div>
    </details>`).join('')}</div>
  </section>
  <section class="principles">${details(s,base)}</section>`
}

function gallery(s,base) {
  const phones = s.id === 'meal'
  const frames = s.frames.map((f,i) => `
    <figure ${i >= s.galleryCount || (!phones && i !== s.initialFrame) ? 'hidden' : ''}>
      <button class="frame${phones?' handset':''}" type="button" data-frame="${i}" aria-label="${esc(f.label)} 크게 보기" aria-haspopup="dialog">
        <img src="${base+f.path}" alt="${esc(f.caption)}"${i>=s.galleryCount?' loading="lazy"':''}>
        <span>${icon('grow')}</span>
      </button>
      <figcaption>${esc(f.label)}</figcaption>
    </figure>`).join('')
  const picker = s.frames.slice(0,s.galleryCount).map((f,i)=>`<button type="button" data-pick="${i}" aria-pressed="${i===s.initialFrame}">${esc(f.label)}</button>`).join('')
  return `<section class="gallery ${phones?'phones':'desktop'}" aria-label="앱 화면">
    <div class="screens">${frames}</div>
    ${phones?`<div class="phone-tools"><p class="caption">12월 18일 앱 화면 · 예시 가족과 시안 사진</p><button type="button" class="enlarge" aria-haspopup="dialog">${icon('grow')} 크게 보기</button></div>`:
    `<div class="picker" role="group" aria-label="비교할 화면">${picker}</div>
    <p class="caption" aria-live="polite">${esc(s.frames[s.initialFrame].caption)}</p>`}
  </section>
  <dialog class="viewer" aria-label="화면 크게 보기">
    <div class="viewer-top">
      <button type="button" class="magnify" aria-label="세부 내용 확대" aria-pressed="false">${icon('zoom')}</button>
      <button type="button" data-prev aria-label="이전 화면">${icon('arrow')}</button>
      <b aria-live="polite"></b>
      <button type="button" data-next aria-label="다음 화면">${icon('arrow')}</button>
      <button type="button" class="close" aria-label="닫기" autofocus>${icon('close')}</button>
    </div>
    <div class="zoom"><button type="button" aria-label="세부 내용 확대" aria-pressed="false"><img alt=""></button></div><p></p>
  </dialog>`
}

function project(s,base,local) {
  const links = s.links.filter(l=>local||!l.local).map(l=>`
    <a href="${esc(l.target)}" target="_blank" rel="noopener noreferrer">
    <span>${esc(l.label)} ${icon('open')}</span><small>${esc(l.note)}</small></a>`).join('')
  return `<article class="case">
    <section class="story">
      <div class="app-name">${esc(s.title)}</div>
      <h1>${esc(s.first)}<br>${esc(s.last)}</h1>
      <p>${esc(s.intro)}</p>
      <div class="lesson"><h2>만들며 배운 점</h2><p>${esc(s.lesson)}</p>
        ${s.compare ? `<a class="jump" href="#comparison">기획과 구현 비교${icon('down')}</a>` : ''}
      </div>
    </section>
    ${gallery(s,base)}
  </article>
  <section class="notes" id="process" aria-label="기획과 개발 과정">
    ${details(s,base,s.aside.filter(a=>a.frameIndex!==null))}
    ${comparison(s)}
    ${details(s,base,s.aside.filter(a=>a.frameIndex===null))}
  </section>
  <section class="resources"><h2>앱과 코드</h2><p>${esc(s.note)}</p><div>${links}</div></section>`
}

function template(s,origin) {
  const local = origin.protocol==='http:'
  const base = esc(origin.pathname)
  const url = new URL(s.route,origin).href
  const preview = 'assets/og-'+s.id+'.jpg'
  const title = esc((s.id==='why'?brand+' · 둘이서 은퇴와 우리집 한끼':s.title+' · '+brand))
  const share = esc(s.share)
  const telegram = 'https://t.me/share/url?url='+encodeURIComponent(url)+'&amp;text='+encodeURIComponent(s.share)
  const nav = stories.map(t=>`<a href="${base+t.route}" ${s===t?'aria-current="page"':''}>${esc(t.title)}</a>`).join('')
  return `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${share}">
<meta name="referrer" content="no-referrer">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="${brand}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${share}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(origin.href+preview)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(s.first+' '+s.last)}">
<link rel="icon" href="${base}mark.svg">
<link rel="preload" as="font" type="font/woff2" href="${base}assets/PretendardVariable.woff2" crossorigin>
<link rel="stylesheet" href="${base}style.css"><script defer src="${base}app.js"></script>
</head><body>
<header><div class="bar">
  <a class="brand" href="${base}"><img src="${base}mark.svg" width="32" height="32" alt="">${brand}</a>
  <nav aria-label="발표 주제">${nav}</nav>
  <div class="actions">
    <button type="button" class="copy" aria-label="링크 복사">${icon('link')}<span>링크 복사</span></button>
    <button type="button" class="telegram" aria-haspopup="dialog" aria-label="텔레그램 공유">${icon('plane')}<span>텔레그램 공유</span></button>
  </div>
</div></header>
<main>${s.id==='why'?start(s,base,local):project(s,base,local)}</main>
<div class="toast" role="status"></div>
<dialog class="share" aria-labelledby="share-title">
  <button type="button" class="close" aria-label="닫기">${icon('close')}</button>
  <h2 id="share-title">텔레그램 공유</h2>
  <img loading="lazy" src="${base+preview}" alt="공유용 이미지">
  <p>${share}</p>
  <input type="text" readonly aria-label="이 탭의 링크" value="${esc(url)}">
  ${local?'<small>이 컴퓨터에서만 열리는 주소입니다. 공개 배포 후 다른 사람에게 공유해 주세요.</small>':''}
  <a class="telegram" href="${telegram}" target="_blank" rel="noopener noreferrer">${icon('plane')}텔레그램에서 채팅 선택</a>
</dialog>
</body></html>`
}

export function build(origin,dir) {
  const resources = new Set(['mark.svg','app.js','style.css','assets/PretendardVariable.woff2','assets/Pretendard-OFL.txt'])
  for (const s of stories) {
    mkdirSync(join(dir,s.route),{recursive:true})
    writeFileSync(join(dir,s.route,'index.html'),template(s,origin))
    if(s.cover) resources.add(s.cover.path)
    for(const frame of s.frames) resources.add(frame.path)
    resources.add('assets/og-'+s.id+'.jpg')
  }
  for(const asset of resources) cpSync(root+'site/'+asset,join(dir,asset))
  if (origin.hostname==='127.0.0.1' && origin.protocol==='http:') buildTalk(dir,resources)
  return new Set([...resources, ...stories.map(s=>s.route+'index.html')])
}

if(import.meta.url===pathToFileURL(process.argv[1]).href) {
  const origin = new URL(process.argv[2]||'http://127.0.0.1:4280/')
  if ((process.argv[2] && origin.protocol !== 'https:') || origin.search || origin.hash || origin.username ||
    origin.password || !origin.pathname.endsWith('/')) throw new Error('배포 주소는 /로 끝나는 HTTPS 주소여야 합니다.')
  // Local previews must not leave localhost metadata in the publication folder.
  const target = resolve(root, process.argv[2] ? 'dist' : '.tmp-preview')
  if(process.argv[2] && existsSync(target) && readdirSync(target).length)
    throw new Error('기존 dist를 다른 곳에 보관한 뒤 다시 빌드하세요.')
  build(origin,target)
  console.log(target)
}
