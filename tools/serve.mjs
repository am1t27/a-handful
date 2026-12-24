// Static server. Default: gallery/dist at / and sites/<slug>/dist at /<slug>/. With --dist: the assembled dist/.
import http from 'node:http';
import { createReadStream, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const useDist = process.argv.includes('--dist');
const port = Number(process.env.PORT || 4170);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };

function resolve(url) {
  const clean = decodeURIComponent(url.split('?')[0]);
  if (useDist) return { base: path.join(root, 'dist'), rel: clean };
  const [, slug] = clean.split('/');
  if (slug && existsSync(path.join(root, 'sites', slug))) return { base: path.join(root, 'sites', slug, 'dist'), rel: clean.slice(slug.length + 1) || '/', slug };
  return { base: path.join(root, 'gallery', 'dist'), rel: clean };
}

http.createServer((req, res) => {
  const { base, rel, slug } = resolve(req.url);
  if (slug && rel === '/' && !req.url.split('?')[0].endsWith('/')) { res.writeHead(301, { Location: `/${slug}/` }); return res.end(); }
  let file = path.normalize(path.join(base, rel));
  if (!file.startsWith(base)) { res.writeHead(403); return res.end(); }
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!req.url.split('?')[0].endsWith('/')) { res.writeHead(301, { Location: req.url.split('?')[0] + '/' }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  if (!existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  const size = statSync(file).size;
  const head = { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Accept-Ranges': 'bytes' };
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) {
    const start = Number(range[1] || 0), end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    return createReadStream(file, { start, end }).pipe(res);
  }
  res.writeHead(200, { ...head, 'Content-Length': size });
  createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
