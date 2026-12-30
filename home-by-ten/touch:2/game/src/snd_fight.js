/* HOME BY TEN :: snd_fight.js : hitting her, and what it does. Weight first, then what is on top of it; her breath is breath and nothing else */
(HBT.MORE = HBT.MORE || []).push(H => { const { hit, brush, rattle, times, ring, pink, rnd, level, swell, down } = H;
  /* somebody's breath, stopped or let go. at, sec, how loud, where in the mouth it is, and which way it goes */
  function* air(d, sr, at, sec, g, f0, f1, env) { const N = pink(), o = Math.round(at * sr), n = Math.min(d.length - o, Math.round(sec * sr)), A = ring(f0, 3, sr), B = ring(f1, 4, sr), C = ring(f0 * .45, 3, sr); let w = 1, to = 1; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; if (!(i & 511)) to = rnd(.55, 1.2); w += .003 * (to - w); const x = N(); d[o + i] += (A(x) + B(x) * .5 + C(x) * .7) * env(i / n) * w * g; } }
  /* the same with her voice in it: low, rough, no note to it */
  function* throat(d, sr, at, sec, g, f, env) { const N = pink(), o = Math.round(at * sr), n = Math.min(d.length - o, Math.round(sec * sr)), A = ring(f * 2.1, 4, sr), B = ring(f * 5.6, 5, sr); let ph = 0, w = 1, k = 0; for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; const u = i / n; ph += f * w * (1.06 - .3 * u) / sr; if (ph >= 1) { ph -= 1; w = rnd(.8, 1.24); k = rnd(.5, 1); } const x = k * Math.exp(-ph * 9) + N() * .35; d[o + i] += (A(x) + B(x) * .45) * env(u) * g; } }
  return {
    /* the one that lands: under a hundred, then cloth and hair, then something small and dry inside it */
    blow: () => times(5, .9, function* (d, n, sr) { yield* hit(d, sr, .002, 1.4, [[41, .36, 1.8], [66, .24, 1.2], [118, .1, .5]], { soft: .004, len: .04, cut: 330, push: .8 }); yield* brush(d, sr, .004, .16, .5, 130, 760, 46, down); yield* hit(d, sr, .012, .28, [[rnd(410, 520), .03, 1], [rnd(820, 990), .016, .4]], { soft: .002, len: .005, cut: 1500 }); level(d, .18); }, .74),
    knock: () => times(5, .3, function* (d, n, sr) { yield* hit(d, sr, .003, 1, [[rnd(340, 460), .04, 1], [rnd(700, 880), .022, .5], [170, .05, .6]], { soft: .002, len: .005, cut: 1500 }); if (Math.random() < .5) yield* hit(d, sr, rnd(.03, .05), .3, [[rnd(1100, 1500), .012, 1]], { soft: .002, len: .003, cut: 2000 }); level(d, .05); }),
    /* she gets her breath in, and it stops half way */
    gasp: () => times(5, .7, function* (d, n, sr) { yield* air(d, sr, 0, rnd(.24, .34), 1, rnd(820, 980), 1900, u => Math.pow(u, 1.4) * (u > .92 ? (1 - u) / .08 : 1)); yield* air(d, sr, .4, .26, .5, 620, 1300, down); level(d, .03); }),
    hurt: () => times(5, .8, function* (d, n, sr) { yield* throat(d, sr, 0, rnd(.3, .46), 1, rnd(132, 158), u => Math.min(1, u * 14) * Math.pow(1 - u, 1.2)); yield* air(d, sr, .1, .55, .6, 700, 1500, swell); level(d, .035); }),
    choke: () => times(4, .7, function* (d, n, sr) { for (let t = 0, i = 0; i < 4; i++) { yield* throat(d, sr, t, rnd(.05, .09), rnd(.4, 1), rnd(90, 112), swell); yield* air(d, sr, t + .04, .07, .5, 1000, 1800, swell); t += rnd(.09, .17); } level(d, .032); }),
    /* wet cloth, a wet hand, and drops of it on boards */
    wet: () => times(5, .4, function* (d, n, sr) { yield* brush(d, sr, 0, .2, 1, 240, 1100, 34, swell); yield* hit(d, sr, .02, .5, [[rnd(180, 240), .03, 1], [rnd(480, 640), .015, .6]], { soft: .012, len: .02, cut: 700 }); yield* hit(d, sr, .17, .3, [[rnd(300, 420), .016, 1]], { soft: .008, cut: 800 }); level(d, .035); }),
    smear: () => times(4, .45, function* (d, n, sr) { yield* brush(d, sr, 0, .38, 1, 200, 900, 28, swell); yield* brush(d, sr, .05, .25, .5, 700, 1900, 120, swell); level(d, .032); }),
    drip: () => times(6, .5, function* (d, n, sr) { let t = .004; for (let i = 0; i < 3; i++) { yield* hit(d, sr, t, rnd(.35, 1), [[rnd(260, 380), .022, 1], [rnd(560, 760), .012, .5]], { soft: .003, len: .005, cut: 1200 }); t += rnd(.09, .16); } level(d, .024); }),
    /* fingers closing on a sleeve, or on a chain */
    grab: () => times(5, .35, function* (d, n, sr) { yield* hit(d, sr, .004, .8, [[96, .06, 1], [210, .03, .5]], { soft: .008, len: .014, cut: 600 }); yield* brush(d, sr, 0, .2, .8, 260, 1300, 80, down); level(d, .05); })
  }; });
