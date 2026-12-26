/* KEEP IT DOWN :: people/me.js */
(function () {
  const KD = globalThis.KD, D = KD.draw, { clamp, lerp, hash, smooth, vnoise, K, B, G, M, R, A, SKIN, DT, bell, el, mould, skin, hatch, eye, brow, mouth, mass, loose, wear, crease, throat, HL, push, meat, smear, bead, chill, by } = D.kit;
  /* what a tone is worth with the warmth taken out of the skin: ink, sage, bone and nothing between them */
  const COLD = [K, G, B], TONE = [0, 1, .5, .66, .22, .4], dith = (I, x, y, t) => { const u = clamp(t) * 2, s = Math.min(1, u | 0); return u - s > by(I, x, y) * .92 + .04 ? COLD[s + 1] : COLD[s]; };
  /* where a pixel of the board is, in head units, before anything pulled it out of shape */
  const where = I => { const b = I.bend; I.bend = null; const o = I.P([0, 0]), a = I.P([1, 0]), c = I.P([0, 1]); I.bend = b; const ax = a[0] - o[0], ay = a[1] - o[1], cx = c[0] - o[0], cy = c[1] - o[1], q = ax * cy - ay * cx; return (x, y) => [((x - o[0]) * cy - (y - o[1]) * cx) / q, ((y - o[1]) * ax - (x - o[0]) * ay) / q]; };
  /* a thumb over wet pencil. k(u, v): how hard, 0..1; the picture under it is averaged over up to `far` units and put down again in the
     same dither. tone(t, u, v, red) -> [t, red] can push what comes out lighter or darker; all: even where nobody rubbed */
  function rub(I, S, far, k, tone, all) {
    const { w, h, d } = I, at = where(I), W = w + 1, sum = a => { const o = new Float64Array(W * (h + 1)); for (let y = 0; y < h; y++) { let r = 0; for (let x = 0; x < w; x++) { r += a[y * w + x]; o[(y + 1) * W + x + 1] = o[y * W + x + 1] + r; } } return o; };
    const m = new Float32Array(w * h), kk = new Float32Array(w * h); let t = new Float32Array(w * h), r = new Float32Array(w * h); for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!S.m[i] || d[i] === 255) continue; const c = d[i], [u, v] = at(x, y); m[i] = 1; t[i] = TONE[c]; r[i] = c === R || c === A ? 1 : 0; kk[i] = clamp(k(u, v)); }
    const N = sum(m); for (let pass = 0; pass < 3; pass++) { const T = sum(t), Q = sum(r), t2 = t.slice(), r2 = r.slice(); for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i] || kk[i] < .04) continue; const q = Math.max(2, far * I.s * kk[i] * (.8 + .4 * vnoise(x * .05, y * .05, 60 + pass))), a = Math.max(0, x - q * 1.25 | 0), b = Math.min(w, x + q * 1.25 + 1 | 0), c = Math.max(0, y - q * .8 | 0), e = Math.min(h, y + q * .8 + 1 | 0), box = z => z[e * W + b] - z[c * W + b] - z[e * W + a] + z[c * W + a], n = box(N); t2[i] = box(T) / n; r2[i] = box(Q) / n; } t = t2; r = r2; }
    for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!m[i] || (!all && hash(x, y, 51) > smooth(.03, .3, kk[i]))) continue; const [u, v] = at(x, y), g = (vnoise(u * .5 + v * .16, v * 1.5, 52) - .5) * .12 + (vnoise(x * .23, y * .23, 53) - .5) * .1, z = tone ? tone(t[i], u, v, r[i]) : [t[i], r[i]], c = dith(I, x, y, z[0] + g * smooth(0, .3, z[0])); d[i] = c !== B && by(I, x + 3, y + 5) < z[1] * (c === K ? .6 : 1) ? R : c; }
  }
  /* mustard that is left over from lines and lashes goes to whatever is next to it; left(u, v) is how much is still allowed to be warm */
  function cool(I, S, left) { const at = where(I), d = I.d; for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < I.w; x++) { const i = y * I.w + x; if (!S.m[i]) continue; if (d[i] === M) d[i] = by(I, x + 1, y + 6) < .32 ? B : G; if (left && d[i] === G) { const [u, v] = at(x, y); if (by(I, x + 3, y + 5) < left(u, v)) d[i] = M; } } }
  /* a wet lock lying flat on skin: a few hairs stuck together, wide where they leave the parting and down to one at the tip, and a little
     damp on the skin along it. Nothing solid: the skin shows between them */
  function lock(I, p, w, seed) {
    if (I.small) { I.line(p, [1.6, 1.6, .8], K, { keep: 1 }); return; } const n = Math.max(2, Math.round(w * 1.7)), m = p.length - 1; I.bleed(p.slice(1), w * .5 + 1.4, G, { k: .5, on: [M, B] }); I.ink = true;
    for (let k = 0; k < n; k++) { const j = n > 1 ? k / (n - 1) - .5 : 0, len = 1 - .4 * hash(k, seed, 3) * (k ? 1 : 0), q = []; for (let i = 0; i <= m; i++) { const t = i / m, a = p[Math.max(0, i - 1)], b = p[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = w * j * Math.sin(Math.PI * Math.min(1, .16 + t * .9)) + (hash(k * 7 + i, seed, 5) - .5) * w * .16; if (t > len + .01) break; q.push([p[i][0] - (b[1] - a[1]) / l * e, p[i][1] + (b[0] - a[0]) / l * e]); } if (q.length < 3) continue; const h = hash(k, seed, 8); I.line(q, [1.5, 1.5, .5], K, { rough: .4 }); if (h > .45) I.line(q.map(([x, y]) => [x + .45, y - .3]).slice(1, -1), [0, 1, 0], G, { rough: 1.2, over: [K, B] }); }
    I.ink = false;
  }
  /* coming apart: nothing is torn, there is just less and less of it. keep(u, v, x, y) 1 whole, 0 gone. It dims before it goes */
  function thin(I, keep, but) { const { w, h, d } = I, at = where(I); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i] === 255 || but && but[i]) continue; const [u, v] = at(x, y), z = keep(u, v); if (z < (I.small ? .4 : .03)) { d[i] = 255; continue; } const k = z + (vnoise(u * .11, v * .07, 61) - .5) * .5 + (vnoise(u * .4, v * .22, 62) - .5) * .22; if (k >= 1) continue; const q = hash(x, y, 63) * .5 + by(I, x, y) * .5; if (q > k * 1.25) d[i] = 255; else if (hash(x, y, 64) > k * 1.1 + .05) d[i] = K; } }

  /* how far the outline comes in, at the cheeks and at the temples. The hair further out hangs straighter */
  const pinch = (x, y, a, b) => { const s = Math.sign(x), q = Math.abs(x); return -s * (a * bell((q - 35 + .55 * Math.max(0, y - 27)) / 17) * bell((y - 27) / (y > 27 ? 27 : 16)) + b * bell((q - 37) / 13) * bell((y + 17) / 12)) * (1 - .75 * smooth(38, 54, q)); };

  /* ------------------------------------------------------------------ clothes: a jumper that is too big for her over a T-shirt. Wool, heavy, the shoulders of it
     halfway down her arms and the sleeves over her hands. It loses its colour when she does */
  const GM = KD.garment, WOOL = st => [[K, G, M, B], [K, G, G, M], COLD, COLD][st], TEE = st => st > 1 ? COLD : GM.LINEN, TJ = [[.62, .5], [.7, .56], [.56, .45], [.54, .42]];
  const BAND = [[-25, 74], [-31, 82], [-22, 99], [4, 111.5], [30, 98], [40, 80], [35, 71]], BACK = [[-32, 82], [-24, 74], [4, 69], [32, 71], [41, 81]];
  const behind = (I, st) => { /* the inside of it, behind her neck */ const c = GM.panel(I, [[-28, 80], [-20, 74], [4, 70], [30, 73], [40, 80], [30, 98], [4, 110], [-20, 98]], { C: WOOL(st), t: [.32, .3, .3, .3][st], mat: 'knit', seed: 20 }); c.sh([[-30, 74], [40, 74], [30, 92], [-20, 92]], -.08, 8); c.cut(); GM.strip(I, BACK, 9, { C: WOOL(st), t: [.38, .3, .33, .3][st], pitch: 2.6, dep: .8, cast: 0, seed: 21 }); };
  function clothes(I, st) {
    const all = [], X = m => (x, y, c) => [m < 0 ? 4 - x : 4 + x, y, c], C = WOOL(st);
    { const c = GM.panel(I, [[-25, 82, 1], [-16, 94], [4, 100.6], [24, 93], [33.6, 80, 1], [36, 116, 1], [-28, 116, 1]], { C: TEE(st), t: st > 1 ? .66 : .82, mat: 'cotton', cast: 1.4, seed: 22 }); c.fold([[-23, 84], [-15, 95.8], [4, 102.4], [23, 94.8], [32, 82]], 1, 1.5, { a: 1, b: 1, hard: 0 }); c.seam([[-22, 87], [-14, 99], [4, 105.4], [22, 97.8], [31, 86]], { pucker: .1 }); c.sh([[12, 80], [50, 70], [50, 120], [12, 120]], -.12, 6); all.push(c.cut()); }
    for (const m of [1, -1]) {
      const x = X(m), t = TJ[st][m < 0 ? 0 : 1], top = m < 0 ? BAND[1] : BAND[5];
      const c = GM.panel(I, [[top[0], top[1] + 2, 1], x(54, 95), x(76, 106), x(86, 146), x(88, 210, 1), [4 - m * 4, 210, 1], [4 - m * 4, 108, 1], m < 0 ? [-22, 97] : [30, 96]], { C, t, mat: 'knit', wear: st, seed: 24 + m });
      c.limb([4, 60], [4, 210], 92, 98, .45); c.dome(...x(36, 140), 34, 34, 6); c.pull(x(80, 158), [x(24, 132), x(24, 180)], 5, 1.8 + .2 * st, 4); c.pull(x(58, 97), [x(20, 142), x(46, 152)], 3, 1.6 + .2 * st, 4.4); c.fold([x(66, 101), x(62, 122), x(68, 150)], 1.6, 5); c.pull(m < 0 ? [-20, 104] : [28, 103], [x(4, 134), x(30, 152)], 3, 1.2, 4.6); all.push(c.cut());
      all.push(GM.hang(I, { top: x(68, 101), under: x(80, 162), out: x(101, 136), end: x(100, 220), r: 21, C, t, mat: 'knit', seed: 28 + m, st }));
    }
    all.push(GM.strip(I, BAND, 9.6, { C, t: TJ[st][0], pitch: 2.6, seed: 23, cast: 2.4, more: c => { c.sh([[10, 70], [60, 70], [60, 130], [14, 130]], -.1, 8); } })); return all;
  }
  /* she has hold of the neck of it. The sleeve comes up over the knuckles. In front of her hair, so it is drawn last */
  function hold(I, st) {
    const C = WOOL(st), was = I.d.slice(), t = TJ[st][0], S = [GM.hand(I, { at: [-19, 122], dir: -52, side: -1, pose: 'hold', view: 90, size: 62, C: st ? COLD : GM.SKIN, age: .3, t: st ? .04 : 0 }), GM.sleeve(I, { a: [-58, 172], b: [-18, 121], ra: 21, rb: 16, C, t, mat: 'knit', st, seed: 33, cuff: 'rib', cw: 11 })];
    for (let i = 0; i < was.length; i++) if (was[i] !== I.d[i] || S.some(s => s && s.m[i])) I.cloth[i] = I.d[i];
  }
  /* wool coming apart. The loops go first, a few threads are left hanging across, and those go too. keep(u, v) 1 whole, 0 gone */
  function ravel(I, W, keep) {
    const { w, h, d } = I, at = where(I); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!W[i] || d[i] === 255) continue; const [u, v] = at(x, y), k = keep(u, v) + (vnoise(u * .09, v * .07, 71) - .5) * .5; if (k >= 1) continue;
      const sag = 2.4 * Math.sin(u * .13 + 5 * vnoise(u * .03, v * .02, 72)) + 3 * vnoise(u * .06, 3, 73), row = (v + sag - 13 * smooth(30, 96, u) ** 2) / 3.6, n = Math.floor(row), th = !I.small && row - n < .2 && k > .05 + .75 * hash(n, 5, 74) - .25, q = hash(x, y, 63) * .3 + by(I, x, y) * .7; if (q < k * 1.1) { if (q > k * .72 && d[i] === B) d[i] = G; continue; } if (th) d[i] = vnoise(u * .2, n * 3, 75) > .3 ? G : K; else d[i] = q < k * 1.1 + .16 ? K : 255; }
  }

  D.people.me = {
    /* the sheet: look, eyes x, eyes y, scale, for each stage, in a 240 cell */
    sheet: ['neutral', 'neutral', 'neutral', 'wide'].map(ex => [ex, 118, 92, 1.2]),
    /* per stage: how the head leans, how far the shoulders ride up toward it (units), and how each is pulled out of shape */
    tilt: [0, 0, 0, 0], up: [0, 0, 0, 0], sink: [0, 0, 0, 0],
    /* the cheeks go in from both sides and take the hair with them; by the end the temples have gone too and what is left leans in on the middle */
    head: [null, null, (x, y) => [x + pinch(x, y, 10, 3), y], (x, y) => { const c = push(x, y, -3, 14, 24, 26); return [x + pinch(x, y, 10.5, 7) - (x + 3) * .1 * c, y - (y - 14) * .1 * c]; }], body: [null, null, null, null],
    lean: .8, ex: { neutral: { hand: [0, 0, 1, 0], op: .74, br: [-.6, 0, .4], c: 1.2, gx: .1, tilt: 1 }, down: { hand: [1, 1, 1, 1], op: .3, br: [-1.4, -.4, 1], c: 1.4, gx: -.1, gy: .9, tilt: 4 }, wide: { op: 1, br: [-3, -2.4, -.6], c: 1.6, gx: .2, pup: .72, thin: .7, tilt: -2 } },
    draw(I, st, e, H, BODY) {
      const g = 0, dk = st > 1, hC = dk ? [K, K, G, G] : st ? [K, G, G, G, M] : [K, G, G, M], px = -5;
      /* from the first time on her skin is cut without the mustard in it */
      let dim = 0; if (st) I.cut = (C, o) => { if (dim && !I.mute) I.T.v = I.T.v.map(v => v - dim); return KD.Ink.prototype.cut.call(I, C === SKIN ? COLD : C, o); };
      H(); I.fill([[-34, -44], [-46, -8], [-47, 40], [-49, 96], [-45, 150], [50, 150], [57, 96], [54, 30], [52, -20], [34, -58], [-10, -62]], K);
      BODY(); if (!I.bare) behind(I, st); const nk = throat(I, [[-14, 40], [-15, 74], [-24, 90], [2, 106], [34, 92], [32, 66], [33, 32]], st, { shade: [[8, 44], [42, 30], [44, 98], [16, 104], [10, 80]], chin: [[-20, 40], [42, 32], [42, 56], [18, 68], [0, 63], [-18, 58]], cords: [[[22, 60], [14, 80], [2, 96]], [[-18, 92], [-6, 93], [0, 98]], [[-9, 58], [-7, 80]]], collar: [[4, 102], [18, 96], [34, 80]] });
      if (!I.bare) { if (st) this.nape(I, st, nk); const l = clothes(I, st); I.no = I.small ? 10 : 17; I.cloth = I.d.map((c, i) => l.some(S => S.m[i]) ? c : 255); }
      H(); const face = I.begin(I.shape([[-24, -52], [-31, -36], [-33.5, -20], [-31, -8], [-34.4, 4], [-33.6, 17], [-29, 30], [-21, 42], [-12, 50], [-4, 52.6], [5, 50.6], [17, 43], [27, 32], [34, 18], [37, 2], [38, -22], [31, -46], [8, -60]]), .7 - .03 * g), f = { e1: [-19.6, 0, 17.4], e2: [12.6, 0, 20.4], n: [-4.4, -7.4, 22, 5.4], m: [-16.6, 7, 34], chin: 52, hollow: 1, sock: [1, 1.15, 1.15, 1.3][st] };
      I.sh([[27, -64], [28, -34], [24, -16], [28, -3], [30, 8], [23, 18], [16, 26], [14, 36], [8, 45], [2, 60], [58, 62], [58, -64]], -.34, 5); I.sh([[35, -54], [34, -10], [36, 10], [29, 26], [16, 40], [7, 49], [8, 64], [60, 62], [60, -54]], I.small ? -.14 : -.36, 7); I.sh([[-29, -40], [-30, -16], [-21, -11], [-8, -11], [6, -13], [15, -19], [16, -34], [4, -46], [-14, -48]], .22, 9); I.sh([[-46, 6], [-27, 9], [-16, 11], [-13, 17], [-17, 27], [-28, 29], [-46, 23]], .19, 5); I.sh(el(17, 12.6, 9, 3.6, -.1), .17, 3); I.sh([[-50, -80], [-50, 40], [-33, 34], [-28.4, 2], [-26, -22], [-18, -36], [-6, -45], [8, -40], [18, -28], [24, -14], [44, -10], [44, -84]], -.34, 5); mould(I, f, st, e); if (st > 1) this.gaunt(I, st); skin(I, face, f, st);
      I.line([[-10, -2], [-10.4, 6], [-12.6, 14]], [0, 1, 1], G); if (!I.hi) { I.line([[-12.8, 15], [-14, 18.4], [-12.2, 21.4], [-9.2, 21]], [1, 1.4, 1.1], K); I.line([[-9.2, 22.6], [-6.2, 21.6]], 1.7, K); I.line([[-1.8, 22.4], [2.2, 21.2]], 2, K); I.line([[3, 14.2], [5.2, 17.4], [4, 21.2]], [.5, 1.4, 1], K); } I.line([[7, 22], [11, 28]], [.4, .9, 0], K, { in: face }); if (st === 1) { I.line([[-15, 22], [-19, 29], [-20, 34]], [.3, .8 + .4 * g, 0], K, { in: face }); hatch(I, [29, 4], [17, 36], 7 + st * 3, [-5, 3], K, { in: face }); }
      /* the two eyes stop agreeing on where they are pointed, and there is no lamp in them any more */
      const b = st ? e.br.map((v, i) => lerp(v, [st > 1 ? -2.2 : .3, .5, st > 1 ? 2 : .8][i], .5)) : e.br, d = [0, .5, .9, 1.2][st], E1 = st ? { ...e, gx: (e.gx || 0) - [0, .14, .2, .12][st], gy: (e.gy || 0) * .7 + .1 } : e, E2 = st ? { ...e, gx: (e.gx || 0) + [0, .1, .16, .06][st], gy: (e.gy || 0) * .7 + .1 } : e, op = e.op * [1, .86, .82, .7][st], dull = st ? { glint: false, pup: [1, 1.25, 1.3, 1.35][st], lash: [.8, .7, .5, .4][st], veins: [2, 2, 3, 0][st] } : {};
      const Y1 = E1.pup ? E1.pup : 0; if (st && Y1) dull.pup *= Y1; const es = st > 1 ? 1 : st; /* a closed lid must not come out as a blank white eye */ dim = st ? .17 - .1 * op : 0;
      eye(I, { x: -19.6, y: 0, w: 17, side: -1, open: op, hood: .1 + [0, .5, .7, .9][st], e: E1, st: es, ...dull }); eye(I, { x: 12.6, y: 0, w: 20.4, side: 1, open: op * [.97, .93, .9, .85][st], hood: .2 + [0, .6, .8, 1][st], e: E2, st: es, ...dull }); dim = 0; if (st < 3) { brow(I, [[-10, -11 + b[0] + d], [-18, -13.6 + b[1] + d], [-26, -13.4 + b[1] + d * .5], [-31, -9.4 + b[2]]], 2.8, 18, 7); brow(I, [[1, -11.4 + b[0] + d], [10, -14 + b[1] + d], [20, -13.8 + b[1] + d], [27.4, -9 + b[2] + d]], 3, 20, 8); } if (st < 3 || I.small) mouth(I, { x0: -16.6, x1: 7, y: 34, e, st: es, full: (e.thin || .95) * [1, .95, .8, .7][st], ...(st > 1 ? { part: .16 } : {}) }, face);
      if (st === 3 && !I.small) this.hush(I, face, e); I.trace(face.p.slice(0, Math.floor(face.p.length * .7)), [1.3, 2.3, 1.6], K); if (st) this.fade(I, face, st, e);
      const L = { base: dk ? .36 : .46, clump: .7, shine: [.5, .4, .3, .24][st], at: .24, wd: .08, under: .3, low: .12 }, fl = [0, 0, 3, 4][st]; mass(I, [[px, -60], [-20, -50], [-30, -28], [-33, 0], [-33, 40], [-35, 84], [-32, 140]], [[px - 1, -65 + fl], [-32 + fl, -60 + fl], [-46 + fl, -30], [-49 + fl, 6], [-50 + fl, 46], [-54 + fl * 1.6, 90], [-52 + fl * 2, 146]], 24, hC, 2, L, st); mass(I, [[px, -60], [12, -54], [26, -36], [32, -8], [32, 30], [36, 80], [34, 136]], [[px + 1, -66 + fl], [22, -66 + fl * 1.3], [46 - fl, -44 + fl], [55 - fl * 1.5, -10], [56 - fl * 1.6, 34], [60 - fl * 2, 86], [58 - fl * 2, 142]], 34, hC, 6, { ...L, at: .2 }, st);
      I.line([[px, -65], [px + 1, -56]], 1.8, K); loose(I, [[[px, -61], [-20, -44], [-26, -18], [-30, 14]], [[px + 1, -61], [20, -44], [26, -18], [28, 12]], [[px, -61], [-23, -40], [-28, 0], [-31, 42]], [[px + 1, -61], [22, -40], [29, 4], [31, 46]], [[px + 1, -60], [8, -50], [14, -34], [12, -14]]], [5, 9, 9, 6][st], st, K, hC[2]);
      if (st > 1) this.wet(I, st); if (!I.bare && e.hand && e.hand[st]) { BODY(); hold(I, st); H(); } if (st) delete I.cut;
    },
    /* where the neck goes into the collar. The first time the cold has only come down as far as her throat; after that there is just shade */
    nape(I, st, S) {
      const at = where(I), d = I.d; for (let y = 0; y < I.h; y++) for (let x = 0; x < I.w; x++) { const i = y * I.w + x, c = d[i]; if (!S.m[i] || c === 255 || c === K) continue; const [u, v] = at(x, y); if (Math.abs(u - 4) > 34 || v < 56 || v > 111) continue; const low = v - 98 + ((u - 3) / 6.4) ** 2 + (vnoise(u * .14, v * .14, 75) - .5) * 10; if (low > 22) continue; const q = by(I, x + 2, y + 5);
        if (st === 1) { const k = smooth(-46, -4, low); if (c === B && q < k * 1.05) d[i] = M; else if (c === G && q < k * .5) d[i] = M; } if (c === B && by(I, x + 6, y + 1) < smooth(st === 1 ? -13 : -20, st === 1 ? 6 : 2, low)) d[i] = st === 1 && q < .7 ? M : G; if (by(I, x + 5, y + 7) < smooth(-7, 9, low) * .4) d[i] = K; }
    },
    /* no more fat under the skin: the bone over the cheek stands, everything below it drops away */
    gaunt(I, st) {
      const k = st > 2 ? 1.1 : 1; I.sh([[-40, 9], [-27, 14], [-18, 22], [-15, 33], [-18, 43], [-40, 44]], -.42 * k, 8); I.sh([[42, 8], [28, 13], [15, 20], [10, 30], [13, 41], [24, 46], [44, 40]], -.4 * k, 9); I.sh([[-34, -30], [-26, -26], [-25, -14], [-34, -10]], -.3 * k, 5); I.sh([[38, -34], [27, -28], [27, -13], [38, -10]], -.26 * k, 5);
    },
    /* a mouth that was going to say something. Two soft lips the colour of the rest of her and a dark between them, no teeth */
    hush(I, face, e) {
      const mo = e.mo ? .7 : .34, y = 34, x = -4; I.bleed([[x - 11, y + 1.6], [x - 3, y - .6], [x + 9, y + 1]], 3.4, G, { k: .7, in: face, on: [B] }); I.fill([[x - 9, y + .8], [x - 4, y - .8], [x, y - .1], [x + 4, y - .8], [x + 8, y + .8], [x + 4, y + 1 + 5 * mo], [x - 1, y + 1.4 + 6.4 * mo], [x - 6, y + 1 + 4.6 * mo]], K, { in: face, soft: 1 }); I.bleed([[x - 12, y + 1.4], [x - 9, y + .6], [x - 5, y - .4]], 1.2, K, { k: .6, in: face }); I.bleed([[x + 5, y - .4], [x + 9, y + .8], [x + 11, y + 2]], 1.2, K, { k: .6, in: face }); I.bleed([[x - 7, y + 4 + 6 * mo], [x - 1, y + 5 + 6 * mo], [x + 5, y + 4 + 6 * mo]], 2.4, B, { k: .34, in: face });
    },
    /* the part that is hers alone. 1: the warmth leaves. 2: somebody has rubbed at her. 3: there is less and less in the middle */
    fade(I, face, st, e) {
      if (st === 1) return cool(I, face, (u, v) => .34 * vnoise(u * .06, v * .06, 70) * smooth(-10, 40, v));
      cool(I, face); if (I.small) { if (st > 2) { I.fill(el(-1, 13, 19, 18), G, { in: face, soft: 6 }); I.fill(el(0, 13, 14, 14), K, { in: face, soft: 11 }); }; return; }
      const spare = (u, v) => clamp(push(u, v, -19.5, 0, 11, 7) + push(u, v, 12.6, 0, 13, 7));
      if (st === 2) return rub(I, face, 2.6, (u, v) => clamp(.05 + 1.05 * push(u, v, -4, 9, 11, 13) + .16 * push(u, v, -5, 34, 22, 9) + 1 * push(u, v, -4, -10, 14, 8) + .5 * push(u, v, -2, -12, 40, 5)) * (1 - .86 * spare(u, v)), (t, u, v, r) => { const q = push(u, v, -4, 11, 11, 17) + 1.5 * push(u, v, -4, -10, 9, 9) + .7 * push(u, v, -3, -14, 34, 5) + (e.mo ? .25 : 1) * push(u, v, -5, 34, 15, 8); return [lerp(t, .66, .56 * clamp(q) * (1 - spare(u, v))), r * .5]; });
      /* how far in it has gone at u, v, 0..1. It goes down in shelves, each one lower and further off the middle than the last, and the rim
         of every shelf that faces the lamp still gets a little of it: from the left, so mostly the far side of the hole */
      const deep = (u, v) => smooth(1.18, .12, Math.hypot((u - 1 - (v - 12) * .12) / (u < 1 ? 20 : 23), (v - 12 + .2 * u) / (v < 12 ? 19 : 20)) + (vnoise(u * .1, v * .075, 80) - .5) * .6 + (vnoise(u * .26, v * .22, 76) - .5) * .12), shelf = c => { const z = c * 4, q = Math.floor(z); return (q + smooth(.3, .9, z - q)) / 4; };
      rub(I, face, 2, (u, v) => clamp(.05 + 1.2 * deep(u, v) + .4 * push(u, v, -2, -12, 40, 6)) * (1 - .97 * spare(u, v)) * (1 - .7 * push(u, v, -4, 36, 15, 7)), (t, u, v, r) => {
        const c = deep(u, v), z = shelf(c), sp = spare(u, v), mth = push(u, v, -4, 35, 17, 10), lit = clamp((deep(u - 3, v - 2.4) - deep(u + 3, v + 2.4)) * 1.6, -.5, .6), fr = c * 4 % 1, rim = bell((c - .15) / .14) * (.4 + 1.5 * push(u, v, -21, 17, 8, 9) + .8 * push(u, v, 25, 14, 8, 10) + .2 * push(u, v, -4, -12, 30, 5)) + .26 * bell((fr - .12) / .13) * smooth(.2, .3, c) * (1 - z), flat = lerp(t, .68, clamp(.5 * push(u, v, -4, -11, 14, 9) + .5 * push(u, v, -3, -14, 34, 5))) * (1 - .42 * smooth(10, 38, Math.hypot(u + 7, (v + 24) * 1.15) + (vnoise(u * .1, v * .1, 77) - .5) * 14) * smooth(-10, -24, v)) * (.86 - .1 * mth);
        return [flat * (1 - .2 * sp) * Math.max(0, 1 - 1.18 * z * (1 - .35 * sp)) + (.36 * rim * (1 - mth) + .3 * lit * (1 - .8 * z) * (1 - .5 * mth)) * (1 - .8 * sp), .55 * bell((c - .76) / .26) * (.2 + .6 * smooth(.25, .75, vnoise(u * .9, v * .6, 79))) * (.7 + .5 * smooth(6, 22, v)) * (1 - sp)]; }, 1);
      /* one of them still has a speck of the room in it */
      if (!e.shut && e.op > .06) { const q = I.P([-20.6, -1.4]); I.px(q[0], q[1], B); I.px(q[0] + 1, q[1], B); }
    },
    /* wet hair, stuck where it fell */
    wet(I, st) {
      const L = [
        [3.4, [[-5, -60], [-13, -54], [-21, -42], [-26, -27], [-28, -11], [-28, 4], [-24, 16]]], [2.4, [[-5, -60], [-11, -55], [-17, -45], [-22, -33], [-26, -22], [-30, -13]]], [1.2, [[-5, -60], [-9, -54], [-13, -44], [-16, -34], [-21, -25], [-27, -19]]],
        [3.4, [[-4, -60], [6, -56], [17, -46], [25, -32], [29, -15], [30, 2], [25, 17]]], [2.6, [[-4, -60], [4, -56], [13, -47], [20, -35], [25, -23], [31, -13]]], [1.3, [[-4, -60], [1, -55], [7, -45], [12, -35], [18, -26], [26, -19]]],
        [2.2, [[-30, -8], [-31, 6], [-29, 18], [-23, 28], [-18, 32]]], [1.6, [[32, -6], [32, 8], [29, 20], [22, 30]]]];
      L.forEach(([k, p], i) => lock(I, p, k * (st > 2 ? .85 : 1), i * 5 + st));
    },
    late(I, st, e, H, BODY, o) {
      const { w, h, d } = I, C = I.cloth; I.cloth = null; if (I.hi) { const s = o.s, f = o.f || 1; I.sink(8.5 * s * [1, 1.1, 1.2, .8][st], (x, y) => { const i = y * w + x, u = (x - o.x) * f / s, v = (y - o.y) / s; return C && C[i] === d[i] ? 0 : lerp(lerp(.22, 1.25, smooth(-24, 34, u)), 1.5, smooth(34, 84, v)); }); }
      if (st < 2) return; H(); cool(I, { m: d.map(c => c === M ? 1 : 0), y0: 0, y1: h - 1 });
      /* what is cloth stays cloth: where her hair goes, there is the jumper under it */ const W = new Uint8Array(w * h), wool = C && C.map((c, i) => c === M ? (KD.hash(i, 3, 5) < .3 ? B : G) : c); if (C) for (let i = 0; i < d.length; i++) W[i] = C[i] !== 255 && d[i] === wool[i] ? 1 : 0;
      const hair = keep => { thin(I, keep, W); if (C) for (let i = 0; i < d.length; i++) if (!W[i] && C[i] !== 255 && d[i] === 255) { d[i] = wool[i]; W[i] = 1; } };
      if (st === 2) { hair((u, v) => 1.7 - 1.5 * smooth(46, 78, u) * smooth(40, 90, v) - .9 * smooth(38, 56, u) - .9 * smooth(-60, -90, u)); return ravel(I, W, (u, v) => 1.5 - 1.3 * smooth(64, 112, u)); }
      /* the side away from the lamp has gone, from the crown to the shoulder: face, hair and all, and the wool after it. The other side is going */
      hair((u, v) => { const edge = 13 - 6 * smooth(-14, -44, v) + 5 * bell((v + 2) / 9) - 7 * bell((v - 22) / 16) + 5 * smooth(40, 60, v); return 1.75 - 1.75 * smooth(edge - 10, edge + 15, u) - (C ? 0 : 1.7) * smooth(66, 100, v + .25 * Math.max(0, -u - 20)) - 1.5 * smooth(-37, -52, u - 5 * bell((v + 10) / 22)) - .8 * smooth(-46, -66, v); });
      ravel(I, W, (u, v) => 1.35 - 1.3 * smooth(6, 118, u + (110 - v) * .8 + 26 * (vnoise(u * .16, v * .13, 77) - .5)) - .9 * smooth(20, 36, u) * smooth(90, 76, v));
    }
  };
})();
