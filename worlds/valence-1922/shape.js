// Shapes. A Stock gathers triangles for one mesh. Every corner knows its place, its normal, which thing it belongs to and what that is made of, where on it it lies in
// metres (along the grain, across), and, for sides the camera didn't see, a place where the photo shows the like of it.
// o, the options of a shape: id (whose it is, see plate.js), m (the stuff, see stuff.js), copy (a function: the place whose picture it wears), never (the photo's own
// pixels are not used), dark / pale (only dark or only pale pixels are believed near an edge), shine (0..1), glow (its own brightness, no light falls on it),
// stir (metres it moves in the air), tone (brighter or darker than its stuff), ghost (seen by the mask alone: keeps its picture off what is behind), grain ('u' or 'v')
import * as THREE from 'three'
import { P, clamp } from './measure.js'

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const vec = { sub, cross, dot, unit, add, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }

let ids = 1
export const newId = () => ids++
export const area = l => l.reduce((s, [x, y], i) => { const [X, Y] = l[(i + 1) % l.length]; return s + x * Y - X * y }, 0) / 2
export const ccw = l => area(l) < 0 ? [...l].reverse() : l
// the part of a polygon to the left of a-b (k 1), or to the right (k -1)
const clip = (poly, a, b, k) => {
  const out = [], side = p => k * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]))
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], s = side(p), t = side(q); if (s >= 0) out.push(p); if ((s > 0 && t < 0) || (s < 0 && t > 0)) { const f = s / (s - t); out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]) } }
  return out.length > 2 && Math.abs(area(out)) > 1e-7 ? out : null
}
const boxOf = l => [Math.min(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[0])), Math.max(...l.map(p => p[1]))]

// A chart: a grid of points on a big surface. What the photo shows there, holes closed, and the light where it shows nothing, is worked out on it (light.js)
export class Chart {
  constructor(stock, o, nu, nv, f) { Object.assign(this, { o, nu, nv, first: stock.nodes.length / 6 }); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const [p, n] = f(i / (nu - 1), j / (nv - 1)); stock.nodes.push(p[0], p[1], p[2], n[0], n[1], n[2]) } stock.charts.push(this) }
}

export class Stock {
  constructor() { this.pos = []; this.nor = []; this.src = []; this.lay = []; this.inf = []; this.opt = []; this.idx = []; this.on = []; this.nodes = []; this.charts = []; this.n = 0 }
  put(p, n, lay, o, st, src) {
    const s = src ?? o.copy?.(p, n) ?? p; this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.src.push(s[0], s[1], s[2]); this.lay.push(lay[0], lay[1])
    const flags = (o.never ? 1 : 0) + (o.copy || src ? 2 : 0) + (o.glow !== undefined ? 4 : 0) + (o.stir ? 8 : 0) + (o.dark ? 16 : 0) + (o.pale ? 32 : 0) + (o.ghost ? 64 : 0) + (o.soft ? 128 : 0)
    this.inf.push(o.id ?? 0, o.m ?? 0, flags, Math.round(255 * clamp(o.stir ? o.stir * 5 : o.shine ?? 0))); this.opt.push(o); this.on.push(st ? o.chart : null, st ? st[0] : 0, st ? st[1] : 0); return this.n++
  }
  tri(a, b, c) { this.idx.push(a, b, c) }

