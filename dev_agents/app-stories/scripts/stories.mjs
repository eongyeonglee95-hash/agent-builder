import { readFileSync, accessSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const brand = '우리 집 앱 노트'
export const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// The story files intentionally use a small subset of Markdown. Unsupported assets
// and links stop the build instead of silently shipping broken presentation slides.
function picture(line) {
  const parts = line.match(/^!\[([^\]]+)\]\(\.\.\/site\/(assets\/[\w-]+\.(?:png|jpg|webp))\)\s*(.*)$/)
  if (!parts) throw new Error('화면 형식 확인 '+line)
  const [, label, path, caption] = parts
  accessSync(root+'site/'+path)
  return { label, path, caption }
}

function link(line) {
  const parts = line.match(/^- \[([^\]]+)\]\((\S+)\) (.+)$/)
  if (!parts) throw new Error('링크 형식 확인 '+line)
  const [, label, target, note] = parts
  const url = new URL(target)
  const local = url.hostname === '127.0.0.1'
  if (!local && url.protocol !== 'https:') throw new Error('주소 확인 '+target)
  return { label, target, note, local }
}

const cells = line => line.split('|').slice(1,-1).map(c=>c.trim())
export function progress(checks) {
  const done = checks.filter(c=>c.done).length
  const total = checks.length
  return {done,total,percent:total?Math.round(100*done/total):0}
}

function comparison(lines, frames) {
  if (!lines.length) return null
  const [intro, header, divider, ...body] = lines
  const fields = cells(header)
  if (fields.length !== 6 || !divider.startsWith('|-')) throw new Error('비교표 머리글 확인')
  const notes = new Map()
  const rows = []
  let current
  for (const line of body) {
    if (line.startsWith('### ')) {
      current = line.slice(4)
      if (notes.has(current)) throw new Error('중복 설명 '+current)
      notes.set(current, [])
    } else if (current) notes.get(current).push(line)
    else if (line.startsWith('|') && cells(line).length === fields.length) rows.push(cells(line))
    else throw new Error('비교표 행 확인 '+line)
  }
  const items = rows.map(([title,state,goal,applied,limit,screen]) => {
    const details = notes.get(title) || []
    const checks = details.filter(line=>line.startsWith('- ')).map(line=>{
      const match = line.match(/^- \[([ x])\] (기본|고도화) · (.+)$/)
      if (!match) throw new Error('공정률 체크 항목 확인 '+line)
      return {done:match[1]==='x',scope:match[2],name:match[3]}
    })
    const score = progress(checks)
    const paragraphs = details.filter(line=>!line.startsWith('- '))
    const frame = screen ? frames.findIndex(f=>f.label===screen) : null
    if (!paragraphs?.length || frame === -1 || !goal || !applied || !limit ||
        !['구현','일부 구현','실험 준비'].includes(state)) throw new Error('항목·설명·화면 확인 '+title)
    notes.delete(title)
    if(!score.total || (state==='구현')!==(score.done===score.total) ||
      (state==='실험 준비')!==(score.done===0)) throw new Error('상태와 공정률이 다릅니다 '+title)
    return { title,state,goal,applied,limit,frame,paragraphs,checks,score }
  })
  if (!items.length || notes.size) throw new Error('비교표 항목과 설명이 다릅니다.')
  const checks = items.flatMap(item=>item.checks)
  const scopes = ['기본','고도화'].map(label=>({label,...progress(checks.filter(c=>c.scope===label))})).filter(s=>s.total)
  return {intro,fields,items,score:progress(checks),scopes}
}

function story(id) {
  const [top, ...sections] = readFileSync(root+'stories/'+id+'.md','utf8').trim().split(/^## /m)
  const [heading, first, last, intro] = top.split('\n').filter(Boolean)
  const lines = new Map(sections.map(section => {
    const [name,...content] = section.trim().split('\n').filter(Boolean)
    return [name, content]
  }))
  const take = key => {
    const value = lines.get(key) ?? []
    lines.delete(key)
    return value
  }
  const [cover, question] = take('표지')
  const [share] = take('공유 문구')
  const [lesson] = take('만들며 배운 점')
  const [credit] = take('표지 사진')
  const opening = take('발표 도입')
  const [, ...needs] = take('다시 열 이유').filter(line=>!line.startsWith('|-')).map(cells)
  if (id==='why' && (opening.length!==2 || needs.length!==2 || needs.some(row=>row.length!==4)))
    throw Error('두 앱의 시작한 이유를 확인하세요.')
  const lessons = take('함께 배운 점').filter(line=>!line.startsWith('|-')).map(cells)
  const process = take('바이브 코딩으로 만든 과정').map(line=>{
    const [,label,explanation] = line.match(/^\*\*(.+?)\*\* (.+)$/) || []
    if (!label) throw new Error('과정 확인 '+line)
    return {label,explanation}
  })
  const screens = take('화면').map(picture)
  const extra = take('더 볼 화면').map(picture)
  const comparisonLines = take('기획과 구현 비교')
  const [note,...links] = take('링크')
  const frames = []
  const aside = [...lines].map(([summary, paragraphs]) => {
    // An illustration leading a section also belongs in the presentation viewer.
    const illustration = paragraphs[0]?.startsWith('![') ? picture(paragraphs.shift()) : null
    const frameIndex = illustration ? frames.push(illustration) - 1 : null
    return { summary, paragraphs, frameIndex }
  })
  // Compare in chronological order, keeping the live UI on the cover.
  const initialFrame = frames.length
  frames.push(...screens)
  const galleryCount = frames.length
  frames.push(...extra)
  const compare = comparison(comparisonLines, frames)
  const title = heading.replace(/^# /,'')
  if (!share || !intro || !last || (id !== 'why' && (!lesson || !screens.length || !question))) {
    throw new Error('필수 문구 확인 '+id)
  }
  return { id, title, first, last, intro, share, lesson, credit, aside, lessons, process, opening, needs,
    cover: cover && picture(cover), question, frames, initialFrame, galleryCount, compare, note, links: links.map(link),
    route: id === 'why' ? '' : id+'/' }
}

export const stories = ['why','retire','meal'].map(story)
