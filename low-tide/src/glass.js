// Broken glass: a burst of shards when a pane goes, which fall, skid and stay where they land,
// and a carpet of fragments under every window that is already broken when the night starts.
import * as T from '../vendor/three.module.js';
import { patch } from './gfx.js';

const FLY = 360, REST = 3200;
export function makeGlass(scene) {
  const mat = patch(new T.MeshStandardMaterial({ color: 0xc9e8ea, roughness: .04, metalness: .3, transparent: true, opacity: .62, side: T.DoubleSide, emissive: 0x0d1c1e, depthWrite: false }));
  // A shard: an uneven sliver of a triangle, a few centimetres across.
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-.5, 0, -.3, .6, 0, -.1, -.05, 0, .7], 3)); geo.computeVertexNormals();
  const fly = new T.InstancedMesh(geo, mat, FLY), rest = new T.InstancedMesh(geo, mat, REST);
  for (const m of [fly, rest]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 2; scene.add(m); }
  const parts = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
  let nRest = 0;
  const lay = (x, z, s, yaw) => { if (nRest >= REST) return; M.compose(P.set(x, .012 + Math.random() * .006, z), Q.setFromEuler(E.set((Math.random() - .5) * .25, yaw, (Math.random() - .5) * .25)), S.set(s, 1, s * (.6 + Math.random() * .8))); rest.setMatrixAt(nRest++, M); rest.count = nRest; rest.instanceMatrix.needsUpdate = true; };
  // q: a window line { axis, at, a, b }. Shards spread over both sides, more on the side it was broken towards.
  const along = (q, u, off) => q.axis === 'x' ? [u, q.at + off] : [q.at + off, u];
  return {
    scatter(x, z, r, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()); lay(x + Math.cos(a) * d, z + Math.sin(a) * d, .03 + Math.random() * .06, Math.random() * 6.283); } },
    litter(q, n = 70, dir = 0) {
      for (let i = 0; i < n; i++) { const u = q.a + Math.random() * (q.b - q.a), side = dir ? (Math.random() < .78 ? dir : -dir) : (Math.random() < .5 ? 1 : -1), off = side * (.18 + Math.random() ** 1.6 * 1.7), [x, z] = along(q, u, off); lay(x, z, .025 + Math.random() * .05, Math.random() * 6.283); }
    },
    burst(q, dir = 1) {
      for (let i = 0; i < 110; i++) { if (parts.length >= FLY) parts.shift(); const u = q.a + Math.random() * (q.b - q.a), [x, z] = along(q, u, 0), sp = 1.2 + Math.random() * 3.4, lat = (Math.random() - .5) * 2.4, v = q.axis === 'x' ? [lat, dir * sp] : [dir * sp, lat];
        parts.push({ x, y: 1.12 + Math.random() * 1.25, z, vx: v[0], vy: Math.random() * 2.2 - .4, vz: v[1], r: Math.random() * 6.283, w: (Math.random() - .5) * 26, s: .03 + Math.random() * .07, t: 0 }); }
      this.litter(q, 40, dir);
    },
    update(dt) {
      let k = 0;
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt;
        if (p.y <= .02) { if (Math.abs(p.vy) > 1.4 && p.t < 1.2) { p.y = .02; p.vy *= -.25; p.vx *= .45; p.vz *= .45; p.w *= .5; } else { lay(p.x, p.z, p.s, p.r); parts.splice(i, 1); continue; } } }
      for (const p of parts) { M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r, p.r * .7, p.r * 1.3)), S.set(p.s, 1, p.s)); fly.setMatrixAt(k++, M); }
      fly.count = k; fly.instanceMatrix.needsUpdate = true;
    },
  };
}
