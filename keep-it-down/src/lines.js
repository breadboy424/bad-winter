/* KEEP IT DOWN :: lines.js
   Every line. A node: who, text, next | choices. next is an id, null, or a function of the state.
   ex: the face. p: whose face is up (kept from the line before unless given; null = nobody, look at the room). off: heard, not seen.
   before / after: dead air in ms, ahead of the line and once it is out. cut: the next voice comes in over the end of it.
   set(S), t: what changes when the line starts. do / to: something other than a line comes next.
   A choice: label, next, t, set(S), when(S). fr pushes, co smooths it over, av gets out of it.

   What happened, which nobody says before the last morning: on the Sunday I read out a letter from the bank at dinner. Dale has borrowed against the house
   in Dad's name. At ten, in the kitchen doorway, he pushed me, and my head hit the door frame. Dad heard it and turned the TV up. Mom did the floor. They
   agreed on the bathroom. They got the car out at twenty to eleven. */
(function () {
  const KD = globalThis.KD, N = {};
  const add = (who, id, text, next, o) => { if (N[id]) throw new Error('two lines called ' + id); const n = Object.assign({ who, text }, Array.isArray(next) ? { choices: next } : { next }, o); N[id] = n; return n; };
  const n = (...a) => add('', ...a), D = (...a) => add('diane', ...a), G = (...a) => add('greg', ...a), X = (...a) => add('dale', ...a);
  const pick = k => (label, next, o) => Object.assign({ label, next, t: { [k]: 1 } }, o), fr = pick('friction'), co = pick('complicity'), av = pick('avoidance');
  const flag = (...l) => S => { for (const f of l) S.flags[f] = 1; }, to = (cycle, room) => S => { S.cycle = cycle; S.room = room; };
  const END = null, SOFT = { ex: 'soft' }, AWAY = { ex: 'away' }, TIGHT = { ex: 'tight' }, COLD = { ex: 'cold' }, DOWN = { ex: 'down' }, HARD = { ex: 'hard' }, SMIRK = { ex: 'smirk' }, LOOK = { ex: 'look' }, FLAT = { ex: 'flat' }, NONE = { p: null }, FAR = { p: null, off: true }, ME = { p: 'me', ex: 'neutral' }, BLACK = { p: null, black: true };
  const on = (...l) => Object.assign({}, ...l);
  /* the things in a room, one line for each of the four parts of the story. Where a part is missing something else happens there */
  const see = (room, spot, l) => l.forEach((t, i) => { if (t) n(`${room}_${spot}${i + 1}`, t, END, NONE); });

  /* ================================================== 1. Tuesday afternoon */
  n('o1', "It's Tuesday. I've been asleep since lunch.", 'o2', BLACK);
  n('o2', "I slipped in the bathroom nine days ago and hit my head. I don't remember it.", 'o3', BLACK);
  n('o3', "I remember dinner. I remember the tap running. Then I remember being in the car.", 'o4', BLACK);
  D('o4', "Are you up? Come and sit with me.", [co('"Coming."', 'o5c'), fr('"In a minute."', 'o5f'), av('Lie still.', 'o5a')], FAR);
  D('o5c', "Take your time. Hold the wall.", END, FAR);
  D('o5f', "It'll be dark in a minute.", END, FAR);
  n('o5a', "She waits. Then I hear her put a cup down.", END, NONE);

  /* Mom, at the kitchen table */
  D('k1', "There you are. How's your head?", [co('"Better."', 'k2c'), fr('"It hurts."', 'k2f'), av('Shrug.', 'k2a')], SOFT);
  D('k2c', "You've got your color back.", 'k3', SOFT);
  D('k2f', "That's the stitches. They said it would.", 'k3', SOFT);
  D('k2a', "Well, don't touch it.", 'k3', AWAY);
  D('k3', "It was that mat. I'd told your father about that mat. I've got a new one now.", 'k4', AWAY);
  D('k4', "I was sitting right here. I heard the bang and I was with you in a second.", [fr('"What did I look like?"', 'k5f'), co('"It\'s not your fault."', 'k5c'), av('"I don\'t remember."', 'k5a')], SOFT);
  D('k5f', "You looked wet. You'd been in the tub.", 'k6', AWAY);
  D('k5c', "No. It's nobody's fault.", 'k6', SOFT);
  D('k5a', "They said you wouldn't. It's a blessing, really.", 'k6', SOFT);
  D('k6', "Would you get me the white tablecloth? It's in our wardrobe. Here's the key.", 'k7', on(SOFT, { set: flag('talked') }));
  n('k7', "We only use the white one at Christmas. They never used to lock their room.", END, AWAY);
  D('k_ag1', "The white one. Bottom of the wardrobe.", END, SOFT);
  D('k_ag1b', "Leave it on the chair, honey. Go and say hello to your father.", END, SOFT);
  D('k_ag1c', "Is Dale up? See if you can hear him.", END, AWAY);
  see('kitchen', 'fridge', ["There's a hospital card under a magnet. A check-up, this Thursday. Somebody's crossed it out in pen.", "The hospital card's gone. The magnet's still there.", "It's stopped humming. There's water coming out from under it, and it isn't clean.", "The door won't shut. Everything in it has gone soft. The eggs are out on the table."]);
  see('kitchen', 'calendar', ["Mom's put a sticker over the Sunday I fell. It's one of the ones the dentist gives you.", "The sticker's come off. The square under it says DINNER, ALL FOUR.", "It's still November. The paper's wet through and the numbers have run.", "The whole month's come off the wall. The nail's still in."]);
  see('kitchen', 'sink', ["It's empty and it's dry. It smells of bleach. Under that it smells of paint.", "The plates are in it. The water isn't going down.", "What's coming up the drain is red. She's put a plate over it.", "The plate's floated off. It's running down the cupboards. Nobody's turned the tap off."]);
  see('kitchen', 'food', ["There's a plate under foil with Dale's name on it. He eats when he feels like it.", "Nobody finished. Dale finished.", "The knives are all out on the side. She's been washing them again.", "Four eggs. They're cold. They've been cold for a while."]);
  see('kitchen', 'table', ["It's laid for four. It's ten past three.", "The cloth's got a ring on it already.", "The cloth's off. It's in the trash, folded.", "The legs have gone uneven. The cups have all slid down to Dale's end."]);
  see('kitchen', 'casing', ["One side of the door frame's a bit whiter than the other."]);

  /* the bathroom */
  n('bath_mat', "The new mat's still got the tag on. It's got rubber on the back so it won't slide.", 'bath_mat_b', on(NONE, { look: 'mat' }));
  n('bath_mat_b', "The old one's folded up behind the hamper. It's got rubber on the back too.", 'bath_mat_c', on(NONE, { look: 'mat' }));
  n('bath_mat_c', "I put it down and push it with my foot. It doesn't move.", END, on(NONE, { look: 'mat', set: flag('mat') }));
  see('bathroom', 'mat', [null, "It's wet through. Nobody's had a bath.", "It's stuck to the floor. It comes up with some of the floor.", "I can't tell where the mat stops."]);
  n('bathroom_mirror1', "Eleven stitches. The bruise has come down as far as my eye.", END, ME);
  n('bathroom_mirror2', "One of the stitches has come out. I didn't feel it go.", END, ME);
  n('bathroom_mirror4', "I look at it for a while. Nobody's going to say anything about it at breakfast.", END, ME);
  see('bathroom', 'latch', ["It sticks. You have to lift it.", "The frame's swollen. The latch doesn't reach the hole any more.", "It's come off. It was on the floor behind the door.", "There's no frame there to latch it to."]);
  see('bathroom', 'sink', ["There are four toothbrushes. Mine's been moved to the end.", "It's draining slowly. There's something down there.", "There's hair in the drain. It's my color. It's about as long as mine was at the front.", "It's backed up to the top. It moves when somebody walks past outside."]);
  see('bathroom', 'tub', ["The edge is round, all the way along. There isn't a mark on it.", "There's a brown ring round it. It was clean at three o'clock.", "The ring's gone up the wall."]);
  see('bathroom', 'towels', ["Three green towels. They came in a set of four.", null, "The towels are heavy. I don't know what with.", "She's put out clean ones. They're clean on the side that shows."]);

  /* Dad, in his chair */
  G('g1', "Hey. You're up.", 'g2', AWAY);
  G('g2', "Your mother says you're doing great.", [fr('"What does the doctor say?"', 'g3f'), co('"I\'m doing great."', 'g3c'), av('Watch the TV with him.', 'g3a')], AWAY);
  G('g3f', "Your mother's got all that.", 'g4', DOWN);
  G('g3c', "There you go.", 'g4', AWAY);
  n('g3a', "We watch a woman win a dishwasher.", 'g4', AWAY);
  G('g4', "I didn't hear a thing, you know. I had the game on. First I knew was your mother with the car keys.", [fr('"Who was playing?"', 'g5f'), co('"You weren\'t to know."', 'g5c'), av('Nod.', 'g5a')], on(DOWN, { set: flag('game') }));
  G('g5f', "Oh, I don't know. It was a while ago.", 'g6f', AWAY);
  n('g6f', "It was nine days ago. He can tell you who won in 1988.", END, AWAY);
  G('g5c', "No. That's right. I wasn't.", END, DOWN);
  G('g5a', "It was loud, too. I like it loud.", END, AWAY);
  G('g_ag1', "You want to rest that head.", END, AWAY);
  see('livingroom', 'photos', ["Four of us at the lake. Dale's got his arm round my neck. I'm about six, he's about sixteen.", "The glass has cracked on the lake one. It goes across my face and stops at Dale's arm.", "They've all slipped down inside their frames. You can see hair and nothing else.", "There's nobody left in them. It's the lake, and then it's a wall."]);
  see('livingroom', 'window', ["The curtains are shut. Mom says light's bad for my head.", "The curtains are wet along the bottom.", "There's nobody out there. All the other houses are dark.", "It's light out. It doesn't come in very far."]);
  see('livingroom', 'tv', ["It's a quiz. Dad's looking a little to the left of it.", "The picture keeps rolling. He doesn't get up to fix it.", "It's only snow. He's got the sound right up.", "It's off. He's watching it."]);
  see('livingroom', 'couch', ["One of the cushions is the wrong way up. I leave it.", null, "It's split down the middle. The inside's warm.", "It's grown shut where Dale sits."]);

  /* their room */
  n('p_in', "There's a pillow down the middle of the bed.", END, NONE);
  n('p1', "The tablecloth's on the bottom shelf. There's a paper bag under it from the hardware store.", 'p2', on(NONE, { look: 'wardrobe' }));
  n('p2', "The receipt's still in the bag. One bath mat. Rubber gloves. One small can of paint, white. Monday, 9:02 a.m.", 'p3', on(NONE, { look: 'wardrobe', set: flag('receipt') }));
  n('p3', "I was still in the hospital on Monday morning. She told me she'd gone home to sleep.", [fr('Keep the receipt.', 'p4f', { set: flag('kept') }), co('Put it back how it was.', 'p4c'), av('Shut the wardrobe.', 'p4a')], on(NONE, { look: 'wardrobe' }));
  n('p4f', "I put it in my pocket. It hardly weighs anything.", END, NONE);
  n('p4c', "I fold it on the same folds. I put the bag back with the name facing out.", END, NONE);
  n('p4a', "I've got the tablecloth. That's what I came in for.", END, NONE);
  see('theirs', 'wardrobe', [null, "The hardware store bag's gone."]);
  n('theirs_wardrobe1b', "Her good coat. His suit. The paper bag.", END, NONE);
  see('theirs', 'bed', ["Mom's side's made. Dad's side's made too. He's done it himself. You can tell.", "The pillow in the middle has moved over to Dad's side.", "Neither side's been slept in.", "The middle's gone down. The two sides have rolled in on it."]);
  see('theirs', 'nightstand', ["My pills are on her side. She gives me them two at a time, so I won't lose count.", "I count them. There ought to be twenty. There are eleven.", "The bottle's empty. It's got my name on it and I've had six.", "She's lined up all the bottles. Some of them are from when we were kids."]);
  see('theirs', 'nightstand2', ["Dad's side. Earplugs. The box says fifty pairs.", null, "The notebook's gone from beside the bed."]);
  see('theirs', 'vanity', ["There's a shopping list on the mirror. Milk, bread, stamps. Under that it says 'bathroom', and she's underlined it.", "The list's gone. There's tape where it was.", "She's turned the mirror to the wall.", "It's turned back round. There's a handprint on it, from the inside of the glass."]);
  see('theirs', 'pictures', ["Their wedding. Me. Dale. Dale again.", "One of the frames is hanging by a corner. It was straight this afternoon.", "The wedding one's face down on the floor. I didn't hear it fall.", "The nails are bleeding. The frames are straight, though. Somebody's been round and straightened them."]);

  /* my room */
  see('mine', 'bolt', ["There's a new bolt on the inside of my door. Dad put it on last Wednesday. He didn't say what it was for.", "He's put it on well. He never puts anything on well.", "The screws are working out of the wood. He's used long ones. It's the wood.", "The bolt's still shot. The door's come away from round it."]);
  see('mine', 'bed', ["I've been sleeping fourteen hours a day. They said that's normal.", "Somebody's made it. I didn't.", "I don't want to lie down on that.", "It's wet right through to the frame. I slept in it."]);
  see('mine', 'closet', ["Half of it's Dale's. He ran out of space when he moved back in. That was March.", "There's more of his than there was this morning.", "His shirts are on my hangers. Mine are on the floor, underneath his boots.", "It's all his."]);
  see('mine', 'desk', ["No screens, they said. My phone broke when I fell. Mom's getting it fixed.", "I had a phone in my back pocket. I don't know why I'd have it in the bathroom.", "I wrote my name to see if I could. It looks the way it always did.", "The drawers have swollen shut."]);
  see('mine', 'window', ["It gets dark at half past four.", "I can see the kitchen light on the grass. Somebody goes past it twice.", "It's painted shut. That's old paint, though.", "It's morning. The glass is running on the inside."]);
  see('mine', 'wall', ["I took my posters down when I moved out. I've been back since June.", "The paper's lifting. It's damp all the way behind it.", "There's a hole in the paper. There's wet wood in it, and then there isn't any wood.", "I can hear the kitchen through it. I can hear a fork go down."]);
  see('mine', 'case', ["I never unpacked the big one.", "It's been moved. There's a mark on the floor where it was.", "It's still packed from June. It'd take me one minute.", "It's by the door. I put it there in the night."]);

  /* Dale's door */
  n('s_lock1', "It's locked. He put his own lock on it when he moved back.", END, NONE);
  n('e_spare_1', "He's on the phone. He's keeping his voice down.", 'e_spare_1b', NONE);
  X('e_spare_1b', "No, she's fine. Sleeping, mostly. No. She hasn't said.", 'e_spare_1c', FAR);
  n('e_spare_1c', "He stops talking. The floor creaks, right on the other side.", END, on(NONE, { after: 700, set: flag('ear1') }));
  n('e_spare_1x', "There's nobody in there. There's a heater ticking.", END, NONE);

  /* Dale, in the hallway */
  n('x1', "Dale comes out of his room. He locks it behind him.", 'x2', on(NONE, { sfx: 'locked', look: 'spare' }));
  X('x2', "Look who's walking. How's the head?", [co('"Getting there."', 'x3c'), fr('"You lock your door now?"', 'x3f'), av('Look at the carpet.', 'x3a')], LOOK);
  X('x3c', "You're tough. You always were.", 'x4', LOOK);
  X('x3f', "Mom goes in and tidies. I can't find a thing.", 'x4', LOOK);
  X('x3a', "It's all right. You don't have to talk.", 'x4', LOOK);
  X('x4', "You want to go careful, though. That back step's lethal once it freezes.", [fr('"I fell in the bathroom."', 'x5f'), co('"I\'ll be careful."', 'x5c'), av('Say nothing.', 'x5a')], AWAY);
  X('x5f', "Yeah, I know. I'm saying in general.", 'x6', SMIRK);
  X('x5c', "Good. We don't want to do that drive twice.", 'x6', LOOK);
  X('x5a', "Anyway.", 'x6', DOWN);
  n('x6', "He's standing in the middle of the hallway. I get up against the wall so he can go past.", 'x7', on(LOOK, { p: 'dale' }));
  n('x7', "He's gone in with Dad. The TV goes down, and then it goes up again.", END, on(NONE, { set: flag('met'), look: 'livingroom' }));
  X('l_x1', "Pull up a chair. Dad's winning.", END, LOOK);

  /* the kitchen again, with the tablecloth */
  n('q1', "I put the tablecloth down. She shakes it out over the table.", 'q1b', { p: 'diane', ex: 'soft' });
  D('q1b', "You've gone quiet. What is it?", [fr('"The old mat doesn\'t slide."', 'q2f'), co('"Nothing. It\'s a nice cloth."', 'q2c'), av('Straighten a corner.', 'q2a')], AWAY);
  D('q2f', "Doesn't it? Well. You'd had a glass of wine. I wasn't going to say.", [fr('"I don\'t drink wine."', 'q3f'), co('"Maybe I did."', 'q3c')], AWAY);
  D('q3f', "A glass of something, then.", 'q4', TIGHT);
  D('q3c', "You did. It's all right. You're allowed.", 'q4', SOFT);
  D('q2c', "It was my mother's. You used to hide under it.", 'q4', SOFT);
  D('q2a', "That's it. Pull it straight.", 'q4', AWAY);
  D('q4', "You mustn't keep going over it. I was only in the next room, I was brushing my teeth. I was there before you'd landed.", 'q5', SOFT);
  n('q5', "She told me she was sitting here.", 'q6', on(AWAY, { p: 'diane', before: 600 }));
  D('q6', "Dinner's at six. Wash your hands.", 'n2', SOFT);

  /* the other doors, that afternoon */
  n('e_front_1', "A car goes by. It doesn't slow down.", END, NONE);
  n('e_bathroom_1', "The tap's dripping. It's got a new washer on it. I watched Dad put it on.", END, NONE);
  n('e_theirs_1', "Nothing. A clock.", END, NONE);
  n('t_lock1', "It's locked.", END, NONE);
  n('front1', "It's cold out, and my coat's on the hook under Dale's. I'm not supposed to go anywhere on my own yet.", END, NONE);
  see('hallway', 'coats', ["Dale's coat is over mine. It's over everybody's.", "His coat's wet at the hem. It hasn't rained.", "They've all gone heavy. The hooks are pulling out of the wall.", "They've come down in a heap. Mine's on top."]);
  see('hallway', 'phone', ["Mom's stuck a note to it. 'If it's the hospital I'll take it.'", "There's another note. 'If it's the bank, take a number.' That's Dale's writing.", "It's off the hook. There's nobody on the line.", "The receiver's gone. The cord goes under the kitchen door."]);
  see('hallway', 'photos', ["School pictures. Dale stops at sixteen. Mine go all the way to the end.", "The nail's come out of one of them and the paper's come with it.", "I'm not going to look at those in the dark.", "They're still up. The wall's what's gone."]);
  see('hallway', 'stain', ["There's a mark by the thermostat. I don't remember it.", "It's bigger than it was before dinner. It's warm when I put my hand flat on it.", "It's as wide as I am now.", "It isn't a stain. It goes in."]);

  /* ================================================== 2. dinner, and after */
  n('n2', "It's six o'clock. Nobody's late.", 'd1', on(BLACK, { set: to(2, 'kitchen'), before: 500 }));
  n('d1', "There's a stain on the door frame. It wasn't there this afternoon. Nobody looks at it.", 'd2', { p: null, look: 'casing' });
  D('d2', "Isn't this nice? All four of us.", 'd3', SOFT);
  X('d3', "Pass the potatoes.", 'd4', LOOK);
  D('d4', "The hospital called about Thursday. I said you're doing so well there isn't any need.", [fr('"I\'d like to go."', 'd5f'), co('"Okay."', 'd5c'), av('Eat.', 'd5a')], SOFT);
  D('d5f', "It's twenty-five minutes each way, honey, and your father hates that road.", 'd6', TIGHT);
  D('d5c', "That's what I told them.", 'd6', SOFT);
  G('d5a', "Good potatoes.", 'd6', DOWN);
  G('d6', "It's only a check-up. You came off that chair pretty hard.", 'd7', AWAY);
  D('d7', "The bathroom, Greg.", 'd8', on(TIGHT, { before: 900 }));
  G('d8', "That's what I said.", [fr('"What chair?"', 'd9f'), co('"I knew what you meant."', 'd9c'), av('Drink some water.', 'd9a')], DOWN);
  X('d9f', "Dad was up on a chair doing the light bulb that night. He's mixing it up.", 'd10', LOOK);
  G('d10', "I was watching the game.", 'd11', AWAY);
  X('d11', "Before that.", 'd12', on(LOOK, { after: 600 }));
  D('d9c', "Of course you did.", 'd12', SOFT);
  n('d9a', "It tastes of the pipe. I drink all of it.", 'd12', NONE);
  D('d12', "Who wants ice cream?", 'd13', on(SOFT, { cut: true }));
  n('d13', "Dale takes his down the hallway with him. I hear his door lock.", END, on(NONE, { sfx: 'locked' }));

  /* Mom, washing up */
  D('kb1', "You could sit with me. You don't have to dry.", [co('Dry.', 'kb2c'), fr('"Did you write down what to say?"', 'kb2f', { when: S => !!S.flags.book }), fr('"Why did you cancel Thursday?"', 'kb2g', { when: S => !S.flags.book }), av('"I\'m tired."', 'kb2a')], on(SOFT, { set: flag('kb') }));
  D('kb2c', "You were always the easy one.", END, SOFT);
  D('kb2f', "I write everything down. I'd forget my own name.", END, TIGHT);
  D('kb2g', "Because you're better. Look at you.", END, TIGHT);
  D('kb2a', "Then go to bed, honey. Nobody's keeping you up.", END, AWAY);
  D('kb_ag', "I'll just get this pan.", END, AWAY);
  n('paint1', "The paint on the frame's newer than the rest. It starts at my shoulder and stops a bit above my head.", 'paint2', on(NONE, { look: 'casing' }));
  n('paint2', "There's something brown coming through it.", 'paint3', on(NONE, { look: 'casing', set: flag('paint') }));
  D('paint3', "Don't touch that. It's damp.", [fr('"When did you paint it?"', 'paint4f'), co('"It looks nice."', 'paint4c'), av('Take my hand away.', 'paint4a')], TIGHT);
  D('paint4f', "Oh, months ago. In the summer.", 'paint5', AWAY);
  n('paint5', "It was on the receipt. It was a week ago yesterday.", END, on(AWAY, { p: 'diane' }));
  D('paint4c', "It'll want another coat.", END, SOFT);
  D('paint4a', "Thank you.", END, TIGHT);
  n('kitchen_casing2', "It's come through a bit further.", END, on(NONE, { look: 'casing' }));

  /* the notebook, the leaflet, the listings */
  n('book1', "Mom's notebook. The last page is from that Monday.", 'book2', on(NONE, { look: 'nightstand2' }));
  n('book2', "'Getting out of tub. Wet floor. 10 p.m.' Above that she's crossed out 'back step'. Above that she's crossed out 'chair'.", 'book3', on(NONE, { look: 'nightstand2' }));
  n('book3', "At the bottom it says who heard it, and from where.", [fr('Tear the page out.', 'book4f', { set: flag('page') }), co('Put it back straight.', 'book4c'), av('Stop reading.', 'book4a')], on(NONE, { look: 'nightstand2', set: flag('book') }));
  n('book4f', "It comes out clean. You can still see it on the page underneath, where she's pressed.", END, NONE);
  n('book4c', "I line it up with the edge of the table. That's how she leaves things.", END, NONE);
  n('book4a', "I shut it. I know what it says now, though.", END, NONE);
  n('theirs_nightstand2b', "The notebook's where I left it.", END, NONE);
  n('leaf1', "There's a hospital leaflet pushed in between the towels. 'Head injuries: the first 24 hours.'", 'leaf2', on(NONE, { look: 'towels' }));
  n('leaf2', "There's a sticker on it with my name. 'Arrived 11:05 p.m.'", 'leaf3', on(NONE, { look: 'towels', set: flag('leaf') }));
  n('leaf3', "It's twenty-five minutes to the hospital.", END, on(NONE, { look: 'towels', before: 500 }));
  n('bathroom_towels2b', "The leaflet's still there. 11:05.", END, NONE);
  n('guide1', "There's a TV guide down the side of the couch. It's from that week.", 'guide2', on(NONE, { look: 'couch' }));
  n('guide2', "Sunday night. A movie, the news, a program about birds. The game was on Saturday.", END, on(NONE, { look: 'couch', set: flag('guide') }));
  n('livingroom_couch2b', "It's still open at the Sunday.", END, NONE);
  G('g_ag2', "Is she still washing up?", END, AWAY);
  G('g_ag2b', "It's a repeat, this.", END, DOWN);

  /* Dale on the phone, and then wherever he has decided to be */
  n('s_lock2', "Locked.", END, NONE);
  n('e_spare_2', "He's on the phone again. He's walking up and down.", 'e_spare_2b', NONE);
  X('e_spare_2b', "After Christmas. I said after Christmas.", 'e_spare_2c', FAR);
  X('e_spare_2c', "It's his name on it. So it's him you'd call, and nobody's going to pick up.", 'e_spare_2d', FAR);
  n('e_spare_2d', "He says thank you. He says it nicely. Then he's coming to the door, and I'm already across the hallway.", END, on(NONE, { set: flag('ear2') }));
  n('e_spare_2x', "It's quiet. He's come out.", END, NONE);
  /* f: he has gone to sit with Dad */
  n('fl1', "Dale's leaning on the back of the couch. Dad's sitting up very straight.", 'fl2', on(LOOK, { p: 'dale', set: flag('there') }));
  X('fl2', "We were just talking about you.", [fr('"What about?"', 'fl3f'), co('"Nothing bad, I hope."', 'fl3c'), av('Look at the TV.', 'fl3a')], SMIRK);
  X('fl3f', "How you've got a lot of questions for somebody with no memory.", 'fl4', LOOK);
  X('fl3c', "Never.", 'fl4', LOOK);
  X('fl3a', "Good idea. Watch the show.", 'fl4', LOOK);
  G('fl4', "He's only kidding.", END, DOWN);
  X('l_x2', "Dad and me are watching this.", END, LOOK);
  /* c: he is in the kitchen, being nice about me */
  n('fc1', "Dale's sitting with Mom. They've got their heads close together. They stop.", 'fc2', on(LOOK, { p: 'dale', set: flag('there') }));
  X('fc2', "Mom says you've been a big help.", [co('"It\'s only a tablecloth."', 'fc3c'), fr('"What were you talking about?"', 'fc3f'), av('Get a glass of water.', 'fc3a')], SMIRK);
  D('fc3c', "It makes a difference, though. When people help.", 'fc4', SOFT);
  D('fc3f', "Christmas.", 'fc4', TIGHT);
  n('fc3a', "They wait until I've finished with the tap.", 'fc4', on(LOOK, { p: 'dale' }));
  X('fc4', "I'll finish up here. You go and lie down.", END, LOOK);
  X('k_x2', "You're still up.", END, LOOK);
  /* a: he is in my room */
  n('fa1', "Dale's at my closet. He's got one of his own shirts in his hand.", 'fa2', on(LOOK, { p: 'dale', set: flag('there') }));
  X('fa2', "Only getting a shirt.", [av('Wait by the door.', 'fa3a'), fr('"Knock next time."', 'fa3f'), co('"Take your time."', 'fa3c')], AWAY);
  X('fa3a', "You can come in. It's your room.", 'fa4', SMIRK);
  X('fa3f', "I did knock. You didn't hear me. You don't hear a lot of things.", 'fa4', LOOK);
  X('fa3c', "Thanks. I'll be out of your way.", 'fa4', LOOK);
  n('fa4', "He goes past me with it over his arm. The bottom drawer of my desk's open. I had it shut.", END, on(NONE, { look: 'desk', set: flag('gone') }));

  /* Dad and the listings */
  n('r1', "I put the TV guide on the arm of his chair. It's open at the Sunday.", 'r2', { p: 'greg', ex: 'away' });
  G('r2', "What's that?", [fr('"There wasn\'t a game."', 'r3f'), co('"I was tidying up."', 'r3c'), av('Leave it there.', 'r3a')], DOWN);
  G('r3f', "They repeat them.", 'r4', HARD);
  G('r3c', "Put it with the others.", 'r4', DOWN);
  n('r3a', "He looks at it. He turns it over so it's face down.", 'r4', DOWN);
  G('r4', "I had it turned up. That's all I know about it. I had it turned right up.", [fr('"Why?"', 'r5f'), co('"It\'s okay, Dad."', 'r5c'), av('"Good night."', 'r5a')], on(DOWN, { before: 900 }));
  G('r5f', "Why does anybody?", 'r6', HARD);
  G('r5c', "You're a good kid.", 'r6', DOWN);
  G('r5a', "Night.", 'r6', AWAY);
  G('r6', "Put your bolt on.", 'r7', on(LOOK, { before: 800, after: 800 }));
  n('r7', "He's never said that before. He put it on the door and he never said what it was for.", 'n3', { p: 'greg', ex: 'down' });

  n('e_front_2', "Somebody's TV, a long way off. It's the same show as ours.", END, NONE);
  n('e_bathroom_2', "The pipes are knocking. Nobody's in there.", END, NONE);
  n('e_theirs_2', "The clock again. It sounds closer to the door.", END, NONE);
  n('e_mine_2', "It's my own room. I listen anyway. It's quiet.", END, NONE);
  n('e_mine_2a', "Hangers. Somebody's going along the rail.", END, NONE);
  X('e_livingroom_2', "If she asks you again, you just say what you said.", END, FAR);
  D('e_kitchen_2', "She found the receipt, I think. No. No, she was very nice about it.", END, FAR);
  n('front2', "I open it. The step's dry. There's no ice on it. I shut it again.", END, NONE);

  /* ================================================== 3. ten past two in the morning */
  n('n3', "I put the bolt on. I lie on the bed with my shoes on.", 'n3b', on(BLACK, { set: to(3, 'mine'), sfx: 'bolt', before: 500 }));
  n('n3b', "It's ten past two. Somebody's talking, and somebody's telling them to keep it down.", END, NONE);

  n('s_lock3', "It's locked. I let go of the handle very slowly.", END, NONE);
  n('e_spare_3', "Mom's in there with him.", 'e_spare_3b', NONE);
  D('e_spare_3b', "You said it was one signature.", 'e_spare_3c', FAR);
  X('e_spare_3c', "It is one signature.", 'e_spare_3d', FAR);
  D('e_spare_3d', "It's the house, Dale.", 'e_spare_3e', on(FAR, { after: 700 }));
  X('e_spare_3e', "Do you want me to go? Say so and I'll go.", 'e_spare_3f', on(FAR, { before: 600 }));
  D('e_spare_3f', "Don't be silly. Keep it down.", 'e_spare_3g', FAR);
  n('e_spare_3g', "I get into the bathroom before the door opens. She goes to the kitchen. He goes in with Dad. He's left his door open.", END, on(NONE, { set: flag('ear3') }));
  n('e_spare_3h', "The heater. There's nobody breathing in there.", END, NONE);
  n('e_spare_3x', "It's locked again. There's nothing to hear. He's in the living room, waiting up.", END, NONE);

  /* the cut */
  n('cut1', "It's come open. I can see how it goes now.", 'cut2', ME);
  n('cut2', "It's straight. It's as long as my finger and it's straight from one end to the other.", 'cut3', { p: 'me', ex: 'neutral' });
  n('cut3', "The tub's round. The sink's round. There isn't a straight edge in here at this height.", END, { p: 'me', ex: 'wide', set: flag('cut') });
  n('bathroom_mirror3b', "It's straight. I don't need to look again.", END, ME);
  /* the frame */
  n('dent1', "The paint's come off in one piece. There's a dent in the wood under it, right on the edge.", 'dent2', on(NONE, { look: 'casing' }));
  n('dent2', "I stand up straight next to it. It's level with the cut.", [fr('Put my head against it.', 'dent3f'), co('Press the paint back on.', 'dent3c'), av('Put the light out.', 'dent3a')], on(NONE, { look: 'casing', set: flag('dent') }));
  n('dent3f', "It fits.", END, on(NONE, { look: 'casing', before: 700, after: 900 }));
  n('dent3c', "It won't stay on. I hold it there with my thumb and it comes away with my thumb.", END, on(NONE, { look: 'casing' }));
  n('dent3a', "It's still there. I can smell it.", END, NONE);
  n('kitchen_casing3', "It's level with the cut.", END, on(NONE, { look: 'casing' }));
  /* Mom, up */
  D('kc1', "I'm only wiping the table. Go back to bed.", [fr('"What\'s one signature?"', 'kc2f'), co('"Do you want a hand?"', 'kc2c'), av('"I wanted some water."', 'kc2a')], on(COLD, { set: flag('kc') }));
  D('kc2f', "You were dreaming.", 'kc3', COLD);
  D('kc2c', "I've got it. I've nearly got it.", 'kc3', TIGHT);
  D('kc2a', "Use the bathroom one. This one's not nice.", 'kc3', AWAY);
  n('kc3', "She's wiping the same place. The cloth's red. She looks at it and folds it over to a clean bit.", END, on(TIGHT, { p: 'diane' }));
  D('kc_ag', "Bed.", END, COLD);
  /* the bag */
  n('bag1', "There's a trash bag behind her shoes. It's been tied and untied.", 'bag2', on(NONE, { look: 'wardrobe' }));
  n('bag2', "It's the fourth green towel. It's gone stiff. My gray sweater's in there with it, and that's worse.", 'bag3', on(NONE, { look: 'wardrobe' }));
  n('bag3', "She told the hospital I was getting out of the tub. I had a sweater on.", [fr('Take the sweater.', 'bag4f', { set: flag('sweater') }), co('Tie the bag again.', 'bag4c'), av('Push it back with my foot.', 'bag4a')], on(NONE, { look: 'wardrobe', set: flag('bag') }));
  n('bag4f', "I put it under my shirt. It's cold and it scratches.", END, NONE);
  n('bag4c', "I tie it the way she'd tied it. Two loops, both the same.", END, NONE);
  n('bag4a', "It goes back behind the shoes. One of the shoes falls over. I leave it.", END, NONE);
  n('theirs_wardrobe3b', "I know what's in there.", END, NONE);
  /* his room */
  n('s_in', "I haven't been in here since he moved back. It's very warm.", END, NONE);
  n('phone1', "My phone's in the side pocket of his bag. It isn't broken. It turns on.", 'phone2', on(NONE, { look: 'bag' }));
  n('phone2', "The last picture on it's from that Sunday, 5:48 p.m. It's a picture of a letter.", END, on(NONE, { look: 'bag', set: flag('phone') }));
  n('spare_bag3b', "Socks. A roll of tape. A bunch of keys, and none of them are to this house.", END, NONE);
  n('mail1', "He's got a stack of mail in here. It's all addressed to Dad.", 'mail2', on(NONE, { look: 'dresser' }));
  n('mail2', "The top one's from the bank. It's a loan on the house. It's signed by Dad, and that isn't how Dad signs.", 'mail3', on(NONE, { look: 'dresser' }));
  n('mail3', "I've read this before. I read it out at the table that Sunday. Mom said not now. Dale put his hand out for it.", END, on(NONE, { look: 'dresser', before: 700, set: flag('letter') }));
  n('spare_dresser3b', "There are eleven of them. He's opened every one.", END, NONE);
  see('spare', 'bed', [null, null, "That's my old blanket he's got."]); see('spare', 'window', [null, null, "One of the slats is bent, at his height. You can see the whole front step through it."]);
  see('spare', 'boxes', [null, null, "They're all my things. The one that says KEEP is at the bottom."]); see('spare', 'floor', [null, null, "There's a track worn in the carpet, from the door to the window and back."]); see('spare', 'heater', [null, null, "Dad's been asking why the bill's so high."]);
  n('ca1', "Dale's in the doorway. I don't know how long he's been there.", 'ca2', on(LOOK, { p: 'dale', before: 900, sfx: 'creak', set: flag('caught') }));
  X('ca2', "Lose something?", [fr('"My phone."', 'ca3f'), co('"I was cold. It\'s warm in here."', 'ca3c'), av('Say nothing.', 'ca3a')], SMIRK);
  X('ca3f', "I was getting it fixed for you.", 'ca4', LOOK);
  X('ca3c', "You only had to ask.", 'ca4', LOOK);
  X('ca3a', "It's okay. I'm not mad.", 'ca4', LOOK);
  X('ca4', "Put Dad's mail down. He gets upset if it's out of order.", [fr('Keep the phone in my hand.', 'ca5f', { set: flag('mine') }), co('Give him the phone.', 'ca5c'), av('Put it all down.', 'ca5a')], on(SMIRK, { before: 600 }));
  X('ca5f', "Sure. It's yours. There's no signal out here anyway.", 'ca6', FLAT);
  X('ca5c', "Good. I'll have it back to you by the weekend.", 'ca6', SMIRK);
  X('ca5a', "That's it.", 'ca6', SMIRK);
  n('ca6', "He holds the door for me. I have to go under his arm.", END, on(NONE, { do: 'leave' }));

  /* Dale, up */
  n('w3_1', "Dale's behind the couch. Dad's in his chair with his eyes shut. The sound's still up.", 'w3_2', on(LOOK, { p: 'dale' }));
  X('w3_2', "Can't sleep?", [fr('"What happened in the kitchen?"', 'w3_3f'), co('"I\'m going back to bed."', 'w3_3c'), av('Look at Dad.', 'w3_3a')], LOOK);
  X('w3_3f', "When?", 'w3_4', on(LOOK, { after: 700 }));
  X('w3_3c', "In a minute.", 'w3_4', LOOK);
  n('w3_3a', "Dad's hands are holding on to the arms of the chair. He isn't asleep.", 'w3_4', on(LOOK, { p: 'dale' }));
  X('w3_4', "You get yourself worked up. You always have. You stood in that doorway and you would not let it go.", 'w3_5', on(FLAT, { before: 700 }));
  n('w3_5', "I haven't said anything to him about a doorway.", [fr('"What doorway?"', 'w3_6f'), co('"I must have been tired."', 'w3_6c'), av('Look at the floor.', 'w3_6a')], on(FLAT, { p: 'dale', before: 700 }));
  X('w3_6f', "The bathroom doorway.", 'w3_7', on(FLAT, { before: 900 }));
  X('w3_6c', "You were. You were very tired.", 'w3_7', SMIRK);
  X('w3_6a', "So.", 'w3_7', DOWN);
  X('w3_7', "I asked you nicely. Dad heard me ask her nicely. Didn't you, Dad?", 'w3_8', SMIRK);
  G('w3_8', "What time is it?", 'w3_9', on(DOWN, { before: 1100 }));
  X('w3_9', "Go to bed. Mom's doing a big breakfast.", 'n4', LOOK);
  X('l_x3', "It's late.", END, LOOK);
  G('g_ag3', "I'm asleep.", END, DOWN);
  X('l_x3b', "You've got something on your mind. It'll keep.", END, SMIRK);

  n('e_front_3', "Wind. The chain's on, and it's knocking on the door.", END, NONE);
  n('e_bathroom_3', "Something's coming up the pipe. It stops when I lean on the door.", END, NONE);
  n('e_theirs_3', "It's empty. They're both up. I can hear the clock and something under the clock.", END, NONE);
  n('e_kitchen_3', "The tap's on. There's nobody at it. The light's off.", END, NONE);
  n('e_kitchen_3b', "She's scrubbing. She stops and counts something, and starts again.", END, NONE);
  n('e_livingroom_3', "The TV's all hiss. He's got it as loud as it goes.", END, NONE);
  n('front3', "The chain's on. It's got a padlock on it. It didn't have that at dinner.", END, on(NONE, { sfx: 'locked' }));

  /* ================================================== 4. the morning */
  n('n4', "I hear every hour until seven. Then Mom knocks, and says breakfast, in a nice voice.", 'n4b', on(BLACK, { set: to(4, 'mine'), before: 500 }));
  n('n4b', "The wall's open. I can see it moving. Out in the kitchen somebody's laying the table.", END, NONE);

  n('time1', "The notebook's back. She's started a clean page and copied it all out again. The old page is folded inside the cover.", 'time2', on(NONE, { look: 'nightstand2' }));
  n('time2', "'10:00. 10:05 floor. 10:20 talked. 10:35 changed her. 10:40 car.'", 'time3', on(NONE, { look: 'nightstand2', set: flag('times') }));
  n('time3', "That's forty minutes. I was on the kitchen floor for all of it.", END, on(NONE, { look: 'nightstand2', before: 900, after: 900 }));
  n('theirs_nightstand2d', "Forty minutes.", END, NONE);
  n('pail1', "There's a bucket in the tub, with a brush in it. It's the brush for the kitchen floor.", 'pail2', on(NONE, { look: 'tub' }));
  n('pail2', "She did the floor first.", END, on(NONE, { look: 'tub', before: 800, set: flag('pail') }));
  n('bathroom_tub4b', "The bucket's full again.", END, NONE);
  see('theirs', 'wardrobe', [null, null, null, "The bag's gone from behind her shoes. She's stood the shoe back up."]);
  n('s_lock4', "Locked. The handle's soft.", END, NONE);
  n('e_spare_4', "There's nobody with him. He isn't on the phone.", 'e_spare_4b', NONE);
  X('e_spare_4b', "She gets confused. The doctor said she might say things.", 'e_spare_4c', FAR);
  X('e_spare_4c', "I'm just worried about her.", 'e_spare_4d', FAR);
  n('e_spare_4d', "He's practicing. He does it again, slower, and it's better.", END, on(NONE, { before: 600, set: flag('ear4') }));
  n('e_spare_4x', "He's stopped. I can hear him doing up his shirt.", END, NONE);
  /* Dad */
  n('h1', "The TV's off. He's got the blanket up to his neck.", 'h2', { p: 'greg', ex: 'down' });
  G('h2', "I heard you hit it.", 'h3', on(LOOK, { before: 1200, after: 800 }));
  G('h3', "I heard it through the wall. And I turned it up.", [fr('"How long for?"', 'h4f'), co('"You were scared."', 'h4c'), av('Pull his blanket straight.', 'h4a')], on(DOWN, { before: 900, set: flag('heard') }));
  G('h4f', "Till your mother came in for the keys. There was a whole movie on.", 'h5', DOWN);
  G('h4c', "He's my son.", 'h5', on(DOWN, { before: 700 }));
  G('h4a', "It's fine. I'm warm.", 'h5', DOWN);
  G('h5', "Don't tell your mother I said.", END, AWAY);
  G('g_ag4', "They'll be waiting on us.", END, DOWN);
  D('kd1', "It isn't ready. Go and get your father up.", END, TIGHT);
  D('kd_ag', "Not yet. I want everybody to come in together.", END, COLD);
  n('kitchen_casing4', "It's open all the way up. There are teeth in it. She's hung a dish towel over the worst of it, and it's soaked through.", END, on(NONE, { look: 'casing' }));

  n('e_front_4', "Birds. Somebody's scraping their windshield.", END, NONE);
  n('e_bathroom_4', "It's dripping. It's never one drip at a time now.", END, NONE);
  n('e_theirs_4', "The clock's stopped.", END, NONE);
  n('e_kitchen_4', "She's humming. She's putting out forks.", END, NONE);
  n('front4', "The padlock's off. The key's in the door. I look at it for a while, and then I go and get my shoes.", END, on(NONE, { set: flag('shoes') }));

  /* the table */
  D('f1', "Here we are. Sit down, honey, it's getting cold.", 'f2', on(SOFT, { set: flag('sat') }));
  n('f2', "The frame's split open behind Dale, from the floor to the ceiling. He's moved his chair in a bit.", 'f3', NONE);
  D('f3', "I've got the hospital on the phone. They've got a form, and she'd like to hear it from you.", 'f4', SOFT);
  n('f4', "The receiver's lying next to the eggs. The cord goes back under the door.", 'f5', NONE);
  G('f5', "It's just a form.", S => ({ friction: 'f6f', complicity: 'f6c', avoidance: 'f6a' })[KD.story.lean(S)], DOWN);
  X('f6f', "Don't make a speech. Just say it.", 'f7', SMIRK);
  D('f6c', "You're so good at this. You're the only one who's any good at it.", 'f7', SOFT);
  D('f6a', "You don't even have to talk. She'll ask you, and you say yes.", 'f7', SOFT);
  D('f7', "You slipped on the mat, getting out of the tub.", 'f8', on(COLD, { before: 800 }));
  n('f8', "Nobody's eating. I can hear the nurse typing.", 'f9', NONE);
  X('f9', "Then we can all get on.", 'f10', FLAT);
  n('f10', "They're all looking at me. Dad, too.", END, { p: null, do: 'final' });

  n('w1', "I put the receiver back down next to the eggs. I don't hang it up.", 'w2', NONE);
  D('w2', "Where are you going? We've got somebody waiting.", 'w3', COLD);
  X('w3', "Let her go. She'll be back by lunch.", 'w4', SMIRK);
  n('w4', "I get up.", END, { p: null, do: 'leave', set: flag('out') });
  n('w5', "My coat's on top. I take my case as well. It's been packed since June.", 'w6', { p: null, look: 'front' });
  n('w5s', "I've got my shoes on. My coat's on top. I take my case as well.", 'w6', { p: null, look: 'front' });
  G('w6', "Take a hat. It's cold out.", 'w7', on(FAR, { before: 800 }));
  n('w7', "I leave the door open.", END, { p: null, view: 'out', before: 700, after: 1500, sfx: 'door', do: 'card' });

  n('p_1', '"I slipped," I say. "In the bathroom. It was the mat."', 'p_2', NONE);
  D('p_2', "Thank you. That wasn't hard.", 'p_3', on(SOFT, { v: 'flat', before: 1200, after: 900, set: flag('sorry') }));
  G('p_3', "Can somebody pass the salt?", 'p_4', DOWN);
  X('p_4', "There she is.", 'p_5', on(SMIRK, { before: 900, after: 1300 }));
  n('p_5', "I try to get up. My arm's stuck to the table. Mom's arm is stuck to mine.", 'p_6', { p: null, after: 1300 });
  n('p_6', "Nobody mentions it.", 'p_7', { p: null, after: 1100 });
  n('p_7', "In the evening we watch the game. There isn't a game. Dad's got it turned right up.", 'p_8', { p: null, view: 'livingroom', before: 800 });
  n('p_8', "The TV goes black, and I can see myself in it.", 'p_9', { p: 'me', ex: 'neutral', view: 'livingroom', before: 900, after: 1600 });
  D('p_9', "How's your head?", 'p_10', on(FAR, { view: 'livingroom', before: 1200 }));
  n('p_10', '"Better," I say.', END, { p: null, view: 'livingroom', before: 1200, after: 1600, do: 'card' });

  n('b1', '"I didn\'t slip," I say.', 'b2', NONE);
  D('b2', "Honey.", 'b3', on(COLD, { before: 700 }));
  X('b3', "She gets confused. The doctor said she might", 'b4', on(LOOK, { cut: true }));
  n('b4', '"Dale pushed me. We were in the kitchen doorway and he wanted the letter. My head hit the frame."', 'b5', { p: 'dale', ex: 'flat' });
  D('b5', "Lower your voice.", 'b6', COLD);
  n('b6', '"Dad turned the TV up. Mom washed the floor. It was forty minutes."', 'b7', { p: 'diane', ex: 'cold' });
  D('b7', "Tell her she's wrong, Greg.", 'b8', on(TIGHT, { after: 900 }));
  G('b8', "No. That's right.", 'b9', on(LOOK, { before: 1800, after: 1000 }));
  n('b9', "Dale puts his hand out for the phone.", 'b10', { p: 'dale', ex: 'flat', before: 600 });
  n('b10', "I get both hands under the table and I turn it over.", 'b11', { p: null, before: 900, after: 1300, sfx: 'crash', shake: 1 });
  n('b11', "I've still got the receiver. The nurse asks me if I'm safe where I am.", 'b12', { p: null, black: true, before: 900 });
  n('b12', '"No," I say.', END, { p: null, black: true, before: 900, after: 1200, do: 'card' });

  KD.lines = N;
})();
