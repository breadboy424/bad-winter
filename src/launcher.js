/* The start screen: two games, pick one. It puts that game's markup, styles and scripts in the page, and takes all of it out again
   when the game's own title sends you back. Each time a game is opened it starts from nothing but its save. */
(function () {
  const F = (() => { const globalThis = { BW: {} }; /*FONT*/ return globalThis.BW.font; })();      // the games' lettering, kept to itself
  const ART = /*ART*/, WORDS = 76, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const GAMES = [
    { id: 'bw', space: 'BW', name: 'BAD WINTER', key: 'badwinter.v1', doc: 'save', ends: ['A', 'B', 'C', 'D', 'E', 'F', 'G'], act: s => typeof s.id === 'string' ? +s.id[1] || 4 : 0 },      // s2_hair_1, x2_bath: act 2. end_*: act 4
    { id: 'kd', space: 'KD', name: 'KEEP IT DOWN', key: 'keepitdown.v3', doc: 'keepitdown', v: 3, ends: ['walk', 'peace', 'table'], act: s => +s.cycle || 0 }
  ];
  const home = document.getElementById('home'), front = document.getElementById('front'), cv = front.querySelector('canvas'), ctx = cv.getContext('2d', { alpha: false }), pageTitle = document.title;
  let halt = null, parts = [], playing = null, since = 0, hot = null, keyed = false;

  /* ------------------------------------------------------------ where you are */
  const parse = s => { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  /* read only. The newer of this device's save and the account's says which act; an ending seen on either counts */
  function state(g) {
    let near = null; try { near = parse(localStorage.getItem(g.key)); } catch (e) { /* no storage here */ } near = near || {};
    const far = g.far || {}, later = (far.at || 0) > (near.at || 0), save = later ? parse(far.save) : near.save, act = save && typeof save === 'object' ? g.act(save) : 0;
    const seen = g.ends.filter(e => [near.endings, far.endings].some(l => Array.isArray(l) && l.includes(e))).length, out = [];
    if (act > 0 && act < 5) out.push('Act ' + act); if (seen) out.push(`Endings: ${seen} of ${g.ends.length}`); return out.length ? out : ['New'];
  }
  /* a phone that has never played may still have an account that has */
  async function ask() {
    try {
      if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const uid = await user.id(); if (!uid) return;
      for (const g of GAMES) { let off = null, got = false; off = db.doc('data/users/' + uid + '/' + g.doc).onSnapshot(v => { if (got || v.metadata.fromCache) return; got = true; if (off) off(); if (v.exists && (!g.v || v.data().v === g.v)) { g.far = v.data(); if (!playing) draw(); } }, () => { /* refused: what is on this device will do */ }); if (got) off(); }
    } catch (e) { /* signed out or offline */ }
  }

  /* ----------------------------------------------------------------- drawing */
  /* a whole number of device pixels to each of ours, never under 1.75 css pixels, so the small text is 14 tall at least */
  function draw() {
    const cs = getComputedStyle(home), side = k => parseFloat(cs['padding' + k]) || 0, w = Math.max(120, home.clientWidth - side('Left') - side('Right')), h = Math.max(120, home.clientHeight - side('Top') - side('Bottom')), dpr = window.devicePixelRatio || 1, tall = h > w;
    const n = Math.max(Math.ceil(1.75 * dpr), Math.floor(Math.min(w * dpr / (tall ? 180 : 440), h * dpr / (tall ? 270 : 180)))), K = n / dpr, W = Math.floor(w / K), H = Math.floor(h / K), gap = 11;
    cv.width = W; cv.height = H; cv.style.width = W * K + 'px'; cv.style.height = H * K + 'px';
    const img = ctx.createImageData(W, H), px = new Uint32Array(img.data.buffer), rgb = c => (255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; px.fill(rgb(ART.bw.pal[0]));
    const across = tall ? W : W >> 1, pic = Math.max(24, Math.min(96, across - WORDS - gap - 12, tall ? (H - 36) >> 1 : H - 20)), row = pic + gap + WORDS;
    /* what is spare goes between the two and round the outside, more of it outside */
    const apart = tall ? Math.max(12, Math.min(44, (H - 2 * pic) / 3 | 0)) : Math.max(12, Math.min(56, (W - 2 * row) / 3 | 0)), X0 = (tall ? W - row : W - 2 * row - apart) >> 1, Y0 = (tall ? H - 2 * pic - apart : H - pic) >> 1;
    const room = (tall ? W - X0 : row + (apart >> 1)) - pic - gap - 4, says = GAMES.map(state).map(st => { const one = st.join('. '); return { one, lines: F.width(one) <= room ? [one] : st }; }), deep = Math.max(...says.map(s => s.lines.length));      // both names on one level
    GAMES.forEach((g, i) => {
      const A = ART[g.id], pal = A.pal.map(rgb), x = X0 + (tall ? 0 : i * (row + apart)), y = Y0 + (tall ? i * (pic + apart) : 0), put = (a, b, c) => { if (a >= 0 && b >= 0 && a < W && b < H) px[b * W + a] = pal[c]; };
      const paint = (s, a, b, sx, sy, sw, sh, soft) => { for (let v = 0; v < sh; v++) for (let u = 0; u < sw; u++) { const c = s.d[(v + sy) * s.w + u + sx]; if (c !== '.' && (!soft || BAYER[(v & 3) * 4 + (u & 3)] < (1 - Math.pow(Math.pow(Math.abs(2 * u / sw - 1), 5) + Math.pow(Math.abs(2 * v / sh - 1), 5), .2)) * sw / 2 / soft)) put(a + u, b + v, +c); } };
      paint(A.still, x, y, (96 - pic) >> 1, Math.min(96 - pic, (96 - pic) * .35 | 0), pic, pic, 11);      // it goes out at the edges in the dither, with the corners taken off
      const { one, lines } = says[i], tx = x + pic + gap; let ty = y + ((pic - 36 - 7 - deep * 11) >> 1);
      for (const s of A.name) { paint(s, tx, ty, 0, 0, s.w, s.h); ty += 18; }
      if (hot === g || (keyed && document.activeElement === g.button)) for (let u = 0; u < WORDS; u++) { put(tx + u, ty, 5); put(tx + u, ty + 1, 5); }
      ty += 7; for (const l of lines) { let q = tx; for (const ch of l) { F.glyph(ch).forEach((col, u) => { for (let v = 0; v < 8; v++) if (col >> v & 1) put(q + u, ty + v, 1); }); q += F.adv(ch); } ty += 11; }
      const pad = Math.min(8, apart >> 1), b = g.button.style; b.left = Math.max(0, x - pad) * K + 'px'; b.top = Math.max(0, y - pad) * K + 'px'; b.width = Math.min(W, tall ? W - x + pad : row + 2 * pad) * K + 'px'; b.height = (pic + 2 * pad) * K + 'px'; g.button.textContent = g.name + '. ' + one + '.';
    });
    ctx.putImageData(img, 0, 0);
  }

  /* ---------------------------------------------------------------- in and out */
  function open(g) {
    halt.abort(); home.remove(); hot = null; playing = g; document.title = g.name; window[g.space] = { home: back };
    parts = [...document.getElementById(g.id + '-page').content.cloneNode(true).childNodes]; document.body.append(...parts);
    for (const t of document.querySelectorAll(`script[data-game="${g.id}"]`)) { const s = document.createElement('script'); s.textContent = t.textContent; document.body.append(s); s.remove(); }
  }
  function back() {
    const g = playing; if (!g) return; window[g.space].game.stop(); for (const p of parts) p.remove(); parts = []; delete window[g.space]; playing = null; show(); g.button.focus({ preventScroll: true }); draw();
  }
  function show() {
    halt = new AbortController(); const o = { signal: halt.signal }, seen = new ResizeObserver(draw); document.title = pageTitle; since = performance.now(); document.body.append(home); seen.observe(home); halt.signal.addEventListener('abort', () => seen.disconnect());
    for (const g of GAMES) {
      const b = g.button; b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hot = g; draw(); } }, o); b.addEventListener('pointerleave', () => { hot = null; draw(); }, o); b.addEventListener('focus', draw, o); b.addEventListener('blur', draw, o);
      b.addEventListener('click', () => { if (performance.now() - since > 350) open(g); }, o);      // the tap that left the last game can still land here as a click
    }
    window.addEventListener('pointerdown', () => { if (keyed) { keyed = false; draw(); } }, o);
    window.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const at = GAMES.findIndex(g => g.button === document.activeElement), k = e.key, arrow = /^Arrow/.test(k), go = k === 'Enter' || k === ' ';
      if (!keyed) { keyed = true; draw(); } if (go && e.repeat) return e.preventDefault();
      if (arrow || (go && at < 0)) { e.preventDefault(); GAMES[at < 0 ? 0 : k === 'ArrowUp' || k === 'ArrowLeft' ? 0 : 1].button.focus(); }
    }, o);
    draw();
  }
  for (const g of GAMES) { g.button = document.createElement('button'); g.button.type = 'button'; front.append(g.button); }
  show(); ask();
})();
