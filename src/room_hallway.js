/* BAD WINTER :: room_hallway.js
   A flat wall (front door, coats, mirror, NOVEMBER, answering machine) that turns a corner into
   a short deep passage with the bedroom door at the end of it. One vanishing point: (392, 104). */
(function () {
  const BW = globalThis.BW, { T, C, hash, vnoise, fbm, clamp, smooth, lerp } = BW;
  const { P, R, B, K, V, X, M, S, F, D } = BW.R;
  const BLK = C(0), BONE = C(1);
  const VX = 392, VY = 104, CORNER = 294;

  /* ---------- small tools ---------- */
  const FONT = {
    A: '757555', B: '656566', C: '744447', D: '655556', E: '746447', F: '746444', G: '745557', H: '557555', I: '722227', K: '556655', L: '444447',
    M: '577755', N: '755555', O: '755557', P: '757444', Q: '755573', R: '756555', S: '747117', T: '722222', U: '555557', V: '555552', W: '555775', X: '552255', Y: '557222', Z: '712447',
    0: '755557', 1: '262227', 2: '717447', 3: '717117', 4: '557111', 5: '747117', 6: '747557', 7: '711222', 8: '757557', 9: '757117', '-': '007000', '!': '222202', '.': '000002', '/': '112244', $: '276372'
  };
  function text(s, str, x, y, p, rows = 6) {
    for (const ch of str) {
      const g = FONT[ch];
      if (g) for (let j = 0; j < rows; j++) for (let i = 0; i < 3; i++) if (+g[j] >> (2 - i) & 1) s.px(x + i, y + j, p);
      x += 4;
    }
  }
  /* pull tones/light toward clean steps so dither only lives in the seams */
  const step = (v, n, k = .55) => { v *= n; const i = Math.floor(v); return (i + clamp((v - i - .5) / k + .5)) / n; };
  /* outlined box with a lit top/left edge */
  function box(s, x, y, w, h, fill, hi = null, lo = null) {
    s.rect(x, y, w, h, fill);
    if (hi) { s.rect(x + 1, y + 1, w - 2, 1, hi); s.rect(x + 1, y + 1, 1, h - 2, hi); }
    if (lo) { s.rect(x + 1, y + h - 2, w - 2, 1, lo); s.rect(x + w - 2, y + 1, 1, h - 2, lo); }
    s.frame(x, y, w, h, BLK);
  }
  /* rounded rect mask test */
  const rr = (x, y, X0, Y0, w, h, r, rb = r) => {
    const q = y < Y0 + h / 2 ? r : rb, dx = Math.max(X0 + q - x, x - (X0 + w - 1 - q), 0), dy = Math.max(Y0 + q - y, y - (Y0 + h - 1 - q), 0);
    return x >= X0 && x < X0 + w && y >= Y0 && y < Y0 + h && dx * dx + dy * dy <= q * q + q * .6;
  };
  function round(s, x, y, w, h, r, fill, rb = r) {
    const f = typeof fill === 'function' ? fill : () => fill;
    s.rect(x, y, w, h, (i, j) => !rr(i, j, x, y, w, h, r, rb) ? null : rr(i, j, x + 1, y + 1, w - 2, h - 2, r - 1, rb - 1) ? f(i, j) : BLK);
  }
  function shadow(s, x, y, w, h, k) { s.tones(x, y, w, h, (i, j, t) => t * k); }

  /* wet, swollen plaster: broad bulges lit from one side, split by dark creases with a wet lip.
     returns [tone, inflamed 0..1] */
  function flesh(x, y, lx, ly, seed = 5, gain = 1) {
    const wx = x + 9 * vnoise(x / 13, y / 11, seed + 3), wy = y + 9 * vnoise(x / 12, y / 15, seed + 4);
    const h = (a, b) => vnoise(a / 27, b / 21, seed) + .4 * vnoise(a / 11, b / 9, seed + 9);
    const g = (h(wx, wy) - h(wx + 4 * lx, wy + 4 * ly)) * 2.1 * gain;
    const c = vnoise(wx / 23, wy / 34, seed + 21) - .5, k = Math.abs(c);
    let t = .4 + g;
    if (k < .022) t = 0; else if (c > 0 && c < .045) t = vnoise(x / 8, y / 8, seed + 2) > .62 ? 1 : .66; else t -= .3 * smooth(.12, .02, k);
    return [t, smooth(.16, .03, k)];
  }

  /* paper rolled back from a torn seam: a tapering tube with the spiral showing at its open end */
  function roll(s, x0, y0, x1, y1, w0, w1, open = 1) {
    const H = y1 - y0;
    s.tones(Math.min(x0, x1) - 4, y0, Math.abs(x1 - x0) + w1 + 14, H + 8, (x, y, t) => {
      const k = clamp((y - y0) / H), c = lerp(x0, x1, k), w = lerp(w0, w1, k); return x > c && x < c + w * .5 + 6 ? t * .4 : t;
    });
    for (let y = y0; y <= y1; y++) {
      const k = (y - y0) / H, c = lerp(x0, x1, k) + Math.sin(k * 5) * 1.2, w = lerp(w0, w1, k ** .8) / 2, a = Math.round(c - w), b = Math.round(c + w);
      for (let x = a; x <= b; x++) {
        const u = (x - a) / Math.max(1, b - a);
        s.px(x, y, x === a || x === b ? BLK : T(u < .16 ? .5 : u < .5 ? 1.3 : u < .62 ? .8 : u < .82 ? .5 : .2, S));
      }
      if (hash(y, x0) > .86 && w > 3) s.rect(a + 2, y, w | 0, 1, T(.5, S));
    }
    if (!open) return;
    const r = w1 / 2 + .5, ry = r * .55, cx = Math.round(lerp(x0, x1, 1) + Math.sin(5) * 1.2);
    s.ellipse(cx, y1 + 1, r + 1, ry + 1, BLK); s.ellipse(cx, y1 + 1, r, ry, T(1.3, S)); s.ellipse(cx + .4, y1 + 1, r - 1.6, ry - 1, BLK); s.ellipse(cx + 1, y1 + 1.4, r - 3, ry - 1.8, T(.6, S)); s.px(cx + 1, y1 + 1, BLK);
  }

  /* Paint already knows the light. Pull every lit tone toward a clean palette step so that dither
     only survives where a pool of light ends, then hand back tone/light for the renderer. */
  const STOPS = BW.RAMPS.map(q => q ? q.length - 1 : 1);
  function settle(s, L, k = .5) {
    for (let i = 0; i < s.tone.length; i++) {
      if (s.hard[i] !== 255) continue;
      const l = L.v[i], n = STOPS[s.ramp[i]], v = clamp(s.tone[i] * l) * n, q = Math.floor(v);
      s.tone[i] = l > 0 ? (q + clamp((v - q - .5) / k + .5)) / n / l : 0;
    }
  }

  /* ---------- the wall, in flat coordinates. Same function is projected down the passage ---------- */
  function wallAt(u, v, d) {
    if (v < 5) return T(.12, P);
    if (v < 7) return T(.64, P);
    if (v < 8) return BLK;
    if (v >= 116) {                                    // painted boarding, rail and skirting
      if (v < 117) return BLK; if (v < 118) return T(1.1, P); if (v < 120) return T(.62, P); if (v < 121) return BLK;
      if (v >= 178) return BLK;
      if (v >= 169) return v < 170 ? BLK : v < 171 ? T(1, P) : T(.45, P);
      const q = ((u % 11) + 11) % 11; if (q < 1) return T(.04, P); if (q < 2) return T(.66, P);
      if (d >= 1 && hash(Math.floor(u / 11), 3, 5) < d * .1 && v > 150) return T(.08, P);
      return T(.34, P);
    }
    const w = ((u + 5) % 16 + 16) % 16;
    if (w < 1 || (w >= 9 && w < 10)) return T(.16, P);
    if (w >= 10) {
      const row = Math.floor((u + 5) / 16) % 2, y = (v + row * 10) % 20, c = Math.floor(w) - 12;
      if ((Math.abs(c) + Math.abs(y - 4)) < 3 && !(c === 0 && y > 3.2 && y < 4.8)) return T(.66, P);
      return T(.34, P);
    }
    return T(.655, P);
  }
  const damp = (x, y) => fbm(x / 28, y / 24, 71, 3) - .5;
  /* how far the swelling has come. It starts at the bedroom door and works outward. */
  function rot(x, y, d) {
    const q = Math.hypot((x - 392) / 1.15, (y - 96) * .8), n = damp(x, y) * 90;
    return ([0, 30, 74, 158][d] + n + Math.max(0, 40 - y) * (d > 1 ? .9 : .3) - q) / 40;
  }

  function paintWalls(s, d) {
    s.rect(0, 0, CORNER, 180, (x, y) => wallAt(x, y, d));
    // passage: left wall, right wall, end wall, ceiling, all one wallpaper
    s.rect(CORNER, 0, 480 - CORNER, 180, (x, y) => {
      const zl = 96 / Math.max(1, VX - x), zr = 108 / Math.max(1, x - VX);
      const z = x < 344 ? zl : x >= 446 ? zr : 2, v = VY + (y - VY) * z;
      if (v < -6) { const cz = 110 / (VY - y); return Math.abs(((x - VX) * cz % 36 + 36) % 36) < 1 ? T(.03, P) : T(.2 - cz * .05, P); }
      if (v >= 178) return BLK;
      const u = x < 344 ? z * 120 : x >= 446 ? 600 - z * 120 : (x - VX) * 2 + 300;
      const p = wallAt(u, v, d); if (p.c !== undefined) return p;
      return T(p.t * (x < 344 ? .62 : x >= 446 ? 1 : .85), P);
    });
    s.rect(344, 49, 1, 92, BLK); s.rect(446, 49, 1, 92, BLK);
    if (d >= 1) s.tones(0, 0, 480, 178, (x, y, t) => {
      const f = damp(x, y) + d * .05 - y / 420 + .02; return f > .02 ? t * [1, .62, .45, .4][d] : f > 0 ? t * .12 : t;
    });
  }

  function paintRot(s, d) {
    if (!d) return;
    if (d === 1) {
      for (const [x, y, l, q] of [[139, 8, 24, 3], [251, 20, 60, 5], [283, 60, 52, 4]]) for (let i = 0; i < l; i++) {
        const w = Math.round(Math.sin(i / l * Math.PI) * q); if (w > 0) { s.rect(x - w, y + i, w, 1, BLK); s.px(x - w - 1, y + i, T(1.2, S)); }
      }
      s.rect(296, 10, 184, 168, (x, y) => { const f = rot(x, y, d); return f < 0 ? null : f < .1 ? T(.02, V) : f < .3 ? T(.62, V) : T(.3, V); });
      return;
    }
    s.rect(0, 8, 480, 170, (x, y) => {
      if (x < CORNER && (d === 2 || y > 116)) return null;
      const f = rot(x, y, d); if (f < 0) return f > -.07 && d > 2 ? T(1.1, S) : null;
      if (f < .06) return BLK;
      const [t, q] = flesh(x < 344 && x > CORNER ? x * 2 : x, y, d === 3 ? -.8 : 1, .7, 15, 1.3);
      return t > .95 && q ? T(1.2, S) : T(clamp(t + .12), f > .6 && q > .3 ? M : V);
    });
    if (d === 2) {
      s.rect(252, 9, 30, 50, (x, y) => { const e = 32 - Math.abs(x - 267) * .5 + vnoise(x / 4, 1, 3) * 22; if (y > e) return null; if (y > e - 1.5) return T(1.2, S); const [t, q] = flesh(x, y, 1, .7, 3); return T(clamp(t + .15), q > .5 ? M : V); });
      roll(s, 250, 9, 242, 58, 3, 13); roll(s, 280, 12, 277, 50, 3, 11); roll(s, 84, 8, 88, 34, 2, 9);
    } else {
      const vein = (p, w) => { s.curve(p.map(q => [q[0] - 1, q[1] + 1]), T(.02, V), k => w * (1 - k) + 1); s.curve(p, T(1.1, M), k => w * (1 - k * .8)); };
      vein([[362, 88], [350, 80], [330, 84], [312, 66], [296, 62], [276, 40], [262, 36], [250, 18]], 2.6); vein([[312, 66], [306, 44], [290, 26], [286, 12]], 2);
      vein([[276, 40], [270, 58], [256, 66], [250, 84]], 1.7); vein([[418, 86], [436, 74], [452, 78], [470, 56], [480, 52]], 2.4); vein([[452, 78], [460, 96], [476, 104]], 1.6); vein([[392, 68], [398, 54], [388, 40], [394, 20]], 2);
      vein([[330, 84], [322, 100], [326, 118], [316, 134]], 1.7);
      roll(s, 244, 9, 240, 28, 3, 9); roll(s, 180, 8, 172, 34, 2, 10);
      for (const [x, y, l] of [[300, 40, 70], [321, 70, 60], [352, 60, 40], [432, 66, 60], [456, 40, 90], [472, 66, 70], [264, 40, 60], [280, 30, 74]]) { s.rect(x, y, 1, l, T(.03, V)); s.rect(x, y + l, 1, 2, T(1.3, S)); }
    }
  }

  /* ---------- floor ---------- */
  function paintFloor(s, d) {
    const cx = 392, cy = 160, rx = 60, ry = 22;
    s.rect(0, 140, 480, 130, (x, y) => {
      // edge of the floor: skirting at 178 on the flat, passage walls converging
      if (x < CORNER ? y < 178 : y < 141 || (x < 344 && y < VY + 74 * (VX - x) / 96) || (x >= 446 && y < VY + 74 * (x - VX) / 108)) return null;
      const e = Math.hypot((x - cx) / rx, (y - cy) / ry), w = e < 1 ? (1 - e * e) ** 2 : 0;
      const yy = y - w * [0, 3, 8, 15][d], dy = Math.max(6, yy - VY), z = 74 / dy;
      const u = (x - VX) * z / 15 + 40, i = Math.floor(u), a = u - i, jz = z * 3.2 + hash(i, 1) * 3, j = Math.floor(jz), h = hash(i, j, 8);
      if (a < .055 + (d >= 2 ? w * .09 : 0) || jz - j < .035) return BLK;
      let t = .5 + (h - .5) * .16;
      if (vnoise(u * 11, z * 5 + i * 7, 5) > .74) t = .3;                             // long grain
      if (a < .125) t = .68;                                                           // lit edge
      if (hash(i, j, 2) > .8 && Math.abs(a - .5) < .06 && Math.abs(jz - j - .1) < .03) return BLK; // nail
      if (d >= 1 && w > 0) t += w * ((a - .5) * (a - .5) * 4 - .4) * [0, .5, .3, .2][d];
      if (d >= 2) t *= 1 - w * (d === 2 ? .75 : .5);
      if (d === 3) t += (y < cy ? .34 : -.3) * w * (1 - w) * 2.6;                      // far slope catches, near slope falls away
      return T(clamp(t), P);
    });
    if (d >= 1) s.stain(330, 141, 124, 44, V, (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry) + (vnoise(x / 7, y / 4, 6) - .5) * .5 < [0, .5, .85, 1.1][d]);
    if (d === 1) { s.curve([[372, 156], [392, 152], [413, 157]], T(.95, S)); for (const [x, y] of [[386, 163], [387, 163], [399, 161]]) s.px(x, y, T(1.2, S)); }
    if (d === 2) { // one board sprung, one split
      s.poly([[381, 150], [387, 150], [385, 170], [376, 170]], BLK); s.poly([[382, 147], [386, 147], [383, 160], [377, 160]], T(.6, P)); s.line(377, 160, 383, 160, T(1.2, S)); s.line(382, 147, 377, 160, T(1, S));
      s.path([[402, 150], [406, 158], [404, 164], [410, 172]], BLK); for (const [x, y] of [[395, 158], [396, 158], [411, 163], [368, 164], [369, 164]]) s.px(x, y, T(1.3, S));
    }
    if (d === 3) {
      // standing water, black, seams running down into it; the wood round it has gone the wrong colour
      s.blot(390, 165, 42, 12, (x, y) => { const n = vnoise(x / 6, y / 3, 4); return n > .62 ? T(.6, M) : n > .4 ? T(.34, M) : null; }, 6, .45);
      s.blot(391, 165, 29, 6.5, BLK, 11, .5);
      for (const x of [362, 372, 383, 395, 407, 419, 428]) { const k = x - 392; s.path([[392 + k * .92, 150], [392 + k * .84, 157], [392 + k * .9, 162]], BLK); }
      for (const [x, y, w] of [[368, 163, 5], [374, 168, 6], [404, 169, 7], [416, 163, 4], [398, 160, 3], [384, 161, 4]]) s.rect(x, y, w, 1, T(1.4, S));
      for (let i = 0; i < 12; i++) { const x = 343 + i * 8, k = (x + 3 - 392) / 50, y = 145 + k * k * 12 + hash(i, 5) * 3 | 0; s.rect(x, y + 1, 7, 2, BLK); s.rect(x, y, 7, 1, T(i % 3 ? .66 : 1.1, S)); } // each board has let go at its own height
    }
    s.rect(0, 178, CORNER, 2, BLK);
    s.tones(0, 180, CORNER, 6, (x, y, t) => t * .5); s.tones(330, 141, 124, 4, (x, y, t) => t * .5);
  }

  /* ---------- the end of the passage ---------- */
  function paintPassage(s, d) {
    // bedroom door: black gap, leaf swung in on the right
    s.rect(365, 66, 54, 76, BLK); s.rect(366, 67, 52, 75, (x, y) => x < 367 || y < 68 ? T(1.1, P) : T(.6, P)); s.rect(370, 71, 44, 71, BLK);
    s.poly([[414, 71], [402, 75], [402, 137], [414, 142]], BLK); s.poly([[413, 73], [403, 76], [403, 136], [413, 140]], (x, y) => x < 404 ? T(1.4, S) : (x > 405 && x < 411 && ((y > 82 && y < 101) || (y > 108 && y < 131))) ? T(.3, P) : T(.62, P));
    s.rect(404, 106, 3, 3, BLK); s.px(405, 107, T(1.4, B)); s.rect(414, 80, 2, 5, T(1, B)); s.rect(414, 126, 2, 5, T(1, B));
    if (d < 2) { s.rect(371, 124, 20, 17, (x, y) => y > 124 + (x - 371) * .08 ? T(y < 127 + (x - 371) * .08 ? .8 : .4, D) : null); s.rect(372, 88, 1, 30, T(.6, D)); } // corner of a bed
    // bathroom door on the left wall, shut, strip of light
    const z = (v, x) => VY + (v - VY) * (VX - x) / 96;
    const lp = (x0, x1, v0, v1) => [[x0, z(v0, x0)], [x1, z(v0, x1)], [x1, z(v1, x1)], [x0, z(v1, x0)]];
    s.poly(lp(308, 332, 42, 179), BLK); s.poly(lp(309, 331, 44, 178), T(.6, P)); s.poly(lp(312, 329, 50, 178), BLK); s.poly(lp(313, 328, 52, 176), T(.3, P)); s.poly(lp(315, 326, 60, 104), T(.12, P)); s.poly(lp(315, 326, 116, 166), T(.12, P));
    s.rect(325, 108, 2, 4, T(1.2, B)); if (d < 2) s.line(313, z(177, 313), 328, z(177, 328), T(1.4, S));
    // kitchen doorway on the right wall: where the light comes from while there is any
    const zr = (v, x) => VY + (v - VY) * (x - VX) / 108, rp = (x0, x1, v0, v1) => [[x0, zr(v0, x0)], [x1, zr(v0, x1)], [x1, zr(v1, x1)], [x0, zr(v1, x0)]];
    s.poly(rp(452, 481, 38, 180), BLK); s.poly(rp(453, 481, 40, 179), T(.66, P)); s.poly(rp(457, 481, 46, 180), d < 2 ? T([1.4, .8][d], S) : BLK);
    if (d < 2) { s.poly(rp(464, 481, 108, 180), T(.4, S)); s.poly(rp(464, 481, 106, 110), T(1.3, S)); s.rect(470, 88, 6, 16, BLK); s.rect(471, 80, 4, 8, BLK); s.rect(477, 92, 4, 11, BLK); }
    else s.line(457, zr(46, 457), 457, zr(178, 457), T(.8, S));
    // laundry basket and its overflow
    s.poly([[348, 128], [364, 128], [362, 146], [350, 146]], BLK); s.poly([[349, 129], [363, 129], [361, 145], [351, 145]], (x, y) => (x + (y >> 1)) % 3 === 0 ? T(.1, S) : T(.6, S)); s.blot(356, 127, 8, 4, BLK, 3, .3); s.blot(356, 126, 7, 3, (x, y) => T((x + y) % 5 < 2 ? .35 : .9, S), 3, .3);
    if (d >= 1) { s.path([[362, 126], [366, 132], [364, 139]], BLK, 3); s.path([[362, 126], [366, 132], [364, 139]], T(.8, X)); }
    if (d >= 2) { s.blot(352, 148, 9, 3, BLK, 5, .3); s.blot(352, 147, 8, 2, T(.5, S), 5, .3); }
    // small frame on the end wall; by 2 it is on the floor and only its clean patch is left
    if (d < 2) { s.rect(428, 76, 13, 17, BLK); s.rect(429, 77, 11, 15, T(.9, B)); s.rect(431, 79, 7, 11, BLK); s.rect(431, 86, 7, 4, T(.5, P)); s.px(435, 82, T(1, B)); }
    else { if (d === 2) s.rect(428, 76, 13, 17, T(.16, P)); s.px(434, 77, T(1.4, B)); s.poly([[428, 130], [440, 127], [443, 140], [431, 142]], BLK); s.poly([[429, 131], [439, 128], [442, 139], [432, 141]], T(.8, B)); s.poly([[431, 132], [438, 130], [440, 137], [433, 139]], BLK); }
    // the outer corner of the flat wall
    s.rect(CORNER - 2, 8, 2, 170, (x, y) => x === CORNER - 1 ? BLK : T(1.1, P)); if (d >= 1) for (const [y, l] of [[60, 9], [131, 14], [100, 5]]) s.rect(CORNER - 3, y, 3, l, (x) => x === CORNER - 3 ? BLK : T(.3, V));
  }

  /* ---------- front door ---------- */
  function paintDoor(s, d) {
    s.rect(6, 6, 76, 172, BLK); s.rect(7, 7, 74, 171, (x, y) => x < 8 || y < 8 ? T(1, P) : T(.62, P)); s.rect(12, 12, 64, 166, BLK);
    // transom: stairwell light through reeded glass
    s.rect(13, 13, 62, 17, (x, y) => (x - 13) % 4 === 0 ? T(.5, S) : y > 27 ? T(.7, S) : (x + 3) % 4 === 0 ? T(1, S) : BONE);
    s.rect(43, 13, 2, 17, BLK);
    if (d >= 2) { s.path([[56, 13], [52, 20], [58, 24], [55, 29]], BLK); s.rect(62, 22, 13, 8, (x, y) => x - 62 > 29 - y ? BLK : null); }
    // leaf
    s.rect(14, 33, 60, 142, (x, y) => vnoise(x / 1.4, y / 40, 12) > .7 ? T(.46, P) : T(.6, P)); s.rect(14, 33, 60, 1, T(1.1, P)); s.rect(14, 33, 1, 142, T(1, P));
    const pan = (x, y, w, h) => { s.rect(x, y, w, h, T(.34, P)); s.rect(x, y, w, 1, BLK); s.rect(x, y, 1, h, BLK); s.rect(x, y + h, w + 1, 1, T(1, P)); s.rect(x + w, y, 1, h, T(1, P)); s.frame(x + 3, y + 3, w - 6, h - 6, T(.16, P)); };
    pan(20, 40, 21, 42); pan(47, 40, 21, 42); pan(20, 122, 21, 42); pan(47, 122, 21, 42);
    // peephole, with the landing light in it
    s.ellipse(44, 62, 3, 3, BLK); s.ellipse(44, 62, 2, 2, T(1.2, B)); s.px(44, 62, BONE);
    for (const y of [46, 104, 158]) { s.rect(12, y, 4, 9, BLK); s.rect(13, y + 1, 2, 7, T(1, B)); }
    // deadbolt, knob with plate, chain
    s.rect(58, 88, 13, 11, BLK); s.rect(59, 89, 11, 9, T(.5, B)); s.rect(59, 89, 11, 1, T(1.2, B)); s.rect(63, 91, 3, 5, BLK); s.rect(64, 92, 1, 3, T(1.3, B)); s.rect(74, 90, 5, 7, BLK); s.rect(75, 91, 3, 5, T(.9, B)); s.rect(70, 92, 5, 3, T(1, B));
    s.rect(61, 103, 9, 20, BLK); s.rect(62, 104, 7, 18, T(.45, B)); s.rect(62, 104, 1, 18, T(1, B)); s.ellipse(65, 109, 4, 4, BLK); s.ellipse(65, 109, 3, 3, (x, y) => T(x + y < 173 ? 1.4 : x + y < 176 ? .6 : .3, B)); s.rect(65, 116, 1, 4, BLK);
    s.rect(46, 70, 14, 4, BLK); s.rect(47, 71, 12, 2, T(1.2, B)); s.rect(75, 67, 5, 5, BLK); s.rect(76, 68, 3, 3, T(1.2, B));
    for (let i = 0; i <= 20; i++) { const k = i / 20, x = lerp(50, 77, k), y = 70 + Math.sin(k * Math.PI) * (d === 3 ? 3 : 12); s.rect(x, y, 2, 2, BLK); if (i % 2 === 0) s.px(x, y, T(1.5, B)); }
    // the plumber's card; later, a letter over it
    if (d >= 1) { s.rect(24, 92, 15, 19, BLK); s.rect(24, 91, 15, 18, T(1.3, B)); s.rect(28, 89, 6, 4, T(.7, S)); for (let i = 0; i < 4; i++) s.rect(26, 96 + i * 3, 7 + hash(i, 3) * 4 | 0, 1, T(.4, B)); s.rect(26, 96, 8, 1, C(5)); }
    else { s.rect(26, 94, 10, 7, BLK); s.rect(26, 93, 10, 7, T(1.3, B)); s.rect(28, 95, 6, 1, C(4)); s.rect(28, 97, 4, 1, T(.4, B)); }
    // a second bolt someone added
    if (d >= 2) { box(s, 55, 46, 17, 7, T(.6, B), T(1.4, B)); s.rect(60, 48, 18, 3, BLK); s.rect(60, 49, 17, 1, T(1.4, B)); s.px(57, 48, BLK); s.px(57, 50, BLK); }
    // tote bag on the handle
    if (d < 2) { s.path([[61, 111], [58, 122], [55, 128]], BLK); s.path([[69, 111], [70, 121], [71, 128]], BLK); s.poly([[53, 127], [73, 127], [74, 153], [70, 155], [54, 154], [51, 151]], BLK); s.poly([[54, 128], [72, 128], [73, 152], [69, 154], [55, 153], [52, 150]], (x, y) => T(x < 57 ? 1.2 : y > 147 ? .5 : x > 68 ? .5 : .92, B)); s.rect(57, 134, 11, 9, T(.75, X)); s.rect(59, 137, 7, 1, T(1.4, B)); s.rect(60, 139, 5, 1, T(1.4, B)); }
    // scratches round the lock, damp at the foot
    for (const [x, y, l] of [[54, 100, 4], [56, 103, 3], [52, 97, 3]]) s.line(x, y, x + l, y - 2, T(1, P)); s.rect(18, 168, 52, 5, (x, y) => vnoise(x / 3, y / 2, 5) > .5 ? T(.2, P) : null);
    if (d >= 1) s.tones(14, 33, 60, 142, (x, y, t) => y > 172 - vnoise(x / 6, 0, 14) * (16 + d * 22) ? t * .5 : t);
    if (d >= 2) { for (const [x, y, w, h] of [[16, 34, 5, 24], [33, 84, 9, 5], [69, 126, 4, 26]]) s.blot(x + w / 2, y + h / 2, w / 2 + 1, h / 2, (i, j) => T(vnoise(i / 3, j / 4, 3) > .5 ? .36 : .06, V), 5, .4); s.path([[44, 34], [45, 58], [43, 80], [45, 120], [44, 150], [45, 174]], BLK); }
    if (d === 3) { s.rect(12, 33, 3, 142, (x, y) => vnoise(x, y / 5, 9) > .4 ? T(.5, M) : BLK); s.blot(20, 160, 10, 16, (x, y) => T(clamp(flesh(x, y, -1, .7, 22)[0] + .1), V), 9, .5); s.blot(16, 40, 9, 12, (x, y) => T(clamp(flesh(x, y, -1, .7, 25)[0] + .1), V), 12, .5); }
    // strip of light, threshold, draught snake (kicked aside later)
    s.rect(13, 174, 62, 2, d >= 2 ? BONE : T(1.2, S)); s.rect(13, 176, 62, 2, BLK); s.rect(60, 174, 12, 2, BLK); s.rect(22, 174, 7, 2, BLK);
    const sn = d >= 2 ? [[8, 184], [22, 187], [36, 183], [47, 187]] : [[14, 180], [30, 181], [48, 180], [73, 180]];
    s.curve(sn, BLK, 8); s.curve(sn.map(q => [q[0], q[1] - .5]), (x, y) => T((x >> 2) % 2 ? .85 : .4, d ? S : X), 5); s.px(sn[3][0] + 1, sn[3][1] - 2, T(1.4, B));
  }

  /* ---------- buzzer, coats ---------- */
  function paintIntercom(s, d) {
    box(s, 84, 74, 9, 25, T(.75, B), T(1.3, B), T(.3, B)); s.rect(85, 76, 4, 15, BLK); s.rect(86, 77, 2, 13, T(1.1, B)); s.rect(90, 78, 1, 6, BLK); s.rect(86, 93, 5, 3, BLK); s.px(88, 94, C(4));
    s.path([[86, 98], [84, 106], [87, 110], [85, 114]], BLK);
    if (d >= 2) { s.rect(85, 76, 4, 15, T(.35, B)); s.path([[87, 90], [89, 104], [86, 122], [88, 132]], T(.9, B)); s.rect(85, 132, 5, 16, BLK); s.rect(86, 133, 3, 14, T(1.1, B)); }
  }
  function coat(s, x, y, w, h, o) {
    // hung by the loop: narrow at the peg, shoulders, long sag
    const c = x + w / 2;
    const out = [[c - 3, y], [c + 3, y], [x + w - 4, y + 8], [x + w - 1, y + 18], [x + w, y + h - 3], [x + w - 4, y + h], [x + 3, y + h], [x, y + h - 4], [x + 1, y + 18], [x + 4, y + 8]];
    s.poly(out.map(q => [(q[0] - c) * 1.09 + c, (q[1] - y - h / 2) * 1.02 + y + h / 2]), BLK);
    s.poly(out, (i, j) => {
      const u = (i - x) / w, fold = Math.sin(u * 15 + Math.sin(j / 17) * 1.1) * .5 + .5;
      let t = fold > .72 ? o.hi : fold > .3 ? o.mid : o.lo; if (u < .16) t = o.hi; if (u > .86 || j > y + h - 3) t = o.lo; return T(t, o.r);
    });
  }
  function paintCoats(s, d) {
    // shelf over the pegs with a hat box and a hat
    s.tones(92, 55, 54, 8, (x, y, t) => t * .45);
    box(s, 97, 34, 20, 15, T(.5, S), T(1.1, S)); s.rect(96, 38, 22, 1, BLK); s.rect(104, 34, 4, 15, T(.6, X));
    s.ellipse(130, 46, 11, 3, BLK); s.ellipse(130, 45, 10, 2, T(.45, P)); s.rect(123, 38, 14, 7, BLK); s.rect(124, 39, 12, 5, i => T(i < 127 ? .9 : .36, P)); s.rect(124, 43, 12, 1, T(.8, X));
    s.rect(90, 49, 56, 4, (x, y) => y === 49 ? T(1.2, P) : y === 52 ? BLK : T(.6, P)); s.rect(90, 48, 56, 1, BLK); s.rect(93, 53, 2, 6, T(.5, P)); s.rect(141, 53, 2, 6, T(.5, P));
    s.rect(92, 57, 52, 5, BLK); s.rect(93, 58, 50, 3, T(.62, P));
    for (const x of [101, 114, 127, 139]) { s.rect(x - 1, 59, 4, 6, BLK); s.rect(x, 60, 2, 4, T(1.3, B)); }
    // umbrella on the end peg
    s.curve([[139, 63], [142, 60], [144, 63], [143, 67]], BLK, 3); s.curve([[139, 63], [142, 60], [144, 63], [143, 67]], T(1.1, X)); s.poly([[141, 66], [145, 66], [147, 74], [146, 112], [144, 122], [142, 112], [140, 74]], BLK); s.poly([[142, 68], [144, 68], [146, 75], [145, 110], [144, 118], [143, 110], [141, 75]], (x, y) => T((x + (y >> 3)) % 3 === 0 ? .8 : .3, P)); s.rect(144, 119, 1, 6, T(1.3, B));
    // my parka: fur edge, zip, flap pockets, a receipt
    coat(s, 92, 63, 25, 76 + d, { r: P, hi: .66, mid: .34, lo: .06 });
    s.curve([[98, 72], [100, 65], [105, 63], [110, 66], [111, 73]], BLK, 6); for (let i = 0; i < 40; i++) { const a = Math.PI + i / 39 * Math.PI, q = 6 + hash(i, 1) * 3; s.px(104.5 + Math.cos(a) * q, 73 + Math.sin(a) * (q + 2), T(hash(i, 2) > .3 ? 1.3 : .5, S)); }
    s.rect(104, 76, 1, 60, BLK); for (const y of [82, 92, 102, 112]) { s.rect(102, y, 5, 2, BLK); s.px(103, y, T(1.4, B)); }
    s.rect(94, 106, 8, 5, BLK); s.rect(95, 106, 6, 3, T(.62, P)); s.rect(107, 106, 7, 5, BLK); s.rect(108, 106, 5, 3, T(.62, P)); if (d < 2) s.rect(109, 104, 5, 3, T(1.3, B));
    // her red coat. By 2 the loop has torn and it has slid half off the peg
    if (d < 2) {
      coat(s, 116, 64, 23, 88, { r: X, hi: .62, mid: .48, lo: .04 });
      s.poly([[122, 66], [127, 76], [120, 84], [118, 72]], BLK); s.poly([[122, 68], [126, 76], [121, 82], [119, 73]], T(.9, X)); s.poly([[133, 66], [128, 76], [135, 84], [137, 72]], BLK); s.poly([[133, 68], [129, 76], [134, 82], [136, 73]], T(.6, X)); s.line(127, 77, 127, 148, BLK);
      for (const y of [88, 99, 110]) { s.rect(123, y, 2, 2, T(1.3, B)); s.rect(130, y, 2, 2, T(1.3, B)); }
      s.rect(118, 112, 7, 1, BLK); s.rect(130, 112, 7, 1, BLK);
    } else {
      s.poly([[126, 64], [130, 64], [139, 84], [141, 120], [138, 158], [142, 172], [114, 174], [116, 156], [119, 126], [121, 88]], BLK);
      s.poly([[127, 65], [129, 65], [138, 85], [140, 120], [137, 158], [140, 171], [116, 172], [118, 156], [120, 126], [122, 89]], (x, y) => { const q = Math.sin((x + y * .12) * .9) * .5 + .5; return T(q > .7 ? .62 : q > .25 ? .46 : .03, X); });
      s.line(128, 70, 129, 168, BLK); s.poly([[124, 76], [128, 88], [121, 98], [121, 84]], BLK); s.poly([[124, 79], [127, 88], [122, 95], [122, 85]], T(.85, X)); for (const y of [100, 113, 127]) s.rect(125, y, 2, 2, T(1.3, B));
      s.poly([[114, 168], [104, 176], [110, 180], [146, 180], [144, 170]], BLK); s.poly([[115, 169], [107, 176], [112, 178], [143, 178], [142, 171]], (x, y) => T((x * 2 + y * 3) % 11 < 4 ? .62 : .34, X));
    }
    // scarf between them
    const sc = (x, y, l) => { s.rect(x - 1, y, 7, l, BLK); s.rect(x, y, 5, l - 1, (i, j) => T((j - y) % 12 < 4 ? .3 : i === x + 4 ? .5 : 1.3, S)); for (let i = 0; i < 5; i += 2) s.rect(x + i, y + l - 1, 1, 4, T(1.2, S)); };
    if (d < 3) sc(113, 62, 48); sc(116, 64, 34);
    if (d >= 1) for (let i = 0; i < d * 26; i++) { const x = 94 + hash(i, 1) * 46, y = 84 + hash(i, 2) * 70; if (vnoise(x / 9, y / 9, 6) > .5) s.px(x, y, hash(i, 3) > .5 ? T(1.2, S) : BLK); }
    if (d === 3) for (const [x, y, a, b] of [[98, 120, 7, 11], [108, 92, 6, 8], [133, 140, 6, 10]]) { s.blot(x, y, a, b, T(.05, V), x, .5); s.blot(x, y, a * .6, b * .6, T(.62, V), x, .5); for (let i = 0; i < 9; i++) s.px(x + (hash(i, x) - .5) * a * 1.6, y + (hash(i, y) - .5) * b * 1.6, T(1.3, S)); }
    // mat with tide lines of road salt, boots
    s.poly([[90, 179], [146, 179], [150, 189], [84, 189]], BLK); s.poly([[91, 180], [145, 180], [148, 188], [86, 188]], (x, y) => T((x + y) % 4 < 1 ? .12 : .34, P)); s.curve([[92, 186], [104, 183], [118, 186], [132, 183], [144, 186]], T(1.2, S)); s.curve([[98, 188], [110, 185], [124, 188]], T(.9, S));
    const boot = (x, y, t, r, h = 15) => { s.poly([[x, y - h], [x + 7, y - h], [x + 7, y - 6], [x + 13, y - 4], [x + 14, y], [x, y]], BLK); s.poly([[x + 1, y - h + 1], [x + 6, y - h + 1], [x + 6, y - 5], [x + 12, y - 3], [x + 12, y - 1], [x + 1, y - 1]], i => T(i < x + 3 ? t + .35 : t, r)); s.rect(x, y - 1, 14, 1, T(1.2, S)); s.rect(x + 1, y - 4, 4, 1, T(1, S)); };
    boot(91, 183, .7, P); boot(100, 185, .7, P); if (d < 2) { boot(118, 183, .7, X, 13); boot(128, 185, .8, X, 13); } else boot(150, 184, .7, X, 13);
  }

  function paintMirror(s, d) {
    const cx = 162, cy = 73, inr = (x, y) => Math.hypot((x - cx) / 9, (y - cy) / 16);
    s.rect(161, 48, 2, 5, T(1, B)); s.ellipse(cx, cy, 13, 20, BLK); s.ellipse(cx, cy, 12, 19, (x, y) => T(x + y < 226 ? 1.1 : .55, S)); s.ellipse(cx, cy, 10, 17, BLK);
    // opposite wall, bulb, and the top of whoever is standing here
    s.ellipse(cx, cy, 9, 16, (x, y) => d === 3 ? T(vnoise(x / 4, y / 5, 5) > .5 ? .34 : .04, V) : y > 84 ? T(.2, P) : T((x - 150) % 6 < 3 ? .62 : .38, P));
    if (d < 3) { s.blot(165, 88, 7, 8, (x, y) => inr(x, y) <= 1 ? BLK : null, 2, .1); s.ellipse(165, 78, 3.6, 5, BLK); }
    if (d < 2) { s.rect(158, 61, 2, 3, BONE); s.rect(158, 58, 1, 3, BLK); }
    for (const [x, y] of [[156, 66], [157, 65], [158, 64], [156, 69], [157, 68]]) s.px(x, y, T(1.5, S));
    if (d >= 1) s.ellipse(cx, cy, 9, 16, (x, y) => inr(x, y) + (vnoise(x / 3, y / 3, 8) - .5) * .7 > 1.12 - d * .12 ? T(vnoise(x / 2, y / 2, 4) > .6 ? .6 : .06, V) : null);
    if (d >= 2) { s.path([[158, 58], [163, 70], [160, 78], [166, 89]], T(1.5, S)); s.path([[163, 70], [170, 66]], T(1.5, S)); }
    // by the end she has hung the floor towel over it: a sagging top edge, folds, a dirty hem
    if (d === 3) {
      const hem = x => 95 + Math.round(Math.sin(x / 4.5) * 1.4 + (x - 148) * .12), top = x => 51 + Math.round(3.5 * Math.pow(Math.abs(x - 162) / 15, 1.6));
      for (let x = 146; x <= 178; x++) for (let y = top(x) - 1; y <= hem(x) + 1; y++) {
        if (x === 146 || x === 178 || y < top(x) || y > hem(x)) { s.px(x, y, BLK); continue; }
        const f = Math.sin((x - 146) * .78 + (y - 50) * .025), band = y > hem(x) - 9 && y < hem(x) - 6, wet = vnoise(x / 5, y / 6, 77) + (y - 70) / 60 > .95;
        s.px(x, y, f < -.72 ? T(.12, P) : band ? T(1.4, X) : wet ? T(.7, V) : f > .35 ? T(1.7, S) : T(1, S));
      }
      s.rect(161, 48, 2, 3, T(1.2, B));
    }
    // red key rack underneath: a ring of keys with a red tag
    box(s, 150, 99, 24, 6, T(.8, X), T(1.1, X)); for (const x of [154, 161, 168]) { s.rect(x, 103, 2, 3, BLK); s.px(x, 103, T(1.4, B)); }
    s.ellipse(155, 107, 2, 2, T(1.2, B)); s.px(155, 107, BLK); s.rect(153, 109, 2, 6, T(1.2, B)); s.rect(156, 109, 1, 5, T(1, B)); s.rect(158, 108, 4, 5, BLK); s.rect(159, 109, 2, 3, C(d < 3 ? 5 : 4));
  }

  /* ---------- NOVEMBER ---------- */
  const BIG = {
    N: ['x...x', 'xx..x', 'xx..x', 'x.x.x', 'x..xx', 'x..xx', 'x...x'], O: ['.xxx.', 'x...x', 'x...x', 'x...x', 'x...x', 'x...x', '.xxx.'], V: ['x...x', 'x...x', 'x...x', 'x...x', '.x.x.', '.x.x.', '..x..'],
    E: ['xxxxx', 'x....', 'x....', 'xxxx.', 'x....', 'x....', 'xxxxx'], M: ['x...x', 'xx.xx', 'x.x.x', 'x.x.x', 'x...x', 'x...x', 'x...x'], B: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x...x', 'x...x', 'xxxx.'], R: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x.x..', 'x..x.', 'x...x']
  };
  function paintCalendar(s, d) {
    const x = 183, y = 21, w = 58, h = 83, wet = (i, j) => fbm(i / 15, j / 13, 5) + (i + j - 281) * .003 - [9, .6, .56, .5][d];
    s.tones(x + 2, y + 3, w + 3, h + 4, (i, j, t) => t * .3);
    s.path([[x + 18, y], [x + 29, y - 8], [x + 40, y]], BLK); s.rect(x + 28, y - 10, 3, 3, BLK); s.px(x + 29, y - 9, T(1.4, B));
    s.rect(x - 1, y - 1, w + 2, h + 2, BLK); s.rect(x, y, w, h, T(1.5, B));
    // the lake
    s.rect(x + 2, y + 2, w - 4, 20, (i, j) => T(j < y + 11 ? (i > x + 34 && j < y + 7 ? 1 : .62) : .34, S)); s.poly([[x + 2, y + 13], [x + 12, y + 6], [x + 20, y + 11], [x + 30, y + 4], [x + 41, y + 11], [x + 49, y + 7], [x + 56, y + 13]], T(.35, P)); s.poly([[x + 30, y + 4], [x + 26, y + 7], [x + 34, y + 7]], T(1.4, B));
    for (let i = 0; i < 9; i++) { const q = x + 4 + i * 6; s.poly([[q, y + 9 + i % 3], [q - 2, y + 15], [q + 3, y + 15]], BLK); } for (let i = 0; i < 9; i++) s.rect(x + 5 + hash(i, 1) * 44, y + 17 + i % 3 * 2, 3 + hash(i, 2) * 5, 1, T(1.3, S)); s.frame(x + 2, y + 2, w - 4, 21, BLK);
    s.rect(x, y + 24, w, 1, BLK); for (let i = 3; i < w - 2; i += 4) s.rect(x + i, y + 23, 1, 3, BLK);
    [...'NOVEMBER'].forEach((c, i) => BIG[c].forEach((r, j) => { for (let k = 0; k < 5; k++) if (r[k] === 'x') s.px(x + 5 + i * 6 + k, y + 28 + j, BLK); }));
    // the first is a Wednesday. Crossed off to the 11th, then nobody did. Tuesday the 21st is circled
    const gx = x + 1, gy = y + 38, cw = 8, ch = 9;
    for (let i = 0; i <= 5; i++) s.rect(gx, gy + i * ch - 1, w - 2, 1, C(3)); for (let i = 1; i < 7; i++) s.rect(gx + i * cw, gy - 1, 1, 45, T(.62, S));
    for (let n = 1; n <= 30; n++) { const k = n + 2, X0 = gx + (k % 7) * cw + (n > 9 ? 1 : 3), Y0 = gy + (k / 7 | 0) * ch + 1; text(s, '' + n, X0, Y0, n <= 11 ? C(3) : k % 7 ? BLK : C(4), 6); if (n <= 11) s.line(X0 - 1, Y0 + 6, X0 + (n > 9 ? 6 : 4), Y0, C(2)); }
    // water, foxing, curling corners: only ever the paper, never the month
    if (d >= 1) {
      s.stain(x, y + 38, w, h - 38, F, (i, j) => { const e = wet(i, j); return e > 0 && e < .03 + (d - 1) * .02; });
      s.tones(x, y + 37, w, h - 37, (i, j, t) => { const e = wet(i, j); return e > 0 && e < .03 + (d - 1) * .02 ? .5 : e > 0 ? t * [1, .75, .62, .55][d] : t; });
      const cut = [0, 7, 13, 17][d];
      for (let j = 0; j < cut; j++) for (let i = 0; i < cut - j; i++) { const px = x + w - 1 - i, py = y + h - 1 - j, q = i + j; s.px(px + 1, py + 1, T(.08, P)); s.px(px, py, q < cut * .45 ? T(.1, P) : q < cut * .55 || q > cut - 2 ? BLK : T(q < cut * .8 ? 1.5 : .8, S)); }
      if (d >= 2) { const c2 = d === 3 ? 12 : 7; for (let j = 0; j < c2; j++) for (let i = 0; i < c2 - j; i++) s.px(x + i, y + h - 1 - j, i + j > c2 - 3 ? BLK : i + j > c2 * .5 ? T(1.2, S) : T(.1, P)); }
      if (d === 3) for (const [i, a, l] of [[9, 24, 46], [35, 24, 30], [51, 0, 40]]) for (let j = 0; j < l; j++) if (!(a + j > 26 && a + j < 36)) s.px(x + i + Math.sin(j / 9), y + a + j, C(4));
    }
    { const k = 23, a = gx + (k % 7) * cw + 4, b = gy + (k / 7 | 0) * ch + 3.5; for (let q = 0; q < 6.6; q += .08) s.px(a + Math.cos(q) * (6.4 + q * .1), b + Math.sin(q) * (5.4 + q * .1), C(5)); }
  }

  /* ---------- table under the calendar ---------- */
  function paintTable(s, d) {
    const x = 146, w = 98, y = 130;
    s.tones(x, y + 5, w + 4, 42, (i, j, t) => t * .35);
    for (const lx of [x + 4, x + w - 8]) { s.poly([[lx, y + 6], [lx + 5, y + 6], [lx + 4, y + 50], [lx + 1, y + 50]], BLK); s.rect(lx + 1, y + 6, 1, 42, T(1, S)); s.rect(lx + 2, y + 6, 1, 40, T(.45, S)); }
    s.rect(x - 1, y - 3, w + 2, 6, (i, j) => j === y - 3 ? T(1.3, S) : j === y + 2 ? BLK : j === y - 2 ? T(.95, S) : T(.62, S)); s.rect(x, y + 3, w, 12, BLK); s.rect(x + 1, y + 3, w - 2, 10, (i, j) => T(vnoise(i / 9, j / 1.5, 3) > .6 ? .3 : .45, S)); box(s, x + 30, y + 4, 38, 9, T(.55, S), T(.95, S), T(.2, S)); s.rect(x + 46, y + 7, 6, 3, BLK); s.rect(x + 47, y + 7, 4, 1, T(1.4, B));
    // under it: phone books, shoe box
    box(s, x + 14, 167, 28, 6, T(.5, X), T(1, X)); box(s, x + 16, 162, 25, 5, T(.6, S), T(1.1, S)); box(s, x + 15, 173, 28, 6, T(.4, P), T(.9, P)); s.rect(x + 17, 169, 9, 2, T(1.2, B)); s.rect(x + 18, 175, 9, 1, T(1.2, B));
    box(s, x + 52, 160, 27, 19, T(.5, S), T(1.1, S)); box(s, x + 50, 157, 31, 6, T(.7, S), T(1.2, S)); s.rect(x + 56, 167, 11, 6, T(1.3, B)); s.rect(x + 58, 169, 6, 1, C(4));
    // mail: grows, slides, reaches the floor
    const n = [2, 6, 10, 12][d];
    for (let i = 0; i < n; i++) { const ex = 148 + (hash(i, 4) * 5 | 0) + (i > 6 ? i - 6 : 0), ey = 125 - i * 2, ew = 22 + (hash(i, 6) * 5 | 0); s.rect(ex, ey, ew, 3, BLK); s.rect(ex + 1, ey, ew - 2, 2, T(i % 3 === 1 ? .8 : 1.4, B)); if (i % 3 === 0) s.rect(ex + 3 + i, ey, 4, 1, C(i % 2 ? 5 : 4)); }
    if (d >= 1) { const q = 125 - n * 2; s.poly([[150, q + 1], [168, q - 6], [174, q - 1], [157, q + 3]], BLK); s.poly([[151, q + 1], [168, q - 5], [172, q - 2], [157, q + 2]], T(1.4, B)); s.rect(158, q - 2, 7, 1, C(5)); }
    if (d >= 2) for (const [ex, ey, a] of [[154, 181, 0], [176, 184, 1], [164, 188, 0], [196, 182, 1]]) { s.poly([[ex, ey], [ex + 17, ey - 2 + a * 3], [ex + 20, ey + 4 + a * 2], [ex + 2, ey + 6]], BLK); s.poly([[ex + 1, ey + 1], [ex + 16, ey - 1 + a * 3], [ex + 18, ey + 4 + a * 2], [ex + 3, ey + 5]], T(1.2, B)); s.rect(ex + 5, ey + 2, 6, 1, a ? C(5) : T(.4, B)); }
    // dish: spare key on its red tag, coins
    const k = 178; s.ellipse(k + 6, 125, 8, 3, BLK); s.ellipse(k + 6, 124, 7, 2, T(1.1, S)); s.ellipse(k + 6, 124, 5, 1.2, BLK); s.line(k + 3, 124, k + 8, 120, T(1.5, B)); s.ellipse(k + 9, 119, 2, 2, T(1.3, B)); s.px(k + 9, 119, BLK); s.rect(k + 10, 121, 3, 4, C(4)); if (d >= 1) { s.rect(k + 1, 123, 3, 1, T(1.3, B)); s.px(k + 5, 125, T(1.2, B)); }
    // answering machine: wide wedge, cassette window, red digit, red light, handset on its back
    const m = 196;
    s.tones(m - 2, 126, 48, 3, (i, j, t) => t * .3);
    s.poly([[m, 128], [m + 3, 112], [m + 40, 112], [m + 43, 128]], BLK); s.poly([[m + 1, 127], [m + 4, 113], [m + 39, 113], [m + 42, 127]], (i, j) => T(j < 114 ? 1.3 : j > 124 ? .25 : .62, S)); s.rect(m + 1, 123, 41, 1, T(1.1, S)); s.rect(m + 1, 124, 41, 1, BLK);
    s.rect(m + 6, 114, 16, 8, BLK); s.rect(m + 7, 115, 14, 1, T(1.2, B)); for (const q of [9, 16]) { s.rect(m + q, 117, 3, 3, T(1.3, B)); s.px(m + q + 1, 118, BLK); }
    s.rect(m + 24, 114, 7, 8, BLK); text(s, '' + [1, 3, 6, 9][d], m + 26, 115, C(5), 6); for (let i = 0; i < 3; i++) s.rect(m + 9 + i * 7, 125, 4, 1, T(1.2, B)); s.rect(m + 34, 116, 4, 4, BLK);
    s.curve([[m + 3, 111], [m + 6, 106], [m + 20, 105], [m + 34, 106], [m + 38, 111]], BLK, 6); s.curve([[m + 4, 110], [m + 7, 106], [m + 20, 105], [m + 33, 106], [m + 37, 110]], T(.66, S), 3); s.curve([[m + 7, 104], [m + 20, 103], [m + 33, 104]], T(1.3, S)); s.rect(m + 1, 109, 8, 4, BLK); s.rect(m + 34, 109, 8, 4, BLK); s.rect(m + 2, 110, 5, 2, T(.7, S)); s.rect(m + 35, 110, 5, 2, T(.7, S));
    for (let i = 0; i < 26; i++) { const a = i * 1.5; s.px(m + 45 + Math.cos(a) * 2, 124 + i * 1.7, BLK); s.px(m + 45 + Math.cos(a) * 2, 123 + i * 1.7, T(1.1, S)); } box(s, m + 42, 165, 8, 7, T(1, B), T(1.3, B)); s.px(m + 44, 168, BLK); s.px(m + 47, 168, BLK);
    if (d >= 2) { s.tones(x, y - 3, w, 18, (i, j, t) => vnoise(i / 10, j / 5, 33) > .55 ? t * .5 : t); s.rect(x + 20, y + 3, 1, 14, T(.7, V)); s.rect(x + 71, y + 3, 1, 22, T(.7, V)); }
    if (d === 3) for (const [a, b, r] of [[164, 128, 9], [236, 128, 8]]) { s.blot(a, b, r, 3, T(.3, V), a, .4); for (let i = 0; i < 8; i++) s.px(a + (hash(i, a) - .5) * r * 2, b - hash(i, 7) * 4, T(1.3, S)); }
  }

  /* ---------- radiator end ---------- */
  function paintRadiator(s, d) {
    // the two of them on the pier
    const tl = d >= 1 ? 1 : 0;
    s.poly([[253, 60 - tl * 2], [279, 60 + tl * 2], [278 - tl, 90 + tl], [252 - tl, 88]], BLK); s.poly([[254, 61 - tl * 2], [278, 61 + tl * 2], [277 - tl, 89 + tl], [253 - tl, 87]], T(1, B)); s.poly([[256, 63], [276, 64], [275, 86], [255, 85]], BLK); s.poly([[257, 64], [275, 65], [274, 85], [256, 84]], (x, y) => T(y < 74 ? .95 : .4, S));
    s.rect(260, 72, 5, 13, BLK); s.ellipse(262, 70, 2, 2.5, T(1.4, B)); s.rect(260, 67, 5, 2, BLK); s.rect(267, 74, 5, 11, (x, y) => y % 3 ? T(.7, X) : BLK); s.ellipse(269, 72, 2, 2.5, T(1.4, B)); s.rect(267, 69, 5, 2, BLK);
    if (d >= 2) { s.path([[257, 66], [263, 74], [261, 80], [268, 85]], T(1.5, S)); s.rect(266, 66, 9, 19, (x, y) => vnoise(x / 3, y / 4, 3) > .42 ? T(.36, M) : null); }
    // thermostat
    s.ellipse(256, 104, 5, 5, BLK); s.ellipse(256, 104, 4, 4, T(1.1, B)); s.ellipse(256, 104, 2, 2, T(.5, B)); s.line(256, 104, 258, 101, C(5)); s.rect(255, 109, 2, 8, T(.4, P));
    // pipe up the corner
    s.rect(284, 8, 6, 160, x => [BLK, T(.6, B), T(1.3, B), T(.6, B), T(.25, B), BLK][x - 284]); for (const y of [24, 84, 126]) box(s, 282, y, 10, 5, T(.6, B), T(1.3, B)); if (d >= 1) s.stain(284, 60, 6, 108, F, (x, y) => vnoise(x / 2, y / 9, 3) > .6 - d * .06);
    const x = 247, y = 134;
    s.tones(x - 3, y - 6, 40, 48, (i, j, t) => t * .5); s.rect(x - 1, y, 38, 41, BLK);
    for (let i = 0; i < 7; i++) { const a = x + i * 5; s.rect(a, y + 1, 4, 38, (u, v) => T(v < y + 3 ? 1.3 : [1.2, .85, .5, .25][u - a] * (v > y + 30 ? .7 : 1), B)); s.px(a, y + 1, BLK); s.px(a + 3, y + 1, BLK); s.rect(a + 1, y + 39, 2, 5, BLK); }
    s.rect(x, y + 9, 35, 1, T(.3, B)); s.rect(x, y + 31, 35, 1, T(.3, B)); s.rect(281, 164, 6, 4, BLK); s.rect(281, 165, 6, 2, T(.8, B)); s.rect(279, 158, 5, 6, BLK); s.rect(280, 159, 3, 4, T(.9, X));
    if (d >= 1) s.stain(x, y, 35, 40, F, (i, j) => vnoise(i / 3, j / 8, 19) > .8 - d * .1);
    // socks drying, forgotten
    const sock = (a, l, r) => { s.poly([[a, y - 1], [a + 6, y - 1], [a + 6, y + l], [a + 10, y + l + 3], [a + 8, y + l + 6], [a, y + l + 4]], BLK); s.poly([[a + 1, y], [a + 5, y], [a + 5, y + l], [a + 9, y + l + 3], [a + 7, y + l + 5], [a + 1, y + l + 3]], (i, j) => T((j - y) % 5 === 2 ? .3 : 1.1, r)); };
    sock(x + 4, 11, S); sock(x + 18, 14, X);
    if (d >= 2) { s.blot(262, 182, 20, 4, T(.1, V), 4, .3); s.rect(254, 181, 9, 1, T(1.2, S)); s.rect(270, 183, 5, 1, T(1.2, S)); }
  }

  function bulb(s, d, t) {
    const a = Math.sin(t * 1.1) * .035 + Math.sin(t * .43) * .02, bx = 166, y = 19, x = bx + a * 42;
    s.rect(bx - 5, 0, 11, 3, BLK); s.rect(bx - 4, 0, 9, 1, T(1, B)); s.line(bx, 2, x, y - 8, BLK); s.line(bx + 1, 2, x + 1, y - 8, T(1, B));
    s.rect(x - 2, y - 8, 5, 5, BLK); s.rect(x - 1, y - 7, 3, 3, T(.8, B));
    const on = d < 2 && !(d === 1 && (t / 5) % 1 > .86 && hash(Math.floor(t * 13), 3) > .5);
    s.ellipse(x, y, 4, 4.5, BLK); s.ellipse(x, y, 3, 3.5, on ? BONE : T(.5, S));
    if (!on) { s.px(x - 1, y - 1, BONE); s.line(x - 1, y + 1, x + 1, y - 1, BLK); }
    else for (const [i, j] of [[-7, -1], [7, -1], [-6, 5], [6, 5], [0, 8], [-9, 2], [9, 2]]) s.px(x + i, y + j, C(d ? 3 : 1));
    if (d >= 1) s.path([[bx - 5, 1], [bx - 12, 5], [bx - 20, 2]], C(2)); // web
  }

  BW.rooms.hallway = {
    name: 'HALLWAY',
    maraX: 340,
    spots: { door: [10, 34, 70, 142], coats: [90, 34, 57, 120], mirror: [148, 50, 30, 48], calendar: [182, 20, 60, 80], phone: [192, 101, 50, 29], floor: [334, 144, 118, 40] },
    paint(s, d) {
      paintWalls(s, d);
      paintRot(s, d);
      paintFloor(s, d);
      paintPassage(s, d);
      paintDoor(s, d);
      paintIntercom(s, d);
      paintMirror(s, d);
      paintCalendar(s, d);
      paintRadiator(s, d);
      paintTable(s, d);
      paintCoats(s, d);
      const L = new BW.Light(480, 270); this.light(L, d); settle(s, L);
    },
    light(L, d) {
      if (d === 0) { L.ambient(.42); L.point(150, 60, 240, 190, .66); L.point(105, 100, 60, 80, .25); L.point(116, 178, 60, 24, .5); L.poly([[470, 150], [480, 150], [480, 200], [360, 176], [380, 150]], .5); L.point(400, 158, 90, 40, .3); }
      else if (d === 1) { L.ambient(.36); L.point(160, 60, 200, 160, .6); L.point(105, 100, 60, 80, .2); L.point(116, 178, 60, 24, .4); L.point(400, 156, 80, 34, .4); }
      else if (d === 2) { L.ambient(.24); L.poly([[80, 8], [250, 44], [262, 150], [80, 78]], .7, (x, y) => clamp(1.15 - (x - 80) / 260)); L.point(44, 20, 70, 40, .4); L.point(44, 178, 70, 22, .6); L.point(220, 116, 50, 34, .35); L.point(392, 158, 100, 40, .95); L.point(392, 84, 100, 90, .4); L.point(110, 160, 120, 60, .25); }
      else { L.ambient(.15); L.poly([[80, 10], [250, 44], [256, 104], [80, 52]], .9, (x, y) => clamp(1.1 - (x - 80) / 300)); L.point(44, 20, 60, 34, .4); L.point(44, 179, 110, 30, .9); L.point(180, 150, 110, 40, .25); L.point(44, 100, 60, 90, .22); L.point(118, 112, 44, 80, .5); L.point(222, 116, 34, 24, .5); L.point(392, 162, 92, 40, 1.05); L.point(392, 84, 110, 100, .6); }
    },
    animate(s, d, t) {
      const fr = x => x - Math.floor(x);
      bulb(s, d, t);
      // message light: a few blinks, then a rest
      const c = fr(t / 2.4) * 2.4, on = c < 1.5 && fr(c * 2) < .5; s.rect(231, 117, 2, 2, on ? C(5) : C(4)); if (on) { s.px(231, 117, BONE); s.px(230, 115, C(5)); s.px(233, 115, C(5)); s.px(234, 118, C(4)); }
      // feet on the landing: a gap in the strip of light under the door, there and back
      const cyc = fr(t / 14) * 14; if (cyc < 5) { const w = cyc < 1.8 ? cyc / 1.8 * 34 : cyc < 3.4 ? 34 : 34 + (cyc - 3.4) / 1.6 * 46, st = Math.floor(cyc * 3) % 2; s.rect(clamp(6 + w, 13, 69), 174, 6, 2, BLK); s.rect(clamp(16 + w + st, 13, 70), 174, 5, 2, BLK); if (cyc > 1.9 && cyc < 3.3) s.px(44, 62, BLK); }
      // dust in the light
      for (let i = 0; i < 16; i++) { const x = 100 + fr(hash(i, 1) + t * .006 * (1 + hash(i, 4))) * 150, y = 22 + fr(hash(i, 2) + t * .012 * (1 + hash(i, 3))) * 90; if (fr(t * .4 + hash(i, 6)) < .6 && (d < 2 ? hash(i, 5) > .3 : y > 10 + (x - 80) * .3 && y < 60 + (x - 80) * .3)) s.px(x, y, C(d < 2 ? 1 : 3)); }
      // moth, once the coats have been left long enough
      if (d >= 1) { const q = t * 1.7, x = 122 + Math.sin(q) * 16 + Math.sin(q * 2.7) * 5, y = (d === 1 ? 40 : 78) + Math.cos(q * 1.3) * 11, f = fr(t * 9) < .5 ? 1 : 0; s.px(x, y, BONE); s.px(x - 1, y - f, C(3)); s.px(x + 1, y - f, C(3)); }
      if (d >= 2) for (const [x, y0, l, p] of [[392, 60, 100, 3.7], [303, 48, 92, 5.3]]) { const q = fr(t / p); if (q < .22) s.rect(x, y0 + (q / .22) ** 2 * l, 1, 3, BONE); else if (q < .3 && x > 380) { s.rect(x - 4, 164, 9, 1, BONE); s.rect(x - 1, 163, 3, 1, C(3)); } }
      if (d === 3) { // the dip takes a breath
        const b = .5 + .5 * Math.sin(t * 1.05); for (const [x, y, w] of [[368, 163, 5], [374, 168, 6], [404, 169, 7], [416, 163, 4]]) s.rect(x + (b * 3 | 0), y, w - (b * 2 | 0), 1, BONE); s.rect(384 - (b * 4 | 0), 161, 3, 1, C(3)); s.rect(401 + (b * 4 | 0), 165, 3, 1, C(3));
      }
    }
  };
})();
