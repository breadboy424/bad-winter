/* node tools/audio_test.js [--quick]   Drives BW.audio in headless Chromium and measures what reaches the speakers. */
const path = require('path');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const quick = process.argv.includes('--quick');

/* Independent bookkeeping: count nodes and timers from outside audio.js, and tap whatever is wired to the destination. */
function instrument() {
  const T = window.T = { nodes: new Set(), timers: new Set(), errs: [], rec: null, chunks: [] };
  window.addEventListener('error', e => T.errs.push(String(e.message)));
  const warn = console.warn; console.warn = (...a) => { T.errs.push(a.join(' ')); warn(...a); };
  for (const k of Object.getOwnPropertyNames(BaseAudioContext.prototype)) {
    if (!/^create/.test(k) || /Buffer$|PeriodicWave/.test(k)) continue;
    const f = BaseAudioContext.prototype[k];
    BaseAudioContext.prototype[k] = function (...a) { const n = f.apply(this, a); if (!T.own) T.nodes.add(n); return n; };
  }
  const dis = AudioNode.prototype.disconnect, con = AudioNode.prototype.connect;
  AudioNode.prototype.disconnect = function (...a) { T.nodes.delete(this); return dis.apply(this, a); };
  AudioNode.prototype.connect = function (d, ...a) {
    if (d instanceof AudioDestinationNode && !T.own && !(this instanceof AudioBufferSourceNode)) {
      T.ctx = this.context; T.own = true;
      if (!T.rec || T.rec.context !== this.context) {
        T.rec = this.context.createScriptProcessor(4096, 2, 1);
        T.rec.onaudioprocess = e => { const L = e.inputBuffer.getChannelData(0), R = e.inputBuffer.getChannelData(1); T.chunks.push([L.slice(), R.slice()]); };
        con.call(T.rec, d);
      }
      con.call(this, T.rec); T.own = false;
    }
    return con.call(this, d, ...a);
  };
  const st = window.setTimeout, ct = window.clearTimeout;
  window.setTimeout = (f, ms, ...a) => { const id = st(() => { T.timers.delete(id); f(...a); }, ms); T.timers.add(id); return id; };
  window.clearTimeout = id => { T.timers.delete(id); ct(id); };
  T.sleep = ms => new Promise(r => st(r, ms));
  const db = v => Math.round(200 * Math.log10(Math.max(v, 1e-9))) / 10;
  T.measure = async (sec, during) => {
    await T.sleep(180); T.chunks = [];
    const end = performance.now() + sec * 1000;
    while (performance.now() < end) { if (during) during(); await T.sleep(during ? 28 : 100); }
    let s = 0, p = 0, n = 0, lr = 0, ll = 0, rr = 0, hi = 0, y = 0;
    for (const [L, R] of T.chunks) for (let i = 0; i < L.length; i++) {
      const m = (L[i] + R[i]) / 2; s += (L[i] ** 2 + R[i] ** 2) / 2; n++; p = Math.max(p, Math.abs(L[i]), Math.abs(R[i]));
      lr += L[i] * R[i]; ll += L[i] ** 2; rr += R[i] ** 2; y += .48 * (m - y); hi += (m - y) ** 2;   // ~5kHz split
    }
    return { rms: db(Math.sqrt(s / n)), peak: db(p), above5k: db(Math.sqrt(hi / n)), corr: +(lr / Math.sqrt(ll * rr + 1e-20)).toFixed(2), sec: +(n / T.ctx.sampleRate).toFixed(1) };
  };
}

