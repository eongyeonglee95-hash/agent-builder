// Local kanban over TASKS.md. Serves board.html and TASKS.md on 127.0.0.1 only,
// and POST /move rewrites TASKS.md when a card is dragged. Run: node scripts/board.mjs
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url), port = Number(process.env.BOARD_PORT || 4176);
const TASKS = new URL('TASKS.md', root);
const files = { '/': ['board.html', 'text/html; charset=utf-8'], '/board.html': ['board.html', 'text/html; charset=utf-8'], '/TASKS.md': ['TASKS.md', 'text/markdown; charset=utf-8'] };
const SECTION = { A: '### A.', B: '### B.', C: '### C.', D: '### D.' };

const cells = line => line.trim().slice(1, -1).split('|').map(c => c.trim());
const rowLine = cs => `| ${cs.join(' | ')} |`;

// Find the table that follows a heading; returns {header, end} where end is the index after the last row.
function table(lines, heading) {
  const h = lines.findIndex(l => l.trim().startsWith(heading));
  if (h < 0) return null;
  let i = h + 1; while (i < lines.length && !lines[i].trim().startsWith('|')) i++;
  const header = cells(lines[i]); let end = i + 2; while (end < lines.length && lines[end].trim().startsWith('|')) end++;
  return { header, end };
}

export function move(md, id, to, order) {
  const lines = md.split('\n'), prefix = id[0];
  let task = null;
  // Remove from any table row or done bullet.
  const rowAt = lines.findIndex(l => l.trim().startsWith('|') && cells(l)[0] === id);
  let header = null;
  if (rowAt >= 0) {
    for (let k = rowAt; k >= 0; k--) if (lines[k].trim().startsWith('|') && (k === 0 || !lines[k - 1].trim().startsWith('|'))) { header = cells(lines[k]); break; }
    const cs = cells(lines[rowAt]); task = Object.fromEntries(header.map((h, n) => [h, cs[n] || ''])); lines.splice(rowAt, 1);
  } else {
    const doneAt = lines.findIndex(l => l.startsWith(`- ${id} `));
    if (doneAt < 0) throw new Error('not_found');
    task = { '#': id, '할 일': lines[doneAt].slice(id.length + 3) }; lines.splice(doneAt, 1);
  }
  const note = task['메모'] || task['건드리는 파일'] || '', title = task['할 일'];
  const STAGE = { plan: '기획', build: '만드는 중', test: '테스트', review: '확인해 주세요', doing: '만드는 중' };
  if (to === 'done') {
    const d = lines.findIndex(l => l.trim() === '## 완료');
    lines.splice(d + 1, 0, `- ${id} ${title}`);
  } else if (STAGE[to] && prefix !== 'C') {
    const t = table(lines, '## 진행 중');
    const values = { '#': id, '할 일': title, '담당': task['담당'] || '나', '상태': STAGE[to], '건드리는 파일': task['건드리는 파일'] || '', '메모': note, '단계': task['단계'] || '' };
    lines.splice(t.end, 0, rowLine(t.header.map(h => values[h] ?? '')));
  } else {
    const t = table(lines, SECTION[prefix] || '### A.');
    const values = { '#': id, '할 일': title, '담당': '', '메모': task['메모'] || note };
    lines.splice(t.end, 0, rowLine(t.header.map(h => values[h] ?? '')));
  }
  let out = lines.join('\n');
  if (Array.isArray(order) && order.length) {
    // The board sends the todo column's new order; keep everything else in its old place after it.
    const old = (out.match(/## 순서\n([^\n]*)/)?.[1] || '').split('→').map(x => x.trim()).filter(Boolean);
    const merged = [...order.filter(x => /^[A-D]-\d+$/.test(x)), ...old.filter(x => !order.includes(x))];
    out = out.replace(/(## 순서\n)[^\n]*/, `$1${merged.join(' → ')}`);
  }
  return out;
}

const body = req => new Promise((ok, fail) => { let s = ''; req.on('data', c => { s += c; if (s.length > 1e5) fail(new Error('big')); }); req.on('end', () => ok(s)); });

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    if (req.method === 'POST' && path === '/move') {
      if (!/^(127\.0\.0\.1|localhost):/.test(req.headers.host || '')) { res.writeHead(403).end(); return; }
      const { id, to, order } = JSON.parse(await body(req));
      if (!/^[A-D]-\d+$/.test(id) || !['todo', 'doing', 'plan', 'build', 'test', 'review', 'done'].includes(to)) { res.writeHead(400).end(); return; }
      await writeFile(TASKS, move(await readFile(TASKS, 'utf8'), id, to, order));
      res.writeHead(204).end(); return;
    }
    const hit = files[path];
    if (!hit) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': hit[1], 'cache-control': 'no-store' }).end(await readFile(new URL(hit[0], root)));
  } catch (e) { res.writeHead(e.message === 'not_found' ? 404 : 500).end(); }
}).listen(port, '127.0.0.1', () => console.log(`할 일 보드 http://127.0.0.1:${port}/`));
