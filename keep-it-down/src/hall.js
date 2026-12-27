/* KEEP IT DOWN :: hall.js
   The hallway, cast a column at a time. Plan: x -1..1 across, z 0..LEN from the front door to the living room, heights in metres. Yaw 0 looks down
   the hall, + turns to the right. Pictures of the walls are painted once and sampled. What changes is light, held in one coarse grid: the lamp and
   how far gone the house is, and for each door whatever comes round it or under it. */
(function () {
  const KD = globalThis.KD, { fbm, clamp, lerp, smooth, hash } = KD, { P, B, K, V, X, S, L, D, U, Q } = KD.R, { INK } = KD;
  const LEN = 8.2, HT = 2.4, DH = 2.05, EYE = 1.45, FOC = 232, HZ = 112, RH = 270, JAMB = .1, NEAR = .28;
  /* ---------------------------------------------------------------- the plan */
  /* wall: L R (x = -1, 1), N the front, E the end. a..b along that wall. (x, z) the middle of the sill. Hung on the a side, opening away from the hall */
  const DOORS = {
    front: { wall: 'N', a: -.45, b: .45 }, kitchen: { wall: 'L', a: 1.55, b: 2.39 }, mine: { wall: 'R', a: 2.95, b: 3.79 }, bathroom: { wall: 'L', a: 3.95, b: 4.71 },
    spare: { wall: 'R', a: 5.45, b: 6.29 }, theirs: { wall: 'L', a: 6.25, b: 7.09 }, livingroom: { wall: 'E', a: -.7, b: .7 }
  };
  const THINGS = { coats: { wall: 'R', a: .5, b: 1.42, h0: .75, h1: 1.75 }, phone: { wall: 'L', a: 3.03, b: 3.25, h0: 1.2, h1: 1.56 }, photos: { wall: 'R', a: 4.06, b: 5.1, h0: 1.36, h1: 1.78 }, stain: { wall: 'L', a: 5.2, b: 5.72, h0: 1.0, h1: 1.8 } };
  const NAMES = Object.keys(DOORS), WALLS = ['L', 'R', 'N', 'E'];
  /* along the wall and out through it -> the plan */
  const plan = (w, p, q) => w === 'L' ? [-1 - q, p] : w === 'R' ? [1 + q, p] : w === 'N' ? [p, -q] : [p, LEN + q];
  for (const list of [DOORS, THINGS]) for (const id in list) { const o = list[id]; o.id = id; o.w = WALLS.indexOf(o.wall); [o.x, o.z] = plan(o.wall, (o.a + o.b) / 2, 0); }
  /* leaves: which edge they hang from, which way they reach from it, how wide. The living room has a pair, and the second one is the last to move */
  for (const id of NAMES) { const o = DOORS[id]; o.leaves = id === 'livingroom' ? [[o.b, -1, .7, 0], [o.a, 1, .7, .3]] : [[o.a, 1, o.b - o.a, 0]]; }
  const swing = (open, late) => 1.62 * Math.pow(clamp((open - late) / (1 - late)), .68);

  /* ---------------------------------------------------------------- pictures: tone and ramp, column by column, with smaller copies */
  /* smooth noise that repeats every 16, looked up */
  let NT = null; const noise = (x, y) => NT[((y * 16) & 255) << 8 | ((x * 16) & 255)];
  function noiseTable() { NT = new Float32Array(65536); const g = (x, y) => hash(x & 15, y & 15, 77); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = x >> 4, b = y >> 4; let u = (x & 15) / 16, v = (y & 15) / 16; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); NT[y << 8 | x] = lerp(lerp(g(a, b), g(a + 1, b), u), lerp(g(a, b + 1), g(a + 1, b + 1), u), v); } }
  const LIT = 16;                                         // on a ramp: gives light, takes none
  let RR = P; const put = (t, r) => { RR = r; return t; };
  function picture(wm, hm, res, f) {
    const w = Math.round(wm * res), h = Math.round(hm * res), t = new Uint8Array(w * h), r = new Uint8Array(w * h);
    for (let x = 0, i = 0; x < w; x++) for (let y = 0; y < h; y++, i++) { const v = f((x + .5) / res, (y + .5) / res); t[i] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255; r[i] = RR; }
    return copies({ w, h, t, r, res });
  }
  function copies(m) {
    m.lv = [m]; let a = m; while (m.lv.length < 6 && a.w > 7 && a.h > 7) {
      const w = a.w >> 1, h = a.h >> 1, t = new Uint8Array(w * h), r = new Uint8Array(w * h);
      for (let x = 0, i = 0; x < w; x++) for (let y = 0; y < h; y++, i++) { const k = 2 * x * a.h + 2 * y, q = k + a.h; t[i] = (a.t[k] + a.t[k + 1] + a.t[q] + a.t[q + 1] + 2) >> 2; const c = a.r[k]; r[i] = c === a.r[k + 1] || c === a.r[q] || c === a.r[q + 1] ? c : a.r[q + 1]; }
      a = { w, h, t, r }; m.lv.push(a);
    } return m;
  }
  /* mustard stripe with a sprig, the same paper as the rooms */
  const paper = (u, h) => {
    const n = Math.floor(u / .22), f = u / .22 - n, x = f * 22; let t = f < .5 ? .62 : .53; if (x < 1 || (x > 10 && x < 11)) t = .38; else if ((x > 2 && x < 3) || (x > 8 && x < 9)) t = .48;
    if (x > 12.5 && x < 20) { const v = ((h * 100 + (n & 1) * 15) % 30) - 13, a = Math.abs(x - 16.4); if (v > -7 && v < 7) { if (a < .55 && v > -5 && v < 2.4) t = .43; if (v > -3.4 && v < .4 && Math.abs(a - (v + 3.4) * .75) < .7) t = .43; if (Math.hypot(a, v - 3.8) < 1.75) t = .76; } }
    return t + (noise(u * 3, h * 2.6) - .5) * .17 + (noise(u * 9, h * 1.1 + 5) - .5) * .06;
  };
  /* paper above, boards below, skirting, rail and cornice */
  function wall(u, h, seed) {
    if (h < .13) return put(h > .12 ? .78 : h > .105 ? .3 : .46 + (noise(u * 2, h * 30 + seed) - .5) * .1, P);
    if (h < .135) return put(.08, P);
    if (h < .83) { const f = (u / .16) % 1; return put((f < .05 ? .1 : f < .12 ? .56 : f > .94 ? .3 : .4) - smooth(.76, .83, h) * .14 + (noise(u * 1.3 + Math.floor(u / .16) * 3.7, h * .9 + seed) - .5) * .16 + (noise(u * 26, h * 1.4) - .5) * .07, P); }
    if (h < .9) return put(h < .843 ? .06 : h > .886 ? .86 : h > .87 ? .62 : .5, P);
    if (h > 2.29) return put(h < 2.3 ? .1 : h < 2.32 ? .72 : h < 2.36 ? .46 : .6, P);
    return put(paper(u, h) - .12 * smooth(.94, .9, h) - .16 * smooth(2.1, 2.29, h), P);
  }
  /* a panelled leaf. u from the hinge, w wide */
  const grain = (u, h, s) => (noise(u * 11 + s, h * .8) - .5) * .13 + (noise(u * 34, h * 2.2 + s) - .5) * .08;
  const inset = (u, h, x0, x1, h0, h1) => { if (u < x0 || u > x1 || h < h0 || h > h1) return 0; const l = u - x0, r = x1 - u, b = h - h0, t = h1 - h, e = Math.min(l, r, b, t), dark = e === t || e === l; if (e < .012) return dark ? -.34 : .2; if (e < .02) return dark ? -.16 : .08; if (e < .05) return -.03; if (e < .062) return dark ? .18 : -.16; return .05; };
  const knob = (u, h, x, y, r, t) => { const a = (u - x) / r, b = (h - y) / r, d = Math.hypot(a, b); if (d > 1.9) return null; if (d > 1.55) return put(.12, P); if (d > 1.05) return put(.42, P); if (d > .92) return put(.05, P); return put(a * .5 - b * .8 < -.35 ? .96 : t - (a - b) * .3, S); };
  const LEAF = {
    kitchen: (u, h, w) => {
      const k = knob(u, h, w - .07, .98, .028, .5); if (k !== null) return k; const x = u - w / 2;
      if (h > 1.12 && h < 1.9 && Math.abs(x) < .29) { const e = Math.min(h - 1.12, 1.9 - h, .29 - Math.abs(x)); if (e < .018) return put(e < .009 ? .15 : .6, P); if (Math.abs(x) < .012 || Math.abs(h - 1.51) < .012) return put(x > .004 || h - 1.51 < -.004 ? .2 : .66, P); return put(.62 + .2 * Math.sin(u * 230) + (noise(u * 7, h * 5) - .5) * .24, B | LIT); }
      return put(.6 + grain(u, h, 1) + inset(u, h, .12, w - .12, .16, .88), P);
    },
    /* five panels, and a slotted lock you can turn with a coin */
    bathroom: (u, h, w) => {
      const k = knob(u, h, w - .07, 1.0, .026, .9); if (k !== null) return k; if (Math.hypot(u - w + .07, h - 1.13) < .021) return put(Math.abs(h - 1.13) < .005 && Math.abs(u - w + .07) < .014 ? 0 : .9, B);
      let t = .74; for (let i = 0; i < 5; i++) t += inset(u, h, .1, w - .13, .16 + i * .37, .47 + i * .37); return put(t - .1 * smooth(.3, .05, h) + grain(u, h, 5) * .8, P);
    },
    /* kept nice */
    theirs: (u, h, w) => { const k = knob(u, h, w - .07, .98, .03, .62); if (k !== null) return k; return put(.68 + grain(u, h, 9) * .5 + inset(u, h, .1, w / 2 - .03, .18, .86) + inset(u, h, w / 2 + .03, w - .12, .18, .86) + inset(u, h, .1, w / 2 - .03, 1.1, 1.88) + inset(u, h, w / 2 + .03, w - .12, 1.1, 1.88), P); },
    /* mine: what's left of some tape, and two new screw ends where the bolt goes through */
    mine: (u, h, w) => {
      const k = knob(u, h, w - .07, .98, .028, .56); if (k !== null) return k; for (const y of [1.27, 1.33]) { const d = Math.hypot(u - w + .075, h - y); if (d < .011) return put(1, K); if (d < .02) return put(d < .015 ? 0 : .3, P); if (d < .034 && h < y) return put(.86, P); }
      let t = .56 + grain(u, h, 3) + inset(u, h, .11, w - .13, .18, .84) + inset(u, h, .11, w - .13, 1.04, 1.88); for (const [x, y, q] of [[.29, 1.68, 1], [.52, 1.7, -1], [.31, 1.36, -1], [.51, 1.35, 1]]) { const a = (u - x) + (h - y) * q * .8, b = (h - y) - (u - x) * q * .8; if (Math.abs(a) < .034 && Math.abs(b) < .015) t += .2 + (noise(u * 30, h * 30) - .5) * .3; } return put(t, P);
    },
    /* Dale's: the paint has gone round the handle, the bottom has been pushed with a foot, and there's a towel on a hook */
    spare: (u, h, w) => {
      const c = .44, dy = 1.72 - h, sag = .012 * Math.sin(dy * 9 + 1); if (Math.abs(u - c) < .008 && h > 1.72 && h < 1.8) return put(1, K); if (h > 1.795 && h < 1.81 && Math.abs(u - c) < .02) return put(.9, K);
      const half = .02 + .16 * smooth(0, .16, dy) + sag; if (dy > 0 && dy < .74 + .02 * Math.sin(u * 30) && Math.abs(u - c) < half) { const f = (u - c) / half; let t = .5 + .26 * Math.sin(f * 7 + 2.2 * smooth(0, .5, dy) + f * f * 3) - .24 * Math.abs(f) - .2 * smooth(.45, .74, dy); if (dy > .56 && dy < .63) t -= .28; if (half - Math.abs(u - c) < .008) t = .04; return put(t, B); }
      if (dy > -.01 && dy < .78 && u - c < half + .05 && u > c) return put(.2 + grain(u, h, 2), P);
      const k = knob(u, h, w - .07, .98, .031, .3); if (k !== null) return k; const wear = clamp(1.25 - Math.hypot((u - w + .1) / .13, (h - .99) / .24) + (noise(u * 14, h * 11) - .5) * .7), kick = clamp(1 - h / .2 + (noise(u * 9, h * 18) - .5) * .9) * smooth(.1, .3, u);
      return put(lerp(.5 + grain(u, h, 7) * 1.3 + inset(u, h, .11, w - .13, .18, .84) + inset(u, h, .11, w - .13, 1.04, 1.88), .2 + (noise(u * 40, h * 9) - .5) * .3, clamp(wear * 1.1 + kick * .8)), P);
    },
    front: (u, h, w) => {
      const k = knob(u, h, w - .075, .98, .03, .6); if (k !== null) return k; if (Math.hypot(u - w + .075, h - 1.14) < .024) return put(Math.abs(u - w + .075) < .004 ? 0 : .85, S);
      /* letter flap, and the chain, hanging */
      if (Math.abs(u - w / 2) < .13 && Math.abs(h - .92) < .03) return put(Math.abs(h - .92) > .022 || Math.abs(u - w / 2) > .12 ? .06 : h > .925 ? .9 : .6, S);
      if (h > 1.28 && h < 1.32 && u > w - .1 && u < w - .015) return put(h > 1.31 || h < 1.29 ? .15 : .9, S); const sw = w - .058 - .05 * Math.sin(clamp((1.3 - h) / .22) * Math.PI * .5); if (h < 1.29 && h > 1.05 && Math.abs(u - sw) < .008) return put(((h * 60) | 0) & 1 ? .95 : .25, S);
      const x = Math.abs(u - w / 2); if (h > 1.4 && h < 1.86 && x < .25) { const e = Math.min(h - 1.4, 1.86 - h, .25 - x); if (e < .02) return put(e < .01 ? .08 : .6, P); if (x < .011 || Math.abs(h - 1.62) < .01) return put(.12, P); return put(.7 + .16 * smooth(1.5, 1.8, h) + (noise(u * 24, h * 24) - .5) * .3 - (h < 1.52 + .04 * noise(u * 9, 3) ? .3 : 0), L | LIT); }
      return put(.46 + grain(u, h, 4) * 1.2 + inset(u, h, .1, w / 2 - .03, .16, .8) + inset(u, h, w / 2 + .03, w - .1, .16, .8), U);
    },
    /* ribbed glass from the knees up */
    livingroom: (u, h, w) => {
      if (Math.abs(u - w + .06) < .014 && h > .92 && h < 1.14) return put(u - w + .06 < -.004 ? .95 : .35, S); const e = Math.min(u - .09, w - .1 - u, h - .62, 1.93 - h); if (e > .012) { if (Math.abs(h - 1.06) < .012 || Math.abs(h - 1.5) < .012 || Math.abs(u - w / 2) < .01) return put(.3, P); return put(.5 + .22 * Math.sin(u * 260) + (noise(u * 5, h * 4) - .5) * .3, P | LIT); }
      if (e > 0) return put(.1, P); return put(.56 + grain(u, h, 6) + inset(u, h, .1, w - .11, .12, .52), P);
    }
  };
  /* things standing off the wall: [wall, a, b, h0, h1, how far out, picture of the front, tone of its sides] */
  const casing = f => { const e = f < .5 ? f : 1 - f; return put(e < .08 ? .18 : f < .2 ? .9 : f < .34 ? .5 : f < .4 ? .3 : f < .75 ? .62 : .42, P); };
  const phone = (u, h) => {
    /* u 0..22 cm, h 0..36: a receiver hanging down the left, a dial beside it */
    const x = u - .04, y = h - .18, end = Math.abs(y) > .1, half = end ? .032 : .019; if (Math.abs(y) < .165 && Math.abs(x) < half) return put(x > half - .009 ? .45 : x < -half + .008 ? .7 : 1, B); if (Math.abs(y) < .175 && Math.abs(x) < half + .01) return put(.1, B);
    const e = u - .148, z = h - .2, d = Math.hypot(e, z); if (d < .064) { if (d > .057) return put(.1, B); const a = Math.atan2(z, e), n = Math.round(a / .57); if (d > .034 && Math.hypot(d * Math.cos(a) - .044 * Math.cos(n * .57), d * Math.sin(a) - .044 * Math.sin(n * .57)) < .0085 && n !== -1 && n !== -2) return put(.1, B); return put(d < .023 ? .5 : .95, B); }
    if (h > .06 && h < .085 && u > .1 && u < .195) return put(.95, B); return put(u < .006 || u > .214 || h < .008 || h > .352 ? .25 : .62 - (.18 - h) * .6, B);
  };
  const photo = (seed, pale) => (u, h, w, q) => {
    const e = Math.min(u, w - u, h, q - h); if (e < .02) return put(e < .006 ? .12 : e < .014 ? .72 : .2, P); if (e < .045) return put(.86, B); const x = (u / w - .5) * 2, y = h / q;
    /* hair, a face, a collar, shoulders */
    for (const [c, top, r, dark] of seed) { const a = (x - c) / r, b = (y - top) / (r * .9); if (Math.hypot(a, b) < 1 && !(b > .35 - Math.abs(a) * .5 && b > .1) && Math.abs(a) < .82) return put(a < .1 ? .92 : .58, S); if (Math.hypot(a / 1.12, b / 1.15) < 1 && (b > -.2 || dark)) return put(dark ? .04 : .5, P); if (Math.abs(a) < .4 && b < 0 && b > -1.5) return put(.7, S); if (b < -1.1 && Math.abs(a) < 1 + Math.sqrt(-1.1 - b) * 1.1) return put(Math.abs(a) < .5 + b * .15 ? .9 : (dark ? .5 : .16) + (a < 0 ? .12 : 0), pale ? V : P); } return put(.36 + y * .16 + (noise(x * 3, y * 3) - .5) * .12, V);
  };
  const BOX = [];
  for (const id of NAMES) { const o = DOORS[id]; BOX.push([o.wall, o.a - .085, o.a, 0, DH + .085, .025, u => casing(u / .085), .5], [o.wall, o.b, o.b + .085, 0, DH + .085, .025, u => casing(1 - u / .085), .5], [o.wall, o.a, o.b, DH, DH + .085, .025, (u, h) => casing(1 - h / .085), .5]); }
  BOX.push(['L', 3.03, 3.25, 1.2, 1.56, .075, phone, .34], ['L', 5.36, 5.48, 1.45, 1.55, .035, (u, h) => put(Math.min(u, .12 - u, h, .1 - h) < .008 ? .2 : Math.hypot(u - .06, h - .05) < .028 ? (Math.abs(u - .06) < .004 && h > .05 ? 0 : .55) : .9, B), .4]);
  BOX.push(['R', .44, 1.48, 1.68, 1.78, .03, (u, h) => put(h > .088 ? .8 : h < .01 ? .1 : .44 + grain(h, u * .6, 3), U), .3]);
  /* family. There were three of them; the paper is still bright where the third one was */
  BOX.push(['R', 4.06, 4.34, 1.36, 1.72, .022, photo([[-.3, .62, .24, 0], [.36, .55, .22, 1]], 0), .3], ['R', 4.46, 4.7, 1.42, 1.72, .022, photo([[0, .58, .3, 1]], 1), .3]);
  /* a Christmas card on the nail, once st.card says so */
  BOX.push(['R', 4.9, 5.04, 1.56, 1.765, .012, (u, h) => { const x = u - .07, e = Math.min(u, .14 - u, h, .205 - h); if (Math.hypot(x, h - .19) < .006) return put(0, K); if (e < .006) return put(.35, B); const y = h - .05, w = .046 * (1 - y / .11) * (.72 + .28 * ((y * 90) % 3.3 < 1.6)); if (y > 0 && y < .11 && Math.abs(x) < w) return put(.34 + (x < 0 ? .1 : 0), V); if (Math.abs(x) < .007 && y > -.016 && y <= 0) return put(.7, U); if (Math.hypot(x, y - .118) < .008) return put(.9, X); return put(.92, B); }, .7]); BOX[BOX.length - 1].card = 1;
  for (const b of BOX) b.w = WALLS.indexOf(b[0]);
  const GONE = [4.84, 5.1, 1.38, 1.72], SWITCH = [[0, 1.4, 1.13], [1, 2.8, 1.13], [1, 6.44, 1.13]];
  /* his coat hangs over hers, on one hook. Coats and lamps are stacks of ovals: middle x, z, rx, rz, h0..h1, how full it is at a height 0..1, how far its middle has moved along the wall, tone(angle, height) */
  const coat = (z, wide, h0, h1, t, r, s, out, long) => {
    const x = 1 - .08 - out, fold = (a, v) => (Math.sin(a * 4 + s + v * 1.6) * .5 + Math.sin(a * 9 - v * 3 + s * 2) * .3) * smooth(.95, .5, v), sleeve = (sd, k) => ({ x: x - .045, z: z + sd * (wide - .015), rx: .055, rz: .058, h0: h1 - long, h1: h1 - .06, n: 40, full: v => v > .9 ? Math.sqrt(1 - Math.pow((v - .9) / .101, 2)) * .9 + .1 : .82 + .18 * smooth(0, .8, v) + .07 * Math.sin(v * 17 + s + sd), dz: v => sd * (.03 * smooth(1, .5, v) - .035 * smooth(.45, 0, v)),
      tone: (a, v) => put(v < .025 ? .03 : v < .1 ? t + .16 : v < .115 ? .05 : t * k + .1 - Math.abs(a + sd * .3) * .16 + Math.sin(v * 21 + a * 3 * sd + s) * .1 * smooth(.2, .5, v) * smooth(.9, .6, v) + (Math.abs(v - .5 - a * .06) < .012 ? -.25 : 0), r) });
    return [{ x, z, rx: .085, rz: wide, h0, h1, n: 72, full: v => v > .985 ? .16 : v > .88 ? .26 + .74 * Math.pow((.985 - v) / .105, .62) : .93 + .07 * Math.cos(v * 7), tone: (a, v) => {
      let k = t + fold(a, v) * .3 - .1 * Math.abs(a) - .12 * smooth(.25, 0, v); const e = a - .12 - .05 * Math.sin(v * 5 + s), lap = (v - .7) * 2.2; if (v < .012) return put(.04, r); if (v < .03) return put(k * .55, r);
      if (v > .72 && Math.abs(e) < lap) return Math.abs(e) > lap - .16 ? put(k + .22, r) : v > .93 ? put(.75, B) : put(.05, r); if (v > .7 && Math.abs(Math.abs(e) - lap - .03) < .035) k = .04; else if (Math.abs(e) < .035 && v < .73) k = .05; else if (e > .06 && e < .15 && v < .7 && ((v * 9) % 1) < .13) return put(.9, S);
      if (v > .3 && v < .345 && Math.abs(Math.abs(e) - .75) < .3) k = v < .31 ? .05 : k + .14; return put(k, r); } }, sleeve(-1, .9), sleeve(1, 1.1)]; };
  const bowl = v => v > .8 ? .55 : Math.sqrt(1 - Math.pow((.8 - v) / .84, 2));
  const STACK = [...coat(.77, .165, .62, 1.7, .46, V, 1, 0, .6), ...coat(1.27, .15, .56, 1.71, .66, P, 2.4, .01, .58), ...coat(.86, .2, .76, 1.73, .5, U, 4, .075, .64),
    { x: 0, z: 2.9, rx: .19, rz: .19, h0: 2.2, h1: 2.4, n: 14, full: bowl, tone: (a, v) => v > .8 ? put(.2, P) : put(1 - .16 * (Math.sin(a * 12) > .7), K | LIT) },
    { x: 0, z: 6.35, rx: .19, rz: .19, h0: 2.2, h1: 2.4, n: 14, full: bowl, tone: (a, v) => put(v > .8 ? .15 : .34 + .3 * Math.sin(a * 2 + 1) - (v < .2 ? .2 : 0) - .1 * (Math.sin(a * 12) > .7), V) }];

  /* what's behind each door. d: how deep, l r: how far along the wall past each side, crop: which bit of the room's own picture is on the far wall */
  const BEHIND = {
    kitchen: { pic: 'kitchen', d: 2.7, l: 1.3, r: 2.6, crop: [92, 24, 212], side: 0, floor: 'lino' }, bathroom: { pic: 'bathroom', d: 1.9, l: .5, r: 1.5, crop: [150, 22, 210], side: 1, floor: 'tile' }, livingroom: { pic: 'livingroom', d: 3.4, l: 1.5, r: 1.9, crop: [130, 20, 226], side: 0, floor: 'rug' },
    mine: { pic: 'mine', d: 2.6, l: .7, r: 2.2, crop: [190, 20, 230], side: 0, floor: 'rug' }, theirs: { pic: 'theirs', d: 2.7, l: .7, r: 2.2, crop: [70, 20, 236], side: 0, floor: 'rug' }, spare: { pic: 'spare', d: 2.4, l: .7, r: 2, crop: [150, 20, 232], side: 0, floor: 'boards' }, front: { d: 9, l: 7, r: 7, out: 1, floor: 'path' }
  };
  const FLOOR = {
    lino: (u, v) => put(((u * 4 | 0) + (v * 4 | 0)) & 1 ? .62 + (noise(u * 8, v * 8) - .5) * .12 : .3 + (noise(u * 8, v * 8) - .5) * .12, P), tile: (u, v) => put(((u * 8 | 0) + (v * 8 | 0)) & 1 ? .86 : .1, B),
    rug: (u, v) => put(.4 + (noise(u * 16, v * 16) - .5) * .22, P), boards: (u, v) => put((u * 8) % 1 < .08 ? .1 : .5 + (noise(u * 32, v * 3) - .5) * .3, U), path: (u, v) => put(.5 + (noise(u * 16, v * 16) - .5) * .4, B)
  };
  const SIDE = [(u, h) => h < .12 ? put(.6, P) : put(paper(u, h), P), (u, h) => h < 1.3 ? put((u * 7) % 1 < .07 || (h * 7) % 1 < .07 ? .4 : .84, B) : put(.62, P)];
  const STREET = (u, h) => { const x = u - 7.5; if (h < .5) return put(.3 + (noise(u * 4, h * 9) - .5) * .3, D); for (const [a, b, t] of [[-6, -2.2, 1.75], [1.6, 5.6, 1.65]]) { const m = (a + b) / 2, top = t + .5 * (1 - Math.abs(x - m) / 2.4); if (x > a && x < b && h < top) return h > 1.0 && h < 1.4 && Math.abs(x - m + .8) < .3 ? put(.8, S | LIT) : put(.12, D); } if (Math.abs(x - .6) < .05 && h < 2.3) return put(.05, D); return put(.42 + (h - .5) * .16 + (noise(u * .8, h * 4) - .5) * .2, B | LIT); };

  let T = null, FIRST = null; const LOOKS = [];
  /* the pictures for a stage. behind(), under and the rest are the same objects in all of them */
  const look = d => { if (!FIRST) { paint(); FIRST = LOOKS[0] = T; } return T = LOOKS[d] || (LOOKS[d] = KD.wreckHall ? KD.wreckHall(FIRST, d, { DOORS, NAMES, BOX, copies, LEN, HT, DH }) : FIRST); };
  function paint() {
    if (T) return T; noiseTable(); T = {}; const R = 96;
    let was = -1, list = []; const shade = (w, u, h) => { if (u !== was) { was = u; list = BOX.filter(b => b[0] === w && !b.card && u > b[1] - .05 && u < b[2] + .05); } let k = 1; for (const [, a, b, h0, h1] of list) { const x = u < a ? a - u : u > b ? u - b : 0, y = h < h0 ? h0 - h : h > h1 ? h - h1 : 0; if (x < .05 && y < .07 && x + y > 0) k = Math.min(k, (h < h0 ? .45 : .72) + (x + y) * 5); } return k; };
    const side = (w, wm, seed) => picture(wm, HT, R, (u, h) => {
      const p = w === 'N' || w === 'E' ? u - 1 : u; let t = wall(u + seed, h, seed * 7); const r = RR;
      if (w === 'R') { for (const z of [.82, 1.27]) if (Math.abs(p - z) < .22 && h > .6 && h < 1.7) t *= .62 + .38 * smooth(.12, .22, Math.abs(p - z)); if (p > GONE[0] && p < GONE[1] && h > GONE[2] && h < GONE[3]) { const e = Math.min(p - GONE[0], GONE[1] - p, h - GONE[2], GONE[3] - h); t = e < .008 ? .36 : t + .14; } if (Math.hypot(p - 4.97, h - 1.76) < .008) t = 0; }
      if (w === 'L') { /* the cord, down and back up */ const c = p - 3.14, y = h - 1.2, dip = .34 * (1 - Math.pow(c / .1, 2)); if (Math.abs(c) < .1 && y < 0 && Math.abs(-y - dip) < .02 + Math.abs(c) * .22) { RR = B; return ((p * 90 + h * 90) | 0) & 1 ? .86 : .16; } }
      for (const [q, z, y] of SWITCH) if ((q ? 'R' : 'L') === w && Math.abs(p - z) < .04 && Math.abs(h - y) < .06) { RR = B; return Math.max(Math.abs(p - z) / .04, Math.abs(h - y) / .06) > .86 ? .2 : Math.abs(p - z) < .008 && Math.abs(h - y) < .018 ? (h > y ? .1 : .5) : .92; }
      RR = r; return t * shade(w, p, h);
    });
    T.wall = [side('L', LEN, 0), side('R', LEN, 1.37), side('N', 2, 3), side('E', 2, 5)];
    /* runner over boards; a mat inside the front door. Columns run down the hall */
    T.floor = picture(2, LEN, R, (u, z) => {
      const x = u - 1, e = Math.abs(x); if (z > .16 && z < .68 && e < .4) { const q = Math.min(z - .16, .68 - z, .4 - e); return put(q < .03 ? .18 : .4 + (noise(u * 40, z * 40) - .5) * .5, U); }
      if (e < .55 && z > .8 && z < LEN - .18) { const q = Math.min(.55 - e, z - .8, LEN - .18 - z); if (q < .012) return put(.1, P); if (q > .06 && q < .1) return put(.74 + (noise(u * 30, z * 30) - .5) * .2, P); if (q < .13 && q > .115) return put(.2, P);
        /* lozenges, trodden down the middle */ const a = ((u * 3.1 + z * 3.1) % 1 + 1) % 1, b = ((u * 3.1 - z * 3.1) % 1 + 1) % 1, m = Math.max(Math.abs(a - .5), Math.abs(b - .5)), wear = smooth(.32, 0, e) * (.5 + noise(u * 2, z * 1.6)); return put(lerp(m > .44 ? .54 : m < .14 ? .5 : .32, .42, wear * .75) + (noise(u * 40, z * 40) - .5) * .13, P); }
      const f = (u / .125) % 1, n = Math.floor(u / .125), j = ((z + n * .73) % 2.1), sh = e < .62 && e >= .55 ? .7 : e > .94 ? .55 : 1; return put((f < .06 || j < .012 ? .06 : .56 + (hash(n, Math.floor((z + n * .73) / 2.1), 4) - .5) * .2 + (noise(u * 30, z * 1.4) - .5) * .28) * sh, U);
    });
    T.ceil = picture(2, LEN, 48, (u, z) => put(.6 + (noise(u * 2.5, z * 2.5) - .5) * .14 - .3 * (Math.abs((z + .04) % 1.64 - .04) < .012) - (Math.min(u, 2 - u) < .05 ? .3 : 0), P));
    T.leaf = {}; for (const id of NAMES) { const w = DOORS[id].leaves[0][2]; T.leaf[id] = picture(w, DH, 128, (u, h) => { const t = LEAF[id](u, h, w), e = Math.min(u, w - u, DH - h); if (RR & LIT) return t; return e < .008 ? t * .3 : t; }); }
    T.box = BOX.map(b => picture(b[2] - b[1], b[4] - b[3], b[4] - b[3] > 1 || b[2] - b[1] > .5 ? 96 : 160, (u, h) => b[6](u, h, b[2] - b[1], b[4] - b[3])));
    T.under = {}; T.back = {}; T.side = {}; return T;
  }
  /* the far wall of a room is cut out of the room's own finished picture, so what's seen from the hall is what's there. Made the first time a door is opened */
  function behind(id) {
    if (T.back[id]) return; const o = BEHIND[id], w = DOORS[id].b - DOORS[id].a + o.l + o.r; T.under[id] = picture(1, 1, 64, FLOOR[o.floor]); if (o.out) { T.side[id] = T.back[id] = picture(w, HT + 1, 32, STREET); return; }
    T.side[id] = picture(2, HT, 64, SIDE[o.side]); const f = KD.frame && KD.frame(o.pic + (T.d || 0)); if (!f) { T.back[id] = picture(w, HT, 64, SIDE[o.side]); return; }
    /* its dots smoothed back into tone, two by two */ const [x0, y0, y1] = o.crop, k = (y1 - y0) / HT, TN = [0, 1, .33, .66, .3, .55], g = (x, y) => { const c = f.d[clamp(y, 0, RH - 1) * 640 + clamp(x, 0, 639)]; return c > 5 ? 0 : TN[c]; };
    T.back[id] = picture(w, HT, k, (u, h) => { const x = Math.floor(x0 + u * k), y = Math.floor(y1 - h * k); return put((g(x, y) * 2 + g(x + 1, y) + g(x, y + 1) + g(x + 1, y + 1) + g(x - 1, y) + g(x, y - 1)) / 7, P); });
  }
  /* ---------------------------------------------------------------- damp: 0 dry .. 255 the join itself, one map a stage. It starts by the thermostat, then from skirting, casings and ceiling */
  const WR = 48, WET = [];
  function damp(d) {
    if (WET[d]) return WET[d]; const R = [0, .34, .55, .72][d], GT = [1, .53, .5, .47][d], pt = (u, q) => clamp((fbm(u * 1.6, q * 3.7, 9) - GT) * 4.2), n = Math.round(LEN * WR), m = Math.round(HT * WR), out = [];
    for (let w = 0; w < 5; w++) {
      const cols = w > 1 ? Math.round(2 * WR) : n, rows = w === 4 ? n : m, a = new Uint8Array(cols * rows); out.push({ a, w: cols, h: rows }); if (!d) continue;
      if (w === 4) { for (let y = 0; y < rows; y++) { const z = (y + .5) / WR, q = [R * .5 * pt(z, 8), R * .5 * pt(z, 9)]; for (let x = 0; x < cols; x++) { const s = x < cols / 2 ? 0 : 1, e = (s ? cols - x : x) / WR; if (q[s] > .02 && e < q[s] * 1.3) a[x * rows + y] = 255 * clamp(1 - e / (q[s] * (.6 + .8 * noise(x * .2, y * .16)))); } } continue; }
      /* each join: a patch along it that has gone, and how far out */
      const list = NAMES.filter(id => DOORS[id].w === w).map(id => DOORS[id]), off = w > 1 ? -1 : 0, sk = [], tp = []; for (let x = 0; x < cols; x++) { sk.push(R * .9 * pt(x / WR, 1 + w)); tp.push(d > 1 ? R * .7 * pt(x / WR, 30 + w) : 0); }
      const side = list.map((o, i) => [0, 1].map(e => { const g = []; for (let y = 0; y < rows; y++) g.push(R * .8 * pt(y / WR, 5 + w * 7 + i * 2 + e)); return g; }));
      for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
        const u = x / WR + off, h = y / WR, rag = .5 + noise(u * 9 + 16, h * 5 + w) * .7 + noise(u * 23 + 32, h * 14) * .35; let v = 0; if (h > .13 && sk[x] > .02) v = Math.max(v, 1 - (h - .13) / (sk[x] * rag)); if (h < 2.3 && tp[x] > .02) v = Math.max(v, 1 - (2.3 - h) / (tp[x] * rag));
        for (let i = 0; i < list.length; i++) { const o = list[i], l = o.a - .085 - u, r = u - o.b - .085; if (h > DH + .09) continue; if (l > 0 && l < 1 && side[i][0][y] > .02) v = Math.max(v, 1 - l / (side[i][0][y] * rag)); if (r > 0 && r < 1 && side[i][1][y] > .02) v = Math.max(v, 1 - r / (side[i][1][y] * rag)); }
        if (w === 0) { const e = Math.hypot((u - 5.42) / [1, .24, .34, .44][d], (h - 1.5) / (h < 1.5 ? [1, .5, .8, 1.1][d] : .22)); v = Math.max(v, 1.05 - e + (noise(u * 9, h * 5) - .5) * .6); }
        a[x * rows + y] = 255 * clamp(v);
      }
    } return WET[d] = out;
  }
  /* ---------------------------------------------------------------- light, 24 to the metre: the four walls, the floor, the ceiling */
  const GR = 24, GZ = Math.round(LEN * GR) + 1, GX = 2 * GR + 1, GH = Math.round(HT * GR) + 1, OFF = [0, GZ * GH, 2 * GZ * GH, (2 * GZ + GX) * GH, (2 * GZ + 2 * GX) * GH, (2 * GZ + 2 * GX) * GH + GX * GZ], GN = OFF[5] + GX * GZ;
  const G = new Float32Array(GN), BASE = [], SPILL = {}; let key = '';
  /* f(x, h, z, wall, index) over every point of the grid */
  const each = f => { for (let w = 0; w < 4; w++) { const n = w < 2 ? GZ : GX; for (let u = 0, k = OFF[w]; u < n; u++) for (let v = 0; v < GH; v++, k++) f(w === 0 ? -1 : w === 1 ? 1 : u / GR - 1, v / GR, w === 2 ? 0 : w === 3 ? LEN : u / GR, w, k); } for (let c = 4; c < 6; c++) for (let x = 0, k = OFF[c]; x < GX; x++) for (let z = 0; z < GZ; z++, k++) f(x / GR - 1, c === 4 ? 0 : HT, z / GR, c, k); };
  function base(d) {
    if (BASE[d]) return BASE[d]; const o = new Float32Array(GN), lamp = [.88, .74, .62, .6][d], amb = [.58, .5, .4, .3][d];
    each((x, h, z, w, k) => { const dz = z - 2.9, dl = dz * dz + x * x * .5 + (w === 5 ? 0 : (2.3 - h) * (2.3 - h) * .3), corner = Math.min(w < 2 ? 9 : 1 - Math.abs(x), w === 2 || w === 3 ? 9 : Math.min(z, LEN - z), w === 5 ? 9 : HT - h + .1, w === 4 ? 9 : h + .12); o[k] = (amb + lamp / (1 + dl * .34)) * (.68 + .32 * smooth(0, .4, corner)) * (d > 1 ? 1 + .35 * smooth(3, 0, LEN - z) : 1); }); return BASE[d] = o;
  }
  /* what one door throws into the hall. Open: its room's lamp, through the gap past the edge of the leaf, onto the floor and the far wall. Shut: a line on the floor, broken where there are feet, or the dark under it */
  function spill(id, s, tv) {
    const o = DOORS[id], out = new Float32Array(GN), mid = (o.a + o.b) / 2, w = o.w, open = s.open || 0, lit = s.light || 0, lf = o.leaves.map(([h, dir, len, late]) => { const a = swing(open, late); return [h, JAMB, h + dir * Math.cos(a) * len, JAMB + Math.sin(a) * len]; });
    const src = tv ? [[mid + .9, 1.6, .8], [mid + 1.05, 1.7, .9]] : id === 'front' ? [[mid - .7, 3, 2.6], [mid, 3, 2.6], [mid + .7, 3, 2.6]] : [-1, 0, 1].map(e => [(id === 'livingroom' ? mid : lerp(o.b + .3, mid - .1, smooth(.2, .8, open))) + e * lerp(.05, .12, open), 2.1, 2.1]), g = (tv ? 1 : lit * lerp(2.7, .95, smooth(.1, .8, open))) / src.length;
    each((x, h, z, c, k) => {
      if (c === w) return; const p = w < 2 ? z : x, q = w === 0 ? -1 - x : w === 1 ? x - 1 : w === 2 ? -z : z - LEN; if (Math.abs(p - mid) > 3 || q < -4) return; let v = 0;
      if (open > .01 && c < 5 && q < -.001) for (const [sp, sq, sh] of src) {
        const at = y => p + (sp - p) * (y - q) / (sq - q), p0 = at(0), p1 = at(JAMB); if (p0 < o.a || p0 > o.b || p1 < o.a || p1 > o.b || h + (sh - h) * -q / (sq - q) > DH) continue; let hid = false;
        for (const [ax, ay, bx, by] of lf) { const dx = sp - p, dy = sq - q, ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex; if (Math.abs(den) < 1e-6) continue; const t = ((ax - p) * ey - (ay - q) * ex) / den, u = ((ax - p) * dy - (ay - q) * dx) / den; if (t > 0 && t < 1 && u > 0 && u < 1) { hid = true; break; } }
        if (!hid) { const r2 = (p - mid) * (p - mid) + q * q, far = Math.hypot(sp - p, sq - q, sh - h), face = c === 4 ? sh : c > 1 === w > 1 ? sq - q : Math.abs(sp - p); v += g * (.15 + face / far) * (c === 4 ? 1.35 : .8) / (1 + r2 * .22); }
      }
      if (c === 4 && !tv && open < .5) { const e = Math.max(0, o.a - p, p - o.b), r = -q, sh = 1 - open * 2; if (lit > .02) { let l = lit * 1.5 * smooth(.42, 0, Math.hypot(r, e * 1.6)) * (e > 0 ? .5 : 1); if (s.feet) for (const f of [-.13, .13]) l *= 1 - .9 * smooth(.075 + r * .1, .03 + r * .1, Math.abs(p - mid - f)); v += l * sh; } else v -= .5 * sh * smooth(.5, 0, Math.hypot(r * .8, e * 1.4)); }
      out[k] = v;
    }); return out;
  }
  const level = st => Math.round(clamp(st.tv === undefined ? .6 : st.tv) * 24) / 24;
  const SUM = new Float32Array(GN); let key2 = '';
  function light(st, d) {
    const doors = st.doors || {}, dark = clamp(st.dark || 0), tv = level(st), lamp = st.lamp === undefined ? 1 : st.lamp, men = st.sprites || []; let ks = d + ',' + lamp; for (const id of NAMES) { const s = doors[id] || {}, k = (s.open || 0) + '|' + (s.light || 0) + '|' + (s.feet ? 1 : 0); if (!SPILL[id] || SPILL[id].k !== k) SPILL[id] = { k, g: spill(id, s, false), tv: id === 'livingroom' && s.open ? spill(id, s, true) : null }; ks += ';' + k; }
    /* the doors change now and then, the television all the time */
    if (ks !== key2) { key2 = ks; key = ''; const b = base(d), m = .3 + .7 * lamp; for (let k = 0; k < GN; k++) SUM[k] = b[k] * m; for (const id of NAMES) { const g = SPILL[id].g; for (let k = 0; k < GN; k++) SUM[k] += g[k]; } }
    const now = dark + ',' + tv + men.map(q => q.x.toFixed(2) + ',' + q.z.toFixed(2)); if (now === key) return; key = now; const g = SPILL.livingroom.tv, m = 1 - dark; for (let k = 0; k < GN; k++) { const v = g ? SUM[k] + g[k] * tv : SUM[k]; G[k] = (v < .06 ? .06 : v) * m; }
    /* the floor is darker under somebody */
    for (const q of men) for (let x = 0, k = OFF[4]; x < GX; x++) for (let z = Math.max(0, Math.ceil((q.z - .34) * GR)), e1 = Math.min(GZ, (q.z + .34) * GR); z < e1; z++) { const e = Math.hypot((x / GR - 1 - q.x) / .42, (z / GR - q.z) / .34); if (e < 1) G[k + x * GZ + z] *= .25 + .75 * e; }
  }

  /* ---------------------------------------------------------------- the picture */
  /* [ramp][tone 0..255][place in the 4x4] -> colour */
  const LUT = new Uint8Array(16 * 256 * 16), BAY = Array.from({ length: 16 }, (_, i) => KD.bayer(i & 3, i >> 2));
  for (let r = 1; r < 16; r++) { const st = KD.RAMPS[r]; if (!st) continue; const n = st.length - 1; for (let t = 0; t < 256; t++) { const v = t / 255 * n, s = Math.min(n, v | 0), f = s >= n ? 0 : (v - s - .07) / .86; for (let b = 0; b < 16; b++) LUT[r << 12 | t << 4 | b] = f > BAY[b] ? st[s + 1] : st[s]; } }
  const SOAK = new Float32Array(256), DIM = new Float32Array(256), EDGE = new Float32Array(256); for (let a = 0; a < 256; a++) { const v = a / 255; SOAK[a] = smooth(.05, 1.15, v); DIM[a] = 1 - .8 * smooth(0, .5, v); EDGE[a] = 1 - .8 * smooth(.55, 1, v); }
  /* the last stage: nothing gets past mustard */
  const PLAIN = Uint8Array.from({ length: 32 }, (_, i) => i), DULL = Uint8Array.from({ length: 32 }, (_, i) => [P, L, S, U].includes(i & 15) ? V | (i & 16) : i);
  const Q0 = new Float64Array(4), P0 = new Float64Array(4), dP = new Float64Array(4), dQ = new Float64Array(4), T1 = new Float32Array(4096), LC = new Float32Array(GH + 1);
  let Z = new Float32Array(0), out_ = new Uint8Array(0), W_, H_ = RH, cy_, eye_, map_, br_ = 0, dk_ = 1; // up: a whole wall, measured from the floor
  const fog = t => clamp(1.1 - t * .045, .4, 1.06);

  /* one column of a picture, h0..h1, t away. u in its own pixels, du how many of them this column covers. g: a column of the light grid, or 0 and k alone. glow: how bright its lit parts are. wet: a column of damp */
  function column(i, t, h0, h1, m, u, du, k, g, glow, wet, wo) {
    const px = t / FOC, yt = Math.max(0, Math.ceil(cy_ - (h1 - eye_) / px - .5)), yb = Math.min(H_, Math.ceil(cy_ - (h0 - eye_) / px - .5)); if (yt >= yb) return; const from = m.up ? 0 : h0;
    const fp = px * m.res; let l = fp > 1.45 ? Math.min(m.lv.length - 1, Math.round(Math.log2(fp) + .3)) : 0; const a = m.lv[l], sc = m.res / (1 << l), n = Math.min(6, Math.max(1, Math.round(du / (1 << l)))), ah = a.h, at = a.t, ar = a.r, ul = u / (1 << l), step = du / (1 << l) / n;
    let c0 = ul | 0; c0 = (c0 < 0 ? 0 : c0 >= a.w ? a.w - 1 : c0) * ah; let vs = (eye_ + (cy_ - yt - .5) * px - from) * sc; const dv = px * sc, f = fog(t) * k, bx = i & 3; let q = yt * W_ + i, hh = eye_ + (cy_ - yt - .5) * px;
    for (let y = yt; y < yb; y++, q += W_, vs -= dv, hh -= px) {
      if (t >= Z[q]) continue; Z[q] = t; let v = vs | 0; if (v < 0) v = 0; else if (v >= ah) v = ah - 1; let tn = at[c0 + v], r = ar[c0 + v];
      if (n > 1) { let sum = 0; for (let s = 0; s < n; s++) { let c = (ul + (s - (n - 1) / 2) * step) | 0; c = c < 0 ? 0 : c >= a.w ? a.w - 1 : c; sum += at[c * ah + v]; } tn = sum / n; }
      if (r & LIT) { r = map_[r] & 15; tn *= glow; } else {
        r = map_[r]; let lg = f; if (g) { const e = hh * GR, e0 = e | 0; lg = e0 < GH - 1 ? f * (g[e0] + (g[e0 + 1] - g[e0]) * (e - e0)) : f * g[GH - 1]; }
        if (wet) { const w = wet[wo + ((hh * WR) | 0)]; if (w) { const aa = Math.min(255, Math.max(0, w + br_)); if (BAY[((y + 1) & 3) << 2 | ((i + 3) & 3)] < SOAK[aa]) { r = Q; tn = (76 + tn * .42) * EDGE[aa]; lg = (lg < .5 ? .5 + lg * .4 : .7) * dk_; } else tn *= DIM[aa]; } }
        tn *= lg;
      }
      out_[q] = LUT[(r << 12) | ((tn > 255 ? 255 : tn | 0) << 4) | (y & 3) << 2 | bx];
    }
  }
  /* a flat tone from h0 to h1 */
  function plain(i, t, h0, h1, tone, r) { const px = t / FOC, yt = Math.max(0, Math.ceil(cy_ - (h1 - eye_) / px - .5)), yb = Math.min(H_, Math.ceil(cy_ - (h0 - eye_) / px - .5)), tn = clamp(tone) * 255 | 0; r = map_[r] & 15; for (let y = yt, q = yt * W_ + i; y < yb; y++, q += W_) { if (t >= Z[q]) continue; Z[q] = t; out_[q] = LUT[r << 12 | tn << 4 | (y & 3) << 2 | i & 3]; } }
  const gcol = (w, p) => { const e = clamp(w < 2 ? p * GR : (p + 1) * GR, 0, (w < 2 ? GZ : GX) - 1.001), a = e | 0, f = e - a, o = OFF[w] + a * GH; for (let v = 0; v < GH; v++) LC[v] = G[o + v] + (G[o + v + GH] - G[o + v]) * f; return LC; };

  /* st { d, br, tv, dark, lamp, card, doors, sprites }. dark 1 is black, doors and all; lamp 0 puts out the hall's own light and leaves theirs.
     Writes the 270 rows of the picture into out, W wide and H high, from row y0 (which can run off either end).
     cam { x, z, yaw, bob, tilt }; tilt is how many rows she's looking down; left out, she looks down at a door as she comes up to it. She can be a little way through a doorway */
  function render(out, W, H, y0, cam, st) {
    const d = clamp(st.d | 0, 0, 3); look(d); const doors = st.doors || {}, tv = level(st), dark = clamp(st.dark || 0), sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw), cx = W / 2; light(st, d); const wet = null;
    if (Z.length !== W * RH) { Z = new Float32Array(W * RH); out_ = new Uint8Array(W * RH); } Z.fill(1e9); W_ = W; dk_ = 1 - dark; eye_ = EYE + (cam.bob || 0); cy_ = HZ - Math.round(cam.tilt === undefined ? tilt(cam) : cam.tilt); map_ = PLAIN; br_ = (st.br || 0) * 16;
    const lampOn = dk_ * [1, 1, .72, .5][d] * (st.lamp === undefined ? 1 : .35 + .65 * st.lamp), sf = sn / FOC, cf = cs / FOC, ddP = [-sf, -sf, cf, cf], ddQ = [-cf, cf, sf, -sf], hang = {}; Q0[0] = -(cam.x + 1); Q0[1] = cam.x - 1; Q0[2] = -cam.z; Q0[3] = cam.z - LEN; P0[0] = P0[1] = cam.z; P0[2] = P0[3] = cam.x;
    for (const id of NAMES) { const s = doors[id] || {}; hang[id] = DOORS[id].leaves.map(([h, dir, len, late]) => { const a = swing(s.open || 0, late); return { h, dir, len, ex: h + dir * Math.cos(a) * len, ey: JAMB + Math.sin(a) * len, a, late }; }); if ((s.open || 0) > .005) behind(id); }
    for (let i = 0; i < W; i++) {
      const a = (i + .5 - cx) / FOC, dx = cs * a + sn, dz = cs - sn * a; dP[0] = dP[1] = dz; dP[2] = dP[3] = dx; dQ[0] = -dx; dQ[1] = dx; dQ[2] = -dz; dQ[3] = dz; let t = 1e9, w = 0; for (let k = 0; k < 4; k++) if (dQ[k] > 1e-6) { const q = -Q0[k] / dQ[k]; if (q < t) { t = q; w = k; } } if (t < .02) t = .02; T1[i] = t;
      const p = P0[w] + dP[w] * t, foot = Math.abs((ddP[w] * dQ[w] - dP[w] * ddQ[w]) * t / dQ[w]); let door = null; for (const id of NAMES) { const o = DOORS[id]; if (o.w === w && p > o.a && p < o.b) door = o; }
      const m = T.wall[w], uu = w < 2 ? p : p + 1; m.up = 1;
      column(i, t, door ? DH : 0, HT, m, uu * m.res, foot * m.res, 1, gcol(w, p), 0, null, 0); if (door) through(i, t, door, w, p, dP[w], dQ[w], P0[w], Q0[w], hang[door.id], doors[door.id] || {}, d, tv);
      /* what stands off the walls, or one of its sides */
      for (let b = 0; b < BOX.length; b++) { const q = BOX[b]; if (q.card && !st.card) continue; if (d && q[5] === .022) continue; const k = q.w, a0 = q[1], b0 = q[2], h0 = q[3], h1 = q[4], dep = q[5], sd = q[7], DP = dP[k], DQ = dQ[k], tq = DQ > 1e-6 ? (-dep - Q0[k]) / DQ : 1e9, pp = P0[k] + DP * tq, mb = T.box[b];
        if (tq > .05 && tq < 1e8 && pp >= a0 && pp <= b0) { if (tq < t + .001) column(i, tq, h0, h1, mb, (pp - a0) * mb.res, Math.abs((ddP[k] * DQ - DP * ddQ[k]) * tq / DQ) * mb.res, 1, gcol(k, pp), 0, null, 0); continue; }
        const e = DP > 0 ? a0 : b0, te = (e - P0[k]) / DP; if (te > .05 && te < t + .03) { const qe = Q0[k] + DQ * te; if (qe > -dep && qe < 0) plain(i, te, h0, h1, sd * (DP > 0 ? .8 : 1.1) * gcol(k, e)[30] * fog(te), P); } }
      for (let b = 0; b < STACK.length; b++) stack(i, STACK[b], cam, dx, dz, t, lampOn);
    }
    ground(cam, sn, cs, cx, wet);
    for (const q of (st.sprites || []).slice().sort((a, b) => far(cam, b) - far(cam, a))) figure(q, cam, sn, cs, cx, d);
    const ya = Math.max(0, -y0), yb = Math.min(RH, H - y0); if (yb > ya) out.set(ya === 0 && yb === RH ? out_ : out_.subarray(ya * W, yb * W), (ya + y0) * W); seen.cam = cam;
  }
  /* what's in a doorway: the jamb, the leaf at whatever angle it hangs, the light under it, the room */
  function through(i, t1, o, w, p, dP, dQ, P0, Q0, leaves, s, d, tv) {
    const id = o.id, open = s.open || 0, lit = s.light || 0, hallL = gcol(w, p)[24], lvl = (id === 'livingroom' ? .16 + lit * .6 + tv * .55 : id === 'front' ? .3 + lit * .7 : .2 + lit * 1.1) * [1, .95, .8, .7][d] * dk_, tj = Math.max(t1, (JAMB - Q0) / dQ), pj = P0 + dP * tj;
    /* the side of the opening */
    if (pj <= o.a || pj >= o.b) { const te = Math.max(t1, ((pj <= o.a ? o.a : o.b) - P0) / dP); plain(i, te, 0, DH, (.55 - .2 * (Q0 + dQ * te) / JAMB) * (hallL + lvl * open * .7) * fog(te), P); soffit(i, t1, te, .3 * hallL); sill(i, t1, te, .4 * hallL); return; }
    soffit(i, t1, tj, .3 * hallL); let bt = 1e9, bu = 0, bl = null; for (const f of leaves) { const ex = f.ex - f.h, ey = f.ey - JAMB, den = dP * ey - dQ * ex; if (Math.abs(den) > 1e-7) { const tl = ((f.h - P0) * ey - (JAMB - Q0) * ex) / den, u = ((f.h - P0) * dQ - (JAMB - Q0) * dP) / den; if (tl > .05 && u >= 0 && u <= 1 && tl < bt) { bt = tl; bu = u; bl = f; } }
      /* its edge */ if (f.a > .02) { const nx = Math.sin(f.a) * f.dir * .04, ny = -Math.cos(f.a) * .04, dn = dP * ny - dQ * nx; if (Math.abs(dn) > 1e-7) { const te = ((f.ex - P0) * ny - (f.ey - Q0) * nx) / dn, v = ((f.ex - P0) * dQ - (f.ey - Q0) * dP) / dn; if (te > .05 && v >= 0 && v <= 1 && te < bt) { bt = te; bu = -1; bl = f; } } } }
    sill(i, t1, tj, .42 * (hallL + lit * .7 * dk_)); if (open > .005 && (!bl || bl.a > .02)) inside(i, tj, o, dP, dQ, P0, Q0, lvl); if (!bl) return; if (bu < 0) { Z_near(i, bt); plain(i, bt, 0, DH - .01, (.28 * dk_ + .45 * lvl) * fog(bt), P); return; }
    /* the leaf takes the hall's light shut, and its own room's as it goes back. Dark under a dark door */
    const m = T.leaf[id], g = gcol(w, p), mix = lerp(1, .45, clamp(open)), sh = 1 - .3 * Math.sin(bl.a), glow = (id === 'livingroom' ? .2 + lit * .5 + tv * .55 : id === 'front' ? .25 + lit * .75 : .16 + lit * .85) * dk_; for (let v = 0; v < GH; v++) g[v] = (g[v] * mix + (1 - mix) * lvl * .8) * sh * (lit < .05 && open < .3 ? 1 - .55 * smooth(12, 0, v) : 1);
    const un = bu * bl.len, across = Math.abs(dP * (bl.ey - JAMB) - dQ * (bl.ex - bl.h)) / bl.len; Z_near(i, bt); column(i, bt, 0, DH - .008, m, un * m.res, bt / FOC * (dP * dP + dQ * dQ) / Math.max(.08, across) * m.res, 1, g, glow, null, 0); if (s.feet && open < .3 && !(bl.late)) shape(i, bt, un - bl.len / 2, m, un);
    /* under it */ if (open < .5) { const px = bt / FOC, y = cy_ + eye_ / px, n = Math.max(1, Math.round(.02 / px)), foot = s.feet && Math.min(Math.abs(p - o.x_ - .13), Math.abs(p - o.x_ + .13)) < .055, tn = foot || lit < .02 ? 0 : Math.min(255, 255 * (.25 + lit) * dk_) | 0, yb = Math.ceil(y - .5); for (let q = Math.max(0, yb - n); q < Math.min(H_, yb); q++) out_[q * W_ + i] = LUT[(tn ? S : K) << 12 | tn << 4 | (q & 3) << 2 | i & 3]; }
  }
  for (const id of NAMES) DOORS[id].x_ = (DOORS[id].a + DOORS[id].b) / 2;
  /* the leaf stands in front of the room that was just drawn: let it over */
  function Z_near(i, t) { const e = Math.min(H_, Math.ceil(cy_ + eye_ * FOC / t - .5)); for (let y = Math.max(0, Math.ceil(cy_ - (DH - eye_) * FOC / t - .5)), q = y * W_ + i; y < e; y++, q += W_) if (Z[q] > t) Z[q] = 1e9; }
  /* somebody close behind the glass, broken up by the ribs */
  function shape(i, t, x, m, un) {
    const px = t / FOC, u = Math.min(m.w - 1, un * m.res | 0) * m.h; x += .028 * Math.sin(un * 150);
    for (let y = Math.max(0, Math.ceil(cy_ - (DH - eye_) / px)); y < Math.min(H_, cy_ + eye_ / px); y++) {
      const h = eye_ + (cy_ - y - .5) * px, q = y * W_ + i; if (Z[q] < t - .001 || !(m.r[u + clamp(h * m.res | 0, 0, m.h - 1)] & LIT)) continue; const w = h > 1.6 ? .1 : h > 1.47 ? .075 : .075 + .17 * smooth(1.48, 1.36, h), e = (Math.abs(x) - w * (h > 1.6 ? Math.sqrt(Math.max(0, 1 - Math.pow((h - 1.6) / .16, 2))) : 1)) / .07;
      const b = BAY[(y & 3) << 2 | i & 3]; if (e < 1 && h < 1.76 && b < .92 - e * .8) out_[q] = b < .8 - e * .9 ? INK : KD.SAGE;
    }
  }
  const soffit = (i, t0, t1, tn) => { for (let y = Math.max(0, Math.ceil(cy_ - (DH - eye_) * FOC / t0 - .5)), e = Math.min(H_, Math.ceil(cy_ - (DH - eye_) * FOC / t1 - .5)), q = y * W_ + i, v = clamp(tn) * 255 | 0; y < e; y++, q += W_) { Z[q] = t0; out_[q] = LUT[(map_[P] & 15) << 12 | v << 4 | (y & 3) << 2 | i & 3]; } };
  const sill = (i, t0, t1, tn) => { for (let y = Math.max(0, Math.ceil(cy_ + eye_ * FOC / t1 - .5)), e = Math.min(H_, Math.ceil(cy_ + eye_ * FOC / t0 - .5)), q = y * W_ + i, v = clamp(tn) * 255 | 0; y < e; y++, q += W_) { Z[q] = eye_ * FOC / (y + .5 - cy_); out_[q] = LUT[(map_[U] & 15) << 12 | v << 4 | (y & 3) << 2 | i & 3]; } };
  /* the room itself: a box with its own picture on the far side */
  function inside(i, tj, o, dP, dQ, P0, Q0, lvl) {
    const b = BEHIND[o.id], flip = o.w === 1 || o.w === 2, lo = o.a - (flip ? b.r : b.l), hi = o.b + (flip ? b.l : b.r), tb = (b.d + JAMB - Q0) / dQ, ts = dP > 1e-6 ? (hi - P0) / dP : dP < -1e-6 ? (lo - P0) / dP : 1e9, t = Math.min(tb, ts), p = P0 + dP * t, q = Q0 + dQ * t, top = b.out ? HT + 1 : HT, bk = T.back[o.id], sd = T.side[o.id];
    if (tb <= ts || b.out) column(i, t, 0, top, bk, (flip ? hi - p : p - lo) * bk.res, t / FOC * bk.res, lvl * 1.05, 0, b.out ? lvl : 1, null, 0); else column(i, t, 0, top, sd, (q % 2) * sd.res, t / FOC * sd.res * 1.5, lvl * .85, 0, 1, null, 0);
    const m = T.under[o.id], k0 = lvl * .95; for (let y = Math.max(0, Math.ceil(cy_ + eye_ * FOC / t - .5)), e = Math.min(H_, Math.ceil(cy_ + eye_ * FOC / tj - .5)), n = y * W_ + i; y < e; y++, n += W_) { const tt = eye_ * FOC / (y + .5 - cy_), l = Math.min(m.lv.length - 1, Math.max(0, Math.round(Math.log2(tt * tt / FOC / eye_ * m.res * .5)))), a = m.lv[l], pp = P0 + dP * tt + 20, qq = Q0 + dQ * tt + 20, c = ((pp - Math.floor(pp)) * a.w | 0) * a.h + ((qq - Math.floor(qq)) * a.h | 0); Z[n] = tt; out_[n] = LUT[(map_[a.r[c]] & 15) << 12 | Math.min(255, a.t[c] * k0 * fog(tt)) << 4 | (y & 3) << 2 | i & 3]; }
    const c = clamp(.5 * lvl) * 255 | 0; for (let y = Math.max(0, Math.ceil(cy_ - (DH - eye_) * FOC / tj - .5)), e = Math.min(H_, Math.ceil(cy_ - (top - eye_) * FOC / t - .5)), n = y * W_ + i; y < e; y++, n += W_) { Z[n] = t; out_[n] = LUT[(map_[P] & 15) << 12 | c << 4 | (y & 3) << 2 | i & 3]; }
  }
  /* floor and ceiling, up to the walls */
  function ground(cam, sn, cs, cx, wt) {
    for (let y = 0; y < H_; y++) {
      const v = y + .5 - cy_, up = v < 0, t = up ? (HT - eye_) * FOC / -v : eye_ * FOC / v; if (t > 30) continue; const m = up ? T.ceil : T.floor, l = Math.min(m.lv.length - 1, Math.max(0, Math.round(Math.log2(Math.max(t / FOC * m.res * 1.2, t * t / FOC / (up ? HT - eye_ : eye_) * m.res * .5))))), a = m.lv[l], sc = m.res / (1 << l), go = OFF[up ? 5 : 4], f = fog(t);
      let x = cam.x + 1 + t * (cs * (.5 - cx) / FOC + sn), z = cam.z + t * (cs - sn * (.5 - cx) / FOC); const ix = t * cs / FOC, iz = -t * sn / FOC, row = (y & 3) << 2; let q = y * W_;
      for (let i = 0; i < W_; i++, q++, x += ix, z += iz) {
        if (t > T1[i] || t >= Z[q]) continue; Z[q] = t; let u = x * sc | 0, w = z * sc | 0; if (u < 0) u = 0; else if (u >= a.w) u = a.w - 1; if (w < 0) w = 0; else if (w >= a.h) w = a.h - 1; const c = u * a.h + w; let tn = a.t[c], r = map_[a.r[c]];
        let gx = x * GR, gz = z * GR; if (gx < 0) gx = 0; else if (gx > GX - 1.01) gx = GX - 1.01; if (gz < 0) gz = 0; else if (gz > GZ - 1.01) gz = GZ - 1.01; const x0 = gx | 0, z0 = gz | 0, e = gx - x0, k = gz - z0, g = go + x0 * GZ + z0, l0 = G[g] + (G[g + 1] - G[g]) * k, l1 = G[g + GZ] + (G[g + GZ + 1] - G[g + GZ]) * k; let lg = f * (l0 + (l1 - l0) * e);
        if (wt && !up) { const wv = wt.a[Math.min(wt.w - 1, Math.max(0, x * WR | 0)) * wt.h + Math.min(wt.h - 1, Math.max(0, z * WR | 0))]; if (wv) { if (BAY[((y + 1) & 3) << 2 | ((i + 3) & 3)] < SOAK[wv]) { r = Q; tn = (76 + tn * .42) * EDGE[wv]; lg = (.5 + lg * .3) * dk_; } else tn *= DIM[wv]; } }
        tn *= lg; out_[q] = LUT[r << 12 | (tn > 255 ? 255 : tn | 0) << 4 | row | i & 3];
      }
    }
  }
  /* coats, lamps: an oval at each height */
  function stack(i, o, cam, dx, dz, end, lampOn) {
    const ox = cam.x - o.x, oz = cam.z - o.z, X = dx / o.rx, Y = dz / o.rz, OX = ox / o.rx, OZ = oz / o.rz, A = X * X + Y * Y; let b = X * OX + Y * OZ, C = OX * OX + OZ * OZ; if (b >= 0 || b * b - A * (C - (o.dz ? 3 : 1)) <= 0) return;
    const g = o.x > .5 ? G[OFF[1] + clamp(o.z * GR | 0, 0, GZ - 1) * GH + 26] : dk_;
    for (let n = 0; n < o.n; n++) {
      const v = (n + .5) / o.n, r = o.full(v); let sh = 0; if (o.dz) { sh = o.dz(v); const q = OZ - sh / o.rz; b = X * OX + Y * q; C = OX * OX + q * q; } const disc = b * b - A * (C - r * r); if (disc <= 0) continue; const t = (-b - Math.sqrt(disc)) / A; if (t < .06 || t > end + .02) continue; const ang = Math.atan2((oz + dz * t - sh) / o.rz, -(ox + dx * t) / o.rx), tn = o.tone(ang, v), lit = RR & LIT;
      plain(i, t, o.h0 + (o.h1 - o.h0) * n / o.n, o.h0 + (o.h1 - o.h0) * (n + 1) / o.n, lit ? tn * lampOn : tn * g * fog(t) * (1.05 - .3 * Math.abs(ang)), RR);
    }
  }
  /* people: flat, turned to face her, cut by the walls and the doors, and darker further off */
  const far = (cam, q) => (q.x - cam.x) * Math.sin(cam.yaw) + (q.z - cam.z) * Math.cos(cam.yaw), DOWN = [INK, KD.MUST, INK, KD.SAGE, INK, KD.SCAB];
  function figure(q, cam, sn, cs, cx, d) {
    const f = q.frame, t = far(cam, q); if (!f || t < .25) return; const mid = cx + FOC * ((q.x - cam.x) * cs - (q.z - cam.z) * sn) / t, hp = (q.h || 1.95) * FOC / t, wp = hp * f.w / f.h, x0 = mid - wp / 2, yb = cy_ + eye_ * FOC / t, yt = yb - hp, sc = f.h / hp;
    const u = clamp(Math.round(q.z * GR), 0, GZ - 1), lum = (G[OFF[0] + u * GH + 30] + G[OFF[1] + u * GH + 30]) * .74 * fog(t) + .16 * dk_, k1 = clamp(lum);
    for (let x = Math.max(0, Math.ceil(x0 - .5)); x < Math.min(W_, x0 + wp - .5); x++) { let c0 = (x + .5 - x0) * sc | 0; if (q.flip) c0 = f.w - 1 - c0; for (let y = Math.max(0, Math.ceil(yt - .5)); y < Math.min(H_, yb - .5); y++) { const n = y * W_ + x; if (t - .06 > Z[n]) continue; let c = f.d[((y + .5 - yt) * sc | 0) * f.w + c0]; if (c === 255 || c === undefined) continue; const b = BAY[((y + 2) & 3) << 2 | (x + 1) & 3]; if (b > k1) c = b > k1 * 2 ? INK : DOWN[c]; if (d > 2 && c === 1 && b > .5) c = KD.MUST; out_[n] = c; Z[n] = t; } }
  }

  /* ---------------------------------------------------------------- where she can be, and what's in front of her */
  const turn = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; }, seen = { cam: { x: 0, z: 0 }, people: [] };
  /* the middle of a door or a thing. Somebody at a door stands there */
  const at = id => { const o = DOORS[id] || THINGS[id]; return o ? { x: o.x, z: o.z } : body(id); };
  const body = id => typeof id === 'object' ? id : seen.people.find(s => s.id === id) || null;
  /* who is about: [{ id, x, z, door, h }]. After this rect, stand, path and at know them by id */
  const place = list => { seen.people = (list || []).map(q => { const p = q.x === undefined && q.door ? at(q.door) : q; return { id: q.id || q.who, x: p.x, z: p.z, h: q.h, door: q.door || null }; }); };
  /* the point of a door or a thing nearest to her */
  const nearest = (o, cam) => { const p = clamp(o.w < 2 ? cam.z : cam.x, o.a, o.b); return o.w === 0 ? [-1, p] : o.w === 1 ? [1, p] : o.w === 2 ? [p, 0] : [p, LEN]; };
  const aim = (cam, x, z) => turn(Math.atan2(x - cam.x, z - cam.z) - cam.yaw);
  /* square on to a door she looks down a little, or the bottom of it would be out of the picture */
  function tilt(cam) { let v = 0; for (const id of NAMES) { const o = DOORS[id], d = Math.hypot(o.x - cam.x, o.z - cam.z); v = Math.max(v, smooth(2.7, 1.9, d) * smooth(.9, .3, Math.abs(aim(cam, o.x, o.z)))); } return 46 * v; }
  const hit = (x, z) => { for (const id of NAMES) { const o = DOORS[id], p = o.w < 2 ? z : x; if (p > o.a + .08 && p < o.b - .08 && (o.w === 0 ? x < -1 + NEAR : o.w === 1 ? x > 1 - NEAR : o.w === 2 ? z < NEAR : z > LEN - NEAR)) return id; } return null; };
  /* the coats stick out */
  const right = z => 1 - NEAR - .22 * smooth(1.9, 1.5, z);
  /* solids: [{ x, z, r }]. Where she ends up; into: the open doorway she has walked up against, if there is one */
  function move(cam, dx, dz, doors = {}, solids = []) {
    let { x, z } = cam, into = null; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .08));
    for (let k = 0; k < n; k++) {
      let X = x + dx / n, Y = z + dz / n; for (const s of solids) { const r = (s.r || .3) + NEAR * .7, e = Math.hypot(X - s.x, Y - s.z); if (e < r && e < Math.hypot(x - s.x, z - s.z)) { X = s.x + (X - s.x) * r / (e || 1); Y = s.z + (Y - s.z) * r / (e || 1); } }
      const w = hit(X, Y); if (w && (doors[w] || {}).open > .6) into = w; Y = clamp(Y, NEAR, LEN - NEAR); X = clamp(X, -1 + NEAR, right(Y));
      /* wedged between somebody and the wall: stay */ if (solids.some(s => { const e = Math.hypot(X - s.x, Y - s.z); return e < (s.r || .3) + NEAR * .7 - .01 && e < Math.hypot(x - s.x, z - s.z) - 1e-9; })) break; x = X; z = Y;
    } const o = { x, z }; if (into) o.into = into; return o;
  }
  function facing(cam, doors = {}, extras = [], people = []) {
    let best = null, low = 1e9; const consider = (kind, id, d, a, wide, reach, bias) => { a = Math.max(0, Math.abs(a) - wide); if (d > reach || a > .3) return; const v = a * 2.4 + d * .35 + bias; if (v < low) { low = v; best = { kind, id }; } };
    for (const id of NAMES) { const o = DOORS[id], [nx, nz] = nearest(o, cam), l = aim(cam, ...plan(o.wall, o.a, 0)), r = aim(cam, ...plan(o.wall, o.b, 0)), mid = aim(cam, o.x, o.z); if (Math.abs(mid) < 1.2) consider('door', id, Math.hypot(nx - cam.x, nz - cam.z), mid, Math.min(.5, Math.abs(turn(l - r)) / 2), 1.95, 0); }
    for (const e of extras || []) { const o = THINGS[typeof e === 'string' ? e : e.id]; if (o) { const [nx, nz] = nearest(o, cam); consider('thing', o.id, Math.hypot(nx - cam.x, nz - cam.z), aim(cam, o.x, o.z), .12, 1.8, .05); } }
    for (const q of people || []) { const id = q.who || q.id, s = q.x !== undefined ? q : body(id) || (q.door ? at(q.door) : null); if (s) consider('person', id, Math.hypot(s.x - cam.x, s.z - cam.z), aim(cam, s.x, s.z), .16, 2.2, -.3); } return best;
  }
  /* a step back from it and a little before it, so the open side shows. From somebody: a pace short of him, on the side she's on */
  const stand = (id, cam = seen.cam) => {
    const o = DOORS[id] || THINGS[id]; if (!o) { const q = body(id); if (!q) return null; if (q.door && DOORS[q.door]) return stand(q.door); const s = cam.z > q.z ? 1 : -1, x = clamp(q.x * .3, -.4, .4), z = clamp(q.z + s * .95, .4, LEN - .4); return { x, z, yaw: Math.atan2(q.x - x, q.z - z) }; }
    const m = (o.a + o.b) / 2; let x = 0, z = o.w === 2 ? 1.8 : LEN - 1.75; if (o.w < 2) { x = o.w ? -.66 : .66; z = clamp(m - (DOORS[id] ? .42 : .15), .5, LEN - .5); if (!DOORS[id] && o.w === 0) x = .1; x = Math.min(x, right(z)); } return { x, z, yaw: Math.atan2(o.x - x, o.z - z) };
  };
  /* a place to put somebody inside a room so he can be seen from the hall through its open door */
  const within = id => { const o = DOORS[id], [x, z] = plan(o.wall, o.w > 1 ? .35 : o.b + .3, 1.2); return { x, z }; };
  const outOf = id => { const o = DOORS[id]; return o.w < 2 ? { x: o.w ? .5 : -.5, z: o.z, yaw: o.w ? -Math.PI / 2 : Math.PI / 2 } : o.w === 2 ? { x: 0, z: .62, yaw: 0 } : { x: 0, z: LEN - .62, yaw: Math.PI }; };
  /* id: a door, a thing, somebody given to place(), or { x, z, h } */
  function rect(id, cam, W) {
    const cx = W / 2, cy = HZ - Math.round(cam.tilt === undefined ? tilt(cam) : cam.tilt), eye = EYE + (cam.bob || 0), sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw), rel = (x, z) => [(x - cam.x) * cs - (z - cam.z) * sn, (x - cam.x) * sn + (z - cam.z) * cs]; let p, h0, h1; const o = typeof id === 'string' ? DOORS[id] || THINGS[id] : null;
    if (o) { p = [rel(...plan(o.wall, o.a, 0)), rel(...plan(o.wall, o.b, 0))]; h0 = o.h0 || 0; h1 = o.h1 || DH; } else { const q = body(id); if (!q) return null; const c = rel(q.x, q.z), w = .27; p = [[c[0] - w, c[1]], [c[0] + w, c[1]]]; h0 = 0; h1 = q.h || 1.8; }
    if (p[0][1] < .15 && p[1][1] < .15) return null; if (p[0][1] < .15 || p[1][1] < .15) { const [f, b] = p[0][1] < .15 ? [p[1], p[0]] : p, k = (f[1] - .15) / (f[1] - b[1]); p = [f, [f[0] + (b[0] - f[0]) * k, .15]]; }
    const xs = p.map(q => cx + FOC * q[0] / q[1]), ys = p.flatMap(q => [cy - (h1 - eye) * FOC / q[1], cy - (h0 - eye) * FOC / q[1]]), x0 = Math.round(clamp(Math.min(...xs), 0, W)), x1 = Math.round(clamp(Math.max(...xs), 0, W)), y0 = Math.round(clamp(Math.min(...ys), 0, RH)), y1 = Math.round(clamp(Math.max(...ys), 0, RH)); return x1 - x0 < 2 || y1 - y0 < 2 ? null : [x0, y0, x1 - x0, y1 - y0];
  }
  /* turn to it, walk to it, turn to face it. Each yaw is the short way round from the one before. Goes round anybody in the way, if there's room */
  function path(cam, id, solids = []) {
    const end = stand(id, cam); if (!end) return []; const out = []; let c = { x: cam.x, z: cam.z, yaw: cam.yaw }; const add = (x, z, yaw) => { c = { x, z, yaw: c.yaw + turn(yaw - c.yaw) }; out.push(c); }, go = (x, z) => { if (Math.hypot(x - c.x, z - c.z) < .35) return add(x, z, c.yaw); const y = Math.atan2(x - c.x, z - c.z); if (Math.abs(turn(y - c.yaw)) > .2) add(c.x, c.z, y); add(x, z, y); };
    for (const s of solids.slice().sort((a, b) => Math.abs(a.z - cam.z) - Math.abs(b.z - cam.z))) { const r = (s.r || .3) + NEAR * .7 + .03; if (r > .75 || (s.z - c.z) * (s.z - end.z) > 0) continue; const x = c.x + (end.x - c.x) * (s.z - c.z) / (end.z - c.z || 1); if (Math.abs(x - s.x) < r) { const sx = s.x > 0 ? Math.max(-1 + NEAR, s.x - r) : Math.min(1 - NEAR, s.x + r), dir = Math.sign(end.z - c.z); go(sx, s.z - dir * r); go(sx, s.z + dir * r); } }
    go(end.x, end.z); add(end.x, end.z, end.yaw); return out;
  }

  /* get a stage ready before it's wanted; with an id as well, what's behind that door */
  const warm = (d, id) => { look(d); base(d); if (id) behind(id); };

  KD.rooms.hallway = { name: 'HALLWAY', spots: {} };
  KD.hall = { DOORS, THINGS, LEN, EYE, FOC, HZ, START: { x: 0, z: .62, yaw: 0 }, render, move, facing, place, stand, out: outOf, at, within, rect, path, tilt, warm };
})();
