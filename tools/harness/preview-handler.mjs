import {readFileSync} from 'node:fs';
import {plan, simulate} from './simulate.mjs';

const html=readFileSync(new URL('preview.html', import.meta.url));
const data=JSON.stringify({plan, cases:Object.fromEntries(
  ['retry','pass','block','timeout'].map(key=>[key,simulate(key)]))});
export function servePreview(req, res, pathname) {
  const isHome=pathname==='/';
  if (req.method!=='GET' || (!isHome && pathname!=='/demo.json')){
    res.writeHead(404);return res.end();
  }
  res.writeHead(200,{
    'Content-Type':(isHome?'text/html':'application/json')+'; charset=utf-8',
    'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
    'Content-Security-Policy':"default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'"
  });
  res.end(isHome?html:data);
}
