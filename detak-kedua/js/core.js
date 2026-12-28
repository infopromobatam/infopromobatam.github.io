// Inti: renderer, efek kamera HP, tekstur prosedural, penumpuk geometri, fisika, partikel.
const T = THREE, clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0], $ = id => document.getElementById(id);
const lin = h => new T.Color(h).convertSRGBToLinear();
let _s = 7; const srand = s => { _s = s; }, sr = (a = 0, b = 1) => { _s = (_s * 16807) % 2147483647; return a + (_s / 2147483647) * (b - a); }, sp = a => a[sr(0, a.length) | 0];

/* ---------- Renderer dan pasca-proses ---------- */
const canvas = $('c'), renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.autoClear = true;
const cam = new T.PerspectiveCamera(74, 1, .06, 1400), view = { q: 1, w: 1, h: 1 };
const HF = T.HalfFloatType, rtO = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: HF };
renderer.extensions.get('EXT_color_buffer_float'); renderer.extensions.get('EXT_color_buffer_half_float');
let RT = renderer.capabilities.isWebGL2 ? new T.WebGLMultisampleRenderTarget(4, 4, rtO) : new T.WebGLRenderTarget(4, 4, rtO); RT.samples = 4;
const B1 = new T.WebGLRenderTarget(4, 4, rtO), B2 = new T.WebGLRenderTarget(4, 4, rtO), B3 = new T.WebGLRenderTarget(4, 4, rtO), B4 = new T.WebGLRenderTarget(4, 4, rtO);
const fsS = new T.Scene(), fsC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsQ = new T.Mesh(new T.PlaneGeometry(2, 2)); fsS.add(fsQ); fsQ.frustumCulled = false;
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fsm = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;' + f, depthTest: false, depthWrite: false });
const mBright = fsm({ t: { value: null } }, 'uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.55,1.6,l),1.);}');
const mBlur = fsm({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
const fx = { uTime: 0, uCam: 0, uNV: 0, uGl: 0, uHurt: 0, uFade: 0, uWhite: 0, uExp: 1.15, uCover: 0 };
const FU = { t: { value: null }, b: { value: null }, b2: { value: null }, uR: { value: new T.Vector2() } }; for (const k in fx) FU[k] = { value: fx[k] };
const mFinal = fsm(FU, `
uniform sampler2D t,b,b2;uniform vec2 uR;uniform float uTime,uCam,uNV,uGl,uHurt,uFade,uWhite,uExp,uCover;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  vec2 p=v-.5;float r2=dot(p,p);vec2 q=p*(1.+r2*.10*uCam)*(1.-.035*uCam)+.5;
  float ln=floor(v.y*90.),gt=floor(uTime*18.);
  if(uGl>.01){float n=h(vec2(ln,gt));q.x+=(step(1.-uGl*.55,n))*(h(vec2(ln,gt+3.))-.5)*.22*uGl;q.y+=(h(vec2(gt,1.))-.5)*.03*uGl;}
  float ca=(.0012+r2*.006)*uCam+uGl*.012+uHurt*.006;
  vec3 c=vec3(texture2D(t,q+p*ca).r,texture2D(t,q).g,texture2D(t,q-p*ca).b);
  c+=texture2D(b,q).rgb*.42+texture2D(b2,q).rgb*.38;
  float g=h(v*uR+fract(uTime)*vec2(91.7,37.3))-.5;
  if(uNV>.01){float l=dot(c,vec3(.35,.5,.15));l=1.-exp(-(l*60.+.012)*1.6);l+=g*.1;l*=.94+.06*sin(v.y*uR.y*1.6);vec3 nv=vec3(.24,1.,.38)*l+vec3(.75)*smoothstep(.75,1.15,l);nv*=smoothstep(.62,.36,length(p*vec2(1.,.82)));c=mix(c,nv,uNV);}
  c=mix(aces(c*uExp),clamp(c,0.,1.),uNV*.8);
  float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,1.06);c=mix(c,c*vec3(.93,1.,1.06)+vec3(.004,.006,.012),.6*uCam);
  c=pow(max(c,0.),vec3(1./2.2));
  c+=g*(.035+.05*uCam*(1.-lu));
  c*=1.-r2*(.75+.55*uCam);
  c=mix(c,vec3(lu*.5+.08,0.,0.)+c*vec3(.7,.25,.2),clamp(uHurt,0.,1.)*smoothstep(.05,.42,r2));
  if(uGl>.05)c+=step(1.-uGl*.12,h(vec2(ln,gt+9.)))*.22;
  c=mix(c,vec3(1.),uWhite);c*=1.-uFade;gl_FragColor=vec4(c,1.);
}`);
function resize() {
  const w = innerWidth || 1280, h = innerHeight || 720, pr = Math.min(devicePixelRatio || 1, 1.6) * view.q; renderer.setPixelRatio(1); renderer.setSize(w * pr | 0, h * pr | 0, false);
  view.w = w * pr | 0; view.h = h * pr | 0; RT.setSize(view.w, view.h); B1.setSize(view.w >> 2, view.h >> 2); B2.setSize(view.w >> 2, view.h >> 2); B3.setSize(view.w >> 4, view.h >> 4); B4.setSize(view.w >> 4, view.h >> 4);
  cam.aspect = w / h; cam.fov = w < h ? 88 : 74; cam.updateProjectionMatrix(); FU.uR.value.set(view.w, view.h);
}
addEventListener('resize', resize);
const pass = (m, to) => { fsQ.material = m; renderer.setRenderTarget(to); renderer.render(fsS, fsC); };
function draw(scene) {
  renderer.setRenderTarget(RT); renderer.render(scene, cam); const sh = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  mBright.uniforms.t.value = RT.texture; pass(mBright, B1); const bl = (a, b, x, y) => { mBlur.uniforms.t.value = a.texture; mBlur.uniforms.d.value.set(x, y); pass(mBlur, b); };
  bl(B1, B2, 1 / B1.width, 0); bl(B2, B1, 0, 1 / B1.height); bl(B1, B4, 1 / B3.width, 0); bl(B4, B3, 0, 1 / B3.height); bl(B3, B4, 2 / B3.width, 0); bl(B4, B3, 0, 2 / B3.height);
  FU.t.value = RT.texture; FU.b.value = B1.texture; FU.b2.value = B3.texture; for (const k in fx) FU[k].value = fx[k]; pass(mFinal, null); renderer.shadowMap.enabled = sh;
}

/* ---------- Tekstur prosedural ---------- */
function ctex(w, h, f, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t;
}
const grime = (g, w, h, n, a, dark = 1) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${dark ? '0,0,0' : '255,255,255'},${Math.random() * a})`; const s = Math.random() * 3 + .5; g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
const blot = (g, w, h, n, r, a) => { for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, q = r * (.4 + Math.random()); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const d = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); d.addColorStop(0, `rgba(0,0,0,${a})`); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2); } } };
const M = {};
function mat(name, scale, draw, o = {}) {
  const map = ctex(o.res || 512, o.res || 512, draw), m = new T.MeshStandardMaterial(Object.assign({ map, vertexColors: true, roughness: .9 }, o.m || {}));
  if (o.bump) { m.bumpMap = map; m.bumpScale = o.bump; } if (o.em) { m.emissiveMap = ctex(512, 512, o.em); m.emissive = new T.Color(1, 1, 1); m.emissiveIntensity = o.ei || 1; }
  m.uvs = scale; M[name] = m;
}
function facade(name, style, lit) {
  const N = 8, seeds = []; for (let i = 0; i < 64; i++) seeds.push([Math.random() < lit, Math.random(), Math.random()]);
  const cells = (g, w, f) => { const s = w / N; for (let i = 0; i < 64; i++) f(i % N * s, (i / N | 0) * s, s, seeds[i], i); };
  mat(name, 26, (g, w, h) => {
    g.fillStyle = ['#6d6a66', '#57595e', '#7d7266', '#3c434a'][style]; g.fillRect(0, 0, w, h); blot(g, w, h, 40, 70, .16); grime(g, w, h, 5000, .22);
    cells(g, w, (x, y, s, q) => {
      const p = [[.2, .22, .6, .5], [.04, .2, .92, .48], [.26, .15, .48, .66], [.05, .06, .9, .86]][style], d = 16 + q[1] * 22; g.fillStyle = '#17181a'; g.fillRect(x + s * p[0] - 2, y + s * p[1] - 2, s * p[2] + 4, s * p[3] + 4);
      g.fillStyle = `rgb(${d},${d + 6},${d + 12})`; g.fillRect(x + s * p[0], y + s * p[1], s * p[2], s * p[3]); g.fillStyle = 'rgba(160,185,210,.10)'; g.fillRect(x + s * p[0], y + s * p[1], s * p[2], s * p[3] * .35);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + s * (p[0] + p[2] / 2) - 1, y + s * p[1], 2, s * p[3]); if (style === 0 && q[2] < .3) { g.fillStyle = '#8b8984'; g.fillRect(x + s * .3, y + s * .76, s * .3, s * .14); }
      g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y + s - 3, s, 3);
    });
  }, { bump: .12, ei: 1.5, em: (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    cells(g, w, (x, y, s, q) => { if (!q[0]) return; const p = [[.2, .22, .6, .5], [.04, .2, .92, .48], [.26, .15, .48, .66], [.05, .06, .9, .86]][style], b = .3 + q[1] * .7; const c = q[2] < .72 ? [255, 176, 92] : q[2] < .9 ? [190, 215, 255] : [255, 90, 50];
      const d = g.createLinearGradient(0, y + s * p[1], 0, y + s * (p[1] + p[3])); d.addColorStop(0, `rgb(${c.map(k => k * b | 0)})`); d.addColorStop(1, `rgb(${c.map(k => k * b * .4 | 0)})`); g.fillStyle = d; g.fillRect(x + s * p[0], y + s * p[1], s * p[2], s * p[3]);
      g.fillStyle = 'rgba(0,0,0,.7)'; if (q[2] < .5) g.fillRect(x + s * p[0], y + s * p[1], s * p[2] * (.15 + q[1] * .35), s * p[3]); g.fillRect(x + s * (p[0] + p[2] / 2) - 1, y + s * p[1], 2, s * p[3]); });
  } });
}
function makeMats() {
  mat('wall', 3, (g, w, h) => { g.fillStyle = '#b9b3a8'; g.fillRect(0, 0, w, h); blot(g, w, h, 18, 130, .06); grime(g, w, h, 9000, .09); }, { m: { roughness: .94 } });
  mat('wood', 2.4, (g, w, h) => { for (let i = 0; i < 8; i++) { const y = i * h / 8, k = 84 + Math.random() * 26; g.fillStyle = `rgb(${k},${k * .66},${k * .42})`; g.fillRect(0, y, w, h / 8); for (let j = 0; j < 46; j++) { g.fillStyle = `rgba(20,8,0,${Math.random() * .2})`; g.fillRect(Math.random() * w, y + Math.random() * h / 8, 60 + Math.random() * 180, 1); } g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, y, w, 2); g.fillRect((i * 197) % w, y, 2, h / 8); } }, { bump: .01, m: { roughness: .5 } });
  mat('conc', 5, (g, w, h) => { g.fillStyle = '#84817c'; g.fillRect(0, 0, w, h); blot(g, w, h, 34, 110, .13); grime(g, w, h, 16000, .24); grime(g, w, h, 5000, .14, 0); g.strokeStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 9; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 11; j++) g.lineTo(x += rnd(-26, 26), y += rnd(-8, 34)); g.stroke(); } }, { bump: .025 });
  mat('asph', 9, (g, w, h) => { g.fillStyle = '#39393b'; g.fillRect(0, 0, w, h); grime(g, w, h, 26000, .4); grime(g, w, h, 11000, .13, 0); blot(g, w, h, 16, 130, .4); g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 13; j++) g.lineTo(x += rnd(-40, 40), y += rnd(-10, 40)); g.stroke(); } }, { bump: .02, m: { roughness: .42, metalness: .12 } });
  mat('carpet', 1.6, (g, w, h) => { g.fillStyle = '#4c2f2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6d4a3a'; g.lineWidth = 6; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.save(); g.translate(i * 128 + 64, j * 128 + 64); g.rotate(Math.PI / 4); g.strokeRect(-30, -30, 60, 60); g.restore(); } grime(g, w, h, 20000, .25); });
  mat('tile', 2, (g, w, h) => { g.fillStyle = '#9b9d98'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const k = 150 + Math.random() * 22; g.fillStyle = `rgb(${k},${k + 3},${k - 3})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); } blot(g, w, h, 16, 110, .16); grime(g, w, h, 7000, .18); }, { bump: .012, m: { roughness: .38 } });
  mat('city', 46, (g, w, h) => { g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, w, h); grime(g, w, h, 9000, .4); g.fillStyle = '#26272b'; g.fillRect(70, 70, w - 140, h - 140); g.fillStyle = '#8a8570'; for (let i = 0; i < 12; i++) { g.fillRect(i * 43 + 10, 33, 16, 2); g.fillRect(33, i * 43 + 10, 2, 16); } }, { ei: 1.3, em: (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const l = (x, y, r, c) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, c); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); }; for (let i = 0; i < 6; i++) { l(i * 85 + 30, 58, 40, 'rgba(255,140,50,.5)'); l(58, i * 85 + 30, 40, 'rgba(255,140,50,.5)'); } for (let i = 0; i < 16; i++) { l(rnd(w), rnd(24, 44), 5, 'rgba(255,60,30,.9)'); l(rnd(24, 44), rnd(h), 6, 'rgba(255,240,210,.9)'); } } });
  facade('f0', 0, .012); facade('f1', 1, .012); facade('f2', 2, .012); facade('f3', 3, .012);
  mat('ash', 7, (g, w, h) => { g.fillStyle = '#a8a39b'; g.fillRect(0, 0, w, h); blot(g, w, h, 30, 90, .07); grime(g, w, h, 14000, .13); grime(g, w, h, 9000, .16, 0); }, { bump: .05, m: { roughness: 1 } });
  mat('deck', 2.6, (g, w, h) => { g.fillStyle = '#6f7a78'; g.fillRect(0, 0, w, h); blot(g, w, h, 20, 110, .18); g.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.save(); g.translate(i * 32 + 16, j * 32 + 16); g.rotate((i + j) % 2 ? .78 : -.78); g.fillRect(-10, -2, 20, 4); g.restore(); } grime(g, w, h, 9000, .28); }, { bump: .02, m: { roughness: .5, metalness: .3 } });
  mat('hull', 3.2, (g, w, h) => { g.fillStyle = '#c3cac6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 128, 0, 2, h); g.fillRect(0, i * 128, w, 2); } g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 32; j++) { g.beginPath(); g.arc(i * 128 + 9, j * 16 + 8, 2.4, 0, 7); g.fill(); } for (let i = 0; i < 26; i++) { const x = rnd(w), y = rnd(h), l = rnd(30, 170), d = g.createLinearGradient(0, y, 0, y + l); d.addColorStop(0, 'rgba(120,58,22,.45)'); d.addColorStop(1, 'rgba(120,58,22,0)'); g.fillStyle = d; g.fillRect(x, y, rnd(2, 8), l); } grime(g, w, h, 6000, .14); }, { bump: .02, m: { roughness: .55, metalness: .1 } });
  mat('cont', 2.6, (g, w, h) => { g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const d = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); d.addColorStop(0, 'rgba(0,0,0,.6)'); d.addColorStop(.3, 'rgba(255,255,255,.15)'); d.addColorStop(.7, 'rgba(0,0,0,.02)'); d.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = d; g.fillRect(i * 32, 0, 32, h); } g.fillStyle = '#777'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); blot(g, w, h, 14, 80, .22); grime(g, w, h, 5000, .25); }, { bump: .05, m: { roughness: .6, metalness: .25 } });
  const flat = (n, o) => { M[n] = new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, o)); M[n].uvs = 1; };
  flat('flat', { roughness: .8 }); flat('metal', { roughness: .36, metalness: .55 }); flat('cloth', { roughness: 1 });
  M.bottle = new T.MeshStandardMaterial({ color: 0x3f8a63, roughness: .12, metalness: .2, transparent: true, opacity: .8 }); M.shard = new T.MeshStandardMaterial({ vertexColors: true, roughness: .05, metalness: .6, side: 2 }); M.shard.uvs = 1;
  M.glow = new T.MeshBasicMaterial({ vertexColors: true }); M.glow.uvs = 1;
}

