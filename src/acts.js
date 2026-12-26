/* BAD WINTER :: acts.js
   What the act does to the wall behind Mara, in every room. Laid over a finished room (painted + lit), so the
   room art itself is untouched. Each act has its own light angle, its own damp and its own tint:
     1 November   cold morning through a paned window, falling left to right
     2 December   low afternoon sun raking in from the right; a tide line of damp coming down from the ceiling
     3 January    light from the floor up; the stain is behind her now, and the paper hangs off in strips
     4 still winter   streetlight through blinds, gone red; the damp has the whole wall */
(function () {
  const BW = globalThis.BW, { T, C, R, fbm, hash, smooth, clamp } = BW;
  const X0 = 216, X1 = 466, Y1 = 196;                     // the part of the room a phone sees when she is in it
  /* 1 in the middle of that area, easing to 0 at its left and right edges, so it never shows a seam on a wide screen */
  const side = x => smooth(X0, X0 + 26, x) * (1 - smooth(X1 - 26, X1, x));

  /* a corner of wallpaper that has let go: hangs from the ceiling line by one side, pale back showing, bare plaster behind */
  function flap(s, x, w, len, dir) {
    for (let j = 0; j < len; j++) {
      const k = j / len, edge = w * (1 - Math.pow(k, 1.4)) + Math.sin(j * .5) * .8 + (hash(j, x) > .8 ? 1 : 0), curl = 3 + 5 * k * (1 - k) * 4;
      for (let i = 0; i < edge; i++) {
        const X = x + dir * i, back = edge - i < curl;
        s.px(X, 12 + j, back ? T(edge - i < 1.5 ? 1 : .5 + .2 * k, R.S) : T(.3 + (i % 9 < 3 ? .3 : 0) * (1 - k), R.V));
      }
      s.px(x + dir * (edge + 1), 12 + j, C(0)); s.px(x + dir * (edge + 2), 12 + j, T(.12, R.V));
    }
  }

  const ACTS = [
    (s, l) => {
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const x = 232 + u * 74, y = 8 + v * 74, sl = .42, h = 68, w = 66;
        l.poly([[x + v * 31, y], [x + v * 31 + w, y + 10], [x + v * 31 + w + h * sl, y + h + 10], [x + v * 31 + h * sl, y + h]], .38, side);
        l.poly([[x + 146 + v * 31, y + 12], [x + 146 + v * 31 + w, y + 22], [x + 146 + v * 31 + w + h * sl, y + h + 22], [x + 146 + v * 31 + h * sl, y + h + 12]], .3, side);
      }
    },
    (s, l) => {
      const tide = x => 34 + fbm(x / 30, 2, 61) * 46 + fbm(x / 6, 5, 62) * 7;
      s.stain(X0, 0, X1 - X0, 110, R.V, (x, y) => y < tide(x) && hash(x, y, 3) < side(x) * 1.4);
      s.tones(X0, 0, X1 - X0, 110, (x, y, t) => { const e = tide(x) - y; return e < 0 ? t : e < 2 ? t + .3 * side(x) : t * (1 - .5 * side(x) * clamp(e / 30)); });
      for (let b = 0; b < 3; b++) l.poly([[X1, 60 + b * 30], [X1, 80 + b * 30], [X0, 118 + b * 30], [X0, 106 + b * 30]], .62 - b * .1, (x) => side(x) * (.35 + .65 * (x - X0) / (X1 - X0)));
    },
    (s, l) => {
      const cx = 344, cy = 66, r = (x, y) => Math.hypot((x - cx) / 104, (y - cy) / 66) + (fbm(x / 22, y / 18, 71) - .5) * .75;
      s.stain(X0, 0, X1 - X0, Y1, R.M, (x, y) => r(x, y) < .92);
      s.tones(X0, 0, X1 - X0, Y1, (x, y, t) => { const q = r(x, y); return q < .84 ? t * .55 + .16 + fbm(x / 9, y / 13, 72) * .3 : q < .92 ? .95 : q < 1.02 ? t * .4 : t; });
      l.mul((x, y) => 1 + side(x) * .5 * clamp(1 - y / 60));
      for (let y = 0; y < Y1; y++) for (let x = X0; x < X1; x++) l.v[y * 480 + x] += side(x) * (.3 + .5 * smooth(40, 180, y));
      [[236, 26, 78, 1], [300, 18, 34, -1], [404, 20, 44, 1], [462, 34, 96, -1]].forEach(a => flap(s, ...a));
    },
    (s, l) => {
      const vein = (x, y) => Math.abs(fbm(x / 34, y / 26, 81) - .5);
      s.stain(X0, 0, X1 - X0, Y1, R.X, (x, y) => hash(x >> 1, y >> 1, 9) < side(x) * 1.5);
      s.tones(X0, 0, X1 - X0, Y1, (x, y, t) => { const v = vein(x, y), k = side(x); return t * (1 - k) + k * (v < .012 ? 1 : .22 + t * .3 + fbm(x / 13, y / 11, 82) * .3); });
      for (let b = 0; b < 13; b++) { const y = 6 + b * 13; l.poly([[X0, y], [X1, y - 34], [X1, y - 27], [X0, y + 7]], .95 - b * .035, side); }
    },
  ];
  /* the kitchen on a second winter, and a third: the stain has a slightly wider edge, a corner of paper has started to lift */
  BW.wear = (s, room, n) => {
    if (room !== 'kitchen') return;
    const e = (x, y) => Math.hypot((x - 120) / (30 + n * 6), (y - 68) / (25 + n * 4)) + (fbm(x / 9, y / 8, 21) - .5) * .5;
    s.tones(66, 28, 112, 66, (x, y, t) => { const q = e(x, y); return q > 1 || q < .72 ? t : q > .93 ? t * .35 : t * .72; });
    flap(s, 158, 5 + n * 2, 6 + n * 4, -1);
    /* the middle drawer: open an inch, with the dark showing over it and a shadow on the cupboard door under it */
    for (let y = 132; y < 150; y++) for (let x = 104; x < 144; x++) {
      if (y < 136) s.px(x, y, x < 107 || x > 140 ? T(.35, R.P) : C(0));
      else if (y < 147) s.px(x, y, x === 104 || x === 143 || y === 146 ? C(0) : y === 136 ? C(1) : x > 118 && x < 131 && y > 139 && y < 143 ? C(y === 140 ? 1 : 0) : T(.72 - (y - 136) * .03, R.V));
      else s.px(x, y, C(0));
    }
    s.px(113, 135, C(1)); s.px(114, 135, C(1)); s.px(115, 134, C(1));           // corner of an envelope
  };
  BW.wearProp = (s, name, n) => {
    if (name !== 'stain') return;
    const e = (x, y) => Math.hypot((x - 57) / (29 + n * 4), (y - 43) / (27 + n * 4)) + (fbm(x / 8, y / 7, 23) - .5) * .5;
    s.tones(4, 4, 104, 74, (x, y, t) => { const q = e(x, y); return q > 1 || q < .74 ? t : q > .93 ? t * .3 : t * .7; });
  };
  /* the bedroom already carries its own blinds and its own bruise; the stairwell isn't ours to rot */
  BW.act = (s, l, decay, room) => { if (room !== 'stairwell' && !(room === 'bedroom' && decay > 0)) ACTS[decay](s, l); };
})();
