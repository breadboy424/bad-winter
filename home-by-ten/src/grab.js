/* HOME BY TEN :: grab.js : the end of act II. The front door is open an inch. Her hand comes past your shoulder and pushes it shut, you turn round, and she is right there.
   G.grab(X).open({ tick }, done). Nine seconds, and nothing in it to do */
(function (root) {
  const G = root.HBT, A = G.audio, { min, max, sin, PI, floor, round } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t);
  const T = { hand: 1.5, flat: 1.86, push: 2.25, shut: 2.6, turn: 3.45, face: 3.93, still: 4.02, black: 8.4, end: 9.0 };
  G.grab = X => {
    const Hn = G.HANDS(X), { org, vign, all, kick } = Hn; let E = null; const view = () => X.tall ? 'tall' : 'wide', at = () => X.tall ? org(360, 640, 320) : org(640, 400, 196);
    /* the picture dragged out sideways: each row held for n dots at a time, no two rows from the same place */
    const smear = n => { const { buf, W, H } = X; if (n < 2) return; const row = new Uint8Array(W); for (let y = 0; y < H; y++) { const o = y * W, p = (Math.imul(y >> 1, 7919) >>> 3) % n; row.set(buf.subarray(o, o + W)); for (let x = 0; x < W; x++) buf[o + x] = row[max(0, x - (x + p) % n)]; } };
    const once = (k, f) => { if (!E.did[k]) { E.did[k] = 1; f(); } };
    const scene = { cursor: 'none',
      tick(dt) { const e = E; if (!e) return; dt = min(dt, .1); const t = e.t += dt; if (e.opts.tick) e.opts.tick(dt); if (E !== e) return; Hn.shake(dt);
        if (t > T.hand - .1) once('air', () => A.play('cloth', { gain: .5, pan: .5 })); if (t > T.flat - .03) once('flat', () => { A.play('palm'); kick(3, .25); }); if (t > T.push) once('push', () => A.play('door', { gain: .35 })); if (t > T.shut) once('shut', () => { A.play('slam', { gain: .8 }); A.play('latch', { gain: .8 }); kick(5, .3); });
        if (t > T.turn) once('dead', () => { A.dead(0, .5); A.bed(0, .02); A.sub(1.1, .05); }); if (t > T.still) once('say', () => X.say('She is right behind you.')); if (t > T.black) once('out', () => { A.dead(0, 1.2); A.sub(0, .02); }); if (t > T.end) { E = null; A.bed(1, 1.5); return e.cb(); } X.changed(); },
      draw() { const e = E; X.buf.fill(0); if (!e || e.t > T.black) return; const t = e.t, v = view(), [ox, oy] = at(), [sx, sy] = Hn.shake(), x = ox + sx, y = oy + sy;
        if (t < T.turn) { X.pic('front_' + v, x, y); /* the light in the gap goes, as the gap does */ const u = 1 - clamp((t - T.push) / (T.shut - T.push)); if (u > 0) { const p = G.pic('front_' + v + '_ajar'), s = G.pic('front_' + v), { buf, W, H } = X; if (p) for (let j = max(0, -y); j < min(p.h, H - y); j++) for (let i = max(0, -x); i < min(p.w, W - x); i++) { const c = p.d[j * p.w + i]; if (c === 255 || u < 1 && s && c !== s.d[j * p.w + i] && u < G.grain(i, j)) continue; buf[(j + y) * W + i + x] = c; } }
          if (t > T.hand) { const q = clamp((t - T.hand) / (T.flat - T.hand)), n = q < .34 ? 0 : q < .67 ? 1 : q < 1 ? 2 : 3; X.pic('g_hand_' + v + n, x + (n === 0 ? 14 : 0), y); } vign(.8); if (t < .4) all(2 - t * 5); return; }
        if (t < T.face) { const u = (t - T.turn) / (T.face - T.turn), yaw = PI * (1 - ease(u)); X.hall(.75, { x: 0, z: .95, yaw, bob: 0 }); smear(round((X.flicker() ? 70 : 34) * sin(PI * clamp(u * .9 + .08)))); all(.5); return; }
        const u = clamp((t - T.face) / (T.still - T.face)); X.pic('g_face_' + v, ox - round((1 - u) * 46), oy); if (u < 1) smear(round((1 - u) * 40)); },
      down() {}, move() {}, up() {}, key() {}, keyup() {}, esc() {}, items() { return []; } };
    return { open(o, cb) { E = { opts: o || {}, cb, t: 0, did: {} }; A.muffle(1500, .3); X.scene(scene); X.say('The front door is open. A hand comes over your shoulder and pushes it shut.'); }, get state() { return E; }, T };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
