/* node test/sim.js [runs] [-v] : plays the story without a screen, by the same rules as engine.js, thousands of times.
   Every line must be reachable, every run must get to an ending, no part may end without most of the house having been walked through and a door listened at, nobody may be
   asked how it ends, the three ways through have to be different from dinner on, nobody may name it before she does, and no two choices may come to the same thing. */
const fs = require('fs'), path = require('path'); for (const f of ['gfx', 'font', 'cast', 'director', 'lines', 'story']) require('../src/' + f + '.js');
const ST = globalThis.KD.story, N = ST.N, RUNS = +process.argv[2] || 1600, bad = new Set(), no = m => bad.add(m), ENDS = Object.keys(ST.PATHS), ALL = Object.keys(N), TR = ['friction', 'complicity', 'avoidance'], DOORS = ['front', 'kitchen', 'bathroom', 'theirs', 'mine', 'spare', 'livingroom'];
let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, any = l => l[rnd() * l.length | 0];
const hits = {}, taken = {}, pics = new Set(), shown = {}, played = {}, paths = {}, need = [0, 9, 9, 9, 9], cyc = {};
/* one player, from the first line. who.choose(S, choices, id) answers, who.plan(S, things) picks what to touch next. budget: how many things before giving up */
function play(who, S = null, budget = 1500) {
  const seen = new Set(), log = [], fresh = !S; let steps = 0, did = 0, end = null, last = null, inside = new Set([(S || { room: 'mine' }).room]), ears = new Set(), was = S ? S.cycle : 1; S = S || Object.assign(ST.fresh(), { mode: 'talk' });
  const effect = o => { if (o.t) for (const k in o.t) { if (!TR.includes(k)) no('tracker ' + k); S.t[k] += o.t[k]; } if (o.set) o.set(S); ST.settle(S);
    if (S.cycle !== was) { if (fresh) { need[was] = Math.min(need[was], inside.size); if (!ears.has('spare')) no('part ' + was + ' ended without a word from Dale\'s door'); for (const [f] of ST.need(Object.assign({}, S, { cycle: was }))) if (!S.flags[f] && f !== 'dined') no('part ' + was + ' ended without ' + f); } if (S.cycle !== was + 1) no('from part ' + was + ' to ' + S.cycle); was = S.cycle; inside = new Set([S.room]); ears = new Set(); } };
  const look = () => { if (S.room !== 'hallway' || S.view) { const q = ST.scene(S); pics.add(q.base); if (q.front) pics.add(q.front); for (const p of q.people) pics.add(p.frame); } if (S.p) pics.add(ST.face(S.p, S.ex, S.stages[S.p])); (cyc[S.cycle] = cyc[S.cycle] || new Set()).add(S.decay); };
  const idle = () => { S.mode = 'explore'; S.p = null; if (end) return; const id = ST.tick(S); if (id && id !== last) { last = id; return speak(id); } if (id) no('tick repeats ' + id); last = null; };
  const arrive = room => { S.room = room; S.node = null; S.view = null; S.p = null; S.mode = 'explore'; inside.add(room); ST.settle(S); look(); const id = ST.enter(S); return id ? speak(id) : idle(); };
  function speak(id) {
    while (id) {
      if (++steps > 5000) { no('never ends, at ' + id); end = 'lost'; return; } const q = N[id]; if (!q) { no('no line ' + id); return; } S.mode = 'talk'; S.node = id; S.view = q.view || null; if ('p' in q) S.p = q.p; else if (q.who && !q.off) S.p = q.who; if (q.ex) S.ex = q.ex; effect(q); seen.add(id); hits[id] = (hits[id] || 0) + 1; log.push(id); look();
      if (q.do && q.next) no('next and do: ' + id); if (q.who && !q.off && S.p !== q.who) no('the wrong face for ' + id);
      if (q.who && !q.off && S.room !== 'hallway' && !['ca', 'fa', 'zc'].includes(id.slice(0, 2)) && S.where[q.who] !== S.room) no(q.who + ' speaks in ' + S.room + ' but is in ' + S.where[q.who] + ': ' + id);
      if (q.choices) { const l = ST.picks(S, id); if (l.length < 2 || l.length > 4) no(l.length + ' choices at ' + id); const c = who.choose(S, l, id); (taken[id] = taken[id] || {})[c.label] = 1; effect(c); id = c.next; continue; }
      const next = typeof q.next === 'function' ? q.next(S) : q.next; if (next) { id = next; continue; }
      if (q.do === 'leave') return arrive('hallway'); if (q.do === 'game') { const G = ST.GAMES[q.game], k = Object.keys(G), o = who.game ? who.game(S, q.game, k) : any(k); played[q.game + ' ' + o] = 1; effect(G[o]); id = typeof G[o].next === 'function' ? G[o].next(S) : G[o].next; continue; } if (q.do === 'card') { end = S.path; if (!ST.coda(S)) no('no last line'); if (fresh) { need[4] = Math.min(need[4], inside.size); if (!ears.has('spare')) no('the last part without a word from Dale\'s door'); } return; }
      id = null;
    }
    S.node = null; S.view = null; idle();
  }
  if (fresh) speak(ST.START); else idle();
  while (!end) {
    if (++did > budget) break; const list = [], D = ST.doors(S);
    if (S.room === 'hallway') {
      if (!ST.goal(S)) no('nothing on her mind'); for (const id of DOORS) { if (!D[id] || !(D[id].open >= 0 && D[id].open <= 1) || (D[id].feet && !D[id].light)) no('door ' + id); const o = ST.door(S, id); if (!o.act || (!o.listen && D[id].open < 1)) no('nothing at ' + id); if ((o.listen && !N[o.listen.run(S)])) no('no sound at ' + id + S.cycle); list.push({ at: 'door ' + id, run: o.act.run }); if (o.listen) list.push({ at: 'ear ' + id, run: () => { ears.add(id); return o.listen.run(S); } }); }
      for (const h of ST.hall(S)) list.push({ at: 'thing ' + h.id, run: h.run });
    } else for (const h of ST.HOT[S.room](S)) { if (!h.door && !N[h.run(S)]) no(`nothing to say about ${S.room} ${h.id} in part ${S.cycle}`); list.push({ at: S.room + ' ' + h.id, run: h.run, out: h.door, main: h.main }); }
    const pick = who.plan(S, list); if (!pick) break; const r = pick.run(S); ST.settle(S); last = null;
    if (typeof r === 'string') { shown[pick.at + S.cycle] = 1; speak(r); } else if (r && r.go) arrive(r.go); else no('nothing happens at ' + pick.at);
    if (who.each) who.each(S);
  }
  return { S, seen, log, end, did };
}
/* somebody who leans one way: says what suits them, looks at new things first, and only now and then goes back to one */
const person = (want, keen) => { const done = {}; return { game: (S, g, k) => want && rnd() < keen ? k.find(o => ST.GAMES[g][o].t[want]) : any(k), choose: (S, l) => { const w = want ? l.filter(c => c.t && c.t[want]) : []; return w.length && rnd() < keen ? any(w) : any(l); }, plan: (S, l) => { const id = o => S.cycle + o.at, k = o => done[id(o)] || 0, m = l.filter(o => o.main && !k(o)), low = Math.min(...l.map(k)), o = m.length ? m[0] : rnd() < .2 ? any(l) : any(l.filter(x => k(x) === low)); done[id(o)] = k(o) + 1; return o; } }; };
const scout = want => { const w = {}; return { choose: (S, l, id) => { const u = l.filter(c => !(taken[id] || {})[c.label]); if (u.length) return any(u); const t = want ? l.filter(c => c.t && c.t[want]) : []; return t.length && rnd() < .8 ? any(t) : any(l); }, plan: (S, l) => { const s = o => (w[o.at] || 0) * 3 + (shown[o.at + S.cycle] ? 1 : 0) + rnd() * 2, o = l.map(x => [s(x), x]).sort((a, b) => a[0] - b[0])[0][1]; w[o.at] = (w[o.at] || 0) + 1; return o; } }; };

