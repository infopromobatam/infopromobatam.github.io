// Semua suara disintesis langsung, tanpa berkas audio.
const Snd = (() => {
  let c, out, rev, nb, brown, on = false, loops = {}, mute = false;
  const S = { get ctx() { return c; } };
  const guard = f => (...a) => { if (on) try { return f(...a); } catch (e) { console.warn('audio', e); } };
  S.init = () => {
    if (on) { c.resume(); return; }
    try {
      c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = .8;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 7; out.connect(comp).connect(c.destination);
      const n = c.sampleRate * 2; nb = c.createBuffer(1, n, c.sampleRate); brown = c.createBuffer(1, n, c.sampleRate);
      const a = nb.getChannelData(0), b = brown.getChannelData(0); let l = 0;
      for (let i = 0; i < n; i++) { a[i] = Math.random() * 2 - 1; l = (l + a[i] * .03) / 1.015; b[i] = l * 5; }
      const ir = c.createBuffer(2, c.sampleRate * 3, c.sampleRate);
      for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
      rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .55; rev.connect(rg).connect(out); on = true;
    } catch (e) { console.warn(e); }
  };
  S.mute = () => { mute = !mute; if (on) out.gain.value = mute ? 0 : .8; return mute; };
  S.suspend = b => { if (on) b ? c.suspend() : c.resume(); };
  const bus = (vol, pan = 0, wet = 0) => { const g = c.createGain(), p = c.createStereoPanner(); g.gain.value = vol; p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(out); if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(rev); } return g; };
  const env = (g, t, pts) => { g.gain.setValueAtTime(pts[0][1], t); for (const [d, v] of pts.slice(1)) g.gain.exponentialRampToValueAtTime(Math.max(v, .0001), t + d); };
  const noise = (dest, t, dur, type, f0, f1, vol, q = 1, att = .005, buf = nb) => {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, [[0, .0001], [att, vol], [dur, .0001]]);
    s.connect(f).connect(g).connect(dest); s.start(t, Math.random()); s.stop(t + dur + .05);
  };
  const tone = (dest, t, dur, type, f0, f1, vol, att = .005) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, [[0, .0001], [att, vol], [dur, .0001]]); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .05); return o;
  };
  const shaper = k => { const w = c.createWaveShaper(), a = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; a[i] = Math.tanh(x * k); } w.curve = a; return w; };
  const roarBase = (vol, pan, dur, k) => {
    const t = c.currentTime, b = bus(vol, pan, .9), sh = shaper(5), pre = c.createGain(); pre.connect(sh);
    for (const [f, q, g] of [[190, 1.2, 1], [480, 2.5, .8], [1150, 3, .4], [2600, 2, .13]]) {
      const bp = c.createBiquadFilter(), gg = c.createGain(); bp.type = 'bandpass'; bp.Q.value = q; gg.gain.value = g;
      bp.frequency.setValueAtTime(f * k * .7, t); bp.frequency.linearRampToValueAtTime(f * k * 1.35, t + dur * .3); bp.frequency.linearRampToValueAtTime(f * k * .55, t + dur); sh.connect(bp).connect(gg).connect(b);
    }
    const am = c.createGain(); am.gain.value = .65; const lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'sawtooth'; lfo.frequency.setValueAtTime(23, t); lfo.frequency.linearRampToValueAtTime(38, t + dur * .35); lfo.frequency.linearRampToValueAtTime(12, t + dur);
    lg.gain.value = .38; lfo.connect(lg).connect(am.gain); lfo.start(t); lfo.stop(t + dur); am.connect(pre);
    for (const [r, ty, v] of [[1, 'sawtooth', .5], [1.51, 'sawtooth', .3], [2.03, 'square', .18], [.5, 'sine', .9]]) {
      const o = c.createOscillator(), g = c.createGain(); o.type = ty; const f = 72 * k * r;
      o.frequency.setValueAtTime(f * .75, t); o.frequency.exponentialRampToValueAtTime(f * 1.75, t + dur * .22); o.frequency.exponentialRampToValueAtTime(f * 1.3, t + dur * .55); o.frequency.exponentialRampToValueAtTime(f * .5, t + dur);
      env(g, t, [[0, .0001], [dur * .12, v], [dur * .6, v * .8], [dur, .0001]]); o.connect(g).connect(am); o.start(t); o.stop(t + dur + .1);
    }
    noise(am, t, dur, 'bandpass', 500 * k, 260 * k, .5, .7, dur * .2);
  };
  S.roar = guard((v = 1, p = 0) => { roarBase(v * .55, p, 4.2, 1); });
  S.growl = guard((v = 1, p = 0) => { roarBase(v * .3, p, 3, .55); });
  S.screech = guard((v = 1, p = 0) => { roarBase(v * .22, p, .75, 6.5); });
  S.stomp = guard((v = 1, p = 0) => { const t = c.currentTime, b = bus(v, p, .5); tone(b, t, 1.1, 'sine', 62, 24, 1.1); noise(b, t, 1.3, 'lowpass', 260, 50, .9, .7); noise(b, t + .08, .9, 'bandpass', 1400, 500, .08, .6); });
  S.boom = guard((v = 1, p = 0) => { const t = c.currentTime, b = bus(v, p, .8); tone(b, t, .9, 'sine', 95, 26, .9); noise(b, t, 1.9, 'lowpass', 1500, 70, .95, .6); noise(b, t, .12, 'highpass', 2200, 900, .35); });
  S.crash = guard((v = 1, p = 0) => { const t = c.currentTime, b = bus(v, p, .5); for (let i = 0; i < 7; i++) noise(b, t + i * .07 + Math.random() * .05, .35, 'bandpass', 500 + Math.random() * 1300, 200, .3, 1.3); noise(b, t, 1.4, 'lowpass', 600, 90, .6); });
  S.glass = guard((v = 1, p = 0) => { const t = c.currentTime, b = bus(v * 1.6, p, .5); noise(b, t, .35, 'highpass', 3500, 5500, .7); for (let i = 0; i < 22; i++) tone(b, t + Math.random() * .8, .13, 'sine', 2400 + Math.random() * 5200, 2300, .1); });
  S.gun = guard((v = 1, p = 0) => { const t = c.currentTime, b = bus(v * .5, p, .4), n = 3 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) { noise(b, t + i * .1, .1, 'lowpass', 3600, 400, .8); tone(b, t + i * .1, .07, 'square', 170, 60, .25); } });
  S.step = guard((v = 1, f = 'conc') => { const t = c.currentTime, b = bus(v * (f === 'ash' ? 2.4 : f === 'glass' || f === 'water' ? 1.3 : 1.1)); if (f === 'ash') { noise(b, t, .13, 'lowpass', 520, 140, .8, .7, .02); noise(b, t + .03, .1, 'bandpass', 2600, 1500, .07, .8, .02); return; } if (f === 'water') { noise(b, t, .34, 'bandpass', 900, 380, .9, .9, .05); noise(b, t + .05, .3, 'highpass', 2200, 1500, .16, .7, .08); return; } noise(b, t, .09, 'lowpass', 750 + 500 * Math.random(), 160, .9); tone(b, t, .06, 'sine', 110, 55, .5); if (f === 'metal') { tone(b, t, .3, 'sine', 236, 228, .16); tone(b, t, .2, 'triangle', 611, 600, .05); } if (f === 'glass') { noise(b, t, .16, 'highpass', 3000, 5200, .6); for (let i = 0; i < 6; i++) tone(b, t + Math.random() * .14, .06, 'sine', 3000 + Math.random() * 4500, 2600, .12); } });
  S.click = guard(() => { const t = c.currentTime, b = bus(.35); noise(b, t, .03, 'highpass', 2500, 1800, .7); tone(b, t, .03, 'square', 1500, 900, .15); });
  S.beep = guard((f = 1250, v = .1) => { tone(bus(v), c.currentTime, .11, 'square', f, f, .5); });
  S.pick = guard(() => { const b = bus(.2), t = c.currentTime; tone(b, t, .12, 'triangle', 660, 660, .6); tone(b, t + .09, .22, 'triangle', 990, 990, .6); });
  S.radio = guard(() => { const b = bus(.12), t = c.currentTime; noise(b, t, .16, 'bandpass', 1900, 1500, .9, 2); tone(b, t + .14, .06, 'square', 950, 950, .25); });
  S.hurt = guard(() => { const b = bus(.6), t = c.currentTime; tone(b, t, .3, 'sawtooth', 190, 65, .5); noise(b, t, .25, 'lowpass', 900, 150, .9); });
  S.heart = guard((v = 1) => { const b = bus(v), t = c.currentTime; tone(b, t, .17, 'sine', 58, 36, .9); tone(b, t + .2, .17, 'sine', 50, 32, .65); });
  S.glitch = guard(() => { const b = bus(.2), t = c.currentTime; for (let i = 0; i < 6; i++) tone(b, t + i * .045, .04, 'square', 200 + Math.random() * 3000, 100 + Math.random() * 900, .4); });
  S.spray = guard(() => noise(bus(.3), c.currentTime, .3, 'highpass', 1800, 2600, .7));
  S.charge = guard((d = 3.5) => { const b = bus(.4, 0, .5), t = c.currentTime; tone(b, t, d, 'sawtooth', 42, 260, .35, d * .85); tone(b, t, d, 'sine', 84, 900, .3, d * .9); noise(b, t, d, 'bandpass', 200, 2400, .4, 2, d * .9); });
  S.beam = guard((d = 1.6) => { const b = bus(.7, 0, .6), t = c.currentTime; noise(b, t, d, 'bandpass', 900, 350, 1, .6, .05); tone(b, t, d, 'sawtooth', 130, 70, .5, .04); tone(b, t, d, 'square', 57, 44, .4, .04); });
  S.jet = guard((v = .5) => { const b = bus(v, 0, .4), t = c.currentTime; noise(b, t, 4, 'bandpass', 2600, 300, .9, .8, 1.5); });
  S.ring = guard(() => { const b = bus(.16), t = c.currentTime; for (let i = 0; i < 6; i++) tone(b, t + i * .11, .09, 'sine', i % 2 ? 1180 : 940, i % 2 ? 1180 : 940, .7); noise(b, t, .7, 'lowpass', 130, 120, .8); });
  S.metal = guard((v = 1, p = 0) => { const b = bus(v * .4, p, .8), t = c.currentTime; tone(b, t, 1.8, 'sawtooth', 210, 68, .25, .4); tone(b, t, 1.5, 'square', 337, 120, .1, .3); noise(b, t, 1.3, 'bandpass', 700, 260, .5, 6, .3); });
  S.whoosh = guard(() => noise(bus(.9), c.currentTime, .22, 'bandpass', 500, 1500, .7, 1, .08));
  S.splash = guard((v = 1, p = 0) => { const b = bus(v * 1.3, p, .4), t = c.currentTime; noise(b, t, .7, 'bandpass', 1300, 350, .9, .6, .02); noise(b, t, .5, 'highpass', 2600, 1700, .25, .7, .04); });
  // klik ekolokasi: pendek, kering, bergema
  S.tick = guard((v = 1, p = 0) => { const b = bus(v * 3, p, .8), t = c.currentTime; noise(b, t, .018, 'bandpass', 2300, 1500, 1, 2.2, .001); tone(b, t, .03, 'sine', 880, 320, .5, .001); });
  S.shriek = guard((v = 1, p = 0) => { roarBase(v * .34, p, 1.7, 2.9); const b = bus(v * .16, p, .9), t = c.currentTime; for (const [f, g] of [[1500, .5], [1583, .45], [2240, .25]]) { tone(b, t, 1.6, 'sawtooth', f * .6, f, g, .25); } });
  S.moan = guard((v = 1, p = 0, k = 1) => { const b = bus(v * .5, p, 1), t = c.currentTime; for (const [f, g, d] of [[58, .7, 5], [87.5, .4, 4.6], [117, .22, 4.2], [176, .1, 3.6]]) { const o = tone(b, t, d, 'sine', f * k, f * k * .62, g, 1.1), l = c.createOscillator(), a = c.createGain(); l.frequency.value = 4.3; a.gain.value = f * .02; l.connect(a).connect(o.frequency); l.start(t); l.stop(t + d); } });
  S.beat = guard((v = 1, p = 0) => { const b = bus(v, p, .35), t = c.currentTime; tone(b, t, .34, 'sine', 52, 27, 1); tone(b, t + .31, .3, 'sine', 45, 25, .7); noise(b, t, .16, 'lowpass', 130, 60, .5, .7); });
  S.ecg = guard((v = 1, p = 0) => { tone(bus(v * .6, p, .25), c.currentTime, .1, 'sine', 990, 990, .7); });
  S.ews = guard((v = 1, p = 0) => { const b = bus(v * .75, p, .3), t = c.currentTime; for (let i = 0; i < 4; i++) { tone(b, t + i * .24, .2, 'square', 853, 853, .22, .01); tone(b, t + i * .24, .2, 'square', 960, 960, .22, .01); } });
  S.creak = guard((v = 1, p = 0) => { const b = bus(v * 1.4, p, .8), t = c.currentTime; tone(b, t, 1.3, 'sawtooth', 160, 92, .2, .5); noise(b, t, 1.2, 'bandpass', 420, 210, .5, 9, .4); });
  S.knock = guard((v = 1, p = 0) => { const b = bus(v * .7, p, .9), t = c.currentTime; for (const d of [0, .34, .68]) { tone(b, t + d, .09, 'sine', 190, 95, .9, .002); noise(b, t + d, .05, 'bandpass', 900, 500, .5, 1.5, .002); } });
  S.breath = guard((v = 1, p = 0) => { const b = bus(v * 1.5, p, .6), t = c.currentTime; noise(b, t, 2.2, 'bandpass', 260, 520, .8, .8, .9); noise(b, t + 2.1, 2.6, 'lowpass', 480, 140, .7, .7, .5); });
  S.cough = guard((v = 1, p = 0) => { const b = bus(v * 1.6, p, .5), t = c.currentTime; for (const d of [0, .3]) { noise(b, t + d, .16, 'bandpass', 720, 380, 1, 1.4, .01); tone(b, t + d, .13, 'sawtooth', 175, 110, .3, .01); } });
  S.loop = guard((name, vol, ramp = 1) => {
    let L = loops[name];
    if (!L) {
      if (!vol) return; const g = c.createGain(); g.gain.value = 0; g.connect(out); L = loops[name] = { g };
      const src = (type, f, q, v, lf, ld, buf = brown) => {
        const s = c.createBufferSource(), b = c.createBiquadFilter(), k = c.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; k.gain.value = v; s.connect(b).connect(k).connect(g); s.start(0, Math.random());
        if (lf) { const o = c.createOscillator(), d = c.createGain(); o.type = 'square'; o.frequency.value = lf; d.gain.value = v * ld; o.connect(d).connect(k.gain); o.start(); }
      };
      const osc = (type, f, v, lf, ld) => { const o = c.createOscillator(), k = c.createGain(); o.type = type; o.frequency.value = f; k.gain.value = v; o.connect(k).connect(g); o.start(); if (lf) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = lf; d.gain.value = ld; l.connect(d).connect(o.frequency); l.start(); } };
      if (name === 'rumble') src('lowpass', 85, .6, 1.3);
      if (name === 'fire') { src('bandpass', 480, .5, .5); src('highpass', 3200, .5, .035, 0, 0, nb); }
      if (name === 'siren') { osc('triangle', 620, .1, .13, 190); osc('triangle', 470, .06, .09, 140); g.connect(rev); }
      if (name === 'heli') { src('lowpass', 420, .8, .9, 11.5, .9); src('bandpass', 1800, 1, .05, 0, 0, nb); }
      if (name === 'gen') { osc('sawtooth', 48, .3, 6, 3); src('lowpass', 300, 1, .5, 17, .7); }
      if (name === 'drone') { osc('sawtooth', 41, .12, .07, .8); osc('sawtooth', 43.6, .12, .05, 1); osc('sine', 61.5, .25, .11, 1.5); g.gain.value = 0; }
      if (name === 'tense') { osc('sawtooth', 311, .025, 5.5, 5); osc('sawtooth', 329, .025, 6.1, 5); osc('sawtooth', 155, .03, 4, 3); g.connect(rev); }
      if (name === 'klax') { const o = c.createOscillator(), k = c.createGain(), l = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 415; l.type = 'square'; l.frequency.value = 2.2; a.gain.value = 95; l.connect(a).connect(o.frequency); k.gain.value = .16; o.connect(k).connect(g); o.start(); l.start(); g.connect(rev); }
      if (name === 'horn') { osc('sawtooth', 82, .15); osc('sawtooth', 110.4, .12); osc('sawtooth', 164, .06); src('lowpass', 300, .6, .18); g.connect(rev); }
      if (name === 'caralarm') { osc('square', 760, .1, 2.6, 260); osc('square', 1140, .035, 2.6, 380); }
      if (name === 'flow') { src('lowpass', 700, .5, .42); src('bandpass', 1900, .6, .1, 0, 0, nb); }
      if (name === 'sea') { src('lowpass', 330, .5, .3); src('bandpass', 1100, .5, .03, 0, 0, nb); }
      if (name === 'wind') { src('bandpass', 240, 1.4, .5); src('bandpass', 620, 3, .16); }
      if (name === 'hum') { osc('sine', 50, .12); osc('sine', 100.4, .05); src('lowpass', 160, .6, .14); }
      if (name === 'tinnitus') osc('sine', 5200, .06);
      if (name === 'spray') src('highpass', 1500, .5, .5, 0, 0, nb);
    }
    L.g.gain.cancelScheduledValues(c.currentTime); L.g.gain.setTargetAtTime(vol, c.currentTime, ramp / 3);
  });
  S.stopAll = guard(() => { for (const k in loops) S.loop(k, 0, .3); });
  return S;
})();
