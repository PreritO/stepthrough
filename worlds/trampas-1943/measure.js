// The photo's camera, and the way from a photo pixel to a place in the church. Working in PLAN.md.
// x to the right, y up, z = -d, where d is how far into the nave.
export const P = { w: 4096, h: 3206, f: 4100, cx: 2235, hy: 1815, eye: 1.45, roll: 0.0095 }

// a pixel, set upright and counted from the point all nave lines run to
export const flat = (x, y) => [x - P.cx - P.roll * (y - P.hy), y - P.hy + P.roll * (x - P.cx)]
// the place seen at a pixel: at distance d, on the upright plane x = X, at height Y
export const at = (x, y, d) => { const [a, b] = flat(x, y); return [a * d / P.f, P.eye - b * d / P.f, -d] }
export const onX = (x, y, X) => at(x, y, X * P.f / flat(x, y)[0])
export const onY = (x, y, Y) => at(x, y, (P.eye - Y) * P.f / flat(x, y)[1])
// and back: [px, py, d]
export const toPhoto = (X, Y, Z) => { const d = -Z, a = X * P.f / d, b = (P.eye - Y) * P.f / d; return [P.cx + a + P.roll * b, P.hy + b - P.roll * a, d] }

export const SUN = [0.671, 0.545, 0.503]          // towards the sun: 33 degrees high, behind and to the right

const lerp = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t)
export const along = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, u] = list[i], [b, v] = list[i + 1]; return lerp(u, v, Math.min(1, Math.max(0, (t - a) / (b - a)))) }
export { lerp, soft }

// one noise for everything that must not be straight
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), v = soft(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1 }
export const random = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

// the walls: x at distance d and height y
const LEFT = [[-3, 0], [9, 0], [14, -0.10], [15.5, -0.20], [16.7, -0.28], [18.06, -0.55]], RIGHT = [[-3, 0], [12, 0], [14, 0.10], [15.5, 0.36], [16.7, 0.46], [18.06, 0.61]]
export const REAR = 2.6, FRONT = -18.06, TOP = 6.45, HIGH = 7.7, CROSS = -17.0
export const leftWall = (d, y) => { const lean = y > 5.45 ? 0.24 : 0.20 * Math.max(0, y) / 5.45, far = along(LEFT, d) * (y > 5.5 && d < 17 ? 0.3 : 1); return -3.60 - Math.max(0, lean + Math.min(0, far) * -1 - Math.min(lean, -far) * 0.6) + bulge(d, y, 3) }
export const rightWall = (d, y) => { const far = along(RIGHT, d) * (y > 5.5 && d < 17 ? 0.12 : 1); return 3.22 + far + (y > 5.45 ? 0.03 : 0) + bulge(d, y, 9) }
const bulge = (d, y, s) => 0.016 * noise(d * 0.7 + s, y * 0.8) + 0.007 * noise(d * 2.1 + s, y * 2.3)

// floor: strips run into the nave, bays lie between them
export const STRIPS = [[-2.77, -2.655], [-1.765, -1.67], [-0.757, -0.65], [0.243, 0.345], [1.25, 1.38], [2.27, 2.40]]
export const JOINTS = [-2.6, -2.0, -0.25, 1.5, 3.25, 5.03, 6.75, 8.5, 10.45, 12.45, 14.6, 16.7]          // d
export const STEPS = [[16.7, 0.195], [17.55, 0.36], [17.9, 0.50], [18.25, 0.78], [18.6, 0.93]]            // d where it begins, height
