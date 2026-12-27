/* KEEP IT DOWN :: story.js
   What the lines in lines.js add up to: who is where, which doors are open, what can be touched, and when the day moves on.
   Four parts, each with the house and everybody in it one stage further gone. A part only ends when everything in NEED has been found, and those things are
   never all in one room: there is always something behind a door, something at Dale's door, and then somebody to put it to.
     1 the afternoon   the mat, the receipt, Dad and his game, Dale on the phone, Dale in the hallway      -> Mom, in the kitchen
     2 the evening     the paint, the notebook, the leaflet, the TV guide, Dale on the phone                -> Dad, in his chair
     3 the night       the cut, the dent, the bag, the phone and the letter in Dale's room                  -> Dale, behind the couch
     4 the morning     the times, the bucket, Dad, Dale practicing                                          -> all of them, at the table
   friction, complicity and avoidance are never shown. They decide where Dale goes in the evening, how early somebody goes to the next stage, and who says what at the end. */
(function () {
  const KD = globalThis.KD, N = KD.lines, FOLK = ['diane', 'greg', 'dale'], ROOMS = ['kitchen', 'livingroom', 'bathroom', 'mine', 'theirs', 'spare'];
  /* what has to be known before the part can end, and what is on her mind while it isn't. In this order */
  const NEED = [null,
    [['talked', "Mom's in the kitchen."], ['receipt', "Mom wants the white tablecloth. It's in their wardrobe."], ['mat', "I haven't been in the bathroom since. Mom says it was the mat."], ['game', "Dad's in the living room."], ['ear1', "Dale's in his room with the door shut."], ['met', "Dale's in his room with the door shut."]],
    [['paint', "There's a stain on the kitchen door frame."], ['ear2', "Dale's gone back to his room."], ['book', "They've left their bedroom door open."], ['leaf', "I'm going to wash my face."], ['guide', "Dad says there was a game on."]],
    [['ear3', "There's a light on in Dale's room."], ['phone', "Dale's left his door open."], ['letter', "Dale's left his door open."], ['caught', "Dale's left his door open."], ['cut', "My head's wet."], ['dent', "The kitchen's dark."], ['bag', "They're both up. There's nobody in their room."]],
    [['times', "Mom was writing until it got light."], ['pail', "Somebody's been running the bath."], ['ear4', "Dale's talking in his room."], ['heard', "Dad's in the living room with the TV off."]]];
  const LAST = [null, "I've got Mom's tablecloth.", "It's from that week, the TV guide.", "Dale's still up. He's in with Dad.", "They're waiting for me."];
  /* how much of one thing it takes to be a stage further gone than the hour is */
  const FAR = [0, 6, 11, 17, 99];
  const fresh = () => ({ v: 3, cycle: 1, room: 'mine', t: { complicity: 0, friction: 0, avoidance: 0 }, flags: {}, stages: { diane: 0, greg: 0, dale: 0, me: 0 }, decay: 0, where: { diane: 'kitchen', greg: 'livingroom', dale: 'spare' }, node: null, p: null, ex: 'soft', view: null, path: null });
  const left = S => NEED[S.cycle].filter(([f]) => !S.flags[f]), ready = S => !left(S).length;
  /* the biggest of the three. A tie goes to the one that shows least */
  const lean = S => { const { friction: f, complicity: c, avoidance: a } = S.t, m = Math.max(f, c, a); return a === m ? 'avoidance' : c === m ? 'complicity' : 'friction'; };

  /* ------------------------------------------------- faces, the house, who is where */
  function settle(S) {
    const f = S.flags, t = S.t, c = S.cycle, w = S.where, st = S.stages, go = v => Math.min(3, c - 1 + (v >= FAR[c] ? 1 : 0)); S.decay = go(Math.max(t.friction, t.complicity, t.avoidance));
    st.diane = go(t.complicity); st.greg = go(t.avoidance); st.dale = go(t.friction); st.me = go(Math.max(t.complicity, t.avoidance));
    w.diane = 'kitchen'; w.greg = 'livingroom'; w.dale = 'spare';
    if (c === 1) w.dale = f.met ? 'livingroom' : 'spare';
    if (c === 2) { if (!f.ear2) { if (S.node && /^d\d/.test(S.node) && S.node !== 'd13') w.greg = w.dale = 'kitchen'; } else { const l = f.arr || (f.arr = lean(S)); w.dale = l === 'friction' ? 'livingroom' : l === 'complicity' ? 'kitchen' : f.gone ? 'livingroom' : 'mine'; } }
    if (c === 3) { w.diane = f.ear3 ? 'kitchen' : 'spare'; w.dale = f.ear3 ? 'livingroom' : 'spare'; if (S.room === 'spare' && f.caught) w.dale = 'spare'; }
    if (c === 4) { w.dale = 'spare'; if (f.sat) w.greg = w.dale = S.view ? 'livingroom' : 'kitchen'; }
    return S;
  }
  const at = (S, who, room) => S.where[who] === room;
  /* a room's picture, and whoever is in it and not already looking her in the face. Only the kitchen and the living room have anything to sit or stand behind */
  const scene = (S, room = S.view || S.room) => {
    if (room === 'out') return { base: 'out', people: [] }; const cast = KD.CAST[room], busy = S.mode === 'talk' && S.p && !S.ear ? S.p : null;
    return { base: room + S.decay, front: cast ? room + S.decay + '_f' : null, people: cast ? ['greg', 'diane', 'dale'].filter(w => cast[w] && at(S, w, room) && w !== busy && !(S.flags.out && S.room === 'hallway')).map(w => ({ who: w, frame: 's_' + w + '_' + room + S.stages[w] })) : [] };
  };

  /* ------------------------------------------------------------- what can be touched */
  const go = { id: 'hall', label: 'HALLWAY', door: true, run: () => ({ go: 'hallway' }) }, look = (id, label, run, main) => ({ id, label, main: !!main, run: typeof run === 'function' ? run : () => run });
  const ord = (S, room, spot) => { const k = room + '_' + spot + S.cycle; return N[k] ? k : null; };
  /* the first time, and afterwards */
  const once = (f, flag, a, b) => f[flag] ? b : a;
  const HOT = {
    kitchen: S => {
      const f = S.flags, c = S.cycle, l = [go]; for (const [id, label] of [['fridge', 'FRIDGE'], ['calendar', 'CALENDAR'], ['sink', 'SINK'], ['food', c > 2 ? 'COUNTER' : 'PLATE'], ['table', 'TABLE']]) l.push(look(id, label, ord(S, 'kitchen', id)));
      l.push(look('casing', 'DOOR FRAME', c === 2 ? once(f, 'paint', 'paint1', 'kitchen_casing2') : c === 3 ? once(f, 'dent', 'dent1', 'kitchen_casing3') : 'kitchen_casing' + c, (c === 2 && !f.paint) || (c === 3 && !f.dent)));
      if (at(S, 'diane', 'kitchen')) l.push(look('diane', 'DIANE', c === 1 ? !f.talked ? 'k1' : ready(S) ? 'q1' : !f.receipt ? 'k_ag1' : !f.game ? 'k_ag1b' : 'k_ag1c' : c === 2 ? once(f, 'kb', 'kb1', 'kb_ag') : c === 3 ? once(f, 'kc', 'kc1', 'kc_ag') : 'kd_ag', c === 1 && (!f.talked || ready(S))));
      if (at(S, 'dale', 'kitchen')) l.push(look('dale', 'DALE', 'k_x2')); return l;
    },
    livingroom: S => {
      const f = S.flags, c = S.cycle, l = [go]; for (const [id, label] of [['photos', 'PHOTOS'], ['window', 'WINDOW'], ['tv', 'TV']]) l.push(look(id, label, ord(S, 'livingroom', id)));
      l.push(look('couch', 'COUCH', c === 2 ? once(f, 'guide', 'guide1', 'livingroom_couch2b') : 'livingroom_couch' + c, c === 2 && !f.guide));
      l.push(look('greg', 'GREG', c === 1 ? once(f, 'game', 'g1', 'g_ag1') : c === 2 ? ready(S) ? 'r1' : f.guide ? 'g_ag2b' : 'g_ag2' : c === 3 ? 'g_ag3' : once(f, 'heard', 'h1', 'g_ag4'), (c === 1 && !f.game) || (c === 2 && ready(S)) || (c === 4 && !f.heard)));
      if (at(S, 'dale', 'livingroom')) l.push(look('dale', 'DALE', c === 1 ? 'l_x1' : c === 2 ? 'l_x2' : ready(S) ? 'w3_1' : f.caught ? 'l_x3b' : 'l_x3', c === 3 && ready(S))); return l;
    },
    bathroom: S => {
      const f = S.flags, c = S.cycle; return [go, look('mirror', 'MIRROR', c === 3 ? once(f, 'cut', 'cut1', 'bathroom_mirror3b') : 'bathroom_mirror' + c, c === 3 && !f.cut), look('mat', 'MAT', c === 1 ? 'bath_mat' : 'bathroom_mat' + c, c === 1 && !f.mat), look('latch', 'LATCH', ord(S, 'bathroom', 'latch')), look('sink', 'SINK', ord(S, 'bathroom', 'sink')),
        look('tub', 'TUB', c === 4 ? once(f, 'pail', 'pail1', 'bathroom_tub4b') : 'bathroom_tub' + c, c === 4 && !f.pail), look('towels', 'TOWELS', c === 2 ? once(f, 'leaf', 'leaf1', 'bathroom_towels2b') : 'bathroom_towels' + c, c === 2 && !f.leaf)];
    },
    mine: S => [go, ...[['bolt', 'BOLT'], ['bed', 'BED'], ['closet', 'CLOSET'], ['desk', 'DESK'], ['window', 'WINDOW'], ['wall', 'WALL'], ['case', 'SUITCASE']].map(([id, label]) => look(id, label, ord(S, 'mine', id)))],
    theirs: S => {
      const f = S.flags, c = S.cycle; return [go, look('bed', 'BED', ord(S, 'theirs', 'bed')), look('nightstand', 'PILLS', ord(S, 'theirs', 'nightstand')), look('nightstand2', c === 1 || c === 3 ? 'NIGHTSTAND' : 'NOTEBOOK', c === 2 ? once(f, 'book', 'book1', 'theirs_nightstand2b') : c === 4 ? once(f, 'times', 'time1', 'theirs_nightstand2d') : 'theirs_nightstand2' + c, (c === 2 && !f.book) || (c === 4 && !f.times)),
        look('vanity', 'MIRROR', ord(S, 'theirs', 'vanity')), look('wardrobe', 'WARDROBE', c === 1 ? once(f, 'receipt', 'p1', 'theirs_wardrobe1b') : c === 3 ? once(f, 'bag', 'bag1', 'theirs_wardrobe3b') : 'theirs_wardrobe' + c, (c === 1 && !f.receipt) || (c === 3 && !f.bag)), look('pictures', 'PICTURES', ord(S, 'theirs', 'pictures'))];
    },
    spare: S => { const f = S.flags; return [go, look('bag', 'BAG', once(f, 'phone', 'phone1', 'spare_bag3b'), !f.phone), look('dresser', 'DRESSER', once(f, 'letter', 'mail1', 'spare_dresser3b'), !f.letter), ...[['bed', 'BED'], ['window', 'BLIND'], ['floor', 'FLOOR'], ['boxes', 'BOXES'], ['heater', 'HEATER']].map(([id, label]) => look(id, label, 'spare_' + id + 3))]; }
  };

  /* ------------------------------------------------------------- the doors */
  function doors(S) {
    const f = S.flags, c = S.cycle, d = (open, light, sound, o) => Object.assign({ open, light, feet: 0, sound: sound || null }, o), two = (a, b) => ({ who: a + ' ' + b }), x = r => at(S, 'dale', r);
    return {
      front: d(0, c === 4 ? .8 : c === 3 ? .1 : .3),
      kitchen: c === 1 ? d(1, .9, 'tap') : c === 2 ? x('kitchen') && !f.there ? d(.12, .8, 'talk', two('diane', 'dale')) : d(1, .9, 'tap') : c === 3 ? d(.12, f.ear3 ? .5 : .1, 'tap') : d(.12, 1, 'tap'),
      livingroom: c === 2 && x('livingroom') && !f.there && f.arr === 'friction' ? d(.12, .7, 'talk', two('dale', 'greg')) : c === 3 ? d(.12, .4, 'tv') : d(1, c === 4 ? .5 : .7, c === 4 ? null : 'tv'),
      bathroom: d(.12, c === 3 ? .3 : .6, c > 1 ? 'tap' : null),
      mine: c === 2 ? x('mine') ? d(.12, .8) : d(0, .2) : d(1, .4),
      theirs: c === 1 ? d(0, .1) : c === 4 ? d(0, .3) : d(.12, .3),
      spare: c === 3 ? f.ear3 && !f.caught ? d(.12, .8, 'low') : d(0, f.ear3 ? .1 : .7, f.ear3 ? 'low' : 'talk', f.ear3 ? 0 : { who: 'dale diane', feet: 1 }) : x('spare') ? d(0, .6, 'talk', { who: 'dale', feet: 1 }) : d(0, .2, 'low')
    };
  }
  const way = (S, id) => { const o = doors(S)[id].open; return { label: o >= 1 ? 'GO IN' : o ? 'PUSH THE DOOR' : 'OPEN THE DOOR', run: () => ({ go: id }) }; }, handle = to => ({ label: 'TRY THE HANDLE', sound: 'locked', run: () => to });
  function act(S, id) {
    const f = S.flags, c = S.cycle; if (id === 'front') return { label: 'OPEN THE DOOR', run: () => 'front' + c }; if (id === 'theirs' && c === 1 && !f.talked) return handle('t_lock1');
    if (id === 'spare' && doors(S).spare.open === 0) return handle('s_lock' + c); return way(S, id);
  }
  function hears(S, id) {
    const f = S.flags, c = S.cycle, open = doors(S)[id].open; if (open >= 1) return null; if (id === 'kitchen') return c === 3 && f.ear3 ? 'e_kitchen_3b' : 'e_kitchen_' + c; if (id === 'mine') return at(S, 'dale', 'mine') ? 'e_mine_2a' : 'e_mine_2';
    if (id === 'spare') return c === 1 ? f.ear1 && !at(S, 'dale', 'spare') ? 'e_spare_1x' : 'e_spare_1' : c === 2 ? f.ear2 ? 'e_spare_2x' : 'e_spare_2' : c === 3 ? !f.ear3 ? 'e_spare_3' : f.caught ? 'e_spare_3x' : 'e_spare_3h' : f.ear4 ? 'e_spare_4x' : 'e_spare_4'; return 'e_' + id + '_' + c;
  }
  const door = (S, id) => { const e = hears(S, id); return { act: act(S, id), listen: e ? { label: 'LISTEN', run: () => e } : null }; };
  /* what a gap an inch wide shows */
  const SEEN = { kitchen: 388, livingroom: 124, theirs: 220, mine: 300, spare: 330, bathroom: 292 };
  const crack = (S, id) => { const o = doors(S)[id].open; return o <= 0 || o >= 1 ? null : { room: id, x: SEEN[id] }; };

  /* ----------------------------------------------------------- in the hall */
  const hall = S => ['coats', 'phone', 'photos', 'stain'].map(id => look(id, id.toUpperCase(), 'hallway_' + id + S.cycle));
  /* nobody stands about out there. Dale is met, close to, and then he is gone */
  const people = () => [], card = () => false, tv = S => S.cycle === 4 && !S.flags.sorry ? 0 : S.cycle === 3 ? 1 : .8;

  /* --------------------------------------------- arriving, leaving, waiting */
  function enter(S) {
    const f = S.flags, c = S.cycle, r = S.room; if (r === 'hallway') return f.out ? f.shoes ? 'w5s' : 'w5' : null;
    if (r === 'kitchen') { if (c === 1) return !f.talked ? 'k1' : ready(S) ? 'q1' : null; if (c === 2 && at(S, 'dale', r) && !f.there) return 'fc1'; if (c === 3 && f.ear3 && !f.kc) return 'kc1'; if (c === 4) return ready(S) ? 'f1' : 'kd1'; }
    if (r === 'livingroom') { if (c === 1 && !f.game) return 'g1'; if (c === 2 && f.arr === 'friction' && !f.there) return 'fl1'; if (c === 3 && ready(S)) return 'w3_1'; if (c === 4 && !f.heard) return 'h1'; }
    if (r === 'mine' && at(S, 'dale', r)) return 'fa1'; if (r === 'theirs' && c === 1 && !f.receipt) return 'p_in'; if (r === 'spare' && !f.phone && !f.letter) return 's_in'; return null;
  }
  const leave = () => null;
  /* asked every time there is nothing more to say */
  function tick(S) {
    const f = S.flags; if (S.cycle === 1 && S.room === 'hallway' && f.ear1 && !f.met && f.talked && f.game) return 'x1';
    if (S.cycle === 3 && S.room === 'spare' && f.phone && f.letter && !f.caught) return 'ca1'; return null;
  }
  /* what is on her mind, in plain words */
  const goal = S => { if (S.room !== 'hallway' || S.flags.out) return ''; const l = left(S); return l.length ? l[0][1] : LAST[S.cycle]; };
  /* one line for the last card: something she did, and nothing about how it was counted */
  const coda = S => {
    const f = S.flags; if (S.path === 'table') return f.page ? "You've still got the page out of the notebook." : f.mine ? "You've got the picture of the letter." : f.sweater ? "You've still got the sweater." : f.kept ? "You've still got the receipt." : 'Your dad heard it too. He said so.';
    if (S.path === 'walk') return f.mine ? 'You kept your phone. There was signal at the end of the street.' : f.page ? 'The page is in your pocket.' : f.sweater ? "You've got the sweater on under your coat." : f.kept ? 'The receipt says Monday, 9:02.' : f.shoes ? 'You had your shoes on.' : 'Nobody came out after you.';
    return { friction: 'You asked a lot of questions. You stopped.', complicity: 'Everybody says how well you did.', avoidance: 'You only had to say yes.' }[lean(S)];
  };

  const PATHS = {
    walk: { name: 'WALK OUT', what: 'Put the phone down. Go.', start: 'w1', card: 'You left the front door open. The hospital was still on the line.' },
    peace: { name: 'KEEP THE PEACE', what: 'Tell her you slipped.', start: 'p_1', card: 'You stayed. It was the mat.' },
    table: { name: 'BREAK THE TABLE', what: 'Tell her what happened.', start: 'b1', card: 'You said it out loud, to somebody who was writing it down.' }
  };
  /* which close view: who, how they look, how far gone */
  const FACE = { diane: { neutral: 'soft', eyes: 'cold' }, greg: { neutral: 'down', soft: 'down' }, dale: { neutral: 'look', soft: 'look' }, me: { soft: 'neutral' } }, HAS = { diane: ['soft', 'away', 'tight', 'cold'], greg: ['away', 'down', 'hard', 'look'], dale: ['look', 'smirk', 'down', 'away', 'flat'], me: ['neutral', 'down', 'wide'] };
  const face = (who, ex, st) => `${who}_${HAS[who].includes(ex) ? ex : FACE[who][ex] || HAS[who][0]}${Math.max(0, Math.min(3, st))}`;
  /* the choices of a line that are open right now */
  const picks = (S, id) => (N[id].choices || []).filter(c => !c.when || c.when(S));

  KD.story = { START: 'o1', N, PATHS, HOT, NEED, ROOMS, HAS, fresh, settle, lean, ready, scene, doors, door, crack, hall, people, card, tv, enter, leave, tick, goal, coda, picks, face };
})();
