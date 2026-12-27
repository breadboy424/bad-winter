/* KEEP IT DOWN :: engine.js : saves, layout, walking the hallway, looking round a room, listening at a door, talking, drawing.
   Everything on screen is one canvas of palette indices. The buttons in #sr are the same actions for keyboards and screen readers.
   What is true in the house comes from KD.story, where the hallway's walls are from KD.hall. This file only knows how to look at it. */
(function () {
  const KD = globalThis.KD, F = KD.font, D = KD.director, A = KD.audio, ST = KD.story, H3 = KD.hall, N = ST.N, { clamp, lerp, smooth, vnoise, bayer } = KD, { INK, BONE, SAGE, MUST, SCAB, ART } = KD;
  const $ = id => document.getElementById(id), cv = $('screen'), ctx = cv.getContext('2d', { alpha: false }), RW = 640, RH = 270, TAU = Math.PI * 2;
  const ENDS = ['walk', 'peace', 'table'], ROOMS = Object.keys(KD.rooms), DOORS = ['front', 'kitchen', 'bathroom', 'theirs', 'mine', 'spare', 'livingroom'], FOLK = ['diane', 'greg', 'dale'], coarse = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* everything this file starts, it can stop: listeners go with `halt`, and nothing that was still waiting writes a save afterwards */
  const halt = new AbortController(), gone = halt.signal, on = (el, ev, f) => el.addEventListener(ev, f, { signal: gone });

  /* ------------------------------------------------------------------ save */
  const KEY = 'keepitdown.v3', own = Object.hasOwn, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null, copy = v => JSON.parse(JSON.stringify(v)), num = Number.isFinite;
  const fresh = () => Object.assign({ cam: Object.assign({}, H3.out('mine')), ear: null }, ST.fresh());
  /* a save is only as good as what the story makes of it: anything it can't settle, name or find its way in is dropped */
  const good = v => {
    try {
      v = obj(v); if (!v || v.v !== 4 || ![1, 2, 3, 4].includes(v.cycle) || !ROOMS.includes(v.room) || !['hall', 'explore', 'talk'].includes(v.mode) || !obj(v.flags) || !obj(v.stages) || !obj(v.t) || (v.node && !own(N, v.node)) || (v.mode === 'talk' && !v.node) || (v.ear && !DOORS.includes(v.ear))) return null;
      const o = Object.assign(fresh(), copy(v)), c = obj(o.cam); if (Object.values(o.t).concat(Object.values(o.stages), o.decay).some(q => !num(q))) return null; if (!c || ![c.x, c.z, c.yaw].every(num) || Math.abs(c.x) > 1 || c.z < -.5 || c.z > H3.LEN + .5) o.cam = Object.assign({}, H3.START);
      const q = copy(o); ST.settle(q); ST.goal(q); ST.doors(q); if (q.room !== 'hallway') { ST.scene(q); ST.HOT[q.room](q); } return o;
    } catch (e) { return null; }
  };
  const disk = (() => { let d = null; try { d = obj(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* none yet */ } d = d || {}; return { v: 4, playthroughs: Math.max(0, d.playthroughs | 0), decay: clamp(d.decay | 0, 0, 3), seen: obj(d.seen) || {}, endings: (Array.isArray(d.endings) ? d.endings : []).filter((e, i, l) => ENDS.includes(e) && l.indexOf(e) === i), flicker: d.flicker === undefined ? !calm : !!d.flicker, audio: d.audio === undefined ? true : !!d.audio, save: good(d.save), mark: good(d.mark), at: d.at || 0 }; })();
  const local = () => { try { localStorage.setItem(KEY, JSON.stringify(disk)); } catch (e) { /* private window: play on without saves */ } };
  const persist = () => { disk.at = Date.now(); local(); cloud.push(); };
  /* on claude.ai the same record is kept with the player's account too, so it follows them to another device */
  const bootAt = disk.at, cloud = {
    doc: null, dirty: false, busy: false, timer: 0, fails: 0,   // its own document: BAD WINTER, in the same page, has data/users/<uid>/save
    async open() {
      try {
        if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const uid = await user.id(); if (!uid || gone.aborted) return;
        const doc = db.doc('data/users/' + uid + '/keepitdown'), snap = await new Promise((ok, no) => { let off = null, got = false; off = doc.onSnapshot(v => { if (got || v.metadata.fromCache) return; got = true; ok(v); if (off) off(); }, no); if (got) off(); else gone.addEventListener('abort', () => off()); }), far_ = snap.exists ? obj(snap.data()) : null, far = far_ && far_.v === 3 ? far_ : null;
        if (gone.aborted) return; if (far) { for (const e of far.endings || []) if (ENDS.includes(e) && !disk.endings.includes(e)) disk.endings.push(e); for (const id of String(far.seen || '').split(' ')) if (Object.hasOwn(N, id)) disk.seen[id] = 1; disk.playthroughs = Math.max(disk.playthroughs, far.playthroughs | 0); disk.decay = Math.max(disk.decay, clamp(far.decay | 0, 0, 3)); const read = s => { try { return good(JSON.parse(s)); } catch (e) { return null; } };
          if ((far.at || 0) > bootAt && S.mode === 'title') { const s = read(far.save), m = read(far.mark); if (s || !far.save) disk.save = s; if (m || !far.mark) disk.mark = m; disk.at = far.at; } local(); if (S.mode === 'title') title(); }
        this.doc = doc; if (disk.at && (!far || far.at !== disk.at)) this.push();
      } catch (e) { /* signed out, offline or refused: this device still has its own copy */ }
    },
    push() { this.dirty = true; if (this.doc && !this.timer) this.timer = setTimeout(() => { this.timer = 0; this.flush(); }, 2500); },
    async flush() {
      if (!this.doc || !this.dirty || this.busy) return; this.busy = true; this.dirty = false;
      try { await this.doc.set({ v: 3, playthroughs: disk.playthroughs, decay: disk.decay, endings: disk.endings.slice(), seen: Object.keys(disk.seen).join(' '), at: disk.at || 0, save: disk.save ? JSON.stringify(disk.save) : '', mark: disk.mark ? JSON.stringify(disk.mark) : '' }); this.fails = 0; } catch (e) { this.dirty = true; this.fails++; }
      this.busy = false; if (this.dirty && this.fails < 4) gone.aborted ? this.flush() : this.push();
    }
  };
  const leaving = () => { if (S.mode === 'hall' && !V.frozen) disk.save = keep(); local(); cloud.flush(); }; on(window, 'pagehide', leaving); on(document, 'visibilitychange', () => { if (document.hidden) leaving(); });

  /* ----------------------------------------------------------------- state */
  const S = { mode: 'title' }, reset = o => { for (const k of Object.keys(S)) if (k !== 'mode') delete S[k]; Object.assign(S, o); };
  /* what is on screen right now and not worth saving */
  const V = { cam: 80, aim: null, vel: 0, items: [], sel: -1, n: 0, wait: [], at: 0, hold: 0, next: null, done: 0, landed: 0, ghost: null, face: null, faceAt: 0, p: 0, fade: 0, shake: 0, blink: 0, dip: 0, dipAt: 3000, mx: -1, my: -1, down: null, black: false, still: null, text: '', card: 0, frozen: false,
    hall: { doors: {}, things: [], people: [], inside: [] }, open: {}, near: null, go: null, route: null, gaze: null, lean: 0, ear: null, crack: null, vf: 0, vs: 0, turn: 0, trod: 0, foot: 1, stride: 0, heard: 0, stored: 0, mouse: false, bump: false, walked: false, stopped: null, ticked: null };
  const keep = () => copy(S);
  const save = () => { if (V.frozen) return; disk.save = keep(); persist(); };
  /* what a line, a choice or a press does to the house. settle() is where people, faces and doors follow from it */
  const apply = o => { if (o.t) for (const k in o.t) S.t[k] = (S.t[k] || 0) + o.t[k]; if (o.set) o.set(S); ST.settle(S); };

  /* ---------------------------------------------------------------- layout */
  let W = 480, H = 270, IY = 0, tall = false, scale = 2, buf = new Uint8Array(W * H), img = null, px32 = null, kept = null;
  const veil = new Map();
  function size() {
    const box = $('stage'), vw = Math.max(200, box.clientWidth), vh = Math.max(160, box.clientHeight), dpr = window.devicePixelRatio || 1; tall = vw / vh < .82;
    if (tall) { const want = vw / vh < .62 ? 234 : 300, k = Math.max(1, Math.round(vw * dpr / want)); W = clamp(Math.floor(vw * dpr / k), 200, 360); scale = vw / W; H = Math.min(600, Math.floor(vh / scale)); IY = clamp(Math.floor((H - RH - 110) * .5), 20, 70); }
    else { let k = 0, best = 1e9; for (let q = 1; q < 24; q++) { const h = vh * dpr / q, cost = Math.abs(h - RH) + (q & 1 ? 45 : 0); if (h >= 236 && h <= 340 && cost < best) { best = cost; k = q; } } H = k ? Math.floor(vh * dpr / k) : RH; scale = k ? k / dpr : vh / RH; W = clamp(Math.floor(vw / scale), 240, 480); IY = H < RH ? H - RH : (H - RH) >> 1; }
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px'; buf = new Uint8Array(W * H); img = null; kept = null; veil.clear(); V.cam = clamp(V.cam, 0, RW - W); if (V.aim !== null) V.aim = clamp(V.aim, 0, RW - W); relist();
  }
  const finger = () => Math.ceil((coarse ? 42 : 24) / scale);

  /* --------------------------------------------------------------- framing */
  const breath = () => V.frozen || V.hold || calm ? 0 : (performance.now() / 760 | 0) % 4, swell = () => [-1, 0, 1, 0][breath()];
  const indoors = () => S.room !== 'hallway' || !!S.view;                // a room's picture, or the hallway as you stand in it
  /* a room at its stage, with whoever is in it behind whatever they are behind. The last few are kept */
  const made = new Map();
  function compose(q) {
    const key = q.base + q.people.map(p => p.frame + (p.seat || '')).join(); let r = made.get(key); if (r) return r; const f = KD.frame(q.base); if (!f) return null; const d = f.d.slice(), top = q.front && q.people.length ? KD.frame(q.front) : null;
    for (const p of q.people) { const g = KD.frame(p.frame), c = KD.CAST[q.base.replace(/\d$/, '')][p.seat || p.who]; if (!g) continue; const x0 = Math.round(c[0] - g.w / 2), y1 = p.who === 'greg' && /^living/.test(q.base) ? 255 : c[1], y0 = y1 - g.h; for (let y = Math.max(0, -y0); y < g.h && y + y0 < RH; y++) for (let x = Math.max(0, -x0); x < g.w && x + x0 < RW; x++) { const v = g.d[y * g.w + x], i = (y + y0) * RW + x + x0; if (v !== 255 && !(top && top.d[i] !== 255)) d[i] = v; } }
    r = { w: RW, h: RH, d }; if (made.size > 5) made.delete(made.keys().next().value); made.set(key, r); return r;
  }
  const picture = () => compose(ST.scene(S));
  const centre = x => clamp(x - W / 2, 0, RW - W), mid = r => r[0] + r[2] / 2;
  const spot = id => (KD.rooms[S.room].spots || {})[id];
  /* where somebody is in the picture that's up: measured with the drawing, or else the room's own spot for them */
  const place_ = () => S.view || S.room, seat = who => { const r = KD.rooms[place_()]; return S.where[who] === place_() && r && (KD.CAST[place_()] || {})[who] ? r.spots[ST.chair(S, who)] : null; };
  const MID = { kitchen: 290, livingroom: 250, bathroom: 292, mine: 320, theirs: 320, spare: 320 };
  /* everybody in it, or the middle of the room */
  function whole() { const l = FOLK.map(seat).filter(Boolean); if (S.view === 'out') return centre(324); if (!l.length) return centre(MID[S.room] || 320); const a = Math.min(...l.map(r => r[0])), b = Math.max(...l.map(r => r[0] + r[2])); return centre(b - a < W + 60 ? (a + b) / 2 : mid(l[0])); }
  /* how far the black has come in */
  const pressure = () => { const q = S.node && N[S.node]; if (V.game) return clamp(V.game.p); if (!q || S.mode !== 'talk') return .12 * S.decay; let p = [.08, .3, .62, .8][S.decay]; if (S.p === 'dale') p += .16; if (S.ex === 'eyes') p += .28; if (q.snap) p += .12; return clamp(S.p ? p : p * .45); };

  /* --------------------------------------------------------------- talking */
  const text = (id = S.node) => N[id].text;
  const known = id => disk.playthroughs > 0 && disk.seen[id];
  function say(id, wait = 0) {
    const q = N[id]; if (!q) return explore(); wait += q.before || 0; V.next = null; V.route = null; if (wait) { V.hold = performance.now() + wait; V.next = id; V.known = known(id) || !q.before; if (q.before) A.hush(q.before + (q.after || 0) * .6); S.mode = 'talk'; relist(); } else begin(id);
  }
  /* back: this line was already on when the game was put away, so what it does has been done */
  function begin(id, back) {
    const q = N[id], now = performance.now(), old = V.face, was = S.room, cam = JSON.stringify(S.cam); V.hold = 0; V.next = null; S.mode = 'talk'; S.node = id; V.black = !!q.black;
    S.view = q.view || null; if (!back) apply(q); if (S.room !== was) moved(was, cam); if ('p' in q) S.p = q.p; else if (q.who && !q.off) S.p = q.who; if (q.ex) S.ex = q.ex;
    V.face = S.p && !V.black && !S.ear ? ST.face(S.p, S.ex, S.stages[S.p]) : null; if (V.face !== old) V.faceAt = now; frameUp(q);
    A.setDecay(S.decay); if (q.sfx && !back) A.fx(q.sfx); if (q.snap) { A.fx('snap'); V.shake = now + 300; } else if (q.shake) V.shake = now + 520;
    V.text = q.text; V.n = 0; V.done = 0; V.landed = now; V.at = now; V.wait = D.cadence(q.v || D.voice(q.who, S.stages.diane), q.text); if (known(id)) V.wait = V.wait.map(v => v * .45); V.sel = -1;
    if (q.mark && !back && !V.frozen) disk.mark = keep();
    if (!V.frozen) { disk.seen[id] = 1; disk.decay = Math.max(disk.decay, S.decay); save(); } announce((q.who ? q.who + ': ' : '') + q.text); relist();
  }
  /* look at whoever is speaking, or at what the line is about */
  function frameUp(q) {
    if (!indoors()) { const id = q.look || (!q.off && q.who) || S.p; if (S.ear) return; const at = id && H3.at(id, V.hall.people); if (at) V.gaze = Math.atan2(at.x - S.cam.x, at.z - S.cam.z); return; }
    const r = q.look ? spot(q.look) : !q.off && q.who ? seat(q.who) : S.p ? seat(S.p) : null; V.aim = r ? centre(mid(r)) : S.p === 'me' || q.off ? V.aim : whole(); if (S.view && V.aim !== null) V.cam = V.aim;
  }
  /* a line has put her somewhere else */
  function moved(was, cam) { if (S.room === 'hallway') { if (JSON.stringify(S.cam) === cam && was !== 'hallway') S.cam = H3.out(was); V.open = {}; } V.gaze = null; V.fade = performance.now(); A.setRoom(S.room, .4); V.cam = whole(); V.aim = null; }
  function finish(now) { const q = N[S.node]; V.n = q.text.length; V.done = now; if (q.after) A.hush(q.after); if (q.cut) { V.ghost = { t: q.text, until: now + 1500 }; return follow(); } relist(); }
  const open = () => { const q = N[S.node]; return V.done && performance.now() >= V.done + (q.after || 0) * (known(S.node) ? .3 : 1); };
  function follow() {
    const q = N[S.node], next = typeof q.next === 'function' ? q.next(S) : q.next, then = q.to && (() => say(q.to)); if (next) return say(next);
    if (q.do === 'game') return play(q.game); if (q.do === 'leave') return travel('hallway', then, null, true); if (q.do === 'go') return travel(q.go, then, null, true); if (q.do === 'card') return card();
    explore();
  }
  function pick(c) { A.fx('tick'); apply(c); const next = typeof c.next === 'function' ? c.next(S) : c.next; next ? say(next) : explore(); }
  /* her own again. The story is asked first whether anything has happened meanwhile */
  function explore() {
    S.node = null; S.p = null; S.view = null; V.face = null; V.black = false; V.aim = null; V.gaze = null; V.sel = -1; if (S.ear) { S.ear = null; A.listen(null, false); }
    const id = ST.tick(S); ST.settle(S); if (id && N[id] && id !== V.ticked) { V.ticked = id; return say(id); } V.ticked = null;
    S.mode = S.room === 'hallway' ? 'hall' : 'explore'; relist(); save(); announce(ST.goal(S));
    if (H3.warm && V.warm !== S.decay) { V.warm = S.decay; setTimeout(() => { if (!gone.aborted) H3.warm(Math.min(3, S.decay + 1)); }, 900); }   // the next stage's walls, before they're wanted
  }
  /* something in a room was pressed */
  function act(h) { A.fx('tick'); const r = h.run(S); ST.settle(S); if (!r) return relist(); typeof r === 'string' ? say(r) : r.go && travel(r.go); }

  /* --------------------------------------------------------------- the hallway */
  const STRIDE = .6, PACE = 1.35, NAMES = { front: 'FRONT DOOR' }, title_ = s => s[0] + s.slice(1).toLowerCase(), called = id => NAMES[id] || (KD.rooms[id] || {}).name || id.toUpperCase();
  /* boards that give, always the same ones: across, and how far down the hall */
  const BOARDS = [[-.25, .14], [.3, .29], [-.05, .43], [.35, .58], [-.3, .72], [.1, .9]].map(([x, u]) => [x, u * H3.LEN]);
  const loose = c => { let n = 0; BOARDS.forEach(([x, z], i) => { if (Math.hypot((c.x - x) * .8, c.z - z) < .34) n = i + 1; }); return n || false; };
  function look() { A.lit(ST.lit(S)); const h = V.hall = { doors: ST.doors(S), things: ST.hall(S), people: [], inside: [] }; for (const p of ST.people(S)) { const at = p.in ? H3.within(p.in) : num(p.x) && num(p.z) ? p : p.door ? H3.at(p.door) : null; if (at) h[p.in ? 'inside' : 'people'].push(Object.assign({}, p, { id: p.who, x: at.x, z: at.z })); } h.solids = h.people.map(p => ({ x: p.x, z: p.z, r: p.blocks ? 1.1 : .3 })); if (H3.place) H3.place(h.people); for (const id of DOORS) if (h.doors[id] && !(id in V.open)) V.open[id] = h.doors[id].open; A.tv(ST.tv(S)); }
  const face_ = () => { const h = V.hall; return H3.facing(S.cam, h.doors, h.things, h.people); };
  const doors = () => { const o = {}; for (const id in V.hall.doors) o[id] = Object.assign({}, V.hall.doors[id], { open: V.open[id] === V.hall.doors[id].open ? V.open[id] : Math.round((V.open[id] || 0) * 8) / 8 }); return o; };
  /* go up to something, and then what */
  function walkTo(id, then) { const pts = H3.path(S.cam, id, V.hall.solids); if (!pts || !pts.length) return then && then(); V.route = { id, pts: pts.slice(), then, stuck: 0 }; V.gaze = null; }
  function useDoor(id, a) { A.fx('tick'); const r = a.run(S), o = V.hall.doors[id] || {}; ST.settle(S); if (a.sound) A.handle(a.sound); if (!r) return relist(); if (typeof r === 'string') return say(r); if (r.go) { if (!a.sound && !(o.open > .8)) A.handle(o.open > .05 ? 'ajar' : 'open'); travel(r.go, null, id); } }
  function listen(id, a) { const d = V.hall.doors[id] || {}, r = a.run(S); ST.settle(S); if (typeof r !== 'string') return relist(); S.ear = V.ear = id; V.crack = ST.crack(S, id); A.listen(d.sound || null, true, d); say(r, 700); }
  /* what she is up against first, then everything else in the hallway, to be walked to */
  function hallItems() {
    const l = [], h = V.hall, n = V.near; if (n && n.kind === 'door' && h.doors[n.id]) { const d = ST.door(S, n.id) || {}; if (d.act) l.push({ id: n.id, near: 1, label: d.act.label, run: () => useDoor(n.id, d.act) }); if (d.listen) l.push({ id: n.id, near: 1, ear: 1, label: d.listen.label, run: () => listen(n.id, d.listen) }); }
    else if (n) { const t = n.kind === 'thing' ? h.things.find(t => t.id === n.id) : h.people.find(p => p.who === n.id), a = t && (t.act || t); if (a) l.push({ id: n.id, near: 1, label: a.label, run: () => act(a) }); }
    const far = (id, name) => { if (!n || n.id !== id) l.push({ id, far: 1, label: name, say: 'Go to ' + (KD.rooms[id] || NAMES[id] ? 'the door: ' : '') + title_(name), run: () => walkTo(id) }); };
    for (const p of h.people) far(p.who, p.who.toUpperCase()); for (const id of DOORS) if (h.doors[id]) far(id, called(id)); for (const t of h.things) far(t.id, t.label); return l;
  }
  const turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }, between = (a, b, k) => ({ x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), yaw: a.yaw + turn(a.yaw, b.yaw) * k });
  const ahead = (c, m) => ({ x: c.x + Math.sin(c.yaw) * m, z: c.z + Math.cos(c.yaw) * m, yaw: c.yaw });
  function footfall(m) { V.trod += m; V.walked = true; if (V.trod < STRIDE) return; V.trod -= STRIDE; V.foot = -V.foot; A.step(.16 * V.foot, loose(S.cam)); }
  /* one tick of being in the hallway */
  function roam(now, dt) {
    const c = S.cam, h = V.hall, d = V.down; let f = 0, s = 0, t = 0, into = null; if (keys.has('up')) f++; if (keys.has('down')) f--; if (keys.has('stepr')) s++; if (keys.has('stepl')) s--; if (keys.has('right')) t++; if (keys.has('left')) t--;
    if (d && !d.on && !d.drag && !d.held && now - d.t > 230) d.held = true; if (d && d.held) f = 1;
    if (!t && !d && V.mouse && V.mx >= 0 && !under(V.mx, V.my)) { const e = W * .1, q = V.mx < e ? V.mx / e - 1 : V.mx > W - e ? 1 - (W - V.mx) / e : 0; t = q * .7; if (q) V.route = V.route && V.route.id ? V.route : null; }
    if ((f || s || (t && !V.mouse)) && V.route) V.route = null; if (!f) V.bump = false;
    const by = h.people.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 1.6), heavy = by ? .55 : 1, was = { x: c.x, z: c.z }, ease = Math.min(1, dt * 8);
    if (V.route) {                                                       // walked for her, one pose after another
      const r = V.route, p = r.pts[0], end = r.pts.length === 1, dx = p.x - c.x, dz = p.z - c.z, far = Math.hypot(dx, dz), want = end && (far < .45 || r.id === undefined) ? p.yaw : Math.atan2(dx, dz), off = turn(c.yaw, want); V.vf = V.vs = V.turn = 0; r.v = Math.min(PACE * 1.25 * heavy, (r.v || 0) + dt * 5);
      c.yaw += clamp(off * Math.min(1, dt * 7), -3 * dt, 3 * dt); if (far > .02) { const m = Math.min(far, r.v * dt * (Math.abs(off) > 1 ? .35 : 1)), q = H3.move(c, dx / far * m, dz / far * m, h.doors, h.solids); c.x = q.x; c.z = q.z; r.stuck = Math.hypot(c.x - was.x, c.z - was.z) < m * .3 ? r.stuck + dt : 0; }
      if (far <= .06 && (!end || Math.abs(off) < .03)) { r.pts.shift(); if (end) { c.yaw = p.yaw; V.route = null; if (r.then) r.then(); } } else if (r.stuck > .35) { const at = r.id && !r.last && H3.at(r.id, h.people); V.route = at ? { id: r.id, last: 1, stuck: 0, pts: [{ x: c.x, z: c.z, yaw: Math.atan2(at.x - c.x, at.z - c.z) }] } : null; }   /* as near as she gets */
    } else {
      V.vf += (f * PACE * (f < 0 ? .7 : 1) * heavy - V.vf) * ease; V.vs += (s * PACE * .7 * heavy - V.vs) * ease; V.turn += (t * (by ? 1.2 : 1.9) - V.turn) * ease; if (!t && Math.abs(V.turn) < .01) V.turn = 0; c.yaw += V.turn * dt;
      if (Math.abs(V.vf) + Math.abs(V.vs) > .02) { const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), dx = (V.vf * sn + V.vs * cs) * dt, dz = (V.vf * cs - V.vs * sn) * dt, q = H3.move(c, dx, dz, h.doors, h.solids); c.x = q.x; c.z = q.z; into = f > 0 && q.into; }
    }
    const m = Math.hypot(c.x - was.x, c.z - was.z); if (m > 1e-5) footfall(m); V.stride += ((m > 1e-5 && dt ? clamp(m / dt / PACE) : 0) - V.stride) * ease; c.yaw = turn(0, c.yaw);
    const n = face_(), k = n && n.kind + n.id; if (k !== (V.near && V.near.kind + V.near.id)) { V.near = n; relist(); const l = V.items.filter(i => i.near); if (l.length) announce((n.kind === 'door' ? title_(called(n.id)) + '. ' : '') + l.map(i => i.label).join(', ')); }
    /* keep walking at a door that stands wide open and you are through it */
    if (into && !V.bump) { V.bump = true; const a = (ST.door(S, into) || {}).act; if (a) return useDoor(into, a); }
    if (now - V.stored > 6000 && m) { V.stored = now; if (!V.frozen) { disk.save = keep(); local(); } }
  }
  /* what can be heard from here, a few times a second */
  function hear(now) {
    if (now - V.heard < 100) return; V.heard = now; const l = [], c = S.cam; for (const id in V.hall.doors) { const d = V.hall.doors[id], at = d.sound && H3.at(id); if (!at) continue; const a = Math.atan2(at.x - c.x, at.z - c.z) - c.yaw, r = Math.hypot(at.x - c.x, at.z - c.z); l.push({ sound: d.sound, x: Math.sin(a), near: clamp(1.12 - r * .3) * (.45 + .55 * d.open), open: d.open, who: d.who }); } A.near(l);
  }
  /* through a door: a push into the dark, then the room. And out again, with the door behind her */
  function travel(to, then, by, sure) {
    const from = S.room, hall = to === 'hallway'; if (from !== 'hallway') { const id = hall && !sure ? ST.leave(S) : null; ST.settle(S); if (id && N[id] && V.stopped !== id) { V.stopped = id; return say(id); } }
    const pose = hall ? H3.out(from === 'hallway' ? 'front' : from) : from === 'hallway' ? H3.stand(by || to) : null; V.go = { from, to, then, by: by || to, t0: performance.now(), ms: hall ? 900 : 1050, a: hall ? ahead(pose, -.7) : Object.assign({}, S.cam), b: hall ? pose : pose && ahead(pose, 1.1), pic: from === 'hallway' ? null : picture() };
    S.mode = 'go'; S.node = null; S.p = null; S.view = null; S.ear = null; V.face = null; V.ghost = null; V.route = null; V.stopped = null; A.near([]); A.listen(null, false); A.walk(from, to, V.go.ms); relist();
  }
  function arrive() {
    const g = V.go; V.go = null; S.room = g.to; if (g.from !== 'hallway' || g.to === 'hallway') S.cam = H3.out(g.from === 'hallway' ? 'front' : g.from); if (g.to !== 'hallway' && g.from === 'hallway') S.cam = H3.out(g.by); V.open = {}; V.vf = V.vs = V.turn = 0; V.fade = g.to === 'hallway' ? 0 : performance.now(); A.setRoom(S.room, .4); ST.settle(S); V.cam = S.room === 'hallway' ? 0 : arrival();
    S.mode = S.room === 'hallway' ? 'hall' : 'explore'; look(); if (g.then) return g.then(); const id = ST.enter(S); ST.settle(S); id && N[id] ? say(id) : explore();
  }
  const arrival = () => { const m = (ST.HOT[S.room] ? ST.HOT[S.room](S) : []).find(h => h.main && !h.door && spot(h.id)); return m && !FOLK.some(seat) ? centre(mid(spot(m.id))) : whole(); };
  /* ------------------------------------------------------- something to do with her hands. If the game is put away in the middle of it, it starts from the line before */
  function play(kind) { S.mode = 'game'; S.p = null; V.face = null; V.black = false; V.sel = -1; V.game = KD.games.make(kind, S, A); V.gamed = performance.now(); relist(); announce(KD.games.SAID[kind].hint[1]); }
  function played() { const g = V.game, o = ST.GAMES[g.kind][g.over], next = typeof o.next === 'function' ? null : o.next; V.game = null; V.down = null; keys.clear(); apply(o); if (S.ear) { S.ear = null; A.listen(null, false); } V.fade = performance.now(); say(next || o.next(S), 450); }
  function card() {
    const e = ENDS.includes(S.path) ? S.path : ENDS.find(k => ST.PATHS[k].start[0] === (S.node || '')[0]) || 'walk'; S.path = e; A.hush(1800); V.still = indoors() ? picture() : null; S.mode = 'end'; V.card = performance.now(); V.face = null; if (!disk.endings.includes(e)) disk.endings.push(e); disk.playthroughs++; disk.save = null; persist(); announce('Ending: ' + ST.PATHS[e].name + '. ' + ST.PATHS[e].card); relist();
  }
  /* put a state on the screen, whatever was there before */
  function enact(o) { reset(o); A.rub(-1); Object.assign(V, { ghost: null, hold: 0, next: null, game: null, go: null, route: null, gaze: null, near: null, face: null, black: false, vel: 0, vf: 0, vs: 0, turn: 0, aim: null, open: {}, stopped: null, ticked: null, frozen: false, ear: S.ear, lean: S.ear ? 1 : 0, shake: 0, fade: performance.now() }); look(); V.crack = S.ear ? ST.crack(S, S.ear) : null; V.cam = indoors() ? whole() : 0; }
  function load(v) { const m = v.mode; enact(Object.assign(fresh(), copy(v))); A.setRoom(S.room, .4); A.setDecay(S.decay, .4); A.near([]); if (S.ear) { const d = V.hall.doors[S.ear] || {}; A.listen(d.sound || null, true, d); } else A.listen(null, false); if (m === 'talk' && S.node) return begin(S.node, true); V.cam = indoors() ? arrival() : 0; explore(); }
  function start() { enact(fresh()); ST.settle(S); V.walked = false; A.setDecay(0, .2); A.setRoom(S.room, 1.2); say(ST.START); }
  /* said before anything else, on the title and nowhere after it */
  const NOTE = 'This game deals with sexual assault in a family.';
  function title() { enact(fresh()); S.room = 'hallway'; S.mode = 'title'; A.listen(null, false); A.near([]); A.setDecay(0); A.setRoom('hallway', .8); relist(); announce(NOTE); }
  /* any line in any state, whole and holding still, for looking at. show('k1_4', { room: 'kitchen', stages: { diane: 2 } }), or show({ room: 'hallway', cam: { x, z, yaw } }) */
  function show(node, state) {
    if (obj(node)) { state = node; node = null; } const want = copy(state || {}), over = () => { for (const k in want) S[k] = obj(want[k]) && k !== 'cam' ? Object.assign({}, S[k], want[k]) : want[k]; }; node = node || want.node || null; delete want.node; delete want.mode; const q = node && N[node];
    /* whose face is still up from the line before */
    if (q && !('p' in q) && !(q.who && !q.off) && !want.p) { let id = node; for (let i = 0; i < 24 && id && !want.p; i++) { id = Object.keys(N).find(k => { const m = N[k]; return m.next === id || (m.choices && m.choices.some(c => c.next === id)); }); const m = id && N[id]; if (!m) break; if ('p' in m) { if (m.p) { want.p = m.p; if (!q.ex && !want.ex && m.ex) want.ex = m.ex; } break; } if (m.who && !m.off) want.p = m.who; } }
    enact(fresh()); over(); S.node = node; S.mode = q ? 'talk' : 'explore'; ST.settle(S); over(); if (q) apply(q); over(); V.frozen = true; V.open = {}; look(); V.lean = S.ear ? 1 : 0; V.ear = S.ear; V.crack = S.ear ? ST.crack(S, S.ear) : null; V.cam = indoors() ? whole() : 0;
    if (q) { begin(node, true); if (V.gaze !== null) S.cam.yaw = V.gaze; if (V.aim !== null) V.cam = V.aim; V.n = V.text.length; V.done = -1e7; } else { S.mode = S.room === 'hallway' ? 'hall' : 'explore'; V.near = S.room === 'hallway' ? face_() : null; }
    V.fade = 0; V.faceAt = -1e4; V.shake = 0; V.p = pressure(); V.aim = null; V.gaze = null; relist(); draw(performance.now()); return S;
  }

  /* ---------------------------------------------------------------- actions */
  /* everything that can be pressed right now: {label, run, box?|hot?} */
  let boxes = [], sig = '';
  function relist() {
    const l = []; look(); if (S.mode === 'title') { if (disk.save) l.push({ label: 'Continue', run: () => load(disk.save) }); l.push({ label: disk.save ? 'Start over' : disk.endings.length ? 'Start again' : 'Start', run: start }); if (disk.mark && disk.endings.length) l.push({ label: 'Go back to dinner', run: () => load(disk.mark) }); if (KD.home) l.push({ label: 'Other game', run: KD.home }); }
    else if (S.mode === 'hall') l.push(...hallItems());
    else if (S.mode === 'explore') { for (const h of ST.HOT[S.room](S)) if (spot(h.id)) l.push({ label: h.label, hot: spot(h.id), main: h.main, door: h.door, run: () => act(h) }); }
    else if (S.mode === 'talk' && !V.hold && S.node) { const q = N[S.node]; if (q.choices && open()) for (const c of ST.picks(S, S.node)) l.push({ label: c.label, choice: 1, run: () => pick(c) }); }
    else if (S.mode === 'game' && V.game) l.push(...V.game.items());
    else if (S.mode === 'end') { if (disk.mark) l.push({ label: 'Go back to dinner', run: () => load(disk.mark) }); l.push({ label: 'Start again', run: start }, { label: 'Title', run: title }); }
    V.items = l; if (V.sel >= l.length) V.sel = -1; mirror();
  }
  function mirror() {
    const talk = S.mode === 'talk' && !(N[S.node] && N[S.node].choices && open()), k = S.mode + S.room + (S.node || '') + V.items.map(i => i.label + (i.near || '')).join('|') + talk; if (k === sig) return; sig = k; const box = $('acts'), had = box.contains(document.activeElement); box.textContent = '';
    const mk = (label, run, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { V.frozen = false; A.init(); run(); }; b.onfocus = () => { V.sel = i; const h = V.items[i]; if (h && h.hot) V.aim = centre(h.hot[0] + h.hot[2] / 2); }; b.onblur = () => { V.sel = -1; }; box.append(b); }; if (talk) mk('Next', tap, -1); V.items.forEach((it, i) => mk(it.say || it.label + (it.what ? ': ' + it.what : ''), it.run, i)); if (had && box.firstChild) box.firstChild.focus();
  }
  const announce = t => { $('live').textContent = t; };
  function toggles() { $('b-flicker').textContent = 'Flicker ' + (disk.flicker ? 'on' : 'off'); $('b-audio').textContent = 'Audio ' + (disk.audio ? 'on' : 'off'); }
  const flip = k => { disk[k] = !disk[k]; if (k === 'audio') A.setMuted(!disk.audio); toggles(); local(); };
  $('b-flicker').onclick = () => flip('flicker'); $('b-audio').onclick = () => { A.init(); flip('audio'); };

  /* first press finishes the line, the second moves on. Only the silence before an ugly line makes you wait, and only the first time */
  function tap() {
    const now = performance.now(); if (S.mode !== 'talk') return; if (V.hold) { if (V.known) begin(V.next); return; }
    if (!V.done) return finish(now); if (N[S.node].choices) { if (!open()) { V.done = -1e6; relist(); } return; } if (now - V.done < 110) return; follow();
  }
  const place = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  /* labels and rows first, then what is really there, then what is only near enough for a finger */
  function under(x, y) { let hit = null, best = 1e9; for (const b of boxes) { if (x < b.x || x >= b.x + b.w || y < b.y || y >= b.y + b.h) continue; const v = b.w * b.h + (!b.r ? 0 : x >= b.r[0] && x < b.r[1] ? 1e7 : 1e8); if (v < best) { best = v; hit = b; } } return hit; }
  /* the floor: a step that way. The wall: turn to it */
  function press(x, y) {
    const b = under(x, y); if (b) return b.run(); if (S.mode !== 'hall') return tap();
    const c = S.cam, a = Math.atan((x - W / 2) / H3.FOC), v = y - IY - H3.HZ, yaw = c.yaw + a; if (v > 14) V.route = { pts: [Object.assign(ahead(Object.assign({}, c, { yaw }), Math.min(1.1, H3.EYE * H3.FOC / v)), { yaw: c.yaw + a * .7 })], stuck: 0 }; else if (Math.abs(a) > .12) V.route = { pts: [Object.assign({}, c, { yaw })], stuck: 0 };
  }
  on(cv, 'pointerdown', e => { e.preventDefault(); V.frozen = false; A.init(); const [x, y] = place(e), b = under(x, y); V.mx = x; V.my = y; V.mouse = false; V.touch = e.pointerType !== 'mouse' || coarse; V.down = { id: e.pointerId, x, y, cam: V.cam, yaw: S.cam ? S.cam.yaw : 0, t: performance.now(), drag: false, held: false, on: !!(b && (b.key || !b.it)), touch: e.pointerType !== 'mouse' }; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* gone already */ } if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
  on(cv, 'pointermove', e => {
    const [x, y] = place(e); V.mx = x; V.my = y; const d = V.down; if (!d) { V.mouse = e.pointerType === 'mouse'; return; } if (d.id !== e.pointerId || !(d.drag || Math.abs(x - d.x) > 7)) return;
    if (S.mode === 'explore' && !d.held) { d.drag = true; V.aim = null; V.vel = 0; V.cam = clamp(d.cam - (x - d.x), 0, RW - W); }
    if (S.mode === 'hall') { if (!d.drag) { d.drag = true; d.yaw = S.cam.yaw; d.x = x; } V.route = null; V.turn = 0; S.cam.yaw = d.yaw - (x - d.x) / H3.FOC * 1.35; }
  });
  const lift = e => { const d = V.down; if (!d || d.id !== e.pointerId) return; V.down = null; const [x, y] = place(e); if (d.touch) V.mx = V.my = -1; if (e.type === 'pointerup' && !d.drag && !d.held) press(x, y); };
  on(cv, 'pointerup', lift); on(cv, 'pointercancel', lift); on(cv, 'pointerleave', () => { if (!V.down) V.mx = V.my = -1; }); on(cv, 'contextmenu', e => e.preventDefault());
  /* letters go by where they are on the board, so W A S D sit together on any of them */
  const keys = new Set(), CODES = { KeyW: 'up', KeyS: 'down', KeyA: 'stepl', KeyD: 'stepr', KeyE: 'act', KeyQ: 'listen', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }, LET = { w: 'up', s: 'down', a: 'stepl', d: 'stepr', e: 'act', q: 'listen' };
  const which = e => CODES[e.code] || CODES[e.key] || (e.code ? null : LET[String(e.key).toLowerCase()]); on(window, 'keyup', e => keys.delete(e.key === ' ' || e.key === 'Enter' ? 'act' : which(e))); on(window, 'blur', () => { keys.clear(); V.down = null; });
  on(window, 'keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target && e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' '))) return; const k = e.key, w = which(e), l = V.items, on_ = !!V.frozen; V.frozen = false;
    if (k === 'f' || k === 'F') return flip('flicker'); if (k === 'm' || k === 'M') { A.init(); return flip('audio'); }
    if (S.mode === 'game' && !(w === 'up' || w === 'down') && (w || k === ' ' || k === 'Enter')) { e.preventDefault(); A.init(); V.touch = false; if (V.sel >= 0 && V.items[V.sel] && (k === ' ' || k === 'Enter')) return e.repeat ? 0 : V.items[V.sel].run(); keys.add(w || 'act'); return; }
    if (w && w !== 'act' && w !== 'listen') { keys.add(w); V.mouse = false; e.preventDefault(); if (S.mode === 'hall') return A.init(); if (w === 'up' || w === 'down') { if (l.length && S.mode !== 'go') { V.sel = (V.sel + (w === 'down' ? 1 : V.sel < 0 ? 0 : -1) + l.length) % l.length; const h = l[V.sel].hot; if (h) V.aim = centre(h[0] + h[2] / 2); } } return; }
    if (/^[1-9]$/.test(k) && S.mode !== 'explore' && S.mode !== 'hall' && l[k - 1]) { A.init(); return l[k - 1].run(); }
    if (e.repeat || on_) return; if (S.mode === 'hall' && w === 'listen') { A.init(); const i = l.find(i => i.ear); if (i) i.run(); return; }
    if (k === 'Enter' || k === ' ' || w === 'act') { e.preventDefault(); A.init(); if (S.mode === 'hall') { const i = l.find(i => i.near); if (i) i.run(); return; } if (V.sel >= 0 && l[V.sel]) return l[V.sel].run(); if (S.mode === 'title') return l[0].run(); tap(); }
  });

  /* --------------------------------------------------------------- drawing */
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { x |= 0; y |= 0; const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h); for (let j = Math.max(0, y); j < y1; j++) buf.fill(c, j * W + Math.max(0, x), j * W + Math.max(Math.max(0, x), x1)); };
  const frame = (x, y, w, h, c) => { rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c); };
  const write = (s, x, y, c, k = 1) => { x |= 0; y |= 0; for (const ch of s) { const g = F.glyph(ch); for (let i = 0; i < g.length; i++) for (let j = 0; j < 8; j++) if (g[i] >> j & 1) { if (k === 1) put(x + i, y + j, c); else rect(x + i * k, y + j * k, k, k, c); } x += (g.length + 1) * k; } return x; };
  const shaded = (s, x, y, c) => { rect(x - 3, y - 2, F.width(s) + 6, 12, INK); write(s, x, y, c); };
  /* black in from the edges, dithered. Worked out once for each step and kept */
  function mask(edge) {
    const key = Math.round(edge * 40); let m = veil.get(key); if (m) return m; m = new Uint8Array(W * RH); const e0 = key / 40; for (let y = 0; y < RH; y++) for (let x = 0; x < W; x++) { const u = Math.min(x + .5, W - x - .5) / W * 2, v = Math.min(y + .5 + Math.min(0, -IY), RH - y) / RH * 2, k = Math.min(u, v * 1.3) - e0 + (vnoise(x * .03, y * .03, 4) - .5) * .08; if (k > 0 || bayer(x, y) < 1 + k * 7) m[y * W + x] = 1; } if (veil.size > 24) veil.clear(); veil.set(key, m); return m;
  }
  const blitRoom = (f, cam, dx = 0) => { if (!f) return; cam |= 0; for (let y = Math.max(0, -IY); y < RH && y + IY < H; y++) { const o = (y + IY) * W; for (let x = 0; x < W; x++) { const sx = x + cam - dx; buf[o + x] = sx >= 0 && sx < RW ? f.d[y * RW + sx] : INK; } } };
  const C32 = Uint32Array.from(KD.RGB, c => new Uint32Array(new Uint8Array([c[0], c[1], c[2], 255]).buffer)[0]);
  /* in the mirror: her, and the door behind her */
  function glass() {
    const f = picture(); if (!f) return; const half = Math.min(150, (W >> 1) - 7), c = W >> 1, r = spot('hall'), at = r ? mid(r) : 57, side = at < 320 ? 1 : -1, x0 = at + 93 * side, fold = x0 + 86 * side;
    for (let y = Math.max(0, -IY); y < RH && y + IY < H; y++) for (let x = 0; x < W; x++) { const u = x - c, a = Math.abs(u), o = (y + IY) * W + x, e = Math.min(half - a, y - 8); if (e < 0) { buf[o] = a > half + 5 || y < 3 ? f.d[Math.max(0, y) * RW + 350 + ((x * 3) % 60)] === BONE && bayer(x, y) < .4 ? SAGE : (a - half) % 15 === 0 || y % 15 === 0 ? INK : bayer(x, y) < .45 ? SAGE : INK : e > -2 ? INK : e > -5 ? BONE : INK; continue; } let sx = x0 - u; if ((sx - fold) * side > 0) sx = 2 * fold - sx; const q = f.d[y * RW + clamp(sx | 0, 0, RW - 1)]; buf[o] = q === BONE ? (bayer(x, y) < .5 ? BONE : SAGE) : q; }
  }
  /* in the television once it is off: her, and a bit of window */
  function telly() {
    const half = Math.min(150, (W >> 1) - 7), c = W >> 1; for (let y = Math.max(0, -IY); y < RH && y + IY < H; y++) for (let x = 0; x < W; x++) {
      const u = x - c, e = Math.min(half - Math.abs(u), y - 8), b = bayer(x, y); let v = INK; if (e < 0) v = e > -11 && e < -1 && b < (e < -8 ? .2 : .5) ? SAGE : INK;
      else { const q = half - u, w = smooth(half * .14, half * .2, q) * smooth(half * .46, half * .46 - 6, q + (y - 150) * .12) * smooth(112, 120, y + q * .16) * smooth(176, 168, y + q * .16); if (b < w * .66 || (vnoise(x * .9, y * .9, 11) > .86 && b < .3)) v = SAGE; } buf[(y + IY) * W + x] = v; }
  }
  const veiled = edge => { const m = mask(edge); for (let y = Math.max(0, -IY); y < RH && y + IY < H; y++) for (let x = 0; x < W; x++) if (!m[y * W + x]) buf[(y + IY) * W + x] = INK; };
  const dimmed = (k, y0 = 0, y1 = H) => { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < k) buf[y * W + x] = INK; };
  /* the hallway from `cam`. The last picture is kept and used again while nothing in it has changed */
  function drawHall(cam, now, o = {}) {
    const d = o.decay === undefined ? S.decay : o.decay, dark = Math.round((o.dark || 0) * 32) / 32, br = d > 1 ? swell() : 0, lamp = o.lamp === undefined ? ST.lit(S) ? 1 : 0 : o.lamp, t = ST.tv(S), tv = disk.flicker && !V.frozen ? Math.round(t * (.72 + .28 * vnoise(now / 130, 3, 8)) * 8) / 8 : t, ds = doors(), hung = ST.card(S);
    const c = { x: cam.x, z: cam.z, yaw: cam.yaw, bob: cam.bob || 0 }, key = [hung, lamp, c.x.toFixed(3), c.z.toFixed(3), c.yaw.toFixed(4), c.bob.toFixed(3), d, dark, br, tv, Object.keys(ds).map(k => ds[k].open.toFixed(2) + ds[k].light + (ds[k].feet || 0))].join();
    if (!kept || kept.key !== key) { const b = kept ? kept.b : new Uint8Array(W * H); b.fill(INK); const t0 = performance.now(); H3.render(b, W, H, IY, c, { d, br, doors: ds, tv, lamp, dark: lamp ? dark : Math.max(dark, .4), card: hung, sprites: [] }); V.cost = lerp(V.cost || 8, performance.now() - t0, .2); kept = { key, b }; } buf.set(kept.b);
  }
  /* where her eyes are: her place, how far she is into the step, how close she has her ear to the door */
  function eyes() { const e = V.stride * (calm || V.frozen ? 0 : 1), a = (V.trod / STRIDE + (V.foot > 0 ? 1 : 0)) * Math.PI, c = Object.assign({}, S.cam, { bob: -Math.abs(Math.cos(a)) * .032 * e }); c.x += Math.sin(a) * .008 * e; if (V.lean < .002 || !V.ear) return c; const p = H3.stand(V.ear), q = ahead(p, .34); q.yaw += .16; return Object.assign(between(c, q, smooth(0, 1, V.lean)), { bob: -.12 * V.lean }); }
  /* what shows of a room through a door that isn't shut: a strip as wide as the gap, soft down both sides, and nothing else */
  function strip(c, k) {
    const f = compose(ST.scene(S, c.room)); buf.fill(INK); if (!f) return; const half = 19, soft = 13, cx = W >> 1; for (let y = Math.max(0, -IY); y < RH && y + IY < H; y++) for (let x = cx - half - soft; x < cx + half + soft; x++) { const u = Math.abs(x + .5 - cx + Math.sin(y * .021) * 1.6), e = clamp((half - u) / soft * .5 + .5) * smooth(2, 26, y) * smooth(RH, RH - 22, y) * k, sx = Math.round(c.x + x - cx); if (x >= 0 && x < W && sx >= 0 && sx < RW && bayer(x, y) < e) buf[(y + IY) * W + x] = f.d[y * RW + sx]; }
  }
  /* on the way through a door */
  function drawGo(now) {
    const g = V.go, t = clamp((now - g.t0) / g.ms), fast = t * t * (3 - 2 * t); if (g.from !== 'hallway' && t < .3) { blitRoom(g.pic, V.cam); dimmed(t / .3); return; }
    if (g.to !== 'hallway' && g.from !== 'hallway') { buf.fill(INK); return; } const out = g.to === 'hallway', u = out ? smooth(.25, 1, t) : fast, c = between(g.a, g.b, out ? u : smooth(.12, 1, t)); c.bob = calm ? 0 : -Math.abs(Math.sin(t * Math.PI * 2)) * .03; if (t >= 1 && !out) return; drawHall(c, now, { dark: out ? 1 - smooth(.3, .8, t) : smooth(.45, .95, t) }); veiled(out ? .03 + .9 * smooth(.75, .25, t) : .03 + 1.1 * smooth(.5, 1, t));
  }
  const LABEL = i => '[' + i.label + ']';
  function drawSpots(now) {
    const l = V.items, cam = V.cam | 0, over = V.down || V.mx >= 0 ? under(V.mx, V.my) : null; boxes = []; const min = finger(), used = [], pulse = .5 + .5 * Math.sin(now / 420), show = [];
    l.forEach((it, i) => { const [a, b, w, h] = it.hot, x = a - cam, x0 = Math.max(1, x), x1 = Math.min(W - 1, x + w), y0 = Math.max(b + IY, IY > 0 ? IY : 2), y1 = Math.min(b + h + IY, Math.min(H, IY + RH) - 2); if (x1 - x0 < 6 || (x1 - x0 < w * .3 && x1 - x0 < 24)) return; const bw = Math.max(min, x1 - x0), bh = Math.max(min, y1 - y0), box = { x: (x0 + x1 - bw) / 2, y: (y0 + y1 - bh) / 2, w: bw, h: bh, run: it.run, it, i }; boxes.push(box); show.push([it, i, x0, y0, x1, y1, box]); });
    show.sort((p, q) => (q[0].main ? 1 : 0) - (p[0].main ? 1 : 0)); for (const [it, i, x0, y0, x1, y1, box] of show) {
      const hot = i === V.sel || (over && over.i === i), c = hot ? BONE : it.main ? (pulse > .5 ? BONE : ART) : pulse > .62 ? BONE : MUST, L = hot || it.main ? 9 : 6; for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1 - 1, y0, -1, 1], [x0, y1 - 1, 1, -1], [x1 - 1, y1 - 1, -1, -1]]) { for (let q = -1; q <= L; q++) { put(cx + q * sx, cy + sy, INK); put(cx + sx, cy + q * sy, INK); put(cx + q * sx, cy - sy, INK); put(cx - sx, cy + q * sy, INK); } for (let q = 0; q < L; q++) { put(cx + q * sx, cy, c); put(cx, cy + q * sy, c); } }
      if (!(coarse || hot || it.main)) continue; const s = LABEL(it), w = F.width(s) + 6; let lx = clamp(((x0 + x1 - w) / 2) | 0, 2, W - w - 2), ly = Math.max(y0 - 13, (IY > 0 ? IY : 16) + 2); for (let q = 0; q < 12 && used.some(([a, b, e]) => lx < a + e + 2 && lx + w + 2 > a && ly < b + 13 && ly + 13 > b); q++) ly += 13; used.push([lx, ly, w]); rect(lx, ly, w, 12, INK); write(s, lx + 3, ly + 2, hot ? BONE : it.main ? c : MUST); boxes.push({ x: lx, y: ly, w, h: Math.max(12, min * .6), run: it.run, it, i });
    }
    /* there is more room that way */
    const arrow = (x, s) => { const y = IY + RH / 2 | 0; for (let q = 0; q < 6; q++) { rect(x - 1, y - 7, 9, 15, INK); } for (let q = 0; q < 6; q++) { put(x + (s > 0 ? q : 6 - q), y - 5 + q, pulse > .4 ? BONE : MUST); put(x + (s > 0 ? q : 6 - q), y + 5 - q, pulse > .4 ? BONE : MUST); } }; if (cam > 2) arrow(4, -1); if (cam < RW - W - 2) arrow(W - 12, 1);
    const g = ST.goal(S); if (g) { const ls = F.wrap(g, W - 24), y = tall ? Math.min(H - 12 * ls.length - 8, IY + RH + 14) : H - 5 - 12 * ls.length; ls.forEach((r, i) => shaded(r.text, 9, y + i * 12, BONE)); if (tall && H - (IY + RH) > 60) write(KD.rooms[S.room].name, 9, y + ls.length * 12 + 6, MUST); }
  }
  const foot = (s, y0) => { const ls = F.wrap(s, W - 24), y = tall ? Math.min(H - 12 * ls.length - 8, IY + RH + 14) : H - 5 - 12 * ls.length; ls.forEach((r, i) => shaded(r.text, 9, y + i * 12, BONE)); return [y, ls.length]; };
  const corners = (x0, y0, x1, y1, c, L) => { for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1 - 1, y0, -1, 1], [x0, y1 - 1, 1, -1], [x1 - 1, y1 - 1, -1, -1]]) { for (let q = -1; q <= L; q++) { put(cx + q * sx, cy + sy, INK); put(cx + sx, cy + q * sy, INK); put(cx + q * sx, cy - sy, INK); put(cx - sx, cy + q * sy, INK); } for (let q = 0; q < L; q++) { put(cx + q * sx, cy, c); put(cx, cy + q * sy, c); } } };
  /* the hallway while she has it to herself: what she is up against, and the name of whatever is pointed at */
  function drawDoors(now) {
    boxes = []; const c = S.cam, l = V.items, top = Math.max(0, IY), end = Math.min(H, IY + RH), min = finger(); let hot = null;
    for (const it of l) { const r = it.id && (it.far || it === l[0]) && H3.rect(it.id, c, W); if (!r) continue; const x0 = Math.max(0, r[0]), x1 = Math.min(W, r[0] + r[2]), y0 = Math.max(top, r[1] + IY), y1 = Math.min(end, r[1] + r[3] + IY); if (x1 - x0 < 5 || y1 - y0 < 12) continue; const w = Math.max(min * .8, x1 - x0), b = { x: clamp((x0 + x1 - w) / 2, 0, W - w), y: y0, w, h: y1 - y0, r: [x0, x1], run: it.run, it, i: l.indexOf(it) }; boxes.push(b); if (it.far && it.id === (V.route && V.route.id)) hot = b; } if (!hot && V.mx >= 0) { const b = under(V.mx, V.my); if (b && b.it && b.it.far) hot = b; }
    if (hot) { const [x0, x1] = hot.r, y0 = hot.y; corners(x0 + 1, y0 + 1, x1 - 1, y0 + hot.h - 1, MUST, 6); const s = LABEL(hot.it), w = F.width(s) + 6, x = clamp((x0 + x1 - w) / 2 | 0, 2, W - w - 2), y = Math.max(y0 - 13, top + 18); rect(x, y, w, 12, INK); write(s, x + 3, y + 2, MUST); }
    const g = ST.goal(S), hint = !V.frozen && !V.walked && !disk.playthroughs ? (coarse ? 'Drag to turn. Hold to walk. Tap a door to go to it.' : 'W A S D to walk, arrows to turn. E to use, Q to listen. Or click.') : '', at = g || hint ? foot(hint || g) : [H - 4, 0]; if (tall && H - end > 60) write('HALLWAY', 9, at[0] + at[1] * 12 + 6, MUST);
    const near = l.filter(i => i.near); if (!near.length) return; const ws = near.map(i => F.width(LABEL(i)) + 10), h = Math.max(15, Math.ceil(min * .72)), row = ws.reduce((a, b) => a + b + 8, -8) <= W - 12, whole_ = row ? h : near.length * (h + 3), ref = tall ? end - 8 : at[0] - 5; let x = (W - (ws.reduce((a, b) => a + b + 8, -8))) / 2 | 0, y = ref - whole_;
    if (V.near.kind === 'door') { const s = called(V.near.id), w = F.width(s); shaded(s, (W - w) >> 1, y - 15, MUST); }
    near.forEach((it, i) => { const X = row ? x : (W - ws[i]) >> 1, on_ = l.indexOf(it) === V.sel || (V.mx >= X && V.mx < X + ws[i] && V.my >= y && V.my < y + h); rect(X, y, ws[i], h, INK); write(LABEL(it), X + 5, y + (h - 8 >> 1), on_ || !i ? BONE : MUST); const w = Math.max(ws[i], min); boxes.push({ x: X + (ws[i] - w) / 2, y: y - 2, w, h: h + 4, run: it.run, it, i: l.indexOf(it), key: 1 }); if (row) x += ws[i] + 8; else y += h + 3; });
  }
  /* rows that can be pressed, inside whatever box they belong to */
  function rows(l, x0, y, w0, rowH, c0, cols = 1) { const w = w0 / cols | 0; l.forEach((it, i) => { const x = x0 + (i % cols) * w, over = i === V.sel || (V.mx >= x && V.mx < x + w && V.my >= y && V.my < y + rowH), ty = y + (rowH - (it.what ? 19 : 8) >> 1); rect(x + 1, ty + 1, 3, 5, over ? ART : MUST); if (over) rect(x + 1, ty - 1, 3, 9, ART); write(it.label, x + 9, ty, over ? BONE : c0); if (it.what) F.wrap(it.what, w - 12).slice(0, 1).forEach(r => write(r.text, x + 9, ty + 11, over ? BONE : SAGE === c0 ? BONE : BONE)); boxes.push({ x, y, w, h: rowH, run: it.run, it, i }); if (i % cols === cols - 1) y += rowH; }); return y; }
  function panel(x, y, w, h, rule, c, wet) { rect(x, y, w, h, INK); for (let q = 0; q < rule; q++) frame(x + q, y + q, w - 2 * q, h - 2 * q, c); if (wet) for (let q = 0; q < 2 * (w + h); q++) { const on = q < w ? [x + q, y, 0, 1] : q < 2 * w ? [x + q - w, y + h - 1, 0, -1] : q < 2 * w + h ? [x, y + q - 2 * w, 1, 0] : [x + w - 1, y + q - 2 * w - h, -1, 0], n = Math.round((vnoise(q * .07, 3, 6) - .52 + wet * .06) * 16); for (let k = rule; k < Math.min(6, n); k++) { const X = on[0] + on[2] * k, Y = on[1] + on[3] * k; if (bayer(X, Y) < .7 - k * .09) put(X, Y, SCAB); } } }
  /* where the words go. A long answer widens the box on a narrow screen, however tight things are */
  function boxAt() {
    const q = N[S.node], held = !!V.hold, c = D.cage(V.p), ch = !held && open() && q.choices ? V.items : [], need = Math.max(0, ...(q.choices || []).map(i => F.width(i.label))) + 32, inset = Math.max(2, Math.min(Math.max(c.inset, W > 430 ? 34 : 6) - (W < 300 ? 3 : 0), W - need >> 1)), w = W - 2 * inset, lines = F.wrap(V.text, w - 22), rowH = Math.max(15, tall ? finger() : Math.ceil(finger() * .8)), cols = !tall && ch.length > 1 && ch.every(i => F.width(i.label) + 16 <= (w - 10 >> 1)) ? 2 : 1, body = 9 + (q.who ? 13 : 0) + Math.max(2, lines.length) * 12 + 5, h = body + (ch.length ? Math.ceil(ch.length / cols) * rowH + 3 : 0);
    return { q, held, c, ch, x: inset, w, lines, rowH, cols, body, h, y: tall ? Math.min(H - h - 4, IY + RH - 14 + c.drop * 2) : H - h - 5 + c.drop };
  }
  function drawBox(now) {
    const { q, held, c, ch, x, w, lines, rowH, cols, body, h, y } = boxAt(), late = S.decay > 1, edge = late ? ART : S.decay ? SCAB : MUST; panel(x, y, w, h, c.rule, edge, S.decay > 0 ? S.decay : 0);
    if (V.ghost && now < V.ghost.until && !held) { const s = V.ghost.t; rect(x, y - 15, F.width(s) + 14, 13, INK); write(s, x + 8, y - 12, bayer(now / 90 | 0, 1) < .8 ? SCAB : MUST); }
    let ty = y + 9; if (q.who) { write(q.who.toUpperCase(), x + 11, ty, late ? ART : MUST); ty += 13; } lines.forEach((r, i) => write(r.text.slice(0, Math.max(0, V.n - r.start)), x + 11, ty + i * 12, BONE)); if (ch.length) rows(ch, x + 5, y + body, w - 10, rowH, BONE, cols); else if (!held && !V.frozen && open() && (now / 420 | 0) & 1) rect(x + w - 13, y + body - 11, 5, 5, late ? ART : BONE);
  }
  function drawHud() {
    const y = tall ? Math.max(4, (IY - 10) >> 1) : 5, min = finger(); let x = W - 5; for (const [k, s] of [['audio', 'AUDIO: ' + (disk.audio ? 'ON' : 'OFF')], ['flicker', 'FLICKER ' + (disk.flicker ? 'ON' : 'OFF')]]) { const w = F.width(s); x -= w; const focus = document.activeElement === $('b-' + k); rect(x - 3, y - 2, w + 6, 12, INK); write(s, x, y, focus ? BONE : disk[k] ? MUST : SAGE); if (focus) rect(x, y + 10, w, 1, BONE); boxes.push({ x: x - 6, y: Math.max(0, y - 4), w: w + 12, h: Math.max(18, min * .8), run: () => flip(k) }); x -= 12; }
  }
  function drawTitle(now) {
    boxes = []; const d = disk.endings.length ? 3 : 0, q = V.frozen || calm ? 0 : now, L = H3.LEN; drawHall({ x: .12 * Math.sin(q / 9000), z: L * .1 + .25 * Math.sin(q / 14000), yaw: .05 * Math.sin(q / 5200) }, now, { decay: d }); veiled(.3); const k = W < 300 ? 3 : 4, a = 'KEEP IT', b = 'DOWN', y = IY + (tall ? 54 : 34) + Math.max(0, -IY); for (const [s, i] of [[a, 0], [b, 1]]) { const w = F.width(s) * k, x = (W - w) >> 1; rect(x - 8, y + i * 10 * k - 6, w + 16, 10 * k + 4, INK); } for (const [s, i] of [[a, 0], [b, 1]]) write(s, (W - F.width(s) * k) >> 1, y + i * 10 * k, BONE, k);
    const rowH = Math.max(17, finger()), n = V.items.length, w = 160, x = (W - w) >> 1, h = n * rowH + 10, past = disk.endings.length ? F.wrap('Seen: ' + ENDS.filter(e => disk.endings.includes(e)).map(e => ST.PATHS[e].name).join(', '), W - 20) : [], note = F.wrap(NOTE, W - 20), room = (note.length + past.length) * 12 + 10, yy = tall ? Math.min(H - h - room - 4, IY + RH + 8) : H - h - room; panel(x, yy, w, h, 1, MUST); rows(V.items, x + 5, yy + 5, w - 10, rowH, BONE); [...note, ...past].forEach((r, i) => shaded(r.text, (W - F.width(r.text)) >> 1, yy + h + 6 + i * 12, i < note.length ? BONE : MUST));
  }
  /* what games.js draws with. The strip along the bottom: what is being said, the breath she has left, and the ways to stop */
  const E = {
    get W() { return W; }, get H() { return H; }, get IY() { return IY; }, get touch() { return V.touch === undefined ? coarse : V.touch; }, get steady() { return !disk.flicker || calm; }, put: (x, y, c) => put(x, y, c), write: (t, x, y, c) => write(t, x, y, c),
    sprite: (f, X, Y, end = H) => { if (f) for (let y = Math.max(0, -Y); y < f.h && y + Y < end; y++) for (let x = Math.max(0, -X); x < f.w && x + X < W; x++) { const c = f.d[y * f.w + x]; if (c !== 255) buf[(y + Y) * W + x + X] = c; } },
    bust: (who, ex, st, cx, y1, on_, now) => { const n = ST.face(who, ex, st), k = on_ ? [0, 1, 2, 1][(now / 80 | 0) % 4] : 0, f = KD.frame(k ? n + '.' + k : (now + who.length * 900) % 4300 < 120 ? n + '.b' : n); if (f) E.sprite(f, Math.round(cx - f.w / 2), y1 - f.h + 1 - [0, 0, 1, 1][breath()], y1); },
    wall: lamp => { const t = H3.THINGS.stain; H3.render(buf, W, H, IY, { x: .12, z: (t.a + t.b) / 2 - .06, yaw: -Math.PI / 2, tilt: 0 }, { d: S.decay, br: 0, doors: doors(), tv: 0, lamp, dark: clamp(.9 - lamp * .9), sprites: [] }); },
    /* always as tall, whatever is in it, so nothing behind it moves. Side by side on a wide screen, the buttons underneath on a tall one */
    get low() { return H - (tall ? 100 : V.game && V.game.kind === 'breath' ? 56 : 42); },
    strip: (t, who, items, air) => {
      const l = items.filter(i => !i.hidden), rowH = Math.max(17, finger()), y0 = E.low, ws = l.map(i => F.width('[' + i.label + ']') + 12), row = ws.reduce((a, b) => a + b, 0); rect(0, y0, W, H - y0, INK); rect(0, y0, W, 1, S.decay > 1 ? ART : S.decay ? SCAB : MUST); let y = y0 + 7;
      if (air !== undefined) { const w = Math.min(180, W - 80), x = 12 + F.width('BREATH') + 8; write('BREATH', 12, y, MUST); frame(x, y, w, 8, SAGE); const n = Math.round((w - 4) * air); rect(x + 2, y + 2, n, 4, air < .3 ? ART : BONE); y += 14; }
      if (who) { write(who.toUpperCase(), 12, y, S.decay > 1 ? ART : MUST); y += 13; } if (t) F.wrap(t, tall ? W - 24 : W - row - 28).forEach(r => { write(r.text, 12, y, BONE); y += 12; });
      let x = tall ? 7 : W - row - 6; const h = tall ? rowH : Math.min(rowH, H - y0 - 2), yb = H - h - 2; l.forEach((it, q) => { const i = V.items.findIndex(z => z.label === it.label), w = ws[q], hot = i === V.sel || (V.mx >= x && V.mx < x + w && V.my >= yb); write('[' + it.label + ']', x + 6, yb + (h - 8 >> 1), hot ? BONE : MUST); boxes.push({ x, y: yb, w, h, run: () => it.run(), it, i, key: 1 }); x += w; });
    }
  };
  function drawGame(now) {
    const g = V.game; if (g.kind === 'scrub') { blitRoom(compose({ base: 'kitchen' + S.decay, people: [] }), 70); veiled(.05 + .2 * g.p); } if (g.kind === 'breath') { drawHall(eyes(), now, { dark: .36 + .3 * V.p }); veiled(.06 + .5 * V.p); } g.draw(E, now); const fd = now - V.gamed; if (fd < 320 && !V.frozen) dimmed(1 - fd / 320, 0, H);
  }
  function drawEnd(now) {
    boxes = []; const t = now - V.card, P = ST.PATHS[S.path], w = Math.min(W - 16, 360), x = (W - w) >> 1, ls = F.wrap(P.card, w - 24), last_ = ST.coda(S), cs = last_ ? F.wrap(last_, w - 24) : [], rowH = Math.max(16, finger()), n = V.items.length, h = 14 + 24 + ls.length * 12 + (cs.length ? cs.length * 12 + 6 : 0) + 8 + 36 + 6 + n * rowH + 6;
    const y = tall ? Math.max(4, Math.min(H - h - 6, IY + 96)) : Math.max(3, (H - h) >> 1); dimmed(.35, 0, H); panel(x, y, w, h, 2, ART, S.path === 'walk' ? 0 : 2); let ty = y + 12; write(P.name, x + 12, ty, ART, 2); ty += 24; ls.forEach(r => { write(r.text, x + 12, ty, BONE); ty += 12; }); if (cs.length) ty += 6; cs.forEach(r => { write(r.text, x + 12, ty, MUST); ty += 12; }); ty += 8; ENDS.forEach(e => { const got = disk.endings.includes(e); frame(x + 12, ty, 7, 7, got ? BONE : SAGE); if (got) rect(x + 14, ty + 2, 3, 3, e === S.path ? ART : BONE); write(got ? ST.PATHS[e].name : 'not seen', x + 25, ty, got ? BONE : SAGE); ty += 12; }); ty += 6; if (t > 700) rows(V.items, x + 5, ty, w - 10, rowH, BONE);
  }
  /* the way BAD WINTER does it: the room, then her in front of it in the same pixels, cut off by the band the words are on */
  const BAND = () => { const d = D.cage(V.p).drop; return tall ? Math.min(H - 60, IY + RH - 14 + d * 2) : H - 56 + d; };
  function drawFace(now, sh) {
    const st = S.stages[S.p], fz = V.frozen, k = fz || V.hold || V.done || N[S.node].who !== S.p || !/[a-z]/i.test(V.text[V.n - 1] || '') ? 0 : [0, 1, 2, 1][(now / 80 | 0) % 4]; let f = k ? KD.frame(V.face + '.' + k) : null;
    if (!f && !fz && now > V.blink) { if (now > V.blink + 120) V.blink = now + 1800 + Math.random() * (st > 1 ? 6500 : 3200); else f = KD.frame(V.face + '.b'); } f = f || KD.frame(V.face);
    if (S.p === 'me') place_() === 'livingroom' ? telly() : glass(); else if (!indoors()) drawHall(eyes(), now, { dark: .3 }); else blitRoom(picture(), V.cam); veiled(.04 + V.p * .14); if (!f) return;
    const slide = fz ? 0 : Math.round(12 * (1 - smooth(0, 220, now - V.faceAt))) * (S.p === 'dale' ? 1 : -1), up = [0, 0, 1, 1][breath()], X = Math.round((W - f.w) / 2) + sh + slide, y1 = S.p === 'me' && S.node ? Math.max(BAND(), boxAt().y) : BAND(), Y = y1 - f.h + 1 - up; for (let y = Math.max(0, -Y); y < f.h && y + Y < y1; y++) for (let x = Math.max(0, -X); x < f.w && x + X < W; x++) { const c = f.d[y * f.w + x]; if (c !== 255) buf[(y + Y) * W + x + X] = c; }
    if (up) { const o = (y1 - 1) * W; for (let x = 0; x < W; x++) buf[o + x] = buf[o - W + x]; } rect(0, y1, W, H - y1, INK);
  }
  function draw(now) {
    buf.fill(INK); boxes = []; const m = S.mode, fz = V.frozen;
    if (m === 'title') drawTitle(now); else if (m === 'go') drawGo(now); else if (m === 'game' && V.game) drawGame(now);
    else if (m === 'end') { if (V.still) blitRoom(V.still, V.cam); else drawHall(S.cam, now); drawEnd(now); }
    else {
      const sh = !fz && now < V.shake && disk.flicker ? ((now / 38 | 0) & 1 ? 3 : -3) : 0; if (!V.black) {
        const strip_ = V.crack && V.lean > .55; if (V.face) { drawFace(now, sh); } else if (!indoors()) { if (strip_) strip(V.crack, smooth(.55, 1, V.lean)); else drawHall(eyes(), now, { dark: Math.max(.58 * V.lean, V.crack ? smooth(.1, .5, V.lean) : 0) }); } else blitRoom(picture(), V.cam, sh);
        if (!V.face && !strip_) veiled(m === 'explore' || m === 'hall' ? .03 + V.p * .12 : .05 + V.p * .2 + .16 * V.lean); const fd = now - V.fade; if (fd < 260 && !fz) dimmed(1 - fd / 260, 0, H);
      }
      if (disk.flicker && !fz && now > V.dipAt && !V.hold) { if (now > V.dipAt + 90) { V.dipAt = now + 1400 + Math.random() * 6500; if (Math.random() < .3) V.dipAt = now + 70; } else dimmed(.25, Math.max(0, IY), Math.min(H, IY + RH)); }
      if (m === 'explore') drawSpots(now); else if (m === 'hall') drawDoors(now); else if (S.node && !(V.hold && S.ear)) drawBox(now);
    }
    drawHud(); flush();
  }
  /* to the canvas, one cell to a pixel. The browser scales it the rest of the way */
  function flush() {
    if (!img) { cv.width = W; cv.height = H; img = ctx.createImageData(W, H); px32 = new Uint32Array(img.data.buffer); } for (let i = 0; i < buf.length; i++) px32[i] = C32[buf[i]]; ctx.putImageData(img, 0, 0);
  }

  /* ------------------------------------------------------------------ loop */
  function step(now, dt) {
    if (V.frozen) return; const p = pressure(); V.p += (p - V.p) * Math.min(1, dt * (V.hold ? 0 : 3.2));
    if (S.mode === 'talk') {
      if (V.hold) { if (now >= V.hold) begin(V.next); }
      else if (!V.done) { const t = V.text; while (V.n < t.length && now - V.at >= V.wait[V.n]) { V.at += V.wait[V.n]; if (now - V.at > 400) V.at = now; const ch = t[V.n++]; if (/[a-z0-9]/i.test(ch)) A.blip(N[S.node].who || (/^"/.test(t) ? 'me' : ''), ch); } if (V.n >= t.length) finish(now); }
      else if (N[S.node].choices && open() && !V.items.length) relist();
    }
    if (S.mode === 'game' && V.game) { const d = V.down, m = V.game, was = m.hold; m.step(dt, { x: V.mx, y: V.my, down: !!(d && !d.on), W, H, IY, low: E.low, touch: E.touch, left: keys.has('left') || keys.has('stepl'), right: keys.has('right') || keys.has('stepr'), act: keys.has('act') }); if (m.hold !== was) relist(); if (m.over) played(); }
    const g = V.go; if (g && now >= g.t0 + g.ms) arrive();
    /* doors swing to where the story has them, or out of the way of someone going in */
    for (const id in V.hall.doors) { const to = g && g.from === 'hallway' && g.by === id ? 1 : V.hall.doors[id].open, d = to - (V.open[id] || 0); if (d) V.open[id] = Math.abs(d) < .01 ? to : (V.open[id] || 0) + clamp(d, -1, 1) * Math.min(1, dt * (g ? 7 : 3.2)); }
    V.lean = clamp(V.lean + (S.ear ? dt / .55 : -dt / .4)); if (!V.lean) V.ear = V.crack = null;
    if (S.mode === 'hall') { roam(now, dt); if (S.mode === 'hall') hear(now); return; } V.stride *= 1 - Math.min(1, dt * 8);
    if (!indoors() && S.mode === 'talk' && V.gaze !== null) { const d = turn(S.cam.yaw, V.gaze); S.cam.yaw += clamp(d * Math.min(1, dt * 4), -1.8 * dt, 1.8 * dt); if (Math.abs(d) < .01) V.gaze = null; }
    if (!indoors()) return;
    /* looking round a room, heavier next to him */
    let want = 0; if (S.mode === 'explore') {
      if (keys.has('left') || keys.has('stepl')) want = -1; if (keys.has('right') || keys.has('stepr')) want = 1; const d = V.down, edge = V.mx < 0 || V.my < Math.max(16, IY) ? 0 : V.mx < W * .12 ? -1 : V.mx > W * .88 ? 1 : 0; if (!want && edge) { if (d ? (now - d.t > 190 && !d.drag) : !coarse) { want = edge; if (d) d.held = true; } } if (want) V.aim = null; }
    const him = seat('dale'), sp = D.panSpeed(!!him && Math.abs(mid(him) - V.cam - W / 2) < 90) * (tall ? 1.25 : 1); V.vel += (want * sp - V.vel) * Math.min(1, dt * 7); if (Math.abs(V.vel) > .5) V.cam = clamp(V.cam + V.vel * dt, 0, RW - W); if (V.aim !== null) { const g = V.aim - V.cam; if (Math.abs(g) < .6) { V.cam = V.aim; V.aim = null; } else V.cam += g * Math.min(1, dt * 2.6); } A.look((V.cam + W / 2) / RW);
  }
  /* thirty pictures a second, sixty while she is moving in the hallway if this machine draws it fast enough */
  let last = 0, drawn = 0, raf = 0; const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; step(now, dt); if (now - drawn > (S.mode === 'hall' && V.cost < 5 ? 12 : 28)) { drawn = now; V.frames = (V.frames || 0) + 1; draw(now); } };
  const seen = new ResizeObserver(() => { size(); if (V.frozen) draw(performance.now()); }); A.setMuted(!disk.audio); toggles(); title(); size(); seen.observe($('stage')); cloud.open(); raf = requestAnimationFrame(loop);
  function stop() { if (gone.aborted) return; cancelAnimationFrame(raf); seen.disconnect(); clearTimeout(cloud.timer); halt.abort(); leaving(); A.quit(); }
  KD.game = { S, V, disk, get boxes() { return boxes; }, get size() { return { W, H, IY, tall, scale }; }, load, tap, travel, walkTo, show, stop };
})();
