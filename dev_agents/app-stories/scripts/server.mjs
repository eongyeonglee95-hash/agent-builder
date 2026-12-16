import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, extname } from 'node:path'
import { build } from './build.mjs'

const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
  '.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.txt':'text/plain; charset=utf-8'}
const origin = new URL('http://127.0.0.1:4280/')
const dir = mkdtempSync(join(tmpdir(),'app-stories-'))
process.on('exit',()=>rmSync(dir,{recursive:true,force:true}))
const files = build(origin,dir)
const server = createServer((req,res) => {
  if(!URL.canParse(req.url,origin)) return res.writeHead(400).end()
  const path = new URL(req.url,origin).pathname.slice(1)
  if (files.has(path+'/index.html')) return res.writeHead(308,{Location:'/'+path+'/'}).end()
  const file = !path || path.endsWith('/') ? path+'index.html' : path
  if (!files.has(file) || !['GET','HEAD'].includes(req.method)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, {'Content-Type':mime[extname(file)], 'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff', 'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'"})
  res.end(req.method==='HEAD'?null:readFileSync(join(dir,file)))
})
server.listen(Number(origin.port),origin.hostname,()=>console.log(origin.href))
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close())
