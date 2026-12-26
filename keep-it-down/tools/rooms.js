/* node tools/rooms.js out name ... : paint a room, let the damp in, light it, cut it to six colours, then lay the drawn people and furniture on it */
const fs = require('fs'), png = require('./png.js'); require('./load.js'); const KD = globalThis.KD, W = 640, H = 270;
/* name: [room, how far gone, scene, its options, how far the damp reaches]. The options go to the room's paint and light as well as to the scene.
   b* : nobody in it and darker, for behind a close-up. a b c : three places in one breath */
const who = (...l) => ({ who: l }), R = {
  /* the first afternoon. _x: who is in there */
  kitchen0: ['kitchen', 0, 'kitchen', who('diane')], kitchen0_e: ['kitchen', 0, 'kitchen', who()], kitchen0_dx: ['kitchen', 0, 'kitchen', who('diane', 'dale')], kitchen1_d: ['kitchen', 1, 'kitchen', who('diane')], kitchen1_dx: ['kitchen', 1, 'kitchen', who('diane', 'dale')],
  living0: ['livingroom', 0, 'living', who('greg', 'dale')], living0_g: ['livingroom', 0, 'living', who('greg')], living0_goff: ['livingroom', 0, 'living', { who: ['greg'], off: 1 }], living0_e: ['livingroom', 0, 'living', who()], living0_eoff: ['livingroom', 0, 'living', { who: [], off: 1 }], living1_g: ['livingroom', 1, 'living', { who: ['greg'], asleep: 1 }], living1_gx: ['livingroom', 1, 'living', who('greg', 'dale')],
  mine0: ['mine', 0, 'mine', who()], mine0_d: ['mine', 0, 'mine', who('diane')], mine0_off: ['mine', 0, 'mine', { who: [], off: 1 }], theirs0: ['theirs', 0, 'theirs', who()], theirs0_d: ['theirs', 0, 'theirs', who('diane')], spare0: ['spare', 0, 'spare', who()], spare0_x: ['spare', 0, 'spare', who('dale')],
  mine0_shut: ['mine', 0, 'mine', { who: [], shut: 1 }],
  bath0: ['bathroom', 0], bk0: ['kitchen', 0], bk1: ['kitchen', 1], bl0: ['livingroom', 0], bm0: ['mine', 0], bt0: ['theirs', 0], bs0: ['spare', 0],
  /* dinner, and after */
  dinner1: ['kitchen', 1, 'dinner'], broke: ['kitchen', 3, 'dinner', { broke: 1 }, .62], living1: ['livingroom', 1, 'living', { empty: 1 }], bk2: ['kitchen', 2], bk3: ['kitchen', 3, , , .62] };
for (const f of 'abc') { R['bath1' + f] = ['bathroom', 2]; R['dinner2' + f] = ['kitchen', 2, 'dinner', , .8]; R['dinner3' + f] = ['kitchen', 3, 'dinner', , .7]; R['living3' + f] = ['livingroom', 3, 'living']; }
/* people on their feet, for the hallway: [who, stage], 200x400, clear all round, feet on the bottom row, 200 px to the metre and a bit */
const STAND = { st_x0: ['dale', 0], st_x1: ['dale', 1], st_d0: ['diane', 0], st_d1: ['diane', 1], st_g0: ['greg', 0], st_g1: ['greg', 1] }, SW = 200, SH = 400; for (const k in STAND) R[k] = ['stand', ...STAND[k]];
const size = k => R[k][0] === 'stand' ? [SW, SH] : [W, H];
R.out = ['street'];
module.exports = R; Object.defineProperty(R, 'size', { value: size }); if (require.main === module) { const [,, out, ...names] = process.argv; for (const name of names) bake(name, out); }
function bake(name, out) {
  if (name === 'out') return street(out); if (R[name][0] === 'stand') { const d = KD.draw.stand(R[name][1], R[name][2], SW, SH); fs.writeFileSync(`${out}/${name}.idx`, d); if (process.env.PNG) fs.writeFileSync(`${out}/${name}.png`, png(KD, SW, SH, d, 1)); return; }
  const [id, d, scene, opt, reach = 1] = R[name], room = KD.rooms[id], s = new KD.Surface(W, H), l = new KD.Light(W, H), br = { a: -1, b: 0, c: 1 }[name.slice(-1)] || 0, o = opt || {}; room.paint(s, 0, o); room.light(l, 0, o);
  KD.rot.room(s, l, id, d, br, reach); if (/^b[klmts]\d/.test(name)) for (let q = 0; q < l.v.length; q++) l.v[q] *= .66;
  if (scene === 'dinner') s.tones(180, 206, 460, 64, (x, y, t) => t * .4); if (scene === 'kitchen') s.tones(326, 206, 292, 64, (x, y, t) => t * .4); if (scene === 'living') s.tones(0, 200, 590, 70, (x, y, t) => t * .45);
  const idx = s.resolve(l); if (scene) { const top = KD.draw.scene(scene, d, br, opt); for (let q = 0; q < idx.length; q++) if (top[q] !== 255) idx[q] = top[q]; }
  fs.writeFileSync(`${out}/${name}.idx`, idx); if (process.env.PNG) fs.writeFileSync(`${out}/${name}.png`, png(KD, W, H, idx, 1));
}

