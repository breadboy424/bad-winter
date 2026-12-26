/* KEEP IT DOWN :: flesh.js
   A few things more than one of them needs. Anything only one person needs is drawn in that person's own file. Points are in head
   units like everything else (or body units after BODY()), and all of it works on the small board too. */
(function () {
  const KD = globalThis.KD, { clamp, lerp, smooth, hash, vnoise } = KD, fine = KD.fine, K = 0, B = 1, G = 2, M = 3, R = 4, A = 5;
  const by = (I, x, y) => I.hi ? fine(x, y) : KD.bayer(x, y);
  /* raw, swollen, wet. pts: the shape. t: how light, .2 dark .6 bright. seed. more(S): extra sh/fold before it is cut. wet: 0..1 how many glints.
     melt: units over which its edge breaks up into what is under it */
  function meat(I, pts, o = {}) {
    const S = I.begin(I.shape(pts, o.in), o.t === undefined ? .4 : o.t); if (I.mute) return S; const T = I.T, sd = o.seed || 1, D = I.reach(S), k = 1 / I.s, ml = (o.melt === undefined ? 1.6 : o.melt) * I.s;
    for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < I.w; x++) { const i = y * I.w + x; if (!S.m[i]) continue; const u = x * k, v = y * k, a = vnoise(u * .16, v * .3, sd), b = vnoise(u * .6, v * .5, sd + 1), c = Math.abs(vnoise(u * .22 + a, v * .22, sd + 2) - .5); T.v[i] += (a - .5) * .34 + (b - .5) * .2 - (c < .05 ? .2 * (1 - c / .05) : 0) - .22 * smooth(4 * I.s, 0, D[i]); }
    if (o.more) o.more(S); const was = I.d.slice(); I.cut([K, R, A, B], { flat: .15, grit: .8, blur: 2.4, curve: .62 });
    for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < I.w; x++) { const i = y * I.w + x; if (!S.m[i]) continue; if (ml && D[i] < ml && was[i] !== 255 && by(I, x, y) > D[i] / ml * (.6 + .8 * vnoise(x * .06, y * .06, sd + 5))) { I.d[i] = was[i]; continue; } const w = vnoise(x * k * .9, y * k * 1.3, sd + 8), z = vnoise(x * k * .2, y * k * .2, sd + 9); if (T.v[i] + T.soft[i] > .34 && w > .9 - .24 * (o.wet === undefined ? .4 : o.wet) && z > .45) I.d[i] = B; } return S;
  }
  /* features going out of focus: every pixel trades places with one near it. r(x, y) in px on the board; 0 leaves it alone. empty: let clear pixels in too */
  function smear(I, r, o = {}) { const { w, h } = I, d = I.d.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, q = r(x, y); if (q < .6 || (d[i] === 255 && !o.empty)) continue; const a = hash(x, y, 31) * Math.PI * 2, l = q * Math.sqrt(hash(x, y, 32)), X = Math.round(x + Math.cos(a) * l), Y = Math.round(y + Math.sin(a) * l), c = X < 0 || Y < 0 || X >= w || Y >= h ? 255 : d[Y * w + X]; if (c !== 255 || o.empty) I.d[i] = c; } }
  /* a bead of water: a dark lower edge, a lit upper one, sometimes the track it left. r in units */
  function bead(I, x, y, r, trail = 0) { const [X, Y] = I.P([x, y]), q = Math.max(1, r * I.s); if (trail) for (let t = 0; t < trail * I.s; t += 1) if (hash(X | 0, t, 3) < .5) { const c = I.get(Math.round(X), Math.round(Y - t)); if (c !== 255) I.px(X, Y - t, c === K || c === G ? M : B); } for (let j = -Math.ceil(q); j <= q + 1; j++) for (let i = -Math.ceil(q); i <= q + 1; i++) { const d = Math.hypot(i, j * .85) / q; if (I.get(Math.round(X + i), Math.round(Y + j)) === 255) continue; if (d <= 1) I.px(X + i, Y + j, i + j < -q * .35 ? B : i + j > q * .7 ? K : hash(i, j, 4) < .5 ? M : G); else if (d < 1.45 && j > 0 && hash(X + i | 0, Y + j | 0, 5) < .7) I.px(X + i, Y + j, K); } }
  /* one step towards the cold: mustard goes to bone or sage, whichever keeps the value. S: where, k: how much of it */
  function chill(I, S, k) { for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < I.w; x++) { const i = y * I.w + x; if (S.m[i] && I.d[i] === M && hash(x, y, 41) < k) I.d[i] = by(I, x, y) < .4 ? B : G; } }
  Object.assign(KD.draw.kit, { meat, smear, bead, chill, by });
})();
