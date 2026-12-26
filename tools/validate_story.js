#!/usr/bin/env node
// Checks src/story_original.json + src/story_expansion.js against CONTRACT.md. Exit code 1 on any failure.
// usage: node tools/validate_story.js [--text]   (--text also dumps every new line in file order)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const SRC = path.join(__dirname, '..', 'src');
const ORIGINAL_SHA256 = 'b9d814bad6e6d69aeee54927c68f3af78effc7cd719c7e8697621c554d53fb53';

globalThis.BW = globalThis.BW || {};
const rawOriginal = fs.readFileSync(path.join(SRC, 'story_original.json'));
const original = JSON.parse(rawOriginal);
vm.runInThisContext(fs.readFileSync(path.join(SRC, 'story_expansion.js'), 'utf8'), { filename: 'story_expansion.js' });
const X = globalThis.BW.EXPANSION;

const errors = [];
const fail = (id, msg) => errors.push(`${id}: ${msg}`);

const SPOTS = {
  kitchen: 'stain toaster sink window table fridge drawer',
  hallway: 'calendar coats door mirror phone floor',
  bathroom: 'mirror sink tub bucket tiles towels',
  bedroom: 'lamp window bed radiator chair wall',
  livingroom: 'tv couch shelf plant window ceiling',
  stairwell: 'mailboxes stairs window notice bulb bags'
};
for (const r in SPOTS) SPOTS[r] = SPOTS[r].split(' ');
const EXPR = 'neutral annoyed glare away closed soft'.split(' ');
const PROPS = 'mug stain calendar photo mail machine hairbrush bucket plant saltines notice radiator keys toaster'.split(' ');
const FX = 'none flicker micro_shake fade_out'.split(' ');
const KEYS = 'speaker text decay fx next choices ending room mara prop explore mirror cut limit call warn stare ring rubbed spiral tag self hard'.split(' ');
const VARS = ['denial', 'resentment'];
const ENDINGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
const NEEDS = 'told said mute clue flag unsaid'.split(' ');
const DAY = 1400;                  // ms anybody may be kept waiting for a line, outside the quiet before she snaps
const BANNED = [
  /\b(silen(ce|t)|darkness|void|echo\w*|shatter\w*|whisper\w*|ghost\w*|hollow\w*|abyss|haunt\w*|linger\w*|fragile|ache|aching)\b/i,
  /something (shift|chang|br(o|ea)k)/i,
  /\b(depress\w*|anxi\w+|dementia|cancer|tumou?r|diagnos\w*|disorder|trauma\w*|therap\w*|mental\w*|hospital|doctor|symptom\w*|illness|disease|bipolar|psycho\w*)\b/i,
  /\b(wife|husband|girlfriend|boyfriend|sister|brother|mother|father|mom|dad|daughter|son|aunt|cousin|roommate|partner|lover|spouse|married|friends?)\b/i,
  /\b(suicid\w*|kill (my|your|her)self|overdose|end it all)\b/i,
  /\bI'm (fine|okay|ok)\b/i, /\b(boundaries|closure|toxic|healing|valid|cope|coping|process(ing)?|space to)\b/i,
  /\bnot (just |only )?[^.,]{1,40},? but\b/i, /\bisn't about\b/i
];
const SIMILE = /\blike (a|an|the|some\w*|I'm|I am|it's|she's|he's|behind|pennies|kindergarten)\b|\bas \w+ as\b/gi;

// ---- originals and splices
if (crypto.createHash('sha256').update(rawOriginal).digest('hex') !== ORIGINAL_SHA256)
  fail('story_original.json', 'file differs from the client version');
