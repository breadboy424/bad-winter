/* KEEP IT DOWN :: people/diane.js
   Diane smiles. That is all that is wrong with her: she will not stop, and the rest of her has to give. First the neck stands up in
   cords and the lids go back, then the smile is wider than the jaw it is on, then the skin lets go of it. Her hair is always done. */
(function () {
  const KD = globalThis.KD, D = KD.draw, { clamp, lerp, hash, smooth, vnoise, K, B, G, M, R, A, SKIN, DT, bell, el, mould, skin, hatch, eye, brow, mouth, mass, loose, throat, HL, push, meat, smear, bead, chill, by } = D.kit;
  const V = (p, x, y) => p.map(q => [q[0] + x, q[1] + y]), run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));

  /* a curve as somewhere to walk: 0 is one end of it, 1 the other */
  const along = p => { const c = KD.curve(p); return t => { const v = clamp(t) * (c.length - 1), i = v | 0, j = Math.min(c.length - 1, i + 1); return [lerp(c[i][0], c[j][0], v - i), lerp(c[i][1], c[j][1], v - i)]; }; };

  /* ------------------------------------------------------------------ clothes: bone blouse buttoned to the neck, sage cardigan. The same ones at every stage */
  const GM = KD.garment;
  /* what changes about them. up: how far the shoulders have come up round her neck. l, r: where the collar meets the neck. t: how light, lit side and far side */
  const FIT = [{ up: 0, l: [-15.6, 79], r: [36.6, 78], dip: [2, 101], t: [.62, .5] }, { up: 5, l: [-13, 79], r: [33.4, 78], dip: [2.4, 100], t: [.61, .49] }, { up: 13, l: [-10.4, 79], r: [27, 78], dip: [3, 99], t: [.58, .47] }, { up: 0, l: [-15, 82], r: [32, 81], dip: [3, 102], t: [.58, .47] }];
  /* the hand that comes up to her collar, in three of her pictures: at the top button, holding the cardigan shut, and at the end the same again with too much finger */
  const HAND = [{ away: { el: [-92, 206], wr: [-36, 146], r: [0, 21, 13.6], hand: { pose: 'touch', dir: -44, side: 1, view: 90, size: 64 } } }, { tight: { el: [-92, 176], wr: [-30, 124], r: [0, 21, 13.6], hand: { pose: 'hold', dir: -28, side: 1, view: 90, size: 66 } } }, {}, { soft: { el: [-108, 206], wr: [-54, 158], r: [0, 21, 13], hand: { pose: 'touch', dir: -46, side: 1, view: 90, size: 64, long: 1.45, age: .9 } } }];
  const lift = (I, st, f) => { const P = I.P, u = FIT[st].up; I.P = p => P([p[0], p[1] - u, p[2]]); const r = f(FIT[st]); I.P = P; return r; };
  const collarOf = (q, st) => ({ l: q.l, r: q.r, dip: q.dip, fall: 18, spread: 15, stand: 6, st, t: [.8, .8, .76, .86][st] });
  const behindNeck = (I, st) => I.bare || lift(I, st, q => GM.collarBack(I, collarOf(q, st)));
  function clothes(I, st) {
    if (I.bare) return;
    lift(I, st, q => {
      const [dx, dy] = q.dip, b = GM.panel(I, [[q.l[0] - 4, q.l[1] + 8, 1], [dx, dy - 1], [q.r[0] + 4, q.r[1] + 8, 1], [52, 112], [46, 190, 1], [-46, 190, 1], [-46, 112]], { C: GM.LINEN, t: [.76, .76, .72, .86][st], mat: 'cotton', wear: st, seed: 4 });
      b.limb([3, 70], [3, 190], 47, 47, .7); b.pull([dx, dy + 12], [[-34, 140], [-14, 176]], 4, 1.1, 2.4); b.pull([dx, dy + 12], [[34, 128], [30, 176]], 4, 1.1, 2.4); b.sh([[14, 90], [60, 90], [60, 200], [20, 200]], -.1, 9); if (st > 2) for (const [x, y] of [[-6, 111], [8, 144], [17, 124]]) b.stain([[x - 1, y - 5], [x, y + 1], [x + .6, y + 6]], 6, .42); b.cut();
      GM.placket(I, { a: [dx, dy], b: [dx - .6, 190], w: 8.6, at: [.17, .47, .77], r: 1.9, st, t: [.8, .8, .76, .86][st] }); GM.collar(I, collarOf(q, st));
      for (const m of [-1, 1]) {
        const lit = m < 0, t = q.t[lit ? 0 : 1], X = (x, y, c) => [lit ? -x : x + 10, y, c], n = lit ? q.l : q.r, top = [n[0] + m * 7, n[1] + 9], bd = [top, X(29, 112), X(24, 146), X(18, 190)];
        const c = GM.panel(I, [[...top, 1], X(52, 95), X(72, 104), X(82, 140), X(80, 190, 1), X(17, 190, 1), X(24, 146), X(29, 112)], { t, mat: 'knit', cast: 3.4, wear: st, seed: 6 + m });
        c.dome(...X(50, 142), 34, 46, 11); c.fold([X(44, 94), X(48, 112), X(40, 150)], 1.3, 5); c.pull(X(74, 150), [X(32, 128), X(34, 176)], 5, 1.7 + .3 * st, 3.2); c.pull(X(68, 101), [X(34, 124), X(48, 150)], 3, 1.2 + .4 * st, 3.6); if (st > 1) c.pull(X(38, 98), [X(70, 116), X(66, 140)], 3, 1.6, 2.4); c.cut();
        GM.hang(I, { top: X(60, 98.4), under: X(71, 148), out: X(90, 130), end: X(87, 215), r: 18, t, mat: 'knit', seed: 12 + m, st });
        GM.strip(I, bd, 9.4, { t: t - .01, seed: 3 + m, more: k => { k.sh([X(0, 80), X(60, 80), X(60, 100), X(0, 96)], -.05, 6); if (st) k.pull(X(29, 118), [X(24, 106), X(34, 106)], 2, .7, 1.6); } }); if (!lit) for (const [x, y] of [X(27.4, 128), X(22.6, 160)]) GM.button(I, x, y, 2.6, { C: [K, K, G, M] });
      }
    });
  }
  const hands = (I, st, e) => { if (I.hi && !I.bare && HAND[st][e.id]) lift(I, st, q => GM.arm(I, Object.assign({ C: GM.WOOL, t: q.t[0] - .02, mat: 'knit', cuff: 'rib', st, seed: 21 }, HAND[st][e.id]))); };

  /* ------------------------------------------------------------------ neck */
  /* a tendon pulled tight under the skin: lit along the top of it, a trench down either side */
  const cord = (I, p, w, k = 1) => { I.fold(V(p, w * 1.15, .6), -.4 * k, w * 1.4); I.fold(V(p, -w * 1.1, 0), -.24 * k, w * 1.1); I.fold(p, .2 * k, w * 1.15); };
  function neck(I, st) {
    const two = st > 1, S = I.begin(I.shape(two ? [[6, 34], [-12, 42], [-11, 58], [-9, 72], [-14, 84], [-22, 96], [4, 107], [28, 100], [40, 83], [29, 72], [28, 56], [32, 32]] : [[6, 38], [-14, 46], [-13.6, 60], [-12, 72], [-17, 84], [-22, 96], [4, 107], [28, 100], [40, 83], [33, 72], [32, 56], [35, 36]]), .66);
    I.sh([[17, 40], [42, 30], [50, 84], [26, 100], [20, 84]], two ? -.14 : -.22, 6); I.sh([[-20, 40], [44, 32], [42, 58], [20, 66], [2, 63], [-18, 59]], two ? -.26 : -.38, 5); I.sh(el(5.6, 92, 5, 6), -.3, 3);
    cord(I, two ? [[-7, 54], [-5, 72], [1.6, 95]] : [[-8, 56], [-5.6, 74], [1.6, 95]], 2.7); cord(I, two ? [[21, 50], [18, 70], [9.4, 95]] : [[24, 52], [19, 74], [9.6, 95]], 3, .9); if (two) { cord(I, [[5, 58], [5.4, 74], [5, 88]], 1.6, .7); cord(I, [[29, 54], [25, 72], [21, 90]], 1.9, .6); }
    I.cut(SKIN, { flat: I.hi ? .06 : .5, blur: 5, fine: .7, curve: .62 }); if (I.hi) DT.pores(I, S, .012, 14);
    I.line(two ? [[-4.6, 60], [-2, 76], [3.6, 94]] : [[-5.4, 60], [-2.6, 78], [3.6, 94]], [0, 1.1, .3], K, { in: S }); I.line(two ? [[24, 58], [21, 74], [12.6, 93]] : [[27, 60], [22, 78], [12.6, 93]], [0, 1.4, .4], K, { in: S });
  }
  /* what is left of it at the end: twice the length, half the width, and the skin of it gone soft. It has come down like a stocking and
     bunched on the collar, and from there it runs over her clothes, all in one piece, in three places, none of them alike */
  function wax(I) {
    const L = [[9, 24], [-4, 32], [-1.6, 46], [-.6, 60], [-3.4, 72], [-8, 78.4], [-13, 82.4], [-15.4, 86.6], [-13.6, 91.6], [-9, 96.4], [-7.4, 103], [-6.8, 110], [-5.2, 113.4], [-3.6, 109], [-2.4, 103.4], [1, 102], [3.8, 108], [4.8, 120], [5.4, 133], [6.6, 144], [8.4, 147], [9.6, 139], [9.4, 126], [9.8, 113], [11.4, 106.4], [13.2, 111], [13.8, 120], [15, 126.6], [16.8, 127.4], [17.8, 118], [18, 106], [20.4, 99.4], [25.6, 95], [30.4, 90], [31.4, 85.6], [27.6, 79.6], [22.6, 71], [20.6, 58], [23, 42], [27, 26]], S = I.shape(L);
    if (I.bare) { const y = Math.round(I.P([0, 99])[1]); S.m.fill(0, Math.max(0, y) * I.w); S.y1 = Math.min(S.y1, y - 1); }
    if (!I.bare) I.fill(V(L, 1.5, 2.4), K, { soft: 2.4, k: .8 }); const under = I.d.slice(); I.begin(S, .64);
    I.sh([[12, 20], [40, 20], [40, 74], [60, 96], [66, 160], [30, 160], [24, 108], [13, 84]], -.24, 8); I.sh([[-30, 16], [50, 16], [44, 42], [16, 52], [-14, 48]], -.5, 5);
    I.fold([[3, 44], [4, 58], [1.4, 72]], .14, 4); I.fold([[11, 46], [10, 60], [11, 70]], -.22, 2.4); I.fold([[17.6, 46], [15.6, 60], [17, 70]], .1, 2.6);
    /* bunched: soft rolls, none of them going all the way round */
    for (const [q, w] of [[[[-3, 66], [3, 70.4], [11, 71]], .6], [[[22, 68], [15, 74.6], [6, 76], [1, 74]], .8], [[[-10, 79], [-2, 84.6], [8, 85.4], [17, 82]], 1], [[[30, 80], [22, 87.4], [12, 89.6]], .9], [[[-14, 86], [-7, 90.4], [2, 93.4], [11, 92.6]], .8], [[[31, 87], [25, 92], [18, 93.6]], .7]]) { I.fold(V(q, 0, .8), -.42 * w, 1.6 * w + 1); I.fold(V(q, -.5, -2.4 * w), .15, 2.2 * w); }
    /* running: thin, lit down one side, and they stop where they stopped */
    for (const [q, a, r] of [[[[-7, 88], [-6.4, 98], [-6, 110]], .18, 1.8], [[[-4, 92], [-3.6, 102], [-4, 110]], -.26, 1.4], [[[4, 96], [6, 108], [6.6, 124], [7.4, 143]], .24, 2.2], [[[9, 97], [9, 112], [8.8, 128], [9.4, 142]], -.34, 1.7], [[[16, 94], [15, 106], [15.4, 124]], .18, 1.8], [[[19, 95], [17.4, 106], [17.2, 122]], -.28, 1.5]]) I.fold(q, a, r);
    I.fold(L.slice(8, 34).map(([x, y]) => [x, y - .4]), -.2, 1.4);
    I.cut(SKIN, { flat: I.hi ? .06 : .4, blur: 4, fine: .8, curve: .7 }); if (I.small) { I.trace(S.p.slice(0, Math.floor(S.p.length * .9)).filter(q => !I.bare || q[1] < S.y1), 1.2, K, { keep: 1 }); return S; }
    /* it does not end anywhere: it soaks into the ribs, further down some of them than others */
    const D = I.reach(S), y0 = I.P([0, 96])[1]; for (let y = Math.max(S.y0, y0 | 0); y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { const i = y * I.w + x; if (!S.m[i]) continue; const d = D[i] / I.s, u = x / I.s, v = y / I.s, r = .2 + 1.6 * Math.pow(vnoise(u * .7, v * .07, 6), 2) + .8 * vnoise(u * .2, v * .2, 9); if (d < r && by(I, x, y) > .12 + d / r) I.d[i] = under[i]; }
    DT.pores(I, S, .007, 14); I.ink = true; for (const q of [[[-7, 82.6], [-1, 85.6], [5, 86.4]], [[25, 86], [18, 89.4]], [[-12, 93.6], [-6, 96.4]]]) I.line(q, [.1, 1.1, .1], K, { rough: 2.6 }); I.ink = false;
    for (const q of [[[-3, 79.6], [1, 81.4]], [[-9, 89.6], [-6, 91.4]], [[-6.2, 104], [-6, 108]], [[5.6, 112], [5.8, 118]], [[7, 137], [7.4, 143]], [[14.8, 116], [15.4, 121]], [[3, 52], [3.2, 57]]]) I.bleed(q, .7, B, { k: .7, on: [M] }); return S;
  }

  /* ------------------------------------------------------------------ eyes that will not close */
  const ball = (I, x, y, w, side, open) => { const X = t => x + side * (t - .5) * w, b = t => y + lerp(1, -1, t); return I.shape(run(16, t => [X(t), b(t) - Math.pow(Math.sin(Math.PI * Math.pow(t, .82)), .75) * w * .35 * open + .7]).concat(run(16, t => [X(1 - t), b(1 - t) + Math.pow(Math.sin(Math.PI * Math.pow(1 - t, 1.2)), .85) * w * .155 - .5]))); };
  function stare(I, st, e, x, y, w, side) {
    const shut = e.op < .06, wide = [0, 1.12, 1.2, 1.28][st] + clamp((e.op - .6) * .4, -.05, .05), open = !shut ? wide : st > 1 ? wide * .82 : 0;
    eye(I, { x, y, w, side, open, hood: 0, lid: .5, e, st: st > 1 ? 1 : st, veins: st > 1 ? 0 : 3, bags: 1, lash: .7, glint: st < 3 }); if (!open) return;
    if (I.small) { const [cx, cy] = I.P([x, y]), n = Math.max(6, Math.round(w * I.s)), x0 = Math.round(cx - n / 2), y0 = Math.round(cy) - 2; for (let i = 1; i < n - 1; i++) { I.px(x0 + i, y0, B); I.px(x0 + i, y0 - 1, K); } return; }
    if (st < 2) return; const S = ball(I, x, y, w, side, open), r = w * .205, ix = x + (e.gx || 0) * w * .27 - .4, iy = y - w * .07 + (e.gy || 0) * w * .12, X = t => x + side * (t - .5) * w;
    /* small dark veins, out of the corners and down from under the lid, forking on the way to the iris */
    const vein = (a, b, ang, l, d, sd) => { const p = [[a, b]]; for (let k = 0; k < 5; k++) { ang += (hash(k, sd, 2) - .5) * 1.1; a += Math.cos(ang) * l / 5; b += Math.sin(ang) * l / 5; if (Math.hypot(a - ix, b - iy) < r * 1.12) break; p.push([a, b]); if (d && k > 0 && hash(k, sd, 5) < .62) vein(a, b, ang + (hash(k, sd, 6) < .5 ? .8 : -.8), l * .5, d - 1, sd * 3 + k); } if (p.length > 1) I.line(p, d > 1 ? [.8, .7, .4] : [.5, .5, .4], hash(sd, d, 3) < .3 ? K : R, { in: S, over: [B, M], px: I.s < 5, rough: 0 }); };
    I.ink = true; const n = st > 2 ? 8 : 6; for (let k = 0; k < n; k++) { const f = k & 1, h = hash(k, st, side + 7); vein(X(f ? .97 : .05), y + lerp(-w * .16, w * .1, h), (f ? (side > 0 ? Math.PI : 0) : (side > 0 ? 0 : Math.PI)) + (h - .5) * .9, w * (.3 + .16 * hash(k, 3, side + 7)), 2, k * 7 + st + side + 3); } for (let k = 0; k < st; k++) vein(X(.3 + .25 * k), y - w * .35 * open + 1, Math.PI / 2 + (k - 1) * .5, w * .16, 1, k * 5 + 40 + side); I.ink = false;
    /* dry: the last of the shine is a dull skin on it */
    if (st > 2) { const q = I.P([ix - r * .34, iy - r * .4]), z = Math.max(2, Math.round(r * I.s * .2)); for (let a = 0; a < z; a++) for (let c = 0; c < z; c++) if (by(I, a + (q[0] | 0), c + (q[1] | 0)) < .6) I.px(q[0] + a, q[1] + c, B); }
  }

  /* ------------------------------------------------------------------ teeth. Ordinary ones, more of them than there is room for */
  /* f(t): the biting edge. h: how long. dir: -1 they hang from above. lit(t): how light */
  function teeth(I, f, n, h, dir, lit, sd, clip, span = [.03, .97]) {
    const w = run(n - 1, (t, k) => (.55 + .55 * Math.sin(Math.PI * clamp(t * 1.04))) * (.46 + 1.02 * hash(k, sd, 1))), sum = w.reduce((a, b) => a + b, 0); let c = 0; const T = w.map((v, k) => { const a = c / sum; c += v; return [lerp(span[0], span[1], a), lerp(span[0], span[1], c / sum), k]; }).sort((a, b) => hash(a[2], sd, 2) - hash(b[2], sd, 2));
    for (const [a, b, k] of T) {
      const m = (a + b) / 2, p = f(a), q = f(b), wd = Math.hypot(q[0] - p[0], q[1] - p[1]) * (1.12 + .26 * hash(k, sd, 9)), an = Math.atan2(q[1] - p[1], q[0] - p[0]) * .72 + (hash(k, sd, 3) - .5) * (hash(k, sd, 10) > .7 ? .8 : .34), [cx, cy] = f(m), l = h(m) * (.74 + .5 * hash(k, sd, 4)), o = (hash(k, sd, 5) - .5) * 1.5, turn = hash(k, sd, 11), C = Math.cos(an), Q = Math.sin(an), at = (u, v) => [cx + u * wd * C - dir * -(v * l + o) * Q * -1, cy + u * wd * Q + dir * (v * l + o) * C], r = .34 + .08 * hash(k, sd, 6);
      const S = I.begin(I.shape([at(-.46, .06), at(-.2, -.03), at(.2, -.04 + .1 * hash(k, sd, 7)), at(.46, .08), at(.5, .4), at(r + .06, .82), at(.14, 1.02), at(-.14, 1.03), at(-r - .04, .84), at(-.5, .42)], clip), Math.min(.8, lit(m) + (hash(k, sd, 8) - .6) * .3)); if (I.mute) continue;
      I.fold([at(.5, 0), at(.48, .5), at(.3, 1)], -.5, 1.1); I.fold([at(-.5, 0), at(-.48, .5), at(-.3, 1)], -.34, .8); I.fold([at(-.4, 1), at(.4, 1)], -.4, l * .5, .9); if (turn > .62) I.sh([at(.1, -.2), at(.7, -.2), at(.7, 1.2), at(.2, 1.2)], -.26, .8); else I.fold([at(-.12, .25), at(-.14, .6)], .1, wd * .3); if (turn < .3) I.fold([at(-.3, .3 + turn), at(.3, .4 + turn)], -.16, .9); I.cut(SKIN, { flat: .1, grit: 1.2 });
    }
  }

  /* ------------------------------------------------------------------ the smile. The outside of it never moves: when she talks it is only what is inside it that does */
  /* l, r: the corners. y: the middle of the seam. up, lo: how thick. gap: how far open. n: teeth */
  function smile(I, st, e, o, face) {
    const { l, r, y, up, lo, gap, n } = o, N = 44, sag = t => Math.pow(Math.sin(Math.PI * t), o.pow || .7), m = t => lerp(l[1], r[1], t) + (y - lerp(l[1], r[1], .45)) * sag(t) + (st > 1 ? .5 : .3) * bell((t - .45) / .08) + (vnoise(t * 12, st, 5) - .5) * (st > 1 ? .9 : .5) + (st > 1 ? (vnoise(t * 5, 2, 9) - .5) * 3.4 * sag(t) : 0), X = t => lerp(l[0], r[0], t), thin = (t, q) => st > 1 ? .55 + .9 * vnoise(t * 6, q, 4) : 1, fat = t => Math.pow(Math.sin(Math.PI * t), .55), hole = t => gap * Math.pow(clamp(Math.sin(Math.PI * t) * 1.35 - .3), .5);
    if (I.small) { I.line(run(10, t => [X(t), m(t)]), 1.4, K, { keep: 1 }); if (st > 1) for (const [q, d] of [[l, 1], [r, -1]]) { const p = I.P([q[0] + d * 3, q[1]]); I.px(p[0], p[1], R); I.px(p[0] + d, p[1] + 2, R); I.px(p[0] + d, p[1] + 1, R); I.px(p[0], p[1] - 1, R); } return; }
    const top = run(N, t => [X(t), m(t) - up * fat(t) * thin(t, 1) + .9 * bell((t - .44) / .05) * fat(t)]), bot = run(N, t => [X(t), m(t) + lo * fat(t) * thin(t, 6)]), a = run(N, t => [X(t), m(t) - hole(t) * .34]), b = run(N, t => [X(t), m(t) + hole(t) * .66]), near = [[X(.55), y - 14], [r[0] + 9, y - 22], [r[0] + 9, y + 16], [X(.7), y + 16]]; I.ink = true; const no = I.no;
    if (gap > .3) { const q = I.fill(a.concat(b.slice().reverse()), K); if (gap > 2.4 && n) teeth(I, t => [X(t), m(t) + gap * .5], Math.round(n * .8), () => gap * .5, 1, t => .5 - .3 * t, 21, q, [.2, .8]); teeth(I, t => [X(t), m(t) - gap * .34 + Math.min(gap * .72, 3.2)], n, () => 3.4, -1, t => .86 - .34 * smooth(.45, .9, t) - .3 * smooth(.25, .05, t), 11, q, [.12, .88]); I.bleed(a, 1, K, { k: .8, in: q }); }
    const U = I.begin(I.shape(top.concat(a.slice().reverse())), .5); I.fold(a, -.24, 1.8); I.sh(near, -.2, 5); I.fold(top.slice(4, 24), .2, 1.4); I.cut(SKIN, { flat: .1 }); const L = I.begin(I.shape(b.concat(bot.slice().reverse())), .66); I.sh(near, -.3, 6); I.fold(bot, -.26, 1.6); I.fold(b, -.2, 1); I.fold(run(8, t => { const q = .2 + .34 * t; return [X(q), m(q) + (lo + hole(q) * .66) * .5]; }), .15, 1.5); I.cut(SKIN, { flat: .1 });
    /* stretched past what the skin of a lip will do: it has gone in fine lines across, some of them through */
    for (let k = 0; k < 46; k++) { const i = Math.round((.05 + .9 * (k + hash(k, 1, st)) / 46) * N), h = hash(k, 2, st), lower = k % 3, p = lower ? b[i] : a[i], q = lower ? bot[i] : top[i], z = .2 + .8 * h * h; I.line([p, [lerp(p[0], q[0], z * .5) + (h - .5) * .7, lerp(p[1], q[1], z * .5)], [q[0] + (h - .5) * .8, lerp(p[1], q[1], z)]], [.9, .7 + .3 * h, .2], h > .45 ? K : st > 1 && h > .3 ? R : G, { in: lower ? L : U }); }
    I.line(a, [1.2, 2.2, 1.8], K, { rough: 1.2 }); if (gap > .3) I.line(b.slice(4, -4), [.4, 1.1, .8], K); I.ink = false; I.line(bot.slice(5, -5), [0, 1.8, .4], K); I.line(top.slice(3, -3), [0, .8, 0], K); I.no = no + 400;
    /* squeezed white along the edge */
    I.bleed(top.slice(4, 26).map(([x, y]) => [x, y - 1]), 1.5, B, { k: .5, on: [M] }); I.bleed(bot.slice(8, 24).map(([x, y]) => [x, y + 1.4]), 1.2, B, { k: .3, on: [M] });
  }
  /* a corner of the mouth that has started to go. What comes out of it is thin and has been wiped, and dries dark. p: the way it is tearing, from the lip out */
  function seep(I, p, w, sd, face, top = .62) {
    const q = KD.curve(p).map(I.P), n = q.length - 1, s = I.s, F = w * 2 * s; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of q) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
    for (let y = Math.max(0, c - F | 0); y <= Math.min(I.h - 1, d + F); y++) for (let x = Math.max(0, a - F | 0); x <= Math.min(I.w - 1, b + F); x++) { const i = y * I.w + x; if (!face.m[i] || I.d[i] === K) continue; let g = 1e9, t = 0; for (let k = 0; k <= n; k++) { const e = (x - q[k][0]) ** 2 + (y - q[k][1]) ** 2; if (e < g) { g = e; t = k / n; } } g = Math.sqrt(g) / s; const u = x / s, v = y / s, r = w * (.35 + 1.5 * vnoise(u * .55, v * .4, sd)) * (1 - .55 * t), z = 1 - g / r; if (z <= 0) continue; const m = vnoise(u * 1.7, v * 1.3, sd + 3), f = by(I, x, y), k = Math.pow(z, 1.2) * clamp((m - .3) * 2.6) * (1 - .35 * t); if (f < Math.min(top, k)) I.d[i] = R; else if (g < .5 && by(I, x + 3, y + 5) < .5 * z) I.d[i] = K; }
  }
  function split(I, p, w, sd, face) {
    if (I.small) return; const c = KD.curve(p), n = c.length - 1, d = c[n][0] > c[0][0] ? 1 : -1, s = c[Math.round(n * .2)], r = [s, [s[0] - d * 2.4, s[1] + 4], [s[0] - d * 5.4, s[1] + 9], [s[0] - d * 9.6, s[1] + 14]]; seep(I, p, w * 2.4, sd, face); seep(I, r, w * 1.3, sd + 4, face, .7);
    I.line(r, [1.6, 1, .5], R, { rough: 1.7, in: face });
    /* the split goes on from the lip, thin, and forks where the skin gave twice */
    I.ink = true; I.line(c, [w * 1.7, w * 1.1, .2], K, { rough: 1.8, in: face }); for (const [z, u, l] of [[.3, 1, 2.2], [.55, -1, 3], [.8, 1, 1.8]]) { const q = c[Math.round(n * z)], h = hash(z * 10 | 0, sd, 4); I.line([q, [q[0] + d * (.6 + h * .6), q[1] + u * l * .4], [q[0] + d * (.8 + h * 1.4), q[1] + u * l]], [1, .6, .2], K, { rough: 1.6, in: face }); } I.ink = false;
  }

  /* ------------------------------------------------------------------ the end of it: the skin has let go of the smile and rolled back off the gums */
  const UP = [[-43, 20.6], [-39, 23.4], [-32, 24], [-24, 27.2], [-13, 28.4], [-4, 26.8], [7, 28.6], [17, 25.6], [26, 25.4], [34, 20.8], [40.6, 19], [46.4, 14.4]], DN = [[-43, 20.6], [-44.6, 28], [-40.6, 38.4], [-32, 44.8], [-21, 50.8], [-9, 50.6], [3, 53.6], [16, 50.2], [27, 49], [36.6, 41], [43, 32], [47.4, 22], [46.4, 14.4]];
  /* the edge of the skin all the way round, f(i) units outside it */
  const RN = 90, ring = (() => { const u = along(UP), d = along(DN), c = []; for (let i = 0; i <= RN; i++) c.push(u(i / RN)); for (let i = RN - 1; i > 0; i--) c.push(d(i / RN)); const L = c.length; return f => c.map(([x, y], i) => { const a = c[(i + L - 2) % L], b = c[(i + 2) % L], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, k = f(i); return [x + ty / l * k, y - tx / l * k]; }); })();
  const rucks = I => { for (const [q, a, r] of [[5.4, .16, 1.8], [7.6, -.36, 1.9], [10.4, .14, 2], [13, -.3, 1.8], [16, .1, 2], [18.4, -.2, 1.7]]) { const p = ring(i => q + 3.4 * vnoise(i * .1, q, 4) - 1.4); if (q < 13) I.fold(p.slice(RN + 12 + q * 2 | 0, RN * 2 - 10 - q * 2 | 0), a, r); I.fold(p.slice(2, 34 - q * .7 | 0), a, r); I.fold(p.slice(58 + q * .6 | 0, 88), a, r); } };
  function peel(I, e, face) {
    const u = along(UP), d = along(DN), at = k => t => { const a = u(t), b = d(t); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }, open = clamp(e.mo || 0), P = UP.concat(DN.slice(1, -1).reverse()), bite = at(.52);
    if (I.small) { const S = I.fill(P, K); I.fill(S, R, { k: .62 }); const T = I.fill(run(12, t => at(.24)(.06 + .88 * t)).concat(run(12, t => at(.82)(.94 - .88 * t))), M, { in: S }); I.fill(T, B, { fade: [38, 20, -14, 36], k: .8 }); I.line(run(12, bite), 1, K, { in: S, keep: 1 }); for (let k = 1; k < 9; k++) I.line([at(.3)(k / 9), at(.74)(k / 9)], 1, k % 2 ? K : M, { in: S, keep: 1, px: 1 }); I.edge(S, 1.2, K, { keep: 1 }); return; }
    const no = I.no, lit = t => .84 - .42 * smooth(.45, .96, t) - .34 * smooth(.24, .03, t), H = t => 1.9 + 5 * Math.pow(Math.sin(Math.PI * t), .8), drop = t => open * 3.6 * Math.pow(Math.sin(Math.PI * t), .6), lowB = t => { const [x, y] = bite(t); return [x, y + drop(t) + .1]; };
    /* gums. Dried brown for the most part; wet where the breath gets at them. They stand up between the roots and draw back over them */
    const gum = I.begin(I.shape(P), .5), roots = [[23, .1, 12], [25, .92, 31]]; I.fold(run(20, u), -.4, 3.2); I.fold(run(20, d), -.4, 3); I.sh([[14, 0], [60, 0], [60, 60], [26, 60]], -.14, 8); I.sh(el(-41, 24, 8, 12), -.3, 4); I.sh(el(43, 20, 9, 14), -.36, 5);
    for (const [n, z, q] of roots) for (let k = 0; k < n; k++) { const t = .05 + .9 * (k + .8 * hash(k, q, 1)) / n, v = z < .5 ? 1 : -1; I.fold([at(z - v * .06)(t), at(z + v * .16)(t + .004)], .12 + .2 * hash(k, q, 2), 1.4); I.fold([at(z - v * .02)(t + .02), at(z + v * .2)(t + .02)], -.3 * hash(k, q, 3), .8); } I.cut([K, K, R, R], { flat: .1, grit: 1.6 });
    for (let y = gum.y0; y <= gum.y1; y++) for (let x = gum.x0; x <= gum.x1; x++) { const i = y * I.w + x; if (!gum.m[i] || I.d[i] !== R) continue; const a = x / I.s, b = y / I.s, w = vnoise(a * .17, b * .3, 5) + (vnoise(a * .8, b * .7, 6) - .5) * .5, m = vnoise(a * .4, b * .5, 8); if (by(I, x, y) < smooth(.6, .86, w) * .9) I.d[i] = A; else if (m < .3 && by(I, x + 3, y) < .3) I.d[i] = G; }
    if (open) { const q = I.fill(run(24, t => { const [x, y] = bite(t); return [x, y - 1.6]; }).concat(run(24, t => { const [x, y] = lowB(1 - t); return [x, y + 1.4]; })), K, { in: gum }); I.bleed([[-14, 44.6], [0, 45.4], [14, 43.6]], 2, R, { in: q, k: .6 }); }
    /* two rows where there is room for one, and some that came through late, higher up */
    I.ink = true; teeth(I, t => { const [x, y] = lowB(t); return [x, y + H(t) * .74]; }, 8, t => 3, 1, t => lit(t) - .26, 52, gum, [.2, .86]); teeth(I, lowB, 24, t => H(t) * .84, 1, t => lit(t) - .1, 31, gum); I.bleed(run(20, bite), 1.5, K, { k: .4, in: gum, up: .1 }); teeth(I, t => { const [x, y] = bite(t); return [x, y - H(t) * .74]; }, 7, t => 3.4, -1, t => lit(t) - .2, 44, gum, [.16, .84]); teeth(I, bite, 22, H, -1, lit, 12, gum); I.line(run(30, t => { const [x, y] = bite(t); return [x, y + .2 + (vnoise(t * 22, 3, 3) - .5) * 1.4]; }), [.4, .9, .6], K, { in: gum, rough: 2.6 });
    /* wet: a few small uneven lights, none of them in a row */
    for (let k = 0; k < 15; k++) { const t = .12 + .7 * hash(k, 1, 77), z = k % 2 ? .07 + .1 * hash(k, 2, 77) : .84 + .1 * hash(k, 2, 77), a = at(z)(t), b = at(z + .02)(t + .004 + .022 * hash(k, 3, 77)); I.line([a, b], [.3, .5 + .7 * hash(k, 4, 77), .2], B, { in: gum, over: [R, A] }); }
    /* where the skin stops. It is ragged, thick where it has rolled and thin where it has torn, and the inside of it is raw */
    const N = RN, L = N * 2, off = ring, th = i => .7 + 5 * Math.pow(vnoise(i * .13, 3, 8), 1.7) + 1.3 * vnoise(i * .5, 5, 8) + 1.4 * bell((i - N) / 8) + 1.2 * bell(Math.min(i, L - i) / 8);
    const lip = off(i => th(i)), inn = off(i => .5 - 2.6 * Math.pow(vnoise(i * .29, 7, 8), 1.6) - 1.2 * vnoise(i * .9, 2, 8)), band = I.shape(lip.concat([lip[0]], [inn[0]], inn.slice().reverse())); I.begin(band, .56); const seg = (p, a, b) => run(24, t => p[Math.round(lerp(a, b, t)) % L]);
    for (let k = 0; k < 9; k++) { const a = k * 20 + 6 * hash(k, 1, 6), b = a + 12 + 12 * hash(k, 2, 6), h = hash(k, 3, 6); I.fold(seg(off(i => th(i) * .66), a, b), .1 + .16 * h, 1 + h); I.fold(seg(off(i => th(i) * .2), a + 4, b + 3), -.36, 1.3, h > .6 ? .9 : 0); I.fold(seg(lip, a, b), -.3 * hash(k, 4, 6), 1.2); } I.sh([[20, 0], [70, 0], [70, 70], [24, 70]], -.2, 8); I.cut(SKIN, { flat: .08, fine: .5 });
    I.line(inn.concat([inn[0]]), [1.2, 1.5, 1.2], K, { rough: 3 }); for (let k = 0; k < 20; k++) { const i = Math.round((k + hash(k, 3, 3)) / 20 * L) % L, h = hash(k, 4, 3), p = inn[i], q = lip[i]; I.line([p, [lerp(p[0], q[0], .2) + (h - .5) * 1.6, lerp(p[1], q[1], .2)], [lerp(p[0], q[0], .2 + .5 * h), lerp(p[1], q[1], .2 + .5 * h)]], [1.8, 1, .2], K, { in: band, rough: 2 }); }
    /* threads of it that have not let go yet */
    for (const [i, l, x, w] of [[16, 5.4, 1.4, 1.6], [57, 6.4, -2, 2], [71, 4, -1.4, 1.2], [109, 5, 1.6, 1.5], [152, 6, -2, 1.9]]) { const p = lip[i], c = [x * 4, 39], n = Math.hypot(c[0] - p[0], c[1] - p[1]), ux = (c[0] - p[0]) / n, uy = (c[1] - p[1]) / n, q = z => [p[0] + ux * z + x * z / 9, p[1] + uy * z], a = q(0), b = q(l * .5), z = q(l + 2), S = I.begin(I.shape([[a[0] - uy * w * 1.8, a[1] + ux * w * 1.8], [b[0] - uy * w * .7, b[1] + ux * w * .7], z, [b[0] + uy * w * .7, b[1] - ux * w * .7], [a[0] + uy * w * 1.8, a[1] - ux * w * 1.8]], face), .56); I.fold([[a[0] + uy * w, a[1] - ux * w], [b[0] + uy * w * .6, b[1] - ux * w * .6], z], -.4, 1); I.cut(SKIN, { flat: .1 }); } I.ink = false;
    for (const [i, l, r] of [[1, 6, 2.6], [82, 9, 2.8], [146, 10, 1.8]]) seep(I, run(6, t => lip[(i + Math.round(t * l)) % L]), r, i, face, .5); I.no = no + 900;
  }

  D.people.diane = {
    /* the sheet: look, eyes x, eyes y, scale, for each stage, in a 240 cell */
    sheet: [['soft', 118, 92, 1.2], ['tight', 118, 92, 1.2], ['cold', 118, 94, 1.2], ['soft', 114, 98, 1.24]],
    /* per stage: how the head leans, how far the shoulders ride up toward it (units), and how each is pulled out of shape. Hers does
       not lean. It goes up: the neck pays out and the head sits smaller and higher on the end of it */
    tilt: [0, 0, 0, 0], up: [0, 0, -1, 3], head: [null, null, (x, y) => [x, y - 4], (x, y) => [x * .86, y * .82 - 17]], body: [null, null, null, null], sink: [0, 0, 0, 0],
    ex: { soft: { op: .7, br: [-2.2, -1, .6], c: -.6, gx: -.1, tilt: 0 }, away: { op: .56, br: [-1, 0, 1], c: 1.6, gx: -1.15, gy: .4, tilt: -4 }, tight: { op: .6, br: [1.8, .6, .2], c: 1.8, thin: .5, gx: .05, fur: 1, tilt: -1 }, cold: { op: .58, br: [3.2, 1, -.8], c: 2.4, thin: .42, gx: .16, fur: 1, tilt: 2, pup: .8 } },
    draw(I, st, e, H, BODY) { e.id = Object.keys(this.ex).find(k => this.ex[k].gx === e.gx); return st ? this.gone(I, st, e, H, BODY) : this.well(I, e, H, BODY); },
    /* the far side of the hair goes under into the dark. Nothing below the chin does */
    late(I, st, e, H, BODY, o) { if (!I.hi) return; const s = o.s; I.sink(8.5 * s * [1, 1, .8, .3][st], (x, y) => { const u = (x - o.x) / s, v = (y - o.y) / s; return lerp(.22, 1.25, smooth(-24, 34, u)) * smooth(56, 40, v); }); },
    /* nothing wrong with her */
    well(I, e, H, BODY) {
      H(); I.fill([[-38, -34], [-46, 0], [-46, 34], [-36, 48], [0, 58], [40, 56], [54, 42], [57, 6], [50, -34], [20, -60], [-20, -58]], K);
      BODY(); behindNeck(I, 0); throat(I, [[8, 40], [-14, 46], [-16, 76], [-20, 96], [4, 107], [28, 100], [39, 82], [36, 60], [34, 36]], 0, { shade: [[8, 40], [42, 30], [48, 84], [26, 100], [12, 84]], chin: [[-20, 42], [44, 32], [44, 58], [20, 68], [2, 62], [-18, 60]], cords: [[[25, 60], [16, 78], [4, 92]], [[-10, 60], [-8, 82]]], collar: [[2, 96], [20, 90], [40, 76]] });
      clothes(I, 0); hands(I, 0, e);
      H(); const st = 0, px = -8, lo = 48, hC = [K, G, M, B], face = I.begin(I.shape([[-24, -50], [-32, -34], [-34, -20], [-31.5, -8], [-35, 5], [-34, 18], [-31, 30], [-25, 42], [-16, 51], [-6, 55.5], [5, 54], [18, 47], [29, 36], [36, 20], [39, 4], [40, -20], [34, -42], [10, -58]]), .68), f = { e1: [-20, 0, 17], e2: [12.5, 0, 20], n: [-4.5, -8, 24, 6], m: [-18, 8.5, 36], chin: 55, fur: [[[-25, -24], [-10, -26], [6, -24]], [[-22, -29.4], [-8, -31], [8, -29]]] };
      I.sh([[25, -62], [28, -34], [24, -16], [28, -4], [31, 8], [23, 18], [15, 26], [14, 38], [9, 47], [2, 60], [60, 60], [60, -62]], -.34, 5); I.sh([[36, -60], [35, -10], [38, 10], [32, 26], [18, 42], [8, 51], [8, 64], [64, 62], [64, -60]], I.small ? -.14 : -.36, 7); I.sh([[-30, -40], [-31, -16], [-22, -11], [-8, -12], [6, -14], [15, -20], [16, -34], [6, -48], [-14, -50]], .24, 9); I.sh([[-46, 6], [-27, 9], [-17, 12], [-15, 18], [-21, 26], [-32, 27], [-46, 22]], .2, 5); I.sh(el(17, 13.4, 9, 3.4, -.1), .18, 3); I.sh(el(-28, 44, 6, 9, -.6), -.12, 4); I.sh([[-50, -70], [-50, 10], [-34, 8], [-29, -8], [-26, -28], [-17, -42], [-4, -48], [10, -44], [20, -34], [26, -20], [44, -16], [44, -80]], -.3, 5); mould(I, f, st, e); skin(I, face, f, st);
      I.line([[-10.5, -2], [-11.2, 6], [-13.4, 15]], [0, 1, 1], G); if (!I.hi) { I.line([[-13.6, 16], [-15, 20], [-13, 23.4], [-9.6, 22.8]], [1, 1.6, 1.2], K); I.line([[-9.6, 24.6], [-6.4, 23.4]], 1.8, K); I.line([[-1.8, 24.2], [2.6, 23]], 2.2, K); I.line([[3.4, 15], [6, 19], [4.6, 23.4]], [.5, 1.5, 1], K); } I.line([[-7.4, 27], [-7.8, 31]], .8, G);
      I.line([[6.4, 21.6], [11, 28], [13.6, 35]], [.7, 1.1, .3], K, { in: face }); I.line([[-17, 24], [-21, 29], [-22, 34]], [.5, .9, 0], K, { in: face }); if (e.fur) { I.line([[-6.4, -16], [-7.2, -8]], 1.3, K); I.line([[-1.4, -17], [-1.8, -9]], 1.1, K); } for (let k = 0; k < 2; k++) I.line([[-22 + k * 2, -24 - k * 4.4], [-8, -25.6 - k * 4.6], [7 - k, -24 - k * 4.2]], [0, .9, 0], G, { in: face });
      const b = e.br; eye(I, { x: -20, y: 0, w: 16.5, side: -1, open: e.op, hood: .5, e, st }); eye(I, { x: 12.5, y: 0, w: 20, side: 1, open: e.op * .97, hood: .7, e, st }); brow(I, [[-10, -11 + b[0]], [-18, -14.4 + b[1]], [-26, -14 + b[1]], [-31, -9.6 + b[2]]], 2.6, 16, 1); brow(I, [[1, -11.4 + b[0]], [10, -15 + b[1]], [20, -14.6 + b[1]], [27.4, -9.4 + b[2]]], 2.8, 18, 2); mouth(I, { x0: -18, x1: 8.5, y: 36, e, st, full: e.thin || .8 }, face);
      I.trace(face.p.slice(0, Math.floor(face.p.length * .72)), [1.3, 2.4, 1.6], K);
      /* hair, parted on her right */
      const L = { base: .56, clump: .5, shine: .42, at: .33, wd: .13, under: .4, low: .2 }; mass(I, [[px + 1, -62], [-26, -51], [-36, -26], [-37, 4], [-32, 32], [-34, lo]], [[px, -64], [-36, -60], [-49, -30], [-51, 4], [-49, 32], [-39, lo + 5]], 24, hC, 3, L, st); mass(I, [[px, -62], [15, -52], [29, -34], [34, -8], [34, 18], [35, 40], [28, lo + 2]], [[px, -67], [24, -70], [50, -48], [60, -14], [61, 18], [59, 40], [44, lo + 8]], 40, hC, 5, { ...L, base: L.base - .08, at: .28 }, st);
      I.line([[px, -66], [px + 1, -57], [px - 1, -50]], [1.8, 1.6, .4], K); loose(I, [[[px, -62], [-22, -50], [-29, -30], [-31, -6]], [[px + 2, -62], [18, -50], [25, -28], [26, -2]], [[px + 1, -62], [12, -50], [19, -32], [17, -14]], [[px, -62], [-14, -52], [-20, -38], [-22, -22]]], 2, st, K, hC[2]); loose(I, [[[-38, 20], [-41, 34], [-40, 46], [-44, 56]], [[46, 24], [50, 38], [48, 50], [54, 60]], [[36, 20], [38, 34], [33, 48], [36, 58]]], 3, 1, K, hC[1]);
    },
    gone(I, st, e, H, BODY) {
      const S3 = st > 2, px = -8, hC = st > 1 ? [K, G, M, M] : [K, G, M, B];
      H(); I.fill(S3 ? [[-38, -34], [-46, 0], [-52, 30], [-42, 46], [0, 54], [46, 50], [60, 38], [60, 6], [50, -34], [20, -60], [-20, -58]] : [[-38, -34], [-46, 0], [-46, 34], [-36, 48], [0, 54], [40, 54], [54, 42], [57, 6], [50, -34], [20, -60], [-20, -58]], K);
      BODY(); behindNeck(I, st); if (!S3) neck(I, st); clothes(I, st); if (S3) wax(I); hands(I, st, e);

      /* face. The top half is still hers. The bottom half is being pulled out sideways */
      H(); const face = I.begin(I.shape([[-24, -50], [-32, -34], [-34, -20], [-31.5, -8], ...[, [[-35, 5], [-34, 18], [-32, 30], [-26, 41], [-16, 50], [-6, 54], [5, 52.6], [18, 46], [30, 36], [36.6, 20], [39, 4]], [[-35.4, 4], [-38, 14], [-42, 22], [-43, 27.4], [-36, 32], [-29, 40], [-18, 49.4], [-6, 54.4], [5, 53], [18, 46], [29, 37], [37, 31.6], [45, 26.6], [45, 20], [41, 12], [39.6, 2]], [[-36, 2], [-43, 9], [-49, 18], [-50, 29], [-46, 42], [-34, 53], [-18, 60], [-2, 62.6], [13, 61.4], [29, 55.6], [44, 45], [53, 31], [54, 18], [50, 6], [42, -4]]][st], [40, -20], [34, -42], [10, -58]]), .68), f = { e1: [-20, 0, 17], e2: [12.5, 0, 20], n: [[-4.5, -8, 24, 6], [-4.5, -8, 23.6, 6.4], [-4.5, -7.4, 21, 7.8]][st - 1], m: [[-28, 21, 36], [-31, 30, 37], [-32, 32, 38]][st - 1], chin: 55, hollow: 0, fur: [[[-25, -24], [-10, -26.6], [6, -24]], [[-22, -29.4], [-8, -32], [8, -29]], [[-18, -35], [-6, -37.4], [6, -35]], ...(st > 1 ? [[[-14, -40], [-5, -42], [5, -40]]] : [])] };
      I.sh([[25, -62], [28, -34], [24, -16], [28, -4], [31, 8], [23, 18], [15, 26], [14, 38], [9, 47], [2, 60], [60, 60], [60, -62]], -.34, 5); I.sh([[36, -60], [35, -10], [38, 10], [32, 26], [18, 42], [8, 51], [8, 64], [64, 62], [64, -60]], I.small ? -.14 : S3 ? -.2 : -.36, 7); I.sh([[-30, -40], [-31, -16], [-22, -11], [-8, -12], [6, -14], [15, -20], [16, -34], [6, -48], [-14, -50]], .24, 9); I.sh([[-50, -70], [-50, 10], [-34, 8], [-29, -8], [-26, -28], [-17, -42], [-4, -48], [10, -44], [20, -34], [26, -20], [44, -16], [44, -80]], -.3, 5);
      if (st < 2) { I.sh([[-46, 6], [-27, 9], [-17, 12], [-15, 18], [-21, 26], [-32, 27], [-46, 22]], .2, 5); I.sh(el(17, 13.4, 9, 3.4, -.1), .18, 3); /* the muscle at each corner, clenched */ for (const [x, s] of [[-29, -1], [22.4, 1]]) { I.sh(el(x + s, 34.6, 2.6, 4), .16, 2); I.fold([[x - s * .4, 29], [x + s * 3.4, 35], [x + s * .4, 42]], -.4, 2.4); } I.fold([[-14, 44], [-4, 46], [6, 43.6]], -.26, 3); I.sh(el(-5, 49.6, 6, 2.6), .14, 2); }
      else { const k = S3 ? 1.12 : 1, y = S3 ? -6 : 0; /* cheeks: shoved up and out of the way, in a heap beside each corner */
        I.sh([[-41 * k, 8], [-30, 8], [-20, 13], [-20, 19], [-29, 24 + y], [-41 * k, 22 + y]], .17, 5); I.sh([[13, 13], [24, 9], [40 * k, 7], [42 * k, 17 + y], [30, 23 + y], [18, 21]], .17, 5); I.fold([[-14.6, 20], [-23, 26 + y * .3], [-34, 24.6 + y]], -.4, 2.8); I.fold([[5, 21], [17, 26 + y * .3], [35, 21.6 + y]], -.44, 3); I.fold([[-15, 13], [-24, 16], [-37, 11]], -.26, 2); I.fold([[9, 14.6], [22, 14.6], [38, 8]], -.3, 2.2);
        for (const [x, s] of [[-38 * k, -1], [39 * k, 1]]) for (let q = 0; q < 3; q++) I.fold([[x - s * q * 3.4, 15 + y - q * 1.4], [x + s * (2.6 - q * 2), 24 + y], [x - s * (2 + q * 3), 34 + y * .4 + q * 2]], -.3 + q * .05, 1.7); if (S3) rucks(I); else { I.fold([[-22, 46], [-5, 49], [16, 44]], -.26, 2.4); I.sh(el(-6, 51, 7, 2), .16, 2); } }
      mould(I, f, st, e); skin(I, face, f, st);
      I.line([[-10.5, -2], [-11.2, 6], [-13.4, 15]], [0, 1, 1], G); if (!I.hi) { I.line([[-13.6, 16], [-15, 20], [-13, 23.4], [-9.6, 22.8]], [1, 1.6, 1.2], K); I.line([[-9.6, 24.6], [-6.4, 23.4]], 1.8, K); I.line([[-1.8, 24.2], [2.6, 23]], 2.2, K); I.line([[3.4, 15], [6, 19], [4.6, 23.4]], [.5, 1.5, 1], K); }
      /* the skin over the cheekbones, drawn tight toward the corners */ if (st > 1 && I.hi) for (const [x, y, d] of [[-37, 25, 1], [39, 22, -1]]) for (let k = 0; k < 6; k++) { const a = -1.5 + k * .22 + .3 * hash(k, d + 2, 8), l = 5 + 14 * hash(k, d + 2, 5), h = hash(k, d + 2, 6); I.line([[x + d * (3 + 2 * h) * Math.cos(a), y + 5 * Math.sin(a)], [x + d * l * .6 * Math.cos(a) + h, y + l * .6 * Math.sin(a)], [x + d * l * Math.cos(a + .12), y + l * Math.sin(a + .12)]], [.1, .25 + .5 * h, 0], K, { in: face, soft: 1 }); }
      if (e.fur) { I.line([[-6.4, -16], [-7.2, -9]], 1, K); I.line([[-1.4, -17], [-1.8, -10]], .8, K); } for (let k = 0; k < 3; k++) I.line([[-22 + k * 2, -25 - k * 4.8], [-8, -27.4 - k * 5], [7 - k, -25 - k * 4.6]], [0, .9, 0], G, { in: face });
      const b = e.br.map(v => v * .45), d = [, -3.4, -4.4, -5][st], z = [, .3, 1, 2][st]; stare(I, st, e, -20, 0, 16.6 + z, -1); stare(I, st, e, 12.5, 0, 20 + z, 1); brow(I, [[-9.6, -13.6 + b[0] + d], [-17, -16.4 + b[1] + d], [-25, -14.8 + b[1] + d], [-31, -9 + b[2] + d * .6]], 2.6, 16, 1); brow(I, [[.4, -14 + b[0] + d], [9, -17 + b[1] + d], [19, -15.2 + b[1] + d], [27.6, -8.6 + b[2] + d * .6]], 2.8, 18, 2);
      const mo = clamp(e.mo || 0), c = (e.c || 0) * .35; if (st < 2) smile(I, st, e, { l: [-27.6, 35.4 + c], r: [20.4, 34 + c], y: 35.6, up: 1.8, lo: 2.6, gap: mo * 2.8, n: 13, pow: 1 }, face); else if (!S3) { smile(I, st, e, { l: [-38, 29.4], r: [40, 24.6], y: 36.8, up: 3, lo: 4.6, gap: 1 + mo * 3.6, n: 17, pow: .8 }, face); split(I, [[-33, 30.6], [-37, 28.8], [-39.6, 24.6], [-42, 22.6]], 1.5, 5, face); split(I, [[34, 27.6], [38.4, 25.4], [41, 20], [44.6, 17.4]], 1.6, 8, face); } else peel(I, e, face);
      I.trace(face.p.slice(0, Math.floor(face.p.length * .72)), [1.3, 2.4, 1.6], K);
      /* hair, parted on her right, brushed, every day. It hangs outside whatever the jaw is doing */
      const w = [, 0, 5, 12][st], lo = 48, L = { base: st > 1 ? .5 : .56, clump: .5, shine: .42, at: .33, wd: .13, under: .4, low: .2 }; mass(I, [[px + 1, -62], [-26, -51], [-36, -26], [-37 - w * .4, 4], [-32 - w * .95, 26], [-34 - w * .8, lo]], [[px, -64], [-36, -60], [-49, -30], [-51 - w * .4, 4], [-49 - w * .95, 30], [-39 - w * .9, lo + 5]], 24, hC, 3, L, st); mass(I, [[px, -62], [15, -52], [29, -34], [34 + w * .3, -8], [35 + w * .95, 16], [35 + w, 38], [28 + w * 1.1, lo + 2]], [[px, -67], [24, -70], [50, -48], [60 + w * .2, -14], [61 + w * .7, 18], [59 + w * .8, 40], [44 + w, lo + 8]], 40, hC, 5, { ...L, base: L.base - .08, at: .28 }, st);
      I.line([[px, -66], [px + 1, -57], [px - 1, -50]], [1.8, 1.6, .4], K); loose(I, [[[px, -62], [-22, -50], [-29, -30], [-31, -6]], [[px + 2, -62], [18, -50], [25, -28], [28, -2]]], 2, 0, K, hC[2]);
    }
  };
})();
