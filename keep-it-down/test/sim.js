/* node test/sim.js [runs] [-v] : plays the story without a screen, by the same rules as engine.js, thousands of times.
   Every line must be reachable, every run must get to dinner and to an ending, each way of behaving must lead to its own second half,
   everything that is written down must be read somewhere, and no two choices may come to the same thing. */
const fs = require('fs'), path = require('path'); for (const f of ['gfx', 'font', 'director', 'lines', 'story']) require('../src/' + f + '.js');
const ST = globalThis.KD.story, N = ST.N, RUNS = +process.argv[2] || 6000, bad = new Set(), no = m => bad.add(m), ENDS = Object.keys(ST.PATHS), ALL = Object.keys(N), TR = ['friction', 'complicity', 'avoidance'], DOORS = ['front', 'kitchen', 'bathroom', 'theirs', 'mine', 'spare', 'livingroom'];
let seed = 7; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, any = l => l[rnd() * l.length | 0];
const hits = {}, taken = {}, pics = new Set(), heard = {}, shown = {}, everIn = { 1: new Set(), 2: new Set(), d: new Set() }, arr = S => S.cycle === 'dinner' ? 'd' : S.beat > 1 ? S.flags.arr : '1';

/* one player, one evening. who.choose(S, choices, id) answers, who.plan(S, things) picks what to touch next */
function play(who, S = null) {
  const seen = new Set(), parts = { 1: new Set(), 2: new Set(), d: new Set() }, log = [], fresh = !S; let steps = 0, end = null, last = null, out = null; S = S || Object.assign(ST.fresh(), { mode: 'talk' });
  const effect = o => { if (o.t) for (const k in o.t) { if (!TR.includes(k)) no('tracker ' + k); S.t[k] += o.t[k]; } if (o.spend) S.spent += o.spend; if (o.set) o.set(S); ST.settle(S); };
  const look = () => { if (S.room !== 'hallway' || S.view) pics.add(ST.frame(S) + (ST.breathing(S) ? '*' : '')); };
  const idle = () => { if (end) return; const id = ST.tick(S); if (id && id !== last) { last = id; return speak(id); } if (id) no('tick repeats ' + id); last = null; };
  const arrive = room => { S.room = room; S.node = null; S.view = null; ST.settle(S); look(); const id = ST.enter(S); return id ? speak(id) : idle(); };
  function speak(id) {
    while (id) {
      if (++steps > 3000) { no('never ends, at ' + id); end = 'lost'; return; } const q = N[id]; if (!q) { no('no line ' + id); return; } S.node = id; S.view = q.view || null; effect(q); seen.add(id); const part = S.cycle === 'dinner' ? 'd' : S.beat; parts[part].add(id); everIn[part].add(id); hits[id] = (hits[id] || 0) + 1; log.push(id); look();
      if (q.do && q.next) no('next and do: ' + id);
      if (q.choices) { const l = ST.picks(S, id); if (l.length < 2 || l.length > 4) no(l.length + ' choices at ' + id); const c = who.choose(S, l, id); (taken[id] = taken[id] || {})[c.label] = 1; effect(c); id = c.next; continue; }
      const next = typeof q.next === 'function' ? q.next(S) : q.next; if (next) { id = next; continue; }
      if (q.do === 'leave') return arrive('hallway'); if (q.do === 'go') return arrive(q.go); if (q.do === 'squeeze') return arrive('kitchen'); if (q.do === 'card') { end = S.path; return; }
      if (q.do === 'final') { S.path = who.end || any(ENDS); id = ST.PATHS[S.path].start; continue; } id = null;
    }
    S.node = null; S.view = null; idle();
  }
  if (fresh) speak(ST.START); else idle();
  while (!end) {
    if (++steps > 3000) { no('never ends: ' + log.slice(-6)); break; } const list = [], D = ST.doors(S), folk = ST.people(S).filter(p => p.act);
    if (S.room === 'hallway') {
      for (const id of DOORS) {
        if (!D[id] || !(D[id].open >= 0 && D[id].open <= 1) || (D[id].feet && !D[id].light)) no('door ' + id); const o = ST.door(S, id), c = ST.crack(S, id); if (!o.act || (!o.listen && D[id].open < 1 && !folk.length)) no('nothing at ' + id); if (c) pics.add(c.frame);
        list.push({ at: 'door ' + id, run: o.act.run }); if (o.listen) list.push({ at: 'ear ' + id, run: o.listen.run });
      }
      for (const h of ST.hall(S)) list.push({ at: 'thing ' + h.id, run: h.run }); for (const h of folk) list.push({ at: 'person ' + h.who, run: h.act.run });
    } else for (const h of ST.HOT[S.room](S)) list.push({ at: S.room + ' ' + h.id, run: h.run, out: h.door });
    const pick = who.plan(S, list), key = arr(S), was = S.spent, k0 = log.length, r = pick.run(S); ST.settle(S); last = null; if (pick.at.startsWith('ear')) (heard[pick.at] = heard[pick.at] || {})[key + r] = [key, r];
    if (typeof r === 'string') { shown[pick.at + key] = 1; speak(r); if (S.cycle === 'afternoon' && S.spent <= was) no('no time passes at ' + pick.at + ': ' + log.slice(k0)); }
    else if (r && r.go) { if (S.room !== 'hallway') { const id = ST.leave(S); if (id && id !== out) { out = id; speak(id); continue; } } out = null; arrive(r.go); }
    else no('nothing happens at ' + pick.at);
    if (who.each) who.each(S);
  }
  return { S, seen, parts, log, end };
}
/* somebody who leans one way: says what suits them, looks at new things first, goes back to a room when somebody has moved, and only now and then goes back to one */
const person = (want, keen, end) => { const done = {}; return { end, choose: (S, l) => { const w = want ? l.filter(c => c.t && c.t[want]) : []; return w.length && rnd() < keen ? any(w) : any(l); }, plan: (S, l) => { const id = o => S.beat + S.cycle + o.at + (o.at.startsWith('door') ? Object.keys(S.where).filter(w => S.where[w] === o.at.slice(5)) : ''), k = o => done[id(o)] || 0, low = Math.min(...l.map(k)), o = rnd() < .2 ? any(l) : any(l.filter(x => k(x) === low)); done[id(o)] = k(o) + 1; return o; } }; };
/* somebody who only wants what nobody has seen yet, for the far corners */
const scout = want => { const w = {}; return { choose: (S, l, id) => { const u = l.filter(c => !(taken[id] || {})[c.label]); if (u.length) return any(u); const t = want ? l.filter(c => c.t && c.t[want]) : []; return t.length && rnd() < .7 ? any(t) : any(l); }, plan: (S, l) => { const s = o => (w[o.at] || 0) * 3 + (shown[o.at + arr(S)] ? 1 : 0) + rnd() * 2, o = l.map(x => [s(x), x]).sort((a, b) => a[0] - b[0])[0][1]; w[o.at] = (w[o.at] || 0) + 1; return o; } }; };

