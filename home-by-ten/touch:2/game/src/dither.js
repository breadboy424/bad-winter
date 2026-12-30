/* HOME BY TEN :: dither.js : six colours, and tone cut into dots of them. The same rules the pictures were made with */
(function (root) {
  const G = root.HBT = root.HBT || {}, PAL = ['#090c14', '#e6d6d3', '#1c263b', '#43546e', '#b84a62', '#e0245e'], LUM = [0, 1, .16, .4, .43, .5], RAMP = [[0, 2, 3, 1], [0, 4, 5], [0, 2, 4, 1], [0, 2], [0, 4, 5, 1], [2, 4, 1]];
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), CL = [12, 5, 6, 13, 4, 0, 1, 7, 11, 3, 2, 8, 15, 10, 9, 14].map(v => (v + .5) / 16);
  /* every answer worked out beforehand: [ramp][tone 0..63][place in the 8 by 8 pattern] */
  const table = th => { const o = new Uint8Array(6 * 64 * 64); for (let r = 0; r < 6; r++) for (let l = 0; l < 64; l++) for (let k = 0; k < 64; k++) { const v = l / 63, R = RAMP[r]; let i = 0; while (i < R.length - 2 && v > LUM[R[i + 1]]) i++; const a = LUM[R[i]], b = LUM[R[i + 1]], f = (Math.min(1, Math.max(0, (v - a) / (b - a))) - .08) / .84; o[(r * 64 + l) * 64 + k] = f > th(k & 7, k >> 3) ? R[i + 1] : R[i]; } return o; };
  G.PAL = PAL; G.RGB = PAL.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))); G.LUM = LUM; G.grain = (x, y) => B4[(y & 3) * 4 + (x & 3)]; G.dots = (x, y) => { const v = CL[(y & 3) * 4 + (x & 3)]; return ((x >> 2) + (y >> 2)) & 1 ? v : 1 - v; }; G.FINE = table(G.grain); G.COARSE = table(G.dots);
  if (typeof module !== 'undefined') module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
