/* HOME BY TEN :: hunt.js : the two of them. No drawing in here.
   What is left of her walks up and down the hallway. She hears you if you run, and sees you if you stand about where light comes out of a door. In the dark, if you don't run, she goes past.
   Her body gets up when two of the four are done with. It comes to wherever you are, slowly. In a room you have until it has listened at the door; then you are somewhere it can't see you, and not the same place as last time, or it has you */
(function (root) {
  const G = root.HBT = root.HBT || {}, { abs, min, max, sign } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, NEAR = .9, FAR = 8.9;
  class Hunt {
    constructor(rnd = Math.random) { this.rnd = rnd; this.sp = { z: 7.6, x: .1, dir: 1, wait: 0, a: 0, come: false, cool: 0 }; this.body = { on: false, z: 8.8, x: 0, step: 0, w: 0 }; this.where = 'hall'; this.st = 'walk'; this.t = 0; this.hidden = null; this.last = null; this.grace = 1; this.b = 0; this.ev = []; }
    say(type, o) { this.ev.push(Object.assign({ type }, o)); }
    /* you have gone through a door. doorZ: how far down the hallway it is */
    enter(where, doorZ = 0) { this.where = where; this.hidden = null; this.grace = 1.4; this.b = 0; this.t = 0; this.sp.a *= .4; this.sp.come = false; if (where === 'hall') { this.st = 'walk'; return; } this.doorZ = doorZ; this.wait = this.body.on && abs(this.body.z - doorZ) < 1.8 ? 3.5 : 9; this.st = 'seek'; }
    hide(id) { this.hidden = id; } unhide() { const h = this.hidden; this.hidden = null; if (h && this.st === 'search') this.say('grab'); }
    /* she has been put down, or has only just got up */
    fell() { this.body.on = false; this.b = 0; this.t = 0; if (this.where !== 'hall') { this.st = 'seek'; this.wait = 9; } }
    /* me: {x, z, yaw, run, lit}, P: state.pursuit */
    step(dt, me, P) { this.t += dt; this.grace = max(0, this.grace - dt); if (P.spirit && this.where === 'hall') this.spirit(dt, me); if (P.body) this.dead(dt, me, P); else this.body.on = false; const e = this.ev; this.ev = []; return e; }
    spirit(dt, me) {
      const s = this.sp, dz = me.z - s.z, d = Math.hypot(dz, me.x - s.x); s.cool = max(0, s.cool - dt); if (s.come) { s.z += sign(dz) * min(abs(dz), 3.1 * dt); s.x += (me.x - s.x) * min(1, 4 * dt); s.dir = sign(dz) || 1; if (abs(me.z - s.z) < .5) { s.come = false; s.a = 0; s.cool = 6; this.say('touch'); } return; }
      if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) s.dir = -s.dir; } else if (s.a < .62) { s.z += s.dir * .5 * dt; if (s.z > FAR || s.z < NEAR) { s.z = clamp(s.z, NEAR, FAR); s.wait = 1.5 + 1.5 * this.rnd(); } } else s.dir = sign(dz) || 1;
      if (s.cool || this.grace) return; const front = sign(dz) === s.dir, was = s.a; let v = -.34; if (me.run) v = max(v, d < 5.5 ? .85 : .4); if (me.lit && front && d < 6) v = max(v, .5); else if (me.lit) v = max(v, .24); /* near you, in the dark, she only looks */ if (v < 0 && front && d < 1.7) v = s.a < .5 ? .3 : 0; s.a = clamp(s.a + v * dt, 0, 1); for (const [k, n] of [[.3, 'hear'], [.65, 'stare']]) if (was < k && s.a >= k) this.say(n, { d }); if (s.a >= 1) { s.come = true; this.say('come'); }
    }
    dead(dt, me, P) {
      const b = this.body; if (P.downFor > 0) { P.downFor = max(0, P.downFor - dt); b.on = false; this.b = 0; if (!P.downFor) { const z = this.where === 'hall' ? me.z : this.doorZ; b.on = true; b.z = z < 4.8 ? 8.8 : .8; b.x = 0; b.w = 0; this.t = 0; if (this.where !== 'hall') this.st = 'seek'; this.say('up'); } return; }
      b.on = true; const walk = (to, v) => { const d = to - b.z, m = min(abs(d), v * dt); b.z += sign(d) * m; b.w += m; const p = b.w / .42 | 0; if (p !== b.step && m) { b.step = p; this.say('drag', { d: abs((this.where === 'hall' ? me.z : this.doorZ) - b.z) }); } return abs(to - b.z); }, v = .55 + .03 * min(4, P.knocked || 0);
      if (this.where === 'hall') { b.x += clamp(me.x * .6 - b.x, -v * dt, v * dt); if (walk(me.z, v) < .85 && !this.grace) this.say('grab'); return; }
      if (this.st === 'seek') { const d = walk(this.doorZ, v); this.b = .3 * clamp(1 - d / 3.5, 0, 1); if (d < .05) { this.st = 'listen'; this.t = 0; } }
      else if (this.st === 'listen') { this.b = .3 + .25 * min(1, this.t / this.wait); if (this.t > this.wait) { this.st = 'door'; this.t = 0; this.say('atdoor'); } }
      else if (this.st === 'door') { this.b = .55 + .45 * min(1, this.t / 5); if (this.t > 5) { this.t = 0; if (this.hidden) { this.st = 'search'; this.b = 1; this.say('in'); } else this.say('grab'); } }
      else if (this.st === 'search') { this.b = 1; if (this.hidden === this.last && this.t > 2.4) { this.last = null; this.say('found'); this.t = -9; } else if (this.t > 6) { this.last = this.hidden; this.st = 'away'; this.t = 0; this.say('leave'); } }
      else if (this.st === 'away') { this.b = max(0, 1 - this.t / 2) * .5; const far = this.doorZ < 4.8 ? 8.8 : .8; if (walk(far, v) < .1 && this.t > 16) { this.st = 'seek'; this.wait = 7; } }
    }
    get close() { return this.st === 'listen' || this.st === 'door' || this.st === 'search'; }
  }
  G.Hunt = Hunt; if (typeof module !== 'undefined') module.exports = Hunt;
})(typeof globalThis !== 'undefined' ? globalThis : this);
