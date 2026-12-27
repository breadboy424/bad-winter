/* KEEP IT DOWN :: audio.js : everything is synthesised, and none of it is a note.
   A sound is something soft or hard being knocked, dragged or leaned on: a short burst of noise that is let into a few damped resonances (hit), wood sticking and slipping (slip),
   or pink and brown noise with the top taken off. Nothing starts or stops dead. There is no oscillator in this file.
   Each room has things in it that make a noise. They sit at a place in the room, so turning your head moves them:
     source -> lowpass (how many walls away) -> gain -> panner -> still -> muffle -> world -> lid -> mix -> limiter -> ceiling -> master
   One-off sounds go through the house as well:   shot -> lowpass (how far) -> gain -> panner -> fx -> house (800 to 2400 Hz, by where she is) -> mix, and a third of it through a short dull room
   `still` is the one tap that shuts the whole house up. One-off sounds do not go through it. The hall light's hum has a tap of its own, mains.
   `lid` comes down when she puts her ear to a door. What is behind the door has its own way in, through the wood:
     source -> gain -> gate -> door (the panel's own resonances) -> deaf -> mix
   Every short sound is made several times over, the same one is never used twice running, and each time it is played 3 to 8 per cent faster or slower. */
(function () {
  const root = globalThis, KD = root.KD, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), { clamp, lerp } = KD;
  let ctx = null, G = null, muted = false, room = null, decay = 0, look = .5, hidden = false, hushed = 0, lastWord = 0, stuck = null, timer = 0, warm = 0, made = {}; const lastOf = {}, lastRate = new WeakMap();
  let tvl = 1, heard = null, mains = 1, beat = 0, houseHz = 2000; const set = { n: 0, x: 0, open: 0 }, took = [-1, -1, -1];   // set: the television as heard from the hallway

  /* everything below is made in pieces: these are generators, and a long f yields now and then so that no one piece holds up the picture */
  const LOW = 22050; function* buffer(sec, f, sr = ctx.sampleRate) { const b = ctx.createBuffer(1, Math.ceil(sec * sr), sr), g = f(b.getChannelData(0), b.length, sr); if (g) yield* g; return b; }
  function* many(list) { const o = []; for (const g of list) { o.push(yield* g); yield; } return o; }
  const level = (d, rms) => { let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; const k = rms / Math.sqrt(s / d.length || 1); for (let i = 0; i < d.length; i++) d[i] *= k; };
  /* a loop: made too long, and the extra is folded over the start so the join has nothing in it */
  function* loop(sec, f, sr = ctx.sampleRate) { const n = Math.ceil(sec * sr), x = Math.ceil(.6 * sr), long = new Float32Array(n + x), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); yield* f(long, n + x, sr); yield; d.set(long.subarray(0, n)); for (let i = 0; i < x; i++) { const k = i / x; d[i] = long[i] * Math.sqrt(k) + long[n + i] * Math.sqrt(1 - k); } return b; };
  const pole = (hz, sr) => 1 - Math.exp(-TAU * hz / sr);
  /* something that rings at hz when it is pushed */
  const ring = (hz, q, sr) => { const w = TAU * hz / sr, r = Math.exp(-w / (2 * q)), a = 2 * r * Math.cos(w), b = -r * r, g = (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * w) + r * r); let y1 = 0, y2 = 0; return x => { const y = g * x + a * y1 + b * y2; y2 = y1; y1 = y; return y; }; };
  /* noise with the weight at the bottom of it. Pink for cloth, breath and paper; brown for floors, walls and pipes */
  const pink = () => { let a = 0, b = 0, c = 0; return () => { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; return (a + b + c + w * .1848) * .2; }; }, brown = () => { let y = 0; return () => (y = (y + .02 * (Math.random() * 2 - 1)) / 1.02) * 3.5; };
  /* one thing knocked against another. A burst of noise with a soft front, let into the few ways the thing can ring: [hz, seconds until it is gone, how much].
     Nothing about it is exact: every ring is a little off, dies at its own rate, and the tail comes and goes. soft: how long the touch takes. len: how long it lasts. cut: how dull it is */
  function* hit(d, sr, at, g, modes, o = {}) {
    const soft = o.soft || .004, len = o.len || .012, c = pole(o.cut || 1400, sr), push = o.push || 0 /* how much of it is weight and not surface */, o0 = Math.max(0, Math.round(at * sr)), M = modes.map(([hz, t, a]) => { const f = hz * rnd(.96, 1.04), r = Math.exp(-6.9 / (t * rnd(.8, 1.25) * sr)); return [2 * r * Math.cos(TAU * f / sr), -r * r, Math.sqrt(1 - r) * a * rnd(.8, 1.2) * Math.sin(TAU * f / sr) * 4, 0, 0]; }), n = Math.min(d.length - o0, Math.ceil((Math.max(...modes.map(m => m[1])) * 1.3 + len) * sr)), end = d.length - o0;
    let a = 0, b = 0, wob = 1, to_ = 1; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, x = t < soft + len ? (Math.random() * 2 - 1 + (push && push * Math.sin(TAU * modes[0][0] * t))) * (t < soft ? .5 - .5 * Math.cos(Math.PI * t / soft) : .5 + .5 * Math.cos(Math.PI * (t - soft) / len)) : 0; a += c * (x - a); b += c * (a - b); if (!(i & 255)) to_ = rnd(.72, 1.28); wob += .004 * (to_ - wob); let v = b * (o.touch === undefined ? .3 : o.touch); for (const m of M) { const y = b * m[2] + m[0] * m[3] + m[1] * m[4]; m[4] = m[3]; m[3] = y; v += y; } d[o0 + i] += v * g * wob * Math.min(1, (end - i) / 200, (n - i) / 200); }
  }
  /* something soft dragged over something: cloth, carpet, paper, a sleeve. lo..hi: where it sits. grain: how coarse, in catches a second */
  function* brush(d, sr, at, sec, g, lo, hi, grain, env) { const o = Math.round(at * sr), n = Math.min(d.length - o, Math.round(sec * sr)), N = pink(), a = pole(hi, sr), b = pole(lo, sr); let y = 0, y2 = 0, z = 0, e = .5, w = .5, next = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; if (i > next) { w = rnd(.25, 1); next = i + sr / grain * rnd(.4, 1.7); } e += .02 * (w - e); y += a * (N() - y); y2 += a * (y - y2); z += b * (y2 - z); d[o + i] += (y2 - z) * e * env(i / n) * g; } }
  /* two dry surfaces sticking and slipping. rate(u): slips a second */
  function* slip(d, sr, from, sec, g, rate, wood, env) { const o = Math.round(from * sr), m = Math.min(d.length - o, Math.round(sec * sr)), rs = wood.map(([hz, q]) => ring(hz, q, sr)); let ph = 0, y0 = 0, y = 0, w = 1, lo = 0; const cut = pole(230, sr), soft = pole(620, sr); for (let i = 0; i < m; i++) { if (!(i & 1023)) yield; const u = i / m; ph += rate(u) * w / sr; let x = 0; if (ph >= 1) { ph -= 1; w = rnd(.82, 1.2); x = rnd(.45, 1); } y0 += soft * (x - y0); y += soft * (y0 - y); let v = 0; for (let j = 0; j < rs.length; j++) v += rs[j](y) * wood[j][2]; lo += cut * (v - lo); d[o + i] += (v - lo) * env(u) * g; } }
  const swell = u => Math.sin(Math.PI * Math.pow(u, .7));
  /* people talking with nothing you could call a word in it: turns, phrases, syllables. The pitch falls through a phrase, and the last one is long.
     folk: [pitch, mouth, loudness, breath]. gap(): how long nobody speaks after a turn */
  function* speech(d, n, sr, folk, gap, laugh = 0) {
    const say = ([, f1, g, br], at, len, f, e = 1) => { const o = Math.round(at * sr), m = Math.min(n - o, Math.round(len * sr)), a = ring(f1 * rnd(.55, 1.05), 3.2, sr), b = ring(f1 * rnd(1.9, 3), 5, sr); let ph = Math.random(), lp = 0, jit = 1, shim = 1; for (let i = 0; i < m; i++) { const t = i / sr, q = (m - i) / sr; ph += f * jit * (1 - .06 * i / m) / sr; if (ph >= 1) { ph -= 1; jit = rnd(.955, 1.045); shim = rnd(.7, 1); } lp += .3 * (((1 - ph) * (1 - ph) * 2 - .66) * shim + (Math.random() * 2 - 1) * (br + .22) - lp); d[o + i] += (a(lp) * 1.3 + b(lp) * .5 + lp * .16) * g * e * Math.min(1, t / .028, q / .05); } };
    let t = rnd(.1, .5), k = 0; while (t < n / sr) {
      const p = folk[k++ % folk.length], f0 = p[0];
      if (Math.random() < laugh) { for (let i = 0, m = rnd(4, 8) | 0; i < m; i++) { say(p, t, .1, f0 * (1.35 - i * .06), 1 - i * .1); t += rnd(.17, .21); } }
      else if (folk.length > 1 && Math.random() < .2) { say(p, t, rnd(.2, .34), f0 * .9, .6); t += .3; }
      else for (let q = 0, m = rnd(1, 3.4) | 0; q < m; q++) { const c = rnd(3, 9.5) | 0, up = rnd(1.02, 1.2); for (let i = 0; i < c; i++) { yield; const last = i === c - 1, len = last ? rnd(.2, .34) : rnd(.09, .19); say(p, t, len, f0 * (up - .26 * i / c + rnd(-.05, .05)) * (last ? .93 : 1), last ? .7 : rnd(.65, 1)); t += len * rnd(.92, 1.12); } t += rnd(.14, .42); }
      t += gap(); } }
  /* ---------------------------------------------------------------- the house. None of it needs any top, so it is all made at half the rate */
  /* n of one sound. Chance is let into all of them, so any that comes out with a spike on it is turned down */
  const times = (n, sec, f, most = .33) => many(Array.from({ length: n }, (_, v) => buffer(sec, function* (d, m, sr) { yield* f(d, m, sr, v); let pk = 0; for (let i = 0; i < m; i++) pk = Math.max(pk, Math.abs(d[i])); if (pk > most) for (let i = 0; i < m; i++) d[i] *= most / pk; }, LOW))), down = u => Math.pow(1 - u, 1.6), METAL = [[830, .035, .5], [1370, .024, .4], [1940, .016, .2]], HOLLOW = [[112, .2, 1], [196, .14, .75], [352, .08, .4], [590, .045, .15]];
  const hinge = (d, sr, at, sec, g, lo = 330) => { const r = rnd(24, 40), k = rnd(8, 15); return slip(d, sr, at, sec, g, u => r * (1 + .8 * swell(u)) + 7 * Math.sin(u * k), [[lo * rnd(.9, 1.1), 8, 1], [lo * rnd(2, 2.5), 10, .5], [lo * rnd(3.6, 4.2), 10, .2]], u => swell(u) * (.55 + .45 * Math.sin(u * k))); };
  const MAKE = {
    /* the light: the mains in the ballast, sixty and a hundred and twenty, neither of them quite there and neither of them still, and a dry buzz a long way under it */
    tube: () => loop(9, function* (d, n, sr) { const N = brown(), a = ring(60, 26, sr), b = ring(119.4, 40, sr), b2 = ring(120.9, 40, sr), c = ring(240.6, 34, sr), e = ring(1150, 1.4, sr); let ph = 0, amp = .6, w = .6, next = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; if (i > next) { w = rnd(.35, 1); next = i + sr * rnd(.1, .7); } amp += .0006 * (w - amp); ph += 120.2 / sr; let x = 0; if (ph >= 1) { ph -= 1; x = rnd(.6, 1); } const z = N(); d[i] = a(z + x * .35) * 1.2 + b(z + x * .7) * 1.1 + b2(z + x * .4) + c(x) * .45 + e(x * (Math.random() * 2 - 1)) * .5 * amp; } level(d, .05); }, LOW),
    /* and what it does when the tube is going: it catches, spits, and drops out */
    sput: () => loop(11, function* (d, n, sr) { const a = ring(640, 1.6, sr), b = ring(1500, 1.3, sr), c = ring(120, 20, sr); let ph = 0, on = 0, w = 0, next = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; if (i > next) { w = Math.random() < .45 ? 0 : rnd(.2, 1); next = i + sr * (w ? rnd(.03, .5) : rnd(.1, 1.2)); } on += .01 * (w - on); ph += 120 * rnd(.98, 1.02) / sr; let x = 0; if (ph >= 1) { ph -= 1; x = Math.random() < .8 ? rnd(-1, 1) : 0; } d[i] = (a(x) + b(x) * .6 + c(Math.abs(x)) * .5) * on; } level(d, .04); }, LOW),
    tv: () => loop(11, function* (d, n, sr) { yield* speech(d, n, sr, [[122, 560, 1, .2], [138, 610, .85, .16]], () => rnd(.15, .6)); level(d, .07); const N = pink(), a = pole(820, sr), b = pole(230, sr); let y = 0, z = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; y += a * (N() - y); z += b * (y - z); d[i] += (y - z) * 1.1 * (1 + .5 * Math.sin(TAU * t * .18 + 1) + .3 * Math.sin(TAU * t * .54)); } level(d, .1); }, LOW),
    pipe: () => loop(9, function* (d, n, sr) { const N = brown(), a = ring(49, 12, sr), b = ring(97, 9, sr), p = pole(150, sr); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, x = N(); y += p * (x - y); d[i] = y * .8 + a(x) * (1.1 + .5 * Math.sin(TAU * t / 4.5)) + b(x) * .5; } level(d, .1); }, LOW),
    rot: () => loop(12, function* (d, n, sr) { const N = brown(), a = ring(38, 7, sr), b = ring(53, 6, sr), c = ring(81, 5, sr); for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, x = N(), k = .6 + .4 * Math.sin(TAU * t / 6); d[i] = (a(x) * 1.4 + b(x) * k + c(x) * .35 * (1 - k)); } level(d, .12); }, LOW),
    creaks: () => times(5, .95, function* (d, n, sr) { yield* hinge(d, sr, 0, rnd(.5, .9), 1, rnd(210, 380)); if (Math.random() < .6) yield* hit(d, sr, rnd(.05, .4), .02, [[rnd(80, 120), .16, 1], [240, .08, .4]], { soft: .01, cut: 500 }); level(d, .05); }),
    drip: () => times(5, .24, function* (d, n, sr) { const f = rnd(360, 520); yield* hit(d, sr, .004, 1, [[f, .07, 1], [f * 1.7, .04, .5], [f * .5, .06, .4]], { soft: .003, len: .007, cut: 1700, touch: .5 }); level(d, .03); }),
    tap: () => times(2, 2.4, function* (d, n, sr) { yield* brush(d, sr, 0, 2.4, 1, 260, 1700, 50, u => Math.min(1, u * 8) * Math.min(1, (1 - u) * 5)); level(d, .05); }),
    latch: () => times(4, .7, function* (d, n, sr) { yield* hit(d, sr, .005, .35, METAL, { soft: .0025, len: .005, cut: 2400 }); yield* hit(d, sr, rnd(.09, .14), 1, HOLLOW, { soft: .006, cut: 900 }); yield* hit(d, sr, rnd(.34, .42), .5, [[520, .04, .5], [1010, .026, .3], [150, .1, 1]], { soft: .004, cut: 1300 }); level(d, .05); }),
    /* the front door: the lock, the weight of it, and then the outside */
    door: () => times(2, 3.6, function* (d, n, sr) { yield* hit(d, sr, .005, .3, METAL, { soft: .0025, len: .006, cut: 2300 }); yield* hit(d, sr, .16, 1, [[74, .34, 1], [128, .22, .8], [236, .12, .4]], { soft: .012, len: .02, cut: 600 }); yield* hinge(d, sr, .3, 1.1, 3, 250); const N = brown(), M = pink(), a = pole(420, sr); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; y += a * ((N() + M() * .7) - y); d[i] += y * .05 * clamp((t - .35) / 1.1) * clamp((3.6 - t) / 1.1) * (.8 + .2 * Math.sin(t * 2.1)); } level(d, .05); }),
    /* the table going over: the weight of it, twice, and what was on it, and one plate that takes its time */
    crash: () => times(1, 3.2, function* (d, n, sr) { yield* hit(d, sr, .01, 1.5, [[56, .5, 1], [94, .36, .8], [171, .22, .5], [318, .12, .3]], { soft: .012, len: .03, cut: 700 }); yield* hit(d, sr, .31, 1, [[71, .4, 1], [133, .25, .7], [262, .14, .4]], { soft: .01, len: .02, cut: 800 }); yield* brush(d, sr, .02, .9, .5, 180, 1300, 40, down); for (let i = 0; i < 24; i++) { yield; const f = rnd(430, 980); yield* hit(d, sr, .05 + Math.random() ** 2 * 1.1, rnd(.08, .32), [[f, .06, 1], [f * 2.3, .035, .5], [f * .5, .07, .4]], { soft: .0025, len: .006, cut: 1900 }); } let t = 1.25, gap = .17; while (gap > .022 && t < 2.9) { yield* hit(d, sr, t, .06 + gap * .7, [[610, .05, 1], [1240, .03, .4]], { soft: .003, cut: 1700 }); t += gap * rnd(.95, 1.05); gap *= .86; } level(d, .09); }, .5),
    /* no sting. The air in the room gets heavier and goes out again, and a long way off something shifts its weight */
    press: () => times(2, 3.4, function* (d, n, sr) { const N = brown(), a = ring(31, 5, sr), b = ring(46, 5, sr), c = ring(92, 4, sr); for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const u = i / n, x = N() * Math.pow(Math.sin(Math.PI * Math.pow(u, .55)), 2); d[i] = a(x) * 1.6 + b(x) + c(x) * .5; } level(d, .06); yield* hit(d, sr, rnd(.5, .8), .5, [[68, .42, 1], [121, .26, .6]], { soft: .03, len: .04, cut: 260 }); level(d, .08); }),
    /* somebody heavy, moving their weight from one board to another */
    thump: () => times(5, .9, function* (d, n, sr) { const f = rnd(64, 88); yield* hit(d, sr, .01, 1, [[f, .3, 1], [f * 1.83, .2, .6], [f * 3.1, .1, .2]], { soft: .022, len: .03, cut: 360 }); yield* slip(d, sr, rnd(.08, .2), rnd(.3, .55), .35, u => 26 + 30 * swell(u), [[rnd(190, 260), 8, 1], [rnd(480, 620), 9, .35]], swell); level(d, .07); }),
    /* the ballast letting go */
    dip: () => times(3, .5, function* (d, n, sr) { yield* hit(d, sr, .004, 1, [[176, .1, 1], [410, .05, .6], [930, .03, .3]], { soft: .003, len: .006, cut: 1600 }); yield* brush(d, sr, .02, .3, .4, 400, 1700, 90, down); level(d, .035); }),

    /* a foot on carpet with boards under it: the heel, the carpet giving, then the ball of the foot */
    feet: () => times(9, .46, function* (d, n, sr) { const f = rnd(106, 134), toe = rnd(.08, .14); yield* hit(d, sr, .004, 1, [[f, .15, 1], [f * 1.87, .09, .2], [f * 3.2, .05, .08]], { soft: .007, len: .009, cut: 420, touch: .04, push: 1.6 }); yield* hit(d, sr, toe, rnd(.3, .5), [[f * 1.2, .11, 1], [f * 2.4, .06, .15]], { soft: .008, len: .009, cut: 380, touch: .04, push: 1.6 }); level(d, .045); const q = d.slice(); d.fill(0); yield* brush(d, sr, .006, rnd(.16, .24), 1, 420, 1500, 130, u => swell(u)); yield* brush(d, sr, toe, .16, .6, 500, 1700, 160, down); level(d, .009); for (let i = 0; i < n; i++) d[i] += q[i]; }),
    /* the boards that talk. A numbered board always has the same voice, and never says it quite the same way */
    boards: () => times(6, .8, function* (d, n, sr, v) { const b = [34, 48, 29, 57, 40, 25][v]; yield* slip(d, sr, .02, .34 + v * .05, 1, u => b * (1 + 1.1 * swell(u)), [[255 + v * 33, 8, 1], [570 + v * 48, 10, .55], [1080 - v * 60, 11, .2]], u => swell(u) * (.7 + .3 * Math.sin(u * 19 + v))); if (v & 1) yield* slip(d, sr, .5, .2, .5, u => b * (1.6 - u * .6), [[290, 8, 1], [690, 10, .5]], swell); level(d, .032); }),
    /* two parts to a door: the metal, then the wood */
    open: () => times(4, 1.3, function* (d, n, sr) { yield* hit(d, sr, .005, .34, METAL, { soft: .0022, len: .005, cut: 2500 }); yield* hit(d, sr, rnd(.07, .11), .22, METAL.map(([h, t, a]) => [h * .82, t, a]), { soft: .003, len: .005, cut: 2000 }); yield* hit(d, sr, rnd(.17, .23), 1, HOLLOW, { soft: .007, len: .014, cut: 800 }); yield* hinge(d, sr, .34, rnd(.6, .85), rnd(1.4, 2.4)); yield* brush(d, sr, .3, .8, .2, 160, 700, 30, swell); level(d, .03); }),
    locked: () => times(4, .62, function* (d, n, sr) { let t = .005; for (const g of [.5, .85, .55, 1]) { yield* hit(d, sr, t, g * .3, [[690, .03, .6], [1180, .02, .4]], { soft: .0025, len: .005, cut: 2100 }); yield* hit(d, sr, t + .012, g, [[146, .11, 1], [262, .08, .7], [470, .045, .3]], { soft: .005, cut: 900 }); t += rnd(.065, .095); } level(d, .05); }),
    ajar: () => times(4, 1.4, function* (d, n, sr) { yield* hit(d, sr, .005, .1, HOLLOW, { soft: .014, len: .02, cut: 420 }); yield* hinge(d, sr, .1, rnd(.9, 1.15), 1, rnd(290, 390)); level(d, .028); }),
    bolt: () => times(3, .55, function* (d, n, sr) { yield* brush(d, sr, .005, .19, 1, 500, 2100, 210, swell); level(d, .02); yield* hit(d, sr, rnd(.19, .215), .05, [[222, .08, 1], [540, .05, .7], [980, .03, .4], [1710, .018, .2]], { soft: .002, len: .006, cut: 2300 }); yield* hit(d, sr, .23, .05, HOLLOW, { soft: .006, cut: 700 }); level(d, .035); }),
    /* a knuckle on a hollow door, heard from the inside */
    knocks: () => times(5, .42, function* (d, n, sr) { yield* hit(d, sr, .004, 1, [[131, .13, 1], [238, .09, .65], [424, .05, .35], [770, .025, .14]], { soft: .0035, len: .01, cut: 1100 }); level(d, .045); }),
    tvoff: () => times(2, .7, function* (d, n, sr) { yield* hit(d, sr, .005, .5, [[330, .05, .7], [880, .03, .4]], { soft: .003, cut: 1700 }); yield* hit(d, sr, .07, 1, [[104, .16, 1], [246, .08, .5]], { soft: .005, cut: 700 }); yield* brush(d, sr, .08, .5, .5, 700, 2200, 60, u => Math.pow(1 - u, 3)); level(d, .028); }),
    tvon: () => times(2, .9, function* (d, n, sr) { yield* hit(d, sr, .005, 1, [[108, .16, 1], [250, .08, .5], [840, .03, .2]], { soft: .004, cut: 1100 }); yield* brush(d, sr, .04, .85, .5, 300, 1500, 120, swell); level(d, .026); }),
    /* a page, being turned by somebody who doesn't want it heard */
    paper: () => times(9, .07, function* (d, n, sr) { yield* brush(d, sr, .003, rnd(.03, .062), 1, 600, 2300, 420, u => Math.pow(Math.sin(Math.PI * Math.pow(u, .6)), 1.5)); level(d, .014); }),

    /* ---- what she does with her hands */
    cloth: () => loop(5, function* (d, n, sr) { yield* brush(d, sr, 0, n / sr, 1, 330, 1700, 95, () => 1); level(d, .09); }, LOW),
    /* the cloth has gone dry and it is catching on the top */
    dry: () => loop(5, function* (d, n, sr) { yield* slip(d, sr, 0, n / sr, 1, u => 64 + 26 * Math.sin(u * 61) + 14 * Math.sin(u * 143), [[410, 5, 1], [820, 6, .6], [1390, 6, .3]], u => .55 + .45 * Math.sin(u * 97)); level(d, .05); const q = d.slice(); d.fill(0); yield* brush(d, sr, 0, n / sr, 1, 600, 2100, 240, () => 1); level(d, .05); for (let i = 0; i < n; i++) d[i] += q[i]; }, LOW),
    detent: () => times(8, .13, function* (d, n, sr) { yield* hit(d, sr, .003, 1, [[228, .05, 1], [560, .03, .55], [1060, .017, .22]], { soft: .0028, len: .006, cut: 1500 }); level(d, .035); }),
    inn: () => times(4, .7, function* (d, n, sr) { yield* brush(d, sr, .01, rnd(.42, .6), 1, 420, 1500, 24, swell); level(d, .03); }), let_: () => times(4, 1.05, function* (d, n, sr) { yield* brush(d, sr, .01, rnd(.75, 1), 1, 230, 860, 20, u => Math.pow(Math.sin(Math.PI * Math.pow(u, .42)), 1.2)); level(d, .035); }),
    beats: () => times(5, .62, function* (d, n, sr) { yield* hit(d, sr, .005, 1, [[49, .17, 1], [83, .1, .4]], { soft: .018, len: .024, cut: 190 }); yield* hit(d, sr, rnd(.24, .28), .6, [[57, .13, 1], [98, .08, .35]], { soft: .016, len: .02, cut: 210 }); level(d, .08); }),

    /* what is behind the doors */
    talk: who => loop(14, function* (d, n, sr) { const a = who.split(' ').map(k => FOLK[k] || FOLK.dale); yield* speech(d, n, sr, a, a.length < 2 ? () => rnd(1.1, 2.8) : () => Math.random() < .2 ? rnd(1.2, 2.2) : rnd(.18, .7), /diane/.test(who) || a.length < 2 ? 0 : .3); level(d, .1); }, LOW),
    /* a heater, and a radio on it turned down to nothing */
    low: () => loop(12, function* (d, n, sr) { yield* speech(d, n, sr, [[134, 620, 1, .3]], () => rnd(.2, .6)); level(d, .05); const N = brown(), M = pink(), a = pole(700, sr); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; y += a * (N() * .8 + M() * .5 - y); d[i] += y * .5 * (.8 + .2 * Math.sin(TAU * t / 6)); } for (let t = 1.3; t < n / sr - 1; t += rnd(2, 4.5)) yield* hit(d, sr, t, .25, [[520, .03, 1], [260, .05, .7]], { soft: .003, cut: 1200 }); level(d, .1); }, LOW),
    water: () => loop(7, function* (d, n, sr) { const N = pink(), p14 = pole(14, sr), a = ring(215, 5, sr), b = ring(540, 3, sr), p = pole(1900, sr), q = pole(420, sr); let y = 0, z = 0, e = .5, w = .5, next = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; if (i > next) { w = rnd(.3, 1); next = i + sr * rnd(.03, .16); } e += p14 * (w - e); const x = N(); y += p * (x - y); z += q * (y - z); d[i] = (y - z) * .8 + a(x) * 1.6 * e + b(x) * 1.5 * (1.2 - e); } level(d, .1); }, LOW),
    pacing: () => loop(15, function* (d, n, sr) { let t = .3; while (t < n / sr) { for (let m = rnd(3, 6) | 0; m-- && t < n / sr;) { yield; const f = rnd(92, 124); yield* hit(d, sr, t, rnd(.7, 1), [[f, .17, 1], [f * 1.9, .1, .5], [f * 3.3, .06, .2]], { soft: .012, len: .02, cut: 420 }); if (Math.random() < .2) yield* hinge(d, sr, t + rnd(.06, .16), .4, .6, 280); t += rnd(.54, .74); } t += rnd(.7, 2.4); } level(d, .06); }, LOW),
    /* a room where somebody has stopped moving. A held breath let go, a sleeve */
    kept: () => loop(16, function* (d, n, sr) { const N = brown(), p = pole(150, sr); let y = 0; yield* brush(d, sr, 2.2, 1.3, .5, 260, 900, 20, swell); yield* brush(d, sr, 4.1, 1.5, .35, 230, 760, 20, swell); yield* brush(d, sr, 9.7, 1.7, .8, 260, 950, 20, swell); yield* brush(d, sr, 12.6, .5, .8, 400, 1500, 70, swell); level(d, .05); for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; y += p * (N() - y); d[i] += y * .05; } yield* hit(d, sr, 7.3, .6, [[118, .18, 1], [260, .09, .5]], { soft: .012, cut: 500 }); level(d, .05); }, LOW),
    /* her own breath, twice in eight seconds, and nine beats under it */
    self: () => loop(8, function* (d, n, sr) { for (let i = 0; i < 2.2; i++) { const u = i * 4 + rnd(0, .15); if (u + 3.4 > n / sr) break; yield* brush(d, sr, u, 1.3, .5, 420, 1300, 16, swell); yield* brush(d, sr, u + 1.6, 1.8, .8, 220, 760, 16, swell); } level(d, .035); for (let t = .02; t < n / sr - .5; t += 8 / 9 * rnd(.98, 1.02)) { yield* hit(d, sr, t, .5, [[47, .17, 1], [80, .1, .35]], { soft: .018, len: .024, cut: 190 }); yield* hit(d, sr, t + .26, .3, [[56, .13, 1]], { soft: .016, len: .02, cut: 200 }); } level(d, .06); }, LOW),
    clock: () => loop(6, function* (d, n, sr) { for (let i = 0; i / 2 + .15 < n / sr; i++) yield* hit(d, sr, i / 2 + .02 + rnd(0, .006), i & 1 ? .7 : 1, i & 1 ? [[430, .035, 1], [980, .02, .4]] : [[520, .035, 1], [1160, .02, .4]], { soft: .002, len: .004, cut: 1900 }); level(d, .02); }, LOW)
  };
  /* who is talking on the far side of a wall. [pitch, mouth, loudness, breath] */
  const FOLK = { diane: [190, 640, .72, .16], dale: [80, 520, 1.1, .2], greg: [109, 470, .8, .1] };
  /* a sound behind a door: bank name, lowpass shut, lowpass open, gain beside it, lowpass and gain with an ear on the wood */
  const BEHIND = { talk: ['talk', 420, 2000, .5, 900, .36], tv: ['tv', 440, 2300, .6, 760, .34], low: ['low', 700, 2000, .2, 2100, .2], tap: ['water', 650, 2200, .45, 1300, .32], steps: ['pacing', 300, 1200, .55, 800, .36], still: ['kept', 200, 200, 0, 1100, .22] };
  /* what is audible where: [source, x in the room 0..640, gain, lowpass] */
  const ROOMS = {
    kitchen: [['tube', 300, .5, 1900], ['sput', 300, .5, 1700], ['tv', 660, .16, 420], ['pipe', 220, .2, 700], ['rot', 440, 0, 400]],
    hallway: [['tube', 250, .1, 1500], ['sput', 250, .1, 1500], ['tv', 330, .12, 420], ['pipe', 420, .62, 900], ['rot', 240, 0, 400]],
    livingroom: [['tube', -60, .04, 900], ['sput', -60, .04, 900], ['tv', 560, .95, 2300], ['pipe', 90, .14, 600], ['rot', 262, 0, 400]],
    bathroom: [['tube', 292, .3, 1900], ['sput', 292, .3, 1700], ['tv', -40, .1, 300], ['pipe', 560, .55, 1100], ['rot', 480, 0, 400]],
    mine: [['tube', 40, .03, 520], ['sput', 40, .03, 520], ['tv', 660, .1, 280], ['pipe', 120, .34, 640], ['rot', 420, 0, 400]],
    theirs: [['clock', 430, .2, 2300], ['tv', 700, .13, 340], ['pipe', 20, .4, 760], ['rot', 260, 0, 400]],
    spare: [['low', 470, .17, 2300], ['tv', -60, .22, 460], ['pipe', 600, .16, 420], ['rot', 330, 0, 400]],
    out: [['tube', 300, .02, 500], ['sput', 300, .02, 500], ['tv', 300, .03, 300], ['pipe', 320, .5, 500], ['rot', 320, 0, 300]]
  };
  const to = (p, v, tau, t) => { const at = t || ctx.currentTime; p.cancelScheduledValues(at); p.setTargetAtTime(v, at, tau); };

  /* nothing is made before it is wanted. want() asks for a sound and says whether it is there yet; get() cannot wait and makes the rest of it now.
     The asked-for ones come first, then the others in the order they are likely to be needed, a few milliseconds at a time */
  const begin = k => { const [a, ...b] = k.split(' '); return MAKE[a](b.join(' ')); };
  const LATER = ['paper', 'feet', 'open', 'creaks', 'locked', 'boards', 'talk diane dale', 'self', 'kept', 'low', 'ajar', 'thump', 'bolt', 'latch', 'press', 'cloth', 'dry', 'inn', 'let_', 'beats', 'detent', 'dip', 'knocks', 'drip', 'tvoff', 'tvon', 'clock', 'pacing', 'water', 'tap', 'door', 'crash'], SLICE = 5;
  function work(k, end) { let g = G.jobs.get(k); if (!g) G.jobs.set(k, g = begin(k)); for (;;) { const q = g.next(); if (q.done) { G.bank[k] = q.value; G.jobs.delete(k); return true; } if (performance.now() > end) return false; } }
  const get = k => { if (!G.bank[k]) work(k, Infinity); return G.bank[k]; };
  const want = k => { if (!G) return false; if (G.bank[k]) return true; if (!G.asked.includes(k)) G.asked.push(k); if (!warm) warm = setTimeout(slice, 0); return false; };
  const join = () => { aim(.3); if (heard) ear(); };
  function slice() { warm = 0; if (!G) return; const end = performance.now() + SLICE; do { const k = G.asked.length ? G.asked[0] : LATER.find(x => !G.bank[x]); if (k === undefined) return; if ((G.bank[k] || work(k, end)) && k === G.asked[0]) { G.asked.shift(); join(); } } while (performance.now() < end); warm = setTimeout(slice, 8); }
  const filter = (type, hz, q, db) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; if (q) f.Q.value = q; if (db) f.gain.value = db; return f; };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n; };
  /* a loop with its own lowpass, gain and place, started somewhere in the middle */
  function player(buf, out) { const s = ctx.createBufferSource(), f = filter('lowpass', 600), a = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = buf; s.loop = true; a.gain.value = 0; const all = chain(...[s, f, a, p, out].filter(Boolean)); all.pop(); s.start(0, Math.random() * buf.duration); return { s, f, a, p, all, gn: 0, lp: 600, x: 0, want: 0, last: 0 }; }
  function drop(v, sec) { to(v.a.gain, 0, sec / 5); v.s.onended = () => { for (const n of v.all) n.disconnect(); }; v.s.stop(ctx.currentTime + sec); }

  /* plaster, carpet and shut doors: a third of a second, no top to it, and it doesn't die evenly */
  function walls() { const sr = ctx.sampleRate, n = Math.round(.34 * sr), b = ctx.createBuffer(2, n, sr); for (const ch of [0, 1]) { const d = b.getChannelData(ch); let y = 0, z = 0, w = 1, to_ = 1, e = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (!(i % 700)) to_ = rnd(.5, 1.4); w += .002 * (to_ - w); y += pole(1500 - 1100 * i / n, sr) * (Math.random() * 2 - 1 - y); z += pole(110, sr) * (y - z); d[i] = (y - z) * w * Math.exp(-t * 15) * clamp(t / .006) * clamp((n - i) / 900); } for (const [t, g] of [[.0071, .5], [.0127, .4], [.0193, .32], [.031, .22]]) { const o = Math.round((t + ch * .0013) * sr); for (let i = -40; i <= 40; i++) d[o + i] += g * .05 * (1 + Math.cos(Math.PI * i / 41)); } for (let i = 0; i < n; i++) e += d[i] * d[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) d[i] *= e; } return b; }
  const OPEN = 2400, HOUSE = { kitchen: 2400, bathroom: 2400, hallway: 2100, livingroom: 1700, mine: 1500, theirs: 1500, spare: 1500, out: 1200 };
  /* how much of a one-off sound gets to her: less through a door, less with her ear against one */
  const acoustics = (tau = .2) => { houseHz = heard ? 900 : HOUSE[room] || 1900; if (G) to(G.house.frequency, houseHz, tau); };
  function build() {
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }; G = { bank: made[ctx.sampleRate] || (made[ctx.sampleRate] = {}), jobs: new Map(), asked: [], src: {}, near: new Map(), heard: null, self: null, still: g(1), world: g(1), lid: g(1), fx: g(1), mains: g(mains), gate: g(1), rub: null, wet: g(.4), door: g(1), deaf: g(1), mix: g(1), master: g(muted ? 0 : 1) };
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2;
    /* the compressor lets the front of a loud thing past. This does not: straight up to .55, then bending, never over .84 */
    const top = ctx.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .55 ? a : .55 + .29 * Math.tanh((a - .55) / .29)); } top.curve = cv;
    G.muffle = filter('lowpass', OPEN); G.house = filter('lowpass', houseHz, .5); G.room = ctx.createConvolver(); G.room.normalize = false; G.room.buffer = walls(); G.lidf = filter('lowpass', 18000); G.doorf = filter('lowpass', 900);
    chain(G.still, G.muffle, G.world, G.lidf, G.lid, G.mix, lim, g(.7), top, G.master, ctx.destination); G.mains.connect(G.still); chain(G.fx, G.house, G.mix); chain(G.house, G.wet, G.room, G.mix); G.gate.connect(G.door);
    chain(G.door, G.doorf, filter('peaking', 122, 3.5, 7), filter('peaking', 268, 4.5, 6), filter('peaking', 455, 5, 4), G.deaf, G.mix);
    aim(.6); clearInterval(timer); timer = setInterval(odd, 900); if (heard) ear(); clearTimeout(warm); warm = setTimeout(slice, 30);
  }
  function place(v, gn, lp, x, tau) {                      // only what has changed
    const t = ctx.currentTime; if (Math.abs(gn - v.gn) > .002 || (!gn && v.gn)) { v.a.gain.setTargetAtTime(gn, t, tau); v.gn = gn; } if (Math.abs(lp / v.lp - 1) > .02) { v.f.frequency.setTargetAtTime(lp, t, tau); v.lp = lp; } if (v.p && Math.abs(x - v.x) > .01) { v.p.pan.setTargetAtTime(x, t, tau); v.x = x; }
  }
  function aim(tau = .08) {
    if (!G) return; const list = ROOMS[room] || ROOMS.out, hall = room === 'hallway', at = hall ? .5 : look;
    for (const k in G.src) if (!list.some(e => e[0] === k)) place(G.src[k], 0, G.src[k].lp, G.src[k].x, tau);
    for (const [k, x, v, lp] of list) {
      if (!want(k)) continue;                              // it joins in when it is ready
      const n = G.src[k] || (G.src[k] = player(get(k), k === 'tube' || k === 'sput' ? G.mains : G.still)), off = (x - at * 640) / 340, d = 1 / (1 + (off * off) * .55);
      if (k === 'tv' && hall && set.n) place(n, (v + BEHIND.tv[3] * Math.pow(set.n, 1.4) * (.7 + .3 * set.open)) * tvl, lp + (BEHIND.tv[2] - lp) * set.open * set.n, clamp(set.x, -1, 1) * .8, tau);
      else place(n, k === 'rot' ? [0, .16, .42, .7][decay] : v * d * (k === 'tv' ? tvl : k === 'tube' ? [1, .95, .8, .6][decay] : k === 'sput' ? [0, .3, .75, 1.2][decay] : 1), lp, clamp(off, -.85, .85), tau);
    }
  }
  /* the nearest three things behind doors. Each sound is started once and kept while it is wanted */
  function near(list) {
    if (!G || room !== 'hallway') return; const t = ctx.currentTime, had = set.n, m = list ? list.length : 0; set.n = 0; took.fill(-1); for (const v of G.near.values()) v.want = 0;
    for (let i = 0; i < 3; i++) {
      let b = .02; for (let j = 0; j < m; j++) if (BEHIND[list[j].sound] && list[j].near > b && !took.includes(j)) { took[i] = j; b = list[j].near; } if (took[i] < 0) break;
      const e = list[took[i]], n = clamp(e.near), op = clamp(e.open || 0); if (e.sound === 'tv') { if (n > set.n) { set.n = n; set.x = e.x || 0; set.open = op; } continue; }
      const [k, shut, wide, gn] = BEHIND[e.sound], id = k === 'talk' ? 'talk ' + (e.who || 'diane dale') : k; let v = G.near.get(id); if (!v) { if (!want(id) || !running()) continue; G.near.set(id, v = player(get(id), G.still)); }
      if (v.want) continue; v.want = 1; v.last = t; place(v, gn * Math.pow(n, 1.4) * (.7 + .3 * op) * (e.drop ? 1 - .93 * clamp((n - .4) / .3) : 1), shut * (.6 + .4 * n) + (wide - shut) * op, clamp(e.x || 0, -1, 1) * .8, .18);
    }
    for (const v of G.near.values()) if (!v.want) place(v, 0, v.lp, v.x, .25); if (set.n || had) aim(.18);
  }
  const sweep = () => { if (G) for (const [k, v] of G.near) if (!v.want && ctx.currentTime - v.last > 3) { drop(v, .1); G.near.delete(k); } };
  function leave(dest) { if (dest === room) return; near(null); if (heard) { heard = null; ear(); } }
  const hers = () => { G.self = player(get('self'), G.mix); G.self.f.frequency.value = 1500; G.self.a.gain.setTargetAtTime(.34, ctx.currentTime + .1, .6); };
  function ear() {
    if (!G) return; const h = heard, t = ctx.currentTime; acoustics(); to(G.lid.gain, h ? .06 : 1, h ? .14 : .3); if (!h) to(G.gate.gain, 1, .05); to(G.lidf.frequency, h ? 260 : 18000, h ? .12 : .25);
    const key = h && (h.k === 'talk' ? 'talk ' + h.who : h.k), old = G.heard; if (h && old && old.key === key) { if (!G.self && want('self')) hers(); return; }
    if (old) { drop(old, .7); G.heard = null; } if (!h) { if (G.self) { drop(G.self, 1.2); G.self = null; } return; }
    if (!G.self && want('self')) hers();
    if (!want(key)) return; const v = player(get(key), G.gate); v.key = key; v.f.frequency.value = 9000; v.a.gain.setTargetAtTime(h.gn, t + .12, .3); G.heard = v; to(G.doorf.frequency, h.lp, .08);
  }
  const running = () => G && ctx.state === 'running' && !hidden;
  /* never the one it was last time */
  const any = k => { const b = get(k); if (!Array.isArray(b)) return b; if (b.length < 2) return b[0]; let i = Math.random() * (b.length - (k in lastOf ? 1 : 0)) | 0; if (k in lastOf && i >= lastOf[k]) i++; lastOf[k] = i; return b[i]; };
  /* 3 to 8 per cent off, one way or the other, and not the same as this one was the last time */
  const drift = buf => { let r; do r = 1 + (Math.random() < .5 ? -1 : 1) * rnd(.03, .08); while (Math.abs(r - (lastRate.get(buf) || 0)) < .008); lastRate.set(buf, r); return r; };
  function shot(buf, { gain = 1, rate = 1, pan = 0, lp = 2400, bus = 'fx', at = 0 } = {}) {
    if (!running() || !buf) return; const s = ctx.createBufferSource(), a = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = buf; s.playbackRate.value = rate * drift(buf); a.gain.value = gain * rnd(.86, 1.08); if (p) p.pan.value = clamp(pan + rnd(-.03, .03), -1, 1);
    const all = chain(...[s, filter('lowpass', Math.min(2400, lp) * rnd(.9, 1), .5), a, p, G[bus]].filter(Boolean)); all.pop(); s.onended = () => { for (const n of all) n.disconnect(); }; s.start(ctx.currentTime + at); return s;
  }
  /* the house settling: nothing on a timer you could learn */
  function odd() {
    sweep(); if (!running() || !room || performance.now() < hushed) return; const x = r => (r - look * 640) / 340;
    if (room === 'hallway' ? Math.random() < .2 : Math.random() < .05) shot(any('creaks'), { gain: room === 'hallway' ? .8 : .35, rate: rnd(.8, 1.1), pan: x(rnd(0, 640)), lp: room === 'hallway' ? 2400 : 700, bus: 'still' });
    if (room === 'bathroom' && Math.random() < .5) shot(any('drip'), { gain: .8, rate: rnd(.9, 1.1), pan: x(292), bus: 'still' }); else if (room === 'kitchen' && Math.random() < .16) shot(any('drip'), { gain: .5, rate: rnd(.8, 1), pan: x(230), lp: 3000, bus: 'still' });
  }

  function open() { const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false; ctx = new AC(); return true; }
  const sync = () => { if (ctx && ctx.state !== 'closed') { const p = hidden ? ctx.suspend() : ctx.resume(); if (p && p.catch) p.catch(() => {}); } };
  const halt = new AbortController(), on = (el, ev, f) => el.addEventListener(ev, f, { signal: halt.signal });
  if (root.document) { on(document, 'visibilitychange', () => { hidden = !!document.hidden; sync(); }); on(root, 'pagehide', () => { hidden = true; sync(); }); on(root, 'pageshow', () => { hidden = !!document.hidden; sync(); }); }
  const safe = f => (...a) => { try { return f(...a); } catch (e) { console.warn('audio:', e); } };

  const HANDLE = ['open', 'locked', 'ajar', 'bolt'];
  KD.audio = {
    /* called from every tap and key. iOS can take the sound away and hand back a context whose clock has stopped: start another */
    init: safe(() => {
      if (halt.signal.aborted) return;
      if (ctx && ctx.state !== 'closed') { const w = performance.now(), t = ctx.currentTime; if (!stuck || stuck.t !== t) stuck = { w, t }; else if (w - stuck.w > 1500 && !hidden) { try { ctx.close(); } catch (e) { /* gone */ } ctx = G = null; stuck = null; } }
      if (!ctx || ctx.state === 'closed') { if (!open()) return; G = null; }
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); }
      if (!G) build();
    }),
    setMuted: safe(m => { muted = m; if (G) to(G.master.gain, m ? 0 : 1, .03); }),
    setRoom: safe((r, tau = .35) => { leave(r); room = r; aim(tau); acoustics(tau); }), setDecay: safe((d, tau = 1.2) => { decay = d; aim(tau); }), look: safe(x => { if (Math.abs(x - look) < .002) return; look = x; if (room !== 'hallway') aim(.06); }),
    /* everything stops. The voices still work, because that is the point */
    hush: safe(ms => { hushed = performance.now() + ms; if (!G) return; const t = ctx.currentTime; for (const p of [G.still.gain, G.deaf.gain]) { to(p, 0, .012); p.setTargetAtTime(1, t + ms / 1000 + .5, 1.6); } }),
    walk: safe((from, dest, ms, close) => {
      leave(dest); if (!G) { room = dest; return; } const t = ctx.currentTime, sec = ms / 1000, n = close ? 5 : 3; for (let i = 0; i < n; i++) { shot(any('feet'), { gain: rnd(.6, .85), pan: i & 1 ? .16 : -.16, lp: 900, at: .04 + i * sec / n + rnd(0, .03) }); if (close || (i === 1 && Math.random() < .5)) shot(any('creaks'), { gain: .4, pan: i & 1 ? .4 : -.4, lp: 1300, at: .14 + i * sec / n + rnd(0, .1) }); }
      const f = G.muffle.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(320, t, sec * .12); f.setTargetAtTime(OPEN, t + sec * .62, sec * .22); G.world.gain.cancelScheduledValues(t); G.world.gain.setTargetAtTime(1.5, t + sec * .4, sec * .2); G.world.gain.setTargetAtTime(1, t + sec, .4); room = dest; setTimeout(() => { aim(sec * .2); acoustics(); }, ms * .45);
    }),
    /* the words coming up. Nobody has a voice here: now and then, at the start of a word, something no louder than a fingertip on paper */
    blip: safe(() => { if (!running() || !want('paper')) return; const t = ctx.currentTime, gap = t - lastWord; lastWord = t; if (gap < .09 || Math.random() < .55) return; shot(any('paper'), { gain: rnd(.25, .5), lp: rnd(1500, 2200), pan: rnd(-.12, .12) }); }),
    fx: safe(k => {
      if (!G) return; if (k === 'tv') { const n = G.src.tv, t = ctx.currentTime; if (!n || !tvl) return; to(n.a.gain, Math.max(n.gn, 1.5 * tvl), .12); n.a.gain.setTargetAtTime(n.gn, t + 2.5, 1); return; }
      if (k === 'snap') { shot(any('press'), { lp: 700 }); return; } if (k === 'tick') { shot(any('paper'), { gain: .5 }); return; } if (k === 'knock') return KD.audio.knock(); if (HANDLE.includes(k)) return KD.audio.handle(k);
      if (k === 'creak') { shot(any('creaks'), { gain: 1.1, lp: 1500, pan: rnd(-.4, .4) }); shot(any('thump'), { gain: .7, lp: 700, at: rnd(.1, .3) }); return; } if (k === 'step') return KD.audio.step(); if (MAKE[k]) shot(any(k));
    }),
    /* one footfall. board: true for any creak, a number for that board, which always has the same voice. The wood takes a moment to answer */
    step: safe((pan = 0, board) => {
      if (!running() || !want('feet')) return; shot(any('feet'), { gain: rnd(.7, 1), pan: clamp(pan, -1, 1) * .3, lp: rnd(1000, 1700) });
      if ((board || board === 0) && want('boards')) { const n = board === true ? Math.random() * 40 | 0 : Math.abs(board | 0), c = get('boards'); shot(c[n % c.length], { gain: rnd(.75, 1), rate: .84 + .3 * (n * .618 % 1), pan: clamp(pan, -1, 1) * .5, lp: 1900, at: rnd(.07, .22) }); }
    }),
    /* ------------------------------------------------ her hands */
    /* the cloth. v: how fast, heat: how hard she has been at it. Under nothing and it is put away */
    rub: safe((v, heat = 0) => { if (v < 0) { if (G && G.rub) { drop(G.rub.a, .12); drop(G.rub.b, .12); G.rub = null; } return; } if (!running()) return; if (!G.rub) { if (!v || !want('cloth') || !want('dry')) return; G.rub = { a: player(get('cloth'), G.fx), b: player(get('dry'), G.fx) }; } const { a, b } = G.rub, t = ctx.currentTime; v = clamp(v); a.a.gain.setTargetAtTime(Math.pow(v, 1.3) * .95, t, .035); a.f.frequency.setTargetAtTime(600 + 1500 * v, t, .05); a.s.playbackRate.setTargetAtTime(.86 + .22 * v + rnd(-.03, .03), t, .06); b.a.gain.setTargetAtTime(heat * v * .62, t, .04); b.f.frequency.setTargetAtTime(700 + 1300 * heat, t, .06); b.s.playbackRate.setTargetAtTime(.8 + .3 * v + rnd(-.04, .04), t, .06); }),
    /* one notch of the dial */
    detent: safe(() => { if (want('detent')) shot(any('detent'), { gain: rnd(.7, 1), lp: rnd(1500, 2200) }); }),
    /* a breath taken and kept, or let go */
    gulp: safe(on_ => { const k = on_ ? 'inn' : 'let_'; if (want(k)) shot(any(k), { gain: on_ ? .7 : .9, lp: on_ ? 1700 : 1100, bus: 'mix' }); }),
    /* her heart, from the inside. 0 calm .. 1 out of air */
    chest: safe(l => { if (!running() || ctx.currentTime < beat || !want('beats')) return; l = clamp(l); beat = ctx.currentTime + lerp(1.02, .56, l) * rnd(.96, 1.04); shot(any('beats'), { gain: .25 + .75 * l, lp: 300 + 260 * l, bus: 'mix' }); }),
    /* what's behind the door, only while somebody is talking */
    mumble: safe((who, sec) => { if (!G) return; const t = ctx.currentTime, p = G.gate.gain; to(p, who ? 1.25 : 0, .05); if (who) p.setTargetAtTime(0, t + sec, .07); }),
    /* somebody else's weight on a board. 1 a long way off, 3 close */
    floor: safe(n => { const l = clamp(n / 3); if (!want('thump')) return; const pan = rnd(-.5, .5); shot(any('thump'), { gain: .5 + .5 * l, lp: 420 + 700 * l, pan }); if (want('creaks')) shot(any('creaks'), { gain: .25 + .35 * l, lp: 700 + 700 * l, pan, at: rnd(.2, .5) }); }),
    /* the hall light: how much of it there is, and how badly it is holding */
    light: safe((v, rough = 0) => { mains = clamp(v); if (!G) return; const t = ctx.currentTime; G.mains.gain.setTargetAtTime(mains * 2.2, t, .03); const n = G.src.sput; if (n) n.a.gain.setTargetAtTime(Math.max(n.gn, .5 * clamp(rough)), t, .06); }),
    lit: safe(on_ => { const v = on_ ? 1 : 0; if (v === mains) return; mains = v; if (G) to(G.mains.gain, v, v ? .2 : .012); }),
    handle: safe(k => { if (running() && HANDLE.includes(k)) shot(any(k), { gain: k === 'locked' ? .8 : 1, lp: 2400 }); }),
    knock: safe(() => { if (!running()) return; [0, .66, 1.36].forEach((t, i) => shot(any('knocks'), { gain: [.8, .9, .7][i], lp: 1500, at: .02 + t + rnd(0, .04) })); }),
    /* an ear on the wood. door: that door's entry from KD.story.doors, for who is talking and whether somebody stands right behind it */
    listen: safe((sound, on, door) => { if (!on) { if (heard) { heard = null; ear(); } return; } const o = door || {}, [k, , , , lp, gn] = BEHIND[sound] || BEHIND.still; heard = { k, who: o.who || 'diane dale', lp: lp * (1 + 1.6 * clamp(o.open || 0)), gn: gn * (k === 'kept' && o.feet ? 1.7 : 1) * (k === 'tv' ? tvl : 1) }; ear(); }),
    near: safe(near),
    /* the set. 0 and it is off in every room. It makes no click, that is fx('tvoff') */
    tv: safe(v => { v = clamp(+v || 0); if (v === tvl) return; tvl = v; aim(v ? .25 : .03); }),
    /* the game is being put away. A moment to fade, then the whole context goes */
    quit: safe(() => { halt.abort(); clearInterval(timer); clearTimeout(warm); warm = 0; made = {}; heard = null; mains = 1; const c = ctx; if (!c) return; if (G) to(G.master.gain, 0, .02); ctx = G = null; setTimeout(() => { const p = c.state !== 'closed' && c.close(); if (p && p.catch) p.catch(() => {}); }, 120); }),
    state: () => ({ ctx, G, room, decay, tv: tvl, listening: !!heard, fill: (...k) => { k.forEach(want); while (G && G.asked.length) { get(G.asked.shift()); join(); } } })
  };
})();
