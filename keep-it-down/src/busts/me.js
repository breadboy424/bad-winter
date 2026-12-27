/* KEEP IT DOWN :: busts/me.js
   Her, twenty-nine: long face, long hair parted in the middle, a big pale jumper with the neck pulled up. What goes is the light on her. */
(function () {
  const KD = globalThis.KD, { lerp, smooth, hash } = KD;
  KD.bust.add('me', {
    stage: [{ x: 104, y: 72, tilt: 2, slump: 0, gaunt: 0, bag: .3, gain: 1 }, { x: 104, y: 74, tilt: 4, slump: 6, gaunt: .35, bag: .7, gain: .97 }, { x: 105, y: 82, tilt: 6, slump: 13, gaunt: .8, bag: .9, gain: .95 }, { x: 103, y: 91, tilt: 8, slump: 21, gaunt: 1.15, bag: 1, gain: 1 }],
    expr: { neutral: { cl: 1, cr: 1.2, lip: .9 }, down: { bL: [-3, -1, 1, 3], bR: [-3, -1, 1, 3], oL: .36, oR: .34, gx: -2, gy: 2.4, cl: 1.4, cr: 1.4, lip: .8, w: -3, tilt: -3, dy: 3 }, wide: { bL: [-6, -5, -3, 0], bR: [-6, -5, -3, 0], oL: .92, oR: .9, lo: 1.1, pup: .8, gx: 3.5, cl: 1.4, cr: 1.6, lip: .7, w: -3 } },
    left: g => [[-60, -4], [-54, -18], [-44, -27], [-32, -31], [-16, -32], [-9, -32], [-1, -29], [5, -29], [13, -31 + g], [20, -30 + 1.5 * g], [30, -27.5 + 3 * g], [38, -25 + 3 * g], [46, -20.5 + 1.5 * g], [53, -14.5], [58, -8.5], [61, -2]],
    right: g => [[-60, 4], [-54, 20], [-44, 32], [-30, 38], [-14, 40], [0, 40], [14, 38.5], [26, 36.5 - 2 * g], [36, 32.5 - 2 * g], [45, 25 - 2 * g], [53, 14], [58, 6], [61, 0]],
    depth: [[-60, 14], [-52, 26], [-40, 34], [-22, 38], [-6, 37], [10, 37], [30, 36], [46, 35], [54, 32], [61, 20]],
    lumps: g => [[-19, -11, 10, 4, 2.2, .1], [13, -11, 12, 4, 2.6, -.1], [-18, 0, 10, 7, -6 - 2.6 * g, 0], [13, 0, 12, 8, -7 - 3 * g, 0], [-10, -3, 4, 6, -3, 0], [2, -3, 4, 6, -3.4, 0], [-18, .5, 7.5, 6, 5, 0], [13, .5, 9, 6.5, 5.6, 0], [-23, 14, 7, 5, 2.4 + 2.4 * g, .25], [21, 15, 10, 6, 3 + 3 * g, -.35], [-20, 30, 7, 11, -1.8 - 5 * g, 0], [19, 32, 9, 12, -2.4 - 7 * g, .3], [-4, 36, 13, 12, 4, 0], [-5, 35, 8, 2.6, 1.5, 0], [-5, 42, 7, 3, 2.4, 0], [-5, 47, 8, 2.2, -2, 0], [-4, 55, 8, 6, 3.6, 0], [-28, -24, 6, 12, -2 - 2 * g, 0], [31, -20, 8, 14, -3 - 3 * g, 0], [-6, 31, 1.8, 3.4, -1.1, 0]],
    nose: { tip: 21, h: 12, w: 6.2, root: 4, lean: -3.5 },
    eyes: [{ cx: -18, w: 15, r: 3.3, H: 6, L: 2.1, hood: 1.4 }, { cx: 13, w: 18, r: 3.7, H: 6.6, L: 2.4, hood: 1.4 }],
    brows: [[[-9, -11], [-16, -13], [-24, -13.5], [-30, -10]], [[1, -11], [9, -13], [17, -13.5], [25, -9]]], hairs: { w: 2.5, wild: .06 }, lids: d => [[1, 1], [.92, .88], [.9, .84], [1.06, .9]][d], red: [0, 0, 1, 2],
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
      for (let k = 0; k < n; k++) { const f = k / (n - 1), h = hash(k, d, 2), x = lerp(33 - d * 2.5, 46 + v, f), end = 118 + h * 24; K.lock([[part + 1, -50 - f * (9 + v)], [lerp(13, 26, f), lerp(-46, -60 - v, f)], [x - 3, lerp(-25, -36, f)], [x, 4], [x + 1 - d * f * 2, 50], [x - 3 - 5 * (1 - f) + (h - .5) * 5, end]], [8, 7.4, 6, 5][d], { seed: k + 40 + d * 7, n: [3, 3, 2, 2][d], sheen: [.16, .34], lit: [.3, .3, .3, .4][d], tip: .3, dim: 1 }); }
      for (let k = 0; k < n - 3; k++) { const f = k / (n - 4), h = hash(k, d, 4), x = lerp(-29 + d * 2, -40 - v, f), end = 112 + h * 26; K.lock([[part - 1, -50 - f * (9 + v)], [lerp(-16, -22, f), lerp(-45, -58 - v, f)], [x + 2, lerp(-26, -36, f)], [x, 4], [x + 1 + d * f, 50], [x + 3 + (h - .5) * 5, end]], [7, 6.6, 5.4, 4.4][d], { seed: k + 60 + d * 7, n: [3, 3, 2, 2][d], sheen: [.18, .42], lit: [.75, .7, .6, .6][d], tip: .3 }); }
      for (const [x, y, t] of K.sample([[part, -61 - v], [part - 1, -54], [part, -47]].map(p => K.Q(p[0], p[1])), .8)) K.dot(x, y, hash(Math.round(t * 20), 77) < .7 ? K.c.MUST : K.c.BONE);
      /* fine hair at the edge of her face */
      for (let k = 0; k < 22; k++) { const f = k / 21, x = lerp(-26, 32, f), h = hash(k, 61), y = -46 + ((x - part) / 34) ** 2 * 15; for (const p of K.sample([[x, y - 1], [x + (x - part) * .05, y + 2 + h * 2], [x + (x - part) * .12, y + 4 + h * 4]].map(p => K.Q(p[0], p[1])), .8)) if (h > .25) K.dot(p[0], p[1], x > 14 ? K.c.SAGE : K.c.MUST); }
      /* what has come loose */
      const loose = [[[part + 2, -49], [20, -38], [31, -12], [33, 20]], [[part - 2, -49], [-20, -36], [-28, -6], [-27, 30]], [[part + 3, -48], [14, -36], [25, -10], [27, 26]], [[part + 4, -48], [10, -30], [17, -6], [15, 22]]].slice(0, d + 1); loose.forEach((q, i) => K.lock(q, d > 1 ? 2.6 : 2, { seed: i + 90, n: 1, sheen: [.3, .6], lit: .3, tip: .8 }));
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
