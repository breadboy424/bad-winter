/* Things that turn up in more than one room */
const { hypot, abs, max, min, cos, sin, PI } = Math, V = require('./set.js').V, { hash, noise } = require('./noise.js');
module.exports = s => {
  const T = {
    plaster: (t, sd = 4) => p => ({ wall: 1, t: t + (noise(p[0] * 3 + p[2] * 3, p[1] * 3, sd) - .5) * .05, r: 'cold' }),
    glass: (x, y, z, k = 1, fill = 0) => s.lathe(x, y, z, [[.034 * k, 0], [.036 * k, .004], [.005 * k, .012], [.004 * k, .095 * k], [.026 * k, .115 * k], [.042 * k, .15 * k], [.043 * k, .175 * k], [.034 * k, .225 * k]], p => { const h = (p[1] - y) / k; return h > .108 && h < .108 + .1 * fill ? { t: .7, r: 'wine', gloss: .9, sharp: 30 } : { t: h > .1 ? .32 : .8, r: 'cold', gloss: 1.2, sharp: 22 }; }, { thin: .0024, shell: 1 }),
    bottle: (x, y, z) => s.lathe(x, y, z, [[.036, 0], [.037, .19], [.014, .235], [.013, .3], [.016, .303], [.016, .315], [0, .316]], p => { const h = p[1] - y; return h > .06 && h < .14 ? { t: .95, r: 'cold' } : h > .245 ? { t: .6, r: 'wine' } : { t: .22, r: 'cold', gloss: .9, sharp: 26 }; }),
    /* links of real chain, hung a little slack between two points. n: which way the flat of the wall faces */
    chain: (a, b, o = {}) => { const L = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = o.k || .034, n = Math.round(L / (k * 1.35)), sag = o.sag === undefined ? .05 : o.sag, m = { t: 1, r: 'cold', gloss: .9, sharp: 18 }, w = k * .5, r = k * .15; for (let i = 0; i < n; i++) { const t = (i + .5) / n, c = a.map((v, j) => v + (b[j] - v) * t); c[1] -= sag * sin(PI * t); const dx = b[0] - a[0], dy = b[1] - a[1] - sag * PI * cos(PI * t), ang = Math.atan2(dy, dx), cs = cos(ang), sn = sin(ang), flat = i & 1; s.add(c, k * 1.1, (x, y, z) => { const u = x * cs + y * sn, v = -x * sn + y * cs, p = flat ? z : v, q = flat ? v : z, e = max(abs(u) - k * .42, 0); return hypot(hypot(e, p) - w * .62, q) - r; }, { m, line: false }); } },
    padlock: (x, y, z, k = 1) => { s.box(x - .036 * k, y - .06 * k, z - .016 * k, x + .036 * k, y, z + .016 * k, p => hypot(p[0] - x, p[1] - y + .034 * k) < .008 * k || (abs(p[0] - x) < .003 * k && p[1] < y - .034 * k && p[1] > y - .05 * k) ? { t: 0, r: 'ink' } : { t: .85, r: 'rose', gloss: .7 }, { round: .006 * k }); s.add([x, y, z], .06 * k, (a, b, c) => max(hypot(hypot(a, max(b - .014 * k, 0)) - .024 * k, c) - .006 * k, -b - .002), { m: { t: 1, r: 'cold', gloss: 1 } }); },
    /* cloth hung from a rail at y1, as wide as x0..x1, facing -z */
    drape: (x0, x1, y0, y1, z, m, k = 30, a = .03) => s.add([(x0 + x1) / 2, (y0 + y1) / 2, z], hypot(x1 - x0, y1 - y0) / 2 + .1, (x, y, c) => max(abs(c + a * sin(x * k + sin(x * 6) * 1.2 + sin(y * 1.2) * .3)) - .02, abs(x) - (x1 - x0) / 2, abs(y) - (y1 - y0) / 2) * .5, { m }),
    /* a soft block: cushion, mattress, folded towel */
    soft: (x, y, z, a, b, c, r, m, o = {}) => s.add([x, y, z], hypot(a, b, c) + .04, (X, Y, Z) => (V.box(X, Y, Z, a, b * (1 - .1 * ((X / a) ** 2 + (Z / c) ** 2)) + .01, c, r) - .003 * sin(X * 23 + Z * 17)) * .8, Object.assign({ m }, o)),
    ball: (x, y, z, R, m, o = {}) => s.add([x, y, z], R + .01, (a, b, c) => hypot(a, b, c) - R, Object.assign({ m }, o))
  }; return T;
};
