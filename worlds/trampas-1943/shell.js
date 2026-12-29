// The church itself: walls, floor, step and stairs, ceiling with its vigas and corbels, the end wall, the altar room and the raised roof over the rail.
import { at, onX, along, noise, random, lerp, leftWall, rightWall, REAR, TOP, HIGH, STRIPS, JOINTS, STEPS } from './measure.js'
import { newId, beside, facing, flatOn } from './shape.js'
import { Chart } from './light.js'
import { swatch } from './plate.js'

export const ID = { walls: newId(), dado: newId(), floor: newId(), ceiling: newId(), end: newId(), room: newId(), dais: newId(), steps: newId(), window: newId(), rear: newId() }

// pieces of the photo to make unseen things from. Their pixels a metre are the camera's f over the distance
export const SW = {
  floor: swatch([1795, 2922], [78, -182], [790, -5], [0.9, 0.19], [-0.55, 0, -5.7], [0, 1, 0]),
  chest: swatch([502, 2405], [0, 525], [525, -5], [0.34, 0.48], [-3.1, 0.35, -7.8], [0, 0, 1]),
  viga: swatch([1760, 166], [347, -4], [0, 347], [2.2, 0.12], [0, 6.25, -11.8], [0, -1, 0]),
  step: swatch([2130, 1972], [229, -1], [0, 229], [1.13, 0.24], [0, 0.65, -18.1], [0, 0, 1]),
  plank: swatch([2130, 1967], [229, 1], [0, 229], [1.13, 0.125], [0, 0.72, -18.1], [0, 0, 1]),
  bench: swatch([1078, 2100], [270, -78], [0, 330], [0.38, 0.034], [-3.3, 0.66, -12], [1, 0, 0]),
  iron: swatch([2850, 2035], [0, 328], [328, 0], [0.3, 0.38], [2.07, 0.8, -12.2], [0, 0, 1]),
  pipe: swatch([2893, 1500], [0, 324], [324, 0], [0.45, 0.06], [2.07, 2.2, -12.6], [0, 0, 1]),
  cloth: swatch([2947, 1842.5], [238, -3], [0, 238], [0.028, 0.046], [3.1, 1.27, -17.2], [0, 0, 1]),
  table: swatch([3560, 2145], [0, 610], [610, 40], [0.12, 0.2], [2.13, 0.85, -7], [-1, 0, 0]),
  frame: swatch([156, 1330], [222, -556], [400, 0], [0.70, 0.042], [-3.5, 2.5, -4.9], [1, 0, 0]),
  white: swatch([1300, 830], [227, 0], [0, 227], [0.75, 0.7], [-3.74, 5.4, -18.0], [0, 0, 1]),
  timber: swatch([1610, 317], [353, -8], [0, 353], [2.8, 0.12], [0, 6.2, -11.6], [0, -1, 0]),
  dark: swatch([1330, 1862], [246, 0], [0, 246], [2.4, 0.07], [-2, 1.25, -16.7], [0, 0, 1])
}

export const WINDOWS = [{ near: 10.17, far: 10.98, low: 2.33, high: 4.75, lean: 0.115 }, { near: 5.30, far: 6.10, low: 2.34, high: 4.74, lean: 0.05 }]
const D0 = -REAR, D1 = 18.06, PLASTER = [0.74, 0.69, 0.62], WOOD = [0.30, 0.17, 0.08], FLOOR = [0.26, 0.16, 0.08], TAN = [0.42, 0.24, 0.10]
// corners round the loft at the entrance, darker than the loose grid of lights knows
export const nook = ([x, y, z]) => { if (z < -2.6) return 1; const near = (v, r, k) => 1 - k * Math.exp(-Math.max(0, v) / r), t = Math.min(1, (z + 2.6) / 1.4), s = near(REAR - z, 0.3, z < REAR - 0.01 ? 0.32 : 0) * near(Math.min(x + 3.75, 3.35 - x), 0.3, Math.abs(z - REAR) < 0.05 ? 0.32 : 0) * near(y - 0.02, 0.16, y > 0.01 ? 0.3 : 0) * (y > 3.2 ? near(y - 3.27, 0.2, 0.3) : z > -1.3 ? near(3.2 - y, 0.35, 0.45) : 1) * (y > 5.6 ? near(6.5 - y, 0.3, 0.35) : 1); return 1 + (s - 1) * t }
const range = (a, b, step, cuts = []) => { const l = [a, b, ...cuts], n = Math.round((b - a) / step); for (let i = 1; i < n; i++) { const v = a + (b - a) * i / n; if (cuts.every(c => Math.abs(c - v) > step * 0.45)) l.push(v) } return l.sort((p, q) => p - q) }

