/* Family sharing: keeps this device's records in step with the family's shared copy.
   Off unless the server says sharing is on, so a static copy of the app works as before. */
(function(root){
  const P=root?root.TablePantry:require('./pantry.js');
  const META='today-table-sync-v1';
  const hash=value=>{const s=JSON.stringify(value)||'';let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return `${s.length}:${h}`;};
  const list=value=>Array.isArray(value)?value:[];
  const index=(items,keyOf)=>Object.fromEntries(list(items).map(item=>[keyOf(item),hash(item)]));

  // Three-way merge of a keyed list. base maps each key to the item's hash at the last sync.
  // A missing item that is in base was deleted on that side; one not in base was added on the other.
  function mergeList(base,local,remote,keyOf,newFirst){
    base=base||{};
    const mine=new Map(list(local).map(item=>[keyOf(item),item])),theirs=new Map(list(remote).map(item=>[keyOf(item),item])),kept=[],added=[];
    for(const [key,item] of theirs){
      const own=mine.get(key);
      if(key in base){if(own)kept.push(hash(own)!==base[key]?own:item);}
      else kept.push(own||item);
    }
    for(const [key,item] of mine){
      if(theirs.has(key))continue;
      if(!(key in base)||hash(item)!==base[key])added.push(item);
    }
    return newFirst?[...added,...kept]:[...kept,...added];
  }
  const keyed=(keyOf,newFirst,after)=>({
    base:data=>index(data,keyOf),
    merge:(base,local,remote)=>{const merged=mergeList(base,local,remote,keyOf,newFirst);return after?after(merged):merged;}
  });
  const SPECS={
    pantry:{
      base:data=>({
        staples:index(data?.staples,P.key),order:list(data?.staples).map(P.key),
        spiceStock:index(data?.spiceStock,item=>P.key(item.name)),
        ingredients:index(data?.ingredients,item=>P.key(item.name))
      }),
      merge:(base,local,remote)=>{
        const staples=mergeList(base?.staples,local?.staples,remote?.staples,P.key,false);
        // Respect an explicit rearrangement while merging additions from the other phone.
        const order=list(local?.staples).map(P.key),original=list(base?.order);
        const previous=original.filter(k=>order.includes(k));
        const retained=order.filter(key=>original.includes(key));
        if(previous.some((k,n)=>retained[n]!==k)){
          const position=new Map(order.map((key,n)=>[key,n]));
          staples.sort((a,b)=>(position.get(P.key(a))??Infinity)-(position.get(P.key(b))??Infinity));
        }
        return P.normalize({
          staples,
          spiceStock:mergeList(base?.spiceStock,local?.spiceStock,remote?.spiceStock,item=>P.key(item.name),false),
          ingredients:mergeList(base?.ingredients,local?.ingredients,remote?.ingredients,item=>P.key(item.name),false),
          updatedAt:[local?.updatedAt,remote?.updatedAt].filter(Boolean).sort().pop()||null
        });
      }
    },
    // One record for the whole family: the side that changed it since the last sync wins; a new device takes the shared copy.
    family:{base:()=>null,merge:(base,local,remote,first)=>first?remote:local},
    recipes:keyed(item=>item.id,true),
    entries:keyed(item=>item.id,true,items=>items.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))),
    saved:keyed(item=>String(item),false),
    selections:keyed(item=>item.recipeId,true),
    shopping:keyed(item=>P.key(item.name),false)
  };
  const NAMES=Object.keys(SPECS);

  // Decides what one section should become and whether it must be sent, given the last-synced record.
  function plan(name,record,local,remoteVersion,remoteData){
    const spec=SPECS[name],first=!record,localHash=hash(local);
    const localChanged=first||localHash!==record.hash,remoteChanged=remoteVersion!==(record?record.version:0);
    if(!localChanged&&!remoteChanged)return null;
    let data=local;
    if(remoteChanged&&remoteVersion>0)data=localChanged?spec.merge(first?null:record.base,local,remoteData,first):remoteData;
    return {data,apply:hash(data)!==localHash,push:remoteVersion===0||hash(data)!==hash(remoteData)};
  }

  const api={hash,mergeList,plan,SPECS,NAMES,active:false};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}
  root.TableSync=api;

  let options,meta={},busy=false,again=false,timer,started=false;
  try{meta=JSON.parse(localStorage.getItem(META))||{};}catch{meta={};}
  const saveMeta=()=>{try{localStorage.setItem(META,JSON.stringify(meta));}catch{/* retried on the next sync */}};
  const request=(path,init)=>fetch(path,{credentials:'same-origin',...init,signal:AbortSignal.timeout(20000)});

  function gate(message){
    let el=document.querySelector('#gate');
    if(!el){
      el=document.createElement('div');el.id='gate';el.className='gate';
      el.innerHTML='<form id="gate-form"><p class="gate-brand"></p><h1><label for="gate-passcode">가족 암호</label></h1><input class="input" id="gate-passcode" type="password" autocomplete="current-password" maxlength="200" required><p class="field-error" id="gate-error" role="alert"></p><button class="button primary" type="submit">들어가기</button><p class="help">이 기기에서 로그인이 유지돼요.</p></form>';
      el.querySelector('.gate-brand').append(document.querySelector('#brand-mark').content.cloneNode(true));
      document.body.append(el);
      el.querySelector('form').addEventListener('submit',async event=>{
        event.preventDefault();event.stopPropagation();
        const button=el.querySelector('button'),error=el.querySelector('#gate-error');button.disabled=true;error.textContent='';
        try{
          const response=await request('api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({passcode:el.querySelector('#gate-passcode').value})});
          if(response.ok){el.remove();cycle();return;}
          error.textContent=(await response.json().catch(()=>null))?.message||'들어가지 못했어요. 다시 시도해 주세요.';
        }catch{error.textContent='연결이 끊겼어요. 인터넷을 확인하고 다시 시도해 주세요.';}
        finally{button.disabled=false;}
      });
    }
    if(message)el.querySelector('#gate-error').textContent=message;
    el.querySelector('#gate-passcode').focus();
  }

  // Share only exclusion paths. Administrator notes and ratings never enter family sync.
  let photoStream;
  function stopPhotos(){ photoStream?.close();photoStream=null; }
  function watchPhotos(){
    if(!options.photos||photoStream||document.visibilityState==='hidden')return;
    if(!root.EventSource){
      request('api/photo-exclusions').then(r=>r.ok?r.json():null).then(options.photos).catch(()=>{});
      return;
    }
    photoStream=new root.EventSource('api/photo-exclusions');
    photoStream.onmessage=event=>options.photos(JSON.parse(event.data));
    photoStream.onerror=stopPhotos;
  }
  async function cycle(){
    if(!api.active)return;
    if(busy){again=true;return;}
    busy=true;again=false;
    try{
      const head=await request('api/versions');
      if(head.status===401){stopPhotos();gate();return;}
      if(!head.ok)return;
      watchPhotos();
      const versions=await head.json(),state=options.get();
      const wanted=NAMES.filter(name=>(versions[name]||0)!==(meta[name]?meta[name].version:0));
      let remote={};
      if(wanted.length){const response=await request(`api/state?sections=${wanted.join(',')}`);if(!response.ok)return;remote=await response.json();}
      const patch={},pending=[];
      for(const name of NAMES){
        const version=remote[name]?remote[name].version:(versions[name]||0),data=remote[name]?remote[name].data:undefined;
        const step=plan(name,meta[name],state[name],version,data);
        if(step)pending.push({name,version,seen:hash(state[name]),...step});
      }
      for(const step of pending){
        // Something changed on this device while we were talking to the server: redo this section next round.
        if(hash(options.get()[step.name])!==step.seen){again=true;continue;}
        let version=step.version;
        if(step.push){
          const response=await request(`api/state/${step.name}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({base:step.version,data:step.data})});
          if(response.status===409){again=true;continue;}
          if(response.status===401){gate();return;}
          if(!response.ok)continue;
          version=(await response.json()).version;
        }
        if(hash(options.get()[step.name])!==step.seen){again=true;continue;}
        if(step.apply)patch[step.name]=step.data;
        meta[step.name]={version,hash:hash(step.data),base:SPECS[step.name].base(step.data)};
      }
      if(Object.keys(patch).length&&!options.apply(patch)){try{meta=JSON.parse(localStorage.getItem(META))||{};}catch{meta={};}return;}
      // The app may tidy what it stores (trimmed names and so on); remember what it actually kept.
      const kept=options.get();
      for(const name of Object.keys(patch))meta[name]={...meta[name],hash:hash(kept[name]),base:SPECS[name].base(kept[name])};
      saveMeta();
    }catch{/* offline or a slow connection: the next round retries */}
    finally{busy=false;if(again)schedule(300);}
  }
  function schedule(delay){clearTimeout(timer);timer=setTimeout(cycle,delay);}

  api.changed=()=>{if(api.active)schedule(700);};
  api.start=async opts=>{
    if(started)return;started=true;options=opts;
    let config;
    try{const response=await request('api/config');config=response.ok?await response.json():null;}catch{config=null;}
    // No answer from a server we have synced with before means we are offline, not that sharing is gone.
    if(!config){if(!Object.keys(meta).length)return;config={sharing:true,login:false,signedIn:true};}
    if(!config||!config.sharing)return;
    api.active=true;options.ready?.();
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')cycle();else stopPhotos();});
    root.addEventListener('pagehide',stopPhotos);
    root.addEventListener('pageshow',()=>{if(!photoStream)cycle();});
    window.addEventListener('online',cycle);
    setInterval(()=>{if(document.visibilityState==='visible')cycle();},15000);
    if(config.login&&!config.signedIn)gate();else cycle();
  };
})(typeof window==='undefined'?null:window);
