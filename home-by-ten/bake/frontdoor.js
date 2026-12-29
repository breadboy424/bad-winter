/* The front door. There is one, and every picture of it is made from this: a keyhole, four sliding bolts, a smaller keyhole and a handle, all down the edge that opens, which is on your LEFT as you face it from inside. Hinges on the right.
   Metres. u: across, from the edge that opens. y: up from the floor. o: off the face of the door, towards you.
   put(s, {X, Z, back, rods, scar})   s: a Set3. X(x): where x across from the middle of the door (right is more) is in the set. Z(o): where that far off its face is.
     back: how many of the bolts are drawn back, from the top, or [0|1, x4]. rods: false leaves out the four rods, for a close-up that slides them itself. leaf: false leaves out the slab and the frame. scar(x, y): see barricade.js */
const { V } = require('./set.js'), { noise } = require('./noise.js'), { abs, hypot, max, min } = Math;
const D = { W: .96, H: 2.12, FRAME: .07, FACE: .02 /* how far the slab stands off the wall behind it */,
  KEYS: [{ u: .085, y: 1.66, r: .034 }, { u: .085, y: 1.08, r: .026 }], /* the round of each lock. Hers opens the top one, the small key the bottom one */
  BOLTS: [1.535, 1.425, 1.315, 1.205], /* the middle of each rod */ PLATE: { u0: .03, u1: .225, h: .05 }, ROD: { r: .0105, len: .195, shut: -.058, back: .022 /* where its near end is, shut and drawn back */, knob: .15 /* along it */ }, LOOPS: [.06, .195], KEEP: { u0: -.064, u1: -.018, h: .05 },
  HANDLE: { u: .085, y: .94, len: .15 }, PEEP: { u: .48, y: 1.6 }, PANEL: { u0: .275, u1: .83, y0: .2, y1: 1.94 }, HINGES: [.3, 1.06, 1.82],
  RINGS: { door: [.29, .78], frame: [-.045, .76] } /* where the chain of act III is bolted on: across the edge that opens, under the handle */ };
