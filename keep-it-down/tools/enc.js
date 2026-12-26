/* frames -> text. Two pixels a byte, each row stored as its difference from the row the dither repeats on, deflated, base85-free base64.
   A mouth or a blink is stored as its difference from the shot it belongs to, so it costs almost nothing. */
const zlib = require('zlib');
module.exports = (d, w, h, base) => {
  let best = null; for (const back of base ? [0] : [0, 4, 8]) { const o = Buffer.alloc((w >> 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x += 2) { const p = i => { const k = y * w + x + i, v = d[k] & 7, u = base ? base[k] & 7 : y >= back && back ? d[k - back * w] & 7 : 0; return v ^ u; }; o[(y * w + x) >> 1] = p(0) | p(1) << 4; } const z = zlib.deflateRawSync(o, { level: 9, memLevel: 9 }); if (!best || z.length < best[1].length) best = [back, z]; }
  return [w, h, best[0], best[1].toString('base64')];
};
