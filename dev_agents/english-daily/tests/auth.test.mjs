import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudConfiguration,createAuthenticator} from '../lib/auth.mjs';
const config={enabled:true,url:'https://project.supabase.co',publishableKey:'test',emails:new Set(['alice@example.test'])};
test('cloud mode cannot start partially configured or without an invitation allowlist',()=>{
  assert.deepEqual(cloudConfiguration({}),{enabled:false});
  assert.throws(()=>cloudConfiguration({NODE_ENV:'production'}),/Missing deployment settings/);
  const env={NODE_ENV:'production',SUPABASE_URL:config.url,SUPABASE_PUBLISHABLE_KEY:'test',DATABASE_URL:'postgresql://localhost/test',APP_URL:'https://example.test',APP_ALLOWED_EMAILS:'alice@example.test'};
  assert.equal(cloudConfiguration(env).enabled,true);
  assert.throws(()=>cloudConfiguration({...env,APP_URL:'http://example.test'}),/HTTPS/);
  assert.throws(()=>cloudConfiguration({...env,APP_ALLOWED_EMAILS:','}),/invited accounts/);
});
test('API identity comes from verified Supabase user, not client-supplied identity',async()=>{
  let user={id:'11111111-1111-4111-8111-111111111111',email:'alice@example.test',email_confirmed_at:'2026-12-08'};
  const client={auth:{getUser:async token=>{assert.equal(token,'test-token');return{data:{user}};}}};
  const auth=createAuthenticator(config,{client});
  await assert.rejects(auth({headers:{}}),e=>e.httpStatus===401);
  assert.deepEqual(await auth({headers:{authorization:'Bearer test-token','x-user-id':'another-person'}}),{id:user.id,email:user.email});
  user={...user,email:'uninvited@example.test'};
  await assert.rejects(auth({headers:{authorization:'Bearer test-token'}}),e=>e.httpStatus===403);
  user={...user,email:'alice@example.test',email_confirmed_at:null};
  await assert.rejects(auth({headers:{authorization:'Bearer test-token'}}),e=>e.httpStatus===401);
});
