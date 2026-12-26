/* BAD WINTER :: engine.js : story runtime, compositor, UI, input */
(function () {
  const BW = globalThis.BW, F = BW.font, { clamp, bayer, hash, fbm } = BW;
  const BLACK = 0, BONE = 1, PLUM = 2, VIOLET = 3, DRIED = 4, RED = 5, CLEAR = 255;
  const cv = document.getElementById('screen'), ctx = cv.getContext('2d', { alpha: false });
  const tube = document.getElementById('tube'), live = document.getElementById('live'), srBox = document.getElementById('sr-choices');
  const audio = (m, ...a) => { try { BW.audio && BW.audio[m] && BW.audio[m](...a); } catch (e) { console.warn('audio', m, e); } };

  /* ------------------------------------------------------------------ story */
  const O = BW.STORY, E = BW.EXPANSION, SCENES = {};
  for (const id in O.scenes) SCENES[id] = Object.assign({}, O.scenes[id], E.splices[id], E.stage[id]);
  for (const id in E.scenes) SCENES[id] = E.scenes[id];
  const ENDINGS = ['A', 'B', 'C', 'D', 'E'];
  const START = 's1_start';

  /* ------------------------------------------------------------------ save */
  const KEY = 'badwinter.v1';
  const disk = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  disk.endings = Array.isArray(disk.endings) ? disk.endings : [];
  const isSave = v => !!(v && typeof v === 'object' && Object.hasOwn(SCENES, v.id) && v.vars && v.seen);
  if (!isSave(disk.save)) delete disk.save;
  if (!isSave(disk.other)) delete disk.other;
  const bootAt = disk.at || 0;
  /* Every line and choice is written to this device at once. Where the page is hosted with a private
     per-person store, the same record is copied there too, so clearing the browser or changing phone
     does not lose the game. The newest record wins; endings found are always kept. */
  const local = () => { try { localStorage.setItem(KEY, JSON.stringify(disk)); } catch (e) { /* private mode: play on without saves */ } };
  const persist = () => { disk.at = Date.now(); local(); cloud.push(); };
  const cloud = {
    doc: null, dirty: false, busy: false, timer: 0,
    async open() {
      try {
        const use = window.claude && window.claude.use; if (!use) return;
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
        const uid = await user.id(); if (!uid) return;
        const doc = db.doc('data/users/' + uid + '/save');
        /* wait for an answer the store has confirmed: a cached copy may be older than another phone's save */
        const snap = await new Promise((ok, no) => { let off = null, got = false; off = doc.onSnapshot(v => { if (got || v.metadata.fromCache) return; got = true; ok(v); if (off) off(); }, no); if (got) off(); });
        const far = snap.exists ? snap.data() : null;
        if (far) {
          for (const l of far.endings || []) if (ENDINGS.includes(l) && !disk.endings.includes(l)) disk.endings.push(l);
          if ((far.at || 0) > bootAt) {                 // another device played more recently
            const sv = far.save ? JSON.parse(far.save) : null;
            if (S.mode !== 'title') { if (isSave(sv)) disk.other = sv; }   // already playing here: keep both, offer it on the title
            else { if (isSave(sv)) disk.save = sv; else delete disk.save; disk.at = far.at; }
          }
          if (S.mode === 'title') { menu(); mirror(); }
          local();
        }
        this.doc = doc; if (disk.at && (!far || far.at !== disk.at || (far.endings || []).length !== disk.endings.length)) this.push();
      } catch (e) { /* signed out, offline or refused: this device's copy still works */ }
    },
    push() { this.dirty = true; if (this.doc && !this.timer) this.timer = setTimeout(() => { this.timer = 0; this.flush(); }, 2500); },
    async flush() {
      if (!this.doc || !this.dirty || this.busy) return;
      this.busy = true; this.dirty = false;
      try { await this.doc.set({ at: disk.at || 0, endings: disk.endings.slice(), save: disk.save ? JSON.stringify(disk.save) : '' }); this.fails = 0; }
      catch (e) { this.dirty = true; this.fails = (this.fails || 0) + 1; }
      this.busy = false; if (this.dirty && this.fails < 4) this.push();
    }
  };
  /* iOS kills background pages without warning: write everything the moment we lose the screen */
  const leave = () => { local(); cloud.flush(); };
  addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (disk.calm === undefined) disk.calm = lessMotion;

  /* ----------------------------------------------------------------- state */
  const S = {
    mode: 'title', id: null, node: null, vars: {}, seen: {},
    text: '', lines: [], shown: 0, nextAt: 0, done: false, doneAt: 0,
    items: [], sel: -1, picked: null, busyUntil: 0,
    room: null, decay: 0, maraIn: 0, marking: 0, ending: null,
  };
  const now = () => performance.now();
  let fx = { name: 'none', at: 0 }, wipe = null, fadeAt = 0, placeAt = -1e9, cam = 105;

  /* ------------------------------------------------------------- the screen */
  let VW = 480, VH = 270, tall = false, scr = new Uint8Array(VW * VH), img = null, px32 = null, box = null;
  const installable = !!document.querySelector('link[rel=manifest]') && /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
  const coarse = matchMedia('(pointer: coarse)').matches;
  function fit() {
    const cs = getComputedStyle(document.body), pad = k => parseFloat(cs['padding' + k]) || 0;   // safe-area insets
    const w = Math.max(1, document.body.clientWidth - pad('Left') - pad('Right')), h = Math.max(1, document.body.clientHeight - pad('Top') - pad('Bottom')), dpr = window.devicePixelRatio || 1;
    tall = h > w * .95;
    VW = tall ? 270 : 480; VH = tall ? Math.round(clamp(270 * h / w, 340, 520)) : 270;
    let k = Math.min(w * dpr / VW, h * dpr / VH);
    /* whole device pixels only, so no uneven rows; dense screens may use the full width instead */
    if (k >= 1.9 && (dpr < 1.5 || Math.floor(k) / k > .9)) k = Math.floor(k + .02);
    cv.width = VW; cv.height = VH;
    tube.style.width = VW * k / dpr + 'px'; tube.style.height = VH * k / dpr + 'px';
    tube.style.setProperty('--px', k / dpr + 'px');
    scr = new Uint8Array(VW * VH); img = ctx.createImageData(VW, VH); px32 = new Uint32Array(img.data.buffer);
    layout();
  }
  /* three brightness variants of the same six colours: that is all the film grain is */
  const LUT = [-7, 0, 6].map(d => new Uint32Array(BW.RGB.map(c => { const q = c.map(v => clamp(v + d, 0, 255)); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; })));
  const GRAIN = new Uint8Array(65536).map((_, i) => { const r = hash(i, 7, 3); return r < .13 ? 0 : r > .87 ? 2 : 1; });
  function present(tick) {
    let g = (hash(tick, 1) * 65535) | 0;
    for (let i = 0; i < scr.length; i++) { g = (g + 1) & 65535; px32[i] = LUT[GRAIN[g]][scr[i]]; }
    ctx.putImageData(img, 0, 0);
  }
  const pset = (x, y, c) => { if (x >= 0 && y >= 0 && x < VW && y < VH) scr[y * VW + x] = c; };
  const fill = (x, y, w, h, c) => { for (let j = Math.max(0, y); j < Math.min(VH, y + h); j++) for (let i = Math.max(0, x); i < Math.min(VW, x + w); i++) scr[j * VW + i] = c; };
  const frame = (x, y, w, h, c) => { fill(x, y, w, 1, c); fill(x, y + h - 1, w, 1, c); fill(x, y, 1, h, c); fill(x + w - 1, y, 1, h, c); };
  function glyph(ch, x, y, c, sc = 1) {
    const g = F.glyph(ch);
    for (let i = 0; i < g.length; i++) for (let j = 0; j < 8; j++) if (g[i] >> j & 1) sc === 1 ? pset(x + i, y + j, c) : fill(x + i * sc, y + j * sc, sc, sc, c);
  }
  function text(s, x, y, c = BONE, halo = -1) {
    if (halo >= 0) { let q = x; for (const ch of s) { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) glyph(ch, q + a, y + b, halo); q += F.adv(ch); } }
    for (const ch of s) { glyph(ch, x, y, c); x += F.adv(ch); }
    return x;
  }

  /* ----------------------------------------------------------------- rooms */
  const cache = new Map(), work = new BW.Surface(480, 270), roomIdx = new Uint8Array(480 * 270);
  function stage(room, decay) {
    const k = room + decay; let c = cache.get(k);
    if (!c) {
      const s = new BW.Surface(480, 270), l = new BW.Light(480, 270, 1), r = BW.rooms[room];
      r.paint(s, decay); r.light(l, decay); c = { s, l, r };
      cache.set(k, c); if (cache.size > 8) cache.delete(cache.keys().next().value);
    }
    return c;
  }
  function warm(id) {                                   // paint the next room before it is needed
    const n = SCENES[id]; if (!n || !n.room || cache.has(n.room + n.decay)) return;
    (window.requestIdleCallback || (f => setTimeout(f, 60)))(() => stage(n.room, n.decay));
  }
  const targets = n => n.choices ? n.choices.map(c => c.next) : Array.isArray(n.next) ? n.next.map(b => b.next) : n.next ? [n.next] : [];
  const props = new Map();
  function prop(name, decay) {
    const k = name + decay; if (!props.has(k)) { const s = new BW.Surface(112, 112); BW.props[name](s, decay); props.set(k, s.resolve()); if (props.size > 12) props.delete(props.keys().next().value); }
    return props.get(k);
  }

  /* --------------------------------------------------------------- effects */
  function gainAt(t) {                                  // flicker: three soft dips, never a strobe
    if (fx.name !== 'flicker') return 1;
    const a = t - fx.at; if (a > 1500) return 1;
    if (disk.calm) return a < 500 ? .55 + .45 * a / 500 : 1;
    const dip = (c, w, d) => Math.abs(a - c) < w ? d : 0;
    return 1 - Math.max(dip(90, 90, .85), dip(560, 70, .6), dip(1120, 110, .75));
  }
  function shakeAt(t, k = 1) {
    if (fx.name !== 'micro_shake' || disk.calm) return [0, 0];
    const a = t - fx.at; if (a > 420) return [0, 0];
    const f = (1 - a / 420) * 3 * k, q = (a / 33) | 0;
    return [Math.round((hash(q, 1) - .5) * 2 * f), Math.round((hash(q, 2) - .5) * 1.4 * f)];
  }

  /* ------------------------------------------------------------------ mara */
  const mara = { x: 340, expr: 'neutral', blinkAt: 3000, twitchAt: 4000, on: false, seen: false };
  function maraFrame(t, decay, expr, talking) {
    const cyc = [0, 0, 1, 2, 3, 3, 2, 1], step = decay === 3 ? 430 : 560;
    const breath = cyc[((t / step) | 0) % 8];
    if (t > mara.blinkAt + 140) mara.blinkAt = t + 1800 + Math.random() * (decay > 1 ? 5200 : 3600);
    if (t > mara.twitchAt + 130) mara.twitchAt = t + 1400 + Math.random() * 4200;
    const mouth = talking ? [0, 1, 2, 1, 2, 0, 1][((t / 85) | 0) % 7] : 0;
    return BW.mara.frame({ decay, expr, breath, mouth, blink: t > mara.blinkAt, twitch: decay === 3 && t > mara.twitchAt && !disk.calm ? 1 : 0 });
  }
  /* k 0..1 dissolves her in through the Bayer matrix */
  function drawMara(f, x, y, k, gain, bottom) {
    for (let j = 0; j < f.h; j++) {
      const Y = y + j; if (Y < 0 || Y >= bottom || Y >= VH) continue;
      for (let i = 0; i < f.w; i++) {
        const X = x + i; if (X < 0 || X >= VW) continue;
        const c = f.data[j * f.w + i]; if (c === CLEAR || bayer(i, j) > k) continue;
        scr[Y * VW + X] = gain < 1 && bayer(i, j) > gain ? BLACK : c;
      }
    }
  }

  /* ---------------------------------------------------------- dialogue box */
  const PAD = 10; let LH = 11;
  function layout() {
    if (!S.node || S.mode !== 'play') { if (S.mode === 'title' || S.mode === 'card') menu(); return; }
    const w = tall ? VW - 8 : VW - 16, x = tall ? 4 : 8;
    LH = tall ? 13 : 11;
    S.lines = F.wrap(S.text, w - PAD * 2 - 4);
    const row = tall ? (VH > 440 ? 30 : 22) : coarse ? 21 : 15, n = S.node;
    const list = n.choices ? n.choices.filter(c => meets(c.if)) : [];
    const cols = n.explore && !tall ? 2 : 1, cw = Math.floor((w - PAD * 2 - (cols - 1) * 4) / cols);
    let y = PAD + 2 + S.lines.length * LH + (list.length ? 4 : 0);
    S.items = []; let c = 0, rh = 0;
    list.forEach(ch => {
      const wr = F.wrap(ch.label, cw - 18), hh = Math.max(row, wr.length * 10 + 5);
      if (cols > 1 && !ch.spot && c) { c = 0; y += rh + 2; rh = 0; }
      const wide = n.explore && !ch.spot ? w - PAD * 2 : cw;
      S.items.push({ ch, x: x + PAD + c * (cw + 4), y, w: wide, h: hh, wr, key: S.id + '>' + ch.next, used: !!(n.explore && ch.spot && S.seen[S.id + '>' + ch.spot]) });
      rh = Math.max(rh, hh); if (++c >= cols) { c = 0; y += rh + 2; rh = 0; }
    });
    if (c) y += rh + 2;
    const h = Math.max(tall ? 74 : 62, y + (list.length ? PAD - 3 : PAD));
    const by = tall ? Math.min(212, VH - 5 - h) : VH - 6 - h;
    S.items.forEach(i => i.y += by);
    box = { x, y: by, w, h };
    if (S.sel >= S.items.length) S.sel = -1;
  }
  /* fill, border and rot. The rot is static per decay: it is a stain, not an animation. */
  let skin = null;
  function boxSkin(w, h, d) {
    const k = [w, h, d].join(); if (skin && skin.k === k) return skin.b;
    const b = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, y, w - 1 - x, h - 1 - y);
      let v = .1 + .34 * clamp(1 - e / 9) + .16 * (y / h);
      v += d * .16 * Math.max(0, fbm(x / 26, y / 15, 40 + d) * 2 - .85) * (1 + d * .5) * (e < 7 ? 1 : .45);
      const hot = d >= 2 && fbm(x / 19, y / 11, 91) > (d === 3 ? .66 : .73) && e < 6 + d * 5;
      b[y * w + x] = v > bayer(x, y) ? (hot ? DRIED : d >= 1 && v > .62 && bayer(x + 1, y) < v - .5 ? VIOLET : PLUM) : BLACK;
      if (!e) {                                         // the 1px bone border, eaten away with decay
        const gap = fbm((x + y) / 9, (x - y) / 9, 12);
        const lost = d === 0 ? 0 : d === 1 ? gap > .74 : d === 2 ? gap > .6 : gap > .5;
        b[y * w + x] = lost ? (d === 3 && hash(x, y) > .55 ? DRIED : d > 1 && hash(x, y, 2) > .5 ? VIOLET : BLACK) : BONE;
      }
    }
    const runs = [0, 3, 9, 17][d];                      // seep from the top edge
    for (let i = 0; i < runs; i++) {
      const x = 4 + (hash(i, d, 5) * (w - 8) | 0), len = 3 + hash(i, d, 6) * (4 + d * 5);
      for (let y = 1; y < len; y++) if (y < h - 1) b[y * w + x] = y > len - 2 && d > 1 ? RED : d > 1 && i % 3 === 0 ? DRIED : VIOLET;
    }
    skin = { k, b }; return b;
  }
  function drawBox(t) {
    const d = S.decay, { w, h } = box; let { x, y } = box;
    const [sx, sy] = shakeAt(t, .5); x += sx; y += sy;
    const b = boxSkin(w, h, d);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pset(x + i, y + j, b[j * w + i]);
    /* speaker tag */
    const who = S.node.speaker, tw = F.width(who) + 9, tx = x + 9, ty = y - 7, m = who === 'MARA';
    fill(tx, ty, tw, 13, m ? BONE : BLACK); frame(tx, ty, tw, 13, BONE);
    if (d > 1) for (let i = 0; i < tw; i++) if (hash(i, d, 9) > (d === 3 ? .7 : .85)) pset(tx + i, ty + 12, m ? VIOLET : BLACK);
    text(who, tx + 5, ty + 3, m ? BLACK : BONE);
    /* body text */
    const X = x + PAD + 2; let Y = y + PAD + 2;
    for (const l of S.lines) {
      const n = clamp(S.shown - l.start, 0, l.text.length), part = l.text.slice(0, n);
      let q = X;
      for (let i = 0; i < part.length; i++) {
        const o = d >= 2 && hash(l.start + i, S.text.length, d) > (d === 3 ? .9 : .955) ? 1 : 0;
        for (const [a, b2] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) glyph(part[i], q + a, Y + o + b2, BLACK);
        q += F.adv(part[i]);
      }
      q = X;
      for (let i = 0; i < part.length; i++) {
        const o = d >= 2 && hash(l.start + i, S.text.length, d) > (d === 3 ? .9 : .955) ? 1 : 0;
        glyph(part[i], q, Y + o, BONE); q += F.adv(part[i]);
      }
      Y += LH;
    }
    if (S.done) S.items.forEach((it, i) => button(it, i === S.sel, t, sx, sy));
    if (S.done && !S.items.length && ((t - S.doneAt) / 450 | 0) % 2 === 0) for (let i = 0; i < 4; i++) fill(x + w - 16 + i, y + h - 10 + i, 7 - i * 2, 1, BONE);
  }
  function button(it, on, t, sx = 0, sy = 0) {
    const x = it.x + sx, y = it.y + sy, hit = S.picked === it && ((t - S.pickedAt) / 60 | 0) % 2 === 0, inv = (on && !it.used) || hit;
    fill(x, y, it.w, it.h, inv ? BONE : BLACK); frame(x, y, it.w, it.h, it.used ? PLUM : BONE);
    const col = it.used ? VIOLET : inv ? BLACK : BONE; let ty = y + Math.round((it.h - it.wr.length * 10) / 2) + 1;
    if (it.used) { for (const [a, b] of [[0, 0], [1, 1], [2, 2], [3, 3], [3, 0], [2, 1], [1, 2], [0, 3]]) pset(x + 5 + a, ty + 1 + b, col); }
    else for (let i = 0; i < 3; i++) fill(x + 5 + i, ty + 1 + i, 1, 5 - i * 2, col);
    for (const l of it.wr) { text(l.text, x + 13, ty, col); ty += 10; }
  }

  /* ------------------------------------------------------------------- hud */
  const hud = [
    { id: 'mute', label: () => disk.mute ? 'SOUND OFF' : 'SOUND ON', act: () => toggleMute() },
    { id: 'calm', label: () => disk.calm ? 'FLICKER OFF' : 'FLICKER ON', act: () => { disk.calm = !disk.calm; persist(); } },
  ];
  let hudHot = null;
  function drawHud() {
    let x = VW - 6;
    for (const b of hud) {
      const s = b.label(), w = F.width(s) + 8, h = coarse ? 19 : 13; x -= w; b.x = x; b.y = 4; b.w = w; b.h = h;
      const on = hudHot === b; fill(x, 4, w, h, on ? BONE : BLACK); if (!on) frame(x, 4, w, h, PLUM);
      text(s, x + 4, coarse ? 10 : 7, on ? BLACK : BONE); x -= 3;
    }
  }
  function toggleMute() { disk.mute = !disk.mute; persist(); audio('init'); audio('setMuted', disk.mute); }

  /* --------------------------------------------------------------- runtime */
  const meets = c => !c || Object.keys(c).every(k => (S.vars[k] || 0) >= c[k]);
  const follow = nx => Array.isArray(nx) ? nx.find(b => meets(b.if)).next : nx;
  function go(id) {
    const n = SCENES[id], t = now(); if (!n) throw new Error('missing scene ' + id);
    const moved = S.room !== n.room || S.decay !== n.decay || S.mode !== 'play';
    const hadMara = S.node && S.node.mara;
    S.mode = 'play'; S.id = id; S.node = n; S.vars.decay = n.decay; S.decay = n.decay; S.room = n.room;
    S.text = n.text; S.shown = 0; S.done = false; S.nextAt = t + (moved ? 520 : 90); S.sel = -1; S.picked = null; S.ending = null; fadeAt = 0;
    const c = stage(n.room, n.decay);
    mara.x = c.r.maraX || 340;
    if (n.mara && (!hadMara || moved)) S.maraIn = t + (moved ? 260 : 0); else if (!n.mara) S.maraIn = 0;
    if (moved) { wipe = { at: t }; placeAt = t; audio('setRoom', n.room); audio('setDecay', n.decay); }
    fx = { name: n.fx || 'none', at: t + (moved && n.fx === 'flicker' ? 380 : 0) };
    if (fx.name !== 'none' && fx.name !== 'fade_out') audio('fx', fx.name);
    if (n.mara) mara.expr = n.mara;
    live.textContent = (n.speaker === 'MARA' ? 'Mara: ' : '') + n.text;
    disk.save = { id, vars: S.vars, seen: S.seen }; persist();
    layout();
    if (n.explore && n.choices.some(c => c.spot && S.seen[id + '>' + c.spot])) complete(t);   // back in a room you were already searching
    mirror(); targets(n).slice(0, 4).forEach(warm);
  }
  function begin(save) {
    audio('init'); audio('setMuted', !!disk.mute);
    const ok = save && SCENES[save.id];
    S.vars = Object.assign({}, O.meta.defaultVariables, ok ? save.vars : null); S.seen = ok ? Object.assign({}, save.seen) : {};
    S.room = null; go(ok ? save.id : START);
  }
  function complete(t) { S.shown = S.text.length; S.done = true; S.doneAt = t; if (S.node.ending) { fadeAt = t + 500; if (S.node.fx === 'fade_out') audio('fx', 'fade_out'); } mirror(); }
  function advance() {
    const t = now(); if (S.mode !== 'play' || S.picked) return;
    if (!S.done) { if (S.shown > 0) complete(t); return; }
    if (S.node.ending) { if (t - S.doneAt > 700) card(); return; }
    if (S.items.length) { if (S.sel >= 0) pick(S.items[S.sel]); return; }
    if (t - S.doneAt < 90) return;
    go(follow(S.node.next));
  }
  function pick(it) {
    if (!it || it.used || S.picked) return;
    if (it.run) { audio('init'); audio('click'); it.run(); return; }
    if (!S.done) return;
    audio('click'); S.picked = it; S.pickedAt = now();
    for (const k in it.ch.effects || {}) S.vars[k] = (S.vars[k] || 0) + it.ch.effects[k];
    if (S.node.explore && it.ch.spot) S.seen[S.id + '>' + it.ch.spot] = 1;
    const nx = follow(it.ch.next); disk.save = { id: nx, vars: S.vars, seen: S.seen }; persist(); setTimeout(() => go(nx), 240);
  }
  function card() {
    const [a, b] = S.node.ending.split(/:\s*/); S.ending = { tag: a, name: b, letter: a.slice(-1) };
    if (!disk.endings.includes(S.ending.letter)) disk.endings.push(S.ending.letter);
    delete disk.save; persist(); S.mode = 'card'; S.cardAt = now(); S.sel = 0; audio('ending');
    live.textContent = S.node.ending; menu(); mirror();
  }
  function title() { S.mode = 'title'; S.node = null; S.titleAt = now(); S.sel = 0; S.sure = false; S.decay = 0; menu(); mirror(); }
  /* title and ending-card buttons share the choice button code */
  function menu() {
    const mk = (label, run, x, y, w) => ({ wr: [{ text: label }], label, run, x, y, w, h: tall ? 31 : coarse ? 21 : 15 });
    S.items = [];
    if (S.mode === 'title') {
      const x = tall ? 14 : 28, w = 164; let y = tall ? Math.min(VH - 92, 300) : 176;
      if (disk.save) { S.items.push(mk('Continue: ' + BW.rooms[SCENES[disk.save.id].room].name, () => begin(disk.save), x, y, w)); y += S.items[0].h + 3; }
      if (disk.other) { S.items.push(mk('Other device: ' + BW.rooms[SCENES[disk.other.id].room].name, () => { const o = disk.other; if (disk.save) disk.other = disk.save; else delete disk.other; begin(o); }, x, y, w)); y += S.items[0].h + 3; }
      S.items.push(mk(!disk.save ? 'Start' : S.sure ? 'Erase save, start over?' : 'Start over', () => { if (disk.save && !S.sure) { S.sure = true; menu(); mirror(); } else begin(); }, x, y, w));
    } else if (S.mode === 'card') {
      const w = 118, x = (VW - w) >> 1, y = tall ? (VH >> 1) + 88 : 208;
      S.items.push(mk('Restart', () => begin(), x, y, w)); S.items.push(mk('Title', () => title(), x, y + S.items[0].h + 3, w));
    }
    if (S.sel >= S.items.length) S.sel = 0;
  }
  /* real buttons for screen readers and switch users, off-screen, same actions */
  function mirror() {
    const ready = S.mode !== 'play' || S.done; srBox.textContent = '';
    if (!ready) return;
    const add = (label, f, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = f; b.onfocus = () => { if (i !== undefined) S.sel = i; }; srBox.append(b); };
    S.items.forEach((it, i) => { if (!it.used) add(it.label || it.ch.label, () => pick(it), i); });
    if (S.mode === 'play' && !S.items.length) add('Next', advance);
    hud.forEach(b => add(b.label(), () => { b.act(); mirror(); }));
  }

  /* ------------------------------------------------------------ typewriter */
  function type(t) {
    while (!S.done && t >= S.nextAt) {
      const i = S.shown, ch = S.text[i], nx = S.text[i + 1], d = S.decay;
      S.shown++;
      if (/[A-Za-z0-9]/.test(ch)) audio('blip', S.node.speaker, ch);
      let w = S.node.speaker === 'MARA' ? 30 : 27;
      if (ch === '.' && (nx === '.' || S.text[i - 1] === '.')) w = 230;
      else if (/[.?!]/.test(ch) && nx) w = 300;
      else if (ch === ',' || ch === ':') w = 140;
      else if (ch === ' ' && d >= 2 && hash(i, S.text.length) > .9) w = 130;
      if (S.shown >= S.text.length) { complete(t); return; }
      S.nextAt = Math.max(S.nextAt + w, t - 60);
    }
  }

  /* --------------------------------------------------------------- compose */
  function drawScene(t, tick) {
    const n = S.node, c = stage(S.room, S.decay), sec = tick / 12;
    work.copy(c.s); if (c.r.animate) c.r.animate(work, S.decay, sec);
    const gain = gainAt(t); work.resolve(c.l, gain, roomIdx);
    let [sx, sy] = shakeAt(t);
    const hot = n.explore && S.sel >= 0 && S.items[S.sel] && S.items[S.sel].ch.spot ? c.r.spots[S.items[S.sel].ch.spot] : null;
    if (tall) {
      const want = n.mara ? mara.x - 135 : hot ? hot[0] + hot[2] / 2 - 135 : 105 - 105 * Math.cos(t / 5200);
      cam += (clamp(want, 0, 210) - cam) * (wipe && t - wipe.at < 90 ? 1 : .12);
    } else cam = 0;
    const cx = Math.round(cam) - sx, H = Math.min(VH, tall ? 270 : 270);
    for (let y = 0; y < H; y++) for (let x = 0; x < VW; x++) { const X = clamp(x + cx, 0, 479), Y = clamp(y - sy, 0, 269); scr[y * VW + x] = roomIdx[Y * 480 + X]; }
    if (tall) for (let y = 196; y < Math.min(VH, 236); y++) for (let x = 0; x < VW; x++) if (bayer(x, y) < (y - 196) / 26) scr[y * VW + x] = BLACK;
    if (tall) fill(0, 226, VW, VH, BLACK);
    if (n.mara && S.maraIn && t > S.maraIn) {
      const talking = n.speaker === 'MARA' && !S.done && S.shown > 0 && t + 40 > S.nextAt - 60;
      const f = maraFrame(t, S.decay, n.mara, talking);
      drawMara(f, Math.round(mara.x - f.w / 2) - cx, 206 - f.h + sy, disk.calm ? 1 : (t - S.maraIn) / 320, gain, 206 + 64);
    }
    if (n.prop && BW.props[n.prop]) inset(prop(n.prop, S.decay), n.mara, sx, sy, t);
    if (n.explore && S.done) marks(c.r, cx, t);
  }
  function inset(d, withMara, sx, sy, t) {
    const x = (withMara ? (tall ? 6 : 66) : (VW - 112) >> 1) + sx, y = 34 + sy;
    fill(x - 4, y - 4, 120, 120, BLACK);
    const k = wipe ? (t - wipe.at - 300) / 300 : 1;
    for (let j = 0; j < 112; j++) for (let i = 0; i < 112; i++) if (bayer(i, j) < k) pset(x + i, y + j, d[j * 112 + i]);
  }
  function marks(room, cx, t) {
    S.items.forEach((it, i) => {
      const r = it.ch.spot && room.spots[it.ch.spot]; if (!r || it.used) return;
      const x = r[0] - cx, y = r[1], w = r[2], h = r[3];
      it.hit = [x, y, w, Math.min(h, box.y - y)];
      if (i === S.sel) {
        for (const [a, b, u, v] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]])
          for (let q = 0; q < 7; q++) { pset(a + u * q, b, BONE); pset(a, b + v * q, BONE); pset(a + u * q, b + v, BLACK); pset(a + u, b + v * q, BLACK); }
      } else {
        const X = Math.round(x + w / 2), Y = Math.round(y + h / 2), big = ((t / 600 | 0) + i) % 4 === 0 ? 3 : 2;
        for (let b = -big - 1; b <= big + 1; b++) for (let a = -big - 1; a <= big + 1; a++) { const m = Math.abs(a) + Math.abs(b); if (m <= big + 1) pset(X + a, Y + b, m === big + 1 ? BLACK : m === big || !m ? BONE : BLACK); }
      }
    });
  }
  function drawPlace(t) {
    const a = t - placeAt; if (a > 3200 || !BW.rooms[S.room]) return;
    const s = BW.rooms[S.room].name, k = a < 500 ? 0 : a > 2700 ? 1 - (a - 2700) / 500 : 1;
    if (k > 0 && (k === 1 || (t / 60 | 0) % 2)) text(s, 8, 7, BONE, BLACK);
  }
  function dissolve(k) { if (k < 1) for (let y = 0, i = 0; y < VH; y++) for (let x = 0; x < VW; x++, i++) if (bayer(x, y) >= k) scr[i] = BLACK; }

  /* huge eroded lettering for the title and the card */
  function big(s, x, y, sc, c, rot, seed = 1) {
    for (const ch of s) {
      const g = F.glyph(ch);
      for (let i = 0; i < g.length * sc; i++) for (let j = 0; j < 8 * sc; j++) {
        if (!(g[i / sc | 0] >> (j / sc | 0) & 1)) continue;
        const X = x + i, Y = y + j, v = fbm(X / 7, Y / 5, seed) + (j / (7 * sc)) * .16;
        if (v > 1.02 - rot * .5) { if (v < 1.09 - rot * .5) pset(X, Y, VIOLET); continue; }
        pset(X, Y, v > .97 - rot * .5 && bayer(X, Y) > .5 ? VIOLET : c);
      }
      x += (g.length + 1) * sc;
    }
    return x;
  }
  function snow(t, n, w0, h0, c) { for (let i = 0; i < n; i++) { const sp = 6 + hash(i, 3) * 14, y = (hash(i, 1) * h0 + t / 1000 * sp) % h0, x = hash(i, 2) * w0 + Math.sin(t / 1900 + i) * 5; pset(x | 0, y | 0, i % 3 ? c : BONE); } }
  function drawTitle(t, tick) {
    const d = disk.endings.length >= 5 ? 3 : disk.endings.length ? 2 : 0;
    const c = stage('kitchen', d); work.copy(c.s); c.r.animate && c.r.animate(work, d, tick / 12); work.resolve(c.l, .62, roomIdx);
    const cx = tall ? 40 : 0;
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      const v = tall ? clamp((y - 60) / 90) * (y < 236 ? 1 : 0) : clamp((x - 120) / 260);
      scr[y * VW + x] = y < 270 && bayer(x, y) < v ? roomIdx[y * 480 + clamp(x + cx, 0, 479)] : BLACK;
    }
    const f = maraFrame(t, d, d ? 'neutral' : 'away', false);
    if (tall) { drawMara(f, 62, 40, 1, 1, 240); for (let y = 200; y < 244; y++) for (let x = 0; x < VW; x++) if (bayer(x, y) < (y - 200) / 36) pset(x, y, BLACK); fill(0, 240, VW, VH, BLACK); }
    else drawMara(f, 262, 270 - f.h, 1, 1, 270);
    snow(t, tall ? 34 : 60, VW, VH, VIOLET);
    if (tall) { big('BAD', 14, 20, 5, BONE, .32 + d * .06); big('WINTER', 14, 246, 6, BONE, .32 + d * .06, 4); }
    else { big('BAD', 27, 36, 8, BONE, .32 + d * .06); big('WINTER', 27, 102, 6, BONE, .32 + d * .06, 4); }
    S.items.forEach((it, i) => button(it, i === S.sel, t));
    const x = tall ? 14 : 28, y = S.items[S.items.length - 1].y + S.items[0].h + 9;
    let q = text('Endings', x, y, BONE, BLACK) + 5;
    ENDINGS.forEach(l => { const on = disk.endings.includes(l); if (on) text(l, q, y, BONE, BLACK); else fill(q, y + 3, 4, 1, BONE); q += 9; });
    if (!coarse) text('M sound   F fullscreen', x, y + 13, BONE, BLACK);
    else if (installable) text('To install: Share, Add to Home Screen', x, y + 13, BONE, BLACK);
    dissolve((t - S.titleAt) / 900);
  }
  function drawCard(t) {
    scr.fill(BLACK); const w = tall ? VW - 16 : 400, h = tall ? 330 : 236, x = (VW - w) >> 1, y = (VH - h) >> 1, e = S.ending;
    frame(x, y, w, h, BONE); frame(x + 3, y + 3, w - 6, h - 6, BONE);
    for (const [a, b] of [[x, y], [x + w - 4, y], [x, y + h - 4], [x + w - 4, y + h - 4]]) fill(a, b, 4, 4, BONE);
    const mid = (s, yy, c = BONE) => text(s, (VW - F.width(s)) >> 1, yy, c);
    mid(e.tag, y + 18);
    const words = tall ? e.name.split(' ') : [e.name];
    let sc = 7; while (sc > 2 && Math.max(...words.map(s => F.width(s) * sc)) > w - 30) sc--;
    let yy = y + (tall ? 40 : 40);
    words.forEach((s, i) => { big(s, (VW - F.width(s) * sc) >> 1, yy, sc, BONE, .3, 6 + i); yy += 9 * sc; });
    const last = F.wrap(S.node.text, w - 44); let ly = tall ? Math.max(yy + 8, y + 116) : y + 104;
    last.forEach(l => { mid(l.text, ly); ly += 11; });
    let q = (VW - 5 * 14) >> 1; ly = S.items[0].y - 20;
    ENDINGS.forEach(l => { const on = disk.endings.includes(l); if (l === e.letter) { fill(q - 2, ly - 2, 9, 11, BONE); text(l, q, ly, BLACK); } else if (on) text(l, q, ly); else fill(q, ly + 3, 5, 1, BONE); q += 14; });
    S.items.forEach((it, i) => button(it, i === S.sel, t));
    dissolve((t - S.cardAt) / 1100);
  }

  let lastTick = -1, last = 0;
  function loop(t0) {
    requestAnimationFrame(loop);
    const t = now(); if (S.mode === 'play') type(t);
    const tick = (t / 41.7) | 0; if (tick === lastTick) return; lastTick = tick;   // 24 fps output, 12 fps art
    const art = tick >> 1;
    if (S.mode === 'title') drawTitle(t, art);
    else if (S.mode === 'card') drawCard(t);
    else {
      drawScene(t, art); drawPlace(t);
      if (fadeAt && t > fadeAt) dissolve(1 - (t - fadeAt) / (disk.calm ? 1500 : 5200));
      if (wipe) { const k = (t - wipe.at) / 520; dissolve(k); if (k >= 1) wipe = null; }
      drawBox(t);
      if (S.node.ending && S.done && t - S.doneAt > 14000) card();
    }
    drawHud(); present(tick);
  }

  /* ----------------------------------------------------------------- input */
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; };
  const inside = (x, y, r, g = 0) => x >= r[0] - g && y >= r[1] - g && x < r[0] + r[2] + g && y < r[1] + r[3] + g;
  const itemAt = (x, y) => {
    if (S.mode === 'play' && !S.done) return -1;
    let i = S.items.findIndex(b => !b.used && inside(x, y, [b.x, b.y, b.w, b.h], 1));
    if (i < 0 && S.mode === 'play' && S.node.explore && y < box.y) {   // smallest spot under the pointer wins
      let best = 1e9; S.items.forEach((b, j) => { if (!b.used && b.hit && inside(x, y, b.hit) && b.hit[2] * b.hit[3] < best) { best = b.hit[2] * b.hit[3]; i = j; } });
    }
    return i;
  };
  const hudAt = (x, y) => hud.find(b => inside(x, y, [b.x, b.y, b.w, b.h], coarse ? 6 : 1)) || null;
  function hover(i) { if (i !== S.sel) { S.sel = i; if (i >= 0) audio('hover'); } }
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const [x, y] = at(e); hudHot = hudAt(x, y); const i = hudHot ? -1 : itemAt(x, y);
    if (S.mode === 'play' || i >= 0) hover(i); cv.style.cursor = hudHot || i >= 0 || (S.mode === 'play' && !S.items.length) ? 'pointer' : 'default';
  });
  cv.addEventListener('pointerleave', () => { hudHot = null; });
  cv.addEventListener('click', e => {
    hudHot = null; const [x, y] = at(e), b = hudAt(x, y); if (b) { b.act(); audio('click'); return; }
    audio('init'); const i = itemAt(x, y);
    if (i >= 0) { S.sel = i; pick(S.items[i]); } else if (S.mode === 'play' && !(S.done && S.items.length)) advance();
  });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onBtn = e.target.tagName === 'BUTTON', k = e.key;
    if (k === 'm' || k === 'M') { toggleMute(); return; }
    if (k === 'f' || k === 'F') { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p && p.catch && p.catch(() => {}); } catch (_) { /* frame refuses fullscreen */ } return; }
    if (onBtn && (k === 'Enter' || k === ' ')) return;
    const ready = S.mode !== 'play' || S.done;
    const step = d => { if (!ready || !S.items.length) return; let i = S.sel; for (let q = 0; q < S.items.length; q++) { i = i < 0 ? (d > 0 ? 0 : S.items.length - 1) : (i + d + S.items.length) % S.items.length; if (!S.items[i].used) break; } hover(i); };
    const cols = S.mode === 'play' && S.node.explore && !tall ? 2 : 1;
    if (k === 'ArrowDown') { step(S.sel < 0 ? 1 : cols); e.preventDefault(); }
    else if (k === 'ArrowUp') { step(-cols); e.preventDefault(); }
    else if (k === 'ArrowRight') step(1); else if (k === 'ArrowLeft') step(-1);
    else if (/^[1-9]$/.test(k)) { const it = S.items[k - 1]; if (ready && it && !it.used) { S.sel = k - 1; pick(it); } }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (e.repeat) return; audio('init'); if (S.mode === 'play') advance(); else pick(S.items[S.sel]); }
  });
  new ResizeObserver(fit).observe(document.body); addEventListener('orientationchange', () => setTimeout(fit, 250));

  BW.game = { S, SCENES, go, begin, pick, advance, title, disk, cloud, box: () => box, hud, view: () => ({ VW, VH, tall }), scr: () => scr };
  title(); fit(); requestAnimationFrame(loop); cloud.open();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) { /* not offered here */ }
})();
