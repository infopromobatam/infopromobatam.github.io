// Pemain, input, HUD, dan kerangka level.
const P = { x: 0, y: 0, z: 0, r: .3, h: 1.7, vy: 0, g: true, yaw: 0, pitch: 0, hp: 4, st: 1, bat: 1, lamp: false, nv: false, phone: false, lock: false, vx: 0, vz: 0, bob: 0, eye: 1.6, ey: 1.6, inv: 0, calm: 0, tired: false, roll: 0, cr: false, bot: 0, deep: 0 };
const S = { mode: 'load', L: null, lv: 0, cp: 0, t: 0, harun: false, deaths: 0, run: 0, sens: 1, unlocked: 1, shake: 0, att: 0, mic: 0, last: null, quiet: 9, wave: new Float32Array(64), wi: 0, wt: 0, peak: 0, foot: 0 };
try { S.unlocked = +localStorage.getItem('dk_u') || 1; S.sens = +localStorage.getItem('dk_s') || 1; S.harun = localStorage.getItem('dk_h') === '1'; } catch (e) { }
const K = { f: 0, s: 0, run: false, e: false }, keys = {};
const show = (id, b) => { $(id).hidden = !b; };
const shake = (a, max = 1) => { S.shake = Math.min(max, Math.max(S.shake, a)); };
const pdist = (x, z) => Math.hypot(P.x - x, P.z - z);
const panOf = (x, z) => { const a = Math.atan2(x - P.x, -(z - P.z)) + P.yaw; return Math.sin(a) * .8; };

/* ---------- HUD ---------- */
const HUD = {
  q: [], cur: null, objT: '', last: {},
  set(id, k, v) { const key = id + k; if (this.last[key] === v) return; this.last[key] = v; const e = $(id); if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k === 'w') e.querySelector('u').style.width = v; else if (k === 'hid') e.hidden = v; },
  obj(t, s = '') { this.set('obj', 'html', t + (s ? `<small>${s}</small>` : '')); Snd.beep(1500, .07); },
  say(who, text, dur) { this.q.push({ who, text, dur: dur || Math.max(2.1, text.length * .058) }); },
  mic(dt) { // gelombang mikrofon: jejak suara pemain, garis batas, dan bising penutup
    if ((S.wt -= dt) <= 0) { S.wt = .055; S.wi = (S.wi + 1) % 64; S.wave[S.wi] = Math.max(.03 + Math.random() * .03, S.peak); S.peak = 0; } const c = $('mic'), g = c.getContext('2d'), w = c.width, h = c.height, th = (S.L && S.L.mask || 0) + .16; g.clearRect(0, 0, w, h);
    if (S.L && S.L.mask) { const y = h - Math.min(1, th) * h; g.fillStyle = 'rgba(110,205,225,.28)'; g.fillRect(0, y, w, h - y); } for (let i = 0; i < 64; i++) { const v = Math.min(1, S.wave[(S.wi + 1 + i) % 64]); g.fillStyle = v > th ? '#ff5b3a' : '#e9f3f3'; g.fillRect(i * w / 64, h - v * h, w / 64 - 1.5, v * h); } g.fillStyle = '#fff9'; g.fillRect(0, h - Math.min(.99, th) * h, w, 1.5);
  },
  card(t, s) { $('card').innerHTML = `${t}<small>${s}</small>`; $('card').style.opacity = 1; setTimeout(() => $('card').style.opacity = 0, 2800); },
  warn(t) { this.set('warn', 'text', t); },
  clear() { this.q = []; this.cur = null; this.set('sub', 'html', ''); this.warn(''); this.set('eye', 'hid', true); this.set('act', 'hid', true); this.set('way', 'hid', true); $('card').style.opacity = 0; },
  tick(dt) {
    if (this.cur && (this.cur.dur -= dt) < 0) { this.cur = null; this.set('sub', 'html', ''); }
    if (!this.cur && this.q.length) { const c = this.cur = this.q.shift(); this.set('sub', 'html', `<span>${c.who ? `<b>${c.who}:</b> ` : ''}${c.text}</span>`); if (c.who && c.who !== 'Kamu') Snd.radio(); }
    const L = S.L, s = S.t | 0, z = n => String(n).padStart(2, '0'), m = (L && L.clock || 540) + (s / 60 | 0); this.set('time', 'text', `${z(m / 60 | 0)}:${z(m % 60)}:${z(s % 60)}`); this.set('bot', 'text', P.bot ? `Botol ${P.bot}` : ''); this.set('crt', 'text', P.cr ? 'Jongkok' : ''); this.set('lim', 'text', L && L.limT || 'Waktu'); this.mic(dt);
    this.set('camui', 'hid', !P.phone); this.set('tr', 'hid', !!(S.L && S.L.fin)); this.set('bat', 'w', (P.bat * 100 | 0) + '%'); this.set('hp', 'w', P.hp * 25 + '%'); this.set('stm', 'w', (P.st * 100 | 0) + '%');
    if (L) { const r = Math.max(0, L.limit - L.t); this.set('cd', 'text', `${r / 60 | 0}:${z(r % 60 | 0)}`); this.set('integ', 'w', (r / L.limit * 100 | 0) + '%'); }
  }
};
const say = (w, t, d) => HUD.say(w, t, d);

