/* BAD WINTER :: LIVING ROOM. She moves in here somewhere around the second act and does not move out. */
(function () {
  const BW = globalThis.BW, { T, C, hash, vnoise, fbm, smooth, clamp } = BW;
  const { P, R, B, K, V, X, M, S, F, L: LP, D } = BW.R;
  const BLK = C(0), BONE = C(1), WB = T(1, B), PLUM = C(2), VIO = C(3), DRY = C(4), RED = C(5);
  const TAU = Math.PI * 2;

  /* 3x5 type, for labels, spines and the weather */
  const F35 = {
    A: [7, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [7, 4, 4, 4, 7], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [7, 4, 5, 5, 7], H: [5, 5, 7, 5, 5], I: [2, 2, 2, 2, 2],
    K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [7, 5, 7, 4, 4], R: [7, 5, 6, 5, 5], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7],
    W: [5, 5, 7, 7, 5], Y: [5, 5, 2, 2, 2], 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '-': [0, 0, 7, 0, 0], ':': [0, 2, 0, 2, 0], '.': [0, 0, 0, 0, 2],
  };
  const text = (s, str, x, y, p) => { for (const ch of str) { const g = F35[ch]; if (g) g.forEach((r, j) => { for (let i = 0; i < 3; i++) if (r & 4 >> i) s.px(x + i, y + j, p); }); x += 4; } };

  /* box with hard black outline, top highlight and side shade */
  const box = (s, x, y, w, h, p, hi, sh) => { s.rect(x, y, w, h, p); if (hi) s.rect(x + 1, y + 1, w - 2, 1, hi); if (sh) s.rect(x + w - 2, y + 1, 1, h - 2, sh); s.frame(x, y, w, h, BLK); };

  const WALL_B = 146, FLOOR = 153;                 // bottom of paper / top of floor
  const LEAK = 97;                                 // x of the drip

  /* ------------------------------------------------------------- shell */
  const paper = (x, y, d) => {
    const m = ((x + 3) % 14 + 14) % 14;
    if (m === 0 || m === 2) return T(2 / 3, P);
    const row = (y + ((x + 3) / 14 & 1) * 9) % 18, k = m - 8;    // small sprig between the stripes
    if ((row === 4 && k === 0) || (row === 6 && k === 0) || (row === 5 && (k === -1 || k === 1)) || (row === 8 && k === 0)) return T(2 / 3, P);
    return T(1 / 3, P);
  };
  /* what is under the paper */
  const under = (x, y, d) => {
    const n = fbm(x / 13, y / 11, 31, 3), v = Math.abs(fbm(x / 22, y / 17, 77, 2) - .5);
    if (v < .012 + d * .004) return T(d > 2 ? .5 : .15, d > 2 ? M : V);
    return T(n > .6 ? 1 : n > .5 ? .5 + (n - .5) * 5 : n > .36 ? .5 : .5 - (.36 - n) * 3, V);
  };
  /* a strip of paper that has let go at the top and folded over itself */
  const peel = (s, x, y, w, h, d, seed) => {
    for (let i = 0; i < w; i++) {
      const jt = (vnoise(i / 3, seed, 3) * 5) | 0, jb = (Math.sin(i / w * 3 + seed) * 3) | 0;
      for (let j = jt; j < h + jb; j++) s.px(x + i, y + j, under(x + i, y + j, d));
    }
    for (let j = 0; j < h; j++) {                                // torn edges: a rim of white paper pulp
      const a = (vnoise(j / 3, seed, 9) * 3) | 0, b = (vnoise(j / 3, seed, 12) * 3) | 0;
      s.px(x - a, y + j, T(.9, B)); s.px(x + w + b, y + j, T(.9, B)); s.px(x + w + b - 1, y + j, BLK);
    }
    const by = y + h, len = 10 + (hash(seed, 2) * 12 | 0);         // the flap: paste side out
    for (let i = -1; i <= w; i++) {
      const sk = Math.sin(i / w * 3 + seed) * 3 | 0, l = len + ((i * (seed % 3 - 1)) / 3 | 0) + (vnoise(i / 4, seed, 5) * 3 | 0);
      for (let j = 0; j < l; j++) {
        const u = j / l, edge = i < 0 || i === w;
        s.px(x + i, by + sk + j, edge || j === l - 1 ? BLK : j < 2 ? T(1, B) : T(u < .3 ? 1 : u < .55 ? .74 : .5, i % 7 === 3 ? P : B));
      }
      s.tones(x + i + 2, by + sk + l, 1, 4, (a, b, t) => t * .25);
    }
  };
  const damp = (s, cx, cy, rx, ry, d, seed) => {                   // wet bloom: dark centre, rust tide line
    const f = (x, y) => { const a = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) / (1 + (vnoise(4 + Math.cos(a) * 2.4, 4 + Math.sin(a) * 2.4, seed) - .5) * .8); };
    const w = rx * 1.45 | 0, h = ry * 1.45 | 0;
    s.stain(cx - w, cy - h, w * 2, h * 2, V, (x, y) => f(x, y) < 1);
    s.tones(cx - w, cy - h, w * 2, h * 2, (x, y, t) => { const r = f(x, y); return r >= 1 ? t : r > .93 ? 1 : r > .7 ? .5 : r > .62 ? .8 : t > .5 ? .5 : .5 - (.62 - r) * .55; });
  };

  function shell(s, d) {
    s.rect(0, 27, 480, WALL_B - 27, (x, y) => paper(x, y, d));
    /* skirting */
    s.rect(0, WALL_B, 480, 7, T(1 / 3, P)); s.rect(0, WALL_B, 480, 1, T(.86, B)); s.rect(0, WALL_B + 1, 480, 1, BLK); s.rect(0, WALL_B + 6, 480, 1, BLK);
    /* ceiling + cove */
    s.rect(0, 0, 480, 22, T(1 / 3, P));
    for (const [x, y, n] of [[262, 4, 5], [410, 9, 7], [150, 14, 4]]) { let a = x, b = y; for (let i = 0; i < n * 6; i++) { s.px(a, b, BLK); a += 1; b += hash(i, x) > .7 ? 1 : hash(i, x) < .2 ? -1 : 0; b = clamp(b, 0, 20); } }
    s.rect(0, 21, 480, 1, BLK); s.rect(0, 22, 480, 2, T(.8, B)); s.rect(0, 24, 480, 2, T(1 / 3, P)); s.rect(0, 26, 480, 1, T(.62, P)); s.rect(0, 27, 480, 2, BLK);
    /* floor: boards running at the viewer, vanishing point (240,96) */
    s.rect(0, FLOOR, 480, 270 - FLOOR, (x, y) => {
      const z = (y - 96) / 60, u = (x - 240) / z + 1000, b = Math.floor(u / 23), e = u - b * 23;
      if (e < 1.1 / z) return BLK;
      const cut = 60 + hash(b, 7) * 110; if (Math.abs(y - (FLOOR + cut * .8)) < .6 || Math.abs(y - (FLOOR + 9 + hash(b, 3) * 40)) < .6) return BLK;
      const g = vnoise(u * 1.1, y / 26 + b * 9, 5);
      return T(g > .8 ? .15 : hash(b, 1) > .55 ? 1 / 3 : hash(b, 1) > .2 ? .38 : .26, P);
    });
    s.tones(0, FLOOR, 480, 5, (x, y, t) => t * (y - FLOOR) / 6);
  }

  /* ------------------------------------------------------------- window, x 118..210 */
  const WX = 128, WY = 34, WW = 70, WH = 58;
  /* the yard makes its own light: dithered here, ignores the lightmap */
  const E = (x, y, t, ramp) => { const st = BW.RAMPS[ramp || B], v = clamp(t) * (st.length - 1), i = Math.min(st.length - 2, v | 0); return C(st[((v - i) - .07) / .86 > BW.bayer(x, y) ? i + 1 : i]); };
  function windowView(s, d) {
    const e = (t, r) => (x, y) => E(x, y, t, r), [s0, s1] = [[.82, 1], [.5, .72], [.24, .46], [.16, .5]][d], wall = [.5, .28, 0, 0][d], wall2 = [.36, .14, .14, 0][d];
    s.rect(WX, WY, WW, WH, (x, y) => E(x, y, s0 + (y - WY) / 34 * (s1 - s0)));
    /* roofs across the yard */
    s.rect(WX, WY + 24, 25, 34, e(wall)); s.rect(WX + 25, WY + 32, 25, 26, e(wall2)); s.rect(WX + 50, WY + 17, 20, 41, e(wall));
    for (const [a, b, w] of [[0, 23, 26], [25, 31, 25], [49, 16, 21]]) { s.rect(WX + a, WY + b - 1, w, 2, BONE); s.rect(WX + a, WY + b + 1, w, 1, BLK); }
    s.rect(WX + 40, WY + 23, 5, 8, BLK); s.rect(WX + 39, WY + 22, 7, 1, BONE); s.rect(WX + 56, WY + 10, 1, 6, BLK); s.rect(WX + 53, WY + 11, 7, 1, BLK); s.rect(WX + 54, WY + 13, 5, 1, BLK);     // chimney, aerial
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
      s.rect(WX + 3 + i * 7, WY + 33 + j * 9, 4, 5, hash(i, j, 5) > [.55, .4, .5, .8][d] ? BONE : BLK);
      if (i < 2) s.rect(WX + 54 + i * 8, WY + 21 + j * 11, 4, 6, hash(i, j, 9) > [.7, .4, .5, .7][d] ? BONE : BLK);
      if (j < 1) s.rect(WX + 28 + i * 8, WY + 36, 4, 6, hash(i, 2) > [.6, .3, .6, .9][d] ? BONE : BLK);
    }
    /* fire escape: stair, platform, rail */
    for (let i = 0; i < 10; i++) { s.rect(WX - 4 + i * 4, WY - 3 + i * 5, 8, 1, BLK); if (i > 2) s.rect(WX - 3 + i * 4, WY - 4 + i * 5, 5, 1, BONE); }
    s.line(WX - 5, WY - 3, WX + 33, WY + 45, BLK); s.line(WX + 3, WY - 3, WX + 41, WY + 45, BLK);
    s.rect(WX, WY + 47, WW, 2, BLK); s.rect(WX, WY + 46, WW, 1, BONE);
    s.line(WX + 40, WY + 35, WX + WW, WY + 35, BLK); for (let i = 41; i < WW; i += 4) s.rect(WX + i, WY + 35, 1, 12, BLK);
  }
  function windowFrame(s, d) {
    const x = WX, y = WY, w = WW, h = WH;
    for (const [a, b, c, e] of [[x - 6, y - 5, w + 12, 5], [x - 6, y, 5, h], [x + w + 1, y, 5, h]]) { s.rect(a, b, c, e, T(.8, B)); }
    s.frame(x - 7, y - 6, w + 14, h + 8, BLK); s.frame(x - 1, y - 1, w + 2, h + 2, BLK);
    s.rect(x, y + 27, w, 4, T(.95, B)); s.rect(x, y + 31, w, 1, BLK); s.rect(x, y + 26, w, 1, BLK); s.rect(x + w / 2 - 1, y, 2, 27, T(.95, B)); s.rect(x + w / 2 + 1, y, 1, 27, BLK);
    s.rect(x + w / 2 - 4, y + 24, 8, 3, BLK); s.rect(x + w / 2 - 3, y + 24, 5, 1, BONE);       // catch
    s.rect(x - 9, y + h, w + 18, 4, T(1, B)); s.rect(x - 9, y + h + 4, w + 18, 2, BLK);        // sill
    /* snow drifted on the bars, then frost */
    for (let i = 0; i < w; i++) {
      const q = 2 + d * 1.6 + 3 * vnoise(i / 9, d, 8) + (Math.abs(i - 6) < 9 ? 3 : 0); s.rect(x + i, y + h - q, 1, q, BONE);
      const q2 = d + 1.6 * vnoise(i / 5, 4, 8); if (q2 > 1.2) s.rect(x + i, y + 26 - q2, 1, q2, BONE);
    }
    /* tape over the crack in the lower pane */
    if (d > 0) { s.path([[x + 4, y + 35], [x + 12, y + 41], [x + 16, y + 52]], BONE); s.path([[x + 12, y + 41], [x + 22, y + 38]], BONE); s.line(x + 7, y + 43, x + 17, y + 38, T(.8, B), 3); }
    if (d > 1) for (let i = 0; i < 260; i++) { const a = hash(i, 1, 4), b = hash(i, 2, 4), e = Math.min(a, 1 - a) * w; if (e < 9 * b * (d - 1)) s.px(x + a * w, y + 32 + hash(i, 3) * 25, BONE); }
  }
  /* curtain drawn as folds; `sway` in px at the hem */
  function curtain(s, d, x, w, y0, y1, dir, sway) {
    for (let y = y0; y < y1; y++) {
      const k = (y - y0) / (y1 - y0), off = sway * k * k, pinch = Math.sin(k * 3.1) * -2 * dir;
      for (let i = 0; i < w; i++) {
        const f = (i + pinch + 40) % 6, hem = y > y1 - 4;
        const X_ = x + i + off;
        if (i === 0 || i === w - 1) { s.px(X_, y, BLK); continue; }
        if (d > 1 && hash(i >> 1, y >> 2, 6) > .975) { s.px(X_, y, BLK); continue; }
        s.px(X_, y, hem && y === y1 - 3 ? BLK : f < 1 ? BLK : f < 2 ? T(1, P) : f < 4 ? T(2 / 3, P) : T(.45, P));
      }
    }
    if (d > 0) s.stain(x - 4, y1 - 8 - d * 9, w + 8, 10 + d * 9, V, () => true);
  }
  function drapes(s, d, t) {
    const a = Math.sin(t * .9) * (1 + d * .5) + Math.sin(t * .37 + 1) * .9;
    curtain(s, d, 113, 19, 32, 100, 1, a * .4);
    if (d < 3) curtain(s, d, 196, 17, d > 1 ? 36 : 32, 100, -1, -Math.abs(a) * 1.3);
  }
  function rod(s, d) {
    if (d < 2) { s.rect(108, 30, 110, 2, T(1, B)); s.rect(108, 32, 110, 1, BLK); }
    else { s.line(108, 30, 218, d > 2 ? 52 : 34, T(1, B), 2); s.line(108, 32, 218, d > 2 ? 54 : 36, BLK); s.rect(216, 28, 4, 5, BLK); s.px(217, 30, WB); }
    s.ellipse(107, 31, 2.4, 2.4, T(1, B)); if (d < 2) s.ellipse(219, 31, 2.4, 2.4, T(1, B));
    if (d > 2) { /* the right curtain has come down over the couch back and stayed there */
      s.poly([[186, 98], [214, 90], [222, 98], [226, 122], [206, 130], [196, 112], [184, 106]], (x, y) => T((x + y * 2) % 9 < 2 ? 0 : (x + y * 2) % 9 < 5 ? .5 : 1, V));
      s.path([[186, 98], [214, 90], [222, 98], [226, 122]], T(1, S));
    }
  }
  /* houseplant on the sill, bottom centre (186, 92) */
  function plant(s, d) {
    const x = 184, y = 92;
    const leaf = (x0, y0, x1, y1, w, p, q) => { const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 3; s.curve([[x0, y0], [mx, my], [x1, y1]], BLK, t => (w + 2.2) * Math.sin(clamp(t * .9 + .1) * Math.PI)); s.curve([[x0, y0], [mx, my], [x1, y1]], p, t => w * Math.sin(clamp(t * .9 + .1) * Math.PI)); if (q) s.curve([[x0, y0], [mx, my], [x1, y1]], q); };
    if (d === 0) {
      const p = VIO, q = BLK;
      leaf(x, y - 9, x - 15, y - 14, 4, p, q); leaf(x, y - 9, x + 14, y - 12, 4, p, q); leaf(x, y - 9, x - 11, y - 27, 4.5, p, q); leaf(x, y - 9, x + 11, y - 29, 4.5, p, q); leaf(x, y - 9, x - 1, y - 36, 5, p, q); leaf(x, y - 9, x + 7, y - 19, 4, PLUM, VIO); leaf(x, y - 9, x - 6, y - 18, 4, PLUM, VIO);
    } else if (d === 1) {
      const p = PLUM;
      s.curve([[x, y - 8], [x - 1, y - 24], [x + 3, y - 33]], BLK, 2); leaf(x + 2, y - 31, x + 12, y - 22, 4, p, BLK); leaf(x - 1, y - 24, x - 13, y - 12, 4, p, VIO); leaf(x, y - 18, x + 14, y - 6, 4, PLUM, BONE); leaf(x, y - 12, x - 14, y - 2, 3, PLUM, BONE);
      s.rect(x - 16, y - 1, 5, 1, BLK);
    } else {
      s.curve([[x, y - 8], [x - 1, y - 20], [x + 3, y - (d > 2 ? 26 : 32)]], BLK, 3); s.curve([[x, y - 8], [x - 1, y - 20], [x + 3, y - (d > 2 ? 26 : 32)]], BONE); s.line(x - 1, y - 18, x - 8, y - 25, BONE); s.line(x, y - 14, x + 7, y - 20, BONE);
      if (d === 2) { leaf(x - 8, y - 24, x - 12, y - 11, 2.5, T(.5, B), BONE); leaf(x + 7, y - 19, x + 11, y - 8, 2.5, T(.5, B), BONE); }
      else s.line(x + 3, y - 26, x + 9, y - 21, BONE);
      for (const [a, b] of [[-14, 0], [-10, 1], [10, 0], [13, 1]]) { s.px(x + a, y + b, BLK); s.px(x + a + 1, y + b, DRY); }
    }
    s.poly([[x - 9, y - 10], [x + 9, y - 10], [x + 6, y + 1], [x - 6, y + 1]], (a, b) => T(a < x - 3 ? .95 : a < x + 3 ? .7 : .4, F)); s.rect(x - 10, y - 11, 20, 3, T(.8, F)); s.frame(x - 10, y - 12, 20, 4, BLK); s.line(x - 9, y - 8, x - 6, y + 1, BLK); s.line(x + 8, y - 8, x + 6, y + 1, BLK); s.rect(x - 9, y + 1, 18, 1, BONE); s.rect(x - 9, y + 2, 18, 1, BLK);
    if (d > 0) s.path([[x + 1, y - 7], [x + 3, y - 4], [x + 1, y]], BLK);
  }

  /* ------------------------------------------------------------- wall things, left */
  function pictures(s, d) {
    /* seaside print, over the TV. it lists a little more each time */
    const x = 14, y = 38 + (d > 2 ? 4 : 0), w = 44, h = 28, k = [.02, .05, .12, .2][d];
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const Y = y + j + Math.round((i - w / 2) * k), X_ = x + i - Math.round((j - h / 2) * k), e = Math.min(i, j, w - 1 - i, h - 1 - j);
      let p;
      if (e < 0) p = BLK; else if (e < 2) p = T(.9, B); else if (e === 2) p = BLK; else if (e < 5) p = T(1, B);
      else {
        const u = i - 5, v = j - 5, H = h - 10;
        p = v < H * .55 ? T(Math.hypot(u - 24, v - 4) < 3 ? 1 : .42, B) : T(v % 2 ? 1 / 3 : (u * 3 + v * 7) % 11 < 4 ? 1 : 0, P);
        if (u > 8 && u < 17 && v === 9) p = BLK; if (u === 12 && v > 2 && v < 9) p = BLK; if (u > 12 && u < 13 + (v - 2) * .7 && v > 2 && v < 8) p = WB;
        if (d > 1 && Math.hypot(u - 6, v - H) < 9 + 3 * hash(u >> 1, v >> 1)) p = T(hash(u, v) * .5 + .2, V);
      }
      s.px(X_, Y, p);
    }
    s.line(x + w / 2 - 9, y - 1, x + w / 2, y - 6, BLK); s.line(x + w / 2, y - 6, x + w / 2 + 9, y - 1, BLK); s.px(x + w / 2, y - 7, WB);
    /* socket with too much in it, right of the TV */
    box(s, 87, 126, 11, 14, T(.95, B)); s.rect(90, 129, 1, 3, BLK); s.rect(94, 129, 1, 3, BLK); s.rect(89, 134, 7, 5, BLK); s.px(91, 136, WB);
    s.curve([[92, 138], [94, 148], [88, 157], [80, 160]], BLK, 1.6); s.curve([[94, 138], [101, 150], [108, 160], [120, 163]], BLK);
  }

  /* ------------------------------------------------------------- ceiling leak */
  function ceiling(s, d) {
    const rx = [22, 32, 44, 58][d], ry = [6, 8, 10, 11][d];
    damp(s, LEAK, 11, rx, ry, d, 5);
    if (d > 0) damp(s, LEAK + 6, 9, rx * .55, ry * .6, d, 15);
    if (d > 0) { /* it has found the wall */
      const n = [0, 3, 6, 9][d];
      for (let i = 0; i < n; i++) { const x = LEAK - 26 + hash(i, 40) * 58, l = (12 + hash(i, 41) * 30) * d * .7; for (let j = 0; j < l; j++) { const a = x + Math.sin(j / 9 + i) * 1.2; s.stain(a - 1, 28 + j, 3, 1, V, () => true); s.tones(a - 1, 28 + j, 3, 1, (p, q, t) => p < a ? .14 : .7); } }
    }
    if (d === 2) { /* plaster cracked in a sheet */
      s.path([[70, 3], [78, 8], [86, 6], [97, 13], [110, 9], [122, 14], [131, 10]], BLK); s.path([[97, 13], [95, 20]], BLK); s.path([[86, 6], [84, 0]], BLK);
      s.ellipse(LEAK, 19, 17, 6, T(.66, S)); s.ellipse(LEAK - 4, 17, 10, 3, T(.9, S)); s.curve([[LEAK - 18, 19], [LEAK, 26], [LEAK + 18, 19]], BLK);
    }
    if (d === 3) { /* the belly */
      const cx = LEAK - 1;
      for (let y = 4; y < 58; y++) for (let x = cx - 46; x < cx + 46; x++) {
        const u = (x - cx) / (45 + vnoise(y / 6, 2, 8) * 3), top = 6 + 7 * u * u, bot = 15 + 36 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.3), .95) + vnoise(x / 7, 3, 2) * 3;
        if (Math.abs(u) >= 1 || y < top || y > bot + 1) continue;
        const k = (y - top) / (bot - top), v = Math.abs(fbm(x / 17, y / 13, 91, 2) - .5);
        if (y > bot - 1) { s.px(x, y, BLK); continue; }
        const fold = k < .42 && Math.abs(Math.sin(u * 11 + k * 2.2)) < .16 - k * .2;
        const sh = 1.08 - Math.hypot(u - .3, (k - .62) * .95) * .98;
        s.px(x, y, fold ? T(.12, S) : v < .014 && k > .2 ? T(.7, M) : T(k > .93 ? .5 : clamp(sh * .66, .2, .6), S));
      }
      s.path([[cx - 10, 30], [cx - 4, 36], [cx - 2, 44], [cx - 6, 50]], BLK); s.path([[cx - 4, 36], [cx + 6, 38], [cx + 13, 34]], BLK); s.path([[cx - 2, 44], [cx - 5, 53]], DRY, 2);
      for (let i = 0; i < 22; i++) s.rect(cx - 46 + hash(i, 60) * 92, 154 + hash(i, 61) * 30, 1 + hash(i, 62) * 4, 1 + hash(i, 63) * 2, T(.9, B));
    }
  }

  /* ------------------------------------------------------------- shelf, x 258..340 */
  function shelf(s, d) {
    const x = 258, y = 50, w = 82, h = 112, rows = [51, 75, 97, 119, 141, 158], lean = 0;
    s.rect(x - 1, y - 1, w + 2, h + 2, BLK); s.rect(x + 1, y + 1, 3, h, T(.66, P)); s.rect(x + w - 4, y + 1, 3, h, T(1 / 3, P)); s.rect(x + 1, y + 1, 1, h, T(1, P));
    s.rect(x + 4, y + 3, w - 8, h - 3, T(.12, P));
    const droop = r => (d > 1 && r === 3 ? 5 : d > 0 ? 1 : 0);
    const sy = (r, X_) => rows[r] + Math.round(droop(r) * Math.sin(clamp((X_ - x) / w) * Math.PI));
    for (let r = 1; r <= 5; r++) for (let i = 4; i < w - 4; i++) { s.rect(x + i, sy(r, x + i), 1, 2, T(i % 11 < 8 ? .9 : .66, P)); s.px(x + i, sy(r, x + i) + 2, BLK); }
    s.rect(x - 3, y - 3, w + 6, 3, T(.8, P)); s.rect(x - 3, y - 3, w + 6, 1, T(1, P)); s.rect(x - 3, y, w + 6, 1, BLK);
    /* books: seeded spines */
    const spine = (bx, base, bw, bh, k, tilt = 0) => {
      for (let j = 0; j < bh; j++) { const o = Math.round(tilt * j / bh); for (let i = 0; i < bw; i++) { const c = k % 5, band = j === 3 || j === bh - 4; s.px(bx + i + o, base - 1 - j, i === bw - 1 ? BLK : j === bh - 1 ? T(.9, B) : band && c < 4 ? T(1, B) : c === 0 ? T(.8, B) : c === 1 ? T(2 / 3, P) : c === 2 ? T(.95, X) : c === 3 ? T(1 / 3, P) : T(i ? .5 : 1, B)); } }
    };
    const books = (r, x0, x1, seed, drop) => { let a = x0, i = 0; while (a < x1 - 2) { const bw = 3 + (hash(i, seed) * 4 | 0), bh = 11 + (hash(i, seed + 1) * 7 | 0); if (a + bw > x1) break; if (hash(i, seed + 2) >= drop) spine(a, sy(r, a), bw, bh, hash(i, seed + 3) * 97 | 0, hash(i - 1, seed + 2) < drop && i ? -4 : 0); a += bw; i++; } };
    books(1, x + 5, x + 60, 11, d * .13);
    /* a small globe at the end of the top shelf */
    s.ellipse(x + 69, rows[1] - 11, 6.5, 6.5, BLK); s.ellipse(x + 69, rows[1] - 11, 5.5, 5.5, (a, b) => T(vnoise(a / 3, b / 3, 7) > .5 ? 1 : .45, B)); s.rect(x + 68, rows[1] - 5, 2, 3, WB); s.rect(x + 65, rows[1] - 2, 9, 2, T(.8, B));
    /* cassette player, tapes */
    const cy = rows[2] - 15; box(s, x + 6, cy, 36, 15, T(.5, B), T(1, B)); s.line(x + 10, cy, x + 10, cy - 3, BLK); s.rect(x + 10, cy - 4, 28, 1, T(1, B)); s.line(x + 38, cy, x + 38, cy - 3, BLK);
    for (const q of [13, 35]) { s.ellipse(x + q, cy + 8, 4.5, 4.5, BLK); s.ellipse(x + q, cy + 8, 3, 3, T(.66, P)); s.px(x + q, cy + 8, WB); }
    s.rect(x + 18, cy + 4, 13, 7, T(1, B)); s.rect(x + 20, cy + 6, 9, 3, BLK); s.px(x + 22, cy + 7, WB); s.px(x + 26, cy + 7, WB); s.rect(x + 19, cy + 12, 11, 1, WB); if (d > 1) { s.rect(x + 18, cy + 4, 13, 7, BLK); s.line(x + 18, cy + 11, x + 29, cy + 13, WB); s.curve([[x + 23, cy + 9], [x + 20, cy + 17], [x + 27, cy + 22], [x + 24, cy + 30]], DRY); }
    for (let i = 0; i < 6 - d; i++) box(s, x + 46 + (i % 3 === 1 ? 1 : 0), rows[2] - 4 - i * 3, 14, 4, i & 1 ? T(.8, B) : T(.5, B));
    if (d < 2) for (let i = 0; i < 3; i++) spine(x + 64 + i * 4, rows[2], 4, 12 + i, i + 1);
    /* the photo. two people, summer. then it is face down */
    const py = sy(3, x + 16);
    if (d < 2) {
      box(s, x + 8, py - 18, 17, 18, T(1, B)); s.rect(x + 11, py - 15, 11, 12, T(.5, B)); s.frame(x + 10, py - 16, 13, 14, BLK);
      s.rect(x + 13, py - 11, 3, 3, WB); s.rect(x + 17, py - 12, 3, 3, WB); s.rect(x + 12, py - 8, 5, 5, BLK); s.rect(x + 17, py - 9, 4, 6, T(.8, X)); s.rect(x + 13, py - 12, 3, 1, BLK); s.rect(x + 17, py - 13, 3, 1, BLK); s.px(x + 16, py - 11, BLK);
      if (d) s.path([[x + 11, py - 15], [x + 15, py - 10], [x + 22, py - 7]], WB);
    } else { s.poly([[x + 6, py + 1], [x + 27, py + 2], [x + 28, py - 2], [x + 8, py - 3]], T(.66, P)); s.line(x + 8, py - 3, x + 28, py - 2, WB); s.line(x + 14, py - 3, x + 18, py - 8, WB); for (let i = 0; i < 5; i++) s.px(x + 5 + i * 5, py + (i & 1), WB); }
    /* jar of coins, going down */
    const jx = x + 32, jy = sy(3, x + 38), lv = [12, 7, 2, 0][d];
    s.rect(jx, jy - 17, 13, 17, T(.12, B)); if (lv) s.rect(jx + 1, jy - 1 - lv, 11, lv, (a, b) => T((a * 2 + b * 3) % 5 < 2 ? 1 : .5, F)); s.frame(jx, jy - 17, 13, 17, WB); s.rect(jx + 1, jy - 19, 11, 2, T(d ? .5 : 1, B)); s.rect(jx + 2, jy - 14, 1, 8, WB); s.rect(jx + 5, jy - 12, 6, 5, WB); s.rect(jx + 6, jy - 10, 4, 1, BLK);
    books(3, x + 50, x + 77, 23, d > 1 ? .5 : .05 + d * .1);
    /* books and a candle; a doll-sized dish of keys and buttons */
    books(4, x + 5, x + 42, 37, d * .22);
    s.rect(x + 50, sy(4, x + 52) - 9, 5, 9, T(1, B)); s.px(x + 52, sy(4, x + 52) - 11, BLK); s.rect(x + 48, sy(4, x + 52) - 2, 9, 2, T(.66, P)); s.rect(x + 54, sy(4, x + 52) - 7, 1, 5, BLK);
    s.ellipse(x + 68, sy(4, x + 68) - 3, 7, 3, T(.8, B)); s.rect(x + 61, sy(4, x + 68) - 4, 15, 1, BLK); s.rect(x + 65, sy(4, x + 68) - 6, 3, 2, WB); s.px(x + 70, sy(4, x + 68) - 5, RED);
    /* board games at the bottom, one lid split */
    const gy = rows[5];
    box(s, x + 6, gy - 5, 46, 5, T(.7, X)); box(s, x + 8, gy - 10, 42, 5, T(.9, B)); box(s, x + 6, gy - 14, 44, 4, T(.66, P)); for (let i = 0; i < 9; i++) s.rect(x + 14 + i * 3, gy - 8, 2, 1, BLK); for (let i = 0; i < 5; i++) s.rect(x + 12 + i * 5, gy - 3, 3, 1, WB);
    box(s, x + 56, gy - 13, 21, 13, T(.5, B), T(1, B)); s.rect(x + 60, gy - 9, 13, 6, T(1, B)); s.rect(x + 62, gy - 7, 9, 1, BLK); s.rect(x + 62, gy - 5, 6, 1, BLK);
    /* on top: more games, a dead radio aerial, a wrapped present nobody opened */
    box(s, x + 6, 39, 34, 8, T(.8, B), T(1, B)); s.rect(x + 12, 42, 14, 2, BLK); box(s, x + 9, 33, 30, 6, T(.95, X)); s.rect(x + 14, 35, 12, 1, WB);
    box(s, x + 52, 33, 18, 14, T(.66, P)); s.rect(x + 60, 33, 2, 14, WB); s.rect(x + 52, 39, 18, 1, WB); s.sprite(['.w.w.', 'w.w.w', '.www.'], x + 58, 30, { w: WB });
    if (d > 1) { s.line(x - 1, y + 20, x + 12, y + 2, T(.5, V)); s.line(x - 1, y + 14, x + 8, y + 2, T(.5, V)); }
    if (d > 1) { /* the books that fell, and stayed */
      const b = (a, c, r) => { s.poly([[a, c], [a + 14, c - 2], [a + 16, c + 2], [a + 2, c + 5]], T(.8, B)); s.path([[a, c], [a + 14, c - 2], [a + 16, c + 2], [a + 2, c + 5], [a, c]], BLK); s.line(a + 2, c + 5, a + 16, c + 3, r); };
      b(266, 168, T(.8, X)); b(290, 173, BLK); if (d > 2) { b(278, 178, BLK); b(312, 170, T(.8, X)); }
      s.sprite(['....ww....', 'wwww..wwww', 'w..w..w..w', '.www..www.'], 308, 178, { w: WB });
    }
  }

  /* ------------------------------------------------------------- doorway to the hall, lamp, clock, laundry */
  function rightSide(s, d) {
    const x = 356, y = 44, w = 62, b = FLOOR;
    s.rect(x - 7, y - 7, w + 14, b - y + 7, T(.5, B)); s.frame(x - 8, y - 8, w + 16, b - y + 9, BLK); s.rect(x - 6, y - 6, w + 12, 1, T(1, B)); s.rect(x - 7, y - 6, 1, b - y + 5, T(1, B)); s.rect(x + w + 1, y, 1, b - y, T(1, B));
    s.rect(x, y, w, b - y + 2, BLK);
    /* the hall beyond: a slice of paper, the bedroom door ajar */
    s.rect(x + 4, y + 8, 22, b - y - 18, (a, c) => T((a % 7 === 0 ? .66 : .3), P)); s.rect(x + 4, b - 11, 22, 1, T(.9, B));
    s.rect(x + 30, y + 14, 20, b - y - 17, T(1 / 3, P)); s.frame(x + 30, y + 14, 20, b - y - 17, BLK); s.rect(x + 33, y + 20, 14, 34, BLK); s.frame(x + 33, y + 20, 14, 34, T(.6, P)); s.frame(x + 33, y + 60, 14, 28, T(.6, P)); s.px(x + 46, y + 57, WB); s.rect(x + 50, y + 14, 2, b - y - 17, T(d < 3 ? 1 : .5, B));
    s.poly([[x + 2, b + 1], [x + w - 2, b + 1], [x + w - 2, b - 6], [x + 4, b - 9]], T(.2, P));
    s.rect(x, y, 2, b - y, T(.66, P));
    s.rect(x - 14, 92, 5, 9, T(1, B)); s.frame(x - 15, 91, 7, 11, BLK); s.rect(x - 12, 95, 1, 3, BLK);         // light switch
    /* clock: stopped some time ago */
    const cx = 455, cy = 44; s.ellipse(cx, cy, 11, 11, BLK); s.ellipse(cx, cy, 10, 10, T(.66, P)); s.ellipse(cx, cy, 8, 8, T(1, B)); for (let i = 0; i < 12; i++) s.px(cx + Math.sin(i * TAU / 12) * 6.6, cy + Math.cos(i * TAU / 12) * 6.6, BLK); s.line(cx, cy, cx - 3, cy + 3, BLK); s.line(cx, cy, cx + 1, cy - 5, BLK);
    if (d > 1) s.path([[cx - 6, cy - 5], [cx - 1, cy - 2], [cx + 2, cy + 4]], BLK);
  }
  function lamp(s, d) {
    const x = 456, y = 76, tl = [0, 1, 4, 7][d];
    s.line(x - tl, y + 14, x, 172, BLK, 4); s.line(x - tl, y + 14, x, 172, T(.95, B), 2); s.ellipse(x, 173, 11, 3.5, BLK); s.ellipse(x, 172, 10, 2.6, T(.66, P)); s.rect(x - 5, 171, 9, 1, WB);
    const q = tl, on = d < 2;
    s.poly([[x - 9 - q * 1.6, y - 11 + q * .4], [x + 9 - q * 1.6, y - 11 - q * .4], [x + 19 - q * .4, y + 14 - q * .6], [x - 19 - q * .4, y + 14 + q * .6]], (a, b) => a % 5 === 0 ? T(on ? .7 : .25, B) : T(on ? .97 : .5, B));
    s.path([[x - 9 - q * 1.6, y - 11 + q * .4], [x + 9 - q * 1.6, y - 11 - q * .4], [x + 19 - q * .4, y + 14 - q * .6], [x - 19 - q * .4, y + 14 + q * .6], [x - 9 - q * 1.6, y - 11 + q * .4]], BLK);
    for (let i = -18; i < 19; i += 2) s.rect(x + i - q * .4, y + 14 - i / 19 * q * .6, 1, 3, T(.9, B));
    if (d > 1) s.poly([[x + 2, y - 2], [x + 10, y - 5], [x + 12, y + 5], [x + 5, y + 6]], BLK);
    s.line(x + 6, y + 17, x + 6, y + 32, WB); s.px(x + 6, y + 33, WB);
    /* laundry basket. it was going to be one load */
    const bx = 430, by = 162;
    const heap = [5, 12, 18, 22][d]; s.blot(bx + 22, by + 2, 21, heap, (a, b) => { const f = fbm(a / 9, b / 6, 8, 2); return T(f > .56 ? 1 : f > .47 ? .5 : 0, f > .5 && a < bx + 20 ? B : S); }, 9, .22);
    s.poly([[bx, by], [bx + 46, by], [bx + 41, by + 26], [bx + 5, by + 26]], (a, b) => (a % 5 === 0 || (b - by) % 6 === 0) ? T(.9, B) : BLK); s.rect(bx - 1, by - 1, 49, 3, T(1, B)); s.rect(bx - 1, by + 2, 49, 1, BLK);
    if (d) { s.curve([[bx + 36, by - 4], [bx + 43, by + 5], [bx + 41, by + 14]], T(.8, B), 5); s.curve([[bx + 38, by - 4], [bx + 46, by + 5], [bx + 44, by + 14]], BLK); }
  }

  /* ------------------------------------------------------------- the couch, x 106..242 */
  const seatY = (x, d) => 135 + [1.5, 4, 7, 11][d] * Math.pow(Math.sin(clamp((x - 128) / 72) * Math.PI), .7) + [0, 0, 1, 2][d];
  const backY = (x, d) => 101 + 2 * Math.pow(Math.abs((x - 174) / 50 - (x < 174 ? -.5 : .5)) * 2, 3) * .8 + [0, 1, 3, 5][d] * Math.sin(clamp((x - 116) / 118) * Math.PI);
  function couch(s, d) {
    const cloth = (x, y, k) => { const q = ((x + (y >> 3 & 1) * 6) % 12), r = y & 7; const dot = (r === 3 && (q === 4 || q === 6)) || ((r === 2 || r === 4) && q === 5); return T(dot ? k + .26 : k, S); };
    s.rect(104, 160, 142, 11, BLK);                                      // the dark under it
    /* back cushions */
    for (let x = 116; x < 234; x++) { const t = backY(x, d); for (let y = Math.round(t); y < 146; y++) { const e = y - t, seam = Math.abs(x - 174) < 1.2; s.px(x, y, e < 1 ? BLK : seam ? BLK : e < 3 ? T(.86, S) : cloth(x, y, e < 24 - d * 4 ? .5 : .3)); } }
    for (const bx of [144, 204]) { s.rect(bx - 1, 114 + d, 3, 3, BLK); s.px(bx - 1, 114 + d, WB); s.line(bx - 7, 111 + d, bx - 2, 114 + d, BLK); s.line(bx + 7, 111 + d, bx + 2, 114 + d, BLK); }
    /* the place where her back goes */
    s.tones(124, 104, 66, 40, (x, y, t) => { const u = Math.hypot((x - 158) / (22 + d * 4), (y - 127) / (13 + d * 3)); return u < 1 ? t * (1 - (.2 + d * .12) * (1 - u) * 1.6) : t; });
    /* seat: top plane, front lip, skirt */
    for (let x = 122; x < 228; x++) {
      const t = seatY(x, d), g = Math.abs(x - 175) < 1 && d < 2;
      for (let y = Math.round(t); y < 167; y++) {
        const e = y - t;
        s.px(x, y, e < 1 ? BLK : g && e < 18 ? BLK : e < 8 ? cloth(x, y, .62) : e < 9 ? T(.95, S) : e < 18 ? cloth(x, y, .5) : e < 19 ? BLK : (x % 9 === 0) ? BLK : T(.36, S));
      }
    }
    /* the dent itself: shoulder, hip, knees */
    const dk = [.12, .3, .5, .8][d];
    for (const [cx, cy, rx, ry] of [[148, 5, 13, 5], [168, 5, 12, 5], [188, 4, 11, 4]]) s.tones(cx - rx - 2, 130, rx * 2 + 4, 24, (x, y, t) => { const u = Math.hypot((x - cx) / rx, (y - seatY(cx, d) - cy) / ry); return u < 1 ? t * (1 - dk * Math.min(1, (1 - u) * 2)) : t; });
    if (d > 1) s.curve([[134, seatY(140, d) + 5], [152, seatY(152, d) + 9], [170, seatY(168, d) + 8], [194, seatY(188, d) + 7]], T(.95, S));
    /* arms */
    for (const [ax, fl] of [[106, 0], [226, 1]]) {
      s.rect(ax, 120, 17, 47, (x, y) => cloth(x, y, .5)); s.ellipse(ax + 8, 121, 8.6, 7, (x, y) => cloth(x, y, .56));
      s.curve([[ax, 122], [ax + 2, 116], [ax + 8, 113.6], [ax + 14, 116], [ax + 16, 122]], BLK, 1.6); s.curve([[ax + 2, 121], [ax + 4, 117], [ax + 8, 115.5], [ax + 12, 117]], T(1, S));
      s.rect(ax, 121, 1, 46, BLK); s.rect(ax + 16, 121, 1, 46, BLK); s.frame(ax + 3, 125, 11, 38, T(.2, S)); s.rect(ax + 1, 122, 1, 43, T(.8, S));
      s.rect(ax + 3, 167, 4, 4, T(.66, P)); s.rect(ax + 10, 167, 4, 4, T(.66, P));
    }
    if (d > 0) { /* worn arm, stuffing */
      const n = d * 3; s.blot(114, 118, 3 + d, 2 + d * .8, T(1, B), 4, .5); s.blot(114, 118, 1 + d, d * .6, T(.5, B), 6, .5); for (let i = 0; i < n; i++) s.line(110 + hash(i, 2) * 9, 119, 108 + hash(i, 2) * 12, 123 + hash(i, 3) * 5, WB);
    }
    if (d > 1) { s.poly([[202, 148], [222, 150], [219, 160], [206, 157]], BLK); s.blot(212, 154, 8, 4, T(.92, B), 12, .4); s.blot(213, 155, 4, 2, T(.5, B), 13, .4); }
    if (d > 2) { s.stain(118, 104, 114, 64, V, (x, y) => fbm(x / 15, y / 13, 55, 3) + (y - 104) / 260 > .6); s.stain(134, 128, 60, 34, M, (x, y) => Math.abs(fbm(x / 12, y / 9, 41, 2) - .5) < .025); }

    blanket(s, d); pillow(s, d);
  }
  function pillow(s, d) {
    const x = 122, y = 110 + [0, 1, 3, 6][d], w = 27, h = 25 - d;
    const out = [[x + 1, y + 3], [x + 6, y], [x + 14, y + 2], [x + 23, y - 1], [x + w, y + 3], [x + w - 1, y + h * .5], [x + w, y + h - 2], [x + 20, y + h], [x + 8, y + h - 1], [x + 1, y + h], [x, y + h - 3], [x + 2, y + h * .5]];
    s.poly(out.map(([a, b]) => [a + (a > x + 13 ? 1.5 : -1), b + (b > y + 12 ? 1.5 : -1)]), BLK);
    s.poly(out, (a, b) => { const u = Math.hypot((a - x - 14) / 10, (b - y - 13) / 8); return T(u < .55 ? [.8, .62, .5, .5][d] : u < .9 ? .82 : a % 6 === 0 ? .7 : 1, B); });
    for (const [a, b, e, f] of [[5, 6, 9, 9], [22, 5, 19, 9], [6, 20, 10, 17], [23, 20, 19, 17]]) s.line(x + a, y + b, x + e, y + f, T(.45, B));
    if (d > 0) { s.curve([[x + 11, y + 10], [x + 15, y + 12], [x + 14, y + 16], [x + 19, y + 17]], BLK); s.curve([[x + 9, y + 15], [x + 13, y + 14], [x + 17, y + 11]], BLK); }  // hair
    if (d > 1) { s.blot(x + 14, y + 13, 7, 5, T(.62, V), 8, .4); s.blot(x + 14, y + 13, 5, 3, T(.4, V), 9, .4); }
    if (d > 2) { s.curve([[x + 6, y + 11], [x + 10, y + 13], [x + 12, y + 19], [x + 9, y + 26]], BLK); s.blot(x + 17, y + 14, 2.4, 1.6, DRY, 3, .5); }
  }
  /* crocheted squares. dried red is allowed here because somebody made it once */
  const square = (u, v) => {
    const a = ((u % 11) + 11) % 11, b = ((v % 9) + 9) % 9, k = (Math.floor(u / 11) + Math.floor(v / 9)) & 1;
    if (a === 0 || b === 0) return BLK;
    const e = Math.min(a - 1, 10 - a, (b - 1) * 1.2, (8 - b) * 1.2);
    if (e < 1.2) return (a + b) % 2 ? T(1, B) : T(.72, B);
    if (e < 2.6) return k ? T(.66, X) : T(2 / 3, P);
    return a === 5 && (b === 4 || b === 5) ? T(1, B) : k ? T(1 / 3, P) : T(.72, X);
  };
  function blanket(s, d) {
    if (d < 2) { /* thrown over the back and along the seat */
      const wob = d * 5;
      for (let v = 0; v < 58; v++) for (let u = 0; u < 44; u++) {
        const f = v < 32 ? 0 : v - 32, x = 184 + u + (v < 32 ? -v * .12 * (1 + d) : -4 * (1 + d) - f * .5), y = 98 + d + (v < 32 ? v * 1.02 : v < 44 ? 32 + f * .82 : 42 + (v - 44) * 1.15) + Math.sin(u / 6 + v / 12) * (1 + d * .6);
        const edge = u === 0 || u === 43 || v === 0; s.px(x, y, edge ? BLK : square(u, v)); s.px(x, y + 1, edge ? BLK : square(u, v));
      }
      for (let u = 0; u < 44; u += 3) { const x = 184 + u - 4 * (1 + d) - 13, y = 98 + d + 42 + 15 + Math.sin(u / 6 + 4.8) * (1 + d * .6); s.rect(x, y, 1, 4, T(1, B)); }
      s.tones(160, 134, 66, 34, (x, y, t) => (x + y) % 17 < 2 ? t * .4 : t);
    } else { /* dragged to where she lies, trailing on the boards */
      const cx = d > 2 ? 222 : 180, W0 = d > 2 ? 46 : 74;
      for (let v = 0; v < 48; v++) for (let u = 0; u < W0; u++) {
        const hump = 9 * Math.sin(clamp(u / (W0 - 1)) * Math.PI) * (v < 18 ? 1 - v / 18 : 0), y = seatY(cx, d) - 4 - hump + v * .86 + Math.sin(u / 7 + v / 9) * 2 + u * .06, x = cx - 34 + u + Math.sin(v / 8) * 2 + (v > 26 ? (v - 26) * .45 : 0);
        if (v > 24 && u < (v - 24) * 1.5) continue;
        if (y > 184) continue;
        const e = u === 0 || u === W0 - 1 || v === 0 || v === 47, hole = hash(u / 5 | 0, v / 4 | 0, 77) > (d > 2 ? .93 : .97), q = e || hole ? BLK : square(u, v);
        s.px(x, y, q); s.px(x, y + 1, q);
      }
      s.tones(cx - 38, 128, 96, 58, (x, y, t) => { const f = (x * .8 + y * .5 + Math.sin(y / 7) * 4) % 21; return f < 4 ? t * .3 : f < 7 ? t * .7 : t; });
      if (d > 2) s.stain(cx - 38, 128, 96, 58, V, (x, y) => fbm(x / 11, y / 9, 12, 2) > .54);
    }
  }

  /* ------------------------------------------------------------- TV, x 3..84 */
  const SX = 10, SY = 91, SW = 52, SH = 42;
  function tv(s, d) {
    /* stand: a varnished cabinet with tapes in it */
    box(s, 0, 153, 88, 5, T(.9, P)); s.rect(1, 154, 86, 1, T(1, P)); s.rect(2, 158, 84, 32, T(.12, P)); s.rect(2, 158, 4, 34, T(.66, P)); s.rect(81, 158, 4, 34, T(.5, P)); s.rect(6, 158, 1, 32, BLK); s.rect(80, 158, 1, 32, BLK); s.rect(85, 158, 1, 34, BLK); s.rect(6, 183, 74, 3, T(.66, P)); s.rect(6, 186, 74, 1, BLK);
    let a = 9; for (let i = 0; i < 9; i++) { const lie = i === 5; const wd = 6; if (hash(i, 90) < d * .16) { a += wd; continue; } s.rect(a, 164, wd - 1, 19, i % 3 === 1 ? T(1 / 3, P) : T(.5, B)); s.rect(a, 164, 1, 19, T(.9, B)); s.rect(a + 1, 168 + (i * 5) % 4, 3, 8, T(1, B)); s.rect(a + 2, 170 + (i * 5) % 4, 1, 4, i % 4 ? BLK : DRY); a += wd; }
    box(s, 64, 178, 15, 5, T(.5, B)); s.rect(67, 180, 6, 1, WB); box(s, 63, 173, 15, 5, T(.8, B)); s.rect(66, 175, 5, 1, BLK);
    /* VCR */
    box(s, 8, 142, 72, 11, T(.36, B)); s.rect(9, 143, 70, 1, T(1, B)); s.rect(12, 145, 30, 4, BLK); s.rect(12, 145, 30, 1, T(.7, B)); s.rect(46, 145, 20, 6, BLK); for (let i = 0; i < 4; i++) s.rect(68 + i * 3, 148, 2, 2, WB);
    if (d > 0) { s.rect(20, 146, 16, 5, T(.9, B)); s.rect(20, 146, 16, 1, BLK); s.rect(22, 148, 12, 1, BLK); }  // a tape it won't give back
    /* set */
    s.rect(3, 84, 82, 58, BLK); s.rect(4, 85, 80, 56, (x, y) => T(vnoise(x / 26, y * 1.1, 4) > .66 ? .5 : 2 / 3, P)); s.rect(4, 85, 80, 1, T(1, P)); s.rect(4, 86, 1, 54, T(.95, P)); s.rect(83, 86, 1, 55, T(.3, P));
    s.rect(SX - 4, SY - 4, SW + 8, SH + 8, BLK); s.frame(SX - 3, SY - 3, SW + 6, SH + 6, T(.8, B)); s.rect(SX - 1, SY - 1, SW + 2, SH + 2, BLK);
    /* control side */
    s.rect(68, 88, 13, 49, T(.24, B)); s.frame(68, 88, 13, 49, BLK);
    for (const cy of [95, 107]) { s.ellipse(74, cy, 4.6, 4.6, BLK); s.ellipse(74, cy, 4, 4, T(.95, B)); s.ellipse(74, cy, 1.6, 1.6, T(.4, B)); s.line(74, cy, 74 + (cy > 100 ? 2 : -1), cy - 3, BLK); }
    for (let i = 0; i < 8; i++) s.rect(70, 115 + i * 2, 9, 1, T(.95, B)); s.rect(70, 133, 4, 2, WB); s.rect(76, 133, 2, 2, d < 3 ? RED : DRY);
    /* ears, with foil. one has given up */
    s.ellipse(42, 83, 9, 4, BLK); s.ellipse(42, 82, 8, 3, T(.5, B)); s.rect(37, 80, 9, 1, WB);
    const e1 = d > 1 ? [17, 74] : [23, 50], e2 = d > 2 ? [72, 62] : [66, 48]; for (const [p, e] of [[[39, 80], e1], [[45, 80], e2]]) { s.line(p[0] - 1, p[1], e[0] - 1, e[1], BLK, 3); s.line(p[0], p[1], e[0], e[1], T(1, B)); s.ellipse(e[0], e[1], 1.4, 1.4, WB); }
    s.poly([[e2[0] - 6, e2[1] + 5], [e2[0] - 1, e2[1] + 2], [e2[0] + 4, e2[1] + 8], [e2[0] - 2, e2[1] + 13], [e2[0] - 7, e2[1] + 11]], (x, y) => T((x * 3 + y * 5) % 7 < 3 ? .55 : 1, B)); s.path([[e2[0] - 7, e2[1] + 11], [e2[0] - 2, e2[1] + 13], [e2[0] + 4, e2[1] + 8]], BLK);
    /* on top of the set */
    s.rect(9, 76, 11, 8, T(1, B)); s.frame(8, 75, 13, 9, BLK); s.rect(11, 78, 7, 1, BLK); s.rect(11, 80, 5, 1, BLK);                                       // appointment card
    if (d > 0) mug(s, 66, 75, 1);
    if (d > 1) { mug(s, 55, 76, 2); s.curve([[70, 84], [73, 92], [71, 100]], T(.5, V)); }
    screen(s, d, 0);
  }
  /* the forecast: him, the tie, the pointing arm, a coast, three little suns. same tape all winter */
  const CAP = 'CLEAR ALL WEEK    ', CAPY = SH - 9;
  let still = null;
  function forecast() {
    if (still) return still;
    const q = new BW.Surface(SW, SH), sun = ['....#....', '.#.....#.', '...###...', '..#####..', '..#####..', '..#####..', '...###...', '.#.....#.', '....#....'];
    q.rect(0, 0, SW, SH, VIO); for (let y = 1; y < CAPY; y += 4) q.rect(0, y, SW, 1, PLUM);
    /* board */
    q.rect(21, 2, 29, 30, BLK); q.rect(22, 3, 27, 28, BONE);
    q.poly([[22, 3], [49, 3], [49, 9], [43, 8], [39, 12], [33, 10], [28, 13], [22, 11]], PLUM); q.path([[22, 11], [28, 13], [33, 10], [39, 12], [43, 8], [49, 9]], BLK);
    for (const x of [22, 31, 40]) q.sprite(sun, x, 14, { '#': RED });
    q.rect(22, 24, 27, 1, BLK); text(q, 'F', 25, 26, BLK); text(q, 'S', 34, 26, BLK); text(q, 'S', 43, 26, BLK);
    /* suit, arm out to the board */
    q.poly([[1, 33], [2, 22], [6, 19], [16, 19], [20, 22], [20, 33]], BLK); q.line(17, 21, 23, 25, BLK, 4); q.rect(24, 24, 3, 3, BONE); q.frame(23, 23, 5, 5, BLK);
    q.poly([[7, 18], [16, 18], [11.5, 28]], BONE);
    /* that tie */
    q.rect(10, 19, 3, 2, RED); q.poly([[10, 21], [13, 21], [15, 29], [11.5, 33], [8, 29]], (x, y) => (x + y * 2) % 5 < 2 ? BONE : RED);
    /* head */
    q.ellipse(11, 10, 6, 8, BLK); q.ellipse(11, 11, 4.4, 6, BONE); q.rect(9, 16, 5, 3, BONE);
    q.poly([[5, 9], [6, 3], [11, 1], [17, 4], [17, 9], [15, 7], [8, 6]], BLK);
    q.rect(8, 10, 2, 1, BLK); q.rect(12, 10, 2, 1, BLK); q.px(11, 12, VIO); q.rect(9, 14, 5, 1, BLK); q.px(8, 13, BLK); q.px(14, 13, BLK);
    q.rect(0, CAPY - 1, SW, 1, BLK); q.rect(0, CAPY, SW, 9, PLUM);
    return still = q.hard;
  }
  function screen(s, d, t) {
    const inside = (i, j) => { const u = Math.abs(i - SW / 2 + .5) / (SW / 2), v = Math.abs(j - SH / 2 + .5) / (SH / 2); return Math.pow(u, 7) + Math.pow(v, 7) < 1; };
    const f = (t * 12) | 0, pic = forecast(), GAP = d === 2 ? 5 : 0, H = SH + GAP;
    const roll = d === 0 ? 0 : d === 1 ? (((t * 7) % 60) > 50 ? ((t * 7) % 60 - 50) * 4.2 : 0) | 0 : (t * 8 + 6) % H | 0;
    const bar = (t * 13 % (SH + 14)) - 7, burst = d === 2 && (t + 2) % 5.3 < .55, o = (t * 9 | 0) % (CAP.length * 4);
    const cap = (x, y) => { const r = y - CAPY - 2, u = x + o; if (r < 0 || r > 4 || (u & 3) === 3) return 0; const g = F35[CAP[(u >> 2) % CAP.length]]; return g ? g[r] & 4 >> (u & 3) : 0; };
    for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {
      if (!inside(i, j)) continue;
      let c = 0;
      if (d < 3) {
        const y = (j + roll) % H, tear = d && Math.abs(j - bar) < 2 ? 4 : 0, x = Math.min(SW - 1, i + tear + (d && hash(j, f) > .95 ? 1 : 0));
        c = y >= SH ? 0 : cap(x, y) ? 1 : pic[y * SW + x];
        if (d === 2) { const n = hash(i >> 1, j, f), lim = burst ? .3 : Math.abs(j - bar) < 4 ? .55 : .95; if (n > lim) c = hash(i >> 1, j, f + 9) > .5 ? 1 : 0; }
      } else c = Math.hypot((i - 12) / 14, (j - 8) / 7) < .7 && (i + j) % 4 === 0 ? 2 : 0;
      s.px(SX + i, SY + j, C(c));
    }
    if (d === 3) { /* the picture has fallen to a line */
      const w = 21 + (hash(f, 3) > .8 ? -6 : 0), y = SY + 21; s.rect(SX + SW / 2 - w, y, w * 2, 1, BONE); if (hash(f, 5) > .25) s.rect(SX + SW / 2 - w + 7, y + 1, w * 2 - 14, 1, BONE); s.rect(SX + SW / 2 - w + 3, y - 1, w * 2 - 6, 1, VIO); s.rect(SX + SW / 2 - w + 3, y + 2, w * 2 - 6, 1, VIO); s.rect(SX + 8, y - 2, SW - 16, 1, PLUM); s.rect(SX + 8, y + 3, SW - 16, 1, PLUM);
    } else { s.path([[SX + 5, SY + 9], [SX + 5, SY + 5], [SX + 8, SY + 3]], BONE); }
    /* VCR: it has been twelve o'clock for months */
    s.rect(46, 145, 20, 6, BLK); if (t % 1 < .6) text(s, d > 2 ? '--:--' : '12:00', 46, 145, d > 2 ? DRY : RED);
  }

  /* ------------------------------------------------------------- floor things */
  function mug(s, x, y, k = 0, tip) {
    if (tip) { s.rect(x, y + 2, 9, 6, T(.95, B)); s.frame(x, y + 2, 9, 6, BLK); s.rect(x + 8, y + 3, 2, 4, BLK); s.rect(x + 3, y, 4, 2, BLK); return; }
    s.rect(x, y, 8, 9, T(1, B)); s.rect(x + 5, y + 1, 2, 7, T(.6, B)); s.frame(x - 1, y - 1, 10, 11, BLK); s.rect(x + 9, y + 2, 3, 5, BLK); s.rect(x + 9, y + 3, 1, 3, WB); s.px(x + 10, y + 2, WB); s.px(x + 11, y + 3, WB); s.px(x + 11, y + 4, WB); s.px(x + 10, y + 5, WB);
    if (k === 0) { s.rect(x + 1, y + 3, 4, 3, DRY); s.px(x + 1, y + 3, WB); s.px(x + 4, y + 5, WB); } else if (k === 1) { s.rect(x, y + 3, 8, 1, VIO); s.rect(x, y + 5, 8, 1, VIO); } else s.rect(x + 2, y + 1, 1, 5, VIO);
  }
  function rug(s, d) {
    const top = 171, bot = 216; s.poly([[84, top], [262, top], [300, bot], [48, bot]], (x, y) => {
      const k = (y - top) / (bot - top), l = 84 - 36 * k, r = 262 + 38 * k, u = (x - l) / (r - l), e = Math.min(u * 180, (1 - u) * 180, (y - top) * 2.2, (bot - y) * 2);
      if (d > 0 && fbm(x / 9, y / 5, 71, 2) < .24 + d * .07) return T(.3, P);
      if (e < 2) return T(.9, B); if (e < 4) return BLK; if (e < 9) return ((x + y * 2) / 5 | 0) % 2 ? T(.72, X) : T(1 / 3, P); if (e < 11) return T(.9, B); if (e < 12) return BLK;
      const a = Math.abs(((u * 11) % 1) - .5), b = Math.abs((k * 3.2 % 1) - .5); return a + b < .3 ? T(.7, X) : a + b < .4 ? T(.9, B) : T(1 / 3, P);
    });
    for (let y = top; y < bot; y += 2) { const k = (y - top) / (bot - top); s.rect(81 - 36 * k, y, 4, 1, T(.9, B)); s.rect(262 + 38 * k, y, 4, 1, T(.9, B)); }
  }
  function table(s, d) {
    const y = 166; s.poly([[126, y], [204, y], [212, y + 13], [118, y + 13]], (a, b) => T(vnoise(a / 22, b * 1.4, 6) > .66 ? .66 : 1 / 3, P)); s.rect(117, y + 11, 97, 2, T(1 / 3, P)); s.line(126, y, 204, y, BLK); s.line(125, y + 1, 118, y + 12, BLK); s.line(205, y + 1, 212, y + 12, BLK);
    s.rect(118, y + 13, 95, 4, T(.66, P)); s.rect(118, y + 13, 95, 1, T(1, P)); s.rect(118, y + 17, 95, 1, BLK); s.rect(117, y + 12, 1, 6, BLK); s.rect(213, y + 12, 1, 6, BLK);
    for (const x of [121, 205]) { s.rect(x, y + 18, 5, 24, T(.66, P)); s.rect(x - 1, y + 18, 1, 24, BLK); s.rect(x + 4, y + 18, 2, 24, BLK); }
    s.rect(128, y + 18, 76, 5, BLK); s.rect(128, y + 30, 76, 2, T(.66, P));
    /* jigsaw: border done, most of a lighthouse, then nothing. never changes */
    for (let j = 0; j < 10; j++) { const l = 158 - j * .35, r = 187 + j * .35; for (let x = Math.ceil(l); x < r; x++) {
      const e = x < l + 4 || x > r - 5 || j < 2 || j > 7, a = x - 158; if (!e && a > 13 + ((j >> 1) * 5) % 6) { s.px(x, y + 1 + j, T(.12, P)); continue; }
      const cutline = (a % 5 === 0 && j % 3 !== 1) || (j % 3 === 2 && a % 5 !== 2);
      s.px(x, y + 1 + j, cutline ? BLK : T(a > 5 && a < 9 ? 1 : (a * 3 + j) % 7 < 2 && !e ? .7 : 1, B)); } }
    for (const [a, b] of [[176, 5], [181, 4], [192, 5], [195, 9], [190, 9], [152, 9]]) { s.rect(a, y + b, 3, 2, WB); s.px(a + 1, y + b - 1, WB); s.rect(a, y + b + 2, 3, 1, BLK); }
    /* always there: remote, ashtray, one mug, a plate */
    mug(s, 129, y - 5, 0);
    s.poly([[142, y + 6], [152, y + 3], [154, y + 5], [144, y + 9]], BLK); s.line(144, y + 6, 151, y + 4, WB); s.px(145, y + 7, RED);
    s.ellipse(200, y + 2, 6, 2.6, BLK); s.ellipse(200, y + 1, 5, 2, T(.9, B)); s.ellipse(200, y + 1, 3, 1, T(.2, B)); s.line(201, y, 206, y - 3, WB);
    if (d > 0) {
      mug(s, 142, y - 8, 1); mug(s, 188, y - 7, 2);
      box(s, 167, y - 9, 15, 9, T(.66, P), T(1, P)); s.poly([[170, y - 9], [173, y - 14], [176, y - 11], [179, y - 13], [179, y - 8]], T(1, B)); s.path([[170, y - 9], [173, y - 15], [176, y - 12], [180, y - 14], [180, y - 9]], BLK); s.rect(169, y - 6, 11, 2, WB);
      for (let i = 0; i < d * 4; i++) { const a = 124 + hash(i, 21) * 86, b = y + 3 + hash(i, 22) * 7 + (i > 5 ? 14 + hash(i, 23) * 6 : 0); s.ellipse(a, b, 3, 2.2, BLK); s.ellipse(a, b, 2.2, 1.5, T(1, B)); s.px(a, b, T(.4, B)); }
      s.line(203, y, 207, y - 2, WB); s.line(197, y, 193, y - 2, WB);
    }
    if (d > 1) {
      if (d < 3) { mug(s, 154, y - 6, 2); mug(s, 134, y - 14, 2); } mug(s, 198, y - 9, 1);
      for (let i = 0; i < 3; i++) { s.ellipse(162, y - 1 - i * 3, 9, 2.6, BLK); s.ellipse(162, y - 2 - i * 3, 8, 1.8, T(.95, B)); } s.ellipse(162, y - 8, 4, 1, T(.6, V)); s.line(164, y - 9, 172, y - 13, WB);
    }
    if (d > 2) { mug(s, 176, y + 4, 0, 1); s.blot(172, y + 11, 7, 2, T(.3, M), 3, .4); s.rect(170, y + 12, 1, 9, DRY); s.rect(174, y + 12, 1, 5, DRY); s.stain(118, y, 96, 12, V, (a, b) => fbm(a / 8, b / 4, 19, 2) > .5); }
  }
  function heater(s, d) {
    const x = 217, y = 157;
    s.curve([[x + 20, y + 26], [x + 30, y + 27], [x + 36, y + 14], [x + 32, y - 2]], BLK, 1.6);
    s.rect(x - 1, y - 1, 26, 29, BLK); s.rect(x, y, 24, 27, T(.8, B)); s.rect(x, y, 24, 1, WB); s.rect(x + 22, y + 1, 2, 26, T(.45, B));
    s.rect(x + 3, y + 4, 18, 15, BLK); s.rect(x + 3, y + 22, 3, 3, BLK); s.rect(x + 9, y + 23, 9, 1, BLK); s.px(x + 4, y + 23, WB); s.rect(x + 1, y + 28, 5, 2, BLK); s.rect(x + 18, y + 28, 5, 2, BLK);
    for (let i = 0; i < 6; i++) s.rect(x + 4 + i * 3, y + 4, 1, 15, T(.7, B));
    if (d > 1) { s.rect(x + 1, y + 20, 4, 1, DRY); s.path([[x + 15, y + 20], [x + 19, y + 25]], BLK); }
    bars(s, d, 0);
  }
  function bars(s, d, t) {
    const x = 217, y = 157, n = d < 1 ? 1 : 2; if (d === 3) { const k = Math.sin(t * 2.1) + Math.sin(t * 5.3) > -.2; s.rect(x + 5, y + 13, 14, 1, k ? DRY : BLK); s.rect(x + 9, y + 13, k ? 5 : 0, 1, RED); return; }
    for (let i = 0; i < n; i++) { const b = y + 13 - i * 6, h = Math.sin(t * 3 + i) > -.5; s.rect(x + 4, b - 1, 16, 3, DRY); s.rect(x + 4, b, 16, 1, RED); if (h) s.rect(x + 8, b, 7, 1, BONE); for (let k = 0; k < 6; k++) s.px(x + 4 + k * 3, b + 1, BLK); }
  }
  const POTX = LEAK, POTY = 170;
  function pot(s, d) {
    const x = POTX, y = POTY;
    s.ellipse(x + 1, y + 11, 13, 3, BLK);
    s.rect(x - 9, y, 19, 11, (a, b) => T(a < x - 6 ? .6 : a < x - 1 ? 1 : a < x + 5 ? .62 : .36, B)); s.ellipse(x, y + 10, 9, 2, T(.5, B)); s.rect(x - 10, y, 1, 11, BLK); s.rect(x + 10, y, 1, 11, BLK); s.ellipse(x, y, 11, 3.4, BLK); s.ellipse(x, y, 10, 2.6, T(1, B)); s.ellipse(x, y, 8.4, 1.8, T(.1, V)); s.rect(x + 11, y + 3, 5, 2, BLK); s.rect(x + 11, y + 2, 4, 1, WB);
    if (d > 0) { s.ellipse(x, y + 13, 12 + d * 3, 1.5 + d, T(.5, V)); s.rect(x - 8 - d, y + 13, 6 + d * 2, 1, T(1, S)); s.rect(x - 9, y + 1, 19, 11, (a, b) => T(a < x - 6 ? .6 : a < x - 1 ? 1 : a < x + 5 ? .62 : .36, B)); s.ellipse(x, y, 11, 3.4, BLK); s.ellipse(x, y, 10, 2.6, T(1, B)); s.ellipse(x, y, 8.4, 1.8, T(.45, V)); s.rect(x - 10, y, 1, 11, BLK); s.rect(x + 10, y, 1, 11, BLK); }
  }
  function slippers(s, d) {
    const sl = (x, y, f) => s.sprite(['...####...', '.##vvvv##.', '#vvwwvvv##', '#vvvvv#kk#', '##vvv#kkk#', '.########.'], x, y, { '#': BLK, v: T(.7, X), w: WB, k: T(.95, B) }, f);
    sl(246, 172, 0); if (d < 2) sl(250, 178, 0); else sl(264, 184, 1);
  }

  /* ------------------------------------------------------------- the rot */
  function rot(s, d) {
    if (d === 1) { damp(s, 64, 138, 22, 8, d, 3); damp(s, 246, 60, 9, 22, d, 21); for (const [x, q] of [[66, 15], [221, 14], [347, 9], [431, 17]]) { s.rect(x, 30, 1, 74, BLK); s.rect(x + 1, 30, 1, 48, T(.95, B)); for (let j = 0; j < q * 1.5; j++) for (let i = 1; i < q - j / 1.5; i++) s.px(x + i, 29 + j, under(x + i, 29 + j, d)); s.poly([[x + q, 29], [x + q + 2, 31 + q * .5], [x + 4, 33 + q * 1.5], [x, 29 + q * 1.5]], (a, b) => T((a - x) / q > .5 ? .72 : 1, B)); s.path([[x + q, 29], [x + q + 2, 31 + q * .5], [x + 4, 33 + q * 1.5], [x, 29 + q * 1.5], [x + q, 29]], BLK); } }
    if (d >= 2) {
      damp(s, 60, 112, 40, 38, d, 3); damp(s, 246, 80, 18, 50, d, 21); damp(s, 345, 124, 14, 34, d, 22); damp(s, 440, 128, 40, 30, d, 24);
      peel(s, 66, 32, 14, 28, d, 4); peel(s, 224, 30, 13, 26, d, 6); peel(s, 240, 34, 9, 44, d, 9); peel(s, 431, 30, 11, 46, d, 11); peel(s, 343, 30, 5, 24, d, 13);
    }
    if (d === 3) {
      damp(s, 6, 60, 30, 60, d, 31); damp(s, 160, 104, 60, 20, d, 33); peel(s, 0, 32, 11, 40, d, 17); peel(s, 468, 36, 12, 60, d, 19);
      for (const [cx, cy, rx, ry] of [[238, 100, 17, 34], [440, 100, 14, 26], [60, 70, 20, 18]]) { /* swellings: lit from the TV side, heavy underneath */
        s.stain(cx - rx, cy - ry, rx * 2, ry * 2, S, (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry) < 1);
        s.tones(cx - rx, cy - ry, rx * 2, ry * 2, (x, y, t) => { const u = (x - cx) / rx, v = (y - cy) / ry, r = Math.hypot(u, v); return r >= 1 ? t : r > .9 ? .08 : clamp(.78 - Math.hypot(u + .35, v + .4) * .62); });
      }
    }
  }
  function floorRot(s, d) {
    if (d < 2) return;
    s.tones(0, FLOOR, 480, 117, (x, y, t) => { const w = Math.sin(x / 31 + y / 60) + Math.sin(x / 13 - y / 17) * .4; return t * (w < -.4 ? .45 : 1); });
    if (d > 2) { s.stain(0, FLOOR, 480, 117, V, (x, y) => fbm(x / 24, y / 9, 61, 3) > .47); s.tones(0, FLOOR, 480, 117, (x, y, t) => fbm(x / 24, y / 9, 61, 3) < .4 ? 0 : t); }
  }

  /* pull the lightmap toward a few flat levels so big areas stay clean and dither only where light turns */
  const settle = L => {
    const v = L.v; for (let i = 0; i < v.length; i++) { const k = Math.min(2, v[i]) * 2, n = Math.floor(k), f = k - n; v[i] = (n + f * .3 + .7 * smooth(.3, .7, f)) / 2; }
  };

  /* ------------------------------------------------------------- room */
  BW.rooms.livingroom = {
    name: 'LIVING ROOM',
    maraX: 340,
    spots: { tv: [3, 74, 82, 80], couch: [106, 101, 136, 66], shelf: [255, 30, 88, 133], plant: [168, 54, 34, 41], window: [118, 28, 49, 68], ceiling: [52, 4, 66, 44] },
    paint(s, d) {
      shell(s, d); rot(s, d); ceiling(s, d); pictures(s, d);
      windowView(s, d); windowFrame(s, d); rightSide(s, d); shelf(s, d);
      floorRot(s, d); rug(s, d); couch(s, d); plant(s, d); drapes(s, d, 0); rod(s, d);
      tv(s, d); pot(s, d); slippers(s, d); table(s, d); heater(s, d); lamp(s, d);
    },
    animate(s, d, t) {
      /* snow in the yard: only over glass */
      for (let i = 0; i < 26; i++) {
        const sp = 6 + hash(i, 1) * 9, y = (hash(i, 2) * 60 + t * sp) % WH, x = (hash(i, 3) * WW + Math.sin(t * .7 + i) * 3 + 70) % WW;
        if ((y > 24 && y < 32) || Math.abs(x - 35) < 2 || (x > 42 && y > 15) || (x < 26 && y > 21) || (x > 25 && y > 29) || x < 5 || x > 66) continue; s.px(WX + x, WY + y, BONE);
      }
      screen(s, d, t); bars(s, d, t);
      /* the leak */
      const per = [4.2, 2.2, 1.3, .8][d], y0 = [20, 20, 26, 54][d], ph = t % per, fall = .55;
      if (ph < fall) { const y = y0 + (POTY - 2 - y0) * (ph / fall) * (ph / fall); s.rect(LEAK, y - 2, 1, 3, BONE); }
      else if (ph < fall + .22) { const k = (ph - fall) / .22; s.px(LEAK - 2 - k * 4, POTY - 3 - Math.sin(k * 3) * 4, BONE); s.px(LEAK + 2 + k * 4, POTY - 3 - Math.sin(k * 3) * 3, BONE); s.rect(LEAK - 4, POTY, 9, 1, BONE); }
      else if (ph > per - .5) s.rect(LEAK, y0, 1, 2, BONE);
    },
    light(L, d) {
      L.ambient([.86, .5, .26, .16][d]);
      if (d === 0) { L.point(163, 66, 170, 130, .55); L.point(456, 84, 120, 110, 1.0); L.point(44, 116, 100, 80, .35); }
      if (d === 1) { L.point(456, 84, 150, 130, 1.25); L.point(44, 108, 230, 130, .95); L.point(163, 66, 70, 60, .4); L.point(229, 172, 64, 34, .7); L.point(97, 14, 70, 40, .4); L.point(165, 170, 80, 26, .35); }
      if (d === 2) { L.point(44, 108, 290, 140, 1.35); L.point(163, 70, 70, 60, .4); L.point(229, 172, 70, 40, .8); L.point(97, 16, 90, 46, .5); L.point(300, 110, 90, 90, .22); L.point(420, 100, 120, 100, .62); L.point(165, 170, 80, 26, .4); }
      if (d === 3) { L.point(40, 112, 130, 80, .85); L.point(163, 74, 110, 100, .75); L.point(104, 32, 90, 50, .95); L.point(229, 172, 60, 34, .7); L.point(162, 142, 90, 46, .75); L.point(405, 100, 60, 90, .35); L.point(298, 110, 70, 80, .3); L.point(97, 172, 36, 24, .9); L.point(168, 172, 80, 24, .45); }
      if (d) L.mul((x, y) => y < 188 ? 1 : 1 - .75 * smooth(188, 250, y));
      if (d > 1) L.mul((x, y) => 1 - .5 * smooth(250, 480, x));
      settle(L);
    }
  };
})();
