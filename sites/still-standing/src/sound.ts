// Card and hinge, made on the spot: filtered noise that follows how fast the paper moves, a creak from
// the gutter, and a slap when it shuts. Off until asked for.
export class Sound {
  on = false;
  private c: AudioContext | null = null; private rub!: GainNode; private tone!: BiquadFilterNode; private out!: GainNode; private noise!: AudioBuffer; private last = 0;
  private start() {
    const c = (this.c = new AudioContext()), n = c.sampleRate * 2, b = (this.noise = c.createBuffer(1, n, c.sampleRate)), d = b.getChannelData(0);
    let low = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; low = low * 0.86 + w * 0.14; d[i] = low * 1.6 + (Math.random() < 0.0016 ? w * 0.9 : 0); }
    this.out = c.createGain(); this.out.gain.value = 0.7; this.out.connect(c.destination);
    const s = c.createBufferSource(); s.buffer = b; s.loop = true;
    this.tone = c.createBiquadFilter(); this.tone.type = 'bandpass'; this.tone.frequency.value = 1500; this.tone.Q.value = 0.55;
    this.rub = c.createGain(); this.rub.gain.value = 0; s.connect(this.tone).connect(this.rub).connect(this.out); s.start();
  }
  set(on: boolean) { this.on = on; if (on && !this.c) this.start(); if (this.c) { if (on) void this.c.resume(); this.out.gain.setTargetAtTime(on ? 0.7 : 0, this.c.currentTime, 0.03); } }
  /** speed in radians a second, open 0 to 1 */
  move(speed: number, open: number) {
    const c = this.c; if (!c || !this.on) return;
    const v = Math.min(1, Math.abs(speed) / 5), t = c.currentTime;
    this.rub.gain.setTargetAtTime(v * 0.34, t, 0.04); this.tone.frequency.setTargetAtTime(750 + v * 1900 + open * 500, t, 0.05);
    if (v > 0.05 && t - this.last > 0.07 + (1 - v) * 0.2) { this.last = t; this.tick(0.05 + v * 0.09, 260 + open * 420 + Math.random() * 160); }
  }
  /** One small give in the hinge. */
  private tick(gain: number, f: number) {
    const c = this.c!, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 9; g.gain.setValueAtTime(gain * 2.4, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    s.connect(b).connect(g).connect(this.out); s.start(t, Math.random() * 1.8, 0.08);
  }
  slap(force = 1) {
    const c = this.c; if (!c || !this.on) return;
    const t = c.currentTime;
    for (const [f, q, g0, len] of [[190, 0.9, 1.5, 0.15], [1500, 0.6, 0.5, 0.05]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(g0 * force, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random(), len + 0.05); }
  }
  hush() { if (this.c) this.rub.gain.setTargetAtTime(0, this.c.currentTime, 0.03); }
}
