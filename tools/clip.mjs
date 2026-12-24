// Turns a Playwright webm into a small silent mp4 loop plus a poster for the gallery.
// node tools/clip.mjs <in.webm> <slug> [start seconds] [length seconds] [crop filter]
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const [input, slug, start = '1', len = '6', crop = ''] = process.argv.slice(2);
mkdirSync('gallery/public/media', { recursive: true });
const vf = [crop, 'scale=960:-2:flags=lanczos', 'fps=30'].filter(Boolean).join(',');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', start, '-t', len, '-i', input, '-an', '-vf', vf, '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `gallery/public/media/${slug}.mp4`]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `gallery/public/media/${slug}.mp4`, '-frames:v', '1', '-q:v', '3', `gallery/public/media/${slug}.jpg`]);
console.log('gallery media ready for ' + slug);
