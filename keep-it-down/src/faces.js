/* KEEP IT DOWN :: faces.js
   The four of them. One drawing each, three-quarter, light from the left, made the way a page is made: pencil the shapes, put the
   values down by hand, cut the values to six colours with hard Bayer, then ink on top with a line that is not steady.
   What is in here is what a face has when nothing is wrong with it. What goes wrong is different for each of them and lives with
   them, in people/. */
(function () {
  const KD = globalThis.KD, { clamp, lerp, hash, smooth, vnoise } = KD, K = 0, B = 1, G = 2, M = 3, R = 4, A = 5, SKIN = [K, G, M, B];
  const DT = KD.detail, bell = v => Math.exp(-v * v), el = (x, y, a, b, r = 0) => Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5, u = Math.cos(t) * a, v = Math.sin(t) * b; return [x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r)]; });
  /* how much something at x, y is inside a soft ellipse, 0..1: the one tool for pulling a drawing about */
  const push = (x, y, cx, cy, rx, ry) => bell(Math.hypot((x - cx) / rx, (y - cy) / ry));

  /* --------------------------------------------------------------- value map of a face: the parts everyone has */
  /* f: {e1:[x,y,w], e2:[x,y,w], n:[bridge x, tip x, tip y, half width], m:[x0,x1,y], chin, jaw} */
  function mould(I, f, st, e) {
    /* f.g: hollows and folds 0..1.2. f.red: under the eyes. f.sunk: near socket gone. Nobody gets any of it by default */
    const g = f.g || 0, [ax, ay, aw] = f.e1, [bx, by, bw] = f.e2, [nx, tx, ty, nw] = f.n, [m0, m1, my] = f.m, mc = (m0 + m1) / 2, red = f.red || 0;
    /* sockets: under the brow bone, into the corners */
    I.sh([[ax - aw * .62, ay - aw * .4], [ax, ay - aw * .74], [ax + aw * .66, ay - aw * .6], [ax + aw * .72, ay + aw * .22], [ax + aw * .2, ay + aw * .3], [ax - aw * .5, ay + aw * .2]], (-.2 - .1 * g) * (f.sock || 1), 3); I.sh([[bx - bw * .74, by - bw * .6], [bx, by - bw * .76], [bx + bw * .64, by - bw * .42], [bx + bw * .58, by + bw * .2], [bx - bw * .1, by + bw * .3], [bx - bw * .72, by + bw * .22]], (-.2 - .14 * g) * (f.sock || 1), 3); I.sh(el(ax + aw * .62, ay - 2, 4, 7), -.26, 2.4); I.sh(el(bx - bw * .64, by - 2, 4.4, 7.4), -.26, 2.6);
    /* tear trough: a slant from the inner corner out over the cheek. It deepens, it does not go round */
    for (const [x, y, w, s] of [[ax, ay, aw, -1], [bx, by, bw, 1]]) { I.fold([[x - s * w * .52, y + w * .16], [x - s * w * .2, y + w * .42], [x + s * w * .22, y + w * (.56 + .1 * g)]], -.16 - .3 * g, 3.4 + 1.6 * g, red * .8); I.fold([[x - s * w * .1, y + w * .3], [x + s * w * .3, y + w * .32], [x + s * w * .56, y + w * .14]], -.1 - .16 * g, 2.6, red * .4); I.sh(el(x + s * w * .1, y + w * .28, w * .3, 1.5), .1, 1); }
    /* nose */
    I.sh([[nx + 1, ay - 8], [nx + 4, ay], [nx + 4.4, ay + 8], [tx + nw + 3, ty - 7], [tx + nw + 4, ty], [tx + nw - 2, ty + 2], [tx + 3.4, ty - 3], [tx + 4, ty - 14], [nx, ay + 2]], -.36, 1.3); I.sh([[nx - 4, ay - 3], [nx - .6, ay - 3], [nx - .4, ay + 6], [tx + 3, ty - 9], [tx + 3.2, ty - 4], [tx - 1, ty - 1], [tx - 4, ty - 5], [tx - 2, ty - 13], [nx - 4, ay + 6]], .22, 1.6); I.sh(el(tx - .6, ty - 4, 2.6, 2.4), .14, 1.2); I.sh([[tx - nw, ty - .6], [tx - 2, ty + 1.4], [tx + 5, ty + 1], [tx + nw + 2, ty - 1], [tx + nw + 3, ty + 3], [tx + 3, ty + 5.4], [tx - nw + 1, ty + 4]], -.4, 1.4);
    /* philtrum, muzzle, under the lip, chin */ if (!I.small) {
    I.sh([[mc - 1.6, ty + 4], [mc + 1.6, ty + 4], [mc + 2, my - 3], [mc - 1.2, my - 3]], -.12, 1); I.sh([[m0 + 2, my - 7], [mc - 2, my - 8], [mc - 2.4, my - 4], [m0 + 4, my - 3.4]], .16, 2); I.sh([[m0 + 3, my + 4.6], [mc, my + 5.8], [m1 - 2, my + 4.8], [m1 - 4, my + 9.6], [mc, my + 11], [m0 + 6, my + 9]], -.34 - .1 * g, 2); I.sh(el(mc - 2, f.chin - 4.4, 7, 3.6), .16, 2.8); I.fold([[mc + 1, f.chin - 6], [mc + 2, f.chin - 1]], -.14, 1.6); } else I.sh([[m0 + 4, my + 4], [m1 - 3, my + 4], [m1 - 5, my + 9], [m0 + 8, my + 9]], -.4, 2);
    /* the fold from nose to mouth, and on down past the corner */
    I.fold([[tx + nw + 2, ty - 2], [m1 + 3, my - 7], [m1 + 5, my + 2]], -.2 - .24 * g, 3 + g); I.fold([[tx - nw, ty - 1], [m0 - 3, my - 7], [m0 - 4, my]], -.13 - .2 * g, 2.6 + g); if (g) { I.fold([[m1 + 2, my + 1], [m1 + 3, my + 8], [m1 - 1, f.chin - 4]], -.12 - .3 * g, 2.4 + g, 0); I.fold([[m0 - 1, my + 1], [m0 - 1, my + 8], [m0 + 3, f.chin - 4]], -.1 - .2 * g, 2.2); }
    /* hollow of the cheek: a wedge under the bone, running to the corner of the mouth */
    if (f.hollow !== 0) { const h = (.05 + .5 * g) * (f.hollow || 1); I.sh([[bx + bw * .8, by + bw * .72], [bx + bw * .2, by + bw * 1.02], [m1 + 5, my - 6], [m1 + 6, my + 5], [bx + bw * .6, my + 7], [bx + bw * 1.1, my - 10]], -h * .8, 6); I.sh([[ax - aw * .9, ay + aw * 1.02], [ax - aw * .3, ay + aw * 1.12], [m0 - 4, my - 6], [m0 - 6, my + 5], [ax - aw * .8, my + 4]], -h * .7, 5); }
    if (f.sunk) { I.sh(el(bx + bw * .05, by - 1, bw * .66, bw * .54), -.3, 4, .3); I.sh([[bx + bw * .7, by + bw * .9], [m1 + 8, my - 9], [m1 + 9, my + 3], [bx + bw * .9, my + 1]], -.34, 4); }
    if (g > .6) { I.fold([[bx - bw * .5, by - bw * .7], [bx - bw * .62, by - bw * 1.1]], -.4, 2); I.fold([[ax + aw * .5, ay - aw * .8], [ax + aw * .56, ay - aw * 1.2]], -.3, 1.8); }
  }
  /* cut the face. Close up the values run long and the surface goes on afterwards: furrows, pores */
  function skin(I, face, f, st) {
    if (!I.hi) return I.cut(SKIN); const g = f.g || 0, F = f.fur || []; for (const p of F) { I.fold(p, -.2 - .1 * g, 2.6); I.fold(p.map(([x, y]) => [x + .4, y + 2.6]), .13, 2.4); } I.fold([[f.e1[0] - 6, f.e1[1] - f.e1[2] * .72], [f.e1[0] + 2, f.e1[1] - f.e1[2] * .8]], .12, 4); I.fold([[f.e2[0] - 2, f.e2[1] - f.e2[2] * .78], [f.e2[0] + 8, f.e2[1] - f.e2[2] * .66]], .14, 4); DT.nose(I, f, 0); I.cut(SKIN, { flat: .04, grit: .8, blur: 7, curve: .58 });
    DT.pores(I, face, .007 + .006 * g + (f.pore || 0) * .55, 4); DT.nose(I, f, 1); F.forEach((p, k) => DT.furrow(I, p, 1.3 + .6 * g, face, k % 2 && g < .6 ? G : K)); const [tx, ty, nw] = f.n.slice(1), [m0, m1, my] = f.m;
    for (const [a, b, c, w] of [[[tx + nw + 4, ty - 1], [m1 + 6, my - 8], [m1 + 7, my - 1], 1.1], [[tx - nw - 2, ty + 1], [m0 - 5.4, my - 6], [m0 - 6, my + 1], .9], [[m1 + 3, my + 3], [m1 + 5.6, my + 8], [m1 + 3, my + 13], 1.2 * g], [[m0 - 3, my + 3], [m0 - 3.6, my + 8], [m0 - 1, my + 12], g]]) if (w > .3) I.line([a, b, c], [.3, w, 0], K, { in: face, rough: 1.5 });
  }
  /* short pen strokes laid across a dark. a, b: the ends of the row; d: which way each one goes */
  const hatch = (I, a, b, n, d, c, o = {}) => { if (I.small || I.hi) return; for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(a[0], b[0], t) + (hash(k, n, 2) - .5) * 2, y = lerp(a[1], b[1], t) + (hash(k, n, 3) - .5) * 2, l = .6 + hash(k, n, 4) * .7; I.line([[x, y], [x + d[0] * l * .5 + (o.bow || 0), y + d[1] * l * .5], [x + d[0] * l, y + d[1] * l]], [.6, 1, .3], c, { in: o.in, over: o.over }); } };

  /* ------------------------------------------------------------- features, in ink */
  /* from across the room an eye is a lash line, two whites and a pupil */
  function tiny(I, o) {
    const { x, y, w, side, e, st } = o, [cx, cy] = I.P([x, y]), n = Math.max(6, Math.round(w * I.s)), x0 = Math.round(cx - n / 2), y0 = Math.round(cy) - 1, open = o.open, f = I.P([1, 0])[0] > I.P([0, 0])[0] ? 1 : -1, gx = clamp(Math.round((e.gx || 0) * 2), -2, 2) * f, px = x0 + (n >> 1) - 1 + gx;
    for (let i = 0; i < n; i++) I.px(x0 + i, y0 - (i > 0 && i < n - 1 ? 1 : 0), K); if (open < .12) { for (let i = 1; i < n - 1; i++) I.px(x0 + i, y0, side < 0 ? M : G); return; }
    const rows = open > .52 ? 3 : 2; for (let j = 0; j < rows; j++) for (let i = 1; i < n - 1; i++) { if (j === rows - 1 && (i < 2 || i > n - 3)) continue; const u = x0 + i; I.px(u, y0 + j, u === px || u === px + 1 ? K : side > 0 && i > n - 3 ? M : B); } for (let i = 2; i < n - 1; i++) I.px(x0 + i, y0 + rows, side < 0 && st < 2 ? M : G);
  }
  function eye(I, o) {
    if (I.small) return tiny(I, o); if (I.hi) { const n = I.no; I.ink = true; DT.eye(I, o); I.ink = false; I.no = n + 400; return; } const { x: cx, y: cy, w, side, e, st } = o, open = clamp(o.open, 0, 1.3), X = t => cx + side * (t - .5) * w, H = w * .34, N = 9, up = [], dn = [], cr = [], lit = side < 0, slant = o.slant || 0;
    for (let i = 0; i <= N; i++) { const t = i / N, base = cy + lerp(1, -1 + slant, t), a = Math.pow(Math.sin(Math.PI * Math.pow(t, .82)), .75), b = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.2)), .85); up.push([X(t), open < .06 ? base + b * w * .1 : base - a * H * open + (o.hood || 0) * smooth(.3, 1, t) * 1.7]); dn.push([X(t), base + b * w * .15]); cr.push([X(t * 1.06 - .02), base - lerp(w * .16, H * 1.12 + w * .11 * (o.lid || 1), Math.pow(Math.sin(Math.PI * clamp(t * .92 + .05)), .7))]); }
    if (open >= .06) {
      const ball = I.shape(up.concat(dn.slice(1, -1).reverse())), r = w * .2, ix = cx + (e.gx || 0) * w * .27 - .4, iy = cy - w * .075 + (e.gy || 0) * w * .12 + clamp(.85 - open) * w * .13; I.begin(ball, lit ? 1 : .94); I.sh([[X(-.1), cy - 14], [X(1.1), cy - 14], [X(1.1), cy - H * open * .34], [X(.5), cy - H * open * .5], [X(-.1), cy]], lit ? -.4 : -.55, 1.2); I.sh([[X(.72), cy - 9], [X(1.2), cy - 9], [X(1.2), cy + 9], [X(.8), cy + 9]], -.4, 1.5); I.sh([[X(.2), cy - 9], [X(-.2), cy - 9], [X(-.2), cy + 9], [X(.12), cy + 9]], -.3, 1.2, st > 1 ? .6 : 0); I.cut([K, G, M, B], { grit: .5 });
      const ring = q => el(ix, iy, q, q); I.fill(ring(r * 1.04), K, { in: ball }); I.fill(ring(r * .8), G, { in: ball }); I.fill([[ix - r, iy + r * .1], [ix + r, iy + r * .1], [ix + r * .5, iy + r * .84], [ix - r * .5, iy + r * .84]], M, { in: I.shape(ring(r * .8), ball), k: .6 }); for (let k = 0; k < 7; k++) { const a = .3 + k * .42; I.line([[ix + Math.cos(a) * r * .45, iy + Math.sin(a) * r * .45], [ix + Math.cos(a) * r * .78, iy + Math.sin(a) * r * .78]], .8, k & 1 ? K : M, { in: ball, rough: 0 }); } I.fill(ring(r * .46 * (e.pup || 1)), K, { in: ball });
      const c = Math.max(1, Math.round(I.s * .8)), h = I.P([ix - r * .36, iy - r * .36]); for (let a = 0; a < c; a++) for (let b = 0; b < c; b++) if (ball.m[Math.round(h[1] + b) * I.w + Math.round(h[0] + a)]) I.px(h[0] + a, h[1] + b, B);
      if (st > 1) for (let k = 0; k < st; k++) I.line([[X(.96 - k * .04), cy + 1 - k * 1.4], [X(.82), cy + .6 - k], [X(.72 - k * .03), cy + 1.2 - k]], .8, R, { in: ball });
      I.line(dn.slice(1), [.4, 1, 1.3], lit && st < 2 ? G : K); I.line(dn.slice(2, -1).map(([x, y]) => [x, y + w * .07]), [0, .9, 0], M); I.line(up, [1.1, 2.7, 2.5], K, { rough: .4 }); I.line([up[N], [X(1.1), up[N][1] + .8 + (o.hood || 0) * .6]], 1.3, K);
      for (let k = 2; k < N; k++) I.line([up[k], [up[k][0] + side * (.6 + k * .18), up[k][1] - 1.5 - (k > 4 ? .8 : 0)]], .8, K, { rough: 0 });
    } else { I.line(up, [1.2, 2.6, 1.8], K); for (let k = 2; k < N; k++) I.line([up[k], [up[k][0] + side * .8, up[k][1] + 2]], .8, K); }
    I.line(cr.slice(1), [.5, 1.3, .7], K); if (st) I.line(cr.slice(2, -1).map(([x, y]) => [x, y - 1.7]), [0, .9, 0], lit ? G : K); for (let k = 0; k < 2 + st; k++) { const y = cy - 1 + k * 1.7; I.line([[X(1.1), y], [X(1.22 + .04 * st), y + (k - 1) * 1.3]], [.9, .8, 0], lit ? G : K); }
  }
  /* eyebrow: hair by hair along a line */
  function brow(I, p, w, n, seed) { const q = KD.curve(p), m = q.length - 1, s = Math.sign(q[m][0] - q[0][0]); if (I.hi) { I.line(p, [w * .5, w * .7, .5], K); I.ink = true; for (let k = 0; k < n * 5; k++) { const t = hash(k, seed, 5), a = q[Math.floor(t * m)], h = hash(k, seed, 1), v = hash(k, seed, 2) - .5, th = w * lerp(1.05, .4, t) * (t < .1 ? .7 : 1), x = a[0], y0 = a[1] + v * th * 1.5; I.line([[x, y0 + .7], [x + s * (1 + 1.6 * t), y0 - .7 + t * .9], [x + s * (1.7 + 2.6 * t) * (.8 + h * .5), y0 - 1.6 * (1 - t) - .3 + t * 1.4]], [.9, 1, .3], h > .86 ? G : h > .8 ? M : K, { rough: 0 }); } I.ink = false; return; } I.line(p, [w * .5, w * .8, .6], K); if (I.small) return; for (let k = 0; k < n; k++) { const t = k / n, a = q[Math.floor(t * m)], h = hash(k, seed, 1), th = w * lerp(.8, .3, t); I.line([[a[0] - s * .4, a[1] + th * (.9 - h * .6)], [a[0] + s * (1.4 + 2.4 * t), a[1] - th * (.7 + h * .5) + t * 1.4]], [1, 1.1, .4], K, { rough: 0 }); } }
  function mouth(I, o, face) {
    const { x0, x1, y, e, st, full = 1 } = o, g = 0; if (I.small) { const c = (e.c || 0) * 1.1, u = e.sm || 0; I.line([[x0, y + c], [lerp(x0, x1, .3), y - .6], [lerp(x0, x1, .7), y - .6], [x1, y + c - u]], 1.2, K, { keep: 1 }); return; } if (I.hi) { const n = I.no; I.ink = true; DT.mouth(I, o, face); I.ink = false; I.no = n + 400; return; }
    const mo = e.mo || 0, n = 10, top = [], ln = [], ob = [], bot = [], c = e.c || 0, s = e.sm || 0, mid = []; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), a = Math.sin(Math.PI * t), b = Math.pow(a, .7), m = y + lerp(c, c - s, t) * (1 - b * .85) + .6 * bell((t - .45) / .12) + (i % 2 ? .25 : -.1); top.push([x, m - b * 3.7 * full + 1.2 * bell((t - .42) / .09)]); ln.push([x, m]); ob.push([x, m + mo * 5.6 * b]); bot.push([x, m + mo * 5.6 * b + b * 4.9 * full]); mid.push([x, m + mo * 5.6 * b + b * 2.6 * full]); }
    const U = I.begin(I.shape(top.concat(ln.slice().reverse())), .46 - .06 * g); I.sh([[lerp(x0, x1, .5), y - 9], [x1 + 3, y - 9], [x1 + 3, y + 9], [lerp(x0, x1, .6), y + 9]], -.18, 2); I.cut(SKIN); const L = I.begin(I.shape(ob.concat(bot.slice().reverse())), .66 - .08 * g); I.sh([[lerp(x0, x1, .55), y - 2], [x1 + 3, y - 2], [x1 + 3, y + 18], [lerp(x0, x1, .66), y + 18]], -.26, 3); I.sh(el(lerp(x0, x1, .36), y + 2.6 + mo * 5.6, 3.6, 1.1), .24, .9); I.cut(SKIN);
    for (let k = 0; k < 6; k++) { const i = 2 + k; I.line([[mid[i][0], ob[i][1] + .6], [mid[i][0] + .3, mid[i][1] + (k & 1)]], .8, st > 1 ? K : G, { in: L }); } if (mo > .05) { const q = I.fill(ln.concat(ob.slice().reverse()), K); if (mo > .5) I.fill([[lerp(x0, x1, .22), y - 2], [lerp(x0, x1, .76), y - 2], [lerp(x0, x1, .7), y + 1.4], [lerp(x0, x1, .28), y + 1.4]], st > 1 ? M : B, { in: q }); }
    I.line(ln, [1.5, 1.9, 2], K); I.line(bot.slice(3, 8), [0, 1, .4], K); I.line([[x0 + 1, ln[0][1]], [x0 - 2, ln[0][1] + (c > 0 ? 2.4 : -1)]], 1.3, K); I.line([[x1 - 1, ln[n][1]], [x1 + 2.4, ln[n][1] + (c - s > 0 ? 2.8 : -2)]], 1.6, K);
    if (st > 1) { I.line([[lerp(x0, x1, .56), y + 1 + mo * 5.6], [lerp(x0, x1, .56) + .5, y + 4.6 + mo * 5.6]], 1.2, K); if (st > 2) I.line([[lerp(x0, x1, .56) + 1, y + 1.6 + mo * 5.6], [lerp(x0, x1, .56) + 1, y + 4 + mo * 5.6]], .8, A); }
  }

  /* ------------------------------------------------------------------- hair */
  /* level of one strand: clumped, dark at the root and under the bend, light where it turns to the lamp */
  const HL = (seed, o) => (u, t, k) => o.base + (vnoise(k * .31, seed, 2) - .5) * o.clump + o.shine * bell((t - o.at) / o.wd) - .3 * bell(t / .07) - (o.under || 0) * smooth(.45, 0, u) - (o.low || 0) * smooth(.55, 1, t);
  function mass(I, a, b, n, C, seed, o, st) { const S = I.fill(a.concat(b.slice().reverse()), K); I.strands(a, b, Math.round(n * Math.max(.8, I.s)), C, HL(seed, o), { seed, rag: o.rag === undefined ? .03 : o.rag, jit: .34, wave: o.wave || .03 }); I.trace(S.p, 1.3, K, { rough: 1.3 }); return S; }
  /* single hairs that will not lie down */
  const loose = (I, list, n, st, c1, c2, w = 1) => { for (let k = 0; k < n; k++) { const [a, b, c, d] = list[k % list.length], j = q => (hash(k, q, st + 3) - .5) * 6; I.ink = true; I.line([a, [b[0] + j(1), b[1] + j(2)], [c[0] + j(3), c[1] + j(4)], [d[0] + j(5) * 1.4, d[1] + j(6) * 2]], [w, w, .4], hash(k, 7, st) > .4 ? c1 : c2); I.ink = false; } };

  /* ----------------------------------------------------------------- cloth */
  const wear = (I, p, t, C, f, o = {}) => { const S = I.begin(I.shape(p), t); if (f) f(S); I.cut(C, { grit: 1.3, blur: 3, flat: I.hi ? .15 : .5 }); if (I.hi) DT.weave(I, S); I.trace(S.p.concat([S.p[0]]), o.w || 2, K); return S; };
  const crease = (I, list, S) => { for (const [p, w] of list) I.line(p, w || [.3, 2, .5], K, { in: S }); };
  /* a neck: under-chin shadow, two tendons, and later the skin giving where it meets the collar */
  function throat(I, p, st, q) { const S = I.begin(I.shape(p), q.t || .64), g = q.g || 0; I.sh(q.shade, -.3, 5); I.sh(q.chin, -.44, 5); for (const t of q.cords) I.fold(t, -.16 - .2 * g, 3 + g); if (q.red) I.fold(q.collar, -.3, 7, q.red); I.cut(SKIN, { flat: I.hi ? .06 : .5, blur: 5, curve: .6 }); if (I.hi) DT.pores(I, S, .012, 14); for (const t of q.cords) I.line(t, I.hi ? [0, .5 + .4 * g, 0] : [.3, 1 + .5 * g, .3], K, { in: S }); if (q.red) hatch(I, q.collar[0], q.collar[q.collar.length - 1], 9, [2, -5], K, { in: S }); return S; }

  const PPL = {}; KD.draw = { people: PPL, eye, kit: { clamp, lerp, hash, smooth, vnoise, K, B, G, M, R, A, SKIN, DT, bell, el, mould, skin, hatch, eye, brow, mouth, mass, loose, wear, crease, throat, HL, push } };





  /* ------------------------------------------------------------- a close-up */
  /* put somebody on a board: eyes at x, y. What a stage does to a head or a pair of shoulders belongs to that person, not to this.
     Optional on a person: tilt[st], up[st], head[st], body[st] = (x, y) => [x, y], fray[st] = { px, side(u, v) }, sink[st], late(I, st, e, H, BODY) after everything */
  KD.draw.put = (I, who, st, ex, o) => {
    const p = PPL[who], e = Object.assign({}, p.ex[ex] || Object.values(p.ex)[0]), s = o.s, f = o.f || p.flip || 1; if (o.open) e.mo = 1; if (o.shut) e.op = 0; I.rough = o.small ? .5 : .8; I.small = !!o.small; I.bare = !!o.bare; I.hi = !o.small && s > 2.2;
    const rot = ((e.tilt || 0) + (o.tilt === undefined ? p.tilt[st] : o.tilt)) * Math.PI / 180, H = () => { I.bend = p.head[st]; I.at(o.x, o.y, s, rot * f, f); }, px = -Math.sin(rot) * 40 * s * f, Bd = () => { I.bend = p.body[st]; I.at(o.x + (p.neck || 0) * s * f + px * .4, o.y - 13 * s - p.up[st] * s, s, 0, f); };
    p.draw(I, st, e, H, Bd); const sn = p.sink && p.sink[st] !== undefined ? p.sink[st] : 1; if (I.hi && sn) I.sink(8.5 * s * sn, (x, y) => { const u = (x - o.x) * f / s, v = (y - o.y) / s; return lerp(lerp(.22, 1.25, smooth(-24, 34, u)), 1.5, smooth(34, 84, v)); });
    const fr = p.fray && p.fray[st]; if (fr) I.erode(fr.px * s * .5, (x, y) => fr.side((x - o.x) * f / s, (y - o.y) / s)); if (p.late) p.late(I, st, e, H, Bd, o); I.bend = null; I.small = I.bare = false; if (o.small) I.hi = false; I.at(0, 0, 1); return I;
  };
  /* one close-up: 480x270 of palette indices, clear where there is nobody */
  KD.draw.portrait = (who, st, ex, o) => { const I = KD.draw.put(new KD.Ink(o.w || 480, o.h || 270), who, st, ex, o); if (I.hi) I.halo(44); else I.outline(0); return I.d; };
  Object.assign(KD.draw, { el, hatch, SKIN });
})();