/* ------------------------------------------------------------- the runs */
let played = 0; const t0 = Date.now(), pct = (a, b) => Math.round(100 * a / b) + '%', table = {}, ends = {}, len = [], before = [], share = {}, mine = [], stages = {}, halves = {};
for (const want of [null, ...TR]) {
  const o = table[want || 'nobody'] = { f: 0, c: 0, a: 0 }; for (let i = 0; i < RUNS / 5; i++) {
    let dinner = ''; const p = person(want, .8, ENDS[i % 3]); p.each = S => { if (S.cycle === 'dinner' && !dinner) dinner = Object.values(S.stages).join(''); }; const r = play(p), w = want || 'nobody'; o[r.S.flags.arr]++; for (const k of '12d') ((halves[w] = halves[w] || {})[k] = halves[w][k] || []).push(r.parts[k].size); played++; ends[r.end] = (ends[r.end] || 0) + 1; stages[dinner] = (stages[dinner] || 0) + 1;
    len.push(r.seen.size); before.push(r.log.indexOf('a1')); if (mine.length < 400) mine.push(r.seen); for (const id of r.seen) share[id] = (share[id] || 0) + 1; if (r.S.cycle !== 'dinner') no('a run without dinner'); }
}
for (let i = 0; i < RUNS / 5; i++) if (play(scout([null, ...TR][i % 4])).S.cycle !== 'dinner') no('a scout without dinner');
for (const [w, k] of [['friction', 'f'], ['complicity', 'c'], ['avoidance', 'a']]) { const o = table[w], n = o.f + o.c + o.a; if (o[k] / n < .8) no(`${w} leads to ${k} only ${pct(o[k], n)}`); }
for (const k of 'fca') { const o = table.nobody, n = o.f + o.c + o.a; if (o[k] / n < .12) no(`no lean leads to ${k} only ${pct(o[k], n)}`); } for (const e of ENDS) if (!ends[e]) no('ending ' + e);
/* from anywhere: stop in the middle, save, load, then do the laziest things there are. It still gets to an ending */
const lazy = { choose: (S, l) => l[l.length - 1], plan: (S, l) => S.cycle === 'dinner' ? S.room === 'hallway' ? l.find(x => x.at === 'door kitchen') : l.find(x => x.out) : rnd() < .2 && l.find(x => x.out) || any(l) };
for (let i = 0; i < 600; i++) { let n = rnd() * 40 | 0, kept = null; const p = person(any([null, ...TR]), .8); p.each = S => { if (n-- === 0 && !S.path) kept = JSON.stringify(S); }; play(p); if (kept && !play(lazy, Object.assign(JSON.parse(kept), { node: null })).end) no('stuck in ' + kept); }
/* and one stubborn player for each thing in the house, who does only that whenever it is there */
for (const only of new Set(Object.keys(shown).map(k => k.slice(0, -1)).filter(k => !/^door (?!front|spare)/.test(k)))) for (const w of [0, 1, 2, 3]) play({ choose: (S, l) => l[Math.min(w, l.length - 1)], plan: (S, l) => (S.cycle === 'dinner' && (l.find(o => o.at === 'door kitchen') || l.find(o => o.out))) || l.find(o => o.at === only) || (rnd() < .7 && (l.find(o => o.out) || l.find(o => o.at === 'door ' + only.split(' ')[0]))) || any(l) });
/* the far corners: keep sending scouts while there is a line nobody has read or an answer nobody has given */
const missing = () => ALL.some(id => !hits[id] || (N[id].choices || []).some(c => !(taken[id] || {})[c.label])); for (let i = 0; i < 9000 && missing(); i++) play(i & 1 ? scout([null, ...TR][(i >> 1) % 4]) : person([null, ...TR][(i >> 1) % 4], .6));
for (const id of ALL) if (!hits[id]) no('nobody ever sees ' + id); for (const id of ALL) for (const c of N[id].choices || []) if (!(taken[id] || {})[c.label]) no(`nobody ever picks ${c.label} at ${id}`);
/* an ear to the wood hears something else in every half and every arrangement */
for (const id in heard) { const by = {}; for (const [k, v] of Object.values(heard[id])) (by[v] = by[v] || new Set()).add(k); for (const v in by) if (by[v].size > 1 && v !== 'e_spare_x') no('the same thing heard twice: ' + id + ' ' + v + ' ' + [...by[v]]); }

