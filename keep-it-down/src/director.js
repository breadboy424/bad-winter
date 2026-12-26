/* KEEP IT DOWN :: director.js
   Rhythm and framing. Nothing here draws: it says how long each letter waits, when the room goes quiet, and how close we are.
     cadence(voice, text) -> ms to wait before each character
       flat   Greg, and Diane while she is still being nice: one speed, low, no lift at the end
       slow   Dale: in no hurry, and he stops before the last word
       clip   the snap and after: fast, no rests, and `cut` lines are broken off by the next one
       plain  you
   A tap finishes the line, a second tap moves on. Only `before` (the silence ahead of an ugly line) makes you wait, once. */
(function () {
  const KD = globalThis.KD, V = { flat: [44, 150, 300], slow: [66, 260, 520], clip: [17, 40, 110], plain: [32, 120, 240] };
  const voice = (who, act) => who === 'dale' ? 'slow' : who === 'greg' ? 'flat' : who === 'diane' ? (act > 1 ? 'clip' : 'flat') : 'plain';
  const cadence = (v, text) => {
    const [ms, comma, stop] = V[v], last = text.trimEnd().lastIndexOf(' ') + 1, out = [];
    for (let i = 0; i < text.length; i++) { const p = text[i - 1]; let t = ms; if (p === ',') t += comma; else if (/[.?!]/.test(p || '') && text[i] === ' ') t += stop; if (v === 'slow' && i === last && last) t += 950; out.push(i ? t : 0); } return out;
  };
  /* how much of the screen is left. p 0..1 : black closing in from the edges, the box lower, narrower and thicker */
  const cage = p => ({ edge: .1 + .34 * p, inset: Math.round(8 + 16 * p), rule: p > .66 ? 3 : p > .33 ? 2 : 1, drop: Math.round(3 * p) });
  /* degrees of the room per second at the screen edge. Heavy in the hall, heavier next to him */
  const panSpeed = (room, nearDale) => (room === 'hallway' ? 95 : 150) * (nearDale ? .5 : 1);
  KD.director = { cadence, voice, cage, panSpeed };
})();
