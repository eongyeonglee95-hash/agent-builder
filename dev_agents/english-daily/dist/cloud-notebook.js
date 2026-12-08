import {apiFetch} from './session.js';
const stable=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const meaningful=entry=>entry.answers?.some(s=>s.trim())||entry.revision?.trim()||entry.hintsUsed?.length||entry.firstSubmission||entry.assessmentSubmission;
export class CloudNotebook {
  constructor(key,{read,apply,status,conflict}) {
    Object.assign(this,{key,read,apply,status,conflict});this.versions={};this.ack={};this.busy=false;this.blocked=new Map();this.timer=null;
    try{const saved=JSON.parse(localStorage.getItem(`${key}.sync`)||'{}');this.versions=saved.versions||{};this.ack=saved.ack||{};}catch{}
    window.addEventListener('online',()=>this.schedule(0));
  }
  remember(){try{localStorage.setItem(`${this.key}.sync`,JSON.stringify({versions:this.versions,ack:this.ack}));}catch{}}
  records() {
    const state=this.read(),result=new Map();
    for(const[id,value]of Object.entries(state.entries||{}))if(meaningful(value)||this.versions[id])result.set(id,value);
    for(const[id,text]of Object.entries(state.recalls||{}))if(text.trim()||this.versions[`recall:${id}`])result.set(`recall:${id}`,{text});
    return result;
  }
  async load() {
    const response=await apiFetch('/api/notebook',{signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw new Error('저장된 글을 불러오지 못했어요. 새로고침해 주세요.');
    const{records}=await response.json(),local=this.records();
    for(const row of records){
      const pending=local.has(row.id)&&stable(local.get(row.id))!==this.ack[row.id];
      if(pending && (this.versions[row.id]||0)!==row.revision && stable(local.get(row.id))!==stable(row.value)){
        this.blocked.set(row.id,row);continue;
      }
      if(!pending)this.apply(row.id,row.value);
      this.versions[row.id]=row.revision;this.ack[row.id]=stable(row.value);
    }
    this.remember();
  }
  schedule(delay=1200){clearTimeout(this.timer);this.timer=setTimeout(()=>this.flush(),delay);}
  async flush(){
    if(this.busy)return;clearTimeout(this.timer);this.busy=true;
    try{
      for(const[id,value]of this.records()){
        if(this.blocked.has(id)){this.status('다른 기기의 변경 확인 필요',false);this.conflict(this.blocked.get(id),value);return;}
        const fingerprint=stable(value);if(fingerprint===this.ack[id])continue;
        this.status('서버에 저장 중…',false);
        const response=await apiFetch('/api/notebook',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,value,revision:this.versions[id]||0}),signal:AbortSignal.timeout(15000)});
        const result=await response.json();
        if(response.status===409){this.blocked.set(id,result);this.status('다른 기기의 변경 확인 필요',false);this.conflict(result,value);return;}
        if(!response.ok)throw new Error('save_failed');
        this.versions[id]=result.revision;this.ack[id]=fingerprint;this.remember();
      }
      const remaining=[...this.records()].some(([id,value])=>stable(value)!==this.ack[id]);
      this.status(remaining?'서버에 저장 중…':'저장됨',!remaining);
      if(remaining)this.schedule(0);
    }catch{this.status('이 기기에 저장됨 · 서버 연결 재시도 중',false);this.schedule(20000);}
    finally{this.busy=false;}
  }
  resolve(id,useServer){
    const row=this.blocked.get(id);if(!row)return;
    this.versions[id]=row.revision;this.ack[id]=stable(row.value);
    if(useServer)this.apply(id,row.value);
    this.blocked.delete(id);this.remember();this.schedule(0);
  }
  get pending(){return this.busy||this.blocked.size>0||[...this.records()].some(([id,value])=>stable(value)!==this.ack[id]);}
}
