// Makhluk organik: kapsul-kapsul SDF dilebur jadi satu kulit (surface nets), lalu diberi tulang.
const Creature = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);

  function surfaceNets(f, nx, ny, nz, org, c) {
    const sy = nx, sz = nx * ny, idx = new Int32Array(nx * ny * nz).fill(-1), P = [], F = [];
    const co = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
    const ed = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      const i = x + y * sy + z * sz; let m = 0;
      for (let k = 0; k < 8; k++) if (f[i + co[k]] < 0) m |= 1 << k;
      if (!m || m === 255) continue;
      let n = 0, px = 0, py = 0, pz = 0;
      for (const [a, b] of ed) {
        if ((m >> a & 1) === (m >> b & 1)) continue;
        const fa = f[i + co[a]], t = fa / (fa - f[i + co[b]]);
        px += (a & 1) + t * ((b & 1) - (a & 1));
        py += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1));
        pz += (a >> 2) + t * ((b >> 2) - (a >> 2)); n++;
      }
      idx[i] = P.length / 3;
      P.push(org[0] + (x + px / n) * c, org[1] + (y + py / n) * c, org[2] + (z + pz / n) * c);
    }
    const quad = (a, b, c2, d, flip) => {
      if (a < 0 || b < 0 || c2 < 0 || d < 0) return;
      flip ? F.push(a, c2, b, a, d, c2) : F.push(a, b, c2, a, c2, d);
    };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const i = x + y * sy + z * sz, a = f[i] < 0;
      if (a !== f[i + 1] < 0) quad(idx[i - sy - sz], idx[i - sz], idx[i], idx[i - sy], !a);
      if (a !== f[i + sy] < 0) quad(idx[i - sz - 1], idx[i - 1], idx[i], idx[i - sz], !a);
      if (a !== f[i + sz] < 0) quad(idx[i - 1 - sy], idx[i - sy], idx[i], idx[i - 1], !a);
    }
    return { P, F };
  }

  // prims: {a,b,ra,rb,bone,c,k,w}  w = pelebaran sumbu x
  function skin(prims, bones, cell, soft) {
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const p of prims) for (const [q, r] of [[p.a, p.ra], [p.b, p.rb]]) for (let i = 0; i < 3; i++) {
      const m = r * (i ? 1 : (p.w || 1)) + cell * 4;
      lo[i] = Math.min(lo[i], q[i] - m); hi[i] = Math.max(hi[i], q[i] + m);
    }
    const n = lo.map((l, i) => Math.ceil((hi[i] - l) / cell) + 1), [nx, ny, nz] = n;
    const f = new Float32Array(nx * ny * nz).fill(1e3);
    const dist = (p, x, y, z) => {
      const w = p.w || 1, ax = p.a[0], bx = p.b[0], dx = (bx - ax), dy = p.b[1] - p.a[1], dz = p.b[2] - p.a[2];
      const qx = x - ax, qy = y - p.a[1], qz = z - p.a[2];
      const t = Math.max(0, Math.min(1, (qx * dx + qy * dy + qz * dz) / (dx * dx + dy * dy + dz * dz + 1e-9)));
      const ex = (qx - dx * t) / w, ey = qy - dy * t, ez = qz - dz * t;
      return Math.sqrt(ex * ex + ey * ey + ez * ez) - (p.ra + (p.rb - p.ra) * t);
    };
    for (const p of prims) {
      const k = p.k, a = [], b = [];
      for (let i = 0; i < 3; i++) {
        const m = Math.max(p.ra, p.rb) * (i ? 1 : (p.w || 1)) + k + cell * 2;
        a[i] = Math.max(0, Math.floor((Math.min(p.a[i], p.b[i]) - m - lo[i]) / cell));
        b[i] = Math.min(n[i] - 1, Math.ceil((Math.max(p.a[i], p.b[i]) + m - lo[i]) / cell));
      }
      for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) {
        const i = x + y * nx + z * nx * ny, d = dist(p, lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell), e = f[i];
        const h = Math.max(k - Math.abs(d - e), 0) / k;
        f[i] = Math.min(d, e) - h * h * k * .25;
      }
    }
    const { P, F } = surfaceNets(f, nx, ny, nz, lo, cell), N = P.length / 3;
    const si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), near = new Uint8Array(N);
    const bi = {}; bones.forEach((b, i) => bi[b[0]] = i);
    const acc = new Float32Array(bones.length), ds = new Float32Array(prims.length);
    for (let v = 0; v < N; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; let m = 1e9, mi = 0;
      prims.forEach((p, i) => { ds[i] = dist(p, x, y, z); if (ds[i] < m) { m = ds[i]; mi = i; } });
      near[v] = mi; acc.fill(0);
      prims.forEach((p, i) => { const q = (ds[i] - m) / soft; if (q < 4) acc[bi[p.bone]] = Math.max(acc[bi[p.bone]], Math.exp(-q * q)); });
      let tot = 0;
      for (let j = 0; j < 4; j++) {
        let b = 0; for (let i = 1; i < acc.length; i++) if (acc[i] > acc[b]) b = i;
        si[v * 4 + j] = b; sw[v * 4 + j] = acc[b]; tot += acc[b]; acc[b] = 0;
      }
      for (let j = 0; j < 4; j++) sw[v * 4 + j] /= tot;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    g.setIndex(F); g.computeVertexNormals(); g.userData.near = near;
    return g;
  }
  function paint(g, prims, pal) {
    const near = g.userData.near, c = new Float32Array(near.length * 3), col = new T.Color();
    for (let i = 0; i < near.length; i++) {
      const k = prims[near[i]].c; col.set(pal ? pal[k] : k).convertSRGBToLinear(); c.set([col.r, col.g, col.b], i * 3);
    }
    const o = g.clone(); o.setAttribute('color', new T.BufferAttribute(c, 3)); return o;
  }
  function rig(bones) {
    const map = {}, list = [];
    for (const [name, par, p] of bones) {
      const b = new T.Bone(); b.name = name; b.rest = V(...p); map[name] = b; list.push(b);
      if (par) { map[par].add(b); b.position.copy(b.rest).sub(map[par].rest); } else b.position.copy(b.rest);
    }
    return { map, list };
  }

  /* ---------- SANGKALA ---------- */
  const MB = [['root', null, [0, 0, 0]], ['hips', 'root', [0, 4.6, 0]], ['spine', 'hips', [0, 5.4, .3]], ['chest', 'spine', [0, 6.4, .9]],
    ['neck', 'chest', [0, 7.1, 1.2]], ['neck2', 'neck', [0, 8, 1.65]], ['head', 'neck2', [0, 8.7, 2.05]], ['jaw', 'head', [0, 8.4, 2.25]],
    ['t1', 'hips', [0, 4.2, -.8]], ['t2', 't1', [0, 3.3, -2.2]], ['t3', 't2', [0, 2.2, -3.9]], ['t4', 't3', [0, 1.35, -5.8]], ['t5', 't4', [0, .8, -7.8]], ['t6', 't5', [0, .6, -9.8]]];
  const MP = [];
  const mp = (a, b, ra, rb, bone, o = {}) => MP.push(Object.assign({ a, b, ra, rb, bone, c: '#524f50', k: .55 }, o));
  mp([0, 4.55, -.2], [0, 5.3, .25], 1.22, 1.22, 'hips', { w: 1.08 });
  mp([0, 5.3, .3], [0, 6.0, .7], 1.24, 1.26, 'spine', { w: 1.05, c: '#6b645e' });
  mp([0, 6.1, .75], [0, 6.75, 1.05], 1.26, 1.0, 'chest', { w: 1.2 });
  mp([0, 6.95, 1.1], [0, 7.9, 1.6], .92, .68, 'neck'); mp([0, 7.9, 1.6], [0, 8.6, 2.0], .68, .6, 'neck2');
  mp([0, 8.78, 2.0], [0, 8.82, 2.55], .58, .5, 'head', { w: 1.08, k: .3 });
  mp([0, 8.82, 2.6], [0, 8.72, 3.85], .43, .31, 'head', { w: 1.2, k: .25 });
  mp([0, 8.6, 2.7], [0, 8.56, 3.85], .34, .27, 'head', { w: 1.3, k: .1 });
  for (const s of [-1, 1]) {
    mp([s * .42, 9.2, 2.2], [s * .33, 9.06, 3.15], .2, .11, 'head', { k: .12, c: '#38373a' });
    mp([s * .5, 8.5, 2.2], [s * .42, 8.35, 2.6], .24, .18, 'head', { k: .2 });
    mp([s * .16, 8.98, 3.75], [s * .15, 8.94, 3.95], .09, .06, 'head', { k: .1 });
    const S = s < 0 ? 'L' : 'R';
    MB.push(['th' + S, 'hips', [s * .85, 4.4, .1]], ['sh' + S, 'th' + S, [s * 1.2, 2.55, .95]], ['ft' + S, 'sh' + S, [s * 1.25, 1.0, -.25]],
      ['ar' + S, 'chest', [s * 1.15, 6.35, 1.35]], ['fo' + S, 'ar' + S, [s * 1.6, 5.35, 1.6]]);
    mp([s * .85, 4.35, .05], [s * 1.2, 2.7, .85], 1.0, .6, 'th' + S); mp([s * 1.2, 2.55, .85], [s * 1.25, 1.05, -.2], .6, .35, 'sh' + S);
    mp([s * 1.25, 1.0, -.25], [s * 1.28, .36, .55], .38, .34, 'ft' + S, { k: .3 });
    for (const [dx, z] of [[-.45, 1.35], [0, 1.6], [.45, 1.35]]) mp([s * 1.28 + dx * .5, .34, .5], [s * 1.28 + dx, .18, z], .28, .16, 'ft' + S, { k: .18, c: '#38373a' });
    mp([s * 1.1, 6.4, 1.2], [s * 1.6, 5.4, 1.55], .46, .27, 'ar' + S, { k: .4 }); mp([s * 1.6, 5.4, 1.6], [s * 1.35, 4.85, 2.4], .27, .2, 'fo' + S, { k: .2 });
    for (const dx of [-.16, 0, .16]) mp([s * 1.35, 4.85, 2.4], [s * 1.3 + dx, 4.6, 2.72], .13, .07, 'fo' + S, { k: .1, c: '#38373a' });
  }
  mp([0, 8.22, 2.3], [0, 7.86, 3.6], .33, .22, 'jaw', { w: 1.45, k: .12 });
  [[0, 4.4, -.7], [0, 3.4, -2.1], [0, 2.25, -3.8], [0, 1.4, -5.7], [0, .85, -7.7], [0, .6, -9.7], [0, .55, -11.6]].reduce((a, b, i) => {
    const r = [1.12, .92, .7, .5, .33, .2, .07]; mp(a, b, r[i - 1], r[i], 't' + i, { k: .4 }); return b;
  });
  let mGeo, mats = [];
  const NOISE = `
    vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
    vec2 wor(vec3 p){vec3 i=floor(p),f=fract(p);float a=8.,b=8.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);vec3 r=g+h3(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}`;
  function hide(scale) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .08, skinning: true });
    m.uni = { uHeat: { value: 0 }, uB: { value: scale * .06 }, uRim: { value: new T.Color(.42, .24, .16) }, uT: { value: 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;uniform float uHeat,uB,uT;uniform vec3 uRim;vec2 W1;' + NOISE)
        .replace('#include <normal_fragment_maps>', `
          W1=wor(vR*vec3(3.2,2.6,3.2)); vec2 W2=wor(vR*9.);
          float H=(smoothstep(0.,.35,W1.y-W1.x)*1.+smoothstep(0.,.4,W2.y-W2.x)*.45)*uB;
          vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
          vec3 gr=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2);normal=normalize(abs(dt)*normal-gr);`)
        .replace('#include <emissivemap_fragment>', `
          float ms=smoothstep(.42,.75,sin(vR.y*2.1+sin(vR.x*2.3+vR.z*1.7)*1.6)*.5+.5);float cr=(1.-smoothstep(.0,.07,W1.y-W1.x))*ms;
          float where_=smoothstep(4.5,8.,vR.y)*.9+smoothstep(-.2,-1.6,vR.z)*smoothstep(2.,4.,vR.y)*.5;
          totalEmissiveRadiance+=vec3(3.,.5,.06)*cr*where_*uHeat*(.75+.25*sin(uT*7.+vR.y*2.));
          float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);
          totalEmissiveRadiance+=uRim*fr*(.5+.5*normal.y);
          diffuseColor.rgb*=.55+.6*smoothstep(0.,.4,W1.y-W1.x);`);
    };
    mats.push(m); return m;
  }
  function plate(w, h) {
    const s = new T.Shape(); s.moveTo(-w * .5, 0); s.lineTo(-w * .62, h * .35); s.lineTo(-w * .36, h * .42); s.lineTo(-w * .4, h * .72); s.lineTo(-w * .1, h * .7);
    s.lineTo(-w * .28, h); s.lineTo(w * .2, h * .74); s.lineTo(w * .16, h * .55); s.lineTo(w * .46, h * .4); s.lineTo(w * .5, 0);
    const g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 1 });
    g.translate(0, 0, -.025); g.rotateY(-Math.PI / 2); return g;
  }
  function monster(scale) {
    if (!mGeo) mGeo = paint(skin(MP, MB, .085, .32), MP);
    const { map: b, list } = rig(MB), mat = hide(scale), g = new T.Group(), body = new T.SkinnedMesh(mGeo, mat);
    body.add(b.root); g.add(body); g.updateMatrixWorld(true); body.bind(new T.Skeleton(list)); body.frustumCulled = false; body.castShadow = false;
    const pm = new T.MeshStandardMaterial({ color: 0x1b1a1c, roughness: .5, emissive: 0xff3a08, emissiveIntensity: 0 });
    const bone = new T.MeshStandardMaterial({ color: 0xb5a98c, roughness: .4 }), claw = new T.MeshStandardMaterial({ color: 0x141315, roughness: .35 });
    const eye = new T.MeshBasicMaterial({ color: new T.Color(4, 1.7, .25) }), gum = new T.MeshStandardMaterial({ color: 0x3a0f0c, roughness: .4, emissive: 0xff4a10, emissiveIntensity: 0, side: 2 });
    const at = (n, geo, m, p, r) => { const o = new T.Mesh(geo, m); o.position.set(...p).sub(b[n].rest); r && o.rotation.set(...r); b[n].add(o); o.frustumCulled = false; return o; };
    // sirip punggung
    const sp = [['neck2', 8.75, 1.35, .4, -.5], ['neck', 7.95, .8, .6, -.55], ['chest', 7.3, .1, .95, -.6], ['spine', 6.55, -.6, 1.3, -.75], ['hips', 5.65, -1.05, 1.35, -.9],
      ['t1', 4.75, -1.65, 1.1, -.75], ['t2', 3.75, -2.75, .85, -.65], ['t3', 2.75, -4.15, .62, -.5], ['t4', 1.75, -5.9, .42, -.35], ['t5', 1.1, -7.8, .28, -.2]];
    sp.forEach(([n, y, z, h, r], i) => {
      at(n, plate(h * 1.25, h * 1.95), pm, [0, y - .25, z], [r, 0, 0]);
      if (i > 0 && i < 9) for (const s of [-1, 1]) at(n, plate(h * .8, h * 1.15), pm, [s * h * .5, y - .3, z + h * .28], [r, 0, -s * .42]);
    });
    for (const s of [-1, 1]) {
      at('head', new T.SphereGeometry(.075, 10, 8), eye, [s * .47, 8.95, 2.85]);
      for (let i = 0; i < 8; i++) {
        const z = 2.7 + i * .16, h = .13 + (i % 3 === 0 ? .1 : 0);
        at('head', new T.ConeGeometry(.045, h, 5), bone, [s * (.4 - i * .016), 8.32 - i * .012, z], [Math.PI, 0, 0]);
        if (i < 7) at('jaw', new T.ConeGeometry(.04, h, 5), bone, [s * (.35 - i * .018), 8.36 - i * .055, z - .1], [.3, 0, 0]);
      }
      for (let i = 0; i < 3; i++) at('head', new T.ConeGeometry(.09 - i * .02, .5 - i * .1, 6), claw, [s * (.38 + i * .1), 9.12 - i * .24, 1.75], [-1.15, 0, -s * .35]);
      for (const [dx, z] of [[-.45, 1.5], [0, 1.78], [.45, 1.5]]) at('ft' + (s < 0 ? 'L' : 'R'), new T.ConeGeometry(.12, .42, 6), claw, [s * 1.28 + dx, .16, z], [Math.PI / 2 + .25, 0, 0]);
    }
    at('jaw', new T.BoxGeometry(.5, .04, .95), gum, [0, 8.27, 2.8], [.34, 0, 0]); at('head', new T.BoxGeometry(.55, .04, 1), gum, [0, 8.36, 2.95], [.1, 0, 0]);
    const mouth = new T.Object3D(); at('head', new T.BufferGeometry(), claw, [0, 8.2, 3.4]).add(mouth);
    g.scale.setScalar(scale);
    const M = { g, b, mat, pm, gum, eye, mouth, phase: 0, walk: 0, roar: 0, heat: 0, yaw: 0, pitch: 0, ty: 0, tp: 0, t: Math.random() * 9, onStep: null, last: 0, crouch: 0, scale };
    b.head.scale.setScalar(1.2); const A = (y, z) => Math.atan2(z, y), KN = [-1.85, .85], SH = [-1.55, -1.2], L1 = Math.hypot(...KN), L2 = Math.hypot(...SH);
    const S = 1.35; M.stride = S * 4 * scale; // meter tempuh per satu putaran fase
    M.update = dt => {
      M.t += dt; const t = M.t, w = M.walk;
      const f0 = Math.floor(M.phase * 2); if (Math.floor(M.last * 2) !== f0 && w > .3 && M.onStep) M.onStep(f0 & 1 ? 1 : -1); M.last = M.phase;
      M.yaw += (M.ty - M.yaw) * Math.min(1, dt * 2.2); M.pitch += (M.tp - M.pitch) * Math.min(1, dt * 2.2);
      const br = Math.sin(t * 1.1) * .02, ph = M.phase * Math.PI * 2;
      b.hips.position.y = b.hips.rest.y - .12 * w - M.crouch + Math.cos(ph * 2) * .07 * w; b.hips.rotation.set(.03 * w, Math.sin(ph) * .09 * w, Math.sin(ph) * .045 * w);
      b.spine.rotation.set(br, -Math.sin(ph) * .06 * w, 0); b.chest.rotation.set(br - M.roar * .16, -Math.sin(ph) * .06 * w, 0);
      b.neck.rotation.set(M.pitch * .3 - M.roar * .22 + Math.sin(ph * 2) * .02 * w, M.yaw * .3, 0); b.neck2.rotation.set(M.pitch * .3, M.yaw * .35, 0);
      b.head.rotation.set(M.pitch * .4 + M.roar * .2, M.yaw * .35, Math.sin(t * .7) * .04);
      b.jaw.rotation.x = -.2 + br * 2 + M.roar * (.62 + Math.sin(t * 34) * .025);
      for (let i = 1; i < 7; i++) b['t' + i].rotation.set(i < 3 ? 0 : Math.sin(t * .8 - i * .5) * .03 + (i === 3 ? .04 : 0), Math.sin(t * .75 - i * .65 + ph * w) * (.07 + .025 * i), 0);
      for (const [s, o] of [['L', 0], ['R', .5]]) {
        const p = ((M.phase + o) % 1 + 1) % 1; let z, lift = 0;
        if (p < .5) z = S - p * 4 * S; else { const q = (p - .5) * 2; z = -S + (1 - Math.cos(q * Math.PI)) * S; lift = Math.sin(q * Math.PI) * .85; }
        const y0 = b.hips.position.y - .2, ty = 1.0 + lift * w - y0, tz = -.35 + z * w, D = Math.min(Math.hypot(ty, tz), L1 + L2 - .02), dir = A(ty, tz);
        const ca = Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)); const k = dir - ca, kk = dir + ca;
        // lutut ke depan: pilih solusi dengan z lutut lebih besar
        const a1 = Math.sin(k) > Math.sin(kk) ? k : kk, ky = L1 * Math.cos(a1), kz = L1 * Math.sin(a1), d = D / Math.hypot(ty, tz);
        const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), r1 = wrap(a1 - A(...KN)), r2 = wrap(A(ty * d - ky, tz * d - kz) - A(...SH));
        b['th' + s].rotation.x = r1; b['sh' + s].rotation.x = r2 - r1; b['ft' + s].rotation.x = -r2 + (p > .5 ? Math.sin((p - .5) * 2 * Math.PI) * .5 * w : 0);
        b['ar' + s].rotation.x = Math.sin(ph + o * 6.28) * .16 * w - M.roar * .35 + br * 3; b['fo' + s].rotation.x = Math.sin(t * 1.3 + o * 5) * .07 - M.roar * .3;
      }
      mat.uni.uHeat.value = .06 + M.heat * 1.5; mat.uni.uT.value = t; pm.emissiveIntensity = M.heat * 2.2; gum.emissiveIntensity = M.heat * 3;
    };
    // maju sejauh d meter; fase ikut supaya telapak tidak meluncur
    M.advance = (d, dt) => { M.g.position.x += Math.sin(M.g.rotation.y) * d; M.g.position.z += Math.cos(M.g.rotation.y) * d; M.phase += d / M.stride; M.walk += ((d > 0 ? 1 : 0) - M.walk) * Math.min(1, dt * 1.6); };
    M.lookAt = p => {
      const h = b.head.getWorldPosition(V(0, 0, 0)), dx = p.x - h.x, dz = p.z - h.z; let y = Math.atan2(dx, dz) - g.rotation.y; y = Math.atan2(Math.sin(y), Math.cos(y));
      M.ty = T.MathUtils.clamp(y, -1.5, 1.5); M.tp = T.MathUtils.clamp(-Math.atan2(p.y - h.y, Math.hypot(dx, dz)), -.5, 1.1);
    };
    return M;
  }

  /* ---------- KALARAHU ---------- */
  // Satuan meter. Semua tulang menempel ke akar dan diatur langsung di ruang dunia, jadi leher bisa mengikuti kurva apa pun.
  const NN = 16, NL = 92, SEG = NL / NN, F0 = V(0, 0, 1), UP = V(0, 1, 0), kGeo = {};
  const kp = (L, a, b, ra, rb, bone, c = '#aeb0ac', k = 1, w = 1) => L.push({ a, b, ra, rb, bone, c, k, w });
  function buildKala() {
    const nb = [['root', null, [0, 0, 0]]], np = [], hb = [['root', null, [0, 0, 0]], ['head', 'root', [0, 0, 0]], ['jL', 'root', [-.9, -.7, 1.6]], ['jR', 'root', [.9, -.7, 1.6]]], hp = [], bb = [['root', null, [0, 0, 0]]], bp = [];
    const nr = u => 5.4 - 3.5 * Math.pow(u, .62);
    for (let i = 0; i < NN; i++) {
      const z = i * SEG, u = i / NN, v = (i + 1) / NN; nb.push(['n' + i, 'root', [0, 0, z + SEG / 2]]);
      kp(np, [0, 0, z], [0, 0, z + SEG], nr(u), nr(v), 'n' + i, i % 2 ? '#a3a6a4' : '#b0b1ab', 1.6);
      kp(np, [0, nr(u) * .72, z + 1], [0, nr(u) * 1.05, z + SEG * .62], nr(u) * .3, nr(u) * .16, 'n' + i, '#74797c', .9);
      kp(np, [0, -nr(u) * .55, z], [0, -nr(u) * .55, z + SEG], nr(u) * .62, nr(v) * .62, 'n' + i, '#c6c0b4', 1.2);
    }
    // kepala: tanpa mata, dahi membulat seperti paus, moncong panjang
    kp(hp, [0, 0, -2.5], [0, .5, 3.6], 1.95, 2.15, 'head', '#b0b1ab', 1, 1.12); kp(hp, [0, .5, 3.6], [0, .15, 10.6], 1.95, .72, 'head', '#b6b6af', .8, 1.42);
    kp(hp, [0, 1.75, 3.2], [0, 1.45, 6.2], 1.15, .7, 'head', '#8d9294', 1.1, 1.3); kp(hp, [0, 1.6, 6], [0, .75, 10.2], .3, .18, 'head', '#74797c', .5);
    for (const s of [-1, 1]) {
      kp(hp, [s * 1.7, .1, 1.6], [s * 1.75, -.25, 4.6], 1.0, .72, 'head', '#a3a6a4', .7); kp(hp, [s * 1.72, .85, 4.2], [s * 1.35, .72, 7.4], .42, .22, 'head', '#74797c', .45);
      kp(hp, [s * 1.35, -.45, 4.4], [s * .55, -.42, 10.6], .5, .34, 'head', '#7a6466', .35);
      const j = s < 0 ? 'jL' : 'jR'; kp(hp, [s * 1.25, -1.0, 1.7], [s * .95, -1.5, 6.4], .85, .6, j, '#a3a6a4', .5); kp(hp, [s * .95, -1.5, 6.4], [s * .5, -1.35, 10.6], .6, .36, j, '#b6b6af', .4);
      kp(hp, [s * .5, -1.35, 10.6], [s * .3, -.95, 11.5], .3, .12, j, '#74797c', .25); kp(hp, [s * .85, -1.0, 3.5], [s * .4, -1.05, 10.2], .3, .2, j, '#7a6466', .25);
    }
    // badan dan empat kaki panjang
    for (const [n, p] of [['b0', [0, 0, 0]], ['b1', [0, -3, -18]], ['b2', [0, -7, -34]], ['t0', [0, -14, -50]], ['t1', [0, -26, -68]], ['t2', [0, -40, -88]]]) bb.push([n, 'root', p]);
    kp(bp, [0, 2, 8], [0, 0, -4], 9.5, 11.5, 'b0', '#a3a6a4', 4); kp(bp, [0, -1, -8], [0, -4, -24], 11, 9.5, 'b1', '#b0b1ab', 4); kp(bp, [0, -5, -26], [0, -9, -40], 9.2, 6.5, 'b2', '#a3a6a4', 4);
    kp(bp, [0, -9, -42], [0, -19, -58], 6.2, 4.4, 't0', '#a3a6a4', 3); kp(bp, [0, -19, -58], [0, -32, -76], 4.4, 2.8, 't1', '#8d9294', 2); kp(bp, [0, -32, -76], [0, -46, -98], 2.8, .8, 't2', '#8d9294', 2);
    for (let i = 0; i < 9; i++) kp(bp, [0, 10 - i * .9, 6 - i * 5.4], [0, 13.5 - i * 1.1, 2 - i * 5.6], 2.2, .9, i < 3 ? 'b0' : i < 6 ? 'b1' : 'b2', '#74797c', 1.6);
    for (const s of [-1, 1]) for (const [k, a, b, c] of [['F', [s * 9, 1, 2], [s * 19, -21, -5], [s * 17, -50, 3]], ['H', [s * 6.5, -7, -33], [s * 14, -27, -25], [s * 13, -51, -36]]]) {
      const n = k + (s < 0 ? 'L' : 'R'); bb.push(['u' + n, 'root', a], ['l' + n, 'root', b], ['h' + n, 'root', c]);
      kp(bp, a, b, 5.2, 2.9, 'u' + n, '#a3a6a4', 3); kp(bp, b, c, 3.0, 1.9, 'l' + n, '#8d9294', 1.6); for (const d of [-1, 0, 1]) kp(bp, c, [c[0] + d * 4, c[1] - 3.6, c[2] + 7 - Math.abs(d) * 1.6], 1.7, .8, 'h' + n, '#74797c', 1);
    }
    kGeo.n = paint(skin(np, nb, .62, 1.7), np); kGeo.h = paint(skin(hp, hb, .19, .42), hp); kGeo.b = paint(skin(bp, bb, 1.5, 3), bp); Object.assign(kGeo, { nb, hb, bb });
  }
  function hideK(kind) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .04, skinning: true });
    m.uni = { uB: { value: kind === 'h' ? .1 : .22 }, uBeat: { value: 0 }, uGlow: { value: 1 }, uRim: { value: new T.Color(.06, .1, .12) }, uSc: { value: kind === 'h' ? 1 : .42 }, uZ: { value: kind === 'h' ? NL : 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;uniform float uB,uBeat,uGlow,uSc,uZ;uniform vec3 uRim;vec2 W1;' + NOISE)
        .replace('#include <normal_fragment_maps>', `
          vec3 q=vR*uSc; W1=wor(q*vec3(.62,.62,.3)); vec2 W2=wor(q*vec3(5.,5.,3.));
          float fold=pow(sin(q.z*2.6+sin(q.x*1.1)*.9+sin(q.y*1.3)*.8)*.5+.5,3.);
          float scar=1.-smoothstep(0.,.05,W1.y-W1.x);
          float H=(-fold*.55-scar*.35+smoothstep(.1,.5,W2.x)*.05)*uB;
          vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
          vec3 gr=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2);normal=normalize(abs(dt)*normal-gr);`)
        .replace('#include <emissivemap_fragment>', `
          float mot=sin(q.x*.9+sin(q.z*.7)*2.)*sin(q.z*1.3+q.y*1.1)*.5+.5;
          diffuseColor.rgb*=(1.-.3*scar)*(.34+.34*mot)*mix(1.,.74,fold);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.8,.88),smoothstep(-.4,1.6,vR.y*uSc));
          float w=fract(uBeat-(vR.z+uZ)*.006),pu=exp(-w*5.)+.55*exp(-fract(w-.17)*7.)*step(.17,w);
          vec2 S=wor(vR*uSc*vec3(1.6,1.6,1.25)+7.);float line=smoothstep(.55,.95,sin(vR.y*uSc*1.9+.6)*.5+.5);
          totalEmissiveRadiance+=vec3(.05,.55,.8)*smoothstep(.30,.06,S.x)*line*(.12+2.6*pu)*uGlow;
          float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=uRim*fr*(.5+.5*normal.y);`);
    };
    return m;
  }
  function kalarahu(withBody = true) {
    if (!kGeo.n) buildKala();
    const g = new T.Group(), mk = (geo, bones, kind) => { const { map, list } = rig(bones), mat = hideK(kind), o = new T.SkinnedMesh(geo, mat), h = new T.Group(); o.add(map.root); h.add(o); h.updateMatrixWorld(true); o.bind(new T.Skeleton(list)); o.frustumCulled = false; o.castShadow = true; g.add(h); return { o, b: map, mat, h }; };
    const nk = mk(kGeo.n, kGeo.nb, 'n'), hd = mk(kGeo.h, kGeo.hb, 'h'), bd = withBody ? mk(kGeo.b, kGeo.bb, 'b') : null, bone = new T.MeshStandardMaterial({ color: 0xcfc8b4, roughness: .3 }), flesh = new T.MeshStandardMaterial({ color: 0x3a1a20, roughness: .3, emissive: 0x0a5a78, emissiveIntensity: .4 });
    const at = (n, geo, m, p, r, s) => { const o = new T.Mesh(geo, m); o.position.set(...p).sub(hd.b[n].rest); r && o.rotation.set(...r); s && o.scale.set(...s); hd.b[n].add(o); o.frustumCulled = false; return o; };
    at('head', new T.SphereGeometry(1, 16, 10), flesh, [0, -.45, 5.4], null, [1.25, .32, 5]);
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
      const u = i / 16, z = 4.4 + u * 6.3, x = 1.38 - u * .82, h = .5 + (i % 3 === 0 ? .75 : (i % 2) * .22) * (1 - u * .3);
      at('head', new T.ConeGeometry(.1 + h * .05, h, 6), bone, [s * x, -.62 - h * .42, z], [Math.PI + .12, 0, s * .14]);
      if (i < 16) at(s < 0 ? 'jL' : 'jR', new T.ConeGeometry(.09 + h * .045, h * .9, 6), bone, [s * (x * .86 - .06), -.98 + h * .34, z - .2], [.12, 0, -s * .18]);
    }
    // kipas telinga: rusuk dengan selaput, membuka saat mendengarkan
    const RB = 10, SU = 6, LN = 7, veins = new T.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 46; i++) { let a = Math.random() * 512, b = 0; x.strokeStyle = `rgba(90,200,255,${.12 + Math.random() * .4})`; x.lineWidth = .6 + Math.random() * 1.8; x.beginPath(); x.moveTo(a, b); while (b < 256) x.lineTo(a += (Math.random() - .5) * 22, b += 9); x.stroke(); } return c; })());
    const fm = new T.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .5, emissiveMap: veins, emissive: 0x2ab4e6, emissiveIntensity: .5, transparent: true, opacity: .94 });
    const fans = [-1, 1].map(s => {
      const cols = (RB - 1) * SU + 1, geo = new T.BufferGeometry(), P = new Float32Array(cols * LN * 3), C = [], U = [], I = [];
      for (let c = 0; c < cols; c++) for (let l = 0; l < LN; l++) { const rib = c % SU === 0, e = l / (LN - 1), k = rib ? [.34 - e * .2, .33 - e * .2, .3 - e * .18] : [.085 - e * .045, .05 - e * .02, .065 - e * .02]; C.push(...k); U.push(c / (cols - 1), e); if (c < cols - 1 && l < LN - 1) { const a = c * LN + l; I.push(a, a + 1, a + LN, a + 1, a + LN + 1, a + LN); } }
      geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I); const o = new T.Mesh(geo, fm); o.frustumCulled = false; o.castShadow = true; hd.b.head.add(o); return { s, geo, P, cols };
    });
    const K = { g, nk, hd, bd, head: V(0, 0, 0), snout: V(0, 0, 0), fwd: V(0, 0, 1), open: .1, jaw: 0, scream: 0, t: Math.random() * 9, beat: 0, rate: .55, glow: 1, base: V(0, 40, -60), feet: {}, onStep: null, onBeat: null, bpos: V(0, 55, -60), byaw: 0 };
    const q1 = new T.Quaternion(), q2 = new T.Quaternion(), eu = new T.Euler(), m4 = new T.Matrix4(), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), d = V(0, 0, 0), pts = [], len = [];
    for (let i = 0; i < 49; i++) { pts.push(V(0, 0, 0)); len.push(0); }
    const fan = dt => {
      const o = K.open + Math.sin(K.t * 1.7) * .03;
      for (const f of fans) { const { s, P, cols } = f;
        for (let c0 = 0; c0 < cols; c0++) {
          const u = c0 / (cols - 1), an = .1 + u * 2.35, L0 = (6.6 + 2.6 * Math.sin(u * 3.1)) * (.55 + .45 * Math.min(1, o + .25)), rib = c0 % SU, sc = rib ? 1 - .2 * Math.sin(rib / SU * Math.PI) : 1, sx = s * Math.sin(an), cy = Math.cos(an);
          const k = Math.min(1, Math.max(0, o * 1.15 - u * .15)) * 1.25 + Math.sin(K.t * 26 + c0 * .8) * .05 * K.scream + Math.sin(K.t * 2.1 + c0 * .6) * .025, out = Math.sin(k), bk = -Math.cos(k);
          for (let l = 0; l < LN; l++) { const e = l / (LN - 1), r = e * L0 * sc, cv = e * e * 1.1; const i = (c0 * LN + l) * 3; P[i] = sx * (1.95 + r * out); P[i + 1] = .25 + cy * (1.95 + r * out); P[i + 2] = .5 + r * bk + cv * out; }
        }
        f.geo.attributes.position.needsUpdate = true; f.geo.computeVertexNormals();
      }
    };
    const setB = (B, n, p, q) => { const o = B.b[n]; o.position.copy(p); o.quaternion.copy(q); };
    // snout = ujung moncong. Arah: yaw 0 menghadap +z, pitch positif menunduk
    K.pose = (sx, sy, sz, yaw, pitch, roll = 0) => {
      eu.set(pitch, yaw, roll, 'YXZ'); q1.setFromEuler(eu); K.fwd.copy(F0).applyQuaternion(q1); K.snout.set(sx, sy, sz); K.head.copy(K.snout).addScaledVector(K.fwd, -11.2);
      setB(hd, 'head', K.head, q1); const J = K.jaw * .62 + K.scream * .1 * Math.sin(K.t * 40);
      for (const [n, s] of [['jL', -1], ['jR', 1]]) { a.copy(hd.b[n].rest).applyQuaternion(q1).add(K.head); q2.setFromEuler(eu.set(J, s * K.jaw * .3, 0, 'YXZ')); q2.premultiply(q1); setB(hd, n, a, q2); }
      // kurva leher dari pangkal ke kepala
      const p0 = K.base, p3 = b.copy(K.head).addScaledVector(K.fwd, 1.2), D = p0.distanceTo(p3), p1 = c.copy(p0).addScaledVector(K.baseDir || UP, D * .55), p2 = d.copy(p3).addScaledVector(K.fwd, -Math.min(30, D * .42)); p2.y += Math.min(16, D * .16);
      for (let i = 0; i < 49; i++) { const t = i / 48, u = 1 - t; pts[i].set(0, 0, 0).addScaledVector(p0, u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(p3, t * t * t); const w = Math.sin(K.t * .9 - i * .16) * .8 * Math.sin(t * Math.PI); pts[i].x += w; len[i] = i ? len[i - 1] + pts[i].distanceTo(pts[i - 1]) : 0; }
      const tot = len[48], up = a.set(0, 1, 0).applyQuaternion(q1), x = V(0, 0, 0), z = V(0, 0, 0), y = V(0, 0, 0); let j = 47;
      for (let i = NN - 1; i >= 0; i--) { const w = (i + .5) / NN * tot; while (j > 0 && len[j] > w) j--; const f = (w - len[j]) / (len[j + 1] - len[j] + 1e-6); z.copy(pts[j + 1]).sub(pts[j]).normalize(); x.crossVectors(up, z).normalize(); y.crossVectors(z, x); up.copy(y); m4.makeBasis(x, y, z); q2.setFromRotationMatrix(m4); nk.b['n' + i].position.copy(pts[j]).lerp(pts[j + 1], f); nk.b['n' + i].quaternion.copy(q2); nk.b['n' + i].scale.set(1, 1, tot / NL); }
    };
    const limb = (n, foot, pole, qb) => { const u = bd.b['u' + n], l = bd.b['l' + n], h = bd.b['h' + n], S = a.copy(u.rest).applyQuaternion(qb).add(K.bpos), L1 = u.rest.distanceTo(l.rest), L2 = l.rest.distanceTo(h.rest); b.copy(foot).sub(S); const D = Math.min(b.length(), L1 + L2 - .5); b.normalize(); const e = (L1 * L1 - L2 * L2 + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, L1 * L1 - e * e)); c.copy(pole).addScaledVector(b, -pole.dot(b)).normalize(); const kn = d.copy(S).addScaledVector(b, e).addScaledVector(c, hh);
      const B0 = V(0, 0, 0).copy(l.rest).sub(u.rest).normalize().applyQuaternion(qb), D0 = V(0, 0, 0).copy(kn).sub(S).normalize(); q2.setFromUnitVectors(B0, D0).multiply(qb); u.position.copy(S); u.quaternion.copy(q2);
      const B1 = V(0, 0, 0).copy(h.rest).sub(l.rest).normalize().applyQuaternion(qb), ft = V(0, 0, 0).copy(S).addScaledVector(b, D), D1 = V(0, 0, 0).copy(ft).sub(kn).normalize(); q2.setFromUnitVectors(B1, D1).multiply(qb); l.position.copy(kn); l.quaternion.copy(q2); h.position.copy(ft); h.quaternion.copy(qb); };
    // badan melangkah sendiri: kaki yang tertinggal jauh dipindahkan satu per satu
    K.walk = (x, y, z, yaw, dt, ground = 0) => {
      if (!bd) return; const k = Math.min(1, dt * .9); K.bpos.x += (x - K.bpos.x) * k; K.bpos.z += (z - K.bpos.z) * k; K.bpos.y += (y + Math.sin(K.t * .6) * 1.2 - K.bpos.y) * k; K.byaw += Math.atan2(Math.sin(yaw - K.byaw), Math.cos(yaw - K.byaw)) * k * .6;
      const qb = V.q || (V.q = new T.Quaternion()); qb.setFromAxisAngle(UP, K.byaw); let busy = false; for (const n in K.feet) if (K.feet[n].t < 1) busy = true;
      for (const n of ['FL', 'HR', 'FR', 'HL']) {
        const h = bd.b['h' + n].rest, w = V(h.x * 1.15, 0, h.z + 2).applyQuaternion(qb).add(K.bpos); w.y = ground + 3.6; const f = K.feet[n] || (K.feet[n] = { p: w.clone(), a: w.clone(), b: w.clone(), t: 1 });
        if (f.t >= 1 && !busy && Math.hypot(f.p.x - w.x, f.p.z - w.z) > 11) { f.a.copy(f.p); f.b.copy(w).add(V((w.x - f.p.x) * .25, 0, (w.z - f.p.z) * .25)); f.t = 0; busy = true; }
        if (f.t < 1) { f.t += dt / 1.5; const u = Math.min(1, f.t), e = u * u * (3 - 2 * u); f.p.lerpVectors(f.a, f.b, e); f.p.y += Math.sin(u * Math.PI) * 11; if (f.t >= 1 && K.onStep) K.onStep(f.p); }
        limb(n, f.p, V((n[1] === 'L' ? -1 : 1) * .9, .2, n[0] === 'F' ? -.8 : .7).applyQuaternion(qb), qb);
      }
      for (const n of ['b0', 'b1', 'b2', 't0', 't1', 't2']) { const o = bd.b[n], i = 'b0b1b2t0t1t2'.indexOf(n) / 2, s = Math.sin(K.t * .5 - i * .7) * (i > 2 ? 4 : .6); o.position.copy(o.rest); o.position.x += s; o.position.applyQuaternion(qb).add(K.bpos); o.quaternion.copy(qb); }
      K.base.set(0, 5, 9).applyQuaternion(qb).add(K.bpos);
    };
    K.update = dt => {
      K.t += dt; const o = K.beat; K.beat += dt * K.rate; if (Math.floor(o) !== Math.floor(K.beat) && K.onBeat) K.onBeat();
      for (const m of [nk, hd, bd]) if (m) { m.mat.uni.uBeat.value = K.beat; m.mat.uni.uGlow.value = K.glow; }
      const p = K.beat % 1, pu = Math.exp(-p * 5) + (p > .17 ? .55 * Math.exp(-(p - .17) * 7) : 0); fm.emissiveIntensity = (.12 + pu * .9 + K.scream) * K.glow; flesh.emissiveIntensity = .2 + K.scream * 1.6 + pu * .3; fan(dt);
    };
    fan(0); return K;
  }

  /* ---------- MANUSIA ---------- */
  const HB = [['root', null, [0, 0, 0]], ['hip', 'root', [0, .95, 0]], ['chest', 'hip', [0, 1.15, 0]], ['head', 'chest', [0, 1.5, 0]]];
  const HP = [], hp = (a, b, ra, rb, bone, c, k = .05, w = 1) => HP.push({ a, b, ra, rb, bone, c, k, w });
  hp([0, .93, 0], [0, 1.02, 0], .115, .115, 'hip', 'leg', .06, 1.25); hp([0, 1.08, 0], [0, 1.36, .0], .11, .125, 'chest', 'top', .08, 1.35);
  hp([0, 1.44, 0], [0, 1.52, .01], .05, .05, 'head', 'skin', .03); hp([0, 1.61, .015], [0, 1.66, .01], .088, .095, 'head', 'skin', .03);
  hp([0, 1.67, -.02], [0, 1.7, -.015], .1, .092, 'head', 'hair', .02);
  for (const s of [-1, 1]) {
    const S = s < 0 ? 'L' : 'R';
    HB.push(['th' + S, 'hip', [s * .095, .92, 0]], ['sh' + S, 'th' + S, [s * .1, .5, .02]], ['ar' + S, 'chest', [s * .19, 1.4, 0]], ['fo' + S, 'ar' + S, [s * .25, 1.13, 0]]);
    hp([s * .095, .9, 0], [s * .1, .52, .02], .085, .062, 'th' + S, 'leg'); hp([s * .1, .5, .02], [s * .1, .1, -.01], .06, .042, 'sh' + S, 'leg');
    hp([s * .1, .06, -.02], [s * .11, .045, .13], .045, .04, 'sh' + S, 'shoe'); hp([s * .18, 1.39, 0], [s * .25, 1.14, 0], .058, .045, 'ar' + S, 'top');
    hp([s * .25, 1.13, 0], [s * .25, .9, .05], .04, .034, 'fo' + S, 'skin');
  }
  const PAL = [['#7b2f2a', '#23262e', '#8a5f45', '#120e0d', '#ddd'], ['#a08a52', '#2c3444', '#7a5038', '#1a1210', '#222'], ['#3c5a68', '#3b3a38', '#996c50', '#0c0b0c', '#444'], ['#b9b4aa', '#1d2230', '#80563e', '#191312', '#633'],
    ['#3f4630', '#3a4030', '#7a5038', '#30361f', '#15140f'], ['#d9d4c8', '#25465e', '#8f644a', '#0e0c0d', '#ddd'], ['#6d6352', '#3a352c', '#84593f', '#8d8a86', '#222'], ['#6f6b65', '#5b5853', '#7d766e', '#66625d', '#55524d'], ['#827d75', '#625f59', '#857e75', '#6e6a64', '#55524d'], ['#3f8f8a', '#3f8f8a', '#8a5f45', '#140f0e', '#ddd'], ['#d8641c', '#24303c', '#84593f', '#15110f', '#1a1a1a']]
    .map(([top, leg, skin2, hair, shoe]) => ({ top, leg, skin: skin2, hair, shoe }));
  let hGeo; const hC = {};
  function human(pi) {
    hGeo = hGeo || skin(HP, HB, .026, .03); const geo = hC[pi] = hC[pi] || paint(hGeo, HP, PAL[pi]);
    const { map: b, list } = rig(HB), m = new T.SkinnedMesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, skinning: true })), g = new T.Group();
    m.add(b.root); g.add(m); g.updateMatrixWorld(true); m.bind(new T.Skeleton(list)); m.frustumCulled = false; m.castShadow = true;
    if (pi === 4) { const r = new T.Mesh(new T.BoxGeometry(.05, .09, .75), new T.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .5 })); r.position.set(.1, .1, .3); b.chest.add(r); }
    const H = { g, b, t: Math.random() * 9, mode: 'idle', speed: 1 };
    H.update = dt => {
      H.t += dt * (H.mode === 'run' ? 11 * H.speed : 1.6); const s = Math.sin(H.t), run = H.mode === 'run' ? 1 : 0;
      b.hip.position.y = .95 + Math.abs(Math.cos(H.t)) * .06 * run; b.chest.rotation.x = run * .22 + (H.mode === 'aim' ? .05 : 0) + (1 - run) * s * .02;
      for (const [k, q] of [['L', 1], ['R', -1]]) {
        b['th' + k].rotation.x = -s * q * .85 * run; b['sh' + k].rotation.x = Math.max(0, Math.cos(H.t) * q) * 1.5 * run + .15 * run;
        const aim = H.mode === 'aim', wave = H.mode === 'wave' && q < 0;
        b['ar' + k].rotation.set(aim ? -1.25 : wave ? -2.7 : s * q * .8 * run, 0, aim ? q * .3 : wave ? Math.sin(H.t * 5) * .3 : 0); b['fo' + k].rotation.x = aim ? -.5 : -1.4 * run - .1;
      }
      if (H.mode === 'hush') { b.arR.rotation.set(-2.35, 0, .55); b.foR.rotation.x = -.9; b.chest.rotation.x = .28; b.hip.position.y = .72; for (const k of ['L', 'R']) { b['th' + k].rotation.x = -.95; b['sh' + k].rotation.x = 1.5; } }
      if (H.mode === 'down') { m.rotation.x = -Math.PI / 2; m.position.y = .15; b.arR.rotation.x = -2.2 + s * .3; } else { m.rotation.x = 0; m.position.y = 0; }
    };
    H.update(0); return H;
  }
  return { monster, human, kalarahu };
})();
