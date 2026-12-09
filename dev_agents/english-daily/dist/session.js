let client, currentUser, authEpoch=0;
const $=id=>document.getElementById(id);
function hidePrivate() {
  authEpoch++;
  document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
  document.body.dataset.auth='login';
}
function accountChanged() {
  hidePrivate();$('login-form').hidden=true;$('auth-retry').hidden=false;
  $('auth-status').textContent='계정이 변경됐어요. 다시 불러와 주세요. 작성 중인 글은 이 기기에 남아 있어요.';
}
export async function apiFetch(path, options={}) {
  const headers=new Headers(options.headers);
  if(client){
    const{data}=await client.auth.getSession();
    if(currentUser && data.session?.user?.id!==currentUser.id){accountChanged();throw new Error('account_changed');}
    if(data.session?.access_token)headers.set('Authorization',`Bearer ${data.session.access_token}`);
  }
  const epoch=authEpoch,response=await fetch(path,{...options,headers});
  if(epoch!==authEpoch)throw new Error('account_changed');
  if(response.status===401 && client){hidePrivate();$('auth-status').textContent='다시 로그인해 주세요. 작성 중인 글은 이 기기에 남아 있어요.';}
  return response;
}
export function showStartupError() {
  document.body.dataset.auth='login';$('login-form').hidden=true;$('auth-retry').hidden=false;
  $('auth-status').textContent='앱에 연결하지 못했어요. 잠시 후 다시 불러와 주세요.';
}
export async function startSession() {
  $('auth-retry').addEventListener('click',()=>location.reload());
  try {
    const response=await fetch('/api/auth/config',{signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('앱에 연결하지 못했어요. 새로고침해 주세요.');
    const config=await response.json();
    if(!config.enabled){document.body.dataset.auth='ready';return null;}
    const{createClient}=await import('./vendor/supabase.js');
    client=createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
    client.auth.onAuthStateChange((_event,session)=>{
      if(currentUser && session?.user?.id!==currentUser.id)accountChanged();
    });
    $('login-form').addEventListener('submit',async event=>{
      event.preventDefault();$('login-submit').disabled=true;$('auth-status').textContent='';
      try {
        const{error}=await client.auth.signInWithPassword({email:$('login-email').value.trim(),password:$('login-password').value});
        if(error)throw new Error(error.status===429?'로그인 요청이 많아요. 잠시 후 다시 시도해 주세요.':!error.status||error.status>=500?'로그인 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.':'이메일과 비밀번호를 확인해 주세요.');
        const session=await apiFetch('/api/auth/session');
        if(!session.ok){if(session.status>=500)throw new Error('로그인을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.');await client.auth.signOut({scope:'local'});throw new Error('초대된 계정으로 로그인해 주세요.');}
        location.reload();
      }catch(error){$('auth-status').textContent=/[가-힣]/.test(error.message)?error.message:'연결이 끊겼어요. 잠시 후 다시 로그인해 주세요.';}
      finally{$('login-submit').disabled=false;}
    });
    const{data}=await client.auth.getSession();
    if(!data.session){document.body.dataset.auth='login';return false;}
    const verified=await apiFetch('/api/auth/session');
    if(verified.status>=500)throw new Error('session_unavailable');
    if(!verified.ok){document.body.dataset.auth='login';$('auth-status').textContent='초대된 계정으로 로그인해 주세요.';return false;}
    currentUser=(await verified.json()).user;
    $('account-email').textContent=currentUser.email;
    $('account-panel').hidden=false;
    return currentUser;
  }catch{showStartupError();return false;}
}
export async function signOut(){await client?.auth.signOut({scope:'local'});location.reload();}
