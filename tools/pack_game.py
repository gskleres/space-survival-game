# Packs the game into one HTML file that plays offline: build/Voidflight.html. Can be run from any folder.
import base64, glob, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
path = lambda f: os.path.join(ROOT, 'game', f)
text = lambda f: open(path(f), encoding='utf-8').read()
b64 = lambda f: base64.b64encode(open(path(f), 'rb').read()).decode()
name = lambda f: os.path.basename(f)

packed = {
    'art': {name(f)[:-4]: 'data:image/png;base64,' + b64('art/' + name(f)) for f in sorted(glob.glob(path('art/*.png')))},
    'data': {name(f): text('data/' + name(f)) for f in sorted(glob.glob(path('data/*')))},
}
css = text('style.css').replace('url(art/jersey15.woff2)', 'url(data:font/woff2;base64,' + b64('art/jersey15.woff2') + ')')
page = text('index.html').replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '</style>\n<script>\n// the art and the data files, packed in as text\nwindow.PACKED = ' + json.dumps(packed, indent=1).replace('</', '<\\/') + ';\n</script>')
page = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + text(m[1]) + '</script>', page)
assert 'src="' not in page and 'url(art/' not in page
os.makedirs(os.path.join(ROOT, 'build'), exist_ok=True)
open(os.path.join(ROOT, 'build', 'Voidflight.html'), 'w', encoding='utf-8').write(page)
