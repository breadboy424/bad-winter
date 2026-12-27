/* node build.js : dist/index.html, one file. The pictures come from art/frames.json, which tools/bake.sh makes.
   ../tools/build.js asks this for `scripts` and puts them in the page both games share */
const fs = require('fs'), path = require('path'), R = __dirname, rd = f => fs.readFileSync(path.join(R, f), 'utf8');
/* the rooms are shipped as their names and what can be pressed in them. How they are drawn is only needed for the baking */
const rooms = () => { for (const f of ['gfx', 'house', 'rooms', 'cast']) require('./src/' + f + '.js'); const r = globalThis.KD.rooms; return `(globalThis.KD || (globalThis.KD = {})).rooms = ${JSON.stringify(Object.fromEntries(['kitchen', 'livingroom', 'bathroom', 'mine', 'theirs', 'spare'].map(k => [k, { name: r[k].name, spots: r[k].spots }])))};`; };
const scripts = () => [rd('src/gfx.js'), rooms(), ...['font', 'cast', 'hallwreck', 'hall', 'audio', 'director', 'lines', 'story', 'unpack', 'games'].map(f => rd('src/' + f + '.js')), `KD.FRAMES = ${rd('art/frames.json')};`, rd('src/engine.js')];
module.exports = { scripts, shell: () => rd('src/shell.html') };
if (require.main === module) { const out = rd('src/shell.html').replace('<!--SCRIPTS-->', () => scripts().map(s => '<script>\n' + s.replace(/<\/script/gi, '<\\/script') + '\n</script>').join('\n')); fs.mkdirSync(R + '/dist', { recursive: true }); fs.writeFileSync(R + '/dist/index.html', out); console.log((out.length / 1024 | 0) + ' KB'); }
