#!/usr/bin/env node
/* src/ -> bad-winter.html   one self-contained file
        -> docs/             the same page plus manifest, icons and offline worker, to put on any https host */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const R = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(R, 'src', f), 'utf8');
const rooms = fs.readdirSync(path.join(R, 'src')).filter(f => /^room_.*\.js$/.test(f)).sort();
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const js = ['gfx.js', 'font.js', ...rooms, 'props.js', 'mara.js', 'narrator.js', 'spiral.js', 'acts.js', 'audio.js'].map(rd);
js.push('/* The original script, verbatim. */\nBW.STORY = ' + rd('story_original.json').trim() + ';\n', rd('story_expansion.js'), rd('engine.js'));

/* ---- app icon: Mara's face, drawn by the game's own code and written as an indexed PNG ---- */
const BW = require('../src/gfx.js'); require('../src/mara.js');
const face = BW.mara.frame({ decay: 1, expr: 'neutral', breath: 0, mouth: 0, blink: false, twitch: 0 });
function icon(size) {
  let top = 0; while (!face.data.subarray(top * face.w, (top + 1) * face.w).some(c => c !== 255)) top++;
  const N = 120; let sx = 0, n = 0;
  for (let y = top; y < top + 70; y++) for (let x = 0; x < face.w; x++) if (face.data[y * face.w + x] !== 255) { sx += x; n++; }
  const X0 = Math.round(sx / n - N / 2), Y0 = top - 6, raw = Buffer.alloc((size + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = X0 + (x * N / size | 0), v = Y0 + (y * N / size | 0), c = u >= 0 && v >= 0 && u < face.w && v < face.h ? face.data[v * face.w + u] : 255;
    raw[y * (size + 1) + 1 + x] = c === 255 ? (BW.bayer(u, v) < .55 - Math.hypot(u - X0 - N / 2, v - Y0 - N / 2) / N ? 4 : 0) : c;
  }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), 4 + b.length); return o; };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(size, 0); hd.writeUInt32BE(size, 4); hd[8] = 8; hd[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('PLTE', Buffer.from(BW.RGB.flat())), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const page = (head, tail = '') => rd('shell.html').replace('<!--HEAD-->', () => head).replace('<!--SCRIPTS-->', () => js.map(s => '<script>\n' + safe(s) + '\n</script>').join('\n') + tail);
const one = page('<link rel="apple-touch-icon" href="data:image/png;base64,' + icon(180).toString('base64') + '">');
fs.writeFileSync(path.join(R, 'bad-winter.html'), one);

const W = path.join(R, 'docs'); fs.mkdirSync(W, { recursive: true });
const web = page('<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" href="icon-192.png">',
  "\n<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* plays online only */ });</script>");
const version = crypto.createHash('sha1').update(web).digest('hex').slice(0, 10), put = (f, d) => fs.writeFileSync(path.join(W, f), d);
put('index.html', web); put('sw.js', rd('sw.js').replace('__VERSION__', version)); for (const s of [180, 192, 512]) put(`icon-${s}.png`, icon(s));
put('manifest.webmanifest', JSON.stringify({ name: 'BAD WINTER', short_name: 'Bad Winter', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#0a090c', theme_color: '#0a090c',
  icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' })) }, null, 2));
console.log('bad-winter.html', (one.length / 1024 | 0) + ' KB', '| docs/ build', version);
