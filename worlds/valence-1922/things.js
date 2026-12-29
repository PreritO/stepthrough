// What stands and lies in the yard, each where the photo has it.
import { A, at, ground, lerp, onGround } from './measure.js'
import { newId, vec } from './shape.js'
import { M } from './stuff.js'
import { buildCar } from './car.js'
import { cycle } from './cycles.js'
import { lights, own, rail } from './parts.js'
import { solid } from './solids.js'

const { add, sub, unit, mix } = vec, xd = p => [p[0], -p[2]]
const flatWay = (a, b) => unit([b[0] - a[0], 0, b[2] - a[2]])
const foot = (C, l0, l1, s0, s1) => [[l0, s0], [l1, s0], [l1, s1], [l0, s1]].map(([l, s]) => xd(C.place(l, 0, s)))

export function buildThings(S) {
  buildCar(S)
  const line = (o, pts, r, n = 6, k = pts.length * 4, more = { ends: true }) => { const c = rail(pts); S.tube(o, Array.from({ length: k }, (_, i) => c(i / (k - 1))), r, n, more) }
  const iron = (id, more = {}) => ({ id, m: M.iron, shine: 0.08, ...more })

  // ---- the motorcycle in front: on its stand, leaning to the left, bars turned
  {
    const p0 = onGround(732, 2297), p1 = onGround(890, 2366), f = flatWay(p0, p1), left = [-f[2], 0, f[0]], side = left[0] < 0 ? left : left.map(v => -v), k = 0.27, C = own(p0, sub(p1, p0), side.map((v, i) => v * Math.cos(k) - (i === 1 ? Math.sin(k) : 0))), base = Math.hypot(...sub(p1, p0))
    const b = cycle(S, C, { base, steer: 0.10, camber: 1.15, R: 0.365, pale: true, tread: 30, bag: true, bars: false }), Z = 6.42, px = (x, y, d) => at(x, y, d), stem = b.front(-0.255, 0.66, 0)
    const thin = more => iron(b.id.bars, { never: true, tone: 0.85, ...more })          // from close by, a thin rod's few pixels are mostly the ground behind it
    line(thin({ shine: 0.35 }), [stem, px(925, 1868, 6.44), px(890, 1862, 6.46), px(858, 1877, 6.5), px(832, 1904, 6.55), px(800, 1930, 6.58), px(760, 1943, 6.6), px(706, 1956, 6.6)], 0.0115, 7); line(thin({ shine: 0.35 }), [stem, px(935, 1856, 6.43), px(962, 1842, 6.42)], 0.0115, 7)
    const horn = { id: newId(), m: M.zinc, shine: 0.25 }, h = [[745, 1857, 0.037], [752, 1858, 0.027], [770, 1862, 0.016], [800, 1861, 0.010], [850, 1859, 0.010], [876, 1856, 0.015], [892, 1853, 0.028], [908, 1851, 0.031], [920, 1848, 0.024], [928, 1846, 0.014]], c = rail(h.map(([x, y]) => px(x, y, Z))), r = rail(h.map(v => [v[2]])); S.tube(horn, Array.from({ length: 30 }, (_, i) => c(i / 29)), Array.from({ length: 30 }, (_, i) => r(i / 29)[0]), 12, { ends: true }); S.tube(horn, [px(926, 1846, Z), px(962, 1841, Z), px(980, 1840, Z)], 0.014, 8, { ends: true }); S.spin({ id: horn.id, m: M.rubber }, (a, d, e) => add(px(925, 1826, Z + 0.05), [a, d, e]), [[0, -0.027], [0.018, -0.02], [0.026, 0], [0.018, 0.02], [0, 0.027]], 12)
    // number plate over the mudguard
    { const q = [[866, 1975], [993, 1975], [991, 2008], [867, 2011]].map(p => px(...p, 6.05)), n = unit([0.15, 0, 1]); S.prism({ id: newId(), m: M.enamel }, [[0, 0], [1, 0], [1, 1], [0, 1]], (u, v, w) => add(mix(mix(q[3], q[2], u), mix(q[0], q[1], u), v), n, w), -0.004, 0); S.tube(iron(b.id.guard2), [px(885, 2023, 6.08), px(968, 2021, 6.08)], 0.007, 6, { ends: true }) }
    // brake lever and cables at the left grip, stand
    line(thin({ shine: 0.25 }), [[718, 1950], [700, 1965], [688, 1985], [685, 2010], [688, 2034]].map(p => px(...p, 6.6)), 0.007); line({ id: b.id.bars, m: M.zinc }, [[704, 1960], [722, 1976], [744, 1994]].map(p => px(...p, 6.55)), 0.022, 8); for (const l of [[[715, 1946], [728, 1918], [752, 1906], [780, 1913], [800, 1928]], [[688, 1958], [680, 1935], [692, 1918], [720, 1915], [775, 1935]]]) line(thin({ tone: 0.5 }), l.map(p => px(...p, 6.6)), 0.0045, 5)
    line(iron(b.id.frame), [[797, 2100], [796, 2200], [793, 2290], [792, 2376]].map((p, i) => i === 3 ? add(onGround(...p), [0, 0.01, 0]) : px(...p, 6.72)), 0.013, 6)
    solid(foot(C, -0.42, base + 0.42, -0.22, 0.24), 0.42)
  }

  // ---- the one behind it, before the garage door
  {
    const p0 = onGround(1203, 2134), f = unit([-0.50, 0, 0.866]), C = own(p0, f, [0.866, 0, 0.5]), b = cycle(S, C, { base: 1.36, high: 1.03, steer: 0.10, R: 0.375, rack: true, bars: false }), o = iron(b.id.bars, { shine: 0.35, never: true, tone: 0.85 })
    line(o, [[968, 1880], [980, 1838], [990, 1800], [1004, 1790], [1026, 1793], [1052, 1806], [1074, 1820]].map(p => at(...p, 8.62)), 0.012, 7); line({ id: b.id.bars, m: M.rubber }, [[1040, 1800], [1074, 1820]].map(p => at(...p, 8.60)), 0.018, 8, 4); line(o, [[968, 1880], [950, 1850], [935, 1815], [920, 1800]].map((p, i) => at(...p, 8.62 + i * 0.1)), 0.012, 7)
    solid(foot(C, -0.45, 1.8, -0.25, 0.25), 0.20)
    // casings seen in the photo between its wheels
    for (const [x, y, r, d] of [[1070, 2052, 0.098, 8.95], [1122, 2050, 0.078, 9.1]]) { const c = own(at(x, y, d), [0.6, 0, 0.8], [0.8, 0, -0.6]); S.spin(iron(b.id.engine), (p, q, k) => c.place(k, q, p), [[r, -0.05], [r, 0.03], [r * 0.9, 0.045], [r * 0.82, 0.035], [r * 0.45, 0.03], [r * 0.4, 0.045], [0, 0.05]], 22) }
  }

  // ---- the bench at the left with a white chest before it, a stone slab leaning below
  {
    const w = 1.05, q = (x, y, k = w) => A.px(x, y, k), white = { id: newId(), m: M.white, shine: 0.04 }, u0 = q(0, 1950)[0] - 0.75, tl = q(262, 1886), bl = q(245, 2033), top = lerp(tl[1], q(0, 1883)[1], 0.5), low = bl[1]
    S.prism(white, [[u0, low], [bl[0], low], [tl[0], top], [u0, top]], A.at, w - 0.42, w, { round: 0.006, step: 0.25, front: false }); S.wall({ ...white, shine: 0 }, A, [[u0, low], [bl[0], low], [tl[0], top], [u0, top]], [], { w, step: 0.15, chart: 0.06 }); { const l = [[262, 1888], [272, 1960], [253, 2072], [243, 2030]].map(p => q(...p, w - 0.03)); S.prism({ id: white.id, m: M.white }, l, A.at, w - 0.4, w - 0.03) }
    const dark = { id: newId(), m: M.wood }, t0 = q(225, 1882, 0.75), t1 = q(402, 1882, 0.75); S.box(dark, A.at, [u0, t1[0]], [t0[1] - 0.05, t0[1] + 0.01], [0.10, 0.78], { round: 0.006, step: 0.35 }); const post = (x, y0, y1, k, s = 0.08) => { const a = q(x, y0, k), b = q(x, y1, k); S.box({ id: newId(), m: M.wood, grain: 'v' }, A.at, [a[0] - s / 2, a[0] + s / 2], [Math.max(-0.05, b[1]), a[1]], [k - s, k], { round: 0.006, step: 0.4 }) }; post(413, 1862, 2140, 0.80); post(320, 1897, 2150, 0.55); S.box(dark, A.at, [u0 + 0.1, u0 + 0.18], [-0.05, t0[1] - 0.05], [0.1, 0.7], { step: 0.4 }); S.box(dark, A.at, [u0 + 0.1, t1[0]], [0.42, 0.50], [0.45, 0.52], { step: 0.4 })
    { const a = q(0, 2090, 1.12), b = q(322, 2078, 1.12); S.prism({ id: newId(), m: M.base }, [[u0 - 0.2, -0.08], [b[0], -0.08], [b[0], b[1]], [u0 - 0.2, a[1]]], A.at, 0.86, 1.12, { round: 0.02, step: 0.2 }) }
    const lump = { id: newId(), m: M.iron, tone: 0.8 }, k = 0.55, y0 = t0[1] + 0.01; { const a = q(155, 1850, k), c = q(210, 1830, k); S.spin(lump, (x, y, h) => A.at(a[0] + x, y0 + h, k + y), [[0.10, 0], [0.115, 0.05], [0.10, 0.10], [0.05, 0.125], [0.03, 0.15], [0, 0.155]], 16); S.box(lump, A.at, [c[0] - 0.04, c[0] + 0.045], [y0, y0 + 0.19], [k - 0.08, k + 0.02], { round: 0.006 }); line(lump, [[80, 1884], [92, 1850], [108, 1832], [122, 1823]].map(p => A.at(...q(...p, k), k)), 0.02) }
    lights(A.at(u0, 0.4, w), sub(A.at(tl[0], 0.4, w), A.at(u0, 0.4, w)), [0, 0.5, 0], 0.65, A.n)
    solid([A.at(u0 - 0.3, 0, 0), A.at(q(330, 2100, 1.12)[0], 0, 0), A.at(q(330, 2100, 1.12)[0], 0, 1.12), A.at(u0 - 0.3, 0, 1.12)].map(xd), 0.45); solid([A.at(t1[0] - 0.3, 0, 0), A.at(t1[0] + 0.02, 0, 0), A.at(t1[0] + 0.02, 0, 0.8), A.at(t1[0] - 0.3, 0, 0.8)].map(xd), 0.4)
  }

  // ---- in the garage's mouth
  {
    const w = 0.97, white = { id: newId(), m: M.white }, bl = A.px(1491, 2127, w), br = A.px(1579, 2117, w), tl = A.px(1485, 2000, w), y = ground(-0.77, -10.1) - 0.004, top = tl[1]; S.box(white, A.at, [bl[0], br[0]], [y, top], [w - 0.60, w], { round: 0.006, step: 0.12 }); for (const v of [[y + 0.005, y + 0.055], [top - 0.05, top]]) S.box(white, A.at, [bl[0] - 0.006, br[0] + 0.006], v, [w - 0.606, w + 0.006], { round: 0.003 })
    // its left side was seen at some 15 degrees only: the few pixels there would be drawn out into streaks
    { const o = { m: M.white, never: true }; S.box(o, A.at, [bl[0] - 0.007, bl[0] + 0.002], [y, top + 0.001], [w - 0.606, w + 0.004], { step: 0.12 }); for (const v of [[y + 0.005, y + 0.055], [top - 0.05, top + 0.001]]) S.box(o, A.at, [bl[0] - 0.013, bl[0]], v, [w - 0.606, w + 0.005], { round: 0.002, step: 0.2 }) }
    const tool = iron(newId()); line(tool, [[1455, 1972], [1480, 1970], [1520, 1968], [1548, 1970]].map(p => at(...p, 10.45)), 0.012); line(tool, [[1500, 1984], [1530, 1984], [1562, 1980]].map(p => at(...p, 10.2)), 0.017); solid([[bl[0], w], [br[0], w], [br[0], w - 0.47], [bl[0], w - 0.47]].map(([u, k]) => xd(A.at(u, 0, k))), 0.18)
    { const k = 0.42, a = A.px(1536, 1990, k), b = A.px(1640, 1972, k); S.box({ id: newId(), m: M.enamel, shine: 0.08 }, A.at, [a[0], b[0]], [0, b[1]], [k - 0.26, k], { round: 0.006, step: 0.2 }) } { const k = 0.70, a = A.px(1594, 2050, k), b = A.px(1668, 2050, k), t = A.px(1625, 1987, k)[1]; S.box({ id: newId(), m: M.wood, tone: 0.8 }, A.at, [a[0], b[0]], [-0.02, t], [k - 0.3, k], { round: 0.006, step: 0.2 }); solid([[a[0], k], [b[0], k], [b[0], k - 0.6], [a[0] - 0.2, k - 0.6]].map(([u, c]) => xd(A.at(u, 0, c))), 0.4) }
    // a frame on its stand further in, the block with the vice. In there it is dark: what the photo doesn't show of them is held down (tone)
    const f = iron(newId(), { tone: 0.5 }), k = -0.55, on = (x, y, c = k) => A.at(...A.px(x, y, c), c); S.beam({ id: f.id, m: M.wood }, on(1445, 1886), on(1634, 1868), [0.07, 0.055]); S.beam({ id: f.id, m: M.wood }, on(1445, 1886, k - 0.6), on(1634, 1868, k - 0.6), [0.07, 0.055]); line(f, [[1443, 1880], [1449, 1905], [1455, 1936]].map(p => on(...p)), 0.02); line(f, [[1650, 1870], [1660, 1893], [1666, 1916]].map(p => on(...p)), 0.02); S.tube(f, [on(1425, 1937), on(1662, 1921)], 0.011, 6, { ends: true }); S.box(f, A.at, [A.px(1460, 1950, k)[0], A.px(1650, 1950, k)[0]], [0.62, 0.72], [k - 0.6, k - 0.1], { step: 0.3 }); for (const x of [1462, 1648]) for (const c of [k - 0.05, k - 0.55]) S.beam({ id: f.id, m: M.wood }, A.at(A.px(x, 1950, k)[0], -0.02, c), A.at(A.px(x, 1950, k)[0], 0.80, c), [0.07, 0.07])
    const c = 0.02, a = A.px(1308, 2050, c), b = A.px(1452, 2050, c); S.box({ id: newId(), m: M.wood }, A.at, [a[0], b[0]], [-0.03, a[1]], [c - 0.4, c], { round: 0.008, step: 0.2 }); const v = iron(newId()), m = A.px(1366, 2010, c); S.prism(v, [[m[0] - 0.09, a[1]], [m[0] + 0.09, a[1]], [m[0] + 0.045, a[1] + 0.14], [m[0] + 0.05, a[1] + 0.24], [m[0] - 0.05, a[1] + 0.24], [m[0] - 0.045, a[1] + 0.14]], A.at, c - 0.24, c - 0.12, { round: 0.01 }); S.box(v, A.at, [m[0] - 0.05, m[0] + 0.05], [a[1] + 0.20, a[1] + 0.30], [c - 0.30, c - 0.05], { round: 0.01 }); line(v, [[1330, 1964], [1368, 1962]].map(p => on(...p, c)), 0.010)
    { const l = A.px(1435, 1950, k)[0], r = A.px(1655, 1950, k)[0]; solid([[l, k + 0.05], [r, k + 0.05], [r, k - 0.65], [l, k - 0.65]].map(([u, q]) => xd(A.at(u, 0, q))), 0.2) }          // the frame only: one steps over the low block, or the garage's mouth is shut from the left
    // leaf spring, a dark bar, thin wire on the ground
    const g = (l, r, o, h = r * 0.7) => line(o, l.map(p => { const q = onGround(...p); return [q[0], q[1] + h, q[2]] }), r); g([[1262, 2078], [1285, 2095], [1310, 2115], [1345, 2130], [1385, 2137]], 0.022, iron(newId(), { shine: 0.2 })); g([[1254, 2104], [1290, 2122], [1332, 2138]], 0.028, { id: newId(), m: M.wood }); g([[1250, 2127], [1330, 2126], [1400, 2122], [1470, 2108]], 0.003, iron(newId()))
  }

  // ---- a flywheel with its engine's lower half, a rope, a wedge
  {
    const c = onGround(1722, 2318), n = unit([0.60, -0.03, 0.80]), C = own([c[0], c[1] + 0.205, c[2]], n, [0.80, 0, -0.60]), id = newId(), o = iron(id, { shine: 0.14 }), pl = (a, b, h) => C.place(h, b, a); S.spin(o, pl, [[0.13, -0.085], [0.205, -0.08], [0.207, -0.076], [0.207, -0.004], [0.202, 0.002], [0.178, 0.003], [0.172, -0.008], [0.062, -0.010], [0.056, 0.012], [0.040, 0.022], [0.034, 0.022], [0.030, 0.008], [0, 0.006]], 44); for (let i = 0; i < 8; i++) { const a = (i + 0.35) / 8 * Math.PI * 2, r = i % 2 ? 0.026 : 0.019; S.spin({ id, m: M.hidden, tone: 0.4 }, (x, y, h) => pl(0.12 * Math.cos(a) + x, 0.12 * Math.sin(a) + y, h), [[r, -0.0095], [r - 0.004, -0.0086], [0, -0.0086]], 14); S.spin(o, (x, y, h) => pl(0.12 * Math.cos(a) + x, 0.12 * Math.sin(a) + y, h), [[r + 0.005, -0.0095], [r + 0.003, -0.006], [r, -0.008]], 14) }
    const id2 = newId(), z = { id: id2, m: M.zinc, shine: 0.12 }, d = iron(id2); S.spin(d, pl, [[0.06, -0.30], [0.12, -0.28], [0.15, -0.22], [0.155, -0.12], [0.13, -0.085]], 18); const arm = (p, q, r, e) => { const a = at(...p), b = at(...q); S.tube(z, [a, mix(a, b, 0.5), b], [r, (r + e) / 2, e], 8, { ends: true }) }
    arm([1562, 2222, 7.12], [1650, 2204, 7.10], 0.022, 0.034); arm([1606, 2240, 7.02], [1665, 2224, 7.05], 0.022, 0.032); arm([1564, 2208, 7.35], [1640, 2180, 7.28], 0.016, 0.026); S.box(z, own(at(1698, 2152, 7.24), [0.75, 0.3, -0.1], [0.2, 0, 1]).place, [-0.06, 0.06], [-0.018, 0.018], [-0.05, 0.05], { round: 0.008 }); arm([1730, 2160, 7.2], [1760, 2150, 7.2], 0.012, 0.014)
    for (const [x, y, q] of [[1605, 2180, 7.3], [1630, 2176, 7.28], [1650, 2168, 7.26], [1668, 2160, 7.24], [1640, 2196, 7.18]]) { const p = at(x, y, q); S.spin(d, (a, b, h) => add(p, [a, h, b]), [[0.028, -0.05], [0.028, 0.012], [0.018, 0.02], [0, 0.022]], 10) } S.tube(d, [at(1650, 2230, 7.1), at(1625, 2282, 7.05)], [0.05, 0.07], 10, { ends: true })
    solid([[c[0] - 0.42, -c[2] - 0.15], [c[0] + 0.2, -c[2] - 0.2], [c[0] + 0.2, -c[2] + 0.25], [c[0] - 0.42, -c[2] + 0.4]], 0.38)
    const rope = { id: newId(), m: M.cloth, tone: 0.45 }, lay = (l, h = 0.012) => line(rope, l.map((p, i) => { const q = onGround(p[0], p[1]); return [q[0], q[1] + (p[2] ?? h), q[2]] }), 0.0145, 7, l.length * 6); lay([[1620, 2284], [1580, 2286], [1540, 2286], [1512, 2279], [1490, 2275], [1465, 2276], [1448, 2280], [1428, 2284, 0.02], [1440, 2288, 0.03], [1462, 2290, 0.03], [1478, 2296], [1478, 2306], [1462, 2312], [1435, 2313], [1408, 2310], [1404, 2304], [1425, 2300], [1450, 2297, 0.03]]); lay([[1625, 2293], [1580, 2295], [1545, 2295], [1520, 2288], [1498, 2282, 0.02], [1478, 2284]])
    const wedge = [[1483, 2465], [1525, 2464], [1537, 2403], [1490, 2404]].map(p => onGround(...p)), up = [0.046, 0.046, 0.014, 0.014], t = wedge.map((p, i) => [p[0], p[1] + up[i], p[2]]), wo = { id: newId(), m: M.wood }; S.sheet(wo, 6, 6, (u, v) => mix(mix(t[0], t[1], u), mix(t[3], t[2], u), v), { toward: [0, 1, 0], size: [0.11, 0.2] }); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) S.sheet(wo, 3, 1, (u, v) => mix(mix(wedge[i], wedge[j], u), mix(t[i], t[j], u), v), { size: [0.15, 0.04] })
    line(iron(newId()), [[1483, 2432], [1468, 2418], [1455, 2402], [1450, 2392], [1455, 2384], [1449, 2386], [1443, 2399]].map(p => add(onGround(...p), [0, 0.006, 0])), 0.0035, 5)
  }

  // ---- veils: where a thing's picture is wider than the thing, the mask is told so, and neither the ground nor the wall behind keeps a print of it. An outline as two edges, [x, y]
  const veil = (l, r) => { const o = { id: newId(), m: M.none, ghost: true }, a = rail(l, 1), b = rail(r, 1); S.sheet(o, 24, 8, (u, v) => { const p = a(u), q = b(u), x = lerp(p[0], q[0], v), y = lerp(p[1], q[1], v), g = onGround(x, Math.max(1800, y)), [wu, wv] = A.px(x, y, 0.42), w = A.at(wu, wv, 0.42), d = Math.min(y > 1800 ? -g[2] : 99, -w[2]); return at(x, y, d - 0.035) }) }
  veil([[655, 1905], [640, 2000], [598, 2060], [604, 2150], [632, 2235], [690, 2292], [760, 2306], [845, 2372]], [[1000, 1835], [1000, 1990], [965, 2060], [962, 2150], [962, 2230], [950, 2300], [940, 2350], [925, 2374]])
  veil([[925, 1870], [925, 1960], [930, 2060], [935, 2130], [1140, 2190]], [[1276, 1890], [1282, 1960], [1280, 2060], [1270, 2130], [1240, 2196]])
  veil([[1590, 2150], [1540, 2200], [1545, 2250], [1600, 2310], [1680, 2350]], [[1760, 2130], [1800, 2200], [1805, 2260], [1790, 2320], [1720, 2350]])          // the flywheel and its engine
  veil([[1650, 2090], [1660, 2160], [1690, 2200], [1740, 2215]], [[1800, 2090], [2100, 2150], [2300, 2200], [2360, 2290]])          // under the car, between its wheels
  veil([[2948, 2204], [2958, 2230], [2985, 2264]], [[3335, 2204], [3310, 2236], [3262, 2264]])          // the ground at the downpipe's foot
}
