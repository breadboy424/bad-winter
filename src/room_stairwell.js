/* BAD WINTER :: STAIRWELL. The only place that is not hers. Black, plum and bone; no violet until the damp gets out. */
(function () {
  const BW = globalThis.BW, { T, C, hash, vnoise, fbm, smooth, clamp } = BW;
  const { P, R, B, K, V, X, M, S, F, D } = BW.R;
  const BLK = C(0), BONE = C(1), PLUM = C(2), VIO = C(3), DRY = C(4), RED = C(5), WB = T(1, B), PL = T(.5, B);
  const F35 = {
    A: [7, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [7, 4, 4, 4, 7], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7],
    P: [7, 5, 7, 4, 4], R: [7, 5, 6, 5, 5], S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], W: [5, 5, 7, 7, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7], J: [1, 1, 1, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], '+': [0, 2, 7, 2, 0], '-': [0, 0, 7, 0, 0],
  };
  const text = (s, str, x, y, p, sc = 1) => { for (const ch of str) { const g = F35[ch]; if (g) g.forEach((r, j) => { for (let i = 0; i < 3; i++) if (r & 4 >> i) s.rect(x + i * sc, y + j * sc, sc, sc, p); }); x += 4 * sc; } };
  const box = (s, x, y, w, h, p, hi, sh) => { s.rect(x, y, w, h, p); if (hi) { s.rect(x + 1, y + 1, w - 2, 1, hi); } if (sh) s.rect(x + w - 2, y + 1, 1, h - 2, sh); s.frame(x, y, w, h, BLK); };
  const E = (x, y, t, ramp) => { const st = BW.RAMPS[ramp || B], v = clamp(t) * (st.length - 1), i = Math.min(st.length - 2, v | 0); return C(st[((v - i) - .07) / .86 > BW.bayer(x, y) ? i + 1 : i]); };

  const STRIPE = 104, SKIRT = 149, FLOOR = 156;
  const BX = 120, BY = 34;                                             // the bulb
  /* how far the flat has got out, 0..1. it starts at door 2B and walks left along the wall */
  const reach = (x, y, d) => d < 2 ? 0 : clamp((d > 2 ? 1.25 : 1) - Math.hypot((x - 428) / (d > 2 ? 210 : 118), (y - 118) / (d > 2 ? 150 : 120)) + (fbm(x / 21, y / 17, 12, 3) - .5) * 1.1);

  /* ------------------------------------------------------------- wall, ceiling, floor */
  function shell(s, d) {
    s.rect(0, 0, 480, 14, T(.16, B)); s.rect(0, 13, 480, 1, BLK);
    s.rect(0, 14, 480, STRIPE - 14, (x, y) => T(.5, B));
    s.rect(0, 14, 480, 4, T(.2, B));
    s.rect(0, STRIPE, 480, 45, T(.26, B));                              // gloss dado, nearly black
    s.rect(0, STRIPE, 480, 1, BLK); s.rect(0, STRIPE + 1, 480, 3, (x, y) => vnoise(x / 9, y, 4) > .86 ? T(.2, B) : T(.92, B)); s.rect(0, STRIPE + 4, 480, 1, BLK);
    s.rect(0, SKIRT, 480, 7, T(.4, B)); s.rect(0, SKIRT, 480, 1, T(.8, B)); s.rect(0, SKIRT + 1, 480, 1, BLK); s.rect(0, FLOOR - 1, 480, 1, BLK);
    /* cracks and chips */
    const crack = (x, y, n, seed, dx = .5) => { for (let i = 0; i < n; i++) { s.px(x, y, BLK); y += 1; x += hash(i, seed) > .62 ? 1 : hash(i, seed) < dx * .6 ? -1 : 0; } };
    crack(152, 16, 34, 2); crack(294, 18, 50, 3); if (d > 0) { crack(92, 18, 40, 5); crack(398, 16, 70, 7, .3); } if (d > 1) { crack(60, 16, 38, 9); crack(362, 16, 80, 8); crack(470, 20, 90, 4, .8); }
    for (const [x, y, r] of [[92, 138, 3], [70, 118, 2], [312, 140, 3], [376, 118, 2], [402, 132, 3], [456, 144, 3], [128, 112, 2], [8, 132, 3], [464, 114, 2], [88, 112, 2]].slice(0, 5 + d * 2)) { s.blot(x, y, r + d * .7, r * .7 + d * .5, T(.9, B), x, .7); s.blot(x + 1, y + 1, r * .5 + d * .4, r * .3 + d * .3, T(.5, B), x + 1, .7); s.line(x - r, y + r + d * .5, x + r - 1, y + r + d * .5, BLK); }
    /* floor: concrete tiles laid at the viewer */
    s.rect(0, FLOOR, 480, 270 - FLOOR, (x, y) => {
      const z = (y - 100) / 56, u = (x - 240) / z, v = 56 / (y - 100) * 9.3, tu = Math.floor(u / 30 + 40), tv = Math.floor(v * 1.55);
      if (Math.abs(u / 30 + 40 - tu) < .035 / z + .012 || Math.floor(56 / (y - 99) * 9.3 * 1.55) !== tv) return BLK;
      const h = hash(tu, tv, 3); return T(h < .24 ? .27 : .5, B);
    });
    s.tones(0, FLOOR, 480, 4, (x, y, t) => t * (y - FLOOR) / 5);
  }
  /* bare pipes along the ceiling and down to the radiator */
  function pipes(s, d) {
    const h = (y, r, x0, x1) => { s.rect(x0, y - 1, x1 - x0, r + 2, BLK); for (let i = 0; i < r; i++) s.rect(x0, y + i, x1 - x0, 1, T([.62, 1, .5, .3, .2][i], B)); for (let x = x0 + 24; x < x1; x += 68) { s.rect(x, y - 2, 5, r + 4, BLK); s.rect(x + 1, y - 1, 3, r + 2, T(.7, B)); s.rect(x + 1, y - 1, 1, r + 2, WB); } };
    h(6, 4, 0, 480); h(14, 3, 0, 142);
    s.rect(138, 14, 6, 124, BLK); s.rect(139, 14, 1, 124, T(.5, B)); s.rect(140, 14, 1, 124, WB); s.rect(141, 14, 2, 124, T(.4, B));
    for (const y of [22, 74, 128]) { s.rect(136, y, 10, 5, BLK); s.rect(137, y + 1, 8, 3, T(.8, B)); s.rect(139, y + 1, 2, 3, WB); }
    s.rect(396, 6, 7, 40, BLK); s.rect(397, 6, 1, 40, T(.5, B)); s.rect(398, 6, 1, 40, WB); s.rect(399, 6, 3, 40, T(.4, B)); s.rect(394, 44, 11, 6, BLK); s.rect(395, 45, 9, 4, T(.7, B));
    /* rag tied round the bad joint */
    s.blot(141, 25, 6, 4, T(.95, B), 4, .3); s.line(136, 26, 146, 24, BLK); s.poly([[139, 28], [146, 28], [147, 38], [143, 35], [140, 39]], T(.8, B)); s.line(143, 29, 143, 35, BLK);
    if (d > 0) for (let i = 0; i < d * 5; i++) { const x = 20 + hash(i, 71) * 440; s.px(x, 11, WB); s.px(x, 12, WB); }
  }

  /* ------------------------------------------------------------- window over the stairs, x 164..218 */
  const WX = 168, WY = 20, WW = 46, WH = 74;
  const drift = d => [14, 22, 34, 46][d];
  function windowOn(s, d) {
    const x = WX, y = WY, w = WW, h = WH, t0 = [1, .5, .28, .2][d], t1 = [1, .78, .5, .42][d];
    s.rect(x - 6, y - 6, w + 12, h + 14, BLK); s.rect(x - 5, y - 5, w + 10, h + 10, T(.8, B)); s.rect(x - 5, y - 5, w + 10, 1, WB); s.rect(x - 2, y - 2, w + 4, h + 4, BLK);
    s.rect(x, y, w, h, (a, b) => {
      const g = (a + b) % 10 === 0 || (a - b + 500) % 10 === 0;
      return g && d < 2 ? E(a, b, .5) : g ? PLUM : E(a, b, t0 + (t1 - t0) * (b - y) / h);
    });
    /* the building opposite, as a shape */
    s.rect(x, y + 34, 15, 40, (a, b) => E(a, b, d < 2 ? .5 : 0)); s.rect(x, y + 33, 16, 1, BONE); for (const [a, b] of [[3, 40], [9, 40], [3, 49], [9, 49]]) s.rect(x + a, y + b, 3, 5, hash(a, b, d) > .55 ? BONE : BLK);
    /* frost creeping in from the frame */
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = Math.min(i, w - 1 - i, j), n = vnoise(i / 4, j / 4, 6) * (3 + d * 3.2); if (e < n - 2 && hash(i, j) > .25) s.px(x + i, y + j, BONE); }
    /* snow against the glass */
    for (let i = 0; i < w; i++) { const q = drift(d) + 6 * Math.sin(i / 15 + 1) + vnoise(i / 5, 2, 9) * 3 - i * .12; for (let j = 0; j < q; j++) s.px(x + i, y + h - 1 - j, j > q - 1.2 ? BLK : j < q * .45 && d > 0 ? E(x + i, y + h - 1 - j, .5 + j / q * .9) : BONE); }
    /* bars */
    s.rect(x + 22, y, 2, h, BLK); for (const q of [24, 49]) { s.rect(x, y + q, w, 2, BLK); }
    s.rect(x + 24, y, 1, h, T(.7, B)); s.rect(x, y + 26, w, 1, T(.7, B)); s.rect(x, y + 51, w, 1, T(.7, B));
    if (d > 0) { s.path([[x + 25, y + 3], [x + 31, y + 10], [x + 30, y + 17], [x + 37, y + 23]], BLK); s.path([[x + 31, y + 10], [x + 42, y + 8]], BLK); s.path([[x + 32, y + 10], [x + 32, y + 1]], BLK); }
    if (d > 1) { /* somebody taped a box over it */
      s.rect(x + 23, y - 1, 24, 26, T(.62, B)); s.frame(x + 22, y - 2, 26, 28, BLK); s.line(x + 24, y + 11, x + 46, y + 11, T(.3, B)); text(s, 'UP', x + 30, y + 15, BLK); s.line(x + 40, y + 20, x + 40, y + 14, BLK); s.px(x + 39, y + 15, BLK); s.px(x + 41, y + 15, BLK);
      for (const [a, b, u, v] of [[21, 3, 28, -3], [43, -3, 49, 3], [20, 22, 28, 28]]) s.line(x + a, y + b, x + u, y + v, WB, 3);
    }
    s.rect(x - 8, y + h + 2, w + 16, 4, WB); s.rect(x - 8, y + h + 6, w + 16, 2, BLK); s.rect(x - 8, y + h + 5, w + 16, 1, T(.6, B));
    if (d > 0) for (let i = 0; i < 24 + d * 6; i++) { const q = vnoise(i / 4, 8, 2) * d * 1.8; s.rect(x + 8 + i, y + h + 2 - q, 1, q, BONE); }
    /* a jam jar of cigarette ends on the sill */
    s.rect(x + 1, y + h - 7, 7, 9, T(.4, B)); s.frame(x, y + h - 8, 9, 10, BLK); s.rect(x + 2, y + h - 3, 5, 3, WB); s.line(x + 5, y + h - 4, x + 8, y + h - 11, WB); s.rect(x + 1, y + h - 7, 1, 7, WB);
  }

  /* ------------------------------------------------------------- stairs */
  const S0 = [150, 157], RUN = 11.4, RISE = 10, N = 10;
  function stairs(s, d) {
    const X1 = S0[0] + RUN * N, Y1 = S0[1] - RISE * N;                    // 264, 57
    /* the well: black under the flight, and the way down */
    s.poly([[S0[0] + 24, 157], [X1, Y1 + 18], [304, Y1 + 18], [304, 157]], BLK);
    s.poly([[184, 156], [304, 156], [304, 184], [170, 184]], BLK);
    for (let i = 0; i < 6; i++) { const a = 296 - i * 16, k = i * 3.2; s.poly([[a, 158 + k], [a + 9 - i * .3, 158 + k], [a + 12 - i * .3, 183], [a + 1, 183]], T([1, .82, .66, .5, .4, .25][i], B)); s.line(a, 158 + k, a + 1, 183, i < 3 ? WB : PL); }
    s.rect(170, 184, 134, 3, T(.7, B)); s.rect(170, 184, 134, 1, WB); s.rect(170, 187, 134, 1, BLK);
    /* under the flight: electric meters, one still turning */
    box(s, 268, 92, 30, 34, T(.3, B)); for (const [a, b] of [[272, 97], [284, 97], [272, 111], [284, 111]]) { s.rect(a, b, 10, 11, T(.62, B)); s.frame(a - 1, b - 1, 12, 13, BLK); s.rect(a + 1, b + 2, 8, 3, BLK); s.rect(a + 6, b + 3, 2, 1, WB); s.rect(a + 1, b + 7, 8, 1, WB); s.rect(a + 1, b + 8, 8, 1, BLK); } s.path([[283, 92], [283, 82], [292, 77]], T(.6, B)); s.path([[276, 126], [276, 150]], T(.5, B));
    /* half landing: slab, and the next flight turning away into the dark */
    s.rect(X1, 18, 40, Y1 - 18, T(.2, B)); s.rect(X1 + 6, 18, 34, Y1 - 18, BLK); for (let i = 0; i < 5; i++) { s.rect(X1 + 8, Y1 - 8 - i * 8, 32, 2, T([.8, .6, .45, .3, .18][i], B)); s.rect(X1 + 8, Y1 - 6 - i * 8, 32, 6, T([.3, .2, .12, .06, 0][i], B)); }
    s.rect(X1 - 1, Y1, 41, 3, WB); s.rect(X1 - 1, Y1 + 3, 41, 9, T(.5, B)); s.rect(X1 - 1, Y1 + 12, 41, 2, BLK); s.rect(X1 - 1, Y1 + 3, 41, 1, BLK);
    /* the flight: string, treads worn hollow in the middle of the nosing */
    for (let i = 0; i < N; i++) {
      const x = Math.round(S0[0] + i * RUN), y = S0[1] - (i + 1) * RISE, w = Math.ceil(RUN);
      s.rect(x, y, w, RISE + 9, T(.33, B));
      s.rect(x, y + 3, 2, RISE - 2, T(.86, B));                                              // riser edge catching light
      s.rect(x - 2, y, w + 3, 2, WB); s.rect(x - 2, y + 2, w + 2, 1, BLK); s.rect(x + 4, y, 4, 1, T(.6, B));
      s.px(x + 5, y + 7, BLK); s.px(x + 8, y + 7, BLK);
    }
    s.poly([[S0[0], 150], [X1, Y1 + 5], [X1, Y1 + 16], [S0[0] + 18, 157], [S0[0], 157]], (x, y) => { const q = y - (S0[1] - (x - S0[0]) / RUN * RISE); return q > 9 ? T(.2, B) : null; });
    s.line(S0[0] + 11, 157, X1, Y1 + 9, BLK); s.line(S0[0] + 24, 158, X1, Y1 + 20, T(.62, B)); s.line(S0[0] + 25, 158, X1 + 1, Y1 + 20, BLK);
    if (d > 0) { s.poly([[218, 98], [226, 98], [224, 103], [219, 101]], BLK); s.rect(196, 118, 2, 3, WB); }                                 // a broken nosing
    if (d > 1) { s.poly([[184, 128], [193, 128], [190, 134], [185, 131]], BLK); }
    /* iron banister */
    const rail = (x) => S0[1] - 38 - (x - S0[0]) / RUN * RISE;
    for (let i = 0; i < N; i++) for (const q of [3, 9]) {
      const x = Math.round(S0[0] + i * RUN + q), y1 = S0[1] - (i + 1) * RISE, y0 = Math.round(rail(x)); if (d > 0 && i === 4 && q === 9) continue; if (d > 2 && i === 2 && q === 3) { s.line(x, y1, x + 6, y0 + 9, BLK, 2); continue; }
      s.rect(x - 1, y0, 3, y1 - y0, BLK); s.rect(x, y0, 1, y1 - y0, T(.78, B)); if (q === 3) { s.rect(x - 1, (y0 + y1) / 2 - 2, 3, 4, T(.9, B)); s.px(x - 2, (y0 + y1) / 2, BLK); s.px(x + 2, (y0 + y1) / 2, BLK); }
    }
    s.line(S0[0] - 1, rail(S0[0]), X1, rail(X1), BLK, 5); s.line(S0[0] - 1, rail(S0[0]), X1, rail(X1), T(.62, B), 3); s.line(S0[0] - 1, rail(S0[0]) - 1, X1, rail(X1) - 1, WB);
    s.rect(X1, rail(X1) - 2, 40, 5, BLK); s.rect(X1, rail(X1) - 1, 40, 1, WB); s.rect(X1, rail(X1), 40, 1, T(.62, B)); for (let x = X1 + 5; x < X1 + 40; x += 6) { s.rect(x - 1, rail(X1) + 3, 3, 35, BLK); s.rect(x, rail(X1) + 3, 1, 35, T(.78, B)); }
    /* newel */
    s.rect(146, 114, 8, 44, BLK); s.rect(147, 115, 6, 42, T(.62, B)); s.rect(147, 115, 2, 42, WB); s.rect(145, 153, 10, 6, BLK); s.rect(146, 154, 8, 4, T(.8, B)); s.ellipse(150, 110, 5.5, 5.5, BLK); s.ellipse(150, 110, 4.5, 4.5, T(.5, B)); s.ellipse(148.5, 108.5, 2, 2, WB); s.rect(145, 114, 10, 2, WB);
    /* one glove, put on the newel by whoever found it */
    s.sprite(['..#.#.#.', '.#w#w#w#', '.#w#w#w#', '#.#wwww#', 'w##wwww#', '#wwwwww#', '.#wwwww#', '..#rrr#.', '..#rrr#.'], 146, 99, { '#': BLK, w: T(.8, X), r: WB });
    /* guard rail in front of the drop */
    s.rect(168, 151, 138, 4, BLK); s.rect(168, 152, 138, 1, WB); s.rect(168, 153, 138, 1, T(.6, B));
    for (let x = 172; x < 304; x += 8) { if (d > 1 && x === 228) continue; const b = d > 2 && x === 212 ? 5 : 0; s.line(x, 155, x + b, 184, BLK, 3); s.line(x, 155, x + b, 184, T(.72, B)); }
    for (const x of [167, 302]) { s.rect(x, 147, 6, 40, BLK); s.rect(x + 1, 148, 4, 38, T(.6, B)); s.rect(x + 1, 148, 1, 38, WB); }
    /* the pier where the wall comes forward */
    s.rect(304, 14, 7, 142, T(.36, B)); s.rect(304, 14, 1, 142, T(.8, B)); s.rect(311, 14, 1, 142, BLK); s.rect(303, 14, 1, 142, BLK); s.rect(304, STRIPE + 1, 7, 3, T(.92, B)); s.rect(304, STRIPE + 4, 7, 45, BLK);
  }

  /* ------------------------------------------------------------- mailboxes, x 8..90 y 52..100 */
  const envelope = (s, x, y, w, h, r, a = 0) => { s.poly([[x, y], [x + w, y + a], [x + w - a * .5, y + h + a], [x - a * .5, y + h]], r || WB); s.path([[x, y], [x + w, y + a], [x + w - a * .5, y + h + a], [x - a * .5, y + h], [x, y]], BLK); };
  function mailboxes(s, d) {
    const x0 = 8, y0 = 53, cw = 27, ch = 23;
    s.rect(x0 - 2, y0 - 3, cw * 3 + 5, ch * 2 + 6, BLK); s.rect(x0 - 1, y0 - 2, cw * 3 + 3, ch * 2 + 4, T(.36, B)); s.rect(x0 - 1, y0 - 2, cw * 3 + 3, 1, WB);
    const names = ['HOLT', 'ORTIZ', 'KOSA', '2B', 'DUNN', 'LEE'];
    names.forEach((n, i) => {
      const x = x0 + (i % 3) * cw, y = y0 + (i / 3 | 0) * ch, full = i === 3, open = i === 4 && d > 0;
      s.rect(x, y, cw - 1, ch - 1, T(.62, B)); s.frame(x, y, cw, ch, BLK); s.rect(x + 1, y + 1, cw - 3, 1, WB); s.rect(x + 1, y + 1, 1, ch - 3, WB); s.rect(x + cw - 3, y + 2, 1, ch - 4, T(.3, B));
      if (open) { /* dented door hanging off one hinge */
        s.rect(x + 2, y + 2, cw - 4, ch - 4, BLK); s.poly([[x + 1, y + 6], [x + 7, y + 9], [x + 6, y + ch + 9], [x - 1, y + ch + 3]], T(.8, B)); s.path([[x + 1, y + 6], [x + 7, y + 9], [x + 6, y + ch + 9], [x - 1, y + ch + 3], [x + 1, y + 6]], BLK); s.rect(x + 13, y + 15, 9, 1, T(.6, B)); return;
      }
      s.rect(x + 3, y + 4, 21, 7, WB); s.frame(x + 2, y + 3, 23, 9, BLK); if (!(i === 5 && d > 1)) text(s, n, x + 4 + (n.length < 5 ? 1 : 0), y + 5, BLK); else s.line(x + 6, y + 5, x + 16, y + 10, BLK);
      s.rect(x + 4, y + 14, 14, 3, BLK); s.rect(x + 4, y + 17, 14, 1, WB); s.ellipse(x + 21, y + 16, 2, 2, BLK); s.px(x + 21, y + 15, WB);
      if (i === 1 || (i === 2 && d > 0)) { s.line(x + 8, y + 19, x + 13, y + 12, T(.3, B)); s.line(x + 9, y + 20, x + 14, y + 13, WB); }                 // dents
      if (full) { /* ours. the flap has not shut since autumn */
        s.rect(x + 3, y + 12, 20, 9, BLK); const k = 3 + d * 2;
        for (let j = 0; j < k; j++) envelope(s, x + 3 + (j * 5) % 9, y + 15 - ((j * 3) % 5) - (d > 1 ? 2 : 0) + (j > 4 ? 5 : 0), 12 + (j & 1) * 3, 8 + d + (j > 4 ? 2 : 0), j % 3 === 1 ? T(.55, B) : WB, ((j * 5) % 7 - 3) * .9);
        s.rect(x + 8, y + 18, 6, 1, RED); s.rect(x + 8, y + 20, 9, 1, BLK);
      }
    });
    /* on top: a parcel for no one, a glove, flyers */
    box(s, 14, 38, 26, 13, T(.55, B), WB); s.rect(14, 44, 26, 2, T(.9, B)); s.rect(26, 38, 3, 13, T(.9, B)); s.rect(18, 40, 6, 3, WB); 
    for (let i = 0; i < 2 + d; i++) s.line(50 + i, 49 - i, 72 + i * 2, 49 - i, i & 1 ? BLK : WB); if (d > 1) envelope(s, 58, 41, 16, 7, WB, 2);
    /* what did not fit, on the floor */
    if (d > 0) for (let i = 0; i < d * 5; i++) envelope(s, 76 + hash(i, 31) * 28 - d * 3, 156 + hash(i, 32) * 17, 9 + hash(i, 33) * 4, 5, i % 4 === 2 ? T(.6, B) : WB, (hash(i, 34) - .5) * 5);
  }

  /* ------------------------------------------------------------- notice, x 98..128 y 54..96 */
  function notice(s, d) {
    const x = 99, y = 55, w = 28, h = 38, hang = d > 2 ? 1 : 0;
    s.tones(x + 2, y + 2, w + 2, h + 3, (a, b, t) => t * .3);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const sk = hang ? Math.round((i) * -.16) : Math.round((i - 14) * -.03), c = !hang && i + j > w + h - (6 + d * 3);
      if (c) continue; if (d > 1 && i < 6 - j * .7) continue;
      const X_ = x + i + (hang ? Math.round(j * .16) : 0), Y = y + j + sk + hang * 4;
      const ed = i === 0 || j === 0 || i === w - 1 || j === h - 1; s.px(X_, Y, ed ? (i === 0 || j === 0 ? T(.62, B) : BLK) : WB);
      if (ed) continue;
      const row = j - 12; if (row >= 0 && row < 18 && row % 3 === 0 && i > 2 && i < (row === 15 ? 13 : 24 - hash(row, 3) * 5) && (i * 7 + row * 3) % 9 > 1 && !(d > 1 && row < 14)) s.px(X_, Y, BLK);
    }
    const oy = hang ? 3 : 0;
    if (!hang) { text(s, 'NOTICE', x + 3, y + 3, BLK); s.rect(x + 3, y + 9, 22, 1, BLK); s.curve([[x + 4, y + 33], [x + 7, y + 30], [x + 10, y + 34], [x + 14, y + 31]], BLK); }
    else { s.rect(x + 7, y + 10, 5, 2, BLK); text(s, 'NOTI', x + 8, y + 6, BLK); s.line(x + 3, y + 44, x + 26, y + 40, BLK); }
    const c = 6 + d * 3; if (!hang) { s.poly([[x + w - c, y + h], [x + w, y + h - c], [x + w - c + 1, y + h - c + 1]], T(.62, B)); s.path([[x + w - c, y + h], [x + w, y + h - c], [x + w - c, y + h - c], [x + w - c, y + h]], BLK); }
    for (const [a, b] of hang ? [[x + 24, y - 1]] : [[x - 1, y - 1], [x + w - 2, y - 2], [x - 2, y + h - 3]].slice(d > 1 ? 1 : 0)) { s.line(a - 3, b + 3, a + 3, b - 1, T(.8, B), 3); s.line(a - 3, b + 4, a + 4, b, T(.4, B)); }
