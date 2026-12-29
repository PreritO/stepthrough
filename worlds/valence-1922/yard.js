// The buildings the photo shows. Outlines are given in the photo's pixels and laid on their walls (Wall.px), so every edge falls where the photo has it.
import { A, B, D, DOOR, G, STAIR, T, W, Wall, at, clamp, curve, ground, lerp, noise, smoothCurve } from './measure.js'
import { newId, vec } from './shape.js'
import { M } from './stuff.js'
import { face } from './light.js'
import { nearSolid } from './solids.js'

const { add, mix } = vec
// a wall between two places [x, d]
export const between = (a, b) => new Wall(a[0], a[1], b[0] - a[0], b[1] - a[1])
export const rough = (much = 0.012, seed = 0) => (u, v) => much * (noise(u * 1.3 + seed, v * 1.3) + 0.5 * noise(u * 3.7, v * 3.7 + seed))
// what rain, soot and splashing have done to a wall nobody photographed: darker streaks, more so under sills and cornice, a dirty foot. holes: its windows [[u, v], ...]
export const weather = (w, { holes = [], top = 8, seed = 0, foot = 0.32, much = 1 } = {}) => {
  const sills = holes.map(h => [Math.min(...h.map(p => p[0])), Math.max(...h.map(p => p[0])), Math.min(...h.map(p => p[1]))]).filter(h => h[2] > 0.6)
  return (x, y, z) => {
    const u = w.along(x, z) + seed * 7.7; let s = 0.13 * Math.max(0, noise(u * 1.7, y * 0.16 + seed)) + 0.12 * Math.max(0, noise(u * 4.3, y * 0.30 + 5)) + 0.10 * noise(u * 0.45, y * 0.5 + 9) + foot * Math.exp(-Math.max(0, y) / 0.45) * (0.8 + 0.5 * noise(u * 1.9, 3)) + 0.20 * Math.exp(-Math.max(0, top - y) / 0.6) * (1 + noise(u * 2.7, 1)); const a = u - seed * 7.7, edge = noise(u * 0.31 + 2.2, y * 0.42 + seed * 3) + 0.22 * noise(u * 2.3, y * 2.1) + 0.08 * noise(u * 7, y * 6); s += 0.17 * clamp((edge - 0.30) * 9) - 0.13 * clamp((-0.42 - edge) * 9)          // old repairs, darker and lighter
    for (const [l, r, v] of sills) { const d = v - y; if (d < -0.1 || d > 2.4 || a < l - 0.5 || a > r + 0.5) continue; const run = Math.exp(-Math.max(0, d) / 0.8); s += run * (0.24 * Math.exp(-(((a - l + 0.02) / 0.13) ** 2)) + 0.24 * Math.exp(-(((a - r - 0.02) / 0.13) ** 2)) + (a > l && a < r ? 0.12 + 0.10 * noise(a * 9, seed) : 0)) }
    return Math.max(0.35, 1 - s * much)
  }
}
// a face that throws light back and stops it: along a wall from u0 to u1, v0 to v1
export const lit = (w, u0, u1, v0, v1, albedo, out = 0) => { const o = w.at(u0, v0, out), a = w.at(u1, v0, out), b = w.at(u0, v1, out); face(o, vec.sub(a, o), vec.sub(b, o), albedo) }

// an opening in a wall with something set back in it that wears the photo: gives the hole to cut
export function setBack(S, w, px, deep, o, { out = 0, reveal = {} } = {}) {
  const l = px.map(p => w.px(p[0], p[1], out)); S.reveal(reveal, w.at, l, out - deep, out); const c = [Math.min(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[0])), Math.max(...l.map(p => p[1]))]
  if (o) S.prism(o, [[c[0] - 0.03, c[1] - 0.03], [c[2] + 0.03, c[1] - 0.03], [c[2] + 0.03, c[3] + 0.03], [c[0] - 0.03, c[3] + 0.03]], w.at, out - deep - 0.02, out - deep, { back: false, step: 0.35 }); return l
}

export const STEP = { rise: 0.2165, run: 0.2227, first: 0.322, top: 2.78, n: 12 }          // step k (1 the uppermost): height top - k rise, front edge at first + (k - 1) run along STAIR
// the landing, seen from above [x, d]
const xd = p => [p[0], -p[2]]
export const LANDING = (() => { const a = STAIR.px(2200, 1445)[0], b = STEP.first - STEP.run; return [xd(STAIR.at(a, 0, 0.05)), xd(STAIR.at(b, 0, 0.05)), xd(B.at(b, 0, 0)), xd(B.at(0.02, 0, 0)), xd(B.at(0.02, 0, -0.6)), xd(D.at(DOOR[1], 0)), xd(D.at(6.93, 0))] })()

