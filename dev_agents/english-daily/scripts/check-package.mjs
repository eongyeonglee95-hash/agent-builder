import { mkdtemp, cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
const root=fileURLToPath(new URL('../',import.meta.url));
await mkdir(resolve(root,'.impeccable/review'),{recursive:true});
const directory=await mkdtemp(resolve(root,'.impeccable/review/release-'));
let server;
try{
 for(const name of ['package.json','package-lock.json','server.mjs','dist','lib','supabase'])await cp(resolve(root,name),resolve(directory,name),{recursive:true});
 await mkdir(resolve(directory,'scripts'));await cp(resolve(root,'scripts/migrate-cloud.mjs'),resolve(directory,'scripts/migrate-cloud.mjs'));
 const install=spawn('npm',['ci','--omit=dev','--ignore-scripts','--no-audit','--no-fund'],{cwd:directory,stdio:'ignore'});
 assert.equal((await once(install,'exit'))[0],0,'production dependency installation');
 // Deliberately omit shared/local credentials and isolate all synthetic data.
 const port=4197;
 server=spawn(process.execPath,['server.mjs'],{cwd:directory,env:{PATH:process.env.PATH,PORT:String(port),OPENAI_API_KEY:''},stdio:['ignore','pipe','pipe']});
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw new Error('package_server_failed')}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('package_start_timeout')),10000).unref())]);
 const base=`http://127.0.0.1:${port}`;
 assert.equal((await fetch(base+'/')).status,200);
 assert.equal((await fetch(base+'/vendor/supabase.js')).status,200);
 assert.deepEqual(await(await fetch(base+'/healthz')).json(),{ok:true});
 assert.equal((await(await fetch(base+'/api/status')).json()).available,false);
 assert.deepEqual(await(await fetch(base+'/api/history')).json(),{history:[]});
 assert.ok(Array.isArray((await(await fetch(base+'/api/readings')).json()).articles));
 const request={id:'2026-12-08:daily',revision:0,value:{date:'2026-12-08',topicId:'daily',answers:['A packaged server saves this fixture.','','','']}};
 const saved=await fetch(base+'/api/notebook',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify(request)});
 assert.equal(saved.status,200);assert.equal((await saved.json()).revision,1);
 assert.equal((await(await fetch(base+'/api/notebook')).json()).records.length,1);
 assert.equal((await fetch(base+'/.env')).status,404);
 const locked=spawn(process.execPath,['server.mjs'],{cwd:directory,env:{PATH:process.env.PATH,NODE_ENV:'production',PORT:'4198'},stdio:'ignore'});
 assert.notEqual((await once(locked,'exit'))[0],0,'incomplete cloud configuration fails closed');
 console.log('Isolated production dependencies, bundled assets, real HTTP/storage, and cloud config guard passed. No API key or live AI calls.');
}finally{
 if(server&&server.exitCode===null){server.kill('SIGTERM');await once(server,'exit');}
 await rm(directory,{recursive:true,force:true});
}
