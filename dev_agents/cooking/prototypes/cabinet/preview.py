"""B-49. Serve a private, disposable copy of B-47 with one alternate screen."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory
import re
import runpy

HERE = Path(__file__).resolve().parent


def build(out):
    runpy.run_path(str(HERE.parent / 'stitch-final' / 'preview.py'))['build'](out)
    for filename in ('moon-jar.png', 'webfonts/EastSeaDokdo.woff2', 'webfonts/EastSeaDokdo-OFL.txt'):
        asset = HERE.parents[1] / 'mobile' / 'assets' / filename
        copyfile(asset, out / 'assets' / asset.name)
    # B-47's downloaded files are named one position ahead of their actual contents.
    # Give the study its own aliases so that the original screens still render unchanged.
    foods = ['chicken-leg', 'tofu', 'scallion', 'potato', 'onion', 'sprouts']
    for name, source in zip(foods, foods[-1:] + foods[:-1]):
        copyfile(out / 'assets' / (source + '.jpg'), out / 'assets' / ('food-' + name + '.jpg'))
    for food in ('eggs', 'mushroom', 'garlic'):
        copyfile(HERE.parents[1] / 'mobile' / 'assets' / 'market' / (food + '.jpg'),
                 out / 'assets' / ('food-' + food + '.jpg'))
    # Keep the other screens, their links and the original five navigation icons.
    original = (out / 'fridge.html').read_text()
    nav = re.search(r'<nav aria-label="주요 메뉴".*?</nav>', original, re.S)[0]
    nav = re.sub(r' class="[^"]*"', '', nav)
    html = (HERE / 'fridge.html').read_text().replace('<!-- NAV -->', nav)
    (out / 'fridge.html').write_text(html)
    for name in ['cabinet.css', 'cabinet.js', 'compare.js']:
        copyfile(HERE / name, out / name)
    wrapper = (out / 'index.html').read_text().replace("? key : 'home'", "? key : 'fridge'")
    wrapper = wrapper.replace("frame.src = name + '.html';", "frame.src = name + '.html' + location.search;")
    wrapper = wrapper.replace('</body>', '<script src="compare.js"></script></body>')
    (out / 'index.html').write_text(wrapper)


if __name__ == '__main__':
    with TemporaryDirectory(prefix='hankki-cabinet-') as tmp:
        build(Path(tmp))
        handler = partial(SimpleHTTPRequestHandler, directory=tmp)
        with ThreadingHTTPServer(('127.0.0.1', 4198), handler) as server:
            print('http://127.0.0.1:4198/#fridge', flush=True)
            server.serve_forever()
