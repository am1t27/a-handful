import { setLine, glyph, put, q, CAP } from '../type';
import type { Scene } from '../scene';

// The eye. One word, thin and wide, and nothing that you do will move it.
export function p13(s: Scene) {
  const { c, W, H, tall } = s;
  const size = (tall ? H * 0.045 : H * 0.075) / CAP, l = setLine('still', 140, 200, tall ? 0.3 : 0.5), x0 = (W - l.width * size) / 2;
  c.beginPath();
  for (let i = 0; i < 5; i++) put(c, glyph(l.ch[i], 140, 200, 0.3), x0 + l.x[i] * size, H * 0.5 + size * 0.3, size, (x, y) => { q.x = x; q.y = y; });
  c.fill();
}