const scenes = {};
for (const id in original.scenes) scenes[id] = Object.assign({}, original.scenes[id]);
for (const id in X.splices) {
  if (!original.scenes[id]) { fail(id, 'splice on an unknown original'); continue; }
  if (Object.keys(X.splices[id]).join() !== 'next') fail(id, 'splice may only carry next');
  if (!original.scenes[id].next) fail(id, 'splice on a node that has no next (choices/ending)');
  scenes[id].next = X.splices[id].next;
}
for (const id in original.scenes) {
  if (!X.stage[id]) fail(id, 'original has no stage');
  else {
    for (const k in X.stage[id]) if (!['room', 'mara', 'prop'].includes(k)) fail(id, `stage key ${k}`);
    Object.assign(scenes[id], X.stage[id]);
  }
  for (const k of ['speaker', 'text', 'decay', 'fx', 'choices', 'ending'])
    if (JSON.stringify(scenes[id][k]) !== JSON.stringify(original.scenes[id][k])) fail(id, `original ${k} changed`);
}
for (const id in X.stage) if (!original.scenes[id]) fail(id, 'stage for a node that is not an original');
for (const id in X.scenes) {
  if (scenes[id]) fail(id, 'id collides with an original');
  scenes[id] = X.scenes[id];
}
const newIds = Object.keys(X.scenes);
/* worn-down lines for later runs: same limits, nothing but how it is said may change, and nobody mentions a game */
for (const id in X.again) {
  if (!scenes[id]) { fail(id, 'worn line for a missing node'); continue; }
  if (X.again[id].length !== 2) fail(id, 'needs a second and a third winter');
  for (const v of X.again[id]) {
    for (const k in v) if (!['text', 'mara', 'hold', 'fx', 'speaker'].includes(k)) fail(id, `worn line changes ${k}`);
    if (!v.text || v.text.length > 170 || /[^\x20-\x7e]/.test(v.text)) fail(id, 'bad worn text');
    if (/\b(play|player|game|loop|replay|restart|ending|welcome)\b/i.test(v.text)) fail(id, `worn line gives it away: ${v.text}`);
    if (v.hold && v.hold + 520 > DAY) fail(id, 'holds too long');
  }
}

