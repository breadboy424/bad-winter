/* KEEP IT DOWN :: unpack.js : the other half of tools/enc.js. A small inflate, so nothing depends on how a browser reads a picture */
(function () {
  const KD = globalThis.KD, LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  const tree = len => { const c = new Uint16Array(16), at = new Uint16Array(16), s = new Uint16Array(len.length); for (const l of len) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) at[i] = at[i - 1] + c[i - 1]; len.forEach((l, i) => { if (l) s[at[l]++] = i; }); return [c, s]; };
  function inflate(src, size) {
    const out = new Uint8Array(size); let p = 0, bit = 0, buf = 0, n = 0, end = 0; const bits = k => { while (n < k) { buf |= src[p++] << n; n += 8; } const v = buf & (1 << k) - 1; buf >>>= k; n -= k; return v; };
    const sym = ([c, s]) => { let code = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const k = c[l]; if (code - k < first) return s[i + code - first]; i += k; first = first + k << 1; code <<= 1; } throw Error('bad frame'); };
    while (!end) { end = bits(1); const type = bits(2); if (type === 0) { buf = n = 0; const len = src[p] | src[p + 1] << 8; p += 4; out.set(src.subarray(p, p + len), bit); p += len; bit += len; continue; }
      let L, D; if (type === 1) { L = tree(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)); D = tree(Array(30).fill(5)); } else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = Array(19).fill(0); for (let i = 0; i < hc; i++) cl[ORD[i]] = bits(3); const T = tree(cl), len = []; while (len.length < hl + hd) { const s = sym(T); if (s < 16) len.push(s); else { const v = s === 16 ? len[len.length - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) len.push(v); } } L = tree(len.slice(0, hl)); D = tree(len.slice(hl)); }
      for (;;) { const s = sym(L); if (s < 256) out[bit++] = s; else if (s === 256) break; else { const len = LB[s - 257] + bits(LX[s - 257]), q = sym(D), dist = DB[q] + bits(DX[q]); for (let i = 0; i < len; i++, bit++) out[bit] = out[bit - dist]; } }
    } return out;
  }
  const have = new Map();
  /* KD.frame('d0_soft.o') -> {w, h, d}. Unpacked when first wanted; the last couple of dozen are kept */
  KD.frame = name => {
    let f = have.get(name); if (f) { have.delete(name); have.set(name, f); return f; } const a = KD.FRAMES[name]; if (!a) return null;
    const [w, h, back, b64] = a, s = atob(b64), z = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) z[i] = s.charCodeAt(i); const raw = inflate(z, w * h >> 1), d = new Uint8Array(w * h), dot = name.indexOf('.'), base = dot > 0 ? KD.frame(name.slice(0, dot)).d : null;
    for (let i = 0; i < raw.length; i++) { d[i * 2] = raw[i] & 7; d[i * 2 + 1] = raw[i] >> 4; } if (base) for (let i = 0; i < d.length; i++) d[i] ^= base[i] & 7; else if (back) for (let i = back * w; i < d.length; i++) d[i] ^= d[i - back * w]; for (let i = 0; i < d.length; i++) if (d[i] === 7) d[i] = 255;
    f = { w, h, d }; have.set(name, f); if (have.size > 30) have.delete(have.keys().next().value); return f;
  };
})();
