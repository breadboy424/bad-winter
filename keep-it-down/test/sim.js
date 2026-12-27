/* node test/sim.js [runs] [-v] : plays the story without a screen, by the same rules as engine.js, thousands of times.
   Every line must be reachable, every run must get to an ending, no part may end without most of the house having been walked through and a door listened at,
   nobody may say what happened before the end of the night, and no two choices may come to the same thing. */
const fs = require('fs'), path = require('path'); for (const f of ['gfx', 'font', 'cast', 'director', 'lines', 'story']) require('../src/' + f + '.js');
const ST = globalThis.KD.story, N = ST.N, RUNS = +process.argv[2] || 1600, bad = new Set(), no = m => bad.add(m), ENDS = Object.keys(ST.PATHS), ALL = Object.keys(N), TR = ['friction', 'complicity', 'avoidance'], DOORS = ['front', 'kitchen', 'bathroom', 'theirs', 'mine', 'spare', 'livingroom'];
let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, any = l => l[rnd() * l.length | 0];
const hits = {}, taken = {}, pics = new Set(), shown = {}, need = [0, 9, 9, 9, 9], cyc = {};
/* one player, from the first line. who.choose(S, choices, id) answers, who.plan(S, things) picks what to touch next. budget: how many things before giving up */
function play(who, S = null, budget = 1500) {
  const seen = new Set(), log = [], fresh = !S; let steps = 0, did = 0, end = null, last = null, inside = new Set([(S || { room: 'mine' }).room]), ears = new Set(), was = S ? S.cycle : 1; S = S || Object.assign(ST.fresh(), { mode: 'talk' });
  const effect = o => { if (o.t) for (const k in o.t) { if (!TR.includes(k)) no('tracker ' + k); S.t[k] += o.t[k]; } if (o.set) o.set(S); ST.settle(S);
    if (S.cycle !== was) { if (fresh) { need[was] = Math.min(need[was], inside.size); if (!ears.has('spare')) no('part ' + was + ' ended without a word from Dale\'s door'); for (const [f] of ST.NEED[was]) if (!S.flags[f]) no('part ' + was + ' ended without ' + f); } if (S.cycle !== was + 1) no('from part ' + was + ' to ' + S.cycle); was = S.cycle; inside = new Set([S.room]); ears = new Set(); } };
  const look = () => { if (S.room !== 'hallway' || S.view) { const q = ST.scene(S); pics.add(q.base); if (q.front) pics.add(q.front); for (const p of q.people) pics.add(p.frame); } if (S.p) pics.add(ST.face(S.p, S.ex, S.stages[S.p])); (cyc[S.cycle] = cyc[S.cycle] || new Set()).add(S.decay); };
  const idle = () => { S.mode = 'explore'; S.p = null; if (end) return; const id = ST.tick(S); if (id && id !== last) { last = id; return speak(id); } if (id) no('tick repeats ' + id); last = null; };
  const arrive = room => { S.room = room; S.node = null; S.view = null; S.p = null; S.mode = 'explore'; inside.add(room); ST.settle(S); look(); const id = ST.enter(S); return id ? speak(id) : idle(); };
  function speak(id) {
    while (id) {
      if (++steps > 5000) { no('never ends, at ' + id); end = 'lost'; return; } const q = N[id]; if (!q) { no('no line ' + id); return; } S.mode = 'talk'; S.node = id; S.view = q.view || null; if ('p' in q) S.p = q.p; else if (q.who && !q.off) S.p = q.who; if (q.ex) S.ex = q.ex; effect(q); seen.add(id); hits[id] = (hits[id] || 0) + 1; log.push(id); look();
      if (q.do && q.next) no('next and do: ' + id); if (q.who && !q.off && S.p !== q.who) no('the wrong face for ' + id);
      if (q.who && !q.off && S.room !== 'hallway' && !['ca', 'fa'].includes(id.slice(0, 2)) && S.where[q.who] !== S.room) no(q.who + ' speaks in ' + S.room + ' but is in ' + S.where[q.who] + ': ' + id);
      if (q.choices) { const l = ST.picks(S, id); if (l.length < 2 || l.length > 4) no(l.length + ' choices at ' + id); const c = who.choose(S, l, id); (taken[id] = taken[id] || {})[c.label] = 1; effect(c); id = c.next; continue; }
      const next = typeof q.next === 'function' ? q.next(S) : q.next; if (next) { id = next; continue; }
      if (q.do === 'leave') return arrive('hallway'); if (q.do === 'card') { end = S.path; if (!ST.coda(S)) no('no last line'); return; }
      if (q.do === 'final') { if (fresh) { need[4] = Math.min(need[4], inside.size); if (!ears.has('spare')) no('the last part without a word from Dale\'s door'); } S.path = who.end || any(ENDS); id = ST.PATHS[S.path].start; continue; } id = null;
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
const person = (want, keen, end) => { const done = {}; return { end, choose: (S, l) => { const w = want ? l.filter(c => c.t && c.t[want]) : []; return w.length && rnd() < keen ? any(w) : any(l); }, plan: (S, l) => { const id = o => S.cycle + o.at, k = o => done[id(o)] || 0, m = l.filter(o => o.main && !k(o)), low = Math.min(...l.map(k)), o = m.length ? m[0] : rnd() < .2 ? any(l) : any(l.filter(x => k(x) === low)); done[id(o)] = k(o) + 1; return o; } }; };
const scout = want => { const w = {}; return { choose: (S, l, id) => { const u = l.filter(c => !(taken[id] || {})[c.label]); if (u.length) return any(u); const t = want ? l.filter(c => c.t && c.t[want]) : []; return t.length && rnd() < .8 ? any(t) : any(l); }, plan: (S, l) => { const s = o => (w[o.at] || 0) * 3 + (shown[o.at + S.cycle] ? 1 : 0) + rnd() * 2, o = l.map(x => [s(x), x]).sort((a, b) => a[0] - b[0])[0][1]; w[o.at] = (w[o.at] || 0) + 1; return o; } }; };

/* ------------------------------------------------------------- the runs */
const t0 = Date.now(), ends = {}, len = [], acts = [], where = {}, stage = {}; for (const want of [null, ...TR]) for (let i = 0; i < RUNS / 4; i++) { const p = person(want, .85, ENDS[i % 3]), r = play(p); if (!r.end || r.end === 'lost') no('a run without an ending, ' + r.S.cycle + ' ' + JSON.stringify(r.S.flags)); ends[r.end] = (ends[r.end] || 0) + 1; len.push(r.seen.size); acts.push(r.did); const k = (want || 'nobody') + ' ' + r.S.flags.arr; where[k] = (where[k] || 0) + 1; }
for (const w of TR) { const n = TR.reduce((a, k) => a + (where[w + ' ' + k] || 0), 0); if ((where[w + ' ' + w] || 0) / n < .85) no(w + ' is not where Dale goes by: ' + JSON.stringify(where)); }
for (const e of ENDS) if (!ends[e]) no('ending ' + e);
/* staying in one room, however long, never ends a part. Nor does every room without Dale's door */
for (const c of [1, 2, 3, 4]) for (const room of ST.ROOMS) for (const flags of [{}, { ear2: 1 }, { ear3: 1 }]) { const S = Object.assign(ST.fresh(), { cycle: c, room, mode: 'explore', flags: Object.assign({ talked: c > 1 ? 1 : 0 }, flags) }); if (room === 'spare' && c !== 3) continue; const r = play({ choose: (S, l) => any(l), plan: (S, l) => { const q = l.filter(o => !o.out); return S.room === 'hallway' ? null : any(q); } }, S, 400); if (r.S.cycle !== c || r.end) no(`part ${c} can be finished from the ${room} alone`); }
for (let i = 0; i < 60; i++) { const r = play({ choose: (S, l) => any(l), plan: (S, l) => any(l.filter(o => o.at !== 'ear spare')) }, null, 500); if (r.S.cycle !== 1 || r.end) no('the afternoon ends without listening at his door'); }
need.forEach((v, i) => { if (i && v < 5) no(`part ${i} can be finished in ${v} places`); });
/* from anywhere: stop in the middle, save, load, and it still gets to an ending */
for (let i = 0; i < 400; i++) { let n = rnd() * 90 | 0, kept = null; const p = person(any([null, ...TR]), .8); p.each = S => { if (n-- === 0 && !S.path) kept = JSON.stringify(S); }; play(p); if (kept && !play(person(null, 0), Object.assign(JSON.parse(kept), { node: null })).end) no('stuck in ' + kept); }
const missing = () => ALL.some(id => !hits[id] || (N[id].choices || []).some(c => !(taken[id] || {})[c.label])); for (let i = 0; i < 4000 && missing(); i++) play(i % 3 === 2 ? { choose: (S, l) => any(l), plan: (S, l) => any(l) } : i & 1 ? scout([null, ...TR][(i >> 1) % 4]) : person([null, ...TR][(i >> 1) % 4], .7));
for (const id of ALL) if (!hits[id]) no('nobody ever sees ' + id); for (const id of ALL) for (const c of N[id].choices || []) if (!(taken[id] || {})[c.label]) no(`nobody ever picks ${c.label} at ${id}`);
/* the house keeps time with the story: clean for the first part, and it never goes back */
if (!cyc[1].has(0) || !cyc[4].has(3) || cyc[4].size > 1) no('the house in each part: ' + JSON.stringify(Object.entries(cyc).map(([k, v]) => [k, ...v])));

/* -------------------------------------------------------------- what is said */
const order = ALL.indexOf('n4'), dinner = ALL.indexOf('n2'), said = id => N[id].text + ' ' + (N[id].choices || []).map(c => c.label).join(' '); ALL.forEach((id, i) => { if (id === 'b4') return; if (/\b(push(ed)? me|shov|hit me|hurt me|did it|attack)/i.test(said(id))) no('it is said outright at ' + id); if (i < dinner && /\b(lying|lied|truth|secret|blame|signature|loan|bank)\b/i.test(said(id)) && !/hallway_phone/.test(id)) no('too much, too early at ' + id); });
let pairs = 0; for (const id of ALL) { const l = N[id].choices || []; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { pairs++; const a = N[l[i].next], b = N[l[j].next]; if (a === b || a.text === b.text) no(`the same answer to "${l[i].label}" and "${l[j].label}"`); } }
const src = ['lines', 'story'].map(f => fs.readFileSync(path.join(__dirname, '../src/' + f + '.js'), 'utf8')).join('\n'), wrote = new Set(), read = new Set(ST.NEED.flat().map(q => q && q[0]).filter(Boolean)); for (const m of src.matchAll(/\bflag\(([^)]*)\)/g)) for (const q of m[1].matchAll(/'(\w+)'/g)) wrote.add(q[1]); for (const m of src.matchAll(/(?:\bflags|\bf)\.([a-z]\w*)\b(?!\()(\s*=(?!=))?/g)) (m[2] ? wrote : read).add(m[1]); for (const m of src.matchAll(/once\(f, '(\w+)'/g)) read.add(m[1]); for (const f of wrote) if (!read.has(f)) no('written and never read: ' + f); for (const f of read) if (!wrote.has(f)) no('read and never written: ' + f);

const mid = l => l.slice().sort((a, b) => a - b)[l.length >> 1]; console.log(`${ALL.length} lines, ${pairs} pairs of choices compared, ${wrote.size} things remembered, ${pics.size} pictures used, ${((Date.now() - t0) / 1000).toFixed(1)} s`); console.log(`  a run: ${mid(len)} lines, ${mid(acts)} things touched. Fewest places seen in each part:`, need.slice(1).join(' '), ' endings', ends); console.log('  where Dale goes', where, ' house', Object.entries(cyc).map(([k, v]) => k + ':' + [...v].sort().join('')).join(' ')); if (process.argv.includes('-v')) console.log(play(person(null, 0)).log.join(' '));
globalThis.PICS = pics; console.log(bad.size ? 'FAIL ' + bad.size : 'sim ok'); for (const b of [...bad].slice(0, 60)) console.log('  ' + b); process.exitCode = bad.size ? 1 : 0;
