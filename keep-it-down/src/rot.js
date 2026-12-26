/* KEEP IT DOWN :: rot.js
   Nothing here draws a shape. It changes pixels that are already in the room: how much light reaches them, and what colour they
   go when they are wet. Wet starts at real joins (skirting, casing, window frame, behind the fridge) and gives out into the wall.
   From the outside in: the paint darkens, goes to scab, and is black at the join itself. */
(function () {
  const KD = globalThis.KD, { clamp, smooth, fbm, vnoise, bayer } = KD, { P, B, V, S, L, D, U, Q } = KD.R, { INK, MUST, SAGE, CLEAR } = KD;
  /* one pixel, a = 0 dry .. 1 the join */
  const soak = (s, k, x, y, a) => {
    if (a <= .02 || s.hard[k] === INK) return; const t = s.hard[k] === CLEAR ? s.tone[k] : .7;
    if (bayer(x + 3, y + 5) < smooth(.05, 1.15, a)) { s.hard[k] = CLEAR; s.ramp[k] = Q; s.tone[k] = clamp((.3 + .42 * t) * (1 - .8 * smooth(.55, 1, a))); s.wet[k] = 1; } else if (s.hard[k] === CLEAR) s.tone[k] = t * (1 - .8 * smooth(0, .5, a));
  };
  /* joins, per room: [weight, from stage, which way it spreads (dx, dy), x0, y0, x1, y1]. The trim itself stays dry; the paper next to it does not.
     A room that knows which of its pixels are wall says so in s.paper, and what stands in front of it stays dry */
  const SEAMS = {
    kitchen: [[1, 1, 1, 0, 87, 36, 87, 214], [.7, 2, 1, 0, 267, 50, 267, 118], [.6, 2, -1, 0, 179, 50, 179, 118], [.6, 2, 0, 1, 282, 95, 336, 95]],
    livingroom: [[1.1, 1, 1, 0, 75, 40, 75, 210], [.8, 1, 0, -1, 75, 186, 524, 186], [.9, 2, 1, 0, 441, 30, 441, 100]],
    bathroom: [[1, 1, 1, 0, 111, 40, 111, 203], [.6, 1, 0, -1, 112, 203, 268, 203], [.6, 1, 0, -1, 310, 203, 430, 203], [.45, 1, 0, 1, 262, 149, 322, 149], [.5, 1, 0, 1, 432, 169, 640, 169]],
    mine: [[1, 1, 1, 0, 222, 14, 222, 168], [.9, 1, -1, 0, 585, 12, 585, 140], [.7, 1, 0, 1, 224, 5, 584, 5], [.6, 2, 0, 1, 462, 118, 562, 118], [.5, 2, 0, 1, 296, 66, 404, 66]],
    theirs: [[1, 1, 1, 0, 90, 14, 90, 212], [.8, 1, 0, 1, 90, 12, 412, 12], [.9, 1, -1, 0, 412, 40, 412, 200], [.7, 2, 1, 0, 512, 16, 512, 60], [.5, 2, 0, -1, 90, 136, 186, 136], [.45, 3, 0, 1, 190, 88, 380, 88]],
    spare: [[1, 1, 1, 0, 120, 14, 120, 130], [.9, 1, -1, 0, 120, 14, 120, 130], [.8, 1, 0, 1, 121, 14, 509, 14], [.8, 1, 1, 0, 391, 30, 391, 112], [.7, 2, -1, 0, 254, 30, 254, 112], [.9, 1, -1, 0, 509, 16, 509, 200], [.7, 2, 0, 1, 254, 114, 391, 114]]
  };
  const REACH = [0, 26, 44, 62], GATE = [1, .53, .5, .48];
  /* what still has light on it: [x, y, rx, ry, how much] */
  const POOL = {
    kitchen: [[122, 80, 54, 56, .5], [228, 136, 58, 40, .5], [300, 16, 130, 26, .5], [470, 170, 170, 60, .3]], livingroom: [[550, 140, 120, 90, .7], [470, 150, 160, 100, .28], [278, 60, 46, 40, .26]],
    bathroom: [[292, 74, 88, 72, .6], [292, 142, 66, 40, .45]],
    mine: [[430, 92, 120, 70, .55], [82, 90, 30, 100, .5], [390, 180, 150, 34, .35]], theirs: [[152, 92, 96, 74, .6], [556, 110, 50, 60, .35], [230, 190, 160, 44, .28]], spare: [[126, 78, 104, 70, .6], [138, 226, 56, 36, .55], [322, 70, 80, 52, .25], [608, 80, 32, 110, .5]], hallway: []
  };
  const BASE = [1, .88, .7, .62];
  function dim(l, id, d, more = []) { if (!d) return; const list = POOL[id].concat(more), w = l.w || 640; for (let k = 0; k < l.v.length; k++) { const x = k % w, y = k / w | 0; let g = 0; for (const [a, b, r, q, v] of list) g = Math.max(g, v * .8 * smooth(1, 0, Math.hypot((x - a) / r, (y - b) / q))); l.v[k] *= BASE[d] + (d > 1 ? g : 0); } }
  /* the yellow goes dull: paper and paint stop at mustard and mostly sit at sage */
  function drain(s, d) { if (d < 3) return; for (let k = 0; k < s.ramp.length; k++) { const r = s.ramp[k]; if (s.hard[k] === MUST) s.hard[k] = SAGE; if (r === P || r === L || r === S) { s.ramp[k] = V; s.tone[k] *= .96; } else if (r === U) { s.ramp[k] = V; s.tone[k] *= .8; } } }
  function room(s, l, id, d, br = 0, k = 1) {
    s.wet = new Uint8Array(s.w * s.h); drain(s, d); if (SEAMS[id] && d) { const { w, h } = s, R = REACH[d] * (1 + br * .07) * k, list = SEAMS[id].filter(q => d >= q[1]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (s.paper && !s.paper[y * w + x]) continue; let a = 0; for (let q = 0; q < list.length; q++) {
        const [g, , nx, ny, x0, y0, x1, y1] = list[q], out = (x - x0) * nx + (y - y0) * ny; if (out < 0 || out > g * R * 1.7) continue; const len = nx ? y1 - y0 : x1 - x0, at = nx ? y - y0 : x - x0, over = Math.max(0, -at, at - len); if (over > 16) continue;
        /* only some of its length has gone, and it has gone further in the middle of a patch than at the ends */
        const patch = clamp((fbm(at / 34, q * 3.7, 9) - GATE[d]) * 4.2) * (1 - over / 16), reach = g * R * patch * (.75 + 1.1 * fbm(x / 13, y / (ny > 0 ? 30 : 17), 5 + q)); if (reach > 1) a = Math.max(a, 1 - out / reach); }
        if (a > 0) soak(s, y * w + x, x, y, clamp(a * (.8 + .4 * fbm(x / 7, y / 9, 3)))); } }
    if (l) { const more = arguments[6]; dim(l, id, d, more); if (d > 1) for (let q = 0; q < l.v.length; q++) if (s.wet[q]) l.v[q] = Math.max(l.v[q], .74); }
  }
  KD.rot = { soak, room, dim, POOL, BASE };
})();
