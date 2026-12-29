// The one light of the church. Where the photo shows a wall, its brightness there is taken as it is; that, the windows and the gaps are the lamps. What they
// throw on everything the photo doesn't show is worked out once: patches of about 0.8 m that light each other, some rounds of it, then a loose grid of points
// in the room that remember the light from six sides. A Chart is a surface's own map of colours: taken from the photo where it was seen,
// closed over holes from round about, and beyond them lit by the grid, in the photo's own proportion.
import * as THREE from 'three'
import { toPhoto, P } from './measure.js'
import { shared, swatchAt } from './plate.js'

const AW = 2048, AH = 1536
let shelves = [], floorAt = 1
export const charts = []
export class Chart {
  // world(s, t) gives [place, normal]; st(place, uv) the way back; albedo: its colour, if the photo can't tell; radiates: lights others; lone: only the photo's colours,
  // nothing worked out; fine: as sharp as the photo (2: seen through a lattice); mend(place): other places on it that look the same, for what is hidden; like: a chart whose proportion it takes over
  constructor({ id, nu, nv, world, st, albedo = [0.6, 0.55, 0.48], radiates = false, area = 0, lone = false, fine = false, mend, like, per = 8, off, hop, shade, least, every }) {          // (every: the shade falls on what was seen too)          // (off: how far from other things' edges a pixel must be to be believed; shade: corners the grid is too loose for)          // (per: so many of its cells to a patch)
    let s = shelves.find(s => s.h >= nv && s.h < nv * 2.3 && s.x + nu + 3 < AW); if (!s) { s = { x: 1, y: floorAt, h: nv }; floorAt += nv + 3; shelves.push(s) }
    Object.assign(this, { id, nu, nv, world, st, albedo, radiates, area, lone, fine, mend, like, per, off, hop, shade, least, every, x: s.x, y: s.y, T: null }); s.x += nu + 3; charts.push(this)
    if (floorAt > AH) console.warn('atlas is full: ' + floorAt)
  }
  place(p, uv) { const [s, t] = this.st(p, uv); return [(this.x + 0.5 + Math.min(1, Math.max(0, s)) * (this.nu - 1)) / AW, (this.y + 0.5 + Math.min(1, Math.max(0, t)) * (this.nv - 1)) / AH] }
  tone(p) { const [s, t] = this.st(p), x = Math.min(0.9999, Math.max(0, s)) * (this.nu - 1), y = Math.min(0.9999, Math.max(0, t)) * (this.nv - 1), i = x | 0, j = y | 0, u = x - i, v = y - j, n = this.nu, T = this.T; return [0, 1, 2].map(k => (T[(j * n + i) * 3 + k] * (1 - u) + T[(j * n + i + 1) * 3 + k] * u) * (1 - v) + (T[((j + 1) * n + i) * 3 + k] * (1 - u) + T[((j + 1) * n + i + 1) * 3 + k] * u) * v) }
}

// holes closed: averages of ever larger squares, and back
function closeHoles(R, W, w, h) {
  if (w <= 1 && h <= 1) return; const w2 = Math.max(1, (w + 1) >> 1), h2 = Math.max(1, (h + 1) >> 1), R2 = new Float32Array(w2 * h2 * 3), W2 = new Float32Array(w2 * h2)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * w + i, b = (j >> 1) * w2 + (i >> 1), k = W[a]; if (k > 0) { W2[b] += k; for (let c = 0; c < 3; c++) R2[b * 3 + c] += R[a * 3 + c] * k } }
  for (let b = 0; b < W2.length; b++) if (W2[b] > 0) { for (let c = 0; c < 3; c++) R2[b * 3 + c] /= W2[b]; W2[b] = Math.min(1, W2[b]) }
  closeHoles(R2, W2, w2, h2)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * w + i, k = Math.min(1, W[a]); if (k >= 1) continue; const x = Math.min(w2 - 1, Math.max(0, i / 2 - 0.25)), y = Math.min(h2 - 1, Math.max(0, j / 2 - 0.25)), x0 = x | 0, y0 = y | 0, x1 = Math.min(w2 - 1, x0 + 1), y1 = Math.min(h2 - 1, y0 + 1), u = x - x0, v = y - y0
    for (let c = 0; c < 3; c++) R[a * 3 + c] = R[a * 3 + c] * k + (1 - k) * ((R2[(y0 * w2 + x0) * 3 + c] * (1 - u) + R2[(y0 * w2 + x1) * 3 + c] * u) * (1 - v) + (R2[(y1 * w2 + x0) * 3 + c] * (1 - u) + R2[(y1 * w2 + x1) * 3 + c] * u) * v); W[a] = 1 }
}

