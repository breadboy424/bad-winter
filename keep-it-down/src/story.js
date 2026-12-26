/* KEEP IT DOWN :: story.js
   Every line, every hotspot, and the few facts the game keeps. A node: who, text, next | choices.
   ex: the face. p: whose face is up (kept from the line before unless given; null = nobody, look at the room).
   before / after: dead air in ms, ahead of the line and once it is out. cut: the next voice comes in over the end of it. set(S): what changes when the line starts. do: something other than a line comes next. */
(function () {
  const KD = globalThis.KD, N = {};
  const add = (who, id, text, next, o) => { const n = Object.assign({ who, text }, Array.isArray(next) ? { choices: next } : { next }, o); N[id] = n; return n; };
  const n = (...a) => add('', ...a), D = (...a) => add('diane', ...a), G = (...a) => add('greg', ...a), X = (...a) => add('dale', ...a);
  /* push: you said something. eat: you let it go. Counted, shown once at the end, and nothing is locked behind either */
  const c = (label, next) => ({ label, next }), push = (label, next) => ({ label, next, push: 1 }), eat = (label, next) => ({ label, next, eat: 1 });
  const flag = f => S => { S.flags[f] = 1; };
  const END = null, SOFT = { ex: 'soft' }, AWAY = { ex: 'away' }, TIGHT = { ex: 'tight' }, COLD = { ex: 'cold' };

  /* ------------------------------------------------------------------ ACT 1 */
  n('open_1', "It's been nine days.", 'open_2', { p: null, black: true });
  n('open_2', "Dale still lives here.", END, { black: true });

  D('k_stop', "Where are you going? Come here a minute.", 'k1_1', SOFT);
  D('k1_1', "There you are. Did you sleep?", [c('"A little."', 'k1_2a'), c('"No."', 'k1_2b')], SOFT);
  D('k1_2a', "Good. That's good.", 'k1_3', SOFT);
  D('k1_2b', "I know. I heard you walking around.", 'k1_3', SOFT);
  D('k1_3', "Keep your voice down. He's in the front room.", 'k1_4', AWAY);
  n('k1_4', "She means Dale. She turns the tap on so they can't hear us.", 'k1_5', { ex: 'away', sfx: 'tap' });
  D('k1_5', "I called your work. I said you've got the flu.", [c('"I don\'t have the flu."', 'k1_6a'), c('"Okay. Thanks."', 'k1_6b')], SOFT);
  D('k1_6a', "I know you don't. What did you want me to say?", 'k1_7', { ex: 'neutral' });
  D('k1_6b', "Nobody needs to know your business.", 'k1_7', SOFT);
  D('k1_7', "I believe you. You know that.", 'k1_8', SOFT);
  n('k1_8', "She holds my hand. I let her.", [c('"When is he leaving?"', 'k1_9a'), c('"Did you talk to Dad?"', 'k1_9b')], SOFT);
  D('k1_9a', "Soon. Your dad's handling it.", 'k1_10', AWAY);
  D('k1_9b', "I'm going to. I'm waiting for a good time.", 'k1_10', AWAY);
  D('k1_10', "Go and wash your face. Then tell your dad dinner's at six.", 'k1_11', SOFT);
  D('k1_11', "And be nice. It's just easier.", END, { ex: 'soft', set: flag('talked') });
  D('k_again', "Go on. Wash your face.", END, SOFT);
  D('k_again2', "It's nearly ready. Stay out of his way.", END, AWAY);
  n('k_sink', "Three glasses and a pan. One of the glasses is Dale's. I don't wash it.", END);
  n('k_food', "That's my dinner from last night. I didn't come out for it. Nobody knocked.", END);
  n('k_cal', "November. It happened on the ninth. Nobody's written anything on it.", END);
  n('k_table', "Four chairs. Dale sits in mine now.", END);
  n('k_fridge', "His beer's on the top shelf. Mom buys it for him.", END);

  n('h_front', "The key's in the lock. I could go. I don't have anywhere to go.", END);
  n('h_mine', "My room. There's no lock on the door. Dad said he'd get one.", END);
  n('h_spare', "Dale's room. The door's open a bit. I walk on the other side.", END);
  n('h_coats', "His coat's on my hook.", END);

  n('b_latch', "It's the only lock in the house. It doesn't catch properly. If you lean on the door it opens.", END);
  n('b_sink', "I run the tap so nobody can hear me.", END, { sfx: 'tap' });
  n('b_tub', "Mom says I'm using all the hot water.", END);
  n('b_towels', "His towel's on top of mine. It's wet. I put mine on the floor.", END);
  n('m1_1', "I look normal.", 'm1_2', { p: 'me' });
  n('m1_2', "Dad said that too. \"You look fine.\"", [c('Wash my face.', 'm1_3a'), c('Don\'t.', 'm1_3b')]);
  n('m1_3a', "Cold water. I still look normal.", 'm1_4', { ex: 'down', sfx: 'tap' });
  n('m1_3b', "She'll ask if I did it. I'll say yes.", 'm1_4');
  n('m1_4', "I can hear Dale laughing at the TV.", END, { set: flag('mirror') });
  n('m1_again', "Same as before.", END, { p: 'me' });

  n('l1_1', "I tell him dinner's at six.", 'l1_2', { p: 'greg', ex: 'away' });
  G('l1_2', "Okay.", [c('"Dad. I need to talk to you."', 'l1_3a'), c('"Can you turn it down?"', 'l1_3b'), c('Say nothing. Stay there.', 'l1_3c')], AWAY);
  G('l1_3a', "Not now.", 'l1_4', AWAY);
  G('l1_3b', "Keep it down, we're watching the game.", 'l1_4b', AWAY);
  G('l1_3c', "You're standing in front of the TV.", 'l1_4c', AWAY);
  n('l1_4', "He turns the volume up.", 'l1_5', { ex: 'away', sfx: 'tv' });
  n('l1_4b', "He turns it up.", 'l1_5', { ex: 'away', sfx: 'tv' });
  n('l1_4c', "I'm not. I'm next to it.", 'l1_5', AWAY);
  G('l1_5', "He's leaving next week anyway. Just drop it.", 'l1_6', { ex: 'down' });
  n('l1_6', "He says it to the TV.", S => S.flags.dale ? END : 'l2_1', { ex: 'away', set: flag('greg') });
  G('l_again', "Can we just have one quiet night?", END, AWAY);
  n('l_dale_early', "He's already looking at me.", 'l2_1', { p: 'dale', ex: 'look' });
  X('l2_1', "Still sulking?", 'l2_2', { ex: 'smirk', before: 1300, after: 1100 });
  n('l2_2', "Dad heard him. Dad looks at the TV.", [c('"Don\'t talk to me."', 'l2_3a'), c('Don\'t answer.', 'l2_3b')], { p: 'greg', ex: 'away' });
  X('l2_3a', "Relax, nobody's touching you.", 'l2_4', { ex: 'smirk' });
  X('l2_3b', "See? She's fine.", 'l2_4', { ex: 'smirk' });
  n('l2_4', "Nobody says anything. The game goes to a commercial.", END, { p: null, set: flag('dale') });
  n('l_dale2', "He's watching the game. He knows I'm here.", END, { p: 'dale', ex: 'away' });
  n('l_tv', "It's loud. It's been louder since the ninth.", END);
  n('l_tv2', "They left it on.", END);
  n('l_window', "The neighbors are home. They wave at Dale now.", END);
  n('l_photos', "The four of us at Christmas. Dale's in it.", END);

  /* ------------------------------------------------------------------ ACT 2 */
  D('a2_1', "Dinner!", 'a2_2', { p: null, off: true, set: S => { S.act = 2; S.decay = 1; S.stages = { diane: 1, greg: 1, dale: 1, me: 1 }; } });
  n('a2_2', "There's a stain on the wallpaper. It wasn't there this morning.", 'a2_3', { p: null, look: 'stain' });
  n('a2_3', "Dale's standing in the kitchen doorway.", END, { p: null, look: 'dale' });
  n('h_stain', "It's wet. It comes off red on my finger.", END);
  n('h_front2', "The key's still in the lock.", END);
  n('h_mine2', "Somebody's shut my door. I left it open.", END);
  n('h_spare2', "His bed's made. Mom does it.", END);
  X('h1_1', "You look tired. Rough night?", [push('"Move."', 'h1_2a'), c('"Excuse me."', 'h1_2b'), eat('Say nothing. Squeeze past.', 'h1_2c')], { ex: 'smirk', before: 900, after: 900 });
  X('h1_2a', "There's plenty of room.", 'h1_3', { ex: 'smirk' });
  X('h1_2b', "You're excused.", 'h1_3', { ex: 'smirk' });
  n('h1_2c', "He doesn't move back. He watches me do it.", 'h1_go', { ex: 'look' });
  n('h1_3', "He doesn't move. I have to turn sideways.", 'h1_go', { ex: 'look' });
  n('h1_go', "Mom can see us from the table. She's putting out the forks.", END, { p: null, do: 'squeeze' });
  n('l_couch2', "There's a dent where Dad sits. It's damp.", END);
  n('b2_1', "I'm the wrong color. I'm not sick.", 'b2_2', { p: 'me' });
  n('b2_2', "The door handle moves. The latch holds.", 'b2_3', { ex: 'wide', sfx: 'latch', before: 900, after: 800, set: S => { S.stages.me = 2; } });
  X('b2_3', "You nearly done in there?", 'b2_4', { p: 'me', ex: 'wide', off: true, after: 1000 });
  n('b2_4', "I don't answer. He stands there. Then he goes.", END, { ex: 'wide', set: flag('mirror2') });
  n('b2_again', "I put my foot against the door while I look.", END, { p: 'me' });

  /* the table */
  D('t1', "Sit down. It's getting cold.", 't2', { ex: 'tight', set: S => { S.flags.dinner = 1; } });
  n('t2', "Dale's in my chair. I take the one that's left.", 't3', { p: null });
  X('t3', "This is good, Diane.", 't4', { ex: 'down' });
  D('t4', "Thank you, Dale.", 't5', TIGHT);
  X('t5', "She's not eating.", [push('"I\'m not eating with him here."', 't6a'), eat('Eat some of it.', 't6b')], { ex: 'look', after: 900 });
  G('t6a', "Not at dinner.", 't7a', { ex: 'down' });
  D('t7a', "Honey. Please.", 't8', TIGHT);
  n('t6b', "I put some in my mouth. I can't swallow it.", 't7b', { p: null });
  D('t7b', "There. That's better.", 't8', TIGHT);
  X('t8', "Is it something I said?", [push('"You know what you did."', 't9a'), eat('"No."', 't9b')], { ex: 'smirk', before: 900, after: 900 });
  G('t9a', "What time's the game tomorrow?", 't10a', { ex: 'down' });
  X('t10a', "Seven.", 't11', { ex: 'look' });
  X('t9b', "Good.", 't10b', { ex: 'smirk' });
  n('t10b', "He takes more potatoes. Mom passes him the salt.", 't11', { p: null });
  D('t11', "Dale's going to stay a bit longer. His place isn't ready.", 't12', { ex: 'away' });
  G('t12', "It's only till Christmas.", [push('"You said he was leaving."', 't13a'), eat('Look at my plate.', 't13b')], { ex: 'down' });
  D('t13a', "I said soon.", 't14', TIGHT);
  D('t13b', "Don't make that face.", 't14', TIGHT);
  n('t14', "Dale's looking at me. Dad's looking at the salt.", [push('"He came into my room, Mom."', 't15x'), eat('"Can I go to my room?"', 't15b')], { p: 'diane', ex: 'tight' });
  n('t15x', "\"You know he di\u2014\"", 't15a', { p: 'diane', ex: 'tight', cut: 1 });
  G('t15a', "Keep your voice down.", 't16a', { ex: 'hard', v: 'clip', after: 800 });
  n('t16a', "I didn't raise it.", 'snap_a', { p: 'diane', ex: 'tight' });
  D('t15b', "No. We're having one normal dinner.", 't16b', TIGHT);
  n('t16b', "My hand's shaking. The fork's hitting the plate.", 'snap_b', { p: 'diane', ex: 'tight' });
  const crack = S => { S.decay = 2; S.stages.diane = 2; S.stages.me = 2; S.crack = 1; };
  D('snap_a', "Why do you keep bringing it up at dinner?", 'snap_2', { ex: 'cold', before: 1500, after: 1500, snap: true, set: crack });
  D('snap_b', "Stop it. Why do you have to do this at dinner?", 'snap_2', { ex: 'cold', before: 1500, after: 1500, snap: true, set: crack });
  D('snap_2', "You walked out there looking like that.", 'snap_3', { ex: 'eyes', after: 1300 });
  n('snap_3', "\"I was getting a glass of wa\u2014\"", 'snap_4', { ex: 'eyes', cut: 1 });
  D('snap_4', "I'm not saying it was your fault. I'm saying you know how men are.", 'snap_5', { ex: 'eyes', after: 1800 });
  D('snap_5', "You must have left your door open.", [push('"There\'s no lock on it."', 'snap_6a'), eat('Say nothing.', 'snap_6b')], COLD);
  D('snap_6a', "Then you should have said something.", 'snap_7a', COLD);
  G('snap_7a', "I was going to get one.", 'snap_8', { ex: 'down', set: S => { S.stages.greg = 2; } });
  D('snap_6b', "That's what I thought.", 'snap_7b', COLD);
  G('snap_7b', "It's done now. Let's just eat.", 'snap_8', { ex: 'down', set: S => { S.stages.greg = 2; } });
  n('snap_8', "She said she believed me. That was this afternoon.", 'snap_9', { p: 'diane', ex: 'cold' });
  X('snap_9', "I don't want to cause any trouble.", 'snap_10', { ex: 'smirk', before: 800, after: 900, set: S => { S.stages.dale = 2; } });
  D('snap_10', "You're not, Dale.", 'snap_11', { ex: 'away' });
  D('snap_11', "Say sorry and eat your dinner.", 'snap_12', { ex: 'cold', before: 800, after: 1200 });
  n('snap_12', "They're all waiting.", END, { p: null, do: 'final' });

  /* ------------------------------------------------------------------ three ways out of the room */
  n('w1', "I get up.", 'w2', { p: null });
  D('w2', "Where are you going? Sit down.", 'w3', COLD);
  n('w3', "I don't answer her.", END, { p: null, do: 'leave' });
  n('w4', "The key's still in the lock. My coat's under his. I leave it.", 'w5', { p: null, look: 'front' });
  G('w5', "Shut the door, you're letting the cold in.", 'w6', { p: null, off: true, sfx: 'door' });
  n('w6', "I leave it open.", END, { p: null, view: 'out', before: 700, after: 1500, do: 'card' });

  n('p1', "I say sorry.", 'p2', { p: null });
  D('p2', "Thank you. That wasn't so hard.", 'p3', { ex: 'soft', v: 'flat', before: 1200, after: 1000, set: S => { S.decay = 3; S.stages = { diane: 3, greg: 3, dale: 3, me: 3 }; } });
  G('p3', "Can somebody pass the salt?", 'p4', { ex: 'down' });
  X('p4', "There she is.", 'p5', { ex: 'smirk', before: 1000, after: 1500 });
  n('p5', "I try to get up. My arm's stuck to the table. Mom's arm is stuck to mine.", 'p6', { p: null, after: 1400 });
  n('p6', "Nobody mentions it.", 'p7', { p: null, after: 1200 });
  D('p7', "Eat.", 'p8', { p: null, off: true, v: 'slow', before: 900, after: 1200 });
  n('p8', "After dinner we watch the game.", 'p8b', { p: null, view: 'living3', before: 800 });
  n('p8b', "The game ends. The TV goes black. I can see myself in it.", 'p9', { p: 'me', ex: 'neutral', before: 900, after: 1800 });
  G('p9', "Can we just have one quiet night?", END, { p: null, off: true, view: 'living3', before: 1800, after: 1800, do: 'card' });

  n('b1', "I say it again. Louder.", 'b2', { p: null });
  D('b2', "Lower your voice.", 'b3', COLD);
  n('b3', "No.", 'b4', { p: 'diane', ex: 'cold', before: 900, after: 1000 });
  G('b4', "Sit down! The neighbors can hear you!", 'b5', { ex: 'look', v: 'clip', after: 700 });
  n('b5', "It's the first time he's looked at me in nine days.", 'b6', { p: 'greg', ex: 'look' });
  n('b6', "I get both hands under the table and I turn it over.", 'b7', { p: null, before: 1500, after: 1400, sfx: 'crash', shake: 1, set: S => { S.flags.broke = 1; S.decay = 3; S.stages.dale = 3; S.stages.diane = 3; } });
  n('b7', "Dale's stopped smiling.", 'b8', { p: 'dale', ex: 'flat', before: 700, after: 1200 });
  n('b8', "I say his name. I say what he did. I say it so the whole street can hear.", END, { p: null, do: 'card' });

  const PATHS = {
    walk: { name: 'WALK OUT', what: 'Go. Leave the front door open.', start: 'w1', card: 'You left. The front door is still open.' },
    peace: { name: 'KEEP THE PEACE', what: 'Say sorry. Eat. Stay.', start: 'p1', card: 'You stayed. Nobody says anything. Nobody can get up.' },
    table: { name: 'BREAK THE TABLE', what: 'Say it again. Louder.', start: 'b1', card: 'You said it out loud. Nobody can say they didn\'t hear.' }
  };

  /* ------------------------------------------------------------------ what can be touched, and when */
  const go = (room, label) => ({ id: room === 'hallway' ? 'hall' : room === 'livingroom' ? 'living' : room, label, door: true, run: () => ({ go: room }) });
  const look = (id, label, run) => ({ id, label, run: typeof run === 'function' ? run : () => run }), one = S => S.act === 1;
  const HOT = {
    kitchen: S => [
      look('fridge', 'FRIDGE', 'k_fridge'), look('calendar', 'CALENDAR', 'k_cal'), look('sink', 'SINK', 'k_sink'), Object.assign(look('diane', 'DIANE', s => !s.flags.talked ? 'k1_1' : s.flags.mirror ? 'k_again2' : 'k_again'), { main: !S.flags.talked }),
      look('food', 'COLD FOOD', 'k_food'), look('table', 'TABLE', 'k_table'), Object.assign(go('hallway', 'HALLWAY'), { main: !!S.flags.talked, run: s => s.flags.talked ? { go: 'hallway' } : 'k_stop' })],
    hallway: S => [
      ...(one(S) ? [go('kitchen', 'KITCHEN')] : [Object.assign(look('dale', 'DALE', 'h1_1'), { main: true })]),
      Object.assign(go('bathroom', 'BATHROOM'), { main: one(S) && !S.flags.mirror }), Object.assign(go('livingroom', 'LIVING ROOM'), { main: one(S) && !(S.flags.greg && S.flags.dale) }),
      ...(one(S) ? [] : [look('stain', 'STAIN', 'h_stain')]), look('spare', "DALE'S ROOM", s => one(s) ? 'h_spare' : 'h_spare2'), look('mine', 'MY ROOM', s => one(s) ? 'h_mine' : 'h_mine2'), look('coats', 'COATS', 'h_coats'), look('front', 'FRONT DOOR', s => one(s) ? 'h_front' : 'h_front2')],
    livingroom: S => [
      Object.assign(go('hallway', 'HALLWAY'), { main: !one(S) || !!(S.flags.greg && S.flags.dale) }), look('photos', 'PHOTOS', 'l_photos'), look('window', 'WINDOW', 'l_window'), look('tv', 'TV', s => one(s) ? 'l_tv' : 'l_tv2'),
      ...(one(S) ? [Object.assign(look('dale', 'DALE', s => s.flags.dale ? 'l_dale2' : 'l_dale_early'), { main: !S.flags.dale }), Object.assign(look('greg', 'GREG', s => s.flags.greg ? 'l_again' : 'l1_1'), { main: !S.flags.greg })] : [look('couch', 'COUCH', 'l_couch2')])],
    bathroom: S => [
      Object.assign(go('hallway', 'HALLWAY'), { main: one(S) ? !!S.flags.mirror : !!S.flags.mirror2 }), look('latch', 'LATCH', 'b_latch'), look('towels', 'TOWELS', 'b_towels'), Object.assign(look('mirror', 'MIRROR', s => one(s) ? (s.flags.mirror ? 'm1_again' : 'm1_1') : s.flags.mirror2 ? 'b2_again' : 'b2_1'), { main: one(S) ? !S.flags.mirror : !S.flags.mirror2 }), look('sink', 'SINK', 'b_sink'), look('tub', 'TUB', 'b_tub')]
  };
  /* what there is to do, in plain words, all the time */
  const goal = S => {
    if (S.act === 2) return 'Dinner. Get past Dale to the kitchen.';
    if (!S.flags.talked) return 'Talk to Diane.';
    const l = []; if (!S.flags.mirror) l.push('Look in the bathroom mirror.'); if (!S.flags.greg) l.push("Tell Greg dinner's at six."); else if (!S.flags.dale) l.push('Dale wants to say something.');
    return l.join(' ') || (S.room === 'hallway' ? '' : 'Go back to the hallway.');
  };
  /* walking into a room: a line to start with, if there is one */
  const enter = S => {
    if (S.room === 'hallway' && S.act === 1 && S.flags.mirror && S.flags.greg && S.flags.dale) return 'a2_1';
    return null;
  };
  /* which close-up. Missing ones fall back to the nearest thing that person does */
  const FACE = { diane: [{ soft: 'd0_soft', neutral: 'd0_soft', away: 'd0_away' }, { tight: 'd1_tight', away: 'd1_away', soft: 'd1_tight' }, { cold: 'd2_cold', eyes: 'd2_eyes', away: 'd2_away' }, { soft: 'd3_soft', cold: 'd3_soft' }], greg: [{ away: 'g0_away', down: 'g0_down' }, { down: 'g1_down', hard: 'g1_hard' }, { down: 'g2_down', look: 'g2_look' }, { down: 'g3_down', look: 'g3_down' }], dale: [{ look: 'x0_look', smirk: 'x0_smirk', away: 'x0_away' }, { smirk: 'x1_smirk', look: 'x1_look', down: 'x1_down' }, { smirk: 'x2_smirk' }, { smirk: 'x3_smirk', flat: 'x3_flat' }], me: [{ neutral: 'm0', down: 'm0_down' }, { neutral: 'm1' }, { neutral: 'm2', wide: 'm2_wide' }, { neutral: 'm3' }] };
  const face = (who, ex, st) => { const l = FACE[who]; for (let q = Math.min(st, l.length - 1); q >= 0; q--) if (l[q][ex]) return l[q][ex]; const f = l[Math.min(st, l.length - 1)]; return f[Object.keys(f)[0]]; };
  KD.story = { face, N, HOT, PATHS, goal, enter, START: 'open_1' };
})();
