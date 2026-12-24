import * as THREE from 'three';
import type { Profile } from '../profile.ts';
import { BAND } from './outline.ts';

/** The words as a height map, wrapped round the band under the shoulder. */
export class Inscription {
  private canvas = Object.assign(document.createElement('canvas'), { width: 4096, height: 256 });
  readonly texture = new THREE.CanvasTexture(this.canvas);
  text = ''; aspect = 1;
  /** Size of the letters against the band. 1, except in the close view of a bell somebody sent. */
  fit = 1;
  constructor() { this.texture.anisotropy = 8; this.texture.generateMipmaps = true; this.texture.minFilter = THREE.LinearMipmapLinearFilter; }
  set(text: string) {
    if (text === this.text) return; this.text = text;
    const c = this.canvas.getContext('2d')!, w = 4096, h = 256;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.font = '560 190px "Grenze Gotisch Variable", "Grenze Gotisch", serif';
    // The canvas is stretched to fill and the band un-stretches it; `aspect` is the real length over height.
    const tw = Math.max(1, c.measureText(text).width + 236); this.aspect = tw / h;
    c.setTransform(w / tw, 0, 0, 1, 0, 0); c.textBaseline = 'alphabetic';
    const draw = () => {
      // A cross before the first word, as founders marked the start.
      c.save(); c.translate(72, 128);
      for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(-6, 0); c.lineTo(-9, -40); c.quadraticCurveTo(-26, -40, -28, -56); c.quadraticCurveTo(-8, -58, 0, -46); c.quadraticCurveTo(8, -58, 28, -56); c.quadraticCurveTo(26, -40, 9, -40); c.lineTo(6, 0); c.fill(); }
      c.restore(); c.fillText(text, 170, 186);
    };
    if (text) {
      // Red: the letter. Green: a wide soft copy, the shade that gathers round raised metal.
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = '#0f0'; c.filter = 'blur(13px)'; draw(); c.fillStyle = '#f00'; c.filter = 'blur(3px)'; draw();
      c.globalCompositeOperation = 'source-over';
    }
    c.filter = 'none'; this.texture.needsUpdate = true;
  }
  /** Fraction of the circumference the words take on this profile. */
  span(p: Profile, fit = this.fit) {
    const y0 = p.shoulderY * BAND[0], y1 = p.shoulderY * BAND[1], r = p.outerAt((y0 + y1) / 2);
    return Math.min(0.97, ((y1 - y0) * fit * this.aspect) / (Math.PI * 2 * r));
  }
}
export const bandOf = (p: Profile): [number, number] => [(p.shoulderY * BAND[0]) / p.height, (p.shoulderY * BAND[1]) / p.height];
