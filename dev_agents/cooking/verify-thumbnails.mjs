// Isolated provider and storage. Concurrent requests and a server restart must reuse the same image.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Thumbnails } from './lib/thumbnails.mjs';
import { dishPhotoSpec } from './lib/dish-photo.mjs';
import photos from './mobile/food-photos.js';

const dir = await mkdtemp(join(tmpdir(), 'table-thumbnails-'));
const env = {OPENAI_API_KEY:'test-only', THUMBNAIL_DAILY_LIMIT:'2'};
let calls = 0;
let sent;
const fakeImage = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
const provider = async (url,options) => {
  sent = {url,...options};
  calls++;
  await new Promise(resolve => setTimeout(resolve, 20));
  return Response.json({data:[{b64_json:fakeImage.toString('base64')}]});
};
const first = new Thumbnails(env,dir,provider);
const second = new Thumbnails(env,dir,provider);
try {
  assert.equal(await first.resolve('ingredient',' 계란 '),'assets/market/eggs.jpg');
  assert.equal(await first.resolve('dish','달걀 볶음밥'),'assets/tableware/egg-rice.jpg');
  assert.equal(await first.resolve('dish','된장 두부찌개',false),'assets/tableware/tofu-stew.jpg');
  assert.equal(await first.resolve('dish','고등어구이',false),'assets/tableware/grilled-mackerel.jpg');
  assert.deepEqual(['간장 두부조림','고등어구이','김치양배추볶음'].map(photos.tableSurface),['apricot','sage','sky']);
  assert.equal(photos.tableSurface('달걀 볶음밥'),photos.tableSurface('계란볶음밥'));
  assert.equal(photos.tableSurface('미역 볶음밥'),photos.tableSurface('미역볶음밥'));
  assert.equal(await first.resolve('ingredient','연근',false),null);
  assert.equal(calls,0);
  const [a,b] = await Promise.all([first.resolve('ingredient','연 근'),first.resolve('ingredient','연근')]);
  assert.equal(a,b);
  assert.equal(await second.resolve('ingredient','연근'),a);
  assert.equal(calls,1);
  assert.equal(sent.url,'https://api.openai.com/v1/images/generations');
  assert.equal(sent.headers['content-type'],'application/json');
  assert.deepEqual(Buffer.from(second.image(a.split('/').pop().split('.')[0])),fakeImage);
  const fail = new Thumbnails(env,dir,async()=>Response.error());
  try { await assert.rejects(fail.resolve('dish','연근'),/thumbnail_unavailable/); }
  finally { fail.database?.close(); }
  assert.equal(await second.resolve('dish','연근',false),null);
  await assert.rejects(second.resolve('dish','새 메뉴'),/thumbnail_limit/);
  assert.equal(await second.resolve('ingredient','연근',false),a);
  await assert.rejects(first.resolve('other','연근'),/invalid_request/);
  env.THUMBNAIL_DAILY_LIMIT = '3';
  await assert.rejects(first.resolve('dish','감자조림',true,{course:'잘못된 분류'}),/invalid_request/);
  const guide = {course:'반찬',appearance:'한입 크기로 썬 감자를 간장에 졸인다.'};
  const spec = dishPhotoSpec('감자조림',guide);
  const [dish,duplicate] = await Promise.all([
    first.resolve('dish','감자조림',true,guide),first.resolve('dish','감자 조림',true,guide)
  ]);
  assert.equal(dish,duplicate);
  assert.equal(await second.resolve('dish','감자조림',false),dish);
  assert.equal(calls,2);
  assert.equal(sent.url,'https://api.openai.com/v1/images/edits');
  assert.ok(sent.body instanceof FormData);
  assert.equal(sent.body.get('prompt'),spec.prompt);
  assert.ok(spec.prompt.includes(guide.appearance));
  assert.equal(sent.body.get('output_format'),'webp');
  const image = sent.body.get('image');
  assert.equal(image.type,'image/jpeg');
  assert.equal(image.name,'sprout-chives.jpg');
  assert.deepEqual(Buffer.from(await image.arrayBuffer()),await readFile(spec.reference));
  assert.match(dishPhotoSpec('미역국',{course:'국'}).reference,/(seaweed-soup|tofu-stew|doenjang-soup)\.jpg$/);
  assert.match(dishPhotoSpec('덮밥',{course:'한끼'}).reference,/(egg-rice|sprout-rice|chicken-rice)\.jpg$/);
  assert.match(dishPhotoSpec('새 요리').reference,/collection\.jpg$/);
  console.log('PASS presets, review lookup, shared concurrent generation, persistent reuse, kind isolation, failure and persisted daily budget');
} finally {
  first.database?.close();second.database?.close();await rm(dir,{recursive:true,force:true});
}
