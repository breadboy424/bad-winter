/* Your arms in the frame, from where your own eyes are, and the hands that come at you. Built out of bones, flesh and iron as held.js does it, in centimetres, and cut to the same small grid.
   Every piece is lit with all the others there and then drawn alone, so that they can move: bar, plate, arm (two ways), strap, bolt.
   node bake/rig_arm.js out.png name [ss] [options] : one picture, all its pieces together */
const M = require('./people/held.js'), { Grid, lighter, sub, add, dot, unit, cross } = M, { noise, clamp, lerp, smooth } = require('./noise.js'), { sin, cos, abs, max, min, hypot, atan2, exp, PI } = Math;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, bone = (p, a, b, ra, rb) => { const d = sub(b, a), q = sub(p, a), t = clamp(dot(q, d) / dot(d, d)); return hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - lerp(ra, rb, t); }, box = (x, y, z, a, b, c, r) => { const X = abs(x) - a + r, Y = abs(y) - b + r, Z = abs(z) - c + r; return hypot(max(X, 0), max(Y, 0), max(Z, 0)) + min(max(X, Y, Z), 0) - r; }, rough = (p, k, s) => noise(p[0] * k + p[2] * k * .7, p[1] * k - p[2] * k * .5, s) - .5;
/* a hand of your own. In its own space the wrist is 0, x goes to the thumb, y to the fingers, z out of the back of it. bend: each finger's three joints; sp: how far apart */
const LEN = [[4.5, 2.7, 2.2], [5, 3, 2.3], [4.6, 2.8, 2.2], [3.5, 2.1, 1.9]], R0 = [.86, .9, .86, .74], BASE = [[2.75, 8.7], [.85, 9.2], [-1.05, 8.8], [-2.75, 7.8]];
const fingers = (bend, sp = [.1, .02, -.05, -.14]) => BASE.map(([t, u], i) => { let q = [t, u, .35 - .12 * (i - 1.2) ** 2], a = 0; const p = [q]; for (let j = 0; j < 3; j++) { a += bend[i][j]; q = add(q, [sin(sp[i]) * cos(a), cos(sp[i]) * cos(a), -sin(a)], LEN[i][j]); p.push(q); } const e = unit(sub(p[3], p[2])); return { r: R0[i], p, out: unit([0, -e[2], e[1]]) }; });
const POSE = {
  limp: { F: fingers([[.28, .42, .3], [.36, .5, .34], [.44, .54, .36], [.5, .56, .36]]), T: [[2.3, 1.9, -.7], [4.2, 4.8, -1.5], [4.7, 7.6, -2.3], [4.5, 10, -3.1]] },
  tight: { F: fingers([[1.05, 1.5, 1.05], [1.12, 1.55, 1.05], [1.18, 1.55, 1.05], [1.24, 1.5, 1.0]], [.03, 0, -.03, -.08]), T: [[2.3, 2.1, -.9], [3.9, 5.2, -2.2], [3.3, 7.6, -3.6], [1.2, 8.7, -4.4]] },
  /* holding something small between the ends of two fingers and the thumb */
  pinch: { F: fingers([[.45, .75, .35], [.62, .86, .5], [.95, 1.2, .8], [1.08, 1.3, .9]], [.0, .02, -.02, -.08]), T: [[2.3, 2, -1], [4.3, 5.2, -3], [4.1, 9, -4.7], [3.1, 12, -5.7]] },
  /* open under a bowl, thumb over its edge */
  cup: { F: fingers([[.1, .2, .2], [.05, .2, .2], [.05, .2, .2], [.1, .25, .2]], [.16, .04, -.08, -.2]), T: [[2.3, 1.9, -.7], [4.7, 3.5, -3.6], [5.5, 4.4, -6.8], [4.7, 5.6, -9]] }
};
/* where the ends of the first finger and the thumb meet when it is pinching */ const TIP = [2.75, 12.9, -6.1];
/* flesh of it and the forearm. e: which way the elbow is, in the hand's space */
function handOf(q, o = {}) {
  const F = q.F, th = { r: 1.0, p: q.T, out: q.tout || [.7, .2, .7] }, e = unit(o.e || [-.05, -1, 0]), W = [0, 0, 0], thin = o.thin || 1;
  const flesh = p => { let d = 9; for (const f of F) { const r = f.r * thin; let g = bone(p, f.p[0], f.p[1], r * 1.1, r * 1.02); g = smin(g, bone(p, f.p[1], f.p[2], r * 1.03, r * .93), .28); g = smin(g, bone(p, f.p[2], f.p[3], r * .95, r * .76), .22); g = smin(g, hypot(...sub(p, f.p[1])) - r * (o.smooth ? 1.02 : 1.09), .3); d = min(d, g); }
    let palm = 9; for (const f of F) palm = smin(palm, bone(p, W, f.p[0], 1.55 * thin, f.r * 1.22 * thin), 1); palm = smin(palm, bone(p, [-1.5, 1.4, -.3], [-2.4, 6, -.5], 1.5 * thin, 1.2 * thin), 1.1); palm = smin(palm, bone(p, W, add(W, e, o.fl || 34), 2.1 * thin, (o.fr || 3.9) * thin), 1.5); /* two bones side by side make a wrist wide and flat */ for (const x of [1, -1]) palm = smin(palm, bone(p, [x, .2, 0], add([x, 0, 0], e, 8), 1.75 * thin, 1.9 * thin), .6); palm = smin(palm, hypot(p[0] + 2.2 * thin, p[1] + .9, p[2] - .9 * thin) - (o.smooth ? .5 : .75), .7); for (const f of F) palm = smin(palm, hypot(...sub(p, f.p[0])) - f.r * 1.14 * thin, .5);
    let t = bone(p, th.p[0], th.p[1], 1.6 * thin, 1.12 * thin); t = smin(t, bone(p, th.p[1], th.p[2], 1.08 * thin, .98 * thin), .4); t = smin(t, bone(p, th.p[2], th.p[3], thin, .74 * thin), .3); palm = smin(palm, bone(p, th.p[0], th.p[1], 1.5 * thin, .7), 1.3);
    /* cords: over the back of the hand, and when it pulls down the forearm as well */
    if (!o.smooth) for (const f of F) palm = smin(palm, bone(p, [f.p[0][0] * .3, 2, 1.05], add(f.p[0], [0, 0, f.r * .74]), .2, .3) * .9, .5); if (o.pull) for (const x of [-.8, .35, 1.4]) palm = smin(palm, bone(p, [x, -5.2, 1.72], [x * 1.2, -13, 2.3], .22, .4), .45);
    let r = smin(d, palm, .42); r = smin(r, t, .3); return r + rough(p, 1.7, 3) * (o.smooth ? .03 : .1); };
  /* the shirt sleeve, pushed up by the iron */
  const u = unit(cross(e, [.2, .1, 1])), v = cross(e, u), at = p => [dot(p, e), atan2(dot(p, v), dot(p, u)), hypot(dot(p, u), dot(p, v) * 1.06)], c0 = o.c0 || 7.2;
  const sleeve = p => { const [s, a, r] = at(p), q = s - c0 - .5 * sin(a + .8) - .3 * sin(a * 3), f = .34 * sin(q * 1.5 + 1.7 * sin(a + .5)) * exp(-max(q, 0) * .07) + .2 * sin(q * 2.7 - a * 2 + 2), R = 3.35 + .13 * max(q, 0) + f * smooth(0, 1, q) + .14 * (q < .4); return max(r - R, -q, q < 2 ? 2.7 - r : -9) * .6; };
  return { flesh, sleeve, F, th, crease: .3 };
}
/* the iron round a wrist, in the hand's own space: a plate behind it, half a ring fixed to that, and a strap that shuts over the top, on a pin at one side and held by the bolt at the other. open: how far the strap has swung, in radians */
const RX = 3.25, RZ = 2.75, AT = -2.1, BX = 5.3, ring = (p, hw) => max(abs((hypot(p[0] / RX, p[2] / RZ) - 1) * RZ) - .24, abs(p[1] - AT) - hw), iron = (k = 1, w = 0) => p => { const s = noise(p[0] * 1.3 + p[1] * 2.4, p[2] * 1.1 + p[1] * .6, 12), sc = noise(p[0] * 6 - p[1] * 5, p[1] * .6 + p[2] * 4, 13); return s > .86 - w ? ['rust', .9 * k] : ['metal', (.66 + .36 * s) * k * (sc > .82 ? 1.45 : sc < .15 ? .62 : 1), .5]; };
/* a bolt with a square head. out: how far it has come */
const bolt = (p, x0, up, out) => { const x = p[0] - x0, y = p[1] - AT, z = p[2] + 3.15 - up - out, c = cos(.35 + out * 1.7), s = sin(.35 + out * 1.7), X = x * c + y * s, Y = -x * s + y * c; return min(box(X, Y, z - .4, .92, .92, .46, .18), max(hypot(x, y) - .46 + .07 * sin(z * 9 + atan2(y, x)), z, -z - 5.4)); };
const cuffOf = (o = {}) => ({
  plate: p => min(box(p[0] - .1, p[1] - AT, p[2] + 3.45, 6.7, 2.5, .3, .16), max(ring(p, 1.5), p[2] + .1), box(p[0] + RX + .5, p[1] - AT, p[2] + 2.1, .22, 1.4, 1.2, .1)),
  hinge: p => { const y = p[1] - AT; return max(hypot(p[0] + RX + .45, p[2] + .55) - .75, abs(y) - 1.95, .07 - abs(abs(y) - .64)); },
  strap: p => { if (o.open) { const c = cos(o.open), s = sin(o.open), X = p[0] + RX + .45, Z = p[2] + .55; p = [X * c + Z * s - RX - .45, p[1], -X * s + Z * c - .55]; } const y = p[1] - AT; return min(max(ring(p, 1.75), -p[2] - .5), box(p[0] - RX - .05, y, p[2] + 1.4, .24, 1.7, 1.35, .1), box(p[0] - BX, y, p[2] + 2.8, 1.75, 1.6, .24, .12)); },
  fixed: p => bolt(p, -5.4, 0, 0), bolt: out => p => bolt(p, BX, .6, out)
});
/* a view: where the wrist is from your eye (right, up, away), which way the fingers and the back of the hand point, and where on the picture straight ahead is */
const VIEW = {
  wide: { W: 262, H: 420, F: 330, c: [-102, 143], P: [27, 3, 42], u: [.28, .62, .73], b: [.2, .08, -.97] },
  tall: { W: 136, H: 620, F: 242, c: [-23, 212], P: [15.7, 12, 41], u: [.05, .76, .64], b: [.2, .08, -.97] },
  /* the left one, close to, with the pin of it on the far side */
  left: { W: 300, H: 640, F: 480, c: [150, 300], P: [0, 0, 33], u: [-.1, .93, .3], b: [.12, .22, -.96], mir: 1 },
  /* the right one, let out: with the bolt in it, or turning a screw */
  tool: { W: 330, H: 640, F: 480, c: [90, 200], P: [6, -14, 27], u: [-.32, .9, .28], b: [.2, .3, -.93] },
  turn: { W: 330, H: 560, F: 420, c: [80, 150], P: [5, -13, 33], u: [-.25, .86, .45], b: [.2, .45, -.87] },
  /* hers */
  /* arm: which way the forearm goes from the wrist, down to an elbow that is below the picture */ spoon: { W: 270, H: 330, F: 330, c: [170, 10], P: [-9, -14, 50], u: [.42, .28, -.86], b: [-.16, .94, .2], arm: [-.2, -.9, .36], L: [-.55, .62, -.6] },
  /* the whole arm, from where her shoulder is */ grab: { W: 240, H: 240, F: 330, c: [170, 45], P: [-2.5, -10, 50], u: [.17, .765, -.62], b: [-.3, .55, -.7], mir: 1, L: [-.55, .55, -.65] },
  stir: { W: 260, H: 320, F: 330, c: [190, 20], P: [-12, -4.5, 48], u: [.74, .1, -.66], b: [-.2, .93, -.1], arm: [-.2, -.88, .4], dip: [.2, -.95, -.22], L: [-.55, .62, -.6] },
  /* a screw with two wings on it, from above */
  wing: { W: 64, H: 56, F: 740, c: [32, 36], P: [0, 0, 52], u: [0, .75, .66], b: [-.1, .62, -.78] },
  bowl: { W: 300, H: 320, F: 330, c: [110, 40], P: [12, -14.4, 49], u: [-.78, -.06, -.5], b: [.05, -1, .05], mir: 1, arm: [.5, -.76, .42], L: [-.4, .5, -.75] }
};
/* turned round to the space of the thing itself */
const frame = V => { const u = unit(V.u), b = unit(sub(V.b, u.map(k => k * dot(V.b, u)))), t = cross(u, b).map(k => V.mir ? -k : k), loc = p => { const q = sub(p, V.P); return [dot(t, q), dot(u, q), dot(b, q)]; }, dir = n => [dot(t, n), dot(u, n), dot(b, n)]; return { u, b, t, loc, dir }; };
function build(v, o = {}) {
  const V = Object.assign({}, VIEW[v], o.V); /* the wrist rolling as it turns something */ if (o.roll !== undefined) { const f = frame(V), a = (o.roll - 1) * .5; V.b = f.b.map((k, i) => k * cos(a) + f.t[i] * sin(a)); V.u = f.u; } if (v === 'bowl') V.at = [0, -7.2, 43]; const { u, b, t, loc, dir } = frame(V), her = /^(spoon|stir|bowl|grab)$/.test(v), H = handOf(POSE[o.pose || { tool: 'pinch', turn: 'pinch', spoon: 'pinch', stir: 'pinch', grab: 'pinch', bowl: 'cup' }[v] || 'limp'], her ? { thin: .92, smooth: 1, fr: V.arm ? 3.5 : 3.1, fl: v === 'grab' ? 22 : 44, e: V.arm && dir(unit(V.arm)) } : { pull: o.pose === 'tight' }), C = cuffOf(o), up = [0, 1, 0], flat_ = unit([b[0], 0, b[2]]), side = cross(up, flat_), post = p => { const q = sub(p, V.P); return [dot(side, q), dot(up, q), dot(flat_, q)]; };
  const dip = V.dip && dir(unit(V.dip)), end = dip ? TIP.map((k, i) => k + 7.4 * dip[i]) : END[v]; if (end) V.at = [0, 1, 2].map(i => V.P[i] + t[i] * end[0] + u[i] * end[1] + b[i] * end[2]); if (HAND[v]) return Object.assign({ V, H, loc: (i, p, n) => [loc(p), dir(n)] }, { parts: HAND[v](H, loc, o, V) });
  /* what is nearest you is darkest */ const far = p => .42 + .58 * smooth(-24, -7, loc(p)[1]);
  return { V, H, far, parts: [['arm', p => H.flesh(loc(p)), 'skin'], ['arm', p => H.sleeve(loc(p)), 'linen'], ['bar', p => { const [x, y, z] = post(p); return box(x - .3, y, z + 4.95, 3.2, 90, 1.1, .2); }, p => { const [x, y, z] = post(p); return iron(.72, -.04)([x * .5, y * .16, z]); }], ['plate', p => C.plate(loc(p)), iron(.95)], ['plate', p => C.fixed(loc(p)), iron(.9, .12)], ['strap', p => C.strap(loc(p)), iron(1.1)], ['strap', p => C.hinge(loc(p)), iron(1)], /* what is still in the wall isn't seen */ ['bolt', p => { const q = loc(p); return max(C.bolt(o.out || 0)(q), o.whole ? -9 : -4 - q[2]); }, iron(1.5, -.2)], ...(v === 'left' ? [['pin', p => { const [x, y, z] = loc(p), r = hypot(x + RX + .45, z + .55); return min(max(r - .36, abs(y - AT) - 2.2), box(r, y - AT - 2.45, 0, .66, .3, 9, .12)); }, iron(1.5, -.2)]] : [])], loc: (i, p, n) => i === 2 ? [p, n] : [loc(p), dir(n)] };
}
/* the hands that hold something. A spoon: bowl of it out in front, handle back over the hand */
const spoonOf = (a, dir, up, L = 11, dip) => { const d = unit(dir), n = unit(sub(up, d.map(k => k * dot(up, d)))), s = cross(d, n), at = p => { const q = sub(p, a); return [dot(q, d), dot(q, s), dot(q, n)]; }; return [p => { const [x, y, z] = at(p), h = -.35 * smooth(L * .3, L, x) * sin(clamp((x + 8) / (L + 8)) * PI), w = lerp(.6, .42, smooth(-8, L, x)); return box(x - (L - 8) / 2, y, z - h, (L + 8) / 2, w, .24, .18); }, dip ? () => 9 : p => { const [x, y, z] = at(p), X = (x - L - 2.6) / 2.9, Y = y / 1.95, r = hypot(X, Y, z / 1.25); return max(abs(r - 1) * 1.2 - .13, z - .1); }, dip ? () => 9 : p => { const [x, y, z] = at(p); return max(hypot((x - L - 2.6) / 2.7, y / 1.75) * 1.75 - 1.7, abs(z + .12 - .05 * sin(x * 3)) - .1); }]; };
/* what each of them is put down by: the end of the bolt, the finger ends, the middle of the spoon, the end of the one that stirs. The bowl is where it is */
const END = { tool: [TIP[0] - .1, TIP[1] + 7.2, TIP[2] + .1], turn: TIP, grab: TIP, spoon: [TIP[0] - .3, TIP[1] + 13.4, TIP[2] + 2.2], stir: [TIP[0] - .5, TIP[1] + 10, TIP[2] + 1] };
const steel = p => ['metal', 1.6 + .2 * noise(p[0] * 2, p[1] * 2, 5), .9];
const HAND = {
  tool: (H, loc) => [['a', p => H.flesh(loc(p)), 'skin'], ['a', p => H.sleeve(loc(p)), 'linen'], ['a', p => { const q = loc(p), y = q[1] - TIP[1], x = q[0] - TIP[0] + .1, z = q[2] - TIP[2] - .1; return min(max(hypot(x, z) - .52 + .07 * sin(y * 8 + atan2(z, x)), abs(y - 2.6) - 4.6), box(x, y + 2.3, z, 1, .5, 1, .16)); }, iron(1.5, -.2)]],
  grab: (H, loc, o, V) => { const { u } = frame(V), E = V.P.map((k, i) => k - 21.5 * u[i]), z = V.at[2] + 30, S = [V.at[0] / V.at[2] * z - 100 / V.F * z, V.at[1] / V.at[2] * z - 117 / V.F * z, z]; return [['a', p => smin(H.flesh(loc(p)), bone(p, E, S, 2.75, 4.1), 1.6), 'skin']]; },
  turn: (H, loc) => [['a', p => H.flesh(loc(p)), 'skin'], ['a', p => H.sleeve(loc(p)), 'linen']],
  /* the first of the parts is taken for skin, so there is an empty one */ wing: (H, loc, o) => { const c = cos(o.a || 0), s = sin(o.a || 0); return [['a', () => 9, 'skin'], ['a', p => { const q = loc(p), x = q[0] * c + q[1] * s, y = -q[0] * s + q[1] * c, z = q[2], w = hypot(max(abs(abs(x) - 1.5) - .45, 0), max(abs(z - 1.3 - .35 * (abs(x) - 1)) - .3, 0)) - .5; return min(max(hypot(x, y) - .75, abs(z - .9) - .9), max(w, abs(y) - .34), max(hypot(x, y) - .42, abs(z - 1.6) - 1.4)) * .8; }, iron(1.5, -.2)]]; },
  spoon: (H, loc) => { const [h, b, s] = spoonOf(add(TIP, [0, 0, 0]), [-.02, .98, .16], [0, -.2, 1]); return [['a', p => H.flesh(loc(p)), 'skin'], ['a', p => h(loc(p)), steel], ['a', p => b(loc(p)), steel], ['a', p => s(loc(p)), 'paint']]; },
  stir: (H, loc, o, V) => { const [h] = spoonOf(TIP, frame(V).dir(unit(V.dip)), [0, 1, 0], 7.4, 1); return [['a', p => H.flesh(loc(p)), 'skin'], ['a', p => h(loc(p)), steel]]; },
  bowl: (H, loc, o, V) => { const C = [0, -7.2, 43], R = 8.6, up = unit([0, .9, -.44]), at = p => { const q = sub(p, C), y = dot(q, up); return [hypot(...sub(q, up.map(k => k * y))), y]; }; return [['a', p => H.flesh(loc(p)), 'skin'], ['a', p => { const [r, y] = at(p); return max(abs(hypot(r, y * 1.55) - R) - .28, y - .1) * .8; }, p => { const [r, y] = at(p); return ['linen', y > -.5 ? .8 : .66, .15]; }], ['a', p => { const [r, y] = at(p); return max(r - R + .5, abs(y + 1.5 + .04 * noise(r * 2, p[0], 3)) - .12); }, p => ['paint', .72 + .2 * noise(p[0] * .8, p[2] * .8, 6)]]]; }
};
/* only: the pieces to draw. The others still throw their shadows */
function shoot(s, only, SS = 2, W = s.V.W, H = s.V.H) {
  const { F, c } = s.V, P = s.parts.map(q => [q[1], q[2]]), use = P.map((q, i) => i).filter(i => !only || only.includes(s.parts[i][0])), near = l => p => { let d = 1e9, w = 0; for (const i of l) { const e = P[i][0](p); if (e < d) { d = e; w = i; } } return [d, w]; }, all = near(P.map((q, i) => i)), some = near(use), hide = s.hide && near(P.map((q, i) => i).filter(i => s.hide.includes(s.parts[i][0])));
  const lit = lighter(P, all, s.H, unit(s.V.L || [-.42, .82, -.42]), unit([.9, .15, .1]), s.loc), g = new Grid(W, H, SS), ray = (x, y) => unit([(x - c[0]) / F, (c[1] - y) / F, 1]), O = [0, 0, 0], FAR = 90, TL = 10;
  for (let ty = 0; ty < H; ty += TL) for (let tx = 0; tx < W; tx += TL) { const v = ray(tx + TL / 2, ty + TL / 2), wide = TL * .75 / F; let s0 = 4; for (let n = 0; n < 160 && s0 < FAR; n++) { const d = some(add(O, v, s0))[0]; if (d < s0 * wide) break; s0 += max((d - s0 * wide) * .8, .12); } if (s0 >= FAR) continue;
    for (let j = ty * SS; j < min(H, ty + TL) * SS; j++) for (let i = tx * SS; i < min(W, tx + TL) * SS; i++) { const V = ray((i + .5) / SS, (j + .5) / SS); let l = max(3, s0 - .6), hit = null; for (let n = 0; n < 120 && l < FAR; n++) { const [d, w] = some(add(O, V, l)); if (d < .012) { hit = w; break; } l += max(d * .82, .012); } if (hit !== null && hide) { /* not where something else is in front of it */ let m = 3; for (let n = 0; n < 120 && m < l - .02; n++) { const d = hide(add(O, V, m))[0]; if (d < .012) { hit = null; break; } m += max(d * .82, .012); } } if (hit !== null) { const p = add(O, V, l), r = lit(p, V, hit, i / SS, j / SS); if (s.far) r[0] *= s.far(p); g.set(j * W * SS + i, hit, l, ...r); } } }
  return Object.assign(g, { px: g.cut(true) });
}
module.exports = { TIP, VIEW, POSE, LEN, fingers, handOf, cuffOf, iron, frame, build, shoot, bone, box, smin, rough, bolt, AT, BX, RX };
if (require.main === module) { const [,, out, name, ss = 1, o = '{}'] = process.argv, t0 = Date.now(), s = build(name, JSON.parse(o)), g = shoot(s, null, +ss), d = Uint8Array.from(g.px, v => v === 255 ? 2 : v); require('./png.js')(out, s.V.W, s.V.H, d, 3); console.log(Date.now() - t0, 'ms'); }