/* ------------------------------------------------------------- the runs */
const t0 = Date.now(), ends = {}, by = {}, len = [], acts = [], way = {}, met = {}, look = {}; for (const want of [null, ...TR]) for (let i = 0; i < RUNS / 4; i++) {
  const r = play(person(want, .85)), k = want || 'nobody', f = r.S.flags; if (!r.end || r.end === 'lost') no('a run without an ending, ' + r.S.cycle + ' ' + JSON.stringify(r.S.flags)); ends[r.end] = (ends[r.end] || 0) + 1; (by[k] = by[k] || {})[r.end] = (by[k][r.end] || 0) + 1; len.push(r.seen.size); acts.push(r.did);
  (way[k] = way[k] || {})[f.eve[0] + f.night[0]] = (way[k][f.eve[0] + f.night[0]] || 0) + 1; if (want && f.eve === want && f.night === want) { const m = met[want] = met[want] || {}; for (const id of r.seen) { const c = /^n?(\d)?/.test(id) && ALL.indexOf(id) >= ALL.indexOf('n2') ? id : null; if (c) m[c] = (m[c] || 0) + 1; } met[want].runs = (met[want].runs || 0) + 1; }
}
const WANT = { friction: 'table', complicity: 'peace', avoidance: 'walk' }; for (const w of TR) { const n = RUNS / 4; if ((by[w][WANT[w]] || 0) / n < .85) no(w + ' does not end where it was going: ' + JSON.stringify(by[w])); if ((way[w][w[0] + w[0]] || 0) / n < .8) no(w + ' has not shown by the night: ' + JSON.stringify(way[w])); }
for (const e of ENDS) if (!ends[e]) no('ending ' + e);
/* two people who have been different so far are in different scenes, long before breakfast */
const only = {}; for (const w of TR) { const mine = Object.keys(met[w]).filter(k => k !== 'runs' && met[w][k] / met[w].runs > .15), o = TR.filter(x => x !== w); only[w] = mine.filter(k => ALL.indexOf(k) < ALL.indexOf('n4') && o.every(x => (met[x][k] || 0) / met[x].runs < .01)).length; if (only[w] < 25) no(`only ${only[w]} lines before the last morning that are ${w}'s own`); }
/* the end is worked out and nothing asks: the same state always ends the same way, one thing done differently with her hands can change it, and with nothing in her pocket there is no table to break */
{ const base = () => Object.assign(ST.fresh(), { cycle: 4, flags: { night: 'friction', eve: 'friction', kept: 1, page: 1, bolted: 1 }, t: { friction: 14, complicity: 14, avoidance: 10 } }), v = o => { const S = base(); Object.assign(S.flags, o); return ST.verdict(S); }; if (v({}) !== 'table' || v({}) !== v({})) no('verdict'); if (v({ kept: 0, page: 0 }) === 'table') no('a table broken with nothing to show'); if (v({ scrub: 'clean', dial: 'held', heard: 'out' }) !== 'peace') no('what she does with her hands does not count'); if (v({ kept: 0, broke: 1, heard: 'all' }) === 'table') no('one thing is enough'); }
if (ALL.some(id => N[id].do === 'final') || Object.values(ST.PATHS).some(p => p.what)) no('there is still a last question'); for (const id of ALL) for (const c of N[id].choices || []) { if (Object.values(ST.PATHS).some(p => p.start === c.next)) no('an ending can be picked at ' + id); }
for (const id of ALL.slice(ALL.findIndex(k => k === 'b1'))) if (N[id].choices) no('a choice in an ending: ' + id);
/* staying in one room, however long, never ends a part. Nor does every room without Dale's door */
for (const c of [1, 2, 3, 4]) for (const room of ST.ROOMS) for (const flags of [{}, { dined: 1, ear2: 1 }, { ear3: 1 }]) { const S = Object.assign(ST.fresh(), { cycle: c, room, mode: 'explore', flags: Object.assign({ talked: c > 1 ? 1 : 0, eve: 'friction', night: 'friction', dined: c > 1 ? 1 : 0 }, flags) }); if (room === 'spare' && c !== 3) continue; const r = play({ choose: (S, l) => any(l), plan: (S, l) => { const q = l.filter(o => !o.out); return S.room === 'hallway' ? null : any(q); } }, S, 400); if (r.S.cycle !== c || r.end) no(`part ${c} can be finished from the ${room} alone`); }
for (let i = 0; i < 60; i++) { const r = play({ choose: (S, l) => any(l), plan: (S, l) => any(l.filter(o => o.at !== 'ear spare')) }, null, 500); if (r.S.cycle !== 1 || r.end) no('the afternoon ends without listening at his door'); }
need.forEach((v, i) => { if (i && v < 5) no(`part ${i} can be finished in ${v} places`); });
/* from anywhere: stop in the middle, save, load, and it still gets to an ending */
for (let i = 0; i < 400; i++) { let n = rnd() * 90 | 0, kept = null; const p = person(any([null, ...TR]), .8); p.each = S => { if (n-- === 0 && !S.path) kept = JSON.stringify(S); }; play(p); if (kept && !play(person(null, 0), Object.assign(JSON.parse(kept), { node: null })).end) no('stuck in ' + kept); }
const missing = () => ALL.some(id => !hits[id] || (N[id].choices || []).some(c => !(taken[id] || {})[c.label])); for (let i = 0; i < 4000 && missing(); i++) play(i % 3 === 2 ? { choose: (S, l) => any(l), plan: (S, l) => any(l) } : i & 1 ? scout([null, ...TR][(i >> 1) % 4]) : person([null, ...TR][(i >> 1) % 4], .7));
for (const id of ALL) if (!hits[id]) no('nobody ever sees ' + id); for (const id of ALL) for (const c of N[id].choices || []) if (!(taken[id] || {})[c.label]) no(`nobody ever picks ${c.label} at ${id}`);
/* the house keeps time with the story: clean for the first part, and it never goes back */
if (!cyc[1].has(0) || !cyc[4].has(3) || cyc[4].size > 1) no('the house in each part: ' + JSON.stringify(Object.entries(cyc).map(([k, v]) => [k, ...v])));