if (d > 1) { /* biro, pressed hard, right across the typing */
      const W = (a, b) => hang ? [x + 1 + a + b * .16, y + 19 + b - a * .16] : [x + 1 + a, y + 13 + b - a * .08];
      for (const st of [[[0, 0], [1, 11], [3, 4], [5, 11], [6, 0]], [[9, 0], [9, 11]], [[13, 0], [13, 11]], [[9, 6], [13, 6]], [[16, 0], [16, 11]], [[16, 0], [19, 0]], [[16, 6], [18, 6]], [[16, 11], [19, 11]], [[21, 11], [21, 0], [25, 11], [25, 0]]]) s.path(st.map(q => W(...q)), RED);
    }
    /* older ones underneath, only their corners left */
    for (const [a, b] of [[94, 60], [94, 90], [131, 66]]) { s.poly([[a, b], [a + 4, b], [a, b + 4]], WB); s.line(a - 1, b + 2, a + 3, b - 2, T(.3, B)); }
  }
  function radiator(s, d) {
    const x = 96, y = 117;
    s.rect(x - 1, y + 5, 40, 31, BLK);
    for (let i = 0; i < 5; i++) { const a = x + i * 7; s.rect(a, y + 1, 6, 33, T(.5, B)); s.rect(a + 1, y, 4, 35, T(.5, B)); s.rect(a + 1, y + 1, 1, 32, WB); s.rect(a + 4, y + 2, 1, 31, T(.2, B)); s.rect(a + 1, y, 4, 1, WB); s.rect(a + 6, y + 3, 1, 32, BLK); s.rect(a, y + 8, 6, 1, T(.3, B)); s.rect(a, y + 27, 6, 1, T(.3, B)); }
    s.rect(x + 2, y + 35, 3, 4, BLK); s.rect(x + 30, y + 35, 3, 4, BLK);
    s.rect(x + 35, y + 28, 9, 4, BLK); s.rect(x + 35, y + 29, 9, 2, T(.8, B)); s.ellipse(x + 39, y + 25, 3, 2.4, BLK); s.rect(x + 37, y + 24, 5, 2, WB); s.rect(139, 138, 3, 10, T(.7, B)); s.rect(138, 138, 1, 10, BLK); s.rect(142, 138, 1, 10, BLK);
    if (d > 0) { s.rect(x + 13, y + 34, 4, 2, DRY); s.rect(x + 14, y + 36, 1, 3 + d, DRY); }
    /* wet mittens someone left to dry; later just the one */
    const m = (a) => s.sprite(['.####.', '#rwrw#', '#wwww#', '#wwww##', '#wwww#w', '#wwwww#', '.#www#.'], a, y - 3, { '#': BLK, w: T(.8, X), r: WB }); if (d < 2) m(x + 4); if (d < 3) m(x + 17);
  }

  /* ------------------------------------------------------------- caged bulb */
  function bulb(s, d) {
    const x = BX, y = BY;
    s.rect(x - 1, 16, 3, 8, BLK); s.rect(x, 16, 1, 8, T(.8, B)); s.rect(x - 7, 14, 15, 4, BLK); s.rect(x - 6, 15, 13, 2, T(.8, B)); s.rect(x - 5, 22, 11, 5, BLK); s.rect(x - 4, 23, 9, 3, T(.62, B)); s.rect(x - 4, 23, 9, 1, WB);
    s.ellipse(x, y + 1, 5.4, 7, d > 2 ? PLUM : BONE); if (d < 3) { s.path([[x - 2, y - 3], [x - 1, y + 2], [x + 1, y + 2], [x + 2, y - 3]], C(d ? 3 : 2)); } else { s.path([[x - 2, y - 3], [x - 1, y + 2], [x + 1, y + 2], [x + 2, y - 3]], BONE); s.rect(x - 1, y + 2, 3, 1, RED); s.ellipse(x - 2, y + 5, 2, 1, BLK); }
    for (const q of [-8, -4, 4, 8]) s.curve([[x + q * .6, y - 8], [x + q, y], [x + q * .8, y + 7], [x, y + 11]], d > 2 ? T(.95, B) : BLK); s.rect(x, y - 7, 1, 18, d > 2 ? T(.95, B) : BLK);
    for (const q of [-3, 3]) s.line(x - 8, y + q, x + 8, y + q, d > 2 ? T(.95, B) : BLK); s.rect(x - 1, y + 10, 3, 2, BLK);
    for (let i = 0; i < 4; i++) s.px(x - 3 + i * 2, y + 6 - (i & 1), BLK);                                                             // flies
  }

  /* ------------------------------------------------------------- the landing: doors, hose, sled */
  function door(s, d, x, y, w, h, label, ours) {
    s.rect(x - 7, y - 7, w + 14, h + 7, T(.5, B)); s.frame(x - 8, y - 8, w + 16, h + 9, BLK); s.rect(x - 6, y - 6, w + 12, 1, WB); s.rect(x - 6, y - 6, 1, h + 6, WB); s.rect(x - 1, y - 1, w + 2, h + 1, BLK);
    s.rect(x, y, w, h, (a, b) => T(ours ? (vnoise(a / 3, b / 40, 5) > .7 ? .2 : .3) : .5, B)); s.rect(x, y, 1, h, T(.8, B)); s.rect(x, y, w, 1, T(.8, B));
    for (const [a, b, e, f] of [[5, 6, w - 10, 34], [5, 60, w - 10, 32]]) { s.rect(x + a, y + b, e, f, T(ours ? .18 : .36, B)); s.frame(x + a, y + b, e, f, BLK); s.rect(x + a, y + b + f, e, 1, T(.82, B)); s.rect(x + a + e, y + b, 1, f, T(.82, B)); }
    const cx = x + (w >> 1); s.ellipse(cx, y + 12, 2.4, 2.4, BLK); s.ellipse(cx, y + 12, 1.4, 1.4, WB); s.px(cx, y + 12, BLK);
    s.rect(cx - 9, y + 19, 19, 13, BLK); text(s, label, cx - 7, y + 21, WB, 2);
    s.rect(x + 9, y + 48, w - 18, 6, WB); s.frame(x + 8, y + 47, w - 16, 8, BLK); s.rect(x + 11, y + 50, w - 22, 1, BLK);                  // letter flap
    s.ellipse(x + w - 5, y + 52, 3.4, 3.4, BLK); s.ellipse(x + w - 5, y + 52, 2.4, 2.4, T(.9, B)); s.rect(x + w - 7, y + 41, 5, 5, BLK); s.rect(x + w - 6, y + 42, 3, 3, WB); s.px(x + w - 5, y + 43, BLK);
    s.rect(x, y + h - 5, w, 5, T(.62, B)); s.rect(x, y + h - 5, w, 1, WB);                                                                    // kick plate
  }
  function landing(s, d) {
    door(s, d, 322, 58, 40, 98, '2A', false); door(s, d, 410, 58, 40, 98, '2B', true);
    /* 2A: paper snowflake, takeaway menu on the knob */
    s.sprite(['..#.#..', '.##.##.', '###.###', '...#...', '###.###', '.##.##.', '..#.#..'], 326, 61, { '#': WB });
    if (d > 0) { s.poly([[354, 112], [361, 111], [362, 124], [355, 125]], WB); s.path([[354, 112], [361, 111], [362, 124], [355, 125], [354, 112]], BLK); s.rect(356, 115, 4, 1, DRY); s.rect(356, 118, 4, 1, BLK); s.rect(356, 120, 3, 1, BLK); }
    if (d > 1) { s.rect(325, 100, 9, 11, WB); s.frame(324, 99, 11, 13, BLK); text(s, 'TO', 326, 101, BLK); text(s, 'L', 326, 106, BLK); s.rect(330, 106, 1, 5, BLK); }          // TO LET
    /* 2B: old screw holes, a second bolt, kicked panel */
    s.rect(445, 86, 4, 7, WB); s.frame(444, 85, 6, 9, BLK); s.path([[417, 146], [422, 140], [420, 134]], T(.7, B)); if (d > 0) s.path([[430, 122], [434, 131], [431, 138], [437, 146]], BLK);
    /* fire point: hose reel in a glass box, extinguisher under it */
    s.rect(372, 50, 28, 32, BLK); s.rect(373, 51, 26, 30, T(.95, X)); s.rect(376, 54, 20, 24, BLK); for (const r of [9, 7, 5, 3]) { s.ellipse(386, 66, r, r, r % 4 === 1 ? T(.9, B) : BLK); } s.px(386, 66, WB); s.line(386, 75, 393, 77, WB); s.line(378, 72, 390, 55, T(.7, B)); s.line(380, 74, 393, 56, T(.4, B)); text(s, 'FIRE', 378, 84, WB); s.rect(373, 51, 26, 1, T(1, R));
    s.rect(382, 112, 11, 28, BLK); s.rect(383, 113, 9, 26, T(.95, X)); s.rect(384, 114, 2, 24, T(.82, R)); s.rect(383, 121, 9, 8, WB); s.rect(385, 123, 5, 1, BLK); s.rect(385, 125, 5, 1, BLK); s.rect(385, 108, 5, 4, BLK); s.line(381, 107, 390, 107, WB); s.line(381, 109, 388, 109, T(.6, B)); s.curve([[390, 109], [396, 113], [395, 128], [397, 134]], BLK, 2); s.rect(380, 118, 15, 2, T(.6, B)); s.px(397, 135, WB);
    /* scratched in the paint, some of it very old */
    const g = WB; text(s, 'J+K', 366, 140, g); s.path([[381, 146], [379, 143], [380, 141], [382, 143], [384, 141], [385, 143], [382, 147]], g); text(s, 'NO HEAT', 14, 112, g); for (let i = 0; i < 4; i++) s.line(46 + i * 3, 111, 46 + i * 3, 117, g); s.line(43, 116, 58, 112, g);
    if (d > 0) { text(s, 'STILL', 14, 120, g); s.line(36, 122, 46, 122, g); }
    /* stencilled floor number */
    for (const [a, b, w, h] of [[149, 48, 11, 3], [157, 51, 3, 6], [149, 57, 11, 3], [149, 60, 3, 7], [149, 67, 11, 3]]) s.rect(a, b, w, h, T(.1, B));
    /* mats */
    s.poly([[318, 160], [364, 160], [368, 170], [313, 170]], (x, y) => T((x + y) % 3 ? .3 : .75, B)); s.path([[318, 160], [364, 160], [368, 170], [313, 170], [318, 160]], WB); s.line(313, 171, 368, 171, BLK);
    s.poly([[406, 160], [453, 160], [460, 171], [402, 171]], (x, y) => { const f = fbm(x / 6, y / 4, 5, 2); return T(d > 1 && f > .56 ? 0 : (x * 2 + y) % 4 ? .4 : .66, B); }); s.path([[406, 160], [453, 160], [460, 171], [402, 171], [406, 160]], T(.86, B)); s.line(402, 172, 460, 172, BLK);
    if (d < 3) { /* milk, for 2A. nobody orders for 2B */
      for (const a of [350, 357].slice(0, 2 - (d > 1 ? 1 : 0))) { s.rect(a, 148, 5, 12, BLK); s.rect(a, 150, 4, 9, d > 1 ? T(.3, B) : WB); s.rect(a + 1, 146, 2, 4, d > 1 ? T(.5, B) : WB); s.rect(a + 3, 151, 1, 8, T(.5, B)); s.rect(a, 145, 4, 1, BLK); }
    }
    /* the child's sled */
    if (d < 3) { s.rect(460, 100, 17, 58, BLK); for (let i = 0; i < 5; i++) { s.rect(462 + i * 3, 104, 2, 46, T(i === 2 ? .9 : .7, i === 2 ? X : B)); } s.rect(461, 112, 15, 2, WB); s.rect(461, 138, 15, 2, WB); s.curve([[461, 158], [460, 108], [463, 98], [468, 96]], WB); s.curve([[476, 158], [477, 108], [474, 98], [469, 96]], WB); s.curve([[463, 106], [457, 116], [458, 130], [464, 136]], T(.8, X)); s.rect(460, 157, 17, 2, PL); }
    else { s.poly([[424, 184], [468, 174], [474, 180], [430, 191]], BLK); for (let i = 0; i < 3; i++) s.line(427 + i * 2, 186 + i * 2, 469 + i * 2, 176 + i * 2, T(.7, B)); s.line(424, 184, 468, 174, WB); s.line(440, 179, 446, 188, WB); }
  }
  function prints(s, d) {
    /* wet boots: up the stairs, across, to our door. only ever one set */
    const pts = [[196, 206, 0], [214, 199, 1], [236, 204, 0], [256, 196, 1], [282, 200, 0], [304, 192, 1], [330, 193, 0], [352, 184, 1], [376, 185, 0], [396, 177, 1], [414, 178, 0]];
    for (const [x, y, k] of pts) { s.ellipse(x, y, 6, 2.2, BLK); s.ellipse(x - 9, y + .6, 2.4, 1.6, BLK); s.px(x + 6, y - 1, PLUM); for (let i = -3; i < 5; i += 3) s.px(x + i, y, PL); }
    s.blot(268, 215, 22, 5, T(.2, B), 6, .3); s.blot(110, 188, 26, 6, T(.2, B), 9, .3); s.blot(104, 187, 9, 2, T(.9, B), 4, .5);
    s.blot(141, 163, 11 + d * 3, 3 + d * .6, T(.16, B), 3, .3); s.rect(134, 161, 9, 1, WB);
  }

  /* ------------------------------------------------------------- bags */
  function bag(s, x, y, w, h, seed, slump = 0) {
    /* x,y = bottom centre. black plastic: all outline and glints */
    const sil = (g, p) => { s.blot(x, y - h * .44, w / 2 + g, h * .46 + g, p, seed, .16); s.rect(x - w * .4 - g, y - h * .32, w * .8 + g * 2, h * .3 + g, p); s.poly([[x - 5 - g, y - h * .78], [x + 5 + g, y - h * .78], [x + 2 + g, y - h - 1 - g], [x - 2 - g, y - h - 1 - g]], p); const k = seed & 1 ? 1 : -1; s.poly([[x - 1, y - h + 2 + g], [x - (6 + g) * k, y - h - 6 - g], [x - (9 + g) * k, y - h - 2], [x - 5 * k, y - h + 1 + g]], p); s.poly([[x + 1, y - h + 2 + g], [x + (2 - g) * k, y - h - 7 - g], [x + (6 + g) * k, y - h - 8 - g], [x + (5 + g) * k, y - h - 2]], p); };
    sil(1.4, T(.56, B)); sil(0, BLK);
    const r = BW.rng(seed * 77);
    for (let i = 0; i < 5; i++) { const a = -.9 + i * .42 + r() * .2, x1 = x + a * w * .42, y1 = y - h * (.2 + r() * .3); s.curve([[x + a * 3, y - h * .84], [x + a * w * .3, y - h * .6], [x1, y1]], T(i === 1 ? 1 : .55, B)); }
    s.curve([[x - w * .36, y - h * .5], [x - w * .4, y - h * .3], [x - w * .32, y - h * .12]], WB, 1.6); s.line(x - w * .3, y - h * .62, x - w * .22, y - h * .7, WB, 2);
    s.curve([[x + w * .1, y - h * .3], [x + w * .24, y - h * .22], [x + w * .34, y - h * .3]], T(.6, B)); s.curve([[x - w * .18, y - h * .16], [x, y - h * .1], [x + w * .2, y - h * .14]], T(.5, B));
    s.line(x - 3, y - h + 1, x + 3, y - h, WB); const k = seed & 1 ? 1 : -1; s.line(x - 3 * k, y - h - 1, x - 6 * k, y - h - 4, PL); s.line(x + 3 * k, y - h - 2, x + 4 * k, y - h - 6, PL);
  }
  function bags(s, d) {
    s.ellipse(40, 176, [24, 44, 52, 58][d], 6, BLK);
    const L = [[[34, 178, 32, 32, 3]], [[20, 172, 30, 34, 5], [62, 173, 27, 26, 8], [38, 180, 34, 32, 3]], [[14, 168, 32, 40, 5], [48, 166, 34, 42, 11], [78, 171, 26, 28, 8], [28, 181, 38, 34, 3], [62, 183, 32, 28, 13]],
      [[10, 162, 34, 46, 5], [44, 158, 38, 50, 11], [76, 166, 32, 38, 8], [22, 132, 32, 30, 17], [54, 130, 30, 26, 19], [22, 176, 40, 38, 3], [58, 178, 36, 36, 13], [88, 182, 28, 26, 23], [38, 186, 36, 28, 29]]][d];
    for (const b of L) bag(s, ...b);
    if (d > 0) { /* one has split: cans, a cracker box, a lot of tissues */
      const x = d > 1 ? 70 : 46, y = d > 2 ? 185 : 179; s.poly([[x, y - 13], [x + 9, y - 9], [x + 12, y], [x + 1, y - 2]], T(.6, B)); for (let i = 0; i < 4 + d * 2; i++) { const a = x + 8 + hash(i, 3) * (12 + d * 8), b = y - 1 + hash(i, 4) * 6; s.ellipse(a, b, 2.6, 2, BLK); s.ellipse(a, b, 1.8, 1.3, WB); }
      s.poly([[x + 12, y - 4], [x + 25, y - 7], [x + 27, y - 1], [x + 14, y + 3]], T(.95, X)); s.path([[x + 12, y - 4], [x + 25, y - 7], [x + 27, y - 1], [x + 14, y + 3], [x + 12, y - 4]], BLK); s.line(x + 15, y - 2, x + 23, y - 4, WB, 2); s.rect(x + 27, y, 3, 2, WB); s.rect(x + 25, y + 3, 2, 1, WB); 
    }
    if (d > 2) for (let i = 0; i < 5; i++) s.rect(18 + i * 17, 186 + hash(i, 5) * 4, 7 + hash(i, 6) * 12, 1, T(.9, V));
  }

  /* ------------------------------------------------------------- the damp comes through from 2B */
  function rot(s, d) {
    if (d < 2) return;
    s.stain(150, 0, 330, 158, V, (x, y) => reach(x, y, d) > .06);
    s.tones(150, 0, 330, 158, (x, y, t) => {
      const r = reach(x, y, d); if (r <= .06) return t; if (r < .12) return y > STRIPE + 4 ? .75 : .1;                 // tide line
      const n = fbm(x / 12, y / 10, 44, 3), q = r > .55 ? 1 : r > .3 ? .8 : .5; return y > STRIPE + 4 ? t * .8 + (n > .55 ? .45 : .1) * q : n > .62 ? .3 : n > .44 ? 1 : .5;
    });
    /* paint letting go in tongues, over the door and down the pier */
    const flap = (x, y, w, h, sd) => { for (let i = 0; i < w; i++) { const l = h * (.6 + .5 * vnoise(i / 3, sd)); for (let j = 0; j < l; j++) s.px(x + i, y + j, T(vnoise((x + i) / 6, (y + j) / 7, 3) > .55 ? 1 : .5, V)); for (let j = 0; j < 7; j++) s.px(x + i + 1, y + l + j, j === 6 || i === 0 ? BLK : T(j < 2 ? 1 : .66, B)); } };
    flap(414, 24, 26, 14, 3); flap(462, 40, 14, 22, 7); if (d > 2) { flap(330, 22, 22, 12, 9); flap(376, 20, 16, 16, 5); flap(364, 88, 7, 12, 11); }
    /* wet runs from the lintel */
    for (let i = 0; i < d * 4; i++) { const x = 402 + hash(i, 81) * 58, l = 20 + hash(i, 82) * 50 * (d - 1); for (let j = 0; j < l; j++) s.tones(x + Math.sin(j / 8 + i), 50 + j, 1, 1, () => .04); }
    if (d > 2) { /* swelling round the frame, skin pulled over a corner */
      for (const [cx, cy, rx, ry] of [[401, 78, 9, 26], [458, 74, 9, 30], [430, 45, 28, 8]]) { s.stain(cx - rx, cy - ry, rx * 2 + 1, ry * 2 + 1, S, (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry) < 1); s.tones(cx - rx, cy - ry, rx * 2 + 1, ry * 2 + 1, (x, y, t) => { const u = (x - cx) / rx, v = (y - cy) / ry, q = Math.hypot(u, v); return q >= 1 ? t : q > .9 ? .05 : clamp(.86 - Math.hypot(u + .4, v + .3) * .62); }); s.curve([[cx - rx * .5, cy - ry * .5], [cx, cy], [cx + rx * .2, cy + ry * .6]], T(.6, X)); }
    }
    /* under the door */
    const a = d > 2 ? 72 : 34, b = d > 2 ? 30 : 11;
    const pool = (x, y) => { const u = (x - 430) / a, v = (y - 156) / b; return y < 156 ? 9 : Math.hypot(u, v) + (fbm(x / 11, y / 5, 6, 3) - .5) * .8; };
    s.stain(340, 156, 140, 60, V, (x, y) => pool(x, y) < 1); s.tones(340, 156, 140, 60, (x, y, t) => { const q = pool(x, y); return q >= 1 ? t : q > .92 ? 1 : q > .8 ? .3 : q > .42 ? 1 - (q > .6 ? .4 : 0) : .9; });
    s.rect(410, 154, 40, 2, d > 2 ? VIO : T(1, V)); if (d > 2) { s.rect(418, 155, 24, 1, DRY); s.rect(410, 134, 40, 20, (x, y) => vnoise(x / 4, y / 9, 8) > .9 - (y - 134) / 26 ? T(.9, V) : null); }
  }

  const settle = L => { const v = L.v; for (let i = 0; i < v.length; i++) { const k = Math.min(2, v[i]) * 2, n = Math.floor(k), f = k - n; v[i] = (n + f * .3 + .7 * smooth(.3, .7, f)) / 2; } };

  BW.rooms.stairwell = {
    name: 'STAIRWELL',
    maraX: 340,
    spots: { mailboxes: [6, 50, 86, 53], stairs: [146, 100, 124, 84], window: [162, 14, 58, 84], notice: [95, 52, 36, 46], bulb: [107, 14, 27, 34], bags: [6, 122, 78, 62] },
    paint(s, d) {
      shell(s, d); pipes(s, d); rot(s, d);
      windowOn(s, d); landing(s, d); prints(s, d); stairs(s, d);
      radiator(s, d); mailboxes(s, d); notice(s, d); bulb(s, d); bags(s, d);
    },
    animate(s, d, t) {
      /* snow past the glass, above the drift */
      for (let i = 0; i < 18; i++) {
        const y = (hash(i, 2) * 70 + t * (7 + hash(i, 1) * 8)) % 74, x = (hash(i, 3) * WW + Math.sin(t * .6 + i) * 3 + 46) % WW;
        if (y > WH - drift(d) - 9 || Math.abs(x - 23) < 2 || Math.abs(y - 25) < 2 || Math.abs(y - 50) < 2 || (d > 1 && x > 21 && y < 27)) continue; s.px(WX + x, WY + y, d < 1 ? PLUM : BONE);
      }
      /* the bulb: a mains buzz, and dips that get longer */
      const f = (t * 10) | 0, dip = hash(f >> 1, 4) > [.95, .86, .72, .45][d];
      if (dip) { s.tones(BX - 74, 14, 150, 96, (x, y, v) => { const q = Math.hypot((x - BX) / 74, (y - BY) / 78); return q > 1 ? v : v * (.45 + .55 * q); }); s.ellipse(BX, BY + 1, 3, 5, d > 2 ? BLK : PLUM); if (d < 3) s.rect(BX - 1, BY + 2, 3, 1, BONE); }
      else if (d > 2) { s.rect(BX - 1, BY + 2, 3, 1, BONE); s.px(BX, BY + 1, RED); }
      /* a car goes by: the window slides across the wall */
      const c = (t + 7) % 11; if (c < 1.8) { const k = c / 1.8, x0 = 6 + k * 250, a = 1 + [.35, .6, 1.3, 3][d] * Math.sin(k * Math.PI); s.tones(x0, 30, 46, 84, (x, y, v) => { const u = x - x0 - (y - 30) * .16; return u < 0 || u > 32 || Math.abs(u - 16) < 1.5 || Math.abs(y - 58) < 1.5 || Math.abs(y - 86) < 1.5 ? v : v * a; }); }
      /* pipe drip into the puddle by the newel */
      const per = [5, 3.1, 1.9, 1.1][d], ph = t % per; if (ph < .6) { const y = 40 + 122 * (ph / .6) ** 2; s.rect(141, y - 2, 1, 3, BONE); } else if (ph < .8) { const k = (ph - .6) / .2; s.rect(141 - 3 - k * 5, 163, 6 + k * 10, 1, BONE); s.px(141 - 3 - k * 2, 159 - k * 2, BONE); s.px(141 + 3 + k * 2, 158 - k * 2, BONE); }
      /* meter disc */
      s.rect(285 + ((t * 5 | 0) % 7), 104, 2, 1, BLK);
    },
    light(L, d) {
      L.ambient([1, .74, .44, .18][d]);
      L.point(BX, BY, [170, 170, 150, 64][d], [130, 140, 130, 60][d], [.85, .95, .95, .75][d]);
      L.point(46, 78, 60, 40, [.35, .3, .3, 0][d]);
      L.point(191, 60, [110, 100, 90, 110][d], [100, 100, 90, 110][d], [.4, .35, .35, .75][d]);
      if (d === 1) L.point(386, 90, 130, 130, .3);
      if (d === 2) { L.point(425, 100, 170, 140, .85); L.point(45, 130, 90, 90, .55); L.point(200, 134, 90, 56, .35); }
      if (d === 3) { L.point(430, 140, 190, 170, 1.15); L.point(50, 156, 110, 80, .85); L.point(50, 76, 90, 50, .5); L.point(236, 170, 90, 30, .35); }
      if (d) L.mul((x, y) => y < 188 ? 1 : 1 - .75 * smooth(188, 250, y));
      settle(L);
    }
  };
})();
