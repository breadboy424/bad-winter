/* KEEP IT DOWN :: story.js
   What the lines in lines.js add up to: who is where, which doors are open, what can be touched, and when the afternoon moves on.
   friction, complicity and avoidance are never shown. settle(S) is the only place that turns them into faces, damp and people in rooms.
   The afternoon has two halves. How she has behaved in the first one decides who has gone where in the second:
     f  Dale is in the kitchen with Diane and has left his room unlocked, Greg is on his own
     c  Diane is in my room folding my things, Dale and Greg are laughing
     a  Diane is on the phone behind her own door, Greg is asleep, Dale is standing outside my room */
(function () {
  const KD = globalThis.KD, N = KD.lines;
  /* how much has to happen before the first half ends, and the second. LATE more than that and it ends wherever she is */
  const HALF = 4, DINNER = 8, LATE = 1, HIGH = 5, WORST = 7;
  const fresh = () => ({ v: 2, cycle: 'afternoon', beat: 1, room: 'hallway', t: { complicity: 0, friction: 0, avoidance: 0 }, spent: 0, flags: {}, stages: { diane: 0, greg: 0, dale: 0, me: 0 }, decay: 0, where: { diane: 'kitchen', greg: 'livingroom', dale: 'livingroom' }, node: null, p: null, ex: 'soft', view: null, path: null });
  const late = S => S.cycle === 'dinner', half = S => !late(S) && S.beat > 1, key = S => late(S) ? 'd' : S.beat > 1 ? S.flags.arr : '1';

  /* ------------------------------------------------------------- the clock */
  /* The biggest of the three. A tie goes by what she did: he had to get up or go without his game, then a bolt or a walk-out, then keeping quiet */
  const lean = S => {
    const { friction: f, complicity: c, avoidance: a } = S.t, top = Math.max(f, c, a), m = S.flags; if ([f, c, a].filter(v => v === top).length === 1) return f === top ? 'f' : c === top ? 'c' : 'a';
    if (f === top && (m.dale_cornered || m.tv_did || m.chair || a < top)) return 'f'; if (a === top && (m.bolted || m.walked || m.slept || m.greg_tuned_out || c < top)) return 'a'; return c === top ? 'c' : 'a';
  };
  const turn = S => { const f = S.flags; if (S.beat > 1) return; S.beat = 2; f.arr = lean(S); S.spent = Math.max(S.spent, HALF + .5); if (f.arr !== 'f') f.tv_off = 0; if (f.arr === 'c' && !f.bolt) f.loose = 1; };
  const dine = S => { S.cycle = 'dinner'; S.flags.tv_off = 0; };

  /* ------------------------------------------------- faces, damp, who is where */
  function settle(S) {
    const f = S.flags, t = S.t, st = S.stages, w = S.where, k = key(S), top = Math.max(t.friction, t.complicity, t.avoidance);
    if (late(S)) {
      S.decay = f.sorry || f.broke ? 3 : f.crack ? 2 : 1;
      st.diane = f.sorry || f.broke ? 3 : f.crack || (f.diane_snapped && t.friction >= WORST) ? 2 : 1; st.greg = f.sorry ? 3 : f.gave || (f.greg_tuned_out && t.avoidance >= WORST) ? 2 : 1;
      st.dale = f.sorry || f.broke ? 3 : f.smug || (f.dale_cornered && t.friction >= WORST) ? 2 : 1; st.me = f.sorry ? 3 : f.crack || f.mirror2 || t.complicity >= WORST ? 2 : 1;
      w.diane = 'kitchen'; w.greg = 'kitchen'; w.dale = f.sat_down ? 'kitchen' : 'hallway'; return S;
    }
    S.decay = S.beat > 1 && top >= HIGH ? 1 : 0; st.me = k === 'c' || (S.beat > 1 && t.complicity >= HIGH) ? 1 : 0; st.greg = k === 'a' ? 1 : 0;
    w.greg = 'livingroom'; w.diane = 'kitchen'; w.dale = f.dale_at || 'livingroom'; st.dale = 0;
    if (k === 'f') { w.dale = f.found ? 'spare' : 'kitchen'; st.dale = 1; }
    if (k === 'c') { w.dale = 'livingroom'; if (!f.d_moved) w.diane = f.bolt ? 'hallway' : 'mine'; }
    if (k === 'a') { w.dale = !f.da ? 'hallway' : f.dale_knows ? 'livingroom' : 'spare'; st.dale = w.dale === 'livingroom' || t.friction >= HIGH ? 1 : 0; if (!f.d_moved) w.diane = 'theirs'; }
    if (f.d_in) w.diane = f.d_in; st.diane = k === 'f' || (S.beat > 1 && f.diane_snapped && w.diane === 'kitchen') ? 1 : 0; return S;
  }
  const at = (S, who, room) => S.where[who] === room;
  /* who is on the other side of a bolted door when the handle goes down */
  const outside = S => {
    const f = S.flags, k = key(S); if (k === 'c' && !f.d_moved) return 'hd1'; if (k === 'a' && at(S, 'dale', 'hallway')) return 'ha1'; if (k === 'f' || (k === '1' && f.dale_cornered)) return 'hx1';
    if (k === '1' && f.headache) return 'hd1'; return k === 'a' || f.greg_tested ? 'hn1' : 'hg1';
  };

  /* -------------------------------------------------------------- pictures */
  const breathing = S => S.view === 'living3' || (!S.view && late(S) && (S.room === 'bathroom' || (S.room === 'kitchen' && !S.flags.broke && S.decay > 1)));
  function frame(S) {
    if (S.view) return S.view; const f = S.flags, k = key(S), d = at(S, 'diane', S.room), x = at(S, 'dale', S.room);
    if (S.room === 'kitchen') return late(S) ? f.broke ? 'broke' : 'dinner' + S.decay : !d ? 'kitchen0_e' : S.stages.diane ? x ? 'kitchen1_dx' : 'kitchen1_d' : x ? 'kitchen0_dx' : 'kitchen0';
    if (S.room === 'livingroom') return late(S) ? 'living1' : k === 'a' ? x ? 'living1_gx' : f.tv_off ? 'living0_goff' : 'living1_g' : x ? 'living0' : f.tv_off ? 'living0_goff' : 'living0_g';
    if (S.room === 'bathroom') return late(S) ? 'bath1' : 'bath0'; if (S.room === 'mine') return d ? 'mine0_d' : f.bolt ? 'mine0_shut' : late(S) ? 'mine0_off' : 'mine0';
    if (S.room === 'theirs') return d ? 'theirs0_d' : 'theirs0'; if (S.room === 'spare') return x ? 'spare0_x' : 'spare0'; return null;
  }
  /* behind a close-up. In the hallway it is the hallway itself */
  const behind = S => S.room === 'kitchen' ? 'bk' + (late(S) ? S.decay : S.stages.diane ? 1 : 0) : ({ livingroom: 'bl0', mine: 'bm0', theirs: 'bt0', spare: 'bs0' })[S.room] || null;

  /* ------------------------------------------------------------- hotspots */
  const go = { id: 'hall', label: 'HALLWAY', door: true, run: () => ({ go: 'hallway' }) }, look = (id, label, run, main) => ({ id, label, main: !!main, run: typeof run === 'function' ? run : () => run }), pair = (S, a, b) => S.beat > 1 ? b : a;
  const talk = S => S.flags.hid ? 'k1h' : 'k1', unbolt = S => key(S) === 'c' && !S.flags.d_moved ? 'mc_in' : 'r_undo';
  const HOT = {
    kitchen: S => {
      if (late(S)) return [go]; const f = S.flags, k = key(S), x = at(S, 'dale', 'kitchen'), l = [go, look('fridge', 'FRIDGE', pair(S, 'k_fridge', 'k_fridge2')), look('calendar', 'CALENDAR', pair(S, 'k_cal', 'k_cal2')), look('sink', 'SINK', pair(S, 'k_sink', 'k_sink2')), look('food', 'PLATE', pair(S, 'k_food', 'k_food2')), look('table', 'TABLE', pair(S, 'k_table', 'k_table2'))];
      const d = () => k === '1' ? x ? 'kx_d' : !f.talked ? talk(S) : f.headache ? 'k_ag_head' : f.refused ? 'k_ag_no' : f.met ? 'k_ag_met' : 'k_ag' : k === 'f' ? x ? 'kf_d' : 'kg_d' : f.diane_snapped ? 'ka_t' : k === 'a' ? 'ka_d3' : f.kc ? 'kc_t' : 'kc_d';
      if (at(S, 'diane', 'kitchen')) l.push(look('diane', 'DIANE', d, k === '1' && !f.talked && !x)); if (x) l.push(look('dale', 'DALE', k === '1' ? 'kx_x' : 'kf_x')); return l;
    },
    livingroom: S => {
      const f = S.flags, k = key(S), x = at(S, 'dale', 'livingroom'), l = [go, look('photos', 'PHOTOS', pair(S, 'l_photos', 'l_photos2')), look('window', 'WINDOW', pair(S, 'l_window', 'l_window2')), look('tv', 'TV', late(S) ? 'l_tv_d' : f.tv_off ? 'l_tv_off' : half(S) ? 'l_tv2' : x && !f.tv_seen ? 'l_tv' : 'l_tv_on')];
      if (at(S, 'greg', 'livingroom')) l.push(look('greg', 'GREG', k === '1' ? f.greg_alone ? 'l_g4' : x ? 'l_g2' : 'g1c' : k === 'f' ? 'gf_ag' : k === 'c' ? 'lc_g' : x ? 'ly_g' : f.tv_off ? 'ga_off' : f.ga ? 'ga_ag' : 'ga1')); if (x) l.push(look('dale', 'DALE', k === '1' ? f.beer ? 'l_x3' : 'l_x2' : k === 'c' ? 'lc_x' : 'ly_x'));
      if (late(S) || !x) l.push(look('couch', 'COUCH', late(S) ? 'l_couch_d' : pair(S, 'l_couch', 'l_couch2'))); return l;
    },
    bathroom: S => {
      const f = S.flags, k = key(S), m = late(S) ? f.mirror2 ? 'b2_again' : 'b2_1' : half(S) ? f.mb ? 'm_again' : k === 'f' ? 'mf1' : k === 'c' ? 'mc_1' : 'ma1' : f.mirror ? 'm_again' : 'm1';
      return [go, look('mirror', 'MIRROR', m, m !== 'm_again' && m !== 'b2_again'), look('latch', 'LATCH', late(S) || f.knocked ? 'b_latch4' : 'b_latch'), look('sink', 'DRAIN', 'b_drain'), look('tub', 'TUB', 'b_tub'), look('towels', 'TOWELS', 'b_towels')];
    },
    mine: S => {
      const f = S.flags; if (at(S, 'diane', 'mine')) return [go, look('diane', 'DIANE', 'mc1', true)];
      return [go, look('bolt', 'BOLT', late(S) ? f.bolt ? 'r_bolt_d' : 'r_bolt_n' : f.bolt ? unbolt(S) : f.loose ? 'r_loose' : 'r_bolt', !f.bolted && !late(S)), look('bed', 'BED', late(S) ? 'r_bed_d' : pair(S, 'r_bed', 'r_bedb')), look('closet', 'CLOSET', !f.closet && !late(S) ? 'r_closet' : f.shirts && !f.mine2 ? 'r_cl3' : 'r_cl2'),
        look('desk', 'DESK', f.desk || late(S) ? 'r_dk2' : 'r_desk'), look('window', 'WINDOW', 'r_win'), look('chair', 'CHAIR', f.bolt ? 'r_sit' : f.wedged ? 'r_wedge' : 'r_chair'), look('wall', 'WALL', 'r_wall'), look('case', 'SUITCASE', 'r_case')];
    },
    theirs: S => { const f = S.flags; return [go, look('bed', 'BED', 'p_bed'), look('nightstand', 'PILLS', 'p_pills'), look('nightstand2', 'NIGHTSTAND', f.plugs ? 'p_night3' : 'p_night'), look('vanity', 'MIRROR', f.list_seen ? f.list ? 'p_van3' : 'p_van4' : 'p_van'), look('wardrobe', 'WARDROBE', 'p_ward'), look('pictures', 'PICTURES', 'p_pics')]; },
    spare: S => { const f = S.flags; return [go, look('bed', 'BED', 'sp_bed'), look('bag', 'BAG', f.bag ? 'sp_bag2' : 'sp_bag'), look('dresser', 'DRESSER', f.mail ? 'sp_dres2' : 'sp_dres'), look('window', 'BLIND', 'sp_win'), look('floor', 'FLOOR', 'sp_floor'), look('boxes', 'BOXES', 'sp_boxes'), look('heater', 'HEATER', 'sp_heat')]; }
  };

  /* ------------------------------------------------------------- the doors */
  function doors(S) {
    const f = S.flags, k = key(S), d = (open, light, sound, o) => Object.assign({ open, light, feet: 0, sound: sound || null }, o), home = at(S, 'dale', 'spare') && !late(S);
    return {
      front: d(0, .3),
      kitchen: late(S) ? d(1, 1, 'talk', { who: 'diane greg' }) : at(S, 'dale', 'kitchen') ? d(.12, .8, 'talk', { who: 'diane dale', drop: k === 'f' ? 1 : 0 }) : d(1, .9, at(S, 'diane', 'kitchen') ? 'tap' : null),
      livingroom: k === 'c' && !f.lc ? d(.12, .7, 'talk', { who: 'dale greg' }) : d(1, .7, f.tv_off ? null : 'tv'),
      bathroom: d(.12, .6, k === 'c' ? 'tap' : null),
      mine: late(S) ? d(0, .2) : k === 'c' ? d(f.d_moved ? .5 : 1, .8) : k === 'a' && !f.da ? d(.12, .3) : f.bolt_seen ? d(0, .2) : d(1, .4),
      theirs: k === 'a' && !f.d_moved ? f.t_closed ? d(0, .6, 'talk', { who: 'diane', feet: 1 }) : d(.12, .8, 'talk', { who: 'diane' }) : d(f.theirs_open && !late(S) ? .12 : 0, .1),
      spare: k === 'f' && !f.found ? d(.12, .15) : d(0, .4, home ? null : 'low', { feet: home ? 1 : 0 })
    };
  }
  const way = (S, id) => { const o = doors(S)[id].open; return { label: o >= 1 ? 'GO IN' : o ? 'PUSH THE DOOR' : 'OPEN THE DOOR', run: () => ({ go: id }) }; }, handle = to => ({ label: 'TRY THE HANDLE', sound: 'locked', run: () => to });
  /* what he says when I have to get past him to the table */
  const past = S => { const f = S.flags; return f.blanket ? 'x1k' : f.in_his ? 'x1s' : f.dodged ? 'x1d' : f.bolted ? 'x1b' : f.dale_cornered ? 'x1c' : 'x1'; };
  function act(S, id) {
    const f = S.flags, k = key(S);
    if (id === 'front') return { label: 'OPEN THE DOOR', run: () => late(S) ? 'h_front2' : !f.fronted ? 'd1' : half(S) ? 'd5' : 'd4' };
    if (id === 'kitchen' && late(S)) return { label: 'DALE', run: () => past(S) }; if (id === 'mine' && !late(S) && at(S, 'dale', 'hallway')) return { label: 'DALE', run: () => 'da1' };
    if (id === 'theirs' && k === 'a' && f.t_closed && !f.d_moved) return handle('t_lock_a');
    if (id === 'spare' && !(k === 'f' && !f.found)) return handle(late(S) ? 's_lock_d' : at(S, 'dale', 'spare') ? 's_lock_x' : k === 'c' ? 's_lock_c' : k === 'a' ? 's_lock_a' : f.s_tried ? 's_lock2' : 's_lock');
    return way(S, id);
  }
  function hears(S, id) {
    const f = S.flags, k = key(S); if (doors(S)[id].open >= 1) return null; if (id === 'kitchen') return k === 'f' ? 'e_kitchen_f' : 'e_kitchen_1'; if (id === 'livingroom') return 'e_living_c';
    if (id === 'theirs' && k === 'a') return f.d_moved ? 'e_theirs_a' : f.tp || f.t_closed ? 'tp7' : 'tp1'; if (id === 'spare' && at(S, 'dale', 'spare')) return 'e_spare_x'; if (id === 'mine' && k === 'a' && !f.da) return null; return 'e_' + id + '_' + k;
  }
  const door = (S, id) => { const e = hears(S, id); return { act: act(S, id), listen: e ? { label: 'LISTEN', run: () => e } : null }; };
  /* what a gap an inch wide shows */
  const middle = (room, id) => { const r = KD.rooms && KD.rooms[room], s = r && r.spots && r.spots[id]; return s ? s[0] + s[2] / 2 : 320; };
  const crack = (S, id) => {
    const o = doors(S)[id].open; if (o <= 0 || o >= 1) return null; const see = Object.assign({}, S, { room: id, view: null }), who = { kitchen: 'diane', livingroom: 'greg', theirs: at(S, 'diane', 'theirs') ? 'diane' : 'bed', mine: 'bed', spare: 'bed', bathroom: 'mirror' }[id];
    return { frame: frame(see) + (breathing(see) ? 'b' : ''), x: middle(id, who) };
  };

  /* ----------------------------------------------------------- in the hall */
  const hall = S => {
    const f = S.flags, b = half(S), l = [look('coats', 'COATS', f.coat === 2 ? 'c6' : late(S) ? 'h_coats2' : !f.coats ? 'c1' : f.coat ? !b ? 'c6' : f.coats2 ? 'c3' : 'c4' : 'c3'), look('phone', 'PHONE', late(S) ? 'h_phone2' : key(S) === 'a' && !f.d_moved ? 'f7' : !f.phoned ? 'f1' : b ? 'f5' : 'f6'), look('photos', 'PHOTOS', b || late(S) ? 'h_photos2' : 'h_photos')];
    if (S.decay) l.push(look('stain', 'STAIN', late(S) ? 'h_stain' : 'h_stain1')); return l;
  };
  /* in: seen through that door while it is open. Only a picture, for whoever is on their feet in there */
  function people(S) {
    const seen = [];
    if (!late(S) && at(S, 'diane', 'kitchen') && !at(S, 'dale', 'kitchen')) seen.push({ who: 'diane', frame: 'st_d' + S.stages.diane, in: 'kitchen' });
    if (!at(S, 'dale', 'hallway')) return seen; const fr = 'st_x' + Math.min(1, S.stages.dale); if (late(S)) return [{ who: 'dale', frame: fr, door: 'kitchen', blocks: true, act: { label: 'DALE', run: () => past(S) } }];
    const o = KD.hall && KD.hall.DOORS && KD.hall.DOORS.mine, x = o && o.x !== undefined ? o.x : 1, z = o && o.z !== undefined ? o.z : 2; return [...seen, { who: 'dale', frame: fr, door: null, x: x - Math.sign(x) * .3, z, blocks: false, act: { label: 'DALE', run: () => 'da1' } }];
  }
  /* his Christmas card, on the nail where the photo of me was */
  const card = S => S.beat > 1;
  const tv = S => S.flags.tv_off ? 0 : late(S) ? .5 : 1;

  /* --------------------------------------------- arriving, leaving, waiting */
  function enter(S) {
    const f = S.flags, k = key(S), r = S.room, d = at(S, 'diane', r), x = at(S, 'dale', r);
    if (late(S)) return r === 'hallway' ? f.out ? f.coat === 2 ? 'w4c' : f.chain ? 'w4n' : 'w4' : f.called ? null : 'a2' : r === 'kitchen' && !f.sat_down ? f.burnt ? 't1b' : 't1' : null;
    if (r === 'kitchen') { if (k === '1') return x ? f.kx ? null : 'kx1' : f.talked ? null : talk(S); if (k === 'f') return x ? f.kf ? null : S.node === 'turn_in' ? 'kf1i' : 'kf1' : f.kg ? null : 'kg1'; if (!d) return f.ke ? null : k === 'c' ? 'kc_in' : 'ka_in'; return f.burnt && !f.scolded ? 'ka_d' : null; }
    if (r === 'livingroom') { if (k === '1') return f.met ? null : f.headache ? 'l1h' : f.promised ? 'l1p' : f.refused ? 'l1r' : 'l1'; if (k === 'f') return f.gf ? null : 'gf1'; if (k === 'c') return f.lc ? null : 'lc_1'; return x ? f.ly ? null : 'ly1' : f.ga ? null : 'ga1'; }
    if (r === 'mine') { if (d) return 'mc1'; if (!f.bolt_seen) return 'r1'; if (half(S) && !f.mine2 && !f.bolt) return f.shirts ? 'mine_s' : k === 'a' ? 'mine_a' : k === 'f' ? 'mine_f' : null; }
    if (r === 'theirs') { if (d) return S.node === 'turn_in' ? 'ti1' : 'te1'; if (!f.theirs_in) return 'p_in'; if (half(S) && !f.theirs2) return k === 'f' ? 'theirs_f' : k === 'c' ? 'theirs_c' : 'theirs_o'; }
    if (r === 'spare' && !f.in_his) return 'sp1'; return null;
  }
  /* on the way out: the bolt has to come off, and their door has to be left some way or other */
  const leave = S => S.room === 'mine' && S.flags.bolt ? late(S) ? 'r_bolt_d' : unbolt(S) : S.room === 'theirs' && !late(S) && !S.flags.t_left && !at(S, 'diane', 'theirs') ? 'p_go' : null;
  /* asked every time there is nothing more to say. This is where the afternoon moves on */
  function tick(S) {
    const f = S.flags, r = S.room, out = r === 'hallway'; if (late(S)) return null;
    if (r === 'mine') { if (f.bolt && f.tried !== S.beat) return 'h1'; if (at(S, 'diane', r)) return 'mc1'; } if (r === 'bathroom' && f.latched) return S.beat === 1 && at(S, 'diane', 'kitchen') ? 'bk1' : 'bq1';
    if (r === 'theirs' && f.t_look >= 2 && !f.caught && !at(S, 'diane', r)) return 'pc1'; if (r === 'spare' && f.s_look >= 2 && !f.found) return 'sx1';
    const due = S.beat === 1 ? HALF : DINNER; if (S.spent < due || (!out && S.spent < due + LATE)) return null;
    if (S.beat === 1) return out ? 'turn_' + lean(S) : 'turn_in'; if (r === 'kitchen') return at(S, 'diane', r) ? 'dc1' : 'dc2'; return 'a1';
  }

  /* what there is to know, in plain words, never what to do about it */
  const goal = S => {
    const f = S.flags, k = key(S); if (late(S)) return S.room === 'kitchen' ? '' : "They're waiting for me."; if (S.room !== 'hallway') return '';
    if (k === '1') return !f.talked && !f.kx ? "Mom's in the kitchen." : !f.met ? 'Dinner is at six. They have the game on.' : 'Dinner is at six.'; return { f: "It's nearly five. Mom and Dale are getting dinner.", c: "It's nearly five. Mom's being helpful.", a: "It's nearly five. It's very quiet." }[k];
  };
  /* one line for the last card: something from this afternoon, and nothing about how it was counted */
  const coda = S => {
    const f = S.flags; if (f.saw_her) return 'You saw her at the mirror. You never told her.'; if (f.greg_cornered) return 'He heard it. He said he thought it was the TV.'; if (f.dents) return "Two beds have been moved. Nobody's said why."; if (f.greg_covered) return 'You said the bolt was yours. He let you.'; if (f.dale_slip) return '"She was there," he said. Your dad heard him.';
    if (f.greg_tested) return 'Your dad tried your door today, to see if it would hold.'; if (f.heard) return 'Your aunt Jean thinks it was a misunderstanding.'; if (f.tv_did) return 'You turned the TV off. It was off for an hour.'; if (f.chair) return 'It was your chair. He gave it back.';
    return { f: "You didn't let much go today.", c: 'Everybody said how well you were doing.', a: 'Nobody could have said where you were this afternoon.' }[f.arr] || '';
  };

  const PATHS = {
    walk: { name: 'WALK OUT', what: 'Go. Leave the front door open.', start: 'w1', card: 'You left. The front door is still open.' },
    peace: { name: 'KEEP THE PEACE', what: 'Say sorry. Eat. Stay.', start: 'p1', card: 'You stayed. Nobody says anything. Nobody can get up.' },
    table: { name: 'BREAK THE TABLE', what: 'Say it again. Louder.', start: 'b1', card: 'You said it out loud. Nobody can say they didn\'t hear.' }
  };
  /* which close-up. Every face a person can pull has a picture at every stage, never one from an earlier stage */
  const FACE = {
    diane: [{ soft: 'd0_soft', neutral: 'd0_soft', away: 'd0_away', tight: 'd0_away' }, { tight: 'd1_tight', soft: 'd1_tight', neutral: 'd1_tight', away: 'd1_away' }, { cold: 'd2_cold', tight: 'd2_cold', soft: 'd2_cold', neutral: 'd2_cold', eyes: 'd2_eyes', away: 'd2_away' }, { soft: 'd3_soft' }],
    greg: [{ away: 'g0_away', down: 'g0_down' }, { down: 'g1_down', away: 'g1_down', hard: 'g1_hard', look: 'g1_hard' }, { down: 'g2_down', away: 'g2_down', look: 'g2_look', hard: 'g2_look' }, { down: 'g3_down' }],
    dale: [{ look: 'x0_look', smirk: 'x0_smirk', away: 'x0_away', down: 'x0_away' }, { smirk: 'x1_smirk', look: 'x1_look', down: 'x1_down', away: 'x1_down' }, { smirk: 'x2_smirk' }, { smirk: 'x3_smirk', flat: 'x3_flat' }],
    me: [{ neutral: 'm0', down: 'm0_down' }, { neutral: 'm1' }, { neutral: 'm2', wide: 'm2_wide' }, { neutral: 'm3' }]
  };
  const face = (who, ex, st) => { const f = FACE[who][Math.max(0, Math.min(3, st))]; return f[ex] || f[Object.keys(f)[0]]; };
  /* the choices of a line that are open right now */
  const picks = (S, id) => (N[id].choices || []).filter(c => !c.when || c.when(S));

  KD.story = { START: 'o1', N, PATHS, HOT, fresh, settle, turn, dine, outside, frame, breathing, behind, doors, door, crack, hall, people, card, tv, enter, leave, tick, goal, coda, picks, face };
})();
