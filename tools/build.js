#!/usr/bin/env node
/* src/ and keep-it-down/ -> bad-winter.html   both games and the start screen in one self-contained file
                          -> docs/             the same page plus manifest, icons and offline worker, to put on any https host */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const R = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(R, 'src', f), 'utf8');
const rooms = fs.readdirSync(path.join(R, 'src')).filter(f => /^room_.*\.js$/.test(f)).sort();
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const js = ['gfx.js', 'font.js', ...rooms, 'props.js', 'mara.js', 'narrator.js', 'spiral.js', 'acts.js', 'audio.js'].map(rd);
const kd = require('../keep-it-down/build.js');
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

/* ---- what the start screen shows of each game: one picture and its name, as rows of palette digits. '.' is nothing */
require('../src/font.js'); require('../keep-it-down/src/gfx.js'); require('../keep-it-down/src/unpack.js');
const KD = globalThis.KD, N = 96; KD.FRAMES = JSON.parse(fs.readFileSync(path.join(R, 'keep-it-down/art/frames.json')));
const crop = (w, d, X, Y) => ({ w: N, h: N, d: Array.from({ length: N * N }, (_, i) => { const c = d[(Y + (i / N | 0)) * w + X + i % N]; return c > 5 ? '.' : c; }).join('') });
/* lettering at twice the size of the text. `worn` is how BAD WINTER's own title eats into it, the same sum as `big` in src/engine.js */
const name = (s, worn, seed) => {
  const w = BW.font.width(s) * 2, d = Array(w * 16).fill('.'); let x = 0;
  for (const ch of s) {
    const g = BW.font.glyph(ch); for (let i = 0; i < g.length * 2; i++) for (let j = 0; j < 16; j++) {
      if (!(g[i >> 1] >> (j >> 1) & 1)) continue; const v = worn ? BW.fbm((x + i) / 7, j / 5, seed) + j / 14 * .16 : 0;
      d[j * w + x + i] = v > 1.02 - worn * .5 ? (v < 1.09 - worn * .5 ? 3 : '.') : v > .97 - worn * .5 && BW.bayer(x + i, j) > .5 ? 3 : 1;
    }
    x += (g.length + 1) * 2;
  }
  return { w, h: 16, d: d.join('') };
};
const clean = BW.mara.frame({ decay: 0, expr: 'neutral', breath: 0, mouth: 0, blink: false, twitch: 0 }), room = KD.frame('kitchen0');
const art = { bw: { pal: BW.RGB, still: crop(clean.w, clean.data, 43, 34), name: [name('BAD', .3, 1), name('WINTER', .3, 4)] }, kd: { pal: KD.RGB, still: crop(room.w, room.d, 243, 24), name: [name('KEEP IT', 0), name('DOWN', 0)] } };

/* ---- the page: the start screen runs. Each game waits as a template and as text, and is not a script until it is picked */
const wait = (id, html, scripts) => `<template id="${id}-page">\n${html}</template>\n` + scripts.map(s => { if (s.includes('<!--')) throw Error('<!-- inside a script'); return `<script type="text/plain" data-game="${id}">\n${safe(s)}\n</script>`; }).join('\n');
const part = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b)), ks = kd.shell();
const games = wait('bw', rd('game.html'), js) + '\n' + wait('kd', part(ks, '<style>', '</head>') + part(ks, '<div id="stage">', '<noscript>'), kd.scripts());
const front = rd('launcher.js').replace('/*FONT*/', () => rd('font.js')).replace('/*ART*/', () => JSON.stringify(art));
const page = (head, tail = '') => rd('shell.html').replace('<!--HEAD-->', () => head).replace('<!--GAMES-->', () => games).replace('<!--SCRIPTS-->', () => '<script>\n' + safe(front) + '\n</script>' + tail);
const one = page('<link rel="apple-touch-icon" href="data:image/png;base64,' + icon(180).toString('base64') + '">');
fs.writeFileSync(path.join(R, 'bad-winter.html'), one);

const W = path.join(R, 'docs'); fs.mkdirSync(W, { recursive: true });
const web = page('<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" href="icon-192.png">',
  "\n<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* plays online only */ });</script>");
const version = crypto.createHash('sha1').update(web).digest('hex').slice(0, 10), put = (f, d) => fs.writeFileSync(path.join(W, f), d);
put('index.html', web); put('sw.js', rd('sw.js').replace('__VERSION__', version)); for (const s of [180, 192, 512]) put(`icon-${s}.png`, icon(s));
put('manifest.webmanifest', JSON.stringify({ name: 'BAD WINTER / KEEP IT DOWN', short_name: 'Bad Winter', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#0a090c', theme_color: '#0a090c',
  icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' })) }, null, 2));
console.log('bad-winter.html', (one.length / 1024 | 0) + ' KB', '| docs/ build', version);
