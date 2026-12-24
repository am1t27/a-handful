// Builds the gallery and every site, then assembles dist/: gallery at the root, one folder per site.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const only = process.argv.slice(2);
const sites = readdirSync(path.join(root, 'sites')).filter((s) => existsSync(path.join(root, 'sites', s, 'index.html')));
const size = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).reduce((n, e) => n + statSync(path.join(e.parentPath, e.name)).size, 0);
for (const dir of ['gallery', ...sites.map((s) => 'sites/' + s)]) {
  if (only.length && !only.includes(path.basename(dir))) continue;
  process.stdout.write(`building ${dir} ... `);
  try { execSync('npm run build', { cwd: path.join(root, dir), stdio: 'pipe' }); console.log('ok'); }
  catch (e) { console.log('failed\n' + String(e.stdout).slice(-3000) + String(e.stderr).slice(-2000)); process.exitCode = 1; }
}
if (process.exitCode) process.exit(1);
const out = path.join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
cpSync(path.join(root, 'gallery/dist'), out, { recursive: true });
for (const s of sites) cpSync(path.join(root, 'sites', s, 'dist'), path.join(out, s), { recursive: true });
for (const s of ['.', ...sites]) console.log(`dist/${s === '.' ? '' : s + '/'}  ${(size(path.join(out, s)) / 1e6).toFixed(1)} MB${s === '.' ? ' in total' : ''}`);
