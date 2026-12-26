/* BAD WINTER :: narrator.js
   NARRATOR, seen once, in the bathroom mirror. Same method, palette and pixel size as MARA (mara.js), drawn face on
   and closer, under a strip light: flat bone planes, sockets that drop straight to plum. Nobody in particular, and nobody you'd take
   for Mara: long face, bent nose, pale hair hung over one side and hooked behind the other ear, lit from the other side. */
(function () {
  const BW = globalThis.BW, { T, C, hash, vnoise, clamp, lerp, smooth, Surface } = BW, { V, S, F, M, B } = BW.R;
  const BLACK = 0, BONE = 1, PLUM = 2, VIOLET = 3, DRIED = 4, RED = 5;
  const W = 270, H = 270, CX = 135, EY = 104;             // axis of the head, eye line

  const spl = (tab, t) => {
    if (t <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) { const [a, va] = tab[i - 1], [b, vb] = tab[i], u = (t - a) / (b - a); return lerp(va, vb, u * u * (3 - 2 * u) * .4 + u * .6); }
    return tab[tab.length - 1][1];
  };
  const skin = t => t < .5 ? T(t * 2, V) : T(t, S), raw = t => t < .5 ? T(t * 1.3, M) : T(t, F);
  const flat = (t, k) => { let u = t < .5 ? t * 4 : 2 + (t - .5) * 2; const n = Math.floor(u), f = u - n; u = n + lerp(f, smooth(.3, .7, f), k); return u < 2 ? u / 4 : .5 + (u - 2) / 2; };

  /* half-widths of the head by height: a plain jaw with a corner to it, a blunt chin */
  const LEFT = [[-86, 8], [-80, 27], [-66, 41], [-46, 48], [-22, 50], [6, 50], [22, 49], [40, 44], [56, 40], [70, 34], [80, 27], [88, 17], [92, 0]];
  const RIGHT = [[-86, 8], [-80, 27], [-66, 42], [-46, 49], [-22, 51], [6, 51], [24, 50], [40, 45], [58, 41], [71, 35], [81, 27], [88, 17], [92, 0]];
  let tones = null;
  function sculpt() {
    if (tones) return tones;
    const Z = new Float32Array(W * H), IN = new Uint8Array(W * H), TN = new Float32Array(W * H);
    const G = [                                            // x, y, rx, ry, height
      [-24, -13, 17, 5, 7], [24, -13, 17, 5, 7], [0, -12, 9, 6, 3],
      [-25, 2, 15, 10, -13], [25, 2, 15, 10, -13], [-9, -2, 5, 9, -5], [9, -2, 5, 9, -5],
      [-25, 1, 11, 7, 8], [25, 1, 11, 7, 8],
      [-36, 20, 9, 7, 8], [36, 20, 9, 7, 8], [-31, 45, 9, 19, -11], [31, 45, 9, 19, -11],
      [0, 58, 18, 14, 5], [0, 56, 13, 3, 1.4], [0, 63, 12, 3, 1.8], [0, 69, 13, 3, -3.4], [-7, 81, 8, 7, 4], [8, 81, 8, 7, 4],
      [-40, -34, 9, 20, -8], [40, -34, 9, 20, -8], [0, 47, 2.6, 5, -2], [-14, -46, 14, 12, 3], [15, -46, 14, 12, 3],
    ];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = i - CX, y = j - EY; if (y < -86 || y > 92) continue;
      const w = spl(x < 0 ? LEFT : RIGHT, y), u = Math.abs(x) / (w + 1); if (u >= 1) continue;
      let z = 50 * Math.pow(1 - Math.pow(u, 2.5), .5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y - 1) / 97, 3.2)), .5);
      for (const [a, b, rx, ry, h] of G) { const e = ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2; if (e < 6) z += h * Math.exp(-e); }
      if (y > -16 && y < 46) {                             // nose, with the bump of an old break
        const k = clamp((y + 14) / 50), half = lerp(5.5, 8.4, k), ax = 4.5 * Math.sin(k * 3.1);
        z += (lerp(3, 17, k * k * .4 + k * .6) + 5 * Math.exp(-(((k - .4) / .1) ** 2))) * (y > 36 ? Math.max(0, 1 - ((y - 36) / 9) ** 2) : 1) * Math.exp(-Math.pow(Math.abs(x - ax) / half, 2.4) * 1.15);
        for (const m of [-9, 10]) z += 3.6 * Math.exp(-(((x - m) / 4) ** 2) - ((y - 36) / 5.5) ** 2);
      }
      Z[j * W + i] = z; IN[j * W + i] = 1;
    }
    const lx = .52, ly = -.46, lz = .72, hyp = Math.hypot(lx, ly), ux = lx / hyp, uy = ly / hyp, sl = lz / hyp;
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i; if (!IN[k]) continue; const at = (q, o) => IN[q] ? Z[q] : Z[k] + o;
      const gx = (at(k + 1, -3) - at(k - 1, -3)) / 2, gy = (at(k + W, -3) - at(k - W, -3)) / 2, l = Math.sqrt(gx * gx + gy * gy + 1); let occ = 0;
      for (let q = 2; q < 30; q++) { const a = Math.round(i + ux * q), b = Math.round(j + uy * q), w = b * W + a; if (b < 0 || !IN[w]) break; occ = Math.max(occ, Z[w] - Z[k] - q * sl); }
      const nl = Math.max(0, (-gx * lx - gy * ly + lz) / l) * (1 - .7 * smooth(.6, 3, occ));
      TN[k] = clamp(.16 + smooth(.34, .84, nl) * .98);
    }
    return tones = { TN, IN };
  }

  function eye(s, cx, cy, side, open, gx, tw) {            // side -1 left, 1 right. inner corner faces the nose
    const n = 27, x0 = cx - 13;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), t = side < 0 ? 1 - q : q, x = x0 + i, base = cy + lerp(2, -.4 + (side > 0 ? 1.4 : 0), t);
      const a = Math.pow(Math.sin(Math.PI * Math.pow(t, .85)), .75), b = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.2)), .85);
      const up = Math.round(base - (open <= 0 ? -b * 3.5 : a * 9 * open)), dn = Math.round(base + b * 5);
      if (open > 0) for (let y = up; y <= dn; y++) {
        const e = Math.hypot(x - cx - gx, y - cy + .6); let c = BONE;
        if (e < 1.7) c = BLACK; else if (e < 5) c = y < cy - 2 ? BLACK : e > 3.4 ? PLUM : VIOLET; else if (e < 6) c = BLACK;
        else if (y - up < 2) c = VIOLET;
        else if (Math.abs(Math.sin(x * .9 + y * 1.7) * 4 + (y - cy) * 1.3) < .8 || t < .1) c = RED;      // vessels, running in from the corners
        else if (hash(x, y, 5) < .12) c = DRIED;
        s.px(x, y, C(c));
      }
      const th = open <= 0 ? 2 : t > .3 ? 3 : 2; for (let k = 0; k < th; k++) s.px(x, up - k, C(BLACK));
      s.px(x, dn + 1, C(t > .06 && t < .94 ? RED : DRIED)); if (t > .2 && t < .9) s.px(x, dn + 2, C(t > .5 ? BLACK : DRIED));
      if (t > .1) { const y = Math.round(cy - lerp(8, 13, Math.sin(Math.PI * t)) + 3 * t); if (y < up - 3) s.px(x, y, C(BLACK)); }
      const bag = Math.round(cy + 8 + 6 * Math.sin(Math.PI * q)); if (q > .06 && q < .95) { s.px(x, bag, C(BLACK)); if (q > .3 && q < .7) s.px(x, bag + 5, C(PLUM)); }
    }
    if (open > 0) { s.px(cx + gx - 2, cy - 2, C(BONE)); s.px(cx + gx - 1, cy - 2, C(BONE)); }
  }

  /* lank clump: greasy strands packed together, thinning to a wet point */
  function pale(s, pts, w, seed, lit) {
    const at = i => pts[clamp(i, 0, pts.length - 1)], n = pts.length - 1, N = Math.round(w) + 2;
    for (let q = 0; q < n; q++) {
      const [a, b, c, d] = [at(q - 1), at(q), at(q + 1), at(q + 2)], m = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.4);
      for (let k = 0; k <= m; k++) {
        const t = k / m, T0 = (q + t) / n, g = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
        const e = .01, g2 = j => .5 * ((c[j] - a[j]) + 2 * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t + 3 * (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t), l = Math.hypot(g2(0), g2(1)) || 1, nx = -g2(1) / l, ny = g2(0) / l;
        const wd = w * Math.pow(Math.max(e, 1 - T0), .4);
        for (let i = 0; i <= N; i++) {
          const u = i / N * 2 - 1, h = hash(seed, i, 1), brk = hash(seed, i, (T0 * 7) | 0), sheen = Math.exp(-(((T0 - .3) / .2) ** 2)) * .35;
          const c2 = Math.abs(u) > .86 ? BLACK : h < lit * .6 + sheen * lit && brk < .86 ? BONE : h < .82 ? VIOLET : h < .93 ? PLUM : BLACK;
          s.px(g(0) + nx * u * wd / 2, g(1) + ny * u * wd / 2, C(T0 > .9 && c2 === VIOLET && lit > .4 ? BONE : c2));
        }
      }
    }
  }

  function build(breath, blink, twitch, mouth) {
    const s = new Surface(W, H), { TN, IN } = sculpt(), sh = [0, 1, 2, 1][breath], hd = breath === 2 ? 1 : 0, O = (x, y) => [CX + x, EY + y + hd];
    const poly = (p, c) => s.poly(p.map(q => O(...q)), c), px = (x, y, c) => s.px(CX + x, EY + y + hd, C(c)), K = (p, col, w = 1) => s.curve(p.map(q => O(...q)), C(col), w);
    const sw = [0, .4, .8, .4][breath], HR = (p, w, seed, lit) => pale(s, p.map(([x, y]) => O(x + (y > 30 ? sw : 0), y)), w, seed, lit);
    poly([[-52, -40], [-58, 0], [-58, 50], [-40, 60], [-30, -40]], C(BLACK)); poly([[50, -44], [58, -6], [60, 44], [46, 56], [34, -40]], C(BLACK));
    for (const [x, y, w, q] of [[-54, 92, 8, 1], [-60, 66, 7, 2], [-64, 82, 5, 3]]) HR([[-44, -50], [x + 1, -20], [x, 20], [x, 48], [x + (q % 2 ? 4 : -2), y]], w, q, .15);
    for (const [x, y, w, q] of [[50, 70, 7, 6], [56, 94, 7, 7], [62, 60, 6, 8]]) HR([[46, -46], [x + 5, -20], [x + 6, 16], [x + 1, 44], [x + (q % 2 ? 5 : -2), y]], w, q, .6);
    /* neck: long, corded */
    const skinN = (x, y) => { const X = x - CX, Y = y - EY; return skin(flat(clamp(.62 + X / 46 - .85 * smooth(112, 88, Y)), .8)); };
    s.poly([[CX - 27, EY + 60], [CX + 28, EY + 60], [CX + 27, EY + 112], [CX + 44, 270], [CX - 44, 270], [CX - 26, EY + 112]], skinN);
    for (const m of [-1, 1]) s.curve([[CX + m * 23, EY + 86], [CX + m * 14, EY + 108], [CX + m * 5, EY + 128]], C(BLACK), 2);
    s.curve([[CX + 1, EY + 100], [CX + 5, EY + 106], [CX + 2, EY + 112]], C(VIOLET), 2);
    /* work shirt, buttoned wrong */
    const sy = 212 + sh, cloth = (x, y) => { const X = x - CX, m = vnoise(x * .05, (y - sh) * .035, 12); return T(clamp(.55 + X / 170 - .5 * smooth(.56, .7, m) - (y - sy) / 200), V); };
    for (const m of [-1, 1]) {
      const e = [[CX + m * 30, sy], [CX + m * 58, sy + 11], [CX + m * 96, sy + 20], [CX + m * 122, sy + 34], [CX + m * 132, 270]];
      s.poly(e.concat([[CX, 270], [CX + m * 2, sy + 30]]), cloth); s.curve(e, C(BLACK), 2); s.curve([[CX + m * 82, sy + 28], [CX + m * 78, sy + 44], [CX + m * 82, 270]], C(BLACK), 2);
      const dy = m > 0 ? 3 : 0, col = [[CX + m * 26, sy - 12], [CX + m * 39, sy + 1 + dy], [CX + m * 45, sy + 25 + dy], [CX + m * 20, sy + 37 + dy], [CX + m * 2, sy + 22], [CX + m * 14, sy + 8]];
      const gr = (x, y) => Math.hypot((x - CX - m * 30) / 14, (y - sy - 7) / 13) + (vnoise(x * .2, (y - sh) * .2, 30 + m) - .5) * .9;
      s.poly(col, (x, y) => { const g = gr(x, y); return g < .8 ? T(.3 + .25 * vnoise(x * .3, y * .3, 4), m > 0 ? S : V) : g < .96 ? C(PLUM) : T(clamp(1.05 - (m < 0 ? .4 : 0) - (y - sy) / 90), S); });
      s.path(col.concat([col[0]]), C(BLACK), 1);
      if (m > 0) for (const [x, y] of [[33, 8], [28, 14], [24, 5]]) { s.px(CX + x, sy + y, C(DRIED)); s.px(CX + x + 1, sy + y, C(DRIED)); }
    }
    s.line(CX, sy + 28, CX + 2, 270, C(BLACK)); s.ellipse(CX + 8, sy + 43, 2, 2, C(BONE)); s.px(CX + 8, sy + 43, C(BLACK));
    /* one ear out in the open */
    for (const m of [1]) {
      const X = m * 53, lit = m > 0; poly([[X - m * 5, -8], [X + m * 4, -13], [X + m * 10, -8], [X + m * 9, 6], [X + m * 5, 17], [X - m * 2, 23], [X - m * 6, 18]], (x, y) => skin(lit ? .97 : .3));
      K([[X - m * 4, -9], [X + m * 4, -14], [X + m * 11, -8], [X + m * 10, 6], [X + m * 5, 18], [X - m * 2, 24]], BLACK); K([[X, -7], [X + m * 5, -8], [X + m * 6, 0], [X + m * 2, 9]], lit ? VIOLET : BLACK, 2); K([[X - m * 2, 3], [X + m, 8], [X - m * 2, 12]], BLACK, 2);
    }
    /* face */
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; if (!IN[k]) continue; const x = i - CX, y = j - EY; let t = TN[k], r = 0;
      for (const [a, b, rx, ry, q] of [[-25, 10, 18, 11, .75], [25, 10, 18, 12, .8], [33, 48, 8, 22, .42], [-33, 46, 10, 24, .4]]) { const e = ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2; if (e < 1) t -= q * (1 - e); }
      const bl = vnoise(x * .085 + 9, y * .1, 27); if (bl > .74 && y > 8) { r = 1; t -= .12; }
      t -= .2 * (vnoise(x * .13, y * .13, 9) > .72 ? 1 : 0); if (y > 86) t -= .3;
      s.px(i, j + hd, r ? raw(clamp(t)) : skin(flat(clamp(t), .82)));
    }
    for (let y = -30; y < 91; y++) { px(-Math.round(spl(LEFT, y)), y, BLACK); px(Math.round(spl(RIGHT, y)), y, BLACK); }
    /* a long bent nose */
    K([[7, -8], [8, 2], [12, 10], [9, 22]], VIOLET); K([[-6, -6], [-3, 6], [0, 12], [-6, 26], [-12, 33], [-12, 38], [-8, 40]], BLACK); K([[12, 33], [14, 38], [9, 41]], BLACK);
    for (const m of [-1, 1]) for (let x = 3; x < 9; x++) { px(m * x + 1, 41 - (x > 6 ? 1 : 0), BLACK); if (x > 3) px(m * x + 1, 40 - (x > 6 ? 1 : 0), BLACK); }
    px(9, 43, DRIED); px(9, 44, RED); px(9, 45, DRIED); px(-2, 9, RED); px(-1, 10, DRIED);
    /* folds: cut deep, both sides */
    K([[16, 37], [23, 48], [24, 62]], VIOLET); K([[-15, 38], [-21, 47], [-22, 56]], BLACK);
    K([[4, -15], [5, -9]], VIOLET);
    /* brows: flat and a bit sparse */
    for (const m of [-1, 1]) for (let i = 0; i < 31; i++) {
      const t = i / 30, y = -11 - t * 1.5 + (t > .8 ? (t - .8) * 12 : 0) + (m < 0 && twitch ? -3 : 0), th = t < .12 || t > .82 ? 1 : 3;
      for (let k = 0; k < th; k++) if (hash(i, k, 40 + m) > .14) px(m * (11 + i), Math.round(y) + k, hash(i, k, 60 + m) > .8 ? VIOLET : BLACK);
    }
    const at = { px: (x, y, p) => s.px(CX + x, EY + y + hd, p) };
    eye(at, -26, 2, -1, blink ? 0 : twitch ? .14 : .27, twitch ? -2 : 1, twitch); eye(at, 26, 2, 1, blink ? 0 : .34, 1, 0);
    for (const m of [-1, 1]) if (!blink) K([[m * 12, -4], [m * 24, -7], [m * 40, m < 0 && twitch ? 2 : -1]], BLACK, 2);      // the lids have come down
    /* mouth: wide, thin, pressed shut, split */
    const gap = mouth ? 2 : 0;
    for (let x = -19; x <= 19; x++) {
      const t = (x + 19) / 38, b = Math.sin(Math.PI * t), y = Math.round(60 + (1 - b) * 3 + t * 1.5 - (t < .3 && twitch ? (.3 - t) * 11 : 0)), g = Math.round(gap * b);
      for (let q = 1; q <= Math.round(3.4 * Math.pow(b, .8) - 1.1 * Math.exp(-(((t - .5) / .06) ** 2))); q++) px(x, y - q, x > -8 ? VIOLET : PLUM);
      for (let q = 0; q <= g; q++) px(x, y + q, BLACK);
      for (let q = 1; q <= Math.round(4.6 * Math.pow(b, .8)); q++) px(x, y + g + q, q === 2 && x > 1 && x < 12 && x % 5 ? BONE : x > -6 && q < 4 ? VIOLET : PLUM); if (b > .5) px(x, y + g + 6, BLACK);
    }
    for (const [x, l, c] of [[9, 4, RED], [-5, 3, DRIED], [15, 3, DRIED]]) for (let q = 0; q < l; q++) px(x, 60 + gap + q, c);
    s.sprite(['.rrr.', 'rkRkr', 'rRkkr', '.rr..'], CX - 18, EY + 62 + hd, { r: C(DRIED), k: C(BLACK), R: C(RED) });
    for (const [x, y] of [[39, 28], [34, 35], [42, 40], [-38, 32], [12, 80], [-14, 76], [31, -26], [28, -22]]) { px(x, y, RED); px(x + 1, y, DRIED); px(x, y + 1, DRIED); if (hash(x, y) > .5) px(x - 1, y, BLACK); }
    /* hair: pale, unwashed. It falls from an off-centre parting and somebody has hooked one side out of the way */
    poly([[-54, 4], [-58, -36], [-50, -66], [-30, -86], [2, -95], [32, -86], [50, -66], [57, -38], [54, -8], [49, -22], [44, -44], [30, -60], [17, -70], [2, -52], [-18, -40], [-36, -28], [-46, -8]], C(BLACK));
    for (let k = 0; k < 9; k++) {                          // over the lit side, back behind the ear
      const f = k / 8, h = hash(k, 4, 7); HR([[17 + f * 2, -72 - f * 19], [lerp(30, 38, f), lerp(-64, -84, f)], [lerp(43, 54, f), lerp(-46, -60, f)], [lerp(50, 60, f), lerp(-26, -34, f)], [lerp(53, 63, f), -6 + h * 5]], 6, k + 70, .8);
    }
    for (let k = 0; k < 11; k++) {                         // the heavy side: down across the temple and past the jaw
      const f = k / 10, h = hash(k, 5, 7), x = lerp(-29, -61, f);
      HR([[16 - f * 2, -72 - f * 20], [lerp(-4, -28, f), lerp(-60, -84, f)], [lerp(-24, -54, f), lerp(-36, -56, f)], [x, -4], [x - 2, 32], [x + (h - .5) * 12, [22, 58, 40, 84, 62, 104, 72, 50, 92, 60, 78][k]]], [5, 6, 5, 8, 6, 7, 6, 5, 7, 5, 5][k], k + 90, .2 + .25 * (1 - f));
    }
    HR([[12, -74], [-2, -58], [-10, -34], [-9, -10], [-13, 6]], 3, 120, .5); HR([[20, -72], [31, -54], [33, -36], [30, -24]], 2.4, 121, .7);
    for (let k = 0; k < 7; k++) { const m = k & 1 ? 1 : -1, h = hash(k, 3, 3), y = -70 + h * 70, w = 56 * Math.sqrt(Math.max(.1, 1 - (Math.min(0, y + 40) / 58) ** 2)); K([[m * w, y - 5], [m * (w + 5), y + 3], [m * (w + 6 + h * 5), y + 13]], VIOLET); }
    return s;
  }

  const cache = new Map();
  BW.narrator = {
    /* {breath 0..3, blink, twitch 0|1, mouth 0|1} -> {w, h, data}; 255 = nothing there */
    frame({ breath = 0, blink = false, twitch = 0, mouth = 0 } = {}) {
      const k = [breath & 3, blink ? 1 : 0, twitch ? 1 : 0, mouth ? 1 : 0].join(''); if (!cache.has(k)) cache.set(k, { w: W, h: H, data: build(breath & 3, !!blink, twitch ? 1 : 0, mouth ? 1 : 0).resolve() }); return cache.get(k);
    }
  };
})();
