/* somebody at the size they are in a room: the same drawing as their close view, brought down in tone before it is cut to six colours, so nothing is lost to the dither. more: that many rows of their clothes further down than the close view goes */
const LUM = [0, .95, .2, .45, .2, .38];
module.exports = (KD, who, decay, k, o = {}) => {
  const src = KD.bust.frame(who, { decay, expr: o.expr, raw: 1 }), W = 260, H = 200, w = Math.ceil(W * k / 2) * 2, more = o.more || 0, h = Math.floor(H * k) + more, s = new KD.Surface(w, h), ramps = KD.RAMPS, flip = KD.bust.people[who].flip;
  const lum = (r, t) => { const c = ramps[r], n = c.length - 1, v = Math.max(0, Math.min(1, t)) * n, i = Math.min(n, v | 0), f = v - i; return LUM[c[i]] * (1 - f) + LUM[c[Math.min(n, i + 1)]] * f; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0, on = 0, sum = 0; const votes = {}, x0 = x / k, y0 = y / k, st = 1 / k; for (let j_ = Math.floor(y0); j_ < y0 + st; j_++) for (let i = Math.floor(x0); i < Math.min(W, x0 + st); i++) { n++; const j = j_ < H ? j_ : Math.max(150, 2 * H - 2 - j_), q = j * W + (flip ? W - 1 - i : i), c = src.hard[q], r = src.ramp[q]; if (c === 255 && !r) continue; on++; if (c !== 255) { sum += LUM[c]; if (c === 5 || c === 4) votes[KD.R.R] = (votes[KD.R.R] || 0) + 1; } else { sum += lum(r, src.tone[q]); votes[r] = (votes[r] || 0) + 1; } }
    if (on * 2 < n || !on) continue; const L = sum / on, v = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]; if (!v) { s.px(x, y, KD.C(L > .6 ? 1 : 0)); continue; } const r = +v[0]; let best = 0, e = 9; for (let q = 0; q <= 24; q++) { const d = Math.abs(lum(r, q / 24) - L); if (d < e) { e = d; best = q / 24; } } s.px(x, y, KD.T(Math.max(0, Math.min(1, .5 + (best - .5) * 1.15)), r));
  }
  const d = s.resolve(), c = d.slice(), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 255 : c[y * w + x]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y) !== 255 && (at(x - 1, y) === 255 || at(x + 1, y) === 255 || at(x, y - 1) === 255)) d[y * w + x] = 0; return { w, h, d };
};
