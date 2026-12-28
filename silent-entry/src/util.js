export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const turn = (a, b, step) => a + clamp(wrap(b - a), -step, step);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const bearing = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export function rng(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Value noise that repeats every `p` cells, so textures tile.
export function noise(x, y, p, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = n => (n % p + p) % p;
  return lerp(lerp(hash(m(xi), m(yi), s), hash(m(xi + 1), m(yi), s), u), lerp(hash(m(xi), m(yi + 1), s), hash(m(xi + 1), m(yi + 1), s), u), v);
}
export function fbm(x, y, p, oct = 5, s = 0) { let a = .5, v = 0; for (let i = 0; i < oct; i++) { v += a * noise(x, y, p, s + i); x *= 2; y *= 2; p *= 2; a *= .5; } return v; }
