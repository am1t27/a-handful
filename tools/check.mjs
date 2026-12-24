// House rules: punctuation, label styling, credits, and dead local links. Source and built output.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const skip = /node_modules|\.venv|\.pw|\/previews\/|\.gpu\.lock|\/\.remember|package-lock|\/\.impeccable\/|research\//;
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name)).filter((f) => !skip.test(f) && /\.(html|css|ts|js|mjs|md|json|py|svg|txt|glsl|frag|vert)$/.test(f));
const problems = [];
const add = (f, why, at = '') => problems.push(`${path.relative(root, f)}: ${why}${at ? '  ' + at.trim().slice(0, 110) : ''}`);
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  const built = /\/dist\//.test(f);
  const vendor = built && /\.js$/.test(f);
  const dash = s.indexOf('\u2014');
  if (dash >= 0) add(f, 'em dash', s.slice(Math.max(0, dash - 50), dash + 50).replace(/\s+/g, ' '));
  if (!vendor && !/\/docs\/|tools\/check/.test(f)) {
    if (/generated (with|by) (claude|ai)|co-authored-by|anthropic|claude code/i.test(s)) add(f, 'AI credit');
    if (/&mdash;/.test(s)) add(f, 'em dash entity');
  }
  if (/\.css$/.test(f) && !built) for (const m of s.matchAll(/\{[^{}]*\}/g)) {
    const spaced = /letter-spacing:\s*(\.0[3-9]|\.[1-9]|0\.0[3-9]|0\.[1-9]|[1-9]\d*px|0?\.\d+rem)/.exec(m[0]);
    if (/text-transform:\s*uppercase/.test(m[0]) && spaced) add(f, 'uppercase letterspaced label', m[0].replace(/\s+/g, ' '));
  }
  if (/\.html$/.test(f)) {
    if (/>\s*0\d\s*(\/\s*\d+\s*)?</.test(s)) add(f, 'zero-padded counter');
    if (/>\s*[A-Z][^<>]{1,24} \u00b7 [^<>]{1,24} \u00b7 /.test(s)) add(f, 'middot meta line');
    if (built) for (const m of s.matchAll(/(?:src|href|poster)="(\.{0,2}\/[^"#?]*)/g)) {
      const t = path.resolve(path.dirname(f), m[1]);
      const inDist = f.startsWith(path.join(root, 'dist'));
      if (inDist && !existsSync(t) && !existsSync(path.join(t, 'index.html'))) add(f, 'missing file', m[1]);
    }
  }
}
console.log(problems.length ? problems.join('\n') : `clean: ${files.length} files`);
process.exit(problems.length ? 1 : 0);