const cold = (t, gloss) => ({ t, r: 'cold', gloss, sharp: 24 }), steel = { t: .86, r: 'cold', gloss: .8, sharp: 20 }, ink = { t: .02, r: 'ink' };
/* the paint: what colour it is at u, y */
const skin = (u, y) => { const e = min(u, D.W - u, y, D.H - y); if (e < .009) return { t: .05, r: 'cold' }; const P = D.PANEL, x = min(u - P.u0, P.u1 - u, y - P.y0, P.y1 - y); if (x > 0 && x < .011) return { t: .16, r: 'cold' }; if (x > .011 && x < .02) return { t: .86, r: 'cold' }; return { t: .64 + (noise(u * 7, y * 7, 5) - .5) * .06 + (noise(u * 3, y * 11, 4) - .5) * .05, r: 'cold' }; };
function put(s, o) {
  const X = u => o.X(u - D.W / 2), Z = o.Z, dz = Math.sign(Z(1) - Z(0)), bk = Array.isArray(o.back) ? o.back : [0, 1, 2, 3].map(i => i < (o.back || 0)), at = (u, y, f) => [X(u), y, Z(f)], sc = o.scar;
  const box = (u0, y0, f0, u1, y1, f1, m, q = {}) => { const a = X(u0), b = X(u1), c = Z(f0), d = Z(f1); return s.box(min(a, b), y0, min(c, d), max(a, b), y1, max(c, d), m, q); };
  if (o.leaf !== false) { const uy = p => [(p[0] - X(0)) / (X(1) - X(0)), p[1]], black = p => { const [u, y] = uy(p); return sc && sc(u - D.W / 2, y) || { t: .16, r: 'cold' }; }; box(0, 0, -D.FACE, D.W, D.H, 0, p => { const [u, y] = uy(p); return sc && sc(u - D.W / 2, y) || skin(u, y); }); for (const [a, b, c, d] of [[-D.FRAME, 0, 0, D.H + D.FRAME], [D.W, 0, D.W + D.FRAME, D.H + D.FRAME], [0, D.H, D.W, D.H + D.FRAME]]) box(a, b, -D.FACE, c, d, .03, black);
    for (const y of D.HINGES) { const [x, , z] = at(D.W + .004, y, .034); s.cyl(x, y - .06, y + .06, z, .012, cold(.7, .5)); }
    const [px, py, pz] = at(D.PEEP.u, D.PEEP.y, 0); s.add([px, py, pz], .04, (x, y, z) => max(hypot(x, y) - .024, abs(z) - .01), { m: steel }); s.add([px, py, pz + dz * .006], .03, (x, y, z) => max(hypot(x, y) - .011, abs(z) - .01), { m: ink }); }
  const disc = (u, y, f, R, h, m) => s.add(at(u, y, f), R + h, (x, w, z) => max(hypot(x, w) - R, abs(z) - h) * .9, { m, fine: 1 }), screw = (u, y, f) => s.add(at(u, y, f), .01, (x, w, z) => hypot(x, w, z * 1.6) - .0042, { m: cold(.9, .8), fine: 1 });
  /* the two locks */
  for (const { u, y, r } of D.KEYS) { box(u - .057, y - .044, 0, u + .057, y + .044, .006, cold(.62, .4), { round: .003, fine: 1 }); disc(u, y, .012, r, .008, steel); disc(u, y, .021, r * .62, .003, cold(.45, .5)); box(u - .0045, y - r * .42, .02, u + .0045, y + r * .42, .0265, ink); box(D.KEEP.u0 + .014, y - .032, .03, D.KEEP.u1 + .012, y + .032, .037, cold(.55, .4), { round: .002, fine: 1 }); for (const a of [-.047, .047]) for (const b of [-.034, .034]) screw(u + a, y + b, .006); }
  /* the four bolts */
  D.BOLTS.forEach((y, i) => { const P = D.PLATE, h = P.h / 2; box(P.u0, y - h, 0, P.u1, y + h, .004, cold(.34, .4), { round: .002, fine: 1 }); for (const u of D.LOOPS) box(u - .009, y - .018, .003, u + .009, y + .018, .03, cold(.62, .5), { round: .004, fine: 1 }); box(D.KEEP.u0, y - h, .03, D.KEEP.u1, y + h, .042, cold(.5, .5), { round: .003, fine: 1 }); for (const u of [P.u0 + .008, P.u1 - .008]) screw(u, y - .014, .004);
    if (o.rods === false) return; const R = D.ROD, u0 = bk[i] ? R.back : R.shut, m = { t: 1.05, r: 'cold', gloss: .6, sharp: 14 }, c = at(u0 + R.len / 2, y, .021); s.add(c, R.len / 2 + .01, (x, w, z) => hypot(max(abs(x) - R.len / 2 + R.r, 0), w, z) - R.r, { m, fine: 1 }); s.add(at(u0 + R.knob, y, .044), .03, (x, w, z) => min(hypot(x, w, z) - .0125, max(hypot(x, w) - .005, abs(z + dz * .012) - .016)), { m, fine: 1 }); });
  /* the handle: a plate, and a lever pointing at the hinges */
  const h = D.HANDLE; box(h.u - .024, h.y - .08, 0, h.u + .024, h.y + .06, .008, cold(.6, .5), { round: .004, fine: 1 }); { const [a, b, c] = at(h.u, h.y + .01, .026); s.add([a, b, c], .04, (x, w, z) => max(hypot(x, w) - .011, abs(z) - .024), { m: steel, fine: 1 }); } box(h.u - .012, h.y, .042, h.u - .012 + h.len, h.y + .02, .055, steel, { round: .005, fine: 1 });
}
module.exports = { D, put, skin };
