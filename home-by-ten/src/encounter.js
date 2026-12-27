/* HOME BY TEN :: encounter.js : her hands on you, and getting them off. Nothing here draws or makes a sound: step() says what happened and the engine does the rest.
   Three things you can do. BRACE, held: less of what lands gets through, and it tires you. COUNTER, on the moment: breaks whatever she is doing and staggers her. DISENGAGE: costs a lot, and gets you out of reach long enough to breathe.
   What she does:  lunge   comes in; the opening is the last instant before it lands
                   hold    gets hold of you and keeps hold; the opening is when she looks away
                   feint   starts to come in and doesn't. Swinging at it costs you
   stagger builds until it is over; stamina running out is the other way it is over */
(function (root) {
  const G = root.HBT = root.HBT || {}, MOVE = { lunge: { wind: [1.15, 1.6], win: .4, hurt: 24, braced: 7, gain: 17 }, hold: { wind: [.8, 1.1], win: .52, hurt: 14, braced: 7, gain: 20, drain: 9, keep: 3 }, feint: { wind: [.8, 1.2], win: 0, hurt: 0, braced: 0, gain: 0 } }, COST = { lunge: 20, hold: 28, feint: 20, rest: 15 }, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  class Encounter {
    /* act 3: pinned, she starts whole and is worn down. act 4: she is already stage 3 and doesn't change. seen: the other one has you in sight, so you start with less */
    constructor(o = {}) { this.act = o.act === 4 ? 4 : 3; this.rnd = o.rnd || Math.random; this.stamina = o.seen ? 78 : 100; this.stagger = 0; this.stage = this.act === 4 ? 3 : 0; this.phase = 'rest'; this.t = 0; this.for = 1.6; this.move = null; this.lock = 0; this.brace = false; this.tele = 0; this.open = false; this.over = null; this.last = []; this.time = 0; this.counted = 0; this.ev = []; }
    say(type, more) { this.ev.push(Object.assign({ type }, more)); }
    to(phase, sec) { this.phase = phase; this.t = 0; this.for = sec; this.open = false; if (phase !== 'wind' && phase !== 'hold') this.tele = 0; }
    get pace() { return (this.act === 4 ? .84 : 1) * (1 - .07 * Math.min(2, this.stage)); }
    pick() { const r = this.rnd(), n = this.last; let m = r < .52 ? 'lunge' : r < .82 ? 'hold' : 'feint'; if (!n.length) m = 'lunge'; else if (n.length === 1) m = 'hold'; else if (m === 'feint' && (n.length < 3 || n[n.length - 1] === 'feint')) m = 'lunge'; if (n.length > 1 && n[n.length - 1] === m && n[n.length - 2] === m) m = m === 'lunge' ? 'hold' : 'lunge'; this.last = n.concat(m).slice(-6); return m; }
    lose(v) { this.stamina = clamp(this.stamina - v, 0, 100); if (this.stamina <= 0 && !this.over) { this.over = 'lost'; this.to('over', 9); this.say('lost'); } }
    /* her share of it. What she looks like changes at thirty-four and sixty-seven, once each, and never back */
    hurt(v) { this.stagger = clamp(this.stagger + v, 0, 100); if (this.act === 3) { const s = this.stagger >= 67 ? 2 : this.stagger >= 34 ? 1 : 0; if (s > this.stage) { this.stage = s; this.say('stage', { stage: s }); } } if (this.stagger >= 100) { this.over = 'won'; this.to('over', 9); this.say('won'); } }
    counter() {
      if (this.over) return; if (this.lock > 0) return; const M = MOVE[this.move];
      if (this.open) { this.counted++; this.say('counter', { move: this.move }); this.stamina = clamp(this.stamina + 6, 0, 100); const g = M.gain; this.to('recoil', 1.15); this.hurt(g); return; }
      if (this.phase === 'recoil' || this.phase === 'apart') return; this.lock = .5; this.say('miss'); this.lose(this.phase === 'rest' ? 4 : 8);
    }
    disengage() {
      if (this.over || this.phase === 'recoil' || this.phase === 'apart') return; const c = COST[this.phase === 'rest' ? 'rest' : this.move]; if (this.stamina <= c) { this.say('tired'); return; }
      this.lose(c); this.say('apart'); this.to('apart', 2.1);
    }
    step(dt, held) {
      dt = Math.min(dt, .1); this.ev = this.ev.splice(0); if (this.over) { this.t += dt; return this.flush(); } this.time += dt; this.t += dt; this.lock = Math.max(0, this.lock - dt); this.brace = !!held && this.lock <= 0 && this.phase !== 'recoil'; const b = this.brace, M = MOVE[this.move];
      if (b) this.lose(3.2 * dt); else if (this.phase === 'rest') this.stamina = clamp(this.stamina + 4 * dt, 0, 100); else if (this.phase === 'apart') this.stamina = clamp(this.stamina + 5 * dt, 0, 100); if (this.over) return this.flush();
      if (this.phase === 'rest' || this.phase === 'recoil' || this.phase === 'apart') { if (this.t >= this.for) { if (this.phase !== 'rest') { this.to('rest', (.5 + .7 * this.rnd()) * this.pace); this.move = null; } else { this.move = this.pick(); const w = MOVE[this.move].wind; this.to('wind', (w[0] + (w[1] - w[0]) * this.rnd()) * this.pace); this.say('wind', { move: this.move }); } } }
      else if (this.phase === 'wind') {
        const top = this.move === 'feint' ? .62 : 1; this.tele = Math.min(top, this.t / this.for); if (this.move === 'lunge' && !this.open && this.t >= this.for - M.win * (.7 + .3 * this.pace)) { this.open = true; this.say('window'); }
        if (this.t >= this.for) { if (this.move === 'lunge') { this.say('hit', { braced: b }); this.to('after', .7); this.lose(b ? M.braced : M.hurt * (this.act === 4 ? 1.15 : 1)); } else if (this.move === 'hold') { this.say('grab', { braced: b }); this.to('hold', M.keep); this.at = .75 + 1.1 * this.rnd(); this.tele = 0; } else { this.say('feint'); this.to('after', .5); } }
      } else if (this.phase === 'hold') {
        this.lose(M.drain * (b ? .45 : 1) * dt); if (this.over) return this.flush(); const w = M.win * (.75 + .25 * this.pace), open = this.t >= this.at && this.t < this.at + w; this.tele = Math.min(1, this.t / this.at); if (this.t > this.at + w) this.tele = Math.max(0, 1 - (this.t - this.at - w) * 3); if (open && !this.open) this.say('window'); this.open = open;
        if (this.t >= this.for) { this.say('hit', { braced: b, held: true }); this.to('after', .8); this.lose(b ? M.braced : M.hurt); }
      } else if (this.phase === 'after' && this.t >= this.for) { this.to('rest', (.6 + .6 * this.rnd()) * this.pace); this.move = null; }
      return this.flush();
    }
    flush() { const e = this.ev; this.ev = []; return e; }
    /* which picture of her */
    get pose() { return this.phase === 'wind' ? this.move === 'feint' && this.t > this.for * .7 ? 'away' : this.open ? 'lunge' : 'wind' : this.phase === 'hold' ? this.open ? 'away' : 'lunge' : this.phase === 'recoil' || this.over === 'won' ? 'recoil' : this.phase === 'after' ? this.move === 'feint' ? 'away' : 'lunge' : this.phase === 'apart' ? 'away' : this.over === 'lost' ? 'lunge' : 'idle'; }
  }
  G.Encounter = Encounter; Encounter.MOVE = MOVE; Encounter.COST = COST; if (typeof module !== 'undefined') module.exports = Encounter;
})(typeof globalThis !== 'undefined' ? globalThis : this);
