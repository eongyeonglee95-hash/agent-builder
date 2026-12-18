import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const root=fileURLToPath(new URL('../../../',import.meta.url));
export const revision='6358f47c356e1b165546a5acf76c0a52f8bc6f28';
export const store=resolve(root,'.data','photo-studio',revision);
export const rounds=['2026-12-18-local','2026-12-18-batch'].map(r=>resolve(root,'reviews/B-68',r));
rounds.push(resolve(root,'reviews/B-69/2026-12-18-prompts'));
const archive=join(store,'mobile');
export const hash=data=>createHash('sha256').update(data).digest('hex');
const json=file=>JSON.parse(readFileSync(file,'utf8'));
export function archiveFiles(){
  mkdirSync(store,{recursive:true,mode:0o700});
  if(!existsSync(join(archive,'index.html'))){
    const data=execFileSync('git',['archive','--format=tar',revision,'--','mobile'],{cwd:root,maxBuffer:100*1024*1024});
    execFileSync('tar',['-xf','-','-C',store],{input:data});
  }
  const sources=JSON.parse(execFileSync(process.execPath,[join(root,'scripts/home-photo-sources.cjs'),'--briefs'],{cwd:store}));
  const priority=['seaweed-wtable','fsk-137','fsk-37'];
  const order=id=>priority.includes(id)?priority.indexOf(id):priority.length;
  return sources.filter(item=>/^assets\/(home\/|beef-pot-rice\.webp$)/.test(item.src)
    &&item.id!=='house-grilled-chicken'&&item.src!=='assets/home/chicken.jpg')
    .sort((a,b)=>order(a.id)-order(b.id)).map(({id,name,src,recipe})=>({id,name,src,recipe}));
}
export const menus=archiveFiles();
export function catalog(){
  const newer=rounds.flatMap(dir=>json(join(dir,'generation.json')).items.map(d=>({...d,dir})));
  return menus.map(menu=>{
    const original=join(archive,menu.src);
    const versions=[{version:'v51',original,baseline:true}];
    for(const draft of newer.filter(d=>d.id===menu.id)){
      if(!/^[\w-]+\.png$/.test(draft.file)||!/^v\d+$/.test(draft.version)||draft.dish!==menu.name)throw Error('Check generation.json: '+menu.id);
      versions.push({version:draft.version,original:join(draft.dir,draft.file),dir:draft.dir,offset:draft.lift,baseline:false,prompt:draft.prompt});
    }
    return {...menu,versions:versions.map(v=>{
      const digest=hash(readFileSync(v.original));
      const prefix=join(v.baseline?store:v.dir,menu.id+'-'+v.version+'-'+digest.slice(0,12));
      return {...v,digest,prefix};
    })};
  });
}
