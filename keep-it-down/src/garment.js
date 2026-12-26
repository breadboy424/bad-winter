/* KEEP IT DOWN :: garment.js
   Clothes and hands, for everybody, near and far. A garment is a shape with a value and a relief: folds are drawn as ridges, and the lamp
   (upper left, the same as on the faces, it turns round with a flipped person) finds one side of them. Cut to the palette with the same Bayer.
   All points are in the units of whatever I.at() or BODY() is set to. Sizes follow I.s, so the same call works at 960x540 and in a room;
   below about 1.3 px to the unit it drops stitches, seams and nails by itself and keeps folds, edges and fingers.

   const G = KD.garment, c = G.panel(I, points, { C, t, mat, cast, wear, seed, in, floor })
     C ramp, dark to light: G.WOOL sage, G.CANVAS mustard, G.LINEN bone, G.DARK trousers, G.SKIN. t how light, .3 .. .8. mat 'knit' 'cotton' 'canvas' 'cord' 'check' 'plain'. top, floor: where the lights and the darks level off.
     cast: units of shadow it throws on what is already drawn. wear: 0..3, crumpled, then pulled.
   then any of these, all of them return c:
     c.limb(a, b, ra, rb)            round like an arm from a to b; also turns the grain that way
     c.round(units, depth)           turns away at its own edges      c.dome(x, y, rx, ry, depth)   a chest, the ball of a shoulder, a belly
     c.fold(points, depth, width, { a, b, hard })   a ridge (depth > 0) or a groove. 1 is an ordinary fold. a, b: strength at either end. hard: one side steep
     c.pull(from, [p, q], n, depth, width)          n folds out of one point (shoulder, button, armpit) toward somewhere between p and q
     c.bunch(a, b, r, n, depth)      pushed together along a..b: elbow, waist, over a cuff. r: half the width of it
     c.crease(points, width, depth)  the one real dark, where cloth goes under cloth
     c.seam(points, { pucker })      a sewn line     c.sh(points, amount, soft)   plain light or dark, as Ink.sh     c.ribs(a, b, pitch, depth, r) , c.band(points, pitch, depth)   knit ribs along a..b, or across a strip
     c.stain(points, r, k)           scab bleed, after the cut. Only where something is wrong under the cloth
     c.cut()                         paints it. Returns the shape, for { in: S }
   Whole pieces, each painted at once:
     G.collarBack(I, o) before the neck, G.collar(I, o) after it. o: { l, r: where it meets the neck each side, dip: the middle front, fall, spread, stand, C, t, st, open }
     G.placket(I, { a, b, w, at: [0..1], r, st, C, t })     G.button(I, x, y, r)     G.lapel(I, { roll: [top, bottom], pts, C, t })     G.strip(I, points, w, { pitch, C, t }) ribbed band
     G.sleeve(I, { a, b, ra, rb, C, t, mat, sag, st, elbow: 'a'|'b', cuff: 'rib'|'button'|'hem'|null })     G.elbow(I, p, r, dir, { C })
     G.hang(I, { top, under, out, end, r, C, t, mat, st })   a set-in sleeve hanging down: armhole seam from top to under, out the widest point of the shoulder, end where it leaves the picture. For busts and people on their feet
     G.arm(I, { sh, el, wr, r: [shoulder, elbow, wrist], C, t, mat, st, cuff, hand: { ... } })   upper arm, hand, forearm over both
     G.hand(I, { at: wrist, dir, side, pose, view, size, long, fat, sink, C, t, age, ground })
       dir: degrees, the way the fingers go: 0 right, 90 toward us, 180 left. side: 1 thumb on the right when the fingers come toward us (their right hand), -1 the other.
       view: 0 level, 90 from straight above. 90 is also the one for a hand laid on a chest or a lap seen from the front. size: wrist to fingertip, 66 units is right for a grown woman, 74 Greg, 82 Dale.
       pose: 'flat' 'fold' (over the other one) 'arm' (over the end of a chair arm) 'lap' 'hold' (a fistful of cloth) 'glass' (give glass: { r, h }) 'touch'. Or any part of a pose: { pose: 'flat', curl: [[..4], [..4], [..4]], spread: [..4], thumb: [out, down, bend, bend], roll, pitch }
       long: 1.3 fingers past their length. fat: 1.35 swollen tight. sink: 0..1 going under the surface it lies on. ground: false for no shadow under it. */
