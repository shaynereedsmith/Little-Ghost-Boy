"""Makes the landing page upload package: a zip of site/ with its preview-card links (og:url, og:image) pointing at
where it will live, e.g.  python3 tools/site_package.py https://bithead.io/s/little-ghost-boy/
Upload the zip's contents into that folder."""
import re, sys, zipfile, pathlib
base = sys.argv[1] if len(sys.argv) > 1 else 'https://bithead.io/s/little-ghost-boy/'
base = base if base.endswith('/') else base + '/'
root = pathlib.Path(__file__).resolve().parent.parent / 'site'
html = (root / 'index.html').read_text()
html = re.sub(r'(<meta property="og:url" content=")[^"]*', r'\g<1>' + base, html)
html = re.sub(r'(<meta property="og:image" content=")[^"?]*', r'\g<1>' + base + 'img/og.png', html)
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else pathlib.Path('little-ghost-boy-site.zip')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('little-ghost-boy/index.html', html)
    for f in sorted((root / 'img').iterdir()): z.write(f, f'little-ghost-boy/img/{f.name}')
    for name in ('privacy.html', 'terms.html'): z.write(root / name, f'little-ghost-boy/{name}')
    z.writestr('little-ghost-boy/README.txt', f"""Little Ghost Boy landing page: plain static files (HTML + images), no build step, no server code.
Upload this folder so the page is at {base}
- index.html, privacy.html, terms.html and the img/ folder must stay together (relative links and images).
- The page fixes a missing trailing slash itself, but a server rule that redirects /little-ghost-boy to /little-ghost-boy/ is nice.
""")
print('wrote', out, 'for', base)
