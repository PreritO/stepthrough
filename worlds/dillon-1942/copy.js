// Shops the photo doesn't show, made from pieces of the ones it does. Each has simple shapes of its own, wall with sunk windows,
// profiled cornice, posts, base, and every corner of them knows the place on the real wall whose picture it wears (see COPY in plate.js).
// Pieces are given in photo pixels. A piece with lettering is never used; the others may be mirrored.
import * as THREE from 'three'
import { FX, FZ, hit, hitPlane } from './measure.js'
import { doorway } from './ground.js'
import { lumpOf } from './far.js'
import { showcase } from './rooms.js'
import { Pile } from './fold.js'

// the planes the pictures are taken from lie a little in front of the real walls, so that nothing of the wall itself counts as hiding them
const OUT = 0.35
const c0 = new THREE.Vector3(hit(1920, 2000, 'z', FZ).x, 0, FZ), c1 = new THREE.Vector3(FX, 0, hit(2245, 2000, 'x', FX).z), along = c1.clone().sub(c0).normalize(), cn = new THREE.Vector3(-along.z, 0, along.x)
const cp = c0.clone().addScaledVector(cn, 0.2)
const PLANES = {
  left: { of: (x, y) => { const p = hit(x, y, 'z', FZ + OUT); return [p.x, p.y] }, at: (u, v) => new THREE.Vector3(u, v, FZ + OUT) },
  right: { of: (x, y) => { const p = hit(x, y, 'x', FX + OUT); return [-p.z, p.y] }, at: (u, v) => new THREE.Vector3(FX + OUT, v, -u) },
  cut: { of: (x, y) => { const p = hitPlane(x, y, cp, cn); return [p.clone().sub(cp).dot(along), p.y] }, at: (u, v) => cp.clone().addScaledVector(along, u).setY(v) }
}
// a piece: left, right, top, bottom in pixels; heights are read at pixel column m
const piece = (on, x0, x1, top, bottom, m = (x0 + x1) / 2, lit = 1) => { const { of, at } = PLANES[on]; return { at, u0: of(x0, top)[0], u1: of(x1, top)[0], v0: of(m, bottom)[1], v1: of(m, top)[1], lit } }

// upper storeys: cuts between bays, windows [outer edge, glass from, glass to] or, seen from the other side, [glass from, glass to, outer edge]
const UPPER = {
  red: { on: 'left', cuts: [622, 763, 903, 1043, 1203, 1400, 1632, 1862], holes: [[640, 655, 725], [787, 802, 875], [912, 927, 1003], [1085, 1099, 1178], [1247, 1266, 1354], [1474, 1489, 1581], [1708, 1725, 1824]], first: 2,
    low: [1824, 1848], sill: [1824, 1787], head: [1824, 1449], arch: [1780, 1390], high: [1795, 1272], band: [1824, 1806], colour: [0.40, 0.18, 0.11] },
  pale: { on: 'right', cuts: [2275, 2385, 2474, 2550, 2645, 2730, 2793, 2858, 2912, 2965], holes: [[2299, 2335, 2348], [2421, 2453, 2467], [2483, 2514, 2527], [2583, 2611, 2622], [2676, 2700, 2713], [2749, 2772, 2783], [2816, 2838, 2849], [2879, 2900, 2910], [2924, 2942, 2952]], first: 0,
    low: [2300, 1858], sill: [2299, 1805], head: [2299, 1473], arch: [2320, 1422], high: [2700, 1456], band: [2299, 1824], colour: [0.50, 0.27, 0.17] },
  dark: { on: 'left', cuts: [279, 455], holes: [[306, 321, 370]], first: 0, single: true,
    low: [340, 2092], sill: [340, 2014], head: [340, 1797], arch: [340, 1764], high: [353, 1578], band: [340, 2024], colour: [0.19, 0.08, 0.05] }
}
const SASHES = [[0.25, 0.23, 0.09], [0.60, 0.55, 0.42], [0.060, 0.034, 0.030], [0.085, 0.115, 0.080], [0.50, 0.46, 0.37]]          // the photo's olive, cream, brown, and two like them
// cornices: a stretch from the middle of one bay to the middle of another, so that mirrored lengths join; its profile, bottom to top, as
// [metres out, height, height in the picture]; its brackets
const CORNICE = {
  brown: { at: piece('left', 1352, 1795, 1113, 1289, 1600), profile: [[0.05, 0, 0.01], [0.12, 0.04, 0.04], [0.12, 0.1, 0.1], [0.07, 0.12, 0.12], [0.07, 0.42, 0.42], [0.46, 0.48, 0.56], [0.54, 0.5, 0.58], [0.6, 0.67, 0.69], [0.12, 0.69, 0.71], [0.12, 1, 0.98], [-0.3, 1, 0.95]], brackets: [[1467, 1499], [1685, 1717]], colour: [0.10, 0.045, 0.05] },
  grey: { at: piece('left', 1053, 1190, 1176, 1338, 1120), profile: [[0.05, 0, 0.01], [0.12, 0.05, 0.05], [0.07, 0.09, 0.1], [0.07, 0.37, 0.37], [0.42, 0.46, 0.57], [0.5, 0.48, 0.6], [0.56, 0.72, 0.77], [0.12, 0.74, 0.79], [0.12, 1, 0.98], [-0.3, 1, 0.95]], brackets: [[1053, 1069]], colour: [0.35, 0.33, 0.30] },
  stone: { at: piece('left', 210, 496, 1475, 1574, 353), profile: [[0.05, 0, 0.01], [0.1, 0.06, 0.08], [0.1, 0.18, 0.2], [0.06, 0.2, 0.24], [0.06, 0.45, 0.46], [0.42, 0.56, 0.62], [0.5, 0.58, 0.65], [0.56, 0.97, 0.97], [-0.3, 1, 0.94]], brackets: [[228, 262], [300, 330], [374, 404], [448, 478]], colour: [0.42, 0.30, 0.19] },
  russet: { at: piece('right', 2622, 2782, 1293, 1454, 2700), profile: [[0.05, 0, 0.01], [0.12, 0.05, 0.05], [0.07, 0.12, 0.12], [0.07, 0.36, 0.34], [0.46, 0.44, 0.64], [0.54, 0.46, 0.67], [0.6, 0.72, 0.8], [0.12, 0.74, 0.82], [0.12, 1, 0.98], [-0.3, 1, 0.95]], brackets: [[2654, 2686], [2734, 2762]], colour: [0.12, 0.05, 0.05] }
}
const LEDGE = [[0.02, 0, 0], [0.07, 0.03, 0.02], [0.07, 0.2, 0.2], [0.18, 0.24, 0.24], [0.2, 0.36, 0.36], [0.1, 0.4, 0.4], [0.1, 0.66, 0.66], [0.24, 0.7, 0.7], [0.3, 0.96, 0.96], [0, 1, 0.98]]
const plain = { red: piece('left', 1225, 1735, 1300, 1392, 1700)          /* further right the turret's shadow lies on it, and came out as a row of dark half-moons */, pale: piece('right', 2400, 2560, 1375, 1445, 2480), dark: piece('left', 279, 455, 1650, 1752, 367) }
const PART = {
  creamPost: piece('left', 1016, 1040, 1968, 2532), creamBand: piece('left', 1056, 1198, 1898, 1968, 1125), creamBase: piece('left', 638, 784, 2462, 2534), creamRail: piece('left', 642, 780, 2207, 2221), creamJamb: piece('left', 1121, 1130, 2230, 2460),
  prism: piece('left', 1049, 1199, 1984, 2080), lights: piece('left', 641, 784, 2137, 2203), lights2: piece('left', 1046, 1198, 2130, 2200), screen: piece('left', 1041, 1109, 2308, 2538), top: piece('left', 1051, 1108, 2224, 2296),
  brownPost: piece('left', 1634, 1650, 1962, 2128), brownBand: piece('left', 1270, 1830, 1866, 1952, 1550), brownRail: piece('left', 1666, 1764, 2131, 2143), brownBase: piece('right', 2258, 2382, 2492, 2550),
  louvre: piece('left', 1410, 1512, 1964, 2128), pane1: piece('left', 1532, 1630, 1960, 2126), pane2: piece('left', 1660, 1768, 1956, 2126), pane3: piece('left', 1790, 1886, 1952, 2124), pane4: piece('right', 2404, 2455, 1987, 2152), pane5: piece('right', 2540, 2584, 2005, 2164),
  mustardLights: piece('left', 283, 478, 2156, 2248, 380), mustardPost: piece('left', 126, 156, 2256, 2344), spandrel: piece('left', 279, 455, 2030, 2090, 340)
}

