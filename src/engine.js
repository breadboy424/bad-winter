/* BAD WINTER :: engine.js : story runtime, compositor, UI, input */
(function () {
  const BW = globalThis.BW, F = BW.font, { clamp, bayer, hash, fbm } = BW;
  const BLACK = 0, BONE = 1, PLUM = 2, VIOLET = 3, DRIED = 4, RED = 5, CLEAR = 255;
  const cv = document.getElementById('screen'), ctx = cv.getContext('2d', { alpha: false });
  const panel = document.getElementById('panel'), pctx = panel.getContext('2d', { alpha: false }), dialogue = document.getElementById('dialogue');
  const tube = document.getElementById('tube'), live = document.getElementById('live'), srBox = document.getElementById('sr-choices');
  const audio = (m, ...a) => { try { BW.audio && BW.audio[m] && BW.audio[m](...a); } catch (e) { console.warn('audio', m, e); } };

  /* everything this file starts, it can stop: listeners go with `halt`, and nothing that was still waiting writes a save afterwards */
  const halt = new AbortController(), gone = halt.signal, on = (el, ev, f, o) => el.addEventListener(ev, f, Object.assign({ signal: gone }, o));

  /* ------------------------------------------------------------------ story */
  const O = BW.STORY, E = BW.EXPANSION, SCENES = {};
  for (const id in O.scenes) SCENES[id] = Object.assign({}, O.scenes[id], E.splices[id], E.stage[id]);
  for (const id in E.scenes) SCENES[id] = E.scenes[id];
  const ENDINGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'], NAMES = {};
  for (const n of Object.values(SCENES)) if (n.ending) NAMES[n.ending[7]] = n.ending.slice(10);
  const CHOICES = Object.values(SCENES).flatMap(n => n.choices || []);
  const NOTES = [...new Set(CHOICES.map(c => c.note).filter(Boolean))];
  const START = 's1_start';

  /* ------------------------------------------------------------------ save */
  const KEY = 'badwinter.v1';
  const disk = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
  /* letters have moved twice: THE SAME ROOM took D, then UNIGNORABLE took E. NINETY SECONDS was D, then E, now G */
  const letters = r => { const l = Array.isArray(r.endings) ? r.endings : [], to = r.v >= 3 ? {} : r.v === 2 ? { E: 'G' } : { D: 'G', E: 'F' }; return l.map(x => to[x] || x); };
  disk.endings = letters(disk); disk.v = 3;
  disk.read = disk.read && typeof disk.read === 'object' ? disk.read : {};     // lines already seen, for the fast restart
  /* how many winters. Counted when an ending has been seen and a new one is started */
  disk.playthroughs = Math.max(0, disk.playthroughs | 0); if (disk.finished === undefined) disk.finished = disk.endings.length > 0;
  /* scenes get cut. A save that was standing in one goes on from the nearest thing that is still there */
  const mend = v => { for (const k of ['clues', 'said']) if (v && Array.isArray(v[k])) v[k] = v[k].map(c => E.renamed[c] || c); return settle(v); };
  const settle = v => { if (v && typeof v === 'object' && typeof v.id === 'string' && !Object.hasOwn(SCENES, v.id)) { const to = E.moved[v.id.slice(0, 2)]; if (to) v.id = to; v.spot = null; } return v; };
  mend(disk.save); mend(disk.other);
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
        const uid = await user.id(); if (!uid || gone.aborted) return;
        const doc = db.doc('data/users/' + uid + '/save');
        /* wait for an answer the store has confirmed: a cached copy may be older than another phone's save */
        const snap = await new Promise((ok, no) => { let off = null, got = false; off = doc.onSnapshot(v => { if (got || v.metadata.fromCache) return; got = true; ok(v); if (off) off(); }, no); if (got) off(); else gone.addEventListener('abort', () => off()); }); if (gone.aborted) return;
        const far = snap.exists ? snap.data() : null;
        if (far) {
          for (const l of letters(far)) if (ENDINGS.includes(l) && !disk.endings.includes(l)) disk.endings.push(l);
          for (const id of (far.read || '').split(' ')) if (Object.hasOwn(SCENES, id)) disk.read[id] = 1;
          disk.playthroughs = Math.max(disk.playthroughs, far.playthroughs | 0); if ((far.at || 0) > bootAt && far.finished !== undefined) disk.finished = !!far.finished;
          if ((far.at || 0) > bootAt) {                 // another device played more recently
            const sv = far.save ? mend(JSON.parse(far.save)) : null;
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
      try { await this.doc.set({ v: 3, playthroughs: disk.playthroughs, finished: !!disk.finished, read: Object.keys(disk.read).join(' '), at: disk.at || 0, endings: disk.endings.slice(), save: disk.save ? JSON.stringify(disk.save) : '' }); this.fails = 0; }
      catch (e) { this.dirty = true; this.fails = (this.fails || 0) + 1; }
      this.busy = false; if (this.dirty && this.fails < 4) gone.aborted ? this.flush() : this.push();
    }
  };
  /* iOS kills background pages without warning: write everything the moment we lose the screen */
  const leave = () => { local(); cloud.flush(); };
  on(window, 'pagehide', leave);
  on(document, 'visibilitychange', () => { if (document.hidden) leave(); });
  const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (disk.calm === undefined) disk.calm = lessMotion;

  /* ----------------------------------------------------------------- state */
  const S = {
    mode: 'title', id: null, node: null, vars: {}, seen: {},
    clues: [], said: [], marks: {}, loop: 0, fast: false, spot: null, shut: false, cols: 1,      // what was found, what was said to her, where you can jump back to
    text: '', lines: [], shown: 0, nextAt: 0, done: false, doneAt: 0,
    items: [], sel: -1, picked: null, busyUntil: 0,
    room: null, decay: 0, maraIn: 0, marking: 0, ending: null,
  };
  const now = () => performance.now();
  let fx = { name: 'none', at: 0 }, wipe = null, fadeAt = 0, placeAt = -1e9, cam = 105, pan = 0;

  /* ------------------------------------------------------------- the screen */
  let VW = 480, VH = 270, tall = false, scr = new Uint8Array(VW * VH), img = null, px32 = null, box = null, K = 2, split = 0, lift = 0, near = false, bar = 0;
  /* searching a room: the camera steps in, so the room is wider than the screen and you have to look around */
  const looking = () => S.mode === 'title' || (S.mode === 'play' && !!S.node && !S.node.mirror && !!(S.node.explore || S.spot || (!tall && closeUp())));
  /* wide screens step in so there's somewhere else to look, unless the answers would cover her face */
  const closeUp = () => !!S.node.stare && options(S.node).length <= 3;
  const installable = !!document.querySelector('link[rel=manifest]') && /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
  const coarse = matchMedia('(pointer: coarse)').matches;
  function fit() {
    const b = document.body, pad = (el, k) => parseFloat(getComputedStyle(el)['padding' + k]) || 0;   // safe-area insets
    const w = Math.max(1, b.clientWidth - pad(b, 'Left') - pad(b, 'Right')), dpr = window.devicePixelRatio || 1;
    tall = b.clientHeight > w * 1.12; b.classList.toggle('tall', tall);
    const seen = near, wide = VW; near = looking();
    const foot = pad(dialogue, 'Bottom'), h = Math.max(1, b.clientHeight - pad(b, 'Top') - pad(b, 'Bottom') - foot);
    if (tall) {
      /* phone: a whole number of device pixels per game pixel, picked so the room and the box both fit without scaling either */
      const want = clamp(w / h * 420, 214, 270); let best = null;
      for (let n = 1; n < 12; n++) { const v = Math.floor(w * dpr / n); if (v >= 208 && v <= 290 && (!best || Math.abs(v - want) < Math.abs(best.v - want))) best = { n, v }; }
      VW = best ? best.v : Math.round(want); K = best ? best.n / dpr : w / VW; VH = clamp(Math.floor(h / K), 240, 560);
      if (near) {                                       // floor to ceiling fills the screen, with a strip left for the way out
        best = null; for (let n = 1; n < 24; n++) { const v = Math.floor(w * dpr / n), q = Math.abs(h * dpr / n - 324); if (v >= 172 && v <= 400 && (!best || q < best.q)) best = { n, v, q }; }
        if (best) { VW = best.v; K = best.n / dpr; VH = clamp(Math.floor(h / K), 200, 560); }
      }
    } else {
      VW = 480; VH = 270;
      let k = Math.min(w * dpr / VW, h * dpr / VH);
      /* whole device pixels only, so no uneven rows; dense screens may use the full width instead */
      if (k >= 1.9 && (dpr < 1.5 || Math.floor(k) / k > .9)) k = Math.floor(k + .02);
      K = k / dpr;
      if (near) {                                       // same frame on the page, bigger pixels in it
        const W = 480 * k, H = 270 * k, n = Math.max(1, [Math.floor(W / 350), Math.ceil(W / 350)].sort((a, b) => Math.abs(W / a - 350) - Math.abs(W / b - 350))[0]);
        VW = Math.min(480, Math.floor(W / n + .01)); VH = Math.min(270, Math.floor(H / n + .01)); K = n / dpr;
      }
    }
    tube.style.width = VW * K + 'px'; tube.style.height = VH * K + foot + 'px'; tube.style.setProperty('--px', K + 'px');
    scr = new Uint8Array(VW * VH); img = ctx.createImageData(VW, VH); px32 = new Uint32Array(img.data.buffer); split = -1;
    if (near === seen && VW !== wide) cam = aim.x = clamp(cam + (wide - VW) / 2, 0, 480 - VW);      // phone turned: keep looking at the same thing
    layout();
  }
  /* three brightness variants of the same six colours: that is all the film grain is */
  const LUT = [-7, 0, 6].map(d => new Uint32Array(BW.RGB.map(c => { const q = c.map(v => clamp(v + d, 0, 255)); return (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; })));
  const GRAIN = new Uint8Array(65536).map((_, i) => { const r = hash(i, 7, 3); return r < .13 ? 0 : r > .87 ? 2 : 1; });
  function present(tick) {
    let g = (hash(tick, 1) * 65535) | 0;
    for (let i = 0; i < scr.length; i++) { g = (g + 1) & 65535; px32[i] = LUT[GRAIN[g]][scr[i]]; }
    /* one picture, two canvases: everything above the dialogue on the stage, the rest in the pinned panel */
    const cut = S.mode === 'play' && box && !dark(now()) ? clamp(box.y - 9, 1, VH) : VH;
    if (cut !== split) { split = cut; cv.width = VW; cv.height = cut; panel.width = VW; panel.height = Math.max(1, VH - cut); panel.style.height = (VH - cut) * K + 'px'; }
    ctx.putImageData(img, 0, 0); if (cut < VH) pctx.putImageData(img, 0, -cut);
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
    const wear = decay ? 0 : Math.min(S.loop, 2), k = room + decay + wear; let c = cache.get(k);
    if (!c) {
      const s = new BW.Surface(480, 270), l = new BW.Light(480, 270, 1), r = BW.rooms[room];
      r.paint(s, decay); r.light(l, decay); BW.act(s, l, decay, room); if (wear) BW.wear(s, room, wear); c = { s, l, r };
      cache.set(k, c); if (cache.size > 8) cache.delete(cache.keys().next().value);
    }
    return c;
  }
  function warm(id) {                                   // paint the next room before it is needed
    const n = SCENES[id]; if (!n || !n.room || cache.has(n.room + n.decay + (n.decay ? 0 : Math.min(S.loop, 2)))) return;
    (window.requestIdleCallback || (f => setTimeout(f, 60)))(() => { if (!gone.aborted) stage(n.room, n.decay); });
  }
  const targets = n => n.choices ? n.choices.map(c => c.next) : Array.isArray(n.next) ? n.next.map(b => b.next) : n.next ? [n.next] : [];
  const props = new Map();
  function prop(name, decay) {
    const wear = decay ? 0 : Math.min(S.loop, 2), k = name + decay + wear; if (!props.has(k)) { const s = new BW.Surface(112, 112); BW.props[name](s, decay); if (wear) BW.wearProp(s, name, wear); props.set(k, s.resolve()); if (props.size > 12) props.delete(props.keys().next().value); }
    return props.get(k);
  }

  /* --------------------------------------------------------------- effects */
  function gainAt(t) {                                  // flicker: three soft dips, never a strobe
    if (fx.name === 'dip') { const a = t - fx.at; return a < 0 || a > 160 || disk.calm ? 1 : a < 80 ? .55 : .8; }      // the bulb, once
    if (fx.name !== 'flicker') return 1;
    const a = t - fx.at; if (a > 1500) return 1;
    if (disk.calm) return a < 500 ? .55 + .45 * a / 500 : 1;
    const dip = (c, w, d) => Math.abs(a - c) < w ? d : 0;
    return 1 - Math.max(dip(90, 90, .85), dip(560, 70, .6), dip(1120, 110, .75));
  }
  function shakeAt(t, k = 1) {
    if (fx.name !== 'micro_shake' || disk.calm) return [0, 0];
    const a = t - fx.at; if (a > 420 || a < 0) return [0, 0];
    const f = (1 - a / 420) * 3 * k, q = (a / 33) | 0;
    return [Math.round((hash(q, 1) - .5) * 2 * f), Math.round((hash(q, 2) - .5) * 1.4 * f)];
  }

  /* ------------------------------------------------------------------ mara */
  const mara = { x: 340, expr: 'neutral', blinkAt: 3000, twitchAt: 4000, on: false, seen: false };
  function maraFrame(t, decay, expr, talking) {
    /* by the end her face runs a quarter of a second behind her voice, and goes on a little after it */
    if (decay === 3) {
      if (talking !== mara.voice) { mara.voice = talking; mara.turn = t; if (!talking) { mara.twitchAt = Math.min(mara.twitchAt, t + 210); mara.blinkAt = Math.min(mara.blinkAt, t + 330); } }
      if (t - mara.turn > 240) mara.lips = talking; talking = !!mara.lips;
    }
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
    if (near !== looking()) { fit(); return; }
    if (!S.node || S.mode !== 'play') { if (S.mode !== 'play') menu(); return; }
    const w = tall ? VW - 8 : VW - 16, x = tall ? 4 : 8;
    LH = tall ? 13 : 11;
    S.lines = F.wrap(S.text, w - PAD * 2 - 4);
    const n = S.node, row = Math.min(tall ? 40 : 36, Math.ceil(44 / K)), gap = tall ? 4 : 3;     // 44 css px is the smallest thing a thumb hits reliably
    const list = n.choices ? options(n) : [], real = list.filter(o => o.ch).length;
    bar = 0; if (n.explore) { search(list, x, w, row); return; }
    /* phones: full width, one under another */
    const cols = !tall && real > 3 ? 2 : 1, cw = Math.floor((w - PAD * 2 - (cols - 1) * gap) / cols);
    let y = PAD + 2 + S.lines.length * LH + (list.length ? 5 : 0); const top = y;
    S.items = []; S.cols = cols; let c = 0, rh = 0;
    const br = () => { if (c) { c = 0; y += rh + gap; rh = 0; } };
    list.forEach(({ ch, why }) => {
      const wide = !ch || (cols > 1 && !ch.clue && ch === n.choices[n.choices.length - 1]); if (wide) br();
      const iw = wide ? w - PAD * 2 : cw, wr = F.wrap(why || (ch.clue ? '[' + ch.clue + '] ' : '') + ch.label, iw - (why ? 4 : 18));
      const hh = why ? wr.length * 10 + 5 : Math.max(row, wr.length * 10 + 5);
      S.items.push({ ch, why, x: x + PAD + c * (cw + gap), y, w: iw, h: hh, wr, used: !!why });
      rh = Math.max(rh, hh); c++; if (wide || c >= cols) br();
    });
    br();
    const need = y + (list.length ? PAD - gap : PAD), least = near ? (tall ? 78 : 48) : tall ? Math.max(118, VH - 250) : 62, h = Math.max(least, need), by = VH - (tall ? 1 : 6) - h;
    lift = near ? rise(row) : tall ? clamp(VH - 1 - least - 212, 0, 44) : 0;            // spare rows go above the room, under the buttons in the corner
    S.items.forEach(i => i.y += by + (tall ? h - need : 0));
    box = { x, y: by, w, h };
    if (S.sel >= S.items.length || (S.items[S.sel] && S.items[S.sel].used)) S.sel = -1;
  }
  const rise = row => tall ? clamp(Math.round((VH - row - 8 - 214) * .45), 0, 48) : 0;
  /* a room being searched: the things in it are the buttons. The box only holds the opening line, and goes when tapped;
     the way out stays in the corner the whole time */
  function search(list, x, w, row) {
    const room = BW.rooms[S.room], pt = S.sel >= 0 && S.items[S.sel] ? S.items[S.sel].ch : null; S.cols = 1; S.items = [];
    for (const { ch } of list) {
      if (ch.spot) S.items.push({ ch, spot: room.spots[ch.spot], tag: '[' + ch.label.replace(/^(The|Her|My|That|Behind the) /, '').toUpperCase() + ']', used: !!S.seen[S.id + '>' + ch.spot], old: !!disk.read[ch.next] || !!disk.read[ch.next + '@1'] || !!disk.read[ch.next + '@2'],      // red until some winter you've looked at it
        x: -99, y: -99, w: 0, h: 0, wr: [] });
    }
    S.items.sort((a, b) => a.spot[0] + a.spot[2] / 2 - b.spot[0] - b.spot[2] / 2);
    for (const { ch } of list) if (!ch.spot) { const s = ch.go || 'CONTINUE', bw = F.width(s) + 22; S.items.push({ ch, out: true, wr: [{ text: s }], x: VW - bw - 5, y: VH - row - 4, w: bw, h: row }); }
    bar = row + 8; lift = rise(row);
    const h = PAD * 2 + 1 + S.lines.length * LH, by = VH - bar - h;
    box = S.shut ? { x, y: VH + 9, w, h: 0 } : { x, y: by, w, h };
    S.sel = pt ? S.items.findIndex(i => i.ch === pt) : -1;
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
    if (S.node.spiral && bare()) { fragments(t, sx, sy); return; }
    if (S.node.spiral) BW.spiral.box(w, h, clamp((S.sp - 1) / 2), t, disk.calm, (i, j, c) => pset(x + i, y + j, c));
    else { const b = boxSkin(w, h, d); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) pset(x + i, y + j, b[j * w + i]); }
    /* speaker tag */
    const who = S.node.tag ? 'MARA / ME' : S.node.speaker, tw = F.width(who) + 9, tx = x + 9, ty = y - 7, m = who === 'MARA';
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
    if (S.done && !S.node.explore) S.items.forEach((it, i) => button(it, i === S.sel, t, sx, sy));
    if (S.done && (!S.node.choices || S.node.explore) && ((t - S.doneAt) / 450 | 0) % 2 === 0) for (let i = 0; i < 4; i++) fill(x + w - 16 + i, y + h - 10 + i, 7 - i * 2, 1, BONE);
  }
  /* a line with nothing round it. The name over it doesn't stay the same person */
  function fragments(t, sx, sy) {
    const s = S.text.slice(0, S.shown), [x, y, w] = wordsAt(), put = (q, X, Y) => { for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) text(q, X + a, Y + b, BLACK); text(q, X, Y, BONE); };
    if (S.node.tag === 'both') { const q = t / 390 | 0, r = hash(q, 77), who = disk.calm ? 'MARA / ME' : r < .42 ? 'MARA' : r < .84 ? 'ME' : 'MARA / ME'; put(who, ((VW - F.width(who)) >> 1) + sx, y - 6 + sy); }
    put(s, x + sx, y + 10 + sy);
    if (S.done && !S.node.hard && ((t - S.doneAt) / 450 | 0) % 2 === 0) for (let i = 0; i < 4; i++) fill((VW >> 1) - 3 + i, y + 26 + i, 7 - i * 2, 1, BONE);
  }
  function button(it, on, t, sx = 0, sy = 0) {
    if (it.why) { let ty = it.y + sy + 3; for (const l of it.wr) { text(l.text, it.x + sx + 2, ty, BONE); ty += 10; } return; }   // a shut door, and why
    const x = it.x + sx, y = it.y + sy, hit = S.picked === it && t - S.pickedAt < 260 && ((t - S.pickedAt) / 60 | 0) % 2 === 0, inv = (on && !it.used) || hit;
    fill(x, y, it.w, it.h, inv ? BONE : BLACK); frame(x, y, it.w, it.h, it.used ? PLUM : BONE);
    const col = it.used ? VIOLET : inv ? BLACK : BONE; let ty = y + Math.round((it.h - it.wr.length * 10) / 2) + 1;
    if (it.used) { for (const [a, b] of [[0, 0], [1, 1], [2, 2], [3, 3], [3, 0], [2, 1], [1, 2], [0, 3]]) pset(x + 5 + a, ty + 1 + b, col); }
    else for (let i = 0; i < 3; i++) fill(x + 5 + i, ty + 1 + i, 1, 5 - i * 2, col);
    const tag = it.ch && it.ch.clue ? it.ch.clue.length + 2 : 0;
    if (tag && !inv) { frame(x + 1, y + 1, it.w - 2, it.h - 2, BONE); for (const [a, b] of [[0, 0], [it.w - 4, 0], [0, it.h - 4], [it.w - 4, it.h - 4]]) fill(x + a, y + b, 4, 4, RED); }
    it.wr.forEach((l, i) => { const g = i ? 0 : tag; if (g) { const q = text(l.text.slice(0, g), x + 13, ty, inv ? DRIED : RED); text(l.text.slice(g), q, ty, col); } else text(l.text, x + 13, ty, col); ty += 10; });
  }

  /* ------------------------------------------------------------------- hud */
  const hud = [
    { id: 'mute', label: () => disk.mute ? 'AUDIO: OFF' : 'AUDIO: ON', act: () => toggleMute() },
    { id: 'calm', label: () => disk.calm ? 'FLICKER OFF' : 'FLICKER ON', act: () => { disk.calm = !disk.calm; persist(); } },
  ];
  /* only on the title, only when there is something to go back on: small, up with the switches, out of the way */
  const other = [
    { id: 'over', when: () => !!disk.save, label: () => S.sure ? 'SURE?' : 'START OVER', act: () => { if (S.sure) begin(); else { S.sure = true; mirror(); } } },
    { id: 'jump', when: () => jumps().length > 0, label: () => 'JUMP BACK', act: () => choose('title') },
    { id: 'other', when: () => !!disk.other, label: () => 'OTHER DEVICE', act: () => { const o = disk.other; if (disk.save) disk.other = disk.save; else delete disk.other; begin(o); } },
    { id: 'home', when: () => !!BW.home, label: () => 'OTHER GAME', act: () => BW.home() },
  ];
  const switches = () => S.mode === 'title' ? hud.concat(other.filter(b => b.when())) : hud;
  let hudHot = null;
  function drawHud() {
    let x = VW - 6, y = 4;
    for (const b of switches()) {
      const s = b.label(), w = F.width(s) + 8, h = coarse ? 19 : 13; if (x - w < 4 || b === other[0]) { x = VW - 6; y += h + 4; } x -= w; b.x = x; b.y = y; b.w = w; b.h = h;
      const on = hudHot === b; fill(x, y, w, h, on ? BONE : BLACK); if (!on) frame(x, y, w, h, PLUM);
      text(s, x + 4, y + (coarse ? 6 : 3), on ? BLACK : BONE); x -= 3;
    }
  }
  function toggleMute() { disk.mute = !disk.mute; persist(); audio('init'); audio('setMuted', disk.mute); }

  /* --------------------------------------------------------------- runtime */
  const meets = c => !c || Object.keys(c).every(k => (S.vars[k] || 0) >= c[k]);
  const did = f => !!S.seen['flag>' + f];
  const follow = nx => Array.isArray(nx) ? nx.find(b => meets(b.if) && (!b.clue || S.clues.includes(b.clue)) && (!b.flag || did(b.flag)) && (!b.run || S.loop >= b.run)).next : nx;
  /* clues: found by looking, spent by saying them to her */
  const canSay = c => S.clues.includes(c.clue) && (c.again || !S.said.includes(c.clue));
  const gate = ch => ((E.gates[S.id] || {})[ch.next]) || {};
  /* what a way out costs. Only things you can remember doing */
  const NEED = { told: v => S.said.includes(v), said: v => S.said.length >= v, mute: () => !S.said.length, clue: v => S.clues.includes(v), flag: did, unsaid: v => !S.said.includes(v) };
  const open = g => !g.need || Object.keys(g.need).every(k => NEED[k](g.need[k]));
  const looked = id => (SCENES[id].choices || []).filter(c => c.spot && S.seen[id + '>' + c.spot]).length;
  function options(n) {
    const out = [], asks = n.choices.filter(c => c.clue);
    for (const ch of n.choices) {
      if (!meets(ch.if) || (ch.clue && !canSay(ch)) || (ch.run || 0) > S.loop || (ch.have && !S.clues.includes(ch.have))) continue;
      const g = gate(ch); out.push(g.why && !open(g) ? { why: g.why.replace('{n}', ['none', 'one', 'two', 'three'][S.said.length] || S.said.length) } : { ch });
    }
    if (asks.length > 2 && !asks.some(c => S.clues.includes(c.clue))) out.unshift({ why: '(Nothing to bring up. Look around the room first.)' });
    return out;
  }
  const copy = o => JSON.parse(JSON.stringify(o));
  const record = id => ({ id, vars: S.vars, seen: S.seen, clues: S.clues, said: S.said, marks: S.marks, fast: S.fast, spot: S.spot, loop: S.loop });
  /* the same scene a second or third time round: some lines wear down */
  const worn = id => S.loop && E.again[id] ? E.again[id][Math.min(S.loop, 2) - 1] : null;
  const readKey = id => worn(id) ? id + '@' + Math.min(S.loop, 2) : id;
  /* the word that shows for a moment when something counted, and the colour that runs round the edge with it */
  let pulse = null;
  const say = (word, col) => { pulse = { word, col, at: now() }; };
  const dark = t => S.node && S.node.cut && t - S.cutAt < 950;          // the cut to the mirror: nothing on screen at all
  function go(id) {
    const t = now(); let n;
    for (let q = 0; q < 200; q++) {
      n = SCENES[id]; if (!n) throw new Error('missing scene ' + id);
      if (n.explore && looked(id) >= n.limit) { id = n.call; S.spot = null; }                              // that's all the time there was
      else if (S.fast && !S.spot && disk.read[readKey(id)] && n.next && !n.mirror && !(n.spiral >= 3)) id = follow(n.next);                  // fast restart: straight to the next choice or new line
      else break;
    }
    n = Object.assign({}, n, worn(id));
    if (n.explore) S.spot = null;
    const was = near; const moved = S.room !== n.room || S.decay !== n.decay || S.mode !== 'play';
    const hadMara = S.node && S.node.mara, stuck = !moved && S.node && S.node.spiral;
    S.sp = n.spiral ? S.sp || (S.mode === 'play' && S.room ? 1 : n.spiral) : 0; S.at = t;
    S.mode = 'play'; S.id = id; S.node = n; S.vars.decay = n.decay; S.decay = n.decay; S.room = n.room;
    S.text = n.text; S.shown = 0; S.shut = !!n.explore && (n.choices.some(c => c.spot && S.seen[id + '>' + c.spot]) || (S.fast && !!disk.read[readKey(id)])); S.done = false; S.nextAt = t + (moved ? 520 : 90); S.sel = -1; S.picked = null; S.ending = null; fadeAt = 0;
    S.rub = 0; S.rung = 0; S.ringAt = 0; S.away = 0; S.held = 0; S.turnable = false;
    const c = stage(n.room, n.decay);
    mara.x = c.r.maraX || 340;
    if (n.cut) { S.cutAt = t; S.cutFrame = scr.slice(); }
    if (E.marks.some(m => m[0] === id) && !(n.explore && looked(id))) S.marks[id] = copy({ vars: S.vars, seen: S.seen, clues: S.clues, said: S.said });
    if (n.mara && (!hadMara || moved)) S.maraIn = stuck ? 1 : t + (moved ? 260 : 0); else if (!n.mara) S.maraIn = 0;
    if (n.mirror) { wipe = null; placeAt = -1e9; if (n.cut) S.nextAt = t + 1350; }
    else if (moved) { wipe = { at: t }; placeAt = t; audio('setRoom', n.room); audio('setDecay', n.decay); }
    fx = { name: n.fx || 'none', at: t + (moved && n.fx === 'flicker' ? 380 : 0) };
    /* before she snaps, everything else in the room stops */
    S.hush = 0;
    if (fx.name === 'micro_shake' && n.speaker === 'MARA') { S.hush = fx.at = S.nextAt = t + (moved ? 1500 : 1300); audio('hush', moved ? 1.5 : 1.3); }
    else if (fx.name !== 'none' && fx.name !== 'fade_out' && fx.name !== 'dip') audio('fx', fx.name);
    if (n.hold) S.nextAt += n.hold;
    if (n.mirror) audio('mirror', true);
    audio('spiral', n.spiral ? Math.floor(n.spiral) : 0);
    if (n.mara) mara.expr = n.mara;
    live.textContent = (n.speaker === 'MARA' && !n.tag ? 'Mara: ' : '') + n.text;
    disk.save = record(id); persist();
    layout();
    if (near !== was && !n.mirror) { wipe = { at: t }; S.nextAt = Math.max(S.nextAt, t + 420); if (near) { cam = aim.x = (480 - VW) / 2; pan = aim.y = 0; } }      // stepping in or out: cover the change of distance
    else if (near && moved && n.explore) { cam = aim.x = (480 - VW) / 2; pan = aim.y = 0; }
    if (n.explore && looked(id) === n.limit - 1) say(n.warn, BONE);
    if (staring() && !disk.turned) say('You can look away.', BONE);
    if (S.shut) complete(t);                            // back in a room you were already searching
    mirror(); targets(n).slice(0, 4).forEach(warm);
  }
  let going = 0;
  /* an ending was reached and now there's a new winter, from the start or from the middle */
  const again = () => { if (disk.finished) { disk.playthroughs++; disk.finished = false; } };
  function begin(save, fast) {
    clearTimeout(going);
    audio('init'); audio('setMuted', !!disk.mute);
    const ok = save && SCENES[save.id];
    S.vars = Object.assign({}, O.meta.defaultVariables, ok ? save.vars : null); S.seen = ok ? Object.assign({}, save.seen) : {};
    S.clues = ok ? (save.clues || []).filter(k => NOTES.includes(k)) : []; S.said = ok ? (save.said || []).slice() : []; S.marks = ok ? copy(save.marks || {}) : {};
    S.fast = fast !== undefined ? fast : !!(ok && save.fast); S.spot = ok && save.spot || null; pulse = null;
    if (!ok) again();
    S.loop = ok && save.loop !== undefined ? save.loop : ok ? 0 : disk.playthroughs; audio('setWear', S.loop);
    S.room = null; S.ear = -1; go(ok ? save.id : START);
  }
  function complete(t) { S.shown = S.text.length; S.done = true; S.doneAt = t; disk.read[readKey(S.id)] = 1; if (S.node.ending && !S.node.hard) { fadeAt = t + 300; if (S.node.fx === 'fade_out') audio('fx', 'fade_out'); } mirror(); }
  function advance() {
    const t = now(); if (S.mode !== 'play' || S.picked || dark(t)) return;
    if (!S.done) { land(); complete(t); return; }              // first tap: the whole line. Second tap: the next one
    if (S.node.ending) { if (t - S.doneAt > 400) card(); return; }
    if (S.node.choices) { if (S.sel >= 0) pick(S.items[S.sel]); else if (S.node.explore && !S.shut) { S.shut = true; layout(); tip(); } return; }
    if (t - S.doneAt < 40) return;
    go(follow(S.node.next));
  }
  function pick(it) {
    if (!it || S.picked) return;
    if (it.used) { if (it.spot) { told = { it, at: now() }; audio('hover'); } return; }
    if (it.run) { audio('init'); audio('click'); it.run(); return; }
    if (!S.done) { if (!S.node.explore) return; complete(now()); }
    if (it.ch.scrub && S.rub < 1) { rub(.17); if (S.rub < 1) return; }
    audio('click'); S.picked = it; S.pickedAt = now();
    const ch = it.ch, e = ch.effects || {}, was = S.node;
    for (const k in e) S.vars[k] = (S.vars[k] || 0) + e[k];
    if (ch.clue) { if (!S.said.includes(ch.clue)) S.said.push(ch.clue); say('Said it.', RED); }
    else if (e.denial && e.resentment) say('Let it go. Kept count.', VIOLET);
    else if (e.denial) say('Let it go.', VIOLET);
    else if (e.resentment) say('Kept count.', RED);
    if (was.explore && ch.spot) { S.seen[S.id + '>' + ch.spot] = 1; S.spot = ch.spot; }
    else if (was.explore && looked(S.id) < 2) { S.vars.denial++; say("Didn't look.", VIOLET); }
    if (ch.note && !S.clues.includes(ch.note)) { S.clues.push(ch.note); say('[NOTED: ' + ch.note + ']', BONE); }
    if (ch.flag) S.seen['flag>' + ch.flag] = 1;
    const g = gate(ch), nx = g.to && open(g) ? g.to : follow(ch.next);
    disk.save = record(nx); persist();
    const cut = SCENES[nx].cut; if (cut) audio('hush', 2);                       // the quiet gets there first, with her still on the screen
    going = setTimeout(() => go(nx), cut ? 1000 : 240);
  }
  /* hold it, or keep tapping it. k 0..1, and at 1 it is as clean as it's going to get */
  let rubbedAt = 0;
  function rub(d) {
    if (S.rub >= 1) return; const t = now(); S.rub = Math.min(1, S.rub + d);
    if (t - rubbedAt > 150) { rubbedAt = t; audio('fx', 'scrub'); }
  }
  /* looking anywhere but at her, while she's talking to you */
  const staring = () => S.mode === 'play' && !!S.node && !!S.node.stare && !S.picked && (tall || near);
  function snap() {
    const to = S.node.stare; S.picked = { ch: { next: to } }; S.pickedAt = now(); S.vars.resentment++; disk.turned = 1;
    say('Looked away.', RED); disk.save = record(to); persist(); if (ptr) { ptr.drag = false; ptr.moved = true; } aim.v = 0; go(to);
  }
  function card() {
    const [a, b] = S.node.ending.split(/:\s*/); S.ending = { tag: a, name: b, letter: a.slice(-1) };
    disk.finished = true; if (!disk.endings.includes(S.ending.letter)) disk.endings.push(S.ending.letter);
    delete disk.save; disk.last = copy(S.marks); persist(); S.mode = 'card'; S.cardAt = S.node.hard ? -1e9 : now(); S.sel = 0; if (S.node.hard) audio('spiral', 0, true); S.sp = 0; audio('ending');
    live.textContent = `${S.node.ending}. Endings seen: ${disk.endings.length} of ${ENDINGS.length}. Clues found: ${S.clues.length} of ${findable()}. ${ENDINGS.map(l => disk.endings.includes(l) ? NAMES[l] : 'Locked: ' + E.hints[l]).join('. ')}`; menu(); mirror();
  }
  function title() { clearTimeout(going); S.mode = 'title'; S.sp = 0; audio('spiral', 0); S.node = null; S.spot = null; S.shut = false; S.loop = 0; S.titleAt = now(); S.sel = 0; S.sure = false; S.decay = 0; menu(); mirror(); }
  const findable = () => NOTES.length - (S.loop ? 0 : E.late.length);
  const jumps = () => E.marks.filter(([id]) => (disk.last || {})[id]);
  const carried = id => { const n = (disk.last[id].said || []).length; return n ? `You'd brought up ${['', 'one thing', 'two things', 'three things', 'four things'][n] || n + ' things'}.` : "You hadn't said anything."; };
  function jump(id) { const m = disk.last[id]; again(); begin(Object.assign({ id, loop: disk.playthroughs, marks: Object.fromEntries(E.marks.slice(0, E.marks.findIndex(q => q[0] === id)).filter(q => disk.last[q[0]]).map(q => [q[0], disk.last[q[0]]])) }, copy(m)), true); }
  function choose(back) { S.mode = 'jump'; S.back = back; S.cardAt = now(); S.sel = 0; live.textContent = 'Go back to:'; menu(); mirror(); }
  /* title, ending card and jump list share the choice button code. Rows are stacked up from `foot` */
  function menu() {
    if (near !== looking()) { fit(); return; }
    const h = Math.min(tall ? 40 : 34, Math.ceil(44 / K)), gap = 4; S.cols = 1;
    const put = (rows, x, w, foot, hh = h) => { S.items = []; let y = foot - rows.length * (hh + gap) + gap; for (const r of rows) { const cw = Math.floor((w - (r.length - 1) * gap) / r.length); r.forEach(([label, run, sub], i) => S.items.push({ wr: sub ? [{ text: label }, { text: sub }] : F.wrap(label, cw - 18), label: sub ? label + ' ' + sub : label, run, x: x + i * (cw + gap), y, w: cw, h: hh })); y += hh + gap; } };
    if (S.mode === 'title') {
      const s = '[ENTER]', w = F.width(s) + 18;
      S.items = [{ wr: [{ text: s }], label: disk.save ? 'Enter: go on from the ' + BW.rooms[SCENES[disk.save.id].room].name.toLowerCase() : 'Enter', run: () => disk.save ? begin(disk.save) : begin(), x: 10, y: VH - h - 10, w, h }];
    } else if (S.mode === 'card') {
      const w = tall ? VW - 28 : 432, J = ['Jump to an act', () => choose('card')], R = ['Restart, fast-forward', () => begin(null, true)], T = ['Title', () => title()];
      put(tall ? [[J], VH > 400 ? [R] : [R, T], ...(VH > 400 ? [[T]] : [])] : [[J, R, T]], (VW - w) >> 1, w, VH - (tall ? 12 : 10), tall ? Math.max(h, 24) : h); S.cols = tall ? 1 : 3;
    } else if (S.mode === 'jump') {
      const w = tall ? VW - 28 : 204, l = jumps().map(([id, label]) => [label, () => jump(id), carried(id)]); l.push(['Back', () => { S.mode = S.back; S.sel = 0; if (S.back === 'title') title(); else { S.cardAt = -1e9; menu(); mirror(); } }]);
      put(l.map(q => [q]), (VW - w) >> 1, w, Math.min(VH - 12, (VH + l.length * (h + gap)) / 2 + 14 | 0));
    }
    if (S.sel >= S.items.length) S.sel = 0;
  }
  /* real buttons for screen readers and switch users, off-screen, same actions */
  function mirror() {
    const ready = S.mode !== 'play' || S.done; srBox.textContent = '';
    if (!ready) return;
    const add = (label, f, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = f; b.onfocus = () => { if (i !== undefined) { S.sel = i; reveal(i); } }; srBox.append(b); };
    S.items.forEach((it, i) => { if (!it.used) add(it.label || (it.ch.clue ? 'You found: ' : '') + it.ch.label, () => pick(it), i); else if (it.why) { const p = document.createElement('p'); p.textContent = it.why; srBox.append(p); } });
    if (staring()) add('Look at the wall instead', snap);
    if (S.mode === 'play' && !S.node.choices) add('Next', advance);
    switches().forEach(b => add(b.label(), () => { b.act(); if (S.mode !== 'play') mirror(); }));
  }

  /* ------------------------------------------------------------ typewriter */
  const land = () => { if (S.hush) { S.hush = 0; fx.at = now(); audio('fx', 'micro_shake'); } };
  function type(t) {
    if (S.hush && t >= S.hush) land();
    while (!S.done && t >= S.nextAt) {
      const i = S.shown, ch = S.text[i], nx = S.text[i + 1], d = S.decay;
      S.shown++;
      if (/[A-Za-z0-9]/.test(ch)) audio('blip', S.node.spiral >= 2 ? 'BOTH' : S.node.mirror && S.node.speaker === 'NARRATOR' ? 'SELF' : S.node.speaker, ch);
      let w = S.node.spiral >= 3 ? 78 : S.node.speaker === 'MARA' ? 30 : 27;
      if (ch === '.' && (nx === '.' || S.text[i - 1] === '.')) w = 230;
      else if (/[.?!]/.test(ch) && nx) w = 300;
      else if (ch === ',' || ch === ':') w = 140;
      else if (ch === ' ' && d >= 2 && hash(i, S.text.length) > .9) w = 130;
      if (S.shown >= S.text.length) { complete(t); return; }
      S.nextAt = Math.max(S.nextAt + w, t - 60);
    }
  }

  /* things that happen while nothing is being tapped. dt in seconds, never more than a tenth, so a hidden page costs nothing */
  let beatAt = 0;
  function beat(t) {
    const n = S.node, dt = Math.min(.1, (t - beatAt) / 1000); beatAt = t; if (!n || S.picked) return;
    if (n.ring) {
      if (t > S.ringAt && t > placeAt + 400) { S.ringAt = t + (n.ring.sound === 'ring' ? 3000 : 2300); S.ringing = t; audio('fx', n.ring.sound); }
      if (S.done) { S.rung += dt; if (S.rung * 1000 > n.ring.ms) { const it = S.items.find(i => i.ch && i.ch.next === n.ring.to); if (it) { S.sel = -1; pick(it); } return; } }
    }
    if (S.done && ptr && ptr.down && t - ptr.at > 160) { const it = S.items[itemAt(ptr.x, ptr.y)]; if (it && it.ch && it.ch.scrub) { rub(dt * .75); ptr.moved = true; if (S.rub >= 1) pick(it); } }
    if (staring() && S.away > .35) snap();
  }

  /* --------------------------------------------------------------- compose */
  function drawScene(t, tick) {
    const n = S.node, c = stage(S.room, S.decay), sec = tick / 12;
    const gain = gainAt(t), key = [S.room, S.decay, tick, gain, S.loop].join();
    if (key !== resolved) { resolved = key; BW.minutes = Object.keys(S.seen).filter(k => k[0] === 'x' && !k.startsWith('talk>')).length; work.copy(c.s); if (c.r.animate) c.r.animate(work, S.decay, sec); work.resolve(c.l, gain, roomIdx); }   // panning redraws faster than the art moves
    let [sx, sy] = shakeAt(t); sy += lift;
    const far = 480 - VW, half = VW >> 1, floor = box.y - 9, ease = wipe && t - wipe.at < 90 ? 1 : .12;
    /* when the box grows over the picture, look up or down so the face, or the thing being read about, stays in the gap */
    const eye = [58, 66, 90, 112][S.decay], hot = !n.mara && S.spot ? c.r.spots[S.spot] : null;
    if (n.explore) steer(t);
    else if (n.stare && (tall || near) && turning(t)) { steer(t); }
    else {
      const want = n.mara ? mara.x - half : hot ? hot[0] + hot[2] / 2 - half : tall ? far / 2 * (1 - Math.cos(t / 5200)) : 0;
      cam += (clamp(want, 0, far) - cam) * ease; aim.x = cam;
    }
    const tilt = n.explore ? aim.y : n.mara ? clamp(eye + 44 + lift - floor, 0, Math.max(0, eye + lift - 44)) : hot ? clamp(hot[1] + hot[3] / 2 + lift - floor * .5, 0, Math.max(0, 206 + lift - floor)) : 0;
    pan += (tilt - pan) * ease; if (n.explore) pan = aim.y; sy -= Math.round(pan);
    const ear = (cam + half) / 480; if (Math.abs(ear - S.ear) > .008) { S.ear = ear; audio('look', ear); }
    const cx = Math.round(cam) - sx, H = Math.min(VH, 270 + lift);
    for (let y = 0; y < H; y++) for (let x = 0; x < VW; x++) { const X = clamp(x + cx, 0, 479), Y = clamp(y - sy, 0, 269); scr[y * VW + x] = roomIdx[Y * 480 + X]; }
    if (H < VH) fill(0, H, VW, VH, BLACK);
    if (near && tall) { for (let y = 0; y < lift + 6; y++) for (let x = 0; x < VW; x++) if (bayer(x, y) >= (y - lift + 8) / 13) scr[y * VW + x] = BLACK; }
    else if (tall) {                                      // the room fades up into the corner buttons and down into the box
      for (let y = 0; y < lift + 10; y++) for (let x = 0; x < VW; x++) if (bayer(x, y) >= (y - lift + 6) / 16) scr[y * VW + x] = BLACK;
      for (let y = lift + 196; y < Math.min(VH, lift + 230); y++) for (let x = 0; x < VW; x++) if (bayer(x, y) < (y - lift - 196) / 26) scr[y * VW + x] = BLACK;
      fill(0, lift + 222, VW, VH, BLACK);
    }
    if (n.mara && S.maraIn && t > S.maraIn) {
      const talking = n.speaker === 'MARA' && !S.done && S.shown > 0 && t + 40 > S.nextAt - 60;
      const f = maraFrame(t, S.decay, n.mara, talking);
      drawMara(f, Math.round(mara.x - f.w / 2) - cx, 206 - f.h + sy, disk.calm ? 1 : (t - S.maraIn) / 320, gain, 270 + lift);
    }
    if (staring()) arrows(t);
    if (S.sp) {
      const taken = BW.spiral.take(S.sp); if (taken < .7) BW.spiral.drawVeins(BW.spiral.onHer(), clamp((S.sp - 1) / .7), t, disk.calm, (x, y, c2) => pset(x - cx, y + sy, c2));
      grime(taken > .6 ? 1 : S.decay); const m = taken > 0 ? mass() : null; if (m) BW.spiral.paint(m, scr, n.spiral >= 3 && S.sp > 2.99 ? 1 : taken, t, disk.calm, wordsAt(), clamp(Math.round(pan), 0, 99));
    } else grime(S.decay);
    S.inset = null;
    if (n.prop && BW.props[n.prop]) {
      const j = n.ring && t - S.ringing < 900 && !disk.calm ? ((t / 45 | 0) % 2) : 0, k = n.rubbed ? 1 : S.rub;
      inset(k > 0 ? rubbed(n.prop, k) : prop(n.prop, S.decay), n.mara, sx + j, sy, t);
    }
    if (n.spiral && S.inset) { const [ix, iy] = S.inset; BW.spiral.drawVeins(BW.spiral.onMug(), clamp((t - S.at - 700) / 2600), t, disk.calm, (x, y, c2) => { if (x >= 0 && y >= 0 && x < 112 && y < 112) pset(ix + x, iy + y, c2); }); }
    if (n.explore) { marks(cx, t, sy); arrows(t); const i = S.items.length - 1; if (S.items[i].out) button(S.items[i], i === S.sel || ((looked(S.id) >= n.limit - 1 || S.items.every(q => q.used || q.out)) && ((t / 700 | 0) & 1)), t); }
  }
  /* the coffee again. S.sp runs after the node's own number, so nothing on the way from the wall to them ever jumps */
  let sunkAt = 0;
  function sink(t) {
    const dt = Math.min(.1, (t - sunkAt) / 1000), to = S.node.spiral; sunkAt = t; S.sp += clamp((to - S.sp) * dt * 1.1, 0, dt * .5) + (to - S.sp > .002 ? dt * .03 : 0); if (S.sp > to) S.sp = to;
    if (S.sp > 1.75) mass(); else BW.spiral.build(...massAt(), 5);                       // a few ms a frame, long before it is needed
    BW.spiral.pump(t, to, k => audio('fx', k >= 3 ? 'heart3' : k >= 2 ? 'heart2' : 'heart1'));
  }
  const massAt = () => { const c = clamp((BW.rooms.kitchen.maraX || 340) - (VW >> 1), 0, 480 - VW); return [VW, VH, (BW.rooms.kitchen.maraX || 340) - 100 - Math.round(c), 6 + lift, tall]; }, mass = () => BW.spiral.build(...massAt());
  const bare = () => S.node.spiral >= 3 && S.sp > 2.97;                                  // no box left
  const wordsAt = () => { if (!bare()) return null; const w = F.width(S.text); return [(VW - w) >> 1, box.y + PAD - 8, w, 19]; };
  /* dirt on the edges of the picture itself. Nobody is wiping this down either */
  let dirt = null;
  function grime(d) {
    const k = [VW, VH, d].join(); if (!dirt || dirt.k !== k) {
      const at = [], reach = [7, 13, 21, 31][d], most = [.34, .5, .68, .86][d];
      for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
        const e = Math.min(x, VW - 1 - x, y + 3, VH - 1 - y), c = Math.hypot(Math.max(0, reach * 1.6 - Math.min(x, VW - 1 - x)), Math.max(0, reach * 1.6 - Math.min(y, VH - 1 - y))) / reach;
        if (e > reach * 1.7) continue;
        const v = (1 - e / reach) * .6 + Math.max(0, c - 1.2) * .5 + (fbm(x / 17, y / 21, 33) - .5) * 1.1 + (fbm(x / 5, y / 6, 35) - .5) * .4;
        if (v * most > bayer(x, y)) at.push(y * VW + x, d > 1 && hash(x >> 1, y >> 1, 12) > .93 ? DRIED : hash(x, y, 14) > .8 ? PLUM : BLACK);
      }
      dirt = { k, at };
    }
    const top = Math.min(VH, box ? Math.max(0, box.y) : VH) * VW, a = dirt.at; for (let i = 0; i < a.length; i += 2) if (a[i] < top) scr[a[i]] = a[i + 1];
  }
  /* NARRATOR in the bathroom cabinet. Breath drags and catches; the twitch keeps no time */
  const self = { blinkAt: 0, twitchAt: 0, twice: 0 };
  function drawSelf(t) {
    /* her room stutters twice, then nothing for a beat and a half */
    const a = t - S.cutAt; if (dark(t) && !disk.calm && S.cutFrame.length === scr.length && (a < 90 || (a > 170 && a < 250))) { scr.set(S.cutFrame); return; }
    scr.fill(BLACK); if (dark(t)) return;
    const u = t + 700 * Math.sin(t / 2900) + 260 * Math.sin(t / 830), breath = [0, 0, 1, 2, 2, 3, 0, 0, 0, 1][(u / 620 | 0) % 10];
    if (t > self.blinkAt + 170) self.blinkAt = t + 2600 + Math.random() * 6000;
    if (t > self.twitchAt + 120) { self.twice = !self.twice && Math.random() < .4; self.twitchAt = t + (self.twice ? 110 : 900 + Math.random() * 4600); }
    const f = BW.narrator.frame({ breath, blink: t > self.blinkAt, twitch: t > self.twitchAt && !disk.calm ? 1 : 0, mouth: 0 });
    const gain = gainAt(t), X = (VW - f.w) >> 1, top = tall ? Math.max(0, lift - 6) : -4, Y = top - (S.node.self ? clamp(top + 238 - box.y + 9, 0, 58) : clamp(top + 194 - box.y + 9, 0, 40));      // in the toaster you can see down to the collar
    if (S.node.self) { const c = Math.round(clamp(200 - VW / 2, 0, 480 - VW)); if (roomIdx.length) for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const v = roomIdx[clamp(y - Y, 0, 269) * 480 + 479 - x - c]; if (bayer(x, y) < .4) scr[y * VW + x] = v === BONE ? VIOLET : v; } }
    /* what the glass shows behind: tile, no colour, and the spots nobody has wiped off */
    else for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) if ((x + 8) % 34 === 0 || (y + 6) % 26 === 0) { if (bayer(x, y) < .3 - Math.abs(x - VW / 2) / VW * .35) scr[y * VW + x] = PLUM; }
    drawMara(f, X, Y, 1, gain, VH);
    if (S.node.self) BW.spiral.drawVeins(BW.spiral.onMe(), clamp((t - S.at) / 3600, .15), t, disk.calm, (x, y, c) => pset(X + x, Y + y, c));
    for (let i = 0; i < 26; i++) { const x = hash(i, 71) * VW | 0, y = 20 + hash(i, 72) * 190 | 0; pset(x, y, i % 5 ? VIOLET : BONE); if (i % 4 === 0) pset(x, y + 1, VIOLET); }
    grime(3);
    if (!tall) for (const [x, d] of [[VW / 2 - 152, -1], [VW / 2 + 152, 1]]) { fill(x, 0, 2, VH, VIOLET); fill(x + d * 2, 0, 1, VH, BONE); fill(d < 0 ? 0 : x + 3, 0, d < 0 ? x - 2 : VW, VH, BLACK); }
  }
  /* something counted: the edge of the picture takes the colour for half a second, the word stays a little longer */
  function drawPulse(t) {
    if (!pulse) return; const a = t - pulse.at; if (a > 2300) { pulse = null; return; }
    if (a < 520 && pulse.col !== BONE && !disk.calm) {
      const k = (1 - a / 520) * .8; for (let y = 0; y < Math.min(VH, box.y); y++) for (let x = 0; x < VW; x++) { const e = Math.min(x, y, VW - 1 - x); if (e < 12 && bayer(x, y) < k * (1 - e / 12)) scr[y * VW + x] = pulse.col; }
    }
    if (a < 520 && !S.shut) frame(box.x, box.y, box.w, box.h, pulse.col);
    if (a > 1900 && (a / 60 | 0) % 2) return;
    const w = F.width(pulse.word), x = box.x + box.w - 6 - w, y = (S.shut ? VH - bar : box.y) - 12;
    fill(x - 8, y - 2, w + 11, 12, BLACK); fill(x - 6, y + 2, 3, 3, pulse.col); text(pulse.word, x, y, BONE);
  }
  function inset(d, withMara, sx, sy, t) {
    const x = (withMara ? (tall ? 6 : 66) : (VW - 112) >> 1) + sx, y = (near && !tall ? clamp(box.y - 122, 3, 34) : tall ? 40 : 34) + sy;
    fill(x - 4, y - 4, 120, 120, BLACK); S.inset = [x, y, 112, 112];
    const k = wipe ? (t - wipe.at - 300) / 300 : 1;
    for (let j = 0; j < 112; j++) for (let i = 0; i < 112; i++) if (bayer(i, j) < k) pset(x + i, y + j, d[j * 112 + i]);
  }
  /* a prop with somebody's thumb all over it. The stain spreads and shows what was under it, the ring on the mug goes
     round, the photo comes clean except for one face */
  function rubbed(name, k) {
    const src = prop(name, S.decay), o = src.slice(), W = 112, at = (x, y, c) => { if (x >= 2 && y >= 2 && x < 110 && y < 110) o[y * W + x] = c; };
    if (name === 'stain') {
      for (let y = 4; y < 80; y++) for (let x = 3; x < 109; x++) {
        const q = Math.hypot((x - 57) / (26 + 25 * k), (y - 42) / (22 + 15 * k)) + (fbm(x / 9, y / 7, 51) - .5) * .5, v = fbm(x / 24, y / 2.6, 52);
        if (q < 1 && hash(x, y, 53) < k * 1.6) at(x, y, v < .42 ? BLACK : v < .55 ? DRIED : bayer(x, y) < .5 ? PLUM : BLACK);
      }
      if (k > .55) for (let g = 0; g < 14; g++) for (let i = 0; i < 5; i++) {
        const X = 28 + (g % 5) * 13, Y = 22 + (g / 5 | 0) * 15; if (g / 14 > (k - .55) * 2.4) continue;
        for (let j = 0; j < 9; j++) if (hash(g * 5 + i, j, 54) > .16) { if (i < 4) at(X + i * 2 + (hash(g, i, 55) > .7 ? 1 : 0), Y + j, BONE); else at(X - 1 + j, Y + 7 - (j * .7 | 0), BONE); }
      }
    } else if (name === 'mug') {
      for (let y = 34; y < 92; y++) for (let x = 14; x < 80; x++) {
        if (src[y * W + x] === BLACK) continue; const row = y - 6 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 46) / 33, 2)));
        const v = fbm(x / 26 + k * 2, row / 2.4, 57), band = 1 - Math.abs(row - 52) / (6 + 22 * k);
        if (band > 0 && hash(x, y, 58) < k * 1.8 && v > .62 - band * .24) at(x, y, v > .6 ? DRIED : bayer(x, y) < .6 ? PLUM : BLACK);
      }
    } else {
      const clean = prop(name, 0), fx0 = 66, fy = 43;
      for (let y = 10; y < 86; y++) for (let x = 16; x < 96; x++) if (hash(x >> 1, y, 59) < k * 1.15) at(x, y, clean[y * W + x]);
      for (let y = 24; y < 60; y++) for (let x = 44; x < 92; x++) {
        const q = Math.hypot((x - fx0) / (7 + 14 * k), (y - fy) / 9), v = fbm(x / 20, y / 2, 60);
        if (q < 1 && hash(x, y, 61) < k * 1.7 - .25) at(x, y, v < .43 ? PLUM : v < .6 ? BONE : VIOLET);
      }
    }
    return o;
  }
  /* ---------------------------------------------------------- looking around */
  let resolved = '', told = null, moving = false, steerAt = 0, ptr = null, swallow = false;
  const aim = { x: 0, y: 0, v: 0 }, ZONE = .15;
  const deep = () => Math.max(0, Math.min(270 - VH, 206 + lift - (VH - bar)));      // how far down there is anything to see
  const tip = () => { if (!disk.panned) say(coarse ? 'Drag to look around.' : 'Mouse to the edge to look around.', BONE); };
  /* she's in front of you. Drag, or hold the edge, and the view goes to the wall; let go and it comes back to her */
  function turning(t) {
    const far = 480 - VW, rest = clamp(mara.x - (VW >> 1), 0, far), dt = clamp((t - (S.turnAt || t)) / 1000, 0, .1); S.turnAt = t;
    const edge = ptr && staring() && !ptr.drag && ptr.y < box.y - 8 && !hudAt(ptr.x, ptr.y) && (ptr.x < VW * ZONE ? cam > .5 : ptr.x > VW * (1 - ZONE) && cam < far - .5) && (!ptr.touch || ptr.down);
    if (!edge) S.turnable = true;                                                       // a mouse that was already parked there isn't an answer
    S.held = edge && (S.turnable || ptr.touch) ? (S.held || t) : 0;
    const off = Math.abs(cam - rest); S.away = staring() && off > Math.min(92, Math.max(rest, far - rest) * .72) ? S.away + dt : 0;
    const on = staring() && !!(ptr && (ptr.drag || (edge && S.held && t - S.held > 330) || (S.away > 0 && Math.abs(ptr.x - VW / 2) > VW * (.5 - ZONE) && (!ptr.touch || ptr.down))));
    if (!on) aim.v = 0;
    return on;
  }
  /* once per frame: pointer and momentum into camera position, always in room pixels */
  function steer(t) {
    const dt = clamp((t - steerAt) / 1000, 0, .05), far = 480 - VW, x0 = aim.x, y0 = pan; steerAt = t;
    let v = 0;
    if (ptr && !S.picked) {
      const z = VW * ZONE, k = ptr.x < z ? -(1 - ptr.x / z) : ptr.x > VW - z ? 1 - (VW - ptr.x) / z : 0, held = ptr.touch ? ptr.down && !ptr.drag && (k < 0 ? aim.x > .5 : aim.x < far - .5) && t - ptr.at > (S.sel >= 0 ? 480 : 230) : !ptr.down;
      if (held && k && !hudAt(ptr.x, ptr.y) && ptr.y < VH - bar) { v = Math.sign(k) * (45 + 130 * Math.min(1, Math.abs(k))); if (ptr.touch) { ptr.moved = true; S.sel = -1; } }
      if (!ptr.touch && !ptr.down && S.node.explore) { const f = ptr.y / VH; aim.y += (f < .2 ? -(1 - f / .2) : f > .74 ? Math.min(1, (f - .74) / .14) : 0) * 70 * dt; }
    }
    if (!(ptr && ptr.drag)) { aim.v *= Math.pow(.02, dt); if (Math.abs(aim.v) < 4) aim.v = 0; aim.x += (v || aim.v) * dt; }
    if (aim.to !== undefined) { aim.x += (aim.to - aim.x) * Math.min(1, dt * 7); if (Math.abs(aim.to - aim.x) < .6 || v || (ptr && ptr.drag)) delete aim.to; }
    aim.x = clamp(aim.x, 0, far); aim.y = clamp(aim.y, 0, deep()); cam = aim.x;
    moving = Math.abs(aim.x - x0) > .01 || Math.abs(aim.y - y0) > .05 || !!(ptr && ptr.drag);
    if ((v || (ptr && ptr.drag)) && moving && !disk.panned) { disk.panned = 1; persist(); }
  }
  const reveal = i => { const it = S.items[i]; if (S.node && S.node.explore && it && it.spot) { aim.to = clamp(it.spot[0] + it.spot[2] / 2 - VW / 2, 0, 480 - VW); aim.y = clamp(it.spot[1] + it.spot[3] / 2 + lift - (VH - bar) / 2, 0, deep()); } };
  const dot = (x, y, r, edge, mid) => { for (let b = -r - 1; b <= r + 1; b++) for (let a = -r - 1; a <= r + 1; a++) { const m = Math.abs(a) + Math.abs(b); if (m <= r + 1) pset(x + a, y + b, m > r ? BLACK : m === r ? edge : mid); } };
  /* hotspots: brackets that breathe and a diamond until you've looked, then a purple dot */
  function marks(cx, t, dy) {
    const least = coarse ? Math.ceil(44 / K) : 0;
    S.items.forEach((it, i) => {
      if (!it.spot) return;
      const [rx, ry, w, h] = it.spot, x = rx - cx, y = ry + dy, X = Math.round(x + w / 2), Y = Math.round(y + h / 2), on = i === S.sel;
      it.hit = [x, y, w, h]; it.reach = [x - Math.max(0, least - w) / 2, y - Math.max(0, least - h) / 2, Math.max(w, least), Math.max(h, least)];
      if (x > VW || x + w < 0) return;
      const p = disk.calm ? .7 : .5 + .5 * Math.sin(t / 430 + i * 1.7);
      if (it.used) { dot(X, Y, 1, VIOLET, on ? BONE : VIOLET); }
      else {
        const L = on ? 9 : 4 + Math.round(p * 2), col = on || p > .3 ? BONE : VIOLET;
        if (on) for (let q = 0; q < Math.max(w, h); q += 1) if (q % 4 < 2) { if (q < w) { pset(x + q, y, BONE); pset(x + q, y + h - 1, BONE); } if (q < h) { pset(x, y + q, BONE); pset(x + w - 1, y + q, BONE); } }
        for (const [a, b, u, v] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) {
          for (let q = -1; q <= L; q++) for (const o of [-1, 1]) { pset(a + u * q, b + v * o, BLACK); pset(a + u * o, b + v * q, BLACK); }
          for (let q = 0; q < L; q++) { pset(a + u * q, b, col); pset(a, b + v * q, col); }
          if (on) { pset(a, b, RED); pset(a + u, b, RED); pset(a, b + v, RED); }
        }
        if (!on) dot(X, Math.max(lift + 8, y - 6 < lift + 8 ? y + 9 : y - 6) + (disk.calm ? 0 : Math.round(Math.sin(t / 520 + i))), 3, BONE, it.old ? PLUM : RED);
      }
      const again = told && told.it.ch === it.ch && t - told.at < 1300;
      if (on || again) {
        const s = it.tag + (it.used ? ' SEEN IT' : ''), sw = F.width(s), tx = clamp(X - (sw >> 1), 5, VW - sw - 5), ty = clamp(it.used ? Y - 14 : y - 13, hud[0].h + 8, VH - bar - 14);
        fill(tx - 3, ty - 3, sw + 6, 13, BLACK); frame(tx - 3, ty - 3, sw + 6, 13, it.used ? VIOLET : BONE); text(s, tx, ty, it.used ? VIOLET : BONE);
      }
    });
  }
  /* there is more room that way. Bone if something over there hasn't been looked at, purple if it's only wallpaper */
  function arrows(t) {
    const far = 480 - VW, y = S.node.stare ? clamp(box.y - 40, 34, lift + 118) | 0 : lift + Math.min(118, (VH - lift - bar) * .55) | 0, left = i => i.spot && !i.used && i.spot[0] + i.spot[2] / 2;
    for (const [d, more] of [[-1, cam > 2], [1, cam < far - 2]]) {
      if (!more) continue;
      const unseen = S.items.some(i => { const c = left(i); return c && (d < 0 ? c < cam + 6 : c > cam + VW - 6); }), hot = ptr && (d < 0 ? ptr.x < VW * ZONE : ptr.x > VW - VW * ZONE) && (!ptr.touch || ptr.down);
      const X = (d < 0 ? 5 : VW - 6) + d * (disk.calm ? 0 : Math.round(1 + Math.sin(t / 380))), col = hot ? RED : unseen ? BONE : VIOLET;
      for (let q = -1; q < 7; q++) for (let e = -q - 1; e <= q + 1; e++) pset(X - d * q, y + e, BLACK);
      for (let q = 0; q < 6; q++) for (let e = -q; e <= q; e++) pset(X - d * q, y + e, col);
    }
    if (!S.node.explore) return;
    /* short screens crop the room top and bottom as well */
    const over = i => i.spot && !i.used && i.spot[1] + i.spot[3] / 2 + lift - pan;
    for (const [d, more] of [[-1, pan > 2], [1, pan < deep() - 2]]) {
      if (!more) continue;
      const unseen = S.items.some(i => { const c = over(i); return c !== false && c !== undefined && i.spot && (d < 0 ? c < 14 : c > VH - bar - 6); }), Y = d < 0 ? 5 : VH - bar + 6, X = (VW >> 1) - 20;
      for (let q = -1; q < 6; q++) for (let e = -q - 1; e <= q + 1; e++) pset(X + e, Y - d * q, BLACK);
      for (let q = 0; q < 5; q++) for (let e = -q; e <= q; e++) pset(X + e, Y - d * q, unseen ? BONE : VIOLET);
    }
  }
  function drawPlace(t) {
    const a = t - placeAt; if (a > 3200 || !BW.rooms[S.room]) return;
    const s = BW.rooms[S.room].name, k = a < 500 ? 0 : a > 2700 ? 1 - (a - 2700) / 500 : 1;
    if (k > 0 && (k === 1 || (t / 60 | 0) % 2)) text(s, 8, tall ? hud[0].h + 11 : 7, BONE, BLACK);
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
  /* the kitchen with nobody in it, most of the lights off, drifting past */
  function drawTitle(t, tick) {
    const d = disk.endings.length >= ENDINGS.length ? 3 : disk.endings.length > 1 ? 2 : disk.endings.length;
    const c = stage('kitchen', d); BW.minutes = 0; work.copy(c.s); c.r.animate && c.r.animate(work, d, tick / 12); work.resolve(c.l, d === 3 ? .85 : .66, roomIdx); resolved = '';
    const far = 480 - VW, cx = far * (.5 - .5 * Math.cos((t - S.titleAt) / 15000)) | 0, up = tall ? Math.max(0, (VH - 240) >> 1) : -14;
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      const Y = y - up, v = Math.min(1, (VH - 8 - y) / (VH * .5) + Math.max(0, x / VW - .5) * .5, (Y + 16) / 24);
      scr[y * VW + x] = Y >= 0 && Y < 270 && bayer(x, y) < v ? roomIdx[Y * 480 + x + cx] : BLACK;
    }
    grime(d);
    const it = S.items[0]; let y = it.y - 8;
    if (tall) { big('BAD', 10, y - 66, 4, BONE, .32 + d * .06); big('WINTER', 10, y - 32, 4, BONE, .32 + d * .06, 4); } else big('BAD WINTER', 10, y - 24, 3, BONE, .3 + d * .06);
    const on = S.sel === 0 || ((t / 900 | 0) & 1), X = it.x, Y = it.y;
    fill(X, Y, it.w, it.h, S.sel === 0 && S.hot ? BONE : BLACK); frame(X, Y, it.w, it.h, on ? BONE : VIOLET); text(it.wr[0].text, X + 9, Y + ((it.h - 7) >> 1), S.sel === 0 && S.hot ? BLACK : BONE);
    dissolve((t - S.titleAt) / 1400);
  }
  const mid = (s, y, c = BONE) => text(s, (VW - F.width(s)) >> 1, y, c);
  function sheet(x, y, w, h) { scr.fill(BLACK); frame(x, y, w, h, BONE); frame(x + 3, y + 3, w - 6, h - 6, BONE); for (const [a, b] of [[x, y], [x + w - 4, y], [x, y + h - 4], [x + w - 4, y + h - 4]]) fill(a, b, 4, 4, BONE); }
  function drawCard(t) {
    const w = tall ? VW - 8 : 460, x = (VW - w) >> 1, e = S.ending, top = tall ? 30 : hud[0].h + 7, in0 = x + (tall ? 11 : 14), iw = w - (tall ? 22 : 28); sheet(x, top, w, VH - top - 3);
    /* every ending: its name once you've had it, otherwise the one thing to go and do */
    const rows = ENDINGS.map(l => { const got = disk.endings.includes(l); return { l, got, wr: got ? [{ text: NAMES[l] }] : F.wrap('LOCKED \u2014 "' + E.hints[l] + '"', iw - 12) }; });
    const lines = rows.reduce((a, q) => a + q.wr.length, 0), end = S.items[0].y - 7, names = sc => F.wrap(e.name, Math.floor((w - 24) / sc)).filter(l => l.text);
    const lh = top + 34 + 17 + lines * 10 + rows.length + 14 > end ? 9 : 10, tail = gap => lines * lh + rows.length * gap + 14;      // nine on the smallest phone there is
    let sc = tall ? 5 : 3, l; for (; sc > 1; sc--) { l = names(sc); if (l.length <= (tall ? 3 : 1) && l.every(q => F.width(q.text) * sc <= w - 24) && top + 24 + l.length * 9 * sc + 8 + tail(3) <= end) break; } l = names(sc);
    let y = top + (lh < 10 ? 8 : 11); const one = lh < 10 && l.length === 1; if (one) mid(`${e.tag}: ${e.name}`, y); else { mid(e.tag, y); y += 13; }
    const gap = clamp(Math.floor((end - y - l.length * 9 * sc - 8 - lines * lh - 14) / rows.length), lh < 10 ? 0 : 1, tall ? 9 : 5);
    y += clamp((end - y - l.length * 9 * sc - 8 - tail(gap)) >> 1, 0, 14);
    if (one) y += 9; else l.forEach((q, i) => { big(q.text, (VW - F.width(q.text) * sc) >> 1, y, sc, BONE, .3, 6 + i); y += 9 * sc; });
    y += 8;
    for (const q of rows) {
      dot(in0 + 3, y + 3, 2, q.got ? BONE : VIOLET, q.l === e.letter ? RED : q.got ? BONE : BLACK);
      q.wr.forEach((k, i) => { const m = !q.got && !i ? 6 : 0; const X = in0 + 12, X2 = m ? text(k.text.slice(0, m), X, y, RED) : X; text(k.text.slice(m), X2, y, BONE); y += lh; }); y += gap;
    }
    const count = `ENDINGS SEEN: ${disk.endings.length} / ${ENDINGS.length}   CLUES FOUND: ${S.clues.length} / ${findable()}`;
    S.foot = [y - gap, end - 11]; mid(F.width(count) > iw ? count.replace(/ \/ /g, '/').replace(/:/g, '').replace('   ', '  ') : count, end - 9);
    S.items.forEach((it, i) => button(it, i === S.sel, t));
    dissolve((t - S.cardAt) / 700);
  }
  function drawJump(t) {
    const w = tall ? VW - 8 : 234, y = Math.max(tall ? 30 : 4, S.items[0].y - 28), l = S.items[S.items.length - 1]; sheet((VW - w) >> 1, y, w, l.y + l.h + 10 - y);
    mid('GO BACK TO', y + 11); S.items.forEach((it, i) => button(it, i === S.sel, t)); dissolve((t - S.cardAt) / 300);
  }

  let lastTick = -1, last = 0, raf = 0;
  function loop(t0) {
    raf = requestAnimationFrame(loop);
    const t = now(); if (S.mode === 'play') { type(t); beat(t); }
    const tick = (t / 41.7) | 0, glide = S.mode === 'play' && (S.node.explore || (staring() && ptr && ptr.drag)) && (moving || (ptr && (ptr.drag || ptr.x < VW * ZONE || ptr.x > VW * (1 - ZONE))));
    if (tick === lastTick && !glide) return; lastTick = tick;   // 24 fps output, 12 fps art
    const art = tick >> 1;
    if (S.mode === 'title') drawTitle(t, art);
    else if (S.mode === 'card') drawCard(t); else if (S.mode === 'jump') drawJump(t);
    else {
      if (S.node.spiral) sink(t); if (S.node.mirror || S.node.self) drawSelf(t); else drawScene(t, art);
      drawPlace(t);
      if (fadeAt && t > fadeAt) dissolve(1 - (t - fadeAt) / (disk.calm ? 1200 : 3000));
      if (wipe) { const k = (t - wipe.at) / 520; dissolve(k); if (k >= 1) wipe = null; }
      if (!dark(t)) { if (!S.shut) drawBox(t); drawPulse(t); }
      if (S.node.ending && S.done && t - S.doneAt > (S.node.hard ? 1000 : 7000)) card();
    }
    if (glide && ptr && !ptr.touch && !ptr.down) hover(hudAt(ptr.x, ptr.y) ? -1 : itemAt(ptr.x, ptr.y));     // the room moved under a still mouse
    drawHud(); present(tick);
  }

  /* ----------------------------------------------------------------- input */
  const at = e => { const r = tube.getBoundingClientRect(); return [(e.clientX - r.left) / K, (e.clientY - r.top) / K]; };
  const inside = (x, y, r, g = 0) => x >= r[0] - g && y >= r[1] - g && x < r[0] + r[2] + g && y < r[1] + r[3] + g;
  const itemAt = (x, y) => {
    const hunt = S.mode === 'play' && S.node.explore; if (S.mode === 'play' && !S.done && !hunt) return -1;
    const i = S.items.findIndex(b => !b.used && (inside(x, y, [b.x, b.y, b.w, b.h], hunt && coarse ? 4 : 1) || (b.ch && b.ch.scrub && S.inset && y < box.y - 8 && inside(x, y, S.inset))));
    if (i >= 0 || !hunt || y >= Math.min(box.y - 7, VH - bar)) return i;
    /* the smallest thing under the pointer, or for a thumb the nearest one within reach */
    let best = -1, score = 1e9;
    S.items.forEach((b, j) => { if (!b.hit) return; const a = inside(x, y, b.hit) ? b.hit[2] * b.hit[3] : inside(x, y, b.reach) ? 1e6 + Math.hypot(x - b.hit[0] - b.hit[2] / 2, y - b.hit[1] - b.hit[3] / 2) : 1e9; if (a < score) { score = a; best = j; } });
    return best;
  };
  const hudAt = (x, y) => switches().find(b => inside(x, y, [b.x, b.y, b.w, b.h], coarse ? 2 : 1)) || (coarse && switches().find(b => inside(x, y, [b.x, b.y, b.w, b.h], 7))) || null;
  function hover(i) { if (i !== S.sel) { S.sel = i; if (i >= 0) audio('hover'); } }
  /* browsers keep audio locked until a tap or key: whatever the first one lands on, it opens the sound */
  for (const ev of ['click', 'keydown']) on(window, ev, () => audio('init'), { capture: true });
  /* pointer: a tap picks, a drag or a finger held at the edge moves the camera, and whatever moved the camera never picks */
  const hunting = () => S.mode === 'play' && !!S.node.explore, loose = () => hunting() || staring();
  on(tube, 'pointerdown', e => {
    if (srBox.contains(e.target) || !e.isPrimary) return;
    const [x, y] = at(e); swallow = false;
    ptr = { x, y, touch: e.pointerType !== 'mouse', down: true, at: now(), sx: x, sy: y, px: e.clientX, py: e.clientY, cx: aim.x, cy: aim.y, lx: x, lt: now() }; aim.v = 0; delete aim.to;
    if (loose()) { try { tube.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } if (ptr.touch && !hudAt(x, y)) hover(itemAt(x, y)); }
  });
  on(tube, 'pointermove', e => {
    if (!e.isPrimary) return;
    const [x, y] = at(e), touch = e.pointerType !== 'mouse'; if (touch && !ptr) return;
    if (!ptr && !e.movementX && !e.movementY) return;     // browsers send a move nobody made when the page changes under a still cursor
    if (!ptr) ptr = { touch }; ptr.x = x; ptr.y = y; ptr.touch = touch;
    if (ptr.down && loose()) {
      if (!ptr.drag && Math.hypot(e.clientX - ptr.px, e.clientY - ptr.py) > 8) { const f = 1 - 8 / Math.hypot(e.clientX - ptr.px, e.clientY - ptr.py); ptr.drag = ptr.moved = true; ptr.sx = x - (x - ptr.sx) * f; ptr.sy = y - (y - ptr.sy) * f; ptr.cx = aim.x; ptr.cy = aim.y; S.sel = -1; }
      if (ptr.drag) {
        aim.x = clamp(ptr.cx - (x - ptr.sx), 0, 480 - VW); aim.y = clamp(ptr.cy - (y - ptr.sy), 0, deep());
        const t = now(); if (t - ptr.lt > 15) { aim.v = clamp(.5 * aim.v - .5 * (x - ptr.lx) / (t - ptr.lt) * 1000, -500, 500); ptr.lx = x; ptr.lt = t; }
        tube.style.cursor = 'grabbing'; return;
      }
    }
    if (touch) return;
    hudHot = hudAt(x, y); const i = hudHot ? -1 : itemAt(x, y);
    S.hot = i >= 0; if (S.mode === 'play' || i >= 0) hover(i); tube.style.cursor = hudHot || i >= 0 || (S.mode === 'play' && (!S.node.choices || (S.node.explore && y >= box.y))) ? 'pointer' : hunting() ? 'grab' : 'default';
  });
  const release = e => {
    if (!ptr || !e.isPrimary) return; swallow = !!ptr.moved; if (ptr.drag && now() - ptr.lt > 80) aim.v = 0;
    if (ptr.touch) { ptr = null; if (swallow || e.type === 'pointercancel') S.sel = -1; } else ptr.down = ptr.drag = ptr.moved = false;
  };
  on(tube, 'pointerup', release); on(tube, 'pointercancel', release);
  on(tube, 'pointerleave', () => { hudHot = null; if (ptr && !ptr.down) ptr = null; });
  on(tube, 'contextmenu', e => { if (coarse) e.preventDefault(); });                // a held finger is looking, not asking for a menu
  on(tube, 'wheel', e => { if (!hunting()) return; delete aim.to; aim.x = clamp(aim.x + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 12 : .5), 0, 480 - VW); moving = true; }, { passive: true });
  on(tube, 'click', e => {
    if (srBox.contains(e.target)) return;
    if (swallow) { swallow = false; return; }
    hudHot = null; const [x, y] = at(e), b = hudAt(x, y); if (b) { b.act(); audio('click'); return; }
    audio('init'); const i = itemAt(x, y);
    if (i >= 0) { S.sel = i; pick(S.items[i]); if (S.items[i] && S.items[i].used && coarse) S.sel = -1; }
    else if (hunting()) { S.sel = -1; if (!S.shut) advance(); }
    else if (S.mode === 'play' && !(S.done && S.node.choices)) advance();
  });
  on(window, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onBtn = e.target.tagName === 'BUTTON', k = e.key;
    if (k === 'm' || k === 'M') { toggleMute(); return; }
    if (k === 'f' || k === 'F') { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); p && p.catch && p.catch(() => {}); } catch (_) { /* frame refuses fullscreen */ } return; }
    if (onBtn && (k === 'Enter' || k === ' ')) return;
    const ready = S.mode !== 'play' || S.done;
    const step = d => { if (!ready || !S.items.length) return; let i = S.sel; for (let q = 0; q < S.items.length; q++) { i = i < 0 ? (d > 0 ? 0 : S.items.length - 1) : (i + d + S.items.length) % S.items.length; if (!S.items[i].used) break; } hover(i); reveal(i); };
    const cols = S.cols;
    if (k === 'ArrowDown') { step(S.sel < 0 ? 1 : cols); e.preventDefault(); }
    else if (k === 'ArrowUp') { step(-cols); e.preventDefault(); }
    else if (k === 'ArrowRight') step(1); else if (k === 'ArrowLeft') step(-1);
    else if (/^[1-9]$/.test(k) && S.mode !== 'title') { const it = S.items[k - 1]; if (ready && it && !it.used) { S.sel = k - 1; pick(it); } }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (e.repeat) return; audio('init'); if (S.mode === 'play') advance(); else pick(S.items[S.sel]); }
  });
  const seen = new ResizeObserver(fit); seen.observe(document.body); on(window, 'orientationchange', () => setTimeout(() => { if (!gone.aborted) fit(); }, 250));
  function stop() {
    if (gone.aborted) return; cancelAnimationFrame(raf); seen.disconnect(); clearTimeout(going); clearTimeout(cloud.timer); halt.abort(); leave(); audio('quit'); document.body.classList.remove('tall');
  }

  BW.game = { S, SCENES, NOTES, NAMES, options, looked, snap, choose, jump, card, go, begin, pick, advance, title, stop, disk, cloud, box: () => box, hud, switches, view: () => ({ VW, VH, tall, K, near, cam, pan, far: 480 - VW }), scr: () => scr };
  audio('setMuted', !!disk.mute);
  title(); fit(); raf = requestAnimationFrame(loop); cloud.open();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) { /* not offered here */ }
})();
