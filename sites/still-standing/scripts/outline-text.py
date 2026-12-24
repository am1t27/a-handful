"""Outlines Familjen Grotesk (weight 500) into one path per character, so the downloaded sheet needs no font.
Run once from the site folder: python3 scripts/outline-text.py (needs fonttools and brotli)."""
import json, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
root = pathlib.Path(__file__).resolve().parents[3]
f = TTFont(root / 'node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2')
f = instancer.instantiateVariableFont(f, {'wght': 500})
cmap, gs, em = f.getBestCmap(), f.getGlyphSet(), f['head'].unitsPerEm
out = {}
for ch in " ,.:;'-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz":
    g = cmap.get(ord(ch))
    if not g: continue
    pen = SVGPathPen(gs, ntos=lambda v: str(round(v)))
    gs[g].draw(TransformPen(pen, (1000 / em, 0, 0, -1000 / em, 0, 0)))
    out[ch] = [round(gs[g].width * 1000 / em), pen.getCommands()]
p = pathlib.Path(__file__).resolve().parents[1] / 'src/template-type.json'
p.write_text(json.dumps(out, separators=(',', ':')))
print(len(out), 'characters', p.stat().st_size, 'bytes')
