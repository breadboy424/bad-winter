/* HOME BY TEN :: finds.js : what has to be found and put right in act IV before the four things can be done, and where it has all got to.
   No drawing in here and no sound. CAMS and PUT: where each close-up is looked at from and where things are in it, in metres; bake/finds.js makes the pictures from the same numbers.
     Finds    where each thing is this time, what you have, what you have put right, and what comes next for each of the four. It lives in state.S.finds
     Rummage  a drawer, a dish, a shelf: move what is on top, take what you want
     Case     two catches, then the same          Pockets  put a hand in and pull out what is there
     Gap      two cushions, held apart            Rack     sleeves, one after another
     Fuse     the one that isn't burnt out        Fit      the needle, on to the end of the arm
     Light    the gas, a match, and the fire      Tap      hot and cold
     Valve    a lever that has not been moved     Under    that, and what is in front of it
     Peel     tape, off the oven door
     Screws   four, out of the cover under the front door */
(function (root) {
  const G = root.HBT = root.HBT || {}, { min, max, abs, hypot, sin, cos, PI, floor, round, atan2 } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  /* looking down at a slant at t, or straight at it. ppm: points to a metre there */
  const over = (ppm, a, t, H, W) => ({ p: [t[0], t[1] + 2 * sin(a), t[2] - 2 * cos(a)], yaw: 0, down: a, f: ppm * 2, hz: H / 2, W }), at = (ppm, t, H, d = 1.2, a = 0) => ({ p: [t[0], t[1] + d * sin(a), -d * cos(a)], yaw: 0, down: a, f: ppm * d, hz: H / 2 }), two = (w, t) => ({ wide: w, tall: t });
  const CAMS = {
    drawer: two(over(490, .75, [0, 0, .03], 400), over(490, .75, [0, 0, .03], 640)), dish: two(over(490, .75, [0, 0, .06], 400), over(490, .75, [0, 0, .06], 640)), cupboard: two(at(600, [0, .33], 400, 1.2, .1), at(520, [0, .33], 640, 1.2, .1)), cabinet: two(at(700, [-.05, .255], 400, .9, .06), at(730, [0, .255], 640, .9, .06)), jewel: two(over(1300, 1.1, [0, 0, .07], 400), over(730, 1.1, [0, 0, .07], 640)),
    tapes: two(at(900, [0, .045], 400, 1, .12), at(760, [0, .045], 640, 1, .12)), coats: two(at(430, [0, .05], 400, 1.2), at(440, [0, .02], 640, 1.2)), case: two(over(900, .75, [0, .06, .09], 400), over(560, .75, [0, .06, .09], 640)), sofa: two(over(640, .9, [0, .12, 0], 400, 720), over(540, .9, [0, .12, 0], 640, 440)), panel: two(at(1000, [0, 0], 400), at(640, [0, 0], 640)), head: two(at(600, [.08, .02], 400, 2.2, .06), at(400, [.0, .02], 640, 2.2, .06)),
    tap: two(over(760, .95, [0, -.02, .03], 400), over(500, .95, [0, -.02, .03], 640)), sink: two(at(600, [0, .29], 400, 1.1, .06), at(450, [0, .29], 640, 1.1, .06)), bath: two(at(640, [0, .27], 400, 1.1, .1), at(470, [0, .27], 640, 1.1, .1)), oven: two(at(640, [0, .29], 400, 1.2), at(400, [0, .27], 640, 1.2)), grate: two({ p: [0, 1.1, 0], yaw: 0, down: PI / 2, f: 860 * 1.1, hz: 214 }, { p: [-.24, 1.1, 0], yaw: 0, down: PI / 2, f: 860 * 1.1, hz: 300 })
  };
  const PUT = {
    dish: { c: [0, .02] }, sofa: { gap: .12 }, valve: { sink: two([-.17, .27], [-.1, .27]), bath: two([-.08, .24], [-.02, .24]) }, tap: { lip: [0, .1, .0], x: .1 }, oven: { door: [.27, 0, .48] }, grate: { screws: [-.318, -.142, .142, .318] }, head: { slot: [0, 0] },
    /* x, then the pocket: how far to the side and how high */ coats: two([[-.4, -.2, .07], [.0, -.13, .08], [.4, -.2, -.07]], [[-.2, -.22, -.004], [.0, -.12, .05], [.2, -.22, .004]]),
    panel: { wide: { box: [.29, .17], at: [-.225, -.135, -.045, .045, .135, .225].map(x => [x, .055]), gap: 3, shelf: -.13 }, tall: { box: [.165, .25], at: [[-.105, .14], [0, .14], [.105, .14], [-.105, -.04], [0, -.04], [.105, -.04]], gap: 4, shelf: -.21 } }
  };
  /* a place in a picture, in points from its corner */
  const spot3 = (c, W, [x, y, z]) => { const dx = x - c.p[0], dy = y - c.p[1], dz = z - c.p[2], a = c.down || 0, t = dz * cos(a) - dy * sin(a), u = dy * cos(a) + dz * sin(a); return [W / 2 + c.f * dx / t, c.hz - c.f * u / t, c.f / t]; };

  /* ---------------------------------------------------------- where it has all got to. Each of these can be in any of these places */
  const MAYBE = { bitsA: ['case', 'coats', 'tapes'], bitsB: ['sofa', 'bedside'], matches: ['kdrawer', 'cupboard', 'coats'], needle: ['jewel', 'tapes', 'cabinet'], record: ['lp', 'rack'], tin: ['cupboard', 'cabinet', 'sink'], driver: ['kdrawer', 'dish', 'coats', 'jewel'], valve: ['sink', 'bath'] };
  /* and what is what: the room each place is in */
  const ROOM = { film: 'vanity', jewel: 'vanity', bedside: 'vanity', lp: 'guest', case: 'guest', tapes: 'guest', rack: 'lounge', sofa: 'lounge', hearth: 'lounge', deck: 'lounge', kdrawer: 'dining', cupboard: 'dining', sink: 'dining', oven: 'dining', glass: 'bathroom', tap: 'bathroom', cabinet: 'bathroom', bath: 'bathroom', dish: 'foyer', coats: 'foyer', grate: 'foyer', dial: 'foyer', panel: 'hall' };
  const GOT = ['film', 'bitsA', 'bitsB', 'matches', 'needle', 'record', 'tin', 'driver'], DID = ['fire', 'fuse', 'needle', 'water', 'tape', 'grate'], BITS = ['film', 'bitsA', 'bitsB'];
  const Finds = {
    MAYBE, ROOM, GOT, DID,
    fresh(rnd = Math.random) { const o = { v: 1, at: {}, got: {}, did: {}, seen: {}, last: [], run: 0, fuse: floor(rnd() * 3) }; for (;;) { const n = {}; for (const k in MAYBE) { const l = MAYBE[k]; n[o.at[k] = l[floor(rnd() * l.length)]] = (n[o.at[k]] || 0) + (k === 'valve' ? 0 : 1); } if (Object.keys(n).every(k => n[k] < 2)) return o; } },
    /* what came back from the disk may be anything */
    check(f, rnd) { if (!f || f.v !== 1 || !f.at || Object.keys(MAYBE).some(k => !MAYBE[k].includes(f.at[k]))) return Finds.fresh(rnd); const flags = (o, l) => Object.fromEntries(l.filter(k => o && o[k]).map(k => [k, 1])); return { v: 1, at: Object.fromEntries(Object.keys(MAYBE).map(k => [k, f.at[k]])), got: flags(f.got, GOT), did: flags(f.did, DID), seen: flags(f.seen, Object.keys(ROOM)), last: (Array.isArray(f.last) ? f.last : []).filter(k => ['film', 'bitsA', 'bitsB', 'record', 'ash'].includes(k)), run: f.run && f.did && f.did.water ? 1 : 0, fuse: clamp(f.fuse | 0, 0, 2) }; },
    whole: f => BITS.every(k => f.got[k]),
    /* a coin, a knife or a nail file, by where it was */ kind: f => ({ kdrawer: 'knife', jewel: 'file' })[f.at.driver] || 'coin',
    /* what there is to take in a place: [thing, still there] */
    inside(f, p) { return Object.keys(MAYBE).filter(k => k !== 'valve' && MAYBE[k].includes(p)).map(k => ({ k, here: f.at[k] === p && !f.got[k] && !(k === 'matches' && f.did.fire) && !(k === 'needle' && f.did.needle) && !(k === 'driver' && f.did.grate), was: f.at[k] !== p })); },
    /* carry: state.S.carry, done: state.S.act4Tasks */
    take(f, k, carry) { f.got[k] = 1; if (['film', 'bitsA', 'bitsB', 'record'].includes(k)) { f.last = f.last.filter(q => q !== k).concat(k); } if (k === 'record') carry.record = true; if (BITS.includes(k)) carry.photo = Finds.whole(f); },
    /* she has been through you. One thing goes: the last you picked up. It is where you found it. The tin you keep; the ash is back in the oven */
    drop(f, carry) { if (carry.photo && !Finds.whole(f)) for (const k of BITS) if (!f.got[k]) { f.got[k] = 1; f.last.push(k); } if (carry.record && !f.got.record) { f.got.record = 1; f.last.push('record'); } if (carry.ash && !f.last.includes('ash')) f.last.push('ash'); for (;;) { const k = f.last.pop(); if (!k) return null; if (k === 'ash') { if (!carry.ash) continue; carry.ash = false; return k; } if (!f.got[k]) continue; delete f.got[k]; if (k === 'record') carry.record = false; else carry.photo = false; delete f.seen[k === 'film' ? 'film' : f.at[k]]; return k; } },
    /* burned, or played, or poured: it isn't on you any more */ spent(f, k) { const l = { photo: BITS, record: ['record'], ash: ['ash'] }[k] || []; f.last = f.last.filter(q => !l.includes(q)); },
    /* what comes next for each of them, and so where they stand. [place, room] */
    next(f, k, carry) {
      const g = f.got, d = f.did, a = f.at, to = p => [p, ROOM[p]]; if (k === 'photo') return to(carry.photo ? 'hearth' : !g.film ? 'film' : !g.bitsA ? a.bitsA : !g.bitsB ? a.bitsB : 'hearth').concat() && (carry.photo || Finds.whole(f) ? (d.fire || g.matches ? to('hearth') : to(a.matches)) : to(!g.film ? 'film' : !g.bitsA ? a.bitsA : a.bitsB));
      if (k === 'record') return !carry.record ? to(a.record) : !d.fuse ? to('panel') : !d.needle && !g.needle ? to(a.needle) : to('deck');
      if (k === 'mirror') return carry.mirror ? to('dial') : !d.water ? to(a.valve) : to(f.run ? 'glass' : 'tap');
      return carry.ash ? (d.grate ? to('grate') : g.driver ? to('grate') : to(a.driver)) : !d.tape ? to('oven') : !g.tin ? to(a.tin) : to('oven');
    }
  };

  /* ---------------------------------------------------------- hands. grab, drag, drop, and step, which says what happened. {type: 'noise', k}: how loud that was, 0..1 */
  class Hand { constructor(at, rnd = Math.random) { this.rnd = rnd; this.ev = []; this.t = 0; this.over = null; this.held = null; this.p = [0, 0]; this.at = at; } say(type, o) { this.ev.push(Object.assign({ type }, o)); } noise(k) { this.say('noise', { k }); } done() { const e = this.ev; this.ev = []; return e; } win() { this.over = 'done'; this.held = null; this.say('done'); } place(at) { this.at = at; } grab(x, y) { this.p = [x, y]; } drag(x, y) { this.p = [x, y]; } drop() { this.held = null; } step(dt) { this.t += dt; return this.done(); } }

  /* at: {o: the corner of the picture, view, things(view) -> [...], box: [x0, y0, x1, y1] things stay in}. A thing: {n: picture, x, y: its middle, w, h, s: what it is made of, want: what it is to you, fixed, gone, was} */
  class Rummage extends Hand {
    constructor(at, rnd) { super(at, rnd); this.lay(); }
    lay() { this.l = this.at.things(this.at.view, this.rnd); this.view = this.at.view; }
    place(at) { this.at = at; this.held = null; if (at.view !== this.view) { const g = new Set(this.l.filter(t => t.gone).map(t => t.want)); this.lay(); for (const t of this.l) if (t.want && g.has(t.want)) t.gone = 1; } }
    under(x, y, r) { const [ox, oy] = this.at.o, u = x - ox, v = y - oy; for (const e of [0, r]) for (let i = this.l.length - 1; i >= 0; i--) { const t = this.l[i]; if (t.was || t.gone || t.fixed && !t.want) continue; if (abs(u - t.x) < t.w / 2 + e && abs(v - t.y) < t.h / 2 + e) return t; } return null; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over || this.got) return null; const t = this.under(x, y, r); if (!t) return null; if (t.want) { this.take(t); return null; } this.held = t; this.l = this.l.filter(o => o !== t).concat(t); this.say('lift', { s: t.s }); return t; }
    take(t) { t.gone = 1; this.got = t; this.say('take', { k: t.want, t }); }
    drag(x, y) { const t = this.held; if (t) { const [x0, y0, x1, y1] = this.at.box, a = t.x, b = t.y; t.x = clamp(t.x + x - this.p[0], x0, x1); t.y = clamp(t.y + y - this.p[1], y0, y1); this.fast = max(this.fast || 0, hypot(t.x - a, t.y - b)); this.run = (this.run || 0) + hypot(t.x - a, t.y - b); if (this.run > 46) { this.run = 0; this.say('slide', { s: t.s }); } } this.p = [x, y]; }
    drop() { const t = this.held; if (!t) return; this.held = null; this.rest(t); this.say('put', { s: t.s, k: this.fast > 34 ? 1 : 0 }); if (this.fast > 34 && t.s !== 's') this.noise(.22); this.fast = 0; }
    /* on a shelf it goes down as far as the next one */ rest(t) { const l = this.at.floors; if (!l) return; const b = t.y + t.h / 2 - 6; t.y = (l.find(f => f >= b) || l[l.length - 1]) - t.h / 2; }
    get more() { return this.l.some(t => t.want && !t.gone); }
  }
  /* at.catches: where the two catches are, before that */
  class Case extends Rummage {
    constructor(at, rnd) { super(at, rnd); this.off = [0, 0]; this.lid = 0; this.near = 0; }
    grab(x, y, r = 4) { if (this.lid >= 1) return super.grab(x, y, r); this.p = [x, y]; const [ox, oy] = this.at.o; let b = 30 + r, w = -1; this.at.catches.forEach(([a, c], i) => { const d = hypot(x - ox - a, y - oy - c); if (d < b && !this.off[i]) { b = d; w = i; } }); if (w < 0) return null; this.off[w] = .001; this.say('catch'); this.noise(.16); return null; }
    step(dt) { this.off = this.off.map(o => o ? min(1, o + dt * 7) : 0); if (this.off[0] >= 1 && this.off[1] >= 1 && this.lid < 1) { if (!this.lid) this.say('lid'); this.lid = min(1, this.lid + dt / .55); } return super.step(dt); }
  }
  /* at.pockets: [[x, y]...]; at.what[i]: {n, s, want}. How far each has come out: 0..1 */
  class Pockets extends Hand {
    constructor(at, rnd) { super(at, rnd); this.out = [0, 0, 0]; this.gone = [0, 0, 0]; this.seen = [0, 0, 0]; }
    place(at) { this.at = at; this.held = null; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.got) return null; const [ox, oy] = this.at.o; let b = 1e9, w = -1; this.at.pockets.forEach(([a, c], i) => { const dx = abs(x - ox - a) - 34 - r, dy = abs(y - oy - c + this.out[i] * 30) - 30 - r; if (dx < 0 && dy < 0 && dx + dy < b) { b = dx + dy; w = i; } }); if (w < 0) return null; this.held = { i: w, y: y + this.out[w] * 62 }; this.say('in'); return this.held; }
    drag(x, y) { const h = this.held; if (h) { const was = this.out[h.i], o = this.out[h.i] = clamp((h.y - y) / 62); if (abs(o - (h.q || 0)) > .3) { h.q = o; this.say('cloth'); } if (o >= 1 && was < 1) { const w = this.at.what[h.i]; this.seen[h.i] = 1; if (w.want && !this.gone[h.i]) { this.gone[h.i] = 1; this.held = null; this.got = Object.assign({ i: h.i }, w); this.say('take', { k: w.want, t: this.got }); } else this.say('out', { s: w.s }); } } this.p = [x, y]; }
    step(dt) { for (let i = 0; i < 3; i++) if (!(this.held && this.held.i === i) && !(this.got && this.got.i === i)) this.out[i] = max(0, this.out[i] - dt * (this.seen[i] ? 1.1 : 3)); return super.step(dt); }
    get more() { return this.at.what.some((w, i) => w.want && !this.gone[i]); }
  }
  /* at: {c: the middle of the gap, k, want}. g: how far apart, 0..1 */
  class Gap extends Hand {
    constructor(at, rnd) { super(at, rnd); this.g = 0; this.keep = 0; this.gone = 0; }
    place(at) { this.at = at; this.held = null; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.got) return null; const [cx, cy] = this.at.c; if (this.g > .55 && this.at.want && !this.gone && abs(x - cx) < 30 + r && abs(y - cy) < 34 + r) { this.gone = 1; this.got = { want: this.at.want }; this.say('take', { k: this.at.want, t: this.got }); return null; } this.held = { x, g: this.g, q: x < cx ? -1 : 1 }; return this.held; }
    drag(x, y) { const h = this.held; if (h) { const g = clamp(h.g + abs(x - h.x) / 74 * (Math.sign(x - h.x) === h.q || h.g < .3 ? 1 : -1)); if (g > this.g + .02 && !(this.sp && this.t - this.sp < .5)) { this.sp = this.t; this.say('spring'); } this.g = g; this.keep = 1; if (g >= 1 && !this.seen) { this.seen = 1; this.say('open'); } } this.p = [x, y]; }
    step(dt) { if (!this.held && !this.got) { this.keep = max(0, this.keep - dt); if (!this.keep) this.g = max(0, this.g - dt * .3); } return super.step(dt); }
    get more() { return !!this.at.want && !this.gone; }
  }
  /* n sleeves, front to back. want: which one it is in, or -1 */
  class Rack extends Hand {
    constructor(at, rnd) { super(at, rnd); this.n = 9; this.i = 0; this.f = 0; this.want = at.want ? 4 + floor(this.rnd() * 4) : -1; this.gone = 0; }
    place(at) { this.at = at; this.held = null; }
    grab(x, y) { this.p = [x, y]; if (this.got) return null; this.held = { y, m: 0 }; return this.held; }
    drag(x, y) { const h = this.held; if (h) { while (y - h.y > 34) { h.y += 34; h.m = 1; this.flip(1); } while (y - h.y < -34) { h.y -= 34; h.m = 1; this.flip(-1); } } this.p = [x, y]; }
    flip(d) { const i = clamp(this.i + d, 0, this.n - 1); if (i !== this.i) { this.i = i; this.say('flip'); } }
    drop() { const h = this.held; this.held = null; if (h && !h.m) this.press(); }
    press() { if (this.got) return; if (this.i === this.want && !this.gone) { if (abs(this.f - this.i) > .4) return; this.gone = 1; this.got = { want: 'record' }; this.say('take', { k: 'record', t: this.got }); } else if (this.i === this.n - 1) { this.i = 0; this.say('flip'); } else this.flip(1); }
    step(dt) { this.f += clamp(this.i - this.f, -dt * 9, dt * 9); return super.step(dt); }
    get more() { return this.want >= 0 && !this.gone; }
  }
  /* at: {clip: [x, y], lie: [[x, y]...] where the loose ones are, good, k} */
  class Fuse extends Hand {
    constructor(at, rnd) { super(at, rnd); this.l = at.lie.map(([x, y], i) => ({ i, x, y, a: [.12, -.2, .06][i] })); this.in = -1; this.u = 0; this.tried = [0, 0, 0]; }
    place(at) { this.at = at; this.held = null; this.in = -1; this.l.forEach(f => { [f.x, f.y] = at.lie[f.i]; }); }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over || this.in >= 0) return null; const [ox, oy] = this.at.o; let b = 34 * max(.7, this.at.k) + r, w = null; for (const f of this.l) { const d = hypot((x - ox - f.x) * .8, y - oy - f.y); if (d < b) { b = d; w = f; } } if (!w) return null; this.held = w; this.off = [w.x - x, w.y - y]; w.a = 0; this.say('lift'); return w; }
    drag(x, y) { const h = this.held; if (h) { h.x = x + this.off[0]; h.y = y + this.off[1]; h.a += clamp((hypot(h.x - this.at.clip[0], h.y - this.at.clip[1]) < 70 ? PI / 2 : 0) - h.a, -.2, .2); } this.p = [x, y]; }
    drop() { const h = this.held; this.held = null; if (!h) return; if (hypot(h.x - this.at.clip[0], h.y - this.at.clip[1]) < 34 * max(.8, this.at.k)) { [h.x, h.y] = this.at.clip; h.a = PI / 2; this.in = h.i; this.u = 0; this.say('seat'); this.noise(.25); } else { [h.x, h.y] = this.at.lie[h.i]; h.a = [.12, -.2, .06][h.i]; this.say('put'); } }
    step(dt) { if (this.in >= 0 && !this.over) { const was = this.u; this.u += dt; if (this.in === this.at.good) { if (was < .35 && this.u >= .35) this.say('live'); if (this.u > 1.1) this.win(); } else { if (was < .35 && this.u >= .35) { this.say('dud'); this.tried[this.in] = 1; } if (this.u > .95) { const f = this.l[this.in]; [f.x, f.y] = this.at.lie[f.i]; f.a = .1; this.in = -1; this.say('put'); } } } return super.step(dt); }
  }
  /* at: {slot: [x, y] the open end of it, k: points to one of the picture's own, start: [x, y]}. The needle goes in from the left and has to be level with it */
  class Fit extends Hand {
    constructor(at, rnd) { super(at, rnd); this.pos = at.start.slice(); this.d = 0; }
    place(at) { this.at = at; this.held = null; this.pos = at.start.slice(); this.d = 0; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over || !this.at.have) return null; const [ox, oy] = this.at.o; if (hypot(x - ox - this.pos[0], y - oy - this.pos[1]) > 110 * this.at.k + r) return null; this.held = { x: ox + this.pos[0] - x, y: oy + this.pos[1] - y }; this.say('lift'); return this.held; }
    drag(x, y) { const h = this.held; if (h) { const [ox, oy] = this.at.o, [sx, sy] = this.at.slot, k = this.at.k; let X = x + h.x - ox, Y = y + h.y - oy; const lip = sx - 164 * k, deep = 76 * k; if (X > lip) { if (abs(Y - sy) < 9 * k + 3 && this.pos[0] <= lip + 2 || this.d > 0) { Y = sy; const q = clamp((X - lip) / deep); if (q > this.d + .3 && this.d < .9 && !(this.gr && this.t - this.gr < .2)) { this.gr = this.t; this.say('grate'); } this.d = q; X = lip + q * deep; if (q >= 1) { this.pos = [X, Y]; this.p = [x, y]; this.say('click'); return this.win(); } } else if (this.pos[0] <= lip + 2 && abs(Y - sy) < 74 * k) { X = lip; if (!(this.kn && this.t - this.kn < .4)) { this.kn = this.t; this.say('knock'); } } } else this.d = 0; this.pos = [X, Y]; } this.p = [x, y]; }
    drop() { this.held = null; }
  }
  /* at: {sill, lip, tap: [x, y], box: [x, y], x0, x1, have: whether you have matches}. strip: the side of the box, where they strike */
  class Light extends Hand {
    constructor(at, rnd) { super(at, rnd); this.gas = 0; this.m = null; this.rub = 0; this.lit = 0; this.used = 0; }
    place(at) { this.at = at; this.held = null; this.m = null; }
    get tip() { return this.m && [this.m.x, this.m.y]; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.lit) return null; const { tap, box, have } = this.at; if (hypot(x - tap[0], y - tap[1]) < 26 + r) { this.gas = this.gas ? 0 : 1; this.say(this.gas ? 'gas' : 'off'); return null; } if (have && !(this.m && this.m.b) && abs(x - box[0]) < 60 + r && abs(y - box[1]) < 38 + r) { this.m = { x, y, b: 0 }; this.held = {}; this.rub = 0; this.used++; this.say('match'); return this.held; } if (this.m) { this.held = {}; return this.held; } return null; }
    drag(x, y) { const m = this.m; if (this.held && m) { const d = hypot(x - m.x, y - m.y), [bx, by] = this.at.box, over = abs(x - bx) < 74 && abs(y - by - 14) < 34; m.x = x; m.y = y; this.v = (this.v || 0) * .6 + d; if (!m.b && !m.out) { this.rub = over ? this.rub + d : 0; if (over && this.t - (this.sc || 0) > .16 && d > 3) { this.sc = this.t; this.say('rub'); } if (this.rub > 64 && this.v > 5) { m.b = .001; this.say('strike'); this.noise(.1); } } else if (m.b && this.v > 170) { m.b = 0; m.out = 1; this.say('blown'); } } this.p = [x, y]; }
    drop() { if (this.held && this.m && !this.m.b) { this.m = null; } this.held = null; }
    step(dt) { const m = this.m; this.v = (this.v || 0) * Math.exp(-dt * 12); if (m && m.b) { m.b += dt; if (m.b > 11) { m.b = 0; m.out = 1; this.say('burnt'); } else if (!this.lit && m.y < this.at.lip + 8 && m.y > this.at.sill - 46) { if (this.gas) { this.lit = .001; this.fx = m.x; this.m = null; this.held = null; this.say('catch'); } else if (!this.told) { this.told = 1; this.say('nogas'); } } } if (m && m.out && !this.held) this.m = null; if (this.gas && !this.lit) { this.gs = (this.gs || 0) - dt; if (this.gs <= 0) { this.gs = .8; this.say('hiss'); this.noise(.05); } } if (this.lit && !this.over) { this.lit = min(1, this.lit + dt / 1.5); if (this.lit >= 1) this.win(); } return super.step(dt); }
  }
  /* at: {hot: [x, y], cold: [x, y], wet: whether the hot is on underneath}. a: how far round each one is, 0..1 */
  class Tap extends Hand {
    constructor(at, rnd, run) { super(at, rnd); this.a = [run ? 1 : 0, 0]; this.on = [run ? 1 : 0, 0]; this.dry = 0; }
    place(at) { this.at = at; this.held = null; }
    grab(x, y, r = 4) { this.p = [x, y]; let b = 34 + r, w = -1; [this.at.hot, this.at.cold].forEach(([a, c], i) => { const d = hypot(x - a, y - c); if (d < b) { b = d; w = i; } }); if (w < 0) return null; this.held = { i: w, to: this.on[w] ? -1 : 1, d: 0 }; this.say('hold'); return this.held; }
    drag(x, y) { const h = this.held; if (h) { const d = hypot(x - this.p[0], y - this.p[1]); this.a[h.i] = clamp(this.a[h.i] + h.to * d / 58); h.d += d; if (h.d > 16) { h.d = 0; this.say('turn'); } const o = this.a[h.i] > .5 ? 1 : 0; if (o !== this.on[h.i] && (this.a[h.i] <= 0 || this.a[h.i] >= 1)) { this.on[h.i] = o; this.held = null; if (!h.i && o && !this.at.wet) { this.dry = 1.6; this.say('dry'); this.noise(.3); } else this.say(o ? 'on' : 'shut', { i: h.i }); } } this.p = [x, y]; }
    drop() { const h = this.held; this.held = null; if (h) this.a[h.i] = this.on[h.i]; }
    step(dt) { if (this.dry > 0) { this.dry -= dt; if (this.dry <= 0) { this.dry = 0; this.on[0] = 0; this.a[0] = 0; } } return super.step(dt); }
  }
  /* at: {c: [x, y], len}. It gives a little more each time it is pushed the other way, and then all at once */
  class Valve extends Hand {
    constructor(at, rnd) { super(at, rnd); this.a = 0; this.lim = .1; this.side = 0; this.free = 0; this.n = 0; }
    place(at) { this.at = at; this.held = null; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over) return null; const [cx, cy] = this.at.c, d = hypot(x - cx, y - cy); if (d > this.at.len + 26 + r) return null; this.held = { y }; this.a0 = this.a; return this.held; }
    /* up and down. The far end of it follows the finger */
    drag(x, y) { const h = this.held; if (h && !this.over) { const to = this.a0 + (y - h.y) / this.at.len; if (this.free) { this.a = clamp(max(this.a, to), 0, PI / 2); if (this.a > 1.25) { this.a = PI / 2; this.say('open'); this.noise(.35); this.win(); } } else { this.a = clamp(to, -this.lim, this.lim); const s = to > this.lim + .04 ? 1 : to < -this.lim - .04 ? -1 : 0; if (s && s !== this.side) { this.side = s; this.n++; this.lim += .055 + .02 * this.rnd(); this.say('give', { n: this.n }); this.noise(.1); if (this.n >= 7) { this.free = 1; this.say('free'); } } } } this.p = [x, y]; }
  }
  /* under something: the pipes, and what is kept there. at.valve: whether this is the pipe that is shut */
  class Under extends Hand {
    constructor(at, rnd) { super(at, rnd); this.r = new Rummage(at, rnd); this.v = new Valve(at, rnd); if (!at.valve) { this.v.a = PI / 2; this.v.over = 'done'; } }
    place(at) { this.at = at; this.held = null; this.r.place(at); this.v.place(at); }
    grab(x, y, r = 4) { const t = this.r.under(x, y, 0), near = hypot(x - this.at.c[0], y - this.at.c[1]) < this.at.len + 10; this.on = !near || t && !t.want ? this.r : this.v; this.held = this.on.grab(x, y, r) || this.on.held; if (!this.held && !this.r.got) { this.on = this.on === this.r ? this.v : this.r; this.held = this.on.grab(x, y, r) || this.on.held; } return this.held; }
    drag(x, y) { if (this.on) this.on.drag(x, y); this.held = this.on && this.on.held; } drop() { if (this.on) this.on.drop(); this.held = null; }
    step(dt) { const e = this.r.step(dt).concat(this.v.step(dt)); if (this.at.valve && this.v.over && !this.over) { this.over = 'done'; this.held = null; } return e; }
    get got() { return this.r.got; } set got(v) { this.r.got = v; } get more() { return this.r.more; }
  }
  /* at: {strips: [[x0, y0, x1, y1]...], w: how wide the tape is}. p: how much of each is off */
  class Peel extends Hand {
    constructor(at, rnd) { super(at, rnd); this.p_ = at.strips.map(() => 0); this.off = at.strips.map(() => 0); }
    place(at) { this.at = at; this.held = null; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over) return null; let b = 30 + r, w = -1; this.at.strips.forEach(([a, c, e, f], i) => { if (this.off[i]) return; const q = this.p_[i], d = hypot(x - lerp(a, e, q), y - lerp(c, f, q)); if (d < b) { b = d; w = i; } }); if (w < 0) return null; this.held = { i: w, to: this.p_[w] }; this.say('pick'); return this.held; }
    drag(x, y) { const h = this.held; if (h) { const [a, c, e, f] = this.at.strips[h.i], L = hypot(e - a, f - c); h.to = clamp(((x - a) * (e - a) + (y - c) * (f - c)) / (L * L) * 1.03, this.p_[h.i], 1); } this.p = [x, y]; }
    step(dt) { const h = this.held; this.v = 0; if (h) { const L = this.at.strips[h.i], len = hypot(L[2] - L[0], L[3] - L[1]), v = min((h.to - this.p_[h.i]) * 9, 520 / len); this.v = v * len; if (this.v > 6) { this.p_[h.i] = min(1, this.p_[h.i] + v * dt); this.s = (this.s || 0) - dt; if (this.s <= 0) { const q = this.v > 210; this.s = q ? .24 : .3; this.say(q ? 'rip' : 'peel', { v: this.v }); if (q) this.noise(.2); } } if (this.p_[h.i] >= .97) { this.p_[h.i] = 1; this.off[h.i] = .001; this.held = null; this.say('off'); } } this.off = this.off.map(o => o ? min(1, o + dt * 1.6) : 0); if (!this.over && this.off.every(o => o >= 1)) this.win(); return super.step(dt); }
  }
  /* at: {screws: [[x, y]...] on the screen, or null for one that is out of sight, have}. u: how far out each is, 0..1. Anti-clockwise */
  const TURN = 2 * PI * 1.6;
  class Screws extends Hand {
    constructor(at, rnd) { super(at, rnd); this.u = [0, 0, 0, 0]; this.off = [0, 0, 0, 0]; this.a = [.4, 1.9, 1.1, 2.6]; this.sel = 0; }
    place(at) { this.at = at; this.held = null; }
    grab(x, y, r = 4) { this.p = [x, y]; if (this.over || !this.at.have) return null; if (this.held) return this.held; let b = 40 + r, w = -1; this.at.screws.forEach((s, i) => { if (!s || this.u[i] >= 1) return; const d = hypot(x - s[0], y - s[1]); if (d < b) { b = d; w = i; } }); if (w < 0) return null; this.sel = w; this.held = { i: w, q: 0 }; this.g = null; this.say('set'); return this.held; }
    twist(d) { const h = this.held; if (!h) return; const i = h.i; this.u[i] = clamp(this.u[i] + d / TURN); this.a[i] -= d; h.q += abs(d); if (h.q > .8) { h.q = 0; this.say('turn', { k: d > 0 ? 1 : 0 }); } if (this.u[i] >= 1) { this.held = null; this.off[i] = .001; this.say('out'); this.noise(.08); } }
    /* round it. Too close to the middle to tell which way is no use */
    drag(x, y) { const h = this.held; if (h) { const [cx, cy] = this.at.screws[h.i] || [0, 0]; if (hypot(x - cx, y - cy) > 9) { const a = atan2(-(y - cy), x - cx); if (this.g !== null) { let d = a - this.g; d -= 2 * PI * round(d / (2 * PI)); if (abs(d) < 1.6) this.twist(d); } this.g = a; } } this.p = [x, y]; }
    step(dt) { this.off = this.off.map(o => o ? min(1, o + dt * 2.2) : 0); if (!this.over && this.off.every(o => o >= 1)) this.win(); return super.step(dt); }
  }
  Object.assign(G, { Finds, Rummage, Case, Pockets, Gap, Rack, Fuse, Fit, Light, Tap, Valve, Under, Peel, Screws, FCAM: CAMS, FPUT: PUT, spot3 }); if (typeof module !== 'undefined') module.exports = Object.assign({ CAMS, PUT }, G);
})(typeof globalThis !== 'undefined' ? globalThis : this);
