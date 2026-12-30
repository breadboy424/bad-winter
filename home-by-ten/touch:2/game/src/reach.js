/* HOME BY TEN :: reach.js : the two things you do with your hands that aren't the drawer. Getting at the torch under the bed, and getting the chain off the front door.
   Like drawer.js: no drawing in here and no sound, and the same grab, drag, drop and step */
(function (root) {
  const G = root.HBT = root.HBT || {}, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  /* somebody on their way in. b: 0..1, how near she is to it */
  class Hands {
    constructor(beat, rnd) { this.B = beat; this.rnd = rnd; this.breach = 0; this.t = 0; this.next = .8; this.ev = []; this.over = null; this.held = null; this.quiet = 0; }
    say(type, o) { this.ev.push(Object.assign({ type }, o)); }
    coming(dt, how) { if (this.over) return; this.breach = Math.min(1, this.breach + dt / this.B.hold); this.next -= dt; const b = this.breach; if (this.next <= 0) { this.next = how === 'pound' ? lerp(1.75, .27, Math.pow(b, .8)) * (.8 + .4 * this.rnd()) : lerp(1.15, .36, b) * (.92 + .16 * this.rnd()); this.say(how, { b }); } if (b >= 1) { this.over = 'broke'; this.held = null; this.say('broke'); } }
    done() { const e = this.ev; this.ev = []; return e; }
  }
  /* on the floor. The things are where they are in metres: x across, z in under the bed. at: {cx, hz, W, H}: the middle of the picture, the row your eye is level with, and its size. get(name) -> {w, h, d} */
  class Under extends Hands {
    constructor(beat, at, get, rnd = Math.random) { super(beat, rnd); const F = this.F = G.FLIGHT; Object.assign(this, { at, get }); this.items = []; this.f = F.bed.f; const wide = at.W > 400, half = z => at.W / 2 / this.f * (z + F.bed.BACK), deck = []; const draw = max => { if (deck.length < 4) deck.push(...Object.keys(F.under).sort(() => rnd() - .5)); const i = deck.findIndex(n => F.under[n].w <= max); return deck.splice(i < 0 ? 0 : i, 1)[0]; };
      const add = (n, x, z) => { const u = F.under[n], q = { n, x, z, z0: z, w: u.w, d: u.d, m: u.m, k: u.k, j: 0 }; this.items.push(q); return q; };
      const tz = .8, tx = (rnd() * 2 - 1) * Math.max(0, half(tz) - (wide ? .34 : .14)); this.want = { n: 'torch', x: tx, z: tz, z0: tz, w: .13, d: .04, m: .5, k: 'm', j: 0, want: 1 }; this.items.push(this.want);
      /* put away in rows, the last things in nearest. In the row next to it something is always right in front of it */
      for (const [i, z] of (wide ? [.66, .55, .43, .31, .19] : [.68, .58, .47, .36, .25, .14]).entries()) { const h = half(z) * (wide ? .96 : 1); let x = i ? -h + rnd() * .1 : -h; if (!i) { const n = draw(9), q = add(n, tx + (rnd() - .5) * .06, z - .02); let l = q.x - q.w, r = q.x + q.w; while (l > -h) { const n = draw(9), u = F.under[n]; add(n, l - u.w * .88, z + (rnd() - .5) * .05); l -= u.w * 1.8; } while (r < h) { const n = draw(9), u = F.under[n]; add(n, r + u.w * .88, z + (rnd() - .5) * .05); r += u.w * 1.8; } } else while (x < h) { const n = draw(h * 1.6), u = F.under[n]; add(n, x + u.w * .9, z + (rnd() - .5) * .04); x += u.w * 1.85 + rnd() * .05; } }
      this.look(); }
    D(q) { return q.z + this.F.bed.BACK; }
    row(q) { let b = 0, e = 9; const D = this.D(q); this.F.rows.forEach((z, i) => { const v = Math.abs(Math.log((z + this.F.bed.BACK) / D)); if (v < e && (q.n !== 'torch' || i > 2)) { e = v; b = i; } }); return b; }
    /* where its picture goes: {p, x, y} */
    put(q) { const F = this.F, i = this.row(q), n = 'u_' + q.n + '_' + i, D = this.D(q), Dr = F.rows[i] + F.bed.BACK, [ox, oy] = F.at[n]; return { p: this.get(n), x: Math.round(this.at.cx + q.x * this.f / D - ox), y: Math.round(this.at.hz + F.bed.EYE * this.f * (1 / D - 1 / Dr) - oy) }; }
    floor(q) { const D = this.D(q); return [this.at.cx + q.x * this.f / D, this.at.hz + this.F.bed.EYE * this.f / D]; }
    solid(q, x, y) { const o = this.put(q), i = Math.round(x) - o.x, j = Math.round(y) - o.y; return i >= 0 && j >= 0 && i < o.p.w && j < o.p.h && o.p.d[j * o.p.w + i] !== 255; }
    near() { return this.items.filter(q => !q.out).sort((a, b) => a.z - b.z); }
    under(x, y, r = 0) { const l = this.near(); for (const q of l) if (this.solid(q, x, y)) return q; if (r) for (let k = 2; k <= r; k += 3) for (let a = 0; a < 6.2; a += .8) for (const q of l) if (this.solid(q, x + k * Math.cos(a), y + k * Math.sin(a))) return q; return null; }
    /* 0..1: how much of it you can see */
    look() { const w = this.want, o = this.put(w), up = this.near().filter(q => q !== w && q.z < w.z).map(q => this.put(q)); let n = 0, c = 0; for (let j = 0; j < o.p.h; j += 2) for (let i = j >> 1 & 1; i < o.p.w; i += 2) { if (o.p.d[j * o.p.w + i] === 255) continue; n++; const x = o.x + i, y = o.y + j; if (x < 0 || x >= this.at.W) continue; if (!up.some(u => { const a = x - u.x, b = y - u.y; return a >= 0 && b >= 0 && a < u.p.w && b < u.p.h && u.p.d[b * u.p.w + a] !== 255; })) c++; } return this.seen = c / (n || 1); }
    noise(q, k) { if (this.quiet > 0) return; this.quiet = .25; this.say('knock', { k: q.k, loud: k }); if (k) { this.breach = Math.min(1, this.breach + this.B.loud * k); this.next = Math.min(this.next, .12); } }
    grab(x, y, r) { if (this.over || this.held) return null; const q = this.under(x, y, r); if (!q) return null; if (q.want) { if (this.look() < .62) { q.j = .25; this.say('stuck'); return q; } this.over = 'found'; this.say('found'); return q; } this.held = q; const [a, b] = this.floor(q); this.off = [a - x, b - y]; this.p = this.p0 = [x, y]; this.say('lift', { k: q.k }); return q; }
    drag(x, y) { if (this.held) this.p = [x, y]; }
    drop() { const q = this.held; if (!q) return; this.held = null; this.say('put', { k: q.k }); this.look(); }
    gone(q) { q.out = true; if (this.held === q) this.held = null; this.say('floor', { k: q.k }); this.look(); }
    step(dt) { dt = Math.min(dt, .1); this.t += dt; this.quiet -= dt; const q = this.held, F = this.F; for (const i of this.items) i.j = Math.max(0, i.j - dt);
      if (q) { /* it comes after your hand, and a heavy one takes its time */ const fy = this.p[1] + this.off[1] - this.at.hz, D = clamp(F.bed.EYE * this.f / Math.max(20, fy), F.bed.BACK + .02, q.z0 + F.bed.BACK), x = (this.p[0] + this.off[0] - this.at.cx) * D / this.f, dx = x - q.x, dz = D - F.bed.BACK - q.z, L = Math.hypot(dx, dz), v = Math.min(L, (1.5 + .9 / q.m) * dt), k = L ? v / L : 0; q.x += dx * k; q.z += dz * k; const sp = v / dt;
        for (const o of this.items) { if (o === q || o.out || o.want || Math.abs(o.z - q.z) > (o.d + q.d) * .5) continue; const gap = (o.w + q.w) * .8 - Math.abs(o.x - q.x); if (gap <= 0) continue; const s = Math.sign(o.x - q.x) || 1, m = Math.min(gap, Math.max(0, Math.abs(dx * k) * 1.1 + Math.abs(dz * k) * .5)); if (m < .0005) continue; o.x += s * m; if (sp > 1.25) this.noise(o, .5 + .5 * Math.min(1.5, o.m)); const h = this.at.W / 2 / this.f * this.D(o) + o.w; if (Math.abs(o.x) > h) this.gone(o); }
        const h = this.at.W / 2 / this.f * this.D(q) + q.w * .55; if (q.z < .05 || Math.abs(q.x) > h || this.p[1] > this.at.H - 9 && this.p[1] > this.p0[1] + 30 || (this.p[0] < 5 || this.p[0] > this.at.W - 6) && Math.abs(this.p[0] - this.p0[0]) > 40) this.gone(q); else this.look(); }
      this.coming(dt, 'pound'); return this.done(); }
  }
  /* the chain: L and R are the two rings, P where the padlock hangs, all on the picture. It goes five times between the rings; one end comes out of each and the padlock has both.
     phase: key, you have it in your hand; turn, it is in; pull, the padlock is off */
  const PITCH = 20, WRAPS = 5, TURNS = 260;
  class Undo extends Hands {
    constructor(beat, at, rnd = Math.random) { super(beat, rnd); this.phase = 'key'; this.place(at); this.key = this.rest.slice(); this.turn = 0; this.free = this.f0; this.all = this.f0 + this.t0 + WRAPS * (this.d + 14); this.swing = [0, 0]; this.lt = 0; this.jam = 0; this.lock = null; }
    place(at) { this.at = at; const { L, R, P } = at; this.d = Math.hypot(R[0] - L[0], R[1] - L[1]); this.f0 = Math.hypot(P[0] - R[0], P[1] - R[1]); this.t0 = Math.hypot(P[0] - L[0], P[1] - L[1]); this.hole = [P[0], P[1] + 62]; this.rest = [clamp(P[0] + 70, 20, at.W - 20), Math.min(at.H - 34, P[1] + 128)]; }
    grab(x, y, r = 4) { if (this.over) return null; this.p = [x, y]; this.down = true; if (this.phase === 'pull' && !this.held) { const [a, b] = this.at.R, s = Math.hypot(x - a, y - b), dx = Math.abs(x - a - (y - b) * Math.sin(this.swing[0])); if (y > b - 14 - r && y < b + this.free + 16 && dx < 26 + r) { this.held = { s: clamp(s, 12, this.free - 4) }; this.say('hold'); return this.held; } this.say('miss'); } return null; }
    drag(x, y) { if (!this.p) { this.p = [x, y]; return; } const dx = x - this.p[0]; this.p = [x, y]; if (this.phase === 'turn' && this.down) this.twist(Math.abs(dx)); }
    twist(v) { const n = this.turn; this.turn = Math.min(1, n + v / TURNS); if ((this.turn * 5 | 0) !== (n * 5 | 0)) this.say('grit'); if (this.turn >= 1) { this.phase = 'pull'; this.down = false; this.lt = 0; const { L, R, P } = this.at; this.swing = [Math.atan2(P[0] - R[0], P[1] - R[1]), Math.atan2(P[0] - L[0], P[1] - L[1])]; this.a0 = this.swing.slice(); this.lock = { x: P[0], y: P[1], v: 0 }; this.say('open'); } }
    drop() { this.down = false; if (this.held) { const [a, b] = this.at.R; this.held = null; this.lt = 0; this.a0 = [clamp(Math.atan2(this.p[0] - a, Math.max(20, this.p[1] - b)), -1.1, 1.1), this.swing[1]]; } }
    step(dt) { dt = Math.min(dt, .1); this.t += dt; this.lt += dt; this.jam = Math.max(0, this.jam - dt); const b = this.breach, { R, H } = this.at;
      if (this.phase === 'key') { const sh = 1 + 3 * b, w = this.p ? [this.p[0], this.p[1]] : this.rest, k = Math.min(1, dt * 18); this.key = [lerp(this.key[0], w[0] + Math.sin(this.t * 31) * sh, k), lerp(this.key[1], w[1] + Math.cos(this.t * 27) * sh, k)]; if (this.p && Math.abs(this.key[0] - this.hole[0]) < 11 && this.key[1] - 34 - this.hole[1] < 7 && this.key[1] - 34 > this.hole[1] - 26) { this.phase = 'turn'; this.say('in'); } }
      if (this.phase === 'pull') { const w = Math.exp(-2.6 * this.lt) * Math.cos(7 * this.lt); this.swing = [this.held ? 0 : (this.a0[0] || 0) * w, (this.a1 === undefined ? this.a1 = this.a0[1] : this.a1) * Math.exp(-2.2 * this.t2(dt)) * Math.cos(6 * this.tt)]; if (this.lock && this.lock.y < H + 80) { this.lock.v += 1500 * dt; this.lock.y += this.lock.v * dt; if (this.lock.y >= H + 80) this.say('fell'); }
        if (this.held) { const d = Math.hypot(this.p[0] - R[0], this.p[1] - R[1]), need = d - this.held.s; if (need > 0 && !this.jam) { const v = Math.min(need, 1100 * dt), n = this.free / PITCH | 0; this.free += v; this.held.s += v; if ((this.free / PITCH | 0) !== n) this.say('link', { b: Math.min(1, need / 200) }); if (need > 330) { this.jam = .4; this.say('catch'); } if (this.free >= this.all - 6) { this.over = 'found'; this.say('found'); } } } }
      this.coming(dt, 'walk'); return this.done(); }
    t2(dt) { return this.tt = (this.tt || 0) + dt; }
    /* the whole length of it as a line of points, from the end you pull to the other end */
    path() { const { L, R, P } = this.at, o = [], line = (a, b, len) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = Math.sqrt(Math.max(0, len - d) * d * .375), n = Math.max(2, d / 5 | 0); for (let i = 0; i <= n; i++) { const t = i / n; o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + sag * 4 * t * (1 - t)]); } }, off = (r, len, a) => [r[0] + len * Math.sin(a), r[1] + len * Math.cos(a)];
      if (this.phase !== 'pull') line(P, R, this.f0); else if (this.held) { const g = this.held.s, p = this.p, d = Math.hypot(p[0] - R[0], p[1] - R[1]), h = d > g ? [lerp(R[0], p[0], g / d), lerp(R[1], p[1], g / d)] : p; line([h[0], h[1] + this.free - g], h, 0); line(h, R, g); } else line(off(R, this.free, this.swing[0]), R, 0);
      let left = this.all - this.free; const d = this.d, tail = Math.min(this.t0, Math.max(0, left - WRAPS * d)), slack = Math.max(0, left - WRAPS * d - tail) / WRAPS; let from = R, to = L; for (let i = 0; i < WRAPS; i++) { if (left < d) break; const n = Math.min(left, d + slack * [1.7, .4, 1.1, .7, 1.1][i]), k = [[0, 5], [0, -4], [0, 1], [0, -7], [0, 7]]; line([from[0], from[1] + k[i][1]], [to[0], to[1] + k[i][1]], n); left -= n; [from, to] = [to, from]; }
      if (left > 2) { if (this.phase !== 'pull') line(L, P, left); else line(from, off(from, left, from === L ? this.swing[1] : 0), 0); } return o; }
    /* one link after another along that: [x, y, angle, which way up] */
    links() { const p = this.path(), o = []; let need = PITCH / 2, n = 0; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let at = 0; while (at + need <= L) { at += need; need = PITCH; const t = at / L; o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[1] - a[1], b[0] - a[0]), n++ & 1]); } need -= L - at; } return o; }
  }
  G.Under = Under; G.Undo = Undo; if (typeof module !== 'undefined') module.exports = { Under, Undo };
})(typeof globalThis !== 'undefined' ? globalThis : this);