export function buildShell(S) {
  // (the painted band behind table and chest on the right is in their shadow)
  const behind = ([x, , z]) => x < 0 ? 1 : 1 - 0.72 * soft((-z - 6.2) / 0.6) * soft((10.0 + z) / 0.25), soft = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k) }
  let dado; const walls = [], wallChart = (X, s, y0, y1, id, albedo, cell, like) => new Chart({ id, like, per: Math.round(0.8 / cell), off: like === null ? 9 : undefined, every: s < 0 && id === ID.dado, shade: id === ID.dado ? p => nook(p) * behind(p) : nook, nu: Math.round((D1 - D0) / cell), nv: Math.max(4, Math.round((y1 - y0) / cell)), albedo, radiates: true, area: (D1 - D0) * (y1 - y0), world: (a, b) => { const d = lerp(D0, D1, a), y = lerp(y0, y1, b); return [[X(d, y), y, -d], [s, 0, 0]] }, st: p => [(-p[2] - D0) / (D1 - D0), (p[1] - y0) / (y1 - y0)] })
  for (const [X, s, cuts] of [[leftWall, 1, []], [rightWall, -1, WINDOWS]]) {
    const DADO = 0.275, high = wallChart(X, s, DADO, HIGH, ID.walls, PLASTER, 0.05, null), low = dado = wallChart(X, s, 0, DADO, ID.dado, TAN, 0.1, dado)          // (the right one's few seen spots have the window's glare on them: it takes the left one's colour)
    walls.push(high); const us = range(D0, D1, 0.2,[...cuts.flatMap(w => [w.near, w.far]), 17]).map(d => (d - D0) / (D1 - D0)), warp = (d, y) => { for (const w of cuts) d += w.lean * (y - w.low) / (w.high - w.low) * Math.exp(-(((d - (w.near + w.far) / 2) / 0.8) ** 4)); return d }
    const edge = d => DADO + 0.012 * noise(d * 1.7, 4) + 0.006 * noise(d * 6, 9) - 0.0013 * d
    const ys = [DADO - 0.05, ...range(DADO, HIGH, 0.2, [...cuts.flatMap(w => [w.low, w.high]), 5.45, 5.5, TOP])], f = (u, v) => { const d = warp(lerp(D0, D1, u), v), y = v < DADO ? edge(d) - 0.08 : v <= DADO ? edge(d) : v;          // (its foot goes on a little behind the painted band)
 return [X(d, y), y, -d] }
    S.sheet({ id: ID.walls, kind: 1, chart: high }, us.length - 1, ys.length - 1, f, { flip: s < 0, us, vs: ys, size: [D1 - D0, 1], skip: (u, y) => { const d = lerp(D0, D1, u); return (y > TOP && d < 17) || cuts.some(w => d > w.near && d < w.far && y > w.low && y < w.high) } })
    S.sheet({ id: ID.dado, kind: 1, chart: low }, us.length - 1, 2, (u, v) => { const d = lerp(D0, D1, u), y = edge(d) * v; return [X(d, y) + s * 0.004, y, -d] }, { flip: s < 0, us, size: [D1 - D0, DADO] })
  }

  // the floor: each bay between two strips and two cross joints has its own boards. What the camera didn't see copies a bay it saw well
  const under = ([x, , z]) => { let s = Math.min(1, 0.55 + 0.45 * Math.min(Math.abs(x + 3.72), Math.abs(3.3 - x)) / 0.3) * (1 - 0.6 * soft((x - 2.0) / 0.4) * soft((-z - 6.3) / 0.5) * soft((10.2 + z) / 0.3)); if (z > -2) { s *= Math.min(1, 0.6 + 0.4 * (REAR - z) / 0.3); for (const X of [-1.72, 1.44]) s *= 1 - 0.4 * Math.exp(-((x - X) ** 2 + (z + 1.1) ** 2) / 0.05); if (z > 0 && z < 2 && (x < -3.25 || x > 2.85)) s *= 0.6 } return s }
  const floor = new Chart({ id: ID.floor, shade: under, nu: 80, nv: 200, albedo: FLOOR, radiates: true, area: 7.4 * (D1 - D0), world: (a, b) => [[lerp(-3.9, 3.7, a), 0, -lerp(D0, 16.7, b)], [0, 1, 0]], st: p => [(p[0] + 3.9) / 7.6, (-p[2] - D0) / (16.7 - D0)] })
  const cols = []; let x = -4.1; for (const [a, b] of STRIPS) { cols.push([x, a, 0], [a, b, 1]); x = b } cols.push([x, 3.95, 0])
  const good = [[-2.655, -1.765, 5.05, 6.72], [-1.67, -0.757, 5.05, 6.74], [-0.645, 0.24, 5.08, 6.68], [0.345, 1.25, 5.18, 6.74], [-2.655, -1.765, 6.80, 8.42], [-1.67, -0.757, 6.82, 8.46], [0.345, 1.25, 6.84, 8.5]], strips = [[-1.765, -1.67, 5.1, 8.4], [0.243, 0.345, 5.1, 8.4], [1.25, 1.38, 5.1, 8.4], [-1.765, -1.67, 8.8, 12.2]]
  const dice = random(7)
  cols.forEach(([x0, x1, strip], c) => {
    const rows = strip ? [D0, 0.9, 4.4, 8.6, 12.6, 16.8] : JOINTS.map((d, i) => i === 0 || i === JOINTS.length - 1 ? (i ? 16.8 : d) : d + (d < 4 ? (dice() - 0.5) * 0.24 : 0))
    for (let r = 0; r < rows.length - 1; r++) {
      const d0 = rows[r], d1 = rows[r + 1], list = strip ? strips : good; let k = Math.floor(dice() * list.length); if (!strip && c === 0) k = 0
      const [a0, a1, b0, b1] = list[k], mirror = dice() < 0.5, turn = dice() < 0.3, part = Math.min(1, (d1 - d0) / (b1 - b0)), wide = Math.min(1, (x1 - x0) / (a1 - a0)), lift = d0 < 4 ? (dice() - 0.5) * 0.012 : 0, sag = d0 < 4 ? 0.004 : 0
      const from = p => { let u = Math.min(1, Math.max(0, (p[0] - x0) / (x1 - x0))) * wide, v = Math.min(1, Math.max(0, (-p[2] - d0) / (d1 - d0))) * part; if (mirror) u = 1 - u; if (turn) v = 1 - v; return [lerp(a0, a1, u), 0, -lerp(b0, b1, v)] }
      S.sheet({ id: ID.floor, kind: 2, chart: floor, copy: true, grain: 'v' }, strip ? 1 : 5, Math.max(1, Math.round((d1 - d0) / 0.25)), (u, v) => { const X = lerp(x0, x1, u), d = lerp(d0, d1, v); return [X, lift + sag * noise(X * 1.3, d * 1.1), -d] }, { from, size: [1, 1] })
      const n = (strip ? 2 : 6) * (Math.max(1, Math.round((d1 - d0) / 0.25)) + 1); for (let i = S.n - n; i < S.n; i++) { S.lay[i * 2] = -S.pos[i * 3 + 2] * 0.5 + c * 0.37; S.lay[i * 2 + 1] = S.pos[i * 3] + r * 0.21 }          // grain along the nave
    }
  })

  S.sheet({ id: ID.floor, glow: [0.012, 0.007, 0.003] }, 1, 1, (u, v) => [lerp(-4.2, 4.0, u), -0.016, -lerp(D0 - 0.1, 16.9, v)])          // the dark under the boards

  // boards over the vigas, and the vigas on their double corbels
  const ceiling = new Chart({ id: ID.ceiling, nu: 80, nv: 200, albedo: WOOD, radiates: true, area: 7 * (17 - D0), world: (a, b) => [[lerp(-3.8, 3.3, a), 6.2, -lerp(D0, 17, b)], [0, -1, 0]], st: p => [(p[0] + 3.8) / 7.1, (-p[2] - D0) / (17 - D0)] })
  S.sheet({ id: ID.ceiling, kind: 2, sw: SW.viga, dim: 0.5 }, 30, 60, (u, v) => [lerp(-4.0, 3.5, u), TOP, -lerp(D0, 17.02, v)], { flip: true, size: [7.5, 19.6] })
  const LEFT = [9.72, 10.36, 10.85, 11.46, 11.97, 12.65, 13.32, 14.11, 14.67, 15.30, 16.03, 16.85], RIGHT = [9.55, 10.16, 10.75, 11.38, 11.84, 12.39, 13.10, 13.88, 14.30, 15.00, 15.67, 16.56], MID = [9.75, 10.42, 11.02, 11.60, 12.17, 12.78, 13.53, 14.02, 14.70, 15.20, 15.90, 16.84]
  const beams = MID.map((m, i) => ({ l: LEFT[i], m, r: RIGHT[i], shift: 0 })); let d = 9.06; for (let i = 0; d > D0 + 0.25; i++) { const like = beams[3 + (i * 5) % 6]; beams.push({ l: d, m: d + 0.03 * noise(i, 1), r: d - 0.12 + 0.05 * noise(i, 3), shift: 1, like }); d -= 0.63 + 0.08 * noise(i, 7) }
  // half a corbel's outline: out from the wall, and down from its top, both in metres (traced from the last one on the left)
  const LOWER = [[0, 0], [0, -0.13], [0.03, -0.20], [0.08, -0.255], [0.15, -0.285], [0.22, -0.28], [0.30, -0.255], [0.38, -0.215], [0.435, -0.195], [0.455, -0.215], [0.49, -0.245], [0.535, -0.25], [0.575, -0.225], [0.59, -0.165], [0.615, -0.155], [0.615, -0.105], [0.645, -0.10], [0.645, 0]]
  const UPPER = [[0, 0], [0, -0.25], [0.60, -0.25], [0.66, -0.262], [0.72, -0.27], [0.80, -0.258], [0.90, -0.205], [0.985, -0.175], [1.01, -0.18], [1.045, -0.225], [1.10, -0.25], [1.165, -0.238], [1.205, -0.21], [1.215, -0.15], [1.245, -0.145], [1.245, -0.09], [1.285, -0.085], [1.285, 0]]
  beams.forEach((b, i) => {
    const like = b.like ?? (i < 3 ? beams[i + 3] : b), wide = 0.20, o = { id: ID.ceiling, kind: 2, grain: 'u', most: 1.8, dark: 2 }, r = 0.14 + 0.012 * noise(i, 5), wob = j => 0.012 * noise(j * 0.9 + i * 7, 2)
    const mid = u => { const t = (u + 3.8) / 7.1; return t < 0.5 ? lerp(b.l, b.m, t * 2) : lerp(b.m, b.r, t * 2 - 1) }, was = u => { const t = (u + 3.8) / 7.1; return t < 0.5 ? lerp(like.l, like.m, t * 2) : lerp(like.m, like.r, t * 2 - 1) }
    S.sheet(o, 24, 12, (u, v) => { const X = lerp(-4.05, 3.45, u), a = v * Math.PI * 2; return [X, 6.325 + wob(u * 9) + Math.cos(a) * r, -(mid(X) - r * 0.9) + Math.sin(a) * r] }, { flip: true, size: [7.5, 0.88], from: (p, n, u, v) => { const X = p[0] < -2.35 ? -4.7 - p[0] : p[0] > 1.95 ? 3.9 - p[0] : p[0], a = v * Math.PI * 2, s = Math.abs(Math.sin(a)); return [X, 6.325 + Math.min(Math.cos(a), 0.25) * r, -(was(X) - r * 0.9) + s * r] } })
    // the invented ones' corbels are of plain timber, darker inside and near the wall
    const plain = b.like && { id: ID.ceiling, kind: 2, grain: 'u', sw: SW.timber, tone: [0.9, 1, 1.5], dim: (p, n) => (n[1] < -0.5 ? 1 : n[2] < 0 ? 0.62 : 0.5) * (0.6 + 0.4 * Math.min(1, Math.min(Math.abs(p[0] + 3.75), Math.abs(3.3 - p[0])) / 0.7)) * (1 - 0.35 * Math.max(0, (p[1] - 5.9) / 0.3)) }
    for (const [d1, w1, X, s] of [[b.l, like.l, leftWall(b.l, 5.8) - 0.01, 1], [b.r, like.r, rightWall(b.r, 5.8) + 0.01, -1]]) for (const [outline, top] of [[LOWER, 5.985], [UPPER, 6.215]]) {
      const place = (u, v, w) => [X + s * u, top + v, -(d1 - w)], from = (p, n) => n[2] < -0.5 ? [p[0], p[1], -(w1 - wide)] : [p[0], p[1], p[2] + d1 - w1]
      S.prism(plain || { ...o, from }, outline.map(([u, v]) => [u * (1 + 0.02 * noise(i, u)), v]), place, 0, wide, { round: 0.008 })
    }
  })

  // the end wall, with the opening of the altar room
  const end = new Chart({ id: ID.end, nu: 164, nv: 156, per: 16, off: 9, least: p => p[1] > 4.6 ? 0.28 : 0, albedo: PLASTER, radiates: true, area: 8.1 * 7.7 - 4.25 * 5, world: (a, b) => [[lerp(-4.25, 3.95, a), lerp(0, HIGH, b), -D1], [0, 0, 1]], st: p => [(p[0] + 4.25) / 8.2, p[1] / HIGH] }), oe = { id: ID.end, kind: 1, chart: end }
  const bump = (X, y) => 0.02 * noise(X * 0.9 + 5, y * 0.8) * Math.min(1, 3 * Math.hypot(Math.max(0, jamb(Math.min(y, 5.95), -1) - X, X - jamb(Math.min(y, 5.95), 1)), Math.max(0, y - 5.95))), jamb = (y, s) => s < 0 ? at(1723, 1815 - (y - 1.45) * 227, D1)[0] + 0.01 * noise(y, 8) : along([[0, 2.03], [2.0, 2.03], [4.2, 2.0], [6, 1.93]], y)
  S.sheet(oe, 12, 40, (u, v) => { const y = v * HIGH, X = lerp(-4.35, jamb(Math.min(y, 5.95), -1), u); return [X, y, -D1 + (u === 1 ? 0 : bump(X, y))] }, { size: [2.1, HIGH] })
  S.sheet(oe, 12, 40, (u, v) => { const y = v * HIGH, X = lerp(jamb(Math.min(y, 5.95), 1), 4.05, u); return [X, y, -D1 + (u === 0 ? 0 : bump(X, y))] }, { size: [2.1, HIGH] })
  S.sheet(oe, 20, 8, (u, v) => { const y = lerp(5.95, HIGH, v), X = lerp(jamb(5.95, -1), jamb(5.95, 1), u); return [X, y, -D1 + (v === 0 ? 0 : bump(X, y))] }, { size: [4.25, 1.75] })
  // the altar room's sides, ceiling and floor
  const deep = 20.85; for (const s of [-1, 1]) { const c = new Chart({ id: ID.room, nu: 16, nv: 60, off: 6, least: () => 0.17, albedo: PLASTER, world: (a, b) => { const y = lerp(0, 6.8, b); return [[jamb(y, s), y, -lerp(D1, deep, a)], [-s, 0, 0]] }, st: p => [(-p[2] - D1) / (deep - D1), p[1] / 6.8] }); S.sheet({ id: ID.room, kind: 1, chart: c, mended: 1 }, 10, 30, (u, v) => { const y = v * 6.8; return [lerp(jamb(y, s), s < 0 ? -2.27 : 1.99, u) + (u > 0 ? 0.01 * noise(u * 3, y) : 0), y, -lerp(y > 5.96 ? D1 + 0.05 : D1, deep, u)] }, { flip: s > 0, size: [deep - D1, 6.8] }) }
  S.sheet({ id: ID.room, kind: 2, sw: SW.viga, dim: 0.35 }, 4, 4, (u, v) => [lerp(-2.3, 2.1, u), 6.78, -lerp(D1 + 0.05, deep, v)], { flip: true, size: [4.4, 2.8] })
  const boards = (id, y, d0, d1, x0, x1, sw = SW.step) => S.sheet({ id, kind: 2, sw, mended: id === ID.dais }, 16, 6, (u, v) => [lerp(x0, x1, u), y, -lerp(d0, d1, v)], { size: [x1 - x0, d1 - d0] }), riser = (id, y0, y1, d, x0, x1, sw = SW.step) => S.sheet({ id, kind: 2, sw }, 16, 2, (u, v) => [lerp(x0, x1, u), lerp(y0, y1, v), -d], { size: [x1 - x0, y1 - y0] })
  boards(ID.dais, 0.195, 16.7, 18.1, -4.2, 3.9); riser(ID.dais, 0, 0.195, 16.7, -4.2, 3.9)
  STEPS.slice(1).forEach(([d, y], i) => { const next = STEPS[i + 2]; riser(ID.steps, STEPS[i][1], y, d, -0.97, 0.74); if (next) boards(ID.steps, y, d, next[0], -0.97, 0.74) }); boards(ID.room, 0.93, 18.6, 20.85, -2.4, 2.15); boards(ID.room, 0.93, 17.62, 18.6, -2.3, -0.97); boards(ID.room, 0.93, 17.62, 18.6, 0.74, 2.05)
  for (const [X, s] of [[-0.97, 1], [0.74, -1]]) S.sheet({ id: ID.steps, kind: 2, sw: SW.step }, 6, 4, (u, v) => [X, lerp(0.19, 0.93, v), -lerp(17.5, 18.62, u)], { flip: s < 0, size: [1.12, 0.74] })          // the stairs' cheeks

  // the roof steps up over the rail: the beam's back, the long window that looks at the altar, the higher ceiling
  const back = { id: ID.rear, kind: 1, sw: SW.white }, LIGHT = [1.0, 0.98, 0.92], Z = 17.0, W0 = -2.7, W1 = 2.4, Y0 = 6.62, Y1 = 7.5, us = [-4.4, W0, W1, 4.1].map(v => (v + 4.4) / 8.5), vs = [TOP - 0.02, Y0, Y1, HIGH].map(v => (v - TOP + 0.02) / (HIGH - TOP + 0.02))
  S.sheet(back, 3, 3, (u, v) => [lerp(-4.4, 4.1, u), lerp(TOP - 0.02, HIGH, v), -Z], { flip: true, us, vs, size: [8.5, 1.27], skip: (u, v) => u > us[1] && u < us[2] && v > vs[1] && v < vs[2] })
  S.sheet({ id: ID.rear, glow: LIGHT }, 1, 1, (u, v) => [lerp(W0, W1, u), lerp(Y0, Y1, v), -(Z - 0.12)], { flip: true })
  for (let i = 0; i <= 12; i++) { const X = lerp(W0, W1, i / 12), t = i % 4 ? 0.018 : 0.04; S.box({ id: ID.rear, kind: 2, sw: SW.floor }, facing(Z - 0.1), [X - t, X + t], [Y0, Y1], [-0.06, 0]) }
  for (const y of [Y0, (Y0 + Y1) / 2, Y1]) S.box({ id: ID.rear, kind: 2, sw: SW.floor }, facing(Z - 0.1), [W0, W1], [y - 0.02, y + 0.02], [-0.06, 0])
  S.sheet({ id: ID.rear, kind: 2, sw: SW.viga, dim: 1 }, 12, 3, (u, v) => [lerp(-4.4, 4.1, u), HIGH, -lerp(Z, D1, v)], { flip: true, size: [8.5, 1.1] })
  for (const dd of [17.12, 17.75]) S.tube({ id: ID.rear, kind: 2, sw: SW.viga }, [[-4.4, HIGH - 0.1, -dd], [0, HIGH - 0.11, -dd], [4.1, HIGH - 0.1, -dd]], 0.13, 12)

  // the window in the right wall: its deep sides, the lit far one, the sash, the glare of snow and sky outside
  const [w] = WINDOWS, X0 = 3.225, X1 = 4.02, near = y => w.near + w.lean * (y - w.low) / (w.high - w.low), far = y => w.far + w.lean * (y - w.low) / (w.high - w.low), SUNLIT = p => { const k = 0.80 + 0.30 * Math.min(1, (p[0] - 3.2) / 0.6) - 0.10 * Math.max(0, (p[1] - 4.0) / 0.75); return [1.05 * k, 0.95 * k, 0.76 * k] }
  S.sheet({ id: ID.window, kind: 1, glow: SUNLIT }, 4, 6, (u, v) => { const y = lerp(w.low, w.high, v); return [lerp(rightWall(far(y), y), X1, u), y, -(far(y) + 0.03 * u)] }, { size: [0.8, 2.4] })
  S.sheet({ id: ID.window, kind: 1, glow: [0.98, 0.90, 0.70] }, 4, 4, (u, v) => { const d = lerp(near(w.low), far(w.low), v); return [lerp(rightWall(d, w.low), X1, u), w.low + 0.10 * u, -d] }, { size: [0.8, 0.8] })
  S.sheet({ id: ID.window, kind: 1, glow: [0.80, 0.72, 0.56] }, 4, 6, (u, v) => { const y = lerp(w.low, w.high, v); return [lerp(rightWall(near(y), y), X1, u), y, -(near(y) - 0.06 * u)] }, { flip: true, size: [0.8, 2.4] })
  S.sheet({ id: ID.window, kind: 1, glow: [0.72, 0.62, 0.45] }, 4, 4, (u, v) => { const d = lerp(near(w.high), far(w.high), v); return [lerp(rightWall(d, w.high), X1, u), w.high - 0.05 * u, -d] }, { flip: true, size: [0.8, 0.8] })
  S.sheet({ id: ID.window, glow: [1.0, 0.99, 0.95] }, 1, 1, (u, v) => [X1 + 0.02, lerp(w.low - 0.1, w.high + 0.1, v), -lerp(w.near - 0.2, w.far + 0.3, u)], { flip: true })
  const sash = { id: ID.window, kind: 2, glow: [0.36, 0.27, 0.17] }, side = beside(X1 - 0.03)
  for (const t of [0, 0.5, 1]) { const D = lerp(w.near - 0.02, w.far + 0.12, t); S.box(sash, side, [D - (t === 0.5 ? 0.016 : 0.05), D + (t === 0.5 ? 0.016 : 0.05)], [w.low, w.high], [0, -0.05]) }
  for (let i = 0; i <= 6; i++) { const y = lerp(w.low + 0.1, w.high, i / 6), h = i % 3 ? 0.013 : 0.04; S.box(sash, side, [w.near - 0.05, w.far + 0.16], [y - h, y + h], [0, -0.05]) }
  const lamps = [{ p: [3.1, 3.55, -10.6], n: [-1, 0, 0], area: 0.83 * 2.42, b: [16, 14.8, 12.2] }, ...[-2.3, -1.45, -0.6, 0.3, 1.15, 2.0].map(X => ({ p: [X, 7.05, -17.2], n: [0, -0.25, -0.968], area: 0.73, b: [14, 13.5, 12.1] }))]
  return { lamps, floor, walls, dado }
}
