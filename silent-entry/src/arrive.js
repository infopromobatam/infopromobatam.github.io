// Nothing hunts him when a stage opens. First there are signs, each heard from a real place. Then one clear moment, seen. Only after that is the animal loose.
// A stage gives: signs [second, sound, place, volume], when(g, ray, seconds, dt), shots(A), loose(A), and breaks if the moment may interrupt the work in his hands.
export function arrive(dt, A, L) {
  const { g } = A, a = L.arrive, x = g.x, p = g.ray; if (!a || x.out || g.hunters[0].state !== 'pen') return false;
  const was = x.wait || 0, t = x.wait = was + dt; for (const [at, key, [sx, sz], v] of a.signs) if (was < at && t >= at) g.sfx(key, { x: sx, z: sz }, v);
  if (g.act && !(a.breaks && g.act.work) || p.locker || p.y > .02 || !a.when(g, p, t, dt)) return false;
  if (g.act?.work) g.act.keep?.(1 - g.act.t / g.act.len); g.act = null; g.meter = null; x.out = 1; A.scene(a.shots(A), () => { a.loose(A); A.check(); }); return true;
}
