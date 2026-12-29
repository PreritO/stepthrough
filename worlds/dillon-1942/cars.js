// Cars of about 1936 to 1941, a motorcycle and a hydrant. Metres; a car's front is at z 0, its tail at -length.
// A body is two smooth volumes, one on the other. Windows, seams, mouldings, grille and handles are laid onto their surfaces.
import * as THREE from 'three'

const V = (x, y, z) => new THREE.Vector3(x, y, z)

// a smooth curve through [s, a, b, c...], read off at any s
function track(rows) {
  const n = rows.length, slope = i => rows.map((_, k) => { const a = rows[Math.max(0, k - 1)], b = rows[Math.min(n - 1, k + 1)]; return (b[i] - a[i]) / (b[0] - a[0]) }), slopes = rows[0].map((_, i) => slope(i))
  return s => {
    let k = 0; while (k < n - 2 && s > rows[k + 1][0]) k++
    const a = rows[k], b = rows[k + 1], h = b[0] - a[0], t = Math.max(0, Math.min(1, (s - a[0]) / h)), t2 = t * t, t3 = t2 * t
    return a.map((_, i) => (2 * t3 - 3 * t2 + 1) * a[i] + (t3 - 2 * t2 + t) * h * slopes[i][k] + (3 * t2 - 2 * t3) * b[i] + (t3 - t2) * h * slopes[i][k + 1])
  }
}
// rows: [s, half width, bottom, top]; power: how square the section is
function volume(rows, power, length) {
  const at = track(rows), first = rows[0][0], last = rows[rows.length - 1][0]
  const half = (s, y) => { const [, w, lo, hi] = at(s), v = Math.min(1, Math.abs((y - (lo + hi) / 2) / ((hi - lo) / 2))); return w * (1 - v ** power) ** (1 / power) }
  let grid = null
  return {
    half,
    // the very spot on the facets of its mesh at s, y, and the direction they are given there: what is laid on the body has to follow those and not the
    // smooth shape they stand for, or it dips under them and out again. After mesh()
    on(s, y, side, off = 0) {
      const { rings, round, P, N, S } = grid, q = round / 4; let r = 0; while (r < rings - 1 && s > S[r + 1]) r++
      const t = Math.max(0, Math.min(1, (s - S[r]) / (S[r + 1] - S[r]))), a = r * (round + 1)
      const mix = (A, c, k) => { const i = Math.floor(c), u = c - i, j = a + (i < 0 ? i + round : i), b = j + round + 1, at = v => A[v * 3 + k]; return t + u <= 1 ? at(j) + t * (at(b) - at(j)) + u * (at(j + 1) - at(j)) : at(b + 1) + (1 - t) * (at(j + 1) - at(b + 1)) + (1 - u) * (at(b) - at(b + 1)) }
      let low = side > 0 ? -q : 3 * q, high = q; for (let i = 0; i < 24; i++) { const m = (low + high) / 2; if (mix(P, m, 1) < y) low = m; else high = m }
      const c = Math.max(-q, Math.min((low + high) / 2, 3 * q - 1e-6)), n = V(mix(N, c, 0), mix(N, c, 1), mix(N, c, 2)).normalize(); return { p: V(mix(P, c, 0), mix(P, c, 1), mix(P, c, 2)).addScaledVector(n, off), n }
    },
    // the surface straight out sideways at s, y
    side: (s, y, side, off = 0) => V(side * (half(s, y) + off), y, -s * length),
    // the surface met coming from the front (way 1) or the back (way -1) at x, y, looked for between s0 (outside) and s1 (inside)
    end: (x, y, s0, s1, off = 0) => { let a = s0, b = s1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (Math.abs(x) < half(m, y)) b = m; else a = m } return V(x, y, -b * length + (s0 < s1 ? off : -off)) },
    // the top at s, x
    top: (s, x, off = 0) => { const [, w, lo, hi] = at(s); return V(x, (lo + hi) / 2 + (hi - lo) / 2 * (1 - Math.min(1, Math.abs(x / w)) ** power) ** (1 / power) + off, -s * length) },
    mesh(rings = 42, round = 44) {
      const p = [], index = [], S = []
      for (let r = 0; r <= rings; r++) {
        const even = r / rings, s = first + (last - first) * (0.35 * even + 0.65 * (0.5 - 0.5 * Math.cos(even * Math.PI))), [, w, lo, hi] = at(s); S.push(s)      // closer together at nose and tail
        for (let i = 0; i <= round; i++) { const a = i / round * Math.PI * 2, bend = v => Math.sign(v) * Math.abs(v) ** (2 / power); p.push(bend(Math.cos(a)) * w, (lo + hi) / 2 + bend(Math.sin(a)) * (hi - lo) / 2, -s * length) }
      }
      for (let r = 0; r < rings; r++) for (let i = 0; i < round; i++) { const a = r * (round + 1) + i, b = a + round + 1; index.push(a, b, a + 1, a + 1, b, b + 1) }
      for (const [start, flip] of [[0, false], [rings * (round + 1), true]]) for (let i = 1; i < round - 1; i++) index.push(...(flip ? [start, start + i + 1, start + i] : [start, start + i, start + i + 1]))
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals(); grid = { rings, round, P: g.attributes.position.array, N: g.attributes.normal.array, S }; return g
    }
  }
}
// what the paint has drawn on it at each corner, see vLay in plate.js: of(x, y, z, i) gives both numbers
const laid = (g, of) => { const P = g.attributes.position.array, n = P.length / 3, a = new Int16Array(n * 2); for (let i = 0; i < n; i++) { const [x, y] = of(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], i); a[i * 2] = Math.round(x * 32767); a[i * 2 + 1] = Math.round(y * 32767) } g.setAttribute('lay', new THREE.BufferAttribute(a, 2, true)); return g }
const SEAM = 0.25, BEAD = 0.5, STRIP = 0.75, WIDE = 0.012          // kinds of band, and half their width: wide enough that far.js, which draws small things together from 14 m on, leaves both edges alone
// a band laid on a body. rows: from its lower or left edge to the other one, two spots or three, each { p, n } as on() gives them; facing: which way it is to be seen from
function band(rows, code, facing, half = WIDE, shade = () => 0) {
  const p = [], n = [], index = [], lay = [], m = rows[0].length
  for (const row of rows) row.forEach((e, k) => { p.push(e.p.x, e.p.y, e.p.z); n.push(e.n.x, e.n.y, e.n.z); lay.push([code + half * (k / (m - 1) * 2 - 1), shade(e.p)]) })
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k; index.push(a, a + m, a + 1, a + 1, a + m, a + m + 1) }
  const [A, B, C] = [0, m, 1].map(i => V(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); if (B.sub(A).cross(C.sub(A)).dot(facing) < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(index); return laid(g, (x, y, z, i) => lay[i])
}
// a pane with rounded corners, laid on a surface: onto(u, v) gives the place for each point of [centre u, centre v, half width,
// half height, lean]; out: roughly which way it faces
function pane(onto, [cu, cv, hu, hv, lean = 0], out, corner = 5) {
  const rim = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, b = v => Math.sign(v) * Math.abs(v) ** (2 / corner); return [b(Math.cos(a)) * hu, b(Math.sin(a)) * hv] })
  const spot = ([u, v], k) => onto(cu + u * k + lean * v * k, cv + v * k), p = [spot([0, 0], 0)], index = [], rings = 4
  for (let r = 1; r <= rings; r++) for (const q of rim) p.push(spot(q, r / rings))
  const at = (r, i) => r ? 1 + (r - 1) * 40 + i % 40 : 0
  for (let i = 0; i < 40; i++) { index.push(0, at(1, i), at(1, i + 1)); for (let r = 1; r < rings; r++) index.push(at(r, i), at(r + 1, i), at(r + 1, i + 1), at(r, i), at(r + 1, i + 1), at(r, i + 1)) }
  const facing = p[at(rings, 0)].clone().sub(p[0]).cross(p[at(rings, 10)].clone().sub(p[0])).dot(out); if (facing < 0) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  const g = new THREE.BufferGeometry().setFromPoints(p); g.setIndex(index); g.computeVertexNormals(); return { g, rim: rim.map(q => spot(q, 1)) }
}

