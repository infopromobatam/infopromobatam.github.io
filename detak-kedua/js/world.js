// Alat bantu membangun dunia: gedung, mobil, puing, orang, laut, cahaya siang, dan pengendali Kalarahu.
const FW = 'f0 f1 f2 f3'.split(' ');
function env(L, o = {}) {
  L.s.fog = new T.FogExp2(new T.Color(...(o.fog || [.075, .04, .028])), o.den || .0042); L.s.background = new T.Color(0, 0, 0); if (o.sky !== false) L.sky = sky(L.s, { glow: o.glow, day: o.day });
  L.s.add(L.hemi = new T.HemisphereLight(new T.Color(...(o.h1 || [.16, .19, .3])), new T.Color(...(o.h2 || [.2, .08, .035])), o.hi || 1));
  if (o.ash !== false) ashField(L.s);
}
// gedung dengan puncak rusak dan perlengkapan atap
function tower(L, x, y, z, w, h, d, o = {}) {
  const B = L.B, f = o.f || sp(FW), uo = (sr(0, 8) | 0) * 3.25, vo = (sr(0, 8) | 0) * 3.25, c = o.c || sp(['#ffffff', '#cfc6bb', '#b8bcc4', '#e8d8c6']);
  const dmg = o.dmg === undefined ? sr() < .28 : o.dmg; B.box(f, x, y, z, w, h, d, { uo, vo, c });
  if (dmg) { const n = 5; for (let i = 0; i < n; i++) { const ww = w / n, hh = sr(1, h * .16); B.box(f, x - w / 2 + ww * (i + .5), y + h, z + sr(-1, 1) * d * .2, ww, hh, d * sr(.3, .6), { uo: uo + i * 6.5, c: '#8a8580' }); B.box('conc', x + sr(-w, w) * .45, y + h + sr(-1, 1), z + sr(-d, d) * .45, sr(1, 4), sr(1, 5), sr(1, 3), { r: [sr(-1, 1), sr(-1, 1), sr(-1, 1)], c: '#777' }); } if (L.bf && sr() < .75) L.bf.push({ x: x + sr(-w, w) * .3, y: y + h, z: z + sr(-d, d) * .3, s: sr(4, 8), n: 12, sm: 9, e: 5 }); }
  else { B.box('conc', x, y + h, z, w + .6, .9, d + .6, { c: '#777' }); B.box('conc', x + sr(-.2, .2) * w, y + h + .9, z + sr(-.2, .2) * d, w * .3, sr(2, 4), d * .3, { c: '#888' }); if (sr() < .3) { B.box('metal', x, y + h, z, .3, 13, .3, { c: '#444' }); B.box('glow', x, y + h + 13, z, .6, .6, .6, { c: '#ff1a0a', e: 4 }); } }
}
function grid(L, y, x0, x1, z0, z1, st, keep, hr) { for (let x = x0; x <= x1; x += st) for (let z = z0; z <= z1; z += st) { const w = sr(20, st - 12), d = sr(20, st - 12), cx = x + sr(-3, 3), cz = z + sr(-3, 3); if (keep.some(k => cx + w / 2 > k[0] && cx - w / 2 < k[1] && cz + d / 2 > k[2] && cz - d / 2 < k[3])) continue; tower(L, cx, y, cz, w, sr(...hr) * (sr() < .15 ? 1.5 : 1), d); } }
const CAR = (() => { const e = (pts, w, b) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); const g = new T.ExtrudeGeometry(s, { depth: w - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(-Math.PI / 2); return g; };
  return { body: e([[-2.1, .38], [2.1, .38], [2.12, .72], [1.95, .86], [1.0, .95], [-1.75, .98], [-2.1, .9]], 1.78, .07), top: e([[.95, .93], [.35, 1.4], [-1.15, 1.42], [-1.8, .95]], 1.5, .05), roof: e([[.3, 1.39], [.2, 1.45], [-1.05, 1.47], [-1.15, 1.4]], 1.46, .04) }; })();
