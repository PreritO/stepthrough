// Shared by the things in the yard: a thing's own directions, curved sheets between two edges, wheels.
import { P, clamp, flat, lerp, smoothCurve } from './measure.js'
import { vec } from './shape.js'
import { face } from './light.js'

const { add, sub, dot, cross, unit, mix } = vec
// a thing's own three directions: place(l, h, s) (along, up, to its side), the way back, and where a photo pixel meets one of its planes (axis 0 l, 1 h, 2 s)
export function own(o, f, a) {
  const F = unit(f), u = unit(cross(a, F)), U = u[1] < 0 ? u.map(v => -v) : u, t = unit(cross(F, U)), A = dot(t, a) < 0 ? t.map(v => -v) : t
  const place = (l, h, s = 0) => [0, 1, 2].map(k => o[k] + F[k] * l + U[k] * h + A[k] * s), back = p => { const d = sub(p, o); return [dot(d, F), dot(d, U), dot(d, A)] }
  const eye = back([0, P.eye, 0]), hit = (x, y, axis, v) => { const [a, b] = flat(x, y), r = [a / P.f, -b / P.f, -1], d = [dot(r, F), dot(r, U), dot(r, A)], t = (v - eye[axis]) / d[axis]; return eye.map((e, k) => e + d[k] * t) }
  const on = (x, y, s) => place(...hit(x, y, 2, s)), onL = (x, y, l) => place(...hit(x, y, 0, l)), onH = (x, y, h) => place(...hit(x, y, 1, h))
  return { o, place, back, hit, on, onL, onH, F, U, A }
}
// a rounded curve through points, counted by points (not by length), so that two of them fit each other
export const rail = (points, n = 4) => { const l = smoothCurve(points, n), m = l.length - 1; return t => { const s = clamp(t) * m, i = Math.min(m - 1, s | 0), k = s - i; return l[i].map((v, c) => lerp(v, l[i + 1][c], k)) } }
// a sheet between two edges, crown: how far its middle rises towards dir
export const strip = (S, o, a, b, nu, nv, { crown = 0, dir = [0, 1, 0], toward = dir, size, bump, chart = nu * nv > 60 } = {}) => { const A = a(0), B = a(1), C = b(0), long = Math.hypot(...sub(A, B)), wide = Math.hypot(...sub(A, C)); return S.sheet(o, nu, nv, (u, v) => add(mix(a(u), b(u), v), dir, crown * 4 * v * (1 - v) + (bump ? bump(u, v) : 0)), { toward, chart, size: size ?? [long, Math.max(0.05, wide)] }) }
// the same with an underside of its own
export const skin = (S, o, under, a, b, nu, nv, { crown = 0, dir = [0, 1, 0], thick = 0.006 } = {}) => { strip(S, o, a, b, nu, nv, { crown, dir }); const down = dir.map(v => -v * thick), A = t => add(a(t), down), B = t => add(b(t), down); strip(S, under, A, B, nu, nv, { crown, dir, toward: dir.map(v => -v) }); for (const [p, q] of [[a, A], [b, B]]) strip(S, o, p, q, nu, 1, { toward: sub(p(0.5), q === A ? b(0.5) : a(0.5)) }) }
// a quad that throws light back towards `to`
export const lights = (o, a, b, albedo, to) => dot(cross(a, b), to) < 0 ? face(o, b, a, albedo) : face(o, a, b, albedo)
export const ring = (C, l, h, s, r, axis, n = 20, from = 0, to = 1) => { const e = axis === 'l' ? [[0, 1, 0], [0, 0, 1]] : axis === 's' ? [[1, 0, 0], [0, 1, 0]] : [[1, 0, 0], [0, 0, 1]]; return Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI * 2, c = Math.cos(t) * r, d = Math.sin(t) * r; return C.place(l + e[0][0] * c + e[1][0] * d, h + e[0][1] * c + e[1][1] * d, s + e[0][2] * c + e[1][2] * d) }) }

