/* KEEP IT DOWN :: busts/diane.js
   Diane, late fifties: a set bob, lipstick, a blouse buttoned to the top under her good cardigan. She keeps the pleasant look up until her face can't hold it: the corners of the mouth split, and then the whole face slides off the front of her. */
(function () {
  const KD = globalThis.KD, { lerp, smooth, hash, clamp, vnoise } = KD;
  KD.bust.add('diane', {
    stage: [{ x: 105, y: 75, tilt: -3, slump: 0, gaunt: 0, bag: .3, gain: 1 }, { x: 104, y: 79, tilt: 3, slump: 6, gaunt: .6, bag: .9, gain: .98 }, { x: 107, y: 84, tilt: 8, slump: 15, gaunt: 1.1, bag: 1, gain: .98 }, { x: 102, y: 86, tilt: -13, slump: 26, gaunt: 1.3, bag: 1, gain: 1.04 }],
    expr: {
      soft: { bL: [-4, -3, -1, 1], bR: [-4, -3, -1, 1], oL: .58, oR: .56, lo: .6, gy: .3, cl: -1.8, cr: -1.6, bow: .8, w: 3, lip: .9 }, away: { bL: [-2, -2, 0, 2], bR: [-2, -2, 0, 2], oL: .5, oR: .5, lo: .8, gx: -5.2, gy: 1.4, cl: 1, cr: .8, bow: .2, w: -1, lip: .75, tilt: -4, hx: -3, dy: 1 },
      tight: { bL: [-3, -4, -2, 1], bR: [-3, -4, -2, 1], oL: .72, oR: .7, lo: .8, pup: .8, cl: -.6, cr: -.4, bow: -.6, w: 4, lip: .35, furrow: 1 }, cold: { bL: [2, -1, -2, 0], bR: [2, -1, -2, 0], oL: .7, oR: .68, lo: .6, pup: .7, cl: 2, cr: 2.2, bow: -.6, w: 1, lip: .4, furrow: 1, dy: 1 }
    },
    left: g => [[-59, -4], [-53, -20], [-43, -28], [-30, -32], [-14, -33], [-7, -33], [-1, -30], [5, -30], [13, -32.5], [20, -32 + g], [28, -30.5 + 2 * g], [36, -28.5 + 1.5 * g], [43, -25], [49, -19.5], [54, -12], [58, -3]],
    right: g => [[-59, 4], [-53, 21], [-42, 33], [-28, 39], [-14, 41], [0, 41], [14, 40], [24, 38.5 - g], [33, 36 - 2 * g], [41, 31], [47, 22], [53, 11], [58, 0]],
    depth: [[-59, 14], [-50, 26], [-38, 34], [-22, 38], [-6, 37], [10, 37], [30, 37], [44, 36], [52, 32], [58, 20]],
    lumps: g => [[-20, -11, 10, 4, 1.8, .12], [13, -11, 13, 4, 2.4, -.1], [-19, 0, 10, 7, -5.4 - 2.4 * g, 0], [13, 0, 12, 8, -6.8 - 3 * g, 0], [-10, -3, 4, 6, -3, 0], [2, -3, 4, 6, -3.4, 0], [-19, .5, 7, 5.5, 4.6, 0], [13, .5, 8.5, 6, 5, 0], [-24, 13, 7, 4.6, 4 + 1.6 * g, .25], [22, 14, 10, 5.4, 4.6 + 2.2 * g, -.35], [-22, 28, 6, 9, -1.8 - 4.4 * g, 0], [22, 29, 8, 9, -2.6 - 6 * g, .3], [-23, 41, 5, 5, 2 + 2 * g, 0], [24, 40, 7, 5, 2.6 + 2.6 * g, 0], [-4, 35, 14, 11, 4, 0], [-5, 34, 8, 2.6, 1.2, 0], [-5, 41, 7, 3, 2, 0], [-5, 45.6, 9, 2.2, -2.2, 0], [-5, 52, 8, 5.4, 4, 0], [-28, -24, 6, 12, -2.4 - 2 * g, 0], [32, -20, 8, 14, -3 - 3 * g, 0], [-6, 30, 1.8, 3.4, -1, 0]],
    nose: { tip: 21, h: 13, w: 6.4, root: 4, lean: -4 },
    eyes: [{ cx: -19, w: 14, r: 3.1, H: 6, L: 2, hood: 1.5 }, { cx: 13, w: 17, r: 3.5, H: 6.6, L: 2.3, hood: 1.5 }], eyeAt: (d, n) => ({ sag: [.5, .5, .7, n ? 1.5 : .7][d] }), lids: (d, e) => [[1, 1], [1.1, 1.06], [1.3, 1.24], [1, 1]][d], red: [0, 1, 2, 2], mute: d => d === 3, browsAt: d => d === 3 ? [[[-9, -11], [-16, -14], [-24, -14.5], [-31, -10]], [[1, -11], [9, -14.5], [18, -15], [26, -10]]] : [[[-9, -11 - d], [-16, -14 - d * 1.4], [-24, -14.5 - d], [-31, -10 + d * 1.6]], [[1, -11 - d], [9, -14.5 - d * 1.4], [18, -15 - d], [26, -10 + d * 2]]],
    ruin: (L, d, e, A, RU) => {
      const C = KD.C, s = L.s, up = Math.max(0, -e.cl) * .8, h = RU.field(), G = { gx: e.gx * .8, gy: e.gy };
      if (d === 1) {                                         // both corners have started to go
        RU.tear(h, [[8, 37 - up], [13, 39], [17, 44]], t => 2.6 * (1 - t) + .4, { rag: .8, seed: 3 }); RU.tear(h, [[-16, 38], [-18, 41], [-19, 46]], t => 1.7 * (1 - t) + .3, { rag: .6, seed: 4 }); RU.tear(h, [[2, -39], [12, -36], [20, -32]], t => 1.6 * Math.sin(Math.PI * t) + .3, { rag: .8, seed: 6 });
        const o = RU.lay(s, RU.flesh(L.pl, {}), h, { shade: .4 }), P = RU.pen(o); RU.run(P, 16, 45, 9); RU.run(P, 11, 41, 6, { c: 4 }); RU.run(P, 11, -34, 8, { c: 4 }); P.curve([[-25, 8], [-19, 11], [-12, 8]], C(4), 1); P.curve([[6, 9], [13, 12], [22, 8]], C(4), 1); return o;
      }
      if (d === 2) {                                         // split to the cheekbones, and the lower lids have dropped off the eyes
        RU.tear(h, [[-2, 39], [12, 39], [24, 37], [36, 29]], t => 1 + 7 * Math.sin(Math.PI * clamp(.2 + t * .78)), { rag: 1.8, seed: 3 }); RU.tear(h, [[-10, 39], [-19, 40], [-25, 38], [-30, 32]], t => 1 + 5 * Math.sin(Math.PI * clamp(.25 + t * .72)), { rag: 1.6, seed: 4 });
        RU.oval(h, 13, 9.5, 10, 4.4, { rag: 1, seed: 7, rot: .12 }); RU.oval(h, -19, 9, 8, 3.8, { rag: 1, seed: 8, rot: -.1 }); RU.tear(h, [[-26, -36], [-14, -42], [2, -41], [16, -36], [27, -29]], t => 1.2 + 3 * hash(Math.round(t * 7), 5), { rag: 1.6, seed: 9 });
        const f = RU.flesh(L.pl, { fat: .25, teeth: { x0: -29, x1: 36, y: 33, h: 6.4, open: A.open * 2 - 1, seed: 11, bad: .15 } }), o = RU.lay(s, f, h, { shade: .45 }), P = RU.pen(o); RU.run(P, 11, 14, 11); RU.run(P, 19, 13, 6, { c: 4 }); RU.run(P, -20, 13, 13); RU.run(P, 20, 45, 17); RU.run(P, 28, 41, 13, { c: 4 }); RU.run(P, -21, 45, 12); RU.run(P, 4, -34, 12); RU.run(P, -14, -37, 8, { c: 4 }); return o;
      }
      /* her face is still soft and still made up. It isn't on her */
      RU.maw(RU.pen(s), [[-20, 41], [-12, 37], [-4, 38], [3, 37], [11, 42]], [[-20, 42], [-13, 48 + A.open], [-4, 51 + A.open], [4, 49 + A.open], [11, 43]], { hu: 0, hl: 0, tongue: 0, lip: 3.4, paint: 1 }); RU.oval(h, 13, 1, 11, 8.6, { rag: .8, seed: 7, rot: .1 }); RU.oval(h, -19, 1, 9, 7.6, { rag: .8, seed: 8 }); RU.tear(h, [[14, 42], [24, 34], [33, 20], [40, 12]], t => 1 + 7 * Math.sin(Math.PI * t), { rag: 1.8, seed: 3 }); RU.tear(h, [[-40, -40], [-20, -47], [0, -46], [20, -42], [44, -28]], t => 13 + 5 * vnoise(t * 6, 2, 3), { rag: 3, seed: 5 }); RU.tear(h, [[42, -30], [40, -12], [44, 4]], t => 9 - 4 * t, { rag: 3, seed: 6 }); RU.oval(h, 27, 9, 4, 6, { rag: 1.4, seed: 15 });
      const f = RU.flesh(L.pl, { fat: .45, my: 38, eyes: [{ x: -19, y: 1, R: 9, ir: 3.4, red: .5, seed: 3, gx: G.gx, gy: 4.4 }, { x: 13, y: 2, R: 9.8, ir: 3.7, red: .7, seed: 9, gx: G.gx, gy: 4.6 }], teeth: { x0: -24, x1: 30, y: 33, h: 6.4, open: A.open * 3 + 1, seed: 11, bad: .12, miss: .04 }, under: Q => { Q.poly([[-8, 12], [-4, 8], [1, 13], [2, 22], [-4, 20], [-10, 21]], C(0)); } });
      RU.strands(f, [[-26, -30, -25, -18, 1.8, 2], [6, -34, 8, -17, 1.6, 1], [24, -26, 28, -8, 2, 3], [-6, -36, -8, -19, 1.2, 0]]);
      const drop = (x, y) => [5 * smooth(-10, 40, y) + 3 * smooth(-20, 30, x), 10 + 3 * smooth(-30, 35, x) + 14 * smooth(10, 60, y)], o = RU.lay(s, f, h, { slip: drop, shade: .6 }), P = RU.pen(o);
      RU.run(P, -27, 2, 9); RU.run(P, 3, -4, 12); RU.run(P, 34, 2, 22); RU.run(P, 24, 20, 14, { c: 4 }); RU.run(P, 10, 66, 17); RU.run(P, 22, 62, 12, { c: 4 }); RU.run(P, -8, 70, 9); return o;
    },
    brows: [[[-9, -11], [-16, -14], [-24, -14.5], [-31, -10]], [[1, -11], [9, -14.5], [18, -15], [26, -10]]], hairs: { w: 2, wild: 0 },
    /* lipstick. It has been put on again without a mirror */
    lips: d => ({ x0: -16, x1: 8, y: 37, up: 3, low: 3.6, a: 4, b: 4, split: 0, pull: 0, x0: d === 2 ? -18 : -16, x1: d === 2 ? 10 : 8 }),
    soak: (x, y, d) => d === 3 && Math.hypot((x + 19) / 7, (y - 41) / 7) < 1 && KD.vnoise(x * .2, y * .2, 3) > .45,
    folds: (L, d, e, c) => {
      const C = KD.C, sm = e.cl < 0; L.curve([[-25, 7], [-20, 10], [-13, 9]], C(d > 1 ? c.BLACK : c.MUST)); L.curve([[5, 9], [12, 12], [21, 9]], C(d ? c.BLACK : c.MUST)); if (d) L.curve([[6, 13], [12, 15], [18, 14]], C(c.MUST));
      L.curve([[5, 22], [11, 28], [sm ? 14 : 12, 34 + d], [12, 38 + d]], C(d ? c.BLACK : c.SAGE)); L.curve([[-17, 23], [-22, 29], [-23, 35]], C(c.MUST)); if (d) L.curve([[-22, 40], [-22, 44], [-20, 47]], C(d > 1 ? c.BLACK : c.MUST)); L.curve([[13, 40], [14, 45], [12, 49]], C(d ? c.BLACK : c.SAGE));
      for (const [x, y, u, v] of [[24, -2, 28, -4], [25, 1, 29, 1], [24, 4, 28, 6]]) L.line(x, y, u, v, C(c.MUST)); for (let k = 0; k < 1 + (d > 0) + (d > 1); k++) L.curve([[-18, -22 - k * 6], [-6, -24 - k * 6], [10, -22 - k * 6]], C(k ? c.MUST : d ? c.SAGE : c.MUST));
    },
    wear: (L, d, e, lip) => { const C = KD.C; if (d > 1) for (const [x, y] of [[-1, -1], [-2, -2], [-3, -2], [-4, -3], [-2, -1]].slice(0, d + 2)) L.px(lip.xl + x, lip.yl + y, C(4)); if (d > 1) for (const [x, l] of [[-12, 1], [-9, 2], [-1, 1], [2, 1]].slice(0, d + 1)) L.line(x, lip.yl - 3 - l, x, lip.yl - 3, C(4)); if (d === 3) { L.px(lip.xl - 5, lip.yl - 4, C(5)); L.px(lip.xl - 1, lip.yl, C(5)); L.px(lip.xl, lip.yl + 1, C(5)); } },
    jaw: [[-12, 46], [33, 36]],
    behind: K => { const v = [4, 3, 1, -1][K.d]; K.poly([[-36, 30], [-41 - v, 20], [-42 - v, -2], [-39 - v, -26], [-31 - v, -48], [-14, -61 - v], [2, -64 - v], [18, -61 - v], [34 + v, -51], [46 + v, -32], [50 + v, -6], [51 + v, 18], [48 + v, 36], [34, 42], [0, 40], [-36, 30]].map(p => K.G(p[0], p[1])), K.out, 3); },
    body: K => {
      const { nx, ny, d, st, c } = K, k = st.slump * .5, C = K.C, T = K.T; K.neck({ l: 17, r: 26, cords: d > 0 });
      /* blouse */
      const cloth = (x, y) => T(K.clamp(1.02 - .5 * smooth(nx - 6, nx + 26, x) - .5 * smooth(.56, .66, K.patch(x, y, 12, 1.6))), K.R.B); K.poly([[nx - 34, ny + 2], [nx - 18, ny - 2], [nx, ny + 9], [nx + 16, ny - 4], [nx + 36, ny], [nx + 30, 206], [nx - 26, 206]], cloth, 0);
      K.edge([[nx - 1, ny + 14], [nx, ny + 30], [nx - 1, 206]]); K.s.curve([[nx + 4, ny + 14], [nx + 5, ny + 30], [nx + 4, 206]], C(c.SAGE), 1); K.fold([[nx - 11, ny + 24], [nx - 13, ny + 38], [nx - 8, 204]], 2.4); K.fold([[nx + 14, ny + 20], [nx + 14, ny + 36], [nx + 10, 204]], 3);
      /* collar, both points, done right up */
      const pt = (q, lit) => { K.s.poly(q, (x, y) => T(K.clamp((lit ? 1.02 : .62) - .35 * smooth(0, 1, (y - ny) / 40)), K.R.B)); K.s.path(q.concat([q[0]]), K.out, 1); };
      pt([[nx - 23, ny - 15], [nx - 32, ny - 3], [nx - 24, ny + 18], [nx - 3, ny + 9], [nx - 11, ny - 1]], true); pt([[nx + 26, ny - 20], [nx + 37, ny - 7], [nx + 29, ny + 17], [nx + 4, ny + 9], [nx + 13, ny - 3]], false); K.s.path([[nx - 27, ny - 3], [nx - 21, ny + 13], [nx - 5, ny + 7]], C(c.SAGE)); K.s.path([[nx + 32, ny - 6], [nx + 26, ny + 12], [nx + 6, ny + 7]], C(c.SAGE)); K.button(nx + 2, ny + 13); K.button(nx + 2, ny + 33);
      /* cardigan: fine knit, set-in sleeves */
      const lit = K.ribs((x, y) => 1 - .5 * smooth(.42, .56, K.patch(x, y) + (x - nx + 60) * .004), K.R.V, { bend: 1 }), dark = K.ribs((x, y) => .56 - .5 * smooth(.58, .72, K.patch(x, y)), K.R.V, { bend: -1 });
      K.poly([[nx + 34, ny - 14], [nx + 46, ny - 7], [nx + 62, ny + k], [nx + 78, ny + 13 + k], [nx + 88, ny + 32 + k], [nx + 95, 206], [nx + 20, 206], [nx + 28, ny + 28]], dark); K.poly([[nx - 31, ny - 8], [nx - 44, ny - 2], [nx - 60, ny + 6 + k], [nx - 75, ny + 19 + k], [nx - 85, ny + 38 + k], [nx - 90, 206], [nx - 18, 206], [nx - 27, ny + 28]], lit);
      K.edge([[nx + 62, ny + k], [nx + 57, ny + 18 + k], [nx + 62, ny + 52 + k]]); K.s.curve([[nx + 60, ny + 1 + k], [nx + 55, ny + 18 + k], [nx + 60, ny + 52 + k]], C(c.MUST), 1); K.edge([[nx - 59, ny + 7 + k], [nx - 54, ny + 24 + k], [nx - 58, 206]]);
      K.fold([[nx + 70, ny + 22 + k], [nx + 66, ny + 38 + k], [nx + 68, 204]], 4, c.MUST); K.fold([[nx + 46, ny + 8], [nx + 40, ny + 26], [nx + 36, 204]], 3.4, c.MUST); K.fold([[nx - 66, ny + 26 + k], [nx - 62, ny + 42 + k], [nx - 64, 204]], 4, c.BONE); K.fold([[nx - 46, ny + 10], [nx - 38, ny + 30], [nx - 40, 204]], 3, c.BONE);
      K.band([[nx - 31, ny - 7], [nx - 34, ny + 6], [nx - 29, ny + 26], [nx - 22, 206]], 3.4, true); K.band([[nx + 33, ny - 13], [nx + 36, ny + 4], [nx + 31, ny + 26], [nx + 24, 206]], 3.4, false); K.button(nx + 29, ny + 38);
    },
    hair: K => {
      const { d } = K, v = [4, 3, 1, -1][d], far = [7, 7, 6, 5][d], near = [11, 10, 8, 7][d], P0 = -12;   // parted on the far side
      K.s.poly([[-33, -10], [-39 - v, -26], [-31 - v, -48], [-14, -61 - v], [2, -64 - v], [18, -61 - v], [34 + v, -51], [46 + v, -30], [48, -4], [40, -4], [37, -18], [29, -30], [15, -38], [0, -43], [P0, -45], [-21, -41], [-29, -29]].map(p => K.Q(p[0], p[1])), K.out);
      for (let k = 0; k < near; k++) { const f = k / (near - 1), h = hash(k, d, 2), x = lerp(37, 50 + v, f), y = [38, 40 + h * 5, 42 + h * 12, 34 + h * 26][d]; K.lock([[P0 + 1, -48 - f * (10 + v)], [lerp(8, 18, f), lerp(-43, -63 - v, f)], [lerp(29, 42, f), lerp(-30, -45, f)], [x, -10], [x + 1, 16], [x - lerp(9, 4, f) + (h - .5) * d * 4, y]], [7.4, 7, 6, 4.8][d], { seed: k + 40 + d * 7, n: [3, 3, 2, 2][d], sheen: [[.24, .5], [.24, .5], [.26, .5], [.26, .5]][d], lit: [.75, .7, .6, .6][d], tip: [.22, .3, .5, .7][d], fill: 1 }); }
      for (let k = 0; k < far; k++) { const f = k / (far - 1), h = hash(k, d, 4), x = lerp(-31, -41 - v, f), y = [34, 35 + h * 5, 34 + h * 12, 26 + h * 26][d]; K.lock([[P0 - 1, -48 - f * (10 + v)], [lerp(-20, -25, f), lerp(-43, -58 - v, f)], [x + 1, lerp(-26, -34, f)], [x, -4], [x + 1, 16], [x + lerp(5, 3, f) + (h - .5) * d * 4, y]], [6.4, 6, 5, 4][d], { seed: k + 60 + d * 7, n: [3, 3, 2, 2][d], sheen: [.22, .6], lit: [.9, .85, .8, .7][d], tip: [.22, .3, .5, .7][d], fill: 1 }); }
      if (d) for (const [i, q] of [[[P0 + 3, -47], [12, -40], [27, -24], [32, -4]], [[P0 + 2, -47], [6, -38], [18, -24], [22, -13]], [[P0 - 1, -47], [-22, -36], [-27, -14], [-28, 6]]].slice(0, d).entries()) K.lock(q, 2.6, { seed: i + 90, n: 1, sheen: [.2, .7], lit: .9, tip: .8 });
      K.parting([[P0, -44], [P0 + 1.5, -52], [P0 + 4, -60 - v]]);
      K.hairline([[-30, -20], [-27, -32], [-20, -41], [P0, -44.5], [0, -43], [14, -38.5], [27, -31], [35, -20], [39, -6]], { from: P0, seed: 23, depth: 5.5, thin: d * .7 });
      for (let k = 0; k < [0, 5, 9, 14][d]; k++) { const m = k & 1 ? 1 : -1, h = hash(k, d, 31), x = m > 0 ? 48 + v : -40 - v, y = -52 + h * 60; for (const p of K.sample([[x - 6 * m, y - 8], [x + 2 * m, y + 4], [x + (4 + hash(k, 33) * 5) * m, y + 14]].map(p => K.G(p[0], p[1])), .8)) K.dot(p[0], p[1], m < 0 ? K.c.MUST : K.c.BLACK); }
    },
    /* a hand laid flat below her collar, with her rings on */
    front: K => {
      const { nx, ny, d } = K; if (d === 1) return; const X = nx - 18, Y = ny + 30 - (d > 1 ? 4 : 0);
      K.poly([[X - 52, 206], [X - 44, Y + 14], [X - 26, Y + 2], [X - 14, Y + 20], [X - 18, 206]], K.ribs((x, y) => .95 - .5 * smooth(Y + 6, Y + 26, y), K.R.V, { bend: 0 })); K.edge([[X - 53, 206], [X - 45, Y + 14], [X - 27, Y + 2]]);
      K.palm([[X - 24, Y + 2], [X - 12, Y - 4], [X + 2, Y - 5], [X + 8, Y + 2], [X + 6, Y + 13], [X - 4, Y + 19], [X - 15, Y + 19]]); for (const [x, y, u, v] of [[-10, 1, 3, 0], [-11, 6, 4, 5], [-10, 11, 3, 11]]) K.s.line(X + x, Y + y, X + u, Y + v, K.C(K.c.MUST));
      K.finger([[X + 2, Y + 14], [X + 12, Y + 15], [X + 21, Y + 13]], 5.4, { dark: .25, nail: 4 }); K.finger([[X + 5, Y + 9], [X + 17, Y + 8], [X + 27, Y + 5]], 5.8, { dark: .12, nail: 4 }); K.finger([[X + 5, Y + 3], [X + 17, Y + 1], [X + 28, Y - 3]], 6, { nail: 4 }); K.finger([[X + 2, Y - 2], [X + 13, Y - 5], [X + 23, Y - 10]], 5.8, { nail: 4 });
      K.finger([[X - 13, Y - 1], [X - 7, Y - 11], [X + 2, Y - 16]], 6, { nail: 4, bends: [.5] }); K.s.line(X + 10, Y + 6, X + 11, Y + 11, K.C(K.c.BONE)); K.s.px(X + 12, Y + 8, K.out); K.band([[X - 27, Y + 1], [X - 20, Y + 11], [X - 14, Y + 21]], 3.4, true);
    }
  });
})();
