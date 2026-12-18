// Comparison only. Production images still use the existing provider and review queue.
import {parseArgs} from 'node:util';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {homePhotoBrief,mealPreset} from '../lib/dish-photo.mjs';

const usage = 'npm run photo:nano -- "된장 두부찌개" [--appearance "완성 모습"] [--generate]';
const model = 'gemini-nano-banana-3';
const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions';

async function main() {
  const {positionals,values} = parseArgs({allowPositionals:true, options:{
    appearance:{type:'string'}, generate:{type:'boolean'}, help:{type:'boolean'}
  }});
  if (values.help) {
    console.log(usage+'\n기본은 요청 미리보기입니다. --generate를 붙이면 Gemini API를 한 번 호출하며 요금이 발생할 수 있습니다.');
    return;
  }
  if (positionals.length !== 1) throw Error(usage);
  const name=positionals[0].trim();
  const description=values.appearance?.trim();
  if(!name||name.length>120||(!description&&!mealPreset(name))||description?.length>1200)throw Error(usage);
  const {references:[reference],prompt}=homePhotoBrief(name,description);
  const image = await readFile(reference);
  const preview = {model, aspect_ratio:'3:4', reference, prompt};
  if (!values.generate) {
    console.log(JSON.stringify(preview,null,2));
    return;
  }

  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw Error('GEMINI_API_KEY가 없어 이미지를 요청하지 않았습니다.');
  const folder = new URL('../.data/nano-banana/',import.meta.url);
  await mkdir(folder,{recursive:true});
  const response = await fetch(endpoint,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(175000),
    headers:{'Content-Type':'application/json','x-goog-api-key':key,'Api-Revision':'2026-05-20'},
    body:JSON.stringify({
      model, store:false,
      input:[{type:'text',text:prompt},{type:'image',mime_type:'image/jpeg',data:image.toString('base64')}],
      response_format:{type:'image',aspect_ratio:preview.aspect_ratio}
    })
  });
  if (!response.ok) throw Error('Gemini 이미지 요청 실패 (HTTP '+response.status+')');
  const result = await response.json();
  const part = result.steps?.filter(step=>step.type==='model_output')
    .flatMap(step=>step.content||[]).find(part=>part.type==='image' && part.data);
  const bytes = Buffer.from(part?.data||'','base64');
  let ext;
  if (bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))) ext='png';
  else if (bytes[0]===255 && bytes[1]===216 && bytes[2]===255) ext='jpg';
  else if (bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP') ext='webp';
  if (!ext || bytes.length<24) throw Error('Gemini 응답에 저장할 이미지가 없습니다.');
  const file = fileURLToPath(new URL(randomUUID()+'.'+ext,folder));
  await writeFile(file,bytes,{flag:'wx'});
  console.log(JSON.stringify({...preview,file},null,2));
}

main().catch(error=>{
  console.error(error.message);
  process.exitCode=1;
});
