# BAD WINTER: build contract

A single-file HTML5 visual novel. Two people, one rotting apartment, one bad winter. MARA is getting
worse. NARRATOR ("I") lives with her. What is wrong with her and what they are to each other is never named.
Look: *Milk inside a bag of milk*, *FAITH*, *World of Horror*: lo-fi 1-bit-ish pixel art, dithering,
black that swallows most of the frame, a few things picked out hard in bone, purple like a bruise, red used
rarely so it hurts. Lived-in, specific, ugly, sad. Never gothic, never cartoon-spooky, no skulls/ghosts/gore.

Each module is a plain script in `src/`, wrapped in an IIFE, that hangs itself on the global `BW`
(`(function(){const BW=globalThis.BW; ... })();`). No imports, no DOM, no external assets, no Math.random or
Date in art (use BW.hash / BW.rng(seed)). No TODOs, no placeholders. **Only create/edit the file(s) you own.**
`src/gfx.js` is shared and read-only. READ IT FIRST: it is the whole drawing API.

## Rendering model (src/gfx.js)
- Logical screen 480x270. Six colours only: 0 black, 1 bone, 2 plum #3b1e4a, 3 violet #592e6e, 4 dried red, 5 red.
- You paint into a `Surface` with paints: `BW.T(tone, ramp)` (tone 0..1, dithered along the ramp, affected by
  light) or `BW.C(index)` (hard pixel, ignores light: outlines, glints, emissive things).
  Any shape call takes a function `(x,y)=>paint` so textures are easy (wood grain, tiles, wallpaper, noise).
- Ramps in `BW.R`: P purple, R red, B bone/plum, K stark, V bruise, X blood, M meat, S skin, F raw skin, L lit purple, D deep.
- `glow`, `tones`, `stain` modify what is already painted. `Light` multiplies tone per pixel.
- Tone tips: large areas should sit ON a flat tone (0, 1/3, 2/3, 1 for a 4-stop ramp) with dither only at
  transitions; a whole frame of 50% checkerboard reads as mush. Big black masses are good. Clean 1px hard black
  or bone outlines/edge-highlights make objects read. Detail = recognisable objects with their own shapes, wear,
  labels, cords, screws, crumbs; not noise.

## Preview (use it constantly, then LOOK at the PNG with the Read tool and fix what looks bad)
`node tools/shot.js` prints usage. e.g. `node tools/shot.js room kitchen 0,3 --spots --out=/abs/path.png`,
`node tools/shot.js prop mug 0,3 --scale=4`, `node tools/shot.js mara --expr=neutral,glare --scale=3`.
Iterate at least 4-6 times on real renders. Judge honestly: would a pixel artist ship it? Can a stranger name every
object in it? If not, redraw.

## Rooms: `src/room_<name>.js`
```js
BW.rooms.kitchen = {
  name: 'KITCHEN',
  maraX: 340,                         // centre x where Mara's 200px-wide bust is drawn (she covers ~240..440, y 6..206)
  spots: { toaster: [x,y,w,h], ... }, // exact names below; min 24x24; rects match the drawn object; must not overlap much
  paint(s, decay) {},                 // full 480x270, no transparent holes (tool prints "holes")
  animate(s, decay, t) {},            // t = seconds; draws small moving things over a fresh copy each frame. <3ms. loopable
  light(L, decay) {}                  // sets ambient + point/poly lights on the lightmap
};
```
- The dialogue box covers y >= ~196 across the full width (up to y >= ~165 when there are choices): put floor and
  foreground there but nothing important; all spots must sit inside y 4..185. 
- Mara's bust hides x 240..440 when she is present, so the room's signature objects belong at x 0..240 (and slivers
  at 440..480); but she is often absent, so x 240..480 must still be fully drawn and may hold some spots.
- One-point or flat-on "stage" perspective, furniture to human scale, eye level around y 105.
- Decay is the point: 0 = shabby but functional, 1 = neglected (clutter, first damp, wallpaper seams lifting),
  2 = damaged (paper peeling in curls showing bruise-purple underneath, damp blooming, things broken/moved, darker),
  3 = wrong (soft sagging floorboards, walls swollen like bruised skin, black damp, almost no light). The SAME room and
  objects in the same places, progressively ruined. Each stage must be obviously different at a glance.