/* ---------- Kerangka level ---------- */
class Lv {
  constructor() { this.s = new T.Scene(); this.B = new Batch(this.s); this.cs = []; this.ticks = []; this.tm = []; this.trig = []; this.acts = []; this.flick = []; this.haz = []; this.limit = 300; this.t = 0; this.goal = null; this.hint = ''; this.out = false; this.watch = null; this.ear = null; this.mask = 0; this.surf = []; this.ground = 'conc'; this.tilt = 0; this.shots = []; this.fall = []; this.pf = new Puffs(this.s); this.parts = []; this.amb = {}; }
  col(x, y, z, w, h, d, o) { const c = Object.assign({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 }, o); this.cs.push(c); return c; }
  solid(m, x, y, z, w, h, d, o) { this.B.box(m, x, y, z, w, h, d, o); return this.col(x, y, z, w, h, d); }
  wall(ax, at, a, b, y, h, doors = [], m = 'wall', t = .16, c) { // dinding sejajar ax dengan lubang pintu {p,w,h}
    const put = (p, q, yy, hh) => { if (q - p < .02) return; ax === 'x' ? this.solid(m, (p + q) / 2, yy, at, q - p, hh, t, { c }) : this.solid(m, at, yy, (p + q) / 2, t, hh, q - p, { c }); };
    let p = a; for (const d of doors.sort((u, v) => u.p - v.p)) { const w = d.w || 1, H = d.h || 2.15; put(p, d.p - w / 2, y, h); put(d.p - w / 2, d.p + w / 2, y + H, h - H); p = d.p + w / 2; for (const s of [-1, 1]) ax === 'x' ? this.B.box('flat', d.p + s * w / 2, y, at, .08, H, t + .06, { c: '#2a2422' }) : this.B.box('flat', at, y, d.p + s * w / 2, t + .06, H, .08, { c: '#2a2422' }); } put(p, b, y, h);
  }
  mesh(g, m, x, y, z, r) { const o = new T.Mesh(g, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; this.s.add(o); return o; }
  part(x, y, z, r, f, shadow = true) { const b = new Batch(this.s), g = new T.Group(); f(b); const ms = b.build(shadow); ms.forEach(m => g.add(m)); g.position.set(x, y, z); if (r) g.rotation.set(...r); this.s.add(g); return g; }
  sign(t, x, y, z, ry, w, h, fg = '#fff', bg = '#111', e = 1) { const m = new T.MeshBasicMaterial({ map: signTex(t, fg, bg, 512, Math.max(32, 512 * h / w | 0)) }); m.color.setScalar(e); const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; this.s.add(o); return o; }
  light(c, i, x, y, z, d, fl = 0) { const l = new T.PointLight(lin(c), i, d, 1.6); l.position.set(x, y, z); l.base = i; l.fl = fl; l.sd = Math.random() * 99; this.s.add(l); this.flick.push(l); return l; }
  fire(list) { const o = fires(this.s, list); this.parts.push(o); return o; }
  after(t, f) { this.tm.push([t, f]); } when(c, f) { this.trig.push([c, f]); }
  zone(t, x0, x1, z0, z1, y = 0) { this.surf.push({ t, x0, x1, z0, z1, y }); }
  under(x, y, z) { let t = this.ground; if (this.surfFn) { const q = this.surfFn(x, y, z); if (q) return q; } for (const s of this.surf) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && Math.abs(y - s.y) < 1.2) t = s.t; return t; }
  wy(x) { return this.water ? this.water.y - (x - this.water.x) * Math.tan(this.tilt) : -99; } act(o) { this.acts.push(Object.assign({ r: 2, on: true, hold: 0, k: 0 }, o)); return this.acts[this.acts.length - 1]; }
  monster(scale = 10) { const m = this.m = Creature.monster(scale); this.s.add(m.g); m.onStep = () => { const p = m.g.position, d = Math.hypot(p.x - P.x, p.z - P.z), v = clamp(1.25 - d / 300, .12, 1); Snd.stomp(v, panOf(p.x, p.z)); shake(v * .62); if (this.onStomp) this.onStomp(v); }; this.ticks.push(dt => m.update(dt)); return m; }
  roar(d = 3.6, k = 1) { const m = this.m, p = m.g.position, v = clamp(1.3 - Math.hypot(p.x - P.x, p.z - P.z) / 330, .3, 1); Snd.roar(v * k, panOf(p.x, p.z)); let t = 0; const f = dt => { t += dt; m.roar = clamp(Math.min(t * 2.2, (d - t) * 1.6), 0, 1); shake(.32 * v); if (t > d) { m.roar = 0; this.ticks.splice(this.ticks.indexOf(f), 1); } }; this.ticks.push(f); }
  chunk(x, z, y0 = 60, s = 1.2, delay = 1.5, floor = 0) { // reruntuhan jatuh dengan bayangan peringatan
    const ring = new T.Mesh(new T.RingGeometry(s * 1.4, s * 1.7, 40), new T.MeshBasicMaterial({ color: new T.Color(1.6, .22, .05), transparent: true, opacity: .1, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, floor + .05, z); ring.renderOrder = 2; this.s.add(ring);
    const m = new T.Mesh(GEO.rock, M.chunk); m.scale.set(s, s * rnd(.6, 1), s * rnd(.7, 1.2)); m.castShadow = true; this.s.add(m); this.fall.push({ m, ring, x, z, y0, t: 0, T: delay, s, floor });
  }
  tick(dt) {
    this.t += dt; for (let i = this.tm.length - 1; i >= 0; i--) if ((this.tm[i][0] -= dt) <= 0) { const f = this.tm[i][1]; this.tm.splice(i, 1); f(); if (S.L !== this) return; }
    for (let i = this.trig.length - 1; i >= 0; i--) if (this.trig[i][0]()) { const f = this.trig[i][1]; this.trig.splice(i, 1); f(); if (S.L !== this) return; }
    for (const f of [...this.ticks]) { f(dt); if (S.L !== this) return; }
    for (const l of this.flick) if (l.fl) { const t = this.t * 9 + l.sd; l.intensity = l.base * (l.fl === 2 ? (Math.sin(t * .31) + Math.sin(t * 1.7) > -.6 ? 1 : .08) : l.fl === 3 ? .35 + .65 * (Math.sin(this.t * 3 + l.sd) * .5 + .5) : .75 + .17 * Math.sin(t) + .1 * Math.sin(t * 2.3)); }
    for (let i = this.fall.length - 1; i >= 0; i--) { const f = this.fall[i]; f.t += dt; if (f.dead) { if (f.t > 6) { this.s.remove(f.m); this.fall.splice(i, 1); } continue; } const k = f.t / f.T; f.ring.material.opacity = .1 + k * .5; f.m.position.set(f.x, f.floor + f.y0 * (1 - k * k) + f.s * .4, f.z); f.m.rotation.set(f.t * 2, f.t, f.t * 1.4); if (k >= 1) { f.dead = 1; f.t = 0; this.s.remove(f.ring); this.pf.dust(f.x, f.floor, f.z, f.s * 1.6, 8); const d = pdist(f.x, f.z); Snd.crash(clamp(.8 - d / 50, .08, .7), panOf(f.x, f.z)); shake(clamp(.5 - d / 40, 0, .5)); if (d < f.s * 1.5 && Math.abs(P.y - f.floor) < 3) hurt(1, 'Tertimpa reruntuhan', 'Lingkaran merah di tanah menandai titik jatuh. Terus bergerak.'); } }
    this.pf.update(dt); for (const p of this.parts) p.material.uniforms.uT.value = this.t; shotsTick(this, dt);
    for (const h of this.haz) if (!h.off && Math.abs(P.x - h.x) < h.w / 2 && Math.abs(P.z - h.z) < h.d / 2 && P.y < h.y + 2 && P.y > h.y - 1) hurt(1, 'Terbakar', 'Padamkan atau hindari api.');
    if (this.t > this.limit && S.mode === 'play' && !this.done) die(this.limD || 'Waktu habis', 'Kamu kehabisan waktu. Pelan itu perlu, tapi jangan berhenti terlalu lama.');
  }
}
function hurt(n, t, d) { if (P.inv > 0 || S.mode !== 'play' || P.god) return; P.hp -= n; P.inv = 1.2; P.calm = 0; fx.uHurt = 1; shake(.6); Snd.hurt(); if (P.hp <= 0) die(t, d); }
function die(t, d) {
  if (S.mode !== 'play' || P.god) return; S.mode = 'dead'; S.deaths++; fx.uGl = 1; Snd.glitch(); Snd.stopAll(); HUD.clear();
  $('dt').textContent = t; $('dd').textContent = d || ''; S.deadT = 1.1; freeMouse();
}
/* ---------- Suara sebagai bahaya ---------- */
const SURF = { ash: .5, conc: 1, tile: 1, metal: 1.15, glass: 1, water: 1, wood: 1 }, SADD = { glass: .24, water: .17 };
function noise(v, x = P.x, z = P.z, own = true) { const L = S.L; if (!L || S.mode !== 'play') return; if (own) { S.mic = Math.max(S.mic, v); S.peak = Math.max(S.peak, v); } if (!L.ear || P.god) return; const e = v - (L.mask || 0) - .16; if (e <= 0 || L.ear.grace > 0) return; if (own) { S.quiet = 0; S.last = { x, z }; } L.ear.hear(e, x, z, own); }
function footstep(sp) { const L = S.L, t = P.deep > .22 ? 'water' : L.under(P.x, P.y, P.z), v = ((P.cr ? .1 : sp > 5 ? .85 : .38) * SURF[t] + (SADD[t] || 0) * (P.cr ? .35 : 1)); Snd.step(P.cr ? .25 : sp > 5 ? 1 : .55, t); noise(v); S.foot ^= 1; if (t === 'ash' && L.prints) L.prints(P.x, P.z, P.yaw, S.foot ? 1 : -1); }
function throwBottle() {
  if (S.mode !== 'play' || P.lock || S.L.camFn || P.bot < 1) return; P.bot--; const d = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), m = new T.Mesh(GEO.bottle, M.bottle); m.position.copy(cam.position).addScaledVector(d, .4); m.castShadow = true; S.L.s.add(m);
  S.L.shots.push({ m, v: d.multiplyScalar(14.5).add(new T.Vector3(0, 2.6, 0)), t: 0 }); Snd.whoosh(); noise(.08);
}
function shotsTick(L, dt) {
  for (let i = L.shots.length - 1; i >= 0; i--) { const s = L.shots[i], p = s.m.position; s.t += dt; let hit = false, wet = false; for (let k = 0; k < 4 && !hit; k++) { s.v.y -= 13 * dt / 4; p.addScaledVector(s.v, dt / 4); hit = !!Phys.hit(L.cs, { x: p.x, y: p.y - .06, z: p.z, r: .06, h: .12 }); if (!hit && p.y < L.wy(p.x)) hit = wet = true; } s.m.rotation.x += dt * 11; s.m.rotation.z += dt * 4;
    if (hit || s.t > 6) { L.s.remove(s.m); L.shots.splice(i, 1); if (!hit) continue; const d = pdist(p.x, p.z); if (wet) Snd.splash(clamp(1 - d / 50, .2, .9), panOf(p.x, p.z)); else Snd.glass(clamp(1 - d / 60, .2, .9), panOf(p.x, p.z)); for (let k = 0; k < 16; k++) L.pf.add(p.x, p.y + .1, p.z, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), .07, 0, .8, wet ? [.5, .6, .62, .7] : [.45, .8, .6, .9], .2, .8); noise(.95, p.x, p.z, false); if (L.onLure) L.onLure(p.x, p.z); } }
}
function freeMouse() { if (document.pointerLockElement) document.exitPointerLock(); }

