/* HOME BY TEN :: evening.js : acts I and II, the dinner and what you do when she isn't at the table.
   The words are in script1.js and script2.js, under the same names as here. This is what can be said when, what it does, where she is, and what follows from it.
     repulsion   how dull she finds you. She gets up sooner and stays away longer
     fixation    how much she is set on you. At a hundred she gives you the other glass
     suspicion   what she thinks you are up to. She comes back sooner, and goes through your pockets
   X is what the engine lends it */
(function (root) {
  const G = root.HBT; if (!G) return; const { min, max, abs, floor, round, sin, cos } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  /* ------------------------------------------------------------ what sort of thing it is to say, and what that does. bore: towards getting up from the table, this time */
  const KIND = {
    dull: { bore: 26, rep: 5, fix: -4 }, hush: { bore: 18, rep: 3, fix: -1 }, plain: { bore: 9, rep: 1 }, charm: { bore: -24, rep: -6, fix: 3 },
    rude: { bore: -4, rep: 2, fix: 17 }, panic: { bore: 2, fix: 9, sus: 4 }, lie: { bore: 5, fix: 1, sus: 5 }, foul: { bore: -30, fix: 50 }, /* it can't be true, and she knows. She doesn't have to say so */ caught: { bore: 0, fix: 6, sus: 14 }
  };
  /* a node: if, w how soon it comes up, p where it is said (table sofa door counter), sub: only from another one, c: {choice: kind, or {k kind, set what she remembers, if, trap when it can't be true, tag to count it by, go what follows: '>node' or something that happens, and fix sus rep bore on top}}.
     m what you have told her, k what you know, e how things stand */
  const ACT1 = {
    open: { sub: 1, c: { bus: { k: 'dull', set: { car: 'bus' } }, glad: 'charm', nearly: { k: 'rude', fix: -6 } } },
    bolts: { sub: 1, c: { all: 'plain', fine: { k: 'charm', bore: 10 }, unlock: 'panic' } },
    ten: { sub: 1, c: { ten: { k: 'dull', bore: -10 }, rush: { k: 'charm', set: { ten: 'norush' } }, sister: { k: 'plain', set: { told: 'sister' }, go: '>ten_b' } } },
    ten_b: { sub: 1, c: { address: 'lie', out: { k: 'plain', set: { told: 'vague' } }, sorry: { k: 'panic', set: { told: 'no' } } } },
    told: { sub: 1, if: m => !m.told, c: { sister: { k: 'lie', set: { told: 'sister' } }, no: { k: 'plain', set: { told: 'no' } }, someone: { k: 'dull', set: { told: 'vague' } } } },
    work: { sub: 1, c: { office: { k: 'dull', set: { work: 'office' }, go: '>work_b' }, none: { k: 'plain', set: { work: 'none' } }, you: { k: 'charm', set: { work: 'dodge' } } } },
    work_b: { sub: 1, c: { pallets: 'dull', here: 'charm', job: 'plain' } },
    /* the food and the drink */
    food: { w: 3, c: { tuesday: 'dull', smells: 'charm', full: { k: 'plain', fix: 4, set: { ate: 'no' } } } },
    eaten: { if: (m, k, e) => e.seen.food, c: { slow: 'dull', busy: 'charm', what: 'panic' } },
    glass: { w: 2, c: { driving: { k: 'plain', set: { car: 'car' }, trap: m => m.car === 'bus' }, weekends: 'dull', thanks: 'charm', tip: 'foul' } },
    salt: { c: { bland: 'dull', best: 'charm', cold: { k: 'rude', fix: -8 } } },
    fork: { c: { left: { k: 'plain', set: { hand: 'left' } }, either: 'dull', matter: { k: 'rude', fix: -6 } } },
    pudding: { if: (m, k, e) => e.round > 1, c: { wait: 'charm', sugar: 'dull', time: 'plain' } },
    /* where you came from, and who would miss you */
    car: { if: m => !m.car, w: 3, c: { drove: { k: 'dull', set: { car: 'car' }, go: '>car_b' }, bus: { k: 'dull', bore: -8, set: { car: 'bus' } }, here: { k: 'charm', set: { car: 'dodge' } } } },
    car_b: { sub: 1, c: { street: 'dull', outside: { k: 'lie', sus: 6 } } },
    alone: { c: { yes: { k: 'plain', set: { lives: 'alone' } }, mate: { k: 'lie', set: { lives: 'mate' } }, boiler: { k: 'dull', set: { lives: 'alone' } } } },
    seeing: { c: { no: 'plain', was: 'dull', you: 'charm', and: 'plain' } },
    age: { c: { birthday: 'dull', younger: 'charm', matter: { k: 'rude', fix: -7 } } },
    evenings: { c: { telly: 'dull', this: 'charm', friends: { k: 'lie', set: { friends: 1 } } } },
    phone: { w: 2, c: { coat: { k: 'plain', set: { phone: 'coat' } }, pocket: { k: 'lie', set: { phone: 'pocket' }, trap: () => true }, battery: { k: 'dull', set: { phone: 'coat' } } } },
    sister: { if: (m, k, e) => m.told === 'sister' && e.round > 0, w: 2, c: { anna: { k: 'lie', set: { sis: 'Anna' } }, carol: { k: 'lie', set: { sis: 'Carol' } }, why: 'panic' } },
    work2: { if: (m, k, e) => m.work && e.round > 1, w: 2, c: { office: { k: 'dull', trap: m => m.work === 'none' }, none: { k: 'plain', trap: m => m.work === 'office' }, unsaid: { k: 'plain', trap: m => m.work !== 'dodge' } } },
    /* the flat */
    view: { c: { wrong: 'dull', high: 'plain', nice: 'charm' } }, warm: { c: { heating: 'dull', cosy: 'charm', window: 'plain' } }, table: { c: { wood: 'dull', hers: 'plain', lovely: 'charm' } },
    shoes: { c: { off: { k: 'charm', bore: 14, set: { shoes: 'off' } }, pinch: 'dull', keep: { k: 'rude', fix: -6 } } },
    picture: { c: { straight: 'dull', like: 'charm', hole: { k: 'plain', if: (m, k) => k.hole, fix: 6, sus: 12 } } },
    quiet: { c: { hush: 'hush', insurance: 'dull', nice: 'charm', staring: 'rude' } },
    /* he asks who else has been here. She doesn't say */
    others: { w: 2, if: (m, k, e) => e.round > 0, c: { who: { k: 'plain', fix: 4 }, cook: 'dull', glad: 'charm' } },
    music: { c: { knee: 'dull', dance: 'charm', no: 'plain' } }, bath: { if: (m, k, e) => e.round > 1, c: { no: 'plain', shower: 'dull', strange: { k: 'rude', fix: -6 } } }, jacket: { c: { price: 'dull', mine: 'plain', tonight: 'charm' } },
    /* what she wants to know for a reason */
    tall: { c: { exact: { k: 'dull', set: { tall: 1 } }, why: { k: 'plain', fix: 3 }, like: { k: 'charm', go: '>arms' } } }, arms: { sub: 1, c: { hold: { k: 'charm', fix: 4, set: { arms: 1 } }, no: { k: 'plain', fix: 4 } } },
    sleep: { w: 3, c: { hours: 'dull', you: 'plain', here: 'charm' } }, snap: { c: { no: 'plain', passport: 'dull', you: 'charm' } },
    /* out of the chair, one way or another */
    need: { w: 3, if: (m, k, e) => e.seat === 'table' && !m.bathAsked, c: { bathroom: { k: 'plain', set: { bathAsked: 1 }, go: 'let' }, sauce: 'dull', nothing: 'charm' } },
    sofa: { w: 4, if: (m, k, e) => e.seat === 'table' && e.warmth > 1 && e.round > 0, c: { yes: { k: 'charm', bore: 24, go: 'sofa' }, back: 'dull', here: 'plain' } },
    plates: { p: 'counter', if: (m, k, e) => e.seat === 'table' && e.round > 0, c: { rinse: 'dull', help: 'charm', knives: { k: 'plain', sus: 8 } } },
    hall: { if: (m, k) => k.door, c: { fitted: 'dull', soon: { k: 'rude', fix: -4 }, wasnt: { k: 'lie', sus: 5 } } },
    hum: { w: 2, if: (m, k) => k.hum, c: { spare: { k: 'plain', sus: 8 }, fridge: 'dull', you: 'charm' } },
    thinking: { c: { switch: 'dull', well: 'charm', home: { k: 'rude', fix: -4 } } }, ask: { c: { charges: 'dull', doing: 'charm', own: { k: 'rude', fix: -5 } } },
    nice: { if: (m, k, e) => e.warmth > 2, c: { too: 'charm', expect: 'plain', average: 'dull' } }, stay: { if: (m, k, e) => e.warmth > 3, c: { like: { k: 'charm', fix: 8, set: { ten: 'stay' } }, morning: 'dull', no: { k: 'plain', fix: 6 } } },
    rain: { c: { forecast: 'dull', glad: 'charm', go: { k: 'plain', fix: 5 } } }, teeth: { c: { dentist: 'dull', too: 'charm', why: 'panic' } }, holiday: { c: { delay: 'dull', where: 'charm', none: 'plain' } }, shop: { c: { queue: 'dull', trouble: 'charm', self: 'plain' } },
    /* coming back to a chair that has been empty, and what she saw on the way */
    up: { sub: 1, c: {
      bathroom: { k: 'lie', tag: 'bath', trap: (m, k, e) => e.was === 'bathroom' || e.tags.bath > 1 }, window: { k: 'lie', tag: 'window', trap: (m, k, e) => e.tags.window > 0 || e.gap > 45 }, legs: { k: 'dull', bore: -14, tag: 'legs', trap: (m, k, e) => e.tags.legs > 0 },
      didnt: { k: 'lie', trap: () => true }, door: { k: 'plain', if: (m, k) => k.door, fix: 9, sus: -8, tag: 'honest' }, how: { k: 'panic', sus: 4 } } },
    bag: { sub: 1, c: { tissue: { k: 'lie', sus: 6 }, before: { k: 'lie', trap: () => true }, sorry: { k: 'plain', fix: 8, sus: -6 } } }, panel: { sub: 1, c: { fuses: { k: 'dull', sus: 4 }, wasnt: { k: 'lie', trap: () => true }, open: { k: 'lie', sus: 8 } } },
    key: { sub: 1, c: { floor: { k: 'plain', fix: 8, sus: 6, go: 'keyback' }, what: { k: 'lie', sus: 12 }, no: { k: 'lie', sus: 18, fix: 4 } } },
    /* she finds you somewhere else */
    m_job1: { sub: 1, p: 'door', c: { bathroom: { k: 'plain', if: m => !m.bathAsked, set: { bathAsked: 1 }, go: 'let' }, heard: { k: 'plain', sus: 6, go: 'sitdown' }, home: { k: 'rude', go: 'sitdown' } } }, m_job2: { sub: 1, p: 'door', c: { water: { k: 'plain', sus: 4, go: 'sitdown' }, company: { k: 'charm', go: 'sitdown' }, floor: { k: 'dull', go: 'sitdown' } } },
    m_hall1: { sub: 1, p: 'door', c: { bathroom: { k: 'lie', tag: 'bath', set: { bathAsked: 1 }, trap: m => m.bathAsked, go: 'table' }, you: { k: 'charm', go: 'table' }, air: { k: 'plain', sus: 6, go: 'table' } } },
    m_hall2: { sub: 1, p: 'door', c: { sorry: { k: 'plain', fix: 4, sus: -4, go: 'table' }, child: { k: 'rude', go: 'table' }, long: { k: 'dull', go: 'table' } } },
    m_foyer1: { sub: 1, p: 'door', c: { coat: { k: 'lie', sus: 8, tag: 'coat', trap: (m, k, e) => e.tags.coat > 0, go: 'table' }, home: { k: 'rude', fix: 4, sus: -6, go: 'table' }, locks: { k: 'dull', sus: 6, go: 'table' } } },
    m_foyer2: { sub: 1, p: 'door', c: { bolts: { k: 'plain', fix: 5, sus: 6, go: 'table' }, knock: { k: 'lie', sus: 4, tag: 'knock', trap: (m, k, e) => e.tags.knock > 0, go: 'table' }, open: { k: 'rude', fix: 10, go: 'table' } } },
    m_lounge1: { sub: 1, p: 'door', c: { records: { k: 'charm', bore: 20, sus: 5, tag: 'record', trap: (m, k, e) => e.tags.record > 0, go: 'table' }, bathroom: { k: 'lie', tag: 'bath', trap: () => true, go: 'table' }, fire: { k: 'dull', go: 'table' } } },
    m_lounge2: { sub: 1, p: 'door', c: { back: { k: 'dull', sus: 6, go: 'table' }, touched: { k: 'lie', sus: 10, go: 'table' }, wait: { k: 'charm', tag: 'wait', trap: (m, k, e) => e.tags.wait > 0, go: 'table' } } },
    m_bathroom1: { sub: 1, p: 'door', c: { sorry: { k: 'plain', sus: -4, set: { bathAsked: 1 }, tag: 'bath', go: 'table' }, tap: { k: 'dull', tag: 'bath', go: 'table' }, privacy: { k: 'rude', fix: -4, tag: 'bath', go: 'table' } } },
    m_bathroom2: { sub: 1, p: 'door', c: { headache: { k: 'lie', go: 'table' }, plaster: { k: 'lie', sus: 8, go: 'table' }, open: { k: 'lie', trap: () => true, go: 'table' } } },
    m_guest1: { sub: 1, p: 'door', c: { film: { k: 'plain', fix: 14, sus: 14, go: 'keyback' }, bathroom: { k: 'lie', fix: 10, trap: () => true, go: 'keyback' }, sort: { k: 'dull', fix: 6, sus: 10, go: 'keyback' } } },
    m_dining1: { sub: 1, p: 'door', c: { wine: { k: 'charm', bore: 14, go: 'table' }, time: { k: 'plain', go: 'table' }, tiles: { k: 'dull', go: 'table' } } },
    /* he is too dull to be true. And when she has noticed enough */
    onpurpose: { sub: 1, c: { nervous: { k: 'plain', sus: -8, rep: 4 }, more: { k: 'dull', trap: () => true }, sorry: { k: 'charm', bore: 12 } } },
    pockets: { sub: 1, c: { out: { k: 'plain', sus: -30, go: 'emptied' }, no: { k: 'rude', fix: 4, sus: -16 }, nothing: { k: 'lie', trap: () => true, sus: -26, go: 'emptied' } } },
    late: { sub: 1, c: { home: { k: 'plain', fix: 10 }, fine: 'charm', watch: 'dull' } }
  };
  const lied = (m, id) => m.lies.some(l => l === id || l.startsWith(id + '.'));
  const ACT2 = {
    /* the picture has gone. She asks, and she looks at your hands */
    open: { sub: 1, c: { what: { k: 'lie', set: { denied: 1 }, go: '>open_b' }, touched: { k: 'panic', set: { denied: 1 }, go: '>open_b' }, hush: { k: 'hush', go: '>open_b' }, filming: { k: 'plain', fix: 14, sus: -6, set: { owned: 1 }, go: '>open_c' } } },
    open_b: { sub: 1, c: { show: { k: 'plain', sus: 4 }, dust: { k: 'dull', sus: 6 }, no: { k: 'rude', sus: 6 } } }, open_c: { sub: 1, c: { delete: { k: 'rude', fix: -4 }, minds: 'charm', camera: 'dull' } },
    /* what you told her before the camera went off. She has kept it */
    r_sister: { w: 5, if: m => m.told === 'sister', c: { anna: { k: 'lie', trap: m => m.sis && m.sis !== 'Anna' }, carol: { k: 'lie', trap: m => m.sis && m.sis !== 'Carol' }, made: { k: 'plain', fix: 5, sus: -10, set: { told: 'no' } } } },
    r_text: { w: 3, if: (m, k, e) => m.told === 'sister' && e.round > 0, c: { what: 'panic', thanks: 'charm', reply: { k: 'dull', sus: 4 } } },
    r_nobody: { w: 5, if: m => m.told === 'no' || m.told === 'vague', c: { work: { k: 'lie', trap: m => m.work === 'none' }, neighbour: { k: 'dull' }, true: 'charm' } },
    r_work: { w: 4, if: m => m.work === 'office', c: { sheets: 'dull', sick: { k: 'charm', fix: 4 }, expect: { k: 'plain', fix: 4 } } }, r_none: { w: 4, if: m => m.work === 'none', c: { looking: 'dull', time: 'charm', interview: { k: 'lie', trap: () => true } } },
    r_bus: { w: 4, if: m => m.car === 'bus', c: { night: 'dull', walk: 'plain', stay: 'charm' } }, r_car: { w: 4, if: m => m.car === 'car', c: { ticket: 'dull', keys: { k: 'lie', trap: m => lied(m, 'glass') }, leave: 'charm' } },
    r_mate: { w: 4, if: m => m.lives === 'mate', c: { asleep: { k: 'lie', sus: 4 }, washing: 'dull', rent: 'plain' } }, r_bath: { w: 3, if: (m, k, e) => e.tags.bath > 0, c: { water: 'dull', nerves: 'plain', better: 'charm' } },
    r_legs: { w: 3, if: (m, k, e) => e.tags.legs > 0, c: { nerve: 'dull', better: { k: 'plain', trap: () => true }, rub: 'charm' } }, r_lies: { w: 4, if: m => m.lies.length > 2, c: { nervous: { k: 'plain', sus: -12 }, which: { k: 'rude', fix: -4 }, muddle: 'dull' } }, r_honest: { w: 4, if: (m, k, e) => e.tags.honest > 0, c: { still: { k: 'plain', fix: 5 }, checked: 'dull', stopped: 'charm' } },
    phone2: { w: 3, c: { have: { k: 'panic', bore: 4 }, network: 'dull', keep: 'charm' } }, ate2: { w: 3, if: m => m.ate === 'no', c: { sandwich: 'dull', try: 'charm', cant: { k: 'plain', fix: 4 } } }, hand2: { if: m => m.hand === 'left', c: { left: 'plain', either: { k: 'dull' }, hold: 'charm' } },
    shoes2: { if: m => m.shoes === 'off', c: { cold: 'dull', where: { k: 'panic' }, slippers: 'charm' } }, measure: { w: 2, c: { coat: 'dull', why: 'plain', still: { k: 'charm', fix: 4 } } }, stay2: { w: 3, if: m => m.ten === 'stay' || m.ten === 'norush', c: { said: { k: 'charm', fix: 5 }, tablets: 'dull', changed: { k: 'rude', fix: -4 } } },
    /* the rest of the evening */
    glass2: { w: 2, c: { sip: 'charm', slow: 'dull', pour: { k: 'foul' }, water: 'plain' } }, sweat: { w: 2, c: { warm: 'dull', fine: { k: 'lie', sus: 4 }, food: { k: 'rude', fix: -6 } } }, coffee: { c: { milk: 'dull', please: 'charm', late: 'plain' } }, dessert: { c: { half: 'dull', yes: 'charm', full: { k: 'plain', fix: 3 } } },
    neighbours: { w: 2, c: { bins: 'dull', hear: { k: 'plain', fix: 4 }, quiet: 'charm' } }, leaving: { w: 2, c: { soon: { k: 'rude', fix: -4 }, traffic: 'dull', nowhere: 'charm' } }, unwell: { c: { stomach: { k: 'dull', bore: -6 }, lie: { k: 'lie', sus: 4 }, no: 'plain' } }, cold2: { c: { jumper: 'dull', close: 'charm', shaking: { k: 'panic', bore: 4 } } },
    who: { w: 2, if: (m, k) => k.tapes, c: { who: { k: 'plain', fix: 8, sus: 10 }, labels: { k: 'dull', sus: 6 }, leave: 'charm' } }, brushes: { if: (m, k) => k.brushes, c: { mine: 'plain', gums: 'dull', none: 'charm' } }, coats: { if: (m, k) => k.coats, c: { size: 'dull', whose: { k: 'plain', fix: 6, sus: 6 }, warm: 'charm' } },
    quiet2: { c: { hush: 'hush', boiler: 'dull', smile: 'charm', stop: 'rude' } }, looking: { w: 2, c: { door: { k: 'lie', trap: () => true }, clock: 'dull', nothing: 'plain' } }, spare: { c: { fix: 'dull', sorry: { k: 'charm', bore: 8 }, bin: { k: 'foul' } } }, sofa2: { w: 3, if: (m, k, e) => e.seat === 'table' && e.warmth > 0 && !e.pills, c: { yes: { k: 'charm', bore: 24, go: 'sofa' }, here: 'plain', cushions: 'dull' } },
    plates2: { p: 'counter', if: (m, k, e) => e.seat === 'table', c: { dry: 'charm', rack: 'dull', knife: { k: 'plain', sus: 10 } } }, tired: { w: 4, c: { pills: { k: 'plain', set: { pills: 1 } }, routine: 'dull', wake: 'charm' } }, again: { c: { weekend: 'dull', yes: { k: 'charm', fix: 4 }, see: 'plain' } }, music2: { c: { loud: 'dull', dance: 'charm', off: 'plain' } },
    window2: { c: { lights: 'dull', wave: { k: 'panic' }, view: 'charm' } }, effort: { c: { recipe: 'dull', lovely: 'charm', didnt: 'rude' } }, fair: { w: 2, if: (m, k, e) => e.fix > 45, c: { sorry: { k: 'charm', fix: -14 }, long: { k: 'dull', fix: -4 }, you: 'rude' } }, tidy: { c: { crumbs: 'dull', leave: 'charm', bin: 'plain' } }, tomorrow: { c: { shop: 'dull', plans: { k: 'lie', sus: 3 }, here: { k: 'charm', fix: 4 } } }, photo: { c: { no: 'plain', eyes: 'dull', yes: 'charm' } },
    need2: { w: 3, if: (m, k, e) => e.seat === 'table' && !e.asked2, c: { bathroom: { k: 'plain', go: 'let' }, napkin: 'dull', nothing: 'charm' } },
    /* what she saw on the way round */
    dish: { sub: 1, c: { change: { k: 'lie', sus: 6 }, wasnt: { k: 'lie', trap: () => true }, knocked: { k: 'plain', sus: 4, fix: 3 } } }, jewel: { sub: 1, c: { mirror: { k: 'lie', sus: 10 }, wasnt: { k: 'lie', trap: () => true }, sorry: { k: 'plain', fix: 14, sus: -4 } } }, cabinet: { sub: 1, c: { headache: { k: 'lie', sus: 6 }, plaster: { k: 'dull', sus: 4 }, wasnt: { k: 'lie', trap: () => true } } }, coat: { sub: 1, c: { cold: { k: 'plain', sus: 5 }, phone: { k: 'plain', fix: 6 }, wasnt: { k: 'lie', trap: () => true } } },
    /* the glass */
    offer: { sub: 1, c: { pour: { k: 'charm', bore: 24, go: 'counter' }, sit: 'plain', enough: { k: 'rude', fix: -6 } } },
    spilt: { sub: 1, c: { salt: { k: 'lie', sus: 10 }, water: { k: 'plain', sus: 4 }, wipe: { k: 'charm', bore: 20, sus: 2 } } },
    serve: { sub: 1, c: { cheers: { k: 'charm', bore: 24, max: 72, go: 'drink' }, wait: { k: 'hush', max: 58, go: 'drink' }, up: { k: 'plain', sus: 8, max: 46, go: 'drink' } } },
    swap: { sub: 1, c: { yours: { k: 'plain', fix: 8, go: 'insist' }, drink: { k: 'charm', go: 'pour' }, spill: { k: 'panic', sus: 6, go: 'wasted' } } },
    drank: { sub: 1, c: { talk: { k: 'dull', bore: -26 }, watch: { k: 'hush', sus: 4 }, another: 'charm' } }, drowsy: { sub: 1, c: { long: 'dull', fine: 'plain', lie: { k: 'charm', fix: -4 } } }, liedown: { sub: 1, c: { blanket: { k: 'charm', go: 'asleep' }, here: { k: 'plain', go: 'asleep' }, dishes: { k: 'dull', go: 'asleep' } } },
    /* she has you at the door with it half open. And the drink she wants you to have first */
    m_lock1: { sub: 1, p: 'door', fix: 14, sus: 20, c: { air: { k: 'lie', go: 'taken' }, home: { k: 'plain', fix: 8, go: 'taken' }, please: { k: 'panic', go: 'taken' } } }, m_lock2: { sub: 1, p: 'door', fix: 20, sus: 20, c: { sorry: { k: 'plain', fix: 4, go: 'taken' }, pull: { k: 'foul', go: 'taken' }, stuck: { k: 'dull', go: 'taken' } } },
    lastdrink: { sub: 1, c: { drink: { k: 'charm', go: 'toast' }, leave: { k: 'plain', fix: 16 }, later: { k: 'dull', fix: 12, sus: 8 } } },
    m_job1: { sub: 1, p: 'door', c: { bathroom: { k: 'plain', if: (m, k, e) => !e.asked2, go: 'let' }, heard: { k: 'plain', sus: 6, go: 'sitdown' }, help: { k: 'charm', go: 'sitdown' } } }, m_job2: { sub: 1, p: 'door', c: { water: { k: 'plain', sus: 6, go: 'sitdown' }, legs: { k: 'dull', go: 'sitdown' }, following: { k: 'rude', go: 'sitdown' } } },
    m_hall1: { sub: 1, p: 'door', c: { you: { k: 'charm', go: 'table' }, bathroom: { k: 'lie', tag: 'bath', trap: (m, k, e) => e.tags.bath > 1, go: 'table' }, light: { k: 'dull', go: 'table' } } }, m_hall2: { sub: 1, p: 'door', c: { sorry: { k: 'plain', fix: 4, go: 'table' }, pacing: { k: 'dull', sus: 4, go: 'table' }, move: { k: 'rude', go: 'table' } } },
    m_foyer1: { sub: 1, p: 'door', c: { coat: { k: 'lie', sus: 8, tag: 'coat', trap: (m, k, e) => e.tags.coat > 0, go: 'table' }, home: { k: 'rude', fix: 4, go: 'table' }, post: { k: 'dull', sus: 6, go: 'table' } } }, m_foyer2: { sub: 1, p: 'door', c: { mirror: { k: 'plain', sus: 6, go: 'table' }, dropped: { k: 'lie', sus: 8, go: 'table' }, late: { k: 'plain', fix: 8, go: 'table' } } },
    m_lounge1: { sub: 1, p: 'door', c: { sit: { k: 'charm', bore: 20, go: 'sofa' }, records: { k: 'plain', tag: 'record', trap: (m, k, e) => e.tags.record > 0, go: 'table' }, fire: { k: 'dull', go: 'table' } } }, m_lounge2: { sub: 1, p: 'door', c: { wait: { k: 'charm', tag: 'wait', trap: (m, k, e) => e.tags.wait > 0, go: 'table' }, lost: { k: 'lie', trap: () => true, go: 'table' }, cushion: { k: 'dull', go: 'table' } } },
    m_bathroom1: { sub: 1, p: 'door', c: { sorry: { k: 'plain', tag: 'bath', go: 'table' }, tap: { k: 'dull', tag: 'bath', go: 'table' }, out: { k: 'rude', tag: 'bath', go: 'table' } } }, m_bathroom2: { sub: 1, p: 'door', c: { headache: { k: 'lie', sus: 6, go: 'table' }, sick: { k: 'plain', tag: 'bath', go: 'table' }, open: { k: 'lie', trap: () => true, go: 'table' } } },
    m_guest1: { sub: 1, p: 'door', c: { sorry: { k: 'plain', fix: 6, sus: 6, go: 'table' }, mend: { k: 'dull', sus: 8, go: 'table' }, tapes: { k: 'plain', fix: 16, sus: 10, go: 'table' } } }, m_dining1: { sub: 1, p: 'door', c: { water: { k: 'plain', go: 'table' }, plates: { k: 'charm', bore: 14, go: 'table' }, crumbs: { k: 'dull', go: 'table' } } },
    /* the bedroom. There is one answer she will take, and only once */
    m_vanity1: { sub: 1, p: 'door', fix: 6, sus: 16, c: { bathroom: { k: 'lie', tag: 'bath', trap: m => m.bathAsked, trapgo: 'mirror', go: 'table' }, looking: { k: 'charm', fix: 10, if: (m, k, e) => e.warmth > 0, go: 'table' }, nothing: { k: 'lie', go: 'mirror' } } },
    onpurpose: { sub: 1, c: { nervous: { k: 'plain', sus: -8, rep: 4 }, more: { k: 'dull', trap: () => true }, sorry: { k: 'charm', bore: 12 } } }, pockets: { sub: 1, c: { out: { k: 'plain', sus: -30, go: 'emptied' }, no: { k: 'rude', fix: 4, sus: -16 }, nothing: { k: 'lie', trap: () => true, sus: -26, go: 'emptied' } } },
    late: { sub: 1, c: { home: { k: 'plain', fix: 10 }, sister: { k: 'lie', if: m => m.told === 'sister', sus: 4 }, fine: 'charm', watch: 'dull' } }
  };
  /* when there is nothing new left to talk about. These come round again */
  const IDLE = { idle1: { hush: 'hush', nice: 'charm', dull: 'dull' }, idle2: { hush: 'hush', thanks: 'charm', dull: 'dull' }, idle3: { dull: 'dull', what: 'plain', listen: 'charm' }, idle4: { dull: 'dull', hush: 'hush', time: 'charm' }, idle5: { dull: 'dull', hush: 'hush', hands: 'charm' } };
  for (const id in IDLE) ACT1[id] = { sub: 1, idle: 1, c: IDLE[id] }, ACT2[id] = { sub: 1, idle: 1, c: IDLE[id] };
  const NODES = { 1: ACT1, 2: ACT2 }, IDLES = Object.keys(IDLE), START = { 1: ['open', 'bolts', 'ten', 'told', 'work'], 2: ['open'] };
  /* ------------------------------------------------------------ the flat. z: how far along the hall, x: which side of it */
  const AT = { foyer: [.95, 0], dining: [2.6, .34], lounge: [3.45, -.34], breaker: [4.3, .3], guest: [5.78, .34], vanity: [6.78, -.34], bathroom: [8.7, 0] }, ROOMS = ['foyer', 'dining', 'lounge', 'guest', 'vanity', 'bathroom'], TIDY = { bag: 'lounge', panel: 'breaker', dish: 'foyer', jewel: 'vanity', cabinet: 'bathroom', coat: 'foyer' };
  /* where each room picture was taken from, where she stands when she comes in, and what to look at first */
  const CAM = { dining: [-.1, 1.42, -1.05, .1, 300, 100], lounge: [.55, 1.4, -1.15, -.1, 300, 98], guest: [.32, 1.42, -.98, -.11, 292, 104], vanity: [.12, 1.4, -.86, .02, 300, 104], bathroom: [-.02, 1.42, -.72, .06, 296, 106], foyer: [.04, 1.42, -.62, .06, 316, 112] }, STAND = { dining: [-.7, 1.7], lounge: [.2, 1.5], guest: [.1, 1.5], vanity: [.0, 1.4], bathroom: [.1, 1.2], foyer: [.55, 1.1] };
  const SPOTS = {
    dining: [
      { id: 'sit', r: [284, 165, 58, 92], name: 'Your chair', on: s => s.e.seat === 'table' && !s.asleep }, { id: 'oven', r: [288, 88, 44, 48], name: 'Oven' }, { id: 'hole', r: [398, 62, 44, 62], name: 'Picture', on: s => s.act === 1 }, { id: 'counter', r: [138, 104, 134, 26], name: 'Kitchen counter' }],
    lounge: [{ id: 'sit', r: [205, 152, 90, 44], name: 'Sofa', on: s => s.e.seat === 'sofa' && !s.asleep }, { id: 'bag', r: [304, 146, 38, 32], name: 'Her bag', on: s => s.act === 1 && !s.keys.foyer }, { id: 'records', r: [414, 146, 48, 24], name: 'Records' }],
    foyer: [{ id: 'door', r: [236, 36, 114, 214], name: 'Front door' }, { id: 'dish', r: [120, 198, 48, 26], name: 'Red dish' }, { id: 'coat', r: [406, 40, 92, 200], name: 'Coats' }, { id: 'intercom', r: [156, 90, 24, 62], name: 'Intercom' }],
    guest: [{ id: 'camera', r: [150, 92, 58, 60], name: 'Camera', on: s => s.act === 1 }, { id: 'screen', r: [248, 120, 58, 42], name: 'Screen', on: s => s.act === 1 }, { id: 'tapes', r: [308, 134, 44, 32], name: 'Tapes' }, { id: 'rail', r: [392, 80, 86, 100], name: 'Clothes rail' }],
    vanity: [{ id: 'jewel', r: [246, 132, 34, 26], name: 'Jewellery box', on: s => s.act === 2 && !s.keys.cellarLatch }, { id: 'lamp', r: [302, 130, 38, 82], name: 'Bedside table' }],
    bathroom: [{ id: 'cabinet', r: [280, 66, 34, 62], name: 'Cabinet', on: s => s.act === 1 || !s.e.pills }, { id: 'brushes', r: [232, 140, 28, 30], name: 'Toothbrushes' }]
  }, PAN = { dining: 300, lounge: 300, foyer: 290, guest: 215, vanity: 265, bathroom: 285 };
  const some = (l, r = Math.random) => l[r() * l.length | 0];
  G.EVENING = { NODES, KIND, SPOTS, START, IDLES };
  if (!G.talk || !G.SCRIPT1 || !G.SCRIPT2) return;
  G.evening = X => {
    const A = G.audio, T = G.state, S = () => T.S, E = () => T.S.eve, W = () => G['SCRIPT' + (S().act === 2 ? 2 : 1)], N = () => NODES[S().act === 2 ? 2 : 1], snd = (n, o) => A.play(n, o), rnd = (a, b) => a + Math.random() * (b - a);
    /* looking into something doesn't stop her walking about: whatever has the screen, her part of the clock goes on while live is set */
    let live = false, tok = 0, last = 0, voice = null, stash = null, face = 'idle'; const hooked = new WeakSet(), Y = Object.create(X, { scene: { value: s => { if (s && !hooked.has(s)) { hooked.add(s); const t = s.tick; s.tick = function (dt) { if (t) t.call(this, dt); if (live) move(dt, S().at.room); }; } X.scene(s); } } });
    const made = {}, part = n => made[n] || (made[n] = G[n](Y));
    /* ---------------------------------------------------------- what is kept, and going back to it */
    const blank = act => ({ v: 1, mode: 'sit', seat: 'table', due: START[act].slice(), cur: null, seen: {}, used: {}, tags: { bath: 0, window: 0, legs: 0, coat: 0, record: 0, wait: 0, knock: 0, honest: 0 }, m: { lies: [] }, k: {}, mess: {}, round: 0, n: 0, bore: 0, warmth: 0, sour: 0, dulls: 0, min: act === 1 ? 1180 : 1265, gap: 0, was: '', sat: true, her: { room: 'dining', x: AT.dining[1], z: AT.dining[0], st: 'table', why: '', plan: [], t: 0 }, cp: null });
    const good = e => { const o = v => v && typeof v === 'object' && !Array.isArray(v), n = v => typeof v === 'number' && isFinite(v), h = e && e.her; return o(e) && e.v === 1 && ['sit', 'free', 'meet', 'grab', 'dead'].includes(e.mode) && ['table', 'sofa'].includes(e.seat) && Array.isArray(e.due) && e.due.every(d => N()[d]) && o(e.seen) && o(e.used) && o(e.tags) && o(e.m) && Array.isArray(e.m.lies) && o(e.k) && o(e.mess) && ['round', 'n', 'bore', 'warmth', 'sour', 'dulls', 'min', 'gap'].every(k => n(e[k])) && o(h) && n(h.x) && n(h.z) && n(h.t) && Array.isArray(h.plan) && h.plan.every(p => o(p) && AT[p.to]) && (h.room === 'hall' || ROOMS.includes(h.room)); };
    const mark = () => { const s = S(), e = E(), c = JSON.parse(JSON.stringify(Object.assign({}, e, { cp: null }))); e.cp = { e: c, r: s.repulsion, f: min(s.fixation, 45), s: min(s.suspicion, 45), keys: Object.assign({}, s.keys), d: s.drinkDrugged }; };
    const restore = () => { const s = S(), c = s.eve.cp; if (!c || !good(c.e)) { s.eve = blank(s.act); s.eve.due = []; } else { s.eve = JSON.parse(JSON.stringify(c.e)); Object.assign(s, { repulsion: c.r, fixation: c.f, suspicion: c.s, drinkDrugged: !!c.d }); Object.assign(s.keys, c.keys); } s.phase = 'gameplay'; resit(); };
    const add = d => { const s = S(); for (const [k, f] of [['repulsion', 'rep'], ['fixation', 'fix'], ['suspicion', 'sus']]) if (d[f]) s[k] = clamp(s[k] + d[f], 0, 100); if (d.bore) E().bore += d.bore; };
    const env = () => { const s = S(), e = E(); return Object.assign({}, e, { fix: s.fixation, sus: s.suspicion, rep: s.repulsion }); }, holds = (f, ...a) => !f || !!f(E().m, E().k, env());
    /* ---------------------------------------------------------- the time, and the other things the words leave a gap for */
    const HOUR = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'], PAST = ['', 'five past ', 'ten past ', 'quarter past ', 'twenty past ', 'twenty-five past ', 'half past ', 'twenty-five to ', 'twenty to ', 'quarter to ', 'ten to ', 'five to '];
    const spoken = m => { const q = round(m / 5) % 144, f = q % 12, h = floor(q / 12) + (f > 6 ? 1 : 0); return PAST[f] + HOUR[h % 12]; }, digits = m => { m = floor(m); return ((floor(m / 60) + 11) % 12 + 1) + ':' + String(m % 60).padStart(2, '0'); }, span = s => s < 40 ? 'half a minute' : s < 75 ? 'a minute' : s < 105 ? 'a minute and a half' : ['two', 'three', 'four', 'five'][min(3, round(s / 60) - 2)] + ' minutes';
    const fill = s => s.replace(/\{(\w+)\}/g, (_, k) => { const e = E(); return k === 'clock' ? spoken(e.min) : k === 'time' ? digits(e.min) : k === 'later' ? spoken(e.min + 30) : k === 'gap' ? span(e.gap) : k === 'sis' ? e.m.sis || 'your sister' : ''; });
    /* ---------------------------------------------------------- saying things. A line: "face|hers", ">yours", "*what you see or think" */
    const place = n => n && n.p || (E().mode === 'meet' ? 'door' : E().seat);
    function line(s, where, choices, then) { if (typeof s === 'function') s = s(E().m, E().k, env()); const id = ++tok; if (!s) return then(-1); let who = 'her'; if (s[0] === '>' || s[0] === '*') { who = s[0] === '>' ? 'you' : ''; s = s.slice(1); } else { const c = s.indexOf('|'); if (c > 0) { face = s.slice(0, c); s = s.slice(c + 1); } } live = false; part('talk').show({ place: where, face, who, text: fill(s), choices: choices || [], room: S().at.room }, i => { if (id === tok) { tok++; then(i); } }); }
    const lines = (l, where, then) => { let i = 0; l = l || []; const on = () => i < l.length ? line(l[i++], where, null, on) : then(); on(); };
    /* the next of a set that hasn't been used, and round again when they all have */
    const turn = (key, l) => { const u = E().used, n = u[key] || 0; u[key] = n + 1; return l[n % l.length]; };
    /* one exchange: what is said, what you can say back, what that does, and what follows */
    function run(id, then) {
      const e = E(), n = N()[id], w = W().nodes[id], at = place(n); if (e.cur && e.cur.id === id && e.cur.pick) return after(id, e.cur.pick, then); e.cur = { id }; T.save();
      const say = w.say.slice(), end = say.pop(), ids = Object.keys(n.c).filter(c => holds(n.c[c].if)); if (n.fix || n.sus) add(n);
      lines(say, at, () => line(end, at, ids.map(c => fill(w[c][0])), i => pick(id, ids[clamp(i, 0, ids.length - 1)], at, then)));
    }
    function pick(id, c, at, then) {
      const e = E(), q = N()[id].c[c], o = typeof q === 'string' ? { k: q } : q, bad = o.trap && holds(o.trap), w = W().nodes[id], say = bad && w[c + '_caught'] || w[c].slice(1); const d = Object.assign({}, KIND[bad ? 'caught' : o.k]); for (const f of ['fix', 'sus', 'rep', 'bore']) if (o[f]) d[f] = (d[f] || 0) + o[f]; if (e.m.told === 'no' && d.fix > 0) d.fix = round(d.fix * 1.15); add(d);
      if (bad || o.k === 'lie') e.m.lies.push(id + '.' + c); if (o.k === 'charm' && !bad) e.warmth++; if (['rude', 'foul', 'panic'].includes(o.k)) { e.sour++; e.warmth = max(0, e.warmth - 1); } e.dulls = o.k === 'dull' ? e.dulls + 1 : 0; Object.assign(e.m, o.set); if (o.tag) e.tags[o.tag]++; e.cur = { id, pick: c, bad: !!bad }; T.save(); lines(say, at, () => after(id, c, then));
    }
    function after(id, c, then) {
      const e = E(), q = N()[id].c[c], o = typeof q === 'string' ? {} : q, go = e.cur && e.cur.bad && o.trapgo || o.go; e.cur = null; e.seen[id] = 1; e.min += 1.4; if (e.due[0] === id) e.due.shift(); if (!go) return then(); if (go[0] === '>') { e.due.unshift(go.slice(1)); return then(); } return ({ sofa() { e.seat = 'sofa'; S().at.room = 'lounge'; e.mode = 'sit'; snd('step'); snd('cloth', { at: .4 }); then(); }, let: leaveOff, sitdown, table: () => back(), keyback() { S().keys.study = false; back(); }, emptied, counter, drink: () => drink(o.max), insist: () => S().fixation < 70 ? drink(101) : swallow(), pour: swallow, wasted() { e.served = false; snd('glass', { gain: 1.2 }); then(); }, asleep, taken, toast: () => toast(), mirror: mirror })[go](o);
    }
    /* ---------------------------------------------------------- at the table */
    const sitting = () => { const e = E(), s = S(); e.mode = 'sit'; e.sat = true; s.at.room = e.seat === 'sofa' ? 'lounge' : 'dining'; Object.assign(e.her, { room: s.at.room, st: 'table', plan: [], why: '' }); live = false; voice = null; A.muffle(2200); A.sub(0, .6); };
    function sit() { const e = E(); sitting(); e.n = 0; e.bore = 0; e.offered = false; e.cur = null; mark(); T.save(); next(); }
    /* where a reload, or a death, puts you: the same chair, with the same thing about to be said */
    function resit() { sitting(); T.save(); next(); }
    function next() {
      const s = S(), e = E(), t = N(); if (s.fixation >= 100) return toast(); if (!e.due.length) {
        const sweet = e.warmth > e.sour, w = s.fixation >= 78 ? 2 : s.fixation >= 52 ? 1 : 0; if (w > (e.warned || 0)) { e.warned = w; T.save(); return lines(W().warn[(sweet ? 'sweet' : 'sour') + w], e.seat, next); } if (s.fixation < 35) e.warned = 0;
        if (s.suspicion >= 66 && !e.searched) { e.searched = true; e.due.push('pockets'); } else if (s.suspicion < 40) e.searched = false;
        if (!e.due.length && e.min >= 1320 && !e.seen.late) e.due.push('late'); if (!e.due.length && e.dulls > 6 && !e.seen.onpurpose) e.due.push('onpurpose');
        if (!e.due.length && e.pills && !e.served && !s.drinkDrugged && !e.offered && e.n > 0) { e.offered = true; e.due.push('offer'); }
        if (!e.due.length && e.n >= (e.round ? 3 : 1) && e.bore >= clamp(64 - s.repulsion * .25, 40, 64)) return leave(); if (!e.due.length) e.due.push(topic()); }
      const id = e.due[0]; if (t[id].if && !e.cur && !holds(t[id].if)) { e.due.shift(); return next(); } run(id, () => { e.n++; next(); });
    }
    /* what she brings up next. The ones that matter sooner, and nothing twice until there is nothing else */
    function topic() { const e = E(), t = N(); let l = Object.keys(t).filter(i => !t[i].sub && !e.seen[i] && W().nodes[i] && holds(t[i].if)); if (!l.length) return IDLES[(e.used.idle = (e.used.idle || 0) + 1) % IDLES.length]; let sum = 0; for (const i of l) sum += t[i].w || 1; let v = Math.random() * sum; for (const i of l) if ((v -= t[i].w || 1) <= 0) return i; return l[l.length - 1]; }
    /* she gets up. What she says she is going to do is what she does */
    function leave() {
      const s = S(), e = E(), dull = s.repulsion, short = clamp(1 - s.fixation / 330 - s.suspicion / 280, .45, 1); let plan, say;
      if (s.act === 1) { let to = e.round ? ['vanity', 'guest', 'bathroom', 'vanity', 'guest', 'lounge'][(e.round - 1) % 6] : 'guest'; if (to === 'lounge' && (!s.keys.foyer || e.seat === 'sofa')) to = 'bathroom'; /* she needs the key you have. The first time, something else comes up */ if (to === 'guest' && s.keys.study && !e.spared) { e.spared = true; to = 'bathroom'; } say = to; const stay = (to === 'guest' ? 30 : 34) * short + dull * .3; plan = to === 'guest' ? [{ to: 'breaker', stay: 1.8 }, { to, stay }, { to: 'breaker', stay: 1.2 }] : [{ to, stay }]; }
      else { const stay = () => (9 + dull * .07 + rnd(0, 4)) * short; if (!e.ring) { say = 'guest'; plan = [{ to: 'foyer', stay: 2.2, ring: 1 }, { to: 'guest', stay: 15 * short + 5 }, { to: 'lounge', stay: stay() }]; } else { const r = [['vanity', 'guest', 'lounge'], ['lounge', 'bathroom', 'guest'], ['guest', 'vanity', 'foyer', 'lounge'], ['bathroom', 'lounge', 'vanity'], ['lounge', 'guest', 'bathroom', 'vanity']][(e.round - 1) % 5].filter(x => !(x === 'lounge' && e.seat === 'sofa')); say = r[0]; plan = r.map(to => ({ to, stay: to === 'foyer' ? 3 : stay() })); } }
      const l = turn('leave.' + say, W().leave[say]); e.plan = plan; lines(l, e.seat, () => { live = false; snd('chair', { gain: .8 }); const id = ++tok; part('talk').leave(() => { if (id === tok) away(plan); }); });
    }
    function away(plan) { const e = E(), h = e.her, from = e.seat === 'sofa' ? 'lounge' : 'dining'; e.mode = 'free'; e.round++; e.gap = 0; e.up = 0; e.sat = true; e.permit = false; e.warnedUp = false; e.min += 2; e.was = ''; Object.assign(h, { room: 'hall', z: AT[from][0], x: AT[from][1], st: 'walk', why: 'job', plan, t: 0, cool: 0, walked: 0, foot: 0, late: false }); snd('door', { gain: .7 }); S().at.room = from; T.save(); live = false; X.room(); X.pan = PAN[from] - X.W / 2; X.changed(); }
    /* ---------------------------------------------------------- where she is. Real places, at a walk */
    const inHall = r => r === 'hall' || r === 'foyer', camera = () => S().act === 1 && !S().cameraDisabled && E().seat === 'table', zOf = r => r === 'hall' ? X.cam.z : AT[r][0];
    /* how near she is to you, 0 to 1 */ const close = () => { const e = E(), h = e.her; if (e.mode !== 'free' || h.st === 'asleep') return 0; const r = S().at.room; return clamp(1 - abs(h.z - zOf(r)) / 5) * (h.room === r ? 1 : h.room === 'hall' ? .9 : .4); };
    function noise(n, o = {}, z = E().her.z) { const r = S().at.room, d = abs(z - zOf(r)), open = r === 'hall' && E().her.room === 'hall' || r === 'foyer' && E().her.room === 'hall', k = clamp(1.15 - d / 9, .16, 1) * (open ? 1 : .75); snd(n, { gain: (o.gain || 1) * k, lp: open ? 1500 : max(420, 1000 - d * 70), pan: r === 'hall' ? clamp((X.cam.z - z) * .15 * sin(X.cam.yaw), -.6, .6) : 0, at: o.at || 0, rate: o.rate }); }
    const call = k => { const l = W().call[k]; voice = { s: fill(turn('call.' + k, l)), t: 0 }; noise('murmur', { gain: 1.5, rate: 1.15 }); X.say(voice.s); };
    const saw = () => { const e = E(), h = e.her; for (const k in e.mess) { if (e.mess[k] !== 1) continue; const p = TIDY[k], z = AT[p][0]; if (h.room === p || h.room === 'hall' && ['lounge', 'breaker', 'foyer'].includes(p) && abs(h.z - z) < .35) e.mess[k] = 2; } };
    /* the rooms in the order she would look in them. The one you went into first, if she saw */
    const search = r => { const s = S(), h = E().her, l = ['lounge', 'bathroom', 'guest', 'vanity'].filter(x => !(x === 'guest' && !s.keys.study) && !(x === 'vanity' && !s.keys.vanity)).sort((a, b) => abs(AT[a][0] - h.z) - abs(AT[b][0] - h.z)); if (E().permit) l.sort((a, b) => (b === 'bathroom') - (a === 'bathroom')); return (r && r !== 'hall' && r !== 'foyer' ? [r].concat(l.filter(x => x !== r)) : l).map(to => ({ to, stay: 1.2 })); };
    function move(dt, where) {
      const s = S(), e = E(), h = e.her; if (e.mode !== 'free' || h.st === 'asleep') return; const me = where, home = e.seat === 'sofa' ? 'lounge' : 'dining'; h.t -= dt; if (h.cool > 0) h.cool -= dt; saw(); if (!e.sat) { e.up += dt; e.gap = e.up; }
      /* the picture of your chair, on her phone or in there with her. It takes her a while to look */
      if (camera() && h.why === 'job' && !e.sat && !e.permit) { const lim = ((h.room === 'guest' ? 17 : 27) + s.repulsion * .13 + (e.round === 1 ? 12 : 0)) * clamp(1 - s.fixation / 330 - s.suspicion / 400, .55, 1); if (!e.warnedUp && e.up > lim) { e.warnedUp = true; noise('buzz', { gain: .9 }); call('up'); h.late = true; h.why = 'back'; if (h.st !== 'walk') { h.st = 'in'; h.t = 2.2; h.plan = [h.plan[0] || { to: home, stay: 0 }, { to: home, stay: 0 }]; } else h.plan = [{ to: home, stay: 0 }]; } }
      /* the two of you in the hall. She only notices, going somewhere, if you are right there; coming back, she can see all the way down it */
      if (h.room === 'hall' && inHall(me) && !(h.cool > 0) && h.st !== 'door') { const d = abs(h.z - (me === 'foyer' ? .95 : X.cam.z)); if (h.why === 'job' ? d < 1.3 && me === 'hall' : d < (me === 'foyer' ? 1.0 : 1.45)) return meet(h.why === 'job' ? 'job' : me); if (h.why !== 'job') { h.chase = 1; } }
      const p = h.plan[0];
      if (h.st === 'in') { if (h.room === me && me !== home) return meet(me); if (h.t > 0) return; const from = h.room; if (h.why === 'job') { e.was = from; } if (p && p.ring) e.ring = 1; h.plan.shift(); if (!h.plan.length) { if (h.why === 'job') { h.why = 'back'; h.plan = [{ to: home, stay: 0 }]; } else if (h.why === 'wait') { h.why = 'seek'; h.plan = search(); } else { /* she has looked everywhere she can: back round to the table, and out again */ h.why = 'back'; h.plan = [{ to: home, stay: 0 }]; } } if (from !== 'hall' && from !== 'foyer' && from !== 'breaker') noise('door', { gain: .9 }); if (from !== 'hall') { h.room = 'hall'; h.z = AT[from][0]; h.x = AT[from][1]; } h.st = 'walk'; return; }
      if (h.st === 'door') { /* outside the one you are in. The steps stop, the light goes, the handle turns */ if (h.t < 1.1 && !h.did) { h.did = 1; snd('rattle', { gain: .7, lp: 900 }); } if (me === 'hall') { h.st = 'walk'; h.cool = 0; h.why = h.why === 'job' ? 'seek' : h.why; return meet('hall'); } if (h.t > 0) return; const r = p.to; if (me === r) { h.room = r; h.st = 'enter'; h.t = .9; noise('door', { gain: 1 }); snd('step', { gain: 1, at: .35 }); return; } h.st = 'walk'; return; }
      if (h.st === 'enter') { if (me !== h.room) { h.room = 'hall'; h.st = 'walk'; return; } if (h.t > 0) return; return meet(me); }
      if (h.st !== 'walk' || !p) { h.st = 'walk'; if (!p) h.plan = [{ to: home, stay: 0 }]; return; }
      const chase = h.chase && inHall(me) && h.why !== 'job'; if (!chase) h.chase = 0; const tz = chase ? (me === 'foyer' ? .95 : X.cam.z) : AT[p.to][0], tx = chase ? X.cam.x * .5 : p.to === 'foyer' ? 0 : AT[p.to][1], v = (h.why === 'job' ? .95 : h.run ? 1.9 : 1.15 + s.fixation * .004) * dt, dz = tz - h.z; h.z += clamp(dz, -v, v); const mid = abs(dz) > .8 ? .06 * sin(h.walked * 4) : tx; h.x += clamp(mid - h.x, -v * .6, v * .6); h.walked += min(v, abs(dz)); if (floor(h.walked / .68) !== h.foot) { h.foot = floor(h.walked / .68); noise('step', { gain: 1.25 }); if (Math.random() < .12) noise('board', { gain: .7 }); } if (abs(tz - h.z) > .04 || chase) return;
      /* she is there */
      const to = p.to; if (to === home && h.why !== 'job') { if (me === home) return arrive(); h.room = home; h.st = 'in'; h.t = 2.4; h.why = 'seek'; h.plan = [p].concat(search()); noise('door', { gain: .6 }); if (!inHall(me) || me === 'hall') call('seek'); return; }
      if (to === 'breaker') { h.st = 'in'; h.t = p.stay; noise('click', { gain: 1.1 }); if (s.act === 1 && s.keys.study && h.plan[1] && h.plan[1].to === 'guest') { /* it isn't on its hook */ e.due.push('key'); h.why = 'back'; h.plan = [p, { to: home, stay: 0 }]; } return; }
      if (to === me && to !== 'foyer') { h.st = 'door'; h.did = 0; h.t = h.why === 'job' ? 3 : 2.4; noise('board', { gain: .8 }); return; }
      if (to === 'foyer') { if (me === 'foyer') return meet('foyer'); h.st = 'in'; h.t = p.stay; if (p.ring) noise('clink', { gain: 1.6 }); return; }
      h.room = to; h.st = 'in'; h.t = p.stay; noise('latch', { gain: .9 }); noise('door', { gain: .9, at: .1 }); if (e.mess[Object.keys(TIDY).find(k => TIDY[k] === to)] === 1) saw();
    }
    /* she comes back to the table, and you are there */
    function arrive() { const e = E(), s = S(), h = e.her, left = e.up > 5; e.gap = e.up; if (e.permit) { e.permit = false; add({ sus: -4 }); } else if (left && s.act === 1 && camera()) e.due.push('up'); else if (!left) add({ sus: -7, fix: -2 }); const quiet = !e.due.includes('up'); for (const k in e.mess) { if (e.mess[k] !== 2) continue; if (N()[k]) e.due.push(k); delete e.mess[k]; } h.st = 'table'; live = false; e.mode = 'sit'; e.greet = quiet; const id = ++tok; T.save(); part('talk').arrive(() => { if (id !== tok) return; if (e.greet) { e.greet = false; return lines(turn('stayed', W().stayed), e.seat, sit); } sit(); }); }
    /* sitting down again. There is nothing to wait for: she comes when she comes, and this is that */
    function settle() { const e = E(), room = S().at.room; e.sat = true; snd('chair', { gain: .7 }); for (let i = 0; i < 4000 && e.mode === 'free'; i++) move(.1, room); }
    /* walked back to your chair */
    function back() { const e = E(); e.seat = 'table'; e.mode = 'sit'; e.permit = false; e.gap = e.up; for (const k in e.mess) { if (e.mess[k] === 2 && N()[k]) e.due.push(k); if (e.mess[k] === 2) delete e.mess[k]; } S().at.room = 'dining'; T.save(); snd('step'); snd('step', { at: .5 }); lines(turn('again', W().again), 'table', sit); }
    /* she lets you go and waits, or carries on with what she was doing */
    function leaveOff() { const e = E(), h = e.her; e.permit = true; e.asked2 = 1; e.m.bathAsked = 1; if (e.mode === 'sit') { away([]); e.sat = false; Object.assign(h, { room: 'dining', st: 'in', why: 'wait', t: 38, plan: [{ to: 'dining', stay: 0 }], cool: 0 }); Object.assign(S().at, { room: 'hall', x: -.1, z: 2.75, yaw: 0 }); e.mode = 'free'; T.save(); return X.go('hall'); } e.mode = 'free'; h.st = 'walk'; h.cool = 7; h.why = 'job'; T.save(); X.go('hall'); }
    function sitdown() { const e = E(), h = e.her; e.mode = 'free'; e.sat = true; e.up = 0; h.st = 'walk'; h.why = 'job'; h.cool = 2; S().at.room = e.seat === 'sofa' ? 'lounge' : 'dining'; T.save(); X.room(); }
    /* she has found you. room: where, or 'job', in the hall with something else to do */
    function meet(room) {
      const e = E(), s = S(), h = e.her; live = false; tok++; voice = null; e.mode = 'meet'; A.muffle(2200); A.bed(1, .5); if (s.at.room === 'hall') X.keep(); if (h.why !== 'job' || room !== 'job') { e.permitted = e.permit && room === 'bathroom'; if (e.permit && room !== 'bathroom') { add({ sus: 8 }); e.m.lies.push('permit.' + room); } }
      let id; if (e.locking) { e.locking = false; e.tries = (e.tries || 0) + 1; id = e.tries > 1 ? 'm_lock2' : 'm_lock1'; } else if (room === 'vanity' && (e.caughtV || s.suspicion >= 70)) return mirror(); else { const l = Object.keys(N()).filter(k => k.startsWith('m_' + room)); id = turn('m.' + room, l); if (room === 'bathroom' && l.length > 1) id = e.mess.cabinet ? l[1] : l[0]; } if (room === 'vanity') e.caughtV = 1;
      add({ sus: room === 'job' || e.permitted ? 0 : room === 'dining' ? 2 : 7 }); snd('breath', { gain: .5 }); e.cur = null; e.due.unshift(id); T.save(); run(id, () => back());
    }
    /* ---------------------------------------------------------- what can go wrong */
    const died = kind => { const e = E(); e.mode = 'dead'; e.dead = kind; tok++; live = false; T.save(); X.died(kind, restore); };
    function toast() { const e = E(); e.cur = null; const l = W().toast[e.warmth > e.sour ? 'sweet' : 'sour']; e.ending = 'toast'; lines(l, e.mode === 'meet' ? 'door' : e.seat, () => died('toast')); }
    function mirror() { E().mode = 'meet'; snd('slam', { gain: .7, lp: 900 }); snd('bolt', { gain: 1, at: .5 }); lines(W().mirror, 'door', () => { snd('hiss', { gain: 1.1 }); died('mirror'); }); }
    function swallow() { lines(W().pour, 'table', () => died('pour')); }
    /* she goes through your pockets. What was hers goes back where it was */
    function emptied() { const s = S(), e = E(); if (s.act === 1) { s.keys.foyer = s.keys.study = false; } else { s.keys.vanity = s.keys.cellarLatch = false; if (!e.served) e.pills = false; } snd('clink'); T.save(); next(); }
    /* ---------------------------------------------------------- the glass */
    function counter() { const e = E(), s = S(); live = false; tok++; const id = tok; T.save(); part('dose').open({ act: 2, watch: clamp(.3 + s.suspicion / 150 + s.fixation / 300) }, r => { if (id !== tok) return; tok++; r = r || {}; if (r.ok === false) return lines(W().botched, 'counter', () => died('pour')); e.served = true; e.due = e.due.filter(d => d !== 'offer'); if (r.spilt) { add({ sus: 10 }); e.due.push('spilt'); } e.due.push('serve'); T.save(); next(); }); }
    function drink(most) { const s = S(), e = E(); if (s.suspicion < most) { s.drinkDrugged = true; e.pills = false; e.due = ['drank', 'drowsy', 'liedown']; snd('glass', { gain: .8 }); } else e.due.unshift('swap'); T.save(); next(); }
    /* on the sofa, with her eyes shut */
    function asleep() { const e = E(); e.due = []; e.cur = null; e.mode = 'free'; e.sat = false; e.seat = 'table'; e.mess = {}; Object.assign(e.her, { room: 'lounge', st: 'asleep', why: '', plan: [], z: AT.lounge[0], x: AT.lounge[1] }); S().at.room = 'dining'; mark(); T.save(); live = false; const id = ++tok; part('talk').leave(() => { if (id === tok) { X.room(); X.pan = PAN.dining - X.W / 2; } }); }
    /* she has the small key off you. It goes back in the box */
    function taken() { const e = E(); S().keys.cellarLatch = false; snd('clink'); if (e.tries > 1 || e.m.told === 'no') e.due.push('lastdrink'); back(); }
    /* ---------------------------------------------------------- having a look round */
    /* one plain thing you see or think, and then back to where you were */
    const see = (id, then) => { const from = S().at.room; if (X.mode === 'hall') X.keep(); live = false; T.save(); lines(W().see[id], 'door', then || (() => from === 'hall' ? X.go('hall') : X.room())); };
    const look = (id, o, done) => { if (X.mode === 'hall') X.keep(); const n = ++tok, room = S().at.room; live = true; E().sat = false; part('look').open(id, Object.assign({ act: S().act, near: close, keys: Object.assign({}, S().keys) }, o), r => { if (n !== tok) return; tok++; live = false; r = r || {}; if (r.tidy === false) E().mess[id] = 1; const got = Array.isArray(r.took) ? r.took.length > 0 : !!r.took; done(got, r); T.save(); }); }, quit = () => S().at.room === 'hall' ? X.go('hall') : X.room();
    function open(id) {
      const s = S(), e = E(), k = e.k, room = s.at.room, slept = e.her.st === 'asleep'; if (id !== 'sit') e.sat = false;
      if (id === 'sit') return settle(); if (id === 'hole') { const was = k.hole; k.hole = 1; return see(was ? 'hole2' : 'hole'); }
      if (id === 'bag') return look('bag', {}, got => { k.bag = 1; if (got) s.keys.foyer = true; see(got ? 'bag1' : 'bag0'); });
      if (id === 'dish') { if (s.act === 2 && e.ring && !s.keys.vanity) return look('dish', {}, got => { if (got) s.keys.vanity = true; see(got ? 'dish1' : 'dish0'); }); return see(s.act === 2 ? 'dishEmpty' : 'dish'); }
      if (id === 'coat') return look('coat', {}, () => { const c = k.coats; k.coats = 1; see(c ? 'coat2' : 'coat'); }); if (id === 'tapes') { k.tapes = 1; return see('tapes'); } if (id === 'brushes') { k.brushes = 1; return see('brushes'); }
      if (id === 'cabinet') { if (s.act === 1) { k.pills = 1; return see('cabinet'); } return look('cabinet', {}, got => { if (got) e.pills = true; see(got ? 'pills1' : 'pills0'); }); }
      if (id === 'jewel') return look('jewel', {}, got => { if (got) s.keys.cellarLatch = true; see(got ? 'jewel1' : 'jewel0'); });
      if (id === 'camera') { if (!s.keys.foyer) return see('early'); if (!k.small) return see('early2'); live = false; e.sat = false; const n = ++tok; T.save(); return part('lens').open({}, r => { if (n !== tok) return; tok++; r = r || {}; s.cameraDisabled = true; stash = { m: e.m, k: e.k, tags: e.tags, warmth: min(e.warmth, 2), min: max(1250, e.min + 6), r: s.repulsion * .5, f: s.fixation * .45, s: clamp(8 + (r.mistakes || 0) * 6 + (r.noise || 0) * 6, 0, 40) }; e.next = stash; T.save(); X.act(2); }); }
      if (id === 'door') {
        if (s.act === 1) return look('lock', { top: s.keys.foyer, small: false }, () => { k.door = 1; const was = k.small; if (s.keys.foyer) k.small = 1; see(s.keys.foyer ? was ? 'door2' : 'door1' : 'door0'); });
        if (!s.keys.cellarLatch) return see(slept ? 'door3' : 'door2'); if (slept) return look('lock', { top: true, small: true, asleep: true }, (got, r) => { if (r.open === false) return quit(); e.mode = 'grab'; T.save(); grab(); });
        /* awake, and four bolts to draw. He knows. If you go on she is there before the last one */
        if (!e.loud) { e.loud = 1; return see('loud'); } e.locking = true; Object.assign(e.her, { why: 'seek', run: 1, chase: 1 }); if (e.her.st === 'in' || e.her.st === 'table') { e.her.st = 'in'; e.her.t = 5; e.her.plan = [e.her.plan[0] || { to: 'foyer', stay: 0 }, { to: 'foyer', stay: 1 }]; } else e.her.plan = [{ to: 'foyer', stay: 1 }]; return look('lock', { top: true, small: true, awake: true }, () => { e.her.run = 0; meet('foyer'); });
      }
      return see(id === 'counter' && s.act === 2 && e.pills ? 'counter2' : id);
    }
    const grab = () => { const n = ++tok; live = false; part('grab').open({}, () => { if (n === tok) X.act(3); }); };
    /* ---------------------------------------------------------- what the engine asks for */
    function start(act) { const s = S(), was = act === 2 && (stash || s.eve && s.eve.next); stash = null; s.eve = blank(act); if (was) { const e = s.eve; Object.assign(e.m, was.m); Object.assign(e.k, was.k); Object.assign(e.tags, was.tags); e.warmth = was.warmth; e.min = was.min; Object.assign(s, { repulsion: was.r, fixation: was.f, suspicion: was.s }); } else if (act === 2) s.suspicion = 10; tok++; sit(); }
    function resume() {
      const s = S(); tok++; live = false; voice = null; if (!good(s.eve)) { s.eve = blank(s.act); if (s.keys.foyer || s.act === 2) s.eve.due = []; } const e = s.eve; if (e.mode === 'dead') return restore(); if (e.mode === 'grab') return grab(); if (e.mode === 'sit') return resit(); if (e.mode === 'meet') { if (!e.due.length || !e.due[0].startsWith('m_')) return back(); return run(e.due[0], () => back()); }
      e.locking = false; const r = s.at.room; if (r === 'guest' && !s.keys.study || r === 'vanity' && !s.keys.vanity) s.at.room = 'dining'; X.go(s.at.room);
    }
    /* a door you can't go through, or she is on the other side of */
    function enter(room) {
      const s = S(), e = E(), h = e.her, k = e.k, shut = room === 'guest' ? !s.keys.study : room === 'vanity' ? !s.keys.vanity : false, in_ = h.room === room && h.st !== 'asleep';
      if (h.st === 'asleep') { if (room === 'lounge') { see('asleep'); return false; } } else if (in_ && ['guest', 'vanity', 'bathroom'].includes(room)) { X.keep(); if (room === 'guest') k.hum = 1; snd('latch', { gain: .4, lp: 800 }); lines(turn('hear.' + room, W().hear[room]), 'door', () => X.go('hall')); return false; }
      if (shut) { snd('rattle', { gain: 1 }); if (room === 'guest') { snd('reel', { gain: .9, at: .4 }); const was = k.hum; k.hum = 1; see(was ? 'guest2' : 'guest'); } else see('vanity'); return false; }
    }
    /* you are in a room, or out in the hall */
    function at(room) { const e = E(), h = e.her; if (e.mode !== 'free' || h.st === 'asleep') return; const home = e.seat === 'sofa' ? 'lounge' : 'dining'; if (room !== home) e.sat = false; if (room === 'hall') { if (h.st === 'door') { h.why = h.why === 'job' ? 'seek' : h.why; meet('hall'); } return; } if (h.room === room) { if (h.why === 'wait') return arrive(); if (room === home && h.why !== 'job') return meet('dining'); return meet(room); } if (h.room === 'hall' && h.chase && h.why !== 'job') { h.chase = 0; h.plan = room === home ? [{ to: home, stay: 0 }] : room === 'foyer' ? h.plan : [{ to: room, stay: 0 }]; h.st = 'walk'; } }
    function tick(dt, me) { const e = E(); if (voice && (voice.t += dt) > 3.4) voice = null; if (e.mode !== 'free') return resume(); e.min += dt / 34; last += dt; if (last > 4) { last = 0; me.where === 'hall' ? X.keep() : T.save(); } const h = e.her; move(dt, me.where); if (E() !== e || e.mode !== 'free') return; if (h.st === 'asleep') { if (Math.random() < dt / 14) noise('cloth', { gain: .8 }); return; }
      /* what is behind the spare room door, if you stand by it */
      if (me.where === 'hall' && S().act === 1) { const d = abs(X.cam.z - AT.guest[0]); hum -= dt; if (hum < 0) { hum = 1.7; if (d < 1.9) snd('reel', { gain: .8 * (1 - d / 2.2), lp: 700, pan: .3 }); } } A.sub(h.st === 'door' && h.room === 'hall' ? .6 : close() > .7 && h.why !== 'job' ? .3 : 0, .4); }
    let hum = 0;
    const doors = () => { const e = E(), h = e.her || {}, s = S(), i = r => h.room === r; return { dining: { open: .3, lit: .8 }, lounge: { open: .55, lit: .7 }, guest: { open: 0, lit: s.act === 1 ? (i('guest') ? .95 : .45) : i('guest') ? .7 : 0 }, vanity: { open: 0, lit: i('vanity') ? .7 : 0 }, bathroom: { open: i('bathroom') ? 0 : .2, lit: .6 } }; };
    const them = () => { const e = E(), h = e.her; if (!h || e.mode === 'sit' || h.room !== 'hall') return []; return [{ f: 'vera', x: h.x + (h.st === 'walk' ? .02 * sin(h.walked * 4.6) : 0), z: h.z, lo: 514 + (h.st === 'walk' ? 5 * abs(sin(h.walked * 4.6)) : 0), ppm: 292, dim: .92 }]; };
    const near = id => { const s = S(), e = E(); if (e.mode !== 'free') return null; if (id === 'breaker' && s.act === 1 && !s.keys.study) return { label: 'Breaker panel', run: () => { const h = e.her, there = !(h.room === 'guest' || h.why === 'job' && h.plan.some(p => p.to === 'guest') && h.st !== 'walk'); look('panel', { key: there }, got => { if (got && there) { s.keys.study = true; e.spared = false; } see(got && there ? 'panel1' : there ? 'panel0' : 'panel2'); }); } }; return null; };
    /* ---------------------------------------------------------- the room you are in */
    const spots = () => { const s = S(), c = { act: s.act, e: E(), keys: s.keys, asleep: E().her && E().her.st === 'asleep' }; return (SPOTS[s.at.room] || []).filter(q => !q.on || q.on(c)); };
    function figure(f, cx, y0, k) { const { buf, W: w, H } = X, tab = G.FINE, x0 = cx - f.w * k / 2, n = k < .34 ? 3 : k < .8 ? 2 : 1; for (let y = max(0, Math.ceil(y0)); y < min(H, y0 + f.h * k); y++) for (let x = max(0, Math.ceil(x0)); x < min(w, x0 + f.w * k); x++) { let l = 0, c = 0, r = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (x - x0 + (i + .5) / n) / k | 0, v = (y - y0 + (j + .5) / n) / k | 0; if (u < 0 || u >= f.w || v < 0 || v >= f.h) continue; const p = f.d[v * f.w + u]; if (p === 255) continue; c++; l += p >> 3; r = p & 7; } if (c * 2 < n * n) continue; buf[y * w + x] = tab[(r * 64 + (clamp(l / c * 2.032 * .95, 0, 63) | 0)) * 64 + ((y & 7) << 3) + (x & 7)]; } }
    const dot = (x, y, c) => { const { buf, W: w, H } = X; x |= 0; y |= 0; if (x >= 0 && x < w && y >= 0 && y < H) buf[y * w + x] = c; };
    /* what she calls out, over the bottom of whatever you are looking at */
    function over(y1) { if (!voice || !voice.s) return; const w = X.width(voice.s) + 14, x = (X.W - w) >> 1, y = y1 - 24; X.rect(x, y, w, 16, 0); X.text(voice.s, x + 7, y + 4, 1); }
    function room(ox, oy, sel) {
      const e = E(), h = e.her || {}, r = S().at.room, t = X.now(), w = X.W; X.pic(X.picOf(r), ox, oy); if (h.room === r && h.st === 'enter') { const [px, py, pz, yaw, f, hz] = CAM[r], [x, z] = STAND[r], a = x - px, b = z - pz, d = a * sin(yaw) + b * cos(yaw), q = f / d / 292; figure(G.fig('vera'), ox + 320 + (a * cos(yaw) - b * sin(yaw)) * f / d, oy + hz + py * f / d - 514 * q, q); }
      for (const s of spots()) { const [x, y, sw, sh] = s.r, cx = ox + x + sw / 2, cy = oy + y + sh / 2, on = s === sel, k = s.id === 'sit' ? .16 : .3; X.fx.lift(ox + x - 12, oy + y - 12, ox + x + sw + 12, oy + y + sh + 12, (a, b) => (k * (.75 + .35 * sin(t * 2.2)) + (on ? .3 : 0)) * clamp(1.5 - 1.5 * max(abs(a - cx) / (sw / 2 + 12), abs(b - cy) / (sh / 2 + 12)) ** 3)); if (on) for (const [a, b, u, v] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) { const qx = clamp(ox + x + a * sw, 2, w - 3), qy = clamp(oy + y + b * sh, oy + 2, oy + 267); for (let i = 0; i < 7; i++) { dot(qx + u * i, qy, 1); dot(qx, qy + v * i, 1); } } }
      /* she is outside this door: the light from under it goes */ if (h.st === 'door' && h.plan[0] && h.plan[0].to === r) { const u = clamp((3 - h.t) / 1.6); X.fx.shade(0, 0, w, X.H, (a, b) => u * 1.2 * clamp(1.15 - 3.2 * min(a, w - a) / w) + u * .25); } over(oy + 270);
    }
    return { start, resume, spots, open, room, enter, at, tick, doors, them, look: r => (PAN[r] || 320) - X.W / 2, near, over, close, get live() { return live; }, get her() { return E().her; } };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
