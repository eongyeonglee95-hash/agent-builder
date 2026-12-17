import {readFile,writeFile,readdir,realpath,mkdir,rename} from 'node:fs/promises';
import path from 'node:path';
const validId=id=>/^[A-D]-\d+$/.test(id);
export async function readReview(base,id){
  if(!validId(id))return null;
  try{return JSON.parse(await readFile(path.join(base,'reviews',id+'.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}
}
async function state(base,id){try{return JSON.parse(await readFile(path.join(base,'reviews','.checks',id+'.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return {};throw e;}}
export async function reviews(base){
  const result={};
  for(const file of await readdir(path.join(base,'reviews')).catch(()=>[])){
    // Screenshot directories may be created before the report is ready.
    if(!file.endsWith('.json'))continue;
    const id=file.slice(0,-5);
    if(!validId(id))continue;
    const review=await readReview(base,id);
    if(!review)continue;
    const saved=await state(base,id);
    result[id]={...review,checked:saved.revision===review.revision?saved.checked||{}:{}};
  }
  return result;
}
export async function ready(base,id){const r=await readReview(base,id);if(!r)return true;const s=await state(base,id);return !r.blocked&&r.checks?.length>0&&s.revision===r.revision&&r.checks.every(c=>s.checked?.[c.id]===true);}
export async function check(base,id,{revision,checkId,checked}){const r=await readReview(base,id);if(!r||r.revision!==revision)return {status:409,error:'review_changed'};if(typeof checked!=='boolean'||!r.checks.some(c=>c.id===checkId))return {status:400,error:'invalid_check'};const old=await state(base,id);const value={revision,checked:{...(old.revision===revision?old.checked:{}),[checkId]:checked},updatedAt:new Date().toISOString()};const dir=path.join(base,'reviews','.checks');await mkdir(dir,{recursive:true});const dest=path.join(dir,id+'.json'),tmp=dest+'.tmp';await writeFile(tmp,JSON.stringify(value,null,2));await rename(tmp,dest);return {status:200,value};}
export async function screenshot(base,relative){if(!/^[A-D]-\d+\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/.test(relative))return null;const root=await realpath(path.join(base,'reviews'));const file=await realpath(path.join(root,relative)).catch(()=>null);if(!file||!file.startsWith(root+path.sep))return null;return {data:await readFile(file),type:relative.endsWith('.png')?'image/png':relative.endsWith('.webp')?'image/webp':'image/jpeg'};}