/* -------------------------------------------------------------- what is said */
const dinner = ALL.indexOf('n2'), said = id => N[id].text + ' ' + (N[id].choices || []).map(c => c.label).join(' '); let named = 0; ALL.forEach((id, i) => {
  if (/\b(rap(e|ed|ist)|assault\w*|molest\w*|abus\w*|sex\w*|consent\w*)\b/i.test(said(id))) { named++; if (id !== 'b7') no('it is named at ' + id); }
  if (/\b(stitch\w*|signature|signed|loan|bank|forged?|amnesia|(I|you) slipped|shov\w*|hospital|concuss\w*|my head)\b/i.test(said(id))) no('left over from the other story: ' + id);
  if (/\b(kiddo|good girl|little girl|when (you|I) (was|were) (little|small|\w+teen|six|seven|eight|nine|ten))\b/i.test(said(id))) no('she is twenty-nine: ' + id);
  if (i < dinner && !/[234]\w?$/.test(id) && /\b(lying|lied|truth|secret|blame|fault|sheets? was|touch\w*|came into|hurt|police)\b/i.test(said(id)) && !/^p\d/.test(id)) no('too much, too early at ' + id); }); if (named !== 1) no('she never says it');
let pairs = 0; for (const id of ALL) { const l = N[id].choices || []; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { pairs++; const st = Object.assign(ST.fresh(), { flags: { eve: 'friction', night: 'friction' } }), to = q => N[typeof q === 'function' ? q(st) : q], a = to(l[i].next), b = to(l[j].next); if (a === b || a.text === b.text) no(`the same answer to "${l[i].label}" and "${l[j].label}"`); } }
const src = ['lines', 'story'].map(f => fs.readFileSync(path.join(__dirname, '../src/' + f + '.js'), 'utf8')).join('\n'), wrote = new Set(), read = new Set(['kept', 'page', 'sheets', 'mine', 'ring']); for (const m of src.matchAll(/\bflag\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'(\w+)'/g)) wrote.add(q[1]); for (const m of src.matchAll(/(?:\bflags|\bf)\.([a-z]\w*)\b(?!\()(\s*=(?!=))?/g)) (m[2] ? wrote : read).add(m[1]); for (const m of src.matchAll(/once\(f, '(\w+)'/g)) read.add(m[1]); for (const k of ['scrub', 'heard', 'dial']) wrote.add(k); for (const f of wrote) if (!read.has(f)) no('written and never read: ' + f); for (const f of read) if (!wrote.has(f)) no('read and never written: ' + f);

const mid = l => l.slice().sort((a, b) => a - b)[l.length >> 1]; console.log(`${ALL.length} lines, ${pairs} pairs of choices compared, ${wrote.size} things remembered, ${pics.size} pictures used, ${((Date.now() - t0) / 1000).toFixed(1)} s`); console.log(`  a run: ${mid(len)} lines, ${mid(acts)} things touched. Fewest places seen in each part:`, need.slice(1).join(' '), ' endings', ends); for (const k in ST.GAMES) for (const o in ST.GAMES[k]) if (!played[k + ' ' + o]) no('never happens: ' + k + ' ' + o); console.log('  ending by leaning', by, ' evening and night', way, ' own lines', only, ' house', Object.entries(cyc).map(([k, v]) => k + ':' + [...v].sort().join('')).join(' ')); if (process.argv.includes('-v')) console.log(play(person(null, 0)).log.join(' '));
globalThis.PICS = pics; console.log(bad.size ? 'FAIL ' + bad.size : 'sim ok'); for (const b of [...bad].slice(0, 60)) console.log('  ' + b); process.exitCode = bad.size ? 1 : 0;
