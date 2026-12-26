/* BAD WINTER :: spiral.js
   The coffee, made again. Three passes: veins off the wall onto her; skin that won't come off the plaster; one thing.
   The mass is a height field (folds round one centre, cords, buried objects) lit once, then moved every frame through small
   tables: a beat that travels outward, a slow breath, bruise bands that slide, red that runs along the veins.
   `cover` says how soon each pixel of the picture is taken. Her eye and her mouth go last. */
(function () {
  const BW = globalThis.BW, { hash, vnoise, clamp, smooth, lerp, bayer } = BW, RAMPS = BW.RAMPS, { P, R, V, M, S } = BW.R;
  const BLACK = 0, BONE = 1, PLUM = 2, VIOLET = 3, DRIED = 4, RED = 5, CLEAR = 255, TAU = Math.PI * 2;

  /* walk a smooth curve through pts, one step per pixel: f(x, y, t 0..1, length so far) */
  function walk(pts, f) {
    const at = i => pts[clamp(i, 0, pts.length - 1)], n = pts.length - 1; let len = 0, px = pts[0][0], py = pts[0][1];
    for (let s = 0; s < n; s++) {
      const a = at(s - 1), b = at(s), c = at(s + 1), d = at(s + 2), m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 1.3));
      for (let k = 0; k < m; k++) {
        const t = k / m, g = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t), x = g(0), y = g(1);
        len += Math.hypot(x - px, y - py); px = x; py = y; f(x, y, (s + t) / n, len);
      }
    }
  }

  /* ------------------------------------------------------------------ veins */
  /* thin veins growing along given paths, throwing off branches. Each pixel knows when it arrives and where it is on the run */
  function grow(paths, seed) {
    const px = new Map(), put = (x, y, c, o, p) => { x = Math.round(x); y = Math.round(y); const k = (y + 500) * 4096 + x + 500, q = px.get(k); if (!q || (c !== BLACK && q[2] === BLACK) || (c === RED && q[2] !== RED)) px.set(k, [x, y, c, q ? Math.min(q[3], o) : o, p]); };
    paths.forEach((path, i) => {
      const wide = path.w || 1.6, o0 = path.from || 0, o1 = path.to || 1;
      const run = (pts, w, a, b, id, depth) => {
        const buds = []; let next = 9 + hash(id, 1, seed) * 12;
        walk(pts, (x, y, t, len) => {
          const o = lerp(a, b, t), k = w * (1 - t * .65), wob = (vnoise(len / 7, id, seed) - .5) * 4.4, X = x + wob, Y = y + (vnoise(len / 7, id + 50, seed) - .5) * 4.4;
          put(X, Y + 1, BLACK, o, len); if (k > .9) put(X - 1, Y, BLACK, o, len);
          if (k > 1.25) put(X + 1, Y, DRIED, o, len);
          put(X, Y, depth ? (hash(id, 4, seed) > .55 ? VIOLET : RED) : RED, o, len);
          if (len > next && depth < 2) { next = len + 8 + hash(id, len | 0, seed) * (depth ? 15 : 19); buds.push([X, Y, t, len, o]); }
        });
        buds.forEach(([x, y, t, len, o], q) => {
          const h = hash(id * 13 + q, 7, seed), l = (depth ? 9 : 16) + h * (depth ? 12 : 26), e = pts[Math.min(pts.length - 1, 1 + (t * (pts.length - 1) | 0))], dir = Math.atan2(e[1] - y, e[0] - x) + (hash(id, q, seed + 3) > .5 ? 1 : -1) * (.5 + h * .8), bend = dir + (hash(q, id, seed + 4) - .5) * 1.6;
          run([[x, y], [x + Math.cos(dir) * l * .5, y + Math.sin(dir) * l * .5], [x + Math.cos(dir) * l * .5 + Math.cos(bend) * l * .5, y + Math.sin(dir) * l * .5 + Math.sin(bend) * l * .5]], w * .55, o, Math.min(1, o + l / 170), id * 13 + q + 100, depth + 1);
        });
      };
      run(path.pts, wide, o0, o1, i + 1, 0);
    });
    return [...px.values()];
  }
  /* k 0..1 how far they have come. Something runs along them outward */
  function drawVeins(veins, k, t, calm, set) {
    for (const [x, y, c, o, p] of veins) {
      if (o > k) continue; const q = calm ? .5 : ((p - t * .045) % 74 + 74) % 74;
      set(x, y, c === BLACK ? BLACK : q < 9 && c !== DRIED ? RED : c === RED ? (q > 40 ? DRIED : RED) : c);
    }
  }
  const cached = {}, once = (k, f) => cached[k] || (cached[k] = f());
  /* kitchen, in room pixels: from the stain behind the toaster to her shoulders, her collar and the ends of her hair */
  const onHer = () => once('her', () => grow([
    { pts: [[134, 66], [182, 104], [224, 150], [262, 192], [276, 197]], w: 2.4, to: .7 },
    { pts: [[140, 58], [196, 96], [240, 140], [276, 176], [306, 184], [330, 190]], w: 2, to: .85 },
    { pts: [[132, 50], [200, 30], [268, 34], [300, 48], [306, 72]], w: 1.8, to: .9 },
    { pts: [[200, 30], [290, 14], [372, 30], [398, 96], [404, 158], [392, 188], [372, 196]], w: 2, from: .1 },
    { pts: [[480, 96], [440, 132], [412, 172], [398, 200]], w: 1.8, from: .25 },
    { pts: [[196, 96], [250, 100], [292, 128], [299, 152]], w: 1.4, from: .4 },
  ], 11));
  /* the mug, close up, in the prop's own 112 pixels */
  const onMug = () => once('mug', () => grow([
    { pts: [[111, 6], [104, 22], [95, 34], [97, 50], [90, 64], [80, 70]], w: 2.2 },
    { pts: [[111, 84], [102, 74], [93, 66], [82, 58], [72, 60]], w: 1.8, from: .15 },
    { pts: [[1, 62], [12, 66], [22, 58], [34, 66]], w: 1.6, from: .3 }, { pts: [[1, 30], [10, 40], [18, 44]], w: 1.4, from: .5 },
  ], 23));
  /* NARRATOR, in their own 270 */
  const onMe = () => once('me', () => grow([
    { pts: [[-60, 120], [-20, 176], [18, 228], [52, 232], [92, 222], [104, 200]], w: 2.4, to: .8 },
    { pts: [[-60, 210], [-10, 236], [40, 250], [96, 244]], w: 2, to: .9 },
    { pts: [[330, 90], [290, 160], [252, 222], [206, 226], [180, 212], [172, 190]], w: 2.4, from: .1 },
    { pts: [[330, 220], [276, 240], [226, 246], [176, 240]], w: 1.8, from: .2 },
    { pts: [[-60, 60], [-6, 74], [40, 96], [66, 130]], w: 1.6, from: .35 },
    { pts: [[52, 232], [88, 214], [98, 188], [92, 166], [100, 148]], w: 1.8, from: .45 }, { pts: [[206, 226], [186, 200], [184, 172], [176, 152]], w: 1.6, from: .5 },
  ], 37));

  /* --------------------------------------------------------------- the mass */
  /* w, h: screen. (hx, hy): where her portrait's top left corner is on it. Rows go on past the bottom so the whole thing can tilt */
  const MORE = 100; let last = null, job = null;
  /* it takes a while to make, so it is made in slices while the first pot is on. ms: how long this slice may take */
  function build(w, h, hx, hy, tall, ms = Infinity) {
    const key = [w, h, hx, hy].join(); if (last && last.key === key) return last;
    if (!job || job.key !== key) job = { key, it: make(key, w, h, hx, hy, tall) };
    const t = Date.now(); let q; do q = job.it.next(); while (!q.done && Date.now() - t < ms);
    if (!q.done) return null; job = null; return last = q.value;
  }
  function* make(key, w, h, hx, hy, tall) {
    const H = h + MORE, N = w * H, hgt = new Float32Array(N), cov = new Float32Array(N).fill(1), skin = new Float32Array(N), vein = new Uint8Array(N), run = new Uint8Array(N), hard = new Uint8Array(N).fill(CLEAR), pit = new Float32Array(N), paper = new Uint8Array(N);
    const X0 = hx + 88, Y0 = hy + 112, put = (x, y, f) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < H) f(y * w + x, x, y); };
    const disc = (cx, cy, r, f) => { for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, cx + r); x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d <= 1) f(y * w + x, d, x, y); } };

    /* folds: cells in (angle, log distance), so every lump leans toward the middle. The creases are where two of them meet */
    const NA = 15, dist = new Float32Array(N);
    for (let y = 0, i = 0; y < H; y++) { if (!(y & 7)) yield; for (let x = 0; x < w; x++, i++) {
      const wx = (vnoise(x / 34, y / 34, 1) - .5) * 46, wy = (vnoise(x / 34, y / 34, 2) - .5) * 46, dx = x + wx - X0, dy = (y + wy - Y0) * 1.12, r = Math.hypot(dx, dy) + 14; dist[i] = Math.hypot(x - X0, y - Y0);
      const u = (Math.atan2(dy, dx) / TAU + .5) * NA, v = Math.log(r) * 2.9, ui = Math.floor(u), vi = Math.floor(v); let a = 9, b = 9;
      for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const cu = ((ui + p) % NA + NA) % NA, e = Math.hypot(ui + p + .15 + .7 * hash(cu, vi + q, 5) - u, vi + q + .15 + .7 * hash(cu, vi + q, 6) - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
      const gap = clamp((b - a) * 1.7); hgt[i] = 15 * Math.sqrt(1 - (1 - gap) * (1 - gap)) * (.65 + .5 * hash(ui, vi, 9)) + 4.5 * vnoise(x / 9, y / 9, 3) + 1.6 * vnoise(x / 3.4, y / 3.4, 4);
    } }

    /* cords: skin that stayed on the wall. Thick at both ends, pulled thin between */
    const E = [w, h], ends = tall
      ? [[-8, .10], [-8, .24], [-8, .40], [-8, .56], [.22, -8], [.55, -8], [.86, -8], [1.04, .12], [1.04, .30], [1.04, .46], [1.04, .60], [.12, .72], [.88, .74], [.5, .8]]
      : [[-8, .08], [-8, .34], [-8, .62], [.08, -8], [.27, -8], [.44, -8], [.64, -8], [.86, -8], [1.03, .10], [1.03, .34], [1.03, .62], [.04, .98], [.22, 1], [.40, 1], [.94, 1]];
    const hold = [[-24, -34], [-34, -6], [-36, 26], [-52, 76], [-18, -58], [8, -64], [26, -52], [36, -30], [42, 2], [36, 32], [66, 74], [-26, 62], [30, 64], [0, 70], [58, 60]];
    for (let n = 0; n < ends.length; n++) {
      const [ex, ey] = ends[n]; yield;
      const bx = ex < -1 ? ex : ex * E[0], by = ey < -1 ? ey : ey * E[1], q = hold.map(([a, b]) => [X0 + a, Y0 - 12 + b]).sort((a, b) => Math.hypot(a[0] - bx, a[1] - by) - Math.hypot(b[0] - bx, b[1] - by))[hash(n, 8) * 3 | 0];
      for (let c = 0; c < 3; c++) {
        const j = (s, k) => (hash(n * 7 + c, s, 12) - .5) * k, A = [q[0] + j(1, 22), q[1] + j(2, 22)], B = [bx + j(3, 50), by + j(4, 50)], sag = 8 + hash(n, c, 13) * 20, fat = (c ? 4.5 : 8) + hash(n, c, 14) * 5, late = .06 + .2 * hash(n, c, 15) + c * .05;
        const pts = [A, [lerp(A[0], B[0], .33) + j(5, 16), lerp(A[1], B[1], .33) + sag * .8], [lerp(A[0], B[0], .68) + j(6, 16), lerp(A[1], B[1], .68) + sag], B];
        walk(pts, (x, y, t) => {
          const r = fat * (.3 + .95 * Math.pow(Math.abs(t - .55) / .5, 1.7)) + 1.4;
          disc(x, y, r * 1.7, (i, d) => {
            const e = d * 1.7; if (e < 1) { const z = 11 + r * 1.5 * Math.sqrt(1 - e * e) + 1.6 * Math.sin((t * 40 + n) + e * 2); if (z > hgt[i]) hgt[i] = lerp(hgt[i], z, .8); skin[i] = Math.max(skin[i], (1 - t) * (1 - e * .5)); }
            const k = e < 1 ? late + .12 * (1 - Math.abs(t - .5) * 2) + e * .06 : late + .30 + (e - 1) * .5; if (k < cov[i]) cov[i] = k;
          });
        });
      }
    }
    /* what is between the cords closes last, from the edges of the picture in */
    for (let y = 0, i = 0; y < H; y++) { if (!(y & 31)) yield; for (let x = 0; x < w; x++, i++) {
      const e = Math.min(x, w - 1 - x, y + 6, h - 1 - y), nz = vnoise(x / 21, y / 21, 16), k = .50 + .30 * nz + .12 * clamp(e / 70) - .2 * clamp(1 - e / 26); if (k < cov[i]) cov[i] = k;
      const under = y - hy - 199, side = Math.abs(x - X0 - 4); if (under >= 0 && side < 96) cov[i] = Math.min(cov[i], .14 + (under + Math.max(0, side - 60) * .6) / 110 + (vnoise(x / 9, y / 40, 17) - .5) * .5);      // where her picture used to stop, it runs down
    } }
    /* she goes from the outside in. One eye and the mouth stay after everything else has gone */
    const her = BW.mara.frame({ decay: 3, expr: 'neutral', breath: 0, mouth: 0, blink: false, twitch: 0 });
    for (let y = 0; y < her.h; y++) { if (!(y & 31)) yield; for (let x = 0; x < her.w; x++) {
      if (her.data[y * her.w + x] === CLEAR) continue; const X = x + hx, Y = y + hy; if (X < 0 || Y < 0 || X >= w || Y >= H) continue; const i = Y * w + X;
      const face = Math.hypot((x - 88) / 34, (y - 112) / 44), nz = vnoise(x / 8, y / 8, 18) - .5;
      let k = clamp(.60 - .30 * face + nz * .34, .12, .62); if (y < 88 && face < 1.15) k = Math.max(k, .60 + nz * .5);
      const eye = Math.hypot((x - 101) / 17, (y - 100) / 11), lip = Math.hypot((x - 89) / 19, (y - 137) / 7);
      if (eye < 1.35) k = Math.max(k, lerp(.98, .55, smooth(.8, 1.35, eye + nz * .5))); if (lip < 1.4) k = Math.max(k, lerp(.90, .5, smooth(.8, 1.4, lip + nz * .5)));
      cov[i] = k;
    } }

    /* things that were in the room. Positions keep clear of the words */
    const at = tall ? { mug: [w * .77, Math.min(hy + 178, h - 146), 25, 9, .22], day: [w * .20, hy + 34, -.2], me: [X0 - 38, Y0 + 28, .34] } : { mug: [w * .37, h * .56, 34, 12, .2], day: [w * .15, h * .27, -.17], me: [X0 - 46, Y0 + 26, .32] };
    const soon = (cx, cy, r, k) => disc(cx, cy, r, (i, d, x, y) => { cov[i] = Math.min(cov[i], k + .22 * d + .12 * (vnoise(x / 6, y / 6, 19) - .5)); });
    /* the rim of the mug: a ring under the skin, chipped, with the brown line still in it */
    const [mx, my, ma, mb, mt] = at.mug, turn = (u, v, a) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a)];
    yield; soon(mx, my, ma * 1.35, .06);
    for (let q = -mb * 1.6; q <= mb * 1.6; q += .5) for (let p = -ma * 1.2; p <= ma * 1.2; p += .5) {
      const e = Math.hypot(p / ma, q / mb), [a, b] = turn(p, q, mt), X = mx + a, Y = my + b, chip = Math.hypot(p - ma * .42, q - mb * .8) < 4.6;
      if (e < .86) put(X, Y, i => { hgt[i] = 3 + 5 * e; pit[i] = .72; hard[i] = CLEAR; if (e > .66 && e < .76 && q < 0 && hash(X | 0, Y | 0, 20) > .3) hard[i] = DRIED; });
      else if (e < 1.1 && !chip) put(X, Y, (i, x, y) => { const gone = vnoise(x / 9, y / 6, 21) > (q > 0 ? .64 : .55); if (gone) { hgt[i] = 15; return; } hard[i] = e < .92 ? (q < 0 ? PLUM : BONE) : e < 1.03 ? (q < 0 && p > 0 ? VIOLET : BONE) : q > 0 ? VIOLET : BLACK; });
      else if (e < 1.5) put(X, Y, i => { hgt[i] = Math.max(hgt[i], 20 - (e - 1.1) * 26); });
    }
    for (let s = 0; s < 60; s++) { const a = -1.15 + s / 59 * 2.3, [p, q] = turn(ma * 1.05 + Math.cos(a) * 13, mb * .9 + Math.sin(a) * 11, mt); if (vnoise(s / 6, 3, 22) < .66) disc(mx + p, my + q, 2.4, (i, d, x, y) => { hard[i] = d > .75 ? BLACK : x < mx + p - .4 ? BONE : VIOLET; }); }      // what's left of the handle
    /* NOVEMBER, torn off at the bottom, grown in at the edges */
    const [dx, dy, da] = at.day, cal = new BW.Surface(112, 112); BW.props.calendar(cal, 2); const page = cal.resolve(); soon(dx, dy, 50, .04);
    for (let q = -46; q < 40; q += .5) for (let p = -54; p < 54; p += .5) {
      const u = Math.round(p + 54), v = Math.round(q + 58), rag = vnoise(u / 7, v / 7, 24) * 15 + vnoise(u / 2.5, v / 2.5, 25) * 4, [a, b] = turn(p, q, da), X = dx + a, Y = dy + b;
      const left = Math.min(u - 8 - rag * .4, 97 - u - rag * 1.3, v - 27, (68 + u * .2 - v) - rag * 1.2); if (left < -5 || v > 111 || v < 0) continue;
      put(X, Y, i => { const c = page[v * 112 + u]; if (left < 0) { hgt[i] = Math.max(hgt[i], 18 + left); return; } hgt[i] = 11; hard[i] = left < 1.2 ? BLACK : left < 4 && bayer(u, v) < .5 ? VIOLET : c; const old = vnoise(u / 13, v / 11, 45) + (bayer(u, v) - .5) * .22 - clamp(left / 20) * .34 - (v > 28 && v < 50 ? .13 : 0); if (c === BONE && old > .40) hard[i] = old > .56 ? DRIED : old > .47 ? VIOLET : PLUM; if (old > .66) hard[i] = CLEAR; paper[i] = 1; });
    }
    /* her hair, lying in it */
    for (let k = 0; k < 30; k++) {
      const lock = k / 5 | 0, u = [-.95, -.6, -.22, .3, .66, 1][lock], own = hash(k, 1, 26) - .5, gone = lock === 3 ? .5 : .62;       // six wet locks, five hairs each
      const a = [X0 - 4 + u * 38 + own * 9, Y0 - 56 - (1 - u * u) * 22 + own * 6], b = [a[0] + u * 14 + own * 12, a[1] + 30], c = [b[0] + (hash(lock, 2, 26) - .5) * 46 + own * 10, b[1] + 36 + hash(lock, 3, 26) * 20], e = [c[0] + (hash(lock, 4, 26) - .5) * 60 + own * 26, c[1] + 6 + hash(k, 5, 26) * 58];
      walk([a, b, c, e], (x, y, t) => {
        if (vnoise(t * 7, lock * 3 + own, 27) > gone - t * .12) return;                                                           // gone under here
        put(x, y, i => { hard[i] = vnoise(x / 9, y / 5, 28) > .5 && t < .85 ? (hash(k, 6) > .5 ? BONE : VIOLET) : BLACK; }); put(x + 1, y, i => { if (hard[i] === CLEAR) hard[i] = BLACK; }); put(x - 1, y + 1, i => { if (hard[i] === CLEAR && k % 5 === 0) hard[i] = BLACK; });
      });
    }
    /* two eyes that don't belong to the same face. Sunk: the flesh goes down to them and swells round the edge */
    const socket = (cx, cy, rx, ry, a) => { for (let q = -ry * 2.6; q <= ry * 2.6; q += .6) for (let p = -rx * 2.2; p <= rx * 2.2; p += .6) { const e = Math.hypot(p / rx, q / ry); if (e > 2.1) continue; const [u, v] = turn(p, q, a); put(cx + u, cy + v, i => { if (e < 1.5) hard[i] = CLEAR; hgt[i] = e < 1 ? 5 : lerp(hgt[i], 5 + 19 * Math.sin(clamp((e - 1) / 1.1) * Math.PI), clamp((2.1 - e) * 2)); if (e < 1.15) pit[i] = Math.max(pit[i], .5); }); } };
    const eyes = [{ who: 0, x: hx + 101, y: hy + 100, a: 0, rx: 14, ry: 7.5 }, { who: 1, x: at.me[0], y: at.me[1], a: at.me[2], rx: 18, ry: 9 }]; eyes.forEach(e => socket(e.x, e.y, e.rx, e.ry, e.a));

    /* arteries: out from the middle and from the stain, forking */
    const trunk = (x, y, dir, r, len, id, depth) => {
      let l = len; const n = 14 + hash(id, 1, 30) * 26 + r * 9;
      for (let s = 0; s < n; s++) {
        dir += (vnoise(s / 8, id, 31) - .5) * .5; x += Math.cos(dir) * 1.3; y += Math.sin(dir) * 1.3; l += 1.3; if (x < -20 || y < -20 || x > w + 20 || y > H + 20) return; const rr = Math.max(.6, r * (1 - s / n * .35));
        disc(x, y, rr + 1.6, (i, d) => { const e = d * (rr + 1.6) / rr; if (e < 1) { if (rr > .9) hgt[i] += 1.1 * Math.sqrt(1 - e * e); const v = rr > 1.5 ? (e < .62 ? 3 : 2) : rr > .8 ? 2 : 1; if (v > vein[i]) { vein[i] = v; run[i] = (l * 1.6) & 255; if (v > 2 && paper[i]) hard[i] = CLEAR; } } });
      }
      if (depth > 5 || r < .55) return; const f = .35 + hash(id, 2, 30) * .4; trunk(x, y, dir + f, r * .74, l, id * 2 + 1, depth + 1); trunk(x, y, dir - f * .9, r * .8, l, id * 2 + 2, depth + 1);
    };
    for (let k = 0; k < 9; k++) { yield; const a = k / 9 * TAU + hash(k, 32) * .5; trunk(X0 + Math.cos(a) * 34, Y0 + Math.sin(a) * 40, a, 2.2 + hash(k, 33) * 1.5, 34, k * 97 + 3, 0); }
    for (let k = 0; k < 7; k++) { yield; const e = [[-4, .2], [-4, .7], [1.02, .25], [1.02, .7], [.3, -4], [.75, -4], [.5, 1.04]][k], x = e[0] < -1 ? e[0] : e[0] * w, y = e[1] < -1 ? e[1] : e[1] * h; trunk(x, y, Math.atan2(Y0 - y, X0 - x) + (hash(k, 34) - .5) * .9, 2.6, 90, k * 61 + 900, 1); }

    /* light it once, from up and to the left. Creases go black, wet edges go to bone */
    yield; const soft = hgt.slice(), tmp = new Float32Array(N), B = 5;
    for (let y = 0; y < H; y++) { let a = 0; for (let x = -B; x < w + B; x++) { a += hgt[y * w + clamp(x + B, 0, w - 1)] - hgt[y * w + clamp(x - B - 1, 0, w - 1)]; if (x === -B) { a = 0; for (let q = -B; q <= B; q++) a += hgt[y * w + clamp(x + q, 0, w - 1)]; } if (x >= 0 && x < w) tmp[y * w + x] = a / (B * 2 + 1); } }
    for (let x = 0; x < w; x++) { if (!(x & 31)) yield; let a = 0; for (let q = -B; q <= B; q++) a += tmp[clamp(q, 0, H - 1) * w + x]; for (let y = 0; y < H; y++) { soft[y * w + x] = a / (B * 2 + 1); a += tmp[clamp(y + B + 1, 0, H - 1) * w + x] - tmp[clamp(y - B, 0, H - 1) * w + x]; } }
    const tone = new Float32Array(N), ramp = new Uint8Array(N), wave = new Uint8Array(N), band = new Uint8Array(N), step = new Int32Array(N), far = Math.hypot(w, H) * .75;
    for (let y = 0, i = 0; y < H; y++) { if (!(y & 15)) yield; for (let x = 0; x < w; x++, i++) {
      const l = hgt[y * w + Math.max(0, x - 1)], r = hgt[y * w + Math.min(w - 1, x + 1)], u = hgt[Math.max(0, y - 1) * w + x], d = hgt[Math.min(H - 1, y + 1) * w + x], gx = (r - l) * .5, gy = (d - u) * .5, nz = 1 / Math.sqrt(1 + gx * gx * .5 + gy * gy * .5);
      const lit = (gx * .5 + gy * .62) * nz, occ = clamp((hgt[i] - soft[i]) / 9, -1, 1), wet = Math.pow(clamp(lit * 1.15 + .12), 3), red = vnoise(x / 40, y / 40, 40) * .75 + vnoise(x / 13, y / 13, 41) * .25;
      let v = .33 + .34 * lit + .26 * occ + .1 * (vnoise(x / 5, y / 5, 42) - .5) - pit[i] * .45; v *= 1 - .28 * clamp(dist[i] / far); if (skin[i] > .25) v += .13 * skin[i];
      ramp[i] = red > .56 ? R : P; tone[i] = clamp(Math.min(v, .6) + (wet > .22 && occ > .02 ? wet * .62 : 0), 0, .97);
      wave[i] = Math.min(63, dist[i] / far * 64); band[i] = (vnoise(x / 27, y / 27, 43) * 150 + vnoise(x / 8, y / 8, 44) * 30 + dist[i] * .25) & 63;
      const ax = x - X0, ay = y - Y0, m = Math.max(1, Math.hypot(ax, ay)); step[i] = -Math.round(ax / m) - Math.round(ay / m) * w;
    } }
    return { key, w, h, H, tone, ramp, wave, band, step, vein, run, hard, cov, eyes, X0, Y0, at };
  }

  /* ---------------------------------------------------------------- moving it */
  /* two knocks, then a gap that is never the same length twice. thump(k) is called as each one starts */
  const heart = { at: 0, was: -9e9, next: 0, n: 0 };
  function pump(t, k, thump) {
    if (t > heart.next) { heart.was = heart.at; heart.at = t; heart.n++; heart.next = t + 1080 + hash(heart.n, 50) * 340 + (hash(heart.n, 51) > .82 ? 520 : 0); if (thump) thump(k); }
  }
  const knock = a => a < 0 ? 0 : Math.exp(-(((a - 90) / 75) ** 2)) + .62 * Math.exp(-(((a - 370) / 105) ** 2));
  const lift = new Float32Array(64), move = new Int8Array(64), slide = new Float32Array(64), PATCH = {};
  /* an eye out of one of the two portraits, so it is still theirs */
  const eyeOf = (who, shut) => { const k = who + '' + shut; if (!PATCH[k]) { const f = who ? BW.narrator.frame({ blink: !!shut }) : BW.mara.frame({ decay: 3, expr: 'neutral', breath: 0, mouth: 0, blink: !!shut, twitch: 0 }); PATCH[k] = { f, x: who ? 161 : 101, y: who ? 107 : 100 }; } return PATCH[k]; };

  /* take: 0..1 how much of the picture is gone. words: [x, y, w, h] kept dark enough to read. tilt: rows the camera has dropped */
  function paint(m, scr, take, t, calm, words, tilt) {
    const { w, h, H, tone, ramp, wave, band, step, vein, run, hard, cov } = m, size = w * h, top = tilt * w;
    for (let q = 0; q < 64; q++) {
      const p = calm ? 0 : knock(t - heart.at - q * 11) + knock(t - heart.was - q * 11), b = Math.sin(t / 1500 - q * .06) + .4 * Math.sin(t / 610 + q * .11);
      lift[q] = 1 + (calm ? .05 * b : .24 * p + .07 * b); move[q] = calm ? 0 : Math.round(clamp(1.5 * p + .75 * b + .3, 0, 3)); slide[q] = .1 * Math.sin(q / 64 * TAU - t / (calm ? 2600 : 900));
    }
    const flow = calm ? 0 : (t * .11) | 0, wx = new Float32Array(w).fill(0), wy = new Float32Array(h).fill(0);
    if (words) { for (let x = 0; x < w; x++) wx[x] = clamp((Math.min(x - words[0], words[0] + words[2] - x) + 26) / 30); for (let y = 0; y < h; y++) wy[y] = clamp((Math.min(y - words[1], words[1] + words[3] - y) + 17) / 20); }
    const whole = take >= 1;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const s = i + top; if (!whole && cov[s] + (bayer(x, y) - .5) * .07 > take) continue;
      const q = wave[s], j = s + step[s] * move[q], dim = 1 - .95 * wx[x] * wy[y], g = bayer(x, y);
      if (hard[j] !== CLEAR) { scr[i] = dim < 1 && g > dim ? BLACK : hard[j]; continue; }
      const k = vein[j]; let v = tone[j] * lift[q] + slide[band[j]] * (tone[j] > .12 ? 1 : 0);
      if (k && tone[j] > .1) {
        const c = (run[j] - flow) & 63, hot = c < 14; if (g > dim) { scr[i] = BLACK; continue; }
        scr[i] = k === 3 ? (hot || tone[j] > .4 ? RED : DRIED) : k === 2 ? (hot ? RED : tone[j] > .3 ? DRIED : PLUM) : hot ? DRIED : VIOLET; continue;
      }
      v *= dim; const stops = RAMPS[ramp[j]]; v = v <= 0 ? 0 : v >= 1 ? 3 : v * 3; let n = v | 0, f = v - n; if (n >= 3) { n = 3; f = 0; } scr[i] = (f - .07) / .86 > g ? stops[n + 1] : stops[n];
    }
    /* the eyes come up as the rest of her goes under. They look, not at the same thing */
    m.eyes.forEach((e, n) => {
      const open = whole ? 1 : smooth(n ? .62 : .9, n ? .8 : 1, take); if (open <= 0) return;
      const shut = !calm && ((t + n * 1370) % (4100 + n * 1900)) < (n ? 210 : 140), { f, x: ox, y: oy } = eyeOf(e.who, shut ? 1 : 0), q = Math.min(63, Math.hypot(e.x - m.X0, e.y - m.Y0) / (Math.hypot(w, H) * .75) * 64) | 0, c = Math.cos(-e.a), z = Math.sin(-e.a), dy = move[q];
      for (let b = -e.ry - 8; b <= e.ry + 8; b++) for (let a = -e.rx - 6; a <= e.rx + 6; a++) {
        const p = a * c - b * z, r = a * z + b * c, d = Math.hypot(p / e.rx, r / e.ry); if (d > 1.12) continue; const X = Math.round(e.x + a), Y = Math.round(e.y + b + dy - tilt); if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        if ((1.12 - d) * 5 * open < bayer(X, Y)) { if (d < 1.12 && open >= 1) scr[Y * w + X] = BLACK; continue; }
        const col = f.data[Math.round(oy + r) * f.w + Math.round(ox + p)]; if (col === CLEAR) continue;
        const ang = Math.atan2(r, p), thread = d > .34 && Math.abs(Math.sin(ang * 5 + n * 2 + d * 3)) < .2 + d * .16;                  // blood in the white, out to the corners
        scr[Y * w + X] = col !== BONE ? col : d > .9 ? DRIED : d > .74 && bayer(X, Y) < .6 ? VIOLET : thread ? RED : BONE;
      }
    });
  }

  /* ----------------------------------------------------------- the dialogue */
  /* k 0..1: the box gives. Its edge bends and thins, veins come in from it, and what it was keeping out comes up through the black.
     set(x, y, c) is relative to the box. At 1 there is no box */
  let boxed = null;
  function box(w, h, k, t, calm, set) {
    const key = w + ',' + h; if (!boxed || boxed.key !== key) {
      const paths = []; for (let i = 0; i < Math.round((w + h) / 26); i++) { const a = hash(i, 60), s = hash(i, 61) * 4 | 0, x = s < 2 ? a * w : s === 2 ? 0 : w - 1, y = s < 2 ? (s ? h - 1 : 0) : a * h, l = 12 + hash(i, 62) * (s < 2 ? h * .55 : w * .22), d = [Math.PI / 2, -Math.PI / 2, 0, Math.PI][s] + (hash(i, 63) - .5) * 1.1; paths.push({ pts: [[x, y], [x + Math.cos(d) * l * .5, y + Math.sin(d) * l * .5 + 3], [x + Math.cos(d + .5) * l, y + Math.sin(d + .5) * l]], w: 1.7, from: hash(i, 64) * .4 }); }
      boxed = { key, veins: grow(paths, 71) };
    }
    const amp = 6.5 * k, tt = calm ? 0 : t / 1400, bend = (a, s) => amp * (vnoise(a / 17 + tt * .6, s * 9 + tt, 65) * 1.5 - .25) * (1 + .25 * (calm ? 0 : knock(t - heart.at)));
    const L = [], Rr = []; for (let y = 0; y < h; y++) { L[y] = bend(y, 1); Rr[y] = bend(y, 2); }
    for (let x = 0; x < w; x++) {
      const a = bend(x, 3), b = bend(x, 4);
      for (let y = 0; y < h; y++) {
        const e = Math.min(x - L[y], w - 1 - x - Rr[y], y - a, h - 1 - y - b); if (e < -.5) continue;
        if (e < .5) { const gap = vnoise((x + y) / 7, (x - y) / 7, 66); if (gap > .74 - k * .62) { if (hash(x, y, 67) > .35 + k * .3) set(x, y, hash(x >> 1, y >> 1, 68) > .5 ? DRIED : VIOLET); } else set(x, y, BONE); continue; }
        if (k > .5 && e < (k - .5) * 34 && bayer(x, y) > e / ((k - .5) * 34)) continue;                       // it shows through from the edges
        set(x, y, bayer(x, y) < .2 - e / 40 + k * .12 * vnoise(x / 15, y / 9, 69) ? PLUM : BLACK);
      }
    }
    drawVeins(boxed.veins, Math.min(1, k * 1.25), t, calm, (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) set(x, y, c); });
  }

  BW.spiral = { onHer, onMug, onMe, drawVeins, build, paint, pump, box, take: sp => sp < 1.8 ? 0 : sp < 2 ? (sp - 1.8) * 1.1 : sp < 2.9 ? .22 + (sp - 2) * .62 : Math.min(1, .778 + (sp - 2.9) * 2.23), knock: t => knock(t - heart.at) };
})();
