/* KEEP IT DOWN :: ruin.js
   What is under the skin, and how the skin comes off it. bust.js draws the face; from stage 1 on this goes to work on that drawing.
     flesh   the same head with nothing on it: muscle running the way muscle runs, whole eyeballs, the teeth back to the molars, bone where it has gone that far
     field   where the skin is missing (> 0). oval and tear cut it
     lay     puts the skin back over the flesh: slid out of place, cut edges with a thickness to them, a shadow under the edge
     globe, row, maw   an eyeball, a row of teeth, a mouth that no longer shuts
   Coordinates are the face's own: 0,0 between the eyes, y down, lit from the upper left. */
(function () {
  const KD = globalThis.KD, { T, C, hash, vnoise, clamp, lerp, smooth } = KD, { B, V, S, F, R, X } = KD.R, BLACK = 0, BONE = 1, SAGE = 2, MUST = 3, SCAB = 4, RED = 5;

  KD.ruin = ({ FW, FH, OX, OY, sample, Surface }) => {
    const at = (x, y) => { x = Math.round(x + OX); y = Math.round(y + OY); return x < 0 || y < 0 || x >= FW || y >= FH ? -1 : y * FW + x; };
    const pen = s => ({ s, px: (x, y, p) => s.px(x + OX, y + OY, p), line: (a, b, c, d, p, w) => s.line(a + OX, b + OY, c + OX, d + OY, p, w), curve: (q, p, w) => s.curve(q.map(v => [v[0] + OX, v[1] + OY]), p, w), poly: (q, p) => s.poly(q.map(v => [v[0] + OX, v[1] + OY]), typeof p === 'function' ? (x, y) => p(x - OX, y - OY) : p) });

    /* onto the steps of the raw ramp (ink, scab, red, bone), so it is planes and not speckle */
    const step = (t, k = .82) => { const u = clamp(t) * 3, n = Math.min(2, Math.floor(u)), f = u - n; return (n + lerp(f, smooth(.34, .66, f), k)) / 3; };
    const tooth = (t, k = .8) => { const u = clamp(t) * 2, n = Math.min(1, Math.floor(u)), f = u - n; return (n + lerp(f, smooth(.36, .64, f), k)) / 2; };
    /* ---------------------------------------------------------- where it is gone */
    const field = () => new Float32Array(FW * FH).fill(-99);
    const cut = (f, x, y, v) => { const k = at(x, y); if (k >= 0 && v > f[k]) f[k] = v; };
    const oval = (f, cx, cy, rx, ry, o = {}) => { const { rot = 0, rag = 2, seed = 1 } = o, cs = Math.cos(rot), sn = Math.sin(rot), m = Math.max(rx, ry) + 6, r = Math.min(rx, ry); for (let y = Math.round(cy - m); y <= cy + m; y++) for (let x = Math.round(cx - m); x <= cx + m; x++) { const a = (x - cx) * cs + (y - cy) * sn, b = (y - cy) * cs - (x - cx) * sn; cut(f, x, y, (1 - Math.hypot(a / rx, b / ry)) * r + (vnoise(x * .3 + 9, y * .3 + 9, seed) - .5) * 2 * rag); } };
    const tear = (f, pts, w, o = {}) => { const { rag = 2, seed = 1 } = o; for (const [cx, cy, t] of sample(pts, 1)) { const r = typeof w === 'function' ? w(t) : w * Math.pow(Math.sin(Math.PI * clamp(t * .94 + .03)), .6), m = Math.ceil(r + 4); for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) { const x = Math.round(cx) + i, y = Math.round(cy) + j; cut(f, x, y, r - Math.hypot(x - cx, y - cy) + (vnoise(x * .34 + 5, y * .34 + 5, seed) - .5) * 2 * rag * Math.min(1, r / 3)); } } };

    /* ---------------------------------------------------------------- parts */
    /* o: R how big, ir iris, pup, gx gy where it looks, red 0..1 how much blood in it, milk clouded over */
    const globe = (L, cx, cy, o = {}) => {
      const { R: r = 9, ir = 3.6, pup = 1.4, gx = 0, gy = 0, red = .4, milk = 0, seed = 1 } = o, ix = cx + gx, iy = cy + gy;
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
        const dx = (x - cx) / r, dy = (y - cy) / r, q = dx * dx + dy * dy; if (q > 1.16) continue; if (q > .9) { L.px(x, y, C(BLACK)); continue; }
        const l = clamp(.62 - .5 * dx - .42 * dy + .3 * Math.sqrt(1 - q)), e = Math.hypot(x - ix, y - iy);
        if (e < pup && !milk) L.px(x, y, C(BLACK)); else if (e < ir) L.px(x, y, milk ? T(.5 + .3 * l, B) : e > ir - 1 ? C(BLACK) : C(y > iy ? MUST : SAGE)); else L.px(x, y, T(clamp(l * 1.05), red > .85 ? R : S));
      }
      /* vessels come in from the rim and fork */
      for (let k = 0; k < 5 + red * 9; k++) { let a = hash(k, seed, 1) * 6.283, q = r * .92, b = (hash(k, seed, 2) - .5) * .3; const n = 3 + hash(k, seed, 3) * r * .55; for (let i = 0; i < n; i++) { const x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q; if (Math.hypot(x - ix, y - iy) > ir + .6) L.px(x, y, C(i < 2 || red < .3 ? SCAB : RED)); q -= 1; a += b * .5 + (hash(k, i, seed) - .5) * .28; } }
      const hx = Math.round(ix - ir * .45), hy = Math.round(iy - ir * .55); L.px(hx, hy, C(BONE)); L.px(hx + 1, hy, C(BONE)); L.px(hx, hy + 1, C(BONE)); if (r > 9) { L.px(Math.round(cx - r * .5), Math.round(cy - r * .55), C(BONE)); L.px(Math.round(cx - r * .5) + 1, Math.round(cy - r * .55), C(BONE)); }
    };
    /* teeth along y(x), from x0 to x1. dir 1 hangs down, -1 stands up. mid: which x is the front of the mouth; they widen into molars away from it */
    const row = (L, x0, x1, y, o = {}) => {
      const { h = 6, dir = 1, mid = -5, seed = 1, gum = 4, miss = .06, bad = .2, dark = 0 } = o; let x = x0;
      while (x < x1) {
        const away = Math.abs(x - mid), w = Math.round((away > 17 ? 5.4 : away > 9 ? 3.6 : 4.4) + hash(Math.round(x), seed, 1) * 1.4), len = h * (away > 9 && away < 14 ? 1.18 : away > 17 ? .82 : 1) * lerp(.8, 1.12, hash(Math.round(x), seed, 2)), tilt = (hash(Math.round(x), seed, 5) - .5) * 1.6, gone = hash(Math.round(x), seed, 3) < miss, rot = hash(Math.round(x), seed, 4) < bad, sh = dark + .26 * smooth(mid + 2, mid + 30, x);
        for (let i = 0; i < w; i++) { const X = x + i, Y = y(X), u = i / (w - 1 || 1), scal = 1.6 * Math.sin(Math.PI * u); if (X >= x1) break;
          for (let j = -gum; j < len + 1; j++) { const py = Math.round(Y + dir * j), px = Math.round(X + tilt * Math.max(0, j) / h); if (j < scal - 1) { L.px(px, py, C(j < 1 - gum ? BLACK : u > .75 || sh + (j + gum) * .05 > .42 ? SCAB : u < .3 && j === 2 - gum && sh < .2 ? BONE : RED)); continue; } if (gone) { L.px(px, py, C(BLACK)); continue; } const end = len - 1.1 * Math.abs(u - .5) * 2; if (j > end) { L.px(px, py, C(BLACK)); continue; } if (i === w - 1) { L.px(px, py, C(BLACK)); continue; } const t = 1.04 - sh - (u > .6 ? .4 : 0) - (j < scal + 1 ? .36 : 0) - (rot ? .34 : 0); L.px(px, py, rot && hash(X >> 1, j >> 1, seed) < .3 ? C(SCAB) : T(tooth(t, 1), S)); } }
        x += w;
      }
    };
    /* a mouth hanging open. up, low: the lip lines, left to right. o: teeth {u, l} heights, tongue 0..1, lip thickness, raw */
    const maw = (L, up, low, o = {}) => {
      const u = sample(up, .5), l = sample(low, .5), { hu = 6, hl = 5, tongue = 1, lip = 3, raw = 0, paint = 0, seed = 1, mid = -5, miss = .1, bad = .25 } = o, yu = x => { let b = u[0], m = 99; for (const q of u) { const e = Math.abs(q[0] - x); if (e < m) { m = e; b = q; } } return b[1]; }, yl = x => { let b = l[0], m = 99; for (const q of l) { const e = Math.abs(q[0] - x); if (e < m) { m = e; b = q; } } return b[1]; };
      const x0 = Math.min(u[0][0], l[0][0]), x1 = Math.max(u[u.length - 1][0], l[l.length - 1][0]), poly = u.map(q => [q[0], q[1]]).concat(l.slice().reverse().map(q => [q[0], q[1]])), inside = (x, y) => y > yu(x) && y < yl(x);
      L.poly(poly, C(BLACK)); const clip = Object.assign({}, L, { px: (x, y, p) => { if (inside(x, y) && x > x0 && x < x1) L.px(x, y, p); } }), deep = Math.max(...l.map(q => q[1])) - Math.min(...u.map(q => q[1]));
      /* the back of it */
      for (let y = Math.floor(yu((x0 + x1) / 2)); y < yu((x0 + x1) / 2) + deep; y++) for (let x = Math.ceil(x0); x < x1; x++) { const v = (y - yu(x)) / (yl(x) - yu(x) + .01), e = 1 - Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2)); if (v > 0 && v < 1) clip.px(x, y, T(clamp(.3 * (1 - e) + .1 * v), X)); }
      if (tongue && deep > 12) { const cx = lerp(x0, x1, .48), cy = yl(cx) - deep * .05, rx = (x1 - x0) * .4, ry = deep * .36 * tongue; for (let y = Math.floor(cy - ry); y < cy + ry; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) { const a = (x - cx) / rx, b = (y - cy) / ry, q = a * a + b * b; if (q < 1) clip.px(x, y, q > .86 ? C(BLACK) : T(step(.62 - .34 * a - .4 * b - .36 * Math.exp(-(((a + b * .1) * 6) ** 2)) - .34 * vnoise(x * .5, y * .5, 4), .9), R)); } }
      if (hu) row(clip, Math.round(x0) + 1, x1, yu, { h: hu, dir: 1, mid, seed, miss, bad }); if (hl) row(clip, Math.round(x0) + 3, x1 - 2, yl, { h: hl, dir: -1, mid, seed: seed + 5, miss, bad, dark: .12 });
      /* spit, or worse, between the two */
      for (let k = 0; k < (o.strings || 0); k++) { const x = lerp(x0 + 4, x1 - 6, hash(k, seed, 9)), a = yu(x) + hu, b = yl(x) - hl; for (let y = a; y < b; y++) clip.px(x + Math.sin((y - a) / (b - a) * 3.14) * (hash(k, seed, 8) * 3 - 1.5), y, C(hash(k, y | 0, 3) < .7 ? (raw ? SCAB : MUST) : BONE)); }
      /* lips: thick, lit from above on the lower one */
      const rim = (c, side) => { for (const [x, y, t] of c) { const w = lip * Math.sin(Math.PI * clamp(t * .92 + .04)) + .6; for (let j = 0; j < w; j++) { const v = j / w, Y = y + side * j; L.px(x, Y, paint ? C(side > 0 && t > .2 && t < .5 && v > .3 && v < .6 ? RED : SCAB) : side > 0 ? T(clamp((raw ? .9 : 1.02) - .5 * smooth(.3, .8, t) - .5 * v), raw ? R : F) : T(clamp(.5 - .25 * t + .2 * v), raw ? R : F)); } L.px(x, y + side * w, side > 0 ? C(BLACK) : C(t < .5 ? MUST : SAGE)); } }; rim(u, -1); rim(l, 1);
    };
    /* a tongue that has stopped being held in: root to tip */
    const loll = (L, pts, w) => { const c = sample(pts, .4), wd = t => w * (t > .8 ? Math.sqrt(Math.max(0, 1 - ((t - .8) / .2) ** 2)) : lerp(.86, 1, t / .8)); for (const g of [1, 0]) for (const [x, y, t, nx, ny] of c) { const r = wd(t) + g; for (let k = -r; k <= r; k += .4) { const v = -k * Math.sign(nx || 1) / r, X = x + nx * k, Y = y + ny * k; L.px(X, Y, g ? C(BLACK) : Math.abs(v + .08) < .1 && t < .86 ? C(BLACK) : T(step(.84 + .42 * v - .3 * smooth(.35, 0, t) - .3 * vnoise(X * .5, Y * .5, 4), .9), R)); } } };
    /* something running down from x, y */
    const run = (L, x, y, n, o = {}) => { const c = o.c === undefined ? RED : o.c; for (let i = 0; i < n; i++) { L.px(x, y + i, C(i < n - 2 && hash(i, x | 0, 7) < .35 ? SCAB : c)); if (hash(i, x | 0, 8) < .07) x += hash(i, 3) < .5 ? -1 : 1; } L.px(x - 1, y + n - 1, C(c)); L.px(x, y + n, C(c)); L.px(x - 1, y + n - 2, C(c === SCAB ? SCAB : BONE)); };
    /* thread through both sides of a cut */
    const stitch = (L, pts, n, w = 5) => { const c = sample(pts, .5); for (let k = 0; k < n; k++) { const v = c[Math.round((k + .7) / (n + .4) * (c.length - 1))], j = (hash(k, 5) - .5) * 2; L.line(v[0] - v[3] * w + j, v[1] - v[4] * w, v[0] + v[3] * w, v[1] + v[4] * w + j, C(BLACK)); L.px(v[0] - v[3] * w + j, v[1] - v[4] * w - 1, C(BLACK)); L.px(v[0] + v[3] * w, v[1] + v[4] * w + j + 1, C(SCAB)); } };

    /* ------------------------------------------------------- the head without it */
    /* o.eyes [{x, y, ...globe}], o.teeth {x0, x1, y, h, open}, o.bone (x, y) -> 0..1, o.fat 0..1 */
    function flesh(pl, o) {
      const s = new Surface(FW, FH), L = pen(s), ey = o.eyes || [], my = o.my || 38, fat = o.fat === undefined ? .5 : o.fat;
      for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) {
        const k = j * FW + i; if (!pl.IN[k]) continue; const x = i - OX, y = j - OY, t = pl.TN[k]; let u, v;
        const a = ey.length ? Math.hypot((x - ey[0].x) / 1.1, y - ey[0].y) : 99, b = ey.length > 1 ? Math.hypot((x - ey[1].x) / 1.1, y - ey[1].y) : 99, m = Math.hypot((x + 4) / 1.7, y - my);
        if (a < 17 || b < 17) { const q = a < b ? ey[0] : ey[1]; u = Math.min(a, b); v = Math.atan2(y - q.y, x - q.x) * 9; } else if (m < 14) { u = m; v = Math.atan2(y - my, x + 4) * 9; } else if (y < -13) { u = x + y * .12; v = y; } else { const side = x < -4 ? -1 : 1, dx = -side * .5, dy = .87; u = (x + 4) * dy - (y - 10) * dx; v = (x + 4) * dx + (y - 10) * dy; }
        const f = vnoise(u * .85 + 40, v * .1 + 40, 3) * .62 + vnoise(u * .36 + 9, v * .07 + 9, 4) * .38, bone = o.bone ? o.bone(x, y) : 0;
        if (bone > 0) { const e = bone < 1.6, crack = Math.abs(vnoise(x * .09, y * .09, 77) - .5) < .012; s.px(i, j, e ? C(hash(x, y, 2) < .5 ? SCAB : RED) : crack ? C(BLACK) : T(tooth(t * 1.02 + .12 - .5 * smooth(.45, .75, vnoise(x * .16, y * .16, 6)) - (bone < 3.4 ? .3 : 0), .7), S)); continue; }
        const lard = vnoise(x * .16 + 3, y * .2 + 3, 14); if (lard > 1 - fat * .4 && y > 2) { s.px(i, j, T(tooth(t * .9 + .5 * vnoise(x * .7, y * .7, 5) - .2), S)); continue; }
        s.px(i, j, T(step((t * .8 + .22) * (.12 + 1.25 * f)), R));
      }
      if (o.under) o.under(L); if (o.teeth) { const q = o.teeth, c = x => (x + 5) * (x + 5) * -.004, U = x => q.y + c(x), D = x => q.y + (q.h || 6) * 1.5 + (q.open || 0) + c(x) * 1.3 + 5; for (let x = q.x0; x < q.x1; x++) for (let y = Math.round(U(x)) - 1; y < D(x); y++) L.px(x, y, C(BLACK)); row(L, q.x0, q.x1, U, { h: q.h || 6, dir: 1, seed: q.seed || 3, miss: q.miss, bad: q.bad }); row(L, q.x0 + 2, q.x1 - 2, D, { h: (q.h || 6) * .85, dir: -1, seed: (q.seed || 3) + 4, miss: q.miss, bad: q.bad, dark: .1 }); }
      for (const q of ey) { for (let j = -14; j <= 14; j++) for (let i = -15; i <= 15; i++) { const e = Math.hypot(i / 1.1, j); if (e < (q.R || 9) + 2.4 && at(q.x + i, q.y + j) >= 0) L.px(q.x + i, q.y + j, e > (q.R || 9) + 1 && j > 0 && hash(i, j, 3) < .6 ? C(RED) : C(BLACK)); } globe(L, q.x, q.y, q); }
      return s;
    }
    /* o: hole field, slip (x, y) -> [dx, dy] how far the skin that belongs here has moved, strands */
    function lay(skin, under, hole, o = {}) {
      const out = new Surface(FW, FH), on = new Int32Array(FW * FH).fill(-1), slip = o.slip;
      for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { let a = i, b = j; if (slip) { const q = slip(i - OX, j - OY); a = Math.round(i - q[0]); b = Math.round(j - q[1]); } if (a < 0 || b < 0 || a >= FW || b >= FH) continue; const k = b * FW + a; if (skin.ramp[k]) on[j * FW + i] = hole[k] <= 0 ? k : -2; }
      const put = (k, p, src) => { out.ramp[k] = src.ramp[p]; out.tone[k] = src.tone[p]; out.hard[k] = src.hard[p]; }, col = (k, c) => { out.ramp[k] = 1; out.hard[k] = c; };
      for (let j = 3; j < FH - 3; j++) for (let i = 3; i < FW - 3; i++) {
        const k = j * FW + i, open = q => on[q] < 0 && under.ramp[q] > 0;
        if (on[k] >= 0) { put(k, on[k], skin); if (open(k - 1) || open(k - FW)) col(k, hash(i, j, 4) < .8 ? BONE : MUST); else if (open(k - 2) || open(k - FW * 2)) col(k, MUST); else if (open(k + 1) || open(k + FW)) col(k, hash(i, j, 4) < .7 ? SCAB : BLACK);
          /* slack skin hanging clear of the jaw */ else if (slip && !under.ramp[k] && (on[k + 1] < 0 || on[k + FW] < 0 || on[k - 1] < 0)) col(k, BLACK); continue; }
        if (!under.ramp[k]) { if (on[k] === -2) col(k, BLACK); continue; } put(k, k, under); let sh = 9; for (let q = 1; q < 6; q++) if (on[k - q - q * FW] >= 0 || on[k - q * FW] >= 0) { sh = q; break; } if (sh === 1) col(k, BLACK); else if (sh < 6) { if (out.hard[k] === 255) out.tone[k] *= lerp(1, [0, 0, .35, .55, .72, .88][sh], o.shade === undefined ? 1 : o.shade); else if (sh < 3 && o.shade !== 0 && out.hard[k] !== BLACK) col(k, SCAB); }
      }
      return out;
    }
    /* threads of skin still holding across a gap */
    const strands = (s, list) => { const L = pen(s); for (const [x0, y0, x1, y1, w = 2, sag = 2] of list) { const q = [[x0, y0], [(x0 + x1) / 2 + sag * .3, (y0 + y1) / 2 + sag], [x1, y1]]; L.curve(q, C(BLACK), t => w + 2.4 - w * .5 * Math.sin(Math.PI * t)); L.curve(q, C(SCAB), t => w - w * .5 * Math.sin(Math.PI * t)); L.curve(q.map(p => [p[0] - .6, p[1] - .6]), C(MUST), 1); } };
    return { loll, pen, field, oval, tear, globe, row, maw, run, stitch, flesh, lay, strands, at };
  };
})();
