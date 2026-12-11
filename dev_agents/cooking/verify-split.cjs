// A-3: fridge results split into 있는 재료로 / 한두 가지만 사면 / 장 보고 나서.
const assert=require('node:assert/strict');const P=require('./mobile/pantry.js');
const R=(id,...names)=>({id,ingredients:names.map(name=>({name}))});
const recipes=[R('ready','두부','대파','간장','소금'),R('one','두부','애호박','된장'),R('two','콩나물','쌀','소고기','무'),R('many','두부','돼지고기','김치','양파','당근'),R('none','닭다리살')];
const out=P.sortOut(recipes,{ingredients:[{name:'두부'},{name:'대파'},{name:'콩나물'},{name:'쌀'}],staples:['간장']});
assert.deepEqual(out.ready.map(r=>r.recipe.id),['ready']);
assert.deepEqual(out.ready[0].check,['소금']); // seasoning not saved → "양념 확인", not "사야 해요"
assert.deepEqual(out.buy.map(r=>r.recipe.id),['one','two']);
assert.deepEqual(out.buy[0].toBuy,['애호박']);assert.deepEqual(out.buy[1].toBuy,['소고기','무']);
assert.deepEqual(out.rest.map(r=>r.recipe.id),['many']);
assert.equal([...out.ready,...out.buy,...out.rest].some(r=>r.recipe.id==='none'),false);
assert.deepEqual(P.sortOut(recipes,{ingredients:[]}),{ready:[],buy:[],rest:[]});
console.log('split ok');
