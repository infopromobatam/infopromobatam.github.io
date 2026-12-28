// Scent. Ray leaves a real trail behind him, point by point, and the animal follows that and nothing else:
// it is never told where he is. Water washes him clean for a while, a closed locker keeps his smell in, and old trails fade.
import * as T from '../vendor/three.module.js';
import { patch } from './gfx.js';
import { L } from './level.js';
import { solids } from './world.js';

export const COLD = 4;          // seconds before a print can be followed: it is always behind him, never on top of him
const STEP = 1.1, CLEAN = 7;    // metres between prints; seconds without scent after leaving the water
export const POOL = 14;         // seconds of standing still until a spot reeks

export function makeNose(scene, glass) {
  const wash = L.WASH || [], grit = L.GRIT || []; /* rain takes a trail apart quicker than a corridor does */
  // Standing water: a dark sheet with a ring of light on it, and a drip that says where it comes from
  const water = patch(new T.MeshStandardMaterial({ color: 0x0c2026, roughness: .03, metalness: .55, transparent: true, opacity: .8, depthWrite: false })), rings = [];
  wash.forEach(([x, z, r], n) => {
    const s = new T.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, q = r * (.9 + .1 * Math.sin(a * 3 + n * 2) + .05 * Math.sin(a * 7 + n)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const m = new T.Mesh(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), water); m.position.set(x, .022, z); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
    for (let i = 0; i < 2; i++) { const g = new T.Mesh(new T.RingGeometry(.93, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x7fc4cc, transparent: true, opacity: 0, depthWrite: false })); g.position.set(x, .03, z); g.renderOrder = 3; scene.add(g); rings.push({ g, r, o: i * .5 + n * .23 }); }
  });
  grit.forEach(([x, z, r]) => glass.scatter(x, z, r, Math.round(r * r * 60)));
  const panes = solids.filter(s => s.vault).map(s => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, 1.3]);
  const on = (list, p) => list.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r);
  const N = {
    trail: [], id: 0, clean: 0, wet: false, told: 0, smell: 0,
    reset() { this.trail = []; this.clean = 0; this.wet = false; this.smell = 0; },
    // What the floor does to a footstep
    floor(p) { return L.wet?.(p) ? 'water' : on(grit, p) || on(panes, p) ? 'grit' : on(wash, p) ? 'water' : null; },
    update(dt, g) {
      for (const { g: m, r, o } of rings) { const k = (g.time * .45 + o) % 1; m.scale.setScalar(.15 + k * r * .8); m.material.opacity = .22 * (1 - k); }
      return; /* these animals do not follow a scent */ const p = g.ray, now = g.time, t = this.trail, life = 1; while (t.length && now - t[0].t > life) t.shift(); if (p.ghost) return;
      this.wet = on(wash, p); if (this.wet) { if (this.clean <= 0 && t.length) g.nosed?.('wash'); this.clean = CLEAN; }
      if (this.wet || p.locker) { this.smell = 0; return; }
      if (this.clean > 0) { this.clean -= dt; this.smell = 0; return; }
      const l = t.at(-1); if (!l || Math.hypot(l.x - p.x, l.z - p.z) > STEP) t.push({ id: ++this.id, x: p.x, z: p.z, t0: now, t: now, s: 0 }); else { l.t = now; l.s = Math.min(1, l.s + dt / POOL); }
      this.smell = t.at(-1).s; if (this.smell > .6) g.nosed?.('pool');
    },
    // The freshest print within reach that it has not followed yet and that has gone cold enough to read
    find(h, now, reach, free) { for (let i = this.trail.length - 1; i >= 0; i--) { const q = this.trail[i]; if (q.id <= h.nid) return null; if (now - q.t0 >= COLD && Math.hypot(q.x - h.x, q.z - h.z) < reach && free(h, q)) return q; } return null; },
    // The next print after this one. A hole in the trail is the end of it.
    next(q) { const n = this.trail.find(o => o.id > q.id); return n && Math.hypot(n.x - q.x, n.z - q.z) < STEP * 2.6 ? n : null; }
  };
  return N;
}
