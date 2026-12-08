export function validateRecord(id, value) {
  if (typeof id !== 'string' || !value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid_notebook');
  if (id.startsWith('recall:')) {
    if (!/^recall:[a-z0-9:-]{1,180}$/.test(id) || typeof value.text !== 'string' || value.text.length>20000) throw new Error('invalid_notebook');
    return {text:value.text};
  }
  const {date,topicId,answers}=value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date||'') || !Number.isFinite(Date.parse(`${date}T12:00:00Z`)) || new Date(`${date}T12:00:00Z`).toISOString().slice(0,10)!==date || !/^[a-z0-9-]{1,80}$/.test(topicId||'') || id!==`${date}:${topicId}`) throw new Error('invalid_notebook');
  if (!Array.isArray(answers) || answers.length!==4 || !answers.every(a=>typeof a==='string' && a.length<=20000)) throw new Error('invalid_notebook');
  const clean={date,topicId,answers:[...answers],completed:value.completed===true,visibleQuestions:Math.max(1,Math.min(4,Number(value.visibleQuestions)||1)),hintsUsed:Array.isArray(value.hintsUsed)?[...new Set(value.hintsUsed.filter(i=>Number.isInteger(i)&&i>=0&&i<4))]:[],revision:typeof value.revision==='string'?value.revision.slice(0,18000):''};
  for(const key of ['updatedAt','revisionSavedAt']) clean[key]=typeof value[key]==='string'?value[key].slice(0,60):null;
  for(const key of ['firstSubmission','assessmentSubmission']) {
    const saved=value[key];
    if(saved && Array.isArray(saved.answers) && saved.answers.length===4 && saved.answers.every(a=>typeof a==='string'&&a.length<=20000) && JSON.stringify(saved).length<=85000) clean[key]=saved;
    else clean[key]=null;
  }
  return clean;
}
export class Notebook {
  constructor(archive) {
    this.db=archive.db;
    this.ready=this.db.remote?Promise.resolve():this.db.exec('CREATE TABLE IF NOT EXISTS notebook_entries (id TEXT PRIMARY KEY,payload TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL)');
  }
  async list() {
    await this.ready;
    return (await this.db.prepare('SELECT id,payload,revision,updated_at FROM notebook_entries ORDER BY updated_at').all()).map(row=>({id:row.id,value:JSON.parse(row.payload),revision:row.revision,updatedAt:row.updated_at}));
  }
  async save(raw) {
    await this.ready;
    if(!raw || !Number.isSafeInteger(raw.revision)||raw.revision<0) throw new Error('invalid_notebook');
    const value=validateRecord(raw.id,raw.value),payload=JSON.stringify(value),now=new Date().toISOString();
    return this.db.transaction(async()=>{
      const row=raw.revision===0
        ?await this.db.prepare('INSERT OR IGNORE INTO notebook_entries (id,payload,revision,updated_at) VALUES (?,?,1,?) RETURNING revision').get(raw.id,payload,now)
        :await this.db.prepare('UPDATE notebook_entries SET payload=?,revision=revision+1,updated_at=? WHERE id=? AND revision=? RETURNING revision').get(payload,now,raw.id,raw.revision);
      if(row)return{id:raw.id,value,revision:row.revision,updatedAt:now};
      const current=await this.db.prepare('SELECT payload,revision,updated_at FROM notebook_entries WHERE id=?').get(raw.id);
      return{conflict:true,id:raw.id,value:current?JSON.parse(current.payload):null,revision:current?.revision||0,updatedAt:current?.updated_at};
    });
  }
}
