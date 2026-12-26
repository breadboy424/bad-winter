/* node tools/sheet.js out.png [px per pixel] : everyone, stage 0 to 3 left to right, nobody twice */
const fs = require('fs'), png = require('./png.js'); require('./load.js'); const KD = globalThis.KD, [,, out, k = 1, only] = process.argv, CW = 480, CH = 480, g = 8;
const ROWS = Object.entries(KD.draw.people).filter(r => !only || r[0] === only);
const W = 4 * CW + 5 * g, H = ROWS.length * CH + (ROWS.length + 1) * g, o = new Uint8Array(W * H).fill(2);
ROWS.forEach(([who, p], j) => p.sheet.forEach(([e, x, y, s], i) => { const d = KD.draw.portrait(who, i, e, { w: CW, h: CH, s: s * 2, x: x * 2, y: y * 2 }); for (let y = 0; y < CH; y++) for (let q = 0; q < CW; q++) { const c = d[y * CW + q]; o[(g + j * (CH + g) + y) * W + g + i * (CW + g) + q] = c === 255 ? (y > 400 ? 0 : KD.bayer(q, y) < .16 ? 2 : 0) : c; } })); fs.writeFileSync(out, png(KD, W, H, o, +k));
