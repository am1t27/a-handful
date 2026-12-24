// Turns panels into one mesh per card: real cut sheets with thickness, one bone per panel, one printed atlas.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, Mesh, ShapeUtils, SRGBColorSpace, Texture, Vector2, type Material } from 'three';
import { area, box2, type Art, type P2, type Panel } from './fold.ts';

type Box = [number, number, number, number];
interface Patch { art: Art; box: Box; ppu: number; stock: string; x: number; y: number; w: number; h: number }

const PAD = 6;

export class Atlas {
  patches = new Map<string, Patch>();
  width = 0; height = 0;
  texture: CanvasTexture | null = null;
  constructor(public maxWidth = 2048, public scale = 1) {}

  want(art: Art, box: Box, stock: string) {
    if (this.patches.has(art.key)) return;
    const b = art.box ?? box, ppu = (art.ppu ?? 700) * this.scale;
    this.patches.set(art.key, { art, box: b, ppu, stock, x: 0, y: 0, w: Math.ceil((b[2] - b[0]) * ppu) + PAD * 2, h: Math.ceil((b[3] - b[1]) * ppu) + PAD * 2 });
  }
  pack() {
    const all = [...this.patches.values()].sort((a, b) => b.h - a.h);
    this.width = Math.max(this.maxWidth, ...all.map((p) => p.w));
    let x = 0, y = 0, row = 0;
    for (const p of all) {
      if (x + p.w > this.width) { x = 0; y += row; row = 0; }
      p.x = x; p.y = y; x += p.w; row = Math.max(row, p.h);
    }
    this.height = Math.max(4, Math.ceil((y + row) / 4) * 4);
  }
  uv(key: string, x: number, y: number, out: number[]) {
    const p = this.patches.get(key)!;
    out[0] = (p.x + PAD + (x - p.box[0]) * p.ppu) / this.width;
    out[1] = 1 - (p.y + p.h - PAD - (y - p.box[1]) * p.ppu) / this.height;
  }
  draw(): Texture {
    if (this.texture) return this.texture;
    const cv = document.createElement('canvas');
    cv.width = this.width; cv.height = this.height;
    const c = cv.getContext('2d')!;
    for (const p of this.patches.values()) {
      c.save();
      c.beginPath(); c.rect(p.x, p.y, p.w, p.h); c.clip();
      c.fillStyle = p.stock; c.fillRect(p.x, p.y, p.w, p.h);
      // Panel coordinates, y up.
      c.setTransform(p.ppu, 0, 0, -p.ppu, p.x + PAD - p.box[0] * p.ppu, p.y + p.h - PAD + p.box[1] * p.ppu);
      c.lineJoin = 'round';
      p.art.draw(c, p.box);
      c.restore();
    }
    const t = new CanvasTexture(cv);
    t.colorSpace = SRGBColorSpace;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
    t.anisotropy = 8;
    this.texture = t;
    return t;
  }
  /** Free the canvas and the GPU copy. draw() makes them again. */
  drop() {
    if (!this.texture) return;
    const cv = this.texture.image as HTMLCanvasElement;
    this.texture.dispose(); cv.width = cv.height = 1;
    this.texture = null;
  }
}

const core = new Color(), white = new Color('#ffffff'), face = new Color();

/** The cut edge of coloured card is paler than its face. */
function edgeTint(stock: string) { return core.set(stock).lerp(white, 0.42); }

export interface PanelMesh { mesh: Mesh; atlas: Atlas; panels: Panel[]; first: number; triangles: number }

