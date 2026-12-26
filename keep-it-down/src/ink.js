/* KEEP IT DOWN :: ink.js
   A flat drawing board. Closed curves filled with one colour, ink lines that swell and taper, strands laid between two curves.
   Shading is a value map put down by hand, shape by shape, and then cut to the palette with hard Bayer. There are no lights, no
   normals and no depth in here: every dark is there because somebody drew a dark. The ink line wobbles, swells and skips. */
(function () {
  const KD = globalThis.KD, B8 = (() => { const m = [0]; let n = 1, a = m; while (n < 8) { const o = Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = a[y * n + x] * 4; o[y * 2 * n + x] = v; o[y * 2 * n + x + n] = v + 2; o[(y + n) * 2 * n + x] = v + 3; o[(y + n) * 2 * n + x + n] = v + 1; } a = o; n *= 2; } return a.map(v => (v + .5) / 64); })(), fine = (x, y) => B8[(y & 7) << 3 | x & 7], { clamp, lerp, smooth, bayer, hash, vnoise } = KD, CLEAR = 255;
  /* smooth curve through points; a third value of 1 on a point makes it a hard corner */
  function curve(pts, close) {
    const n = pts.length, out = [], at = i => close ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)], m = close ? n : n - 1;
    for (let i = 0; i < m; i++) {
      const b = at(i), c = at(i + 1), a = b[2] ? b : at(i - 1), d = c[2] ? c : at(i + 2), k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5));
      for (let q = 0; q < k; q++) { const t = q / k, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); out.push([f(0), f(1)]); }
    }
    if (!close) out.push(pts[n - 1].slice(0, 2)); return out;
  }
  class Ink {
    constructor(w, h) { this.w = w; this.h = h; this.rough = 0; this.no = 1; this.d = new Uint8Array(w * h).fill(CLEAR); this.at(0, 0, 1); }
    /* where the origin of the drawing goes, how big, how far tipped over, and whether it faces the other way */
    at(ox, oy, s, rot = 0, flip = 1) { const c = Math.cos(rot), q = Math.sin(rot); this.s = s; this.P = p => { const z = this.bend ? this.bend(p[0], p[1]) : p, x = z[0] * flip * s, y = z[1] * s; return [ox + x * c - y * q, oy + x * q + y * c, p[2]]; }; return this; }
    px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    has(S, x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < this.w && y < this.h && S.m[y * this.w + x] > 0; }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : CLEAR; }
    /* a closed curve as a stencil */
    shape(pts, inside) {
      const { w, h } = this, p = curve(pts.map(this.P), true), m = new Uint8Array(w * h); let y0 = h, y1 = 0; for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, Math.ceil(y1)); y++) { const xs = [], c = y + .5; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] <= c) !== (b[1] <= c)) xs.push(a[0] + (c - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil(xs[k] - .5)); x < Math.min(w, xs[k + 1] - .5); x++) if (!inside || inside.m[y * w + x]) m[y * w + x] = 1; }
      let xa = w, xb = 0; for (const q of p) { xa = Math.min(xa, q[0]); xb = Math.max(xb, q[0]); } return { m, p, x0: Math.max(0, Math.floor(xa) - 1), x1: Math.min(w - 1, Math.ceil(xb) + 1), y0: Math.max(0, Math.floor(y0)), y1: Math.min(h - 1, Math.ceil(y1)) };
    }
    /* flat colour. soft: how many px of dither along the edge. fade: [x0,y0,x1,y1], nothing at the first point, solid by the second. k: density */
    fill(a, c, o = {}) {
      const S = a.m ? a : this.shape(a, o.in); if (this.mute) return S; const { w } = this, soft = (o.soft || 0) * (o.px ? 1 : this.s), k = o.k === undefined ? 1 : o.k, F = o.fade && [this.P(o.fade.slice(0, 2)), this.P(o.fade.slice(2, 4))], fx = F && F[1][0] - F[0][0], fy = F && F[1][1] - F[0][1], fl = F && fx * fx + fy * fy, D = soft && this.reach(S);
      for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (!S.m[i] || (a.m && o.in && !o.in.m[i])) continue; let v = k; if (F) v *= clamp(((x - F[0][0]) * fx + (y - F[0][1]) * fy) / fl);
        if (soft) v *= D[i] / soft;
        if (v >= 1 || (this.hi ? fine : bayer)(x, y) < v) this.d[i] = c;
      } return S;
    }
    /* w: px at scale 1, or [start, middle, end] for a line that swells */
    line(pts, wd, c, o = {}) { return this.trace(curve(pts.map(this.P), o.close), wd, c, o); }
    trace(p, wd, c, o = {}) {
      const A = Array.isArray(wd) ? wd : [wd, wd, wd]; if (this.mute || (this.small && !o.keep && Math.max(...A) < 1.5)) return this; if (this.hi && c === 0 && !o.px && (o.soft || !this.ink)) return this.seam(p, A, o); const g = o.px ? 1 : Math.max(.75, this.s * (this.hi ? .4 : .72)), W = t => (t < .5 ? lerp(A[0], A[1], t * 2) : lerp(A[1], A[2], t * 2 - 1)) * g, rg = o.rough === undefined ? this.rough : o.rough, sd = this.no++, ok = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && (!o.in || o.in.m[y * this.w + x]) && (!o.over || o.over.includes(this.d[y * this.w + x])), n = p.length - 1; if (rg) p = p.slice(); let thin = [];
      const flush = () => { for (let i = 0; i < thin.length; i++) { const a = thin[i - 1], b = thin[i + 1], q = thin[i]; if (a && b && (a[0] === q[0] || a[1] === q[1]) && (b[0] === q[0] || b[1] === q[1]) && a[0] !== b[0] && a[1] !== b[1]) { thin.splice(i, 1); i--; continue; } if (ok(q[0], q[1])) this.d[q[1] * this.w + q[0]] = c; } thin = []; };
      for (let i = 0; i <= n; i++) {
        let w = W(n ? i / n : 0), [x, y] = p[i]; if (rg) { const v = vnoise(i * .13, sd * 1.7, 3); w *= 1 + (v - .5) * .9 * rg; x += (vnoise(i * .11, sd, 5) - .5) * 1.5 * rg; y += (vnoise(i * .11, sd, 6) - .5) * 1.5 * rg; if (w < 1.5 && vnoise(i * .17, sd, 8) < .2 * rg) w = 0; p[i] = [x, y]; } if (w < .4) { flush(); continue; }
        if (w < 1.6) { const X = Math.round(x), Y = Math.round(y), l = thin[thin.length - 1]; if (!l) thin.push([X, Y]); else { const m = Math.max(Math.abs(X - l[0]), Math.abs(Y - l[1])), a = l[0], b = l[1]; for (let k = 1; k <= m; k++) thin.push([Math.round(lerp(a, X, k / m)), Math.round(lerp(b, Y, k / m))]); } }
        else { flush(); const r = w / 2, z = p[i - 1] || p[i], m = Math.max(1, Math.ceil(Math.hypot(p[i][0] - z[0], p[i][1] - z[1]) / .7)); for (let v = 1; v <= m; v++) { const x = lerp(z[0], p[i][0], v / m), y = lerp(z[1], p[i][1], v / m); for (let Y = Math.ceil(y - r); Y <= y + r; Y++) for (let X = Math.ceil(x - r); X <= x + r; X++) if ((X - x) ** 2 + (Y - y) ** 2 <= r * r + .1 && ok(X, Y)) this.d[Y * this.w + X] = c; } }
      } flush(); return this;
    }
    /* close up there is no line. Where one would go, whatever is there drops a step or two in value, and the drop is feathered */
    seam(p, A, o = {}) {
      const { w, h, d } = this, n = p.length - 1, g = new Float32Array(w * h).fill(9), big = Math.max(...A), sd = this.no++, DN = [0, 3, 0, 2, 0, 4]; let y0 = h, y1 = 0; for (let i = 0; i <= n; i++) { const t = n ? i / n : 0, a = t < .5 ? lerp(A[0], A[1], t * 2) : lerp(A[1], A[2], t * 2 - 1), R = (.5 + .62 * a) * this.s * (.55 + .9 * vnoise(i * .08, sd, 5)), [x, y] = p[i], m = Math.min(1, a / big + .15); if (R < 1) continue; y0 = Math.min(y0, Math.max(0, Math.floor(y - R))); y1 = Math.max(y1, Math.min(h - 1, Math.ceil(y + R))); for (let Y = Math.max(0, Math.ceil(y - R)); Y <= Math.min(h - 1, y + R); Y++) for (let X = Math.max(0, Math.ceil(x - R)); X <= Math.min(w - 1, x + R); X++) { const v = 1 - (1 - Math.hypot(X - x, Y - y) / R) * m, k = Y * w + X; if (v < g[k]) g[k] = v; } }
      const k = Math.min(.95, .5 + .16 * big); for (let y = y0; y <= y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (g[i] >= 1 || d[i] === CLEAR || (o.in && !o.in.m[i]) || (o.over && !o.over.includes(d[i]))) continue; const v = (1 - g[i]) * (.7 + .6 * vnoise(x * .07, y * .07, sd)); if (fine(x, y) < v * k * 1.35) d[i] = DN[d[i]]; if (fine(x + 5, y + 3) < (v - .5) * k) d[i] = DN[d[i]]; } return this;
    }
    /* the far edges going under: ink grain climbing in from the outside. side(x, y): how far, 0..1 */
    sink(px, side) { const { w, h, d } = this, S = { m: new Uint8Array(w * h), y0: 0, y1: h - 1 }; for (let i = 0; i < d.length; i++) S.m[i] = d[i] === CLEAR ? 0 : 1; const D = this.reach(S); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!S.m[i]) continue; const r = px * side(x, y) * (.55 + .9 * vnoise(x * .03, y * .03, 12)); if (D[i] < r && fine(x, y) < Math.pow(1 - D[i] / r, 1.2) * 1.1) d[i] = 0; } return this; }
    edge(S, wd, c, o) { return this.trace(S.p.concat([S.p[0]]), wd, c, o); }
    /* n strands between curve A and curve B. f(k, u) -> {c, w, a, b, u} : colour, width, the part of the length it covers, and where across */
    flow(A, B, n, f, o = {}) {
      const N = 40, sm = p => { const q = curve(p.map(this.P)), r = []; for (let i = 0; i <= N; i++) { const v = i / N * (q.length - 1), a = v | 0, b = Math.min(q.length - 1, a + 1); r.push([lerp(q[a][0], q[b][0], v - a), lerp(q[a][1], q[b][1], v - a)]); } return r; }, a = sm(A), b = sm(B);
      if (this.mute) return this; if (this.small && !o.keep) { n = Math.max(3, Math.round(n * .5)); o = Object.assign({ keep: 1 }, o); }
      for (let k = 0; k < n; k++) for (const s of [].concat(f(k, (k + .5) / n) || [])) { const u = s.u === undefined ? (k + .5) / n : s.u, p = []; for (let i = Math.round((s.a || 0) * N); i <= Math.round((s.b === undefined ? 1 : s.b) * N); i++) p.push([lerp(a[i][0], b[i][0], u), lerp(a[i][1], b[i][1], u)]); if (p.length > 1) this.trace(p, s.w || 1, s.c, Object.assign({}, o, s.o)); } return this;
    }
    /* ---- the value map. begin(shape, how light) ; sh(shape, + or -, how many units its edge takes) ; cut(colours dark to light) */
    begin(S, t) { this.T = { S, v: new Float32Array(this.w * this.h).fill(t), soft: new Float32Array(this.w * this.h), r: new Float32Array(this.w * this.h) }; return S; }
    /* px to the nearest edge, inside the shape. The edge of the canvas is not an edge */
    reach(S) { const { w, h } = this, D = new Float32Array(w * h), y0 = Math.max(0, S.y0 - 1), y1 = Math.min(h - 1, S.y1 + 1), xa = S.x0 || 0, xb = S.x1 === undefined ? w - 1 : S.x1, g = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 1e4 : D[y * w + x]; for (let y = y0; y <= y1; y++) for (let x = xa; x <= xb; x++) { const i = y * w + x; D[i] = S.m[i] ? Math.min(g(x - 1, y) + 1, g(x, y - 1) + 1, g(x - 1, y - 1) + 1.41, g(x + 1, y - 1) + 1.41) : 0; } for (let y = y1; y >= y0; y--) for (let x = xb; x >= xa; x--) { const i = y * w + x; if (S.m[i]) D[i] = Math.min(D[i], g(x + 1, y) + 1, g(x, y + 1) + 1, g(x + 1, y + 1) + 1.41, g(x - 1, y + 1) + 1.41); } return D; }
    sh(p, amt, soft = 4, red = 0) { if (this.mute) return this; if (this.small && amt < 0) amt *= soft < 3 ? .5 : amt < -.3 ? .72 : .85; const q = p.m ? p : this.shape(p), D = this.reach(q), T = this.T, wide = this.hi && soft >= 4, z = Math.max(.6, soft * this.s); for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0 || 0; x <= (q.x1 === undefined ? this.w - 1 : q.x1); x++) { const i = y * this.w + x; if (!q.m[i] || !T.S.m[i]) continue; const k = smooth(0, 1, clamp((D[i] - .3) / z)); (wide ? T.soft : T.v)[i] += amt * k; if (red) T.r[i] += red * k; } return this; }
    /* a dark that follows a line: a crease, a fold */
    fold(pts, amt, r, red = 0) { if (this.mute) return this; if (this.small) amt *= .6; const T = this.T, p = curve(pts.map(this.P)), R = Math.max(1.4, r * this.s), n = p.length; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } for (let y = Math.max(0, Math.floor(c - R)); y <= Math.min(this.h - 1, d + R); y++) for (let x = Math.max(0, Math.floor(a - R)); x <= Math.min(this.w - 1, b + R); x++) { const i = y * this.w + x; if (!T.S.m[i]) continue; let g = 9; for (let q = 0; q < n; q++) g = Math.min(g, Math.hypot(x - p[q][0], y - p[q][1]) / (R * (.35 + .65 * Math.sin(Math.PI * (.08 + .84 * q / (n - 1)))))); if (g < 1) { T.v[i] += amt * (1 - g); if (red) T.r[i] += red * (1 - g); } } return this; }
    /* close up, the broad values run into each other. Three passes of a box, only ever over the shape itself */
    blur(key, units) { const { w, h } = this, { S } = this.T, R = Math.max(1, Math.round(units * this.s / 2)); let a = this.T[key]; for (let p = 0; p < 6; p++) { const o = new Float32Array(w * h), hz = p & 1; for (let j = 0; j < (hz ? h : w); j++) { let sum = 0, n = 0; const L = hz ? w : h, at = k => hz ? j * w + k : k * w + j; for (let k = -R; k < L; k++) { const e = k + R, b = k - R - 1; if (e < L && S.m[at(e)]) { sum += a[at(e)]; n++; } if (b >= 0 && S.m[at(b)]) { sum -= a[at(b)]; n--; } if (k >= 0 && S.m[at(k)]) o[at(k)] = n ? sum / n : 0; } } a = o; } this.T[key] = a; return this; }
    /* what a shape does to the wall right behind it: ink thinning out from the edge */
    halo(px) { const { w, h, d } = this, S = { m: new Uint8Array(w * h), y0: 0, y1: h - 1 }; for (let i = 0; i < d.length; i++) S.m[i] = d[i] === CLEAR ? 1 : 0; const D = this.reach(S); for (let i = 0; i < d.length; i++) if (S.m[i] && D[i] < px && fine(i % w, i / w | 0) < Math.pow(1 - D[i] / px, 1.5)) d[i] = 0; return this; }
    /* red only ever turns up where the map is already dark */
    cut(C, o = {}) { if (this.mute) return this; const by = this.hi ? fine : bayer; if (this.hi && o.blur) { this.blur('soft', o.blur); this.blur('v', o.fine || 1.5); this.blur('r', 2.6); } const { S, v, r, soft: sf } = this.T, n = C.length - 1, gr = o.grit === undefined ? 1 : o.grit, fl = o.flat === undefined ? .5 : o.flat; for (let y = S.y0; y <= S.y1; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (!S.m[i]) continue; let z = v[i] + sf[i]; if (o.curve && this.hi && z > .64) z = .64 + (z - .64) * o.curve; let u = clamp(z + ((vnoise(x * .23, y * .23, 7) - .5) * .13 + (hash(x, y, 3) - .5) * .05) * gr) * n, s = Math.min(n - 1, Math.floor(u)), f = u - s; f = lerp(f, smooth(.22, .78, f), fl); if (f < .13) f = 0; else if (f > .9) f = 1; let c = f > by(x, y) * .92 + .04 ? s + 1 : s; this.d[i] = r[i] > .02 && c <= Math.max(1, n - 2) && by(x + 3, y + 5) < r[i] * (c === 0 ? .55 : 1) ? 4 : C[c]; } return this; }
    /* hair, wool, anything with a grain: n lines from A to B, each one broken into short runs of one colour. level(u, t, k) 0..1 */
    strands(a, b, n, C, level, o = {}) {
      if (this.mute) return this; const N = 60, sm = p => { const q = curve(p.map(this.P)), r = []; for (let i = 0; i <= N; i++) { const v = i / N * (q.length - 1), e = v | 0, f = Math.min(q.length - 1, e + 1); r.push([lerp(q[e][0], q[f][0], v - e), lerp(q[e][1], q[f][1], v - e)]); } return r; }, A = sm(a), Bb = sm(b), sd = o.seed || 1, rag = o.rag || 0, m = C.length - 1;
      for (let k = 0; k < n; k++) { const u = (k + .5) / n, end = 1 - rag * hash(k, sd, 4), wob = hash(k, sd, 5) * 6; let i = Math.round((o.from || 0) * N * hash(k, sd, 6)); while (i < N * end) { const run = 3 + (hash(k, i, sd) * 9 | 0), t = i / N, j = hash(k, i, sd + 1) - .5, lv = clamp(level(u, t, k) + j * (o.jit === undefined ? .3 : o.jit)), c = C[Math.round(lv * m)], p = []; for (let q = i; q <= Math.min(N, i + run); q++) { const uu = clamp(u + (vnoise(q * .09, wob + k, sd) - .5) * (o.wave || .02), 0, 1); p.push([lerp(A[q][0], Bb[q][0], uu), lerp(A[q][1], Bb[q][1], uu)]); } if (c !== undefined && c >= 0 && p.length > 1) this.trace(p, o.w || 1, c, { in: o.in, px: 1, rough: 0, keep: 1 }); i += run; } } return this;
    }
    /* the outline giving way: Bayer eats in from the edge, further on the side away from the light. side(x, y) 0..1 */
    erode(px, side) { const { w, h, d } = this, S = { m: new Uint8Array(w * h), y0: 0, y1: h - 1 }; for (let i = 0; i < d.length; i++) S.m[i] = d[i] === CLEAR ? 0 : 1; const D = this.reach(S); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!S.m[i]) continue; const r = px * side(x, y) * (.25 + 1.5 * vnoise(x * .09, y * .06, 11)); if (r > .5 && D[i] < r && (this.hi ? fine : bayer)(x, y) < 1.05 - D[i] / r) d[i] = CLEAR; } return this; }
    /* a stain that follows a line: thickest on it, thinned out with dither by r. up: share of r it reaches on the upper side */
    bleed(pts, r, c, o = {}) {
      if (this.mute) return this;
      const p = curve(pts.map(this.P)), R = r * this.s, k = o.k || 1, up = o.up === undefined ? 1 : o.up, n = p.length; let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const q of p) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); e = Math.min(e, q[1]); f = Math.max(f, q[1]); }
      for (let y = Math.max(0, Math.floor(e - R)); y <= Math.min(this.h - 1, f + R); y++) for (let x = Math.max(0, Math.floor(a - R)); x <= Math.min(this.w - 1, b + R); x++) { const i = y * this.w + x; if (o.in && !o.in.m[i] || o.on && !o.on.includes(this.d[i])) continue; let g = 9; for (let q = 0; q < n; q++) { const u = q / (n - 1), rr = R * Math.pow(Math.sin(Math.PI * (.06 + .88 * u)), .7), dy = y - p[q][1], v = Math.hypot(x - p[q][0], dy < 0 ? dy / (up || .01) : dy) / rr; if (v < g) g = v; } if (g < 1 && (this.hi ? fine : bayer)(x, y) < (1 - g) * 1.25 * k) this.d[i] = c; } return this;
    }
    /* a line of ink round everything drawn so far */
    outline(c = 0) { const { w, h, d } = this, o = d.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i] === CLEAR && ((x && d[i - 1] !== CLEAR) || (x < w - 1 && d[i + 1] !== CLEAR) || (y && d[i - w] !== CLEAR) || (y < h - 1 && d[i + w] !== CLEAR))) o[i] = c; } this.d = o; return this; }
    /* lay another drawing over this one */
    over(o, x = 0, y = 0) { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const c = o.d[j * o.w + i]; if (c !== CLEAR) this.px(i + x, j + y, c); } return this; }
  }
  KD.fine = fine; KD.Ink = Ink; KD.curve = curve;
})();
