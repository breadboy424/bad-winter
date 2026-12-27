/* HOME BY TEN :: drawer.js : what is in the drawer, what moving it does, and how long the door has got. No drawing in here and no sound: step() and the rest say what happened */
(function (root) {
  const G = root.HBT = root.HBT || {}, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  /* hold: seconds the door lasts if you make no noise. loud: how much of that a knock costs. cover: things big enough to hide the one you want. win: seconds to swing in, wind: how long she takes to reach you */
  const BEATS = [
    { id: 'kitchen', room: 'dining', want: 'mallet', hold: 40, loud: .022, wind: [.75, 1.15], win: .62, big: ['menu', 'receipt', 'receipt', 'menu', 'cup', 'ladle', 'cord'], junk: ['spoon', 'fork', 'whisk', 'keys', 'pills', 'battery', 'tape', 'spoon', 'fork', 'receipt', 'battery', 'cord', 'keys', 'sponge'], ties: 0, death: 'The Kitchen Drawer' },
    { id: 'night', room: 'vanity', want: 'torch', hold: 36, loud: .028, wind: [.6, 1.0], win: .52, big: ['photo', 'brush', 'necklace', 'tissue', 'necklace', 'beads', 'receipt'], junk: ['compact', 'scent', 'varnish', 'jar', 'lipstick', 'pins', 'pills', 'beads', 'necklace', 'pins', 'compact', 'tissue', 'photo'], ties: 4, death: 'The Nightstand' },
    { id: 'closet', room: 'closet', want: 'chain', hold: 25, loud: .036, wind: [.5, .9], win: .46, big: ['folder', 'photo', 'folder', 'cord', 'cassette', 'receipt'], junk: ['keys', 'cassette', 'clip', 'ink', 'bracket', 'bolts', 'pen', 'battery', 'tape', 'photo', 'receipt', 'cord'], ties: 1, death: 'The Closet' }
  ];
  const FAST = 640, HARD = { m: 1, g: 1.25, p: .55, s: 0 };           // points a second, and how much each sort of thing is heard
  class Drawer {
    /* box: the floor of it on the screen, {yb, yf, lb, rb, lf, rf}: back and front, left and right at each. size(name, turn) -> {w, h, d}. part: {u, y, side}: a wall along it at u, and one across at y from there to that side.
       It is filled the way drawers get filled. Something flat in the bottom of each part, then the one you want, then enough on top of that to lose it, then whatever there was room for */
    constructor(beat, box, size, rnd = Math.random, part = null) {
      this.B = beat; this.box = box; this.size = size; this.rnd = rnd; this.part = part; this.breach = 0; this.t = 0; this.next = .7; this.held = null; this.ev = []; this.items = []; this.quiet = 0; this.seen = 0; this.over = null;
      const pick = l => l[rnd() * l.length | 0], S = 4, gw = Math.ceil((box.rf - box.lf) / S), gh = Math.ceil((box.yf - box.yb) / S), map = new Uint8Array(gw * gh), cell = i => [box.lf + (i % gw + .5) * S, box.yb + ((i / gw | 0) + .5) * S], room = []; for (let i = 0; i < map.length; i++) { const [x, y] = cell(i), [l, r] = this.sides(y); if (x > l && x < r) room.push(i); }
      const make = (n, x, y, c) => { const turn = rnd() * 4 | 0, p = size(n, turn), q = { n, turn, k: (G.JUNK || {})[n] || 'p', x, y, w: p.w, h: p.h, vx: 0, vy: 0, d: p.d, j: 0, c }; this.keep(q); return q; }, put = q => { for (const i of room) if (!map[i] && this.solid(q, ...cell(i))) map[i] = 1; this.items.push(q); return q; };
      const free = c => room.filter(i => !map[i] && (c === undefined || this.where(...cell(i)) === c)), gain = q => { let n = 0; for (const i of room) if (!map[i] && this.solid(q, ...cell(i))) n++; return n; }, best = (names, c, tries) => { let b = null, g = 0; const f = free(c); if (!f.length) return null; for (let i = 0; i < tries; i++) { const q = make(pick(names), ...cell(f[rnd() * f.length | 0]), c), v = gain(q); if (v > g) { g = v; b = q; } } return b; };
      const small = part ? [1, 2] : [], [cx, cy] = part ? this.mid(0) : this.at(.5, .5);
      for (const c of small) for (let i = 0; i < 3; i++) { const q = best(beat.junk, c, 5); if (q) put(q); } for (let i = 0; i < 3; i++) { const q = best(beat.big, 0, 4); if (q) put(q); }
      this.want = make(beat.want, cx + (rnd() - .5) * 60, cy + (rnd() - .5) * 30, 0); this.want.want = 1; put(this.want);
      /* on top of it, each where it is thinnest */
      for (let i = 0; i < 26; i++) { const thin = this.deep(); if (i >= 4 && thin.mean >= 3.1 && this.look() < .025) break; const [x, y] = thin.at; put(make(beat.big[i % 3 === 2 ? rnd() * beat.big.length | 0 : i % beat.big.length], x + (rnd() - .5) * 12, y + (rnd() - .5) * 10)); }
      for (let i = 0; i < 60 && 1 - free().length / room.length < .87; i++) { const q = best(i % 3 ? beat.junk : beat.big, undefined, 5); if (q) put(q); } this.full = 1 - free().length / room.length;
      for (let i = 0, q = this.items.filter(q => 'cord necklace beads keys'.includes(q.n) && q.c === undefined); i < beat.ties && i < q.length; i++) { const a = q[i], b = this.items.filter(o => o !== a && !o.want && !o.tie && !a.tie && o.c === undefined).sort((c, d) => Math.hypot(c.x - a.x, c.y - a.y) - Math.hypot(d.x - a.x, d.y - a.y))[0]; if (b) { a.tie = b; b.tie = a; } } this.look();
    }
    /* which part of it a place is in: 0 the big one, 1 the small one at the back, 2 the small one at the front. And where the long wall is at that height */
    wall(y) { const [l, r] = this.sides(y); return lerp(l, r, this.part.u); }
    where(x, y) { const p = this.part; if (!p) return 0; return (x - this.wall(y)) * p.side < 0 ? 0 : y < p.y ? 1 : 2; }
    mid(c) { const b = this.box, p = this.part, y = c === 0 ? (b.yb + b.yf) / 2 : c === 1 ? (b.yb + p.y) / 2 : (p.y + b.yf) / 2, [l, r] = this.sides(y), w = this.wall(y); return [(p.side < 0) === (c === 0) ? (w + r) / 2 : (l + w) / 2, y]; }
    /* how many things lie over the one you want, on average, and where there are fewest */
    deep() { const q = this.want, up = this.items.slice(this.items.indexOf(q) + 1).filter(o => !o.out && o !== this.held); let n = 0, s = 0, low = 99, at = [q.x, q.y], m = 0, sx = 0, sy = 0; for (let y = 2; y < q.h; y += 4) for (let x = 2; x < q.w; x += 4) { if (q.d[y * q.w + x] === 255) continue; const X = q.x - q.w / 2 + x, Y = q.y - q.h / 2 + y; let k = 0; for (const o of up) if (this.solid(o, X, Y)) k++; n++; s += k; if (k < low) { low = k; m = 0; } if (k === low && this.rnd() * ++m < 1) at = [X, Y]; } return { mean: s / (n || 1), least: low, at }; }
    at(u, v) { const b = this.box, y = lerp(b.yb, b.yf, v); return [lerp(lerp(b.lb, b.lf, v), lerp(b.rb, b.rf, v), u), y]; }
    sides(y) { const b = this.box, v = clamp((y - b.yb) / (b.yf - b.yb), 0, 1); return [lerp(b.lb, b.lf, v), lerp(b.rb, b.rf, v)]; }
    inside(x, y, m = 0) { const b = this.box, [l, r] = this.sides(y); return y > b.yb - m && y < b.yf + m && x > l - m && x < r + m; }
    /* back within the walls: of its own part if it is down in one, or of the whole drawer. True if it was up against one */
    keep(q) { const b = this.box, p = this.part, c = p ? q.c : undefined, top = c === 2 ? p.y : b.yb, end = c === 1 ? p.y : b.yf, a = c ? .44 : .36, y0 = top + q.h * (c === 2 ? .3 : .22), y1 = end - q.h * .42, y = y0 > y1 ? (y0 + y1) / 2 : clamp(q.y, y0, y1); let [l, r] = this.sides(y); if (c !== undefined) { const w = this.wall(y); if ((p.side < 0) === (c === 0)) l = w; else r = w; } const m = Math.min(q.w * a, (r - l) / 2), x = clamp(q.x, l + m, r - m), hit = Math.abs(x - q.x) > .01 || Math.abs(y - q.y) > .01; q.x = x; q.y = y; return hit; }
    solid(q, x, y) { const i = Math.round(x - q.x + q.w / 2), j = Math.round(y - q.y + q.h / 2); return i >= 0 && j >= 0 && i < q.w && j < q.h && q.d[j * q.w + i] !== 255; }
    /* 0..1: how much of the one you want can be seen */
    look() { const q = this.want, i0 = this.items.indexOf(q), up = this.items.filter((o, i) => i > i0 && !o.out && o !== this.held && Math.abs(o.x - q.x) < (o.w + q.w) / 2 && Math.abs(o.y - q.y) < (o.h + q.h) / 2); let n = 0, c = 0; for (let y = 0; y < q.h; y += 2) for (let x = y >> 1 & 1; x < q.w; x += 2) { if (q.d[y * q.w + x] === 255) continue; n++; const X = q.x - q.w / 2 + x, Y = q.y - q.h / 2 + y; if (!up.some(o => this.solid(o, X, Y))) c++; } return this.seen = c / (n || 1); }
    under(x, y, near = 0) { for (let i = this.items.length - 1; i >= 0; i--) { const q = this.items[i]; if (!q.out && this.solid(q, x, y)) return q; } if (!near) return null; let best = null, b = near; for (let i = this.items.length - 1; i >= 0; i--) { const q = this.items[i]; if (q.out) continue; const d = Math.hypot(Math.max(0, Math.abs(x - q.x) - q.w * .36), Math.max(0, Math.abs(y - q.y) - q.h * .36)); if (d < b) { b = d; best = q; } } return best; }
    say(type, o) { this.ev.push(Object.assign({ type }, o)); }
    noise(q, k = 1) { const v = HARD[q.k] * k; if (this.quiet > 0) return; this.quiet = .22; this.say('knock', { k: q.k, loud: v }); if (v) { this.breach = Math.min(1, this.breach + this.B.loud * v); this.next = Math.min(this.next, .12); } }
    grab(x, y, near) {
      if (this.over || this.held) return null; const q = this.under(x, y, near); if (!q) return null; if (q.want) { if (this.look() < .56) { q.j = .25; this.say('stuck'); return q; } this.over = 'found'; this.say('found'); return q; }
      this.held = q; q.c = undefined; q.vx = q.vy = 0; this.side = this.part ? Math.sign(x - this.wall(y)) : 0; this.items.splice(this.items.indexOf(q), 1); this.items.push(q); this.off = [q.x - x, q.y - y]; this.p = [x, y]; this.pt = this.t; this.sp = 0; q.was = true; this.say('lift', { k: q.k }); return q;
    }
    drag(x, y) {
      const q = this.held; if (!q) return; const dt = Math.max(.004, this.t - this.pt), dx = x - this.p[0], dy = y - this.p[1]; if (this.t === this.pt && !(dx || dy)) return; this.run = (this.run || 0) + Math.hypot(dx, dy); this.p = [x, y]; q.x = x + this.off[0]; q.y = y + this.off[1]; this.mx = (this.mx || 0) + dx; this.my = (this.my || 0) + dy; const inn = this.inside(q.x, q.y); if (q.was && !inn) { q.was = false; this.cross = true; } else if (inn) q.was = true; if (this.part && inn) { const s = Math.sign(q.x - this.wall(q.y)); if (s !== this.side) { this.side = s; this.cross = true; } } this.look();
    }
    drop() { const q = this.held; if (!q) return; this.held = null; const out = !this.inside(q.x, q.y, -2), v = clamp(this.sp, 0, 900); q.vx = clamp(this.svx || 0, -700, 700); q.vy = clamp(this.svy || 0, -700, 700); if (out) this.toss(q); else { q.vx *= .6; q.vy *= .6; if (v < 60) this.say('put', { k: q.k }); else if (v > 260) this.noise(q, .6); } this.look(); }
    toss(q) { q.out = true; q.ft = 0; q.vy = Math.min(q.vy, 200) - 60; this.say('out', { k: q.k }); if (q.tie) { const o = q.tie; o.tie = q.tie = null; if (!o.out && !o.want) { o.vx = q.vx * .7; o.vy = q.vy * .7; this.toss(o); } } }
    step(dt) {
      dt = Math.min(dt, .1); this.t += dt; this.quiet -= dt;
      /* how fast the hand is going, over the last moment */
      const k = Math.min(1, dt / .05); this.svx = lerp(this.svx || 0, (this.mx || 0) / dt, k); this.svy = lerp(this.svy || 0, (this.my || 0) / dt, k); this.mx = this.my = 0; this.sp = Math.hypot(this.svx, this.svy); this.pt = this.t;
      const q = this.held; if (q) { if (this.cross && this.sp > FAST * .62) this.noise(q, 1.3); else if (q.was && this.sp > FAST) this.noise(q, .8); this.cross = false; const o = q.tie; if (o && !o.want) { const dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy); if (d > 44) { o.x += dx * (1 - 44 / d); o.y += dy * (1 - 44 / d); if (!this.pull) { this.pull = true; this.say('tangle', { k: o.k }); } } else this.pull = false; } this.look(); }
      let moved = false; for (const i of this.items) { i.j = Math.max(0, i.j - dt); if (i === this.held) continue; if (i.out) { if (i.gone) continue; i.ft += dt; i.vy += 1500 * dt; i.x += i.vx * dt; i.y += i.vy * dt; if (i.ft > .42 && !i.gone) { i.gone = true; this.say('floor', { k: i.k }); } continue; } if (i.vx || i.vy) { const v = Math.hypot(i.vx, i.vy); const s0 = this.part ? Math.sign(i.x - this.wall(i.y)) : 0; i.x += i.vx * dt; i.y += i.vy * dt; const over = s0 && s0 !== Math.sign(i.x - this.wall(i.y)); if (over) i.x -= i.vx * dt; if (this.keep(i) || over) { if (v > 150) this.noise(i, clamp(v / 420, .4, 1.3)); i.vx *= -.2; i.vy *= -.2; } const f = Math.max(0, 1 - dt * 7); i.vx *= f; i.vy *= f; if (v < 14) i.vx = i.vy = 0; moved = true; } else if (!(this.held && this.held.tie === i)) this.keep(i); } if (moved) this.look();
      if (!this.over) { this.breach = Math.min(1, this.breach + dt / this.B.hold); this.next -= dt; const b = this.breach; if (this.next <= 0) { this.next = lerp(1.75, .27, Math.pow(b, .8)) * (.8 + .4 * this.rnd()); this.say('pound', { b }); for (const i of this.items) if (!i.out && i !== this.held) { i.x += (this.rnd() - .5) * 3 * b; i.y += this.rnd() * 1.6 * b; } } if (b >= 1) { this.over = 'broke'; this.held = null; this.say('broke'); } }
      const e = this.ev; this.ev = []; return e;
    }
  }
  /* She is through the door. One swing: too soon and you have to get your arm back, too late and she has you */
  class Swing { constructor(b, rnd = Math.random) { this.win = b.win; this.wind = b.wind[0] + (b.wind[1] - b.wind[0]) * rnd(); this.t = 0; this.lock = 0; this.over = null; this.lead = b.lead === undefined ? .55 : b.lead; }
    get phase() { return this.over || (this.t < this.lead ? 'in' : this.t < this.lead + this.wind ? 'wind' : 'open'); }
    press() { if (this.over || this.lock > 0) return null; if (this.phase === 'open') return this.over = 'hit'; if (this.phase === 'in') return null; this.lock = .5; return 'early'; }
    step(dt) { if (this.over) return null; const p = this.phase; this.t += dt; this.lock = Math.max(0, this.lock - dt); if (this.t > this.lead + this.wind + this.win) return this.over = 'late'; return this.phase !== p ? this.phase : null; } }
  G.Drawer = Drawer; G.Swing = Swing; G.BEATS = BEATS; if (typeof module !== 'undefined') module.exports = { Drawer, Swing, BEATS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
