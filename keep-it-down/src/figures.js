/* KEEP IT DOWN :: figures.js
   The people from across a room, and what they sit on. The heads are the ones from the close-ups, put in small. Everything below the
   chin is drawn here: a chest, two arms with an elbow in each, two hands, made up again for every pose. */
(function () {
  const KD = globalThis.KD, D = KD.draw, { clamp, lerp, hash, smooth } = KD, K = 0, B = 1, G = 2, M = 3, R = 4, A = 5;
  const line = (I, p, w = 1.5, o) => I.line(p, w, K, Object.assign({ keep: 1 }, o)), cloth = (I, p, c, o) => { const S = I.fill(p, c, o); I.edge(S, 1.7, K, { keep: 1 }); return S; };
  /* one shape: value, darks put in by f, cut, inked */
  const form = (I, p, t, C, f, w = 1.9) => { const S = I.begin(I.shape(p), t); if (f) f(S); I.cut(C, { grit: 1.2 }); I.trace(S.p.concat([S.p[0]]), w, K, { keep: 1 }); return S; };
  /* ------------------------------------------------------------------ bodies. Sizes are px with a head at half size, the lamp is up on the left */
  const SKIN = [K, G, M, B], LX = -.5, LY = -.62, LZ = .6, { vnoise } = KD;
  /* a line of [x, y, half width] as somewhere to walk: evenly placed samples in px */
  function walk(I, J, n = 26) {
    const at = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), g = i => J[clamp(i, 0, J.length - 1)], q = [];
    for (let i = 0; i < J.length - 1; i++) for (let k = 0; k < 14; k++) { const t = k / 14; q.push([0, 1, 2].map(j => at(g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j], t))); } q.push(J[J.length - 1]);
    const p = q.map(([x, y, r]) => { const z = I.P([x, y]); return [z[0], z[1], Math.max(.5, r * I.s)]; }), l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = l[l.length - 1], out = []; let j = 0;
    for (let i = 0; i <= n; i++) { const z = L * i / n; while (j < l.length - 2 && l[j + 1] < z) j++; const t = clamp((z - l[j]) / ((l[j + 1] - l[j]) || 1)); out.push([0, 1, 2].map(k => lerp(p[j][k], p[j + 1][k], t))); } out.L = L; return out;
  }
  /* what is left of an edge, inside a drawing. On the side away from the lamp a thin dark, in lengths, with gaps; on the lamp's side only a step down in value, and not much of it.
     Nothing where either side is dark already. hard: between two fingers, where there has to be one */
  function brink(I, S, amt = .8, f, hard) {
    const { w, h, d } = I, sd = I.no++, hit = []; for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { const i = y * w + x; if (!S.m[i] || d[i] === K || (f && !f(x, y))) continue; for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const X = x + a, Y = y + b, q = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || S.m[q] || d[q] === 255 || d[q] === K) continue; const away = a + b > 0, n = vnoise(x * .1 + 9, y * .1 + 9, sd); if (hard ? n < .95 : n < (away ? .62 : .5) * amt + .06) hit.push([i, hard || away && n < .5 * amt + .06]); break; } }
    for (const [i, k] of hit) d[i] = k && d[i] !== B ? K : hard ? (hash(i, sd, 2) < .4 ? G : K) : d[i] === B ? M : d[i] === M ? G : K; return S;
  }
  /* work in the px of the board for a moment */
  const px = (I, f) => { const P = I.P, s = I.s; I.at(0, 0, 1); f(); I.P = P; I.s = s; };
  /* a fold in px: a valley, and the ridge that threw it, on the side the lamp is on */
  const ply = (I, q, k = .3, r = 4) => { I.fold(q, -k, r); I.fold(q.map(([x, y]) => [x - r * .45, y - r * .55]), k * .6, r * .8); };
  const crimp = (I, q, k, r = 4) => { const p = q.map(I.P), s = I.s; px(I, () => ply(I, p, k, r * s)); };
  /* a sleeve, a leg, a finger: anything round and longer than it is wide. o.t how light, o.k how round, o.run light added along it, o.end flat ends (1 start, 2 end),
     o.bag(u, side) cloth standing off it, o.folds [[[u, w], ...], how dark, how wide], where u goes along it 0..1 and w across -1..1 */
  function limb(I, J, C, o = {}) {
    const p = walk(I, J, o.n || 26), n = p.length - 1, { w, h } = I, m = new Uint8Array(w * h), t = o.t === undefined ? .6 : o.t, kk = o.k === undefined ? .5 : o.k; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (const [x, y, r] of p) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); } const pad = 4;
    const S = { m, x0: clamp(Math.floor(x0) - pad, 0, w - 1), x1: clamp(Math.ceil(x1) + pad, 0, w - 1), y0: clamp(Math.floor(y0) - pad, 0, h - 1), y1: clamp(Math.ceil(y1) + pad, 0, h - 1) }; I.begin(S, t); const v = I.T.v;
    for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) {
      let b = 1e9, bu = 0, bw = 0, br = 1, tx = 1, ty = 0; for (let i = 0; i < n; i++) { const a = p[i], c = p[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy || 1e-6; let e = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; if ((i === 0 && e < 0 && o.end & 1) || (i === n - 1 && e > 1 && o.end & 2)) continue; e = clamp(e); const X = x - a[0] - dx * e, Y = y - a[1] - dy * e, r = lerp(a[2], c[2], e), dd = Math.hypot(X, Y) / r; if (dd < b) { b = dd; const l = Math.sqrt(l2); tx = dx / l; ty = dy / l; bw = (X * -ty + Y * tx) / r; bu = (i + e) / n; br = r; } }
      const z = o.bag ? 1 + o.bag(bu, Math.sign(bw)) / br : 1; if (b > z) continue; const i = y * w + x; m[i] = 1; const a = clamp(bw / z, -1, 1) * .96, nz = Math.sqrt(1 - a * a), lit = -ty * a * LX + tx * a * LY + nz * LZ; v[i] = t + kk * (lit - LZ) + (o.run ? o.run * (bu - .5) : 0);
    }
    S.q = (u, a) => { const f = clamp(u) * n, i = Math.min(n - 1, f | 0), e = f - i, c = p[i], d = p[i + 1], l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, r = lerp(c[2], d[2], e); return [lerp(c[0], d[0], e) - (d[1] - c[1]) / l * a * r, lerp(c[1], d[1], e) + (d[0] - c[0]) / l * a * r]; };
    px(I, () => { for (const [q, k, r] of o.folds || []) ply(I, q.map(([u, a]) => S.q(u, a)), k, r); if (o.f) o.f(S); }); I.cut(C, { grit: o.grit === undefined ? .7 : o.grit, flat: .45 }); if (o.edge !== 0) brink(I, S, o.edge === undefined ? .8 : o.edge, o.on, o.hard); return S;
  }
  /* any other piece of cloth or skin: a flat shape that turns away at its edges. o.r how far in it turns, o.folds in the units of the drawing */
  function slab(I, pts, C, o = {}) {
    const S = pts.m ? pts : I.shape(pts, o.in), { w, h } = I, t = o.t === undefined ? .6 : o.t, kk = o.k === undefined ? .4 : o.k, R = (o.r || 9) * I.s; I.begin(S, t); const D = I.reach(S), v = I.T.v, g = (x, y) => D[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)], z = Math.max(1, R * .3 | 0);
    for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { const i = y * w + x; if (!S.m[i] || D[i] > R + z) continue; const s = clamp(1 - D[i] / R); let a = g(x + z, y) - g(x - z, y), b = y + z >= h ? 0 : g(x, y + z) - g(x, y - z); const l = Math.hypot(a, b) || 1, sl = s * .95; v[i] += kk * (-a / l * sl * LX - b / l * sl * LY + (Math.sqrt(1 - sl * sl) - 1) * LZ); }
    if (o.up) { const [a, b, c] = o.up, p = I.P([0, a])[1], q = I.P([0, b])[1]; for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) v[y * w + x] += c * clamp((y - p) / (q - p)); }
    for (const [q, k, r] of o.folds || []) crimp(I, q, k, r); if (o.f) o.f(S); I.cut(C, { grit: o.grit === undefined ? .7 : o.grit, flat: .45 }); if (o.edge !== 0) brink(I, S, o.edge === undefined ? .8 : o.edge, o.on, o.hard); return S;
  }
  /* what something throws on whatever is under it */
  const cast = (I, S, dx, dy, k = .6) => { const { w, h, d } = I, was = S.m; for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { if (!was[y * w + x]) continue; const X = x + dx, Y = y + dy; if (X < 0 || X >= w || Y < 0 || Y >= h) continue; const i = Y * w + X; if (was[i] || d[i] === 255) continue; if (KD.bayer(X, Y) < k) d[i] = K; } };

  /* a hand, seen from its back. x, y: the wrist. a: where the fingers point, degrees, 90 is down. o.k size (1: 33 px), o.th which side the thumb is on, 1 or -1 (1: left of the fingers when they point down)
     o.drape: lying along the top of something, the fingers down over the end of it. o.nail: near enough to see them
     o.flat: how much of its length lies away from us. o.long fingers, o.fat. o.bend [index .. little] how far each is closed 0..1, o.fan degrees between them, o.thumb [out, along] */
  function hand(I, x, y, a, o = {}) {
    const k = o.k || 1, th = o.th || 1, fl = o.flat || 1, lg = o.long || 1, fat = o.fat || 1, C = o.C || SKIN, t = o.t === undefined ? .72 : o.t, A = a * Math.PI / 180, cs = Math.cos(A), sn = Math.sin(A), du = o.drape ? u => u < 14 ? u * .42 : 5.9 + (u - 14) : u => u, q = (z, v) => { const u = du(z); return [x + (u * cs + v * th * sn) * k, y + (u * sn - v * th * cs) * k * fl]; }, W = r => r * k * fat, bend = o.bend || [.1, .05, .1, .2], fan = o.fan === undefined ? 5 : o.fan;
    const all = { m: new Uint8Array(I.w * I.h), x0: I.w - 1, x1: 0, y0: I.h - 1, y1: 0 }, add = S => { for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) if (S.m[y * I.w + x]) all.m[y * I.w + x] = 1; all.x0 = Math.min(all.x0, S.x0); all.x1 = Math.max(all.x1, S.x1); all.y0 = Math.min(all.y0, S.y0); all.y1 = Math.max(all.y1, S.y1); return S; };
    /* v runs from the thumb side to the little finger. base along, base across, length, half width */
    const F = [[16.4, -6, 13.6, 2.25], [17.4, -1.9, 15.6, 2.35], [16.8, 2.3, 14.4, 2.25], [14.8, 6.3, 11, 1.95]];
    const finger = i => { const [bu, bv, l, r] = F[i], g = ((i - 1.4) * fan + (o.turn || 0)) * Math.PI / 180, b = bend[i], L = l * lg, u1 = bu + Math.cos(g) * L * .5, v1 = bv + Math.sin(g) * L * .5, u2 = u1 + Math.cos(g * .7) * L * .5 * (1 - b * 1.2), v2 = v1 + Math.sin(g * .7) * L * .5 - b * 1.2; const Z = add(limb(I, [[...q(bu - 3, bv), W(r + .2)], [...q(u1, v1), W(r + .15)], [...q(u2, v2), W(r * .82)]], C, { t: t + .04 - i * .025, k: .62, n: 14, grit: .3, edge: 1, run: -.16, f: S => { if (o.swell) I.fold([S.q(.5, -1), S.q(.5, 1)], -.3, 2); }, hard: 1 })); if (o.nail) px(I, () => { const [X, Y] = Z.q(.93, 0); I.line([[X - 1.6, Y + 1], [X + 1.6, Y + 1]], 1, G, { keep: 1, rough: 0 }); I.line([[X - 1, Y], [X + 1, Y]], 1, B, { keep: 1, rough: 0 }); I.line([[X - 1, Y - 1], [X + 1, Y - 1]], 1, B, { keep: 1, rough: 0 }); }); return Z; };
    const thumb = () => { const [ou, al] = o.thumb || [6, 0], p = [[...q(3, -4.4), W(3.6)], [...q(9 + al * .5, -7.6 - ou * .4), W(3)], [...q(16.5 + al, -8.2 - ou * .75), W(2.1)]]; return add(limb(I, p, C, { t: t + .02, k: .6, n: 14, grit: .3, edge: 1, hard: 1 })); };
    if (o.under) thumb(); for (const i of o.order || [3, 2, 1, 0]) finger(i); if (!o.under) thumb();
    /* the back of it goes on last: broad, lit, a dip behind each knuckle */
    const P = add(slab(I, [q(-3, -4.8 * fat), q(4, -6 * fat), q(10, -8 * fat), q(16, -8.2 * fat), q(18.6, -5.4 * fat), q(19, -1.8), q(18.2, 2.4), q(16.4, 6.4 * fat), q(13, 8 * fat), q(6, 6.8 * fat), q(-3, 4.8 * fat)], C, { t: t + .05, k: .5, r: 6 * k, grit: .3, edge: 0, f: S => { for (const [v, l] of [[-3.8, 17], [.3, 17.6], [4.2, 16.4]]) I.fold([q(l + 1, v), q(l - 5, v * .86)], o.gaunt ? -.5 : -.3, (o.gaunt ? 2.4 : 2) * k); for (const [v, l] of [[-6, 16], [-1.8, 17.2], [2.3, 16.4], [6, 14.4]]) I.fold([q(l + .6, v - 1), q(l + .6, v + 1)], .3, 2.4 * k); if (o.gaunt) for (const v of [-4.6, -1.4, 1.8, 4.6]) I.fold([q(2, v * .6), q(14, v)], .22, 1.6 * k); } }));
    brink(I, P, 1, (X, Y) => { const [a, b] = I.P([x, y]); return ((X - a) * cs + (Y - b) / (o.drape ? .42 : fl) * sn) < 11 * k * I.s; }, 1); I.line([q(7, -6.4 * fat), q(11, -6.8 * fat), q(15.4, -8.4 * fat)], [.6, 1, 0], K, { keep: 1 }); all.at = q; return all;
  }
  /* -------------------------------------------------------------- what they wear. [colours dark to light, how light it starts], a step down when the house has gone */
  const CL = {
    wool: st => [[K, G, M], [.6, .57, .5, .46][st]], skirt: st => [[K, G, M, B], [.57, .54, .5, .44][st]], blouse: st => [SKIN, [.93, .88, .74, .68][st]],
    shirt: st => [SKIN, [.86, .8, .66, .54][st]], slacks: st => [[K, G, M], [.62, .58, .48, .46][st]],
    coat: st => [st > 1 ? [K, G, G, M] : SKIN, [.64, .62, .74, .68][st]], crew: st => [[K, G, M], [.44, .42, .38, .36][st]], jeans: st => [[K, G, G, M], [.66, .64, .54, .5][st]],
    jumper: st => [[K, G, M, B], [.6, .58, .48, .44][st]]
  };
  /* a button */
  const button = (I, x, y, r = 1.5, lit = B) => { const [X, Y] = I.P([x, y]); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (Math.abs(i) + Math.abs(j) < 2 || r > 1.5) I.px(X + i, Y + j, K); I.px(X, Y, lit); };
  /* one arm: shoulder, elbow, wrist, hand. m -1 is the side the lamp is on. c: what sort of sleeve. h: the hand, as for hand(), with its direction in h.a */
  const ARM = { diane: { r: [10.6, 9.4, 8.6, 6.6], c: 'wool', cuff: 5 }, greg: { r: [10.8, 9.6, 8.6, 6.8], c: 'shirt', cuff: 5 }, dale: { r: [16, 14.6, 13, 10], c: 'coat', cuff: 4 }, me: { r: [14, 13, 11.6, 9.6], c: 'jumper', cuff: 7 } };
  function upper(I, who, st, m, s, e, o = {}) {
    const a = ARM[who], [C, t] = CL[a.c](st), [r0, r1] = (o.r || a.r), k = who === 'dale' ? 1.3 : 1, was = I.d.slice(), [cx, cy] = I.P(s), R0 = r0 * I.s, far = (x, y) => Math.hypot(x - cx, y - cy);
    const S = limb(I, [[s[0], s[1], r0], [lerp(s[0], e[0], .5) + m * 1.6, lerp(s[1], e[1], .5), lerp(r0, r1, .4)], [e[0], e[1], r1]], C, { t: t + (m < 0 ? .06 : -.1) + (o.t || 0), k: .42, bag: (u, w) => 1.3 * k * Math.sin(u * 9 + (w > 0 ? 2 : 0)) * smooth(.4, .85, u),
      folds: [[[[.16, -m * .95], [.3, -m * .2], [.34, m * .5]], .22, 4.6 * k], [[[.5, m * .95], [.6, m * .3], [.56, -m * .4]], .3, 3.8 * k], [[[.68, -m * .95], [.76, -m * .1], [.7, m * .5]], .34, 3.6 * k], [[[.84, m * .9], [.88, m * .1], [.82, -m * .5]], .32, 3.4 * k]], edge: .7, on: (x, y) => far(x, y) > R0 * 1.15 });
    /* it is set into the body of the thing, not stuck on the outside of it */ for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { const i = y * I.w + x; if (S.m[i] && was[i] !== 255 && KD.bayer(x, y) < 1.25 - far(x, y) / (R0 * 1.25)) I.d[i] = was[i]; }
    I.line([[s[0] - m * r0 * .5, s[1] - r0 * 1.02], [s[0] - m * r0 * .84, s[1] - r0 * .1], [s[0] - m * r0 * .7, s[1] + r0 * 1.1]], [.6, 1, 1], K, { keep: 1, rough: .5 }); return S;
  }
  function lower(I, who, st, m, e, w, h, o = {}) {
    const a = ARM[who], [C, t] = CL[a.c](st), r = o.r || a.r, k = who === 'dale' ? 1.3 : 1, dx = w[0] - e[0], dy = w[1] - e[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, soft = a.c === 'wool' || a.c === 'jumper'; let H = null; const [ex, ey] = I.P(e), RE = r[2] * I.s, along = (x, y) => ((x - ex) * ux + (y - ey) * uy) / RE;
    if (h) { H = hand(I, w[0] + ux * 1, w[1] + uy * 1, h.a, h); cast(I, H, h.sx === undefined ? 1 : h.sx, 2, h.sh === undefined ? .7 : h.sh); }
    const was = I.d.slice(), S = limb(I, [[e[0], e[1], r[2]], [lerp(e[0], w[0], .4), lerp(e[1], w[1], .4), lerp(r[2], r[3], .35)], [w[0], w[1], r[3]]], C, { t: t + (m < 0 ? .1 : -.02) + (o.t || 0), k: .45, end: 2, bag: (u, z) => 1.1 * k * Math.sin(u * 11 + (z > 0 ? 1.6 : 0)) * smooth(1, .5, u),
      folds: [[[[.0, .95], [.14, .2], [.08, -.6]], .36, 3.8 * k], [[[.26, -.95], [.34, -.2], [.28, .5]], .32, 3.4 * k], [[[.5, .95], [.56, .3], [.52, -.3]], .28, 3.2 * k], [[[.76, -.9], [.72, 0], [.78, .8]], .3, 2.8 * k]], edge: .85, on: (x, y) => along(x, y) > -.1 });
    /* round the back of the elbow it is still the same sleeve; the crease is on the inside of the bend */ for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { const i = y * I.w + x, u = along(x, y); if (S.m[i] && was[i] !== 255 && u < .2 && KD.bayer(x, y) < .2 - u * 1.3) I.d[i] = was[i]; }
    I.line([[e[0] - m * r[2] * .95, e[1] - r[2] * .25], [e[0] - m * r[2] * .3, e[1] - r[2] * .1], [e[0] + m * r[2] * .15, e[1] - r[2] * .3]], [1.6, 1.2, 0], K, { keep: 1, rough: .5 });
    /* the cuff: the same sleeve, turned in at the end. One edge, the shadow it throws on the skin, and a button or a rib. o.over: how far down over the hand it has been pulled */
    const b = p => [w[0] + ux * p, w[1] + uy * p], cr = r[3] * (a.c === 'coat' ? 1.04 : 1), z1 = 1 + (o.over || 0), Q = limb(I, [[...b(-a.cuff), cr], [...b(z1), cr * (soft ? .96 : 1)]], C, { t: t + (m < 0 ? .1 : -.01) + (o.t || 0), k: .45, end: 3, n: 8, edge: 0 }); cast(I, Q, Math.round(ux * 2), Math.round(uy * 1.6) || 1, .7);
    px(I, () => { if (soft) for (let i = 0; i < 7; i++) { const z = -.84 + i * .28; I.line([Q.q(.1, z), Q.q(.95, z)], 1, i % 2 ? G : K, { in: Q, keep: 1, rough: 0, over: i % 2 ? [M, B] : [M, B, G] }); } else { I.line([Q.q(.1, -.7), Q.q(.06, 0), Q.q(.1, .7)], 1, G, { in: Q, keep: 1, rough: 1.4, over: [M, B] }); const p = Q.q(.55, -.45 * m); I.px(p[0], p[1], K); } });
    if (o.f) o.f(S, Q); return { S, Q, H };
  }
  /* ---- torsos. 0, 0 is the pit of the neck, half size. h: how far down it goes before something is in front of it. o.c: which way it is turned, px at the middle */
  const TORSO = {
    diane(I, st, h, o = {}) {
      const c = o.c || 0, [W, wt] = CL.wool(st), [Bc, bt] = CL.blouse(st), hang = o.hang || 0;
      /* blouse */ slab(I, [[-13, -3], [0, 6], [13, -3], [20, 20], [10, 46], [-10, 46], [-18, 20]], Bc, { t: bt, k: .3, r: 8, folds: [[[[-6, 8], [-5, 24], [-1, 38]], .2, 3], [[[8, 8], [6, 22], [2, 38]], .26, 3.4]], edge: 0 });
      I.line([[c * .4, 7], [c * .8, 40]], 1, K, { keep: 1 }); button(I, c * .5, 14); button(I, c * .65, 25);
      const side = m => { const y = [0, 0, -1, -3][st]; return slab(I, [[m * 11, -5 + y], [m * 25, 2 + y], [m * 40, 8 + y], [m * 49, 18], [m * 48, 40], [m * 44, Math.min(h * .7, 58)], ...(o.lap ? [[m * 47, h - 7], [m * 41, h + 3], [m * 26, h + 5], [m * 14, h + 2], [m > 0 ? c + 1 : c - 4, h + 4, 1]] : [[m * (o.hip || 45 + hang), h, 1], [m > 0 ? c + 1 : c - 4, h, 1]]), [m > 0 ? c + 2 : c - 3, 38], [m * 8, 24], [m * 13, 8]], W, { t: wt + (m < 0 ? .06 : -.08), k: .42, r: 13,
        folds: [[[[m * 36, 16], [m * 28, 28], [m * 26, 42]], .2, 6], [[[m * 43, 28], [m * 33, 41], [m * 27, 56]], .2, 5], [[[m * 44, h - 24], [m * 34, h - 13], [m * 20, h - 7]], .26, 5], [[[m * 42, h - 9], [m * 30, h - 4], [m * 14, h - 3]], .26, 4], [[[m * 14, 14], [m * 22, 22], [m * 20, 34]], .16, 4]], edge: .6 }); };
      side(1); side(-1);
      /* the ribbed band round the neck of it and down the front, and its buttons */
      const band = (p, t) => { const S = limb(I, p, W, { t, k: .3, n: 30, end: 0, grit: .3, edge: .7 }); px(I, () => { for (let i = 1; i < 30; i++) I.line([S.q(i / 30, -.8), S.q(i / 30, .8)], 1, i % 2 ? K : G, { in: S, keep: 1, rough: 0, over: i % 2 ? [M, G] : [M] }); }); return S; };
      band([[12, -4, 2.6], [12.6, 8, 2.8], [8, 24, 2.8], [c + 1, 38, 2.8]], wt - .02); band([[-12, -4, 2.8], [-12.6, 8, 3], [-7, 24, 3], [c - 1, 38, 3.2], [c - 1, h, 3.2]], wt + .16); for (let y = 42; y < h - 2; y += 13) button(I, c - 1, y, 2);
      /* collar */ for (const m of [1, -1]) slab(I, [[m * 11.5, -7, 1], [m * 5, -1], [c * .3 + m * .6, 6.6, 1], [m * 7, 14, 1], [m * 16.5, 3, 1]], Bc, { t: bt + (m < 0 ? .06 : -.16), k: .3, r: 4, edge: 1, grit: .3 });
    },
    greg(I, st, h, o = {}) {
      const c = o.c || 0, [C, t] = CL.shirt(st), dn = [0, 2, 5, 8][st], hp = o.hip || 48, P = [[-12, -6], [-22, 1], [-34, 11 + dn * .4], [-43, 25 + dn], [-44, 46], [-hp + 1, h - 16], ...(o.lap ? [[-hp - 2, h - 6], [-hp * .84, h + 4], [-hp * .5, h + 3], [-hp * .2, h + 6], [hp * .2, h + 6], [hp * .5, h + 3], [hp * .84, h + 4], [hp + 2, h - 6]] : [[-hp, h, 1], [hp, h, 1]]), [hp - 1, h - 16], [44, 46], [43, 25 + dn], [34, 11 + dn * .4], [22, 1], [12, -6], [0, 4]];
      const S = slab(I, P, C, { t, k: .42, r: 15, folds: [[[[-32, 18], [-24, 30], [-22, 46]], .22, 5], [[[33, 18], [24, 32], [23, 48]], .28, 5.5], [[[-40, 44], [-26, 52], [-8, 50]], .2, 5], [[[40, 46], [28, 55], [10, 54]], .26, 5], [[[-42, h - 16], [-24, h - 9], [-4, h - 12]], .26, 5], [[[42, h - 14], [24, h - 8], [6, h - 11]], .3, 5], [[[-36, h - 4], [-18, h], [0, h - 3]], .24, 4]], f: () => { I.sh([[16, -10], [60, -10], [60, h + 9], [22, h + 9], [14, 40]], -.16, 12); }, edge: .5 });
      /* the check: one thread in ten, bent by the belly under it */ for (let x = -44; x < 46; x += 6) I.line([[x * .8, -4], [x * 1.0, 30], [x * 1.04, h]], 1, st > 1 ? K : M, { in: S, keep: 1, rough: .3, over: st > 1 ? [G] : [B] }); for (let y = 4; y < h; y += 6) I.line([[-46, y + 3], [-20, y], [c, y + 2], [20, y], [46, y + 3]], 1, st > 1 ? K : G, { in: S, keep: 1, rough: .3, over: st > 1 ? [G] : [M] });
      /* the placket, buttoned, not quite straight */ limb(I, [[c * .3, 5, 3.4], [c, 34, 3.4], [c * 1.2, h + 2, 3.4]], C, { t: t + .02, k: .18, end: 3, edge: 1, on: x => x > I.P([c * .7, 0])[0], grit: .3 }); for (let y = 12; y < h - 2; y += 13) button(I, lerp(c * .3, c * 1.1, y / h), y, 1.5, B);
      /* pocket */ slab(I, [[15, 27, 1], [32, 29, 1], [31, 46], [23.5, 50], [16, 45]], C, { t: t - .1, k: .24, r: 5, edge: 1, in: S }); I.line([[15, 31], [32, 33]], 1, K, { keep: 1, in: S });
      for (const m of [1, -1]) slab(I, [[m * 12.5, -9, 1], [m * 6, -2], [c * .2 + m * .8, 5.6, 1], [m * 9, 16.5, 1], [m * 20, 4, 1]], C, { t: t + (m < 0 ? .08 : -.14), k: .3, r: 4, edge: 1, grit: .3 }); return S;
    },
    dale(I, st, h, o = {}) {
      const wd = [1, 1.03, 1.1, 1.2][st], [C, t] = CL.coat(st), [Cc, ct] = CL.crew(st), X = x => x * wd;
      /* the shirt under it, over a belly */ slab(I, [[-22, -9], [0, 2], [23, -9], [X(36), 14], [X(38), h * .6], ...(o.lap ? [[X(40), h - 8], [X(26), h + 4], [0, h + 8], [X(-26), h + 5], [X(-40), h - 8]] : [[X(36), h, 1], [X(-34), h, 1]]), [X(-37), h * .6], [X(-34), 14]], Cc, { t: ct, k: .5, r: 20, folds: [[[[-26, 20], [-10, 28], [8, 26]], .26, 5], [[[26, 18], [14, 30], [12, 44]], .24, 5], [[[-30, h - 22], [-6, h - 14], [18, h - 18]], .3, 6], [[[28, h - 8], [6, h - 4], [-16, h - 8]], .3, 5]], edge: 0 });
      const rb = limb(I, [[-21, -10, 2.4], [-13, -2, 2.8], [0, 2.6, 2.8], [14, -2, 2.8], [22, -10, 2.4]], Cc, { t: ct + .16, k: .3, end: 0, n: 30, edge: 1, grit: .3 }); px(I, () => { for (let i = 1; i < 26; i++) I.line([rb.q(i / 26, -.7), rb.q(i / 26, .7)], 1, K, { in: rb, keep: 1, rough: 0, over: i % 2 ? [G, M] : [M] }); });
      for (const m of [1, -1]) {
        const S = slab(I, [[m * 24, -14], [m * 40, -6], [m * X(58), 2], [m * X(73), 16], [m * X(76), 40], ...(o.lap ? [[m * X(77), h - 14], [m * X(76), h], [m * X(64), h + 8], [m * X(50), h + 3], [m * X(38), h + 9], [m * X(m < 0 ? 25 : 31), h + 3]] : [[m * X(o.hip || 76), h, 1], [m * X(m < 0 ? 24 : 30), h, 1]]), [m * X(m < 0 ? 22 : 28), h * .6], [m * X(25), 26], [m * 24, 6]], C, { t: t + (m < 0 ? .04 : -.12), k: .42, r: 16, folds: [[[[m * 62, 18], [m * 52, 34], [m * 50, 50]], .24, 7], [[[m * 66, h - 26], [m * 50, h - 16], [m * 34, h - 18]], .28, 7], [[[m * 30, 34], [m * 40, 46], [m * 38, 58]], .16, 6], ...(o.lap ? [[[[m * X(50), h + 3], [m * X(54), h - 10], [m * X(62), h - 24]], .34, 6], [[[m * X(37), h + 8], [m * X(42), h - 6], [m * X(38), h - 18]], .26, 5], [[[m * X(74), h - 2], [m * X(64), h - 8], [m * X(56), h - 7]], .28, 5]] : [])], edge: .7 }); if (o.lap) { I.line([[m * X(75), h - 3], [m * X(64), h + 4], [m * X(50), h - 1], [m * X(38), h + 5], [m * X(29), h]], 1, G, { in: S, keep: 1, rough: 1, over: [M, B] }); cast(I, S, 0, 4, .7); }
        /* the yoke seam, sewn twice, and the edge the zip is on */ I.line([[m * 38, 19], [m * 54, 22], [m * X(70), 27]], 1, K, { in: S, keep: 1, rough: .4 }); I.line([[m * 38, 21], [m * 54, 24], [m * X(70), 29]], 1, G, { in: S, keep: 1, rough: 1.4, over: [M, B] }); I.line([[m * X(m < 0 ? 28 : 34), 30], [m * X(m < 0 ? 27 : 33), h]], 1, G, { in: S, keep: 1, rough: .8, over: [M, B] });
        if (m > 0) { slab(I, [[X(40), 32, 1], [X(60), 34, 1], [X(59), 54, 1], [X(41), 52, 1]], C, { t: t - .12, k: .2, r: 5, in: S, edge: 1 }); slab(I, [[X(39), 31, 1], [X(61), 33, 1], [X(60), 40], [X(50), 42.6], [X(40), 38.6]], C, { t: t - .02, k: .3, r: 4, in: S, edge: 1 }); button(I, X(50), 39, 2); }
      }
      /* the collar, wide, stiff, standing off the neck */
      for (const m of [1, -1]) { const S = slab(I, [[m * 23, -22], [m * 27, -8], [m * 21, 8], [m * 25, 26, 1], [m * 44, 22], [m * 50, 4, 1], [m * 38, -12]], C, { t: t + (m < 0 ? .12 : -.08), k: .4, r: 7, edge: 1, folds: [[[[m * 26, -16], [m * 36, -4], [m * 42, 12]], .2, 5]] }); /* wide cord, running the length of it */ for (let i = 1; i < 9; i++) { const u = i / 9, v = [[25, 37, -22, -13], [27, 48, -8, 2], [22, 51, 8, 8], [25, 45, 24, 21]].map(([a, b, c, d]) => [m * lerp(a, b, u), lerp(c, d, u)]); for (const [c, on] of [[G, [M, B]], [K, [G]]]) I.line(v, 1, c, { in: S, keep: 1, rough: .5, over: on }); } }
    }
  };
  /* the head and the neck, from their owner's drawing */
  function head(I, who, st, ex, o) { const L = new KD.Ink(I.w, I.h); D.put(L, who, st, ex, Object.assign({ small: 1, s: .5, bare: 1 }, o)); L.outline(0); return L; }
  /* --------------------------------------------------------------- people, put together. The drawing is on its own board first, so its edge can be found */
  /* the outside of somebody: a thin dark in lengths on the side away from the lamp, next to nothing where the light catches them, and lost where they are dark themselves */
  function rim(L, k = 1) { const { w, h, d } = L, o = d.slice(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i] !== 255) continue; let c = 9, lit = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && d[q] !== 255) { const v = d[q] === B || d[q] === M ? 0 : d[q] === K ? 2 : 1; if (v < c) { c = v; lit = a + b > 0; } } } if (c < 9 && vnoise(x * .07, y * .07, 31) < (lit ? [.34, .3, .2] : [.62, .5, .2])[c] * k) o[i] = K; } L.d = o; return L; }
  const layer = (I, f, k) => { const L = new KD.Ink(I.w, I.h); L.rough = .6; f(L); L.at(0, 0, 1); rim(L, k); I.over(L); return L; };
  /* raw where the cloth is being forced */
  const weep = (I, p, r, k = .7) => { const q = p.map(([x, y], i) => [x + (hash(i, r * 9 | 0, 3) - .5) * r * .5, y]); I.bleed(q, r, K, { k: k * .6, on: [G, M] }); I.bleed(q, r * .62, R, { k: k * .9, on: [G, M, K, B] }); I.line(q, [.2, 1.2, .2], K, { keep: 1, rough: 1.6 }); };
  /* where the pit of the neck is, for eyes at o.x, o.y */
  const pit = (who, st, o) => { const p = D.people[who]; return [o.x + (p.neck || 0) * o.s * (o.f || p.flip || 1), o.y + (85 - p.up[st] * (who === 'greg' ? .35 : .5)) * o.s]; };
  /* head, neck, chest and upper arms. o: x, y, s, f, tilt as for the head; h how much of the chest shows; c which way it is turned; arm [[elbow x, elbow y] on the lamp's side, the other]; sh shoulder x, y */
  const SH = { diane: [38, 20], greg: [34, 24], dale: [58, 22] };
  function trunk(L, who, st, ex, o) {
    const [x, y] = pit(who, st, o), k = o.s * 2, late = who === 'dale' && st > 1, H = head(L, who, st, ex, o); if (o.legs) o.legs(L); L.at(0, 0, 1); if (!late) L.over(H); L.at(x, y, k); TORSO[who](L, st, o.h, o); if (st > 1) strain(L, who, st, o); const s = o.sh || SH[who], z = who === 'dale' ? [1, 1.02, 1.08, 1.14][st] : 1;
    if (o.arm) for (const m of [1, -1]) { const e = o.arm[m < 0 ? 0 : 1]; if (e) upper(L, who, st, m, [m * s[0] * z, s[1] + (who === 'greg' ? st * 2.4 : 0)], e, { t: o.t }); } if (late) { L.at(0, 0, 1); L.over(H); L.at(x, y, k); } return { x, y, k };
  }
  /* forearms and hands, given the same o. o.fore [[wrist, hand], ...], the lamp's side first; o.order which goes down first */
  function fores(L, who, st, o) { const [x, y] = pit(who, st, o), r = []; L.at(x, y, o.s * 2); /* they breathe, and what is lying on the table stays where it is */ const dn = (o.b || 0) / o.s / 2; for (const m of o.order || [1, -1]) { const i = m < 0 ? 0 : 1, f = o.fore[i]; if (!f) continue; r[i] = lower(L, who, st, m, f.e || o.arm[i], [f.w[0], f.w[1] - dn], Object.assign(grown(who, st), { th: m }, f.h), f); L.at(x, y, o.s * 2); } return r; }
  /* what each stage does to a hand. It is always still a hand */
  const grown = (who, st) => ({ diane: [{ k: .92, fat: .94 }, { k: .92, fat: .92, long: 1.08 }, { k: .94, fat: .86, long: 1.28, gaunt: 1, fan: 4 }, { k: .95, fat: .82, long: 1.5, gaunt: 1, fan: 4, t: .64 }][st], greg: [{ k: .96 }, { k: .96, t: .7 }, { k: .96, t: .64, bend: [.2, .2, .2, .2] }, { k: .96, t: .58, bend: [.2, .2, .2, .2] }][st], dale: [{ k: 1.1, fat: 1.14 }, { k: 1.1, fat: 1.2 }, { k: 1.12, fat: 1.36, swell: 1, fan: 8, t: .62 }, { k: 1.14, fat: 1.5, swell: 1, fan: 10, t: .58 }][st] })[who];
  /* what each stage does to the clothes over what is under them */
  function strain(L, who, st, o) {
    const h = o.h, w = [1, 1, 1.1, 1.2][st], n = st > 2 ? 1 : .55; if (who === 'dale') { for (const m of [-1, 1]) weep(L, [[m * 48 * w, 10], [m * 53 * w, 22], [m * 49 * w, 38]], 6 * n, .75 * n); if (st > 2) for (const m of [-1, 1]) weep(L, [[m * 26, h * .4], [m * 29, h * .52], [m * 27, h * .64]], 4.4, .6); }
    if (who === 'diane') { weep(L, [[-2, 36], [0, 44], [-2, 54]], 4.4 * n, .7); if (st > 2) weep(L, [[-30, 9], [-32, 20], [-29, 32]], 4.6, .6); }
    if (who === 'greg') weep(L, [[-26, 12], [-31, 24], [-27, 36]], 5 * n, .6 * n + .1);
  }
  /* sitting, from the front: two thighs coming at us and two shins going down. o: x, seat y, knees [out, y], foot y, r */
  function lap(L, who, st, o) {
    const [C, t] = CL[who === 'diane' ? 'skirt' : who === 'dale' ? 'jeans' : 'slacks'](st), r = o.r || 15; for (const m of [1, -1]) {
      const kx = o.x + m * o.k[0], ky = o.k[1], q = m < 0 ? .05 : -.06, sx = kx + m * (o.out || 0);
      const S = limb(L, [[kx, ky + 1, r * .84], [lerp(kx, sx, .5) + m * 1.5, lerp(ky, o.foot, .5), r * .74], [sx, o.foot, r * .76]], C, { t: t + q - .1, k: .42, end: 2, bag: (u, w) => 1.6 * Math.sin(u * 9 + w) * smooth(.4, 1, u), folds: [[[[.2, -.95], [.28, -.1], [.22, .7]], .24, 4], [[[.42, .95], [.5, .2], [.46, -.5]], .24, 4], [[[.68, -.95], [.76, 0], [.7, .7]], .28, 4]], edge: .8 });
      px(L, () => L.fold([S.q(0, -1), S.q(.13, 0), S.q(0, 1)], -.5, 7));
      limb(L, [[o.x + m * o.k[0] * .62, o.y, r * 1.1], [lerp(o.x, kx, .86), lerp(o.y, ky, .5), r * 1.04], [kx, ky, r * .92]], C, { t: t + q + .16, k: .42, folds: [[[[.04, m * -.95], [.2, -m * .3], [.42, m * .1]], .34, 5], [[[.2, m * .95], [.36, m * .4], [.46, -m * .1]], .26, 4], [[[.72, -.9], [.8, 0], [.74, .8]], .14, 4]], edge: .8 });
    }
  }
  /* ------------------------------------------------------------------ furniture, on the outlines it always had: wide cord over old foam, piped at the seams */
  /* the ribs of the cord. They run where the cloth runs: phase(x, y) counts them across, and they thin out where it is worn or turned to the lamp */
  const wales = (I, S, phase, amt, seed) => { const { w } = I, v = I.T.v; for (let y = S.y0; y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { const i = y * w + x; if (!S.m[i]) continue; const u = phase(x, y), p = u - Math.floor(u), n = .45 + .75 * vnoise(x * .035, y * .05, seed), hi = 1 - .55 * smooth(.74, .95, v[i]); v[i] += amt * n * hi * (p < .24 ? -1 : .3 * Math.sin(Math.PI * (p - .24) / .76)); } };
  /* across a cushion, evenly spaced over something round: closer together where it turns away at either side */
  const across = (I, S, n, y0 = 0) => { const L = [], h = S.y1 - S.y0; for (let y = S.y0; y <= S.y1; y++) { let a = -1, b = 0; for (let x = S.x0; x <= S.x1; x++) if (S.m[y * I.w + x]) { if (a < 0) a = x; b = x; } L.push([a, b]); } const lim = Math.round(Math.max(y0, h * .16)); return (x, y) => { const [a, b] = L[clamp(y - S.y0, lim, h - lim)], t = clamp((x - a) / ((b - a) || 1), 0, 1); return n * (.5 + Math.asin((2 * t - 1) * .9) / (2 * Math.asin(.9))); }; };
  /* the cord sewn into a seam: a thin roll, lit along the top, with the dark it sits in */
  const piping = (I, p, st, t = 0) => { const lo = st > 2, C = lo ? [K, G, G, M] : SKIN; I.line(p.map(([x, y]) => [x + .6, y + 1.8]), [1, 1.6, 1], K, { keep: 1, rough: .5 }); const S = limb(I, p.map(([x, y]) => [x, y, 1.5]), C, { t: (lo ? .72 : .74) + t, k: .5, n: 40, grit: .5, edge: 0 }); px(I, () => { const n = Math.max(6, Math.round(Math.hypot(S.x1 - S.x0, S.y1 - S.y0) / 5)); for (let i = 1; i < n; i++) { const [x, y] = S.q(i / n, .2); if (hash(i, n, 4) < .7) I.px(x, y, G); } }); return S; };
  const FOAM = st => st > 2 ? [[K, G, G, M], .56] : [SKIN, .6];
  /* a back cushion. It leans, so the top of it has the light; it has been leaned on, so the middle gives and the corners pull */
  function backrest(I, x0, x1, y0, y1, st, seed) {
    const [C, t] = FOAM(st), w = x1 - x0, h = y1 - y0, X = u => x0 + w * u, Y = v => y0 + h * v, E = [[X(.06), Y(.1)], [X(.14), Y(.03)], [X(.32), Y(.0)], [X(.6), Y(-.02)], [X(.84), Y(.02)], [X(.94), Y(.09)], [X(.98), Y(.3)], [X(1), Y(.62)], [X(.99), Y(1.02), 1], [X(.01), Y(1.02), 1], [X(0), Y(.62)], [X(.02), Y(.3)]];
    const S = slab(I, E, C, { t, k: .46, r: Math.min(20, w * .17), grit: .5, edge: .6, folds: [
      [[[X(.07), Y(.13)], [X(.18), Y(.22)], [X(.26), Y(.38)]], .2, 7], [[[X(.93), Y(.12)], [X(.83), Y(.24)], [X(.79), Y(.4)]], .22, 7], [[[X(.02), Y(.9)], [X(.14), Y(.8)], [X(.2), Y(.64)]], .22, 7], [[[X(.98), Y(.88)], [X(.88), Y(.8)], [X(.8), Y(.66)]], .2, 7], [[[X(.4), Y(.94)], [X(.56), Y(.9)], [X(.74), Y(.95)]], .18, 6]],
      f: S => { px(I, () => { /* where backs have been */ I.sh([[X(.24), Y(.36)], [X(.5), Y(.28)], [X(.76), Y(.38)], [X(.78), Y(.72)], [X(.5), Y(.84)], [X(.24), Y(.72)]], -.1, 16); I.sh([[X(.28), Y(.66)], [X(.5), Y(.62)], [X(.74), Y(.68)], [X(.66), Y(.84)], [X(.4), Y(.86)]], .12, 10); I.sh([[X(.7), Y(-.2)], [X(1.2), Y(-.2)], [X(1.2), Y(1.2)], [X(.62), Y(1.2)], [X(.74), Y(.5)]], -.14, 22); I.sh([[X(-.1), Y(.82)], [X(1.1), Y(.82)], [X(1.1), Y(1.2)], [X(-.1), Y(1.2)]], -.24, 14); }); wales(I, S, across(I, S, w / 6), .24, seed); } });
    piping(I, [[X(.025), Y(.5)], [X(.045), Y(.2)], [X(.09), Y(.1)], [X(.18), Y(.05)], [X(.45), Y(.025)], [X(.7), Y(.03)], [X(.87), Y(.065)], [X(.935), Y(.13)], [X(.965), Y(.3)], [X(.98), Y(.5)]], st); return S;
  }
  /* a seat: the top of it going away from us, a lip, and the front of the box under the lip */
  function seat(I, x0, x1, y0, y1, st, seed) {
    const [C, t] = FOAM(st), w = x1 - x0, h = y1 - y0, X = u => x0 + w * u, Y = v => y0 + h * v, lip = .46;
    const S = slab(I, [[X(.05), Y(.12)], [X(.2), Y(.02)], [X(.5), Y(-.02)], [X(.8), Y(.02)], [X(.95), Y(.12)], [X(1), Y(.4)], [X(.99), Y(.74)], [X(.95), Y(.93)], [X(.5), Y(.98)], [X(.05), Y(.94)], [X(.01), Y(.74)], [X(0), Y(.4)]], C, { t, k: .34, r: 9, grit: .5, edge: .7, f: S => { px(I, () => {
      /* the top has the lamp on it */ I.sh([[X(.02), Y(0)], [X(.98), Y(0)], [X(1), Y(lip)], [X(.5), Y(lip + .07)], [X(0), Y(lip)]], .16, 5); I.sh([[X(.62), Y(-.2)], [X(1.2), Y(-.2)], [X(1.2), Y(1.2)], [X(.74), Y(1.2)]], -.14, 16);
      /* and gives in the middle */ I.sh([[X(.24), Y(.1)], [X(.74), Y(.1)], [X(.8), Y(.36)], [X(.5), Y(.44)], [X(.2), Y(.36)]], -.14, 6);
      I.sh([[X(-.1), Y(lip + .05)], [X(.5), Y(lip + .12)], [X(1.1), Y(lip + .05)], [X(1.1), Y(1.3)], [X(-.1), Y(1.3)]], -.18, 3); I.sh([[X(-.1), Y(.78)], [X(1.1), Y(.78)], [X(1.1), Y(1.3)], [X(-.1), Y(1.3)]], -.14, 6); }); wales(I, S, across(I, S, w / 6, 9), .22, seed); } });
    piping(I, [[X(.01), Y(lip - .06)], [X(.12), Y(lip + .02)], [X(.5), Y(lip + .08)], [X(.88), Y(lip + .02)], [X(.99), Y(lip - .06)]], st, .04); piping(I, [[X(.05), Y(.9)], [X(.5), Y(.95)], [X(.95), Y(.89)]], st, -.16); return S;
  }
  /* the end of an arm: a roll seen from the front, cloth gathered to a button, and the panel under it */
  function armrest(I, x0, x1, y0, y1, st, dark) {
    const [C, t0] = FOAM(st), t = t0 - (dark ? .1 : 0), w = x1 - x0, X = u => x0 + w * u, cx = X(.5), cy = y0 + 16;
    slab(I, [[X(.12), y0 + 22, 1], [X(.88), y0 + 22, 1], [X(.87), y1, 1], [X(.13), y1, 1]], C, { t: t - .03, k: .44, r: 10, grit: .5, edge: .6, f: S => { px(I, () => { I.sh([[x0 - 9, y0 + 20], [x1 + 9, y0 + 20], [x1 + 9, y0 + 47], [x0 - 9, y0 + 45]], -.26, 9); I.sh([[X(.56), y0], [x1 + 20, y0], [x1 + 20, y1 + 20], [X(.6), y1 + 20]], -.16, 9); }); wales(I, S, x => (x - x0) / 6 + .1, .2, 31); } });
    const ring = (a, b) => Array.from({ length: 13 }, (_, i) => { const q = -Math.PI * .5 + i * Math.PI / 6; return [cx + Math.cos(q) * a, cy + Math.sin(q) * b]; });
    slab(I, [[x0 + 1, y0 + 15], [x0 + 6, y0 + 4], [cx - w * .12, y0 - 1], [cx + w * .2, y0 - 1], [x1 - 5, y0 + 4], [x1, y0 + 15], [x1 - 5, y0 + 27], [cx, y0 + 34], [x0 + 5, y0 + 27]], C, { t: t + .06, k: .6, r: 11, grit: .5, edge: .7, f: () => px(I, () => { for (let i = 0; i < 13; i++) { const q = i * Math.PI * 2 / 13 + .2, a = Math.cos(q), b = Math.sin(q); I.fold([[cx + a * 4, cy + b * 3], [cx + a * w * .2, cy + b * 7], [cx + a * w * .37, cy + b * 12]], -.24, 2.6); } I.sh([[cx - 9, cy - 7], [cx + 9, cy - 7], [cx + 9, cy + 7], [cx - 9, cy + 7]], -.14, 7); }) });
    piping(I, ring(w * .42, 13.4), st, dark ? -.06 : 0); slab(I, [[cx - 3, cy - 1], [cx, cy - 3], [cx + 3.4, cy - 1], [cx + 3, cy + 2.4], [cx - 2.6, cy + 2.4]], C, { t: t + .2, k: .6, r: 3, edge: 1 });
  }
  const rail = (I, x0, x1, st) => { const [C, t] = FOAM(st); slab(I, [[x0, 214, 1], [x1, 214, 1], [x1, 254, 1], [x0, 254, 1]], C, { t: t - .22, k: .2, r: 8, grit: .5, edge: .4, f: S => { px(I, () => I.sh([[x0 - 9, 210], [x1 + 9, 210], [x1 + 9, 244], [x0 - 9, 243]], -.3, 8)); wales(I, S, x => (x - x0) / 6, .14, 8); } }); };
  const seats = (I, st) => {
    const [C, t] = FOAM(st), frame = p => slab(I, p, C, { t: t - .3, k: .4, r: 10, grit: .5, edge: .5 });
    /* the armchair he has been given */ frame([[74, 104], [92, 92], [150, 86], [218, 92], [238, 106], [240, 192, 1], [72, 192, 1]]); backrest(I, 78, 232, 78, 192, st, 1); rail(I, 34, 172, st); seat(I, 34, 168, 191, 239, st, 2); armrest(I, 0, 62, 152, 256, st); armrest(I, 162, 236, 152, 256, st, 1);
    /* the couch */ frame([[270, 112], [290, 104], [410, 103], [546, 104], [568, 112], [568, 204, 1], [270, 204, 1]]); backrest(I, 288, 406, 99, 193, st, 3); backrest(I, 407, 534, 98, 193, st, 4); rail(I, 280, 540, st); seat(I, 284, 408, 190, 237, st, 5); seat(I, 408, 535, 189, 236, st, 6); armrest(I, 242, 294, 152, 256, st); armrest(I, 526, 582, 150, 256, st, 1);
    /* where he always is: a hollow the shape of him, and it has not dried */
    if (st === 1) { for (const [p, r] of [[[[322, 130], [318, 158], [324, 184]], 13], [[[372, 130], [378, 158], [370, 184]], 13], [[[326, 118], [346, 111], [368, 118]], 9], [[[314, 200], [346, 204], [384, 200]], 9]]) I.bleed(p, r, G, { k: .8, on: [M, B] }); for (const [p, r] of [[[[326, 187], [346, 190], [370, 187]], 8], [[[322, 200], [346, 203], [374, 200]], 5], [[[320, 140], [317, 160], [322, 180]], 5]]) I.bleed(p, r, K, { k: .6, on: [M, G] }); }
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
  /* ------------------------------------------------------------------ what the people in the rooms are holding */
  /* put back what was there before, from y0 (none of it) to y1 (all of it): a hand going into cloth */
  const swallow = (I, was, S, y0, y1, k = 1) => { for (let y = Math.max(S.y0, y0 | 0); y <= S.y1; y++) for (let x = S.x0; x <= S.x1; x++) { const i = y * I.w + x; if (S.m[i] && was[i] !== 255 && KD.bayer(x, y) < k * smooth(y0, y1, y)) I.d[i] = was[i]; } };
  const glass = (I, x, y, w, h, st, full = .5) => { const S = I.fill([[x - w, y - h, 1], [x + w, y - h, 1], [x + w * .84, y, 1], [x - w * .84, y, 1]], G); I.fill([[x - w, y - h * full], [x + w, y - h * full], [x + w * .84, y], [x - w * .84, y]], st > 1 ? K : M, { in: S, k: .8 }); I.line([[x - w + 2, y - h + 2], [x - w + 2.6, y - 3]], 1, B, { in: S, keep: 1 }); I.line([[x - w, y - h], [x + w, y - h]], 1, B, { keep: 1 }); I.line([[x + w, y - h], [x + w * .84, y], [x - w * .84, y], [x - w, y - h]], 1, K, { keep: 1 }); return S; };
  /* a cloth hung over two hands */
  const towel = (I, p, st) => { const S = slab(I, p, SKIN, { t: [.86, .82, .66, .6][st], k: .4, r: 7, folds: [[[[-7, 74], [-9, 96], [-6, 122]], .3, 4], [[[4, 76], [6, 98], [3, 126]], .34, 4.4], [[[-14, 76], [0, 84], [13, 77]], .24, 4]], edge: .9 }); for (const y of [112, 116]) I.line([[-22, y], [0, y + 3], [22, y - 1]], 1, G, { in: S, keep: 1, rough: .5 }); return S; };

  /* -------------------------------------------------------------------- scenes. br: -1, 0, 1, somewhere in a breath */
  const SC = {
    kitchen(I, st, br, o = {}) {
      const b = br < 0 ? 1 : 0, who = o.who || ['diane'], dale = who.includes('dale');
      for (const [a, c] of [[352, 412], [437, 492], [525, 584]]) chair(I, a, c, 132, 186, 178, st); const lo = st > 1;
      const X = { x: 552, y: 84 + b, b, s: .48, h: 74, arm: [[-74, 58], [76, 60]], fore: [{ w: [-42, 74], h: { a: 56, flat: .56, fan: 11, sx: 0 } }, { w: [62, 76], h: { a: 186, th: 1, flat: .9, bend: [.3, .3, .3, .3], fan: 1, thumb: [2, -3], under: 1 } }] };
      if (dale) layer(I, L => trunk(L, 'dale', st, 'look', X));
      const T = I.fill([[326, 178, 1], [612, 178, 1], [637, 212, 1], [328, 212, 1]], lo ? G : M); I.fill([[326, 178, 1], [560, 178, 1], [590, 212, 1], [328, 212, 1]], lo ? M : B, { in: T, soft: 8 }); for (let k = 0; k < 18; k++) { const y = 181 + hash(k, 1, 4) * 28, x = 330 + hash(k, 2, 4) * 250; I.line([[x, y], [x + 20 + hash(k, 3, 4) * 40, y]], 1, hash(k, 4, 4) < .7 ? M : G, { in: T, keep: 1 }); } I.edge(T, 1.4, K, { keep: 1 }); cloth(I, [[330, 212, 1], [637, 212, 1], [632, 223, 1], [334, 223, 1]], G); for (const [x, y] of [[338, 262], [616, 262]]) cloth(I, [[x, 222, 1], [x + 12, 222, 1], [x + 10, y, 1], [x + 2, y, 1]], M);
      cup(I, 470, 190, 5, 14, 0); if (dale) { glass(I, 594, 205, 7.5, 25, st); layer(I, L => fores(L, 'dale', st, X)); } else cup(I, 575, 196, 7, 20, 0); chair(I, 368, 452, 172, 262, 220, 0);
      if (who.includes('diane')) layer(I, L => {
        const o = { x: 288, y: 66, s: .5, h: 90, hang: 3, arm: [[-53, 62], [53, 62]], fore: [{ w: [-19, 76], h: { a: 48, bend: [.4, .4, .4, .4], fan: 2 } }, { w: [19, 74], h: { a: 126, bend: [.4, .4, .4, .4], fan: 2 } }] };
        gown(L, 288, 108, st, 84, 176); const q = trunk(L, 'diane', st, st ? 'tight' : 'soft', o); L.at(q.x, q.y, q.k); towel(L, [[-17, 78], [-6, 72], [8, 74], [17, 77], [21, 104], [18, 132], [6, 129], [-6, 134], [-19, 128], [-21, 102]], st); fores(L, 'diane', st, o); });
    },
    dinner(I, st, br, o = {}) {
      const tip = o.broke, b = br < 0 ? 1 : 0, Y = 200, gs = tip ? 2 : st, up = tip ? -4 : 0, GY = 88 + [0, 3, 9, 26][gs] + up;
      /* everybody's elbows are at the far edge of it and their hands lie flat on it: seen from this low, half as deep as they are long */
      const lie = (a, o) => Object.assign({ a, flat: .56, fan: 11, sx: 0, sh: .75 }, o), on = (who, st, o, el, wr) => { const [x, y] = pit(who, st, o), k = o.s * 2, f = ([X, dy, ...z]) => [(X - x) / k, (Y + dy - y) / k, ...z]; o.arm = el.map(f); o.fore = wr.map(w => w && { w: f(w), h: w[2], t: w[3] }); return o; };
      const g = { x: 276, y: GY + b, s: .5, f: -1, tilt: tip ? 0 : undefined, h: tip ? 124 : 76 }, d = { x: 408, y: 86 + up - st, s: .5, tilt: 0, h: tip ? 104 : 78 }, x = { x: 556, y: [86, 88, 90, 93][st] + up + b, s: [.5, .52, .54, .56][st], tilt: tip ? 0 : undefined, h: 78 };
      if (tip) { on('greg', gs, g, [[223, 4], [330, 2]], [[229, 36], [323, 32]]); on('diane', st, d, [[356, -4], [460, -6]], [[362, 22], [454, 16]]); on('dale', st, x, [[462, -14], [644, -12]], [null, null]); }
      else {
        on('greg', st, g, [[218, -5], [334, -6]], [, [[245, 9, lie(64)], [306, 9, lie(118)]], [[238, 9, lie(76)], [313, 9, lie(104)]], [[242, 11, lie(70)], [309, 11, lie(108)]]][st]);
        on('diane', st, d, [[354, -5], [462, -5]], [, [[384, 16, { a: 18, flat: .8, fan: 3 }], [430, 14, { a: 158, flat: .8, fan: 3 }]], [[373, 9, lie(58, { k: 1.02 })], [442, 9, lie(122, { k: 1.02 })]], [null, [443, 9, lie(116, { k: 1.04 })]]][st]);
        on('dale', st, x, [[476 - st * 3, -6], [634 + st * 2, -5]], [, [[513, 10, lie(56)], [625, 14, { a: 184, th: 1, flat: .9, bend: [.3, .3, .3, .3], fan: 1, thumb: [2, -3], under: 1 }]], [[506, 10, lie(62)], [606, 10, lie(116)]], [[499, 11, lie(62)], [612, 11, lie(114)]]][st]);
      }
      slats(I, 276, 118 + up, gs); layer(I, L => { trunk(L, 'greg', gs, tip ? 'look' : 'down', g); if (tip) fores(L, 'greg', gs, g); if (gs > 1 && !tip) upholster(L, 200 - [0, 0, 30, 34][gs], gs); });
      /* she sits up straight. She does not breathe where anyone can see */ layer(I, L => { trunk(L, 'diane', st, st > 1 ? (st > 2 && !tip ? 'soft' : 'cold') : 'tight', d); if (tip) fores(L, 'diane', st, d); });
      layer(I, L => trunk(L, 'dale', st, tip ? 'flat' : 'smirk', x));
      if (tip) { const T = board(I, [[150, 252, 1], [640, 176, 1], [660, 200, 1], [660, 290, 1], [170, 290, 1]], 2, 0, 1); for (let k = 0; k < 26; k++) { const x = 150 + hash(k, 1, 9) * 420, y = lerp(252, 176, (x - 150) / 490) + 14 + hash(k, 2, 9) * 70; I.line([[x, y], [x + 60, y - 9.3]], 1, K, { in: T, keep: 1 }); } I.line([[152, 255], [640, 180]], 2.6, M, { keep: 1 }); I.line([[180, 249], [420, 212]], 1, B, { keep: 1 }); line(I, [[150, 259], [640, 185]], 1.7); return; }
      spread(I, Y, st); const was = () => I.d.slice();
      /* him. The hands come off the plate, then they are just what is at the end of the sleeves */
      plate(I, 276, Y + 6, 19, st); { const w = was(); let r; layer(I, L => { r = fores(L, 'greg', st, g); }); if (st > 1) for (const q of r) swallow(I, w, q.H, q.H.y1 - (st > 2 ? 19 : 12), q.H.y1 + (st > 2 ? 0 : 6)); } cup(I, 226, Y + 26, 8, 28, st);
      /* her. Hands where hands go */
      plate(I, 408, Y + 6, st < 2 ? 21 : 19, st); layer(I, L => fores(L, 'diane', st, d)); cup(I, st > 2 ? 470 : 350, Y + 8, 8, 29, st);
      /* him. More of him every time, and it has to go somewhere */
      const px0 = 556, bulge = [0, 0, .5, 1][st]; if (bulge) { const S = slab(I, [[px0 - 44 - 10 * bulge, Y - 16], [px0, Y - 26], [px0 + 44 + 10 * bulge, Y - 16], [px0 + 52 + 8 * bulge, Y - 2], [px0 + 40, Y + 4 + 8 * bulge], [px0, Y + 6 + 11 * bulge], [px0 - 42, Y + 4 + 8 * bulge], [px0 - 54 - 8 * bulge, Y - 2]], CL.crew(st)[0], { t: .5, k: .6, r: 17, folds: [[[[px0 - 50, Y - 6], [px0 - 24, Y + 2], [px0 + 4, Y]], .3, 6], [[[px0 + 50, Y - 8], [px0 + 28, Y], [px0 + 12, Y - 4]], .3, 5]], edge: 1, on: (x, y) => y > Y - 6 }); cast(I, S, 0, 3, .8); if (st > 2) weep(I, [[px0 - 30, Y + 8], [px0, Y + 11], [px0 + 30, Y + 7]], 4, .6); }
      plate(I, px0 + 2, Y + [0, 9, 17, 24][st], [0, 21, 22, 23][st], st); if (st < 2) glass(I, px0 + 40, Y + 31, 8, 28, st); layer(I, L => fores(L, 'dale', st, x)); if (st > 1) glass(I, 630, Y + 20, 8, 28, st);
      /* mine, and hers on it */
      if (st < 3) plate(I, 344, Y + 26, 24, st); cup(I, 292, Y + 32, 8, 24, st); if (st > 2) mine(I, Y, d);
    },
    living(I, st, br, o = {}) {
      seats(I, st); const b = br < 0 ? 1 : 0, who = o.empty ? [] : o.who || ['greg', 'dale'];
      if (who.includes('dale')) {
        /* both arms of the chair: a forearm along the top of each, coming at us, and the fingers over the end */
        const x = { x: 142, y: 62 + b, s: .54, f: 1, h: 88, lap: 1, legs: L => lap(L, 'dale', st, { x: 142, y: 200, k: [st > 2 ? 42 : 34, 219], foot: 264, r: st > 2 ? 21 : 17.5, out: 3 }) }, hung = o => Object.assign({ a: 90, drape: 1, fan: 5, sx: 0 }, o); if (st > 2) Object.assign(x, { y: 66 + b, s: .6, h: 80 });
        { const [px0, py0] = pit('dale', st, x), k = x.s * 2, f = (X, Y) => [(X - px0) / k, (Y - py0) / k]; x.arm = [f(43, 143), f(211, 143)]; x.fore = [{ w: f(33, 153), h: hung({ a: 93 }), short: 1 }, { w: f(200, 153), h: hung({ a: 88 }), short: 1 }]; }
        layer(I, L => { trunk(L, 'dale', st, st > 2 ? 'smirk' : 'look', x); L.at(0, 0, 1); if (st > 2) paunch(L, 142, 176, st); fores(L, 'dale', st, x); });
      }
      if (who.includes('greg')) {
        if (st > 2) sunk(I, b); else { const zz = o.asleep, g = { x: 346, y: 64 + b + (zz ? 6 : 0), b, s: .52, f: 1, shut: zz, tilt: zz ? 13 : undefined, h: 90, c: zz ? 2 : 0, legs: L => lap(L, 'greg', st, { x: 346, y: 200, k: [24, 218], foot: 264, r: 14, out: 2 }), arm: [[-55, 66], [54, 66]], lap: 1, fore: zz ? [{ w: [-62, 90], h: { a: 118, flat: .6, fan: 9, bend: [.3, .3, .4, .5] } }, { w: [18, 72], h: { a: 176, flat: .9, fan: 7 } }] : [{ w: [-29, 85], h: { a: 72, flat: .62, fan: 9 } }, { w: [28, 86], h: { a: 110, flat: .62, fan: 9 } }] };
          layer(I, L => { trunk(L, 'greg', st, zz ? 'down' : 'away', g); fores(L, 'greg', st, g); }); }
      }
      coffee(I, st);
    },
    mine(I, st, br, o = {}) { if (!(o.who || []).includes('diane')) return; const b = br < 0 ? 1 : 0;
      /* what she has done already */ for (const [y, w, c, t] of [[187, 22, 'jumper', 0], [180, 20, 'blouse', -.1], [173, 21, 'wool', 0], [166, 18, 'jumper', .1]]) { const [C, tt] = CL[c](st), z = 372; slab(I, [[z - w, y - 5], [z - w * .3, y - 7], [z + w * .8, y - 6.4], [z + w, y - 3], [z + w * .9, y + 1], [z, y + 2], [z - w, y + 1]], C, { t: tt + t, k: .5, r: 5, edge: 1 }); }
      layer(I, L => { const o = { x: 292, y: 92 + b, b, s: .5, tilt: 5, h: 64, lap: 1, legs: L => { shins(L, 293, 232, 264, 14, st); knees(L, 293, 193, st); }, arm: [[-52, 58], [53, 58]], fore: [{ w: [-25, 66], h: { a: 40, bend: [.3, .3, .3, .4], fan: 2 } }, { w: [27, 68], h: { a: 138, bend: [.3, .3, .3, .4], fan: 2 } }] };
        trunk(L, 'diane', st, 'soft', o); L.at(0, 0, 1);
        /* one of my shirts, the front of it turned in, a sleeve still to do */ const [C, t] = CL.blouse(st), z = o.x, S = slab(L, [[z - 31, 200, 1], [z - 12, 196], [z + 14, 195], [z + 32, 199, 1], [z + 37, 223, 1], [z + 18, 226], [z + 2, 224], [z - 16, 227], [z - 35, 223, 1]], C, { t: t - .06, k: .5, r: 6, edge: 1, folds: [[[[z - 28, 218], [z, 214], [z + 28, 217]], .3, 4]] }); limb(L, [[z + 4, 219, 6], [z + 7, 230, 5.6], [z + 3, 243, 5]], C, { t: t - .16, k: .5, end: 2, edge: 1, folds: [[[[.3, -.9], [.4, 0], [.34, .8]], .3, 3]] }); slab(L, [[z - 16, 197], [z + 4, 195], [z + 20, 200], [z + 16, 213], [z - 2, 216], [z - 18, 211]], C, { t: t + .02, k: .4, r: 5, edge: 1, folds: [[[[z - 12, 203], [z + 2, 207], [z + 14, 204]], .3, 3.4]] }); cast(L, S, 0, 3, .6); fores(L, 'diane', st, o); }); },
    theirs(I, st, br, o = {}) { if (!(o.who || []).includes('diane')) return; vanity(I, st, br < 0 ? 1 : 0, o); },
    spare(I, st, br, o = {}) { if (!(o.who || []).includes('dale')) return; const b = br < 0 ? 1 : 0;
      I.bleed([[250, 197], [330, 201], [410, 197]], 7, K, { k: .8 }); layer(I, L => { const x = { x: 328, y: 80 + b, b, s: .52, tilt: 1, h: 74, lap: 1, legs: L => { lap(L, 'dale', st, { x: 330, y: 198, k: [44, 216], foot: 258, r: 17.5, out: 4 }); for (const m of [-1, 1]) shoe(L, 330 + m * 48, 266, m, 'dale', st); }, arm: [[-70, 62], [70, 63]], fore: [{ w: [-22, 86], h: { a: 42, fan: 3, bend: [.2, .2, .2, .3] } }, { w: [22, 84], h: { a: 140, fan: 3, bend: [.2, .2, .2, .3] } }] };
        trunk(L, 'dale', st, 'look', x); fores(L, 'dale', st, x); }); }
  };
  /* her skirt, standing: a waistband under the cardigan and folds that hang from it */
  function gown(L, x, y, st, a, h, w = 46) { const [C, t] = CL.skirt(st); L.at(x, y, 1); const S = slab(L, [[-w + 6, a - 8], [w - 6, a - 8], [w + 2, a + 30], [w + 6, h, 1], [-w - 6, h, 1], [-w - 2, a + 30]], C, { t, k: .46, r: 18, folds: [-32, -17, -2, 14, 30].map((u, i) => [[[u * .86, a], [u, a + 34], [u * 1.16, h]], .26 + (i % 2) * .08, 6]), edge: .7 }); L.at(0, 0, 1); return S; }
  /* the same when she sits: over two knees, and the hem */
  function knees(L, x, y, st) { const [C, t] = CL.skirt(st); return slab(L, [[x - 38, y - 6], [x, y - 10], [x + 38, y - 6], [x + 43, y + 8], [x + 42, y + 26], [x + 38, y + 51, 1], [x + 14, y + 53], [x, y + 50], [x - 14, y + 53], [x - 37, y + 50, 1], [x - 42, y + 26], [x - 43, y + 8]], C, { t: t + .04, k: .5, r: 13, folds: [[[[x - 2, y + 8], [x, y + 26], [x - 1, y + 52]], .4, 7], [[[x - 34, y + 14], [x - 20, y + 25], [x - 6, y + 20]], .28, 5], [[[x + 36, y + 16], [x + 20, y + 26], [x + 6, y + 20]], .3, 5], [[[x - 24, y + 28], [x - 27, y + 38], [x - 25, y + 51]], .26, 5], [[[x + 25, y + 28], [x + 28, y + 38], [x + 25, y + 51]], .28, 5], [[[x - 12, y + 32], [x - 13, y + 42], [x - 11, y + 52]], .16, 4]], edge: .9 }); }
  function shins(L, x, y0, y1, g, st) { for (const m of [1, -1]) { limb(L, [[x + m * g, y0, 9], [x + m * g, lerp(y0, y1, .45), 8], [x + m * g, y1 - 6, 5.6]], [K, G, M, M], { t: .56 + (m < 0 ? .06 : -.08), k: .6, edge: .9 }); shoe(L, x + m * g, y1, m, 'diane', st); } }
  /* a shoe from the front. y: the floor */
  function shoe(L, x, y, m, who, st) { const w = who === 'dale' ? 13 : who === 'greg' ? 10 : 7.4, h = who === 'diane' ? 9 : 13; const S = slab(L, [[x - w * .7, y - h], [x + w * .7, y - h], [x + w, y - h * .4], [x + w * .95 + m, y, 1], [x - w * .95 + m, y, 1], [x - w, y - h * .4]], [K, G, M], { t: .5, k: .6, r: 6, edge: 1 }); if (who !== 'diane') { L.line([[x - w * .9, y - 2.4], [x + w * .9, y - 2.4]], 1, K, { in: S, keep: 1 }); for (const q of [0, 3]) L.line([[x - w * .3, y - h + 2 + q], [x + w * .3, y - h + 2 + q]], 1, who === 'dale' ? B : K, { in: S, keep: 1 }); } else L.line([[x - w * .5, y - h + 3], [x, y - h + 5], [x + w * .5, y - h + 3]], 1, K, { in: S, keep: 1 }); return S; }
  /* DALE: what the jacket has stopped trying to close over. It comes down over his lap */
  function paunch(L, x, y, st) { const S = slab(L, [[x - 44, y - 34], [x, y - 40], [x + 46, y - 34], [x + 60, y - 6], [x + 62, y + 20], [x + 40, y + 38], [x, y + 43], [x - 42, y + 38], [x - 62, y + 20], [x - 60, y - 6]], CL.crew(st)[0], { t: .5, k: .62, r: 24, folds: [[[[x - 56, y - 2], [x - 26, y + 10], [x + 2, y + 8]], .3, 8], [[[x + 56, y + 2], [x + 30, y + 14], [x + 12, y + 10]], .3, 7], [[[x - 30, y - 22], [x - 4, y - 14], [x + 22, y - 20]], .24, 7]], edge: .8, on: (a, b) => b > y }); cast(L, S, 0, 4, .8); weep(L, [[x - 34, y + 35], [x, y + 41], [x + 34, y + 35]], 5, .6); weep(L, [[x - 58, y - 8], [x - 61, y + 8], [x - 54, y + 26]], 4, .5); return S; }
  /* GREG and the couch, late on: no lap, no legs, two rises in a cushion and his hands, going in */
  function sunk(I, b) {
    const g = { x: 348, y: 100 + b, b, s: .52, f: 1, h: 76, arm: [[-54, 40], [53, 40]], fore: [{ w: [-29, 50], h: { a: 70, flat: .62, fan: 10 } }, { w: [29, 50], h: { a: 111, flat: .62, fan: 10 } }] }; layer(I, L => { trunk(L, 'greg', 3, 'down', g); upholster(L, 150, 3, x => (x - 288 + 600) % 6 < 1 ? 0 : 1); });
    const S = slab(I, [[288, 202], [304, 192], [324, 184], [345, 192], [368, 184], [390, 191], [405, 202], [408, 214], [402, 233], [346, 238], [290, 233], [284, 214]], [K, G, G, M], { t: .56, k: .5, r: 12, folds: [[[[345, 188], [347, 200], [346, 212]], .3, 7], [[[292, 208], [320, 214], [346, 210], [372, 214], [402, 206]], .3, 6]], edge: 1, on: (x, y) => y > 208, f: S => wales(I, S, across(I, S, 20, 9), .22, 5) }); piping(I, [[288, 216], [318, 223], [346, 220], [374, 223], [405, 215]], 3, -.06);
    const w = I.d.slice(); let r; layer(I, L => { r = fores(L, 'greg', 3, g); }); for (const q of r) swallow(I, w, q.H, q.H.y1 - 19, q.H.y1 + 1);
  }
  /* my hand on the table, flat, and hers over it. Nothing wrong with mine. It just does not come up */
  function mine(I, Y, d) {
    /* mine comes up from our own edge of it, the back of it to us, going away: short because it lies flat. The sleeve is down as far as the knuckles */
    layer(I, L => { lower(L, 'me', 3, -1, [352, 300], [337, Y + 33], { a: -96, th: 1, k: 1.5, flat: .54, t: .84, fan: 9, nail: 1, sx: 0, sh: .8 }, { r: [0, 0, 19, 13.5], over: 7 }); });
    layer(I, L => { const [x, y] = pit('diane', 3, d); lower(L, 'diane', 3, -1, [x - 50, y + 64], [371, Y + 14], Object.assign(grown('diane', 3), { a: 164, th: -1, flat: .7, k: 1.06, long: 1.36, t: .6, fan: 7, sx: 0, sh: .9 }), {}); });
    /* no edge between the two any more: her skin has run down on to mine */ I.bleed([[352, Y + 26], [342, Y + 28], [328, Y + 27]], 3.4, M, { k: .8, on: [K, G] }); for (const [x, y, l] of [[349, Y + 25, 5], [340, Y + 26, 6], [331, Y + 26, 4]]) I.line([[x, y], [x - .6, y + l * .6], [x, y + l]], [1.6, 1, .4], M, { keep: 1 }); weep(I, [[352, Y + 24], [341, Y + 26], [328, Y + 25]], 2, .5);
  }
  /* DIANE at her mirror, side on, somebody on the other end */
  function vanity(I, st, b, o) {
    const P = [539, 149], SK = [K, G, M, B]; layer(I, L => {
      const o = { x: 484, y: 76 + b, b, s: .5, f: -1, tilt: -5, h: 70, c: 7, lap: 1, legs: L => { shins(L, 494, 226, 252, 11, st); knees(L, 490, 188, st); }, arm: [[-47, 58], [47, 60]], fore: [{ w: [-32, 11], h: { a: -74, flat: 1, bend: [.35, .3, .3, .3], fan: 2, thumb: [1, 3], sh: 0 } }, { w: [20, 71], h: { a: 150, flat: .85, bend: [.2, .2, .2, .3] } }] };
      const p = trunk(L, 'diane', st, 'away', o); L.at(0, 0, 1); const [x, y] = [p.x, p.y];
      /* the receiver, held in against her hair, and its cord */
      const H = limb(L, [[x - 27, y - 42, 5], [x - 29, y - 26, 3], [x - 25, y - 8, 3], [x - 17, y + 3, 4.6]], SK, { t: .8, k: .6, edge: 1 }); cast(L, H, 1, 1, .6); fores(L, 'diane', st, o); });
    /* it goes across her to the table, with the curl pulled half out of it */
    const c = KD.curve([[468, 124 + b], [474, 148], [494, 168], [516, 166], [532, 154], P]), n = c.length - 1; for (const [d, col] of [[1, K], [0, M]]) { const q = []; for (let i = 0; i <= n; i++) { const a = i * 1.35, k = 1.9; q.push([c[i][0] + Math.cos(a) * k + d, c[i][1] + Math.sin(a) * k + d]); } I.line(q, 1, col, { keep: 1, rough: 0 }); }
  }
  /* -> 640x270 of palette indices, clear where nothing is */
  D.scene = (name, st = 0, br = 0, o) => { const I = new KD.Ink(640, 270); I.rough = .7; SC[name](I, st, br, o || {}); return I.d; };

  /* ------------------------------------------------------------------ on their feet, seen up close in the hallway */
  /* trousers: a seat, two legs that hang from it, creases where they break at the knee and over the shoe. o: hip half width, top, knee y, foot y, l and r: how far out each foot is */
  function slacksOn(L, who, st, o) {
    const [C, t] = CL[who === 'dale' ? 'jeans' : 'slacks'](st), big = who === 'dale', r = o.r, w = o.hip;
    for (const m of [1, -1]) shoeOn(L, (m < 0 ? o.l : o.x2) + m * 1, o.foot, m, big);
    slab(L, [[-w, o.top], [w, o.top], [w + 3, o.top + 30], [w - 2, o.top + 50], [0, o.top + 40], [-w + 2, o.top + 50], [-w - 3, o.top + 30]], C, { t: t + .02, k: .4, r: 14, edge: .7 });
    for (const m of [1, -1]) { const fx = m < 0 ? o.l : o.x2, hx = m * w * .5, q = m < 0 ? .06 : -.08, bent = (m < 0 ? o.bl : o.br) || 0;
      const S = limb(L, [[hx, o.top + 20, r], [lerp(hx, fx, .3) + m * 2, o.top + 46, r * 1.02], [lerp(hx, fx, .6) + m * bent, o.knee, r * .82], [lerp(hx, fx, .86) + m * bent * .4, lerp(o.knee, o.foot, .5), r * .74], [fx, o.foot - 14, r * .74]], C, { t: t + q, k: .46, end: 2, n: 40, bag: (u, z) => 1.8 * Math.sin(u * 17 + z) * smooth(.3, .5, u) + 1.6 * smooth(.93, 1, u), edge: .8, folds: [
        [[[.1, -m * .95], [.2, -m * .1], [.26, m * .6]], .3, 7], [[[.18, -m * .95], [.27, -m * .2], [.33, m * .3]], .26, 6], [[[.46, -.9], [.52, -.1], [.49, .7]], .28, 6], [[[.56, .95], [.6, .2], [.57, -.6]], .3, 6], [[[.62, -.5], [.76, -.2], [.84, -.4]], .16, 6], [[[.84, .9], [.88, 0], [.85, -.8]], .28, 5], [[[.93, -.95], [.95, 0], [.92, .9]], .36, 4.6]] });
      if (!big) px(L, () => L.line([S.q(.2, .06), S.q(.5, .1), S.q(.94, .04)], 1, G, { in: S, keep: 1, rough: .8, over: [M, B] })); else px(L, () => L.line([S.q(.12, m * .74), S.q(.5, m * .8), S.q(.96, m * .78)], 1, K, { in: S, keep: 1, rough: .9 }));
    }
    L.line([[1, o.top + 10], [2, o.top + 26], [0, o.top + 42]], [.6, 1.4, 1.8], K, { keep: 1 });
  }
  /* the toes of a shoe, coming at us and a little out */
  function shoeOn(L, x, y, m, big) {
    const w = big ? 20 : 15, h = big ? 23 : 20, S = slab(L, [[x - w * .62, y - h], [x + w * .62, y - h], [x + w * .82 + m * 2, y - h * .55], [x + w + m * 3, y - 5], [x + w * .9 + m * 3, y, 1], [x - w * .9 + m * 3, y, 1], [x - w + m * 3, y - 5], [x - w * .82 + m * 2, y - h * .55]], [K, G, M], { t: .56, k: .7, r: 9, edge: 1, folds: [[[[x - w * .8 + m * 2, y - h * .36], [x + m * 2, y - h * .5], [x + w * .8 + m * 2, y - h * .36]], .24, 4]] });
    L.line([[x - w * .96 + m * 3, y - 3], [x + w * .96 + m * 3, y - 3]], 1, K, { in: S, keep: 1 }); for (const q of [0, 3.6, 7.2]) L.line([[x - w * .34 + m, y - h + 3 + q], [x + w * .34 + m, y - h + 3.4 + q]], 1, big ? M : K, { in: S, keep: 1 }); return S;
  }
  /* the hem of a coat or a cardigan: the band along the bottom of it, and a shadow under */
  const hem = (L, who, st, h, p) => { const [C, t] = CL[ARM[who].c](st); for (const [a, b] of p) { const S = limb(L, [[a, h - 3.4, 3.4], [lerp(a, b, .5), h - 2 + (who === 'diane' ? .8 : 0), 3.6], [b, h - 1.4, 3.6]], C, { t: t - (a < 0 ? .04 : .14), k: .3, end: 3, n: 30, edge: .9 }), n = Math.round(Math.abs(b - a) / 2.2); if (who === 'diane') px(L, () => { for (let i = 1; i < n; i++) L.line([S.q(i / n, -.8), S.q(i / n, .8)], 1, K, { in: S, keep: 1, rough: 0, over: i % 2 ? [M, G] : [M] }); }); cast(L, S, 0, 3, .8); } };
  /* DIANE's legs under the hem of the skirt, and flat shoes */
  function calves(L, st, y0, y1, g) { for (const m of [1, -1]) { limb(L, [[m * g, y0, 11.6], [m * (g + 1), lerp(y0, y1, .32), 12], [m * (g - .6), lerp(y0, y1, .78), 7], [m * (g - 1), y1 - 12, 6.6]], [K, G, M, B], { t: .54 + (m < 0 ? .06 : -.1), k: .6, end: 1, edge: .8 }); const x = m * g + m * 1.6, S = slab(L, [[x - 8, y1 - 12], [x - 4, y1 - 8], [x + 4, y1 - 8], [x + 8, y1 - 12], [x + 10.4, y1 - 4], [x + 9, y1, 1], [x - 9, y1, 1], [x - 10.4, y1 - 4]], [K, G, M], { t: .5, k: .6, r: 6, edge: 1 }); L.line([[x - 9, y1 - 2], [x + 9, y1 - 2]], 1, K, { in: S, keep: 1 }); } }
  const ST = {
    /* he has stopped on the way past, and the way past is where he has stopped */
    dale(L, st, w, h) {
      const s = .47, k = s * 2, F = h, o = { x: st ? 98 : 99, y: 41, s, f: 1, tilt: st ? 3 : -2, h: 122, hip: 62, arm: st ? [[-78, 76], [78, 78]] : [[-88, 72], [84, 76]], fore: st ? [{ w: [30, 62], h: { a: -10, bend: [.15, .1, .1, .2], fan: 4, thumb: [1, 4] } }, { w: [-26, 72] }] : [{ w: [-62, 116] }, { w: [66, 104], h: { a: 176, th: 1, bend: [.35, .35, .35, .4], fan: 1, thumb: [2, -3], under: 1, sh: 0 } }] };
      const [x, y] = pit('dale', st, o), foot = (F - y) / k; o.legs = L => { L.at(x, y, k); slacksOn(L, 'dale', st, { hip: 47, top: 112, knee: 226, foot, r: 25, l: st ? -36 : -28, x2: st ? 36 : 42, bl: st ? 0 : 2, br: st ? 2 : 8 }); L.at(0, 0, 1); };
      trunk(L, 'dale', st, st ? 'smirk' : 'look', o); L.at(x, y, k);
      hem(L, 'dale', st, 122, [[-61, -26], [61, 30]]);
      if (!st) { L.at(0, 0, 1); const g = [x + 40 * k, y + 116 * k]; glass(L, g[0], g[1], 8, 30, st); }
      fores(L, 'dale', st, o); L.at(x, y, k);
      /* the other one in his pocket, up to the thumb */ if (st) return; limb(L, [[-60, 119, 4.4], [-54, 126, 4], [-50, 134, 3.2]], SKIN, { t: .7, k: .6, edge: 1 }); L.line([[-72, 122], [-58, 126], [-44, 121]], [.8, 1.6, .8], K, { keep: 1 });
    },
    greg(L, st, w, h) {
      const s = .455, k = s * 2, F = h, o = { x: 100, y: 62 + st * 4, s, tilt: st ? -3 : 0, h: 114, hip: 43, arm: [[-51, 68], [51, 68]], fore: st ? [{ w: [-51, 116], h: { a: 90, fat: .86, bend: [.35, .3, .3, .4], fan: 2, sh: 0 } }, { w: [51, 116], h: { a: 91, fat: .86, bend: [.35, .3, .3, .4], fan: 2, sh: 0 } }] : [{ w: [-51, 114], h: { a: 88, fat: .86, bend: [.35, .3, .3, .4], fan: 2, sh: 0 } }, { w: [18, 72], h: { a: 176, th: 1, bend: [.35, .35, .35, .4], fan: 1, thumb: [2, -3], under: 1, sh: 0 } }] };
      const [x, y] = pit('greg', st, o), foot = (F - y) / k; o.legs = L => { L.at(x, y, k); slacksOn(L, 'greg', st, { hip: 39, top: 108, knee: 212, foot, r: 20, l: -20, x2: 22, bl: 1, br: 2 }); L.at(0, 0, 1); };
      trunk(L, 'greg', st, st ? 'down' : 'look', o); L.at(x, y, k);
      /* belt */ const S = limb(L, [[-42, 111, 4], [0, 114, 4], [42, 111, 4]], [K, G, M], { t: .4, k: .5, end: 3, n: 20, edge: 1 }); slab(L, [[-5, 109.5, 1], [6, 109.5, 1], [6, 118.5, 1], [-5, 118.5, 1]], SKIN, { t: .8, k: .5, r: 3, edge: 1 }); cast(L, S, 0, 2, .7);
      if (!st) { L.at(0, 0, 1); mug(L, x - 8 * k, y + 84 * k, st); } fores(L, 'greg', st, o);
    },
    diane(L, st, w, h) {
      const s = .45, k = s * 2, F = h, o = { x: 100, y: 82, s, h: 100, hip: 45, arm: st ? [[-52, 64], [52, 64]] : [[-53, 64], [53, 64]], fore: st ? [{ w: [16, 52], h: { a: -14, bend: [.15, .1, .1, .2], fan: 4, thumb: [1, 4] } }, { w: [-14, 58] }] : [{ w: [-19, 78], h: { a: 48, bend: [.4, .4, .4, .4], fan: 2 } }, { w: [19, 76], h: { a: 126, bend: [.4, .4, .4, .4], fan: 2 } }] };
      const [x, y] = pit('diane', st, o), foot = (F - y) / k; o.legs = L => { L.at(x, y, k); calves(L, st, 214, foot, 17); L.at(0, 0, 1); gownOn(L, x, y, k, st, 92, 232); };
      trunk(L, 'diane', st, st ? 'tight' : 'soft', o); hem(L, 'diane', st, 100, [[45, 0], [-45, 0]]); L.at(x, y, k);
      if (!st) towel(L, [[-17, 80], [-6, 74], [8, 76], [17, 79], [21, 104], [18, 136], [6, 133], [-6, 138], [-19, 132], [-21, 102]], st); fores(L, 'diane', st, o);
    }
  };
  /* the skirt on its own, to below the knee */
  function gownOn(L, x, y, k, st, a, h) { const [C, t] = CL.skirt(st), w = 41, m = lerp(a, h, .5); L.at(x, y, k); const S = slab(L, [[-w, a], [w, a], [w + 7, a + 34], [w + 11, m + 14], [w + 14, h - 3, 1], [w * .5, h + 2], [0, h - 1], [-w * .5, h + 2], [-w - 14, h - 3, 1], [-w - 11, m + 14], [-w - 7, a + 34]], C, { t, k: .46, r: 18, folds: [-34, -19, -4, 13, 29].map((u, i) => [[[u * .8, a + 4], [u, m], [u * 1.3, h + 2]], .26 + (i % 2) * .1, 7]), edge: .8 }); L.line([[-w - 13, h - 7], [0, h - 4], [w + 13, h - 7]], 1, G, { in: S, keep: 1, rough: 1, over: [M, B] }); L.at(0, 0, 1); return S; }
  const mug = (L, x, y, st) => { const S = slab(L, [[x - 9, y - 20, 1], [x + 9, y - 20, 1], [x + 8.4, y, 1], [x - 8.4, y, 1]], SKIN, { t: .78 - st * .1, k: .6, r: 7, edge: 1 }); L.fill([[x - 8, y - 20], [x, y - 22], [x + 8, y - 20], [x, y - 18.4]], K); return S; };
  /* -> w x h of palette indices, clear all round, feet on the bottom row. They cast nothing: the hallway does that */
  D.stand = (who, st = 0, w = 200, h = 400) => { const I = new KD.Ink(w, h); I.rough = .6; layer(I, L => ST[who](L, st, w, h)); return I.d; };
})();
