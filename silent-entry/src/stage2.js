// Stage two: Dead Air. The pump yard is empty but for a dead stag under a lamp by the outer fence. The animal comes over that fence to it when he has the fuse, and power at the staff door brings it to him.
import { deer } from './deer.js';
import { clamp, lerp } from './util.js';
import { makeBlast } from './blast.js';
const FEED = [56, 43.2], FUSE = [14, 37], SHED = [16, 18.6], DOOR = [49.5, 23], PUMP = [31, 25.4];
let fuseM, boardL, blast;
const L = {
  title: 'Dead Air', place: 'Kestrel pump yard, 02:46', BEASTS: ['raptor'],
  INS: [[11, 21, 16, 26], [44, 55, 11, 23], [6, 12, 9, 15]], THEME: { 'SERVICE SHED': 'plant', 'MAIN OFFICE': 'office', SHELTER: 'plant' }, ROOMS: [['SERVICE SHED', 11, 16, 21, 26], ['MAIN OFFICE', 44, 11, 55, 23], ['SHELTER', 6, 9, 12, 15]],
  mapAreas: [[0, 24, 12, 42, '#12352a']], mapNames: [['Pump yard', 32, 37], ['Forest', 7, 50]],
  HIDES: [[8.6, 55], [8.8, 50], [10, 45], [8.6, 40], [8.6, 34], [9.6, 28], [23.8, 14.4], [18, 13], [28.8, 18], [34, 22], [40.4, 27.4], [44.6, 29], [55.4, 28], [57, 22], [54.6, 8.6], [29, 54.6], [17, 48.4], [57, 47], [22.4, 40.8], [37.6, 46]],
  LOCKERS: [[12, 24.6, Math.PI / 2], [54.2, 21.6, -Math.PI / 2], [33.2, 41.9, 0], [57.4, 34, -Math.PI / 2]],
  PALMS: [[6, 58], [12, 53], [6.4, 47], [12.4, 49], [5.8, 37], [12, 41.4], [6, 30], [5.4, 22], [8, 18], [24, 8], [36, 6], [58, 12], [58, 57], [40, 60]],
  TREES: [[5, 52], [9.6, 47.6], [5.2, 42], [11, 31], [5, 26], [14, 9], [20, 6], [30, 7], [42, 7], [58.6, 18], [50, 60.4], [22, 59]],
  nose: true, WASH: [[27.6, 40.4, 1.5], [24.4, 30.6, 1.4], [43.4, 33.6, 1.5], [36.4, 25, 1.3], [13.4, 47.4, 1.4], [51.4, 27, 1.4]], GRIT: [[18.6, 38.4, 1.3], [32, 36.4, 1.4], [42, 25, 1.2], [24, 21.4, 1.2]],
  POSTS: [/* no one left on duty. This one is the carcass: the minds know it as a body, the eye sees a stag */ { beat: [[FEED[0] - .4, FEED[1], 1]], late: true }],
  REFUGE: [[16, 21], [58, 44], [26, 57], [9, 57], [36, 9], [58, 10]], ROAM: [[30, 31], [44, 34], [27, 45], [40, 51], [32, 12], [24, 30], [50, 30], [56, 48], [40, 14]],
  START: [[32, 58.6, Math.PI], [14, 38.4, 2.6], [16, 20.4, 0], [49.5, 25, Math.PI]],
  STEPS: [['Find the replacement fuse', 'Search the supply crate on the west side. The yard is empty. It will not stay that way.'], ['Restore power to the staff entrance', 'Fit the fuse in the board inside the service shed.'], ['Unlock the office', 'Power is back, and something heard it. Go round the east side and release the door.'], ['Get inside', 'The lobby is through the staff door.']],
  ITEMS: [['can', 24.6, 50], ['can', 36, 34.4], ['can', 19.4, 24.4], ['can', 45.6, 45], ['flare', 47.6, 32], ['flare', 13, 24], ['flare', 28, 10.4], ['med', 12.4, 18], ['med', 56.6, 39],
    ['note', 19.6, 18, 'Pump log', 'Pressure drops at 01:10 and again at 01:55. I walked the line. The pipe is not leaking. Something has been drinking from the valve.'], ['note', 10.8, 11, 'Shelter list', 'Nine names for a shelter that holds four. They said the latch was only a precaution.'], ['note', 34.8, 50, 'Transport note', 'Crates seven and eight are a mated pair. Never move one without the other. It will follow.']],
  locks: { office: n => n < 3 ? 'power' : null, shelter: () => 'jammed' },
  power: [0, 0, 1, 1], red: [1, 1, 0, 0],
  menu: { cam: [[27, 1.3, 51], [43, 2.2, 36]], ray: { x: 25.4, z: 47.6, yaw: 2 } },
  build({ k, dress, T, solid, lamp, wall, roof, tag, tube, alarm, pole, barrier, container, crate, fence, desk, clad, red, blue, green, ochre, white, steel }) {
    // Service shed
    wall('z', 11, 16, 26, [], true); wall('z', 21, 16, 26, [[21, 2.4, 'window', 'SHED', { broken: true }]], true); wall('x', 16, 11, 21, [], true); wall('x', 26, 11, 21, [[16, 1.8, 'door', 'shed']], true); roof(16, 21, 10, 10);
    // Main office: staff entrance on the south side
    wall('z', 44, 11, 23, [], true); wall('z', 55, 11, 23, [[17, 2.4, 'window']], true); wall('x', 11, 44, 55, [], true); wall('x', 23, 44, 55, [[46.4, 1.8, 'window'], [49.5, 2, 'door', 'office'], [52.8, 2, 'window']], true); roof(49.5, 17, 11, 12);
    // Shelter
    wall('z', 6, 9, 15, [], true); wall('z', 12, 9, 15, [], true); wall('x', 9, 6, 12, [], true); wall('x', 15, 6, 12, [[9, 1.4, 'door', 'shelter']], true); roof(9, 12, 6, 6);
    clad('x', 16, 11, 21, -1); clad('z', 11, 16, 26, -1); clad('z', 44, 11, 23, -1); clad('x', 11, 44, 55, -1); clad('z', 12, 9, 15, 1);
    tag('F  SERVICE SHED', 16, 3.3, 26.26, 0, 3.4); tag('A  MAIN OFFICE', 49.5, 3.3, 23.26, 0, 4); tag('STAFF ONLY', 51.2, 1.75, 23.2, 0, 1.2, '#e2a45c'); tag('SHELTER 2', 9, 2.95, 15.26, 0, 2, '#8fe0bd');
    tube(14, 21, 2, 'z', .8, 8, 0xffdfae); tube(18.4, 21, 2, 'z', .7, 8, 0xffdfae); tube(47, 15.5, 2.2, 'x', .9, 8); tube(52, 15.5, 2.2, 'x', .8, 8); tube(49.5, 20.6, 2, 'x', .8, 7);
    alarm(16, 24.6, 7); alarm(49.5, 21.6, 7); alarm(9, 13.6, 5, .7);
    // Fuse board
    k.box('metal', SHED[0], .9, 16.3, 1.5, 1.5, .3, 0x50605f, { bevel: .03 }); for (let i = 0; i < 6; i++) k.box('rubber', SHED[0] - .5 + i * .2, 1.5, 16.47, .12, .34, .04, 0x14181a); for (let i = 0; i < 3; i++) k.pipe('metal', [SHED[0] - .4 + i * .4, 2.4, 16.35], [SHED[0] - .4 + i * .4, 3.5, 16.35], .04, 0x76868a);
    desk(13, 22, 2.2, .9, 1); crate(19.8, 17.2, 1); crate(19.9, 25, .8); k.box('metal', 18.8, 0, 21.4, 1, 1.1, 2.4, 0x4a5a5e, { bevel: .03 }); solid(18.8, 21.4, 1, 2.4, 1.1);
    dress.sign('exit', 49.5, 2.66, 22.82, .52, .22, Math.PI, 1.1); dress.sign('corp', 47, 1.95, 11.19, .9, 1.05, 0, .8); dress.screen(46.4, 1.32, 18.2, .5, .3, 0, 3); k.box('rubber', 46.4, 1.08, 18.17, .56, .42, .04, 0x0e1112);
    // Lobby
    k.box('plain', 47.2, 0, 18.4, 3.2, 1.08, .8, 0x59666a, { bevel: .03 }); solid(47.2, 18.4, 3.2, .8, 1.08); for (let i = 0; i < 7; i++) k.box('concrete', 52.8, i * .17, 14.6 - i * .34, 2.2, .17, .36, 0x8f9997); solid(52.8, 13.2, 2.4, 2.6, 2); for (const x of [45.2, 46.6]) { k.box('rubber', x, .3, 13, 1.1, .2, .9, 0x23343a, { bevel: .05 }); k.box('rubber', x, .4, 12.6, 1.1, .6, .18, 0x23343a, { bevel: .05 }); } solid(45.9, 12.9, 2.6, 1, .9);
    // Pumps, tanks and the pipes between them: the yard's cover
    const pump = (x, z, r = 0) => { const w = r ? 1.4 : 2.8, d = r ? 2.8 : 1.4; k.box('concrete', x, 0, z, w + .5, .3, d + .5, 0x7f8987, { bevel: .03 }); k.pipe('metal', r ? [x, 1, z - 1.2] : [x - 1.2, 1, z], r ? [x, 1, z + .4] : [x + .4, 1, z], .5, 0x35606b, 22); k.box('metal', r ? x : x + .85, .3, r ? z + .85 : z, .8, 1.5, .8, 0x7c5a2a, { bevel: .05 }); k.cyl('metal', x, 1.4, z, .16, .6, 0x8a979a); solid(x, z, w + .3, d + .3, 1.65); };
    const tank = (x, z, r, h) => { k.cyl('concrete', x, 0, z, r + .25, .35, 0x7f8987, r + .25, 34); k.cyl('metal', x, .35, z, r, h, 0x8d9a9b, r, 34); k.cyl('metal', x, h + .35, z, r, .5, 0x7d8a8e, r * .35, 34); for (const y of [.9, h * .55, h * .95]) k.cyl('metal', x, y, z, r + .03, .08, 0x59656a, r + .03, 34); for (let i = 0; i < 12; i++) k.box('metal', x + r + .1, .5 + i * .3, z, .05, .04, .5, 0x59656a); solid(x, z, r * 1.8, r * 1.8, h); };
    tank(34, 27.6, 1.9, 4.2); tank(38.6, 32.4, 1.7, 3.6); pump(PUMP[0], PUMP[1] - 3.4); pump(26.6, 36, 1); pump(36, 41); pump(21.6, 34.4, 1); pump(49, 37.6, 1); pump(39.6, 22, 1); pump(30, 47); pump(47.6, 28.4);
    for (const [a, b] of [[[31, .55, 22], [39.6, .55, 22]], [[26.6, .55, 37.4], [26.6, .55, 47]], [[36, .55, 41], [36, .55, 47]]]) for (const o of [0, .28]) k.pipe('metal', [a[0], a[1] + o * .9, a[2] + o], [b[0], b[1] + o * .9, b[2] + o], .12, o ? 0x7c5a3a : 0x76868a);
    for (const x of [24, 33]) { k.box('metal', x, 0, 43.8, .3, 4.4, .3, 0x4d575b); solid(x, 43.8, .35, .35, 4.4, { thin: true }); } for (const y of [3.8, 4.1]) k.pipe('metal', [20, y, 43.8], [40, y, 43.8], .14, 0x76868a); k.box('metal', 40, 0, 43.8, .3, 4.4, .3, 0x4d575b); solid(40, 43.8, .35, .35, 4.4, { thin: true });
    barrier(24, 50, 4, 'x'); barrier(41, 47.6, 3, 'x'); barrier(51.6, 43.4, 3, 'z'); barrier(38, 14, 3, 'z'); barrier(52, 33, 2, 'x'); barrier(27.6, 32.4, 2, 'x');
    container(20, 55.6, 0, blue); container(47, 49, 0, ochre); container(57, 52.6, 1, green); container(16, 44.4, 1, red); container(26.6, 12, 0, white); container(35.6, 16.4, 1, red); container(51.4, 56.4, 0, blue); container(33, 40, 0, green);
    crate(FUSE[0], FUSE[1] - .9, 1.2); crate(FUSE[0] - 1.2, FUSE[1] - 1.1, .9, 0, .3); crate(28.4, 57, 1.1); crate(38.6, 56, 1.1); crate(54.4, 40.2, 1); crate(22.4, 27.6, 1);
    pole(28, 52.4, 1.2, 0, 1, 11); pole(41.6, 44.6, 1.2, 0, 1.05, 11); pole(25.4, 24.6, 0, 1.2, .9, 10); pole(45.6, 26, 1.3, 0, .8, 10); pole(57.8, 30, -1.2, 0, .6, 9); pole(17.6, 40.6, -1.2, 0, .45, 8); pole(32, 9, 0, 1.2, .6, 10); lamp(16, 26.7, 3, 6, .7, 0xffc98a); k.box('glowYard', 16, 3, 26.4, .24, .05, .36, new T.Color(0xffd7a0).multiplyScalar(8));
    // The outer fence on the east side, wire on top, and the one lamp that still burns there
    fence(60.15, 25, 60.15, 60); for (let z = 25; z < 60; z += 2.5) k.pipe('metal', [60.15, 2.6, z], [60.5, 3.0, z], .025, 0x59656a, 6); for (const [y, x] of [[2.74, 60.27], [2.87, 60.38], [3.0, 60.5]]) k.pipe('metal', [x, y, 25], [x, y, 60], .009, 0x8a979a, 4); pole(59.2, 46.2, -1.6, -1.6, 1.15, 10);
    fence(14, 59.4, 26, 59.4); fence(14, 10, 22, 10);
  },
  make({ T, S, guardM }) { blast = makeBlast(S); { const d = deer(); d.position.set(FEED[0] - .7, 0, FEED[1] - .25); d.rotation.y = .35; S.add(d); } guardM.at(-1).root.children.forEach(c => { c.visible = false; }); fuseM = new T.Mesh(new T.CylinderGeometry(.05, .05, .26, 14).rotateZ(1.57), new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.6, .4) })); fuseM.position.set(FUSE[0], 1.12, FUSE[1] - .9); S.add(fuseM); boardL = new T.Mesh(new T.BoxGeometry(.16, .16, .03), new T.MeshBasicMaterial()); boardL.position.set(SHED[0] + .55, 2.1, 16.48); S.add(boardL); },
  setup(n, A, retry) {
    const g = A.g, body = g.squad.units.at(-1); if (g.sec.has('worker')) A.W3.doors.find(d => d.name === 'shelter').lock = null;
    if (!body.down) g.squad.takeDown(body); Object.assign(body, { gone: false, found: true, eaten: true, meals: 0, x: FEED[0] - .5, z: FEED[1] }); g.gore?.kill(body, .4);
    /* one animal, the same one that came out of the lab. It is not here when the stage opens */ if (n > 0) g.x.out = 1; if (n >= 2) A.release(0, 31, 5, 0, 'roam', 2); else if (g.x.out) this.eat(A);
  },
  eat(A) { const { g } = A; A.release(0, FEED[0] + .6, FEED[1], -Math.PI / 2, 'feed', 45); g.hunters[0].meal = g.squad.units.at(-1); g.hunters[0].full = 60; },
  arrive: {
    signs: [[11, 'metal', [61, 50], .5], [27, 'claw', [62, 46], 2.4], [44, 'growl', [62, 40], 1.8], [66, 'metal', [61, 36], .8]],
    when: (g, p, t) => g.phase === 1 || t > 85 && Math.hypot(p.x - FEED[0], p.z - FEED[1]) > 15,
    shots: A => { const { g } = A, h = g.hunters[0], Z = 42.6, once = (k, f) => { if (!g.b2[k]) { g.b2[k] = 1; f(); } }; g.b2 = {}; return [
      // Over the outer fence: a run in the dark, one leap, the wire screaming under its feet, and four hundred kilos landing on wet concrete
      { len: 3.4, fov: 56, lamp: [55.4, 3.2, 37.6, 60, 2.6, Z, 60], from: [[55.6, .75, 36.6], [60.2, 2.5, Z]], to: [[55.5, .85, 37], [57.4, 1.25, Z]], start() { h.release(67.5, Z, -Math.PI / 2, 'script', 99); g.sfx('claw', { x: g.ray.x + 6, z: g.ray.z }, 2); g.hr = Math.max(g.hr, 128); },
        step(t, dt) { const u = clamp((t - .75) / .95), P = { x: g.ray.x + 3, z: g.ray.z }; h.yaw = -Math.PI / 2; h.z = Z; if (t < .75) { h.speed = 7; h.x = lerp(67.5, 62.8, t / .75); h.low = .5; } else if (u < 1) { h.speed = 0; h.leap = 1; h.lp = .05 + u * .9; h.x = lerp(62.8, 57.3, u); h.arc = Math.sin(Math.PI * u) * 3.15; if (u > .02) once('up', () => g.sfx('lunge', P, 1.4)); if (u > .42) once('wire', () => { A.snd.play('metal', null, .8, 1.3); g.shake(.5); blast.sparks(60.2, 2.95, Z, 26, 3); blast.leaves(60.6, 2.6, Z, 22, 4, 2); }); } else { once('land', () => { h.arc = h.leap = 0; h.landT = .45; g.sfx('body', P, 2.4); A.snd.play('thud', null, 1.1, 1.1); g.shake(1.2); g.sting('hunt'); g.ui.talk([['Ray', 'Maya. It just jumped the outer fence.']]); blast.dust(57.2, .3, Z, 6); for (let i = 0; i < 6; i++) blast.wash(57.2, Z, .7); }); h.speed = 0; h.landT = Math.max(0, h.landT - dt); h.land = Math.sin(Math.PI * h.landT / .45); h.low = .35; h.gape = t > 2.3 ? .9 : .3; h.look = Math.sin((t - 1.7) * 2.2) * .7; if (t > 2.3) once('roar', () => g.sfx('growl', P, 2)); } }, say: [] },
      { len: 3, hold: 1, fov: 46, lamp: [53.4, 1.5, 45.4, 56, .5, 43.1, 26], from: [[53.6, .62, 44.9], [56, .6, 43.1]], to: [[53.9, .8, 44.2], [56.1, .75, 43.1]], start() { h.release(FEED[0] + .9, FEED[1], -Math.PI / 2, 'script', 99); g.b2.m = 0; }, step(t, dt) { h.sniff = 1; h.gape = .45 + .4 * Math.sin(g.time * 9); if ((g.b2.m -= dt) < 0) { g.b2.m = .85; g.sfx('feed', { x: g.ray.x + 2, z: g.ray.z }, 1.5); g.gore.feed({ x: FEED[0] - .4, z: FEED[1] }, h.yaw); g.shake(.12); } }, say: [['Ray', "It's tearing the stag apart."], ['Maya', 'Under the only lamp on that side. It comes to the light, Ray. Stay in the dark.']] }]; },
    loose(A) { L.eat(A); A.say(['Maya', 'Stay low. It hears an ordinary footstep across that yard, it follows your scent, and it comes to light. Keep the torch off. Keep moving, and walk through the water when it gets close.'], ...(A.g.phase ? [['Maya', 'The fuse board is in the service shed, north of you.']] : [])); }
  },
  intro: A => [
    { len: 3.6, from: [[30, 9, 62], [40, 1, 36]], to: [[33, 7, 60], [42, 1, 34]], say: [['Maya', 'The archive is in the main office, across the pump yard. The staff door has no power.']] },
    { len: 3, from: [[53.4, .8, 45.6], [55.8, .3, 43]], to: [[53.2, 1.1, 44.8], [55.8, .4, 43]], say: [['Ray', 'A dead stag, right under the lamp. Something opened it up and left.'], ['Maya', 'Left? Or stopped for now?']] }],
  after: A => A.say(['Maya', 'Find a fuse first. The supply crate is on the west side, past the trees.'], ['Maya', 'It walked round the building and off my last camera. I do not know where it is now.'],
    ['Maya', "Ray, I have Kestrel's badge board. Twelve of the night crew are shut in on the lower floor. Twelve pulses."], ['Ray', 'Do they know what is up here?'], ['Maya', 'It goes to whoever it can find. As long as it is busy looking for you, it is not down there with them. So do not get caught.'], ['Ray', "You're counting under your breath."], ['Maya', 'Badge five is a little slow. That is all. Go.']),
  options(at, p, A) {
    const { g, ui } = A;
    if (g.phase === 0) at(FUSE[0], FUSE[1] - .2, 1.9, [['E', 'Take the fuse']], { E() { g.sfx('pick', p); A.objective(1); if (!g.x.out) return; A.check(); A.say(['Ray', 'Got a fuse.'], ['Maya', 'The board is in the service shed, north of you.']); } }, 1.1);
    if (g.phase === 1) at(SHED[0], 17, 1.8, [['E', 'Fit the fuse']], { E: () => A.work('Fitting the fuse', 1.6, () => { g.sfx('switch', p, 1.4); g.powerTo = 1; g.redTo = 0; A.objective(2); { const h = g.hunters[0]; if (h.state === 'feed') { h.left = h.meal; h.meal = null; h.state = 'roam'; h.spot = null; } } g.sfx('roar', g.hunters[0], 3); g.hunters[0].hear({ x: SHED[0], z: 24, r: 60, kind: 'can' }, g); g.sting('hunt'); A.check(); A.say(['Maya', "Staff door's live. Ray, the whole yard just hummed, and it stopped what it was doing."], ['Ray', 'It is looking at the shed.'], ['Maya', 'Then do not be in the shed. Go round the east side.']); }) }, 1.6);
    if (g.phase === 2) at(DOOR[0] + 1.5, 23.4, 1.9, [['E', 'Release the lock']], { E: () => A.work('Releasing the lock', 1.8, () => { g.sfx('accept', p, 1.2); A.W3.doors.find(d => d.name === 'office').lock = null; A.nav(); A.objective(3); A.store(); A.say(['Maya', "It's open. Inside, inside."]); }, { noise: 11 }) });
    if (!g.x.purge) at(22, 24.4, 1.6, [['E', 'Run the pump purge']], { E() { g.x.purge = 1; g.x.purgeT = 2.5; g.sfx('switch', p); A.say(['Maya', "That's the pump line. It will make a racket by the tanks in a second. Use it."]); } }, 1.2);
    if (!g.sec.has('worker')) at(9, 15.4, 1.8, [['E', 'Free the latch']], { E: () => A.work('Forcing the latch', 1.4, () => { g.sec.add('worker'); A.W3.doors.find(d => d.name === 'shelter').lock = null; A.nav(); g.sfx('door', p, 1.2); g.stats.freed = 1; A.say(['Worker', 'Thank you. I know the air shafts under this place. I can get the others out.'], ['Ray', 'K-09. Does that mean anything to you?'], ['Worker', 'Cold truck. Left before the alarms. I signed it out.'], ['Maya', 'Ray, ask who has badge five.'], ['Worker', 'The new kid? Dimas. He held the door so the rest of us could run.'], ['Maya', '...Let them go, Ray. That counts for something.']); }) });
  },
  story(dt, A) {
    const { g } = A, p = g.ray; if (g.x.purgeT > 0 && (g.x.purgeT -= dt) <= 0) { const at = { x: PUMP[0], z: PUMP[1] }; g.sfx('slam', at, 3); g.sfx('can', at, 2.4); g.noise(at, 34, 'can'); g.x.hiss = 5; }
    if (g.x.hiss > 0) { g.x.hiss -= dt; if (Math.random() < dt * 3) g.sfx('door', { x: PUMP[0], z: PUMP[1] }, .9); }
    if (g.phase === 3 && A.inside(p) === 2 && p.z < 21.4) {
      A.W3.doors.find(d => d.name === 'office').lock = 'lockdown'; A.nav(); A.scene([
        { len: 3, from: [[47, 1.5, 15.2], [49.6, 1.3, 22]], to: [[47.4, 1.6, 15.8], [49.6, 1.3, 22]], start() { Object.assign(p, { x: 49.5, z: 20, yaw: Math.PI }); g.sfx('slam', p, 1.4); g.shake(.6); g.redTo = 1; g.powerTo = .25; }, say: [['Maya', 'Lockdown. The twelve on that board cannot get out now.']] },
        { len: 2.6, hold: 1, from: [[50, 1.7, 18.6], [52.8, 1, 13.4]], to: [[50.6, 1.6, 17.6], [52.8, 1.5, 13]], start() { p.x = 50.6; p.z = 16.4; p.yaw = 2.4; }, say: [['Ray', 'The stairs to the server floor are open.'], ['Maya', "Then that's the way. Quietly."]] }], () => {}); g.scene.done = () => setTimeout(() => A.finishStage('The lobby door is sealed behind you. The server floor is upstairs.'));
    }
  },
  props(dt, A) { blast.update(dt); const n = A.g.phase; fuseM.visible = n === 0; fuseM.rotation.y += dt; boardL.material.color.setRGB(...(n >= 2 ? [.2, 2.4, 1] : [2.6, .25, .1])); },
  goal: A => { const n = A.g.phase; return n === 0 ? { x: FUSE[0], z: FUSE[1] - .4 } : n === 1 ? { x: SHED[0], z: 17 } : n === 2 ? { x: 51, z: 23.6 } : { x: 49.5, z: 20 }; }
};
export default L;
