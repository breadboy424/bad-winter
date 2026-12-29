/* A set, lit and photographed. Used only when the pictures are made: the game gets flat six-colour drawings.
   Everything on it is a solid described by how far away it is; the lamps are real lamps, so shadows fall where they would. Lines are then drawn where one thing ends and another begins. */
const { clamp, lerp, smooth, noise, hash } = require('./noise.js'), D = require('./dither.js'), { abs, max, min, hypot, sqrt } = Math;
const V = { box: (x, y, z, a, b, c, r = 0) => { const X = abs(x) - a + r, Y = abs(y) - b + r, Z = abs(z) - c + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; }, cyl: (x, y, z, R, h, r = 0) => { const a = hypot(x, z) - R + r, b = abs(y) - h + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; } };
class Set3 {
  constructor() { this.P = []; this.L = []; }
  /* c: middle, s: how far it reaches, d(x,y,z): distance in its own space, o: {m material, yaw, fine, line:false, shell: light goes through} */
  add(c, reach, d, o = {}) { const p = Object.assign({ c, reach, d, cs: Math.cos(o.yaw || 0), sn: Math.sin(o.yaw || 0), id: this.P.length + 1, m: { t: .5, r: 'cold' } }, o); this.P.push(p); return p; }
  box(x0, y0, z0, x1, y1, z1, m, o = {}) { const a = (x1 - x0) / 2, b = (y1 - y0) / 2, c = (z1 - z0) / 2; return this.add([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], hypot(a, b, c), (x, y, z) => V.box(x, y, z, a, b, c, o.round || 0), Object.assign({ m }, o)); }
  cyl(x, y0, y1, z, R, m, o = {}) { const h = (y1 - y0) / 2; return this.add([x, (y0 + y1) / 2, z], hypot(R, h), (a, b, c) => V.cyl(a, b, c, R, h, o.round || 0), Object.assign({ m }, o)); }
  /* turned on a lathe: [[radius, height]...], thin: a wall that thick, else solid */
  lathe(x, y, z, prof, m, o = {}) { const h1 = max(...prof.map(p => p[1])), R = max(...prof.map(p => p[0])); return this.add([x, y + h1 / 2, z], hypot(R, h1 / 2) + .02, (a, b, c) => { const r = hypot(a, c), h = b + h1 / 2; let d = 9, inn = false; for (let i = 0; i + 1 < prof.length; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], ex = r1 - r0, ey = y1 - y0, t = clamp(((r - r0) * ex + (h - y0) * ey) / (ex * ex + ey * ey || 1)); d = min(d, hypot(r - r0 - ex * t, h - y0 - ey * t)); if (h >= min(y0, y1) && h < max(y0, y1) && r < r0 + ex * ((h - y0) / (ey || 1))) inn = !inn; } return o.thin ? d - o.thin : inn ? -d : d; }, Object.assign({ m }, o)); }
  /* a rod through points */
  rod(pts, R, m, o = {}) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], c = a.map((v, k) => (v + b[k]) / 2), h = a.map((v, k) => (b[k] - v) / 2), L = hypot(...h); this.add(c, L + R, (x, y, z) => { const t = clamp((x * h[0] + y * h[1] + z * h[2]) / (L * L), -1, 1); return hypot(x - h[0] * t, y - h[1] * t, z - h[2] * t) - R; }, Object.assign({ m }, o)); } }
  /* a lamp. p place, k strength, r where it has halved, size for the softness of its shadows, cone: only downwards within (cos) */
  lamp(p, k, r, o = {}) { this.L.push(Object.assign({ p, k, r, size: .08 }, o)); }
  one(p, x, y, z) { const a = x - p.c[0], b = y - p.c[1], c = z - p.c[2]; return p.yaw ? p.d(a * p.cs - c * p.sn, b, a * p.sn + c * p.cs) : p.d(a, b, c); }
  /* only a few things can be the nearest one from inside a small cube of the room. Which, is worked out once for each cube */
  near(x, y, z, skip) {
    const i = Math.floor((x + 4) * 5), j = Math.floor((y + 1) * 5), k = Math.floor((z + 4) * 5); if (i < 0 || j < 0 || k < 0 || i > 59 || j > 24 || k > 84) return this.P; const key = ((k * 60 + i) * 25 + j) * 2 + (skip ? 1 : 0), g = this.G || (this.G = new Array(60 * 25 * 85 * 2)); let l = g[key]; if (l) return l;
    const X = (i + .5) / 5 - 4, Y = (j + .5) / 5 - 1, Z = (k + .5) / 5 - 4, q = []; let lo = 1e9; for (const p of this.P) { if (skip && p.shell) continue; const d = this.one(p, X, Y, Z); q.push([d, p]); if (d < lo) lo = d; } return g[key] = q.filter(e => e[0] < lo + .36).sort((a, b) => a[0] - b[0]).map(e => e[1]);
  }
  dist(x, y, z, skip) { let d = 1e9, who = null; for (const p of this.near(x, y, z, skip)) { const e = this.one(p, x, y, z); if (e < d) { d = e; who = p; } } this.who = who; return d; }
  solid(x, y, z, skip) { let d = 1e9; for (const p of this.near(x, y, z, skip)) { if (p.thinShade) continue; const e = this.one(p, x, y, z); if (e < d) d = e; } return d; }
  march(o, v, far = 12, skip, eps = .0012) { let t = .004; for (let i = 0; i < 130 && t < far; i++) { const d = this.dist(o[0] + v[0] * t, o[1] + v[1] * t, o[2] + v[2] * t, skip); if (d < eps) return { t, p: this.who }; t += d * .92; } return null; }
  normal(x, y, z) { const e = .0015, f = (a, b, c) => this.dist(x + a, y + b, z + c), n = [f(e, 0, 0) - f(-e, 0, 0), f(0, e, 0) - f(0, -e, 0), f(0, 0, e) - f(0, 0, -e)], l = hypot(...n) || 1; return n.map(v => v / l); }
  /* 0..1: how much of a lamp gets here */
  sees(p, q, size) { const v = q.map((a, i) => a - p[i]), L = hypot(...v), u = v.map(a => a / L); let t = .02 + .05 * hash(p[0] * 9173 | 0, p[1] * 7919 | 0, p[2] * 6271 | 0), s = 1; for (let i = 0; i < 48 && t < L - .06; i++) { const d = this.dist(p[0] + u[0] * t, p[1] + u[1] * t, p[2] + u[2] * t, true); const c = clamp(d / (size * t / L * 1.6 + .004)), th = this.who && this.who.thinShade; s = min(s, th ? 1 - (1 - c) * th : c); if (s < .02) return 0; t += clamp(d * .8, .012, .22); } return smooth(0, 1, s); }
  hollow(p, n) { let o = 0, k = 1; for (const h of [.03, .09, .2, .38]) { const d = this.solid(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h, true); o += (h - d) * k; k *= .62; } return clamp(1 - 1.35 * o); }
  light(p, n, o = {}) { let l = this.amb * (.75 + .25 * n[1]); if (!o.flat) l *= this.hollow(p, n); for (const q of this.L) { const v = q.p.map((a, i) => a - p[i]), L = hypot(...v), nl = (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / L, face = q.wrap ? (nl + q.wrap) / (1 + q.wrap) : nl; if (face <= 0) continue; let k = q.k * face / (1 + (L / q.r) ** 2); if (q.dir) { const c = -(v[0] * q.dir[0] + v[1] * q.dir[1] + v[2] * q.dir[2]) / L; k *= smooth(q.cone[0], q.cone[1], c); } if (k < .004) continue; l += k * this.sees([p[0] + n[0] * .006, p[1] + n[1] * .006, p[2] + n[2] * .006], q.p, q.size); } return l; }
  /* what a ray brings back: {l light, r ramp, id, t, fine} */
  look(o, v, deep = 0) {
    const h = this.march(o, v, 14); if (!h) return { l: 0, r: 'cold', id: 0, t: 14, n: [0, 0, 0] }; const p = [0, 1, 2].map(i => o[i] + v[i] * h.t), q = h.p, n = this.normal(...p), a = p[0] - q.c[0], b = p[1] - q.c[1], c = p[2] - q.c[2], loc = [a * q.cs - c * q.sn, b, a * q.sn + c * q.cs], nl = [n[0] * q.cs - n[2] * q.sn, n[1], n[0] * q.sn + n[2] * q.cs], m = typeof q.m === 'function' ? q.m(p, n, loc, nl) : q.m; let l = m.glow !== undefined ? m.glow : m.t * this.light(p, n);
    if (m.shine && deep < 2) { const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], w = v.map((x, i) => x - 2 * d * n[i]), g = this.look(p.map((x, i) => x + n[i] * .01), w, deep + 1), fr = m.shine * (.35 + .65 * Math.pow(1 - abs(d), 3)); l += g.l * fr; if (m.take && g.l * fr > .12) m.r_ = g.r; }
    if (m.gloss) for (const k of this.L) { const w = k.p.map((x, i) => x - p[i]), L = hypot(...w), hv = w.map((x, i) => x / L - v[i]), H = hypot(...hv), s = (hv[0] * n[0] + hv[1] * n[1] + hv[2] * n[2]) / H; if (s > 0) l += m.gloss * Math.pow(s, m.sharp || 60) * min(1, k.k); }
    return { l, r: m.r_ || m.r, id: m.id ? q.id * 100 + m.id : q.id, t: h.t, n, fine: !(m.wall || q.wall), line: q.line !== false };
  }
  /* cam: {p, yaw, f px, hz row of the horizon}. Verticals stay upright, unless it is tipped: down, in radians */
  shoot(W, H, cam, o = {}) {
    const SS = o.ss || 2, w = W * SS, h = H * SS, L = new Float32Array(w * h), I = new Int32Array(w * h), Z = new Float32Array(w * h), N = new Float32Array(w * h * 3), R = new Uint8Array(w * h), F = new Uint8Array(w * h), cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw), [y0, y1] = o.rows || [0, H];
    const [x0, x1] = o.cols || [0, W]; for (let j = y0 * SS; j < y1 * SS; j++) for (let i = x0 * SS; i < x1 * SS; i++) { const X = ((i + .5) / SS - W / 2) / cam.f, Y = (cam.hz - (j + .5) / SS) / cam.f, l = 1 / hypot(X, Y, 1), a = cam.down || 0, Q = Y * Math.cos(a) - Math.sin(a), K = Math.cos(a) + Y * Math.sin(a), v = [(X * cs + K * sn) * l, Q * l, (K * cs - X * sn) * l], g = this.look(cam.p, v), k = j * w + i; L[k] = g.l; I[k] = g.line ? g.id : -g.id; Z[k] = g.t * l; N.set(g.n, k * 3); R[k] = D.NAMES.indexOf(g.r); F[k] = g.fine ? 1 : 0; }
    return { W, H, SS, L, I, Z, N, R, F, y0, y1 };
  }
}
/* the photograph becomes a drawing: ink where things end, then tone cut to six colours */
function draw(q, o = {}) {
  const { W, H, SS, L, I, Z, N, R, F } = q, w = W * SS, h = H * SS, out = new Uint8Array(W * H), E = new Uint8Array(w * h), ex = o.gain || 1;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const k = y * w + x; for (const j of [k + 1, k + w]) { const a = I[k], b = I[j]; if (a < 0 || b < 0) continue; const zr = abs(Z[k] - Z[j]) / min(Z[k], Z[j]), dn = N[k * 3] * N[j * 3] + N[k * 3 + 1] * N[j * 3 + 1] + N[k * 3 + 2] * N[j * 3 + 2]; if ((a !== b && (zr > .012 || dn < .8 || Math.floor(a / 100) !== Math.floor(b / 100) || a > 99)) || (a === b && (zr > .05 || dn < .35))) E[Z[k] < Z[j] ? j : k] = 1; } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let l = 0, e = 0, f = 0, lo = 9, hi = 0; const c = {}; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const k = (y * SS + j) * w + x * SS + i, v = clamp(L[k] * ex); l += v; e += E[k]; f += F[k]; lo = min(lo, v); hi = max(hi, v); c[R[k]] = (c[R[k]] || 0) + 1; }
    const n = SS * SS, r = D.NAMES[+Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]]; l /= n; if (e >= SS && l < .75) { out[y * W + x] = 0; continue; } if (e >= SS) l *= .45; out[y * W + x] = D.ink(l, r, x, y, f * 2 >= n, hi - lo > .3);
  } return out;
}
module.exports = { Set3, draw, V };