  // a surface given by a function of u and v from 0 to 1. chart: with a grid of its own for the light
  // toward: a direction its light side looks to
  sheet(o, nu, nv, f, { flip = false, toward, size = [1, 1], us, vs, skip, chart = false, src } = {}) {
    const all = [], at = (i, j) => all[clamp(i, 0, nu) * (nv + 1) + clamp(j, 0, nv)], first = this.n, U = i => us ? us[i] : i / nu, V = j => vs ? vs[j] : j / nv
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) all.push(f(U(i), V(j)))
    if (toward) { let s = 0; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) s += dot(cross(sub(at(i + 1, j), at(i, j)), sub(at(i, j + 1), at(i, j))), toward); flip = s < 0 }
    const nn = (i, j) => { const n = unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)))); return flip ? [-n[0], -n[1], -n[2]] : n }
    if (chart) { const [cu, cv] = chart === true ? [nu + 1, nv + 1] : chart; o = { ...o, chart: new Chart(this, o, cu, cv, (s, t) => { const i = Math.round(s * nu), j = Math.round(t * nv); return [cu === nu + 1 ? at(i, j) : f(s, t), nn(i, j)] }) } }
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) this.put(at(i, j), nn(i, j), [U(i) * size[0], V(j) * size[1]], o, chart ? [U(i), V(j)] : null, src?.(at(i, j), U(i), V(j)))
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { if (skip?.((U(i) + U(i + 1)) / 2, (V(j) + V(j + 1)) / 2)) continue; const a = first + i * (nv + 1) + j, b = a + nv + 1; this.tri(a, b, a + 1); this.tri(b, b + 1, a + 1) }
    return this
  }

  // a big flat face on a wall: convex outlines (one or several) in [u, v], less convex holes; bulge(u, v) says how far it comes out of its plane there
  wall(o, W, shapes, holes = [], { step = 0.2, w = 0, bulge, chart, lay = [0, 0], src } = {}) {
    const list = (typeof shapes[0][0] === 'number' ? [shapes] : shapes).map(ccw), cuts = holes.map(ccw).map(h => [h, boxOf(h)]), all = boxOf(list.flat()), nu = Math.max(1, Math.ceil((all[2] - all[0]) / step)), nv = Math.max(1, Math.ceil((all[3] - all[1]) / step)), du = (all[2] - all[0]) / nu, dv = (all[3] - all[1]) / nv, N = W.n
    const deep = (u, v) => w + (bulge ? bulge(u, v) : 0), normal = (u, v) => { if (!bulge) return N; const e = 0.05, a = (bulge(u + e, v) - bulge(u - e, v)) / (2 * e), b = (bulge(u, v + e) - bulge(u, v - e)) / (2 * e); return unit([N[0] - W.dx * a, -b, N[2] + W.dd * a]) }
    const c = chart ?? Math.min(step, 0.16), cu = Math.max(2, Math.ceil((all[2] - all[0]) / c) + 1), cv = Math.max(2, Math.ceil((all[3] - all[1]) / c) + 1)
    const mine = { ...o, chart: new Chart(this, o, cu, cv, (s, t) => { const u = all[0] + s * (all[2] - all[0]), v = all[1] + t * (all[3] - all[1]); return [W.at(u, v, deep(u, v)), N] }) }
    const shared = new Map(), corner = (u, v, key) => { if (key !== undefined && shared.has(key)) return shared.get(key); const p = W.at(u, v, deep(u, v)), i = this.put(p, normal(u, v), o.grain === 'v' ? [v + lay[1], u + lay[0]] : [u + lay[0], v + lay[1]], mine, [(u - all[0]) / (all[2] - all[0]), (v - all[1]) / (all[3] - all[1])], src?.(u, v)); if (key !== undefined) shared.set(key, i); return i }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u0 = all[0] + i * du, v0 = all[1] + j * dv, u1 = u0 + du, v1 = v0 + dv, cell = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; let whole = false, bits = []
      for (const s of list) { let p = cell, same = true; for (let k = 0; k < s.length && p; k++) { const q = clip(p, s[k], s[(k + 1) % s.length], 1); if (!q || q.length !== 4 || q.some((a, m) => Math.abs(a[0] - cell[m][0]) + Math.abs(a[1] - cell[m][1]) > 1e-6)) same = false; p = q } if (p) { if (same && p === p) { whole = true; bits = [cell]; break } bits.push(p) } }
      for (const [h, b] of cuts) { if (b[0] >= u1 || b[2] <= u0 || b[1] >= v1 || b[3] <= v0) continue; const next = []; for (let p of bits) for (let k = 0; k < h.length && p; k++) { const out = clip(p, h[k], h[(k + 1) % h.length], -1); if (out) next.push(out); p = clip(p, h[k], h[(k + 1) % h.length], 1) } bits = next; whole = false }
      if (whole) { const a = corner(u0, v0, i * 4096 + j), b = corner(u1, v0, (i + 1) * 4096 + j), c = corner(u1, v1, (i + 1) * 4096 + j + 1), d = corner(u0, v1, i * 4096 + j + 1); this.tri(a, b, c); this.tri(a, c, d) }
      else for (const p of bits) { const k = p.map(q => corner(q[0], q[1])); for (let m = 1; m < k.length - 1; m++) this.tri(k[0], k[m], k[m + 1]) }
    }
    return this
  }

  // the sides of an opening: from the wall's face w1 back to w0, looking inwards
  reveal(o, place, loop, w0, w1, { skip = [], parts = 2 } = {}) {
    const l = ccw(loop), run = [0]; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; run.push(run[i] + Math.hypot(q[0] - p[0], q[1] - p[1])) })
    l.forEach((p, i) => {
      if (skip.includes(i)) return; const q = l[(i + 1) % l.length], A0 = place(...p, w0), n = unit(cross(sub(place(...q, w0), A0), sub(place(...p, w1), A0))), long = run[i + 1] - run[i], m = Math.max(1, Math.round(long / 0.3)), first = this.n
      const inward = place((p[0] + q[0]) / 2 - (q[1] - p[1]), (p[1] + q[1]) / 2 + (q[0] - p[0]), w0), mid = place((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, w0), s = dot(n, sub(inward, mid)) < 0 ? -1 : 1
      for (let a = 0; a <= m; a++) for (let b = 0; b <= parts; b++) { const t = a / m, u = p[0] + (q[0] - p[0]) * t, v = p[1] + (q[1] - p[1]) * t, w = w0 + (w1 - w0) * b / parts; this.put(place(u, v, w), [n[0] * s, n[1] * s, n[2] * s], [run[i] + t * long, w], o) }
      for (let a = 0; a < m; a++) for (let b = 0; b < parts; b++) { const x = first + a * (parts + 1) + b, y = x + parts + 1; this.tri(x, y, x + 1); this.tri(y, y + 1, x + 1) }
    }); return this
  }

  // an outline [[u, v], ...] given thickness from w0 to w1; place turns (u, v, w) into the world; w1 is the side that shows. round: a small worn edge there
  prism(o, outline, place, w0, w1, { round = 0, holes = [], back = true, front = true, smooth = false, step = 0 } = {}) {
    const O = place(0, 0, 0), hand = dot(cross(sub(place(1, 0, 0), O), sub(place(0, 1, 0), O)), sub(place(0, 0, 1), O)) * Math.sign(w1 - w0 || 1), ring = ccw(outline), inner = holes.map(h => [...ccw(h)].reverse()), turn = hand < 0
    const lay = (u, v) => o.grain === 'v' ? [v, u] : [u, v]
    const inset = (l, by) => l.map((p, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; let ax = p[0] - a[0], ay = p[1] - a[1], bx = b[0] - p[0], by_ = b[1] - p[1]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by_) || 1; ax /= la; ay /= la; bx /= lb; by_ /= lb; const nx = -(ay + by_), ny = ax + bx, k = by * 2 / Math.max(0.5, nx * nx + ny * ny); return [p[0] + nx * k, p[1] + ny * k] })
    const W1 = w1 - round * Math.sign(w1 - w0 || 1)
    const face = (loops, w, up) => {
      const all = loops.flat(), k = up !== turn ? 1 : -1, n = unit(cross(sub(place(1, 0, w), place(0, 0, w)), sub(place(0, 1, w), place(0, 0, w)))).map(v => v * k), first = this.n
      if (step && loops.length === 1 && all.length === 4) {
        const [a, b, c, d] = all, nu = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), nv = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / step))
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const s = i / nu, t = j / nv, m = k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t; this.put(place(m(0), m(1), w), n, lay(m(0), m(1)), o) }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const x = first + i * (nv + 1) + j, y = x + nv + 1; this.tri(x, y, x + 1); this.tri(y, y + 1, x + 1) } return
      }
      for (const [u, v] of all) this.put(place(u, v, w), n, lay(u, v), o)
      const v2 = l => l.map(([x, y]) => new THREE.Vector2(x, y)); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(loops[0]), loops.slice(1).map(v2))) this.tri(first + a, first + b, first + c)
    }
    const band = (l, wa, m, wb) => {
      let run = 0; const N = l.length, normal = i => { const j = (i + 1) % N, a = place(...l[i], wa), n = unit(cross(sub(place(...l[j], wa), a), sub(place(...m[i], wb), a))); return turn ? [-n[0], -n[1], -n[2]] : n }
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, long = Math.hypot(l[j][0] - l[i][0], l[j][1] - l[i][1]); if (long < 1e-6) continue; const n = normal(i), na = smooth ? unit(add(n, normal((i + N - 1) % N))) : n, nb = smooth ? unit(add(n, normal(j))) : n, first = this.n, cuts = step ? Math.max(1, Math.round(long / step)) : 1
        for (let c = 0; c <= cuts; c++) { const t = c / cuts, e = t < 0.5 ? na : nb; this.put(place(l[i][0] + (l[j][0] - l[i][0]) * t, l[i][1] + (l[j][1] - l[i][1]) * t, wa), e, [run + long * t, wa], o); this.put(place(m[i][0] + (m[j][0] - m[i][0]) * t, m[i][1] + (m[j][1] - m[i][1]) * t, wb), e, [run + long * t, wb], o) }
        for (let c = 0; c < cuts; c++) { const x = first + c * 2; this.tri(x, x + 2, x + 1); this.tri(x + 2, x + 3, x + 1) } run += long
      }
    }
    const tight = round ? [ring, ...inner].map(l => inset(l, round)) : [ring, ...inner]
    if (front) face(tight, w1, true); if (back) face([ring, ...inner], w0, false)
    for (const [i, l] of [ring, ...inner].entries()) { band(l, w0, l, W1); if (round) band(l, W1, tight[i], w1) }
    return this
  }
  box(o, place, [u0, u1], [v0, v1], [w0, w1], more) { return this.prism(o, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], place, w0, w1, more) }
  // a beam from a to b, its section [wide, high]; up: which way its height goes
  beam(o, a, b, [wide, high], { up = [0, 1, 0], ...more } = {}) { const t = unit(sub(b, a)), s = unit(cross(t, up)), h = cross(s, t), long = Math.hypot(...sub(b, a)); return this.prism({ grain: 'u', ...o }, [[0, -high / 2], [long, -high / 2], [long, high / 2], [0, high / 2]], (u, v, w) => [a[0] + t[0] * u + h[0] * v + s[0] * w, a[1] + t[1] * u + h[1] * v + s[1] * w, a[2] + t[2] * u + h[2] * v + s[2] * w], -wide / 2, wide / 2, { step: 0.4, ...more }) }

  // turned things: a profile [[radius, h], ...] spun about an axis; place turns (a, b, h) into the world. The side to the left of the profile's way is the outer one
  spin(o, place, profile, turns = 20, { arc = [0, 1], inside = false } = {}) {
    const N = profile.length, first = this.n, whole = arc[1] - arc[0] >= 1; let run = 0; const O = place(0, 0, 0), ex = sub(place(1, 0, 0), O), ey = sub(place(0, 1, 0), O), ez = sub(place(0, 0, 1), O), hand = dot(cross(ex, ey), ez) < 0 ? -1 : 1
    for (let j = 0; j < N; j++) {
      const [r, h] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(N - 1, j + 1)]; if (j) run += Math.hypot(r - profile[j - 1][0], h - profile[j - 1][1]); let nr = b[1] - a[1], nh = -(b[0] - a[0]); const l = Math.hypot(nr, nh) || 1; nr /= l; nh /= l; if (inside) { nr = -nr; nh = -nh }
      for (let i = 0; i <= turns; i++) { const t = (arc[0] + (arc[1] - arc[0]) * i / turns) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); this.put(place(r * c, r * s, h), unit([0, 1, 2].map(k => ex[k] * c * nr + ey[k] * s * nr + ez[k] * nh)), [t * Math.max(r, 0.03), run], o) }
    }
    for (let j = 0; j < N - 1; j++) for (let i = 0; i < turns; i++) { const a = first + j * (turns + 1) + i, b = a + turns + 1; this.tri(a, a + 1, b); this.tri(b, a + 1, b + 1) }
    return this
  }

  // a round bar, rope or pipe along points
  tube(o, points, r, turns = 6, { ends = false } = {}) {
    const N = points.length, R = i => Array.isArray(r) ? r[i] : r, first = this.n; let run = 0, last = null
    const frames = points.map((_, i) => { const t = unit(sub(points[Math.min(N - 1, i + 1)], points[Math.max(0, i - 1)])); let s = last ? sub(last, t.map(v => v * dot(last, t))) : cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); s = unit(s); last = s; return [t, s, cross(s, t)] })
    for (let i = 0; i < N; i++) { if (i) run += Math.hypot(...sub(points[i], points[i - 1])); const [, s, b] = frames[i]; for (let j = 0; j <= turns; j++) { const a = j / turns * Math.PI * 2, n = [0, 1, 2].map(k => s[k] * Math.cos(a) + b[k] * Math.sin(a)); this.put(add(points[i], n, R(i)), n, [run, a * R(i)], o) } }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < turns; j++) { const a = first + i * (turns + 1) + j, b = a + turns + 1; this.tri(a, b, a + 1); this.tri(b, b + 1, a + 1) }
    if (ends) for (const [i, s] of [[0, -1], [N - 1, 1]]) { const n = frames[i][0].map(v => v * s), c = this.n; for (let j = 0; j < turns; j++) { const k = (first + i * (turns + 1) + j) * 3; this.put([this.pos[k], this.pos[k + 1], this.pos[k + 2]], n, [this.pos[k], this.pos[k + 1]], o) } for (let j = 1; j < turns - 1; j++) this.tri(c, c + j, c + j + 1) }
    return this
  }
}
// a frame from an origin and three directions of any length
export const frame = (o, a, b, c) => (u, v, w) => [o[0] + a[0] * u + b[0] * v + c[0] * w, o[1] + a[1] * u + b[1] * v + c[1] * w, o[2] + a[2] * u + b[2] * v + c[2] * w]
export const eyeward = p => unit(sub([0, P.eye, 0], p))
