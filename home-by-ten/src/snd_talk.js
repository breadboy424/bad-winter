/* HOME BY TEN :: snd_talk.js : what a dinner sounds like, and what other people's things sound like when you go through them */
(HBT.MORE = HBT.MORE || []).push(H => { const { hit, brush, slip, hinge, rattle, times, level, rnd, swell, down, IRON, WOOD } = H, GLASS = () => [[rnd(980, 1240), .13, .7], [rnd(1700, 2100), .07, .3], [rnd(260, 340), .05, .8]]; return {
  /* a glass, put down on a table and picked up off it */
  tk_down: () => times(5, .4, function* (d, n, sr) { yield* hit(d, sr, .004, .8, GLASS(), { soft: .004, len: .004, cut: 1700 }); yield* hit(d, sr, .006, 1, [[rnd(130, 170), .07, 1]], { soft: .007, cut: 600 }); if (Math.random() < .5) yield* hit(d, sr, rnd(.05, .09), .3, GLASS(), { soft: .003, cut: 1500 }); level(d, .04); }),
  tk_up: () => times(4, .3, function* (d, n, sr) { yield* brush(d, sr, 0, .12, .5, 300, 1300, 60, down); yield* hit(d, sr, .03, .35, GLASS(), { soft: .005, cut: 1300 }); level(d, .018); }),
  /* wine out of a bottle: it comes in gulps, and gets higher as the glass fills */
  tk_wine: () => times(4, 1.5, function* (d, n, sr) { yield* brush(d, sr, 0, 1.4, .7, 420, 1700, 200, u => Math.pow(Math.sin(Math.PI * Math.pow(u, .8)), .6)); for (let i = 0, t = .05; t < 1.25; i++) { const f = 240 + 260 * t; yield* hit(d, sr, t, rnd(.3, .8), [[f * rnd(.85, 1.15), .05, 1], [f * 2.1, .025, .3]], { soft: .012, len: .02, cut: 900 }); t += rnd(.05, .11); } level(d, .035); }),
  tk_sip: () => times(4, .5, function* (d, n, sr) { yield* brush(d, sr, 0, .13, .4, 500, 1700, 120, swell); yield* hit(d, sr, .26, 1, [[rnd(170, 210), .05, 1], [rnd(330, 420), .03, .4]], { soft: .014, len: .02, cut: 560 }); level(d, .02); }),
  /* a chair pushed back over tiles */
  tk_chair: () => times(4, .9, function* (d, n, sr) { const r = rnd(30, 44); yield* slip(d, sr, .02, rnd(.4, .62), 1, u => r + 26 * swell(u), [[rnd(190, 240), 8, 1], [rnd(420, 520), 9, .5], [rnd(800, 940), 8, .16]], swell); yield* brush(d, sr, 0, .6, .4, 120, 800, 40, swell); yield* hit(d, sr, .66, .5, WOOD, { soft: .008, cut: 600 }); level(d, .05); }),
  tk_fork: () => times(6, .35, function* (d, n, sr) { yield* hit(d, sr, .003, .8, [[rnd(1100, 1500), .06, .6], [rnd(1800, 2300), .035, .3], [rnd(420, 560), .04, .7]], { soft: .002, len: .003, cut: 2000 }); if (Math.random() < .6) yield* brush(d, sr, .04, .16, .35, 700, 2000, 110, down); level(d, .025); }),
  tk_sofa: () => times(4, .8, function* (d, n, sr) { yield* brush(d, sr, 0, .6, 1, 90, 700, 32, down); yield* hit(d, sr, .02, .7, [[72, .14, 1], [130, .07, .5]], { soft: .03, len: .05, cut: 300 }); level(d, .05); }),
  /* her handbag: a sprung clasp, and leather */
  tk_clasp: () => times(4, .3, function* (d, n, sr) { yield* hit(d, sr, .003, 1, [[rnd(720, 860), .03, .8], [rnd(1300, 1600), .018, .4], [210, .05, .6]], { soft: .002, len: .003, cut: 1900 }); yield* hit(d, sr, rnd(.03, .05), .45, [[rnd(500, 640), .03, 1]], { soft: .003, cut: 1200 }); level(d, .05); }),
  tk_leather: () => times(4, .5, function* (d, n, sr) { yield* brush(d, sr, 0, .4, 1, 160, 800, 24, swell); yield* slip(d, sr, .06, .26, .3, u => 50 - 20 * u, [[rnd(260, 330), 9, 1], [rnd(600, 720), 9, .3]], swell); level(d, .035); }),
  /* a small key lifted off, or put down among others */
  tk_key: () => times(6, .35, function* (d, n, sr) { for (let i = 0, t = .003; i < 3; i++) { yield* hit(d, sr, t, rnd(.35, 1) * (1 - .25 * i), [[rnd(1200, 1700), .05, .7], [rnd(2000, 2500), .03, .3], [rnd(500, 700), .03, .4]], { soft: .002, len: .003, cut: 2100 }); t += rnd(.025, .08); } level(d, .03); }),
  /* the breaker panel's door, slowly; and swung */
  tk_tin: () => times(4, .55, function* (d, n, sr) { yield* hit(d, sr, .004, 1, [[rnd(270, 330), .12, 1], [rnd(560, 660), .08, .6], [rnd(980, 1150), .04, .25]], { soft: .004, len: .006, cut: 1200 }); level(d, .055); }),
  tk_squeak: () => times(5, .7, function* (d, n, sr) { yield* hinge(d, sr, 0, rnd(.35, .55), 1, rnd(520, 680)); level(d, .05); }),
  /* a brown bottle of pills, picked up and turned round */
  tk_pills: () => times(6, .4, function* (d, n, sr) { const k = 6 + Math.random() * 6 | 0; for (let i = 0; i < k; i++) yield* hit(d, sr, rnd(0, .24), rnd(.15, .8), [[rnd(560, 900), .016, 1], [rnd(1300, 1800), .009, .4]], { soft: .002, len: .002, cut: 1900 }); level(d, .028); }),
  tk_bottle: () => times(5, .3, function* (d, n, sr) { yield* hit(d, sr, .003, 1, [[rnd(620, 820), .05, .8], [rnd(1250, 1500), .03, .3], [240, .04, .6]], { soft: .003, len: .004, cut: 1500 }); level(d, .035); }),
  /* a wooden tray out of a box; hangers along a rail; a key in a lock */
  tk_tray: () => times(4, .5, function* (d, n, sr) { yield* brush(d, sr, 0, .24, .6, 200, 900, 50, swell); yield* hit(d, sr, .22, .8, [[rnd(210, 260), .05, 1], [rnd(480, 560), .03, .4]], { soft: .004, cut: 900 }); yield* rattle(d, sr, .05, .2, 4, .1); level(d, .04); }),
  tk_hanger: () => times(5, .6, function* (d, n, sr) { yield* slip(d, sr, 0, rnd(.25, .4), .7, u => 90 + 60 * swell(u), [[rnd(620, 760), 10, 1], [rnd(1300, 1500), 9, .3]], swell); yield* brush(d, sr, 0, .5, .8, 180, 900, 40, swell); level(d, .04); }),
  tk_lock: () => times(4, .4, function* (d, n, sr) { yield* brush(d, sr, 0, .1, .4, 500, 1800, 120, down); yield* hit(d, sr, .12, 1, [[rnd(360, 440), .05, 1], [rnd(820, 980), .03, .4], [150, .07, .8]], { soft: .003, len: .005, cut: 1300 }); level(d, .055); }),
  /* metal drawn along metal, a little at a time */
  tk_draw: () => times(6, .3, function* (d, n, sr) { yield* brush(d, sr, 0, .26, 1, 300, 1300, 70, swell); yield* slip(d, sr, .02, .2, .25, u => 50, [[rnd(500, 640), 9, 1]], swell); level(d, .022); })
}; });
