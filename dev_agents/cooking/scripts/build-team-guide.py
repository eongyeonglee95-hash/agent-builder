#!/usr/bin/env python3
"""docs/team-guide.md -> docs/team-guide.html (휴대폰·A4 PDF용).

원본은 md다. md를 고친 뒤 `python3 scripts/build-team-guide.py`로 다시 만든다.
md에서 쓰는 문법만 다룬다: #~###, 문단, - 목록, 표, ![](이미지), **굵게**, `코드`.
사진 하나와 그 아래 설명은 한 덩어리(.pair)로 묶어 PDF에서 갈라지지 않게 한다.
"""
import html, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'docs/team-guide.md', ROOT / 'docs/team-guide.html'
IMG = r'!\[(.*?)\]\((.*?)\)'
STATUS = {'지금 사용 가능': 'now', '시안': 'draft', '예정': 'plan'}


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'`(.+?)`', r'<code>\1</code>', t)
    t = re.sub(r'(https://[^\s)<]+)', r'<a href="\1">\1</a>', t)
    return t


def img(alt, src):
    return f'<figure><img src="{src}" alt="{html.escape(alt)}"></figure>'


def table(rows):
    cells = [[c.strip() for c in r.strip().strip('|').split('|')] for r in rows if not re.match(r'^\|[-| ]+\|$', r.strip())]
    if all(re.match(r'^!\[', c) for c in cells[1]):  # 사진 두 장 나란히
        pics = [re.match(IMG, c).groups() for c in cells[1]]
        figs = ''.join(f'<div>{img(*g)}<p class="cap">{inline(h)}</p></div>' for h, g in zip(cells[0], pics))
        return f'<div class="figs">{figs}</div>', True
    head = ''.join(f'<th>{inline(c)}</th>' for c in cells[0])
    body = ''.join('<tr>' + ''.join(f'<td data-label="{html.escape(h)}">{inline(c)}</td>' for h, c in zip(cells[0], r)) + '</tr>' for r in cells[1:])
    wide = ' wide' if len(cells[0]) > 2 else ''
    return f'<div class="tbl{wide}"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>', False


