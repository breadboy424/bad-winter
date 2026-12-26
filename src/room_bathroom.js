/* BAD WINTER :: room_bathroom.js
   Flat-on bathroom. Toilet / sink / buckets on the left, tub alcove on the right.
   One bare bulb over the mirror does all the work; a frosted window does the rest. */
(function () {
  const BW = globalThis.BW, { T, C, R, hash, vnoise, fbm, smooth, clamp, lerp } = BW;
  const { P, B, V, X, M, S, D } = R;
  const BK = C(0), BO = C(1), PL = C(2), VI = C(3), DR = C(4), RE = C(5);
  const k0 = T(0), t1 = T(1 / 3), t2 = T(2 / 3), t3 = T(1);
  const FLOOR = 172, DADO = 88, TX = 12;
  const ALC = 244, ALCT = 40;                       // tub alcove: left edge, top of its tiling

  /* ---------- surfaces ---------- */
  const paper = (x, y) => {
    const m = x % 14, row = (x / 14 | 0) & 1;
    if (m === 9 || m === 12) return k0;
    if (m === 10 || m === 11) return T(.6);
    const yy = (y + row * 11) % 22;                 // small sprig between the stripes
    if (yy === 6 && m === 4) return t2;
    if (yy === 7 && (m === 3 || m === 5)) return t2;
    if (yy > 7 && yy < 11 && m === 4) return k0;
    if (yy === 9 && m === 3) return k0;
    return t1;
  };
  /* how broken is a tile: 0 fine, 1 cracked, 2 gone */
  const hubs = [[262, 86, 34], [206, 130, 26], [70, 150, 20], [330, 60, 26], [150, 160, 16]];
  const broken = (tx, ty, d) => {
    const cx = tx * TX + 6, cy = DADO + ty * TX + 6;
    let q = 0; for (const h of hubs) q = Math.max(q, 1 - Math.hypot(cx - h[0], cy - h[1]) / (h[2] * (1 + d * .28)));
    const v = q * 1.15 + hash(tx, ty, 5) * .55 - [.98, .82, .64, .42][d];
    return v > .16 ? 2 : v > 0 ? 1 : 0;
  };
  function tiles(s, d) {
    const grout = [T(.12), k0, k0, k0][d];
    for (let y = ALCT; y < FLOOR; y++) for (let x = (y < DADO ? ALC : 0); x < 480; x++) {
      const tx = Math.floor(x / TX), ty = Math.floor((y - DADO) / TX), lx = x - tx * TX, ly = y - DADO - ty * TX;
      const st = broken(tx, ty, d), h = hash(tx, ty, 9);
      if (st === 2) {                               // bare plaster with the ridges of old adhesive
        const edge = lx === 0 || ly === 0;
        s.px(x, y, edge ? k0 : (ly + (lx >> 2)) % 3 === 0 ? k0 : T(d > 1 ? .36 : .3, d > 1 && h > .4 ? M : P));
        continue;
      }
      if (lx === 11 || ly === 11) { s.px(x, y, grout); continue; }
      let t = 2 / 3;
      if (h > .9) t = .6; else if (h < .08) t = .74;
      if ((lx === 1 && ly > 0 && ly < 4) || (ly === 1 && lx > 0 && lx < 4)) t = 1;
      if (ly === 10 || lx === 10) t = 1 / 3;
      let p = T(t);
      if ((tx * 3 + ty * 5) % 13 === 0) {           // the odd 1970s flower tile
        const a = Math.abs(lx - 5), b = Math.abs(ly - 5);
        if (a + b === 0) p = T(.8, X); else if (a + b < 3 && a * b === 0) p = k0; else if (a === 2 && b === 2) p = k0;
      }
      if (st === 1) {                               // hand-ish crack, one of three
        const c = h * 3 | 0;
        if (c === 0 && Math.abs(lx - ly + (ly > 5 ? 2 : 0)) === 0) p = k0;
        if (c === 1 && Math.abs(lx + (ly >> 1) - 8) === 0) p = k0;
        if (c === 2 && (ly === 4 + (lx >> 2) || (ly > 6 && lx === 7))) p = k0;
      }
      s.px(x, y, p);
    }
    // border strip along the top of the dado
    const strip = (x0, x1, y) => {
      s.rect(x0, y, x1 - x0, 6, (x, yy) => yy === y || yy === y + 5 ? k0 : yy === y + 1 ? t3 : (x % 12 === 11) ? k0 : ((x % 12) - 5) ** 2 + (yy - y - 3) ** 2 < 3 ? T(.62, X) : t2);
    };
    strip(0, ALC, DADO - 6); strip(ALC, 480, ALCT - 6);
    s.rect(ALC, ALCT - 6, 1, DADO - ALCT + 6, t3); s.rect(ALC + 1, ALCT - 6, 1, DADO - ALCT + 6, k0);
  }
  /* black mould: clumps with a scatter of dots round them */
  function mould(s, x, y, w, h, thr, seed, bias) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X_ = x + i, Y_ = y + j, b = bias ? bias(i / w, j / h) : 0, n = fbm(X_ / 9, Y_ / 9, seed, 2) + b;
      if (n > thr || (n > thr - .12 && hash(X_, Y_, seed) > .82)) s.px(X_, Y_, k0);
    }
  }
  /* damp bloom: tide line, darker inside, colour goes wrong towards the middle */
  function damp(s, cx, cy, rx, ry, seed, k) {
    for (let y = Math.max(0, Math.floor(cy - ry * 1.4)); y < cy + ry * 1.4; y++) for (let x = Math.max(0, Math.floor(cx - rx * 1.4)); x < Math.min(480, cx + rx * 1.4); x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry, r = Math.hypot(u, v) + (vnoise(x / 11, y / 11, seed) - .5) * .7 + (vnoise(x / 4, y / 4, seed + 3) - .5) * .16;
      if (r > 1) continue; const i = y * 480 + x; if (!s.ramp[i]) continue;
      if (r > .95) { s.tone[i] = 0; continue; }
      if (r > .9) { s.tone[i] *= .5; continue; }
      if (k > 1 && r < .55) { s.ramp[i] = M; s.tone[i] = lerp(.62, .3, r / .55); }
      else { s.ramp[i] = V; s.tone[i] = s.tone[i] * .7 + (r < .7 ? .22 : .06); }
    }
  }
  /* strip of wallpaper peeled down from the top, back of the paper curling over itself */
  function peel(s, x, y, w, len, d, seed = 1) {
    for (let j = 0; j < len; j++) {
      const a = Math.round((hash(j >> 1, seed) - .5) * 3), b = Math.round((hash(j >> 1, seed + 7) - .5) * 3);
      const taper = 0;
      for (let i = a + taper; i < w + b - taper; i++) {
        const e = i === a + taper || i === w + b - taper - 1;
        s.px(x + i, y + j, e ? (i < 5 ? k0 : T(.9)) : T(.3 + vnoise((x + i) / 7, (y + j) / 9, seed) * .45, V));
      }
    }
    const c = [0, .2, 2 / 3, 1, 1, 1, 2 / 3, 1 / 3, 0, 1 / 3, 1 / 3, 0], H = c.length;
    for (let j = 0; j < H; j++) { const o = j < 8 ? 2 : -1; for (let i = -o; i < w + o; i++) s.px(x + i, y + len + j + Math.round(Math.sin(i / w * 3) * 2), T(c[j])); }
    s.rect(x - 2, y + len + H + 1, w + 3, 2, k0);
  }

  /* ---------- furniture ---------- */
  function floor(s, d) {
    for (let y = FLOOR; y < 270; y++) {
      const z = (y - 105), dep = 6800 / z;           // chequered lino in one-point perspective
      for (let x = 0; x < 480; x++) {
        const u = (x - 240) * 76 / z, cu = Math.floor(u / 17), cv = Math.floor(dep / 13), lift = d > 1 && hash(cu, cv, 3) > (d > 2 ? .7 : .87);
        const on = (cu + cv) & 1; let p = on ? T(d > 2 ? .4 : .42) : k0;
        if (lift) p = on ? T(.3, M) : k0;
        const fu = u / 17 - cu; if (fu < .06) p = k0;
        s.px(x, y, p);
      }
    }
    s.rect(0, FLOOR, 480, 3, k0);
    s.rect(0, FLOOR - 5, 480, 5, (x, y) => y === FLOOR - 5 ? k0 : y === FLOOR - 4 ? t3 : t1);   // tile skirting
  }

  function toilet(s, d) {
    const o = BK;
    // cistern high on the wall
    s.rect(6, 17, 48, 28, o); s.rect(7, 18, 46, 5, t3); s.rect(7, 22, 46, 1, t1); s.rect(9, 23, 42, 20, t2);
    s.rect(9, 23, 3, 20, t3); s.rect(46, 23, 5, 20, t1); s.rect(9, 43, 42, 1, t1);
    s.sprite(['kkkkkkkkk', 'k.k.kk..k', 'kkkkkkkkk'], 25, 31, { k: t1 });      // maker's badge
    s.line(16, 45, 12, 54, o, 2); s.line(44, 45, 48, 54, o, 2); s.line(15, 45, 12, 53, t2); s.line(43, 45, 47, 53, t2);
    if (d > 0) s.path([[40, 23], [38, 28], [41, 33], [39, 42]], k0);
    // flush pipe
    s.rect(27, 45, 7, 66, o); s.rect(28, 45, 1, 66, t3); s.rect(29, 45, 2, 66, t2); s.rect(31, 45, 2, 66, t1);
    for (const y of [58, 92]) { s.rect(25, y, 11, 4, o); s.rect(26, y + 1, 9, 1, t3); }
    // lid, up
    s.ellipse(30, 122, 19, 19, o); s.ellipse(30, 122, 17.5, 17.5, t2); s.ellipse(30, 123, 14, 14, t1); s.ellipse(31, 124, 13, 13, T(.45));
    s.curve([[14, 118], [18, 109], [28, 105]], t3); 
    s.rect(18, 136, 24, 4, o); s.rect(20, 137, 4, 2, t3); s.rect(36, 137, 4, 2, t3);
    // seat + bowl
    s.ellipse(30, 144, 22, 6, o); s.ellipse(30, 143.5, 20.5, 4.6, t3); s.ellipse(30, 144, 15, 2.8, o); s.rect(20, 145, 20, 1, T(.4, d > 1 ? X : P));
    s.poly([[10, 147], [51, 147], [47, 160], [40, 167], [41, 178], [46, 183], [15, 183], [20, 178], [21, 167], [14, 160]], o);
    s.poly([[12, 149], [49, 149], [45, 159], [38, 166], [39, 178], [43, 182], [18, 182], [22, 178], [23, 166], [16, 159]], (x) => x < 18 ? t3 : x < 24 ? t3 : x < 36 ? t2 : t1);
    s.rect(11, 148, 39, 1, k0);
    s.curve([[15, 151], [18, 158], [24, 164]], t3, 2);
    if (d > 0) { s.path([[26, 150], [27, 156], [26, 163]], T(.55, X)); s.path([[38, 150], [37, 155]], T(.55, X)); }
    if (d > 1) { s.path([[33, 150], [31, 157], [34, 165], [32, 176]], k0); s.rect(22, 149, 3, 10, T(.6, X)); }
  }
  function chain(s, sway) {                          // pull chain + turned handle
    for (let y = 44; y < 92; y++) { const x = 50 + Math.round(sway * (y - 44) / 48); s.px(x, y, y & 1 ? t3 : k0); s.px(x + 1, y, k0); }
    const x = 49 + Math.round(sway);
    s.rect(x - 1, 91, 5, 12, BK); s.rect(x, 92, 3, 10, t3); s.rect(x + 2, 93, 1, 8, t1); s.rect(x, 95, 3, 1, k0); s.rect(x, 99, 3, 1, k0);
  }

  function pipes(s, d) {
    const pipe = (x, w, y0, y1) => { s.rect(x - 1, y0, w + 2, y1 - y0, BK); s.rect(x, y0, w, y1 - y0, X_ => X_ === x ? t3 : X_ === x + w - 1 ? t1 : t2); };
    pipe(64, 5, 10, 172); pipe(72, 3, 10, 172);
    for (const y of [40, 100, 158]) { s.rect(61, y, 17, 5, BK); s.rect(62, y + 1, 15, 2, t3); s.rect(62, y + 3, 15, 1, t1); s.px(63, y + 2, k0); s.px(75, y + 2, k0); }
    s.rect(62, 112, 9, 8, BK); s.rect(63, 113, 7, 6, x => x & 1 ? t3 : t1);   // hex coupling
    if (d > 0) {                                       // somebody's repair: rag and tape
      s.poly([[60, 108], [72, 107], [73, 117], [71, 126], [66, 123], [61, 127]], BK);
      s.poly([[61, 109], [71, 108], [72, 117], [70, 124], [66, 121], [62, 125]], (x, y) => (y + (x >> 1)) % 4 ? t3 : k0);
    }
    if (d > 1) { s.rect(62, 125, 2, 47, T(.62, X)); s.rect(67, 123, 2, 50, T(.62, X)); s.blot(67, 117, 4, 4, T(.6, X), 4, .5); s.rect(73, 60, 2, 40, T(.5, X)); }
  }

  function bulb(s, d) {
    s.rect(119, 0, 2, 7, BK); s.px(121, 3, t3); s.px(121, 5, t3);
    s.rect(116, 6, 9, 6, BK); s.rect(117, 7, 7, 4, x => x < 119 ? t3 : t1); s.rect(117, 9, 7, 1, k0);
    s.ellipse(120, 16, 6, 6, BK);
    s.ellipse(120, 16, 4.6, 4.8, d > 2 ? DR : BO);
    if (d > 2) { s.sprite(['r.r', 'rrr'], 119, 15, { r: RE }); s.px(118, 13, BO); }
    else if (d > 1) { s.ellipse(120, 17, 2, 2, BO); s.path([[116, 14], [118, 19]], VI); }
  }

  function cabinet(s, d) {
    const x = 84, y = 24, w = 72, h = 44;
    s.rect(x - 3, y - 3, w + 6, h + 6, BK);
    s.rect(x - 2, y - 2, w + 4, h + 4, t2); s.rect(x - 2, y - 2, w + 4, 1, t3); s.rect(x - 2, y - 2, 1, h + 4, t3); s.rect(x + w + 1, y, 1, h + 2, t1);
    s.rect(x, y, w, h, BK);
    // reflection: the door opposite, a dressing gown on its hook, the far wall
    const glass = (gx, gw) => {
      s.rect(gx, y + 1, gw, h - 2, (X_, Y_) => {
        const u = X_ - gx, v = Y_ - y;
        const streak = (u * 1.1 + v) % 38; let t = d > 2 ? .1 : 1 / 3;
        if (streak > 20 && streak < 29) t = d > 2 ? .24 : 2 / 3; if (streak === 31 || streak === 32) t = d > 2 ? .24 : 2 / 3;
        return T(t);
      });
    };
    glass(x + 1, 43); glass(x + 46, 25);
    if (d < 3) {
      s.rect(x + 9, y + 11, 20, h - 12, k0); s.rect(x + 11, y + 13, 16, h - 14, T(.16)); s.rect(x + 12, y + 15, 6, 11, k0); s.rect(x + 20, y + 15, 6, 11, k0); s.rect(x + 12, y + 29, 6, 14, k0); s.rect(x + 20, y + 29, 6, 14, k0); s.px(x + 25, y + 27, BO);
      s.poly([[x + 32, y + 12], [x + 36, y + 11], [x + 40, y + 22], [x + 39, y + 40], [x + 31, y + 40]], k0); s.px(x + 34, y + 10, t3); s.line(x + 35, y + 15, x + 36, y + 39, t1);
    }
    s.rect(x + 44, y, 2, h, BK); s.rect(x + 45, y, 1, h, t2);
    // little knobs
    s.rect(x + 40, y + 37, 3, 3, BK); s.px(x + 41, y + 38, BO); s.rect(x + 48, y + 37, 3, 3, BK); s.px(x + 49, y + 38, BO);
    if (d === 1) {                                     // fogged, one wipe of a hand through it
      const wipe = (X_, Y_) => { const u = X_ - x, v = Y_ - y, c = 25 - u * .3 + Math.sin(u / 6) * 1.6; return u > 5 && u < 39 && v > c - 5 - (hash(u >> 1, 2) > .6 ? 1 : 0) && v < c + 6; };
      const fog = (X_, Y_) => { if (wipe(X_, Y_)) return (X_ - x > 14 && X_ - x < 21) || (X_ - x > 29 && X_ - x < 34) ? k0 : T(.18); const u = X_ - x; if (u === 44 || u === 45) return null; const run = (u * 7) % 11 === 0 && Y_ - y > 28 + hash(u, 4) * 9; return run ? t1 : T(Y_ - y < 9 ? 1 : .86 - (Y_ - y) * .004, P); };
      s.rect(x + 1, y + 1, w - 2, h - 2, fog);
      s.path([[x + 53, y + 12], [x + 57, y + 9], [x + 61, y + 12], [x + 60, y + 17], [x + 55, y + 18], [x + 53, y + 15]], t1);  // a finger-drawn something, given up on
      s.rect(x + 40, y + 37, 3, 3, BK); s.px(x + 41, y + 38, BO); s.rect(x + 48, y + 37, 3, 3, BK);
    }
    if (d > 1) {                                       // cracked, silver gone black from the edges
      mould(s, x, y, w, h, .74, 31, (u, v) => .5 * Math.pow(Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2, 5));
      const cr = d > 2 ? BO : t3;
      s.path([[x + 28, y + 14], [x + 20, y + 8], [x + 12, y + 1]], cr); s.path([[x + 28, y + 14], [x + 37, y + 9], [x + 42, y + 2]], cr);
      s.path([[x + 28, y + 14], [x + 31, y + 26], [x + 27, y + 43]], cr); s.path([[x + 28, y + 14], [x + 14, y + 20], [x + 2, y + 21]], cr); s.path([[x + 31, y + 26], [x + 42, y + 31]], cr);
      s.px(x + 28, y + 13, BO);
      if (d > 2) { s.poly([[x + 29, y + 16], [x + 40, y + 12], [x + 42, y + 29], [x + 32, y + 26]], BK); s.path([[x + 1, y + 34], [x + 18, y + 30], [x + 28, y + 40]], VI); }
    }
    // glass shelf and what lives on it
    const sy = 79;
    s.tones(82, 72, 80, 10, (X_, Y_, t) => t * .35); s.tones(157, 26, 5, 48, (X_, Y_, t) => t * .35);
    s.rect(82, sy, 76, 2, t3); s.rect(82, sy + 2, 76, 1, BK); 
    const L = { k: BK, w: t3, v: t2, p: t1, r: T(.95, X), b: BO };
    if (d < 3) {
      s.sprite(['.kkkk.', '.kwpk.', 'kkkkkk', 'krrrrk', 'krwrrk', 'krrrrk', 'kkkkkk'], 87, sy - 7, L);                       // pill bottle
      s.sprite(['kkkkk', 'kwvpk', 'kwvpk', 'kkkkk', 'kwvpk', 'kwvpk', 'kkkkk'], 96, sy - 7, L);                                                       // jar
    } else s.sprite(['kkkkkkkkk', 'kvrrrvkwk', 'kvrwrvkpk', 'kkkkkkkkk'], 88, sy - 4, L);
    s.sprite(['kkkkkkkkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwwwwwwwk', 'kwkwkwkwkwkwkwkwkwwwwk', 'kwkwkwkwkwkwkwkwkwkkkk', '.k.k.k.k.k.k.k.k.k....'], 104, sy - 5, L);                 // comb
    s.curve([[106, sy - 5], [110, sy - 9 - d], [116, sy - 6], [114, sy - 2], [108, sy + 2], [107, sy + 7 + d * 2]], BK); s.curve([[109, sy - 4], [115, sy - 8 - d], [120, sy - 5], [118, sy], [121, sy + 6 + d]], BK);
    if (d > 0) s.curve([[112, sy - 4], [109, sy + 1], [112, sy + 6], [110, sy + 10 + d * 2]], t1);
    s.sprite(['.kkkkkkkkkk.', 'kvwwwwvvkkkk', 'kvwrrwvpkwpk', 'kpvvvvppkkkk', '.kkkkkkkkkk.'], 130, sy - 5, L);                                      // toothpaste, squeezed flat
    s.sprite(['.kk.', 'kwvk', 'kvpk', 'kwvk', 'kvpk', 'kkkk'], 147, sy - 6, L);
  }

  function sink(s, d) {
    const L = { k: BK, w: t3, v: t2, p: t1, r: T(1, X), R: RE, V: VI };
    // pedestal
    s.poly([[106, 126], [135, 126], [131, 148], [131, 168], [137, 179], [104, 179], [110, 168], [110, 148]], BK);
    s.poly([[108, 126], [133, 126], [129, 148], [129, 168], [134, 177], [107, 177], [112, 168], [112, 148]], x => x < 115 ? t3 : x < 118 ? t3 : x < 126 ? t2 : t1);
    s.line(112, 150, 112, 167, t3); s.rect(107, 175, 28, 1, k0);
    // basin
    s.poly([[80, 98], [161, 98], [161, 109], [155, 118], [143, 127], [98, 127], [86, 118], [80, 109]], BK);
    s.poly([[82, 106], [159, 106], [153, 116], [142, 125], [99, 125], [88, 116]], (x, y) => { const u = (x - 82) / 77, q = u + (y - 106) * .008; return q < .3 ? t3 : q < .72 ? t2 : t1; });
    s.rect(81, 99, 79, 7, t3); s.rect(81, 105, 79, 1, t2); s.rect(82, 107, 77, 1, k0);
    s.ellipse(120, 102, 27, 2.6, BK); s.rect(98, 102, 45, 2, d > 1 ? T(.4, V) : t1);
    s.curve([[88, 110], [92, 116], [101, 122]], t3, 2);
    // taps, separate, as God and the council intended
    const tap = (x, hot) => {
      s.sprite(['..kkkkkkk..', '.kwwkwwkpk.', '.kwwkwwkpk.', '..kkkkkkk..', '....kwk....', '...kkkkk...', '...kwvpk...', '...kwvpk...', '..kkwvpkk..', '..kwwvppk..', '..kkkkkkk..'], x - 5, 89, L);
      s.px(x, 91, hot ? RE : VI); s.px(x + 1, 91, hot ? RE : VI);
      s.sprite(['kkkk', 'wvpk', 'kkwk', '.kwk', '.kkk'], hot ? x + 4 : x - 8, 95, L, !hot);
    };
    tap(103, true); tap(138, false);
    // soap, worn to a sliver on its dish
    s.rect(82, 97, 14, 3, BK); s.rect(83, 98, 12, 1, t2); s.rect(84, 95, 9, 3, BK); s.rect(85, 96, 7, 1, d > 1 ? T(.6, X) : BO); s.curve([[86, 96], [90, 94], [94, 97]], BK);
    // two toothbrushes in a glass
    s.sprite(['.kkk....kkk.', '.kwkk..kkwk.', '.kwwk..kwwk.', '.kwkk..kkwk.', '..kRk..kvk..', '..kRk..kvk..', '...kRkkvk...', '..kkRkkvkk..', '..kwRRvv.k..', '..kwpRvp.k..', '..kwp.Rp.k..', '..kwpvRp.k..', '..kwvvvvvk..', '..kkkkkkkk..'], 147, 86, { ...L, R: d > 1 ? DR : RE, '.': 0 });
    // hair over the rim
    s.curve([[112, 102], [109, 105], [111, 110], [108, 114 + d * 3]], BK); if (d > 0) { s.curve([[126, 102], [129, 106], [127, 112], [130, 117 + d * 2], [127, 122 + d * 2]], BK); s.curve([[116, 103], [118, 108], [115, 113]], BK); }
    // rust weeping under the hot tap, cracks
    if (d > 0) { s.rect(108, 106, 2, 6 + d * 5, T(.7, X)); s.rect(110, 106, 1, 3 + d * 3, T(.6, X)); }
    if (d > 1) { s.path([[145, 106], [141, 112], [144, 117], [138, 125]], BK); s.path([[141, 112], [136, 114]], BK); s.rect(134, 106, 2, 14, T(.6, X)); s.path([[120, 127], [123, 140], [119, 152], [122, 170]], BK); }
    if (d > 2) { s.poly([[147, 106], [160, 106], [154, 116], [148, 120], [150, 112]], BK); s.poly([[158, 176], [166, 170], [170, 177], [162, 180]], BK); s.poly([[159, 176], [165, 171], [168, 176], [162, 178]], t2); }
  }

  function windowF(s, d) {
    const x = 178, y = 16, w = 44, h = 44;
    s.rect(x - 5, y - 5, w + 10, h + 9, BK); s.rect(x - 4, y - 4, w + 8, h + 7, t2); s.rect(x - 4, y - 4, w + 8, 1, t3); s.rect(x - 4, y - 4, 1, h + 7, t3);
    s.rect(x - 1, y - 1, w + 2, h + 2, BK);
    s.rect(x, y, w, h, (X_, Y_) => {                  // hammered glass: blurred cells of light
      const cx = X_ >> 2, cy = Y_ >> 2, e = ((X_ & 3) === 0) + ((Y_ & 3) === 3), g = 1 - Math.hypot((X_ - x - 28) / 34, (Y_ - y - 16) / 34);
      const v = g + (hash(cx, cy, 8) - .5) * .4 - e * .16, lv = [.95, .55, .3, .42][d];
      const q = v * lv * 1.5; return C(q > .72 ? 1 : q > .4 ? 3 : q > .13 ? 2 : 0);
    });
    s.rect(x, y + 13, w, 3, BK); s.rect(x, y + 14, w, 1, t2);                                          // top-hung light
    s.rect(x + 20, y + 11, 5, 3, BK); s.rect(x + 21, y + 12, 3, 1, BO);
    // sill with frost, a dead fly, a jar
    s.rect(x - 7, y + h + 3, w + 14, 5, BK); s.rect(x - 6, y + h + 4, w + 12, 2, t3); s.rect(x - 6, y + h + 6, w + 12, 1, t1);
    s.rect(x, y + h - 3, w, 3, (X_, Y_) => Y_ - y - h + 3 >= 2 - (vnoise(X_ / 5, 2, 6) * 3 | 0) ? BO : null);
    s.sprite(['kkkkkkk', 'kvvvvvk', 'kkkkkkk', '.kwpvk.', '.kwpvk.', '.kvvvk.', '.kkkkk.'], x + 2, y + h - 3, { k: BK, w: t3, v: t2, p: t1 });
    s.sprite(['k.k', 'kkk', '.k.'], x + 33, y + h + 1, { k: BK });
    if (d > 1) { s.path([[x + 43, y + 17], [x + 33, y + 25], [x + 36, y + 34], [x + 27, y + 43]], BK); s.path([[x + 33, y + 25], [x + 22, y + 22]], BK); s.line(x + 24, y + 38, x + 42, y + 18, t2, 4); s.line(x + 25, y + 41, x + 43, y + 21, BK); s.line(x + 23, y + 35, x + 41, y + 15, BK); }
  }

  function towels(s, d) {
    const y = 74 + (d > 2 ? 0 : 0);
    const rail = (yy, tilt) => { for (let i = 0; i < 64; i++) { const Y_ = yy + Math.round(i * tilt); s.rect(170 + i, Y_ - 1, 1, 4, BK); s.px(170 + i, Y_, t3); s.px(170 + i, Y_ + 1, t1); } };
    const tilt = d > 2 ? .16 : 0;
    s.rect(168, y - 3, 6, 9, BK); s.rect(169, y - 2, 4, 7, t2); s.px(170, y, BO); if (d < 3) { s.rect(230, y - 3, 6, 9, BK); s.rect(231, y - 2, 4, 7, t2); s.px(232, y, BO); } else { s.rect(230, y - 3, 6, 9, BK); s.px(232, y - 1, t1); s.px(233, y + 3, t1); }
    rail(y, tilt);
    const towel = (x, w, len, yy, fn, sag) => {
      for (let i = 0; i < w; i++) {
        const l = len + Math.round(Math.sin(i / w * Math.PI) * sag) + (d > 1 ? (hash(i >> 1, x, 3) * 5 | 0) : 0), Y0 = yy + Math.round((x + i - 170) * tilt) - 2;
        for (let j = 0; j < l; j++) s.px(x + i, Y0 + j, i === 0 || i === w - 1 || j === 0 || j === l - 1 ? BK : fn(i, j, l));
      }
    };
    towel(175, 27, d > 2 ? 46 : 40, y, (i, j, l) => {   // hers: pale, striped at the hem, thinner than it was
      const f = i % 9; if (j > l - 12 && j < l - 4 && (l - j) % 3 === 0) return d > 1 ? T(.8, X) : T(.75, X); if (j > l - 4) return (i & 1) ? k0 : t3;
      if (f === 7) return t1; if (f === 6 || f === 8) return t2; return j < 4 ? t2 : t3;
    }, 1);
    towel(205, 23, d > 2 ? 34 : 33, y, (i, j, l) => {   // mine: dark, damp, never quite dry
      const f = i % 8; if (j > l - 9 && j < l - 6) return t2; return f === 5 ? k0 : f === 2 ? t2 : t1;
    }, 2);
    if (d > 0) s.stain(176, y + 14, 26, 34, d > 1 ? V : S, (X_, Y_) => vnoise(X_ / 6, Y_ / 6, 12) > (d > 1 ? .56 : .66));
    if (d > 1) mould(s, 176, y + 22, 51, 24, .78, 14, (u, v) => v * .3);
  }

  function bucketG(s, x, y) {                          // the good one: white enamel, chipped
    s.curve([[x, y + 3], [x + 2, y - 11], [x + 14, y - 16], [x + 26, y - 11], [x + 28, y + 3]], BK, 3); s.curve([[x, y + 3], [x + 2, y - 11], [x + 14, y - 16], [x + 26, y - 11], [x + 28, y + 3]], t3);
    s.rect(x + 9, y - 18, 11, 5, BK); s.rect(x + 10, y - 17, 9, 3, T(.7, X)); s.rect(x + 10, y - 17, 9, 1, T(1, X));
    s.poly([[x - 1, y + 2], [x + 30, y + 2], [x + 26, y + 32], [x + 3, y + 32]], BK);
    s.poly([[x + 1, y + 3], [x + 28, y + 3], [x + 24, y + 31], [x + 5, y + 31]], X_ => { const u = X_ - x; return u < 6 ? t2 : u < 15 ? t3 : u < 21 ? t2 : t1; });
    s.ellipse(x + 14, y + 2, 16, 4, BK); s.ellipse(x + 14, y + 1.6, 14.4, 2.9, t3); s.ellipse(x + 14, y + 2.2, 12.4, 2, BK); s.rect(x + 5, y + 2, 13, 1, t2);
    s.rect(x + 4, y + 9, 21, 1, k0); s.poly([[x + 17, y + 18], [x + 22, y + 16], [x + 21, y + 22], [x + 18, y + 22]], BK); s.px(x + 19, y + 19, DR);
  }
  function bucketB(s, x, y, d) {                       // not that one
    s.curve([[x + 1, y + 4], [x - 2, y + 12], [x + 6, y + 19], [x + 18, y + 18], [x + 28, y + 6]], BK, 3);
    s.poly([[x, y + 2], [x + 31, y + 2], [x + 27, y + 34], [x + 4, y + 34]], BK);
    s.poly([[x + 2, y + 3], [x + 29, y + 3], [x + 25, y + 33], [x + 6, y + 33]], (X_, Y_) => { const u = X_ - x; return u < 5 ? t2 : u < 8 ? t3 : u < 16 ? t1 : k0; });
    s.ellipse(x + 15.5, y + 2, 16, 4, BK); s.ellipse(x + 15.5, y + 1.8, 14.6, 3, t2); s.ellipse(x + 15.5, y + 2.3, 12.5, 2, BK); s.rect(x + 6, y + 2, 18, 2, T(.62, X)); s.px(x + 12, y + 2, BO); s.px(x + 13, y + 2, BO);
    s.curve([[x + 1, y + 5], [x - 1, y + 13], [x + 7, y + 20], [x + 19, y + 19], [x + 30, y + 6]], t2);
    s.path([[x + 21, y + 8], [x + 19, y + 15], [x + 22, y + 22], [x + 20, y + 33]], t2);               // split down the side
    s.poly([[x + 15, y + 1], [x + 27, y], [x + 30, y + 15], [x + 24, y + 20], [x + 21, y + 13], [x + 17, y + 16]], BK);  // rag
    s.poly([[x + 16, y + 2], [x + 26, y + 1], [x + 29, y + 14], [x + 24, y + 18], [x + 21, y + 11], [x + 18, y + 14]], (X_, Y_) => d > 0 ? ((X_ + Y_ * 2) % 7 === 0 ? k0 : t2) : (X_ + (Y_ >> 2)) % 4 === 0 ? t1 : (Y_ & 3) === 0 ? T(.8, X) : t3);
    s.rect(x + 6, y + 27, 4, 6, T(.7, X));
    if (d > 0) s.poly([[x - 4, y + 34], [x + 36, y + 33], [x + 44, y + 36], [x + 20, y + 39], [x, y + 37]], (X_, Y_) => (Y_ & 1) && X_ % 9 < 3 ? t2 : BK);
  }

  function magazines(s, d) {
    const n = 5 + d;                                   // swollen: pages fan and wave
    for (let i = 0; i < n; i++) {
      const y = 178 - i * 4, x = 54 + (hash(i, 7) * 5 | 0) - (d > 1 ? i & 1 : 0), w = 25;
      for (let u = 0; u < w; u++) {
        const wv = Math.round(Math.sin(u / w * 5 + i * 2) * (.5 + d * .15));
        s.rect(x + u, y - 4 + wv, 1, 6, BK); s.px(x + u, y - 3 + wv, u === 0 ? BK : i % 3 === 1 ? T(.8, X) : t2); s.px(x + u, y - 2 + wv, (u % 5 === 3) ? k0 : t3); s.px(x + u, y - 1 + wv, t1);
      }
    }
    const y = 178 - n * 4;                             // toilet roll, on the pile because the holder's gone
    s.rect(60, y - 13, 13, 13, BK); s.rect(61, y - 11, 11, 10, x => x < 64 ? t3 : x < 69 ? t3 : t2); s.ellipse(66, y - 12, 6.4, 2.6, BK); s.ellipse(66, y - 12, 5.4, 1.8, t3); s.rect(65, y - 12, 3, 1, BK);
    s.rect(72, y - 10, 4, 12, BK); s.rect(72, y - 10, 3, 11, t3); s.px(74, y + 1, k0); s.rect(73, y - 5, 2, 1, t1);
  }

  function vent(s, d) {
    const x = 280, y = 7;
    s.rect(x, y, 26, 21, BK); s.rect(x + 1, y + 1, 24, 19, t2); s.rect(x + 1, y + 1, 24, 1, t3); s.rect(x + 1, y + 1, 1, 19, t3);
    s.ellipse(x + 13, y + 10, 8, 8, BK);
    if (d > 0) { for (let i = 0; i < 4 + d * 5; i++) { const a = x + 2 + hash(i, 1) * 22 | 0; s.rect(a, y + 19, 1, 2 + hash(i, 2) * (3 + d * 6) | 0, BK); } mould(s, x - 8, y - 4, 44, 34, .84 - d * .07, 8, (u, v) => .35 * (1 - 2 * Math.hypot(u - .5, v - .5))); s.ellipse(x + 13, y + 10, 8, 8, BK); }
  }
  function ventBlades(s, d, a) {
    const cx = 293, cy = 17;
    for (let i = 0; i < 4; i++) { const q = a + i * Math.PI / 2; for (let r = 2; r < 7; r++) { s.px(cx + Math.cos(q + r * .06) * r, cy + Math.sin(q + r * .06) * r, t2); s.px(cx + Math.cos(q + .35) * r, cy + Math.sin(q + .35) * r, t1); } }
    s.rect(cx - 1, cy - 1, 3, 3, t3);
    for (const yy of [-6, -2, 2, 6]) { const w = Math.sqrt(64 - yy * yy) | 0; s.rect(cx - w, cy + yy, w * 2 + 1, 1, BK); }
  }

  function tub(s, d) {
    const cx = 358, y = 126;
    // shadow under, feet, waste pipe
    s.poly([[262, 174], [456, 174], [462, 183], [254, 183]], BK);
    s.rect(300, 160, 6, 22, BK); s.rect(301, 160, 2, 21, t2); s.rect(303, 160, 2, 21, t1);
    const foot = (x, f) => s.sprite(['...kkkkkkkkkk.', '..kwwwwvvppkk.', '.kwwwkwvvppk..', '.kwwkwwvvpk...', '.kwwwwvvppk...', '..kwwwvppk....', '...kwwvpk.....', '...kwwvpk.....', '..kwwvppk.....', '.kwwwvvpkk....', 'kwwkwvkvppk...', 'kwkwwkvvkpk...', 'kwkwkwvkpk....', 'kkkkkkkkkk....'], x, 169, { k: BK, w: t3, v: t2, p: t1 }, f);
    // body
    const body = (g) => [[254 + g, y], [462 - g, y], [456 - g, 142], [444 - g, 158 - g], [424, 169 - g], [292, 169 - g], [272 + g, 158 - g], [260 + g, 142]];
    s.poly(body(-1), BK);
    s.poly(body(1), (X_, Y_) => {
      const v = (Y_ - y) / 43, u = (X_ - 254) / 208, q = v * 1.25 + Math.abs(u - .32) * .55; return q < .36 ? t3 : q < .82 ? t2 : q < 1.16 ? t1 : k0;
    });
    foot(270, false); foot(434, true);
    // rolled rim
    s.ellipse(cx, y, 108, 7.5, BK); s.ellipse(cx, y, 106.5, 6.4, t3); s.ellipse(cx, y - .6, 101, 4.2, BK);
    s.rect(262, y + 5, 192, 1, null);
    if (d > 1) s.ellipse(cx, y + .2, d > 2 ? 100 : 94, d > 2 ? 3.2 : 2.4, (X_, Y_) => (X_ * 3 + Y_ * 17) % 23 < 5 ? T(.6, V) : (X_ * 5 + Y_ * 29) % 61 < 4 ? T(.8) : BK);
    else s.rect(276, y + 1, 164, 1, t1);
    // rings, runs, chips
    if (d > 0) { for (const [X_, l] of [[322, 14], [325, 8], [398, 18], [280, 10]]) s.rect(X_, y + 6, d > 1 ? 2 : 1, l + d * 5, T(.7, X)); s.poly([[340, 144], [348, 142], [350, 149], [343, 150]], BK); s.px(345, 146, DR); }
    if (d > 2) for (const [X_, l] of [[296, 26], [297, 31], [298, 17], [340, 18], [341, 26], [342, 22], [376, 30], [377, 36], [412, 20]]) { s.rect(X_, y + 3, 1, l, BK); if (X_ % 3 === 2) s.rect(X_ + 1, y + 5, 1, l >> 1, t3); }   // over the rim
    // taps and shower riser
    s.rect(329, 52, 5, 66, BK); s.rect(330, 52, 1, 66, t3); s.rect(331, 52, 2, 66, t2);
    s.rect(326, 82, 11, 4, BK); s.rect(327, 83, 9, 1, t3);
    s.curve([[331, 53], [331, 46], [322, 44], [314, 48]], BK, 4); s.curve([[331, 53], [331, 46], [322, 44], [314, 48]], t3);
    s.poly([[306, 53], [313, 46], [320, 53], [320, 56], [306, 56]], BK); s.poly([[308, 53], [313, 48], [318, 53]], t2); s.rect(307, 54, 12, 1, t3);
    s.rect(318, 108, 27, 8, BK); s.rect(319, 109, 25, 3, t3); s.rect(319, 112, 25, 3, t1); s.rect(329, 115, 6, 8, BK); s.rect(330, 115, 3, 7, t3);
    for (const [X_, c] of [[319, RE], [339, VI]]) { s.rect(X_ - 1, 100, 7, 6, BK); s.rect(X_, 101, 5, 4, t3); s.rect(X_ + 2, 102, 1, 2, c); s.rect(X_ + 1, 106, 3, 3, BK); s.px(X_ + 2, 107, t3); }
    // clump of hair stuck to the tiles, as you do
    s.curve([[352, 96], [357, 92], [362, 97], [357, 103], [352, 99], [360, 94], [366, 102], [364, 112]], BK); s.curve([[355, 98], [361, 101], [358, 109]], BK);
    // bottles on the rim
    const L = { k: BK, w: t3, v: t2, p: t1, r: T(.95, X) };
    s.sprite(['...kkk...', '...kpk...', '..kkkkk..', '.kwwvvpk.', 'kwwvvvppk', 'krrrrrrrk', 'krwwrwrrk', 'krwrwwrrk', 'krrrrrrrk', 'kwvvvvppk', 'kwvvvvppk', 'kwvvvvppk', 'kkkkkkkkk'], 270, 111, L);
    if (d < 2) s.sprite(['.kkkk.', '.kwpk.', 'kkkkkk', 'kpppvk', 'kpwwpk', 'kpwppk', 'kpwwpk', 'kppppk', 'kkkkkk'], 281, 114, L);
    else s.sprite(['kkkkkkkkkkk', 'kpppppppkwk', 'kpwpwwppkpk', 'kkkkkkkkkkk'], 281, 120, L);
    s.sprite(['.kkkkkk.', 'kvkvvvkk', 'kvvvkvpk', 'kkvvvvpk', '.kkkkkk.'], 292, 118, { ...L, v: T(.8, d > 1 ? X : P) });        // sponge
  }

  /* tights hung over the shower rail to dry, some time ago */
  function tights(s, d) {
    const l = 46 + d * 2;
    s.rect(352, 29, 17, 5, BK); s.rect(353, 29, 15, 3, t1); s.rect(353, 29, 15, 1, t2);
    for (const [x, k] of [[353, 0], [361, 5]]) for (let j = 0; j < l + k; j++) {
      const w = j < 22 ? 6 : j < l + k - 8 ? 5 : 6, o = Math.round(Math.sin(j / 13 + k) * 1.4) + (j > l + k - 5 ? 2 : 0);
      s.rect(x + o - 1, 33 + j, w + 1, 1, BK); if (j < l + k - 1) { s.rect(x + o, 33 + j, w - 1, 1, (j + k) % 9 === 0 && j > 20 ? k0 : t1); s.px(x + o + 1, 33 + j, t2); }
    }
    if (d > 0) s.path([[357, 50], [356, 58], [357, 66]], BK);
  }
  /* plunger and scales, under and beside the sink */
  function under(s, d) {
    s.line(147, 136, 152, 171, BK, 3); s.line(147, 137, 152, 170, t3);
    s.poly([[146, 171], [159, 170], [162, 182], [143, 183]], BK); s.poly([[148, 172], [157, 171], [160, 180], [145, 181]], X_ => X_ < 150 ? T(1, X) : T(.62, X));
    s.poly([[82, 176], [104, 176], [107, 185], [79, 185]], BK); s.poly([[83, 177], [103, 177], [105, 182], [81, 182]], (X_, Y_) => Y_ & 1 ? t2 : t1); s.rect(80, 183, 26, 1, t3);
    s.rect(89, 177, 8, 3, BK); s.rect(90, 177, 6, 2, t3); s.px(93, 178, RE);
  }

  function curtain(s, d) {
    const ry = 30;
    s.rect(262, ry - 1, 218, 4, BK); s.rect(262, ry, 218, 1, t3); s.rect(262, ry + 1, 218, 1, t1); s.ellipse(263, ry + .5, 4, 5, BK); s.ellipse(263, ry + .5, 2.6, 3.6, t2);
    const x0 = d > 2 ? 372 : 386, x1 = 472, rings = d > 2 ? [390, 428, 470] : [388, 398, 408, 418, 428, 438, 448, 458, 468];
    const top = x => { if (d < 3) return ry + 5; let a = null, b = null; for (const r of rings) { if (r <= x) a = r; if (r > x && b === null) b = r; } if (a === null) return ry + 5 + (rings[0] - x) * 2.4; if (b === null) return ry + 5; const u = (x - a) / (b - a); return ry + 5 + Math.sin(u * Math.PI) * 24; };
    const hem = x => 162 + Math.round(Math.sin(x / 6.5) * 2) + (d > 2 && x < 402 ? (x - 402) * .3 : 0);
    for (let x = x0; x < x1; x++) {
      const y0 = Math.round(top(x)), y1 = Math.round(hem(x)), f = Math.sin(x / 3.3 + Math.sin(x / 11) * 1.4), f2 = Math.cos(x / 3.3 + Math.sin(x / 11) * 1.4);
      for (let y = y0 - 1; y <= y1; y++) {
        const v = (y - ry) / 132;
        if (y === y0 - 1 || y === y1 || x === x0 || x === x1 - 1) { s.px(x, y, BK); continue; }
        let t = f > .45 ? 1 : f > -.35 ? 2 / 3 : f > -.8 ? 1 / 3 : 0; if (y === y0) t = 1;
        // faded print: daisies in rows, swallowed by the folds
        const gx = ((x + (y / 22 | 0) * 9) % 18) - 9, gy = (y % 22) - 11, r = Math.hypot(gx, gy);
        if (r < 1.5 || (r > 3.2 && r < 4.4)) t = t === 1 ? 2 / 3 : t > .5 ? 1 / 3 : t > .2 ? 2 / 3 : 0;
        let p = T(t);
        const m = fbm(x / 7, y / 9, 21, 2) + (v - (1.12 - d * .16)) * 1.5;                              // mould climbing from the hem
        if (m > .62 || (m > .46 && hash(x, y, 4) > .72)) p = k0; else if (m > .4 && d > 0) p = T(t * .9, V);
        s.px(x, y, p);
      }
    }
    for (const r of rings) { s.frame(r - 2, ry - 3, 5, 9, BK); s.rect(r - 1, ry - 2, 1, 7, t3); s.rect(r + 1, ry - 2, 1, 7, t1); s.px(r, ry - 3, t3); s.px(r, ry + 5, t3); }
    if (d > 2) for (const r of [404, 411, 446, 455]) { s.rect(r - 1, ry - 2, 1, 7, t2); s.px(r, ry + 5, t2); }
    if (d > 1) s.poly([[430, 92], [436, 84], [438, 104], [433, 120]], BK);
  }

  function basket(s, d) {
    const x = 442, y = 142;
    s.poly([[x, y], [480, y], [480, 187], [x + 5, 187]], BK);
    for (let j = 1; j < 44; j++) for (let i = 0; i < 38; i++) {
      const L = j * .11 | 0; if (i <= L + 1) continue; const a = i >> 2, b = j >> 2, e = (i & 3) === 3 || (j & 3) === 3;
      s.px(x + i, y + j, e ? BK : (a + b) & 1 ? ((j & 3) === 0 ? t3 : t2) : t1);
    }
    s.rect(x - 1, y - 1, 40, 5, BK); s.rect(x, y, 40, 2, X_ => X_ % 6 < 4 ? t3 : t1);
    // what's in it, not all of it
    s.blot(464, y - 5, 18, 8 + d, BK, 3, .3); s.blot(464, y - 4, 16, 6.5 + d, (X_, Y_) => (X_ + Y_ * 2) % 9 < 2 ? k0 : Y_ < y - 7 ? t2 : t1, 3, .3);
    s.poly([[450, y - 6], [460, y - 10], [462, y + 4], [456, y + 15], [450, y + 13]], BK); s.poly([[451, y - 5], [459, y - 8], [461, y + 4], [456, y + 13], [451, y + 11]], X_ => X_ < 454 ? t3 : t2);   // sock
    if (d > 1) { s.rect(446, 184, 34, 3, BK); s.poly([[430, 184], [440, 180], [450, 186], [434, 188]], BK); s.poly([[432, 184], [440, 181], [448, 185], [435, 187]], T(.8, X)); }
  }

  function mat(s, d) {
    const y = 185, sk = d > 1 ? 7 : 0;
    s.poly([[236 + sk, y], [308, y - sk * .4], [314, y + 14], [226, y + 14]], BK);
    s.poly([[238 + sk, y + 1], [306, y + 1], [311, y + 13], [229, y + 13]], (X_, Y_) => { const e = Y_ < y + 3 || Y_ > y + 10; return (X_ + Y_ * 3) % 5 === 0 ? k0 : e ? t2 : d > 0 && vnoise(X_ / 8, Y_ / 5, 2) > .55 ? t1 : t3; });
    for (let X_ = 226; X_ < 316; X_ += 3) s.rect(X_, y + 14, 1, 2, t2);
  }

  /* Hold large areas on flat tones so dither only appears where the light actually turns, and let the
     lit edge of an object survive in the dark as a plum line. */
  function crisp(s, room, d) {
    const L = new BW.Light(480, 270, 1); room.light(L, d);
    const { tone, ramp, hard } = s, old = tone.slice(), hard2 = d > 1 ? .333 : 0;
    for (let i = 0; i < tone.length; i++) {
      if (hard[i] !== 255 || ramp[i] === 0) continue;
      const n = BW.RAMPS[ramp[i]].length - 1, l = L.v[i] || .001; let v = clamp(old[i] * l) * n, b = Math.floor(v), f = v - b;
      f = clamp((f - .5) * 2.7 + .5); v = (b + f) / n;
      if (hard2 && old[i] >= .93 && v < hard2 && i > 480) {
        const a = i - 1, u = i - 480; if ((hard[a] === 0 || (hard[a] === 255 && old[a] < .1)) || (hard[u] === 0 || (hard[u] === 255 && old[u] < .1))) v = hard2;
      }
      tone[i] = v / l;
    }
  }

  /* ---------- decay-only wreckage ---------- */
  function ruin(s, d) {
    if (!d) return;
    // shed tiles on the floor, only where there are gaps above
    const shard = (x, y, w, f) => { s.poly([[x, y], [x + w, y - 2], [x + w + 1, y + 2], [x + 2, y + 4]], BK); s.poly([[x + 1, y], [x + w - 1, y - 1], [x + w - 1, y + 1], [x + 3, y + 3]], f); };
    const q = [[240, 180, 8], [247, 184, 5], [156, 183, 7], [80, 184, 6], [236, 186, 4], [148, 186, 5], [170, 189, 9], [318, 190, 8], [52, 187, 6]];
    for (let i = 0; i < d * 3; i++) shard(q[i][0], q[i][1], q[i][2], i % 3 ? t3 : t2);
    if (d > 1) s.poly([[96, 186], [150, 183], [196, 187], [240, 194], [180, 199], [108, 196]], (x, y) => (y % 4 === 1 && (x + y * 5) % 31 < 9) ? t2 : BK);   // standing water
  }

  BW.rooms.bathroom = {
    name: 'BATHROOM',
    maraX: 340,
    spots: {
      mirror: [81, 22, 78, 50],
      sink: [80, 89, 82, 90],
      towels: [168, 70, 68, 48],
      bucket: [164, 135, 72, 50],
      tiles: [246, 66, 50, 42],
      tub: [250, 109, 190, 73],
    },

    paint(s, d) {
      s.rect(0, 0, 480, DADO, paper);
      tiles(s, d);
      // ceiling and its cornice
      s.rect(0, 0, 480, 7, (x, y) => y === 6 ? t2 : k0); s.rect(0, 7, 480, 1, t1); s.rect(0, 8, 480, 2, k0);
      if (d > 0) damp(s, 46, 78, 30, 22, 5, d);
      if (d > 0) damp(s, 236, 6, 34 + d * 16, 14 + d * 14, 9, d);
      if (d > 1) { damp(s, 74, 20, 60, 34, 14, d); damp(s, 420, 40, 80, 50, 24, d); damp(s, 230, 128, 50, 40, 29, d); }
      if (d > 2) damp(s, 160, 40, 70, 60, 44, d);
      if (d > 0) mould(s, 0, 8, 243, 24, .9 - d * .09, 3, (u, v) => (1 - v) * .3);
      if (d > 0) mould(s, 0, 140, 480, 32, 1.02 - d * .1, 6, (u, v) => v * .42);
      if (d > 1) { peel(s, 157, 12, 11, 34, d, 3); peel(s, 58, 12, 9, 22, d, 5); }
      if (d > 2) { peel(s, 0, 12, 7, 62, d, 7); peel(s, 226, 24, 13, 30, d, 9); peel(s, 157, 58, 9, 12, d, 6); }
      floor(s, d);
      windowF(s, d);
      pipes(s, d);
      toilet(s, d);
      vent(s, d); 
      bulb(s, d);
      cabinet(s, d);
      towels(s, d);
      tub(s, d);
      tights(s, d);
      curtain(s, d);
      // contact shadows
      s.glow(120, 180, 34, 6, -.6); s.glow(30, 184, 30, 5, -.6); s.glow(200, 186, 44, 6, -.6);
      under(s, d);
      sink(s, d);
      magazines(s, d);
      bucketG(s, 167, 151);
      bucketB(s, 201, 149, d);
      mat(s, d);
      ruin(s, d);
      basket(s, d);
      crisp(s, this, d);
    },

    animate(s, d, t) {
      const TAU = Math.PI * 2;
      ventBlades(s, d, d < 2 ? t * (d ? 1.6 : 5) : .4);
      chain(s, d < 3 ? Math.sin(t * 1.3) * .8 : 3);
      // snow, a blur behind hammered glass
      for (let i = 0; i < 9; i++) {
        const x = 179 + ((hash(i, 1) * 40 + Math.sin(t * .7 + i) * 3) | 0), q = (hash(i, 2) + t * (.09 + hash(i, 3) * .06)) % 1, y = 17 + (q * 39 | 0);
        if (y < 27 || y > 31) { s.rect(x, y, 2, 2, C(d < 1 ? 1 : i & 1 ? 3 : 2)); }
      }
      // hot tap: the washer went years ago
      const q = (t % 1.7) / 1.7;
      if (q > .55 && q < .72) s.rect(109, 100, 1, 1, BO); else if (q >= .72 && q < .8) s.px(109, 102, BO);
      // bulb
      const f = hash(t * 14 | 0, 5);
      if (d === 2 && f > .93) { s.ellipse(120, 16, 4.6, 4.8, VI); s.path([[118, 17], [119, 14], [121, 14], [122, 17]], BO); }
      if (d === 3 && f > .8) { s.ellipse(120, 16, 4.6, 4.8, PL); s.sprite(['r.r', 'rrr'], 119, 15, { r: f > .9 ? BO : DR }); }
      if (d === 1) {
        // the hot water running: a rope of it, and steam coming up over the glass
        for (let y = 98; y < 103; y++) s.px(109, y, (y + (t * 20 | 0)) & 1 ? BO : VI);
        for (let i = 0; i < 7; i++) {
          const a = (t * .16 + i / 7) % 1, y0 = 98 - a * 84, w = 6 + a * 17, x0 = 112 + Math.sin(a * 6 + i * 2.1) * (4 + a * 15) + (i % 3 - 1) * 9, k = Math.sin(a * Math.PI) * .5;
          for (let y = Math.max(2, y0 - w * .6 | 0); y < y0 + w * .6; y++) for (let x = x0 - w | 0; x < x0 + w; x++) {
            const r = Math.hypot((x - x0) / w, (y - y0) / (w * .6)); if (r < 1 && (1 - r) * k * 1.5 > BW.bayer(x, y)) s.px(x, y, BO);
          }
        }
        for (let i = 0; i < 4; i++) { const x = 90 + i * 17, a = (t * .07 + hash(i, 6)) % 1, y = 50 + (a * 17 | 0); s.rect(x, 48, 1, y - 48, t1); s.px(x, y, BK); }
      }
      if (d > 1) {                                     // ceiling drip into the tub, and what it does to the surface
        const c = (t % 2.6) / 2.6, y = c < .3 ? 8 : 8 + Math.pow((c - .3) / .22, 2) * 115;
        if (y < 122) s.rect(292, y | 0, 1, c < .3 ? 1 + (c * 8 | 0) : 3, d > 2 ? BO : VI);
        else { const g = (c - .52) / .48, w = 2 + g * 22 | 0; if (g < .75) for (const e of [-1, 1]) { s.rect(292 + e * w - 1, 126, 3, 1, d > 2 ? BO : VI); s.px(292 + e * (w >> 1), 125, VI); } }
      }
      if (d === 3) for (let i = 0; i < 6; i++) { const x = 270 + i * 9 + Math.sin(t * TAU / 6 + i) * 3; s.rect(x | 0, 125 + (i & 1), 4, 1, i % 3 ? VI : PL); }
    },

    light(L, d) {
      L.ambient([.82, .5, .1, .03][d]);
      if (d === 2) L.point(330, 110, 150, 90, .62);
      L.point(120, 30, [230, 230, 235, 140][d], [150, 210, 210, 130][d], [.62, .95, 1.15, .95][d]);
      L.point(200, 40, [150, 90, 70, 60][d], [130, 80, 70, 70][d], [.12, .15, .3, .5][d]);
      L.mul((x, y) => y < 190 ? 1 : 1 - (y - 190) / 80 * .55);
      if (d > 2) {                                     // hall light through a door left ajar behind us
        const v = L.v;
        for (let y = 0; y < 270; y++) {
          const a = 205 - (y > 172 ? (y - 172) * .5 : 0) + (172 - y) * .03, b = 316 - (172 - y) * .06 + (y > 172 ? (y - 172) * .35 : 0);
          const fy = smooth(22, 70, y) * (1 - smooth(200, 262, y) * .6);
          for (let x = 180; x < 380; x++) v[y * 480 + x] += .98 * fy * smooth(a - 3, a + 3, x) * (1 - smooth(b - 4, b + 4, x));
        }
      }
    }
  };
})();
