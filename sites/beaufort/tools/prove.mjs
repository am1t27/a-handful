// Script for tools/shot.mjs: behaviour checks. PART=heal|keys|deny|breath|calmer|touch|contrast|pad|clear|promise|press|first|flash|fps
const pos = (page, n, t) => page.evaluate(([n, t]) => {
  const s = [...document.querySelectorAll('.plate')], H = document.querySelector('#sheet').offsetHeight, y0 = s[n].offsetTop, T = n === 0 ? 0 : H * (n === 13 ? 1.1 : 0.6), U = H * (n === 13 ? 1.9 : 1.55);
  return Math.round(t != null ? y0 + T * t : n === 0 ? 0 : n === 13 ? y0 + T + H * 0.25 : y0 + (U + T) / 2);
}, [n, t]);
const to = async (page, y) => { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.evaluate(() => new Promise((r) => { let n = 0; const k = () => (++n > 4 ? r() : requestAnimationFrame(k)); requestAnimationFrame(k); })); };
const hash = (page) => page.evaluate(() => { const c = document.querySelector('#sheet'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 7; for (let i = 0; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i] * 65536 + d[i + 1] * 256 + d[i + 2]) | 0; return h; });
const ok = (name, v) => console.log(`  ${v ? 'pass' : 'FAIL'}  ${name}`);

