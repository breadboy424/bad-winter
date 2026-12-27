/* KEEP IT DOWN :: bust.js
   How BAD WINTER draws Mara (../src/mara.js), with the person taken out of it. Same pixel size, same 200 high drawing, same
   order: hair behind, neck and clothes, face, hair in front, one pass round the outline. The face is lit hard from one side in
   flat steps with dither only where two steps meet; eyes, brows, mouth, folds and every lock of hair are then placed on top.
   busts/*.js say who it is. A person: { stage[4], expr, left(g), right(g), depth, lumps(g), nose, eyes, brows, lips, folds, wear, behind, body, hair } */
(function () {
  const KD = globalThis.KD, { T, C, hash, vnoise, clamp, lerp, smooth, Surface, CLEAR } = KD, { P, B, V, S, F, M } = KD.R;
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const BLACK = 0, BONE = 1, SAGE = 2, MUST = 3, SCAB = 4, RED = 5, W = 260, H = 200, FW = 210, FH = 214, OX = 98, OY = 90;

  function spl(tab, t) {
    const n = tab.length; if (t <= tab[0][0]) return tab[0][1]; if (t >= tab[n - 1][0]) return tab[n - 1][1];
    let i = 0; while (tab[i + 1][0] < t) i++; const a = tab[Math.max(0, i - 1)], b = tab[i], c = tab[i + 1], d = tab[Math.min(n - 1, i + 2)], h = c[0] - b[0], u = (t - b[0]) / h;
    const m0 = (c[1] - a[1]) / (c[0] - a[0] || 1) * h, m1 = (d[1] - b[1]) / (d[0] - b[0] || 1) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[1] + (u3 - u2) * m1;
  }
  /* a smooth curve as points about `step` apart: x, y, how far along, and the normal */
  function sample(pts, step = 1) {
    const out = [], at = i => pts[clamp(i, 0, pts.length - 1)], n = pts.length - 1;
    for (let s = 0; s < n; s++) {
      const a = at(s - 1), b = at(s), c = at(s + 1), d = at(s + 2), k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let q = s ? 1 : 0; q <= k; q++) { const t = q / k, t2 = t * t, t3 = t2 * t, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); out.push([f(0), f(1), (s + t) / n]); }
    }
    for (let i = 0; i < out.length; i++) { const p = out[Math.max(0, i - 1)], q = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; out[i].push(-(q[1] - p[1]) / l, (q[0] - p[0]) / l); }
    return out;
  }
  const skin = t => t < .5 ? T(t * 2, V) : T(t, S), raw = t => t < .5 ? T(t * 2 * .66, M) : T(t, F);
  /* onto the four flat steps, so that dither stays at the seams; k = how hard */
  const flat = (t, k = .8) => { let u = t < .5 ? t * 4 : 2 + (t - .5) * 2; const n = Math.floor(u), f = u - n; u = n + lerp(f, smooth(.28, .72, f), k); return u < 2 ? u / 4 : .5 + (u - 2) / 2; };

  /* ------------------------------------------------------------- the skull */
  function plate(p, d) {
    p.plates = p.plates || []; if (p.plates[d]) return p.plates[d];
    const g = p.stage[d].gaunt, left = p.left(g, d), right = p.right(g, d), depth = p.depth, N = Object.assign({ tip: 20, h: 13.5, w: 7.2, root: 4.6, lean: -4, bump: 0 }, p.nose), y0 = left[0][0], y1 = left[left.length - 1][0], G = p.lumps(g, d);
    const Z = new Float32Array(FW * FH), IN = new Uint8Array(FW * FH), XL = [], XR = [], ID = new Uint8Array(FW * FH), BL = p.blobs ? p.blobs(d) : [], m = -4; for (const q of G) q.push(Math.cos(q[5] || 0), Math.sin(q[5] || 0));
    for (let j = 0; j < FH; j++) {
      const y = j - OY, xl = spl(left, y), xr = spl(right, y), dp = spl(depth, y); XL.push(xl); XR.push(xr); if (y < y0 || y > y1) continue;
      for (let i = 0; i < FW; i++) {
        const x = i - OX; if (x < xl - .5 || x > xr + .5) continue;
        const u = x < m ? (m - x) / (m - xl + 1) : (x - m) / (xr - m + 1); let z = dp * Math.pow(Math.max(0, 1 - Math.pow(u, 2.3)), .5);
        for (const q of G) { const dx = x - q[0], dy = y - q[1], a = dx * q[6] + dy * q[7], b = dy * q[6] - dx * q[7], e = a * a / (q[2] * q[2]) + b * b / (q[3] * q[3]); if (e < 5) z += q[4] * Math.exp(-e); }
        if (y > -14 && y < N.tip + 8) {                      // nose: a wedge that grows to the tip and is cut off underneath
          const k = clamp((y + 12) / (N.tip + 12)), ax = lerp(-4.5, -4.5 + N.lean, k), hgt = lerp(1.5, N.h, k * k * .55 + k * .45) + N.bump * Math.exp(-(((k - .42) / .13) ** 2)), half = lerp(N.root, N.w, k), un = Math.abs(x - ax) / half;
          z += hgt * (y > N.tip ? Math.max(0, 1 - ((y - N.tip) / 7) ** 2) : 1) * Math.exp(-Math.pow(un, 2.4) * 1.15);
          const w1 = Math.hypot((x - ax + N.w * .78) / 3.4, (y - N.tip - 1) / 4), w2 = Math.hypot((x - ax - N.w * 1.2) / 4, (y - N.tip - 1) / 4.4); z += 3 * Math.exp(-w1 * w1) + 4.2 * Math.exp(-w2 * w2);
        }
        Z[j * FW + i] = z; IN[j * FW + i] = 1;
      }
    }
    /* swellings and sacks: [x, y, rx, ry, how far out, where it is rooted, how much it hangs, turn]. They push the outline of the head out, and throw shadows */
    BL.forEach((q, n) => { const [cx, cy, rx, ry, hg, base = 24, hang = 0, rot = 0] = q, cs = Math.cos(rot), sn = Math.sin(rot), r = Math.max(rx, ry) + 3; for (let j = Math.max(1, Math.floor(cy - r + OY)); j <= Math.min(FH - 2, cy + r + OY); j++) for (let i = Math.max(1, Math.floor(cx - r + OX)); i <= Math.min(FW - 2, cx + r + OX); i++) {
      const dx = i - OX - cx, dy = j - OY - cy, a = dx * cs + dy * sn, b = (dy * cs - dx * sn) / ry, w = rx * (1 - hang * .55 * clamp((1 - b) / 2) + hang * .1 * b), e = (a / w) ** 2 + b * b; if (e >= 1) continue; const k = j * FW + i, z = base + hg * Math.pow(1 - e, .5) + 1.1 * (vnoise(i * .12, j * .12, n + 3) - .5); if (!IN[k]) { Z[k] = z; IN[k] = 1; ID[k] = n + 1; continue; } const m = Math.max(0, 9 - Math.abs(z - Z[k])) / 9; if (z > Z[k]) { Z[k] = z; ID[k] = n + 1; } Z[k] += m * m * 9 / 4; } });
    /* light: hard, from the upper left, with real cast shadows */
    const lx = -.52, ly = -.47, lz = .71, TN = new Float32Array(FW * FH), hy = Math.hypot(lx, ly), sl = lz / hy, ux = lx / hy, uy = ly / hy;
    for (let j = 1; j < FH - 1; j++) for (let i = 1; i < FW - 1; i++) {
      const k = j * FW + i; if (!IN[k]) continue; const zz = (q, o) => IN[q] ? Z[q] : Z[k] + o, gx = (zz(k + 1, -3) - zz(k - 1, -3)) / 2, gy = (zz(k + FW, -3) - zz(k - FW, -3)) / 2, l = Math.sqrt(gx * gx + gy * gy + 1); let nl = (-gx * lx - gy * ly + lz) / l, occ = 0;
      for (let q = 2; q < 26; q++) { const a = Math.round(i + ux * q), b = Math.round(j + uy * q); if (a < 0 || b < 0) break; const w = b * FW + a; if (!IN[w]) break; occ = Math.max(occ, Z[w] - Z[k] - q * sl); }
      nl = Math.max(0, nl) * (1 - .62 * smooth(.3, 3.4, occ)); TN[k] = clamp(.13 + .17 * clamp(gx / 3) + .05 * clamp(gy) + smooth(.12, 1.02, nl) * .86);
    }
    for (let r = 0; r < 2; r++) { const o = TN.slice(); for (let j = 1; j < FH - 1; j++) for (let i = 1; i < FW - 1; i++) { const k = j * FW + i; if (!IN[k]) continue; let a = o[k] * 4, n = 4; for (const [q, w] of [[1, 2], [-1, 2], [FW, 2], [-FW, 2], [FW + 1, 1], [FW - 1, 1], [1 - FW, 1], [-1 - FW, 1]]) if (IN[k + q]) { a += o[k + q] * w; n += w; } TN[k] = a / n; } }
    return p.plates[d] = { IN, TN, XL, XR, ID, Z, y0, y1, swell: BL.length };
  }

  /* ------------------------------------------------------------------ face */
  function eye(s, o) {                                         // side -1 far and lit, +1 near and in shadow
    const { cx, cy, w, side, open, lo, gx, gy, pup, red, r, slant, sag, bag } = o, x0 = cx - (w >> 1), n = w, up = [], dn = [], Hh = o.H, Ll = o.L;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), t = side < 0 ? 1 - q : q, base = cy + lerp(1.4, -.6 + slant, t), a = Math.pow(Math.sin(Math.PI * Math.pow(t, .8)), .72), b = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.25)), .85);
      let u = a * Hh * open - sag * smooth(.2, .9, t) * 2; if (open <= .05) u = -b * Ll * .8; up.push(Math.round(base - u)); dn.push(Math.max(up[i], Math.round(base + b * Ll * lo)));
    }
    const ix = cx + gx * .9, iy = cy - 1.2 + gy, shut = open <= .05;
    for (let i = 0; i < n; i++) {
      const x = x0 + i, q = i / (n - 1), t = side < 0 ? 1 - q : q;
      if (!shut) for (let y = up[i]; y <= dn[i]; y++) {
        const dx = x - ix, dy = y - iy, e = Math.sqrt(dx * dx + dy * dy); let p;
        if (e < 1.5 * pup + .35) p = BLACK; else if (e < r - .9) p = dy > -.6 ? MUST : dy < -2 ? BLACK : SAGE; else if (e < r + .15) p = BLACK;
        else { const dep = y - up[i]; p = dep < 1 ? BLACK : dep < 2 ? MUST : BONE; if (t > .84 || (side > 0 && t < .1)) p = MUST; if (red > 1 && dep > 1 && hash(x, y, 5) < .17) p = RED; if (red === 1 && dep > 1 && (t < .2 || t > .84)) p = SCAB; } s.px(x, y, C(p));
      }
      const th = shut ? (t > .25 && t < .97 ? 2 : 1) : t > .35 ? 2 : 1; for (let k = 0; k < th; k++) s.px(x, up[i] - k, C(BLACK));
      if (!shut) { if (red > 1 || (red === 1 && t < .7)) s.px(x, dn[i] + 1, C(red > 1 && t > .1 ? RED : SCAB)); else s.px(x, dn[i] + 1, C(t > .62 ? SAGE : MUST)); } else if (red) s.px(x, up[i] + 1, C(SCAB));
      if (t > .08 && t < .96) { const cr = Math.round(cy - lerp(Hh * .86, Hh * (o.hood || 1.32), Math.sin(Math.PI * t)) - (open > 1 ? 1 : 0) + (sag ? 2 * t * sag : 0)); if (cr < up[i] - 1) { s.px(x, cr, C(side < 0 && t < .75 ? MUST : BLACK)); if (o.heavy && t > .3) s.px(x, cr + 1, C(BLACK)); } }
    }
    if (!shut) { const hx = Math.round(ix - 1.1), c = hx - x0, hy = Math.max(Math.round(iy - 1), up[clamp(c, 0, n - 1)] + 1); if (c >= 0 && c < n && hy > up[c] && hy <= dn[c]) { s.px(hx, hy, C(BONE)); if (red < 2 && side > 0) s.px(hx, hy + 1, C(BONE)); } s.px(side < 0 ? x0 + n - 1 : x0, up[side < 0 ? n - 1 : 0] + 1, C(SCAB)); }
    if (o.lash) { const oi = side < 0 ? 0 : n - 1, ox = x0 + oi; s.px(ox + side, up[oi] - (shut ? -1 : 1), C(BLACK)); s.px(ox + side * 2, up[oi] - (shut ? -2 : 2), C(BLACK)); if (shut) for (let k = 3; k < n - 2; k += 3) s.px(x0 + k, up[k] + 1 + (k & 1), C(BLACK)); }
  }
  /* o.w thick at the nose, o.grey = how many of the hairs have gone */
  function brow(s, side, pts, dy, o, seed) {
    /* hairs, not a shape: they stand up at the nose, lie down along the bone and thin out at the end */
    const c0 = sample(pts.map((p, i) => [p[0], p[1] + dy[i]]), 1);
    for (const [x, y, t] of c0) { const w = (t < .12 ? lerp(.55, 1, t / .12) : lerp(1, .35, Math.pow((t - .12) / .88, 1.4))) * o.w; for (let k = 0; k < 3; k++) { const h = hash(Math.round(x * 2), k, seed), u = (k / 2 - .5) * w + (h - .5), up = lerp(1.6, .2, smooth(0, .45, t)), len = 2 + h * 1.6; if (hash(Math.round(x * 3), k + 5, seed) > lerp(.9, .62, t)) continue; const g = o.grey && hash(Math.round(x), k + 9, seed) < o.grey, col = g ? (side < 0 ? SAGE : MUST) : k === 0 && t > .2 ? SAGE : BLACK; for (let q = 0; q < len; q++) s.px(x + side * q, y + u - up * q * .5 + q * smooth(.6, 1, t) * .4, C(col)); } }
  }
  function mouth(s, e, A, p) {
    const { d, open } = A, K = Object.assign({ x0: -17, x1: 8, y: 37, up: 3.9, low: 4.6, a: MUST, b: SAGE, split: 0, pull: 0 }, p.lips(d, e)), sq = open === 2 ? 2 : 0, xl = Math.round(K.x0 + e.dx - e.w / 2 + sq), xr = Math.round(K.x1 + e.dx + e.w / 2 - sq), n = xr - xl, cy = K.y, gap = [0, 2.4, 6][open] + (K.ajar || 0);
    for (let x = xl; x <= xr; x++) {
      const t = (x - xl) / n, a = Math.sin(Math.PI * t), bell = Math.pow(a, .7), mid = cy + lerp(e.cl + K.pull, e.cr - K.pull * .4, t) * (1 - bell * .9) + e.bow * bell + .5 * Math.exp(-(((t - .47) / .1) ** 2)), cup = Math.exp(-(((t - .42) / .07) ** 2)) * 1.1;
      const top = mid - (bell * K.up - cup) * lerp(.35, 1, e.lip), ln = Math.round(mid), ob = Math.round(mid + gap * bell), bot = ob + bell * K.low * lerp(.4, 1, e.lip);
      if (!K.noTop) for (let y = Math.round(top); y < ln; y++) s.px(x, y, C(t < .62 ? K.a : K.b)); for (let y = ln; y <= ob; y++) s.px(x, y, C(BLACK)); if (gap > 3 && t > .22 && t < .74) { s.px(x, ln + 1, C(d >= 2 ? MUST : BONE)); }
      for (let y = ob + 1; y <= Math.round(bot); y++) { const v = (y - ob) / (bot - ob + .01), lit = d >= 2 ? t > .2 && t < .44 && v > .45 && v < .72 : t > .17 && t < .48 && v > .38 && v < .85; s.px(x, y, C(lit ? BONE : t < .7 ? K.a : K.b)); }
      if (t > .25 && t < .85) { s.px(x, Math.round(bot) + 1, T(.12, S)); if (t > .45) s.px(x, Math.round(bot) + 2, T(.35, S)); }
    }
    const yl = Math.round(cy + e.cl + K.pull), yr = Math.round(cy + e.cr - K.pull * .4); s.px(xl - 1, yl, C(SAGE)); s.px(xr + 1, yr, C(BLACK)); s.px(xr + 2, yr + 1, C(SAGE));
    const b = Math.round(cy + gap + 1); if (K.split) { for (const [x, l] of [[-11, 2], [-6, 4], [0, 3]].slice(0, K.split + 1)) s.line(x, b, x + (x > -7 ? 1 : 0), b + l - 1, C(SCAB)); if (K.split > 1) { s.sprite(['.rr.', 'rkkr', '.krr'], xr - 8, b + 1, { r: C(SCAB), k: C(BLACK) }); s.px(-6, b, C(RED)); s.px(-6, b + 1, C(RED)); } }
    return { xl, xr, yl, yr, b };
  }
  /* tones pulled down under the eyes, blood close to the skin, then every line on top */
  function face(A, p) {
    const { d, e } = A, pl = plate(p, d), st = p.stage[d], s = new Surface(FW, FH), { TN, IN } = pl, N = Object.assign({ tip: 20, w: 7.2, lean: -4 }, p.nose);
    const L = { d, e, A, pl, ox: OX, oy: OY, px: (x, y, q) => s.px(x + OX, y + OY, q), line: (a, b, c, f, q, w) => s.line(a + OX, b + OY, c + OX, f + OY, q, w), sprite: (r, x, y, l, f) => s.sprite(r, x + OX, y + OY, l, f), curve: (q, c, w = 1) => s.curve(q.map(v => [v[0] + OX, v[1] + OY]), c, w), poly: (q, c) => s.poly(q.map(v => [v[0] + OX, v[1] + OY]), typeof c === 'function' ? (x, y) => c(x - OX, y - OY) : c), s };
    const cut = new Float32Array(FW * FH);
    /* wrinkles and folds are dips in the light, soft on the far side and sharp on the near one, not lines */
    if (p.folds) {
      const deep = { [BLACK]: .34, [SAGE]: .2, [MUST]: .15, [SCAB]: 0, [RED]: 0 }, groove = (pts, q, w = 1) => { const c = q && q.c !== undefined ? q.c : MUST; if (c === SCAB || c === RED) return; const a = deep[c] || .15, n = sample(pts, .7); for (const [x, y, t] of n) { const f = a * Math.sin(Math.PI * clamp(t * .88 + .08)); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const X = Math.round(x + OX + i), Y = Math.round(y + OY + j); if (X < 0 || Y < 0 || X >= FW || Y >= FH) continue; const e = Math.hypot(i, j) / (1.1 + w * .5), v = -f * Math.exp(-e * e), k = Y * FW + X; if (v < cut[k]) cut[k] = v; } } };
      p.folds(Object.assign({}, L, { curve: groove, line: (a, b, c, f, q, w) => groove([[a, b], [c, f]], q, w), px: () => 0 }), d, e, { BLACK, BONE, SAGE, MUST, SCAB, RED });
    }
    const E = p.eyes, soak = p.soak || (() => 0), hard = [.62, .62, .55, .6][d];
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const k = j * FW + i; if (!IN[k]) continue; const x = i - OX, y = j - OY; let t = TN[k] * st.gain + cut[k], bag = 0;
      if (d >= 2) t -= .12 * (vnoise(x * .16, y * .16, 9) - .35) * (d === 2 ? 1.6 : 1);
      E.forEach((q, n) => { const dx = (x - q.cx - (n ? 1 : -1)) / (q.w * .6), dy = (y - 8.5 - n) / 5.7, v = dx * dx + dy * dy; if (v < 1.5) bag = 1; if (v < 1) t -= st.bag * .62 * (1 - v); });
      if (pl.ID[k]) { const q = vnoise(x * .11, y * .11, 51) * .6 + vnoise(x * .34, y * .34, 52) * .4; t -= .34 * smooth(.42, .72, q) + (hash(i, j, 53) < .035 ? .24 : 0); } t -= .2 * smooth(24, 38, x - Math.abs(y - 6) * .12) * (t < .45 ? 1 : 0); if (p.shade) t = p.shade(x, y, t, d);
      const w = bag ? 0 : soak(x, y, d); if (w && !p.flush) t -= .08; t = flat(clamp(t + [.07, .09, .06, .055][d] * (t < .4 ? 1 : 0)), hard); s.px(i, j, p.flush ? (w > BAY[(j & 3) * 4 + (i & 3)] && t > .42 ? C(SCAB) : skin(t)) : w ? raw(t) : skin(t));
    }
    if (!pl.swell) for (let y = Math.max(-20, pl.y0); y < pl.y1; y++) L.px(Math.round(pl.XL[y + OY]), y, C(BLACK));
    else for (let j = OY - 20; j < FH - 1; j++) for (let i = 1; i < FW - 1; i++) { const k = j * FW + i; if (!IN[k]) continue; const q = pl.ID[k]; if (!IN[k - 1] || (!IN[k + FW] && j > OY + 20)) s.px(i, j, C(BLACK)); else for (const n of [k + 1, k + FW, k - 1]) if (IN[n] && pl.ID[n] !== q && pl.Z[n] - pl.Z[k] > 1.6) { s.px(i, j, C(BLACK)); break; } }
    const ax = Math.round(-4.5 + N.lean), nt = N.tip, nw = Math.round(N.w); for (const [x, w] of [[ax - nw * .5, 1.8], [ax + nw * .62, 2.6]]) for (let k = -w; k <= w; k++) { const y = nt + 3 + Math.abs(k) * .35; L.px(x + k, y, C(BLACK)); if (Math.abs(k) < w * .6) L.px(x + k, y - 1, C(BLACK)); }
    L.curve([[ax + nw + 1, nt + 3], [ax + nw + 3.4, nt], [ax + nw + 2.4, nt - 4]], C(SAGE)); L.curve([[ax - nw * .2, nt + 5], [ax + nw * .4, nt + 6]], C(MUST));
    if (p.skin) p.skin(L, d, e, { BLACK, BONE, SAGE, MUST, SCAB, RED });
    const fur = e.furrow || 0; if (fur) { L.line(-7, -14, -8, -7, C(BLACK)); if (fur > 1) { L.line(-4, -15, -4, -7, C(d ? BLACK : MUST)); L.line(-9, -4, -5, -5, C(BLACK)); } }
    const lip = p.mute && p.mute(d) ? { xl: -14, xr: 8, yl: 38, yr: 38, b: 40 } : mouth(L, e, A, p), lid = (p.lids || (() => [1, 1]))(d, e);
    E.forEach((q, n) => { const side = n ? 1 : -1, own = p.eyeAt ? p.eyeAt(d, n) : 0; if (own && own.none) return; eye(L, Object.assign({ side, cy: 1, open: A.shut ? 0 : (n ? e.oR : e.oL) * lid[n], lo: e.lo, gx: e.gx * (n ? 1 : .8), gy: e.gy, pup: e.pup, red: (p.red || [0, 0, 1, 2])[d], bag: d, slant: 0, sag: 0, lash: 1 }, q, own)); });
    const lift = (p.browAt || (() => [[0, 0, 0, 0], [0, 0, 0, 0]]))(d); [e.bL, e.bR].forEach((b, n) => brow(L, n ? 1 : -1, (p.browsAt ? p.browsAt(d) : p.brows)[n], b.map((v, i) => v + lift[n][i]), Object.assign({ w: 3.2 }, p.hairs), n + 1));
    if (p.wear) p.wear(L, d, e, lip); return d && p.ruin ? p.ruin(L, d, e, A, RU) || s : s;
  }

  /* ------------------------------------------------------------------ hair */
  const dot = (s, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; s.hard[i] = c; s.ramp[i] = P; };
  /* one lock: black tapered body, strands inside it catching light in the sheen band */
  function lock(s, pts, w0, o = {}) {
    const c = sample(pts, .55), seed = o.seed || 1, n = o.n === undefined ? Math.max(1, Math.round(w0 / 2.6)) : o.n, a = o.sheen ? o.sheen[0] : .2, b = o.sheen ? o.sheen[1] : .45, dim = o.dim || 0;
    const wd = t => w0 * (o.root === undefined ? smooth(-.35, .3, t) : lerp(o.root, 1, smooth(0, .4, t))) * Math.pow(1 - t, o.tip || .55);
    for (const [x, y, t] of c) { const r = Math.max(.5, wd(t) / 2), q = Math.ceil(r); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= r * r + .3) dot(s, x + i, y + j, BLACK); }
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? -.3 : lerp(-.82, .7, k / (n - 1)), h1 = hash(seed, k, 1), ph = hash(seed, k, 2) * .12, lit = o.lit === undefined ? .5 : o.lit;
      for (const [x, y, t, nx, ny] of c) { const w = wd(t) / 2; if (w < .8) continue; let col = -1; if (t > a + ph && t < b + ph * 1.6 && h1 < lit) col = dim ? MUST : BONE; else if (t > a - .1 && t < b + .28 + ph && h1 < lit + .35) col = dim > 1 ? SAGE : MUST; else if ((h1 > .55 || (o.fill && t < a)) && t < .9) col = o.fill && t < a && h1 < .45 ? MUST : SAGE; if (col >= 0) dot(s, x - nx * u * w, y - ny * u * w, col); }
    }
  }

  /* where hair starts. Not an edge: skin shows between the roots, single hairs start a little in front of the rest, and they lean the way it is combed.
     edge: along the forehead, in the head's own units. o.from: the parting it falls away from, or o.dir: combed one way (1 right, -1 left) */
  function hairline(K, bare, edge, o = {}) {
    const s = K.s, c = sample(edge.map(p => K.Q(p[0], p[1])), .5), mid = K.Q(2, 0), part = K.Q(o.from || 0, -47), seed = o.seed || 1, depth = o.depth || 7, reach = o.reach || 3, lean = o.lean === undefined ? .6 : o.lean, thin = o.thin || 0;
    const at = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; }, show = (x, y, k) => { const i = at(x, y); if (i < 0 || !bare.ramp[i]) return; s.tone[i] = Math.max(0, bare.tone[i] - k); s.ramp[i] = bare.ramp[i]; s.hard[i] = bare.hard[i]; };
    const way = c.map(([x, y, t, nx, ny], i) => { const a = c[Math.max(0, i - 2)], b = c[Math.min(c.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, ox = -ty, oy = tx; if (ox * (x - mid[0]) + oy * (y - mid[1]) < 0) { ox = -ox; oy = -oy; } const g = o.dir ? tx * o.dir : tx * (x - part[0]) + ty * (y - part[1]) * .2; if (g < 0) { tx = -tx; ty = -ty; } return [x, y, tx, ty, ox, oy, t]; });
    const run = (w, a, len, f) => { let [x, y, tx, ty, ox, oy] = w; x += ox * a; y += oy * a; for (let q = 0; q <= len; q += .5) { f(x, y, q); const k = lerp(lean + .5, lean * .5, clamp(q / 9)), l = Math.hypot(tx + ox * k, ty + oy * k); x += (tx + ox * k) / l * .5; y += (ty + oy * k) / l * .5; } };
    /* nothing of the hair behind shows in front of it; then the scalp, seen between */
    if (o.clear !== 0) for (const [x, y, , , ox, oy] of way) for (let q = 0; q <= (o.clear || 6); q += .5) show(x - ox * q, y - oy * q, q < 2.5 ? .1 : 0);
    way.forEach((w, i) => { const h = hash(i, seed, 1), e = Math.sin(Math.PI * clamp(w[6] * .96 + .02)); if (h > .78 + thin * .12) return; run(w, -1, 2 + Math.pow(hash(i, seed, 2), 1.5) * (depth + thin * 4) * lerp(.5, 1, e) * 1.5, (x, y, q) => show(x, y, .1 + q * .02)); });
    /* and the hairs */
    way.forEach((w, i) => { for (let k = 0; k < 2; k++) { const h = hash(i, seed + k, 3); if (h > (k ? .16 : .5) - thin * .07) continue; const a = -Math.pow(hash(i, seed + k, 4), 2.4) * reach, j = at(w[0], w[1]), t = j < 0 ? 0 : bare.tone[j], g = hash(i, seed + k, 5), on = t > .72 ? (g < .55 ? MUST : g < .9 ? SAGE : BLACK) : t > .42 ? (g < .6 ? SAGE : BLACK) : g < .3 ? SAGE : BLACK, len = 5 + hash(i, seed + k, 6) * 9; run(w, a, len, (x, y, q) => { if (q > len - 2 && hash(i, q * 2, 8) < .4) return; const z = at(x, y); if (z >= 0 && s.ramp[z]) dot(s, x, y, on); }); } });
  }

  /* ----------------------------------------------------------------- cloth */
  /* what the clothes in busts/*.js are cut from. K is the drawing: K.s the surface, nx/ny the pit of the neck */
  function tailor(K) {
    const { s, nx, ny } = K, out = C(BLACK);
    /* a crease: black, thick in the middle, with the lit lip of it alongside */
    const fold = (pts, w, lip) => { s.curve(pts, out, t => w * Math.sin(Math.PI * Math.min(1, t * .85 + .12))); if (lip !== undefined) s.curve(pts.slice(0, 3).map(([x, y]) => [x - w * .5 - 1, y + 1]), C(lip), 1); };
    const ribs = (tone, ramp = V, o = {}) => (x, y) => { const u = Math.round(x + (o.bend || 0) * Math.pow((y - ny) / 46, 2) * 9), g = o.gap || 4, r = ((u % g) + g) % g; let t = tone(x, y); if (r === 0) t -= .5; else if (r === g >> 1 && ((y - Math.round(ny) + (u >> 2)) & 3) === 0) t -= .25; return T(clamp(t), ramp); };
    const patch = (x, y, seed = 31, k = 1) => vnoise(x * .045 * k + 7, (y - ny) * .03 * k + 5, seed);
    /* ribbed edge: dark line, ticks, dark line */
    const band = (pts, w, lit, every = 3) => { const c = sample(pts, .5); for (const [x, y, t, ax, ay] of c) for (let k = -w; k <= w; k += .5) { const e = Math.abs(k) > w - .8, tick = Math.round(t * c.length * .5) % every === 0; s.px(x + ax * k, y + ay * k, e ? out : C(tick ? BLACK : lit ? (k > w * .35 ? BONE : MUST) : k > w * .4 ? MUST : SAGE)); } };
    const edge = (pts, w = 1) => s.curve(pts, out, w), poly = (pts, f, step = 2) => s.poly(step ? sample(pts, step) : pts, f);
    const button = (x, y) => s.sprite(['.kkkk.', 'kbmmsk', 'kmkmkk', 'kmmmsk', '.kkkk.'], Math.round(x) - 3, Math.round(y) - 2, { k: out, b: C(BONE), m: C(MUST), s: C(SAGE) });
    /* neck: throat in light, everything under the jaw black, cords and collarbones on top. jl, jr = where the jaw meets it */
    const neck = (o = {}) => {
      const { jl, jr, d } = K, wl = o.l || 20, wr = o.r || 30, skinT = (x, y) => clamp(1.04 - (x - (nx - wl)) / 44 - .75 * smooth(jl[1] + 24, jl[1] + 6, y - (x - jl[0]) * .3) + .25 * smooth(ny - 6, ny + 4, y) * smooth(nx + 26, nx - 6, x), .27 - .27 * smooth(jl[1] + 10, jl[1] - 2, y - (x - jl[0]) * .1));
      s.poly([[jl[0] + 3, jl[1] - 12], [jr[0], jr[1] - 6], [jr[0] + 1, ny - 18], [nx + wr + 12, ny - 4], [nx + wr + 12, 199], [nx - wl - 26, 199], [nx - wl - 20, ny + 2], [nx - wl, ny - 11], [jl[0] + 5, jl[1] + 10]], (x, y) => skin(flat(skinT(x, y), .75)));
      s.curve([[jr[0] - 8, jr[1] + 8], [nx + 14, ny - 15], [nx + 4, ny + 1]], C(SAGE), t => 2.4 - t);  s.curve([[jl[0] + 9, jl[1] + 16], [nx - 11, ny - 9], [nx - 4, ny + 1]], C(o.cords ? BLACK : MUST), 1); if (o.cords) s.curve([[nx + 2, ny - 20], [nx + 1, ny - 10], [nx, ny - 3]], C(SAGE), 1);
      if (!o.fat) { s.sprite(['mmmm', '.ss.'], nx - 2, ny + 2, { m: C(MUST), s: C(SAGE) }); s.curve([[nx - 6, ny + 3], [nx - 18, ny + 1], [nx - 38, ny - 4]], C(MUST), 1);  s.curve([[nx + 6, ny + 2], [nx + 18, ny - 1], [nx + 36, ny - 7]], C(MUST), 1); s.curve([[nx + 6, ny + 3], [nx + 18, ny + 1], [nx + 36, ny - 4]], C(SAGE), 1); }
    };
    /* a hand is drawn like the face: a lit plane, a shadow plane, black only where one finger goes behind another.
       finger: from the knuckle to the tip, w thick; the far side of it is in shadow */
    const finger = (pts, w, o = {}) => {
      const c = sample(pts, .5), wd = t => w * (t > .86 ? Math.sqrt(Math.max(0, 1 - ((t - .86) / .145) ** 2)) : lerp(1.06, .9, t)) / 2, dn = o.dark || 0;
      for (const [x, y, t] of c) { if (t < (o.from === undefined ? .16 : o.from)) continue; const r = wd(t) + 1; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j <= r * r) s.px(x + i, y + j, out); }
      for (const [x, y, t, ax, ay] of c) { const r = wd(t); for (let k = -r; k <= r; k += .5) { const v = (ax * k * .5 + ay * k) / (r || 1); s.px(x + ax * k, y + ay * k, skin(flat(clamp(.98 - dn - .5 * smooth(.05, .6, v)), .9))); } }
      for (const q of o.bends || [.36, .68]) { const v = c[Math.round(q * (c.length - 1))]; if (v) for (let k = -wd(q) * .55; k <= wd(q) * .6; k += .5) s.px(v[0] + v[3] * k, v[1] + v[4] * k, C(MUST)); }
      if (o.nail !== false) { const v = c[Math.round(.9 * (c.length - 1))], q = c[Math.round(.82 * (c.length - 1))]; s.px(v[0], v[1], C(o.nail === undefined ? BONE : o.nail)); s.px(q[0], q[1], C(o.nail === undefined ? BONE : o.nail)); s.px(q[0] + q[3] * 1.4, q[1] + q[4] * 1.4, C(MUST)); }
    };
    const palm = (pts, dark = 0) => { const q = sample(pts.concat([pts[0]]), 1), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); s.poly(q, (x, y) => skin(flat(clamp(1 - dark - .55 * smooth(.45, .95, (x - x0) / (x1 - x0) * .55 + (y - y0) / (y1 - y0) * .45)), .85))); s.curve(pts, out, 1); };
    return { fold, ribs, patch, band, edge, poly, button, neck, finger, palm, out };
  }

  /* --------------------------------------------------------------- the lot */
  function build(p, A) {
    const { d, e } = A, st = p.stage[d], s = new Surface(W, H), th = (st.tilt + (e.tilt || 0) * (d === 3 ? .5 : 1)) * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th), ax = st.x + 20 + (e.hx || 0), ay = st.y + (e.dy || 0) - A.hd;
    const Q = (x, y) => [ax + x * cs - y * sn, ay + x * sn + y * cs], sway = [0, .6, 1, .4][A.breath], G = (x, y, k = .7) => { const q = Q(x, y); return y > 0 ? [q[0] + y * sn * k + sway * y / 60, q[1]] : q; };
    const K = { s, d, e, A, st, Q, G, nx: (st.nx || 115) + 20, ny: 150 + st.slump * .55 - A.sh, jl: Q(...(p.jaw || [[-14, 46], [34, 34]])[0]), jr: Q(...(p.jaw || [[-14, 46], [34, 34]])[1]), lock: (pts, w, o) => lock(s, pts.map(q => G(q[0], q[1])), w, o), hang: (pts, w, o) => lock(s, pts, w, o), dot: (x, y, c) => dot(s, x, y, c), sample, hash, vnoise, lerp, smooth, clamp, skin, flat, raw, T, C, W, H, c: { BLACK, BONE, SAGE, MUST, SCAB, RED }, R: KD.R };
    Object.assign(K, tailor(K)); if (p.behind) p.behind(K);
    /* the clothes are cut round the neck and then let out to the width of the person: neck by build[0], shoulders by build[1] */
    const [nk, bk] = p.build || [1.15, 1.2], wx = x => { const a = x - K.nx, m = Math.abs(a); return K.nx + Math.sign(a) * (m < 26 ? m * nk : 26 * nk + (m - 26) * bk); }, X = l => l.map(q => [wx(q[0]), q[1]]);
    const wide = { px: (x, y, c) => s.px(wx(x), y, c), curve: (q, c, w) => s.curve(X(q), c, w), path: (q, c, w) => s.path(X(q), c, w), poly: (q, c) => s.poly(X(q), c), line: (a, b, c, f, q, w) => s.line(wx(a), b, wx(c), f, q, w), rect: (x, y, w, h, c) => s.rect(wx(x), y, w, h, c), frame: (x, y, w, h, c) => s.frame(wx(x), y, w, h, c), sprite: (r, x, y, l) => s.sprite(r, Math.round(wx(x)), y, l) }, BK = Object.assign({}, K, { s: wide }); Object.assign(BK, tailor(BK)); p.body(BK);
    const f = face(A, p), ta = Math.tan(th / 2), bx = Math.round(ax), by = Math.round(ay);
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const k = j * FW + i; if (!f.ramp[k]) continue; const ly = j - OY, x1 = i - OX - Math.round(ta * ly), y1 = ly + Math.round(sn * x1), x = bx + x1 - Math.round(ta * y1), y = by + y1; if (x < 0 || y < 0 || x >= W || y >= H) continue; const q = y * W + x; s.tone[q] = f.tone[k]; s.ramp[q] = f.ramp[k]; s.hard[q] = f.hard[k]; }
    const bare = { tone: s.tone.slice(), ramp: s.ramp.slice(), hard: s.hard.slice() };
    K.hairline = (edge, o) => hairline(K, bare, edge, o);
    /* a parting: skin, narrow, and not quite straight */
    K.parting = (pts, k = .3) => { for (const [x, y, t] of sample(pts.map(q => Q(q[0], q[1])), .5)) { const X = Math.round(x), Y = Math.round(y), i = Y * W + X; if (Y < 0 || hash(Y, 91) < t * .55) continue; for (const j of t < .3 ? [i, i + 1] : [i]) if (bare.ramp[j]) { s.tone[j] = Math.max(0, bare.tone[j] - k - t * .25); s.ramp[j] = bare.ramp[j]; s.hard[j] = bare.hard[j]; } } };
    p.hair(K); if (p.front) p.front(K); return s;
  }
  /* pinholes shut, the outline picked out in mustard, then one black line outside that */
  function finish(s) {
    const o = s.resolve(), seen = new Uint8Array(W * H);
    for (let k = 0; k < W * H; k++) { if (o[k] !== CLEAR || seen[k]) continue; const st = [k], all = []; let edge = false; seen[k] = 1; const go = i => { if (!seen[i] && o[i] === CLEAR) { seen[i] = 1; st.push(i); } }; while (st.length) { const i = st.pop(), x = i % W, y = (i / W) | 0; all.push(i); if (!x || !y || x === W - 1 || y === H - 1) edge = true; if (x) go(i - 1); if (x < W - 1) go(i + 1); if (y) go(i - W); if (y < H - 1) go(i + W); } if (!edge && all.length < 30) for (const i of all) o[i] = BLACK; }
    const src = o.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (src[i] === CLEAR) continue; const l = x > 0 && src[i - 1] === CLEAR, r = x < W - 1 && src[i + 1] === CLEAR, u = y > 0 && src[i - W] === CLEAR; if (r || (u && x > 130)) o[i] = hash(x >> 1, y >> 2, 8) < .85 ? MUST : SAGE; else if (l || u) o[i] = hash(x >> 1, y >> 2, 8) < .6 ? MUST : BLACK; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (src[i] === CLEAR && ((x && src[i - 1] !== CLEAR) || (x < W - 1 && src[i + 1] !== CLEAR) || (y && src[i - W] !== CLEAR) || (y < H - 1 && src[i + W] !== CLEAR))) o[i] = BLACK; }
    return o;
  }
  const RU = KD.ruin({ FW, FH, OX, OY, sample, Surface }), people = {}, cache = new Map();
  /* {decay 0..3, expr, breath 0..3, mouth 0..2, blink} -> {w, h, data}; 255 = nothing there */
  function frame(who, q = {}) {
    const p = people[who], d = clamp(q.decay | 0, 0, 3), name = p.expr[q.expr] ? q.expr : Object.keys(p.expr)[0], breath = (q.breath | 0) & 3, open = clamp(q.mouth | 0, 0, 2), blink = !!q.blink, key = who + d + name + breath + open + (blink ? 'b' : ''); let r = cache.get(key); if (r && !q.raw) return r;
    const e = Object.assign({ bL: [0, 0, 0, 1], bR: [0, 0, 0, 1], oL: .62, oR: .6, lo: 1, gx: 0, gy: 0, pup: 1, cl: .6, cr: .6, bow: 0, w: 0, lip: 1, dx: 0 }, p.expr[name], (p.at || {})[name + d]);
    const raw_ = build(p, { d, e, name, breath, open, shut: blink, sh: [0, 1, 2, 1][breath], hd: [0, 0, 1, 1][breath] }); if (q.raw) return raw_; const o = finish(raw_); if (p.flip) for (let y = 0; y < H; y++) o.subarray(y * W, y * W + W).reverse(); r = { w: W, h: H, data: o }; cache.set(key, r); return r;
  }
  KD.sample = sample; KD.bust = { frame, people, tailor, add: (who, p) => { people[who] = p; } };
})();
