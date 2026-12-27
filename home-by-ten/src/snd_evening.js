/* HOME BY TEN :: snd_evening.js : what you hear of her from the next room, in acts I and II */
(HBT.MORE = HBT.MORE || []).push(H => ({
  /* the cover of the panel in the hall */
  click: () => H.times(5, .3, function* (d, n, sr) { yield* H.hit(d, sr, .003, 1, H.METAL, { soft: .002, len: .004, cut: 1500 }); yield* H.hit(d, sr, H.rnd(.09, .14), .6, [[H.rnd(300, 380), .04, 1], [H.rnd(700, 860), .02, .4]], { soft: .003, cut: 1200 }); H.level(d, .05); }),
  /* chair legs on the floor */
  chair: () => H.times(5, .7, function* (d, n, sr) { yield* H.slip(d, sr, 0, H.rnd(.25, .45), 1, u => 44 + 26 * u, [[H.rnd(170, 230), 7, 1], [H.rnd(420, 520), 8, .4]], H.swell); yield* H.brush(d, sr, 0, .4, .5, 140, 700, 34, H.swell); yield* H.hit(d, sr, .48, .7, H.WOOD, { soft: .008, cut: 520 }); H.level(d, .06); }),
  /* a phone going, face down on something soft */
  buzz: () => H.times(4, .9, function* (d, n, sr) { for (const t of [0, H.rnd(.42, .5)]) yield* H.slip(d, sr, t, .32, 1, () => 128, [[150, 6, 1], [310, 7, .4]], H.swell); H.level(d, .03); }),
  /* a small motor behind a shut door */
  reel: () => H.times(4, 2.1, function* (d, n, sr) { const r = H.rnd(19, 23); yield* H.slip(d, sr, 0, 2.05, .8, u => r + .6 * Math.sin(u * 20), [[190, 9, 1], [405, 10, .35]], u => Math.min(1, u * 8, (1 - u) * 8)); yield* H.brush(d, sr, 0, 2.05, .5, 160, 620, 21, u => Math.min(1, u * 8, (1 - u) * 8)); H.level(d, .022); }),
  /* the heater in the bedroom, coming on */
  hiss: () => H.times(3, 2.6, function* (d, n, sr) { yield* H.hit(d, sr, .01, .6, H.METAL, { soft: .003, cut: 1200 }); yield* H.brush(d, sr, .15, 2.4, 1, 700, 2100, 300, u => Math.min(1, u * 3) * Math.min(1, (1 - u) * 5)); H.level(d, .035); })
}));
