/* KEEP IT DOWN :: busts/greg.js
   Greg, sixty-one: bald on top and combing it over, square glasses, a moustache he can hide behind, a check shirt ironed by somebody else.
   He doesn't look, so his face grows over it: the lids swell, hang, and come down like wax until there is nothing left to see out of. */
(function () {
  const KD = globalThis.KD, { lerp, smooth, hash, clamp } = KD, sag = [0, 4, 9, 14];
  KD.bust.add('greg', {
    flip: true,                                              // he sits across the table from the others, so he is lit from the other side
    stage: [{ x: 104, y: 72, tilt: -2, slump: 0, gaunt: 0, bag: .45, gain: 1 }, { x: 103, y: 78, tilt: -5, slump: 6, gaunt: .3, bag: .5, gain: 1 }, { x: 105, y: 82, tilt: 6, slump: 14, gaunt: .5, bag: .2, gain: 1 }, { x: 102, y: 86, tilt: -9, slump: 26, gaunt: .6, bag: 0, gain: 1.03 }],
    expr: {
      away: { bL: [-3, -2, 0, 2], bR: [-3, -2, 0, 2], oL: .52, oR: .5, lo: .9, gx: 5, gy: .6, cl: 1, cr: 1.2, lip: .8 }, down: { bL: [-3, -1, 1, 3], bR: [-3, -1, 1, 3], oL: .3, oR: .28, lo: .8, gx: -1, gy: 2.6, cl: 1.8, cr: 1.8, lip: .7, w: -2, tilt: -3, dy: 4 },
      hard: { bL: [5, 3, 0, -1], bR: [5, 3, 0, -1], oL: .56, oR: .54, lo: .5, pup: .7, cl: 2.2, cr: 2.4, lip: .5, furrow: 2, dy: 1 }, look: { bL: [-5, -4, -1, 2], bR: [-5, -4, -1, 2], oL: .62, oR: .6, lo: 1, pup: .9, cl: 1.4, cr: 1.4, lip: .8, furrow: 1 }
    },
    left: (g, d) => [[-66, -4], [-62, -17], [-54, -27], [-44, -32], [-30, -34], [-14, -34], [-7, -34], [-1, -31.5], [5, -31.5], [13, -34], [22, -34], [32, -33.5 + g], [42, -32], [50, -28 - g], [56, -20], [61 + sag[d] * .3, -10], [64 + sag[d] * .3, -2]],
    right: (g, d) => [[-66, 4], [-62, 20], [-53, 34], [-42, 41], [-28, 44], [-10, 45], [10, 44], [24, 43], [36, 41.5], [46, 38 + g], [53, 30], [59 + sag[d] * .3, 16], [64 + sag[d] * .3, 0]],
    depth: [[-66, 12], [-57, 27], [-44, 35], [-26, 39], [-6, 37], [10, 37], [30, 38], [46, 37], [56, 33], [66, 20]],
    lumps: (g, d) => [[-20, -12, 10, 4, 3.4, .12], [14, -12, 13, 4, 4, -.1], [-19, 0, 10, 7, -6 - 2 * g, 0], [14, 0, 12, 8, -7.4 - 2.4 * g, 0], [-10, -3, 4, 6, -3, 0], [2, -3, 4, 6, -3.4, 0], [-19, .5, 7, 5.5, 4.6, 0], [14, .5, 8.5, 6, 5, 0], [-20, 10 + sag[d] * .3, 8, 4, 1.6 + 1.6 * g, .1], [14, 11 + sag[d] * .3, 10, 4.4, 1.8 + 1.8 * g, -.1], [-25, 16, 8, 6, 3.4, .25], [24, 17, 11, 7, 4, -.35], [-23, 31, 6, 8, -1.6 - 3.4 * g, 0], [24, 32, 8, 9, -2 - 4 * g, .3], [-25, 45, 7, 7, 3.4 + 2 * g, 0], [25, 46, 9, 7, 4 + 2.4 * g, 0], [-4, 34, 16, 9, 6, 0], [-5, 47, 8, 3, 2, 0], [-5, 51, 9, 2.2, -2, 0], [-4, 57, 10, 6, 4, 0], [-28, -26, 6, 12, -2.4 - 2 * g, 0], [34, -22, 8, 14, -3 - 3 * g, 0]],
    nose: { tip: 22, h: 14.5, w: 8.4, root: 5, lean: -4, bump: 1.5 },
    eyes: [{ cx: -19, w: 14, r: 3.1, H: 5.8, L: 1.9, lash: 0, hood: 1.35 }, { cx: 14, w: 17, r: 3.5, H: 6.4, L: 2.2, lash: 0, hood: 1.35 }], eyeAt: (d, n) => ({ none: d === 3, sag: [.6, 1, 1.5, n ? 2.1 : 1.6][d], slant: [.4, .8, 1.4, 2.2][d], heavy: d > 0, hood: [1.35, 1.2, 1.05, .95][d] }), lids: (d, e) => e.furrow ? [[1, 1], [.8, .74], [.7, .3], [0, 0]][d] : [[1, 1], [.72, .6], [.5, .1], [0, 0]][d], red: [0, 1, 2, 2], mute: d => d > 1,
    /* [x, y, across, down, how far out, root, hang, turn] */
    blobs: d => [[], [[-22, 17, 11, 13, 11, 34, .7, .05], [16, 20, 14, 16, 13, 34, .7, -.05], [16, -6, 14, 8, 10, 37, .5, -.05], [-20, -6, 10, 7, 9, 37, .5, 0], [30, 52, 14, 18, 13, 26, .5, -.2], [-28, 51, 10, 16, 11, 22, .5, .1]],
      [[-23, 22, 12, 17, 13, 32, .8, .05], [17, 26, 16, 22, 15, 32, .8, -.06], [16, -1, 15, 13, 13, 36, .7, -.05], [-20, -4, 11, 9, 10, 36, .7, 0], [32, 55, 16, 24, 14, 24, .5, -.16], [-28, 54, 11, 21, 12, 20, .5, .08], [0, 66, 18, 17, 12, 24, .4, 0]],
      [[-27, 26, 13, 27, 15, 30, .8, .06], [22, 32, 19, 33, 17, 30, .8, -.06], [36, 62, 17, 38, 16, 22, .5, -.14], [-31, 60, 12, 34, 13, 20, .5, .06], [18, 4, 17, 32, 19, 36, .75, -.1], [-21, 0, 12, 27, 17, 36, .75, .04], [2, -20, 10, 17, 13, 38, .5, .1], [-13, -26, 10, 15, 9, 38, .5, 0], [30, -24, 13, 17, 10, 34, .6, -.1], [2, 92, 24, 17, 10, 20, .3, 0]]][d],
    ruin: (L, d, e, A, RU) => {
      const C = KD.C, s = L.s, P = RU.pen(s), m = A.open; if (d === 1) { RU.run(P, 21, 7, 9); RU.run(P, -24, 6, 7, { c: 4 }); P.curve([[5, 32], [13, 36], [24, 31]], C(4), 1); P.curve([[-29, 26], [-22, 30], [-14, 27]], C(4), 1); return s; }
      const h = RU.field(), G = { gx: e.gx * .5, gy: e.gy * .4 };
      if (d === 2) {                                         // the lip has come away from the teeth with the weight under it
        RU.maw(P, [[-20, 44], [-12, 41], [-3, 41], [8, 43], [15, 48]], [[-20, 45], [-14, 53 + m * 2], [-3, 58 + m * 3], [8, 56 + m * 3], [15, 49]], { hu: 3, hl: 6, tongue: .7, lip: 3.4, seed: 5, miss: .2, bad: .5, strings: 1 }); L.fringe();
        RU.tear(h, [[-34, 4], [-26, 8], [-18, 7], [-9, 5]], t => 1.8 * Math.sin(Math.PI * t) + .4, { rag: .7, seed: 3 }); RU.tear(h, [[3, 10], [14, 13], [27, 10]], t => 2.4 * Math.sin(Math.PI * t) + .3, { rag: .8, seed: 4 }); const o = RU.lay(s, RU.flesh(L.pl, {}), h, { shade: .3 }), Q = RU.pen(o); RU.run(Q, 12, 15, 17); RU.run(Q, 21, 14, 9, { c: 4 }); RU.run(Q, -22, 9, 14); RU.run(Q, -5, 62 + m * 3, 12, { c: 4 }); return o;
      }
      /* jaw down on his chest. One eye left, between two folds, still not looking */
      RU.maw(P, [[-19, 42], [-10, 39], [-2, 39], [8, 41], [16, 47]], [[-19, 46], [-16, 66], [-6, 80 + m * 2], [6, 79 + m * 2], [15, 62], [17, 49]], { hu: 5, hl: 6, tongue: 0, lip: 4, seed: 8, miss: .25, bad: .6 }); RU.loll(P, [[-2, 56], [-1, 68], [2, 80 + m], [3, 94 + m * 2]], 7); L.fringe();
      RU.tear(h, [[-9, -4], [-6, 5], [-7, 14]], t => 5 * Math.sin(Math.PI * t) + .3, { rag: .8, seed: 6 }); RU.tear(h, [[34, -10], [38, 6], [36, 24]], t => 3 * Math.sin(Math.PI * t) + .3, { rag: 1.2, seed: 7 }); RU.tear(h, [[-22, 44], [-28, 58], [-24, 74]], t => 3.4 * Math.sin(Math.PI * t) + .3, { rag: 1.2, seed: 9 }); RU.tear(h, [[18, 50], [24, 66], [19, 82]], t => 4.4 * Math.sin(Math.PI * t) + .3, { rag: 1.4, seed: 10 });
      const f = RU.flesh(L.pl, { fat: .8, eyes: [{ x: -6, y: 5, R: 7, ir: 2.8, pup: 1.1, red: .8, seed: 4, ...G }] }); RU.strands(f, [[14, 58, 28, 63, 1.4, 1], [-28, 62, -21, 66, 1.2, 1]]); const o = RU.lay(s, f, h, { shade: .35 }), Q = RU.pen(o); RU.run(Q, -7, 13, 9); RU.run(Q, 22, 26, 15, { c: 4 }); RU.run(Q, -23, 18, 11, { c: 4 }); RU.run(Q, 22, 78, 13); RU.run(Q, -4, 84 + m * 2, 18, { c: 4 }); RU.run(Q, 4, 84 + m * 2, 9); return o;
    },
    brows: [[[-9, -13], [-16, -16], [-25, -16.5], [-32, -12]], [[1, -13], [9, -16], [19, -17], [28, -12]]], hairs: { w: 4, wild: .5, grey: .45 }, browAt: d => [[0, 0, d * .5, d], [0, 0, d * .7, d * 1.6]],
    lips: d => ({ x0: -14, x1: 6, y: 41 + d * .6, up: 2, low: 4.6, noTop: true, ajar: d === 3 ? 1.6 : 0 }),
    folds: (L, d, e, c) => {
      const C = KD.C, g = sag[d] * .35, k = d ? c.BLACK : c.MUST; for (let i = 0; i < 3; i++) L.curve([[-20, -26 - i * 7], [-8, -28 - i * 7 + (i & 1)], [8, -28 - i * 7], [22 - i * 3, -25 - i * 7]], C(i < d ? c.MUST : i ? c.MUST : c.SAGE));
      L.curve([[-26, 7], [-20, 11 + g], [-12, 8]], C(k)); L.curve([[5, 9], [13, 13 + g], [23, 9]], C(c.BLACK)); if (d) { L.curve([[-26, 11 + g], [-20, 15 + g * 1.6], [-13, 12 + g]], C(d > 1 ? c.BLACK : c.MUST)); L.curve([[6, 13 + g], [14, 17 + g * 1.6], [24, 12 + g]], C(c.BLACK)); } if (d > 1) { L.curve([[-25, 17 + g], [-20, 20 + g * 1.6], [-14, 17 + g]], C(c.MUST)); L.curve([[8, 18 + g], [15, 22 + g * 1.6], [23, 17 + g]], C(c.MUST)); }
      L.curve([[7, 23], [13, 30], [16, 40], [15, 47 + g]], C(c.BLACK), d > 1 ? 2 : 1); L.curve([[-18, 24], [-24, 31], [-25, 40], [-23, 46 + g]], C(d ? c.BLACK : c.MUST)); L.curve([[-12, 57], [-4, 55], [4, 57]], C(c.MUST));
      if (d > 1) { L.curve([[-31, 48], [-26, 54 + g], [-19, 56 + g]], C(c.MUST)); L.curve([[20, 56 + g], [28, 55 + g], [36, 47]], C(c.SAGE)); }
      for (let i = 0; i < 170 + d * 60; i++) { const x = -30 + hash(i, 1) * 66, y = 38 + hash(i, 2) * 24; if (x > L.pl.XL[y + L.oy | 0] + 2 && x < L.pl.XR[y + L.oy | 0] - 6 && hash(i, 3) < smooth(34, 48, y)) L.px(x, y, C(x > 10 ? c.BLACK : hash(i, 4) < .6 ? c.MUST : c.SAGE)); }
    },
    wear: (L, d, e, lip) => {
      const C = KD.C, c = { K: C(0), B: C(1), S: C(2), M: C(3) };
      /* ear */
      L.poly([[41, -8], [47, -13], [53, -11], [55, -3], [52, 8], [48, 16], [43, 15], [41, 6]], (x, y) => KD.T(clamp(.6 - (x - 44) * .03 - (y > 6 ? .2 : 0)), KD.R.V)); L.curve([[41, -9], [47, -14], [54, -11], [56, -2], [52, 9], [48, 17], [42, 15]], c.K); L.curve([[44, -7], [50, -8], [51, 0], [47, 7]], c.K); L.curve([[45, -8], [50, -10], [53, -4]], c.M); L.curve([[43, 2], [46, 5], [44, 9]], c.K);
      /* moustache: lip hair first, then the ones that hang over it */
      const tash = L.fringe = () => { const y0 = 27, m = 64; L.poly([[-24, 38], [-20, 31], [-12, y0], [-5, y0 + 2], [2, y0], [10, 31], [16, 38], [14, 42], [6, 40], [-4, 39], [-14, 40], [-22, 42]], c.K);
      for (let i = 0; i < m; i++) { const f = i / (m - 1), x = lerp(-19, 11, f), h = hash(i, 5), out = (f - .5) * 2, y1 = 39 + h * 3.6 + Math.abs(out) * 2 + (d === 2 ? h * 2 : 0); L.curve([[x * .72 - 1.4, y0 + 1 + Math.abs(out + .1) * 2.6], [x, 34], [x + out * 7, y1]], i % 3 === 0 ? c.K : h < .4 ? (f < .58 ? c.B : c.M) : h < .85 ? c.M : c.S); } }; if (d < 2) tash();
      /* glasses. By the end they are only resting on him */
      const s = [0, 0, 2, 5][d], t = [0, 0, .04, .1][d], P = (x, y) => [x, y + s + x * t], box = q => { L.s.path(q.concat([q[0]]).map(([x, y]) => { const v = P(x, y); return [v[0] + L.ox, v[1] + L.oy]; }), c.K); };
      const far = [[-31, -7], [-9, -7], [-8, 5], [-11, 10], [-27, 10], [-31, 5]], near = [[1, -7], [27, -7], [28, 5], [24, 11], [6, 11], [1, 5]]; box(far); box(near); for (const [a, b] of [[[-30, -8], [-9, -8]], [[2, -8], [27, -8]]]) L.line(...P(...a), ...P(...b), c.B); L.curve([P(-8, -3), P(-3, -6), P(1, -3)], c.K); L.curve([P(-8, -4), P(-3, -7), P(1, -4)], c.M); L.line(...P(28, -4), 43, -7, c.K); L.line(...P(28, -5), 43, -8, c.M);
      for (const [x, y, n] of [[-27, 5, 6], [-24, 6, 4], [19, 7, 7], [23, 7, 4]]) for (let i = 0; i < n; i++) L.px(...P(x + i, y - i), c.B);
    },
    jaw: [[-14, 52], [34, 40]],
    behind: K => { const q = [[30, -48], [46, -40], [53, -22], [53, 4], [48, 22], [40, 26], [36, 0]].map(p => K.Q(p[0], p[1])); K.poly(q.concat([q[0]]), K.out, 3); },
    body: K => {
      const { nx, ny, d, st, c } = K, k = st.slump * .5, C = K.C, T = K.T; K.neck({ l: 21, r: 32, fat: true }); K.s.curve([[nx - 22, ny - 8], [nx - 8, ny - 3], [nx + 12, ny - 6]], K.out, 1); K.s.curve([[nx - 20, ny - 4], [nx - 6, ny + 2], [nx + 10, ny - 1]], C(c.MUST), 1);
      /* vest showing at the neck */
      K.s.poly([[nx - 24, ny - 4], [nx - 8, ny + 6], [nx + 8, ny + 5], [nx + 28, ny - 6], [nx + 20, ny + 26], [nx - 14, ny + 26]], (x, y) => T(clamp(1 - .5 * smooth(nx - 2, nx + 12, x)), K.R.B)); K.edge([[nx - 24, ny - 4], [nx - 8, ny + 6], [nx + 8, ny + 5], [nx + 28, ny - 7]]);
      /* the check runs with the cloth, so it bends where the cloth does */
      const check = lit => (x, y) => { const m = K.patch(x, y, 17, 1.3), bend = Math.sin((y - ny) * .07 + x * .03) * 2, u = Math.round(x - nx + bend + (lit ? .12 : -.12) * (y - ny)), v = Math.round(y - ny + Math.abs(x - nx) * -.18 + bend), a = ((u % 11) + 11) % 11, b = ((v % 11) + 11) % 11; let t = (lit ? .92 : .6) - .3 * smooth(.5, .62, m) - .12 * smooth(ny + 20, ny + 50, y); if (a < 2) t -= .2; if (b < 2) t -= .2; if (a === 5 || b === 5) t -= .1; return T(clamp(t), K.R.P); };
      K.poly([[nx + 14, ny + 14], [nx + 34, ny - 9], [nx + 50, ny - 3], [nx + 68, ny + 4 + k], [nx + 84, ny + 17 + k], [nx + 94, ny + 38 + k], [nx + 99, 206], [nx - 2, 206], [nx - 1, ny + 26]], check(false)); K.poly([[nx - 5, ny + 16], [nx - 30, ny - 5], [nx - 46, ny + 1], [nx - 64, ny + 8 + k], [nx - 80, ny + 22 + k], [nx - 90, ny + 42 + k], [nx - 94, 206], [nx - 1, 206], [nx - 1, ny + 26]], check(true));
      K.edge([[nx - 2, ny + 20], [nx - 1, ny + 34], [nx - 2, 206]]); K.s.curve([[nx - 10, ny + 22], [nx - 9, ny + 34], [nx - 10, 206]], C(c.MUST), 1); K.button(nx - 5, ny + 27); K.button(nx - 5, ny + 45);
      K.edge([[nx - 66, ny + 9 + k], [nx - 58, ny + 26 + k], [nx - 61, 206]]); K.edge([[nx + 70, ny + 5 + k], [nx + 63, ny + 24 + k], [nx + 68, 206]]); K.s.curve([[nx - 68, ny + 11 + k], [nx - 60, ny + 27 + k], [nx - 63, 206]], C(c.BONE), 1);
       K.fold([[nx - 74, ny + 26 + k], [nx - 72, ny + 42 + k], [nx - 76, 204]], 4, c.BONE); K.fold([[nx + 80, ny + 24 + k], [nx + 76, ny + 40 + k], [nx + 80, 204]], 4, c.MUST);
      /* pocket, with his pen in it */
      K.s.path([[nx - 48, 206], [nx - 47, ny + 30 + k * .5], [nx - 23, ny + 32 + k * .5], [nx - 23, 206]], K.out); K.s.line(nx - 46, ny + 35 + k * .5, nx - 24, ny + 37 + k * .5, C(c.SAGE)); K.s.rect(nx - 39, ny + 25 + k * .5, 3, 9, C(c.BONE)); K.s.frame(nx - 40, ny + 24 + k * .5, 5, 12, K.out);
      const pt = (q, lit) => { K.s.poly(q, (x, y) => T(clamp((lit ? 1 : .62) - .3 * smooth(6, 30, y - ny) - (Math.round(x + y * .3) % 11 < 2 ? .16 : 0)), K.R.P)); K.s.path(q.concat([q[0]]), K.out, 1); };
      pt([[nx - 28, ny - 18], [nx - 38, ny - 5], [nx - 31, ny + 22], [nx - 3, ny + 15], [nx - 16, ny + 1]], true); pt([[nx + 35, ny - 24], [nx + 45, ny - 10], [nx + 40, ny + 20], [nx + 12, ny + 15], [nx + 20, ny - 2]], false); K.s.path([[nx - 34, ny - 4], [nx - 28, ny + 17], [nx - 7, ny + 12]], C(c.MUST)); K.s.path([[nx + 41, ny - 8], [nx + 37, ny + 15], [nx + 15, ny + 12]], C(c.SAGE));
    },
    hair: K => {
      const { d } = K, W = (q, w, o) => K.hang(K.sample(q, 6).map(p => K.Q(p[0], p[1])), w, o);
      /* round the back and over the ear */
      for (let k = 0; k < 9; k++) { const f = k / 8, h = hash(k, 2); W([[lerp(33, 40, f), lerp(-34, -47, f)], [lerp(39, 50, f), lerp(-28, -34, f)], [lerp(41, 54, f), lerp(-16, -18, f)], [lerp(41, 53, f) + h, lerp(-4, 14, f) + d * h * 4]], 4, { seed: k + 20, n: 2, sheen: [.2, .6], lit: .55, tip: .4 }); }
      W([[39, -10], [40, 2], [38, 12], [36, 18]], 5, { seed: 44, n: 3, sheen: [.2, .8], lit: .5, tip: .5 }); W([[42, -12], [42, 0], [40, 8]], 4, { seed: 45, n: 2, sheen: [.2, .8], lit: .4, tip: .5 });
      for (let k = 0; k < 4; k++) W([[-29 - k, -40 + k * 2], [-34 - k * .7, -26], [-35 - k * .5, -12 + k]], 2.6, { seed: k + 30, n: 1, sheen: [.1, .8], lit: .8, tip: .5 });
      /* where it stops at the sides */
      K.hairline([[31, -46], [35, -36], [37, -24], [37, -10]], { dir: 1, seed: 31, depth: 5, lean: 1.1, thin: d * .5 }); K.hairline([[-25, -42], [-29, -32], [-31, -20], [-31, -8]], { dir: -1, seed: 37, depth: 2, reach: 2, lean: 1.2, thin: d * .5 });
      /* what he combs over, wet: a few damp strips that start thick over one ear and thin out before they get to the other. Scalp between them. It has stopped staying there */
      const n = [6, 5, 4, 3][d]; for (let k = 0; k < n; k++) { const f = [.3, .44, .57, .7, .84, .98][k], h = hash(k, d, 6), drop = [0, 2, 7, 13][d] * h, end = [.5, .78, .66, .96, .8, .92][k], hairs = 3 - (k === 0 || k === 3);
        for (let m = 0; m < hairs; m++) { const u = (m - (hairs - 1) / 2) * 1.25, g = hash(k, m, 9), c = K.sample([[39, -40 - f * 9 + u], [lerp(27, 25, f), lerp(-49, -63, f) + u], [lerp(4, 2, f), lerp(-52, -67, f) + u * .9 + drop * .4], [lerp(-18, -20, f), lerp(-47, -59, f) + u * .5 + drop], [-29 + h * 4, lerp(-37, -47, f) + drop * 1.5]].map(p => K.Q(p[0], p[1])), .6);
          for (const [x, y, t] of c) { if (t > end - g * .22 || (t > .5 && hash(k * 9 + m, Math.round(t * 22), 10) < (t - .5) * 1.2)) continue; K.dot(x, y, t < .34 ? (g < .4 ? K.c.BLACK : g < .75 ? K.c.SAGE : K.c.MUST) : m === 0 || (k < 2 && g < .5) ? K.c.MUST : g < .3 && k > 2 ? K.c.BLACK : K.c.SAGE); } } }
    }
  });
})();
