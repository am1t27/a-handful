import { defineConfig, type Plugin } from 'vite';
import { FORCES, barb, wght, wdth } from './src/data.ts';
import { INKS } from './src/inks.ts';

// The whole book is written into the HTML at build time, so the words are there before any script.
const plates = () => FORCES.map((f) => `
      <section class="plate p${f.n}" id="force-${f.n}"${f.n ? '' : ' tabindex="-1"'} data-n="${f.n}" aria-labelledby="h${f.n}" style="--field:${INKS[f.n][0]};--ink:${INKS[f.n][1]};--wg:${Math.max(200, wght(f.n))};--wd:${wdth(f.n)}%"><div class="stage">${f.n ? cap(f) : '<!--hero-->'}</div>
      </section>`).join('');
const cap = (f: (typeof FORCES)[number]) => `
        <div class="cap">
          <div class="cap-a"><h2 id="h${f.n}">Force ${f.n}<br>${f.name}</h2>
          <p class="speed">${[f.kn, f.kmh, f.ms].map((v) => v.replace(/ /g, '&nbsp;')).join(', ')}</p></div>
          <div class="cap-b"><p class="land">${f.land}</p>
          <p class="sea">At sea: ${f.sea[0].toLowerCase() + f.sea.slice(1)}</p>
          <button class="take" type="button" data-take="${f.n}">Take this plate</button></div>
        </div>`;
const rail = () => FORCES.map((f) => `<li><a href="#force-${f.n}" data-go="${f.n}"><svg viewBox="0 0 46 32" aria-hidden="true">${barb(f.barb)}</svg><span>Force ${f.n}, ${f.name.toLowerCase()}</span></a></li>`).join('')
  + '<li><a href="#eye" data-go="13"><svg viewBox="0 0 46 32" aria-hidden="true"><circle cx="38" cy="16" r="6.5"/></svg><span>The eye</span></a></li>';
const bare = (v: string) => { const t = v.replace(/ (knots?|km\/h|m\/s)/, ''); return t[0].toUpperCase() + t.slice(1); };
const table = () => FORCES.map((f) => `
          <tr role="row" style="--field:${INKS[f.n][0]};--ink:${INKS[f.n][1]};--wg:${Math.max(270, wght(f.n))};--wd:${wdth(f.n)}%"><th scope="row" role="rowheader"><a href="#force-${f.n}" data-go="${f.n}"><b>${f.n}</b> ${f.name}</a></th><td role="cell" data-u="${f.n ? 'knots' : 'knot'}">${bare(f.kn)}</td><td role="cell" data-u="km/h">${bare(f.kmh)}</td><td role="cell" data-u="m/s">${bare(f.ms)}</td><td role="cell" data-u="waves">${f.waves}</td><td role="cell">${f.sail}</td></tr>`).join('');
const see = () => FORCES.map((f) => `<li><button type="button" data-see="${f.n}" style="--wg:${Math.max(200, wght(f.n))};--wd:${wdth(f.n)}%">${f.see}</button></li>`).join('');

const book: Plugin = {
  name: 'book',
  transformIndexHtml: {
    order: 'pre',
    handler: (h) => {
      if (!h.includes('<!--plates-->')) return h; // the spike page has no book in it
      const hero = /<template id="hero">([\s\S]*?)<\/template>/.exec(h)![1];
      return h.replace(/<template id="hero">[\s\S]*?<\/template>/, '').replace('<!--plates-->', plates().replace('<!--hero-->', hero)).replace('<!--rail-->', rail()).replace('<!--table-->', table()).replace('<!--see-->', see());
    },
  },
};
export default defineConfig({ base: './', plugins: [book], build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