/* ---------- Muat level ---------- */
function disposeL(L) { if (!L) return; L.s.traverse(o => { if (o.geometry && !o.isSkinnedMesh && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose(); }); renderer.renderLists.dispose(); }
let spot;
function load(lv, cp = 0, menu = false) {
  const old = S.L; Snd.stopAll(); HUD.clear(); S.lv = lv; S.cp = cp; S.t = 0; S.att = 0; S.mic = 0; S.last = null; S.quiet = 9; S.shake = 0; fx.uExp = 1.15; fx.uGl = menu ? 0 : 1; fx.uHurt = 0; fx.uFade = 0; fx.uWhite = 0;
  Object.assign(P, { hp: 4, st: 1, vy: 0, vx: 0, vz: 0, lock: false, lamp: false, nv: false, inv: 0, phone: true, cr: false, h: 1.7, eye: 1.6, deep: 0, bat: 1, pitch: 0, roll: 0, tired: false }); K.e = false; HUD.last = {}; HUD.set('obj', 'html', '');
  P.bot = cp ? 2 : 0; srand(41 + lv * 7); const L = S.L = new Lv(); LEVELS[lv](L, cp, menu); L.B.build(); disposeL(old);
  spot = new T.SpotLight(new T.Color(1, .93, .8), 0, 48, .5, .65, 1.1); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = .3; spot.shadow.bias = -.002; spot.shadow.normalBias = .03; L.s.add(spot, spot.target);
  P.ey = P.y; camUpdate(0, true); L.s.traverse(o => { if (o.isPoints && o.material.uniforms) o.material.uniforms.uH.value = view.h * .75; });
  if (!menu) { if (lv > S.unlocked) { S.unlocked = lv; try { localStorage.setItem('dk_u', lv); } catch (e) { } } S.mode = 'play'; }
}
const nextLevel = () => { const L = S.L; if (L.done) return; L.done = true; S.run += L.t; Snd.glitch(); fx.uGl = 1; load(S.lv + 1); };

/* ---------- Pemain ---------- */
const tq = new T.Quaternion(), tz = new T.Vector3(0, 0, 1);
function camUpdate(dt, snap) {
  P.ey += (P.y - P.ey) * (snap ? 1 : Math.min(1, dt * 14)); const L = S.L, t = performance.now() / 1000;
  if (L.camFn) { L.camFn(dt); } else {
    const sp = Math.hypot(P.vx, P.vz), b = Math.sin(P.bob * 2) * .035 * Math.min(1, sp / 4), bx = Math.cos(P.bob) * .03 * Math.min(1, sp / 4);
    cam.position.set(P.x + Math.cos(P.yaw) * bx, P.ey + P.eye + b, P.z - Math.sin(P.yaw) * bx); cam.rotation.set(P.pitch, P.yaw, P.roll - bx * .35, 'YXZ');
  }
  const k = S.shake * S.shake, h = P.phone && !L.camFn ? .0045 : .002; // guncangan tangan + trauma
  if (L.tilt && !L.trueCam) cam.quaternion.premultiply(tq.setFromAxisAngle(tz, -L.tilt));
  cam.rotation.x += (Math.sin(t * 1.3) + Math.sin(t * 2.7) * .5) * h + Math.sin(t * 47) * k * .035; cam.rotation.y += (Math.sin(t * 1.1 + 2) + Math.sin(t * 3.1) * .4) * h + Math.sin(t * 53 + 1) * k * .035; cam.rotation.z += Math.sin(t * .9) * h * .7 + Math.sin(t * 41) * k * .04;
  cam.position.y += Math.sin(t * 61) * k * .05; cam.updateMatrixWorld();
  if (spot) { const f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); spot.position.copy(cam.position).add(new T.Vector3(.16, -.14, 0).applyQuaternion(cam.quaternion)); spot.target.position.copy(cam.position).addScaledVector(f, 10); spot.intensity = P.lamp && P.bat > 0 && !P.nv ? (L.lampI || 2.7) * (P.bat < .12 && Math.sin(t * 31) > .5 ? .3 : 1) : 0; spot.castShadow = spot.intensity > 0; }
}
const v3 = new T.Vector3();
function step(dt) {
  const L = S.L; if (!L) return; fx.uTime += dt; fx.uGl *= Math.exp(-dt * 3.2); fx.uHurt = Math.max(fx.uHurt - dt * .9, P.hp < 2 && S.mode === 'play' ? .4 : 0); S.shake = Math.max(0, S.shake - dt * .85);
  if (S.mode === 'dead') { fx.uGl = Math.max(fx.uGl, .5); if ((S.deadT -= dt) < 0) { fx.uFade = Math.min(.85, fx.uFade + dt); show('dead', true); } camUpdate(dt); return; }
  if (S.mode !== 'play') { if (S.mode === 'menu') { L.t += dt; for (const f of L.ticks) f(dt); L.pf.update(dt); for (const p of L.parts) p.material.uniforms.uT.value = L.t; camUpdate(dt); envTick(L, dt); } return; }
  S.t += dt; P.inv -= dt; P.calm += dt; if (P.calm > 7 && P.hp < 4) { P.hp++; P.calm = 4; }
  // gerak
  let sp = 0; { const w = L.wy(P.x) - P.y; P.deep = Math.max(0, w); if (w > P.eye + .12 && !P.god) { P.air = (P.air === undefined ? 3 : P.air) - dt; fx.uHurt = Math.max(fx.uHurt, .6); if (P.air < 0) { P.air = 3; die('Tenggelam', 'Air naik cepat. Jangan menoleh ke belakang.'); return; } } else P.air = 3; }
  if (P.cr && P.h > 1.1) P.h = 1.05; else if (!P.cr && P.h < 1.6) { P.h = 1.7; if (Phys.hit(L.cs, P)) { P.h = 1.05; P.cr = true; } } P.eye += ((P.cr ? .95 : 1.6) - P.eye) * Math.min(1, dt * 9);
  if (!P.lock) {
    const f = clamp((keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + K.f, -1, 1), s = clamp((keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + K.s, -1, 1), n = Math.hypot(f, s), run = (keys.ShiftLeft || keys.ShiftRight || K.run) && f > 0 && !P.tired && !P.cr;
    if (P.tired && P.st > .3) P.tired = false; const v = (run ? 6.5 : P.cr ? 1.75 : 3.7) * Math.min(1, n) * (f < 0 ? .75 : 1) * (1 - .34 * Math.min(1.2, P.deep)) * (L.slow || 1), c = Math.cos(P.yaw), q = Math.sin(P.yaw), k = n || 1, tx = (-q * f + c * s) / k * v, tz = (-c * f - q * s) / k * v, a = Math.min(1, dt * (P.g ? 11 : 2.5));
    P.vx += (tx - P.vx) * a; P.vz += (tz - P.vz) * a; if (run && n) { P.st -= dt / 9; if (P.st <= 0) { P.st = 0; P.tired = true; } } else P.st = Math.min(1, P.st + dt / (n ? 6 : 3.5));
    if ((keys.Space || K.jump) && P.g) { P.vy = 4.7; P.g = false; P.cr = false; Snd.step(.8, 'conc'); noise(.45); } K.jump = false;
  } else { P.vx = P.vz = 0; }
  const ox = P.x, oz = P.z, og = P.g; Phys.move(L.cs, P, P.vx * dt, P.vz * dt, dt); if (dt > 0) { P.sp = sp = Math.hypot(P.x - ox, P.z - oz) / dt; } if (!og && P.g && P.land < -3) { Snd.step(1.4, L.under(P.x, P.y, P.z)); noise(clamp(-P.land * .11, .3, 1)); shake(Math.min(.5, -P.land * .035)); if (P.land < -13) die('Terjatuh', 'Lompat dari ujung, sambil berlari.'); }
  if (P.y < (L.floorKill === undefined ? -20 : L.floorKill)) die('Terjatuh', 'Lompat dari ujung, sambil berlari.');
  if (P.g && sp > .5) { const o = P.bob; P.bob += sp * dt * 1.75; if (Math.floor(o / Math.PI) !== Math.floor(P.bob / Math.PI)) footstep(sp); }
  if (P.lamp) { P.bat = Math.max(0, P.bat - dt / 150); } if (P.nv) P.bat = Math.max(0, P.bat - dt / 300); if (P.bat <= 0) P.nv = P.lamp = false; fx.uNV += ((P.nv ? 1 : 0) - fx.uNV) * Math.min(1, dt * 12); fx.uCam += ((P.phone ? 1 : 0) - fx.uCam) * Math.min(1, dt * 4);
  // aksi
  let best = null, bd = 9; const dir = v3.set(0, 0, -1).applyEuler(new T.Euler(P.pitch, P.yaw, 0, 'YXZ')); for (const a of L.acts) { if (!a.on) continue; const dx = a.x - P.x, dy = a.y - P.y - P.eye, dz = a.z - P.z, d = Math.hypot(dx, dy, dz); if (d > a.r || Math.abs(dy) > 2.4) continue; const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / (d || 1); if (dot > .45 && d - dot < bd) { bd = d - dot; best = a; } }
  const e = keys.KeyE || K.e; if (best) { HUD.set('act', 'hid', false); HUD.set('act', 'html', `<kbd>E</kbd>${best.hold ? 'Tahan: ' : ''}${best.label}${best.hold ? `<div class="bar"><u style="width:${best.k * 100 | 0}%"></u></div>` : ''}`);
    if (best.hold) { if (e) { best.k += dt / best.hold; if (best.tick) best.tick(dt); if (S.mode !== 'play') return; if (best.k >= 1) { best.on = false; best.fn(); } } else best.k = Math.max(0, best.k - dt * (best.dec === undefined ? .3 : best.dec)); } else if (e && !L.eLatch) { best.on = !!best.keep; best.fn(); } } else HUD.set('act', 'hid', true); L.eLatch = e; for (const a of L.acts) if (a !== best && a.dec === undefined) a.k = Math.max(0, a.k - dt * .3); if (S.L !== L) return;
  // pendengaran Kalarahu
  if (L.ringMe) { if ((L.ringT = (L.ringT || 0) - dt) < 0) { L.ringT = 1.05; Snd.ews(.55); noise(.52); fx.uGl = Math.max(fx.uGl, .25); } if (e && !L.eHeld) { const f = L.ringMe; L.ringMe = null; HUD.warn(''); f(); } } L.eHeld = e;
  S.mic *= Math.exp(-dt * 9); S.quiet += dt; const E = L.ear; if (E) { if (E.grace > 0) E.grace -= dt; if (S.quiet > .7) S.att = Math.max(0, S.att - dt * (P.cr || (P.sp || 0) < .3 ? .16 : .08)); const a = S.att; HUD.set('eye', 'hid', !(a > .03 || E.show)); HUD.set('eyet', 'text', L.mask ? 'Bising. Suaramu tertutup' : a > .7 ? 'Ia tahu kamu di sini. Diam' : a > .35 ? 'Ia mendengar sesuatu' : 'Ia mendengarkan'); HUD.set('eye', 'w', (Math.min(1, a) * 100 | 0) + '%');
    if ((E.ck = (E.ck || 0) - dt) < 0) { E.ck = a > .03 ? lerp(1.1, .07, Math.min(1, a)) : rnd(1.6, 3.6); const p = E.pos ? E.pos() : { x: P.x, z: P.z }; Snd.tick(clamp(1.1 - pdist(p.x, p.z) / 90, .2, 1) * (.35 + a * .65), panOf(p.x, p.z)); } if (a >= 1 && !P.god) { S.att = .55; E.fail(S.last || P); if (S.mode !== 'play' || S.L !== L) return; } } else { HUD.set('eye', 'hid', true); S.att = 0; }
  if (S.mode === 'play') L.tick(dt); if (S.L !== L) return; envTick(L, dt); camUpdate(dt);
  // penanda tujuan
  const g = L.goal; if (g && S.mode === 'play' && P.phone && !L.camFn) { v3.set(g.x, g.y, g.z).project(cam); const d = Math.hypot(g.x - P.x, g.y - P.y - 1, g.z - P.z); let x = v3.x, y = v3.y; const back = v3.z > 1; if (back) { x = -x; y = -.8; } const m = Math.max(Math.abs(x) / .9, Math.abs(y) / .72, back ? 1.0001 : 0); if (back && Math.abs(x) < .9) x = x < 0 ? -.9 : .9; else if (m > 1) { x /= m; y /= m; } HUD.set('way', 'hid', d < 1.8); $('way').style.transform = `translate(${(x * .5 + .5) * innerWidth}px,${(-y * .5 + .5) * innerHeight}px) translate(-50%,-50%)`; HUD.set('way', 'text', (d | 0) + ' m'); } else HUD.set('way', 'hid', true);
  if (P.hp <= 2 && (L.hb = (L.hb || 0) - dt) < 0) { L.hb = P.hp < 2 ? .75 : 1.1; Snd.heart(.6); }
  HUD.tick(dt);
}
function envTick(L, dt) { L.s.traverse(o => { if (o.isAsh) { o.material.uniforms.uT.value = L.t; o.material.uniforms.uC.value.copy(cam.position); } }); if (L.sea) { L.sea.rotation.z = -L.tilt; } if (L.sky) { L.sky.rotation.z = -L.tilt; L.sky.material.uniforms.uT.value = L.t; const u = L.sky.material.uniforms.uL; u.value = Math.max(0, u.value - dt * 2.4); if (Math.random() < dt * (L.storm === undefined ? .22 : L.storm)) u.value = rnd(.4, 1); } }

/* ---------- Input ---------- */
const press = k => { if (S.mode !== 'play') return; if (k === 'KeyF' && P.phone) { if (P.bat <= 0) return; P.lamp = !P.lamp; if (P.lamp) P.nv = false; Snd.click(); } if (k === 'KeyN' && P.phone) { if (P.bat <= 0) return; P.nv = !P.nv; if (P.nv) P.lamp = false; Snd.beep(900, .1); } if (k === 'KeyC') P.cr = !P.cr; if (k === 'KeyG' || k === 'KeyQ') throwBottle(); };
addEventListener('keydown', e => { if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code) && S.mode === 'play') e.preventDefault(); if (!e.repeat) { press(e.code); if (e.code === 'KeyM') Snd.mute(); if (e.code === 'Escape' || e.code === 'KeyP') { if (S.mode === 'play') pause(); else if (S.mode === 'pause' && e.code === 'KeyP') resume(); } } keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (S.mode === 'play' && !window.G.manual) pause(); });
const look = (dx, dy) => { if (S.mode !== 'play' || S.L.noLook) return; P.yaw -= dx * .0022 * S.sens; P.pitch = clamp(P.pitch - dy * .0022 * S.sens, -1.45, 1.45); };
let drag = false, locked = false; const isTouch = matchMedia('(pointer:coarse)').matches;
const grab = () => { if (isTouch) return; try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } };
document.addEventListener('pointerlockchange', () => { const n = document.pointerLockElement === canvas; if (locked && !n && S.mode === 'play') pause(); locked = n; });
canvas.addEventListener('mousedown', e => { if (S.mode !== 'play' || isTouch) return; if (e.button === 2) { press('KeyN'); return; } if (!locked) { grab(); drag = true; } else throwBottle(); }); addEventListener('mouseup', () => drag = false); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (locked || drag) look(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160)); });
// sentuh
let tl = null, ts = null; addEventListener('touchstart', e => { if (S.mode !== 'play') return; for (const t of e.changedTouches) { if (t.target.closest && t.target.closest('button')) continue; if (t.clientX < innerWidth * .42) ts = { id: t.identifier, x: t.clientX, y: t.clientY }; else tl = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: true });
addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (tl && t.identifier === tl.id) { look((t.clientX - tl.x) * 2.3, (t.clientY - tl.y) * 2.3); tl.x = t.clientX; tl.y = t.clientY; } if (ts && t.identifier === ts.id) { let x = (t.clientX - ts.x) / 55, y = (t.clientY - ts.y) / 55; const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m; K.s = x; K.f = -y; $('stick').firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; } } }, { passive: true });
const tend = e => { for (const t of e.changedTouches) { if (tl && t.identifier === tl.id) tl = null; if (ts && t.identifier === ts.id) { ts = null; K.f = K.s = 0; $('stick').firstChild.style.transform = ''; } } }; addEventListener('touchend', tend); addEventListener('touchcancel', tend);
document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); if (k === 'e') K.e = true; if (k === 'run') { K.run = !K.run; if (K.run) P.cr = false; b.style.background = K.run ? '#fff8' : ''; } if (k === 'space') K.jump = true; if (k === 'f') press('KeyF'); if (k === 'n') press('KeyN'); if (k === 'c') { press('KeyC'); K.run = false; } if (k === 'g') throwBottle(); if (k === 'esc') pause(); }); for (const u of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(u, () => { if (k === 'e') K.e = false; }); });
