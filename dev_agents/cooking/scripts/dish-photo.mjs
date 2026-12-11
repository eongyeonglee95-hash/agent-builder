// Submit to the running app so the CLI and browser share the same cache, queue and daily limit.
import { parseArgs } from 'node:util';
import { dishPhotoSpec } from '../lib/dish-photo.mjs';

const usage = 'npm run photo:dish -- "메뉴명" [--course 반찬|국|한끼] [--appearance "완성된 음식 모양"] [--brief]';
async function main() {
  const {positionals,values} = parseArgs({
    options:{course:{type:'string'},appearance:{type:'string'},brief:{type:'boolean'},help:{type:'boolean'}},
    allowPositionals:true
  });
  if (values.help) { console.log(usage); return; }
  if (positionals.length !== 1) throw Error(usage);
  const [name] = positionals;
  const {course,appearance} = values;
  const spec = dishPhotoSpec(name,{course,appearance});
  if (values.brief) { console.log(JSON.stringify(spec,null,2)); return; }

  const port = Number(process.env.PORT || 4175);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('PORT 값을 확인해 주세요.');
  const base = new URL('http://127.0.0.1:'+port+'/');
  const headers = {'content-type':'application/json'};
  const post = (path,data) => fetch(new URL(path,base),{
    method:'POST',headers,body:JSON.stringify(data),redirect:'error',signal:AbortSignal.timeout(175000)
  });
  const payload = {kind:'dish',name,course,appearance};
  let response = await post('api/thumbnails',payload);
  if (response.status === 401 && process.env.FAMILY_PASSCODE) {
    const login = await post('api/login',{passcode:process.env.FAMILY_PASSCODE.trim()});
    if (!login.ok) throw Error('가족 암호로 로그인하지 못했어요.');
    const cookie = login.headers.getSetCookie()[0];
    if (!cookie) throw Error('로그인 쿠키를 받지 못했어요.');
    headers.cookie = cookie.split(';',1)[0];
    response = await post('api/thumbnails',payload);
  }
  if (!response.ok) throw Error('사진 요청에 실패했어요 (HTTP '+response.status+').');
  const {url} = await response.json();
  if (!url) throw Error('사진 주소를 받지 못했어요.');
  console.log(url);
}

main().catch(error => {
  console.error(error.message === 'invalid_request' ? usage : error.message);
  process.exitCode = 1;
});
