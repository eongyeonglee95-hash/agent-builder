// All network calls are replaced by local fixtures.
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {PhotoCandidates} from './lib/photo-candidates.mjs';
import {PhotoReview} from './lib/photo-review.mjs';
import {Thumbnails} from './lib/thumbnails.mjs';

const dir=await mkdtemp(join(tmpdir(),'hankki-nano-'));
const fixture=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
const sample=JSON.parse(await readFile('reviews/B-67/2026-12-18-compare/generation.json','utf8'));
const expected=sample.items.find(p=>p.file==='tofu.png').prompt;
const name='된장 두부찌개';
const mock=join(dir,'mock.mjs');
const run=(script,...args)=>JSON.parse(execFileSync(process.execPath,['--import',mock,'scripts/'+script+'.mjs',...args],{
  encoding:'utf8',env:{GEMINI_API_KEY:'mock',MOCK_DIR:dir}
}));
let sent;
const cache=new Thumbnails({OPENAI_API_KEY:'mock'},dir,async(url,{body})=>{
  sent={url,body};
  return Response.json({data:[{b64_json:fixture.toString('base64')}]});
});
try{
  await writeFile(mock,`
    import {appendFileSync} from 'node:fs';
    globalThis.fetch=async (url,init)=>{
      const {model,input,response_format,store}=JSON.parse(init.body);
      appendFileSync(process.env.MOCK_DIR+'/calls',JSON.stringify({url,model,store,response_format,
        prompt:input[0].text,jpeg:input[1].mime_type,auth:init.headers['x-goog-api-key']==='mock'})+'\\n');
      return Response.json({steps:[{type:'model_output',content:[
        {type:'text',text:'photo'},{type:'image',data:'${fixture.toString('base64')}'}
      ]}]});
    };
  `);
  const preview=run('nano-banana',name);
  assert.equal(preview.prompt,expected);
  assert.equal(preview.reference,resolve(sample.reference));
  const home=run('home-photo','--request','된장두부찌개');
  assert.equal(home.prompt,expected);
  assert.deepEqual(home.referenced_image_paths,[preview.reference]);
  const square=run('dish-photo',name,'--brief');
  assert.equal(square.prompt,expected.replace('세로 3:4','정사각형 1:1'));
  assert.equal(square.reference,preview.reference);
  assert.doesNotMatch(run('home-photo',name,'--appearance','두부를 썰어 넣기').prompt,/쌀뜨물/);
  assert.doesNotMatch(run('home-photo','배추 된장국').prompt,/쌀뜨물/);
  assert.doesNotMatch(run('nano-banana','미역국','--appearance','새 조리법').prompt,/쌀뜨물/);
  const soup = run('home-photo','--request','소고기 미역국');
  assert.match(soup.prompt,/작은 양지 조각/);
  assert.match(soup.prompt,/국물에 자연스럽게 잠겨/);
  assert.doesNotMatch(soup.prompt,/두부|김치/);
  assert.deepEqual(soup.referenced_image_paths,[preview.reference]);
  assert.equal(run('dish-photo','소고기미역국','--brief').prompt,soup.prompt.replace('세로 3:4','정사각형 1:1'));
  assert.doesNotMatch(run('home-photo','소고기미역국','--appearance','별도 조리법').prompt,/작은 양지/);
  assert.doesNotMatch(run('dish-photo','조개미역국','--brief').prompt,/작은 양지/);
  for(const args of [[name,'--generate'],['미역국'],[name,'--unknown']]){
    const p=spawnSync(process.execPath,['--import',mock,'scripts/nano-banana.mjs',...args],{env:{MOCK_DIR:dir}});
    assert.equal(p.status,1);
  }
  await assert.rejects(readFile(join(dir,'calls')),{code:'ENOENT'});
  const result=run('nano-banana',name,'--generate');
  assert.equal(result.file.startsWith(resolve('.data/nano-banana')+'/'),true);
  try{ assert.deepEqual(await readFile(result.file),fixture); }
  finally{ await rm(result.file); }
  assert.deepEqual(JSON.parse(await readFile(join(dir,'calls'),'utf8')),{
    url:'https://generativelanguage.googleapis.com/v1beta/interactions',model:'gemini-nano-banana-3',
    store:false,response_format:{type:'image',aspect_ratio:'3:4'},prompt:expected,jpeg:'image/jpeg',auth:true
  });

  const reviews=new PhotoReview(resolve('mobile'),cache);
  const candidates=new PhotoCandidates(reviews);
  for(const [id,brief] of [['fsk-137',expected],['seaweed-wtable',soup.prompt]]){
    const item=candidates.list().find(r=>r.recipes.length===1 && r.recipes[0].id===id
      && r.areas.some(area=>['오늘 한끼','홈 후보'].includes(area)));
    assert.ok(item);
    sent=undefined;
    const job=candidates.start({id:item.id,revision:0,published:null,job:null,confirmCost:true,feedback:'조금 더 밝게'});
    await candidates.pending.get(job);
    assert.equal(sent.url,'https://api.openai.com/v1/images/edits');
    assert.equal(sent.body.get('size'),'1152x1536');
    assert.ok(sent.body.get('prompt').startsWith(brief));
    assert.match(sent.body.get('prompt'),/조금 더 밝게/);
    assert.deepEqual(sent.body.getAll('image[]').map(file=>file.name),['chicken-reference.jpg']);
    assert.equal(candidates.list().find(r=>r.id===item.id).job.state,'ready');
  }
  assert.deepEqual(candidates.policy().replacements,{});
  console.log('PASS B-67 prompt, opt-in Gemini comparison, isolated output, OpenAI review candidate');
}finally{
  cache.database?.close();
  await rm(dir,{recursive:true,force:true});
}
