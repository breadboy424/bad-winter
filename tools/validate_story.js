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
  kitchen: 'stain toaster sink window table fridge',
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
const KEYS = 'speaker text decay fx next choices ending room mara prop explore'.split(' ');
const VARS = ['denial', 'resentment'];
const ENDINGS = ['A', 'B', 'C', 'D', 'E'];
const HARD = ['D', 'E'];           // must be rare under random play
const HARD_MAX = 0.05;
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

// ---- per node
const branches = (s) => Array.isArray(s.next) ? s.next : s.next ? [{ next: s.next }] : [];
const targets = (s) => branches(s).concat(s.choices || []).map((b) => b.next);
const checkIf = (id, cond) => {
  for (const k in cond) if (!VARS.includes(k) || !Number.isInteger(cond[k]) || cond[k] < 1) fail(id, `bad if ${k}`);
};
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
  if (!!s.ending !== (s.fx === 'fade_out')) fail(id, 'fade_out goes with endings, only');
  if (s.ending && !/^ENDING [A-E]: [A-Z ]+$/.test(s.ending)) fail(id, `ending title ${s.ending}`);
  if (!s.text || s.text.length > 170) fail(id, `text is ${(s.text || '').length} chars`);
  ascii(id, s.text);
  const bs = branches(s);
  bs.forEach((b, i) => {
    checkIf(id, b.if);
    if (i < bs.length - 1 && !b.if) fail(id, 'unconditional branch before the last one');
    if (i === bs.length - 1 && b.if) fail(id, 'last branch must be unconditional');
  });
  for (const t of targets(s)) if (scenes[t] && scenes[t].decay < s.decay) fail(id, `decay drops going to ${t}`);
  const ch = s.choices || [];
  if (ch.length && !ch.some((c) => !c.if)) fail(id, 'no unconditional choice');
  for (const c of ch) {
    checkIf(id, c.if);
    ascii(id, c.label);
    if (c.label.length > (c.spot ? 26 : 58)) fail(id, `label too long: ${c.label}`);
    if (c.spot && !s.explore) fail(id, 'spot on a node that is not explore');
    if (c.spot && !(SPOTS[s.room] || []).includes(c.spot)) fail(id, `spot ${c.spot} is not in ${s.room}`);
    for (const k in c.effects || {})
      if (!VARS.includes(k) || ![0, 1, 2].includes(c.effects[k])) fail(id, `effect ${k}=${c.effects[k]}`);
  }
  if (s.explore) {
    if (ch.filter((c) => !c.spot).length !== 1) fail(id, 'explore needs exactly one spotless choice');
    const sp = ch.filter((c) => c.spot).map((c) => c.spot);
    if (new Set(sp).size !== sp.length) fail(id, 'same spot twice');
    if (sp.length < 5) fail(id, 'explore with fewer than 5 spots');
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
    if (seenText[s.text]) { if (s.text !== 'Is the door locked.') fail(id, `same text as ${seenText[s.text]}`); }
    seenText[s.text] = id;
    for (const t of [s.text].concat(ch.map((c) => c.label)))
      for (const re of BANNED) if (re.test(t)) fail(id, `banned: "${t.match(re)[0]}"`);
  }
}
if (errors.length) report();

