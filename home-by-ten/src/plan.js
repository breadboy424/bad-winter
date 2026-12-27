/* HOME BY TEN :: plan.js : the corridor. Metres. x across, z along it from the front door, y up. The same plan is used to light it, to draw it and to walk it */
(function (root) {
  const HALF = .66, LEN = 9.6, HT = 2.5, DH = 2.1, DEEP = .24;
  /* wall: L R E. a..b along the wall. hinge: which end the leaf hangs from. room: what it opens on */
  const DOORS = {
    dining: { wall: 'R', a: 2.15, b: 3.05, hinge: 'b', name: 'Dining room' }, lounge: { wall: 'L', a: 3.0, b: 3.9, hinge: 'b', name: 'Living room' }, guest: { wall: 'R', a: 5.35, b: 6.2, hinge: 'a', name: 'Spare room' },
    vanity: { wall: 'L', a: 6.35, b: 7.2, hinge: 'b', name: 'Bedroom' }, bathroom: { wall: 'E', a: -.42, b: .42, hinge: 'a', name: 'Bathroom' }
  };
  const THINGS = { front: { wall: 'N', a: -.48, b: .48, h0: 0, h1: 2.12, name: 'Front door' }, closet: { wall: 'L', a: .5, b: 1.7, h0: 0, h1: 2.1, name: 'Coat closet' }, intercom: { wall: 'R', a: .42, b: .6, h0: 1.2, h1: 1.52, name: 'Intercom' }, breaker: { wall: 'R', a: 4.05, b: 4.55, h0: 1.05, h1: 1.8, name: 'Breaker panel' } };
  root.PLAN = { HALF, LEN, HT, DH, DEEP, DOORS, THINGS }; if (typeof module !== 'undefined') module.exports = root.PLAN;
})(typeof globalThis !== 'undefined' ? globalThis : this);
