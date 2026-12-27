/* KEEP IT DOWN :: cast.js
   Where people are in a room's picture when nobody is speaking: [middle, bottom, how big, the look they have on].
   In the kitchen they are at the table and the table is in front of them. Dale leans on the back of the couch and the couch is in front of him.
   Greg has a blanket over him. Nobody is ever shown where there is nothing to be behind */
(function () {
  const KD = globalThis.KD || (globalThis.KD = {});
  KD.CAST = {
    kitchen: { greg: [474, 192, .43, 'down'], diane: [388, 193, .42, 'away'], dale: [562, 192, .45, 'look'] },
    livingroom: { greg: [122, 206, .5, 'away'], dale: [470, 124, .42, 'look'] }
  };
  /* the look each stage has, where the first one would be wrong */
  /* and what can be pressed, where it isn't what rooms.js says */
  if (KD.rooms && KD.rooms.bathroom) { const s = (r, o) => Object.assign(KD.rooms[r].spots, o); s('kitchen', { casing: [558, 50, 20, 46], hall: [584, 34, 54, 142], diane: [342, 98, 92, 84], greg: [430, 98, 90, 84], dale: [514, 94, 96, 90], table: [462, 186, 172, 46] }); s('livingroom', { greg: [66, 92, 112, 160], dale: [418, 26, 104, 80] }); s('bathroom', { mat: [318, 208, 104, 30] }); }
  KD.CAST.look = { diane: ['away', 'tight', 'cold', 'soft'], greg: ['down', 'down', 'down', 'down'], dale: ['look', 'look', 'smirk', 'flat'] };
})();
