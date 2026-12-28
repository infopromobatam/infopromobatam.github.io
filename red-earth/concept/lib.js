// Tools for the concept stills: earth cut out of a distance field, limbs that reach a point, and a slow accumulating renderer.
import * as T from '../vendor/three.module.js';
import { rng } from '../src/util.js';
export { T, rng };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), g = (a, b, c) => h3(i + a, j + b, k + c); return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w); };
export const fbm = (x, y, z, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 11; a *= .5; } return s; };

// ---- surface from a distance function: f < 0 is solid
export function iso(f, lo, hi, cell) {
  const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(F.length).fill(-1), P = [], I = [], g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { g[q] = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (g[q] < 0) m |= 1 << q; } if (!m || m === 255) continue;
    let n = 0, x = 0, y = 0, z = 0; for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const r = q | b; if (g[q] < 0 === g[r] < 0) continue; const t = g[q] / (g[q] - g[r]); x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); n++; }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * cell, lo[1] + (j + y / n) * cell, lo[2] + (k + z / n) * cell);
  }
  const st = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let a = 0; a < 3; a++) {
    const [dx, dy, dz] = st[a], p = F[at(i, j, k)] < 0, q = F[at(i + dx, j + dy, k + dz)] < 0; if (p === q) continue; const u = st[(a + 1) % 3], v = st[(a + 2) % 3], c = (s, t) => id[at(i - u[0] * s - v[0] * t, j - u[1] * s - v[1] * t, k - u[2] * s - v[2] * t)], A = c(1, 1), B = c(0, 1), C = c(0, 0), D = c(1, 0); if (A < 0 || B < 0 || C < 0 || D < 0) continue; p ? I.push(A, B, C, A, C, D) : I.push(A, C, B, A, D, C);
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); return G;
}
export const seg = (x, y, z, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1)); return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t), t]; };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };

