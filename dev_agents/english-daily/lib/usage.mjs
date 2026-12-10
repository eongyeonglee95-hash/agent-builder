export class UsageBudget {
  constructor(archive, { review = 10, reading = 5, thumbnail = 40, hook = 30, daily = 5 } = {}) {
    this.db=archive.db; this.limits={review,reading,thumbnail,hook,daily};
    if(Object.values(this.limits).some(v=>!Number.isSafeInteger(v)||v<1||v>100))throw new Error('Invalid AI daily limits');
    this.ready=this.db.remote?Promise.resolve():this.db.exec('CREATE TABLE IF NOT EXISTS ai_usage (day TEXT NOT NULL,kind TEXT NOT NULL,used INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(day,kind))');
  }
  async use(kind,day=new Date().toISOString().slice(0,10)) {
    await this.ready;
    if(!this.limits[kind])throw new Error('invalid_usage_kind');
    const result=await this.db.prepare('INSERT INTO ai_usage (day,kind,used) VALUES (?,?,1) ON CONFLICT(day,kind) DO UPDATE SET used=ai_usage.used+1 WHERE ai_usage.used < ? RETURNING used').get(day,kind,this.limits[kind]);
    if(!result)throw new Error('daily_limit');
    return result.used;
  }
}