/* ---------- Penumpuk geometri: semua benda statis per material jadi satu mesh ---------- */
class Batch {
  constructor(scene) { this.s = scene; this.m = new Map(); }
  buf(m) { if (!this.m.has(m)) this.m.set(m, { p: [], n: [], u: [], c: [], i: [] }); return this.m.get(m); }
  // x,z = tengah, y = dasar
  box(mn, x, y, z, w, h, d, o = {}) {
    const m = M[mn], b = this.buf(m), k = m.uvs, col = o.c ? lin(o.c) : new T.Color(1, 1, 1), e = o.e || 1, uo = o.uo || 0, vo = o.vo || 0;
    const R = o.r ? new T.Matrix4().makeRotationFromEuler(new T.Euler(...o.r)) : null, v = new T.Vector3(), cy = y + h / 2;
    const F = [[0, 0, 1, w, h, 1, 0, 0, 0, 1, 0, d], [0, 0, -1, w, h, -1, 0, 0, 0, 1, 0, d], [1, 0, 0, d, h, 0, 0, -1, 0, 1, 0, w], [-1, 0, 0, d, h, 0, 0, 1, 0, 1, 0, w], [0, 1, 0, w, d, 1, 0, 0, 0, 0, -1, h], [0, -1, 0, w, d, 1, 0, 0, 0, 0, 1, h]];
    for (const [nx, ny, nz, a, c, ux, uy, uz, vx, vy, vz, t] of F) {
      const s = b.p.length / 3, off = ny ? 0 : uo + (nx ? .37 * 26 : 0);
      for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(nx * t / 2 + ux * q * a / 2 + vx * r * c / 2, ny * t / 2 + uy * q * a / 2 + vy * r * c / 2, nz * t / 2 + uz * q * a / 2 + vz * r * c / 2); if (R) v.applyMatrix4(R);
        b.p.push(v.x + x, v.y + cy, v.z + z); v.set(nx, ny, nz); if (R) v.applyMatrix4(R); b.n.push(v.x, v.y, v.z);
        if (ny) b.u.push((q * a / 2 + (R ? 0 : x)) / k, (r * c / 2 - (R ? 0 : z)) / k); else b.u.push((q * a / 2 + a / 2 + off) / k, ((r + 1) * c / 2 + vo) / k); b.c.push(col.r * e, col.g * e, col.b * e);
      }
      b.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  geo(mn, g, x, y, z, o = {}) {
    const b = this.buf(M[mn]), s = b.p.length / 3, m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), new T.Vector3(...(o.s || [1, 1, 1]))), nm = new T.Matrix3().getNormalMatrix(m), v = new T.Vector3(), c = lin(o.c || '#fff'), e = o.e || 1, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); b.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); b.c.push(c.r * e, c.g * e, c.b * e); }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(s + g.index.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(s + i);
  }
  build(shadow = true) {
    const out = []; for (const [m, b] of this.m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = shadow && m !== M.glow; this.s.add(o); out.push(o); } this.m.clear(); return out;
  }
}
const GEO = { bottle: new T.CylinderGeometry(.035, .04, .24, 10), cyl: new T.CylinderGeometry(1, 1, 1, 14), sph: new T.SphereGeometry(1, 16, 12), rock: new T.DodecahedronGeometry(1, 0), wheel: new T.CylinderGeometry(.33, .33, .22, 14).rotateZ(Math.PI / 2) };

