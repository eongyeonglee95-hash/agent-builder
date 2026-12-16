// Render static Open Graph cards with local fonts and existing project art.
import { chromium } from '../../retire-together/web/node_modules/playwright/index.mjs'
import { root, brand, stories, esc } from './stories.mjs'
import { readFileSync } from 'node:fs'

const embed = (path, type) => 'data:'+type+';base64,'+readFileSync(root+'site/'+path).toString('base64')
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport:{width:1200,height:630}, offline:true })
  for(const s of stories) {
    const cards = s.cover?[s]:stories.filter(t=>t.cover)
    const title = s.cover?brand+'　/　'+s.title:brand
    const images = cards.map(t=>`<img src="${embed(t.cover.path,'image/jpeg')}" alt="">`).join('')
    await page.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8"><style>
    @font-face{font-family:P;src:url("${embed('assets/PretendardVariable.woff2','font/woff2')}")}
    *{margin:0}body{font:680 30px P;color:#191f28;padding:40px 50px;letter-spacing:-.045em}
    header{display:flex;gap:11px;align-items:center}
    h1{font-weight:740;font-size:68px;line-height:1.19;letter-spacing:-.046em;margin-top:28px}
    section{display:flex;gap:18px;margin-top:34px;height:285px}
    section img{flex:1;min-width:0;border-radius:23px;object-fit:cover;object-position:center 59%}
    </style><header><img width="40" src="${embed('mark.svg','image/svg+xml')}">${esc(title)}</header>
    <h1>${esc(s.first)}<br>${esc(s.last)}</h1><section>${images}</section></html>`)
    await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode())) })
    await page.screenshot({path:root+'site/assets/og-'+s.id+'.jpg', quality:91})
  }
} finally { await browser.close() }
