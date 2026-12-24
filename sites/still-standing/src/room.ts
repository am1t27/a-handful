// The table: stage, book, sheet, camera and lamp, posed from the page's state.
import { CanvasTexture, Color, Matrix4, Vector2, Vector3, LinearFilter } from 'three';
import { AJAR, Book, tabZ, Y0 } from './book.ts';
import { BLANK, COVER, SPREADS, type View } from './data.ts';
import { PAGE_H, PAGE_W } from './fold.ts';
import { Atlas, buildMesh, type PanelMesh } from './mesh.ts';
import { letting } from './buildings/nakagin.ts';
import { DISPLAY } from './prints.ts';
import { DESK, PHONE, Stage } from './stage.ts';
import { PAPERS, build, sheetPanels, svg, type Paper } from './template.ts';

interface State { pos: number; at: number; p: number; v: number; want: boolean; keep: boolean; bounce: number; fold: number; word: string; pressed: number; lampX: number; lampY: number; intro: number; over: number; strip: number }
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const rise = (x: number) => { x = clamp(x); const s = x * x * x * (x * (x * 6 - 15) + 10); return s * 0.72 + (1 - Math.cos(x * Math.PI)) * 0.14; };
const RAD = Math.PI / 180, MM = 0.0062;

const PRINT = { stock: '#f8f6f0', table: '#bd3b27', fill: '#e08a86', fillPower: 0.46, bounce: '#d8806c', lamp: [36, 36] as [number, number],
  wide: { az: -24, el: 30, dist: 4.7, x: 0, y: 0.18, z: 0.0, sx: 0.36, sy: -0.06 } as View, tall: { az: -18, el: 31, dist: 8.3, x: 0, y: 0.3, z: 0.1, sx: 0, sy: 0.12 } as View };

