/* KEEP IT DOWN :: wreck.js
   The same thing that happens to them, happening to the house. The paper is its skin. Stage 1 it is damp and nothing hangs straight; stage 2 the paper
   lets go along its seams and there is wet lath behind it; stage 3 there is no lath, there are ribs, and the ceiling is coming down like a stomach.
   It starts at the kitchen door casing, at the height of my head.
     room(id, d) -> 640x270 palette indices.  PLAN says what goes wrong in which room and where. */
(function () {
  const KD = globalThis.KD, { T, C, hash, vnoise, fbm, clamp, lerp, smooth, Surface, Light } = KD, { P, R, B, V, X, M, S, D, U, Q } = KD.R, Q_ = KD.R.Q, W = 640, H = 270, INK = 0, BONE = 1, SAGE = 2, MUST = 3, SCAB = 4, RED = 5, CLEAR = 255;
  const Z = KD.ruin({ FW: W, FH: H, OX: 0, OY: 0, sample: KD.sample, Surface }), step = (t, n, k = .8) => { const u = clamp(t) * n, a = Math.min(n - 1, Math.floor(u)), f = u - a; return (a + lerp(f, smooth(.32, .68, f), k)) / n; };
  const within = (x, y, l) => l.some(([a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h);

  /* which of a room's pixels are wall */
  const WALL = {
    kitchen: (x, y) => x >= 88 && x < 572 && y >= 24 && y < (x > 418 ? 194 : 118) && !within(x, y, [[102, 48, 44, 62], [176, 34, 98, 84], [280, 26, 140, 72], [484, 36, 40, 38]]),
    livingroom: (x, y) => x >= 77 && x < 640 && y >= 22 && y < 195 && !within(x, y, [[238, 36, 68, 54], [324, 22, 120, 82], [264, 84, 34, 112], [534, 88, 106, 110], [264, 134, 34, 4]]),
    bathroom: (x, y) => (x >= 113 && y >= 24 && y < 202 && x < 428 && !within(x, y, [[238, 22, 108, 100], [228, 118, 130, 86], [144, 82, 72, 84]])) || (x >= 520 && y > 44 && y < 164 && !within(x, y, [[570, 46, 40, 110]])) || (x > 346 && x < 640 && y > 23 && y < 40)
  };

  /* --------------------------------------------------------------- what is behind the paper */
  function inside(d) {
    const s = new Surface(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const bend = 9 * Math.sin(x / 74 + 1) + 5 * Math.sin(x / 31), f = vnoise((x * .5 + y * .9) * .5, (x * .9 - y * .5) * .06, 3) * .6 + vnoise((x * .5 + y * .9) * .22, (x * .9 - y * .5) * .05, 4) * .4;
      if (d < 3) {                                           // lath: thin boards with gaps, wet plaster squeezed between them
        const v = ((y + Math.sin(x / 90) * 2) % 11 + 11) % 11, n = Math.floor((y + Math.sin(x / 90) * 2) / 11), off = hash(n, Math.floor((x + n * 53) / 97), 5) < .22; if (v < 7.5 && !off) { const g = vnoise(x * .06, n * 7 + v * .9, 6); s.px(x, y, v < 1 ? C(INK) : T(clamp(.98 - v * .07 - g * .5), g > .62 ? Q : U)); } else s.px(x, y, T(step(.12 + f * .85, 3), R)); continue;
      }
      const yy = y + bend, i = Math.floor(yy / 25), v = yy - i * 25 - 12, gone = hash(i, Math.floor((x + i * 61) / 110), 9) < .2, wob = 5.2 + 1.3 * Math.sin(x / 13 + i * 2);
      if (Math.abs(v) < wob && !gone) { const u = (v + wob) / (2 * wob), wet = vnoise(x * .09, y * .13, 12); s.px(x, y, u < .1 || u > .9 ? C(INK) : wet > .68 ? T(step(.9 - u * .7, 3), R) : T(step(1.12 - u * 1.05 - .25 * vnoise(x * .3, y * .3, 8), 2), S)); }
      else s.px(x, y, T(step((.04 + 1.0 * f) * (Math.abs(v) < wob + 4 && v > 0 ? .5 : 1), 3), R));
    }
    if (d === 3) KD.drawVeins(KD.veins(7, Array.from({ length: 22 }, (_, i) => [i * 30 + 8, hash(i, 1) * 200 + 20, hash(i, 2) * 6.28, 1, 2.2]), 60, { wob: .7, branch: .07 }), 1, (x, y, c) => s.px(x, y, C(c === RED ? SCAB : INK)));
    return s;
  }

  /* ------------------------------------------------------------------------------ parts */
  /* something swollen and full, hanging by a neck. It is skin, or near enough: pale where it is stretched, bruised where it has settled. raw: no skin on it */
  function sack(s, cx, cy, rx, ry, o = {}) {
    const { seed = 1, raw = 0 } = o, lobes = [[0, 0, 1, 1], [-.62, -.22, .52, .62], [.58, -.34, .5, .56], [.3, .5, .56, .52], [-.34, .46, .5, .5]].slice(0, rx > 14 ? 5 : 3).map(([a, b, u, v], i) => [cx + a * rx + (hash(i, seed) - .5) * rx * .3, cy + b * ry, u * rx * .86, v * ry * .9]);
    s.tones(cx - rx * 1.2, cy - ry, rx * 3, ry * 2.6, (x, y, t) => { const a = (x - cx - rx * .4) / (rx * 1.5), b = (y - cy - ry * .3) / (ry * 1.4), q = a * a + b * b; return q < 1 ? t * lerp(.12, 1, smooth(.3, 1, q)) : t; });
    const h = (x, y) => { let z = -1; for (const [a, b, u, v] of lobes) { const X = (x - a) / u, Y = (y - b) / v, w = Y < 0 ? 1 - .22 * Y * Y : 1, q = (X / w) ** 2 + Y * Y; if (q < 1) { const e = Math.sqrt(1 - q) * Math.min(u, v); z = z < 0 ? e : Math.max(z, e) + Math.max(0, 5 - Math.abs(z - e)) ** 2 / 20; } } return z; };
    for (let y = Math.max(0, Math.floor(cy - ry * 1.3)); y <= Math.min(H - 1, cy + ry * 1.5); y++) for (let x = Math.max(0, Math.floor(cx - rx * 1.5)); x <= Math.min(W - 1, cx + rx * 1.5); x++) {
      const z = h(x, y); if (z < 0) continue; if (h(x + 1, y) < 0 || h(x, y + 1) < 0 || h(x - 1, y) < 0) { s.px(x, y, C(INK)); continue; }
      const gx = h(x + 1, y) - h(x - 1, y), gy = h(x, y + 1) - h(x, y - 1), l = clamp((gx * .5 + gy * .5) / Math.hypot(gx, gy, 1.5) * .9 + .42), n = vnoise(x * .13, y * .13, seed) * .6 + vnoise(x * .37, y * .37, seed + 1) * .4, low = smooth(cy, cy + ry, y); let t = .1 + l * 1.05 - .42 * smooth(.46, .74, n);
      s.px(x, y, raw || n + low * .34 > .82 ? T(step(t * .9, 3), R) : t < .34 ? T(clamp(t * 1.3), M) : T(step(t, 2, .6), S));
    }
    KD.veins(seed + 20, [[cx, cy - ry * .8, 1.7, 1, 2.2], [cx - rx * .4, cy - ry * .5, 1.9, 1, 1.8], [cx + rx * .5, cy - ry * .5, 1.3, 1, 1.8], [cx + rx * .1, cy, 1.2, 1, 1.6]], ry * 1.2, { wob: .8, branch: .13 }).forEach(([x, y, w]) => { if (h(x, y) > 1) { s.px(x, y, C(w > 1 ? RED : SCAB)); if (w > 1.2) s.px(x + 1, y + 1, C(SCAB)); } });
    for (const [a, b, u, v] of lobes.slice(0, 3)) if (u > 6) { s.px(a - u * .4, b - v * .42, C(BONE)); s.px(a - u * .4 + 1, b - v * .42, C(BONE)); s.px(a - u * .46, b - v * .3, C(BONE)); }
  }
  /* a tongue of paper that has let go at the top. It hangs out from the wall and curls, and the back of it is what shows */
  function flap(s, x, y, w, len, lean, seed = 1) {
    w *= 1.5; const Q = (u, v) => [x + (u - .5) * w * (1 - .12 * v) + lean * (.25 * v + 1.1 * v * v), y + v * len + 3 * Math.sin(u * 5 + seed)], end = u => .82 + .26 * vnoise(u * 5, seed, 4) - .16 * Math.abs(u - .5);
    for (const sh of [1, 0]) for (let v = 0; v <= 1.1; v += .5 / len) for (let u = 0; u <= 1; u += .6 / w) {
      if (v > end(u)) continue; const [X, Y] = Q(u, v), i = Math.round(Y) * W + Math.round(X); if (X < 0 || Y < 0 || X >= W - 9 || Y >= H - 9) continue; if (sh) { const k = i + 6 + 5 * W; if (s.hard[k] === CLEAR) s.tone[k] = Math.min(s.tone[k], .16); else s.hard[k] = INK; continue; }
      const rim = u < 1.4 / w || u > 1 - 1.2 / w || v > end(u) - 1.4 / len, crease = Math.sin(u * 7 + v * 5 + seed) * .5 + .5, n = vnoise(X * .12, Y * .12, seed); s.px(X, Y, rim ? C(u < .5 && v < .9 ? BONE : INK) : n > .66 ? T(.2 + .5 * crease, Q_) : T(step(.22 + .62 * crease * (1 - .5 * v) + .26 * (1 - u), 2, .5), V));
    }
  }
  /* thick, and it has been running for a while */
  function run(s, x, y, len, w = 1, c = RED) { for (let i = 0; i < len; i++) { const e = i / len, r = Math.max(1, Math.round(w * (1 - e * .5) + (i > len - w * 2 - 1 ? w * .7 : 0))); x += hash(i, x | 0, 3) < .06 ? (hash(i, 9) < .5 ? -1 : 1) : 0; for (let k = 0; k < r; k++) s.px(x + k, y + i, C(k === r - 1 && r > 1 ? SCAB : hash(i >> 1, x | 0, 5) < .2 ? SCAB : c)); if (r > 2 && i > len - 5 && i < len - 2) s.px(x + 1, y + i, C(BONE)); if (s.hard[(Math.min(H - 1, y + i | 0)) * W + clamp(x + r | 0, 0, W - 1)] === CLEAR) s.px(x + r, y + i, C(INK)); } }
  /* standing on the floor */
  function pool(s, cx, cy, rx, ry, seed = 1, c = 0) { for (let y = Math.floor(cy - ry * 1.4); y <= cy + ry * 1.4; y++) for (let x = Math.floor(cx - rx * 1.4); x <= cx + rx * 1.4; x++) { const a = Math.atan2((y - cy) / ry, (x - cx) / rx), r = 1 + (vnoise(4 + Math.cos(a) * 2.4, 4 + Math.sin(a) * 2.4, seed) - .5) * .8, q = Math.hypot((x - cx) / rx, (y - cy) / ry) / r; if (q > 1) continue; const g = vnoise(x * .05, y * .5, seed + 2); s.px(x, y, q > .93 ? C(INK) : g > .86 && q < .75 ? C(BONE) : T(step(.75 - .5 * q + .3 * g - (y > cy ? .15 : 0), 2), c || X)); } }
  /* wet coming up or down through paper: darker, with the tide line it left */
  function damp(s, on, at, k) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!on[i]) continue; const v = at(x, y); if (v <= 0) continue; if (v < 1.1) { s.px(x, y, T(.1, V)); continue; } if (s.hard[i] !== CLEAR) continue; const n = vnoise(x * .3, y * .3, 31); s.tone[i] *= 1 - k * (.45 + .3 * smooth(2, 26, v)); if (n > .7 - k * .12) { s.ramp[i] = Q; s.tone[i] += .16; } } }
  /* a crack in something hard */
  function crack(s, pts, w = 1, lit = MUST) { const c = KD.sample(pts, .6); for (const [x, y, t] of c) { const X = x + (vnoise(y * .4, x * .1, 9) - .5) * 5; const r = w * Math.sin(Math.PI * clamp(t * .8 + .15)); for (let k = 0; k < Math.max(1, r); k++) s.px(X + k, y, C(INK)); s.px(X + Math.max(1, r), y, C(lit)); } }
  /* take a rectangle of the picture off, and hang it by one corner. what: painted in the gap */
  function drop(s, x, y, w, h, deg, what, o = {}) {
    const c = new Surface(w, h), px = o.px === undefined ? 0 : o.px * w, py = (o.py || 0) * h, a = deg * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (y + j) * W + x + i, q = j * w + i; c.tone[q] = s.tone[k]; c.ramp[q] = s.ramp[k]; c.hard[q] = s.hard[k]; } if (what) s.rect(x, y, w, h, what);
    const m = Math.ceil(Math.hypot(w, h)), at = (X, Y) => { const u = Math.round((X - x - px - (o.dx || 0)) * cs + (Y - y - py - (o.dy || 0)) * sn + px), v = Math.round((Y - y - py - (o.dy || 0)) * cs - (X - x - px - (o.dx || 0)) * sn + py); return u < 0 || v < 0 || u >= w || v >= h ? -1 : v * w + u; };
    for (let Y = Math.max(0, y - m); Y < Math.min(H, y + m); Y++) for (let X_ = Math.max(0, x - m); X_ < Math.min(W, x + m); X_++) if (at(X_ - 4, Y - 4) >= 0 && at(X_, Y) < 0) { const k = Y * W + X_; if (s.hard[k] === CLEAR) s.tone[k] *= .4; else if (s.hard[k] === BONE) s.hard[k] = MUST; }
    for (let Y = Math.max(0, y - m); Y < Math.min(H, y + m); Y++) for (let X_ = Math.max(0, x - m); X_ < Math.min(W, x + m); X_++) { const q = at(X_, Y); if (q < 0 || !c.ramp[q]) continue; const k = Y * W + X_; s.tone[k] = c.tone[q]; s.ramp[k] = c.ramp[q]; s.hard[k] = c.hard[q]; if (at(X_ - 1, Y) < 0 || at(X_ + 1, Y) < 0 || at(X_, Y + 1) < 0) s.px(X_, Y, C(INK)); }
  }
  /* everything moved: f(x, y) -> where this pixel comes from */
  function bend(s, l, f, sky) { const o = s.clone(), v = l.v.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [a, b] = f(x, y); if (b < 0) { const q = clamp(Math.round(a), 0, W - 1), k = y * W + x; s.tone[k] = sky.tone[q] * (1 + b * .008) - .16 * smooth(.5, .7, vnoise(x * .05, y * .12, 61)); s.ramp[k] = sky.ramp[q]; s.hard[k] = CLEAR; l.v[k] = v[q]; continue; } const i = clamp(Math.round(a), 0, W - 1), j = clamp(Math.round(b), 0, H - 1), k = y * W + x, q = j * W + i; s.tone[k] = o.tone[q]; s.ramp[k] = o.ramp[q]; s.hard[k] = o.hard[q]; l.v[k] = v[q]; } }
  /* cut the paper by the field, show what is behind it, give the edge a thickness and a shadow */
  function open(s, l, hole, on, d) {
    const u = inside(d), gone = (x, y) => { const k = y * W + x; return x >= 0 && y >= 0 && x < W && y < H && on[k] && hole[k] > 0; };
    const o = s.clone(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (!gone(x, y)) { if (on[k]) { if (gone(x - 1, y) || gone(x, y - 1)) o.px(x, y, C(BONE)); else if (gone(x - 2, y) || gone(x, y - 2) || gone(x - 2, y - 2)) o.px(x, y, C(hash(x, y) < .7 ? BONE : MUST)); else if (gone(x + 1, y) || gone(x, y + 1)) o.px(x, y, C(INK)); else if (gone(x + 3, y) || gone(x, y + 3)) { o.px(x, y, T(.3, Q)); } } continue; }
      let sh = 12; for (let q = 1; q < 12; q++) if (!gone(x - (q >> 1), y - q) || !gone(x - q, y - (q >> 1))) { sh = q; break; } if (sh < 3) { o.px(x, y, C(INK)); l.v[k] = Math.max(l.v[k], .8); continue; } o.hard[k] = u.hard[k]; o.ramp[k] = u.ramp[k]; o.tone[k] = u.tone[k] * lerp(.3, 1, smooth(2, 12, sh)); if (sh < 6 && o.hard[k] !== CLEAR) o.hard[k] = INK; l.v[k] = Math.max(l.v[k], .84); }
    s.copy(o);
  }

  /* ----------------------------------------------------------------------- room by room
     floor: y where it starts, van: where its boards run to.  seams: [x, y0, y1, how far gone] where the paper joins.  bad: [x, y, rx, ry] where it is worst, from stage 2; bad3 only at the end
     flaps, sacks, runs, pools: at stage 2 and 3.  turn: [cx, cy, r, degrees at 3] things on the wall that no longer hang straight.  belly: [x, across, how low] */
  const PLAN = {
    kitchen: {
      floor: 200, van: [320, 90], belly: [470, 130, 34], seams: [[96, 24, 118, .8], [440, 24, 194, 1], [534, 24, 194, 1.2], [274, 24, 118, .7]], bad: [[556, 92, 22, 46], [92, 40, 14, 22]], bad3: [[500, 118, 60, 54], [160, 100, 44, 16], [452, 40, 40, 22], [92, 90, 16, 30]], turn: [[504, 56, 24, 38], [124, 78, 44, -11], [226, 76, 60, 3]],
      flaps: [[534, 40, 26, 70, 16], [440, 60, 22, 84, -12], [276, 98, 12, 26, 4]], sacks: [[86, 176, 17, 40, 0], [92, 120, 13, 26, 0], [470, 26, 30, 28, 0], [430, 25, 16, 16, 0]], runs: [[470, 52, 60, 3], [556, 140, 58, 3], [548, 128, 74, 2], [92, 200, 14, 3]], pools: [[560, 214, 56, 9], [110, 226, 60, 9], [196, 232, 50, 8]],
      more: (s, d, h) => {
        /* where my head went. It has been painted over */
        if (d) { s.rect(573, 84, 7, 22, T(.5, V)); s.blot(576, 94, 4, 9, C(SCAB), 3); run(s, 575, 100, 16 + d * 22, d > 1 ? 2 : 1, SCAB); }
        if (d > 1) { crack(s, [[577, 34], [574, 66], [578, 94], [573, 130], [578, 190]], d > 2 ? 7 : 3, BONE); s.blot(576, 94, 6 + d * 2, 15 + d * 3, C(INK), 4); s.blot(576, 94, 4 + d * 2, 12 + d * 3, (x, y) => T(step(.4 + vnoise(x * .5, y * .12, 3) * .6, 3), R), 4); run(s, 574, 106, 84, 3); run(s, 580, 110, 60, 2, SCAB); }
        if (d > 2) { Z.row(Z.pen(s), 566, 588, () => 84, { h: 7, mid: 576, seed: 3, bad: .4 }); Z.row(Z.pen(s), 567, 587, () => 112, { h: 6, dir: -1, mid: 576, seed: 5, bad: .5 }); }
        /* drain: it comes back up */
        if (d) { s.curve([[186, 150], [196, 153], [208, 151]], C(SCAB), 1); run(s, 200, 154, d * 6, 1, SCAB); } if (d > 1) { s.poly([[150, 153], [240, 153], [236, 160], [214, 159], [190, 162], [160, 158]], (x, y) => T(step(.9 - (y - 153) * .08 - vnoise(x * .2, y, 4) * .4, 3), R)); s.curve([[150, 153], [196, 151], [240, 153]], C(BONE), 1); for (const [x, n, w] of [[158, 40, 2], [170, 58, 3], [186, 30, 2], [204, 62, 4], [219, 44, 2], [231, 54, 3]]) run(s, x, 157, d > 2 ? n : n * .5, d > 2 ? w : 1); for (let i = 0; i < 9 * (d - 1); i++) s.curve([[190 + i * 2, 152], [186 + i * 4 + hash(i, 1) * 8, 164], [182 + i * 4 + hash(i, 2) * 16, 172 + hash(i, 3) * 26]], C(INK), 1); }
        /* cupboards */
        if (d > 1) drop(s, 372, 30, 46, 64, d > 2 ? 24 : 9, (x, y) => ((y - 30) % 30 > 26 ? T(.6, U) : y % 30 > 14 && hash(x >> 3, y / 30 | 0) < .5 ? T(.5, V) : C(INK)), { px: 1, py: 1 }); if (d > 2) { drop(s, 246, 168, 49, 46, 14, C(INK), { px: 0, py: 1 }); run(s, 268, 184, 40, 3); }
        /* the fridge has not been shut */
        if (d > 1) { const w = d > 2 ? 16 : 8; s.poly([[90 - w, 98], [90, 96], [90, 212], [90 - w, 206]], (x, y) => T(step(.2 + vnoise(x * .3, y * .12, 6), 3), R)); s.line(89 - w, 98, 89 - w, 206, C(INK)); s.line(88 - w, 98, 88 - w, 206, C(BONE)); for (const [y, n] of [[120, 50], [146, 44], [170, 38]]) run(s, 90 - w / 2, y, n, 2); }
        if (d) for (let i = 0; i < 3 + d * 4; i++) { const x = 300 + hash(i, 5) * 40, y = 151 - i * 3; if (y > 112) { s.ellipse(x - 0, y, 15 - (i % 3) * 2, 2, C(i % 2 ? BONE : MUST)); s.ellipse(x, y + 1, 13, 1, C(INK)); } } if (d > 1) for (const [x, n] of [[296, 20], [318, 34], [330, 16]]) run(s, x, 142, n, 1, SCAB);
      },
      top: (s, d) => {
        /* nobody has cleared the table since */
        const plate = (x, y, r) => { s.ellipse(x, y + 1, r, r * .3, C(INK)); s.ellipse(x, y, r, r * .28, C(BONE)); s.ellipse(x, y, r * .7, r * .17, C(MUST)); }, food = (x, y, r, q) => { for (let j = -r; j < r * .4; j++) for (let i = -r; i < r; i++) { const e = Math.hypot(i / r, j < 0 ? j / (r * (.5 + .5 * vnoise(i * .4, q, 2))) : j / (r * .4)); if (e < 1) s.px(x + i, y + j, e > .88 ? C(INK) : T(step(.75 - i / r * .4 + j / r * -.3 - .6 * vnoise(i * .4, j * .4, q), d > 2 ? 3 : 2), d > 2 ? R : V)); } };
        for (const [x, y, r] of [[494, 189, 15], [566, 186, 14], [360, 188, 13]].slice(0, d + 1)) plate(x, y, r); if (d > 1) { for (let i = 0; i < 4 + d; i++) plate(545, 184 - i * 3, 13 - (i & 1)); food(494, 188, 11, 3); s.blot(420, 191, 30, 5, C(SCAB), 5, .5); s.blot(420, 191, 20, 3, C(d > 2 ? RED : SAGE), 6, .5); for (const [x, n] of [[402, 22], [440, 16], [494, 24], [510, 12]]) run(s, x, 196, d > 2 ? n * 1.6 : n * .7, d); }
        if (d > 2) { food(494, 187, 20, 7); food(362, 187, 13, 4); sack(s, 497, 170, 12, 12, { seed: 6 }); for (let i = 0; i < 12; i++) s.px(470 + hash(i, 1) * 50, 150 + hash(i, 2) * 30, C(INK)); }
      }
    },
    livingroom: {
      floor: 200, van: [330, 80], belly: [180, 150, 40], seams: [[84, 24, 194, 1], [150, 24, 138, 1], [214, 24, 194, .9], [318, 24, 138, .8], [500, 24, 138, 1.1]], bad: [[100, 60, 22, 40], [470, 60, 20, 34]], bad3: [[170, 76, 60, 44], [490, 74, 44, 46], [420, 150, 60, 34], [140, 168, 40, 26]], turn: [[258, 52, 18, -24], [290, 48, 16, 17], [288, 72, 15, 34], [382, 62, 60, -3]],
      flaps: [[150, 44, 34, 74, 14], [500, 40, 28, 78, -16], [214, 70, 18, 60, 10]], sacks: [[178, 34, 40, 34, 0], [130, 28, 18, 20, 0], [536, 186, 20, 26, 0], [628, 82, 22, 20, 0]], runs: [[178, 66, 90, 4], [160, 62, 40, 2], [500, 120, 76, 3], [470, 96, 80, 2]], pools: [[180, 222, 80, 10], [500, 232, 60, 8]],
      more: (s, d) => { if (d) s.blot(230, 224, 16 * d, 5 * d, T(.12, V), 6, .5); if (d > 1) for (const [x, a] of [[116, 5], [356, -6], [460, 8]].slice(0, d + 0)) drop(s, x, 142, 34, 50, a * (d - 1) * 1.6, (X_, y) => T(step(.2 + vnoise(X_ * .1, y * .4, 6), 3), R), { px: a > 0 ? 0 : 1, py: 1 }); if (d > 1) { for (const [x, n, w] of [[338, 60, 2], [362, 74, 3], [410, 66, 2], [430, 40, 2]]) run(s, x, 98, d > 2 ? n : n * .4, w); } if (d > 2) { crack(s, [[542, 98], [552, 130], [546, 160]], 3, BONE); for (const x of [560, 590, 612]) run(s, x, 112, 60, 3); } },
      top: (s, d) => {
        /* the seats: a stain, then the seams, then what is down between the cushions */
        const wet = (pts, w) => { s.curve(pts, C(INK), t => (w + 4) * (.5 + vnoise(t * 9, w, 5))); s.curve(pts, (x, y) => T(step(.02 + vnoise(x * .11, y * .11, 3) * .85, 3), R), t => w * .8 * (.1 + 1.1 * vnoise(t * 9, w, 5))); }, spot = (x, y, rx, ry, q) => { for (let j = -ry * 1.4; j < ry * 1.4; j++) for (let i = -rx * 1.4; i < rx * 1.4; i++) { const X = Math.round(x + i), Y = Math.round(y + j), e = Math.hypot(i / rx, j / ry) + (vnoise(X * .12, Y * .12, q) - .5) * .8; if (e < 1) { const k = Y * W + X; if (s.hard[k] === BONE) s.hard[k] = e < .7 ? SCAB : MUST; else if (s.hard[k] === MUST) s.hard[k] = d > 1 && e < .75 ? SCAB : SAGE; } } };
        spot(110, 206, 20 * d, 7 * d, 2); if (d > 1) { spot(474, 120, 16 * d, 20 * d, 3); spot(350, 210, 20 * d, 8 * d, 4); spot(150, 118, 16 * d, 22 * d, 5); const w = d > 2 ? 7 : 3; wet([[411, 124], [410, 160], [412, 192], [414, 214]], w); wet([[60, 192], [110, 194], [168, 190]], w); wet([[296, 194], [350, 197], [410, 192], [470, 197], [530, 193]], w * .8); for (const [x, y, n] of [[84, 196, 26], [120, 198, 40], [150, 194, 30], [330, 200, 34], [372, 200, 26], [413, 214, 34], [450, 200, 30], [500, 200, 40]]) run(s, x, y, d > 2 ? n : n * .5, d); }
        if (d > 2) { const h = [[[110, 104], [122, 122], [116, 146], [126, 168]], [[470, 86], [482, 104], [474, 126], [484, 150]]]; h.forEach((q, i) => { s.curve(q, C(INK), t => 20 * Math.sin(Math.PI * t) + 3); s.curve(q, (x, y) => T(step(.2 + vnoise(x * .4, y * .1, 4) * .8, 3), R), t => 15 * Math.sin(Math.PI * t)); s.curve(q.map(p => [p[0] - 9, p[1]]), C(BONE), t => t > .2 && t < .8 ? 1 : 0); run(s, q[q.length - 1][0], q[q.length - 1][1], 34, 3); }); sack(s, 412, 176, 13, 17, { seed: 4 }); sack(s, 170, 186, 12, 14, { seed: 9 }); }
      }
    },
    bathroom: {
      floor: 202, van: [320, 60], belly: [380, 110, 30], seams: [[120, 24, 200, .9], [222, 24, 200, .8], [360, 24, 200, 1], [410, 60, 200, 1], [544, 46, 164, .9]], bad: [[120, 150, 18, 40], [398, 176, 30, 26]], bad3: [[392, 130, 34, 60], [140, 60, 40, 30], [545, 110, 26, 48], [220, 184, 36, 22], [620, 100, 24, 60]], turn: [[292, 78, 62, 6], [184, 124, 44, -7]],
      flaps: [], sacks: [[384, 36, 34, 26, 0], [420, 30, 16, 16, 0], [118, 34, 18, 22, 0], [626, 60, 20, 30, 0]], runs: [[384, 60, 120, 3], [370, 56, 70, 2], [140, 90, 90, 3]], pools: [[292, 226, 80, 11], [420, 244, 70, 10]],
      more: (s, d) => {
        /* basin, then the tub, both coming up */
        if (d) { run(s, 293, 150, d * 10, 1, SCAB); s.curve([[258, 142], [292, 146], [330, 142]], C(SCAB), 1); } if (d > 1) { s.poly([[240, 141], [350, 141], [342, 147], [322, 146], [300, 150], [270, 147], [250, 149]], (x, y) => T(step(1 - (y - 141) * .1 - vnoise(x * .2, y, 4) * .5, 3), R)); s.curve([[240, 141], [292, 139], [350, 141]], C(BONE), 1); for (const [x, n, w] of [[250, 30, 2], [264, 60, 3], [284, 40, 2], [300, 66, 4], [322, 48, 3], [340, 26, 2]]) run(s, x, 146, d > 2 ? n : n * .45, w); for (let i = 0; i < 16 * (d - 1); i++) s.curve([[284 + i * .8, 140], [270 + i * 2.6, 156], [262 + i * 3.4 + hash(i, 2) * 14, 168 + hash(i, 3) * 44]], C(INK), 1); }
        if (d > 1) { s.poly([[432, 158], [640, 158], [640, 172], [600, 170], [560, 176], [520, 171], [470, 178], [434, 170]], (x, y) => T(step(1 - (y - 158) * .05 - vnoise(x * .1, y * .5, 5) * .5, 3), R)); s.line(432, 158, 640, 158, C(BONE)); for (let i = 0; i < 13; i++) run(s, 440 + i * 15 + hash(i, 2) * 8, 170, (d > 2 ? 24 : 8) + hash(i, 4) * (d > 2 ? 44 : 20), 2 + (hash(i, 6) * d | 0)); } if (d) for (let i = 0; i < 5 * d; i++) run(s, 436 + hash(i, 8) * 84, 90 + hash(i, 9) * 40, 10 + d * 12, 1, SCAB);
        if (d) crack(s, [[262, 40], [286, 70], [280, 92], [310, 116]], d, BONE); if (d > 1) { crack(s, [[286, 70], [322, 58], [338, 40]], d, BONE); crack(s, [[286, 70], [262, 96], [250, 114]], d, BONE); } if (d > 2) { s.poly([[284, 72], [320, 60], [328, 96], [304, 108]], (x, y) => T(step(.2 + vnoise(x * .3, y * .12, 6), 3), R)); s.path([[284, 72], [320, 60], [328, 96], [304, 108], [284, 72]], C(INK)); run(s, 306, 106, 34, 3); Z.globe(Z.pen(s), 306, 84, { R: 9, ir: 3.6, red: .7, seed: 3, gx: -2, gy: 1 }); }
      }
    },
    mine: {
      floor: 214, van: [330, 60], belly: [330, 120, 30], seams: [[232, 14, 168, 1], [288, 14, 150, .9], [380, 14, 150, 1], [450, 14, 140, 1], [578, 14, 140, 1]], bad: [[234, 90, 16, 46], [452, 40, 14, 26]], bad3: [[300, 110, 60, 34], [430, 104, 36, 40], [610, 70, 26, 60], [240, 40, 30, 34]], turn: [[258, 76, 24, 14], [308, 96, 20, -18], [428, 84, 22, 21], [352, 44, 60, 7]],
      flaps: [[288, 40, 24, 70, 12], [380, 66, 26, 66, -14], [450, 34, 16, 60, 8]], sacks: [[330, 20, 38, 30, 0], [286, 16, 18, 18, 0], [612, 30, 20, 26, 0], [218, 28, 12, 22, 0]], runs: [[330, 48, 90, 4], [312, 44, 50, 2], [366, 40, 30, 2], [612, 54, 80, 3]], pools: [[330, 256, 90, 8], [170, 250, 40, 6]],
      more: (s, d) => { /* the bed, where the ceiling has been dripping on it */ if (d) s.blot(340, 178, 14 * d, 5 * d, (x, y) => T(clamp(.5 - vnoise(x * .2, y * .2, 2) * .5), d > 1 ? X : Q), 5, .5); if (d > 1) { s.blot(340, 177, 9 * d, 3 * d, C(INK), 6, .5); for (const [x, n] of [[250, 24], [304, 40], [330, 46], [372, 34], [410, 20]]) run(s, x, 196, d > 2 ? n : n * .4, d); s.curve([[430, 160], [460, 158], [500, 166]], C(SCAB), 2); } if (d > 1) for (const [x, n] of [[124, 70], [142, 110], [168, 90], [196, 60]]) run(s, x, 34 + hash(x, 1) * 30, d > 2 ? n : n * .4, d, SCAB); if (d > 2) { crack(s, [[150, 20], [158, 90], [150, 158]], 5, BONE); drop(s, 556, 138, 62, 26, 11, C(INK), { px: 0 }); } }
    },
    theirs: {
      floor: 212, van: [300, 60], belly: [270, 130, 34], seams: [[98, 14, 200, 1], [184, 14, 90, .9], [246, 14, 90, .8], [402, 14, 190, 1], [560, 14, 130, .9]], bad: [[100, 60, 18, 40], [404, 70, 14, 40]], bad3: [[140, 60, 30, 46], [290, 100, 80, 14], [330, 26, 60, 12], [586, 80, 30, 60]], turn: [[212, 66, 24, -9], [268, 66, 24, 12], [324, 66, 20, -13], [365, 70, 20, 16], [286, 128, 70, -3]],
      flaps: [[120, 30, 30, 76, 14], [402, 40, 20, 84, -8]], sacks: [[268, 26, 40, 30, 0], [310, 22, 18, 18, 0], [102, 24, 18, 24, 0], [424, 210, 16, 24, 0]], runs: [[268, 54, 84, 4], [290, 48, 60, 2], [246, 50, 40, 2]], pools: [[220, 262, 90, 7], [470, 236, 60, 7]],
      more: (s, d) => { if (d) { s.blot(230, 184, 22 * d, 7 * d, (x, y) => T(clamp(.55 - vnoise(x * .2, y * .2, 2) * .5), d > 1 ? X : Q), 5, .5); } if (d > 1) { s.blot(230, 182, 15 * d, 4 * d, C(INK), 6, .5); s.curve([[110, 172], [226, 196], [340, 172]], C(INK), 2); for (const [x, n] of [[96, 20], [140, 34], [186, 50], [226, 56], [262, 46], [310, 30], [350, 24]]) run(s, x, 202, d > 2 ? n : n * .4, d); /* wardrobe: something is leaning on it from inside */ const w = d > 2 ? 14 : 6; s.poly([[481 - w, 40], [481, 38], [481 + w * .6, 100], [481, 214], [481 - w, 206], [481 - w * 1.4, 120]], (x, y) => T(step(.15 + vnoise(x * .3, y * .1, 6), 3), R)); s.path([[481 - w, 40], [481 - w * 1.4, 120], [481 - w, 206]], C(BONE)); for (const [y, n] of [[80, 60], [120, 70], [160, 56]]) run(s, 478, y, n, 3); crack(s, [[552, 60], [562, 100], [548, 150]], d, BONE); } }
    },
    spare: {
      floor: 214, van: [320, 60], belly: [420, 130, 32], seams: [[128, 14, 200, 1], [190, 14, 130, .9], [246, 14, 130, 1], [402, 14, 130, 1], [462, 14, 150, 1], [504, 14, 200, 1]], bad: [[128, 50, 20, 34], [420, 70, 24, 40]], bad3: [[60, 70, 40, 50], [440, 70, 44, 54], [210, 70, 34, 48], [320, 124, 60, 14]], turn: [[326, 66, 76, -6]],
      flaps: [[190, 34, 28, 74, 12], [462, 34, 26, 80, -14], [60, 40, 24, 70, 8]], sacks: [[430, 26, 40, 32, 0], [474, 22, 18, 20, 0], [126, 30, 20, 24, 0], [390, 24, 16, 16, 0], [22, 60, 20, 30, 0]], runs: [[430, 56, 90, 4], [410, 50, 50, 2], [452, 52, 70, 3], [126, 52, 40, 2]], pools: [[330, 252, 100, 8], [60, 262, 50, 6]],
      more: (s, d) => { if (d) s.blot(380, 188, 16 * d, 6 * d, (x, y) => T(clamp(.5 - vnoise(x * .2, y * .2, 2) * .5), d > 1 ? X : Q), 5, .5); if (d > 1) { s.blot(380, 187, 10 * d, 4 * d, C(INK), 6, .5); s.curve([[206, 176], [340, 182], [488, 178]], (x, y) => T(step(.3 + vnoise(x * .2, y * .2, 3) * .6, 3), R), d + 1); for (const [x, n] of [[232, 40], [286, 30], [330, 44], [372, 52], [402, 46], [450, 34]]) run(s, x, 200, d > 2 ? n : n * .4, d); for (const [x, y] of [[472, 98], [452, 130], [500, 160], [20, 190], [64, 170], [40, 226]]) run(s, x, y, d * 13, d); for (let i = 0; i < 4 * d; i++) { const y = 34 + (hash(i, 3) * 18 | 0) * 4, x = 270 + hash(i, 4) * 60; s.line(x, y, x + 40, y + 6 + hash(i, 5) * 14, C(INK), 3); } } }
    }
  };

  const base = {};
  /* o.top: furniture drawn separately, laid over the wall before it all bends */
  function room(id, d, o = {}) {
    const N = W * H, A = PLAN[id]; let b = base[id]; if (!b) { b = { s: new Surface(W, H), l: new Light(W, H) }; const r = KD.rooms[id]; r.paint(b.s, 0, {}); r.light(b.l, 0, {}); b.paper = b.s.paper; base[id] = b; }
    const s = b.s.clone(), l = new Light(W, H); l.v.set(b.l.v); const on = b.paper || Uint8Array.from({ length: N }, (_, k) => WALL[id](k % W, k / W | 0) ? 1 : 0), k = d - 1, top = o.top; if (d) {
      const fy = A.floor;
      /* damp from the skirting up, from the ceiling down, and out of every seam */
      damp(s, on, (x, y) => { const lo = [9, 26, 44][k] * (.4 + 1.3 * fbm(x / 40, 3, 21)) - (fy - 6 - y), hi = [4, 20, 34][k] * (.2 + 1.4 * fbm(x / 34, 9, 22)) - (y - 22); let v = Math.max(lo, hi); for (const [sx, y0, y1, g] of A.seams) if (y > y0 && y < y1) v = Math.max(v, [5, 13, 20][k] * g * (.2 + 1.5 * fbm(y / 22, sx, 23)) - Math.abs(x - sx)); return v; }, [.55, .75, .9][k]);
      const hole = Z.field();
      if (d === 1) { for (const [x, y0, y1] of A.seams) { const a = lerp(y0, y1, .2 + hash(x, 1) * .3), n = 18 + hash(x, 2) * 22; Z.tear(hole, [[x, a], [x + 1, a + n / 2], [x, a + n]], 2.2, { rag: 1, seed: x }); } } else {
        for (const [x, y0, y1, g] of A.seams) { const n = (y1 - y0) * (d > 2 ? .96 : .62 * g), a = y0 + (y1 - y0 - n) * hash(x, 4), w = (d > 2 ? 15 : 7) * g; Z.tear(hole, [[x, a], [x + (hash(x, 5) - .5) * 12, a + n * .35], [x + (hash(x, 6) - .5) * 14, a + n * .7], [x, a + n]], t => w * (.35 + .9 * vnoise(t * 5, x, 8)) * smooth(0, .12, t) * smooth(1, .9, t), { rag: d > 2 ? 5 : 3, seed: x }); }
        for (const [x, y, rx, ry] of A.bad.concat(d > 2 ? A.bad3 : [])) Z.oval(hole, x, y, d > 2 ? rx * 1.25 : rx * .8, d > 2 ? ry * 1.25 : ry * .8, { rag: d > 2 ? 7 : 5, seed: x + y });
      }
      open(s, l, hole, on, Math.max(2, d)); A.more(s, d, hole);
      if (d > 1) { A.flaps.forEach(([x, y, w, n, a], i) => flap(s, x, y, d > 2 ? w : w * .7, d > 2 ? n : n * .6, a, i + 1)); }
      if (d > 1) A.runs.forEach(([x, y, n, w], i) => { if (d > 2 || i < 2) run(s, x, y, d > 2 ? n : n * .5, d > 2 ? w : 1 + (w > 2)); });
      A.sacks.forEach(([x, y0, rx, ry], i) => { const y = Math.max(y0, ry * (d > 2 ? 1 : .5) + 8); const q = d === 1 ? 0 : d === 2 ? (i < 2 ? .5 : 0) : 1; if (q) sack(s, x, y, rx * q, ry * q, { seed: i + 3 + id.length, raw: rx < 15 && i % 2 }); });
      /* floor: what comes up between the boards */
      if (d > 1) { const [vx, vy] = A.van; for (let i = 0; i < (d > 2 ? 13 : 6); i++) { const x0 = 20 + (i + hash(i, id.length, 7)) * 600 / (d > 2 ? 13 : 6), w = d > 2 ? 7 : 3.4; for (let y = fy + 3; y < H; y++) { const e = (y - fy) / (H - fy), x = vx + (x0 - vx) * (y - vy) / (fy - vy) + (vnoise(y * .3, i, 3) - .5) * 3, n = smooth(.4, .75, vnoise(y * .13, i, 9)), r = w * (.25 + .75 * e) * n; if (n < .05) continue; for (let q = Math.round(-r * 1.4); q <= r * 1.4; q++) { const a = Math.abs(q) / (r * 1.4 + .5); s.px(x + q, y, a > .74 ? C(INK) : vnoise((x + q) * .2, y * .5, 4) > .68 && d > 2 ? C(RED) : C(SCAB)); } } } A.pools.slice(0, d === 2 ? 1 : 9).forEach(([x, y, rx, ry], i) => pool(s, x, y, d > 2 ? rx : rx * .55, d > 2 ? ry : ry * .6, i + 2)); } else s.tones(0, fy, W, H - fy, (x, y, t) => vnoise(x * .05, y * .22, 14) > .66 ? t * .62 : t);
      if (top) for (let q = 0; q < N; q++) if (top[q] !== CLEAR) { s.hard[q] = top[q]; s.ramp[q] = 1; l.v[q] = Math.max(l.v[q], .8); }
      if (A.top) A.top(s, d);
      /* and none of it is straight any more */
      const lean = [1, 4, 10][k], heave = [0, 3, 9][k], [bx, bw, bh] = A.belly, sag = [0, .35, 1][k] * bh;
      bend(s, l, (x, y) => { let a = x, c = y; for (const [cx, cy, r, g] of A.turn) { const e = Math.hypot(x - cx, y - cy) / r; if (e < 1.35) { const q = g * [.35, .7, 1][k] * smooth(1.35, .85, e) * Math.PI / 180, dx = a - cx, dy = c - cy; a = cx + dx * Math.cos(q) + dy * Math.sin(q); c = cy + dy * Math.cos(q) - dx * Math.sin(q); } }
        const up = smooth(fy, 0, y); a += lean * Math.sin(y / 58 + x / 210) * (.4 + .6 * up); c -= sag * Math.exp(-(((x - bx) / bw) ** 2)) * smooth(130, 0, y); c += lean * .7 * Math.sin(x / 120 + 1) * up; if (y > fy - 8) c += heave * Math.sin(x / 46 + 2) * smooth(fy - 8, fy + 26, y) * smooth(H + 8, H - 30, y); return [a, c]; }, b.s);
      /* light: less of it, and none in the corners. What is wet still shines */
      const am = [.86, .8, .72][k], dark = [.25, .5, .92][k]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = y * W + x, e = Math.max(smooth(90, 0, x), smooth(W - 90, W, x)) * (.55 + .45 * Math.max(smooth(150, 0, y), smooth(200, H, y))), n = .8 + .4 * fbm(x / 26, y / 26, 41), red = s.ramp[q] === R || s.ramp[q] === X; l.v[q] *= am * (1 - dark * clamp(e * n)) * (red ? 1.12 : 1); if (d > 2 && s.hard[q] !== CLEAR && e * n > .86) s.hard[q] = INK; }
    } else if (top) for (let q = 0; q < N; q++) if (top[q] !== CLEAR) { s.hard[q] = top[q]; s.ramp[q] = 1; }
    if (!d && id === 'kitchen') s.rect(573, 84, 6, 24, T(.62, P));
    return s.resolve(l);
  }
  KD.wreck = { room, base, inside, sack, flap, run, pool, PLAN };
})();
