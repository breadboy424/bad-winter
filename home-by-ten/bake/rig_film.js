/* The frame on the wall as the camera has it. Its own four cuffs are left off: he is in them (rig_people.js) */
module.exports = () => { const o = require('./iron.js')(); o.set.P.length = 12; return Object.assign(o, { cam: { p: [0, 1.2, -.6], yaw: 0, f: 300, hz: 118 }, gain: 1 }); };
