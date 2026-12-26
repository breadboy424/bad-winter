/* KEEP IT DOWN :: house.js
   Four rooms, 640x270 each. A room is: paint (walls and fixed things), over (whoever is there and whatever stands in front of
   them), light, veins, spots. The hallway is not drawn by hand: it is the same ray-cast corridor the walks go through. */
(function () {
  const KD = globalThis.KD, { T, C, hash, vnoise, fbm, clamp, lerp, smooth, Surface, Light } = KD, { P, R, B, K, V, X, M, S, F, L, D, U, W, Q } = KD.R;
  const { INK, BONE, SAGE, MUST, SCAB, ART } = KD, RW = 640, RH = 270;

  /* -------------------------------------------------------------------- kit */
  const paper = (x, y, d = 0, seed = 1) => {               // mustard stripe with a small repeated sprig
    const u = ((x % 22) + 22) % 22, v = ((y + (Math.floor(x / 22) & 1) * 15) % 30 + 30) % 30; let t = u < 11 ? .64 : .55; if (u === 0 || u === 10) t = .42; else if (u === 2 || u === 8) t = .5;
    if (u > 13 && u < 20 && v > 6 && v < 17) { const a = Math.abs(u - 16.5), b = v - 11; if ((a < 1 && b > -1) || Math.abs(a - Math.abs(b) * .6) < .7 && b < 3) t = .36; if (a < 1.2 && b < -2) t = .84; }
    return T(t + (vnoise(x * .03, y * .04, seed) - .5) * .16 - d * .03 * vnoise(x * .02, y * .02, seed + 2), P);
  };
  const text = (s, str, x, y, p, sc = 1) => { for (const ch of str) { const g = KD.font.glyph(ch); g.forEach((col, i) => { for (let j = 0; j < 8; j++) if (col >> j & 1) s.rect(x + i * sc, y + j * sc, sc, sc, p); }); x += (g.length + 1) * sc; } };
  const slab = (s, x, y, w, h, t, r, o = {}) => { s.rect(x, y, w, h, (a, b) => T(clamp(t + (o.grain ? (vnoise(a * .05, b * .7, o.grain) - .5) * .3 : (vnoise(a * .05, b * .05, 3) - .5) * .12) - (b - y) / h * (o.fall || .12)), r)); s.rect(x, y, w, 1, T(clamp(t + .3), r)); s.rect(x, y, 1, h, T(clamp(t + .15), r)); s.frame(x - 1, y - 1, w + 2, h + 2, C(INK)); };
  const cab = (s, x, y, w, h, hx) => { slab(s, x, y, w, h, .52, P); s.frame(x + 4, y + 4, w - 8, h - 8, T(.2, P)); s.rect(x + 5, y + h - 6, w - 10, 1, T(.75, P)); s.rect(x + w - 6, y + 5, 1, h - 10, T(.75, P)); s.rect(hx, y + (h > 40 ? 6 : 5), 2, 9, C(BONE)); s.rect(hx + 2, y + (h > 40 ? 7 : 6), 1, 9, C(INK)); };
  const lino = (s, y0, cx, tone = .5, ramp = P) => { for (let y = y0; y < RH; y++) for (let x = 0; x < RW; x++) { const z = 74 / (y - 126), u = (x - cx) * z / 17, v = z * 13, c = (Math.floor(u) + Math.floor(v)) & 1, e = Math.min(u - Math.floor(u), v - Math.floor(v)); s.px(x, y, T(clamp((c ? tone + .24 : tone - .12) - (e < .05 ? .2 : 0) + (vnoise(x * .05, y * .1, 9) - .5) * .16), ramp)); } };
  const skirting = (s, x0, x1, y) => { s.rect(x0, y - 11, x1 - x0, 11, T(.3, P)); s.rect(x0, y - 11, x1 - x0, 1, T(.7, P)); s.rect(x0, y - 1, x1 - x0, 1, C(INK)); };
  const shade = (s, x, y, w, h, amt) => s.tones(x, y, w, h, (a, b, t) => t * amt);

  /* ----------------------------------------------------------------- KITCHEN */
  const kitchen = {
    name: 'KITCHEN', start: 90,
    spots: { sink: [150, 120, 76, 38], food: [360, 126, 52, 30], calendar: [104, 50, 40, 58], table: [462, 172, 172, 60], fridge: [6, 32, 84, 184], hall: [574, 34, 64, 142], diane: [228, 28, 130, 238], diane2: [430, 88, 66, 92], greg: [344, 96, 74, 88], dale: [506, 90, 92, 90] },
    tube: [300, 14],
    paint(s, d) {
      s.rect(0, 0, RW, 20, (x, y) => T(.62 - y * .012 + (vnoise(x * .04, y * .2, 5) - .5) * .12, P)); s.rect(0, 20, RW, 3, T(.24, P)); s.rect(0, 22, RW, 1, C(INK));
      s.rect(0, 23, RW, 178, (x, y) => paper(x, y, d, 11));
      lino(s, 200, 320, .46); skirting(s, 412, 576, 201);
      /* calendar */
      s.rect(107, 53, 36, 56, C(INK)); slab(s, 105, 51, 35, 55, .9, B, { fall: .1 }); s.rect(105, 51, 35, 12, T(.3, P)); text(s, 'NOV', 113, 53, C(BONE));
      for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const x = 107 + c * 4.6, y = 66 + r * 7.4; s.frame(x, y, 5, 8, C(MUST)); if (r * 7 + c < 30) s.px(x + 2, y + 2, C(INK)); } if (d > 1) s.rect(107 + 4.6, 66 + 7.4, 5, 8, C(SCAB));
      /* fridge */
      slab(s, 8, 36, 78, 178, .78, B, { fall: .26 }); s.rect(8, 92, 78, 3, C(INK)); s.rect(8, 95, 78, 1, C(BONE)); for (const [y, h] of [[62, 24], [102, 36]]) { s.rect(72, y, 5, h, T(.5, B)); s.rect(72, y, 2, h, C(BONE)); s.rect(77, y + 1, 1, h, C(INK)); } s.rect(8, 208, 78, 6, C(INK)); s.grad(9, 97, 5, 110, .9, .5, B);
      if (d > 1) for (let q = 0; q < 26; q++) s.px(10 + hash(q, 1) * 74, 196 - hash(q, 2) ** 2 * 60, C(q % 3 ? MUST : SCAB));
      /* window over the sink: dark by five */
      slab(s, 180, 36, 86, 84, .7, P); s.rect(186, 42, 74, 72, C(INK)); for (let y = 42; y < 114; y++) for (let x = 186; x < 260; x++) { const n = vnoise(x * .06, y * .05, 31); if (y > 84 + n * 9) s.px(x, y, T(.32 + (y - 84) / 120, D)); } s.rect(234, 74, 9, 8, C(MUST)); s.rect(236, 76, 2, 4, C(BONE)); s.rect(222, 42, 3, 72, T(.62, P)); s.rect(186, 77, 74, 3, T(.62, P)); s.poly([[188, 44], [204, 44], [190, 70]], T(.5, D));
      for (const m of [0, 1]) for (let y = 34; y < 100; y++) { const w = 20 - 7 * Math.sin((y - 34) / 66 * 3.1), x0 = m ? 266 - w : 180; for (let x = 0; x < w; x++) s.px(x0 + x, y, T(clamp(.62 + .3 * Math.sin((x0 + x) * .95) - (y - 34) / 260), B)); } s.rect(176, 32, 94, 3, T(.8, U)); s.rect(176, 35, 94, 1, C(INK));
      /* wall cabinets and the counter */
      for (let i = 0; i < 3; i++) cab(s, 282 + i * 44, 30, 43, 60, 282 + i * 44 + (i & 1 ? 4 : 36)); s.rect(281, 91, 133, 4, C(INK));
      s.rect(94, 118, 320, 33, (x, y) => T(((x % 11) === 0 || (y - 118) % 11 === 0) ? .5 : .84 + (hash(x / 11 | 0, y / 11 | 0, 6) - .5) * .14, B));
      slab(s, 92, 151, 324, 8, .86, B); s.rect(92, 159, 324, 2, C(INK)); for (let i = 0; i < 7; i++) if (i < 5) { cab(s, 94 + i * 50, 176, 49, 34, 94 + i * 50 + 24); slab(s, 94 + i * 50, 162, 49, 12, .5, P); s.rect(94 + i * 50 + 20, 167, 9, 2, C(BONE)); } s.rect(92, 210, 324, 6, C(INK));
      /* sink */
      s.rect(190, 150, 68, 5, C(INK)); s.rect(193, 151, 62, 4, T(.42, B)); s.curve([[222, 150], [222, 128], [230, 122], [238, 126], [238, 136]], C(BONE), 3); s.curve([[224, 150], [224, 130], [231, 125], [237, 128]], C(INK)); s.rect(212, 145, 5, 5, C(BONE)); s.rect(230, 145, 5, 5, C(BONE));
      for (const [x, h] of [[166, 15], [174, 13], [158, 14]]) { s.rect(x, 151 - h, 7, h, T(.55, B)); s.rect(x, 151 - h, 1, h, C(BONE)); s.rect(x + 6, 151 - h, 1, h, C(INK)); s.rect(x, 151 - h, 7, 1, C(BONE)); }
      /* stove, with a plate nobody has moved */
      slab(s, 346, 151, 68, 64, .8, B, { fall: .3 }); s.rect(346, 158, 68, 2, C(INK)); s.rect(354, 172, 52, 28, C(INK)); s.rect(357, 175, 46, 22, T(.22, U)); s.rect(352, 166, 56, 3, C(BONE)); for (let i = 0; i < 5; i++) { s.ellipse(354 + i * 13, 162, 2, 2, C(INK)); }
      s.ellipse(374, 149, 22, 4, C(INK)); s.ellipse(374, 147, 21, 4, T(.8, B)); for (let y = 134; y < 148; y++) for (let x = 356; x < 392; x++) { const u = (x - 374) / 17, v = (147 - y) / 13; if (u * u + v * v < 1) s.px(x, y, T(.45 + .55 * hash((x + y) >> 2, (x - y) >> 2, 5), B)); } s.curve([[357, 146], [364, 136], [375, 133], [386, 137], [391, 146]], C(INK));
      /* clock */
      s.ellipse(500, 52, 15, 15, C(INK)); s.ellipse(500, 52, 13, 13, T(.95, B)); s.line(500, 52, 500, 62, C(INK), 2); s.line(500, 52, 499, 42, C(INK)); for (let q = 0; q < 12; q++) s.px(500 + 11 * Math.sin(q * Math.PI / 6), 52 - 11 * Math.cos(q * Math.PI / 6), C(INK));
      /* doorway to the hall */
      slab(s, 570, 30, 70, 186, .66, P); s.rect(578, 38, 62, 178, C(INK)); for (let y = 38; y < 216; y++) for (let x = 578; x < 640; x++) s.px(x, y, T(clamp(.16 + (x - 578) / 260 + (((x - 578) * 1.2 | 0) % 14 < 2 && y < 130 ? .07 : 0) - Math.abs(y - 130) / 700), P)); s.poly([[578, 216], [640, 196], [640, 216]], T(.4, U)); s.rect(576, 38, 2, 178, C(INK));
      /* the tube */
      s.rect(214, 12, 172, 9, C(INK)); s.rect(216, 13, 168, 6, C(BONE)); s.rect(216, 13, 8, 6, C(MUST)); s.rect(376, 13, 8, 6, C(MUST)); if (d) s.rect(376, 13, 8, 6, C(INK));
    },
    light(l, d) { l.ambient([1.12, 1.02, .84, .66][d]); l.point(300, 20, 360, 260, .5); l.point(300, 14, 150, 60, .35); l.point(470, 196, 190, 90, .22); l.vignette(.36 + d * .1); },
  };

  /* ------------------------------------------------------------- the corridor */
  /* half-width 1, height 2.4, eye at 1.45. Kitchen opening, bathroom on the left; front door, my door, the spare room on the right */
  const HL = 4.4, EYE = 1.45, FOC = 232;
  const DOORS = { L: [['kitchen', .7, 1.14], ['bathroom', 1.55, 2.2]], R: [['front', .74, 1.24], ['mine', 1.62, 2.22], ['spare', 2.9, 3.6]] };
  const papr = (z, h, d, side) => { const u = z * 13, n = Math.floor(u), f = u - n; let t = f < .5 ? .6 : .5; if (f < .06 || (f > .44 && f < .52)) t = .36; const v = (h * 7 + (n & 1) * .5) % 1; if (f > .66 && f < .84 && v > .35 && v < .6) t = .3; return t + (vnoise(z * 6, h * 7, 5 + side) - .5) * .2 - d * .02; };
  function wallTex(side, z, h, d, o) {
    const list = side < 0 ? DOORS.L : DOORS.R;
    for (const [id, a, b] of list) {
      if (z < a - .07 || z > b + .07 || h > 2.12) continue; if (z < a || z > b || h > 2.05) return [h > 2.1 || z < a - .05 || z > b + .05 ? .15 : .62, P];
      const u = (z - a) / (b - a);
      if (id === 'kitchen') return o.lit.kitchen ? (h > 1.42 && h < 1.92 && z > a + .1 && z < a + .34 ? [(h < 1.44 || h > 1.9 || z < a + .11 || z > a + .33 || Math.abs(z - a - .22) < .006) ? 0 : .5, P] : h > 1.18 && h < 1.4 ? [((h * 22) % 1 < .12 || (z * 22) % 1 < .12) ? .4 : .85, B] : [h < .1 ? .7 : h < .95 ? .5 : h < 1 ? .95 : clamp(.66 + (Math.floor(z * 26) & 1) * .12), P]) : [.1, P];
      const open = o.open === id ? o.ajar : 0; if (open && u < open) return id === 'bathroom' ? [clamp(.95 - Math.abs(h - 1.5) * .25), B] : [0, P];
      const uu = open ? (u - open) / (1 - open) : u; if (h < .04) return [0, P];
      let t = id === 'front' ? .42 : .54, r = id === 'front' ? U : P; const px = Math.abs(uu - .5), rows = [[.22, .92], [1.08, 1.86]];
      for (const [p, q] of rows) if (h > p && h < q && px < .36) { const e = Math.min(h - p, q - h, (.36 - px) * .6); t += e < .035 ? -.3 : e < .06 ? .22 : -.05; }
      if (id === 'front' && h > 1.3 && h < 1.8 && px < .24) { t = h > 1.5 ? .5 : .3; r = L; if (px < .02 || Math.abs(h - 1.55) < .02) t = 0; }
      if (Math.abs(uu - (side < 0 ? .1 : .12)) < .045 && h > .96 && h < 1.05) return [1, K]; if (Math.abs(uu - (side < 0 ? .1 : .12)) < .055 && h > .92 && h < .97) return [0, K];
      return [t + (vnoise(u * 3, h * 22, 9) - .5) * .12, r];
    }
    if (h < .13) return [h > .115 ? .7 : .28, P]; if (h > .84 && h < .9) return [h > .885 ? .85 : h < .85 ? .08 : .5, P];
    if (h < .84) { const f = (z * 4.6) % 1; return [(f < .06 ? .12 : f < .11 ? .62 : .4) + (vnoise(z * 8, h * 3, 6) - .5) * .1, P]; }
    if (h > 2.3) return [h < 2.32 ? .1 : .6, P];
    if (side < 0 && z > 2.62 && z < 2.74 && h > 1.42 && h < 1.6) return [z < 2.64 || h < 1.44 ? 0 : .9, B];
    if (side > 0 && z > 1.3 && z < 1.56 && h > 1.62 && h < 1.68) return [h < 1.635 ? 0 : .8, U];
    return [papr(z, h, d, side), P];
  }
  /* how wet this bit of the hall is: up from the skirting, down from the ceiling, out from each casing. One patch by the thermostat first */
  let BR = 1;
  function wet(hit, side, z, h, X_, d) {
    if (hit === 3) return 0; const R = [0, .3, .5, .6][d] * BR, G = [1, .52, .5, .49][d], pt = (u, q) => clamp((fbm(u * 2.4, q * 3.7, 9) - G) * 4.2); if (hit === 2) { const e = 1 - Math.abs(X_), q = R * .6 * pt(z, 8 + side); return q > .02 ? 1 - e / q : 0; }
    const rag = .5 + 1 * fbm(z * 9, h * 5, 5 + side); let a = 0; const add = (out, u, q, g) => { const v = R * g * pt(u, q) * rag; if (out >= 0 && v > .02) a = Math.max(a, 1 - out / v); };
    if (h > .13) add(h - .13, z, 1 + side, .9); let n = 2 + side * 5; for (const [, a0, b0] of side < 0 ? DOORS.L : DOORS.R) { n += 3; if (z < a0 - .06 && h < 2.2) add(a0 - .06 - z, h, n, .8); if (z > b0 + .06 && h < 2.2) add(z - b0 - .06, h, n + 1, .8); }
    if (side < 0) { const e = Math.hypot((z - 2.5) / .26, (h - 1.78) / (h < 1.78 ? .7 : .26)); a = Math.max(a, 1 - e + (fbm(z * 7, h * 5, 3) - .5) * .5); } for (const [, a0, b0] of side < 0 ? DOORS.L : DOORS.R) if (z > a0 - .06 && z < b0 + .06 && h < 2.12) return 0; return a;
  }
  /* camera {x, z, yaw, bob}. -> fills idx-ready Surface tone/ramp. back: walking the other way */
  function cast(s, cam, d, o) {
    BR = 1 + .1 * (o.br || 0); if (!s.wet) s.wet = new Uint8Array(s.w * s.h); const { w, h } = s, cy = o.cy || 112, cx = o.cx || w / 2, sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw), eye = EYE + (cam.bob || 0);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = (i - cx) / FOC, v = -(j - cy) / FOC, dx = cs * a + sn, dz = cs - sn * a; let t = 1e9, hit = 0;
      const tx = dx > 1e-5 ? (1 - cam.x) / dx : dx < -1e-5 ? (-1 - cam.x) / dx : 1e9; if (tx < t) { t = tx; hit = dx > 0 ? 1 : -1; }
      const ty = v > 1e-5 ? (2.4 - eye) / v : v < -1e-5 ? -eye / v : 1e9; if (ty < t) { t = ty; hit = v > 0 ? 3 : 2; }
      const te = dz > 1e-5 ? (HL - cam.z) / dz : dz < -1e-5 ? (-1.2 - cam.z) / dz : 1e9; if (te < t) { t = te; hit = dz > 0 ? 4 : 5; }
      const X_ = cam.x + dx * t, Y_ = eye + v * t; let Z_ = cam.z + dz * t; let q;
      const zt = o.back ? HL - .5 - Z_ : Z_;
      if (hit === 1 || hit === -1) q = wallTex(o.back ? -hit : hit, zt, Y_, d, o);
      else if (hit === 2) { const e = Math.abs(X_); if (e < .56) { const b = e > .47 && e < .51, k = (Math.floor(zt * 7) + Math.floor((X_ + 5) * 7)) & 1; q = [b ? .7 : .34 + k * .1 + (vnoise(X_ * 20, zt * 20, 4) - .5) * .2, P]; } else { const f = (X_ * 6 + 30) % 1; q = [(f < .07 ? .08 : .56) + (vnoise(X_ * 30, zt * 3, 6) - .5) * .3, U]; } }
      else if (hit === 3) { const lamp = Math.hypot(X_, (zt - 1.9) * 1.0); q = lamp < .2 ? [1, K] : lamp < .24 ? [0, K] : [.62 + (vnoise(X_ * 4, zt * 4, 3) - .5) * .16, P]; }
      else {                                              // the end: the living room, or the kitchen if we're walking back
        const e = Math.abs(X_); if (e > .8 || Y_ > 2.08) q = e < .86 && Y_ < 2.14 ? [.7, P] : [papr(X_ + 3, Y_, d, 0), P];
        else if (o.back) q = [clamp(.98 - Math.abs(Y_ - 1.5) * .2 - (Y_ < .9 ? .35 : 0)), L];
        else { const g = o.tv === undefined ? .7 : o.tv, c = Math.hypot(X_ - .4, (Y_ - 1) * .9); const tvv = X_ > .38 && Y_ > .62 && Y_ < 1.1, head = Math.hypot((X_ + .2) / .1, (Y_ - 1.16) / .13) < 1; q = Y_ < .14 ? [.3 + .3 * g, U] : tvv ? (X_ < .42 || Y_ < .66 || Y_ > 1.06 ? [0, P] : [g > .75 ? 1 : .7, K]) : head ? [.9 * g, S] : Y_ < .98 && X_ < .3 && X_ > -.7 ? [Y_ > .95 ? .1 : .34 * g + (((X_ + Y_) * 26 | 0) & 1) * .08, V] : Y_ > 1.36 && Y_ < 1.86 && X_ > -.45 && X_ < .1 ? [.3 + .2 * Math.sin(X_ * 90), P] : [clamp((.8 - c * .3) * g), P]; }
      }
      const dl = Math.hypot(zt - 1.9, X_), lit = (o.gain || 1) * (.52 + .82 / (1 + dl * dl * .55) + (o.lit.kitchen && !o.back && zt < 1.6 ? .22 : 0)) * (hit === 4 && !o.back && Math.abs(X_) < .8 ? 1.25 : 1) * clamp(1.15 - t * .045), far = hit === 4 && !o.back && Math.abs(X_) < .8 && Y_ < 2.08, dk = !d ? 1 : far ? [1, 1, .85, .7][d] : d === 1 ? .88 : [0, 0, .56, .46][d] + [0, 0, .34, .34][d] * smooth(2.2, 0, HL - zt) + (o.back ? .2 * smooth(1.8, 0, zt) : 0);
      const k = j * w + i, r = q[1]; s.hard[k] = 255; s.ramp[k] = r; s.tone[k] = r === K ? q[0] * (hit === 3 && d > 1 ? .55 : 1) : q[0] * lit;
      if (d) { if (d > 1) { if (d > 2 && r !== K && r !== B) { s.ramp[k] = V; s.tone[k] *= .94; } } const a = far || r === K ? 0 : wet(hit, o.back ? -hit : hit, zt, Y_, X_, d); s.tone[k] *= dk; if (a > .02) { const w0 = s.ramp[k], w1 = clamp((.3 + .42 * clamp(q[0])) * (1 - .8 * smooth(.55, 1, a))); KD.rot.soak(s, k, i, j, clamp(a)); if (s.ramp[k] === Q && w0 !== Q) s.tone[k] = Math.max(s.tone[k], w1 * [1, .9, .8, .8][d]); } }
    }
  }
  const at = (X_, Y_, Z_) => [330 + FOC * X_ / Z_, 112 - FOC * (Y_ - EYE) / Z_];
  const door = (sd, a, b) => { const p = at(sd, 2.05, a), q = at(sd, 2.05, b), x0 = Math.max(0, Math.min(p[0], q[0])), x1 = Math.min(RW, Math.max(p[0], q[0])), y = Math.max(16, Math.max(p[1], q[1])); return [Math.round(x0), Math.round(y), Math.round(x1 - x0), Math.round(Math.min(262, at(sd, 0, b)[1]) - y)]; };
  const coats = (s, d) => {
      /* coats between the front door and mine */
      const peg = [[484, 71, 9, 96, .62, P], [494, 68, 10, 118, .8, D], [507, 64, 12, 108, .5, U]]; for (const [x, y, w, h, t, r] of peg) {
        const out = [[x - 1, y], [x + 3, y], [x + w * .7, y + 13], [x + w * .95, y + 40], [x + w * .8, y + h * .72], [x + w * .62, y + h], [x - w * .35, y + h - 7], [x - w * .55, y + h * .66], [x - w * .8, y + 38], [x - w * .5, y + 11]];
        s.poly(out, (a, b) => T(clamp(t - .3 * smooth(.45, .75, vnoise(a * .28, b * .02, x)) - (b - y) / 500 + (a - x > w * .5 ? .16 : 0)), r)); s.path([...out, out[0]], C(INK)); s.line(x + w * .38, y + 16, x + w * .3, y + h * .7, C(INK)); s.line(x - w * .3, y + 16, x - w * .28, y + h * .66, C(INK)); s.line(x + 1, y + 6, x + 1, y + h - 5, C(INK)); s.px(x + 1, y - 2, C(BONE)); s.px(x + 1, y - 1, C(BONE)); }
      if (d > 1) s.tones(462, 60, 60, 130, (x, y, t) => t * [1, 1, .7, .55][d]);
  };
  const hallway = {
    name: 'HALLWAY', start: 150,
    spots: { kitchen: door(-1, .7, 1.14), bathroom: door(-1, 1.55, 2.2), front: door(1, .74, 1.24), mine: door(1, 1.62, 2.22), spare: door(1, 2.9, 3.6), living: [290, 80, 84, 104], coats: [476, 70, 34, 74], stain: [232, 60, 28, 60], dale: [4, 12, 186, 250] },
    paint(s, d) {
      cast(s, { x: 0, z: 0, yaw: 0 }, d, { cx: 330, lit: { kitchen: 1 }, tv: .8 });
      coats(s, 0);
    },
    light(l, d) { l.ambient(1); l.mul((x, y) => 1 - .35 * smooth(60, 0, Math.min(x + 60, RW - x + 20))); },
  };

  /* ------------------------------------------------------------- LIVING ROOM */
  const livingroom = {
    name: 'LIVING ROOM', start: 170,
    spots: { hall: [2, 34, 66, 176], dale: [48, 20, 182, 200], greg: [284, 28, 132, 196], couch: [250, 96, 326, 150], tv: [538, 92, 100, 100], window: [404, 24, 40, 74], photos: [240, 38, 64, 50] },
    paint(s, d) {
      s.rect(0, 0, RW, 16, (x, y) => T(.5 - y * .012, P)); s.rect(0, 16, RW, 5, T(.34, U)); s.rect(0, 20, RW, 1, C(INK)); s.rect(0, 21, RW, 175, (x, y) => paper(x + 7, y + 4, d, 41)); s.rect(0, 140, RW, 56, (x, y) => T(.42 + (vnoise(x * .4, y * .02, 6) - .5) * .3 - (x % 32 < 2 ? .28 : 0), U)); s.rect(0, 137, RW, 4, T(.75, U)); s.rect(0, 141, RW, 1, C(INK));
      for (let y = 196; y < RH; y++) for (let x = 0; x < RW; x++) { const z = 74 / (y - 126), u = (x - 320) * z / 9, v = z * 26, k = hash(x, y, 2); s.px(x, y, T(clamp(.34 + ((Math.floor(u) + Math.floor(v)) % 3 === 0 ? .1 : 0) + (k - .5) * .22 + (vnoise(x * .02, y * .05, 8) - .5) * .2), P)); } s.rect(0, 186, RW, 10, T(.3, U)); s.rect(0, 186, RW, 1, T(.8, U)); s.rect(0, 195, RW, 1, C(INK));
      /* opening to the hall */
      slab(s, 0, 28, 74, 182, .5, U, { grain: 4 }); s.rect(0, 36, 66, 174, C(INK)); for (let y = 36; y < 210; y++) for (let x = 0; x < 66; x++) s.px(x, y, T(clamp(.5 - x / 190 - Math.abs(y - 100) / 380), P)); s.rect(20, 36, 26, 60, T(.62, L)); s.frame(19, 35, 28, 62, C(INK)); s.poly([[0, 210], [0, 180], [66, 210]], T(.5, U));
      /* window, curtains shut badly */
      s.rect(330, 24, 104, 62, C(INK)); s.rect(374, 30, 14, 54, T(.3, D)); s.rect(378, 52, 6, 5, C(MUST)); s.rect(322, 20, 120, 4, T(.7, U)); for (let y = 24; y < 100; y++) for (let x = 324; x < 440; x++) { if (x > 373 && x < 388 - (y - 24) * .06) continue; s.px(x, y, T(clamp(.44 + .3 * Math.sin(x * .62 + Math.sin(y * .03) * .7) - (y - 24) / 420), P)); } s.rect(324, 100, 50, 1, C(INK)); s.rect(388, 100, 52, 1, C(INK));
      /* family photographs, straight */
      for (const [x, y, w, h, n] of [[242, 42, 26, 30, 1], [272, 38, 30, 24, 3], [274, 66, 24, 20, 2]]) { slab(s, x, y, w, h, .6, U); s.rect(x + 3, y + 3, w - 6, h - 6, T(.62, P)); for (let q = 0; q < n; q++) { const cx = x + w / 2 + (q - (n - 1) / 2) * 7; s.ellipse(cx, y + h * .45, 2, 3, C(BONE)); s.rect(cx - 3, y + h * .45 + 4, 7, h * .55 - 7, C(q & 1 ? SAGE : INK)); if (d > 1 && q === n - 1) s.rect(cx - 3, y + h * .45 - 4, 7, h * .55, C(d > 2 ? ART : SCAB)); } }
      /* lamp */
      s.rect(262, 130, 32, 4, T(.6, U)); s.rect(262, 134, 32, 1, C(INK)); s.rect(265, 135, 3, 60, C(INK)); s.rect(288, 135, 3, 60, C(INK)); s.rect(276, 108, 4, 22, C(MUST)); s.poly([[266, 108], [290, 108], [284, 88], [272, 88]], T(.96, L)); s.path([[266, 108], [290, 108], [284, 88], [272, 88], [266, 108]], C(INK));
      /* television on its stand, side on to us */
      s.rect(528, 192, 112, 40, T(.5, U)); s.rect(528, 190, 112, 3, T(.8, U)); s.frame(527, 189, 114, 44, C(INK)); s.poly([[536, 104], [566, 96], [640, 96], [640, 190], [566, 190], [536, 180]], T(.34, U)); s.path([[536, 180], [536, 104], [566, 96], [640, 96]], C(INK), 2); s.line(566, 96, 566, 190, C(INK)); s.poly([[540, 112], [562, 107], [562, 176], [540, 172]], C(BONE)); s.curve([[590, 96], [572, 66], [560, 44]], C(MUST), 2); s.curve([[594, 96], [614, 64], [630, 46]], C(MUST), 2);
      for (let q = 0; q < 7; q++) s.rect(576, 110 + q * 9, 54, 4, C(INK));
    },
    light(l, d) { l.ambient([.84, .78, .62, .5][d]); l.point(278, 98, 170, 130, .62); l.point(540, 140, 380, 190, .62); l.point(540, 140, 80, 70, .4); l.point(180, 120, 120, 120, .22); l.vignette(.42 + d * .09); },
  };

  /* ---------------------------------------------------------------- BATHROOM */
  const bathroom = {
    name: 'BATHROOM', start: 130,
    spots: { hall: [14, 34, 86, 196], latch: [84, 118, 24, 26], mirror: [246, 36, 92, 82], sink: [236, 134, 112, 48], tub: [430, 150, 204, 80], towels: [148, 84, 64, 86] },
    paint(s, d) {
      s.rect(0, 0, RW, 20, (x, y) => T(.6 - y * .014, P)); s.rect(0, 20, RW, 2, C(INK)); s.rect(0, 22, RW, 94, (x, y) => T(.6 + (vnoise(x * .05, y * .05, 71) - .5) * .16, P));
      s.rect(0, 92, RW, 112, (x, y) => { const gx = x % 15 === 0, gy = (y - 92) % 15 === 0, h = hash(x / 15 | 0, (y - 92) / 15 | 0, 5); return gx || gy ? T(d > 1 && hash(x >> 2, y >> 2, 6) > .5 ? .5 : .4, d > 1 ? W : B) : T(.8 + (h - .5) * .16 + (x % 15 === 1 || (y - 92) % 15 === 1 ? .2 : 0), B); }); s.rect(0, 89, RW, 4, T(.4, P)); s.rect(0, 93, RW, 1, C(INK));
      for (let y = 204; y < RH; y++) for (let x = 0; x < RW; x++) { const z = 74 / (y - 126), u = (x - 320) * z / 8, v = z * 28, c = (Math.floor(u) + Math.floor(v)) & 1; s.px(x, y, T(c ? .86 : .22 + (vnoise(x * .1, y * .1, 4) - .5) * .2, B)); } s.rect(0, 203, RW, 1, C(INK));
      /* the door, and the only lock in the house */
      slab(s, 8, 26, 102, 204, .66, P); s.rect(15, 33, 88, 197, C(INK)); slab(s, 16, 34, 86, 196, .6, P, { grain: 3 }); for (const [y, h] of [[44, 70], [148, 72]]) { s.frame(28, y, 58, h, T(.25, P)); s.frame(29, y + 1, 58, h, T(.85, P)); }
      s.rect(88, 124, 12, 18, T(.7, U)); s.frame(87, 123, 14, 20, C(INK)); s.ellipse(94, 150, 5, 5, C(MUST)); s.ellipse(93, 149, 2, 2, C(BONE)); s.rect(90, 129, 16, 4, C(BONE)); s.rect(90, 133, 16, 1, C(INK)); s.rect(103, 126, 6, 11, C(MUST)); s.rect(103, 126, 1, 11, C(INK)); for (const [x, y] of [[92, 126], [97, 139], [105, 128]]) s.px(x, y, C(INK)); for (let q = 0; q < 14; q++) s.px(100 + hash(q, 1) * 5, 118 + hash(q, 2) * 28, C(q % 3 ? INK : BONE));
      /* towels */
      s.rect(146, 86, 68, 3, C(BONE)); s.rect(146, 89, 68, 1, C(INK)); for (const [x, w, h, t, r] of [[150, 28, 76, .85, B], [181, 28, 66, .55, V]]) { s.rect(x, 86, w, h, (a, b) => T(clamp(t + .16 * Math.sin(a * .7) - (b - 86) / 300), r)); s.frame(x - 1, 85, w + 2, h + 2, C(INK)); s.rect(x, 86 + h - 12, w, 3, T(.4, P)); }
      /* cabinet mirror and strip light */
      s.rect(242, 32, 100, 90, C(INK)); slab(s, 244, 34, 96, 86, .6, B); s.rect(249, 39, 86, 76, C(INK)); for (let y = 39; y < 115; y++) for (let x = 249; x < 335; x++) s.px(x, y, T(clamp(.34 + (Math.abs((x - 249) - (y - 39) * .8 - 20) < 6 ? .3 : 0) + (Math.abs((x - 249) - (y - 39) * .8 - 34) < 2 ? .3 : 0) + (y - 39) / 500), B)); if (d > 1) for (let q = 0; q < 40; q++) s.blot(249 + hash(q, 1, 3) * 86, 39 + (hash(q, 2, 3) > .5 ? hash(q, 3, 3) * 12 : 76 - hash(q, 3, 3) * 14), 3, 2, C(q % 4 ? INK : SCAB), q, .5);
      s.rect(250, 24, 84, 7, C(INK)); s.rect(252, 25, 80, 5, C(BONE));
      /* sink */
      s.poly([[232, 142], [352, 142], [342, 172], [318, 182], [266, 182], [242, 172]], (x, y) => T(clamp(.95 - (y - 142) / 90 - Math.abs(x - 280) / 260), B)); s.path([[232, 142], [352, 142], [342, 172], [318, 182], [266, 182], [242, 172], [232, 142]], C(INK)); s.ellipse(292, 146, 44, 4, T(.3, B)); s.ellipse(292, 147, 40, 3, T(d > 1 ? .7 : .5, d > 1 ? W : B)); s.rect(280, 182, 24, 32, (x, y) => T(.8 - (x - 280) / 50, B)); s.rect(279, 182, 1, 32, C(INK)); s.rect(304, 182, 1, 32, C(INK)); s.curve([[292, 142], [292, 128], [292, 126], [292, 138]], C(BONE), 5); s.rect(272, 134, 9, 6, C(BONE)); s.rect(303, 134, 9, 6, C(BONE)); s.rect(272, 140, 9, 1, C(INK)); s.rect(303, 140, 9, 1, C(INK)); s.curve([[292, 200], [292, 206], [300, 206]], C(MUST), 3);
      /* tub and curtain */
      s.rect(424, 40, 216, 3, C(BONE)); s.rect(424, 43, 216, 1, C(INK)); for (let y = 44; y < 172; y++) for (let x = 428; x < 520 - 8 * Math.sin(y * .03); x++) s.px(x, y, T(clamp(.62 + .34 * Math.sin(x * .42 + Math.sin(y * .02)) - (y - 44) / 500 - (y > 140 && d ? .3 : 0)), y > 146 - d * 14 && fbm(x / 8, y / 10, 6) > .5 && d ? W : B)); for (let q = 0; q < 8; q++) s.frame(430 + q * 11, 39, 4, 6, C(MUST));
      s.poly([[430, 166], [640, 166], [640, 232], [448, 232], [436, 214]], (x, y) => T(clamp(.95 - (y - 166) / 130), B)); s.rect(428, 160, 212, 7, T(.98, B)); s.rect(428, 167, 212, 2, C(INK)); s.path([[430, 168], [436, 214], [448, 232], [640, 232]], C(INK), 2); s.rect(588, 116, 12, 10, C(MUST)); s.curve([[594, 126], [594, 140], [582, 144]], C(BONE), 4); s.curve([[596, 116], [596, 60], [584, 52]], C(MUST), 3); s.poly([[574, 50], [590, 50], [594, 58], [570, 58]], C(BONE));
      s.blot(368, 224, 46, 9, T(.7, V), 5, .2);
    },
    light(l, d) { l.ambient([1.04, .94, .74, .58][d]); l.point(292, 28, 300, 240, .5); l.point(292, 28, 80, 50, .4); l.vignette(.5 + d * .1); },
  };

  KD.rooms = { kitchen, hallway, livingroom, bathroom };
  /* the hallway as a painted room, wet to stage d */
  const damp = (s, d, br = 0) => { cast(s, { x: 0, z: 0, yaw: 0 }, d, { cx: 330, lit: { kitchen: 1 }, tv: .8, br }); coats(s, d); };
  KD.hall = { damp, cast, HL, FOC, EYE };
})();
