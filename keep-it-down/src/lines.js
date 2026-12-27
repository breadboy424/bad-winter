/* KEEP IT DOWN :: lines.js
   Every line. A node: who, text, next | choices. next is an id, null, or a function of the state.
   ex: the face. p: whose face is up (kept from the line before unless given; null = nobody, look at the room). off: heard, not seen.
   before / after: dead air in ms, ahead of the line and once it is out. cut: the next voice comes in over the end of it.
   set(S), t: what changes when the line starts. do / to: something other than a line comes next. do: 'game' is one of the three things to do with your hands, in games.js.
   A choice: label, next, t, set(S), when(S). fr pushes, co smooths it over, av gets out of it.

   What happened. She is twenty-nine. On the Sunday night, nine days before this starts, her brother Dale came into her room and raped her. She said no. She called her
   father through the wall and he said keep it down. She rang her mother's phone from inside the room and her mother picked up. Her mother washed the sheets at five in the
   morning, and by nine they had bought new ones, and a bolt. She told her mother on the Monday night. Nobody in the house will say it, so it is all in what doesn't match.
   Nothing is ever shown or described. She says it once, at the end, if she gets that far, and nobody else ever does.

   Three evenings, three nights and three mornings, by how she has been: f she pushes, c she goes along with it, a she keeps out of the way. */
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

  /* which of the three this is: the evening is settled at dinner, the night when she goes to bed */
  const eve = (f, c, a) => S => ({ friction: f, complicity: c, avoidance: a })[S.flags.eve], night = (f, c, a) => S => ({ friction: f, complicity: c, avoidance: a })[S.flags.night];

  /* ================================================== 1. Tuesday afternoon */
  n('o1', "It's Tuesday. It's nine days since that Sunday.", 'o2', BLACK);
  n('o2', "I'm twenty-nine. My brother moved back in March. I moved back in June.", 'o3', BLACK);
  n('o3', "Mom's told everybody I've got the flu. I haven't got the flu.", 'o4', BLACK);
  D('o4', "Are you up? Come and sit with me.", [co('"Coming."', 'o5c'), fr('"In a minute."', 'o5f'), av('Lie still.', 'o5a')], FAR);
  D('o5c', "Take your time, honey.", END, FAR);
  D('o5f', "It'll be dark in a minute.", END, FAR);
  n('o5a', "She waits. Then I hear her put a cup down.", END, NONE);

  /* Mom, at the kitchen table */
  D('k1', "There you are. Did you sleep?", [co('"A bit."', 'k2c'), fr('"No."', 'k2f'), av('Shrug.', 'k2a')], SOFT);
  D('k2c', "Good. You've got your color back.", 'k3', SOFT);
  D('k2f', "Well. You will.", 'k3', SOFT);
  D('k2a', "That's all right. You don't have to talk.", 'k3', SOFT);
  D('k3', "I told your work it's the flu. I told next door as well. It's easier if it's the same for everybody.", 'k4', AWAY);
  D('k4', "I'd taken one of my pills that night, you know. I slept right through.", [fr('"What night?"', 'k5f'), co('"I know, Mom."', 'k5c'), av('Look at the table.', 'k5a')], SOFT);
  D('k5f', "Any night. I'm only saying I'm a heavy sleeper.", 'k6', AWAY);
  D('k5c', "If I'd heard anything I'd have got up.", 'k6', SOFT);
  D('k5a', "Anyway. It's done.", 'k6', AWAY);
  D('k6', "I'm doing a proper dinner tonight. Would you get me the white tablecloth? It's in our wardrobe. Here's the key.", 'k7', on(SOFT, { set: flag('talked') }));
  n('k7', "They never used to lock their room.", END, AWAY);
  D('k_ag1', "The white one. Bottom of the wardrobe.", END, SOFT);
  D('k_ag1b', "Leave it on the chair, honey. Go and say hello to your father.", END, SOFT);
  D('k_ag1c', "Is Dale up? See if you can hear him.", END, AWAY);
  D('k_ag1d', "Go and wash your face, honey. You'll feel better.", END, SOFT);
  see('kitchen', 'fridge', ["There's a card from the clinic. Thursday, 10:30. Somebody's put the pizza menu over most of it.", "The card's gone. The pizza menu's still there.", "It's stopped humming. There's water coming out from under it, and it isn't clean.", "The door won't shut. Everything in it has gone soft. The eggs are out on the table."]);
  see('kitchen', 'calendar', ["That Sunday's got a sticker over it. None of the other days have one.", "The sticker's come off. The square under it says DINNER, ALL FOUR.", null, "The whole month's come off the wall. The nail's still in."]);
  see('kitchen', 'sink', ["It's empty and it's dry. She cleans it when she's got something on her mind. It's very clean.", "The plates are in it. The water isn't going down.", "What's coming up the drain is red. She's put a plate over it.", "The plate's floated off. It's running down the cupboards. Nobody's turned the tap off."]);
  see('kitchen', 'food', ["There's a plate under foil with Dale's name on it. He eats when he feels like it.", "Nobody finished. Dale finished.", "It's been wiped so hard the pattern's gone.", "Four eggs. They're cold. They've been cold for a while."]);
  see('kitchen', 'table', ["It's laid for four. It's ten past three.", "The cloth's got a ring on it already.", "The cloth's off. It's in the trash, folded.", "The legs have gone uneven. The cups have all slid down to Dale's end."]);
  see('kitchen', 'casing', ["The paint's split down the door frame. Dad says it's the weather.", "The split's wider. I can get a fingernail in it.", "It's wet in there. She's hung a dish towel over it.", "It's open all the way up. There are teeth in it. The dish towel's soaked through."]);

  /* the bathroom */
  n('tub1', "I was in here that Monday from four o'clock until it got light. I ran the tap the whole time.", 'tub2', on(NONE, { look: 'tub' }));
  n('tub2', "When I opened the door there was a clean towel on the floor outside. It was folded.", 'tub3', on(NONE, { look: 'tub' }));
  n('tub3', "Nobody said anything about it. Mom says she slept right through.", END, on(NONE, { look: 'tub', before: 500, set: flag('towel') }));
  n('bathroom_tub1b', "I have showers now. I'm quick.", END, NONE);
  see('bathroom', 'mat', ["It's dry. I'm the only one who's been in here since lunch.", "It's wet through. Nobody's had a bath.", "It's stuck to the floor. It comes up with some of the floor.", "I can't tell where the mat stops."]);
  n('bathroom_mirror1', "I look tired. Anybody would say so.", END, ME);
  n('bathroom_mirror2', "My lip's split. I've been biting it in my sleep.", END, ME);
  n('bathroom_mirror4', "I look at it for a while. Nobody's going to say anything about it at breakfast.", END, ME);
  see('bathroom', 'latch', ["It sticks. You have to lift it. I've got quick at it.", "The frame's swollen. The latch doesn't reach the hole any more.", "It's come off. It was on the floor behind the door.", "There's no frame there to latch it to."]);
  see('bathroom', 'sink', ["Dale's put his toothbrush in with mine. I move mine.", "It's draining slowly. There's something down there.", "There's hair in the drain. It's my color. It's been coming out.", "It's backed up to the top. It moves when somebody walks past outside."]);
  see('bathroom', 'tub', [null, "There's a brown ring round it. It was clean at three o'clock.", "The ring's gone up the wall."]);
  see('bathroom', 'towels', ["There's one missing from the set. It's on the back of my door. I haven't used it.", null, "The towels are heavy. I don't know what with.", "She's put out clean ones. They're clean on the side that shows."]);

  /* Dad, in his chair */
  G('g1', "Hey. You're up.", 'g2', AWAY);
  G('g2', "Your mother says it's going round, that flu.", [fr('"I haven\'t got the flu."', 'g3f'), co('"I\'m over the worst."', 'g3c'), av('Watch the TV with him.', 'g3a')], AWAY);
  G('g3f', "Well. Whatever it is.", 'g4', DOWN);
  G('g3c', "There you go.", 'g4', AWAY);
  n('g3a', "We watch a woman win a dishwasher.", 'g4', AWAY);
  G('g4', "We had the game on that Sunday, me and Dale. He was sat right there from eight o'clock till it finished.", [fr('"Who was playing?"', 'g5f'), co('"I know, Dad."', 'g5c'), av('Nod.', 'g5a')], on(DOWN, { set: flag('game') }));
  G('g5f', "Oh, I don't know. It was a while ago.", 'g6f', AWAY);
  n('g6f', "It was nine days ago. He can tell you who won in 1988.", END, AWAY);
  G('g5c', "So that's all I know about it.", END, DOWN);
  G('g5a', "It was loud, too. I like it loud.", END, AWAY);
  G('g_ag1', "Keep warm. That's the main thing.", END, AWAY);
  see('livingroom', 'photos', ["Dale's in the middle of every one. Everybody else is leaning to make room.", "The glass has cracked on last Christmas. The crack goes down between me and Dale.", "They've all slipped down inside their frames. You can see hair and nothing else.", "There's nobody left in them."]);
  see('livingroom', 'window', ["The curtains are shut. Mom says people look in.", "The curtains are wet along the bottom.", "There's nobody out there. All the other houses are dark.", "It's light out. It doesn't come in very far."]);
  see('livingroom', 'tv', ["It's a quiz. Dad's looking a little to the left of it.", "The picture keeps rolling. He doesn't get up to fix it.", "It's only snow. He's got the sound right up.", "It's off. He's watching it."]);
  see('livingroom', 'couch', ["That end's Dale's. It's gone down further than the rest.", null, "It's split down the middle. The inside's warm.", "It's grown shut where Dale sits."]);

  /* their room */
  n('p_in', "There's a pillow down the middle of the bed.", END, NONE);
  n('p1', "The tablecloth's on the bottom shelf. There's a paper bag under it from the hardware store.", 'p2', on(NONE, { look: 'wardrobe' }));
  n('p2', "The receipt's still in it. One door bolt. One set of sheets, single, blue. Monday, 9:02 a.m.", 'p3', on(NONE, { look: 'wardrobe', set: flag('receipt') }));
  n('p3', "I didn't tell her until the Monday night.", [fr('Keep the receipt.', 'p4f', { set: flag('kept') }), co('Put it back how it was.', 'p4c'), av('Shut the wardrobe.', 'p4a')], on(NONE, { look: 'wardrobe', before: 500 }));
  n('p4f', "I put it in my pocket. It hardly weighs anything.", END, NONE);
  n('p4c', "I fold it on the same folds. I put the bag back with the name facing out.", END, NONE);
  n('p4a', "I've got the tablecloth. That's what I came in for.", END, NONE);
  n('theirs_wardrobe1b', "Her good coat. His suit. The paper bag.", END, NONE);
  see('theirs', 'wardrobe', [null, "The hardware store bag's gone."]);
  see('theirs', 'bed', ["Mom's side's made. Dad's side's made too. He's done it himself. You can tell.", "The pillow in the middle has moved over to Dad's side.", "Neither side's been slept in.", "The middle's gone down. The two sides have rolled in on it."]);
  see('theirs', 'nightstand', ["Mom's sleeping pills. The label's from last Tuesday. It's her first bottle.", "It says one at night. She's a week in, and there are fourteen gone.", null, "She's lined up all the bottles by height. They're empty."]);
  see('theirs', 'nightstand2', ["Dad's side. Earplugs. It's a new box. It says fifty pairs.", null, "The notebook's gone from beside the bed."]);
  see('theirs', 'vanity', ["There's a list on the mirror. Milk, bread, stamps. Then 'nice dinner', and she's underlined 'nice'.", "The list's gone. There's tape where it was.", "She's turned the mirror to the wall.", "It's turned back round. There's a handprint on it, from the inside of the glass."]);
  see('theirs', 'pictures', ["Their wedding. Me. Dale. Dale again.", "One of the frames is hanging by a corner. It was straight this afternoon.", "The wedding one's face down on the floor. I didn't hear it fall.", "The nails are bleeding. The frames are straight, though. Somebody's been round and straightened them."]);

  /* my room */
  see('mine', 'bolt', ["There's a bolt on the inside of my door. Dad put it on that Monday, before lunch. He didn't say what it was for.", "He's put it on well. He never puts anything on well.", "The screws are working out of the wood. He's used long ones. It's the wood.", "The bolt's still there. The door's come away from round it."]);
  n('mine_bolt3f', "Four holes. He's filled one of them in.", END, NONE); n('mine_bolt4f', "All four holes are filled in. He's sanded them.", END, NONE);
  see('mine', 'bed', ["The sheets are new. They've still got the creases from the packet. Mom says the old ones wore out.", "Somebody's made it. I didn't.", "I've been sleeping on top of it in my clothes.", "The ceiling's come down on it. I didn't hear it go."]);
  see('mine', 'closet', ["Half of it's Dale's. He ran out of space when he moved back in. He comes in when he wants something.", "There's more of his than there was this morning.", "His shirts are on my hangers. Mine are on the floor, underneath his boots.", "It's all his."]);
  see('mine', 'desk', ["My phone's not here. Mom says it's being fixed. I didn't know it was broken.", "Somebody's been through the drawer. They've put everything back very neatly.", "I started writing it down. I got as far as the date.", "The drawers have swollen shut."]);
  see('mine', 'window', ["It gets dark at half past four.", "I can see the kitchen light on the grass. Somebody goes past it twice.", "It's painted shut. That's old paint, though.", "It's morning. The glass is running on the inside."]);
  see('mine', 'wall', ["It's thin, this wall. The living room's on the other side. I can hear every word of the quiz.", "I knock on it, twice. The TV goes up.", "There's a hole in the paper. There's wet wood in it, and then there isn't any wood.", "I can hear them through it. I can hear a fork go down."]);
  see('mine', 'case', ["I never unpacked the big one.", "It's been moved. There's a mark on the floor where it was."]);
  n('pack1', "It's still half packed from June. It'd take me one minute.", [av('Finish packing it.', 'pack2a', { set: flag('packed') }), co('Push it in behind the chair.', 'pack2c'), fr('Leave it where they can see it.', 'pack2f')], on(NONE, { set: flag('case') }));
  n('pack2a', "It takes me one minute. I put my shoes on top.", END, NONE);
  n('pack2c', "You can't see it from the door now.", END, NONE);
  n('pack2f', "I stand it up in the middle of the floor.", END, NONE);
  n('mine_case3b', "I've done what I'm going to do with it.", END, NONE);
  n('mine_case4', "It's where it was. It's heavier than I remember.", END, NONE); n('mine_case4p', "It's packed. It's by the door.", END, NONE);

  /* Dale's door */
  n('s_lock1', "It's locked. He put his own lock on it when he moved back.", END, NONE);
  n('e_spare_1', "He's on the phone. He's laughing at something.", 'e_spare_1b', NONE);
  X('e_spare_1b', "No, she's fine. She gets like this. No. Nobody's said a word.", 'e_spare_1c', FAR);
  n('e_spare_1c', "He stops talking. The floor creaks, right on the other side.", END, on(NONE, { after: 700, set: flag('ear1') }));
  n('e_spare_1x', "There's nobody in there. There's a heater ticking.", END, NONE);

  /* Dale, in the hallway */
  n('x1', "Dale comes out of his room. He locks it behind him.", 'x2', on(NONE, { sfx: 'locked', look: 'spare' }));
  X('x2', "Still sulking?", [co('"I\'m only tired."', 'x3c'), fr('"Why do you lock it?"', 'x3f'), av('Look at the carpet.', 'x3a')], LOOK);
  X('x3c', "You look it. Rough night?", 'x4', LOOK);
  X('x3f', "Mom goes in and tidies. I can't find a thing.", 'x4', LOOK);
  X('x3a', "It's all right. I'll do the talking.", 'x4', SMIRK);
  X('x4', "Mom's doing a big dinner. She's gone to a lot of trouble. So.", [fr('"So what?"', 'x5f'), co('"I\'ll be nice."', 'x5c'), av('Say nothing.', 'x5a')], AWAY);
  X('x5f', "So don't make a face all the way through it.", 'x6', LOOK);
  X('x5c', "That's all anybody wants.", 'x6', SMIRK);
  X('x5a', "Good talk.", 'x6', SMIRK);
  n('x6', "He's standing in the middle of the hallway. He doesn't move. I get up against the wall so he can go past.", 'x7', on(LOOK, { p: 'dale' }));
  n('x7', "He's gone in with Dad. The TV goes down, and then it goes up again.", END, on(NONE, { set: flag('met'), look: 'livingroom' }));
  X('l_x1', "Pull up a chair. Dad's winning.", END, LOOK);

  /* the kitchen again, with the tablecloth */
  n('q1', "I put the tablecloth down. She shakes it out over the table.", 'q1b', { p: 'diane', ex: 'soft' });
  D('q1b', "You've gone quiet. What is it?", [fr('"You said you slept right through."', 'q2f'), co('"Nothing. It\'s a nice cloth."', 'q2c'), av('Straighten a corner.', 'q2a')], AWAY);
  D('q2f', "I did. I said so.", [fr('"You left me a towel."', 'q3f'), co('"I must have got it wrong."', 'q3c')], AWAY);
  D('q3f', "I was up for a glass of water. I saw a light on. That's all.", 'q4', TIGHT);
  D('q3c', "It's easy done. You weren't yourself.", 'q4', SOFT);
  D('q2c', "It was my mother's. It's been through a lot of dinners.", 'q4', SOFT);
  D('q2a', "That's it. Pull it straight.", 'q4', AWAY);
  D('q4', "I'd like one nice dinner. He's your brother. You've both got to live here.", 'q5', SOFT);
  n('q5', "I haven't said anything about Dale.", 'q6', on(AWAY, { p: 'diane', before: 700 }));
  D('q6', "Six o'clock. Wash your hands.", 'n2', SOFT);

  /* the other doors, that afternoon */
  n('e_front_1', "A car goes by. It doesn't slow down.", END, NONE);
  n('e_bathroom_1', "The tap's dripping. There's nobody in there.", END, NONE);
  n('e_theirs_1', "Nothing. A clock.", END, NONE);
  n('t_lock1', "It's locked.", END, NONE);
  n('front1', "It's cold out, and my coat's on the hook under Dale's. I get as far as the mat.", END, NONE);
  see('hallway', 'coats', ["Dale's coat is over mine. It's over everybody's.", "His coat's wet at the hem. It hasn't rained.", "They've all gone heavy. The hooks are pulling out of the wall.", "They've come down in a heap. Mine's on top."]);
  see('hallway', 'phone', ["There's a note stuck to it. 'If it's the clinic, I'll take it.' That's Mom.", "There's another note. 'She's asleep.' That's what they say when it's for me. She's written it down for Dad.", "It's off the hook. There's nobody on the line.", "The receiver's gone. The cord goes under the kitchen door."]);
  see('hallway', 'photos', ["There are nine of Dale. There are two of me.", "The nail's come out of one of them and the paper's come with it.", "I'm not going to look at those in the dark.", "They're still up. The wall's what's gone."]);
  see('hallway', 'stain', ["The heat and the hall light are on one dial. Dad wired it himself. It buzzes.", "There's damp coming out from behind the dial. It's warm.", "It's buzzing. The light goes up and down with it."]);
  n('hallway_stain4', "It's holding. Nobody's touched it since I did.", END, NONE); n('hallway_stain4d', "Somebody's taped over it.", END, NONE);

  /* ================================================== 2. dinner */
  n('n2', "It's six o'clock. Nobody's late.", eve('df1', 'dc1', 'da1'), on(BLACK, { mark: 1, set: S => { S.flags.eve = KD.story.lean(S); to(2, 'kitchen')(S); }, before: 500 }));
  /* f: he has taken Dad's chair */
  n('df1', "Dale's in Dad's chair. Dad's been put down at the end, by the door.", 'df2', NONE);
  X('df2', "Sit down. It's getting cold.", [fr('"That\'s Dad\'s chair."', 'df3f'), co('"Sorry."', 'df3c'), av('Sit down.', 'df3a')], LOOK);
  G('df3f', "I don't mind where I sit.", 'df4', AWAY);
  D('df3c', "There. Now we're all here.", 'df4', SOFT);
  X('df3a', "That wasn't hard.", 'df4', SMIRK);
  X('df4', "She's been looking at me all day. What did I do?", [fr('"You know what you did."', 'df5f'), co('"Nothing."', 'df5c'), av('Cut up my food.', 'df5a')], on(LOOK, { after: 700 }));
  D('df5f', "Why do you have to bring it up at dinner?", 'df6f', on(COLD, { before: 1500, snap: 1 }));
  n('df6f', "I didn't say what it was. She didn't ask.", 'dz1', on(COLD, { p: 'diane' }));
  X('df5c', "See? Nothing.", 'df6', SMIRK);
  n('df5a', "Everybody listens to me do it.", 'df6', NONE);
  D('df6', "Eat, please. Everybody.", 'dz1', TIGHT);
  /* c: he has kept her a place */
  n('dc1', "Dale's pulled out the chair next to his. They're all waiting for me to sit in it.", 'dc2', NONE);
  X('dc2', "Saved you one.", [co('Sit in it.', 'dc3c'), fr('Sit by the door.', 'dc3f'), av('Pour the water first.', 'dc3a')], SMIRK);
  D('dc3c', "Isn't this nice? All four of us.", 'dc4', SOFT);
  n('dc3f', "Mom moves my plate next to his. I go where the plate is.", 'dc4', on(TIGHT, { p: 'diane' }));
  n('dc3a', "I fill all four glasses. The chair's still out when I've finished.", 'dc4', NONE);
  X('dc4', "She's doing great. Isn't she doing great, Dad?", 'dc4b', LOOK);
  G('dc4b', "Good potatoes.", 'dc5', DOWN);
  X('dc5', "Give us a smile, then.", [co('Smile.', 'dc6c'), fr('Put my fork down.', 'dc6f'), av('Look at my plate.', 'dc6a')], SMIRK);
  D('dc6c', "There she is.", 'dz1', SOFT);
  D('dc6f', "He's only being nice.", 'dz1', TIGHT);
  X('dc6a', "We'll get one out of her.", 'dz1', LOOK);
  /* a: Dad has got out of it, and they talk over the top of her */
  n('da1', "Dad's having his on a tray in front of the TV. There's nobody in his chair.", 'da2', NONE);
  D('da2', "I've put you by me. You don't have to stay long.", [av('Eat standing up.', 'da3a'), co('Sit down next to her.', 'da3c'), fr('Sit in Dad\'s chair.', 'da3f')], SOFT);
  X('da3a', "Is she not sitting?", 'da4', LOOK);
  D('da3c', "Good. That's good.", 'da4', SOFT);
  X('da3f', "Look who's in charge.", 'da4', SMIRK);
  X('da4', "Is she eating? She was eating fine in the summer.", 'da5', LOOK);
  D('da5', "She's had a bit. Haven't you? She's had a bit.", [av('Look out of the window.', 'da6a'), fr('"I\'m right here."', 'da6f'), co('Eat some.', 'da6c')], TIGHT);
  n('da6a', "It's black out there. I can see the three of us in it, and Dad's chair.", 'dz1', NONE);
  D('da6f', "Nobody said you weren't.", 'dz1', TIGHT);
  X('da6c', "There. She only wants telling.", 'dz1', SMIRK);
  /* and then the same thing happens in all three */
  D('dz1', "That clinic rang about Thursday. I said you're over it.", [fr('"I\'m going on Thursday."', 'dz2f'), co('"Okay."', 'dz2c'), av('Say nothing.', 'dz2a')], SOFT);
  D('dz2f', "And say what? You think about what you'd be saying.", 'dz3', TIGHT);
  D('dz2c', "That's what I told them. I said she's a sensible girl.", 'dz3', SOFT);
  D('dz2a', "Well. It's done now.", 'dz3', AWAY);
  D('dz3', "Would you do the counter for me? There's a mark on it. I can't get it out.", END, on(AWAY, { do: 'game', game: 'scrub' }));
  D('sc_c', "Look at that. You'd never know.", 'sc_c2', SOFT);
  n('sc_c2', "It's gone. I've got it under my nails.", 'sc_end', NONE);
  X('sc_h', "Easy. It's only a counter.", 'sc_h2', LOOK);
  D('sc_ha', "You'll have the top off it.", 'sc_h2', TIGHT);
  n('sc_h2', "The top's come off it. The mark goes all the way down.", 'sc_end', NONE);
  D('sc_l', "Give it here.", 'sc_l2', TIGHT);
  n('sc_l2', "She starts where I stopped. She doesn't look up.", 'sc_end', on(TIGHT, { p: 'diane' }));
  n('sc_end', "Dale takes his ice cream down the hallway with him. I hear his door lock.", END, on(NONE, { sfx: 'locked', set: flag('dined') }));

  /* Mom, washing up */
  D('kb1', "You could sit with me. You don't have to dry.", [co('Dry.', 'kb2c'), fr('"Who\'s the list for?"', 'kb2f', { when: S => !!S.flags.book }), fr('"Why did you cancel Thursday?"', 'kb2g', { when: S => !S.flags.book }), av('"I\'m tired."', 'kb2a')], on(SOFT, { set: flag('kb') }));
  D('kb2c', "You've always been the easy one.", END, SOFT);
  D('kb2f', "It's for me. So I don't get muddled.", END, TIGHT);
  D('kb2g', "Because then it's written down somewhere. Then it's a thing.", END, TIGHT);
  D('kb2a', "Then go to bed, honey. Nobody's keeping you up.", END, AWAY);
  D('kb_ag', "I'll just get this pan.", END, AWAY);

  /* the notebook, the leaflet, the listings */
  n('book1', "Mom's notebook. It's a list. 'Tired' is crossed out. 'Break-up' is crossed out. 'Flu' has got a tick.", 'book2', on(NONE, { look: 'nightstand2' }));
  n('book2', "Under that it says who was where. 'Me, pill. Greg, asleep. Dale, out till late.'", 'book3', on(NONE, { look: 'nightstand2' }));
  n('book3', "Dad says Dale was in with him all night.", [fr('Tear the page out.', 'book4f', { set: flag('page') }), co('Put it back straight.', 'book4c'), av('Stop reading.', 'book4a')], on(NONE, { look: 'nightstand2', set: flag('book') }));
  n('book4f', "It comes out clean. You can still see it on the page underneath, where she's pressed.", END, NONE);
  n('book4c', "I line it up with the edge of the table. That's how she leaves things.", END, NONE);
  n('book4a', "I shut it. I know what it says now, though.", END, NONE);
  n('theirs_nightstand2b', "The notebook's where I left it.", END, NONE);
  n('leaf1', "There's a leaflet pushed in between the towels. It's from the clinic. I had it in my desk.", 'leaf2', on(NONE, { look: 'towels' }));
  n('leaf2', "There's a number on the back. It says somebody's there all night.", [fr('Put it in my sock.', 'leaf3f', { set: flag('number') }), av('Learn the number. Put it back.', 'leaf3a', { set: flag('number') }), co('Throw it away.', 'leaf3c')], on(NONE, { look: 'towels', set: flag('leaf') }));
  n('leaf3f', "It's flat against my ankle. I know it's there when I walk.", END, NONE);
  n('leaf3a', "I say it four times. Then I put the towels back in order.", END, NONE);
  n('leaf3c', "I put it in the trash. I put a tissue over it.", END, NONE);
  n('bathroom_towels2b', "Four green towels, all the same way round.", END, NONE);
  n('guide1', "There's a TV guide down the side of the couch. It's from that week.", 'guide2', on(NONE, { look: 'couch' }));
  n('guide2', "Sunday night. A movie, the news, a program about birds. The game was on the Saturday.", END, on(NONE, { look: 'couch', set: flag('guide') }));
  n('livingroom_couch2b', "I've got the guide. There's nothing else down there.", END, NONE);
  G('g_ag2', "Is she still washing up?", END, AWAY);
  G('g_ag2b', "It's a repeat, this.", END, DOWN);

  /* Dale on the phone, and then wherever he has decided to be */
  n('s_lock2', "Locked.", END, NONE);
  n('e_spare_2', "He's on the phone again. He's walking up and down.", 'e_spare_2b', NONE);
  X('e_spare_2b', "Till spring, anyway. Why wouldn't I? She does my washing.", 'e_spare_2c', FAR);
  X('e_spare_2c', "Who's going to ask me to leave? Him?", 'e_spare_2d', FAR);
  n('e_spare_2d', "He's laughing. Then he's coming to the door, and I'm already across the hallway.", END, on(NONE, { set: flag('ear2') }));
  n('e_spare_2x', "It's quiet. He's come out.", END, NONE);
  n('fl1', "Dale's leaning on the back of the couch. Dad's sitting up very straight.", 'fl2', on(LOOK, { p: 'dale', set: flag('there') }));
  X('fl2', "We were just talking about you.", [fr('"What about?"', 'fl3f'), co('"Nothing bad, I hope."', 'fl3c'), av('Look at the TV.', 'fl3a')], SMIRK);
  X('fl3f', "How you've always been one for a story.", 'fl4', LOOK);
  X('fl3c', "Never.", 'fl4', LOOK);
  X('fl3a', "Good idea. Watch the show.", 'fl4', LOOK);
  G('fl4', "He's only kidding.", END, DOWN);
  X('l_x2', "Dad and me are watching this.", END, LOOK);
  n('fc1', "Dale's sitting with Mom. They've got their heads close together. They stop.", 'fc2', on(LOOK, { p: 'dale', set: flag('there') }));
  X('fc2', "Mom says you've been a big help.", [co('"It was only a counter."', 'fc3c'), fr('"What were you talking about?"', 'fc3f'), av('Get a glass of water.', 'fc3a')], SMIRK);
  D('fc3c', "It makes a difference, though. When people help.", 'fc4', SOFT);
  D('fc3f', "Christmas.", 'fc4', TIGHT);
  n('fc3a', "They wait until I've finished with the tap.", 'fc4', on(LOOK, { p: 'dale' }));
  X('fc4', "I'll finish up here. You go and lie down.", END, LOOK);
  X('k_x2', "You're still up.", END, LOOK);
  n('fa1', "Dale's in my room. He's at the closet with one of his shirts in his hand.", 'fa2', on(LOOK, { p: 'dale', set: flag('there') }));
  X('fa2', "Only getting a shirt.", [av('Wait in the hallway.', 'fa3a'), fr('"Get out."', 'fa3f'), co('"Take your time."', 'fa3c')], AWAY);
  X('fa3a', "You can come in. It's your room.", 'fa4', SMIRK);
  X('fa3f', "I'm getting a shirt. Listen to yourself.", 'fa4', LOOK);
  X('fa3c', "See, that's nice. That's all it takes.", 'fa4', SMIRK);
  n('fa4', "He goes past me with it over his arm. My desk drawer's open. I had it shut.", END, on(NONE, { look: 'desk', set: flag('gone') }));

  n('la1', "Dad's tray is on the arm of the chair. He's cut everything up and he hasn't eaten it.", END, on(NONE, { look: 'greg', set: flag('tray') }));
  n('ka1', "The kitchen's dark. There's one plate left out on the side. It's mine. She's put a fork with it.", END, on(NONE, { look: 'food', set: flag('plate') }));
  n('lb1', "Dad's got his earplugs in. They've turned the sound up for him anyway.", END, on(NONE, { look: 'greg', set: flag('plugs') }));
  /* Dad and the listings */
  n('r1', "I put the TV guide on the arm of his chair. It's open at the Sunday.", 'r2', { p: 'greg', ex: 'away' });
  G('r2', "What's that?", [fr('"There wasn\'t a game."', 'r3f'), co('"I was tidying up."', 'r3c'), av('Leave it there.', 'r3a')], DOWN);
  G('r3f', "They repeat them.", 'r4', HARD);
  G('r3c', "Put it with the others.", 'r4', DOWN);
  n('r3a', "He looks at it. He turns it over so it's face down.", 'r4', DOWN);
  G('r4', "I had it turned up. That's all I know about it. I had it turned right up.", [fr('"Why?"', 'r5f'), co('"It\'s okay, Dad."', 'r5c'), av('"Good night."', 'r5a')], on(DOWN, { before: 900 }));
  G('r5f', "Can we just have one quiet night?", eve('r6f', 'r6c', 'r6a'), HARD);
  G('r5c', "He'll be gone by the spring anyway.", eve('r6f', 'r6c', 'r6a'), DOWN);
  G('r5a', "Night.", eve('r6f', 'r6c', 'r6a'), AWAY);
  G('r6f', "I've had that bolt off your door. Dale says it's a fire hazard.", 'r7f', on(DOWN, { before: 800 }));
  n('r7f', "He put it on. He never said what it was for, and now he's taken it off.", END, { p: 'greg', ex: 'down', set: flag('told') });
  G('r6c', "Your mother's put a tea by your bed. You two are getting on so well.", 'r7c', AWAY);
  n('r7c', "He's smiling at the set. It's the weather.", END, { p: 'greg', ex: 'away', set: flag('told') });
  G('r6a', "Put your bolt on.", 'r7a', on(LOOK, { before: 800, after: 800 }));
  n('r7a', "He's never said that before. He put it on the door and he never said what it was for.", END, { p: 'greg', ex: 'down', set: flag('told') });

  n('e_front_2', "Somebody's TV, a long way off. It's the same show as ours.", END, NONE);
  n('e_bathroom_2', "The pipes are knocking. Nobody's in there.", END, NONE);
  n('e_theirs_2', "The clock again. It sounds closer to the door.", END, NONE);
  n('e_mine_2', "It's my own room. I listen anyway. It's quiet.", END, NONE);
  n('e_mine_2a', "Hangers. Somebody's going along the rail.", END, NONE);
  X('e_livingroom_2', "You didn't hear anything, because there wasn't anything. That's all you say.", END, FAR);
  D('e_kitchen_2', "She's coming round. You've only got to be patient with her.", END, FAR);
  n('front2', "I open it. Nobody's stopping me. I shut it again.", END, NONE);

  /* going to bed: the last thing she does that evening */
  n('zf1', "There are four holes in the door where the bolt was.", [fr('Put the chair under the handle.', 'zf2f', { set: flag('bolted') }), co('Go to bed.', 'zf2c'), av('Lie down with my shoes on.', 'zf2a', { set: flag('shoes') })], on(NONE, { look: 'bolt' }));
  n('zf2f', "It holds if I kick it in tight. I kick it in tight.", 'n3', on(NONE, { look: 'chair' }));
  n('zf2c', "I shut the door. It's only shut.", 'n3', on(NONE, { look: 'bolt' }));
  n('zf2a', "I tie them. I tie them again.", 'n3', on(NONE, { look: 'bed' }));
  D('zc1', "Drink your tea. I'll leave the door open a bit, so we can hear you.", [co('"Thanks, Mom."', 'zc2c'), fr('Shut it after her. Put the bolt on.', 'zc2f', { set: flag('bolted') }), av('Lie down with my back to her.', 'zc2a')], SOFT);
  D('zc2c', "That's better. Isn't that better?", 'n3', SOFT);
  n('zc2f', "I hear her stop, outside. Then I hear her go.", 'n3', on(NONE, { look: 'bolt', sfx: 'bolt' }));
  n('zc2a', "She stands there for a bit. I can see her on the wall.", 'n3', on(NONE, { look: 'wall' }));
  n('za1', "The bolt's still on the door.", [av('Slide it across, slowly.', 'za2a', { set: flag('bolted') }), fr('Bang it across.', 'za2f', { set: flag('bolted') }), co('Leave it. It upsets Mom.', 'za2c')], on(NONE, { look: 'bolt' }));
  n('za2a', "It goes across without a sound. Dad's oiled it.", 'n3', on(NONE, { look: 'bolt' }));
  n('za2f', "The TV goes down. Nobody says anything. The TV goes back up.", 'n3', on(NONE, { look: 'bolt', sfx: 'bolt' }));
  n('za2c', "I leave it where it is. I lie on my side so I can see it.", 'n3', on(NONE, { look: 'bed' }));

  /* ================================================== 3. ten past two in the morning */
  n('n3', "I don't put the light out.", S => S.flags.bolted ? 'n3l' : 'n3o', on(BLACK, { set: S => { S.flags.night = KD.story.lean(S); to(3, 'mine')(S); }, before: 700 }));
  n('n3l', "It's ten past two. The handle goes down. It stays down for a while.", 'n3l2', on(NONE, { look: 'bolt', sfx: 'locked' }));
  n('n3l2', "It comes back up. I don't hear anybody walk away.", 'n3c', on(NONE, { look: 'bolt', before: 1200 }));
  n('n3o', "It's ten past two. My door's wide open. It wasn't.", 'n3o2', on(NONE, { look: 'hall' }));
  n('n3o2', "There's a cup on my desk. It's still warm. It isn't mine.", 'n3c', on(NONE, { look: 'desk', before: 700 }));
  n('n3c', "Somebody's talking, down the hallway. Somebody's telling them to keep it down.", END, NONE);

  n('s_lock3', "It's locked. I let go of the handle very slowly.", END, NONE);
  n('e_spare_3', "Mom's in there with him. I hold my breath.", END, on(NONE, { do: 'game', game: 'breath' }));
  n('br_all', "She comes out with her slippers in her hand. I'm in the bathroom with the light off by then.", 'e3', on(NONE, { sfx: 'latch' }));
  n('br_back', "I let go of the wall. I heard 'sheets'. I didn't want the rest of it.", 'e3', NONE);
  D('br_out', "What are you doing up? You'll wake your father.", 'e3', COLD);
  n('e3', "I wait until it's quiet.", night('e3f', 'e3c', 'e3a'), on(BLACK, { after: 500, set: flag('ear3') }));
  n('e3f', "She's gone to the kitchen. He's gone in with Dad. He's locked his door.", END, on(NONE, { look: 'spare' }));
  n('e3c', "They've both gone to the kitchen. He's left his door open.", END, on(NONE, { look: 'spare' }));
  n('e3a', "They've started again, lower. She's agreeing with him.", END, on(NONE, { look: 'spare' }));
  n('e_spare_3f', "The heater. There's nobody breathing in there.", END, NONE);
  n('e_spare_3x', "It's locked again. There's nothing to hear. He's in the living room, waiting up.", END, NONE);
  D('e_spare_3a', "I know. I know you didn't. I know.", END, FAR);

  /* her arm */
  n('marks1', "I pull my sleeve up. The marks have gone yellow. There are four on one side of my arm and one on the other.", 'marks2', { p: 'me', ex: 'down' });
  n('marks2', "I put my own hand over them. My hand's too small.", 'marks3', on(ME, { before: 600 }));
  n('marks3', "Mom told Dad I'd shut it in the car door. She told him that before I'd told her anything.", END, { p: 'me', ex: 'wide', set: flag('marks') });
  n('bathroom_mirror3b', "I pull my sleeve down.", END, ME);
  /* the month */
  n('march1', "Mom's filled the calendar in. Every Sunday says DINNER, ALL FOUR.", 'march2', on(NONE, { look: 'calendar' }));
  n('march2', "She's turned over and done the next one, and the one after that. She's done it up to March.", END, on(NONE, { look: 'calendar', set: flag('march') }));
  n('kitchen_calendar3b', "Dinner, all four.", END, NONE);
  /* f: Mom, up, and what she really thinks */
  D('kc1', "I'm only wiping down. Go back to bed.", [fr('"You washed my sheets."', 'kc2f', { when: S => S.flags.heard === 'all' }), fr('"You were awake."', 'kc2g', { when: S => S.flags.heard !== 'all' }), co('"Do you want a hand?"', 'kc2c'), av('"I wanted some water."', 'kc2a')], on(COLD, { set: flag('kc') }));
  D('kc2f', "And who else was going to? Who else do you think does it?", 'kc3f', on(COLD, { before: 1500, snap: 1 }));
  D('kc2g', "I'm always awake. Somebody has to be.", 'kc3f', on(COLD, { before: 1500, snap: 1 }));
  D('kc3f', "You went round this house all summer looking like that.", 'kc4f', COLD);
  D('kc4f', "I'm not saying it was your fault. I'm saying you know how men are.", 'kc5f', on(TIGHT, { after: 900 }));
  n('kc5f', "She's had that ready. She goes back to the counter.", END, on(TIGHT, { p: 'diane' }));
  D('kc2c', "I've got it. I've nearly got it.", 'kc3', TIGHT);
  D('kc2a', "Use the bathroom one. This one's not nice.", 'kc3', AWAY);
  n('kc3', "She's wiping the same place. The cloth's red. She looks at it and folds it over to a clean bit.", END, on(TIGHT, { p: 'diane' }));
  D('kc_ag', "Bed.", END, COLD);
  /* c: the two of them, being nice */
  X('nc1', "Can't sleep? Come and sit down.", [co('Sit down.', 'nc2c'), fr('"What are you talking about?"', 'nc2f'), av('"I only want some water."', 'nc2a')], on(SMIRK, { set: flag('nc') }));
  X('nc2c', "See? She's fine with me.", END, SMIRK);
  D('nc2f', "You. We worry about you.", END, SOFT);
  X('nc2a', "Get her a glass, Mom.", END, LOOK);
  D('nc_d', "Have something warm.", END, SOFT);
  X('nc_x', "We'll still be here.", END, SMIRK);
  /* the bag */
  n('bag1', "There's a trash bag behind her shoes. It's been tied and untied.", 'bag2', on(NONE, { look: 'wardrobe' }));
  n('bag2', "It's my old sheets. It's the T-shirt I had on. She told me she'd put them out with the trash.", 'bag3', on(NONE, { look: 'wardrobe' }));
  n('bag3', "She hasn't thrown them out. She hasn't told me she's got them.", [fr('Take the bag.', 'bag4f', { set: flag('sheets') }), co('Tie it up again.', 'bag4c'), av('Push it back with my foot.', 'bag4a')], on(NONE, { look: 'wardrobe', set: flag('bag') }));
  n('bag4f', "I put it in my case, right at the bottom.", END, NONE);
  n('bag4c', "I tie it the way she'd tied it. Two loops, both the same.", END, NONE);
  n('bag4a', "It goes back behind the shoes. One of the shoes falls over. I leave it.", END, NONE);
  n('theirs_wardrobe3b', "I know what was in there.", END, NONE);
  n('key1', "There's a key taped under the drawer. It says DALE on the tape. That's Mom's writing.", [fr('Take it.', 'key2f', { set: flag('key') }), co('Press the tape back down.', 'key2c'), av('Shut the drawer.', 'key2a')], on(NONE, { look: 'nightstand', set: flag('found') }));
  n('key2f', "She's had a key to his room all this time.", END, NONE);
  n('key2c', "It sticks if you hold it for a while.", END, NONE);
  n('key2a', "It rattles when the drawer goes in. I wait. Nobody comes.", END, NONE);
  n('key3', "The key's still under there.", [fr('Take it now.', 'key4f', { set: flag('key') }), av('Leave it.', 'key4a')], on(NONE, { look: 'nightstand' }));
  n('key4f', "It's a small key. I hold it so it can't hit anything.", END, NONE); n('key4a', "Not yet.", END, NONE);
  n('theirs_nightstand3b', "There's a bit of tape with DALE on it.", END, NONE);
  /* his room. f: she lets herself in. c: he's left it open */
  n('s_in', "I turn the key and hold the handle down. It's very warm in here.", END, NONE);
  n('s_inc', "He's left the lamp on. It's very warm in here.", END, NONE);
  n('phone1', "My phone's in the side pocket of his bag. It isn't broken. It turns on.", 'phone2', on(NONE, { look: 'bag' }));
  n('phone2', "That Sunday. Three calls to Mom. 1:12. 1:13. 1:13.", 'phone3', on(NONE, { look: 'bag' }));
  n('phone3', "The last one says 'answered, 4 seconds'.", END, on(NONE, { look: 'bag', before: 900, after: 700, set: flag('phone') }));
  n('phonec', "My phone's on top of his bag. It's been charged. That Sunday's been wiped off it.", [fr('Take it.', 'phonec_f', { set: flag('mine') }), co('Leave it where he put it.', 'phonec_c'), av('Turn it off.', 'phonec_a')], on(NONE, { look: 'bag', set: flag('phone') }));
  n('phonec_f', "He's changed the picture on the front. It's all four of us.", END, NONE); n('phonec_c', "He'll look, to see if I've moved it.", END, NONE); n('phonec_a', "The screen goes black. I wipe it on my sleeve.", END, NONE);
  n('spare_bag3b', "Socks. A roll of tape. A charger that fits my phone.", END, NONE);
  n('ring1', "His keys are on the dresser. One of them's the key to my room. I lost it in August.", 'ring2', on(NONE, { look: 'dresser' }));
  n('ring2', "I asked him if he'd seen it.", [fr('Take it off the ring.', 'ring3f', { set: flag('ring') }), co('Put them back how they were.', 'ring3c'), av('Put them down quietly.', 'ring3a')], on(NONE, { look: 'dresser', before: 700, set: flag('keys') }));
  n('ring3f', "It takes both thumbs. It leaves a gap.", END, NONE); n('ring3c', "They were in a line. I put them in a line.", END, NONE); n('ring3a', "They make a noise anyway.", END, NONE);
  n('spare_dresser3b', "Coins. A comb. Mom's folded his T-shirts.", END, NONE);
  n('spare_bed3', "That's my blanket he's got.", END, NONE); n('spare_window3', "One of the slats is bent, at his height. You can see the whole front step through it.", END, NONE);
  n('spare_boxes3', "They've been moved off the wall. That's the wall that's next to mine.", END, NONE); n('spare_floor3', "There's a track worn in the carpet, from the door to the window and back.", END, NONE); n('spare_heater3', "It's been on all day. Nobody's told him not to.", END, NONE);
  n('ca1', "Dale's in the doorway. I don't know how long he's been there.", 'ca2', on(LOOK, { p: 'dale', before: 900, sfx: 'creak', set: flag('caught') }));
  X('ca2', "Lose something?", [fr('"My phone."', 'ca3f'), co('"I was cold. It\'s warm in here."', 'ca3c'), av('Say nothing.', 'ca3a')], SMIRK);
  X('ca3f', "I was getting it fixed for you.", 'ca4', LOOK);
  X('ca3c', "You only had to ask.", 'ca4', LOOK);
  X('ca3a', "It's okay. I'm not mad.", 'ca4', LOOK);
  X('ca4', "Nobody in this house is going to throw me out. You know that, don't you?", [fr('Keep the phone in my hand.', 'ca5f', { set: flag('mine') }), co('Give him the phone.', 'ca5c'), av('Put it down on the bed.', 'ca5a')], on(FLAT, { before: 700 }));
  X('ca5f', "Sure. It's yours. Who are you going to call?", 'ca6', FLAT);
  X('ca5c', "Good. I'll have it back to you by the weekend.", 'ca6', SMIRK);
  X('ca5a', "That's it.", 'ca6', SMIRK);
  n('ca6', "He holds the door for me. I have to go under his arm.", END, on(NONE, { do: 'leave' }));

  /* the light goes */
  n('bl1', "The light goes out, all the way down the hallway. The dial's still buzzing.", END, on(NONE, { before: 500, sfx: 'dip', set: flag('dark') }));
  n('dial1', "It's warm. It won't stay where I put it.", END, on(NONE, { do: 'game', game: 'dial' }));
  n('dl_s', "It stays on. I stand there with my hand on it. Somebody behind me goes back into the living room.", END, NONE);
  n('dl_t', "I turn round. Dale's right there. He's got his hands in his pockets.", 'dl_t2', on(FLAT, { p: 'dale', before: 900 }));
  X('dl_t2', "You want to leave that alone.", 'dl_t3', FLAT);
  n('dl_t3', "I look at him until he goes in. It takes a long time.", END, on(FLAT, { p: 'dale' }));
  n('dl_d', "I let go of it. It's black all the way down. I walk with my hand on the wall.", END, NONE);
  n('hallway_stain3b', "I'm not touching that again.", END, NONE);

  /* f: Dale, up, with Dad */
  n('wf1', "Dale's behind the couch. Dad's in his chair with his eyes shut. The sound's still up.", S => S.flags.broke ? 'wf2' : 'wf2n', on(LOOK, { p: 'dale' }));
  X('wf2', "You've been in my room.", [fr('"You had my phone."', 'wf3f'), co('"I\'m sorry."', 'wf3c'), av('Look at Dad.', 'wf3a')], LOOK);
  X('wf2n', "Mom says you've been listening at doors.", [fr('"I heard you."', 'wf3n'), co('"I\'m sorry."', 'wf3c'), av('Look at Dad.', 'wf3a')], LOOK);
  X('wf3n', "You heard Mom and me having a talk.", 'wf4', LOOK);
  X('wf3f', "You left it lying around.", 'wf4', LOOK);
  X('wf3c', "I know you are.", 'wf4', SMIRK);
  n('wf3a', "Dad's hands are holding on to the arms of the chair. He isn't asleep.", 'wf4', on(LOOK, { p: 'dale' }));
  X('wf4', "What do you think's going to happen? You'll tell Mom? Mom knows. You'll tell Dad?", [fr('"Dad."', 'wf5f'), co('"I won\'t tell anybody."', 'wf5c'), av('Look at the floor.', 'wf5a')], on(FLAT, { before: 700 }));
  X('wf5f', "Go on. Dad, she's got something to say.", 'wf6', SMIRK);
  X('wf5c', "No. You won't. Will she, Dad?", 'wf6', SMIRK);
  X('wf5a', "Dad? You awake?", 'wf6', LOOK);
  G('wf6', "What time is it?", 'wf7', on(DOWN, { before: 1200 }));
  X('wf7', "There you go. Go to bed.", 'n4', LOOK);
  X('l_x3', "It's late.", END, LOOK);
  X('l_x3b', "You've got something on your mind. It'll keep.", END, SMIRK);
  G('g_ag3', "I'm asleep.", END, DOWN);
  /* c: they want it finished with */
  n('wc1', "There's a chair pulled out for me. Mom's put three cups on the table.", 'wc2', on(SOFT, { p: 'diane' }));
  D('wc2', "We've had a talk. We think it'd be nice if you two shook hands.", [fr('"What for?"', 'wc3f'), co('"Okay."', 'wc3c'), av('Look at the cups.', 'wc3a')], SOFT);
  D('wc3f', "So it's done with. So nobody has to keep thinking about it.", 'wc4', TIGHT);
  X('wc3c', "No hard feelings.", 'wc4', SMIRK);
  D('wc3a', "It's only a hand, honey.", 'wc4', SOFT);
  n('wc4', "He's holding it out across the table. He's got his sleeve rolled up.", [co('Shake it.', 'wc5c', { set: flag('shook') }), fr('Keep my hands under the table.', 'wc5f'), av('"I\'m going to bed."', 'wc5a')], on(SMIRK, { p: 'dale', before: 600 }));
  n('wc5c', "He doesn't let go when I do. Mom's smiling at both of us.", 'wc6c', on(SMIRK, { p: 'dale', after: 700 }));
  X('wc5f', "Suit yourself.", 'wc6f', FLAT);
  D('wc5a', "Tomorrow, then. First thing.", 'n4', TIGHT);
  D('wc6c', "There. That wasn't so bad.", 'n4', SOFT);
  D('wc6f', "After everything we've done to keep this quiet for you.", 'n4', COLD);
  /* a: he has been waiting for her to come out */
  n('wa1', "Dale's between me and my door.", 'wa2', on(LOOK, { p: 'dale', before: 900, sfx: 'creak' }));
  X('wa2', "It's only me.", [av('Look at my door.', 'wa3a'), fr('"Move."', 'wa3f'), co('"You made me jump."', 'wa3c')], LOOK);
  X('wa3a', "You don't come out of there much.", 'wa4', LOOK);
  X('wa3f', "It's a hallway.", 'wa4', SMIRK);
  X('wa3c', "I live here.", 'wa4', SMIRK);
  X('wa4', "I knock and you don't answer. I could take that the wrong way.", [fr('"You didn\'t knock."', 'wa5f'), co('"I was asleep."', 'wa5c'), av('Say nothing.', 'wa5a')], on(FLAT, { before: 700 }));
  X('wa5f', "Didn't I?", 'wa6', SMIRK);
  X('wa5c', "With the light on.", 'wa6', FLAT);
  X('wa5a', "There it is.", 'wa6', FLAT);
  X('wa6', "Relax. Nobody's touching you.", 'wa7', on(SMIRK, { before: 900 }));
  n('wa7', "He moves over about a foot. I go past with my back on the wall.", 'n4', on(SMIRK, { p: 'dale', set: flag('passed') }));

  n('e_front_3', "Wind. The chain's on, and it's knocking on the door.", END, NONE);
  n('e_bathroom_3', "Something's coming up the pipe. It stops when I lean on the door.", END, NONE);
  n('e_theirs_3', "It's empty. They're both up. I can hear the clock and something under the clock.", END, NONE);
  n('e_kitchen_3', "The tap's on. There's nobody at it. The light's off.", END, NONE);
  n('e_kitchen_3f', "She's scrubbing. She stops and counts something, and starts again.", END, NONE);
  X('e_kitchen_3c', "She'll do it. You ask her nicely and she'll do it.", END, FAR);
  n('e_livingroom_3', "The TV's all hiss. He's got it as loud as it goes.", END, NONE);
  n('front3', "The chain's on. It's got a padlock on it. It didn't have that at dinner.", END, on(NONE, { sfx: 'locked' }));

  /* ================================================== 4. the morning */
  n('n4', "I hear every hour until seven.", night('n4f', 'n4c', 'n4a'), on(BLACK, { set: to(4, 'mine'), before: 700 }));
  n('n4f', "Mom doesn't knock. I can hear them in the kitchen, and they stop when I stand up.", END, NONE);
  n('n4c', "All the doors are open except Dale's. Mom's singing in the kitchen.", END, NONE);
  n('n4a', "There's a tray on the floor outside my door. Every other door's shut.", END, NONE);

  n('time1', "The notebook's back. She's copied it all out again, neatly. The old page is folded inside the cover.", 'time2', on(NONE, { look: 'nightstand2' }));
  n('time1p', "The notebook's back. She's written the page out again from memory. There's another one folded inside the cover.", 'time2', on(NONE, { look: 'nightstand2' }));
  n('time2', "'1:10 shouting. 1:13 phone. 1:30 quiet. 5:00 sheets.'", 'time3', on(NONE, { look: 'nightstand2', before: 500, after: 700 }));
  n('time3', "She had the times. She's had them since that night.", [fr('Take it.', 'time4f', { set: flag('page') }), co('Fold it back up.', 'time4c'), av('Shut the cover on it.', 'time4a')], on(NONE, { look: 'nightstand2', set: flag('times') }));
  n('time4f', "I leave the notebook open, so she'll see it's gone.", END, NONE); n('time4c', "It only folds one way.", END, NONE); n('time4a', "It doesn't shut flat.", END, NONE);
  n('theirs_nightstand2d', "'1:30 quiet.'", END, NONE);
  n('pail1', "My old sheets are in the tub. She's washing them again. The water's still going round.", END, on(NONE, { look: 'tub', set: flag('pail') }));
  n('pail1s', "The tub's been bleached, and the cupboard's been turned out. She's been looking for the bag.", END, on(NONE, { look: 'tub', set: flag('pail') }));
  n('bathroom_tub4b', "It's filling up from underneath.", END, NONE);
  n('theirs_wardrobe4', "The bag's gone from behind her shoes. She's stood the shoe back up.", END, NONE);
  n('s_lock4', "Locked. The handle's soft.", END, NONE);
  n('e_spare_4', "There's nobody with him. He isn't on the phone.", 'e_spare_4b', NONE);
  X('e_spare_4b', "She gets confused. She's had a hard year.", 'e_spare_4c', FAR);
  X('e_spare_4c', "I'm just worried about her.", 'e_spare_4d', FAR);
  n('e_spare_4d', "He's practicing. He does it again, slower, and it's better.", END, on(NONE, { before: 600, set: flag('ear4') }));
  n('e_spare_4x', "He's stopped. I can hear him doing up his shirt.", END, NONE);
  /* Dad. He only says it if she hasn't spent the night making it easy for him */
  n('h1', "The TV's off. He's got the blanket up to his neck.", S => S.flags.night === 'complicity' ? 'hc2' : 'h2', { p: 'greg', ex: 'down' });
  G('h2', "You called me.", 'h3', on(LOOK, { before: 1500, after: 900 }));
  G('h3', "I heard you, through the wall. I said keep it down.", [fr('"And then what?"', 'h4f'), co('"You didn\'t know."', 'h4c'), av('Pull his blanket straight.', 'h4a')], on(DOWN, { before: 900, set: flag('dad', 'said') }));
  G('h4f', "Then I turned it up.", 'h5', on(DOWN, { before: 900 }));
  G('h4c', "I knew.", 'h5', on(LOOK, { before: 900 }));
  G('h4a', "It's fine. I'm warm.", 'h5', DOWN);
  G('h5', "Don't tell your mother I said.", END, AWAY);
  G('hc2', "Your mother says you two have sorted it out.", [co('"All sorted."', 'hc3c'), fr('"Sorted what out?"', 'hc3f'), av('Look at the set.', 'hc3a')], on(AWAY, { set: flag('dad') }));
  G('hc3c', "That's what I like to hear.", END, AWAY);
  G('hc3f', "I don't know, do I? I'm only pleased.", END, HARD);
  n('hc3a', "I can see him in it. He can see me. He looks at the carpet.", END, on(DOWN, { p: 'greg' }));
  G('g_ag4', "They'll be waiting on us.", END, DOWN);
  D('kd1f', "Your case is in the hallway. I thought you could do with a few days somewhere.", END, COLD);
  D('kd1c', "Not yet, honey. I want us all to come in together.", END, SOFT);
  D('kd1a', "I left you a tray. You didn't have to come out.", END, AWAY);
  D('kd_ag', "Ten minutes.", END, TIGHT);

  n('e_front_4', "Birds. Somebody's scraping their windshield.", END, NONE);
  n('e_bathroom_4', "It's dripping. It's never one drip at a time now.", END, NONE);
  n('e_theirs_4', "The clock's stopped.", END, NONE);
  n('e_kitchen_4', "She's putting out forks. She drops one, and she waits, and she picks it up.", END, NONE);
  n('e_livingroom_4', "Nothing. He's got the sound off.", END, NONE);
  n('front4', "The padlock's off. The key's in the door. I look at it for a while, and then I go and get my shoes.", END, on(NONE, { set: flag('shoes') }));
  n('front4c', "It's locked. Mom's got the key in her pocket. She says it's the draft.", END, on(NONE, { sfx: 'locked' }));

  /* ================================================== breakfast. Which one it is was settled before she opened the door */
  /* BREAK THE TABLE */
  n('b1', "They've laid me a place. The receiver's lying next to my plate.", 'b2', NONE);
  D('b2', "It's the clinic. I've said you're over it. She wants to hear it from you.", 'b3', COLD);
  D('b3', "You tell her it was a mix-up.", 'b4', on(COLD, { before: 700 }));
  X('b4', "Then we can all get on.", 'b5', FLAT);
  n('b5', '"No," I say.', S => proof(S, 0), on(FLAT, { p: 'dale', before: 900 }));
  const PROOF = ['kept', 'page', 'mine', 'sheets', 'ring'], proof = (S, i) => { while (i < PROOF.length && !S.flags[PROOF[i]]) i++; return i < PROOF.length ? 'b_' + PROOF[i] : 'b6'; };
  n('b_kept', '"You bought new sheets at two minutes past nine," I say. "I hadn\'t told you yet."', S => proof(S, 1), on(TIGHT, { p: 'diane' }));
  n('b_page', '"This is your writing. It\'s got the times on it."', S => proof(S, 2), on(COLD, { p: 'diane' }));
  n('b_mine', '"This is my phone. I rang you three times. You picked up."', S => proof(S, 3), on(COLD, { p: 'diane', before: 500 }));
  n('b_sheets', '"And I\'ve got the bag."', S => proof(S, 4), on(TIGHT, { p: 'diane' }));
  n('b_ring', '"He had the key to my room, Dad. He\'s had it since August."', 'b6', { p: 'greg', ex: 'down' });
  X('b6', "She gets confused. She's had a hard", 'b7', on(LOOK, { cut: true }));
  n('b7', '"You came into my room and I said no. I kept saying it. You raped me."', 'b8', on(FLAT, { p: 'dale', before: 1200, after: 1300 }));
  D('b8', "Lower your voice.", 'b9', on(COLD, { before: 900 }));
  n('b9', '"No."', 'b10', on(COLD, { p: 'diane' }));
  D('b10', "Tell her, Greg. Tell her she's got it wrong.", S => S.flags.said ? 'b11s' : 'b11', on(TIGHT, { after: 900 }));
  G('b11s', "I heard her. I told her to keep it down.", 'b12', on(LOOK, { before: 1800, after: 1000 }));
  G('b11', "Can we just have breakfast?", 'b12', on(DOWN, { before: 1500 }));
  n('b12', "Dale puts his hand out for the phone.", 'b13', on(FLAT, { p: 'dale', before: 600 }));
  n('b13', "I get both hands under the table and I turn it over.", 'b14', { p: null, before: 900, after: 1300, sfx: 'crash', shake: 1 });
  n('b14', "I've still got the receiver. She's still there. She asks me if I'm safe where I am.", 'b15', { p: null, black: true, before: 900 });
  n('b15', '"No," I say. "Can you stay on the line?"', END, { p: null, black: true, before: 900, after: 1200, do: 'card' });

  /* WALK OUT */
  n('w1', "They've laid me a place. I don't sit down in it.", 'w2', NONE);
  D('w2', "I've got the clinic on the phone. You only have to say you're over it.", 'w3', SOFT);
  n('w3', "I've got my coat on.", 'w4', on(TIGHT, { p: 'diane', before: 600 }));
  D('w4', "Where are you going? Don't make a scene. Sit down.", 'w5', COLD);
  X('w5', "Let her go. She'll be back by lunch.", 'w6', SMIRK);
  n('w6', "Nobody gets up.", END, { p: null, before: 700, do: 'leave', set: flag('out') });
  n('w7', "I'd never unpacked, not really. It's all here.", 'w8', { p: null, look: 'front' });
  n('w7s', "I've got my shoes on. I had them on before it was light.", 'w8', { p: null, look: 'front' });
  n('w7n', "I haven't got anything with me. I look at the coats, and I go anyway.", 'w8', { p: null, look: 'front' });
  G('w8', "Take a hat. It's cold out.", 'w9', on(FAR, { before: 900 }));
  n('w9', "I leave the door open.", S => S.flags.number ? 'w10' : 'w10n', { p: null, view: 'out', before: 700, after: 1300, sfx: 'door' });
  n('w10', "I know the number. There's a phone at the gas station, and it's open.", END, { p: null, view: 'out', before: 900, after: 1300, do: 'card' });
  n('w10n', "I don't know where I'm going. I can walk a long way before lunch.", END, { p: null, view: 'out', before: 900, after: 1300, do: 'card' });

  /* KEEP THE PEACE */
  D('p_1', "Here we are. All four of us.", 'p_1b', SOFT);
  D('p_1b', "It's the clinic. She only wants to hear you're all right. Then it's finished with.", 'p_1c', SOFT);
  n('p_1c', "She holds it up to my ear for me.", 'p_1d', on(SOFT, { p: 'diane', before: 600 }));
  n('p_1d', '"I\'m fine," I say. "It was a mix-up."', 'p_2', NONE);
  D('p_2', "Thank you. That wasn't hard.", 'p_3', on(SOFT, { v: 'flat', before: 1200, after: 900, set: flag('sorry') }));
  G('p_3', "Can somebody pass the salt?", 'p_4', DOWN);
  X('p_4', "There. Nothing to it.", 'p_5', on(SMIRK, { before: 900, after: 1300 }));
  n('p_5', "I try to get up. My arm's stuck to the table. Mom's arm is stuck to mine.", 'p_6', { p: null, after: 1300 });
  n('p_6', "Nobody mentions it.", 'p_7', { p: null, after: 1100 });
  n('p_7', "In the evening we watch the game. There isn't a game. Dad's got it turned right up.", 'p_8', { p: null, view: 'livingroom', before: 800 });
  n('p_8', "The TV goes black, and I can see myself in it.", 'p_9', { p: 'me', ex: 'neutral', view: 'livingroom', before: 900, after: 1600 });
  D('p_9', "You're quiet. Are you all right?", 'p_10', on(FAR, { view: 'livingroom', before: 1200 }));
  n('p_10', '"Fine," I say.', END, { p: null, view: 'livingroom', before: 1200, after: 1600, do: 'card' });

  KD.lines = N;
})();
