// Where bodies can go, what eyes can see. x runs east, z runs south, metres.
import { clamp, dist } from '../src/util.js';
export const W = 64, D = 66, EDGE = { x0: 4.2, x1: 59.8, z0: 3.2, z1: 62.8 }, solids = [];
export const solid = (x, z, w, d, h = 9, o = {}) => { const s = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, on: true, ...o }; solids.push(s); return s; };
// Below ground the same questions are answered by the maze (maze.js). It lies far to the east, so where a body stands says which of the two is asked.
export const alt = { on: Infinity };
// ---- collision, sight, routes
export function move(p, dx, dz, r, who) {
  if (p.x > alt.on) return alt.move(p, dx, dz, r);
  const far = Math.hypot(dx, dz); if (!(far < 3)) return; // no real step is this long; a broken one must not hang the page
  const n = Math.max(1, Math.ceil(far / .15)); for (let s = 0; s < n; s++) { p.x += dx / n; p.z += dz / n;
    for (const b of solids) { if (!b.on || who && pass_(b, who)) continue; const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez); if (d >= r) continue; if (d > 1e-5) { p.x = cx + ex / d * r; p.z = cz + ez / d * r; } else { const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = Math.min(...o), i = o.indexOf(m); if (i === 0) p.x = b.x0 - r; if (i === 1) p.x = b.x1 + r; if (i === 2) p.z = b.z0 - r; if (i === 3) p.z = b.z1 + r; } } }
  p.x = clamp(p.x, EDGE.x0, EDGE.x1); p.z = clamp(p.z, EDGE.z0, EDGE.z1);
}
const pass_ = () => false;
// Can a body actually reach from a to b at chest height? Like sight, but an intact pane, a door or a frame stops it too; only a broken sill can be reached over.
export function clear(a, b, h = 1) {
  const dx = b.x - a.x, dz = b.z - a.z; for (const s of solids) { if (!s.on || s.vault || s.h < h) continue; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[a.x, dx, s.x0, s.x1], [a.z, dz, s.z0, s.z1]]) { if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) { t0 = 2; break; } } else { const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } } if (t0 <= t1 && t1 > 0 && t0 < 1) return false; } return true;
}
export function sight(a, ah, b, bh) {
  if (a.x > alt.on) return b.x > alt.on && alt.sight(a, ah, b, bh);
  const dx = b.x - a.x, dz = b.z - a.z; for (const s of solids) { if (!s.on || s.glass || s.h < .5) continue; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[a.x, dx, s.x0, s.x1], [a.z, dz, s.z0, s.z1]]) { if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) { t0 = 2; break; } } else { const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } } if (t0 > t1) continue; if (Math.min(ah + (bh - ah) * t0, ah + (bh - ah) * t1) < s.h) return false; } return true;
}
// Light ray in the plan view: distance to the first wall or crate taller than the lamp. Boxes are exact, glass lets it through.
export function lightReach(ox, oy, oz, dx, dy, dz, max) { let best = max; const ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9); for (const s of solids) { if (!s.on || s.thin || s.glass || s.h < oy) continue; const a = (s.x0 - ox) * ix, b = (s.x1 - ox) * ix, c = (s.z0 - oz) * iz, d = (s.z1 - oz) * iz, t0 = Math.max(Math.min(a, b), Math.min(c, d)), t1 = Math.min(Math.max(a, b), Math.max(c, d)); if (t1 >= t0 && t1 > 0 && t0 < best && t0 > 0) best = t0; } return best; }
// Camera arm: how far a ray travels before it hits something at its own height.
export function reach(ox, oy, oz, dx, dy, dz, max) { let best = max; for (const s of solids) { if (!s.on || s.thin || s.glass && s.h > 8 && s.x1 - s.x0 < .2 && s.x0 < 24) continue; let t0 = 0, t1 = max; for (const [o, d, lo, hi] of [[ox, dx, s.x0 - .14, s.x1 + .14], [oz, dz, s.z0 - .14, s.z1 + .14], [oy, dy, -1, s.h + .1]]) { if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) { t0 = 1e9; break; } } else { const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } } if (t0 <= t1) best = Math.min(best, t0); } return best; }

