// Where the tunnels touch the hamlet: a hole a man's shoulders wide, a bamboo ladder, a lid of planks, and whatever light there is up there coming through the cracks.
import { T, V, mat, mesh, rod, merge, rng } from './lib.js';
import { NODE, floor, along, air } from './maze.js';
import { clamp, damp, smooth } from '../src/util.js';
// Timber, roots and rungs right in front of the lens thin out, so a prop never hides him. The clay itself does not: the walls are meant to close in
const close = { value: .95 }, done = new Map();
export function closeUp(root, clay) { root.traverse(o => { if (!o.isMesh || o.material === clay || !o.material.isMeshStandardMaterial || o.material.transparent) return; let m = done.get(o.material); if (!m) { const a = o.material, was = a.onBeforeCompile, key = a.customProgramCacheKey?.() ?? ''; m = a.clone(); m.onBeforeCompile = (s, r) => { was?.call(m, s, r); s.uniforms.closeUp = close; s.fragmentShader = 'uniform float closeUp;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{float q=length(vViewPosition)/closeUp;if(q<1.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.45,1.,q))discard;}'); }; m.customProgramCacheKey = () => 'close' + key; done.set(a, m); } o.material = m; }); }
export const SHAFTS = [];
export const NAMES = { v0: 'South field', v1: 'Paddy dyke', v2: 'By the gate', v3: 'Cane edge', v4: 'East fence', v5: 'West field', v6: 'Behind your house', v8: 'The yard', v9: 'Bà Tư\u2019s garden' };
export function buildShafts(S) {
  const G = new T.Group(), wd = mat('wood'), bm = mat('bamboo');
  for (const id of ['v0', 'v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v8', 'v9', 'b5', 'b11']) {
    const n = NODE[id], y = floor(n.x, n.z), top = n.y + n.H - .02, R = rng(n.x * 7 | 0); let sx = 0, sz = 0; for (const e of n.ways) { const q = along(e, e.a === id ? .8 : e.len - .8), l = Math.hypot(q.x - n.x, q.z - n.z) || 1; sx += (q.x - n.x) / l; sz += (q.z - n.z) / l; } const a = Math.hypot(sx, sz) > .2 ? Math.atan2(-sx, -sz) : Math.atan2(sz + .01, -sx), dx = Math.sin(a), dz = Math.cos(a), cx = Math.cos(a), cz = -Math.sin(a), lx = n.x + dx * .33, lz = n.z + dz * .33;
    for (const s of [-.15, .15]) G.add(rod(V(lx + cx * s, y - .03, lz + cz * s), V(lx + cx * s, top, lz + cz * s), .017, bm)); for (let h = .22; h < n.H - .1; h += .27) G.add(rod(V(lx + cx * .19, y + h + (R() - .5) * .02, lz + cz * .19), V(lx - cx * .19, y + h + (R() - .5) * .02, lz - cz * .19), .013, bm));
    // the lid from below. It casts no shadow: the light is let through on purpose
    const lid = new T.Group(), k = new T.Group(); for (let i = 0; i < 8; i++) k.add(mesh(new T.BoxGeometry(.104, .03, .98), wd, -.42 + i * .12 + (R() - .5) * .008, 0, 0, 0, (R() - .5) * .02)); for (const z of [-.25, .28]) k.add(mesh(new T.BoxGeometry(.98, .035, .06), wd, 0, -.032, z)); merge(k, lid, { one: true, shadow: false }); lid.traverse(o => { o.castShadow = false; }); lid.position.set(n.x, top, n.z); S.add(lid);
    const day = new T.Mesh(new T.CircleGeometry(.56, 28).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0, fog: false })); day.position.set(n.x, top + .06, n.z); S.add(day);
    const cg = new T.CylinderGeometry(.34, .44, top - y, 28, 1, true), cone = new T.Mesh(cg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { col: { value: new T.Color() } }, vertexShader: 'varying vec3 p,n,e;varying float d;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;d=length(m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 col;varying vec3 p,n,e;varying float d;void main(){float f=abs(dot(normalize(n),normalize(e))),a=atan(p.x,p.z),s=.55+.45*sin(p.x*52.+p.y*2.)*smoothstep(-1.2,1.2,p.y);gl_FragColor=vec4(col*f*f*s*smoothstep(-1.3,.9,p.y)*smoothstep(.35,1.1,d)*.085,1.);}' })); cone.position.set(n.x, (y + top) / 2, n.z); cone.frustumCulled = false; S.add(cone);
    SHAFTS.push({ id, n, ladder: { x: lx - dx * .02, z: lz - dz * .02, y, cx, cz, step: .27 }, x: n.x, z: n.z, y, top, yaw: a, lid, day, cone, deep: id[0] !== 'v', c: new T.Color() });
  }
  merge(G, S, { chunk: 40 }); return SHAFTS;
}
// What comes down: day, dusk, night, a burning house, the searchlight. s: { col: [r,g,b], k }
export function lightShafts(at, col, k, beam, bounce, free, time) {
  let b = null, m = 5.5; for (const s of SHAFTS) { const d = Math.hypot(at.x - s.x, at.z - s.z), on = d < 14; s.lid.visible = s.day.visible = s.cone.visible = on; if (!on) continue; const q = s.deep ? (.42 + .10 * Math.sin(time * 7 + s.x) + .06 * Math.sin(time * 17.3)) : k; s.c.setRGB(...(s.deep ? [1, .46, .18] : col)); s.day.material.color.copy(s.c).multiplyScalar(3.4 * q); s.cone.material.uniforms.col.value.copy(s.c).multiplyScalar(q); s.k = q; if (d < m) { m = d; b = s; } }
  if (!free) return b; if (!b) { beam.intensity = bounce.intensity = 0; return null; } const f = smooth(5.5, 3.6, m); beam.angle = .27; beam.penumbra = .5; beam.color.copy(b.c); beam.position.set(b.x + .10, b.top + 1.2, b.z + .06); beam.target.position.set(b.x - .03, b.y, b.z - .02); beam.target.updateMatrixWorld(); beam.intensity = 62 * b.k * f; bounce.color.copy(b.c); bounce.position.set(b.x, b.y + .35, b.z); bounce.intensity = .75 * b.k * f; return b;
}