export function room(canvas: HTMLCanvasElement, S: State, o: { reduce: () => boolean; tabs: HTMLElement[]; theme: (i: number) => void; header: HTMLElement[]; inks: string[]; night: (on: boolean) => void; wake: () => void }) {
  const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  const stage = new Stage(canvas, { ...(small ? PHONE : DESK) }), book = new Book(stage, small ? 0.72 : 1), u = stage.u;
  if (import.meta.env.DEV) { const g = stage.renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); console.info('WebGL:', e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'webgl2'); }

  // Looks, one per stop.
  const looks = [COVER, ...SPREADS, BLANK, PRINT].map((s) => ({ table: new Color(s.table), fill: new Color(s.fill).multiplyScalar(s.fillPower), bounce: new Color(s.bounce).multiplyScalar(0.27), az: s.lamp[0], el: s.lamp[1] }));
  type Pair = { shut: View; open: View };
  const views = [COVER, ...SPREADS, BLANK, PRINT].map((s) => { const f = (v: View | Pair): Pair => ('shut' in v ? v : { shut: v, open: v }); return { wide: f(s.wide as View | Pair), tall: f(s.tall as View | Pair) }; });
  const KEYS: (keyof View)[] = ['az', 'el', 'dist', 'x', 'y', 'z', 'sx', 'sy'], cam = {} as View, aim = new Vector3(), warm = new Color(1.2, 1.05, 0.88);
  let tall = false, w = 1, h = 1;

  // The word pressed into the blank card.
  const blankCard = book.cards[5].mesh, pc = document.createElement('canvas');
  const PS = small ? 0.5 : 0.75; pc.width = Math.round(blankCard.atlas.width * PS); pc.height = Math.round(blankCard.atlas.height * PS);
  const press = new CanvasTexture(pc); press.minFilter = LinearFilter; press.generateMipmaps = false;
  const drawWord = (word: string) => {
    const c = pc.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, pc.width, pc.height);
    if (!word) { press.needsUpdate = true; return; }
    // Break into at most three lines and set them across both pages.
    const parts = word.trim().split(/\s+/), lines: string[] = [];
    for (const p of parts) { const l = lines[lines.length - 1]; if (l && (l + ' ' + p).length <= Math.max(8, Math.ceil(word.length / 2.2))) lines[lines.length - 1] = l + ' ' + p; else lines.push(p); }
    c.font = `400 100px ${DISPLAY}`; const wide = Math.max(...lines.map((l) => c.measureText(l).width)), k = Math.min(1.68 / wide, 1.0 / (lines.length * 104), 0.0052);
    for (const side of [1, -1]) {
      const patch = blankCard.atlas.patches.get('page' + side)!; c.save(); c.setTransform(PS, 0, 0, PS, 0, 0); c.beginPath(); c.rect(patch.x, patch.y, patch.w, patch.h); c.clip();
      const s = patch.ppu; c.transform(s, 0, 0, -s, patch.x + 6 - patch.box[0] * s, patch.y + patch.h - 6 + patch.box[1] * s);
      c.textAlign = 'center'; c.lineJoin = 'round';
      lines.forEach((l, i) => {
        c.save(); c.translate(0, ((i + 1 - lines.length / 2) * 104 - 15) * k); c.scale(k, k);
        // A bevel, built from the outside in.
        for (let j = 7; j >= 1; j--) { const g = Math.round(255 * (1 - j / 8)); c.strokeStyle = `rgb(${g},${g},${g})`; c.lineWidth = j * 1.15; c.strokeText(l, 0, 0); }
        c.fillStyle = '#fff'; c.fillText(l, 0, 0); c.restore();
      });
      c.restore();
    }
    press.needsUpdate = true;
  };
  const pm = stage.materials(null, press); (blankCard.mesh.material as unknown) = pm; drawWord('');

  const old = new Float64Array(16);
  // The sheet.
  let sheet: PanelMesh | null = null, sheetBones = -1; const sheets: Partial<Record<Paper, PanelMesh>> = {};
  const makeSheet = (paper: Paper) => {
    if (sheet) sheet.mesh.visible = false;
    if (!sheets[paper]) {
      const P = PAPERS[paper], t = build(paper), img = new Image();
      const box: [number, number, number, number] = [(-P.w / 2) * MM, (-P.h / 2) * MM, (P.w / 2) * MM, (P.h / 2) * MM];
      const panels = sheetPanels(t, () => S.fold, MM, { stock: PRINT.stock, thickness: 0.0036, art: { key: 'sheet', ppu: 1150, box, draw: (c) => { if (img.complete && img.naturalWidth) { c.save(); c.scale(1, -1); c.globalCompositeOperation = 'multiply'; c.drawImage(img, box[0], box[1], box[2] - box[0], box[3] - box[1]); c.restore(); } } } });
      if (sheetBones < 0) sheetBones = stage.allocBones(120);
      const m = (sheets[paper] = buildMesh(panels, sheetBones, stage.materials(null), new Atlas(1600, small ? 0.8 : 1)));
      m.mesh.visible = false; stage.scene.add(m.mesh);
      img.onload = () => { m.atlas.drop(); ink(m); stage.touch(); wakeUp(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(paper));
    }
    sheet = sheets[paper]!; ink(sheet); old.fill(NaN);
  };
  const ink = (p: PanelMesh) => { const t = p.atlas.draw(); for (const m of p.mesh.material as unknown as { uniforms: Record<string, { value: unknown }> }[]) { m.uniforms.ink.value = t; m.uniforms.inked.value = 1; } };
  let wakeUp = () => o.wake(), paper: Paper = 'a4';

  // Get the neighbours ready a little at a time, so that no page turn waits for a building.
  let near = -1, queue: number[] = [];
  const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, 60));
  const prepare = (i: number) => {
    if (i === near) return; near = i;
    // The Crystal Palace has the most to light, so it moves on a slightly coarser grid.
    stage.fine = i === 1 ? 1.25 : 1.42; stage.move = Math.min(1, stage.fine / stage.dpr);
    book.tidy(clamp(i, 1, 6)); book.prepare(clamp(i, 1, 6)); if (i === 7 && !sheet) makeSheet(paper);
    queue = [i + 1, i - 1, i + 2]; const next = () => { if (S.want || (S.p > 0 && S.p < 1)) { setTimeout(next, 350); return; } const k = queue.shift(); if (k === undefined || near !== i) return; if (k >= 1 && k <= 6) book.prepare(k); if (k === 7 && !sheet) makeSheet(paper); stage.touch(); wakeUp(); idle(next); }; idle(next);
  };

  // Each link in the header takes its colour from whatever is really behind it: this table, the next one, or a page going past.
  const spots = o.header.map((el) => ({ el, x: 0, y: 0, now: '' })), ray = new Vector3(), CREAM = '#fff4ea', DARK = '#1b1020';
  const place = () => spots.forEach((s) => { const r = s.el.getBoundingClientRect(); s.x = r.x + r.width / 2; s.y = r.y + r.height / 2; });
  const lum = new Color(), inkOn = (card: string) => { lum.set(card); return 0.2126 * lum.r + 0.7152 * lum.g + 0.0722 * lum.b > 0.24 ? DARK : CREAM; };
  const crosses = (ang: number) => { // does the ray meet a page standing at this angle to the right-hand stack?
    const c = stage.camera.position, sa = Math.sin(ang), ca = Math.cos(ang), den = ray.x * sa - ray.y * ca; if (Math.abs(den) < 1e-5) return false;
    const s = -(c.x * sa - (c.y - Y0) * ca) / den, x = c.x + s * ray.x, y = c.y + s * ray.y - Y0, z = c.z + s * ray.z, r = x * ca + y * sa;
    return s > 0 && r > 0 && r < PAGE_W && Math.abs(z) < PAGE_H / 2;
  };
  function inkHeader(i: number, k: number) {
    const c = stage.camera.position, at = clamp(S.at, 1, 5);
    for (const s of spots) {
      ray.set((s.x / w) * 2 - 1, 1 - (s.y / h) * 2, 0.5).unproject(stage.camera).sub(c);
      let ink: string;
      if (k > 0.001 && k < 0.999 && i < 6 && crosses(k * Math.PI)) ink = inkOn(i === 0 ? COVER.board : SPREADS[i - 1].stock);
      else if (S.at >= 1 && S.at <= 5 && S.p > 0.02 && crosses(book.theta)) ink = inkOn(SPREADS[at - 1].stock);
      else { const far = ray.y < -1e-4 ? Math.min(-c.y / ray.y, 40 / Math.max(1e-3, ray.length())) : 40 / ray.length(); ink = o.inks[c.x + ray.x * far > (u.wipe.value as number) ? Math.min(7, i + 1) : i]; }
      if (k <= 0 && !crosses(book.theta)) ink = o.inks[i];
      if (S.at === 4 && S.strip > 0.45) ink = CREAM;
      if (ink !== s.now) { s.now = ink; s.el.style.color = ink; }
    }
  }

  const p3 = new Vector3(), p2 = new Vector2(), M = new Matrix4(), key = new Float64Array(16);
  function pose() {
    const pos = clamp(S.pos, 0, 7), i = Math.min(6, Math.floor(pos)), f = pos - i, near1 = Math.abs(pos - S.at);
    const open = rise(S.p), shutBy = S.at >= 7 ? 0 : 1 - smooth(near1 / 0.2);
    book.pos = Math.min(6, pos); book.letters = S.intro * (1 - smooth(pos / 0.22)) * 1;
    book.theta = Math.max(0, (AJAR + (Math.PI - AJAR) * open + S.bounce) * shutBy);
    letting.go = S.at === 5 ? S.strip : 0; u.glass.value = S.at === 1 ? S.strip : 0;
    const gone = smooth((pos - 6.18) / 0.62); book.update(gone);

    const t = smooth((f - 0.08) / 0.84), k = smooth((f - 0.2) / 0.6), a = looks[i], b = looks[Math.min(7, i + 1)];
    (u.tableA.value as Color).copy(a.table); (u.tableB.value as Color).copy(b.table);
    // The new table is drawn in under the turning page.
    const ang = k * Math.PI; u.wipe.value = k <= 0 ? 99 : k >= 1 ? -99 : i === 6 ? 6 - k * 12 : clamp((PAGE_W * 1.05 * Math.cos(ang)) / Math.max(1e-3, Math.sin(ang)), -99, 99);
    if (k <= 0) (u.tableB.value as Color).copy(a.table);
    (u.fillColor.value as Color).copy(a.fill).lerp(b.fill, t); (u.bounceColor.value as Color).copy(a.bounce).lerp(b.bounce, t);

    const va = views[i][tall ? 'tall' : 'wide'], vb = views[Math.min(7, i + 1)][tall ? 'tall' : 'wide'], oa = S.at === i ? open * shutBy : 0, ob = S.at === i + 1 ? open * shutBy : 0;
    for (const n of KEYS) { const x = va.shut[n] + (va.open[n] - va.shut[n]) * (i === 6 || i === 0 ? 1 : oa), y = vb.shut[n] + (vb.open[n] - vb.shut[n]) * ob; cam[n] = x + (y - x) * t; }
    // Between the two layouts: squarer windows need the camera a little further back.
    const asp = w / h, fit = tall ? Math.max(1, 0.50 / asp) * (asp > 0.62 ? 0.62 / asp + 0.3 * smooth(pos * 1.5) : 1) : Math.max(1, 1.5 / asp);
    const az = cam.az * RAD, el = cam.el * RAD, swing = tall && (S.at === 1 || S.at === 2) ? Math.sin(Math.PI * open) * shutBy : 0, d = cam.dist * fit * (1 + 0.1 * swing);
    aim.set(cam.x, cam.y + (i === 6 ? Y0 * (1 - t) : Y0), cam.z);
    stage.camera.position.set(aim.x + d * Math.cos(el) * Math.sin(az), aim.y + d * Math.sin(el), aim.z + d * Math.cos(el) * Math.cos(az)); stage.camera.lookAt(aim); stage.camera.updateMatrixWorld();
    if (tall && asp > 0.62 && i < 6) cam.sy += 0.1 - 0.15 * smooth(pos * 1.5); cam.sy -= 0.11 * swing; /* on phones, light words over a pale page: keep the page below them as it swings over */ cam.sy += S.over * 2; stage.shift.set(cam.sx, cam.sy);
    // Where the words are on the right there is no text for shadows to avoid on the left.
    const rt = (n: number) => (SPREADS[n - 1]?.words === 'right' ? 1 : 0), lift = (rt(i) + (rt(i + 1) - rt(i)) * t) * 2; if (!tall) { u.calm.value.z = 0.2 + lift; u.calm.value.w = 0.36 + lift; }

    const lz = (a.az + (b.az - a.az) * t + S.lampX * 74) * RAD, le = clamp(a.el + (b.el - a.el) * t - S.lampY * 22, 17, 62) * RAD;
    stage.lampTarget.set(0, Y0 * 0.8, 0); stage.lamp.set(5 * Math.cos(le) * Math.sin(lz), 5 * Math.sin(le), 5 * Math.cos(le) * Math.cos(lz));
    // Demolished overnight: for the Hall of Nations the lamp goes down, and comes back on a shut page.
    const night = S.at === 4 ? smooth(S.strip) : 0;
    (u.lampColor.value as Color).copy(warm).multiplyScalar((0.66 / Math.max(0.42, Math.sin(le))) * (1 - 0.95 * night));
    if (night) { (u.fillColor.value as Color).multiplyScalar(1 - 0.72 * night); (u.bounceColor.value as Color).multiplyScalar(1 - 0.9 * night); }
    o.night(night > 0.4);

    for (const m of pm.slice(0, 2)) (m as unknown as { uniforms: Record<string, { value: number }> }).uniforms.pressed.value = 0.25 + 0.75 * smooth(S.pressed);
    if (sheet) {
      const on = smooth((pos - 6.3) / 0.6); sheet.mesh.visible = on > 0;
      if (on > 0) { const dd = stage.boneData; sheet.panels.forEach((p, n) => p.rig(0, dd, (sheetBones + n) * 16)); sheet.mesh.matrixWorld.copy(M.makeRotationY((1 - on) * 0.5)).setPosition((1 - on) * 3.4, 0.004 + Math.sin(on * Math.PI) * 0.06, 0.32 - 0.12 * S.fold); }
    }
    stage.camera.updateProjectionMatrix(); stage.camera.projectionMatrix.elements[8] -= cam.sx; stage.camera.projectionMatrix.elements[9] -= cam.sy; stage.camera.projectionMatrixInverse.copy(stage.camera.projectionMatrix).invert();
    inkHeader(i, k);
    // Real links over the paper tabs.
    if (!tall) {
      o.tabs.forEach((el2, n) => { if (n > 5) { el2.style.visibility = 'hidden'; return; } const back = n + 1 < S.pos - 0.5, turning = Math.abs(S.pos - S.at) > 0.02; p3.set(PAGE_W + 0.035 + book.tabOut(n + 1), 0, tabZ(n + 1)).applyMatrix4(book.cards[n].m); stage.toScreen(p3, p2); const inside = p2.x > 10 && p2.x < w - 6 && p2.y > 60 && p2.y < h - 6; el2.style.visibility = inside && gone < 0.5 && !(back && turning) ? 'visible' : 'hidden'; el2.classList.toggle('turned', back); el2.style.transform = `translate(${p2.x.toFixed(1)}px,${p2.y.toFixed(1)}px)`; }); }
    else o.tabs.forEach((e) => { e.style.visibility = ''; e.classList.remove('turned'); });
  }
  function size() {
    w = innerWidth; h = canvas.clientHeight || innerHeight; tall = w / h < 1 || w <= 760;
    // The words' own patch of table, as fractions of the frame, measured from the bottom left.
    const col = document.querySelector<HTMLElement>('.note')!.offsetWidth / w;
    tall ? u.calm.value.set(2, 3, 0.58, 0.68) : u.calm.value.set(col * 0.98, col * 1.3, 0.2, 0.36);
    stage.resize(w, h); old.fill(NaN); place();
  }
  addEventListener('resize', size); size();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  prepare(S.at);

  let wasPos = -1, wasP = -1, wasStrip = -1;
  function draw(dt: number) {
    prepare(S.at);
    const vals = [S.pos, S.p, S.bounce, S.intro, S.lampX, S.lampY, S.fold, S.pressed, w, h, S.at, S.over, S.strip]; let same = true;
    vals.forEach((v, n) => { key[n] = v; if (old[n] !== v) { same = false; old[n] = v; } });
    // A shadow cast by something moving should not outstay it; one that only follows the lamp can take its time.
    if (S.pos !== wasPos || S.p !== wasP || S.strip !== wasStrip || S.bounce) stage.memory = 0.66; else stage.memory = 0.87;
    wasPos = S.pos; wasP = S.p; wasStrip = S.strip;
    if (!same) pose();
    stage.render(dt);
    return !stage.idle;
  }
  return {
    draw,
    word: (s: string) => { drawWord(s); stage.touch(); },
    paper: (p: Paper) => { paper = p; if (sheet) { makeSheet(p); old.fill(NaN); } },
    /** ?spread=0..7 &open=0..1 &fold=0..1 &freeze : one finished still, no loop. */
    hold(q: URLSearchParams) {
      if (!q.has('freeze') && !q.has('spread')) return false;
      const n = Number(q.get('spread') ?? 0); S.pos = n; S.at = Math.round(n); S.p = Number(q.get('open') ?? (n === 6 ? 1 : 0)); S.intro = 1; S.fold = Number(q.get('fold') ?? 1); S.strip = Number(q.get('strip') ?? 0); S.pressed = 1; S.lampX = Number(q.get('lx') ?? 0); S.lampY = Number(q.get('ly') ?? 0);
      if (q.has('n')) stage.q.still = Number(q.get('n')); if (q.has('dpr')) { stage.q.dpr = Number(q.get('dpr')); }
      if (q.has('word')) drawWord(q.get('word')!);
      const v = views[S.at]; for (const s of ['wide', 'tall'] as const) for (const g of ['shut', 'open'] as const) { v[s][g] = { ...v[s][g] }; for (const kk of KEYS) if (q.has(kk)) v[s][g][kk] = Number(q.get(kk)); }
      for (let k = 1; k <= 6; k++) if (Math.abs(k - n) <= 1) book.prepare(k); if (n > 6) makeSheet(paper);
      const go = () => { size(); pose(); stage.still(); };
      o.theme(S.at);
      const st = document.documentElement.style; document.querySelectorAll<HTMLElement>('.note').forEach((e, k) => { if (k === S.at && Math.abs(n - k) < 0.05) { e.classList.add('on'); } }); void st;
      wakeUp = go; if (S.at < 6 && S.at > 0) document.querySelectorAll<HTMLElement>('.leaf')[S.at].dataset.says = S.p > 0.88 ? 'was' : S.p > 0.2 ? 'wait' : '';
      const leaf = document.querySelectorAll<HTMLElement>('.leaf')[S.at]; scrollTo(0, leaf.offsetTop); go();
      if (q.has('bare')) document.querySelectorAll<HTMLElement>('main,header,.tabs').forEach((e) => (e.style.display = 'none'));
      (window as unknown as Record<string, unknown>).__stage = stage;
      // For bake-stills: where the open spread's corners land, from far left, clockwise.
      (window as unknown as Record<string, unknown>).__corners = () => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, z]) => { const r = stage.toScreen(new Vector3(x * PAGE_W, Y0, (z * PAGE_H) / 2), new Vector2()); return [Math.round(r.x), Math.round(r.y)]; });
      setTimeout(() => { go(); (window as unknown as { __ready: boolean }).__ready = true; }, 350);
      return true;
    },
  };
}