export function buildCars({ scene, add, M, solids, fold }) {
  const put = (g, geometry, material, x, y, z) => { const m = add(g, geometry, material); m.position.set(x, y, z); return m }
  const line = (g, points, r, material, closed = false) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => p.isVector3 ? p : V(...p)), closed), points.length < 5 ? 8 : Math.round(points.length * 1.7), r, material === M.chrome ? 6 : r < 0.006 ? 3 : r < 0.01 ? 4 : 7, closed), material)
  const turned = (points, sides = 28) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), sides)
  // a headlamp's bowl, from its pointed back up to the rim at z 0
  const bowl = (r, long) => turned([[0.001, -1], [0.22, -0.97], [0.48, -0.86], [0.72, -0.66], [0.89, -0.4], [0.98, -0.14], [1, 0]].map(q => [q[0] * r, q[1] * long])).rotateX(Math.PI / 2)
  const plates = [], know = (geometry, ...car) => geometry.setAttribute('car', new THREE.Float32BufferAttribute(Array.from({ length: geometry.attributes.position.count }, () => car).flat(), 4))

  function wheel(g, x, z, hub) {
    const out = Math.sign(x)
    const face = m => { m.rotation.z = -out * Math.PI / 2; return m }
    // tyre: tread, shoulder and side, not a ring of even roundness
    face(put(g, turned([[0.2, -0.05], [0.24, -0.075], [0.31, -0.08], [0.345, -0.062], [0.355, -0.03], [0.355, 0.03], [0.345, 0.062], [0.31, 0.08], [0.24, 0.075], [0.2, 0.05]], 40), M.rubber, x, 0.355, z))
    for (const [r, w] of [[0.302, 0.0805], [0.252, 0.0765]]) put(g, new THREE.TorusGeometry(r, 0.0035, 3, 32).rotateY(Math.PI / 2), M.rubber, x + out * w, 0.355, z)      // ribs moulded in its side
    face(put(g, turned([[0.212, 0.055], [0.205, 0.068], [0.195, 0.06], [0.185, 0.03], [0.15, 0.022], [0.12, 0.034], [0.1, 0.045], [0.001, 0.045]], 32), hub, x, 0.355, z))          // rim inwards, so that it faces out
    face(put(g, turned([[0.098, 0.044], [0.09, 0.066], [0.06, 0.082], [0.001, 0.09]], 24), M.chrome, x, 0.355, z))
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * Math.PI * 2; put(g, new THREE.CircleGeometry(0.013, 9).rotateY(out * Math.PI / 2), M.tyre, x + out * 0.0292, 0.355 + Math.sin(a) * 0.168, z + Math.cos(a) * 0.168) }      // slots round the disc
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; put(g, new THREE.SphereGeometry(0.012, 7, 4), M.chrome, x + out * 0.04, 0.355 + Math.sin(a) * 0.125, z + Math.cos(a) * 0.125) }
  }
  // a wing: a shell rolled over the wheel along its crest, curling down to a beaded lip. crest: [z from the wheel, y] front to back
  function wing(g, side, z, crest, inner, outer, drop, paint, lay) {
    const curve = new THREE.CatmullRomCurve3(crest.map(q => V(0, q[1], q[0]))), long = 30, over = 10, shells = [[], []], lip = []
    for (let i = 0; i <= long; i++) {
      const t = i / long, p = curve.getPoint(t), d = curve.getTangent(t), n = V(0, -d.z, d.y), end = Math.sin(Math.min(1, t * 9 + 0.35) * Math.PI / 2) * Math.sin(Math.min(1, (1 - t) * 6 + 0.3) * Math.PI / 2)
      for (let j = 0; j <= over; j++) {
        const a = j / over * Math.PI / 2, x = inner + (outer - inner) * (0.55 + 0.45 * end) * Math.sin(a) ** 0.85, b = -drop * end * (1 - Math.cos(a)) - 0.05 * (1 - Math.min(1, j / 5)) ** 2
        shells[0].push(side * x, p.y + n.y * b, z + p.z + n.z * b); shells[1].push(side * (x - 0.012), p.y + n.y * (b - 0.014), z + p.z + n.z * (b - 0.014))
        if (j === over) lip.push(V(side * x, p.y + n.y * b, z + p.z + n.z * b))
      }
    }
    shells.forEach((p, k) => {
      const index = []; for (let i = 0; i < long; i++) for (let j = 0; j < over; j++) { const a = i * (over + 1) + j, b = a + over + 1; (side > 0) === (k === 0) ? index.push(a, a + 1, b, a + 1, b + 1, b) : index.push(a, b, a + 1, a + 1, b, b + 1) }
      const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(index); s.computeVertexNormals(); add(g, k ? s : laid(s, lay), k ? M.tyre : paint)
    })
    line(g, lip.filter((_, i) => i % 2 === 0), 0.009, paint)
  }
  // a bumper: a bowed blade 10 cm high with a rolled face, on two irons, with overriders
  function bumper(g, z, way) {
    const p = [], index = [], long = 40, face = [[0, -0.052], [0.022, -0.045], [0.034, -0.02], [0.036, 0.008], [0.03, 0.03], [0.02, 0.046], [0, 0.052], [0.012, 0.03], [0.02, 0], [0.012, -0.03], [0, -0.052]]          // round the front and back behind it
    for (let i = 0; i <= long; i++) {
      const u = i / long * 2 - 1, x = u * 0.87, bow = 0.13 * Math.abs(u) ** 2.6, nx = 0.3 * Math.sign(u) * Math.abs(u) ** 1.6, end = Math.sqrt(Math.max(0, 1 - Math.max(0, Math.abs(u) - 0.94) ** 2 / 0.0036))
      for (const [o, h] of face) p.push(x + nx * o, 0.47 + h * (0.35 + 0.65 * end), z + way * (o - bow))
    }
    const m = face.length; for (let i = 0; i < long; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; way > 0 ? index.push(a, b, a + 1, a + 1, b, b + 1) : index.push(a, a + 1, b, a + 1, b + 1, b) }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(index); s.computeVertexNormals(); add(g, s, M.chrome)
    for (const x of [-0.36, 0.36]) { put(g, new THREE.CapsuleGeometry(0.024, 0.13, 6, 12).scale(1, 1, 1.3), M.chrome, x, 0.48, z + way * 0.035); put(g, new THREE.BoxGeometry(0.05, 0.035, 0.24), M.tyre, x, 0.46, z - way * 0.13) }
  }

  function car(x, z, heading, fromBehind, { paint, pickup = false, length = 4.85, hub = M.disc, spare = false }) {
    const outer = new THREE.Group(), g = new THREE.Group(), a = heading * Math.PI / 180, L = length
    outer.position.set(x, 0, z); outer.rotation.y = -a; scene.add(outer); outer.add(g)
    if (fromBehind) { g.rotation.y = Math.PI; g.position.z = -L }
    // of each model only the first is built; whoever drives another of them has the same one in another colour
    const name = [pickup, L, spare].join(), f = -0.175 * L, r = -0.795 * L
    if (models.has(name)) for (const [shape, material, at, turned_] of models.get(name)) { const m = put(g, shape, material ?? paint, at.x, at.y, at.z); m.quaternion.copy(turned_) }
    else { assemble(g, { paint, pickup, L, hub, spare, f, r }); models.set(name, g.children.map(m => [m.geometry, m.material === paint ? null : m.material, m.position.clone(), m.quaternion.clone()])) }
    outer.updateMatrixWorld(true)
    { // its windows and lamps know the car they are on, see CABIN and LENS in plate.js
      const o = g.localToWorld(V(0, 0, 0)), f = V(0, 0, 1).transformDirection(g.matrixWorld).multiplyScalar(L + (pickup ? 10 : 0)); for (const m of g.children) if (m.material === M.carGlass || m.material === M.lens) { const own = new THREE.BufferGeometry(); own.attributes = { ...m.geometry.attributes }; own.index = m.geometry.index; know(m.geometry = own, o.x, o.z, f.x, f.z) }
    }
    for (const [px, py, pz, back] of [[0.3, 0.585, 0.055, false], [-0.66, 0.9, pickup ? -L - 0.03 : r - 0.6, true]]) {
      const s = back ? -1 : 1; plates.push([[-0.17, -0.07], [0.17, -0.07], [0.17, 0.07], [-0.17, 0.07]].map(([u, v]) => g.localToWorld(V(px + s * u, py + v, pz)))); put(g, new THREE.BoxGeometry(0.36, 0.16, 0.012), M.tyre, px, py, pz - s * 0.008)
      if (back) line(g, [[px, py - 0.08, pz + 0.02], [px + 0.03, py - 0.16, pz + 0.12], [px + 0.05, py - 0.2, pz + 0.24]], 0.012, M.tyre)
    }
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7 * L, cx = x + Math.sin(a) * t, cz = z - Math.cos(a) * t, half = 0.78
      solids.push({ x0: cx - half, x1: cx + half, z0: cz - half, z1: cz + half })
    }
    fold()
  }
  const models = new Map()
  // f, r: where its front and its rear wheels are
  function assemble(g, { paint, pickup, L, hub, spare, f, r }) {
    const body = volume(pickup
      ? [[0.035, 0.2, 0.44, 1.02], [0.06, 0.27, 0.42, 1.13], [0.14, 0.33, 0.4, 1.18], [0.26, 0.42, 0.38, 1.2], [0.34, 0.58, 0.36, 1.21], [0.4, 0.72, 0.35, 1.21], [0.5, 0.755, 0.34, 1.2], [0.585, 0.735, 0.35, 1.18], [0.605, 0.66, 0.38, 1.14]]
      : [[0.025, 0.13, 0.52, 0.93], [0.05, 0.25, 0.46, 1.01], [0.12, 0.35, 0.41, 1.07], [0.25, 0.46, 0.37, 1.11], [0.34, 0.63, 0.35, 1.13], [0.43, 0.77, 0.34, 1.14], [0.6, 0.805, 0.33, 1.14], [0.75, 0.78, 0.34, 1.13], [0.87, 0.69, 0.38, 1.05], [0.95, 0.56, 0.43, 0.9], [0.985, 0.43, 0.49, 0.76]], pickup ? 4.4 : 3.7, L)
    const cabin = volume(pickup
      ? [[0.335, 0.5, 0.9, 1.16], [0.36, 0.6, 0.86, 1.4], [0.385, 0.655, 0.84, 1.62], [0.43, 0.675, 0.82, 1.755], [0.5, 0.675, 0.82, 1.775], [0.565, 0.655, 0.84, 1.73], [0.59, 0.62, 0.86, 1.6], [0.602, 0.56, 0.9, 1.3]]
      : [[0.325, 0.46, 0.92, 1.1], [0.355, 0.58, 0.86, 1.34], [0.39, 0.645, 0.82, 1.54], [0.45, 0.68, 0.8, 1.655], [0.54, 0.69, 0.8, 1.69], [0.64, 0.68, 0.8, 1.675], [0.74, 0.635, 0.82, 1.585], [0.83, 0.55, 0.84, 1.4], [0.9, 0.45, 0.84, 1.18], [0.94, 0.36, 0.84, 1.0]], 3.6, L)
    // where the wings' crests run, from the wheel's place: [z, y]. Along them, and where the wings come out of the body, lies a soft shade
    const crests = [[f, pickup ? [[0.6, 0.42], [0.59, 0.6], [0.48, 0.78], [0.26, 0.905], [0, 0.935], [-0.26, 0.86], [-0.5, 0.67], [-0.7, 0.49], [-0.92, 0.395]] : [[0.66, 0.4], [0.68, 0.58], [0.6, 0.77], [0.36, 0.9], [0.06, 0.94], [-0.26, 0.88], [-0.54, 0.7], [-0.78, 0.5], [-1.0, 0.39]]], [r, [[0.56, 0.38], [0.52, 0.58], [0.38, 0.76], [0.14, 0.875], [-0.1, 0.885], [-0.34, 0.79], [-0.52, 0.6], [-0.62, 0.4]]]]
    const besideWing = p => { let d = 9; for (const [at, crest] of crests) for (let i = 1; i < crest.length; i++) { const [z0, y0] = crest[i - 1], [z1, y1] = crest[i], z = p.z - at - z0, y = p.y - y0, dz = z1 - z0, dy = y1 - y0, t = Math.max(0, Math.min(1, (z * dz + y * dy) / (dz * dz + dy * dy))); d = Math.min(d, Math.hypot(z - dz * t, y - dy * t)) } return Math.abs(p.x) > 0.2 ? 0.62 * Math.exp(-d / 0.085) : 0 }
    const shell = body.mesh(); add(g, laid(shell, (x, y, z) => [0, besideWing({ x, y, z })]), paint); add(g, cabin.mesh(), paint)

    const glaze = (onto, shape, out, frame, corner) => { const p = pane(onto, shape, out, corner); add(g, p.g, M.carGlass); line(g, p.rim, 0.0058, frame, true) }          // a thin rubber, round at the corners: from every other point and thicker, it was a black hexagon
    const belt = pickup ? 1.2 : 1.13
    for (const side of [-1, 1]) {
      const on = (s, y) => cabin.side(s, y, side, 0.003), out = V(side, 0, 0)
      // doors: glass, then the seams round them, handles
      for (const w of pickup ? [[0.492, 1.415, 0.052, 0.155, -0.03]] : [[0.462, 1.355, 0.056, 0.135, -0.05], [0.604, 1.36, 0.052, 0.135, 0], [0.715, 1.345, 0.030, 0.1, 0.09]]) glaze(on, w, out, M.tyre, 4)
      // whichever of the two volumes is outermost, so that a seam runs over the shoulder between them without a break
      const skin = (s, y) => { const a = body.on(s, y, side, 0.002), b = cabin.on(s, y, side, 0.002); return side * a.p.x > side * b.p.x ? a : b }
      // the gap round a door, in one band: up, over, down and back along the sill, its corners rounded
      const seam = (s0, s1, top, foot = 0.5) => {
        const u0 = s0 * L, u1 = s1 * L, R = 0.055, way = [], go = (u, y, du, dy) => way.push([u, y, du, dy]), upright = (u, from, to) => { const d = Math.sign(to - from); for (let y = from; (to - y) * d > 0.004; y += d * (y > belt - 0.14 && y < belt + 0.07 ? 0.007 : 0.035)) go(u, y, 0, d) }
        const turn = (u, y, from) => { for (let i = 0; i <= 5; i++) { const a = from - i / 5 * Math.PI / 2; go(u + R * Math.cos(a), y + R * Math.sin(a), Math.sin(a), -Math.cos(a)) } }
        const flat = (from, to, y, bow) => { for (let i = 1; i < 16; i++) { const u = from + (to - from) * i / 16; go(u, y + bow * Math.sin(i / 16 * Math.PI), Math.sign(to - from), 0) } }
        upright(u0, foot + R, top - R); turn(u0 + R, top - R, Math.PI); flat(u0 + R, u1 - R, top, 0.010); turn(u1 - R, top - R, Math.PI / 2); upright(u1, top - R, foot + R); turn(u1 - R, foot + R, 0); flat(u1 - R, u0 + R, foot, 0); turn(u0 + R, foot + R, -Math.PI / 2); way.push(way[0])
        add(g, band(way.map(([u, y, du, dy]) => [skin((u - dy * WIDE) / L, y + du * WIDE), skin(u / L, y), skin((u + dy * WIDE) / L, y - du * WIDE)]), SEAM, out, WIDE, besideWing), paint)
      }
      // and one that keeps its height, or drops towards the tail
      const lengthwise = (s0, s1, y, code, off, half = WIDE, many = Math.ceil((s1 - s0) * L / 0.03)) => add(g, band(Array.from({ length: many + 1 }, (_, i) => { const s = s0 + (s1 - s0) * i / many, h = typeof y === 'number' ? y : y(s); return [-half, 0, half].map(d => body.on(s, h + d, side, off)) }), code, out, half, besideWing), paint)
      if (pickup) seam(0.42, 0.56, 1.6); else { seam(0.4, 0.533, 1.525); seam(0.54, 0.668, 1.53) }
      if (pickup) lengthwise(0.08, 0.59, 1.04, STRIP, 0.0035); else lengthwise(0.1, 0.88, s => 1.0 - Math.max(0, (s - 0.1) / 0.78 * 21 - 17) * 0.02, BEAD, 0.0035, 0.0105)
      for (const s of pickup ? [0.545] : [0.518, 0.553]) { const h = body.side(s, 0.965, side, 0.03); put(g, new THREE.CapsuleGeometry(0.011, 0.095, 4, 10).rotateX(Math.PI / 2), M.chrome, h.x, h.y, h.z); put(g, new THREE.CylinderGeometry(0.013, 0.017, 0.035, 10).rotateZ(Math.PI / 2), M.chrome, h.x - side * 0.015, h.y, h.z + (s === 0.553 ? -0.04 : 0.04)) }
      for (let i = 0; i < (pickup ? 3 : 2); i++) { const s = pickup ? 0.13 : 0.15; lengthwise(s, s + 0.14, 0.84 + i * 0.055, pickup ? SEAM : STRIP, 0.003) }  // louvres on the bonnet's side
      lengthwise(0.07, 0.33, pickup ? 1.0 : 0.95, SEAM, 0.002)
    }
    // windscreen in two flat halves with a bar between, wipers, back window
    const from = 0.32, to = 0.46, wy = pickup ? [1.42, 0.135] : [1.355, 0.118]
    for (const side of [-1, 1]) {
      glaze((u, v) => cabin.end(u, v, from, to, 0.004), [side * (pickup ? 0.27 : 0.262), wy[0], pickup ? 0.245 : 0.24, wy[1]], V(0, 0.3, 1), M.tyre, 6)
      line(g, [[0.12, -wy[1] - 0.02], [0.17, -wy[1] + 0.035], [0.22, -wy[1] + 0.09]].map(([u, v]) => cabin.end(side * u, wy[0] + v, from, to, 0.016)), 0.0045, M.tyre)
    }
    glaze((u, v) => cabin.end(u, v, 1.0, pickup ? 0.5 : 0.6, 0.004), pickup ? [0, 1.44, 0.36, 0.1] : [0, 1.41, 0.37, 0.088], V(0, 0.3, -1), M.chrome, 3.4)
    // (its sides face outwards nearly as much as its top does, right to the edge: at ten metres it is two pixels wide, and a full half-round gave the sky to one and the road to the next,
    // like stitching. Outwards is up, and forwards on the prow; seven corners to a ring, see line())
    const flatter = m => {
      const n = m.geometry.attributes.normal
      for (let r = 0; r + 6 < n.count; r += 7) {
        let y = 0, z = 0; for (let i = r; i < r + 7; i++) if (Math.hypot(n.getY(i), n.getZ(i)) > Math.hypot(y, z)) { y = n.getY(i); z = n.getZ(i) }
        const l = (Math.hypot(y, z) || 1) * (y + z < 0 ? -1 : 1); y /= l; z = z / l + 0.4          // (leaning forwards a little, so that from in front it has the sky in it and not the red house)
        for (let i = r; i < r + 7; i++) { const x = n.getX(i) * 0.12, q = Math.hypot(x, y, z); n.setXYZ(i, x / q, y / q, z / q) }
      }
    }
    if (pickup) flatter(line(g, Array.from({ length: 27 }, (_, i) => body.top(0.045 + i / 26 * 0.27, 0, 0.008)), 0.008, M.chrome))      // bonnet's centre strip, clear of the facets it runs over, or it breaks up into dashes
    else {          // here it runs on over the nose and down the prow in one piece, held off the profile square to it all the way
      const p = [...Array.from({ length: 24 }, (_, i) => body.top(0.31 - i / 23 * 0.262, 0)), ...[0.93, 0.89, 0.8, 0.72, 0.63, 0.54].map(v => body.end(0, v, 0.0, 0.2))]
      flatter(line(g, p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], y = b.y - a.y, z = b.z - a.z, l = Math.hypot(y, z) || 1; return V(0, q.y + z / l * 0.009, q.z - y / l * 0.009) }), 0.0105, M.chrome))
    }
    { const p = body.top(0.085, 0, 0.026); put(g, new THREE.SphereGeometry(0.019, 12, 9).scale(0.75, 1, 5.4).rotateX(0.10), M.chrome, 0, p.y, p.z - 0.03) }

    if (pickup) {
      // grille: a tall bowed frame, bright strips down its middle, bars across either side
      const bow = (u, v, off = 0) => V(u, v, -0.075 + 0.075 * Math.cos(Math.min(1.5, Math.abs(u) / 0.24 * 1.25)) + off)
      const back = pane((u, v) => bow(u, v, 0.0), [0, 0.8, 0.235, 0.37], V(0, 0, 1), 3.2); add(g, back.g, M.tyre); line(g, back.rim.filter((_, i) => i % 2 === 0).map(p => p.clone().add(V(0, 0, 0.012))), 0.017, M.chrome, true)
      { // the painted shell it is set in, running back into the bonnet, closed behind
        const p = [], index = [], n = back.rim.length; for (const [z, k] of [[0.004, 1.02], [-0.12, 1.03], [-0.34, 0.97]]) for (const q of back.rim) p.push(q.x * k, 0.8 + (q.y - 0.8) * k, (z > 0 ? q.z : -0.05) + z)
        for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; index.push(a, c, b, b, c, d) }
        p.push(0, 0.8, -0.4); for (let i = 0; i < n; i++) index.push(2 * n + i, 3 * n, 2 * n + (i + 1) % n)
        const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(index); s.computeVertexNormals(); add(g, s, paint)
      }
      for (const u of [-0.045, -0.02, 0, 0.02, 0.045]) line(g, [bow(u, 0.46, 0.014), bow(u, 0.8, 0.02), bow(u, 1.15 - Math.abs(u), 0.014)], 0.008, M.chrome)
      for (let v = 0.5; v < 1.12; v += 0.088) for (const side of [-1, 1]) line(g, [0.05, 0.12, 0.18, 0.215].map(u => bow(side * u * (v > 1.0 ? 0.9 : 1), v, 0.012)), 0.0065, M.chrome)
      for (const side of [-1, 1]) {
        put(g, bowl(0.108, 0.24), M.chrome, side * 0.44, 0.87, -0.085); put(g, new THREE.SphereGeometry(0.102, 24, 14).scale(1, 1, 0.42), M.lens, side * 0.44, 0.87, -0.075)
        put(g, new THREE.TorusGeometry(0.108, 0.013, 8, 32), M.chrome, side * 0.44, 0.87, -0.085); put(g, new THREE.CylinderGeometry(0.02, 0.03, 0.12, 10), M.tyre, side * 0.44, 0.73, -0.22)
      }
      // bed: ribbed sides with rolled rails, tailgate, plank floor
      const b = (w, h, d, px, py, pz, m = paint) => put(g, new THREE.BoxGeometry(w, h, d), m, px, py, pz), head = -0.622 * L, tail = -0.985 * L, mid = (head + tail) / 2, long = head - tail
      b(1.3, 0.05, long, 0, 0.66, mid, M.wood); for (let i = -3; i <= 3; i++) b(0.03, 0.012, long, i * 0.18, 0.69, mid, M.chrome)
      for (const side of [-1, 1]) {
        b(0.035, 0.42, long, side * 0.665, 0.87, mid); put(g, new THREE.CylinderGeometry(0.032, 0.032, long + 0.04, 14).rotateX(Math.PI / 2), paint, side * 0.675, 1.085, mid)
        for (const t of [0.04, 0.35, 0.66, 0.96]) b(0.05, 0.42, 0.05, side * 0.69, 0.87, head - long * t)
      }
      b(1.33, 0.44, 0.04, 0, 0.87, head); b(1.33, 0.4, 0.035, 0, 0.87, tail); put(g, new THREE.CylinderGeometry(0.026, 0.026, 1.36, 12).rotateZ(Math.PI / 2), paint, 0, 1.07, tail); b(0.9, 0.05, 0.02, 0, 0.87, tail - 0.02)
    } else {
      // grille: a prow with fine bars swept back from it
      const nose = (u, v, off) => body.end(u, v, 0.0, 0.2, off)
      for (let i = 0; i < 9; i++) for (const side of [-1, 1]) { const v = 0.57 + i * 0.036, far = 0.27 - Math.abs(i - 3.5) * 0.014; line(g, [0.012, 0.06, 0.13, 0.2, far].map(u => nose(side * u, v - u * 0.05, 0.008)), 0.007, M.chrome) }
      // dark behind the bars, and a bright edge that takes their ends
      for (const side of [-1, 1]) {
        const p = [], index = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 5; j++) { const v = 0.545 + i * 0.043, far = 0.275 - Math.abs((v - 0.57) / 0.036 - 3.5) * 0.014, u = 0.004 + (far - 0.004) * j / 5, q = nose(side * u, v - u * 0.05, 0.003); p.push(q.x, q.y, q.z) }
        for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j, b = a + 6; index.push(...(side > 0 ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])) }
        const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(index); s.computeVertexNormals(); add(g, s, M.tyre)
        line(g, Array.from({ length: 9 }, (_, i) => { const v = 0.57 + i * 0.036, far = 0.27 - Math.abs(i - 3.5) * 0.014; return nose(side * far, v - far * 0.05, 0.006) }), 0.011, M.chrome)
      }
      // lid of the boot: seams, handle, hinges
      const rear = (u, v, off = 0.001) => body.end(u, v, 1.0, 0.75, off), edge = []
      for (let v = 0.56; v < 0.92; v += 0.07) edge.push([0.33, v]); edge.push([0.31, 0.95], [0.2, 0.985], [0, 0.995])
      { // (found on the facets themselves by looking at them from behind)
        const way = new THREE.CatmullRomCurve3([...edge, ...edge.slice(0, -1).reverse().map(q => [-q[0], q[1]])].map(q => V(q[0], q[1], 0))), look = new THREE.Raycaster(), solid = new THREE.Mesh(shell), back = V(0, 0, 1)
        const spot = (u, v) => { look.set(V(u, v, -L - 1), back); const hit = look.intersectObject(solid)[0]; return hit && { p: hit.point.addScaledVector(hit.normal, 0.003), n: hit.normal } }
        const rows = Array.from({ length: 73 }, (_, i) => { const c = way.getPoint(i / 72), t = way.getTangent(i / 72); return [-1, 0, 1].map(k => spot(c.x + t.y * k * WIDE, c.y - t.x * k * WIDE)) }).filter(row => row.every(Boolean))
        add(g, band(rows, SEAM, V(0, 0.3, -1)), paint)
      }
      { const p = rear(0, 0.66, 0.025); put(g, new THREE.CapsuleGeometry(0.013, 0.09, 4, 10), M.chrome, 0, p.y, p.z); put(g, new THREE.SphereGeometry(0.02, 10, 8), M.chrome, 0, p.y + 0.05, p.z + 0.01) }
      for (const side of [-1, 1]) { const p = rear(side * 0.24, 0.93, 0.012); put(g, new THREE.CapsuleGeometry(0.013, 0.08, 4, 10).rotateX(-0.5), M.chrome, p.x, p.y, p.z) }
      if (spare) {
        const p = rear(0, 0.78, 0.09), turn = m => { m.rotation.x = -Math.PI / 2 - 0.14; return m }
        turn(put(g, turned([[0.17, -0.07], [0.27, -0.08], [0.325, -0.05], [0.335, 0], [0.32, 0.045], [0.27, 0.07], [0.19, 0.066]], 48), M.tyre, 0, p.y, p.z)); turn(put(g, new THREE.TorusGeometry(0.325, 0.016, 8, 56).rotateX(Math.PI / 2), M.chrome, 0, p.y, p.z))
        turn(put(g, new THREE.TorusGeometry(0.235, 0.013, 8, 48).rotateX(Math.PI / 2).translate(0, 0.066, 0), M.chrome, 0, p.y, p.z)); turn(put(g, turned([[0.232, 0.05], [0.225, 0.062], [0.1, 0.055], [0.085, 0.08], [0.05, 0.1], [0.001, 0.105]], 40), paint, 0, p.y, p.z)); turn(put(g, turned([[0.088, 0.07], [0.08, 0.09], [0.05, 0.114], [0.001, 0.122]], 32), M.chrome, 0, p.y, p.z))
      }
      // headlamps sunk in the wings
      for (const side of [-1, 1]) { put(g, bowl(0.106, 0.3), paint, side * 0.64, 0.69, -0.155); put(g, new THREE.SphereGeometry(0.098, 24, 14).scale(1, 1, 0.4), M.lens, side * 0.64, 0.69, -0.15); put(g, new THREE.TorusGeometry(0.104, 0.012, 8, 28), M.chrome, side * 0.64, 0.69, -0.155) }
    }

    for (const side of [-1, 1]) {
      // shade where a wing comes out of the body, and behind its wheel the dust that throws up
      const onWing = at => (x, y, z) => { const h = body.half(-z / L, y), near = h > 0 ? 0.62 * Math.exp(-Math.max(0, Math.abs(x) - h) / 0.075) : 0, thrown = Math.max(0, Math.min(1, (at - 0.20 - z) / 0.35)) * Math.max(0, Math.min(1, (0.84 - y) / 0.38)); return [0, thrown > near ? -0.9 * thrown : near] }
      wing(g, side, f, crests[0][1], 0.36, 0.885, 0.19, paint, onWing(f)); wing(g, side, r, crests[1][1], pickup ? 0.62 : 0.56, 0.885, 0.2, paint, onWing(r))
      wheel(g, side * 0.75, f, hub); wheel(g, side * 0.75, r, hub)
      const step = put(g, laid(new THREE.BoxGeometry(0.26, 0.045, f - r - 1.3), () => [0, -0.35]), paint, side * 0.77, 0.375, (f + r) / 2 - 0.18); step.updateMatrix()
      // its rubber mat, ribs and all in one piece (as six black strips it was a row of teeth from a few steps off), and the painted apron from the board up to the body, where one looked into the dark
      const far = f - r - 1.34, middle = (f + r) / 2 - 0.18, edge = (x, z) => ({ p: V(side * x, 0.4005, z), n: V(0, 1, 0) })
      { const m = band(Array.from({ length: 9 }, (_, i) => { const z = middle + far / 2 - far * i / 8; return [edge(0.705, z), edge(0.885, z)] }), 0, V(0, 1, 0)); laid(m, (x, y, z, i) => [i % 2 ? -0.48 : -0.3, 0]); add(g, m, paint) }
      {
        const from = -(middle + far / 2 + 0.24) / L, to = pickup ? 0.597 : -(middle - far / 2 - 0.02) / L, p = [], index = [], own = []
        for (let i = 0; i <= 20; i++) { const s = from + (to - from) * i / 20, top = body.on(s, 0.478, side, -0.002).p.x * side; for (let j = 0; j <= 3; j++) { const t = j / 3; p.push(side * (top + (0.697 - top) * t * t * (1.6 - 0.6 * t)), 0.478 - 0.083 * t, -s * L); own.push([0, Math.max(0.55 - 0.75 * t, 1 - Math.max(0, s - from - 0.052) / 0.03)]) } }
        for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; side > 0 ? index.push(a, a + 1, b, a + 1, b + 1, b) : index.push(a, b, a + 1, a + 1, b, b + 1) }
        const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setIndex(index); s.computeVertexNormals(); add(g, laid(s, (x, y, z, i) => own[i]), paint)
      }
      const lampAt = pickup ? V(side * 0.76, 0.74, -0.985 * L - 0.02) : V(side * 0.745, 0.74, r - 0.5)
      put(g, new THREE.SphereGeometry(0.038, 14, 10).scale(0.85, 1.25, 1.5), paint, lampAt.x, lampAt.y, lampAt.z + 0.03); put(g, new THREE.TorusGeometry(0.036, 0.006, 6, 20).scale(0.85, 1.25, 1), M.chrome, lampAt.x, lampAt.y, lampAt.z); put(g, new THREE.SphereGeometry(0.034, 14, 10).scale(0.85, 1.25, 0.5), M.red, lampAt.x, lampAt.y, lampAt.z)
    }
    bumper(g, 0.03, 1); bumper(g, -L - 0.03, -1)
    put(g, new THREE.BoxGeometry(1.16, 0.2, L * 0.84), M.tyre, 0, 0.34, -L / 2); put(g, new THREE.CylinderGeometry(0.022, 0.022, 0.5, 10).rotateX(Math.PI / 2), M.tyre, -0.35, 0.24, -L + 0.2)      // what is dark underneath, and the exhaust
  }

  // Montana plates: county 18, white on black, all on one sheet
  function finish() {
    const c = document.createElement('canvas'), n = plates.length; c.width = 512; c.height = 128 * Math.ceil(n / 4); const p = c.getContext('2d'), at = [], uv = []
    plates.forEach((q, i) => {          // a car's two plates, front and back, are the same one
      const x = (Math.floor(i / 2) % 2) * 256, y = Math.floor(i / 4) * 128; p.fillStyle = '#17181c'; p.fillRect(x, y, 256, 128); p.strokeStyle = '#cfcbbd'; p.lineWidth = 4; p.strokeRect(x + 7, y + 7, 242, 114)
      p.fillStyle = '#d8d4c6'; p.textAlign = 'center'; p.font = 'bold 66px "Arial Narrow", Arial, sans-serif'; p.fillText(`18-${[883, 101, 1257, 446, 72, 938, 315, 1104, 267, 590, 41, 712][Math.floor(i / 2) % 12]}`, x + 128, y + 70, 220); p.font = 'bold 26px Arial, sans-serif'; p.fillText('MONT 42', x + 128, y + 106, 180)
      for (const k of [0, 1, 2, 0, 2, 3]) { at.push(q[k].x, q[k].y, q[k].z); uv.push((x + (k === 1 || k === 2 ? 256 : 0)) / 512, 1 - (y + (k < 2 ? 128 : 0)) / c.height) }
    })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = add(scene, g, new THREE.MeshLambertMaterial({ map })); m.userData.keep = true; m.castShadow = false
  }

  // front wheel nearest, rear wheel 1.42 m behind it
  function motorcycle(x, z, heading) {
    const g = new THREE.Group(), bar = (points, r, material) => line(g, points, r, material); g.position.set(x, 0, z); g.rotation.set(0, -heading * Math.PI / 180, 0.12, 'YXZ'); scene.add(g)
    for (const wz of [0, -1.42]) {
      put(g, new THREE.TorusGeometry(0.29, 0.055, 12, 36).rotateY(Math.PI / 2), M.rubberNew, 0, 0.345, wz); put(g, new THREE.TorusGeometry(0.235, 0.014, 8, 36).rotateY(Math.PI / 2), M.chrome, 0, 0.345, wz); put(g, new THREE.CylinderGeometry(0.055, 0.055, 0.13, 16).rotateZ(Math.PI / 2), M.chrome, 0, 0.345, wz)
      for (let i = 0; i < 18; i++) put(g, new THREE.CylinderGeometry(0.0022, 0.0022, 0.47, 4).rotateZ(i % 2 ? 0.1 : -0.1).rotateX(i / 18 * Math.PI), M.chrome, 0, 0.345, wz)
      // mudguard: a rolled strip over the wheel
      const from = wz ? -0.5 : -0.25, to = wz ? 2.7 : 2.35; for (const [thin, m] of [[0, M.carBlue], [0.004, M.tyre]]) {          // its outside, painted, and its inside
        const p = [], n = [], index = [], turn = -(wz ? -1 : 1) * (wz ? 1 : -1); for (let i = 0; i <= 28; i++) for (let j = 0; j <= 8; j++) { const t = from + (to - from) * i / 28, q = (j / 8 - 0.5) * Math.PI, r = 0.355 + (0.045 - thin) * Math.cos(q), s = thin ? -1 : 1; p.push(Math.sin(q) * (0.072 - thin), Math.sin(t) * r, Math.cos(t) * r * turn); n.push(s * Math.sin(q), s * Math.cos(q) * Math.sin(t), s * Math.cos(q) * Math.cos(t) * turn) }
        for (let i = 0; i < 28; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j, b = a + 9; (turn > 0) === !thin ? index.push(a, b, a + 1, a + 1, b, b + 1) : index.push(a, a + 1, b, a + 1, b + 1, b) }
        const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); s.setIndex(index); put(g, s, m, 0, 0.345, wz) }
    }
    for (const side of [-0.075, 0.075]) bar([[side, 0.345, 0], [side, 0.7, -0.14], [side, 0.98, -0.26]], 0.017, M.chrome)
    bar([[-0.4, 0.98, -0.56], [-0.3, 1.04, -0.36], [0, 1.0, -0.26], [0.3, 1.04, -0.36], [0.4, 0.98, -0.56]], 0.014, M.chrome); for (const side of [-1, 1]) put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.12, 12).rotateX(Math.PI / 2 - 0.25), M.tyre, side * 0.4, 0.975, -0.58)
    put(g, new THREE.SphereGeometry(0.1, 20, 14).scale(1, 1, 1.1), M.chrome, 0, 0.86, -0.12); { const eye = put(g, new THREE.SphereGeometry(0.085, 18, 10).scale(1, 1, 0.4), M.lens, 0, 0.86, -0.02), f = V(0, 0, 1).applyEuler(g.rotation); know(eye.geometry, x, z, f.x, f.z) }
    for (const side of [-1, 1]) put(g, new THREE.SphereGeometry(0.17, 24, 16).scale(0.52, 0.72, 1.6), M.carBlue, side * 0.065, 0.8, -0.53); put(g, new THREE.CylinderGeometry(0.03, 0.03, 0.025, 14), M.chrome, 0.05, 0.925, -0.48)
    // saddle, sprung
    put(g, new THREE.SphereGeometry(0.2, 24, 14).scale(0.88, 0.26, 0.95), M.tyre, 0, 0.8, -1.0); put(g, new THREE.SphereGeometry(0.09, 16, 10).scale(0.8, 0.4, 1.5), M.tyre, 0, 0.81, -0.84); for (const side of [-0.08, 0.08]) for (let i = 0; i < 5; i++) put(g, new THREE.TorusGeometry(0.022, 0.005, 6, 14).rotateX(Math.PI / 2), M.chrome, side, 0.66 + i * 0.022, -1.12)
    // V twin: finned barrels, heads, crankcase, exhaust, frame
    for (const lean of [-0.4, 0.4]) {
      for (let i = 0; i < 9; i++) { const fin = put(g, new THREE.CylinderGeometry(0.078, 0.078, 0.009, 18), M.steel, 0, 0.44 + Math.cos(lean) * i * 0.024, -0.7 + Math.sin(lean) * (0.06 + i * 0.024)); fin.rotation.x = lean }
      const core = put(g, new THREE.CylinderGeometry(0.055, 0.055, 0.24, 14), M.tyre, 0, 0.54, -0.7 + Math.sin(lean) * 0.16); core.rotation.x = lean; const head = put(g, new THREE.SphereGeometry(0.075, 16, 10).scale(1, 0.55, 1.1), M.steel, 0, 0.665, -0.7 + Math.sin(lean) * 0.29); head.rotation.x = lean
    }
    put(g, new THREE.SphereGeometry(0.16, 22, 14).scale(0.68, 0.78, 1.3), M.steel, 0, 0.34, -0.7); put(g, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 22).rotateZ(Math.PI / 2), M.tyre, 0.1, 0.34, -0.92)
    bar([[0.1, 0.45, -0.55], [0.15, 0.24, -0.7], [0.15, 0.24, -1.2]], 0.024, M.chrome); put(g, new THREE.CapsuleGeometry(0.04, 0.42, 6, 14).rotateX(Math.PI / 2), M.chrome, 0.15, 0.25, -1.42)
    bar([[0, 0.78, -0.28], [0, 0.3, -0.42], [0, 0.2, -0.7], [0, 0.26, -0.95], [0, 0.345, -1.42]], 0.018, M.tyre); bar([[0, 0.88, -0.3], [0, 0.72, -0.62], [0, 0.6, -0.98], [0, 0.345, -1.42]], 0.018, M.tyre); for (const side of [-1, 1]) put(g, new THREE.CylinderGeometry(0.014, 0.014, 0.14, 10).rotateZ(Math.PI / 2), M.tyre, side * 0.17, 0.27, -0.62)
    bar([[-0.03, 0.05, -0.75], [-0.2, 0.02, -0.72]], 0.012, M.tyre)
    for (const side of [-1, 1]) bar([[side * 0.03, 0.66, -0.36], [side * 0.24, 0.65, -0.4], [side * 0.34, 0.54, -0.42], [side * 0.35, 0.36, -0.43], [side * 0.25, 0.22, -0.45], [side * 0.04, 0.2, -0.5]], 0.016, M.chrome)      // crash bars
    solids.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 1.8, z1: z + 0.35 })
  }

  function hydrant(x, y, z) {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g)
    add(g, turned([[0.16, 0], [0.16, 0.035], [0.105, 0.045], [0.1, 0.06], [0.095, 0.4], [0.105, 0.42], [0.13, 0.425], [0.13, 0.455], [0.1, 0.46]], 28), M.plugYellow)
    add(g, turned([[0.13, 0.456], [0.133, 0.475], [0.12, 0.53], [0.085, 0.59], [0.045, 0.62], [0.035, 0.63], [0.035, 0.685], [0.004, 0.69]], 28), M.plugRed)
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(g, new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6), M.bolt, Math.cos(a) * 0.118, 0.44, Math.sin(a) * 0.118); put(g, new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6), M.bolt, Math.cos(a) * 0.135, 0.045, Math.sin(a) * 0.135) }
    for (const [px, pz, r] of [[-1, 0, 0.045], [1, 0, 0.045], [0, 1, 0.062]]) {
      const lay = (m, d, h) => { m.position.set(px * d, h, pz * d); if (px) m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2 }
      lay(add(g, new THREE.CylinderGeometry(r * 0.85, r * 0.85, 0.06, 18), M.plugYellow), 0.11, 0.33); lay(add(g, new THREE.CylinderGeometry(r, r, 0.05, 18), M.plugRed), 0.15, 0.33); lay(add(g, new THREE.CylinderGeometry(0.018, 0.018, 0.045, 5), M.plugRed), 0.19, 0.33)
    }
    line(g, [[0.17, 0.3, 0.03], [0.15, 0.2, 0.08], [0.11, 0.19, 0.12], [0.06, 0.28, 0.16]], 0.006, M.tyre)
    solids.push({ x0: x - 0.16, x1: x + 0.16, z0: z - 0.16, z1: z + 0.16 })
  }
  // front wheel's foot at x, z; heading: which way its tail lies. It leans a little on the doorway behind it
  function bicycle(x, y, z, heading) {
    const g = new THREE.Group(), tube = (points, r, material) => line(g, points, r, material), R = 0.33, back = -1.06; g.position.set(x, y, z); g.rotation.set(0, -heading * Math.PI / 180, 0.09, 'YXZ'); scene.add(g)
    for (const wz of [0, back]) {
      put(g, new THREE.TorusGeometry(R - 0.024, 0.024, 10, 40).rotateY(Math.PI / 2), M.tyre, 0, R, wz); put(g, new THREE.TorusGeometry(R - 0.052, 0.009, 6, 40).rotateY(Math.PI / 2), M.chrome, 0, R, wz); put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.09, 10).rotateZ(Math.PI / 2), M.chrome, 0, R, wz)
      for (let i = 0; i < 16; i++) put(g, new THREE.CylinderGeometry(0.0014, 0.0014, (R - 0.05) * 2, 3).rotateZ(i % 2 ? 0.07 : -0.07).rotateX(i / 16 * Math.PI), M.chrome, 0, R, wz)
      // mudguards, with their stays
      const p = Array.from({ length: 15 }, (_, i) => { const t = (wz ? 1.5 : -0.35) + i / 14 * (wz ? 2.3 : 2.35), r = R + 0.03; return V(0, R + Math.sin(t) * r, wz + Math.cos(t) * r) }), s = add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 28, 0.03, 7), M.carGreen); s.position.x = 0
      for (const side of [-0.035, 0.035]) tube([[side, R, wz], [side, p[wz ? 11 : 3].y, p[wz ? 11 : 3].z]], 0.003, M.chrome)
    }
    const head = [0, 0.86, -0.27], low = [0, 0.7, -0.22], seat = [0, 0.8, -0.79], crank = [0, 0.28, -0.63], hub = [0, R, back]
    tube([head, seat], 0.016, M.carGreen); tube([[0, 0.78, -0.25], [0, 0.55, -0.4], crank], 0.018, M.carGreen); tube([[0, 0.72, -0.24], [0, 0.66, -0.5], [0, 0.6, -0.735]], 0.014, M.carGreen); tube([[0, 0.92, -0.82], seat, crank], 0.015, M.carGreen); tube([[0, 0.94, -0.29], head, low], 0.02, M.carGreen)
    for (const side of [-0.05, 0.05]) { tube([low, [side, 0.62, -0.17], [side, R, 0]], 0.011, M.carGreen); tube([crank, [side, R, back]], 0.009, M.carGreen); tube([seat, [side, R, back]], 0.008, M.carGreen) }
    tube([[-0.31, 1.0, -0.5], [-0.27, 1.05, -0.32], [0, 1.0, -0.28], [0.27, 1.05, -0.32], [0.31, 1.0, -0.5]], 0.011, M.chrome); for (const side of [-1, 1]) put(g, new THREE.CapsuleGeometry(0.016, 0.1, 4, 10).rotateX(Math.PI / 2 - 0.28), M.lamp, side * 0.312, 0.99, -0.52)
    put(g, new THREE.SphereGeometry(0.12, 18, 10).scale(0.85, 0.32, 1.15), M.tyre, 0, 0.965, -0.86); put(g, new THREE.SphereGeometry(0.035, 14, 10).scale(1, 1, 1.6), M.chrome, 0, 0.745, 0.02)
    put(g, new THREE.TorusGeometry(0.085, 0.008, 6, 24).rotateY(Math.PI / 2), M.chrome, 0.05, 0.28, -0.63); for (const way of [-1, 1]) { tube([[way * 0.05, 0.28, -0.63], [way * 0.07, 0.28 - way * 0.12, -0.63 + way * 0.1]], 0.008, M.chrome); put(g, new THREE.BoxGeometry(0.09, 0.022, 0.06), M.tyre, way * 0.12, 0.28 - way * 0.12, -0.63 + way * 0.1) }
    tube([[0.05, 0.365, -0.63], [0.05, 0.37, -1.05]], 0.004, M.tyre); tube([[0.05, 0.195, -0.63], [0.05, 0.29, -1.05]], 0.004, M.tyre)
    solids.push({ x0: x - 0.35, x1: x + 0.3, z0: z - 0.35, z1: z + 0.35 })
  }
  return { car, motorcycle, bicycle, hydrant, finish }
}
