// The photo's camera, and the way from a photo pixel to a place in the yard. Working in PLAN.md.
// x to the right, y up, z = -d, where d is how far into the yard. The camera stands at x 0, d 0.
export const P = { w: 3398, h: 2532, f: 2720, cx: 1699, hy: 1740, eye: 1.45, roll: -0.015 }

// a pixel, set upright and counted from the middle of the horizon
export const flat = (x, y) => { const dx = x - P.cx, dy = y - P.hy; return [dx - P.roll * dy, dy + P.roll * dx] }
export const at = (x, y, d) => { const [a, b] = flat(x, y); return [a * d / P.f, P.eye - b * d / P.f, -d] }
export const onY = (x, y, Y) => at(x, y, (P.eye - Y) * P.f / flat(x, y)[1])
// and back: [px, py, d]
export const toPhoto = (X, Y, Z) => { const d = -Z, a = X * P.f / d, b = (P.eye - Y) * P.f / d; return [P.cx + a + P.roll * b, P.hy + b - P.roll * a, d] }

// an upright plane that starts at (x, d) and runs along (dx, dd), to the right as one looks at it. u: metres along it, v: height, w: metres out of it
export class Wall {
  constructor(x, d, dx, dd) { const l = Math.hypot(dx, dd); this.x = x; this.d = d; this.dx = dx / l; this.dd = dd / l; this.at = this.at.bind(this) }
  at(u, v, w = 0) { return [this.x + this.dx * u + this.dd * w, v, -(this.d + this.dd * u - this.dx * w)] }
  // what a pixel shows on it, or on a plane w in front of it: [u, v]
  px(x, y, w = 0) { const [a, b] = flat(x, y), k = a / P.f, x0 = this.x + this.dd * w, d0 = this.d - this.dx * w, u = (k * d0 - x0) / (this.dx - k * this.dd); return [u, P.eye - b * (d0 + this.dd * u) / P.f] }
  trace(list, w = 0) { return list.map(([x, y]) => this.px(x, y, w)) }
  get n() { return [this.dd, 0, this.dx] }
  // how far a place is out of the wall, and along it
  out(x, z) { return (x - this.x) * this.dd + (z + this.d) * this.dx }
  along(x, z) { return (x - this.x) * this.dx - (z + this.d) * this.dd }
  shift(u, w) { const [x, , z] = this.at(u, 0, w); return new Wall(x, -z, this.dx, this.dd) }
}

export const A = new Wall(-4.325, 9.86, 0.9415, 0.337)              // shed and garage
export const W = A.shift(0, -3.5)                                   // the high wall over the shed's roof
export const B = new Wall(3.69, 11.45, 0.6288, -0.7776)             // the right wall
export const D = new Wall(-0.406, 18.73, 0.5649, -0.8252)           // the shuttered house; its door is at the right end, a little behind B's corner
export const DOOR = [7.47, 8.33]                                    // along D
export const T = new Wall(-0.1, 20, 0.6288, -0.7776)                // the tall house: everything of it lies at u < 0
export const G = new Wall(-0.1, 20, 0.7776, 0.6288)                 // its gable
export const STAIR = B.shift(0, 0.95)                               // the stairs' outer side

// the invented sides of the yard. The camera stands inside
export const BE = 9.0                                               // where B ends, along it
const [bx, , bz] = B.at(BE, 0)
export const R = new Wall(bx, -bz, 7.2 - bx, -8.0 + bz)             // right: from B's end to the street house
export const H = new Wall(7.2, -8.0, -15.8, 0.4)                    // behind the camera: the street house, number 7
export const L = new Wall(-8.6, -7.6, -0.6, 15.7)                   // left: the workshop
export const PASS = { u0: 3.6, u1: 6.7, high: 3.55, long: 9.2, gate: 8.7 }          // the passage through H to the street, along H, and how far to its gate

// ---- noise
const lerp = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export { lerp, soft, clamp }
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1 }
export const random = seed => { let s = seed | 0 || 1; return () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917 | 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296 } }
export const along = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, u] = list[i], [b, v] = list[i + 1]; return lerp(u, v, clamp((t - a) / (b - a))) }
// a curve through points of any dimension, t from 0 to 1 by length
export const curve = points => { const L = [0]; for (let i = 1; i < points.length; i++) L.push(L[i - 1] + Math.hypot(...points[i].map((v, k) => v - points[i - 1][k]))); const all = L[L.length - 1]; return t => { const s = t * all; let i = 0; while (i < L.length - 2 && s > L[i + 1]) i++; const k = clamp((s - L[i]) / (L[i + 1] - L[i] || 1)); return points[i].map((v, c) => lerp(v, points[i + 1][c], k)) } }
// the same, rounded
export const smoothCurve = (points, n = 6) => { const out = [], g = i => points[clamp(i, 0, points.length - 1)]; for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))) } out.push(points[points.length - 1]); return out }

// ---- the ground: heights where the photo tells them, softly joined [x, d, y]
const KNOWN = [[1.60, 6.23, 0], [0.11, 9.08, -0.08], [2.90, 6.90, 0.06], [4.55, 8.45, 0.0], [5.66, 9.0, 0.01], [-4.3, 9.7, 0], [-2.6, 7.3, -0.08], [-1.8, 6.2, 0], [-1.74, 9.7, 0], [-0.85, 10.1, 0], [0, 7.3, -0.05], [-0.35, 5.6, 0], [0, 0, 0], [-7, 7, 0.02], [-6, 2, 0.02], [6, 3, 0.05], [2, -3, 0.0], [0.5, -7, 0.04], [-6, -5, 0.04], [6, -5, 0.05], [2, 13, 0.02], [-2, 13, 0.02], [0, 3, -0.02]]
export function ground(x, z) {
  const d = -z; let s = 0, w = 0; for (const [a, b, y] of KNOWN) { const r = (x - a) ** 2 + (d - b) ** 2 + 0.25, k = 1 / (r * r); s += k * y; w += k }
  return s / w + 0.007 * noise(x * 2.1, d * 2.1) + 0.004 * noise(x * 6.3 + 9, d * 6.3)
}
// the spot of ground a pixel shows
export const onGround = (x, y) => { let p = onY(x, y, 0); for (let i = 0; i < 3; i++) p = onY(x, y, ground(p[0], p[2])); return p }
