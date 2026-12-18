/* Match ingredients by name and explicit quantities in compatible units. */
(function(root){
  const STAPLES=['소금','설탕','간장','참기름','식용유','후추','고춧가루','된장','고추장','식초','다진 마늘','참깨','들기름','맛술'];
  const QUICK=['쌀','콩나물','달걀','두부','대파','양파','감자','당근','소고기','닭다리살','무','버섯'];
  const empty=()=>({staples:[],ingredients:[],updatedAt:null});
  // Rough fridge days counted from the day an item was put in. A guide only: the date on the pack comes first.
  const SHELF=[['피클',90],['장아찌',90],['절임',60],['젓갈',60],['잼',60],['마요네즈',60],['케첩',60],['김치',30],['단무지',30],['깍두기',20],['콩나물',2],['숙주',2],['다진고기',1],['닭',2],['생선',2],['고등어',2],['연어',2],['오징어',2],['새우',2],['조개',1],['바지락',1],['굴',2],
    ['소고기',3],['돼지',3],['삼겹살',3],['목살',3],['시금치',3],['부추',3],['미나리',3],['순두부',3],['떡',3],['딸기',3],
    ['두부',4],['상추',4],['깻잎',4],['바나나',4],['쪽파',5],['버섯',5],['팽이',5],['오이',5],['애호박',5],['호박',5],['가지',5],['브로콜리',5],['토마토',5],['블루베리',5],['어묵',5],
    ['대파',7],['파프리카',7],['피망',7],['방울토마토',7],['우유',7],['햄',7],['베이컨',7],['새송이',7],['요거트',10],['요구르트',10],['무',10],['양배추',10],['배추',10],['단감',10],['귤',10],
    ['장조림',7],['반찬',4],['당근',14],['고구마',14],['치즈',14],['달걀',21],['감자',21],['사과',21],['양파',30],['버터',30]].sort((a,b)=>b[0].length-a[0].length);
  // Where it is kept. Guessed from the name until someone moves it; most things go in the fridge.
  const PLACES=['fridge','freezer','room'];
  const FREEZER=['냉동','만두','아이스크림','동그랑땡','너겟','돈가스','돈까스','떡갈비','얼음'];
  const ROOM=['쌀','감자','고구마','양파','바나나','라면','국수','파스타','밀가루','부침가루','튀김가루','통조림','참치캔','스팸'];
  // Snacks eaten as they are, not cooked with: left unticked when a photo is read.
  const SNACK=['과자','말랭이','전병','쿠키','비스킷','크래커','사탕','젤리','초콜릿','초코','스낵','칩','강정','약과','웨하스','캔디','껌','팝콘','양갱','유과','뻥튀기'];
  const isSnack=name=>{const k=key(name);return !!k&&SNACK.some(w=>k.includes(w));};
  // Used only for display order. Product names and family records keep their original values.
  const FOOD_TYPES=[
    /(?:채소|야채|나물|숙주|버섯|새송이|양송이|팽이|표고|느타리|양파|대파|쪽파|마늘|고추|당근|오이|감자|고구마|배추|상추|깻잎|시금치|부추|미나리|호박|가지|무|브로콜리|양상추|피망|파프리카|토마토|셀러리|샐러리|청경채|샐러드채소|치커리|케일|로메인|연근|우엉|양배추|옥수수|아스파라거스|생강|쑥갓|달래|냉이|애플민트|파)$/,
    /(?:고기|한우|한돈|다짐육|정육|오리훈제|훈제오리|닭|오리|삼겹살|목살|등심|안심|갈비|갈빗살|갈비살|차돌박이|양지|사태|채끝|우삼겹|대패삼겹|항정살|앞다리살|뒷다리살|앞다리|뒷다리|다리살|가슴살|닭다리|닭날개|닭봉|안창살|부채살|토시살|우둔살|설도|소시지|소세지|베이컨|햄)$/,
    /(?:생선|해물|해산물|새우|오징어|연어|고등어|갈치|삼치|가자미|대구|명태|동태|황태|멸치|참치|꽃게|조개|바지락|홍합|전복|굴|문어|낙지|주꾸미|미역|다시마|어묵)$/,
    /(?:달걀|계란|유정란|구운란|반숙란|메추리알|특란|대란|우유|치즈|버터|요거트|요구르트|두부|두유|콩)$/,
    /(?:사과|딸기|바나나|포도|블루베리|귤|오렌지|레몬|키위|참외|수박|복숭아|망고|단감|멜론|배)$/,
    /(?:쌀|현미|잡곡|보리|귀리|밀가루|떡|국수|라면|파스타|면|빵)$/,
    /(?:소금|설탕|간장|된장|고추장|후추|기름|식용유|식초|깨|맛술|케첩|마요네즈|소스|가루)$/
  ];
  // Fridge groups by food type (12/11): same order as FOOD_TYPES, last one is everything else.
  const KINDS=[['veg','채소'],['meat','정육'],['fish','수산'],['dairy','달걀·유제품·두부'],['fruit','과일'],['grain','쌀·면·빵'],['sauce','양념·소스'],['etc','그 밖']];
  function foodType(name){
    const product=key(name).replace(/(?:국거리(?:용)?|불고기용|볶음용|조림용|구이용|찌개용|볶음탕용|슬라이스)$/,'');
    const rank=FOOD_TYPES.findIndex(pattern=>pattern.test(product));
    return rank<0?FOOD_TYPES.length:rank;
  }
  const koreanNames=new Intl.Collator('ko',{numeric:true});
  function shelfRows(items,now=new Date()){
    return items.map((i,n)=>({i,n,f:freshness(i,now),type:foodType(i.name)}))
      .sort((a,b)=>a.type-b.type || (a.f?.left??Infinity)-(b.f?.left??Infinity) || koreanNames.compare(a.i.name,b.i.name));
  }
  // A saved shelf overrides the display grouping. Keep fridge/freezer/room intact for older phones.
  function fridgeShelf(item){
    if(item.shelf==='upper'||item.shelf==='lower')return item.shelf;
    const kind=KINDS[foodType(item.name)][0];
    return ['veg','fruit','meat','fish'].includes(kind)&&key(item.name)!=='콩나물'?'lower':'upper';
  }
  function remainingLabel(f){
    if(!Number.isFinite(f?.left))return '기한 미확인';
    let label;
    if(f.left<0)label=`${-f.left}일 지남`;
    else if(f.left===0)label='오늘까지';
    else label=`${f.left}일 남음`;
    return f.guess?`예상 ${label}`:label;
  }
  function placeOf(item){if(item&&PLACES.includes(item.place))return item.place;const k=key(item&&item.name);if(!k)return 'fridge';if(FREEZER.some(w=>k.includes(w)))return 'freezer';if(ROOM.some(w=>k===w||k.endsWith(w)))return 'room';return 'fridge';}
  const dayOf=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))?value:null;
  const today=(now=new Date())=>`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  function shelfDays(name){const k=key(name);const hit=SHELF.find(([word])=>k.includes(word));return hit?hit[1]:null;}
  // 'over' past the usual days, 'soon' on the last day or the day before, 'ok' otherwise; null when we cannot tell.
  function freshness(item,now=new Date()){
    const day=d=>Math.round((Date.parse(today(now))-Date.parse(d))/86400000),useBy=dayOf(item&&item.useBy);
    if(useBy){const left=-day(useBy);return {age:null,limit:null,left,useBy,state:left<0?'over':left<=1?'soon':'ok'};}
    const added=dayOf(item&&item.addedAt);if(!added)return null;
    // Frozen without a pack date: no guess. We do not stretch fridge days for the freezer.
    const age=Math.max(0,day(added)),limit=placeOf(item)==='freezer'?null:shelfDays(item.name);
    if(limit==null)return {age,limit:null,left:null,state:'ok'};
    const left=limit-age,d=new Date(Date.parse(added)+limit*86400000);return {age,limit,left,useBy:d.toISOString().slice(0,10),guess:true,state:left<0?'over':left<=1?'soon':'ok'};
  }
  const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,60):'';
  function key(value){
    const name=clean(value).replace(/\s*\d.*$/,'').replace(/\s*\([^)]*\)\s*/g,'').replace(/\s/g,'').toLowerCase();
    return ({계란:'달걀',쇠고기:'소고기',백미:'쌀',통깨:'참깨',깨:'참깨'})[name]||name;
  }
  function normalize(input){
    const p=empty(),seen=new Set();
    if(!input||typeof input!=='object')return p;
    for(const name of Array.isArray(input.staples)?input.staples:[]){const n=clean(name),k=key(n);if(k&&!seen.has(k)){p.staples.push(n);seen.add(k);}if(p.staples.length>=40)break;}
    for(const item of Array.isArray(input.ingredients)?input.ingredients:[]){if(!item||typeof item!=='object')continue;const name=clean(item.name),k=key(name);if(k&&!seen.has(k)){const added=dayOf(item.addedAt),useBy=dayOf(item.useBy),entry={name,quantity:clean(item.quantity)};if(added)entry.addedAt=added;if(useBy)entry.useBy=useBy;if(PLACES.includes(item.place))entry.place=item.place;if(item.shelf==='upper'||item.shelf==='lower')entry.shelf=item.shelf;p.ingredients.push(entry);seen.add(k);}if(p.ingredients.length>=100)break;}
    // Keep the legacy staples array as the list a recipe can actually use.
    // A depleted jar is only a reminder, never a second fridge ingredient.
    const active=new Set(p.staples.map(key)),tracked=new Set(),stock=[];
    for(const item of Array.isArray(input.spiceStock)?input.spiceStock:[]){
      const name=clean(item?.name),k=key(name);
      if(!k||tracked.has(k))continue;
      if(((item.level==='low'||item.level==='mid')&&active.has(k))||(item.level==='out'&&!seen.has(k))){
        const entry={name,level:item.level};
        if(item.level==='out'&&Number.isInteger(item.slot)&&item.slot>=0&&item.slot<40)entry.slot=item.slot;
        stock.push(entry);tracked.add(k);
      }
      if(stock.length>=80)break;
    }
    if(stock.length)p.spiceStock=stock;
    p.updatedAt=typeof input.updatedAt==='string'&&!Number.isNaN(Date.parse(input.updatedAt))?input.updatedAt:null;
    return p;
  }
  function names(input){const p=normalize(input);return [...p.staples,...p.ingredients.map(i=>i.name)];}
  function spiceLevel(p,name){
    const k=key(name);
    return p.spiceStock?.find(i=>key(i.name)===k)?.level||(p.staples.some(n=>key(n)===k)?'full':null);
  }
  function setSpice(input,name,level){
    const p=normalize(input),k=key(name);
    if(!k||p.ingredients.some(i=>key(i.name)===k))return null;
    const position=p.staples.findIndex(n=>key(n)===k);
    const old=p.spiceStock?.find(i=>key(i.name)===k);
    const slot=position<0?old?.slot:position;
    p.spiceStock=(p.spiceStock||[]).filter(i=>key(i.name)!==k);
    if(level==='out'||level===null)p.staples=p.staples.filter(n=>key(n)!==k);
    else if(position<0){
      if(p.staples.length>=40)return null;
      p.staples.splice(slot??p.staples.length,0,clean(name));
    }
    if(level==='low'||level==='mid'||level==='out')p.spiceStock.push({name:clean(name),level,slot});
    return normalize(p);
  }
  // Only compare explicit numeric amounts. "한 봉지" or a range cannot tell us a weight.
  function shortage(i,quantity,factor){
    if(!Number.isFinite(i.amount)||i.amount<=0||typeof i.unit!=='string'||!quantity)return '';
    const measured=quantity.trim().match(/^(\d+(?:\.\d+)?)\s*(g|kg|ml|l|개|모|대|장|컵|큰술|작은술)$/i);
    if(!measured)return '';
    const unit=i.unit.toLowerCase(),stockUnit=measured[2].toLowerCase();
    const base=u=>({kg:'g',l:'ml'})[u]||u;
    const scale=u=>u==='kg'||u==='l'?1000:1;
    if(base(unit)!==base(stockUnit))return '';
    const diff=Number((i.amount*factor*scale(unit)-Number(measured[1])*scale(stockUnit)).toFixed(2));
    return diff>0?diff+base(unit):'';
  }
  function match(recipe,input,servings){
    const stock=normalize(input),owned=new Map(stock.staples.map(n=>[key(n),'']));
    for(const item of stock.ingredients)owned.set(key(item.name),item.quantity);
    const seen=new Set(),have=[],missing=[],shortages=Object.create(null);
    const factor=servings&&recipe.servings?servings/recipe.servings:1;
    for(const i of recipe.ingredients||[]){
      const name=clean(i?.name),k=key(name);
      if(!k||['물','생수'].includes(k)||seen.has(k))continue;
      seen.add(k);
      const short=shortage(i,owned.get(k),factor);
      if(short)shortages[k]=short;
      (owned.has(k)&&!short?have:missing).push(name);
    }
    return {have,missing,shortages,total:have.length+missing.length,configured:owned.size>0};
  }
  function merge(current,incoming){
    const a=normalize(current),b=normalize(incoming);
    const existing=new Set(names(a).map(key));
    for(const item of a.spiceStock||[])existing.add(key(item.name));
    const spiceStock=[...(a.spiceStock||[]),...(b.spiceStock||[]).filter(i=>!existing.has(key(i.name)))];
    return normalize({spiceStock,staples:[...a.staples,...b.staples.filter(n=>!existing.has(key(n)))],ingredients:[...a.ingredients,...b.ingredients.filter(i=>!existing.has(key(i.name)))],updatedAt:a.updatedAt||b.updatedAt});
  }
  function addMany(input,text){
    const p=normalize(input),seen=new Set(names(p).map(key));let added=0,skipped=0;
    for(const raw of String(text||'').split(/[,\n]+/)){
      const name=clean(raw),k=key(name);if(!k)continue;
      if(seen.has(k)||p.ingredients.length>=100){skipped++;continue;}
      p.ingredients.push({name,quantity:'',addedAt:today()});seen.add(k);added++;
    }
    return {pantry:normalize(p),added,skipped};
  }
  function usingIngredients(recipes,input){
    const p=normalize(input);if(!p.ingredients.length)return [];
    return recipes.filter(r=>match(r,{ingredients:p.ingredients}).have.length>0);
  }
  // A-3: fridge results in three groups. Seasonings from the usual list don't count as "to buy".
  function sortOut(recipes,input,buyMax=2){
    const seasoning=new Set(STAPLES.map(key)),out={ready:[],buy:[],rest:[]};
    for(const recipe of usingIngredients(recipes,input)){
      const m=match(recipe,input),toBuy=m.missing.filter(n=>!seasoning.has(key(n))),check=m.missing.filter(n=>seasoning.has(key(n)));
      const row={recipe,have:m.have,toBuy,check};
      (toBuy.length===0?out.ready:toBuy.length<=buyMax?out.buy:out.rest).push(row);
    }
    const by=(a,b)=>a.toBuy.length-b.toBuy.length||b.have.length-a.have.length;
    out.ready.sort(by);out.buy.sort(by);out.rest.sort(by);
    return out;
  }
  const api={KINDS,foodType,STAPLES,QUICK,SHELF,PLACES,SNACK,isSnack,placeOf,fridgeShelf,shelfRows,remainingLabel,empty,key,normalize,names,spiceLevel,setSpice,match,merge,addMany,usingIngredients,sortOut,today,shelfDays,freshness};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TablePantry=api;
})(typeof window==='undefined'?null:window);
