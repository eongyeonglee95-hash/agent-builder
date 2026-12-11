// Local task board: serves only board.html and TASKS.md on 127.0.0.1. Run: node scripts/board.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url), port = Number(process.env.BOARD_PORT || 4176);
const files = { '/': ['board.html', 'text/html; charset=utf-8'], '/board.html': ['board.html', 'text/html; charset=utf-8'], '/TASKS.md': ['TASKS.md', 'text/markdown; charset=utf-8'] };
createServer(async (req, res) => {
  const hit = files[new URL(req.url, 'http://x').pathname];
  if (!hit) { res.writeHead(404).end(); return; }
  try { res.writeHead(200, { 'content-type': hit[1], 'cache-control': 'no-store' }).end(await readFile(new URL(hit[0], root))); }
  catch { res.writeHead(500).end(); }
}).listen(port, '127.0.0.1', () => console.log(`할 일 보드 http://127.0.0.1:${port}/`));