function car(L, x, z, ry = 0, o = {}) {
  const y = o.y || 0, burnt = o.burn, c = burnt ? '#1c1817' : o.c || sp(['#8f1d18', '#c9c5bd', '#23262b', '#365a78', '#b98c2f', '#5b6066', '#e6e2da']), r = [o.rx || 0, ry, o.rz || 0], up = o.rz ? .9 : 0, B = L.B;
  B.geo('metal', CAR.body, x, y + up, z, { r, c }); B.geo('metal', CAR.top, x, y + up, z, { r, c: burnt ? '#0b0a0a' : '#0d1115' }); B.geo('metal', CAR.roof, x, y + up, z, { r, c });
  const e = new T.Euler(...r), at = (a, b, d) => new T.Vector3(a, b, d).applyEuler(e).add(new T.Vector3(x, y + up, z));
  for (const a of [-1, 1]) for (const d of [-1.3, 1.35]) { const p = at(a * .8, .33, d); B.geo('flat', GEO.wheel, p.x, p.y, p.z, { r, c: '#0d0d0e' }); }
  if (!burnt) for (const a of [-1, 1]) { const p = at(a * .62, .72, 2.17), q = at(a * .64, .78, -2.17); B.geo('glow', GEO.sph, p.x, p.y, p.z, { r, s: [.17, .09, .05], c: o.on ? '#fff0c8' : '#55524c', e: o.on ? 5 : .5 }); B.geo('glow', GEO.sph, q.x, q.y, q.z, { r, s: [.17, .07, .04], c: '#ff1408', e: o.on ? 4 : .4 }); }
  const s = Math.abs(Math.sin(ry)), k = Math.abs(Math.cos(ry)); L.col(x, y, z, 1.8 * k + 4.3 * s, o.rz ? 1.8 : 1.35, 4.3 * k + 1.8 * s); if (burnt) L.bf.push({ x, y: y + .8, z, s: 1.25, w: .8, d: 1.2, n: 24 });
}
const rubble = (L, x, z, s, n = 9, y = 0, solid = true) => { for (let i = 0; i < n; i++) { const q = s * sr(.25, .75); L.B.box('conc', x + sr(-s, s) * .8, y - q * .3, z + sr(-s, s) * .8, q * sr(.6, 1.5), q * sr(.4, 1), q * sr(.6, 1.5), { r: [sr(-1, 1), sr(0, 3), sr(-1, 1)], c: sp(['#8b857c', '#6e6962', '#a29a8e']) }); if (i % 3 === 0) L.B.box('metal', x + sr(-s, s) * .7, y, z + sr(-s, s) * .7, .04, s * sr(.7, 1.6), .04, { r: [sr(-1, 1), 0, sr(-1, 1)], c: '#4a2c1c' }); } if (solid) L.col(x, y, z, s * 1.5, s * .75, s * 1.5); };
const person = (L, pi, x, y, z, ry, mode) => { const h = Creature.human(pi); h.g.position.set(x, y, z); h.g.rotation.y = ry; h.mode = mode || 'idle'; L.s.add(h.g); L.ticks.push(dt => h.g.visible && h.update(dt)); return h; };
function setGoal(L, x, y, z) { L.goal = x === null ? null : { x, y, z }; }
const barrage = (L, m) => { const a = rnd(6.28); L.pf.boom(m.g.position.x + Math.cos(a) * 14, m.g.position.y + rnd(35, 75), m.g.position.z + Math.sin(a) * 14, rnd(4, 8)); Snd.boom(.35, panOf(m.g.position.x, m.g.position.z)); };



