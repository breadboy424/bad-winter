/* KEEP IT DOWN :: story.js
   What the lines in lines.js add up to: who is where, which doors are open, what can be touched, when the day moves on, and how it ends.
   Four parts. A part ends when everything in need() has been found, and those things are never all in one room.
     1 the afternoon   the same for everybody, as far as what she does in it
     2 the evening     dinner, the counter, then the notebook, the leaflet, the TV guide. Who sits where, and where Dale goes afterwards, is by how she has been so far
     3 the night       set when she goes to bed. f: Mom's up, Dale's room is locked and there is a key. c: they are both in the kitchen, being nice. a: they stay in there, and he waits for her
     4 the morning     the times, the bath, Dale practicing, Dad. Then breakfast, and by then it is settled
   friction, complicity and avoidance are never shown and there is no last question. verdict() adds up what she said, what she kept, and what she did with her hands. */
(function () {
  const KD = globalThis.KD, N = KD.lines, FOLK = ['diane', 'greg', 'dale'], ROOMS = ['kitchen', 'livingroom', 'bathroom', 'mine', 'theirs', 'spare'];
  const by = (w, f, c, a) => ({ friction: f, complicity: c, avoidance: a })[w];
  /* what has to be known before the part can end, and what is on her mind while it isn't. In this order */
  const NIGHT = { ear3: ['ear3', "There's a light on in Dale's room."], bag: ['bag', "There's nobody in Mom and Dad's room."], marks: ['marks', 'My arm aches.'], dial: ['dial', "The light's gone out in the hallway."], left: "Dale's left his door open.", got: "I've got the key to Dale's room." };
  const need = S => {
    const f = S.flags, c = S.cycle; if (c === 1) return [['talked', "Mom's in the kitchen."], ['receipt', "Mom wants the white tablecloth. It's in their wardrobe."], ['towel', "I want to wash my face."], ['game', "Dad's in the living room."], ['ear1', "Dale's in his room with the door shut."], ['met', "Dale's in his room with the door shut."]];
    if (c === 2) return [['dined', 'Dinner.'], ['ear2', "Dale's gone back to his room."], ['there', by(f.eve, "Dale's in with Dad.", "Dale's in with Mom.", "There's somebody in my room.")], ['book', "They've left their bedroom door open."], ['leaf', "I want to wash my hands."], ['guide', 'Dad says there was a game on.']];
    if (c === 4) return [['times', 'Mom was writing until it got light.'], ['pail', "Somebody's been running the bath."], ['ear4', "Dale's talking in his room."], ['dad', "Dad's in the living room with the TV off."]];
    const l = [NIGHT.ear3, ...(f.dark ? [NIGHT.dial] : []), ...by(f.night, [['kc', "Mom's in the kitchen with the tap on."], NIGHT.bag, ['found', "Dale's locked his door. Mom's got a key for everything."], ...(f.key ? [['phone', NIGHT.got], ['keys', NIGHT.got], ['caught', NIGHT.got]] : [])], [['phone', NIGHT.left], ['keys', NIGHT.left], NIGHT.bag], [['march', "There's nobody in the kitchen."], NIGHT.bag]), NIGHT.marks]; if (!f.dark) l.push(NIGHT.dial); return l;
  };
  const last = S => S.cycle === 1 ? "I've got Mom's tablecloth." : S.cycle === 2 ? S.flags.told ? "I'm going to bed." : "It's from that week, the TV guide." : S.cycle === 3 ? by(S.flags.night, "Dale's still up. He's in with Dad.", "They're both in the kitchen.", "I'm going back to my room.") : "They're waiting for me.";
  /* how much of one thing it takes to be a stage further gone than the hour is */
  const FAR = [0, 6, 13, 22, 99];
  const fresh = () => ({ v: 4, cycle: 1, room: 'mine', t: { complicity: 0, friction: 0, avoidance: 0 }, flags: {}, stages: { diane: 0, greg: 0, dale: 0, me: 0 }, decay: 0, where: { diane: 'kitchen', greg: 'livingroom', dale: 'spare' }, node: null, p: null, ex: 'soft', view: null, path: null });
  const left = S => need(S).filter(([f]) => !S.flags[f]), ready = S => !left(S).length;
  /* the biggest of the three. A tie goes to the one that shows least */
  const lean = S => { const { friction: f, complicity: c, avoidance: a } = S.t, m = Math.max(f, c, a); return a === m ? 'avoidance' : c === m ? 'complicity' : 'friction'; };

  /* ------------------------------------------------- how it ends */
  /* what she has got hold of, that somebody else could be shown */
  const PROOFS = ['kept', 'page', 'sheets', 'mine', 'ring'], proofs = S => PROOFS.filter(k => S.flags[k]).length;
  /* what each of the three has behind it: every answer she gave, then what she did when nobody asked her anything */
  function weigh(S) {
    const f = S.flags, t = S.t, n = (...l) => l.filter(Boolean).length;
    return { table: t.friction + proofs(S) + n(f.heard === 'all', f.broke, f.scrub === 'hard', f.dial === 'turned'), peace: t.complicity + n(f.heard === 'out', f.scrub === 'clean', f.dial === 'held', !f.bolted) + (f.shook ? 2 : 0), walk: t.avoidance + n(f.heard === 'back', f.scrub === 'left', f.dial === 'dropped', f.bolted, f.number, f.packed, f.shoes) };
  }
  /* she can't turn the table over with nothing to put on it. A tie goes the way the night went */
  function verdict(S) { const w = weigh(S); if (proofs(S) < 2) w.table = -1; const m = Math.max(w.table, w.peace, w.walk), first = by(S.flags.night, 'table', 'peace', 'walk'); return w[first] === m ? first : ['walk', 'peace', 'table'].find(k => w[k] === m); }

  /* ------------------------------------------------- faces, the house, who is where */
  function settle(S) {
    const f = S.flags, t = S.t, c = S.cycle, w = S.where, st = S.stages, go = v => Math.min(3, c - 1 + (v >= FAR[c] ? 1 : 0)); S.decay = go(Math.max(t.friction, t.complicity, t.avoidance));
    st.diane = st.dale = go(t.friction); st.greg = go(t.avoidance); st.me = go(t.complicity);
    w.diane = 'kitchen'; w.greg = 'livingroom'; w.dale = 'spare';
    if (c === 1) w.dale = f.met ? 'livingroom' : 'spare';
    if (c === 2) { if (!f.dined) { w.dale = 'kitchen'; if (f.eve !== 'avoidance') w.greg = 'kitchen'; } else if (f.ear2) w.dale = by(f.eve, 'livingroom', 'kitchen', f.gone ? 'livingroom' : 'mine'); }
    if (c === 3) { if (!f.ear3 || f.night === 'avoidance') w.diane = 'spare'; else w.dale = f.night === 'friction' ? S.room === 'spare' && f.caught ? 'spare' : 'livingroom' : 'kitchen'; }
    if (c === 4 && f.sat) w.greg = w.dale = S.view ? 'livingroom' : 'kitchen';
    return S;
  }
  /* the evening she has been pushing, he is in Dad's chair and Dad is in his */
  const chair = (S, who) => S.cycle === 2 && !S.flags.dined && S.flags.eve === 'friction' ? { dale: 'greg', greg: 'dale' }[who] || who : who;
  const at = (S, who, room) => S.where[who] === room;
  /* a room's picture, and whoever is in it and not already looking her in the face. Only the kitchen and the living room have anything to sit or stand behind */
  const scene = (S, room = S.view || S.room) => {
    if (room === 'out') return { base: 'out', people: [] }; const cast = KD.CAST[room], busy = S.mode === 'talk' && S.p && !S.ear ? S.p : null;
    return { base: room + S.decay, front: cast ? room + S.decay + '_f' : null, people: cast ? ['greg', 'diane', 'dale'].filter(w => cast[w] && at(S, w, room) && w !== busy && !(S.flags.out && S.room === 'hallway')).map(w => ({ who: w, seat: chair(S, w), frame: 's_' + w + '_' + room + S.stages[w] })) : [] };
  };

  /* ------------------------------------------------------------- what can be touched */
  const go = { id: 'hall', label: 'HALLWAY', door: true, run: () => ({ go: 'hallway' }) }, look = (id, label, run, main) => ({ id, label, main: !!main, run: typeof run === 'function' ? run : () => run });
  const ord = (S, room, spot) => { const k = room + '_' + spot + S.cycle; return N[k] ? k : null; };
  /* the first time, and afterwards */
  const once = (f, flag, a, b) => f[flag] ? b : a;
  const HOT = {
    kitchen: S => {
      const f = S.flags, c = S.cycle, l = [go]; for (const [id, label] of [['fridge', 'FRIDGE'], ['sink', 'SINK'], ['food', c > 2 ? 'COUNTER' : 'PLATE'], ['table', 'TABLE'], ['casing', 'DOOR FRAME']]) l.push(look(id, label, ord(S, 'kitchen', id)));
      l.push(look('calendar', 'CALENDAR', c === 3 ? once(f, 'march', 'march1', 'kitchen_calendar3b') : ord(S, 'kitchen', 'calendar'), c === 3 && !f.march && f.night === 'avoidance'));
      if (at(S, 'diane', 'kitchen')) l.push(look('diane', 'DIANE', c === 1 ? !f.talked ? 'k1' : ready(S) ? 'q1' : !f.receipt ? 'k_ag1' : !f.game ? 'k_ag1b' : !f.met ? 'k_ag1c' : 'k_ag1d' : c === 2 ? once(f, 'kb', 'kb1', 'kb_ag') : c === 3 ? f.night === 'complicity' ? ready(S) ? 'wc1' : 'nc_d' : once(f, 'kc', 'kc1', 'kc_ag') : 'kd_ag', (c === 1 && (!f.talked || ready(S))) || (c === 3 && f.night === 'complicity' && ready(S))));
      if (at(S, 'dale', 'kitchen')) l.push(look('dale', 'DALE', c === 3 ? 'nc_x' : 'k_x2')); return l;
    },
    livingroom: S => {
      const f = S.flags, c = S.cycle, l = [go]; for (const [id, label] of [['photos', 'PHOTOS'], ['window', 'WINDOW'], ['tv', 'TV']]) l.push(look(id, label, ord(S, 'livingroom', id)));
      l.push(look('couch', 'COUCH', c === 2 ? once(f, 'guide', 'guide1', 'livingroom_couch2b') : 'livingroom_couch' + c, c === 2 && !f.guide));
      l.push(look('greg', 'GREG', c === 1 ? once(f, 'game', 'g1', 'g_ag1') : c === 2 ? f.told ? 'g_ag2b' : ready(S) ? 'r1' : 'g_ag2' : c === 3 ? 'g_ag3' : once(f, 'dad', 'h1', 'g_ag4'), (c === 1 && !f.game) || (c === 2 && ready(S) && !f.told) || (c === 4 && !f.dad)));
      if (at(S, 'dale', 'livingroom')) l.push(look('dale', 'DALE', c === 1 ? 'l_x1' : c === 2 ? 'l_x2' : ready(S) ? 'wf1' : f.caught ? 'l_x3b' : 'l_x3', c === 3 && ready(S))); return l;
    },
    bathroom: S => {
      const f = S.flags, c = S.cycle; return [go, look('mirror', 'MIRROR', c === 3 ? once(f, 'marks', 'marks1', 'bathroom_mirror3b') : 'bathroom_mirror' + c, c === 3 && !f.marks), look('mat', 'MAT', ord(S, 'bathroom', 'mat')), look('latch', 'LATCH', ord(S, 'bathroom', 'latch')), look('sink', 'SINK', ord(S, 'bathroom', 'sink')),
        look('tub', 'TUB', c === 1 ? once(f, 'towel', 'tub1', 'bathroom_tub1b') : c === 4 ? once(f, 'pail', f.sheets ? 'pail1s' : 'pail1', 'bathroom_tub4b') : 'bathroom_tub' + c, (c === 1 && !f.towel) || (c === 4 && !f.pail)), look('towels', 'TOWELS', c === 2 ? once(f, 'leaf', 'leaf1', 'bathroom_towels2b') : 'bathroom_towels' + c, c === 2 && !f.leaf)];
    },
    mine: S => {
      const f = S.flags, c = S.cycle, off = f.eve === 'friction' && f.told && c > 1; return [go, look('bolt', 'BOLT', off ? c === 4 ? 'mine_bolt4f' : 'mine_bolt3f' : ord(S, 'mine', 'bolt')), look('case', 'SUITCASE', c === 3 ? once(f, 'case', 'pack1', 'mine_case3b') : c === 4 && f.packed ? 'mine_case4p' : ord(S, 'mine', 'case')),
        ...[['bed', 'BED'], ['closet', 'CLOSET'], ['desk', 'DESK'], ['window', 'WINDOW'], ['wall', 'WALL']].map(([id, label]) => look(id, label, ord(S, 'mine', id)))];
    },
    theirs: S => {
      const f = S.flags, c = S.cycle, open = c === 3 && f.night === 'friction' && !f.key; return [go, look('bed', 'BED', ord(S, 'theirs', 'bed')), look('nightstand', c === 3 ? 'DRAWER' : 'PILLS', c === 3 ? open ? once(f, 'found', 'key1', 'key3') : 'theirs_nightstand3b' : ord(S, 'theirs', 'nightstand'), open && !f.found), look('nightstand2', c === 1 || c === 3 ? 'NIGHTSTAND' : 'NOTEBOOK', c === 2 ? once(f, 'book', 'book1', 'theirs_nightstand2b') : c === 4 ? once(f, 'times', f.page ? 'time1p' : 'time1', 'theirs_nightstand2d') : 'theirs_nightstand2' + c, (c === 2 && !f.book) || (c === 4 && !f.times)),
        look('vanity', 'MIRROR', ord(S, 'theirs', 'vanity')), look('wardrobe', 'WARDROBE', c === 1 ? once(f, 'receipt', 'p1', 'theirs_wardrobe1b') : c === 3 ? once(f, 'bag', 'bag1', 'theirs_wardrobe3b') : 'theirs_wardrobe' + c, (c === 1 && !f.receipt) || (c === 3 && !f.bag)), look('pictures', 'PICTURES', ord(S, 'theirs', 'pictures'))];
    },
    spare: S => { const f = S.flags; return [go, look('bag', 'BAG', once(f, 'phone', f.night === 'friction' ? 'phone1' : 'phonec', 'spare_bag3b'), !f.phone), look('dresser', 'DRESSER', once(f, 'keys', 'ring1', 'spare_dresser3b'), !f.keys), ...[['bed', 'BED'], ['window', 'BLIND'], ['floor', 'FLOOR'], ['boxes', 'BOXES'], ['heater', 'HEATER']].map(([id, label]) => look(id, label, 'spare_' + id + 3))]; }
  };

  /* ------------------------------------------------------------- the doors */
  function doors(S) {
    const f = S.flags, c = S.cycle, d = (open, light, sound, o) => Object.assign({ open, light, feet: 0, sound: sound || null }, o), two = (a, b) => ({ who: a + ' ' + b }), new_ = c === 2 && f.ear2 && !f.there, e = f.eve, n = f.night, out = c === 3 && f.ear3, wide = c === 4 && n === 'complicity', shut = c === 4 && n === 'avoidance' ? 0 : .12, morning = (l, s) => d(wide ? 1 : shut, l, s);
    return {
      front: d(0, c === 4 ? .8 : c === 3 ? .1 : .3),
      kitchen: c === 4 ? morning(1, 'tap') : c === 3 ? !out || n === 'avoidance' ? d(.12, .1, 'tap') : n === 'friction' ? d(.12, .5, 'tap') : d(.12, .8, 'talk', two('dale', 'diane')) : new_ && e === 'complicity' ? d(.12, .8, 'talk', two('diane', 'dale')) : d(1, .9, 'tap'),
      livingroom: c === 4 ? morning(.5) : c === 3 ? d(.12, .4, 'tv') : new_ && e === 'friction' ? d(.12, .7, 'talk', two('dale', 'greg')) : d(1, .7, 'tv'),
      bathroom: c === 4 ? morning(.6, 'tap') : d(.12, c === 3 ? .3 : .6, c > 1 ? 'tap' : null),
      mine: c === 2 && f.dined ? new_ && e === 'avoidance' ? d(.12, .8) : d(0, .2) : d(1, .4),
      theirs: c === 4 ? morning(.3) : c === 1 ? d(0, .1) : d(.12, .3),
      spare: c === 3 ? !out ? d(0, .7, 'talk', { who: 'dale diane', feet: 1 }) : n === 'avoidance' ? d(0, .5, 'talk', { who: 'diane dale' }) : n === 'complicity' ? d(.12, .8, 'low') : d(0, .1, 'low') : at(S, 'dale', 'spare') ? d(0, .6, 'talk', { who: 'dale', feet: 1 }) : d(0, .2, 'low')
    };
  }
  const way = (S, id) => { const o = doors(S)[id].open; return { label: o >= 1 ? 'GO IN' : o ? 'PUSH THE DOOR' : 'OPEN THE DOOR', run: () => ({ go: id }) }; }, handle = to => ({ label: 'TRY THE HANDLE', sound: 'locked', run: () => to });
  function act(S, id) {
    const f = S.flags, c = S.cycle; if (id === 'front') return { label: 'OPEN THE DOOR', run: () => c === 4 && f.night === 'complicity' ? 'front4c' : 'front' + c }; if (id === 'theirs' && c === 1 && !f.talked) return handle('t_lock1');
    if (id === 'spare' && c === 3 && f.key && !f.caught) return { label: 'USE THE KEY', run: () => ({ go: id }) }; if (id === 'spare' && doors(S).spare.open === 0) return handle('s_lock' + c); return way(S, id);
  }
  function hears(S, id) {
    const f = S.flags, c = S.cycle; if (doors(S)[id].open >= 1) return null; if (id === 'kitchen' && c === 3 && f.ear3) return 'e_kitchen_3' + by(f.night, 'f', 'c', ''); if (id === 'mine') return at(S, 'dale', 'mine') ? 'e_mine_2a' : 'e_mine_2';
    if (id === 'spare') return c === 1 ? f.met ? 'e_spare_1x' : 'e_spare_1' : c === 2 ? f.ear2 ? 'e_spare_2x' : 'e_spare_2' : c === 3 ? !f.ear3 ? 'e_spare_3' : f.night === 'avoidance' ? 'e_spare_3a' : f.caught ? 'e_spare_3x' : 'e_spare_3f' : f.ear4 ? 'e_spare_4x' : 'e_spare_4'; return 'e_' + id + '_' + c;
  }
  const door = (S, id) => { const e = hears(S, id); return { act: act(S, id), listen: e ? { label: 'LISTEN', run: () => e } : null }; };
  /* what a gap an inch wide shows */
  const SEEN = { kitchen: 388, livingroom: 124, theirs: 220, mine: 300, spare: 330, bathroom: 292 };
  const crack = (S, id) => { const o = doors(S)[id].open; return o <= 0 || o >= 1 ? null : { room: id, x: SEEN[id] }; };

  /* ----------------------------------------------------------- in the hall */
  const lit = S => !(S.cycle === 3 && S.flags.dark && (!S.flags.dial || S.flags.dial === 'dropped'));
  const hall = S => ['coats', 'phone', 'photos', 'stain'].map(id => { const f = S.flags, c = S.cycle; if (id !== 'stain') return look(id, id.toUpperCase(), 'hallway_' + id + c); return look(id, 'DIAL', c === 3 && f.dark ? f.dial ? 'hallway_stain3b' : 'dial1' : c === 4 ? f.dial === 'held' ? 'hallway_stain4' : 'hallway_stain4d' : 'hallway_stain' + c, c === 3 && f.dark && !f.dial); });
  /* nobody stands about out there. Dale is met, close to, and then he is gone */
  const people = () => [], card = () => false, tv = S => S.cycle === 4 && !S.flags.sorry ? 0 : S.cycle === 3 ? 1 : .8;

  /* --------------------------------------------- arriving, leaving, waiting */
  function enter(S) {
    const f = S.flags, c = S.cycle, r = S.room; if (r === 'hallway') return f.out ? f.packed ? 'w7' : f.shoes ? 'w7s' : 'w7n' : null;
    if (r === 'kitchen') {
      if (c === 1) return !f.talked ? 'k1' : ready(S) ? 'q1' : null; if (c === 2) return at(S, 'dale', r) && !f.there ? 'fc1' : null; if (c === 3) return !f.ear3 ? null : f.night === 'friction' ? f.kc ? null : 'kc1' : f.night === 'complicity' ? ready(S) ? 'wc1' : f.nc ? null : 'nc1' : f.plate ? null : 'ka1';
      if (!ready(S)) return f.kd ? null : (f.kd = 1, by(f.night, 'kd1f', 'kd1c', 'kd1a')); f.sat = 1; S.path = verdict(S); return PATHS[S.path].start;
    }
    if (r === 'livingroom') { if (c === 1 && !f.game) return 'g1'; if (c === 2 && f.eve === 'friction' && f.ear2 && !f.there) return 'fl1'; if (c === 2 && f.eve === 'avoidance' && !f.tray) return 'la1'; if (c === 3 && f.ear3 && f.night === 'avoidance' && !f.plugs) return 'lb1'; if (c === 3 && f.night === 'friction' && ready(S)) return 'wf1'; if (c === 4 && !f.dad) return 'h1'; }
    if (r === 'mine' && c === 2) { if (at(S, 'dale', r)) return 'fa1'; if (f.told) return by(f.eve, 'zf1', 'zc1', 'za1'); } if (r === 'theirs' && c === 1 && !f.receipt) return 'p_in'; if (r === 'spare' && !f.phone && !f.keys) { if (f.night === 'friction') { f.broke = 1; return 's_in'; } return 's_inc'; } return null;
  }
  const leave = () => null;
  /* asked every time there is nothing more to say */
  function tick(S) {
    const f = S.flags, c = S.cycle, hall_ = S.room === 'hallway'; if (c === 1 && hall_ && f.ear1 && !f.met && f.talked && f.game) return 'x1';
    if (c === 3 && hall_ && f.ear3 && !f.dark && left(S).length < 3) return 'bl1'; if (c === 3 && hall_ && f.night === 'avoidance' && ready(S) && !f.passed) return 'wa1';
    if (c === 3 && S.room === 'spare' && f.night === 'friction' && f.phone && f.keys && !f.caught) return 'ca1'; return null;
  }
  /* what is on her mind, in plain words */
  const goal = S => { if (S.room !== 'hallway' || S.flags.out) return ''; const l = left(S); return l.length ? l[0][1] : last(S); };
  /* on the last card: what she did, one thing after another, and nothing about how it was counted */
  const coda = S => {
    const f = S.flags, l = [{ clean: 'You got the counter clean.', hard: 'You took the top off the counter.', left: 'You let Mom finish the counter.' }[f.scrub], f.bolted ? "You fixed your door so it wouldn't open." : 'You left your door so it would open.', { all: "You stayed at Dale's door until they'd finished.", back: "You stepped back from Dale's door.", out: "Mom caught you at Dale's door." }[f.heard], { held: 'You kept the light on.', turned: 'You turned round.', dropped: 'You let the light go out.' }[f.dial]];
    l.push(f.broke ? "You went into Dale's room." : f.shook ? 'You shook his hand.' : f.packed ? 'You packed.' : ''); const got = [['sheets', 'the sheets'], ['page', 'the page'], ['kept', 'the receipt'], ['mine', 'your phone'], ['ring', 'the key']].filter(([k]) => f[k]).map(([, s]) => s); l.push(got.length ? 'You kept ' + (got.length > 1 ? got.slice(0, -1).join(', ') + ' and ' : '') + got[got.length - 1] + '.' : "You didn't keep anything."); return l.filter(Boolean).join(' ');
  };
  /* what comes of the three things she does with her hands */
  const did = (flag, v, k, next) => ({ t: { [k]: 2 }, set: S => { S.flags[flag] = v; }, next });
  const GAMES = {
    scrub: { clean: did('scrub', 'clean', 'complicity', 'sc_c'), hard: did('scrub', 'hard', 'friction', S => S.flags.eve === 'avoidance' ? 'sc_ha' : 'sc_h'), left: did('scrub', 'left', 'avoidance', 'sc_l') },
    breath: { all: did('heard', 'all', 'friction', 'br_all'), back: did('heard', 'back', 'avoidance', 'br_back'), out: did('heard', 'out', 'complicity', 'br_out') },
    dial: { held: did('dial', 'held', 'complicity', 'dl_s'), turned: did('dial', 'turned', 'friction', 'dl_t'), dropped: did('dial', 'dropped', 'avoidance', 'dl_d') }
  };

  const PATHS = {
    walk: { name: 'WALK OUT', start: 'w1', card: 'You left the front door open behind you.' },
    peace: { name: 'KEEP THE PEACE', start: 'p_1', card: 'You stayed. Nobody mentioned it again.' },
    table: { name: 'BREAK THE TABLE', start: 'b1', card: 'You said it out loud, and somebody heard you.' }
  };
  /* which close view: who, how they look, how far gone */
  const FACE = { diane: { neutral: 'soft', eyes: 'cold' }, greg: { neutral: 'down', soft: 'down' }, dale: { neutral: 'look', soft: 'look' }, me: { soft: 'neutral' } }, HAS = { diane: ['soft', 'away', 'tight', 'cold'], greg: ['away', 'down', 'hard', 'look'], dale: ['look', 'smirk', 'down', 'away', 'flat'], me: ['neutral', 'down', 'wide'] };
  const face = (who, ex, st) => `${who}_${HAS[who].includes(ex) ? ex : FACE[who][ex] || HAS[who][0]}${Math.max(0, Math.min(3, st))}`;
  /* the choices of a line that are open right now */
  const picks = (S, id) => (N[id].choices || []).filter(c => !c.when || c.when(S));

  KD.story = { START: 'o1', N, PATHS, HOT, GAMES, ROOMS, HAS, fresh, settle, lean, need, ready, weigh, verdict, chair, lit, scene, doors, door, crack, hall, people, card, tv, enter, leave, tick, goal, coda, picks, face };
})();
