/* KEEP IT DOWN :: figures.js
   The same people from across the room, and what they sit on. All of it flat shapes with ink round them, in room pixels. */
(function () {
  const KD = globalThis.KD, D = KD.draw, { clamp, lerp, hash, smooth } = KD, K = 0, B = 1, G = 2, M = 3, R = 4, A = 5;
  const line = (I, p, w = 1.5, o) => I.line(p, w, K, Object.assign({ keep: 1 }, o)), cloth = (I, p, c, o) => { const S = I.fill(p, c, o); I.edge(S, 1.7, K, { keep: 1 }); return S; };
  /* one shape: value, darks put in by f, cut, inked */
  const form = (I, p, t, C, f, w = 1.9) => { const S = I.begin(I.shape(p), t); if (f) f(S); I.cut(C, { grit: 1.2 }); I.trace(S.p.concat([S.p[0]]), w, K, { keep: 1 }); return S; };
  const COAT = { diane: [[K, G, M], [K, K, G]], greg: [[K, G, M], [K, K, G, G]], dale: [[K, G, M, B], [K, K, G, G]] };
  /* DALE: a hand with the water in it. The back of it is a cushion, the knuckles are dimples, the fingers will not close */
  function swollen(I, q, h, k, m) {
    const C = [K, G, M, M], t = m < 0 ? .7 : .6, F = [[-5.4, 17, -7.6], [-2, 20.6, -3], [1.9, 21, 2.2], [5.6, 18, 7]];
    for (const [a, l, b] of F) { const S = I.begin(I.shape([q(h, 6 * k, (a - 2) * k), q(h, 13 * k, (b - 2.7) * k), q(h, (l - 1.6) * k, (b - 2.1) * k), q(h, l * k, b * k), q(h, (l - 1.6) * k, (b + 2.1) * k), q(h, 13 * k, (b + 2.7) * k), q(h, 6 * k, (a + 2) * k)]), t); I.sh([q(h, 4 * k, (a - .4) * k), q(h, 24 * k, (b - .6) * k), q(h, 24 * k, (b - 5) * k), q(h, 4 * k, (a - 5) * k)], -.3, 1.6); I.fold([q(h, 14.4 * k, (b - 2.6) * k), q(h, 14 * k, (b + 2.6) * k)], -.22, 1.6); I.cut(C, { grit: 1.2 }); I.trace(S.p.concat([S.p[0]]), 1.2, K, { keep: 1 }); }
    const P = I.begin(I.shape([q(h, -4, 6 * k), q(h, 3 * k, 8 * k), q(h, 9 * k, 8.4 * k), q(h, 12.4 * k, 5 * k), q(h, 13 * k, 0), q(h, 12 * k, -5 * k), q(h, 8 * k, -8 * k), q(h, 2 * k, -7.6 * k), q(h, -4, -5.6 * k)]), t + .04); I.sh([q(h, -5, -1 * k), q(h, 14 * k, -2 * k), q(h, 15 * k, -10 * k), q(h, -5, -10 * k)], -.3, 4); for (const [a] of F) I.fold([q(h, 9.6 * k, (a * .95 - .8) * k), q(h, 11 * k, (a * .95 + .8) * k)], -.4, 2); I.cut(C, { grit: 1.4 }); part(I, P, 1.3, (x, y) => { const d = (x - h[0]) * (q(h, 1, 0)[0] - h[0]) + (y - h[1]) * (q(h, 1, 0)[1] - h[1]); return d < 9 * k; });
    I.bleed([q(h, 3 * k, 4.4 * k), q(h, 7 * k, 4.6 * k)], 2, B, { k: .55, on: [M] });
  }
  /* forearm and hand. e: elbow, h: wrist, the hand goes on in the same direction. m: -1 is the lit side.
     o.long: fingers past their length. o.C, o.skin: other colours. o.open: no ink across the elbow, so the sleeve runs on into whatever it came out of. o.cuff(q, k): between sleeve and hand */
  function fore(I, who, st, m, e, h, w0, w1, big = 1, o = {}) {
    const dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, up = ny < 0 ? 1 : -1, C = o.C || (who === 'diane' && st > 1 ? [K, K, G, G] : COAT[who][st > 1 ? 1 : 0]), q = (p, a, b) => [p[0] + ux * a + nx * up * b, p[1] + uy * a + ny * up * b];
    /* hand first, the cuff goes over it */
    const k = 1.05 * big, z = k * (o.long || 1); if (o.fat) swollen(I, q, h, k, m); else { const H = I.begin(I.shape([q(h, -3, 5 * k), q(h, 6 * k, 6.4 * k), q(h, 13 * z, 5 * k), q(h, 20 * z, 1.6 * k), q(h, 20.5 * z, -1.6 * k), q(h, 14 * z, -4.6 * k), q(h, 5 * k, -5.4 * k), q(h, -3, -4.4 * k)]), m < 0 ? .78 : .62); I.sh([q(h, -4, 0), q(h, 24 * z, -.6), q(h, 24 * z, -9 * k), q(h, -4, -9 * k)], -.3, 2); I.sh([q(h, 2 * k, 5.6 * k), q(h, 11 * k, 5 * k), q(h, 11 * k, 2.4 * k), q(h, 2 * k, 2.6 * k)], .22, 1.4); I.cut(o.skin || [K, G, M, B], { grit: .6 }); for (let i = 0; i < 3; i++) line(I, [q(h, 9 * k, (2.8 - i * 2.7) * k), q(h, 19.4 * z, (1.7 - i * 1.7) * k)], 1, { in: H }); line(I, [q(h, 3 * k, 5.8 * k), q(h, 8 * k, 7.6 * k), q(h, 12 * k, 5.2 * k)], 1.1); I.trace(H.p.concat([H.p[0]]), 1.4, K, { keep: 1 }); } if (o.cuff) o.cuff(q, k);
    const S = I.begin(I.shape([q(e, -w0 * .7, 0), q(e, -w0 * .4, w0 * .8), q(e, l * .35, w0), q(h, 0, w1), q(h, 1.6, 0), q(h, 0, -w1), q(e, l * .35, -w0), q(e, -w0 * .4, -w0 * .8)]), m < 0 ? (st > 1 ? .62 : .76) : .46); I.sh([q(e, -w0, 0), q(h, 4, 0), q(h, 4, -w1 * 2), q(e, -w0, -w0 * 2)], -.34, 4); I.fold([q(e, l * .3, w0), q(e, l * .42, 0), q(e, l * .34, -w0)], -.3, 4); if (o.more) o.more(S, q, l); I.cut(C, { grit: 1.2 }); if (who === 'diane' && st) for (let k = -2; k < 3; k++) I.line([q(e, l * .1, k * w0 * .36), q(h, -4, k * w1 * .36)], 1, k & 1 ? G : K, { in: S, keep: 1 });
    if (o.open) part(I, S, 1.9, (x, y) => (x - e[0]) * ux + (y - e[1]) * uy > w0 * .1); else I.trace(S.p.concat([S.p[0]]), 1.9, K, { keep: 1 });
    line(I, [q(e, l * .28, w0 * .8), q(e, l * .38, 0)], [1.6, 1, 0], { in: S }); line(I, [q(e, l * .55, -w0 * .8), q(e, l * .6, 0)], [1.6, 1, 0], { in: S }); line(I, [q(h, -3.4, w1), q(h, -2.4, 0), q(h, -3.4, -w1)], 1, { in: S }); return S;
  }
  /* ink on the part of an outline that is one thing against another, and none where two things have become one */
  const part = (I, S, w, on) => { let run = []; const end = () => { if (run.length > 2) I.trace(run, w, K, { keep: 1 }); run = []; }; for (const p of S.p.concat([S.p[0]])) if (on(p[0], p[1])) run.push(p); else end(); end(); return S; };
  /* a dark coat against a dark room: a thread of light down the side the lamp or the set is on. d: -1 left, 1 right */
  const rim = (L, y0, d, c = G) => { const was = L.d.slice(); for (let y = y0; y < L.h; y++) for (let x = 3; x < L.w - 3; x++) { const i = y * L.w + x; if (was[i] === K && (was[i + d] === 255 || was[i + 2 * d] === 255) && hash(y >> 2, x >> 3, 9) < .8) L.d[i] = c; } };
  /* the same the other way: a black that is too solid to be cloth is opened up */
  const open = (L, x0, x1, y0, y1, k = .45) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = y * L.w + x; if (L.d[i] === K && KD.bayer(x, y) < k * smooth(0, 14, Math.min(x - x0, x1 - x)) * smooth(0, 34, y - y0)) L.d[i] = G; } };
  /* put a person on their own board, let extra(board) add to them, ink round the outside, lay them down. fade(x, y): how much of their edge is going, 0..1, and there is no ink where it goes */
  function person(I, who, st, ex, o, extra) {
    const L = new KD.Ink(I.w, I.h); D.put(L, who, st, ex, Object.assign({ small: 1, s: .5 }, o)); L.rough = .6; if (o.cut) for (let y = o.cut; y < L.h; y++) L.d.fill(255, y * L.w, (y + 1) * L.w); if (extra) extra(L);
    if (o.fade) { L.erode(o.px || 14, o.fade); const was = L.d.slice(); L.outline(0); for (let k = 0; k < was.length; k++) if (was[k] === 255 && L.d[k] === 0 && o.fade(k % L.w, k / L.w | 0) > .12) L.d[k] = 255; } else L.outline(0); I.over(L); return L;
  }
  /* DIANE: wool gone soft. One sheet that sags off a..b, thick at the top and drawn out thin where it has run furthest, no two runs alike.
     runs: [where along, how wide, how far]. flat: how far its foot spreads where it has met the table */
  function wax(I, a, b, up, runs, seed, o = {}) {
    const len = Math.abs(b[0] - a[0]), n = Math.max(8, Math.round(len / 2)), at = u => lerp(a[1], b[1], u), sag = u => { let v = 1.5 + 2.6 * KD.vnoise(u * len * .14, seed, 3); for (const [c, w, l] of runs) { const d = Math.abs(u - c) * len / w; v = Math.max(v, l * (.34 * Math.exp(-d * d * .5) + .66 * Math.exp(-Math.pow(d * 2.3, 2.1)))); } return v; }, top = [], bot = [];
    for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(a[0], b[0], u); top.push([x, at(u) - up * Math.sin(Math.PI * (.12 + .76 * u))]); bot.push([x + (KD.vnoise(i * .7, seed, 9) - .5) * 1.6, at(u) + sag(u)]); }
    for (const [c, w, l] of o.pool || []) { const x = lerp(a[0], b[0], c), y = at(c) + l; I.fill([[x - w, y], [x - w * .4, y - 1.6], [x + w * .5, y - 1.8], [x + w * 1.1, y - .2], [x + w * .5, y + 1.8], [x - w * .5, y + 1.6]], K); }
    const S = I.begin(I.shape(top.concat(bot.reverse())), .42); for (const [c, w, l] of runs) { const x = lerp(a[0], b[0], c), y = at(c); I.fold([[x - w * .9, y - up], [x - w * .3, y + l * .2], [x - w * .1, y + l * .8]], .34, w * .5); I.fold([[x + w * 1.1, y - up], [x + w * .5, y + l * .16], [x + w * .24, y + l * .8]], -.4, w * .5); } I.cut(o.C || [K, K, G, G], { grit: 1 });
    /* the ribs of it still run downhill */ for (let i = 1; i < n; i += 2) { const u = i / n, x = lerp(a[0], b[0], u), l = sag(u); I.line([[x, at(u) - up * .7], [x + .6, at(u) + l * .5]], 1, i % 4 === 1 ? K : G, { in: S, keep: 1 }); } for (const [c, w, l] of runs) if (l > 9) { const x = lerp(a[0], b[0], c); I.line([[x - w * .16, at(c) + l * .3], [x - .6, at(c) + l * .72]], 1, M, { in: S, keep: 1 }); }
    return part(I, S, 1.3, (x, y) => y > at(clamp((x - a[0]) / ((b[0] - a[0]) || 1))) + 1);
  }
  /* DALE: a jumper with too much in it. Shaded by hand, pulled into creases where it is tightest, damp down the middle. S: the shape */
  function belly(I, p, cx, cy, w, h, ink) {
    const X = u => cx + u * w, Y = v => cy + v * h, S = I.begin(I.shape(p), .56); I.sh([[X(.1), Y(-1.6)], [X(1.6), Y(-1.6)], [X(1.6), Y(1.6)], [X(.4), Y(1.6)], [X(.5), Y(0)]], -.26, w * .4); I.sh([[X(-1.4), Y(.34)], [X(-.5), Y(.62)], [X(.4), Y(.6)], [X(1.4), Y(.2)], [X(1.4), Y(1.7)], [X(-1.4), Y(1.7)]], -.36, h * .5); I.sh([[X(-1.4), Y(-1.6)], [X(1.4), Y(-1.6)], [X(1.2), Y(-.74)], [X(0), Y(-.6)], [X(-1.2), Y(-.66)]], -.2, h * .4); I.sh([[X(-.74), Y(-.34)], [X(-.3), Y(-.5)], [X(.1), Y(-.36)], [X(-.1), Y(.16)], [X(-.66), Y(.2)]], .17, h * .5);
    const F = [[[-1, -.5], [-.5, -.24], [-.1, -.3]], [[-1.02, .1], [-.6, .3], [-.12, .34]], [[.94, -.5], [.5, -.12], [.16, -.1]], [[1, .06], [.62, .36], [.1, .46]], [[-.4, -.84], [-.16, -.62], [.24, -.7]]].map(q => q.map(([u, v]) => [X(u), Y(v)])); for (const q of F) I.fold(q, -.26, Math.max(3, h * .16)); I.cut([K, G, M], { grit: 1.7 });
    /* sweat, up from the fold */ I.bleed([[X(-.5), Y(.5)], [X(-.1), Y(.62)], [X(.4), Y(.5)]], h * .4, K, { k: .4, on: [G, M], in: S }); for (const q of F) line(I, q, [.4, 1.7, 0], { in: S }); for (let k = 0; k < w * 1.1; k++) { const x = X(hash(k, 1, 7) * 1.9 - .95), y = Y(hash(k, 2, 7) * 1.7 - .85); I.line([[x, y], [x, y + 2 + hash(k, 3, 7) * 2]], 1, hash(k, 4, 7) < .6 ? K : G, { in: S, keep: 1, over: [G, M] }); } return part(I, S, 2, ink);
  }
  /* DALE: what comes out where the cloth is too tight. A short raw roll, dark in the pinch */
  const roll = (I, p, seed) => { const n = p.length, j = p.map(([x, y], i) => [x + (hash(i, seed, 2) - .5) * 2, y + (hash(i, seed, 4) - .5) * 2]), S = I.begin(I.shape(j), .3); I.fold([j[1], j[2], j[3]], .3, 3); I.cut([K, G, M], { grit: 1.6 }); I.bleed([j[1], j[2], j[3]], 3.2, R, { k: .75, on: [G, M, K] }); I.line([j[1], j[2], j[3]], [.4, 1.2, .5], K, { keep: 1 }); return S; };

  /* ------------------------------------------------------------------ furniture, on the outlines it always had */
  /* corduroy: broken ribs that follow the cushion, only in the half-light */
  const cord = (I, S, x0, x1, y0, y1, c, seed) => { for (let x = x0; x < x1; x += 4) for (let y = y0; y < y1; y += 7) { if (hash(x, y, seed) < .5) continue; const l = 3 + hash(y, x, seed) * 5; I.line([[x + (y & 1), y], [x + (y & 1), y + l]], 1, c, { in: S, keep: 1, over: [M, G] }); } };
  function cushion(I, p, st, x0, x1, y0, y1, seat, seed) {
    const lo = st > 2, w = x1 - x0, h = y1 - y0, X = t => x0 + w * t, Y = t => y0 + h * t, S = form(I, p, lo ? .5 : .68, lo ? [K, G, G, M] : [K, G, M, B], () => {
      I.sh([[X(.7), Y(-.2)], [X(1.1), Y(-.2)], [X(1.1), Y(1.2)], [X(.5), Y(1.2)], [X(.66), Y(.6)]], -.32, 12); if (seat) I.sh([[X(-.1), Y(.44)], [X(.5), Y(.52)], [X(1.1), Y(.4)], [X(1.1), Y(1.2)], [X(-.1), Y(1.2)]], -.34, 7); else { I.sh([[X(-.1), Y(.74)], [X(.5), Y(.8)], [X(1.1), Y(.72)], [X(1.1), Y(1.2)], [X(-.1), Y(1.2)]], -.36, 12); I.fold([[X(.24), Y(.62)], [X(.42), Y(.72)], [X(.64), Y(.68)]], -.3, 9); I.fold([[X(.05), Y(.2)], [X(.13), Y(.32)], [X(.15), Y(.5)]], -.26, 7); I.fold([[X(.95), Y(.18)], [X(.86), Y(.3)], [X(.86), Y(.52)]], -.3, 8); }
      I.sh([[X(.04), Y(.02)], [X(.4), Y(-.08)], [X(.8), Y(0)], [X(.66), Y(seat ? .3 : .12)], [X(.12), Y(seat ? .3 : .14)]], .2, 6); }, 2.2);
    cord(I, S, x0, x1, y0 + 6, y1, K, seed); cord(I, S, x0 + 2, x1, y0 + 8, y1, G, seed + 9); for (const [q, v] of seat ? [[[[X(.05), Y(.3)], [X(.5), Y(.38)], [X(.95), Y(.28)]], [.4, 1.7, .4]], [[[X(.3), Y(.4)], [X(.36), Y(.6)], [X(.34), Y(.84)]], [0, 1.3, 0]]] : [[[[X(.28), Y(.64)], [X(.43), Y(.72)], [X(.62), Y(.69)]], [0, 2, 0]], [[[X(.05), Y(.22)], [X(.12), Y(.32)], [X(.14), Y(.46)]], [0, 1.7, 0]], [[[X(.94), Y(.2)], [X(.87), Y(.31)], [X(.86), Y(.48)]], [0, 1.8, 0]], [[[X(.5), Y(.02)], [X(.48), Y(.1)], [X(.5), Y(.2)]], [1.4, 1, 0]]]) line(I, q, v, { in: S }); I.trace(S.p.concat([S.p[0]]), 1.6, K); return S;
  }
  const armrest = (I, x0, x1, y0, y1, st, dark) => { const lo = st > 2, w = x1 - x0, C = lo ? [K, G, G, M] : [K, G, M, B], X = t => x0 + w * t; form(I, [[X(.1), y0 + 20], [X(.9), y0 + 20], [X(.88), y1, 1], [X(.12), y1, 1]], dark ? .4 : .6, C, () => { I.sh([[X(.45), y0], [X(1.1), y0], [X(1.1), y1 + 9], [X(.4), y1 + 9]], -.3, 9); I.sh([[X(-.1), y0 + 18], [X(1.1), y0 + 18], [X(1.1), y0 + 46], [X(-.1), y0 + 44]], -.24, 8); }); const S = form(I, [[x0, y0 + 14], [x0 + 5, y0 + 3], [X(.5), y0 - 2], [x1 - 5, y0 + 3], [x1, y0 + 15], [x1 - 4, y0 + 29], [X(.5), y0 + 35], [x0 + 4, y0 + 29]], lo ? .5 : .66, C, () => { I.sh([[X(.6), y0 - 8], [X(1.1), y0 - 6], [X(1.1), y0 + 44], [X(.2), y0 + 44], [X(.6), y0 + 20]], -.34, 9); I.sh([[X(.1), y0 + 5], [X(.5), y0 - 2], [X(.86), y0 + 3], [X(.5), y0 + 10], [X(.16), y0 + 13]], .22, 5); I.fold([[X(.3), y0 + 15], [X(.5), y0 + 11], [X(.7), y0 + 18], [X(.5), y0 + 24]], -.3, 5); }, 2.2); cord(I, S, x0 + 3, x1, y0 + 8, y0 + 33, K, 31); line(I, [[X(.3), y0 + 14], [X(.5), y0 + 11], [X(.7), y0 + 17], [X(.5), y0 + 23], [X(.38), y0 + 19]], [.5, 1.6, .4], { in: S }); };
  const seats = (I, st) => {
    const lo = st > 2; /* the armchair he has been given */
    I.fill([[76, 100, 1], [90, 96], [90, 190], [74, 190, 1]], lo ? K : G); I.fill([[222, 100], [236, 100, 1], [238, 190, 1], [222, 190]], K); cushion(I, [[92, 80], [150, 74], [216, 80], [228, 98], [232, 190], [78, 190], [84, 98]], st, 84, 230, 78, 190, 0, 1); I.fill([[34, 214, 1], [170, 214, 1], [170, 252, 1], [34, 252, 1]], lo ? K : G); cushion(I, [[42, 194], [100, 188], [160, 194], [168, 212], [162, 234], [100, 238], [40, 234], [34, 212]], st, 36, 166, 192, 238, 1, 2); armrest(I, 0, 62, 152, 256, st); armrest(I, 162, 236, 152, 256, st, 1);
    /* the couch */
    I.fill([[272, 106, 1], [566, 106, 1], [566, 200, 1], [272, 200, 1]], K); cushion(I, [[298, 102], [346, 97], [392, 101], [403, 118], [405, 192], [288, 192], [290, 116]], st, 290, 404, 100, 192, 0, 3); cushion(I, [[416, 101], [466, 96], [518, 101], [530, 116], [534, 192], [406, 192], [408, 118]], st, 407, 532, 99, 192, 0, 4); I.fill([[280, 214, 1], [540, 214, 1], [540, 252, 1], [280, 252, 1]], lo ? K : G); cushion(I, [[292, 193], [346, 188], [400, 193], [407, 210], [402, 232], [346, 236], [290, 232], [284, 210]], st, 286, 406, 191, 236, 1, 5); cushion(I, [[414, 192], [470, 187], [526, 192], [534, 209], [529, 231], [470, 235], [412, 231], [407, 210]], st, 408, 533, 190, 235, 1, 6); armrest(I, 242, 294, 152, 256, st); armrest(I, 526, 582, 150, 256, st, 1);
    /* where he always is: a hollow the shape of him, and it has not dried */
    if (st === 1) { for (const [p, r] of [[[[322, 128], [318, 158], [324, 186]], 13], [[[372, 128], [378, 158], [370, 186]], 13], [[[326, 116], [346, 109], [368, 116]], 9], [[[312, 204], [346, 212], [384, 204]], 13]]) I.bleed(p, r, G, { k: .8, on: [M, B] }); for (const [p, r] of [[[[330, 184], [346, 190], [366, 184]], 9], [[[320, 206], [346, 214], [376, 206]], 7], [[[320, 140], [317, 160], [322, 180]], 5]]) I.bleed(p, r, K, { k: .7, on: [M, G] }); line(I, [[314, 200], [346, 209], [382, 200]], [.4, 1.8, .4]); }
    if (st) for (const p of [[[406, 104], [405, 150], [407, 196], [408, 232]]]) I.bleed(p, 6, R, { k: .6, on: [B, M, G] });
  };
  const coffee = (I, st) => { const lo = st > 2, S = I.fill([[44, 250, 1], [410, 250, 1], [438, 272, 1], [16, 272, 1]], lo ? G : M); for (let k = 0; k < 14; k++) { const y = 252 + hash(k, 1, 2) * 17, x = 30 + hash(k, 2, 2) * 330; I.line([[x, y], [x + 30 + hash(k, 3, 2) * 50, y + .6]], 1, lo ? K : G, { in: S, keep: 1 }); } line(I, [[44, 250], [410, 250]], 1.8); I.line([[50, 252], [406, 252]], 1, lo ? M : B, { keep: 1 }); };
  const plate = (I, x, y, w, st, food = 1) => { const e = (a, b, c = 0) => Array.from({ length: 14 }, (_, k) => [x + Math.cos(k * Math.PI / 7) * a, y + c + Math.sin(k * Math.PI / 7) * b]), dk = st > 1, S = I.fill(e(w, w * .25), dk ? M : B); I.fill(e(w, w * .25, 2), dk ? G : M, { in: S }); I.fill(e(w * .86, w * .18, -.6), dk ? M : B, { in: S }); I.edge(S, 1.6, K, { keep: 1 }); if (food) { I.fill([[x - w * .55, y - 1], [x - w * .2, y - 4], [x, y - 1], [x - w * .2, y + 1.6]], dk ? K : G); I.fill([[x + w * .05, y], [x + w * .3, y - 3.4], [x + w * .56, y - 1], [x + w * .3, y + 1.6]], dk ? G : M); line(I, [[x - w * .55, y - 1], [x - w * .2, y - 4], [x, y - 1]], 1); line(I, [[x + w * .05, y], [x + w * .3, y - 3.4], [x + w * .56, y - 1]], 1); } };
  const cup = (I, x, y, w, h, st) => { const dk = st > 1, S = I.fill([[x - w, y - h, 1], [x + w, y - h, 1], [x + w * .86, y, 1], [x - w * .86, y, 1]], dk ? G : M); I.fill([[x + w * .1, y - h], [x + w, y - h], [x + w, y], [x + w * .2, y]], dk ? K : G, { in: S }); I.fill([[x - w + 2, y - h + 5], [x - w + 4, y - h + 5], [x - w + 4, y - 4], [x - w + 2.6, y - 4]], dk ? M : B, { in: S }); I.edge(S, 1.6, K, { keep: 1 }); line(I, [[x - w, y - h + 3], [x + w, y - h + 3]], 1); };
  const board = (I, p, st, n, seed, edge) => { const lo = st > 1, S = I.fill(p, lo ? G : M), xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys); for (let k = 0; k < n; k++) { const y = lerp(c + 3, d - 2, hash(k, 1, seed)), x = lerp(a, b - 40, hash(k, 2, seed)); I.line([[x, y], [x + 24 + hash(k, 3, seed) * 60, y + .5]], 1, lo ? K : G, { in: S, keep: 1 }); } I.edge(S, 1.8, K, { keep: 1 }); return S; };
  const chair = (I, x0, x1, y0, y1, seat, st) => { const bar = (p, c) => cloth(I, p, c), w = 6; for (const [f, h] of [[.08, 9], [.38, 9], [.68, 9]]) { const y = lerp(y0, seat, f + .04); bar([[x0 + 3, y, 1], [x1 - 3, y, 1], [x1 - 3, y + h, 1], [x0 + 3, y + h, 1]], M); I.line([[x0 + 7, y + 2], [x1 - 8, y + 2]], 1, B, { keep: 1 }); } bar([[x0 + 2, seat, 1], [x1 - 2, seat, 1], [x1 + 1, seat + 8, 1], [x0 - 1, seat + 8, 1]], M); for (const [a, c] of [[x0, M], [x1 - w, G]]) { bar([[a, y0, 1], [a + w, y0, 1], [a + w, y1, 1], [a, y1, 1]], c); if (c === M) I.line([[a + 2, y0 + 3], [a + 2, y1 - 3]], 1, B, { keep: 1 }); } };

  /* the cloth she puts on for company: a thin check, a hem that hangs. y: the far edge of the table */
  const spread = (I, y, st) => {
    const dk = st > 1, a = dk ? G : M, b = dk ? K : G, T = I.fill([[176, y, 1], [660, y, 1], [660, y + 34, 1], [176, y + 34, 1]], a); for (let x = 184; x < 650; x += 18) for (const q of [0, 3]) I.line([[x + q, y], [x + q - 3 + (x - 420) * .02, y + 34]], 1, b, { in: T, keep: 1, rough: .5 }); for (const q of [7, 10, 22, 26]) I.line([[176, y + q], [650, y + q]], 1, b, { in: T, keep: 1, rough: .6 }); I.edge(T, 1.8, K, { keep: 1 });
    I.fill([[176, y + 34, 1], [660, y + 34, 1], [660, 276, 1], [176, 276, 1]], K); const hem = [[176, y + 34, 1], [660, y + 34, 1]]; for (let k = 0; k < 13; k++) hem.push([658 - k * 40, y + 53 + hash(k, 2, 5) * 3], [640 - k * 40, y + 57 + hash(k, 3, 5) * 3]); hem.push([176, y + 54, 1]);
    const F = I.begin(I.shape(hem), dk ? .66 : .62); for (let k = 0; k < 25; k++) { const x = 186 + k * 20 + hash(k, 1, 5) * 6; I.fold([[x, y + 36], [x + 1, y + 46], [x - 1, y + 58]], -.34, 5); } I.cut(dk ? [K, G, G] : [K, G, M], { grit: .8 }); I.trace(F.p, 1.4, K, { keep: 1 }); I.line([[177, y + 36], [640, y + 36]], 2, dk ? M : B, { keep: 1 }); line(I, [[176, y + 38], [640, y + 38]], 1.2);
  };
  /* the back of his chair. It is behind him to begin with */
  const slats = (I, x, y, st, k) => { const lo = st > 1, a = lo ? G : M, hi = lo ? M : B, bar = (x0, y0, x1, y1, c) => { const S = I.fill([[x0, y0, 1], [x1, y0, 1], [x1, y1, 1], [x0, y1, 1]], c, { k }); if (!k) { I.edge(S, 1.5, K, { keep: 1 }); I.line(x1 - x0 > 12 ? [[x0 + 3, y0 + 2], [x1 - 4, y0 + 2]] : [[x0 + 2, y0 + 4], [x0 + 2, y1 - 4]], 1, hi, { keep: 1 }); } }; for (const q of [7, 28, 49]) bar(x - 30, y + q, x + 30, y + q + 9, a); bar(x - 36, y, x - 30, y + 92, a); bar(x + 30, y, x + 36, y + 92, a); };

  /* GREG: whatever he is sitting on comes up through him. y0: where it starts. grain(x): 0 on a dark line of it, nothing if it has none */
  function upholster(L, y0, st, grain) { for (let y = y0 | 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const i = y * L.w + x, c = L.d[i]; if (c === 255) continue; const a = smooth(y0, y0 + 26, y) * (st > 2 ? 1 : .45), r = grain ? grain(x) : 1; if (c === K && KD.bayer(x, y) < a * .55) L.d[i] = G; else if ((c === B || c === M) && KD.bayer(x, y) < a * .5) L.d[i] = c === B ? M : G; if (r === 0 && hash(x >> 1, y >> 2, 5) < a * .8) L.d[i] = K; } }
  /* him and the couch, late on: no lap, no legs, two rises in a cushion and what is left of his hands */
  function sunk(I, b) {
    person(I, 'greg', 3, 'down', { x: 348, y: 104 + b, s: .52, f: 1, cut: 210, px: 30, fade: (x, y) => smooth(134, 168, y) }, L => upholster(L, 142, 3, x => (x - 290 + 400) % 4 ? 1 : 0));
    const C = [K, G, G, M], S = I.begin(I.shape([[288, 200], [304, 190], [324, 182], [345, 190], [368, 182], [390, 189], [405, 200], [408, 214], [402, 233], [346, 238], [290, 233], [284, 214]]), .54);
    I.sh([[284, 214], [346, 218], [410, 212], [410, 244], [280, 244]], -.32, 8); for (const x of [324, 368]) I.sh([[x - 18, 192], [x, 183], [x + 12, 189], [x + 6, 202], [x - 14, 204]], .26, 7); I.fold([[345, 186], [347, 196], [346, 206]], -.24, 7); I.fold([[292, 206], [320, 212], [346, 208], [372, 212], [402, 204]], -.26, 6); I.cut(C, { grit: 1.2 });
    cord(I, S, 286, 406, 190, 236, K, 5); cord(I, S, 288, 406, 192, 235, G, 14); line(I, [[294, 208], [318, 214], [340, 211]], [0, 1.5, 0], { in: S }); line(I, [[354, 211], [378, 214], [400, 206]], [0, 1.5, 0], { in: S }); I.trace(S.p.filter(p => p[1] > 211), 1.8, K, { keep: 1 });
    for (const m of [-1, 1]) { const x = 347 + m * 24; fore(I, 'greg', 3, m, [x + m * 18, 180], [x, 194], 9, 7, .95, { open: 1, C }); }
    /* the cushion has closed over the ends of his fingers */
    I.bleed([[318, 205], [334, 209], [342, 206]], 5, G, { k: 1.1, on: [M, B] }); I.bleed([[354, 206], [362, 209], [378, 205]], 5, G, { k: 1.1, on: [M, B] }); for (const x of [332, 364]) line(I, [[x - 13, 205], [x, 209], [x + 12, 205]], [.3, 1.7, .3]);
  }
  /* him and the armchair: he is over both arms of it and onto the next one */
  function spilled(I, b, legs) {
    const C = [K, K, G, G]; person(I, 'dale', 3, 'smirk', { x: 142, y: 64 + b, s: .62, f: 1, cut: 214 }, L => { open(L, 134, 262, 108, 214, .55); rim(L, 128, 1); }); legs(142, 38, 30, [K, G, G, M]);
    /* belly, down over his lap and out over the seat */
    for (const [p, t] of [[[[60, 150], [80, 146], [96, 176], [92, 212], [76, 220], [56, 214], [44, 196], [48, 168]], .6], [[[196, 146], [222, 146], [240, 164], [248, 190], [240, 212], [222, 222], [200, 218], [192, 180]], .6]]) { const S = I.begin(I.shape(p), t), x = p[0][0]; I.fold([[x + 6, 160], [x + 12, 184], [x + 6, 210]], -.3, 9); I.sh(p.map(([a, b]) => [a + 6, b + 34]), -.26, 9); I.cut([K, K, G, G], { grit: 1.8 }); part(I, S, 2, (a, b) => b > 178); I.line(p.slice(4, 6).map(([a, b]) => [a, b - 3]), 1, G, { in: S, keep: 1 }); }
    belly(I, [[84, 156], [108, 148], [146, 146], [184, 150], [206, 166], [214, 190], [202, 212], [176, 220], [146, 224], [112, 223], [86, 214], [72, 196], [74, 174]], 143, 186, 70, 38, (x, y) => y > 180);
    const cuff = h => (q, k) => roll(I, [q(h, -4, 7 * k), q(h, 6, 7.6 * k), q(h, 8, 0), q(h, 6, -6.8 * k), q(h, -4, -6 * k)], h[0]);
    fore(I, 'dale', 3, -1, [50, 152], [26, 176], 21, 13, 1.35, { open: 1, fat: 1, cuff: cuff([26, 176]) }); fore(I, 'dale', 3, 1, [228, 156], [262, 168], 21, 13, 1.35, { open: 1, C: [K, G, G, M], fat: 1, cuff: cuff([262, 168]) });
  }
  /* my arm, on the table, and hers over it. Nothing wrong with mine. It just does not come up */
  function mine(I, Y) {
    /* the far arm: down beside my plate, run out over the edge */
    fore(I, 'diane', 3, 1, [452, Y - 3], [426, Y + 11], 10, 6, .95, { open: 1, long: 1.4 }); wax(I, [428, Y + 14], [460, Y + 5], 5, [[.2, 10, 8], [.56, 7, 31], [.9, 11, 15]], 6);
    /* mine: up from under my chin, flat, palm down, and the cloth has hold of the side of it */
    I.bleed([[314, 264], [314, 240], [317, 216]], 9, K, { k: .7, on: [G, M] }); fore(I, 'me', 3, -1, [320, 280], [323, Y + 25], 13, 7.6, 1.1, { open: 1, C: [K, G, M], skin: [K, G, B, B] });
    I.bleed([[331, Y + 2], [331, Y + 14], [332, Y + 34], [336, Y + 56]], 5, G, { k: 1.1, on: [K, M] });
    /* and hers, laid over it the way you would stop somebody getting up */
    wax(I, [326, Y + 21], [362, Y + 6], 4, [[.16, 9, 15], [.5, 13, 9], [.86, 9, 13]], 5); fore(I, 'diane', 3, -1, [366, Y - 4], [345, Y + 13], 10, 6.4, 1.05, { open: 1, long: 1.4, skin: [K, M, M, B] });
    /* no edge between the two any more */ I.bleed([[312, Y + 33], [320, Y + 35], [330, Y + 30], [338, Y + 24]], 5, M, { k: 1, up: .2, on: [K, G] }); I.line([[314, Y + 36], [315, Y + 42], [314, Y + 47]], [1.6, 1, .4], M, { keep: 1 }); I.line([[326, Y + 34], [326, Y + 44]], [1.4, 1, .3], M, { keep: 1 });
  }

  /* -------------------------------------------------------------------- scenes. br: -1, 0, 1, somewhere in a breath */
  const SC = {
    kitchen(I) {
      for (const [a, b] of [[352, 412], [437, 492], [525, 584]]) chair(I, a, b, 132, 186, 178, 0); const T = I.fill([[326, 178, 1], [612, 178, 1], [637, 212, 1], [328, 212, 1]], M); I.fill([[326, 178, 1], [560, 178, 1], [590, 212, 1], [328, 212, 1]], B, { in: T, soft: 8 }); for (let k = 0; k < 18; k++) { const y = 181 + hash(k, 1, 4) * 28, x = 330 + hash(k, 2, 4) * 250; I.line([[x, y], [x + 20 + hash(k, 3, 4) * 40, y]], 1, hash(k, 4, 4) < .7 ? M : G, { in: T, keep: 1 }); } I.edge(T, 1.8, K, { keep: 1 }); cloth(I, [[330, 212, 1], [637, 212, 1], [632, 223, 1], [334, 223, 1]], G); for (const [x, y] of [[338, 262], [616, 262]]) cloth(I, [[x, 222, 1], [x + 12, 222, 1], [x + 10, y, 1], [x + 2, y, 1]], M); cup(I, 519, 190, 5, 14, 0); cup(I, 575, 196, 7, 20, 0); chair(I, 368, 452, 172, 262, 220, 0);
      /* her, at the counter, with her hands folded */
      person(I, 'diane', 0, 'soft', { x: 288, y: 66, s: .5, cut: 206 }, L => {
        const S = L.begin(L.shape([[238, 200], [338, 200], [346, 280], [230, 280]]), .5), T = new KD.Ink(L.w, L.h); T.rough = .6; form(T, [[242, 196], [334, 196], [344, 280], [232, 280]], .52, [K, G, M], () => { T.sh([[290, 190], [350, 190], [352, 290], [300, 290]], -.3, 14); for (const a of [-34, -16, 2, 22]) T.fold([[290 + a, 206], [290 + a * 1.14, 240], [290 + a * 1.3, 284]], -.34, 7); }); for (const a of [-34, -16, 2, 22]) line(T, [[290 + a, 208], [290 + a * 1.14, 240], [290 + a * 1.3, 276]], [.4, 1.7, 1]); T.over(L); L.d = T.d; line(L, [[234, 205], [290, 209], [345, 205]], 1.8);
        fore(L, 'diane', 0, 1, [336, 166], [305, 186], 11, 7, .95); fore(L, 'diane', 0, -1, [240, 166], [272, 187], 11, 7, .95); });
    },
    dinner(I, st, br, o = {}) {
      const tip = o.broke, b = br < 0 ? 1 : 0, Y = 200, gs = tip ? 2 : st, up = tip ? -4 : 0, GY = 90 + [0, 3, 10, 27][gs] + up, CY = 118 + up, DS = [.5, .51, .54, .58][st], XY = [86, 88, 90, 92][st];
      /* he goes down behind the table, and the chair does not */
      slats(I, 276, CY, gs); person(I, 'greg', gs, tip ? 'look' : 'down', { x: 276, y: GY + b, s: .5, f: -1, tilt: tip ? 0 : undefined, fade: gs > 1 ? (x, y) => smooth(GY + 34, GY + 74, y) * [0, 0, .7, 1][gs] : null, px: 9 }, L => { if (gs > 1) upholster(L, GY + 38, gs); });
      /* she sits up straight. She does not breathe where anyone can see */
      person(I, 'diane', st, st > 1 ? (st > 2 && !tip ? 'soft' : 'cold') : 'tight', { x: 408, y: 86 + up - st, s: .5, tilt: 0 });
      person(I, 'dale', st, tip ? 'flat' : 'smirk', { x: 552, y: XY + up + b, s: DS, tilt: tip ? 0 : undefined }, L => { if (st > 1) { open(L, 546, 660, 134, 216, .55); rim(L, 134, -1); } });
      if (tip) { const T = board(I, [[150, 252, 1], [640, 176, 1], [660, 200, 1], [660, 290, 1], [170, 290, 1]], 2, 0, 1); for (let k = 0; k < 26; k++) { const x = 150 + hash(k, 1, 9) * 420, y = lerp(252, 176, (x - 150) / 490) + 14 + hash(k, 2, 9) * 70; I.line([[x, y], [x + 60, y - 9.3]], 1, K, { in: T, keep: 1 }); } I.line([[152, 255], [640, 180]], 2.6, M, { keep: 1 }); I.line([[180, 249], [420, 212]], 1, B, { keep: 1 }); line(I, [[150, 259], [640, 185]], 1.7);
        /* it took her sleeves with it */ wax(I, [358, 218], [458, 203], 8, [[.06, 17, 15], [.2, 8, 29], [.5, 24, 5], [.78, 13, 13], [.95, 12, 20]], 2); return; }
      spread(I, Y, st);
      /* him. The hands come off the plate, then they are just what is at the end of the sleeves */
      plate(I, 276, Y + 9, 21, st); for (const m of [1, -1]) { const e = [[], [52, -3, 35, 7], [53, 0, 38, 10], [50, 5, 27, 13]][gs]; fore(I, 'greg', st, m, [276 + m * e[0], Y + e[1]], [276 + m * e[2], Y + e[3]], [0, 10, 10, 9][gs], [0, 6.6, 6.4, 6.6][gs], .92, { open: 1 }); }
      cup(I, 232, Y + 22, 8, 28, st);
      /* her. Hands where hands go */
      if (st > 2) wax(I, [358, Y - 1], [458, Y - 1], 9, [[.05, 10, 17], [.2, 13, 7], [.46, 20, 4], [.79, 12, 8], [.93, 9, 21]], 1);
      plate(I, 408, Y + 9, 21, st);
      { const E = [[], [47, -3, 27, 8], [48, -3, 27, 11], [46, -2, 0, 0]][st]; if (st < 3) for (const m of [1, -1]) fore(I, 'diane', st, m, [408 + m * E[0], Y + E[1]], [408 + m * E[2], Y + E[3]], 10, [0, 6.6, 6][st], .92, { open: 1, long: [0, 1, 1.25][st] }); if (st === 2) { wax(I, [354, Y + 3], [376, Y + 8], 5, [[.24, 6, 8], [.7, 9, 5]], 3); wax(I, [440, Y + 8], [462, Y + 3], 5, [[.3, 8, 5], [.78, 6, 10]], 4); } }
      cup(I, st > 2 ? 470 : 462, Y + (st > 2 ? 8 : 15), 8, 29, st);
      /* him. More of him every time, and it has to go somewhere */
      const px = 552, big = [0, 1.15, 1.25, 1.42][st], w = [0, 13, 15.5, 19][st], A_ = [[], [[62, -3, 45, 6], [62, -3, 45, 6]], [[69, -4, 52, 9], [66, -4, 48, 8]], [[70, -5, 78, 9], [74, -4, 54, 12]]][st];
      if (st > 1) { const g = st > 2 ? 1 : .4, BB = [[px - 44 - 14 * g, Y - 14], [px - 10, Y - 26], [px + 30, Y - 22], [px + 48 + 14 * g, Y - 10], [px + 50 + 9 * g, Y + 3 + 5 * g], [px + 22, Y + 5 + 11 * g], [px - 18, Y + 6 + 13 * g], [px - 40 - 6 * g, Y + 4 + 11 * g], [px - 50 - 10 * g, Y - 2 + 4 * g]]; I.bleed([[px - 48, Y + 7 + 9 * g], [px - 10, Y + 9 + 14 * g], [px + 46, Y + 7 + 7 * g]], 6, K, { k: 1, up: .3, on: [G, M] }); belly(I, BB, px, Y - 5 + 5 * g, 50 + 10 * g, 15 + 5 * g, (x, y) => y > Y - 3); }
      plate(I, px + (st > 2 ? 4 : 0), Y + [0, 9, 14, 23][st], [0, 21, 22, 23][st], st);
      for (const m of [1, -1]) { const e = A_[m < 0 ? 0 : 1]; fore(I, 'dale', st, m, [px + m * e[0], Y + e[1]], [px + m * e[2], Y + e[3]], w, w * .66, big * .92, { open: 1, fat: st > 1, cuff: st > 1 ? (q, k) => roll(I, [q([px + m * e[2], Y + e[3]], -4, 6.6 * k), q([px + m * e[2], Y + e[3]], 3 + st, 7.4 * k), q([px + m * e[2], Y + e[3]], 4.6 + st, 0), q([px + m * e[2], Y + e[3]], 3 + st, -6.6 * k), q([px + m * e[2], Y + e[3]], -4, -6 * k)], 5 + m) : null }); }
      cup(I, 628, Y + 15, 8, 29, st);
      /* mine, and hers on it */
      plate(I, 368, Y + 23, 28, st); cup(I, 292, Y + 32, 8, 24, st); if (st > 2) mine(I, Y);
    },
    living(I, st, br, o = {}) {
      seats(I, st); const b = br < 0 ? 1 : 0, C = [K, K, G, M]; if (o.empty) return coffee(I, st);
      const legs = (x, g, w, C, y = 0) => { for (const m of [1, -1]) { const T = form(I, [[x + m * 1, 188 + y], [x + m * (g + w - 2), 184 + y], [x + m * (g + w + 7), 206 + y], [x + m * (g + w + 6), 224], [x + m * (g + w + 3), 262, 1], [x + m * (g - w * .5), 262, 1], [x + m * (g - w * .7), 226], [x + m * 1, 212 + y]], m < 0 ? .72 : .6, C, () => { I.sh([[x + m * g - w * 1.5, 221], [x + m * g + w * 1.5, 219], [x + m * g + w * 1.5, 270], [x + m * g - w * 1.5, 270]], -.34, 6); I.sh([[x + m * g - w * .7, 200], [x + m * g + w * .5, 198], [x + m * g + w * .4, 214], [x + m * g - w * .7, 215]], .3, 7); I.fold([[x + m * 4, 194], [x + m * (g - 2), 201], [x + m * (g + w), 196]], -.34, 7); }, 2.1); line(I, [[x + m * 5, 196], [x + m * (g - 3), 203]], [.4, 1.9, .3], { in: T }); line(I, [[x + m * (g - w * .5), 223], [x + m * g, 226], [x + m * (g + w * .8), 222]], [.3, 1.6, .3], { in: T }); line(I, [[x + m * (g + 2), 230], [x + m * (g - 2), 246], [x + m * (g + 1), 260]], [0, 1.7, .4], { in: T }); } };
      if (st < 3) {
        person(I, 'dale', st, 'look', { x: 142, y: 62 + b, s: .54, f: 1, cut: 214 }); legs(142, 27, 20, C); for (const m of [1, -1]) fore(I, 'dale', st, m, [142 + m * 66, 163], [142 + m * (m > 0 ? 62 : 80), 188], 14, 9, 1.05);
        person(I, 'greg', st, 'away', { x: 346, y: 64 + b, s: .52, f: 1, cut: 214 }); legs(346, 21, 15, C); for (const m of [1, -1]) fore(I, 'greg', st, m, [346 + m * 54, 176], [346 + m * 27, 196], 11, 7, 1);
      } else { sunk(I, b); spilled(I, b, legs); }
      coffee(I, st);
    },
    /* him, in the way */
    block(I, br) {
      person(I, 'dale', 1, 'smirk', { x: 90, y: 62 + (br < 0 ? 1 : 0), s: .76, f: -1 });
      /* a hand up on the frame, as if he was only leaning */ fore(I, 'dale', 1, -1, [186, 190], [207, 147], 17, 11, 1.65, { open: 1 }); line(I, [[172, 176], [178, 196], [174, 222]], [0, 2.2, .4]);
    }
  };
  /* -> 640x270 of palette indices, clear where nothing is */
  D.scene = (name, st = 0, br = 0, o) => { const I = new KD.Ink(640, 270); I.rough = .7; if (name === 'kitchen') SC.kitchen(I); else if (name === 'block') SC.block(I, br); else SC[name](I, st, br, o); return I.d; };
})();