(async () => {
  const b = await pw.chromium.launch(), page = await b.newPage(), errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto('file://' + path.join(__dirname, 'audio_test.html'));
  await page.evaluate(instrument);
  const say = (k, v) => console.log(k.padEnd(22), typeof v === 'string' ? v : JSON.stringify(v));
  const fail = []; const check = (name, ok) => { say((ok ? 'ok   ' : 'FAIL ') + name, ''); if (!ok) fail.push(name); };

  check('no-op before init', await page.evaluate(() => {
    const a = BW.audio; a.setDecay(2); a.setDecay(0); a.setRoom('kitchen'); a.setRoom(null); a.blip('MARA', 'a'); a.click(); a.hover();
    ['flicker', 'micro_shake', 'fade_out'].forEach(a.fx); a.ending(); a.setMuted(true); const m = a.muted; a.setMuted(false); a.suspend(); a.resume(); a.stop();
    return m === true && a.muted === false && T.nodes.size === 0 && T.timers.size === 0;
  }));
  await page.evaluate(() => document.getElementById('go').addEventListener('click', () => { const t = performance.now(); BW.audio.init(); T.initMs = performance.now() - t; BW.audio.init(); }));
  await page.click('#go');
  await page.evaluate(() => T.sleep(5000));
  say('init ms / state', await page.evaluate(() => Math.round(T.initMs) + ' / ' + T.ctx.state + ' / ' + T.ctx.sampleRate));

  const m = {};
  const line = 'The calendar in the hall still says November. Nobody has turned it.';
  /* levels: each group in its own browser, at the same time, while the main page goes on with behaviour */
  const group = async (name, run) => {
    const b2 = await pw.chromium.launch(), p = await b2.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e));
    await p.goto('file://' + path.join(__dirname, 'audio_test.html')); await p.evaluate(instrument);
    await p.evaluate(() => document.getElementById('go').addEventListener('click', () => BW.audio.init())); await p.click('#go'); await p.evaluate(() => T.sleep(4000));
    const out = await run(p); errs.push(...await p.evaluate(() => T.errs)); await b2.close(); return out;
  };
  const voices = async (p, d, names) => {
    const o = [];
    for (const w of names) o.push([w + d, await p.evaluate(([w, line]) => { let i = 0; return T.measure(3, () => BW.audio.blip(w, line[i++ % line.length])); }, [w, line])]);
    return o;
  };
  const rooms = ['kitchen', 'hallway', 'bathroom', 'bedroom', 'livingroom', 'stairwell'].flatMap(r => [0, 3].map(d => [r, d]));
  const groups = [
    ...[[0, 1], [2, 3]].map(ds => group('bed', async p => {
      const o = [];
      for (const d of ds) { o.push(['bed' + d, await p.evaluate(async d => { BW.audio.setDecay(d); await T.sleep(5000); return T.measure(6); }, d)]); o.push(...await voices(p, d, ['NARRATOR', 'MARA'])); }
      if (ds[1] === 3) {
        o.push(['cut', await p.evaluate(async () => { BW.audio.setRoom('bedroom'); await T.sleep(2500); BW.audio.mirror(true); await T.sleep(250); return T.measure(.6); })]);
        o.push(['hum', await p.evaluate(async () => { await T.sleep(4000); return T.measure(6); })]); o.push(...await voices(p, '', ['SELF']));
      }
      return o;
    })),
    ...[0, 1, 2].map(k => group('rooms', async p => {
      const o = [];
      for (const [r, d] of rooms.filter((_, i) => i % 3 === k)) o.push([r + d, await p.evaluate(async ([r, d, q]) => { BW.audio.setDecay(d); BW.audio.setRoom(r); await T.sleep(q ? 1500 : 4500); return T.measure(q ? 2 : 16); }, [r, d, quick])]);
      return o;
    })),
  ];
  /* after the others: one more browser beside them starves the typing, and the voices come out too quiet */
  const spiral = () => group('spiral', async p => {
      const o = [], at = (n, ms, sec, f) => p.evaluate(async ([n, ms, sec, f]) => { BW.audio.spiral(n); await T.sleep(ms); let i = 0, last = 0; return T.measure(sec, () => { i++; if (f.includes('b')) BW.audio.blip('BOTH', 'a'); if (f.includes('h') && performance.now() - last > 1250) { last = performance.now(); BW.audio.fx('heart' + n); } }); }, [n, ms, sec, f]);
      await p.evaluate(async () => { BW.audio.setDecay(3); BW.audio.setRoom('kitchen'); await T.sleep(3500); T.n0 = T.nodes.size; });
      o.push(['sp drone', await at(2, 5000, 4, '')], ['sp both', await at(2, 200, 3, 'b')], ['sp heart1', await at(1, 5000, 4, 'h')], ['sp heart3', await at(3, 5000, 4, 'h')], ['sp all', await at(3, 200, 4, 'bh')]);
      o.push(['sp cut', await p.evaluate(async () => { BW.audio.fx('heart3'); await T.sleep(80); BW.audio.spiral(0, true); await T.sleep(120); return T.measure(.35); })]);
      o.push(['sp after', await p.evaluate(async () => { await T.sleep(3500); return Object.assign(await T.measure(3), { grew: T.nodes.size - T.n0 }); })]);
      return o;
    });
  await page.evaluate(() => { BW.audio.setRoom('kitchen'); BW.audio.setDecay(1); return T.sleep(3000); });
  for (const [k, f] of [['click', "BW.audio.click()"], ['hover', "BW.audio.hover()"], ['flicker', "BW.audio.fx('flicker')"], ['micro_shake', "BW.audio.fx('micro_shake')"]]) {
    m[k] = await page.evaluate(async f => { let done = 0; return T.measure(1.4, () => { if (!done++) eval(f); }); }, f);
    say(k, m[k]);
  }
  m.pile = await page.evaluate(() => { const a = BW.audio; let i = 0; a.setDecay(3); return T.measure(4, () => { a.blip('MARA', 'a'); a.click(); a.hover(); if (i++ % 10 === 0) { a.fx('micro_shake'); a.fx('flicker'); } }); });
  say('everything at once', m.pile);
  m.mute = await page.evaluate(async () => { BW.audio.setMuted(true); await T.sleep(700); let i = 0; return T.measure(1.5, () => BW.audio.blip('MARA', 'abc'[i++ % 3])); });
  say('muted', m.mute);
  m.unmute = await page.evaluate(async () => { BW.audio.setMuted(false); await T.sleep(700); return T.measure(2); });

  m.swallow = await page.evaluate(async () => { BW.audio.fx('fade_out'); BW.audio.setRoom('kitchen'); await T.sleep(9000); return T.measure(6); });
  say('after fade_out (tick)', m.swallow);
  m.back = await page.evaluate(async () => { BW.audio.setRoom('hallway'); await T.sleep(4000); return T.measure(4); });
  say('back after setRoom', m.back);
  m.end = await page.evaluate(async () => { BW.audio.setRoom('bedroom'); await T.sleep(2000); BW.audio.fx('fade_out'); await T.sleep(5000); BW.audio.ending(); return T.measure(16); });
  say('ending', m.end);

  /* visibility: no sound, no timers, no burst afterwards */
  const vis = await page.evaluate(async () => {
    const set = h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); };
    BW.audio.setRoom('bathroom'); await T.sleep(3000); const before = T.nodes.size;
    set(true); await T.sleep(400); const state = T.ctx.state, timers = T.timers.size;
    for (let i = 0; i < 200; i++) { BW.audio.blip('MARA', 'a'); BW.audio.fx('flicker'); BW.audio.click(); }
    await T.sleep(3000); const during = T.nodes.size;
    set(false); await T.sleep(100); const after = T.nodes.size, s2 = T.ctx.state; set(true); set(false); set(true); set(false); await T.sleep(300);
    return { before, state, timers, during, after, s2, s3: T.ctx.state, timersAfter: T.timers.size };
  });
  say('visibility', vis);

  const soak = await page.evaluate(async secs => {
    const rooms = ['kitchen', 'hallway', 'bathroom', 'bedroom', 'livingroom', 'stairwell'], a = BW.audio, max = [], end = performance.now() + secs * 1000;
    let i = 0, lag = 0; const c0 = T.ctx.currentTime, p0 = performance.now();
    while (performance.now() < end) {
      a.blip(i % 80 < 40 ? 'MARA' : 'NARRATOR', String.fromCharCode(97 + i % 26));
      if (i % 25 === 0) a.setRoom(rooms[(i / 25) % 6]);
      if (i % 90 === 0) a.setDecay((i / 90) % 4);
      if (i % 40 === 0) { a.click(); a.fx(['flicker', 'micro_shake'][(i / 40) % 2]); }
      if (i % 400 === 399) a.fx('fade_out');
      if (i % 700 === 699) a.ending();
      i++; if (i % 30 === 0) { max.push([T.nodes.size, T.timers.size]); T.chunks = []; }
      await T.sleep(28);
    }
    const clock = (T.ctx.currentTime - c0) / ((performance.now() - p0) / 1000);
    const third = Math.floor(max.length / 3), top = (l, k) => Math.max(...l.map(v => v[k]));
    a.setDecay(0); a.setRoom('kitchen'); await T.sleep(1200); a.setRoom(null); a.setRoom('kitchen'); a.setDecay(0); await T.sleep(6000);
    return { blips: i, early: [top(max.slice(0, third), 0), top(max.slice(0, third), 1)], late: [top(max.slice(-third), 0), top(max.slice(-third), 1)], settled: [T.nodes.size, T.timers.size], clock: +clock.toFixed(3) };
  }, quick ? 12 : 60);
  say('soak [nodes,timers]', soak);
  const stopped = await page.evaluate(async () => { BW.audio.stop(); await T.sleep(700); const r = [T.nodes.size, T.timers.size, T.ctx.state]; BW.audio.init(); BW.audio.setRoom('bedroom'); await T.sleep(1500); return r.concat(T.ctx.state, T.nodes.size); });
  say('stop, then init', stopped);

  /* iPhone behaviour, faked on the live context. `tap` is a real click, which calls init() like the engine does. */
  const tap = async ms => { await page.click('#go'); await page.evaluate(ms => T.sleep(ms), ms); };
  const heard = () => page.evaluate(async () => { await T.sleep(1500); return Object.assign(await T.measure(1.5), { state: T.ctx.state, nodes: T.nodes.size, fresh: T.ctx !== T.was }); });
  const fake = (state, how) => page.evaluate(async ([state, how]) => {
    T.was = T.ctx; const c = T.ctx, sus = c.suspend.bind(c), res = c.resume.bind(c);
    await sus(); let s = state; Object.defineProperty(c, 'state', { configurable: true, get: () => s });
    c.resume = () => how === 'ok' ? res().then(() => { s = 'running'; }) : how === 'reject' ? Promise.reject(new DOMException('no', 'InvalidStateError')) : new Promise(() => {});
  }, [state, how]);
  const ios = {};
  await fake('interrupted', 'ok'); await tap(100); ios.recovers = await heard();
  await fake('interrupted', 'reject'); await tap(200); await tap(100); ios.rejects = await heard();
  await fake('interrupted', 'hang'); for (let i = 0; i < 4; i++) await tap(800); ios.hangs = await heard();
  await fake('running', 'ok'); for (let i = 0; i < 4; i++) await tap(800); ios.frozen = await heard();
  await page.evaluate(async () => { T.was = T.ctx; await T.ctx.close(); }); await tap(100); ios.closed = await heard();
  Object.entries(ios).forEach(([k, v]) => say('ios ' + k, v));
  const hide = await page.evaluate(async () => {
    window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); await T.sleep(300);
    const r = [T.ctx.state, T.timers.size, T.nodes.size]; for (let i = 0; i < 50; i++) { BW.audio.click(); BW.audio.blip('MARA', 'a'); } await T.sleep(2000);
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); await T.sleep(60); return r.concat(T.nodes.size, T.ctx.state);
  });
  say('pagehide/pageshow', hide);

  /* old WebKit: prefixed constructor only, newer nodes and methods missing */
  const old = await b.newPage(); old.on('pageerror', e => errs.push('old: ' + e));
  await old.addInitScript(() => {
    const AC = window.webkitAudioContext = window.AudioContext; delete window.AudioContext;
    for (const k of ['createStereoPanner', 'createConstantSource']) delete BaseAudioContext.prototype[k];
    delete AudioParam.prototype.cancelAndHoldAtTime;
    ['setSinkId', 'sinkId', 'outputLatency', 'baseLatency', 'getOutputTimestamp'].forEach(k => delete AC.prototype[k]);
  });
  await old.goto('file://' + path.join(__dirname, 'audio_test.html'));
  await old.evaluate(instrument);
  await old.evaluate(() => {
    document.getElementById('go').addEventListener('click', () => {
      const P = AudioBufferSourceNode.prototype, s = P.start; let n = 0;
      P.start = function (...a) { if (this.buffer && this.buffer.length === 1) n++; return s.apply(this, a); };
      BW.audio.init(); T.silentStarts = n; P.start = s;
    });
  });
  await old.click('#go');
  const legacy = await old.evaluate(async () => {
    const a = BW.audio; let d = 0;
    for (const r of ['kitchen', 'hallway', 'bathroom', 'bedroom', 'livingroom', 'stairwell']) { a.setRoom(r); a.setDecay(d++ % 4); a.fx('flicker'); a.fx('micro_shake'); a.blip('MARA', 'a'); a.click(); await T.sleep(500); }
    a.fx('fade_out'); a.ending(); await T.sleep(1200); a.setRoom('kitchen'); a.setDecay(0); await T.sleep(3000);
    return Object.assign(await T.measure(2), { silentStarts: T.silentStarts, errs: T.errs });
  });
  say('old webkit api', legacy);
  errs.push(...legacy.errs, ...await page.evaluate(() => T.errs));

  for (const [k, v] of (await Promise.all(groups)).flat().concat(await spiral())) { m[k] = v; say(k, v); }
  const all = Object.entries(m);
  check('no exceptions', !errs.length); if (errs.length) console.log(errs.slice(0, 5));
  check('peak under -1dBFS', all.every(([, v]) => v.peak <= -.9));
  check('bed audible', [0, 1, 2, 3].every(d => m['bed' + d].rms > -44 && m['bed' + d].rms < -28));
  check('blips over bed 8dB', [0, 1, 2, 3].every(d => m['NARRATOR' + d].rms - m['bed' + d].rms > 8 && m['MARA' + d].rms - m['bed' + d].rms > 8));
  check('mirror: cut silent, hum heavier, voice over it', m.cut.rms < -60 && m.hum.rms > m.bed3.rms && m.SELF.rms - m.hum.rms > 4);
  check('spiral: drone, one voice over it, heart over that, cut dead, nothing left behind', m['sp drone'].rms > -40 && m['sp both'].rms - m['sp drone'].rms > 4 && m['sp heart3'].rms > m['sp drone'].rms + 3 && m['sp heart3'].rms > m['sp heart1'].rms + 3 && m['sp cut'].rms < -55 && m['sp after'].rms > -45 && m['sp after'].grew < 12);
  check('muted is silent', m.mute.peak < -90 && m.unmute.rms > -44);
  check('hidden: suspended', vis.state === 'suspended' && vis.timers === 0 && vis.during <= vis.before && vis.after <= vis.before + 6 && vis.s3 === 'running');
  check('bounded', soak.late[0] <= soak.early[0] * 1.35 && soak.late[1] <= soak.early[1] + 6 && soak.clock > .97);
  check('stop frees all', stopped[0] === 0 && stopped[1] === 0 && stopped[2] === 'suspended' && stopped[3] === 'running');
  check('ios recovery', Object.values(ios).every(v => v.state === 'running' && v.rms > -50 && v.nodes < 120) && !ios.recovers.fresh && ios.rejects.fresh && ios.hangs.fresh && ios.frozen.fresh && ios.closed.fresh);
  check('pagehide/pageshow', hide[0] === 'suspended' && hide[1] === 0 && hide[3] <= hide[2] + 3 && hide[4] === 'running');
  check('old webkit api', legacy.silentStarts === 1 && legacy.rms > -50 && !legacy.errs.length);
  await b.close();
  console.log(fail.length ? 'FAILED: ' + fail.join(', ') : 'PASS'); process.exit(fail.length ? 1 : 0);
})();
