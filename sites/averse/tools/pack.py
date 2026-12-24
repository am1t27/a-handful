"""Packs Poly Haven maps for the ground shader.
<name>-c.webp  cooled colour with occlusion multiplied in
<name>-n.webp  r,g = normal xy, b = height
Usage: python pack.py <folder with 2k jpgs> <output folder>"""
import sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter

src, out = sys.argv[1], sys.argv[2]
JOBS = [  # name, short, size, how much of the source hue to keep, target mean luminance
    ('patterned_cobblestone', 'fan', 2048, .30, .40),
    ('cobblestone_01', 'sett', 1024, .30, .42),
    ('asphalt_02', 'asphalt', 1024, .25, .36),
    ('stone_pavers', 'slab', 1024, .35, .46),
]
for name, short, size, keep, mean in JOBS:
    load = lambda k, m: np.asarray(Image.open(f'{src}/{name}_{k}.jpg').convert(m).resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    c, n, h, ao = load('diffuse', 'RGB'), load('nor_gl', 'RGB'), load('displacement', 'L'), None
    try: ao = load('ao', 'L')
    except FileNotFoundError: ao = np.clip((h - h.min()) / (h.max() - h.min()) * 1.5, 0, 1)  # no occlusion map published
    lum = (c * [.3, .59, .11]).sum(-1, keepdims=True)
    c = lum + (c - lum) * keep                      # drop most of the brown
    c = c * [.95, 1.0, 1.06]                         # slate
    c = c * (mean / c.mean()) * (0.45 + 0.55 * ao[..., None])
    # flatten the slow drift of the height map so joints are always the low part
    him = Image.fromarray((h * 255).astype(np.uint8))
    tiled = Image.new('L', (size * 2, size * 2))
    for x in (0, size):
        for y in (0, size): tiled.paste(him, (x, y))
    tiled = ImageChops.offset(tiled, size // 2, size // 2)
    blur = tiled.filter(ImageFilter.GaussianBlur(size / 22)).crop((size // 2, size // 2, size // 2 + size, size // 2 + size))
    base = np.asarray(tiled.crop((size // 2, size // 2, size // 2 + size, size // 2 + size))).astype(np.float32) / 255
    d = base - np.asarray(blur).astype(np.float32) / 255
    s = d.std() or 1
    d = np.clip(.62 + d / s * .17, 0, 1)
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(f'{out}/{short}-c.webp', quality=80, method=6)
    p = np.dstack([n[..., 0], n[..., 1], d])
    Image.fromarray((p * 255).astype(np.uint8)).save(f'{out}/{short}-n.webp', quality=86, method=6)
