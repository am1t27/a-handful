// One GPU-heavy process at a time (headless Chrome or Blender). 8 GB machines need this.
// Library: await acquire('label'); release();   CLI: node tools/lock.mjs <command> [...args]
import { mkdirSync, renameSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, '.gpu.lock');
const info = path.join(dir, 'owner.json');
let held = false;

// Renaming is atomic, so when several waiters find the same dead owner only one of them clears it.
function clearStale() {
  const gone = `${dir}.${process.pid}.${Date.now()}`;
  try { renameSync(dir, gone); rmSync(gone, { recursive: true, force: true }); } catch {}
}
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

export async function acquire(label = 'job') {
  for (let waited = 0; ; waited += 400) {
    try {
      mkdirSync(dir);
      writeFileSync(info, JSON.stringify({ pid: process.pid, label, at: Date.now() }));
      held = true;
      return;
    } catch {
      let owner = null;
      try { owner = JSON.parse(readFileSync(info, 'utf8')); } catch {}
      if (owner && !alive(owner.pid)) clearStale();
      else if (!owner && waited > 3000 && existsSync(dir)) clearStale();
      if (waited > 0 && waited % 20000 === 0) console.error(`waiting for GPU lock (${owner?.label ?? 'unknown'})`);
      await new Promise((r) => setTimeout(r, 400));
    }
  }
}
export function release() { if (held) { rmSync(dir, { recursive: true, force: true }); held = false; } }
process.on('exit', release);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { release(); process.exit(1); });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  await acquire(path.basename(cmd));
  const child = spawn(cmd, args, { stdio: 'inherit' });
  child.on('exit', (code) => { release(); process.exit(code ?? 1); });
}
