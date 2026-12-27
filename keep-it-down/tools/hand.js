/* her right hand on the dishcloth, looking down at it. Cut from the same cloth and with the same fingers as the portraits in src/bust.js. hand(KD, stage) -> {w, h, d}; 255 = nothing there.
   What happens to it over the four stages is what washing the same thing over and over does to a hand */
module.exports = (KD, d) => {
  const W = 216, H = 250, { T, C, R, clamp, smooth, vnoise, sample, hash } = KD, s = new KD.Surface(W, H), K = { s, nx: 118, ny: 96, d, jl: [0, 0], jr: [0, 0] }, t = KD.bust.tailor(K), out = C(0);
  /* the cloth: bunched under the palm, one corner pulled out flat. White with a stripe down it */
  const rag = [[6, 66], [16, 48], [30, 42], [40, 26], [58, 24], [74, 16], [96, 20], [112, 30], [126, 34], [136, 50], [132, 66], [120, 78], [100, 84], [78, 92], [58, 90], [40, 86], [22, 82], [6, 66]], cx = 74, cy = 56;
  s.poly(sample(rag, 1.5), (x, y) => { const a = Math.atan2(y - cy, x - cx), r = Math.hypot(x - cx, (y - cy) * 1.4), f = Math.sin(a * 7 + r * .05) * .5 + Math.sin(a * 13 - r * .09) * .3, st = Math.abs(((x * .82 + y * .57 + f * 4) % 26) - 13) < 2.2, wet = vnoise(x * .06, y * .06, 12) < [.3, .36, .44, .5][d]; return T(clamp(1.02 + f * .24 - smooth(20, 66, r) * .2 - (st ? .42 : 0) - (wet ? .2 : 0)), wet && d > 1 ? R.F : R.P); });
  for (const [p, w] of [[[[14, 64], [34, 60], [54, 66]], 3], [[[38, 34], [50, 44], [58, 54]], 3], [[[76, 20], [78, 34], [74, 46]], 3], [[[128, 44], [112, 48], [102, 56]], 3], [[[30, 80], [46, 74], [60, 74]], 3], [[[104, 28], [98, 38], [92, 44]], 2]]) t.fold(p, w, 1); s.curve(rag, out, 1.4); s.curve([[12, 58], [24, 49], [36, 43]], C(1), 1);
  /* the arm comes in from the bottom right, in the big jumper */
  s.poly(sample([[112, 74], [128, 64], [140, 66], [170, 96], [196, 150], [214, 249], [132, 249], [112, 150], [98, 96]], 2), t.ribs((x, y) => .98 - .5 * smooth(-10, 34, (x - 126) * .8 - (y - 104) * .5) - .12 * smooth(110, 150, y), R.P, { gap: 5, bend: .3 })); s.curve([[112, 74], [98, 96], [112, 150], [132, 249]], out, 1.4); s.curve([[128, 64], [140, 66], [170, 96], [196, 150], [214, 249]], out, 1.4); t.fold([[120, 92], [132, 108], [130, 140]], 4, 1); t.fold([[150, 92], [154, 114], [168, 150]], 4, 3); t.fold([[146, 150], [150, 180], [164, 240]], 4, 1); t.fold([[180, 150], [184, 190], [196, 240]], 4, 3);
  /* the back of the hand, then the fingers spread over the cloth */
  t.palm([[104, 86], [92, 76], [78, 66], [72, 54], [82, 44], [96, 42], [110, 48], [122, 60], [126, 72], [118, 82]], .06);
  const nail = [1, 4, 5, 5][d], f = (p, w, dark) => t.finger(p, w, { dark, nail, from: .1, bends: [.42, .74] });
  f([[108, 52], [104, 36], [96, 24]], 9.4, .2); f([[98, 49], [88, 32], [78, 20]], 10.4, .08); f([[90, 52], [74, 36], [61, 27]], 10.6, .02); f([[83, 58], [66, 47], [51, 42]], 10.2, 0); f([[94, 78], [76, 74], [62, 68]], 11, .1);
  for (const [a, b] of [[[106, 54], [111, 66]], [[97, 52], [104, 66]], [[89, 55], [98, 69]]]) s.curve([a, [(a[0] + b[0]) / 2 + 1, (a[1] + b[1]) / 2], b], C(3), 1);
  if (d) for (const [x, y] of [[104, 50], [95, 48], [87, 53]].slice(0, d + 1)) { s.curve([[x - 3, y + 1], [x, y - 1], [x + 3, y + 1]], C(d > 1 ? 5 : 4), d > 2 ? 2 : 1); if (d > 1) s.curve([[x, y], [x + 1, y + 6], [x + 3, y + 9]], C(4), 1); }
  /* cuff */
  t.band([[100, 90], [106, 80], [116, 69], [128, 60]], 6, true, 4);
  const o = s.resolve(), q = o.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (q[i] === 255 && ((x && q[i - 1] !== 255) || (x < W - 1 && q[i + 1] !== 255) || (y && q[i - W] !== 255) || (y < H - 1 && q[i + W] !== 255))) o[i] = 0; } return { w: W, h: H, d: o };
};
if (require.main === module) { for (const f of ['gfx', 'ruin', 'bust']) require('../src/' + f + '.js'); const KD = globalThis.KD, l = [0, 1, 2, 3].map(d => module.exports(KD, d)), W = l[0].w * 4, H = l[0].h, o = new Uint8Array(W * H).fill(2); l.forEach((f, i) => f.d.forEach((v, k) => { if (v !== 255) o[(k / f.w | 0) * W + k % f.w + i * f.w] = v; })); require('fs').writeFileSync(process.argv[2], require('./png.js')(KD, W, H, o, 2)); }