/* ---------- Fisika kotak ---------- */
const Phys = {
  hit(cs, b) { for (const c of cs) if (!c.off && b.x + b.r > c.x0 && b.x - b.r < c.x1 && b.z + b.r > c.z0 && b.z - b.r < c.z1 && b.y + b.h > c.y0 && b.y < c.y1 - 1e-4) return c; return null; },
  move(cs, b, dx, dz, dt) {
    const was = b.g; b.vy -= 13 * dt; const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / .16));
    for (let i = 0; i < n; i++) for (const ax of ['x', 'z']) {
      const d = (ax === 'x' ? dx : dz) / n; if (!d) continue; const o = b[ax]; b[ax] += d; const c = this.hit(cs, b);
      if (c) { const y = b.y; if (was && c.y1 - b.y <= .42) { b.y = c.y1 + .001; if (this.hit(cs, b)) { b.y = y; b[ax] = o; } } else b[ax] = o; }
    }
    b.g = false; const dy = b.vy * dt, oy = b.y; b.y += dy; let c = this.hit(cs, b);
    if (c) { if (b.vy <= 0) { b.y = c.y1; b.land = b.vy; b.vy = 0; b.g = true; if (this.hit(cs, b)) b.y = oy; } else { b.y = oy; b.vy = 0; } }
    else if (was && b.vy <= 0) { const y = b.y; b.y -= .34; c = this.hit(cs, b); if (c) { b.y = c.y1; b.vy = 0; b.g = true; if (this.hit(cs, b)) { b.y = y; b.g = false; } } else b.y = y; }
  },
  ray(cs, a, b) { // true bila garis a-b terhalang
    const d = [b.x - a.x, b.y - a.y, b.z - a.z], o = [a.x, a.y, a.z];
    for (const c of cs) { if (c.off || c.nr) continue; let t0 = 0, t1 = .999, ok = true; const lo = [c.x0, c.y0, c.z0], hi = [c.x1, c.y1, c.z1]; for (let i = 0; i < 3 && ok; i++) { if (Math.abs(d[i]) < 1e-6) { if (o[i] < lo[i] || o[i] > hi[i]) ok = false; continue; } let p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) ok = false; } if (ok) return true; } return false;
  }
};