// how many metres each cell of a chart is from what the photo shows
function reach(h) {
  const o = h.world(0, 0)[0], cell = (s, t) => { const [p] = h.world(s, t); return Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) }, cu = cell(1 / (h.nu - 1), 0), cv = cell(0, 1 / (h.nv - 1)), D = Float32Array.from(h.W, w => w ? 0 : 9)
  for (let j = 0; j < h.nv; j++) for (let i = 0; i < h.nu; i++) { const k = j * h.nu + i; if (i) D[k] = Math.min(D[k], D[k - 1] + cu); if (j) D[k] = Math.min(D[k], D[k - h.nu] + cv) }
  for (let j = h.nv - 1; j >= 0; j--) for (let i = h.nu - 1; i >= 0; i--) { const k = j * h.nu + i; if (i < h.nu - 1) D[k] = Math.min(D[k], D[k + 1] + cu); if (j < h.nv - 1) D[k] = Math.min(D[k], D[k + h.nu] + cv) }
  return D
}

// what a cord, a candle or a thin bar hides of a painting: drawn straight across the gap, the shortest way, from the colours on both its sides
function bridge(h) {
  const o = h.world(0, 0)[0], cell = (s, t) => { const [p] = h.world(s, t); return Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) }, cu = cell(1 / (h.nu - 1), 0), cv = cell(0, 1 / (h.nv - 1)), W = h.W.slice(), WIDE = 0.11
  const ways = [[1, 0], [0, 1], [1, 1], [1, -1], [2, 1], [1, 2], [2, -1], [1, -2]].map(([a, b]) => [a, b, Math.hypot(a * cu, b * cv)])
  const find = (i, j, a, b, long) => { for (let n = 1; n * long < WIDE; n++) { const x = i + a * n, y = j + b * n; if (x < 0 || y < 0 || x >= h.nu || y >= h.nv) return 0; if (W[y * h.nu + x]) return n } return 0 }
  for (let j = 0; j < h.nv; j++) for (let i = 0; i < h.nu; i++) {
    const k = j * h.nu + i; if (W[k]) continue; let best = WIDE, from = -1, to = -1, t = 0
    for (const [a, b, long] of ways) { const n = find(i, j, -a, -b, long); if (!n) continue; const m = find(i, j, a, b, long); if (m && (n + m) * long < best) { best = (n + m) * long; from = k - n * (b * h.nu + a); to = k + m * (b * h.nu + a); t = n / (n + m) } }
    if (from >= 0) { for (let c = 0; c < 3; c++) h.K[k * 3 + c] = h.K[from * 3 + c] * (1 - t) + h.K[to * 3 + c] * t; h.W[k] = 1 }
  }
}

let photo, grid, blockers = []
const LW = 2048, LH = 1603, line = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c < 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4) })
const low = (px, py, r = 2) => { const X = Math.min(LW - 1 - r, Math.max(r, Math.round(px / 2 - 0.5))), Y = Math.min(LH - 1 - r, Math.max(r, Math.round(py / 2 - 0.5))), s = [0, 0, 0]; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = ((Y + j) * LW + X + i) * 4; for (let c = 0; c < 3; c++) s[c] += line[photo[k + c]] } const n = (2 * r + 1) ** 2; s[0] /= n; s[1] /= n; s[2] /= n; return s }

