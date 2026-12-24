// Road lettering. The words stay in the DOM (selectable, readable aloud); this file copies their
// position into small coverage textures so the ground shader can lay real paint over the stones.
import * as THREE from 'three';
import { W } from './world';

export type Painted = { x: number; y: number; w: number; h: number; tex: THREE.CanvasTexture };
let list: Painted[] = [];
const near: (Painted | null)[] = [null, null, null];

export function rasterise() {
  for (const p of list) p.tex.dispose();
  list = [];
  document.querySelectorAll<HTMLElement>('[data-paint]').forEach((el) => {
    const b = el.getBoundingClientRect(); if (b.width < 2) return;
    const pad = 12, x = b.left - pad, y = b.top - pad, w = b.width + pad * 2;
    const lines = [...el.querySelectorAll<HTMLElement>('.line')], last = lines[lines.length - 1];
    const h = b.height + pad * 2 + last.getBoundingClientRect().height * 0.36;      // room for the tails of p, y and g
    const k = Math.min(1.5, 2560 / Math.max(w, h));
    const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    const zebra = el.dataset.paint === 'zebra';
    if (zebra) { g.fillStyle = '#fff'; el.querySelectorAll('.stripe').forEach((s) => { const r = s.getBoundingClientRect(); g.fillRect((r.left - x) * k, (r.top - y) * k, r.width * k, r.height * k); }); }
    lines.forEach((line) => {
      const span = line.firstElementChild as HTMLElement, cs = getComputedStyle(span), r = line.getBoundingClientRect(), sr = span.getBoundingClientRect();
      const size = parseFloat(cs.fontSize), ky = new DOMMatrix(cs.transform).d;                    // the stretch as applied, never the raw custom property
      g.font = `${cs.fontWeight} ${size}px "Barlow Condensed"`; g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      g.fillStyle = zebra ? '#000' : '#fff'; g.textBaseline = 'alphabetic';
      g.setTransform(k, 0, 0, k * ky, (sr.left - x) * k, (r.top - y + size * 0.7 * ky) * k);
      g.fillText(span.textContent!, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    });
    const tex = new THREE.CanvasTexture(c); tex.format = THREE.RedFormat; tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    list.push({ x, y: y + scrollY, w, h, tex });
  });
}
export function paintNear(a: number, b: number) {
  near[0] = near[1] = near[2] = null; let n = 0;
  for (const p of list) if (n < 3 && p.y < b && p.y + p.h > a) near[n++] = p;
  return near;
}
void W;
