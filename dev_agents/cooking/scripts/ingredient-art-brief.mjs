// Provider-neutral request builder. No network, billing or production writes.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {parseArgs} from 'node:util';
const base=new URL('../design/ingredient-art/',import.meta.url);
const digest=b=>createHash('sha256').update(b).digest('hex');
try {
  const {values,positionals}=parseArgs({options:{style:{type:'string'},pilot:{type:'boolean'},reference:{type:'string'},'reference-approved':{type:'boolean'},help:{type:'boolean'}},allowPositionals:true});
  if(values.help){console.log('node scripts/ingredient-art-brief.mjs <item-id|all> [--style mini|friends] --pilot\nnode scripts/ingredient-art-brief.mjs <item-id|all> [--style mini|friends] --reference /absolute/reference.png --reference-approved');process.exit(0)}
  if(positionals.length!==1)throw Error('재료 ID 하나 또는 all을 지정하세요. --help로 사용법을 볼 수 있어요.');
  if(values.pilot&&(values.reference||values['reference-approved']))throw Error('기준 시안 생성과 승인된 기준 사용은 따로 실행하세요.');
  if(!values.pilot&&(!values.reference||!values['reference-approved']))throw Error('반복 생성에는 사용자가 선택한 기준 이미지와 --reference-approved가 필요해요. 첫 기준 시안은 --pilot을 사용하세요.');
  const registry=JSON.parse(fs.readFileSync(new URL('styles.json',base),'utf8'));
  const entry=registry.styles.find(x=>x.id===(values.style||registry.default));
  if(!entry)throw Error('없는 스타일이에요. mini 또는 friends를 선택하세요.');
  const raw=fs.readFileSync(new URL(entry.spec,base));const style=JSON.parse(raw);
  const items=JSON.parse(fs.readFileSync(new URL('items.json',base),'utf8'));
  const selected=positionals[0]==='all'?items:items.filter(x=>x.id===positionals[0]);
  if(!selected.length)throw Error('없는 재료 ID예요. items.json을 확인하세요.');
  if(values.pilot&&selected.length>3)throw Error('기준 그림은 한 번에 1~3개만 비교해요. 대량 생성 전에 기준을 선택하세요.');
  let reference=null;
  if(values.reference){const path=resolve(values.reference),bytes=fs.readFileSync(path);if(!bytes.length)throw Error('기준 이미지가 비어 있어요.');reference={path,sha256:digest(bytes)};}
  const common=values.pilot?style.prompt.replace('Match the attached approved house-style reference in contour, viewpoint, texture, visual weight and lighting, but draw the requested subject with its own recognizable shape. ',''):style.prompt;
  console.log(JSON.stringify({schemaVersion:1,mode:values.pilot?'pilot':'reference-guided',style:{key:entry.id,id:style.id,version:style.version,sha256:digest(raw)},reference,requests:selected.map(item=>{const prompt=common+'\nSubject: '+item.subject;return {id:item.id,name:item.name,category:item.category,prompt,promptSha256:digest(prompt),canvas:style.canvas,output:`${style.id}/${style.version}/${item.id}/candidate-01.png`};}),execution:'brief-only; attach reference image as an image input, not just a filename; record actual provider/model/settings when executing; never overwrite existing candidates'},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
