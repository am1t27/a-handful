// Live-reload dev servers: gallery on 5170, sites on 5171 upwards. Pass slugs to start only some: npm run dev -- averse
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const only = process.argv.slice(2);
const all = ['gallery', ...readdirSync(path.join(root, 'sites')).filter((s) => existsSync(path.join(root, 'sites', s, 'index.html'))).map((s) => 'sites/' + s)];
all.forEach((dir, i) => {
  const name = path.basename(dir);
  if (only.length && !only.includes(name)) return;
  spawn('npx', ['vite', '--port', String(5170 + i), '--strictPort', '--clearScreen', 'false'], { cwd: path.join(root, dir), stdio: ['ignore', 'ignore', 'inherit'] });
  console.log(`${name.padEnd(16)} http://localhost:${5170 + i}/`);
});
