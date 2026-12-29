// What the camera had at its back, invented after other mission churches of these hills: the entrance wall with its double door, shut and barred; the choir loft
// on a hewn beam and two posts; the small door up there to the balcony outside; and the second window, shuttered but for the gap that
// throws the bar of sun on the floor. All of it wears the photo's own plaster and wood.
import { REAR, leftWall, rightWall, lerp, noise } from './measure.js'
import { facing } from './shape.js'
import { Chart } from './light.js'
import { ID, SW, WINDOWS, nook } from './shell.js'

const Z = REAR, DOOR = { x0: -0.98, x1: 0.86, y0: 0, y1: 2.46 }, UP = { x0: -0.52, x1: 0.40, y0: 3.29, y1: 5.05 }, SNOW = [1.0, 0.97, 0.88]
const cuts = (a, b, step, more) => { const n = Math.round((b - a) / step), l = [a, b, ...more]; for (let i = 1; i < n; i++) { const v = a + (b - a) * i / n; if (more.every(c => Math.abs(c - v) > step * 0.45)) l.push(v) } return l.sort((p, q) => p - q) }

export function buildRear(S, { walls, dado }) {
  // the photo's beams glow in the sun's light off the floor; here it is the snow's, and they are browner
  const id = ID.rear, base = { id, never: 1 }, TONE = [0.72, 1.12, 2.9], wood = (sw, more) => ({ ...base, kind: 2, sw: sw === SW.viga ? SW.timber : sw, tone: sw === SW.viga ? TONE : [0.92, 0.98, 1.25], ...more }), towards = z => (u, v, w) => [u, v, z - w]          // (faces the altar)
  // the wall
  const st = p => [(p[0] + 4.0) / 7.7, p[1] / 6.5], world = (a, b) => [[lerp(-4.0, 3.7, a), lerp(0, 6.5, b), Z], [0, 0, -1]], chart = new Chart({ id, nu: 154, nv: 130, per: 16, albedo: [0.74, 0.69, 0.62], radiates: true, area: 7.6 * 6.4 - 6, world, st, like: walls[0], shade: nook }), plaster = { ...base, kind: 1, chart }
  const us = cuts(-4.3, 3.9, 0.2, [DOOR.x0, DOOR.x1, UP.x0, UP.x1]), vs = cuts(0.0, 6.5, 0.2, [DOOR.y1, UP.y0, UP.y1]), inside = (o, x, y) => x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1
  S.sheet(plaster, us.length - 1, vs.length - 1, (x, y) => { const off = Math.min(...[DOOR, UP].map(o => Math.max(o.x0 - x, x - o.x1, o.y0 - y, y - o.y1))); return [x, y, Z + 0.018 * noise(x * 1.1 + 3, y * 0.9) * Math.min(1, Math.max(0, off - 0.25) * 4)] }, { flip: true, us, vs, size: [1, 1], skip: (x, y) => inside(DOOR, x, y) || inside(UP, x, y) })
  const foot = new Chart({ id, nu: 40, nv: 4, albedo: [0.42, 0.24, 0.10], world: (a, b) => [[lerp(-4, 3.7, a), 0.28 * b, Z], [0, 0, -1]], st: p => [(p[0] + 4) / 7.7, p[1] / 0.28], like: dado })
  for (const [a, b] of [[-4.2, DOOR.x0 + 0.006], [DOOR.x1 - 0.006, 3.8]]) S.sheet({ ...base, kind: 1, chart: foot }, 20, 1, (u, v) => { const x = lerp(a, b, u); return [x, v * (0.275 + 0.012 * noise(x * 1.7, 2)), Z - 0.022] }, { flip: true, size: [b - a, 0.28] })
  // openings: their sides, the planks of the doors, light where they don't quite close
  for (const [o, deep, leaves] of [[DOOR, 0.30, 2], [UP, 0.24, 1]]) {
    const f = (a, b, flip) => S.sheet({ ...base, kind: 1, chart }, 2, 8, (u, v) => { const p = lerp3(a, b, v); return [p[0], p[1], Z + u * deep] }, { flip, size: [deep, 2] }), lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
    f([o.x0, o.y0], [o.x0, o.y1], true); f([o.x1, o.y0], [o.x1, o.y1], false); f([o.x0, o.y1], [o.x1, o.y1], true)
    const B = Z + deep, face = towards(B), jamb = 0.075, PLANK = { tone: [1.0, 1.28, 1.8] }, board = wood(SW.plank, { grain: 'v', ...PLANK }), rail = wood(SW.plank, { grain: 'u', ...PLANK }), frame = wood(SW.viga, { grain: 'v', dim: 0.8 })
    for (const [a, b] of [[o.x0, o.x0 + jamb], [o.x1 - jamb, o.x1]]) S.box(frame, face, [a, b], [o.y0, o.y1], [-0.03, 0.09], { round: 0.008, step: 0.4 }); S.box({ ...frame, grain: 'u' }, face, [o.x0 + jamb, o.x1 - jamb], [o.y1 - jamb, o.y1], [-0.03, 0.09], { round: 0.008, step: 0.4 }); S.box({ ...frame, grain: 'u' }, face, [o.x0, o.x1], [o.y0, o.y0 + 0.035], [-0.03, 0.12], { round: 0.012, step: 0.4 })
    const x0 = o.x0 + jamb, x1 = o.x1 - jamb, y0 = o.y0 + 0.026, y1 = o.y1 - jamb - 0.006, wide = (x1 - x0) / leaves
    S.sheet({ ...base, glow: SNOW }, 1, 1, (u, v) => [lerp(o.x0, o.x1, u), lerp(o.y0, o.y1, v), B + 0.035], { flip: true })
    for (let k = 0; k < leaves; k++) {
      const a = x0 + k * wide + 0.004, b = x0 + (k + 1) * wide - (leaves > 1 ? 0.0035 : 0.004), stile = 0.115, rails = leaves > 1 ? [[y0, y0 + 0.17], [y0 + 0.78, y0 + 0.92], [y0 + 1.55, y0 + 1.67], [y1 - 0.13, y1]] : [[y0, y0 + 0.14], [y0 + 0.75, y0 + 0.87], [y1 - 0.12, y1]]
      const n = 4, w = (b - a - 0.05) / n; const cut = (f, i) => { const first = S.n; f(); for (let q = first; q < S.n; q++) { S.lay[q * 2] += i * 0.417 + k * 1.31; S.lay[q * 2 + 1] = (S.lay[q * 2 + 1] + i * 0.173 + k * 0.29) } }          // every board from another place in the wood
      for (let i = 0; i < n; i++) cut(() => S.box({ ...board, dim: 0.78 + 0.16 * noise(i * 3.1, k) }, face, [a + 0.025 + i * w, a + 0.025 + (i + 1) * w - 0.0025], [y0 + 0.01, y1 - 0.01], [-0.02, 0.012], { round: 0.004, step: 0.3 }), i)
      for (const [i, [p, q]] of [[a, a + stile], [b - stile, b]].entries()) cut(() => S.box(board, (u, v, w) => face(u + (leaves > 1 && i !== k ? 0.0034 * noise(v * 2.1, 7 + k * 5) : 0), v, w), [p, q], [y0, y1], [-0.02, 0.040], { round: 0.006, step: 0.15 }), i + 5); for (const [i, [p, q]] of rails.entries()) cut(() => S.box(rail, face, [a + stile, b - stile], [p, q], [-0.02, 0.038], { round: 0.006, step: 0.3 }), i + 8)
      for (const y of [rails[0][1] + 0.02, rails[rails.length - 1][0] - 0.02]) S.box(wood(SW.iron, { kind: 4 }), face, k ? [b - 0.34, b + 0.02] : [a - 0.02, a + 0.34], [y - 0.018, y + 0.018], [0.036, 0.046], { round: 0.002 })
    }
    if (leaves > 1) { S.box(wood(SW.viga, { grain: 'u' }), face, [x0 + 0.06, x1 - 0.06], [1.13, 1.22], [0.05, 0.115], { round: 0.01, step: 0.3 }); for (const x of [x0 + 0.2, x1 - 0.2]) S.box(wood(SW.iron, { kind: 4 }), face, [x - 0.02, x + 0.02], [1.10, 1.25], [0.036, 0.13], { round: 0.003 }) }
    // the lintel goes through the whole depth of the wall; a worn sill lies in the opening, and the painted band goes round its corners
    S.box(wood(SW.viga, { grain: 'u', dim: 0.8 }), towards(Z), [o.x0 - 0.26, o.x1 + 0.26], [o.y1 - 0.012, o.y1 + 0.20], [-deep - 0.02, 0.022], { round: 0.012, step: 0.4 })
    S.box(wood(SW.floor, { grain: 'u', dim: 0.8 }), towards(Z), [o.x0, o.x1], [o.y0 - 0.06, o.y0 + 0.016], [-deep - 0.03, 0.012], { round: 0.008, step: 0.4 })
    if (leaves > 1) for (const [x, flip] of [[o.x0 + 0.005, true], [o.x1 - 0.005, false]]) S.sheet({ ...base, kind: 1, chart: foot }, 2, 1, (u, v) => [x, v * 0.275, Z - 0.022 + u * (deep + 0.02)], { flip, size: [deep, 0.28] })
    // felt and slats behind the boards keep the light out, but for the slit in the middle: they go into the frame on the other sides
    for (let k = 0; k < leaves; k++) S.box(wood(SW.plank, { dim: 0.2 }), face, [x0 + k * wide + (k ? 0.02 : -0.012), x0 + (k + 1) * wide + (k < leaves - 1 ? -0.02 : 0.012)], [y0 - 0.004, y1 + 0.012], [-0.026, -0.021])
  }

  // the choir loft
  const front = -1.2, beam = wood(SW.viga, { grain: 'u' }), post = wood(SW.viga, { grain: 'v' }), left = leftWall(1.2, 3) - 0.02, right = rightWall(1.2, 3) + 0.02, POSTS = [-1.72, 1.44]
  S.box(beam, facing(-front), [left, right], [2.84, 3.09], [-0.24, 0], { round: 0.014, step: 0.35 }); for (const y of [2.90, 3.03]) S.box({ ...beam, dim: 0.75 }, facing(-front), [left, right], [y - 0.008, y + 0.008], [-0.01, 0.006], { step: 0.35 })
  const cap = [[-0.52, 0], [-0.52, -0.05], [-0.49, -0.07], [-0.46, -0.13], [-0.39, -0.155], [-0.31, -0.13], [-0.25, -0.12], [-0.21, -0.17], [-0.14, -0.20], [0.14, -0.20], [0.21, -0.17], [0.25, -0.12], [0.31, -0.13], [0.39, -0.155], [0.46, -0.13], [0.49, -0.07], [0.52, -0.05], [0.52, 0]]
  for (const x of POSTS) { S.box(post, facing(-front + 0.025), [x - 0.095, x + 0.095], [0.10, 2.66], [-0.19, 0], { round: 0.018, step: 0.3 }); S.box(beam, facing(-front - 0.01), [x - 0.14, x + 0.14], [0, 0.11], [-0.26, 0], { round: 0.015 }); S.prism(beam, cap.map(([u, v]) => [x + u, 2.84 + v]), facing(-front + 0.02), -0.20, 0, { round: 0.008 }) }
  for (const [x, s] of [[left, 1], [right, -1]]) S.prism(beam, cap.slice(9).map(([u, v]) => [x + s * (u - 0.10), 2.84 + v]).concat([[x, 2.64], [x, 2.84]]), facing(-front + 0.02), -0.20, 0, { round: 0.008 })
  for (let i = 0; i < 14; i++) { const x = -3.55 + i * 0.52 + 0.03 * noise(i, 6), r = 0.072 + 0.008 * noise(i, 4); if (x < 3.3) S.tube(wood(SW.viga), Array.from({ length: 10 }, (_, k) => [x + 0.012 * noise(k, i), 3.155 + 0.006 * noise(k, i + 9), lerp(front + 0.03, Z + 0.02, k / 9)]), r, 10, { ends: true }) }
  const plank = 0.21; for (let x = left; x < right; x += plank) { const o = wood(SW.floor, { grain: 'v', dim: 0.9 + 0.12 * noise(x * 5, 3) }); S.box(o, (u, v, w) => [u, 3.232 + w, v], [x + 0.002, Math.min(right, x + plank - 0.002)], [front - 0.03, Z + 0.02], [0, 0.03], { step: 0.4 }) }
  S.box(wood(SW.floor, { dim: 0.25 }), (u, v, w) => [u, 3.2625 + w, v], [left, right], [front - 0.02, Z + 0.02], [0, 0.006], { step: 0.8 })          // (no light through the joints)
  { const o = wood(SW.viga, { grain: 'u' }), at = facing(-front - 0.04), y0 = 3.36, y1 = 4.12; S.box(o, at, [left, right], [y1, y1 + 0.075], [-0.085, 0], { round: 0.012, step: 0.35 }); S.box(o, at, [left, right], [y0, y0 + 0.07], [-0.07, -0.01], { round: 0.008, step: 0.35 })
    for (const x of [left + 0.05, ...POSTS, right - 0.05]) S.box(post, at, [x - 0.05, x + 0.05], [3.26, y1], [-0.085, 0.004], { round: 0.008 })
    const half = [[0.043, 0], [0.043, 0.10], [0.022, 0.125], [0.022, 0.15], [0.043, 0.19], [0.046, 0.27], [0.026, 0.335], [0.026, 0.365], [0.046, 0.43], [0.043, 0.51], [0.022, 0.55], [0.022, 0.575], [0.043, 0.60], [0.043, 0.69]], form = [...half, ...[...half].reverse().map(([u, v]) => [-u, v])]
    for (let x = left + 0.2; x < right - 0.12; x += 0.178) if (POSTS.every(p => Math.abs(p - x) > 0.09)) S.prism(wood(SW.plank, { grain: 'v', tone: [0.95, 1.1, 1.4] }), form.map(([u, v]) => [x + u, y0 + 0.07 + v]), at, -0.052, -0.03, { round: 0.003 }) }
  // a plain bench on each side under it
  for (const s of [-1, 1]) { const o = wood(SW.table), X = s < 0 ? leftWall(-1, 1) + 0.06 : rightWall(-1, 1) - 0.40, seat = 0.46; S.box({ ...o, grain: 'v' }, (u, v, w) => [X + u, seat + w, v], [0, 0.34], [0.1, 1.9], [-0.045, 0], { round: 0.006, step: 0.3 }); for (const z of [0.3, 1.7]) S.prism(o, [[0.02, 0], [0.09, 0], [0.17, 0.16], [0.25, 0], [0.32, 0], [0.30, 0.415], [0.04, 0.415]], (u, v, w) => [X + u, v, z + w], -0.022, 0.022, { round: 0.004 }) }

  // the second window: its deep sides, boards of its shutters, the one gap
  const w = WINDOWS[1], X1 = 3.92, lean = y => w.lean * (y - w.low) / (w.high - w.low), near = y => w.near + lean(y), far = y => w.far + lean(y), MID = 5.715, GAP = 0.0075
  // its sides are the wall's plaster going on into the depth, darker towards the shutters
  const reveal = (n, upright, D, dim) => { const deepest = p => dim * (1 - 0.5 * Math.min(1, Math.max(0, (p[0] - 3.3) / 0.62)) ** 0.8), high = w.high - w.low; return { ...base, kind: 1, chart: new Chart({ id, nu: 12, nv: 30, albedo: [0.80, 0.66, 0.50], like: walls[1], shade: deepest, world: (a, b) => { const x = lerp(3.22, X1, a), y = upright ? w.low + b * high : D; return [[x, y, upright ? -D(y) : -lerp(5.2, 6.3, b)], n] }, st: p => [(p[0] - 3.22) / (X1 - 3.22), upright ? (p[1] - w.low) / high : (-p[2] - 5.2) / 1.1] }) } }
  const SIDES = [reveal([0, 0, 1], true, far, 0.85), reveal([0, 0, -1], true, near, 0.75), reveal([0, 1, 0], false, w.low, 0.95), reveal([0, -1, 0], false, w.high, 0.65)]
  S.sheet(SIDES[0], 3, 8, (u, v) => { const y = lerp(w.low, w.high, v); return [lerp(rightWall(far(y), y), X1, u), y, -far(y)] }, { size: [0.7, 2.4] }); S.sheet(SIDES[1], 3, 8, (u, v) => { const y = lerp(w.low, w.high, v); return [lerp(rightWall(near(y), y), X1, u), y, -near(y)] }, { flip: true, size: [0.7, 2.4] })
  S.sheet(SIDES[2], 3, 4, (u, v) => { const d = lerp(near(w.low), far(w.low), v); return [lerp(rightWall(d, w.low), X1, u), w.low + 0.05 * u, -d] }, { size: [0.7, 0.8] }); S.sheet(SIDES[3], 3, 4, (u, v) => { const d = lerp(near(w.high), far(w.high), v); return [lerp(rightWall(d, w.high), X1, u), w.high, -d] }, { flip: true, size: [0.7, 0.8] })
  const on = (u, v, w) => [X1 - w, v, -u]; S.sheet({ ...base, glow: [1, 0.98, 0.92] }, 1, 1, (u, v) => [X1 + 0.02, lerp(w.low, w.high, v), -lerp(w.near - 0.1, w.far + 0.2, u)], { flip: true })
  for (const [a, b] of [[w.near - 0.06, MID - GAP], [MID + GAP, w.far + 0.12]]) { const n = 3, wide = (b - a) / n; for (let i = 0; i < n; i++) S.box(wood(SW.plank, { grain: 'v', tone: [0.95, 1.21, 1.7], dim: 0.9 + 0.1 * noise(i, a) }), on, [a + i * wide + 0.0008, a + (i + 1) * wide - 0.0008], [w.low, w.high], [0, 0.025], { round: 0.003, step: 0.4 }); for (const y of [w.low + 0.3, 3.5, w.high - 0.3]) S.box(wood(SW.plank, { grain: 'u', tone: [0.95, 1.21, 1.7] }), on, [a + 0.02, b - 0.02], [y - 0.05, y + 0.05], [0.025, 0.048], { round: 0.004 }) }

  const lamps = [...[2.55, 2.95, 3.35, 3.75, 4.15, 4.55].map(y => ({ p: [X1 - 0.05, y, -MID], n: [-1, 0, 0], area: 0.01, b: [31, 28, 21] })),          // (light comes in along the whole slit)
 { p: [-0.06, 1.2, Z + 0.2], n: [0, 0, -1], area: 0.03, b: [16, 15, 13] }]
  const solids = [...POSTS.map(x => [x - 0.1, x + 0.1, 0.96, 1.18, 0.4]), [-3.9, -3.2, -1.9, -0.1], [2.75, 3.4, -1.9, -0.1]]
  return { lamps, boxes: [[[-4.2, 3.14, front], [4.0, 3.26, Z + 0.05]]], solids }
}
