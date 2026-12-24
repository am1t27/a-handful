import * as THREE from 'three';
import type { Profile } from '../profile.ts';
import { PIT, RATIO } from '../pose.ts';

export interface Parts { headstock: THREE.Object3D; truss: THREE.Object3D; beam: THREE.Object3D; clapper: THREE.Object3D }
/** Height of the gudgeon above the crown, in headstock units. */
export const GUDGEON = 0.085;
export const stockScale = (p: Profile) => p.radius * Math.min(1.25, Math.max(0.72, p.params.shoulder / 0.5));

/** Five bells scaled from the visitor's, hung in the same frame. The visitor's own hangs in the last pit. */
export class Tower {
  readonly root = new THREE.Group();
  private bells: { swing: THREE.Group; inner: THREE.Group; stock: THREE.Object3D; clap: THREE.Object3D }[] = [];
  private frame = new THREE.Group();
  constructor(geometry: THREE.BufferGeometry, bronze: THREE.Material, parts: Parts) {
    for (let i = 0; i < 5; i++) {
      const swing = new THREE.Group(), inner = new THREE.Group(), stock = parts.headstock.clone(), clap = parts.clapper.clone();
      inner.add(new THREE.Mesh(geometry, bronze), clap); swing.add(inner, stock); this.root.add(swing); this.bells.push({ swing, inner, stock, clap });
    }
    for (let i = 0; i < 7; i++) this.frame.add(parts.truss.clone());
    for (let i = 0; i < 3; i++) this.frame.add(parts.beam.clone());
    this.root.add(this.frame);
  }
  update(p: Profile, rise: number, angles: Float32Array, ball: number, reach: number) {
    this.root.visible = rise > 0.001;
    if (!this.root.visible) return;
    const R = p.radius, ss = stockScale(p), pivot = p.height + GUDGEON * ss, off = -(1 - rise) * R * 4.2;
    let x = 0; const edges = [(PIT / 2) * R];
    for (let i = 5; i >= 0; i--) {
      const k = 1 / RATIO[i], w = PIT * R * k;
      if (i < 5) {
        x -= (w / 2); const b = this.bells[i];
        b.swing.position.set(x, pivot + off, 0); b.swing.rotation.x = angles[i]; b.swing.scale.setScalar(k);
        b.inner.position.y = -pivot; b.stock.position.y = -GUDGEON * ss; b.stock.scale.setScalar(ss);
        b.clap.position.y = p.bowY; b.clap.scale.setScalar(ball); void reach;
        x -= w / 2;
      } else x -= w / 2;
      edges.push(x);
    }
    const f = this.frame.children; let n = 0;
    for (const e of edges) { const t = f[n++]; t.position.set(e, pivot + off, 0); t.scale.setScalar(R); }
    const len = edges[0] - edges[6], cx = (edges[0] + edges[6]) / 2;
    [[-0.12, -1.55], [-2.6, 1.62], [-2.6, -1.62]].forEach(([y, z]) => { const b = f[n++]; b.position.set(cx, pivot + off + y * R, z * R); b.scale.set(len + 0.3 * R, R * 1.1, R * 1.1); });
  }
}
