/* KEEP IT DOWN :: busts/dale.js
   Dale, fifty-five: wide, pleased, hair cut short and wet, a work jacket with a corduroy collar he doesn't take off indoors.
   He is the one it agrees with. He takes up more room every time you look, until there is more of him than there is skin. */
(function () {
  const KD = globalThis.KD, { lerp, smooth, hash, clamp, vnoise } = KD, puff = [0, 2, 4, 6];
  KD.bust.add('dale', {
    stage: [{ x: 103, y: 70, tilt: 3, slump: 0, gaunt: 0, bag: .3, gain: 1, nx: 112 }, { x: 101, y: 72, tilt: 5, slump: 1, gaunt: 0, bag: .3, gain: 1, nx: 112 }, { x: 104, y: 75, tilt: 3, slump: 2, gaunt: 0, bag: .1, gain: 1.02, nx: 112 }, { x: 101, y: 76, tilt: 7, slump: 3, gaunt: 0, bag: 0, gain: 1.03, nx: 112 }],
    expr: {
      look: { bL: [1, 0, -1, 0], bR: [1, 0, -1, 0], oL: .52, oR: .5, lo: .8, cl: .4, cr: .2, lip: .7 }, smirk: { bL: [1, 0, 0, 0], bR: [0, -1, -2, -1], oL: .46, oR: .46, lo: .6, cl: .4, cr: -3.4, bow: .3, w: 3, lip: .7, dx: 1, tilt: 2 },
      down: { bL: [1, 1, 1, 2], bR: [1, 1, 1, 2], oL: .28, oR: .26, lo: .8, gx: -1, gy: 2.4, cl: 1, cr: .8, lip: .7, dy: 4 }, away: { bL: [0, 0, 0, 1], bR: [0, 0, 0, 1], oL: .48, oR: .46, lo: .8, gx: -5, cl: .6, cr: .6, lip: .7, tilt: -4, hx: -3 }, flat: { bL: [3, 2, 0, 0], bR: [3, 2, 0, 0], oL: .66, oR: .64, lo: .7, pup: .7, cl: 1.4, cr: 1.4, lip: .6, furrow: 1 }
    },
    left: (g, d) => { const p = puff[d]; return [[-60, -8], [-54, -23], [-44, -31], [-30, -34], [-14, -35], [-8, -35], [-1, -32.5], [6, -33], [14, -35 - p * .7], [24, -35.5 - p], [34, -34.5 - p], [44, -31.5 - p], [52, -25 - p * .5], [58, -16], [62, -6], [64, -2]]; },
    right: (g, d) => [[-60, 8], [-54, 26], [-44, 38], [-30, 44], [-12, 47], [4, 49], [18, 51 + puff[d]], [30, 51 + puff[d]], [42, 46 + puff[d]], [52, 34], [58, 20], [64, 0]],
    depth: [[-60, 16], [-50, 30], [-38, 37], [-22, 40], [-6, 39], [10, 41], [30, 43], [44, 41], [55, 34], [64, 20]],
    lumps: (g, d) => { const p = puff[d]; return [[-20, -12, 11, 4.4, 4.4, .12], [14, -12, 14, 4.4, 5, -.1], [-19, 0, 10, 7, -5.4, 0], [14, 0, 12, 8, -6.8, 0], [-10, -3, 4, 6, -3, 0], [2, -3, 4, 6, -3.4, 0], [-19, .5, 7, 5.5, 4.2, 0], [14, .5, 8.5, 6, 4.6, 0], [-26, 18, 9, 8, 3.4 + p, .2], [30, 21, 13, 11, 4.4 + p * .8, -.2], [-20, 34, 5, 8, -2.4 - p * .5, .2], [16, 33, 6, 9, -2.6, .3], [-4, 35, 14, 10, 4.6, 0], [-5, 34, 10, 2.8, 1.6, 0], [-5, 42, 9, 3.4, 3, 0], [-5, 47, 10, 2.4, -2.6, 0], [-4, 55, 11, 6, 4.6, 0], [-4, 57, 1.8, 3, -1.8, 0], [-28, -26, 6, 12, -1.6, 0], [36, -22, 8, 14, -2.4, 0]]; },
    nose: { tip: 21, h: 14, w: 9, root: 5.6, lean: -4, bump: 2 },
    eyes: [{ cx: -19, w: 14, r: 3.1, H: 5.8, L: 1.8, lash: 0, hood: 1.16 }, { cx: 14, w: 17, r: 3.4, H: 6.4, L: 2.1, lash: 0, hood: 1.16 }], eyeAt: (d, n) => ({ sag: [.4, .4, .2, 0][d], heavy: true, bag: 0, none: d === 3 && n }), lids: d => [[1, 1], [.8, .84], [.5, .7], [.3, 1]][d], red: [0, 1, 2, 2], mute: d => d === 3,
    blobs: d => [[], [[-30, 24, 13, 15, 9, 30, .3, .1], [34, 27, 18, 19, 11, 30, .3, -.1], [-2, 60, 28, 14, 10, 24, .1, 0], [40, 48, 16, 19, 10, 24, .2, 0]],
      [[-36, 25, 19, 21, 14, 28, .2, .15], [38, 28, 24, 26, 16, 28, .2, -.1], [-21, 11, 12, 7, 9, 38, 0, .1], [17, 13, 15, 8, 10, 38, 0, -.08], [-28, -20, 11, 10, 9, 36, .1, 0], [-4, 66, 38, 20, 14, 24, .1, 0], [54, 56, 20, 22, 14, 22, .1, 0], [-46, 58, 14, 17, 12, 18, .1, 0], [26, -28, 14, 11, 7, 37, 0, .2]],
      [[-46, 24, 26, 28, 18, 26, .15, .15], [48, 28, 31, 33, 20, 26, .15, -.1], [-24, 12, 14, 10, 12, 40, 0, .1], [-22, -7, 13, 7, 12, 42, 0, .1], [-31, -24, 16, 15, 14, 34, .1, 0], [24, -28, 19, 14, 11, 38, 0, .2], [-54, 62, 24, 28, 16, 18, .1, 0], [64, 62, 26, 32, 18, 20, .1, 0], [2, 78, 48, 26, 18, 24, .1, 0], [-62, 34, 11, 13, 10, 20, 0, 0], [36, 74, 17, 15, 12, 38, 0, 0]]][d],
    ruin: (L, d, e, A, RU) => {
      const C = KD.C, s = L.s, P = RU.pen(s), h = RU.field(), m = A.open; if (d === 1) { P.curve([[-32, 18], [-29, 22], [-31, 27], [-27, 33]], C(4), 1); P.curve([[30, 20], [36, 25], [35, 32], [41, 37]], C(4), 1); P.curve([[-22, -36], [-19, -29], [-22, -22], [-19, -16]], C(4), 1); P.curve([[-19, -29], [-14, -25]], C(4), 1); RU.tear(h, [[-5, 41], [-4, 45], [-5, 49]], t => 1.5 * (1 - t) + .3, { rag: .4, seed: 2 }); const o = RU.lay(s, RU.flesh(L.pl, {}), h, { shade: .3 }); RU.run(RU.pen(o), -4, 48, 6, { c: 4 }); return o; }
      const vein = q => { P.curve(q, C(4), 1); P.curve(q.map(v => [v[0] - 1, v[1]]), C(5), t => t < .6 ? 1 : 0); };
      if (d === 2) {                                         // the seams are going
        vein([[-44, 14], [-40, 22], [-43, 30], [-37, 38]]); vein([[-40, 22], [-34, 26]]); vein([[-31, -28], [-27, -20], [-30, -13]]); vein([[28, 62], [34, 70], [31, 78]]); vein([[-20, 60], [-14, 68], [-18, 76]]);
        RU.tear(h, [[22, 24], [32, 32], [36, 46]], t => 5 * Math.sin(Math.PI * t) + .4, { rag: 1.4, seed: 3 }); RU.tear(h, [[-27, 34], [-31, 44], [-26, 54]], t => 3.4 * Math.sin(Math.PI * t) + .4, { rag: 1, seed: 4 }); RU.tear(h, [[-2, -38], [4, -28], [1, -17]], t => 2.6 * Math.sin(Math.PI * t) + .4, { rag: 1, seed: 5 }); RU.tear(h, [[4, 58], [9, 68], [3, 80]], t => 3.8 * Math.sin(Math.PI * t) + .4, { rag: 1.2, seed: 6 });
        const o = RU.lay(s, RU.flesh(L.pl, { fat: 1.3 }), h, { shade: .3 }), Q = RU.pen(o); RU.run(Q, 34, 48, 15); RU.run(Q, -28, 55, 11); RU.run(Q, 2, -16, 9, { c: 4 }); RU.run(Q, 5, 80, 13); return o;
      }
      /* too much in his mouth, one eye squeezed out and the other squeezed shut, and all of it splitting. He still looks pleased */
      vein([[-60, 14], [-54, 24], [-58, 36], [-50, 48]]); vein([[-54, 24], [-46, 28]]); vein([[-36, -34], [-32, -24], [-36, -14]]); vein([[62, 44], [70, 56], [66, 70]]); vein([[-60, 56], [-52, 66], [-56, 78]]); vein([[30, -36], [34, -28], [28, -20]]);
      const sm = e.cr < -2 ? 4 : 0; RU.maw(P, [[-31, 41], [-21, 33], [-6, 33], [8, 31], [22, 34 - sm], [35, 46 - sm]], [[-31, 43], [-23, 54 + m], [-6, 60 + m * 2], [12, 62 + m * 2], [27, 59 + m], [35, 48 - sm]], { hu: 6.4, hl: 6, tongue: 1.5, lip: 5, seed: 12, miss: .02, bad: .3, strings: 4 }); RU.row(P, -17, 22, x => 40 + (x - 2) * (x - 2) * .012, { h: 5, gum: 2, seed: 31, miss: .2, bad: .4, dark: .12 });
      RU.tear(h, [[44, 2], [54, 16], [56, 36], [48, 50]], t => 8 * Math.sin(Math.PI * t) + .4, { rag: 2.4, seed: 3 }); RU.tear(h, [[-40, 40], [-46, 52], [-38, 68], [-42, 80]], t => 6 * Math.sin(Math.PI * t) + .4, { rag: 2, seed: 4 }); RU.tear(h, [[-10, -44], [2, -34], [-3, -22], [1, -12]], t => 5.4 * Math.sin(Math.PI * t) + .4, { rag: 1.8, seed: 5 }); RU.tear(h, [[-12, 66], [-4, 78], [-12, 96]], t => 5 * Math.sin(Math.PI * t) + .4, { rag: 2.2, seed: 6 }); RU.oval(h, 17, 2, 14, 12, { rag: 1.6, seed: 7 });
      const f = RU.flesh(L.pl, { fat: 1.5 }); RU.strands(f, [[46, 22, 62, 24, 2, 2], [-12, 80, 2, 82, 1.6, 1], [-50, 60, -36, 62, 1.6, 1]]); const o = RU.lay(s, f, h, { shade: .35 }), Q = RU.pen(o);
      RU.globe(Q, 18, 3, { R: 13.4, ir: 4.6, pup: 1.5, red: .85, seed: 5, gx: e.gx * 1.1 - 1.5, gy: e.gy + .5 }); RU.run(Q, 12, 17, 9); RU.run(Q, 25, 16, 13, { c: 4 }); RU.run(Q, -24, 5, 8); RU.run(Q, 53, 50, 24); RU.run(Q, 47, 52, 11, { c: 4 }); RU.run(Q, -41, 82, 13); RU.run(Q, -9, 97, 13); RU.run(Q, 8, 66 + m * 2, 14, { c: 4 }); RU.run(Q, -1, -12, 9); return o;
    },
    brows: [[[-9, -11], [-16, -12.5], [-24, -13], [-31, -11]], [[1, -11], [9, -13], [19, -13.5], [28, -11]]], hairs: { w: 4, wild: .55 },
    lips: d => ({ x0: -17, x1: 9, y: 37, up: 3.2, low: 5, low: [5, 6, 8, 8][d], up: [3.2, 4, 5.6, 6][d], x0: -17 - d * 2, x1: 9 + d * 2 }),
    /* colour in his cheeks */
    flush: true,
    soak: (x, y, d) => { if (!d) return 0; const q = Math.min(Math.hypot((x + 27) / 15, (y - 17) / 13), Math.hypot((x - 29) / 13, (y - 18) / 12), Math.hypot((x + 8) / 8, (y - 18) / 7) + .35); return smooth(1.15, .1, q) * [0, .26, .38, .5][d] * (.7 + .6 * vnoise(x * .2, y * .2, 21)); },
    folds: (L, d, e, c) => {
      const C = KD.C, sm = e.cr < -2; for (let i = 0; i < 2 + (d > 1); i++) L.curve([[-22, -23 - i * 7], [-8, -25 - i * 7], [6, -24 - i * 7], [24 - i * 4, -26 - i * 7]], C(i ? c.MUST : c.SAGE)); L.curve([[-26, 7], [-20, 10], [-12, 8]], C(d > 1 ? c.BLACK : c.MUST)); L.curve([[5, 9], [13, 12], [23, 8]], C(c.BLACK));
      L.curve([[7, 22], [14, 28], [sm ? 18 : 16, 36], [sm ? 17 : 15, 42]], C(c.BLACK), sm ? 2 : 1); L.curve([[-18, 23], [-24, 29], [-25, 37]], C(d ? c.BLACK : c.MUST)); if (sm) L.curve([[20, 26], [23, 32], [22, 39]], C(c.SAGE)); L.curve([[-13, 57], [-4, 55], [5, 58]], C(c.MUST)); L.curve([[-6, -13], [-7, -7]], C(c.SAGE)); L.curve([[-1, -14], [-1, -8]], C(c.SAGE));
      for (const [x, y, u, v] of [[26, -3, 31, -5], [27, 1, 32, 1], [26, 4, 30, 7]]) L.line(x, y, u, v, C(c.BLACK));
      for (let i = 0; i < 420; i++) { const x = -38 + hash(i, 1) * 84, y = 27 + hash(i, 2) * 35, X = L.pl.XL[Math.round(y) + L.oy], Y = L.pl.XR[Math.round(y) + L.oy]; if (x > X + 3 && x < Y - 5 && hash(i, 3) < smooth(24, 46, y + Math.abs(x + 4) * .3) * .8) L.px(x, y, C(x > 8 ? c.BLACK : hash(i, 4) < .5 ? c.MUST : c.SAGE)); }
      if (d) { const v = [[[-31, 14], [-28, 17], [-22, 16], [-17, 20]], [[-30, 22], [-26, 21], [-22, 24]], [[-12, 16], [-9, 19], [-9, 23]], [[-32, 28], [-28, 29], [-26, 32]], [[24, 18], [30, 21], [34, 26]]].slice(0, d - 1); v.forEach((q, i) => L.curve(q, C(d > 2 && i === 1 ? c.RED : c.SCAB))); }
    },
    wear: (L, d) => {
      const C = KD.C, K = C(0), B = C(1), M = C(3); L.poly([[46, -8], [52, -13], [59, -10], [60, 0], [57, 11], [52, 18], [47, 16], [46, 6]], (x, y) => KD.T(clamp(.62 - (x - 49) * .03 - (y > 8 ? .2 : 0)), KD.R.V)); L.curve([[46, -9], [52, -14], [60, -10], [61, 0], [58, 12], [52, 19], [47, 17]], K); L.curve([[49, -7], [55, -8], [56, 1], [52, 9]], K); L.curve([[50, -8], [55, -10], [58, -4]], M); L.curve([[48, 3], [51, 6], [49, 10]], K);
      /* he has started to sweat */
      const w = [[-24, -28, 5], [-12, -36, 3], [4, -30, 6], [-30, 4, 4], [20, -22, 4], [-2, 29, 2], [-8, 30, 2], [-33, 34, 5], [28, 34, 5], [10, -38, 3]].slice(0, [0, 3, 7, 10][d]); for (const [x, y, n] of w) { for (let i = 0; i < n; i++) L.px(x, y + i, i === n - 1 ? B : i ? M : B); L.px(x + 1, y + n - 1, B); L.px(x + 1, y + n, M); L.px(x, y + n, M); }
    },
    jaw: [[-18, 50], [35, 42]],
    behind: K => { const q = [[28, -46], [44, -42], [52, -24], [52, -4], [49, 14], [40, 20], [38, 0]].map(p => K.Q(p[0], p[1])); K.poly(q.concat([q[0]]), K.out, 3); },
    body: K => {
      const { nx, ny, d, st, c } = K, k = st.slump * .5, C = K.C, T = K.T; K.s.poly([[nx - 30, ny - 32], [nx + 30, ny - 44], [nx + 48, ny - 34], [nx + 44, ny + 4], [nx - 30, ny + 4]], (x, y) => T(clamp(.34 - .3 * smooth(nx + 44, nx + 30, x)), K.R.D)); K.neck({ l: 28, r: 34, fat: true });
      /* the chin under the chin */
      const p = puff[d]; K.s.poly(K.sample([[nx - 32, ny - 26], [nx - 26, ny - 8 + p], [nx - 6, ny + 1 + p], [nx + 20, ny - 3 + p], [nx + 36, ny - 24]], 2), (x, y) => K.skin(K.flat(clamp(.9 - (x - nx + 26) / 60 - .5 * smooth(ny - 14, ny - 26, y)), .8))); K.s.curve([[nx - 31, ny - 22], [nx - 26, ny - 8 + p], [nx - 6, ny + 1 + p], [nx + 20, ny - 3 + p], [nx + 36, ny - 24]], K.out, 1);
      /* T-shirt */
      K.s.poly([[nx - 40, ny - 2], [nx - 20, ny + 10], [nx, ny + 14], [nx + 24, ny + 8], [nx + 46, ny - 6], [nx + 40, 206], [nx - 40, 206]], (x, y) => T(clamp(.98 - .45 * smooth(nx - 6, nx + 24, x) - .5 * smooth(.5, .62, K.patch(x, y, 41, 1.4))), K.R.V)); K.fold([[nx - 14, ny + 22], [nx - 4, ny + 34], [nx - 8, 204]], 3, c.MUST); K.fold([[nx + 20, ny + 20], [nx + 8, ny + 36], [nx + 12, 204]], 3.4, c.MUST);
      K.band([[nx - 34, ny - 6], [nx - 22, ny + 7], [nx - 2, ny + 13], [nx + 22, ny + 8], [nx + 40, ny - 8]], 3.6, true);
      /* jacket: heavy cloth, so few creases and big ones */
      const heavy = lit => (x, y) => T(clamp((lit ? 1 : .6) - .5 * smooth(.5, .58, K.patch(x, y, 23, .9) + (lit ? 0 : -.04)) - .2 * smooth(ny + 24, ny + 54, y)), K.R.V);
      K.poly([[nx + 40, ny - 14], [nx + 58, ny - 10], [nx + 76, ny - 1 + k], [nx + 92, ny + 14 + k], [nx + 102, ny + 36 + k], [nx + 107, 206], [nx + 26, 206], [nx + 34, ny + 34]], heavy(false)); K.poly([[nx - 36, ny - 12], [nx - 54, ny - 6], [nx - 72, ny + 4 + k], [nx - 87, ny + 19 + k], [nx - 97, ny + 40 + k], [nx - 101, 206], [nx - 26, 206], [nx - 32, ny + 34]], heavy(true));
      K.edge([[nx - 73, ny + 5 + k], [nx - 64, ny + 24 + k], [nx - 67, 206]], 2); K.s.curve([[nx - 70, ny + 6 + k], [nx - 61, ny + 24 + k], [nx - 64, 206]], C(c.MUST), 1); K.edge([[nx + 77, ny + k], [nx + 69, ny + 20 + k], [nx + 73, 206]], 2); for (let i = 0; i < 16; i++) { K.s.px(nx - 58 + Math.sin(i * .2) * 2, ny + 18 + k + i * 3, C(c.BONE)); K.s.px(nx + 65, ny + 14 + k + i * 3, C(c.MUST)); }
      K.fold([[nx - 82, ny + 24 + k], [nx - 78, ny + 42 + k], [nx - 84, 204]], 5, c.BONE); K.fold([[nx - 52, ny + 36 + k], [nx - 44, ny + 48], [nx - 46, 204]], 4, c.BONE); K.fold([[nx + 86, ny + 20 + k], [nx + 82, ny + 38 + k], [nx + 88, 204]], 5, c.MUST); K.fold([[nx + 56, ny + 30 + k], [nx + 48, ny + 44], [nx + 52, 204]], 4, c.MUST);
      K.edge([[nx - 32, ny + 30], [nx - 29, ny + 44], [nx - 27, 206]], 2); K.edge([[nx + 35, ny + 28], [nx + 31, ny + 44], [nx + 28, 206]], 2);
      /* corduroy: the cord fans out round the neck with the collar */
      const cord = (q, ox, oy, lit) => { K.s.poly(q, (x, y) => { const a = Math.atan2(y - oy, x - ox), n = Math.round(a * 46), r = Math.hypot(x - ox, y - oy), g = ((n % 3) + 3) % 3; return T(clamp((lit ? 1 : .66) - (g === 0 ? .5 : 0) - .24 * smooth(.55, .7, K.patch(x, y, 3, 1.5)) - .12 * smooth(30, 60, r)), lit && g === 1 && K.patch(x, y, 8, 1.6) > .56 ? K.R.P : K.R.V); }); K.s.path(q.concat([q[0]]), K.out, 1); };
      cord([[nx - 34, ny - 30], [nx - 48, ny - 16], [nx - 62, ny + 14], [nx - 54, ny + 30], [nx - 30, ny + 30], [nx - 28, ny + 6], [nx - 32, ny - 10]], nx - 10, ny - 60, true); cord([[nx + 44, ny - 34], [nx + 58, ny - 18], [nx + 70, ny + 10], [nx + 62, ny + 27], [nx + 34, ny + 28], [nx + 34, ny + 4], [nx + 40, ny - 14]], nx + 18, ny - 62, false);
      K.s.curve([[nx - 61, ny + 16], [nx - 53, ny + 32], [nx - 30, ny + 32]], K.out, 2); K.s.curve([[nx + 69, ny + 12], [nx + 62, ny + 29], [nx + 34, ny + 30]], K.out, 2);
    },
    /* his drink. It is always somebody else's bottle */
    front: K => {
      const { nx, ny, d, c, A } = K; if (!/smirk|look/.test(A.name) || d > 2) return; const X = nx - 30, Y = ny + 21, C = K.C;
      K.poly([[X - 62, 206], [X - 48, Y + 32], [X - 24, Y + 18], [X - 14, Y + 36], [X - 20, 206]], (x, y) => K.T(clamp(1 - .5 * smooth(.52, .6, K.patch(x, y, 9, 1.4)) - .5 * smooth(Y + 26, Y + 40, y - (x - X) * .3)), K.R.V), 2); K.edge([[X - 62, 206], [X - 48, Y + 32], [X - 24, Y + 18]], 2); K.fold([[X - 40, Y + 30], [X - 36, Y + 38], [X - 40, 204]], 3, c.MUST);
      K.palm([[X - 24, Y + 20], [X - 14, Y + 9], [X + 2, Y + 5], [X + 8, Y + 14], [X + 6, Y + 32], [X - 6, Y + 38], [X - 16, Y + 36]]);
      /* the glass: rim, what's in it, one light down the side */
      K.s.poly([[X + 1, Y - 3], [X + 25, Y - 3], [X + 23, 206], [X + 3, 206]], (x, y) => K.T(x < X + 5 ? .9 : y < Y + 9 ? .16 + .3 * smooth(X + 16, X + 24, x) : .74 - .42 * smooth(X + 8, X + 21, x), y < Y + 9 ? K.R.V : K.R.P)); K.s.path([[X + 1, Y - 3], [X + 3, 206]], K.out); K.s.path([[X + 25, Y - 3], [X + 23, 206]], K.out); K.s.curve([[X + 1, Y - 3], [X + 13, Y - 6], [X + 25, Y - 3], [X + 13, Y], [X + 1, Y - 3]], C(c.BONE), 1); K.s.line(X + 3, Y + 9, X + 23, Y + 9, C(c.BONE)); K.s.line(X + 5, Y + 2, X + 6, Y + 40, C(c.BONE));
      K.finger([[X - 8, Y + 31], [X + 3, Y + 34], [X + 12, Y + 34], [X + 17, Y + 31]], 6, { dark: .3, bends: [.55], nail: false }); K.finger([[X - 9, Y + 24], [X + 3, Y + 27], [X + 15, Y + 27], [X + 21, Y + 23.5]], 7, { dark: .16, bends: [.5], nail: false }); K.finger([[X - 9, Y + 17], [X + 3, Y + 19], [X + 16, Y + 19.5], [X + 23, Y + 16]], 7.4, { dark: .06, bends: [.48], nail: false }); K.finger([[X - 9, Y + 11], [X + 1, Y + 10.5], [X + 13, Y + 11], [X + 21, Y + 8]], 6.8, { bends: [.45], nail: false }); K.finger([[X - 14, Y + 12], [X - 7, Y + 4], [X + 1, Y - 1], [X + 5, Y - 1.5]], 6.4, { bends: [.55] }); K.band([[X - 27, Y + 17], [X - 21, Y + 28], [X - 16, Y + 39]], 3.2, true);
    },
    hair: K => {
      const { d } = K, W = (q, w, o) => K.hang(q.map(p => K.Q(p[0], p[1])), w, o);
      K.s.poly([[-34, -20], [-36, -36], [-30, -50], [-16, -60], [4, -64], [24, -61], [41, -51], [51, -34], [53, -10], [47, -6], [45, -20], [40, -31], [33, -37], [22, -42], [6, -44], [-8, -43], [-19, -39], [-27, -31], [-31, -20]].map(p => K.Q(p[0], p[1])), K.out);
      /* the sides, clipped close enough to see him through */
      for (let k = 0; k < 90; k++) { const f = hash(k, 21), x = lerp(43, 52, hash(k, 22)) - Math.max(0, f - .6) * 6, y = lerp(-36, 10, f), q = K.Q(x, y), u = K.Q(x + 1, y + 3 + hash(k, 23) * 2); K.s.line(...q, ...u, K.C(hash(k, 24) < .55 ? K.c.SAGE : hash(k, 25) < .5 ? K.c.MUST : K.c.BLACK)); }
      /* parted on the far side, wetted, and put across with his hand: every hair starts somewhere along the front and lies back over the one behind it. Going at the temples */
      const px = -17, thin = [0, 0, 1, 2][d], lane = f => K.sample([[px + f * 6, -41 - f * 18], [lerp(-2, 6, f), lerp(-46.5, -65, f)], [lerp(17, 27, f), lerp(-45, -61, f)], [lerp(32, 43, f), lerp(-36, -48, f)], [lerp(40, 51, f), lerp(-22, -20, f)]], .5), L = Array.from({ length: 33 }, (_, i) => lane(i / 32)), at = (f, t) => { const l = L[Math.round(clamp(f) * 32)], p = l[Math.round(clamp(t) * (l.length - 1))]; return K.Q(p[0], p[1]); };
      /* the light goes by lock, a few hairs at a time, so it lies in bands and not in specks */
      const comb = (P, n, sd, lit) => { for (let k = 0; k < n; k++) { const f0 = 1.02 - k / n * 1.02, t0 = hash(k, sd, 1) * 1.05 - .2, dt = .34 + hash(k, sd, 2) * .4, df = .05 + hash(k, sd, 3) * .1, g = hash(Math.round(f0 * 15), Math.round(t0 * 2.2), sd) * .72 + hash(k, sd, 4) * .28; for (let q = 0; q <= 1; q += .01) { const t = t0 + dt * q, f = f0 + df * q * (1.6 - q); if (t < 0 || t > 1 || f > 1) continue; const e = Math.exp(-(((t - .34 - (g - .5) * .1) / .17) ** 2) - ((f - .52) / .36) ** 2) * lit; const [x, y] = P(f, t); K.dot(x, y, e > .5 && hash(k, sd, 6) < .3 ? K.c.BONE : (e > .3 && hash(k, sd, 6) < .72) || g < .22 ? K.c.MUST : g < .62 ? K.c.SAGE : K.c.BLACK); } } };
      comb(at, [300, 290, 260, 230][d], 40, 1);
      const S = Array.from({ length: 17 }, (_, i) => { const f = i / 16; return K.sample([[px + f * 5, -41 - f * 17], [lerp(-22, -20, f), lerp(-39, -57, f)], [lerp(-28, -32, f), lerp(-33, -46, f)], [lerp(-31, -36, f), lerp(-25, -30, f)], [lerp(-32, -35, f), -17]], .5); }); comb((f, t) => { const l = S[Math.round(clamp(f) * 16)], p = l[Math.round(clamp(t) * (l.length - 1))]; return K.Q(p[0], p[1]); }, 90, 80, .9);
      K.parting([[px, -41], [px + 3, -50], [px + 7, -58]], .4);
      K.hairline([[-32, -16], [-30, -27], [-24 + thin, -36 - thin], [px, -41 - thin], [-6, -43.5], [8, -44], [20, -42.5 - thin], [30, -38 - thin], [36, -31], [41, -22], [44, -10]], { from: px, seed: 53, depth: 5.5, reach: 3, lean: .9, thin: d * .6 });
    }
  });
})();
