const RISE = 12.5;                                  // under the glass
export const SEALS = {
  wall: {
    gap: 23.5,
    metal: [[8.5, 11.5], [16.5, 11.5], [16.5, 22.5], [19.3, 22.5], [19.3, -3.5], [23.5, -3.5], [23.5, 25.5], [8.5, 25.5]],
    door: [{ t: 1.2, pts: [[-11, -6], [1, -7], [1, 7], [-11, 6]] }, { t: 0.8, pts: [[1, 6.4], [3.4, 6.9], [5, 6], [7.4, 3.7]] }, { t: 0.8, pts: [[1, -6.8], [6, -7.9], [11, -7.9], [14, -6.8], [14.9, -4.9], [14.2, -3.4]] }],
    fixed: [{ t: 1.2, pts: [[7.3, 23], [7.3, 10.7], [17.7, 10.7], [17.7, 23]] }, { t: 0.8, pts: [[7.3, 10.7], [5.6, 9.4], [5.4, 7.6], [8.6, 4.1]] }, { t: 0.8, pts: [[17.7, 10.7], [18.6, 5], [18.4, 0.5], [17, -2.4], [15, -2.6]] }],
    magnets: { door: square(10.4, -1.1), fixed: square(12.6, 1.1) },
  },
  hinge: { gap: 8, door: [{ t: 1.2, pts: [[11, -6], [-1, -7], [-1, 7], [11, 6]] }, { t: 0.8, pts: [[-1, -7], [-3.6, -6.8], [-6, -5], [-7.4, -2.4], [-7.6, 0], [-7.4, 2.4], [-6, 5], [-3.6, 6.8], [-1, 7]] }] },
  floor: {
    gap: RISE,
    door: [{ t: 1.2, pts: [[-6, 24.5], [-7, 11.8], [7, 11.8], [6, 24.5]] }, { t: 1, pts: [[0, 11.8], [0, 0.2]] }, { t: 1, pts: [[6.4, 11.4], [8.6, 9.2], [11.2, 7.6], [14.6, 6.6]] }],
    strip: [[2, 0], [12, 0], [12, 3.4], [10.4, 5], [3.6, 5], [2, 3.4]],
  },
};
function square(u, v) { // one magnet: 8.5 long and 2.9 thick, lying at 45 degrees
  const a = 4.25 * Math.SQRT1_2, b = 1.45 * Math.SQRT1_2; return [[u - a - b, v + a - b], [u + a - b, v - a - b], [u + a + b, v - a + b], [u - a + b, v + a + b]];
}
export function ribbon({ pts, t }) {
  const side = (s) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], unit = (q, r) => { const d = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / d, (r[0] - q[0]) / d]; };
    const n = i ? unit(a, p) : unit(p, b), m = i < pts.length - 1 ? unit(p, b) : n, k = (s * t) / 2 / Math.max(0.5, 1 + n[0] * m[0] + n[1] * m[1]);
    return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k];
  });
  return [...side(1), ...side(-1).reverse()];
}
