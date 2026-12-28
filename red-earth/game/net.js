// The maze of stage two as plain numbers: where the galleries meet, how wide they are, where a man can press himself into the wall. Local metres, x east, z south, y down is negative.
export const O = { x: 420, z: 0 }, HAMLET = 510;
// id: [x, z, floor, radius of a room, height of a room]
const v = (x, z, hole) => hole ? [x + 90, z, -2.3, .46, 2.34] : [x + 90, z, -2.4];
export const N = {
  // ---- second layer: the well gallery, Liên's room, the command room, the hatches' lower ends
  W: [3, 23, -4.9, 1.05, 1.62], a1: [8.4, 22, -4.8], L: [9.6, 27.6, -4.9, 1.35, 1.55], a2: [13.4, 20.6, -4.7], a3: [18.8, 22.8, -4.6], a4: [15.4, 27.4, -4.8], C: [24.8, 22.2, -4.7, 1.65, 1.72], a5: [22.2, 28.6, -4.8], a6: [31, 21, -4.6], a7: [30, 28, -4.9], a8: [37, 23.6, -4.8], T: [35.6, 30.4, -5.1, .95, 1.42], x2: [41.6, 20.6, -4.6], x3: [18.2, 32.4, -5.0], x4: [3.4, 28.6, -5.1],
  // ---- first layer: kitchen, store, two shafts to the surface
  b1: [7, 12.6, -2.5], K: [4.4, 6, -2.6, 1.45, 1.62], b3: [10.8, 7.4, -2.4], b2: [13.4, 14.2, -2.6], b4: [17, 9.4, -2.4], b5: [15.6, 3.2, -2.3, .46, 2.2], b7: [22.4, 13.2, -2.5], ST: [23.2, 6.2, -2.6, 1.4, 1.62], b8: [29, 8.4, -2.4], b6: [31.2, 14.4, -2.5], b9: [35.2, 7.6, -2.5], b10: [38.6, 13.4, -2.6], b11: [32.4, 2.6, -2.3, .46, 2.2],
  // ---- third layer: under the water trap. Warm, and older than the war
  T2: [35.4, 38.6, -7.2, .95, 1.42], c1: [30, 39.8, -7.2], c2: [25, 37.8, -7.2], CL: [19.2, 39.2, -7.3, 1.5, 1.66], c3: [27, 45, -7.3], c4: [33.4, 45.4, -7.4], c5: [21, 45.8, -7.4], c6: [14, 43.6, -7.5], V: [7, 45.6, -7.8, 1.55, 1.70], c7: [14, 50.2, -7.6], c8: [22.4, 51.6, -7.5], c9: [31.4, 51.8, -7.5], c10: [38.6, 49.6, -7.5], y1: [39.6, 41.8, -7.3], y2: [12.2, 38, -7.2], y3: [26.4, 56.8, -7.6], y4: [8.6, 53.4, -7.8],
  d1: [45, 52.6, -7.6], d2: [51.4, 49.6, -7.6], d3: [52.4, 43, -7.7], X: [46.2, 39.2, -7.9, 1.75, 1.75], y5: [48.4, 57, -7.7], y6: [57.6, 41, -7.6],
  // ---- the hamlet's own crawlways, right under the lids: the same ground as above, ninety metres to the side. Three separate diggings, each with forks and more than one way out
  v0: v(9, 58.4, 1), v1: v(17.4, 48.6, 1), v2: v(30.6, 41.4, 1), s1: v(13.4, 54.6), s2: v(21.4, 53.6), s3: v(27.6, 48.4), s4: v(22.6, 45), s5: v(18.6, 41.2), s6: v(26.4, 57),
  v5: v(8.4, 34.6, 1), v6: v(15.8, 15.8, 1), v8: v(21, 31.2, 1), w1: v(11.2, 29.8), w2: v(7.2, 24.2), w3: v(16, 27), w4: v(10.4, 18.4), w5: v(15.6, 21.6), w6: v(3.8, 27.6), w7: v(20.6, 20.4),
  v3: v(46.6, 37, 1), v4: v(55.4, 21.6, 1), v9: v(49.4, 14.6, 1), e1: v(50.8, 32.4), e2: v(56.6, 28.2), e3: v(49, 25.8), e4: v(51.4, 19), e5: v(60.4, 32), e6: v(44.8, 21.4),
  // ---- where both of them end up
  Z: [76, 22, -18, 4.2, 3.9]
};
// g: gallery, bent double. c: hands and knees. s: shoulders on both walls, no turning round, and too tight for a man with a pack. r: a ramp between layers. w: the water trap
export const KIND = { g: [.44, 1.12], c: [.35, .70], s: [.29, .56], r: [.42, 1.02], w: [.42, .86] };
export const E = [
  ['W', 'a1', 'g'], ['a1', 'a2', 'g'], ['a2', 'a3', 'g'], ['a3', 'C', 'g'], ['C', 'a6', 'g'], ['a6', 'a8', 'g'], ['a1', 'L', 'c'], ['a2', 'a4', 'c'], ['a4', 'a5', 'g'], ['a3', 'a5', 's'], ['a5', 'C', 'c'], ['a5', 'a7', 'g'], ['a7', 'a6', 'c'], ['a7', 'T', 'g'], ['a8', 'T', 'c'], ['a8', 'x2', 'c'], ['a4', 'x3', 'c'], ['W', 'x4', 'c'],
  ['a2', 'b2', 'r'], ['a6', 'b6', 'r'],
  ['b1', 'K', 'g'], ['K', 'b3', 'g'], ['b1', 'b2', 'g'], ['b1', 'b3', 's'], ['b3', 'b4', 'g'], ['b2', 'b4', 'c'], ['b4', 'b5', 'c'], ['b4', 'ST', 'g'], ['b2', 'b7', 'g'], ['b7', 'ST', 'c'], ['ST', 'b8', 'g'], ['b7', 'b6', 'g'], ['b8', 'b6', 'c'], ['b8', 'b9', 'g'], ['b9', 'b10', 'g'], ['b10', 'b6', 'g'], ['b8', 'b11', 'c'],
  ['T', 'T2', 'w', [[35.7, 32.2, -6.1], [35.6, 33.6, -7.5], [35.5, 34.9, -8.45], [35.45, 36.3, -8.45], [35.4, 37.5, -7.6]]],
  ['T2', 'c1', 'g'], ['c1', 'c2', 'g'], ['c2', 'CL', 'g'], ['c1', 'c3', 'c'], ['c2', 'c3', 's'], ['c3', 'c4', 'g'], ['c3', 'c5', 'g'], ['CL', 'c5', 'c'], ['CL', 'c6', 'g'], ['c5', 'c6', 'c'], ['c6', 'V', 'g'], ['c6', 'c7', 'c'], ['c7', 'c8', 'g'], ['c8', 'c9', 'g'], ['c8', 'c5', 'c'], ['c9', 'c4', 'c'], ['c9', 'c10', 'g'], ['c10', 'd1', 'g'], ['d1', 'd2', 'g'], ['d2', 'd3', 'g'], ['d3', 'X', 'g'], ['c4', 'y1', 'c'], ['CL', 'y2', 'c'], ['c8', 'y3', 'c'], ['c7', 'y4', 'c'], ['d1', 'y5', 'c'], ['d3', 'y6', 'c'],
  ['v0', 's1', 'g'], ['s1', 'v1', 'c'], ['s1', 's2', 'g'], ['s2', 'v1', 'g'], ['s2', 's3', 'g'], ['s3', 'v2', 'g'], ['v1', 's4', 'g'], ['s4', 'v2', 'c'], ['s3', 's4', 's'], ['s4', 's5', 'c'], ['s2', 's6', 'c'],
  ['v5', 'w1', 'g'], ['w1', 'w2', 'c'], ['w1', 'w3', 'g'], ['w3', 'v8', 'g'], ['w3', 'w5', 'g'], ['w2', 'w4', 'g'], ['w5', 'w4', 'c'], ['w4', 'v6', 'g'], ['w5', 'v6', 's'], ['w2', 'w6', 'c'], ['w5', 'w7', 'c'],
  ['v3', 'e1', 'g'], ['e1', 'e2', 'g'], ['e1', 'e3', 'c'], ['e2', 'v4', 'g'], ['e3', 'e4', 'g'], ['e4', 'v4', 'c'], ['e4', 'v9', 'g'], ['e2', 'e5', 'c'], ['e3', 'e6', 'c']
];
const rnd = s => { const f = Math.sin(s * 127.1 + 311.7) * 43758.5453; return f - Math.floor(f); };
// Every passage bends a little: nobody digs a straight line by lamplight, and a straight line is a line of fire
export const lines = E.map(([a, b, k, via], i) => {
  const A = N[a], B = N[b], p = [[A[0], A[1], A[2]]]; if (via) p.push(...via); else { const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 1.15)), amp = Math.min(.62, L * .085) * (rnd(i + 1) > .5 ? 1 : -1), two = L > 6.2 ? 1 : 0; for (let j = 1; j < n; j++) { const t = j / n, s = (two ? Math.sin(t * Math.PI * 2) * .8 : Math.sin(t * Math.PI)) * amp + (rnd(i * 31 + j) - .5) * .16; p.push([A[0] + dx * t - dz / L * s, A[1] + dz * t + dx / L * s, A[2] + (B[2] - A[2]) * (k === 'r' ? Math.min(1, Math.max(0, (t - .12) / .76)) : t)]); } } p.push([B[0], B[1], B[2]]); return p;
});
// Niches: [id, passage, how far along, side]. A man can stand with his back in the earth and let a light go by
export const NICHE = [['b1', 'K', .52, 1], ['b1', 'b2', .5, -1], ['b3', 'b4', .5, -1], ['b2', 'b7', .52, 1], ['b4', 'ST', .52, -1], ['b7', 'b6', .5, -1], ['b8', 'b9', .5, 1], ['b9', 'b10', .5, -1], ['ST', 'b8', .62, 1], ['a1', 'a2', .52, -1], ['a2', 'a3', .5, -1], ['a3', 'C', .45, 1], ['C', 'a6', .60, -1], ['a4', 'a5', .5, 1], ['a5', 'a7', .5, 1], ['a6', 'a8', .5, -1], ['T2', 'c1', .5, -1], ['c1', 'c2', .5, 1], ['c2', 'CL', .42, -1], ['CL', 'c6', .60, 1], ['c3', 'c5', .5, -1], ['c6', 'V', .42, -1]];
