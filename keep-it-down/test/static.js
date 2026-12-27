/* node test/static.js : the script joins up, every line fits its box, every face, picture and spot it asks for exists, the palette is six colours, packed frames come back whole, nothing external */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), bad = [], ok = (c, m) => { if (!c) bad.push(m); }; for (const f of ['gfx', 'font', 'director', 'house', 'rooms', 'cast', 'hallwreck', 'hall', 'lines', 'story', 'unpack', 'games']) require('../src/' + f + '.js');
const KD = globalThis.KD, ST = KD.story, { N, PATHS } = ST, F = KD.font, PEOPLE = ['diane', 'greg', 'dale', 'me'], ROOMS = ['kitchen', 'livingroom', 'bathroom', 'mine', 'theirs', 'spare'];

/* the script: links, lengths, letters. test/sim.js proves the rest by playing it */
const DO = ['leave', 'go', 'game', 'card'], SFX = ['tap', 'tick', 'tvon', 'tvoff', 'latch', 'door', 'step', 'crash', 'open', 'locked', 'ajar', 'bolt', 'knock', 'creak', 'thump', 'dip'], seen = new Map(), ECHO = [];   // said twice on purpose
const spots = new Set([...Object.keys(KD.hall.DOORS), ...Object.keys(KD.hall.THINGS), 'dale']); for (const r of ROOMS) for (const k in KD.rooms[r].spots) spots.add(k);
for (const k in N) {
  const q = N[k], all = q.text + (q.choices || []).map(c => c.label).join(''); ok(!seen.has(q.text) || ECHO.includes(k), `${k} says the same as ${seen.get(q.text)}`); seen.set(q.text, k);
  ok(F.wrap(q.text, 204).length <= 4, `more than four lines: ${k}`); ok(F.wrap(q.text, 168).length <= 6, `too long for the smallest screen: ${k}`); for (const c of q.choices || []) { ok(F.width(c.label) <= 200, `choice too wide: ${c.label}`); ok(typeof c.next === 'function' || N[c.next], `${k} goes nowhere with ${c.label}`); }
  for (const ch of all) ok(F.glyph(ch) !== F.glyph('?') || ch === '?', `no letter for ${ch} in ${k}`); ok(!/ {2}|\.\.\.|\bas (if|though)\b|\blike an? \b|[!?]{2}/i.test(all), `against the writing rules: ${k}`);
  if (typeof q.next === 'string') ok(N[q.next], `${k} goes to ${q.next}`); ok(!q.do || DO.includes(q.do), `do ${q.do}`); ok(q.do === 'game' ? ST.GAMES[q.game] : !q.game, `game ${q.game}`); ok(!q.sfx || SFX.includes(q.sfx), `sfx ${q.sfx}`); ok(!q.look || spots.has(q.look), `${k} looks at ${q.look}`); if (q.off) ok(q.p === null || q.p === 'me', `heard and seen at once: ${k}`);
}
for (const id of [ST.START, ...Object.values(PATHS).map(p => p.start)]) ok(N[id], 'no ' + id);

KD.FRAMES = JSON.parse(fs.readFileSync(R + '/art/frames.json')); const has = k => ok(KD.FRAMES[k], 'not baked: ' + k);
/* faces: every one a line asks for is a look that person has, and is there at every stage with its mouths and its blink */
for (const w of PEOPLE) for (const ex of ST.HAS[w]) for (const st of [0, 1, 2, 3]) { const f = ST.face(w, ex, st); ok(f === w + '_' + ex + st, `${w} ${ex} at ${st} is ${f}`); for (const v of w === 'me' ? ['', '.b'] : ['', '.b', '.1', '.2']) has(f + v); }
for (const k in N) { const q = N[k], w = q.p === undefined ? q.who : q.p; if (w && q.ex && !q.off) ok(ST.HAS[w].includes(q.ex), `${w} can't look ${q.ex}: ${k}`); if (q.p === 'me') ok(/^(bathroom_mirror|marks|p_8)/.test(k) || q.view === 'livingroom', 'nothing to see herself in: ' + k); }
/* rooms: all four stages of each, everybody who can be in one, and no two stages the same */
for (const r of ROOMS) { const seen = new Set(); for (const d of [0, 1, 2, 3]) { has(r + d); seen.add(KD.FRAMES[r + d][3]); if (KD.CAST[r]) { has(r + d + '_f'); for (const w in KD.CAST[r]) { has(`s_${w}_${r}${d}`); ok(KD.rooms[r].spots[w], 'nowhere to press ' + w + ' in ' + r); } } } ok(seen.size === 4, r + ' repeats a stage'); for (const c of [1, 2, 3, 4]) { for (const w of ['friction', 'complicity', 'avoidance']) { const S = Object.assign(ST.fresh(), { cycle: c, room: r, flags: { eve: w, night: w, dined: c > 1 ? 1 : 0, dark: c > 2 ? 1 : 0 } }); ST.settle(S); for (const h of ST.HOT[r](S)) ok(KD.rooms[r].spots[h.id], `no spot ${h.id} in ${r}`); } } }
for (const h of ST.hall(ST.fresh())) ok(KD.hall.THINGS[h.id], `no ${h.id} in the hall`); has('out'); for (const d of [0, 1, 2, 3]) { has('hand' + d); has('dale_flat' + d); }

/* what is packed, and the page it goes into */
for (const k in KD.FRAMES) ok(KD.frame(k).d.every(c => c < 6 || c === 255), 'odd colour in ' + k);
const h = fs.readFileSync(R + '/dist/index.html', 'utf8').replace(/KD\.FRAMES = .*/, ''); ok(!/(src|href)\s*=\s*["']?https?:|url\(\s*["']?https?:|@import|fetch\(/.test(h), 'something external'); ok(!/TODO|FIXME|placeholder/i.test(h), 'loose end'); const hex = new Set((h.match(/#[0-9a-f]{6}\b/gi) || []).map(x => x.toLowerCase())); ok([...hex].every(x => ['#0b0d0b', '#d9dbc8', '#2d382d', '#6e653a', '#6b1818', '#b81d2a'].includes(x)), 'colours ' + [...hex]);
console.log(bad.length ? 'FAIL ' + bad.length : 'static ok', Object.keys(N).length, 'lines', Object.keys(KD.FRAMES).length, 'frames'); for (const b of [...new Set(bad)].slice(0, 40)) console.log('  ' + b.slice(0, 400)); process.exit(bad.length ? 1 : 0);