// ---- per node
const branches = (s) => Array.isArray(s.next) ? s.next : s.next ? [{ next: s.next }] : [];
const targets = (s) => branches(s).concat(s.choices || []).map((b) => b.next).concat(s.call || [], s.stare || []);
const cond = (b) => b.flag || b.run || b.clue;
const ascii = (id, t) => { if (/[^\x20-\x7e]/.test(t)) fail(id, 'non-ASCII character'); };
const seenText = {};
for (const id in scenes) {
  const s = scenes[id], isNew = !!X.scenes[id];
  for (const t of targets(s)) if (!scenes[t]) fail(id, `points at missing node ${t}`);
  if ([s.next, s.choices, s.ending].filter(Boolean).length !== 1) fail(id, 'needs exactly one of next / choices / ending');
  if (!['NARRATOR', 'MARA'].includes(s.speaker)) fail(id, `speaker ${s.speaker}`);
  if (!SPOTS[s.room]) fail(id, `room ${s.room}`);
  if (s.mara !== null && !EXPR.includes(s.mara)) fail(id, `mara ${s.mara}`);
  if (s.prop !== undefined && !PROPS.includes(s.prop)) fail(id, `prop ${s.prop}`);
  if (!FX.includes(s.fx)) fail(id, `fx ${s.fx}`);
  if (![0, 1, 2, 3].includes(s.decay)) fail(id, `decay ${s.decay}`);
  if (!!s.ending !== (s.fx === 'fade_out' || !!s.hard)) fail(id, 'an ending fades out or is cut, and nothing else does');
  if (s.spiral && (s.room !== 'kitchen' || s.decay !== 3 || !(s.spiral > 1 && s.spiral <= 3) || (s.spiral >= 2 && (s.mara !== 'neutral' || s.prop)))) fail(id, 'spiral is the kitchen, at the end, with her in it');
  if ((s.tag || s.self || s.hard) && !s.spiral) fail(id, 'tag / self / hard belong to the spiral');
  if (s.tag && (!['both', 'none'].includes(s.tag) || s.text.length > 24)) fail(id, 'fragments are short, and nobody owns them');
  for (const t of targets(s)) if (s.spiral && scenes[t] && scenes[t].spiral < s.spiral) fail(id, 'the spiral only goes one way');
  if (s.ending && !/^ENDING [A-G]: [A-Z ]+$/.test(s.ending)) fail(id, `ending title ${s.ending}`);
  if (!s.text || s.text.length > 170) fail(id, `text is ${(s.text || '').length} chars`);
  ascii(id, s.tag ? s.text.replace('\u2014', '') : s.text);
  const bs = branches(s);
  bs.forEach((b, i) => {
    if (b.if) fail(id, 'a branch on a total. Use something the player did');
    if (i < bs.length - 1 && !cond(b)) fail(id, 'unconditional branch before the last one');
    if (i === bs.length - 1 && cond(b)) fail(id, 'last branch must be unconditional');
  });
  for (const t of targets(s)) if (scenes[t] && scenes[t].decay < s.decay) fail(id, `decay drops going to ${t}`);
  const ch = s.choices || [];
  if (ch.length && !ch.some((c) => !c.run && !c.clue && !c.have && !((X.gates[id] || {})[c.next] || {}).why)) fail(id, 'no unconditional choice');
  for (const c of ch) {
    if (c.if) fail(id, 'a choice on a total');
    if (c.have && c.clue) fail(id, 'have is for choices nobody says a clue in');
    if (c.scrub && (s.explore || !s.prop)) fail(id, 'nothing to scrub');
    ascii(id, c.label);
    if (c.label.length > (c.spot ? 26 : 58)) fail(id, `label too long: ${c.label}`);
    if (c.spot && !s.explore) fail(id, 'spot on a node that is not explore');
    if (c.spot && !(SPOTS[s.room] || []).includes(c.spot)) fail(id, `spot ${c.spot} is not in ${s.room}`);
    for (const k in c.effects || {})
      if (!VARS.includes(k) || ![0, 1, 2].includes(c.effects[k])) fail(id, `effect ${k}=${c.effects[k]}`);
  }
  if (ch.filter((c) => c.clue).length > 5) fail(id, 'more than 5 things to bring up will not fit a phone');
  if (s.stare && (s.speaker !== 'MARA' || !s.mara || !ch.length || scenes[s.stare].speaker !== 'MARA')) fail(id, 'looking away needs her face to look away from');
  if (s.ring && (!ch.some((c) => c.next === s.ring.to) || !(s.ring.ms >= 8000))) fail(id, 'the ring has to stop by itself, and not too soon');
  if (s.explore) {
    // everything you can look at must leave something behind: a note, or a decision that counts
    for (const c of ch.filter((c) => c.spot)) if (!c.note && !(scenes[c.next].choices || []).some((q) => q.flag || Object.keys(q.effects || {}).length)) fail(id, `${c.spot} does nothing`);
    if (ch.filter((c) => !c.spot).length !== 1) fail(id, 'explore needs exactly one spotless choice');
    const sp = ch.filter((c) => c.spot).map((c) => c.spot);
    if (new Set(sp).size !== sp.length) fail(id, 'same spot twice');
    if (sp.length < 5) fail(id, 'explore with fewer than 5 spots');
    if (!(s.limit >= 3 && s.limit <= 4 && s.limit < sp.length) || !s.warn || !s.call || scenes[s.call].explore) fail(id, 'every room is cut short after 3 or 4 things');
    if (s.mara !== null) fail(id, 'explore with Mara standing in front of the spots');
    // every path out of a spot must come back here
    for (const c of ch.filter((c) => c.spot)) {
      const walk = (n, trail) => {
        if (n === id) return;
        if (!scenes[n] || scenes[n].ending || scenes[n].explore || trail.includes(n)) return fail(id, `spot ${c.spot} does not return`);
        targets(scenes[n]).forEach((t) => walk(t, trail.concat(n)));
      };
      walk(c.next, []);
    }
  }
  if (isNew) {
    for (const k in s) if (!KEYS.includes(k)) fail(id, `unknown key ${k}`);
    if (s.prop && s.mara !== null) fail(id, 'prop inset over Mara');
    if (seenText[s.text]) { fail(id, `same text as ${seenText[s.text]}`); }
    seenText[s.text] = id;
    for (const t of [s.text].concat(ch.map((c) => c.label)))
      for (const re of BANNED) if (re.test(t)) fail(id, `banned: "${t.match(re)[0]}"`);
  }
}
const all = Object.values(scenes), choicesOf = (f) => all.flatMap((s) => (s.choices || []).filter(f));
const NOTES = [...new Set(choicesOf((c) => c.note).map((c) => c.note))];
const USED = new Set(choicesOf((c) => c.clue).map((c) => c.clue).concat(choicesOf((c) => c.have).map((c) => c.have), all.flatMap((s) => Array.isArray(s.next) ? s.next.map((b) => b.clue) : [])));
const SAYABLE = new Set(choicesOf((c) => c.clue).map((c) => c.clue));
for (const id in X.gates) for (const nx in X.gates[id]) {
  const g = X.gates[id][nx];
  if (!(scenes[id].choices || []).some((c) => c.next === nx)) fail(id, `gate on a missing choice ${nx}`);
  if (!g.why === !g.to || !Object.keys(g.need).every((k) => NEEDS.includes(k))) fail(id, `gate ${nx} has to say why, or lead somewhere`);
  USED.add(g.need.clue);
}
for (const n of X.late) if (!NOTES.includes(n)) fail(n, 'late clue nobody can find');
for (const n of NOTES) if (!USED.has(n)) fail(n, 'can be found but never matters');
for (const n of USED) if (n && !NOTES.includes(n)) fail(n, 'can be brought up but never found');
for (const e of ENDINGS) if (!X.hints[e] || X.hints[e].length > 66) fail(`ENDING ${e}`, 'no line saying how to reach it');
for (const [m] of X.marks) if (!scenes[m]) fail(m, 'jump mark on a missing node');
if (errors.length) report();

