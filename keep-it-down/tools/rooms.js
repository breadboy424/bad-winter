/* node tools/rooms.js out name ... : paint a room, let the damp in, light it, cut it to six colours, then lay the drawn people and furniture on it */
const fs = require('fs'), png = require('./png.js'); require('./load.js'); const KD = globalThis.KD, W = 640, H = 270;
/* name: [room, how far gone, scene, its options, how far the damp reaches]. b* : nobody in it, for behind a close-up */
const R = { kitchen0: ['kitchen', 0, 'kitchen'], dinner1: ['kitchen', 1, 'dinner'], broke: ['kitchen', 3, 'dinner', { broke: 1 }, .62], hall0: ['hallway', 0], hall0s: ['hallway', 1], living0: ['livingroom', 0, 'living'], living1: ['livingroom', 1, 'living', { empty: 1 }], bath0: ['bathroom', 0], bk0: ['kitchen', 0], bk1: ['kitchen', 1], bk2: ['kitchen', 2], bk3: ['kitchen', 3, , , .62], bh1: ['hallway', 1], bh3: ['hallway', 3], bl0: ['livingroom', 0] };
for (const f of 'abc') { R['hall1' + f] = ['hallway', 1, 'block']; R['hall3' + f] = ['hallway', 3]; R['bath1' + f] = ['bathroom', 2]; R['dinner2' + f] = ['kitchen', 2, 'dinner', , .8]; R['dinner3' + f] = ['kitchen', 3, 'dinner', , .7]; R['living3' + f] = ['livingroom', 3, 'living']; }
R.out = ['street'];
module.exports = R; if (require.main === module) { const [,, out, ...names] = process.argv; for (const name of names) bake(name, out); }
function bake(name, out) {
  if (name === 'out') return street(out);
  const [id, d, scene, opt, reach = 1] = R[name], room = KD.rooms[id], s = new KD.Surface(W, H), l = new KD.Light(W, H), br = { a: -1, b: 0, c: 1 }[name.slice(-1)] || 0; room.paint(s, 0); room.light(l, 0);
  /* the hall is damp in its own geometry, so its joins stay in perspective */
  if (id === 'hallway') { if (d) KD.hall.damp(s, d, br); } else KD.rot.room(s, l, id, d, br, reach); if (/^b[khl]\d/.test(name)) for (let q = 0; q < l.v.length; q++) l.v[q] *= .66;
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
