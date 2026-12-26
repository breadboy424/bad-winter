/* BAD WINTER :: room_kitchen.js
   Flat-on stage. Fridge | pipe | THE STAIN + toaster | mug, sink, window | cabinets, coffee, stove | hall doorway.
   The table sits in front of everything on the right. */
(function () {
  const BW = globalThis.BW, { T, C, hash, vnoise, fbm, clamp, smooth, lerp } = BW;
  const { P, R, B, K, V, X, M, S, D } = BW.R;
  const BLK = C(0), BONE = C(1);
  const HOR = 100;                                   // eye level
  const CT = 121;                                    // counter top (back edge)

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

  /* ---------- wall ---------- */
  function paper(x, y) {
    const u = ((x + 3) % 14 + 14) % 14;
    if (u === 0 || u === 8) return T(.2, P);
    if (u > 8) {                                       // narrow plum stripe with a sprig
      const v = (y + ((x + 3) / 14 | 0) % 2 * 9) % 18, c = u - 11;
      if ((c === 0 && v < 6) || (Math.abs(c) === 1 && (v === 1 || v === 3))) return T(.66, P);
      return T(.34, P);
    }
    return T(.655, P);
  }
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

  /* the stain: >0 inside. grows with decay */
  const LOBES = [
    [[118, 80, 19, 17], [131, 71, 12, 12]],
    [[121, 82, 33, 28], [129, 48, 21, 30], [105, 58, 17, 23]],
    [[122, 66, 50, 58]],
    [[124, 60, 98, 92]]];
  function stainF(d, x, y) {
    let m = 9;
    for (const [a, b, rx, ry] of LOBES[d]) { const q = Math.hypot((x - a) / rx, (y - b) / ry); m = Math.min(m, q); }
    let f = 1 - m + (fbm(x / 13, y / 15, 31 + d, 3) - .5) * [.5, .6, .8, .9][d];
    if (d >= 1) f += .3 * smooth(.5, .9, vnoise(x / 9, y / 60, 77)) * smooth(110, 40, y);   // tongues climbing
    return f;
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

  /* one strip of wallpaper that has let go: falls from (x,y), rolls up at the end */
  function curl(s, x, y, w, len, roll, lean = .3, tone = .8) {
    let a = Math.PI / 2 - .5, z = 0, yy = y;
    shadow(s, x + 2, y, w + 5, len + 6, .45);
    const total = len + roll * 7;
    for (let k = 0; k < total; k += .5) {
      const bend = k < len * .55 ? .012 : .5 / (roll * (1 - .55 * (k - len * .55) / (total - len * .55)));
      a -= bend * .5; z += Math.cos(a) * .5; yy += Math.sin(a) * .5;
      const X0 = Math.round(x + z * lean), Y = Math.round(yy), sh = .5 + .5 * Math.sin(a + .5);
      const t = k < 3 ? .3 : step(clamp(tone * (.35 + .65 * sh)), 2, .5);
      s.rect(X0, Y, w, 1, (i) => i === X0 || i === X0 + w - 1 ? BLK : i === X0 + 1 ? T(Math.min(1, t + .35), S) : (i - X0) % 14 === 6 ? T(t * .7, S) : T(t, S));
    }
  }

  function paintWall(s, d) {
    s.rect(0, 0, 480, 200, paper);
    // paper seams / old scuffs
    for (const sx of [39, 95, 151, 207, 263, 319, 375, 431]) s.rect(sx, 0, 1, 124, T(.12, P));
    // ceiling line + picture rail
    s.rect(0, 0, 480, 7, T(.12, P)); s.rect(0, 7, 480, 2, T(.62, P)); s.rect(0, 9, 480, 1, BLK);
    s.tones(0, 10, 480, 5, (x, y, t) => t * .55);
    if (d >= 1) {                                      // damp creeping from the ceiling
      s.tones(0, 0, 480, 124, (x, y, t) => {
        const f = fbm(x / 30, y / 26, 12, 3) + (d - 1) * .1 - y / 330 - .43 - (d === 1 ? .1 * smooth(60, 20, Math.abs(x - 128)) : 0);
        return f > .015 ? t * (d >= 2 ? .42 : .6) : f > 0 ? t * .15 : t;
      });
    }
    const f = (x, y) => stainF(d, x, y);
    if (d <= 1) {
      s.rect(60, 10, 130, 112, (x, y) => {
        const v = f(x, y), p = paper(x, y);
        if (v < (d ? -.13 : -.24)) return null;
        if (v < 0) return T(p.t * .55, P);                       // paper gone dark with damp, pattern still there
        if (v < .075) return T(0, V);                            // tide line
        const n = fbm(x / 10, y / 10, d ? 41 : 46, 2);
        if (v < .2) return T(.66, V);
        if (v < .24) return T(.05, V);                           // an older tide line inside it
        if (v < .42 + (n - .5) * .5) return T(.34, V);
        if (v < .5 + (n - .5) * .5) return T((x + y) & 1 ? .34 : .66, M);
        return x < 124 && n > .52 ? T(.66, M) : T(n > .4 ? .34 : .04, M);
      });
      // wet gloss
      const gl = d ? [[104, 58], [105, 58], [118, 47], [119, 47], [120, 47], [116, 66], [117, 66], [131, 78], [132, 78], [128, 60], [139, 70], [110, 84]] : [[111, 74], [112, 73], [113, 73], [128, 70], [129, 70], [134, 78]];
      for (const g of gl) s.px(g[0], g[1], T(1, S));
      // runs
      const runs = d ? [[98, 78, 40], [108, 88, 30], [127, 92, 26], [141, 74, 46], [146, 80, 24]] : [[131, 92, 26], [109, 90, 12]];
      for (const [x, y, l] of runs) { s.rect(x, y, 1, l, T(.06, V)); s.px(x, y + l, T(.7, S)); }
      if (d === 1) {                                   // seams lifting: a lit lip and a black slot
        for (const [x, y, l, q] of [[95, 22, 58, 5], [151, 40, 46, 4], [39, 14, 30, 3], [263, 74, 16, 3], [375, 86, 30, 4]]) for (let i = 0; i < l; i++) {
          const w = Math.round(Math.sin(i / l * Math.PI) * q); if (w <= 0) continue;
          s.rect(x - w, y + i, w, 1, BLK); s.px(x - w - 1, y + i, T(.95, S)); s.rect(x + 1, y + i, 2, 1, T(.15, P));
        }
      }
      return;
    }
    if (d === 2) {
      s.rect(60, 10, 130, 112, (x, y) => f(x, y) > -.16 ? T(paper(x, y).t * .4, P) : null);
      // torn-back field of plaster
      const torn = (x, y) => {
        const e = 6 * (vnoise(x / 5, y / 9, 3) - .5);
        return y > 18 + e + Math.abs(x - 118) * .28 && x > 84 + e && x < 164 + e - (y > 80 ? (y - 80) * .2 : 0) && y < 122;
      };
      s.rect(60, 10, 130, 112, (x, y) => {
        if (!torn(x, y)) return torn(x + 2, y) || torn(x - 2, y) || torn(x, y + 2) ? T(.92, S) : null;
        if (!torn(x - 1, y) || !torn(x, y - 1) || !torn(x - 2, y)) return BLK;
        const [t, q] = flesh(x, y, 1, .7), v = f(x, y);
        return t > .95 && q ? T(1, S) : T(clamp(t + .12), v > .3 && q > .35 ? M : V);
      });
      return;
    }
    // d === 3 : it is the wall now
    s.rect(0, 10, 480, 113, (x, y) => {
      const v = f(x, y);
      if (v < 0) return v > -.05 ? T(.9, S) : v > -.09 ? T(.05, P) : null;
      if (v < .035) return BLK;
      const [t, q] = flesh(x, y, -1, .7, 5, 1.35);
      return t > .95 && q ? T(1, S) : T(clamp(t + .14), v > .3 && q > .3 ? M : V);
    });
  }
  /* veins + slack paper over the swollen wall (stage 3), curls (stage 2) */
  function paintPeel(s, d) {
    if (d === 2) {
      s.path([[112, 40], [114, 52], [110, 63], [113, 74], [109, 84]], T(.62, M)); s.path([[114, 52], [122, 58], [125, 68]], T(.62, M));
      s.path([[140, 50], [136, 62], [141, 74], [138, 90]], T(.05, V));
      for (const [x, y, l] of [[101, 60, 55], [119, 72, 26], [133, 70, 28], [147, 66, 52]]) { s.rect(x, y, 1, l, T(.04, V)); s.px(x, y + l, T(1, S)); s.px(x + 1, y + (l >> 1), T(.9, S)); }
      for (const [x, y] of [[106, 47], [107, 46], [108, 46], [127, 55], [128, 54], [118, 63], [143, 58], [144, 58], [131, 80]]) s.px(x, y, T(1, S));
      curl(s, 118, 12, 17, 26, 5, .5, 1.5);
      roll(s, 95, 22, 81, 84, 3, 15);
      roll(s, 108, 16, 101, 41, 2, 9);
      roll(s, 150, 58, 163, 99, 3, 13);
      roll(s, 140, 14, 153, 38, 3, 10);
      // loose paper elsewhere in the room
      curl(s, 263, 78, 12, 12, 3, .5, .7); curl(s, 376, 24, 12, 26, 4, .6, .7);
    } else if (d === 3) {
      const vein = (p, w, r = M, t = .68) => { s.curve(p.map(q => [q[0] - 1, q[1] + 1]), T(.02, V), k => w * (1 - k) + 1); s.curve(p, T(t, r), k => w * (1 - k * .8)); };
      vein([[122, 92], [114, 76], [119, 58], [106, 42], [110, 24], [100, 12]], 2.6);
      vein([[119, 58], [134, 46], [140, 30], [154, 20]], 2);
      vein([[114, 76], [98, 70], [90, 56], [78, 50], [72, 34]], 2);
      vein([[124, 88], [142, 80], [150, 66], [168, 62], [176, 48], [180, 26]], 2.2);
      vein([[150, 66], [146, 54], [152, 42]], 1.4); vein([[98, 70], [88, 82], [84, 98], [76, 108]], 1.6);
      vein([[106, 42], [92, 34], [86, 22]], 1.3); vein([[142, 80], [156, 90], [160, 104]], 1.5); vein([[134, 46], [128, 36], [130, 22]], 1.2);
      curl(s, 74, 12, 14, 14, 4, .6, .8); curl(s, 160, 12, 15, 22, 5, .7, .8); curl(s, 250, 72, 12, 18, 4, .6, .7); curl(s, 376, 12, 12, 40, 5, .6, .7);
      // sagging bag of paper, split
      for (const [x, y, l] of [[93, 60, 60], [103, 48, 44], [112, 80, 16], [129, 56, 38], [137, 84, 36], [149, 74, 46], [158, 66, 52], [170, 80, 40]]) { s.rect(x, y, 1, l, T(.03, V)); s.rect(x, y + l - 2, 1, 3, T(1, S)); if (l > 40) s.px(x + 1, y + (l >> 1), T(1, S)); }
      for (const [x, y, w] of [[100, 50, 4], [126, 66, 5], [116, 38, 3], [141, 60, 4], [90, 90, 3], [155, 82, 4], [132, 26, 3], [108, 68, 3]]) { s.rect(x, y, w, 1, T(1, S)); s.px(x - 1, y + 1, T(1, S)); }
    }
  }

  function paintPipe(s, d) {
    const pipeV = (x, y, h) => { s.rect(x, y, 7, h, i => [BLK, T(.4, B), T(1, B), T(.7, B), T(.36, B), T(.2, B), BLK][i - x]); };
    pipeV(66, 0, 122);
    // branch toward the sink
    s.rect(72, 17, 116, 6, (i, j) => [BLK, T(.8, B), T(.5, B), T(.36, B), T(.15, B), BLK][j - 17]);
    for (const [x, y, w, h] of [[64, 14, 11, 12], [64, 78, 11, 7], [118, 15, 6, 10], [64, 112, 11, 5]]) box(s, x, y, w, h, T(.5, B), T(.95, B), T(.2, B));
    s.rect(91, 14, 3, 3, BLK); s.rect(166, 14, 3, 3, BLK);
    // valve wheel
    s.ellipse(69, 58, 6, 6, BLK); s.ellipse(69, 58, 5, 5, T(.6, X)); s.ellipse(69, 58, 3, 3, T(.1, X)); s.rect(65, 58, 9, 1, T(.75, X)); s.rect(69, 54, 1, 9, T(.75, X)); s.px(66, 55, T(1, R));
    if (d >= 1) { // rag knotted round the joint, rust
      s.poly([[62, 22], [77, 21], [78, 30], [74, 33], [76, 42], [70, 36], [66, 44], [64, 34], [61, 30]], BLK);
      s.poly([[63, 23], [76, 22], [77, 29], [73, 32], [74, 38], [70, 34], [67, 41], [65, 33], [62, 29]], (x, y) => T((x + y) % 5 === 0 ? .1 : d > 1 ? .4 : .6, S));
      s.stain(66, 84, 7, 38, F_(d), (x, y) => hash(x >> 1, y >> 2, 3) < .3 + d * .15);
    }
    if (d >= 2) { s.stain(72, 17, 116, 6, M, (x, y) => vnoise(x / 6, 1, 4) > .5); for (const [x, l] of [[99, 7], [121, 13], [142, 5]]) { s.rect(x, 23, 1, l, T(.8, S)); } }
  }
  const F_ = d => BW.R.F;

  function paintWindow(s, d) {
    const x = 186, y = 26, w = 60, h = 64;
    box(s, x - 5, y - 5, w + 10, h + 10, T(.75, B), T(1, B), T(.4, B));
    s.rect(x - 1, y - 1, w + 2, h + 2, BLK);
    const night = d >= 2;
    // sky
    s.rect(x, y, w, h, (i, j) => night ? BLK : T(lerp(d ? .7 : .98, d ? .62 : .8, (j - y) / h), S));
    // brick building opposite
    const bx = x + 14;
    s.rect(bx, y + 9, w - 14, h - 9, (i, j) => {
      const r = (j - y) >> 2, m = (j - y) % 4 === 0 || (i + (r & 1) * 4) % 8 === 0;
      return night ? T(m ? .02 : d === 3 ? .12 : .3, D) : m ? T(.08, P) : hash((i + (r & 1) * 4) >> 3, r, 6) > .82 ? T(.6, P) : T(.34, P);
    });
    s.rect(bx - 2, y + 7, w - 12, 3, night ? T(.7, D) : T(.95, S)); s.rect(bx - 2, y + 10, w - 12, 1, BLK);
    if (!night) { s.rect(bx + 5, y + 1, 5, 6, T(.3, P)); s.rect(bx + 4, y, 7, 1, T(1, S)); }
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const X0 = bx + 5 + a * 14, Y0 = y + 15 + b * 17, lit = a === 1 && b === 1;
      s.rect(X0 - 1, Y0 - 1, 9, 12, BLK);
      if (lit && d < 3) { s.rect(X0, Y0, 7, 10, BONE); s.rect(X0 + 3, Y0, 1, 10, C(3)); s.rect(X0, Y0 + 4, 7, 1, C(3)); if (d >= 1) { s.rect(X0 + 1, Y0 + 5, 3, 5, C(2)); s.rect(X0 + 1, Y0 + 3, 2, 2, C(2)); } }
      else s.rect(X0, Y0, 7, 10, (i, j) => T(night ? .12 : (i - X0 + j - Y0) % 9 < 2 ? .5 : .14, night ? D : P));
      s.rect(X0 - 1, Y0 + 11, 9, 1, night ? T(.8, D) : T(1, S));
    }
    // fire escape
    const fe = night ? BLK : BLK;
    for (const Y0 of [y + 28, y + 45]) { s.rect(x + 41, Y0, 19, 1, fe); for (let i = 0; i < 19; i += 3) s.rect(x + 41 + i, Y0 - 5, 1, 5, fe); s.rect(x + 41, Y0 - 5, 19, 1, fe); }
    s.line(x + 44, y + 45, x + 55, y + 28, fe); s.line(x + 46, y + 45, x + 57, y + 28, fe);
    // snow on the outside ledge
    s.rect(x, y + h - 8, w, 8, (i, j) => j > y + h - 5 - 3 * vnoise(i / 9, 0, 2) ? T(night ? .66 : 1, S) : null);
    // condensation
    if (d >= 1) s.rect(x, y + 34, w, 30, (i, j) => vnoise(i / 5, 0, 8) * 26 + y + 38 < j && !(j > y + h - 6) ? T(night ? .2 : .72, night ? P : S) : null);
    // sashes
    s.rect(x, y + 30, w, 5, (i, j) => [BLK, T(1, B), T(.75, B), T(.5, B), BLK][j - y - 30]); s.rect(x + 29, y, 3, h, (i) => i === x + 29 ? T(.95, B) : i === x + 30 ? T(.5, B) : BLK);
    s.rect(x + 27, y + 28, 7, 3, T(1, B)); s.rect(x + 27, y + 31, 7, 1, BLK); // latch
    if (d >= 2) { s.path([[x + 36, y + 62], [x + 41, y + 52], [x + 39, y + 45], [x + 48, y + 36]], T(1, S)); s.path([[x + 41, y + 52], [x + 50, y + 55], [x + 58, y + 50]], T(1, S)); s.line(x + 37, y + 44, x + 46, y + 56, T(.75, B), 3); }
    // inside sill
    box(s, x - 8, y + h + 3, w + 16, 6, T(.8, B), T(1, B), T(.3, B));
    if (d >= 1) s.stain(x - 8, y + h + 3, w + 16, 6, BW.R.F, (i, j) => vnoise(i / 4, j, 5) > .55);
    // curtain, thin cotton on a sprung wire
    const sag = d >= 2 ? 1 : 0;
    s.rect(x - 7, y - 7, w + 14, 1, BLK); s.rect(x - 7, y - 8, w + 14, 1, T(1, B));
    const cloth = (X0, X1, Y0, Y1, sd) => s.rect(X0, Y0, X1 - X0, Y1 - Y0, (i, j) => {
      const e = Y1 - 4 - 3 * vnoise(i / 4, sd, 7), wv = Math.sin((i - X0) * .95 + Math.sin(j / 9 + sd) * .8);
      if (j > e) return null; if (i === X0 || i === X1 - 1 || j >= e - 1) return BLK;
      const t = wv > .35 ? .95 : wv > -.4 ? .62 : .33; return j % 11 === 4 && wv > -.4 ? T(.3, S) : T(t * (d >= 2 ? .75 : 1), S);
    });
    cloth(x - 7, x + 9, y - 6, y + 48, 1);
    if (!sag) cloth(x + w - 8, x + w + 7, y - 6, y + 48, 2);
    else { cloth(x + w - 4, x + w + 9, y + 12, y + 74, 3); s.path([[x + w + 7, y - 7], [x + w - 2, y + 4], [x + w + 2, y + 13]], T(.9, B)); }
    // things on the sill: jar, pot with a dead stalk, soap
    const sy = y + h + 3;
    s.rect(x + 34, sy - 9, 9, 9, BLK); s.rect(x + 35, sy - 8, 7, 8, i => T(i === x + 35 ? 1 : .5, B)); s.rect(x + 34, sy - 10, 9, 2, T(.9, B)); // jam jar
    s.poly([[x + 14, sy - 8], [x + 25, sy - 8], [x + 23, sy], [x + 16, sy]], BLK); s.rect(x + 16, sy - 7, 7, 6, i => T(i < x + 18 ? .7 : .42, X)); s.rect(x + 14, sy - 9, 11, 2, T(.75, X));
    if (d === 0) { s.curve([[x + 19, sy - 9], [x + 18, sy - 16], [x + 20, sy - 21]], BLK); s.ellipse(x + 16, sy - 15, 2, 1, BLK); s.ellipse(x + 22, sy - 18, 2, 1, BLK); s.ellipse(x + 20, sy - 22, 2, 1.5, BLK); }
    else { s.curve([[x + 19, sy - 9], [x + 18, sy - 15], [x + 22, sy - 17], [x + 26, sy - 12]], d >= 2 ? T(.8, S) : BLK); s.px(x + 27, sy - 11, BLK); s.px(x + 24, sy - 1, BLK); }
  }

  function paintClock(s, d) {
    const x = 170, y = d >= 3 ? 47 : 44;
    s.ellipse(x, y, 10, 10, BLK); s.ellipse(x, y, 9, 9, T(.55, B)); s.ellipse(x, y, 7.5, 7.5, BLK); s.ellipse(x, y, 7, 7, T(1, B));
    const tilt = d >= 3 ? .5 : 0;
    for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI + tilt; s.px(x + Math.sin(a) * 6, y - Math.cos(a) * 6, BLK); }
    if (d >= 1) s.stain(x - 9, y - 9, 19, 19, BW.R.F, (i, j) => j > y + 1 && vnoise(i / 3, j / 3, 2) > .5);
    if (d >= 2) { s.line(x - 5, y - 5, x + 2, y + 1, BLK); s.line(x + 2, y + 1, x + 6, y + 2, BLK); }
  }

  /* ---------- right-hand wall units ---------- */
  function panelDoor(s, x, y, w, h, t = .6, r = P, knob = 1) {
    box(s, x, y, w, h, T(t, r), T(Math.min(1, t + .3), r), T(t * .4, r));
    s.frame(x + 4, y + 4, w - 8, h - 8, T(t * .3, r)); s.rect(x + 5, y + h - 5, w - 9, 1, T(Math.min(1, t + .3), r)); s.rect(x + w - 5, y + 5, 1, h - 9, T(Math.min(1, t + .3), r));
    if (knob) { const kx = knob > 0 ? x + w - 4 : x + 2; const ky = y + (h > 40 && y < 60 ? h - 10 : 9); s.rect(kx - 1, ky - 1, 4, 4, BLK); s.rect(kx, ky, 2, 2, T(1, B)); }
  }
  function paintCabinets(s, d) {
    const x = 256, y = 18, w = 64, h = 52;
    s.tones(x + 2, y + h, w + 2, 9, (i, j, t) => t * .4);
    box(s, x, y, w, h, T(.1, P), T(.5, P));
    s.rect(x - 2, y - 2, w + 4, 3, T(.8, P)); s.rect(x - 2, y - 3, w + 4, 1, BLK);
    // inside, seen when the door goes
    s.rect(x + 33, y + 26, 28, 2, T(.5, P));
    for (const [cx, cw, ch, r] of [[35, 7, 11, S], [43, 6, 8, X], [50, 9, 13, B]]) { box(s, x + cx, y + 26 - ch, cw, ch, T(.65, r), T(1, r)); s.rect(x + cx + 1, y + 26 - ch + 4, cw - 2, 3, T(.2, r)); }
    s.ellipse(x + 41, y + 47, 7, 3, T(.8, B)); s.ellipse(x + 41, y + 45, 7, 3, T(.4, B)); s.ellipse(x + 41, y + 44, 7, 3, T(.9, B)); box(s, x + 51, y + 38, 8, 11, T(.5, S), T(.9, S));
    panelDoor(s, x + 1, y + 1, 31, h - 2, .62, P, 1);
    if (d < 2) panelDoor(s, x + 32, y + 1, 31, h - 2, .62, P, -1);
    else { // hanging from the bottom hinge
      const a = d === 3 ? 6 : 0;
      const Q = [[x + 62, y + 14], [x + 38 - a, y + 34 + a], [x + 60 - a, y + 72 + a], [x + 85, y + 50]];
      s.poly(Q.map(q => [q[0] + 3, q[1] + 3]), BLK); s.poly(Q, BLK);
      const c = [(Q[0][0] + Q[2][0]) / 2, (Q[0][1] + Q[2][1]) / 2], sh = k => Q.map(q => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]);
      s.poly(sh(.95), T(.95, P)); s.poly(sh(.9), T(.6, P)); s.poly(sh(.7), T(.15, P)); s.poly(sh(.64), T(.5, P));
      s.rect(x + 60, y + 13, 5, 4, T(1, B)); s.px(x + 62, y + 14, BLK); s.rect(x + 60, y + 44, 3, 5, T(1, B)); s.px(x + 61, y + 46, BLK); 
    }
    // tape + list on the good door
    s.rect(x + 9, y + 11, 13, 17, BLK); s.rect(x + 9, y + 10, 13, 17, T(.95, B)); s.rect(x + 13, y + 8, 5, 3, T(.6, S)); for (let i = 0; i < 5; i++) s.rect(x + 11, y + 13 + i * 3, 5 + hash(i, 1) * 5 | 0, 1, T(.35, B)); s.rect(x + 11, y + 19, 9, 1, C(4));
    // fluorescent tube under the cabinet
    s.rect(x + 6, y + h, 50, 3, BLK); s.rect(x + 5, y + h + 2, 52, 3, BLK); s.rect(x + 9, y + h + 3, 44, 2, d < 2 ? BONE : T(.7, B)); s.rect(x + 6, y + h + 3, 3, 2, T(.5, B)); s.rect(x + 53, y + h + 3, 3, 2, T(.5, B));
    s.path([[x + 57, y + h + 1], [x + 62, y + h + 3], [x + 62, y + 80]], BLK);
    // junk on top of the cabinet
    box(s, x + 6, y - 11, 18, 9, T(.45, P), T(.9, P)); s.rect(x + 14, y - 10, 3, 7, T(.8, S)); box(s, x + 38, y - 9, 13, 7, T(.7, X), T(1, X));
  }
  function paintHoodStove(s, d) {
    // tin hood
    const x = 330;
    s.tones(x - 2, 58, 62, 8, (i, j, t) => t * .4);
    s.rect(x + 18, 10, 20, 24, i => i === x + 18 || i === x + 37 ? BLK : T(i < x + 22 ? .8 : i < x + 30 ? .5 : .3, B));
    s.poly([[x + 14, 32], [x + 42, 32], [x + 58, 54], [x - 2, 54]], BLK); s.poly([[x + 15, 33], [x + 41, 33], [x + 56, 53], [x, 53]], (i, j) => T(i < x + 18 ? .9 : i < x + 38 ? .5 : .34, B));
    box(s, x - 3, 53, 62, 7, T(.6, B), T(1, B), T(.2, B)); for (let i = 0; i < 4; i++) s.rect(x + 34 + i * 5, 55, 3, 3, BLK);
    if (d >= 1) for (const [gx, l] of [[4, 6], [15, 4], [27, 9], [50, 7]]) s.rect(x + gx, 60, 1, l * (d > 1 ? 1.6 : 1) | 0, T(.1, P));
    // cooker: hob, back plate with dials
    box(s, x, 100, 56, 20, T(.62, S), T(1.2, S), T(.3, S)); s.rect(x + 21, 103, 14, 5, BLK); s.rect(x + 22, 104, 12, 3, T(.4, X)); text(s, '1', x + 23, 103, BLK, 0);
    box(s, x - 1, 119, 58, 6, T(.3, B), T(.9, B));
    for (const rx of [6, 34]) { s.rect(x + rx, 117, 17, 2, BLK); s.rect(x + rx + 3, 116, 11, 1, T(.6, B)); }
    box(s, x, 125, 56, 60, T(.62, B), T(1, B), T(.3, B)); for (let i = 0; i < 5; i++) { const kx = x + 8 + i * 10; s.rect(kx - 2, 128, 5, 5, BLK); s.rect(kx - 1, 129, 3, 3, T(1.2, B)); s.px(kx, 129, i === 2 ? C(5) : BLK); } s.rect(x + 5, 136, 46, 2, T(1, B)); s.rect(x + 5, 138, 46, 1, BLK); box(s, x + 9, 142, 38, 18, BLK, T(.5, B)); s.line(x + 34, 146, x + 26, 156, T(.5, B));
    // pan with something set in it
    s.rect(x + 2, 109, 25, 9, BLK); s.rect(x + 3, 111, 23, 5, i => T(i < x + 8 ? 1.4 : i < x + 18 ? .5 : .25, B)); s.rect(x + 1, 109, 27, 1, T(1.4, B)); s.rect(x - 15, 110, 17, 4, BLK); s.rect(x - 14, 111, 15, 1, T(1.2, B)); s.px(x - 13, 112, T(1, B));
    if (d >= 1) { s.ellipse(x + 14, 109, 8, 2.5, T(.5, P)); s.rect(x + 8, 108, 3, 1, T(1, S)); s.line(x + 16, 109, x + 24, 98, T(.95, B)); }
    if (d >= 2) { s.rect(x + 9, 116, 1, 8, T(.6, X)); s.rect(x + 11, 116, 1, 5, T(.4, X)); s.blot(x + 14, 107, 7, 3.5, T(.7, V), 4, .5); }
    // kettle
    s.ellipse(x + 42, 108, 9, 8, BLK); s.ellipse(x + 42, 108, 8, 7, (i, j) => T(i + j < x + 144 ? .95 : i + j < x + 152 ? .62 : .3, X)); s.rect(x + 34, 114, 17, 3, BLK); s.rect(x + 40, 98, 4, 3, BLK); s.line(x + 50, 106, x + 55, 101, BLK, 3); s.line(x + 51, 105, x + 55, 101, T(.8, X)); s.curve([[x + 35, 103], [x + 37, 94], [x + 47, 94], [x + 49, 103]], BLK, 2); s.px(x + 38, 104, T(1, R)); s.px(x + 39, 103, T(1, R));
    // shelf with jars, right
    const X0 = 392, sl = d >= 3 ? 1 : 0;
    for (let i = 0; i < 28; i++) { const yy = 58 + (sl ? i * .5 | 0 : 0); s.rect(X0 + i, yy, 1, 3, T(.85, P)); s.px(X0 + i, yy + 3, BLK); s.rect(X0 + i, yy + 4, 1, 3, T(.1, P)); }
    s.line(X0 + 4, 68, X0 + 4, 61, BLK); s.line(X0 + 23, 68, X0 + 23, 61, BLK);
    if (d < 3) for (const [jx, jw, jh, r] of [[1, 7, 12, B], [9, 6, 9, X], [16, 5, 14, S], [22, 6, 8, B]]) { box(s, X0 + jx, 58 - jh, jw, jh, T(.6, r), T(1, r)); s.rect(X0 + jx, 58 - jh, jw, 2, T(.3, r)); s.rect(X0 + jx + 1, 53, jw - 2, 2, T(1, B)); }
    else { box(s, X0 + 1, 47, 7, 12, T(.6, B), T(1, B)); s.rect(X0 + 17, 55, 7, 9, BLK); s.rect(X0 + 18, 56, 5, 7, T(.6, X)); }
    // hooks: ladle, oven glove, sieve
    s.rect(X0, 78, 28, 2, T(.8, B)); s.rect(X0, 80, 28, 1, BLK);
    s.rect(X0 + 4, 80, 1, 18, T(.95, B)); s.ellipse(X0 + 4, 100, 3, 3, BLK); s.ellipse(X0 + 4, 100, 2, 2, T(.8, B));
    s.poly([[X0 + 9, 81], [X0 + 17, 81], [X0 + 19, 96], [X0 + 15, 101], [X0 + 8, 99], [X0 + 7, 91]], BLK); s.poly([[X0 + 10, 82], [X0 + 16, 82], [X0 + 18, 95], [X0 + 14, 100], [X0 + 9, 98], [X0 + 8, 91]], (i, j) => T((i + j) % 6 < 1 || (i - j + 99) % 6 < 1 ? .2 : .62, X));
    if (d < 2) { s.rect(X0 + 23, 80, 1, 8, T(.9, B)); s.ellipse(X0 + 23, 93, 5, 5, BLK); s.ellipse(X0 + 23, 93, 4, 4, (i, j) => (i + j) % 2 ? T(.9, B) : BLK); }
  }

  /* ---------- counter ---------- */
  function paintCounter(s, d) {
    // tile splashback either side of the paper
    s.rect(176, 100, 246, 22, (x, y) => {
      const u = (x - 176) % 11, v = (y - 100) % 11, i = (x - 176) / 11 | 0, j = (y - 100) / 11 | 0;
      if (y === 100) return T(1, B); if (u === 0 || v === 0) return T(.12, P);
      const h = hash(i, j, 9); if (d >= 2 && h < (d - 1) * .14) return u === 1 || v === 1 ? BLK : T(.22, P);
      if (u === 1 || v === 1) return T(1, B); return T(h > .8 ? .5 : .74, B);
    });
    if (d >= 1) s.tones(176, 100, 246, 22, (x, y, t) => t * (vnoise(x / 13, y / 9, 21) > .72 - d * .1 ? .5 : 1));
    if (d >= 1) for (const [x, y] of [[199, 104], [258, 111], [302, 103], [317, 112]]) s.path([[x, y], [x + 3, y + 3], [x + 2, y + 6], [x + 6, y + 9]], BLK);
    // carcass
    s.rect(60, 122, 362, 68, T(.2, P));
    s.rect(60, 188, 362, 4, BLK);
    // cupboard fronts, left run
    const dr = (x, w) => { box(s, x, 132, w, 13, T(.55, P), T(.9, P), T(.2, P)); s.rect(x + w / 2 - 6, 137, 12, 4, BLK); s.rect(x + w / 2 - 5, 138, 10, 1, T(1, B)); };
    dr(66, 38); dr(105, 38); dr(144, 36);
    panelDoor(s, 66, 146, 38, 41, .55, P, 1);
    if (d < 3) panelDoor(s, 105, 146, 38, 41, .55, P, -1);
    else { s.rect(105, 146, 38, 41, BLK); s.rect(118, 148, 5, 38, i => T([.3, 1, .7, .3, .1][i - 118], B)); s.ellipse(130, 182, 8, 4, T(.3, P)); box(s, 109, 170, 9, 15, T(.5, S), T(.9, S)); }
    panelDoor(s, 144, 146, 36, 41, .55, P, 1);
    if (d >= 1) { // a drawer that no longer shuts
      box(s, 104, 133, 40, 14, T(.62, P), T(1, P), T(.2, P)); s.rect(106, 131, 36, 2, BLK); s.rect(118, 139, 12, 4, BLK); s.rect(119, 140, 10, 1, T(1, B)); s.line(110, 132, 116, 128, T(.9, B)); s.rect(130, 129, 7, 3, T(.8, S));
    }
    // tea towel on the drawer pull
    s.poly([[77, 138], [92, 138], [93, 162], [88, 164], [78, 162]], BLK);
    s.poly([[78, 139], [91, 139], [92, 161], [88, 163], [79, 161]], (x, y) => d >= 1 && y > 154 - d * 4 && vnoise(x / 4, y / 4, 3) > .4 ? T(.3, S) : T((y - 139) % 8 < 2 ? .45 : x % 5 === 0 ? .6 : .96, S));
    // under the sink
    panelDoor(s, 184, 150, 28, 37, .5, P, 1); panelDoor(s, 212, 150, 28, 37, .5, P, -1);
    if (d >= 1) { s.rect(206, 151, 6, 36, BLK); s.rect(208, 160, 3, 20, T(.6, S)); }
    for (const x of [242, 284]) panelDoor(s, x, 132, 41, 55, .5, P, 1);
    panelDoor(s, 388, 132, 33, 55, .5, P, -1);
    // worktop
    s.rect(60, CT, 270, 8, (x, y) => T(y < CT + 2 ? .95 : hash(x, y, 2) > .96 ? .3 : .72, S)); s.rect(386, CT, 36, 8, (x, y) => T(y < CT + 2 ? .95 : .72, S));
    s.rect(60, CT + 7, 270, 1, T(1, B)); s.rect(60, CT + 8, 270, 2, BLK); s.rect(386, CT + 8, 36, 2, BLK); s.rect(60, CT - 1, 116, 1, BLK);
    s.tones(60, CT + 10, 362, 5, (x, y, t) => t * .5);
    if (d >= 1) { // warped laminate, scorch, wet
      s.rect(150, CT + 2, 9, 3, T(.2, P)); s.tones(82, CT, 86, 8, (x, y, t) => vnoise(x / 11, y / 3, 6) > .62 - d * .1 ? t * .45 : t);
    }
    if (d >= 2) { s.rect(84, CT + 7, 50, 3, (x, y) => vnoise(x / 6, 1, 3) > .4 ? T(.4, V) : null); for (const [x, l] of [[90, 18], [112, 34], [131, 12]]) s.rect(x, CT + 9, 1, l, T(.02, V)); }
    if (d === 3) { for (const [x, l] of [[88, 40], [97, 26], [104, 50], [121, 58], [128, 36], [140, 48], [150, 22]]) { s.rect(x, CT + 6, x % 2 + 1, l, T(.05, X)); s.px(x, CT + 6 + l, T(.95, X)); } s.rect(90, CT + 1, 62, 5, (x, y) => vnoise(x / 9, y / 3, 13) > .38 ? T(hash(x, y) > .93 ? 1 : .3, M) : null); }
  }

  function paintSink(s, d) {
    // enamel trough
    s.rect(180, 118, 64, 4, BLK); round(s, 181, 119, 62, 31, 4, (x, y) => y < 122 ? T(1, B) : T(x < 187 ? .95 : x < 232 ? .84 : .5, B), 6);
    s.rect(185, 121, 54, 3, BLK); s.rect(183, 125, 58, 1, T(.45, B)); s.rect(184, 146, 56, 2, T(.35, B));
    // chips
    s.rect(191, 124, 3, 2, BLK); s.rect(226, 146, 5, 2, BLK); s.px(195, 124, BLK); s.path([[222, 126], [220, 131], [223, 136]], T(.3, B));
    if (d >= 1) { s.stain(183, 124, 58, 24, BW.R.F, (x, y) => Math.abs(x - 212) < 3 + (y - 124) * .1 && vnoise(x / 2, y / 6, 3) > .3); s.tones(183, 124, 58, 24, (x, y, t) => t * (Math.abs(x - 212) < 5 && vnoise(x / 2, y / 8, 3) > .35 ? .6 : 1)); }
    if (d >= 2) { for (const [x, l] of [[189, 14], [201, 20], [229, 17], [236, 10]]) s.rect(x, 125, 2, l, T(.18, P)); s.tones(183, 125, 58, 24, (x, y, t) => vnoise(x / 8, y / 7, 14) > .55 ? t * .55 : t); }
    // tap: swan neck and two cross handles
    s.rect(200, 111, 24, 5, BLK); s.rect(201, 112, 22, 3, (x, y) => T(y === 112 ? 1 : .5, B));
    s.curve([[212, 112], [212, 101], [217, 96], [223, 98], [224, 106]], BLK, 5); s.curve([[212, 112], [212, 101], [217, 96], [223, 98], [224, 106]], T(1, B), 2); s.rect(222, 106, 5, 3, BLK);
    for (const x of [201, 221]) { s.rect(x, 107, 3, 5, BLK); s.rect(x - 2, 105, 7, 3, BLK); s.rect(x - 1, 106, 5, 1, T(1, B)); }
    if (d >= 1) { // plates that never got washed
      s.ellipse(196, 117, 8, 4, BLK); s.ellipse(196, 117, 7, 3, T(.9, B)); s.ellipse(197, 114, 8, 4, BLK); s.ellipse(197, 114, 7, 3, T(.7, B)); s.ellipse(197, 113, 4, 1.4, T(.25, P));
      s.rect(186, 119, 18, 3, BLK);
      s.line(230, 119, 235, 105, BLK, 3); s.line(230, 119, 235, 105, T(1, B)); s.ellipse(236, 103, 3, 3, BLK); s.ellipse(236, 103, 1.6, 2, T(1, B));
    }
    if (d >= 2) { round(s, 183, 100, 18, 13, 3, (x, y) => T(x < 187 ? 1 : .55, S), 5); s.rect(186, 101, 12, 2, T(.2, V)); s.ellipse(191, 99, 6, 2.5, T(.6, V)); s.px(188, 98, T(1, S)); s.px(193, 97, T(1, S)); box(s, 206, 114, 10, 6, T(.4, B), T(.9, B)); }
    if (d === 3) { s.blot(213, 119, 24, 3, T(.4, M), 3, .5); s.blot(196, 111, 9, 3, T(.62, V), 7, .5); for (const x of [194, 209, 218, 233]) { const l = 6 + hash(x, 1) * 16 | 0; s.rect(x, 121, 2, l, T(.3, M)); s.px(x, 121 + l, T(1, S)); } }
  }

  function mug(s, x, y, d) {
    // enamel-white mug, chipped rim, a faded daisy
    s.rect(x, y, 13, 14, BLK); s.rect(x + 1, y + 1, 11, 12, i => T(i < x + 4 ? 1 : i < x + 9 ? .92 : .5, B)); s.px(x, y + 13, null);
    s.rect(x - 5, y + 3, 6, 8, BLK); s.rect(x - 4, y + 4, 4, 6, T(.95, B)); s.rect(x - 3, y + 5, 3, 4, BLK);
    s.rect(x + 1, y, 11, 1, T(1, B)); s.rect(x + 2, y + 1, 9, 1, BLK); s.px(x + 9, y, BLK);
    s.sprite(['.v.v.', 'v.v.v', '.vrv.', 'v.v.v', '.v.v.'], x + 3, y + 5, { v: C(3), r: C(d < 3 ? 5 : 4) });
    s.px(x + 3, y + 1, T(.6, S)); s.px(x + 4, y, T(.6, S));
    if (d >= 1) { s.rect(x + 6, y + 2, 1, 6, T(.3, B)); s.rect(x + 8, y - 1, 3, 1, T(.6, S)); s.px(x + 10, y - 2, T(.6, S)); }
    if (d >= 2) { for (let i = 0; i < 12; i++) s.rect(x + 1 + i, y - (1 + hash(i, 4) * 3 | 0), 1, 3, T(hash(i, 8) > .6 ? 1 : .45, S)); s.rect(x + 10, y + 2, 1, 9, T(.2, B)); }
    if (d >= 3) { s.blot(x + 6, y - 2, 7, 4, T(.62, V), 5, .4); for (const [a, b] of [[2, -5], [5, -6], [9, -4], [12, -2], [0, 0]]) s.px(x + a, y + b, T(1, S)); s.stain(x, y + 2, 13, 12, BW.R.F, (i, j) => j > y + 9 && vnoise(i / 3, j / 4, 4) > .4); }
  }

  function toaster(s, x, y, d) {
    s.tones(x - 3, y + 24, 54, 6, (i, j, t) => t * .35);
    // cord to the outlet
    const ox = 82, oy = 99;
    s.curve([[x + 3, y + 22], [x - 6, y + 27], [x - 14, y + 23], [ox + 4, oy + 9]], BLK, 2);
    box(s, ox, oy, 9, 13, T(.92, B), T(1, B), T(.5, B)); s.rect(ox + 3, oy + 3, 1, 2, BLK); s.rect(ox + 5, oy + 3, 1, 2, BLK); s.rect(ox + 2, oy + 7, 5, 4, BLK);
    if (d >= 1) { s.tones(ox - 1, oy - 6, 11, 6, (i, j, t) => t * .3); s.rect(ox + 5, oy + 1, 2, 6, T(.1, P)); }
    // body
    const w = 46, h = 26, n = d;
    round(s, x, y + 2, w, h - 3, 7, (i, j) => {
      const u = i - x, v = j - y - 2;
      let t = v < 2 ? 1 : v < 5 ? .95 : v < 7 ? .3 : v < 9 ? .72 : v < 13 ? .95 : v < 15 ? .5 : v < 17 ? .1 : v < 19 ? .4 : .8;
      if (u < 3 || u > w - 4) t *= .5; if (u > 6 && u < 9) t = 1; if (u > w - 11 && u < w - 8 && v > 4) t = Math.min(1, t + .4);
      // the stain, reflected
      if (v >= 9 && v < 15 && Math.abs(u - 24 + (v - 12)) < 6 + n) return T(n > 1 ? .6 : .34, M);
      if (n >= 1 && vnoise(i / 4, j / 3, 17) < .16 + n * .12) t *= .35;
      return T(t, B);
    }, 3);
    if (d >= 2) s.stain(x + 1, y + 4, w - 2, h - 8, BW.R.F, (i, j) => vnoise(i / 5, j / 4, 23) + (j - y - 14) * .04 > (d === 3 ? .62 : .72));
    // slots
    s.rect(x + 9, y + 1, 28, 3, BLK); s.rect(x + 10, y, 26, 1, T(1, B)); s.rect(x + 11, y + 2, 11, 1, T(.4, B)); s.rect(x + 24, y + 2, 11, 1, T(.4, B));
    // base, feet, lever, dial
    s.rect(x + 2, y + h - 4, w - 4, 3, BLK); s.rect(x + 4, y + h - 1, 5, 2, BLK); s.rect(x + w - 9, y + h - 1, 5, 2, BLK); s.rect(x + 3, y + h - 4, w - 6, 1, T(.35, B));
    s.rect(x + w - 2, y + 8, 3, 10, BLK); s.rect(x + w - 1, y + 10, 6, 4, BLK); s.rect(x + w, y + 11, 4, 1, T(.9, B)); s.rect(x + w - 7, y + 15, 4, 4, BLK); s.px(x + w - 6, y + 16, C(5));
    if (d >= 1) { s.rect(x + 13, y - 4, 9, 6, BLK); s.rect(x + 14, y - 3, 7, 5, T(d > 1 ? .4 : .7, d > 1 ? V : S)); if (d > 1) for (let i = 0; i < 9; i++) s.px(x + 13 + i, y - 4 - (hash(i, 5) > .5), T(1, S)); }
    for (const [cx, cy] of [[-4, 28], [6, 29], [51, 28], [54, 30]]) s.px(x + cx, y + cy, BLK);
    if (d === 3) { // the wall has reached it
      s.blot(x + 4, y + 2, 9, 5, (i, j) => T(flesh(i, j, -1, .7)[0] + .1, M), 9, .5); s.curve([[x + 10, y + 3], [x + 14, y + 10], [x + 12, y + 20], [x + 17, y + 26]], T(.68, M), k => 2 - k); s.curve([[x + 30, y - 2], [x + 33, y + 6], [x + 31, y + 13]], T(.68, M), k => 1.8 - k);
      s.px(x + 3, y, T(1, S)); s.px(x + 4, y, T(1, S));
    }
  }

  function paintCounterThings(s, d) {
    // left end: bread bin edge, salt, matchbox
    round(s, 74, 109, 14, 14, 4, (x, y) => T(x < 78 ? .9 : x < 84 ? .55 : .3, P), 1); s.rect(75, 116, 12, 1, BLK);
    toaster(s, 98, 97, d);
    s.rect(150, 113, 6, 10, BLK); s.rect(151, 114, 4, 8, i => T(i < 153 ? 1 : .5, B)); s.rect(151, 112, 4, 2, T(.5, B)); if (d >= 2) { s.rect(149, 119, 11, 4, BLK); s.rect(150, 120, 9, 2, i => T(i < 153 ? .4 : 1, B)); }
    mug(s, 165, 109, d);
    // dish rack
    const x = 248;
    s.rect(x - 1, 119, 38, 3, BLK); s.rect(x, 120, 36, 1, T(.9, B));
    if (d < 2) for (let i = 0; i < 4; i++) { s.ellipse(x + 6 + i * 6, 110, 3, 9, BLK); s.ellipse(x + 6 + i * 6, 110, 2, 8, T(.95, B)); s.rect(x + 7 + i * 6, 104, 1, 12, T(.4, B)); }
    else { s.ellipse(x + 8, 111, 4, 8, BLK); s.ellipse(x + 8, 111, 3, 7, T(.7, B)); s.poly([[x + 14, 118], [x + 15, 107], [x + 19, 110], [x + 23, 105], [x + 24, 118]], BLK); s.poly([[x + 15, 117], [x + 16, 109], [x + 19, 112], [x + 22, 107], [x + 23, 117]], T(.8, B)); }
    for (let i = 0; i < 7; i++) s.rect(x + 1 + i * 6, 112, 1, 8, T(.8, B)); s.rect(x, 111, 37, 1, T(1, B)); s.rect(x, 112, 37, 1, BLK);
    s.line(x + 31, 111, x + 34, 97, T(1, B)); s.line(x + 34, 111, x + 33, 99, T(.7, B)); s.rect(x + 29, 105, 8, 15, BLK); s.rect(x + 30, 106, 6, 13, T(.5, X));
    // drip machine with its pot
    const c = 292;
    box(s, c, 86, 24, 36, T(.3, B), T(.75, B)); s.rect(c + 1, 86, 22, 9, T(.55, B)); s.rect(c + 1, 86, 22, 1, T(1, B)); s.rect(c + 3, 96, 18, 21, BLK); s.rect(c + 5, 90, 5, 2, T(1, B)); s.px(c + 19, 91, d < 3 ? C(5) : C(4)); s.px(c + 20, 91, d < 3 ? C(5) : C(4));
    s.poly([[c + 6, 96], [c + 18, 96], [c + 15, 101], [c + 9, 101]], T(.6, B));
    s.rect(c + 6, 104, 13, 13, T(.35, B)); s.rect(c + 7, 105, 11, 11, (i, j) => j < (d === 0 ? 108 : 113) ? T(i < c + 9 ? 1 : .5, B) : T(d >= 2 ? .4 : .05, d >= 2 ? V : B)); s.rect(c + 6, 103, 13, 1, T(1, B)); s.path([[c + 19, 105], [c + 22, 106], [c + 22, 113], [c + 19, 114]], T(.8, B)); s.rect(c + 2, 118, 20, 3, T(.6, B));
    if (d >= 1) { s.rect(c + 4, 121, 9, 2, T(.2, P)); s.ellipse(c - 6, 120, 5, 3, BLK); s.ellipse(c - 6, 120, 4, 2, T(.7, S)); s.ellipse(c - 6, 120, 2, 1, BLK); }
    // milk carton by the shelf
    const m = 402; s.poly([[m, 103], [m + 5, 97], [m + 11, 97], [m + 15, 103], [m + 15, 123], [m, 123]], BLK); s.poly([[m + 1, 104], [m + 14, 104], [m + 14, 122], [m + 1, 122]], i => T(i < m + 10 ? .98 : .5, B)); s.poly([[m + 2, 103], [m + 5, 98], [m + 10, 98], [m + 13, 103]], T(.6, B)); s.rect(m + 1, 109, 9, 6, T(.5, X)); s.rect(m + 2, 117, 7, 1, T(.3, B));
    if (d >= 1) { box(s, 389, 109, 9, 14, T(.35, S), T(.9, S)); s.rect(391, 106, 5, 3, BLK); s.rect(390, 114, 7, 4, T(.95, B)); }
  }

  /* ---------- fridge ---------- */
  function paintFridge(s, d) {
    const x = 2, y = 48, w = 60, h = 142;
    // things piled on top
    box(s, x + 5, y - 25, 15, 26, T(.6, X), T(.95, X)); s.rect(x + 7, y - 22, 11, 7, T(1, B)); text(s, 'OAT', x + 7, y - 21, BLK, 6); s.ellipse(x + 12, y - 8, 4, 3, T(.95, B));
    box(s, x + 23, y - 13, 24, 14, T(.4, S), T(.9, S)); s.ellipse(x + 30, y - 6, 4, 4, BLK); s.ellipse(x + 30, y - 6, 3, 3, (i, j) => (i + j) % 2 ? T(.9, B) : BLK); s.rect(x + 37, y - 10, 8, 3, T(1, B)); s.rect(x + 41, y - 10, 1, 3, C(5)); s.rect(x + 38, y - 4, 2, 2, T(1, B)); s.rect(x + 42, y - 4, 2, 2, T(1, B)); s.line(x + 44, y - 13, x + 55, y - 30, T(1, B));
    if (d >= 1) { s.poly([[x + 48, y + 1], [x + 47, y - 8], [x + 52, y - 12], [x + 56, y - 7], [x + 55, y + 1]], T(.8, S)); s.line(x + 52, y - 12, x + 53, y - 2, BLK); }
    // body
    round(s, x, y, w, h, 13, (i, j) => {
      const u = i - x, v = j - y;
      let t = u < 4 ? .3 : u < 9 ? .62 : u < 15 ? .98 : u < 40 ? .8 : u < 50 ? .62 : .32;
      if (v < 3) t = 1; if (v > h - 14) t *= .5;
      return T(t, S);
    }, 3);
    const sy = y + 40;
    s.rect(x + 1, sy, w - 2, 1, T(1, B)); s.rect(x + 1, sy + 1, w - 2, 2, BLK); s.rect(x + 1, sy + 3, w - 2, 1, T(1, B));
    // chrome handles, badge
    for (const [hy, hl] of [[y + 20, 17], [sy + 9, 26]]) { s.rect(x + 49, hy, 6, hl, BLK); s.rect(x + 50, hy + 1, 3, hl - 2, i => T(i === x + 50 ? 1 : .6, B)); s.rect(x + 53, hy + 3, 1, hl - 4, T(.2, B)); }
    s.rect(x + 11, y + 10, 23, 8, BLK); s.rect(x + 12, y + 11, 21, 6, T(.35, S)); text(s, 'POLAR', x + 13, y + 11, T(1.6, B), 6);
    // kick grille
    s.rect(x + 4, y + h - 9, w - 8, 5, BLK); for (let i = 0; i < 12; i++) s.rect(x + 6 + i * 4, y + h - 8, 2, 3, T(.5, B)); s.rect(x + 5, y + h, 8, 3, BLK); s.rect(x + w - 13, y + h, 8, 3, BLK);
    // --- paper: takeaway menu, rent note, drawing/photo, shopping list, magnets
    const slip = (px, py, pw, ph, r = B) => { s.rect(px + 1, py + 1, pw, ph, BLK); s.rect(px, py, pw, ph, T(d >= 2 ? 1 : 1.5, r)); };
    const mx = x + 7, my = sy + 8;
    slip(mx, my, 24, 34); s.rect(mx, my, 24, 9, T(.95, X)); text(s, 'GOLDEN', mx + 1, my + 2, T(1.6, B), 6); for (let i = 0; i < 6; i++) { s.rect(mx + 2, my + 12 + i * 3, 9 + hash(i, 2) * 5 | 0, 1, T(.4, B)); s.rect(mx + 19, my + 12 + i * 3, 3, 1, T(.4, B)); } s.ellipse(mx + 16, my + 29, 4, 2, T(.6, X)); s.frame(mx + 1, my + 17, 21, 3, C(5));
    slip(mx + 27, my + 6, 12, 15); s.rect(mx + 28, my + 7, 10, 9, T(.3, S)); s.ellipse(mx + 31, my + 11, 1.6, 2, T(1, B)); s.ellipse(mx + 35, my + 12, 1.6, 2, T(1, B)); s.rect(mx + 30, my + 14, 3, 2, BLK); s.rect(mx + 34, my + 14, 3, 2, BLK); // photo, two heads
    slip(mx + 3, my + 40, 20, 24); text(s, 'RENT', mx + 5, my + 43, BLK, 6); s.rect(mx + 5, my + 51, 14, 1, T(.4, B)); s.rect(mx + 5, my + 54, 11, 1, T(.4, B)); s.rect(mx + 5, my + 57, 13, 1, T(.4, B)); s.line(mx + 4, my + 50, mx + 21, my + 48, C(5));
    if (d < 2) slip(mx + 28, my + 48, 13, 18); else { slip(mx + 27, my + 58, 14, 17); }
    { const q = d < 2 ? my + 48 : my + 58, qx = d < 2 ? mx + 28 : mx + 27; for (let i = 0; i < 5; i++) s.rect(qx + 2, q + 4 + i * 3, 4 + hash(i, 7) * 6 | 0, 1, T(.35, B)); s.rect(qx + 2, q + 7, 9, 1, BLK); }
    for (const [a, b, c] of [[mx + 11, my - 1, 5], [mx + 32, my + 5, 0], [mx + 12, my + 39, 0], [mx + 33, d < 2 ? my + 47 : my + 57, 5]]) { s.rect(a - 1, b - 1, 4, 4, BLK); s.rect(a, b, 2, 2, C(c || 3)); s.px(a, b, T(1, B)); }
    // letters left from a set: H I  -> the I slips
    s.sprite(['r.r', 'rrr', 'r.r', 'r.r'], x + 13, y + 25, { r: C(5) }); s.sprite(['b', 'b', 'b', 'b'], x + 19, y + (d ? 31 : 25), { b: BLK }); if (d >= 1) s.sprite(['vv.', 'v.v', 'vvv'], x + 26, y + 32, { v: C(3) });
    // wear
    s.rect(x + 41, y + h - 26, 5, 4, T(.2, P)); s.px(x + 46, y + h - 25, BLK); s.rect(x + 8, y + 30, 2, 5, T(.4, P));
    if (d >= 1) { s.stain(x + 1, y + 2, w - 2, h - 4, BW.R.F, (i, j) => (j > y + h - 14 - vnoise(i / 5, 1, 3) * 16 * d || (Math.abs(j - sy - 5) < 1 + d * 2 * vnoise(i / 4, 2, 5))) && vnoise(i / 2, j / 6, 9) > .35); }
    if (d >= 2) { s.tones(x + 1, y + 2, w - 2, h - 4, (i, j, t) => vnoise(i / 9, j / 13, 44) > .6 ? t * .5 : t); for (const [a, l] of [[12, 22], [29, 14], [44, 34]]) s.rect(x + a, sy + 4, 1, l, T(.1, P)); }
    if (d === 3) { // seal has gone: the door hangs open a hand's width and the lamp inside is still on
      s.rect(x + 52, sy + 3, 9, h - 54, BLK); s.rect(x + 56, sy + 5, 4, h - 58, BONE); for (const yy of [sy + 26, sy + 49, sy + 70]) s.rect(x + 56, yy, 4, 1, C(3)); s.rect(x + 57, sy + 18, 3, 8, C(3)); s.rect(x + 57, sy + 40, 2, 9, C(2)); s.rect(x + 56, sy + 62, 3, 8, C(4));
      s.rect(x + 52, sy + 9, 3, 26, T(1, B));
    }
  }

  function paintDoorway(s, d) {
    const x = 430;
    box(s, x - 8, 20, 60, 172, T(.6, P), T(.95, P)); s.rect(x - 3, 25, 1, 166, T(.15, P)); s.rect(x, 28, 50, 164, BLK);
    // the hall: skirting, coat, edge of the far wall
    if (d < 3) { s.rect(x + 12, 40, 38, 118, (i, j) => (i - x) % 9 === 4 ? T(.3, D) : i === x + 12 ? T(1, D) : T(.62 - d * .22, D)); s.rect(x + 12, 158, 38, 8, T(.9 - d * .2, P)); s.poly([[x + 12, 166], [x + 50, 166], [x + 50, 191], [x + 1, 191]], (i, j) => T((i * 2 + j) % 13 === 0 ? .05 : .4, D));
      s.poly([[x + 30, 62], [x + 40, 60], [x + 48, 70], [x + 49, 128], [x + 25, 130], [x + 26, 74]], BLK); s.line(x + 26, 76, x + 25, 128, T(.8, V)); s.rect(x + 34, 58, 3, 4, T(1, B)); }
    // hinges, strike, scratches, height marks
    s.rect(x - 7, 46, 3, 8, T(.9, B)); s.rect(x - 7, 150, 3, 8, T(.9, B)); s.rect(x - 2, 104, 2, 9, T(1, B));
    // light switch
    box(s, x - 5, 88, 5, 0, null); const g = 424;
    if (d >= 1) s.tones(g, 20, 6, 170, (i, j, t) => vnoise(i / 2, j / 8, 6) > .5 ? t * .4 : t);
    // rubbish bags waiting to go down
    const bag = (bx, by, w, h, sd) => { s.blot(bx, by, w, h, BLK, sd, .18); s.poly([[bx - 4, by - h], [bx + 3, by - h - 6], [bx + 6, by - h + 1]], BLK); s.curve([[bx - w * .6, by - h * .3], [bx - w * .4, by - h * .7], [bx - 2, by - h * .85]], T(.9, S)); s.path([[bx - 3, by - 4], [bx - 6, by + 2], [bx - 4, by + 7]], T(.6, P)); s.path([[bx + 5, by - 5], [bx + 7, by + 3]], T(.6, P)); s.px(bx + 1, by - h - 4, T(1, S)); };
    if (d >= 1) bag(458, 176, 13, 14, 3); if (d >= 2) { bag(473, 170, 12, 17, 5); bag(446, 184, 12, 10, 8); }
    if (d === 3) { s.rect(436, 190, 44, 2, T(.4, M)); }
  }

  function paintFloor(s, d) {
    s.rect(0, 190, 480, 80, (x, y) => {
      let yy = y - HOR; if (d >= 2) yy += (d - 1) * 2.4 * Math.sin(x / 31 + 1) * smooth(190, 230, y);
      const u = (x - 240) / yy / .25, v = 300 / yy / .27, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = hash(i, j, 3);
      const lift = d && h < [0, .1, .24, .4][d], e = .045;
      if (lift && d >= 2 && h < .08 * d) return a < .1 || b > .88 ? BLK : T(.1 + .2 * vnoise(x / 6, y / 2, 3), D); // gone: black glue
      if (a < e || b < e) return T(.04, P);
      if (lift && a + (1 - b) < .62) return a + (1 - b) > .5 ? T(1, S) : a + (1 - b) > .44 ? BLK : T(.05, P);        // corner curled up
      return (i + j) & 1 ? T(h > .6 ? .72 : .66, S) : T(.3, P);
    });
    s.rect(0, 190, 480, 2, BLK); s.tones(0, 192, 480, 6, (x, y, t) => t * .5);
    if (d >= 2) s.blot(118, 200, 48, 6, (x, y) => T(d === 3 ? .3 : .12, d === 3 ? M : V), 4, .4);
    // crumbs / a dropped fork / cap
    for (const [x, y] of [[66, 197], [92, 201], [138, 196]]) s.rect(x, y, 2, 1, T(1, B));
  }

  function chairBack(s, x, y, w, h, d) { // far side of the table
    s.curve([[x, y + h], [x, y + 6], [x + 5, y], [x + w / 2, y - 2], [x + w - 5, y], [x + w, y + 6], [x + w, y + h]], BLK, 5); s.curve([[x, y + h], [x, y + 6], [x + 5, y], [x + w / 2, y - 2], [x + w - 5, y], [x + w, y + 6], [x + w, y + h]], T(.9, B), 2);
    round(s, x + 4, y + 7, w - 7, 18, 4, (i, j) => T(j < y + 10 ? .95 : i < x + 9 ? .7 : .55, X)); for (const a of [.25, .5, .75]) s.px(x + 4 + (w - 7) * a, y + 16, BLK);
    if (d >= 1) { s.path([[x + 12, y + 11], [x + 15, y + 15], [x + 13, y + 19]], BLK); s.rect(x + 14, y + 13, 2, 4, T(1, B)); }
  }
  function paintTable(s, d) {
    chairBack(s, 318, 124, 44, 40, d);
    // legs + underside in the dark
    s.rect(222, 178, 224, 60, (x, y) => y < 184 ? BLK : null);
    for (const x of [216, 448]) { s.rect(x, 176, 7, 94, i => [BLK, T(.6, B), T(1, B), T(.5, B), T(.25, B), T(.1, B), BLK][i - x]); }
    for (const x of [238, 428]) s.rect(x, 176, 4, 54, i => i === x + 1 ? T(.6, B) : BLK);
    s.poly([[196, 178], [466, 178], [478, 232], [176, 232]], (x, y) => { const i = y * 480 + x; return s.hard[i] === 255 ? { t: s.tone[i] * smooth(.1, 1, Math.max((y - 196) / 36, Math.abs(x - 330) / 150)), r: s.ramp[i] } : null; });
    // formica top: boomerang flecks, chrome band
    const top = [[216, 156], [444, 156], [460, 173], [202, 173]];
    s.poly([[214, 154], [446, 154], [463, 174], [199, 174]], BLK);
    s.poly(top, (x, y) => { const h = hash(x >> 2, y >> 1, 5); return T(y < 157 ? 1 : h > .95 ? .3 : .5, S); });
    s.rect(200, 173, 262, 5, (x, y) => y === 173 ? BLK : y === 174 ? T(1, B) : y === 175 ? T(.5, B) : y === 176 ? T(.8, B) : BLK);
    for (let i = 0; i < 9; i++) s.px(212 + i * 30, 175, BLK);
    
    // --- table things
    const plate = (x, y, r) => { s.ellipse(x, y + 1, r, r * .33, BLK); s.ellipse(x, y, r, r * .33, T(1, B)); s.ellipse(x, y, r * .65, r * .2, T(.4, B)); };
    // ashtray with one butt
    s.ellipse(390, 164, 9, 4, BLK); s.ellipse(390, 163, 8, 3, T(.6, X)); s.ellipse(390, 163, 5, 1.8, BLK); s.line(391, 162, 398, 159, T(1, B)); s.px(398, 159, C(4));
    // sugar + salt
    s.rect(300, 148, 8, 13, BLK); s.rect(301, 150, 6, 10, i => T(i < 303 ? 1 : .6, B)); s.rect(301, 147, 6, 3, T(.8, B));
    // folded paper with a crossword
    s.poly([[405, 160], [434, 158], [442, 168], [410, 171]], BLK); s.poly([[406, 161], [433, 159], [440, 167], [411, 170]], (x, y) => T(y < 163 ? .5 : (x + y) % 3 === 0 ? .6 : .95, B)); s.line(412, 165, 422, 164, BLK);
    // envelopes, final notice
    s.poly([[262, 159], [286, 158], [288, 167], [262, 168]], BLK); s.poly([[263, 160], [285, 159], [287, 166], [263, 167]], T(1, B)); s.rect(265, 162, 9, 1, C(5)); s.rect(265, 164, 6, 1, T(.4, B)); s.rect(281, 161, 3, 2, T(.4, X));
    if (d === 0) { plate(238, 164, 13); s.poly([[232, 163], [240, 160], [244, 163], [238, 166]], BLK); s.poly([[233, 163], [240, 161], [243, 163], [238, 165]], T(.6, S)); s.line(253, 160, 256, 170, T(.4, B)); }
    if (d >= 1) { plate(345, 165, 12); s.rect(341, 163, 6, 2, T(.3, P)); s.rect(262, 157, 22, 2, T(.9, S)); s.poly([[266, 155], [290, 154], [291, 158], [267, 159]], BLK); s.poly([[267, 156], [289, 155], [290, 157], [268, 158]], T(.95, B)); s.rect(270, 156, 8, 1, C(5)); round(s, 366, 149, 12, 13, 2, i => T(i < 370 ? 1 : .55, B), 3); s.rect(368, 151, 8, 1, BLK); }
    if (d >= 1) for (const [x, y] of [[250, 163], [320, 166], [330, 161]]) { s.ellipse(x, y, 5, 2, T(.4, B)); s.ellipse(x, y, 4, 1.3, T(.85, B)); }
    if (d >= 2) { // the half-open sleeve of saltines at her elbow
      const x = 208, y = 158;
      s.poly([[x - 1, y + 2], [x + 27, y - 4], [x + 30, y + 5], [x + 2, y + 13]], BLK);
      s.poly([[x, y + 3], [x + 26, y - 3], [x + 29, y + 4], [x + 3, y + 12]], (i, j) => T((i - x) % 3 === 2 ? .5 : 1.4, B));   // cracker edges through wax paper
      s.poly([[x, y + 3], [x + 12, y], [x + 14, y + 8], [x + 3, y + 12]], (i, j) => T(j < y + 4 + (12 - i + x) * .2 ? 1.4 : 1, F_())); s.line(x + 3, y + 7, x + 11, y + 5, C(5)); s.line(x + 3, y + 8, x + 11, y + 6, C(5));
      s.path([[x + 27, y - 3], [x + 32, y - 6], [x + 31, y - 1], [x + 36, y], [x + 31, y + 3], [x + 29, y + 5]], T(1.4, S)); // torn end
      for (const [a, b] of [[29, 10], [37, 7]]) { s.poly([[x + a, y + b], [x + a + 7, y + b - 2], [x + a + 9, y + b + 2], [x + a + 2, y + b + 4]], BLK); s.poly([[x + a + 1, y + b], [x + a + 7, y + b - 1], [x + a + 8, y + b + 2], [x + a + 2, y + b + 3]], T(1, B)); s.px(x + a + 4, y + b + 1, BLK); }
      for (let i = 0; i < 26; i++) s.px(214 + hash(i, 1) * 56, 163 + hash(i, 2) * 9, hash(i, 3) > .4 ? T(1, B) : BLK);
      s.tones(202, 156, 260, 17, (i, j, t) => vnoise(i / 16, j / 5, 27) > .64 ? t * .5 : t);
    }
    if (d === 3) { s.blot(300, 170, 40, 3, T(.25, V), 5, .5); s.rect(272, 173, 1, 12, T(.6, V)); s.rect(306, 173, 1, 18, T(.6, V)); }
  }
  function paintNearChair(s, d) { // silhouette in front, pulled out
    const x = d >= 2 ? 146 : 150, y = 150, w = 40;
    s.curve([[x, 270], [x, y + 9], [x + 6, y + 1], [x + w / 2, y - 1], [x + w - 6, y + 1], [x + w, y + 9], [x + w, 270]], BLK, 6); s.curve([[x - 2, 230], [x - 2, y + 9], [x + 5, y - 1], [x + w / 2, y - 3], [x + w - 6, y - 1]], T(.85, B));
    s.rect(x + 3, y + 9, w - 5, 24, BLK); s.rect(x + 4, y + 9, w - 7, 1, T(.6, X)); s.rect(x + 4, y + 10, 1, 21, T(.4, X)); s.poly([[x - 6, 212], [x + w + 6, 212], [x + w + 10, 224], [x - 10, 224]], BLK); s.rect(x - 5, 212, w + 10, 1, T(.7, X));
    // a cardigan left on it
    if (d >= 1) { s.poly([[x + 2, y], [x + w + 1, y - 2], [x + w + 5, y + 12], [x + w + 4, y + 44], [x + w - 6, y + 40], [x + 8, y + 46], [x - 3, y + 38], [x - 3, y + 10]], BLK); s.poly([[x + 3, y + 1], [x + w, y - 1], [x + w + 3, y + 12], [x + w + 2, y + 42], [x + w - 6, y + 38], [x + 8, y + 44], [x - 2, y + 37], [x - 2, y + 11]], (i, j) => T(j < y + 3 ? .7 : (i + (j >> 2)) % 6 < 1 ? .08 : i < x + 8 ? .5 : .3, P)); s.path([[x + 25, y + 2], [x + 23, y + 20], [x + 25, y + 40]], BLK); for (let i = 0; i < 4; i++) s.px(x + 21, y + 8 + i * 8, T(1, B)); }
  }
  function paintLamp(s, d) {
    const x = 340 + (d === 3 ? 4 : 0);
    s.rect(x - 4, 0, 9, 3, BLK); s.rect(x, 0, 1, 12, BLK); s.rect(x + 1, 0, 1, 12, T(.5, B));
    s.poly([[x - 5, 11], [x + 6, 11], [x + 20, 27], [x - 19, 27]], BLK); s.poly([[x - 4, 12], [x + 5, 12], [x + 18, 26], [x - 17, 26]], (i, j) => T(i < x - 6 + (12 - j) * .4 ? 1 : i < x + 6 ? .62 : .3, X)); s.rect(x - 18, 26, 37, 2, BLK); s.rect(x - 17, 26, 24, 1, T(1, R)); s.ellipse(x, 29, 4, 3, BLK); s.ellipse(x, 29, 3, 2, T(.7, B));
    if (d >= 2) s.poly([[x + 8, 27], [x + 14, 27], [x + 11, 20]], BLK);
    // flypaper, by the end
    if (d >= 1) { const l = d * 8 + 12; s.rect(x + 40, 9, 1, 8, BLK); s.rect(x + 38, 17, 4, l, (i, j) => T((j >> 2) + i & 1 ? .8 : .45, S)); for (let i = 0; i < d * 4; i++) s.rect(x + 38 + hash(i, 1) * 3, 19 + hash(i, 2) * (l - 4), 2, 1, BLK); }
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

  BW.rooms.kitchen = {
    name: 'KITCHEN',
    maraX: 340,
    spots: { stain: [77, 34, 86, 58], toaster: [96, 94, 54, 32], sink: [180, 98, 66, 52], window: [180, 20, 72, 76], table: [206, 152, 236, 32], fridge: [2, 48, 60, 137], drawer: [102, 130, 44, 19] },
    paint(s, d) {
      paintWall(s, d);
      paintPeel(s, d);
      paintPipe(s, d);
      paintWindow(s, d);
      paintClock(s, d);
      paintCabinets(s, d);
      paintCounter(s, d);
      paintHoodStove(s, d);
      paintSink(s, d);
      paintCounterThings(s, d);
      paintFloor(s, d);
      paintDoorway(s, d);
      paintFridge(s, d);
      paintLamp(s, d);
      paintTable(s, d);
      paintNearChair(s, d);
      const L = new BW.Light(480, 270); this.light(L, d); settle(s, L);
    },
    light(L, d) {
      if (d === 0) { L.ambient(.5); L.point(200, 70, 260, 150, .55); L.point(300, 100, 120, 60, .25); L.point(320, 163, 170, 40, .5); L.point(30, 110, 60, 90, .2); }
      else if (d === 1) { L.ambient(.42); L.point(185, 74, 210, 130, .45); L.point(118, 90, 80, 80, .3); L.point(30, 110, 60, 90, .2); L.point(292, 92, 110, 70, .5); L.point(300, 163, 150, 30, .4); }
      else if (d === 2) { L.ambient(.24); L.point(190, 88, 160, 110, .62); L.point(112, 72, 90, 100, .62); L.point(240, 164, 130, 26, .5); L.point(450, 120, 60, 110, .4); }
      else { L.ambient(.14); L.poly([[60, 90], [250, -40], [300, 150], [60, 184]], 1, (x, y) => clamp(1 - (x - 60) / 230) ** .7); L.point(66, 130, 50, 90, .3); L.point(215, 60, 60, 60, .3); L.point(300, 166, 150, 24, .5); L.point(216, 118, 50, 30, .3); L.point(452, 170, 50, 60, .4); L.point(10, 100, 50, 80, .2); }
    },
    animate(s, d, t) {
      const fr = x => x - Math.floor(x);
      // snow past the window, behind the sash bars
      const n = d === 0 ? 9 : d === 3 ? 7 : 14;
      for (let i = 0; i < n; i++) {
        const sp = .1 + hash(i, 1) * .09, y = 26 + fr(t * sp + hash(i, 2)) * 56, x = 187 + fr(hash(i, 3) + Math.sin(t * .5 + i) * .03 + 1) * 58;
        if ((y > 54 && y < 62) || Math.abs(x - 216) < 2.5 || (y < 74 && x < 196) || (x > 237 && d < 2)) continue;
        s.px(x, y, d < 2 && x < 200 ? C(3) : BONE);
      }
      // tap drip: swells, falls, rings
      const per = [3.2, 2.1, 1.6, 2.6][d], k = fr(t / per);
      if (k < .8) s.rect(224, 109, 1, 1 + (k > .5 ? 1 : 0), BONE); else if (k < .93) s.rect(224, 110 + ((k - .8) / .13) ** 2 * 10 | 0, 1, 2, BONE); else s.rect(221, 119, 7, 1, BONE);
      if (d < 2) {                                   // tube under the cabinet; coffee steam
        const f = hash(Math.floor(t * 11), 5), off = d === 1 && fr(t / 7) > .8 && f > .45;
        if (off) { s.rect(265, 73, 44, 2, C(3)); s.rect(265, 73, 5, 2, BONE); s.rect(304, 73, 5, 2, BONE); }
        for (let i = 0; i < 9; i++) { const q = fr(t * .22 + i / 9), y = 107 - q * 26, x = 171 + Math.sin(q * 7 + t * .8) * (1 + q * 3); if (hash(i, 9) > q * .9) s.px(x, y, d ? C(3) : BONE); }
      }
      s.px(311, 91, fr(t / 2) < .5 ? C(d < 3 ? 5 : 4) : BLK); s.px(312, 91, fr(t / 2) < .5 ? C(d < 3 ? 5 : 4) : BLK);
      {                                              // clock: 3:14, give or take. Goes on a minute when nobody's looking; slips back one now and then
        const slip = fr(t / 9.7) < .035 || (d > 1 && fr(t / 4.3) < .03), min = 194 + (BW.minutes || 0) - (slip ? 1 : 0), y = d >= 3 ? 47 : 44, tilt = d >= 3 ? .5 : 0;
        const hand = (a, r, c) => s.line(170, y, 170 + Math.sin(a + tilt) * r, y - Math.cos(a + tilt) * r, c), sec = d ? 3.9 : 5.76;
        hand(min / 720 * 2 * Math.PI, 3.4, BLK); hand((min % 60) / 30 * Math.PI, 6, BLK); hand(sec - (slip ? .2 : fr(t) < .12 ? -.1 : 0), 6, C(5)); s.px(170, y, C(5));
      }
      // flies
      for (let i = 0; i < [0, 1, 3, 2][d]; i++) {
        const q = t * (.7 + i * .23) + i * 4, land = fr(t / (5 + i) + i * .3) < .4, bx = [232, 128, 200][i], by = [70, 60, 108][i];
        const x = land ? bx : bx + Math.sin(q * 2.3) * 17 + Math.sin(q * 5.1) * 6, y = land ? by : by + Math.cos(q * 3.1) * 11 + Math.sin(q * 7) * 3;
        s.rect(x, y, 2, 1, BLK); if (!land && fr(t * 12) < .5) s.px(x, y - 1, C(3));
      }
      if (d >= 2) {                                  // the wall runs
        const R0 = d === 2 ? [[101, 60, 55], [147, 66, 52]] : [[93, 60, 60], [103, 48, 44], [129, 56, 38], [149, 74, 46], [158, 66, 52]];
        R0.forEach(([x, y, l], i) => { const q = fr(t / (5 + i * 1.7) + i * .37), z = y + q * q * l; s.rect(x, z - 3, 1, 3, C(3)); s.px(x, z, BONE); });
      }
      if (d === 3) {
        const q = fr(t / 2.9); if (q < .3) { const y = 129 + (q / .3) ** 2 * 60; s.rect(121, y, 1, 3, C(5)); } // off the counter lip
        s.rect(60, 91, 1, 88, fr(t * 9) < .12 || fr(t / 6) > .97 ? C(3) : BONE);      // fridge lamp shivering
        const b = .5 + .5 * Math.sin(t * .9);         // slack paper breathing at the seam
        for (let y = 24; y < 70; y += 1) if (hash(y, 3) < b * .35) s.px(151 + Math.sin(y / 9) * 2, y, C(3));
      }
    }
  };
})();
