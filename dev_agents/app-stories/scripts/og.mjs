// Render static Open Graph cards with local fonts and the same app capture as the cover.
import { chromium } from '../../retire-together/web/node_modules/playwright/index.mjs'
import { root, brand, stories, esc } from './stories.mjs'
import { readFileSync } from 'node:fs'

const embed = (path, type) => 'data:'+type+';base64,'+readFileSync(root+'site/'+path).toString('base64')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport:{width:1200,height:630}, offline:true })
  const meal=stories.find(s=>s.id==='meal')
  for(const s of stories) {
    const title = s.cover?brand+'　/　'+s.title:brand
    const retirement=s.id==='retire'
    const art=retirement?embed(s.cover.path,'image/jpeg'):embed(meal.cover.path,'image/png')
    const label=s.id==='meal'?'메뉴 추천부터 장보기와 조리 메모까지':'둘이서 은퇴　·　우리집 한끼'
    await page.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8"><style>
    @font-face{font-family:P;src:url("${embed('assets/PretendardVariable.woff2','font/woff2')}")}
    *{margin:0}body{font:680 30px P;color:#191f28;padding:40px 50px;letter-spacing:-.045em}
    header{display:flex;gap:11px;align-items:center}
    h1{font-weight:740;font-size:68px;line-height:1.19;letter-spacing:-.046em;margin-top:28px}
    section{display:flex;gap:18px;margin-top:34px;height:285px}
    section img{flex:1;min-width:0;border-radius:23px;object-fit:cover;object-position:center 59%}
    .preview{background:#f5f4f1;padding:68px}
    .preview h1{font-size:63px;line-height:1.23;margin-top:105px}
    .preview section{position:absolute;right:116px;height:526px;top:52px;margin:0}
    .preview section img{border-radius:34px;box-shadow:0 0 0 7px #151515,0 0 0 9px #787a80,0 19px 34px #191f283b;object-fit:contain}
    p{color:#1b64da;margin-top:44px;font-size:33px}
    </style><body class="${retirement?'':'preview'}"><header><img width="40" src="${embed('mark.svg','image/svg+xml')}">${esc(title)}</header>
    <h1>${esc(s.first)}<br>${esc(s.last)}</h1>${retirement?'':'<p>'+esc(label)+'</p>'}<section><img src="${art}" alt=""></section></body></html>`)
    await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode())) })
    await page.screenshot({path:root+'site/assets/og-'+s.id+'.jpg', quality:91})
  }
} finally { await browser.close() }
