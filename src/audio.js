/* BAD WINTER :: audio.js
   Everything you hear, synthesised. No files, no worklets.

     bed ----> power --+
     room --> tone ----+--> gullet --> world --+
     fx ---------------+                       |
     blips/clicks ------------------> ui ------+--> mix --> limiter --> clip --> master
     radiator tick -----------------> tick ----+
     ending motif ------------------> fin -----+

   fx('fade_out') muffles `gullet`/`world`/`ui` down to the drone; the tick has its own way out on purpose.
   Persistent params only ever move with setTargetAtTime, which picks up from wherever the
   param is, so overlapping changes never jump. */
(function () {
  const root = typeof globalThis !== 'undefined' ? globalThis : window;
  const BW = root.BW = root.BW || {};

  const XFADE = 1.5;                    // room crossfade, seconds
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const chance = p => Math.random() < p;

  let ctx = null, G = null;             // context; live graph (null until init / after stop)
  let decay = 0, room = null, muted = false;
  let paused = false, hidden = false;   // suspend() was called; page is hidden
  let watching = false, left = false;   // left: quit() was called, and nothing opens a context again
  const halt = new AbortController();
  let dying = null;                     // a stopped graph, still fading
  let bank = null;                      // rendered buffers, kept so a rebuilt context costs almost nothing
  let broken = false;                   // resume() was refused inside a gesture: this context is done for
  let mark = null, lastInit = -1e9;     // context clock against wall clock, to catch one that only claims to run
  const wall = () => root.performance ? root.performance.now() : Date.now();

  /* value at the current decay from a 4-entry table (fractions interpolate) */
  const D = t => { const i = Math.min(2, Math.floor(decay)); return t[i] + (t[i + 1] - t[i]) * (decay - i); };
  const to = (param, v, tau, t) => {
    const at = t === undefined ? ctx.currentTime : t;
    param.cancelScheduledValues(at);
    param.setTargetAtTime(v, at, tau);
  };

  /* ---- groups: own their nodes, timers and children; kill() lets go of all of it ---- */
  function group(parent) {
    const g = { parent, nodes: [], srcs: [], kids: new Set(), loops: [], dead: false };
    if (parent) parent.kids.add(g);
    return g;
  }
  function kill(g) {
    if (!g || g.dead) return;
    g.dead = true;
    g.loops.forEach(l => clearTimeout(l.id));
    [...g.kids].forEach(kill);
    g.srcs.forEach(s => { s.onended = null; try { s.stop(); } catch (e) { /* never started */ } });
    g.nodes.forEach(n => { try { n.disconnect(); } catch (e) { /* already loose */ } });
    g.nodes.length = g.srcs.length = g.loops.length = 0;
    if (g.parent) g.parent.kids.delete(g);
  }
  /* a repeating irregular event: exactly one pending timer, re-armed only after it fires */
  function loop(g, wait, fn, first) {
    const l = { id: 0 };
    l.arm = w => {
      clearTimeout(l.id);
      l.id = setTimeout(() => {
        if (g.dead) return;
        if (running()) fn(ctx.currentTime + .03);
        if (!g.dead) l.arm(running() ? wait() : Math.max(.5, wait()));
      }, Math.max(15, w * 1000));
    };
    l.wait = wait;
    g.loops.push(l);
    if (wantRun()) l.arm(first === undefined ? wait() : first);
  }
  const eachLoop = (g, f) => { g.loops.forEach(f); g.kids.forEach(k => eachLoop(k, f)); };

  const add = (g, n) => { g.nodes.push(n); return n; };
  const wire = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[0]; };
  const gain = (g, v) => { const n = add(g, ctx.createGain()); n.gain.value = v; return n; };
  const filt = (g, type, f, q) => {
    const n = add(g, ctx.createBiquadFilter());
    n.type = type; n.frequency.value = f; if (q !== undefined) n.Q.value = q; return n;
  };
  const pan = (g, v) => {
    if (!ctx.createStereoPanner) return gain(g, 1);
    const n = add(g, ctx.createStereoPanner()); n.pan.value = v; return n;
  };
  const verb = (g, ir) => { const n = add(g, ctx.createConvolver()); n.buffer = ir; return n; };
  const osc = (g, type, f, t) => {
    const n = add(g, ctx.createOscillator());
    n.type = type; n.frequency.value = f; n.start(t || 0); g.srcs.push(n); return n;
  };
  const noise = (g, rate, t) => {
    const n = add(g, ctx.createBufferSource());
    n.buffer = G.noise; n.loop = true; n.playbackRate.value = rate || 1;
    n.start(t || 0, rnd(0, 4)); g.srcs.push(n); return n;
  };
  /* a DC source with an automatable level (older WebKit has no ConstantSourceNode) */
  function steady(g) {
    let n, out, level;
    if (ctx.createConstantSource) {
      n = out = add(g, ctx.createConstantSource()); level = n.offset; level.value = 0;
    } else {
      n = add(g, ctx.createBufferSource()); n.buffer = buffer(.1, 1, d => d.fill(1)); n.loop = true;
      out = gain(g, 0); n.connect(out); level = out.gain;
    }
    n.start(0); g.srcs.push(n);
    return { out, level };
  }
  const lfo = (g, f, depth, param) => { const d = gain(g, depth); wire(osc(g, 'sine', f), d); d.connect(param); return d; };
  /* one-shot bookkeeping: when the last source ends, the whole voice is thrown away */
  const until = (v, t) => {
    v.srcs.forEach(s => s.stop(t));
    v.srcs[0].onended = () => kill(v);
  };
  const env = (param, t, peak, a, d) => {
    param.setValueAtTime(0, t);
    param.linearRampToValueAtTime(peak, t + a);
    param.exponentialRampToValueAtTime(peak * .001, t + a + d);
    param.linearRampToValueAtTime(0, t + a + d + .01);
    return t + a + d + .02;
  };
  function play(parent, buf, dest, t, rate, level) {
    const v = group(parent), s = add(v, ctx.createBufferSource());
    s.buffer = buf; s.playbackRate.value = rate || 1;
    if (level === undefined || level === 1) s.connect(dest); else wire(s, gain(v, level), dest);
    v.srcs.push(s); s.onended = () => kill(v); s.start(t);
  }

  /* ---- rendered buffers ---- */
  function buffer(sec, chans, fn) {
    const sr = ctx.sampleRate, n = Math.max(1, Math.floor(sec * sr)), b = ctx.createBuffer(chans, n, sr);
    for (let c = 0; c < chans; c++) fn(b.getChannelData(c), n, sr, c);
    return b;
  }
  const loudness = (d, rms, peak) => {  // set RMS, but never past `peak`
    let s = 0, p = 1e-9;
    for (let i = 0; i < d.length; i++) { s += d[i] * d[i]; p = Math.max(p, Math.abs(d[i])); }
    const k = Math.min(rms / Math.sqrt(s / d.length + 1e-12), peak / p);
    for (let i = 0; i < d.length; i++) d[i] *= k;
  };

  /* 5s of soft, stereo-uncorrelated brownish-pink noise whose ends are crossfaded to loop clean */
  const makeNoise = () => buffer(5, 2, (d, n, sr) => {
    const x = Math.floor(sr * .25), raw = new Float32Array(n + x);
    let a = 0, b = 0;
    for (let i = 0; i < raw.length; i++) {
      const w = Math.random() * 2 - 1;
      a = a * .985 + w * .12; b = b * .75 + w * .25;
      raw[i] = a + b * .55 + w * .06;
    }
    for (let i = 0; i < n; i++) {
      const k = i / x;
      d[i] = i < x ? raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k) : raw[i];
    }
    loudness(d, .25, 1);
  });

  const makeIR = (sec, pre, fall, dull, taps) => buffer(sec, 2, (d, n, sr, c) => {
    let y = 0;
    for (let i = Math.floor(pre * sr); i < n; i++) {
      const t = i / sr - pre, k = Math.min(1, dull * (1 - .7 * t / sec));
      y += k * ((Math.random() * 2 - 1) - y);
      d[i] = y * Math.exp(-t * fall) * Math.min(1, t / .004) * Math.min(1, (n - i) / (sr * .03));
    }
    taps.forEach((ms, j) => { d[Math.floor((ms + c * 1.7) * sr / 1000)] += (j & 1 ? -.5 : .6) / (1 + j * .4); });
  });

  /* The radiator: a small dull clink of expanding iron, with the wall behind it. */
  const makeTick = v => buffer(.16, 1, (d, n, sr) => {
    const f = [1, 1.013, .985, 1.03, .955][v];
    const parts = [[410, 38, .8], [905, 75, .7], [1480, 120, .45], [2230, 190, .2]];
    const hit = (at, amp) => {
      for (let i = Math.floor(at * sr); i < n; i++) {
        const t = i / sr - at; let s = 0;
        for (const [hz, k, a] of parts) s += a * Math.sin(TAU * hz * f * t) * Math.exp(-t * k);
        d[i] += s * amp * Math.min(1, t / .0012);
      }
    };
    hit(0, 1); hit(.011, .28); hit(.027, .14);
    for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (sr * .02));
    loudness(d, 1, .5);
  });

  const makeClick = () => buffer(.13, 1, (d, n, sr) => {
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; let s = 0;
      for (const [at, a, hz] of [[0, 1, 165], [.048, .6, 122]]) {
        const u = t - at; if (u < 0) continue;
        s += a * Math.min(1, u / .0015) * (Math.sin(TAU * hz * u) * Math.exp(-u * 55) + .9 * Math.sin(TAU * hz * 8.3 * u) * Math.exp(-u * 210) + (Math.random() - .5) * 2.6 * Math.exp(-u * 320));
      }
      y += .45 * (s - y);
      d[i] = Math.round(y * 14) / 14 * Math.min(1, (n - i) / (sr * .02));
    }
    loudness(d, 1, .5);
  });
  const makeHover = () => buffer(.022, 1, (d, n, sr) => {
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      d[i] = (Math.sin(TAU * 1150 * t) + .5 * Math.sin(TAU * 2070 * t)) * Math.exp(-t * 260) * Math.min(1, t / .002) * Math.min(1, (n - i) / (sr * .004));
    }
    loudness(d, 1, .5);
  });

  /* Typewriter voices. Each is computed at a few kHz (sample-and-hold), driven, then snapped to a
     handful of levels, so the crunch is baked in and a blip costs one buffer source at run time.
     kind: 0 vowel, 1 consonant, 2 punctuation. */
  function makeBlip(mara, d, kind) {
    const hold = (mara ? [9000, 7200, 5400, 3900] : [7600, 6400, 5200, 4300])[d];
    const steps = (mara ? [11, 8, 6, 4] : [9, 7, 5, 4])[d];
    const f0 = (mara ? 318 : 186) * [1, .93, .7][kind];
    const dur = (mara ? .040 : .030) * (kind === 2 ? .7 : 1) + d * (mara ? .005 : .002);
    const partial = [];
    for (let h = 1; h <= (mara ? 11 : 9); h++) {
      const hz = f0 * h, bump = (c, w) => Math.exp(-(((hz - c) / w) ** 2));
      partial.push(mara
        ? .22 / h + bump(kind ? 1250 : 1000, 330) * .55 + bump(2350, 380) * .3 - bump(620, 120) * .08  // honk in the nose
        : .5 / h + bump(kind ? 1080 : 820, 300) * .62);              // felt over metal: the body of a key, not a voice
    }
    return buffer(dur, 1, (out, n, sr) => {
      let ph = 0, held = 0, next = 0, y = 0;
      const soft = 1 - Math.exp(-TAU * (mara ? 4200 : 2300) / sr);
      for (let i = 0; i < n; i++) {
        const t = i / sr, u = t / dur;
        ph += TAU * f0 * (1 - u * (.04 + d * .06)) / sr;
        if (i >= next) {
          next += sr / hold;
          const p = ph + d * .55 * Math.sin(ph * 1.414);
          let s = 0;
          for (let h = 0; h < partial.length; h++) s += partial[h] * Math.sin(p * (h + 1));
          if (kind) s += (Math.random() * 2 - 1) * (mara ? .8 : 1.5) * Math.exp(-t * (mara ? 260 : 420));
          s = Math.tanh(s * (.8 + d * .75));
          s *= Math.min(1, t / .002) * Math.exp(-u * (mara ? 2.4 : 4.2));
          if (d === 3 && u > .42 && u < .56) s *= .1;             // the word catching
          held = Math.round(s * steps) / steps;
        }
        y += soft * (held - y);
        out[i] = y * Math.min(1, (n - i) / (sr * .004));
      }
      let m = 0; for (let i = 0; i < n; i++) m += out[i] / n;     // no DC thump
      for (let i = 0; i < n; i++) out[i] -= m * Math.sin(Math.PI * i / n) * Math.PI / 2;
      loudness(out, kind === 2 ? .1 : .19, .6);
    });
  }

  /* The narrator, heard from outside: one pitch, three levels, nothing in it. */
  const makeSelf = () => buffer(.052, 1, (d, n, sr) => {
    let held = 0, next = 0, y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if (i >= next) { next += sr / 3100; held = Math.round((Math.sin(TAU * 148 * t) + .7 * Math.sin(TAU * 740 * t)) * Math.exp(-t * 26) * 1.5) / 3; }
      y += .5 * (held - y); d[i] = y * Math.min(1, t / .002) * Math.min(1, (n - i) / (sr * .005));
    }
    loudness(d, .27, .8);
  });

  /* both of them on the same word: the desk-key one and the nose, an octave and a half down, a few cycles apart. Neither one on top */
  const makeBoth = () => buffer(.17, 1, (d, n, sr) => {
    let held = 0, next = 0, y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      if (i >= next) {
        next += sr / 3300; let s = 0;
        for (const [f0, at, tint] of [[83, 0, 700], [87.6, .021, 1050]]) {
          const u = t - at; if (u < 0) continue; const e = Math.min(1, u / .008) * Math.exp(-u * 21);
          for (let h = 1; h < 13; h++) s += e * Math.sin(TAU * f0 * h * u * (1 - u * .5)) * (.6 / h + .4 * Math.exp(-(((f0 * h - tint * .55) / 190) ** 2)));
        }
        held = Math.round(Math.tanh(s * 1.1) * 7) / 7;
      }
      y += .3 * (held - y); d[i] = y * Math.min(1, (n - i) / (sr * .02));
    }
    loudness(d, .3, .85);
  });

  /* ---- graph ---- */
  function build() {
    const g = group(null);
    G = { g, layer: null, swallowed: false, ended: false, at: 0, lastBlip: -9, lastHover: -9, tickOn: false, tickNext: 0, tickOff: 0 };
    G.armed = wantRun();
    if (!bank || bank.rate !== ctx.sampleRate) {
      bank = {
        rate: ctx.sampleRate,
        noise: makeNoise(),
        tile: makeIR(.55, .004, 11, .75, [7, 11, 17, 23, 31]),
        cold: makeIR(2.6, .028, 2.1, .3, [41, 67, 103]),
        ticks: [0, 1, 2, 3, 4].map(makeTick),
        self: makeSelf(), both: makeBoth(), clickBuf: makeClick(), hoverBuf: makeHover(),
        blips: [0, 1].map(m => [0, 1, 2, 3].map(d => [0, 1, 2].map(k => makeBlip(m, d, k)))),
      };
    }
    Object.assign(G, bank);

    G.master = gain(g, muted ? 0 : 1);
    const clip = add(g, ctx.createWaveShaper());
    clip.curve = new Float32Array([-.89, 0, .89]);                // hard ceiling at -1dBFS, straight below it
    const lim = add(g, ctx.createDynamicsCompressor());
    lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 14;
    lim.attack.value = .003; lim.release.value = .18;
    G.mix = gain(g, 1);
    wire(G.mix, lim, gain(g, .53), clip, G.master, ctx.destination);   // .53 undoes the limiter's built-in makeup gain

    G.world = gain(g, 1);
    G.gullet = filt(g, 'lowpass', 16000, .3);
    wire(G.gullet, G.world, G.mix);
    G.still = gain(g, 1); G.still.connect(G.gullet);              // everything that hums goes through here, so it can all stop at once
    G.tone = filt(g, 'lowpass', 9000, .3); G.tone.connect(G.still);
    G.fx = gain(g, 1); G.fx.connect(G.gullet);
    G.ui = gain(g, 1); G.ui.connect(G.mix);
    G.pulse = gain(g, 1); G.pulseLp = filt(g, 'lowpass', 300, .5); wire(G.pulse, G.pulseLp, G.fx);
    G.narr = gain(g, .46); G.narr.connect(G.ui);
    G.mara = gain(g, .42); G.mara.connect(G.ui);
    G.tick = gain(g, 0); G.tickStill = gain(g, 1); wire(G.tick, G.tickStill, G.mix);
    G.fin = gain(g, 1); G.fin.connect(G.mix);

    /* bed: two mistuned mains hums either side of the head, a low fifth, and a sour partial that decay lets in */
    G.power = gain(g, 1); G.power.connect(G.still);
    const bed = G.bed = { out: gain(g, 0), lp: filt(g, 'lowpass', 190, .6), voices: [] };
    wire(bed.lp, bed.out, G.power);
    bed.cents = steady(g);                                        // one detune for the whole hum
    [['sawtooth', 55, .30, -1], ['sawtooth', 55, .30, 1], ['triangle', 82.1, .22, 0], ['sawtooth', 58.6, 0, .6], ['sine', 110, .16, -.3]]
      .forEach(([type, f, a, side]) => {
        const o = osc(g, type, f), v = gain(g, a), p = pan(g, 0);
        wire(o, v, p, bed.lp); bed.cents.out.connect(o.detune);
        bed.voices.push({ o, v, p, side });
      });
    /* the same hum one storey up: 220-440Hz behind its own low-pass, so a phone speaker has something to move */
    bed.upLp = filt(g, 'lowpass', 520, .5); bed.up = gain(g, .8); wire(bed.upLp, bed.up, bed.out);
    [['sawtooth', 220, .34, -.5], ['sawtooth', 220.9, .34, .5], ['triangle', 330.4, .30, .2], ['triangle', 311.1, 0, -.7], ['sine', 440.6, .14, .1]]
      .forEach(([type, f, a, side]) => {
        const o = osc(g, type, f), v = gain(g, a), p = pan(g, 0);
        wire(o, v, p, bed.upLp); bed.cents.out.connect(o.detune);
        bed.voices.push({ o, v, p, side });
      });
    bed.sway = lfo(g, .071, 4, bed.cents.level);
    bed.swayRate = g.srcs[g.srcs.length - 1].frequency;
    bed.drift = lfo(g, .043, 18, bed.lp.frequency);
    bed.air = gain(g, .05); bed.airLp = filt(g, 'lowpass', 620, .3);
    const airHp = filt(g, 'highpass', 90, .3);
    wire(noise(g, 1), airHp, bed.airLp, bed.air, G.power);
    bed.breath = lfo(g, .11, .008, bed.air.gain);

    applyDecay(.01);
    to(bed.out.gain, D(BED), 1.2);                                // the building fades up, it does not switch on
    loop(g, tickWait, tickFire, .2);
    if (room) enter(room);
    if (sunk) sink(.3);
  }

  /* ---- decay ---- */
  let wear = 0;                                                  // later winters hum a little lower
  const CENTS = () => D([0, -90, -230, -430]) - 45 * Math.min(wear, 2);
  const BED = [.092, .102, .115, .132];
  function applyDecay(tau) {
    const b = G.bed;
    to(b.out.gain, D(BED), tau);
    to(b.lp.frequency, D([185, 170, 152, 138]), tau);
    to(b.cents.level, CENTS(), tau);             // ~55 -> 52 -> 48 -> 43Hz
    const spread = D([4, 11, 21, 36]), wide = D([.2, .45, .7, .95]);
    b.voices.forEach(v => { to(v.o.detune, v.side * spread, tau); to(v.p.pan || v.p.gain, v.p.pan ? v.side * wide : 1, tau); });
    to(b.voices[3].v.gain, D([0, .05, .16, .30]), tau);
    to(b.voices[8].v.gain, D([0, .10, .24, .40]), tau);          // a minor second under the fifth: it sours as she does
    to(b.voices[7].v.gain, D([.30, .26, .18, .12]), tau);
    to(b.upLp.frequency, D([520, 470, 430, 400]), tau);
    to(b.sway.gain, D([4, 11, 26, 52]), tau);
    to(b.swayRate, D([.071, .085, .11, .147]), tau);
    to(b.drift.gain, D([14, 20, 28, 38]), tau);
    to(b.air.gain, D([.036, .042, .05, .06]), tau);
    to(b.airLp.frequency, D([620, 500, 380, 270]), tau);
    to(b.up.gain, D([.53, .42, .31, .20]), tau);
    to(b.breath.gain, D([.006, .011, .018, .028]), tau);
    to(G.tone.frequency, D([9000, 5600, 3600, 2300]), tau);       // rooms heard through wetter and wetter plaster
    if (G.sub) under(tau);
  }

  /* the mirror: the same hum an octave down and nearly twice the weight, with the air let out of it */
  function under(tau) {
    const b = G.bed;
    to(b.out.gain, .2, tau); to(b.lp.frequency, 120, tau); to(b.cents.level, -1150, tau);
    to(b.up.gain, .6, tau); to(b.upLp.frequency, 330, tau); to(b.air.gain, .008, tau); to(b.sway.gain, 14, tau);
  }

  /* ---- radiator tick ---- */
  const tickNeeded = () => room === 'bedroom' || G.swallowed || G.ended;
  /* wakes just ahead of each tick and places it in audio time, so timer jitter is never heard */
  const tickWait = () => G.tickOn ? Math.max(.02, G.tickNext - ctx.currentTime - .12) : .25;
  function tickFire() {
    const now = ctx.currentTime;
    if (!tickNeeded() && now > G.tickOff) { G.tickOn = false; return; }
    if (!G.tickOn) { G.tickOn = true; G.tickNext = now + .15; }
    if (G.tickNext > now + .25) return;                           // woke early (after a resume): wait for it
    const t = Math.max(now + .02, G.tickNext);
    const v = Math.floor(rnd(0, 5)), beat = D([1.08, 1.12, 1.19, 1.3]);
    play(G.g, G.ticks[v], G.tick, t, D([1, .97, .93, .88]), rnd(.78, 1));
    if (chance(D([.03, .05, .08, .12]))) play(G.g, G.ticks[(v + 2) % 5], G.tick, t + rnd(.13, .2), .9, .35);
    const loose = D([.03, .045, .065, .09]);
    G.tickNext = t + beat * (1 + rnd(-loose, loose)) + (chance(.06) ? rnd(.12, .3) : 0);
  }
  function aimTick(tau) {
    const on = tickNeeded();
    if (!on) G.tickOff = ctx.currentTime + XFADE;
    to(G.tick.gain, on ? (G.swallowed || G.ended ? .50 : .40) : 0, tau);
  }

  /* ---- small sounds shared by rooms ---- */
  function drip(L, dest, t, level, hz) {
    const v = group(L), o = osc(v, 'sine', hz, t), a = gain(v, 0);
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hz * 1.75, t + .055);
    const end = env(a.gain, t, level, .004, .11);
    wire(o, a, dest);
    until(v, end);
  }
  function thud(L, dest, t, level, hz, len, grit) {
    const v = group(L), o = osc(v, 'sine', hz, t), a = gain(v, 0), n = noise(v, .7, t), f = filt(v, 'lowpass', hz * 4, .5), b = gain(v, 0);
    o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * .58, t + len * .7);
    env(a.gain, t, level, .009, len); env(b.gain, t, level * grit, .006, len * .45);
    wire(o, a, dest); wire(n, f, b, dest);
    until(v, t + len + .05);
  }
  function bulb(L, dest, level) {
    const a = gain(L, level), f = filt(L, 'bandpass', 1500, .8);
    wire(osc(L, 'sawtooth', 100), f, a); wire(osc(L, 'square', 100.4), f); a.connect(dest);
    lfo(L, .31, level * .25, a.gain); lfo(L, 7.3, level * .12, a.gain);
  }

  /* ---- where things are: a source sits at x (0..1 across the painted room) and is heard from wherever the camera is ---- */
  let ear = .5;
  function place(L, x, dest, near = 1.3, far = .55) {
    const a = gain(L, 1), p = pan(L, 0); wire(a, p, dest); (L.places = L.places || []).push({ a, p, x, near, far }); return a;
  }
  function aim(L, tau) {
    (L.places || []).forEach(q => { const d = clampTo(q.x - ear, -.5, .5) * 2; to(q.a.gain, q.near + (q.far - q.near) * Math.abs(d), tau); if (q.p.pan) to(q.p.pan, d * .75, tau); });
  }
  const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
  /* radiator: a thin hiss that swells, and a tick of cooling iron */
  function hiss(L, dest, level) {
    const a = gain(L, level); wire(noise(L, 1), filt(L, 'bandpass', 2600, .7), a, dest); lfo(L, .13, level * .45, a.gain);
    loop(L, () => rnd(1.6, 5.5), t => { play(L, G.ticks[Math.floor(rnd(0, 5))], dest, t, rnd(.9, 1.1), level * 3.2); if (chance(.3)) play(L, G.ticks[1], dest, t + rnd(.14, .3), .95, level * 2); }, 2);
  }

  /* ---- rooms: each fills layer L; mains-powered things go through L.elec so a flicker takes them too ---- */
  const ROOMS = {
    kitchen(L) {                                                 // fridge hard left, tap in the middle, the hall radiator through the doorway on the right
      const cold = place(L, .06, L.elec, 1.5, .4), tap = place(L, .46, L.out); hiss(L, place(L, .95, L.out, 1.6, .25), .046);
      const f = filt(L, 'lowpass', 330, .8), comp = gain(L, .042), sag = D([1, .98, .94, .88]);
      wire(osc(L, 'sawtooth', 49.6 * sag), f, comp, cold);
      wire(osc(L, 'triangle', 99.7 * sag), f); wire(osc(L, 'triangle', 148.2 * sag), f);
      const rattle = lfo(L, 6.1, .004 + decay * .003, comp.gain);
      let on = true;                                              // starts mid-cycle, as fridges do
      loop(L, () => on ? rnd(14, 24) : rnd(8, 15), t => {
        on = !on;
        to(comp.gain, on ? .042 : 0, on ? .5 : .16, t); to(rattle.gain, on ? .004 + decay * .003 : 0, .2, t);
        thud(L, cold, t, on ? .10 : .13, on ? 74 : 62, .22, .8);
      }, rnd(7, 13));
      loop(L, () => rnd(1.9, 6.2), t => {
        const hz = D([640, 590, 500, 390]) * rnd(.93, 1.08);
        drip(L, tap, t, rnd(.05, .085), hz);
        if (chance(.22)) drip(L, tap, t + rnd(.16, .3), .035, hz * 1.12);
      }, 1.4);
    },
    hallway(L) {
      const door = place(L, .08, L.out, 1.3, .7); hiss(L, place(L, .56, L.out, 1.4, .3), .032);
      const f = filt(L, 'bandpass', 330, 1.6), a = gain(L, .30), w = filt(L, 'bandpass', 640, 14), b = gain(L, .16);
      const n = noise(L, .9);
      wire(n, f, a, door); wire(n, w, b, door);
      lfo(L, .083, 95, f.frequency); lfo(L, .19, .11, a.gain); lfo(L, .061, .10, a.gain);
      lfo(L, .047, 120, w.frequency); lfo(L, .137, .11, b.gain);
      bulb(L, L.elec, .012);
      loop(L, () => rnd(9, 22), t => thud(L, door, t, .06, 88, .16, 1.4));   // the draught leaning on the door
    },
    bathroom(L) {
      const wet = verb(L, G.tile), bus = gain(L, 1);
      wire(bus, wet, gain(L, .9), L.out); wire(bus, gain(L, .6), place(L, .26, L.out));
      wire(noise(L, .8), filt(L, 'bandpass', 420, .7), gain(L, .055), L.out);
      loop(L, () => rnd(.9, D([4.6, 3.9, 3.2, 2.6])), t => {
        const hz = rnd(480, 900) * D([1, .93, .82, .68]);
        drip(L, bus, t, rnd(.05, .10), hz);
        if (chance(.18)) drip(L, bus, t + rnd(.1, .22), .04, hz * .8);
      }, .8);
      loop(L, () => rnd(13, 29), t => {                           // pipes
        const v = group(L), len = rnd(1.8, 3.4), hz = rnd(62, 84) * D([1, .95, .88, .78]);
        const o = osc(v, 'sawtooth', hz, t), a = gain(v, 0);
        o.frequency.setValueAtTime(hz, t);
        o.frequency.linearRampToValueAtTime(hz * 1.13, t + len * .4);
        o.frequency.linearRampToValueAtTime(hz * .86, t + len);
        lfo(v, rnd(4, 7), 14, o.detune);
        [[225, 9, 1], [370, 11, .6]].forEach(([fq, q, k]) => wire(o, filt(v, 'bandpass', fq, q), gain(v, k), a));
        a.gain.setValueAtTime(0, t);
        a.gain.linearRampToValueAtTime(D([.10, .12, .14, .16]), t + len * .35);
        a.gain.linearRampToValueAtTime(0, t + len);
        a.connect(bus);
        until(v, t + len + .02);
      }, rnd(6, 12));
    },
    bedroom(L) {
      wire(noise(L, .7), filt(L, 'bandpass', 780, .9), gain(L, .024), L.out);    // water in the radiator
      loop(L, () => rnd(17, 40), t => {                           // a car, streets away
        const v = group(L), n = noise(v, .8, t), f = filt(v, 'lowpass', 140, .4), a = gain(v, 0), p = pan(v, 0), len = rnd(6, 9);
        const side = chance(.5) ? 1 : -1;
        f.frequency.setValueAtTime(140, t); f.frequency.linearRampToValueAtTime(520, t + len * .5); f.frequency.linearRampToValueAtTime(120, t + len);
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.10, t + len * .5); a.gain.linearRampToValueAtTime(0, t + len);
        if (p.pan) { p.pan.setValueAtTime(-.7 * side, t); p.pan.linearRampToValueAtTime(.7 * side, t + len); }
        wire(n, f, a, p, L.out);
        until(v, t + len + .02);
      }, rnd(8, 16));
    },
    livingroom(L) {
      /* heater */
      const h = filt(L, 'lowpass', 260, .5);
      wire(osc(L, 'triangle', 100), gain(L, .07), h); wire(osc(L, 'sawtooth', 50.3), gain(L, .035), h);
      wire(noise(L, .6), gain(L, .16), h); h.connect(L.elec);
      /* TV through a wall: buzz + breath into two wandering formants, gated like speech. Never a word. */
      const o = osc(L, 'sawtooth', 118), src = gain(L, 1), a = gain(L, 0), wall = filt(L, 'lowpass', 1050, .5);
      const f1 = filt(L, 'bandpass', 420, 5), f2 = filt(L, 'bandpass', 1050, 6);
      wire(o, gain(L, .5), src); wire(noise(L, 1), gain(L, .5), src);
      wire(src, f1, a); wire(src, f2, gain(L, .5), a); wire(a, wall, place(L, .09, L.elec, 1.35, .6));
      let left = 0, pitch = 118, gap = .2;
      loop(L, () => gap, t => {
        const slow = D([1, 1.12, 1.35, 1.75]);
        if (left-- <= 0) {
          to(a.gain, 0, .07, t);
          left = Math.floor(rnd(4, 15)); gap = rnd(.35, 1.7) * slow;
          pitch = (chance(.5) ? 108 : 171) * D([1, .96, .88, .76]);    // two people who never stop
          return;
        }
        gap = rnd(.09, .24) * slow;
        to(a.gain, chance(.16) ? .02 : rnd(.10, .21), .022 * slow, t);
        to(f1.frequency, rnd(270, 680), .03 * slow, t); to(f2.frequency, rnd(800, 1700), .035 * slow, t);
        to(o.frequency, pitch * rnd(.88, 1.17) * (left < 3 ? .88 : 1), .05 * slow, t);
      }, .3);
    },
    stairwell(L) {
      const wet = verb(L, G.cold), bus = gain(L, 1);
      wire(bus, wet, gain(L, 1.1), L.out); wire(bus, gain(L, .35), L.out);
      const f = filt(L, 'bandpass', 210, .8), a = gain(L, .16);
      wire(noise(L, .55), f, a); a.connect(L.out); wire(a, gain(L, .35), bus);
      lfo(L, .053, 60, f.frequency); lfo(L, .09, .05, a.gain);
      bulb(L, place(L, .25, L.elec, 1.4, .5), .014); hiss(L, place(L, .32, L.out, 1.3, .35), .022);
      loop(L, () => rnd(11, 28), t => {                           // somebody else's door, floors down
        thud(L, bus, t, rnd(.16, .24), rnd(58, 70), .3, .9);
        if (chance(.4)) thud(L, bus, t + rnd(.2, .5), .08, 95, .14, 1.2);
      }, rnd(4, 9));
    },
  };
  const LEVEL = { kitchen: 1, hallway: .8, bathroom: .9, bedroom: 1, livingroom: .6, stairwell: .9 };

  function enter(name) {
    const old = G.layer;
    G.layer = null;
    if (old) {
      old.loops.forEach(l => clearTimeout(l.id)); old.loops.length = 0;   // its events stop now; its sound fades
      to(old.out.gain, 0, XFADE / 4);
      setTimeout(() => kill(old), XFADE * 1000 + 200);
    }
    if (ROOMS[name]) {
      const L = group(G.g);
      L.out = gain(L, 0); L.elec = gain(L, 1);
      wire(L.elec, L.out, G.tone);
      ROOMS[name](L); aim(L, .01);
      to(L.out.gain, LEVEL[name], XFADE / 4);
      G.layer = L;
    }
    aimTick(XFADE / 4);
  }

  function calm(sec, back) {
    const t = ctx.currentTime;
    for (const p of [G.still.gain, G.tickStill.gain]) { p.cancelScheduledValues(t); p.setTargetAtTime(0, t, .035); p.setTargetAtTime(1, t + sec, back); }
  }

  /* ---- fade_out and back ---- */
  function swallow(tau) {
    G.swallowed = true; G.at = ctx.currentTime;
    to(G.gullet.frequency, 420, tau); to(G.world.gain, .45, tau * 1.15);
    to(G.ui.gain, .1, tau);
    aimTick(tau * .8);
  }
  function release() {
    if (!G.swallowed && !G.ended) return;
    kill(G.motif); G.motif = null;
    G.swallowed = G.ended = false;
    to(G.gullet.frequency, 16000, .7); to(G.world.gain, 1, .5); to(G.ui.gain, 1, .05);
    aimTick(.5);
  }
  /* The story moving on brings the world back, but not calls that belong to the fading scene itself. */
  const movedOn = sec => (G.swallowed || G.ended) && ctx.currentTime - G.at > sec;

  /* ---- lifecycle ---- */
  const wantRun = () => !!G && !paused && !hidden;
  const running = () => wantRun() && ctx.state === 'running';
  /* resuming is asynchronous: let the tap that woke the context still make its click, but never queue a pile */
  const ready = () => running() || (wantRun() && wall() - lastInit < 400 && G.g.kids.size < 4);
  function sync() {
    if (!ctx) return;
    const run = wantRun();
    if (G && run !== G.armed) {
      G.armed = run;
      eachLoop(G.g, l => { clearTimeout(l.id); if (run) l.arm(l.wait()); });
    }
    mark = null;
    if (ctx.state === 'closed') return;                           // the next init() replaces it
    const p = run ? ctx.resume() : ctx.suspend();                 // unconditional: `state` lags behind requests
    if (p && p.catch) p.catch(() => {});                          // outside a gesture a refusal means nothing
  }

  /* iOS takes the audio away for calls, Siri, the lock screen and app switches ('interrupted'), and does not
     always give it back: resume() may be refused, hang, or leave a 'running' context whose clock is frozen.
     init() is called on every tap, so any of those costs at most a few taps of silence. */
  function dead() {
    if (broken || ctx.state === 'closed') return true;
    const w = wall(), t = ctx.currentTime;
    if (!mark || t !== mark.t) { mark = { w, t, taps: 0 }; return false; }
    if (w - mark.w < 700 * (mark.taps + 1)) return false;
    return ++mark.taps >= 2;
  }
  function unlock() {
    const c = ctx, p = c.resume && c.resume();
    if (p && p.catch) p.catch(() => { if (c === ctx && c.state !== 'running') broken = true; });
    const s = c.createBufferSource();                             // iOS only opens the output for a source started in the gesture
    s.buffer = c.createBuffer(1, 1, c.sampleRate);
    s.onended = () => s.disconnect();
    s.connect(c.destination); s.start(0);
  }
  function open() {
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC(); broken = false; mark = null;
    return true;
  }
  function discard() {
    const was = G && { ended: G.ended, swallowed: G.swallowed }, old = ctx;
    if (dying) { clearTimeout(dying.id); kill(dying.g); dying = null; }
    if (G) { kill(G.g); G = null; }
    ctx = null;
    try { const p = old.state !== 'closed' && old.close && old.close(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* gone */ }
    return was;
  }
  function watch() {
    if (watching || typeof document === 'undefined' || !document.addEventListener) return;
    watching = true;
    const look = away => () => { hidden = away || !!document.hidden; sync(); };
    const o = { signal: halt.signal };
    document.addEventListener('visibilitychange', look(false), o);
    if (root.addEventListener) {
      root.addEventListener('pagehide', look(true), o);
      root.addEventListener('pageshow', look(false), o);          // including back out of the page cache
    }
  }
  /* a sound that fails is a sound that isn't there; it must never take the story down with it */
  const safe = f => function (...a) { try { return f(...a); } catch (e) { if (root.console) root.console.warn('audio:', e); } };

  const FX = {
    flicker() {
      const now = ctx.currentTime + .01, sag = G.bed.cents.level, home = CENTS();
      let t = now;
      const steps = [];
      for (let i = 0, n = 3 + Math.round(decay / 1.5); i < n; i++) {
        steps.push([t, rnd(.02, .12)]); t += rnd(.05, .16);
        steps.push([t, i === n - 1 ? 1 : rnd(.45, .9)]); t += rnd(.03, .11);
      }
      [G.power.gain, G.layer && G.layer.elec.gain].forEach(p => {
        if (!p) return;
        p.cancelScheduledValues(now);
        steps.forEach(([at, v], i) => p.setTargetAtTime(v, at, i === steps.length - 1 ? .12 : .007));
      });
      sag.cancelScheduledValues(now);
      sag.setTargetAtTime(home - 320, now, .05); sag.setTargetAtTime(home, t, .35);
      /* arcing: dull spit exactly in the gaps */
      const v = group(G.g), f = filt(v, 'bandpass', 900, .9), a = gain(v, 0);
      wire(noise(v, 1.6, now), f, a, G.fx); wire(osc(v, 'square', 100, now), gain(v, .25), f);
      steps.forEach(([at, lv]) => a.gain.setTargetAtTime(lv < .2 ? .16 : .015, at, .005));
      a.gain.setTargetAtTime(0, t, .02);
      until(v, t + .2);
    },
    micro_shake() {
      const t = ctx.currentTime + .01;
      thud(G.g, G.fx, t, .42, 74, .42, .5);
      thud(G.g, G.fx, t + .13, .16, 58, .3, .5);
      const v = group(G.g), n = noise(v, .8, t), f = filt(v, 'bandpass', 520, 2.2), a = gain(v, 0), j = gain(v, 1);
      f.frequency.setValueAtTime(560, t); f.frequency.linearRampToValueAtTime(260, t + .8);
      a.gain.setValueAtTime(0, t + .06); a.gain.linearRampToValueAtTime(.30, t + .22); a.gain.linearRampToValueAtTime(0, t + .8);
      lfo(v, 23, .45, j.gain); lfo(v, 9.7, .3, j.gain);           // furniture feet, not a whoosh
      wire(n, f, j, a, G.fx);
      until(v, t + .82);
    },
    fade_out() { swallow(1.1); },
    /* a bell phone in a hall: two gongs and a clapper, twice, through a doorway */
    ring() {
      const t0 = ctx.currentTime + .01, v = group(G.g), lp = filt(v, 'lowpass', D([3000, 2600, 2100, 1700]), .5), a = gain(v, 0), h = gain(v, .5);
      wire(osc(v, 'square', 21, t0), gain(v, .5), h.gain); wire(h, lp, a, G.fx);
      [[1046, .30], [1318, .24], [2790, .10], [3480, .06]].forEach(([hz, k]) => wire(osc(v, 'sine', hz, t0), gain(v, k), h));
      for (const t of [t0, t0 + .62]) { a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.2, t + .012); a.gain.setValueAtTime(.2, t + .40); a.gain.exponentialRampToValueAtTime(.0008, t + .60); }
      a.gain.linearRampToValueAtTime(0, t0 + 1.24); until(v, t0 + 1.26);
    },
    /* water hammer in an old radiator */
    bang() {
      const t = ctx.currentTime + .01; [0, .17, .31, .52, .66, .78].forEach((d, i) => {
        const at = t + d + rnd(0, .02), k = [.30, .2, .26, .16, .22, .12][i]; thud(G.g, G.fx, at, k * .8, 150 - i * 6, .16, .5);
        const v = group(G.g), a = gain(v, 0); [[412, 1], [1093, .5], [1871, .25]].forEach(([hz, q]) => wire(osc(v, 'sine', hz * rnd(.99, 1.01), at), gain(v, q), a)); const end = env(a.gain, at, k * .22, .002, .19); a.connect(G.fx); until(v, end);
      });
    },
    /* wet cloth */
    heart1() { beat(.16); }, heart2() { beat(.5); }, heart3() { beat(.85); },
    scrub() {
      const t = ctx.currentTime + .005, v = group(G.g), f = filt(v, 'bandpass', rnd(900, 1500), 1.1), a = gain(v, 0);
      wire(noise(v, 1, t), f, a, G.fx); f.frequency.linearRampToValueAtTime(rnd(600, 1900), t + .17);
      a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(1.1, t + .06); a.gain.linearRampToValueAtTime(0, t + .19); until(v, t + .2);
    },
  };

  /* two knocks, heard from inside it. The third voice is what a phone speaker has to work with */
  function beat(k) {
    const t = ctx.currentTime + .01;
    for (const [d, q] of [[.06, 1], [.34, .62]]) {
      thud(G.g, G.pulse, t + d, k * q, 62, .30, .7); thud(G.g, G.pulse, t + d + .012, k * q * .55, 128, .17, .9);
    }
  }
  /* 1: only the heart. 2: a drone under it, and the kitchen backing off. 3: hardly any kitchen */
  let sunk = 0;
  function sink(tau) {
    if (sunk > 1 && !G.deep) {
      const v = G.deep = group(G.g); v.out = gain(v, 0); const lp = filt(v, 'lowpass', 210, .7), up = filt(v, 'lowpass', 430, .6);
      [['triangle', 41.2, .55], ['triangle', 42.6, .55], ['sine', 61.9, .3]].forEach(([w, f, q]) => wire(osc(v, w, f), gain(v, q), lp));
      [['sawtooth', 164.8, .10], ['sawtooth', 170.2, .10], ['triangle', 247, .07]].forEach(([w, f, q]) => wire(osc(v, w, f), gain(v, q), up));
      const wet = gain(v, 1); lp.connect(wet); up.connect(wet); lfo(v, .19, .3, wet.gain); lfo(v, .47, .14, wet.gain); wire(wet, v.out, G.still);
    }
    if (G.deep) to(G.deep.out.gain, [0, 0, .066, .10][sunk], tau);
    if (G.layer) to(G.layer.out.gain, LEVEL[room] * [1, .85, .42, .1][sunk], tau);
    if (!sunk && G.deep) { const v = G.deep; G.deep = null; until(v, ctx.currentTime + tau * 6 + .05); }
  }
  /* Three notes that nearly make a tune. Each pass is flatter, slower and further away; then only the tick. */
  function motif() {
    const M = G.motif = group(G.g), bus = gain(M, 1), lp = filt(M, 'lowpass', 1300, .4);
    wire(bus, lp, gain(M, .5), G.fin); wire(lp, verb(M, G.cold), gain(M, .75), G.fin);
    const note = (t, hz, level) => {
      const v = group(M), a = gain(v, 0), end = env(a.gain, t, level, .05, 4.2);
      [[1, .6, 'triangle'], [1.0085, .45, 'triangle'], [2.76, .09, 'sine']].forEach(([r, k, type]) => {
        const o = osc(v, type, hz * r, t);
        o.detune.setValueAtTime(0, t); o.detune.linearRampToValueAtTime(-22, t + 4);
        wire(o, gain(v, k), a);
      });
      a.connect(bus);
      until(v, end);
    };
    let pass = 0;
    loop(M, () => pass > 5 ? 3600 : 13 + pass * 2.5, t => {
      if (pass > 5) return;
      const flat = Math.pow(.985, pass), level = .15 * Math.pow(.8, pass);
      note(t, 233 * flat, level);
      note(t + 2.35, 211.5 * flat, level * .85);
      if (pass % 2 === 0) note(t + 5.6, 158.7 * flat, level * .9);     // every other time it doesn't finish
      pass++;
    }, 3.2);
  }

  const api = {
    init() {
      if (left) return;
      watch();
      hidden = typeof document !== 'undefined' && !!document.hidden;
      paused = false; lastInit = wall();
      /* everything below stays synchronous: iOS only honours it inside the gesture */
      const was = ctx && dead() ? discard() : null;
      const fresh = !ctx;
      if (fresh && !open()) return;
      if (fresh || ctx.state !== 'running') unlock();
      if (dying) { clearTimeout(dying.id); kill(dying.g); dying = null; }
      if (!G) {
        try { build(); } catch (e) { if (G) kill(G.g); G = null; throw e; }
        if (was && was.ended) api.ending(); else if (was && was.swallowed) swallow(.1);
      } else if (G.armed !== wantRun()) sync();
    },
    setDecay(n) {
      n = Math.max(0, Math.min(3, +n || 0));
      const same = n === decay;
      decay = n;
      if (!G) return;
      if (movedOn(1)) release();
      if (!same) applyDecay(1.4);
    },
    setRoom(name) {
      name = name || null;
      const same = name === room;
      room = name;
      if (!G) return;
      if (movedOn(1)) release();
      if (name && G.sub) api.mirror(false);
      if (!same) enter(name);
    },
    blip(speaker, char) {
      if (!running()) return;
      const c = char ? String(char) : 'e';
      if (/[\s'"`]/.test(c[0])) return;
      const now = ctx.currentTime, quiet = now - G.lastBlip;
      if (quiet < (speaker === 'BOTH' ? .115 : .018) || G.g.kids.size > 24) return;             // text being skipped, not typed
      if (!G.ended && quiet > .9 && movedOn(4)) release();
      G.lastBlip = now;
      if (speaker === 'BOTH') { play(G.g, G.both, G.narr, now, rnd(.95, 1.03)); return; }
      if (chance(D([0, .02, .06, .13]))) return;
      if (speaker === 'SELF') { play(G.g, G.self, G.narr, now, 1); return; }
      const mara = speaker === 'MARA' ? 1 : 0, code = c.toLowerCase().charCodeAt(0);
      const kind = /[aeiouy]/i.test(c) ? 0 : /[a-z0-9]/i.test(c) ? 1 : 2;
      const buf = G.blips[mara][Math.round(decay)][kind], bus = mara ? G.mara : G.narr;
      const slip = D([.004, .015, .04, .075]);
      let rate = (1 + ((code * 37) % 13 - 6) / 6 * (mara ? .075 : .05)) * D([1, .985, .95, .9]) * (1 + rnd(-slip, slip));
      if (chance(D([0, 0, .03, .08]))) rate *= .72;
      play(G.g, buf, bus, now, rate);
      if (chance(D([0, .02, .07, .16]))) play(G.g, buf, bus, now + rnd(.022, .04), rate * rnd(.86, .95), .6);
    },
    click() {
      if (!ready()) return;
      if (!G.ended && movedOn(1)) release();
      play(G.g, G.clickBuf, G.ui, ctx.currentTime, D([1, .95, .88, .78]), .5);
    },
    hover() {
      if (!running() || ctx.currentTime - G.lastHover < .05) return;
      G.lastHover = ctx.currentTime;
      play(G.g, G.hoverBuf, G.ui, ctx.currentTime, D([1, .97, .92, .85]), .16);
    },
    fx(name) {
      if (ready() && Object.prototype.hasOwnProperty.call(FX, name)) FX[name]();
    },
    /* on: everything stops dead, a beat and a half of nothing, then the low hum on its own. off happens by itself with the next room */
    mirror(on) {
      if (!G || !!G.sub === !!on) return;
      G.sub = !!on;
      if (on) calm(.02, .3);
      if (!on) { applyDecay(.8); return; }
      if (G.layer) enter(null); room = null;
      const t = ctx.currentTime; to(G.world.gain, 0, .03); G.world.gain.setTargetAtTime(1, t + 1.05, .45);
      applyDecay(.3);
    },
    /* sec of nothing at all, then the room comes back slowly behind whatever was said into it */
    hush(sec) { if (G && !G.sub) calm(sec, .5); },
    /* 0..1: what part of the room the camera is on */
    look(x) { ear = clampTo(+x || 0, 0, 1); if (G && G.layer) aim(G.layer, .12); },
    setWear(n) { n = Math.max(0, n | 0); const same = n === wear; wear = n; if (G && !same) applyDecay(1.4); },
    /* n 0..3: how far in. cut: everything belonging to it stops on the spot */
    spiral(n, cut) {
      n = Math.max(0, Math.min(3, n | 0)); if (n === sunk && !cut) return; sunk = n; if (!G) return;
      if (cut) { G.pulse.disconnect(); G.pulse = gain(G.g, 1); wire(G.pulse, G.pulseLp); calm(.9, .4); }
      sink(cut ? .008 : n ? 1.1 : .25);
    },
    ending() {
      if (!G || G.ended) return;
      G.ended = true;
      swallow(.8);
      motif();
    },
    setMuted(b) {
      muted = !!b;
      if (G) to(G.master.gain, muted ? 0 : 1, .03);
    },
    suspend() { paused = true; sync(); },
    resume() { paused = false; sync(); },
    stop() {
      if (!G) return;
      const g = G.g;
      to(G.master.gain, 0, .05);
      eachLoop(g, l => clearTimeout(l.id));
      G = null; room = null;
      dying = { g, id: setTimeout(() => { dying = null; kill(g); sync(); }, 350) };
    },
    /* the game is being put away: a moment to fade, then the graph and the whole context go */
    quit() {
      left = true; halt.abort(); if (!ctx) return;
      if (G) to(G.master.gain, 0, .02);
      setTimeout(() => { if (ctx) discard(); }, 120);
    },
  };

  BW.audio = {};
  Object.keys(api).forEach(k => { BW.audio[k] = safe(api[k]); });
  Object.defineProperty(BW.audio, 'muted', { enumerable: true, get: () => muted });
})();