/* ------------------------------------------------------ choices and flags */
let pairs = 0; for (const id of ALL) { const l = N[id].choices || []; for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { pairs++; const a = N[l[i].next], b = N[l[j].next]; if (a === b || a.text === b.text) no(`the same answer to "${l[i].label}" and "${l[j].label}"`); } }
const src = ['lines', 'story'].map(f => fs.readFileSync(path.join(__dirname, '../src/' + f + '.js'), 'utf8')).join('\n'), wrote = new Set(), read = new Set(), words = (re, inner) => { for (const m of src.matchAll(re)) for (const q of m[1].matchAll(inner)) wrote.add(q[1]); };
words(/\bflag\(([^)]*)\)/g, /'(\w+)'/g); words(/\bput\(\{([^}]*)\}/g, /(\w+):/g); words(/\bmore\(([^)]*)\)/g, /'(\w+)'/g); for (const m of src.matchAll(/(?:\bflags|\bf|\bm)\.([a-z]\w*)\b(?!\()(\s*=(?!=))?/g)) (m[2] ? wrote : read).add(m[1]); for (const f of wrote) if (!read.has(f)) no('written and never read: ' + f); for (const f of read) if (!wrote.has(f)) no('read and never written: ' + f);
for (const k of ['drop', 'k']) wrote.delete(k);

/* ------------------------------------------------------------- the report */
const mid = l => l.slice().sort((a, b) => a - b)[l.length >> 1], dinner = ALL.indexOf('dc1'), first = ALL.slice(0, dinner), total = 4 * Math.ceil(RUNS / 5); let same = 0, n = 0; for (let i = 0; i + 1 < mine.length; i += 2) { const a = first.filter(k => mine[i].has(k)), b = a.filter(k => mine[i + 1].has(k)); same += b.length / a.length; n++; }
console.log(`${ALL.length} lines, ${dinner} of them in the afternoon, ${pairs} pairs of choices compared, ${wrote.size} things remembered, ${pics.size} pictures used, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
for (const k in table) { const o = table[k], q = o.f + o.c + o.a; console.log(`  ${k === 'nobody' ? 'no lean' : k}`.padEnd(14), 'f', pct(o.f, q), ' c', pct(o.c, q), ' a', pct(o.a, q), '  sees', ['1', '2', 'd'].map(p => `${mid(halves[k][p])} of ${everIn[p].size} (${pct(mid(halves[k][p]), everIn[p].size)})`).join(', '), 'lines of the first half, second half, dinner'); }
console.log(`  ${played} evenings. A run sees ${mid(len)} lines, ${mid(before)} before dinner. Two runs share ${pct(same, n)} of an afternoon. Endings`, ends); console.log('  faces at the start of dinner (diane greg dale me)', stages);
if (process.argv.includes('-v')) { console.log('  a run:', play(person(null, 0)).log.join(' ')); console.log('  most and least seen:', Object.entries(share).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + pct(v, total)).join(', ')); console.log('  pictures', [...pics].sort().join(' ')); }
console.log(bad.size ? 'FAIL ' + bad.size : 'sim ok'); for (const b of [...bad].slice(0, 80)) console.log('  ' + b); process.exitCode = bad.size ? 1 : 0;
