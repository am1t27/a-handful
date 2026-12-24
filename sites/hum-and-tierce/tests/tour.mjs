// STOPS="loam:0.2,pour:0.6" node tools/shot.mjs <url> --script sites/hum-and-tierce/tests/tour.mjs
const ALL = 'drawing-room:0,drawing-room:1.6,loam:0.2,loam:0.5,loam:0.7,loam:1,pour:0.05,pour:0.3,pour:0.55,pour:0.75,pour:1,tuning:0.4,tower:0.6,weather:0.3,weather:0.6,weather:1,commission:1';
export default async (page, shot) => {
  await page.waitForTimeout(3200); // let the resolution governor settle
  for (const s of (process.env.STOPS || ALL).split(',')) {
    const [id, p] = s.split(':');
    await page.evaluate(([id, p]) => { const e = document.getElementById(id); scrollTo({ top: e.offsetTop + p * (e.offsetHeight - innerHeight), behavior: 'instant' }); }, [id, +p]);
    await page.waitForTimeout(+(process.env.WAIT || 900));
    await shot(`${id}-${String(p).replace('.', '_')}`);
  }
};
