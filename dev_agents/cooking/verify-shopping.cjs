const assert=require('node:assert/strict');
const S=require('./mobile/shopping.js');
const Sync=require('./mobile/sync.js');
const fridge={staples:['간장'],ingredients:[{name:'두부',quantity:'1모'}]};

let r=S.add([],['소고기','두부','간장','계란','달걀',' '],{for:'소고기 무국',pantry:fridge});
assert.deepEqual(r.list.map(i=>i.name),['소고기','계란']);
assert.equal(r.added,2);assert.equal(r.skipped,3);
assert.equal(r.list[0].for,'소고기 무국');
assert.match(r.list[0].at,/^\d{4}-\d{2}-\d{2}$/);

r=S.add(r.list,'대파, 소고기');
assert.deepEqual(r.list.map(i=>i.name),['소고기','계란','대파']);
assert.equal(r.skipped,1);
assert.ok(S.has(r.list,'쇠고기'));

assert.deepEqual(S.remove(r.list,'계란').map(i=>i.name),['소고기','대파']);

const b=S.bought(r.list,fridge,['소고기','대파']);
assert.deepEqual(b.list.map(i=>i.name),['계란']);
assert.deepEqual(b.moved,['소고기','대파']);
assert.deepEqual(b.pantry.ingredients.map(i=>i.name),['두부','소고기','대파']);
assert.equal(b.pantry.ingredients[0].quantity,'1모');

assert.deepEqual(S.normalize([null,{name:''},{name:'우유',at:'bad'},{name:'우유'}]).map(i=>i.name),['우유']);
assert.equal(S.add([],Array.from({length:80},(_,n)=>`재료${String.fromCharCode(44032+n)}`)).list.length,S.MAX);

// Family sharing: both phones add, one buys; merge keeps both adds and the removal.
assert.ok(Sync.NAMES.includes('shopping'));
const spec=Sync.SPECS.shopping,base0=[{name:'우유',at:'2026-12-11'}],base=spec.base(base0);
const mine=[...base0,{name:'달걀',at:'2026-12-11'}],theirs=[{name:'대파',at:'2026-12-11'}];
assert.deepEqual(spec.merge(base,mine,theirs).map(i=>i.name).sort(),['달걀','대파']);
console.log('shopping ok');
