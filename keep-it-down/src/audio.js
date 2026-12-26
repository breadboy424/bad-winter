/* KEEP IT DOWN :: audio.js : everything is synthesised.
   Each room has things in it that make a noise. They sit at a place in the room, so turning your head moves them:
     source -> lowpass (how many walls away) -> gain -> panner -> still -> world -> mix -> limiter -> master
   `still` is the one tap that shuts the whole house up. Voices and one-off sounds do not go through it. */
(function () {
  const root = globalThis, KD = root.KD, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = KD.clamp;
  let ctx = null, G = null, muted = false, room = null, decay = 0, look = .5, hidden = false, hushed = 0, lastBlip = 0, stuck = null, timer = 0;

  const buffer = (sec, f) => { const sr = ctx.sampleRate, b = ctx.createBuffer(1, Math.ceil(sec * sr), sr); f(b.getChannelData(0), b.length, sr); return b; };
  const level = (d, rms) => { let s = 0; for (const v of d) s += v * v; const k = rms / Math.sqrt(s / d.length || 1); for (let i = 0; i < d.length; i++) d[i] *= k; };
  /* a loop: made too long, and the extra is folded over the start so the join has nothing in it */
  const loop = (sec, f) => { const sr = ctx.sampleRate, n = Math.ceil(sec * sr), x = Math.ceil(.6 * sr), long = new Float32Array(n + x), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); f(long, n + x, sr); d.set(long.subarray(0, n)); for (let i = 0; i < x; i++) { const k = i / x; d[i] = long[i] * Math.sqrt(k) + long[n + i] * Math.sqrt(1 - k); } return b; };
  const pole = (hz, sr) => 1 - Math.exp(-TAU * hz / sr);

  /* ---------------------------------------------------------------- the house */
  const MAKE = {
    tube: () => loop(5, (d, n, sr) => {                  // fluorescent: 120 Hz and everything above it, never quite steady
      let y = 0, fl = 1, next = 0; const a = pole(5200, sr); for (let i = 0; i < n; i++) { const t = i / sr; if (i > next) { fl = Math.random() < .12 ? rnd(.5, .8) : rnd(.93, 1); next = i + sr * rnd(.02, .22); } let s = 0; for (let h = 1; h < 15; h++) s += Math.sin(TAU * 120 * h * t + h * h) / Math.pow(h, h < 4 ? 1.2 : .72) * (h & 1 ? 1 : .6); s = Math.tanh(s * 1.4) * fl + (Math.random() - .5) * .16; y += a * (s - y); d[i] = y; }
      level(d, .1); }),
    tv: () => loop(11, (d, n, sr) => {                   // a crowd, and a man talking over it who never says a word
      let a = 0, b = 0, c = 0, ph = 0, f = 130, syl = 0, amp = 0, want = 0, v1 = 0, v2 = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = Math.random() * 2 - 1; a += pole(900, sr) * (w - a); b += pole(260, sr) * (a - b); c = (a - b) * (1 + .5 * Math.sin(TAU * t * .18 + 1) + .3 * Math.sin(TAU * t * .54));
        if (i > syl) { const gap = Math.random() < .16; want = gap ? 0 : rnd(.5, 1); f = rnd(105, 165); syl = i + sr * (gap ? rnd(.25, .8) : rnd(.07, .19)); } amp += pole(18, sr) * (want - amp); ph += f / sr; const sw = (ph % 1) * 2 - 1; v1 += pole(1100, sr) * (sw - v1); v2 += pole(420, sr) * (v1 - v2); d[i] = c * 2.4 + (v1 - v2) * amp * 1.5; }
      level(d, .1); }),
    pipe: () => loop(7, (d, n, sr) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; a += pole(150, sr) * (Math.random() * 2 - 1 - a); b += pole(60, sr) * (a - b); d[i] = b * 6 + .16 * Math.sin(TAU * 49 * t) * (1 + .4 * Math.sin(TAU * t / 3.5)) + .05 * Math.sin(TAU * 98.4 * t); } level(d, .1); }),
    rot: () => loop(8, (d, n, sr) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / sr; a += pole(90, sr) * (Math.random() * 2 - 1 - a); const k = .7 + .3 * Math.sin(TAU * t / 4); d[i] = Math.tanh((Math.sin(TAU * 41 * t) + .8 * Math.sin(TAU * 43.25 * t) + .3 * Math.sin(TAU * 61.5 * t)) * k * 1.3) + a * 3; } level(d, .12); }),
    creak: () => buffer(.9, (d, n, sr) => { let ph = 0, y = 0, z = 0; const f0 = rnd(70, 130); for (let i = 0; i < n; i++) { const u = i / n; ph += f0 * (1 + .7 * Math.sin(u * 4 + 1) + .1 * Math.random()) / sr; const s = (ph % 1) < .12 ? 1 : 0; y += pole(1500, sr) * (s - y); z += pole(360, sr) * (y - z); d[i] = (y - z) * Math.sin(Math.PI * Math.pow(u, .6)) * (.5 + .5 * Math.random()); } level(d, .06); }),
    step: () => buffer(.28, (d, n, sr) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; y += pole(210, sr) * (Math.random() * 2 - 1 - y); d[i] = (Math.sin(TAU * (62 - 60 * t) * t) * .9 + y * 3) * Math.exp(-t * 26) * Math.min(1, t * 600); } level(d, .16); }),
    drip: () => buffer(.2, (d, n, sr) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = Math.sin(TAU * (900 + 1400 * Math.min(1, t * 30)) * t) * Math.exp(-t * 48) * Math.min(1, t * 900); } level(d, .04); }),
    tap: () => buffer(2.4, (d, n, sr) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const u = i / n; a += pole(4600, sr) * (Math.random() * 2 - 1 - a); b += pole(700, sr) * (a - b); d[i] = (a - b * .7) * Math.min(1, u * 9) * Math.min(1, (1 - u) * 5) * (.85 + .15 * Math.sin(i / sr * 40)); } level(d, .07); }),
    latch: () => buffer(.75, (d, n, sr) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; let e = 0; for (const [a, k] of [[0, .6], [.09, 1], [.16, .5], [.4, 1.1], [.47, .7]]) if (t > a) e += k * Math.exp(-(t - a) * 60); y += pole(3400, sr) * (Math.random() * 2 - 1 - y); d[i] = (y * 1.5 + Math.sin(TAU * 420 * t) * .4 + Math.sin(TAU * 1130 * t) * .2) * e; } level(d, .1); }),
    door: () => buffer(3.2, (d, n, sr) => { let a = 0, b = 0, ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, u = i / n; a += pole(520 + 260 * Math.sin(t * 2), sr) * (Math.random() * 2 - 1 - a); ph += (90 + 60 * t) / sr; const cr = t < .9 && (ph % 1) < .1 ? .5 * Math.sin(Math.PI * t / .9) : 0; b += pole(1400, sr) * (cr - b); d[i] = b + a * 1.5 * Math.min(1, Math.max(0, t - .3)) * Math.min(1, (1 - u) * 3) + (t < .05 ? (Math.random() - .5) * Math.exp(-t * 80) : 0); } level(d, .09); }),
    crash: () => buffer(2.6, (d, n, sr) => { const p = Array.from({ length: 34 }, () => [Math.random() ** 2 * 1.3 + .05, rnd(1500, 6800), rnd(14, 60), rnd(.2, 1)]); let y = 0; for (let i = 0; i < n; i++) { const t = i / sr; y += pole(300, sr) * (Math.random() * 2 - 1 - y); let s = (y * 5 + Math.sin(TAU * 48 * t)) * Math.exp(-t * 7) * 1.4 + (Math.random() - .5) * Math.exp(-t * 11) * 1.2; for (const [a, f, k, g] of p) if (t > a) { const q = t - a; if (q * k < 7) s += Math.sin(TAU * f * q) * Math.exp(-q * k) * g * .55 + (q < .004 ? (Math.random() - .5) * g : 0); } d[i] = Math.tanh(s); } level(d, .17); }),
    crawl: () => buffer(2.6, (d, n, sr) => { let y = 0, z = 0, e = 0, next = 0; for (let i = 0; i < n; i++) { const u = i / n; if (i > next) { e = rnd(.3, 1); next = i + sr * rnd(.008, .07) * (1 + u); } e *= Math.exp(-90 / sr); const w = (Math.random() * 2 - 1) * e; y += pole(1700, sr) * (w - y); z += pole(220, sr) * (y - z); d[i] = (y - z) * (1 - u) + .25 * Math.sin(TAU * (38 + 8 * u) * i / sr) * Math.sin(Math.PI * u); } level(d, .1); }),
    thump: () => buffer(.5, (d, n, sr) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = Math.sin(TAU * (54 - 26 * t) * t) * Math.exp(-t * 10) * Math.min(1, t * 90); } level(d, .2); })
  };
  /* how each of them talks: pitch, length, where the mouth is, how muffled, how loud */
  const VOICE = { diane: [208, .05, 820, 2500, 3000, .15], greg: [118, .055, 480, 1100, 1000, .17], dale: [84, .07, 560, 1300, 1700, .22], me: [232, .036, 760, 2300, 2300, .08], '': [150, .022, 700, 1800, 1300, .07] };
  const voice = (k, v) => buffer(VOICE[k][1] * (1 + v * .12), (d, n, sr) => {
    const [f0, , f1, f2, cut, g] = VOICE[k], f = f0 * [1, .94, 1.07, .9][v]; let ph = 0, y = 0; const H = Math.min(18, Math.floor(5200 / f));
    for (let i = 0; i < n; i++) { const t = i / sr, u = i / n; ph += TAU * f * (1 - u * .07) / sr; let s = 0; for (let h = 1; h <= H; h++) { const hz = f * h; s += Math.sin(ph * h) * (.35 / h + Math.exp(-(((hz - f1 * [1, .8, 1.2, .9][v]) / 210) ** 2)) * .6 + Math.exp(-(((hz - f2) / 360) ** 2)) * .24); } s += (Math.random() * 2 - 1) * (k === 'dale' ? .34 : k === 'me' ? .3 : .12); y += pole(cut, sr) * (s - y); d[i] = y * Math.min(1, t / .004) * Math.pow(1 - u, .7); }
    level(d, g); });

  /* what is audible where: [source, x in the room 0..640, gain, lowpass] */
  const ROOMS = {
    kitchen: [['tube', 300, .5, 9000], ['tv', 660, .16, 420], ['pipe', 220, .2, 700], ['rot', 440, 0, 400]],
    hallway: [['tube', 30, .15, 2400], ['tv', 330, .34, 850], ['pipe', 420, .62, 900], ['rot', 240, 0, 400]],
    livingroom: [['tube', -60, .04, 900], ['tv', 560, .95, 7500], ['pipe', 90, .14, 600], ['rot', 262, 0, 400]],
    bathroom: [['tube', 292, .3, 6500], ['tv', -40, .1, 300], ['pipe', 560, .55, 1100], ['rot', 480, 0, 400]],
    out: [['tube', 300, .02, 500], ['tv', 300, .03, 300], ['pipe', 320, .5, 500], ['rot', 320, 0, 300]]
  };
  const to = (p, v, tau, t) => { const at = t || ctx.currentTime; p.cancelScheduledValues(at); p.setTargetAtTime(v, at, tau); };

  function build() {
    const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, bank = {}; for (const k in MAKE) bank[k] = MAKE[k](); bank.creaks = [bank.creak, MAKE.creak(), MAKE.creak()];
    const say = {}; for (const k in VOICE) say[k] = [0, 1, 2, 3].map(v => voice(k, v));
    G = { bank, say, src: {}, still: g(1), world: g(1), fx: g(1), voice: g(1), mix: g(1), master: g(muted ? 0 : 1) };
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .2;
    G.muffle = ctx.createBiquadFilter(); G.muffle.type = 'lowpass'; G.muffle.frequency.value = 16000;
    G.still.connect(G.muffle); G.muffle.connect(G.world); G.world.connect(G.mix); G.fx.connect(G.mix); G.voice.connect(G.mix); G.mix.connect(lim); const trim = g(.7); lim.connect(trim); trim.connect(G.master); G.master.connect(ctx.destination);
    for (const k of ['tube', 'tv', 'pipe', 'rot']) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = g(0), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = bank[k]; s.loop = true; f.type = 'lowpass'; f.frequency.value = 600; s.connect(f); f.connect(a); if (p) { a.connect(p); p.connect(G.still); } else a.connect(G.still); s.start(0, Math.random() * 3); G.src[k] = { f, a, p }; }
    aim(.6); clearInterval(timer); timer = setInterval(odd, 900);
  }
  function aim(tau = .08) {
    if (!G) return; const list = ROOMS[room] || ROOMS.out;
    for (const [k, x, v, lp] of list) { const n = G.src[k], off = (x - look * 640) / 340, d = 1 / (1 + (off * off) * .55), gn = k === 'rot' ? [0, .16, .42, .7][decay] : v * d * (k === 'tube' ? [1, 1, .9, .7][decay] : 1); n.a.gain.setTargetAtTime(gn, ctx.currentTime, tau); n.f.frequency.setTargetAtTime(lp, ctx.currentTime, tau); if (n.p) n.p.pan.setTargetAtTime(clamp(off, -.85, .85), ctx.currentTime, tau); }
  }
  const running = () => G && ctx.state === 'running' && !hidden;
  function shot(buf, { gain = 1, rate = 1, pan = 0, lp = 0, bus = 'fx', at = 0 } = {}) {
    if (!running()) return; const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; a.gain.value = gain; let last = s; if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; last.connect(f); last = f; } last.connect(a); last = a; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); a.connect(p); last = p; } last.connect(G[bus]); s.onended = () => { try { last.disconnect(); s.disconnect(); a.disconnect(); } catch (e) { /* already loose */ } }; s.start(ctx.currentTime + at); return s;
  }
  /* the house settling: nothing on a timer you could learn */
  function odd() {
    if (!running() || !room || performance.now() < hushed) return; const x = r => (r - look * 640) / 340;
    if (room === 'hallway' ? Math.random() < .2 : Math.random() < .05) shot(G.bank.creaks[Math.random() * 3 | 0], { gain: room === 'hallway' ? .8 : .35, rate: rnd(.7, 1.2), pan: x(rnd(0, 640)), lp: room === 'hallway' ? 2400 : 700, bus: 'still' });
    if (room === 'bathroom' && Math.random() < .5) shot(G.bank.drip, { gain: .8, rate: rnd(.9, 1.1), pan: x(292), bus: 'still' }); else if (room === 'kitchen' && Math.random() < .16) shot(G.bank.drip, { gain: .5, rate: rnd(.8, 1), pan: x(230), lp: 3000, bus: 'still' });
  }

  function open() { const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false; ctx = new AC(); return true; }
  const sync = () => { if (ctx && ctx.state !== 'closed') { const p = hidden ? ctx.suspend() : ctx.resume(); if (p && p.catch) p.catch(() => {}); } };
  const halt = new AbortController(), on = (el, ev, f) => el.addEventListener(ev, f, { signal: halt.signal });
  if (root.document) { on(document, 'visibilitychange', () => { hidden = !!document.hidden; sync(); }); on(root, 'pagehide', () => { hidden = true; sync(); }); on(root, 'pageshow', () => { hidden = !!document.hidden; sync(); }); }
  const safe = f => (...a) => { try { return f(...a); } catch (e) { console.warn('audio:', e); } };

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
    setRoom: safe((r, tau = .35) => { room = r; aim(tau); }), setDecay: safe((d, tau = 1.2) => { decay = d; aim(tau); }), look: safe(x => { look = x; aim(.06); }),
    /* everything stops. The voices still work, because that is the point */
    hush: safe(ms => { hushed = performance.now() + ms; if (!G) return; const t = ctx.currentTime; G.still.gain.cancelScheduledValues(t); G.still.gain.setTargetAtTime(0, t, .012); G.still.gain.setTargetAtTime(1, t + ms / 1000 + .5, 1.6); }),
    walk: safe((from, dest, ms, close) => {
      if (!G) { room = dest; return; } const t = ctx.currentTime, sec = ms / 1000, n = close ? 5 : 3; for (let i = 0; i < n; i++) { shot(G.bank.step, { gain: rnd(.7, .95), rate: rnd(.86, 1.08), pan: i & 1 ? .16 : -.16, lp: 420, at: .04 + i * sec / n }); if (i === 1 || close) shot(G.bank.creaks[i % 3], { gain: .5, rate: rnd(.8, 1.2), pan: i & 1 ? .4 : -.4, lp: 1500, at: .1 + i * sec / n }); }
      const f = G.muffle.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(320, t, sec * .12); f.setTargetAtTime(16000, t + sec * .62, sec * .22); G.world.gain.cancelScheduledValues(t); G.world.gain.setTargetAtTime(1.5, t + sec * .4, sec * .2); G.world.gain.setTargetAtTime(1, t + sec, .4); room = dest; setTimeout(() => aim(sec * .2), ms * .45);
    }),
    blip: safe((who, ch) => { if (!running()) return; const t = ctx.currentTime; if (t - lastBlip < (who === 'dale' ? .062 : .042)) return; lastBlip = t; const k = VOICE[who] ? who : '', v = ch.toLowerCase().charCodeAt(0); shot(G.say[k][v % 4], { rate: 1 + ((v * 7) % 9 - 4) * .012, bus: 'voice', pan: k === 'me' || !k ? 0 : .04 }); }),
    fx: safe(k => { if (!G) return; if (k === 'tv') { const a = G.src.tv.a.gain, t = ctx.currentTime; a.cancelScheduledValues(t); a.setTargetAtTime(1.5, t, .12); a.setTargetAtTime(1, t + 2.5, 1); return; } if (k === 'snap') { shot(G.bank.thump, { gain: 1 }); shot(G.bank.crawl, { gain: .9 }); return; } if (k === 'tick') { shot(G.say[''][1], { gain: .7, rate: 1.5 }); return; } shot(G.bank[k], { gain: 1 }); }),
    /* the game is being put away. A moment to fade, then the whole context goes */
    quit: safe(() => { halt.abort(); clearInterval(timer); const c = ctx; if (!c) return; if (G) to(G.master.gain, 0, .02); ctx = G = null; setTimeout(() => { const p = c.state !== 'closed' && c.close(); if (p && p.catch) p.catch(() => {}); }, 120); }),
    state: () => ({ ctx, G, room, decay })
  };
})();