- Rot is ordinary damp and neglect that looks a bit too much like skin. No monsters.
- Every room shares the apartment: vertical-striped purple wallpaper over a dado/baseboard where dry, plaster and
  bruise underneath; cheap 1970s fittings; night/grey winter outside.

Required rooms and spots:
- kitchen: stain (wall behind toaster), toaster, sink, window, table, fridge. Decay 0: grey morning light. 2+: dark.
- hallway: calendar (says NOVEMBER), coats, door (front door, chain lock), mirror, phone (wall/side-table answering machine, blinking light), floor (boards near bedroom door)
- bathroom: mirror (cabinet over sink), sink, tub, bucket, tiles, towels
- bedroom: lamp, window (blinds, streetlight), bed, radiator, chair, wall (the big bruise)
- livingroom: tv, couch, shelf, plant, window, ceiling
- stairwell: mailboxes, stairs, window, notice (taped on wall), bulb, bags (trash bags)

## Props: `src/props.js`
`BW.props.<name> = (s, decay) => {}` paints a close-up into a 112x112 Surface, background included, no light pass.
Names: mug, stain, calendar, photo, mail, machine (answering machine), hairbrush, bucket, plant, saltines, notice,
radiator, keys, toaster.

## Mara: `src/mara.js`
`BW.mara.frame({decay:0..3, expr, breath:0..3, mouth:0..2, blink:bool, twitch:0|1}) -> {w:200, h:200, data:Uint8Array}`
(palette indices, 255 transparent). expr: neutral, annoyed, glare, away, closed, soft. Bust, bottom-aligned, cropped by
the dialogue box at the bottom of the bitmap.

## Audio: `src/audio.js`
`BW.audio = { init(), setDecay(n), setRoom(name), blip(speaker, char), click(), hover(), fx(name), ending(), setMuted(b), muted, stop() }`
`init()` is called from the first user gesture and may be called repeatedly. Everything must be a silent no-op before
init or if AudioContext is missing.

## Story: `src/story_original.json` (READ-ONLY, verbatim from the client) + `src/story_expansion.js`
```js
BW.EXPANSION = {
  splices: { "s1_coffee_mara": { "next": "x1_..." } },   // ONLY key allowed is next; original text/choices never change
  stage: { "s1_start": { room:"kitchen", mara:null, prop:"stain" } }, // staging for every ORIGINAL node
  scenes: { "x1_...": { speaker, text, decay, fx, next | choices | ending, room, mara, prop?, explore? } }
};
```
- speaker NARRATOR or MARA only. fx: none|flicker|micro_shake|fade_out. room: one of the six. mara: an expr or null (not
  in the room). prop: optional prop name, shown as an inset close-up (only when mara is null or the line is about it).
- `next` is an id, or a list of branches: `[{ "flag": "CHAIR", "next": "a" }, { "next": "b" }]`. A branch may test `flag` (did that), `clue` (found
  that) or `run: 1` (not the first winter). First match wins, last has no test. Never branch on a total: the validator refuses it.
- Explore nodes: `"explore": true` with choices that carry `"spot": "<spot of that room>"`. Player clicks objects in the
  room. Each spot's nodes finally `next` back to the explore node. Visited spots are dimmed by the engine. Exactly one
  choice has no `spot`: the way out.
- text <= 170 characters. labels <= 58 characters (<= 26 for spot labels). Plain ASCII, straight quotes, "..." for ellipsis.

## Clues, gates and the mirror
- A `spot` choice may carry `"note": "MUG"`: picking it grants that clue once and shows `[NOTED: MUG]`.
- A choice with `"clue": "MUG"` appears only when that clue is held and unsaid (`"again": true` keeps it). One is brought up per conversation, so every answer leads on, never back to the menu.
- A `next` branch may test `{ "clue": "MINT", "next": "..." }`.
- `gates[node][next]`: `{ need, why }` shuts a choice and shows `why` in its place; `{ need, to }` sends the same choice somewhere else. `need` is
  facts only: `told`, `said`, `mute`, `clue`, `flag`, `unsaid`. These, and nothing else, decide the endings.