def blocks(lines):
    """md 줄 -> (html, 사진인가) 목록."""
    out, i = [], 0
    while i < len(lines):
        l = lines[i]
        if not l.strip():
            i += 1; continue
        if l.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                rows.append(lines[i]); i += 1
            out.append(table(rows)); continue
        if l.startswith('- '):
            items = []
            while i < len(lines) and lines[i].startswith('- '):
                items.append(f'<li>{inline(lines[i][2:])}</li>'); i += 1
            out.append((f'<ul>{"".join(items)}</ul>', False)); continue
        m = re.match(r'^!\[(.*?)\]\((.*?)\)$', l.strip())
        if m:
            out.append((img(*m.groups()), True)); i += 1; continue
        para = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(- |\||!\[|#)', lines[i]):
            para.append(lines[i]); i += 1
        out.append((f'<p>{inline(" ".join(para))}</p>', False))
    return out


def group(bs, head=''):
    """사진이 나오면 그 사진과 뒤따르는 설명을 .pair 하나로 묶는다. 제목은 첫 덩어리에 붙인다."""
    parts, cur, pic = [], [head] if head else [], False
    for h, is_pic in bs:
        if is_pic and (pic or len(cur) > (1 if head else 0)):
            parts.append((cur, pic)); cur, pic = [], False
        cur.append(h); pic = pic or is_pic
    if cur:
        parts.append((cur, pic))
    return ''.join(f'<div class="{"pair" if p else "block"}">{"".join(c)}</div>' for c, p in parts)


def build():
    md = SRC.read_text().splitlines()
    title = md[0].lstrip('# ').strip()
    sections, cur = [], None
    for l in md[1:]:
        if l.startswith('## ') or l.startswith('### '):
            cur = [l, []]; sections.append(cur)
        elif cur is None:
            sections.append(cur := ['', [l]])
        else:
            cur[1].append(l)
    body = []
    for headline, lines in sections:
        if not headline:
            body.append(f'<header class="intro"><h1>{inline(title)}</h1>{"".join(h for h, _ in blocks(lines))}</header>')
        elif headline.startswith('### '):
            m = re.match(r'^### (\d+)\. (.+?) — (.+)$', headline)
            n, name, st = m.groups()
            head = f'<h3><span class="n">{n}</span>{inline(name)} <span class="st {STATUS.get(st, "plan")}">{st}</span></h3>'
            body.append(f'<section class="step" id="step-{n}">{group(blocks(lines), head)}</section>')
        else:
            body.append(f'<section><h2>{inline(headline[3:])}</h2>{group(blocks(lines))}</section>')
    OUT.write_text(TEMPLATE.replace('{{title}}', html.escape(title)).replace('{{body}}', '\n'.join(body)))
    print('wrote', OUT.relative_to(ROOT))


TEMPLATE = '''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{title}}</title>
<link href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" rel="stylesheet">
<style>
:root{color-scheme:light;--ink:#1f1b16;--sub:#4a443c;--muted:#7a7268;--line:#e8e2d8;--bg:#fbf8f3;--tomato:#d9573b;--green:#3f6e45;--indigo:#4b55b8}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo",sans-serif;letter-spacing:-.01em;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
main{max-width:760px;margin:0 auto;padding:40px 20px 80px}
h1{font-size:clamp(30px,7vw,42px);line-height:1.15;letter-spacing:-.025em;margin:0 0 12px;font-weight:720}
h2{font-size:24px;line-height:1.3;margin:56px 0 12px;font-weight:700;letter-spacing:-.02em}
h3{font-size:20px;line-height:1.35;margin:0 0 12px;font-weight:700;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}
h3 .n{font-variant-numeric:tabular-nums;color:var(--muted);font-weight:600}
.st{font-size:13px;font-weight:650;letter-spacing:0}.st.now{color:var(--green)}.st.draft{color:var(--indigo)}.st.plan{color:var(--muted)}
p{margin:0 0 12px}ul{margin:0 0 12px;padding-left:20px}li{margin:4px 0}
b{font-weight:680}code{font:14px ui-monospace,Menlo,monospace;background:#f1ebe1;padding:1px 5px;border-radius:4px}
a{color:inherit;text-underline-offset:3px}
.intro{padding-bottom:8px;border-bottom:1px solid var(--line)}.intro p{color:var(--sub)}
.step{margin-top:48px;padding-top:28px;border-top:1px solid var(--line)}
.pair,.block{margin-top:20px}.step>.pair:first-child,.step>.block:first-child{margin-top:0}
figure{margin:0 0 16px}
figure img{display:block;width:100%;max-width:300px;height:auto;border-radius:14px;border:1px solid var(--line);background:#fff}
.figs{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}.figs figure{margin:0}.figs img{max-width:none}.cap{font-size:13px;color:var(--muted);margin:6px 0 0}
.tbl{overflow-x:auto;margin:4px 0 16px}table{border-collapse:collapse;width:100%;font-size:14.5px;line-height:1.5}
th,td{text-align:left;padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}th{font-size:13px;color:var(--muted);font-weight:600}
@media screen and (max-width:600px){
  .tbl.wide thead{display:none}.tbl.wide table,.tbl.wide tbody,.tbl.wide tr,.tbl.wide td{display:block}
  .tbl.wide tr{padding:10px 0;border-bottom:1px solid var(--line)}.tbl.wide td{border:0;padding:2px 0;display:grid;grid-template-columns:7.5em 1fr;gap:10px}
  .tbl.wide td::before{content:attr(data-label);color:var(--muted);font-size:13px}
}
@media (min-width:700px){
  .pair:has(>figure){display:grid;grid-template-columns:260px 1fr;gap:0 28px;align-items:start}
  .pair:has(>figure)>h3{grid-column:1/-1}
  .pair>figure{grid-column:1;grid-row:span 20}
  .pair>:not(figure):not(h3){grid-column:2}
}
@page{size:A4;margin:14mm 16mm}
@media print{
  body{background:#fff;font-size:10.5pt;line-height:1.6}
  main{max-width:none;padding:0}
  h1{font-size:24pt}h2{font-size:15pt;margin-top:10mm}h3{font-size:13pt}
  .step{margin-top:8mm;padding-top:5mm}
  .pair,.block,table,tr,.figs{break-inside:avoid}
  h2,h3{break-after:avoid}
  .pair:has(>figure){display:grid;grid-template-columns:46mm 1fr;gap:0 7mm;align-items:start}
  .pair:has(>figure)>h3{grid-column:1/-1}
  .pair>figure{grid-column:1;grid-row:span 20}
  .pair>:not(figure):not(h3){grid-column:2}
  figure img{max-width:46mm;border-radius:8px}
  .figs{grid-template-columns:46mm 46mm;justify-content:start}.figs img{max-width:46mm}
  a{text-decoration:none}
}
</style>
</head>
<body>
<main>
{{body}}
</main>
</body>
</html>
'''

if __name__ == '__main__':
    build()
