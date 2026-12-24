import * as THREE from 'three';
import { RINGS, fillOutline, makeOutline, type Outline } from './outline.ts';
import type { Profile } from '../profile.ts';

/** A bell mesh whose vertices are rewritten in place while a handle is dragged. */
export class LatheBell {
  readonly geometry = new THREE.BufferGeometry();
  readonly outline: Outline = makeOutline();
  private sin: Float32Array; private cos: Float32Array;
  constructor(readonly segments = 144, skip = 1) {
    const n = segments + 1, count = n * RINGS;
    const attr = (name: string, size: number) => { const a = new THREE.BufferAttribute(new Float32Array(count * size), size); a.setUsage(THREE.DynamicDrawUsage); this.geometry.setAttribute(name, a); return a; };
    attr('position', 3); attr('normal', 3); attr('uv', 2); attr('aBell', 2);
    this.sin = new Float32Array(n); this.cos = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = (i / segments) * Math.PI * 2; this.sin[i] = Math.sin(a); this.cos[i] = Math.cos(a); }
    this.sin[segments] = 0; this.cos[segments] = 1;
    const rows: number[] = []; for (let j = 0; j < RINGS - 1; j += skip) rows.push(j); rows.push(RINGS - 1);
    const idx = new Uint32Array(segments * (rows.length - 1) * 6);
    for (let i = 0, k = 0; i < segments; i++) for (let q = 0; q < rows.length - 1; q++) {
      const o = i * RINGS, a = o + rows[q], c = o + rows[q + 1], b = a + RINGS, d = c + RINGS;
      idx[k++] = a; idx[k++] = b; idx[k++] = c; idx[k++] = b; idx[k++] = d; idx[k++] = c;
    }
    this.geometry.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  /** Same outline and rings at fewer segments, for bells seen from far off. */
  update(p: Profile) {
    fillOutline(p, this.outline);
    const { r, y, nr, ny, inner } = this.outline, g = this.geometry.attributes;
    const pos = g.position.array as Float32Array, nor = g.normal.array as Float32Array, uv = g.uv.array as Float32Array, ab = g.aBell.array as Float32Array;
    const H = p.height;
    for (let i = 0, k = 0; i <= this.segments; i++) {
      const s = this.sin[i], c = this.cos[i], u = i / this.segments;
      for (let j = 0; j < RINGS; j++, k++) {
        const k3 = k * 3, k2 = k * 2;
        pos[k3] = r[j] * s; pos[k3 + 1] = y[j]; pos[k3 + 2] = r[j] * c;
        nor[k3] = nr[j] * s; nor[k3 + 1] = ny[j]; nor[k3 + 2] = nr[j] * c;
        uv[k2] = u; uv[k2 + 1] = y[j] / H; ab[k2] = y[j] / H; ab[k2 + 1] = inner[j];
      }
    }
    for (const n of ['position', 'normal', 'uv', 'aBell']) g[n].needsUpdate = true;
    this.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, H / 2, 0), Math.hypot(H / 2, p.radius) * 1.1);
  }
}
