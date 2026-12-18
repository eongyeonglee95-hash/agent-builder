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
    if(!file.endsWith('.json'))continue;
    const id=file.slice(0,-5);
    if(!validId(id))continue;
    const review=await readReview(base,id);
    if(!review)continue;
    const saved=await state(base,id);
    const current=saved.revision===review.revision?saved:{};
    result[id]={...review,checked:current.checked||{}};
    if(review.format==='answer-list')result[id].feedback=current.feedback||{};
  }
  return result;
}
export async function ready(base,id){
  const review=await readReview(base,id);
  if(!review)return true;
  const saved=await state(base,id);
  return !review.blocked && review.checks?.length>0 && saved.revision===review.revision &&
    review.checks.every(c=>saved.checked?.[c.id]===true && (review.format!=='answer-list'||saved.feedback?.[c.id]?.reason));
}
export async function check(base,id,{revision,checkId,checked,reason}){
  const review=await readReview(base,id);
  if(!review||review.revision!==revision)return {status:409,error:'review_changed'};
  const item=review.checks.find(c=>c.id===checkId);
  if(typeof checked!=='boolean'||!item)return {status:400,error:'invalid_check'};
  const answerList=review.format==='answer-list';
  if(answerList && (typeof reason!=='string'||!reason.trim()||reason.length>1200))return {status:400,error:'reason_required'};
  const old=await state(base,id),current=old.revision===revision?old:{};
  const updatedAt=new Date().toISOString();
  const value={revision,checked:{...current.checked,[checkId]:checked},updatedAt};
  if(old.history)value.history=old.history;
  if(old.revision && old.revision!==revision && old.feedback){
    value.history={...old.history,[old.revision]:old.feedback};
  }
  if(answerList){
    // Keep the submitted example even after a new batch of answers replaces the card.
    value.feedback={...current.feedback,[checkId]:{questionId:item.questionId,question:item.label,
      context:item.context,answer:item.answer,verdict:checked?'PASS':'FAIL',reason:reason.trim(),updatedAt}};
  }
  const dir=path.join(base,'reviews','.checks');
  await mkdir(dir,{recursive:true});
  const dest=path.join(dir,id+'.json'),tmp=dest+'.tmp';
  await writeFile(tmp,JSON.stringify(value,null,2));await rename(tmp,dest);
  return {status:200,value:{revision,checked:value.checked,updatedAt}};
}
export async function screenshot(base,relative){if(!/^[A-D]-\d+\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/.test(relative))return null;const root=await realpath(path.join(base,'reviews'));const file=await realpath(path.join(root,relative)).catch(()=>null);if(!file||!file.startsWith(root+path.sep))return null;return {data:await readFile(file),type:relative.endsWith('.png')?'image/png':relative.endsWith('.webp')?'image/webp':'image/jpeg'};}
