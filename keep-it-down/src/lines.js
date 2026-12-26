/* KEEP IT DOWN :: lines.js
   Every line. A node: who, text, next | choices. next is an id, null, or a function of the state.
   ex: the face. p: whose face is up (kept from the line before unless given; null = nobody, look at the room). off: heard, not seen.
   before / after: dead air in ms, ahead of the line and once it is out. cut: the next voice comes in over the end of it.
   set(S), t, spend: what changes when the line starts. do / to: something other than a line comes next.
   A choice: label, next, t, spend, set(S), when(S). fr pushes, co smooths it over, av gets out of it, pl is only a choice. */
(function () {
  const KD = globalThis.KD, N = {};
  const add = (who, id, text, next, o) => { if (N[id]) throw new Error('two lines called ' + id); const n = Object.assign({ who, text }, Array.isArray(next) ? { choices: next } : { next }, o); N[id] = n; return n; };
  const n = (...a) => add('', ...a), D = (...a) => add('diane', ...a), G = (...a) => add('greg', ...a), X = (...a) => add('dale', ...a);
  const pick = k => (label, next, o) => Object.assign({ label, next }, k ? { t: { [k]: 1 } } : 0, o), fr = pick('friction'), co = pick('complicity'), av = pick('avoidance'), pl = pick('');
  const flag = (...l) => S => { for (const f of l) S.flags[f] = 1; }, put = o => S => { Object.assign(S.flags, o); }, more = (k, f) => S => { S.flags[k] = (S.flags[k] || 0) + 1; if (f) S.flags[f] = 1; };
  const END = null, SOFT = { ex: 'soft' }, AWAY = { ex: 'away' }, TIGHT = { ex: 'tight' }, COLD = { ex: 'cold' }, DOWN = { ex: 'down' }, SMIRK = { ex: 'smirk' }, LOOK = { ex: 'look' }, EVEN = { ex: 'neutral' }, NONE = { p: null }, FAR = { p: null, off: true }, HALL = { do: 'leave' }, ME = { p: 'me', ex: 'neutral' };
  const on = (...l) => Object.assign({}, ...l), small = (id, text, o) => n(id, text, END, on({ p: null, spend: .125 }, o));

  /* ------------------------------------------------------------- coming in */
  n('o1', "It's been nine days. Today I went out.", 'o2', { p: null, black: true });
  n('o2', "I let two buses go by. Then I came back.", 'o3', { black: true });
  D('o3', "Is that you?", [co('"It\'s me."', 'o4c'), fr('"Who else would it be?"', 'o4f'), av('Don\'t answer.', 'o4a', { set: flag('hid') })], FAR);
  D('o4c', "Shoes off, please. I've just done the floor.", 'o5c', FAR);
  n('o5c', "I take them off. I carry them, so nobody trips.", 'o6', NONE);
  D('o4f', "Nobody. I was only asking.", 'o5f', FAR);
  n('o5f', "In the front room the TV goes down. After a bit it goes up again.", 'o6', NONE);
  n('o4a', "The tap stops.", 'o5a', on(NONE, { after: 700 }));
  D('o5a', "Dale? Was that you?", 'o5b', FAR);
  X('o5b', "Not me, Di. All present.", 'o6', FAR);
  n('o6', "My door's open. I shut it when I left.", END, { p: null, look: 'mine' });

  /* --------------------------------------------- Diane, alone in the kitchen */
  D('k1', "There you are. You went out.", 'k2', on(SOFT, { spend: 1, set: flag('talked') }));
  D('k1h', "It was you. Why didn't you say?", 'k2', on(AWAY, { spend: 1, set: flag('talked') }));
  D('k2', "How was it?", [co('"Fine. Cold."', 'k2c'), fr('"I got as far as the bus stop."', 'k2f'), av('Shrug.', 'k2a')], SOFT);
  D('k2c', "See? I said you'd feel better.", 'k3c', SOFT);
  D('k2f', "Well. The buses are hopeless on a Thursday.", 'k2f2', AWAY);
  n('k2f2', "She's got the next thing ready before I've shut my mouth.", 'k3f', SOFT);
  D('k2a', "You don't have to tell me.", 'k2a2', AWAY);
  n('k2a2', "She leaves a gap, in case. Then she runs the tap.", 'k3a', on(AWAY, { sfx: 'tap' }));

  D('k3c', "I called your work. I said flu. So if anybody asks.", [co('"Flu. Okay."', 'k4c'), fr('"Who\'s going to ask?"', 'k4d')], SOFT);
  D('k4c', "Since last Tuesday. With a temperature.", 'k4c2', SOFT);
  n('k4c2', "We go through it twice. By the second time I don't have to think.", 'k5c', SOFT);
  D('k4d', "People ask, honey.", 'k4d2', AWAY);
  n('k4d2', "She's looking at the wall. The front room's on the other side of it.", 'k5f', AWAY);

  D('k3f', "I called your work for you. I said you had the flu.", [fr('"I don\'t have the flu."', 'k4f'), co('"Okay. Thanks."', 'k4t')], SOFT);
  D('k4f', "I know you don't. What did you want me to say?", [fr('"What he did."', 'k4g'), co('"Nothing. It\'s fine."', 'k4h')], EVEN);
  n('k4g', "She turns the tap on, all the way. She holds a clean plate under it.", 'k4g2', on(AWAY, { sfx: 'tap', after: 700 }));
  D('k4g2', "They'd only ask questions.", 'k5f', AWAY);
  D('k4h', "Well, then.", 'k5c', SOFT);
  D('k4t', "Nobody needs to know your business.", 'k4t2', SOFT);
  n('k4t2', "She's written it down by the phone, so we both say the same thing.", 'k5c', SOFT);

  D('k3a', "I called your work. You were asleep.", [av('Say nothing.', 'k4a'), fr('"I was standing behind you."', 'k4b')], AWAY);
  D('k4a', "I said flu. They were very nice about it.", 'k5a', AWAY);
  D('k4b', "Then you heard how nice I was about you.", 'k5f', EVEN);

  D('k5c', "I do believe you. You know that, don't you?", 'k5c2', on(SOFT, { set: flag('believed') }));
  n('k5c2', "She's got hold of my hand. She looked at the door first.", [co('"I know."', 'k6c'), fr('"Have you said that to Dad?"', 'k6d')], SOFT);
  D('k6c', "Good. Then we don't have to keep going over it.", 'k7c', SOFT);
  D('k6d', "I'm waiting for a good moment.", 'k6d2', AWAY);
  n('k6d2', "Somebody scores. We both wait for the noise to finish.", 'k7c', AWAY);
  D('k7c', "Go and put your head in. Say hello. You don't have to sit down.", [co('"All right."', 'k8c'), fr('"No."', 'k8f'), av('"I\'ve got a headache."', 'k8a')], SOFT);
  D('k8c', "Thank you. It's easier when everyone's normal.", END, on(SOFT, { set: flag('promised') }));
  D('k8f', "It's one word. I don't ask you for much.", 'k8f2', on(EVEN, { set: flag('refused') }));
  n('k8f2', "She picks up the peeler. She does one she's already done.", END, NONE);
  D('k8a', "Have you? Then I'll tell them you're lying down.", 'k8a2', on(AWAY, { set: flag('headache') }));
  n('k8a2', "She's halfway to the door before she remembers to feel my forehead.", END, SOFT);

  D('k5f', "He's lost the house. He's lost Karen. Where's he meant to go?", [fr('"Anywhere."', 'k6f'), co('"I\'m not saying throw him out."', 'k6g'), av('Look at the calendar.', 'k6h')], EVEN);
  D('k6f', "Don't. He's been good to this family. He paid for the boiler.", 'k6f2', on(EVEN, { set: flag('diane_snapped'), after: 700 }));
  n('k6f2', "She says sorry straight after. She says it toward the front room.", 'k7f', AWAY);
  D('k7f', "Just keep out of his way till dinner. Can you do that for me?", [co('"Yes."', 'k8y'), fr('"I live here."', 'k8z')], AWAY);
  D('k8y', "I know it isn't fair. I know that.", 'k8y2', on(SOFT, { set: flag('promised') }));
  n('k8y2', "She waits for me to say it's fine. I say it's fine.", END, SOFT);
  D('k8z', "So does he, for now.", END, on(EVEN, { set: flag('refused') }));
  D('k6g', "I know you're not. You're not that kind of person.", 'k6g2', SOFT);
  D('k6g2', "And I do believe you.", 'k6g3', on(SOFT, { set: flag('believed'), before: 700 }));
  n('k6g3', "Then she asks if I've seen the big colander.", END, SOFT);
  n('k6h', "She sees me looking. She straightens it on its nail.", 'k6h2', on(NONE, { look: 'calendar' }));
  D('k6h2', "I don't know what you want me to do, honey.", END, AWAY);

  D('k5a', "You're very quiet.", [av('Stay quiet.', 'k6q'), co('"Just tired."', 'k6t'), fr('"I\'m waiting for you to say it."', 'k6w')], AWAY);
  n('k6q', "She hums over the top of it. It's a tune from an ad.", 'k6q2', AWAY);
  D('k6q2', "Well. These won't peel themselves.", END, on(AWAY, { set: flag('unsaid') }));
  D('k6t', "Go and lie down. I'll keep them off you till dinner.", 'k6t2', on(SOFT, { set: flag('headache') }));
  n('k6t2', "She goes red. She asks if I want tea.", END, SOFT);
  D('k6w', "Say what?", 'k6w2', EVEN);
  n('k6w2', "She's still drying the same cup. I let her get to the end of it.", 'k6w3', EVEN);
  D('k6w3', "Not today. I've got a houseful.", END, on(AWAY, { set: flag('refused') }));

  D('k_ag', "They're only watching the game. They won't bite.", END, SOFT);
  D('k_ag_met', "There. You've said hello. It wasn't so bad, was it?", END, SOFT);
  D('k_ag_head', "I've told them you're lying down. So you'd better lie down.", END, AWAY);
  D('k_ag_no', "I'm not cross. I'm just getting on.", END, AWAY);

  /* he has come in here after the TV went off */
  X('kx1', "There she is. Your mom was just telling me you went out.", 'kx2', on(LOOK, { spend: 1, set: flag('kx') }));
  n('kx2', "The tap was running when I came in. Nobody was telling anybody anything.", [fr('"Can I talk to Mom?"', 'kx3f'), co('"Only for some air."', 'kx3c'), av('Look at Mom.', 'kx3a')], { p: 'diane', ex: 'away' });
  X('kx3f', "Course you can. Pretend I'm not here.", 'kx4f', SMIRK);
  n('kx4f', "He gets himself a glass down. He goes straight to the right cupboard.", 'kx5f', NONE);
  D('kx5f', "What is it, honey?", 'kx6f', AWAY);
  n('kx6f', "I say it'll keep. She says good, a bit too fast.", END, AWAY);
  X('kx3c', "Good for you. Get some color back.", 'kx4c', SMIRK);
  D('kx4c', "That's what I said. Isn't that what I said?", END, SOFT);
  n('kx3a', "She checks the oven. She checks it again.", 'kx4a', { p: 'diane', ex: 'away' });
  X('kx4a', "Your girl's gone shy on me, Di.", 'kx5a', SMIRK);
  D('kx5a', "She's always been shy.", 'kx6a', AWAY);
  n('kx6a', "Nobody's ever said that about me before.", END, AWAY);
  D('kx_d', "We'll have a proper talk later. When it's quieter.", END, AWAY);
  X('kx_x', "Somebody turned my game off.", END, SMIRK);

  small('k_fridge', "She's moved my things down a shelf. She's written my name on what's left, so there's no confusion.");
  small('k_cal', "I had the dentist on the tenth. She's moved it to January. She called them before she came in to see how I was.");
  small('k_sink', "She's asked me to use the plastic cup. She says I keep dropping things. I dropped one.");
  small('k_food', "My plate from last night, with another plate on top. She told them I'd already eaten.");
  small('k_table', "She's put me at the end by the door. She said it was so I could get up if I needed to.");

  /* ----------------------------------------------- the front room, both of them */
  X('l1', "Here she is. We thought you'd moved out.", 'l2', on(LOOK, { spend: 1, set: flag('met') }));
  X('l1p', "Your mom said you'd be in. She said to be nice.", 'l2', on(LOOK, { spend: 1, set: flag('met') }));
  X('l1h', "How's the head? Your mom says it's one of your heads.", 'l2', on(LOOK, { spend: 1, set: flag('met') }));
  X('l1r', "Diane says you're not talking to us.", 'l2', on(LOOK, { spend: 1, set: flag('met') }));
  n('l2', "He pats the couch. Dad looks at how much room there is, then back at the game.", [co('Sit down.', 'ls1'), av('Stay where I am.', 'lt1'), fr('"That\'s my chair you\'re in."', 'lc1'), av('Walk out.', 'lw1')], NONE);

  n('ls1', "I sit. I keep my keys in my hand. Nobody mentions the keys.", 'ls2', NONE);
  G('ls2', "There you go.", 'ls3', AWAY);
  X('ls3', "So what do you do in there all day?", [co('"I\'ve been ill."', 'ls4c'), fr('"I keep the door shut."', 'ls4f'), av('Watch the game.', 'ls4a')], LOOK);
  X('ls4c', "That's right. Flu, your mom said.", 'ls5c', SMIRK);
  G('ls5c', "There's a lot of it about.", 'ls6c', AWAY);
  n('ls6c', "Dale moves up to give me more room. It isn't more room.", END, NONE);
  X('ls4f', "Whoa. I was only asking.", 'ls5f', SMIRK);
  G('ls5f', "He was only asking.", 'ls6f', DOWN);
  n('ls6f', "I get up. Dale puts his feet where I was.", END, on(NONE, { set: flag('dale_cornered') }));
  n('ls4a', "Dad says, \"Oh, come on!\" It's the loudest he's been all week. He's talking to the referee.", 'ls5a', { p: 'greg', ex: 'away' });
  n('ls5a', "I stay for one more commercial, so nobody can say I walked out.", END, on(NONE, { set: flag('greg_tuned_out') }));

  G('lt1', "You're in front of the TV.", 'lt2', AWAY);
  n('lt2', "I'm not. I'm next to it.", [fr('Turn it off.', 'lv1'), fr('"Dad. Can I talk to you?"', 'lt3f'), co('Move over a bit.', 'lt3c')], AWAY);
  G('lt3f', "After the game.", 'lt4f', AWAY);
  X('lt4f', "Go on, Greg. Talk to her. I don't mind.", 'lt5f', SMIRK);
  G('lt5f', "It'll keep.", 'lt6f', on(DOWN, { set: flag('greg_tuned_out') }));
  n('lt6f', "It's last Sunday's game. He's already seen it.", END, NONE);
  X('lt3c', "Bit more. Bit more. There.", 'lt4c', SMIRK);
  n('lt4c', "I stop where he says. Dad leans the other way to see round me.", 'lt5c', { p: 'greg', ex: 'away' });
  G('lt5c', "Thanks.", END, AWAY);

  X('lc1', "This one?", 'lc2', on(LOOK, { after: 700 }));
  G('lc2', "Does it matter who sits where?", [fr('"It does to me."', 'lc3f'), co('"No. Forget it."', 'lc3c'), av('Wait for him to get up.', 'lc3a')], DOWN);
  X('lc3f', "No, she's right, Greg. House rules.", 'lc4f', on(SMIRK, { set: flag('dale_cornered') }));
  n('lc4f', "He gets up. He takes his time about it. He leaves his glass on the arm.", 'lc5f', { p: 'greg', ex: 'down', set: put({ chair: 1, dale_at: 'spare' }) });
  n('lc5f', "Down the hall his door shuts.", 'g1c', on(NONE, { sfx: 'door' }));
  X('lc3c', "You sure? I can move. Greg, tell her I can move.", 'lc4c', SMIRK);
  G('lc4c', "She said forget it.", 'lc5c', AWAY);
  n('lc5c', "He's never been so quick to take my word for something.", END, NONE);
  n('lc3a', "Nobody gets up. The commercials come on, and that settles it.", 'lc4a', { p: 'dale', ex: 'look', after: 600 });
  G('lc4a', "See if your mother needs anything.", END, on(AWAY, { set: flag('greg_tuned_out') }));

  X('lw1', "Was it something I said?", 'lw2', on(SMIRK, { set: flag('walked') }));
  n('lw2', "Dad laughs. It's only a small one. I'm not meant to have heard it.", END, on(NONE, HALL));

  n('lv1', "I turn it off at the wall. I can hear the fridge from here.", 'lv2', { p: 'greg', ex: 'down', sfx: 'tvoff', set: flag('tv_off') });
  X('lv2', "We were watching that.", 'lv3', on(LOOK, { before: 900 }));
  G('lv3', "Put it back on.", [fr('"No."', 'lv4f', { set: flag('tv_did') }), co('Put it back on.', 'lv4c', { set: put({ tv_off: 0 }) })], DOWN);
  X('lv4f', "It's all right, Greg. I'll see if Diane needs a hand.", 'lv5f', on(SMIRK, { set: flag('dale_cornered') }));
  n('lv5f', "The kitchen door closes behind him, nearly all the way.", 'g1v', on(NONE, { sfx: 'ajar', set: put({ dale_at: 'kitchen' }) }));
  n('lv4c', "It comes back in the middle of somebody shouting.", 'lv5c', { p: 'greg', ex: 'away', sfx: 'tvon' });
  X('lv5c', "Good girl.", 'lv6c', on(SMIRK, { before: 600 }));
  n('lv6c', "Dad turns it up two, so there won't be any more of that.", END, { p: 'greg', ex: 'away' });

  /* Dad, on his own */
  G('g1c', "He's a guest.", 'g1', on(DOWN, { spend: .5, set: flag('greg_alone') }));
  G('g1v', "You shouldn't have done that.", 'g1', on(DOWN, { spend: .5, set: flag('greg_alone') }));
  n('g1', "He's waiting for me to go as well.", [fr('"Did you put that bolt on?"', 'g2b', { when: S => S.flags.bolt_seen }), fr('"He came into my room, Dad."', 'g2f'), av('Sit with him.', 'g2a'), co('"Sorry."', 'g2c')], DOWN);
  G('g2b', "It's only a bolt.", 'g3b', DOWN);
  n('g3b', "He wipes his hands down his slacks. There's nothing on them.", [fr('"So you believe me."', 'g4f'), co('"Thank you."', 'g4c')], DOWN);
  G('g4f', "I didn't say that.", 'g5f', on(DOWN, { set: flag('greg_bolt') }));
  n('g5f', "He listens for a second, to see if anyone else heard me.", END, AWAY);
  G('g4c', "Don't tell your mother.", 'g5c', on(AWAY, { set: flag('greg_bolt') }));
  n('g5c', "There's sawdust on his cuff. She does the washing. She'll know by tomorrow.", END, NONE);
  G('g2f', "I know what you told your mother.", 'g3f', DOWN);
  n('g3f', "He waits, in case it's got better since.", 'g4g', DOWN);
  G('g4g', "He's going next week.", 'g5g', AWAY);
  n('g5g', "It was next week last week.", END, on(NONE, { set: flag('greg_tuned_out') }));
  n('g2a', "We sit there. After a while he moves the remote so it's between us.", 'g3a', NONE);
  G('g3a', "Good game, that.", END, on(AWAY, { set: flag('greg_tuned_out') }));
  G('g2c', "Say it to him, not me.", 'g3c', AWAY);
  n('g3c', "I say I will. He nods for quite a long time.", END, on(AWAY, { set: flag('promised') }));

  X('l_x2', "Grab us a beer if you're going that way.", [co('Get it for him.', 'lb1c', { set: flag('fetched') }), fr('"Get it yourself."', 'lb1f'), av('Don\'t hear him.', 'lb1a')], on(AWAY, { spend: .25, set: flag('beer') }));
  n('lb1c', "I'm back with it before I've thought about it. I've wiped the top.", 'lb2c', NONE);
  X('lb2c', "See, Greg? You just have to ask her nicely.", END, SMIRK);
  X('lb1f', "Easy. I'm company.", 'lb2f', SMIRK);
  G('lb2f', "I'll get it.", END, on(DOWN, { set: flag('dale_cornered') }));
  X('lb1a', "Greg. Is she all right?", 'lb2a', LOOK);
  G('lb2a', "She's fine. She's daydreaming.", END, on(AWAY, { set: flag('greg_tuned_out') }));
  X('l_x3', "Up and down, up and down.", END, LOOK);
  G('l_g2', "How long till dinner?", 'l_g3', AWAY);
  n('l_g3', "It's ten past three.", END, NONE);
  G('l_g4', "I'll talk to you later. I said I would.", END, DOWN);
  n('l_tv', "It used to go off when somebody had something to say. Now it's on when I get up.", [fr('Turn it off.', 'lv1'), av('Leave it.', 'l_tv_a')], on(NONE, { spend: .125, set: flag('tv_seen') }));
  n('l_tv_a', "I pick a bit of fluff off the carpet, so there's a reason I came over.", END, NONE);
  small('l_tv_on', "The volume's on forty. Mom's asked him about it. He said it's the actors.");
  small('l_tv_off', "Nobody's touched it. Dad's looking at the photos instead. He's looking at them quite hard.");
  small('l_window', "The neighbors waved this morning. Dale waved back. Mom's told them he's family.");
  small('l_photos', "She's put last Christmas at the front, the one with him in it. She asked if it bothered me. She'd already dusted it.");
  small('l_couch', "There's a new cushion over the burn. Dad said it could have been anyone. Three of us don't smoke.");

  /* ------------------------------------------------------------- bathroom */
  n('m1', "\"You look all right.\" Dad said that on the first morning.", 'm2', on(ME, { spend: 1, set: flag('mirror') }));
  n('m2', "I hadn't told him anything yet.", [co('Wash my face.', 'm3c'), fr('Say it out loud.', 'm3f'), av('Turn round.', 'm3a')], ME);
  n('m3c', "She'll ask if I did. Now I don't have to lie about it.", 'm4c', { p: 'me', ex: 'down', sfx: 'tap' });
  n('m4c', "I practice \"I'm fine, thanks\" until my eyebrows stay still.", END, ME);
  n('m3f', "I say what he did, at a normal volume. It takes one sentence.", 'm4f', on(ME, { after: 900, set: flag('said_it') }));
  n('m4f', "The TV goes quiet. It's only the commercial.", END, ME);
  n('m3a', "I brush my teeth facing the door. I've done it that way since.", 'm4a', NONE);
  n('m4a', "Mom's moved the toothpaste to that side for me. She didn't ask why.", END, NONE);
  small('m_again', "I've already done this. I check anyway.", { p: 'me', ex: 'down' });
  small('b_drain', "It's slow. Mom says it's my hair. It's grey, what's in there.");
  small('b_tub', "She's asked me to keep it to five minutes, because of the hot water. Dale has baths.");
  small('b_towels', "She's given him the good blue ones. She said I could have my pick of the rest.");
  n('b_latch', "It only catches if you lift the door. Mom says that's why we've always knocked.", [av('Lift it. Latch it.', 'b_latch2', { set: flag('latched') }), co('Leave it.', 'b_latch3')], NONE);
  n('b_latch2', "I lift it with both hands so it doesn't scrape.", END, on(NONE, { sfx: 'latch', spend: .25 }));
  n('b_latch3', "If it's shut somebody'll want to know why.", END, on(NONE, { spend: .25, set: flag('knocked') }));
  small('b_latch4', "I've put a bit of card in it, so it doesn't rattle. Mom's taken it out twice.");
  D('bk1', "Are you all right in there?", [co('"I\'m fine."', 'bk2c'), fr('"I\'m having a wash."', 'bk2f'), av('Run the tap.', 'bk2a')], on(FAR, { spend: .5, before: 700, set: put({ latched: 0, knocked: 1 }) }));
  D('bk2c', "Only you've been a while.", 'bk3c', FAR);
  n('bk3c', "I've been about a minute. I flush, so it adds up.", END, on(NONE, { sfx: 'tap' }));
  D('bk2f', "With the door locked?", 'bk3f', FAR);
  n('bk3f', "I can hear her telling them I'm having a wash.", END, NONE);
  n('bk2a', "She waits till I turn it off. Then she asks again.", 'bk3a', on(NONE, { sfx: 'tap' }));
  n('bk3a', "I turn it back on.", END, on(NONE, { sfx: 'tap' }));
  n('bq1', "Somebody walks up to the door and stops. I look at the latch until they go.", END, on(NONE, { spend: .5, sfx: 'step', set: put({ latched: 0, knocked: 1 }) }));

  /* -------------------------------------------------------------- my room */
  n('r1', "There's sawdust by the door. Somebody's brushed it behind the chair.", 'r2', on(NONE, { look: 'bolt' }));
  n('r2', "There's a bolt on the inside of my door. Nobody's said a word about it.", END, on(NONE, { look: 'bolt', set: flag('bolt_seen') }));
  n('r_bolt', "It goes across with two fingers. The screws are longer than they need to be.", [av('Bolt it.', 'r_on', { set: put({ bolt: 1, bolted: 1 }) }), co('Leave it.', 'r_off')], on(NONE, { look: 'bolt' }));
  n('r_on', "It doesn't make any noise. He's oiled it.", END, on(NONE, { sfx: 'bolt', look: 'bolt' }));
  n('r_off', "She'd hear. She'd be hurt.", END, on(NONE, { spend: .25 }));
  n('r_undo', "I slide it back. I do it slowly, so nobody asks what the noise was.", END, on(NONE, { sfx: 'bolt', look: 'bolt', set: put({ bolt: 0 }) }));
  n('r_sit', "I sit with my back to it. I can feel the front room through the floor.", END, on(NONE, { spend: .5 }));
  small('r_chair', "The floor's scraped from here to the door. Dad's asked me to lift the chair at night, not drag it.");
  small('r_wall', "My old posters left marks. Mom was going to paint over them. She says it's nice to have it all back how it was.");
  small('r_case', "I never unpacked. It was only for a few weeks. Mom's stopped saying weeks.");
  n('r_bed', "She moved my bed to the other wall the first weekend. She said I'd get more light.", [av('Lie down.', 'z1', { set: flag('slept') }), pl('Not yet.', 'r_bed2')], on(NONE, { look: 'bed' }));
  n('r_bed2', "I sit on the edge. That doesn't count.", END, on(NONE, { spend: .125 }));
  n('r_closet', "That's his sleeve in the door. Four of his shirts are in here. Mom said it was only till he got a rail.", [fr('Put them in the hall.', 'r_cl_f', { set: flag('shirts') }), co('Make room for them.', 'r_cl_c')], on(NONE, { look: 'closet', spend: .25, set: flag('closet') }));
  n('r_cl_f', "I put them down outside his door. They're warm from the pipe.", END, NONE);
  n('r_cl_c', "I push mine up to the end. I've been doing that all week, an inch at a time.", END, NONE);
  small('r_cl2', "I shut it on his sleeve. I open it and tuck the sleeve in.");
  small('r_cl3', "There's a gap where they were. I spread mine out.");
  n('r_desk', "Eleven messages from work. They all say get well soon.", [co('"Thanks! Nearly better!"', 'r_dk_c'), fr('"I don\'t have the flu."', 'r_dk_f', { set: flag('told_work') }), av('Shut the lid.', 'r_dk_a')], on(NONE, { look: 'desk', spend: .25, set: flag('desk') }));
  n('r_dk_c', "Somebody sends back a picture of soup.", END, NONE);
  n('r_dk_f', "Somebody's typing. Then they aren't. Then they are.", END, NONE);
  n('r_dk_a', "It lights up round the edges when another one comes.", END, NONE);
  small('r_dk2', "I've got a meeting on Monday. Mom's told them I haven't.");
  small('r_win', "It's been painted shut since the summer. Dad says that's two jobs he owes me. He won't say what the other one was.");

  /* the handle, with somebody on the other side of it */
  n('h1', "The handle goes down. It stays down.", S => KD.story.outside(S), on(NONE, { before: 900, after: 700, spend: 1, sfx: 'locked', look: 'bolt', set: S => { S.flags.tried = S.beat; } }));
  G('hg1', "It's only me.", 'hg2', FAR);
  n('hg2', "He gives it a push, low down, with his foot. It holds.", [co('"Thanks, Dad."', 'hg3c'), fr('"Did Mom tell you to?"', 'hg3f'), av('Say nothing.', 'hg3a')], on(NONE, { set: flag('greg_tested') }));
  n('hg3c', "I say it to the wood. He's already gone.", END, NONE);
  G('hg3f', "She doesn't know I'm here.", 'hg4f', FAR);
  n('hg4f', "He goes back up the hall on the sides of his feet.", END, NONE);
  G('hg3a', "Right. Good.", 'hg4a', FAR);
  n('hg4a', "He turns the hall light on for me. It's the middle of the afternoon.", END, NONE);
  X('hx1', "That's new.", [av('Say nothing.', 'hx2a'), fr('"What do you want?"', 'hx2f'), co('Open it.', 'hx2c', { set: put({ bolt: 0, water: 1 }) })], on(FAR, { before: 600 }));
  n('hx2a', "He tries it once more, just with his fingers. Then he laughs and goes.", END, NONE);
  X('hx2f', "Nothing. Your mom wondered if you were hungry.", 'hx3f', FAR);
  n('hx3f', "Mom usually wonders that herself.", END, on(NONE, { set: flag('dale_cornered') }));
  X('hx2c', "I brought you some water.", 'hx3c', LOOK);
  n('hx3c', "I take it. He waits till I've said thank you.", 'hx4c', LOOK);
  X('hx4c', "Any time.", END, SMIRK);
  D('hd1', "Honey? Why won't this open?", [fr('"Because it\'s bolted."', 'hd2f'), co('Open it.', 'hd2c', { set: put({ bolt: 0 }) }), av('Say nothing.', 'hd2a')], FAR);
  D('hd2f', "What on earth for?", 'hd3f', FAR);
  n('hd3f', "I wait. So does she. She goes first.", END, NONE);
  D('hd2c', "There. I don't like not being able to get to you.", 'hd3c', SOFT);
  n('hd3c', "She looks at the bolt and not at me. She rubs the sawdust off it with her thumb.", END, AWAY);
  D('hd2a', "I'll leave your washing here, then.", 'hd3a', FAR);
  n('hd3a', "She folds it all again out there on the floor. I can hear every one.", END, NONE);
  n('ha1', "Nobody says anything. There are two shoes under the door.", 'ha2', on(NONE, { after: 700 }));
  n('ha2', "I watch them until they turn round. My foot's gone dead.", END, NONE);
  n('hn1', "It comes up again. I hear the bathroom fan go on. \"Wrong door,\" somebody says, to nobody.", END, NONE);

  /* lying down */
  n('z1', "I lie on top of the covers, so nobody can say I've gone to bed.", 'z2', { p: null, look: 'bed' });
  n('z2', "I shut my eyes. When I open them the light's gone off the wall.", S => S.flags.bolt ? 'z3b' : S.flags.arr === 'c' ? 'mc1' : 'z3k', { p: null, black: true, after: 500, set: S => KD.story.turn(S) });
  n('z3b', "The bolt's still across. I've slept for an hour. That's the most since.", END, on(NONE, { look: 'bolt' }));
  n('z3k', "There's a blanket on me. I didn't get a blanket.", END, on(NONE, { look: 'bed', set: flag('blanket') }));
  n('r_bedb', "She's turned the cover down on one side for me. She does that for guests.", [av('Lie down.', 'z4'), pl('Not yet.', 'r_bedb2')], on(NONE, { look: 'bed' }));
  n('r_bedb2', "I turn it back up.", END, on(NONE, { spend: .125 }));
  n('z4', "I lie there and listen to plates. Four. She counts them out loud.", END, { p: null, black: true, after: 500, set: S => { S.spent = Math.max(S.spent, 9); } });

  /* ------------------------------------------------------- Mom and Dad's room */
  n('p_in', "You can see the lines from the vacuum. I walk round the edge.", END, on(NONE, { set: flag('theirs_in') }));
  small('p_bed', "She's pulled it so tight you can't tell which side anybody sleeps on.", { set: more('t_look') });
  small('p_pills', "Sleeping pills. The label says the eleventh. She tells me every morning how well she's slept.", { set: more('t_look') });
  n('p_night', "Earplugs, on Dad's side. A new box with the receipt. The tenth.", 'p_night2', on(NONE, { look: 'nightstand2', spend: .25, set: more('t_look', 'plugs') }));
  n('p_night2', "He told me he'd slept straight through.", [fr('Take them.', 'p_n_f', { set: flag('plugs_taken') }), co('Put them back.', 'p_n_c')], NONE);
  n('p_n_f', "I leave the receipt where the box was.", END, NONE);
  n('p_n_c', "I line the box up with the edge, the way he had it.", END, NONE);
  small('p_night3', "The clock's turned to the wall. Mom says the light kept him up.");
  n('p_van', "There's a list tucked in her mirror. Flu. Overtired. Misunderstanding.", 'p_van2', on(NONE, { look: 'vanity', spend: .25, set: more('t_look', 'list_seen') }));
  n('p_van2', "She's tried them in different pens. The last one's got a line under it.", [fr('Take it.', 'p_v_f', { set: flag('list') }), co('Learn it.', 'p_v_c', { set: flag('learned') })], NONE);
  n('p_v_f', "I fold it small and put it in my sock.", END, NONE);
  n('p_v_c', "Now I won't get it wrong in front of people.", END, NONE);
  small('p_van3', "She's started a new one. It only says \"resting.\"");
  small('p_van4', "She's spelled \"misunderstanding\" right. She must have looked it up.");
  small('p_ward', "Her blue dress is back from the cleaner's. They had a dinner on the tenth. They went.", { set: more('t_look', 'dress') });
  small('p_pics', "There were three. She's fitted a fourth on the end. She did it with a ruler. She said it was only fair.", { set: more('t_look') });
  n('p_go', "She'll know if the door isn't how she had it.", [co('Pull it shut.', 'p_go_c'), fr('Leave it open.', 'p_go_f', { set: flag('theirs_open') })], on(NONE, { set: flag('t_left') }));
  n('p_go_c', "It clicks. I hold the handle till I'm sure it's finished.", END, on(NONE, HALL));
  n('p_go_f', "She'll walk past it all afternoon before she says anything.", END, on(NONE, HALL));

  n('pc1', "Somebody's coming down the hall. They aren't hurrying.", [fr('Stay where I am.', 'pc2f'), av('Get behind the door.', 'pc2a'), co('Go out and meet them.', 'pc2c')], on(NONE, { before: 700, spend: 1, sfx: 'step', set: flag('caught') }));
  D('pc2f', "What are you looking for?", [fr('"Who\'s the list for?"', 'pc3f', { when: S => S.flags.list_seen }), fr('"What did you do on the tenth?"', 'pc3t', { when: S => !S.flags.list_seen && (S.flags.plugs || S.flags.dress) }), fr('"Are you sleeping all right?"', 'pc3q', { when: S => !S.flags.list_seen && !S.flags.plugs && !S.flags.dress }), co('"Nothing. Sorry."', 'pc3c')], on(EVEN, { set: put({ d_in: 'theirs' }) }));
  D('pc3f', "What list?", 'pc4f', EVEN);
  n('pc4f', "She's looking at the mirror when she says it. She stands in front of it.", 'pc5f', on(AWAY, { set: flag('diane_snapped') }));
  D('pc5f', "You had no business in here.", END, on(EVEN, HALL, { set: put({ d_in: 0 }) }));
  D('pc3t', "We'd already booked, honey.", 'pc4t', EVEN);
  n('pc4t', "She smooths the bed. I haven't been sitting on it.", END, on(AWAY, HALL, { set: put({ d_in: 0 }) }));
  D('pc3q', "I've always been a good sleeper.", 'pc4q', EVEN);
  n('pc4q', "She turns the bottles round so the labels face the wall.", END, on(AWAY, HALL, { set: put({ d_in: 0 }) }));
  D('pc3c', "Well, come out. Your dad doesn't like people in his things.", 'pc4c', SOFT);
  n('pc4c', "She holds the door for me. She's already got the vacuum out.", END, on(AWAY, HALL, { set: put({ d_in: 0 }) }));
  n('pc2a', "It's Mom. She sits down at her mirror and puts her hand over her mouth.", 'pc3a', on(NONE, { set: put({ d_in: 'theirs' }), after: 1200, look: 'diane' }));
  n('pc3a', "She stays there a while. Then she puts some lipstick on.", 'pc4a', on(NONE, { after: 900 }));
  n('pc4a', "I hear her in the hall. \"Who wants tea?\"", END, on(NONE, { set: put({ d_in: 0, saw_her: 1 }) }));
  X('pc2c', "Lost?", 'pc3x', on(LOOK, { before: 500 }));
  n('pc3x', "I say I was after an aspirin.", 'pc4x', LOOK);
  X('pc4x', "Don't worry. I won't say anything.", END, on(SMIRK, HALL, { set: flag('dale_secret') }));

  /* ------------------------------------------------------- things in the hall */
  n('c1', "His coat's on my hook. Mom said it's the only one that'll take the weight.", [fr('Put mine on top.', 'c2f', { set: put({ coat: 1 }) }), co('Leave it.', 'c2c')], on(NONE, { look: 'coats', spend: .25, set: flag('coats') }));
  n('c2f', "It covers his up completely. I stand there longer than I need to.", END, NONE);
  n('c2c', "I put mine on the floor by the wall, where it won't be in the way.", END, NONE);
  small('c3', "Mine's been hung up for me. Under his.", { look: 'coats' });
  n('c4', "His is back on top. Nobody's said anything. They've just moved it.", [fr('Move it again.', 'c5f', { set: put({ coat: 2 }) }), av('Leave it now.', 'c5a')], on(NONE, { look: 'coats', spend: .25, set: flag('coats2') }));
  n('c5f', "I do the top button up round the hook.", END, NONE);
  n('c5a', "I check my keys are in the pocket. They are. I check again.", END, NONE);
  small('c6', "It's still where I put it. I do keep looking.", { look: 'coats' });
  n('f1', "My work's on the pad, in Mom's writing. \"Flu\" and a row of ticks, one a day.", [fr('Call them.', 'f2f'), co('Tick today.', 'f2c'), av('Turn the pad over.', 'f2a')], on(NONE, { look: 'phone', spend: .5, set: flag('phoned') }));
  n('f2f', "\"Don't you worry,\" Carol says. \"Your mom's explained it all.\"", [fr('"She hasn\'t."', 'f3f', { set: flag('told_work') }), co('"Thanks, Carol."', 'f3c')], NONE);
  n('f3f', "I can hear the office. Then Carol says, \"Is somebody with you?\"", 'f4f', on(NONE, { before: 900 }));
  n('f4f', "Somebody's stopped running the tap. I say I'll call her back.", END, NONE);
  n('f3c', "She says to look after that throat. I say I will. I cough.", END, NONE);
  n('f2c', "I do it with the same slant she does.", END, NONE);
  n('f2a', "She's pressed so hard it's come through on the back.", END, NONE);
  small('f5', "She's put a new sheet on the pad. She's done all the ticks again.", { look: 'phone' });
  small('f7', "I pick it up. \"She's eating,\" Mom's saying. I put it down with one finger on the hook.", { look: 'phone' });
  D('f6', "Who's that you're calling?", END, on(FAR, { spend: .125 }));
  n('d1', "I've only just come in. If I go out again somebody'll ask where.", [av('Open it anyway.', 'd2a'), co('Put the chain on.', 'd2c', { set: flag('chain') })], on(NONE, { spend: .25, look: 'front', set: flag('fronted') }));
  G('d2a', "Shut the door, you're letting the cold in.", 'd3a', on(FAR, { sfx: 'door', before: 700 }));
  n('d3a', "It's been open about four seconds. I shut it.", END, on(NONE, { spend: .25 }));
  n('d2c', "She likes it on before dark. It used to be for strangers.", END, NONE);
  small('d4', "The key's in the lock. They've never once told me I can't.", { look: 'front' });
  small('d5', "It's nearly dark. Dad's put the porch light on for the paper boy. We don't get a paper.", { look: 'front' });
  small('h_photos', "There's a nail and a clean patch where the third one was. Mom's having it reframed. It was the one of me.", { look: 'photos' });
  small('h_photos2', "She's hung his Christmas card on the nail. It's only till the frame's done.", { look: 'photos' });
  small('h_stain1', "There's a damp patch by the thermostat. Dad says it's the weather.", { look: 'stain' });

  /* ----------------------------------------------------------- doors, tried */
  const tried = { p: null, spend: .125 };
  n('s_lock', "Locked. Mom says a guest's got a right to some privacy.", END, on(tried, { set: flag('s_tried') }));
  n('s_lock2', "Dad had that key cut the day he came. I've been asking for one since high school.", END, tried);
  X('s_lock_x', "Just a minute.", 's_lock_x2', on(FAR, tried));
  n('s_lock_x2', "He says it very nicely. He doesn't open it.", END, NONE);
  n('s_lock_c', "Locked. She's left his ironing against it, folded. Mine's still in the basket.", END, tried);
  n('s_lock_a', "Locked. Behind me he says, \"You only have to ask.\"", END, tried);
  n('s_lock_d', "Locked. The table's twelve feet away. Mom's told him nobody would dream of it.", END, tried);
  D('t_lock_a', "Not now, honey. I'm on the phone.", END, on(FAR, tried));

  /* ------------------------------------------------- the ear to the wood */
  const hear = (id, text, o) => n('e_' + id, text, END, on({ p: null, spend: .125 }, o));
  hear('front_1', "That's the twenty past. It doesn't stop if there's nobody standing there.");
  hear('front_f', "Next door's boy is taking the trash out. He's singing. Nobody's told him not to.");
  hear('front_c', "I can't hear the road. Mom's laid a towel along the bottom. She says it's for the draft.");
  hear('front_a', "A car stops over the road. They all get out talking at once. I wait till they've gone in.");
  hear('front_d', "I can hear next door's cutlery.");
  hear('bathroom_1', "It's dripping. Dad's had the new washer in his pocket since October.");
  hear('bathroom_f', "The kitchen comes up through the pipe. \"She's always been a bit highly strung,\" Mom's saying.");
  hear('bathroom_c', "It's still draining. She's run him a bath, and he's had it and gone.");
  hear('bathroom_a', "The fan's on with nobody in there. She puts it on when she's on the phone.");
  hear('bathroom_d', "It's dripping faster. They must be able to hear it from the table.");
  hear('theirs_1', "Nothing. She keeps it shut in the day. She says it's the dust.");
  hear('theirs_f', "The phone's ringing in there. In the kitchen they've stopped talking so it can finish.");
  hear('theirs_c', "The wardrobe door's swinging. She told Dad about it in the spring. He said it's not doing any harm.");
  hear('theirs_a', "The clock. She's put the phone back, and wiped it. I can smell the spray.");
  hear('theirs_d', "She hasn't hung the phone up properly. It's making that noise.");
  hear('mine_1', "It's my own room. I listen anyway.");
  hear('mine_f', "I count to twenty before I open my own door. I'm down to ten.");
  hear('mine_c', "Nothing. She's left the light on for me, and the door how she likes it.");
  hear('mine_a', "He's been leaning here. I listen till I'm sure it's only a room.");
  hear('mine_d', "I've started doing this when I'm only walking past.");
  hear('spare_1', "A clock radio. A man's reading out the traffic to nobody.");
  hear('spare_x', "The radio goes off. He's stopped moving as well.");
  hear('spare_f', "The radio's off. The door moves a bit when I lean on it.");
  hear('spare_c', "The traffic again. It's been turned up. Mom says he likes the company.");
  hear('spare_a', "I can hear his keys. They aren't in there.");
  hear('spare_d', "The radio's back on. Dad could hear it from his bed, if he listened.");
  D('e_kitchen_1', "She'll come round. She always does.", 'e_kitchen_1b', on(FAR, { spend: .125 }));
  X('e_kitchen_1b', "There's no rush.", END, FAR);
  D('e_kitchen_f', "She doesn't mean anything by it.", 'e_kitchen_f2', on(FAR, { spend: .125 }));
  X('e_kitchen_f2', "I know she doesn't. I'm not upset.", 'e_kitchen_f3', FAR);
  n('e_kitchen_f3', "A board creaks under me. Mom starts talking about carrots.", END, on(NONE, { set: flag('overheard') }));
  X('e_living_c', "I swear to God, Greg. Her face.", 'e_living_c2', on(FAR, { spend: .125 }));
  n('e_living_c2', "Dad laughs. I don't know whose face.", END, NONE);

  /* ==================================================================== beat 2 */
  n('turn_in', "I stop where I am. I don't know how long for.", S => KD.story.enter(S), { p: null, black: true, after: 500, set: S => KD.story.turn(S) });
  n('turn_f', "The kitchen door's been pulled to. There are two voices behind it. Then there aren't.", END, on(NONE, { look: 'kitchen', set: S => KD.story.turn(S) }));
  n('turn_c', "My door's wide open and the light's on. Somebody's humming in there.", END, on(NONE, { look: 'mine', set: S => KD.story.turn(S) }));
  n('turn_a', "Mom's gone into her room with the phone. She's left a gap, so nobody can say it's a secret.", 'turn_a2', on(NONE, { look: 'theirs', set: S => KD.story.turn(S) }));
  n('turn_a2', "Dale's outside my door.", END, on(NONE, { look: 'dale' }));

  /* f: the two of them in the kitchen */
  n('kf1', "They both stop. He's doing the potatoes. She's letting him do them wrong.", S => S.flags.told_work ? 'kf2w' : 'kf2', on(NONE, { spend: 1, set: flag('kf') }));
  n('kf1i', "They've started dinner round me. He's doing the potatoes. She's letting him do them wrong.", S => S.flags.told_work ? 'kf2w' : 'kf2', on(NONE, { spend: 1, set: flag('kf') }));
  D('kf2w', "Your work called. I told them you're not yourself.", 'kf2', on(TIGHT, { set: flag('work_said') }));
  X('kf2', "We were just talking about you.", 'kf3', SMIRK);
  D('kf3', "Only nice things.", [fr('"What things?"', 'kf4f'), co('"Can I help?"', 'kf4c'), av('Back out again.', 'kf4a'), fr('"I do mean something by it."', 'kf4h', { when: S => S.flags.overheard })], TIGHT);
  D('kf4f', "That it's been a hard week for everyone.", S => S.flags.chair ? 'kf5c' : S.flags.tv_did ? 'kf5v' : 'kf5', TIGHT);
  X('kf5', "I said she gets it from Greg. The temper.", 'kf6', DOWN);
  D('kf5c', "Dale didn't say a thing about that chair. He could have.", 'kf6', AWAY);
  D('kf5v', "He's been very good about the TV.", 'kf6', AWAY);
  n('kf6', "He's got the skin off in one long piece. He holds it up for her to see.", [fr('"Ask him why he locks his door."', 'kf7f'), co('"Sorry, Dale."', 'kf7c')], { p: 'dale', ex: 'down' });
  D('kf7f', "Can you not do this while I've got the stove on?", 'kf8f', on(TIGHT, { set: flag('diane_snapped', 'dale_cornered'), before: 600 }));
  n('kf8f', "She turns the stove off. She stands there holding the knob.", END, AWAY);
  X('kf7c', "Nothing to be sorry for.", 'kf8c', SMIRK);
  D('kf8c', "Thank you.", 'kf9c', TIGHT);
  n('kf9c', "She says it to him.", END, NONE);
  D('kf4c', "Dale's got it, honey. You could lay the table.", 'kf5d', TIGHT);
  n('kf5d', "I put his fork on the right. I never decided to learn that.", END, NONE);
  D('kf4a', "See?", 'kf5a', on(TIGHT, { p: null }));
  n('kf5a', "She isn't talking to me.", END, on(NONE, HALL));
  X('kf4h', "Big ears.", 'kf5h', on(SMIRK, { before: 700 }));
  D('kf5h', "Nobody was talking about you.", 'kf6h', on(TIGHT, { set: flag('diane_snapped') }));
  n('kf6h', "He said they were. She was standing next to him.", END, NONE);
  D('kf_d', "Dinner's at six. You could change your top.", END, TIGHT);
  X('kf_x', "She's got me working for my supper.", END, SMIRK);
  /* once he has caught me in his room and gone in there, she is on her own */
  D('kg1', "What did you say to him?", [fr('"What did he say I said?"', 'kg2f'), co('"Nothing."', 'kg2c'), av('Get a glass of water.', 'kg2a')], on(TIGHT, { spend: 1, set: flag('kg') }));
  D('kg2f', "Nothing. He's too polite.", 'kg3f', TIGHT);
  D('kg3f', "You were in his room. How would you feel?", 'kg4f', on(TIGHT, { before: 700, set: flag('diane_snapped') }));
  n('kg4f', "I wait for her to hear it. She gets the plates out.", END, NONE);
  D('kg2c', "Well, he's gone quiet.", 'kg3c', AWAY);
  n('kg3c', "She cuts him a piece of the pie before it's cooled. She puts a napkin with it.", END, NONE);
  n('kg2a', "She watches the glass. \"You'll be up all night,\" she says.", END, AWAY);
  D('kg_d', "Let's just get through dinner.", END, TIGHT);

  /* f: Dad by himself */
  G('gf1', "Is your mother all right in there?", [fr('"Go and see."', 'gf2f'), co('"She\'s fine."', 'gf2c'), av('Sit at the other end.', 'gf2a'), fr('"You heard me that night."', 'gf2p', { when: S => S.flags.plugs })], on(DOWN, { spend: 1, set: flag('gf') }));
  G('gf2f', "Dale's with her.", 'gf3f', AWAY);
  n('gf3f', "He gets up. He goes to the window and checks the car.", END, NONE);
  G('gf2c', "Good.", 'gf3c', AWAY);
  n('gf3c', "He's so pleased that I nearly mean it.", END, AWAY);
  n('gf2a', "There's room for two between us. He puts the paper there.", 'gf3a', NONE);
  G('gf3a', "You used to like this.", END, on(AWAY, { set: flag('greg_tuned_out') }));
  G('gf2p', "I've been having trouble with my ears.", 'gf3p', on(DOWN, { before: 900 }));
  n('gf3p', "He told Mom it was his back. She's bought him a pillow.", [fr('"What did you hear?"', 'gf4p'), av('Leave it there.', 'gf4q')], DOWN);
  G('gf4p', "I thought it was the TV.", 'gf5p', on(DOWN, { before: 1200, set: flag('greg_cornered') }));
  n('gf5p', "He's the one who turns it off at night. He checks it twice.", END, DOWN);
  n('gf4q', "He looks at me for about a second. He's grateful.", END, on(DOWN, { set: flag('greg_tuned_out', 'greg_looked') }));
  G('gf_ag', "Best leave them to it.", END, DOWN);

  /* f: his room */
  n('sp1', "It isn't locked. He never forgets to lock it.", END, on(NONE, { spend: .5, set: flag('in_his') }));
  small('sp_bed', "Mom makes this one. She told me I was old enough to do my own.", { set: more('s_look') });
  n('sp_bag', "It's been packed by the door since the first week, so he can say he's all ready to go.", [fr('Look inside.', 'sp_bag_f', { set: flag('towels') }), av('Don\'t touch it.', 'sp_bag_a')], on(NONE, { look: 'bag', spend: .25, set: more('s_look', 'bag') }));
  n('sp_bag_f', "Towels. Our blue ones, rolled up to fill it out.", END, NONE);
  n('sp_bag_a', "There's dust along the top of the handle.", END, NONE);
  small('sp_bag2', "Mom vacuums round it. There's a clean line.");
  n('sp_dres', "Two letters, opened, with my name on. He told Mom he was helping me keep on top of things.", [fr('Take them.', 'sp_dr_f', { set: flag('letters') }), co('Square them up.', 'sp_dr_c')], on(NONE, { look: 'dresser', spend: .25, set: more('s_look', 'mail') }));
  n('sp_dr_f', "One's from the apartment place. They held it for me till Friday.", END, NONE);
  n('sp_dr_c', "I put them back at the angle he had them.", END, NONE);
  small('sp_dres2', "Dad's watch is in with his change. Dad's been telling everyone he lost it.");
  small('sp_win', "One slat's bent, about where his eyes would be. I line mine up. It's the bus stop.", { set: more('s_look') });
  small('sp_floor', "Those dents are from his bed. It used to come out from my wall. Mom's moved that one too.", { set: more('s_look', 'dents') });
  small('sp_boxes', "My school things. His boots are on top. Mom said it was better than the carpet.", { set: more('s_look') });
  small('sp_heat', "It's been on all day. Dad's asked me to wear a sweater.", { set: more('s_look') });
  X('sx1', "Find what you were after?", [fr('"You\'ve got my mail."', 'sx2m', { when: S => S.flags.mail }), fr('"It was open."', 'sx2f'), co('"Sorry. Wrong door."', 'sx2c'), av('Walk past him.', 'sx2a')], on(LOOK, { before: 900, spend: 1, sfx: 'step', set: flag('found') }));
  X('sx2m', "Your dad said to keep an eye on it.", 'sx3m', on(SMIRK, { set: flag('dale_cornered') }));
  n('sx3m', "Dad did say something about the mail. He said it was nice to have somebody on top of it.", END, on(LOOK, HALL));
  X('sx2f', "It's always open. You only had to ask.", 'sx3f', on(SMIRK, { set: flag('dale_cornered') }));
  n('sx3f', "He says it loud enough for the kitchen. In there a drawer shuts.", END, on(LOOK, HALL));
  X('sx2c', "Easy done. They all look the same.", 'sx3c', SMIRK);
  X('sx3c', "I've done it myself.", END, on(LOOK, HALL, { before: 1200, after: 900 }));
  n('sx2a', "He breathes in so I'll fit. He thinks that's manners.", END, on(LOOK, HALL));

  /* c: she is in my room */
  D('mc1', "You don't mind, do you? It was all over the place.", 'mc2', on(SOFT, { spend: 1 }));
  n('mc2', "I'd left it tidy so she wouldn't have to come in.", S => !S.flags.bolt_seen ? 'mc3u' : S.flags.loose ? S.flags.slept ? 'mc3z' : 'mc3' : 'mc3n', on(NONE, { look: 'diane' }));
  D('mc3', "That bolt sticks. I've had your dad loosen it.", 'mc4', AWAY);
  D('mc3u', "Your dad put a bolt on your door. I don't know what he was thinking. I've had him loosen it.", 'mc4', on(AWAY, { set: flag('bolt_seen') }));
  D('mc3z', "That bolt sticks. Your dad's loosened it. You slept right through.", 'mc4', AWAY);
  D('mc3n', "That bolt sticks. I'll have your dad loosen it.", [fr('"It doesn\'t stick."', 'mc5f'), co('"Okay."', 'mc5c')], on(AWAY, { set: flag('loose') }));
  n('mc4', "She's put two of the screws in a saucer on my desk, so they don't get lost.", [fr('"I want them back in."', 'mc5f'), co('"It did stick a bit."', 'mc5c'), av('Put the screws in my pocket.', 'mc5a', { set: flag('screws') })], on(AWAY, { look: 'desk' }));
  D('mc5f', "And if there was a fire?", [fr('"There wasn\'t a fire."', 'mc6f'), co('"I didn\'t think of that."', 'mc6g')], EVEN);
  D('mc6f', "I've been folding your things for an hour. Don't use that voice.", 'mc7f', on(EVEN, { before: 600, set: flag('diane_snapped') }));
  n('mc7f', "She shuts the door hard. Then she comes back and props it open.", END, on(NONE, { set: flag('d_moved') }));
  D('mc6g', "No. Well. That's what I'm here for.", 'mc7g', SOFT);
  n('mc7g', "She leaves the door wide open when she goes. She puts my shoe against it.", END, on(NONE, { set: flag('d_moved') }));
  D('mc5c', "That's what I said to your dad. Here. Take that end.", 'mc6c', SOFT);
  n('mc6c', "We do the sheet. We meet in the middle and she takes my end off me.", 'mc7c', NONE);
  D('mc7c', "You were such an easy baby.", 'mc8c', on(SOFT, { before: 600 }));
  n('mc8c', "She tells me about it till the pile's done. I say all the right things.", END, on(NONE, { set: flag('d_moved') }));
  n('mc5a', "She watches me do it. She carries on folding.", 'mc6a', AWAY);
  D('mc6a', "I only want the house nice.", END, on(AWAY, { set: flag('d_moved') }));
  n('mc_in', "I slide it back. She's got the washing on her hip. She comes in past me.", 'mc1', on(NONE, { sfx: 'bolt', set: put({ bolt: 0 }) }));
  D('kc_d', "Doesn't it look better in there?", END, on(SOFT, { set: flag('kc') }));
  D('kc_t', "Say goodnight to him tonight, would you? He notices.", END, on(SOFT, { set: flag('goodnight') }));
  n('r_loose', "It slides. The plate comes away from the frame with it.", [fr('Push the screws back in.', 'r_ls_f', { when: S => S.flags.screws, set: put({ loose: 0, screws: 0 }) }), av('Put the chair under the handle.', 'r_ls_a', { set: flag('wedged') }), co('Slide it back.', 'r_ls_c')], on(NONE, { look: 'bolt', spend: .25 }));
  n('r_ls_f', "They go in with my thumb. They'll come out the same way.", END, NONE);
  n('r_ls_a', "The chair's an inch too short. I put two books under it.", 'r_ls_a2', NONE);
  D('r_ls_a2', "What are you moving in there?", END, on(FAR, { spend: .5, before: 900 }));
  n('r_ls_c', "It looks right as long as nobody tries it.", END, NONE);
  small('r_wedge', "I move it back to its place. I've missed one of the scrapes.", { look: 'chair', set: put({ wedged: 0 }) });

  /* c: the two of them, laughing */
  n('lc_1', "Dad's laughing. He sees me and stops, to check. Then he finishes it.", [co('Laugh.', 'lcc1', { set: flag('laughed') }), fr('"What\'s funny?"', 'lcf1'), av('Stand there till they stop.', 'lca1')], on(NONE, { spend: 1, look: 'greg', set: flag('lc') }));
  n('lcc1', "I laugh. I don't know what at. It comes out right.", 'lcc2', { p: 'greg', ex: 'away' });
  X('lcc2', "There she is.", 'lcc3', SMIRK);
  n('lcc3', "Dad moves his feet so I can get by. He hasn't done that for nine days.", END, NONE);
  G('lcf1', "Nothing. You had to be there.", 'lcf2', AWAY);
  X('lcf2', "She was.", 'lcf3', on(LOOK, { before: 900, after: 900 }));
  n('lcf3', "Dad looks for the remote. It's in his hand.", END, { p: 'greg', ex: 'down', set: flag('dale_slip', 'dale_cornered') });
  n('lca1', "It takes them a while. Dad wipes his eyes.", 'lca2', { p: 'greg', ex: 'away' });
  G('lca2', "What?", 'lca3', AWAY);
  n('lca3', "I say dinner won't be long. He says great.", END, on(NONE, { set: flag('greg_tuned_out') }));
  X('lc_x', "You're all right, you know that?", END, SMIRK);
  G('lc_g', "It's nice, this. Isn't it?", END, AWAY);

  /* a: him, outside my door */
  X('da1', "I wondered where you'd got to.", S => S.flags.bolt_seen ? 'da2' : 'da2n', on(LOOK, { before: 600, spend: 1, set: flag('da') }));
  n('da2', "He's got my door open with one finger. He's looking at the bolt.", 'da3', LOOK);
  n('da2n', "He's got my door open with one finger. There's a bolt on the inside. It wasn't there this morning.", 'da3', on(LOOK, { set: flag('bolt_seen') }));
  X('da3', "Greg do that?", [fr('"Yes."', 'da4y'), fr('"I did."', 'da4i'), co('"It\'s always been there."', 'da4c'), av('Go round him.', 'da4a')], SMIRK);
  X('da4y', "Good old Greg. He never said.", 'da5y', on(SMIRK, { set: flag('dale_knows') }));
  n('da5y', "He goes to have a word. He pats the door frame on his way.", END, NONE);
  X('da4i', "Did you? What with?", 'da5i', on(LOOK, { set: flag('greg_covered') }));
  n('da5i', "I can't think of the name of a single tool.", 'da6i', LOOK);
  X('da6i', "Handy.", END, SMIRK);
  X('da4c', "Funny. I never noticed it.", 'da5c', SMIRK);
  n('da5c', "He holds the door for me. I say thank you. I hear myself do it.", END, LOOK);
  n('da4a', "He doesn't move his feet. I step over them.", 'da5a', LOOK);
  X('da5a', "Mind how you go.", END, on(SMIRK, { set: flag('dodged') }));
  X('ly1', "Just asking your dad about his handiwork.", 'ly2', on(SMIRK, { spend: .5, set: flag('ly') }));
  G('ly2', "It was rattling. That's all it was.", [fr('"It wasn\'t rattling."', 'ly3f'), co('"It was. All night."', 'ly3c'), av('Look at the TV.', 'ly3a')], DOWN);
  G('ly3f', "I said it was rattling.", 'ly4f', on({ ex: 'hard' }, { set: flag('greg_tuned_out') }));
  n('ly4f', "He's never used that voice on Dale.", END, NONE);
  X('ly3c', "There you are, then. All night, was it?", 'ly4c', SMIRK);
  n('ly4c', "Dad looks at me. Then he asks who's winning.", END, { p: 'greg', ex: 'down', set: flag('greg_looked') });
  n('ly3a', "So do they. We all watch a truck go up a mountain.", END, NONE);
  X('ly_x', "Nice neat job, though.", END, SMIRK);
  G('ly_g', "Leave it now.", END, DOWN);

  /* a: her door, open an inch */
  D('tp1', "No, she's fine. She's been out today.", 'tp2', on(FAR, { spend: .25 }));
  n('tp2', "She does a little laugh first. She does that one for the dentist.", S => S.flags.unsaid ? 'tp3u' : 'tp3', NONE);
  D('tp3', "No. No, nothing like that. It was a misunderstanding.", 'tp4', on(FAR, { set: flag('heard') }));
  D('tp3u', "She won't say a word to me, Jean. I've tried and tried.", 'tp3', FAR);
  n('tp4', "It goes quiet. Jean's asking her something.", [av('Keep listening.', 'tp5a'), fr('Push the door.', 'tp5f'), co('Pull it shut for her.', 'tp5c', { set: put({ t_closed: 1 }) })], on(NONE, { set: flag('tp') }));
  D('tp5a', "Well, you know what she's like.", 'tp6a', on(FAR, { before: 900 }));
  n('tp6a', "I wait for Jean to say no. It's a long wait. Then Mom laughs.", END, NONE);
  n('tp5f', "She sees the door move before she sees me.", null, { p: null, do: 'go', go: 'theirs' });
  n('tp5c', "She doesn't stop talking. She says \"thank you, honey\" in the middle.", END, on(NONE, { sfx: 'ajar' }));
  D('tp7', "Nine days, I think. I haven't been counting.", END, on(FAR, { spend: .125 }));
  D('te1', "She's just walked in. I'll call you back.", 'te2', on(AWAY, { spend: 1, set: flag('heard') }));
  D('ti1', "Hang on, Jean. There's somebody in here.", 'te2', on(AWAY, { spend: 1, set: flag('heard', 'caught') }));
  D('te2', "Your aunt sends her love.", [fr('"What did you tell her?"', 'te3f'), co('"Send her mine."', 'te3c'), av('Go back out.', 'te3a')], SOFT);
  D('te3f', "That you're getting better.", [fr('"Better from what?"', 'te4f'), co('"I am."', 'te4g')], AWAY);
  D('te4f', "Don't. I've got to be able to talk to somebody.", 'te5f', on(EVEN, { before: 900, set: flag('diane_snapped') }));
  n('te5f', "She's got a tissue up her sleeve, ready. She goes to see to the stove.", END, on(AWAY, HALL, { set: flag('d_moved') }));
  D('te4g', "I told her you were. She was so relieved.", 'te5g', SOFT);
  n('te5g', "She writes \"Jean\" on her pad and ticks it. Then she goes to see to dinner.", END, on(NONE, HALL, { set: flag('d_moved') }));
  D('te3c', "I will. She worries about you.", 'te4c', SOFT);
  n('te4c', "She fixes my collar on her way past. She doesn't say what Jean's worried about.", END, on(AWAY, HALL, { set: flag('d_moved') }));
  n('te3a', "She holds the phone against her front until I've gone. Then I hear the key.", END, on(NONE, HALL, { set: put({ t_closed: 1 }) }));

  /* a: Dad, asleep */
  n('ga1', "He's asleep sitting up. The remote's on his chest, going up and down.", [fr('Wake him.', 'ga2f'), fr('Turn the TV off.', 'ga2v', { set: flag('tv_off', 'tv_did') }), co('Put the throw over him.', 'ga2c'), av('Let him sleep.', 'ga2a')], on(NONE, { spend: 1, look: 'greg', set: flag('ga') }));
  G('ga2f', "What? What's happened?", 'ga3f', on({ ex: 'hard' }, { set: flag('greg_woken') }));
  n('ga3f', "He's really frightened. Then he sees it's only me.", 'ga4f', { ex: 'hard' });
  G('ga4f', "I was resting my eyes.", END, DOWN);
  n('ga2a', "His sleeve's caught on the arm of the couch. I pull it. It isn't caught. It just doesn't come.", 'ga3a', on(NONE, { set: flag('greg_tuned_out') }));
  n('ga3a', "I put his hand back how it was.", END, NONE);
  n('ga2v', "He wakes up the second it stops.", 'ga3v', { p: 'greg', ex: 'down', sfx: 'tvoff' });
  G('ga3v', "I was watching that.", 'ga4v', on(DOWN, { set: flag('greg_woken') }));
  n('ga4v', "Through the wall Mom says \"misunderstanding.\" We both hear it. He asks what day it is.", END, DOWN);
  n('ga2c', "I tuck it in. He says \"thanks, Di\" without opening his eyes.", 'ga3c', NONE);
  n('ga3c', "I turn the TV down one, so he won't notice.", END, on(NONE, { set: flag('greg_tucked') }));
  small('ga_ag', "He's gone again. There's a wet mark on the cushion behind his head.");
  G('ga_off', "Is it six yet?", END, DOWN);

  /* c and a: nobody in the kitchen */
  n('kc_in', "Everything's turned down to one. She's gone to see to something. It's usually me.", END, on(NONE, { set: flag('ke') }));
  n('ka_in', "Something's catching on the stove. She's on the phone.", [co('Turn it down.', 'ka_c'), fr('Let it burn.', 'ka_f', { set: flag('burnt') })], on(NONE, { spend: .25, set: flag('ke') }));
  n('ka_c', "I scrape the bottom so she won't see. She'll say she had her eye on it.", END, NONE);
  n('ka_f', "I open a window, so nobody smells it too soon.", END, NONE);
  D('ka_d', "Somebody might have turned that down.", 'ka_d2', on(AWAY, { set: flag('scolded') }));
  n('ka_d2', "She's cutting the black off and putting it on one plate. I know which plate.", END, NONE);
  D('ka_d3', "Jean says you should get some iron in you.", END, SOFT);
  D('ka_t', "I don't want to hear another word before dinner.", END, TIGHT);
  small('k_fridge2', "There's a pie with a note on. \"Dale's favorite!\" She's never asked me what mine is. She says she knows.");
  small('k_cal2', "She's written \"Dale - ?\" on the thirtieth. The question mark's in pencil.");
  small('k_sink2', "She's washed my plastic cup and put it on the high shelf. I have to ask for it.");
  small('k_food2', "It's gone. She's scraped the plate and washed it. That's last night dealt with.");
  small('k_table2', "One of the forks has got a bent tooth. She's given it to me. She says I'm the only one who won't make a fuss.");
  small('l_tv2', "They've left it on for company, Mom says.");
  small('l_window2', "Next door have shut their curtains. They've started doing it when they see our light go on.");
  small('l_photos2', "Christmas has moved along one. She keeps trying it in different places.");
  small('l_couch2', "Dad's left the paper open at jobs in other towns. He says he only gets it for the crossword.");

  /* the mirror, later on */
  n('mf1', "I look angry. I try the other one. It takes longer than it used to.", [fr('Leave it angry.', 'mf2f'), co('Keep trying.', 'mf2c')], on(ME, { spend: .5, set: flag('mb') }));
  n('mf2f', "\"What's that face for?\" she'll say. She'll say it before I've sat down.", END, ME);
  n('mf2c', "There. Nobody could say anything about that.", END, { p: 'me', ex: 'down' });
  n('mc_1', "It's a good face. I've had it on since three o'clock.", [fr('Rub it.', 'mc_2f'), co('Leave it on.', 'mc_2c')], on(ME, { spend: .5, set: flag('mb') }));
  n('mc_2f', "It goes a bit at the corner. It doesn't hurt. I'd thought it would.", END, ME);
  n('mc_2c', "It'll do for dinner. It'll do for work.", END, ME);
  n('ma1', "I stand where the door can't open on me. I can see half my face from here.", [av('That\'s enough of it.', 'ma2a'), fr('Move over.', 'ma2f')], { p: 'me', ex: 'down', spend: .5, set: flag('mb') });
  n('ma2a', "I clean my teeth again. It's something to have been doing.", END, NONE);
  n('ma2f', "There I am. I count to nine and I don't look at the door.", END, ME);

  /* coming back to rooms */
  n('mine_f', "It's how I left it. I look behind the door anyway.", END, on(NONE, { set: flag('mine2') }));
  n('mine_a', "Somebody's shut the closet. I'd left it open so I could see in.", END, on(NONE, { set: flag('mine2') }));
  n('mine_s', "His shirts are back in the closet. They've been ironed again.", END, on(NONE, { look: 'closet', set: flag('mine2') }));
  n('theirs_f', "She's got a message waiting. She's put a tissue over the light so it doesn't blink.", END, on(NONE, { look: 'nightstand', set: flag('theirs2') }));
  n('theirs_c', "She's put a clothespin on the wardrobe, to stop it banging. She put it on the outside, so Dad would see.", END, on(NONE, { look: 'wardrobe', set: flag('theirs2') }));
  n('theirs_o', "It's been vacuumed again. My footprints have gone.", END, on(NONE, { set: flag('theirs2') }));

  /* ================================================================== dinner */
  D('dc1', "You're under my feet, honey. I'll call you when it's ready.", END, on(AWAY, HALL));
  n('dc2', "I can hear her coming. I go out, so she won't find me not helping.", END, on(NONE, HALL));
  D('a1', "Dinner!", S => S.room === 'hallway' ? 'a2' : END, on(FAR, { set: S => KD.story.dine(S) }));
  n('a2', "There's a stain on the wallpaper. It wasn't there this morning. Somebody's straightened the thermostat next to it.", 'a3', { p: null, look: 'stain', set: flag('called') });
  n('a3', "Dale's in the kitchen doorway. He's got one hand up on the frame.", END, { p: null, look: 'dale' });
  small('h_stain', "It's wet. It comes off red. I wipe my finger on the inside of my sleeve, where she won't see.", { look: 'stain' });
  small('h_front2', "I could be at the bus stop before they'd passed the potatoes. She calls me again.", { look: 'front' });
  small('h_coats2', "They've put mine at the bottom, so his can dry.", { look: 'coats' });
  small('h_phone2', "She's turned the pad face down for dinner. You can still read it backwards.", { look: 'phone' });
  D('r_bolt_d', "Don't make me send Dale to get you.", 'r_bolt_d2', on(FAR, { before: 900 }));
  n('r_bolt_d2', "I slide it back.", END, on(NONE, { sfx: 'bolt', look: 'bolt', set: put({ bolt: 0 }) }));
  D('r_bolt_n', "Now, please! It's on the table!", END, FAR);
  small('r_bed_d', "If I got in now they'd come and stand round it.");
  small('l_couch_d', "There's a dent where Dad sits. The bottom of it's wet. Somebody's put a newspaper down.");
  small('l_tv_d', "They've left it on. Mom says it makes the house sound full.");
  n('b2_1', "I'm the wrong color. I'm not ill.", 'b2_2', on(ME, { set: flag('mirror2') }));
  n('b2_2', "The door handle moves. The latch holds.", 'b2_3', { ex: 'wide', sfx: 'latch', before: 900, after: 800 });
  X('b2_3', "You nearly done in there?", [av('Hold the door.', 'b2_a'), fr('"No."', 'b2_f'), co('"Sorry. One second."', 'b2_c')], { p: 'me', ex: 'wide', off: true, after: 800 });
  n('b2_a', "I put my foot against it. He stands there. Then he goes and tells them I'm on my way.", END, { ex: 'wide' });
  X('b2_f', "Take your time. We can't start without you.", END, { p: 'me', ex: 'wide', off: true });
  n('b2_c', "I dry my hands. They weren't wet.", END, { ex: 'wide' });
  small('b2_again', "I keep my foot against the door while I look.", ME);
  /* past him */
  const past = [fr('"Move."', 'x2f'), co('"Excuse me."', 'x2c'), av('Say nothing. Squeeze past.', 'x2a')], stood = { ex: 'smirk', before: 900, after: 900 };
  X('x1', "You look tired. You sleeping all right?", past, stood);
  X('x1b', "Good solid bolt, that. I had a look.", past, stood);
  X('x1k', "You were out cold earlier. Your mom said not to wake you.", past, stood);
  X('x1s', "Next time just knock. I'd have shown you round.", past, stood);
  X('x1d', "You could have just said excuse me.", past, stood);
  X('x1c', "No hard feelings.", past, stood);
  X('x2f', "There's plenty of room.", 'x3f', SMIRK);
  n('x3f', "There isn't. I have to turn sideways.", 'x_go', LOOK);
  X('x2c', "Manners. Did you hear that, Di?", 'x3c', SMIRK);
  D('x3c', "I heard.", 'x_go', FAR);
  n('x2a', "He watches me work out how.", 'x_go', LOOK);
  n('x_go', "Mom can see us from the table. She's making the forks straight.", END, { p: null, do: 'squeeze' });

  /* the table */
  const seat = S => S.flags.chair ? 't2c' : S.flags.water ? 't2w' : S.flags.laughed || S.flags.fetched ? 't2l' : 't2';
  D('t1', "Sit down. It's getting cold.", seat, on(TIGHT, { set: flag('sat_down') }));
  D('t1b', "It caught a bit. That's my fault, I was on the phone.", seat, on(TIGHT, { set: flag('sat_down') }));
  n('t2', "I'm by the door, so I can get up if I need to. I'd have to ask Dale to move.", 't3', NONE);
  X('t2c', "I kept your chair for you.", 't2c2', on(SMIRK, { before: 700 }));
  n('t2c2', "He's put it next to his. Mom's laid the table round it.", 't3', NONE);
  n('t2w', "There's a glass of water by my plate. Nobody else has one.", 't2w2', NONE);
  X('t2w2', "I remembered.", 't3', LOOK);
  n('t2l', "Somebody pulls the chair out for me. I've said thank you before I look whose hand it is.", 't3', NONE);
  X('t3', "This is good, Diane.", S => S.flags.burnt ? 't4b' : 't4', DOWN);
  const first = S => { const f = S.flags; return f.dale_secret ? 'ta1' : f.told_work && !f.work_said ? 'tw1' : f.letters ? 'tl1' : f.greg_covered ? 'tg1' : f.greg_tucked ? 'tb1' : f.shirts ? 'ts1' : f.promised || f.goodnight ? 'tp_1' : 't5'; };
  D('t4', "Thank you, Dale.", first, TIGHT);
  n('t4b', "It's black underneath. Everybody's got it. Nobody says.", 't4', NONE);
  X('ta1', "Did you find that aspirin?", 'ta2', on(SMIRK, { before: 700 }));
  D('ta2', "What aspirin?", [co('"I had a headache."', 'ta3c'), fr('"I was in your room."', 'ta3f')], TIGHT);
  X('ta3c', "See? Nothing to worry about.", 'ta4c', SMIRK);
  n('ta4c', "He winks at me. Mom sees it. She smiles at him.", 't5', LOOK);
  D('ta3f', "I know you were. I vacuumed.", 't5', TIGHT);
  D('tw1', "I spoke to your work. I said you were a bit confused.", [fr('"I\'m not confused."', 'tw2f'), co('"Was it Carol?"', 'tw2c')], TIGHT);
  D('tw2f', "That's what I mean, honey. You get upset.", 't5', TIGHT);
  D('tw2c', "She was lovely. She said take all the time you need.", 't5', TIGHT);
  n('tl1', "I've got my letters in my back pocket. I sit up straight and they crackle.", 'tl2', NONE);
  X('tl2', "What's that noise?", 't5', LOOK);
  n('tg1', "Dad passes me the bread. I didn't ask for it. He doesn't let go right away.", 't5', { p: 'greg', ex: 'down' });
  G('tb1', "Somebody put a throw over me.", 'tb2', DOWN);
  D('tb2', "That was me.", 't5', TIGHT);
  D('ts1', "Somebody put Dale's shirts on the floor. I've done them again.", 'ts2', TIGHT);
  X('ts2', "I've got plenty of shirts.", 't5', SMIRK);
  D('tp_1', "Say hello to Dale.", [co('"Hello."', 'tp_c'), fr('"I\'ve seen him."', 'tp_f')], TIGHT);
  X('tp_c', "Hello yourself.", 't5', SMIRK);
  D('tp_f', "That isn't what I asked.", 't5', TIGHT);
  const said = S => S.flags.walked ? 't8w' : 't8';
  X('t5', "She's not eating.", [fr('"I\'m not eating with him here."', 't6f'), co('Eat some of it.', 't6c'), av('Move it round the plate.', 't6a')], on(LOOK, { after: 900 }));
  G('t6f', "Not at dinner.", 't7f', DOWN);
  D('t7f', "Honey. Please.", said, TIGHT);
  n('t6c', "I put some in my mouth. It won't go down. I keep nodding.", 't7c', NONE);
  D('t7c', "There. That's better.", said, TIGHT);
  n('t6a', "I make it look less. I've got good at that.", 't7a', NONE);
  X('t7a', "She's hiding it under the potato, Di.", said, SMIRK);
  const did = [fr('"You know what you did."', 't9x'), co('"No."', 't9c'), av('Look at Dad.', 't9a')];
  X('t8', "Is it something I said?", did, on(SMIRK, { before: 900, after: 900 }));
  X('t8w', "She walked out on me earlier. Is it something I said?", did, on(SMIRK, { before: 900, after: 900 }));
  n('t9x', "The fridge starts up. It's very loud. Mom puts her hand on it.", S => S.flags.plugs_taken ? 't9p' : S.flags.dale_slip ? 't9s' : S.flags.greg_tuned_out ? 't9f' : 't9n', on(NONE, { after: 700 }));
  G('t9f', "What time's the game tomorrow?", 't10f', DOWN);
  X('t10f', "Seven.", 't11', LOOK);
  G('t9n', "Don't.", 't10n', on(DOWN, { before: 700 }));
  n('t10n', "I can't tell which one of us he means. He says it to the peas.", 't11x', { p: 'greg', ex: 'down' });
  G('t9p', "Sorry? I missed that.", 't10p', DOWN);
  n('t10p', "His earplugs are in my pocket.", 't11x', { p: 'greg', ex: 'down', after: 700 });
  X('t9s', "I was only telling Greg. He thought it was funny.", 't10s', SMIRK);
  G('t10s', "I didn't know what it was about.", 't11x', DOWN);
  X('t9c', "Good.", 't10c', SMIRK);
  n('t10c', "He looks round for the salt. Mom's already passing it.", 't11x', NONE);
  n('t9a', "Dad's cutting something very small.", 't10a', { p: 'greg', ex: 'down' });
  G('t10a', "Pass the gravy down.", 't11x', DOWN);
  n('t11x', "Mom looks at Dale. He nods. She puts her fork down to say it.", S => S.flags.diane_snapped ? 't11s' : 't11', NONE);
  D('t11', "Dale's going to stay on a bit. His place isn't ready.", 't12', AWAY);
  D('t11s', "Dale's staying on. I don't want a performance about it.", 't12', TIGHT);
  G('t12', "It's only till Christmas.", [fr('"You said next week."', 't13f'), fr('"His bag\'s full of towels."', 't13b', { when: S => S.flags.towels }), co('"That\'s fine."', 't13c'), av('Look at my plate.', 't13a')], DOWN);
  D('t13f', "Nobody said next week.", 't14', TIGHT);
  X('t13b', "I feel the cold.", 't13b2', on(LOOK, { before: 900 }));
  n('t13b2', "Mom's working out which towels.", 't14', { p: 'diane', ex: 'away' });
  D('t13c', "Thank you, honey. That's very grown up.", 't14c', TIGHT);
  n('t14c', "I'm twenty-nine.", 't14', { p: 'diane', ex: 'tight' });
  D('t13a', "Don't make that face.", 't14', TIGHT);
  /* only one of the things I have found fits in a hand at a time */
  const held = S => S.flags.list ? 'list' : S.flags.screws ? 'screws' : S.flags.learned ? 'word' : S.flags.heard ? 'phone' : '', has = k => ({ when: S => held(S) === k });
  n('t14', "Dale's looking at me. Dad's looking at the salt.", [fr('"He came into my room, Mom."', 't15x'), fr('Put the list by her plate.', 't15l', has('list')), fr('Put the screws on the table.', 't15s', has('screws')), co('"It was a misunderstanding."', 't15i', has('word')), fr('"What did you tell Aunt Jean?"', 't15m', has('phone')), co('"Can somebody pass the salt?"', 't15c'), av('"Can I go to my room?"', 't15a')], { p: 'diane', ex: 'tight' });
  n('t15x', "\"You know he di\u2014\"", 't16x', { p: 'diane', ex: 'tight', cut: 1 });
  G('t16x', "Keep your voice down.", 't17x', { ex: 'hard', v: 'clip', after: 800 });
  n('t17x', "I didn't raise it.", 'n_a', { p: 'diane', ex: 'tight' });
  n('t15l', "She sees her own writing. She puts the bread basket on it.", 't16l', { p: 'diane', ex: 'tight', after: 900 });
  X('t16l', "What's that, Di? Shopping?", 'n_a', LOOK);
  n('t15s', "They roll. One stops against Dale's glass. Dad puts his hand flat over the other one.", 't16s', { p: 'greg', ex: 'down', after: 900 });
  G('t16s', "That's nothing. That's off a shelf.", 'n_a', DOWN);
  D('t15i', "Where did you get that word?", 't16i', on(TIGHT, { before: 900 }));
  G('t16i', "What was?", 'n_b', on(DOWN, { before: 600 }));
  D('t15m', "Have you been listening at my door?", 't16m', on(TIGHT, { before: 700 }));
  n('t16m', "It was open. She left it open.", 'n_a', { p: 'diane', ex: 'tight' });
  n('t15c', "Three people pass it. It gets to me and I don't want it.", 't16b', NONE);
  D('t15a', "No. We're having one normal dinner.", 't16b', TIGHT);
  n('t16b', "My hand's shaking. The fork's hitting the plate. I can't get it to stop.", 'n_b', { p: 'diane', ex: 'tight' });
  const CR = { ex: 'cold', before: 1500, after: 1500, snap: true, set: flag('crack') };
  D('n_a', "Why do you keep bringing it up at dinner?", 'n2', CR);
  D('n_b', "Stop it. Why do you have to do this at dinner?", 'n2', CR);
  D('n2', "You walked out there looking like that.", 'n3', { ex: 'eyes', after: 1300 });
  n('n3', "\"I was getting a glass of wa\u2014\"", 'n4', { ex: 'eyes', cut: 1 });
  D('n4', "I'm not saying it was your fault. I'm saying you know how men are.", 'n5', { ex: 'eyes', after: 1800 });
  D('n5', "You must have left your door open.", [fr('"There was no lock on it."', 'n6f'), fr('"Why did you move the beds?"', 'n6w', { when: S => S.flags.dents }), av('Say nothing.', 'n6a'), co('"Maybe I did."', 'n6c')], COLD);
  D('n6f', "There is now.", S => { const f = S.flags; return f.greg_tested ? 'n7t' : f.greg_bolt ? 'n7s' : f.greg_cornered ? 'n7c' : f.loose ? 'n7l' : f.dale_knows ? 'n7d' : 'n7f'; }, COLD);
  const GAVE = { ex: 'down', set: flag('gave') };
  G('n7f', "The door was rattling.", 'n8', GAVE);
  G('n7t', "It holds. I tested it.", 'n7t2', on(GAVE, { before: 900 }));
  D('n7t2', "What did you need to test, Greg?", 'n8', on(COLD, { before: 700 }));
  G('n7s', "I put that on.", 'n7s2', on(GAVE, { before: 900 }));
  D('n7s2', "I know you did. I swept up.", 'n8', COLD);
  G('n7c', "I thought it was the TV.", 'n7c2', on(GAVE, { before: 1200 }));
  n('n7c2', "Nobody asked him. He puts his fork down very quietly.", 'n8', DOWN);
  G('n7l', "Your mother said it was sticking.", 'n8', GAVE);
  X('n7d', "I've had a look at it for you. It wasn't on straight.", 'n7f', LOOK);
  D('n6w', "I wanted you to have the light.", 'n7w', on(COLD, { before: 1100 }));
  G('n7w', "What beds?", 'n8', GAVE);
  D('n6a', "That's what I thought.", 'n7a', COLD);
  G('n7a', "It's done now. Let's just eat.", 'n8', GAVE);
  D('n6c', "There. That's all anybody wanted to hear.", 'n7g', on(COLD, { after: 700 }));
  G('n7g', "Nobody's blaming you.", 'n8', GAVE);
  n('n8', "Dale puts his napkin down. He folds it first.", S => S.flags.believed ? 'n8b' : 'n8n', NONE);
  n('n8b', "She said she believed me. That was this afternoon.", 'n9', { p: 'diane', ex: 'cold' });
  n('n8n', "She's never said if she believes me. I've been waiting for somebody to ask her.", 'n9', { p: 'diane', ex: 'cold' });
  X('n9', "I don't want to cause any trouble.", 'n10', { ex: 'smirk', before: 800, after: 900, set: flag('smug') });
  D('n10', "You're not, Dale.", S => S.flags.saw_her ? 'n10h' : 'n11', AWAY);
  n('n10h', "I saw her this afternoon with her hand over her mouth. She's pointing at my plate with it.", 'n11', { p: 'diane', ex: 'cold' });
  D('n11', "Say sorry and eat your dinner.", 'n12', { ex: 'cold', before: 800, after: 1200 });
  n('n12', "They're all waiting.", END, { p: null, do: 'final' });

  /* ------------------------------------------------ three ways out of the room */
  n('w1', "I get up.", 'w2', NONE);
  D('w2', "Where are you going? Sit down.", 'w3', COLD);
  n('w3', "I don't answer her.", END, { p: null, do: 'leave', set: flag('out') });
  n('w4', "The key's in the lock. My coat's under his. I leave it.", 'w5', { p: null, look: 'front' });
  n('w4c', "My coat's on top. I put it there twice. I take it.", 'w5', { p: null, look: 'front' });
  n('w4n', "The chain's on. I did that. It takes me two goes to get it off.", 'w5', { p: null, look: 'front' });
  G('w5', "Shut the door, you're letting the cold in.", 'w6', on(FAR, { sfx: 'door' }));
  n('w6', "I leave it open.", END, { p: null, view: 'out', before: 700, after: 1500, do: 'card' });

  n('p1', "I say sorry.", 'p2', NONE);
  D('p2', "Thank you. That wasn't so hard.", 'p3', { ex: 'soft', v: 'flat', before: 1200, after: 1000, set: flag('sorry') });
  G('p3', "Can somebody pass the salt?", 'p4', DOWN);
  X('p4', "There she is.", 'p5', { ex: 'smirk', before: 1000, after: 1500 });
  n('p5', "I try to get up. My arm's stuck to the table. Mom's arm is stuck to mine.", 'p6', { p: null, after: 1400 });
  n('p6', "Nobody mentions it.", 'p7', { p: null, after: 1200 });
  D('p7', "Eat.", S => S.flags.tv_did ? 'p8v' : 'p8', on(FAR, { v: 'slow', before: 900, after: 1200 }));
  n('p8', "After dinner we watch the game.", 'p8b', { p: null, view: 'living3', before: 800 });
  n('p8v', "After dinner we watch the game. There's tape over the switch at the wall.", 'p8b', { p: null, view: 'living3', before: 800 });
  n('p8b', "The game ends. The TV goes black. I can see myself in it.", 'p9', { p: 'me', ex: 'neutral', before: 900, after: 1800 });
  G('p9', "Can we just have one quiet night?", END, on(FAR, { view: 'living3', before: 1800, after: 1800, do: 'card' }));

  n('b1', "I say it again. Louder.", 'b2', NONE);
  D('b2', "Lower your voice.", 'b3', COLD);
  n('b3', "No.", 'b4', { p: 'diane', ex: 'cold', before: 900, after: 1000 });
  G('b4', "Sit down! The neighbors can hear you!", S => S.flags.greg_woken ? 'b5w' : S.flags.greg_looked || S.flags.lc ? 'b5l' : 'b5', { ex: 'look', v: 'clip', after: 700 });
  n('b5', "It's the first time he's looked at me in nine days.", 'b6', { p: 'greg', ex: 'look' });
  n('b5l', "He's looked at me twice today. The first time he looked away.", 'b6', { p: 'greg', ex: 'look' });
  n('b5w', "He's wide awake now.", 'b6', { p: 'greg', ex: 'look' });
  n('b6', "I get both hands under the table and I turn it over.", 'b7', { p: null, before: 1500, after: 1400, sfx: 'crash', shake: 1, set: flag('broke') });
  n('b7', "Dale's stopped smiling.", S => S.flags.said_it ? 'b8s' : 'b8', { p: 'dale', ex: 'flat', before: 700, after: 1200 });
  n('b8', "I say his name. I say what he did. I say it so the whole street can hear.", END, { p: null, do: 'card' });
  n('b8s', "It's one sentence. I've said it once today already, to a mirror. This time the whole street can hear.", END, { p: null, do: 'card' });

  /* things said again and again still take a moment, so the afternoon always gets to dinner */
  for (const id of 'k_ag k_ag_met k_ag_head k_ag_no kx_d kx_x kf_d kf_x kg_d kc_d kc_t ka_d ka_d3 ka_t l_g2 l_g4 l_x3 lc_x lc_g gf_ag ga_off ly_x ly_g r_on r_undo z1'.split(' ')) N[id].spend = .125;

  KD.lines = N;
})();