// a tyre: section half width t, from the rim r to R; deep: knobs on its tread
export function tyre(S, o, pl, R, r, t, { turns = 44, tread = 0 } = {}) {
  const m = (R + r) / 2, k = R - r; S.spin(o, pl, [[r - 0.004, -t * 0.62], [r + k * 0.14, -t * 0.88], [m, -t], [R - k * 0.28, -t * 0.94], [R - k * 0.08, -t * 0.66], [R, -t * 0.26], [R, t * 0.26], [R - k * 0.08, t * 0.66], [R - k * 0.28, t * 0.94], [m, t], [r + k * 0.14, t * 0.88], [r - 0.004, t * 0.62]], turns)
  if (tread) for (let i = 0; i < tread; i++) for (const [h0, h1, off] of [[-0.80, -0.36, 0.5], [-0.25, 0.25, 0], [0.36, 0.80, 0.5]]) { const a = (i + off) / tread * Math.PI * 2, w = Math.PI / tread * 0.62, y = h => R - k * 0.34 * Math.max(0, Math.abs(h) - 0.26) ** 1.6, pt = (g, h, up) => pl((y(h) + up) * Math.cos(a + g * w), (y(h) + up) * Math.sin(a + g * w), h * t), q = [[-1, h0], [1, h0], [1, h1], [-1, h1]], n = unit(sub(pt(0, (h0 + h1) / 2, 1), pt(0, (h0 + h1) / 2, 0))), top = q.map(([g, h]) => S.put(pt(g * 0.86, h0 + (h - h0) * 0.94, 0.007), n, [g * w * R, h * t], o)), low = q.map(([g, h]) => S.put(pt(g, h, -0.002), n, [g * w * R, h * t], o)); S.tri(top[0], top[1], top[2]); S.tri(top[0], top[2], top[3]); for (let j = 0; j < 4; j++) { const l = (j + 1) % 4; S.tri(low[j], low[l], top[l]); S.tri(low[j], top[l], top[j]) } }
}
// a car's wheel with wooden spokes; pl(a, b, h): a along, b up, h outwards
export function woodWheel(S, o, pl, { R = 0.41, r = 0.324, t = 0.05, spokes = 12, phase = 0, drum = 0, tread = 0 } = {}) {
  tyre(S, o.tyre, pl, R, r, t, { tread }); S.spin(o.rim, pl, [[r + 0.002, 0.034], [r - 0.006, 0.040], [r - 0.015, 0.037], [r - 0.021, 0.029], [r - 0.024, 0.025], [r - 0.052, 0.024], [r - 0.056, 0.016], [r - 0.056, -0.016], [r - 0.052, -0.024], [r + 0.002, -0.034]], 44)
  for (let k = 0; k < spokes; k++) { const a = (k / spokes + phase) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), at = (q, h = 0) => pl(q * c, q * d, h); S.tube(o.spoke, [0.06, 0.10, 0.16, 0.22, r - 0.053].map(q => at(q)), [0.023, 0.021, 0.018, 0.0165, 0.020], 7) }
  S.spin(o.hub, pl, [[0.082, -0.032], [0.082, 0.026], [0.078, 0.032], [0.045, 0.036], [0.042, 0.042], [0.040, 0.054], [0.044, 0.058], [0.044, 0.066], [0.036, 0.069], [0.034, 0.090], [0.028, 0.098], [0, 0.100]], 20)
  for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * Math.PI * 2; S.spin(o.hub, (x, y, h) => pl(0.064 * Math.cos(a) + x, 0.064 * Math.sin(a) + y, h), [[0.007, 0.03], [0.007, 0.039], [0, 0.040]], 6) }
  if (drum) S.spin(o.hub, pl, [[0.06, -0.13], [drum, -0.13], [drum, -0.04], [0.06, -0.035]], 24)
}
// a motorcycle's wheel with wire spokes
export function wireWheel(S, o, pl, { R = 0.35, r = 0.288, t = 0.035, spokes = 28, tread = 0 } = {}) {
  tyre(S, o.tyre, pl, R, r, t, { turns: 40, tread }); S.spin(o.rim, pl, [[r + 0.004, 0.024], [r - 0.006, 0.026], [r - 0.010, 0.018], [r - 0.016, 0.004], [r - 0.016, -0.004], [r - 0.010, -0.018], [r - 0.006, -0.026], [r + 0.004, -0.024]], 40)
  S.spin(o.hub, pl, [[0, -0.075], [0.016, -0.074], [0.018, -0.052], [0.042, -0.048], [0.042, -0.042], [0.022, -0.036], [0.022, 0.036], [0.042, 0.042], [0.042, 0.048], [0.018, 0.052], [0.016, 0.074], [0, 0.075]], 14)
  for (let k = 0; k < spokes; k++) { const a = k / spokes * Math.PI * 2, b = a + (k % 4 < 2 ? 1 : -1) * 0.42, s = k % 2 ? 1 : -1; S.tube({ ...o.rim, never: true, tone: 0.9 }, [pl(0.04 * Math.cos(b), 0.04 * Math.sin(b), s * 0.045), pl((r - 0.012) * Math.cos(a), (r - 0.012) * Math.sin(a), 0)], 0.0019, 3) }
}
