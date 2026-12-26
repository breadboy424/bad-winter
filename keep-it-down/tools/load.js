/* the drawing half of the game, for the tools that bake it. It is not shipped: only the frames are */
for (const f of ['gfx', 'font', 'house', 'rot', 'ink', 'detail', 'faces', 'flesh', 'people/diane', 'people/greg', 'people/dale', 'people/me', 'figures']) require('../src/' + f + '.js'); module.exports = globalThis.KD;
