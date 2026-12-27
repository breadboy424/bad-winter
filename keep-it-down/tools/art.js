/* node tools/art.js [part/parts] : every picture in the game, packed the way unpack.js reads them, into $TMPDIR/kd-art/<part>.json. tools/bake.sh runs the parts side by side and joins them
     kitchen0..3 and so on   a room at a stage            kitchen0_f   what stands in front of whoever is in it
     s_diane_kitchen0        her, in that room, small      diane_soft0  her, speaking. .1 .2 her mouth, .b a blink       out  the house from the road       hand0  her hand on the cloth */
const fs = require('fs'), os = require('os'), path = require('path'), enc = require('./enc.js'), small = require('./small.js'); for (const f of ['gfx', 'ruin', 'bust', 'cast']) require('../src/' + f + '.js'); 
const KD = globalThis.KD, W = 640, H = 270, ROOMS = ['kitchen', 'livingroom', 'bathroom', 'mine', 'theirs', 'spare'], SCENE = { kitchen: 'kitchen', livingroom: 'living' };
/* which of the furniture is nearer than the people */
const NEAR = { kitchen: (x, y) => y >= 179 || (x > 366 && x < 460 && y > 170), livingroom: x => x >= 240 };
const list = () => { const o = []; for (const r of ROOMS) o.push(['room', r]); for (const w in KD.bust.people) for (const e in KD.bust.people[w].expr) o.push(['bust', w, e]); o.push(['small'], ['out'], ['hand']); return o; };
for (const f of fs.readdirSync(__dirname + '/../src/busts')) require('../src/busts/' + f);
/* the blanket: over his knees and down to the floor, squares with a dark edge, folds where it hangs */
function blanket(o, w, cx, y0, y1, d) {
  const { T, C, clamp, smooth, vnoise, R } = KD, s = new KD.Surface(w, y1 + 1), top = x => y0 + 5 * Math.abs((x - cx) / 40) ** 2.2 - 5 * Math.exp(-(((x - cx + 22) / 15) ** 2)) - 5 * Math.exp(-(((x - cx - 20) / 15) ** 2));
  for (let x = 0; x < w; x++) for (let y = Math.floor(y0 - 8); y <= y1; y++) { const v = (y - y0) / (y1 - y0), half = 46 + 11 * smooth(0, 1, v) + 1.5 * Math.sin(y * .3), e = Math.abs(x + .5 - cx); if (y < top(x) || e > half) continue; const end = y1 - 3 - 3 * Math.abs(Math.sin(x * .16)); if (y > end) continue; const lap = y < y0 + 17, u = lap ? (x - cx) * 1.12 : x - cx, a = Math.floor((u + 200) / 11), b = Math.floor((y + (lap ? y - y0 : 0)) / 9), fold = lap ? .16 * Math.sin((x - cx) * .09) : .24 * Math.sin((x - cx) * .23 + 1) * smooth(y0 + 14, y0 + 34, y), edge = e > half - 1.5 || y > end - 1 || y < top(x) + 1;
    const wet = d && vnoise(x * .12, y * .12, 5) > [1, .72, .58, .42][d]; s.px(x, y, edge ? C(0) : ((u + 200) % 11 < 1 || (y % 9) < 1) && !lap ? T(.1, R.V) : T(clamp((((a + b) & 1) ? .72 : .36) + fold - (lap ? 0 : .12) - .2 * smooth(half - 12, half, e)), wet ? R.X : ((a + b) & 1) ? R.P : R.V)); }
  const q = s.resolve(); for (let i = 0; i < q.length; i++) if (q[i] !== 255) o[i] = q[i];
}
function person(who, room, st) {
  const [cx, by, k, ex] = KD.CAST[room][who], ex_ = KD.CAST.look[who][st], f = small(KD, who, st, k * (who === 'dale' && st === 3 ? .92 : 1), { expr: ex_ || ex, more: 14 }), rug = who === 'greg' && room === 'livingroom', y1 = rug ? 254 : by, h = y1 - by + f.h + (rug ? 1 : 0), d = new Uint8Array(f.w * h).fill(255); d.set(f.d); if (rug) blanket(d, f.w, f.w / 2 - 6, f.h - 16, h - 1, st); return { w: f.w, h, d, x: Math.round(cx - f.w / 2), y: by - f.h };
}
function room(id, d) {
  const top = SCENE[id] ? KD.draw.scene(SCENE[id], 0, 0, { who: [] }) : null, b = KD.wreck.room(id, d, { top }); if (!top) return [b, null]; const alt = top.map((c, i) => c !== 255 && NEAR[id](i % W, i / W | 0) ? (c ? 0 : 1) : c), q = KD.wreck.room(id, d, { top: alt }), f = new Uint8Array(W * H).fill(255); for (let i = 0; i < f.length; i++) if (q[i] !== b[i]) f[i] = b[i]; 
  /* what the wreck has put on the table since belongs to the table */ for (let n = 0; n < 6; n++) { const g = f.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (g[i] === 255 && NEAR[id](x, y) && ((g[i - 1] !== 255) + (g[i + 1] !== 255) + (g[i - W] !== 255) + (g[i + W] !== 255)) > 1) f[i] = b[i]; } } return [b, f];
}
function make([kind, a, b], out) {
  if (kind === 'room') { require('./load.js'); require('../src/wreck.js'); for (let d = 0; d < 4; d++) { const [r, f] = room(a, d); out(a + d, W, H, r); if (f) out(a + d + '_f', W, H, f); } }
  if (kind === 'bust') for (let d = 0; d < 4; d++) { const g = o => KD.bust.frame(a, Object.assign({ decay: d, expr: b, breath: 0 }, o)).data, n = `${a}_${b}${d}`, q = g({}); out(n, 260, 200, q); out(n + '.b', 260, 200, g({ blink: 1 }), q); if (a !== 'me') { out(n + '.1', 260, 200, g({ mouth: 1 }), q); out(n + '.2', 260, 200, g({ mouth: 2 }), q); } }
  if (kind === 'small') for (const r of ['kitchen', 'livingroom']) for (const w in KD.CAST[r]) for (let d = 0; d < 4; d++) { const f = person(w, r, d); out(`s_${w}_${r}${d}`, f.w, f.h, f.d); }
  if (kind === 'hand') for (let d = 0; d < 4; d++) { const f = require('./hand.js')(KD, d); out('hand' + d, f.w, f.h, f.d); }
  if (kind === 'out') { require('./load.js'); out('out', W, H, require('./street.js')(KD)); }
}
module.exports = { room, person, list }; if (require.main === module) {
  const [n, of] = (process.argv[2] || '0/1').split('/').map(Number), dir = path.join(os.tmpdir(), 'kd-art'), o = {}; fs.mkdirSync(dir, { recursive: true }); list().forEach((q, i) => { if (i % of === n) make(q, (name, w, h, d, base) => { o[name] = enc(d, w, h, base); }); }); fs.writeFileSync(`${dir}/${n}.json`, JSON.stringify(o));
}