// ---- surfaces painted from world position, so nothing needs a texture
const NOISE = `float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float nn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*nn(p);p=p*2.03+7.;a*=.5;}return s;}`;
export const KIND = {
  // Laterite: rust-red clay with ochre bands, iron nodules, and the short strokes of the digging hoe
  clay: { c: 'mix(mix(vec3(.205,.072,.030),vec3(.34,.150,.062),fb(w*vec3(.9,2.6,.9))),vec3(.105,.040,.021),smoothstep(.52,.80,fb(w*2.3+4.)))*(.62+.75*nn(w*19.))', h: 'nn(w*vec3(13.,5.5,13.))*.022+nn(w*vec3(5.,3.,5.)+9.)*.03+fb(w*20.)*.020+smoothstep(.62,.80,nn(w*31.))*.005', r: '.93' },
  mud: { c: 'mix(vec3(.060,.028,.016),vec3(.150,.070,.035),fb(w*3.))', h: 'fb(w*7.)*.03', r: 'mix(.16,.75,fb(w*2.+3.))' },
  soil: { c: 'mix(vec3(.034,.024,.017),vec3(.120,.058,.030),fb(w*1.3))*(.55+.9*nn(w*13.))', h: 'fb(w*5.)*.06+fb(w*24.)*.02', r: '.95' },
  rock: { c: 'mix(vec3(.034,.033,.032),vec3(.105,.090,.074),fb(w*1.6))*(.6+.8*nn(w*15.))', h: 'fb(w*vec3(3.,1.2,3.))*.09+fb(w*14.)*.022', r: 'mix(.34,.85,fb(w*1.7+8.))' },
  bark: { c: 'mix(vec3(.012,.011,.010),vec3(.060,.046,.036),fb(w*vec3(7.,1.6,7.)))', h: 'fb(w*vec3(16.,2.4,16.))*.05', r: '.96' },
  thatch: { c: 'mix(vec3(.075,.050,.028),vec3(.235,.165,.090),fb(w*vec3(26.,5.,26.)))', h: 'fb(w*vec3(60.,8.,60.))*.03', r: '1.' },
  wood: { c: 'mix(vec3(.075,.045,.026),vec3(.17,.105,.060),fb(w*vec3(18.,3.,18.)))', h: 'fb(w*vec3(40.,5.,40.))*.008', r: '.8' },
  weave: { c: 'mix(vec3(.15,.095,.048),vec3(.40,.28,.155),fb(w*vec3(9.,9.,9.)))*(.62+.55*nn(floor(w*vec3(26.,18.,26.))+.5))*(.45+.55*smoothstep(.02,.16,min(abs(fract(w.x*13.)-.5),abs(fract(w.y*9.)-.5))))', h: '(mod(floor(w.x*13.)+floor(w.y*9.),2.)<.5?sin(fract(w.x*13.)*3.14):sin(fract(w.y*9.)*3.14))*.010', r: '.82' },
  yard: { c: 'mix(mix(vec3(.21,.105,.055),vec3(.36,.205,.120),fb(w*.9)),vec3(.13,.070,.040),smoothstep(.50,.72,fb(w*2.6+4.))*.7)*(.72+.5*nn(w*21.))', h: 'fb(w*4.)*.030+fb(w*26.)*.012', r: '.96' },
  grain: { c: 'mix(vec3(.38,.26,.085),vec3(.66,.49,.20),nn(w*vec3(110.,1.,110.)))*(.75+.4*fb(w*3.))', h: 'sin(w.x*30.+fb(w*2.)*4.)*.007+nn(w*vec3(110.,1.,110.))*.003', r: '.8' },
  bamboo: { c: 'mix(vec3(.20,.155,.070),vec3(.40,.315,.155),fb(w*vec3(5.,2.,5.)))*(.75+.4*nn(w*vec3(60.,4.,60.)))', h: 'fb(w*vec3(40.,3.,40.))*.004', r: '.55' },
  // The cut face of the ground: black topsoil, rust laterite, pale mottled clay, then the rock
  strata: { c: 'mix(mix(mix(vec3(.030,.021,.015),vec3(.215,.072,.030)*(.65+.7*fb(w*1.7)),smoothstep(-.10,-.55,w.y+fb(w*1.1)*.5-.25)),vec3(.260,.128,.062)*(.6+.8*fb(w*vec3(1.2,4.,1.2))),smoothstep(-2.9,-4.4,w.y+fb(w*.8)*1.4-.7)),vec3(.072,.060,.052)*(.5+1.*fb(w*1.6)),smoothstep(-6.6,-8.2,w.y-smoothstep(1.5,5.,w.x)*3.2+fb(w*.7)*1.8-.9))*(.70+.6*nn(w*23.))', h: 'fb(w*6.)*.035+nn(w*17.)*.012', r: '.94' },
  root: { c: 'mix(vec3(.050,.032,.020),vec3(.145,.095,.058),fb(w*9.))', h: 'fb(w*34.)*.012', r: '.9' }
};
export function mat(kind, o = {}) {
  const k = KIND[kind], m = new T.MeshStandardMaterial({ roughness: 1, side: o.side ?? T.FrontSide, metalness: 0 }), tint = o.tint || [1, 1, 1], bump = o.bump ?? 1, wet = o.wet ?? 0; m.customProgramCacheKey = () => kind + JSON.stringify([tint, bump, wet, o.burn, o.local]);
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWp=' + (o.local ? 'transformed' : '(modelMatrix*wq).xyz') + ';');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;\n' + NOISE + `float hgt(vec3 w){return ${k.h};}`)
      .replace('#include <color_fragment>', `vec3 w=vWp;diffuseColor.rgb=${k.c}*vec3(${tint.map(v => v.toFixed(3))});${wet ? `float wt=smoothstep(.40,.62,fb(w*1.1+20.))*${wet.toFixed(2)};diffuseColor.rgb*=1.-.5*wt;` : ''}${o.burn ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010),smoothstep(.30,.60,fb(w*1.4+2.)));' : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=${k.r};${wet ? 'roughnessFactor=mix(roughnessFactor,.14,wt);' : ''}`)
      .replace('#include <normal_fragment_maps>', `{float e=max(.0022,length(vViewPosition)*.0011);vec3 gd=vec3(hgt(vWp+vec3(e,0,0))-hgt(vWp-vec3(e,0,0)),hgt(vWp+vec3(0,e,0))-hgt(vWp-vec3(0,e,0)),hgt(vWp+vec3(0,0,e))-hgt(vWp-vec3(0,0,e)))/(2.*e)*${bump.toFixed(2)};gd=(viewMatrix*vec4(gd,0.)).xyz;gd-=dot(gd,normal)*normal;normal=normalize(normal-clamp(gd,-1.6,1.6));}`);
  };
  return m;
}
export const plain = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...o }), glow = (r, g, b) => new T.MeshBasicMaterial({ color: new T.Color(r, g, b) });
export const mesh = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; return o; };
export const rod = (a, b, r, m, r2 = r, s = 10) => { const d = b.clone().sub(a), o = mesh(new T.CylinderGeometry(r2, r, d.length(), s), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
export const tube = (pts, r, m, s = 40, k = 8) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), s, r, k), m);

