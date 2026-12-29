/* HOME BY TEN :: state.js : everything the game remembers, in one object, and the only place it is written down */
(function (root) {
  const G = root.HBT = root.HBT || {}, KEY = 'home-by-ten-1', num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, bool = (o, k) => !!(o && o[k] === true), one = (v, l, d) => l.includes(v) ? v : d, bag = o => { try { const s = o && typeof o === 'object' && !Array.isArray(o) ? JSON.stringify(o) : '{}'; return s.length < 60000 ? JSON.parse(s) : {}; } catch (e) { return {}; } };
  const fresh = (o = {}) => ({
    phase: one(o.phase, ['cold_open', 'title_card', 'gameplay', 'death', 'ending'], 'cold_open'), act: num(o.act, 1, 4, 1) | 0, repulsion: num(o.repulsion, 0, 100, 0), fixation: num(o.fixation, 0, 100, 0), suspicion: num(o.suspicion, 0, 100, 0),
    keys: { foyer: bool(o.keys, 'foyer'), study: bool(o.keys, 'study'), vanity: bool(o.keys, 'vanity'), cellarLatch: bool(o.keys, 'cellarLatch') }, cameraDisabled: o.cameraDisabled === true, drinkDrugged: o.drinkDrugged === true, restraintProgress: num(o.restraintProgress, 0, 100, 0), dateAlive: o.dateAlive !== false,
    act4Tasks: { photo: bool(o.act4Tasks, 'photo'), record: bool(o.act4Tasks, 'record'), mirror: bool(o.act4Tasks, 'mirror'), ash: bool(o.act4Tasks, 'ash') }, /* what you have on you, or for the mirror, that you have read the number. code: what the number is */
    carry: { photo: bool(o.carry, 'photo'), record: bool(o.carry, 'record'), mirror: bool(o.carry, 'mirror'), ash: bool(o.carry, 'ash') }, code: Array.isArray(o.code) && o.code.length === 4 ? o.code.map(v => num(v, 0, 9, 0) | 0) : null, chainsUnlocked: num(o.chainsUnlocked, 0, 4, 0) | 0, deathLog: (Array.isArray(o.deathLog) ? o.deathLog : []).filter(s => typeof s === 'string').slice(-40),
    /* how far you have got: 0 the kitchen, 1 the bedroom, 2 the front door, 3 when she is dead */
    /* where the evening has got to in acts I and II, and what has been found and moved in act IV. evening.js and act4.js each look after their own, and check it when it comes back */
    eve: bag(o.eve), finds: bag(o.finds),
    escape: num(o.escape, 0, 3, 0) | 0,
    /* what she looks like: 0 intact, 1 and 2 after you have hit her once and twice, 3 the one that got up. Set by hit(), read by whatever draws her */
    damageStage: num(o.damageStage, 0, 3, 0) | 0,
    /* the two of them, once two of the four things are done. downFor: seconds she stays where you put her. knocked: how many times you have */
    /* held: she has got you, and stopping there doesn't get you out of it */ pursuit: { held: bool(o.pursuit, 'held'), tandem: bool(o.pursuit, 'tandem'), body: bool(o.pursuit, 'body'), spirit: bool(o.pursuit, 'spirit'), downFor: num(o.pursuit && o.pursuit.downFor, 0, 60, 0), knocked: num(o.pursuit && o.pursuit.knocked, 0, 999, 0) | 0 },
    at: { room: one(o.at && o.at.room, ['hall', 'foyer', 'dining', 'lounge', 'guest', 'vanity', 'bathroom'], 'hall'), x: num(o.at && o.at.x, -.5, .5, 0), z: num(o.at && o.at.z, .5, 9.2, 1.1), yaw: num(o.at && o.at.yaw, -7, 7, 0) },
    /* the ways it has ended for you */ endings: (Array.isArray(o.endings) ? o.endings : []).filter((k, i, l) => ['home', 'fifth', 'second'].includes(k) && l.indexOf(k) === i),
    seenColdOpen: o.seenColdOpen === true, unlockedActs: (Array.isArray(o.unlockedActs) ? o.unlockedActs : []).filter((a, i, l) => a >= 1 && a <= 4 && a === (a | 0) && l.indexOf(a) === i)
  });
  const read = () => { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, disk = read(), T = {
    KEY, fresh, S: fresh(disk.state), set: { flicker: disk.set ? disk.set.flicker !== false : null, audio: !disk.set || disk.set.audio !== false }, saved: !!disk.state,
    save() { try { root.localStorage.setItem(KEY, JSON.stringify({ v: 1, state: T.S, set: T.set })); T.saved = true; } catch (e) { /* private window: it plays, it just doesn't keep */ } },
    /* a new evening. What you have seen and how you have died stays */
    before() { try { const b = JSON.parse(root.localStorage.getItem(KEY + '-before')); return b && b.state ? b.state : null; } catch (e) { return null; } }, /* the one you were in, and the one you were in before that, change places */ swap() { const b = T.before(), now = T.S; if (!b) return; T.S = fresh(b); try { root.localStorage.setItem(KEY + '-before', JSON.stringify({ state: now })); } catch (e) { /* private window */ } T.save(); },
    again() { if (T.saved && (T.S.phase === 'gameplay' || T.S.phase === 'ending' || T.S.phase === 'death') && (T.S.act > 1 || (T.S.eve.round | 0) > 0)) try { root.localStorage.setItem(KEY + '-before', JSON.stringify({ state: T.S })); } catch (e) { /* private window */ } const { seenColdOpen, unlockedActs, deathLog, endings } = T.S; T.S = fresh({ seenColdOpen, unlockedActs, deathLog, endings }); return T.S; }, /* it is over: nothing left to go on with, and what you have seen stays */ done() { const { seenColdOpen, unlockedActs, deathLog, endings } = T.S; T.S = fresh({ seenColdOpen, unlockedActs, deathLog, endings }); T.save(); }, wipe() { try { root.localStorage.removeItem(KEY); } catch (e) { /* nothing to remove */ } T.S = fresh(); T.saved = false; },
    tasks: () => Object.values(T.S.act4Tasks).filter(Boolean).length,
    act(n) { const S = T.S; S.act = n; if (!S.unlockedActs.includes(n)) S.unlockedActs.push(n); if (n < 3) { S.eve = n === 2 && S.eve && S.eve.next ? { next: S.eve.next } : {}; S.repulsion = S.fixation = S.suspicion = 0; S.cameraDisabled = n === 2; S.drinkDrugged = false; S.dateAlive = true; S.damageStage = S.escape = 0; S.keys = { foyer: n === 2, study: n === 2, vanity: false, cellarLatch: false }; S.at = { room: 'dining', x: 0, z: 1.2, yaw: 0 }; } if (n === 3) { S.escape = 0; S.damageStage = 0; S.dateAlive = true; S.restraintProgress = 0; S.fixation = 0; S.at = { room: 'guest', x: 0, z: 1.2, yaw: 0 }; } if (n === 4) { S.escape = 3; S.dateAlive = false; S.damageStage = 3; S.chainsUnlocked = 0; S.finds = {}; S.code = [0, 0, 0, 0].map((_, i) => 1 + Math.floor(Math.random() * 9)); for (const k in S.carry) S.carry[k] = S.act4Tasks[k] = false; S.pursuit.downFor = S.pursuit.knocked = 0; } T.hunt(); return S; },
    /* who is out there with you */
    hunt() { const S = T.S, on = S.act === 4 && S.damageStage === 3; S.pursuit.spirit = on; S.pursuit.tandem = S.pursuit.body = on && T.tasks() >= 2; if (!on) S.pursuit.downFor = 0; },
    /* you hit her. Three times gets you to the end of act III; in act IV it only puts her down */
    hit(act) { const S = T.S; if (act === 3) { S.escape = Math.min(3, S.escape + 1); S.damageStage = Math.min(2, S.escape); if (S.escape === 3) S.dateAlive = false; } else { S.pursuit.downFor = 14; S.pursuit.knocked++; S.pursuit.held = false; } T.hunt(); T.save(); },
    /* one of the four is done with, and the lock that went with it */
    task(k) { const S = T.S; S.act4Tasks[k] = true; S.carry[k] = false; S.chainsUnlocked = T.tasks(); T.hunt(); T.save(); return S.chainsUnlocked; },
    die(how) { T.S.phase = 'death'; T.S.pursuit.held = false; T.S.deathLog.push(how); T.save(); }
  }; G.state = T; if (typeof module !== 'undefined') module.exports = T;
})(typeof globalThis !== 'undefined' ? globalThis : this);
