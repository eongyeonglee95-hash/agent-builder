// Keep the shared brief in PHOTO_GUIDE.md. This command has no network side effects.
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isGroundTofu } from '../lib/soup-photo.mjs';
import { homeTemplate, homePhotoBrief, dishStyle } from '../lib/dish-photo.mjs';

const {positionals, values} = parseArgs({options:{appearance:{type:'string'},main:{type:'boolean'},legacy:{type:'boolean'},request:{type:'boolean'}},allowPositionals:true});
if (values.legacy && values.main) throw Error('--legacy와 --main은 함께 쓸 수 없습니다.');
const main = !values.legacy;

const appearances = new Map([
  ['달걀볶음밥', 'In a shallow off-white Korean ceramic bowl serve fluffy fried short-grain rice loosely mixed with tender scrambled egg curds, small cubes of pan-seared pink luncheon meat and fine scallion rings. Individual pearly rice grains, soft pale gold, no carrots or peas.'],
  ['배추된장국', 'In a low '+(main ? 'speckled ivory Korean soup bowl' : 'dark earthenware Korean soup pot')+' serve light tan, slightly cloudy doenjang broth with plenty of tender pale yellow and green napa cabbage leaves, translucent white cabbage stems, a few small tofu cubes and sliced scallion. The folded cabbage leaves are the focus. A light soup, no mushrooms, potatoes or chili.'],
  ['간장닭다리구이', 'On a shallow ivory stoneware plate serve pan-grilled boneless chicken thighs, sliced across the grain, browned and lightly glazed with a thin amber soy sauce, with a few charred lengths of green onion and softened onion wedges. Realistic caramelized edges and moist cooked meat. No rice on the plate.']
]);

const dish = positionals[0]?.trim();
if (main) {
  const trial = JSON.parse(await readFile(new URL('../docs/home-photos/trial-01.json',import.meta.url),'utf8'));
  for (const entry of trial.photos) appearances.set(entry.dish.replace(/\s+/g,''),entry.appearance);
}
const appearance = values.appearance?.trim() || appearances.get(dish?.replace(/\s+/g, ''));
if (positionals.length !== 1 || !dish || (!appearance && !(main && isGroundTofu(dish)))) {
  console.error('메뉴명과 완성 모습을 입력해 주세요. 예) npm run photo:home -- "감자조림" --appearance "간장에 졸인 감자를 백자 접시에 담는다."');
  process.exit(1);
}
const source = new URL('../PHOTO_GUIDE.md', import.meta.url);
const guide = await readFile(source,'utf8');
const template = main
  ? guide.match(/^```home-photo-main\r?\n([\s\S]*?)^```\s*$/m)?.[1]
  : guide.match(/^```home-photo\r?\n([\s\S]*?)^```\s*$/m)?.[1];
if (!template?.includes('{{dish}}') || !template.includes('{{appearance}}') || (main && !template.includes('{{style}}'))) {
  throw Error('PHOTO_GUIDE.md의 home-photo 문단과 두 자리표시자를 확인하세요.');
}
if (main && template.trim()!==homeTemplate) throw Error('PHOTO_GUIDE.md와 운영 생성 문구를 맞춰 주세요.');
const asset=guide.match(/^!\[[^\]]*\]\((mobile\/assets\/[^)]+)\)/m)?.[1];
if (!main && !asset) throw Error('PHOTO_GUIDE.md에서 기준 사진을 찾지 못했습니다.');
const fields={dish,appearance,style:dishStyle};
const {references,prompt}=main ? homePhotoBrief(dish,appearance) : {
  references:[fileURLToPath(new URL(asset,source))],
  prompt:template.trim().replace(/{{(dish|appearance|style)}}/g,(_,key)=>fields[key])
};
await Promise.all(references.map(path=>access(path)));
const request = {prompt,referenced_image_paths:references,transparent_background:false};
console.log(JSON.stringify(values.request ? request : {reference:references[0],references,prompt},null,2));
