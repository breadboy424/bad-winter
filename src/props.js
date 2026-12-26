/* BAD WINTER :: props.js
   112x112 item-card close-ups. Light is painted in; there is no light pass. */
(function () {
  const BW = globalThis.BW;
  const { T, C, hash, vnoise, fbm, clamp, smooth, lerp, rng } = BW;
  const { P, R, B, K, V, X, M, S, F, L, D } = BW.R;
  const N = 112, BLK = C(0), BONE = C(1), PLUM = C(2), VIO = C(3), DRY = C(4), RED = C(5);

  /* ---------------------------------------------------------------- helpers */
  /* posterised tone: flat zones on the ramp's own stops, dither only in a narrow band between them */
  const STOPS = BW.RAMPS.map(r => r ? r.length - 1 : 1);
  function Q(t, r = P, soft = .42) {
    const n = STOPS[r], v = clamp(t) * n, i = Math.floor(v), f = clamp((v - i - .5) / soft + .5);
    return T((i + f) / n, r);
  }
  const layer = (w = N, h = N) => new BW.Surface(w, h);

  /* composite layer o on s with integer shears (no resampling mush), a dark outline and a cast shadow */
  function put(s, o, x = 0, y = 0, opt = {}) {
    const { kx = 0, ky = 0, sh = null, dim = .25, line = true } = opt, cx = o.w / 2, cy = o.h / 2, W = s.w, H = s.h;
    const at = new Int32Array(W * H).fill(-1);
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
      const k = j * o.w + i; if (!o.ramp[k]) continue;
      const X_ = x + i + Math.round((j - cy) * kx), Y_ = y + j + Math.round((X_ - x - cx) * ky);
      if (X_ >= 0 && Y_ >= 0 && X_ < W && Y_ < H) at[Y_ * W + X_] = k;
    }
    if (sh) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const a = i - sh[0], b = j - sh[1];
      if (a >= 0 && b >= 0 && a < W && b < H && at[b * W + a] >= 0) { const q = j * W + i; if (s.hard[q] !== 255) { s.hard[q] = 255; s.tone[q] = 0; } else s.tone[q] *= dim; }
    }
    if (line) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at[j * W + i] >= 0)
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < W && v < H && at[v * W + u] < 0) s.px(u, v, BLK); }
    for (let q = 0; q < W * H; q++) if (at[q] >= 0) { s.tone[q] = o.tone[at[q]]; s.ramp[q] = o.ramp[at[q]]; s.hard[q] = o.hard[at[q]]; }
  }

  const G5 = {
    A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F', F: '1F10101E101010', G: '0E11101711110F', H: '1111111F111111',
    I: '0E04040404040E', K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11111915131111', O: '0E11111111110E', P: '1E11111E101010', R: '1E11111E141211', S: '0F10100E01011E',
    T: '1F040404040404', U: '1111111111110E', V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111', Y: '11110A04040404', '?': '0E110102040004', '1': '040C040404040E', '2': '0E11010204081F',
  };
  const G3 = {
    A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655',
    S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '71747', 3: '71317', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717',
    '.': '00002', ',': '00024', '-': '00700', ':': '02020', "'": '22000', '/': '11244', '#': '57575', '$': '36236',
  };
  /* 3x5 face */
  function tiny(s, str, x, y, p) {
    for (const ch of String(str)) { const g = G3[ch]; if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (+g[j] >> (2 - i) & 1) s.px(x + i, y + j, p); x += 4; }
    return x;
  }
  /* 5x7 face. w: stroke thickening, rows: map of output rows -> glyph rows (stretches the letters), sc: integer scale */
  const TALL = [0, 1, 1, 2, 3, 4, 5, 5, 6];
  function big(s, str, x, y, p, { w = 1, rows = [0, 1, 2, 3, 4, 5, 6], gap = 1, sc = 1, sp = 0 } = {}) {
    for (const ch of str) {
      const g = G5[ch];
      if (g) rows.forEach((r, j) => { const b = parseInt(g.substr(r * 2, 2), 16); for (let i = 0; i < 5; i++) if (b >> (4 - i) & 1) s.rect(x + i * sc, y + j * sc, sc + w - 1, sc, p); });
      x += ch === ' ' ? sp || 3 * sc + gap : 5 * sc + w - 1 + gap;
    }
    return x;
  }

  const bg = s => s.rect(0, 0, N, N, T(0, P));
  /* a dark tabletop with one pool of light on it */
  function table(s, y0, lx, ly, o = {}) {
    const { rx = 62, ry = 34, amt = .5, seed = 1, grain = true, r = P } = o;
    s.rect(0, y0, N, N - y0, (x, y) => {
      const dd = Math.hypot((x - lx) / rx, (y - ly) / ry), z = (y - y0) / (N - y0);
      let t = amt * (1.25 - dd * 1.05);
      if (grain) { const g = vnoise(x * .045 + 9, (y + vnoise(x * .04, y * .2, seed) * 4) * (.75 - z * .3), seed); if (g > .7) t -= .16; }
      return Q(t, r, .5);
    });
    s.rect(0, y0, N, 1, x => Math.abs(x - lx) < rx * .8 ? (hash(x, 3, seed) > .15 ? VIO : null) : null);
  }
  const contact = (s, x, y, rx, ry) => { s.glow(x, y, rx, ry, -1.1); };

  /* clustered damp specks: a cloud of black dots, thick in the middle */
  function mould(s, cx, cy, r, n, seed, p = BLK) {
    const g = rng(seed);
    for (let i = 0; i < n; i++) {
      const a = g() * 6.283, d = Math.pow(g(), 1.4) * r, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .8, z = g();
      s.px(x, y, p); if (z > .5) s.px(x + 1, y, p); if (z > .75) { s.px(x, y + 1, p); s.px(x + 1, y + 1, p); } if (z > .92) { s.px(x - 1, y, p); s.px(x, y - 1, p); }
    }
  }
  /* grey fur: clump with a lit crown and hairs standing out of it */
  function fuzz(s, cx, cy, rx, ry, seed, len = 3) {
    s.blot(cx, cy, rx, ry, (x, y) => {
      const v = (y - cy) / ry, u = (x - cx) / rx, h = hash(x, y, seed);
      return Q(.62 - v * .34 - u * .2 + (h - .5) * .42, B, .7);
    }, seed, .3);
    const g = rng(seed * 31 + 7), n = Math.round((rx + ry) * 2.2);
    for (let i = 0; i < n; i++) {
      const a = g() * 6.283, x = cx + Math.cos(a) * rx * .95, y = cy + Math.sin(a) * ry * .95, l = 1 + g() * len, b = a + (g() - .5) * .9;
      s.line(x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, Math.sin(a) < .2 ? (g() > .4 ? BONE : VIO) : VIO);
    }
  }
  /* one long hair */
  const hair = (s, pts, p = BLK) => s.curve(pts, p, 1);

  /* a tongue of wallpaper that has let go: hole behind, pale back curling over, shadow under it */
  function peel(s, x, y, w, h, roll, seed, under) {
    const edge = (yy, side) => (vnoise(yy * .22, side * 9, seed) - .5) * 5;
    for (let j = 0; j < h; j++) { const a = x + edge(j, 1), b = x + w + edge(j, 2); for (let i = Math.round(a); i < b; i++) s.px(i, y + j, under(i, y + j)); s.px(Math.round(a) - 1, y + j, BONE); }
    for (let i = 0; i < w; i++) { s.px(x + i, y + Math.round((vnoise(i * .4, 3, seed) - .5) * 4) - 1, BONE); }
    /* the sheet folded forward on itself: pale back, hanging, rolling up at the end */
    const ry = y + h, fh = Math.round(roll * 1.5), sl = .32;
    for (let j = 0; j < fh + roll; j++) for (let i = 0; i < w + 5; i++) s.tones(x + i + Math.round(j * sl) + 2, ry + j, 1, 1, (a, b, t) => t * .2);
    const lo = j => x - 2 + Math.round(j * sl) + Math.round((vnoise(j * .35, 5, seed) - .5) * 3), hi = j => x + w + 2 + Math.round((vnoise(j * .35, 7, seed) - .5) * 3 + j * sl * .3);
    for (let j = -2; j < fh; j++) {
      const a = lo(j), b = hi(j);
      for (let i = a; i <= b; i++) { const k = (j + 2) / fh, c = vnoise(i * .22 + j * .05, j * .07, seed + 3), d_ = Math.round(Math.sin((i - a) / (b - a) * 3.14) * 2); s.px(i, ry + j + d_, i === a || i === b ? BLK : Q((k < .12 ? 1 : k < .3 ? .84 : .66 - k * .22) + (c > .66 ? -.3 : c < .3 ? .16 : 0), S, .4)); }
    }
    const a = lo(fh) - 1, b = hi(fh) + 2, rr = Math.max(4, Math.round(roll * .55));
    for (let i = a; i <= b; i++) { const d_ = Math.round(Math.sin((i - a) / (b - a) * 3.14) * 2); for (let j = 0; j <= rr; j++) s.px(i, ry + fh + j - 1 + d_, j === 0 || j === rr ? BLK : Q(j < 2 ? .8 : j < rr * .55 ? 1 : .4, S, .3)); }
    s.ellipse(b, ry + fh + rr / 2 - 1, 2, rr / 2, BLK); s.px(b, ry + fh + (rr >> 1) - 1, BONE);
  }

  /* wet rot: plum into dried red, veined */
  const flesh = (seed, amt = .5) => (x, y) => {
    const n = fbm(x * .07, y * .07, seed, 3), v = Math.abs(vnoise(x * .11, y * .06, seed + 5) - .5);
    return v < .03 ? T(0, V) : n > .62 ? Q(amt * (.5 + n * .7), M, .5) : Q(amt * (.35 + n * 1.3), V, .5);
  };

  function wallpaper(s, lx, ly, rad, amt, seed = 1, y1 = N) {
    s.rect(0, 0, N, y1, (x, y) => {
      const k = x % 16, dd = Math.hypot((x - lx) / rad, (y - ly) / rad), lum = amt * (1.2 - dd * .8);
      let t = k < 8 ? .72 : .4; if (k === 0 || k === 7) t = .16; if (k === 3 || k === 4) t = .95;
      if (k > 8) { const m = (y + (x >> 4 & 1) * 9) % 18, u = Math.abs(k - 11.5); if (m < 7 && u + Math.abs(m - 3) < 3.2) t = .72; }
      return Q(t * lum, P, .5);
    });
  }

  /* darkening corners + the card's own thin frame */
  function finish(s, d) {
    const k = [.35, .45, .55, .7][d];
    s.tones(0, 0, N, N, (x, y, t) => t * (1 - k * smooth(.72, 1.25, Math.hypot((x - 55.5) / 56, (y - 55.5) / 56))));
    s.frame(0, 0, N, N, BLK); s.frame(1, 1, N - 2, N - 2, VIO); s.frame(2, 2, N - 4, N - 4, BLK);
    for (const [x, y] of [[1, 1], [N - 2, 1], [1, N - 2], [N - 2, N - 2]]) s.px(x, y, BONE);
  }

  /* -------------------------------------------------------------------- MUG */
  BW.props.mug = (s, d) => {
    bg(s); table(s, 70, 44, 92, { seed: 4, amt: [.62, .56, .5, .42][d] });
    /* old rings on the table */
    const ring = (cx, cy, r, gap, seed) => { for (let a = 0; a < 6.283; a += .02) if (vnoise(a * 2, 1, seed) > gap) { s.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .32, d > 1 ? DRY : BLK); if (vnoise(a * 3, 4, seed) > .5) s.px(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * r * .32 + 1, BLK); } };
    ring(24, 99, 17, .3, 2); if (d > 0) ring(88, 98, 15, .35, 7); if (d > 1) ring(50, 104, 19, .2, 9);
    const cx = 47, yt = 27, yb = 88, rx = 31, ry = 9;
    contact(s, 74, 94, 46, 9); contact(s, 50, 93, 36, 8);
    const o = layer();
    /* handle */
    const hx = 78, hy = 56;
    for (let y = 30; y < 86; y++) for (let x = 70; x < 104; x++) {
      const e1 = Math.hypot((x - hx) / 21, (y - hy) / 23), e2 = Math.hypot((x - hx) / 11.5, (y - hy) / 13.5);
      if (e1 <= 1 && e2 >= 1) { const m = (e1 + e2) / 2 - 1.18, a = Math.atan2(y - hy, x - hx); o.px(x, y, Q(.62 - Math.sin(a) * .42 - m * 1.6, P)); }
    }
    /* body */
    for (let y = yt; y < yb + 9; y++) for (let x = cx - rx; x <= cx + rx; x++) {
      const nar = y > yb - 12 ? smooth(yb - 12, yb + 6, y) * 4 : 0, u = (x - cx) / (rx - nar + .4); if (Math.abs(u) > 1) continue;
      const c = Math.sqrt(1 - u * u); if (y > yb + c * 7 || y < yt + c * 2) continue;
      let t = u < -.86 ? .62 : u < .02 ? 1 : 1 - smooth(.0, .72, u) * .86; if (u > .88) t += .2;
      t -= smooth(yb - 6, yb + 8, y) * .35;
      const band = y - c * 8; // follows curvature
      if ((band > 41 && band < 43) || (band > 74 && band < 77)) t -= .42;
      o.px(x, y, Q(t, P, .5));
    }
    /* faded seventies daisy, wrapped round the side */
    const fl = (fx, fy, r) => { for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3; o.ellipse(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * .48, r * .48, (x, y) => hash(x, y, 3) > .12 + d * .13 ? VIO : null); } o.ellipse(fx, fy, r * .42, r * .42, DRY); };
    fl(36, 66, 8); fl(60, 62, 5.5); fl(56, 78, 4);
    /* drips of old coffee from the lip */
    for (const [x, l, i] of [[27, 17, 0], [41, 30, 0], [52, 12, 1], [33, 26, 2], [63, 36, 2], [47, 48, 3]]) if (d >= i) { const c = Math.sqrt(1 - ((x - cx) / rx) ** 2) * ry; o.line(x, yt + c, x, yt + c + l + d * 2, d > 1 ? DRY : VIO); o.px(x, yt + c + l + d * 2, BLK); }
    /* crack */
    if (d > 1) o.path([[68, 37], [65, 45], [67, 52], [62, 60], [64, 68], [60, 74]], BLK);
    if (d > 2) o.path([[65, 45], [58, 49], [55, 56]], BLK);
    /* rim, inside, liquid */
    o.ellipse(cx, yt, rx + .4, ry, (x, y) => Q(x < cx + 12 ? 1 : .72, P));
    o.ellipse(cx, yt, rx - 2.4, ry - 1.8, (x, y) => Q(.16 + smooth(cx - 10, cx + 30, x) * .5, P));
    o.ellipse(cx, yt + 2.4, rx - 5, ry - 3.6, d > 2 ? T(0) : (x, y) => T(0, P));
    if (d < 2) { o.curve([[26, 30], [36, 33], [48, 34]], VIO); o.line(57, 32, 63, 31, BONE); }
    /* chip in the lip: raw clay */
    o.poly([[56, 33], [70, 30], [67, 36], [63, 41], [59, 38]], BLK); o.poly([[59, 35], [68, 32], [65, 36], [63, 39]], DRY); o.line(59, 37, 63, 40, BONE);
    put(s, o, 0, 0, { sh: null });
    /* fur */
    const f = [[21, 30, 5, 3, 0], [27, 33, 4, 2.6, 0], [18, 25, 3, 3.4, 1], [35, 35, 5, 3.2, 1], [30, 21, 6, 3, 1], [24, 37, 5, 5, 2], [43, 36, 6, 4, 2], [44, 19, 7, 3, 2], [40, 28, 11, 4, 2], [74, 27, 4, 4, 2], [30, 45, 6, 9, 3], [47, 42, 7, 6, 3], [54, 26, 15, 5, 3], [71, 33, 5, 6, 3], [62, 19, 8, 3, 3], [19, 41, 4, 9, 3], [84, 38, 5, 4, 3], [48, 52, 4, 6, 3]];
    f.forEach((q, i) => { if (d >= q[4]) fuzz(s, q[0], q[1], q[2] + (d - q[4]) * .7, q[3] + (d - q[4]) * .5, i + 11, 2 + d * .9); });
    if (d > 1) mould(s, 88, 100, 14, 30 * d, 5);
    finish(s, d);
  };

  /* ------------------------------------------------------------------ STAIN */
  BW.props.stain = (s, d) => {
    wallpaper(s, 40, 26, 78, [1, .88, .74, .58][d]);
    const cx = 55, cy = 41, rx = [21, 30, 40, 54][d], ry = [17, 25, 33, 42][d], str = x => x % 16 < 8 ? .12 : 0;
    /* one field, read off in tide marks: damp halo, brown edge, plum, black-violet heart */
    const q = (x, y) => Math.min(Math.hypot((x - cx + rx * .3) / rx, (y - cy + ry * .22) / ry * (y > cy ? .84 : 1.08)) * 1.16, Math.hypot((x - cx - rx * .42) / rx, (y - cy - ry * .3) / ry * .8) * 1.3) + (fbm(x * .055, y * .05, 23) - .5) * .95 + (vnoise(x * .3, y * .3, 5) - .5) * .07;
    s.rect(0, 0, N, N, (x, y) => {
      const k = q(x, y); if (k > 1.22) return null;
      if (k > 1.18) return vnoise(x * .2, y * .2, 7) > .4 ? BLK : null;
      if (k > 1) return Q(.2 + str(x) * 1.6, P, .5);
      if (k > .955) return vnoise(x * .16, y * .16, 3) > .5 ? DRY : BLK;
      const n = fbm(x * .1, y * .1, 8);
      const g = .2 + smooth(.1, .85, k) * .5 + (n - .5) * .55 + str(x) * .9;
      return n > .62 && k > .5 ? Q(Math.min(.667, g + .1), M, .55) : Q(g, V, .6);
    });
    /* wet shine */
    for (const [a, b, l] of [[-14, 5, 5], [-16, 8, 1], [10, 13, 3]]) s.line(cx + a, cy + b, cx + a + l, cy + b - 1, BONE);
    /* runs */
    for (const [x, l, i] of [[50, 17, 0], [61, 10, 0], [43, 21, 1], [71, 16, 1], [82, 19, 2], [30, 20, 2], [56, 25, 1], [93, 22, 3], [20, 24, 3]]) if (d >= i) { let y0 = cy; while (y0 < 78 && q(x, y0) < .96) y0++; const e = Math.min(80, y0 + l); s.curve([[x, y0], [x + 1, y0 + l * .5], [x, e]], (a, b) => b > e - 2 ? BLK : hash(a, b, 2) > .3 ? DRY : BLK, 1); s.px(x + 1, e - 1, BONE); }
    /* seam of the paper */
    s.line(96, 0, 96, N, BLK); s.line(95, 0, 95, [80, 14, 0, 0][d], VIO);
    if (d === 1) { s.poly([[96, 12], [96, 54], [90, 40], [86, 28], [90, 18]], (x, y) => x > 94 ? BLK : Q(x < 89 ? .5 : x > 92 ? .9 : .7, B, .3)); s.path([[90, 18], [86, 28], [90, 40], [96, 54]], BLK); }
    if (d === 2) peel(s, 64, 8, 30, 26, 11, 3, flesh(3, .6));
    if (d === 3) { peel(s, 11, 6, 30, 40, 11, 6, flesh(9, .56)); peel(s, 50, 8, 46, 34, 14, 3, flesh(3, .6)); }
    mould(s, cx, cy, rx, [10, 40, 90, 150][d], 9); if (d > 1) mould(s, 92, 68, 20, 70, 19); if (d > 2) mould(s, 20, 72, 24, 90, 29);
    /* toaster, shoved up against it */
    const ty = 80; s.tones(0, ty - 12, N, 14, (x, y, t) => t * (1 - .8 * smooth(ty - 12, ty, y)));
    const o = layer();
    for (let y = ty; y < N; y++) for (let x = 8; x <= 100; x++) {
      const rr = 13, a = x < 8 + rr ? 8 + rr - x : x > 100 - rr ? x - 100 + rr : 0, b = Math.max(0, ty + rr - y); if (Math.hypot(a, b) > rr) continue;
      const w = y - ty - Math.pow((x - 54) / 46, 2) * 3; let t = w < 14 ? .95 - Math.max(0, x - 50) * .012 : w < 15 ? 0 : w < 20 ? 1 : w < 25 ? .667 : .334; if (x > 92) t = .334; if (x < 14 && w > 15) t = .667;
      o.px(x, y, Q(t, P, .4));
    }
    for (const [y, a, b] of [[83, 21, 87], [89, 17, 91]]) { o.rect(a, y, b - a, 4, BLK); o.line(a + 1, y + 4, b - 1, y + 4, BONE); for (let x = a + 5; x < b - 2; x += 7) o.line(x, y + 1, x, y + 3, VIO); }
    if (d > 0) for (let i = 0; i < 16 * d; i++) o.px(16 + hash(i, 1, 4) * 80, ty + 14 + hash(i, 2, 4) * 16, i % 3 ? BLK : DRY);
    o.rect(101, 96, 8, 6, VIO); o.line(101, 96, 108, 96, BONE); o.rect(101, 101, 8, 1, BLK);
    put(s, o); s.curve([[9, 97], [11, 87], [20, 81]], BONE);
    finish(s, d);
  };

  /* --------------------------------------------------------------- CALENDAR */
  BW.props.calendar = (s, d) => {
    wallpaper(s, 30, 20, 80, [.62, .5, .4, .3][d], 1);
    const w = 95, h = 101, o = layer(w, h), pt = [1, .98, .94, .88][d];
    o.rect(0, 0, w, h, (x, y) => Q(pt - smooth(60, 160, x + y) * [.06, .16, .26, .4][d], B, .5));
    /* picture: a lake that is not here */
    o.rect(3, 3, w - 6, 22, (x, y) => Q(y < 12 ? .95 - (x > 52 ? .25 : 0) : .66, P));
    o.poly([[3, 17], [18, 8], [30, 15], [46, 5], [62, 15], [76, 9], [92, 16], [92, 19], [3, 19]], T(.334, P)); o.poly([[46, 5], [40, 9], [47, 9], [52, 9]], BONE); o.poly([[18, 8], [14, 11], [21, 11]], BONE);
    for (let i = 0; i < 14; i++) { const x = 5 + i * 6.4; o.poly([[x, 12 + i % 3], [x - 3, 20], [x + 3, 20]], BLK); }
    o.rect(3, 19, w - 6, 6, (x, y) => (y & 1) && vnoise(x * .3, y, 4) > .5 ? BONE : T(.667, P)); o.frame(3, 3, w - 6, 23, BLK);
    /* binding */
    o.rect(0, 27, w, 3, BLK); for (let x = 3; x < w - 2; x += 5) { o.rect(x, 26, 2, 5, BONE); o.px(x + 1, 30, VIO); }
    /* month */
    const nm = 'NOVEMBER'; big(o, nm, 13, 34, BLK, { w: 2, rows: TALL, gap: 2.0 + 1 });
    'SMTWTFS'.split('').forEach((c, i) => tiny(o, c, 8 + i * 13, 47, i ? VIO : DRY));
    const gx = 2, gy = 53, cw = 13, ch = 9;
    for (let i = 0; i <= 5; i++) o.line(gx, gy + i * ch, gx + 91, gy + i * ch, VIO); for (let i = 0; i <= 7; i++) o.line(gx + i * cw, gy, gx + i * cw, gy + 45, VIO);
    for (let n = 1; n <= 30; n++) {
      const k = n + 2, x = gx + (k % 7) * cw, y = gy + (k / 7 | 0) * ch;
      tiny(o, n, x + (n > 9 ? 4 : 6), y + 3, k % 7 ? BLK : DRY);
    }
    /* crossed off, until nobody did */
    for (let n = 1; n <= 11; n++) { const k = n + 2, x = gx + (k % 7) * cw, y = gy + (k / 7 | 0) * ch; o.line(x + 2, y + 7, x + 11, y + 2, PLUM); }
    /* water */
    if (d > 0) o.stain(0, 28, w, h, V, (x, y) => fbm(x * .06, y * .06, 5) + (x + y - 110) * .004 > [9, .74, .62, .56][d] && y > 44);
    if (d > 0) { const e = [9, .74, .62, .56][d]; for (let y = 44; y < h; y++) for (let x = 0; x < w; x++) { const f = fbm(x * .06, y * .06, 5) + (x + y - 110) * .004; if (Math.abs(f - e) < .006) o.px(x, y, d > 1 ? DRY : VIO); } }
    /* the day */
    { const k = 21 + 2, x = gx + (k % 7) * cw + 7, y = gy + (k / 7 | 0) * ch + 5; for (let a = -.4; a < 7; a += .04) { const r = 1 + (a > 5.6 ? .12 : 0); o.px(x + Math.cos(a) * 9 * r, y + Math.sin(a) * 6.5 * r, RED); o.px(x + Math.cos(a) * 9 * r + 1, y + Math.sin(a) * 6.5 * r, RED); } }
    if (d > 1) mould(o, 78, 90, 26, 70 * d, 3); if (d > 2) { mould(o, 12, 60, 16, 90, 8); mould(o, 60, 14, 22, 60, 6); }
    if (d > 2) for (const x of [24, 57, 70]) o.curve([[x, 38], [x + 1, 60], [x - 1, 84 + x % 9]], DRY);
    /* torn / curled corners */
    const cut = [0, 7, 17, 27][d];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (w - x) + (h - y) - 1; if (q < cut) o.erase(x, y); else if (q < cut * 1.7 && cut) o.px(x, y, q < cut * 1.7 - 1.5 ? Q(1 - (q - cut) / cut * .7, B) : BLK); }
    if (d > 2) for (let x = 0; x < 34; x++) { const e = 34 - x * 1 + (vnoise(x * .4, 1, 3) - .5) * 7; for (let y = 0; y < e * .55; y++) o.erase(x, y); if (e > 0) o.px(x, Math.round(e * .55), BONE); }
    if (d < 3) { put(s, o, 8, 6, { sh: [4, 4], ky: [0, 0, .035][d] }); s.ellipse(56, 6, 2, 2, BONE); s.px(57, 7, VIO); }
    else { put(s, o, 6, 8, { sh: [6, 5], ky: .07, kx: -.05 }); s.ellipse(60, 7, 2, 2, DRY); s.px(59, 6, BONE); }
    finish(s, d);
  };

  /* ------------------------------------------------------------------ PHOTO */
  BW.props.photo = (s, d) => {
    bg(s); table(s, 0, 40, 40, { ry: 80, rx: 84, amt: [.5, .44, .38, .3][d], seed: 12 });
    const w = 84, h = 94, o = layer(w, h), ix = 6, iy = 6, iw = 72, ih = 70;
    o.rect(0, 0, w, h, (x, y) => Q(1 - smooth(120, 200, x + y) * .3 - d * .03, B, .5));
    const im = layer(iw, ih);
    im.rect(0, 0, iw, ih, (x, y) => Q(y < 42 ? .667 + .4 * smooth(46, 8, Math.hypot(x - 6, (y - 4) * 1.2)) : y < 50 ? .334 : .84, P, .5));
    /* wheel on the pier */
    const wx = 53, wy = 21, wr = 17; for (let i = 0; i < 12; i++) { const a = i * .5236 + .15; im.line(wx, wy, wx + Math.cos(a) * wr, wy + Math.sin(a) * wr, PLUM); }
    for (const r of [wr, wr - 3]) for (let a = 0; a < 6.283; a += .03) im.px(wx + Math.cos(a) * r, wy + Math.sin(a) * r, BLK);
    for (let i = 0; i < 12; i++) { const a = i * .5236 + .15; im.rect(Math.round(wx + Math.cos(a) * wr) - 1, Math.round(wy + Math.sin(a) * wr), 3, 3, i % 3 ? BLK : BONE); }
    im.line(wx, wy, wx - 9, 43, BLK); im.line(wx, wy, wx + 9, 43, BLK); im.rect(34, 42, 38, 2, BLK); for (let x = 37; x < 72; x += 6) im.rect(x, 44, 1, 7, BLK);
    for (let i = 0; i < 26; i++) im.rect(hash(i, 1) * 34, 43 + hash(i, 2) * 7, 2 + hash(i, 3) * 4, 1, BONE);
    im.line(0, 50, iw, 51, BONE);
    /* them. a hand's width of nothing between */
    const fig = (cx, top, o2) => {
      const { hw, len, hairF, coat, r } = o2;
      im.ellipse(cx, ih - 1, hw + 3, 3, BLK);
      im.poly([[cx - 4, top + 12], [cx + 4, top + 12], [cx + hw, top + 17], [cx + hw + 1, top + 38], [cx + hw - 2, ih], [cx - hw + 2, ih], [cx - hw - 1, top + 38], [cx - hw, top + 17]], (x, y) => coat(x - cx, y - top, x, y));
      hairF(cx, top); im.ellipse(cx, top + 6.5, 4.2, 5.4, BONE); if (r) r(cx, top);
    };
    fig(20, 17, { hw: 10, coat: (u, v) => u < -7 ? VIO : Math.abs(u) < 1 ? BLK : u > 0 && u < 3 && v > 17 ? PLUM : v < 15 ? BONE : T(0), hairF: (c, t) => { im.ellipse(c, t + 5, 6, 6.5, BLK); im.ellipse(c + 1, t + 2, 6, 4, BLK); }, r: (c, t) => { im.line(c - 4, t + 2, c + 3, t + 1, BLK); im.px(c - 2, t + 6, VIO); im.px(c + 2, t + 6, VIO);  } });
    fig(46, 22, { hw: 9, coat: (u, v) => u > 7 ? BLK : v > 34 ? T(.334, P) : (v % 5 < 2 ? DRY : T(.667, P)), hairF: (c, t) => { im.ellipse(c, t + 5, 6.4, 7, BLK); im.poly([[c - 6, t + 4], [c + 6, t + 4], [c + 9, t + 15], [c + 13, t + 21], [c + 6, t + 20], [c + 2, t + 14], [c - 7, t + 19]], BLK); im.curve([[c + 5, t + 6], [c + 12, t + 9], [c + 17, t + 6]], BLK, 1.6); }, r: (c, t) => { im.line(c - 4, t + 3, c + 4, t + 3, BLK); im.line(c - 3, t + 2, c + 3, t + 2, BLK); im.px(c - 2, t + 7, VIO); im.px(c + 2, t + 7, VIO);  } });
    /* light leak */
    im.tones(0, 0, 10, ih, (x, y, t) => t + (1 - x / 10) * .5);
    if (d > 0) {
      /* water has got at the right-hand half */
      const e = [99, 52, 42, 33][d], edge = y => e + (vnoise(y * .13, 2, 6) - .5) * 16;
      for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) {
        const q = x - edge(y) + (d === 1 && y < 30 ? -12 : 0); if (q < 0) { if (q > -2) im.px(x, y, d > 1 ? BONE : VIO); continue; }
        const n = fbm(x * .055 + vnoise(y * .1, x * .05, 3), y * .045, 14, 2), k = Math.min(1.2, q / [30, 26, 22, 12][d]), lim = [.7, .58, .56, .44][d];
        if (n + k * .26 > lim) { const m = n + k * .26 - lim, w = Math.sin(m * 34 + vnoise(x * .1, y * .1, 4) * 3); im.px(x, y, m < .012 ? BONE : m < .022 ? DRY : w > .9 ? (d > 2 ? VIO : d > 1 && w < .985 ? PLUM : BONE) : w < -.86 ? BLK : Q((d > 2 ? .34 : .5) + w * .22, n > .64 && d > 1 ? M : V, .5)); }
      }
      if (d > 1) for (let k = 0; k < 5 * (d - 1); k++) { const x = 46 + hash(k, 1, 5) * 24, y = 4 + hash(k, 2, 5) * 60, r = 2 + hash(k, 3, 5) * 3; im.ellipse(x, y, r, r, VIO); im.ellipse(x + .6, y + .6, r - .6, r - .6, PLUM); im.px(x - r / 2, y - r / 2, BONE); }
    }
    o.draw(im, ix, iy); o.frame(ix - 1, iy - 1, iw + 2, ih + 2, VIO);
    if (d > 1) for (let k = 0; k < 6 + d; k++) o.curve([[44 + k * 5, 70], [45 + k * 5, 78], [44 + k * 5, 80 + hash(k, 4) * 10]], k % 2 ? DRY : VIO);
    if (d > 0) { o.line(0, 30, 24, 0, VIO); o.line(1, 31, 25, 1, BONE); }
    if (d > 1) { mould(o, 78, 84, 18, 40 * d, 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((w - x) + y < [0, 0, 10, 18][d] + (vnoise(x * .5, y * .5, 2) - .5) * 5) o.erase(x, y); }
    if (d > 2) { mould(o, 60, 30, 30, 120, 4); o.path([[30, 0], [33, 14], [29, 28], [33, 46], [30, 60], [33, 78], [30, 94]], BLK); o.path([[31, 0], [34, 14], [30, 28], [34, 46], [31, 60], [34, 78], [31, 94]], BONE); }
    put(s, o, 14, 9, { sh: [5, 5], kx: -.06, ky: .06, dim: .15 });
    if (d > 1) for (let i = 0; i < 4; i++) { const x = 90 + i * 5, y = 96 - i * 9; s.ellipse(x, y, 3, 2, PLUM); s.px(x - 1, y - 1, BONE); }
    finish(s, d);
  };

  /* ------------------------------------------------------------------- MAIL */
  BW.props.mail = (s, d) => {
    bg(s); table(s, 0, 44, 52, { ry: 84, rx: 88, amt: [.52, .46, .4, .32][d], seed: 31 });
    const env = (w, h, seed, tone, o2 = {}) => {
      const o = layer(w, h);
      o.rect(0, 0, w, h, (x, y) => Q(tone - smooth(w * .7, w * 1.7, x + y) * .3, B, .5));
      o.rect(0, h - 1, w, 1, VIO); o.rect(w - 1, 0, 1, h, VIO); o.rect(0, 0, w, 1, BONE);
      o.line(0, 1, 9, 9, VIO); o.line(w - 1, 1, w - 10, 9, VIO);                  // creases of the flap showing through
      tiny(o, o2.from || 'CITY GAS', 5, 5, BLK); o.rect(5, 12, 24, 1, VIO); o.rect(5, 14, 17, 1, VIO);
      /* franking */
      o.frame(w - 19, 4, 14, 12, VIO); tiny(o, o2.p || '.29', w - 17, 8, DRY); for (let k = 0; k < 4; k++) o.curve([[w - 40, 5 + k * 3], [w - 34, 4 + k * 3], [w - 28, 6 + k * 3], [w - 21, 5 + k * 3]], VIO);
      /* window */
      const wx = 9, wy = h - 23, ww = 42, wh = 17;
      o.rect(wx, wy, ww, wh, (x, y) => { const g = (x + y) % 23; return x > wx + 35 && (g === 3 || g === 5 || g === 6) ? VIO : BONE; }); o.frame(wx, wy, ww, wh, BLK); o.line(wx + 1, wy + 1, wx + ww - 2, wy + 1, VIO); o.line(wx + 1, wy + 1, wx + 1, wy + wh - 2, VIO); o.line(wx + 1, wy + wh, wx + ww, wy + wh, BONE);
      if (!o2.blank) { tiny(o, 'CURRENT', wx + 4, wy + 4, BLK); tiny(o, 'RESIDENT', wx + 4, wy + 10, BLK); } else { o.rect(wx + 4, wy + 4, 20, 2, PLUM); o.rect(wx + 4, wy + 8, 27, 2, PLUM); o.rect(wx + 4, wy + 12, 15, 2, PLUM); }
      if (d > 1) mould(o, w - 12, h - 8, 14, 22 * d, seed); return o;
    };
    /* pile grows from underneath */
    const P_ = [[1, 26, .125, .8, 3], [28, 10, -.125, .62, 2], [22, 36, .125, .7, 3], [5, 12, -.0625, .8, 1], [23, 21, .125, .85, 0], [14, 26, -.125, .72, 2]];
    P_.forEach(([x, y, k, t, i], n) => { if (d >= i) put(s, env(82, 50, n + 1, t, { from: ['WATER', 'COUNTY', 'BANK', 'PHONE CO', 'EDISON', 'CLINIC'][n], blank: true }), x, y, { ky: k, sh: [3, 4], dim: .1 }); });
    const o = env(90, 56, 9, 1, { from: 'CITY GAS' });
    if (d === 1) { tiny(o, '2ND NOTICE', 45, 24, DRY); o.rect(44, 30, 41, 1, DRY); }
    if (d > 2) { o.stain(0, 0, 90, 56, V, (x, y) => fbm(x * .07, y * .07, 3) > .57 && y > 30); for (let i = 0; i < 90; i++) if (i % 3) o.px(i, 41 + (vnoise(i * .1, 1, 2) - .5) * 16, DRY); }
    put(s, o, 10, [36, 38, 41, 45][d], { ky: .0625, sh: [4, 5], dim: .1 });
    if (d > 1) {
      /* the stamp, struck unevenly and not straight: steps fall between the letters */
      const st = layer(66, 21), ink = (x, y) => vnoise(x * .3, y * .3, 6) > .12 ? RED : null;
      st.frame(0, 0, 66, 21, ink); st.frame(1, 1, 64, 19, ink); big(st, 'FINAL', 4, 4, ink, { sc: 2, w: 2, gap: 1 });
      for (let y = 0; y < 21; y++) for (let x = 0; x < 66; x++) if (st.has(x, y)) s.px(32 + x, [0, 0, 60, 64][d] + y - Math.floor((x - 4) / 12), RED);
    }
    if (d > 2) { mould(s, 90, 90, 20, 100, 4); mould(s, 20, 95, 14, 60, 6); }
    finish(s, d);
  };

  /* ---------------------------------------------------------------- MACHINE */
  BW.props.machine = (s, d) => {
    bg(s); table(s, 58, 44, 88, { seed: 41, amt: [.55, .5, .42, .34][d] });
    /* cord */
    s.curve([[86, 40], [98, 30], [104, 44], [100, 58], [108, 66]], BLK, 4); s.curve([[86, 39], [98, 29], [103, 44], [99, 58], [108, 65]], VIO, 1);
    contact(s, 62, 98, 60, 13);
    /* top panel: trapezoid, tilted at us. xl(y), xr(y) */
    const y0 = 26, y1 = 82, xl = y => lerp(17, 8, (y - y0) / (y1 - y0)), xr = y => lerp(94, 103, (y - y0) / (y1 - y0));
    for (let y = y0; y <= y1; y++) for (let x = Math.round(xl(y)); x <= xr(y); x++) s.px(x, y, Q(.8 - (x - 10) * .0036 - (y - y0) * .0014 - d * .05, P, .4));
    s.rect(8, 83, 96, 15, (x, y) => Q(.36 - (x > 88 ? .1 : 0) - (y > 93 ? .2 : 0), P, .5));
    s.line(8, 82, 103, 82, BONE); s.line(17, 26, 94, 26, BONE); s.line(17, 26, 8, 82, BONE); s.line(94, 26, 103, 82, BLK); s.line(8, 98, 104, 98, BLK); s.rect(14, 98, 10, 2, BLK); s.rect(88, 98, 10, 2, BLK);
    /* cassette door */
    const cx = 19, cy = 32, cw = 50, ch = 30; s.rect(cx - 2, cy - 2, cw + 4, ch + 4, VIO); s.frame(cx - 2, cy - 2, cw + 4, ch + 4, BLK); s.rect(cx, cy, cw, ch, T(0));
    s.rect(cx + 4, cy + 3, cw - 8, ch - 7, (x, y) => Q(.92 - (x - cx) * .004, B)); s.rect(cx + 6, cy + 5, cw - 12, 7, BONE); tiny(s, 'OUTGOING', cx + 9, cy + 6, DRY); s.line(cx + 6, cy + 12, cx + cw - 7, cy + 12, VIO);
    s.rect(cx + 9, cy + 14, cw - 18, 10, BLK);
    const full = [3, 5, 7, 8][d]; s.rect(cx + 20, cy + 15, 10, 8, (x, y) => Math.abs(x - cx - 20) < full ? PLUM : BLK);
    for (const [rx, r] of [[cx + 15, 4], [cx + 34, 4]]) { s.ellipse(rx, cy + 19, r, r, BONE); s.ellipse(rx, cy + 19, 2, 2, BLK); for (let k = 0; k < 6; k++) s.px(rx + Math.cos(k * 1.047) * 2, cy + 19 + Math.sin(k * 1.047) * 2, BONE); }
    s.line(cx + cw - 9, cy + ch - 2, cx + cw - 2, cy + ch - 14, VIO); s.line(cx + cw - 6, cy + ch - 2, cx + cw - 2, cy + ch - 9, BONE); // glare on the door
    if (d > 1) s.path([[cx + 40, cy], [cx + 36, cy + 9], [cx + 41, cy + 14], [cx + 33, cy + 22], [cx + 35, cy + 29]], BONE);
    /* counter */
    s.rect(75, 31, 19, 24, BLK); s.frame(75, 31, 19, 24, VIO); s.line(75, 55, 94, 55, BONE);
    const seg = { 1: 'cf', 3: 'abcdg', 6: 'acdefg', 9: 'abcdfg' }, n = [1, 3, 6, 9][d];
    const map = { 1: [0, 1, 1, 0, 0, 0, 0], 3: [1, 1, 1, 1, 0, 0, 1], 6: [1, 0, 1, 1, 1, 1, 1], 9: [1, 1, 1, 1, 0, 1, 1] }[n], X0 = 80, Y0 = 35;
    [[1, 0, 6, 2], [7, 1, 2, 7], [7, 9, 2, 7], [1, 15, 6, 2], [-1, 9, 2, 7], [-1, 1, 2, 7], [1, 7, 6, 2]].forEach((r, i) => s.rect(X0 + r[0], Y0 + r[1], r[2], r[3], map[i] ? RED : (x, y) => (x + y) & 1 ? T(0) : PLUM));
    /* message light */
    s.stain(68, 56, 34, 16, R, (x, y) => Math.hypot(x - 85, (y - 62) * 1.3) < 8); s.ellipse(85, 62, 4, 3, BLK); s.ellipse(85, 62, 3, 2, RED); s.px(84, 61, BONE);
    /* speaker + buttons */
    for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) s.rect(16 + i * 4 - j, 66 + j * 3, 2, 1, BLK);
    for (let i = 0; i < 3; i++) { const x = 64 + i * 13; s.rect(x, 70, 11, 7, BLK); s.rect(x, 69, 10, 6, i || d > 2 ? VIO : BONE); s.line(x, 69, x + 9, 69, BONE); }
    s.poly([[67, 70], [71, 72], [67, 74]], BLK); s.rect(81, 71, 3, 3, BLK); s.line(94, 70, 94, 74, BLK); s.line(97, 70, 97, 74, BLK);
    tiny(s, 'MESSAGE', 14, 87, d > 1 ? VIO : BONE); s.rect(46, 89, 20, 1, VIO); tiny(s, 'MIC', 72, 87, VIO); for (let i = 0; i < 4; i++) s.rect(88 + i * 3, 87, 1, 5, BLK);
    /* dust, then damp */
    const g = rng(6); for (let i = 0; i < [10, 60, 110, 150][d]; i++) { const x = 12 + g() * 86, y = 27 + g() * 54; if (!(x > 73 && y < 66)) s.px(x, y, g() > .5 ? BONE : VIO); }
    if (d > 0) { s.ellipse(56, 75, 4, 2, VIO); s.curve([[52, 73], [56, 72], [61, 75]], BLK); for (let a = 0; a < 6; a += .05) if (vnoise(a * 2, 1, 3) > .25) s.px(28 + Math.cos(a) * 13, 74 + Math.sin(a) * 5, d > 1 ? DRY : BLK); s.rect(45, 27, 34, 2, (x, y) => (hash(x, y, 5) > .45 ? VIO : null)); mould(s, 98, 74, 9, 26, 12); }
    if (d > 1) { mould(s, 18, 76, 15, 40 * d, 2); for (const [x, l] of [[30, 12], [52, 9], [77, 14]]) s.line(x, 83, x, 83 + l, DRY); }
    if (d > 2) { mould(s, 88, 30, 22, 90, 5); mould(s, 50, 90, 44, 130, 7); }
    /* the tape has started coming out */
    if (d > 1) {
      const loops = [[[44, 58], [40, 70], [52, 80], [62, 72], [52, 66], [38, 78], [34, 92], [46, 98]], [[38, 58], [28, 68], [18, 78], [26, 88], [36, 80], [26, 72], [12, 86], [16, 102]], [[50, 58], [60, 70], [74, 78], [70, 92], [56, 88], [62, 78], [82, 86], [90, 103]], [[34, 58], [44, 76], [30, 96], [44, 105], [62, 98], [52, 90], [72, 104]]].slice(0, d > 2 ? 4 : 1);
      for (const p of loops) { s.curve(p.map(([x, y]) => [x + 1, y + 1]), BLK, 3.4); s.curve(p, (x, y) => (x + y * 2) % 11 < 3 ? BONE : PLUM, 1.8); }
    }
    if (d > 2) { s.poly([[94, 82], [104, 82], [104, 94], [99, 90], [97, 86]], BLK); s.path([[94, 82], [97, 86], [99, 90], [104, 94]], BONE); }
    finish(s, d);
  };

  /* -------------------------------------------------------------- HAIRBRUSH */
  BW.props.hairbrush = (s, d) => {
    bg(s); table(s, 0, 46, 44, { rx: 88, ry: 84, amt: [.64, .58, .54, .5][d], seed: 51, grain: false });
    /* formica flecks */
    for (let i = 0; i < 90; i++) s.tones(hash(i, 1, 2) * N, hash(i, 2, 2) * N, 2, 1, (x, y, t) => t - .2);
    const A = .82, ca = Math.cos(A), sa = Math.sin(A), hx = 43, hy = 42, W = (u, v) => [hx + u * ca - v * sa, hy + u * sa + v * ca];
    const o = layer(), HU = 34, HV = 24;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = x - hx, b = y - hy, u = a * ca + b * sa, v = -a * sa + b * ca, e = Math.hypot(u / HU, v / HV);
      const hw = u > 72 ? 6.5 * Math.sqrt(Math.max(0, 1 - ((u - 72) / 9) ** 2)) : 4.6 + smooth(40, 72, u) * 1.9 + smooth(44, 26, u) * 9;
      if (e <= 1) {                                                               // wooden paddle, then rubber pad
        if (e > .86) o.px(x, y, Q(.78 - (a + b) * .008 + (v < 0 && e > .94 ? .2 : 0), F, .5));
        else o.px(x, y, e > .82 ? BLK : Q(.98 - (a + b) * .006 - e * .2, V, .5));
      } else if (u > 20 && Math.abs(v) < hw) { if (Math.hypot(u - 73, v) < 2.4) continue; const g = vnoise(u * .06, v * .9, 5); o.px(x, y, Q((v < -hw * .3 ? .95 : v < hw * .35 ? .62 : .3) - (g > .62 ? .2 : 0) - d * .05, F, .5)); }
    }
    put(s, o, 0, 0, { sh: [5, 6], dim: .1 });
    /* bristles, with bobbles */
    for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) {
      const u = i * 7 + (j & 1 ? 3.5 : 0), v = j * 6; if (Math.hypot(u / 28, v / 18.6) > 1) continue; if (d > 1 && hash(i, j, 4) > 1.02 - d * .07) continue;
      const [x, y] = W(u, v).map(Math.round); s.rect(x, y, 3, 1, BLK); s.rect(x, y - 3, 1, 3, d > 2 ? PLUM : BLK); s.rect(x + 1, y - 3, 1, 3, d > 1 ? PLUM : BLK); s.rect(x, y - 5, 2, 2, BONE);
    }
    /* hair: each strand wound across the pad, in and out */
    const g = rng(77), wind = (n, sp, p) => { for (let k = 0; k < n; k++) { const pts = [], b = (g() - .5) * sp, len = 24 + g() * 12, ph = g() * 6; for (let i = 0; i < 7; i++) { const u = -len + i * len / 3, v = b + Math.sin(i * 1.3 + ph) * (3 + g() * 6); const q = Math.hypot(u / 33, v / 22); pts.push(W(q > 1 ? u / q : u, (q > 1 ? v / q : v)).map((c, z) => c - (z ? 3 : 1))); } hair(s, pts, typeof p === 'function' ? p(k) : p); } };
    if (d < 2) wind([4, 20][d], 26, BLK);
    else {
      const rx = [0, 0, 25, 33][d], ry = [0, 0, 15, 23][d], [mx, my] = W(d > 2 ? 0 : -4, -1);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = x - mx, b = y - my + 3, u = a * ca + b * sa, v = -a * sa + b * ca, an = Math.atan2(v, u), q = Math.hypot(u / rx, v / ry) - (vnoise(4 + Math.cos(an) * 3, 4 + Math.sin(an) * 3, 8) - .5) * .5; if (q < 1) { const fl = Math.sin((v + Math.sin(u * .16) * 5) * 1.5 + vnoise(u * .08, v * .3, 5) * 5); s.px(x, y, fl > .72 - (u + v < -6 ? .5 : 0) ? (fl > .93 && a + b < 6 ? VIO : PLUM) : BLK); } }
      wind(d > 2 ? 60 : 40, d > 2 ? 44 : 34, k => k % 5 ? BLK : k % 10 ? VIO : PLUM); wind(3 + d, 20, k => k ? VIO : BONE);
    }
    /* strays */
    const st = [[[12, 58], [6, 72], [16, 86], [10, 104]], [[66, 24], [82, 14], [94, 26], [106, 16]], [[30, 72], [40, 88], [28, 98], [44, 107]], [[72, 48], [92, 50], [96, 66], [108, 70]], [[60, 72], [58, 88], [70, 96], [62, 108]], [[20, 20], [12, 10], [24, 6]], [[78, 30], [100, 36], [90, 46], [106, 52]], [[22, 66], [20, 84], [34, 90], [18, 100], [30, 108]], [[50, 76], [46, 92], [56, 104]]];
    st.slice(0, [2, 4, 7, 9][d]).forEach(p => hair(s, p)); if (d > 2) st.forEach((p, i) => hair(s, p.map(([x, y]) => [x + 4 - i % 3 * 4, y + 3])));
    if (d > 1) { const [x, y] = W(58, 0); s.path([[x - 5, y + 2], [x, y], [x + 2, y - 5]], BLK); }
    finish(s, d);
  };

  /* ----------------------------------------------------------------- BUCKET */
  BW.props.bucket = (s, d) => {
    bg(s);
    /* bathroom floor tiles */
    s.rect(0, 58, N, N - 58, (x, y) => { const z = (y - 50) / 62, X_ = (x - 56) / z, Y_ = 190 / z; const lit = [.62, .54, .46, .36][d] * (1.2 - Math.hypot((x - 40) / 70, (y - 92) / 40)); const gr = ((X_ + 1000) % 26) < 1.6 / z || (Y_ % 46) < 3.4 / z; return gr ? T(0) : Q(lit, P, .5); });
    contact(s, 72, 100, 50, 11);
    if (d > 1) { s.blot(74, 101, d > 2 ? 34 : 22, d > 2 ? 7 : 5, (x, y) => Q(.42 + (y < 99 ? .2 : 0), V, .5), 4, .3); s.line(82, 99, 94, 98, BONE); }
    const cx = 54, yt = 36, yb = 97, R0 = 40, R1 = 27, o = layer();
    for (let y = yt; y < yb + 8; y++) for (let x = 10; x < 100; x++) {
      const k = clamp((y - yt) / (yb - yt)), rr = lerp(R0, R1, k) + (y < yt + 18 && Math.abs(x - cx) > 0 ? 0 : 0), u = (x - cx) / rr; if (Math.abs(u) > 1) continue; const c = Math.sqrt(1 - u * u); if (y > yb + c * 6) continue;
      let t = u < -.9 ? .4 : u < -.45 ? .72 : u < .1 ? .66 : .62 - (u - .1) * .72; if (u > -.72 && u < -.6) t = 1; const b = y - c * 14; if (Math.abs(b - 40) < 1.2 || Math.abs(b - 72) < 1) t -= .36; if (Math.abs(b - 42) < .8) t += .25;
      o.px(x, y, Q(t, P, .45));
    }
    /* litre marks moulded in the side */
    for (let i = 0; i < 4; i++) { o.line(60, 62 + i * 7, 60 + (i % 2 ? 5 : 9), 62 + i * 7 - 1, BLK); } tiny(o, '5', 72, 58, BLK); tiny(o, '2', 71, 73, BLK);
    /* rolled lip */
    o.ellipse(cx, yt, R0 + 2.5, 16.5, (x, y) => Q(x < cx - 4 ? 1 : x < cx + 26 ? .74 : .42, P, .4)); o.ellipse(cx, yt + .6, R0 - 1, 13.8, (x, y) => Q(y < yt - 3 ? .34 + smooth(20, 96, x) * .3 : .3, P));
    /* water */
    const wy = yt + [3, 2.6, 2.2, 1.6][d]; o.ellipse(cx, wy + 1, R0 - 3.5, 10.8, (x, y) => {
      const h = Math.hypot((x - 70) / 9, (y - 41) / 2.6), rp = d > 2 && Math.abs(h - 1.75) < .1 ? .2 : 0, n = fbm(x * .07, y * .22, 4);
      return d < 3 ? Q([.76, .66, .5][d] + rp - (y < wy - 5 ? .2 : 0) + (n - .5) * [.1, .3, .4][d], S, .62) : Q(.2 + rp * .6 + (n - .5) * .7, fbm(x * .06, y * .2, 9) > .62 ? M : V, .5);
    });
    for (let a = 3.3; a < 6.1; a += .02) o.px(cx + Math.cos(a) * (R0 - 3.5), wy + 1 + Math.sin(a) * 10.8, BLK);
    /* window light on it */
    if (d < 3) { o.poly([[28, 34], [40, 31], [42, 36], [30, 39]], BONE); o.line(35, 32, 36, 38, VIO); } else { o.line(30, 35, 38, 33, BONE); o.line(32, 38, 35, 37, BONE); }
    /* scum + hair afloat */
    if (d > 0) for (let i = 0; i < 26 * d; i++) { const a = hash(i, 1) * 6.283, r = .5 + hash(i, 2) * .48; o.rect(cx + Math.cos(a) * r * 35, wy + 1 + Math.sin(a) * r * 9.6, 1 + (i % 3 ? 0 : 1), 1, d > 2 ? (i % 4 ? VIO : BONE) : (i % 3 ? VIO : PLUM)); }
    const H = [[[46, 42], [54, 45], [66, 45], [75, 42], [74, 37], [66, 36], [62, 39]], [[24, 39], [31, 43], [40, 42], [45, 38]], [[48, 30], [57, 33], [70, 31], [79, 34]], [[52, 37], [57, 41], [54, 44]], [[60, 40], [70, 45], [80, 40], [84, 36]], [[34, 33], [46, 37], [58, 33], [68, 37], [80, 34]]];
    H.slice(0, [1, 3, 6, 6][d]).forEach(p => hair(o, p));
    if (d > 1) { const g = rng(5); for (let k = 0; k < (d > 2 ? 46 : 16); k++) { const a = g() * 6.283, x = 62 + (g() - .5) * 10 * d, y = 38 + (g() - .5) * 4, r = 4 + g() * 5 * (d - .6); hair(o, [0, 1, 2, 3, 4].map(i => [clamp(x + Math.cos(a + i * 1.4) * r * 1.6, 20, 88), clamp(y + Math.sin(a + i * 1.4) * r * .5, 29, 47)]), k % 7 ? BLK : d > 2 ? VIO : PLUM); } }
    if (d > 1) for (const [x, l] of [[34, 20], [70, 34], [82, 22]]) { const y = yt + 15 - Math.abs(x - cx) * .12; o.curve([[x, y - 4], [x + 1, y + l / 2], [x - 1, y + l]], d > 2 ? DRY : BLK); }
    if (d > 2) { o.path([[76, 60], [72, 70], [76, 80], [70, 90], [72, 101]], BLK); o.path([[75, 60], [71, 70], [75, 80], [69, 90]], DRY); mould(o, 38, 88, 18, 80, 5); }
    put(s, o);
    /* wire handle flopped to the front */
    const wp = [[13, 38], [15, 58], [32, 74], [56, 78], [80, 72], [94, 56], [95, 38]]; s.curve(wp.map(p => [p[0] + 1, p[1] + 2]), BLK, 1); s.curve(wp, d > 2 ? DRY : BONE, 1); s.curve(wp.map(p => [p[0], p[1] + 1]), VIO, 1);
    s.curve([[42, 77], [56, 78], [70, 75]], BLK, 6); s.curve([[43, 76], [56, 77], [69, 74]], VIO, 4); s.line(45, 75, 62, 75, BONE);
    for (const x of [13, 95]) { s.ellipse(x, 38, 3.5, 4, BLK); s.ellipse(x, 38, 2.2, 2.8, VIO); s.px(x - 1, 37, BONE); }
    hair(s, [[84, 44], [88, 54], [84, 64], [90, 72]]); if (d > 1) hair(s, [[24, 45], [20, 56], [28, 66], [24, 80]]);
    finish(s, d);
  };

  /* ------------------------------------------------------------------ PLANT */
  BW.props.plant = (s, d) => {
    bg(s);
    /* window behind */
    const sky = [.3, .27, .22, .16][d]; s.rect(8, 4, 96, 82, (x, y) => Q(sky + .16 * (1 - Math.hypot((x - 34) / 60, (y - 34) / 60)) , P, .4));
    /* wet streaks + sleet */ for (let i = 0; i < 14 + d * 8; i++) { const x = 10 + hash(i, 1, 3) * 92, y = 6 + hash(i, 2, 3) * 60; s.line(x, y, x, y + 3 + hash(i, 3, 3) * 14, i % 3 ? PLUM : VIO); }
    s.rect(53, 4, 6, 82, Q(.2, P)); s.rect(53, 4, 1, 82, VIO); s.rect(8, 40, 96, 4, T(0)); s.rect(8, 40, 96, 1, VIO); s.rect(0, 0, 8, 90, T(0)); s.rect(104, 0, 8, 90, T(0)); s.rect(8, 4, 1, 82, VIO); s.rect(8, 82, 96, 5, T(0));
    if (d > 1) { mould(s, 98, 74, 18, 60 * d, 2); mould(s, 14, 78, 14, 40 * d, 3); }
    /* sill */
    s.rect(0, 87, N, 25, (x, y) => Q((y < 101 ? [.78, .7, .56, .44][d] : .22) - Math.abs(x - 44) * .005, P, .5)); s.line(0, 87, N, 87, BONE); s.line(0, 101, N, 101, BLK);
    if (d > 0) for (let k = 0; k < 4 * d; k++) { const x = hash(k, 7) * 104, y = 89 + hash(k, 8) * 9; s.path([[x, y], [x + 4, y + 1], [x + 7, y - 1]], BLK); }
    s.tones(60, 88, 50, 13, (x, y, t) => (y - 88 < 11 - (x - 60) * .16 ? t * .2 : t));
    /* pot + saucer */
    const o = layer(); o.ellipse(56, 97, 28, 5, (x) => Q(.8 - (x - 32) * .012, F)); o.ellipse(56, 95.5, 24, 3, T(0));
    for (let y = 62; y < 98; y++) { const k = (y - 62) / 36, r = lerp(23, 16.5, k); for (let x = Math.ceil(56 - r); x <= 56 + r; x++) { const u = (x - 56) / r, c = Math.sqrt(1 - u * u); if (y > 94 + c * 3) continue; o.px(x, y, Q((u < -.85 ? .5 : u < -.4 ? .86 : .62 - (u + .4) * .42) - (fbm(x * .12, y * .1, 4) > .6 ? .2 : 0), F, .5)); } }
    for (let y = 53; y < 67; y++) for (let x = 30; x <= 82; x++) { const u = (x - 56) / 26, c = Math.sqrt(Math.max(0, 1 - u * u)); if (Math.abs(u) <= 1 && y < 61 + c * 5) o.px(x, y, Q((u < -.88 ? .5 : u < -.3 ? 1 : .7 - (u + .3) * .5) - (y > 58 + c * 5 ? .34 : 0), F, .5)); }
    o.ellipse(56, 54, 26, 5.5, x => Q(x < 60 ? 1 : .6, F)); o.ellipse(56, 54.4, 23, 3.8, (x, y) => hash(x, y, 4) > .8 ? VIO : hash(x, y, 5) > .75 ? PLUM : BLK);
    /* salt bloom, crack */
    for (let i = 0; i < 20 + d * 26; i++) o.px(38 + hash(i, 1, 6) * 34, 82 + hash(i, 2, 6) * 13, BONE);
    if (d > 0) o.path([[66, 59], [63, 66], [66, 73], [62, 80]].slice(0, 2 + d), BLK);
    if (d > 1) { fuzz(o, 45, 54, 6 + d, 2.5, 3, 2); }
    put(s, o);
    /* leaf: broad, curved blade between base & tip with a midrib */
    const leaf = (x0, y0, x1, y1, bow, w, dead) => {
      const mx = (x0 + x1) / 2 + (y1 - y0) * bow, my = (y0 + y1) / 2 - (x1 - x0) * bow, f = t => [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * my + t * t * y1], L_ = layer(), nst = 60;
      for (let i = 0; i <= nst; i++) { const t = i / nst, [x, y] = f(t), [x2, y2] = f(Math.min(1, t + .02)), [x3, y3] = f(Math.max(0, t - .02)), l = Math.hypot(x2 - x3, y2 - y3) || 1, nx = -(y2 - y3) / l, ny = (x2 - x3) / l, hw = w * Math.pow(Math.sin(Math.pow(t, .75) * 3.1416), .8) * (dead ? .8 + .4 * vnoise(t * 7, 2, x0 | 0) : 1);
        for (let q = -hw; q <= hw; q += .4) { const up = (nx * q * -.7 + ny * q * -1) / w; L_.px(x + nx * q, y + ny * q, dead ? Q(.36 + up * .5 + (hash(i >> 2, q | 0, 3) - .5) * .3, F, .6) : Q((Math.abs(q) < .5 ? .1 : .7 + up * .42 + (((t * 22) | 0) % 4 === 0 ? -.12 : 0)), P, .4)); } }
      put(s, L_, 0, 0, {});
    };
    const stem = (pts, w = 2) => { s.curve(pts, BLK, w + 2); s.curve(pts, d > 2 ? DRY : VIO, w); s.curve(pts.map(p => [p[0] - .8, p[1]]), d > 1 ? BONE : VIO, 1); };
    if (d === 0) {
      leaf(58, 40, 90, 14, -.18, 7); leaf(54, 42, 26, 12, .2, 7.5); stem([[56, 55], [55, 40], [57, 24]], 2); leaf(57, 26, 62, 6, .1, 5.5);
      leaf(57, 44, 98, 38, .28, 7.5); leaf(54, 46, 14, 40, -.3, 8); leaf(58, 50, 88, 62, .4, 6.5); leaf(54, 50, 24, 64, -.42, 6.5, true);
    } else if (d === 1) {
      stem([[56, 55], [55, 42], [59, 26]], 2); leaf(59, 28, 76, 16, .35, 5.5); leaf(56, 40, 26, 34, -.5, 6.5); leaf(57, 44, 94, 60, .5, 7); leaf(55, 47, 18, 68, -.45, 7); leaf(58, 50, 80, 76, .45, 5.5, true); leaf(54, 50, 36, 74, -.42, 5, true);
    } else if (d === 2) {
      stem([[56, 55], [54, 42], [59, 28], [56, 15]], 2); stem([[56, 38], [66, 28], [74, 27]], 1); stem([[55, 44], [44, 36], [38, 38]], 1);
      leaf(74, 27, 84, 52, .3, 5, true); leaf(38, 38, 28, 66, -.25, 5.5, true); leaf(56, 16, 46, 32, -.4, 4, true);
    } else { stem([[56, 55], [54, 44], [60, 30], [55, 14], [57, 9]], 2); stem([[58, 34], [68, 25], [71, 15]], 1); stem([[55, 44], [44, 35], [41, 24]], 1); stem([[45, 36], [36, 36]], 1); leaf(71, 16, 78, 27, .3, 2.4, true); }
    /* dropped leaves */
    const dl = [[92, 95, 104, 92], [12, 96, 26, 92], [80, 99, 94, 97], [24, 98, 38, 99], [94, 90, 106, 97], [8, 91, 18, 95]]; dl.slice(0, [0, 2, 4, 6][d]).forEach((q, i) => leaf(q[0], q[1], q[2], q[3], i % 2 ? .3 : -.3, 3.4, true));
    finish(s, d);
  };

  /* --------------------------------------------------------------- SALTINES */
  const DOCK = [[8, 7], [17, 7], [26, 7], [12, 12], [21, 12], [8, 17], [17, 17], [26, 17], [12, 22], [21, 22], [8, 27], [17, 27], [26, 27]];
  function cracker(seed, keep, tone = 1) {
    const o = layer(35, 35);
    o.rect(0, 0, 35, 35, (x, y) => {
      const e = Math.min(x, y, 34 - x, 34 - y); if (e === 0 && ((x + y) % 4 < 1)) return null; if (keep && !keep(x, y)) return null;
      const n = vnoise(x * .16, y * .16, seed); let t = tone - (e < 2 ? .3 : 0) - (n > .84 ? .4 : 0) - (x + y > 56 ? .18 : 0); return Q(t, S, .4);
    });
    for (const [x, y] of DOCK) if (o.has(x, y)) { o.rect(x, y, 2, 2, BLK); o.px(x + 2, y + 1, VIO); o.px(x, y + 2, VIO); }
    /* broken edge catches the light */
    if (keep) for (let y = 0; y < 34; y++) for (let x = 0; x < 34; x++) if (o.has(x, y) && (!keep(x + 1, y) || !keep(x, y + 1))) o.px(x, y, hash(x, y) > .3 ? VIO : BLK);
    return o;
  }
  BW.props.saltines = (s, d) => {
    bg(s); table(s, 0, 44, 56, { rx: 90, ry: 80, amt: [.54, .48, .4, .32][d], seed: 61 });
    /* the sleeve */
    const o = layer(92, 42), len = 74, left = [66, 60, 30, 9][d];                                    // how far the stack still fills it
    for (let x = 0; x < 92; x++) for (let y = 0; y < 42; y++) {
      const sagT = x > left ? smooth(left, left + 16, x) * [2, 6, 9, 11][d] : 0, top = 3 + sagT + (vnoise(x * .25, 1, 4) - .5) * (sagT ? 4 : 1), bot = 38 - sagT * .3;
      const tear = len + (vnoise(y * .34, 3, 7) - .5) * 22 + (y > 26 ? 9 : 0) - (y > 12 && y < 22 ? 8 : 0); if (y < top || y > bot || x > tear || x < 2 && (y % 5 < 2)) continue;
      const v = (y - top) / (bot - top); let t = v < .12 ? .7 : v < .3 ? 1 : v < .68 ? .78 : v < .86 ? .5 : .28;
      if (x < left && x > 4) { if (x % 4 === 0) t -= .34; } else { const c = Math.abs(vnoise(x * .18, y * .22, 9) - .5); t = c < .06 ? 1 : t * .62 + c * .35; }
      if (x < 5) t = (y % 4 < 2) ? .9 : .4;                                                      // folded, crimped end
      o.px(x, y, x > tear - 1.6 ? BONE : Q(t, x < left ? S : P, .45));
    }
    /* printed band */
    for (let x = 8; x < 59; x++) for (let y = 14; y < 27; y++) if (o.has(x, y)) o.px(x, y, y === 14 || y === 26 ? BONE : hash(x, y, 8) < d * .05 ? VIO : DRY);
    big(o, 'SALTINES', 10, 17, (x, y) => o.has(x, y) ? BONE : null, { gap: 1 });
    if (d < 2) { const c = cracker(4, null, .9); for (let y = 0; y < 33; y++) for (let x = 0; x < 8; x++) if (c.has(x * 3 + 6, y)) o.px(left + x, y + 4, x > 5 ? VIO : Q(.95 - x * .04, S)); }
    put(s, o, 6, 10, { ky: -.13, kx: .1, sh: [4, 7], dim: .08 });
    /* on the table in front */
    const jag = (k, sd) => (x, y) => x + (vnoise(y * .21, 2, sd) - .5) * 13 + (hash(y >> 1, 3, sd) - .5) * 2 < k - y * .22, jag2 = (k, sd) => (x, y) => !jag(k, sd)(x, y);
    if (d < 2) put(s, cracker(1), 14, 62, { ky: -.1, kx: .1, sh: [2, 4], dim: .08 }); else { put(s, cracker(1, jag(22, 5), .95), 12, 63, { ky: -.1, kx: .1, sh: [2, 4], dim: .08 }); put(s, cracker(1, (x, y) => jag2(25, 5)(x, y) && y < 27, .9), 23, 69, { ky: .16, kx: -.2, sh: [2, 4], dim: .08 }); }
    if (d === 0) put(s, cracker(2, jag(30, 9)), 58, 66, { ky: .12, kx: -.14, sh: [2, 4], dim: .08 });
    else { put(s, cracker(2, jag(23, 9), .95), 57, 66, { ky: .12, kx: -.14, sh: [2, 4], dim: .08 }); put(s, cracker(2, jag2(25, 9), .9), 72, 63, { ky: -.22, kx: .2, sh: [2, 4], dim: .08 }); }
    /* crumbs */
    const g = rng(12); for (let i = 0; i < [16, 40, 70, 95][d]; i++) { const x = 10 + g() * 92, y = 62 + g() * 44, z = g(); s.px(x + 1, y + 1, BLK); s.px(x, y, z > .3 ? BONE : VIO); if (z > .7) { s.px(x + 1, y, BONE); s.px(x, y + 1, VIO); s.px(x + 1, y + 2, BLK); } if (z > .9) { s.px(x + 2, y, VIO); s.px(x + 1, y - 1, BONE); } }
    if (d > 1) mould(s, 30, 82, 12, 26 * d, 3); if (d > 2) { mould(s, 72, 84, 14, 90, 4); mould(s, 70, 28, 22, 90, 5); fuzz(s, 24, 80, 9, 6, 3, 3); fuzz(s, 72, 82, 8, 6, 5, 3); fuzz(s, 33, 33, 7, 5, 8, 3); }
    finish(s, d);
  };

  /* ----------------------------------------------------------------- NOTICE */
  BW.props.notice = (s, d) => {
    /* stairwell plaster, two-tone gloss paint */
    s.rect(0, 0, N, N, (x, y) => Q((y > 84 ? .3 : .5) * [1.1, .95, .8, .6][d] * (1.2 - Math.hypot((x - 40) / 90, (y - 36) / 90)) + (fbm(x * .06, y * .06, 3) - .5) * .12, P, .4)); s.rect(0, 84, N, 1, BLK);
    if (d > 0) s.path([[104, 0], [100, 14], [105, 26], [101, 44], [106, 60]], BLK); if (d > 1) { s.path([[101, 44], [94, 56], [98, 70], [92, 90]], BLK); s.blot(12, 96, 18, 22, flesh(5, .5), 3, .4); }
    const w = 90, h = 98, o = layer(w, h);
    o.rect(0, 0, w, h, (x, y) => Q([1, .97, .92, .86][d] - smooth(100, 190, x + y) * .3, B, .5));
    for (const y of [33, 66]) { o.rect(0, y, w, 1, (x, yy) => hash(x, yy) > .5 ? VIO : null); }                                       // fold lines
    big(o, 'NOTICE TO', 13, 6, BLK, { w: 2, rows: TALL, gap: 2, sp: 6 }); big(o, 'TENANTS', 21, 18, BLK, { w: 2, rows: TALL, gap: 2 }); o.rect(6, 30, w - 12, 2, BLK);
    const tx = ['RE: HEAT AND WATER', '', 'REPAIRS ARE DELAYED', 'UNTIL SPRING.', 'DO NOT CALL OFFICE.', 'DO NOT OPEN WALLS.', 'RENT IS STILL DUE.', '', 'THE MANAGEMENT'];
    let y = 36; tx.forEach((l, i) => { tiny(o, l, i === 8 ? 17 : 9, y - (i === 8 ? 1 : 0), i === 6 || i === 8 ? BLK : i === 0 ? BLK : PLUM); y += l ? 7 : 3; });
    if (d > 0) { o.stain(0, 0, w, h, V, (x, yy) => d > 1 && fbm(x * .06, yy * .06, 8) + yy * .002 > (d > 2 ? .66 : .72) && yy > 34); for (let yy = 34; yy < h; yy++) for (let x = 0; x < w; x++) { const f = fbm(x * .06, yy * .06, 8) + yy * .002; if (Math.abs(f - (d > 2 ? .66 : .72)) < .006) o.px(x, yy, d > 1 ? DRY : VIO); } }
    /* somebody's pen */
    if (d > 0) { o.ellipse(0, 0, 0, 0, null); for (let a = 0; a < 6.6; a += .03) o.px(32 + Math.cos(a) * (29 + a * .3), 55.5 + Math.sin(a) * (5.5 + a * .2), d > 1 ? RED : DRY); }
    if (d > 1) { const L_ = layer(80, 30); big(L_, 'WHEN?', 2, 2, RED, { sc: 2, w: 2, gap: 2 }); for (let j = 0; j < 30; j++) for (let i = 0; i < 80; i++) if (L_.has(i, j)) o.px(12 + i + Math.round((14 - j) * .25), 66 + j - Math.round(i * .1) + (i % 22 > 11 ? 1 : 0), RED); }
    if (d > 2) { o.line(7, 45, 84, 51, RED); o.line(80, 44, 9, 52, RED); mould(o, 74, 40, 20, 90, 3); mould(o, 14, 80, 16, 80, 5); }
    /* torn away */
    if (d > 1) for (let yy = 0; yy < h; yy++) for (let x = 0; x < w; x++) { const q = (w - x) * 1.1 + (h - yy) + (vnoise(x * .3, yy * .3, 5) - .5) * 9; const c = d > 2 ? 54 : 24; if (q < c) o.erase(x, yy); else if (q < c + 3) o.px(x, yy, BONE); else if (q < c + 4) o.px(x, yy, VIO); }
    if (d > 2) for (let yy = 0; yy < 40; yy++) for (let x = 0; x < 20; x++) { const q = x + yy * .8 + (vnoise(x * .3, yy * .3, 2) - .5) * 6; if (q < 16) o.erase(x, yy); else if (q < 18) o.px(x, yy, BONE); }
    put(s, o, 11, 7, { ky: [0, .025, .0625, .125][d], kx: [0, 0, 0, -.06][d], sh: [3 + d, 4 + d], dim: .15 });
    const tape = (x, yy, k) => { const t = layer(20, 9); t.rect(0, 0, 20, 9, (a, b) => (a === 0 || a === 19) && b % 2 ? null : b === 1 ? BONE : Q(.66 - b * .02 - d * .06, P, .4)); if (d > 1) mould(t, 10, 5, 8, 14, 3); put(s, t, x, yy, { ky: k, line: false }); };
    if (d < 3) tape(4, 6, -.5); tape(88, 5 + d, .5); if (d < 2) { tape(4, 95, .5); if (!d) tape(88, 95, -.5); } if (d === 3) tape(46, 4, .1);
    finish(s, d);
  };

  /* --------------------------------------------------------------- RADIATOR */
  BW.props.radiator = (s, d) => {
    wallpaper(s, 26, 22, 66, [.6, .5, .4, .3][d], 1, 84);
    s.rect(0, 74, N, 11, (x, y) => Q((y < 76 ? .9 : .5) * [.8, .7, .55, .45][d] - x * .003, P, .4)); s.rect(0, 84, N, 1, BLK);
    s.rect(0, 85, N, 27, (x, y) => { const b = y === 92 || y === 102; return b ? BLK : Q([.5, .44, .38, .32][d] * (1.2 - Math.hypot((x - 50) / 80, (y - 98) / 40)) - (vnoise(x * .05, y * .8, 3) > .7 ? .14 : 0), P, .5); });
    if (d > 1) { s.blot(20, 26, 24, 24, flesh(3, .5), 4, .4); mould(s, 20, 30, 26, 50 * d, 6); }
    /* columns */
    const o = layer(), rust = [1.2, .7, .63, .57][d], iron = (t, x, y) => { const n = fbm(x * .1, y * .07, 5); return n > rust ? Q(.12 + t * .5, X, .5) : n > rust - .02 ? BLK : Q(t, P, .42); };
    for (let c = 0; c < 4; c++) { const x0 = 62 + c * 14; for (let y = 6; y < 82; y++) for (let x = x0; x < x0 + 13; x++) { const u = (x - x0 - 6) / 6.5, top = 6 + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 7, bot = 81 - (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 6; if (y < top || y > bot) continue; let t = u < -.75 ? .5 : u < -.1 ? .98 : u < .35 ? .66 : .3; if (y > 24 && y < 64 && Math.abs(u) < .22) t = 0; if (y < top + 2) t = 1; if (c > 1) t = t * .667 + .01; if (c > 2) t *= .6; o.px(x, y, iron(t, x, y)); } }
    o.rect(60, 14, 52, 5, (x, y) => iron(y < 16 ? .9 : .5, x, y)); o.rect(60, 68, 52, 6, (x, y) => iron(y < 70 ? .9 : .4, x, y)); o.rect(66, 80, 8, 9, (x) => iron(x < 69 ? .8 : .3, x, 70));
    s.tones(56, 82, 56, 14, (x, y, t) => t * .3); put(s, o, 0, 0, { sh: null });
    /* pipe up from the floor, body, union into the radiator */
    const v = layer();
    v.rect(25, 56, 10, 34, (x, y) => iron(x < 27 ? .6 : x < 30 ? 1 : x < 32 ? .55 : .22, x + 40, y)); v.rect(22, 87, 16, 4, (x, y) => iron(y < 88 ? 1 : .4, x, y));
    v.rect(22, 60, 16, 7, (x, y) => iron(x < 26 ? .7 : x < 31 ? 1 : .35, x, y)); v.rect(26, 60, 1, 7, BLK); v.rect(32, 60, 1, 7, BLK);
    v.ellipse(30, 51, 11, 10, (x, y) => iron(.98 - Math.hypot(x - 26, y - 47) * .062, x, y));
    v.rect(38, 46, 26, 10, (x, y) => iron(y < 48 ? .7 : y < 50 ? 1 : y < 53 ? .5 : .2, x, y)); v.rect(45, 42, 11, 18, (x, y) => iron(y < 47 ? .8 : y < 53 ? 1 : .34, x, y)); v.rect(45, 47, 11, 1, BLK); v.rect(45, 54, 11, 1, BLK);
    v.rect(26, 36, 8, 8, (x) => iron(x < 29 ? 1 : .4, x, 30)); v.rect(28, 28, 4, 9, x => x < 30 ? BONE : VIO);
    /* handwheel turned to face us: scalloped rim, five spokes, hub nut */
    const wx = 30, wy = 25, A = 20, Bv = 17;
    for (let y = 4; y < 50; y++) for (let x = 6; x < 56; x++) {
      const hit = (ox, oy) => { const u = (x - ox) / A, w = (y - oy) / Bv, r = Math.hypot(u, w), a = Math.atan2(w, u), e = 1 + Math.cos(a * 10) * .055; if (r > e) return 0; if (r > .72) return 1; if (r < .27) return 2; return Math.abs(Math.sin((a + .3) * 2.5)) < .3 / (r + .35) * .62 ? 3 : 0; };
      const h = hit(wx, wy), k = hit(wx + 3, wy + 3); if (!h) { if (k) v.px(x, y, k === 1 ? iron(.3, x, y) : T(0)); continue; }
      const l = (x - wx) * -.022 + (y - wy) * -.028, r = Math.hypot((x - wx) / A, (y - wy) / Bv); v.px(x, y, iron(h === 1 ? (r > .97 ? .5 : .74 + l + (r < .8 ? -.3 : 0)) : h === 2 ? .8 + l * 2 : .6 + l, x, y));
    }
    v.ellipse(wx, wy, 3.4, 3, BLK); v.rect(wx - 2, wy - 1, 4, 3, BONE); v.line(wx + 1, wy, wx + 1, wy + 1, VIO);
    put(s, v, 0, 0, { sh: [5, 5], dim: .2 });
    /* flaked paint */ if (d > 0) for (let i = 0; i < 14 * d; i++) { const x = 60 + hash(i, 1, 9) * 48, y = 12 + hash(i, 2, 9) * 64; s.rect(x, y, 2 + (i % 2), 2, d > 1 ? DRY : BLK); s.px(x, y - 1, BONE); }
    if (d > 1) for (const [x, y, l] of [[47, 60, 5], [53, 60, 9], [70, 46, 24], [84, 38, 32], [28, 67, 20]]) s.curve([[x, y], [x + 1, y + l / 2], [x, y + l]], DRY);
    /* saucer */
    const sx = 51, sy = 99; if (d > 1) s.blot(56, 102, d > 2 ? 46 : 34, d > 2 ? 9 : 7, (x, y) => Q(.44 + (vnoise(x * .1, y * .4, 3) > .6 ? .2 : 0), d > 2 ? M : V, .4), 7, .25);
    s.glow(sx + 6, sy + 5, 32, 8, -1); s.ellipse(sx, sy + 2, 17, 6, x => Q(.6 - (x - sx) * .014, P)); s.ellipse(sx, sy + 3.4, 24, 6.4, BLK); s.ellipse(sx, sy, 25, 7.4, x => Q(x < sx + 9 ? 1 : .68, P)); s.ellipse(sx, sy + .6, 21.5, 5.4, x => Q(.72 - (sx - x) * .008, P)); s.ellipse(sx, sy + 1.2, [14, 17, 20, 21.5][d], [3, 3.8, 4.6, 5.2][d], (x, y) => d > 2 ? Q(.5, X) : Q(.36, V));
    for (const r of [.4, .78]) for (let a = 0; a < 6.283; a += .05) if (hash(a * 20, r * 9) > .25) s.px(sx + 1 + Math.cos(a) * 14 * r, sy + 1.4 + Math.sin(a) * 3.4 * r, r < .5 ? BONE : VIO);
    if (d > 0) s.path([[31, 97], [34, 100], [33, 103]], BLK); 
    /* drip */
    s.ellipse(51, 61, 2, 2, BLK); s.px(51, 61, BONE); const dr = (x, y, c) => { s.ellipse(x, y, 2.6, 3.4, BLK); s.ellipse(x, y + .5, 1.6, 2, c); s.line(x, y - 3, x, y - 1, c); s.px(x - 1, y, BONE); }; dr(51, 76, d > 2 ? RED : BONE); if (d > 0) dr(51, 87, d > 2 ? RED : BONE);
    s.line(49, 94, 47, 91, BONE); s.line(54, 94, 56, 91, BONE);
    finish(s, d);
  };

  /* ------------------------------------------------------------------- KEYS */
  BW.props.keys = (s, d) => {
    wallpaper(s, 36, 30, 76, [.56, .48, .38, .28][d]);
    if (d > 1) { s.blot(74, 80, 30 + d * 4, 34, flesh(4, .5), 6, .4); mould(s, 74, 78, 34, 60 * d, 8); } else if (d) mould(s, 88, 90, 18, 50, 8);
    /* hook board */
    const b = layer(76, 17); b.rect(0, 0, 76, 17, (x, y) => Q((y < 2 ? 1 : y > 14 ? .2 : .62 - x * .003) - (vnoise(x * .07, y * .9, 4) > .62 ? .3 : 0), F, .45)); for (const x of [6, 69]) { b.ellipse(x, 8, 2.4, 2.4, BONE); b.line(x - 2, 9, x + 2, 7, BLK); } for (const x of [20, 56]) { b.ellipse(x, 9, 2, 2, BLK); if (x < 30) { b.curve([[20, 9], [20, 14], [24, 15], [25, 11]], BONE, 1.6); } }
    put(s, b, 18, 7, { sh: [3, 4], dim: .2, ky: d > 2 ? .05 : 0 });
    /* hook */
    const metal = (t, x, y) => { const n = fbm(x * .13, y * .13, 7); return n > [2, .66, .58, .52][d] ? Q(.12 + t * .52, X, .5) : Q(t, P, .42); };
    /* ring */
    const rx = 56, ry = 36, hk = () => { s.curve([[56, 14], [56, 24], [59, 27], [63, 25], [63, 20]], BLK, 6); s.curve([[56, 14], [56, 24], [59, 27], [63, 25], [63, 20]], BONE, 3); s.curve([[57, 16], [57, 24], [60, 27]], VIO, 1); };
    const key = (ax, ay, ang, bits, shape) => {
      /* local: u down the blade, v across */ const k = layer(), c = Math.cos(ang), n = Math.sin(ang);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const a = x - ax, e = y - ay, u = a * n + e * c, v = a * c - e * n; let on = false, t = .74;
        const bow = shape ? Math.hypot(u - 9, v) < 11 : Math.max(Math.abs(v) * 1.02, Math.abs(u - 9), (Math.abs(v) + Math.abs(u - 9)) * .74) < 10;
        if (bow && (shape ? Math.hypot(u - 7, v) > 4.2 : Math.hypot((u - 5) * 1.5, v) > 4.4)) { on = true; t = .86 - (v + (u - 9)) * .022; const rr = shape ? Math.hypot(u - 10, v) : 0; if (shape && rr > 6.4 && rr < 7.4) t -= .45; if (!shape && Math.max(Math.abs(v), Math.abs(u - 11)) > 5.4 && Math.max(Math.abs(v), Math.abs(u - 11)) < 6.4) t -= .4; }
        if (u >= 17 && u < 53) { const cut = bits[clamp((u - 24) / 4 | 0, 0, bits.length - 1)], hi = u < 23 ? 5.4 : u > 49 ? 4 - (u - 49) : 4.4 - (u > 24 ? cut : 0); if (v > (u > 49 ? -4 + (u - 49) : -4) && v < hi) { on = true; t = v < -2.6 ? 1 : v < .2 ? .72 : v < 1.2 ? .1 : .86; if (u < 23 && v > 4) t = .4; if (v > hi - 1.2) t = .45; } }
        if (on) k.px(x, y, metal(t - Math.max(0, x - 70) * .006, x, y));
      }
      put(s, k, 0, 0, { sh: [5, 5], dim: .15 });
    };
    /* back half of ring, keys, front half */
    const ring = (a0, a1) => { for (let a = a0; a < a1; a += .015) for (const [r, p] of [[14.6, BLK], [13.4, BONE], [12.4, VIO], [11.4, BLK]]) s.px(rx + Math.cos(a) * r, ry + 2 + Math.sin(a) * r, p === BONE && d > 1 && vnoise(a * 4, 2, 3) > .5 ? DRY : p); };
    ring(0, 6.283); hk();
    key(46, 45, -.52, [1, 3, .5, 2.4, 3.4, 1, 2], true); key(60, 48, .03, [2.6, .6, 3, 1.4, .8, 3], false);
    /* fob: clear plastic with a paper slip */
    const f = layer(24, 46); f.rect(0, 0, 24, 46, (x, y) => { const e = Math.min(x, 23 - x), c = y < 9 ? 9 - y : y > 41 ? y - 41 : 0; if (e < c * (y < 9 ? 1 : 1)) return null; if (Math.hypot(x - 11.5, y - 6) < 2.4) return null; return e < 3 || y < 12 || y > 42 ? Q(.36 + (x < 2 ? .6 : 0) - x * .004, d > 2 ? V : F, .4) : Q(1 - d * .06 - smooth(20, 60, x + y) * .3, B); });
    f.rect(2, 11, 1, 30, BONE); f.frame(3, 12, 18, 31, BLK); for (let i = 0; i < 2; i++) f.rect(5, 34 + i * 4, 14, 1, VIO);
    /* handwritten, sideways room for one word */
    if (d < 3) tiny(f, 'HOME', 5, 19, d > 1 ? VIO : BLK); else mould(f, 12, 24, 8, 40, 4); if (d > 0) f.stain(3, 12, 18, 31, V, (x, y) => vnoise(x * .2, y * .2, 5) > .9 - d * .16); if (d > 1) f.path([[3, 28], [9, 31], [14, 27], [21, 32]], BLK);
    put(s, f, 74, 46, { sh: [4, 5], dim: .15 });
    ring(5.2, 6.283 + 1.3); ring(1.6, 2.6); s.curve([[69, 43], [74, 45], [76, 51]], BLK, 4); s.curve([[69, 43], [74, 45], [76, 51]], BONE, 2);
    if (d > 1) for (const [x, y, l] of [[30, 99, 8], [58, 102, 6], [62, 60, 0]]) if (l) s.curve([[x, y], [x + 1, y + 3], [x, y + l]], DRY);
    finish(s, d);
  };

  /* ---------------------------------------------------------------- TOASTER */
  BW.props.toaster = (s, d) => {
    bg(s); table(s, 76, 40, 100, { seed: 71, amt: [.58, .52, .44, .36][d] });
    s.curve([[96, 92], [106, 94], [102, 104], [111, 108]], BLK, 4); s.curve([[96, 91], [105, 93], [101, 103], [111, 107]], VIO, 1);
    contact(s, 60, 103, 58, 10);
    /* a slice nobody came back for */
    const br = layer(), bx = 24, bw = 45, by = [9, 11, 14, 17][d];
    for (let y = by; y < 50; y++) for (let x = bx; x < bx + bw; x++) {
      const u = (x - bx - bw / 2 + .5) / (bw / 2), h = by + (Math.abs(u) > .82 ? (Math.abs(u) - .82) * 34 : 0) + Math.abs(Math.sin(u * 3.1)) * -2 + 2 + (y > by + 13 && Math.abs(u) > .93 ? 99 : 0); if (y < h) continue;
      const e = Math.min(y - h, (1 - Math.abs(u)) * 22), n = fbm(x * .16, y * .16, 4); br.px(x, y, e < 2.6 ? Q(.5 - (u > .3 ? .3 : 0), F, .4) : Q(1 - (n > .56 ? .34 : 0) - smooth(.35, 1, u) * .4 - d * .1 + (hash(x >> 1, y >> 1, 6) > .92 ? -.4 : 0), S, .5));
    }
    s.tones(0, 0, 1, 1, (x, y, t) => t); put(s, br);
    if (d > 0) mould(s, 54, 24, 10, 30 * d, 4); if (d > 1) { fuzz(s, 37, 22, 6, 4, 3, 2); if (d > 2) { fuzz(s, 55, 21, 11, 5, 7, 3); fuzz(s, 42, 30, 13, 5, 9, 2.4); } }
    const o = layer(), x0 = 8, x1 = 98, y0 = 47, y1 = 100;
    /* deck, slots */
    for (let y = 33; y < 60; y++) for (let x = x0; x <= x1; x++) { const k = (y - 33) / 14, ins = y < 47 ? lerp(11, 0, Math.pow(clamp(k), .7)) : 0; if (x < x0 + ins || x > x1 - ins) continue; o.px(x, y, Q(x < 60 ? .96 : .74 - (x - 60) * .006, P, .4)); }
    o.rect(21, 36, 65, 3, BLK); o.line(21, 39, 85, 39, VIO); o.rect(17, 41, 73, 4, BLK); o.line(17, 45, 89, 45, BONE);
    for (let y = 33; y < 42; y++) for (let x = bx; x < bx + bw; x++) if (br.has(x, y)) o.erase(x, y);
    for (let x = 19; x < 88; x += 6) if (x < bx - 1 || x > bx + bw) o.line(x, 42, x, 44, VIO);
    /* chrome side: the room, bent round it */
    const inn = (x, y) => { const rr = 9, a = x < x0 + rr ? x0 + rr - x : x > x1 - rr ? x - x1 + rr : 0, b = y < y0 + rr ? y0 + rr - y : y > y1 - 5 ? y - y1 + 5 : 0; return Math.hypot(a, b * (y > y1 - 5 ? 1.6 : 1)) <= rr; };
    const lean = [0, 1.5, 3, 5][d];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!inn(x, y)) continue;
      const u = (x - 53) / 45, sm = (vnoise(y * .7, 2, 3) - .5) * (3 + lean * 1.6), v = (y - y0) / (y1 - y0), w = v - u * u * .13 + (vnoise(x * .05, y * .08, 5) - .5) * .05;
      let t = w < .07 ? 1 : w < .14 ? .667 : w < .2 ? 1 : w < .34 ? .72 : w < .56 ? .36 : w < .59 ? .02 : w < .63 ? 1 : w < .8 ? .667 : w < .92 ? .334 : .667;
      /* somebody standing in it, pulled sideways; there is no making out who */
      const c = 64 + Math.sin(y * .15) * 3 + sm, tor = y > 80 ? Math.abs(x - c - 1) / (10 + (y - 80) * 1.1) : 9, hd = Math.hypot((x - c - 1.5) / 11, (y - 69) / 14), p = Math.hypot((x - c + 1) / 8, (y - 70) / 11.5);
      if (tor < 1) t = tor > .86 ? .2 : .04; if (hd < 1 && y < 80) t = .16;
      if (p < 1) { const z = vnoise(x * .07, y * .5, 9); t = .86 - p * .34 - (x - c) * .045 + (z - .5) * .3; if (y > 64 && y < 69) t -= .3; if (y > 76) t -= .22; }
      if (u < -.9) t = .334; else if (u < -.84) t = 1; else if (u < -.8) t = .1; else if (u > .9) t = .2; else if (u > .84) t = .667; else if (u > .8) t = .05;
      o.px(x, y, Q(t, P, .45));
    }
    /* the window, bowed */
    for (let y = 57; y < 73; y++) for (let x = 23; x < 40; x++) { const b = Math.round((x - 40) * (y - 66) * .012 + (x - 40) ** 2 * .018); o.px(x, y + b, x === 31 || y === 65 || x === 23 || y === 57 ? PLUM : BONE); }
    o.line(17, y0, 89, y0, BLK); o.line(16, y0 + 1, 84, y0 + 1, BONE);
    /* plinth, feet, lever */
    o.rect(x0 + 3, y1 + 1, x1 - x0 - 5, 3, (x, y) => y === y1 + 1 ? VIO : BLK); o.rect(17, y1 + 4, 9, 2, BLK); o.rect(80, y1 + 4, 9, 2, BLK);
    o.rect(99, 56, 3, 32, BLK); const lv = [58, 60, 66, 76][d]; o.rect(98, lv, 11, 8, BLK); o.rect(99, lv + 1, 9, 5, VIO); o.line(99, lv, 107, lv, BONE); o.line(99, lv + 3, 107, lv + 3, PLUM);
    put(s, o);
    /* crumbs, tarnish */
    const g = rng(9); for (let i = 0; i < [14, 36, 50, 60][d]; i++) { const x = 6 + g() * 98, y = 104 + g() * 5; s.px(x, y, g() > .4 ? BONE : VIO); s.px(x + 1, y + 1, BLK); if (g() > .7) s.px(x + 1, y, BONE); }
    if (d > 0) for (let i = 0; i < 60 + 45 * d * d; i++) { const x = 10 + hash(i, 1, 13) * 86, y = 49 + hash(i, 2, 13) * 48; if (vnoise(x * .09, y * .09, 4) > [0, .54, .54, .48][d]) s.rect(x, y, 1 + i % 2, 1 + (i % 3 === 0), d > 1 && i % 3 === 0 ? DRY : BLK); }
    if (d > 1) for (const [x, y, l] of [[30, 48, 18], [81, 48, 34], [76, 48, 14], [47, 48, 9]]) s.curve([[x, y], [x + 1, y + l / 2], [x, y + l]], DRY);
    if (d > 1) mould(s, 20, 94, 13, 36 * d, 5); if (d > 2) { mould(s, 86, 90, 16, 100, 7); mould(s, 78, 40, 20, 60, 8); }
    finish(s, d);
  };
})();