const blocked = (a, b) => { for (const [lo, hi] of blockers) { let t0 = 0.02, t1 = 0.98; for (let k = 0; k < 3 && t0 < t1; k++) { const d = b[k] - a[k]; if (Math.abs(d) < 1e-6) { if (a[k] < lo[k] || a[k] > hi[k]) t0 = 2; continue } let p = (lo[k] - a[k]) / d, q = (hi[k] - a[k]) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q) } if (t0 < t1) return true } return false }
const G = { x0: -4.0, y0: 0.15, z0: -20.6, step: 0.7, nx: 12, ny: 12, nz: 34 }

// light falling at p on a face looking along n
export function lightAt(p, n) {
  const g = grid, x = Math.min(G.nx - 1.001, Math.max(0, (p[0] + n[0] * 0.2 - G.x0) / G.step)), y = Math.min(G.ny - 1.001, Math.max(0, (p[1] + n[1] * 0.2 - G.y0) / G.step)), z = Math.min(G.nz - 1.001, Math.max(0, (p[2] + n[2] * 0.2 - G.z0) / G.step)), i = x | 0, j = y | 0, l = z | 0, u = x - i, v = y - j, w = z - l, out = [0, 0, 0]
  const sx = (n[0] > 0 ? 0 : 1) * 3, sy = (n[1] > 0 ? 2 : 3) * 3, sz = (n[2] > 0 ? 4 : 5) * 3, a = n[0] * n[0], b = n[1] * n[1], c = n[2] * n[2]
  for (let q = 0; q < 8; q++) { const f = (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w); if (f < 1e-4) continue; const at = (((l + (q >> 2)) * G.ny + j + ((q >> 1) & 1)) * G.nx + i + (q & 1)) * 18; for (let k = 0; k < 3; k++) out[k] += f * (a * g[at + sx + k] + b * g[at + sy + k] + c * g[at + sz + k]) }
  return out
}

