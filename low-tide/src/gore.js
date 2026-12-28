// Blood when the animals kill: a spray of droplets, a dark wet pool that spreads under the body, splats thrown along the bite, and more each time it feeds.
import * as T from '../vendor/three.module.js';
import { patch } from './gfx.js';

const N = 220, POOLS = 48;
export function makeGore(scene) {
  const red = patch(new T.MeshStandardMaterial({ color: 0x3a0306, roughness: .14, metalness: .05, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const drop = new T.InstancedMesh(new T.SphereGeometry(.028, 6, 4), patch(new T.MeshStandardMaterial({ color: 0x55060a, roughness: .2 })), N);
  drop.frustumCulled = false; drop.count = 0; scene.add(drop);
  // An uneven disc: a few lobes so a pool never reads as a coin.
  const blob = seed => { const s = new T.Shape(), k = 28; for (let i = 0; i <= k; i++) { const a = i / k * Math.PI * 2, r = .72 + .16 * Math.sin(a * 3 + seed) + .1 * Math.sin(a * 5 + seed * 2.3) + .06 * Math.sin(a * 9 + seed * 4.1); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new T.ShapeGeometry(s).rotateX(-Math.PI / 2); };
  const shapes = [0, 1.7, 3.1, 4.6, 5.9].map(blob), pools = [], parts = [], M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), S = new T.Vector3();
  for (let i = 0; i < POOLS; i++) { const m = new T.Mesh(shapes[i % shapes.length], red.clone()); m.visible = false; m.renderOrder = 1; m.receiveShadow = true; m.userData.noMirror = true; scene.add(m); pools.push({ m, r: 0, to: 0, grow: 1, used: -1 }); }
  let turn = 0;
  const splat = (x, z, to, grow) => { const p = pools.reduce((a, b) => b.used < a.used ? b : a); p.used = ++turn; p.r = .05; p.to = to; p.grow = grow; p.m.position.set(x, .018 + (turn % 7) * .0012, z); p.m.rotation.y = Math.random() * 6.3; p.m.material.opacity = .94; p.m.visible = true; p.m.scale.setScalar(.05); return p; };
  const spray = (x, y, z, yaw, n, power) => { for (let i = 0; i < n && parts.length < N; i++) { const a = yaw + (Math.random() - .5) * 2.2, v = power * (.5 + Math.random()); parts.push({ x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 1.2 + Math.random() * 3 * power, s: .6 + Math.random() * 1.1 }); } };
  return {
    // A kill: a big spray off the bite, splats thrown along it, a pool that keeps spreading for seconds.
    kill(at, yaw) { spray(at.x, 1.1, at.z, yaw, 70, 2.6); splat(at.x, at.z, 1.25 + Math.random() * .4, .45); for (let i = 0; i < 6; i++) { const d = .7 + Math.random() * 1.9, a = yaw + (Math.random() - .5) * 1.4; splat(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, .14 + Math.random() * .22, 3); } },
    // Each mouthful while it feeds.
    feed(at, yaw) { spray(at.x, .45, at.z, yaw + Math.PI, 14, 1.1); if (Math.random() < .5) splat(at.x + (Math.random() - .5) * 1.4, at.z + (Math.random() - .5) * 1.4, .12 + Math.random() * .2, 3); },
    update(dt) {
      for (const p of pools) if (p.m.visible && p.r < p.to) { p.r = Math.min(p.to, p.r + (p.to - p.r) * p.grow * dt + .02 * dt); p.m.scale.setScalar(p.r); }
      let k = 0; for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < .03) { if (Math.random() < .22) splat(q.x, q.z, .05 + Math.random() * .08, 5); parts.splice(i, 1); continue; } }
      for (const q of parts) { V.set(q.x, q.y, q.z); S.set(q.s * .7, q.s * (1 + Math.min(2, Math.abs(q.vy) * .25)), q.s * .7); M.compose(V, Q, S); drop.setMatrixAt(k++, M); }
      drop.count = k; drop.instanceMatrix.needsUpdate = true;
    },
    clear() { parts.length = 0; drop.count = 0; for (const p of pools) { p.m.visible = false; p.used = -1; } }
  };
}
