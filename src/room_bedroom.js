/* BAD WINTER :: room_bedroom.js
   Bed along the back wall, head to the right. The window is in the left-hand wall, so the
   streetlight comes through the blinds sideways and lands on the wardrobe, the wall and the bed.
   At decay 3 that is the only light there is. */
(function () {
  const BW = globalThis.BW, { T, C, R, hash, vnoise, fbm, smooth, clamp, lerp } = BW;
  const { P, V, X, M, S } = R;
  const BK = C(0), BO = C(1), PL = C(2), VI = C(3), DR = C(4), RE = C(5);
  const k0 = T(0), t1 = T(1 / 3), t2 = T(2 / 3), t3 = T(1);
  const W = 480, CORNER = 104, CEIL = 14, FLOOR = 168, VX = 240, VY = 105;
  const LEG = { k: BK, w: t3, v: t2, p: t1, r: T(1, X), d: T(.62, X), b: BO, R: RE, D: DR, V: VI };
  // the left wall in perspective: top and bottom of the wall at column x
  const top = x => VY - (VX - x) * .669, bot = x => VY + (VX - x) * .463;
  const wy = (x, h) => top(x) + (bot(x) - top(x)) * h;
  const depth = x => 136 / (VX - x);                    // 1 at the corner, .567 at the left edge of frame

  const paper = (x, y) => {
    const m = ((x % 14) + 14) % 14, row = Math.floor(x / 14) & 1;
    if (m === 9 || m === 12) return k0;
    if (m === 10 || m === 11) return T(.6);
    const yy = (((y + row * 11) % 22) + 22) % 22;
    if (yy === 6 && m === 4) return t2;
    if (yy === 7 && (m === 3 || m === 5)) return t2;
    if (yy > 7 && yy < 11 && m === 4) return k0;
    if (yy === 9 && m === 3) return k0;
    return t1;
  };

  /* ---------- the light, shared by light(), paint() and animate() ---------- */
  const SLX = 116, SLR = 432, SLN = 12;
  const slatPos = (x, y) => {                            // which slat gap does this pixel see the lamp through
    const near = x < 158 ? 5 : 0;
    let a = (y + near - 12 - (x - 158) * .17) / (8.6 + (x - 158) * .015);
    if (y > 128 && x > 200) a += (vnoise(x / 13, y / 9, 3) - .5) * (x > 350 ? .5 : .9) + .35;             // bends over the bedding
    return a;
  };
  const slat = (x, y) => {
    let a = slatPos(x, y), n = Math.floor(a); if (n < 0 || n >= (x < 158 ? 16 : SLN)) return 0;
    let f = a - n;
    if (n === 7) f += (x - 270) * .0022;                 // hangs by one cord
    let on = f > .06 && f < .54;
    if (n === 3) on = f > .06;                           // slat 3 is gone altogether
    if (n === 8 && x > 300 && x < 348) on = f > .3 && f < .7;                            // bent
    if (n === 10 && x > 330) on = false;
    if (Math.abs(x - 236 - y * .12) < 1.6 || Math.abs(x - 344 - y * .12) < 1.2) on = false;   // ladder cords
    return on ? smooth(SLX, SLX + 5, x) * (1 - smooth(SLR - 26, SLR, x + y * .1)) * (1 - .3 * smooth(270, 430, x)) : 0;
  };

  /* ---------- damage ---------- */
  function mould(s, x, y, w, h, thr, seed, bias) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X_ = x + i, Y_ = y + j, n = fbm(X_ / 9, Y_ / 9, seed, 2) + (bias ? bias(i / w, j / h) : 0);
      if (n > thr || (n > thr - .12 && hash(X_, Y_, seed) > .82)) s.px(X_, Y_, k0);
    }
  }
  function damp(s, cx, cy, rx, ry, seed) {
    for (let y = Math.max(0, cy - ry * 1.4 | 0); y < cy + ry * 1.4; y++) for (let x = Math.max(0, cx - rx * 1.4 | 0); x < Math.min(W, cx + rx * 1.4); x++) {
      const r = Math.hypot((x - cx) / rx, (y - cy) / ry) + (vnoise(x / 11, y / 11, seed) - .5) * .7 + (vnoise(x / 4, y / 4, seed + 3) - .5) * .16;
      if (r > 1) continue; const i = y * W + x;
      if (r > .95) s.tone[i] = 0; else if (r > .9) s.tone[i] *= .5; else { s.ramp[i] = V; s.tone[i] = s.tone[i] * .7 + (r < .7 ? .22 : .06); }
    }
  }
  function peel(s, x, y, w, len, seed) {
    for (let j = 0; j < len; j++) {
      const a = Math.round((hash(j >> 1, seed) - .5) * 3), b = Math.round((hash(j >> 1, seed + 7) - .5) * 3), tp = 0;
      for (let i = a + tp; i < w + b - tp; i++) {
        const l = i === a + tp, r = i === w + b - tp - 1;
        s.px(x + i, y + j, l ? k0 : r ? t3 : T(.45 + vnoise((x + i) / 7, (y + j) / 9, seed) * .5, V));
      }
    }
    const c = [0, .2, 2 / 3, 1, 1, 1, 2 / 3, 1 / 3, 0, 1 / 3, 1 / 3, 0], H = c.length;
    for (let j = 0; j < H; j++) { const o = j < 8 ? 2 : -1; for (let i = -o; i < w + o; i++) s.px(x + i, y + len + j + Math.round(Math.sin(i / w * 3) * 2), T(c[j])); }
    s.rect(x - 2, y + len + H + 1, w + 3, 2, k0);
  }

  /* THE WALL. A tide mark, then a stain, then something with a shape. */
  const BX = 262, BY = 68;
  function bruise(s, d) {
    const rx = [34, 56, 88, 128][d], ry = [20, 32, 46, 60][d];
    const x0 = Math.max(158, BX - rx * 1.35 | 0), x1 = Math.min(430, BX + rx * 1.35), y0 = Math.max(CEIL + 2, BY - ry * 1.35 | 0), y1 = Math.min(140, BY + ry * 1.35);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * W + x, u = (x - BX) / rx, v = (y - BY) / ry;
      const w = (vnoise(x / 26, y / 24, 40) - .5) * .48 + (d < 2 ? (vnoise(x / 7, y / 7, 41) - .5) * .16 : (vnoise(x / 9, y / 9, 41) - .5) * .1), r = Math.hypot(u, v) + w;
      if (r > 1) { if (d > 1 && r < 1.12) s.tone[i] *= .4; continue; }
      if (d === 0) {                                     // yellowed: the paper goes pale, the pattern stays
        if (r > .9) s.tone[i] = hash(x, y, 2) > .3 ? 2 / 3 : s.tone[i]; else if (r > .82) s.tone[i] *= .55; else if (s.tone[i] > .3 && s.tone[i] < .5) { s.ramp[i] = S; s.tone[i] = .5; }
        continue;
      }
      const ring = r > .95 ? 0 : r > .9 ? .95 : null, pat = s.tone[i];
      if (ring !== null) { s.ramp[i] = V; s.tone[i] = ring; continue; }
      // swollen: lit from the left, falls away on the right
      const bulge = clamp(.62 - u * .34 - v * .16 + (vnoise(x / 11, y / 13, 44) - .5) * .4);
      if (d === 1) { if (r < .4) { s.ramp[i] = V; s.tone[i] = pat < .05 ? 0 : .5; } else { s.ramp[i] = V; s.tone[i] = pat < .05 ? 0 : r > .62 ? .5 : 1; } continue; }
      const core = d === 3 ? .56 : .5, clot = d === 3 ? .27 : .2, m2 = fbm(x / 15, y / 12, 47, 2);
      if (r < clot) { s.ramp[i] = X; s.tone[i] = m2 > .56 ? 0 : .5; }
      else if (r < core) {                               // the meat of it: mostly dried, wet only where it bulges
        const q = (r - clot) / (core - clot); s.ramp[i] = M; s.tone[i] = q > .82 ? 1 / 3 : bulge > .66 && q < .6 ? 1 : bulge < .42 && m2 < .5 ? 1 / 3 : 2 / 3;
      } else {                                           // purple halo in uneven bands, then the green-yellow edge we have no colour for
        const q = (r - core) / (.9 - core), z = q + (vnoise(x / 24, y / 20, 49) - .5) * .4; s.ramp[i] = V;
        s.tone[i] = z < .16 ? .5 : z < .5 ? 1 : z < .68 ? .5 : clamp(pat < .05 ? 0 : 1);
      }
      if (Math.abs(r - core) < .012) s.tone[i] = 0;
    }
    if (d < 2) return;
    // vessels
    const ve = (pts, th) => s.curve(pts, T(.95, X), th);
    ve([[214, 64], [196, 58], [184, 66], [172, 62]], 1); ve([[196, 58], [190, 46], [180, 42]], 1); ve([[300, 84], [318, 92], [330, 88], [344, 96]], 1); ve([[318, 92], [322, 106], [332, 112]], 1); ve([[250, 40], [246, 28], [252, 20]], 1); ve([[290, 48], [306, 40], [312, 28]], 1);
    if (d > 2) { ve([[208, 92], [196, 104], [198, 118]], 1); ve([[344, 96], [360, 94], [372, 102]], 1); ve([[270, 100], [276, 114], [270, 124]], 1); }
    // where the paper has split over the swelling: lips of pale backing, dark inside
    const split = (pts, w) => { s.curve(pts, t3, q => 3 + w * Math.sin(q * Math.PI) + 1.6); s.curve(pts, BK, q => 1.4 + w * Math.sin(q * Math.PI)); s.curve(pts.map(q => [q[0], q[1] + 1]), T(.55, X), q => w * Math.sin(q * Math.PI) - 1.4); };
    split([[236, 52], [246, 62], [250, 78], [260, 92]], d > 2 ? 5 : 2);
    if (d > 2) { split([[292, 58], [304, 66], [308, 80]], 4); split([[196, 78], [206, 84], [212, 96]], 2.5); }
    // flakes of paper still holding on by an edge
    const flake = (x, y, w, h, f) => { s.poly([[x - 1, y - 1], [x + w + 1, y - 1], [x + w * .8, y + h + 2], [x + w * .2, y + h]], BK); s.poly([[x, y], [x + w, y], [x + w * .75, y + h], [x + w * .25, y + h - 2]], (X_, Y_) => f ? paper(X_, Y_) : Y_ > y + h - 4 ? t3 : t2); };
    flake(216, 30, 14, 16, 1); flake(312, 104, 12, 10, 0);
    if (d > 2) { flake(176, 86, 12, 15, 1); flake(330, 62, 13, 18, 1); }
  }

  /* ---------- shell of the room ---------- */
  function shell(s, d) {
    s.rect(0, 0, W, 270, (x, y) => {
      if (x < CORNER && (y < top(x) || y > bot(x))) return k0;
      if (x < CORNER) { const p = paper(Math.floor(depth(x) * 170), Math.floor((y - top(x)) / (bot(x) - top(x)) * 170)); return T(p.t * .8); }
      return y < CEIL ? k0 : paper(x, y);
    });
    // ceiling: cornice, cracks
    s.rect(CORNER, CEIL - 3, W - CORNER, 1, t2); s.rect(CORNER, CEIL - 2, W - CORNER, 2, k0); s.rect(CORNER, CEIL, W - CORNER, 2, (x, y) => y === CEIL ? t1 : k0);
    s.line(CORNER, CEIL - 3, 82, top(82) - 3, t2); s.path([[330, 0], [322, 4], [326, 8], [318, 12]], t1);
    // corner
    s.rect(CORNER - 1, CEIL, 2, FLOOR - CEIL, k0); s.rect(CORNER + 1, CEIL, 1, FLOOR - CEIL, t2);
    // floorboards running away from us
    for (let y = FLOOR; y < 270; y++) for (let x = 0; x < W; x++) {
      if (x < CORNER && y < bot(x)) continue;
      const z = y - VY, sag = d > 2 ? Math.exp(-(((x - 126) / 40) ** 2) - (((y - 186) / 11) ** 2)) * 10 : 0, u = (x - VX) * 63 / (z + sag), n = Math.floor(u / 11), fu = u / 11 - n, dep = 6800 / (z + sag);
      const j = (dep + hash(n, 1) * 60) % 46;
      let p = t1; const q = hash(n, Math.floor((dep + hash(n, 1) * 60) / 46), 5);
      if (fu < .1) p = k0; else if (j < 1.1) p = k0; else if (fu < .2) p = T(.5); else if (q > .7) p = T(.2);
      else if (Math.abs(fu - .5 - Math.sin(dep / 5 + n) * .12) < .05 && q > .3) p = T(.12);
      if (d > 1 && hash(n, 77) > (d > 2 ? .82 : .93)) p = fu > .84 ? t2 : k0;                 // boards lifted or gone
      if (sag > 1) p = fu < .16 + sag * .02 ? k0 : sag > 6 ? k0 : T(sag > 3.4 ? .28 : .6);
      s.px(x, y, p);
    }
    // skirting
    s.rect(CORNER, FLOOR - 9, W - CORNER, 9, (x, y) => y === FLOOR - 9 ? k0 : y === FLOOR - 8 ? t3 : y === FLOOR - 4 ? k0 : y > FLOOR - 2 ? k0 : t2);
    for (let x = 0; x < CORNER; x++) { const b = bot(x), h = (b - top(x)) * .055; for (let y = Math.floor(b - h); y < b + 1; y++) s.px(x, y, y < b - h + 1 ? t2 : y > b - 1 ? k0 : t1); }
    s.rect(CORNER, FLOOR, W - CORNER, 2, k0);
  }

  function windowSide(s, d) {
    const x0 = 20, x1 = 86, h0 = .27, h1 = .605, N = 13;
    const quad = (a, b, c, e, p) => s.poly([[a, wy(a, c)], [b, wy(b, c)], [b, wy(b, e)], [a, wy(a, e)]], p);
    quad(x0 - 7, x1 + 6, h0 - .035, h1 + .02, BK); quad(x0 - 5, x1 + 4, h0 - .027, h1 + .012, t2); quad(x0 - 5, x1 + 4, h0 - .027, h0 - .018, t3); s.poly([[x1 + 2, wy(x1 + 2, h0)], [x1 + 4, wy(x1 + 4, h0)], [x1 + 4, wy(x1 + 4, h1)], [x1 + 2, wy(x1 + 2, h1)]], t1);
    const d0 = depth(x0), d1 = depth(x1);
    for (let x = x0; x <= x1; x++) for (let y = Math.ceil(wy(x, h0)); y <= wy(x, h1); y++) {
      const h = (y - wy(x, h0)) / (wy(x, h1) - wy(x, h0)), u = (depth(x) - d0) / (d1 - d0);
      let a = h * N, n = Math.floor(a), f = a - n;
      // the night outside: a lamp post level with the glass
      const g = 1 - Math.hypot((u - .62) * 1.3, (h - .3) * 1.5), sky = d === 3 ? BO : d === 2 ? (g > .42 ? BO : VI) : d === 1 ? (g > .72 ? BO : g > .2 ? VI : PL) : (g > .86 ? BO : h > .74 ? PL : VI);
      let sl = f < (d > 1 ? .5 : .58);
      if (n === 4) sl = d < 1 ? sl : d === 1 ? sl && u < .55 : false;                            // the missing slat
      if (n === 8 && d > 0) { const q = a - 8 - (d > 1 ? u * 1.5 : u * .5); sl = q > 0 && q < .5; }   // hangs from one cord
      if (n === 9 && d > 1) { const q = a - 8 - u * 1.5; sl = f < .5 || (q > 0 && q < .5); }
      if (n === 10 && d > 0) sl = f + Math.max(0, .5 - Math.abs(u - .6) * 3) * .8 < .58;                // bent where someone looks out
      if (n === 0) sl = true;
      const cord = Math.abs(u - .22) < .012 || Math.abs(u - .8) < .012;
      s.px(x, y, sl ? (n === 0 ? (f < .5 ? t2 : BK) : f < .17 ? (d > 1 ? VI : t3) : d > 1 ? BK : f < .42 ? t2 : t1) : cord ? BK : sky);
    }
    // glazing bar behind, sill in front, pull cord
    for (let y = Math.ceil(wy(57, h0 + .02)); y < wy(57, h1); y++) if ((s.hard[y * W + 57] !== 255 && s.hard[y * W + 57] !== 0)) s.rect(56, y, 3, 1, BK);
    s.poly([[x0 - 9, wy(x0 - 9, h1 + .005)], [x1 + 7, wy(x1 + 7, h1 + .005)], [x1 + 10, wy(x1 + 7, h1 + .03)], [x0 - 5, wy(x0 - 9, h1 + .035)]], BK);
    s.line(x0 - 8, wy(x0 - 8, h1 + .012), x1 + 8, wy(x1 + 7, h1 + .012), t3); s.line(x0 - 7, wy(x0 - 8, h1 + .02), x1 + 8, wy(x1 + 7, h1 + .02), t2);
    s.line(30, wy(30, h0), 31, 124, BK); s.line(29, wy(29, h0), 30, 122, t2); s.rect(28, 121, 5, 7, BK); s.rect(29, 122, 3, 5, t3);
    // curtains nobody draws: near one is mostly shadow
    const cur = (a, b, e) => { for (let x = a; x < b; x++) for (let y = Math.max(0, Math.floor(wy(clamp(x, 0, 103), .2))); y < wy(clamp(x, 0, 103), e); y++) { const f = Math.sin(x / 1.9 + Math.sin(y / 40) * .8); s.px(x, y, x === b - 1 || x === a ? BK : f > .55 ? (d > 1 ? t1 : t2) : f > -.2 ? T(.3) : k0); } };
    cur(0, 14, .66); cur(91, 101, .63);
    for (let x = 0; x < 103; x++) { const y = Math.round(wy(x, .2)); s.rect(x, y - 1, 1, 4, BK); s.px(x, y, t3); s.px(x, y + 1, t1); }
    s.ellipse(102, wy(102, .2), 2, 3, t2);
    // on the sill: ashtray, a dead plant cutting in a jar
    s.sprite(['..k.k....', '.k.kk.k..', '..kkkk...', '...kk....', '.kkkkkk..', '.kwvvpk..', '.kwvvpk..', '.kwppvk..', '.kkkkkk..'], 66, 99, LEG);
  }

  function radiator(s, d) {
    const x0 = 18, x1 = 88, n = 11, a = depth(x0), b = depth(x1), h0 = .68, h1 = .935;
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      const u = clamp((depth(x) - a) / (b - a)) * n, k = Math.min(n - 1, Math.floor(u)), f = u - k, r = Math.abs(f - .5) * 2, cap = r * r * r * .05;
      const y0 = wy(x, h0 + cap), y1 = wy(x, h1 - cap * .6), foot = (k === 0 || k === n - 1 || k === 5) && r < .6;
      for (let y = Math.floor(y0) - 1; y <= wy(x, foot ? .992 : h1) + 1; y++) {
        const h = (y - top(x)) / (bot(x) - top(x));
        let p; if (y < y0 || y > y1 && !foot || x < x0 || x > x1) p = BK; else if (y > y1) p = f < .4 ? t2 : k0;
        else {
          p = f < .12 || f > .9 ? BK : f < .32 ? t3 : f < .62 ? t2 : t1;
          if (h > h0 + .045 && h < h1 - .045 && f > .42 && f < .62) p = BK;                      // the slot down each casting
          if (h < h0 + .022 && f > .15 && f < .85) p = t3;
          if (h > h1 - .035 && f > .3) p = t1;
          if (d > 0 && vnoise(x / 3, y / 6, 7) > .93 - d * .09 && f > .12 && f < .9) p = d > 2 ? k0 : T(.62, X);     // paint off, rust in
        }
        s.px(x, y, p);
      }
    }
    // valve and pipe at the far end, saucer underneath
    s.rect(88, 151, 10, 5, BK); s.rect(88, 152, 9, 2, t3); s.rect(92, 142, 8, 10, BK); s.rect(93, 143, 6, 2, t3); s.rect(93, 145, 6, 6, x => x & 1 ? t2 : k0);
    s.rect(93, 155, 6, 16, BK); s.rect(94, 156, 2, 14, t3); s.rect(96, 156, 2, 14, t1); s.rect(91, 159, 10, 4, BK); s.rect(92, 160, 8, 2, t2);
    s.ellipse(97, 174, 12, 3.4, BK); s.ellipse(97, 173.4, 10.6, 2.4, t3); s.ellipse(97, 173.6, 7.6, 1.4, d > 1 ? T(.5, X) : BK); 
    if (d > 0) { s.rect(98, 156, 1, 14, T(.8, X)); s.blot(100, 178, 13 + d * 3, 3 + d, BK, 5, .3); s.ellipse(97, 174, 12, 3.4, BK); s.ellipse(97, 173.4, 10.6, 2.4, t3); s.ellipse(97, 173.6, 7.6, 1.4, d > 1 ? T(.5, X) : BK); }
    // socks drying over the top
    const sock = (x, l) => { const y = Math.round(wy(x, h0)) - 2; s.poly([[x - 1, y - 1], [x + 7, y - 2], [x + 7, y + l], [x + 10, y + l + 4], [x + 8, y + l + 7], [x, y + l + 5]], BK); s.poly([[x, y], [x + 6, y - 1], [x + 6, y + l + 1], [x + 9, y + l + 4], [x + 7, y + l + 6], [x + 1, y + l + 4]], X_ => X_ < x + 4 ? t3 : t2); s.line(x, y + 4, x + 5, y + 3, T(1, X)); s.line(x, y + 6, x + 5, y + 5, T(1, X)); };
    sock(30, 14); sock(44, 11);
  }

  function wardrobe(s, d) {
    const x = 108, y = 32, w = 44, b = 172;
    // on top: suitcase and a box that never got unpacked
    s.rect(112, 14, 30, 18, BK); s.rect(113, 15, 28, 16, t1); s.rect(113, 15, 28, 1, t3); s.rect(113, 22, 28, 1, k0); s.rect(113, 23, 28, 1, t2); s.rect(116, 16, 2, 15, t2); s.rect(136, 16, 2, 15, t2); s.rect(123, 21, 7, 4, BK); s.rect(124, 22, 5, 1, t3); s.poly([[127, 25], [132, 25], [131, 30], [128, 30]], t3); s.px(129, 27, DR);
    s.rect(141, 19, 15, 13, BK); s.rect(142, 20, 13, 11, t2); s.rect(142, 20, 13, 1, t3); s.rect(147, 20, 3, 11, t3); s.rect(143, 25, 3, 1, k0); s.rect(143, 27, 3, 1, k0); s.rect(151, 25, 3, 1, k0);
    s.rect(x - 1, y - 1, w + 9, b - y + 2, BK);
    const grain = (X_, Y_) => { const g = Math.sin(X_ * 1.7 + Math.sin(Y_ / 17 + X_ * .4) * 2.2); return T(g > .72 ? .1 : d > 1 ? .24 : 1 / 3); };
    s.rect(x, y, w, b - y, grain); s.rect(x - 2, y - 1, w + 11, 5, BK); s.rect(x - 1, y, w + 9, 2, t3); s.rect(x - 1, y + 2, w + 9, 1, t2);
    s.rect(x + w, y + 4, 7, b - y - 4, (X_, Y_) => hash(X_, Y_ >> 3) > .7 ? T(.2) : k0);              // its side, in shadow
    s.rect(x, b - 8, w, 8, BK); s.rect(x + 1, b - 7, w - 2, 1, t2); s.rect(x + 1, b - 6, w - 2, 3, t1);
    // left door, shut
    s.frame(x + 2, y + 6, 20, b - y - 16, BK); s.rect(x + 3, y + 7, 18, 1, t2); s.rect(x + 3, y + 7, 1, b - y - 18, t2);
    s.frame(x + 6, y + 12, 12, 48, BK); s.rect(x + 7, y + 59, 11, 1, t2); s.frame(x + 6, y + 68, 12, 48, BK); s.rect(x + 7, y + 115, 11, 1, t2);
    s.rect(x + 18, y + 62, 3, 5, BK); s.px(x + 19, y + 63, BO); s.px(x + 19, y + 64, t2);
    // the dark inside, hangers, hems
    s.rect(x + 22, y + 6, 22, b - y - 16, BK); s.rect(x + 23, y + 14, 8, 1, t2); s.rect(x + 23, y + 16, 5, 60, (X_, Y_) => (X_ & 1) ? T(.3) : k0); s.rect(x + 23, y + 74, 4, 2, t1);
    // right door, swung out: it won't close
    const o = d > 1 ? 3 : 0;
    s.poly([[x + 44, y + 6], [x + 29 + o, y + 3], [x + 29 + o, b - 3 + (d > 2 ? 4 : 0)], [x + 44, b - 9]], BK);
    s.poly([[x + 43, y + 8], [x + 31 + o, y + 5], [x + 31 + o, b - 5 + (d > 2 ? 4 : 0)], [x + 43, b - 11]], (X_, Y_) => X_ === x + 31 + o ? t3 : grain(X_ + 5, Y_));
    s.poly([[x + 40, y + 14], [x + 35 + o, y + 13], [x + 35 + o, y + 60], [x + 40, y + 59]], BK); s.poly([[x + 40, y + 70], [x + 35 + o, y + 70], [x + 35 + o, y + 118], [x + 40, y + 115]], BK);
    s.rect(x + 32 + o, y + 63, 3, 4, BK); s.px(x + 33 + o, y + 64, BO);
    // the sleeve
    const sl = [[x + 26, y + 50], [x + 24, y + 62], [x + 21, y + 76], [x + 23, y + 92 + d * 3]];
    s.curve(sl, BK, q => 9 - q * 1.5); s.curve(sl, (X_, Y_) => (Y_ + (X_ >> 1)) % 3 === 0 ? t1 : X_ < x + 23 ? t3 : t2, q => 6.6 - q * 1.5);
    const cy = y + 89 + d * 3; s.rect(x + 19, cy, 9, 8, BK); s.rect(x + 20, cy + 1, 7, 6, X_ => X_ & 1 ? t3 : t1);
    if (d > 0) { s.path([[x + 23, cy + 7], [x + 22, cy + 12], [x + 24, cy + 16 + d * 3]], t2); }           // unravelling
    if (d > 1) { s.poly([[x + 2, b - 40], [x + 9, b - 46], [x + 21, b - 34], [x + 21, b - 10], [x + 2, b - 10]], (X_, Y_) => vnoise(X_ / 4, Y_ / 6, 8) > .5 ? k0 : T(.5, V)); s.stain(x, y + 4, 30, 60, V, (X_, Y_) => vnoise(X_ / 8, Y_ / 14, 9) > .45); }
  }

  function bed(s, d) {
    // underneath: black, and the things that live there
    s.rect(202, 150, 226, 30, BK); 
    s.rect(236, 168, 34, 11, BK); s.rect(237, 169, 32, 10, t1); s.rect(237, 169, 32, 2, t2); s.rect(246, 173, 10, 4, t3); s.rect(247, 174, 7, 1, k0);                 // shoebox, labelled
    s.poly([[320, 180], [322, 175], [330, 173], [338, 176], [340, 180]], BK); s.poly([[322, 179], [324, 176], [330, 174], [337, 177], [338, 179]], t2); s.rect(322, 179, 17, 1, t3);
    s.poly([[344, 182], [346, 177], [354, 175], [362, 178], [364, 182]], BK); s.poly([[346, 181], [348, 178], [354, 176], [361, 179], [362, 181]], t2); s.rect(346, 181, 17, 1, t3); s.rect(349, 178, 5, 2, k0); s.rect(326, 176, 5, 2, k0);
    // iron ends
    const post = (x, y0, y1, w = 3) => { s.rect(x - 1, y0, w + 2, y1 - y0, BK); s.rect(x, y0, 1, y1 - y0, t3); s.rect(x + 1, y0, w - 1, y1 - y0, t1); };
    const knob = (x, y) => { s.ellipse(x + 1, y, 3.6, 3.6, BK); s.ellipse(x + 1, y, 2.4, 2.4, t2); s.px(x, y - 1, BO); };
    // head: far post, bars, near post
    post(412, 92, 168); knob(412, 90);
    for (const [y0, y1] of [[96, 93], [118, 118]]) { s.line(414, y0 - 1, 430, y1 - 1, BK, 3); s.line(414, y0 - 1, 430, y1 - 1, t3); }
    for (let i = 0; i < 3; i++) if (!(d > 1 && i === 1)) { s.rect(417 + i * 4, 95, 3, 24, BK); s.rect(418 + i * 4, 95, 1, 23, t2); }
    // far foot
    post(206, 112, 160);
    // mattress
    s.poly([[204, 134], [414, 134], [428, 144], [428, 163], [202, 163], [202, 144]], BK);
    s.rect(203, 146, 224, 14, (x, y) => (x + (y > 152 ? 3 : 0)) % 8 === 0 ? t1 : (x % 24 === 12 && y === 152) ? k0 : t2);                                          // ticking
    s.rect(203, 144, 224, 2, t3);
    // sheet at the head end
    s.poly([[330, 131], [415, 133], [426, 145], [424, 153], [330, 155]], (x, y) => { const f = Math.sin(x / 5 + y / 7) + Math.sin(x / 13 - y / 5); return f > 1.3 ? t2 : f < -1.5 ? t1 : t3; });
    // pillows: hers has the dent
    const pillow = (cx, cy, rx, ry, dent) => {
      for (let y = cy - ry - 1; y <= cy + ry + 1; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
        const u = (x - cx) / rx, v = (y - cy) / ry, q = Math.pow(Math.abs(u), 3.2) + Math.pow(Math.abs(v), 2.6) - (Math.abs(u) > .8 && Math.abs(v) > .55 ? .22 : 0);
        if (q > 1.16) continue; if (q > .92) { s.px(x, y, BK); continue; }
        let t = v < .15 - u * .2 ? 1 : v < .62 ? 1 : 2 / 3; if (u > .72 || v > .78) t = 1 / 3;
        if (dent) { const e = Math.hypot((u + .08) * 1.6, (v + .2) * 1.25); if (e < .82) t = v + u * .5 < -.38 ? 1 / 3 : v + u * .4 < .02 ? 2 / 3 : 1; if (e > .72 && e < .84 && v < 0) t = 1 / 3; if (d > 1 && e < .5) t = 1 / 3; }
        else if (Math.abs(u + .55 - v * .15) < .02 || Math.abs(u - .4 + v * .3) < .025 && v > -.2) t = 1 / 3;
        s.px(x, y, T(t));
      }
    };
    pillow(395, 119, 21, 12, false); pillow(384, 133, 26, 12, true);
    s.curve([[382, 130], [388, 126], [394, 131], [391, 138]], BK); s.curve([[376, 133], [383, 137], [390, 134]], BK); if (d > 0) s.curve([[372, 128], [378, 134], [374, 142], [380, 146]], BK);   // hairs left in it
    // blanket: a landscape of folds, somebody's knees under it or not
    const topY = x => 130 - 7 * Math.exp(-(((x - 296) / 24) ** 2)) - (d > 0 ? 5 : 3) * Math.exp(-(((x - 246) / 15) ** 2)) + Math.sin(x / 9) * 1.2 + (x > 340 ? (x - 340) * .25 : 0);
    const hem = x => 161 + Math.sin(x / 7.5) * 2.4 + Math.sin(x / 19 + 1) * 3 + (d > 1 && x < 262 ? (262 - x) * .2 : 0);
    for (let x = 203; x < 361; x++) {
      const y0 = Math.round(topY(x)), y1 = Math.round(Math.min(182, hem(x)));
      for (let y = y0; y <= y1; y++) {
        const front = y > 143, sx = x + (y - 140) * .5 + Math.sin(y / 8 + x / 30) * 3;
        const f = front ? Math.sin(x / 5.6 + Math.sin(y / 16 + x / 23) * 1.1) : Math.sin(sx / 10 + Math.sin(y / 7 + x / 30) * 1.3);
        const w = x + (y - 130) * .55 + Math.sin(y / 6 + x / 20) * 1.2, qx = Math.floor(w / 18), ex = w - qx * 18, qy = y < 138 ? 0 : y < 148 ? 1 : y < 158 ? 2 : 3, h = hash(qx, qy, 13);
        // knitted squares, washed until the colours agreed with each other
        let t = h > .55 ? 2 / 3 : 1 / 3; const red = h < .1;
        if (ex < 1 || y === 138 || y === 148 || y === 158) t = 0;
        else if (f > .78) t += 1 / 3; else if (f < -.72) t -= 1 / 3;
        if (!red && h < .55 && d < 1 && ex > 7 && ex < 11 && Math.abs(y - [134, 143, 153, 162][qy]) < 2) t = 2 / 3;       // the little square inside each
        s.px(x, y, y === y0 || y === y1 ? BK : y === y0 + 1 ? t3 : red ? T(clamp(t + .2), X) : T(clamp(t, 0, .6)));
      }
    }
    // turned-back edge of the sheet over it
    s.poly([[340, 127], [362, 131], [368, 146], [364, 160], [346, 163], [350, 146]], BK);
    s.poly([[343, 129], [360, 133], [366, 146], [362, 158], [348, 161], [352, 146]], (x, y) => { const f = Math.sin((x - y * .3) / 2.7); return f > .75 ? t1 : f > .3 ? t2 : t3; });
    // near foot and head posts in front
    post(200, 108, 182); knob(200, 106); s.line(202, 113, 207, 114, t3); s.line(202, 131, 207, 129, t2);
    s.rect(201, 160, 228, 5, BK); for (let x = 202; x < 428; x++) if (x < 205 || x > 361 || hem(x) < 160) s.rect(x, 161, 1, 2, x % 1 ? t1 : t2);
    s.rect(364, 161, 64, 1, t3);
    post(428, 88, 184); knob(428, 86);
    if (d > 2) { s.rect(199, 178, 5, 8, BK); }
    // on the blanket: tissues, a plate that came up two days ago
    const ball = (x, y) => s.sprite(['.kkk.', 'kwwvk', 'kwvwk', '.kkk.'], x, y, LEG);
    if (d > 0) { ball(270, 132); ball(262, 136); s.sprite(['....kkkkkkkkk....', '..kkwwwwwwwwwkk..', '.kwwvkkkrkkvwwwk.', '..kkwwwwwwwwwkk..', '....kkkkkkkkk....'], 308, 127, LEG); s.rect(314, 125, 6, 3, BK); s.rect(315, 126, 4, 1, t2); }
    if (d > 1) { ball(330, 137); ball(281, 138); }
  }

  function chair(s, d) {
    // same wooden chair as the kitchen. At 3 it has been pulled up to the bed.
    const x = d > 2 ? 172 : 160, y = d > 2 ? 2 : 0;
    const wood = X_ => X_ & 1 ? t2 : t3;
    const leg = (x0, y0, x1, y1, p) => { s.line(x0, y0, x1, y1, BK, 5); s.line(x0, y0, x1, y1, t1, 3); s.line(x0 - 1, y0, x1 - 1, y1, p); };
    // far legs, far post
    leg(x + 14, 143 + y, x + 13, 176 + y, t2); leg(x + 38, 143 + y, x + 40, 176 + y, t2);
    leg(x + 13, 98 + y, x + 14, 143 + y, t2);
    s.line(x + 14, 162 + y, x + 39, 162 + y, BK, 3); s.line(x + 14, 162 + y, x + 39, 162 + y, t1);
    // back rails, one cracked
    for (const [i, yy] of [[0, 103], [1, 114], [2, 125]]) {
      s.poly([[x + 2, yy + 3 + y], [x + 14, yy - 1 + y], [x + 14, yy + 5 + y], [x + 2, yy + 9 + y]], BK); s.poly([[x + 3, yy + 4 + y], [x + 14, yy + y], [x + 14, yy + 4 + y], [x + 3, yy + 8 + y]], i === 1 && d > 1 ? t1 : t2); s.line(x + 3, yy + 4 + y, x + 13, yy + y, t3);
    }
    // seat
    s.poly([[x - 1, 146 + y], [x + 14, 139 + y], [x + 42, 139 + y], [x + 35, 147 + y], [x + 35, 152 + y], [x - 1, 152 + y]], BK);
    s.poly([[x + 1, 146 + y], [x + 14, 140 + y], [x + 40, 140 + y], [x + 34, 147 + y]], (X_, Y_) => (Y_ + (X_ >> 4)) % 3 === 0 ? t2 : t3); s.rect(x + 1, 148 + y, 33, 2, t2);
    // near post and legs
    leg(x + 1, 102 + y, x + 1, 147 + y, t3); leg(x + 1, 151 + y, x - 1, 184 + y, t3); leg(x + 32, 152 + y, x + 34, 184 + y, t3);
    s.line(x + 1, 169 + y, x + 32, 169 + y, BK, 3); s.line(x + 1, 169 + y, x + 32, 169 + y, t2);
    if (d < 3) {                                          // not a chair, a place for clothes
      s.blot(x + 21, 136, 17, 9 + d, BK, 11, .3); s.blot(x + 21, 136, 15.4, 7.6 + d, (X_, Y_) => { const f = Math.sin(X_ / 3 + Y_ / 2.2); return f > .5 ? t2 : f > -.5 ? t1 : k0; }, 11, .3);
      s.poly([[x + 20, 131], [x + 36, 133], [x + 39, 160], [x + 33, 163], [x + 28, 145]], BK); s.poly([[x + 22, 132], [x + 34, 134], [x + 37, 158], [x + 34, 161], [x + 29, 144]], (X_, Y_) => (Y_ % 5) < 2 ? T(.95, X) : t2);          // striped shirt
      s.poly([[x - 4, 104], [x + 1, 98], [x + 13, 94], [x + 17, 100], [x + 17, 126], [x + 7, 130], [x + 5, 120], [x + 4, 141], [x - 3, 142], [x - 5, 122]], BK);                                                    // jumper over the back, one arm down
      s.poly([[x - 2, 105], [x + 2, 100], [x + 13, 96], [x + 15, 101], [x + 15, 124], [x + 7, 128], [x + 5, 106], [x + 2, 139], [x - 2, 140], [x - 3, 122]], (X_, Y_) => Y_ > 135 ? (X_ & 1 ? t3 : t1) : Y_ % 4 === 0 ? k0 : X_ < x + 2 ? t2 : t1); s.line(x + 5, 108, x + 5, 126, k0);
    } else {                                              // empty. The seat is worn where he sits.
      s.ellipse(x + 20, 144 + y, 9, 1.4, t1); s.path([[x + 6, 116 + y], [x + 8, 120 + y]], BK);
    }
  }

  function table(s, d) {
    const x = 436, y = 126;
    s.rect(x, y, 44, 56, BK);
    s.rect(x + 2, y + 5, 42, 15, t1); s.rect(x + 2, y + 5, 42, 1, k0); s.frame(x + 5, y + 7, 37, 12, BK); s.rect(x + 6, y + 8, 35, 1, t2); s.rect(x + 21, y + 11, 6, 4, BK); s.rect(x + 22, y + 12, 4, 2, t3); s.px(x + 23, y + 12, BO);
    s.rect(x + 2, y + 20, 4, 35, t1); s.rect(x + 2, y + 20, 1, 35, t3); s.rect(x + 41, y + 20, 3, 35, t1);
    s.rect(x + 2, y + 41, 42, 4, t1); s.rect(x + 2, y + 41, 42, 1, t3);
    s.rect(x - 2, y - 2, 48, 6, BK); s.rect(x - 1, y - 1, 46, 2, t3); s.rect(x - 1, y + 1, 46, 2, t2);
    // bottom shelf: paperbacks, tissues with one half out
    s.sprite(['...kkk........', '..kwwkk.......', '.kwvwwk.......', 'kkkkkkkkkkkkkk', 'kwwwkkkkwwwwpk', 'kvvvvvvvvvvvpk', 'krrvrrvrrvrrdk', 'kvvvvvvvvvvvpk', 'kvvvvvvvvvvvpk', 'kkkkkkkkkkkkkk'], x + 7, y + 31, LEG);
    s.rect(x + 24, y + 29, 5, 12, BK); s.rect(x + 25, y + 30, 3, 11, t3); s.rect(x + 28, y + 27, 5, 14, BK); s.rect(x + 29, y + 28, 3, 13, T(1, X)); s.rect(x + 32, y + 30, 6, 11, BK); s.rect(x + 33, y + 31, 4, 10, t2); s.rect(x + 34, y + 33, 2, 4, t3);
    // on top: glass, a day old, bubbles in it; clock; paperback face down
    const L = LEG;
    s.sprite(['kkkkkkkk', 'kw....pk', 'kw....pk', 'kw....pk', 'kwwwwwpk', 'kwvvvvpk', 'kwvvwvpk', 'kwvvvvpk', 'kwwvvvpk', 'kwvvvppk', 'kkkkkkkk'], x - 2, y - 12, { ...L, '.': k0 });
    if (d < 3) s.sprite(['....kkkkk....', '..kkwwkvvkk..', 'kkwwwwkvvvvkk', 'kwrrrwkvrrrvk', 'kwwwwwkvvvvvk', 'kkkkkkkkkkkkk'], x + 24, y - 6, L);
    else s.sprite(['kkkkkkkkkkkk', 'kwwwwwwwwwrk', 'kvrrrrrrrrrk', 'kkkkkkkkkkkk'], x + 24, y - 5, L);
  }
  function clockFace(s, d, on) {                        // red digits; the only thing in here that still works
    const x = 443, y = 114;
    s.rect(x, y, 19, 11, BK); s.rect(x, y, 19, 1, t3); s.rect(x, y, 1, 11, t2); s.rect(x + 1, y + 10, 17, 1, t1);
    const rows = { 1: ['.r.', '.r.', '.r.', '.r.', '.r.'], 2: ['rrr', '..r', 'rrr', 'r..', 'rrr'], 3: ['rrr', '..r', 'rrr', '..r', 'rrr'], 4: ['r.r', 'r.r', 'rrr', '..r', '..r'], 7: ['rrr', '..r', '..r', '..r', '..r'], 0: ['rrr', 'r.r', 'r.r', 'r.r', 'rrr'] };
    const dg = [[1, 2, 0], [3, 1, 0], [3, 4, 7], [4, 1, 2]][d], c = { r: RE };
    s.sprite(rows[dg[0]], x + 3, y + 3, c); s.sprite(rows[dg[1]], x + 9, y + 3, c); s.sprite(rows[dg[2]], x + 13, y + 3, c);
    if (on) { s.px(x + 7, y + 4, RE); s.px(x + 7, y + 6, RE); }
  }

  function lamp(s, d) {
    const x = 467, on = d < 2, tl = d === 3 ? 2 : 0;
    s.rect(x - 1, 122, 1, 1, BK); s.ellipse(x, 122, 9, 3.5, BK); s.ellipse(x, 121.4, 7.6, 2.4, t2); s.rect(x - 5, 121, 4, 1, t3);
    s.poly([[x - 3, 100], [x + 3, 100], [x + 6, 110], [x + 4, 119], [x - 4, 119], [x - 6, 110]], BK); s.poly([[x - 2, 101], [x + 2, 101], [x + 4, 110], [x + 3, 118], [x - 3, 118], [x - 5, 110]], X_ => X_ < x - 1 ? t3 : X_ < x + 2 ? t2 : t1); s.rect(x - 5, 109, 10, 1, k0);
    const sh = (g) => [[x - 9 + g + tl, 76 + g], [x + 10 + tl, 76 + g + tl], [x + 18, 101 - g + tl], [x - 17 + g, 101 - g]];
    s.poly(sh(0), BK);
    s.poly(sh(1), (X_, Y_) => { const rib = (X_ - x) % 5 === 0; if (on) return Y_ < 79 || Y_ > 97 ? T(.9, R.F) : rib ? T(2 / 3) : BO; return rib ? k0 : X_ < x - 6 ? t2 : t1; });
    for (let i = -16; i < 17; i += 2) s.rect(x + i, 101 + (i > 0 ? tl >> 1 : 0), 1, 2, on ? BO : t2);             // fringe
    if (d > 1) { s.path([[x - 4, 80], [x - 2, 87], [x - 5, 92]], BK); s.poly([[x + 4, 86], [x + 9, 84], [x + 8, 93]], BK); }
    s.path([[x + 6, 122], [x + 12, 124]], BK);
  }

  function mirror(s, d) {
    const cx = 457, cy = 44;
    s.line(457, 18, 446, 28, BK); s.line(457, 18, 468, 28, BK); s.px(457, 17, BO);
    s.ellipse(cx, cy, 19, 23, BK); s.ellipse(cx, cy, 17.6, 21.6, t2); s.curve([[441, 38], [446, 27], [456, 23]], t3); s.ellipse(cx, cy, 14.6, 18.6, BK);
    s.ellipse(cx, cy, 13.4, 17.4, (X_, Y_) => { const u = X_ * 1.1 + Y_; const k = u - 543; if (d > 2) return (k > -3 && k < 4) ? T(.6) : T(.12); return (k > -8 && k < -1) || (k > 2 && k < 5) ? t3 : k > 16 ? t1 : t2; });
    if (d > 1) { s.path([[449, 30], [456, 42], [452, 52], [458, 61]], BK); s.path([[456, 42], [468, 38]], BK); }
    // photo tucked into the frame: two people, summer, one of them has been folded back
    s.poly([[436, 48], [450, 44], [455, 61], [441, 65]], BK); s.poly([[438, 49], [449, 46], [453, 60], [442, 63]], t3); s.poly([[440, 51], [448, 49], [450, 57], [442, 59]], t1);
    s.rect(442, 52, 2, 2, BO); s.rect(442, 54, 3, 4, k0); if (d < 2) { s.rect(446, 51, 2, 2, BO); s.rect(446, 53, 3, 4, T(.8, X)); } else s.poly([[446, 48], [450, 47], [453, 59], [448, 58]], t3);
  }

  function picture(s, d) {
    if (d < 2) {
      s.line(388, 34, 378, 42, BK); s.line(388, 34, 398, 42, BK); s.px(388, 33, BO);
      const k = d ? 2 : 0;
      s.poly([[371, 42], [404, 42 + k], [404, 68 + k], [371, 68]], BK); s.poly([[372, 43], [403, 43 + k], [403, 67 + k], [372, 67]], t2); s.rect(372, 43, 31, 1, t3); s.rect(375, 46, 26, 19, BK);
      s.rect(376, 47, 24, 17, (x, y) => y > 58 + Math.sin(x / 3) * 1.4 ? (y & 1 ? t1 : k0) : Math.hypot(x - 392, y - 52) < 3 ? t3 : y > 54 - Math.abs(x - 383) * .5 ? t1 : t2);           // the seaside, once
    } else {                                              // it came down. The paper behind it is still new.
      s.rect(371, 42, 33, 26, (x, y) => { const p = paper(x, y); return x === 371 || y === 42 || x === 403 || y === 67 ? k0 : T(p.t + .3); }); s.px(388, 33, BO); s.path([[388, 34], [387, 38]], k0);
    }
  }

  function clothes(s, d) {
    const heap = (x, y, w, h, seed, f) => { s.blot(x, y, w, h, BK, seed, .3); s.blot(x, y - .5, w - 1.6, h - 1.4, f, seed, .3); };
    heap(222, 187, 17, 5, 21, (x, y) => { const q = Math.sin(x / 2.6 + y / 1.8); return q > .5 ? t3 : q > -.4 ? t2 : k0; });
    s.poly([[238, 186], [262, 183], [274, 187], [262, 191], [240, 191]], BK); s.poly([[240, 187], [261, 184], [271, 187], [260, 190], [241, 190]], (x, y) => (x % 9 === 0) ? k0 : y < 187 ? t2 : t1);   // jeans, one leg
    if (d > 0) { heap(300, 188, 16, 4.6, 24, (x, y) => (y + (x >> 2)) % 3 === 0 ? k0 : t1); s.sprite(['.kkkk..', 'kwwwvk.', 'kwvwwwk', '.kkkkk.'], 280, 178, LEG); s.sprite(['.kkk.', 'kwwvk', 'kwvwk', '.kkk.'], 404, 180, LEG); }
    if (d > 1) { heap(138, 187, 16, 5, 27, (x, y) => { const q = Math.sin(x / 2 - y); return q > .3 ? t2 : k0; }); s.sprite(['.kkk.', 'kwwvk', 'kwvwk', '.kkk.'], 414, 184, LEG);
      s.poly([[372, 186], [400, 176], [406, 184], [378, 193]], BK); s.poly([[374, 186], [399, 178], [404, 184], [379, 191]], t2); s.poly([[379, 186], [397, 180], [400, 183], [382, 189]], BK); s.path([[386, 182], [390, 186], [388, 189]], t3); }      // the seaside, face up, cracked
  }

  /* flat tones stay flat; edges survive the dark as plum lines (same trick as the bathroom) */
  const lit = [];
  function crisp(s, room, d) {
    const L = new BW.Light(480, 270, 1); room.light(L, d); lit[d] = L.v;
    const { tone, ramp, hard } = s, old = tone.slice(), rim = d > 1 ? .334 : 0;
    for (let i = 0; i < tone.length; i++) {
      if (hard[i] !== 255 || ramp[i] === 0) continue;
      const r = ramp[i], n = BW.RAMPS[r].length - 1, l = L.v[i] || .001, br = r === M || r === X || r === V, e = br ? (l > 1 ? 1 + (l - 1) * .16 : d > 1 ? Math.max(l, i < 480 * 140 && i % 480 >= 158 ? .4 : l) : l) : l;
      let v = clamp(old[i] * e) * n, b = Math.floor(v), f = clamp((v - b - .5) * 2.7 + .5); v = (b + f) / n;
      if (rim && old[i] >= .93 && v < rim && i > 480 && ((hard[i - 1] === 0 || (hard[i - 1] === 255 && old[i - 1] < .1)) || (hard[i - 480] === 0 || (hard[i - 480] === 255 && old[i - 480] < .1)))) v = rim;
      tone[i] = v / l;
    }
  }

  BW.rooms.bedroom = {
    name: 'BEDROOM',
    maraX: 340,
    spots: {
      window: [12, 20, 80, 98],
      radiator: [14, 120, 88, 58],
      wall: [176, 20, 172, 72],
      chair: [156, 94, 52, 90],
      bed: [210, 112, 212, 70],
      lamp: [444, 74, 36, 52],
    },

    paint(s, d) {
      shell(s, d);
      if (d > 0) damp(s, 118, 10, 40 + d * 12, 24 + d * 8, 15);
      if (d > 1) { damp(s, 440, 20, 60, 40, 17); damp(s, 60, 150, 60, 30, 19); }
      bruise(s, d);
      if (d > 0) mould(s, 104, 14, 376, 26, .98 - d * .09, 3, (u, v) => (1 - v) * .3);
      if (d > 0) mould(s, 156, 132, 324, 30, 1.04 - d * .1, 6, (u, v) => v * .4);
      if (d > 0) peel(s, 406, 17, 9, 14 + d * 8, 4);
      if (d > 1) { peel(s, 162, 17, 10, 26, 5); peel(s, 350, 17, 12, 24, 6); }
      if (d > 2) { peel(s, 182, 17, 9, 14, 8); peel(s, 424, 17, 11, 44, 9); }
      picture(s, d);
      mirror(s, d);
      windowSide(s, d);
      radiator(s, d);
      wardrobe(s, d);
      s.tones(158, 20, 12, 148, (x, y, t) => t * lerp(.1, 1, (x - 158) / 12));      // wardrobe's shadow on the wall
      bed(s, d);
      table(s, d);
      clockFace(s, d, false);
      lamp(s, d);
      clothes(s, d);
      chair(s, d);
      crisp(s, this, d);
    },

    animate(s, d, t) {
      clockFace(s, d, (t % 1) < .55);
      const l = lit[d], { tone, hard } = s;
      // snow going down behind the blinds
      for (let i = 0; i < 16; i++) {
        const x = 21 + ((hash(i, 1) * 64 + Math.sin(t * .6 + i) * 2 + t * 1.5) % 64 | 0), h = .28 + ((hash(i, 2) + t * (.06 + hash(i, 3) * .05)) % 1) * .32, y = Math.round(wy(x, h)), q = y * W + x;
        if (hard[q] === 2 || hard[q] === 3) { hard[q] = BW.BONE; if (i & 1 && hard[q + 1] > 1 && hard[q + 1] < 4) hard[q + 1] = BW.BONE; }
        else if (d === 3 && hard[q] === 1) { hard[q] = 3; if (hard[q + 1] === 1) hard[q + 1] = 3; }
      }
      // valve: a bead swells, lets go, lands in the saucer
      const c = (t % 2.2) / 2.2;
      if (c < .7) s.px(98, 158 + (c > .4 ? 1 : 0), BO); else if (c < .85) s.rect(98, 160 + (c - .7) / .15 * 12 | 0, 1, 2, BO); else { const w = 1 + (c - .85) * 34 | 0; s.px(97 - w, 173, BO); s.px(97 + w, 173, BO); }
      if (!l || !d) return;
      // the slats move when the window leaks: one edge at a time, a pixel's worth
      if (d > 1) {
        const k = [0, 0, 1.6, 2.9][d];
        for (let n = 0; n < SLN; n++) {
          const g = Math.sin(t * 2.1 + n * 1.9) + Math.sin(t * 5.3 + n * .7) * .6; if (g < .7 || n === 3 || n === 10) continue;
          for (let x = 176; x < 404; x++) {
            const y = Math.round((n + .56 - (n === 7 ? (x - 270) * .0022 : 0)) * (8.6 + (x - 158) * .015) + 12 + (x - 158) * .17); if (y > 126) break;
            const i = y * W + x; if (hard[i] === 255 && slat(x, y - 2)) tone[i] *= (l[i] + k * .8) / l[i];
          }
        }
        // shadows of the snow, drifting down through the light on the wall
        for (let i = 0; i < 12; i++) { const x = 170 + hash(i, 11) * 230 + Math.sin(t * .5 + i) * 6 | 0, y = 18 + (hash(i, 12) + t * (.05 + hash(i, 13) * .04)) % 1 * 106 | 0, q = y * W + x; if (hard[q] === 255 && l[q] > .9) { tone[q] *= .12; tone[q + 1] *= .12; tone[q + W] *= .3; } }
      }
      // a car: a second set of slats slides across, faster and flatter than the first
      const e = t % 13; if (e > 8 && e < 10.6) {
        const u = (e - 8) / 2.6, cx = 120 + u * 340, w = 46 + u * 20, amp = Math.sin(u * Math.PI) * 1.3;
        for (let y = 18; y < 128; y++) { const f = ((y + 40 - u * 26) / 10.5) % 1; if (f > .5) continue; for (let x = Math.max(108, cx - w | 0); x < Math.min(430, cx + w); x++) { const i = y * W + x; if (hard[i] !== 255) continue; const a = 1 - Math.abs(x - cx) / w; tone[i] *= (l[i] + amp * Math.min(1, a * 2.4)) / l[i]; } }
      }
    },

    light(L, d) {
      const v = L.v;
      L.ambient([.72, .34, .14, .12][d]);
      if (d < 2) { L.point(467, 92, [300, 230][d], [190, 160][d], [.9, 1.15][d]); L.point(467, 60, 70, 60, .3); }
      L.point(76, 90, 110, 130, [.2, .34, .35, .3][d]);
      if (d > 1) { L.point(456, 90, 60, 90, .62); if (d > 2) L.point(126, 184, 70, 20, 1.1); L.point(d > 2 ? 190 : 176, 150, 62, 74, d > 2 ? 1 : .45); }
      const k = [0, .62, 1.6, 2.9][d];
      if (k) for (let y = 12; y < 186; y++) for (let x = SLX; x < SLR; x++) { const a = slat(x, y); if (a) v[y * 480 + x] += a * k; }
      L.mul((x, y) => y < 188 ? 1 : 1 - (y - 188) / 82 * .7);
    }
  };
})();
