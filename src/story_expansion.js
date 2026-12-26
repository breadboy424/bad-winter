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
  n('x1_dress_1', 'kitchen', 'neutral', "When I get back she's made the coffee. It's all in her mug. She's left me an inch in the pot.", [
    c('Drink it.', 'x1_dress_drink', DENY),
    c('Dump it. Make a new pot.', 'x1_dress_dump', RESENT)
  ]);
  m('x1_dress_drink', 'kitchen', 'neutral', "That's what's left. You took too long.", 'x1_mug_1');
  m('x1_dress_dump', 'kitchen', 'annoyed', "There was nothing wrong with that.", 'x1_mug_1');

  n('x1_mug_1', 'kitchen', null, "She only uses the one mug. The inside's stained brown. It doesn't come off anymore.", 'x1_mug_2', P('mug'));
  m('x1_mug_2', 'kitchen', 'neutral', "It's Tuesday. I'm washing my hair. Don't touch anything.", 'x1_kitchen');

  // hub 1
  n('x1_kitchen', 'kitchen', null, "She shuts the bathroom door. The pipes start knocking. I've got the kitchen until the water stops.", [
    spot('stain', 'The stain', 'x1_k_stain_1', 'WALL'),
    spot('toaster', 'The toaster', 'x1_k_toaster', 'TOASTER'),
    spot('sink', 'The dishes', 'x1_k_sink_1', 'MUG'),
    spot('window', 'The window', 'x1_k_window'),
    spot('table', 'The table', 'x1_k_table', 'CRACKERS'),
    spot('fridge', 'The fridge', 'x1_k_fridge_1', 'MILK'),
    late(spot('drawer', 'The drawer', 'x1_k_drawer_1', 'LIST')),
    out(c('Go see about the phone.', 'x1_ring_1'), "PHONE")
  ], hub(3, 'x1_k_call', "The water's off."));
  m('x1_k_call', 'kitchen', null, "Phone. Get it.", 'x1_ring_1');
  n('x1_k_stain_1', 'kitchen', null, "The stain's bigger than both my hands now. The middle's cold, and it's soft.", [
    rub('Scrub it. Hold down.', 'x1_k_stain_2'),
    c('Leave it.', 'x1_kitchen')
  ], P('stain'));
  n('x1_k_stain_2', 'kitchen', null, "Now it's wider. There's pencil marks under the wallpaper.", 'x1_kitchen', { prop: 'stain', rubbed: true });
  // only once you've been here before
  n('x1_k_drawer_1', 'kitchen', null, "The middle drawer's always been stuck. Now it's open.", 'x1_k_drawer_2');
  n('x1_k_drawer_2', 'kitchen', null, "There's a list in it. It's Mara's writing. Breathing. Dishes. Sighing. The milk.", 'x1_k_drawer_3');
  n('x1_k_drawer_3', 'kitchen', null, "It's things I do that annoy her.", [
    c('Put it back.', 'x1_k_drawer_back', DENY),
    c('Cross one out.', 'x1_k_drawer_cross', RESENT)
  ]);
  n('x1_k_drawer_back', 'kitchen', null, "It won't shut all the way. She'll know.", 'x1_kitchen');
  n('x1_k_drawer_cross', 'kitchen', null, "I cross out the milk. She'll see that.", 'x1_kitchen');
  n('x1_k_toaster', 'kitchen', null, "There's wet plaster in the toaster. There's fresh crumbs on top of it. I didn't make toast.", 'x1_kitchen', P('toaster'));
  n('x1_k_sink_1', 'kitchen', null, "Saturday's soup is still in the pan. Her mug's under it. The grey fuzz is back on the rim.", [
    rub('Scrub her mug. Hold down.', 'x1_k_sink_mug'),
    c('Wash mine. Leave hers.', 'x1_k_sink_mine', RESENT),
    c('Eat the soup.', 'x1_k_sink_soup', DENY)
  ], P('mug'));
  n('x1_k_sink_mug', 'kitchen', null, "The fuzz comes off. The brown doesn't.", 'x1_kitchen', { prop: 'mug', rubbed: true });
  n('x1_k_sink_mine', 'kitchen', null, "I wash my bowl and leave her mug. She'll notice.", 'x1_kitchen');
  n('x1_k_sink_soup', 'kitchen', null, "I eat it cold. It's gone bad. I finish it anyway.", 'x1_kitchen');
  n('x1_k_window', 'kitchen', null, "There's black mold on the window frame. I cleaned it on Sunday. It's back.", [
    c('Wipe it down.', 'x1_k_wipe'),
    c('Pull the curtain over it.', 'x1_k_curtain', DENY)
  ]);
  n('x1_k_wipe', 'kitchen', null, "It comes off on the cloth. The wood's soft underneath.", 'x1_kitchen');
  n('x1_k_curtain', 'kitchen', null, "The curtain's stuck to the glass. I pull it across anyway.", 'x1_kitchen');
  n('x1_k_table', 'kitchen', null, "She eats all the whole crackers. I get the broken ones.", 'x1_kitchen', P('saltines'));
  n('x1_k_fridge_1', 'kitchen', null, "The good milk's empty. She put the carton back anyway. There's only the cheap milk.", [
    flag('FUNNEL', c('Fill it up with the cheap milk.', 'x1_k_fridge_fill', DENY)),
    c("Leave it where she'll see it.", 'x1_k_fridge_leave', RESENT)
  ]);
  n('x1_k_fridge_fill', 'kitchen', null, "It looks the same. It doesn't smell the same. I don't tell her.", 'x1_kitchen');
  n('x1_k_fridge_leave', 'kitchen', null, "I put it at the front. She'll see it.", 'x1_kitchen');

  // the phone. It stops by itself if nobody does anything
  n('x1_ring_1', 'hallway', null, "The phone's ringing. The wallpaper's come loose behind it.", [
    c('Pick it up.', 'x1_ring_pick'),
    c('Let it ring.', 'x1_ring_let', DENY),
    c('Turn the ringer off.', 'x1_ring_off', RESENT)
  ], { prop: 'machine', ring: { sound: 'ring', to: 'x1_ring_let', ms: 11000 } });
  n('x1_ring_pick', 'hallway', null, "It's Denise, from Mara's work. She wants to know when Mara's coming back. She wants the shop keys.", 'x1_ring_pick_2');
  m('x1_ring_pick_2', 'hallway', null, "Who was that.", [
    c('"Denise wants her keys."', 'x1_msg_denise', RESENT),
    c('"Wrong number."', 'x1_msg_wrong', DENY)
  ]);
  m('x1_msg_denise', 'hallway', null, "Tell her I don't have them.", 'x1_wet_1');
  m('x1_msg_wrong', 'hallway', null, "No it wasn't.", 'x1_wet_1');
  n('x1_ring_let', 'hallway', null, "It's the landlord. He leaves a message. A guy's coming to look at the wall on Thursday.", 'x1_ring_let_2');
  m('x1_ring_let_2', 'hallway', null, "No he isn't. I don't want anybody in here.", 'x1_wet_1');
  n('x1_ring_off', 'hallway', null, "I turn the ringer off. The table's wet under the phone.", 'x1_ring_off_2');
  m('x1_ring_off_2', 'hallway', null, "Good. Leave it off.", 'x1_wet_1');
  n('x1_wet_1', 'hallway', 'soft', "She comes out with her hair wet. I can see her scalp through it. She sees me looking.", 'x1_wet_2');
  m('x1_wet_2', 'hallway', 'neutral', "What. Go get the mail. If it's bills I don't want to see them.", 'x1_st_1');

  n('x1_st_1', 'stairwell', null, "The light on the stairs is on a timer. Ninety seconds. It goes off when I'm halfway down. The wall's damp.", 'x1_st_2');
  n('x1_st_2', 'stairwell', null, "There's a notice up. No repairs until spring. Somebody's picked the plaster off next to it.", 'x1_st_3', P('notice'));
  n('x1_st_3', 'stairwell', null, "Gas and electric. They both say second notice.", [
    c('Hide them in my coat.', 'x1_st_coat', DENY),
    c('Take them up to her.', 'x1_st_top', RESENT)
  ], P('mail'));
  n('x1_st_coat', 'stairwell', null, "I put them in my coat. I'll tell her Friday.", 'x1_lv_1');
  n('x1_st_top', 'stairwell', null, "I leave them on the kitchen table. She turns them face down.", 'x1_lv_1');
  n('x1_lv_1', 'livingroom', 'neutral', "After dinner she gets the couch. I get the edge of it. The wall's cold and my shirt's damp.", 'x1_lv_3');
  n('x1_lv_3', 'livingroom', 'neutral', "The weather's on. It says clear all week. She says it's going to rain. She's rubbing her knee.", [
    c('"It says it\'s clear."', 'x1_lv_clear'),
    c('"Then it\'ll rain."', 'x1_lv_rain', DENY),
    c('"It\'s the damp, not the rain."', 'x1_lv_damp', RESENT)
  ]);
  m('x1_lv_clear', 'livingroom', 'annoyed', "My knee hurts. It's going to rain.", 'x1_lv_plant');
  m('x1_lv_rain', 'livingroom', 'annoyed', "Don't just agree with me.", 'x1_lv_plant');
  m('x1_lv_damp', 'livingroom', 'glare', "Don't start with the damp.", 'x1_lv_plant');
  m('x1_lv_plant', 'livingroom', 'neutral', "And don't touch the plant. You always knock it over.", 'x1_talk_1');

  m('x1_talk_1', 'livingroom', 'annoyed', "What. What's that face.", [
    ask('MUG', '"I found the grey fuzz on your mug."', 'x1_c_mug'),
    ask('MILK', '"You put the empty carton back."', 'x1_c_milk'),
    ask('CRACKERS', '"You eat all the good crackers."', 'x1_c_crackers'),
    ask('LIST', '"I found your list."', 'x1_c_list'),
    c('"It\'s nothing."', 'x1_lv_feet', DENY)
  ], { stare: 'x1_stare' });
  m('x1_stare', 'livingroom', 'glare', "Don't look at the wall. I asked you something.", 'x1_lv_feet', SHAKE);
  m('x1_c_mug', 'livingroom', 'glare', "I washed it. I wash it every time.", 'x1_lv_feet', SHAKE);
  m('x1_c_milk', 'livingroom', 'annoyed', "So buy some more.", 'x1_lv_feet');
  m('x1_c_crackers', 'livingroom', 'neutral', "You don't mind the broken ones.", 'x1_lv_feet');
  m('x1_c_list', 'livingroom', 'neutral', "That's private. Why were you in there.", 'x1_c_list_2');
  n('x1_c_list_2', 'livingroom', 'neutral', "I say it's all about me. She says yeah, it is.", 'x1_lv_feet');
  n('x1_lv_feet', 'livingroom', 'soft', "The heat doesn't work in here. She puts her feet under my leg. They're freezing and the heels are split.", 'x1_lv_bottle');
  m('x1_lv_bottle', 'livingroom', 'soft', "Don't read into it. I'm cold.", 'x1_lv_numb');
  n('x1_lv_numb', 'livingroom', 'closed', "She falls asleep. My leg goes numb. I can smell the kitchen wall from here.", 'x1_bed');
  n('x1_bed', 'bedroom', null, "My socks are on the radiator. She washed them. She doesn't mention it and I don't either.", 'x1_lock_1', P('radiator'));
  m('x1_lock_1', 'bedroom', null, "Is the door locked.", 'x1_lock_2');
  n('x1_lock_2', 'hallway', null, "I say yes. Then I get up and lock it.", 's2_transition');

  // ------------------------------------------------------------------ ACT 2. December, a Sunday and after.
  decay = 1;

  // the fight
  n('x2_f_1', 'bathroom', 'away', "She's got the kitchen scissors. There's a knot in the back of her hair and she wants it cut out.", 'x2_f_2');
  m('x2_f_2', 'bathroom', 'neutral', "You do it. I can't see back there.", 'x2_f_3');
  n('x2_f_3', 'bathroom', 'closed', "I cut it out. The skin's red under it, and it smells. She keeps still.", 'x2_f_4');
  n('x2_f_4', 'bathroom', 'soft', "I show her the knot. There's scab on the end of it.", 'x2_f_5');
  m('x2_f_5', 'bathroom', 'soft', "Throw it out. Don't look at it.", 'x2_bath');

  // the hair-washing
  n('x2_w_1', 'bathroom', null, "That one's for the leak. I get the clean one.", 'x2_w_2', P('bucket'));
  n('x2_w_2', 'bathroom', 'closed', "She leans over the tub and I pour. The water runs off grey.", 'x2_w_3');
  m('x2_w_3', 'bathroom', 'closed', "That hurts. Do it slower.", 'x2_w_4');
  n('x2_w_4', 'bathroom', 'closed', "Her hair's coming out in my hands. I wipe it on my shirt. She asks why I stopped.", [
    c('"No reason."', 'x2_w_soap', DENY),
    c('"It\'s coming out."', 'x2_w_shed', RESENT)
  ]);
  m('x2_w_soap', 'bathroom', 'soft', "Yes there is. What did you see.", 'x2_w_5');
  m('x2_w_shed', 'bathroom', 'glare', "So is yours. Look at the drain. That's all you.", 'x2_w_5', SHAKE);
  m('x2_w_5', 'bathroom', 'away', "Give me the towel. We're done.", 'x2_bath');

  // the one where nobody says anything
  n('x2_q_1', 'bathroom', 'away', "I turn the tap off. The pipe keeps running in the wall.", 'x2_q_2');
  m('x2_q_2', 'bathroom', 'neutral', "It's coming out brown. Did you see that.", 'x2_q_3');
  n('x2_q_3', 'bathroom', 'neutral', "I say it's always a bit brown. She says it wasn't last week. She goes to lie down.", 'x2_bath');

  // hub 2
  n('x2_bath', 'bathroom', null, "She's gone to lie down. I shut the bathroom door. The wall's wet all the way up.", [
    spot('mirror', 'Behind the mirror', 'x2_b_mirror', 'PILLS'),
    spot('sink', 'The sink', 'x2_b_sink', 'HAIR'),
    spot('tub', 'The tub', 'x2_b_tub', 'SOAP'),
    spot('bucket', 'That bucket', 'x2_b_bucket_1'),
    spot('tiles', 'The tiles', 'x2_b_tiles'),
    spot('towels', 'The towels', 'x2_b_towels', 'TOWEL'),
    out(c("Someone's knocking. Go and see.", 'x2_v_1'), "FRONT DOOR")
  ], hub(3, 'x2_b_call', "Somebody's on the stairs."));
  n('x2_b_call', 'bathroom', null, "Somebody's knocking. It's Denise. She's calling for Mara.", 'x2_v_1');
  n('x2_b_mirror', 'bathroom', null, "Her pills are in the cabinet. I count them. Thirty. It was thirty last week. She's not taking them.", 'x2_bath');
  n('x2_b_sink', 'bathroom', null, "Her brush is full of hair. I clean it out and hide it in the trash.", 'x2_bath', P('hairbrush'));
  n('x2_b_tub', 'bathroom', null, "The shampoo hasn't gone down in weeks. She says she's been washing.", 'x2_bath');
  n('x2_b_bucket_1', 'bathroom', null, "The bucket's for the leak. It used to fill up in four days. Now it's two.", [
    c('Empty it.', 'x2_b_bucket_empty', DENY),
    c('Leave it for her.', 'x2_b_bucket_leave', RESENT)
  ], P('bucket'));
  n('x2_b_bucket_empty', 'bathroom', null, "It's brown and it stinks. It leaves a ring in the tub.", 'x2_bath');
  n('x2_b_bucket_leave', 'bathroom', null, "I push it back with my foot. It spills. My sock's brown now.", 'x2_bath');
  n('x2_b_tiles', 'bathroom', null, "The grout's gone black. I scrubbed it last week with her old toothbrush. It's come back worse.", [
    c('Put the toothbrush back.', 'x2_b_tiles_cup', DENY),
    c('Throw the toothbrush out.', 'x2_b_tiles_out', RESENT)
  ]);
  n('x2_b_tiles_cup', 'bathroom', null, "I put it back next to mine. The bristles are black.", 'x2_bath');
  n('x2_b_tiles_out', 'bathroom', null, "Now there's just mine. She'll say something.", 'x2_bath');
  n('x2_b_towels', 'bathroom', null, "The floor towel's hung up with ours. There's black mold on it. I've been drying my face with it.", 'x2_bath');

  // Denise
  m('x2_v_1', 'hallway', 'glare', "Don't open it.", 'x2_v_2', SHAKE);
  n('x2_v_2', 'hallway', 'annoyed', "It's Denise. She's brought food. Mara tells me to say she's out. Denise can hear her.", 'x2_v_3');
  m('x2_v_3', 'hallway', 'glare', "Say I'm asleep. Don't let her see me.", [
    c('"She\'s asleep, Denise."', 'x2_v_asleep', DENY),
    c('"She\'s right behind me, Denise."', 'x2_v_here', RESENT)
  ]);
  n('x2_v_asleep', 'hallway', 'away', "I open the door on the chain. Denise says it's two in the afternoon. She asks what the smell is.", 'x2_v_4');
  m('x2_v_here', 'hallway', 'glare', "I'm sick, Denise. Go home.", 'x2_v_4');
  n('x2_v_4', 'hallway', null, "Denise asks for the shop keys. They're on the hook, right next to my head.", [
    c('"We\'re still looking for them."', 'x2_v_5', DENY),
    c('"They\'re right here, Denise."', 'x2_c_keys', RESENT)
  ], P('keys'));
  m('x2_c_keys', 'hallway', 'glare', "No they're not. Those are ours. Shut the door.", 'x2_c_keys_2', SHAKE);
  n('x2_c_keys_2', 'hallway', 'glare', "She puts her hand over the hook. There's purple under her nails. Denise sees it. She says forget the keys.", 'x2_v_5');
  n('x2_v_5', 'hallway', null, "Denise leaves the food on the mat. She says Mara should call her.", 'x2_v_6');
  m('x2_v_6', 'kitchen', 'annoyed', "I don't want it. Get rid of it.", [
    c('Throw it out.', 'x2_v_scrape', DENY),
    c('Eat it.', 'x2_v_eat', RESENT)
  ]);
  n('x2_v_scrape', 'kitchen', 'neutral', "It's still hot. We haven't had a hot meal in days. I throw it out. She watches me do it.", 'x2_v_7');
  n('x2_v_eat', 'kitchen', 'glare', "I eat it standing up. She watches me the whole time.", 'x2_v_7');
  m('x2_v_7', 'kitchen', 'away', "How'd Denise look.", 'x2_v_8');
  n('x2_v_8', 'kitchen', 'away', "I say she looked tired. She didn't. She looked healthy.", 'x2_v_9');
  m('x2_v_9', 'kitchen', 'soft', "You're lying.", 'x2_r_1');

  // the rent
  n('x2_r_1', 'livingroom', 'away', "I count the rent. We're short. I count it again.", 'x2_r_2', FLICKER);
  n('x2_r_2', 'livingroom', 'neutral', "There's a new jar of face cream by her foot. It wasn't cheap. Her skin's red where she's used it.", 'x2_r_3');
  m('x2_r_3', 'livingroom', 'annoyed', "What. It was on sale.", [
    c('"Did I say anything."', 'x2_r_say', RESENT),
    c('"I probably counted wrong."', 'x2_r_wrong', DENY)
  ], { stare: 'x2_stare' });
  m('x2_stare', 'livingroom', 'glare', "Don't look over there. If you're going to say it, say it.", 'x2_r_4', SHAKE);
  m('x2_r_say', 'livingroom', 'glare', "You didn't have to.", 'x2_r_4');
  m('x2_r_wrong', 'livingroom', 'neutral', "Yeah. You probably did.", 'x2_r_4');
  n('x2_r_4', 'hallway', null, "The landlord calls. He says he sent the guy on Thursday. Nobody opened the door. He could hear the TV.", 'x2_r_5', P('machine'));
  n('x2_r_5', 'hallway', null, "I was at work Thursday. Mara was home. He asks how the wall is.", [
    c('"About the same."', 'x2_r_same', DENY),
    c('"Bigger. It\'s wet."', 'x2_r_wet', RESENT)
  ]);
  n('x2_r_same', 'hallway', null, "He says good. He says leave it alone.", 'x2_r_6');
  n('x2_r_wet', 'hallway', null, "He says put a bucket under it. Then he asks for the rent.", 'x2_r_6');
  m('x2_r_6', 'livingroom', 'away', "I heard him knock. I didn't want him looking at me.", 'x2_talk_1');

  n('x2_talk_1', 'livingroom', 'neutral', "She's picking the skin off her thumb. She hasn't snapped at me for an hour.", [
    ask('PILLS', '"I counted your pills."', 'x2_c_pills'),
    ask('HAIR', '"Your hair\'s coming out."', 'x2_c_hair'),
    ask('SOAP', '"You haven\'t used the shampoo."', 'x2_c_soap'),
    ask('TOASTER', '"Somebody used the toaster. Who was here."', 'x2_c_raisin'),
    c('Leave her be.', 'x2_n_1', DENY)
  ]);
  m('x2_c_pills', 'livingroom', 'glare', "You counted them.", 'x2_c_pills_2', SHAKE);
  n('x2_c_pills_2', 'livingroom', 'away', "She says they make her sick. I ask why she didn't tell me. She says I didn't ask.", 'x2_n_1');
  m('x2_c_hair', 'livingroom', 'annoyed', "It's the water. It's brown. You wash in it too.", 'x2_n_1');
  m('x2_c_soap', 'livingroom', 'annoyed', "So what. You're checking up on me now.", 'x2_n_1');
  m('x2_c_raisin', 'livingroom', 'closed', "Denise. She came up once.", 'x2_c_raisin_2');
  n('x2_c_raisin_2', 'livingroom', 'away', "I ask why she didn't tell me. She says because I'd make that face.", 'x2_n_1');

  // the bad night
  n('x2_n_1', 'bedroom', null, "It's three in the morning. The radiator's banging. Mara's sitting up. She hasn't slept.", [
    note('PILLS', c('Get down there and look.', 'x2_n_look')),
    c('Put a towel over it.', 'x2_n_sock', RESENT),
    c('Let it bang.', 'x2_n_let', DENY)
  ], { prop: 'radiator', fx: 'flicker', ring: { sound: 'bang', to: 'x2_n_let', ms: 11000 } });
  n('x2_n_look', 'bedroom', null, "Her pills are under the radiator. Nine or ten of them. She's been throwing them down there.", 'x2_n_3');
  n('x2_n_sock', 'bedroom', 'away', "It still bangs. The towel's wet through in a minute. The wall's leaking behind the pipe.", 'x2_n_3');
  n('x2_n_let', 'bedroom', 'away', "It keeps banging. She keeps looking at me.", 'x2_n_3');
  m('x2_n_3', 'bedroom', 'neutral', "Put the lamp on. Leave it on.", 'x2_n_4');
  n('x2_n_4', 'bedroom', 'neutral', "She's staring at the wallpaper over the bed. It's bubbling. She's sweating, and it's freezing in here.", [
    ask('PILLS', '"You\'re not taking your pills."', 'x2_c_night'),
    c('"It\'s just the damp. Lie down."', 'x2_n_damp', DENY),
    flag('CHAIR', c('"I\'ve got work in the morning."', 'x2_n_work', RESENT))
  ]);
  m('x2_c_night', 'bedroom', 'away', "They make me sick. Leave me alone.", 'x2_n_5');
  m('x2_n_damp', 'bedroom', 'annoyed', "I know it's the damp. Shut up.", 'x2_n_5');
  m('x2_n_work', 'bedroom', 'glare', "So go to sleep.", 'x2_n_5');
  n('x2_n_5', 'bedroom', 'away', "I sit in the chair so she can see I'm awake. The seat's damp.", [
    { flag: 'CHAIR', next: 'x2_n_nose' },
    { next: 'x2_n_smell' }
  ]);
  m('x2_n_nose', 'bedroom', 'glare', "You breathe through your mouth now. So you don't have to smell me.", 'x2_n_nose_2');
  n('x2_n_nose_2', 'bedroom', 'glare', "I say I've got a cold. She doesn't believe me.", 'x2_n_6');
  m('x2_n_smell', 'bedroom', 'neutral', "You'd tell me if I smelled.", 'x2_n_smell_2');
  n('x2_n_smell_2', 'bedroom', 'neutral', "I say yes. She sniffs her sleeve. She knows I'm lying.", 'x2_n_6');
  n('x2_n_6', 'bedroom', 'closed', "She falls asleep around five, sitting up. I lay her down. She's got hold of my sleeve.", 'x2_n_7');
  m('x2_n_7', 'bedroom', 'soft', "You stayed up. You look awful.", 's3_transition');

  // ------------------------------------------------------------------ ACT 3. January, probably.
  decay = 2;

  m('x3_p_1', 'kitchen', 'glare', "So go get some. The store's open till eleven.", 'x3_go');
  n('x3_b_1', 'kitchen', 'neutral', "I look at the wall. Another strip's come down behind her chair.", 'x3_b_2');
  m('x3_b_2', 'kitchen', 'away', "The store's open till eleven. I'm just saying.", 'x3_go');
  n('x3_go', 'kitchen', 'away', "I've got one arm in my coat. She won't look at me.", [
    c('Go now.', 'x3_st', RESENT),
    c('Take the coat off. Sit down.', 'x3_s_1', DENY)
  ]);

  // stay
  n('x3_s_1', 'kitchen', null, "I eat one of the broken ones. It's gone soft.", 'x3_s_2', P('saltines'));
  m('x3_s_2', 'kitchen', 'annoyed', "You're getting crumbs on my side.", 'x3_s_3');
  n('x3_s_3', 'kitchen', 'away', "I get up for some water. When I come back she's eaten two of the broken ones.", 'x3_pw_1');

  // hub 3: go
  n('x3_st', 'stairwell', null, "I got the crackers. I'm at the bottom of the stairs. I don't want to go up yet.", [
    spot('mailboxes', 'The mailbox', 'x3_t_mail', 'BILLS'),
    spot('stairs', 'The stairs', 'x3_t_stairs', 'STAIRS'),
    spot('window', 'The window', 'x3_t_window', 'LIGHT'),
    spot('notice', 'The notice', 'x3_t_notice', 'NOTICE'),
    spot('bulb', 'The light', 'x3_t_bulb'),
    spot('bags', 'The trash', 'x3_t_bags'),
    out(c('Go up.', 'x3_up_1'), "GO UP")
  ], hub(3, 'x3_t_call', "The light's about to go.", { fx: 'flicker' }));
  m('x3_t_call', 'stairwell', null, "What are you doing down there. Come up.", 'x3_up_1');
  n('x3_t_mail', 'stairwell', null, "There's a final notice from the electric company. I push it to the back of the mailbox.", 'x3_st', P('mail'));
  n('x3_t_stairs', 'stairwell', null, "I sit on the stairs. I do this most nights. I tell her the bus was late.", 'x3_st');
  n('x3_t_window', 'stairwell', null, "I can see our kitchen from here. The light's off. She's just sitting there.", 'x3_st');
  n('x3_t_notice', 'stairwell', null, "Somebody's written WHEN on the notice. It's Mara's writing. She told me she hasn't been out in weeks.", 'x3_st', P('notice'));
  n('x3_t_bulb', 'stairwell', null, "The light's going dim. There's brown water in the glass.", [
    c('Empty it.', 'x3_t_tip', RESENT),
    c('Leave it. Hold the rail.', 'x3_st', DENY)
  ]);
  n('x3_t_tip', 'stairwell', null, "It's brighter now. The stain's come halfway down the stairs.", 'x3_st');
  n('x3_t_bags', 'stairwell', null, "Our trash is still here from last week. It's leaking. Denise's foil is on top, where she'll see it.", [
    c('Push the foil down.', 'x3_t_foil', DENY),
    c('Leave it sticking out.', 'x3_t_leave', RESENT)
  ]);
  n('x3_t_foil', 'stairwell', null, "It won't stay down. I turn the bag around.", 'x3_st');
  n('x3_t_leave', 'stairwell', null, "If she sees it she'll stop coming. Good.", 'x3_st');

  m('x3_up_1', 'kitchen', 'annoyed', "What took you.", [
    c('"There was a line."', 'x3_up_line', DENY),
    c('"Nothing. I walked."', 'x3_up_no'),
    ask('STAIRS', '"I sat on the stairs."', 'x3_up_stairs'),
    ask('LIGHT', '"You had the light off."', 'x3_c_light')
  ]);
  m('x3_up_no', 'kitchen', 'neutral', "Then walk faster.", 'x3_up_2');
  m('x3_c_light', 'kitchen', 'away', "It hurts my eyes.", 'x3_up_2');
  m('x3_up_line', 'kitchen', 'neutral', "At ten at night.", 'x3_up_2');
  m('x3_up_stairs', 'kitchen', 'away', "You'd rather sit on the stairs than be in here.", 'x3_up_2');
  n('x3_up_2', 'kitchen', 'neutral', "She opens the crackers. She takes out the whole ones and leaves me the rest.", 'x3_pw_1');

  // the power cut
  n('x3_pw_1', 'kitchen', null, "The power goes out on the whole block. The fridge stops. I can hear the drip. It's coming from two places now.", 'x3_pw_2', FLICKER);
  m('x3_pw_2', 'kitchen', 'neutral', "Stay there. You'll step in it.", 'x3_pw_3');
  n('x3_pw_3', 'kitchen', 'soft', "I light the stove. She holds her hands over it. The skin's split between her fingers.", 'x3_pw_4');
  m('x3_pw_4', 'kitchen', 'soft', "It doesn't hurt. It looks worse than it is.", [
    c('Get the face cream. Put some on.', 'x3_pw_cream'),
    c('"It looks bad, Mara."', 'x3_pw_bad', RESENT)
  ]);
  m('x3_pw_cream', 'kitchen', 'soft', "Not that much. It was expensive.", 'x3_pw_5');
  m('x3_pw_bad', 'kitchen', 'closed', "I know what it looks like. Don't start.", 'x3_pw_5');
  n('x3_pw_5', 'kitchen', 'neutral', "The lights come back on. The stain's past the window. She turns her chair so she can't see it.", 'x3_lv_1');

  n('x3_lv_1', 'livingroom', 'away', "She doesn't get off the couch anymore. She says it's her back. The bucket's on the floor by her head.", 'x3_lv_2', FLICKER);
  m('x3_lv_2', 'livingroom', 'annoyed', "I'm going to the bathroom. By myself. Don't stand outside it.", 'x3_living');

  // hub 4
  n('x3_living', 'livingroom', null, "It takes her a while to get down the hall. I hear the bathroom door lock. Then the tap.", [
    spot('tv', 'The TV', 'x3_l_tv', 'WEATHER'),
    spot('couch', 'The couch', 'x3_l_couch'),
    spot('shelf', 'The shelf', 'x3_l_shelf', 'PHOTO'),
    spot('plant', 'Her plant', 'x3_l_plant', 'LEAF'),
    spot('window', 'The window', 'x3_l_window'),
    spot('ceiling', 'The ceiling', 'x3_l_ceiling', 'WALL'),
    out(c("She's coming back.", 'x3_a_1'), "SHE'S BACK")
  ], hub(3, 'x3_l_call', "The tap's off."));
  n('x3_l_call', 'livingroom', null, "She's coming back. I put everything where it was.", 'x3_a_1');
  n('x3_l_tv', 'livingroom', null, "It's the same weather report as yesterday. It's a tape.", 'x3_living');
  n('x3_l_couch', 'livingroom', null, "There's a dent in the couch where she lies. It's wet through. There's hair stuck to it.", [
    c('Put a towel down.', 'x3_l_towel', DENY),
    c('Turn the cushion over.', 'x3_l_turn', RESENT)
  ]);
  n('x3_l_towel', 'livingroom', null, "I put a towel down. It's soaked right away.", 'x3_living');
  n('x3_l_turn', 'livingroom', null, "The other side's black. I turn it back.", 'x3_living');
  n('x3_l_shelf', 'livingroom', null, "She's turned the photo of us face down. The damp's got into it. My side's gone purple.", [
    rub('Wipe the damp off. Hold down.', 'x3_l_shelf_2'),
    c('Put it back face down.', 'x3_living', DENY)
  ], P('photo'));
  n('x3_l_shelf_2', 'livingroom', null, "My face comes off with it. Hers is still there.", 'x3_living', { prop: 'photo', rubbed: true });
  n('x3_l_plant', 'livingroom', null, "I touch her plant and a leaf comes off. I put it in my pocket.", 'x3_living', P('plant'));
  n('x3_l_window', 'livingroom', null, "There's ice on the inside of the window. There's a piece of fingernail stuck in it.", [
    c('Pick it out.', 'x3_l_nail', RESENT),
    c('Leave it in there.', 'x3_living', DENY)
  ]);
  n('x3_l_nail', 'livingroom', null, "There's blood on it. She's been hiding that hand.", 'x3_living');
  n('x3_l_ceiling', 'livingroom', null, "There's a brown ring on the ceiling. It wasn't there last week.", 'x3_living');

  // the plant
  n('x3_a_1', 'livingroom', 'away', "She's got the plant in her lap. The leaves are brown.", 'x3_a_2');
  m('x3_a_2', 'livingroom', 'glare', "What did you do to it.", [
    c('"I water it every Sunday."', 'x3_a_sunday', RESENT),
    c('"I forgot to water it."', 'x3_a_forgot', DENY)
  ]);
  m('x3_a_sunday', 'livingroom', 'annoyed', "I water it. I do it every Tuesday.", 'x3_a_3');
  m('x3_a_forgot', 'livingroom', 'annoyed', "I didn't. I water it every Tuesday.", 'x3_a_3');
  n('x3_a_3', 'livingroom', null, "We've both been watering it. I tip the pot and brown water runs out. It smells like the wall.", 'x3_a_4', P('plant'));
  m('x3_a_4', 'livingroom', 'glare', "You drowned it.", [
    c('"It might come back."', 'x3_a_back', DENY),
    c('"We both did."', 'x3_a_both', RESENT),
    c('Pick it up. Take it out to the trash.', 'x3_a_out', { denial: 1, resentment: 1 }),
    ask('LEAF', '"One came off in my hand."', 'x3_c_leaf')
  ], { fx: 'micro_shake', stare: 'x3_stare' });
  m('x3_stare', 'livingroom', 'glare', "Don't look over there. Look what you did.", 'x3_a_5', SHAKE);
  m('x3_c_leaf', 'livingroom', 'glare', "Give it here.", 'x3_c_leaf_2');
  n('x3_c_leaf_2', 'livingroom', 'glare', "It's gone soft in my pocket. She takes it off me.", 'x3_a_5');
  m('x3_a_back', 'livingroom', 'away', "It's dead.", 'x3_a_5');
  m('x3_a_both', 'livingroom', 'annoyed', "You should've asked me.", 'x3_a_5');
  m('x3_a_out', 'livingroom', 'glare', "Put it down. That's mine.", 'x3_a_5');
  m('x3_a_5', 'livingroom', 'soft', "Just leave it.", 'x3_a_6');
  n('x3_a_6', 'livingroom', 'away', "She keeps the pot in her lap. It's leaking on her robe.", 'x3_talk_1');

  m('x3_talk_1', 'livingroom', 'away', "Turn that up.", [
    ask('WEATHER', '"That\'s a tape, Mara."', 'x3_c_weather'),
    ask('WALL', '"The purple stain spread past the toaster."', 'x3_c_wall'),
    ask('NOTICE', '"You wrote on the notice."', 'x3_c_notice'),
    ask('PHOTO', '"You turned our picture over."', 'x3_c_photo'),
    c('Turn it up.', 'x3_a_7', DENY)
  ]);
  m('x3_c_weather', 'livingroom', 'soft', "I know it's a tape. Leave it on.", 'x3_c_weather_2');
  n('x3_c_weather_2', 'livingroom', 'soft', "I ask how long it's been on. She says she doesn't know.", 'x3_a_7');
  m('x3_c_wall', 'livingroom', 'glare', "So call him. You never call him. You just stand there and look at it.", 'x3_c_wall_2', SHAKE);
  n('x3_c_wall_2', 'livingroom', 'away', "I don't call him. It's on the ceiling now too.", 'x3_a_7');
  m('x3_c_notice', 'livingroom', 'closed', "I wanted to get out.", 'x3_c_notice_2');
  n('x3_c_notice_2', 'livingroom', 'closed', "She says she got as far as the notice and had to sit down. She was down there an hour.", 'x3_a_7');
  m('x3_c_photo', 'livingroom', 'annoyed', "I don't look like that anymore.", 'x3_a_7');
  n('x3_a_7', 'livingroom', 'away', "It's sleeting. The TV says clear.", [
    { flag: 'FUNNEL', next: 'x3_den_1' },
    { next: 'x3_lock_1' }
  ]);

  // if you went and got the funnel, back in November
  m('x3_den_1', 'livingroom', 'annoyed', "This is the cheap milk.", 'x3_den_2');
  n('x3_den_2', 'livingroom', 'neutral', "I say it's the good milk. I've been filling the carton with the cheap stuff for weeks.", 'x3_den_3');
  m('x3_den_3', 'livingroom', 'neutral', "I hear you doing it, you know.", 'x3_den_4');
  n('x3_den_4', 'livingroom', 'soft', "She drinks it anyway.", 'x3_lock_1');

  m('x3_lock_1', 'livingroom', 'closed', "Did you lock the door.", 'x3_lock_2');
  n('x3_lock_2', 'livingroom', 'closed', "I say yes. I don't remember if I did.", 's4_transition');

  // ------------------------------------------------------------------ ACT 4. Still winter.
  decay = 3;

  // hub 5
  n('x4_hall', 'hallway', null, "She's moved into the bedroom. The couch stinks. The hall floor's gone soft, so I walk along the edge.", [
    spot('calendar', 'The calendar', 'x4_h_calendar', 'DAYS'),
    spot('coats', 'My coat', 'x4_h_coats', 'BILLS'),
    spot('door', 'The front door', 'x4_h_door', 'KEYS'),
    spot('mirror', 'The mirror', 'x4_h_mirror', 'TOWEL'),
    spot('phone', 'The machine', 'x4_h_phone', 'PHONE'),
    spot('floor', 'The floorboards', 'x4_h_floor'),
    out(c('Go on down to the end.', 'x4_call'), "HER ROOM")
  ], hub(4, 'x4_call', "The bed creaks."));
  n('x4_h_calendar', 'hallway', null, "Nobody's crossed off a day since November eleventh. I don't know what today is.", 'x4_hall', P('calendar'));
  n('x4_h_coats', 'hallway', null, "The bills are in my coat. There's a lot of them now. I never showed her.", 'x4_hall', P('mail'));
  n('x4_h_door', 'hallway', null, "The key hook's coming out of the wall. Our keys and the shop keys have got mixed up.", 'x4_hall', P('keys'));
  n('x4_h_mirror', 'hallway', null, "She's hung a towel over the mirror. It's the floor towel.", [
    c('Straighten it.', 'x4_hall', DENY),
    flag('TOWEL', c('Take it down.', 'x4_h_mirror_2'))
  ]);
  n('x4_h_mirror_2', 'hallway', null, "I look bad. I hang the towel on the coats. I'm not telling her.", 'x4_hall');
  n('x4_h_phone', 'hallway', null, "There's nine messages. The last one's Denise. She says she's coming over.", [
    { run: 1, next: 'x4_h_m_1' },
    { next: 'x4_h_left' }
  ], P('machine'));
  n('x4_h_left', 'hallway', null, "I don't play the rest.", 'x4_hall');
  // only once you've been here before: the other eight
  n('x4_h_m_1', 'hallway', null, "I play the rest. Denise. The landlord. Denise. Then Mara.", 'x4_h_m_2', P('machine'));
  m('x4_h_m_2', 'hallway', null, "It's me. I'm downstairs. I can't get back up. Come and get me.", 'x4_h_m_3', P('machine'));
  n('x4_h_m_3', 'hallway', null, "I was home. I never heard the phone.", [
    note('MESSAGE', c('Save it.', 'x4_h_m_save')),
    c('Erase it.', 'x4_h_m_erase', DENY)
  ]);
  n('x4_h_m_save', 'hallway', null, "I turn the volume down so she won't hear it.", 'x4_hall');
  n('x4_h_m_erase', 'hallway', null, "I don't think she remembers leaving it.", 'x4_hall');
  n('x4_h_floor', 'hallway', null, "The floorboards are soft. Water comes up when I step on them.", [
    c('Put a towel over it.', 'x4_h_mat', DENY),
    c('Leave it.', 'x4_hall', RESENT)
  ]);
  n('x4_h_mat', 'hallway', null, "The water comes up through the towel. It's purple.", 'x4_hall');

  m('x4_call', 'hallway', null, "I can hear you standing there.", [
    c('Go in.', 'x4_in'),
    c('"I\'m taking the trash out."', 'x4_d_1', RESENT),
    c('"I\'m just fixing the wallpaper."', 'x4_e_1', DENY),
    have('DAYS', c('"I\'m making the coffee."', 'x4_f_1', DENY))
  ]);
  n('x4_in', 'bedroom', null, "My socks are still on the radiator. They've gone hard. Nobody's moved them.", [
    { flag: 'FUNNEL', next: 'x4_in_milk' },
    { flag: 'CHAIR', next: 'x4_in_chair' },
    { next: 'x4_talk_1' }
  ], P('radiator'));
  n('x4_in_milk', 'bedroom', 'closed', "The milk's by the bed. It's gone thick. She hasn't touched it.", 'x4_talk_1');
  n('x4_in_chair', 'bedroom', 'closed', "She's put my pillow on the chair. I'm not sleeping in the bed anymore.", 'x4_talk_1');

  n('x4_talk_1', 'bedroom', 'closed', "She's got her eyes shut. She's not asleep.", [
    ask('BILLS', '"I\'ve been hiding the bills."', 'x4_c_bills'),
    ask('TOWEL', '"You covered the mirror."', 'x4_c_towel'),
    ask('DAYS', '"It isn\'t November, Mara."', 'x4_c_days'),
    ask('PHONE', '"There\'s nine messages on the machine."', 'x4_c_phone'),
    ask('MESSAGE', '"You left a message on the machine."', 'x4_c_message'),
    c('Straighten the blanket.', 's4_end_1', DENY)
  ]);
  m('x4_c_bills', 'bedroom', 'closed', "I know. I looked in your coat.", 's4_end_1');
  m('x4_c_towel', 'bedroom', 'away', "I don't want to look at myself.", 's4_end_1');
  m('x4_c_days', 'bedroom', 'neutral', "I know what month it is.", 's4_end_1');
  m('x4_c_phone', 'bedroom', 'annoyed', "It's Denise. Don't play them.", 's4_end_1');
  m('x4_c_message', 'bedroom', 'soft', "No I didn't.", 'x4_c_message_2');
  n('x4_c_message_2', 'bedroom', 'soft', "I say she was stuck downstairs. She says she doesn't remember going out.", 's4_end_1');

  // ENDING A: she's kept a list as well
  n('x4_a_1', 'bedroom', 'glare', "Then she tells me what I do wrong. The breathing. The dishes. The way I look at her. She doesn't stop.", 'x4_a_2');
  m('x4_a_2', 'bedroom', 'glare', "Go on. What else have I done.", 'x4_a_3', SHAKE);
  n('x4_a_3', 'bedroom', 'glare', "I bring up the mug. She throws it at me. It hits the wall.", 'end_denial_2');

  // ENDING B: you counted, and you said so
  n('x4_b_1', 'bedroom', 'soft', "She gets the pills out from under her pillow and gives them to me. The bottle's still full.", 'end_tired_2');

  // ENDING D: the towel came down, you kept that to yourself, and you sat in the chair. See gates.
  const GLASS = { mirror: true };
  n('x4_m_1', 'bathroom', null, "There's grease on my collar. Same as hers.", 'x4_m_2', { mirror: true, cut: true, fx: 'flicker' });
  n('x4_m_2', 'bathroom', null, "My hair's greasy. I don't know when I last washed it.", 'x4_m_3', GLASS);
  n('x4_m_3', 'bathroom', null, "Her mug's on the edge of the sink. I leave it there.", 'x4_m_4', GLASS);
  m('x4_m_4', 'bathroom', null, "Are you done in there.", 'x4_m_5', GLASS);
  n('x4_m_5', 'bathroom', null, "I say nearly. I stay where I am.", null, { mirror: true, fx: 'fade_out', ending: 'ENDING D: THE SAME ROOM' });

  // ENDING G
  m('x4_d_1', 'hallway', null, "What trash. We haven't eaten.", 'x4_d_2');
  n('x4_d_2', 'hallway', null, "I've already got my coat on. I take the keys off the hook.", [
    c('Hang the coat back up. Go in.', 'x4_in'),
    c('Pull the front door shut after me.', 'x4_d_3', RESENT)
  ]);
  n('x4_d_3', 'stairwell', null, "I get down to the landing. I didn't bring any trash.", 'x4_d_4');
  n('x4_d_4', 'stairwell', null, "I've got the wrong keys. These are the shop ones. The door's locked behind me.", 'x4_d_5');
  m('x4_d_5', 'stairwell', null, "If you're going, go. Don't stand out there.", 'x4_d_6');
  n('x4_d_6', 'stairwell', null, "She's right behind the door. She must have gotten up after me.", [
    c('"Okay."', 'x4_d_okay', DENY),
    c('Wait for her to go back to bed.', 'x4_d_wait', RESENT),
    ask('KEYS', '"I\'ve got the wrong keys."', 'x4_d_keys', true)
  ]);
  m('x4_d_keys', 'stairwell', null, "I know. I heard you take them.", 'x4_d_7');
  n('x4_d_okay', 'stairwell', null, "I say okay. I hear her go back to bed.", 'x4_d_7');
  n('x4_d_wait', 'stairwell', null, "She says it again. Then she goes back to bed.", 'x4_d_7');
  n('x4_d_7', 'stairwell', null, "There's crackers in my coat. I bought them Monday. I didn't tell her.", 'x4_d_8', P('saltines'));
  n('x4_d_8', 'stairwell', null, "I sit on the stairs and eat them. After ninety seconds the light goes off. I push the button again.", null, { fx: 'fade_out', ending: 'ENDING G: NINETY SECONDS' });

  // ENDING F
  n('x4_e_1', 'hallway', null, "There's an old roll of wallpaper behind the coats. I mix some paste in the bucket.", 'x4_e_2');
  m('x4_e_2', 'hallway', null, "What are you doing. It stinks.", [
    c('Rinse the bucket out. Go in.', 'x4_in'),
    c('"Go to sleep. It\'s nearly done."', 'x4_e_3', DENY)
  ]);
  n('x4_e_3', 'hallway', null, "I cover the worst part first. The wall's soft, so I don't press hard.", 'x4_e_4');
  n('x4_e_4', 'hallway', null, "Denise knocks. I tell her Mara's better. I tell her she's gone out.", 'x4_e_5');
  m('x4_e_5', 'hallway', null, "Who is it.", 'x4_e_6');
  n('x4_e_6', 'hallway', null, "I tell Denise that's the TV. She looks at my hands. Then she leaves.", 'x4_e_7');
  n('x4_e_7', 'kitchen', null, "I wash Mara's mug and the handle comes off. I call the store to order another one.", 'x4_e_8', P('mug'));
  n('x4_e_8', 'hallway', null, "They say four to six weeks. I say that's fine. The wallpaper's already coming off at the corner. I hold it up with my hand.", null, { fx: 'fade_out', ending: 'ENDING F: FOUR TO SIX WEEKS' });

  // ENDING E. The first morning, made to happen again until it takes. `spiral`: 1 to 2 the wall gets onto them, 2 to 3 they
  // stick to it, 3 there's one of everything. `tag`: whose line it is, once that stops being clear.
  const SP = (spiral, extra) => Object.assign({ spiral }, extra);
  n('x4_f_1', 'kitchen', null, "I go in the kitchen and start the coffee. It's a Tuesday. It's a normal morning.", 'x4_f_2', SP(1.2, FLICKER));
  m('x4_f_2', 'kitchen', 'neutral', "Are you making it or not.", 'x4_f_3', SP(1.35));
  n('x4_f_3', 'kitchen', 'neutral', "I'm making it. The veins have come off the wall. They've gone in under her collar. She doesn't notice.", 'x4_f_4', SP(1.55));
  n('x4_f_4', 'kitchen', null, "I can see my face in the toaster. They're in my collar too. I pull one and the wall moves.", 'x4_f_5', SP(1.6, { self: true }));
  n('x4_f_5', 'kitchen', null, "There's one in the handle of her mug. The mug's warm. I haven't poured anything yet.", 'x4_f_6', SP(1.65, P('mug')));
  m('x4_f_6', 'kitchen', 'neutral', "That's the cheap milk.", [
    c('Leave the pot. Take her back to bed.', 'x4_in'),
    c('Pour it out. Make it again, normal.', 'x4_g_1', DENY)
  ], SP(1.75));
  n('x4_g_1', 'kitchen', 'neutral', "I pour it out and start again. It's a Tuesday. I can't turn my head.", 'x4_g_2', SP(2.15));
  m('x4_g_2', 'kitchen', 'neutral', "You're leaning on me.", 'x4_g_3', SP(2.35));
  n('x4_g_3', 'kitchen', 'neutral', "I'm not. My shoulder's stuck to the wall. When I pull, the plaster comes with it.", 'x4_g_4', SP(2.5));
  m('x4_g_4', 'kitchen', 'neutral', "Stop pulling. That's my arm.", 'x4_g_5', SP(2.62, SHAKE));
  n('x4_g_5', 'kitchen', 'neutral', "We've both got hold of the mug. I can't tell which hand is mine.", [
    c('Let go of the mug.', 'x4_g_let'),
    c('Make it again. Normal.', 'x4_h_1', DENY)
  ], SP(2.72));
  n('x4_g_let', 'kitchen', 'neutral', "I let go. It doesn't come off.", 'x4_h_1', SP(2.85));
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
        end_denial: { need: { said: 4 }, why: "(You need to bring up four things first. You've brought up {n}.)" },
        end_tired: { need: { told: 'PILLS' }, why: "(You never told her you know about the pills.)" },
        end_quiet: { need: { flag: 'TOWEL', unsaid: 'TOWEL' }, to: 'x4_m_1' }
      }
    },
    /* the second winter, then every one after it. Same scenes, same choices; the lines have worn down.
       `hold` is how long somebody takes to answer, in ms. `fx: 'dip'` is the bulb going once. */
    again: {
      s1_start: [{ text: "The stain behind the toaster got bigger again. Same shape as last time.", fx: 'dip' }, { text: "The stain's where I left it. Bigger.", fx: 'dip', hold: 500 }],
      s1_mara_1: [{ text: "It's the pipe. Don't start.", mara: 'annoyed' }, { text: "Pipe.", mara: 'away', hold: 800 }],
      s1_mara_2: [{ text: "You're doing the wall again. Are you making the coffee or not.", mara: 'annoyed' }, { text: "Are you making the coffee.", mara: 'closed', hold: 700 }],
      s1_coffee_quiet: [{ text: "I rinse out the pot. The grey fuzz is back on her mug." }, { text: "There's grey fuzz on her mug again." }],
      s1_coffee_mara: [{ text: "Not the cheap milk." }, { text: "Not that milk.", hold: 700 }],
      s1_sleep_snap: [{ text: "Don't look at my eyes." }, { text: "Stop looking.", mara: 'away' }],
      s1_sleep_2: [{ speaker: 'NARRATOR', text: "She says she slept. She says it's the radiator. I go get dressed.", mara: 'away' }, { text: "I slept. Go get dressed.", mara: 'closed', hold: 700 }],
      x1_mug_2: [{ text: "It's Tuesday. I'm washing my hair. Don't touch anything. You always touch something.", mara: 'annoyed' }, { text: "Tuesday. Hair. Don't touch anything.", mara: 'away', hold: 800 }],
      x1_kitchen: [{ text: "She shuts the bathroom door. The pipes start. The middle drawer's open. I didn't open it." }, { text: "She shuts the door. The drawer's open again." }],
      x1_k_stain_1: [{ text: "The stain's past both my hands now. It comes off on my palm." }, { text: "There's two clean patches on the stain. They're the size of my hands." }],
      x1_k_stain_2: [{ text: "It smears. There's more pencil under it." }, { text: "It smears. The pencil goes all the way down." }],
      x1_ring_1: [{ text: "I'm already in the hall when the phone rings." }, { text: "I've got my hand on the phone. Then it rings." }],
      x1_k_toaster: [{ text: "Wet plaster in the toaster. Fresh crumbs again. I didn't make toast." }, { text: "Plaster. Crumbs. Not mine." }],
      x1_k_sink_1: [{ text: "Saturday's soup. I thought I ate that. Her mug's under it." }, { text: "The soup. Her mug. The sponge is still wet." }],
      x1_k_window: [{ text: "The mold's back on the window frame." }, { text: "The mold's all the way up the window frame now." }],
      x2_b_mirror: [{ text: "Her pills. I count them. Thirty." }, { text: "I don't count them. It's thirty." }],
      x3_l_shelf: [{ text: "The photo's face down again. There's more damp on my side." }, { text: "The photo's face down. My side's nearly gone." }],
      x4_h_calendar: [{ text: "Nothing crossed off since November eleventh. I still don't know what today is." }, { text: "I turn the page. It's November again." }]
    },
    /* places worth going back to, once you've been there */
    marks: [
      ['s1_mara_2', 'Act 1. The coffee.'], ['s2_hair_3', 'Act 2. Her hair.'], ['s3_soup_3', 'Act 3. The saltines.'],
      ['x4_hall', 'Act 4. The hall.'], ['s4_end_3', 'The last thing you say.']
    ],
    /* clues that aren't there the first winter, so the first count can still come out even */
    late: ['LIST', 'MESSAGE'],
    /* clues that have changed their name, for saves that still hold the old one */
    renamed: { RAISIN: 'TOASTER' },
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