(function () {
  const KD = globalThis.KD, { clamp, lerp, smooth, hash, vnoise } = KD, K = 0, B = 1, Gr = 2, M = 3, R = 4, CLEAR = 255, rad = v => v * Math.PI / 180, bell = v => Math.exp(-v * v);
  const WOOL = [K, Gr, M], CANVAS = [K, Gr, M, B], LINEN = [K, Gr, M, B], DARK = [K, Gr, Gr, M], SKIN = [K, Gr, M, B], DN = [K, M, K, Gr, K, R];
  const LX = -.62, LY = -.66;
  const by = (I, x, y) => I.hi ? KD.fine(x, y) : KD.bayer(x, y), small = I => I.small || I.s < 1.3, flipOf = I => I.P([1, 0])[0] < I.P([0, 0])[0] ? -1 : 1;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  /* f with the board taking plain pixels */
  const raw = (I, f) => { const P = I.P; I.P = p => p; const r = f(); I.P = P; return r; };
  /* the mean of what is round each pixel, only over the shape itself */
  function soften(a, S, w, h, r, out = new Float32Array(w * h)) {
    if (r < 1) { out.set(a); return out; } const x0 = Math.max(0, S.x0), x1 = Math.min(w - 1, S.x1), t = new Float32Array(w * h), c = new Float32Array(w * h), m = S.m;
    for (let y = S.y0; y <= S.y1; y++) { let s = 0, n = 0; for (let x = x0 - r; x <= x1; x++) { const e = x + r, b = x - r - 1; if (e <= x1 && m[y * w + e]) { s += a[y * w + e]; n++; } if (b >= x0 && m[y * w + b]) { s -= a[y * w + b]; n--; } if (x >= x0) { t[y * w + x] = s; c[y * w + x] = n; } } }
    for (let x = x0; x <= x1; x++) { let s = 0, n = 0; for (let y = S.y0 - r; y <= S.y1; y++) { const e = y + r, b = y - r - 1; if (e <= S.y1) { s += t[e * w + x]; n += c[e * w + x]; } if (b >= S.y0) { s -= t[b * w + x]; n -= c[b * w + x]; } if (y >= S.y0) out[y * w + x] = n ? s / n : 0; } } return out;
  }
  /* px to the shape, outside it, in one box of the board */
  function away(S, w, x0, x1, y0, y1) {
    const D = new Float32Array(S.m.length), g = (x, y) => x < x0 || x > x1 || y < y0 || y > y1 ? 1e4 : D[y * w + x];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) D[y * w + x] = S.m[y * w + x] ? 0 : Math.min(g(x - 1, y) + 1, g(x, y - 1) + 1, g(x - 1, y - 1) + 1.41, g(x + 1, y - 1) + 1.41); for (let y = y1; y >= y0; y--) for (let x = x1; x >= x0; x--) { const i = y * w + x; if (D[i]) D[i] = Math.min(D[i], g(x + 1, y) + 1, g(x, y + 1) + 1, g(x + 1, y + 1) + 1.41, g(x - 1, y + 1) + 1.41); } return D;
  }
  /* a shadow on whatever is already there, from something the shape of S lying over it. r: units */
  function cast(I, S, r, k = 1, o = {}) {
    if (I.mute) return; const { w, h, d } = I, f = flipOf(I), Rr = Math.max(1.5, r * I.s), dx = Math.round(-LX * f * Rr * .5), dy = Math.round(-LY * Rr * .6), x0 = Math.max(0, S.x0 - Rr | 0), x1 = Math.min(w - 1, S.x1 + Rr * 2 | 0), y0 = Math.max(0, S.y0 - Rr | 0), y1 = Math.min(h - 1, S.y1 + Rr * 2 | 0), D = away(S, w, x0, x1, y0, y1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x; if (S.m[i] || d[i] === CLEAR || (o.in && !o.in.m[i])) continue; const X = clamp(x - dx, x0, x1), Y = clamp(y - dy, y0, y1), g = 1 - D[Y * w + X] / Rr; if (g <= 0) continue; if (by(I, x, y) < g * 1.2 * k) d[i] = DN[d[i]]; if (by(I, x + 5, y + 3) < (g - .45) * k) d[i] = DN[d[i]]; }
  }

  class Cloth {
    constructor(I, pts, o = {}) {
      this.I = I; this.o = o; const S = this.S = pts.m ? pts : I.shape(pts, o.in); if (S.x0 === undefined) { S.x0 = 0; S.x1 = I.w - 1; } this.far = small(I); this.f = flipOf(I); this.post = []; if (I.mute) return this;
      const n = I.w * I.h; this.v = new Float32Array(n); this.h = new Float32Array(n); this.dk = new Float32Array(n); this.seed = o.seed || 1; const st = o.wear || 0; if (st) this.crumple(this.far ? .5 : [0, .5, .8, 1][st]);
    }
    each(f, S = this.S) { const w = this.I.w, m = this.S.m; for (let y = Math.max(S.y0, this.S.y0); y <= Math.min(S.y1, this.S.y1); y++) for (let x = Math.max(S.x0, this.S.x0); x <= Math.min(S.x1, this.S.x1); x++) { const i = y * w + x; if (m[i]) f(i, x, y); } return this; }
    /* every pixel within r px of a line: f(i, how far, 0..1 along it, which side, x, y) */
    along(pts, r, f) {
      let p = KD.curve(pts.map(this.I.P)); const k = Math.max(1, Math.floor(p.length / 26)); p = p.filter((_, i) => i % k === 0 || i === p.length - 1); const n = p.length - 1; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }
      const L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T = L[n] || 1;
      return this.each((i, x, y) => { let g = 1e9, t = 0, s = 1; for (let q = 0; q < n; q++) { const A = p[q], ux = p[q + 1][0] - A[0], uy = p[q + 1][1] - A[1], l = ux * ux + uy * uy || 1, z = clamp(((x - A[0]) * ux + (y - A[1]) * uy) / l), ex = x - A[0] - ux * z, ey = y - A[1] - uy * z, e = ex * ex + ey * ey; if (e < g) { g = e; t = (L[q] + z * (L[q + 1] - L[q])) / T; s = ux * ey - uy * ex < 0 ? -1 : 1; } } g = Math.sqrt(g); if (g <= r) f(i, g, t, s, x, y, T); }, { x0: Math.floor(a - r), x1: Math.ceil(b + r), y0: Math.floor(c - r), y1: Math.ceil(d + r) });
    }
    limb(a, b, ra, rb = ra, k = .8) {
      if (this.I.mute) return this; const A = this.I.P(a), Z = this.I.P(b), s = this.I.s, ux = Z[0] - A[0], uy = Z[1] - A[1], l = Math.hypot(ux, uy) || 1; this.grain = { A, ux: ux / l, uy: uy / l, r: t => lerp(ra, rb, clamp(t / l)) * s };
      return this.each((i, x, y) => { const ex = x - A[0], ey = y - A[1], r = lerp(ra, rb, clamp((ex * ux + ey * uy) / l / l)) * s, u = clamp((ey * ux - ex * uy) / l / r, -.985, .985); this.h[i] += Math.sqrt(1 - u * u) * r * k; });
    }
    round(units, dep = 1) { if (this.I.mute) return this; const D = this.I.reach(this.S), r = units * this.I.s, k = dep * units * this.I.s; return this.each(i => { const u = clamp(1 - D[i] / r); this.h[i] += k * Math.sqrt(1 - u * u * .98); }); }
    dome(x, y, rx, ry, dep) { if (this.I.mute) return this; const [X, Y] = this.I.P([x, y]), s = this.I.s; return this.each((i, a, b) => { const e = ((a - X) / rx / s) ** 2 + ((b - Y) / ry / s) ** 2; if (e < 5) this.h[i] += dep * s * Math.exp(-e); }); }
    fold(pts, dep = 1, wd = 3, o = {}) {
      if (this.I.mute) return this; const s = this.I.s, W = Math.max(1.3, wd * s), a = o.a || 0, b = o.b || 0, hard = o.hard === undefined ? .45 : o.hard; if (this.far) dep *= .9;
      return this.along(pts, W * 2.2, (i, d, t, sd) => { const e = Math.max(smooth(0, .3, t), a) * Math.max(smooth(1, .55, t), b), w = W * (.4 + .6 * e) * (sd > 0 ? 1 : 1 - hard * .75); const q = d / w; this.h[i] += dep * s * e * (.62 * bell(q) + .38 * Math.max(0, 1 - q * .8)); });
    }
    pull(from, to, n, dep = 1, wd = 3, o = {}) {
      if (this.I.mute) return this; const sd = this.seed * 7 + (from[0] * 3 | 0); if (this.far) n = Math.max(2, Math.ceil(n * .6)); for (let k = 0; k < n; k++) { const u = n > 1 ? k / (n - 1) : .5, h = hash(k, sd, 1), e = mix(to[0], to[1], clamp(u + (h - .5) * .5 / n)), l = .55 + .5 * hash(k, sd, 2), z = mix(from, e, l), nx = -(z[1] - from[1]), ny = z[0] - from[0], bw = (o.bow || .1) * (u - .5) * 2 + (hash(k, sd, 3) - .5) * .12, q = mix(from, z, .5); this.fold([mix(from, z, .05 + .26 * hash(k, sd, 5)), [q[0] + nx * bw, q[1] + ny * bw], z], dep * (.6 + .7 * hash(k, sd, 4)), wd * (.7 + .5 * h), { a: .4, hard: o.hard }); } return this;
    }
    bunch(a, b, r, n, dep = 1, o = {}) {
      if (this.I.mute) return this; const sd = this.seed * 11 + (a[0] * 5 | 0), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; if (this.far) n = Math.max(2, Math.round(n * .55));
      for (let k = 0; k < n; k++) { const t = (k + .5 + (hash(k, sd, 1) - .5) * .5) / n, c = [a[0] + dx * t, a[1] + dy * t], s = k & 1 ? 1 : -1, tl = (o.tilt || .3) * s * (.6 + .8 * hash(k, sd, 2)) * r, e0 = -s * r * 1.05, e1 = s * r * (.05 + .75 * hash(k, sd, 3)), pt = (e, m) => [c[0] - uy * e + ux * m, c[1] + ux * e + uy * m], bow = l / n * (o.bow === undefined ? .35 : o.bow); this.fold([pt(e0, -tl), pt((e0 + e1) / 2, bow), pt(e1, tl)], dep * (.7 + .6 * hash(k, sd, 4)), l / n * .42, { a: .8, hard: .6 }); } return this;
    }
    crease(pts, wd = 1, k = .5) { if (this.I.mute) return this; const W = Math.max(1, wd * this.I.s); return this.along(pts, W * 1.6, (i, d, t) => { const e = Math.sin(Math.PI * (.08 + .86 * t)); this.dk[i] = Math.max(this.dk[i], k * e * bell(d / (W * (.35 + .65 * e)))); }); }
    seam(pts, o = {}) {
      if (this.I.mute) return this; const s = this.I.s, st = this.o.wear || 0, pk = o.pucker === undefined ? .25 + .3 * st : o.pucker, sd = this.seed; if (this.far) return this.crease(pts, .8, .26);
      this.along(pts, 6 * s, (i, d, t, sg, x, y, T) => { const u = d / s; this.h[i] -= .5 * s * bell(u / .6); if (pk) this.h[i] += pk * s * bell((u - 1.6) / 2.2) * (vnoise(t * T / s * .5, sg * 3 + 9, sd) - .4) * 1.3; });
      if (o.stitch !== false) this.post.push(I => { const p = KD.curve(pts.map(I.P)), n = p.length - 1; let l = 0; for (let i = 1; i <= n; i++) { const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], q = Math.hypot(dx, dy) || 1; l += q; if ((l / s / .9 | 0) % 2) continue; const x = Math.round(p[i][0] - dy / q * s * 1.1), y = Math.round(p[i][1] + dx / q * s * 1.1), j = y * I.w + x; if (x >= 0 && y >= 0 && x < I.w && y < I.h && this.S.m[j] && I.d[j] !== R) I.d[j] = DN[I.d[j]]; } }); return this;
    }
    sh(p, amt, soft = 4) { if (this.I.mute) return this; const I = this.I, q = p.m ? p : I.shape(p), D = I.reach(q), z = Math.max(.6, soft * I.s); return this.each(i => { if (q.m[i]) this.v[i] += amt * smooth(0, 1, clamp((D[i] - .3) / z)); }, { x0: q.x0 || 0, x1: q.x1 === undefined ? I.w - 1 : q.x1, y0: q.y0, y1: q.y1 }); }
    ribs(a, b, pitch = 2.2, dep = .5, r = 0) { if (this.I.mute) return this; const A = this.I.P(a), Z = this.I.P(b), s = this.I.s, l = Math.hypot(Z[0] - A[0], Z[1] - A[1]) || 1, ux = (Z[0] - A[0]) / l, uy = (Z[1] - A[1]) / l, p = Math.max(3, pitch * s); return this.each((i, x, y) => { let u = (y - A[1]) * ux - (x - A[0]) * uy; if (r) u = Math.asin(clamp(u / (r * s), -.98, .98)) * r * s; this.h[i] += dep * p * .45 * Math.cos(u / p * Math.PI * 2); }); }
    band(pts, pitch = 2.2, dep = .5) { if (this.I.mute) return this; const p = Math.max(3, pitch * this.I.s); return this.along(pts, 1e4, (i, d, t, s, x, y, T) => { this.h[i] += dep * p * .45 * Math.cos(t * T / p * Math.PI * 2); }); }
    /* cloth that has been slept in: flat places with ridges between them */
    crumple(k) { const s = this.I.s, sd = this.seed + 40; return this.each((i, x, y) => { const u = x / s, v = y / s, a = vnoise(u * .07 + v * .02, v * .06, sd), b = vnoise(u * .13 - v * .04, v * .12, sd + 1); this.h[i] += k * s * (2.6 * Math.abs(a - .5) + 1.5 * Math.abs(b - .5)); }); }
    stain(pts, r, k = .7) { this.post.push(I => { I.bleed(pts, r, R, { k, in: this.S, on: [M, B, Gr] }); I.bleed(pts, r * .4, R, { k: k * .8, in: this.S }); }); return this; }
    /* what the cloth is made of, in value. u across the grain, v along it, in units */
    tex(u, v, x, y) {
      switch (this.o.mat) {
        case 'knit': { const cu = u / 2.5, fu = cu - Math.floor(cu), a = Math.abs(fu - .5) * 2, cv = v / 2.1 + a * .62, fv = cv - Math.floor(cv); return .1 * Math.cos(fv * Math.PI * 2) - .11 * bell(a / .26) + (hash(x, y, 5) - .5) * .05; }
        case 'cord': { const p = u / 2.2; return .11 * Math.cos(p * Math.PI * 2) * (.7 + .6 * vnoise(u, v * .2, 4)); }
        case 'canvas': return .022 * Math.cos((u + v) * 4.4) + (vnoise(u * .16, v * .16, 14) > .62 ? .05 : 0) + (hash(x, y, 5) - .5) * .06;
        case 'cotton': return (hash(x >> 1, y, 5) - .5) * .035;
        case 'check': { const a = u / 7 - Math.floor(u / 7), b = v / 7 - Math.floor(v / 7); return -.1 * ((a < .13) + (b < .13)); }
      } return 0;
    }
    cut() {
      const { I, S, h, v, dk, o, f } = this; if (I.mute) return S; if (o.cast) cast(I, S, o.cast, o.castk || 1);
      const { w, d } = I, H = I.h, s = I.s, far = this.far, C = o.C || WOOL, n = C.length - 1, base = o.t === undefined ? .5 : o.t, fl = o.floor === undefined ? .24 : o.floor, hi = o.top || Math.max(.7, base + .08), r1 = far ? 0 : Math.max(1, Math.round(.28 * s)), a = soften(h, S, w, H, r1), wide = soften(a, S, w, H, Math.max(2, Math.round(3.4 * s))), D = I.reach(S), g = this.grain, G0 = I.P([0, 0]), G1 = I.P([0, 1]), gl = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]) || 1, ax = (G1[0] - G0[0]) / gl, ay = (G1[1] - G0[1]) / gl, e1 = Math.max(1.6, .6 * s), kl = o.relief || .6, lx = -LX * f, ly = -LY, val = new Float32Array(w * H), tx = o.mat && !(far && o.mat !== 'check' && o.mat !== 'cord'), m = S.m;
      this.each((i, x, y) => {
        const c = a[i], l = x > 0 && m[i - 1] ? a[i - 1] : c, q = x < w - 1 && m[i + 1] ? a[i + 1] : c, u = y > 0 && m[i - w] ? a[i - w] : c, b = y < H - 1 && m[i + w] ? a[i + w] : c, gx = (q - l) / 2, gy = (b - u) / 2; let z = base + v[i] + kl * (gx * lx + gy * ly) / Math.sqrt(1 + gx * gx + gy * gy) * 1.35 - clamp((wide[i] - c) / s * .26, -.09, .34);
        if (tx) { let U, V; if (g) { const ex = x - g.A[0], ey = y - g.A[1]; V = ex * g.ux + ey * g.uy; const r = g.r(V); U = Math.asin(clamp((ey * g.ux - ex * g.uy) / r, -.98, .98)) * r; } else { V = (x - G0[0]) * ax + (y - G0[1]) * ay; U = (x - G0[0]) * ay * f - (y - G0[1]) * ax * f; } z += this.tex((U + (c - wide[i]) * .6) / s, V / s, x, y) * smooth(.12, .4, z); }
        if (D[i] < e1 * 2) { const dl = x > 0 ? D[i - 1] : D[i], dr = x < w - 1 ? D[i + 1] : D[i], du = y > 0 ? D[i - w] : D[i], db = y < H - 1 ? D[i + w] : D[i], ox = dl - dr, oy = du - db, on = Math.hypot(ox, oy) || 1, face = (ox * LX * f + oy * LY) / on, gate = smooth(.3, .55, vnoise(x * .05, y * .05, this.seed + 2)); z += face * (far ? (face > 0 ? .3 : .34) : face > 0 ? .22 : .16) * (far ? .5 + .5 * gate : gate) * clamp(1.4 - D[i] / e1); }
        if (z > hi) z = hi + (z - hi) * .4; if (z < fl) z = fl - (fl - z) * .3; val[i] = z - dk[i];
      });
      const gr = o.grit === undefined ? 1 : o.grit; this.each((i, x, y) => { const q = clamp(val[i] + ((vnoise(x * .23, y * .23, 7) - .5) * .06 + (hash(x, y, 3) - .5) * .04) * gr) * n, k = Math.min(n - 1, Math.floor(q)); let t = q - k; t = lerp(t, smooth(.2, .8, t), .3); if (t < .1) t = 0; else if (t > .92) t = 1; d[i] = C[t > by(I, x, y) * .92 + .04 ? k + 1 : k]; });
      for (const p of this.post) p(I); return S;
    }
  }
  const panel = (I, pts, o) => new Cloth(I, pts, o);

  /* ------------------------------------------------------------------ pieces */
  /* the two sides of a line, w0 .. w1 units apart */
  const sides = (pts, w0, w1 = w0, n = 14) => { const c = KD.curve(pts), m = c.length - 1, a = [], b = []; for (let i = 0; i <= n; i++) { const j = Math.round(i / n * m), p = c[j], q = c[Math.min(m, j + 1)], r = c[Math.max(0, j - 1)], l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, nx = -(q[1] - r[1]) / l, ny = (q[0] - r[0]) / l, w = lerp(w0, w1, i / n) / 2; a.push([p[0] + nx * w, p[1] + ny * w, i % n ? 0 : 1]); b.push([p[0] - nx * w, p[1] - ny * w, i % n ? 0 : 1]); } return a.concat(b.reverse()); };
  function strip(I, pts, w, o = {}) { const c = panel(I, sides(pts, w, o.w1 || w), Object.assign({ mat: null, cast: 1.6 }, o)); c.fold(pts, .7, w * .42, { a: 1, b: 1, hard: 0 }); if (o.pitch !== 0) c.band(pts, o.pitch || 2.4, o.dep || .55); if (o.more) o.more(c); return c.cut(); }
  function button(I, x, y, r, o = {}) {
    const [X, Y] = I.P([x, y]), q = Math.max(1, r * I.s), f = flipOf(I), c = o.C || [K, Gr, M, B], hi = c[c.length - 1], md = c[c.length - 2], lo = c[1]; if (I.mute) return; if (q < 1.8) { I.px(X, Y, hi); I.px(X + f, Y + 1, K); I.px(X, Y + 1, K); return; }
    for (let j = -Math.ceil(q) - 2; j <= q + 3; j++) for (let i = -Math.ceil(q) - 3; i <= q + 3; i++) { const e = Math.hypot(i, j) / q, s = Math.hypot(i - f * q * .35, j - q * .45) / q; if (e <= 1) { const k = (i * f * LX + j * LY) / q, rim = e > .74, v = rim ? .5 + .6 * k : .56 - .5 * k * e; I.px(X + i, Y + j, v > .86 ? hi : v > .3 + .3 * by(I, X + i | 0, Y + j | 0) ? md : v > .1 ? lo : K); } else if (s < 1.12 && by(I, X + i | 0, Y + j | 0) < 1.9 - s * 1.2) { const u = I.get(Math.round(X + i), Math.round(Y + j)); if (u !== CLEAR) I.px(X + i, Y + j, DN[DN[u]]); } }
    if (q > 4) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const z = q * .2; for (let j = 0; j < Math.max(1, q * .14); j++) for (let i = 0; i < Math.max(1, q * .14); i++) I.px(X + a * z + i, Y + b * z + j, K); }
  }
  /* the strip the buttons are on. st 2: it gapes between them */
  function placket(I, o) {
    const { a, b, w = 9, st = 0, r = 1.9 } = o, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, N = 16, gap = [0, 0, .8, 1.3][st], at = o.at || [.2, .5, .8], L = [], Q = []; for (let i = 0; i <= N; i++) { const t = i / N, near = Math.min(...at.map(q => Math.abs(q - t) * l)), g = gap * smooth(2, 12, near), p = mix(a, b, t); L.push([p[0] + nx * (w / 2 - g), p[1] + ny * (w / 2 - g)]); Q.push([p[0] - nx * (w / 2 - g), p[1] - ny * (w / 2 - g)]); }
    const c = panel(I, L.concat(Q.reverse()), Object.assign({ C: LINEN, t: .74, mat: 'cotton', cast: 1.3 }, o)); c.round(1.2, .5); for (const t of at) { const p = mix(a, b, t); for (const s of [-1, 1]) c.fold([[p[0], p[1] + 1], [p[0] + nx * s * w * .3, p[1] + ny * s * w * .3 + 2.4 * s]], .45, 1.5, { a: 1 }); if (st) c.fold([p, [p[0] + nx * w * .5, p[1] + ny * w * .5 - 3]], .7, 1.4, { a: 1 }); } if (!c.far) c.post.push(J => { for (const s of [-1, 1]) for (let q = 0; q < l; q += .3) { if ((q / .8 | 0) % 2) continue; const p = mix(a, b, q / l), z = J.P([p[0] + nx * s * (w / 2 - 1.3), p[1] + ny * s * (w / 2 - 1.3)]), g = J.get(Math.round(z[0]), Math.round(z[1])); if (g !== CLEAR) J.px(z[0], z[1], DN[g]); } });
    const S = c.cut(); for (const t of at) { const p = mix(a, b, t); button(I, p[0], p[1], r, { C: o.BC }); } return S;
  }
  /* shirt collar. The back of it stands behind the neck; the two leaves come off the neck itself, so there is nothing between */
  const COL = o => Object.assign({ fall: 19, spread: 15, stand: 7, C: LINEN, t: .76, mat: 'cotton', st: 0 }, o);
  function collarBack(I, q) { const o = COL(q), { l, r } = o, m = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 - o.stand * .3], c = panel(I, [[l[0] - 1, l[1] + 5], [l[0] - .6, l[1] - 2], [m[0], m[1] - 1.6], [r[0] + .6, r[1] - 2], [r[0] + 1, r[1] + 5], [m[0], m[1] + 14]], { C: o.C, t: o.t - .26, floor: .36, mat: o.mat }); c.crease([[l[0], l[1] + 1], [m[0], m[1] + 2.4], [r[0], r[1] + 1]], 2.6, .22); return c.cut(); }
  function collar(I, q) {
    const o = COL(q), { l, r, dip, fall, spread, st } = o, gap = o.open || 0, out = {};
    for (const [n, side] of [[r, 1], [l, -1]]) { const dx = dip[0] + side * gap, top = [n[0] + side * 1.4, n[1] - 1.6], ro = [lerp(n[0], dx, .5) + side * 1.5, lerp(n[1], dip[1], .62)], pt = [dip[0] + side * (spread + gap * .5), dip[1] + fall], back = [n[0] + side * 9, n[1] + 9];
      const c = panel(I, [[n[0] - side * .6, n[1] + 1, 1], top, [n[0] + side * 5.6, n[1] + 3], back, [lerp(back[0], pt[0], .5) + side * .6, lerp(back[1], pt[1], .5) + 1], [pt[0], pt[1], 1], [lerp(pt[0], dx, .55), lerp(pt[1], dip[1], .5) + .6], [dx, dip[1], 1], ro], { C: o.C, t: o.t - (side > 0 ? .1 : 0), mat: o.mat, cast: 3.2, seed: 3 + side, wear: st > 1 ? 1 : 0 });
      /* it rolls over a stand: high near the neck, falling off toward the point */
      c.fold([[n[0] + side * 3.4, n[1] + 2], [ro[0] + side * 3.6, ro[1] + 3], [dx + side * 3, dip[1] + 3.6]], 1.6, 4.4, { a: 1, b: .6, hard: 0 }); c.fold([[back[0] - side * 2, back[1] + 2], [lerp(back[0], pt[0], .6), lerp(back[1], pt[1], .5)]], -.5, 3); if (st) c.fold([[pt[0] - side * 1, pt[1] - 2], [lerp(pt[0], ro[0], .5), lerp(pt[1], ro[1], .5)]], .8 * st * .6, 2.2, { a: 1 }); if (!c.far) c.seam([[back[0] - side * 1.6, back[1] + .4], [pt[0] - side * .6, pt[1] - 2.8], [dx + side * 2, dip[1] + 2.4]], { pucker: .12, stitch: false }); if (o.more) o.more(c, side); out[side] = c.cut(); }
    return out;
  }
  /* a lapel or the leaf of a coat collar: any shape, turned back along roll */
  function lapel(I, o) { const [a, b] = o.roll, c = panel(I, o.pts, Object.assign({ C: CANVAS, t: .56, mat: 'canvas', cast: 4 }, o)), m = o.pts.reduce((p, q) => [p[0] + q[0] / o.pts.length, p[1] + q[1] / o.pts.length], [0, 0]), k = .16; c.fold([mix(a, m, k), mix(mix(a, b, .5), m, k), mix(b, m, k)], 2.2, 4.6, { a: 1, b: .7, hard: 0 }); c.round(1.4, .6); if (o.more) o.more(c); return c.cut(); }

  /* one length of sleeve, a to b. It hangs a little under the arm, and is pushed up over the cuff */
  function sleeve(I, o) {
    const { a, b, ra, rb, st = 0, seed = 1 } = o, C = o.C || WOOL, t = o.t === undefined ? .52 : o.t, mat = o.mat || 'knit', dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, low = ux * 1 >= 0 ? 1 : -1, sag = (o.sag === undefined ? 1.6 : o.sag) * Math.abs(ux), N = 8, up = [], dn = [], at = (q, e) => [a[0] + ux * l * q - uy * e, a[1] + uy * l * q + ux * e], cw = o.cw || Math.max(5, rb * .85), rib = o.cuff === 'rib', but = o.cuff === 'button';
    if (o.cuff && o.cuff !== 'hem') { const k = but ? 1.02 : .86, r = rb * k, e = 1 + cw / l, c = panel(I, [[...at(.96, -r), 1], [...at(e, -r * .94), 1], at(e + cw * .12 / l, 0), [...at(e, r * .94), 1], [...at(.96, r), 1]], { C: o.CC || C, t: t + (o.ct === undefined ? .02 : o.ct), mat: but ? mat : null, cast: 2.4, seed }); c.limb(at(.9, 0), at(e, 0), r * 1.03, r * .98); if (rib) c.ribs(at(.9, 0), at(e, 0), 2.3, .75, r * 1.03); c.fold([at(e - 1 / l, -r), at(e + cw * .1 / l, 0), at(e - 1 / l, r)], .8, 1.2, { a: 1, b: 1, hard: 0 }); if (but && !c.far) c.seam([at(e - 1.6 / l, -r * .96), at(e - 1.6 / l + cw * .1 / l, 0), at(e - 1.6 / l, r * .96)], { pucker: .1 }); c.cut(); if (but) { const p = at(1 + cw * .55 / l, r * .45 * low); button(I, p[0], p[1], 1.6, { C: o.BC }); } }
    for (let i = 0; i <= N; i++) { const q = i / N, r = lerp(ra, rb, q) + (o.cuff ? 1.2 * bell((q - .93) / .1) * (rib ? 1.6 : 1) : 0), wob = (vnoise(i * .8, seed, 2) - .5) * 1.2; up.push([...at(q, -low * (r + wob * .6)), i % N ? 0 : 1]); dn.push([...at(q, low * (r + sag * Math.sin(Math.PI * clamp(q * .9 + .1)) + (vnoise(i * .9, seed, 3) - .5) * 1.4)), i % N ? 0 : 1]); }
    const cap = o.cap ? [at(-ra * .55 / l, -low * ra * .62), at(-ra * .8 / l, 0), at(-ra * .55 / l, low * ra * .62)] : [], end = [at(1 + (o.cuff ? 1.6 : 0) / l, low * rb * .4), at(1 + (o.cuff ? 1.6 : 0) / l, -low * rb * .4)];
    const c = panel(I, up.slice().reverse().concat(cap, dn, end), { C, t, mat, wear: st, seed, cast: o.cast === undefined ? 3 : o.cast, floor: o.floor }); c.limb(a, b, ra + .6, rb + 1.2); const heavy = mat === 'canvas' ? 1.35 : mat === 'cotton' ? .8 : 1;
    c.bunch(at(o.cuff ? .74 : .82, 0), at(1, 0), rb * 1.1, o.cuff ? 4 : 2, .8 * heavy); if (o.elbow !== 'b') c.bunch(at(.0, 0), at(.3, 0), ra * 1.05, 3, .9 * heavy, { tilt: .55 }); else { c.pull(at(.98, -low * rb), [at(.45, low * ra * .9), at(.75, low * ra)], 3, .9 * heavy, 2.6); } c.fold([at(.2, -low * ra * .3), at(.5, low * ra * .35), at(.8, low * rb * .5)], .7 * heavy, ra * .28); if (st > 1) c.pull(at(.1, 0), [at(.7, -rb), at(.7, rb)], 4, .8, 1.8);
    c.sh([at(-.3, low * ra * .35), at(1.1, low * rb * .35), at(1.1, low * rb * 2.4), at(-.3, low * ra * 2.4)], -.1, ra * .5); if (o.seam) c.seam([at(0, low * ra * .55), at(1, low * rb * .55)]); if (o.cuff === 'hem') { c.seam([at(1 - 3.4 / l, -rb), at(1 - 3 / l, 0), at(1 - 3.4 / l, rb)], { pucker: .3 }); } if (o.stain) c.stain(o.stain, 4 * st / 3); if (o.more) o.more(c, at); return c.cut();
  }
  /* a sleeve set into a body, the arm hanging. top, under: the two ends of the armhole seam. out: the furthest point of the shoulder. end: the middle of the sleeve where it leaves the picture or bends */
  function hang(I, o) {
    const { top, under, out, end, seed = 1, st = 0 } = o, m = out[0] < under[0] ? -1 : 1, mat = o.mat || 'knit', r1 = o.r || Math.abs(out[0] - under[0]) * .46, k = mat === 'canvas' ? 1.25 : mat === 'cotton' ? .9 : 1.1, mid = [(out[0] + under[0]) / 2 - m, lerp(top[1], under[1], .5)], ln = end[1] - under[1], q = t => mix(mid, end, t), in1 = [lerp(top[0], under[0], .55) - m * 2.4, lerp(top[1], under[1], .55)], hole = [top, in1, under];
    const c = panel(I, [[...top, 1], [lerp(top[0], out[0], .62), lerp(top[1], out[1], .3)], out, [end[0] + m * r1 * 1.02 + m * .6, lerp(out[1], end[1], .5)], [end[0] + m * r1, end[1], 1], [end[0] - m * r1, end[1], 1], [lerp(under[0], end[0] - m * r1, .5), lerp(under[1], end[1], .5)], [...under, 1], in1], { C: o.C || WOOL, t: (o.t === undefined ? .54 : o.t) - .05, mat, wear: st, seed, cast: o.cast || 2, castk: .8, floor: o.floor });
    c.limb([mid[0], mid[1] - 6], end, Math.abs(out[0] - under[0]) * .56, r1 * 1.05, .75); c.dome(lerp(top[0], out[0], .72), lerp(top[1], out[1], .75), r1 * .9, r1 * .9, 2.4); c.pull(under, [[out[0] - m * 2, lerp(out[1], end[1], .12)], [end[0] + m * r1 * .6, lerp(under[1], end[1], .8)]], 5, 1.5 * k, 2.8); c.fold([[under[0] + m * 3, under[1] + ln * .1], q(.5), [end[0] + m * r1 * .2, end[1]]], 1 * k, 3.6, { b: .8 }); c.bunch(q(.72), q(1.1), r1, 3, 1 * k, { tilt: .5 });
    if (!I.mute && !c.far) for (let i = 0; i < 5; i++) { const t = .06 + i * .13 + .06 * hash(i, seed, 4), a = t < .5 ? mix(top, in1, t * 2) : mix(in1, under, t * 2 - 1); c.fold([a, [a[0] + m * (5 + 3 * hash(i, seed, 1)), a[1] + 3 + 2 * hash(i, seed, 2)]], .3 * k * (.5 + hash(i, seed, 3)) + .25 * st, 1.7, { a: .8 }); } c.seam(hole.map(([x, y]) => [x + m * .8, y]), { pucker: .35 + .25 * st, stitch: mat === 'canvas' }); c.crease([mix(in1, under, .2), [under[0] - m * .4, under[1] - 3], [under[0], under[1] + ln * .25]], 1.4, .4); if (o.stain) c.stain(o.stain, 4); if (o.more) o.more(c); return c.cut();
  }
  /* the inside of a bent elbow, over the join of two sleeves. dir: the way the crease runs, degrees */
  function elbow(I, p, r, dir, o = {}) { if (I.mute) return; const c = Math.cos(rad(dir)), s = Math.sin(rad(dir)); for (const [k, l, w] of [[0, 1, 2.6], [.5, .7, 1.6], [-.45, .6, 1.3]]) I.line([[p[0] - s * r * k * .5, p[1] + c * r * k * .5], [p[0] + c * r * l * .5 - s * r * k * .8, p[1] + s * r * l * .5 + c * r * k * .8], [p[0] + c * r * l - s * r * k, p[1] + s * r * l + c * r * k]], [w, w * .7, .1], K, { soft: 1, keep: 1 }); }
  function arm(I, o) {
    const { sh, el, wr, r, seed = 1 } = o, c = { C: o.C, t: o.t, mat: o.mat, st: o.st, floor: o.floor }; if (sh) sleeve(I, Object.assign({}, c, { a: sh, b: el, ra: r[0], rb: r[1], elbow: 'b', seed: seed + 3, t: (o.t === undefined ? .52 : o.t) - .05, cast: 0 }, o.upper));
    const dx = wr[0] - el[0], dy = wr[1] - el[1], l = Math.hypot(dx, dy) || 1, cw = o.cw || Math.max(5, r[2] * .85), k = o.cuff && o.cuff !== 'hem' ? 1 - cw / l : 1, end = mix(el, wr, k); if (o.hand) hand(I, Object.assign({ at: wr, dir: Math.atan2(dy, dx) * 180 / Math.PI }, o.hand)); return sleeve(I, Object.assign({}, c, { a: el, b: end, ra: r[1], rb: r[2], cw, cuff: o.cuff, cap: 1, seed, CC: o.CC, ct: o.ct, seam: o.seam }, o.fore));
  }

  /* ------------------------------------------------------------------ hands */
  /* index, middle, ring, little. Everything as a share of the length from wrist to the end of the middle finger */
  const BX = [.128, .042, -.044, -.124], BY = [.455, .475, .45, .4], BZ = [.0, .016, .01, -.012], LEN = [[.23, .14, .1], [.255, .165, .105], [.235, .155, .105], [.18, .11, .095]], RAD = [.056, .058, .054, .047];
  /* curl: knuckle, middle joint, end joint, in degrees, for the four. thumb: out from the hand, down, and its two bends */
  const POSE = {
    flat: { curl: [[13, 11, 12, 15], [17, 18, 20, 23], [9, 9, 11, 12]], spread: [8, 1, -6, -15], thumb: [44, 10, 14, 12], pitch: 2 },
    fold: { curl: [[20, 22, 26, 30], [30, 32, 34, 36], [16, 16, 18, 20]], spread: [5, 1, -3, -8], thumb: [34, 14, 16, 14], pitch: 0 },
    arm: { curl: [[34, 32, 34, 38], [44, 46, 48, 50], [22, 24, 24, 26]], spread: [6, 1, -4, -10], thumb: [36, 34, 14, 16], pitch: 2, free: 1 },
    lap: { curl: [[22, 25, 30, 36], [32, 36, 40, 44], [16, 18, 20, 22]], spread: [6, 1, -4, -9], thumb: [30, 16, 18, 16], pitch: 4 },
    hold: { curl: [[52, 56, 60, 64], [78, 82, 84, 84], [40, 42, 44, 44]], spread: [3, 1, -2, -5], thumb: [22, 40, 24, 30], pitch: 0, free: 1 },
    glass: { curl: [[30, 34, 38, 44], [40, 42, 44, 46], [24, 26, 28, 30]], spread: [5, 1, -3, -8], thumb: [48, 46, 20, 16], pitch: 0, roll: 82, free: 1 },
    touch: { curl: [[10, 16, 24, 32], [22, 30, 38, 46], [12, 18, 24, 26]], spread: [9, 2, -5, -12], thumb: [38, 22, 14, 14], pitch: 0 }
  };
  function hand(I, o) {
    const p = Object.assign({}, POSE[o.pose || 'flat'], o), f = flipOf(I), L = (o.size || 66) * I.s, [ox, oy] = I.P(o.at), ph = rad(o.view === undefined ? 44 : o.view), sf = Math.sin(ph), cf = Math.cos(ph), a = rad(p.dir === undefined ? 90 : p.dir), pt = rad(p.pitch || 0), ro = rad(p.roll || 0), side = o.side || 1, lg = o.long || 1, ft = o.fat || 1, fr = Math.pow(lg, -.4) * ft, { w, h } = I, far = small(I) || L < 90, sd = o.seed || 1; if (I.mute) return null;
    const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k], mul = (x, i, y, j) => [x[0] * i + y[0] * j, x[1] * i + y[1] * j, x[2] * i + y[2] * j], F = [Math.cos(a) * Math.cos(pt), Math.sin(a) * Math.cos(pt), -Math.sin(pt)], T0 = [Math.sin(a) * side, -Math.cos(a) * side, 0], N0 = [Math.cos(a) * Math.sin(pt), Math.sin(a) * Math.sin(pt), Math.cos(pt)], N = mul(N0, Math.cos(ro), T0, -Math.sin(ro)), T = mul(T0, Math.cos(ro), N0, Math.sin(ro)), at = (t, u, n) => add(add(add([0, 0, 0], T, t), F, u), N, n), sc = q => [ox + f * q[0] * L, oy + (q[1] * sf - q[2] * cf) * L, (q[1] * cf + q[2] * sf) * L], see = v => v[1] * cf + v[2] * sf;
    /* bones */
    const parts = [], bone = (id, A, Z, ra, rz) => parts.push({ id, a: sc(A), b: sc(Z), ra: ra * L, rb: rz * L }), wide = 1 + (ft - 1) * .45, J = [];
    for (const [t, r] of [[-.055, .076], [0, .088], [.055, .076]]) bone(0, at(t * ft, -.34, -.005), at(t * ft * 1.1, .06, t ? 0 : -.012), r * ft, r * ft); for (let i = 0; i < 4; i++) bone(0, at(BX[i] * .6 * wide, .05, 0), at(BX[i] * wide, BY[i], BZ[i]), .074 * ft, (RAD[i] + .012) * ft); bone(0, at(.1 * wide, .08, -.03), at(.15 * wide, .3, -.035), .07 * ft, .045 * ft); bone(0, at(-.09 * wide, .08, -.03), at(-.125 * wide, .34, -.025), .062 * ft, .05 * ft);
    for (let i = 0; i < 4; i++) { const s = rad(p.spread[i]), Fi = mul(F, Math.cos(s), T, Math.sin(s)), Lt = mul(T, Math.cos(s), F, -Math.sin(s)); let q = at(BX[i] * wide, BY[i], BZ[i]), c = 0, r = RAD[i] * fr; const j = { q: [q], d: [], n: [], r: [], lat: Lt }; for (let k = 0; k < 3; k++) { c += rad(p.curl[k][i]); const d = mul(Fi, Math.cos(c), N, -Math.sin(c)), n = mul(N, Math.cos(c), Fi, Math.sin(c)), z = add(q, d, LEN[i][k] * lg), rz = RAD[i] * fr * [.94, .82, .7][k] * (ft > 1.1 ? 1.06 : 1); bone(i + 1, q, z, r, rz); j.q.push(z); j.d.push(d); j.n.push(n); j.r.push(rz); q = z; r = rz; } J.push(j); }
    { const [s0, dn, b1, b2] = p.thumb, d0 = (s, e) => { const S = rad(s), E = rad(e); return mul(mul(F, Math.cos(S) * Math.cos(E), T, Math.sin(S) * Math.cos(E)), 1, N, -Math.sin(E)); }; let q = at(.085 * wide, .1, -.02); const j = { q: [q], d: [], n: [], r: [.07 * ft] }, ln = [.21, .165 * Math.sqrt(lg), .125 * Math.sqrt(lg)], rr = [.064, .058, .047]; let r = .07 * ft; for (let k = 0; k < 3; k++) { const d = d0(s0 - (k > 0 ? b1 : 0) - (k > 1 ? b2 : 0), dn * (k ? .7 : 1)), z = add(q, d, ln[k]); bone(k ? 5 : 0, q, z, r, rr[k] * fr); if (k === 1) bone(0, at(.12 * wide, .3, -.03), q, .035 * ft, .045 * ft); q = z; r = rr[k] * fr; j.q.push(z); j.d.push(d); j.r.push(r); } j.lat = mul(F, -Math.sin(rad(s0 - b1 - b2)) * .8, T, Math.cos(rad(s0 - b1 - b2)) * .8); { const d = j.d[2], v = mul(N, .82, T, .5), k = d[0] * v[0] + d[1] * v[1] + d[2] * v[2]; let n = add(v, d, -k); const l = Math.hypot(...n); n = n.map(q => q / l); j.n = [n, n, n]; j.lat = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]]; } J.push(j); }
    /* relief: what is nearest to us at every pixel, the back of the hand run together, the fingers each their own */
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of parts) for (const [e, r] of [[q.a, q.ra], [q.b, q.rb]]) { x0 = Math.min(x0, e[0] - r); x1 = Math.max(x1, e[0] + r); y0 = Math.min(y0, e[1] - r); y1 = Math.max(y1, e[1] + r); } x0 = Math.max(0, Math.floor(x0) - 2); x1 = Math.min(w - 1, Math.ceil(x1) + 2); y0 = Math.max(0, Math.floor(y0) - 2); y1 = Math.min(h - 1, Math.ceil(y1) + 2); if (x1 <= x0 || y1 <= y0) return null;
    const H = new Float32Array(w * h).fill(-1e6), id = new Uint8Array(w * h), m = new Uint8Array(w * h), smax = (a, b, k) => { if (a < -1e5) return b; if (b < -1e5) return a; const q = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + q * q * k * .25; };
    for (const q of parts) { q.dx = q.b[0] - q.a[0]; q.dy = q.b[1] - q.a[1]; q.dz = q.b[2] - q.a[2]; q.l = Math.hypot(q.dx, q.dy) || .01; q.g = q.dz / q.l; q.k = q.g / Math.sqrt(1 + q.g * q.g); }
    const top = (q, x, y) => { const ex = x - q.a[0], ey = y - q.a[1], t0 = (ex * q.dx + ey * q.dy) / q.l / q.l, r0 = lerp(q.ra, q.rb, clamp(t0)), pd = (ex * q.dy - ey * q.dx) / q.l, R2 = r0 * r0 - pd * pd; if (R2 <= 0) return -1e6; const t = clamp(t0 + Math.sqrt(R2) * q.k / q.l), r = lerp(q.ra, q.rb, t), cx = ex - q.dx * t, cy = ey - q.dy * t, e = r * r - cx * cx - cy * cy; return e <= 0 ? -1e6 : q.a[2] + q.dz * t + Math.sqrt(e); };
    let plane = null; if (!p.free || o.sink) { let z = 1e9; for (const j of J.slice(0, 4)) z = Math.min(z, j.q[3][2] - j.r[2]); z += (o.sink || 0) * .13 + .008; plane = z; }
    const pd = (x, y) => { const Y = ((y - oy) / L + plane * cf) / sf; return (Y * cf + plane * sf) * L; };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = [-1e6, -1e6, -1e6, -1e6, -1e6, -1e6]; for (const q of parts) { const e = top(q, x, y); if (e > -1e5) v[q.id] = q.id ? smax(v[q.id], e, .012 * L) : smax(v[0], e, .055 * L); } let b = v[0], n = b > -1e5 ? 7 : 0; for (let k = 1; k < 6; k++) { const e = v[k] > -1e5 ? smax(v[0], v[k], .03 * L) : -1e6; if (e > b + .001 && v[k] > -1e5) { b = Math.max(b, e); if (v[k] > v[0] - .004 * L) n = k; } } if (b < -1e5) continue;
      if (plane !== null) { const g = pd(x, y) + (o.sink ? (vnoise(x / L * 14, y / L * 14, sd) - .5) * .05 * L * Math.min(1, o.sink * 3) : 0); if (b < g) continue; } const i = y * w + x; H[i] = b; id[i] = n; m[i] = 1;
    }
    const S = { m, x0, x1, y0, y1 };
    if (o.ground !== false) cast(I, S, (far ? 4 : 5) * (o.size || 66) / 66, 1);
    /* tendons and the knuckles they run to, a vein or two */
    const age = o.age === undefined ? .6 : o.age, Hd = H.slice(), ridge = (P, Q, amp, wd) => { const A = sc(P), Z = sc(Q), dx = Z[0] - A[0], dy = Z[1] - A[1], l = dx * dx + dy * dy || 1, r = wd * L; for (let y = Math.max(y0, Math.min(A[1], Z[1]) - r * 2 | 0); y <= Math.min(y1, Math.max(A[1], Z[1]) + r * 2); y++) for (let x = Math.max(x0, Math.min(A[0], Z[0]) - r * 2 | 0); x <= Math.min(x1, Math.max(A[0], Z[0]) + r * 2); x++) { const i = y * w + x; if (!m[i] || id[i] === 5) continue; const t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / l), e = Math.hypot(x - A[0] - dx * t, y - A[1] - dy * t) / r; if (e < 2) Hd[i] += amp * L * bell(e) * smooth(0, .25, t); } };
    if (see(N) > .2) { for (let i = 0; i < 4; i++) { if (ft < 1.2) { if (!far) ridge(at(BX[i] * .5, .12, .07), at(BX[i], BY[i] - .02, .07), .006 * age, .016); ridge(at(BX[i], BY[i] - .035, .06), at(BX[i] * 1.02, BY[i] + .02, .06), far ? .014 : .01, .03); } else ridge(at(BX[i] * wide, BY[i] - .02, .08), at(BX[i] * wide, BY[i] + .02, .08), -.02, .024); } if (!far && ft < 1.2) for (const [t0, u0, t1, u1] of [[.02, .1, .085, .36], [.055, .22, -.01, .4], [-.06, .12, -.085, .33]]) ridge(at(t0, u0, .07), at(t1, u1, .07), .004 * age, .009); }
    if (!far) for (const j of J.slice(0, 4)) if (see(j.n[1]) > 0) ridge(add(j.q[1], j.d[0], -.02), add(j.q[1], j.d[1], .02), ft > 1.2 ? -.008 : .006, .03);
    /* light */
    I.begin(S, 0); const V = I.T.v, soft = soften(Hd, S, w, h, Math.max(2, Math.round(.045 * L))), lx = -.5 * f, ly = -.6, lz = .62, tone = (o.t === undefined ? 0 : o.t), step = Math.max(1, .018 * L), dif = (i, j, k) => { const a = m[j] ? Hd[i] - Hd[j] : null, b = m[k] ? Hd[k] - Hd[i] : null; if (a === null) return b || 0; if (b === null) return a; return id[j] !== id[k] ? (Math.abs(a) < Math.abs(b) ? a : b) : (a + b) / 2; };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x; if (!m[i]) continue; const gx = dif(i, x > 0 ? i - 1 : i, x < w - 1 ? i + 1 : i), gy = dif(i, y > 0 ? i - w : i, y < h - 1 ? i + w : i), lam = (-gx * lx - gy * ly + lz) / Math.sqrt(1 + gx * gx + gy * gy); let z = .2 + .66 * lam + tone - clamp((soft[i] - Hd[i]) / L * (far ? 3.4 : 4.2), -.06, .36), sh = 0;
      for (let k = 1; k < 9; k++) { const X = Math.round(x + lx * step * k * 1.3), Y = Math.round(y + ly * step * k * 1.3); if (X < x0 || Y < y0 || X > x1 || Y > y1) break; const j = Y * w + X; if (m[j] && Hd[j] > Hd[i] + step * k * .95 + .006 * L) { sh = Math.max(sh, 1 - k / 11); } } z -= .2 * sh; V[i] = z < .36 ? .36 - (.36 - z) * .45 : z; }
    /* the line between one finger and the next */
    for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) { const i = y * w + x; if (!m[i]) continue; const rr = far ? 1 : Math.max(1, Math.round(.008 * L)); let g = 0; for (const j of [i - rr, i + rr, i - w * rr, i + w * rr]) if (m[j] && id[j] !== id[i] && H[j] > H[i] + .008 * L) g = 1; if (g) V[i] -= far ? .42 : .34; }
    if (!far) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x; if (m[i] && ft > 1.2) I.T.r[i] = o.red ? o.red * smooth(.35, .12, V[i]) : 0; }
    I.T.v = soften(V, S, w, h, far ? 0 : Math.max(1, Math.round(.006 * L))); I.cut(o.C || SKIN, { flat: far ? .3 : .06, grit: far ? .5 : .8 }); if (!far && KD.detail) KD.detail.pores(I, S, .006, 14);
    if (!far) raw(I, () => { const no = I.no; J.forEach((j, k) => {
      const F1 = { m: id.map((v, i) => v === k + 1 ? 1 : 0), x0, x1, y0, y1 }, q = (P, d, u, n, v, lat, r) => { const e = add(add(add(P, d, u), n, r * Math.sqrt(1 - v * v) * .97), lat, v * r), z = sc(e); return [z[0], z[1]]; }, lat = j.lat, d = j.d[2], n = j.n[2], P = j.q[2], e = j.q[3], len = Math.hypot(e[0] - P[0], e[1] - P[1], e[2] - P[2]), r = j.r[j.r.length - 1];
      /* knuckle creases */
      if (k < 4) for (const [jt, c, amp] of [[1, 3, 1], [2, 2, .7]]) { const n1 = j.n[jt - 1], n2 = j.n[jt], nm = mul(n1, .5, n2, .5), R0 = j.r[jt - 1]; if (see(nm) < .15) continue; for (let z = 0; z < c; z++) { const u = (z - (c - 1) / 2) * .017, W = .55 - .1 * Math.abs(z - (c - 1) / 2); I.line([q(j.q[jt], j.d[jt], u - .004, nm, -W, lat, R0), q(j.q[jt], j.d[jt], u + .004, nm, 0, lat, R0 * 1.03), q(j.q[jt], j.d[jt], u - .004, nm, W, lat, R0)], [0, (.55 + .5 * age) * amp, 0], K, { in: F1, soft: 1 }); } }
      /* nail */
      if (see(n) > .1 && !(o.nails === false)) { const at2 = (u, v) => { const o2 = u > 1 ? clamp((u - 1) * len / r, 0, .95) : 0; return u <= 1 ? q(P, d, len * u, n, v, lat, r) : (() => { const z = sc(add(add(add(e, d, r * o2), n, r * Math.sqrt(Math.max(0, 1 - o2 * o2 - v * v)) * .97), lat, v * r)); return [z[0], z[1]]; })(); }, tip = 1 + r / len * (lg > 1.1 ? .93 : .78), b0 = .5, ring = [at2(b0 + .1, -.62), at2(b0, -.3), at2(b0 - .02, 0), at2(b0, .3), at2(b0 + .1, .62), at2(1, .66), at2(lerp(1, tip, .8), .5), at2(tip, .14), at2(tip, -.14), at2(lerp(1, tip, .8), -.5), at2(1, -.66)], Nl = I.begin(I.shape(ring, F1), .74 + tone), s0 = I.s; I.s = L / 66; if (Nl.y1 > Nl.y0) { I.sh([at2(.2, .1), at2(1.6, .1), at2(1.6, 1.4), at2(.2, 1.4)], -.2, 1.4); I.fold([at2(b0 + .05, -.6), at2(b0, 0), at2(b0 + .05, .6)], -.34, .8); I.fold([at2(b0 + .2, -.3), at2(1.05, -.26)], .2, .9); I.fold([at2(lerp(1, tip, .9), -.5), at2(tip, 0), at2(lerp(1, tip, .9), .5)], .16, .7); I.cut(SKIN, { flat: .1, grit: .4 }); I.line([at2(1, .7), at2(b0 + .1, .64), at2(b0 - .03, 0), at2(b0 + .1, -.64), at2(1, -.7)], [.2, .8, .2], K, { in: F1, soft: 1 }); } I.s = s0; }
    }); I.no = no + 60; });
    /* the side the lamp is on, a thread of light that stops and starts */
    if (!far) for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) { const i = y * w + x; if (m[i] && (!m[i - f] || !m[i - w]) && vnoise(x * .06, y * .06, 9) > .5 && I.d[i] === M) I.d[i] = B; }
    if (o.glass) glass(I, o, { ox, oy, sf, cf, L, H, id, m, f, c: mul(sum(J[1].q[1], J[1].q[3]), .5, [0, 0, 0], 0) }); return S;
  }
  const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  /* a tumbler standing in the curl of the fingers. It is in front of the thumb and behind the fingers */
  function glass(I, o, q) {
    const { ox, oy, sf, cf, L, H, m, f, id } = q, r = (o.glass.r || .2) * L, ht = (o.glass.h || .72) * L, cx = ox + f * (q.c[0] + (o.glass.dx || 0)) * L, Cy = (q.c[1] + (o.glass.dy === undefined ? -.14 : o.glass.dy)) * L, z0 = (q.c[2] + (o.glass.dz === undefined ? -.3 : o.glass.dz)) * L, sy = z => oy + Cy * sf - z * cf, top = z0 + ht, full = z0 + ht * (o.glass.full === undefined ? .5 : o.glass.full), e = r * sf;
    for (let y = Math.max(0, sy(top) - e | 0); y <= Math.min(I.h - 1, sy(z0) + e); y++) for (let x = Math.max(0, cx - r | 0); x <= Math.min(I.w - 1, cx + r); x++) { const u = (x - cx) / r, c = Math.sqrt(Math.max(0, 1 - u * u)), yt = sy(top), yb = sy(z0), yf = sy(full), i = y * I.w + x; if (y > yb + e * c || y < yt - e * c) continue; const Yc = Cy + r * c, Z = (Yc * sf - (y - oy)) / cf, dep = Yc * cf + Z * sf, inTop = y < yt + e * c; if (m[i] && id[i] !== 5 && id[i] !== 7 && H[i] > dep - r * .5) continue; if (m[i] && id[i] === 7 && u * f < -.2) continue;
      const rim = Math.abs(Math.abs(y - yt) - e * c) < Math.max(.6, .008 * L), liq = y > yf - e * c, sur = liq && y < yf + e * c, edge = Math.abs(u) > 1 - Math.max(1, .012 * L) / r, uu = u * f, g = by(I, x, y); if (rim) { I.d[i] = uu < .3 ? B : M; continue; } if (edge) { I.d[i] = uu < 0 ? B : Gr; continue; } if (Math.abs(uu + .62) < .07 && !inTop) { I.d[i] = B; continue; } if (uu > .5 && uu < .56 && !inTop) { I.d[i] = M; continue; } if (o.glass.C !== undefined && liq) I.d[i] = sur ? (g < .6 ? o.glass.C : B) : g < .8 - .4 * uu ? o.glass.C : K; else if (I.d[i] !== CLEAR ? g < .18 : g < .4) I.d[i] = Gr; }
  }

  KD.garment = { WOOL, CANVAS, LINEN, DARK, SKIN, POSE, panel, cast, soften, sides, strip, button, placket, collar, collarBack, lapel, sleeve, hang, elbow, arm, hand, small };
})();