export function copyist(scene, M, chance) {
  // one for every lump of the town, see far.js
  const solid = new Map(), glass = new Map(), store = (all, key) => { if (!all.has(key)) all.set(key, { position: new Pile(), normal: new Pile(), from: new Pile(), tint: new Pile(Uint8Array), base: new Pile(Uint8Array), index: new Pile(Uint32Array) }); return all.get(key) }
  const pick = list => list[Math.floor(chance() * list.length)], a = new THREE.Vector3(), b = new THREE.Vector3(), code = (v, most) => Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v / most))))

  // everything below is drawn in the frame of one side of a street: u along it, v up, w out
  const pen = g => {
    let look = {}, dye
    // look: what the picture is multiplied by, how much of its colour is taken out, the surface's colour where the picture has nothing. plain: a post, a rail or a
    // frame, for which the photo has only a few pixels: near by, it is drawn as painted wood, and only its tone is the photo's
    const use = ({ tint = [1, 1, 1], grey = 0, colour = [0.4, 0.35, 0.3], plain = false }) => {
      const c = colour.map((v, i) => v * tint[i]); look = { tint, grey, colour, plain }; dye = [[...tint.map(v => code(v, 4)), Math.round(grey * 255)], [...c.map(v => code(v, 1)), plain ? 128 : 255]]
    }
    // dim: how much light is left at each corner where something overhangs it or stands close by. The photo is black in such places, and a picture laid flat over a
    // new shape doesn't know where they are now
    // mark: 64 for the deep side of a post, which is boarded, see plate.js
    const face = (all, p, f, dim, mark) => {
      const q = p.map(v => g.localToWorld(new THREE.Vector3(...v))), to = store(all, lumpOf(q[0].x, q[0].z)), n = a.subVectors(q[1], q[0]).cross(b.subVectors(q[3], q[0])).normalize(), i = to.position.length / 3
      q.forEach((v, k) => {          // (both are kept as square roots)
        const s = dim ? Math.sqrt(dim[k]) : 1; to.position.push(v.x, v.y, v.z); to.normal.push(n.x, n.y, n.z); to.from.push(f[k].x, f[k].y, f[k].z); for (const [list, c] of [[to.tint, dye[0]], [to.base, dye[1]]]) list.push(Math.round(c[0] * s), Math.round(c[1] * s), Math.round(c[2] * s), mark && list === to.base && look.plain ? mark : c[3])
      }); to.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
    // F: from a place on the front to the place its picture comes from. fit() lays a piece over a rectangle
    const fit = (s, u0, u1, v0, v1, flip) => (u, v) => { let t = (u - u0) / (u1 - u0); if (flip) t = 1 - t; return s.at(s.u0 + (s.u1 - s.u0) * t, s.v0 + (s.v1 - s.v0) * (v - v0) / (v1 - v0)) }
    const sheet = (to, u0, u1, v0, v1, w, F, dim) => face(to, [[u0, v0, w], [u1, v0, w], [u1, v1, w], [u0, v1, w]], [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)], dim)
    // the same with its top in the shade of what is over it, reach metres down
    const under = (to, u0, u1, v0, v1, w, F, least, reach) => { const m = Math.max(v0, v1 - reach); if (m - v0 > 0.01) sheet(to, u0, u1, v0, m, w, F); sheet(to, u0, u1, m, v1, w, F, [1, 1, least, least]) }
    // a board: its sides wear the picture of its face folded back
    const block = (u0, u1, v0, v1, w0, w1, F, sides = 'lrtb') => {
      if (u1 - u0 < 0.002) return          // a post there was no room for
      sheet(solid, u0, u1, v0, v1, w1, F); const d = Math.min(w1 - w0, (u1 - u0) * 0.8), e = Math.min(w1 - w0, (v1 - v0) * 0.8)
      if (sides.includes('l')) face(solid, [[u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0]], [F(u0 + d, v0), F(u0, v0), F(u0, v1), F(u0 + d, v1)], [0.42, 0.92, 0.92, 0.42], w1 - w0 > 0.45 && v1 - v0 > 1.5 ? 64 : 0)
      if (sides.includes('r')) face(solid, [[u1, v0, w1], [u1, v0, w0], [u1, v1, w0], [u1, v1, w1]], [F(u1, v0), F(u1 - d, v0), F(u1 - d, v1), F(u1, v1)], [0.92, 0.42, 0.42, 0.92], w1 - w0 > 0.45 && v1 - v0 > 1.5 ? 64 : 0)
      if (sides.includes('b')) face(solid, [[u0, v0, w0], [u1, v0, w0], [u1, v0, w1], [u0, v0, w1]], [F(u0, v0 + e), F(u1, v0 + e), F(u1, v0), F(u0, v0)], [0.10, 0.10, 0.45, 0.45])
      if (sides.includes('t')) face(solid, [[u0, v1, w1], [u1, v1, w1], [u1, v1, w0], [u0, v1, w0]], [F(u0, v1), F(u1, v1), F(u1, v1 - e), F(u0, v1 - e)])
    }
    // the brick hood over a window, pressed out of the wall: arched above, its edges sloping, and the picture going on over them unbroken. (As a box standing on the wall
    // its sides took their light from inside the wall, and showed from the pavement as black strokes beside each arch)
    const hood = (u0, u1, v0, v1, w, F) => {
      const d = 0.035, n = 6, top = t => v1 - (v1 - v0) * 0.5 * (2 * t - 1) ** 2, put = (c, dim) => face(solid, c, c.map(([u, v]) => F(u, v)), dim)
      for (let i = 0; i < n; i++) {
        const p = i / n, q = (i + 1) / n, a0 = u0 + (u1 - u0) * p, a1 = u0 + (u1 - u0) * q, b0 = u0 + d + (u1 - u0 - 2 * d) * p, b1 = u0 + d + (u1 - u0 - 2 * d) * q, t0 = top(p), t1 = top(q)
        put([[b0, v0 + d, w], [b1, v0 + d, w], [b1, t1 - d, w], [b0, t0 - d, w]]); put([[b0, t0 - d, w], [b1, t1 - d, w], [a1, t1, 0], [a0, t0, 0]]); put([[a0, v0, 0], [a1, v0, 0], [b1, v0 + d, w], [b0, v0 + d, w]], [0.4, 0.4, 0.75, 0.75])
      }
      put([[u0, v0, 0], [u0 + d, v0 + d, w], [u0 + d, top(0) - d, w], [u0, top(0), 0]]); put([[u1 - d, v0 + d, w], [u1, v0, 0], [u1, top(1), 0], [u1 - d, top(1) - d, w]])
    }
    // a length of moulding from its profile
    const moulding = (u0, u1, v, high, profile, F) => {
      for (let i = 1; i < profile.length; i++) {
        const [w0, h0, s0] = profile[i - 1], [w1, h1, s1] = profile[i], p = v + h0 * high, q = v + h1 * high, x = v + s0 * high, y = v + s1 * high
        // what faces down is dark, darkest in its corner; what stands under it has the shade of it on its upper part
        const over = profile[i + 1] ? profile[i + 1][0] - w1 : 0, down = w1 - w0 > q - p, dim = down ? [0.12, 0.12, 0.5, 0.5] : over > 0.03 ? [1, 1, Math.max(0.16, 0.7 - over * 1.6), Math.max(0.16, 0.7 - over * 1.6)] : undefined
        face(solid, [[u0, p, w0], [u1, p, w0], [u1, q, w1], [u0, q, w1]], [F(u0, x), F(u1, x), F(u1, y), F(u0, y)], dim)
        if (q - p > 0.01) for (const [u, way] of [[u0, 1], [u1, -1]]) {
          const c = [[u, p, -0.1], [u, p, w0], [u, q, w1], [u, q, -0.1]], f = [F(u + way * 0.4, x), F(u, x), F(u, y), F(u + way * 0.4, y)]; if (way < 0) { c.reverse(); f.reverse() } face(solid, c, f)
        }
      }
    }
    // a wall with windows sunk into it, cut along their edges. Each window: u0, u1, v0, v1 and where on the wall's own picture its glass begins and ends
    const holed = (u0, u1, v0, v1, holes, deep, F, sash) => {
      const us = [...new Set([u0, u1, ...holes.flatMap(h => [h.u0, h.u1])])].sort((p, q) => p - q), sill = Math.min(...holes.map(h => h.v0)), head = Math.max(...holes.map(h => h.v1))
      sheet(solid, u0, u1, v0, sill, 0, F); under(solid, u0, u1, head, v1, 0, F, 0.34, 0.5)          // soot and shade under the eaves
      for (let i = 1; i < us.length; i++) { const m = (us[i] + us[i - 1]) / 2; if (!holes.some(h => m > h.u0 && m < h.u1)) sheet(solid, us[i - 1], us[i], sill, head, 0, F) }
      for (const h of holes) {
        // the photo saw one cheek of each opening; the other takes the brick beside it
        const l = h.g0 - h.u0 > 0.04 ? h.g0 : h.u0 - 0.12, r = h.u1 - h.g1 > 0.04 ? h.g1 : h.u1 + 0.12, from = (u, v) => F(h.g0 + (h.g1 - h.g0) * (u - h.u0) / (h.u1 - h.u0), v)
        face(solid, [[h.u0, sill, 0], [h.u0, sill, -deep], [h.u0, head, -deep], [h.u0, head, 0]], [F(h.u0, sill), F(l, sill), F(l, head), F(h.u0, head)], [0.95, 0.45, 0.25, 0.7])
        face(solid, [[h.u1, sill, -deep], [h.u1, sill, 0], [h.u1, head, 0], [h.u1, head, -deep]], [F(r, sill), F(h.u1, sill), F(h.u1, head), F(r, head)], [0.45, 0.95, 0.7, 0.25])
        face(solid, [[h.u0, sill, 0], [h.u1, sill, 0], [h.u1, sill, -deep], [h.u0, sill, -deep]], [F(h.u0, sill - 0.1), F(h.u1, sill - 0.1), F(h.u1, sill), F(h.u0, sill)])
        face(solid, [[h.u0, head, -deep], [h.u1, head, -deep], [h.u1, head, 0], [h.u0, head, 0]], [F(h.u0, head), F(h.u1, head), F(h.u1, head + 0.1), F(h.u0, head + 0.1)], [0.08, 0.08, 0.4, 0.4])
        glazed(h, sill, head, deep, from, sash)
        // and the head of the opening is a flat arch, as in the photo
        const rise = Math.min(0.13, (h.u1 - h.u0) * 0.14), arc = t => head - rise * (2 * t - 1) ** 2, U = t => h.u0 + (h.u1 - h.u0) * t, up = (u, v) => F(u, 2 * head - v + 0.02)
        for (let i = 0; i < 8; i++) { const p = i / 8, q = (i + 1) / 8, [a0, a1, b0, b1] = [U(p), U(q), arc(p), arc(q)]; face(solid, [[a0, b0, -deep + 0.075], [a1, b1, -deep + 0.075], [a1, head, -deep + 0.075], [a0, head, -deep + 0.075]], [up(a0, b0), up(a1, b1), up(a1, head), up(a0, head)], [0.5, 0.5, 0.3, 0.3]) }
      }
    }
    const glazed = (h, sill, head, deep, from, sash) => {
        // behind each its own dark room, with a blind, a curtain or nothing in it: the photo's own panes, laid out here again, were smears from near by, and all alike
        const k = Math.abs(Math.sin(h.u0 * 7.3 + sill * 3.1)) * 43.7 % 1, s = 0.05, mid = (sill + head) / 2, back = -deep - 0.012, wall = look
        showcase(g, M.shop, h.u0 + s, h.u1 - s, sill + 0.07, head - s, -deep, { from: h.u0 - 1.2, to: h.u1 + 1.5, floor: sill - 0.7, kind: Math.floor(k * 4), goods: [16, 16, 16], back: -1, hang: k < 0.68 ? 1.20 + (k * 17.3 % 1) * 0.52 : k < 0.80 ? 2.36 + (k - 0.68) * 1.2 : k < 0.88 ? 3.34 : 0 })          // (in the photo hardly a window upstairs is without its blind, each drawn as far as somebody liked)
        // the sashes: two, the upper one a little further out, in paint of the house's own
        use({ colour: sash, plain: true }); block(h.u0, h.u0 + s, sill, mid, back, -deep + 0.022, from, 'r'); block(h.u1 - s, h.u1, sill, mid, back, -deep + 0.022, from, 'l'); block(h.u0, h.u0 + s, mid, head, back, -deep + 0.05, from, 'rb'); block(h.u1 - s, h.u1, mid, head, back, -deep + 0.05, from, 'lb')
        block(h.u0 + s, h.u1 - s, sill, sill + 0.07, back, -deep + 0.022, from, 't'); block(h.u0 + s, h.u1 - s, head - s, head, back, -deep + 0.05, from, 'b'); block(h.u0 + s, h.u1 - s, mid - 0.024, mid + 0.024, back, -deep + 0.05, from, 'tb'); use(wall)
    }
    // the same wall without arches: plain brick from piece s, laid in patches, each row of them begun elsewhere; its openings are square and lined with wood, which the photo doesn't have to show
    const squared = (s, u0, u1, v0, v1, holes, deep, sash, post) => {
      const C = s.u1 - s.u0, R = s.v1 - s.v0, dark = v => 1 - 0.66 * Math.max(0, (v - v1 + 0.5) / 0.5), cuts = (a, b, first, pitch) => { const c = [a]; for (let x = first + Math.ceil((a - first) / pitch + 1e-6) * pitch; x < b - 1e-6; x += pitch) c.push(x); return [...c, b] }
      const brick = (a0, a1, b0, b1) => {
        if (a1 - a0 < 0.002) return; const rows = cuts(b0, b1, v0, R); if (b1 > v1 - 0.5 && b0 < v1 - 0.5) { rows.push(v1 - 0.5); rows.sort((p, q) => p - q) }
        for (let j = 1; j < rows.length; j++) {
          const r = Math.floor(((rows[j - 1] + rows[j]) / 2 - v0) / R), first = u0 - (r * 0.381 % 1) * C, us = cuts(a0, a1, first, C)
          for (let i = 1; i < us.length; i++) { const c = Math.floor(((us[i - 1] + us[i]) / 2 - first) / C), d = [dark(rows[j - 1]), dark(rows[j])]; sheet(solid, us[i - 1], us[i], rows[j - 1], rows[j], 0, fit(s, first + c * C, first + (c + 1) * C, v0 + r * R, v0 + (r + 1) * R, (r + c) % 2 !== 0), [d[0], d[0], d[1], d[1]]) }
        }
      }
      const sill = holes[0].v0, head = holes[0].v1; brick(u0, u1, v0, sill); brick(u0, u1, head, v1); holes.forEach((h, i) => brick(i ? holes[i - 1].u1 : u0, h.u0, sill, head)); brick(holes[holes.length - 1].u1, u1, sill, head)
      const wall = look; for (const h of holes) {
        const F = fit(post, h.u0, h.u1, sill, head), at = [F(h.u0, sill), F(h.u1, sill), F(h.u1, head), F(h.u0, head)]; use({ colour: sash, plain: true })
        face(solid, [[h.u0, sill, 0], [h.u0, sill, -deep], [h.u0, head, -deep], [h.u0, head, 0]], at, [0.95, 0.45, 0.25, 0.7]); face(solid, [[h.u1, sill, -deep], [h.u1, sill, 0], [h.u1, head, 0], [h.u1, head, -deep]], at, [0.45, 0.95, 0.7, 0.25])
        face(solid, [[h.u0, sill, 0], [h.u1, sill, 0], [h.u1, sill, -deep], [h.u0, sill, -deep]], at); face(solid, [[h.u0, head, -deep], [h.u1, head, -deep], [h.u1, head, 0], [h.u0, head, 0]], at, [0.08, 0.08, 0.4, 0.4]); glazed(h, sill, head, deep, F, sash); use(wall)
      }
    }
    return { squared, use, fit, sheet: (...p) => sheet(solid, ...p), under: (...p) => under(solid, ...p), pane: (...p) => sheet(glass, ...p), block, hood, moulding, holed }
  }

  // an upper storey of real bays over a front from u0 to u1, standing on v. Returns the height where the cornice begins
  const storey = (p, u0, u1, v, kind, look, spare = chance()) => {
    const k = UPPER[kind], { of, at } = PLANES[k.on], us = k.cuts.map(x => of(x, 1700)[0]), [low, sill, head, arch, high, band] = [k.low, k.sill, k.head, k.arch, k.high, k.band].map(q => of(...q)[1]), W = u1 - u0
    p.use({ colour: k.colour, ...look })
    // one stretch of neighbouring bays whose own width comes nearest, or one bay laid side by side
    const runs = []
    if (k.single) { const n = Math.max(2, Math.round(W / (us[1] - us[0]) / 1.12)); for (let i = 0; i < n; i++) runs.push([0, 1, u0 + W * i / n, u0 + W * (i + 1) / n, i % 2 === 1]) }
    else {
      const all = []; for (let i = k.first; i < us.length - 2; i++) for (let j = i + 2; j < us.length; j++) all.push([Math.abs(Math.log(W / (us[j] - us[i]) / 1.06)) + chance() * 0.09, i, j])
      const best = all.sort((x, y) => x[0] - y[0])[0], parts = best[0] > 0.3 && W > us[us.length - 1] - us[k.first] ? 2 : 1, flip = chance() < 0.5
      if (parts === 1) runs.push([best[1], best[2], u0, u1, flip]); else for (let i = 0; i < 2; i++) runs.push([k.first, us.length - 1, u0 + W * i / 2, u0 + W * (i + 1) / 2, (i === 1) !== flip])
    }
    const sash = SASHES[Math.floor(Math.abs(u0 * 1.7 + u1 * 0.9)) % SASHES.length]
    const s = Math.min(1.1, Math.max(0.92, (runs[0][3] - runs[0][2]) / (us[runs[0][1]] - us[runs[0][0]]))), top = v + (arch - low + 0.12) * s + spare * Math.max(0, high - arch - 0.12) * s, V = y => v + (y - low) * s
    // some houses in every street were built without arches: straight stones, or bricks set on end, over windows spaced otherwise, one by one or in pairs. town.js lays the stones
    storey.heads = null; const straight = Math.floor(Math.abs(u0 * 1.9 + u1 * 0.7)) % 5
    if (straight < 2 && W > 6) {
      const pairs = straight === 1, n = pairs ? Math.max(2, Math.round(W / 3.7)) : Math.max(2, Math.round(W / 2.45)), half = pairs ? 0.45 : 0.53, holes = [], v0 = V(sill) + 0.06, v1 = v0 + (pairs ? 1.95 : 1.80)
      for (let i = 0; i < n; i++) { const c = u0 + W * (i + 0.5) / n; for (const o of pairs ? [-0.62, 0.62] : [0]) holes.push({ u0: c + o - half, u1: c + o + half, v0, v1 }) }
      p.squared(plain[kind], u0, u1, v, top, holes, 0.17, sash, PART.creamPost); storey.heads = { holes, pairs }; storey.clear = v1 + 0.34; return top
    }
    for (const [i, j, t0, t1, flip] of runs) {
      const wide = (t1 - t0) / (us[j] - us[i]), U = x => flip ? t1 - (x - us[i]) * wide : t0 + (x - us[i]) * wide, F = (u, y) => at(flip ? us[i] + (t1 - u) / wide : us[i] + (u - t0) / wide, low + (y - v) / s), holes = []
      for (let h = i; h < j; h++) {
        const x = k.holes[h].map(q => U(of(q, 1700)[0])), [e0, e1, g0, g1] = k.on === 'left' ? [x[0], x[2], x[1], x[2]] : [x[0], x[2], x[0], x[1]]; holes.push({ u0: Math.min(e0, e1), u1: Math.max(e0, e1), g0: Math.min(g0, g1), g1: Math.max(g0, g1), v0: V(sill), v1: V(head) })
      }
      p.holed(t0, t1, v, top, holes, 0.17, F, sash); p.block(t0, t1, V(band), V(sill) + 0.01, 0, 0.1, F, 'tb')
      // the brick hoods stand out a little over each window
      for (const h of holes) p.hood(h.u0 - 0.17, h.u1 + 0.17, V(head), V(arch), 0.045, F)
    }
    storey.clear = V(arch)          // above this its brick is bare, up to the cornice
    return top
  }
  const cornice =(p, u0, u1, v, kind, look, k = 1) => {
    const c = CORNICE[kind], long = (c.at.u1 - c.at.u0) * k, n = Math.max(1, Math.round((u1 - u0) / long)), high = (c.at.v1 - c.at.v0) * k, of = PLANES[kind === 'russet' ? 'right' : 'left'].of; p.use({ colour: c.colour, ...look })
    for (let i = 0; i < n; i++) {
      const t0 = u0 + (u1 - u0) * i / n, t1 = u0 + (u1 - u0) * (i + 1) / n, flip = i % 2 === 1, F = p.fit(c.at, t0, t1, v, v + high, flip); p.moulding(t0, t1, v, high, c.profile, F)
      for (const [x0, x1] of c.brackets) { let [q, r] = [x0, x1].map(x => t0 + (t1 - t0) * (of(x, 1300)[0] - c.at.u0) / (c.at.u1 - c.at.u0)); if (flip) [q, r] = [t0 + t1 - r, t0 + t1 - q]; p.block(q, r, v - 0.03, v + high * 0.47, 0.06, 0.38 * k, F, 'lrb') }
    }
    return v + high
  }
  // or no cornice at all: the wall's own bricks stepping out course by course over a row of teeth, as on the side wall of the far block in the photo
  const STEPS = [[0, 0, 0], [0, 0.12, 0.12], [0.05, 0.12, 0.13], [0.05, 0.30, 0.30], [0.03, 0.31, 0.31], [0.03, 0.52, 0.52], [0.13, 0.52, 0.53], [0.13, 0.70, 0.70], [0.19, 0.70, 0.71], [0.19, 1, 1], [-0.3, 1, 0.97]]
  const corbel = (p, u0, u1, v, kind, look) => {
    const high = 0.92; p.use({ colour: UPPER[kind].colour, ...look })
    lay(p, plain[kind], u0, u1, v, v + high, (a0, a1, F) => { p.moulding(a0, a1, v, high, STEPS, F); const n = Math.round((a1 - a0) / 0.25); for (let i = 0; i < n; i++) { const c = a0 + (a1 - a0) * (i + 0.5) / n; p.block(c - 0.058, c + 0.058, v + 0.36 * high, v + 0.52 * high, 0.03, 0.12, F, 'lrb') } })
    return v + high
  }
  // a piece laid several times side by side, every other one mirrored
  const lay =(p, s, u0, u1, v0, v1, draw, k = 1) => { const n = Math.max(1, Math.round((u1 - u0) / ((s.u1 - s.u0) * k))); for (let i = 0; i < n; i++) { const a0 = u0 + (u1 - u0) * i / n, a1 = u0 + (u1 - u0) * (i + 1) / n; draw(a0, a1, p.fit(s, a0, a1, v0, v1, i % 2 === 1)) } }

  // a shopfront from its base to its ledge. kit: which real one its wood comes from. Returns its height and its biggest window
  const shopfront = (p, box, g, u0, u1, kit, look, { door = {}, tall = chance() < 0.5, corner = 0 } = {}) => {
    const cream = kit === 'cream', brown = kit === 'brown', bar = kit === 'mustard', post = bar ? PART.mustardPost : cream ? PART.creamPost : PART.brownPost, rail = cream ? PART.creamRail : PART.brownRail
    const wood = { colour: bar ? [0.42, 0.2, 0.05] : cream ? [0.8, 0.72, 0.55] : [0.116, 0.051, 0.059], ...look }, W = u1 - u0, H = brown ? 4.35 : bar ? 4.0 : tall ? 4.85 : 4.05
    const bare = { ...wood, plain: true }, ledge = H - (bar ? 0.75 : 0.6), wide = 1.12, n = Math.max(1, Math.round((W - wide) / 2.35)), bay = (W - wide - 0.2) / n, at = n === 1 ? pick([0, 1]) : Math.floor(chance() * (n + 1)), bays = [], windows = [], luck_ = Math.abs(u0 * 0.37 + u1 * 0.11) % 1; let u = u0 + 0.1, show
    for (let i = 0; i <= n; i++) { if (i === at) { bays.push([u, u + wide, true]); u += wide } if (i < n) { bays.push([u, u + bay, false]); u += bay } }
    // the ledge over it all
    p.use(wood)
    if (bar) { p.use({ colour: UPPER.dark.colour }); lay(p, PART.spandrel, u0, u1, ledge, H, (a0, a1, F) => p.sheet(a0, a1, ledge, H, 0, F)); p.use(wood); p.block(u0, u1, ledge - 0.06, ledge + 0.06, -0.2, 0.1, p.fit(post, u0, u1, ledge - 0.06, ledge + 0.06)) }
    else { const s = cream ? PART.creamBand : PART.brownBand; lay(p, s, u0, u1, ledge, H, (a0, a1, F) => p.moulding(a0, a1, ledge, 0.6, LEDGE, F)) }
    const head = cream && !tall ? 2.6 : bar ? 2.45 : cream ? 2.46 : 2.62, above = cream && tall ? [[2.6, 3.06, 'lights'], [3.2, ledge - 0.07, 'prism']] : cream ? [[2.74, ledge - 0.07, 'prism']] : bar ? [[2.57, ledge - 0.09, 'mustardLights']] : [[2.76, ledge - 0.07, 'panes']]
    const rails = [[head, above[0][0]], ...above.map(([, v1], i) => [v1, above[i + 1]?.[0] ?? ledge])]
    for (const [a0, a1, isDoor] of bays) {
      const l = a0 + 0.1, r = a1 - 0.1
      p.use(bare); for (const [v0, v1] of rails) p.block(l, r, v0, v1, -0.16, 0.02, p.fit(rail, l, r, v0, v1), 'tb')
      for (const [v0, v1, what] of above) {
        p.use(bar || what === 'panes' ? wood : { ...wood, tint: (look.tint ?? [1, 1, 1]).map(v => Math.max(v, 0.35)) })
        if (what === 'panes') { const two = r - l > 1.5 ? 2 : 1; for (let i = 0; i < two; i++) { const m0 = l + (r - l) * i / two + (i ? 0.035 : 0), m1 = l + (r - l) * (i + 1) / two - (i + 1 < two ? 0.035 : 0), s = pick(['pane1', 'pane2', 'pane3', 'pane4', 'pane5', 'pane1', 'louvre']), F = p.fit(PART[s], m0, m1, v0, v1, chance() < 0.5); if (s === 'louvre') p.sheet(m0, m1, v0, v1, -0.05, F); else p.pane(m0, m1, v0, v1, -0.09, F); if (i) { p.use(bare); p.block(m0 - 0.07, m0, v0, v1, -0.16, 0.02, p.fit(post, m0 - 0.07, m0, v0, v1), 'lr'); p.use(wood) } } }
        else if (what === 'prism') { const two = r - l > 1.7 ? 2 : 1; for (let i = 0; i < two; i++) { const m0 = l + (r - l) * i / two, m1 = l + (r - l) * (i + 1) / two; p.pane(m0, m1, v0, v1, -0.07, p.fit(PART.prism, m0, m1, v0, v1, i === 1)) } }
        else p.pane(l, r, v0, v1, -0.07, p.fit(PART[what === 'lights' && chance() < 0.5 ? 'lights2' : what], l, r, v0, v1, chance() < 0.5))
      }
      if (isDoor) {
        const s = PART.screen, sill = 0.13
        if (brown) {          // stiles and rails from the café's posts, a tall pane with the shop behind it, a brass plate and pull, a light over it
          p.use({ colour: wood.colour, ...door, plain: true }); const b = (a0, a1, v0, v1, out = -0.24) => p.block(a0, a1, v0, v1, -0.5, out, p.fit(post, a0, a1, v0, v1), 'lrtb'), m = (l + r) / 2, x0 = m - 0.46, x1 = m + 0.46          // (all of it in front of the plain body of the block round the corner, 30 cm in)
          b(l, x0, sill, head, -0.20); b(x1, r, sill, head, -0.20); b(x0, x1, 2.14, 2.24, -0.20); b(x0, x0 + 0.13, sill, 2.14); b(x1 - 0.13, x1, sill, 2.14); b(x0, x1, 2.0, 2.14); b(x0, x1, sill, 0.42); b(x0 + 0.13, x1 - 0.13, 0.86, 0.96); b(x0 + 0.13, x1 - 0.13, 0.42, 0.86, -0.265)
          windows.push(showcase(g, M.shop, x0 + 0.13, x1 - 0.13, 0.96, 2.0, -0.27, { from: u0 + 0.12, to: u1 - 0.12, kind: 1, hang: luck_ < 0.35 ? 1.1 + luck_ : luck_ < 0.6 ? 2.6 : 0, goods: [16, 16, 16], back: -1 }), showcase(g, M.shop, x0, x1, 2.24, head, -0.24, { from: u0 + 0.12, to: u1 - 0.12, kind: 1, hang: 0, goods: [16, 16, 16], back: -1 }))
          box(g, x1 - 0.115, x1 - 0.045, 0.98, 1.24, -0.24, -0.236, M.brass); box(g, x1 - 0.09, x1 - 0.07, 1.03, 1.19, -0.236, -0.195, M.brass); box(g, x0 + 0.03, x1 - 0.03, sill + 0.02, sill + 0.17, -0.24, -0.237, M.brass)
          // a slot for letters, and its hinges
          box(g, m - 0.12, m + 0.12, 0.882, 0.938, -0.24, -0.234, M.brass); box(g, m - 0.09, m + 0.09, 0.902, 0.916, -0.234, -0.2325, M.tyre); for (const v of [0.34, 1.12, 1.9]) box(g, x0 - 0.010, x0 + 0.014, v, v + 0.095, -0.24, -0.224, M.brass)
        }
        else {                // a screen door, built like the real one beside the barber's window: every stile and rail wears its own strip of that picture
          p.use({ colour: [0.4, 0.2, 0.06], ...door }); const F = p.fit(s, l, r, sill, 2.12), m = (l + r) / 2, b = (a0, a1, v0, v1, out = -0.22) => p.block(a0, a1, v0, v1, -0.5, out, F, 'lrtb'), look_ = { from: u0 + 0.12, to: u1 - 0.12, kind: 1, hang: 0, goods: [16, 16, 16], back: -1 }
          b(l, l + 0.09, sill, 2.12); b(r - 0.09, r, sill, 2.12); for (const [v0, v1] of [[2.05, 2.12], [0.865, 0.935], [0.485, 0.562], [sill, 0.19]]) b(l + 0.09, r - 0.09, v0, v1); b(m - 0.033, m + 0.033, 0.19, 0.865); b(l + 0.09, r - 0.09, 0.19, 0.485, -0.25)
          windows.push(showcase(g, M.shop, l + 0.09, r - 0.09, 0.935, 2.05, -0.245, look_), showcase(g, M.shop, l + 0.09, r - 0.09, 0.562, 0.865, -0.245, look_)); box(g, r - 0.065, r - 0.035, 1.12, 1.24, -0.22, -0.18, M.iron); for (const v of [0.3, 1.86]) { box(g, l - 0.012, l + 0.012, v, v + 0.1, -0.22, -0.203, M.iron); box(g, l + 0.012, l + 0.075, v + 0.02, v + 0.08, -0.22, -0.2165, M.iron) } p.use(wood); p.block(l, r, 2.12, 2.2, -0.5, -0.18, p.fit(rail, l, r, 2.12, 2.2), 'tb'); p.pane(l, r, 2.2, head, -0.24, p.fit(PART.top, l, r, 2.2, head)) }
        box(g, l, r, 0, sill, -0.6, 0.06, M.kerbStone); doorway(g, (l + r) / 2, 0.07, r - l); continue
      }
      const s = brown ? PART.brownBase : PART.creamBase, foot = 0.7, low = bar ? { colour: wood.colour, tint: [0.44, 0.24, 0.10] } : wood; p.use(low)
      lay(p, s, l, r, 0.08, foot, (q0, q1, F) => { p.sheet(q0, q1, 0.08, 0.3, 0, F, [0.5, 0.5, 0.96, 0.96]); p.under(q0, q1, 0.3, foot, 0, F, 0.3, 0.11) }, 1.15); p.use(bare); p.block(l - 0.03, r + 0.03, foot, foot + 0.07, -0.16, 0.06, p.fit(rail, l, r, foot, foot + 0.07), 'tb')
      for (const [j0, j1] of [[l, l + 0.05], [r - 0.05, r]]) p.block(j0, j1, foot + 0.07, head, -0.16, -0.02, p.fit(cream ? PART.creamJamb : post, j0, j1, foot + 0.07, head), 'lr')
      // air for the cellar: a grating in the base of some bays, as the café has
      if (Math.abs(a0 * 3.7 + u1) % 1 < 0.34) { const c = l + (r - l) * (0.3 + 0.4 * (Math.abs(a1 * 5.3) % 1)); box(g, c - 0.24, c + 0.24, 0.17, 0.37, -0.01, 0.008, M.tyre); for (let i = 0; i < 12; i++) box(g, c - 0.225 + i * 0.0395, c - 0.21 + i * 0.0395, 0.185, 0.355, 0.008, 0.016, M.umber); for (const [v0, v1] of [[0.17, 0.187], [0.353, 0.37]]) box(g, c - 0.24, c + 0.24, v0, v1, 0.008, 0.02, M.umber) }
      const luck = chance(), i0 = l + 0.05, i1 = r - 0.05, sill = foot + 0.07; show ??= [i0, i1, sill, head]
      // the glass, and the shop behind it: see rooms.js. No picture of a real window is hung in these: whatever was in it would turn up in all of them
      windows.push(showcase(g, M.shop, i0, i1, sill, head, -0.13, { from: u0 + 0.12, to: u1 - 0.12, kind: 1 })); if (luck < 0.22) chance(); else if (luck > 0.55 && luck < 0.8) { chance(); chance(); chance() }
    }
    p.use(bare); for (const c of [...bays.map(q => q[0]), bays[bays.length - 1][1]]) { const w = c < u0 + 0.2 || c > u1 - 0.2 ? 0.13 : 0.1; const ends = corner && Math.abs(c - (corner < 0 ? u0 : u1)) < 0.2; p.block(Math.max(u0, c - w), Math.min(u1, c + w), 0, ledge + 0.02, ends ? -0.06 : -0.6, 0.09, p.fit(post, c - w, c + w, 0, ledge, chance() < 0.5), 'lr'); p.block(Math.max(u0, c - w - 0.03), Math.min(u1, c + w + 0.03), 0, 0.3, 0.02, 0.12, p.fit(post, c - w, c + w, 0, 2.4), 'lrt') }
    return { H, show, windows }
  }
  const parapet = (p, u0, u1, v0, v1, kind, look) => { p.use({ colour: UPPER[kind].colour, ...look }); lay(p, plain[kind], u0, u1, v0, v1, (a0, a1, F) => p.under(a0, a1, v0, v1, 0, F, 0.34, 0.4)) }
  const finish = () => [...[...solid.values()].map(s => [s, M.copy]), ...[...glass.values()].map(s => [s, M.copyGlass])].map(([s, material]) => {
    const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'from']) g.setAttribute(n, new THREE.BufferAttribute(s[n].done(), 3)); for (const n of ['tint', 'base']) g.setAttribute(n, new THREE.BufferAttribute(s[n].done(), 4, true))
    g.setIndex(new THREE.BufferAttribute(s.index.done(), 1)); const m = new THREE.Mesh(g, material); scene.add(m); return m          // (main.js joins them. They throw no shadow:) the plain body behind each front throws its shadow
  })
  return { pen, storey, cornice, corbel, shopfront, parapet, lay, PART, finish }
}
