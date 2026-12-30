/* HOME BY TEN :: snd_ending.js : the man next door, a cheap lock, and washing one plate */
(HBT.MORE = HBT.MORE || []).push(H => ({
  /* somebody's cough, through a wall */
  e_cough: () => H.times(4, 1.5, function* (d, n, sr) { let t = .02; for (let i = 0, k = 2 + (H.rnd(0, 2) | 0); i < k; i++) { yield* H.brush(d, sr, t, H.rnd(.16, .24), 1, 170, 520, 60, u => Math.min(1, u * 14) * (1 - u) ** 1.6); yield* H.slip(d, sr, t + .02, .16, .5, u => 118 - 34 * u, [[240, 5, 1], [430, 6, .5]], u => Math.min(1, u * 8) * (1 - u)); t += H.rnd(.27, .4); } H.level(d, .04); }),
  /* a small bolt in two loops of wire */
  e_rod: () => H.times(4, .4, function* (d, n, sr) { yield* H.slip(d, sr, 0, .14, .8, u => 70 + 40 * u, [[620, 6, 1], [1150, 8, .4]], H.swell); yield* H.hit(d, sr, .15, .9, H.METAL, { soft: .003, len: .02, cut: 1900 }); H.level(d, .045); }),
  /* a cloth going round on china */
  e_wash: () => H.times(5, .5, function* (d, n, sr) { yield* H.brush(d, sr, 0, H.rnd(.3, .45), 1, 420, 1500, 90, H.swell); yield* H.slip(d, sr, .05, .25, .25, u => 150 + 60 * u, [[820, 9, 1]], H.swell); H.level(d, .03); }),
  /* a tape going past the heads the wrong way */
  e_back: () => H.times(3, 1.3, function* (d, n, sr) { yield* H.brush(d, sr, 0, 1.25, .8, 500, 1900, 150, u => Math.min(1, u * 10, (1 - u) * 6)); yield* H.slip(d, sr, 0, 1.25, .6, u => 60 + 50 * u, [[330, 8, 1], [700, 9, .4]], u => Math.min(1, u * 10, (1 - u) * 6)); H.level(d, .035); })
}));
