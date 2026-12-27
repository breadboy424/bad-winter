/* HOME BY TEN :: hall.js : the corridor as you walk it. One ray a column over the plan; the walls are the lit pictures bake/ made of them.
   HBT.hall.load(json, inflate)   render(buf, W, H, cam {x, z, yaw, bob}, doors {id: {open 0..1, lit 0..1}}, look)   near(cam)   walk(cam, dx, dz) */
(function (root) {
  const G = root.HBT, P = root.PLAN, { HALF, LEN, HT, DH, DEEP, DOORS, THINGS } = P, F0 = 300, EYE = 1.5; let M = null; const NAMES = Object.keys(DOORS), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  function half(m) { const w = m.w >> 1, h = m.h >> 1, d = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = 2 * y * m.w + 2 * x, a = m.d[k], b = m.d[k + 1], c = m.d[k + m.w], e = m.d[k + m.w + 1]; d[y * w + x] = Math.round(((a >> 3) + (b >> 3) + (c >> 3) + (e >> 3)) / 4) << 3 | (a & 7); } return { w, h, d, res: m.res / 2 }; }
  function load(json, inflate, res = 84) { M = {}; for (const k in json) { const [w, h, b] = json[k], d = inflate(b, w * h); for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) d[y * w + x] = d[y * w + x] + d[y * w + x - 1] & 255; const lv = [{ w, h, d, res: k.startsWith('p_') ? 40 : res }]; while (lv.length < 5 && lv[lv.length - 1].w > 9 && lv[lv.length - 1].h > 9) lv.push(half(lv[lv.length - 1])); M[k] = lv; } }
  /* a point of a picture, metres across and up. Leaves tone in T and colours in K */
  let T = 0, K = 0; function at(lv, n, u, v) { const m = lv[n < lv.length ? n : lv.length - 1]; let x = u * m.res - .5, y = v * m.res - .5; if (x < 0) x = 0; if (y < 0) y = 0; const i = Math.min(m.w - 1, x | 0), j = Math.min(m.h - 1, y | 0), a = x - i, b = y - j, i1 = i + 1 < m.w ? 1 : 0, j1 = j + 1 < m.h ? m.w : 0, k = j * m.w + i, d = m.d, p = d[k]; T = ((p >> 3) * (1 - a) + (d[k + i1] >> 3) * a) * (1 - b) + ((d[k + j1] >> 3) * (1 - a) + (d[k + j1 + i1] >> 3) * a) * b; K = p & 7; }
  const local = { L: (x, z) => [z, -x - HALF], R: (x, z) => [z, x - HALF], E: (x, z) => [x, z - LEN] };
  function render(buf, W, H, cam, doors = {}, look = {}) {
    const f = look.f || F0, hz = Math.round((look.hz || H * .43) + (cam.bob || 0) * f * .5), cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw), ey = EYE + (cam.bob || 0), dim = look.dim === undefined ? 1 : look.dim, tab = G.COARSE, fine = G.FINE; let was = -1;
    const put = (x, y, t, k, edge) => { let l = t * 2.032 * dim; if (edge) l *= .25; l = l < 0 ? 0 : l > 63 ? 63 : l | 0; buf[y * W + x] = tab[(k * 64 + l) * 64 + ((y & 7) << 3) + (x & 7)]; };
    const near_ = NAMES.map(id => { const d = DOORS[id], s = doors[id] || {}; return { id, d, open: s.open || 0, lit: s.lit || 0 }; }), lit = near_.filter(d => d.lit > 0);
    /* light that gets round a door: across the floor and a little up the far wall */
    const spill = (x, z, h) => { let a = 0; for (const q of lit) { const [p, o] = local[q.d.wall](x, z), c = (q.d.a + q.d.b) / 2, w = (q.d.b - q.d.a) / 2; if (o > DEEP + .01) continue; const e = Math.abs(p - c); if (o > DEEP - .05 && h < .02) { if (e < w) a += 13 * q.lit; continue; } if (!q.open) { if (h < .02 && e < w && o > -.3) a += 20 * q.lit * Math.max(0, 1 - (DEEP - o) / .75); continue; } const hs = q.d.hinge === 'a' ? 1 : -1, g = c + hs * w * (1 - q.open), r = w * q.open + (DEEP - o) * .28, k = 1 - Math.abs(p - g) / r; if (k > 0) a += 15 * q.lit * Math.min(1, k * 3) * Math.max(0, 1 - (DEEP - o) / 2.1) * (h < .02 ? 1 : .6 * Math.max(0, 1 - h / 2)); } return a; };
    for (let sx = 0; sx < W; sx++) {
      const X = (sx + .5 - W / 2) / f, dx = X * cs + sn, dz = cs - X * sn, y_ = (h, t) => hz - (h - ey) * f / t; let t = 1e9, w = 'E'; const tx = dx > 0 ? (HALF - cam.x) / dx : dx < 0 ? (-HALF - cam.x) / dx : 1e9, tz = dz > 0 ? (LEN - cam.z) / dz : dz < 0 ? -cam.z / dz : 1e9; if (tx < tz) { t = tx; w = dx > 0 ? 'R' : 'L'; } else { t = tz; w = dz > 0 ? 'E' : 'N'; }
      const hx = cam.x + dx * t, hzz = cam.z + dz * t, side = w === 'L' || w === 'R', u = side ? hzz : hx, U = side ? u : u + HALF, slope = Math.abs(side ? dz : dx) / Math.abs(side ? dx : dz), mip = Math.max(0, Math.min(3, Math.round(Math.log2(84 * t / f * (1 + Math.min(3, slope) * .35))))), door = near_.find(q => q.d.wall === w && u > q.d.a && u < q.d.b);
      const yc = Math.max(0, Math.ceil(y_(HT, t))), yf = Math.min(H, Math.ceil(y_(0, t))), yd = door ? clamp(Math.ceil(y_(DH, t)), 0, H) : yf; let seg = WALLN[w], id = (door ? 1000 : 0) + seg;
      const edge1 = id !== was && was >= 0 && !door; let end = t, tEnd = t, deepT = 1e9;
      /* wall */ for (let y = yc; y < (door ? yd : yf); y++) { const h = ey + (hz - y - .5) * t / f; at(M[w], mip, U, h); const s = lit.length ? spill(hx, hzz, Math.max(.03, h)) : 0; put(sx, y, T + s, K); }
      if (door) {
        const d = door.d, o = local[w], [ou, oq] = o(cam.x, cam.z), [e1, e2] = o(cam.x + dx, cam.z + dz), du = e1 - ou, dq = e2 - oq, tb = (DEEP - oq) / dq; let t2 = tb, tex = 'd_' + door.id, tu = ou + du * tb - d.a, kind = 1; const ta = du < 0 ? (d.a - ou) / du : (d.b - ou) / du; if (ta < tb) { t2 = ta; tex = (du < 0 ? 'ja_' : 'jb_') + door.id; tu = oq + dq * ta; kind = 0; }
        let dark = 1; if (kind && door.open > 0) {
          /* the leaf, swung away from you, or else the room */
          const L = d.b - d.a, th = door.open * 1.5, s = d.hinge === 'a' ? 1 : -1, hu = d.hinge === 'a' ? d.a : d.b, lu = s * Math.cos(th), lq = Math.sin(th), det = du * lq - dq * lu, ru = hu - ou, rq = DEEP - oq, tt = (ru * lq - rq * lu) / det, k = (ru * dq - rq * du) / det; if (tt > tb - 1e-6 && k > 0 && k < L) { t2 = tt; tu = s > 0 ? k : L - k; dark = .62 + .3 * (1 - door.open) + (door.lit ? .2 : -.2); } else { t2 = (DEEP + 1.7 - oq) / dq; kind = 2; tu = ou + du * t2 - d.a; tex = 'p_' + door.id; } }
        const m2 = Math.max(0, Math.min(3, Math.round(Math.log2(84 * t2 / f)))), tl = Math.min(tb, t2), ys = clamp(Math.ceil(y_(DH, tl)), 0, H), y2 = Math.min(H, Math.ceil(y_(0, t2)));
        for (let y = yd; y < ys; y++) put(sx, y, 3.2, 0); id = 2000 + NAMES.indexOf(door.id) * 10 + (kind ? kind : tex[1] === 'a' ? 3 : 4) + (dark !== 1 ? 5 : 0);
        for (let y = Math.max(ys, 0); y < y2; y++) { const h = ey + (hz - y - .5) * t2 / f; if (kind === 2) { const p = M[tex]; if (p && door.lit) at(p, 0, tu + 1.6, h + .25); else { T = 1.5; K = 0; } put(sx, y, T * (door.lit || 1), K); } else { at(M[tex], m2, tu, h); const g = kind && door.lit && !door.open && h < .035 ? 28 * door.lit : 0; put(sx, y, T * dark + g, K); } }
        end = t2; deepT = tb; if (id !== was) { for (let y = Math.max(0, ys); y < y2; y++) buf[y * W + sx] = 0; }
      }
      was = id;
      /* ceiling and floor */
      for (let y = 0; y < yc && y < H; y++) { const q = (HT - ey) * f / (hz - y - .5), x = cam.x + dx * q, z = cam.z + dz * q; at(M.C, Math.max(0, Math.min(3, Math.round(Math.log2(84 * q / f)))), x + HALF, z); put(sx, y, T, K); }
      const y3 = Math.max(0, Math.ceil(y_(0, end))); for (let y = y3; y < H; y++) { const q = ey * f / (y + .5 - hz), x = cam.x + dx * q, z = cam.z + dz * q; if (q > deepT) { put(sx, y, 5 + 5 * (door.lit || 0), 0); continue; } at(M.F, Math.max(0, Math.min(3, Math.round(Math.log2(84 * q / f)))), x + HALF + DEEP, z); put(sx, y, T + (lit.length ? spill(x, z, 0) : 0), K); }
    }
  }
  const WALLN = { L: 1, R: 2, N: 3, E: 4 };
  /* what is in front of you, near enough to touch */
  function near(cam) { let best = null, b = 1e9; for (const [set, door] of [[DOORS, 1], [THINGS, 0]]) for (const id in set) { const d = set[id], c = (d.a + d.b) / 2, x = d.wall === 'L' ? -HALF : d.wall === 'R' ? HALF : c, z = d.wall === 'N' ? 0 : d.wall === 'E' ? LEN : c, vx = x - cam.x, vz = z - cam.z, l = Math.hypot(vx, vz), a = (vx * Math.sin(cam.yaw) + vz * Math.cos(cam.yaw)) / l, reach = d.wall === 'N' || d.wall === 'E' ? 1.5 : 1.25; if (l > reach || a < .72) continue; const s = l + (1 - a) * 3; if (s < b) { b = s; best = { id, door, name: d.name }; } } return best; }
  /* where to stand for a door, facing it, or (out) with your back to it */
  function stand(id, out) { const d = DOORS[id] || THINGS[id], c = (d.a + d.b) / 2, k = out ? .1 : -.15; return d.wall === 'L' ? { x: out ? -.2 : .2, z: c, yaw: out ? Math.PI / 2 : -Math.PI / 2 } : d.wall === 'R' ? { x: out ? .2 : -.2, z: c, yaw: out ? -Math.PI / 2 : Math.PI / 2 } : d.wall === 'E' ? { x: 0, z: LEN - .8, yaw: out ? Math.PI : 0 } : { x: 0, z: .95, yaw: out ? 0 : Math.PI }; }
  function walk(cam, dx, dz) { cam.x = clamp(cam.x + dx, -HALF + .24, HALF - .24); cam.z = clamp(cam.z + dz, .5, LEN - .45); }
  /* where a thing is on the screen: [x, y, w, h] or null */
  function rect(id, cam, W, H) { const d = DOORS[id] || THINGS[id], f = F0, hz = Math.round(H * .43), cs = Math.cos(cam.yaw), sn = Math.sin(cam.yaw), pts = [d.a, d.b].map(q => d.wall === 'L' ? [-HALF, q] : d.wall === 'R' ? [HALF, q] : d.wall === 'N' ? [q, 0] : [q, LEN]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, ok = 0; for (const [x, z] of pts) { const a = x - cam.x, b = z - cam.z, t = a * sn + b * cs, X = a * cs - b * sn; if (t < .15) continue; ok++; x0 = Math.min(x0, W / 2 + X * f / t); x1 = Math.max(x1, W / 2 + X * f / t); y0 = Math.min(y0, hz - ((d.h1 || DH) - EYE) * f / t); y1 = Math.max(y1, hz - ((d.h0 || 0) - EYE) * f / t); } if (ok < 2) return null; x0 = clamp(x0, 0, W); x1 = clamp(x1, 0, W); y0 = clamp(y0, 0, H); y1 = clamp(y1, 0, H); return x1 - x0 > 4 && y1 - y0 > 4 ? [x0, y0, x1 - x0, y1 - y0] : null; }
  G.hall = { load, render, near, stand, walk, rect, EYE, F: F0 };
  if (typeof module !== 'undefined') module.exports = G.hall;
})(typeof globalThis !== 'undefined' ? globalThis : this);