const C = .4, NW = W / C | 0, NH = D / C | 0; let grids = {};
export const navChanged = () => { grids = {}; };
function grid(who) {
  if (grids[who]) return grids[who]; const g = new Uint8Array(NW * NH), r = who === 'rex' ? 1.05 : who === 'raptor' ? .42 : .3;
  for (const s of solids) { if (!s.on) continue; for (let z = Math.max(0, Math.ceil((s.z0 - r) / C - .5)); z <= Math.min(NH - 1, Math.floor((s.z1 + r) / C - .5)); z++) for (let x = Math.max(0, Math.ceil((s.x0 - r) / C - .5)); x <= Math.min(NW - 1, Math.floor((s.x1 + r) / C - .5)); x++) g[z * NW + x] = 1; }
  return grids[who] = g;
}
const cell = p => [clamp(p.x / C | 0, 0, NW - 1), clamp(p.z / C | 0, 0, NH - 1)];
export const free = (p, who = 'guard') => { if (p.x > alt.on) return alt.free(p); const [x, z] = cell(p); return !grid(who)[z * NW + x]; };
export function nearestFree(p, who) { if (p.x > alt.on) return alt.nearestFree(p); const g = grid(who), [cx, cz] = cell(p); for (let r = 0; r < 9; r++) { let best = null; for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) { if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r || x < 0 || z < 0 || x >= NW || z >= NH || g[z * NW + x]) continue; const q = { x: (x + .5) * C, z: (z + .5) * C }, d = dist(p, q); if (!best || d < best.d) best = { ...q, d }; } if (best) return best; } return null; }
export function walkable(a, b, who) { const g = grid(who), n = Math.ceil(dist(a, b) / .16); for (let i = 0; i <= n; i++) { const t = i / (n || 1), x = (a.x + (b.x - a.x) * t) / C | 0, z = (a.z + (b.z - a.z) * t) / C | 0; if (g[z * NW + x]) return false; } return true; }
export function route(from, to, who = 'guard') {
  if (from.x > alt.on) return alt.route(from, to, who);
  const a = nearestFree(from, who), b = nearestFree(to, who); if (!a || !b) return []; if (walkable(a, b, who)) return [b];
  const g = grid(who), [sx, sz] = cell(a), [tx, tz] = cell(b), S = sz * NW + sx, E = tz * NW + tx, G = new Float32Array(NW * NH).fill(1e9), P = new Int32Array(NW * NH).fill(-1), heap = [], hz = i => { const dx = Math.abs(i % NW - tx), dz = Math.abs((i / NW | 0) - tz); return Math.max(dx, dz) + .4142 * Math.min(dx, dz); };
  const push = (i, f) => { let n = heap.push([f, i]) - 1; while (n) { const p = n - 1 >> 1; if (heap[p][0] <= heap[n][0]) break; [heap[p], heap[n]] = [heap[n], heap[p]]; n = p; } };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[n][0] <= heap[c][0]) break; [heap[c], heap[n]] = [heap[n], heap[c]]; n = c; } } return top[1]; };
  G[S] = 0; push(S, hz(S)); while (heap.length) { const i = pop(); if (i === E) break; const x = i % NW, z = i / NW | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= NW || v >= NH || g[v * NW + u] || dx && dz && (g[z * NW + u] || g[v * NW + x])) continue; const j = v * NW + u, c = G[i] + (dx && dz ? 1.4142 : 1); if (c < G[j] - 1e-5) { G[j] = c; P[j] = i; push(j, c + hz(j)); } } }
  if (P[E] < 0) return []; const way = []; for (let i = E; i !== -1; i = P[i]) way.push({ x: (i % NW + .5) * C, z: ((i / NW | 0) + .5) * C }); way.reverse(); const out = []; let at = way[0]; for (let i = 1; i < way.length; i++) if (!walkable(at, way[i], who)) { at = way[i - 1]; out.push(at); } out.push(b); return out;
}