export async function lightRoom(image, mask, lamps, boxes, { report, nap }) {
  blockers = boxes; const c = document.createElement('canvas'); c.width = LW; c.height = LH; const g2 = c.getContext('2d', { willReadFrequently: true }); g2.imageSmoothingQuality = 'high'; g2.drawImage(image, 0, 0, LW, LH); photo = g2.getImageData(0, 0, LW, LH).data; c.width = c.height = 0
  const { w: MW, h: MH, seen } = mask, clear = (px, py, id, r, hop) => { const X = Math.round(px / 2 - 0.5), Y = Math.round(py / 2 - 0.5); if (X < r || Y < r || X >= MW - r || Y >= MH - r) return false; for (let b = -r; b <= r; b += hop) for (let a = -r; a <= r; a += hop) if (seen[((Y + b) * MW + X + a) * 4] !== id) return false; return true }
  const facing = (p, n) => p[2] < -1 && n[0] * -p[0] + n[1] * (P.eye - p[1]) + n[2] * -p[2] > 0
  // what the photo knows of each chart
  for (const h of charts) {
    h.K = new Float32Array(h.nu * h.nv * 3); h.W = new Float32Array(h.nu * h.nv); const r = h.off ?? (h.fine === 2 ? 2 : h.fine ? 3 : 4), hop = h.hop ? h.hop : h.off ? 3 : h.fine === 2 ? 2 : h.fine ? 3 : 2
    const look = (p, k) => { const [x, y] = toPhoto(p[0], p[1], p[2]); if (!clear(x, y, h.id, r, hop)) return false; const t = low(x, y, h.fine ? 0 : 2); if (h.least && t[1] < h.least(p)) return false; h.K[k] = t[0]; h.K[k + 1] = t[1]; h.K[k + 2] = t[2]; return true }
    for (let j = 0; j < h.nv; j++) for (let i = 0; i < h.nu; i++) { const k = j * h.nu + i, [p, n] = h.world(i / (h.nu - 1), j / (h.nv - 1)); if (facing(p, n) && look(p, k * 3)) h.W[k] = 1 }
    if (h.fine === true) bridge(h)
    if (!h.mend) continue          // holes narrower than some centimetres close by themselves; wider ones take the like of it from elsewhere
    const D = reach(h)
    // how much brighter the place itself is than its like elsewhere: known where both were seen, and carried on from there
    const Q = 12, gu = Math.ceil(h.nu / Q), gv = Math.ceil(h.nv / Q), E = new Float32Array(gu * gv * 3), V = new Float32Array(gu * gv), at = (i, j) => h.mend(h.world(i / (h.nu - 1), j / (h.nv - 1))[0])
    for (let j = 1; j < h.nv; j += 3) for (let i = 1; i < h.nu; i += 3) { const k = j * h.nu + i; if (!h.W[k]) continue; const [q] = at(i, j); if (!q) continue; const [x, y] = toPhoto(q[0], q[1], q[2]); if (!clear(x, y, h.id, r, hop)) continue; const t = low(x, y, 2), [p] = h.world(i / (h.nu - 1), j / (h.nv - 1)), [X, Y] = toPhoto(p[0], p[1], p[2]), s = low(X, Y, 2), g = (j / Q | 0) * gu + (i / Q | 0); V[g]++; for (let c = 0; c < 3; c++) E[g * 3 + c] += Math.log((s[c] + 0.004) / (t[c] + 0.004)) }
    for (let g = 0; g < V.length; g++) if (V[g]) { for (let c = 0; c < 3; c++) E[g * 3 + c] /= V[g]; V[g] = Math.min(1, V[g] / 8) } closeHoles(E, V, gu, gv)
    for (let j = 0; j < h.nv; j++) for (let i = 0; i < h.nu; i++) {
      const k = j * h.nu + i; if (D[k] <= 0.03) continue
      for (const q of at(i, j)) if (look(q, k * 3)) { h.W[k] = 1; const x = Math.min(gu - 1.001, Math.max(0, i / Q - 0.5)), y = Math.min(gv - 1.001, Math.max(0, j / Q - 0.5)), a = x | 0, b = y | 0, u = x - a, v = y - b, e = (a, b, c) => E[(b * gu + a) * 3 + c]; for (let c = 0; c < 3; c++) h.K[k * 3 + c] *= Math.exp(Math.max(-0.9, Math.min(0.9, (e(a, b, c) * (1 - u) + e(a + 1, b, c) * u) * (1 - v) + (e(a, b + 1, c) * (1 - u) + e(a + 1, b + 1, c) * u) * v))); break }
    }
  }
  await nap()
  // patches
  const B = []; for (const h of charts) if (h.radiates) {
    const pu = Math.max(1, Math.round(h.nu / h.per)), pv = Math.max(1, Math.round(h.nv / h.per))
    for (let b = 0; b < pv; b++) for (let a = 0; a < pu; a++) {
      const s = (a + 0.5) / pu, t = (b + 0.5) / pv, [p, n] = h.world(s, t), sum = [0, 0, 0]; let known = 0, all = 0
      for (let j = Math.floor(b * h.nv / pv); j < Math.floor((b + 1) * h.nv / pv); j++) for (let i = Math.floor(a * h.nu / pu); i < Math.floor((a + 1) * h.nu / pu); i++) { all++; const k = j * h.nu + i; if (h.W[k]) { known++; for (let c = 0; c < 3; c++) sum[c] += h.K[k * 3 + c] } }
      const fixed = known > all * 0.3; B.push({ p, n, area: h.area / pu / pv, b: fixed ? sum.map(v => v / known) : [0, 0, 0], fixed, albedo: h.albedo })
    }
  }
  for (const l of lamps) B.push({ ...l, fixed: true })
  const N = B.length, form = new Float32Array(N * N)
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    const a = B[i], b = B[j], dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2], ca = dx * a.n[0] + dy * a.n[1] + dz * a.n[2], cb = -(dx * b.n[0] + dy * b.n[1] + dz * b.n[2]); if (ca <= 0 || cb <= 0) continue
    const r2 = dx * dx + dy * dy + dz * dz, k = ca * cb / (r2 * (Math.PI * r2)); if (k * 0.8 < 2e-5 || blocked(a.p, b.p)) continue; form[i * N + j] = Math.min(0.5, k * b.area / (1 + k * b.area)); form[j * N + i] = Math.min(0.5, k * a.area / (1 + k * a.area))
  }
  for (let round = 0; round < 6; round++) for (let i = 0; i < N; i++) { const a = B[i]; if (a.fixed) continue; let r = 0, g = 0, b = 0; for (let j = 0; j < N; j++) { const f = form[i * N + j]; if (f) { const q = B[j].b; r += f * q[0]; g += f * q[1]; b += f * q[2] } } a.b = [r * a.albedo[0], g * a.albedo[1], b * a.albedo[2]] }
  await nap()
  // the grid
  const gd = grid = new Float32Array(G.nx * G.ny * G.nz * 18)
  for (let l = 0; l < G.nz; l++) for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) {
    const at = ((l * G.ny + j) * G.nx + i) * 18, p = [G.x0 + i * G.step, G.y0 + j * G.step, G.z0 + l * G.step]
    for (const q of B) {
      const bright = q.b[0] + q.b[1] + q.b[2]; if (bright < 1e-4) continue; const dx = q.p[0] - p[0], dy = q.p[1] - p[1], dz = q.p[2] - p[2], cb = -(dx * q.n[0] + dy * q.n[1] + dz * q.n[2]); if (cb <= 0) continue
      const r2 = dx * dx + dy * dy + dz * dz + 0.05, r = Math.sqrt(r2), k = cb / r * q.area / (Math.PI * r2 + q.area); if (k * bright < 2e-5 || (blockers.length && blocked(p, q.p))) continue
      for (let c = 0; c < 3; c++) { const v = k * q.b[c] / r; if (dx > 0) gd[at + c] += v * dx; else gd[at + 3 + c] -= v * dx; if (dy > 0) gd[at + 6 + c] += v * dy; else gd[at + 9 + c] -= v * dy; if (dz > 0) gd[at + 12 + c] += v * dz; else gd[at + 15 + c] -= v * dz }
    }
  }
  await nap()
  // each chart: as seen, or as the grid lights it, in the proportion of what was seen nearest
  const half = new Uint16Array(AW * Math.min(AH, floorAt + 2) * 4), rows = half.length / 4 / AW, to = THREE.DataUtils.toHalfFloat, one = to(1)
  for (const h of charts) {
    const n = h.nu * h.nv, M = new Float32Array(n * 3), R = new Float32Array(n * 3), W = Float32Array.from(h.W); let count = 0; const mean = [0, 0, 0]
    for (let j = 0; j < h.nv; j++) for (let i = 0; i < h.nu; i++) { const k = j * h.nu + i; let e = [1, 1, 1]; if (!h.lone) { const [p, m] = h.world(i / (h.nu - 1), j / (h.nv - 1)); e = lightAt(p, m) } for (let c = 0; c < 3; c++) { M[k * 3 + c] = Math.max(1e-4, e[c] * h.albedo[c]); if (W[k]) mean[c] += R[k * 3 + c] = Math.log(Math.max(1e-4, h.K[k * 3 + c]) / M[k * 3 + c]) } count += W[k] }
    h.mean = h.like ? h.like.mean : mean.map(v => v / Math.max(1, count)); if (report) console.warn(`CHART ${h.id} ${h.nu}x${h.nv} seen ${(count / n * 100).toFixed(0)}% photo/model ${h.mean.map(v => Math.exp(v).toFixed(2))}`)
    // near to what was seen its own colour simply goes on; further off the worked-out light has its say
    const go = !h.like && count && !h.lone ? new Float32Array(n * 3) : null, D = go && reach(h); if (go) { for (let k = 0; k < n; k++) if (W[k]) for (let c = 0; c < 3; c++) go[k * 3 + c] = Math.log(Math.max(1e-4, h.K[k * 3 + c])); closeHoles(go, Float32Array.from(W), h.nu, h.nv) }
    const veiled = h.fine === 2; if (veiled) for (let k = 0; k < n; k++) W[k] *= 0.1          // through the lattice only crumbs were seen: their mean
    if (h.like) for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) R[k * 3 + c] = h.mean[c]; else if (count) closeHoles(R, W, h.nu, h.nv); h.T = new Float32Array(n * 3)
    for (let k = 0; k < n; k++) { const f = go ? Math.exp(-((D[k] / 0.9) ** 2)) : 0; for (let c = 0; c < 3; c++) h.T[k * 3 + c] = h.W[k] && !h.like && !veiled ? h.K[k * 3 + c] : Math.exp(Math.log(M[k * 3 + c]) * (1 - f) + Math.max(-6, Math.min(4, R[k * 3 + c])) * (1 - f) + (f ? go[k * 3 + c] * f : 0)) }
    if (h.shade) for (let k = 0; k < n; k++) if (h.every || !h.W[k]) { const s = h.shade(h.world((k % h.nu) / (h.nu - 1), Math.floor(k / h.nu) / (h.nv - 1))[0]); for (let c = 0; c < 3; c++) h.T[k * 3 + c] *= s }
    for (let j = -1; j <= h.nv; j++) for (let i = -1; i <= h.nu; i++) { const k = Math.min(h.nv - 1, Math.max(0, j)) * h.nu + Math.min(h.nu - 1, Math.max(0, i)), o = ((h.y + j) * AW + h.x + i) * 4; if (h.y + j >= rows) continue; for (let c = 0; c < 3; c++) half[o + c] = to(Math.min(60, h.T[k * 3 + c])); half[o + 3] = one }
    h.K = h.W = null; if (h.lone) h.T = null
  }
  const t = new THREE.DataTexture(half, AW, rows, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; shared.atlas.value = t; shared.fit.value = AH / rows
}
export const letGo = () => { photo = null; for (const h of charts) h.T = null }