export function buildMesh(panels: Panel[], firstBone: number, materials: Material[], atlas: Atlas): PanelMesh {
  for (const p of panels) {
    const b = box2(p.sheet) as Box;
    if (p.art) atlas.want(p.art, b, p.stock);
    if (p.artBack) atlas.want(p.artBack, b, p.stock);
  }
  atlas.pack();

  const pos: number[] = [], nor: number[] = [], uv: number[] = [], puv: number[] = [], bone: number[] = [], tint: number[] = [], vel: number[] = [];
  const solid: number[] = [], clear: number[] = [];
  const t2 = [0, 0];

  panels.forEach((p, i) => {
    const id = firstBone + i, h = p.thickness / 2, idx = p.vellum ? clear : solid;
    const outer = area(p.sheet.outer) >= 0 ? p.sheet.outer : [...p.sheet.outer].reverse();
    const holes = p.sheet.holes.map((q) => (area(q) < 0 ? q : [...q].reverse()));
    const flat: P2[] = [outer, ...holes].flat();
    const tris = ShapeUtils.triangulateShape(outer.map((q) => new Vector2(q[0], q[1])), holes.map((q) => q.map((r) => new Vector2(r[0], r[1]))));
    const seed = (i * 0.37) % 7; // each sheet is cut from its own part of the paper
    face.set(p.stock).convertLinearToSRGB();
    const fr = face.r * 255, fg = face.g * 255, fb = face.b * 255;
    const e = edgeTint(p.stock).convertLinearToSRGB();
    const er = e.r * 255, eg = e.g * 255, eb = e.b * 255;
    const v = p.vellum;

    for (const s of [1, -1]) {
      const base = pos.length / 3;
      const art = p.artSide === 0 || p.artSide === s ? p.art : p.artBack;
      for (const [x, y] of flat) {
        pos.push(x, y, p.lift + s * h); nor.push(0, 0, s);
        if (art) { atlas.uv(art.key, x, y, t2); uv.push(t2[0], t2[1]); } else uv.push(0, 0);
        puv.push(x + seed, y + seed * 1.7); bone.push(id); vel.push(v);
        tint.push(fr, fg, fb, art ? 255 : 0);
      }
      for (const [a, b, c] of tris) s > 0 ? idx.push(base + a, base + b, base + c) : idx.push(base + a, base + c, base + b);
    }
    const onCrease = (a: P2, b: P2) => (p.sheet.creases ?? []).some(([A, B, C]) => Math.abs(A * a[0] + B * a[1] + C) < 1e-6 && Math.abs(A * b[0] + B * b[1] + C) < 1e-6);
    for (const ring of [outer, ...holes]) {
      for (let k = 0; k < ring.length; k++) {
        const a = ring[k], b = ring[(k + 1) % ring.length];
        if (onCrease(a, b)) continue;
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l;
        const base = pos.length / 3;
        for (const [q, z] of [[a, -h], [b, -h], [b, h], [a, h]] as [P2, number][]) {
          pos.push(q[0], q[1], p.lift + z); nor.push(nx, ny, 0); uv.push(0, 0); puv.push(q[0] * 0.5 + z, q[1] * 0.5 + seed);
          bone.push(id); vel.push(v); tint.push(er, eg, eb, 0);
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
  });

  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Int8Array(nor.map((n) => Math.round(n * 127))), 3, true));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('puv', new BufferAttribute(new Float32Array(puv), 2));
  g.setAttribute('bone', new BufferAttribute(new Float32Array(bone), 1));
  g.setAttribute('tint', new BufferAttribute(new Uint8Array(tint), 4, true));
  g.setAttribute('vellum', new BufferAttribute(new Float32Array(vel), 1));
  g.setIndex(new BufferAttribute(new Uint32Array([...solid, ...clear]), 1));
  g.addGroup(0, solid.length, 0);
  // Vellum twice: first only its depth, then its colour, so just the nearest sheet is lit.
  if (clear.length) { g.addGroup(solid.length, clear.length, 2); g.addGroup(solid.length, clear.length, 1); }
  const mesh = new Mesh(g, materials);
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false; mesh.matrixWorldAutoUpdate = false;
  return { mesh, atlas, panels, first: firstBone, triangles: (solid.length + clear.length) / 3 };
}
