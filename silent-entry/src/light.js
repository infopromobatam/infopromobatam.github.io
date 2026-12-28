// The secret ending. Five hidden things on the stern bench of the boat, a name on a receipt, and something in the water that came to the lamp.
import { relic, NEED } from './relics.js';
import { splash } from './ride.js';
import { clamp, lerp, damp } from './util.js';
let row = null;
export function deckLamps(A) { const { g } = A, r = g.ride, h = g.hunter, d = g.x.deck; const deck = [r.x + .55, 1.75, r.z + .75, r.x, .42, r.z + 1.75, 9, 7, .62]; if (d === 1) return [deck]; if (d === 1.5) return [deck, [r.x - .5, 1.0, r.z + 2.5, r.x + .15, 1.1, r.z + 1, 3.6, 6, .7]]; if (d === 2) return [deck, [r.x + 2.6, .7, r.z + 1.6, h.x, 2.1, h.z - 2.4, 150, 20, .55]]; return [[r.x + 6, 6, r.z + 7, h.x, 1.4, h.z - 2, d === 3 ? 60 : 8, 24, .7]]; }
export function firstLight(A, boat, done) {
  const { g } = A, p = g.ray, r = g.ride, h = g.hunter, X = r.x, Z = r.z, once = (k, f) => { if (!g.bl[k]) { g.bl[k] = 1; f(); } }; g.bl = {}; g.x.deck = 1; g.hr = 74;
  if (row) boat.remove(row); row = new boat.constructor(); g.relics.list().slice(0, NEED).forEach((k, i) => { const m = relic(k); m.position.set(.5 - i * .25, .417, -1.7); m.rotation.y = Math.PI + (i % 2 ? .3 : -.2); m.scale.setScalar(1.02); row.add(m); }); boat.add(row);
  const lamps = on => { for (const o of [...boat.children]) if (o.isPointLight || o.material?.isMeshBasicMaterial) o.visible = on; }; lamps(true);
  Object.assign(h, { state: 'script', t: 99, x: X + .4, z: Z + 12, yaw: Math.PI, lift: -6, gape: 0, speed: 0, rear: 0, low: 0, look: 0, tilt: 0 });
  const sit = () => { r.x = X; r.z = Z; r.v = r.vx = 0; Object.assign(p, { x: X + .15, z: Z + .95, y: .16, yaw: 0, walk: 0, crouch: true, torch: false }); };
  A.scene([
    { len: 3, hold: 1, fov: 46, from: [[X + 3.4, 1.7, Z - 1.6], [X, .7, Z + 1.2]], to: [[X + 2.7, 1.5, Z - .9], [X, .6, Z + 1.4]], start: sit, step: sit, say: [['Ray', "Engine's off. Maya, I took a few things that don't belong in a lab."], ['Maya', 'Put them under the light. Show me.']] },
    { len: 5, hold: 1, fov: 34, from: [[X - .62, 1.02, Z + 1.05], [X - .42, .42, Z + 1.72]], to: [[X + .66, 1.0, Z + 1.05], [X + .44, .42, Z + 1.72]], step: sit, say: [['Maya', 'The same mark on every one. K-00. Eleventh of January, 1967.'], ['Ray', "That's before the island. Before any of this."]] },
    { len: 3, hold: 1, fov: 38, from: [[X - .85, 1.15, Z + 2.5], [X + .15, 1.05, Z + 1]], to: [[X - .7, 1.2, Z + 2.3], [X + .15, 1.1, Z + 1]], start() { sit(); g.x.deck = 1.5; }, step: sit, say: [['Maya', "They were taken from one man. A well digger. L\u00ea V\u0103n R\u1ea1ng."], ['Ray', '...That is my grandfather.'], ['Maya', 'There is one line under his name. It says they come to the light. It says put it out.']] },
    // It never stayed behind the gate. It followed the lamp.
    { len: 4.6, fov: 48, from: [[X - 2.1, 1.35, Z - 1.4], [X + .5, 1.3, Z + 5]], to: [[X - 1.8, 1.25, Z - .8], [X + .7, 1.75, Z + 5]], start() { sit(); g.x.deck = 2; Object.assign(h, { x: X + 1.1, z: Z + 9.6, lift: -5.4 }); }, step(t, dt) { sit(); h.speed = 0; h.lift = lerp(-5.4, -2.2, clamp((t - .5) / 2.6)); h.z = lerp(Z + 9.6, Z + 7.6, clamp(t / 4)); h.gape = .06; h.look = Math.sin(t * .8) * .12; g.hr = Math.min(170, g.hr + 30 * dt); if (t > .7) once('sp', () => splash(A, h.x, h.z - 2, .5)); if (t > 1.6) once('br', () => g.sfx('breath', { x: p.x, z: p.z + 2 }, 2.4)); if (t > 3) { p.yaw = .1; once('st', () => g.sting('reveal')); } }, say: [['Maya', 'Ray. Is your lamp still on?']] },
    { len: 5.4, fov: 44, from: [[X - 3.2, 1.2, Z + 1.4], [X + .4, 1.5, Z + 5]], to: [[X - 3, 1.1, Z + 1], [X + .4, 1.4, Z + 4.4]], start() { sit(); g.x.deck = 3; lamps(false); A.snd.play('ui', null, .9); }, step(t, dt) { sit(); h.z = lerp(Z + 7.6, Z + 7.1, clamp(t / 2)); h.lift = t < 3 ? -2.2 : damp(h.lift, -7, .9, dt); h.gape = t > .8 && t < 2 ? .35 : .05; h.look = Math.sin(t * 1.1) * .4; h.tilt = Math.sin(t * .9) * .2; if (t > .8) once('sn', () => g.sfx('breath', { x: p.x, z: p.z + 1 }, 3)); if (t > 3.2) once('dn', () => splash(A, h.x, h.z - 1.4, .8)); }, say: [] },
    { len: 4, fov: 50, from: [[X + 6, 3.4, Z - 9], [X, .8, Z + 1]], to: [[X + 7.4, 4.4, Z - 12], [X, .8, Z + 1]], start() { sit(); g.x.deck = 4; lamps(false); h.lift = -9; }, step: sit, say: [['Ray', 'It is off.']] }], () => {});
  g.scene.done = () => { g.x.deck = 0; lamps(true); setTimeout(done); };
}
