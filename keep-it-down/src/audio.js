/* KEEP IT DOWN :: audio.js : everything is synthesised.
   Each room has things in it that make a noise. They sit at a place in the room, so turning your head moves them:
     source -> lowpass (how many walls away) -> gain -> panner -> still -> world -> lid -> mix -> limiter -> ceiling -> master
   `still` is the one tap that shuts the whole house up. Voices and one-off sounds do not go through it.
   `lid` comes down when she puts her ear to a door. What is behind the door has its own way in, through the wood:
     source -> gain -> door (the panel's own resonances) -> deaf -> mix */
(function () {
  const root = globalThis, KD = root.KD, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = KD.clamp;
  let ctx = null, G = null, muted = false, room = null, decay = 0, look = .5, hidden = false, hushed = 0, lastBlip = 0, stuck = null, timer = 0, warm = 0, made = {};
  let tvl = 1, heard = null, lastFoot = -1; const set = { n: 0, x: 0, open: 0 }, took = [-1, -1, -1];   // set: the television as heard from the hallway

  /* everything below is made in pieces: these are generators, and a long f yields now and then so that no one piece holds up the picture */
  const LOW = 22050; function* buffer(sec, f, sr = ctx.sampleRate) { const b = ctx.createBuffer(1, Math.ceil(sec * sr), sr), g = f(b.getChannelData(0), b.length, sr); if (g) yield* g; return b; }
  function* many(list) { const o = []; for (const g of list) { o.push(yield* g); yield; } return o; }
  const level = (d, rms) => { let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; const k = rms / Math.sqrt(s / d.length || 1); for (let i = 0; i < d.length; i++) d[i] *= k; };
  /* a loop: made too long, and the extra is folded over the start so the join has nothing in it */
  function* loop(sec, f, sr = ctx.sampleRate) { const n = Math.ceil(sec * sr), x = Math.ceil(.6 * sr), long = new Float32Array(n + x), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); yield* f(long, n + x, sr); yield; d.set(long.subarray(0, n)); for (let i = 0; i < x; i++) { const k = i / x; d[i] = long[i] * Math.sqrt(k) + long[n + i] * Math.sqrt(1 - k); } return b; };
  const pole = (hz, sr) => 1 - Math.exp(-TAU * hz / sr);
  /* something that rings at hz when it is pushed */
  const ring = (hz, q, sr) => { const w = TAU * hz / sr, r = Math.exp(-w / (2 * q)), a = 2 * r * Math.cos(w), b = -r * r, g = (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * w) + r * r); let y1 = 0, y2 = 0; return x => { const y = g * x + a * y1 + b * y2; y2 = y1; y1 = y; return y; }; };
  /* one knock of one thing on another. parts: [hz, how fast it dies, how much]. soft: attack in seconds. hiss: the touch itself */
  function* strike(d, sr, at, g, parts, soft = .0008, hiss = 0, cut = 3000) {
    const o = Math.round(at * sr); for (const [hz, k, a] of parts) { yield; const m = Math.min(d.length - o, Math.ceil(7 / k * sr)); for (let i = 0; i < m; i++) { const q = i / sr; d[o + i] += Math.sin(TAU * hz * q) * Math.exp(-q * k) * a * g * Math.min(1, q / soft); } }
    if (hiss) { let y = 0; const m = Math.min(d.length - o, Math.ceil(.03 * sr)), c = pole(cut, sr); for (let i = 0; i < m; i++) { const q = i / sr; y += c * (Math.random() * 2 - 1 - y); d[o + i] += y * Math.exp(-q * 260) * hiss * g; } } }
  /* two dry surfaces sticking and slipping. rate(u): slips a second */
  function* slip(d, sr, from, sec, g, rate, wood, env) { const o = Math.round(from * sr), m = Math.min(d.length - o, Math.round(sec * sr)), rs = wood.map(([hz, q]) => ring(hz, q, sr)); let ph = 0, y = 0, w = 1, lo = 0; const cut = pole(230, sr); for (let i = 0; i < m; i++) { if (!(i & 1023)) yield; const u = i / m; ph += rate(u) * w / sr; let x = 0; if (ph >= 1) { ph -= 1; w = rnd(.82, 1.2); x = rnd(.45, 1); } y += .35 * (x - y); let v = 0; for (let j = 0; j < rs.length; j++) v += rs[j](y) * wood[j][2]; lo += cut * (v - lo); d[o + i] += (v - lo) * env(u) * g; } }
  const swell = u => Math.sin(Math.PI * Math.pow(u, .7));
  /* people talking with nothing you could call a word in it: turns, phrases, syllables. The pitch falls through a phrase, and the last one is long.
     folk: [pitch, mouth, loudness, breath]. gap(): how long nobody speaks after a turn */
  function* speech(d, n, sr, folk, gap, laugh = 0) {
    const say = ([, f1, g, br], at, len, f, e = 1) => { const o = Math.round(at * sr), m = Math.min(n - o, Math.round(len * sr)), a = ring(f1 * rnd(.55, 1.05), 3.2, sr), b = ring(f1 * rnd(1.9, 3), 5, sr); let ph = Math.random(), lp = 0; for (let i = 0; i < m; i++) { const t = i / sr, q = (m - i) / sr; ph += f * (1 - .06 * i / m) / sr; if (ph >= 1) ph -= 1; lp += .4 * ((1 - 2 * ph) + (Math.random() * 2 - 1) * br - lp); d[o + i] += (a(lp) * 1.3 + b(lp) * .5 + lp * .16) * g * e * Math.min(1, t / .028, q / .05); } };
    let t = rnd(.1, .5), k = 0; while (t < n / sr) {
      const p = folk[k++ % folk.length], f0 = p[0];
      if (Math.random() < laugh) { for (let i = 0, m = rnd(4, 8) | 0; i < m; i++) { say(p, t, .1, f0 * (1.35 - i * .06), 1 - i * .1); t += rnd(.17, .21); } }
      else if (folk.length > 1 && Math.random() < .2) { say(p, t, rnd(.2, .34), f0 * .9, .6); t += .3; }
      else for (let q = 0, m = rnd(1, 3.4) | 0; q < m; q++) { const c = rnd(3, 9.5) | 0, up = rnd(1.02, 1.2); for (let i = 0; i < c; i++) { yield; const last = i === c - 1, len = last ? rnd(.2, .34) : rnd(.09, .19); say(p, t, len, f0 * (up - .26 * i / c + rnd(-.05, .05)) * (last ? .93 : 1), last ? .7 : rnd(.65, 1)); t += len * rnd(.92, 1.12); } t += rnd(.14, .42); }
      t += gap(); } }
  /* ---------------------------------------------------------------- the house */
  const MAKE = {
    tube: () => loop(5, function* (d, n, sr) {                  // fluorescent: 120 Hz and everything above it, never quite steady
      const m = Math.round(sr / 60), wave = new Float32Array(m); for (let i = 0; i < m; i++) for (let h = 1; h < 15; h++) wave[i] += Math.sin(TAU * 120 * h * i / sr + h * h) / Math.pow(h, h < 4 ? 1.2 : .72) * (h & 1 ? 1 : .6);
      let y = 0, fl = 1, next = 0; const a = pole(5200, sr); for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; if (i > next) { fl = Math.random() < .12 ? rnd(.5, .8) : rnd(.93, 1); next = i + sr * rnd(.02, .22); } const s = Math.tanh(wave[i % m] * 1.4) * fl + (Math.random() - .5) * .16; y += a * (s - y); d[i] = y; }
      level(d, .1); }),
    tv: () => loop(11, function* (d, n, sr) { const p900 = pole(900, sr), p260 = pole(260, sr), p18 = pole(18, sr), p1100 = pole(1100, sr), p420 = pole(420, sr);                   // a crowd, and a man talking over it who never says a word
      let a = 0, b = 0, c = 0, ph = 0, f = 130, syl = 0, amp = 0, want = 0, v1 = 0, v2 = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, w = Math.random() * 2 - 1; a += p900 * (w - a); b += p260 * (a - b); c = (a - b) * (1 + .5 * Math.sin(TAU * t * .18 + 1) + .3 * Math.sin(TAU * t * .54));
        if (i > syl) { const gap = Math.random() < .16; want = gap ? 0 : rnd(.5, 1); f = rnd(105, 165); syl = i + sr * (gap ? rnd(.25, .8) : rnd(.07, .19)); } amp += p18 * (want - amp); ph += f / sr; const sw = (ph % 1) * 2 - 1; v1 += p1100 * (sw - v1); v2 += p420 * (v1 - v2); d[i] = c * 2.4 + (v1 - v2) * amp * 1.5; }
      level(d, .1); }),
    pipe: () => loop(7, function* (d, n, sr) { const p150 = pole(150, sr), p60 = pole(60, sr); let a = 0, b = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; a += p150 * (Math.random() * 2 - 1 - a); b += p60 * (a - b); d[i] = b * 6 + .16 * Math.sin(TAU * 49 * t) * (1 + .4 * Math.sin(TAU * t / 3.5)) + .05 * Math.sin(TAU * 98.4 * t); } level(d, .1); }, LOW),
    rot: () => loop(8, function* (d, n, sr) { const p90 = pole(90, sr); let a = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; a += p90 * (Math.random() * 2 - 1 - a); const k = .7 + .3 * Math.sin(TAU * t / 4); d[i] = Math.tanh((Math.sin(TAU * 41 * t) + .8 * Math.sin(TAU * 43.25 * t) + .3 * Math.sin(TAU * 61.5 * t)) * k * 1.3) + a * 3; } level(d, .12); }, LOW),
    creak: () => buffer(.9, function* (d, n, sr) { const p1500 = pole(1500, sr), p360 = pole(360, sr); let ph = 0, y = 0, z = 0; const f0 = rnd(70, 130); for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const u = i / n; ph += f0 * (1 + .7 * Math.sin(u * 4 + 1) + .1 * Math.random()) / sr; const s = (ph % 1) < .12 ? 1 : 0; y += p1500 * (s - y); z += p360 * (y - z); d[i] = (y - z) * Math.sin(Math.PI * Math.pow(u, .6)) * (.5 + .5 * Math.random()); } level(d, .06); }),
    creaks: () => many([0, 1, 2].map(() => MAKE.creak())),
    step: () => buffer(.28, function* (d, n, sr) { const p210 = pole(210, sr); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; y += p210 * (Math.random() * 2 - 1 - y); d[i] = (Math.sin(TAU * (62 - 60 * t) * t) * .9 + y * 3) * Math.exp(-t * 26) * Math.min(1, t * 600); } level(d, .16); }),
    drip: () => buffer(.2, function* (d, n, sr) { for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; d[i] = Math.sin(TAU * (900 + 1400 * Math.min(1, t * 30)) * t) * Math.exp(-t * 48) * Math.min(1, t * 900); } level(d, .04); }),
    tap: () => buffer(2.4, function* (d, n, sr) { const p4600 = pole(4600, sr), p700 = pole(700, sr); let a = 0, b = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const u = i / n; a += p4600 * (Math.random() * 2 - 1 - a); b += p700 * (a - b); d[i] = (a - b * .7) * Math.min(1, u * 9) * Math.min(1, (1 - u) * 5) * (.85 + .15 * Math.sin(i / sr * 40)); } level(d, .07); }),
    latch: () => buffer(.75, function* (d, n, sr) { const p3400 = pole(3400, sr); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; let e = 0; for (const [a, k] of [[0, .6], [.09, 1], [.16, .5], [.4, 1.1], [.47, .7]]) if (t > a) e += k * Math.exp(-(t - a) * 60); y += p3400 * (Math.random() * 2 - 1 - y); d[i] = (y * 1.5 + Math.sin(TAU * 420 * t) * .4 + Math.sin(TAU * 1130 * t) * .2) * e; } level(d, .06); }),
    door: () => buffer(3.2, function* (d, n, sr) { const p1400 = pole(1400, sr); let a = 0, b = 0, ph = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, u = i / n; a += pole(520 + 260 * Math.sin(t * 2), sr) * (Math.random() * 2 - 1 - a); ph += (90 + 60 * t) / sr; const cr = t < .9 && (ph % 1) < .1 ? .5 * Math.sin(Math.PI * t / .9) : 0; b += p1400 * (cr - b); d[i] = b + a * 1.5 * Math.min(1, Math.max(0, t - .3)) * Math.min(1, (1 - u) * 3) + (t < .05 ? (Math.random() - .5) * Math.exp(-t * 80) : 0); } level(d, .09); }),
    crash: () => buffer(2.6, function* (d, n, sr) { const p300 = pole(300, sr); const p = Array.from({ length: 34 }, () => [Math.random() ** 2 * 1.3 + .05, rnd(1500, 6800), rnd(14, 60), rnd(.2, 1)]); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 255)) yield; const t = i / sr; y += p300 * (Math.random() * 2 - 1 - y); let s = (y * 5 + Math.sin(TAU * 48 * t)) * Math.exp(-t * 7) * 1.4 + (Math.random() - .5) * Math.exp(-t * 11) * 1.2; for (const [a, f, k, g] of p) if (t > a) { const q = t - a; if (q * k < 7) s += Math.sin(TAU * f * q) * Math.exp(-q * k) * g * .55 + (q < .004 ? (Math.random() - .5) * g : 0); } d[i] = Math.tanh(s); } level(d, .17); }),
    crawl: () => buffer(2.6, function* (d, n, sr) { const p1700 = pole(1700, sr), p220 = pole(220, sr); let y = 0, z = 0, e = 0, next = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const u = i / n; if (i > next) { e = rnd(.3, 1); next = i + sr * rnd(.008, .07) * (1 + u); } e *= Math.exp(-90 / sr); const w = (Math.random() * 2 - 1) * e; y += p1700 * (w - y); z += p220 * (y - z); d[i] = (y - z) * (1 - u) + .25 * Math.sin(TAU * (38 + 8 * u) * i / sr) * Math.sin(Math.PI * u); } level(d, .1); }),
    thump: () => buffer(.5, function* (d, n, sr) { for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; d[i] = Math.sin(TAU * (54 - 26 * t) * t) * Math.exp(-t * 10) * Math.min(1, t * 90); } level(d, .2); }),

    /* a foot on carpet with boards under it: the heel, the carpet giving, then the ball of the foot */
    feet: () => many([0, 1, 2, 3, 4, 5, 6].map(v => buffer(.42, function* (d, n, sr) { const p240 = pole(240, sr); const w = 58 + v * 5 % 23, toe = .085 + v * 3 % 7 * .009; yield* strike(d, sr, 0, 1, [[w, 26, .7], [w * 1.93, 34, .6], [w * 3.4, 48, .5], [w * 5.9, 70, .24]], .006); yield* strike(d, sr, toe, .42, [[w * 1.18, 30, 1], [w * 2.3, 44, .6], [w * 4.1, 66, .3]], .009);
      let y = 0, z = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, q = t - toe, e = Math.min(1, t / .012) * Math.exp(-t * 30) + (q > 0 ? .8 * Math.min(1, q / .03) * Math.exp(-q * 22) : 0); y += pole(1100 + v * 90, sr) * ((Math.random() * 2 - 1) * e - y); z += p240 * (y - z); d[i] += (y - z) * 2.1; } level(d, .06); }))),
    /* the boards that talk. Four of them, and each numbered board plays one at a speed of its own */
    boards: () => many([0, 1, 2, 3].map(v => buffer(.62, function* (d, n, sr) { const b = [38, 52, 31, 64][v]; yield* slip(d, sr, .02, .3 + v * .05, 1, u => b * (1 + 1.3 * swell(u)), [[300 + v * 38, 9, 1], [690 + v * 60, 12, .7], [1260 - v * 70, 14, .35]], swell); if (v & 1) yield* slip(d, sr, .44, .15, .5, u => b * (1.7 - u * .6), [[340, 9, 1], [810, 12, .6]], swell); level(d, .034); }))),
    open: () => buffer(1.25, function* (d, n, sr) { const p420 = pole(420, sr); yield* strike(d, sr, 0, .5, [[610, 90, .5], [1480, 130, .4], [2350, 170, .2]], .001, .5); yield* strike(d, sr, .13, 1, [[210, 55, .6], [930, 90, .5], [1890, 120, .3]], .0008, .8); yield* strike(d, sr, .19, .5, [[118, 26, 1], [260, 40, .5]], .004); yield* slip(d, sr, .3, .75, 9, u => 34 + 30 * u, [[380, 8, 1], [880, 11, .6], [1500, 12, .3]], swell); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; y += p420 * (Math.random() * 2 - 1 - y); d[i] += y * .16 * swell(clamp((t - .16) / 1.05)); } level(d, .025); }),
    locked: () => buffer(.55, function* (d, n, sr) { const P = [[150, 42, 1], [335, 58, .7], [720, 85, .36], [1420, 140, .13]]; for (const [t, g] of [[0, .4], [.075, .85], [.15, .55], [.232, 1]]) yield* strike(d, sr, t + rnd(0, .008), g, P, .0015, .35, 1400); level(d, .055); }),
    ajar: () => buffer(1.35, function* (d, n, sr) { yield* strike(d, sr, 0, .32, [[92, 30, .8], [205, 38, .6], [410, 60, .3]], .008, .3, 900); yield* slip(d, sr, .12, 1.05, 16, u => 26 + 46 * Math.sin(Math.PI * u) + 10 * Math.sin(u * 17), [[430, 9, 1], [990, 14, .8], [1720, 16, .45], [2640, 16, .18]], u => swell(u) * (.6 + .4 * Math.sin(u * 11))); level(d, .03); }),
    bolt: () => buffer(.5, function* (d, n, sr) { yield* strike(d, sr, 0, .25, [[1750, 160, .5], [2900, 200, .4]], .0006, .5, 5000); const a = ring(2300, 2, sr), b = ring(3700, 3, sr), m = Math.round(.17 * sr), o = Math.round(.03 * sr); for (let i = 0; i < m; i++) { const u = i / m, x = (Math.random() * 2 - 1) * (.35 + .65 * Math.pow(.5 + .5 * Math.sin(TAU * (95 + 60 * u) * i / sr), 3)) * swell(u); d[o + i] += (a(x) + b(x) * .6) * .5; } const P = [[235, 60, .3], [620, 70, .3], [1660, 95, .4], [2870, 120, .26], [4300, 160, .1]]; yield* strike(d, sr, .205, 1, P, .0006, .8, 5000); yield* strike(d, sr, .236, .3, P, .0006, .4, 4000); level(d, .022); }),
    /* a knuckle on a hollow door, heard from the inside */
    knocks: () => many([0, 1, 2].map(v => buffer(.4, function* (d, n, sr) { const w = 126 + v * 5; yield* strike(d, sr, 0, 1, [[w, 28, .8], [w * 1.93, 36, .75], [w * 3.26, 48, .6], [w * 5.2, 70, .3]], .0014, .45, 1700); level(d, .045); }))),
    tvoff: () => buffer(.6, function* (d, n, sr) { yield* strike(d, sr, 0, .6, [[340, 70, .6], [1250, 120, .5]], .001, .7); yield* strike(d, sr, .06, 1, [[105, 30, .8], [420, 70, .5], [1500, 130, .3]], .001, .7); let y = 0; for (let i = Math.round(.07 * sr); i < n; i++) { const t = i / sr - .07; y += .5 * ((Math.random() < .06 * Math.exp(-t * 5) ? Math.random() * 2 - 1 : 0) - y); d[i] += y * .9 * Math.exp(-t * 7); } level(d, .025); }),
    tvon: () => buffer(.8, function* (d, n, sr) { yield* strike(d, sr, 0, 1, [[105, 26, .8], [420, 70, .5], [1500, 130, .3]], .001, .7); let y = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; y += .3 * (Math.random() * 2 - 1 - y); d[i] += Math.sin(TAU * 60 * t + Math.sin(TAU * 120 * t)) * .5 * Math.exp(-t * 8) * Math.min(1, t * 60) + y * .3 * swell(clamp(t / .8)); } level(d, .022); }),

    /* what is behind the doors. None of these need any top, so they are made at half the rate */
    talk: who => loop(14, function* (d, n, sr) { const a = who.split(' ').map(k => FOLK[k] || FOLK.dale); yield* speech(d, n, sr, a, a.length < 2 ? () => rnd(1.1, 2.8) : () => Math.random() < .2 ? rnd(1.2, 2.2) : rnd(.18, .7), /diane/.test(who) || a.length < 2 ? 0 : .3); level(d, .1); }, LOW),
    low: () => loop(12, function* (d, n, sr) { const p520 = pole(520, sr), p5200 = pole(5200, sr), p2500 = pole(2500, sr); yield* speech(d, n, sr, [[134, 620, 1, .1]], () => rnd(.2, .6)); level(d, .16); let a = 0, b = 0, h = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr; a += p520 * (d[i] - a); const x = Math.tanh((d[i] - a) * 7) * (.72 + .28 * Math.sin(TAU * t / 6)); h += p5200 * (Math.random() * 2 - 1 - h); b += p2500 * (x + h * (.2 + .1 * Math.sin(TAU * t / 4)) - b); d[i] = b; } level(d, .1); }, LOW),
    water: () => loop(7, function* (d, n, sr) { const p14 = pole(14, sr), p3600 = pole(3600, sr), p500 = pole(500, sr); const a = ring(215, 5, sr), b = ring(540, 3, sr); let y = 0, z = 0, e = .5, w = .5, next = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; if (i > next) { w = rnd(.35, 1); next = i + sr * rnd(.03, .16); } e += p14 * (w - e); const x = Math.random() * 2 - 1; y += p3600 * (x - y); z += p500 * (y - z); d[i] = (y - z) * .55 + a(x) * 1.6 * e + b(x) * 1.6 * (1.2 - e); } level(d, .1); }, LOW),
    pacing: () => loop(15, function* (d, n, sr) { const F = [[64, 22, .8], [122, 28, .7], [236, 40, .55], [410, 60, .3]]; let t = .3; while (t < n / sr) { for (let m = rnd(3, 6) | 0; m-- && t < n / sr;) { yield; yield* strike(d, sr, t, rnd(.7, 1), F, .005, .1, 700); if (Math.random() < .16) yield* slip(d, sr, t + .08, .35, 9, u => 40 + 40 * swell(u), [[340, 9, 1], [720, 12, .5]], swell); t += rnd(.56, .7); } t += rnd(.7, 2.4); } level(d, .06); }, LOW),
    /* a room where somebody has stopped moving. A held breath let go, a sleeve */
    kept: () => loop(16, function* (d, n, sr) { const p150 = pole(150, sr), p40 = pole(40, sr), p1100 = pole(1100, sr), p300 = pole(300, sr); let a = 0, b = 0, y = 0, z = 0; const puff = (t, at, len) => t > at && t < at + len ? swell((t - at) / len) : 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, w = Math.random() * 2 - 1; a += p150 * (w - a); b += p40 * (a - b); const e = .5 * puff(t, 2.2, 1.3) + .3 * puff(t, 4.1, 1.5) + .75 * puff(t, 9.7, 1.7) + .7 * Math.abs(Math.sin(t * 31)) * puff(t, 12.6, .5); y += p1100 * (w * e - y); z += p300 * (y - z); d[i] = (a - b) * .5 + (y - z); } yield* strike(d, sr, 7.3, .5, [[180, 40, 1], [420, 60, .6]], .003, .2, 900); level(d, .05); }, LOW),
    /* her own breath, twice in eight seconds, and nine beats under it */
    self: () => loop(8, function* (d, n, sr) { let y = 0, z = 0; const beat = 8 / 9; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const t = i / sr, u = t % 4, w = Math.random() * 2 - 1, inn = u < 1.3 ? swell(u / 1.3) : 0, out = u > 1.6 && u < 3.4 ? swell((u - 1.6) / 1.8) : 0; y += pole(inn ? 1300 : 760, sr) * (w * (inn * .5 + out * .75) - y); z += pole(inn ? 420 : 210, sr) * (y - z); let p = 0; for (const [o, g, f] of [[0, 1, 47], [.27, .6, 58]]) { const q = t % beat - o; if (q > 0) p += (Math.sin(TAU * f * q) + .3 * Math.sin(TAU * f * 2.4 * q)) * Math.exp(-q * 17) * Math.min(1, q / .012) * g; } d[i] = (y - z) * .8 + p * .3; } level(d, .06); }, LOW),
    clock: () => loop(4, function* (d, n, sr) { for (let i = 0; i / 2 + .1 < n / sr; i++) yield* strike(d, sr, i / 2 + .02, i & 1 ? .7 : 1, i & 1 ? [[1450, 190, .5], [2700, 260, .5]] : [[1720, 190, .5], [3150, 260, .5]], .0005, .5, 5000); level(d, .02); }, LOW)
  };
  /* the same voices the lines are typed in, a little lower: they know the walls are thin. [pitch, mouth, loudness, breath] */
  const FOLK = { diane: [190, 640, .72, .16], dale: [80, 520, 1.1, .2], greg: [109, 470, .8, .1] };
  /* a sound behind a door: bank name, lowpass shut, lowpass open, gain beside it, lowpass and gain with an ear on the wood */
  const BEHIND = { talk: ['talk', 420, 2800, .5, 900, .36], tv: ['tv', 440, 4200, .6, 760, .34], low: ['low', 900, 4200, .2, 2100, .2], tap: ['water', 650, 4600, .45, 1300, .32], steps: ['pacing', 300, 1200, .55, 800, .36], still: ['kept', 200, 200, 0, 1100, .22] };
  /* how each of them talks: pitch, length, where the mouth is, how muffled, how loud */
  const VOICE = { diane: [208, .05, 820, 2500, 3000, .15], greg: [118, .055, 480, 1100, 1000, .17], dale: [84, .07, 560, 1300, 1700, .22], me: [232, .036, 760, 2300, 2300, .08], '': [150, .022, 700, 1800, 1300, .07] };
  const voice = k => many([0, 1, 2, 3].map(v => buffer(VOICE[k][1] * (1 + v * .12), (d, n, sr) => {
    const [f0, , f1, f2, cut, g] = VOICE[k], f = f0 * [1, .94, 1.07, .9][v]; let ph = 0, y = 0; const H = Math.min(18, Math.floor(5200 / f)), amp = Array.from({ length: H + 1 }, (_, h) => { const hz = f * h; return h && .35 / h + Math.exp(-(((hz - f1 * [1, .8, 1.2, .9][v]) / 210) ** 2)) * .6 + Math.exp(-(((hz - f2) / 360) ** 2)) * .24; });
    for (let i = 0; i < n; i++) { const t = i / sr, u = i / n; ph += TAU * f * (1 - u * .07) / sr; let s = 0; for (let h = 1; h <= H; h++) s += Math.sin(ph * h) * amp[h]; s += (Math.random() * 2 - 1) * (k === 'dale' ? .34 : k === 'me' ? .3 : .12); y += pole(cut, sr) * (s - y); d[i] = y * Math.min(1, t / .004) * Math.pow(1 - u, .7); }
    level(d, g); })));

  /* what is audible where: [source, x in the room 0..640, gain, lowpass] */
  const ROOMS = {
    kitchen: [['tube', 300, .5, 9000], ['tv', 660, .16, 420], ['pipe', 220, .2, 700], ['rot', 440, 0, 400]],
    hallway: [['tube', 250, .1, 1500], ['tv', 330, .12, 420], ['pipe', 420, .62, 900], ['rot', 240, 0, 400]],
    livingroom: [['tube', -60, .04, 900], ['tv', 560, .95, 7500], ['pipe', 90, .14, 600], ['rot', 262, 0, 400]],
    bathroom: [['tube', 292, .3, 6500], ['tv', -40, .1, 300], ['pipe', 560, .55, 1100], ['rot', 480, 0, 400]],
    mine: [['tube', 40, .03, 520], ['tv', 660, .1, 280], ['pipe', 120, .34, 640], ['rot', 420, 0, 400]],
    theirs: [['clock', 430, .2, 5200], ['tv', 700, .13, 340], ['pipe', 20, .4, 760], ['rot', 260, 0, 400]],
    spare: [['low', 470, .17, 4800], ['tv', -60, .22, 460], ['pipe', 600, .16, 420], ['rot', 330, 0, 400]],
    out: [['tube', 300, .02, 500], ['tv', 300, .03, 300], ['pipe', 320, .5, 500], ['rot', 320, 0, 300]]
  };
  const to = (p, v, tau, t) => { const at = t || ctx.currentTime; p.cancelScheduledValues(at); p.setTargetAtTime(v, at, tau); };

  /* nothing is made before it is wanted. want() asks for a sound and says whether it is there yet; get() cannot wait and makes the rest of it now.
     The asked-for ones come first, then the others in the order they are likely to be needed, a few milliseconds at a time */
  const begin = k => { const [a, ...b] = k.split(' '); return a === 'say' ? voice(b[0] || '') : MAKE[a](b.join(' ')); };
  const LATER = ['say ', 'say diane', 'feet', 'say me', 'creaks', 'step', 'open', 'locked', 'boards', 'say greg', 'say dale', 'talk diane dale', 'self', 'kept', 'low', 'tap', 'ajar', 'bolt', 'latch', 'knocks', 'drip', 'tvoff', 'tvon', 'clock', 'pacing', 'water', 'door', 'thump', 'crawl', 'crash'], SLICE = 5;
  function work(k, end) { let g = G.jobs.get(k); if (!g) G.jobs.set(k, g = begin(k)); for (;;) { const q = g.next(); if (q.done) { G.bank[k] = q.value; G.jobs.delete(k); return true; } if (performance.now() > end) return false; } }
  const get = k => { if (!G.bank[k]) work(k, Infinity); return G.bank[k]; };
  const want = k => { if (G.bank[k]) return true; if (!G.asked.includes(k)) G.asked.push(k); if (!warm) warm = setTimeout(slice, 0); return false; };
  const join = () => { aim(.3); if (heard) ear(); };
  function slice() { warm = 0; if (!G) return; const end = performance.now() + SLICE; do { const k = G.asked.length ? G.asked[0] : LATER.find(x => !G.bank[x]); if (k === undefined) return; if ((G.bank[k] || work(k, end)) && k === G.asked[0]) { G.asked.shift(); join(); } } while (performance.now() < end); warm = setTimeout(slice, 8); }
  const filter = (type, hz, q, db) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; if (q) f.Q.value = q; if (db) f.gain.value = db; return f; };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n; };
  /* a loop with its own lowpass, gain and place, started somewhere in the middle */
  function player(buf, out) { const s = ctx.createBufferSource(), f = filter('lowpass', 600), a = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = buf; s.loop = true; a.gain.value = 0; const all = chain(...[s, f, a, p, out].filter(Boolean)); all.pop(); s.start(0, Math.random() * buf.duration); return { s, f, a, p, all, gn: 0, lp: 600, x: 0, want: 0, last: 0 }; }
  function drop(v, sec) { to(v.a.gain, 0, sec / 5); v.s.onended = () => { for (const n of v.all) n.disconnect(); }; v.s.stop(ctx.currentTime + sec); }

  function build() {
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }; G = { bank: made[ctx.sampleRate] || (made[ctx.sampleRate] = {}), jobs: new Map(), asked: [], src: {}, near: new Map(), heard: null, self: null, still: g(1), world: g(1), lid: g(1), fx: g(1), voice: g(1), door: g(1), deaf: g(1), mix: g(1), master: g(muted ? 0 : 1) };
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2;
    /* the compressor lets the front of a loud thing past. This does not: straight up to .55, then bending, never over .84 */
    const top = ctx.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .55 ? a : .55 + .29 * Math.tanh((a - .55) / .29)); } top.curve = cv;
    G.muffle = filter('lowpass', 16000); G.lidf = filter('lowpass', 18000); G.doorf = filter('lowpass', 900);
    chain(G.still, G.muffle, G.world, G.lidf, G.lid, G.mix, lim, g(.7), top, G.master, ctx.destination); G.fx.connect(G.mix); G.voice.connect(G.mix);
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
      const n = G.src[k] || (G.src[k] = player(get(k), G.still)), off = (x - at * 640) / 340, d = 1 / (1 + (off * off) * .55);
      if (k === 'tv' && hall && set.n) place(n, (v + BEHIND.tv[3] * Math.pow(set.n, 1.4) * (.7 + .3 * set.open)) * tvl, lp + (BEHIND.tv[2] - lp) * set.open * set.n, clamp(set.x, -1, 1) * .8, tau);
      else place(n, k === 'rot' ? [0, .16, .42, .7][decay] : v * d * (k === 'tv' ? tvl : k === 'tube' ? [1, 1, .9, .7][decay] : 1), lp, clamp(off, -.85, .85), tau);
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
    if (!G) return; const h = heard, t = ctx.currentTime; to(G.lid.gain, h ? .06 : 1, h ? .14 : .3); to(G.lidf.frequency, h ? 260 : 18000, h ? .12 : .25);
    const key = h && (h.k === 'talk' ? 'talk ' + h.who : h.k), old = G.heard; if (h && old && old.key === key) { if (!G.self && want('self')) hers(); return; }
    if (old) { drop(old, .7); G.heard = null; } if (!h) { if (G.self) { drop(G.self, 1.2); G.self = null; } return; }
    if (!G.self && want('self')) hers();
    if (!want(key)) return; const v = player(get(key), G.door); v.key = key; v.f.frequency.value = 9000; v.a.gain.setTargetAtTime(h.gn, t + .12, .3); G.heard = v; to(G.doorf.frequency, h.lp, .08);
  }
  const running = () => G && ctx.state === 'running' && !hidden;
  function shot(buf, { gain = 1, rate = 1, pan = 0, lp = 0, bus = 'fx', at = 0 } = {}) {
    if (!running() || !buf) return; const s = ctx.createBufferSource(), a = ctx.createGain(), p = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = buf; s.playbackRate.value = rate; a.gain.value = gain; if (p) p.pan.value = clamp(pan, -1, 1);
    const all = chain(...[s, lp && filter('lowpass', lp), a, p, G[bus]].filter(Boolean)); all.pop(); s.onended = () => { for (const n of all) n.disconnect(); }; s.start(ctx.currentTime + at); return s;
  }
  /* the house settling: nothing on a timer you could learn */
  function odd() {
    sweep(); if (!running() || !room || performance.now() < hushed) return; const x = r => (r - look * 640) / 340;
    if (room === 'hallway' ? Math.random() < .2 : Math.random() < .05) shot(get('creaks')[Math.random() * 3 | 0], { gain: room === 'hallway' ? .8 : .35, rate: rnd(.7, 1.2), pan: x(rnd(0, 640)), lp: room === 'hallway' ? 2400 : 700, bus: 'still' });
    if (room === 'bathroom' && Math.random() < .5) shot(get('drip'), { gain: .8, rate: rnd(.9, 1.1), pan: x(292), bus: 'still' }); else if (room === 'kitchen' && Math.random() < .16) shot(get('drip'), { gain: .5, rate: rnd(.8, 1), pan: x(230), lp: 3000, bus: 'still' });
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
    setRoom: safe((r, tau = .35) => { leave(r); room = r; aim(tau); }), setDecay: safe((d, tau = 1.2) => { decay = d; aim(tau); }), look: safe(x => { if (Math.abs(x - look) < .002) return; look = x; if (room !== 'hallway') aim(.06); }),
    /* everything stops. The voices still work, because that is the point */
    hush: safe(ms => { hushed = performance.now() + ms; if (!G) return; const t = ctx.currentTime; for (const p of [G.still.gain, G.deaf.gain]) { to(p, 0, .012); p.setTargetAtTime(1, t + ms / 1000 + .5, 1.6); } }),
    walk: safe((from, dest, ms, close) => {
      leave(dest); if (!G) { room = dest; return; } const t = ctx.currentTime, sec = ms / 1000, n = close ? 5 : 3; for (let i = 0; i < n; i++) { shot(get('step'), { gain: rnd(.7, .95), rate: rnd(.86, 1.08), pan: i & 1 ? .16 : -.16, lp: 420, at: .04 + i * sec / n }); if (i === 1 || close) shot(get('creaks')[i % 3], { gain: .5, rate: rnd(.8, 1.2), pan: i & 1 ? .4 : -.4, lp: 1500, at: .1 + i * sec / n }); }
      const f = G.muffle.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(320, t, sec * .12); f.setTargetAtTime(16000, t + sec * .62, sec * .22); G.world.gain.cancelScheduledValues(t); G.world.gain.setTargetAtTime(1.5, t + sec * .4, sec * .2); G.world.gain.setTargetAtTime(1, t + sec, .4); room = dest; setTimeout(() => aim(sec * .2), ms * .45);
    }),
    blip: safe((who, ch) => { if (!running()) return; const t = ctx.currentTime; if (t - lastBlip < (who === 'dale' ? .062 : .042)) return; lastBlip = t; const k = VOICE[who] ? who : '', v = ch.toLowerCase().charCodeAt(0); shot(get('say ' + k)[v % 4], { rate: 1 + ((v * 7) % 9 - 4) * .012, bus: 'voice', pan: k === 'me' || !k ? 0 : .04 }); }),
    fx: safe(k => { if (!G) return; if (k === 'tv') { const n = G.src.tv, t = ctx.currentTime; if (!n || !tvl) return; to(n.a.gain, Math.max(n.gn, 1.5 * tvl), .12); n.a.gain.setTargetAtTime(n.gn, t + 2.5, 1); return; } if (k === 'snap') { shot(get('thump')); shot(get('crawl'), { gain: .9 }); return; } if (k === 'tick') { shot(get('say ')[1], { gain: .7, rate: 1.5 }); return; } if (k === 'knock') return KD.audio.knock(); if (HANDLE.includes(k)) return KD.audio.handle(k); if (MAKE[k]) shot(get(k)); }),
    /* one footfall, never the same twice running. board: true for any creak, a number for that board, which is always the same */
    step: safe((pan = 0, board) => {
      if (!running() || !want('feet')) return; const b = get('feet'); let i = Math.random() * (b.length - 1) | 0; if (i >= lastFoot) i++; lastFoot = i; shot(b[i], { gain: rnd(.42, .62), rate: rnd(.9, 1.12), pan: clamp(pan, -1, 1) * .3, lp: rnd(900, 1500) });
      if ((board || board === 0) && want('boards')) { const n = board === true ? Math.random() * 40 | 0 : Math.abs(board | 0), c = get('boards'); shot(c[n % c.length], { gain: rnd(.75, 1), rate: .76 + .5 * (n * .618 % 1), pan: clamp(pan, -1, 1) * .5, lp: 2600, at: rnd(.03, .06) }); }
    }),
    handle: safe(k => { if (running() && HANDLE.includes(k)) shot(get(k), { gain: k === 'locked' ? .8 : 1, rate: rnd(.95, 1.05), lp: k === 'bolt' ? 0 : 5200 }); }),
    knock: safe(() => { if (!running()) return; const b = get('knocks'); [0, .66, 1.36].forEach((t, i) => shot(b[i], { gain: [.8, .9, .7][i], rate: rnd(.97, 1.03), lp: 1900, at: .02 + t + rnd(0, .04) })); }),
    /* an ear on the wood. door: that door's entry from KD.story.doors, for who is talking and whether somebody stands right behind it */
    listen: safe((sound, on, door) => { if (!on) { if (heard) { heard = null; ear(); } return; } const o = door || {}, [k, , , , lp, gn] = BEHIND[sound] || BEHIND.still; heard = { k, who: o.who || 'diane dale', lp: lp * (1 + 1.6 * clamp(o.open || 0)), gn: gn * (k === 'kept' && o.feet ? 1.7 : 1) * (k === 'tv' ? tvl : 1) }; ear(); }),
    near: safe(near),
    /* the set. 0 and it is off in every room. It makes no click, that is fx('tvoff') */
    tv: safe(v => { v = clamp(+v || 0); if (v === tvl) return; tvl = v; aim(v ? .25 : .03); }),
    /* the game is being put away. A moment to fade, then the whole context goes */
    quit: safe(() => { halt.abort(); clearInterval(timer); clearTimeout(warm); warm = 0; made = {}; heard = null; const c = ctx; if (!c) return; if (G) to(G.master.gain, 0, .02); ctx = G = null; setTimeout(() => { const p = c.state !== 'closed' && c.close(); if (p && p.catch) p.catch(() => {}); }, 120); }),
    state: () => ({ ctx, G, room, decay, tv: tvl, listening: !!heard, fill: (...k) => { k.forEach(want); while (G && G.asked.length) { get(G.asked.shift()); join(); } } })
  };
})();