- `hints` is the line on the ending card for each ending. The validator plays each hint to the letter 3000 times and it must never miss.
- `marks` lists the jump points. `mirror: true` nodes draw `BW.narrator` instead of the room; `cut: true` holds a silent black screen first.
- `BW.act(surface, light, decay, room)` lays the act's damp, light and wallpaper over the wall behind Mara.
- `BW.audio.mirror(on)` swaps the room for the sub-hum; speaker `'SELF'` is the narrator's flat blip.

## The coffee again (ending E)

- `src/spiral.js`, nodes `x4_f_*`, `x4_g_*`, `x4_h_*`. `spiral: 1..3` on a node is where the merging should have got to. `S.sp` eases after it, so
  nothing jumps. Up to 2: veins from the wall onto her, the narrator (`self: true`) and the mug. 2 to 3: the mass takes the picture by
  `cov`, her right eye and mouth last. 3: no room, no portrait, no box.
- `build()` makes the mass once per screen size, in slices of a few ms during the first pot. `paint()` only moves it: 64-entry tables for the
  beat, the breath and the bruise bands, and a 0 to 3 pixel swell away from the middle. FLICKER OFF keeps the breath and drops the rest.
- `tag: 'both'` flickers MARA / ME (never faster than 3 a second), `tag: 'none'` shows nobody. `hard: true` cuts to the card with no fade.
- `have: 'DAYS'` on a choice: it isn't there at all until that clue is held.
- `audio.spiral(0..3, cut)` sets the drone and backs the kitchen off. Speaker `'BOTH'` is the one voice. `fx('heart1'..'heart3')` is called by the
  same pump that moves the picture, so they stay together.
- Ending letters are stored in saves. If one is ever given to another ending, raise `v` and extend `letters()` in `engine.js`.

## Repeat winters

- `localStorage` record `badwinter.v1` holds `playthroughs` (0 on a fresh device) and `finished`. An ending sets `finished`; the next new
  game adds one to `playthroughs`. Abandoned runs do not count. A run keeps its number in its save as `loop`.
- `E.again[id] = [second winter, third and later]` in `story_expansion.js` replaces `text`, `mara`, `speaker`, `fx`, or adds `hold` (ms of
  silence before the line). Nothing else may change, so choices, effects and clues are the same every time. Run 0 is never touched.
  Lines never mention a game, a loop or having been here before. The validator checks all of this.
- `BW.wear(s, room, n)` / `BW.wearProp(s, prop, n)` in `acts.js` paint what the kitchen has picked up at decay 0. `audio.setWear(n)` lowers the hum.

## Looking round, sound, dirt

- `spots` are in room coordinates (480x270). The engine only ever converts them with the camera, so panning cannot separate a hitbox from its object.
- `audio.look(x)` gets the view centre, 0..1. In `audio.js`, `place(L, x, dest, near, far)` puts a source at x. Put it where the thing is drawn.
- `audio.hush(sec)` stops everything that hums. It is called before any `micro_shake` line of Mara's and before a node with `cut`.
- `BW.minutes` is how many things have been looked at; the kitchen clock reads 3:14 plus that. Nobody mentions it.

## Hands, limits and later runs

- Rooms carry `limit` (3 or 4 looks), `warn` (shown one look before the end) and `call` (the node that ends it).
- `scrub: true` on a choice needs holding down (on the button or the close-up) or about six taps. `rubbed: true` shows the result.
- `ring: { sound, to, ms }` repeats a sound; after `ms` with no answer the choice leading to `to` is taken.
- `stare: "<id>"` on a line of hers: look away for a third of a second and she says that instead. Wide screens zoom in for it, unless there are
  more than three answers. Screen readers get a "Look at the wall instead" button.
- `run: 1` on a choice hides it the first winter. `late` lists the clues that only exist then, so they don't count against a first run.
- `moved` maps saves standing in scenes that have been cut. Add to it when you cut a scene.
- Nothing may keep the player waiting more than 1.5 s for a line, except the quiet before she snaps.
