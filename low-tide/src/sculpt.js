// Organic modelling: shapes are written as blended distance fields, then meshed with surface nets and skinned to bones.
import * as T from '../vendor/three.module.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// A tapered capsule from a to b. j bone, c colour, k blend radius, f squash per axis, cut carves instead of adding.
export const cap = (j, a, b, ra, rb, c, o = {}) => ({ j, a, b, ra, rb, c: new T.Color(c), k: .03, f: [1, 1, 1], ...o });
export const ball = (j, a, r, c, o) => cap(j, a, a, r, r, c, o);

function dPrim(p, x, y, z) {
  const f = p.f, px = (x - p.a[0]) / f[0], py = (y - p.a[1]) / f[1], pz = (z - p.a[2]) / f[2];
  const bx = (p.b[0] - p.a[0]) / f[0], by = (p.b[1] - p.a[1]) / f[1], bz = (p.b[2] - p.a[2]) / f[2], bb = bx * bx + by * by + bz * bz;
  const h = bb ? Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / bb)) : 0;
  return (Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (p.ra + (p.rb - p.ra) * h)) * Math.min(f[0], f[1], f[2]);
}
export function field(prims, x, y, z) {
  let d = 9;
  for (const p of prims) { const e = dPrim(p, x, y, z); d = p.cut ? -smin(-d, e, p.k) : smin(d, e, p.k); }
  return d;
}
export function sculpt(prims, cell, { paint, warp, soft = 30, bounds } = {}) {
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of prims) if (!p.cut) for (const [q, r] of [[p.a, p.ra], [p.b, p.rb]]) for (let i = 0; i < 3; i++) { const e = r * p.f[i] + p.k * .3 + cell * 2; lo[i] = Math.min(lo[i], q[i] - e); hi[i] = Math.max(hi[i], q[i] + e); }
  if (bounds) for (let i = 0; i < 3; i++) { lo[i] = bounds[0][i]; hi[i] = bounds[1][i]; }
  const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / cell / 4) * 4 + 1), F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), B = 4, bx = Math.ceil(nx / B), by = Math.ceil(ny / B), local = [];
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = field(prims, lo[0] + (i + 1.5) * cell, lo[1] + (j + 1.5) * cell, lo[2] + (k + 1.5) * cell);
    const skip = Math.abs(c) > cell * 5.5, cx = lo[0] + (i + 1.5) * cell, cy = lo[1] + (j + 1.5) * cell, cz = lo[2] + (k + 1.5) * cell;
    const near = skip ? prims : prims.filter(p => dPrim(p, cx, cy, cz) < Math.max(c, 0) + cell * 8 + p.k); if (!skip) local[(i / B) + bx * ((j / B) + by * (k / B))] = near;
    for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let c2 = j; c2 < Math.min(ny, j + B); c2++) for (let c1 = i; c1 < Math.min(nx, i + B); c1++)
      F[at(c1, c2, c3)] = skip ? c : field(near, lo[0] + c1 * cell, lo[1] + c2 * cell, lo[2] + c3 * cell);
  }
  const id = new Int32Array(F.length).fill(-1), pos = [], index = [], home = [], g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; for (let q = 0; q < 8; q++) { g[q] = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (g[q] < 0) mask |= 1 << q; }
    if (!mask || mask === 255) continue;
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (let q = 0; q < 8; q++) for (const bit of [1, 2, 4]) if (!(q & bit)) { const r = q | bit; if (g[q] < 0 === g[r] < 0) continue; const t = g[q] / (g[q] - g[r]); sx += (q & 1) + (bit === 1 ? t : 0); sy += (q >> 1 & 1) + (bit === 2 ? t : 0); sz += (q >> 2) + (bit === 4 ? t : 0); n++; }
    id[at(i, j, k)] = pos.length / 3; home.push(local[(i / B | 0) + bx * ((j / B | 0) + by * (k / B | 0))] || prims); pos.push(lo[0] + (i + sx / n) * cell, lo[1] + (j + sy / n) * cell, lo[2] + (k + sz / n) * cell);
  }
  const step = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const f0 = F[at(i, j, k)];
    for (let a = 0; a < 3; a++) {
      const s = step[a], f1 = F[at(i + s[0], j + s[1], k + s[2])]; if (f0 < 0 === f1 < 0) continue;
      const u = step[(a + 1) % 3], v = step[(a + 2) % 3], q = (p, r) => id[at(i - u[0] * p - v[0] * r, j - u[1] * p - v[1] * r, k - u[2] * p - v[2] * r)];
      const A = q(1, 1), Bq = q(0, 1), C = q(0, 0), D = q(1, 0); if (Math.min(A, Bq, C, D) < 0) continue;
      f0 < 0 ? index.push(A, Bq, C, A, C, D) : index.push(A, C, Bq, A, D, C);
    }
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), e = cell * .7, mix = new T.Color();
  for (let i = 0; i < N; i++) {
    const set = home[i], solid = set.filter(p => !p.cut), d = new Float32Array(solid.length), x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const gx = field(set, x + e, y, z) - field(set, x - e, y, z), gy = field(set, x, y + e, z) - field(set, x, y - e, z), gz = field(set, x, y, z + e) - field(set, x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
    nor.set([gx / l, gy / l, gz / l], i * 3);
    let m = 9; solid.forEach((p, n) => { d[n] = dPrim(p, x, y, z); m = Math.min(m, d[n]); });
    const bones = {}; let cw = 0; mix.setRGB(0, 0, 0);
    solid.forEach((p, n) => { const w = Math.exp((m - d[n]) * soft); if (w > .02) bones[p.j] = Math.max(bones[p.j] || 0, w); const v = Math.exp((m - d[n]) * 260); if (v > .01) { mix.r += p.c.r * v; mix.g += p.c.g * v; mix.b += p.c.b * v; cw += v; } });
    mix.multiplyScalar(1 / cw); paint?.(mix, x, y, z, nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); col.set([mix.r, mix.g, mix.b], i * 3);
    if (warp) { const w = warp(x, y, z, mix); for (let q = 0; q < 3; q++) pos[i * 3 + q] += nor[i * 3 + q] * w; }
    const top = Object.entries(bones).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, b) => s + b[1], 0);
    top.forEach(([b, w], n) => { si[i * 4 + n] = +b; sw[i * 4 + n] = w / sum; });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); geo.setIndex(index); if (warp) geo.computeVertexNormals();
  return geo;
}
// joints: [name, parentIndex, [x,y,z] in model space]
export function rig(geo, joints, material) {
  const list = joints.map(([name, parent, p]) => { const b = new T.Bone(), q = parent < 0 ? [0, 0, 0] : joints[parent][2]; b.name = name; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); b.userData.rest = b.position.clone(); return b; });
  joints.forEach(([, parent], i) => parent >= 0 && list[parent].add(list[i]));
  const mesh = new T.SkinnedMesh(geo, material), root = new T.Group(); mesh.add(list[0]); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
  root.updateMatrixWorld(true); mesh.bind(new T.Skeleton(list));
  return { root, mesh, b: Object.fromEntries(list.map(b => [b.name, b])) };
}
