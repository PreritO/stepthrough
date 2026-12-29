// Shapes. A Stock gathers triangles for one mesh. Every corner knows, besides its place, which thing it belongs to, where on the thing it lies in metres
// (along the grain, across), and where in the church the photo shows the like of it, for when the camera didn't see this spot itself.
// o, the options of a shape: id (whose it is, see plate.js), kind (0 none, 1 plaster, 2 wood, 3 paint, 4 metal, 5 cloth), sw (a swatch to wear where unseen),
// top (another swatch for faces looking up), never (the photo's own pixels are not used: ropes, too thin to hit), dark (a thing that is dark: bright pixels at its edge are the
// wall's; 2: not so dark, only white ones), flare (the lens's glare lies on it in the photo, and fades as one walks away from there), mended (seen through a lattice: always worn from its chart),
// stir (how far it moves in the draught, only with never), from (a function to a place to copy), chart (a map of the surface's own colours, see light.js), glow (its own light), grain ('u' or 'v'), dim (how dark a corner it stands in)
import * as THREE from 'three'
import { P } from './measure.js'

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const vec = { sub, cross, dot, unit, add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k] }

let ids = 1
export const newId = () => ids++

export class Stock {
  constructor() { this.pos = []; this.nor = []; this.src = []; this.lay = []; this.map = []; this.inf = []; this.opt = []; this.idx = []; this.n = 0 }
  put(p, n, lay, src, o, uv) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.src.push(src[0], src[1], src[2]); this.lay.push(lay[0], lay[1])
    const c = o.chart ? o.chart.place(p, uv) : [typeof o.stir === 'function' ? o.stir(p) : o.stir ?? 0, 0]; this.map.push(c[0], c[1])
    this.inf.push(o.id ?? 0, (n[1] > 0.85 ? o.top : 0) || (o.sw ?? 0), o.kind ?? 0, (o.chart && !o.copy ? 1 : 0) + (o.glow ? 2 : 0) + (o.shine ? 4 : 0) + (o.never ? 8 : 0) + (o.dark === 1 ? 16 : o.dark ? 128 : 0) + (o.flare ? 32 : 0) + (o.mended || (n[1] > 0.85 && o.top) ? 64 : 0)); this.opt.push(o); return this.n++
  }
  tri(a, b, c) { this.idx.push(a, b, c) }

  // a surface given by a function of u and v from 0 to 1
  sheet(o, nu, nv, f, { flip = false, size = [1, 1], from, us, vs, skip } = {}) {
    const P0 = [], at = (i, j) => P0[Math.min(nu, Math.max(0, i)) * (nv + 1) + Math.min(nv, Math.max(0, j))], first = this.n
    const U = i => us ? us[i] : i / nu, V = j => vs ? vs[j] : j / nv
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P0.push(f(U(i), V(j)))
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      let n = unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)))); if (flip) n = n.map(v => -v)
      const p = at(i, j); this.put(p, n, [U(i) * size[0], V(j) * size[1]], from ? from(p, n, U(i), V(j)) : o.from ? o.from(p, n) : p, o, [U(i), V(j)])
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (skip?.((U(i) + U(i + 1)) / 2, (V(j) + V(j + 1)) / 2)) continue; const a = first + i * (nv + 1) + j, b = a + nv + 1; if (flip) { this.tri(a, a + 1, b); this.tri(b, a + 1, b + 1) } else { this.tri(a, b, a + 1); this.tri(b, b + 1, a + 1) } }
    return this
  }

  // an outline [[u, v], ...] given thickness from w0 to w1; place turns (u, v, w) into the world; w1 is the side that shows. round: a small worn edge there
  prism(o, outline, place, w0, w1, { round = 0, holes = [], back = true, smooth = false, front = true, step = 0, inward = false, bevel = round } = {}) {          // (bevel: the worn edge's depth, where w is measured otherwise than u and v)
    const area = l => l.reduce((s, [x, y], i) => { const [X, Y] = l[(i + 1) % l.length]; return s + x * Y - X * y }, 0), O = place(0, 0, 0)
    const hand = dot(cross(sub(place(1, 0, 0), O), sub(place(0, 1, 0), O)), sub(place(0, 0, 1), O)) * Math.sign(w1 - w0 || 1)
    const ring = area(outline) < 0 ? [...outline].reverse() : outline, inner = holes.map(h => area(h) > 0 ? [...h].reverse() : h), turn = (hand < 0) !== inward
    const mid = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]), lay = (u, v) => o.grain === 'u' ? [u, v] : [v, u]
    const inset = (l, by) => l.map((p, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; let ax = p[0] - a[0], ay = p[1] - a[1], bx = b[0] - p[0], by_ = b[1] - p[1]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by_) || 1; ax /= la; ay /= la; bx /= lb; by_ /= lb; const nx = -(ay + by_), ny = ax + bx, k = by * 2 / Math.max(0.5, nx * nx + ny * ny); return [p[0] + nx * k, p[1] + ny * k] })
    const source = (u, v) => o.from ? null : place(mid[0] + (u - mid[0]) * 0.94, mid[1] + (v - mid[1]) * 0.94, w1), W = w1 - bevel * Math.sign(w1 - w0 || 1)
    const face = (loops, w, up) => {
      const all = loops.flat(), n = unit(cross(sub(place(1, 0, w), place(0, 0, w)), sub(place(0, 1, w), place(0, 0, w)))).map(v => v * (up !== turn ? 1 : -1)), first = this.n
      if (step && loops.length === 1 && all.length === 4) {          // a plain board, cut into pieces so that light can change along it
        const [a, b, c, d] = all, nu = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), nv = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / step))
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const s = i / nu, t = j / nv, m = k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t, u = m(0), v = m(1), p = place(u, v, w); this.put(p, n, lay(u, v), o.from ? o.from(p, n) : source(u, v), o) }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = first + i * (nv + 1) + j, b = a + nv + 1; this.tri(a, b, a + 1); this.tri(b, b + 1, a + 1) } return
      }
      for (const [u, v] of all) { const p = place(u, v, w); this.put(p, n, lay(u, v), o.from ? o.from(p, n) : source(u, v), o) }
      const v2 = l => l.map(([x, y]) => new THREE.Vector2(x, y)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(loops[0]), loops.slice(1).map(v2))) this.tri(first + a, first + b, first + c)
    }
    const band = (l, wa, m, wb) => {
      let run = 0; const N = l.length, normal = i => { const j = (i + 1) % N, a = place(...l[i], wa), b = place(...l[j], wa), c = place(...m[i], wb); let n = unit(cross(sub(b, a), sub(c, a))); if (turn) n = n.map(v => -v); return n }
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, long = Math.hypot(l[j][0] - l[i][0], l[j][1] - l[i][1]); if (long < 1e-6) continue; const n = normal(i), na = smooth ? unit(vec.add(n, normal((i + N - 1) % N))) : n, nb = smooth ? unit(vec.add(n, normal(j))) : n, first = this.n
        for (const [q, w, nn, r] of [[l[i], wa, na, run], [l[j], wa, nb, run + long], [m[i], wb, na, run], [m[j], wb, nb, run + long]]) { const p = place(q[0], q[1], w); this.put(p, nn, [r, w], o.from ? o.from(p, nn) : source(q[0], q[1]), o) }
        this.tri(first, first + 1, first + 2); this.tri(first + 1, first + 3, first + 2); run += long
      }
    }
    const tight = round ? [ring, ...inner].map(l => inset(l, round)) : [ring, ...inner]
    if (front) face(tight, w1, true); if (back) face([ring, ...inner], w0, false)
    for (const [i, l] of [ring, ...inner].entries()) { band(l, w0, l, W); if (round) band(l, W, tight[i], w1) }
    return this
  }
  box(o, place, [u0, u1], [v0, v1], [w0, w1], more) { return this.prism(o, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], place, w0, w1, more) }

  // rows from top to bottom [y, middle x, half width, half depth, middle z]: a body with round cross-sections
  loft(o, rows, turns = 14, { caps = true, square = 1 } = {}) {          // (square: less than 1 makes the sections boxy)
    const bulge = v => square === 1 ? v : Math.sign(v) * Math.abs(v) ** square, f = (u, v) => { const k = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(k)), t = k - i, m = j => rows[i][j] * (1 - t) + rows[i + 1][j] * t, a = u * Math.PI * 2; return [m(1) + bulge(Math.sin(a)) * m(2), m(0), m(4) + bulge(Math.cos(a)) * m(3)] }
    const zAt = v => { const k = v * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(k)), t = k - i; return rows[i][4] * (1 - t) + rows[i + 1][4] * t }
    const high = rows[0][0] - rows[rows.length - 1][0], wide = Math.PI * 2 * Math.max(...rows.map(r => r[2]))
    this.sheet(o, turns, rows.length - 1, f, { flip: rows[0][0] > rows[rows.length - 1][0], size: [wide, high], from: o.from ?? ((p, n, u, v) => { const z = zAt(v); return [p[0], p[1], z + Math.abs(p[2] - z)] }) })
    if (caps) for (const [r, s] of [[rows[0], 1], [rows[rows.length - 1], -1]]) if (r[2] > 0.004) { const l = []; for (let i = 0; i < turns; i++) { const a = i / turns * Math.PI * 2; l.push([Math.sin(a) * r[2], Math.cos(a) * r[3]]) } const first = this.n; for (const [x, z] of l) { const p = [r[1] + x, r[0], r[4] + z]; this.put(p, [0, s, 0], [x, z], o.from ? o.from(p, [0, s, 0]) : [r[1] + x * 0.9, r[0] - s * 0.01, r[4] + Math.abs(z)], o) } for (let i = 1; i < turns - 1; i++) this.tri(first, first + i, first + i + 1) }
    return this
  }
  // turned things: profile [[radius, y], ...] about an upright axis
  lathe(o, profile, x, z, turns = 20, more) { return this.loft(o, profile.map(([r, y]) => [y, x, r, r, z]), turns, more) }

  // a round bar, rope or pipe along points. o.mirror: its far side is the near one mirrored, copied from no lower than o.over
  tube(o, points, r, turns = 6, { from, ends = false } = {}) {
    const N = points.length, R = i => Array.isArray(r) ? r[i] : r, frame = i => { const t = unit(sub(points[Math.min(N - 1, i + 1)], points[Math.max(0, i - 1)])), s = unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); return [t, s, cross(s, t)] }
    const F = points.map((_, i) => frame(i)), first = this.n; let run = 0
    for (let i = 0; i < N; i++) {
      if (i) run += Math.hypot(...sub(points[i], points[i - 1])); const [, s, b] = F[i]
      for (let j = 0; j <= turns; j++) { const a = j / turns * Math.PI * 2, n = [0, 1, 2].map(k => s[k] * Math.cos(a) + b[k] * Math.sin(a)), p = vec.add(points[i], n, R(i)); let q = vec.add(points[i], unit(sub([0, P.eye, 0], points[i])), R(i) * 0.6)
        if (o.mirror) { const e = sub([0, P.eye, 0], points[i]), t = F[i][0], k = dot(e, t), f = unit([e[0] - t[0] * k, e[1] - t[1] * k, e[2] - t[2] * k]), c = dot(n, f), m = vec.add(n, f, Math.abs(c) - c), l = dot(m, f); q = vec.add(vec.add(points[i], m, R(i) * 0.88), f, l * R(i) * 0.12); if (o.over) q[1] = Math.max(q[1], o.over) }
 this.put(p, n, [run, a * R(i)], from ? from(p, n) : o.from ? o.from(p, n) : q, o) }
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < turns; j++) { const a = first + i * (turns + 1) + j, b = a + turns + 1; this.tri(a, b, a + 1); this.tri(b, b + 1, a + 1) }
    if (ends) for (const [i, s] of [[0, -1], [N - 1, 1]]) { const [t] = F[i], n = t.map(v => v * s), c = this.n; for (let j = 0; j < turns; j++) { const k = first + i * (turns + 1) + j, p = this.pos.slice(k * 3, k * 3 + 3); this.put(p, n, [p[0], p[1]], o.from ? o.from(p, n) : this.src.slice(k * 3, k * 3 + 3), o) } for (let j = 1; j < turns - 1; j++) this.tri(c, c + j, c + j + 1) }
    return this
  }
}

// a frame from an origin and three directions of any length
export const frame = (o, a, b, c) => (u, v, w) => [o[0] + a[0] * u + b[0] * v + c[0] * w, o[1] + a[1] * u + b[1] * v + c[1] * w, o[2] + a[2] * u + b[2] * v + c[2] * w]
// upright planes: across the church at distance d (u = x, v = y, w towards the camera), and along it at x (u = d, v = y, w to the right)
export const facing = d => (u, v, w) => [u, v, -d + w]
export const beside = x => (u, v, w) => [x + w, v, -u]
export const flatOn = y => (u, v, w) => [u, y + w, -v]
