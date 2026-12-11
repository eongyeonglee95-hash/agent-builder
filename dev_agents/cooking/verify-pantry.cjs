const assert=require('node:assert/strict');
const P=require('./mobile/pantry.js');
assert.deepEqual(P.normalize(undefined),P.empty());
{const now=new Date('2026-12-11T10:00:00');
 assert.equal(P.freshness({name:'두부',addedAt:'2026-12-10'},now).useBy,'2026-12-14','Guessed date from usual days');
 assert.equal(P.freshness({name:'배추김치',addedAt:'2026-12-01'},now).limit,30,'김치 beats 배추');
 assert.equal(P.freshness({name:'오이피클',addedAt:'2026-11-01'},now).state,'ok','Pickles keep for months');
 const pack=P.freshness({name:'두부',addedAt:'2026-12-01',useBy:'2026-12-12'},now);assert.equal(pack.state,'soon');assert.ok(!pack.guess,'Pack date wins over the guess');
 assert.equal(P.normalize({ingredients:[{name:'우유',useBy:'2026-12-12'}]}).ingredients[0].useBy,'2026-12-12');
 assert.equal(P.normalize({ingredients:[{name:'우유',useBy:'nope'}]}).ingredients[0].useBy,undefined);}
assert.deepEqual(P.normalize({staples:[null,12,'간장',' 간장 '],ingredients:[null,{name:'간장'},{name:'계란',quantity:'3개'},{name:'달걀'}]}),{staples:['간장'],ingredients:[{name:'계란',quantity:'3개'}],updatedAt:null});
const pantry={staples:['간장','참깨'],ingredients:[{name:'콩나물',quantity:'반 봉지'},{name:'쌀',quantity:'1컵'},{name:'달걀'}]};
const match=P.match({ingredients:[{name:'콩나물'},{name:'쌀'},{name:'간장'},{name:'깨'},{name:'대파'},{name:'물'}]},pantry);
assert.deepEqual(match.have,['콩나물','쌀','간장','깨']);assert.deepEqual(match.missing,['대파']);assert.equal(match.total,5);
assert.deepEqual(P.match({ingredients:[{name:'계란 3개'}]},pantry).have,['계란 3개']);
assert.deepEqual(P.match({ingredients:[{name:'쌀'}]},{ingredients:[{name:'밥'}]}).have,[],'Raw rice is not cooked rice');
assert.deepEqual(P.match({ingredients:[{name:'양파'}]},{ingredients:[{name:'대파'}]}).have,[]);
assert.deepEqual(P.match({ingredients:[{name:'우유'}]},{ingredients:[{name:'두유'}]}).have,[]);
assert.deepEqual(P.match({ingredients:[{name:'간장'}]},{staples:['진간장']}).have,[],'Different sauce products are not automatically equivalent');
assert.equal(P.match({ingredients:[{name:'콩나물 900g'}]},pantry).have.length,1,'Name match does not assert enough quantity');
const merged=P.merge({ingredients:[{name:'쌀',quantity:'2kg'}],staples:['소금']},{ingredients:[{name:'쌀',quantity:'1kg'},{name:'두부'}],staples:['쌀','설탕']});
assert.deepEqual(merged.ingredients,[{name:'쌀',quantity:'2kg'},{name:'두부',quantity:''}]);assert.deepEqual(merged.staples,['소금','설탕']);
assert.equal(P.normalize({ingredients:Array.from({length:150},(_,i)=>({name:String.fromCodePoint(0xac00+i)}))}).ingredients.length,100);
console.log('PASS: pantry normalization, aliases, distinct products, partial name matching, quantity semantics, merge preservation and limits.');
// B-5: storage place — guessed from the name, kept when moved; no guessed countdown in the freezer.
{const P=require('./mobile/pantry.js'),a=require('node:assert/strict');
a.equal(P.placeOf({name:'냉동만두'}),'freezer');a.equal(P.placeOf({name:'감자'}),'room');a.equal(P.placeOf({name:'김치'}),'fridge');a.equal(P.placeOf({name:'두부',place:'freezer'}),'freezer');
a.deepEqual(P.normalize({ingredients:[{name:'두부',place:'freezer'},{name:'우유',place:'x'}]}).ingredients.map(i=>i.place),['freezer',undefined]);
a.equal(P.freshness({name:'소고기',addedAt:'2026-12-01',place:'freezer'},new Date('2026-12-11')).left,null);
a.equal(P.freshness({name:'소고기',addedAt:'2026-12-01'},new Date('2026-12-11')).state,'over');
console.log('PASS: storage place');}
// Snacks are left unticked after a photo read.
{const P=require('./mobile/pantry.js');for(const n of ['고구마말랭이','땅콩 쌀전병','감자칩','초코파이','젤리'])assert.ok(P.isSnack(n),n);for(const n of ['고구마','땅콩','쌀','감자','두부','우유'])assert.ok(!P.isSnack(n),n);console.log('PASS: snacks');}

// Display sorting must preserve the stored indices used to edit and move each item.
{
 const now=new Date('2026-12-11T12:00:00');
 const items=[
   {name:'돼지 앞다리살',useBy:'2026-12-16'},
   {name:'두부',addedAt:'2026-12-10'},
   {name:'깐양파'},
   {name:'한우 다짐육',useBy:'2026-12-14'},
   {name:'무농약 시금치',useBy:'2026-12-13'},
   {name:'닭다리살',place:'freezer',addedAt:'2026-12-10'},
   {name:'고구마말랭이'},
 ];
 const rows=P.shelfRows(items,now);
 assert.deepEqual(rows.map(row=>row.n),[4,2,3,0,5,1,6]);
 assert.ok(rows.every(row=>row.i===items[row.n]));
 assert.deepEqual(rows.map(row=>P.remainingLabel(row.f)),[
   '2일 남음','기한 미확인','3일 남음','5일 남음','기한 미확인','예상 3일 남음','기한 미확인'
 ]);
 for(const [item,label] of [
   [{name:'달걀',useBy:'2026-12-11'},'오늘까지'],
   [{name:'두부',addedAt:'2026-12-08',useBy:'2026-12-09'},'2일 지남'],
   [{name:'두부',addedAt:'2026-12-06'},'예상 1일 지남'],
   [{name:'두부',addedAt:'2026-12-07'},'예상 오늘까지'],
   [{name:'냉동 새우',useBy:'2027-01-01'},'21일 남음'],
 ])assert.equal(P.remainingLabel(P.freshness(item,now)),label);
 console.log('PASS: ingredients sorted together, original indices and pack/estimated/unknown countdowns');
}
