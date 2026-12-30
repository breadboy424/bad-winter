/* HOME BY TEN :: hunt.js : the two of them. No drawing in here.
   What is left of her walks up and down the hallway. She hears you if you run, and sees you if you stand about where light comes out of a door. In the dark, if you don't run, she goes past.
   A noise brings her to where it was made. She listens at that door. Keep quiet and she goes away again; make another and she comes in, and you had better be somewhere she can't see you.
   Her body gets up when two of the four are done with. It walks the hallway slowly, comes after you if you are near, goes to any noise, and sooner or later comes to whichever room you have been in too long. In a room you have until it has listened at the door; then you are somewhere it can't see you, and not the same place as last time, or it has you.
   So something left running at the other end of the flat is a way of being rid of them both */
(function (root) {
  const G = root.HBT = root.HBT || {}, { abs, min, max, sign } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, NEAR = .9, FAR = 8.9;
  class Hunt {
    constructor(rnd = Math.random) { this.rnd = rnd; this.sp = { z: 7.6, x: .1, dir: 1, wait: 0, a: 0, come: false, cool: 0, st: 'walk', t: 0, ear: 0, to: null, deaf: 0 }; this.body = { on: false, z: 8.8, x: 0, step: 0, w: 0, dir: -1, wait: 0, to: null, inside: 0, deaf: 0 }; this.where = 'hall'; this.st = 'walk'; this.t = 0; this.hidden = null; this.last = null; this.grace = 1; this.b = 0; this.ev = []; this.lit = null; this.stay = 0; this.loud = null; }
    say(type, o) { this.ev.push(Object.assign({ type }, o)); }
    /* you have gone through a door. doorZ: how far down the hallway it is */
    enter(where, doorZ = 0) {
      const b = this.body, from = this.where; this.where = where; this.hidden = null; this.grace = 1.4; this.b = 0; this.t = 0; this.sp.a *= .4; this.sp.come = false; if (this.sp.st === 'in') { this.sp.st = 'walk'; this.sp.cool = 3; } if (where === 'hall') { this.st = 'walk'; this.grace = from === 'hall' ? 1.4 : 2; return; }
      this.doorZ = doorZ; /* it saw you go in, if it was near */ const d = abs(b.z - doorZ); if (b.on && d < 3) { this.st = 'seek'; this.wait = d < 1.8 ? 3.5 : 7; } else { this.st = 'roam'; this.stay = 26 + 14 * this.rnd(); }
    }
    hide(id) { this.hidden = id; } unhide() { const h = this.hidden; this.hidden = null; if (h && (this.st === 'search' || this.sp.st === 'in' && this.sp.t > 1.6)) this.say(this.st === 'search' ? 'grab' : 'touch'); }
    /* she has been put down, or has only just got up */
    fell() { this.body.on = false; this.b = 0; this.t = 0; this.body.to = null; if (this.where !== 'hall') { this.st = 'roam'; this.stay = 30; } }
    /* something was heard. k: 0..1, how loud. z: where, if it wasn't you. Quiet things add up, slowly */
    noise(k, z) {
      const s = this.sp, b = this.body, at = z === undefined ? this.where === 'hall' ? this.me || 1 : this.doorZ : z, mine = z === undefined || this.where !== 'hall' && abs(z - this.doorZ) < .1; if (mine && this.where === 'hall') s.a = clamp(s.a + k * .5 * clamp(1.6 - abs(s.z - at) / 4, .2, 1), 0, .9);
      if (!s.deaf || mine && this.where !== 'hall' && s.st !== 'walk') { s.ear += k * (abs(s.z - at) < 1 ? 1.5 : 1); if (s.st === 'walk' && s.ear > .2 && !s.come) { s.st = 'go'; s.to = at; s.ear = 0; s.mine = mine; } else if (s.st === 'go') { s.to = at; s.mine = mine; } }
      if (b.on && !b.deaf && k >= .1) { if (mine && this.where !== 'hall') { if (this.st === 'roam' || this.st === 'away' && this.t > 5) { this.st = 'seek'; this.wait = 5; this.t = 0; } else if (this.st === 'listen') this.wait = min(this.wait, this.t + 1.2); } else if (!b.inside) { b.to = at; b.far = !mine; } }
    }
    /* me: {x, z, yaw, run, lit}, P: state.pursuit */
    step(dt, me, P) { this.t += dt; this.me = me.z; this.grace = max(0, this.grace - dt); if (P.spirit) this.spirit(dt, me, P); if (P.body) this.dead(dt, me, P); else { this.body.on = false; this.b = max(0, this.b - dt); } /* the one of them that isn't flesh, at the door or in it */ if (this.where !== 'hall') this.b = max(this.b, this.sp.st === 'in' ? .5 + .5 * min(1, this.sp.t / 4.4) : this.near * .28); /* something left running */ if (this.run) { this.drip = (this.drip || 0) - dt; if (this.drip <= 0) { this.drip = 2.2; this.noise(.16, this.run); } } const e = this.ev; this.ev = []; if (this.tell) for (const v of e) this.tell(v); return e; }
    /* how near she is to the door of the room you are in: 0..1 */
    get near() { return this.where === 'hall' ? 0 : clamp(1.3 - abs(this.sp.z - this.doorZ) / 1.3, 0, 1); }
    spirit(dt, me, P) {
      const s = this.sp, hall = this.where === 'hall', dz = me.z - s.z, d = Math.hypot(dz, me.x - s.x); s.cool = max(0, s.cool - dt); s.deaf = max(0, s.deaf - dt); s.ear = max(0, s.ear - dt * .035); s.t += dt; if (!s.come) s.x -= s.x * min(1, dt);
      if (s.come) { s.z += sign(dz) * min(abs(dz), 3.1 * dt); s.x += (me.x - s.x) * min(1, 4 * dt); s.dir = sign(dz) || 1; if (abs(me.z - s.z) < .5) { s.come = false; s.a = 0; /* she has had what she wanted for a while */ s.cool = 25; this.say('touch'); } return; }
      if (s.st === 'go') { const q = s.to - s.z; s.dir = sign(q) || s.dir; if (!(hall && s.a > .62)) s.z += sign(q) * min(abs(q), 1.05 * dt); if (abs(q) < .06) { s.st = 'listen'; s.t = 0; s.ear = 0; if (!hall && abs(s.z - this.doorZ) < .3) this.say('outside'); } }
      else if (s.st === 'listen') { s.dir = s.to < 4.8 ? 1 : -1; if (!hall && s.mine && abs(s.z - this.doorZ) < .3 && s.ear > .12 && s.t > 1.5 && !P.body) { s.st = 'in'; s.t = 0; this.say('comesin'); } else if (s.t > (s.mine ? 6.5 : 9)) { s.st = 'walk'; s.deaf = s.mine ? 5 : 16; s.ear = 0; } }
      else if (s.st === 'in') { if (hall) { s.st = 'walk'; return; } if (this.hidden ? s.t > 6.5 : s.t > 4.6) { s.st = 'walk'; s.ear = 0; s.t = 0; s.cool = 5; if (this.hidden) { s.deaf = 14; s.dir = this.doorZ < 4.8 ? 1 : -1; this.say('goes'); } else this.say('touch'); } return; }
      else if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) s.dir = -s.dir; } else if (s.a < .62 || !hall) { s.z += s.dir * .5 * dt; if (s.z > FAR || s.z < NEAR) { s.z = clamp(s.z, NEAR, FAR); s.wait = 1.5 + 1.5 * this.rnd(); } } else s.dir = sign(dz) || 1;
      if (!hall) { s.a = max(0, s.a - .3 * dt); return; }
      if (s.cool || this.grace) return; /* she walks down the middle. Stand in her way and she has you, whichever way she was looking. Flat against either wall, in the dark, she goes past */ if (d < .25) { s.come = true; s.st = 'walk'; return this.say('come'); } const lit = me.lit || this.lit && this.lit(me.z), front = sign(dz) === s.dir, was = s.a; let v = -.34; if (me.run) v = max(v, d < 5.5 ? 1.8 : .4); if (lit && front && d < 6) v = max(v, .5); else if (lit) v = max(v, .24); /* near you, in the dark, she only looks */ if (v < 0 && front && d < 1.7) v = s.a < .5 ? .3 : 0; s.a = clamp(s.a + v * dt, 0, 1); for (const [k, n] of [[.3, 'hear'], [.65, 'stare']]) if (was < k && s.a >= k) this.say(n, { d }); if (s.a >= 1) { s.come = true; s.st = 'walk'; this.say('come'); }
    }
    dead(dt, me, P) {
      const b = this.body, hall = this.where === 'hall'; b.deaf = max(0, b.deaf - dt); if (P.downFor > 0) { /* fourteen of these is as long as she needs. They go slowly */ P.downFor = max(0, P.downFor - dt * .2); b.on = false; if (!P.downFor) { const z = hall ? me.z : this.doorZ; b.on = true; b.z = z < 4.8 ? 8.8 : .8; b.x = 0; b.w = 0; b.dir = z < 4.8 ? -1 : 1; b.to = null; b.inside = 0; this.t = 0; if (!hall) { this.st = 'roam'; this.stay = 22; } this.say('up'); } return; }
      b.on = !b.inside; b.go = false; const walk = (to, v) => { const d = to - b.z, m = min(abs(d), v * dt); b.z += sign(d) * m; b.go = m > 1e-4; b.dir = sign(d) || b.dir; b.w += m; const p = b.w / .42 | 0; if (p !== b.step && m) { b.step = p; this.say('drag', { d: abs((hall ? me.z : this.doorZ) - b.z) }); } return abs(to - b.z); }, v = .55 + .03 * min(4, P.knocked || 0);
      /* gone in somewhere after a noise. It is in there a while */
      if (b.inside > 0) { b.inside -= dt; if (b.inside <= 0) { b.inside = 0; b.on = true; b.to = null; b.deaf = 12; if (!hall && abs(b.z - this.doorZ) < .1) { this.st = 'seek'; this.wait = 4; } } else return; }
      /* up and down, or to whatever it heard */
      const about = () => { b.x += clamp(-b.x, -.2 * dt, .2 * dt); if (b.to !== null) { if (walk(b.to, v * 1.15) < .05) { if (b.far && !(!hall && abs(b.to - this.doorZ) < .1)) { b.inside = 11; b.on = false; this.say('elsewhere', { z: b.z }); } b.to = null; b.wait = 2; } return; } if (b.wait > 0) { b.wait -= dt; return; } const end = b.dir > 0 ? 8.8 : .8; if (walk(end, v * .8) < .05) { b.dir = -b.dir; b.wait = 2 + 2 * this.rnd(); } };
      if (hall) { const d = abs(me.z - b.z); if (d < 3.4 && !(b.to !== null && b.far && d > 1.5) || me.run) { b.x += clamp(me.x * .6 - b.x, -v * dt, v * dt); b.to = null; walk(me.z, me.run ? v * 1.6 : v); } else about(); if (abs(me.z - b.z) < .85 && !this.grace) this.say('grab'); this.b = 0; return; }
      if (this.st === 'roam') { this.stay -= dt; this.b = max(0, this.b - dt); about(); if (this.stay <= 0) { this.st = 'seek'; this.wait = 7; } }
      else if (this.st === 'seek') { const d = walk(this.doorZ, v); this.b = .3 * clamp(1 - d / 3.5, 0, 1); if (d < .05) { this.st = 'listen'; this.t = 0; } }
      else if (this.st === 'listen') { this.b = .3 + .25 * min(1, this.t / this.wait); if (this.t > this.wait) { this.st = 'door'; this.t = 0; this.say('atdoor'); } }
      else if (this.st === 'door') { this.b = .55 + .45 * min(1, this.t / 5); if (this.t > 5) { this.t = 0; if (this.hidden) { this.st = 'search'; this.b = 1; this.say('in'); } else this.say('grab'); } }
      else if (this.st === 'search') { this.b = 1; if (this.hidden === this.last && this.t > 2.4 && this.t < 3.4) { this.last = null; this.say('found'); this.t = -9; } else if (this.t > 6) { this.last = this.hidden; this.st = 'away'; this.t = 0; this.say('leave'); } }
      else if (this.st === 'away') { this.b = max(0, 1 - this.t / 2) * .5; const far = this.doorZ < 4.8 ? 8.8 : .8; if (walk(far, v) < .1 || this.t > 14) { this.st = 'roam'; this.stay = 24 + 12 * this.rnd(); b.dir = -sign(far - 4.8) || 1; } }
    }
    get close() { return this.st === 'listen' || this.st === 'door' || this.st === 'search' || this.where !== 'hall' && (this.sp.st === 'listen' && abs(this.sp.z - this.doorZ) < .3 || this.sp.st === 'in'); }
  }
  G.Hunt = Hunt; if (typeof module !== 'undefined') module.exports = Hunt;
})(typeof globalThis !== 'undefined' ? globalThis : this);
