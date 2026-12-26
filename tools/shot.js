#!/usr/bin/env node
/* Contact-sheet renderer for art modules. No browser needed.
   node tools/shot.js room <name> [decays=0,1,2,3] [t=0] [--spots] [--mara] [--act]
   node tools/shot.js prop <name|all> [decays]
   node tools/shot.js mara [--expr=neutral,glare] [--decays=0,1,2,3] [--breath=0] [--mouth=0] [--blink] [--twitch]
   node tools/shot.js narrator [--n=1..3: idle, breath + blink, twitch]
   Options: --scale=N (default 2)  --out=path  --crop=x,y,w,h (room only) */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const src = path.join(__dirname, '../src/');
const BW = require(src + 'gfx.js');
for (const f of fs.readdirSync(src).sort()) if (/^(room_|props|mara|acts|narrator)/.test(f)) { try { require(src + f); } catch (e) { console.error('!! ' + f + ': ' + e.stack); } }
const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--')), opt = {};
args.filter(a => a.startsWith('--')).forEach(a => { const [k, v] = a.slice(2).split('='); opt[k] = v === undefined ? true : v; });
const scale = +(opt.scale || 2), kind = pos[0];
function png(w, h, idx, file) {
  const raw = Buffer.alloc((w * 3 * scale + 1) * h * scale);
  for (let y = 0; y < h * scale; y++) for (let x = 0; x < w * scale; x++) {
    const c = idx[(y / scale | 0) * w + (x / scale | 0)], rgb = c === 255 ? ((x >> 3) + (y >> 3) & 1 ? [40, 60, 40] : [30, 45, 30]) : BW.RGB[c];
    const o = y * (w * 3 * scale + 1) + 1 + x * 3; raw[o] = rgb[0]; raw[o + 1] = rgb[1]; raw[o + 2] = rgb[2];
  }
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); const o = Buffer.alloc(8); o.writeUInt32BE(d.length); const e = Buffer.alloc(4); e.writeUInt32BE(~c >>> 0); return Buffer.concat([o.subarray(0, 4), b, e]); };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w * scale, 0); hd.writeUInt32BE(h * scale, 4); hd[8] = 8; hd[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(file, w * scale + 'x' + h * scale);
}
function sheet(cells, cols, file) {
  const cw = Math.max(...cells.map(c => c.w)), ch = Math.max(...cells.map(c => c.h)), rows = Math.ceil(cells.length / cols), W = cols * (cw + 2), H = rows * (ch + 2), o = new Uint8Array(W * H).fill(5);
  cells.forEach((c, i) => { const X = (i % cols) * (cw + 2) + 1, Y = (i / cols | 0) * (ch + 2) + 1; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) o[(Y + y) * W + X + x] = x < c.w && y < c.h ? c.d[y * c.w + x] : 0; });
  png(W, H, o, file);
}
const list = (s, d) => (s || d).split(',').map(s => isNaN(+s) ? s : +s);
fs.mkdirSync(path.join(__dirname, '../shots'), { recursive: true });
const out = n => opt.out || path.join(__dirname, '../shots/', n + '.png');
if (kind === 'room') {
  const r = BW.rooms[pos[1]], t = +(pos[3] || 0); if (!r) throw 'no room ' + pos[1] + '; have ' + Object.keys(BW.rooms);
  const cells = list(pos[2], '0,1,2,3').map(d => {
    const s = new BW.Surface(480, 270); let t0 = Date.now(); r.paint(s, d); const tp = Date.now() - t0; let holes = 0; for (const v of s.ramp) if (!v) holes++;
    t0 = Date.now(); if (r.animate) r.animate(s, d, t); const ta = Date.now() - t0;
    const L = new BW.Light(480, 270, 1); r.light(L, d); if (opt.act) BW.act(s, L, d, pos[1]); const o = s.resolve(L);
    console.log(`decay ${d}: paint ${tp}ms animate ${ta}ms holes ${holes}`);
    if (opt.mara && BW.mara) { const f = BW.mara.frame({ decay: d, expr: 'neutral', breath: 0, mouth: 0, blink: false, twitch: 0 }); const X = Math.round((r.maraX || 340) - f.w / 2), Y = 206 - f.h; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const c = f.data[y * f.w + x], q = (Y + y) * 480 + X + x; if (c !== 255 && Y + y >= 0 && X + x < 480 && X + x >= 0) o[q] = c; } }
    if (opt.spots) for (const [x, y, w, h] of Object.values(r.spots)) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (!i || !j || i === w - 1 || j === h - 1) o[(y + j) * 480 + x + i] = 5;
    if (opt.crop) { const [cx, cy, cw, ch] = list(opt.crop); const q = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) q[y * cw + x] = o[(cy + y) * 480 + cx + x]; return { w: cw, h: ch, d: q }; }
    return { w: 480, h: 270, d: o };
  });
  sheet(cells, cells.length > 1 ? 2 : 1, out('room_' + pos[1]));
} else if (kind === 'prop') {
  const names = pos[1] && pos[1] !== 'all' ? pos[1].split(',') : Object.keys(BW.props), ds = list(pos[2], '0,3'), cells = [];
  for (const n of names) for (const d of ds) { const s = new BW.Surface(112, 112); BW.props[n](s, d); cells.push({ w: 112, h: 112, d: s.resolve() }); }
  sheet(cells, Math.min(cells.length, 6), out('props'));
} else if (kind === 'mara') {
  const cells = []; for (const e of list(opt.expr, 'neutral')) for (const d of list(opt.decays, '0,1,2,3')) { const f = BW.mara.frame({ decay: d, expr: e, breath: +(opt.breath || 0), mouth: +(opt.mouth || 0), blink: !!opt.blink, twitch: opt.twitch ? 1 : 0 }); cells.push({ w: f.w, h: f.h, d: f.data }); }
  sheet(cells, list(opt.decays, '0,1,2,3').length, out('mara'));
} else if (kind === 'narrator') {
  sheet([{}, { breath: 2, blink: true }, { twitch: 1 }].slice(0, +(opt.n || 1)).map(o => { const f = BW.narrator.frame(o); return { w: f.w, h: f.h, d: f.data }; }), Math.min(3, +(opt.n || 1)), out('narrator'));
} else console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
