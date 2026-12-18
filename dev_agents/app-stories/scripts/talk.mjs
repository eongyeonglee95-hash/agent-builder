import {readFileSync, writeFileSync, mkdirSync, cpSync} from 'node:fs'
import {join} from 'node:path'
import {stories,root,esc,brand} from './stories.mjs'

const captions = {
  'home.png':'둘이서 은퇴 · 가상 자산', 'meal.png':'우리집 한끼', 'concept.jpg':'최초 기획 시안 · 자동 입력과 가족 공유',
  'recipe.png':'기본 레시피 · 대파 1대', 'memory.png':'지난번 메모 적용 · 대파 2대', 'watch.png':'관심 단지 표'
}

function readSlides() {
  const slides=readFileSync(root+'presenter/talk.md','utf8').trim().split(/^## /m).slice(1).map(block=>{
    const [top,heading,body,note,cue,...other]=block.trim().split('\n')
    const [id,chapter,timing,visual]=top.split(' | ')
    if(!cue||other.length||!/^[a-z-]+$/.test(id)||!visual||!body||!note) throw Error('발표 원고 확인 '+top)
    const times=timing.split('/').map(Number)
    if(times.length!==3||times.some(n=>!Number.isInteger(n)||n<1)) throw Error('장별 발표 시간 확인 '+id)
    return {id,chapter,times,visual,heading,body,note,cue}
  })
  if(new Set(slides.map(s=>s.id)).size!==slides.length) throw Error('발표 주소 중복')
  for(const [i,length] of [20,25,30].entries())
    if(slides.reduce((t,s)=>t+s.times[i],0)!==length) throw Error('발표 시간 합계 확인 '+length)
  return slides
}

export function buildTalk(dir,files) {
  const path=join(dir,'talk')
  mkdirSync(path,{recursive:true})
  for(const f of ['talk.js','talk.css','down.svg']) {
    cpSync(root+'presenter/'+f,join(path,f))
    files.add('talk/'+f)
  }
  const slides=readSlides()
  const source=name=>{
    if(!Object.hasOwn(captions,name)||!files.has('assets/'+name)) throw Error('발표 이미지 확인 '+name)
    return '/assets/'+name
  }
  function photo(name, caption=true) {
    const handset=['meal.png','memory.png','recipe.png'].includes(name)
    const label=esc(captions[name])
    return `<figure><button type="button" class="photo${handset?' handset':''}" aria-haspopup="dialog" aria-label="${label} 크게 보기"><img src="${source(name)}" alt="${label}"></button>${caption?`<figcaption>${label}</figcaption>`:''}</figure>`
  }
  const pairs=(text,count)=>{
    const rows=text.split(' | ').map(s=>s.split(' / ').map(esc))
    if(rows.length!==count || rows.some(r=>r.length!==2)) throw Error('발표 항목 확인 '+text)
    return rows
  }
  function content({body,visual}) {
    const paragraph=`<p>${esc(body)}</p>`
    switch(visual) {
      case 'home.png meal.png':
        return [paragraph,`<div class="pair">${visual.split(' ').map(n=>photo(n)).join('')}</div>`]
      case 'needs':
        return [paragraph,`<div class="situations">${[...stories[0].needs].reverse().map(([name,question,input,choice])=>
          `<section><b>${esc(name)}</b><h2>${esc(question)}</h2><p>${esc(input)} <span>→</span> <strong>${esc(choice)}</strong></p></section>`).join('')}</div>`]
      case 'meal.png':
        return [`<dl class="decisions">${pairs(body,3).map(([q,a])=>`<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl>`,photo(visual,false)]
      case 'memory.png':
        return [`<p class="amount">${esc(body).replace('→','<span>→</span>')}</p>
          <div class="picker" aria-label="대파 분량 비교" role="group">${['recipe.png',visual].map((name,i)=>
            `<button type="button" data-recipe="${source(name)}" data-caption="${captions[name]}" aria-pressed="${i===1}">${i?'메모 적용':'기본 레시피'}</button>`).join('')}</div>`,photo(visual)]
      case 'concept.jpg':
        return [paragraph+'<p class="solution">잔고 캡처 → 계좌별 분류 → 직접 확인</p>',photo(visual)]
      case 'gap':
        return [paragraph,`<div class="gap"><p>관심 단지 실거래가 − 이사에 쓸 돈</p><strong>3억 5천만 원 더 필요</strong>
          <button type="button" class="evidence" data-table="${source('watch.png')}" aria-haspopup="dialog">관심 단지 표 보기 ↗</button></div>`]
      case 'principle':
        return ['',`<ul class="principle">${pairs(body,2).map(([a,b])=>`<li>${a}<span>→</span><strong>${b}</strong></li>`).join('')}</ul>`]
      case 'ideas': {
        const ideas=body.split(' | ')
        if(ideas.length<2||ideas.length>3||ideas.some(idea=>!idea.trim())) throw Error('PLUS US 제안 개수 확인')
        return ['',`<ol class="ideas">${ideas.map((idea,i)=>`<li><span>0${i+1}</span>${esc(idea)}</li>`).join('')}</ol>`]
      }
      case 'discussion':return [paragraph,'']
      default:throw Error('발표 구성 확인 '+visual)
    }
  }
  const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex"><title>발표 · ${brand}</title><link rel="icon" href="/mark.svg">
    <link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="talk.css"><script defer src="talk.js"></script></head>
    <body><header><div class="strip">
    <a href="/" class="brand" aria-label="첫 화면으로"><img src="/mark.svg" alt=""><span>${brand}</span></a>
    <select id="order" aria-label="발표 순서">${slides.map((s,i)=>`<option value="${s.id}">${String(i+1).padStart(2,'0')}　${esc(s.chapter)}</option>`).join('')}</select>
    <select id="length" aria-label="발표 시간">${[20,25,30].map(n=>`<option value="${n}"${n===25?' selected':''}>${n}분</option>`).join('')}</select>
    <button class="note" aria-haspopup="dialog">발표 메모</button></div></header>
    <main>${slides.map((slide,i)=>{
      const {id,chapter,times,heading,note,cue}=slide
      const [detail,visual]=content(slide)
      return `<article data-id="${id}" data-min="${times.join(',')}" ${i?'hidden':''}>
      <div class="copy-block"><span class="chapter">${esc(chapter)}</span><h1>${esc(heading)}</h1>${detail}</div>
      ${visual?'<div class="visual">'+visual+'</div>':''}
      <template><h2>${esc(chapter)}</h2><p>${esc(note)}</p><p>${esc(cue)}</p></template>
    </article>`}).join('')}</main>
    <footer><div class="strip"><button id="back" aria-label="이전 장">← 이전</button>
    <output aria-live="polite"></output><span id="timing"></span><button id="forward">다음 →</button></div>
    <progress value="1" max="${slides.length}" aria-label="진행 순서"></progress></footer>
    <dialog id="notes" aria-label="발표자 메모"><button class="close" aria-label="닫기" autofocus>×</button><div></div></dialog>
    <dialog id="picture" aria-label="확대 화면"><button class="close" aria-label="닫기" autofocus>×</button><div><button class="zoom-photo" aria-label="확대 또는 축소"><img alt=""></button></div></dialog>
    </body></html>`
  writeFileSync(join(path,'index.html'),html)
  files.add('talk/index.html')
}
