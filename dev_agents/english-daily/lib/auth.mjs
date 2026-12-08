import { createClient } from '@supabase/supabase-js';

export function cloudConfiguration(env) {
  const enabled=Boolean(env.SUPABASE_URL||env.DATABASE_URL||env.NODE_ENV==='production');
  if(!enabled)return{enabled:false};
  const required=['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','DATABASE_URL','APP_URL','APP_ALLOWED_EMAILS'];
  const missing=required.filter(name=>!env[name]?.trim());
  if(missing.length)throw new Error(`Missing deployment settings: ${missing.join(', ')}`);
  const url=new URL(env.SUPABASE_URL),app=new URL(env.APP_URL);
  if(url.protocol!=='https:'||url.username||url.password||app.protocol!=='https:'||app.username||app.password)throw new Error('Deployment requires HTTPS origins');
  const emails=new Set(env.APP_ALLOWED_EMAILS.split(',').map(v=>v.trim().toLowerCase()).filter(Boolean));
  if(!emails.size)throw new Error('APP_ALLOWED_EMAILS must contain invited accounts');
  return{enabled:true,url:url.origin,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,origin:app.origin,emails};
}
export function createAuthenticator(config,{client}={}) {
  if(!config.enabled)return async()=>null;
  const auth=client||createClient(config.url,config.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  return async request=>{
    const match=/^Bearer ([^\s]{1,12000})$/.exec(request.headers.authorization||'');
    if(!match)throw Object.assign(new Error('authentication_required'),{httpStatus:401});
    const {data,error}=await auth.auth.getUser(match[1]);
    if(error||!data?.user?.id||!data.user.email_confirmed_at)throw Object.assign(new Error('authentication_required'),{httpStatus:401});
    if(!config.emails.has(data.user.email?.toLowerCase()))throw Object.assign(new Error('invitation_required'),{httpStatus:403});
    return{id:data.user.id,email:data.user.email};
  };
}
