/* HOME BY TEN :: font.js : 5x8 proportional bitmap face, stored as column bytes (LSB = top row) */
(function () {
  const KD = globalThis.HBT = globalThis.HBT || {};
  const HEX =
    '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080700000 0808080800 0060600000 2010080402 ' +
    '3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0036360000 0080760000 0814224100 1414141400 0041221408 0201590906 ' +
    '3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E ' +
    '7F09090906 3E4151215E 7F09192946 2649494932 01017F0101 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414100 0204081020 0041417F00 0402010204 4040404040 ' +
    '0003070800 2054547840 7F48444438 3844444428 384444487F 3854545418 087E090200 18A4A49C78 7F08040478 00447D4000 40807D0000 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 ' +
    'FC24242418 18242424FC 7C08040408 4854545424 043F442400 3C4040207C 1C2040201C 3C4030403C 4428102844 1CA0A0A07C 4464544C44 0008364100 0000770000 0041360800 0201020402';
  const G = {};
  HEX.split(' ').forEach((h, i) => {
    let c = h.match(/../g).map(v => parseInt(v, 16));
    if (i) { while (c.length > 1 && !c[0]) c.shift(); while (c.length > 1 && !c[c.length - 1]) c.pop(); } else c = [0, 0, 0];
    G[String.fromCharCode(32 + i)] = c;
  });
  G['\u2014'] = Array(9).fill(8);
  const F = KD.font = {
    glyph: ch => G[ch] || G['?'],
    adv: ch => F.glyph(ch).length + 1,
    width(s) { let w = 0; for (const c of s) w += F.adv(c); return Math.max(0, w - 1); },
    /* greedy wrap -> [{start, text}] : start = index of first char in the source string */
    wrap(s, max) {
      const out = []; let i = 0;
      while (i < s.length) {
        let w = 0, j = i, brk = -1;
        for (; j < s.length; j++) { if (s[j] === ' ') brk = j; w += F.adv(s[j]); if (w - 1 > max) break; }
        if (j >= s.length) { out.push({ start: i, text: s.slice(i) }); break; }
        const e = brk > i ? brk : j;
        out.push({ start: i, text: s.slice(i, e) }); i = s[e] === ' ' ? e + 1 : e;
      }
      return out;
    }
  };
})();
