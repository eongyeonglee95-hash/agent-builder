const assert=require('node:assert/strict');
const F=require('./mobile/family.js');
const kid=(allergens,status='specified')=>({id:'child',name:'아이',kind:'child',age:7,allergens,allergyStatus:status});
const family=(...members)=>({...F.empty(),members});
const sprout={ingredients:[{name:'콩나물'},{name:'간장'}]};
assert.equal(F.assess(sprout,family(kid(['대두']))).blocked,true,'Soy ingredient excludes recipe');
assert.equal(F.assess(sprout,family(kid(['밀']))).label,'원문·제품 표시 확인','Soy sauce brand ingredients remain unknown');
assert.equal(F.assess({ingredients:[]},family(kid(['우유']))).label,'원문·제품 표시 확인','Missing ingredients cannot be treated as free of allergens');
assert.equal(F.assess(sprout,F.empty()).unknown,true,'No family data is unknown');
assert.equal(F.assess(sprout,family(kid([],'none'))).label,'재료 확인 필요','No reported allergy is not certification');
assert.equal(F.assess({ingredients:[{name:'아몬드 가루'}]},family(kid(['기타 견과류']))).blocked,true);
assert.equal(F.assess({ingredients:[{name:'버터'}]},family(kid(['우유']))).blocked,true);
assert.equal(F.assess({ingredients:[{name:'굴소스'}]},family(kid(['조개류']))).blocked,true);
assert.equal(F.assess(sprout,family(kid(['땅콩']))).blocked,false,'Do not equate soy and peanut allergies');
assert.equal(F.assess(sprout,family(kid(['대두']),{id:'adult',name:'나',allergens:[],allergyStatus:'none'}),['adult']).blocked,false,'Only selected eaters determine conflicts');
assert.deepEqual(F.normalize({members:[null,1,'bad']}).members,[]);
assert.equal(F.normalize(family(kid([]))).members[0].age,7);
for(const [age,stage] of [[null,'original'],[-1,'original'],[0,'child'],[12,'child'],[13,'teen'],[19,'teen'],[20,'adult'],[44,'adult'],[45,'mature'],[64,'mature'],[65,'senior'],[100,'senior'],[101,'original'],[1.5,'original']]){
  assert.equal(F.avatarStage({age}),stage);
  assert.equal(F.avatarStage({age,ageAvatar:false}),'original');
}
assert.equal(F.kindAtAge(17),'child');
assert.equal(F.kindAtAge(18),'adult');
for(const phrase of ['긴 생머리','긴생머리에','긴 생머리에 앞머리 없이']){
  assert.equal(F.faceFromText(phrase),'straight');
}
assert.equal(F.faceFromText('올림머리'),'knot');
assert.equal(F.faceFromText('단발'),'bob');
assert.equal(F.faceFromText(''),undefined);
for(const stage of ['original','child','teen','adult','mature','senior']){
  const cells=Object.keys(F.AVATARS).map(avatar=>F.portraitCell(avatar,stage));
  assert.equal(new Set(cells.map(c=>c.file+' '+c.position)).size,9);
  for(const {position} of cells)assert(position.split(' ').every(v=>parseFloat(v)>=0&&parseFloat(v)<=100));
}
const fixed=F.normalize(family({name:'가족',age:71,avatar:'bob',ageAvatar:false}));
assert.equal(F.avatarStage(F.normalize(fixed).members[0]),'original');
for(const avatar of Object.keys(F.AVATARS)){
  const profile=F.normalize(family({...kid(['대두']),avatar}));
  assert.equal(F.normalize(profile).members[0].avatar,avatar);
  assert.equal(F.assess(sprout,profile).blocked,true);
}
for(const avatar of [null,{},'toString','__proto__','<svg>']){
  assert.equal(F.normalize(family({...kid([]),avatar})).members[0].avatar,undefined);
}
for(const allergen of F.ALLERGENS){
  for(const name of [allergen,`${allergen} 100g`,`(${allergen})`,`${allergen}2개`]){
    assert.equal(F.assess({ingredients:[{name}]},family(kid([allergen]))).blocked,true,`Explicit excluded ingredient: ${name}`);
  }
}
for(const [allergen,name] of [['밀','메밀'],['게','들깨'],['게','게맛살'],['밀','밀크티']]){
  assert.equal(F.assess({ingredients:[{name}]},family(kid([allergen]))).blocked,false,`No unsupported substring inference: ${name}/${allergen}`);
}
console.log('PASS: avatar persistence, unknown avatars and family ingredient/unknown-state/selected-eater and literal-boundary cases. No safety certification.');