// ---- limbs that reach. Bones have no rest rotation, so a limb is solved from its two rest offsets.
export function reach(m, limb, target, pole) {
  const [A, B, C] = limb.startsWith('arm') ? ['arm', 'fore', 'hand'] : ['thigh', 'shin', 'foot'], s = limb.at(-1), a = m.b[A + s], b = m.b[B + s], c = m.b[C + s]; m.root.updateMatrixWorld(true);
  const par = a.parent, inv = par.matrixWorld.clone().invert(), t = target.clone().applyMatrix4(inv).sub(a.position), pl = pole.clone().applyMatrix4(inv).sub(a.position), L1 = b.position.length(), L2 = c.position.length(), D = clamp(t.length(), .06, L1 + L2 - .002), d = t.clone().normalize(), x = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)), up = pl.addScaledVector(d, -pl.dot(d)).normalize(), k = d.clone().multiplyScalar(x).addScaledVector(up, h), e = d.clone().multiplyScalar(D);
  const basis = (y, z) => { const Y = y.clone().normalize(), Z = z.clone().addScaledVector(Y, -z.dot(Y)).normalize(), X = V().crossVectors(Y, Z); return new T.Matrix4().makeBasis(X, Y, Z); }, arm = A === 'arm', fw = V(0, 0, arm ? -1 : 1); // elbows point back, knees point forward
  const q1 = new T.Quaternion().setFromRotationMatrix(basis(k, up).multiply(basis(b.position, fw).invert())); a.quaternion.copy(q1); const q2 = new T.Quaternion().setFromRotationMatrix(basis(e.clone().sub(k), up).multiply(basis(c.position, fw).invert())); b.quaternion.copy(q1.clone().invert().multiply(q2)); m.root.updateMatrixWorld(true);
}
export const bend = (m, o) => { for (const [k, r] of Object.entries(o)) if (k !== 'at') m.b[k].rotation.set(...r.map(v => v * Math.PI / 180)); if (o.at) m.b.hips.position.set(...o.at); m.root.updateMatrixWorld(true); };
export const face = (m, p, k = 1) => { m.root.updateMatrixWorld(true); const h = m.b.head, inv = h.parent.matrixWorld.clone().invert(), d = p.clone().applyMatrix4(inv).sub(h.position).normalize(), y = Math.atan2(d.x, d.z), x = -Math.asin(clamp(d.y, -1, 1)); h.rotation.set(clamp(x * k, -.9, .9), clamp(y * k, -1.2, 1.2), 0, 'YXZ'); m.root.updateMatrixWorld(true); };

