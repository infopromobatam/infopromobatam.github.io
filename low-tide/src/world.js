// Kestrel Research Enclave, Batam. x runs east, z runs south, metres. Forest in the west, yard in the middle, three buildings.
import * as T from '../vendor/three.module.js';
import { U, patch, textures } from './gfx.js';
import { L, STAGE } from './level.js';
import { survey, makeBreach } from './breach.js';
import { clamp, fbm, noise, rng, dist, smooth } from './util.js';
import { dresser, screenAtlas, decalAtlas, SCREENS } from './dress.js';

// Stage one runs further south: maintenance stands MZ metres beyond where the yard used to end, so the run to its shutter is long.
export const MZ = 0, W = 64, D = 66 + MZ, EDGE = { x0: 4.2, x1: 59.8, z0: 3.2, z1: 62.8 + MZ };
// Roofed areas: security, research annex, maintenance.
export const INS = L ? L.INS : [[9, 21, 11, 23], [39, 55, 7, 23], [46, 58, 47 + MZ, 59 + MZ]];
// 0 out of doors, otherwise the number of the building.
export const inside = p => INS.findIndex(r => p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3]) + 1;
export const ROOMS = L ? L.ROOMS : [['SECURITY', 9, 11, 21, 23], ['SERVER ROOM', 39, 7, 55, 13], ['RESEARCH ANNEX', 39, 13, 55, 23], ['MAINTENANCE', 46, 47 + MZ, 58, 59 + MZ]];
export const solids = [], doors = [], lamps = [];
const R = rng(20461);

// ---- tiling textures
function texture(name, fn, strength = 2) {
  const n = 512, a = new Uint8Array(n * n * 4), b = new Uint8Array(n * n * 4), H = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [h, c, t = [1, 1, 1]] = fn(x / n, y / n), i = y * n + x; H[i] = h; for (let k = 0; k < 3; k++) a[i * 4 + k] = clamp(c * t[k]) * 255; a[i * 4 + 3] = 255; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const g = (u, v) => H[(v + n) % n * n + (u + n) % n], dx = (g(x - 1, y) - g(x + 1, y)) * strength * 8, dy = (g(x, y - 1) - g(x, y + 1)) * strength * 8, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4; b[i] = (dx / l * .5 + .5) * 255; b[i + 1] = (dy / l * .5 + .5) * 255; b[i + 2] = (1 / l * .5 + .5) * 255; b[i + 3] = 255; }
  const make = (d, srgb) => { const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  textures[name] = { map: make(a, true), normalMap: make(b) };
}
const line = (v, w) => smooth(w, 0, Math.min(v % 1, 1 - v % 1));
function makeTextures() {
  texture('concrete', (u, v) => { const a = fbm(u * 6, v * 6, 6), p = noise(u * 70, v * 70, 70, 4) > .93 ? .10 : 0, seam = Math.max(line(u, .006), line(v * 2, .012)), drip = smooth(.5, .8, fbm(u * 18, v * 2, 18, 4, 8)) * .22; return [a * .5 - p * .3 - seam * .5, .62 + a * .42 - p * .12 - seam * .3 - drip]; }, 1.6);
  texture('asphalt', (u, v) => { const g = noise(u * 130, v * 130, 130, 1), a = fbm(u * 5, v * 5, 5, 5, 3), cr = smooth(.018, 0, Math.abs(fbm(u * 4, v * 4, 4, 5, 9) - .48)); return [g * .3 + a * .35 - cr * .35, .40 + g * .18 + a * .30 - cr * .16]; }, 1.5);
  texture('tile', (u, v) => { const s = Math.max(line(u * 4, .022), line(v * 4, .022)), a = fbm(u * 5, v * 5, 5, 5, 6), id = noise(Math.floor(u * 4) * 7.3, Math.floor(v * 4) * 3.1, 64, 2); return [1 - s * .5 + a * .06, (.66 + id * .10 + a * .18) * (1 - s * .6)]; }, 1.1);
  texture('metal', (u, v) => { const a = fbm(u * 7, v * 7, 7, 5, 12), sc = smooth(.62, .7, fbm(u * 3, v * 60, 60, 3, 5)), rust = smooth(.55, .68, fbm(u * 5, v * 5, 5, 5, 21)), s = Math.max(line(u * 2, .008), line(v * 2, .008)); return [a * .16 - s * .5 + rust * .18, .80 + a * .16 - s * .4 + sc * .06, rust > .02 ? [1 - .25 * rust, 1 - .55 * rust, 1 - .75 * rust] : undefined]; }, 1.3);
  texture('ribbed', (u, v) => { const w = Math.sin(u * Math.PI * 2 * 8), p = smooth(-.5, .5, w), rust = smooth(.56, .72, fbm(u * 6, v * 3, 6, 5, 31)); return [p * 1.5, .72 + p * .14 + fbm(u * 8, v * 8, 8, 4, 2) * .2, [1 - .2 * rust, 1 - .5 * rust, 1 - .7 * rust]]; }, 1.7);
}

