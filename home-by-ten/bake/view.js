/* The same sets from other places: v('table') and so on. For the cards */
const at = (name, d, cam, gain) => () => Object.assign(require('./' + name + '.js')(d), { cam }, gain ? { gain } : {});
const V = { foyer: () => require('./foyer.js')(0), foyer2: () => require('./foyer.js')(2), table: at('dining', 0, { p: [.32, 1.2, .72], yaw: .5, f: 470, hz: 4 }), lens: at('guest', 0, { p: [-.62, 1.47, .98], yaw: -1.02, f: 430, hz: 112 }, 1.1), chained: at('foyer', 2, { p: [.0, 1.32, .55], yaw: 0, f: 380, hz: 140 }), bolts: at('foyer', 0, { p: [-.12, 1.45, 1.25], yaw: -.18, f: 420, hz: 128 }, .72) };
module.exports = n => (n.slice(0, 2) === 'b_' ? () => require('./breach.js')(n.slice(2)) : V[n] || (() => require('./' + n + '.js')()))();
