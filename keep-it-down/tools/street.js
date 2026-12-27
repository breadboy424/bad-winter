/* the last picture of WALK OUT: the house from across the road, with the door open */
module.exports = KD => {
  const { T, C, hash, vnoise, clamp } = KD, { P, D, B, S, V } = KD.R, W = 640, H = 270, s = new KD.Surface(W, H), X0 = 170, X1 = 470;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s.px(x, y, y < 190 ? T(clamp(.1 + y / 900 + (vnoise(x * .01, y * .03, 2) - .5) * .14), D) : T(clamp(.42 - (y - 190) / 300 + (vnoise(x * .05, y * .2, 5) - .5) * .3), D));
  for (const [a, b, h] of [[-20, 130, 70], [512, 660, 62]]) { s.rect(a, 188 - h, b - a, h, T(.16, D)); s.poly([[a - 10, 188 - h], [(a + b) / 2, 188 - h - 34], [b + 10, 188 - h]], C(0)); s.rect(a + 40, 188 - h + 22, 22, 16, C(3)); s.rect(a + 50, 188 - h + 22, 2, 16, C(0)); }
  s.poly([[X0 - 18, 96], [X0 + 70, 34], [X1 - 70, 34], [X1 + 18, 96]], (x, y) => T(clamp(.3 + ((y >> 2) & 1) * .16 + (hash(x >> 3, y >> 2, 3) - .5) * .2), D)); s.rect(X0 - 18, 95, X1 - X0 + 36, 4, C(0)); s.rect(X0, 99, X1 - X0, 93, (x, y) => T(clamp(.4 + (y % 7 === 0 ? -.3 : 0) - Math.abs(x - 330) / 700), V)); s.rect(400, 14, 20, 40, T(.4, D));
  const win = (x, y, w, h, t, r) => { s.rect(x - 3, y - 3, w + 6, h + 6, C(0)); s.rect(x, y, w, h, (a, b) => T(clamp(t + .12 * Math.sin(a * .7)), r)); s.rect(x + (w >> 1), y, 2, h, C(0)); s.rect(x - 4, y + h + 3, w + 8, 2, C(1)); }; win(196, 118, 52, 34, .74, S); win(404, 118, 40, 34, .5, B); 
  /* the door */ s.rect(306, 110, 36, 82, C(0)); s.rect(309, 113, 30, 79, (x, y) => T(clamp(.92 - (y - 113) / 400), S)); s.rect(318, 124, 12, 40, T(.62, P)); s.poly([[306, 112], [290, 118], [290, 200], [306, 192]], T(.3, V)); s.path([[306, 112], [290, 118], [290, 200], [306, 192]], C(0)); s.rect(293, 158, 3, 4, C(1)); s.rect(300, 192, 48, 5, C(1)); s.rect(296, 197, 56, 5, T(.5, B));
  for (let y = 202; y < H; y++) for (let x = 0; x < W; x++) { const u = (y - 202) / 68, a = 306 - u * 60, b = 342 + u * 60; if (x > a && x < b) s.px(x, y, T(clamp(.86 - u * .6 - Math.abs(x - 324) / 300 + (vnoise(x * .2, y * .3, 8) - .5) * .2), S)); } s.rect(0, 236, W, 3, (x, y) => x > 262 && x < 386 ? C(1) : T(.5, D)); s.rect(0, 239, W, 2, C(0));
  s.rect(548, 60, 4, 180, C(0)); s.rect(520, 58, 32, 4, C(0)); s.rect(516, 60, 14, 5, C(1));
  return s.resolve();
};
