/* indexed PNG writer, for looking at the art without a browser */
const zlib = require('zlib');
module.exports = (KD, w, h, idx, scale = 1) => {
  const raw = Buffer.alloc((w * scale + 1) * h * scale);
  for (let y = 0; y < h * scale; y++) for (let x = 0; x < w * scale; x++) { const c = idx[(y / scale | 0) * w + (x / scale | 0)]; raw[y * (w * scale + 1) + 1 + x] = c === 255 ? 6 : c; }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), 4 + b.length); return o; };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w * scale, 0); hd.writeUInt32BE(h * scale, 4); hd[8] = 8; hd[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('PLTE', Buffer.from([...KD.RGB.flat(), 40, 60, 90])), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
