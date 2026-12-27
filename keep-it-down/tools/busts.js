/* node tools/busts.js out.png scale "who:expr,expr.. who:.." [decays] [mouth] : one row for each look, decays across */
const fs = require('fs'), png = require('./png.js'); require('../src/gfx.js'); require('../src/bust.js'); const KD = globalThis.KD; for (const f of fs.readdirSync(__dirname + '/../src/busts')) require('../src/busts/' + f);
const [,, out, k, what, ds = '0,1,2,3', m = 0] = process.argv, rows = what.split(' ').flatMap(r => { const [w, e] = r.split(':'); return e.split(',').map(x => [w, x]); }), D = ds.split(',').map(Number), g = 4, W = D.length * (260 + g) + g, H = rows.length * (200 + g) + g, o = new Uint8Array(W * H).fill(2);
rows.forEach(([w, e], j) => D.forEach((d, i) => { const f = KD.bust.frame(w, { decay: d, expr: e, mouth: +m }); for (let y = 0; y < 200; y++) for (let x = 0; x < 260; x++) { const c = f.data[y * 260 + x]; o[(g + j * (200 + g) + y) * W + g + i * (260 + g) + x] = c === 255 ? 0 : c; } }));
fs.writeFileSync(out, png(KD, W, H, o, +k));
