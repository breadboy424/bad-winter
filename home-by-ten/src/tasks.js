/* HOME BY TEN :: tasks.js : what you do for each of the four, with your hands. No drawing in here and no sound: grab, drag, drop, and step, which says what happened.
   Film    six bits of a torn negative, put together against the glass of the fire, then put in it
   Cue     the needle, set down in the one track with nothing on it, and kept there while a scratch goes by under it
   Glass   the bathroom mirror. A hand shows where to wipe, four times
   Dial    the lock with the four numbers on it
   Scoop   ash, out of the oven and into a tin
   Pour    and into the gutter under the front door, all along it
   Bolts   the last three */
(function (root) {
  const G = root.HBT = root.HBT || {}, { min, max, abs, hypot, sin, cos, PI, floor } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  class Task { constructor(at, rnd = Math.random) { this.rnd = rnd; this.ev = []; this.t = 0; this.over = null; this.held = null; this.p = [0, 0]; this.at = at; } say(type, o) { this.ev.push(Object.assign({ type }, o)); } done() { const e = this.ev; this.ev = []; return e; } place(at) { this.at = at; } grab(x, y) { this.p = [x, y]; } drag(x, y) { this.p = [x, y]; } drop() { this.held = null; } step(dt) { this.t += dt; return this.done(); } }
  /* ---------------------------------------------------------- the photograph. at: {sill, lip, x0, x1, y0, y1}: the bottom of the glass, the edge of the stone, and the screen. Each bit knows where the whole of it would be if that bit were right */
  const FW = 148, FH = 118, CO = 3, RO = 2;
  class Film extends Task {
    constructor(at, rnd) { super(at, rnd); const n = i => { const a = []; for (let k = 0; k < 40; k++) a.push(this.rnd() - .5); return v => { const q = v / 7, j = floor(q), f = q - j; return lerp(a[(j + i) % 40], a[(j + i + 1) % 40], f) * 11 + (a[(v * 3 + i) % 40 | 0]) * 2.5; }; }, v = [0, 1, 2, 3].map(n), h = [0, 1, 2].map(n); this.cell = new Uint8Array(FW * FH);
      for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const r = y > FH / 2 + h[min(2, x / 50 | 0)](x) ? 1 : 0, c = (x > FW / 3 + v[r](y) ? 1 : 0) + (x > FW * 2 / 3 + v[r + 2](y) ? 1 : 0); this.cell[y * FW + x] = r * CO + c; }
      /* how far each one goes, for laying them out */ this.box = []; for (let i = 0; i < 6; i++) this.box.push([99, 99, 0, 0]); for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const b = this.box[this.cell[y * FW + x]]; b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = max(b[2], x); b[3] = max(b[3], y); }
      this.bits = [0, 1, 2, 3, 4, 5].map(i => ({ i, g: i, x: 0, y: 0 })); this.z = this.bits.slice(); this.lay(); this.burn = 0; }
    lay() { const { x0, x1, y1, lip } = this.at, o = [0, 1, 2, 3, 4, 5].sort(() => this.rnd() - .5), two = x1 - x0 < 400, n = two ? 3 : 6, w = min(two ? 74 : 72, (x1 - x0 - 16) / n); o.forEach((i, k) => { const b = this.box[i], q = this.bits[i], cx = (x0 + x1) / 2 + (k % n - (n - 1) / 2) * w, cy = two ? lerp(lip + 42, y1 - 40, k / 3 | 0) : (lip + 12 + y1) / 2 + 6 * (k & 1 ? 1 : -1); q.x = Math.round(cx - (b[0] + b[2]) / 2); q.y = Math.round(cy - (b[1] + b[3]) / 2); }); }
    place(at) { const o = this.at, dx = (at.x0 + at.x1 - o.x0 - o.x1) / 2, dy = at.sill - o.sill; this.at = at; for (const q of this.bits) { q.x += dx; q.y += dy; } this.held = null; }
    on(q, x, y) { x = Math.round(x - q.x); y = Math.round(y - q.y); return x >= 0 && y >= 0 && x < FW && y < FH && this.cell[y * FW + x] === q.i; }
    under(x, y, r = 0) { for (let k = this.z.length - 1; k >= 0; k--) if (this.on(this.z[k], x, y)) return this.z[k]; for (let d = 3; d <= r; d += 4) for (let a = 0; a < 6.2; a += .7) for (let k = this.z.length - 1; k >= 0; k--) if (this.on(this.z[k], x + d * cos(a), y + d * sin(a))) return this.z[k]; return null; }
    get whole() { return this.bits.every(q => q.g === this.bits[0].g); }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over || this.burn) return null; const q = this.under(x, y, r); if (!q) return null; this.held = q; const l = this.z.filter(o => o.g === q.g); this.z = this.z.filter(o => o.g !== q.g).concat(l); this.say('lift'); return q; }
    drag(x, y) { const dx = Math.round(x - this.p[0]), dy = Math.round(y - this.p[1]); this.p = [this.p[0] + dx, this.p[1] + dy]; if (!this.held) return; const l = this.bits.filter(o => o.g === this.held.g), { x0, x1, y0, y1 } = this.at; for (const q of l) { q.x += dx; q.y += dy; } let ox = 0, oy = 0; const b = this.box[this.held.i], cx = this.held.x + (b[0] + b[2]) / 2, cy = this.held.y + (b[1] + b[3]) / 2; ox = clamp(cx, x0 + 8, x1 - 8) - cx; oy = clamp(cy, y0 + 8, y1 - 8) - cy; for (const q of l) { q.x += ox; q.y += oy; } }
    drop() { const h = this.held; if (!h) return; this.held = null; let any = false; for (let again = 1; again;) { again = 0; for (const q of this.bits) for (const o of this.bits) { if (q.g !== h.g || o.g === h.g) continue; const dc = abs(q.i % CO - o.i % CO), dr = abs((q.i / CO | 0) - (o.i / CO | 0)); if (dc + dr !== 1 || abs(q.x - o.x) > 9 || abs(q.y - o.y) > 9) continue; const dx = o.x - q.x, dy = o.y - q.y, g = o.g; for (const k of this.bits) if (k.g === h.g && k !== q) { k.x += dx; k.y += dy; } q.x += dx; q.y += dy; const was = h.g; for (const k of this.bits) if (k.g === was) k.g = g; any = again = 1; } } this.say(any ? (this.whole ? 'whole' : 'join') : 'put'); }
    step(dt) { this.t += dt; const q = this.bits[0]; if (!this.burn && this.whole && this.held && q.y + FH > this.at.sill + 16) { this.burn = .001; this.held = null; this.say('catch'); } if (this.burn && !this.over) { this.burn += dt / 2.6; const to = this.at.sill - FH * .55; for (const k of this.bits) { k.y += (to - k.y) * min(1, dt * 5); } if (this.burn >= 1) { this.over = 'done'; this.say('done'); } } return this.done(); }
  }
  /* ---------------------------------------------------------- the record. In metres from the middle of it. TR: where each track starts, outside in, and where the last one stops */
  const REV = 1.8, OFF = .0021;
  class Cue extends Task {
    constructor(at, rnd) { super(at, rnd); const w = [.021, .017, .0125, .019, .0145], d = 1 + floor(this.rnd() * 3), l = w.slice(); [l[2], l[d]] = [l[d], l[2]]; this.dead = d; this.TR = [.1435]; for (const v of l) this.TR.push(this.TR[this.TR.length - 1] - v); this.ph = 0; this.sp = 1; this.up = 1; this.r = .3; this.q = 0; this.good = 0; this.hold = 0; this.sat = 0; this.kn = 0; this.lift = 1; this.home = true; }
    track(q = this.q) { for (let i = 0; i < 5; i++) if (q <= this.TR[i] && q > this.TR[i + 1]) return i; return -1; }
    /* where the needle is, for how far out it is; and the other way about */
    needle() { const { P, L, k, c } = this.at, d = hypot(...P), r = this.home ? this.at.rest : this.r, a = Math.atan2(-P[1], -P[0]), b = Math.acos(clamp((d * d + L * L - r * r) / (2 * d * L), -1, 1)), t = a + b; this.ang = t; return [c[0] + (P[0] + L * cos(t)) * k, c[1] - (P[1] + L * sin(t)) * k]; }
    out(x, y) { const { c, k } = this.at; return hypot((x - c[0]) / k, (y - c[1]) / k); }
    grab(x, y, r = 4) { this.p = this.p0 = [x, y]; if (this.over) return null; const n = this.needle(); if (hypot(x - n[0], y - n[1]) > 26 + r) return null; this.held = { d: this.lift ? 0 : null }; this.off = [n[0] - x, n[1] - y]; this.hold = 0; return this.held; }
    drag(x, y) { this.p = [x, y]; const h = this.held; if (!h) return; if (h.d === null) { if (hypot(x - this.p0[0], y - this.p0[1]) < 7) return; h.d = 0; this.off = [this.off[0] + this.p0[0] - x, this.off[1] + this.p0[1] - y]; } if (!this.lift) { this.lift = 1; this.good = 0; this.say('up'); } const v = clamp(this.out(x + this.off[0], y + this.off[1]), .052, .185); this.home = false; this.r = v; }
    drop() { const h = this.held; this.held = null; if (!h || h.d === null || !this.lift) return; if (this.r > .149) { this.home = this.r > .16; if (this.home) return; this.r = .146; } this.lift = 0; this.good = 0; this.q = this.r - OFF * sin(this.ph); this.say('down', { track: this.track() }); }
    /* a finger on it, without moving it */ steady(on) { if (on && !this.lift && !this.held) this.held = { d: null }; else if (!on && this.held && this.held.d === null) this.held = null; }
    step(dt) { this.t += dt; const st = this.held && this.held.d === null; this.hold = st ? this.hold + dt : 0; const to = this.hold > .7 ? 0 : 1; this.sp += clamp(to - this.sp, -1.6 * dt, 2.4 * dt); const was = this.ph; this.ph += 2 * PI / REV * this.sp * dt;
      if (!this.lift && !this.over) { this.q -= .00012 * this.sp * dt; this.r = this.q + OFF * sin(this.ph); const a = this.needleAt(), f = v => floor((v - a) / (2 * PI)); if (f(this.ph) !== f(was)) { const d = this.track() === this.dead; if (st) { this.say('scratch', { b: .3 }); if (d) { this.good++; this.say('pass', { n: this.good }); if (this.good >= 3) { this.over = 'done'; this.say('done'); } } } else { this.q += (this.rnd() < .7 ? 1 : -1) * lerp(.011, .017, this.rnd()); this.q = clamp(this.q, .064, .142); this.good = 0; this.kn = .25; this.say('scratch', { b: 1 }); } } } this.kn = max(0, this.kn - dt); return this.done(); }
    /* the angle on the record the scratch has to be at to be under the needle */
    needleAt() { const n = this.needle(), { c } = this.at; return Math.atan2(-(n[1] - c[1]), n[0] - c[0]); }
    get quiet() { return !this.lift && this.track() === this.dead; }
  }
  /* ---------------------------------------------------------- the mirror. at: {x0, y0, x1, y1} of what you can reach of it. fog: 1 is all fog, a value for every three points */
  const C = 3;
  class Glass extends Task {
    constructor(at, rnd, code) { super(at, rnd); this.code = code; this.n = 0; this.show = 0; this.rush = 0; const s = this.rnd() < .5 ? 0 : 1; this.spots = [0, 1, 2, 3].map(i => [(i + s) & 1 ? .74 + .06 * this.rnd() : .2 + .06 * this.rnd(), .15 + i * .235]); this.fresh(); }
    fresh() { const { x0, x1, y0, y1 } = this.at; this.w = Math.ceil((x1 - x0) / C); this.h = Math.ceil((y1 - y0) / C); this.fog = new Float32Array(this.w * this.h).fill(1); this.R = clamp(min((x1 - x0) * .16, (y1 - y0) * .105), 22, 36); }
    place(at) { this.at = at; this.fresh(); this.held = null; }
    spot(i) { const { x0, x1, y0, y1 } = this.at, [u, v] = this.spots[i]; return [lerp(x0, x1, u), lerp(y0, y1, v)]; }
    clear(i) { const [x, y] = this.spot(i), { x0, y0 } = this.at, R = this.R; let n = 0, c = 0; for (let b = -R; b <= R; b += C) for (let a = -R; a <= R; a += C) { if (a * a + b * b > R * R) continue; const u = (x + a - x0) / C | 0, v = (y + b - y0) / C | 0; if (u < 0 || v < 0 || u >= this.w || v >= this.h) continue; n++; if (this.fog[v * this.w + u] < .4) c++; } return c / n; }
    grab(x, y) { this.p = [x, y]; this.held = { d: 0 }; this.rub(x, y); return this.held; }
    drag(x, y) { if (this.held) { const [a, b] = this.p, L = hypot(x - a, y - b), n = Math.ceil(L / 6); for (let i = 1; i <= n; i++) this.rub(lerp(a, x, i / n), lerp(b, y, i / n)); this.held.d += L; if (this.held.d > 34) { this.held.d = 0; this.say('wipe'); } } this.p = [x, y]; }
    rub(x, y) { const { x0, y0 } = this.at, R = 15, w = this.w; for (let b = -R; b <= R; b += C) for (let a = -R; a <= R; a += C) { const u = (x + a - x0) / C | 0, v = (y + b - y0) / C | 0; if (u < 0 || v < 0 || u >= w || v >= this.h) continue; const d = hypot(a, b) / R; if (d < 1) this.fog[v * w + u] = min(this.fog[v * w + u], d < .75 ? 0 : (d - .75) * 3); }
      /* anywhere the hand isn't, and it all comes back quicker */ if (this.n < 4 && this.show > .5) { const l = []; for (let i = 0; i <= this.n; i++) l.push(this.spot(i)); if (!l.some(([a, b]) => hypot(x - a, y - b) < this.R + 34)) { this.wrong = (this.wrong || 0) + 1; if (this.wrong > 14) { this.wrong = 0; this.rush = 3.2; this.show = 0; this.say('wrong'); } } } }
    step(dt) { this.t += dt; const k = dt / (this.n >= 4 ? 26 : 9) * (this.rush > 0 ? 5 : 1); this.rush = max(0, this.rush - dt); const f = this.fog; for (let i = 0; i < f.length; i++) if (f[i] < 1) f[i] = min(1, f[i] + k); this.show = min(1, this.show + dt / .9); if (this.n < 4 && this.show >= .6 && this.clear(this.n) > .72) { this.n++; this.show = 0; this.say('digit', { n: this.n }); if (this.n === 4) this.say('read'); } return this.done(); }
  }
  /* ---------------------------------------------------------- four wheels. at: {c: the middle of the wheels, w: from one to the next, R} */
  class Dial extends Task {
    constructor(at, rnd, code) { super(at, rnd); this.code = code; this.v = code.map(c => (c + 2 + floor(this.rnd() * 7)) % 10); this.sel = 0; this.pop = 0; }
    wheel(x, y, r = 4) { const { c, w } = this.at, i = Math.round((x - c[0]) / w + 1.5); return i >= 0 && i < 4 && abs(y - c[1]) < 46 + r ? i : -1; }
    grab(x, y, r) { this.p = [x, y]; if (this.over || this.pop) return null; const i = this.wheel(x, y, r); if (i < 0) return null; this.sel = i; this.held = { i }; return this.held; }
    drag(x, y) { if (this.held) { const i = this.held.i, a = Math.round(this.v[i]); this.v[i] -= (y - this.p[1]) / 22; if (Math.round(this.v[i]) !== a) this.say('tick'); } this.p = [x, y]; }
    turn(n) { if (this.over || this.pop) return; this.v[this.sel] = Math.round(this.v[this.sel]) + n; this.say('tick'); this.set(); }
    drop() { if (!this.held) return; const i = this.held.i; this.held = null; this.v[i] = Math.round(this.v[i]); this.set(); }
    set() { if (this.v.every((v, i) => ((Math.round(v) % 10) + 10) % 10 === this.code[i])) { this.pop = .001; this.say('open'); } }
    step(dt) { this.t += dt; if (this.pop && !this.over) { this.pop += dt; if (this.pop > .9) { this.over = 'done'; this.say('done'); } } return this.done(); }
  }
  /* ---------------------------------------------------------- out of the oven. at: {base, x0, x1, tin: [x, y], y0, y1}. h: how deep it is, for every four points along the tray */
  const Q = 4, FULL = 3;
  class Scoop extends Task {
    constructor(at, rnd) { super(at, rnd); this.fill = 0; this.load = 0; this.fresh(); this.push = 0; this.bits = []; }
    fresh() { const { x0, x1 } = this.at, n = this.n = (x1 - x0) / Q | 0, a = [.3 + .1 * this.rnd(), .62 + .1 * this.rnd()]; this.h = Float32Array.from({ length: n }, (_, i) => { const u = i / n; return max(0, 9 + 50 * Math.exp(-(((u - a[0]) / .13) ** 2)) + 42 * Math.exp(-(((u - a[1]) / .16) ** 2)) + 4 * sin(u * 40) - 26 * max(0, abs(u - .5) * 2 - .82) * 5); }); this.pos = [this.at.tin[0] - 60, Math.max(this.at.y0 + 40, this.at.base - 90)]; }
    place(at) { const d = [at.tin[0] - this.at.tin[0], at.base - this.at.base]; this.at = at; this.pos = [this.pos[0] + d[0], this.pos[1] + d[1]]; this.held = null; if (((at.x1 - at.x0) / Q | 0) !== this.n) this.fresh(); }
    top(x) { const i = (x - this.at.x0) / Q | 0; return this.at.base - (i >= 0 && i < this.n ? this.h[i] : 0); }
    grab(x, y) { this.p = [x, y]; if (this.over) return null; this.held = { off: hypot(x - this.pos[0], y - this.pos[1]) < 60 ? [this.pos[0] - x, this.pos[1] - y] : [0, 0] }; return this.held; }
    overTin() { const [a, b] = this.at.tin; return abs(this.pos[0] - a) < 58 && this.pos[1] < b + 24 && this.pos[1] > min(b - 130, this.at.base - 24); }
    drop() { if (!this.held) return; this.held = null; if (!this.load) return; if (this.overTin()) { this.fill = min(FULL, this.fill + this.load); this.say('tip', { n: this.fill }); this.puff(10, this.at.tin[0], this.at.tin[1] - 40); if (this.fill > FULL - .3) { this.over = 'done'; this.say('done'); } } else { this.say('spill'); this.puff(26 * this.load, ...this.pos); this.back(this.pos[0], this.load); } this.load = 0; }
    puff(n, x, y) { for (let i = 0; i < n; i++) this.bits.push({ x: x + (this.rnd() - .5) * 50, y: y + (this.rnd() - .5) * 10, u: (this.rnd() - .5) * 50, v: 20 * this.rnd(), c: this.rnd() < .3 ? 1 : 3 }); }
    back(x, k) { const i = clamp((x - this.at.x0) / Q | 0, 6, this.n - 7); for (let a = -9; a <= 9; a++) if (i + a >= 0 && i + a < this.n) this.h[i + a] += 17 * k * (1 - abs(a) / 10); }
    step(dt) { this.t += dt; const [px, py] = this.pos; if (this.held) { const { off } = this.held, k = min(1, dt * (this.load ? 9 : 16)), X = clamp(this.p[0] + off[0], this.at.sx0 || 0, this.at.sx1 || 999), Y = clamp(this.p[1] + off[1], this.at.y0 + 10, this.at.y1 - 14); let nx = lerp(px, X, k), ny = lerp(py, Y, k); /* the tray stops it, unless it is full and in front of it, over the tin */ if (!(this.load > .5 && abs(nx - this.at.tin[0]) < 62) && nx > this.at.x0 && nx < this.at.x1 && py <= this.at.base && ny > this.at.base - 5) ny = this.at.base - 5; this.pos = [nx, ny]; const v = hypot(nx - px, ny - py) / max(dt, .001), deep = ny - this.top(nx);
        if (deep > 4 && ny <= this.at.base && this.load < 1) { this.push += abs(nx - px); if (this.push > 5) { const q = min(1 - this.load, this.push / 46); this.load += q; this.push = 0; const i = (nx - this.at.x0) / Q | 0; for (let a = -8; a <= 8; a++) if (i + a >= 0 && i + a < this.n) this.h[i + a] = max(4, this.h[i + a] - 17 * q * (1 - abs(a) / 9)); if (!this.dug || this.t - this.dug > .22) { this.dug = this.t; this.say('dig'); } } }
        else if (this.load > .05 && v > 620) { const q = min(this.load, dt * 2.2); this.load -= q; this.puff(q * 40, nx, ny); if (nx > this.at.x0 && nx < this.at.x1 && ny < this.at.base) this.back(nx, q); if (!this.sp || this.t - this.sp > .25) { this.sp = this.t; this.say('spill'); } } }
      /* it won't stand any steeper than this */ for (let r = 0; r < 2; r++) for (let i = 0; i + 1 < this.n; i++) { const d = this.h[i] - this.h[i + 1]; if (abs(d) > 4.2) { const m = (abs(d) - 4.2) * .25 * Math.sign(d); this.h[i] -= m; this.h[i + 1] += m; } } for (const b of this.bits) { b.v += 500 * dt; b.x += b.u * dt; b.y += b.v * dt; } this.bits = this.bits.filter(b => b.y < this.at.base + 60 && b.y < this.at.y1); return this.done(); }
  }
  
  /* ---------------------------------------------------------- along the bottom of the door. at: {x0, x1, y, y0, y1}. f: how full, for each of seventy parts of it */
  const N = 70;
  class Pour extends Task {
    constructor(at, rnd) { super(at, rnd); this.f = new Float32Array(N); this.left = N * 1.75; this.pos = [(at.x0 + at.x1) / 2, at.y + 60]; this.bits = []; this.snd = 0; }
    place(at) { this.at = at; this.held = null; this.pos = [(at.x0 + at.x1) / 2, at.y + 60]; }
    refill() { this.left = N * 1.75; }
    grab(x, y) { this.p = [x, y]; if (this.over) return null; this.held = {}; return this.held; }
    /* it comes out of the lip, which is up and to the left of where it is held */
    lip() { return [this.pos[0], this.pos[1] - 44]; }
    get pouring() { return !!this.held && this.left > 0 && this.pos[1] - 44 < this.at.y + 46 && this.pos[1] - 44 > this.at.y - 70; }
    step(dt) { this.t += dt; const k = min(1, dt * 11), { x0, x1, y } = this.at, w = (x1 - x0) / N; this.pos = [lerp(this.pos[0], this.p[0] || this.pos[0], k), lerp(this.pos[1], this.p[1] || this.pos[1], k)]; if (this.pouring) { const q = min(this.left, 19 * dt); this.left -= q; const c = (this.lip()[0] - x0) / w - .5; let s = 0; const g = i => Math.exp(-(((i - c) / 1.9) ** 2)); for (let i = floor(c) - 5; i <= c + 5; i++) s += g(i); for (let i = floor(c) - 5; i <= c + 5; i++) if (i >= 0 && i < N) this.f[i] = min(1.5, this.f[i] + q * g(i) / s); this.snd -= dt; if (this.snd <= 0) { this.snd = .34; this.say('pour'); } if (this.left <= 0) this.say('empty'); }
      /* the air coming up through what is left open takes some of it back */ let low = 0; for (let i = 0; i < N; i++) { if (this.f[i] < .92) { low++; if (this.f[i] > .06 && this.f[i] < .5) this.f[i] -= .03 * dt; if (this.rnd() < dt * .35) this.bits.push({ x: x0 + (i + this.rnd()) * w, y, u: (this.rnd() - .5) * 12, v: -30 - 50 * this.rnd(), t: 0 }); } } this.open = low / N; for (const b of this.bits) { b.t += dt; b.x += (b.u + 8 * sin(b.t * 7 + b.x)) * dt; b.y += b.v * dt; } this.bits = this.bits.filter(b => b.t < 1.1); if (!low && !this.over) { this.over = 'done'; this.say('done'); } return this.done(); }
  }
  /* ---------------------------------------------------------- three bolts, and somebody coming. at: {bolts: [[x, y]...]} */
  class Bolts extends Task {
    constructor(at, rnd, hold = 15) { super(at, rnd); this.off = at.bolts.map(() => 0); this.breach = 0; this.next = .6; this.H = hold; this.sel = 0; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over) return null; let b = 34 + r, w = -1; this.at.bolts.forEach(([a, c], i) => { const d = hypot(x - a, (y - c) * 1.1); if (d < b && !this.off[i]) { b = d; w = i; } }); if (w < 0) return null; this.held = { i: w, d: 0 }; this.say('hold'); return this.held; }
    drag(x, y) { const h = this.held; if (h) { h.d += hypot(x - this.p[0], y - this.p[1]); if (h.d > 62) this.back(h.i); } this.p = [x, y]; }
    back(i) { if (this.off[i] || this.over) return; this.off[i] = 1; this.held = null; this.say('bolt'); if (this.off.every(Boolean)) { this.over = 'done'; this.say('done'); } }
    step(dt) { this.t += dt; if (!this.over) { this.breach = min(1, this.breach + dt / this.H); this.next -= dt; if (this.next <= 0) { this.next = lerp(1.1, .34, this.breach); this.say('walk', { b: this.breach }); } if (this.breach >= 1) { this.over = 'broke'; this.held = null; this.say('broke'); } } return this.done(); }
  }
  Object.assign(G, { Film, Cue, Glass, Dial, Scoop, Pour, Bolts, FILM: { W: FW, H: FH } }); if (typeof module !== 'undefined') module.exports = G;
})(typeof globalThis !== 'undefined' ? globalThis : this);