// ---- playing it. k = { run, notes, said, flags, denial, resentment }: everything the engine knows
const fresh = (run) => ({ run, notes: new Set(), said: new Set(), flags: new Set(), denial: 0, resentment: 0 });
const passes = (need, k) => Object.entries(need).every(([t, v]) => t === 'told' ? k.said.has(v) : t === 'said' ? k.said.size >= v : t === 'mute' ? !k.said.size : t === 'clue' ? k.notes.has(v) : t === 'flag' ? k.flags.has(v) : !k.said.has(v));
const bits = (m) => m.toString(2).replace(/0/g, '').length;
/* what can be done at a node. k null: anything might be true, so every door counts as both open and shut */
function moves(id, mask, k, run) {
  const s = scenes[id], out = [];
  if (s.explore && bits(mask) >= s.limit) return [{ kind: 'l', i: 0, id: s.call, mask: 0 }];
  if (s.stare) out.push({ kind: 's', i: 0, id: s.stare, mask: 0, stare: true });
  if (s.choices) s.choices.forEach((c, i) => {
    if ((c.spot && mask & (1 << i)) || (c.run || 0) > run) return;
    if (k && c.have && !k.notes.has(c.have)) return;
    if (k && c.clue && !(k.notes.has(c.clue) && (c.again || !k.said.has(c.clue)))) return;
    const g = (X.gates[id] || {})[c.next], open = !g || !k || passes(g.need, k), ids = [];
    if (g && g.to) { if (!k || open) ids.push(g.to); if (!k || !open) ids.push(c.next); } else if (open) ids.push(c.next);
    for (const to of ids) out.push({ kind: 'c', i, c, id: to, mask: s.explore ? (c.spot ? mask | (1 << i) : 0) : mask });
  });
  else for (let i = 0, bs = branches(s); i < bs.length; i++) {
    const b = bs[i]; if ((b.run || 0) > run || (k && ((b.flag && !k.flags.has(b.flag)) || (b.clue && !k.notes.has(b.clue))))) continue;
    out.push({ kind: 'n', i, id: b.next, mask }); if (k || !b.flag && !b.clue) break;
  }
  return out;
}
/* every state there is, first winter and later ones */
const used = new Set(), reached = new Set(), endingStates = {}, prev = new Map(); let count = 0;
for (const run of [0, 1]) {
  const start = `s1_start|0|${run}`, queue = [start], seen = new Set(queue); prev.set(start, []);
  while (queue.length) {
    const key = queue.pop(), [id, mask] = key.split('|'), s = scenes[id]; reached.add(id); count++;
    if (run === 0 && (X.late.some((n) => s.choices && s.choices.some((c) => c.note === n)))) { if (!s.explore) fail(id, 'should not be here the first winter'); }
    if (s.ending) { (endingStates[s.ending[7]] = endingStates[s.ending[7]] || []).push(key); continue; }
    const ms = moves(id, +mask, null, run); if (!ms.length) fail(id, 'stuck');
    for (const m of ms) { used.add(`${id}|${m.kind}|${m.i}`); const nk = `${m.id}|${m.mask}|${run}`; if (!seen.has(nk)) { seen.add(nk); queue.push(nk); prev.set(nk, []); } prev.get(nk).push(key); }
  }
}
for (const id in scenes) {
  if (!reached.has(id)) fail(id, 'never reached in play');
  branches(scenes[id]).forEach((b, i) => { if (!used.has(`${id}|n|${i}`)) fail(id, `dead branch -> ${b.next}`); });
  (scenes[id].choices || []).forEach((c, i) => { if (!used.has(`${id}|c|${i}`)) fail(id, `dead choice "${c.label}"`); });
}
const canEnd = new Set(Object.values(endingStates).flat()), back = [...canEnd];
while (back.length) for (const p of prev.get(back.pop())) if (!canEnd.has(p)) { canEnd.add(p); back.push(p); }
for (const k of prev.keys()) if (!canEnd.has(k)) fail(k, 'no ending from here');
for (const e of ENDINGS) if (!endingStates[e]) fail(`ENDING ${e}`, 'unreachable');

