import { renderStrike } from './bell-dsp.ts';
import type { Sounding } from './acoustics.ts';
self.onmessage = (e: MessageEvent<{ id: number; bell: Sounding; velocity: number; take: number; rate: number; seconds?: number }>) => {
  const { id, bell, velocity, take, rate, seconds } = e.data;
  const [l, r] = renderStrike(bell, { velocity, take, rate, seconds });
  (self as unknown as Worker).postMessage({ id, l, r }, [l.buffer, r.buffer]);
};