export function buildYard(S) {
  const id = { ground: newId(), shed: newId(), roof: newId(), under: newId(), high: newId(), parapet: newId(), stairwall: newId(), house: newId(), tall: newId(), gable: newId() }

  // ---- the ground, also inside the garage
  { const x0 = -10.5, x1 = 12, d0 = -9, d1 = 19.6, nx = 132, nd = 168; S.sheet({ id: id.ground, m: M.earth, weather: (x, y, z) => 1 - 0.34 * Math.exp(-Math.max(0, nearSolid(x, -z)) / 0.13) + 0.10 * noise(x * 0.7, z * 0.7) }, nx, nd, (u, v) => { const x = lerp(x0, x1, u), d = lerp(d0, d1, v); return [x, ground(x, -d), -d] }, { size: [x1 - x0, d1 - d0], chart: true }); face([x0, -0.02, 9], [x1 - x0, 0, 0], [0, 0, -(d1 - d0)], 0.16) }

  // ---- A: the shed's front, its door, the garage's mouth
  {
    const o = { id: id.shed, m: M.stone, pale: true, weather: weather(A, { top: 2.5, seed: 1 }) }, uR = A.px(2191, 1600)[0], door = [[474, 2150], [765, 2150], [776, 1484], [482, 1484]].map(p => A.px(...p)), mouth = [[A.px(1200, 1800)[0], -0.3], [A.px(1998, 1700)[0], -0.3], [A.px(1999, 1500)[0], 2.62], [A.px(1212, 1500)[0], 2.62]]
    S.wall(o, A, [[[-6.6, -0.3], [3.2, -0.3], [3.2, 2.5], [-6.6, 2.5]], [[3.2, -0.3], [uR, -0.3], [uR, 2.76], [3.2, 2.62]]], [door, mouth], { bulge: rough(0.018, 3), step: 0.17 })
    S.reveal({ id: id.shed, m: M.stone, pale: true }, A.at, mouth, -0.52, 0, { skip: [0, 1], parts: 3 }); S.reveal({ id: id.shed, m: M.stone, never: true, tone: 1.1 }, A.at, mouth, -0.52, 0, { skip: [0, 2, 3], parts: 3 }); S.reveal({ id: id.shed, m: M.stone }, A.at, door, -0.2, 0, { skip: [0] })
    S.box({ m: M.wood, never: true, tone: 0.5 }, A.at, [-6.6, 2.42], [2.3, 2.61], [-0.2, -0.05], { step: 0.5 })          // the plate the rafters rest on: without it the sky shows between gutter and wall
    // the pier's right side
    S.sheet({ id: id.shed, m: M.stone }, 3, 12, (s, t) => A.at(uR, lerp(-0.2, 2.76, t), -s * 0.52), { size: [0.52, 2.9] })
    lit(A, -6.6, 2.5, -0.1, 2.5, 0.34); lit(A, 5.97, uR, -0.1, 2.75, 0.4); lit(A, 2.5, 5.97, 2.45, 2.8, 0.1)
    // the door: old boards, one broken off at the top, a bar across, its lower half walled up on the right
    const boards = { id: newId(), m: M.board, grain: 'v', dark: true }, w = -0.09, gap = [[521, 1500], [560, 1500], [555, 1562], [523, 1562]].map(p => A.px(...p, w))
    S.wall(boards, A, [A.px(478, 2150, w), A.px(768, 2150, w), A.px(778, 1482, w), A.px(478, 1482, w)], [gap], { w, step: 0.2, bulge: (u, v) => 0.006 * Math.sign(Math.sin(u * 26)) })
    S.box({ id: boards.id, m: M.hidden, tone: 0.5 }, A.at, [gap[0][0] - 0.1, gap[1][0] + 0.1], [1.9, 2.5], [-0.4, -0.38], { back: false })
    { const [a, b] = [A.px(530, 1614, 0.02), A.px(803, 1614, 0.02)]; S.beam({ id: newId(), m: M.board }, A.at(a[0], a[1], 0), A.at(b[0], b[1], 0.02), [0.05, 0.085]) }
    { const l = [[572, 2160], [742, 2160], [728, 1888], [572, 1888]].map(p => A.px(...p, -0.03)); S.prism({ id: newId(), m: M.stone, pale: true }, l, A.at, -0.12, -0.03, { back: false, step: 0.2 }); const [a, b] = [A.px(571, 1875, 0), A.px(727, 1875, 0)]; S.beam({ id: newId(), m: M.board }, A.at(a[0], a[1], -0.04), A.at(b[0], b[1], -0.04), [0.09, 0.095]) }
    // the garage door's leaf, set against the wall
    const leaf = { id: newId(), m: M.board, grain: 'v' }, l0 = 0.33, tr = l => l.map(p => A.px(p[0], p[1], l0 + 0.04)); S.prism(leaf, tr([[919, 1392], [924, 1520], [931, 1650], [938, 1800], [944, 2108], [1152, 2100], [1145, 1880], [1139, 1780], [1122, 1620], [1118, 1520], [1111, 1450], [1108, 1389]]), A.at, l0, l0 + 0.039, { front: false }); { const a = [[919, 1392], [924, 1520], [931, 1650], [938, 1800], [944, 2108]], b = [[1108, 1389], [1118, 1520], [1122, 1620], [1139, 1780], [1152, 2100]]; S.wall(leaf, A, [0, 1, 2, 3].map(i => tr([a[i], a[i + 1], b[i + 1], b[i]])), [], { w: l0 + 0.039, step: 0.16, chart: 0.08 }) }          // its face, with a grid of its own for the light
    for (const [px, k] of [[[[919, 1412], [1113, 1418], [1114, 1448], [920, 1443]], 0.075], [[[942, 1737], [1144, 1738], [1147, 1768], [944, 1766]], 0.075], [[[1088, 1448], [1113, 1455], [985, 1732], [958, 1730]], 0.066], [[[1112, 1768], [1141, 1770], [1075, 1905], [1000, 2070], [970, 2070]], 0.066]]) S.prism({ id: leaf.id, m: M.board }, px.map(p => A.px(p[0], p[1], l0 + k)), A.at, l0 + 0.04, l0 + k, { round: 0.004, back: false })
    // gutter
    const line = [[-6.7, 2.45], ...[[0, 1431], [400, 1436], [700, 1447], [900, 1461], [1120, 1480], [1229, 1489]].map(p => A.px(p[0], p[1], 0.32))], run = curve(line), g = { id: newId(), m: M.zinc }
    S.sheet(g, 40, 9, (s, t) => { const [u, v] = run(s), a = Math.PI * (1.02 + t * 0.96); return A.at(u, v + 0.02 + Math.sin(a) * 0.065, 0.30 + Math.cos(a) * -0.065) }, { size: [8, 0.2], flip: true }); S.tube(g, Array.from({ length: 24 }, (_, i) => { const [u, v] = run(i / 23); return A.at(u, v + 0.02, 0.365) }), 0.009, 5)
  }

  // ---- the shed's roof: from the eaves up to the high wall, its right side along the shuttered house
  const P2 = between(xd(at(960, 907, 13.4)), xd(at(1660, 1022, 15.6)))
  const roof = (() => {
    const eaves = [[-6.7, 2.49], ...[[0, 1402], [300, 1406], [450, 1420], [700, 1444], [900, 1453], [1060, 1464], [1130, 1474]].map(p => A.px(p[0], p[1], 0.24)), ...[[1970, 1441], [2100, 1444], [2192, 1447]].map(p => A.px(p[0], p[1], 0.24))].map(([u, v]) => A.at(u, v, 0.24))
    const top = [W.at(-7.6, 5.2, 0.01), ...[[0, 885], [200, 900], [470, 944], [700, 972], [945, 1003]].map(p => W.at(...W.px(...p), 0.01)), ...[[962, 1024], [1130, 1048], [1390, 1075], [1500, 1096], [1560, 1118]].map(p => P2.at(...P2.px(...p), 0.01)), D.at(...D.px(1650, 1190), 0.02)]
    const right = [eaves[eaves.length - 1], ...[[2180, 1404], [2050, 1396], [1900, 1352], [1800, 1305], [1720, 1250], [1650, 1190]].map(p => D.at(...D.px(p[0], p[1], 0.03), 0.03))], E = curve(smoothCurve(eaves, 4)), H = curve(top), R = curve(smoothCurve(right, 6)), L0 = eaves[0], L1 = top[0]
    return (s, t) => { const l = add(mix(L0, L1, t), [0, -0.35 * Math.sin(Math.PI * t), 0]), r = R(t), e = E(s), h = H(s); return [0, 1, 2].map(k => (1 - s) * l[k] + s * r[k] + (1 - t) * e[k] + t * h[k] - ((1 - s) * (1 - t) * L0[k] + s * (1 - t) * e_(E, k) + (1 - s) * t * L1[k] + s * t * e_(H, k))) }
  })()
  function e_(f, k) { return (f.end ??= f(1))[k] }
  {
    const rows = 46, vs = []; for (let j = 0; j < rows; j++) vs.push(j / rows, (j + 0.96) / rows); vs.push(1)
    S.sheet({ id: id.roof, m: M.tile, soft: true }, 84, vs.length - 1, (s, t) => { const p = roof(s, t), k = (t * rows) % 1, c = Math.floor(t * rows + 1e-6); return [p[0], p[1] + (t >= 1 ? 0 : 0.026 * (1 - k)) + 0.012 * noise(s * 26 + c * 7.3, c * 1.7) + 0.014 * noise(s * 9, t * 5), p[2]] }, { vs, size: [13.4, 4.4], chart: [96, 34] })
    S.sheet({ id: id.under, m: M.wood, tone: 0.55, never: true }, 84, 24, (s, t) => add(roof(s, t * 0.99), [0, -0.09, 0]), { size: [13.4, 4.4], flip: true })
    S.sheet({ id: id.under, m: M.wood, never: true }, 40, 1, (s, t) => add(roof(s, 0), [0, -0.09 * t, 0]), { size: [13.4, 0.1], flip: true })          // the eaves' edge
    const a = roof(0, 0), b = roof(1, 0), c = roof(0, 1); face(a, vec.sub(c, a), vec.sub(b, a), 0.14)
    // mortar along the shuttered house
    const up = [[1640, 1172], [1660, 1194], [1740, 1247], [1800, 1290], [1870, 1331], [1960, 1367], [2050, 1392], [2192, 1406]], dn = [[1640, 1190], [1665, 1205], [1735, 1262], [1800, 1308], [1870, 1350], [1960, 1384], [2050, 1405], [2130, 1410]], U = curve(up.map(p => D.at(...D.px(p[0], p[1], 0.02), 0.02))), V = curve(dn.map(p => D.at(...D.px(p[0], p[1], 0.24), 0.24)))
    S.sheet({ id: newId(), m: M.pale, never: true }, 80, 6, (s, t) => { const k = Math.min(1, t * 1.2), e = t > 0.9 ? 1 : 0; return add(mix(U(s), V(s), k + e * 0.10), [0, 0.03 * Math.sin(Math.PI * k) + 0.045 + 0.03 * Math.min(1, k * 2) - e * 0.17 + 0.012 * noise(s * 40, t * 3), 0]) }, { size: [7, 0.3], toward: [0, 1, 0.3] })          // its lower edge goes down between the tiles
    S.prism({ id: newId(), m: M.pale }, [[2128, 1412], [2190, 1404], [2196, 1440], [2182, 1446]].map(p => A.px(p[0], p[1], 0.20)), A.at, 0.05, 0.20)          // its lump at the corner
    { const [u0, v0] = A.px(1962, 1462, 0.2), [u1] = A.px(2192, 1465, 0.2); S.box({ id: newId(), m: M.wood }, A.at, [u0, u1], [v0 - 0.06, v0 + 0.07], [-0.2, 0.2]) }          // plate under the tiles on the pier
    // the vent on the roof
    { const o = { id: newId(), m: M.zinc }, w = new Wall(at(160, 1090, 10.55)[0], 10.55, 1, 0.33), t = l => l.map(p => w.px(...p)); S.prism(o, t([[104, 1096], [228, 1086], [212, 1030], [196, 1002], [150, 1000], [132, 1036]]), w.at, -0.5, 0, { round: 0.02 }); S.prism({ ...o, id: newId() }, t([[62, 1044], [116, 1040], [122, 1062], [58, 1068]]), w.at, -0.35, -0.1); S.prism({ ...o, id: newId() }, t([[212, 1054], [270, 1056], [266, 1080], [218, 1078]]), w.at, -0.35, -0.1) }
  }

  // ---- the zinc canopy over the garage's mouth
  {
    const o = { id: newId(), m: M.zinc, shine: 0.12 }, F = 0.82, back = [[1072, 1300], [1290, 1326], [1500, 1348], [1650, 1362], [1762, 1370]].map(p => A.px(p[0], p[1], -0.28)), front = [[1176, 1390], [1420, 1410], [1660, 1434], [1845, 1441], [1962, 1452]].map(p => A.px(p[0], p[1], F)), low = [[1170, 1406], [1422, 1424], [1660, 1450], [1845, 1470], [1965, 1474]].map(p => A.px(p[0], p[1], F))
    const b = curve(back), f = curve(front), l = curve(low); S.sheet(o, 24, 6, (s, t) => { const p = b(s), q = f(s), k = 0.006 * Math.sin(s * 40); return A.at(lerp(p[0], q[0], t), lerp(p[1], q[1], t) + k, lerp(-0.28, F, t)) }, { size: [3.6, 1.2], chart: true, toward: [0, 1, 0] }); S.sheet(o, 24, 1, (s, t) => { const p = f(s), q = l(s); return A.at(lerp(p[0], q[0], t), lerp(p[1], q[1], t), F) }, { size: [3.6, 0.08], toward: [0, 0, 1] })
    S.sheet({ id: newId(), m: M.wood, never: true, tone: 0.8 }, 12, 4, (s, t) => { const p = b(s), q = l(s); return A.at(lerp(p[0], q[0], t), lerp(p[1] - 0.05, q[1], t), lerp(-0.28, F, t)) }, { size: [3.6, 1.2], toward: [0, -1, 0] })
    const p0 = A.at(...back[0], -0.28), p1 = A.at(...front[0], F), p2 = A.at(...low[0], F), side = { id: newId(), m: M.zinc }; S.sheet(side, 4, 2, (s, t) => mix(mix(p0, p1, s), mix(add(p0, [0, -0.1, 0]), p2, s), t), { size: [1.2, 0.15], toward: [-1, 0, 0] })
    S.prism({ id: newId(), m: M.wood }, [[1092, 1330], [1168, 1424], [1162, 1450], [1140, 1448], [1118, 1390]].map(p => A.px(p[0], p[1], 0.36)), A.at, 0.30, 0.36)
    { const [u0, v0] = A.px(1160, 1462, 0.3), [u1, v1] = A.px(1236, 1470, 0.3); S.box({ id: newId(), m: M.wood }, A.at, [u0, u1], [Math.min(v0, v1) - 0.05, Math.max(v0, v1) + 0.07], [0, 0.3]) }
    S.tube({ id: newId(), m: M.pale }, [[1772, 1367], [1850, 1395], [1930, 1424], [1978, 1438]].map((p, i) => A.at(...A.px(p[0], p[1], lerp(-0.28, 0.62, i / 3)), lerp(-0.28, 0.62, i / 3))), 0.062, 8, { ends: true })          // the pale roll at its right
    { const a = A.at(...back[0], -0.28), u = A.at(...back[4], -0.28), v = A.at(...front[0], F); face(a, vec.sub(v, a), vec.sub(u, a), 0.5) }
  }

  // ---- W: the high wall over the roof, and the lower one that carries on from it
  {
    const o = { id: id.high, m: M.soot, weather: weather(W, { top: 7.4, seed: 3 }) }, T0 = [W.px(60, 420), W.px(1126, 566)], uR = W.px(1122, 700)[0]
    S.wall(o, W, [[-9, 4.4], [uR, 4.4], [uR, T0[1][1]], [-9, T0[0][1]]], [], { bulge: rough(0.02, 11), step: 0.22 }); S.sheet(o, 4, 10, (s, t) => W.at(uR, lerp(4.4, T0[1][1], t), -s * 4), { size: [4, 3] })
    const cap = [[-900, 280], [60, 404], [500, 460], [900, 507], [1190, 545]].map(p => W.px(p[0], p[1], 0.2)), C = curve(cap); S.sheet({ id: newId(), m: M.pale }, 30, 3, (s, t) => { const [u, v] = C(s), q = [[0.20, 0.075], [0.22, 0], [0.18, -0.05], [-0.02, -0.05]][Math.round(t * 3)]; return W.at(u, v + q[1] - 0.03, q[0]) }, { size: [11, 0.3], flip: true }); S.sheet({ id: newId(), m: M.zinc, never: true }, 20, 2, (s, t) => { const [u, v] = C(s); return W.at(u, v + 0.045 + t * 0.4, 0.2 - t * 4.4) }, { size: [11, 4] })
    { const [u0, v0] = W.px(1126, 566, 0.15), [u1, v1] = W.px(1188, 575, 0.15); S.prism({ id: newId(), m: M.soot, tone: 0.6 }, [[u0 - 0.02, v0 - 0.3], [u0 + 0.25, v0 - 0.22], [u1, v1 + 0.02], [u1, v1 + 0.08], [u0 - 0.02, v0 + 0.08]], W.at, -1.2, 0.15) }
    { const l = [[1084, 906], [1086, 884], [1140, 880], [1138, 892], [1118, 922]].map(p => W.px(p[0], p[1], 0.3)); S.prism({ id: newId(), m: M.iron }, l, W.at, 0, 0.3) }
    lit(W, -9, uR, 4.6, 7.6, 0.22)
    const q = { id: id.parapet, m: M.stone }, l = [[960, 908], [1130, 932], [1350, 962], [1500, 992], [1664, 1025], [1650, 1100], [1645, 1190], [1560, 1122], [1500, 1102], [1390, 1080], [1130, 1054], [950, 1030]].map(p => P2.px(...p)), top = curve(l.slice(0, 5))
    S.wall(q, P2, [[l[0], l[1], l[10], l[11]], [l[1], l[2], l[9], l[10]], [l[2], l[3], l[8], l[9]], [l[3], l[4], l[6], l[7], l[8]]], [], { step: 0.2 }); S.sheet(q, 2, 5, (s, t) => P2.at(l[0][0], lerp(l[11][1], l[0][1], t), -s * 0.4), { size: [0.4, 0.6], toward: [-1, 0, 0] })
    S.sheet({ id: newId(), m: M.zinc }, 16, 3, (s, t) => { const [u, v] = top(s), k = [[0.05, -0.02], [0.05, 0.035], [-0.2, 0.05], [-0.45, 0.02]][Math.round(t * 3)]; return P2.at(u, v + k[1], k[0]) }, { size: [4, 0.5] })
    S.sheet({ id: id.parapet, m: M.soot, never: true }, 8, 4, (s, t) => add(roof(lerp(0.80, 1, s), 1), [0, 0.03 - t * 1.6, -0.02]), { size: [2, 1.6] })          // behind the tiles' upper edge
  }

  // ---- T: the tall house behind, G: its gable
  {
    const o = { id: id.tall, m: M.dark, tone: 0.92, weather: weather(T, { top: 18, seed: 9, foot: 0, much: 1.3 }) }, r = { id: id.tall, m: M.front }, pane = () => ({ id: newId(), m: M.glass, shine: 0.3 }), top = 18.2, uL = -34
    const holes = [
      [[[1047, 403], [1117, 362], [1126, 152], [1058, 209]], 0.12, { id: newId(), m: M.wood }], [[[1270, 226], [1344, 184], [1352, -36], [1278, 14]], 0.2, pane()], [[[1254, 592], [1332, 545], [1343, 315], [1262, 376]], 0.2, pane()], [[[1466, 452], [1548, 402], [1557, 150], [1479, 209]], 0.25, pane()],
      [[[1244, 985], [1320, 962], [1328, 712], [1250, 752]], 0.2, pane()], [[[1456, 912], [1530, 880], [1543, 590], [1465, 634]], 0.25, pane()], [[[884, 520], [925, 492], [930, 330], [887, 381]], 0.2, pane()], [[[1046, 700], [1108, 668], [1112, 484], [1052, 530]], 0.2, pane()], [[[1498, 40], [1566, -4], [1575, -230], [1506, -170]], 0.25, pane()]
    ].map(([px, deep, w]) => setBack(S, T, px, deep, w, { reveal: r }))
    S.wall(o, T, [[uL, 3], [0, 3], [0, top], [uL, top]], holes, { step: 0.42, chart: 0.24 })
    for (const [a, b] of [[[1050, 409], [1565, 4]], [[1130, 689], [1576, 412]], [[1345, 960], [1562, 873]]]) { const [u0, v0] = T.px(...a), [u1, v1] = T.px(...b); S.prism({ id: newId(), m: M.front }, [[u0, v0], [u1, v1], [u1, v1 + 0.11], [u0, v0 + 0.11]], T.at, 0, 0.07, { back: false }) }
    { const [u0, v0] = T.px(1234, 596, 0.3), [u1, v1] = T.px(1326, 552, 0.3); S.box({ id: newId(), m: M.wood }, T.at, [u0, u1], [(v0 + v1) / 2, (v0 + v1) / 2 + 0.22], [0.02, 0.3]) }
    for (const [a, b, k] of [[1594, 1646, 0.16], [1652, 1696, 0.10]]) S.box({ id: newId(), m: M.dark }, T.at, [T.px(a, 700, k)[0], T.px(b, 700, k)[0]], [4, 19.4], [0, k], { step: 0.6, back: false })
    S.tube({ id: newId(), m: M.zinc }, [[1426, -160], [1420, 20], [1413, 300], [1405, 480], [1396, 640], [1391, 800], [1387, 990]].map(p => T.at(...T.px(p[0], p[1], 0.14), 0.14)), 0.07, 8)
    // eaves, roof, chimneys
    S.sheet({ id: newId(), m: M.front, tone: 0.9 }, 30, 4, (s, t) => T.at(lerp(uL, 0.2, s), top - 0.45 + [0, 0.12, 0.3, 0.45, 0.52][Math.round(t * 4)], [0, 0.08, 0.22, 0.42, 0.44][Math.round(t * 4)]), { size: [34, 1] }); S.sheet({ id: newId(), m: M.zinc }, 20, 4, (s, t) => T.at(lerp(uL, 0.1, s), top + 0.07 + t * 3.0, 0.44 - t * 4.6), { size: [34, 5] })
    const far = new Wall(at(900, 300, 38)[0], 38, 1, 0); for (const px of [[[880, 480], [880, 176], [874, 176], [874, 150], [950, 150], [950, 172], [944, 176], [944, 420]], [[944, 420], [944, 128], [936, 128], [936, 96], [1040, 118], [1062, 150], [1055, 160], [1055, 340]], [[764, 560], [766, 356], [762, 350], [770, 290], [792, 290], [796, 345], [798, 262], [870, 262], [872, 470]]]) S.prism({ id: newId(), m: M.front }, px.map(p => far.px(...p)), far.at, -1.6, 0)
    const gable = { id: id.gable, m: M.dark }, gR = G.px(2469, 300)[0], ridge = [[0, 19.2], [gR * 0.5, 21.6], [gR, 19.2]]; S.wall(gable, G, [[0, 3], [gR, 3], ...ridge.slice().reverse()], [], { step: 0.36, chart: 0.22, bulge: rough(0.02, 5) }); S.sheet(gable, 3, 8, (s, t) => G.at(gR, lerp(3, 19.2, t), -s * 9), { size: [9, 16] })
    lit(T, uL, 0, 3, top, 0.4); lit(G, 0, gR, 3, 19.5, 0.22)
  }

  // ---- D: the shuttered house with its two dormers
  const DT = D.px(2000, 985)[1]
  {
    const o = { id: id.house, m: M.pale, pale: true }, r = { id: id.house, m: M.pale }
    const win = [[1862, 1420], [1974, 1420], [1974, 1112], [1862, 1112]].map(p => D.px(...p)), sill = D.px(2340, 1318)[1], big = [[D.px(2256, 1200)[0], sill], [D.px(2462, 1200)[0], sill], [D.px(2462, 978)[0], D.px(2440, 984)[1]], [D.px(2256, 1030)[0], D.px(2256, 1032)[1]]], door = [[DOOR[0], STEP.top - 0.05], [DOOR[1], STEP.top - 0.05], [DOOR[1], 5.02], [DOOR[0], 5.02]]
    const hall = [[D.px(2216, 1700)[0], -0.2], [7.3, -0.2], [7.3, 2.5], [D.px(2216, 1700)[0], 2.5]]
    S.wall(o, D, [[0, -0.2], [9.2, -0.2], [9.2, 5.95], [0, 5.95]], [win, big, door, hall], { step: 0.18, bulge: rough(0.012, 2) }); for (const h of [win, big, door, hall]) S.reveal(r, D.at, h, h === hall ? -0.45 : -0.2, 0)
    lit(D, 0, hall[0][0], -0.1, 5.95, 0.42); lit(D, hall[0][0], 9.2, 2.6, 5.95, 0.42)
    // windows, seen in the photo behind bars, curtains and shutters: their picture lies on them, their frames stand out
    const glass = (h, bars, rails) => { const g = { id: newId(), m: M.cloth, shine: 0.22 }, f = { id: newId(), m: M.wood }, [u0, v0] = h[0], [u1] = h[1], v1 = h[2][1]; S.box(g, D.at, [u0, u1], [v0, v1], [-0.19, -0.165], { step: 0.3, back: false }); for (const [a, b] of bars) S.box(f, D.at, [lerp(u0, u1, a), lerp(u0, u1, b)], [v0, v1], [-0.165, -0.125], { step: 0.6, back: false }); for (const [a, b] of rails) S.box(f, D.at, [u0, u1], [lerp(v0, v1, a), lerp(v0, v1, b)], [-0.165, -0.13], { back: false }) }
    glass(win, [[0, 0.07], [0.46, 0.54], [0.93, 1]], [[0.33, 0.35], [0.63, 0.65], [0.97, 1]]); glass(big, [[0, 0.06], [0.58, 0.68], [0.96, 1]], [[0, 0.04], [0.40, 0.43], [0.97, 1]])
    // shutters: frames with real slats
    const shutter = (u0, u1, v0, v1, w0, turn, mid) => { const s = { id: newId(), m: M.paint }, a = D.at(u0, 0, w0), wall = new Wall(a[0], -a[2], D.dx + D.dd * turn, D.dd - D.dx * turn), L = (u1 - u0) * Math.hypot(1, turn), e = 0.055, box = (u, v) => S.box(s, wall.at, u, v, [0, 0.035]); box([0, e], [v0, v1]); box([L - e, L], [v0, v1]); box([e, L - e], [v0, v0 + 0.09]); box([e, L - e], [v1 - 0.09, v1]); if (mid) box([e, L - e], [mid - 0.04, mid + 0.04]); for (let v = v0 + 0.115; v < v1 - 0.10; v += 0.052) if (!mid || Math.abs(v - mid) > 0.05) S.sheet(s, 1, 1, (a, b) => wall.at(lerp(e, L - e, a), v + b * 0.036, 0.034 - b * 0.026), { size: [0.4, 0.045] }); S.box({ id: s.id, m: M.hidden, tone: 0.7 }, wall.at, [e, L - e], [v0 + 0.05, v1 - 0.05], [0.001, 0.003], { back: false }) }
    { const a = D.px(1802, 1130, 0.05), b = D.px(1861, 1112, 0.05), c = D.px(1922, 1108, 0.05), d = D.px(1985, 1106, 0.05), lo = D.px(1970, 1364, 0.05)[1]; shutter(a[0], b[0], lo, a[1] + 0.05, 0.03, 0.02, D.px(1830, 1262, 0.05)[1]); shutter(c[0], d[0], lo, d[1], 0.03, 0.05, D.px(1950, 1236, 0.05)[1]) }
    { const a = D.px(2156, 1080, 0.05), b = D.px(2243, 1032, 0.05), c = D.px(2464, 1000, 0.05), lo = D.px(2160, 1348, 0.05)[1]; shutter(a[0], b[0], lo, b[1], 0.03, 0.03, 0); shutter(c[0], DOOR[0] - 0.03, D.px(2500, 1294, 0.05)[1], D.px(2480, 985, 0.05)[1], 0.03, 0.03, 0) }
    // the door at the stairs' head: dark old boards, shut
    { const o = { id: newId(), m: M.wood, grain: 'v', dark: true }, [a, b] = DOOR; S.box(o, D.at, [a, b], [STEP.top - 0.04, 5.02], [-0.2, -0.13], { back: false, step: 0.3 }); for (const [u0, u1, v0, v1] of [[a, a + 0.09, 2.78, 5.0], [b - 0.09, b, 2.78, 5.0], [a, b, 2.78, 3.0], [a, b, 3.72, 3.86], [a, b, 4.86, 5.0]]) S.box({ id: o.id, m: M.wood, grain: u1 - u0 > 0.5 ? 'u' : 'v' }, D.at, [u0, u1], [v0, v1], [-0.13, -0.10], { back: false, round: 0.004 }); const k = newId(); S.spin({ id: k, m: M.iron, shine: 0.4 }, (x, y, h) => D.at(b - 0.14 + x, 3.78 + y, -0.1 + h), [[0.012, 0], [0.012, 0.03], [0.026, 0.035], [0.03, 0.05], [0.02, 0.066], [0, 0.07]], 12); S.box({ id: newId(), m: M.stone }, D.at, [a - 0.05, b + 0.05], [2.70, 2.785], [-0.2, 0.06]) }
    // what lies under the landing: a dark ground floor with a wall at its back
    { const o = { id: newId(), m: M.soot, never: true, tone: 0.8 }, a = hall[0][0] - 0.4, b = 8.7; S.wall(o, D.shift(0, -2.6), [[a - 0.3, -0.2], [b, -0.2], [b, 2.7], [a - 0.3, 2.7]], [], { step: 0.4 }); S.sheet(o, 5, 5, (s, t) => D.at(a, lerp(-0.2, 2.7, t), -s * 2.6), { size: [2.6, 2.7] }); S.sheet(o, 5, 5, (s, t) => D.at(b, lerp(-0.2, 2.7, t), -s * 2.6), { size: [2.6, 2.7], flip: true }); S.sheet({ ...o, m: M.wood }, 5, 5, (s, t) => D.at(lerp(a, b, s), 2.56, 0.02 - t * 2.62), { size: [3.4, 2.6], flip: true }); lit(D, a, b, -0.1, 2.6, 0.12, -2.6) }
    // eaves: a boarded soffit, the gutter's thin edge, tiles above
    const lipL = D.px(1650, 1091, 0.36), lipR = D.px(2180, 909, 0.36), lo = D.px(1960, 1062, 0.02)[1], lip = u => lerp(lipL[1], lipR[1], (u - lipL[0]) / (lipR[0] - lipL[0])), u0 = lipL[0], u1 = 9.2
    S.sheet({ id: newId(), m: M.wood }, 30, 5, (s, t) => { const u = lerp(u0, u1, s), q = [[0.02, lo], [0.04, lo + 0.05], [0.18, lerp(lo, lip(u), 0.62)], [0.33, lip(u) - 0.05], [0.36, lip(u) - 0.02], [0.36, lip(u) + 0.03]][Math.round(t * 5)]; return D.at(u, q[1], q[0]) }, { size: [9, 0.6] })
    S.tube({ id: newId(), m: M.zinc }, Array.from({ length: 16 }, (_, i) => { const u = lerp(u0, u1, i / 15); return D.at(u, lip(u) + 0.02, 0.37) }), 0.014, 5)
    S.sheet({ id: newId(), m: M.tile, soft: true }, 40, 30, (s, t) => { const u = lerp(u0 - 0.05, u1, s), k = (t * 30) % 1; return D.at(u, lip(u) + 0.03 + t * 1.55 + 0.02 * (1 - k), 0.34 - t * 3.9) }, { size: [9, 4.2], flip: false })
    const e0 = D.at(u0, lip(u0), 0.36), e1 = D.at(u1, lip(u1), 0.36), e2 = D.at(u0, lip(u0) + 1.5, -3.4); face(e0, vec.sub(e2, e0), vec.sub(e1, e0), 0.14)
    { const p = [[1648, 1108], [1650, 1130], [1645, 1155], [1640, 1185]].map(p => D.at(...D.px(p[0], p[1], 0.14), 0.14)); S.tube({ id: newId(), m: M.pale }, p, 0.055, 8) }          // its downpipe
    { const l = [[2008, 1030], [2046, 1018], [2050, 1052], [2030, 1062], [2010, 1060]].map(p => D.px(p[0], p[1], 0.12)); S.prism({ id: newId(), m: M.wood }, l, D.at, 0, 0.12) }          // the end of a beam
    { const q = p => D.at(...D.px(p[0], p[1], 0.3), 0.3), i = { id: newId(), m: M.iron }; S.tube(i, [[1916, 1104], [1955, 1102], [2000, 1112], [2052, 1121]].map(q), 0.014, 5); S.tube(i, [[1996, 1110], [2010, 1140], [2030, 1168], [2049, 1190]].map(q), 0.014, 5) }
    // dormers: eaves corner left, peak, eaves corner right, all on the front edge of their roof
    const dormer = (Lp, K, R, wo, post, deep) => {
      const [l, k, r] = [Lp, K, R].map(p => D.px(p[0], p[1], wo)), w1 = wo - 0.34, tile = { id: newId(), m: M.tile, soft: true }, wood = { id: newId(), m: M.wood }, body = { id: newId(), m: M.dark, dark: true }, th = 0.10
      for (const [a, b] of [[l, k], [k, r]]) { const n = 12; S.sheet(tile, 8, n * 2, (s, t) => { const j = t * n, c = (j % 1); return D.at(lerp(a[0], b[0], s), lerp(a[1], b[1], s) + 0.015 * (1 - (s * 8 % 1)) + 0.01 * noise(s * 9 + t * 31, t * 20) + 0.0 * c, lerp(wo, -deep, t)) }, { size: [1.1, deep] }); S.sheet(wood, 1, 6, (s, t) => D.at(lerp(a[0], b[0], s), lerp(a[1], b[1], s) - th, lerp(wo, -deep, t)), { size: [1, deep], flip: true }); S.sheet(tile, 1, 1, (s, t) => D.at(lerp(a[0], b[0], s), lerp(a[1], b[1], s) - th * t, wo), { size: [1, th], flip: true }) }
      for (const [a, s] of [[l, -1], [r, 1]]) S.sheet(tile, 1, 8, (q, t) => D.at(a[0] + s * 0.005, a[1] - q * th, lerp(wo, -deep, t)), { size: [th, deep], flip: s < 0 })
      const f = post.map(p => D.px(p[0], p[1], w1)), [oa, ob, ia, ib, bl, br] = f, eave = v => v[0] < k[0] ? lerp(l[1], k[1], clamp((v[0] - l[0]) / (k[0] - l[0]))) : lerp(k[1], r[1], clamp((v[0] - k[0]) / (r[0] - k[0]))), y = u => eave([u]) - th
      S.wall(body, D, [[oa[0], bl[1]], [ob[0], br[1]], [ob[0], y(ob[0])], [k[0], k[1] - th], [oa[0], y(oa[0])]], [[[ia[0], ib[1]], [ib[0], ib[1]], [ib[0], ia[1]], [ia[0], ia[1]]]], { w: w1, step: 0.18 }); for (const u of [oa[0], ob[0]]) S.sheet(body, 8, 5, (s, t) => D.at(u, lerp(bl[1] - 0.3, y(u), t), w1 - s * (deep + w1)), { size: [deep, 1.6], flip: u === oa[0] })
      const j = 0.10; S.box(wood, D.at, [ia[0] - j, ia[0]], [ib[1] - 0.05, ia[1] + 0.1], [w1, w1 + 0.03], { back: false, step: 0.4 }); S.box(wood, D.at, [ib[0], ib[0] + j], [ib[1] - 0.05, ia[1] + 0.1], [w1, w1 + 0.03], { back: false, step: 0.4 }); S.box(wood, D.at, [ia[0] - j, ib[0] + j], [ia[1], ia[1] + 0.1], [w1, w1 + 0.03], { back: false }); S.reveal(wood, D.at, [[ia[0], ib[1]], [ib[0], ib[1]], [ib[0], ia[1]], [ia[0], ia[1]]], w1 - 0.16, w1)
      S.box({ id: newId(), m: M.hidden, tone: 0.55 }, D.at, [ia[0] - 0.02, ib[0] + 0.02], [ib[1] - 0.02, ia[1] + 0.02], [w1 - 0.8, w1 - 0.78], { back: false, step: 0.4 })
    }
    dormer([1762, 712], [1851, 580], [1922, 640], 0.12, [[1822, 740], [1951, 700], [1848, 762], [1924, 904], [1806, 1040], [1948, 1000]], 3.4)
    dormer([2118, 552], [2214, 398], [2366, 424], 0.22, [[2199, 590], [2372, 520], [2224, 584], [2346, 726], [2199, 800], [2372, 790]], 3.6)
  }

  // ---- B: the right wall with the big window, and what stands before it
  {
    const o = { id: id.stairwall, m: M.pale, pale: true, tone: 1.08, weather: weather(B, { top: 8.4, seed: 2, much: 1.15 }) }, top = 8.43, end = 9.0, r = { id: id.stairwall, m: M.pale }
    const win = [[B.px(3020, 700)[0], 4.10], [3.72, 4.10], [3.72, 6.20], [B.px(3020, 700)[0], 6.21]], dark = [[2915, 2030], [3212, 1946], [3212, 1420], [2915, 1402]].map(p => B.px(...p)); dark[0][1] = dark[1][1] = 0.82; dark[2][1] = dark[3][1] = 2.79
    S.wall(o, B, [B.px(2580, 2100), [end, -0.3], [end, top], B.px(2611, 95)], [win, dark], { step: 0.17, bulge: rough(0.014, 8) }); S.reveal(r, B.at, win, -0.3, 0); S.reveal(r, B.at, dark, -0.25, 0)
    S.sheet(r, 5, 40, (s, t) => { const v = lerp(-0.3, top, t), u = lerp(B.px(2580, 2100)[0], B.px(2611, 95)[0], t); return B.at(u, v, -s * 1.4) }, { size: [1.4, 8.7], flip: true }); lit(B, 0, end, -0.1, top, 0.45); { const q = B.at(0, 0, 0), k = B.at(0, 0, -5); face(q, [0, top, 0], vec.sub(k, q), 0.4) }
    S.sheet({ id: newId(), m: M.wood }, 20, 3, (s, t) => B.at(lerp(-0.15, end + 0.1, s), top + [-0.03, 0.02, 0.06, 0.2][Math.round(t * 3)], [-0.08, 0.3, 0.42, 0.42][Math.round(t * 3)]), { size: [9, 0.6] }); S.sheet({ id: newId(), m: M.zinc, never: true }, 12, 4, (s, t) => B.at(lerp(-0.2, end + 0.1, s), top + 0.2 + t * 2.4, 0.42 - t * 3.6), { size: [9, 4] })
    // the big window: roller box, one leaf with its curtain, the other open inwards
    const [w0, , ] = win[0], w1 = 3.72, room = { id: newId(), m: M.hidden, tone: 0.6 }; S.box({ id: newId(), m: M.wood, dark: true }, B.at, [w0, w1], [5.72, 6.2], [-0.3, -0.10], { back: false, step: 0.4 }); S.box(room, B.at, [w0 - 0.4, w1 + 0.4], [3.9, 6.3], [-1.9, -1.88], { back: false, step: 0.5 }); for (const u of [w0 - 0.02, w1 + 0.02]) S.sheet(room, 3, 4, (s, t) => B.at(u, lerp(4, 6.2, t), -0.3 - s * 1.6), { size: [1.6, 2.2], flip: u > w0 })
    const leaf = { id: newId(), m: M.wood }, a = B.px(3061, 800, -0.2)[0], b = B.px(3257, 800, -0.2)[0], y0 = 4.12, y1 = 5.75; for (const [u, v] of [[[a, a + 0.085], [y0, y1]], [[b - 0.085, b], [y0, y1]], [[a, b], [y0, y0 + 0.08]], [[a, b], [y1 - 0.06, y1]], [[a, b], [B.px(3160, 834, -0.2)[1] - 0.02, B.px(3160, 834, -0.2)[1] + 0.02]], [[a, b], [B.px(3160, 660, -0.2)[1] - 0.02, B.px(3160, 660, -0.2)[1] + 0.02]]]) S.box(leaf, B.at, u, v, [-0.24, -0.2], { step: 0.5 })
    S.sheet({ id: newId(), m: M.cloth, shine: 0.10 }, 18, 6, (s, t) => B.at(lerp(a + 0.05, b - 0.05, s), lerp(y0 + 0.03, 5.60, t), -0.245 + 0.010 * Math.sin(s * 42)), { size: [0.6, 1.5] })
    S.box({ id: leaf.id, m: M.wood }, B.at, [w1 - 0.07, w1], [y0, y1], [-0.6, -0.2], { step: 0.5 })
    { const p = [[3358, 905], [3398, 905], [3440, 860], [3440, 700], [3400, 780], [3372, 850]].map(p => B.px(p[0], p[1], 0.02)); S.sheet({ id: newId(), m: M.cloth }, 8, 6, (s, t) => { const l = mix2(p[0], p[4], t), r = mix2(p[1], p[3], t); return B.at(lerp(l[0], r[0], s), lerp(l[1], r[1], s), 0.03 + 0.03 * Math.sin(s * 9 + t * 2)) }, { size: [0.4, 0.6] }) }
    { const e = [[2982, 1046], [3390, 974]].map(p => B.px(p[0], p[1], 0.15)); S.box({ id: newId(), m: M.stone, pale: true }, B.at, [e[0][0], 4.0], [4.0, 4.11], [-0.28, 0.15], { round: 0.015, step: 0.3 }) }
    { const p = [[3038, 957], [3400, 880]].map(p => B.px(p[0], p[1], 0.03)), k = (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]); S.box({ id: newId(), m: M.iron }, (u, v, w) => B.at(u, p[0][1] + (u - p[0][0]) * k + v, w), [p[0][0], w1], [-0.02, 0.02], [0.025, 0.04]) }
    // the dark opening under the stairs, seen through them
    { const q = { id: newId(), m: M.wood, dark: true, tone: 0.8 }; S.box(q, B.at, [dark[0][0] - 0.12, dark[1][0] + 0.12], [0.72, 2.89], [-0.27, -0.25], { back: false, step: 0.4 }); S.box(q, B.at, [lerp(dark[0][0], dark[1][0], 0.62), lerp(dark[0][0], dark[1][0], 0.7)], [0.82, 2.79], [-0.25, -0.2], { back: false, step: 0.5 }) }
    // pipe, cable, strings
    S.tube({ id: newId(), m: M.iron }, smoothCurve([[2600, 1430], [2600, 1262], [2612, 1236], [2640, 1222], [2720, 1206], [2850, 1194], [2960, 1180]], 4).map(p => B.at(...B.px(p[0], p[1], 0.025), 0.025)), 0.012, 6)
    S.tube({ id: newId(), m: M.iron }, smoothCurve([[3040, 1150], [3100, 1156], [3200, 1180], [3300, 1204], [3400, 1226], [3560, 1262]], 3).map(p => B.at(...B.px(p[0], p[1], 0.03), 0.03)), 0.011, 6)
    for (const l of [[[3006, 942], [2992, 1000], [2986, 1080], [2998, 1150], [3028, 1200]], [[3008, 945], [3000, 1010], [2992, 1090], [3010, 1165], [3040, 1208]], [[3012, 942], [3014, 1000], [3022, 1040]]]) S.tube({ id: newId(), m: M.cloth, stir: 0.012, never: true, tone: 0.9 }, smoothCurve(l, 3).map(p => B.at(...B.px(p[0], p[1], 0.17), 0.17)), 0.004, 4)
  }
  function mix2(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)] }

  // ---- the stairs with landing, rails and roof
  {
    const F = STAIR, wood = m => ({ id: newId(), m: M.paint, ...m }), { rise, run, first, top, n } = STEP, on = (x, y, w = 0) => F.at(...F.px(x, y, w), w)
    const tread = { id: newId(), m: M.wood }, riser = { id: tread.id, m: M.wood, tone: 0.75 }
    for (let k = 1; k <= n; k++) { const v = top - k * rise, u = first + (k - 1) * run; S.box(tread, F.at, [u - run - 0.01, u + 0.02], [v - 0.035, v], [-0.92, -0.03], { round: 0.006, step: 0.3 }); S.box(riser, F.at, [u - 0.025, u - 0.005], [v - rise, v - 0.03], [-0.92, -0.03], { step: 0.45 }) }
    S.box(riser, F.at, [first - run - 0.025, first - run - 0.005], [top - rise, top - 0.03], [-0.92, -0.03], { step: 0.45 })
    const foot = first + (n - 1) * run, slope = rise / run, line = u => top - rise - (u - first) * slope, side = wood(), str = wood()
    S.wall(side, F, [[[F.px(2483, 1600)[0], -0.2], [foot + 0.16, -0.2], [foot + 0.16, line(foot + 0.16) + 0.02], [F.px(2483, 1600)[0], line(F.px(2483, 1600)[0])]]], [], { step: 0.2, w: -0.02 }); S.sheet(side, 3, 8, (s, t) => F.at(F.px(2483, 1600)[0], lerp(-0.2, 2.45, t), -0.02 - s * 0.9), { size: [0.9, 2.6], flip: true })
    S.prism(str, [[2468, 1438], [2790, 1773], [2950, 1948], [3098, 2102], [3150, 2162], [3150, 2230], [3080, 2215], [2900, 1995], [2700, 1778], [2500, 1562], [2470, 1530]].map(p => F.px(p[0], p[1], 0.03)), F.at, -0.03, 0.03, { round: 0.004 }); S.prism(wood(), [[first - 0.3, line(first - 0.3) + 0.12], [first - 0.3, line(first - 0.3) - 0.3], [foot + 0.2, line(foot + 0.2) - 0.3], [foot + 0.2, line(foot + 0.2) + 0.12]], F.at, -0.94, -0.91)
    // rails
    for (const [a, b, h] of [[[2472, 1218], [3110, 1846], 0.105], [[2474, 1322], [3112, 1996], 0.075]]) S.beam(wood(), on(...a, 0.02), on(...b, 0.02), [0.045, h])
    // posts
    for (const [a, b, s] of [[[2197, 868], [2202, 1494], 0.105], [[2451, 790], [2453, 1462], 0.115]]) S.beam(wood({ grain: 'u' }), on(...a), on(...b), [s, s], { up: [F.n[0], 0, F.n[2]], round: 0.006 })
    S.beam(wood(), on(2462, 1450, 0.01), on(2466, 1502, 0.01), [0.075, 0.075], { up: [F.n[0], 0, F.n[2]], round: 0.012 })
    // the landing's front: beam with its knee, two rails, thin bars
    S.prism(wood(), [[2205, 1450], [2475, 1436], [2500, 1560], [2470, 1524], [2432, 1490], [2400, 1481], [2213, 1493]].map(p => F.px(p[0], p[1], 0.04)), F.at, -0.04, 0.04, { round: 0.004 })
    S.beam(wood(), on(2212, 1448, 0.03), on(2440, 1427, 0.03), [0.09, 0.05]); S.beam(wood(), on(2212, 1222, 0.01), on(2438, 1185, 0.01), [0.07, 0.06])
    const bar = { id: newId(), m: M.iron, dark: true }; for (const [x0, x1] of [[2236, 2238], [2262, 2262], [2288, 2289], [2314, 2314], [2343, 2342], [2369, 2368], [2399, 2398], [2424, 2424]]) S.tube(bar, [on(x0, 1218), on(x1, 1440)], 0.0075, 5)
    // the rail at its back, towards the shuttered house's window
    const e0 = on(2208, 1230, -0.04), e1 = D.at(...D.px(2442, 1303, 0.02), 0.02), back = wood({ dark: true }); S.beam(back, e0, e1, [0.05, 0.07]); for (let i = 1; i < 8; i++) { const p = mix(e0, e1, i / 8); S.tube(bar, [p, [p[0], top, p[2]]], 0.008, 5) }
    // its floor
    const fl = LANDING, plank = { id: newId(), m: M.wood }, place = (x, d, h) => [x, h, -d]; S.prism(plank, fl, place, top - 0.045, top, { round: 0.004 }); S.prism({ id: newId(), m: M.wood, never: true, tone: 0.7 }, fl, place, top - 0.16, top - 0.05)
    { const p = [[2222, 1402], [2232, 1400], [2240, 1434], [2234, 1438]].map(p => F.px(p[0], p[1], -0.2)); S.prism({ id: newId(), m: M.paper }, p, F.at, -0.22, -0.2) }
    // the roof over both: seen from below, boards
    const O = curve([[2440, 786], [2600, 938], [2760, 1084], [2850, 1168], [3000, 1292], [3115, 1388], [3242, 1497]].map(p => B.at(...B.px(p[0], p[1], 1.12), 1.12))), I = curve([[2590, 818], [2700, 905], [2830, 1010], [2960, 1110], [3050, 1178], [3150, 1262], [3290, 1370], [3372, 1440]].map(p => B.at(...B.px(p[0], p[1], 0.01), 0.01))), cover = { id: newId(), m: M.board, grain: 'u' }
    S.sheet(cover, 40, 10, (s, t) => mix(O(s), I(s), t), { size: [4.3, 1.1], chart: true, toward: [0, -1, 0] }); { const top = { id: newId(), m: M.zinc, never: true, tone: 0.82, shine: 0.10 }, up = (s, t, h) => add(mix(O(s), I(s), t), [0, h, 0]); S.sheet(top, 40, 8, (s, t) => up(s, t, 0.072 + 0.006 * noise(s * 19, t * 4)), { size: [4.3, 1.1], toward: [0, 1, 0] }); for (let i = 0; i <= 6; i++) S.tube(top, [0, 0.35, 0.7, 1].map(t => up(clamp(i / 6, 0.006, 0.994), t, 0.086)), 0.019, 7, { ends: true }) }          // zinc, its joints rolled over battens
 S.sheet(cover, 30, 1, (s, t) => add(O(s), [0, 0.07 * t, 0]), { size: [4.3, 0.07], toward: B.n })
    { const a = O(0), b = O(1), c = I(0); face(a, vec.sub(c, a), vec.sub(b, a), 0.2) }
    const Lp = [[2118, 860], [2432, 778]].map(p => B.at(...B.px(p[0], p[1], 1.12), 1.12)), hang = { id: newId(), m: M.wood }, d0 = D.at(5.05, Lp[0][1] + 0.1, 0.01), d1 = D.at(8.6, Lp[1][1] + 0.12, 0.01), rim = [Lp[0], Lp[1], I(0), d1, d0]
    { const c = rim.reduce((s, p) => add(s, p, 1 / 5), [0, 0, 0]); for (const [dy, o] of [[-0.02, { ...hang, tone: 0.6 }], [0.16, { id: newId(), m: M.zinc, never: true }]]) { const k = rim.map(p => S.put(add(p, [0, dy, 0]), [0, dy > 0 ? 1 : -1, 0], [p[0], p[2]], o)), m = S.put(add(c, [0, dy, 0]), [0, dy > 0 ? 1 : -1, 0], [c[0], c[2]], o); k.forEach((v, i) => S.tri(m, v, k[(i + 1) % 5])) } face(rim[4], vec.sub(rim[0], rim[4]), vec.sub(rim[3], rim[4]), 0.1) }
    { const a = B.px(2116, 860, 1.14), b = B.px(2434, 780, 1.14); S.prism(wood(), [[a[0], a[1] - 0.075], [b[0], b[1] - 0.065], [b[0], b[1] + 0.065], [a[0], a[1] + 0.075]], B.at, 1.06, 1.14, { round: 0.006 }); S.sheet(hang, 1, 4, (s, t) => add(mix(Lp[0], d0, t), [0, -0.05 + s * 0.2, 0]), { size: [0.2, 2.5] }) }
    S.beam(hang, mix(Lp[0], Lp[1], 0.02).map((v, k) => k === 1 ? v - 0.12 : v), mix(Lp[0], Lp[1], 0.98).map((v, k) => k === 1 ? v - 0.12 : v), [0.1, 0.12])
    // gutter end and downpipe at the foot, and the newel behind it
    const pipe = { id: newId(), m: M.zinc }; S.tube(pipe, smoothCurve([[3222, 1524], [3190, 1580], [3150, 1645], [3126, 1688], [3124, 1720], [3123, 1900], [3122, 2050]], 3).map(p => on(p[0], p[1], 0.14)), 0.036, 10); S.tube(pipe, [[3122, 2036], [3122, 2042], [3122, 2070], [3122, 2076], [3121, 2214]].map(p => on(p[0], p[1], 0.14)), [0.05, 0.062, 0.062, 0.05, 0.052], 10); S.tube(pipe, smoothCurve([[3205, 1494], [3212, 1508], [3226, 1513], [3240, 1506], [3246, 1494]], 3).map(p => on(p[0], p[1], 0.16)), 0.045, 8, { ends: true })
    S.beam({ id: newId(), m: M.wood }, on(3150, 1700, 0), on(3152, 2214, 0), [0.09, 0.09], { up: [F.n[0], 0, F.n[2]], round: 0.008 })
    // the dark bench and boxes before the stairs' side, behind the car
    const k = { id: newId(), m: M.wood, dark: true }, u0 = F.px(2428, 1800, 0.5)[0], u1 = F.px(2812, 1800, 0.5)[0], h = F.px(2620, 1779, 0.5)[1]; S.box(k, F.at, [u0, u1], [h - 0.06, h], [0.06, 0.5], { round: 0.006, step: 0.3 }); S.box(k, F.at, [u0 + 0.05, u1 - 0.12], [-0.15, h - 0.06], [0.08, 0.46], { step: 0.3 }); const u2 = F.px(2905, 1900, 0.42)[0], h2 = F.px(2850, 1882, 0.42)[1]; S.box({ id: newId(), m: M.wood, dark: true }, F.at, [u1 - 0.1, u2], [-0.15, h2], [0.08, 0.42], { round: 0.006, step: 0.3 })
    { const l = [[2742, 1828], [2764, 1850], [2842, 1852], [2790, 1880], [2776, 1880]].map(p => F.px(p[0], p[1], 0.52)); S.prism({ id: newId(), m: M.wood }, l, F.at, 0.5, 0.52) }
  }

  // ---- the houses behind
  {
    const L = new Wall(at(100, 300, 27)[0], 27, 1, 0.33), l = p => L.px(...p); S.wall({ id: newId(), m: M.dark, weather: weather(L, { top: 22, seed: 12, foot: 0, much: 1.5 }) }, L, [[-26, 3], [l([585, 470])[0], 3], l([585, 470]), l([580, 335]), l([535, 55]), [-26, l([440, -90])[1] + 9]], [], { step: 0.6, chart: 0.3 }); S.prism({ id: newId(), m: M.zinc }, [[484, 112], [552, 158], [524, 198]].map(l), L.at, -2, -0.4); S.sheet({ id: newId(), m: M.dark, never: true }, 4, 8, (s, t) => { const a = L.at(l([585, 470])[0], 3, 0), b = L.at(...l([535, 55]), 0); return add(mix(a, b, t), [s * 1.5, 0, -s * 8]) }, { size: [8, 8] })
    const F = new Wall(at(700, 440, 52)[0], 52, 1, 0.1), f = p => F.px(...p); S.prism({ id: newId(), m: M.front }, [[575, 600], [578, 396], [700, 408], [846, 426], [846, 600]].map(f), F.at, -4, 0)
    const R = B.shift(0, 0), r = new Wall(at(2530, 400, 33)[0], 33, R.dx, R.dd), q = p => r.px(...p), hole = [[2566, 540], [2640, 505], [2640, 450], [2566, 486]].map(q); S.wall({ id: newId(), m: M.brick }, r, [[q([2440, 700])[0], 6], [q([2700, 700])[0] + 9, 6], [q([2700, 700])[0] + 9, q([2600, 286])[1]], [q([2440, 700])[0], q([2460, 352])[1]]], [hole], { step: 0.6, chart: 0.3 }); S.reveal({ id: newId(), m: M.pale }, r.at, hole, -0.25, 0.04); S.box({ id: newId(), m: M.glass }, r.at, [hole[0][0], hole[1][0]], [hole[0][1] - 0.3, hole[3][1] + 0.5], [-0.27, -0.25], { back: false })
    const c = [[2440, 360], [2620, 270]].map(q); S.box({ id: newId(), m: M.pale }, r.at, [c[0][0], c[1][0] + 9], [q([2530, 322])[1] - 0.12, q([2530, 322])[1] + 0.25], [-0.4, 0.14])
  }
  return { id, roof, P2 }
}
