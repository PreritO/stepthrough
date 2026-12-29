// Mouldings: a profile drawn along a wall. Each of its faces is a piece of its own, flat and with sharp edges, so that the light, the photo's tone and the worn arrises
// (see joinery() in plate.js) fall on every one of them by itself.
import * as THREE from 'three'

// profile: [how far out of the wall, how high], from its top at the wall outwards and down to its foot at the wall
export function sweep(profile, u0, u1) {
  const at = [], normal = [], index = [], put = (u, [w, v], n) => { at.push(u, v, w); normal.push(...n); return at.length / 3 - 1 }
  for (let i = 0; i + 1 < profile.length; i++) {
    const p = profile[i], q = profile[i + 1], dw = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(dw, dv); if (l < 1e-4) continue
    const n = [0, dw / l, -dv / l], a = put(u0, q, n), b = put(u1, q, n), c = put(u1, p, n), d = put(u0, p, n); index.push(a, b, c, a, c, d)
  }
  // its two ends show the profile
  const outline = profile.map(p => new THREE.Vector2(...p)), faces = THREE.ShapeUtils.triangulateShape(outline, [])
  for (const [u, way] of [[u0, -1], [u1, 1]]) {
    const first = at.length / 3; for (const p of profile) put(u, p, [way, 0, 0])
    for (const [a, b, c] of faces) { const A = profile[a], B = profile[b], C = profile[c], turn = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]); index.push(...((turn > 0) === (way > 0) ? [first + a, first + b, first + c] : [first + a, first + c, first + b])) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index); return g
}

// The cornice over the shops, measured in the photo at x 2400 on the right front and x 1600 on the left: weathered top, crown, bead, corona, a deep soffit that lies black
// under them in the afternoon, then an ovolo with a bright fillet and a plain band. Heights from its top
export const CORNICE = [[0, 0.03], [0.335, -0.095], [0.335, -0.163], [0.302, -0.168], [0.302, -0.185], [0.316, -0.187], [0.316, -0.209], [0.268, -0.214], [0.268, -0.252], [0.288, -0.256], [0.288, -0.340], [0.150, -0.348], [0.150, -0.452],
  [0.163, -0.456], [0.186, -0.493], [0.199, -0.495], [0.199, -0.514], [0.182, -0.540], [0.118, -0.546], [0.118, -0.590], [0.132, -0.593], [0.132, -0.668], [0.055, -0.674], [0.055, -0.712], [0, -0.716]]

// A lathe rounds off every corner of what it turns. A point given twice stays sharp
export const crisp = points => { const out = [points[0]]; for (let i = 1; i + 1 < points.length; i++) { const [a, b, c] = [points[i - 1], points[i], points[i + 1]], x = b[0] - a[0], y = b[1] - a[1], X = c[0] - b[0], Y = c[1] - b[1]; out.push(b); if ((x * X + y * Y) / (Math.hypot(x, y) * Math.hypot(X, Y)) < 0.86) out.push(b) } out.push(points.at(-1)); return out }

// ribs that run down a turned bowl from its rim to its middle: points as for the lathe, [how far out, how high]
export function ribs(points, many, wide, proud) {
  const at = [], normal = [], index = []
  for (let k = 0; k < many; k++) {
    const a = (k + 0.5) / many * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), spot = ([r, y], side, n) => { at.push(s * r + c * side, y, c * r - s * side); normal.push(s * n[0] + c * n[2], n[1], c * n[0] - s * n[2]); return at.length / 3 - 1 }
    for (let i = 0; i + 1 < points.length; i++) {
      const p = points[i], q = points[i + 1], dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy); if (l < 1e-4) continue
      const n = [-dy / l, dr / l], P = [p[0] + n[0] * proud, p[1] + n[1] * proud], Q = [q[0] + n[0] * proud, q[1] + n[1] * proud], h = wide / 2, low = [n[0], n[1], 0]
      { const A = spot(P, -h, low), B = spot(P, h, low), C = spot(Q, h, low), D = spot(Q, -h, low); index.push(A, C, B, A, D, C) }
      for (const w of [-1, 1]) { const m = [0, 0, w], A = spot(p, h * w, m), B = spot(P, h * w, m), C = spot(Q, h * w, m), D = spot(q, h * w, m); w > 0 ? index.push(A, B, C, A, C, D) : index.push(A, C, B, A, D, C) }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index); return g
}