// ---- static geometry, merged per material
class Kit {
  constructor() { this.m = {}; }
  add(mat, geo, matrix, color = 0xffffff, scale = .5) {
    const b = this.m[mat] ??= { p: [], n: [], u: [], c: [], i: [] }, off = b.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal, v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(matrix), c = new T.Color(color);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(matrix); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.p.push(v.x, v.y, v.z); b.n.push(n.x, n.y, n.z); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z); y > x && y > z ? b.u.push(v.x * scale, v.z * scale) : x > z ? b.u.push(v.z * scale, v.y * scale) : b.u.push(v.x * scale, v.y * scale); b.c.push(c.r, c.g, c.b); }
    const I = geo.index; for (let i = 0; i < (I ? I.count : P.count); i++) b.i.push(off + (I ? I.getX(i) : i));
  }
  box(mat, x, y, z, w, h, d, color, { r = 0, bevel = 0, s = .5, tilt = 0 } = {}) {
    const g = new T.BoxGeometry(w, h, d, ...(bevel ? [3, 3, 3] : []));
    if (bevel) { const P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2]; for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)].map((v, k) => Math.abs(v) > H[k] - 1e-4 ? v : Math.sign(v) * (H[k] - bevel)), core = q.map((v, k) => clamp(v, bevel - H[k], H[k] - bevel)), e = q.map((v, k) => v - core[k]), l = Math.hypot(...e) || 1; P.setXYZ(i, ...core.map((v, k) => v + e[k] / l * bevel)); N.setXYZ(i, ...e.map(v => v / l)); } }
    this.add(mat, g, new T.Matrix4().compose(new T.Vector3(x, y + h / 2, z), new T.Quaternion().setFromEuler(new T.Euler(tilt, r, 0, 'YXZ')), new T.Vector3(1, 1, 1)), color, s);
  }
  pipe(mat, a, b, r, color, seg = 10) { const A = new T.Vector3(...a), B = new T.Vector3(...b), g = new T.CylinderGeometry(r, r, A.distanceTo(B), seg, 1); this.add(mat, g, new T.Matrix4().compose(A.clone().lerp(B, .5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()), new T.Vector3(1, 1, 1)), color); }
  cyl(mat, x, y, z, r, h, color, r2 = r, seg = 18) { this.add(mat, new T.CylinderGeometry(r2, r, h, seg), new T.Matrix4().makeTranslation(x, y + h / 2, z), color); }
  build(scene, mats) { for (const [k, b] of Object.entries(this.m)) { const g = new T.BufferGeometry(); for (const [n, a, s] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, s)); g.setIndex(b.i); const m = new T.Mesh(g, mats[k]); m.castShadow = !k.startsWith('glow') && !['glass', 'screen', 'decal'].includes(k); m.receiveShadow = true; if (k === 'decal') m.renderOrder = -1; scene.add(m); } }
}
const solid = (x, z, w, d, h = 9, o = {}) => { const s = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h, y: 0, on: true, ...o }; solids.push(s); return s; };
export function label(text, { w = 512, h = 128, size = 74, color = '#dfe6e2', bg = null, sub = '', font = 'DIN Condensed, Arial Narrow, sans-serif' } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${size}px ${font}`; g.fillText(text, w / 2, h / 2 - (sub ? h * .12 : 0), w * .94); if (sub) { g.font = `500 ${size * .36}px ${font}`; g.fillText(sub, w / 2, h * .82, w * .94); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function buildWorld(scene) {
  makeTextures();
  const k = new Kit(), std = (t, o = {}, p = {}) => patch(new T.MeshStandardMaterial({ ...(t ? textures[t] : {}), vertexColors: true, roughness: .75, ...o }), p);
  const mats = {
    concrete: std('concrete', { roughness: .84 }, { detail: 'wall' }), metal: std('metal', { roughness: .48, metalness: .25 }), ribbed: std('ribbed', { roughness: .52, metalness: .2 }), plain: std(null, { roughness: .6 }), rubber: std(null, { roughness: .35 }),
    glass: patch(new T.MeshStandardMaterial({ color: 0x9fc4c6, transparent: true, opacity: .16, roughness: .05, depthWrite: false })),
    screen: new T.MeshBasicMaterial({ vertexColors: true, map: screenAtlas() }), decal: std(null, { map: decalAtlas(), roughness: .82, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), glowSign: new T.MeshBasicMaterial({ vertexColors: true }), glowRoom: new T.MeshBasicMaterial({ vertexColors: true }), glowYard: new T.MeshBasicMaterial({ vertexColors: true }), glowRed: new T.MeshBasicMaterial({ vertexColors: true })
  };
  const lamp = (x, z, h, r, i, c, set = 'N') => lamps.push({ x, z, h, r, c: new T.Color(c).multiplyScalar(i), set });
  const dark = 0x3b4449, steel = 0x7d8a8e, paint = 0xb9c4c0, teal = 0x2f5f63;

  const panes = {}, faces = [], dress = dresser(k, { solids, inside, stage: STAGE + 5 });
  // Walls run along x or z; openings: [centre, width, kind, name]. door 2.35 m tall, gap 2.4 m without a leaf, window from 1.05 to 2.4 m.
  const H = 3.5;
  function wall(axis, at, from, to, open = [], outer = false) {
    faces.push({ axis, at, from, to, open: open.map(([c, w]) => [c - w / 2, c + w / 2]) });
    const put = (m, a, b, y0, y1, c, t = .3) => { if (b - a < .01) return; const mid = (a + b) / 2, len = b - a; axis === 'x' ? k.box(m, mid, y0, at, len, y1 - y0, t, c) : k.box(m, at, y0, mid, t, y1 - y0, len, c); };
    const block = (a, b, o) => axis === 'x' ? solid((a + b) / 2, at, b - a, .3, 9, { wall: true, ...o }) : solid(at, (a + b) / 2, .3, b - a, 9, { wall: true, ...o });
    let p = from; const top = outer ? 4.7 : H;
    for (const [c, w, kind, name, o = {}] of [...open, [to + 9, 0, 'end']].sort((a, b) => a[0] - b[0])) {
      const e = kind === 'end' ? to : c - w / 2; put('concrete', p, e, 0, top, outer ? 0x9aa3a3 : 0xa9b6b3); if (e > p) block(p, e); put('metal', p, e, 0, .16, 0x333b3f, .36); if (!outer) put('metal', p, e, 1.12, 1.3, teal, .33);
      if (kind === 'end') break; const a = c - w / 2, b = c + w / 2; p = b;
      const head = o.h ? o.h : kind === 'door' ? 2.35 : kind === 'shutter' ? 3 : 2.4; put('concrete', a, b, head, top, outer ? 0x9aa3a3 : 0xa9b6b3);
      for (const s of [a - .05, b + .05]) put('metal', s - .06, s + .06, 0, head + .1, 0x59656a, .42); put('metal', a - .1, b + .1, head, head + .12, 0x59656a, .42);
      if (kind === 'window') { put('concrete', a, b, 0, 1.05, outer ? 0x9aa3a3 : 0xa9b6b3); put('metal', a, b, 1.05, 1.12, 0x59656a, .42); /* a window breaks once, smashed by Ray or by an animal going through it. Windows beside a door stay sealed (barred, laminated): the door is the way in, so a locked room stays locked */ const sealed = !o.live && !o.broken && open.some(q => q[2] === 'door');
        if (o.broken) block(a, b, { h: 1.05, vault: true, name }); else if (sealed) { put('glass', a, b, 1.12, 2.4, 0xffffff, .04); block(a, b, { glass: true }); for (let m = a + .5; m < b - .2; m += .5) put('metal', m - .025, m + .025, 1.1, 2.4, 0x59656a, .1); } else panes[name || 'w' + Object.keys(panes).length] = { axis, at, a, b, live: !!o.live, s: block(a, b, { glass: true, pane: true }) }; }
      else if (kind !== 'gap') doors.push({ name, axis, at, c, w, h: head, x: axis === 'x' ? c : at, z: axis === 'x' ? at : c, open: 0, lock: o.lock || null, kind, s: block(a, b, { door: name }) });
    }
  }
  const clad = (axis, at, from, to, side, skip = []) => { for (let p = from + .9; p < to; p += 1.8) { if (skip.some(([a, b]) => p > a - .9 && p < b + .9)) continue; axis === 'x' ? k.box('ribbed', p, .2, at + side * .2, 1.7, 4.2, .1, 0x8b979a) : k.box('ribbed', at + side * .2, .2, p, .1, 4.2, 1.7, 0x8b979a); } };
  const tag = (text, x, y, z, r, w = 1.5, col = '#b8c7c2') => { const m = new T.Mesh(new T.PlaneGeometry(w, w / 4), patch(new T.MeshStandardMaterial({ map: label(text, { color: col }), transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }))); m.material.userData.hole = 'h'; m.position.set(x, y, z); m.rotation.y = r; scene.add(m); };
  const tube = (x, z, l, along, i = 1, r = 9, c = 0xcfeee8) => { const w = along === 'x' ? l : .16, d = along === 'x' ? .16 : l; k.box('metal', x, H - .13, z, w + .12, .13, d + .12, 0x566064); k.box('glowRoom', x, H - .17, z, w, .04, d, new T.Color(c).multiplyScalar(5 * i)); for (let n = 0; n < 2; n++) { const o = (n - .5) * l * .5; lamp(x + (along === 'x' ? o : 0), z + (along === 'z' ? o : 0), H, r, 1.05 * i, c); } };
  const alarm = (x, z, r = 8, i = 1) => { k.box('glowRed', x, 2.95, z, .28, .12, .28, new T.Color(9, .5, .25)); lamp(x, z, 3, r + 2.5, 2.5 * i, 0xff4428, 'E'); };
  const pole = (x, z, dx, dz, i = 1, r = 12) => { k.cyl('metal', x, 0, z, .09, 6, 0x4d575b, .06); k.box('concrete', x, 0, z, .5, .35, .5, 0x8f9997, { bevel: .04 }); k.pipe('metal', [x, 5.9, z], [x + dx, 6.05, z + dz], .04, 0x4d575b); k.box('glowYard', x + dx, 5.9, z + dz, .55, .06, .3, new T.Color(0xffb066).multiplyScalar(9)); k.box('metal', x + dx, 5.96, z + dz, .62, .12, .36, 0x3b4449); lamp(x + dx, z + dz, 6, r, 1.15 * i, 0xffa552); solid(x, z, .5, .5, .35); };
  const barrier = (x, z, n, along) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 2; const X = x + (along === 'x' ? o : 0), Z = z + (along === 'z' ? o : 0), w = along === 'x' ? 1.94 : .6, d = along === 'x' ? .6 : 1.94; k.box('concrete', X, 0, Z, w, .32, d, 0x8f9997, { bevel: .03 }); k.box('concrete', X, .32, Z, along === 'x' ? w : .3, .75, along === 'x' ? .3 : d, 0x9aa5a2, { bevel: .04 }); k.box('plain', X, .72, Z, along === 'x' ? 1.1 : .32, .12, along === 'x' ? .32 : 1.1, 0xa8752e); } solid(x, z, along === 'x' ? n * 2 : .6, along === 'x' ? .6 : n * 2, 1.07); };
  const container = (x, z, r, c, y = 0) => { const w = r ? 2.44 : 6.06, d = r ? 6.06 : 2.44; k.box('ribbed', x, y + .08, z, w - .1, 2.4, d - .1, c); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box('metal', x + a * (w / 2 - .07), y, z + b * (d / 2 - .07), .15, 2.59, .15, c); for (const h of [0, 2.45]) { for (const b of [-1, 1]) { k.box('metal', x, y + h, z + b * (d / 2 - .06), w, .14, .12, c); k.box('metal', x + b * (w / 2 - .06), y + h, z, .12, .14, d, c); } } const e = r ? [0, 1] : [1, 0]; for (const o of [-.75, -.3, .3, .75]) k.pipe('metal', [x + e[0] * (w / 2 + .02) + e[1] * o, y + .12, z + e[1] * (d / 2 + .02) + e[0] * o], [x + e[0] * (w / 2 + .02) + e[1] * o, y + 2.48, z + e[1] * (d / 2 + .02) + e[0] * o], .022, 0x9aa3a3, 6); if (!y) solid(x, z, w, d, 2.6); };
  const red = 0x8e3327, blue = 0x2c4f66, green = 0x3f5a42, ochre = 0xa8752e, white = 0xa9b1ad;
  const crate = (x, z, s = 1, y = 0, r = 0) => { k.box('plain', x, y, z, s, s * .86, s, 0x7a6043, { bevel: .025, r }); for (const o of [-.5, .5]) k.box('plain', x, y + s * .43 + o * s * .7 - .045, z, s * 1.03, .09, s * 1.03, 0x94785a, { r }); if (!y) solid(x, z, s * (r ? 1.25 : 1), s * (r ? 1.25 : 1), s * .86); };
  const fence = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.5), ax = x0 === x1; for (let i = 0; i <= n; i++) { const t = i / n; k.cyl('metal', x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, .04, 2.6, steel, .04, 8); } for (const y of [.08, 1.3, 2.5]) k.pipe('metal', [x0, y, z0], [x1, y, z1], .022, steel, 6); const len = Math.hypot(x1 - x0, z1 - z0); for (let i = 0; i < len / .22; i++) { const t = i * .22 / len, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; k.pipe('metal', [x, .08, z], [x + (ax ? 0 : .5), 2.5, z + (ax ? .5 : 0)], .006, 0x8a979a, 3); } solid((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + .1, Math.abs(z1 - z0) + .1, 9, { glass: true }); };
  /* nothing on a monitor in stage one may give away what is in the building */ const SHOW = [8, 0, 13, 5, 6, 9, 7, 2, 15, 1, 12, 3, 11, 4, 10, 14]; let shown = STAGE * 4; const desk = (x, z, w, d, scr = 1) => { k.box('plain', x, .72, z, w, .05, d, 0x596164, { bevel: .015 }); for (const a of [-1, 1]) k.box('metal', x + a * (w / 2 - .22), 0, z, .4, .72, d * .9, 0x424b50, { bevel: .02 }); for (let i = 0; i < scr; i++) { const sx = x + (i - (scr - 1) / 2) * .75, ax = w >= d; k.box('rubber', sx, .95, z - .1, .62, .38, .04, 0x0e1112, { bevel: .01 }); k.box('rubber', sx, .77, z - .1, .05, .2, .05, 0x0e1112); dress.screen(sx, 1.14, z - .0735, .57, .33, 0, SHOW[shown++ % SHOW.length]); k.box('rubber', sx, .775, z + .2, .42, .02, .15, 0x17191a); } solid(x, z, w, d, .8); dress.desk(x, z, w, d); };
  let sign = null;
  const roof = (x, z, w, d) => { k.box('concrete', x, H, z, w, .3, d, 0x565f60); k.box('metal', x, 4.7, z, w + .7, .2, d + .7, 0x4a5356); };
  solid(W / 2, EDGE.z0 - .6, W, 1, 9); solid(W / 2, EDGE.z1 + .6, W, 1, 9); solid(EDGE.x0 - .6, D / 2, 1, D, 9); solid(EDGE.x1 + .6, D / 2, 1, D, 9);
  if (L) L.build({ k, dress, T, scene, mats, solid, lamp, wall, roof, clad, tag, tube, alarm, pole, barrier, container, crate, fence, desk, patch, std, label, solids, doors, lamps, panes, rnd: R, textures, dark, steel, paint, teal, red, blue, green, ochre, white });
  else {
  // C / Security
  wall('z', 9, 11, 23, [[17, 2.4, 'window', 'BROKEN WALL', { broken: true }]], true); wall('z', 21, 11, 23, [[20, 2.4, 'window']], true); wall('x', 11, 9, 21, [], true); wall('x', 23, 9, 21, [[15, 1.6, 'door', 'security']], true);
  wall('x', 15.4, 15.6, 21, [[18.6, 1.3, 'gap']]);
  // D / Research annex
  wall('z', 39, 7, 23, [], true); wall('z', 55, 7, 23, [[17, 2.4, 'window', 'ESCAPE WINDOW', { live: true }]], true); wall('x', 7, 39, 55, [], true);
  wall('x', 23, 39, 55, [[42.4, 3.4, 'window'], [47, 2, 'door', 'annex', { lock: 'card' }], [51.6, 3.4, 'window', 'FRONT', { live: true }]], true);
  wall('x', 13, 39, 55, [[42, 1.8, 'gap'], [47.5, 6, 'window'], [53, 1.6, 'gap']]);
  // E / Maintenance
  wall('z', 46, 47 + MZ, 59 + MZ, [], true); wall('z', 58, 47 + MZ, 59 + MZ, [], true); wall('x', 59 + MZ, 46, 58, [], true); wall('x', 47 + MZ, 46, 58, [[52, 3, 'gap']], true);

  const R0 = [[15, 17, 12, 12], [47, 15, 16, 16], [52, 53 + MZ, 12, 12]];
  for (const [x, z, w, d] of R0) { k.box('concrete', x, H, z, w, .3, d, 0x565f60); k.box('metal', x, 4.7, z, w + .7, .2, d + .7, 0x4a5356); k.box('metal', x + 2, 4.9, z - 2, 1.8, .9, 1.4, 0x68757a, { bevel: .04 }); k.box('metal', x - 3, 4.9, z + 2, 1.1, .6, 1.1, 0x59656a, { bevel: .04 }); }
  // Ribbed cladding on the blank outer faces
  clad('x', 11, 9, 21, -1); clad('z', 21, 11, 23, 1, [[18.6, 21.4]]); clad('x', 7, 39, 55, -1); clad('z', 39, 7, 23, -1); clad('z', 55, 7, 23, 1, [[15.6, 18.4]]); clad('z', 46, 47 + MZ, 59 + MZ, -1); clad('z', 58, 47 + MZ, 59 + MZ, 1); clad('x', 59 + MZ, 46, 58, 1);
  tag('C  SECURITY', 15, 3.25, 23.26, 0, 3.2); tag('D  RESEARCH ANNEX', 47, 3.3, 23.26, 0, 4.2); tag('E  MAINTENANCE', 52, 3.3, 46.74 + MZ, Math.PI, 4); tag('SAFE ROOM', 52, 2.75, 46.72 + MZ, Math.PI, 2, '#8fe0bd'); tag('SERVERS', 42, 2.75, 13.2, 0, 1.5); tag('KEY CARD ONLY', 48.9, 1.75, 23.2, 0, 1.2, '#e2a45c');
  sign = new T.Mesh(new T.PlaneGeometry(6, 1.5), patch(new T.MeshStandardMaterial({ map: label('KESTREL', { w: 1024, h: 256, size: 180, sub: 'R E S E A R C H   E N C L A V E', color: '#e9efe9', font: 'Avenir Next, Arial, sans-serif' }), transparent: true, emissive: 0xffffff, emissiveMap: label('KESTREL', { w: 1024, h: 256, size: 180, sub: 'R E S E A R C H   E N C L A V E', color: '#aebdb8', font: 'Avenir Next, Arial, sans-serif' }), emissiveIntensity: .5, roughness: .4 }))); sign.position.set(47, 4.1, 23.3); scene.add(sign);

  // Interior light
  tube(12.3, 17, 2, 'z', .9, 8); tube(18.4, 19.4, 2, 'x', .7, 7); tube(18.5, 13.2, 1.6, 'x', .5, 6, 0xffdfae);
  tube(43, 18, 2.2, 'x', .8, 8); tube(51, 18, 2.2, 'x', .55, 8); for (const x of [42.5, 47, 51.5]) tube(x, 10, 2, 'x', .7, 7, 0xbfe2ff);
  tube(49, 53 + MZ, 2, 'z', .7, 8, 0xffdfae); tube(55, 53 + MZ, 2, 'z', .85, 8, 0xffdfae);
  for (const [x, z] of [[10, 12], [20, 22], [40, 14], [54, 14], [47, 8], [46.8, 22], [52, 48 + MZ], [57, 58 + MZ]]) alarm(x, z, 7);
  lamp(55, 53 + MZ, 2, 4, .8, 0x7fffd8, 'E'); lamp(54.4, 17, 2.2, 4.5, .9, 0xffe2a8, 'E');

  // Yard lamps
  pole(12, 49.5, 1.2, 0, .45, 8); pole(23, 46, 1.3, 0, 1); pole(24, 21.5, 1.3, 0, 1); pole(36.6, 25.5, -1.2, 0, 1); pole(42, 44, 0, 1.2, 1); pole(58, 28, -1.3, 0, .9); pole(30, 60, 0, -1.2, .6, 10); pole(31, 8, 0, 1.2, .7, 10); pole(19.2, 35.6, -1.4, .5, .75, 10); pole(33.4, 56.8, 1.2, -1, .9, 9);
  for (const [x, z, i] of [[13.4, 23.5, .7], [45.2, 23.5, .9], [49.9, 46.5 + MZ, .9]]) { k.box('metal', x, 3.05, z, .34, .12, .5, 0x3b4449); k.box('glowYard', x, 3, z, .24, .05, .36, new T.Color(0xffd7a0).multiplyScalar(8)); lamp(x, z + (z > 40 ? -.4 : .4), 3.1, 6.5, i, 0xffc98a); }
  // Cover: jersey barriers, containers, crates
  barrier(21, 38, 3, 'x'); barrier(25, 32, 3, 'z'); barrier(39, 39, 4, 'x'); barrier(43, 33, 3, 'z'); barrier(32.4, 33.6, 2, 'x'); barrier(52, 42.6, 2, 'x');
  container(32.5, 23.5, 0, blue); container(32.5, 23.5, 0, red, 2.6); container(51.5, 35.5, 0, ochre); container(56.4, 39.4, 1, green); container(31, 5.6, 0, white); container(33.6, 19.2, 1, red); container(29, 41.4, 0, green); container(38.5, 50, 1, blue); container(35, 59, 0, ochre); container(45, 28, 0, white); container(24.5, 55, 1, red); container(26, 16.5, 1, ochre); container(51.2, 29.6, 1, blue);
  crate(12, 31, 1.1); crate(13.2, 31.4, .9, 0, .4); crate(21.8, 27.3, 1.1); crate(22.9, 27, .9, 0, .3); crate(40.6, 25, 1.1); crate(53.2, 26, 1); crate(41.2, 50.6, 1.1); crate(41.3, 49.4, .9); crate(30, 49.5, 1.1); crate(31.2, 50, .9, 0, .5); crate(35.4, 8.5, 1.2); crate(19.5, 44.5, 1.1);
  // The long south yard on the way to maintenance: broken cover, nothing to stop a run in a straight line for long.
  container(53, 50.5, 0, green); container(43.5, 57, 1, red); barrier(50, 62, 3, 'x'); barrier(56.6, 57.5, 2, 'z'); crate(47.6, 52, 1.1); crate(48.5, 52.4, .9, 0, .4); crate(57.4, 64.5, 1); container(30, 70, 1, white); container(38.5, 77.5, 0, blue); crate(26, 66, 1.1); barrier(34, 64, 3, 'z'); container(19, 74, 0, ochre); crate(42, 71, 1.1);
  pole(44, 63, 1.2, 0, .8, 9); pole(30, 79, 0, -1.2, .6, 10); pole(57.6, 52, -1.2, 0, .5, 8);
  // Service van, left where the night shift parked it
  { const x = 13, z = 55, body = 0x7f8e88; k.box('metal', x, .5, z - .3, 2, 1.75, 4.3, body, { bevel: .1 }); k.box('metal', x, .5, z + 2.3, 1.96, .85, 1.1, body, { bevel: .1 }); k.box('rubber', x, 1.35, z + 1.86, 1.75, .75, .5, 0x1a2326, { bevel: .08 }); for (const s of [-1, 1]) { k.box('rubber', x + s * 1.005, 1.4, z + 1.1, .02, .6, 1, 0x1a2326); k.box('plain', x + s * .7, .85, z + 2.86, .34, .18, .03, 0xc9cfc4); for (const q of [-1.6, 1.6]) k.pipe('rubber', [x + s * .78, .36, z + q], [x + s * 1.02, .36, z + q], .36, 0x101213, 18); } solid(x, z + .2, 2.1, 5.4, 2.25); }
  fence(23, 49, 23, 62.5 + MZ); fence(16, 24.6, 20.6, 24.6);

  // Security furniture. The card lies on the middle desk.
  desk(15, 18.2, 1.8, .85, 1); desk(19.3, 17.2, 2.6, .8, 3); lamp(19.3, 17.8, 1.6, 3, .5, 0x6fd8c8); desk(12, 12.4, 3, .8, 3); lamp(12, 13, 1.6, 3, .5, 0x6fd8c8);
  for (let i = 0; i < 5; i++) k.box('metal', 17 + i * .62, 0, 11.5, .58, 1.95, .5, i % 2 ? 0x4b6266 : 0x42585c, { bevel: .02 }); solid(18.3, 11.5, 3.1, .6, 2);
  crate(10.2, 21.8, 1); crate(20, 13.9, .8);
  // Annex: server aisles, terminal, laboratory benches and holding tanks
  for (const z of [8.1]) for (let x = 40.4; x < 54.4; x += 1.02) { if (x > 45.6 && x < 48.4) continue; k.box('metal', x, 0, z, .96, 2.2, .85, 0x22292c, { bevel: .02 }); for (let y = .25; y < 2.1; y += .16) { k.box('rubber', x, y, z + .425, .84, .12, .01, y * 50 % 3 > 1.4 ? 0x2a3438 : 0x161c1f); if (R() < .7) k.box('glowRoom', x - .36 + R() * .7, y + .05, z + .434, .025, .02, .004, R() < .75 ? new T.Color(.2, 2.6, 1.8) : new T.Color(3, 1.2, .2)); } }
  solid(42.9, 8.1, 6, .9, 2.2); solid(51.4, 8.1, 5.6, .9, 2.2); desk(47, 9.2, 2.2, .85, 2); lamp(47, 9.8, 1.6, 3, .6, 0x62e0d0);
  desk(43.4, 20.2, 2.6, .9, 2); desk(43.4, 16.4, 2.6, .9, 1); desk(51.2, 15.2, 2.4, .8, 2);
  for (const [x, z] of [[40.3, 18.4], [40.3, 20.8], [48.3, 15]]) { k.cyl('metal', x, 0, z, .75, .5, 0x434f53, .7, 28); k.cyl('glass', x, .5, z, .62, 2, 0xffffff, .62, 28); k.cyl('metal', x, 2.5, z, .7, .35, 0x434f53, .75, 28); k.cyl('glowRoom', x, .5, z, .5, .03, new T.Color(.4, 2.4, 1.6), .5); lamp(x, z, 1.4, 4, .55, 0x57f0b8); solid(x, z, 1.35, 1.35, 2.6, { glass: true }); }
  // Maintenance: generator, bench, pipes, the locked service shutter
  k.box('metal', 49, .12, 56.4 + MZ, 2.8, 1.5, 1.5, 0x8a6a22, { bevel: .06 }); k.box('metal', 49, 0, 56.4 + MZ, 3, .16, 1.7, 0x2d3437); k.cyl('metal', 49.8, 1.6, 56.4 + MZ, .13, 1.9, 0x39423f); solid(49, 56.4 + MZ, 3, 1.7, 1.65); desk(48, 50 + MZ, 2.6, .9, 0); crate(56.6, 57.6 + MZ, 1.1); crate(55.4, 57.7 + MZ, .9, 0, .3);
  for (let i = 0; i < 3; i++) k.pipe('metal', [46.4, 2.9 + i * .18, 48 + MZ + i], [57.6, 2.9 + i * .18, 48 + MZ + i], .07, i % 2 ? 0x7c5a3a : 0x76868a); k.box('ribbed', 53.6, 0, 58.78 + MZ, 3, 2.6, .08, 0x9b8f6a); k.box('metal', 57.62, .75, 53 + MZ, .3, 1.3, .9, 0x50605f, { bevel: .03 }); k.box('metal', 57.2, 0, 50 + MZ, .8, 1, 2, 0x4a5a5e, { bevel: .03 }); solid(57.2, 50 + MZ, .8, 2, 1);

  }
  for (const L of LOCKERS) { const sx = Math.sin(L.yaw), cz = Math.cos(L.yaw), ac = Math.abs(cz) > .5, w = ac ? .84 : .58, d = ac ? .58 : .84, at = (o, f, y, a, b, h, c, m = 'metal') => k.box(m, L.x + cz * o + sx * f, y, L.z - sx * o + cz * f, ac ? a : b, h, ac ? b : a, c); k.box('metal', L.x, .06, L.z, w, 2.04, d, 0x2c5f66, { bevel: .015 }); k.box('metal', L.x, 0, L.z, w - .06, .08, d - .06, 0x1c2427);
    for (const o of [-.205, .205]) { at(o, .292, .12, .385, .022, 1.92, 0x39777d); for (let i = 0; i < 5; i++) at(o, .305, 1.55 + i * .055, .24, .012, .022, 0x0b1214); at(o * .22, .315, .98, .022, .03, .17, 0xc8d0cc); } at(0, .306, 1.90, .34, .014, .035, new T.Color(0x5fe0cc).multiplyScalar(2.2), 'glowYard'); at(0, .315, 1.06, .05, .03, .05, new T.Color(0x5fe0cc).multiplyScalar(1.6), 'glowYard'); solid(L.x, L.z, w, d, 2.1, { locker: L }); }
  if (!L) faces.find(f => f.axis === 'x' && f.at === 13).open.push([43.2, 44.2]); // the staff list hangs here
  const TH = n => L?.THEME ? L.THEME[n] ?? L.THEME.any ?? 'none' : { SECURITY: 'office', 'SERVER ROOM': 'lab', 'RESEARCH ANNEX': 'lab', MAINTENANCE: 'plant' }[n] ?? 'none';
  dress.rooms(faces, [...ROOMS.map(q => L ? q : [q[0], q[1], q[2], q[3], q[4]]), ...(L?.HALLS || [])], TH, H); if (!L) { k.box('metal', 43.72, 1.45, 13.18, 1.32, .72, .03, 0x8a979a); dress.decal('roster', 43.72, 1.81, 13.205, 1.24, .62, 0, 0xffffff); }
  if (L?.FILL) dress.furnish(L.FILL, TH, [...L.KEYS, ...L.START, ...L.ITEMS.map(q => [q[1], q[2]]), ...L.HIDES, ...L.LOCKERS, ...(L.CUTS || []).map(q => [q[0], q[1], 2]), ...(L.ROAM || []), ...(L.REFUGE || []), ...(L.WASH || []), ...(L.GRIT || [])], solid, faces); if (L?.STRIPS) dress.strips(faces, ...L.STRIPS);
  mats.glowSign.map = mats.decal.map; if (!L) { dress.sign('exit', 47, 2.66, 22.82, .52, .22, Math.PI, 1.1); dress.sign('exit', 15, 2.66, 22.82, .52, .22, Math.PI, 1.1); for (let x = 40.4; x < 54.4; x += 1.02) if (!(x > 45.6 && x < 48.4)) dress.rack(x, 8.1, .96, 2.2, .85); dress.machine(49, 56.4 + MZ, 2.8, 1.5, 1.62, .16); }
  for (const m of Object.values(mats)) if (m?.isMeshStandardMaterial) m.userData.hole = 'h';
  k.build(scene, mats);

  // Doors
  const leaf = patch(new T.MeshStandardMaterial({ ...textures.metal, color: 0x8fa09f, roughness: .45, metalness: .3 })), haz = patch(new T.MeshStandardMaterial({ ...textures.ribbed, color: 0x9b8f6a, roughness: .5, metalness: .3 }));
  for (const d of doors) {
    const g = new T.Group(), n = d.w > 1.8 && d.kind === 'door' ? 2 : 1; d.leaves = [];
    for (let i = 0; i < n; i++) { const w = d.w / n, geo = new T.BoxGeometry(w, d.h, .1), uv = geo.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * w * .5, uv.getY(q) * d.h * .5); const m = new T.Mesh(geo, d.kind === 'shutter' ? haz : leaf); m.position.set(n > 1 ? (i - .5) * w : 0, d.h / 2, 0); m.userData.x = m.position.x; m.userData.s = n > 1 ? (i ? 1 : -1) * w : w; m.castShadow = m.receiveShadow = true; g.add(m); d.leaves.push(m); }
    d.led = new T.Mesh(new T.BoxGeometry(.12, .2, .46), new T.MeshBasicMaterial({ color: 0xffffff })); d.led.position.set(d.w / 2 + .28, 1.25, 0); g.add(d.led);
    g.position.set(d.x, 0, d.z); g.rotation.y = d.axis === 'x' ? 0 : Math.PI / 2; scene.add(g); d.g = g;
  }
  survey(doors, solids); for (const d of doors) if (L?.FIRM?.includes(d.name)) d.big = false; /* the leaf goes, the wall round it holds */ const breach = makeBreach(scene, mats);
  // The reinforced door Ray drops behind him
  const gates = (L ? L.GATES || [] : [['seal', 52, 47 + MZ, 'x', 3]]).map(([name, x, z, axis, w, h = 2.4]) => { const m = new T.Mesh(new T.BoxGeometry(axis === 'x' ? w : .16, h, axis === 'x' ? .16 : w), haz); m.castShadow = true; m.position.set(x, h * 1.5 - .05, z); scene.add(m); return { name, x, z, axis, m, h, down: 0, want: false, hp: 1, s: solid(x, z, axis === 'x' ? w : .3, axis === 'x' ? .3 : w, 9, { on: false, gate: name }) }; });
  // Panes that break during the stage
  for (const q of Object.values(panes)) { const len = q.b - q.a, mid = (q.a + q.b) / 2, m = new T.Mesh(new T.BoxGeometry(q.axis === 'x' ? len : .04, 1.28, q.axis === 'x' ? .04 : len), patch(new T.MeshStandardMaterial({ color: 0x9fc4c6, transparent: true, opacity: .22, roughness: .05, depthWrite: false }))); q.x = q.axis === 'x' ? mid : q.at; q.z = q.axis === 'x' ? q.at : mid; m.position.set(q.x, 1.76, q.z); scene.add(m); q.m = m; q.set = broken => { q.broken = broken; m.visible = !broken; q.s.glass = !broken; q.s.h = broken ? 1.05 : 9; q.s.vault = broken; }; }
  const cardM = new T.Mesh(new T.BoxGeometry(.2, .012, .13), new T.MeshBasicMaterial({ color: new T.Color(.5, 2.2, 1.6) })); cardM.position.set(...(L ? [0, -5, 0] : [15.2, .785, 18.4])); scene.add(cardM);

  const ground = new T.Mesh(new T.PlaneGeometry(L?.ground || 190, L?.ground || 190).rotateX(-Math.PI / 2), patch(new T.MeshStandardMaterial({ map: textures.asphalt.map, normalMap: textures.asphalt.normalMap }), { ground: true })); ground.position.set(32, 0, 33); ground.receiveShadow = true; scene.add(ground);
  if (!L?.indoor) plants(scene); bake(); sky(scene);
  return { mats, breach, doors, gates, panes, cardM, ground, sign, placed: dress.placed };
}

function plants(scene) {
  // One arched frond; leaflets carry uv.y as wind weight.
  const frond = (len, n, droop, wide) => { const p = [], u = [], ix = []; for (let i = 0; i < n; i++) { const t = (i + .5) / n, z = len * t * (1 - .12 * t * droop), y = len * (.42 * t - droop * t * t), l = wide * Math.sin(Math.PI * Math.min(1, t * .92 + .06)) + .04; for (const s of [-1, 1]) { const o = p.length / 3, w = .028 + .018 * (1 - t); p.push(0, y, z - w, 0, y, z + w, s * l * .55, y + .03 - l * .1, z + l * .34 + w, s * l, y - l * .36, z + l * .62); u.push(0, t * .7, 0, t * .7, 0, t * .85 + .1, 0, t * .9 + .25); ix.push(o, o + 1, o + 2, o + 2, o + 3, o); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const leaf = c => patch(new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: .42 }), { wind: true }), q = new T.Quaternion(), m4 = new T.Matrix4(), list = { palm: [], fern: [] }, trunks = [];
  const bare = (x, z) => !!L?.bare?.(x, z), palm = (x, z, h) => { if (bare(x, z)) return; const lean = (R() - .5) * .9; trunks.push([x, z, h, lean]); const n = 15; for (let i = 0; i < n; i++) { q.setFromEuler(new T.Euler(-(i % 3) * .34 + .22, i / n * 6.283 + R() * .3, 0, 'YXZ')); list.palm.push(m4.compose(new T.Vector3(x + lean, h, z), q, new T.Vector3(1, 1, 1).multiplyScalar(.85 + R() * .4)).clone()); } };
  const fern = (x, z, s) => { if (bare(x, z)) return; const n = 9; for (let i = 0; i < n; i++) { q.setFromEuler(new T.Euler(-.5 - R() * .45, i / n * 6.283 + R() * .4, 0, 'YXZ')); list.fern.push(m4.compose(new T.Vector3(x, 0, z), q, new T.Vector3(s, s, s)).clone()); } };
  // Forest wall all the way round, denser in the west, with clearings where Ray walks
  const open = (x, z) => !inside({ x, z }) && !HIDES.some(h => Math.hypot(h[0] - x, h[1] - z) < 1.2) && !solids.some(s => x > s.x0 - 1.1 && x < s.x1 + 1.1 && z > s.z0 - 1.1 && z < s.z1 + 1.1 && s.x1 - s.x0 < 30 && s.z1 - s.z0 < 30);
  for (let i = 0; i < 17; i++) { const a = i / 17; palm(1 + a * 62, 1.2 + R() * 1.4, 5 + R() * 3); palm(1 + a * 62, D - 2 + R() * 1.4, 5 + R() * 3); } for (let i = 0; i < (D - 2) / 4; i++) { palm(1.6 + R() * 1.6, 2 + i * 4, 5 + R() * 3.5); palm(61.4 + R() * 1.4, 2 + i * 4, 5 + R() * 3); }
  for (const [x, z] of L ? L.PALMS || [] : [[6.4, 55.6], [8.6, 51.2], [5.8, 47.4], [10.8, 46.4], [15, 49.6], [17.4, 59.4], [20.4, 52.4], [7.4, 42.4], [13.6, 42.8], [17.8, 40.6], [6, 37.6], [10.6, 37.2], [15.4, 36], [8, 32.8], [17.6, 32.4], [6.2, 27.4], [11.4, 26.6], [6.4, 20.6], [6.2, 13.6], [12, 7.4], [18, 6.6], [24, 5.6]]) if (open(x, z)) palm(x, z, 5 + R() * 3.5);
  // Rainforest: broad crowns on tall trunks, close together outside the fence line and thinner where Ray walks.
  const giants = [], clump = (n, seed) => { const r = rng(seed), p = [], u = [], ix = []; for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.acos(1 - 1.5 * r()), d = .62 + r() * .42, c = [Math.sin(b) * Math.cos(a) * d, Math.cos(b) * d * .62, Math.sin(b) * Math.sin(a) * d], l = .27 + r() * .20, t = r() * 6.283, h = -.25 - r() * .5, f = [Math.cos(t) * l, h * l, Math.sin(t) * l], s = [-Math.sin(t) * l * .34, 0, Math.cos(t) * l * .34], o = p.length / 3; p.push(c[0], c[1], c[2], c[0] + f[0] * .5 + s[0], c[1] + f[1] * .3, c[2] + f[2] * .5 + s[2], c[0] + f[0] * .5 - s[0], c[1] + f[1] * .3, c[2] + f[2] * .5 - s[2], c[0] + f[0], c[1] + f[1], c[2] + f[2]); u.push(0, 0, 0, .1, 0, .1, 0, .25); ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  for (let i = 0; i < (L ? 132 : 300); i++) { const s = i % 4, a = s < 2 ? R() * (D + 12) - 7 : R() * 78 - 7, o = R() ** 1.4 * 13; const G = [s === 0 ? -o + .6 : s === 1 ? 63.6 + o : a, s === 2 ? -o + .2 : s === 3 ? D - .2 + o : a, 9 + R() * 7 + o * .35, .20 + R() * .22]; if (!bare(G[0], G[1])) giants.push(G); }
  if (L?.far) for (const [x, z] of L.far) giants.push([x, z, 9 + R() * 7, .22 + R() * .2]);
  for (const [x, z] of L ? L.TREES || [] : [[4.9, 60.4], [12.4, 61], [17.6, 54.6], [10.6, 53.8], [5, 50], [18.2, 47.6], [14.6, 44.4], [9.6, 42.2], [5.2, 40.2], [18.6, 38.2], [12, 35.4], [5.2, 31], [13.2, 28.4], [8.6, 24], [5.2, 9.6], [9.4, 6.2], [15, 5], [21.6, 8.6]]) if (open(x, z)) { giants.push([x, z, 9.5 + R() * 4, .22 + R() * .12]); solid(x, z, .62, .62, 9, { thin: true }); }
  { const bk = patch(new T.MeshStandardMaterial({ ...textures.concrete, color: 0x43382c, roughness: .9 })), trunk = new T.CylinderGeometry(.62, 1.25, 1, 9, 5).translate(0, .5, 0), P = trunk.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + .55 * Math.max(0, Math.sin(a * 3)) * Math.exp(-y * 14) + .08 * Math.sin(a * 5 + y * 9); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } trunk.computeVertexNormals();
    const crowns = [[], [], [], [], [], []], near = [], far = []; for (const [x, z, h, r] of giants) { const inn = x > 3 && x < 61 && z > 2 && z < D - 2; (inn ? near : far).push(m4.compose(new T.Vector3(x, -.05, z), q.setFromEuler(new T.Euler((R() - .5) * .07, R() * 6, (R() - .5) * .07)), new T.Vector3(r, h, r)).clone()); for (let c = 0; c < (inn ? 4 : 2); c++) { const s = (inn ? 1.9 : 2.3) + R() * 1.5, a = R() * 6.283, d = c ? 1 + R() * 1.4 : 0; crowns[Math.abs((c + x * 7 | 0) % 3) + (inn ? 0 : 3)].push(m4.compose(new T.Vector3(x + Math.cos(a) * d, h - .6 + (c ? -R() * 1.9 : .5), z + Math.sin(a) * d), q.setFromEuler(new T.Euler(0, R() * 6, 0)), new T.Vector3(s, s * .85, s)).clone()); } }
    for (const [L, cast] of [[near, true], [far, false]]) { const I = new T.InstancedMesh(trunk, cast ? bk : new T.MeshBasicMaterial({ color: new T.Color(.0040, .0052, .0060) }), L.length); L.forEach((m, i) => I.setMatrixAt(i, m)); I.castShadow = cast; I.receiveShadow = cast; I.computeBoundingSphere(); I.userData.noMirror = !cast; scene.add(I); }
    const lm = leaf(0x24371f), core = new T.IcosahedronGeometry(.80, 1), cm = new T.MeshBasicMaterial({ color: new T.Color(.0022, .0036, .0034) }), dark = new T.MeshBasicMaterial({ color: new T.Color(.0045, .0078, .0066), side: T.DoubleSide }); { const P = core.attributes.position; for (let i = 0; i < P.count; i++) { const k = .86 + .2 * Math.sin(P.getX(i) * 9 + P.getZ(i) * 7) * Math.sin(P.getY(i) * 8); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * .6, P.getZ(i) * k); } }
    crowns.forEach((C, v) => { for (const side of [0, 1, 2, 3]) { const L = C.filter(m => (m.elements[12] > 32 ? 1 : 0) + (m.elements[14] > 33 ? 2 : 0) === side); if (!L.length) continue; for (const [geo, mt] of [[core, cm], [clump(130, 40 + v), v < 3 ? lm : dark]]) { const I = new T.InstancedMesh(geo, mt, L.length); L.forEach((m, i) => I.setMatrixAt(i, m)); I.receiveShadow = false; I.castShadow = false; I.computeBoundingSphere(); I.boundingSphere.radius += .8; I.userData.noMirror = true; scene.add(I); } } }); }
  // Hiding clumps: a ring of tall, upright fronds round a dense heart, high enough to close over a crouching man (about 1.3 m).
  const bush = (x, z, s, lift) => { if (bare(x, z)) return; const n = 11; for (let i = 0; i < n; i++) { q.setFromEuler(new T.Euler(-lift - R() * .35, i / n * 6.283 + R() * .5, 0, 'YXZ')); list.fern.push(m4.compose(new T.Vector3(x, 0, z), q, new T.Vector3(s, s * (1.15 + R() * .2), s)).clone()); } };
  for (const [x, z] of HIDES) { bush(x, z, 1.75 + R() * .3, .95); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + R() * .6, d = .75 + R() * .45; bush(x + Math.cos(a) * d, z + Math.sin(a) * d, 1.45 + R() * .45, .75); } }
  for (let i = 0; i < 260; i++) { const west = i < 150, x = west ? 4 + R() * 17 : R() * 64, z = west ? 24 + R() * (D - 27) : R() < .5 ? 2 + R() * 2.4 : D - 4.2 + R() * 2.4; if (open(x, z)) fern(x, z, .35 + R() * .5); } for (let i = 0; i < 60; i++) fern(R() < .6 ? 3.4 + R() * 3 : 59.6 + R() * 1.5, R() * (D - 2), .5 + R() * .6);
  for (const [name, geo, c] of [['palm', frond(2.9, 24, .62, .62), 0x2d4a2c], ['fern', frond(1.05, 16, .55, .30), 0x3a5c30]]) { const tiles = new Map(), material = leaf(c); for (const m of list[name]) { const key = (m.elements[12] / 11 | 0) + ',' + (m.elements[14] / 11 | 0); tiles.has(key) ? tiles.get(key).push(m) : tiles.set(key, [m]); }
    // One batch per 11 m tile, so what is behind the camera is not drawn. Sway stays inside the padded bounds.
    for (const t of tiles.values()) if (t.length) { const I = new T.InstancedMesh(geo, material, t.length); t.forEach((m, i) => I.setMatrixAt(i, m)); I.castShadow = name === 'palm'; I.receiveShadow = true; I.computeBoundingSphere(); I.boundingSphere.radius += .8; I.userData.noMirror = name === 'fern'; scene.add(I); } }
  const bark = patch(new T.MeshStandardMaterial({ ...textures.concrete, color: 0x55483a, roughness: .95 })); for (const [x, z, h, lean] of trunks) { const c = new T.CatmullRomCurve3([new T.Vector3(x, -.1, z), new T.Vector3(x + lean * .25, h * .5, z), new T.Vector3(x + lean, h, z)]), m = new T.Mesh(new T.TubeGeometry(c, 10, .15, 8), bark); m.castShadow = true; scene.add(m); if (x > EDGE.x0 && x < EDGE.x1 && z > EDGE.z0 && z < EDGE.z1) solid(x, z, .4, .4, 9, { thin: true }); }
}
// Waist-high ferns Ray can vanish in.
export const HIDES = L ? L.HIDES : [[8, 58.2], [7.2, 53.4], [11.2, 51.6], [7.6, 48.8], [12.6, 46.6], [8.6, 44.6], [16.2, 45.6], [9, 39.8], [13.4, 39], [6.4, 34.8], [10.2, 34], [16, 34.2], [8.4, 29.6], [14.8, 28.6], [19.6, 30.6], [6.4, 24.4], [6.6, 17.4], [7, 10.2], [27.2, 37.2], [31, 37.6], [37, 43.4], [40.4, 41.4], [45.4, 38.4], [49, 40.2], [57.6, 34.8], [57, 23.6], [37.2, 20], [27, 25.6], [47.2, 31.6], [33, 54.6], [41.4, 56.8], [25.2, 8.4], [57, 44.4], [41, 63.4], [55.4, 61], [47, 66.2], [27.6, 61.4], [33.4, 72.4], [22, 79.6], [12, 70], [9, 80.4], [58, 56.6]];
// Tall steel lockers: x, z, facing.
export const LOCKERS = (L ? L.LOCKERS : [[9.62, 13.8, Math.PI / 2], [20.4, 22.3, -Math.PI / 2], [54.4, 20.6, -Math.PI / 2], [39.6, 11.2, Math.PI / 2], [46.6, 53 + MZ, Math.PI / 2], [45, 29.72, 0], [28, 43.1, 0], [51.5, 37.22, 0]]).map(([x, z, yaw]) => ({ x, z, yaw, fx: x + Math.sin(yaw) * .72, fz: z + Math.cos(yaw) * .72 }));
export const hidden = p => !!p.locker || HIDES.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.35);

// ---- light field: direct light with real wall shadows, then diffusion through doorways as bounce light
const PX = 6, BW = W * PX, BH = D * PX; let cpuN, cpuE;
function bake() {
  const G = 8, gw = W * G, gh = D * G, occ = new Uint8Array(gw * gh), openings = new Uint8Array(gw * gh);
  for (const s of solids) if (s.h > 2 && !s.glass && !s.thin && s.on) for (let z = Math.max(0, Math.floor(s.z0 * G)); z < Math.min(gh, s.z1 * G); z++) for (let x = Math.max(0, Math.floor(s.x0 * G)); x < Math.min(gw, s.x1 * G); x++) (s.door ? openings : occ)[z * gw + x] = 1;
  const run = set => {
    const C = new Float32Array(BW * BH * 4), L = new Float32Array(BW * BH * 4), shut = set === 'N';
    const hit = (x, z) => { const i = (z * G | 0) * gw + (x * G | 0); return occ[i] || shut && openings[i]; };
    for (const l of lamps) if (l.set === set) {
      const x0 = Math.max(0, Math.floor((l.x - l.r) * PX)), x1 = Math.min(BW - 1, (l.x + l.r) * PX), z0 = Math.max(0, Math.floor((l.z - l.r) * PX)), z1 = Math.min(BH - 1, (l.z + l.r) * PX);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const px = (x + .5) / PX, pz = (z + .5) / PX, d = Math.hypot(px - l.x, pz - l.z); if (d > l.r) continue; let v = 0;
        for (let s = 0; s < 3; s++) { const lx = l.x + (s - 1) * .22, lz = l.z + (s === 1 ? .22 : -.12), n = Math.ceil(d * 5); let ok = 1; for (let t = 1; t < n; t++) if (hit(lx + (px - lx) * t / n, lz + (pz - lz) * t / n)) { ok = 0; break; } v += ok; }
        if (!v) continue; const f = v / 3 * (1 - d / l.r) ** 2 / (1 + d * d / (l.h * l.h * .55)), i = (z * BW + x) * 4, w = f * (l.c.r + l.c.g + l.c.b), D3 = Math.hypot(l.x - px, l.h - 1, l.z - pz);
        C[i] += l.c.r * f; C[i + 1] += l.c.g * f; C[i + 2] += l.c.b * f; L[i] += (l.x - px) / D3 * w; L[i + 1] += (l.h - 1) / D3 * w; L[i + 2] += (l.z - pz) / D3 * w; L[i + 3] += l.h * w;
      }
    }
    let lw = W * 2, lh = D * 2, A = new Float32Array(lw * lh * 3), B; const wallAt = new Uint8Array(lw * lh); for (let z = 0; z < lh; z++) for (let x = 0; x < lw; x++) { wallAt[z * lw + x] = hit(x / 2 + .25, z / 2 + .25) ? 1 : 0; for (let k = 0; k < 3; k++) { let s = 0; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += C[((z * 3 + a) * BW + x * 3 + b) * 4 + k]; A[(z * lw + x) * 3 + k] = s / 9; } }
    const src = A.slice(); for (let it = 0; it < 22; it++) { B = new Float32Array(A.length); for (let z = 1; z < lh - 1; z++) for (let x = 1; x < lw - 1; x++) { const i = z * lw + x; if (wallAt[i]) continue; for (let k = 0; k < 3; k++) { let s = 0, n = 0; for (const j of [i - 1, i + 1, i - lw, i + lw]) if (!wallAt[j]) { s += A[j * 3 + k]; n++; } B[i * 3 + k] = n ? (s / n * .955 * .86 + src[i * 3 + k] * .14) : 0; } } A = B; }
    for (let z = 0; z < BH; z++) for (let x = 0; x < BW; x++) { const i = (z * BW + x) * 4, u = clamp(x / 3 - .33, 0, lw - 1.01), v = clamp(z / 3 - .33, 0, lh - 1.01), a = u | 0, b = v | 0, fu = u - a, fv = v - b; let w = L[i + 3] > 0 ? C[i] + C[i + 1] + C[i + 2] : 0; const dir = w ? [L[i] / w, L[i + 1] / w, L[i + 2] / w, L[i + 3] / w] : [0, 1, 0, 3.4];
      for (let k = 0; k < 3; k++) { let s = 0, n = 0; for (const [p, q, g] of [[a, b, (1 - fu) * (1 - fv)], [a + 1, b, fu * (1 - fv)], [a, b + 1, (1 - fu) * fv], [a + 1, b + 1, fu * fv]]) if (!wallAt[q * lw + p]) { s += A[(q * lw + p) * 3 + k] * g; n += g; } C[i + k] += n > .01 ? s / n * .5 : 0; } const t = C[i] + C[i + 1] + C[i + 2], m = t ? w / t : 0; L[i] = dir[0] * m; L[i + 1] = dir[1] * m + (1 - m) * .5; L[i + 2] = dir[2] * m; L[i + 3] = dir[3]; C[i + 3] = 1; }
    const tex = a => { const h = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) h[i] = T.DataUtils.toHalfFloat(a[i]); const t = new T.DataTexture(h, BW, BH, T.RGBAFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };
    return [tex(C), tex(L), C];
  };
  const n = run('N'), e = run('E'); U.bakeN.value = n[0]; U.dirN.value = n[1]; U.bakeE.value = e[0]; U.dirE.value = e[1]; cpuN = n[2]; cpuE = e[2]; U.size.value.set(W, D); INS.forEach((r, i) => U.room.value[i].set(...r));
}
// What the enemies' eyes read is exactly what is drawn.
export function lightAt(p) { const i = (clamp(p.z * PX | 0, 0, BH - 1) * BW + clamp(p.x * PX | 0, 0, BW - 1)) * 4, l = a => a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; return (inside(p) ? 0 : U.dusk.value * .07) + l(cpuN) * (inside(p) ? U.power.value : 1) + l(cpuE) * U.red.value * .8; }

function sky(scene) {
  const m = new T.Mesh(new T.SphereGeometry(100, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { time: U.time, flash: sky.flash, dusk: U.dusk, open: { value: L?.seaZ > 0 ? 1 : 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float time,flash,dusk,open;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 r=normalize(d);vec2 p=r.xz/(abs(r.y)+.18)*1.3+time*.006;float c=n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.14+n(p*9.)*.07;vec3 M=normalize(vec3(-.62,.42,-.45));float m=dot(r,M);float up=max(r.y,0.),west=.5+.5*r.x,k=smoothstep(.35,.8,c);vec3 nig=mix(vec3(.0045,.0085,.015),vec3(.012,.019,.028),k),top=mix(vec3(.024,.030,.066),vec3(.075,.050,.070),k),hor=mix(vec3(.070,.046,.072),vec3(.62,.215,.070),west*west);
 vec3 day=mix(top,hor,exp(-up*5.5));day+=vec3(.55,.16,.045)*k*exp(-up*4.)*west*west*.8;day=mix(day,day*vec3(.55,.5,.62),smoothstep(.5,.75,c)*.6);vec3 s=mix(nig,day,dusk);s+=vec3(.11,.15,.19)*pow(max(m,0.),26.)*(1.2-c)*(1.-dusk);m=mix(m,-1.,step(.75,dusk));s+=vec3(1.9,2.,1.9)*smoothstep(.9994,.9997,m)*smoothstep(.75,.35,c);s+=vec3(.35,.42,.55)*flash*(.3+c);{float a=atan(r.z,r.x)*20.,e=r.y/length(r.xz),t1=.17+.10*n(vec2(a*.7,3.))+.045*n(vec2(a*3.1,7.))+.022*n(vec2(a*11.,1.)),t2=.11+.09*n(vec2(a*1.1,13.))+.05*n(vec2(a*4.7,17.))+.02*n(vec2(a*14.,5.));float sea=open*smoothstep(-.05,-.45,r.z/length(r.xz));t1=mix(t1,t1*.42-.045,sea);t2=mix(t2,-.02,sea);s=mix(s,vec3(.0030,.0052,.0075)+vec3(.02,.025,.03)*flash,smoothstep(.012,-.004,e-t1));s=mix(s,vec3(.0012,.0022,.0032),smoothstep(.008,-.004,e-t2));}gl_FragColor=vec4(s,1.);}` })); m.position.set(32, 0, 33); scene.add(m); m.renderOrder = -1;
}
sky.flash = { value: 0 }; export const skyFlash = sky.flash;

