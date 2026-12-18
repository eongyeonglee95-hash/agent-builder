const get = s => document.querySelector(s)
const slides = [...document.querySelectorAll('article')]
const order = get('#order')
const lengthChoice = get('#length')
const notes = get('#notes')
const picture = get('#picture')
const image = picture.querySelector('img')
let index = 0
function show(){
  const id = location.hash.slice(1)
  index = Math.max(0,slides.findIndex(s=>s.dataset.id===id))
  slides.forEach((s,i)=>{ s.hidden=i!==index })
  order.selectedIndex = index
  const minutes = slides.map(s=>Number(s.dataset.min.split(',')[lengthChoice.selectedIndex]))
  const start = minutes.slice(0,index).reduce((sum,n)=>sum+n,0)
  get('output').textContent = (index+1)+' / '+slides.length
  get('progress').value = index+1
  get('#timing').textContent = start+'–'+(start+minutes[index])+'분 구간'
  get('#back').disabled = !index
  get('#forward').textContent = index===slides.length-1?'처음으로':'다음 →'
  notes.querySelector('div').replaceChildren(slides[index].querySelector('template').content.cloneNode(true))
  document.title = slides[index].querySelector('h1').textContent+' · 우리 집 앱 노트'
  window.scrollTo(0,0)
}
function go(i) {
  if(i<0||i>=slides.length)return
  history.replaceState(null,'','#'+slides[i].dataset.id)
  show()
}
window.addEventListener('hashchange',show)
order.onchange = ()=>{ go(order.selectedIndex); order.blur() }
lengthChoice.onchange = ()=>{
  lengthChoice.blur()
  const url = new URL(location.href)
  url.searchParams.set('minutes',lengthChoice.value)
  history.replaceState(null,'',url)
  show()
}
const setting = new URL(location.href).searchParams.get('minutes')
if (['20','25','30'].includes(setting)) lengthChoice.value=setting
get('#back').onclick=()=>go(index-1)
get('#forward').onclick=()=>go((index+1)%slides.length)
get('.note').onclick=()=>notes.showModal()
for(const dialog of [notes,picture]){
  dialog.querySelector('.close').onclick=()=>dialog.close()
  dialog.onclick=e=>{ if(e.target===dialog)dialog.close() }
}
const recipe=get('[data-id=memory] figure')
for(const toggle of document.querySelectorAll('[data-recipe]')){
  toggle.onclick=()=>{
    for(const button of document.querySelectorAll('[data-recipe]'))button.setAttribute('aria-pressed',String(toggle===button))
    const {recipe:url,caption}=toggle.dataset
    const picture=recipe.querySelector('img')
    picture.src=url
    picture.alt=caption
    recipe.querySelector('figcaption').textContent=caption
    recipe.querySelector('.photo').setAttribute('aria-label',caption+' 크게 보기')
  }
}
for(const photo of document.querySelectorAll('.photo,[data-table]')){
  photo.onclick=()=>{
    const source=photo.querySelector('img')
    image.src=source?.src||photo.dataset.table
    image.alt=source?.alt||'관심 단지 표'
    picture.classList.remove('full')
    picture.showModal()
    picture.querySelector('div').scrollTo(0,0)
  }
}
get('.zoom-photo').onclick=e=>{
  const r=image.getBoundingClientRect()
  const x=e.detail?(e.clientX-r.x)/r.width:.5
  const y=e.detail?(e.clientY-r.y)/r.height:.5
  const pane=picture.querySelector('div')
  if(picture.classList.toggle('full'))pane.scrollTo(x*image.width-pane.clientWidth/2,y*image.height-pane.clientHeight/2)
}
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||get('dialog[open]')||e.target.matches('select'))return
  const target={ArrowRight:index+1,PageDown:index+1,ArrowLeft:index-1,PageUp:index-1,Home:0,End:slides.length-1}[e.key]
  if(target!=null){e.preventDefault();go(target)}
})
show()