// ---- players. pick(ms, s, id, k) returns one of ms, or nothing for a coin toss
let seed = 20;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function play(run, pick, from) {
  let id = from ? from.id : 's1_start', mask = 0, len = 0, chars = 0; const k = from ? from.k : fresh(run), rooms = new Set(), at = {};
  for (;;) {
    const s = scenes[id];
    if (++len > 500) { fail(id, 'a run that never ends'); return { k, len, chars, rooms, at }; }
    if (X.marks.some(([m]) => m === id) && !mask) at[id] = { id, k: { run, denial: k.denial, resentment: k.resentment, notes: new Set(k.notes), said: new Set(k.said), flags: new Set(k.flags) } };
    chars += s.text.length; rooms.add(s.room);
    if (s.ending) return { end: s.ending[7], k, len, chars, rooms, at };
    const ms = moves(id, mask, k, run); if (!ms.length) { fail(id, 'stuck in play'); return { k, len, chars, rooms, at }; }
    if (ms[0].kind === 'l') { len--; chars -= s.text.length; }
    const m = ms.length > 1 && pick(ms, s, id, k) || ms[rnd() * ms.length | 0], c = m.c;
    if (c) { for (const v of VARS) k[v] += (c.effects || {})[v] || 0; if (c.note) k.notes.add(c.note); if (c.clue) k.said.add(c.clue); if (c.flag) k.flags.add(c.flag); if (s.explore && !c.spot && bits(mask) < 2) k.denial++; }
    if (m.stare) k.resentment++;
    id = m.id; mask = m.mask;
  }
}
/* THE HINTS, FOLLOWED TO THE LETTER. Each does what the card says and tosses a coin for everything else, and must never miss. */
const by = (ms, f) => ms.find((m) => m.c && f(m.c)), noStare = (ms) => ms.filter((m) => !m.stare), quiet = (ms) => { const l = ms.filter((m) => !m.stare && !(m.c && m.c.clue)); return l[rnd() * l.length | 0]; };
const useful = (ms) => by(ms, (c) => c.spot && c.note && SAYABLE.has(c.note)) || by(ms, (c) => c.spot);
const last = (ms, nx) => by(ms, (c) => c.next === nx);
const goIn = (ms, id) => id === 'x4_call' && last(ms, 'x4_in');
const HINTED = {
  A: (ms, s, id) => last(ms, 'end_denial') || goIn(ms, id) || last(ms, 'x3_st') || by(ms, (c) => c.clue) || (s.explore && useful(ms)) || noStare(ms)[rnd() * noStare(ms).length | 0],
  B: (ms, s, id, k) => last(ms, 'end_tired') || goIn(ms, id) || by(ms, (c) => c.clue === 'PILLS') || by(ms, (c) => c.note === 'PILLS') || (id === 'x2_talk_1' || id === 'x2_n_4' ? quiet(ms) : null),
  C: (ms, s, id) => last(ms, 'end_quiet') || goIn(ms, id) || by(ms, (c) => c.next === 'x4_hall' && c.label === 'Straighten it.') || (s.explore ? by(ms, (c) => !c.spot) : quiet(ms)),
  D: (ms, s, id) => last(ms, 'end_quiet') || goIn(ms, id) || by(ms, (c) => c.flag === 'TOWEL') || (id === 'x4_hall' && by(ms, (c) => c.spot === 'mirror')) || (id === 'x4_talk_1' ? quiet(ms) : null),
  E: (ms, s, id) => last(ms, 'x4_f_1') || last(ms, 'x4_g_1') || last(ms, 'x4_h_1') || (id === 'x4_hall' && by(ms, (c) => c.spot === 'calendar')) || null,
  G: (ms, s, id) => last(ms, 'x4_d_1') || last(ms, 'x4_d_3') || (id === 'x4_hall' && by(ms, (c) => c.spot === 'door')) || null,
  F: (ms, s, id) => last(ms, 'x4_e_1') || last(ms, 'x4_e_3') || quiet(ms),
};
const PROOF = {}, SHORT = {};
for (const e of ENDINGS) for (const run of [0, 1]) {
  let hit = 0; const N = 1500; for (let i = 0; i < N; i++) if (play(run, HINTED[e]).end === e) hit++;
  PROOF[e] = Math.min(PROOF[e] === undefined ? 1 : PROOF[e], hit / N);
  if (hit < N) fail(`ENDING ${e}`, `the hint, followed exactly, works ${hit} times in ${N} (run ${run})`);
}
/* the latest act you can jump back to and still get there, whatever you did before it */
for (const e of ENDINGS) for (const [m] of X.marks) {
  let ok = true; for (let i = 0; i < 300 && ok; i++) { const r = play(1, () => null); if (r.at[m] && play(1, HINTED[e], r.at[m]).end !== e) ok = false; }
  if (ok) SHORT[e] = m;
}
/* and four people who haven't read them */
const RUNS = 8000, lens = [], chars = [], rooms = new Set(), found = [], styles = {};
const weigh = (f) => (ms, s, id, k) => { const w = ms.map((m) => f(m, m.c || {}, s, id)); let q = rnd() * w.reduce((a, b) => a + b, 0), i = 0; while (i < ms.length - 1 && (q -= w[i]) > 0) i++; return ms[i]; };
const E1 = (c, v) => (c.effects || {})[v] || 0;
const STYLE = {
  any: weigh((m, c, s) => m.stare ? .15 : s.explore && !c.spot ? .5 : 1), soft: weigh((m, c, s) => m.stare ? .05 : s.explore ? (c.spot ? .2 : 3) : c.clue ? .02 : E1(c, 'denial') ? 9 : 1),
  blunt: weigh((m, c, s) => m.stare ? .05 : s.explore ? (c.spot ? 1 : .01) : c.clue ? 40 : E1(c, 'resentment') ? 6 : .5), quiet: weigh((m, c, s) => m.stare ? .05 : s.explore ? (c.spot ? 1 : .01) : c.clue ? .02 : 1)
};
for (const st in STYLE) { const t = styles[st] = {}; for (let i = 0; i < RUNS; i++) { const r = play(i & 1, STYLE[st]); t[r.end] = (t[r.end] || 0) + 1; r.rooms.forEach((x) => rooms.add(x)); if (st === 'any') { lens.push(r.len); chars.push(r.chars); } if (st === 'blunt') found.push(r.k.notes.size); } }
for (const e of ENDINGS) if (Math.max(...Object.values(styles).map((t) => t[e] || 0)) / RUNS < .1) fail(`ENDING ${e}`, 'no kind of player would end up there');

