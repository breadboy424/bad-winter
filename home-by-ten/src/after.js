/* HOME BY TEN :: after.js : what has happened to a room, laid over the picture of it. Nothing here happens by itself: every mark is one she made, or you did.
   HBT.after = X => ({
     draw(room, ox, oy, state)   straight after the room's own picture, at the same ox, oy. state: { act, spoil 0..3 how far the dinner has gone, off the camera is off, bag her bag is on the sofa, tape false once the oven has been opened, risen she isn't lying by the front door any more, fuse and fire the living room's lamp and its fire in act IV }
     rail(mid, gap)              the clothes you are standing behind, in the spare room: mid the middle of the gap, gap(y) half its width
     hall(state)                 { marks, broken } for HBT.hall.render's look } ) */
(function (root) {
  const G = root.HBT, { sin, cos, round, min, max } = Math;
  G.after = X => {
    const have = n => G.PICS && G.PICS[n], lay = (n, ox, oy) => { const p = have(n); if (p) X.pic(n, ox + (p[3] || 0), oy + (p[4] || 0)); return !!p; };
    const dot = (x, y, c) => { const { buf, W, H } = X; x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c; };
    /* flies, on what is left of it. They sit, and then they don't */
    const FLIES = [[372, 164], [383, 160], [398, 169], [404, 160], [414, 166], [391, 175], [377, 170], [421, 162]]; function flies(ox, oy) { const t = X.now(); FLIES.forEach(([x, y], i) => { const k = (t * .23 + i * .37) % 1, up = k > .62 ? sin((k - .62) / .38 * Math.PI) : 0, a = t * (5 + i % 3) + i * 2, u = x + up * (13 * sin(a) + 6 * sin(a * 1.7)), v = y - up * (15 + 7 * cos(a * 1.3)); dot(ox + u, oy + v, 0); if (!up) dot(ox + u + 1, oy + v, 0); else if ((t * 30 | 0) + i & 1) dot(ox + u + 1, oy + v - 1, 3); }); }
    function draw(room, ox, oy, s = {}) {
      const act = s.act || 1, w = max(0, min(3, s.spoil | 0));
      if (act < 4) { if (room === 'guest') { if (s.off) lay('guest@off', ox, oy); return; } if (room === 'dining' && s.tape !== false) lay('dining@tape', ox, oy); if (w) lay(room + '@' + w, ox, oy); if (room === 'lounge' && s.bag) lay(w > 1 ? 'lounge@bagred' : 'lounge@bag', ox, oy); return; }
      if (room === 'lounge') { if (s.fuse === false || s.fire === false) { lay('lounge@00', ox, oy); lay('lounge@4_00', ox, oy); if (s.fuse !== false) lay('lounge@4_10', ox, oy); if (s.fire !== false) lay('lounge@4_01', ox, oy); } else lay('lounge@4', ox, oy); return; }
      if (room === 'foyer') return void lay(s.risen ? 'foyer@6' : 'foyer@5', ox, oy);
      lay(room + '@4', ox, oy); if (room === 'dining') { if (s.tape !== false) lay('dining@tape', ox, oy); flies(ox, oy); }
    }
    function rail(mid, gap) { const p = G.pic('rail'); if (!p) return false; const { buf, W, H } = X; for (let y = 0; y < H; y++) { const g = gap(y), v = min(p.h - 1, y) * p.w, a = mid - g, b = mid + g; for (let x = 0; x < W; x++) { const u = x < a ? round(x - a) + 316 : x > b ? round(x - b) + 324 : -1; if (u >= 0 && u < p.w) buf[y * W + x] = p.d[v + u]; else if (x < a || x > b) buf[y * W + x] = 0; } } return true; }
    const hall = (s = {}) => s.act === 4 ? { marks: s.risen ? 5 : 4, broken: { dining: 1, vanity: 1 } } : { marks: max(0, min(3, s.spoil | 0)) };
    return { draw, rail, hall };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