// how each corner's copy or swatch is relit, for a finished stock and its mesh. Its brightness follows the light; of the light's colour only a part, since the
// photo's shadows are not as coloured as the sum of the walls around would have them
export function relight(stock, geometry) {
  const tint = geometry.attributes.tint.array, { pos, nor, src, opt, inf } = stock, sw = new Map(), lum = v => v[0] * 0.3 + v[1] * 0.6 + v[2] * 0.1
  for (let i = 0; i < stock.n; i++) {
    const o = opt[i], which = inf[i * 4 + 1]; if (o.glow) { tint.set(typeof o.glow === 'function' ? o.glow([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]) : o.glow, i * 3); continue } if (o.chart && !o.copy) continue
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], n = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]], q = [src[i * 3], src[i * 3 + 1], src[i * 3 + 2]]; let a, b, most = o.most ?? 4
    if (o.copy) { a = o.chart.tone(p); const [x, y] = toPhoto(...q); b = low(x, y, 6); most = 8 }
    else if (which) { a = lightAt(p, n); b = sw.get(which); if (!b) { const s = swatchAt(which); b = lightAt(s.p, s.n).map(v => v / s.gain); sw.set(which, b) } }
    else { if (p[0] === q[0] && p[1] === q[1] && p[2] === q[2]) continue; a = lightAt(p, n); const e = [-q[0], P.eye - q[1], -q[2]], m = n[0] * e[0] + n[1] * e[1] + n[2] * e[2] < 0 ? [n[0], n[1], -n[2]] : n; b = lightAt(q, m) }
    const dim = (typeof o.dim === 'function' ? o.dim(p, n) : o.dim) ?? 1, l = lum(a) / Math.max(lum(b), 1e-3), keep = o.copy ? 1 : 0.35; for (let c = 0; c < 3; c++) { const r = a[c] / Math.max(b[c], 1e-3); tint[i * 3 + c] = Math.min(most, Math.max(0.05, l * (1 - keep) + r * keep)) * dim * (o.tone?.[c] ?? 1) }
  }
  geometry.attributes.tint.needsUpdate = true; stock.opt = stock.pos = stock.nor = stock.src = stock.lay = stock.map = stock.inf = stock.idx = null
}
