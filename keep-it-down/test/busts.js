/* every person, look, stage, mouth, breath and blink: six colours only, nothing cut off at the top, nobody blank, no two stages the same */
require('../src/gfx.js'); require('../src/ruin.js'); require('../src/bust.js'); for (const f of require('fs').readdirSync(__dirname + '/../src/busts')) require('../src/busts/' + f);
const B = globalThis.KD.bust, bad = [], ms = []; let n = 0;
for (const who in B.people) for (const expr in B.people[who].expr) { const seen = new Set(); for (let decay = 0; decay < 4; decay++) for (const o of [{}, { mouth: 1 }, { mouth: 2 }, { blink: true }, { breath: 2 }]) {
  const t = process.hrtime.bigint(), f = B.frame(who, Object.assign({ decay, expr }, o)); ms.push(Number(process.hrtime.bigint() - t) / 1e6); n++; const id = [who, expr, decay, JSON.stringify(o)].join(' '); let on = 0;
  for (const c of f.data) { if (c > 5 && c !== 255) { bad.push(id + ': colour ' + c); break; } if (c !== 255) on++; } if (on < f.w * f.h * .3) bad.push(id + ': hardly there'); if (f.data.subarray(0, f.w).some(c => c !== 255)) bad.push(id + ': cut off at the top'); if (!Object.keys(o).length) seen.add(Buffer.from(f.data).toString('base64'));
} if (seen.size < 4) bad.push(who + ' ' + expr + ': stages repeat'); }
ms.sort((a, b) => a - b); console.log(n + ' pictures, ' + ms[n >> 1].toFixed(0) + ' ms each, slowest ' + ms[n - 1].toFixed(0) + ' ms'); console.log(bad.length ? bad.join('\n') : 'ok'); process.exit(bad.length ? 1 : 0);
