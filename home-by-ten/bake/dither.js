/* The six colours and the way tone becomes dots. Nothing here comes from the other two games.
   A picture is worked out in light (0..1) and in which colours a thing is allowed to use; then
     walls, floors, shadows   a printer's halftone: dots that grow, on a slant
     faces, hands, small things   a tight ordered grain */
const PAL = ['#090c14', '#e6d6d3', '#1c263b', '#43546e', '#b84a62', '#e0245e'], RGB = PAL.map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))), INK = 0, BONE = 1, SHADE = 2, SLATE = 3, ROSE = 4, RED = 5;
/* what each colour is worth in light */
const LUM = [0, 1, .16, .4, .43, .5];
/* colours a material may use, dark to light */
const RAMP = { cold: [0, 2, 3, 1], deep: [0, 2, 3], ink: [0, 2], rose: [0, 2, 4, 1], silk: [0, 4, 5, 1], wine: [0, 4, 5], skin: [0, 2, 4, 1], pale: [2, 3, 1], cream: [2, 4, 1], hair: [0, 2, 3, 1], stark: [0, 1] }, NAMES = Object.keys(RAMP);
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
/* clustered dot, 45 degrees, 4 px across */
const H4 = [6, 7, 8, 9, 5, 0, 1, 10, 4, 3, 2, 11, 15, 14, 13, 12].map(v => (v + .5) / 16), CL = [12, 5, 6, 13, 4, 0, 1, 7, 11, 3, 2, 8, 15, 10, 9, 14].map(v => (v + .5) / 16);
const grain = (x, y) => B4[(y & 3) * 4 + (x & 3)], dots = (x, y) => { const f = ((x >> 2) + (y >> 2)) & 1, v = CL[(y & 3) * 4 + (x & 3)]; return f ? v : 1 - v; };
/* l: how light, ramp name, fine: tight grain, snap: an edge, no dots at all */
function ink(l, ramp, x, y, fine, snap) {
  const r = RAMP[ramp]; let i = 0; while (i < r.length - 2 && l > LUM[r[i + 1]]) i++; const a = LUM[r[i]], b = LUM[r[i + 1]]; let f = Math.max(0, Math.min(1, (l - a) / (b - a))); if (snap) return f > .5 ? r[i + 1] : r[i]; f = (f - .08) / .84; return f > (fine ? grain(x, y) : dots(x, y)) ? r[i + 1] : r[i];
}
module.exports = { PAL, RGB, LUM, RAMP, NAMES, ink, grain, dots, INK, BONE, SHADE, SLATE, ROSE, RED };