// ---- simulate every state: node x denial x resentment x spots already visited in the current hub
const meets = (cond, v) => Object.keys(cond || {}).every((k) => v[k] >= cond[k]);
const used = new Set();            // "id|n|index" of every branch or choice actually taken
function moves(st) {
  const s = scenes[st.id], out = [];
  if (s.choices) {
    s.choices.forEach((c, i) => {
      if (!meets(c.if, st) || (c.spot && st.mask & (1 << i))) return;
      const e = c.effects || {};
      out.push({ i, spot: c.spot, kind: 'c', id: c.next, denial: st.denial + (e.denial || 0), resentment: st.resentment + (e.resentment || 0),
        mask: s.explore ? (c.spot ? st.mask | (1 << i) : 0) : st.mask });
    });
  } else {
    const bs = branches(s), i = bs.findIndex((b) => meets(b.if, st));
    if (i >= 0) out.push({ i, kind: 'n', id: bs[i].next, denial: st.denial, resentment: st.resentment, mask: st.mask });
  }
  return out;
}
const key = (st) => `${st.id}|${st.denial}|${st.resentment}|${st.mask}`;
const start = { id: 's1_start', denial: 0, resentment: 0, mask: 0 };
const states = new Map([[key(start), { st: start, prev: [] }]]);
const queue = [start], endingStates = {}, max = { denial: 0, resentment: 0 };
while (queue.length) {
  const st = queue.pop(), k = key(st), s = scenes[st.id];
  VARS.forEach((v) => { max[v] = Math.max(max[v], st[v]); });
  if (s.ending) { (endingStates[s.ending[7]] = endingStates[s.ending[7]] || []).push(k); continue; }
  const ms = moves(st);
  if (!ms.length) fail(st.id, `stuck at denial ${st.denial} resentment ${st.resentment}`);
  for (const mv of ms) {
    used.add(`${st.id}|${mv.kind}|${mv.i}`);
    const nk = key(mv);
    if (!states.has(nk)) { states.set(nk, { st: mv, prev: [] }); queue.push(mv); }
    states.get(nk).prev.push(k);
  }
}
const reached = new Set([...states.values()].map((x) => x.st.id));
for (const id in scenes) {
  if (!reached.has(id)) fail(id, 'never reached in play');
  branches(scenes[id]).forEach((b, i) => { if (!used.has(`${id}|n|${i}`)) fail(id, `dead branch -> ${b.next}`); });
  (scenes[id].choices || []).forEach((c, i) => { if (!used.has(`${id}|c|${i}`)) fail(id, `dead choice "${c.label}"`); });
}
const canEnd = new Set(Object.values(endingStates).flat()), back = [...canEnd];
while (back.length) for (const p of states.get(back.pop()).prev) if (!canEnd.has(p)) { canEnd.add(p); back.push(p); }
for (const [k, x] of states) if (!canEnd.has(k)) fail(x.st.id, `no ending from state ${k}`);
for (const e of ENDINGS) if (!endingStates[e]) fail(`ENDING ${e}`, 'unreachable');

// ---- random players: any choice equally likely, each hub spot clicked with probability 0.8
let seed = 20;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const RUNS = 20000, tally = {}, lens = [], chars = [], rooms = new Set();
const offered = { D: 0, E: 0 };
for (let r = 0; r < RUNS; r++) {
  let st = start, len = 0, ch = 0, skip = new Set(), hub = null;
  while (true) {
    const s = scenes[st.id];
    len++; ch += s.text.length; rooms.add(s.room);
    if (s.ending) { tally[s.ending[7]] = (tally[s.ending[7]] || 0) + 1; break; }
    let ms = moves(st);
    if (st.id === 'x4_call') { if (ms.some((x) => x.id === 'x4_d_1')) offered.D++; if (ms.some((x) => x.id === 'x4_e_1')) offered.E++; }
    if (s.explore) {
      if (hub !== st.id) { hub = st.id; skip = new Set(ms.filter((x) => x.spot && rnd() > 0.8).map((x) => x.i)); }
      const left = ms.filter((x) => x.spot && !skip.has(x.i));
      ms = left.length ? left : ms.filter((x) => !x.spot);
    }
    st = ms[Math.floor(rnd() * ms.length)];
  }
  lens.push(len); chars.push(ch);
}
for (const e of HARD) if ((tally[e] || 0) / RUNS > HARD_MAX) fail(`ENDING ${e}`, 'too easy to hit by accident');

// ---- similes and shape
const similes = newIds.filter((id) => (X.scenes[id].text.match(SIMILE) || []).length);
if (similes.length > newIds.length / 6) fail('style', `${similes.length} similes in ${newIds.length} new nodes`);
if (rooms.size !== 6) fail('rooms', `only ${rooms.size} rooms used`);
const hubs = newIds.filter((id) => X.scenes[id].explore);
if (hubs.length < 5) fail('hubs', `only ${hubs.length}`);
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
    console.log(`states     ${states.size} simulated, max denial ${max.denial}, max resentment ${max.resentment}`);
    console.log(`endings    ${ENDINGS.map((e) => `${e} ${share(tally[e])}`).join('  ')} (random play)`);
    console.log(`offered    D in ${share(offered.D)}, E in ${share(offered.E)} of random runs`);
    console.log(`similes    ${similes.length} (${similes.join(', ')})`);
  }
  if (errors.length) { console.log(`\nFAIL, ${errors.length} problem(s)`); errors.forEach((e) => console.log('  ' + e)); process.exit(1); }
  console.log('PASS');
  process.exit(0);
}
function states_ready() { try { return lens.length === RUNS; } catch (e) { return false; } }