// matahari redup yang bayangannya mengikuti pemain
function sunlight(L, c, i, off = [38, 92, -52], w = 46) {
  const d = new T.DirectionalLight(new T.Color(...c), i); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const k = d.shadow.camera; k.left = k.bottom = -w; k.right = k.top = w; k.near = 1; k.far = 240; d.shadow.bias = -.0012; d.shadow.normalBias = .12; d.shadow.radius = 3; L.s.add(d, d.target);
  L.ticks.push(() => { const g = w / 512, x = Math.round(P.x / g) * g, z = Math.round((P.z - 14) / g) * g; d.target.position.set(x, P.y, z); d.position.set(x + off[0], P.y + off[1], z + off[2]); }); return d;
}
function sea(L, y, c = 0x1b2426) {
  const n = ctex(256, 256, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = rnd(w), yy = rnd(h), r = rnd(8, 34); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.16)`; g.lineWidth = rnd(1, 5); g.beginPath(); g.ellipse(x + ox, yy + oy, r, r * .3, rnd(-.3, .3), 0, 6.3); g.stroke(); } } }, false); n.repeat.set(70, 70);
  const m = new T.MeshStandardMaterial({ color: c, roughness: .24, metalness: .25, bumpMap: n, bumpScale: .5 }), g = new T.PlaneGeometry(1100, 1100); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, m); o.position.y = y; o.receiveShadow = true; L.s.add(o); L.sea = o; L.ticks.push(dt => { n.offset.x += dt * .012; n.offset.y += dt * .02; }); return o;
}

/* ---------- Pengendali kepala Kalarahu ---------- */
// C.p = posisi ujung moncong. Keadaan: script, roam, attend, strike, linger, rest
function hunter(L, o) {
  const k = L.k = Creature.kalarahu(o.body !== false); L.s.add(k.g);
  const C = L.C = { k, st: 'script', t: 0, p: new T.Vector3(...o.p), g: new T.Vector3(...o.p), v: 14, yaw: o.yaw || 0, pitch: .3, gy: null, gp: .3, open: .2, jaw: 0, lure: 0, tgt: null, delay: 1, zone: o.zone, y: o.y || 10, floor: o.floor || 0, rest: null, hits: 0, onHit: null, kill: 5, hurtR: 9 };
  k.onBeat = () => { const d = pdist(C.p.x, C.p.z), v = clamp(1.15 - d / 120, .16, .9); Snd.beat(v, panOf(C.p.x, C.p.z)); if (d < 70) shake(.1 * v); };
  k.onStep = p => { const v = clamp(1.15 - pdist(p.x, p.z) / 170, .1, .9); Snd.stomp(v, panOf(p.x, p.z)); shake(v * .5); L.pf.dust(p.x, 0, p.z, 6, 8, [.3, .29, .27]); };
  const set = (st, t = 0) => { C.st = st; C.t = t; };
  C.set = set;
  C.strike = (x, z, delay = .95, y = C.floor) => { if (C.st === 'strike') return; C.tgt = { x, y, z }; C.delay = delay; C.hitDone = false; set('strike'); Snd.shriek(clamp(1.2 - pdist(x, z) / 90, .35, 1), panOf(x, z)); };
  C.lureTo = (x, z, dur = 11, y = C.floor) => { if (C.st === 'strike' || C.st === 'script') return; C.tgt = { x, y, z }; C.lure = dur; set('attend'); Snd.tick(1, panOf(x, z)); };
  C.ear = { grace: 0, pos: () => C.p, hear(e, x, z, own) { if (C.st === 'script') return; const d = Math.hypot(C.p.x - x, C.p.z - z); if (own) S.att += e * .62 * clamp(1.35 - d / 62, .32, 1.25) * (C.lure > 0 && d > 13 ? .3 : 1); else if (e > .2) C.lureTo(x, z); }, fail(q) { C.lure = 0; C.st = 'x'; C.strike(q.x, q.z, 1.0, P.y > C.floor + 1.5 ? P.y : C.floor); } };
  const hit = () => {
    const q = C.tgt; C.hitDone = true; C.hits++; const d = Math.hypot(P.x - q.x, P.z - q.z); L.pf.dust(q.x, q.y, q.z, 3.4, 16, C.dust || [.36, .345, .32]); Snd.stomp(clamp(1.3 - d / 70, .2, 1), panOf(q.x, q.z)); Snd.crash(clamp(1 - d / 60, .1, .8), panOf(q.x, q.z)); shake(clamp(1.1 - d / 45, .1, 1)); if (C.onHit) C.onHit(q, d);
    if (S.mode === 'play' && !C.safe) { if (d < C.kill && C.soft) hurt(2, 'Dia mendengarmu', C.tip); else if (d < C.kill) die('Dia mendengarmu', C.tip || 'Jongkok dengan C, pilih pijakan yang sunyi, dan lempar botol untuk memancingnya pergi.'); else if (d < C.hurtR) hurt(1, 'Dia mendengarmu', 'Menjauh dari titik yang ia tuju.'); }
  };
  L.ticks.push(dt => {
    C.t += dt; C.lure = Math.max(0, C.lure - dt); const p = C.p, z = C.zone; let v = C.v, tr = 2.2, g = C.g;
    if (C.st === 'roam') { const cz = clamp(P.z, z[2], z[3]); g.set(clamp((z[0] + z[1]) / 2 + Math.sin(L.t * .31) * (z[1] - z[0]) * .5, z[0], z[1]), C.floor + C.y + Math.sin(L.t * .5) * 1.6, clamp(cz - 10 + Math.sin(L.t * .17 + 1) * 24, z[2], z[3])); v = 8; C.gp = .3; C.open += (.45 - C.open) * dt; C.jaw += (.05 - C.jaw) * dt * 3; if (S.att > .4 && S.last) { g.set(S.last.x, C.floor + 7.5, S.last.z); v = 13; C.open += (1 - C.open) * dt * 3; C.gp = .6; } }
    else if (C.st === 'attend') { g.set(C.tgt.x, C.tgt.y + 6.5, C.tgt.z); v = 27; C.gp = .6; C.open += (1 - C.open) * dt * 5; if (Math.hypot(p.x - g.x, p.z - g.z) < 4 || C.t > 3.2) { const q = C.tgt; C.strike(q.x, q.z, .4, q.y); } }
    else if (C.st === 'strike') { const q = C.tgt; if (C.t < C.delay) { g.set(q.x, q.y + 9, q.z); v = 34; tr = 5; C.gp = .85; C.jaw += (1 - C.jaw) * dt * 6; C.open += (1 - C.open) * dt * 8; k.scream = 1; } else { g.set(q.x, q.y + .9, q.z); v = 75; tr = 9; C.gp = 1.0; C.jaw += (.15 - C.jaw) * dt * 16; if (!C.hitDone && (p.y < q.y + 2.4 || C.t > C.delay + .5)) hit(); if (C.t > C.delay + .75) set(C.after || 'linger'); } }
    else if (C.st === 'linger') { const q = C.tgt; g.set(q.x + Math.sin(C.t * 1.3) * 1.6, q.y + 2.6 + Math.sin(C.t * 2) * .5, q.z + Math.cos(C.t) * 1.2); v = 7; C.gp = .55; C.open += (.7 - C.open) * dt * 2; C.jaw += (.1 - C.jaw) * dt * 3; if (C.t > 2.5 && C.lure <= 0) set(C.rest ? 'rest' : 'roam'); }
    else if (C.st === 'rest') { const r = C.rest; g.set(r[0], C.floor + r[1] + Math.sin(L.t * .8) * .25, r[2]); v = 13; C.gy = r[3]; C.gp = r[4]; C.open += (.6 + Math.sin(L.t * .6) * .2 - C.open) * dt * 2; C.jaw += (.06 - C.jaw) * dt * 3; }
    if (C.st !== 'strike') k.scream += ((C.scream || 0) - k.scream) * Math.min(1, dt * 5);
    const dx = g.x - p.x, dy = g.y - p.y, dz = g.z - p.z, D = Math.hypot(dx, dy, dz), m = Math.min(D * Math.min(1, dt * 4.2), v * dt); if (D > .001) { p.x += dx / D * m; p.y += dy / D * m; p.z += dz / D * m; }
    let yw = C.gy; if (C.st !== 'rest' && C.st !== 'script') { C.gy = null; const hx = p.x - k.fwd.x * 11, hz = p.z - k.fwd.z * 11; yw = Math.hypot(g.x - hx, g.z - hz) > 3 ? Math.atan2(g.x - hx, g.z - hz) : C.yaw; } if (yw === null || yw === undefined) yw = C.yaw;
    C.yaw += Math.atan2(Math.sin(yw - C.yaw), Math.cos(yw - C.yaw)) * Math.min(1, dt * tr * .8); C.pitch += (C.gp - C.pitch) * Math.min(1, dt * tr); k.open = C.open; k.jaw = clamp(C.jaw, 0, 1);
    if (o.move) o.move(dt, C); k.pose(p.x, p.y, p.z, C.yaw, C.pitch, Math.sin(L.t * .7) * .06); k.update(dt);
  });
  return C;
}
const TRI = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.05, -.03, 0, .06, -.02, 0, -.01, .06, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); return g; })();
const bottles = (B, x, y, z) => { B.box('wood', x, y, z, .62, .16, .42, { c: '#7a5f43' }); for (let i = 0; i < 8; i++) B.geo('flat', GEO.bottle, x - .22 + (i % 4) * .145, y + .22, z + (i < 4 ? -.09 : .09), { c: i % 3 ? '#3f8a63' : '#8a5a2a' }); };
const LEVELS = [];
