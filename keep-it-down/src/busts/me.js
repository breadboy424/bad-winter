/* KEEP IT DOWN :: busts/me.js
   Her, twenty-nine: long face, long hair parted in the middle, a big pale jumper with the neck pulled up. She had her head opened. It doesn't close: the bruise goes down her face, then the skin follows it, and she stops eating. */
(function () {
  const KD = globalThis.KD, { lerp, smooth, hash, clamp } = KD;
  KD.bust.add('me', {
    stage: [{ x: 104, y: 72, tilt: 2, slump: 0, gaunt: 0, bag: .3, gain: 1 }, { x: 104, y: 75, tilt: 5, slump: 8, gaunt: .7, bag: .9, gain: .97 }, { x: 106, y: 83, tilt: 9, slump: 18, gaunt: 1.35, bag: 1, gain: .97 }, { x: 104, y: 92, tilt: 14, slump: 30, gaunt: 1.9, bag: 1, gain: 1.02 }],
    expr: { neutral: { cl: 1, cr: 1.2, lip: .9 }, down: { bL: [-3, -1, 1, 3], bR: [-3, -1, 1, 3], oL: .36, oR: .34, gx: -2, gy: 2.4, cl: 1.4, cr: 1.4, lip: .8, w: -3, tilt: -3, dy: 3 }, wide: { bL: [-6, -5, -3, 0], bR: [-6, -5, -3, 0], oL: .92, oR: .9, lo: 1.1, pup: .8, gx: 3.5, cl: 1.4, cr: 1.6, lip: .7, w: -3 } },
    left: g => [[-60, -4], [-54, -18], [-44, -27], [-32, -31], [-16, -32], [-9, -32], [-1, -29], [5, -29], [13, -31 + g], [20, -30 + 1.5 * g], [30, -27.5 + 3 * g], [38, -25 + 3 * g], [46, -20.5 + 1.5 * g], [53, -14.5], [58, -8.5], [61, -2]],
    right: g => [[-60, 4], [-54, 20], [-44, 32], [-30, 38], [-14, 40], [0, 40], [14, 38.5], [26, 36.5 - 2 * g], [36, 32.5 - 2 * g], [45, 25 - 2 * g], [53, 14], [58, 6], [61, 0]],
    depth: [[-60, 14], [-52, 26], [-40, 34], [-22, 38], [-6, 37], [10, 37], [30, 36], [46, 35], [54, 32], [61, 20]],
    lumps: g => [[-19, -11, 10, 4, 2.2, .1], [13, -11, 12, 4, 2.6, -.1], [-18, 0, 10, 7, -6 - 2.6 * g, 0], [13, 0, 12, 8, -7 - 3 * g, 0], [-10, -3, 4, 6, -3, 0], [2, -3, 4, 6, -3.4, 0], [-18, .5, 7.5, 6, 5, 0], [13, .5, 9, 6.5, 5.6, 0], [-23, 14, 7, 5, 2.4 + 2.4 * g, .25], [21, 15, 10, 6, 3 + 3 * g, -.35], [-20, 30, 7, 11, -1.8 - 5 * g, 0], [19, 32, 9, 12, -2.4 - 7 * g, .3], [-4, 36, 13, 12, 4, 0], [-5, 35, 8, 2.6, 1.5, 0], [-5, 42, 7, 3, 2.4, 0], [-5, 47, 8, 2.2, -2, 0], [-4, 55, 8, 6, 3.6, 0], [-28, -24, 6, 12, -2 - 2 * g, 0], [31, -20, 8, 14, -3 - 3 * g, 0], [-6, 31, 1.8, 3.4, -1.1, 0]],
    nose: { tip: 21, h: 12, w: 6.2, root: 4, lean: -3.5 },
    eyes: [{ cx: -18, w: 15, r: 3.3, H: 6, L: 2.1, hood: 1.4 }, { cx: 13, w: 18, r: 3.7, H: 6.6, L: 2.4, hood: 1.4 }],
    brows: [[[-9, -11], [-16, -13], [-24, -13.5], [-30, -10]], [[1, -11], [9, -13], [17, -13.5], [25, -9]]], hairs: { w: 2.5, wild: .06 }, lids: (d, e) => [[1, 1], [.42, .92], [.5, 1.14], [1, 1.2]][d], red: [0, 1, 2, 2], eyeAt: (d, n) => ({ none: d === 3, sag: [0, .4, 1.4, 2][d], cy: 1 + (d === 2 && n ? 1 : 0) }), mute: d => d === 3,
    /* the blood under the skin, coming down from where she was hit */
    soak: (x, y, d) => { if (!d) return 0; const n = KD.vnoise(x * .13, y * .13, 40), r = [0, 1, 1.35, 1.6][d]; return Math.hypot((x + 19) / (13 * r), (y + 10) / (21 * r)) + n * .5 < 1.08 || (d > 1 && Math.hypot((x - 14) / 13, (y - 9) / 8) + n * .4 < 1.1); },
    ruin: (L, d, e, A, RU) => {
      const C = KD.C, s = L.s, cut = [[-22, -44], [-14, -36], [-15, -27], [-10, -19], [-14, -11]];
      if (d === 1) {                                         // held shut with thread. It isn't holding
        const h = RU.field(); RU.tear(h, cut.slice(0, 4), t => 2.6 * Math.sin(Math.PI * t) + .5, { rag: .6, seed: 5 }); const o = RU.lay(s, RU.flesh(L.pl, {}), h), P = RU.pen(o); RU.stitch(P, cut.slice(0, 4), 5, 5); RU.run(P, -10, -18, 13); RU.run(P, -16, -25, 9, { c: 4 });
        for (const [x, l] of [[-9, 4], [-3, 3], [2, 4]]) P.line(x, 38, x, 38 + l, C(4)); P.px(-9, 41, C(5)); return o;
      }
      const G = { gx: e.gx * .8, gy: e.gy }, h = RU.field(), wide = e.gx > 2 ? 1 : 0;
      if (d === 2) {                                         // the thread has pulled through; bone at the bottom of it. The cheek has worn to a hole
        RU.tear(h, cut, t => 8 * Math.sin(Math.PI * clamp(t * .9 + .08)), { rag: 2, seed: 5 }); RU.oval(h, 17, 34, 13, 11.5, { rot: -.3, rag: 2.6, seed: 8 }); RU.oval(h, -14, 33, 5, 3.6, { rag: 1.4, seed: 14 });
        const f = RU.flesh(L.pl, { bone: (x, y) => 6 - Math.hypot((x + 13) * 1.1, (y + 28) * .55), teeth: { x0: -22, x1: 32, y: 31, h: 6.6, open: A.open * 2, seed: 9, bad: .3 }, fat: .2 }), o = RU.lay(s, f, h, { shade: .5 }), P = RU.pen(o);
        for (const [x, y] of [[-24, -38], [-7, -33], [-24, -25], [-4, -22]]) { P.line(x, y, x + 3, y - 2, C(0)); P.line(x + 3, y - 2, x + 5, y + 2, C(0)); } RU.run(P, -13, -6, 9); RU.run(P, -21, 11, 17); RU.run(P, 8, 12, 9, { c: 4 }); RU.run(P, 14, 46, 14); RU.run(P, 21, 44, 7, { c: 4 });
        for (const [x, l] of [[-12, 5], [-7, 7], [-2, 4], [3, 6]]) { P.line(x, 38, x, 38 + l, C(4)); P.px(x, 40, C(5)); } return o;
      }
      /* no lid on one side, no lips, no cheek; her forehead has come down off the bone */
      RU.tear(h, [[-31, -44], [-22, -36], [-14, -26], [-15, -14], [-20, -4], [-20, 4]], t => 8 + 5 * Math.sin(Math.PI * t), { rag: 3, seed: 5 }); RU.oval(h, 0, -36, 14, 7, { rot: .3, rag: 3, seed: 6 }); RU.oval(h, 14, 1, 11, 8.5, { rag: 1.6, seed: 7 }); RU.oval(h, -5, 41, 17, 11, { rag: 1.6, seed: 9 }); RU.oval(h, 18, 34, 12, 14, { rot: .5, rag: 3, seed: 8 }); RU.oval(h, -4, 18, 5.4, 7, { rag: 1.2, seed: 12 });
      const f = RU.flesh(L.pl, { fat: .15, my: 39, eyes: [{ x: -19, y: 1, R: 8.6, ir: 3.4, red: 1, seed: 4, ...G }, { x: 14, y: 1, R: 9.4, ir: 3.6, pup: wide ? .9 : 1.2, red: .55, seed: 7, ...G }], teeth: { x0: -22, x1: 32, y: 35, h: 7, open: A.open * 3 + 1, seed: 6, bad: .3, miss: .06 },
        bone: (x, y) => Math.max(11 - Math.hypot((x + 15) * .8, (y + 28) * .72), 4 - Math.hypot((x - 26) * .5, (y - 13) * 1.1)), under: Q => { Q.poly([[-8, 11], [-4, 7], [0, 12], [2, 21], [-3, 19], [-5, 24], [-10, 20]], C(0)); Q.line(-4, 9, -4, 20, KD.T(.7, KD.R.S)); Q.curve([[-31, -30], [-18, -33], [-10, -24], [-6, -26], [2, -20]], C(0), 1); Q.curve([[-18, -33], [-16, -40], [-9, -46]], C(0), 1); } });
      RU.strands(f, [[11, 24, 27, 46, 1.6, 1]]); const o = RU.lay(s, f, h), P = RU.pen(o); RU.run(P, -20, 11, 17); RU.run(P, -14, 10, 8, { c: 4 }); RU.run(P, 16, 12, 12); RU.run(P, 24, 45, 19); RU.run(P, -10, 52, 9); RU.run(P, -1, 53, 26); RU.run(P, 9, 50, 17, { c: 4 }); return o;
    },
    lips: d => ({ x0: -15, x1: 7, y: 39, up: 3.4, low: 4.4, split: [0, 0, 1, 1][d], pull: [0, .4, 1, 1.6][d] }),
    /* the lamp is still on. Less of it gets to her each time */
    shade: (x, y, t, d) => d < 1 ? t : t - [0, .16, .34, .52][d] * smooth([0, 6, -6, -14][d], [0, 34, 20, 8][d], x + (y - 4) * .22) * (Math.hypot((x - 13) / 11, y / 5) < 1 ? .35 : 1),
    folds: (L, d, e, c) => {
      L.line(-21, 9, -15, 10, KD.C(c.MUST)); L.line(6, 10, 11, 12, KD.C(c.MUST)); L.line(12, 12, 17, 11, KD.C(c.MUST));
      if (d) { L.curve([[-25, 8], [-19, 12], [-12, 9]], KD.C(d > 1 ? c.BLACK : c.MUST)); L.curve([[5, 10], [12, 13], [21, 10]], KD.C(c.BLACK)); L.curve([[5, 23], [9, 29], [10, 35]], KD.C(d > 1 ? c.BLACK : c.SAGE)); }
      if (d > 1) { L.curve([[-17, 23], [-20, 29], [-20, 35]], KD.C(c.MUST)); L.curve([[21, 18], [17, 30], [18, 42]], KD.C(c.BLACK)); }
    },
    jaw: [[-10, 48], [30, 34]],
    behind: K => { const v = [3, 2, 0, -1][K.d]; K.poly([[-32, 130], [-40 - v, 60], [-40 - v, 0], [-37 - v, -26], [-28 - v, -48], [-12, -61 - v], [2, -63 - v], [16, -60 - v], [32 + v, -50], [43 + v, -30], [47 + v, 0], [48 + v, 60], [44, 140], [-32, 130]].map(p => K.G(p[0], p[1], .9)), K.out, 3); },
    body: K => {
      const { nx, ny, d, st } = K, k = st.slump * .5, w = (x, y) => K.clamp(1.04 - .44 * smooth(nx - 8, nx + 52, x + (y - ny) * .2) - .34 * smooth(.5, .62, K.patch(x, y, 33)) - .1 * smooth(ny + 20, ny + 50, y)); K.neck({ l: 17, r: 24, cords: d > 1 });
      K.poly([[nx - 24, ny - 6], [nx - 40, ny + 1 + k * .3], [nx - 60, ny + 9 + k * .6], [nx - 77, ny + 21 + k], [nx - 88, ny + 40 + k], [nx - 94, 206], [nx + 100, 206], [nx + 94, ny + 40 + k], [nx + 82, ny + 19 + k], [nx + 62, ny + 6 + k * .6], [nx + 42, ny - 3 + k * .3], [nx + 26, ny - 9], [nx + 12, ny + 12], [nx - 12, ny + 13]], K.ribs(w, K.R.P, { gap: 5, bend: .5 }), 2);
      /* raglan seams, then what the cloth does under the arms and across the front */
      K.edge([[nx - 28, ny + 8], [nx - 44, ny + 24], [nx - 58, ny + 52]]); K.edge([[nx + 30, ny + 4], [nx + 48, ny + 22], [nx + 62, ny + 52]]); K.s.curve([[nx - 27, ny + 9], [nx - 43, ny + 26], [nx - 56, ny + 53]], K.C(K.c.BONE), 1);
      K.fold([[nx - 66, ny + 24 + k], [nx - 62, ny + 40 + k], [nx - 64, 202]], 5, K.c.BONE); K.fold([[nx - 80, ny + 36 + k], [nx - 79, ny + 50 + k], [nx - 82, 202]], 3); K.fold([[nx - 20, ny + 24], [nx - 24, ny + 36], [nx - 20, 202]], 3, K.c.BONE); K.fold([[nx + 14, ny + 22], [nx + 22, ny + 36], [nx + 20, 202]], 4, K.c.MUST); K.fold([[nx + 70, ny + 20 + k], [nx + 68, ny + 40 + k], [nx + 74, 202]], 5, K.c.MUST);
      K.band([[nx - 25, ny - 9], [nx - 23, ny + 3], [nx - 13, ny + 13], [nx, ny + 16], [nx + 14, ny + 12], [nx + 24, ny + 1], [nx + 27, ny - 12]], 5.6, true, 4);
    },
    hair: K => {
      const { d } = K, v = [3, 2, 0, -1][d], n = [9, 8, 7, 6][d], part = -5;
      K.s.poly([[-34, -8], [-37 - v, -28], [-28 - v, -48], [-12, -61 - v], [2, -63 - v], [16, -60 - v], [32 + v, -50], [43 + v, -30], [46, -4], [38, 0], [36, -14], [31, -28], [20, -39], [7, -45], [part, -47], [-15, -44], [-25, -35], [-30, -19]].map(p => K.Q(p[0], p[1])), K.out);
      for (let k = 0; k < n; k++) { const f = k / (n - 1), h = hash(k, d, 2), x = lerp(33 - d * 2.5, 46 + v, f), end = 118 + h * 24; K.lock([[part + 1, -50 - f * (9 + v)], [lerp(13, 26, f), lerp(-46, -60 - v, f)], [x - 3, lerp(-25, -36, f)], [x, 4], [x + 1 - d * f * 2, 50], [x - 3 - 5 * (1 - f) + (h - .5) * 5, end]], [8, 7.4, 6, 5][d], { seed: k + 40 + d * 7, n: [3, 3, 2, 2][d], sheen: [.16, .34], lit: [.3, .3, .3, .4][d], tip: .3, dim: 1, fill: 1 }); }
      for (let k = 0; k < n - 3; k++) { const f = k / (n - 4), h = hash(k, d, 4), x = lerp(-29 + d * 2, -40 - v, f), end = 112 + h * 26 - (d > 1 && k & 1 ? 60 + h * 50 : 0); K.lock([[part - 1, -50 - f * (9 + v)], [lerp(-16, -22, f), lerp(-45, -58 - v, f)], [x + 2, lerp(-26, -36, f)], [x, 4], [x + 1 + d * f, 50], [x + 3 + (h - .5) * 5, end]], [7, 6.6, 5.4, 4.4][d], { seed: k + 60 + d * 7, n: [3, 3, 2, 2][d], sheen: [.18, .42], lit: [.75, .7, .6, .6][d], tip: .3, fill: 1 }); }
      /* what has come loose */
      const loose = [[[part + 2, -49], [20, -38], [31, -12], [33, 20]], [[part - 2, -49], [-20, -36], [-28, -6], [-27, 30]], [[part + 3, -48], [14, -36], [25, -10], [27, 26]], [[part + 4, -48], [10, -30], [17, -6], [15, 22]]].slice(0, d); loose.forEach((q, i) => K.lock(q, d > 1 ? 2.6 : 2, { seed: i + 90, n: 1, sheen: [.3, .6], lit: .3, tip: .8 }));
      K.parting([[part, -46], [part + .6, -53], [part, -60 - v]]);
      K.hairline([[-31, -14], [-29, -26], [-23, -37], [-14, -44], [part, -46.5], [7, -45], [18, -40], [28, -31], [34, -19], [37, -4]], { from: part, seed: 11, depth: 6, thin: d * .6 });
      for (let k = 0; k < [3, 5, 8, 12][d]; k++) { const m = k & 1 ? 1 : -1, h = hash(k, d, 31), x = m > 0 ? 46 + v : -40 - v, y = -46 + h * 90; for (const p of K.sample([[x - 5 * m, y - 8], [x + 3 * m, y + 6], [x + (3 + hash(k, 33) * 4) * m, y + 18]].map(p => K.G(p[0], p[1])), .8)) K.dot(p[0], p[1], m < 0 && p[2] > .3 ? K.c.MUST : K.c.BLACK); }
    },
    /* she has hold of the neck of it */
    front: K => {
      const { nx, ny, d, c } = K; if (d !== 1 && d !== 2) return; const X = nx - 7, Y = ny + 13, C = K.C;
      K.poly([[X - 42, 206], [X - 33, Y + 32], [X - 20, Y + 27], [X - 9, Y + 31], [X - 2, 206]], K.ribs((x, y) => 1 - .5 * smooth(X - 24, X - 6, x), K.R.P, { gap: 5 }), 2); K.edge([[X - 42, 206], [X - 33, Y + 32]]); K.edge([[X - 1, 206], [X - 8, Y + 31]]);
      /* back of the hand, then fingers hooked over the ribbing with the knuckles up */
      K.palm([[X - 29, Y + 33], [X - 28, Y + 21], [X - 22, Y + 12], [X - 12, Y + 8], [X + 1, Y + 8], [X + 6, Y + 13], [X + 3, Y + 22], [X - 5, Y + 30], [X - 9, Y + 34]]);
      K.finger([[X + 1, Y + 15], [X + 8, Y + 10], [X + 9, Y + 3]], 5.4, { dark: .14, bends: [.52] }); K.finger([[X - 4, Y + 13], [X + 3, Y + 5], [X + 3, Y - 3]], 6, { dark: .04, bends: [.52] }); K.finger([[X - 10, Y + 13], [X - 4, Y + 3], [X - 4, Y - 6]], 6.2, { bends: [.52] }); K.finger([[X - 17, Y + 15], [X - 12, Y + 5], [X - 11, Y - 3]], 5.8, { bends: [.52] });
      K.finger([[X - 23, Y + 25], [X - 27, Y + 15], [X - 22, Y + 6]], 6, { bends: [.6] });
      for (const [x, y] of [[-15, 15], [-8, 13], [-1, 14]]) K.s.line(X + x, Y + y, X + x - 4, Y + y + 8, C(c.MUST)); K.band([[X - 33, Y + 35], [X - 21, Y + 34], [X - 8, Y + 34]], 3.4, true, 4);
    }
  });
})();
