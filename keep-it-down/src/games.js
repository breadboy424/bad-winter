/* KEEP IT DOWN :: games.js
   Three things she has to do with her hands while somebody is there.
     scrub   the mark on the kitchen counter, with them watching. Keep at it and it goes. Go at it too hard and the top comes off. Put the cloth down and somebody else does it
     breath  an ear on Dale's door. Hold your breath while it's quiet in there, breathe while they're talking. Or step back
     dial    the hall light, in the dark. Turn it until it holds. Something is coming down the hallway while you do. Turn round, or let go
   make(kind, S, A) -> a game. step(dt, input) moves it on, `over` says how it came out (one of KD.story.GAMES[kind]), draw(E, now) puts it on the screen, items() are its buttons.
   input: { x, y, down } in screen pixels, { W, H, IY, low } where the strip with the words starts, { left, right, up, act } keys. Every one of them ends by itself, and none of them takes more than half a minute.
   What is said during them is here and not in lines.js, because nobody stops for it. */
(function () {
  const KD = globalThis.KD, { clamp, lerp, smooth, hash, vnoise, bayer } = KD, { INK, BONE, SAGE, MUST, SCAB, ART } = KD, TAU = Math.PI * 2, PAPER = [INK, SAGE, MUST, BONE];
  const SAID = {
    scrub: { hint: ['Drag the cloth over the mark.', 'Left and right to rub at the mark.'], friction: ['dale', "Missed a bit.", 'dale', 'Easy.'], complicity: ['diane', "That's it. Nice and even.", 'diane', "Not so hard."], avoidance: ['diane', "You don't have to pull a face about it.", 'diane', "You'll scratch it."] },
    breath: { hint: ['Press and hold: hold my breath. Let go: breathe. Only breathe while they talk.', 'Hold Space: hold my breath. Let go: breathe. Only breathe while they talk.'], quiet: "They've stopped talking.", loud: 'I can only hear myself.',
      lines: [['diane', "I've washed those sheets. I washed them twice."], ['dale', "Burn them, then."], ['diane', "She rang me, Dale. I picked it up, and I put it down again."], ['dale', "Nobody's going to ask you."], ['diane', "You told me it was only the once."], ['dale', "It was the once. She'll get over it."]] },
    dial: { hint: ['Drag to turn it. Find where the light holds.', 'Left and right to turn it. Find where the light holds.'], near: ['A board creaks, by the front door.', "That's outside the bathroom.", "Somebody's breathing."] }
  };
  const tone = (t, x, y, ramp = PAPER) => { const n = ramp.length - 1, v = clamp(t) * n, a = Math.min(n - 1, v | 0); return v - a > bayer(x, y) ? ramp[a + 1] : ramp[a]; };
  const quiet = new Proxy({}, { get: () => () => {} });

  /* ------------------------------------------------------------- the counter */
  function scrub(S, A) {
    const GW = 60, GH = 20, amt = new Float32Array(GW * GH), worn = new Float32Array(GW * GH), way = S.flags.eve || 'complicity', said = SAID.scrub[way]; let sum0 = 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const u = (x + .5) / GW * 2 - 1, v = (y + .5) / GH * 2 - 1, r = Math.hypot(u, v) + (vnoise(x * .16, y * .22, 5) - .5) * .7, ring = smooth(.1, 0, Math.abs(Math.hypot(u + .3, v * 1.1 - .1) - .42)) * .7; amt[y * GW + x] = Math.max(clamp((.92 - r) * 2.2) * (.65 + .35 * vnoise(x * .3, y * .3, 9)), ring * (Math.abs(u) < .95 ? 1 : 0)); sum0 += amt[y * GW + x]; }
    const g = { kind: 'scrub', t: 0, over: null, left: 1, heat: 0, v: 0, hx: 0, hy: 0, who: null, say: '', p: .2, started: false, idle: 0, warned: false, spoke: false, turn: 1, dir: 1, down_: 1, push: 0, rest: null };
    /* u, v: -1..1 across the mark. d: how far the cloth has gone, with the mark 210 across */
    function rub(d) { const e = Math.min(d, 420 * g.dt); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const u = (x + .5) / GW * 2 - 1 - g.hx, v = (y + .5) / GH * 2 - 1 - g.hy, k = Math.exp(-(u * u * 5 + v * v * 1.6)), i = y * GW + x; amt[i] = Math.max(0, amt[i] - e * k * .00066); if (g.v > 520) worn[i] = Math.min(1, worn[i] + e * k * .0009 * g.heat); } let s = 0; for (const a of amt) s += a; g.left = s / sum0; }
    g.area = q => { const top = q.IY + (q.H - q.IY > 330 ? 196 : 172), end = q.low; return { top, end, cx: q.W / 2 - 6, cy: lerp(top, end, .52), rx: Math.min(86, q.W * .32), ry: Math.min(46, (end - top) * .4) }; };
    g.step = (dt, q) => {
      if (g.over || dt <= 0) return; g.t += dt; g.dt = dt; const a = g.area(q); let d = 0, x = g.hx, y = g.hy;
      if (q.down && q.x >= 0) { const nx = clamp((q.x - a.cx) / a.rx, -1.35, 1.35), ny = clamp((q.y - a.cy) / a.ry, -1.2, 1.2); if (g.rest) { d = Math.hypot((nx - x) * a.rx, (ny - y) * a.ry) * 105 / a.rx; } g.rest = 1; x = nx; y = ny; } else g.rest = null;
      if (!q.down) { const k = (q.right ? 1 : 0) - (q.left ? 1 : 0); if (k || g.push > 0) { if (k) { g.dir = k; } g.push = Math.max(0, (g.push || 0) - dt); const to = clamp(x + (g.dir || 1) * dt * 3.2, -.9, .9); d = Math.abs(to - x) * 105; x = to; if (Math.abs(x) >= .9) { g.dir = -g.dir; if (!k) g.turn++; } y = clamp(y + (g.down_ || 1) * dt * .35, -.7, .7); if (Math.abs(y) >= .7) g.down_ = -(g.down_ || 1); } }
      g.v += (d / dt - g.v) * Math.min(1, dt * 7); if (d > .4) { g.started = true; g.idle = 0; g.hx = x; g.hy = y; rub(d); } else g.idle += dt;
      g.heat = clamp(g.heat + (g.v > 560 ? Math.min(1.4, (g.v - 560) / 560) * .36 : -.12) * dt, 0, 1); A.rub(clamp(g.v / 700), g.heat); g.p = .16 + .5 * g.heat;
      if (!g.spoke && g.left < .55 && !g.warned) { g.spoke = true; g.who = said[0]; g.say = said[1]; g.until = g.t + 3; } if (!g.warned && g.heat > .42) { g.warned = true; g.who = said[2]; g.say = said[3]; g.until = g.t + 2.6; } if (g.say && g.t > g.until) { g.say = ''; g.who = null; }
      if (g.heat >= 1) g.over = 'hard'; else if (g.left < .1) g.over = 'clean'; else if (g.t > 26 || g.idle > (g.started ? 5 : 9)) g.over = 'left'; if (g.over) A.rub(-1);
    };
    g.items = () => [{ label: 'PUT IT DOWN', run: () => { if (!g.over) { g.over = 'left'; A.rub(-1); } } }, { label: 'Rub at it', hidden: 1, run: () => { g.push = .8; } }];
    g.draw = (E, now) => {
      const { W, H, IY, put } = E, a = g.area(E), st = S.stages, dk = S.decay, two = W > 400 && way === 'complicity', hot = g.heat > .4, folk = way === 'avoidance' ? [['diane', hot ? 'cold' : 'tight', 0]] : two ? [['diane', hot ? 'cold' : 'soft', -96], ['dale', hot ? 'smirk' : 'look', 96]] : way === 'complicity' ? [['diane', hot ? 'cold' : 'soft', 0]] : [['dale', hot ? 'smirk' : 'look', 0]];
      for (const [w, ex, dx] of folk) E.bust(w, ex, st[w], (W >> 1) + dx, a.top + 4, g.who === w && g.say, now);
      /* formica, lit from over the sink, going dark towards her */
      for (let y = Math.max(0, a.top); y < H; y++) { const v = (y - a.top) / (H - a.top), scale = 1 / (.55 + v); for (let x = 0; x < W; x++) {
        if (y < a.top + 3) { put(x, y, y === a.top ? INK : y === a.top + 1 ? BONE : MUST); continue; } const X = Math.round((x - W / 2) * scale), Y = Math.round(v * 90), n = hash(X >> 1, Y, 3); let t = 1.02 - .34 * v - .26 * Math.abs(x - W * .42) / W - (n < .07 ? .5 : n < .16 ? .2 : 0) - dk * .06; if (dk && vnoise(X * .05, Y * .09, 7) > .86 - dk * .07) t -= .3; let c = tone(t, x, y);
        const u = (x - a.cx) / a.rx, w = (y - a.cy) / a.ry; if (Math.abs(u) < 1 && Math.abs(w) < 1) { const i = Math.min(GH - 1, (w + 1) / 2 * GH | 0) * GW + Math.min(GW - 1, (u + 1) / 2 * GW | 0), m = amt[i], r = worn[i]; if (r > .12 && r + vnoise(x * .2, y * .3, 2) * .5 > .55) c = Math.abs(vnoise(x * .06, y * .7, 8) - .5) < .13 ? INK : bayer(x, y) < .55 ? MUST : SAGE; if (m > .02 && m * 1.15 > bayer(x, y)) c = m > .72 && bayer(x + 1, y) < (m - .72) * 2.4 ? INK : dk > 1 && bayer(x, y + 2) < .22 ? ART : SCAB; } put(x, y, c); } }
      E.sprite(KD.frame('hand' + st.me), Math.round(a.cx + g.hx * a.rx - 74), Math.round(a.cy + g.hy * a.ry - 56), E.low);
      E.strip(g.say || (g.started ? '' : SAID.scrub.hint[E.touch ? 0 : 1]), g.say && g.who, g.items());
    };
    return g;
  }

  /* ------------------------------------------------------------- his door */
  function breath(S, A) {
    const L = SAID.breath.lines, g = { kind: 'breath', t: 0, over: null, air: 1, hold: false, on: false, at: 0, i: 0, gap: true, clock: 0, heard: 0, got: 0, out: 0, noise: 0, gasp: 0, who: null, say: '', p: .3, started: false, tog: false }, len = i => 1.5 + L[i][1].length * .024, GAP = 1.5; let pause = 1.1;
    g.step = (dt, q) => {
      if (g.over || dt <= 0) return; g.t += dt; const want = (q.down || q.act || g.tog) && g.gasp <= 0; if (!g.started) { g.say = SAID.breath.hint[q.touch ? 0 : 1]; if (want) { g.started = true; g.hold = true; A.gulp(1); A.mumble(null); } else if (g.t > 11) g.over = 'back'; g.p = .3; return; }
      if (want !== g.hold) { g.hold = want; A.gulp(want ? 1 : 0); } if (g.gasp > 0) g.gasp -= dt; g.air = clamp(g.air + (g.hold ? -dt / 6.6 : dt / 1.5)); if (g.hold && g.air <= 0) { g.hold = false; g.tog = false; g.gasp = 1; A.gulp(0); }
      g.out = g.hold ? 0 : g.out + dt; A.chest(g.hold ? 1 - g.air : .2); g.clock += dt; g.p = .3 + .6 * (1 - g.air);
      if (g.gap) {                                          // nobody is saying anything
        g.who = null; g.say = g.noise > .5 || g.hushed ? SAID.breath.quiet : ''; if (!g.hold) { g.noise += dt; if (g.noise > .55 && !g.hushed) { g.hushed = true; g.strikes = (g.strikes || 0) + 1; pause += 1.3; A.floor(1); if (g.strikes > 1) { g.over = 'out'; return; } } }
        if (g.clock > pause) { g.gap = false; g.clock = 0; g.got = 0; g.noise = 0; g.hushed = false; A.mumble(L[g.i][0], len(g.i)); }
      } else {
        if (g.hold) g.got += dt; g.who = g.hold ? L[g.i][0] : null; g.say = g.hold ? L[g.i][1] : SAID.breath.loud; if (g.clock > len(g.i)) { if (g.got > len(g.i) * .4) g.heard++; g.i++; g.gap = true; g.clock = 0; pause = GAP; if (g.i >= L.length) { g.over = g.heard >= 4 ? 'all' : 'back'; return; } }
      }
      if (g.out > 3.2) g.over = 'back';
    };
    g.items = () => [{ label: 'STEP BACK', run: () => { if (!g.over) g.over = 'back'; } }, { label: g.hold ? 'Breathe' : 'Hold my breath', hidden: 1, run: () => { g.tog = !g.tog; } }];
    g.draw = E => E.strip(g.say, g.who, g.items(), g.started ? g.air : 1);
    return g;
  }

  /* ------------------------------------------------------------- the hall light */
  function dial(S, A) {
    const g = { kind: 'dial', t: 0, over: null, a: -1.9, want: .5, light: 0, lit: 0, steady: 0, black: 0, gone: 0, near: 0, off: 0, say: '', who: null, until: 0, p: .5, started: false, last: null, notch: 0, kick: 5 }, NEED = 10;
    const closer = () => { if (g.near >= 3) return; g.say = SAID.dial.near[g.near]; g.until = g.t + 2.6; g.near++; A.floor(g.near); };
    g.step = (dt, q) => {
      if (g.over || dt <= 0) return; g.t += dt; let d = 0; if (q.down && q.x >= 0) { if (g.last !== null) d = (q.x - g.last) * 320 / q.W * .013; g.last = q.x; } else g.last = null; d += ((q.right ? 1 : 0) - (q.left ? 1 : 0)) * 1.25 * dt + (g.nudge || 0); g.nudge = 0; if (d) g.started = true;
      g.a = clamp(g.a + d, -2.3, 2.3); const n = Math.round(g.a / .16); if (n !== g.notch) { g.notch = n; A.detent(); }
      /* where it holds moves. A little all the time, and every few seconds a lot */
      g.kick -= dt; if (g.kick < 0) { g.kick = 3.6 + 1.6 * hash(g.t * 10 | 0, 3); const s = g.want > .5 ? -1 : g.want < -.7 ? 1 : hash(g.t * 10 | 0, 4) < .5 ? -1 : 1; g.to = clamp(g.want + s * (.75 + .3 * hash(g.t * 10 | 0, 5)), -1.7, 1.7); } if (g.to === undefined) g.to = g.want; g.want += clamp(g.to - g.want, -1.1 * dt, 1.1 * dt);
      const err = Math.abs(g.a - g.want - .05 * Math.sin(g.t * 1.7)), v = 1 - smooth(.2, .85, err); if (g.off > 0) g.off -= dt; g.light = g.off > 0 ? 0 : v; g.lit += (g.light - g.lit) * Math.min(1, dt * 9); A.light(g.light, 1 - v); g.p = .3 + .16 * g.near;
      if (g.light > .55) { const was = g.steady; g.steady += dt; if (Math.floor(g.steady / (NEED / 3)) > Math.floor(was / (NEED / 3)) && g.near < 2) closer(); g.black = 0; } else if (g.light < .2 && g.started && g.off <= 0) { g.black += dt; if (g.black > 1.6) { g.black = 0; g.off = .9; g.gone++; closer(); } }
      if (g.t > g.until) g.say = ''; if (g.steady >= NEED) g.over = 'held'; else if (g.gone > 3 || g.t > 25 || (!g.started && g.t > 10)) g.over = 'dropped'; if (g.over) A.light(g.over === 'held' ? 1 : 0, 0);
    };
    g.items = () => [{ label: 'TURN ROUND', run: () => { if (!g.over) { g.over = 'turned'; A.light(1, 0); } } }, { label: 'LET GO', run: () => { if (!g.over) { g.over = 'dropped'; A.light(0, 0); } } }, { label: 'Turn it left', hidden: 1, run: () => { g.nudge = -.24; } }, { label: 'Turn it right', hidden: 1, run: () => { g.nudge = .24; } }];
    g.draw = (E, now) => {
      const { W, H, IY, put } = E, L = g.lit * (E.steady ? 1 : .9 + .1 * vnoise(now / 70, 1, 4)); E.wall(L); const cx = (W >> 1) - 4, cy = IY + 118, R = 47;
      /* whoever is between her and the light behind her. It's his shape, and it's on the wall */
      if (g.near && L > .12) { const f = KD.frame('dale_flat' + S.stages.dale), k = .74 + .2 * g.near, x0 = cx + 74 - 22 * g.near - f.w * k / 2, y0 = IY + 34 - 8 * g.near, th = (.3 + .14 * g.near) * L + .1; for (let y = Math.max(0, IY, y0 | 0); y < Math.min(E.low, IY + 270); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(W, x0 + f.w * k); x++) { const sx = (x - x0) / k | 0, sy = Math.min(f.h - 1, (y - y0) / k | 0), at = (a, b) => a >= 0 && a < f.w && b >= 0 && f.d[Math.min(f.h - 1, b) * f.w + a] !== 255 ? .2 : 0, m = at(sx, sy) + at(sx - 4, sy) + at(sx + 4, sy) + at(sx, sy - 4) + at(sx, sy + 4); if (m && bayer(x, y) < m * th * 1.5) put(x, y, INK); } }
      /* the plate, the numbers round it, and the knob */
      const hw = R + 17, hh = R + 21; for (let y = -hh; y <= hh; y++) for (let x = -hw; x <= hw; x++) { const e = Math.min(hw - Math.abs(x), hh - Math.abs(y)), co = Math.hypot(Math.max(0, Math.abs(x) - hw + 6), Math.max(0, Math.abs(y) - hh + 6)); if (co > 6) continue; const X = cx + x, Y = cy + y, b = (.18 + .82 * L), r = Math.hypot(x, y); let t = (.8 - .16 * (x + y) / R - (vnoise(X * .13, Y * .13, 6) > .72 - S.decay * .06 ? .3 : 0)) * b, c;
        if (e < 1 || co > 5) c = INK; else if (e < 3) c = tone((x + y < 0 ? 1 : .3) * b, X, Y); else if (r < R - 12) { const a = Math.atan2(x, -y) - g.a, rib = Math.cos(a * 18), q = r / (R - 12); t = q > .8 ? .5 + .4 * rib - .3 * (x + y) / R : .66 - .42 * (x + y) / R; c = q > .96 ? INK : tone(t * b, X, Y); const m = Math.atan2(Math.sin(a), Math.cos(a)); if (q > .3 && q < .92 && Math.abs(m) * r < 2) c = L > .1 ? ART : SCAB; } else if (r < R - 9) c = INK; else { c = tone(t, X, Y); const a = Math.atan2(x, -y), k = Math.round(a / .32); if (Math.abs(a) < 2.4 && r > R - 6 && r < R + (k % 4 ? 0 : 5) && Math.abs(a - k * .32) * r < 1) c = L > .12 ? INK : SAGE; } put(X, Y, c); }
      for (const [x, y] of [[-hw + 9, -hh + 9], [hw - 9, -hh + 9], [-hw + 9, hh - 9], [hw - 9, hh - 9]]) for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.hypot(i, j) < 3.4) put(cx + x + i, cy + y + j, Math.hypot(i, j) > 2.4 || i === j ? INK : L > .3 ? BONE : MUST); E.write('OFF', cx - R + 1, cy + R - 1, L > .12 ? INK : SAGE); E.write('ON', cx + R - 14, cy + R - 1, L > .12 ? INK : SAGE);
      E.strip(g.say || (g.started ? '' : SAID.dial.hint[E.touch ? 0 : 1]), null, g.items());
    };
    return g;
  }
  const KIND = { scrub, breath, dial }; KD.games = { SAID, make: (kind, S, A) => KIND[kind](S, A || quiet) };
})();
