#!/usr/bin/env python3
"""Stamp every local module URL with a version hash so browsers never mix cached old modules
with new ones after a deploy (GitHub Pages lets browsers cache files for 10 minutes).
Run before committing: python3 tools/stamp.py"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
src = sorted((root / 'src').glob('*.js'))
strip = lambda t: re.sub(r"(\.js)\?v=[0-9a-f]+", r"\1", t)
h = hashlib.sha1()
for f in src: h.update(strip(f.read_text()).encode())
h.update(strip((root / 'index.html').read_text()).encode())
v = h.hexdigest()[:8]
for f in src:
    t = strip(f.read_text())
    t2 = re.sub(r"(from '\./[\w-]+\.js)'", rf"\1?v={v}'", t)
    if t2 != f.read_text(): f.write_text(t2)
p = root / 'index.html'; t = strip(p.read_text())
p.write_text(re.sub(r'(src="\./src/main\.js)"', rf'\1?v={v}"', t))
print('version', v)