/* ---------- Partikel ---------- */
const PFS = `varying vec4 vC;varying float vA,vS;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 q=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.)))*43758.5);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
void main(){vec2 p=gl_PointCoord-.5;float c=cos(vS*6.),s=sin(vS*6.);p=mat2(c,-s,s,c)*p;float d=length(p)*2.;float a=smoothstep(1.,.1,d);a*=smoothstep(.12,.75,n2(p*5.+vS*40.)*.65+n2(p*11.+vS*90.)*.35+(1.-d)*.35);a*=vC.a;gl_FragColor=vec4(vC.rgb*a,a*(1.-vA));}`;
const pmat = (vs, u) => new T.ShaderMaterial({ uniforms: Object.assign({ uT: { value: 0 }, uH: { value: 700 }, uAmt: { value: 1 } }, u || {}), vertexShader: vs, fragmentShader: PFS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
// emitters: {x,y,z,s:skala,smoke:bool,n}
function fires(scene, list) {
  const P = [], A = []; for (const e of list) { const s = e.s || 1, w = e.w || s * .7, d = e.d || w;
    for (let i = 0; i < (e.n || 22); i++) { P.push(e.x + rnd(-w, w) * .7, e.y, e.z + rnd(-d, d) * .7); A.push(Math.random(), s, 0, Math.random()); }
    for (let i = 0; i < (e.e === undefined ? 7 : e.e); i++) { P.push(e.x + rnd(-w, w), e.y, e.z + rnd(-d, d)); A.push(Math.random(), s, 2, Math.random()); }
    if (e.smoke !== false) for (let i = 0; i < (e.sm || 9); i++) { P.push(e.x + rnd(-w, w) * .5, e.y + s, e.z + rnd(-d, d) * .5); A.push(Math.random(), s, 1, Math.random()); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 4));
  const o = new T.Points(g, pmat(`attribute vec4 a;uniform float uT,uH,uAmt;varying vec4 vC;varying float vA,vS;void main(){float ty=a.z,s=a.y,sp=ty<.5?.75:ty<1.5?.13:.4;float l=fract(uT*sp/(sqrt(s))*(0.7+a.w*.6)+a.x);vec3 p=position;vS=a.w;
    float sz;if(ty<.5){p.y+=l*s*2.3*(.6+a.w*.7);p.x+=sin(uT*3.+a.x*40.)*.16*s*l;p.xz*=1.;sz=s*(1.05-l*.85);vC=vec4(mix(vec3(1.7,.68,.15),vec3(.9,.13,.015),l),smoothstep(0.,.12,l)*(1.-l)*.5);vA=.9;}
    else if(ty<1.5){p.y+=l*s*9.;p.x+=l*l*s*4.+sin(uT*.4+a.x*30.)*s*.5*l;sz=s*(1.6+l*5.);float gl=pow(1.-l,3.);vC=vec4(vec3(.028,.027,.029)+vec3(.32,.1,.025)*gl,smoothstep(0.,.1,l)*(1.-l)*.62);vA=0.;}
    else{p.y+=l*s*5.;p.x+=sin(uT*2.+a.x*50.)*s*.9*l+l*s;p.z+=cos(uT*1.7+a.w*50.)*s*.7*l;sz=.07*sqrt(s);vC=vec4(4.,1.3,.25,(1.-l)*1.4);vA=1.;}
    vC.a*=uAmt;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(sz*uH/-m.z,900.);vC.a*=smoothstep(.2,1.6,-m.z);}`)); o.frustumCulled = false; o.renderOrder = 3; scene.add(o); return o;
}
class Puffs { // ledakan, debu, semprotan
  constructor(scene, n = 420) { this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.a = new Float32Array(n * 3); this.d = Array.from({ length: n }, () => null); const g = this.gm = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('col', new T.BufferAttribute(this.c, 4)); g.setAttribute('a', new T.BufferAttribute(this.a, 3));
    this.o = new T.Points(g, pmat('attribute vec4 col;attribute vec3 a;uniform float uH;varying vec4 vC;varying float vA,vS;void main(){vC=col;vA=a.y;vS=a.z;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(a.x*uH/-m.z,900.);vC.a*=smoothstep(.3,2.5,-m.z);}')); this.o.frustumCulled = false; this.o.renderOrder = 4; scene.add(this.o); }
  add(x, y, z, vx, vy, vz, size, grow, life, col, add = 0, drag = 1.5) { const i = this.i = (this.i + 1) % this.n; this.d[i] = { vx, vy, vz, size, grow, life, t: 0, col, drag }; this.p.set([x, y, z], i * 3); this.a.set([size, add, Math.random()], i * 3); }
  dust(x, y, z, s = 1, n = 12, c = [.16, .14, .12]) { for (let i = 0; i < n; i++) { const a = rnd(6.28), v = rnd(.5, 2.4) * s; this.add(x + Math.cos(a) * s * .4, y + rnd(.6) * s, z + Math.sin(a) * s * .4, Math.cos(a) * v, rnd(.2, 1.3) * s, Math.sin(a) * v, s * rnd(1, 2), s * 1.3, rnd(1.6, 3.4), [...c, .55]); } }
  boom(x, y, z, s = 1) { for (let i = 0; i < 9; i++) this.add(x + rnd(-s, s) * .4, y + rnd(-s, s) * .4, z + rnd(-s, s) * .4, rnd(-2, 2) * s, rnd(-1, 3) * s, rnd(-2, 2) * s, s * rnd(1, 2.2), s * 3, rnd(.3, .7), [4.2, 1.6, .4, .95], .9, 2.5); this.dust(x, y, z, s * 1.2, 8, [.07, .06, .055]); }
  update(dt) { for (let i = 0; i < this.n; i++) { const d = this.d[i]; if (!d) continue; d.t += dt; const k = d.t / d.life; if (k >= 1) { this.d[i] = null; this.c[i * 4 + 3] = 0; continue; } const f = Math.exp(-d.drag * dt); d.vx *= f; d.vy *= f; d.vz *= f; this.p[i * 3] += d.vx * dt; this.p[i * 3 + 1] += d.vy * dt; this.p[i * 3 + 2] += d.vz * dt; d.size += d.grow * dt * (1 - k); this.a[i * 3] = d.size; const c = d.col; this.c.set([c[0], c[1], c[2], c[3] * (1 - k) * Math.min(1, k * 12)], i * 4); } for (const k of ['position', 'col', 'a']) this.gm.attributes[k].needsUpdate = true; }
}
function ashField(scene, n = 420) { const P = []; for (let i = 0; i < n; i++) P.push(rnd(30), rnd(30), rnd(30)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  const o = new T.Points(g, new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uH: { value: 700 }, uC: { value: new T.Vector3() } }, transparent: true, depthWrite: false, vertexShader: 'uniform float uT,uH;uniform vec3 uC;varying float a;void main(){vec3 p=position+vec3(uT*1.1+sin(uT+position.y)*.4,-uT*.75,sin(uT*.7+position.x)*.6);p=mod(p-uC,30.)-15.+uC;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(.028*uH/-m.z,1.,9.);a=smoothstep(15.,6.,-m.z)*smoothstep(.3,1.,-m.z);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.42,.38,.36),a*smoothstep(.5,.2,d)*.6);}' })); o.frustumCulled = false; o.isAsh = 1; scene.add(o); return o; }
function sky(scene, o = {}) { const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 }, uL: { value: 0 }, uG: { value: o.glow === undefined ? 1 : o.glow }, uD: { value: new T.Color(...(o.day || [0, 0, 0])) }, uK: { value: o.day ? 1 : 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform float uT,uL,uG,uK;uniform vec3 uD;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
    void main(){vec3 r=normalize(d);float y=max(r.y,0.);vec2 u=r.xz/(y+.16);float c=fb(u*.9+uT*.012),c2=fb(u*2.2-uT*.02);vec3 k=mix(vec3(.014,.017,.027),vec3(.05,.047,.052),smoothstep(.35,.8,c));float g=exp(-y*4.2);k+=vec3(.27,.085,.022)*g*uG*(.45+c*1.1);k+=vec3(.16,.045,.01)*smoothstep(.5,.85,c2)*exp(-y*1.7)*uG;if(uK>.5){k=uD*mix(1.,.62+.62*c,smoothstep(.02,.4,r.y));k+=uD*.5*pow(max(dot(r,normalize(vec3(.35,.55,-.75))),0.),26.);}k+=vec3(.5,.6,.9)*uL*smoothstep(.3,.8,c)*.6;gl_FragColor=vec4(k,1.);}` });
  const s = new T.Mesh(new T.SphereGeometry(900, 32, 16), m); s.frustumCulled = false; s.renderOrder = -1; scene.add(s); return s; }
function signTex(txt, fg, bg, w = 512, h = 128) { return ctex(w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = h * .62; g.font = `800 ${s}px "Arial Narrow",Arial,sans-serif`; const m = g.measureText(txt).width; if (m > w * .9) g.font = `800 ${s * w * .9 / m}px "Arial Narrow",Arial,sans-serif`; g.fillText(txt, w / 2, h / 2 + 4); }); }
