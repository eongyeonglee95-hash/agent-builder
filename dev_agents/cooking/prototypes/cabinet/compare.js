// Only the desktop preview has comparison controls. The phone never needs them.
const switcher=document.createElement('aside');
switcher.innerHTML=`<style>
aside {display:none}
@media(min-width:850px){
  aside {position:fixed;display:flex;flex-direction:column;gap:4px;right:calc(50% + 240px);top:13%;font:14px -apple-system,sans-serif}
  aside p {margin:0 0 8px 14px;color:#636366}
  aside button {text-align:left;border:0;background:none;min-width:138px;border-radius:15px;padding:12px 14px;color:#19191b;font:inherit;cursor:pointer}
  aside button[aria-pressed=true] {font-weight:600;background:white}
  aside button[aria-pressed=true]::after {content:'✓';float:right}
}
</style><p>이름 비교</p><button>냉장고</button><button>우리집 찬장</button>`;
function updateSwitch(){
  if(typeof frame.contentWindow.showName!=='function')return;
  const pantry=new URLSearchParams(location.search).get('name')==='pantry';
  frame.contentWindow.showName(pantry);
  [...switcher.querySelectorAll('button')].forEach((btn,i)=>{
    btn.setAttribute('aria-pressed',String(i===Number(pantry)));
    btn.onclick=()=>{
      history.replaceState(null,'',location.pathname+(i?'?name=pantry':'')+'#fridge');
      updateSwitch();
    };
  });
  document.body.append(switcher);
}
document.addEventListener('load',event=>{if(event.target===frame)updateSwitch()},true);
updateSwitch();
