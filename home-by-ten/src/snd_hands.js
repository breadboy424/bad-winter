/* HOME BY TEN :: snd_hands.js : what the hands do in the spare room, at the counter and at the door. Made the way audio.js makes the rest */
(function (root) {
  const G = root.HBT = root.HBT || {}; (G.MORE = G.MORE || []).push(H => { const { hit, brush, slip, times, rnd, level, swell, down, WOOD, METAL } = H; return {
    /* a cable running through finger and thumb; one pulled tight; what is on the end of it */
    cable: () => times(5, .3, function* (d, n, sr) { yield* brush(d, sr, 0, rnd(.18, .26), 1, 380, 1700, 90, swell); level(d, .02); }),
    tug: () => times(4, .5, function* (d, n, sr) { yield* brush(d, sr, 0, .09, .5, 300, 1500, 80, down); yield* hit(d, sr, rnd(.05, .08), 1, WOOD, { soft: .004, len: .01, cut: 900 }); yield* hit(d, sr, rnd(.17, .25), .4, WOOD, { soft: .004, len: .01, cut: 900 }); level(d, .06); }),
    lampgo: () => times(3, .7, function* (d, n, sr) { yield* slip(d, sr, 0, .22, .7, u => 60 + 40 * u, [[420, 8, 1], [900, 8, .4]], swell); for (const t of [.2, .31, .39]) yield* hit(d, sr, t + rnd(0, .02), .9 - t, [[620, .06, .8], [240, .06, 1]], { soft: .003, len: .004, cut: 1600 }); level(d, .055); }),
    heatgo: () => times(3, .8, function* (d, n, sr) { for (let t = 0, g = 1; t < .5; t += rnd(.04, .08), g *= .8) yield* hit(d, sr, t, g, [[210, .12, 1], [390, .08, .7], [760, .05, .4]], { soft: .002, len: .004, cut: 1700 }); level(d, .07); }),
    /* a plug that is stuck, giving a little; one coming out; the spark */
    creak: () => times(5, .3, function* (d, n, sr) { yield* slip(d, sr, 0, rnd(.1, .2), 1, u => rnd(50, 80) * (1.2 - .5 * u), [[rnd(500, 640), 8, 1], [1180, 9, .5], [240, 6, .6]], swell); level(d, .026); }),
    unplug: () => times(3, .4, function* (d, n, sr) { yield* brush(d, sr, 0, .07, .5, 500, 1900, 100, swell); yield* hit(d, sr, .06, 1, [[480, .03, 1], [230, .05, .8]], { soft: .002, len: .004, cut: 1500 }); level(d, .045); }),
    spark: () => times(4, .4, function* (d, n, sr) { for (let i = 0; i < 12; i++) yield* hit(d, sr, rnd(0, .14), rnd(.3, 1), [[rnd(700, 1900), .008, 1], [180, .03, .5]], { soft: .001, len: .003, cut: 2300 }); yield* brush(d, sr, 0, .16, .5, 600, 2300, 220, down); level(d, .06); }),
    /* the cap's thread; the battery's catch and the battery */
    thread: () => times(5, .3, function* (d, n, sr) { yield* slip(d, sr, 0, rnd(.14, .2), 1, () => rnd(80, 110), [[1250, 6, .5], [640, 7, 1]], swell); level(d, .018); }),
    capfall: () => times(3, .6, function* (d, n, sr) { for (const [t, g] of [[0, 1], [.13, .6], [.21, .35], [.26, .2]]) yield* hit(d, sr, t + rnd(0, .02), g, [[540, .03, 1], [980, .02, .5], [300, .04, .5]], { soft: .002, len: .003, cut: 1700 }); level(d, .045); }),
    battery: () => times(3, .5, function* (d, n, sr) { yield* hit(d, sr, 0, .7, METAL, { soft: .001, len: .003, cut: 2100 }); yield* brush(d, sr, .02, .13, .5, 300, 1300, 70, swell); yield* hit(d, sr, .15, 1, [[190, .07, 1], [420, .04, .7]], { soft: .003, len: .006, cut: 1200 }); level(d, .07); }),
    /* at the counter: pills under a glass, the powder, wine, wine going round, the tap */
    crush: () => times(7, .36, function* (d, n, sr) { for (let i = 0; i < 11; i++) yield* hit(d, sr, rnd(0, .24), rnd(.2, 1) ** 2, [[rnd(600, 1500), .006, 1], [260, .02, .5]], { soft: .001, len: .003, cut: 1900 }); yield* brush(d, sr, 0, .28, .4, 200, 1200, 160, swell); level(d, .03); }),
    powder: () => times(5, .35, function* (d, n, sr) { yield* brush(d, sr, 0, rnd(.22, .3), 1, 900, 2300, 260, swell); level(d, .009); }),
    wine: () => times(6, .55, function* (d, n, sr) { yield* brush(d, sr, 0, .5, .5, 260, 1300, 110, swell); for (let t = rnd(0, .06); t < .44; t += rnd(.07, .12)) yield* hit(d, sr, t, rnd(.4, 1), [[rnd(260, 480), .035, 1], [rnd(560, 760), .02, .4]], { soft: .006, len: .004, cut: 1300 }); level(d, .028); }),
    swirl: () => times(5, .6, function* (d, n, sr) { yield* brush(d, sr, 0, .56, 1, 220, 850, 34, swell); level(d, .017); }),
    water: () => times(4, 1.5, function* (d, n, sr) { yield* brush(d, sr, 0, 1.48, 1, 240, 1500, 300, u => Math.min(1, u * 8, (1 - u) * 8)); yield* brush(d, sr, 0, 1.48, .5, 120, 420, 60, u => Math.min(1, u * 8, (1 - u) * 8)); level(d, .032); }),
    tap: () => times(3, .3, function* (d, n, sr) { yield* slip(d, sr, 0, .1, .6, () => 90, [[720, 8, 1]], swell); yield* hit(d, sr, .1, 1, [[330, .05, 1], [820, .03, .5]], { soft: .002, len: .004, cut: 1500 }); level(d, .03); }),
    /* her hand, flat on the door */
    palm: () => times(3, .7, function* (d, n, sr) { yield* hit(d, sr, .002, 1, [[86, .16, 1], [142, .1, .8], [260, .05, .5]], { soft: .006, len: .02, cut: 700 }); yield* hit(d, sr, .004, .5, WOOD, { soft: .003, len: .01, cut: 1300 }); level(d, .11); })
  }; });
})(typeof globalThis !== 'undefined' ? globalThis : this);
