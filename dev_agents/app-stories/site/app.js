const one = selector => document.querySelector(selector)
const many = selector => Array.from(document.querySelectorAll(selector))
const share = one('.share')
const urlField = share.querySelector('input')
const toast = one('.toast')
let timer

function message(text) {
  toast.textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => { toast.textContent = '' }, 2500)
}

// Only the canonical tab address goes to Telegram. Never include query strings,
// scroll positions, locally selected images or referral information.
one('.copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(urlField.value)
    message('이 탭의 링크를 복사했습니다.')
  } catch {
    share.showModal()
    one('#share-title').textContent = '선택된 링크를 복사해 주세요'
    urlField.select()
  }
}
one('.telegram').onclick = () => {
  one('#share-title').textContent = '텔레그램 공유'
  share.showModal()
}
urlField.onclick = () => urlField.select()
for (const dialog of many('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close()
  dialog.onclick = e => {
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
}

const comparison = one('.comparison')
if (comparison) {
  const all = comparison.querySelector('.expand-all')
  const toggles = many('.feature button')
  const isOpen = button => button.getAttribute('aria-expanded') === 'true'
  function setOpen(button,open) {
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open
    button.setAttribute('aria-expanded',String(open))
    button.closest('tbody').classList.toggle('expanded',open)
  }
  function syncAll() {
    const expanded = toggles.every(isOpen)
    all.classList.toggle('expanded',expanded)
    all.querySelector('span').textContent = expanded ? '모두 접기' : '모두 펼치기'
  }
  for (const button of toggles) {
    button.closest('tr').onclick = e => {
      if (!e.target.closest('button') && !window.getSelection().isCollapsed) return
      setOpen(button,!isOpen(button))
      syncAll()
    }
  }
  all.onclick = () => {
    const open = !toggles.every(isOpen)
    for(const button of toggles) setOpen(button,open)
    syncAll()
  }
}

const viewer = one('.viewer')
if (viewer) {
  const frames = many('[data-frame]')
  const picks = many('[data-pick]')
  const zoom = one('.zoom')
  const image = zoom.querySelector('img')
  const sizeButton = zoom.querySelector('button')
  const magnify = viewer.querySelector('.magnify')
  // Center the magnifier on the figures discussed in the presentation.
  // Tapping the image itself always zooms into the chosen point.
  const focusPoints = {
    'home.png':[.30,.24], 'pension.png':[.86,.4], 'property.png':[.28,.26],
    'watch.png':[.713,.5], 'meal.png':[.5,.72], 'recipe.png':[.5,.32],
    'memory.png':[.5,.73], 'cook.png':[.5,.32], 'shopping.png':[.5,.3],
  }
  function resize(full) {
    zoom.classList.toggle('full',full)
    zoom.classList.toggle('portrait',full && image.naturalHeight>image.naturalWidth)
    for (const control of [sizeButton,magnify]) {
      control.setAttribute('aria-pressed',String(full))
      control.setAttribute('aria-label',full?'화면에 맞추기':'세부 내용 확대')
    }
  }
  let index = 0
  let opener = null

  function select(i) {
    index = (i + frames.length) % frames.length
    const current = frames[index]
    const source = current.querySelector('img')
    const label = current.parentElement.querySelector('figcaption').textContent
    if (picks.length && index < picks.length && !opener?.hasAttribute('data-illustration')) {
      picks.forEach((pick,n) => {
        pick.setAttribute('aria-pressed', n === index)
        frames[n].parentElement.hidden = n !== index
      })
      one('.caption').textContent = source.alt
    }
    if (viewer.open) {
      resize(false)
      image.src = source.src
      image.alt = label
      one('.viewer-top b').textContent = label+' · '+(index+1)+' / '+frames.length
      one('.viewer p').textContent = source.alt
      zoom.scrollTo(0,0)
    }
  }
  picks.forEach((button,i) => { button.onclick = () => select(i) })
  function showFrame(button,i) {
    opener = button
    viewer.showModal()
    select(i)
  }
  for (const button of many('[data-illustration], [data-frame]')) {
    button.onclick = () => showFrame(button,Number(button.dataset.illustration ?? button.dataset.frame))
  }
  one('[data-prev]').onclick = () => select(index-1)
  one('[data-next]').onclick = () => select(index+1)
  viewer.onkeydown = e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      select(index+(e.key==='ArrowRight'?1:-1))
    }
  }
  sizeButton.onclick = magnify.onclick = e => {
    const r = image.getBoundingClientRect()
    const point = e.currentTarget===sizeButton && e.detail
    const [x,y] = point ? [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]
      : focusPoints[image.src.split('/').pop()] ?? [0.5,0.5]
    const full = !zoom.classList.contains('full')
    resize(full)
    if (full) zoom.scrollTo(x*image.width-zoom.clientWidth/2,y*image.height-zoom.clientHeight/2)
  }
  const enlarge = one('.enlarge')
  if(enlarge) enlarge.onclick = () => showFrame(enlarge,0)
  viewer.onclose = () => {
    const trigger = opener?.closest('[hidden]') ? frames.find(frame=>!frame.closest('[hidden]')) : opener
    opener = null
    trigger.focus({preventScroll:true})
  }
}