// ---- flame: a stack of soft sprites, bright at the root
const FT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 62); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
export const puff = (x, y, z, s, r, g, b, o = 1, sy = s) => { const q = new T.Sprite(new T.SpriteMaterial({ map: FT, color: new T.Color(r, g, b), transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); q.position.set(x, y, z); q.scale.set(s, sy, 1); return q; };
export function fire(x, z, y0, w, h, seed = 1) {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { sd: { value: seed } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float sd;varying vec2 v;${NOISE}void main(){vec2 p=v*2.-1.;float y=v.y;float n=fb(vec3(p.x*2.6+sd*9.,y*2.2-sd*3.,sd)),k=fb(vec3(p.x*7.+n*3.,y*4.5+sd,sd*2.));float d=1.-abs(p.x+(n-.5)*1.3*y)*(1.05+y*1.5)-y*.95+(k-.5)*1.15*(.25+y);float a=smoothstep(.02,.62,d)*smoothstep(0.,.07,y);vec3 c=mix(vec3(1.6,.17,.012),vec3(5.2,1.75,.26),smoothstep(.22,.85,d));c=mix(c,vec3(9.,5.4,1.8),smoothstep(.75,1.15,d)*(1.-y));gl_FragColor=vec4(c*a,a);}` }), g = new T.Group();
  for (let i = 0; i < 3; i++) { const q = new T.Mesh(new T.PlaneGeometry(w, h), m.clone()); q.material.uniforms.sd.value = seed + i * 1.7; q.position.set(x, y0 + h / 2, z); q.rotation.y = i * 1.05 + seed; g.add(q); } return g;
}

// ---- the camera. Each still is many frames laid over each other: lights move inside their own size, the sky is sampled a direction at a time, the lens has a real aperture, and the air is marched against the shadow maps.
const TRI = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', PS = (f, u) => new T.ShaderMaterial({ vertexShader: TRI, fragmentShader: 'varying vec2 v;\n' + f, uniforms: u, depthTest: false, depthWrite: false });
export async function photograph(S, C, o) {
  const W = o.w, H = o.h, N = o.n, R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = T.BasicShadowMap; R.toneMapping = T.NoToneMapping; document.body.append(R.domElement);
  const ht = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, A = new T.WebGLRenderTarget(W, H, { ...ht, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) }), B = new T.WebGLRenderTarget(W, H, ht), acc = new T.WebGLRenderTarget(W, H, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), QS = new T.Scene(), QC = new T.Camera(); QS.add(quad); quad.frustumCulled = false; const blit = (m, t, clear = true) => { quad.material = m; R.setRenderTarget(t); R.autoClear = clear; R.render(QS, QC); R.autoClear = true; };
  const lights = []; S.traverse(l => { if (l.isPointLight || l.isSpotLight) lights.push(l); }); for (const l of lights) { l.userData.p = l.position.clone(); if (l.userData.shadow !== false) { l.castShadow = true; l.shadow.mapSize.setScalar(l.isPointLight ? 1024 : 2048); l.shadow.bias = l.isPointLight ? -.004 : -.0006; l.shadow.normalBias = l.userData.nb ?? .02; l.shadow.camera.near = l.userData.near ?? .05; l.shadow.camera.far = l.userData.far ?? 40; } }
  const air = lights.filter(l => l.userData.air), spots = air.filter(l => l.isSpotLight).slice(0, 5), points = air.filter(l => l.isPointLight).slice(0, 5); let sky = null; if (o.sky) { sky = new T.DirectionalLight(new T.Color(...o.sky.color), 1); sky.castShadow = true; sky.shadow.mapSize.setScalar(1536); const r = o.sky.r || 30, c = sky.shadow.camera; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 5 }); sky.shadow.bias = -.001; sky.shadow.normalBias = .06; S.add(sky, sky.target); sky.target.position.set(...(o.sky.at || [0, 0, 0])); }
  const pf = o.puffs || [], NP = Math.max(1, pf.length), u = { col: { value: A.texture }, dep: { value: A.depthTexture }, iv: { value: new T.Matrix4() }, eye: { value: V() }, sd: { value: 0 }, dens: { value: o.dens ?? .02 }, amb: { value: new T.Color(...(o.amb || [0, 0, 0])) }, base: { value: o.base ?? 0 }, fall: { value: o.fall ?? 0 }, far: { value: o.reach ?? 30 }, swirl: { value: o.swirl ?? .8 }, pf: { value: Array.from({ length: NP }, (_, i) => new T.Vector4(...(pf[i] || [0, -999, 0, .1]))) }, pd: { value: Array.from({ length: NP }, (_, i) => pf[i]?.[4] ?? 0) }, ao: { value: o.ao ?? .7 }, aoR: { value: o.aoR ?? .35 }, vp: { value: new T.Matrix4() } };
  spots.forEach((l, i) => { u['sM' + i] = { value: null }; u['sX' + i] = { value: new T.Matrix4() }; u['sP' + i] = { value: V() }; u['sD' + i] = { value: V() }; u['sC' + i] = { value: V() }; u['sA' + i] = { value: new T.Vector2() }; }); points.forEach((l, i) => { u['pM' + i] = { value: null }; u['pP' + i] = { value: V() }; u['pC' + i] = { value: V() }; u['pF' + i] = { value: new T.Vector2() }; });
  const vol = PS(`#include <packing>
uniform sampler2D col,dep;uniform mat4 iv,vp;uniform vec3 eye,amb;uniform float sd,dens,base,fall,far,swirl,ao,aoR;uniform vec4 pf[${NP}];uniform float pd[${NP}];
${spots.map((_, i) => `uniform sampler2D sM${i};uniform mat4 sX${i};uniform vec3 sP${i},sD${i},sC${i};uniform vec2 sA${i};`).join('')}${points.map((_, i) => `uniform sampler2D pM${i};uniform vec3 pP${i},pC${i};uniform vec2 pF${i};`).join('')}
${NOISE}
vec2 cubeToUV(vec3 v,float t){vec3 a=abs(v);float s=1./max(a.x,max(a.y,a.z));a*=s;v*=s*(1.-2.*t);vec2 p=v.xy;float A=1.5*t,B=1.-A;if(a.z>=B){if(v.z>0.)p.x=4.-v.x;}else if(a.x>=B){float g=sign(v.x);p.x=v.z*g+2.*g;}else if(a.y>=B){float g=sign(v.y);p.x=v.x+2.*g+2.;p.y=v.z*g-2.;}return vec2(.125,.25)*p+vec2(.375,.75);}
vec3 wpos(vec2 q){float z=texture2D(dep,q).r;vec4 p=iv*vec4(vec3(q,z)*2.-1.,1.);return p.xyz/p.w;}
float dn(vec3 p){float d=dens*exp(-max(0.,p.y-base)*fall);d*=1.+swirl*(fb(p*.55+3.)*2.2-1.1);${pf.length ? `for(int i=0;i<${NP};i++){vec3 q=(p-pf[i].xyz)/pf[i].w;float r=length(q);if(r<1.35){float n=fb(p*(1.5/pf[i].w)+float(i)*7.)*.7+fb(p*(4.6/pf[i].w)+float(i)*3.)*.42;d+=pd[i]*smoothstep(.0,.34,1.-r+(n-.55)*1.5);}}` : ''}return max(d,0.);}
void main(){vec3 c=texture2D(col,v).rgb;vec3 P=wpos(v),D=P-eye;float L=length(D);D/=L;vec4 rn=vec4(hh(vec3(gl_FragCoord.xy,sd)),hh(vec3(gl_FragCoord.yx,sd+3.7)),hh(vec3(gl_FragCoord.xy,sd+9.1)),hh(vec3(gl_FragCoord.yx,sd+5.3)));
 if(ao>0.&&L<60.){vec2 px=1./vec2(${W}.,${H}.);vec3 a=wpos(v+vec2(px.x,0.))-P,b=wpos(v-vec2(px.x,0.))-P,e=wpos(v+vec2(0.,px.y))-P,f=wpos(v-vec2(0.,px.y))-P;vec3 dx=dot(a,a)<dot(b,b)?a:-b,dy=dot(e,e)<dot(f,f)?e:-f;vec3 n=normalize(cross(dx,dy));float oc=0.;for(int i=0;i<6;i++){float t=fract(rn.x+float(i)*.618),s=fract(rn.y+float(i)*.755)*6.283,z=sqrt(1.-t),r=sqrt(t);vec3 h=abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0),X=normalize(cross(h,n)),Y=cross(n,X);float R=aoR*(.08+.92*fract(rn.z+float(i)*.381));vec3 q=P+(X*cos(s)*r+Y*sin(s)*r+n*z)*R+n*.006;vec4 k=vp*vec4(q,1.);k.xyz/=k.w;vec2 g=k.xy*.5+.5;if(g.x<0.||g.y<0.||g.x>1.||g.y>1.)continue;vec3 w=wpos(g);float dq=length(q-eye),dw=length(w-eye);oc+=step(dw+.01,dq)*smoothstep(2.5,.6,(dq-dw)/aoR);}c*=1.-ao*oc/6.;}
 float E=min(L,far),dt=E/${o.steps || 22}.,T=1.;vec3 I=vec3(0.);for(int i=0;i<${o.steps || 22};i++){float t=(float(i)+rn.x)*dt;vec3 p=eye+D*t;float d=dn(p);if(d<=0.)continue;vec3 l=amb;
 ${spots.map((_, i) => `{vec3 q=p-sP${i};float r=length(q);q/=r;float s=smoothstep(sA${i}.x,sA${i}.y,dot(q,sD${i}));if(s>0.){vec4 k=sX${i}*vec4(p,1.);k.xyz/=k.w;float z=unpackRGBAToDepth(texture2D(sM${i},k.xy));if(k.x<0.||k.x>1.||k.y<0.||k.y>1.||z>=k.z-.0004){float g=dot(D,-q);l+=sC${i}*s/max(r*r,.05)*(.055+.12*pow(max(0.,g*.5+.5),5.));}}}`).join('')}
 ${points.map((_, i) => `{vec3 q=p-pP${i};float r=length(q),z=unpackRGBAToDepth(texture2D(pM${i},cubeToUV(q/r,1./2048.)));if(z>=(r-pF${i}.x)/(pF${i}.y-pF${i}.x)-.004)l+=pC${i}/max(r*r,.02)*.0796;}`).join('')}
 float a=exp(-d*dt);I+=T*(1.-a)*l*4.;T*=a;}
 c=c*(E<L?T:T)+I;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);gl_FragColor=vec4(min(c,vec3(40.)),1.);}`, u);
  const add = PS('uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(texture2D(t,v).rgb*k,1.);}', { t: { value: B.texture }, k: { value: 1 / N } }); add.blending = T.CustomBlending; add.blendSrc = add.blendDst = T.OneFactor; add.blendEquation = T.AddEquation; add.transparent = true;
  R.setRenderTarget(acc); R.setClearColor(0, 1); R.clear(); const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, P0 = C.position.clone(), look = o.look, foc = o.focus ?? P0.distanceTo(look), right = V(), up = V(), dir = V(), J = V(); C.updateMatrixWorld(true); if (o.bg) S.background = new T.Color(...o.bg);
  for (let i = 0; i < N; i++) {
    const a = hal(i + 1, 2), b = hal(i + 1, 3), c = hal(i + 1, 5), d = hal(i + 1, 7), e = hal(i + 1, 11);
    C.up.set(...(o.up || [o.roll || 0, 1, 0])).normalize(); C.position.copy(P0); C.lookAt(look); C.updateMatrixWorld(true); C.matrixWorld.extractBasis(right, up, dir); dir.negate(); const F = P0.clone().addScaledVector(dir, foc), r = Math.sqrt(c) * (o.lens ?? .006), q = d * 6.2832; C.position.addScaledVector(right, Math.cos(q) * r).addScaledVector(up, Math.sin(q) * r); C.setViewOffset(W, H, a - .5 - (Math.cos(q) * r) / 1e9, b - .5, W, H);
    // shear the frustum back on to the focal point so only what is off the focal plane blurs
    C.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(C.position, F, C.up)); C.updateMatrixWorld(true); C.updateProjectionMatrix();
    for (const l of lights) { const s = l.userData.size ?? .03, t = 6.2832 * fr(c + i * .618), z = 2 * fr(e + i * .3819) - 1, k = Math.sqrt(1 - z * z); l.position.copy(l.userData.p).add(J.set(Math.cos(t) * k, z, Math.sin(t) * k).multiplyScalar(s)); }
    if (sky) { const z = Math.sqrt(1 - a * .96), t = b * 6.2832, k = Math.sqrt(1 - z * z), s = o.sky; sky.position.copy(sky.target.position).add(J.set(Math.cos(t) * k, z, Math.sin(t) * k).multiplyScalar((s.r || 30) * 2.4)); sky.intensity = s.i * (1 + (s.bias || 0) * (Math.cos(t - (s.az || 0)) * k)); }
    R.setRenderTarget(A); R.render(S, C); u.iv.value.copy(C.projectionMatrix).multiply(C.matrixWorldInverse); u.vp.value.copy(u.iv.value); u.iv.value.invert(); u.eye.value.copy(C.position); u.sd.value = i * 1.37 + .11;
    spots.forEach((l, n) => { u['sM' + n].value = l.shadow.map.texture; u['sX' + n].value.copy(l.shadow.matrix); u['sP' + n].value.setFromMatrixPosition(l.matrixWorld); u['sD' + n].value.setFromMatrixPosition(l.target.matrixWorld).sub(u['sP' + n].value).normalize(); const w = l.userData.air; u['sC' + n].value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * w); u['sA' + n].value.set(Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra))); });
    points.forEach((l, n) => { u['pM' + n].value = l.shadow.map.texture; u['pP' + n].value.setFromMatrixPosition(l.matrixWorld); u['pC' + n].value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * l.userData.air); u['pF' + n].value.set(l.shadow.camera.near, l.shadow.camera.far); });
    blit(vol, B); blit(add, acc, false); if (i % 6 === 5) await new Promise(q => setTimeout(q));
  }
  // bloom, colour, grain
  const lv = []; let src = acc.texture, w = W, h = H; const down = PS('uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 s=vec3(0.);float k=0.;for(int x=-3;x<=3;x++)for(int y=-3;y<=3;y++){float g=exp(-float(x*x+y*y)*.22);vec3 c=texture2D(t,v+vec2(x,y)*p).rgb;c=max(c-th,0.);s+=min(c,vec3(14.))*g;k+=g;}gl_FragColor=vec4(s/k,1.);}', { t: { value: null }, p: { value: new T.Vector2() }, th: { value: 0 } }); acc.texture.minFilter = acc.texture.magFilter = T.NearestFilter;
  for (let i = 0; i < 6; i++) { w = Math.max(4, w >> 1); h = Math.max(4, h >> 1); const t = new T.WebGLRenderTarget(w, h, { ...ht, depthBuffer: false }); down.uniforms.t.value = src; down.uniforms.p.value.set(.5 / w, .5 / h); down.uniforms.th.value = i ? 0 : o.thresh ?? .7; blit(down, t); lv.push(t); src = t.texture; }
  const g = o.grade || {}, fin = PS(`uniform sampler2D t,${lv.map((_, i) => 'b' + i).join(',')};uniform float ex,bl,sat,con,vig;uniform vec3 sh,hi;${NOISE}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 q=v-.5;vec3 c=vec3(texture2D(t,v+q*.0011).r,texture2D(t,v).g,texture2D(t,v-q*.0011).b);vec3 b=(${lv.map((_, i) => `texture2D(b${i},v).rgb*${[.20, .22, .22, .18, .11, .07][i]}`).join('+')});c=c+b*bl;c*=ex*mix(1.,smoothstep(1.05,.18,length(q*vec2(1.,.82))),vig);c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c*sh,c*hi,smoothstep(.0,.65,l));c=mix(c,c*c*(3.-2.*c),con);c=pow(max(c,0.),vec3(1./2.2));c+=(hh(vec3(gl_FragCoord.xy,1.))+hh(vec3(gl_FragCoord.yx,2.))-1.)*.022*(1.-l*.6);gl_FragColor=vec4(c,1.);}`, { t: { value: acc.texture }, ex: { value: o.ex ?? 1 }, bl: { value: o.bloom ?? .5 }, sat: { value: g.sat ?? 1 }, con: { value: g.con ?? .25 }, vig: { value: g.vig ?? .55 }, sh: { value: new T.Color(...(g.sh || [1, 1, 1])) }, hi: { value: new T.Color(...(g.hi || [1, 1, 1])) }, ...Object.fromEntries(lv.map((t, i) => ['b' + i, { value: t.texture }])) });
  blit(fin, null); return R.domElement.toDataURL('image/jpeg', .9);
}
const fr = x => x - Math.floor(x);
export const point = (S, x, y, z, c, i, o = {}) => { const l = new T.PointLight(c, i, 0, 2); l.position.set(x, y, z); l.userData = { size: .02, air: 1, ...o }; S.add(l); return l; };
export const spot = (S, a, b, c, i, ang, o = {}) => { const l = new T.SpotLight(c, i, 0, ang, o.pen ?? .5, 2); l.position.set(...a); l.target.position.set(...b); l.userData = { size: .02, air: 1, ...o }; S.add(l, l.target); return l; };