// ---- collision, sight, routes
export function move(p, dx, dz, r, who) {
  const far = Math.hypot(dx, dz); if (!(far < 3)) return; // no real step is this long; a broken one must not hang the page
  const n = Math.max(1, Math.ceil(far / .15)); for (let s = 0; s < n; s++) { p.x += dx / n; p.z += dz / n;
    for (const b of solids) { if (!b.on || who && pass_(b, who)) continue; const cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez); if (d >= r) continue; if (d > 1e-5) { p.x = cx + ex / d * r; p.z = cz + ez / d * r; } else { const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = Math.min(...o), i = o.indexOf(m); if (i === 0) p.x = b.x0 - r; if (i === 1) p.x = b.x1 + r; if (i === 2) p.z = b.z0 - r; if (i === 3) p.z = b.z1 + r; } } }
  p.x = clamp(p.x, EDGE.x0, EDGE.x1); p.z = clamp(p.z, EDGE.z0, EDGE.z1);
}
const pass_ = (b, who) => who === 'raptor' && (b.vault || b.pane) || who === 'small' && b.thin; // animals go straight over a low sill
// Can a body actually reach from a to b at chest height? Like sight, but an intact pane, a door or a frame stops it too; only a broken sill can be reached over.
export function clear(a, b, h = 1) {
  const dx = b.x - a.x, dz = b.z - a.z; for (const s of solids) { if (!s.on || s.vault || s.h < h) continue; let t0 = 0, t1 = 1; for (const [o, d, lo, hi] of [[a.x, dx, s.x0, s.x1], [a.z, dz, s.z0, s.z1]]) { if (Math.abs(d) < 1e-8) { if (o < lo || o > hi) { t0 = 2; break; } } else { const u = (lo - o) / d, v = (hi - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } } if (t0 <= t1 && t1 > 0 && t0 < 1) return false; } return true;
}
export function sight(a, ah, b, bh) {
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
  for (const s of solids) { if (!s.on && !(s.door) || (s.vault || s.pane) && who === 'raptor' || s.door && (who !== 'rex' || bigDoor(s.door)) && doorPass(s.door, who) || s.gate && who === 'raptor-think') continue; for (let z = Math.max(0, Math.ceil((s.z0 - r) / C - .5)); z <= Math.min(NH - 1, Math.floor((s.z1 + r) / C - .5)); z++) for (let x = Math.max(0, Math.ceil((s.x0 - r) / C - .5)); x <= Math.min(NW - 1, Math.floor((s.x1 + r) / C - .5)); x++) g[z * NW + x] = 1; }
  carve(g, who);
  // Rooms behind doors the big animal cannot fit through are not ground to it. Otherwise it picks a spot in there and stands outside for good.
  if (who === 'rex' && L?.ROAM) { const seen = new Uint8Array(g.length), st = []; for (const [x, z] of L.ROAM) { const [cx, cz] = cell({ x, z }), i = cz * NW + cx; if (!g[i] && !seen[i]) { seen[i] = 1; st.push(i); } } if (st.length) { while (st.length) { const i = st.pop(), x = i % NW; for (const j of [x ? i - 1 : -1, x < NW - 1 ? i + 1 : -1, i - NW, i + NW]) if (j >= 0 && j < g.length && !g[j] && !seen[j]) { seen[j] = 1; st.push(j); } } for (let i = 0; i < g.length; i++) if (!seen[i]) g[i] = 1; } }
  return grids[who] = g;
}
const bigDoor = name => doors.some(d => d.name === name && d.big);
// A door the big animal can break is a way through for it: the ground a body's width either side of the middle is open before the wall is
const carve = (g, who) => { if (who === 'rex') for (const d of doors) if (d.big && !d.lock) for (let a = -.42; a <= .42; a += .2) for (let c = -1.45; c <= 1.45; c += .2) { const x = (d.axis === 'x' ? d.c + a : d.at + c) / C | 0, z = (d.axis === 'x' ? d.at + c : d.c + a) / C | 0; g[z * NW + x] = 0; } return g; };
const doorPass = (name, who) => { const d = doors.find(d => d.name === name); return !d.lock || who === 'guard' && d.lock === 'card'; };
const cell = p => [clamp(p.x / C | 0, 0, NW - 1), clamp(p.z / C | 0, 0, NH - 1)];
export const free = (p, who = 'guard') => { const [x, z] = cell(p); return !grid(who)[z * NW + x]; };
export function nearestFree(p, who) { const g = grid(who), [cx, cz] = cell(p); for (let r = 0; r < 9; r++) { let best = null; for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) { if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r || x < 0 || z < 0 || x >= NW || z >= NH || g[z * NW + x]) continue; const q = { x: (x + .5) * C, z: (z + .5) * C }, d = dist(p, q); if (!best || d < best.d) best = { ...q, d }; } if (best) return best; } return null; }
export function walkable(a, b, who) { const g = grid(who), n = Math.ceil(dist(a, b) / .16); for (let i = 0; i <= n; i++) { const t = i / (n || 1), x = (a.x + (b.x - a.x) * t) / C | 0, z = (a.z + (b.z - a.z) * t) / C | 0; if (g[z * NW + x]) return false; } return true; }
export function route(from, to, who = 'guard') {
  const a = nearestFree(from, who), b = nearestFree(to, who); if (!a || !b) return []; if (walkable(a, b, who)) return [b];
  const g = grid(who), [sx, sz] = cell(a), [tx, tz] = cell(b), S = sz * NW + sx, E = tz * NW + tx, G = new Float32Array(NW * NH).fill(1e9), P = new Int32Array(NW * NH).fill(-1), heap = [], hz = i => { const dx = Math.abs(i % NW - tx), dz = Math.abs((i / NW | 0) - tz); return Math.max(dx, dz) + .4142 * Math.min(dx, dz); };
  const push = (i, f) => { let n = heap.push([f, i]) - 1; while (n) { const p = n - 1 >> 1; if (heap[p][0] <= heap[n][0]) break; [heap[p], heap[n]] = [heap[n], heap[p]]; n = p; } };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let n = 0; for (;;) { let c = 2 * n + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[n][0] <= heap[c][0]) break; [heap[c], heap[n]] = [heap[n], heap[c]]; n = c; } } return top[1]; };
  G[S] = 0; push(S, hz(S)); while (heap.length) { const i = pop(); if (i === E) break; const x = i % NW, z = i / NW | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dz) continue; const u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= NW || v >= NH || g[v * NW + u] || dx && dz && (g[z * NW + u] || g[v * NW + x])) continue; const j = v * NW + u, c = G[i] + (dx && dz ? 1.4142 : 1); if (c < G[j] - 1e-5) { G[j] = c; P[j] = i; push(j, c + hz(j)); } } }
  if (P[E] < 0) return []; const way = []; for (let i = E; i !== -1; i = P[i]) way.push({ x: (i % NW + .5) * C, z: ((i / NW | 0) + .5) * C }); way.reverse(); const out = []; let at = way[0]; for (let i = 1; i < way.length; i++) if (!walkable(at, way[i], who)) { at = way[i - 1]; out.push(at); } out.push(b); return out;
}
