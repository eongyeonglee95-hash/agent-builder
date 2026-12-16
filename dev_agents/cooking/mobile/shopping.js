/* Shopping list: what to buy, shared with the family. Bought items move into the fridge. */
(function(root){
  const P=root&&root.TablePantry?root.TablePantry:require('./pantry.js');
  const MAX=60;
  const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,60):'';

  // [{name, for?: recipe title, at: 'YYYY-MM-DD'}], one per ingredient, newest last.
  function normalize(list){
    const out=[],seen=new Set();
    for(const item of Array.isArray(list)?list:[]){
      if(!item||typeof item!=='object')continue;
      const name=clean(item.name),k=P.key(name);if(!k||seen.has(k))continue;
      const entry={name,at:/^\d{4}-\d{2}-\d{2}$/.test(item.at||'')?item.at:P.today()};
      const why=clean(item.for);if(why)entry.for=why;
      out.push(entry);seen.add(k);if(out.length>=MAX)break;
    }
    return out;
  }
  // Adds names not already on the list. With a fridge, skips what is already in it.
  function add(list,names,{for:why='',pantry=null,shortages=null,amounts=null}={}){
    const next=normalize(list),seen=new Set(next.map(i=>P.key(i.name)));
    const owned=new Set(pantry?P.names(pantry).map(P.key):[]);
    let added=0,skipped=0;
    for(const raw of Array.isArray(names)?names:String(names||'').split(/[,\n]+/)){
      const name=clean(raw),k=P.key(name);if(!k)continue;
      const short=shortages?.[k];
      if(seen.has(k)||(owned.has(k)&&!short)||next.length>=MAX){skipped++;continue;}
      const entry={name,at:P.today()};
      const qty=short?short+' 더':clean(amounts?.[k]);
      if(clean(why))entry.for=clean(qty?qty+' · '+why:why);
      next.push(entry);seen.add(k);added++;
    }
    return {list:next,added,skipped};
  }
  function remove(list,name){const k=P.key(name);return normalize(list).filter(i=>P.key(i.name)!==k);}
  // Bought: off the list and into the fridge (dated today). Already in the fridge stays as it is.
  function bought(list,pantry,names){
    const keys=new Set((Array.isArray(names)?names:[names]).map(P.key));
    const items=normalize(list),moved=items.filter(i=>keys.has(P.key(i.name)));
    let next=P.normalize(pantry);
    const done=[],food=[];
    for(const item of moved){
      if(!P.spiceLevel(next,item.name)){food.push(item.name);continue;}
      const refill=P.setSpice(next,item.name,'full');
      // If the shelf filled up while shopping, leave this entry on the list.
      if(refill){next=refill;done.push(item.name);}
    }
    const result=P.addMany(next,food.join('\n'));
    const stocked=new Set(P.names(result.pantry).map(P.key));
    done.push(...food.filter(n=>stocked.has(P.key(n))));
    const boughtKeys=new Set(done.map(P.key));
    return {list:items.filter(i=>!boughtKeys.has(P.key(i.name))),pantry:result.pantry,moved:done};
  }
  const has=(list,name)=>normalize(list).some(i=>P.key(i.name)===P.key(name));

  const api={MAX,normalize,add,remove,bought,has};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.TableShopping=api;
})(typeof window!=='undefined'?window:null);