export default async (page, shot, { ctx, w, h }) => {
  const part = process.env.PART || 'heal';
  if (part === 'heal') { // run with ?freeze=3
    for (let i = 0; i < 6; i++) await hash(page); // Chrome moves a canvas to the CPU after a few readbacks: get that over with
    await page.waitForTimeout(200); await to(page, 900); await to(page, 0);
    const before = [];
    for (let n = 0; n < 13; n++) { await to(page, await pos(page, n)); before.push(await hash(page)); }
    const end = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, end / 10); await page.waitForTimeout(16); }
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, -end / 10); await page.waitForTimeout(16); }
    await page.mouse.move(w / 2, h / 2); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up(); await page.waitForTimeout(4200);
    for (let n = 12; n >= 0; n--) { await to(page, await pos(page, n)); ok(`force ${n} heals exactly after a storm, a gust and a reverse scroll`, (await hash(page)) === before[n]); }
  }
  if (part === 'keys') {
    await to(page, await pos(page, 5));
    await page.keyboard.down('Space'); await page.waitForTimeout(500); const y = await page.evaluate(() => scrollY);
    await shot('space'); await page.keyboard.up('Space');
    ok('space blows and does not scroll', Math.abs(y - await pos(page, 5)) < 2);
    await page.focus('.rail [data-go="8"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(2200);
    ok('a barb goes to its force', await page.evaluate(() => document.querySelector('.plate.now').id === 'force-8'));
    await page.focus('[data-take="3"]'); await page.waitForTimeout(200);
    ok('focus brings its plate into view', await page.evaluate(() => document.querySelector('.plate.now').id === 'force-3'));
    await page.keyboard.press('Enter'); await page.waitForTimeout(150); ok('plate opens by keyboard', await page.evaluate(() => document.querySelector('#print').open));
    await page.keyboard.press('Escape');
    const b = await (await page.$('.rail li:nth-child(5)')).boundingBox(), d = await (await page.$('.rail li:nth-child(11)')).boundingBox();
    await page.mouse.move(b.x + 20, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(d.x + 20, d.y + d.height / 2, { steps: 8 }); await page.waitForTimeout(2300); await shot('drag'); await page.mouse.up();
    ok('dragging the rail clicks to force 10', await page.evaluate(() => document.querySelector('.plate.now').id === 'force-10'));
    await page.click('#sound'); ok('sound toggles', await page.evaluate(() => document.querySelector('#sound').getAttribute('aria-pressed') === 'true'));
    const [x] = await page.evaluate(() => [location.hash]); ok('address keeps the force: ' + x, x === '#force-10' || x === '#force-8');
  }
  if (part === 'breath') {
    await page.evaluate(() => {
      const c = new AudioContext(), b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let p = 0;
      for (let i = 0; i < d.length; i++) { p = 0.94 * p + (Math.random() * 2 - 1) * 0.14; d[i] = p; }
      const s = c.createBufferSource(), g = c.createGain(), o = c.createMediaStreamDestination(), v = c.createOscillator(), vg = c.createGain();
      s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(o); s.start(); v.frequency.value = 180; vg.gain.value = 0; v.connect(vg).connect(o); v.start();
      window.__breath = (x) => { g.gain.value = x; }; window.__voice = (x) => { vg.gain.value = x; };
      navigator.mediaDevices.getUserMedia = () => Promise.resolve(o.stream);
    });
    await to(page, await pos(page, 5));
    const read = () => page.evaluate(() => +getComputedStyle(document.querySelector('.rail li:nth-child(6) svg')).getPropertyValue('--s'));
    await page.click('#mic'); await page.waitForTimeout(700); const rest = await read();
    await page.evaluate(() => window.__voice(0.12)); await page.waitForTimeout(700); const voice = await read(); await page.evaluate(() => window.__voice(0)); await page.waitForTimeout(1200);
    await page.evaluate(() => window.__breath(1)); await page.waitForTimeout(900); const blow = await read(); await shot('breath');
    await page.evaluate(() => window.__breath(0)); await page.waitForTimeout(2500); const after = await read();
    console.log(`  barb at rest ${rest}, voice ${voice}, breath ${blow}, after ${after}`);
    ok('breath gusts, silence settles', blow > rest + 0.02 && Math.abs(after - rest) < 0.003); ok('a voice moves it less than breath', voice - rest < (blow - rest) * 0.7);
  }
  if (part === 'raf') console.log('  bare page: ' + await page.evaluate(() => new Promise((r) => { let n = 0; const s = performance.now(); const k = (x) => { n++; x - s < 1500 ? requestAnimationFrame(k) : r((n / 1.5).toFixed(0)); }; requestAnimationFrame(k); })) + ' fps');
  if (part === 'cost') { // main-thread time to draw one frame, and time until the GPU has finished it
    for (const n of (process.env.STOPS || '0,1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number)) {
      await to(page, await pos(page, n));
      const t = await page.evaluate(() => new Promise((r) => { const o = new PerformanceObserver(() => {}); void o; const v = []; const raf = window.requestAnimationFrame; let i = 0; const k = () => { const a = performance.now(); const m = new MessageChannel(); m.port1.onmessage = () => { v.push(performance.now() - a); ++i < 40 ? raf(k) : r(v.sort((a, b) => a - b)); }; m.port2.postMessage(0); }; raf(k); }));
      console.log(`  force ${n}: frame work median ${t[20].toFixed(1)} ms, worst of 40 ${t[39].toFixed(1)} ms`);
    }
  }
  if (part === 'flash') { // scroll hard for a few seconds and look for any empty frame
    const bad = await page.evaluate(async () => {
      const c = document.querySelector('#sheet'), t = document.createElement('canvas'); t.width = t.height = 8; const x = t.getContext('2d', { willReadFrequently: true });
      let black = 0, n = 0; const end = document.querySelector('#colophon').offsetTop, s = performance.now();
      await new Promise((r) => { const k = (now) => { const u = (now - s) / 6000; if (u > 1) return r(); scrollTo({ top: end * Math.abs(Math.sin(u * 9)), behavior: 'instant' }); x.drawImage(c, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let z = 0; for (let i = 0; i < d.length; i += 4) z += d[i] + d[i + 1] + d[i + 2]; n++; if (!z) black++; requestAnimationFrame(k); }; requestAnimationFrame(k); });
      return [black, n];
    });
    ok(`no empty frame in ${bad[1]} frames of violent scrolling (${bad[0]} empty)`, bad[0] === 0);
  }
  if (part === 'calmer') { // run with --reduced
    for (let i = 0; i < 6; i++) { await to(page, await pos(page, i)); await hash(page); }
    for (const n of [0, 3, 9]) { await to(page, await pos(page, n)); await page.waitForTimeout(100); const a = await hash(page); await page.evaluate(() => document.querySelector('#gust').click()); await page.waitForTimeout(400); const m = await hash(page); await page.waitForTimeout(1100); ok(`force ${n}: a gust leans the still, then it returns`, m !== a && (await hash(page)) === a); }
    await page.evaluate(() => scrollTo(0, 5000)); await page.focus('.skip'); await page.keyboard.press('Enter'); await page.waitForTimeout(150); await page.keyboard.press('Tab');
    ok('skip link lands in the first plate', await page.evaluate(() => !!document.activeElement.closest('#force-0') && scrollY === 0));
  }
  if (part === 'touch') { // run with --touch
    const cdp = await ctx.newCDPSession(page), y = () => page.evaluate(() => scrollY), s = () => page.evaluate(() => +getComputedStyle(document.querySelector('.plate.now') && document.querySelector('.rail a[aria-current] svg')).getPropertyValue('--s'));
    const ev = (type, x, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] });
    const swipe = async (x) => { await ev('touchStart', x, h * 0.75); let top = 0; for (let i = 1; i <= 12; i++) { await ev('touchMove', x, h * (0.75 - i * 0.035)); await page.waitForTimeout(16); top = Math.max(top, await s()); } await ev('touchEnd'); await page.waitForTimeout(700); return top; };
    await to(page, await pos(page, 9)); const r0 = await s(), y0 = await y(), top = await swipe(w * 0.4); ok(`a swipe on the drawing scrolls (${Math.round(await y() - y0)}px) and does not blow`, await y() - y0 > 150 && top <= r0 + 0.004);
    await to(page, await pos(page, 9)); await page.waitForTimeout(300); await ev('touchStart', w * 0.4, h * 0.7); await page.waitForTimeout(700); const up = await s(); await shot('touch-hold'); await ev('touchEnd'); await page.waitForTimeout(2600); console.log(`  after letting go ${await s()}, scrolled ${await y() - y0}`); ok(`a held thumb blows (${r0} to ${up}) and lets go`, up > r0 + 0.02 && Math.abs(await s() - r0) < 0.003);
    await page.evaluate(() => document.querySelector('#colophon').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(200); const c0 = await y(); await swipe(w - 14); const d = await y() - c0; ok(`a swipe on the rail over the colophon scrolls (${Math.round(d)}px)`, d > 100);
await to(page, await pos(page, 4)); const y4 = await y(); await swipe(w - 14); ok(`a swipe on the folded rail scrolls (${Math.round(await y() - y4)}px)`, await y() - y4 > 150);
    await to(page, await pos(page, 4)); await page.touchscreen.tap(w - 14, h * 0.4); await page.waitForTimeout(250); await shot('rail-open'); ok('a tap opens the rail and goes nowhere', await page.evaluate(() => document.querySelector('.rail').classList.contains('open')) && await y() === await pos(page, 4));
    const li = await (await page.$('.rail li:nth-child(9)')).boundingBox(); await page.touchscreen.tap(w - 14, li.y + li.height / 2); await page.waitForTimeout(3000); ok('a second tap goes to its force: ' + await page.evaluate(() => document.querySelector('.plate.now').id), await page.evaluate(() => document.querySelector('.plate.now').id === 'force-8' && !document.querySelector('.rail').classList.contains('open')));
    await page.touchscreen.tap(w - 14, h * 0.4); await page.waitForTimeout(200); await ev('touchStart', w - 14, h * 0.45); for (let i = 1; i < 8; i++) { await ev('touchMove', w - 14, h * (0.45 - i * 0.03)); await page.waitForTimeout(30); } await page.waitForTimeout(2300); await ev('touchEnd'); ok('an open rail can be dragged: ' + await page.evaluate(() => document.querySelector('.plate.now').id), await page.evaluate(() => document.querySelector('.plate.now').id !== 'force-8'));
    await page.touchscreen.tap(...await page.evaluate(() => { const b = document.querySelector('#gust').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })); await page.waitForTimeout(400); ok('Gust does not stay filled after a tap', await page.evaluate(() => getComputedStyle(document.querySelector('#gust')).backgroundColor === 'rgba(0, 0, 0, 0)'));
  }
  if (part === 'pad') { // every filled or outlined box keeps 8px round its text
    const look = () => page.evaluate(() => {
      const bad = new Set(); let n = 0;
      for (const e of document.querySelectorAll('body *')) {
        const g = getComputedStyle(e), r = e.getBoundingClientRect();
        if (!r.width || !e.innerText?.trim() || e.closest('.skip')) continue;
        const own = g.backgroundColor, par = e.parentElement && getComputedStyle(e.parentElement).backgroundColor;
        const boxed = (own !== 'rgba(0, 0, 0, 0)' && own !== par) || g.boxShadow !== 'none' || parseFloat(g.borderTopWidth) > 0;
        if (!boxed) continue; n++;
        const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t;
        while ((t = w.nextNode())) { if (!t.data.trim() || t.parentElement.closest('thead,.vh') && innerWidth <= 1060 || (t.parentElement.closest('#ask') && e.id !== 'ask')) continue; // for screen readers only, or pinned elsewhere
          const a = document.createRange(); a.selectNodeContents(t); for (const q of a.getClientRects()) { const m = Math.min(q.left - r.left, r.right - q.right, q.top - r.top + 2, r.bottom - q.bottom + 2); if (q.width && m < 7.5 && getComputedStyle(t.parentElement).visibility !== 'hidden') bad.add((e.className || e.id || e.tagName) + ' "' + t.data.trim().slice(0, 24) + '" ' + m.toFixed(1)); } }
      }
      return [n, [...bad]];
    });
    const say = async (name) => { const [n, b] = await look(); ok(`${name}: ${n} boxes, ${b.length} cramped ${b.slice(0, 6).join(' | ')}`, !b.length); };
    await say('page'); await page.click('#ask'); await say('window list'); await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector('[data-take="0"]').click()); await say('press'); await page.keyboard.press('Escape');
    await page.evaluate(() => document.querySelector('#colophon').scrollIntoView({ behavior: 'instant' })); await page.waitForTimeout(150); await say('colophon');
  }
  if (part === 'clear') { // is there ever ink from the drawing behind the words of a caption?
    const stray = () => page.evaluate(() => {
      const c = document.querySelector('#sheet'), k = c.width / c.offsetWidth, s = document.querySelector('.plate.now'), n = Number(s.dataset.n), x = (window.__s ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true }));
      const g = getComputedStyle(s), rgb = (v) => [1, 3, 5].map((i) => parseInt(g.getPropertyValue(v).trim().slice(i, i + 2), 16)), F = rgb('--field'), I = rgb('--ink');
      let worst = 0, where = '';
      for (const e of s.querySelectorAll('.cap h2,.cap p,.cap button,.hero p,.hero button')) {
        const a = document.createRange(); a.selectNodeContents(e); const r = a.getBoundingClientRect(); if (r.width < 4 || r.right > innerWidth || r.bottom > innerHeight) continue;
        x.canvas.width = Math.ceil(r.width); x.canvas.height = Math.ceil(r.height); x.drawImage(c, r.left * k, r.top * k, r.width * k, r.height * k, 0, 0, x.canvas.width, x.canvas.height);
        const d = x.getImageData(0, 0, x.canvas.width, x.canvas.height).data; let m = 0;
        for (let i = 0; i < d.length; i += 4) { const f = Math.abs(d[i] - F[0]) + Math.abs(d[i + 1] - F[1]) + Math.abs(d[i + 2] - F[2]), j = Math.abs(d[i] - I[0]) + Math.abs(d[i + 1] - I[1]) + Math.abs(d[i + 2] - I[2]); if (j < f) m++; }
        const v = m / (d.length / 4) * 100; if (v > worst) { worst = v; where = e.textContent.trim().slice(0, 26); }
      }
      return [n, worst, where];
    });
    for (const n of (process.env.ONLY || '0,1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number)) {
      const out = {};
      for (const [name, t] of [['arriving', 0.97], ['resting', undefined]]) { await to(page, await pos(page, n, n ? t : undefined)); let w = [0, 0, '']; for (let i = 0; i < 4; i++) { const v = await stray(); if (v[1] > w[1]) w = v; await page.waitForTimeout(130); } out[name] = w; }
      await page.keyboard.down('Space'); let w = [0, 0, '']; for (let i = 0; i < 6; i++) { await page.waitForTimeout(110); const v = await stray(); if (v[1] > w[1]) w = v; } await page.keyboard.up('Space'); out.gust = w; await page.waitForTimeout(500);
      ok(`force ${n}: ` + Object.entries(out).map(([k, v]) => `${k} ${v[1].toFixed(1)}%${v[1] > 0.5 ? ' on "' + v[2] + '"' : ''}`).join(', '), Object.values(out).every((v) => v[1] <= 0.5));
    }
  }
  if (part === 'promise') { // everything the page says you can do, done the awkward way
    const lev = () => page.evaluate(() => +getComputedStyle(document.querySelector('.rail a[aria-current] svg')).getPropertyValue('--s')), y = () => page.evaluate(() => scrollY);
    const quietly = async () => { await page.waitForTimeout(2300); return lev(); };
    await page.waitForTimeout(3200); const r = await lev();
    await page.evaluate(() => { window.__asked = 0; navigator.mediaDevices.getUserMedia = () => { window.__asked++; return Promise.reject(new DOMException('no', 'NotAllowedError')); }; });
    await page.click('#mic2'); await page.waitForTimeout(150); await page.keyboard.down('Space'); await page.waitForTimeout(700); const a = await lev(); await shot('refused-space'); await page.keyboard.up('Space');
    ok(`after a refusal Space blows (${r} to ${a}) and does not ask again`, a > r + 0.02 && await page.evaluate(() => window.__asked) === 1);
    await quietly(); await page.focus('.skip'); await page.keyboard.press('Enter'); await page.waitForTimeout(150); await page.keyboard.down('Space'); await page.waitForTimeout(700); const b = await lev(), yb = await y(); await page.keyboard.up('Space');
    ok(`after the skip link Space blows and does not scroll (${yb}px)`, b > r + 0.02 && yb === 0);
    await quietly(); const box = await (await page.$('.hero .how')).boundingBox(); await page.mouse.move(box.x + 60, box.y + 20); await page.mouse.down(); await page.waitForTimeout(800); const d = await lev(); await page.mouse.up(); ok('a still press on the words blows', d > r + 0.02);
    await quietly(); await page.mouse.move(box.x + 4, box.y + 10); await page.mouse.down(); await page.mouse.move(box.x + 160, box.y + 34, { steps: 6 }); await page.waitForTimeout(500); const e = await lev(); await page.mouse.up(); ok('a drag on the words selects: "' + (await page.evaluate(() => getSelection().toString())).slice(0, 24) + '"', e <= r + 0.004 && await page.evaluate(() => getSelection().toString().length > 5));
    await page.evaluate(() => getSelection().removeAllRanges()); await quietly();
    const last = async (n) => { for (let i = 0; i < n; i++) { await page.evaluate(() => document.querySelector('#gust').click()); await page.waitForTimeout(80); } const t0 = Date.now(); while (await lev() < r + 0.03 && Date.now() - t0 < 900) await page.waitForTimeout(20); while (await lev() > r + 0.03) await page.waitForTimeout(25); return Date.now() - t0; };
    const one = await last(1); await quietly(); const six = await last(6); ok(`six Gust clicks last longer than one (${one} ms, ${six} ms)`, six > one * 2.5);
    await quietly(); await page.focus('.rail a[tabindex="0"]'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.waitForTimeout(1700); ok('the rail is one stop with arrow keys: ' + await page.evaluate(() => document.querySelector('.plate.now').id), await page.evaluate(() => document.querySelector('.plate.now').id === 'force-2' && document.querySelectorAll('.rail a[tabindex="0"]').length === 1)); await shot('railfocus');
  }
  if (part === 'press') { // the plate follows every breath, however soon it comes after the last
    const look = () => page.evaluate(() => { const d = document.querySelector('#proof').getContext('2d').getImageData(0, 0, 800, 1200).data; let h = 7; for (let i = 0; i < d.length; i += 64) h = (Math.imul(h, 31) + d[i]) | 0; return h; });
    const blow = async () => { await page.evaluate(() => document.querySelector('#puff').dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))); await page.waitForTimeout(600); await page.evaluate(() => document.querySelector('#puff').dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))); await page.waitForTimeout(500); return look(); };
    for (const n of [9, 10]) { await page.evaluate((n) => document.querySelector(`[data-take="${n}"]`).click(), n); await page.waitForTimeout(150); const a = await blow(), held = await look(), b = await blow(); ok(`force ${n}: caught and held, then a second breath makes a new plate`, a === held && a !== b && /Caught/.test(await page.evaluate(() => document.querySelector('#ptext').textContent))); await page.keyboard.press('Escape'); }
  }
  if (part === 'first') { // 75 pixels of scroll must already show
    const shotOf = () => page.evaluate(() => { const c = document.querySelector('#sheet'); return [...c.getContext('2d').getImageData(0, 0, c.width, c.height).data.filter((_, i) => i % 4 === 0)]; });
    await page.waitForTimeout(3500); await to(page, 0); const a = await shotOf();
    for (const y of [75, 150, 300]) { await to(page, y); const b = await shotOf(); let d = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 60) d++; const ink = a.filter((v) => v < 120).length; ok(`${y}px of scroll moves ${(d / ink * 100).toFixed(0)}% as much ink as the plate holds`, d / ink > 0.3); }
  }
  if (part === 'rail') { // no word of the drawing ends under the barbs: measure ink in the strip they stand in
    for (const n of (process.env.ONLY || '0,1,3,6,7,8,11').split(',').map(Number)) { await to(page, await pos(page, n)); await shot('rail' + n); }
  }
  if (part === 'deny') {
    await page.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
    await page.click('#mic2'); await page.waitForTimeout(200); await shot('deny');
    ok('refusal is explained', await page.evaluate(() => /press and hold/i.test(document.querySelector('#say').textContent)));
  }
  if (part === 'contrast') {
    const r = await page.evaluate(() => {
      const L = (c) => { const v = (c.startsWith('#') ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).map(Number)).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      return [...document.querySelectorAll('.plate,.colophon')].map((s) => { const g = getComputedStyle(s), a = L(g.getPropertyValue('--field').trim()), b = L(g.getPropertyValue('--ink').trim()); return [s.id, +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)]; });
    });
    for (const [id, v] of r) ok(`${id} ink on field ${v}:1`, v >= 4.5);
  }
  if (part === 'fps') {
    for (const s of (process.env.STOPS || '0,1,2,3,4,5,6').split(',')) {
      const [n, t] = s.split('t').map(Number); await to(page, await pos(page, n, Number.isNaN(t) ? undefined : t)); await page.waitForTimeout(250);
      const f = await page.evaluate(() => new Promise((r) => { const v = []; let l = performance.now(); const s = l; const k = (x) => { v.push(x - l); l = x; x - s < 1500 ? requestAnimationFrame(k) : r([1000 / (v.reduce((a, b) => a + b) / v.length), v.sort((a, b) => a - b)[Math.floor(v.length * 0.95)], document.querySelector('#sheet').width]); }; requestAnimationFrame(k); }));
      console.log(`  ${s}: ${f[0].toFixed(0)} fps, p95 ${f[1].toFixed(1)} ms, canvas ${f[2]}px wide`);
    }
  }
  void ctx;
};