/* the last picture of WALK OUT: the house from across the road, with the door open */
function street(out) {
  const { T, C, hash, vnoise, clamp } = KD, { P, D, B, S, V } = KD.R, s = new KD.Surface(W, H), X0 = 170, X1 = 470;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s.px(x, y, y < 190 ? T(clamp(.1 + y / 900 + (vnoise(x * .01, y * .03, 2) - .5) * .14), D) : T(clamp(.42 - (y - 190) / 300 + (vnoise(x * .05, y * .2, 5) - .5) * .3), D));
  for (const [a, b, h] of [[-20, 130, 70], [512, 660, 62]]) { s.rect(a, 188 - h, b - a, h, T(.16, D)); s.poly([[a - 10, 188 - h], [(a + b) / 2, 188 - h - 34], [b + 10, 188 - h]], C(0)); s.rect(a + 40, 188 - h + 22, 22, 16, C(3)); s.rect(a + 50, 188 - h + 22, 2, 16, C(0)); }
  s.poly([[X0 - 18, 96], [X0 + 70, 34], [X1 - 70, 34], [X1 + 18, 96]], (x, y) => T(clamp(.3 + ((y >> 2) & 1) * .16 + (hash(x >> 3, y >> 2, 3) - .5) * .2), D)); s.rect(X0 - 18, 95, X1 - X0 + 36, 4, C(0)); s.rect(X0, 99, X1 - X0, 93, (x, y) => T(clamp(.4 + (y % 7 === 0 ? -.3 : 0) - Math.abs(x - 330) / 700), V)); s.rect(400, 14, 20, 40, T(.4, D));
  const win = (x, y, w, h, t, r) => { s.rect(x - 3, y - 3, w + 6, h + 6, C(0)); s.rect(x, y, w, h, (a, b) => T(clamp(t + .12 * Math.sin(a * .7)), r)); s.rect(x + (w >> 1), y, 2, h, C(0)); s.rect(x - 4, y + h + 3, w + 8, 2, C(1)); }; win(196, 118, 52, 34, .74, S); win(404, 118, 40, 34, .5, B); 
  /* the door */ s.rect(306, 110, 36, 82, C(0)); s.rect(309, 113, 30, 79, (x, y) => T(clamp(.92 - (y - 113) / 400), S)); s.rect(318, 124, 12, 40, T(.62, P)); s.poly([[306, 112], [290, 118], [290, 200], [306, 192]], T(.3, V)); s.path([[306, 112], [290, 118], [290, 200], [306, 192]], C(0)); s.rect(293, 158, 3, 4, C(1)); s.rect(300, 192, 48, 5, C(1)); s.rect(296, 197, 56, 5, T(.5, B));
  for (let y = 202; y < H; y++) for (let x = 0; x < W; x++) { const u = (y - 202) / 68, a = 306 - u * 60, b = 342 + u * 60; if (x > a && x < b) s.px(x, y, T(clamp(.86 - u * .6 - Math.abs(x - 324) / 300 + (vnoise(x * .2, y * .3, 8) - .5) * .2), S)); } s.rect(0, 236, W, 3, (x, y) => x > 262 && x < 386 ? C(1) : T(.5, D)); s.rect(0, 239, W, 2, C(0));
  s.rect(548, 60, 4, 180, C(0)); s.rect(520, 58, 32, 4, C(0)); s.rect(516, 60, 14, 5, C(1));
  fs.writeFileSync(`${out}/out.idx`, s.resolve()); if (process.env.PNG) fs.writeFileSync(`${out}/out.png`, png(KD, W, H, s.resolve(), 1));
}