// ---- similes and shape
const similes = newIds.filter((id) => (X.scenes[id].text.match(SIMILE) || []).length);
if (similes.length > newIds.length / 6) fail('style', `${similes.length} similes in ${newIds.length} new nodes`);
if (rooms.size !== 6) fail('rooms', `only ${rooms.size} rooms used`);
const hubs = newIds.filter((id) => X.scenes[id].explore);
if (hubs.length !== 5) fail('hubs', `only ${hubs.length}`);
report();

function report() {
  if (process.argv.includes('--text')) for (const id of newIds) {
    const s = X.scenes[id];
    console.log(`${id} [${s.room} ${s.mara || '-'}${s.prop ? ' ' + s.prop : ''}] ${s.speaker[0]}: ${s.text}`);
    for (const c of s.choices || []) console.log(`      > ${c.label}`);
  }
  if (states_ready()) {
    const words = (ids, src) => ids.reduce((n, id) => n + [src[id].text].concat((src[id].choices || []).map((c) => c.label)).join(' ').split(/\s+/).length, 0);
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    const sorted = lens.slice().sort((a, b) => a - b), pct = (p) => sorted[Math.floor(p * (RUNS - 1))];
    const perAct = [0, 1, 2, 3].map((d) => newIds.filter((id) => X.scenes[id].decay === d).length);
    const share = (n) => ((n || 0) / RUNS * 100).toFixed(1) + '%';
    // quick reader: 38 chars/s + 1.5 s a line. slow reader who pokes around: 30 chars/s + 5 s a line
    const mins = (cps, wait) => ((avg(chars) / cps + avg(lens) * wait) / 60).toFixed(0);
    console.log(`nodes      ${Object.keys(scenes).length} total, ${newIds.length} new (acts ${perAct.join(' / ')}), ${hubs.length} explore hubs`);
    console.log(`words      ${words(newIds, X.scenes)} new, ${words(Object.keys(original.scenes), original.scenes)} original`);
    console.log(`choices    ${newIds.filter((id) => X.scenes[id].choices && !X.scenes[id].explore).length} new choice nodes, ${newIds.filter((id) => Array.isArray(X.scenes[id].next)).length} conditional branches`);
    console.log(`playthrough ${avg(lens).toFixed(0)} nodes on average (${pct(0.05)} to ${pct(0.95)}, hubs count each return), about ${mins(38, 1.5)} min quick, ${mins(30, 5)} min slow`);
    console.log(`states     ${count} walked`);
    for (const st in styles) console.log(`${(st + ' player').padEnd(13)} ${ENDINGS.map((e) => `${e} ${share(styles[st][e])}`).join('  ')}`);
    console.log(`clues      ${NOTES.length} to find (${X.late.length} only on later runs), one run finds up to ${Math.max(...found)}`);
    for (const e of ENDINGS) console.log(`ENDING ${e}   hint works ${(PROOF[e] * 100).toFixed(0)}%, latest jump that always gets there: ${SHORT[e] || 'none'}   "${X.hints[e]}"`);
    console.log(`similes    ${similes.length} (${similes.join(', ')})`);
  }
  if (errors.length) { console.log(`\nFAIL, ${errors.length} problem(s)`); errors.forEach((e) => console.log('  ' + e)); process.exit(1); }
  console.log('PASS');
  process.exit(0);
}
function states_ready() { try { return lens.length === RUNS; } catch (e) { return false; } }
