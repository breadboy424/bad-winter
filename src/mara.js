/* BAD WINTER :: mara.js
   MARA. One woman, four stages of one winter.
   The face is a small heightfield (skull, sockets, nose, cheekbones, hollows) lit hard from the left with real
   cast shadows; eyes, brows, nostrils and mouth are then placed pixel by pixel on top. Hair is drawn lock by lock. */
(function () {
  const BW = globalThis.BW;
  const { T, C, hash, vnoise, clamp, lerp, smooth, Surface, CLEAR } = BW;
  const { P, B, V, S, F, M } = BW.R;
  const BLACK = 0, BONE = 1, PLUM = 2, VIOLET = 3, DRIED = 4, RED = 5;
  const W = 200, H = 200;
  const FW = 128, FH = 152, OX = 60, OY = 76;         // face plate; (OX,OY) = eye line on the head's axis

  /* ------------------------------------------------------------------ stages */
  const STAGE = [
    { x: 95, y: 66, tilt: -1.5, slump: 0, gaunt: 0, bag: .25, gain: 1.0 },
    { x: 93, y: 78, tilt: -5, slump: 7, gaunt: .4, bag: .8, gain: .97 },
    { x: 95, y: 89, tilt: 5, slump: 14, gaunt: .85, bag: .9, gain: .93 },
    { x: 88, y: 99, tilt: -11, slump: 23, gaunt: 1.1, bag: 1, gain: 1.08 },
  ];

  /* ------------------------------------------------------------ expressions
     brows: [innerDy, midDy, outerDy] for L (far, lit eye) and R (near, shadowed eye). + is down
     open: upper lid height 0..1.3   low: lower lid depth   gaze: iris offset px   pup: pupil size
     mouth: cl/cr corner dy, bow = middle dy, w = width change, lip = lip fullness, dx = shift */
  const EXPR = {
    neutral: { bL: [0, 0, 0, 1], bR: [0, 0, 0, 1], oL: .62, oR: .6, lo: 1, gx: 0, gy: 0, pup: 1, cl: .6, cr: .6, bow: 0, w: 0, lip: 1, dx: 0 },
    annoyed: { bL: [3, 3, 3, 3], bR: [2, -1, -4, -3], oL: .42, oR: .5, lo: .8, gx: 5, gy: -.4, pup: 1, cl: -.4, cr: 3, bow: -.6, w: -2, lip: .55, dx: 3, furrow: 1 },
    glare: { bL: [6, 4, 1, -2], bR: [6, 4, 0, -3], oL: .62, oR: .6, lo: .4, gx: 0, gy: .4, pup: .5, cl: 2.6, cr: 2.8, bow: -1, w: 2, lip: .4, dx: 0, furrow: 2, dy: 2 },
    away: { bL: [-2, -1, 1, 3], bR: [-2, -1, 1, 3], oL: .54, oR: .54, lo: .9, gx: -5.4, gy: 1.8, pup: 1, cl: 1.6, cr: 1, bow: .2, w: -5, lip: .85, dx: -2, tilt: -4, hx: -4, dy: 2 },
    closed: { bL: [0, 1, 2, 3], bR: [0, 1, 2, 3], oL: 0, oR: 0, lo: .8, gx: 0, gy: 0, pup: 1, cl: 1, cr: 1, bow: 0, w: -1, lip: 1, dx: 0, dy: 3 },
    soft: { bL: [-5, -3, 0, 3], bR: [-5, -3, 0, 3], oL: .66, oR: .64, lo: .7, gx: 0, gy: .4, pup: 1.25, cl: -2.4, cr: -1.4, bow: .8, w: 3, lip: 1, dx: 0, tilt: 4, dy: 0 },
  };

  /* ---------------------------------------------------------------- helpers */
  /* Catmull-Rom through a [[t,v],...] table */
  function spl(tab, t) {
    const n = tab.length;
    if (t <= tab[0][0]) return tab[0][1];
    if (t >= tab[n - 1][0]) return tab[n - 1][1];
    let i = 0; while (tab[i + 1][0] < t) i++;
    const a = tab[Math.max(0, i - 1)], b = tab[i], c = tab[i + 1], d = tab[Math.min(n - 1, i + 2)];
    const h = c[0] - b[0], u = (t - b[0]) / h;
    const m0 = (c[1] - a[1]) / (c[0] - a[0] || 1) * h, m1 = (d[1] - b[1]) / (d[0] - b[0] || 1) * h;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[1] + (u3 - u2) * m1;
  }
  /* sample a smooth curve into points about `step` px apart, with t */
  function sample(pts, step = 1) {
    const out = [], at = i => pts[clamp(i, 0, pts.length - 1)], n = pts.length - 1;
    for (let s = 0; s < n; s++) {
      const a = at(s - 1), b = at(s), c = at(s + 1), d = at(s + 2);
      const k = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
      for (let q = s ? 1 : 0; q <= k; q++) {
        const t = q / k, t2 = t * t, t3 = t2 * t;
        const f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
        out.push([f(0), f(1), (s + t) / n]);
      }
    }
    for (let i = 0; i < out.length; i++) {
      const p = out[Math.max(0, i - 1)], q = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      out[i].push(-(q[1] - p[1]) / l, (q[0] - p[0]) / l);  // normal
    }
    return out;
  }
  /* skin: black > plum > violet > bone, shadows stay in the bruise ramp */
  const skin = t => t < .5 ? T(t * 2, V) : T(t, S);
  /* pull tones onto the four flat steps so dither stays at the seams; k = how hard */
  const flat = (t, k) => {
    let u = t < .5 ? t * 4 : 2 + (t - .5) * 2; const n = Math.floor(u), f = u - n;
    u = n + lerp(f, smooth(.28, .72, f), k); return u < 2 ? u / 4 : .5 + (u - 2) / 2;
  };
  const raw = t => t < .5 ? T(t * 2 * .66, M) : T(t, F);

  /* ------------------------------------------------------------- the skull */
  const plates = [];
  function plate(d) {
    if (plates[d]) return plates[d];
    const g = STAGE[d].gaunt;
    const left = [[-58, -4], [-52, -20], [-42, -29], [-30, -33], [-14, -34], [-9, -34], [-1, -31], [5, -31], [13, -33.5], [20, -32.5 + g], [30, -28 + 4 * g], [38, -25 + 4 * g], [46, -20 + 1.5 * g], [52, -14], [56, -8], [59, -2]];
    const right = [[-58, 4], [-52, 22], [-42, 34], [-28, 41], [-14, 43], [0, 43], [14, 42], [26, 40 - 2 * g], [36, 35 - 2 * g], [44, 26 - 2 * g], [51, 15 - g], [56, 6], [59, 0]];
    const depth = [[-58, 14], [-50, 26], [-38, 34], [-22, 38], [-6, 37], [10, 37], [30, 37], [44, 36], [52, 33], [59, 22]];
    const Z = new Float32Array(FW * FH), IN = new Uint8Array(FW * FH), XL = [], XR = [];
    const G = [                                  // cx, cy, rx, ry, height, rot
      [-20, -11, 10, 4, 2.6, .12], [14, -11, 13, 4, 3.2, -.1],         // brow ridge
      [-19, 0, 10, 7, -6 - 2.2 * g, 0], [14, 0, 12, 8, -7.5 - 2.5 * g, 0], // sockets
      [-10, -3, 4, 6, -3, 0], [2, -3, 4, 6, -3.4, 0],                // inner corners
      [-19, .5, 7, 5.5, 4.5, 0], [14, .5, 8.5, 6, 5, 0],              // eyeballs
      [-24, 13, 8, 5, 3.4 + 1.8 * g, .25], [23, 14, 11, 6, 4 + 2.4 * g, -.35], // cheekbones
      [-22, 29, 7, 10, -1.5 - 4.5 * g, 0], [21, 31, 9, 11, -2 - 6 * g, .3],   // hollows
      [-4, 35, 15, 12, 4.5, 0],                                       // muzzle
      [-5, 34, 9, 2.6, 1.6, 0], [-5, 41, 8, 3, 2.6, 0], [-5, 45.6, 9, 2.2, -2, 0], // lips, groove under
      [-5, 53, 9, 6, 4, 0],                                           // chin
      [-28, -24, 6, 12, -2 - 2 * g, 0], [33, -20, 8, 14, -3 - 3 * g, 0],     // temples
      [-6, 30, 1.8, 3.4, -1.1, 0],                                    // philtrum
    ];
    for (const q of G) q.push(Math.cos(q[5]), Math.sin(q[5]));
    for (let j = 0; j < FH; j++) {
      const y = j - OY, xl = spl(left, y), xr = spl(right, y), dp = spl(depth, y), m = -4;
      XL.push(xl); XR.push(xr);
      if (y < -58 || y > 59) continue;
      for (let i = 0; i < FW; i++) {
        const x = i - OX; if (x < xl - .5 || x > xr + .5) continue;
        const u = x < m ? (m - x) / (m - xl + 1) : (x - m) / (xr - m + 1);
        let z = dp * Math.pow(Math.max(0, 1 - Math.pow(u, 2.3)), .5);
        for (const q of G) {
          const dx = x - q[0], dy = y - q[1]; let a = dx, b = dy;
          if (q[5]) { a = dx * q[6] + dy * q[7]; b = dy * q[6] - dx * q[7]; }
          const e = a * a / (q[2] * q[2]) + b * b / (q[3] * q[3]); if (e < 5) z += q[4] * Math.exp(-e);
        }
        /* nose: a wedge that grows to the tip and is cut off underneath */
        if (y > -14 && y < 28) {
          const k = clamp((y + 12) / 32), ax = lerp(-4.5, -8.5, k), hgt = lerp(1.5, 13.5, k * k * .55 + k * .45);
          const half = lerp(4.6, 7.2, k), un = Math.abs(x - ax) / half;
          const cut = y > 20 ? Math.max(0, 1 - Math.pow((y - 20) / 7, 2)) : 1;
          z += hgt * cut * Math.exp(-Math.pow(un, 2.4) * 1.15);
          const w1 = Math.hypot((x + 14) / 3.4, (y - 21) / 4), w2 = Math.hypot((x - .5) / 4, (y - 21) / 4.4);
          z += 3 * Math.exp(-w1 * w1) + 4.2 * Math.exp(-w2 * w2);
        }
        Z[j * FW + i] = z; IN[j * FW + i] = 1;
      }
    }
    /* light: hard, from the upper left */
    const lx = -.60, ly = -.44, lz = .67, TN = new Float32Array(FW * FH), sl = lz / Math.hypot(lx, ly);
    const ux = lx / Math.hypot(lx, ly), uy = ly / Math.hypot(lx, ly);
    for (let j = 1; j < FH - 1; j++) for (let i = 1; i < FW - 1; i++) {
      const k = j * FW + i; if (!IN[k]) continue;
      const zz = (q, o) => IN[q] ? Z[q] : Z[k] + o;
      const gx = (zz(k + 1, -3) - zz(k - 1, -3)) / 2, gy = (zz(k + FW, -3) - zz(k - FW, -3)) / 2, l = Math.sqrt(gx * gx + gy * gy + 1);
      let nl = (-gx * lx - gy * ly + lz) / l, occ = 0;
      for (let q = 2; q < 26; q++) {
        const a = Math.round(i + ux * q), b = Math.round(j + uy * q); if (a < 0 || b < 0) break;
        const w = b * FW + a; if (!IN[w]) break;
        occ = Math.max(occ, Z[w] - Z[k] - q * sl);
      }
      const amb = .10 + .12 * clamp(gx / 4) + .05 * clamp(gy);        // a little violet bounce into the dark side
      nl = Math.max(0, nl) * (1 - .85 * smooth(.2, 1.6, occ));
      TN[k] = clamp(amb + smooth(.22, .84, nl) * 1.05);
    }
    return plates[d] = { Z, IN, TN, XL, XR };
  }

  /* ------------------------------------------------------------------ face */
  /* one eye. side -1 = far/lit (outer corner at the left), +1 = near/shadowed */
  function eye(s, o) {
    const { cx, cy, w, side, open, lo, gx, gy, pup, d, r, slant, sag } = o;
    const x0 = cx - (w >> 1), n = w, up = [], dn = [];
    const Hh = side < 0 ? 6.4 : 7, Ll = side < 0 ? 2.6 : 3;
    for (let i = 0; i < n; i++) {
      const q = i / (n - 1), t = side < 0 ? 1 - q : q;         // t: 0 inner corner, 1 outer
      const base = cy + lerp(1.4, -.6 + slant, t);
      const a = Math.pow(Math.sin(Math.PI * Math.pow(t, .8)), .72), b = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.25)), .85);
      let u = a * Hh * open - sag * smooth(.2, .9, t) * 2;
      if (open <= .05) u = -b * Ll * .8;                       // closed: lid hangs on the lower lid's curve
      up.push(Math.round(base - u)); dn.push(Math.round(base + b * Ll * lo));
    }
    const ix = cx + gx * .9, iy = cy - 1.2 + gy;
    const shut = open <= .05;
    for (let i = 0; i < n; i++) {
      const x = x0 + i, q = i / (n - 1), t = side < 0 ? 1 - q : q;
      if (!shut) for (let y = up[i]; y <= dn[i]; y++) {
        const dx = x - ix, dy = y - iy, e = Math.sqrt(dx * dx + dy * dy);
        let p;
        if (e < 1.5 * pup + .35) p = C(BLACK);
        else if (e < r - .9) p = dy > -.6 ? C(VIOLET) : C(dy < -2 ? BLACK : PLUM);
        else if (e < r + .15) p = C(BLACK);
        else {
          const depth = y - up[i];
          p = depth <= 1 ? C(VIOLET) : C(BONE);
          if (side > 0 && t > .78) p = C(VIOLET);
          if (d === 3 && depth > 1 && hash(x, y, 5) < .17) p = C(RED);
          if (d === 2 && depth > 1 && (t < .2 || t > .84)) p = C(DRIED);
        }
        s.px(x, y, p);
      }
      /* upper lash line: heavy at the outer half */
      const th = shut ? (t > .25 && t < .97 ? 2 : 1) : t > .35 ? 2 : 1;
      for (let k = 0; k < th; k++) s.px(x, up[i] - k, C(BLACK));
      /* lower lid */
      if (!shut) {
        if (d >= 3 || (d === 2 && t < .7)) s.px(x, dn[i] + 1, C(d === 3 && t > .1 ? RED : DRIED));
        else if (t > .45) s.px(x, dn[i] + 1, C(BLACK)); else s.px(x, dn[i] + 1, T(.42, S));
        if (d >= 2 && t > .5) s.px(x, dn[i] + 2, C(BLACK));
      } else if (d >= 2) s.px(x, up[i] + 1, C(DRIED));
      /* lid crease */
      if (t > .08 && t < .96) {
        const cr = Math.round(cy - lerp(Hh * .86, Hh * 1.32, Math.sin(Math.PI * t)) - (open > 1 ? 1 : 0) + (sag ? 2 * t : 0));
        if (cr < up[i] - 2) s.px(x, cr, C(side < 0 && t < .75 ? VIOLET : BLACK));
      }
    }
    if (!shut) {                                               // wet light in the iris
      const hx = Math.round(ix - 1.1), hy = Math.max(Math.round(iy - 1), up[clamp(Math.round(ix - 1.1) - x0, 0, n - 1)] + 1), c = hx - x0;
      if (c >= 0 && c < n && hy > up[c] && hy <= dn[c]) { s.px(hx, hy, C(BONE)); if (d < 2 && side > 0) s.px(hx, hy + 1, C(BONE)); }
      s.px(side < 0 ? x0 + n - 1 : x0, up[side < 0 ? n - 1 : 0] + 1, C(DRIED));  // tear duct
    }
    /* lashes, outer corner only */
    const oi = side < 0 ? 0 : n - 1, ox = x0 + oi;
    s.px(ox + side, up[oi] - (shut ? -1 : 1), C(BLACK)); s.px(ox + side * 2, up[oi] - (shut ? -2 : 2), C(BLACK));
    if (shut) for (let k = 3; k < n - 2; k += 3) s.px(x0 + k, up[k] + 1 + (k & 1), C(BLACK));
  }

  function brow(s, side, dy, d, seed) {
    const L = side < 0;
    const pts = (L ? [[-9, -9], [-16, -11.5], [-25, -13], [-32, -9]] : [[1, -9], [9, -11.5], [18, -13.5], [27, -9.5]]).map((p, i) => [p[0], p[1] + dy[i]]);
    const c = sample(pts, .8);
    if (!L) for (const [x, y, t] of c) {                      // in the dark the brow only exists by its edges
      const w = lerp(3.2, .9, Math.pow(t, 1.2)); if (t > .03 && t < .9) { s.px(x, y - w / 2 - 1.2, C(d > 1 && t < .55 ? BONE : VIOLET)); s.px(x, y + w / 2 + 1, C(VIOLET)); }
    }
    for (const [x, y, t] of c) {
      const w = t < .1 ? 1.6 : lerp(3.2, .9, Math.pow(t, 1.2));
      for (let k = -w / 2; k <= w / 2; k += .7) s.px(x, y + k, C(BLACK));
      if (L && hash(Math.round(x), seed, 3) < (d > 1 ? .5 : .3)) { s.px(x + side * 1, y - w / 2 - 1, C(BLACK)); if (t < .3) s.px(x, y - w / 2 - 2, C(BLACK)); }
    }
  }

  function mouth(s, e, o) {
    const { d, open, tw } = o;
    const xl = Math.round(-17 + e.dx - e.w / 2 + (open === 2 ? 2 : 0) - (d === 3 ? 4 : 0) - (tw ? 3 : 0)), xr = Math.round(8 + e.dx + e.w / 2 - (open === 2 ? 2 : 0) - (d === 3 ? 2 : 0)), n = xr - xl;
    const cy = 37, pull = d === 3 ? (e.cl < 0 ? 3 : 6.5) : 0, gap = [0, 2.4, 6][open];
    for (let x = xl; x <= xr; x++) {
      const t = (x - xl) / n, a = Math.sin(Math.PI * t), bell = Math.pow(a, .7);
      const mid = cy + lerp(e.cl + pull + (tw ? -4 : 0), e.cr - pull * .4, t) * (1 - bell * .9) + e.bow * bell + .5 * Math.exp(-Math.pow((t - .47) / .1, 2));
      const m = .42, cup = Math.exp(-Math.pow((t - m) / .07, 2)) * 1.1;
      const top = mid - (bell * 3.9 - cup) * lerp(.35, 1, e.lip), ln = Math.round(mid), ob = Math.round(mid + gap * bell);
      const bot = ob + bell * 4.6 * lerp(.4, 1, e.lip);
      for (let y = Math.round(top); y < ln; y++) s.px(x, y, C(t < .62 ? VIOLET : PLUM));
      for (let y = ln; y <= ob; y++) s.px(x, y, C(BLACK));
      if (open === 2 && t > .22 && t < .74) s.px(x, ln + 1, C(d >= 2 ? VIOLET : BONE));
      for (let y = ob + 1; y <= Math.round(bot); y++) {
        const v = (y - ob) / (bot - ob + .01), lit = d >= 2 ? t > .2 && t < .44 && v > .45 && v < .72 : t > .17 && t < .48 && v > .38 && v < .85;
        s.px(x, y, C(lit ? BONE : t < .7 ? VIOLET : PLUM));
      }
      if (t > .25 && t < .85) { s.px(x, Math.round(bot) + 1, T(.12, S)); if (t > .45) s.px(x, Math.round(bot) + 2, T(.35, S)); }
    }
    /* corners bite in */
    const yl = Math.round(cy + e.cl + pull + (tw ? -4 : 0)), yr = Math.round(cy + e.cr - pull * .4);
    s.px(xl - 1, yl, C(BLACK)); s.px(xr + 1, yr, C(BLACK)); s.px(xr + 2, yr + (e.cr > 0 ? 1 : -1), C(BLACK)); s.px(xl - 2, yl + (e.cl > 0 ? 1 : -1), C(VIOLET));
    if (d >= 2) {                                              // splits in the lip and the scab she keeps opening
      const b = Math.round(cy + gap + 1);
      for (const [x, l] of [[-11, 2], [-6, 4], [0, 3]]) s.line(x, b + (d === 3 ? 1 : 0), x + (x > -7 ? 1 : 0), b + l - 1, C(DRIED));
      s.sprite(['.rr.', 'rkkr', '.krr'], xr - 8, b + 1, { r: C(DRIED), k: C(BLACK) });
      if (d === 3) { s.px(xr - 6, b + 1, C(RED)); s.px(-6, b, C(RED)); s.px(-6, b + 1, C(RED)); }
    }
  }

  function face(A) {
    const { d, e, tw } = A, pl = plate(d), st = STAGE[d], s = new Surface(FW, FH);
    const { TN, IN } = pl, g = st.gaunt;
    const L = { px: (x, y, p) => s.px(x + OX, y + OY, p), line: (a, b, c, f, p, w) => s.line(a + OX, b + OY, c + OX, f + OY, p, w), sprite: (r, x, y, l, f) => s.sprite(r, x + OX, y + OY, l, f) };
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const k = j * FW + i; if (!IN[k]) continue;
      const x = i - OX, y = j - OY; let t = TN[k] * st.gain, r = 0, bag = 0;
      if (d >= 2) t -= .16 * (vnoise(x * .16, y * .16, 9) - .35) * (d === 2 ? 1.6 : 1);
      /* bruised hollows under the eyes */
      for (const [ex, ey, rx, ry] of [[-20, 8.5, 9, 5.5], [14, 9.5, 11, 6]]) {
        const dx = (x - ex) / rx, dy = (y - ey) / ry, q = dx * dx + dy * dy; if (q < 1.5) bag = 1; if (q < 1) t -= st.bag * .62 * (1 - q);
      }
      if (d >= 2) {
        const bl = vnoise(x * .11 + 3, y * .13, 21) + (Math.hypot((x + 14) / 16, (y - 24) / 14) < 1 ? .13 : 0);
        if (bl > .72 && y > -18 && !bag) { r = 1; t -= .1; }
      }
      t -= .2 * smooth(24, 38, x - Math.abs(y - 6) * .12) * (t < .45 ? 1 : 0);
      if (d >= 2) { const hx = (x - 23 + (y - 28) * .35) / 10, hy = (y - 29) / 10, q = hx * hx + hy * hy; if (q < 1) t -= .3 * (1 - q); }
      t = flat(clamp(t + [.07, .09, .05, .055][d] * (t < .4 ? 1 : 0)), [.9, .9, .4, .8][d]);
      s.px(i, j, r ? raw(t) : skin(t));
    }
    /* contour of the lit side, broken, and the jaw */
    for (let y = -20; y < 58; y++) { const x = Math.round(pl.XL[y + OY]); L.px(x, y, C(BLACK)); }
    /* nose: shadow edge, wings, nostrils */
    L.sprite(['kk..', '.kkk'], -15, 23, { k: C(BLACK) });
    L.sprite(['..kkk.', '.kkkk.'], -5, 23, { k: C(BLACK) });
    L.line(4, 17, 5, 20, C(BLACK)); L.line(5, 20, 4, 23, C(BLACK));
    L.line(-17, 18, -17, 21, C(VIOLET)); L.px(-16, 22, C(BLACK));
    /* folds */
    if (!d) { L.line(-22, 8, -16, 9, C(VIOLET)); L.line(-15, 8, -13, 7, C(VIOLET)); L.line(6, 9, 11, 11, C(VIOLET)); L.line(12, 11, 17, 10, C(VIOLET)); }
    if (d >= 1) {
      const n = d + 1;
      s.curve([[7 + OX, 21 + OY], [11 + OX, 27 + OY], [13 + OX, 34 + OY + n]], C(BLACK), 1);
      if (d >= 2) s.curve([[-19 + OX, 21 + OY], [-22 + OX, 27 + OY], [-22 + OX, 34 + OY]], C(VIOLET), 1);
      s.curve([[-26 + OX, 8 + OY], [-20 + OX, 11 + OY], [-12 + OX, 8 + OY]], C(d > 1 ? BLACK : VIOLET), 1);
      s.curve([[5 + OX, 9 + OY], [12 + OX, 12 + OY], [22 + OX, 9 + OY]], C(BLACK), 1);
    }
    const fur = (e.furrow || 0);
    if (fur) { L.line(-7, -14, -8, -7, C(BLACK)); if (fur > 1) { L.line(-4, -15, -4, -7, C(d ? BLACK : VIOLET)); L.line(-9, -4, -5, -5, C(BLACK)); } }
    mouth(L, e, A);
    const dr = d === 3, sagR = dr ? 1.3 : 0;
    let oL = A.shut ? 0 : e.oL * (dr ? (e.furrow ? 1.12 : 1.36) : d === 2 ? .92 : d === 1 ? .9 : 1), oR = A.shut ? 0 : e.oR * (dr ? .86 : d === 2 ? .88 : d === 1 ? .86 : 1);
    if (tw) { oR = A.shut ? 0 : 1.25; }
    eye(L, { cx: -19, cy: 1, w: 15, side: -1, open: oL, lo: e.lo, gx: e.gx * .8, gy: e.gy, pup: e.pup * (dr ? .7 : 1), d, r: 3.7, slant: 0, sag: 0 });
    eye(L, { cx: 13, cy: 1, w: 18, side: 1, open: oR, lo: e.lo, gx: e.gx * (dr ? .75 : 1) + (tw ? 4 : 0), gy: e.gy + (tw ? -1 : 0), pup: e.pup * (dr ? .7 : 1), d, r: 4.2, slant: dr ? 1.5 : 0, sag: sagR });
    brow(L, -1, dr ? [e.bL[0] * 1.25 - 1, e.bL[1] * 1.2 - 2, e.bL[2] - 2, e.bL[3]] : e.bL, d, 1);
    brow(L, 1, dr ? [e.bR[0] * 1.2 + (tw ? -5 : 0), e.bR[1] * 1.2 + (tw ? -6 : 1), e.bR[2] + (tw ? -5 : 2.5), e.bR[3] + 3] : e.bR, d, 2);
    return s;
  }

  /* ------------------------------------------------------------------ hair */
  const dot = (s, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; s.hard[i] = c; s.ramp[i] = P; };
  /* one lock: black tapered body, strands inside it catching light in the sheen band */
  function lock(s, pts, w0, o = {}) {
    const c = sample(pts, 1), seed = o.seed || 1, n = o.n === undefined ? Math.max(1, Math.round(w0 / 2.6)) : o.n, a = o.sheen ? o.sheen[0] : .2, b = o.sheen ? o.sheen[1] : .45;
    const wd = t => w0 * (o.root === undefined ? smooth(-.35, .3, t) : lerp(o.root, 1, smooth(0, .4, t))) * Math.pow(1 - t, o.tip || .55);
    for (const [x, y, t] of c) { const r = Math.max(.5, wd(t) / 2), q = Math.ceil(r); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= r * r + .3) dot(s, x + i, y + j, BLACK); }
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? -.3 : lerp(-.82, .7, k / (n - 1)), h1 = hash(seed, k, 1), ph = hash(seed, k, 2) * .12;
      for (const [x, y, t, nx, ny] of c) {
        const w = wd(t) / 2; if (w < .8) continue;
        const in1 = t > a + ph && t < b + ph * 1.6, lit = o.lit === undefined ? .5 : o.lit;
        let col = -1;
        if (in1 && h1 < lit) col = BONE; else if (t > a - .1 && t < b + .28 + ph && h1 < lit + .35) col = VIOLET; else if (h1 > .55 && t < .9) col = PLUM;
        if (col >= 0) dot(s, x - nx * u * w, y - ny * u * w, col);
      }
    }
  }

  const HAIR = {};
  function build(A) {
    const { d, e, tw, breath, hd, sh } = A, st = STAGE[d], s = new Surface(W, H);
    const th = (st.tilt + (e.tilt || 0) * (d === 3 ? .5 : 1) + (tw ? 5 : 0)) * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
    const ax = st.x + (e.hx || 0) + (tw ? 3 : 0), ay = st.y + (e.dy || 0) - hd + (tw ? -2 : 0);
    const Q = (x, y, g = 0) => { const X = ax + x * cs - y * sn, Y = ay + x * sn + y * cs; return [X, Y + g]; };
    const sway = [0, .6, 1, .4][breath];
    /* fall: control points given in head space, but the lower they hang the more they follow gravity instead of tilt */
    const G = (x, y, k = .7) => { const q = Q(x, y); return y > 0 ? [q[0] + y * sn * k + sway * y / 60, q[1]] : q; };

    /* ---- hair behind the head ---- */
    const v = [2.5, 1, -1.5, -3][d], len = [44, 40, 26, 16][d];
    const back = [[-34, len], [-38 - v, 24], [-39 - v, 2], [-37 - v, -22], [-30 - v, -44], [-12, -57 - v], [0, -60 - v], [12, -58 - v], [33 + v, -50], [46 + v, -29], [49 + v, 0], [49 + v, 24], [45, len], [20, len + 6]].map(p => G(p[0], p[1]));
    s.poly(sample(back.concat([back[0]]), 3), C(BLACK));
    for (const [q, w, o] of backLocks(d, v)) lock(s, q.map(p => G(p[0], p[1])), w, o);

    body(s, A, Q);

    /* ---- the face ---- */
    const f = face(A), ta = Math.tan(th / 2);
    const bx = Math.round(ax), by = Math.round(ay);
    for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
      const k = j * FW + i; if (!f.ramp[k]) continue;
      const ly = j - OY, x1 = i - OX - Math.round(ta * ly), y1 = ly + Math.round(sn * x1), x2 = x1 - Math.round(ta * y1);
      const x = bx + x2, y = by + y1; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const q = y * W + x; s.tone[q] = f.tone[k]; s.ramp[q] = f.ramp[k]; s.hard[q] = f.hard[k];
    }
    hair(s, A, Q, G);
    return s;
  }

  /* long locks that make the outline: neat ends, then clumps, then strings */
  function backLocks(d, v) {
    const r = [];
    const nR = [8, 7, 7, 6][d], nL = [4, 4, 4, 3][d], w = [8, 7, 4.6, 3.4][d];
    for (let k = 0; k < nR; k++) {
      const x = lerp(16, 48 + v, k / (nR - 1)), h = hash(k, d, 7), h2 = hash(k, d, 8);
      const y = [60 + h * 5, 58 + h * 17, 42 + h * 48, 34 + h * 56][d], x2 = x + [-3 * k / 7, (h2 - .5) * 9, (h2 - .5) * 12, (h2 - .5) * 16][d];
      r.push([[[x, 0], [x + 1, 24], [lerp(x, x2, .5) + 1, lerp(24, y, .55)], [x2, y]], w, { seed: k + 80 + d, n: d < 2 ? 2 : 1, sheen: [.55, .7], lit: d ? .3 : 0, tip: d ? .5 : .3, root: 1 }]);
    }
    for (let k = 0; k < nL; k++) {
      const x = lerp(-26, -38 - v, k / (nL - 1)), h = hash(k, d, 9), h2 = hash(k, d, 10);
      const y = [58 - h * 4, 52 + h * 14, 40 + h * 32, 34 + h * 30][d], x2 = x + [2, (h2 - .3) * 8, (h2 - .5) * 10, (h2 - .6) * 12][d];
      r.push([[[x, 0], [x - .5, 24], [lerp(x, x2, .5), lerp(24, y, .55)], [x2, y]], w, { seed: k + 90 + d, n: d < 2 ? 2 : 1, sheen: [.3, .6], lit: d ? .5 : .2, tip: d ? .5 : .3, root: 1 }]);
    }
    return r;
  }
  function hair(s, A, Q, G) {
    const { d } = A;
    const L = (pts, w, o) => lock(s, pts.map(p => G(p[0], p[1])), w, o);
    const v = [2.5, 1, -1.5, -3][d];
    /* cap of hair over the skull, down to the hairline. In the last stages the parting has opened up */
    const hl = [                                              // hairline, right to left
      [[36, -18], [22, -34], [0, -39], [-20, -34]],
      [[36, -18], [24, -34], [8, -40], [-2, -44], [-12, -40], [-22, -34]],
      [[37, -16], [31, -30], [22, -40], [9, -47], [1, -54], [-6, -56], [-10, -48], [-20, -41], [-28, -30]],
      [[40, -12], [37, -28], [30, -41], [19, -49], [7, -54], [-2, -58], [-9, -58], [-16, -51], [-25, -41], [-30, -28]]][d];
    const cap = [[-34, -18], [-30 - v, -44], [-12, -57 - v], [0, -60 - v], [12, -58 - v], [33 + v, -50], [46 + v, -26], [44, -4]].concat(hl).map(p => Q(p[0], p[1]));
    s.poly(cap, C(BLACK));
    if (d) {                                                   // fine roots breaking the edge of it
      const nr = [0, 26, 34, 40][d];
      for (let k = 0; k < nr; k++) {
        const f = k / (nr - 1), x = lerp(30, -26, f), h = hash(k, d, 51), top = -56 + Math.pow(Math.abs(x) / 34, 2) * 16;
        const c = sample([[2 + x * .3, -56], [x * .8, top + 4], [x, top + 10 + h * [0, 14, 13, 16][d]]].map(p => Q(p[0], p[1])), .8);
        for (const p of c) if (hash(k, Math.round(p[2] * 12), 5) < .9) dot(s, p[0], p[1], h > .86 && p[2] > .3 ? VIOLET : BLACK);
      }
    }
    const R = [8, 7, 6, 5][d], side = [7, 6.5, 4.4, 3.2][d];
    for (let k = 0; k < R; k++) {                              // near side: from the parting over the temple and down
      const f = k / (R - 1), x = lerp([30, 30, 31, 32][d], 46 + v, f), h = hash(k, d, 2), y = [52 - h * 8, 60 - h * 18, 74 - h * 44, 76 - h * 56][d];
      L([[4, -56 - v], [x * .8, -50 + 3 * f], [x + 1, -24], [x + 1, 14], [x + [-1, 2, -3, -5][d] + (h - .5) * 4 * d, y]], side, { seed: k + 40 + d * 7, n: [3, 2, 2, 1][d], sheen: [[.2, .35], [.16, .3], [.15, .32], [.15, .4]][d], lit: [.4, .45, .55, .8][d], tip: [.35, .5, .8, .9][d] });
    }
    const Ln = [4, 3, 3, 3][d];
    for (let k = 0; k < Ln; k++) {                             // far side
      const f = k / (Ln - 1), x = lerp([-32, -31, -30, -29][d], -37 - v, f), h = hash(k, d, 4), y = [50 - k * 3, 58 - k * 9, 60 - k * 14, 50 - k * 12][d];
      L([[-8, -55 - v], [x * .8, -45], [x, -22], [x - 1 + d, 14], [x + 3 + (h - .5) * 3 * d, y]], [6, 5.5, 3.6, 2.6][d], { seed: k + 60 + d * 7, n: [3, 2, 1, 1][d], sheen: [.2, [.38, .34, .5, .6][d]], lit: [.7, .7, .7, .9][d], tip: [.35, .6, .8, .9][d] });
    }
    const fr = [
      [[-28, -9], [-23, -13], [-17, -15], [-11, -17], [-5, -15], [1, -17], [7, -18], [13, -16], [19, -16], [25, -13], [31, -6]],
      [[-27, -3], [-19, -11], [-12, -7], [-3, -14], [7, -9], [16, -14], [25, -9], [32, 6]],
      [[-26, 8], [-18, -9], [-10, 14], [2, -13], [11, -6], [21, -11], [29, 22]],
      [[-25, 16], [-14, -5], [-3, 31], [12, -9], [23, -3], [30, 36]]][d];
    fr.forEach(([x, y], k) => L([[-2 + x * .15, -55 - v], [x * .62, -46], [x * .95, -30], [x, y]], [9, 7.5, 4.6, 3][d], { seed: k + 10 + d * 9, n: [3, 3, 2, 1][d], sheen: [[.42, .62], [.42, .55], [.35, .6], [.3, .7]][d], lit: (x < 10 ? [.75, .6, .6, .7] : [.4, .4, .5, .6])[d], tip: [.45, .7, .85, .9][d] }));
    /* flyaways */
    const nf = [3, 7, 10, 14][d];
    for (let k = 0; k < nf; k++) {
      const h = hash(k, d, 31), m = k & 1 ? 1 : -1, x = m > 0 ? 40 + v : -34 - v, y = -46 + h * 50;
      const c = sample([[x - 6 * m, y - 8], [x + 3 * m + hash(k, 32) * 3 * m, y + 6], [x + (4 + hash(k, 33) * (3 + d)) * m, y + 16 + h * 10]].map(p => G(p[0], p[1])), .8);
      for (const p of c) dot(s, p[0], p[1], m < 0 && p[2] > .3 ? VIOLET : BLACK);
    }
  }

  /* ------------------------------------------------------------------ body */
  function body(s, A, Q) {
    const { d, sh } = A, st = STAGE[d], sl = st.slump, slip = d === 3;
    const nx = 105 - [0, 0, 0, 3][d], ny = 150 + sl * .55 - sh;        // pit of the neck
    const jl = Q(-14, 46), jr = Q(34, 34), out = C(BLACK);
    /* ---- neck and chest ---- */
    const skinT = (x, y) => clamp(1.04 - (x - (nx - 20)) / 44 - .75 * smooth(jl[1] + 24, jl[1] + 6, y - (x - jl[0]) * .3) + .25 * smooth(ny - 6, ny + 4, y) * smooth(nx + 26, nx - 6, x));
    s.poly([[jl[0] + 3, jl[1] - 12], [jr[0], jr[1] - 6], [jr[0] + 1, ny - 18], [nx + 40, ny - 4], [nx + 40, 199], [nx - 46, 199], [nx - 40, ny + 2], [nx - 20, ny - 11], [jl[0] + 5, jl[1] + 10]], (x, y) => skin(flat(skinT(x, y), .75)));
    s.curve([[jr[0] - 8, jr[1] + 8], [nx + 14, ny - 15], [nx + 4, ny + 1]], out, t => 2.4 - t);           // sternomastoid, near
    s.curve([[jr[0] - 5, jr[1] + 12], [nx + 18, ny - 12], [nx + 8, ny - 1]], C(VIOLET), 1);
    s.curve([[jl[0] + 9, jl[1] + 16], [nx - 11, ny - 9], [nx - 4, ny + 1]], C(d > 1 ? BLACK : VIOLET), 1);
    if (d > 1) s.curve([[nx + 2, ny - 20], [nx + 1, ny - 10], [nx, ny - 3]], C(PLUM), 1);
    s.sprite(['kkkk', '.kk.'], nx - 2, ny + 2, { k: out });
    s.curve([[nx - 6, ny + 3], [nx - 18, ny + 1], [nx - 38, ny - 4]], out, 1);                              // collarbones
    s.curve([[nx - 7, ny + 5 + (d > 1)], [nx - 18, ny + 4], [nx - 32, ny + 1]], C(VIOLET), d > 1 ? 2 : 1);
    s.curve([[nx + 6, ny + 2], [nx + 18, ny - 1], [nx + 36, ny - 7]], C(VIOLET), 1);
    s.curve([[nx + 6, ny + 3], [nx + 18, ny + 1], [nx + 36, ny - 4]], out, d > 1 ? 2 : 1);

    /* ---- t-shirt: grey once white ---- */
    const dip = [12, 13, 16, 20][d], cx0 = nx - [2, 2, 4, 9][d];
    const neckY = x => Math.max(ny - 5, ny + dip - Math.pow(Math.abs(x - cx0) / [34, 34, 36, 40][d], 2.3) * (dip + 5));
    const shirtT = (x, y) => {
      let t = 1.02 - Math.max(0, x - (nx - 26)) / 48;
      t -= .55 * smooth(.62, .8, vnoise((x + (y - ny) * .35 + 52) * .09, (y - ny) * .035 + 5, 12)) + .5 * smooth(8, 0, y - neckY(x) - 4) * smooth(nx - 30, nx + 10, x);
      t = clamp(t) * 2; const f = t % 1; return (Math.floor(t) + smooth(.3, .7, f)) / 2;
    };
    const x0 = nx - (slip ? 74 : 32), x1 = nx + 34;
    const shoulder = x => slip && x < nx - 34 ? ny - 4 + Math.pow((nx - 34 - x) / 40, 1.7) * 34 : -99;
    for (let x = x0; x <= x1; x++) {
      const n = Math.max(neckY(x), shoulder(x)), rim = shoulder(x) < neckY(x);
      for (let y = Math.round(n); y < H; y++) s.px(x, y, rim && y - n < 4 ? T((x & 1) ? clamp(.95 - Math.max(0, x - nx + 18) / 50) : .12, B) : T(shirtT(x, y), B));
      s.px(x, n - 1, out); if (rim) s.px(x, n + 4, out);
    }
    if (d >= 1) for (const [ox, oy, rx, ry, q] of [[-15, 8, 7, 4, 1], [-4, 15, 9, 5, 2], [-20, 21, 6, 6, 3]].slice(0, d)) {   // nobody has done a wash
      const f = (x, y) => Math.hypot((x - nx - ox) / rx, (y - ny - dip - oy) / ry) + (vnoise(x * .28, (y - ny) * .28 + 9, 4 + q) - .5) * .7;
      s.blot(nx + ox, ny + dip + oy, rx * 1.4, ry * 1.4, (x, y) => { const e = f(x, y); return e > 1 ? null : e > .72 ? C(x > nx + 1 ? BLACK : PLUM) : C(x > nx - 9 ? PLUM : VIOLET); }, q, .1);
    }

    /* ---- cardigan ---- */
    const drop = sl * .55, sy = ny + 2 + drop * .3;
    const fold = (cx, cy, dx, len, w) => { s.curve([[cx, cy], [cx + dx * .4, cy + len * .5], [cx + dx, cy + len]], out, t => w * Math.sin(Math.PI * Math.min(1, t * .85 + .12))); };
    const ribs = (lit, bend) => (x, y) => {
      const u = Math.round(x + bend * Math.pow((y - ny) / 46, 2) * 9), rib = (u & 3) === 0, purl = (u & 3) === 2 && ((y - Math.round(ny) + (u >> 2)) & 3) === 0;
      const m = vnoise(x * .045 + 7, (y - ny) * .03 + 5, 31);
      let t = lit ? 1 - .5 * smooth(.42, .56, m + (x - nx + 60) * .004) : .5 - .5 * smooth(.6, .74, m);
      if (rib) t -= .5; else if (purl) t -= .25;
      return T(clamp(t), V);
    };
    const band = (pts, w, lit) => {                          // ribbed edge: dark line, ticks, dark line
      const c = sample(pts, .5);
      for (const [x, y, t, ax, ay] of c) for (let k = -w; k <= w; k += .5) {
        const e = Math.abs(k) > w - .8, tick = Math.round(t * c.length * .5) % 3 === 0;
        s.px(x + ax * k, y + ay * k, e ? out : C(tick ? BLACK : lit ? (k > w * .35 ? BONE : VIOLET) : k > w * .4 ? VIOLET : PLUM));
      }
    };
    /* near front (shadow side) */
    s.poly(sample([[nx + 30, sy - 22], [nx + 44, sy - 13], [nx + 62, sy - 3 + drop], [nx + 78, sy + 10 + drop], [nx + 88, sy + 28 + drop], [nx + 94, 204]], 2).concat([[nx + 14, 204], [nx + 24, sy + 24]]), ribs(false, -1));
    fold(nx + 66, sy + 18 + drop, -8, 40, 5); fold(nx + 48, sy + 2, -10, 44, 3); fold(nx + 80, sy + 30 + drop, 3, 26, 3); fold(nx + 36, sy + 12, -3, 36, 2.4);
    s.curve([[nx + 69, sy + 18 + drop], [nx + 66, sy + 38 + drop], [nx + 63, sy + 58 + drop]], C(VIOLET), 1);
    band([[nx + 29, sy - 20], [nx + 31, sy - 4], [nx + 26, sy + 18], [nx + 20, sy + 54]], 3.4, false);
    for (const q of [12, 34]) { const bx = Math.round(nx + 26 - q * .13), by = Math.round(sy + q + 6); s.sprite(['..kkkk..', '.kvvppk.', 'kvpppppk', 'kvpkpkpk', 'kppppppk', 'kkppppkk', '.kkkkkk.', '..kkkk..'], bx - 4, by, { k: out, v: C(BONE), p: C(VIOLET) }); }
    /* far front (lit side); in the last stage it has slid off the shoulder */
    if (!slip) {
      s.poly(sample([[nx - 26, sy - 14], [nx - 40, sy - 7], [nx - 58, sy + 2 + drop], [nx - 74, sy + 15 + drop], [nx - 84, sy + 34 + drop], [nx - 88, 204]], 2).concat([[nx - 16, 204], [nx - 24, sy + 24]]), ribs(true, 1));
      fold(nx - 62, sy + 20 + drop, 6, 44, 5); fold(nx - 44, sy + 1, 8, 40, 2.6); fold(nx - 76, sy + 32 + drop, -2, 26, 3); fold(nx - 34, sy + 14, 4, 34, 2);
      band([[nx - 26, sy - 13], [nx - 30, sy], [nx - 26, sy + 20], [nx - 20, sy + 54]], 3.4, true);
    } else {
      const ax = nx - 72, ay = ny + 26;
      s.poly(sample([[nx - 36, ay + 18], [nx - 52, ay + 3], [ax + 4, ay - 3], [ax - 9, ay + 2], [ax - 15, ay + 14], [ax - 17, 204]], 2).concat([[nx - 22, 204]]), ribs(true, 1));
      fold(ax + 6, ay + 4, 8, 40, 5); fold(ax + 24, ay + 6, 4, 34, 4); fold(ax - 8, ay + 10, 1, 30, 3);
      band([[ax - 11, ay + 4], [ax + 4, ay - 1], [nx - 50, ay + 5], [nx - 36, ay + 20], [nx - 30, ay + 44]], 3.6, true);
    }
  }

  /* ---------------------------------------------------------- silhouette rim */
  function finish(s) {
    const o = s.resolve(), seen = new Uint8Array(W * H);
    /* close pinholes: any small pocket of nothing shut inside the figure becomes hair-black. Real gaps stay open */
    for (let k = 0; k < W * H; k++) {
      if (o[k] !== CLEAR || seen[k]) continue;
      const st = [k], all = []; let edge = false; seen[k] = 1;
      while (st.length) {
        const i = st.pop(), x = i % W, y = (i / W) | 0; all.push(i);
        if (!x || !y || x === W - 1 || y === H - 1) edge = true;
        if (x && !seen[i - 1] && o[i - 1] === CLEAR) { seen[i - 1] = 1; st.push(i - 1); }
        if (x < W - 1 && !seen[i + 1] && o[i + 1] === CLEAR) { seen[i + 1] = 1; st.push(i + 1); }
        if (y && !seen[i - W] && o[i - W] === CLEAR) { seen[i - W] = 1; st.push(i - W); }
        if (y < H - 1 && !seen[i + W] && o[i + W] === CLEAR) { seen[i + W] = 1; st.push(i + W); }
      }
      if (!edge && all.length < 30) for (const i of all) o[i] = BLACK;
    }
    const src = o.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (src[i] === CLEAR) continue;
      const l = x > 0 && src[i - 1] === CLEAR, r = x < W - 1 && src[i + 1] === CLEAR, u = y > 0 && src[i - W] === CLEAR;
      if (r || (u && x > 100)) o[i] = hash(x >> 1, y >> 2, 8) < .85 ? VIOLET : PLUM;
      else if (l || u) o[i] = hash(x >> 1, y >> 2, 8) < .6 ? VIOLET : BLACK;
    }
    /* one hard black line outside everything, so she lifts off patterned walls */
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (src[i] === CLEAR && ((x && src[i - 1] !== CLEAR) || (x < W - 1 && src[i + 1] !== CLEAR) || (y && src[i - W] !== CLEAR) || (y < H - 1 && src[i + W] !== CLEAR))) o[i] = BLACK;
    }
    return o;
  }

  /* ------------------------------------------------------------------- API */
  const cache = new Map(), MAX = 80;
  function frame(q = {}) {
    const d = clamp((q.decay | 0), 0, 3), name = EXPR[q.expr] ? q.expr : 'neutral', breath = (q.breath | 0) & 3;
    const open = clamp(q.mouth | 0, 0, 2), blink = !!q.blink, tw = q.twitch && d === 3 ? 1 : 0;
    const key = d + name + breath + open + (blink ? 'b' : '-') + tw;
    let r = cache.get(key);
    if (r) { cache.delete(key); cache.set(key, r); return r; }
    const s = build({ d, e: EXPR[name], name, breath, open, tw, shut: blink || name === 'closed', sh: [0, 1, 2, 1][breath], hd: [0, 0, 1, 1][breath] });
    r = { w: W, h: H, data: finish(s) };
    cache.set(key, r);
    if (cache.size > MAX) cache.delete(cache.keys().next().value);
    return r;
  }
  for (let d = 0; d < 4; d++) plate(d);                        // sculpt the four heads up front so no frame hitches
  frame({});                                                    // and draw her once, so the first real frame is already warm
  BW.mara = { frame };
})();
