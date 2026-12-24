"""Cut nine static masters of Science Gothic (3 weights x 3 widths) and store their outlines.

Run from the project root:
  uv run --with fonttools --with brotli --with uharfbuzz python sites/beaufort/tools/extract_masters.py

The variable font has masters only at the extremes and the default of each axis, so a bilinear
blend of these nine is exact, not an approximation. Output:
  public/fonts/masters.json  glyph topology, advances, kerning, the weight axis map
  public/fonts/masters.bin   Int16 x,y for every point of every glyph, master after master
"""
import json, struct, io, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import uharfbuzz as hb

ROOT = pathlib.Path(__file__).resolve().parents[3]
SRC = ROOT / "node_modules/@fontsource-variable/science-gothic/files/science-gothic-latin-full-normal.woff2"
OUT = pathlib.Path(__file__).resolve().parents[1] / "public/fonts"
CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:!?'()-/ "
KERN = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.,"
WG, WD = (100, 400, 900), (50, 100, 200)

base = TTFont(SRC)
seg = base["avar"].segments["wght"]
topo, adv, blobs = {}, {c: [] for c in CHARS}, []
kern = {}
for wd in WD:
    for wg in WG:
        f = instantiateVariableFont(TTFont(SRC), {"wght": wg, "wdth": wd, "slnt": 0, "CTRS": 0}, overlap=0)
        cm = f.getBestCmap()
        pts = []
        for c in CHARS:
            g = f["glyf"][cm[ord(c)]]
            xy, ends, flags = g.getCoordinates(f["glyf"])
            t = [list(ends), "".join("1" if v & 1 else "0" for v in flags)]
            assert topo.setdefault(c, t) == t, c
            adv[c].append(f["hmtx"][cm[ord(c)]][0])
            pts += [int(round(v)) for p in xy for v in p]
        blobs.append(pts)
        b = io.BytesIO(); f.flavor = None; f.save(b)
        face = hb.Face(b.getvalue()); font = hb.Font(face)
        i = len(blobs) - 1
        for a in KERN:
            for z in KERN:
                buf = hb.Buffer(); buf.add_str(a + z); buf.guess_segment_properties()
                hb.shape(font, buf, {"liga": False, "calt": False})
                k = buf.glyph_positions[0].x_advance - adv[a][i]
                if k and len(buf.glyph_infos) == 2:
                    kern.setdefault(a + z, [0] * 9)[i] = k
OUT.mkdir(parents=True, exist_ok=True)
flat = [v for p in blobs for v in p]
(OUT / "masters.bin").write_bytes(struct.pack(f"<{len(flat)}h", *flat))
(OUT / "masters.json").write_text(json.dumps({
    "upm": 2000, "cap": 1400, "x": 1000, "chars": CHARS, "topo": [topo[c] for c in CHARS],
    "adv": [adv[c] for c in CHARS], "points": len(blobs[0]) // 2,
    "avar": sorted([[k, v] for k, v in seg.items()]), "kern": kern}, separators=(",", ":")))
print(len(blobs[0]) // 2, "points x 9 masters,", len(kern), "kern pairs")
