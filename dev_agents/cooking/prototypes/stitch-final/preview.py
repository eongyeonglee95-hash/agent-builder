"""우리집 한끼 · Stitch가 내보낸 파일을 수정하지 않고 로컬 덱을 만든다."""
import argparse
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfile, copytree
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
PAGES = {
    '01': 'home', '02': 'recipe', '03': 'fridge', '04': 'journal',
    '05': 'note', '06': 'recipes', '07': 'family', '08': 'seasoning',
    '': 'brand', 'logo_exploration': 'logos',
}
# 내보낼 때마다 달라지는 Google 사진 주소를 해당 ZIP의 이미지에 연결한다.
PHOTOS = {
    'ALJJyrCkFXkfF': 'chicken.jpg', 'ALJJyrD9J18u5': 'doors.png', 'ALJJyrCaWGC6L': 'drawer.png',
    'ALJJyrC6hm4ib': 'chicken-leg.jpg', 'ALJJyrAfXwjLw': 'tofu.jpg', 'ALJJyrCKXIQRr': 'scallion.jpg',
    'ALJJyrBHzXKqY': 'potato.jpg', 'ALJJyrCi-VEVS': 'onion.jpg', 'ALJJyrBhxWGVp': 'sprouts.jpg',
    'ALJJyrDPBOCvD': 'rice.jpg', 'ALJJyrDqkMJ5h': 'soup.jpg', 'ALJJyrBaSXfQr': 'tofu-meal.jpg',
    'ALJJyrBAj2kLs': 'bibimbap.jpg',
}


def build(out):
    copytree(ROOT / 'assets', out / 'assets')
    for name in ('PretendardVariable.woff2', 'Pretendard-OFL.txt'):
        copyfile(ROOT.parent / 'hankki' / 'webfonts' / name, out / 'assets' / name)
    copyfile(ROOT / 'index.html', out / 'index.html')
    with ZipFile(ROOT / 'stitch-hankki-20261216.zip') as source:
        for folder, page in PAGES.items():
            html = source.read(f'stitch_/{folder}/code.html').decode()
            html = re.sub(r'https://lh3\.googleusercontent\.com/aida/([\w-]{13})[\w-]*',
                          lambda m: 'assets/' + PHOTOS[m[1]], html)
            html = re.sub(r'href="\.\./(\d\d)-[\w-]+/[\w-]+\.html"',
                          lambda m: f'target="_top" href="index.html#{PAGES[m[1]]}"', html)
            # 각 화면의 원래 스크립트와 스타일은 유지하고 CDN만 로컬 파일로 바꾼다.
            html = re.sub(r'<script id="tailwind-config">.*?</script>', '', html, flags=re.S)
            css = 'logos' if page == 'logos' else 'screens'
            html = re.sub(r'<script src="https://cdn\.tailwindcss.com[^"]+"></script>',
                          f'<link rel="stylesheet" href="assets/{css}.css">', html)
            html = re.sub(r'<link href="https://cdn\.jsdelivr\.net/[^"]+" rel="stylesheet">',
                          '<link rel="stylesheet" href="assets/preview.css">', html)
            (out / (page + '.html')).write_text(html, encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=4196)
    parser.add_argument('--export', type=Path, help='브라우저에서 열 수 있는 ZIP으로 보관')
    args = parser.parse_args()
    with TemporaryDirectory(prefix='hankki-deck-') as tmp:
        directory = Path(tmp)
        build(directory)
        if args.export:
            with ZipFile(args.export, 'x', compression=ZIP_DEFLATED) as archive:
                for path in sorted(directory.rglob('*')):
                    if path.is_file():
                        archive.write(path, path.relative_to(directory))
        else:
            handler = partial(SimpleHTTPRequestHandler, directory=tmp)
            with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as server:
                print(f'http://127.0.0.1:{args.port}/index.html#home', flush=True)
                server.serve_forever()
