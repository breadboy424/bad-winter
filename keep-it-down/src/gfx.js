/* KEEP IT DOWN :: gfx.js
   Indexed-colour software renderer. Art is painted as (tone, ramp) pairs, lit by a
   lightmap, then resolved to the six palette colours with a 4x4 Bayer matrix.
   Nothing in the game ever writes a colour outside KD.PAL. */
(function (root) {
  const KD = root.KD = root.KD || {};

  KD.PAL = ['#0b0d0b', '#d9dbc8', '#2d382d', '#6e653a', '#6b1818', '#b81d2a'];
  KD.RGB = KD.PAL.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));
  const INK = 0, BONE = 1, SAGE = 2, MUST = 3, SCAB = 4, ART = 5, CLEAR = 255;
  Object.assign(KD, { INK, BONE, SAGE, MUST, SCAB, ART, CLEAR });

  /* Ramps: dark -> light lists of palette indices. tone 0..1 walks along the list. */
  const RAMPS = [
    null,
    [0, 2, 3, 1],   // 1 P  the house: ink, sage, mustard, bone
    [0, 4, 5, 1],   // 2 R  red, highlights go to bone
    [0, 2, 1],      // 3 B  bone with sage shadows: enamel, porcelain, cloth
    [0, 1],         // 4 K  stark ink/bone
    [0, 2, 3],      // 5 V  never reaches bone
    [0, 4, 5],      // 6 X  blood: never reaches bone
    [0, 2, 4, 5],   // 7 M  meat: sage into red
    [0, 3, 1],      // 8 S  skin: mustard shadows, bone lights
    [0, 4, 1],      // 9 F  raw skin: scab shadows, bone lights
    [2, 3, 1],      // 10 L lit: never reaches ink
    [0, 2],         // 11 D deep: ink/sage only
    [0, 3],         // 12 U ink/mustard: wood, varnish
    [0, 2, 4],      // 13 W damp: sage into scab, never bright,
    [INK, SCAB]              // Q wet
  ];
  KD.RAMPS = RAMPS;
  const P = 1, R = 2, B = 3, K = 4, V = 5, X = 6, M = 7, S = 8, F = 9, L = 10, D = 11, U = 12, W = 13, Q = 14;
  KD.R = { P, R, B, K, V, X, M, S, F, L, D, U, W, Q };

  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  KD.bayer = (x, y) => BAYER4[(y & 3) * 4 + (x & 3)];

  /* ---- noise helpers (deterministic) ---- */
  const hash = KD.hash = (x, y = 0, s = 0) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 ^ 0x5bd1e995);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const vnoise = KD.vnoise = (x, y, s = 0) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  KD.fbm = (x, y, s = 0, oct = 3) => {
    let t = 0, a = .5, n = 0;
    for (let i = 0; i < oct; i++) { t += a * vnoise(x, y, s + i * 17); n += a; x *= 2; y *= 2; a *= .5; }
    return t / n;
  };
  KD.rng = seed => () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const clamp = KD.clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  KD.lerp = (a, b, t) => a + (b - a) * t;
  KD.smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };

  /* ---- paints ----
     T(tone, ramp) : dithered + lit.   C(idx) : a hard palette pixel, ignores light.
     Any shape call also takes a function (x, y) => paint | null (null = skip pixel). */
  KD.T = (t, r = P) => ({ t, r });
  KD.C = c => ({ c });

  const TONE = [0, 1, .33, .6, .3, .55];
  class Surface {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.tone = new Float32Array(w * h);
      this.ramp = new Uint8Array(w * h);          // 0 = transparent
      this.hard = new Uint8Array(w * h).fill(CLEAR);
    }
    clone() { return new Surface(this.w, this.h).copy(this); }
    copy(o) { this.tone.set(o.tone); this.ramp.set(o.ramp); this.hard.set(o.hard); return this; }
    clear() { this.tone.fill(0); this.ramp.fill(0); this.hard.fill(CLEAR); return this; }

    /* single pixel */
    px(x, y, p) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      if (typeof p === 'function') p = p(x, y);
      if (!p) return;
      const i = y * this.w + x;
      if (p.c !== undefined) { this.hard[i] = p.c; this.ramp[i] = this.ramp[i] || P; this.tone[i] = TONE[p.c]; }
      else { this.hard[i] = CLEAR; this.tone[i] = p.t; this.ramp[i] = p.r; }
    }
    erase(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const i = y * this.w + x; this.ramp[i] = 0; this.hard[i] = CLEAR; } }
    /* is something painted here? */
    has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.ramp[y * this.w + x] > 0; }

    rect(x, y, w, h, p) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, p); return this; }
    /* 1px outline */
    frame(x, y, w, h, p) { this.rect(x, y, w, 1, p); this.rect(x, y + h - 1, w, 1, p); this.rect(x, y, 1, h, p); this.rect(x + w - 1, y, 1, h, p); return this; }
    /* linear tone gradient; dir 'v' top->bottom or 'h' left->right */
    grad(x, y, w, h, t0, t1, r = P, dir = 'v') {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const k = dir === 'v' ? j / Math.max(1, h - 1) : i / Math.max(1, w - 1);
        this.px(x + i, y + j, { t: t0 + (t1 - t0) * k, r });
      } return this;
    }
    line(x0, y0, x1, y1, p, thick = 1) {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let e = dx + dy, o = thick >> 1;
      for (; ;) {
        if (thick === 1) this.px(x0, y0, p); else this.rect(x0 - o, y0 - o, thick, thick, p);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; }
      } return this;
    }
    /* polyline: [[x,y],...] */
    path(pts, p, thick = 1) { for (let i = 1; i < pts.length; i++) this.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], p, thick); return this; }
    /* smooth curve through pts (Catmull-Rom); thick may be a number or t=>number (t 0..1) */
    curve(pts, p, thick = 1) {
      const at = i => pts[clamp(i, 0, pts.length - 1)];
      const n = pts.length - 1;
      for (let s = 0; s < n; s++) {
        const a = at(s - 1), b = at(s), c = at(s + 1), d = at(s + 2);
        const steps = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.5));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps, t2 = t * t, t3 = t2 * t;
          const f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
          const w = typeof thick === 'function' ? thick((s + t) / n) : thick;
          if (w <= 0) continue;
          if (w < 1.5) this.px(f(0), f(1), p); else this.ellipse(f(0), f(1), w / 2, w / 2, p);
        }
      } return this;
    }
    poly(pts, p) {
      let y0 = Infinity, y1 = -Infinity;
      for (const q of pts) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) {
        const xs = [], yc = y + .5;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const a = pts[i], b = pts[j];
          if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - .5); x < xs[k + 1] - .5; x++) this.px(x, y, p);
      } return this;
    }
    ellipse(cx, cy, rx, ry, p) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const u = (x - cx) / (rx || .5), v = (y - cy) / (ry || .5);
        if (u * u + v * v <= 1) this.px(x, y, p);
      } return this;
    }
    /* irregular blot: radius wobbles with noise. amt 0..1 */
    blot(cx, cy, rx, ry, p, seed = 1, amt = .35) {
      const m = 1 + amt;
      for (let y = Math.floor(cy - ry * m); y <= Math.ceil(cy + ry * m); y++) for (let x = Math.floor(cx - rx * m); x <= Math.ceil(cx + rx * m); x++) {
        const u = (x - cx) / rx, v = (y - cy) / ry, a = Math.atan2(v, u);
        const r = 1 + (vnoise(3 + Math.cos(a) * 2.2, 3 + Math.sin(a) * 2.2, seed) - .5) * 2 * amt;
        if (u * u + v * v <= r * r) this.px(x, y, p);
      } return this;
    }
    /* string-array sprite. legend: {char: paint}; '.' and ' ' are transparent. flip mirrors x. */
    sprite(rows, x, y, legend, flip = false) {
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const p = legend[row[i]]; if (p) this.px(x + (flip ? row.length - 1 - i : i), y + j, p); } });
      return this;
    }
    /* ---- modify what is already painted (keeps ramp) ---- */
    /* f(x,y,tone) => new tone, over a rect; skips transparent + hard pixels */
    tones(x, y, w, h, f) {
      x = Math.round(x); y = Math.round(y);
      for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) {
        const k = j * this.w + i; if (this.ramp[k] && this.hard[k] === CLEAR) this.tone[k] = f(i, j, this.tone[k]);
      } return this;
    }
    /* soft shadow/glow blob: adds amt (may be negative) falling off to the edge */
    glow(cx, cy, rx, ry, amt) {
      return this.tones(cx - rx, cy - ry, rx * 2 + 1, ry * 2 + 1, (x, y, t) => {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry); return d >= 1 ? t : t + amt * (1 - d) * (1 - d) * (1 + 2 * d);
      });
    }
    /* recolour existing pixels to another ramp where f(x,y) is true */
    stain(x, y, w, h, r, f) {
      x = Math.round(x); y = Math.round(y);
      for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) {
        const k = j * this.w + i; if (this.ramp[k] && this.hard[k] === CLEAR && f(i, j)) this.ramp[k] = r;
      } return this;
    }
    /* composite another Surface on top */
    draw(o, x = 0, y = 0) {
      for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
        const k = j * o.w + i; if (!o.ramp[k]) continue;
        const X_ = x + i, Y_ = y + j; if (X_ < 0 || Y_ < 0 || X_ >= this.w || Y_ >= this.h) continue;
        const q = Y_ * this.w + X_; this.tone[q] = o.tone[k]; this.ramp[q] = o.ramp[k]; this.hard[q] = o.hard[k];
      } return this;
    }
    /* a smaller copy: averages tone, keeps whichever ramp there is most of. Hard pixels count as their brightness */
    shrink(k) {
      const w = Math.floor(this.w * k), h = Math.floor(this.h * k), o = new Surface(w, h), n = new Float32Array(RAMPS.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x0 = Math.floor(x / k), x1 = Math.max(x0 + 1, Math.floor((x + 1) / k)), y0 = Math.floor(y / k), y1 = Math.max(y0 + 1, Math.floor((y + 1) / k)); let t = 0, c = 0, all = 0; n.fill(0);
        for (let j = y0; j < y1 && j < this.h; j++) for (let i = x0; i < x1 && i < this.w; i++) { all++; const q = j * this.w + i, r = this.ramp[q]; if (!r) continue; c++; t += this.tone[q]; const hd = this.hard[q]; n[hd === SCAB || hd === ART ? X : hd !== CLEAR && r === X ? S : r]++; }
        if (c * 2 < all) continue; let b = 1; for (let q = 1; q < n.length; q++) if (n[q] > n[b]) b = q;
        const q = y * w + x; o.tone[q] = t / c; o.ramp[q] = b;
      } return o;
    }
    /* -> Uint8Array of palette indices (255 = transparent). light: Light | null. gain multiplies tone. */
    resolve(light = null, gain = 1, out = new Uint8Array(this.w * this.h), ox = 0, oy = 0) {
      const { w, h, tone, ramp, hard } = this;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        const r = ramp[i];
        if (!r) { out[i] = CLEAR; continue; }
        if (hard[i] !== CLEAR) { out[i] = hard[i]; continue; }
        const stops = RAMPS[r], n = stops.length - 1;
        let v = tone[i] * gain; if (light) v *= light.v[i];
        v = v <= 0 ? 0 : v >= 1 ? n : v * n;
        let s = v | 0, f = v - s; if (s >= n) { s = n; f = 0; }
        f = (f - .07) / .86;                         // flat zones stay clean, no stray dots
        out[i] = f > BAYER4[((y + oy) & 3) * 4 + ((x + ox) & 3)] ? stops[s + 1] : stops[s];
      }
      return out;
    }
  }
  KD.Surface = Surface;

  /* Lightmap: multiplies tone. 1 = as painted, 0 = black, up to ~2 = blown out. */
  class Light {
    constructor(w, h, ambient = 1) { this.w = w; this.h = h; this.v = new Float32Array(w * h).fill(ambient); }
    ambient(a) { this.v.fill(a); return this; }
    /* add elliptical light with smooth falloff */
    point(cx, cy, rx, ry, amt) {
      for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.h - 1, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(this.w - 1, cx + rx); x++) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1) this.v[y * this.w + x] += amt * (1 - d) * (1 - d) * (1 + 2 * d);
      } return this;
    }
    /* add light inside a polygon (window shafts, blind slats, door cracks). fade: (x,y)=>0..1 */
    poly(pts, amt, fade) {
      const t = new Surface(this.w, this.h); t.poly(pts, { t: 1, r: 1 });
      for (let i = 0; i < this.v.length; i++) if (t.ramp[i]) this.v[i] += amt * (fade ? fade(i % this.w, i / this.w | 0) : 1);
      return this;
    }
    /* multiply all by f(x,y): vignettes, gradients */
    mul(f) { for (let y = 0, i = 0; y < this.h; y++) for (let x = 0; x < this.w; x++, i++) this.v[i] *= f(x, y); return this; }
    vignette(k = .5) { const cx = this.w / 2, cy = this.h / 2; return this.mul((x, y) => 1 - k * Math.min(1, Math.pow(Math.hypot((x - cx) / cx, (y - cy) / cy) / 1.3, 2.2))); }
  }
  KD.Light = Light;

  /* veins: branching random walks. -> [[x, y, width, when 0..1]], so they can grow on screen in the order they were laid */
  KD.veins = (seed, starts, len, { wob = .6, branch = .05, pull = null } = {}) => {
    const r = KD.rng(seed), out = [];
    const go = (x, y, a, l, w, t) => {
      for (let i = 0; i < l; i++) {
        a += (r() - .5) * wob; if (pull) a += pull(x, y, a); x += Math.cos(a); y += Math.sin(a); out.push([x, y, w * (1 - i / l * .75), t + i]);
        if (w > .5 && r() < branch) go(x, y, a + (r() < .5 ? -1 : 1) * (.5 + r() * .7), (l - i) * (.35 + r() * .5), w * .68, t + i);
      }
    };
    for (const [x, y, a, l = 1, w = 1.8] of starts) go(x, y, a, len * l * (.75 + r() * .5), w, 0);
    let m = 1; for (const p of out) m = Math.max(m, p[3]); for (const p of out) p[3] /= m; return out;
  };
  /* put(x, y, colour index): scab down one side, arterial along the middle */
  KD.drawVeins = (list, k, put) => {
    for (const [x, y, w, t] of list) { if (t > k) continue; const X = Math.round(x), Y = Math.round(y); if (w > 1.25) { put(X + 1, Y + 1, SCAB); put(X + 1, Y, SCAB); } }
    for (const [x, y, w, t] of list) { if (t > k) continue; put(Math.round(x), Math.round(y), w > .62 ? ART : SCAB); if (w > 1.7) put(Math.round(x), Math.round(y) + 1, ART); }
  };

  KD.W = 640; KD.H = 270;
  KD.rooms = KD.rooms || {};
  KD.props = KD.props || {};
  if (typeof module !== 'undefined') module.exports = KD;
})(typeof globalThis !== 'undefined' ? globalThis : this);
