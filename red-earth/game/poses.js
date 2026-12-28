// Bodies in a passage that was never meant for standing up.
import { T, V, reach as grip, bend, face } from './lib.js';
import { lerp, clamp, smooth } from '../src/util.js';
// Bend the walking figure under a roof h metres high. Its legs keep walking; the back folds and the face stays up
export function stoop(m, h, k = 1) { const w = smooth(1.75, 1.12, h) * k, b = m.b; b.hips.rotation.x += w * .34; b.hips.position.y -= w * .15; b.hips.position.z -= w * .10; for (const n of ['L', 'R']) { b['thigh' + n].rotation.x -= w * .34 + w * .50; b['shin' + n].rotation.x += w * .92; b['foot' + n].rotation.x -= w * .42; b['arm' + n].rotation.x -= w * .52; } b.spine.rotation.x += w * .40; b.chest.rotation.x += w * .34; b.neck.rotation.x -= w * .42; b.head.rotation.x -= w * .52; }
const at = (m, x, y, z) => V(x, y, z).applyMatrix4(m.root.matrixWorld);
// Hands and knees. step runs 0..1 per stride
export function crawl(m, step, w = 1, o = {}) {
  const b = m.b, L = (r, v) => { r.x = lerp(r.x, v, w); }, s = Math.sin(step * Math.PI * 2); b.hips.position.set(0, lerp(b.hips.position.y, .47, w), lerp(b.hips.position.z, -.30, w)); L(b.hips.rotation, 1.30); L(b.spine.rotation, .04); L(b.chest.rotation, -.02); L(b.neck.rotation, -.52); L(b.head.rotation, -.56); b.hips.rotation.y = s * .06 * w; for (const [n, sd] of [['L', 1], ['R', -1]]) { L(b['thigh' + n].rotation, -1.24 + s * sd * .34); b['thigh' + n].rotation.z = sd * .06 * w; L(b['shin' + n].rotation, 1.46 + Math.max(0, s * sd) * .2); L(b['foot' + n].rotation, 1.0); } m.root.updateMatrixWorld(true); if (w > .4) for (const [n, sd] of [['L', 1], ['R', -1]]) { if (o['free' + n]) continue; const f = -s * sd * .17, up = Math.max(0, Math.cos(step * Math.PI * 2) * sd) * .05; grip(m, 'arm' + n, at(m, sd * .17, .07 + up, .44 + f), at(m, sd * .9, .5, .1)); }
}
// The torch goes ahead, the pistol beside it
export function carry(m, o) { m.root.updateMatrixWorld(true); const y = o.y; grip(m, 'armL', at(m, .13, y, o.crawl ? .62 : .40), at(m, .9, y - .5, -.1)); grip(m, 'armR', at(m, -.13, o.aim ? y + .03 : y - .14, o.aim ? .52 : .32), at(m, -.9, y - .5, -.1)); m.root.updateMatrixWorld(true); }
// Sitting on the heels with the back in the earth
export function kneel(m, o = {}) { const B = m.b; B.hips.position.set(0, o.y ?? .30, -.06); B.hips.rotation.set(.10, 0, 0); B.spine.rotation.x = .16; B.chest.rotation.x = .14; B.neck.rotation.x = -.1; B.head.rotation.x = -.08; for (const [q, s] of [['L', 1], ['R', -1]]) { B['thigh' + q].rotation.set(-1.95, 0, s * .12); B['shin' + q].rotation.x = 2.25; B['foot' + q].rotation.x = -.3; } m.root.updateMatrixWorld(true); }
// Up a bamboo ladder: k runs 0..1, l is the ladder { x, z, y, cx, cz, step }. Hands take the rungs in turn, the knees follow
export function climb(m, k, l) { const b = m.b, w = k * 4.2, y0 = m.root.position.y; b.hips.position.set(0, .90, -.04); b.hips.rotation.set(.10, Math.sin(w * Math.PI) * .07, 0); b.spine.rotation.set(.06, 0, 0); b.chest.rotation.set(-.04, 0, 0); b.neck.rotation.set(-.22, 0, 0); b.head.rotation.set(-.34, 0, 0); for (const [n, s] of [['L', 1], ['R', -1]]) { const u = .5 + .5 * Math.sin(w * Math.PI) * s; b['thigh' + n].rotation.set(-.35 - u * .95, 0, s * .10); b['shin' + n].rotation.set(.45 + u * 1.15, 0, 0); b['foot' + n].rotation.set(-.15, 0, 0); } m.root.updateMatrixWorld(true); for (const [n, s] of [['L', 1], ['R', -1]]) { const h = y0 + 1.16 + (.5 - .5 * Math.sin(w * Math.PI) * s) * .30, r = l.y + .22 + Math.round((h - l.y - .22) / l.step) * l.step; grip(m, 'arm' + n, V(l.x + l.cx * s * .11, lerp(h, r, .6), l.z + l.cz * s * .11), at(m, s * .7, .8, -.1)); } m.root.updateMatrixWorld(true); }
export { grip, at };

// Knees and back give way until the crown of the head clears the roof, and the feet stay on the floor
export function fit(m, h) {
  const b = m.b, R = m.root, y0 = R.position.y, yOf = o => { o.updateWorldMatrix(true, false); return o.matrixWorld.elements[13] - y0; }, L = m.legLen ||= Math.abs(b.shinL.position.y) + Math.abs(b.footL.position.y), rest = m.ankle ??= .085; let D = 0, a0 = 0;
  for (let i = 0; i < 7; i++) {
    const low = Math.min(yOf(b.footL), yOf(b.footR)); b.hips.position.y -= low - rest; const ex = yOf(b.head) + .20 - (h - .05); if (i === 6 || Math.abs(ex) < .012 || ex < 0 && D === 0) break;
    const d0 = D; D = Math.max(0, Math.min(.34, D + ex * .42)); const a = Math.acos(1 - D / L), q = a - a0; a0 = a; for (const n of ['L', 'R']) { b['thigh' + n].rotation.x -= q; b['shin' + n].rotation.x += q * 2; b['foot' + n].rotation.x -= q; }
    const c = D === 0 && d0 > 0 ? 0 : ex * .42; b.spine.rotation.x += c; b.chest.rotation.x += c * .5; b.neck.rotation.x -= c * .8; b.head.rotation.x -= c * .6; b.armL.rotation.x -= c; b.armR.rotation.x -= c;
  }
}
