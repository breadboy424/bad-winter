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
  const spot = (name, label, next) => ({ label, spot: name, next });
  const P = (prop) => ({ prop });
  const HUB = { explore: true };
  const SHAKE = { fx: 'micro_shake' }, FLICKER = { fx: 'flicker' };

  // ------------------------------------------------------------------ ACT 1. A Tuesday in November.
  decay = 0;

  // after "Don't put the cheap milk in it."
  n('x1_milk_1', 'kitchen', 'annoyed', "The cheap milk's all there is. I put it in and stir for a while so it looks like I thought about it.", 'x1_milk_2');
  m('x1_milk_2', 'kitchen', 'neutral', "Is that the good one.", [
    c('"Yeah."', 'x1_milk_yes', DENY),
    c('"It\'s the only one."', 'x1_milk_only', RESENT)
  ]);
  m('x1_milk_yes', 'kitchen', 'soft', "See. You can taste it. The other stuff coats your teeth.", 'x1_mug_1');
  m('x1_milk_only', 'kitchen', 'annoyed', "Then I'll have it black and have a stomach all day. Thank you.", 'x1_mug_1');

  // after "Go get dressed."
  n('x1_dress_1', 'kitchen', 'neutral', "I put on yesterday's pants. When I get back she's made the coffee herself. It's all in her mug. She's left me an inch in the pot, with bits.", [
    c('Drink the inch.', 'x1_dress_drink', DENY),
    c('Dump it. Make a new pot.', 'x1_dress_dump', RESENT)
  ]);
  m('x1_dress_drink', 'kitchen', 'neutral', "Good, right. I made it strong.", 'x1_mug_1');
  m('x1_dress_dump', 'kitchen', 'annoyed', "Oh, a whole production. Do you want a little hat.", 'x1_mug_1');

  n('x1_mug_1', 'kitchen', null, "It's her mug. She walked out of a diner with it under her coat. I paid for the eggs and left a big tip. It's got a chip in the rim. That was me.", 'x1_mug_2', P('mug'));
  m('x1_mug_2', 'kitchen', 'neutral', "It's Tuesday. I'm doing my hair before upstairs gets all the hot. Don't move anything, I know where everything is.", 'x1_kitchen');

  // hub 1
  n('x1_kitchen', 'kitchen', null, "The bathroom door sticks, then it shuts. The pipes start knocking. I've got the kitchen for about twenty minutes.", [
    spot('stain', 'The stain', 'x1_k_stain_1'),
    spot('toaster', 'The toaster', 'x1_k_toaster'),
    spot('sink', 'The dishes', 'x1_k_sink_1'),
    spot('window', 'The window', 'x1_k_window'),
    spot('table', 'The table', 'x1_k_table'),
    spot('fridge', 'The fridge', 'x1_k_fridge_1'),
    c('Go see about the phone.', 'x1_hall')
  ], HUB);
  n('x1_k_stain_1', 'kitchen', null, "In September I could cover the stain with one hand. Now I try it with two. The middle's cold and some of it comes off on my palm.", 'x1_k_stain_2', P('stain'));
  n('x1_k_stain_2', 'kitchen', null, "Somebody before us patched the paper there and the stripes don't meet. I noticed it the day we moved in. I bring it up about once a month.", 'x1_kitchen');
  n('x1_k_toaster', 'kitchen', null, "Only the left side heats. She gets the left side. I shake the toaster out in the sink and there's a raisin in it. We don't buy raisin bread.", 'x1_kitchen', P('toaster'));
  n('x1_k_sink_1', 'kitchen', null, "Dishes were my turn Sunday and they're my turn now. I've asked how that works. Her oatmeal bowl has set. I'm eleven ahead, going back to Labor Day.", [
    c('Wash mine. Leave hers.', 'x1_k_sink_mine', RESENT),
    c('Wash all of it.', 'x1_k_sink_all', DENY)
  ]);
  n('x1_k_sink_mine', 'kitchen', null, "One bowl and a spoon. It takes a minute. Now there's just hers, and it looks like I did it on purpose.", 'x1_kitchen');
  n('x1_k_sink_all', 'kitchen', null, "I use a butter knife on the oatmeal. I stack hers at the front of the rack so she'll see. Twelve.", 'x1_kitchen');
  n('x1_k_window', 'kitchen', null, "Our window looks at another window. The man over there irons in his undershirt. He waved once, in the summer, and we both got down on the floor.", 'x1_kitchen');
  n('x1_k_table', 'kitchen', null, "The short leg's on a folded matchbook. We keep the saltines in the fruit bowl. She goes through and takes the whole ones. I get the broken ones.", 'x1_kitchen', P('saltines'));
  n('x1_k_fridge_1', 'kitchen', null, "In the fridge there's mustard, half an onion, the cheap milk, and the carton from the good milk, which she finished and put back.", [
    c('Fill it up with the cheap stuff.', 'x1_k_fridge_fill', DENY),
    c("Leave it where she'll see it.", 'x1_k_fridge_leave', RESENT)
  ]);
  n('x1_k_fridge_fill', 'kitchen', null, "I use the funnel. I dry the funnel and put it back in the drawer facing the way it was facing.", 'x1_kitchen');
  n('x1_k_fridge_leave', 'kitchen', null, "I turn it so the label's out. I shut the door. Then I open it again and turn it a bit more.", 'x1_kitchen');

  // hub 2
  n('x1_hall', 'hallway', null, "It's fourteen steps from the front door to the bedroom. She's singing in the tub, the same four words. She doesn't know the rest of it.", [
    spot('calendar', 'The calendar', 'x1_h_calendar'),
    spot('coats', 'The coats', 'x1_h_coats'),
    spot('door', 'The front door', 'x1_h_door'),
    spot('mirror', 'The mirror', 'x1_h_mirror'),
    spot('phone', 'The machine', 'x1_h_phone'),
    spot('floor', 'The floorboards', 'x1_h_floor'),
    c('Play the message.', 'x1_msg_1')
  ], HUB);
  n('x1_h_calendar', 'hallway', null, "The calendar's free from a tire place. We don't have a car. She quit crossing off days on the eleventh. Today's circled in red. She says dentist, but she moved it.", 'x1_hall', P('calendar'));
  n('x1_h_coats', 'hallway', null, "Four hooks. She's got three. There's a restaurant mint in the pocket of her good coat. I eat it and put the wrapper back.", 'x1_hall');
  n('x1_h_door', 'hallway', null, "Our keys have a red tag that says HOME. Behind them on the hook are the ones for the shop. She was supposed to turn those in when she stopped going.", 'x1_hall', P('keys'));
  n('x1_h_mirror', 'hallway', null, "She does her lipstick in this one. The light's behind you, so you look better. I try it. I look like I came to read the meter.", 'x1_hall');
  n('x1_h_phone', 'hallway', null, "The machine says 1. She's put a coaster over it. You can still see the light around the edges.", 'x1_hall', P('machine'));
  n('x1_h_floor', 'hallway', null, "The third board and the fifth board creak. I step over them at night, or she says 'what.' Just 'what,' wide awake, from the bed.", 'x1_hall');

  n('x1_msg_1', 'hallway', null, "It's the landlord. He's sending a guy about the wall on Thursday. You can hear him eating.", 'x1_msg_2', P('machine'));
  n('x1_msg_2', 'hallway', null, "The phone rings while I'm standing there. It's Denise from the shop. She asks how Mara's doing, and then she asks about the shop keys again.", 'x1_msg_3');
  m('x1_msg_3', 'hallway', null, "Who was that.", [
    c('"Landlord. A guy\'s coming Thursday."', 'x1_msg_landlord'),
    c('"Denise wants her keys."', 'x1_msg_denise', RESENT),
    c('"Wrong number."', 'x1_msg_wrong', DENY)
  ]);
  m('x1_msg_landlord', 'hallway', null, "Which Thursday. Did he say which Thursday.", 'x1_trash_1');
  m('x1_msg_denise', 'hallway', null, "Tell her I mailed them.", 'x1_trash_1');
  m('x1_msg_wrong', 'hallway', null, "Long wrong number.", 'x1_trash_1');
  n('x1_trash_1', 'hallway', 'soft', "She comes out with her hair wet and combed flat. She smells of green apples. She's dripped all the way from the bathroom to my shoe.", 'x1_trash_2');
  m('x1_trash_2', 'hallway', 'neutral', "It's trash night. And get the mail. If it's got a little window in it I don't want it.", 'x1_st_1');

  n('x1_st_1', 'stairwell', null, "The stairwell light's on a button. You get ninety seconds. With two bags that gets you to about the second landing.", 'x1_st_2');
  n('x1_st_2', 'stairwell', null, "New notice. Repairs are delayed until spring. DO NOT CALL OFFICE. DO NOT OPEN WALLS. I didn't know people were opening walls.", 'x1_st_3', P('notice'));
  n('x1_st_3', 'stairwell', null, "City Gas and Edison. They're both for CURRENT RESIDENT. Mara says that could be anybody.", [
    c('Put those two in my coat for now.', 'x1_st_coat', DENY),
    c('Take them up. Put them on top.', 'x1_st_top', RESENT)
  ], P('mail'));
  n('x1_st_coat', 'stairwell', null, "The bills go in my inside pocket. I'll give them to her Friday. She's easier on Fridays.", 'x1_st_4');
  n('x1_st_top', 'stairwell', null, "The bills will go in the breadbox with the others. The bread's been on top of the fridge since the summer.", 'x1_st_4');
  n('x1_st_4', 'stairwell', null, "The light goes off while I'm on the landing. I know where the button is. I stand there for a bit anyway, holding the rail.", 'x1_lv_1');

  n('x1_lv_1', 'livingroom', 'neutral', "After dinner she has the couch and I have the arm of the couch. The weather's on with the sound down.", 'x1_lv_2');
  m('x1_lv_2', 'livingroom', 'annoyed', "Look at that tie. Somebody let him go to work in that.", 'x1_lv_3');
  n('x1_lv_3', 'livingroom', 'neutral', "The weatherman's got little suns all the way to the weekend. She says rain, because of her knee. She wants to bet the dishes.", [
    c('Bet on the weatherman.', 'x1_lv_bet'),
    c('"I\'ll take rain too."', 'x1_lv_rain', DENY),
    c('"I do the dishes anyway."', 'x1_lv_dishes', RESENT)
  ]);
  m('x1_lv_bet', 'livingroom', 'annoyed', "Okay. And wear the gloves this time. I don't want to hear about your hands.", 'x1_lv_plant');
  m('x1_lv_rain', 'livingroom', 'annoyed', "You can't have rain. I've got rain.", 'x1_lv_plant');
  m('x1_lv_dishes', 'livingroom', 'glare', "You do them at people.", 'x1_lv_plant');
  m('x1_lv_plant', 'livingroom', 'neutral', "And quit breathing on my plant when you go by. That was one leaf in a yogurt cup when I got it.", 'x1_lv_feet');
  n('x1_lv_feet', 'livingroom', 'soft', "The heat's never worked in here. She sticks her bare feet under my leg without asking. They're freezing. She needs to cut her toenails.", 'x1_lv_bottle');
  m('x1_lv_bottle', 'livingroom', 'soft', "Don't get excited. You're a hot water bottle.", 'x1_lv_numb');
  n('x1_lv_numb', 'livingroom', 'closed', "My leg goes dead during the sports. I can't reach the set from here and she's asleep, so we watch a man sell knives.", 'x1_bed');
  n('x1_bed', 'bedroom', null, "My socks are on the bedroom radiator. I left them on the bathroom floor this morning. They're hot right down to the toe. I don't bring it up.", 'x1_lock_1', P('radiator'));
  m('x1_lock_1', 'bedroom', null, "Is the door locked.", 'x1_lock_2');
  n('x1_lock_2', 'hallway', null, "I say yes. Then I go down the hall and lock it.", 's2_transition');

  // ------------------------------------------------------------------ ACT 2. December, a Sunday and after.
  decay = 1;

  // the fight
  m('x2_f_1', 'bathroom', 'annoyed', "Go on. You've got a face on. Say it.", 'x2_f_2');
  n('x2_f_2', 'bathroom', 'glare', "I say we're out of toilet paper.", 'x2_f_3');
  m('x2_f_3', 'bathroom', 'annoyed', "It's behind the hamper. I told you it was behind the hamper.", 'x2_f_4');
  n('x2_f_4', 'bathroom', 'away', "There's four rolls behind the hamper. I put one on the holder backwards, the way she hates.", 'x2_f_5');
  m('x2_f_5', 'bathroom', 'glare', "I'm going to lie down. You have the bathroom, since you're running it.", 'x2_bath');

  // the hair-washing
  n('x2_w_1', 'bathroom', null, "We've got two buckets. One sits under the drip and one's clean. I'm holding the drip one. I put it back and get the other one.", 'x2_w_2', P('bucket'));
  n('x2_w_2', 'bathroom', 'closed', "She hangs her head over the tub and I pour. It runs off grey, then sort of tan. I'm doing it too fast.", 'x2_w_3');
  m('x2_w_3', 'bathroom', 'closed', "That's my ear. That's my ear again.", 'x2_w_4');
  n('x2_w_4', 'bathroom', 'closed', "It's coming out in my fingers in little loops. I wipe them on the inside of my shirt. She asks what I'm stopping for.", [
    c('"Soap in my eye."', 'x2_w_soap', DENY),
    c('"You\'re shedding."', 'x2_w_shed', RESENT)
  ]);
  m('x2_w_soap', 'bathroom', 'soft', "Big baby. Let me see. No, do me first, it's running down my neck.", 'x2_w_5');
  m('x2_w_shed', 'bathroom', 'glare', "So are you. Look at that drain. That's all you, that drain.", 'x2_w_5', SHAKE);
  m('x2_w_5', 'bathroom', 'away', "Give me the towel. I'm going to go sit by the heat. That tub's got a ring now.", 'x2_bath');

  // the one where nobody says anything
  n('x2_q_1', 'bathroom', 'away', "I turn it off. The pipe keeps running for a while behind the tiles. We both look at the faucet.", 'x2_q_2');
  m('x2_q_2', 'bathroom', 'neutral', "What are we having.", 'x2_q_3');
  n('x2_q_3', 'bathroom', 'neutral', "It's ten in the morning. I say eggs. She says we had eggs. She goes off to lie down and leaves the door open so the cold gets in.", 'x2_bath');

  // hub 3
  n('x2_bath', 'bathroom', null, "She's gone. There's nothing for me to do in here. I sit on the edge of the tub and look at the bath mat.", [
    spot('mirror', 'Behind the mirror', 'x2_b_mirror_1'),
    spot('sink', 'The sink', 'x2_b_sink'),
    spot('tub', 'The tub', 'x2_b_tub'),
    spot('bucket', 'That bucket', 'x2_b_bucket_1'),
    spot('tiles', 'The tiles', 'x2_b_tiles'),
    spot('towels', 'The towels', 'x2_b_towels'),
    c("Someone's knocking. Go and see.", 'x2_v_1')
  ], HUB);
  n('x2_b_mirror_1', 'bathroom', null, "Aspirin. Her tweezers. Lipsticks worn down flat, all the same color. A box of hair dye with the gloves gone.", 'x2_b_mirror_2');
  n('x2_b_mirror_2', 'bathroom', null, "There's a bottle from the drugstore with her name on it. I tip it out and count. Same as last week. I put it back with the label to the left.", 'x2_bath');
  n('x2_b_sink', 'bathroom', null, "Her brush is on the edge of the sink. I clean it out with my fingers and it takes a while. I hide what I get in the trash, under a tissue.", 'x2_bath', P('hairbrush'));
  n('x2_b_tub', 'bathroom', null, "The apple shampoo's about where the pen mark is. I made the pen mark, in November. I told myself it was so we'd know when to buy more.", 'x2_bath');
  n('x2_b_bucket_1', 'bathroom', null, "This bucket's for the drip. It takes about four days to fill, and neither of us has ever said whose job it is.", [
    c('Empty it.', 'x2_b_bucket_empty', DENY),
    c('Slide it back. See if she does it.', 'x2_b_bucket_leave', RESENT)
  ], P('bucket'));
  n('x2_b_bucket_empty', 'bathroom', null, "It smells like pennies. I tip it down the tub and run the tap after so there won't be a ring. There's a ring.", 'x2_bath');
  n('x2_b_bucket_leave', 'bathroom', null, "It's an inch off the top. I slide it back with both hands, very slowly, so she'll be the one who spills it.", 'x2_bath');
  n('x2_b_tiles', 'bathroom', null, "The grout's gone black along the floor. I went at it last week with a toothbrush. Her old one. I'm fairly sure it was the old one.", 'x2_bath');
  n('x2_b_towels', 'bathroom', null, "One towel's for hair and one's for the floor. I've been drying my face on the floor one since about Wednesday.", 'x2_bath');

  // Denise
  m('x2_v_1', 'hallway', 'glare', "Don't open it.", 'x2_v_2', SHAKE);
  n('x2_v_2', 'hallway', 'annoyed', "Through the peephole it's Denise, in a hat, holding a dish. Mara tells me to say she's out. She says it in her normal voice. The hat moves.", 'x2_v_3');
  m('x2_v_3', 'hallway', 'glare', "The dentist. Say I'm at the dentist.", [
    c('"She\'s at the dentist, Denise."', 'x2_v_dentist', DENY),
    c('"She\'s right behind me, Denise."', 'x2_v_here', RESENT)
  ]);
  n('x2_v_dentist', 'hallway', 'away', "I tell her through the gap with the chain on. It's Sunday. Denise says oh, good, her teeth.", 'x2_v_4');
  m('x2_v_here', 'hallway', 'glare', "I'm in my robe, Denise. Don't look over here. Talk to that one.", 'x2_v_4', SHAKE);
  n('x2_v_4', 'hallway', null, "Denise asks about the shop keys. They're on the hook behind ours, two inches from my ear. I say we're turning the place upside down.", 'x2_v_5', P('keys'));
  n('x2_v_5', 'hallway', null, "The dish won't fit through with the chain on. We both push for a while. She says she'll leave it on the mat. She says everybody says hi.", 'x2_v_6');
  m('x2_v_6', 'kitchen', 'annoyed', "Noodles. She puts raisins in it. She puts raisins in everything. Get rid of it.", [
    c('Scrape it into the trash.', 'x2_v_scrape', DENY),
    c('Eat it over the sink.', 'x2_v_eat', RESENT)
  ]);
  n('x2_v_scrape', 'kitchen', 'neutral', "I scrape it. It smells really good. I say 'ugh' so she can hear.", 'x2_v_7');
  n('x2_v_eat', 'kitchen', 'glare', "I eat it standing up, with the big spoon. It's still warm in the middle. She watches me do it and swallows when I swallow.", 'x2_v_7');
  m('x2_v_7', 'kitchen', 'away', "How'd Denise look.", 'x2_v_8');
  n('x2_v_8', 'kitchen', 'away', "I say Denise looked tired. I say kind of puffy. She looked nice. She had earrings on.", 'x2_v_9');
  m('x2_v_9', 'kitchen', 'soft', "She always had a puffy face.", 'x2_r_1');

  // the rent
  n('x2_r_1', 'livingroom', 'away', "Thursday I count the rent out on the coffee table. It's thirty-eight short. I count it again with my lips moving.", 'x2_r_2', FLICKER);
  n('x2_r_2', 'livingroom', 'neutral', "There's a new jar by her foot. Face cream. It says PARIS on the lid. She's left the price on. Thirty-eight dollars.", 'x2_r_3');
  m('x2_r_3', 'livingroom', 'annoyed', "What. It was on sale.", [
    c('"Did I say anything."', 'x2_r_say', RESENT),
    c('"I probably counted wrong."', 'x2_r_wrong', DENY)
  ]);
  m('x2_r_say', 'livingroom', 'glare', "You counted it twice.", 'x2_r_4');
  m('x2_r_wrong', 'livingroom', 'neutral', "You lose your place around sixty. You always have.", 'x2_r_4');
  n('x2_r_4', 'hallway', null, "Then the landlord's on the phone. He says the guy came, that Thursday. He knocked for ten minutes and he could hear a television.", 'x2_r_5', P('machine'));
  n('x2_r_5', 'hallway', null, "I was at work that Thursday. In the other room Mara turns the sound down. The landlord asks how the wall is.", [
    c('"About the same."', 'x2_r_same', DENY),
    c('"Bigger. It\'s wet."', 'x2_r_wet', RESENT)
  ]);
  n('x2_r_same', 'hallway', null, "The landlord says good. He says that's old buildings. We agree about old buildings for a while.", 'x2_r_6');
  n('x2_r_wet', 'hallway', null, "The landlord says wet how. I say wet. He says put a bucket under it. Then he asks if I know what the date is.", 'x2_r_6');
  m('x2_r_6', 'livingroom', 'away', "That guy didn't knock. He sort of scratched. I thought it was the pipe.", 'x2_n_1');

  // the bad night
  n('x2_n_1', 'bedroom', null, "The clock says ten past three, so it's ten to. Mara's sitting up. She says the radiator's doing it on purpose.", 'x2_n_2', { prop: 'radiator', fx: 'flicker' });
  n('x2_n_2', 'bedroom', 'away', "I go and turn the knob. It's been painted stuck since before us. I grunt a bit so it sounds like I'm getting somewhere.", 'x2_n_3');
  m('x2_n_3', 'bedroom', 'neutral', "Put the lamp on. And leave it on. I'm looking at something.", 'x2_n_4');
  n('x2_n_4', 'bedroom', 'neutral', "She's looking at the paper over the bed. It's bubbled a little. It did that last winter too. There's sweat on her lip and I can see my breath.", [
    c('"It\'s just the damp. Lie down."', 'x2_n_damp', DENY),
    c('"I\'ve got work in the morning."', 'x2_n_work', RESENT)
  ]);
  m('x2_n_damp', 'bedroom', 'annoyed', "I know it's the damp. I'm only looking.", 'x2_n_5');
  m('x2_n_work', 'bedroom', 'glare', "So go to sleep. You're so good at it.", 'x2_n_5');
  n('x2_n_5', 'bedroom', 'away', "I move the clothes off the chair and sit in it. One of the slats is gone, so you have to lean left.", [
    { if: { resentment: 7 }, next: 'x2_n_nose' },
    { if: { denial: 7 }, next: 'x2_n_smell' },
    { next: 'x2_n_mint' }
  ]);
  m('x2_n_nose', 'bedroom', 'glare', "You breathe through your nose now. All day long. In and out. Like I'm a bill that came.", 'x2_n_nose_2');
  n('x2_n_nose_2', 'bedroom', 'glare', "I tell her I've got a cold. I breathe through my mouth for a while and she listens to that.", 'x2_n_6');
  m('x2_n_smell', 'bedroom', 'neutral', "You'd tell me if I smelled.", 'x2_n_smell_2');
  n('x2_n_smell_2', 'bedroom', 'neutral', "I say sure I would. She lifts her arm and sniffs her sleeve, and looks at me the whole time she's doing it.", 'x2_n_6');
  m('x2_n_mint', 'bedroom', 'annoyed', "Somebody ate the mint out of my good coat. They put the wrapper back.", 'x2_n_mint_2');
  n('x2_n_mint_2', 'bedroom', 'annoyed', "I say it could've been the guy who came about the wall. She says he never came in. I say well.", 'x2_n_6');
  n('x2_n_6', 'bedroom', 'closed', "She's asleep around five, sitting up, with her mouth open. I tip her down onto the pillow a bit at a time. She's got hold of my cuff.", 'x2_n_7');
  m('x2_n_7', 'bedroom', 'annoyed', "You snored. And you left that lamp on all night. That's money.", 's3_transition');

  // ------------------------------------------------------------------ ACT 3. January, probably.
  decay = 2;

  m('x3_p_1', 'kitchen', 'glare', "So go get some, if it bothers you so much. They're open till eleven.", 'x3_go');
  n('x3_b_1', 'kitchen', 'neutral', "I look at the fridge instead. The bulb in it went last week. You have to find things by feel.", 'x3_b_2');
  m('x3_b_2', 'kitchen', 'away', "They're open till eleven. I'm only saying.", 'x3_go');
  n('x3_go', 'kitchen', 'away', "I've got one arm in my coat. She's lining the sleeve up with the edge of the table.", [
    c('Go now.', 'x3_st', RESENT),
    c('Take the coat off. Sit down.', 'x3_s_1', DENY)
  ]);

  // stay
  n('x3_s_1', 'kitchen', null, "I have one of the broken ones. It bends before it snaps. I say 'mm.'", 'x3_s_2', P('saltines'));
  m('x3_s_2', 'kitchen', 'annoyed', "You're getting crumbs on my side.", 'x3_s_3');
  n('x3_s_3', 'kitchen', 'away', "I get up to rinse a glass. When I turn around two more of the broken ones are gone and she's brushing off her front.", 'x3_lv_1');

  // hub 4: go
  n('x3_st', 'stairwell', null, "The store took six minutes. I got two boxes. Now I'm at the bottom of the stairs with the bag and I haven't started up them.", [
    spot('mailboxes', 'The mailbox', 'x3_t_mail'),
    spot('stairs', 'The stairs', 'x3_t_stairs'),
    spot('window', 'The window', 'x3_t_window'),
    spot('notice', 'The notice', 'x3_t_notice'),
    spot('bulb', 'The light', 'x3_t_bulb'),
    spot('bags', 'The trash', 'x3_t_bags'),
    c('Go up.', 'x3_up_1')
  ], { explore: true, fx: 'flicker' });
  n('x3_t_mail', 'stairwell', null, "Our mailbox won't shut. There's one from Edison stamped FINAL. I push it down to the back where the flyers are.", 'x3_st', P('mail'));
  n('x3_t_stairs', 'stairwell', null, "I sit on the fourth step, because the third one's wet. Last week I did most of a crossword here. I told her it was the bus.", 'x3_st');
  n('x3_t_window', 'stairwell', null, "If you lean you can see our kitchen, and the ironing man's. He's got curtains now. Ours is the one with no light on.", 'x3_st');
  n('x3_t_notice', 'stairwell', null, "Somebody's written WHEN across the notice. That's Mara's W. She told me she hasn't been down these stairs since before the holidays.", 'x3_st', P('notice'));
  n('x3_t_bulb', 'stairwell', null, "The landlord's put a weaker bulb in. It's still ninety seconds. I've pushed the button nine times.", 'x3_st');
  n('x3_t_bags', 'stairwell', null, "Our bag from last week's still here. I know it's ours, that's Denise's foil. I've still got the dish. I keep saying I'll drop it off.", 'x3_st');

  m('x3_up_1', 'kitchen', 'annoyed', "Was there a line.", [
    c('"Out the door."', 'x3_up_line', DENY),
    c('"I sat on the stairs."', 'x3_up_stairs', RESENT)
  ]);
  m('x3_up_line', 'kitchen', 'neutral', "For crackers. At this hour.", 'x3_up_2');
  m('x3_up_stairs', 'kitchen', 'away', "With my crackers.", 'x3_up_2');
  n('x3_up_2', 'kitchen', 'neutral', "She goes through the first sleeve and lines up the whole ones. She gets nine. I carried that bag flat the entire way.", 'x3_lv_1');

  n('x3_lv_1', 'livingroom', 'away', "By the end of the month she's on the couch for good. She says it's her back. The drip bucket's on the floor by her head.", 'x3_lv_2', FLICKER);
  m('x3_lv_2', 'livingroom', 'annoyed', "I'm going to the bathroom. By myself. Don't stand outside it.", 'x3_living');

  // hub 5
  n('x3_living', 'livingroom', null, "It takes her a while to get down the hall. I hear the bolt, then the tap. I stand on the rug with my hands in my pockets.", [
    spot('tv', 'The TV', 'x3_l_tv'),
    spot('couch', 'The couch', 'x3_l_couch'),
    spot('shelf', 'The shelf', 'x3_l_shelf'),
    spot('plant', 'Her plant', 'x3_l_plant'),
    spot('window', 'The window', 'x3_l_window'),
    spot('ceiling', 'The ceiling', 'x3_l_ceiling'),
    c("That's the bolt. She's coming back.", 'x3_a_1')
  ], HUB);
  n('x3_l_tv', 'livingroom', null, "It's the same weatherman in the same tie. The picture rolls, so his head keeps coming up from under his feet. He's still got the little suns.", 'x3_living');
  n('x3_l_couch', 'livingroom', null, "There's a dent in the couch where she goes, and it's damp. I put a towel down. Then I take it up again, because she'd know I'd felt the cushion.", 'x3_living');
  n('x3_l_shelf', 'livingroom', null, "She's put the ferris wheel photo face down. She wouldn't go on it. We paid for the photo and said we did. The damp's gotten in on the right. That's my side.", 'x3_living', P('photo'));
  n('x3_l_plant', 'livingroom', null, "I touch one of the leaves on her plant and it comes off. I hold it up against the stem for a second. Then I put it in my pocket.", 'x3_living', P('plant'));
  n('x3_l_window', 'livingroom', null, "There's ice on the inside of the window. She's scratched one of the weatherman's little suns in it with her nail.", 'x3_living');
  n('x3_l_ceiling', 'livingroom', null, "There's a brown ring on the ceiling. She says upstairs let their tub run over. It could be that. I haven't asked them.", 'x3_living');

  // the plant
  m('x3_a_1', 'livingroom', 'annoyed', "What did you do to my plant.", 'x3_a_2');
  m('x3_a_2', 'livingroom', 'glare', "You stopped watering it. I knew you'd stop.", [
    c('"I water it every Sunday."', 'x3_a_sunday', RESENT),
    c('"I must have forgot."', 'x3_a_forgot', DENY)
  ]);
  m('x3_a_sunday', 'livingroom', 'annoyed', "What are you doing it Sundays for. I do it Tuesdays.", 'x3_a_3');
  m('x3_a_forgot', 'livingroom', 'annoyed', "Well, I didn't. I've done it every Tuesday.", 'x3_a_3');
  n('x3_a_3', 'livingroom', null, "I've done it every Sunday since we got it. I tip the pot and brown water runs out on the rug. The dirt smells like behind the toaster.", 'x3_a_4', P('plant'));
  m('x3_a_4', 'livingroom', 'glare', "You drowned it.", [
    c('"It might come back."', 'x3_a_back', DENY),
    c('"We both did."', 'x3_a_both', RESENT),
    c('Pick it up. Take it out to the trash.', 'x3_a_out', { denial: 1, resentment: 1 })
  ], SHAKE);
  m('x3_a_back', 'livingroom', 'away', "It's mush. Put your finger in it. Go on.", 'x3_a_5');
  m('x3_a_both', 'livingroom', 'annoyed', "I was doing it first.", 'x3_a_5');
  m('x3_a_out', 'livingroom', 'glare', "Put it down. Put that down. That's mine.", 'x3_a_5', SHAKE);
  m('x3_a_5', 'livingroom', 'soft', "That was one leaf in a yogurt cup.", 'x3_a_6');
  n('x3_a_6', 'livingroom', 'away', "She keeps the pot on her lap all through the weather. It's getting on her robe. There's sleet hitting the window and the weatherman says clear.", [
    { if: { resentment: 9 }, next: 'x3_res_1' },
    { if: { denial: 9 }, next: 'x3_den_1' },
    { next: 'x3_lock_1' }
  ]);

  // kept score
  n('x3_res_1', 'kitchen', null, "I go do the dishes. I'm about sixty ahead. I put every plate down harder than it needs.", 'x3_res_2');
  m('x3_res_2', 'kitchen', null, "Why don't you just throw them.", 'x3_res_3');
  n('x3_res_3', 'kitchen', null, "I've got her mug. I hold it out over the floor for a bit. Then I wash it twice.", [
    { if: { denial: 9 }, next: 'x3_den_1' },
    { next: 'x3_lock_1' }
  ], P('mug'));

  // kept lying
  m('x3_den_1', 'livingroom', 'annoyed', "This is the cheap milk.", 'x3_den_2');
  n('x3_den_2', 'livingroom', 'neutral', "I say it's the good milk. I go get the carton and show her the label. I've been filling it out of the other one for weeks.", 'x3_den_3');
  m('x3_den_3', 'livingroom', 'neutral', "I can hear you with the funnel, you know.", 'x3_den_4');
  n('x3_den_4', 'livingroom', 'soft', "She finishes it. She holds the mug out until I take it.", 'x3_lock_1');

  m('x3_lock_1', 'livingroom', 'closed', "Is the door locked.", 'x3_lock_2');
  n('x3_lock_2', 'livingroom', 'closed', "I say yes. I don't get up. I don't think I locked it.", 's4_transition');

  // ------------------------------------------------------------------ ACT 4. Still winter.
  decay = 3;

  // hub 6
  n('x4_hall', 'hallway', null, "She's moved into the bedroom. She says the couch had a smell. It's still fourteen steps. I do them along the edge, where the nails are.", [
    spot('calendar', 'The calendar', 'x4_h_calendar'),
    spot('coats', 'My coat', 'x4_h_coats'),
    spot('door', 'The front door', 'x4_h_door'),
    spot('mirror', 'The mirror', 'x4_h_mirror'),
    spot('phone', 'The machine', 'x4_h_phone'),
    spot('floor', 'The floorboards', 'x4_h_floor'),
    c('Go on down to the end.', 'x4_call')
  ], HUB);
  n('x4_h_calendar', 'hallway', null, "Nobody's crossed off a day since the eleventh of November. I get a pen out. I don't know how many to do, so I put the pen back.", 'x4_hall', P('calendar'));
  n('x4_h_coats', 'hallway', null, "There's eleven envelopes in the inside pocket of my coat, gas and electric. It hangs crooked. I was going to show her Friday.", 'x4_hall', P('mail'));
  n('x4_h_door', 'hallway', null, "The key hook's coming out of the wall by the front door. Both sets have slid down to the end of it, ours and the shop's. I push it back in.", 'x4_hall', P('keys'));
  n('x4_h_mirror', 'hallway', null, "She's hung a towel over the mirror. It's the floor towel. I straighten it.", 'x4_hall');
  n('x4_h_phone', 'hallway', null, "The machine says 9. I play the last one. It's Denise, saying she'll just come by, then. I don't play the other eight.", 'x4_hall', P('machine'));
  n('x4_h_floor', 'hallway', null, "The third board and the fifth board don't creak anymore. They go down and come up slow. There's water in my heel print.", 'x4_hall');

  m('x4_call', 'hallway', null, "I can hear you standing there.", [
    c('Go in.', 'x4_in'),
    c('"I\'m taking the trash out."', 'x4_d_1', RESENT, { resentment: 13 }),
    c('"I\'m just fixing the wallpaper."', 'x4_e_1', DENY, { denial: 13 })
  ]);
  n('x4_in', 'bedroom', null, "There's a pair of my socks on the radiator. They've gone hard and they've got dust on them. I was looking for those.", [
    { if: { denial: 9 }, next: 'x4_in_milk' },
    { if: { resentment: 9 }, next: 'x4_in_chair' },
    { next: 's4_end_1' }
  ], P('radiator'));
  n('x4_in_milk', 'bedroom', 'closed', "The good milk's by the bed with a straw in it. She's written CHEAP across the carton in eyebrow pencil.", 's4_end_1');
  n('x4_in_chair', 'bedroom', 'closed', "My pillow's on the chair, and my alarm clock. I didn't put them there. Nobody's fixed the slat.", 's4_end_1');

  // ENDING D
  m('x4_d_1', 'hallway', null, "It isn't trash night.", 'x4_d_2');
  n('x4_d_2', 'hallway', null, "I've already got my coat on. I take the keys off the hook by feel.", [
    c('Hang the coat back up. Go in.', 'x4_in'),
    c('Pull the front door shut after me.', 'x4_d_3', RESENT)
  ]);
  n('x4_d_3', 'stairwell', null, "I'm on the landing before I notice I didn't bring any trash.", 'x4_d_4');
  n('x4_d_4', 'stairwell', null, "There's no red tag on these. They're the shop keys. Ours are back on the hook, and the door latches by itself.", 'x4_d_5');
  m('x4_d_5', 'stairwell', null, "If you're going, get milk. Get the good one.", 'x4_d_6');
  n('x4_d_6', 'stairwell', null, "That's from right behind the door. It's fourteen steps. She must have gotten up when I did.", [
    c('"Okay."', 'x4_d_okay', DENY),
    c('Wait for her to go back to bed.', 'x4_d_wait', RESENT)
  ]);
  n('x4_d_okay', 'stairwell', null, "I say okay. I could say about the keys. I hear her put her hand on the wall and start back.", 'x4_d_7');
  n('x4_d_wait', 'stairwell', null, "She says it again, louder, about the milk. It takes her a long time to go back. I count it. I get to fourteen twice.", 'x4_d_7');
  n('x4_d_7', 'stairwell', null, "There's a sleeve of saltines in my coat. They're hers. I bought them Monday and I kept not mentioning it.", 'x4_d_8', P('saltines'));
  n('x4_d_8', 'stairwell', null, "I sit on the fourth step and eat the broken ones. The light goes off. I reach up and push the button and start on the whole ones.", null, { fx: 'fade_out', ending: 'ENDING D: NINETY SECONDS' });

  // ENDING E
  n('x4_e_1', 'hallway', null, "There's most of a roll of wallpaper behind the coats, from whoever was here before us. I mix flour and water in the clean bucket.", 'x4_e_2');
  m('x4_e_2', 'hallway', null, "What is that. It smells like kindergarten.", [
    c('Rinse the bucket out. Go in.', 'x4_in'),
    c('"Go to sleep. It\'s nearly done."', 'x4_e_3', DENY)
  ]);
  n('x4_e_3', 'hallway', null, "I do the worst part first. The wall gives when I press on it, so I stop pressing. I get the stripes to meet.", 'x4_e_4');
  n('x4_e_4', 'hallway', null, "Denise knocks around four. Different hat. I say Mara's great, she's put on weight, she's out for a walk, you just missed her.", 'x4_e_5');
  m('x4_e_5', 'hallway', null, "Is that the guy about the wall.", 'x4_e_6');
  n('x4_e_6', 'hallway', null, "I say that's the television. Denise looks at my hands. They're all flour. She says the hall looks nice. I give her back her dish.", 'x4_e_7');
  n('x4_e_7', 'kitchen', null, "I wash Mara's mug after and the handle comes off in my hand. There's one in a catalog that's nearly the same. I call the number.", 'x4_e_8', P('mug'));
  n('x4_e_8', 'hallway', null, "The catalog lady says four to six weeks. I say that's no trouble. The top corner of the wallpaper's coming away, so I hold it flat while I spell the street.", null, { fx: 'fade_out', ending: 'ENDING E: FOUR TO SIX WEEKS' });

  // ------------------------------------------------------------------ seams and staging for the originals
  const splice = (next) => ({ next });
  const at = (room, mara, prop) => (prop ? { room, mara, prop } : { room, mara });

  BW.EXPANSION = {
    splices: {
      s1_coffee_mara: splice('x1_milk_1'),
      s1_sleep_2: splice('x1_dress_1'),
      s2_sunday_3: splice('x2_f_1'),
      s2_wash_2: splice('x2_w_1'),
      s2_sink_2: splice('x2_q_1'),
      s3_point_3: splice('x3_p_1'),
      s3_buy_2: splice('x3_b_1'),
      s4_transition: splice('x4_hall')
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
    scenes
  };
})();
