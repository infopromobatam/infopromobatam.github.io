// The view behind him in the tunnels. A camera that circles him has no room down here: the passages are under a metre wide.
// So it never leaves the passage. It hangs back along the way that lies behind his eyes, slides through a bend after him,
// and changes sides once, through him, when he really turns round. Nothing here jumps from one place to another.
import { clamp, damp, lerp, wrap, dist } from '../src/util.js';
const WANT = 1.5, SHORT = .62, AHEAD = 1.15;
export function tunnelCam(Z) {
  // Every way out of where he stands: a function from metres to a point on the middle of the passage
  const ways = p => {
    const { e, s } = Z.place(p), out = []; for (const sg of [1, -1]) {
      const rem = sg > 0 ? e.len - s : s, one = d => Z.along(e, s + sg * Math.min(d, rem)); if (rem >= WANT) { out.push(one); continue; }
      const n = sg > 0 ? e.b : e.a, more = Z.NODE[n].ways.filter(w => w !== e); if (!more.length) out.push(one);
      for (const w of more) out.push(d => d <= rem ? one(d) : Z.along(w, w.a === n ? d - rem : w.len - d + rem));
    } return out;
  };
  const A = { x: 0, z: 0, set: false }, T = { x: 0, z: 0 }; let off = 0, near = 0, shown = 1, was = 0, still = 0, stuck = 0;
  const C = { ways,
    reset() { A.set = false; off = 0; near = 0; shown = 1; },
    // Where the passage goes on in front of him, for the hand that is not on the mouse
    ahead(p, yaw) { let b = null, m = 1.15; for (const w of ways(p)) { const q = w(.95), d = dist(q, p); if (d < .35) continue; const o = wrap(Math.atan2(q.x - p.x, q.z - p.z) - yaw); if (Math.abs(o) < Math.abs(m)) { m = o; b = o; } } return b; },
    // Walking on without touching the mouse, the view comes round the bend by itself
    assist(g, p, going, dt) { if (Math.abs(wrap(g.cam.yaw - was)) > .0005) still = 0; else still += dt; if (going && still > .28) { const o = C.ahead(p, g.cam.yaw); if (o !== null && Math.abs(o) > .03) g.cam.yaw = wrap(g.cam.yaw + clamp(o * 3.2, -1.9, 1.9) * dt * clamp((still - .28) * 3)); } was = g.cam.yaw; },
    // p: where he is (smoothed), y: height of his eyes over the floor there. Fills c.position and returns { yaw, d, body }
    at(c, p, yaw, y, want, dt) {
      const fx = Math.sin(yaw), fz = Math.cos(yaw), Y0 = Z.floor(p.x, p.z) + y, W = Math.min(want, WANT); let best = null, bs = -9;
      const see = (q, d) => { const l = dist(q, p); if (l < .05) return true; const yq = Z.floor(q.x, q.z) + Math.min(y, Z.height(q.x, q.z) - .17); return Z.ray(p.x, Y0, p.z, (q.x - p.x) / l, (yq - Y0) / l, (q.z - p.z) / l, l, .05) >= l - .04; };
      const rate = (q, d) => { const l = dist(q, p) || 1, k = -((q.x - p.x) * fx + (q.z - p.z) * fz) / l; const s = k + d * .22 + (A.set && dist(q, T) < .75 ? .72 : 0); if (s > bs) { bs = s; best = q; } };
      { const f = Z.ray(p.x, Y0, p.z, -fx, 0, -fz, W + .1, .16); if (f > 1.0) rate({ x: p.x - fx * Math.min(W, f), z: p.z - fz * Math.min(W, f) }, Math.min(W, f)); }
      for (const w of ways(p)) for (let d = W; d >= SHORT - .01; d -= .2) { const q = w(d); if (see(q, d)) { rate({ x: q.x, z: q.z }, dist(q, p)); break; } }
      if (!best) best = { x: p.x - fx * .1, z: p.z - fz * .1 }; T.x = best.x; T.z = best.z;
      if (!A.set || dist(A, p) > 3.2) { A.x = T.x; A.z = T.z; A.set = true; stuck = 0; }
      // It travels inside the passage as a small body of its own, quickly but never at once
      { const k = 1 - Math.exp(-8 * dt); let x = (T.x - A.x) * k, z = (T.z - A.z) * k; const l = Math.hypot(x, z), m = 6.5 * dt; if (l > m) { x *= m / l; z *= m / l; } const d0 = dist(A, T); Z.slide(A, x, z, .13); stuck = d0 > .3 && d0 - dist(A, T) < l * .2 ? stuck + dt : 0; if (stuck > .35) { A.x = T.x; A.z = T.z; stuck = 0; } }
      const d = dist(A, p), dot = ((A.x - p.x) * fx + (A.z - p.z) * fz) / (d || 1);
      // It looks at a point a step in front of him, so he stays in the picture and W always leads to the middle of it
      const o = d > .3 && dot < .4 ? clamp(wrap(Math.atan2(p.x + fx * AHEAD - A.x, p.z + fz * AHEAD - A.z) - yaw), -.95, .95) : 0; off += clamp(wrap(o - off) * (1 - Math.exp(-6 * dt)), -2 * dt, 2 * dt);
      // His back goes out of the picture only while the view passes through him
      if (shown ? d < .50 : d > .66) shown = shown ? 0 : 1; near = damp(near, shown ? 0 : 1, 12, dt);
      const v = yaw + off, sd = clamp((d - .5) * 1.4) * .22, rx = -Math.cos(v), rz = Math.sin(v), H = Z.height(A.x, A.z), ya = Z.floor(A.x, A.z) + Math.min(y + .05, H - .16); let side = sd; if (side > .01) side = Math.min(side, Math.max(0, Z.ray(A.x, ya, A.z, rx, 0, rz, .4, .12)));
      C.side = damp(C.side || 0, side, 6, dt); C.y = C.y === undefined || Math.abs(C.y - ya) > .9 ? ya : damp(C.y, ya, 9, dt); c.set(A.x + rx * C.side, C.y, A.z + rz * C.side);
      for (let i = 0; i < 14 && Z.air(c.x, c.y, c.z) > -.09; i++) { const m = Z.along(Z.place(A).e, Z.place(A).s); c.x = lerp(c.x, m.x, .2); c.z = lerp(c.z, m.z, .2); c.y = lerp(c.y, m.y + H * .55, .2); }
      return { yaw: v, d, body: shown, near };
    } };
  return C;
}
