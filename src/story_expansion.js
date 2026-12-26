/* BAD WINTER: everything written around the original 35 nodes. Data only. See CONTRACT.md, "Story".
   n(...) narrator line, m(...) Mara line: (id, room, mara expr or null, text, next, extra)
   next: id | branch list | array of choices made with c() / spot(). */
(function () {
  const BW = globalThis.BW;
  const scenes = {};
  let decay = 0;

  function add(speaker, id, room, mara, text, next, extra) {
    if (scenes[id]) throw new Error('duplicate story id ' + id);
    const node = { speaker, text, decay, fx: 'none', room, mara };
    if (Array.isArray(next) && next[0].label) node.choices = next;
    else if (next) node.next = next;
    scenes[id] = Object.assign(node, extra || {});
  }
  const n = (...a) => add('NARRATOR', ...a);
  const m = (...a) => add('MARA', ...a);
  const DENY = { denial: 1 }, RESENT = { resentment: 1 };
  const c = (label, next, effects, cond) => {
    const o = { label, effects: Object.assign({}, effects), next };
    if (cond) o.if = cond;
    return o;
  };
  /* note: what the narrator now knows. It unlocks every ask() that carries the same word. */
  const out = (choice, go) => Object.assign(choice, { go });      // the way out of a room: `go` is what the corner button says
  const note = (word, choice) => Object.assign(choice, { note: word });
  const spot = (name, label, next, note) => (note ? { label, spot: name, next, note } : { label, spot: name, next });
  /* a choice that only exists once you've found the thing. You get to bring up one per conversation. */
  const ask = (clue, label, next, again) => (again ? { label, clue, effects: { resentment: 1 }, next, again } : { label, clue, effects: { resentment: 1 }, next });
  const P = (prop) => ({ prop });
  /* a room you can search, but not all of it: after `limit` things it is over and `call` happens. `warn` shows one look before that */
  const hub = (limit, call, warn, extra) => Object.assign({ explore: true, limit, call, warn }, extra);
  const flag = (name, choice) => Object.assign(choice, { flag: name });            // remembered for later, never shown
  const have = (clue, choice) => Object.assign(choice, { have: clue });            // not there at all until you've found the thing
  const late = (choice) => Object.assign(choice, { run: 1 });                      // not there the first winter
  const rub = (label, next) => ({ label, effects: {}, next, scrub: true });        // hold it down, or keep tapping
  const SHAKE = { fx: 'micro_shake' }, FLICKER = { fx: 'flicker' };

  // ------------------------------------------------------------------ ACT 1. A Tuesday in November.
  decay = 0;

  // after "Go get dressed."
  n('x1_dress_1', 'kitchen', 'neutral', "When I get back she's made the coffee herself. It's all in her mug. She's left me an inch in the pot, with grit in it.", [
    c('Drink the inch.', 'x1_dress_drink', DENY),
    c('Dump it. Make a new pot.', 'x1_dress_dump', RESENT)
  ]);
  m('x1_dress_drink', 'kitchen', 'neutral', "That's what's left. You took too long.", 'x1_mug_1');
  m('x1_dress_dump', 'kitchen', 'annoyed', "There was nothing wrong with that. You just don't like that I made it.", 'x1_mug_1');

  n('x1_mug_1', 'kitchen', null, "It's her mug. The chip in the rim is from me. The brown line inside doesn't wash out anymore. She won't use another one.", 'x1_mug_2', P('mug'));
  m('x1_mug_2', 'kitchen', 'neutral', "It's Tuesday. I'm washing my hair. Don't touch anything while I'm in there. I'll know.", 'x1_kitchen');

  // hub 1
  n('x1_kitchen', 'kitchen', null, "The bathroom door sticks, then it shuts. The pipes start knocking. I've got the kitchen until the water stops.", [
    spot('stain', 'The stain', 'x1_k_stain_1', 'WALL'),
    spot('toaster', 'The toaster', 'x1_k_toaster', 'RAISIN'),
    spot('sink', 'The dishes', 'x1_k_sink_1', 'MUG'),
    spot('window', 'The window', 'x1_k_window'),
    spot('table', 'The table', 'x1_k_table', 'CRACKERS'),
    spot('fridge', 'The fridge', 'x1_k_fridge_1', 'MILK'),
    late(spot('drawer', 'The drawer', 'x1_k_drawer_1', 'LIST')),
    out(c('Go see about the phone.', 'x1_ring_1'), "PHONE")
  ], hub(3, 'x1_k_call', "The water's off."));
  m('x1_k_call', 'kitchen', null, "The phone's going. Get it. I've got soap in my hair.", 'x1_ring_1');
  n('x1_k_stain_1', 'kitchen', null, "In September I could cover the stain with one hand. Now I try it with two. The middle's cold and it gives a bit.", [
    rub('Scrub it. Hold down.', 'x1_k_stain_2'),
    c('Leave it.', 'x1_kitchen')
  ], P('stain'));
  n('x1_k_stain_2', 'kitchen', null, "Now it's wider, and there's pencil under the paper. Little lines, in fives. Somebody before us was counting something.", 'x1_kitchen', { prop: 'stain', rubbed: true });
  // only once you've been here before
  n('x1_k_drawer_1', 'kitchen', null, "The middle drawer's been painted shut since we moved in. It's open an inch.", 'x1_k_drawer_2');
  n('x1_k_drawer_2', 'kitchen', null, "Takeout menus, a dead battery, and an envelope with Mara's writing on it. NOSE. FUNNEL. PLATES. SIGHS. Then PLATES again.", 'x1_k_drawer_3');
  n('x1_k_drawer_3', 'kitchen', null, "I'm on the second side before I see it's me.", [
    c('Put it back how it was.', 'x1_k_drawer_back', DENY),
    c('Get a pencil. Cross out FUNNEL.', 'x1_k_drawer_cross', RESENT)
  ]);
  n('x1_k_drawer_back', 'kitchen', null, "It won't shut all the way. She'll know somebody's been in it.", 'x1_kitchen');
  n('x1_k_drawer_cross', 'kitchen', null, "I only did that once. The pencil's in the drawer next to the list. It's been sharpened.", 'x1_kitchen');
  n('x1_k_toaster', 'kitchen', null, "Only the left side heats. There's wet plaster in the crumb tray, and a raisin. We don't buy raisin bread. Somebody else has been up here.", 'x1_kitchen', P('toaster'));
  n('x1_k_sink_1', 'kitchen', null, "Saturday's soup is still in the pan, with a skin on it. Her mug's at the bottom. There's grey fuzz where the lip goes.", [
    rub('Scrub her mug. Hold down.', 'x1_k_sink_mug'),
    c('Wash mine. Leave hers.', 'x1_k_sink_mine', RESENT),
    c('Eat the soup so it\'s gone.', 'x1_k_sink_soup', DENY)
  ], P('mug'));
  n('x1_k_sink_mug', 'kitchen', null, "The fuzz comes off. The brown doesn't. It only goes round. I've made a ring that wasn't there.", 'x1_kitchen', { prop: 'mug', rubbed: true });
  n('x1_k_sink_mine', 'kitchen', null, "One bowl and a spoon. It takes a minute. Now there's just hers, and it looks like I did it on purpose.", 'x1_kitchen');
  n('x1_k_sink_soup', 'kitchen', null, "I eat it cold, standing up. It's been next to that wall since Saturday and it tastes of damp. I finish it.", 'x1_kitchen');
  n('x1_k_window', 'kitchen', null, "There's black along the bottom of the window frame. I cleaned it on Sunday. It's back, and it's gone up past the latch.", [
    c('Wipe it down.', 'x1_k_wipe'),
    c('Pull the curtain over it.', 'x1_k_curtain', DENY)
  ]);
  n('x1_k_wipe', 'kitchen', null, "It comes off on the cloth. It's purple when it's wet. The wood's soft underneath.", 'x1_kitchen');
  n('x1_k_curtain', 'kitchen', null, "The curtain's stuck to the glass at the bottom. I pull it across anyway.", 'x1_kitchen');
  n('x1_k_table', 'kitchen', null, "We keep the saltines on the table because the cupboard's damp. She goes through and takes the whole ones. I get the broken ones.", 'x1_kitchen', P('saltines'));
  n('x1_k_fridge_1', 'kitchen', null, "There's the cheap milk, and the good milk carton next to it. She finished the good milk and put the carton back empty.", [
    flag('FUNNEL', c('Fill it up with the cheap stuff.', 'x1_k_fridge_fill', DENY)),
    c("Leave it where she'll see it.", 'x1_k_fridge_leave', RESENT)
  ]);
  n('x1_k_fridge_fill', 'kitchen', null, "I use the funnel. It looks the same. It doesn't smell the same.", 'x1_kitchen');
  n('x1_k_fridge_leave', 'kitchen', null, "I put it at the front, so it's the first thing she sees.", 'x1_kitchen');

  // the phone. It stops by itself if nobody does anything
  n('x1_ring_1', 'hallway', null, "The phone's ringing in the hall. The wallpaper's come loose behind it. It moves a bit with every ring.", [
    c('Pick it up.', 'x1_ring_pick'),
    c('Let it ring.', 'x1_ring_let', DENY),
    c('Turn the ringer off.', 'x1_ring_off', RESENT)
  ], { prop: 'machine', ring: { sound: 'ring', to: 'x1_ring_let', ms: 11000 } });
  n('x1_ring_pick', 'hallway', null, "It's Denise from the shop. She asks when Mara's coming back to work. Then she asks for the shop keys again.", 'x1_ring_pick_2');
  m('x1_ring_pick_2', 'hallway', null, "Who was that.", [
    c('"Denise wants her keys."', 'x1_msg_denise', RESENT),
    c('"Wrong number."', 'x1_msg_wrong', DENY)
  ]);
  m('x1_msg_denise', 'hallway', null, "Tell her I mailed them.", 'x1_wet_1');
  m('x1_msg_wrong', 'hallway', null, "You were on there three minutes.", 'x1_wet_1');
  n('x1_ring_let', 'hallway', null, "It rings eleven times. Then the machine gets it. It's the landlord. He says a guy's coming to look at the wall on Thursday.", 'x1_ring_let_2');
  m('x1_ring_let_2', 'hallway', null, "What Thursday. I don't want anybody in here.", 'x1_wet_1');
  n('x1_ring_off', 'hallway', null, "I turn the wheel on the side until it stops. The light keeps blinking. The table's wet underneath it.", 'x1_ring_off_2');
  m('x1_ring_off_2', 'hallway', null, "Leave it off. It goes right through my head.", 'x1_wet_1');
  n('x1_wet_1', 'hallway', 'soft', "She comes out with her hair wet and combed flat over the front. I can see her scalp through it. She sees me looking.", 'x1_wet_2');
  m('x1_wet_2', 'hallway', 'neutral', "The wall's wet behind the phone now. Go down and see if he's put anything up about it. If there's bills I don't want to know.", 'x1_st_1');

  n('x1_st_1', 'stairwell', null, "The stairwell light's on a button. You get ninety seconds. It goes off when I'm on the second landing. I feel for the wall and it's damp.", 'x1_st_2');
  n('x1_st_2', 'stairwell', null, "There's a new notice. Repairs are delayed until spring. DO NOT CALL OFFICE. DO NOT OPEN WALLS. Somebody's been picking at the plaster next to it.", 'x1_st_3', P('notice'));
  n('x1_st_3', 'stairwell', null, "There's two bills in our mailbox, gas and electric. They both say second notice.", [
    c('Put those two in my coat for now.', 'x1_st_coat', DENY),
    c('Take them up. Put them on top.', 'x1_st_top', RESENT)
  ], P('mail'));
  n('x1_st_coat', 'stairwell', null, "The bills go in my inside pocket. I'll tell her Friday. I said that about the last ones.", 'x1_lv_1');
  n('x1_st_top', 'stairwell', null, "I leave the bills on the kitchen table, face up. When I come back from the bathroom they're face down.", 'x1_lv_1');
  n('x1_lv_1', 'livingroom', 'neutral', "After dinner she takes the couch and I get the arm of it. The wall's cold back here. My shirt's damp when I lean off it.", 'x1_lv_3');
  n('x1_lv_3', 'livingroom', 'neutral', "The weatherman's got little suns up all the way to the weekend. She says it's going to rain. She's rubbing her knee through the blanket.", [
    c('"He says it\'s clear."', 'x1_lv_clear'),
    c('"Then it\'ll rain."', 'x1_lv_rain', DENY),
    c('"It\'s the damp, not the rain."', 'x1_lv_damp', RESENT)
  ]);
  m('x1_lv_clear', 'livingroom', 'annoyed', "He doesn't live in here.", 'x1_lv_plant');
  m('x1_lv_rain', 'livingroom', 'annoyed', "Don't agree with me like that.", 'x1_lv_plant');
  m('x1_lv_damp', 'livingroom', 'glare', "I know what my own knee is. Don't tell me about the damp.", 'x1_lv_plant');
  m('x1_lv_plant', 'livingroom', 'neutral', "And leave my plant alone. You keep touching it. It had one leaf when I got it.", 'x1_talk_1');

  m('x1_talk_1', 'livingroom', 'annoyed', "What. You've had a face on since you came back up.", [
    ask('MUG', '"I found the grey fuzz on your mug."', 'x1_c_mug'),
    ask('MILK', '"You put the empty carton back."', 'x1_c_milk'),
    ask('CRACKERS', '"You take all the whole crackers."', 'x1_c_crackers'),
    ask('LIST', '"I found your list."', 'x1_c_list'),
    c('"It\'s nothing."', 'x1_lv_feet', DENY)
  ], { stare: 'x1_stare' });
  m('x1_stare', 'livingroom', 'glare', "Don't look at the wall. I asked you something.", 'x1_lv_feet', SHAKE);
  m('x1_c_mug', 'livingroom', 'glare', "That's off the dishrag. I rinse it. I rinse it every time.", 'x1_lv_feet', SHAKE);
  m('x1_c_milk', 'livingroom', 'annoyed', "It's not empty. Tip it. There's some in the corner.", 'x1_lv_feet');
  m('x1_c_crackers', 'livingroom', 'neutral', "The broken ones are damp. You don't mind them.", 'x1_lv_feet');
  m('x1_c_list', 'livingroom', 'neutral', "That's private. Why were you in there.", 'x1_c_list_2');
  n('x1_c_list_2', 'livingroom', 'neutral', "I say it's got my nose on it. She says then I should do something about it.", 'x1_lv_feet');
  n('x1_lv_feet', 'livingroom', 'soft', "The heat doesn't work in here. She puts her feet under my leg without asking. They're freezing, and the heels are split.", 'x1_lv_bottle');
  m('x1_lv_bottle', 'livingroom', 'soft', "Don't read into it. I'm cold.", 'x1_lv_numb');
  n('x1_lv_numb', 'livingroom', 'closed', "My leg goes dead. She's asleep with her mouth open, so I don't move it. I can smell the kitchen wall from here.", 'x1_bed');
  n('x1_bed', 'bedroom', null, "My socks are on the bedroom radiator. I left them wet on the bathroom floor. She's dried them and she hasn't said so. I don't bring it up.", 'x1_lock_1', P('radiator'));
  m('x1_lock_1', 'bedroom', null, "Is the door locked.", 'x1_lock_2');
  n('x1_lock_2', 'hallway', null, "I say yes. Then I go down the hall and lock it.", 's2_transition');

  // ------------------------------------------------------------------ ACT 2. December, a Sunday and after.
  decay = 1;

  // the fight
  n('x2_f_1', 'bathroom', 'away', "She's got the kitchen scissors in her robe pocket. She's had them the whole time. There's a knot behind her ear and she wants it out.", 'x2_f_2');
  m('x2_f_2', 'bathroom', 'neutral', "You do it. I can't see back there.", 'x2_f_3');
  n('x2_f_3', 'bathroom', 'closed', "It takes nine or ten cuts. The skin's red under it and it smells. She keeps very still.", 'x2_f_4');
  n('x2_f_4', 'bathroom', 'soft', "She holds out her hand and I put the knot in it. There's a bit of scab on the end.", 'x2_f_5');
  m('x2_f_5', 'bathroom', 'soft', "That's from the pillow. That's not from me.", 'x2_bath');

  // the hair-washing
  n('x2_w_1', 'bathroom', null, "We've got two buckets. One sits under the drip and one's clean. I'm holding the drip one. I put it back and get the other one.", 'x2_w_2', P('bucket'));
  n('x2_w_2', 'bathroom', 'closed', "She hangs her head over the tub and I pour. It runs off grey, then sort of tan. I'm doing it too fast.", 'x2_w_3');
  m('x2_w_3', 'bathroom', 'closed', "That hurts. Do it slower.", 'x2_w_4');
  n('x2_w_4', 'bathroom', 'closed', "It's coming out in my fingers in little loops. I wipe them on the inside of my shirt. She asks what I'm stopping for.", [
    c('"Soap in my eye."', 'x2_w_soap', DENY),
    c('"You\'re shedding."', 'x2_w_shed', RESENT)
  ]);
  m('x2_w_soap', 'bathroom', 'soft', "There's no soap in your eye. What did you see.", 'x2_w_5');
  m('x2_w_shed', 'bathroom', 'glare', "So are you. Look at that drain. That's all you, that drain.", 'x2_w_5', SHAKE);
  m('x2_w_5', 'bathroom', 'away', "Give me the towel. We're done. It's only running grey because of the pipe.", 'x2_bath');

  // the one where nobody says anything
  n('x2_q_1', 'bathroom', 'away', "I turn it off. The pipe keeps running for a while behind the tiles. We both look at the faucet.", 'x2_q_2');
  m('x2_q_2', 'bathroom', 'neutral', "It's coming out brown. Did you see that.", 'x2_q_3');
  n('x2_q_3', 'bathroom', 'neutral', "I say it's always a bit brown. She says it wasn't last week. She wipes her hands down her robe and goes to lie down.", 'x2_bath');

  // hub 2
  n('x2_bath', 'bathroom', null, "She's gone to lie down. I shut the door and sit on the edge of the tub. The wall's sweating.", [
    spot('mirror', 'Behind the mirror', 'x2_b_mirror', 'PILLS'),
    spot('sink', 'The sink', 'x2_b_sink', 'HAIR'),
    spot('tub', 'The tub', 'x2_b_tub', 'SOAP'),
    spot('bucket', 'That bucket', 'x2_b_bucket_1'),
    spot('tiles', 'The tiles', 'x2_b_tiles'),
    spot('towels', 'The towels', 'x2_b_towels', 'TOWEL'),
    out(c("Someone's knocking. Go and see.", 'x2_v_1'), "FRONT DOOR")
  ], hub(3, 'x2_b_call', "Somebody's on the stairs."));
  n('x2_b_call', 'bathroom', null, "Somebody's knocking. It's Denise. She's saying Mara's name through the door.", 'x2_v_1');
  n('x2_b_mirror', 'bathroom', null, "Aspirin, her tweezers, and a bottle from the drugstore with her name on it. I tip it out and count. Thirty. It was thirty last week.", 'x2_bath');
  n('x2_b_sink', 'bathroom', null, "Her brush is on the edge of the sink. I clean it out with my fingers and it takes a while. I hide what I get in the trash, under a tissue.", 'x2_bath', P('hairbrush'));
  n('x2_b_tub', 'bathroom', null, "The shampoo's still up to the pen mark. I made the mark in November, to see if she was washing. I haven't told her.", 'x2_bath');
  n('x2_b_bucket_1', 'bathroom', null, "This bucket's for the drip. It used to take four days to fill. This time it took two. Neither of us has said so.", [
    c('Empty it.', 'x2_b_bucket_empty', DENY),
    c('Slide it back. See if she does it.', 'x2_b_bucket_leave', RESENT)
  ], P('bucket'));
  n('x2_b_bucket_empty', 'bathroom', null, "It's brown and it smells of metal. I tip it down the tub and run the tap after. It leaves a ring.", 'x2_bath');
  n('x2_b_bucket_leave', 'bathroom', null, "It's an inch off the top. I push it back with my foot and it slops over. My sock's brown after.", 'x2_bath');
  n('x2_b_tiles', 'bathroom', null, "The grout's gone black along the floor. I went at it last week with her old toothbrush. It's come back further up.", [
    c('Put it back in the cup.', 'x2_b_tiles_cup', DENY),
    c('Throw it out.', 'x2_b_tiles_out', RESENT)
  ]);
  n('x2_b_tiles_cup', 'bathroom', null, "I put it back in the cup, next to mine. The bristles are still black.", 'x2_bath');
  n('x2_b_tiles_out', 'bathroom', null, "Now there's one brush in the cup. She'll say I did it to make a point.", 'x2_bath');
  n('x2_b_towels', 'bathroom', null, "The floor towel's got black spots on it. She's hung it up next to ours. I've been drying my face on it since Wednesday.", 'x2_bath');

  // Denise
  m('x2_v_1', 'hallway', 'glare', "Don't open it.", 'x2_v_2', SHAKE);
  n('x2_v_2', 'hallway', 'annoyed', "Through the peephole it's Denise, holding a dish. Mara tells me to say she's out. She says it loud enough to hear. Denise looks right at the door.", 'x2_v_3');
  m('x2_v_3', 'hallway', 'glare', "Say I'm asleep. Don't let her see me.", [
    c('"She\'s asleep, Denise."', 'x2_v_asleep', DENY),
    c('"She\'s right behind me, Denise."', 'x2_v_here', RESENT)
  ]);
  n('x2_v_asleep', 'hallway', 'away', "I tell her through the gap with the chain on. It's two in the afternoon. Denise asks what that smell is.", 'x2_v_4');
  m('x2_v_here', 'hallway', 'glare', "I'm sick, Denise. Don't look over here. Go home.", 'x2_v_4');
  n('x2_v_4', 'hallway', null, "Denise asks about the shop keys. They're on the hook behind ours, right next to my head.", [
    c('"We\'re still looking for them."', 'x2_v_5', DENY),
    c('"They\'re right here, Denise."', 'x2_c_keys', RESENT)
  ], P('keys'));
  m('x2_c_keys', 'hallway', 'glare', "Those aren't hers. Those are ours. Shut the door.", 'x2_c_keys_2', SHAKE);
  n('x2_c_keys_2', 'hallway', 'glare', "She's got her hand flat over the hook. There's purple under her nails. Denise sees it. She says there's no rush about the keys.", 'x2_v_5');
  n('x2_v_5', 'hallway', null, "I don't take the chain off. The dish won't fit through the gap. Denise puts it down on the mat and says Mara should call her.", 'x2_v_6');
  m('x2_v_6', 'kitchen', 'annoyed', "There's raisins in it. She puts raisins in everything. Get rid of it.", [
    c('Scrape it into the trash.', 'x2_v_scrape', DENY),
    c('Eat it over the sink.', 'x2_v_eat', RESENT)
  ]);
  n('x2_v_scrape', 'kitchen', 'neutral', "It's still hot. We haven't had anything hot since Thursday. I scrape it out and she watches me do it.", 'x2_v_7');
  n('x2_v_eat', 'kitchen', 'glare', "I eat it standing up, with the big spoon. It's still warm in the middle. She watches me do it and swallows when I swallow.", 'x2_v_7');
  m('x2_v_7', 'kitchen', 'away', "How'd Denise look.", 'x2_v_8');
  n('x2_v_8', 'kitchen', 'away', "I say she looked tired. She didn't. Her hair was clean.", 'x2_v_9');
  m('x2_v_9', 'kitchen', 'soft', "You had to think about that.", 'x2_r_1');

  // the rent
  n('x2_r_1', 'livingroom', 'away', "Thursday I count the rent out on the coffee table. It's thirty-eight short. I count it again with my lips moving.", 'x2_r_2', FLICKER);
  n('x2_r_2', 'livingroom', 'neutral', "There's a new jar of face cream by her foot. She's left the price on. Thirty-eight dollars. The skin's come up red where she's used it.", 'x2_r_3');
  m('x2_r_3', 'livingroom', 'annoyed', "What. It was on sale.", [
    c('"Did I say anything."', 'x2_r_say', RESENT),
    c('"I probably counted wrong."', 'x2_r_wrong', DENY)
  ], { stare: 'x2_stare' });
  m('x2_stare', 'livingroom', 'glare', "Don't look over there. If you're going to say it, say it to me.", 'x2_r_4', SHAKE);
  m('x2_r_say', 'livingroom', 'glare', "You counted it twice.", 'x2_r_4');
  m('x2_r_wrong', 'livingroom', 'neutral', "You lose your place around sixty. You always have.", 'x2_r_4');
  n('x2_r_4', 'hallway', null, "Then the landlord's on the phone. He says the guy came, that Thursday. He knocked for ten minutes and he could hear a television.", 'x2_r_5', P('machine'));
  n('x2_r_5', 'hallway', null, "I was at work that Thursday. In the other room Mara turns the sound down. The landlord asks how the wall is.", [
    c('"About the same."', 'x2_r_same', DENY),
    c('"Bigger. It\'s wet."', 'x2_r_wet', RESENT)
  ]);
  n('x2_r_same', 'hallway', null, "The landlord says good. He says leave it alone, then. He says don't paint over it.", 'x2_r_6');
  n('x2_r_wet', 'hallway', null, "The landlord asks how wet. I say my thumb goes in. He says put a bucket under it. Then he asks where the rent is.", 'x2_r_6');
  m('x2_r_6', 'livingroom', 'away', "He knocked. I wasn't going to open it. He'd have looked at me.", 'x2_talk_1');

  n('x2_talk_1', 'livingroom', 'neutral', "The heater's on low. She's picking the skin off her thumb. She hasn't snapped at me for an hour.", [
    ask('PILLS', '"I counted your pills. Same number."', 'x2_c_pills'),
    ask('HAIR', '"Your hair\'s coming out."', 'x2_c_hair'),
    ask('SOAP', '"I put a pen mark on the shampoo."', 'x2_c_soap'),
    ask('RAISIN', '"There was a raisin in the toaster. Who was here."', 'x2_c_raisin'),
    c('Leave her be.', 'x2_n_1', DENY)
  ]);
  m('x2_c_pills', 'livingroom', 'glare', "You counted them.", 'x2_c_pills_2', SHAKE);
  n('x2_c_pills_2', 'livingroom', 'away', "She says they make her tongue swell up. It's the first I've heard of it. I ask since when. She says since the first one.", 'x2_n_1');
  m('x2_c_hair', 'livingroom', 'annoyed', "It's the water. It comes out brown. You wash in it too.", 'x2_n_1');
  m('x2_c_soap', 'livingroom', 'annoyed', "I saw it. What do you do, go in after me and check.", 'x2_n_1');
  m('x2_c_raisin', 'livingroom', 'closed', "Denise came up. Once. She wanted to see how I looked.", 'x2_c_raisin_2');
  n('x2_c_raisin_2', 'livingroom', 'away', "That was October. I ask why she didn't tell me. She says because of the face I'm making.", 'x2_n_1');

  // the bad night
  n('x2_n_1', 'bedroom', null, "It's ten past three. The radiator's banging. Mara's sitting up. She says it started as soon as I fell asleep.", [
    note('PILLS', c('Get down there and look.', 'x2_n_look')),
    c('Throw a sock over it.', 'x2_n_sock', RESENT),
    c('Let it bang.', 'x2_n_let', DENY)
  ], { prop: 'radiator', fx: 'flicker', ring: { sound: 'bang', to: 'x2_n_let', ms: 11000 } });
  n('x2_n_look', 'bedroom', null, "I lie with my face by the pipe. There's pills under there in the dust, nine or ten. They've gone soft on the side that's near the heat.", 'x2_n_3');
  n('x2_n_sock', 'bedroom', 'away', "It bangs the same. The sock's wet through in a minute. There's brown running down the wall behind the pipe.", 'x2_n_3');
  n('x2_n_let', 'bedroom', 'away', "It does six, then a gap, then six. She says the next one just before it comes.", 'x2_n_3');
  m('x2_n_3', 'bedroom', 'neutral', "Put the lamp on. And leave it on. I'm looking at something.", 'x2_n_4');
  n('x2_n_4', 'bedroom', 'neutral', "She's looking at the paper over the bed. It's bubbled a little. It did that last winter too. There's sweat on her lip and I can see my breath.", [
    ask('PILLS', '"You\'re not taking your pills."', 'x2_c_night'),
    c('"It\'s just the damp. Lie down."', 'x2_n_damp', DENY),
    flag('CHAIR', c('"I\'ve got work in the morning."', 'x2_n_work', RESENT))
  ]);
  m('x2_c_night', 'bedroom', 'away', "They make me sick. I put them where I thought you wouldn't look.", 'x2_n_5');
  m('x2_n_damp', 'bedroom', 'annoyed', "I know it's the damp. I'm only looking.", 'x2_n_5');
  m('x2_n_work', 'bedroom', 'glare', "So go to sleep. You're so good at it.", 'x2_n_5');
  n('x2_n_5', 'bedroom', 'away', "I move the clothes off the chair and sit in it. The seat's damp. I stay there so she can see I'm awake.", [
    { flag: 'CHAIR', next: 'x2_n_nose' },
    { next: 'x2_n_smell' }
  ]);
  m('x2_n_nose', 'bedroom', 'glare', "You breathe through your mouth now. All day. So you don't have to smell me.", 'x2_n_nose_2');
  n('x2_n_nose_2', 'bedroom', 'glare', "I tell her I've got a cold. I breathe through my nose for a while so she can hear me do it.", 'x2_n_6');
  m('x2_n_smell', 'bedroom', 'neutral', "You'd tell me if I smelled.", 'x2_n_smell_2');
  n('x2_n_smell_2', 'bedroom', 'neutral', "I say sure I would. She lifts her arm and sniffs her sleeve, and looks at me the whole time she's doing it.", 'x2_n_6');
  n('x2_n_6', 'bedroom', 'closed', "She's asleep around five, sitting up, with her mouth open. I tip her down onto the pillow a bit at a time. She's got hold of my cuff.", 'x2_n_7');
  m('x2_n_7', 'bedroom', 'soft', "You stayed up. You look awful.", 's3_transition');

  // ------------------------------------------------------------------ ACT 3. January, probably.
  decay = 2;

  m('x3_p_1', 'kitchen', 'glare', "So go get some, if it bothers you so much. They're open till eleven.", 'x3_go');
  n('x3_b_1', 'kitchen', 'neutral', "I look at the wall instead. Another strip's come down behind her chair since this morning.", 'x3_b_2');
  m('x3_b_2', 'kitchen', 'away', "They're open till eleven. I'm only saying.", 'x3_go');
  n('x3_go', 'kitchen', 'away', "I've got one arm in my coat. She's lining the sleeve up with the edge of the table.", [
    c('Go now.', 'x3_st', RESENT),
    c('Take the coat off. Sit down.', 'x3_s_1', DENY)
  ]);

  // stay
  n('x3_s_1', 'kitchen', null, "I have one of the broken ones. It bends before it snaps. I say 'mm.'", 'x3_s_2', P('saltines'));
  m('x3_s_2', 'kitchen', 'annoyed', "You're getting crumbs on my side.", 'x3_s_3');
  n('x3_s_3', 'kitchen', 'away', "I get up to rinse a glass. When I turn around two more of the broken ones are gone and she's brushing off her front.", 'x3_pw_1');

  // hub 3: go
  n('x3_st', 'stairwell', null, "The store took six minutes. I got two boxes. Now I'm at the bottom of the stairs with the bag and I haven't started up them.", [
    spot('mailboxes', 'The mailbox', 'x3_t_mail', 'BILLS'),
    spot('stairs', 'The stairs', 'x3_t_stairs', 'STAIRS'),
    spot('window', 'The window', 'x3_t_window', 'LIGHT'),
    spot('notice', 'The notice', 'x3_t_notice', 'NOTICE'),
    spot('bulb', 'The light', 'x3_t_bulb'),
    spot('bags', 'The trash', 'x3_t_bags'),
    out(c('Go up.', 'x3_up_1'), "GO UP")
  ], hub(3, 'x3_t_call', "The light's about to go.", { fx: 'flicker' }));
  m('x3_t_call', 'stairwell', null, "What are you doing down there. Come up.", 'x3_up_1');
  n('x3_t_mail', 'stairwell', null, "Our mailbox won't shut. There's one from Edison stamped FINAL. I push it down to the back where the flyers are.", 'x3_st', P('mail'));
  n('x3_t_stairs', 'stairwell', null, "I sit on the fourth step, because the third one's wet. I sat here an hour last week. I told her the bus was late.", 'x3_st');
  n('x3_t_window', 'stairwell', null, "If you lean you can see our kitchen from here. It's the one with no light on. She's at the table. She hasn't moved since I left.", 'x3_st');
  n('x3_t_notice', 'stairwell', null, "Somebody's written WHEN across the notice. That's Mara's W. She told me she hasn't been down these stairs since before the holidays.", 'x3_st', P('notice'));
  n('x3_t_bulb', 'stairwell', null, "The bulb's gone dim. There's brown water sitting in the bottom of the glass.", [
    c('Unscrew it. Tip it out.', 'x3_t_tip', RESENT),
    c('Leave it. Hold the rail.', 'x3_st', DENY)
  ]);
  n('x3_t_tip', 'stairwell', null, "It's hot, so I use my sleeve. It's brighter after. Now I can see how far down the stairs the stain's come.", 'x3_st');
  n('x3_t_bags', 'stairwell', null, "Our bag from last week's still here. It's leaked. Denise's foil is sticking out of the top, where she'd see it.", [
    c('Push the foil down.', 'x3_t_foil', DENY),
    c('Leave it sticking out.', 'x3_t_leave', RESENT)
  ]);
  n('x3_t_foil', 'stairwell', null, "It won't stay down. I turn the whole bag to face the wall.", 'x3_st');
  n('x3_t_leave', 'stairwell', null, "If Denise sees it she'll stop coming. Mara would like that.", 'x3_st');

  m('x3_up_1', 'kitchen', 'annoyed', "What took you.", [
    c('"There was a line."', 'x3_up_line', DENY),
    c('"Nothing. I walked."', 'x3_up_no'),
    ask('STAIRS', '"I sat on the stairs."', 'x3_up_stairs'),
    ask('LIGHT', '"You had the light off."', 'x3_c_light')
  ]);
  m('x3_up_no', 'kitchen', 'neutral', "Then you're slow.", 'x3_up_2');
  m('x3_c_light', 'kitchen', 'away', "It hurts my eyes.", 'x3_up_2');
  m('x3_up_line', 'kitchen', 'neutral', "At ten at night. For crackers.", 'x3_up_2');
  m('x3_up_stairs', 'kitchen', 'away', "You'd rather sit on the stairs than be in here.", 'x3_up_2');
  n('x3_up_2', 'kitchen', 'neutral', "She goes through the first sleeve and lines up the whole ones. She gets nine. I carried that bag flat the entire way.", 'x3_pw_1');

  // the power cut
  n('x3_pw_1', 'kitchen', null, "Tuesday the lights go out on the whole block. The fridge stops. Now I can hear the drip. It's coming from two places.", 'x3_pw_2', FLICKER);
  m('x3_pw_2', 'kitchen', 'neutral', "Stay there. You'll step in it.", 'x3_pw_3');
  n('x3_pw_3', 'kitchen', 'soft', "I light the stove and she holds her hands out to it. The skin's split between her fingers. She sees me look. She doesn't pull them back.", 'x3_pw_4');
  m('x3_pw_4', 'kitchen', 'soft', "It doesn't hurt. It looks worse than it is.", [
    c('Get the face cream. Put some on.', 'x3_pw_cream'),
    c('"It looks bad, Mara."', 'x3_pw_bad', RESENT)
  ]);
  m('x3_pw_cream', 'kitchen', 'soft', "Not that much. That was thirty-eight dollars.", 'x3_pw_5');
  m('x3_pw_bad', 'kitchen', 'closed', "I know what it looks like. Don't start.", 'x3_pw_5');
  n('x3_pw_5', 'kitchen', 'neutral', "Around six the lights come back on. The stain's past the window. She turns her chair so she's got her back to it.", 'x3_lv_1');

  n('x3_lv_1', 'livingroom', 'away', "By the end of the month she's on the couch for good. It's her back. The drip bucket's on the floor by her head.", 'x3_lv_2', FLICKER);
  m('x3_lv_2', 'livingroom', 'annoyed', "I'm going to the bathroom. By myself. Don't stand outside it.", 'x3_living');

  // hub 4
  n('x3_living', 'livingroom', null, "It takes her a while to get down the hall. I hear the bolt, then the tap. I stand on the rug with my hands in my pockets.", [
    spot('tv', 'The TV', 'x3_l_tv', 'WEATHER'),
    spot('couch', 'The couch', 'x3_l_couch'),
    spot('shelf', 'The shelf', 'x3_l_shelf', 'PHOTO'),
    spot('plant', 'Her plant', 'x3_l_plant', 'LEAF'),
    spot('window', 'The window', 'x3_l_window'),
    spot('ceiling', 'The ceiling', 'x3_l_ceiling', 'WALL'),
    out(c("That's the bolt. She's coming back.", 'x3_a_1'), "SHE'S BACK")
  ], hub(3, 'x3_l_call', "That's the tap off."));
  n('x3_l_call', 'livingroom', null, "That's the bolt. I put everything back and stand where I was.", 'x3_a_1');
  n('x3_l_tv', 'livingroom', null, "It's the same weatherman in the same tie, with the same little suns. The picture jumps in the same place it did yesterday.", 'x3_living');
  n('x3_l_couch', 'livingroom', null, "There's a dent in the couch where she lies. I put my hand in it. It's wet through, and there's hair stuck to it.", [
    c('Put a towel down.', 'x3_l_towel', DENY),
    c('Turn the cushion over.', 'x3_l_turn', RESENT)
  ]);
  n('x3_l_towel', 'livingroom', null, "I put a towel down. It's wet before I've got it flat.", 'x3_living');
  n('x3_l_turn', 'livingroom', null, "The other side's black. I turn it back.", 'x3_living');
  n('x3_l_shelf', 'livingroom', null, "She's put the ferris wheel photo face down. The damp's got in on my side. It's gone purple up to my neck.", [
    rub('Wipe the damp off. Hold down.', 'x3_l_shelf_2'),
    c('Put it back face down.', 'x3_living', DENY)
  ], P('photo'));
  n('x3_l_shelf_2', 'livingroom', null, "The damp comes off on my thumb and so does my face. Hers is still there.", 'x3_living', { prop: 'photo', rubbed: true });
  n('x3_l_plant', 'livingroom', null, "I touch one of the leaves on her plant and it comes off. I hold it up against the stem for a second. Then I put it in my pocket.", 'x3_living', P('plant'));
  n('x3_l_window', 'livingroom', null, "There's ice on the inside of the window. She's been scratching at it. There's a piece of fingernail stuck in it.", [
    c('Pick it out.', 'x3_l_nail', RESENT),
    c('Leave it in there.', 'x3_living', DENY)
  ]);
  n('x3_l_nail', 'livingroom', null, "There's blood on one end. She's had that hand up her sleeve all day.", 'x3_living');
  n('x3_l_ceiling', 'livingroom', null, "There's a brown ring on the ceiling. She says upstairs let their tub run over. It could be that. I haven't asked them.", 'x3_living');

  // the plant
  n('x3_a_1', 'livingroom', 'away', "She's at the window with the plant before I can sit down. There's dirt on her chin.", 'x3_a_2');
  m('x3_a_2', 'livingroom', 'glare', "What did you do to it. You stopped watering it.", [
    c('"I water it every Sunday."', 'x3_a_sunday', RESENT),
    c('"I must have forgot."', 'x3_a_forgot', DENY)
  ]);
  m('x3_a_sunday', 'livingroom', 'annoyed', "What are you doing it Sundays for. I do it Tuesdays.", 'x3_a_3');
  m('x3_a_forgot', 'livingroom', 'annoyed', "Well, I didn't. I've done it every Tuesday.", 'x3_a_3');
  n('x3_a_3', 'livingroom', null, "I've done it every Sunday since we got it. I tip the pot and brown water runs out on the rug. The dirt smells the same as the wall.", 'x3_a_4', P('plant'));
  m('x3_a_4', 'livingroom', 'glare', "You drowned it.", [
    c('"It might come back."', 'x3_a_back', DENY),
    c('"We both did."', 'x3_a_both', RESENT),
    c('Pick it up. Take it out to the trash.', 'x3_a_out', { denial: 1, resentment: 1 }),
    ask('LEAF', '"One came off in my hand."', 'x3_c_leaf')
  ], { fx: 'micro_shake', stare: 'x3_stare' });
  m('x3_stare', 'livingroom', 'glare', "Don't you look over there. Look what you did.", 'x3_a_5', SHAKE);
  m('x3_c_leaf', 'livingroom', 'glare', "Where is it. Give it here.", 'x3_c_leaf_2');
  n('x3_c_leaf_2', 'livingroom', 'glare', "It's gone soft in my pocket. She holds it up against the stem, same as I did.", 'x3_a_5');
  m('x3_a_back', 'livingroom', 'away', "It's mush. Put your finger in it. Go on.", 'x3_a_5');
  m('x3_a_both', 'livingroom', 'annoyed', "I was doing it first.", 'x3_a_5');
  m('x3_a_out', 'livingroom', 'glare', "Put it down. Put that down. That's mine.", 'x3_a_5');
  m('x3_a_5', 'livingroom', 'soft', "It had one leaf when I got it.", 'x3_a_6');
  n('x3_a_6', 'livingroom', 'away', "She keeps the pot on her lap all through the weather. It's getting on her robe.", 'x3_talk_1');

  m('x3_talk_1', 'livingroom', 'away', "Turn that up. He's going to do the weekend.", [
    ask('WEATHER', '"It\'s the same show, Mara."', 'x3_c_weather'),
    ask('WALL', '"The purple stain spread past the toaster."', 'x3_c_wall'),
    ask('NOTICE', '"That\'s your W on the notice."', 'x3_c_notice'),
    ask('PHOTO', '"You turned our picture over."', 'x3_c_photo'),
    c('Turn it up.', 'x3_a_7', DENY)
  ]);
  m('x3_c_weather', 'livingroom', 'soft', "It's a tape. I like that one.", 'x3_c_weather_2');
  n('x3_c_weather_2', 'livingroom', 'soft', "There's a little red light under the set. It's been clear all week since November.", 'x3_a_7');
  m('x3_c_wall', 'livingroom', 'glare', "So call him. Call the bastard. You never call him. You just stand there and look at it.", 'x3_c_wall_2', SHAKE);
  n('x3_c_wall_2', 'livingroom', 'away', "I don't call him. She looks up at the ceiling, then at me, to see if I've seen that one.", 'x3_a_7');
  m('x3_c_notice', 'livingroom', 'closed', "I was only going to look.", 'x3_c_notice_2');
  n('x3_c_notice_2', 'livingroom', 'closed', "In her robe. She says she got as far as the notice and her legs went. She sat there till the light came on again.", 'x3_a_7');
  m('x3_c_photo', 'livingroom', 'annoyed', "I don't look like that anymore. I don't want to see it.", 'x3_a_7');
  n('x3_a_7', 'livingroom', 'away', "There's sleet hitting the window. The weatherman says clear.", [
    { flag: 'FUNNEL', next: 'x3_den_1' },
    { next: 'x3_lock_1' }
  ]);

  // if you went and got the funnel, back in November
  m('x3_den_1', 'livingroom', 'annoyed', "This is the cheap milk.", 'x3_den_2');
  n('x3_den_2', 'livingroom', 'neutral', "I say it's the good milk. I go get the carton and show her the label. I've been filling it out of the other one for weeks.", 'x3_den_3');
  m('x3_den_3', 'livingroom', 'neutral', "I can hear you with the funnel, you know.", 'x3_den_4');
  n('x3_den_4', 'livingroom', 'soft', "She finishes it. She holds the mug out until I take it.", 'x3_lock_1');

  m('x3_lock_1', 'livingroom', 'closed', "Did you do the door.", 'x3_lock_2');
  n('x3_lock_2', 'livingroom', 'closed', "I say I did it. I don't get up. I'm trying to remember if I did it.", 's4_transition');

  // ------------------------------------------------------------------ ACT 4. Still winter.
  decay = 3;

  // hub 5
  n('x4_hall', 'hallway', null, "She's moved into the bedroom. She says the couch had a smell. It's still fourteen steps. I do them along the edge, where the nails are.", [
    spot('calendar', 'The calendar', 'x4_h_calendar', 'DAYS'),
    spot('coats', 'My coat', 'x4_h_coats', 'BILLS'),
    spot('door', 'The front door', 'x4_h_door', 'KEYS'),
    spot('mirror', 'The mirror', 'x4_h_mirror', 'TOWEL'),
    spot('phone', 'The machine', 'x4_h_phone', 'PHONE'),
    spot('floor', 'The floorboards', 'x4_h_floor'),
    out(c('Go on down to the end.', 'x4_call'), "HER ROOM")
  ], hub(4, 'x4_call', "The bed creaks."));
  n('x4_h_calendar', 'hallway', null, "Nobody's crossed off a day since the eleventh of November. I get a pen out. I can't think how many to do.", 'x4_hall', P('calendar'));
  n('x4_h_coats', 'hallway', null, "There's eleven envelopes in the inside pocket of my coat, gas and electric. It hangs crooked. I was going to show her Friday.", 'x4_hall', P('mail'));
  n('x4_h_door', 'hallway', null, "The key hook's coming out of the wall. Ours have the red tag. The shop's don't. They've slid down to one end and got mixed up.", 'x4_hall', P('keys'));
  n('x4_h_mirror', 'hallway', null, "She's hung a towel over the mirror. It's the floor towel.", [
    c('Straighten it.', 'x4_hall', DENY),
    flag('TOWEL', c('Take it down.', 'x4_h_mirror_2'))
  ]);
  n('x4_h_mirror_2', 'hallway', null, "I get as far as my collar. I hang the towel on the coats. She doesn't need to know about it.", 'x4_hall');
  n('x4_h_phone', 'hallway', null, "The machine says 9. The last one's Denise, saying she'll just come by, then.", [
    { run: 1, next: 'x4_h_m_1' },
    { next: 'x4_h_left' }
  ], P('machine'));
  n('x4_h_left', 'hallway', null, "I don't play the other eight.", 'x4_hall');
  // only once you've been here before: the other eight
  n('x4_h_m_1', 'hallway', null, "The button sticks, so it plays the others. Denise. Denise. The landlord. Number four's got a bus going past in it.", 'x4_h_m_2', P('machine'));
  m('x4_h_m_2', 'hallway', null, "It's me. I'm downstairs. I went out. I can't find the button for the light. Come down, will you. I've got a bag.", 'x4_h_m_3', P('machine'));
  n('x4_h_m_3', 'hallway', null, "There's a bit where she waits. I was home. I never heard it ring.", [
    note('MESSAGE', c('Save it.', 'x4_h_m_save')),
    c('Erase it.', 'x4_h_m_erase', DENY)
  ]);
  n('x4_h_m_save', 'hallway', null, "It says 9 again. I turn it down so she won't hear it from the bedroom.", 'x4_hall');
  n('x4_h_m_erase', 'hallway', null, "It says 8. I don't think she remembers leaving it.", 'x4_hall');
  n('x4_h_floor', 'hallway', null, "The third board and the fifth board used to creak. Now they go down and come up slow. There's water in my heel print.", [
    c('Put the bath mat over it.', 'x4_h_mat', DENY),
    c('Leave it for her to find.', 'x4_hall', RESENT)
  ]);
  n('x4_h_mat', 'hallway', null, "The water comes up through the mat. It's purple at the edges.", 'x4_hall');

  m('x4_call', 'hallway', null, "I can hear you standing there.", [
    c('Go in.', 'x4_in'),
    c('"I\'m taking the trash out."', 'x4_d_1', RESENT),
    c('"I\'m just fixing the wallpaper."', 'x4_e_1', DENY),
    have('DAYS', c('"I\'m making the coffee."', 'x4_f_1', DENY))
  ]);
  n('x4_in', 'bedroom', null, "My socks are still on the radiator. They've gone hard and there's dust on them. Neither of us has moved them.", [
    { flag: 'FUNNEL', next: 'x4_in_milk' },
    { flag: 'CHAIR', next: 'x4_in_chair' },
    { next: 'x4_talk_1' }
  ], P('radiator'));
  n('x4_in_milk', 'bedroom', 'closed', "The good milk's by the bed. It's gone thick. She's written CHEAP across the carton.", 'x4_talk_1');
  n('x4_in_chair', 'bedroom', 'closed', "My pillow's on the chair, and my alarm clock. I didn't put them there. There's a towel down on my side of the bed.", 'x4_talk_1');

  n('x4_talk_1', 'bedroom', 'closed', "She's got her eyes shut. Her foot's going, under the blanket.", [
    ask('BILLS', '"There\'s eleven bills in my coat."', 'x4_c_bills'),
    ask('TOWEL', '"That\'s the floor towel on the mirror."', 'x4_c_towel'),
    ask('DAYS', '"It isn\'t November, Mara."', 'x4_c_days'),
    ask('PHONE', '"The machine says nine."', 'x4_c_phone'),
    ask('MESSAGE', '"There\'s one from you on the machine."', 'x4_c_message'),
    c('Straighten the blanket.', 's4_end_1', DENY)
  ]);
  m('x4_c_bills', 'bedroom', 'closed', "I know. I've been through your coat.", 's4_end_1');
  m('x4_c_towel', 'bedroom', 'away', "I know which towel it is.", 's4_end_1');
  m('x4_c_days', 'bedroom', 'neutral', "I know what month it is. Don't tell me what month it is.", 's4_end_1');
  m('x4_c_phone', 'bedroom', 'annoyed', "It's Denise. Leave it. I don't want to hear her voice.", 's4_end_1');
  m('x4_c_message', 'bedroom', 'soft', "Did I get up the stairs.", 'x4_c_message_2');
  n('x4_c_message_2', 'bedroom', 'soft', "I say she must have. She says she doesn't remember going out. She looks at her feet.", 's4_end_1');

  // ENDING A: she's kept a list as well
  n('x4_a_1', 'bedroom', 'glare', "Then she does mine. The breathing. The plates. The way I say 'mm.' The way I look at her hair. She doesn't stop for air.", 'x4_a_2');
  m('x4_a_2', 'bedroom', 'glare', "Go on. Do another one. Do the mug.", 'x4_a_3', SHAKE);
  n('x4_a_3', 'bedroom', 'glare', "I do the mug. It goes past my ear. The handle's still on her finger.", 'end_denial_2');

  // ENDING B: you counted, and you said so
  n('x4_b_1', 'bedroom', 'soft', "She gets the bottle out from under her pillow and holds it out to me. I don't have to count. You can hear it's thirty.", 'end_tired_2');

  // ENDING D: the towel came down, you kept that to yourself, and you sat in the chair. See gates.
  const GLASS = { mirror: true };
  n('x4_m_1', 'bathroom', null, "There's grease on my collar. It's in the same place as hers.", 'x4_m_2', { mirror: true, cut: true, fx: 'flicker' });
  n('x4_m_2', 'bathroom', null, "I push my hair back and it stays where I put it.", 'x4_m_3', GLASS);
  n('x4_m_3', 'bathroom', null, "Her mug's on the edge of the sink. I leave it there.", 'x4_m_4', GLASS);
  m('x4_m_4', 'bathroom', null, "Are you done in there.", 'x4_m_5', GLASS);
  n('x4_m_5', 'bathroom', null, "I say nearly. I'm not doing anything.", null, { mirror: true, fx: 'fade_out', ending: 'ENDING D: THE SAME ROOM' });

  // ENDING G
  m('x4_d_1', 'hallway', null, "What trash. I haven't eaten since Sunday.", 'x4_d_2');
  n('x4_d_2', 'hallway', null, "I've already got my coat on. I take the keys off the hook by feel.", [
    c('Hang the coat back up. Go in.', 'x4_in'),
    c('Pull the front door shut after me.', 'x4_d_3', RESENT)
  ]);
  n('x4_d_3', 'stairwell', null, "I'm on the landing before I notice I didn't bring any trash.", 'x4_d_4');
  n('x4_d_4', 'stairwell', null, "There's no red tag on these. They're the shop keys. Ours are back on the hook, and the door latches by itself.", 'x4_d_5');
  m('x4_d_5', 'stairwell', null, "If you're going, go. Don't stand out there.", 'x4_d_6');
  n('x4_d_6', 'stairwell', null, "That's from right behind the door. It's fourteen steps. She must have gotten up when I did.", [
    c('"Okay."', 'x4_d_okay', DENY),
    c('Wait for her to go back to bed.', 'x4_d_wait', RESENT),
    ask('KEYS', '"I\'ve got the wrong keys."', 'x4_d_keys', true)
  ]);
  m('x4_d_keys', 'stairwell', null, "I know. I heard them.", 'x4_d_7');
  n('x4_d_okay', 'stairwell', null, "I say okay. I don't tell her about the keys. I hear her put her hand on the wall and start back.", 'x4_d_7');
  n('x4_d_wait', 'stairwell', null, "She says it again, louder. It takes her a long time to go back. I count it. I get to fourteen twice.", 'x4_d_7');
  n('x4_d_7', 'stairwell', null, "There's a sleeve of saltines in my coat. They're hers. I bought them Monday and I kept not mentioning it.", 'x4_d_8', P('saltines'));
  n('x4_d_8', 'stairwell', null, "I sit on the fourth step and eat the broken ones. The light goes off. I reach up and push the button and start on the whole ones.", null, { fx: 'fade_out', ending: 'ENDING G: NINETY SECONDS' });

  // ENDING F
  n('x4_e_1', 'hallway', null, "There's most of a roll of wallpaper behind the coats, from whoever was here before us. I mix flour and water in the clean bucket.", 'x4_e_2');
  m('x4_e_2', 'hallway', null, "What is that. What are you putting on it. It stinks.", [
    c('Rinse the bucket out. Go in.', 'x4_in'),
    c('"Go to sleep. It\'s nearly done."', 'x4_e_3', DENY)
  ]);
  n('x4_e_3', 'hallway', null, "I do the worst part first. The wall gives when I press on it, so I stop pressing. I get the stripes to meet.", 'x4_e_4');
  n('x4_e_4', 'hallway', null, "Denise knocks around four. I say Mara's much better. She's eating. She's gone out, you just missed her.", 'x4_e_5');
  m('x4_e_5', 'hallway', null, "Is that the guy about the wall.", 'x4_e_6');
  n('x4_e_6', 'hallway', null, "I say that's the television. Denise looks at my hands. They're all flour. She says the hall looks nice. I give her back her dish.", 'x4_e_7');
  n('x4_e_7', 'kitchen', null, "I wash Mara's mug after and the handle comes off in my hand. There's one in a catalog that's nearly the same. I call the number.", 'x4_e_8', P('mug'));
  n('x4_e_8', 'hallway', null, "The catalog lady says four to six weeks. I say that's no trouble. The top corner of the wallpaper's coming away, so I hold it flat while I spell the street.", null, { fx: 'fade_out', ending: 'ENDING F: FOUR TO SIX WEEKS' });

  // ENDING E. The first morning, made to happen again until it takes. `spiral`: 1 to 2 the wall gets onto them, 2 to 3 they
  // stick to it, 3 there's one of everything. `tag`: whose line it is, once that stops being clear.
  const SP = (spiral, extra) => Object.assign({ spiral }, extra);
  n('x4_f_1', 'kitchen', null, "I go in the kitchen instead and get the pot out. Water, two scoops. It's a Tuesday. We're having coffee.", 'x4_f_2', SP(1.2, FLICKER));
  m('x4_f_2', 'kitchen', 'neutral', "Are you making it or are you staring at the wall.", 'x4_f_3', SP(1.35));
  n('x4_f_3', 'kitchen', 'neutral', "I'm making it. The veins have come off the wall and gone in under her collar. She doesn't brush them off.", 'x4_f_4', SP(1.55));
  n('x4_f_4', 'kitchen', null, "I can see my face in the side of the toaster. They're in my collar too. I pull one and the wall moves.", 'x4_f_5', SP(1.6, { self: true }));
  n('x4_f_5', 'kitchen', null, "I get her mug down. It's in the handle. The handle's warm and I haven't poured anything yet.", 'x4_f_6', SP(1.65, P('mug')));
  m('x4_f_6', 'kitchen', 'neutral', "That's the cheap milk. I can taste it.", [
    c('Leave the pot. Take her back to bed.', 'x4_in'),
    c('Pour it out. Make it again, normal.', 'x4_g_1', DENY)
  ], SP(1.75));
  n('x4_g_1', 'kitchen', 'neutral', "I pour it out and start again. Water, two scoops. It's a Tuesday. I can't turn my head to see the clock.", 'x4_g_2', SP(2.15));
  m('x4_g_2', 'kitchen', 'neutral', "You're leaning on me.", 'x4_g_3', SP(2.35));
  n('x4_g_3', 'kitchen', 'neutral', "I'm not. My shoulder's stuck to the wall behind her. When I pull, the paper comes off with it, and some of the plaster.", 'x4_g_4', SP(2.5));
  m('x4_g_4', 'kitchen', 'neutral', "Stop pulling. That's my arm.", 'x4_g_5', SP(2.62, SHAKE));
  n('x4_g_5', 'kitchen', 'neutral', "There's one mug and we've both got hold of it. I can't tell which fingers to open.", [
    c('Let go of the mug.', 'x4_g_let'),
    c('Make it again. Normal.', 'x4_h_1', DENY)
  ], SP(2.72));
  n('x4_g_let', 'kitchen', 'neutral', "I let go. It stays where it is. One of us says ow.", 'x4_h_1', SP(2.85));
  n('x4_h_1', 'kitchen', 'neutral', "It's Tuesday.", 'x4_h_2', SP(3, { tag: 'both' }));
  m('x4_h_2', 'kitchen', 'neutral', "Still warm.", 'x4_h_3', SP(3, { tag: 'both' }));
  n('x4_h_3', 'kitchen', 'neutral', "Same mug.", 'x4_h_4', SP(3, { tag: 'none' }));
  m('x4_h_4', 'kitchen', 'neutral', "Don't open the\u2014", null, SP(3, { tag: 'none', hard: true, ending: 'ENDING E: UNIGNORABLE' }));

  // ------------------------------------------------------------------ seams and staging for the originals
  const splice = (next) => ({ next });
  const at = (room, mara, prop) => (prop ? { room, mara, prop } : { room, mara });

  BW.EXPANSION = {
    splices: {
      s1_coffee_mara: splice('x1_mug_1'),
      s1_sleep_2: splice('x1_dress_1'),
      s2_sunday_3: splice('x2_f_1'),
      s2_wash_2: splice('x2_w_1'),
      s2_sink_2: splice('x2_q_1'),
      s3_point_3: splice('x3_p_1'),
      s3_buy_2: splice('x3_b_1'),
      s4_transition: splice('x4_hall'),
      end_denial: splice('x4_a_1'),
      end_tired: splice('x4_b_1')
    },
    stage: {
      s1_start: at('kitchen', null, 'stain'),
      s1_mara_1: at('kitchen', 'neutral'),
      s1_mara_2: at('kitchen', 'annoyed'),
      s1_coffee_quiet: at('kitchen', null, 'mug'),
      s1_coffee_mara: at('kitchen', 'annoyed'),
      s1_sleep_snap: at('kitchen', 'glare'),
      s1_sleep_2: at('kitchen', 'away'),
      s2_transition: at('hallway', null, 'calendar'),
      s2_hair_1: at('bathroom', 'away'),
      s2_hair_2: at('bathroom', 'away'),
      s2_hair_3: at('bathroom', 'annoyed'),
      s2_sunday_fight: at('bathroom', 'glare'),
      s2_sunday_2: at('bathroom', 'glare'),
      s2_sunday_3: at('bathroom', 'away'),
      s2_wash_offer: at('bathroom', 'glare'),
      s2_wash_2: at('bathroom', 'soft'),
      s2_sink_silence: at('bathroom', null),
      s2_sink_2: at('bathroom', 'away'),
      s3_transition: at('kitchen', null, 'stain'),
      s3_soup_1: at('kitchen', 'neutral'),
      s3_soup_2: at('kitchen', 'glare'),
      s3_soup_3: at('kitchen', null, 'saltines'),
      s3_point_sleeve: at('kitchen', 'annoyed'),
      s3_point_2: at('kitchen', 'away'),
      s3_point_3: at('kitchen', 'glare'),
      s3_buy_more: at('kitchen', 'annoyed'),
      s3_buy_2: at('kitchen', 'neutral'),
      s4_transition: at('hallway', null),
      s4_end_1: at('bedroom', 'closed'),
      s4_end_2: at('bedroom', 'neutral'),
      s4_end_3: at('bedroom', 'soft'),
      end_denial: at('bedroom', 'glare'),
      end_denial_2: at('bedroom', 'away'),
      end_tired: at('bedroom', 'soft'),
      end_tired_2: at('bedroom', 'away'),
      end_quiet: at('bedroom', null, 'radiator')
    },
    /* what each way out costs. Facts, never totals: a shut choice stays on the screen with the reason in brackets.
       told: brought that up. said: brought up that many things. mute: never brought up anything. clue: found it.
       flag: did that. unsaid: found out and kept quiet. `to` is a different place the same choice can lead. */
    gates: {
      x4_call: {
        x4_d_1: { need: { clue: 'KEYS' }, why: "(You haven't looked at the keys.)" },
        x4_e_1: { need: { mute: true }, why: "(You've brought things up. She won't let you leave it now.)" }
      },
      s4_end_3: {
        end_denial: { need: { said: 4 }, why: "(That takes four things in her face. You've managed {n}.)" },
        end_tired: { need: { told: 'PILLS' }, why: "(You never told her you know about the pills.)" },
        end_quiet: { need: { flag: 'TOWEL', unsaid: 'TOWEL' }, to: 'x4_m_1' }
      }
    },
    /* the second winter, then every one after it. Same scenes, same choices; the lines have worn down.
       `hold` is how long somebody takes to answer, in ms. `fx: 'dip'` is the bulb going once. */
    again: {
      s1_start: [{ text: "The stain behind the toaster got bigger again. Same shape as last time.", fx: 'dip' }, { text: "The stain's where I left it. Bigger.", fx: 'dip', hold: 500 }],
      s1_mara_1: [{ text: "It's the pipe. You're going to say it's not the pipe. It's the pipe.", mara: 'annoyed' }, { text: "Pipe.", mara: 'away', hold: 800 }],
      s1_mara_2: [{ text: "You're doing the wall again. Are you making the coffee or not.", mara: 'annoyed' }, { text: "Coffee or the wall. Pick one.", mara: 'closed', hold: 700 }],
      s1_coffee_quiet: [{ text: "I rinse out the pot. The grey fuzz is back on her mug. I use the same thumb." }, { text: "The grey fuzz is on her mug already. I haven't touched the pot yet." }],
      s1_coffee_mara: [{ text: "Not the cheap milk. I can hear you getting it out." }, { text: "Not that milk.", hold: 700 }],
      s1_sleep_snap: [{ text: "Don't. Don't do the eyes. I'm not a dog." }, { text: "Stop looking.", mara: 'away' }],
      s1_sleep_2: [{ speaker: 'NARRATOR', text: "I already know what she's going to say about the radiator. She says it. I go get dressed.", mara: 'away' }, { text: "I slept. It ticks. Go get dressed.", mara: 'closed', hold: 700 }],
      x1_mug_2: [{ text: "It's Tuesday. I'm washing my hair. Don't touch anything. You always touch something.", mara: 'annoyed' }, { text: "Tuesday. Hair. Leave everything where it is.", mara: 'away', hold: 800 }],
      x1_kitchen: [{ text: "The bathroom door sticks, then it shuts. The pipes start. The middle drawer's open. I didn't do that." }, { text: "The door sticks. It shuts. The drawer's open its inch." }],
      x1_k_stain_1: [{ text: "I put both hands on the stain. It's out past my thumbs now, and it comes off on the same palm." }, { text: "I put my hands up without thinking about it. There are two clean patches there already, about that size." }],
      x1_k_stain_2: [{ text: "It smears the same way. The pencil goes further down than I thought. It goes behind the counter." }, { text: "I know where the pencil starts. I do that bit first. There's a pencil in the drawer now." }],
      x1_ring_1: [{ text: "I'm already in the hall when the phone starts." }, { text: "I've got my hand on the phone. Then it rings." }],
      x1_k_toaster: [{ text: "Only the left side heats. Wet plaster in the crumb tray again, and the raisin. We don't buy raisin bread." }, { text: "I tip out the crumb tray. Plaster. Raisin." }],
      x1_k_sink_1: [{ text: "Saturday's soup, with a skin on it. I'd have sworn I ate that. Her mug's at the bottom with the fuzz on." }, { text: "Soup. Skin. Her mug. The sponge is still wet from doing it." }],
      x1_k_window: [{ text: "The black's back along the window frame. I had the cloth in my hand already." }, { text: "The black's all the way up one side of the window frame. The cloth's black too." }],
      x2_b_mirror: [{ text: "Aspirin, tweezers, her bottle. I count them into my hand. Thirty. I count them back. Thirty." }, { text: "I shake the bottle and put it back. Thirty." }],
      x3_l_shelf: [{ text: "The ferris wheel photo's face down again. The damp's further across my side than I remember." }, { text: "The photo's face down. There isn't much left of my side." }],
      x4_h_calendar: [{ text: "Nothing crossed off since the eleventh of November. I get a pen out. Somebody's already tried it on the margin." }, { text: "November. I turn the page and it's November." }]
    },
    /* places worth going back to, once you've been there */
    marks: [
      ['s1_mara_2', 'Act 1. The coffee.'], ['s2_hair_3', 'Act 2. Her hair.'], ['s3_soup_3', 'Act 3. The saltines.'],
      ['x4_hall', 'Act 4. The hall.'], ['s4_end_3', 'The last thing you say.']
    ],
    /* clues that aren't there the first winter, so the first count can still come out even */
    late: ['LIST', 'MESSAGE'],
    /* a save from before a scene was cut goes on from the start of the nearest thing that's still here */
    moved: { x1: 'x1_ring_1', x2: 'x2_bath', x3: 'x3_living', x4: 'x4_hall' },
    /* the ending card: one line each, and it has to be enough to do it */
    hints: {
      A: "Throw four things in her face. Then tell her she's staying.",
      B: "Count her pills. Tell her you did. Then say you're tired.",
      C: "Go in. Sit down. Keep your mouth shut.",
      D: "Take the towel off the mirror. Don't tell her. Then sit down.",
      E: "Check the hall calendar. Make the coffee. Keep making it.",
      F: "Never bring anything up. Then fix the wallpaper.",
      G: "Look at the keys. Then take the trash out."
    },
    scenes
  };
})();
