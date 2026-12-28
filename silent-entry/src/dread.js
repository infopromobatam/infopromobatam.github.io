// Tempo of the hunt. One animal, one rule: pressure builds while it is near him, then it goes away and lets him breathe, and then it comes back.
// It never tells the animal where Ray is. When things stay quiet too long the animal is drawn to the part of the building his task is in, and it still has to find him there itself.
import { L } from './level.js';
const ROAM = L?.ROAM || [];
const AFTER = ['chase', 'coil', 'leap', 'recover', 'ram', 'repel', 'cut', 'script', 'probe'], D2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function makeDread() {
  return {
    press: 0, calm: 0, omen: 12, left: 0,
    reset() { this.press = 0; this.calm = 0; this.omen = 12; },
    update(dt, g, sight, free) {
      const h = g.hunter, p = g.ray; if (!h || h.state === 'pen') return; const d = D2(h, p), busy = h.state === 'feed', after = AFTER.includes(h.state);
      if (after) { this.calm = 0; return; }
      if (d < 12 && !busy) this.press = Math.min(1, this.press + dt / (sight(p, 1.5, h, 1.2) ? 15 : 24)); else if (d > 15) this.press = Math.max(0, this.press - dt / 28);
      this.calm = d < 15 ? 0 : this.calm + dt;
      if (this.press >= 1 && ['roam', 'listen', 'track', 'cast', 'go', 'lurk'].includes(h.state) && g.time - h.loudAt > 5) this.relent(g, free);
      // Heard, not seen: a real sound from where it really is, through the walls
      if ((this.omen -= dt) < 0) { this.omen = 13 + Math.random() * 15; if (d > 9 && d < 34 && !busy) { const k = Math.random(); if (k < .4) g.sfx('breath', h, 2.6); else if (k < .75) for (let i = 0; i < 4; i++) setTimeout(() => g.mode === 'play' && g.sfx('claw', h, 2.6), i * 190 + Math.random() * 70); else g.sfx('growl', h, 1.8); } }
    },
    // It has been close for long enough. It walks out, unhurried, to the far side, and its nose is off him for a while.
    relent(g, free) { const h = g.hunter, p = g.ray, q = ROAM.map(([x, z]) => ({ x, z })).sort((a, b) => D2(b, p) - D2(a, p))[Math.random() * 2 | 0], spot = q && free(q, h.who); if (!spot) return; this.press = 0; this.left++; Object.assign(h, { state: 'go', spot, keen: 2.5, stay: 3, t: 3, way: null, print: null, sham: null, ruse: false, near: false, next: null, turnTo: null, hot: 0, noseCd: 14, deaf: g.time + 14 }); g.sfx('click', h, 1.2); },
    // Too quiet for too long: the next place it looks is near his task, never the point right on top of him
    draw(g) { if (this.calm < 26 || !g.goal) return null; const c = ROAM.map((q, i) => [Math.hypot(q[0] - g.goal.x, q[1] - g.goal.z), i]).filter(([, i]) => Math.hypot(ROAM[i][0] - g.ray.x, ROAM[i][1] - g.ray.z) > 6).sort((a, b) => a[0] - b[0]).slice(0, 3); if (!c.length) return null; this.calm = 6; return c[Math.random() * c.length | 0][1]; }
  };
}
