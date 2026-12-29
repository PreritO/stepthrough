// What is drawn, and how finely. All surfaces of one kind are one mesh, whatever part of town they stand in, but a mesh in lumps, some eight metres
// each, and for every picture only those lumps are named that the eye can have in view: a phone held upright sees a tenth of what is round it.
// Lumps far off are drawn with fewer triangles: for each there are up to four thinner versions, in which corners closer together than about a pixel
// would show at that distance have become one. They use the same corners and only name fewer of them, so nothing moves by more than that pixel.
import * as THREE from 'three'

const FROM = [14, 30, 60, 120], CLOSE = [0.009, 0.020, 0.040, 0.080]          // from how many metres off each version is used, and how close together its corners may be
const ROOM = 1.6          // the list of triangles, with all the thinner versions behind it, may be this many times as long as without
const known = new Map(), all = [], seen = new Map(), planes = new Float32Array(24), through = new THREE.Matrix4(); let to = new Int32Array(0)

// The browser clears away what nobody needs any more only now and then, and lets it grow to as much again as what is in use before it does. Big lists are handed back at once
export const free = a => { if (a?.buffer?.transfer && a.byteLength === a.buffer.byteLength) a.buffer.transfer(0) }

export const lumpOf =(x, z) => { const c = Math.max(Math.abs(x + 9), Math.abs(z + 24)) < 62 ? 8 : 24; return Math.floor(x / c) * 8192 + Math.floor(z / c) * 2 + (c === 8 ? 0 : 1) }
// list: the pieces of one mesh, in the order they were joined, each with its box and its count of corners named. Remembers which stretch of the mesh each lump is, and where
export function lumps(mesh, list) {
  const found = []; let at = 0
  for (const { count: n, key, x0, y0, z0, x1, y1, z1 } of list) {
    let l = found[found.length - 1]; if (l?.key !== key) found.push(l = { key, start: at, count: 0, box: new THREE.Box3() })
    l.count += n; l.box.min.min({ x: x0, y: y0, z: z0 }); l.box.max.max({ x: x1, y: y1, z: z1 }); at += n
  }
  known.set(mesh, found)
}
// meshes that have come to share a shader become one mesh. same: what they must have in common, as text; '' for one that stays as it is
export function unite(scene, same) {
  const groups = new Map(); for (const mesh of known.keys()) { const k = same(mesh); if (k) groups.has(k) ? groups.get(k).push(mesh) : groups.set(k, [mesh]) }
  for (const list of groups.values()) {
    if (list.length < 2) continue
    const g = new THREE.BufferGeometry(), corners = list.reduce((s, m) => s + m.geometry.attributes.position.count, 0), index = new Uint32Array(list.reduce((s, m) => s + m.geometry.index.count, 0)), root = new Int32Array(corners), found = []
    for (const m of list) m.geometry.dispose()          // (or the graphics chip would keep them all twice)
    for (const [name, a] of Object.entries(list[0].geometry.attributes)) {
      const all = new a.array.constructor(corners * a.itemSize); let at = 0
      for (const m of list) { const { array } = m.geometry.attributes[name], n = array.length; all.set(array, at); at += n; free(array) }
      g.setAttribute(name, new THREE.BufferAttribute(all, a.itemSize, a.normalized))
    }
    let first = 0, at = 0
    for (const m of list) {
      const I = m.geometry.index.array, R = m.userData.root, n = m.geometry.attributes.position.count
      for (let i = 0; i < I.length; i++) index[at + i] = I[i] + first
      for (let i = 0; i < n; i++) root[first + i] = R[i] + first
      for (const l of known.get(m)) found.push({ ...l, start: l.start + at }); first += n; at += I.length; known.delete(m); m.removeFromParent(); free(I); free(R)
    }
    g.setIndex(new THREE.BufferAttribute(index, 1)); const one = new THREE.Mesh(g, list[0].material); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; one.userData.root = root; known.set(one, found); scene.add(one)
  }
}
// once a list of corners is on the graphics chip the script's own copy of it can go. The places and the lists of triangles are needed until thinSome() is through with
// them: by then most have been sent, and the others go when they are. (Should the browser take the chip away the whole page is built anew, see back.js)
function letGo(g, found) {
  // three.js wants to know where the middle is, and would look for it in those copies
  const all = new THREE.Box3(); for (const l of found) all.union(l.box); g.boundingBox = all; g.boundingSphere = all.getBoundingSphere(new THREE.Sphere())
  for (const [name, a] of Object.entries(g.attributes)) a.onUpload(name === 'position' ? () => { a.sent = true } : () => free(a.array)); g.index.onUpload(() => { g.index.sent = g.index.version })
}
const done = a => { if (a.sent === (a.isIndex ? a.version : true)) free(a.array); else a.onUpload(() => free(a.array)) }
// from here on they are drawn lump by lump. three.js draws a list of stretches in one go if it takes a mesh for one of its own BatchedMeshes
export function ready(scene) {
  scene.traverse(mesh => {
    if (!mesh.isMesh || mesh.material.userData.kind === undefined) return
    const g = mesh.geometry, { index } = g, whole = index?.count ?? g.attributes.position.count, many = known.has(mesh); if (!many) { g.computeBoundingBox(); mesh.updateMatrixWorld(); known.set(mesh, [{ start: 0, count: whole, box: g.boundingBox.clone().applyMatrix4(mesh.matrixWorld) }]) }
    const found = known.get(mesh).map(({ start, count, box: { min, max } }) => ({ at: [start], n: [count], level: 0, x0: min.x - 0.1, y0: min.y - 0.1, z0: min.z - 0.1, x1: max.x + 0.1, y1: max.y + 0.1, z1: max.z + 0.1 }))          // a little to spare, for cloth stirs
    if (many) { const longer = new Uint32Array(Math.ceil(whole * ROOM / 3) * 3); longer.set(index.array); free(index.array); g.dispose(); g.setIndex(new THREE.BufferAttribute(longer, 1)); g.setDrawRange(0, whole); letGo(g, known.get(mesh)) }
    Object.assign(mesh, { isBatchedMesh: true, frustumCulled: false, colorTexture: null, _colorsTexture: null, _matricesTexture: null, _indirectTexture: null, _multiDrawInstances: null, _multiDrawStarts: new Int32Array(found.length), _multiDrawCounts: new Int32Array(found.length), _multiDrawCount: 0 })
    all.push({ mesh, found, unit: g.index ? g.index.array.BYTES_PER_ELEMENT : 1, free: whole, next: 0, thinned: !many }); mesh.userData.lumped = many
  })
}
// the thinner versions of one lump. root: for every corner, which piece it belongs to; corners of different pieces are never joined
function thin(a, l, P, I, root, index) {
  let from = I.slice(l.at[0], l.at[0] + l.n[0])
  for (const cell of CLOSE) {
    const out = []; seen.clear()
    for (const i of from) to[i] = -1
    for (let k = 0; k < from.length; k += 3) {
      for (let j = 0; j < 3; j++) {
        const i = from[k + j]; if (to[i] >= 0) continue
        const p = i * 3, x = Math.floor((P[p] - l.x0) / cell), y = Math.floor((P[p + 1] - l.y0) / cell), z = Math.floor((P[p + 2] - l.z0) / cell)
        const key = ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 6) * 67108864 + ((Math.imul(x, 2654435761) ^ Math.imul(y, 2246822519) ^ Math.imul(z, 3266489917) ^ Math.imul(root[i] + 1, 668265263)) >>> 6), first = seen.get(key)
        if (first === undefined) { seen.set(key, i); to[i] = i; continue }
        const q = first * 3; to[i] = root[first] === root[i] && Math.abs(P[p] - P[q]) < cell && Math.abs(P[p + 1] - P[q + 1]) < cell && Math.abs(P[p + 2] - P[q + 2]) < cell ? first : i          // two far apart can come to the same number
      }
      const b = to[from[k]], c = to[from[k + 1]], d = to[from[k + 2]]; if (b !== c && c !== d && d !== b) out.push(b, c, d)
    }
    // a version is only worth its room if it is a good deal shorter; else the one before it serves here too
    const last = l.at.length - 1
    if (out.length < l.n[last] * 0.8 && a.free + out.length <= I.length) { I.set(out, a.free); index.addUpdateRange(a.free, out.length); index.needsUpdate = true; l.at.push(a.free); l.n.push(out.length); a.free += out.length } else { l.at.push(l.at[last]); l.n.push(l.n[last]) }
    from = out
  }
}
// one lump after another, for as many milliseconds as there are to spare; true when all is done
export function thinSome(spare) {
  const until = performance.now() + spare
  for (const a of all) if (!a.thinned) {
    const { attributes, index } = a.mesh.geometry, P = attributes.position.array, { root } = a.mesh.userData
    if (root && to.length < P.length / 3) to = new Int32Array(P.length / 3)
    while (root && a.next < a.found.length) { thin(a, a.found[a.next++], P, index.array, root, index); if (performance.now() > until) return false }
    free(root); delete a.mesh.userData.root; a.thinned = true; index.isIndex = true; done(attributes.position); done(index)
  }
  to = new Int32Array(0); seen.clear(); return true
}
// ---- what stands behind a house
// Every house has a solid box in it, from the ground to its roof. A lump all of whose corners such a box hides from the eye is hidden altogether, for
// what a box hides has no hollows. So what is left out here could not have been seen, and the picture stays the same
const solid = [], near = []; let hiding = null
// one such box; g: the frame of a street it is measured in, or nothing for the world's own
export function stands(x0, x1, y0, y1, z0, z1, g) {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1); if (g) { g.localToWorld(a); g.localToWorld(b) }
  solid.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0, y1, z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) })
}
// houses that touch hide together what none of them would alone: each is drawn out along its row, both ways, as far as its neighbours are as high as it is
function join() {
  const list = [...solid], T = 1e-6
  for (const s of solid) for (const [u0, u1, w0, w1] of [['x0', 'x1', 'z0', 'z1'], ['z0', 'z1', 'x0', 'x1']]) {
    const b = { ...s }; let grown = false, more = true
    while (more) {
      more = false
      for (const o of solid) {
        const low = Math.max(b[w0], o[w0]), high = Math.min(b[w1], o[w1]); if (o.y1 < b.y1 - T || high - low < 5 || o[u0] > b[u1] + T || o[u1] < b[u0] - T || (o[u0] >= b[u0] - T && o[u1] <= b[u1] + T)) continue
        b[u0] = Math.min(b[u0], o[u0]); b[u1] = Math.max(b[u1], o[u1]); b[w0] = low; b[w1] = high; b.y0 = Math.max(b.y0, o.y0); more = grown = true
      }
    }
    if (grown && !list.some(o => Object.keys(b).every(k => Math.abs(o[k] - b[k]) < T))) list.push(b)
  }
  return list
}
// does the straight line from p to a point run through box b before it gets there?
function stopped(b, p, x, y, z) {
  let from = 0, to = 1, d = x - p.x, s, e
  if (d === 0) { if (p.x <= b.x0 || p.x >= b.x1) return false } else { s = (b.x0 - p.x) / d; e = (b.x1 - p.x) / d; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e)); if (from >= to) return false }
  d = z - p.z
  if (d === 0) { if (p.z <= b.z0 || p.z >= b.z1) return false } else { s = (b.z0 - p.z) / d; e = (b.z1 - p.z) / d; from = Math.max(from, Math.min(s, e)); to = Math.min(to, Math.max(s, e)); if (from >= to) return false }
  d = y - p.y
  if (d === 0) return p.y > b.y0 && p.y < b.y1
  s = (b.y0 - p.y) / d; e = (b.y1 - p.y) / d; return Math.max(from, Math.min(s, e)) < Math.min(to, Math.max(s, e))
}
const behind = (l, p) => {
  for (const b of near) if (stopped(b, p, l.x0, l.y1, l.z0) && stopped(b, p, l.x1, l.y1, l.z1) && stopped(b, p, l.x0, l.y1, l.z1) && stopped(b, p, l.x1, l.y1, l.z0)
    && stopped(b, p, l.x0, l.y0, l.z0) && stopped(b, p, l.x1, l.y0, l.z1) && stopped(b, p, l.x0, l.y0, l.z1) && stopped(b, p, l.x1, l.y0, l.z0)) return true
  return false
}
// the dozen boxes in view that look largest from p
function hidingFrom(p) {
  hiding ??= join(); near.length = 0
  look: for (const b of hiding) {
    const dx = Math.max(b.x0 - p.x, 0, p.x - b.x1), dz = Math.max(b.z0 - p.z, 0, p.z - b.z1), d = Math.hypot(dx, dz); if (d === 0) continue          // over it, or in it
    for (let i = 0; i < 24; i += 4) { const a = planes[i], c = planes[i + 1], e = planes[i + 2]; if (a * (a > 0 ? b.x1 : b.x0) + c * (c > 0 ? b.y1 : b.y0) + e * (e > 0 ? b.z1 : b.z0) + planes[i + 3] < 0) continue look }
    b.large = ((b.x1 - b.x0) * dz + (b.z1 - b.z0) * dx) / d * b.y1 / (d * d + 1); near.push(b)
  }
  near.sort((a, b) => b.large - a.large); if (near.length > 12) near.length = 12
}

// ---- a ring round the whole town, of which only the arc in view is drawn. Its triangles are listed twice over, once round after the other, so that every arc is one stretch
let ring = null; const corner = new THREE.Vector3()
export function around(mesh, steps) { ring = { g: mesh.geometry, steps, each: mesh.geometry.index.count / 2 / steps } }
function arc(camera) {
  const { g, steps, each } = ring, TURN = Math.PI * 2; let least = 9, most = -9, all = !camera.isPerspectiveCamera; camera.getWorldDirection(corner); const ahead = Math.atan2(corner.x, -corner.z)
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    corner.set(x, y, 0.5).unproject(camera); corner.x -= camera.matrixWorld.elements[12]; corner.y -= camera.matrixWorld.elements[13]; corner.z -= camera.matrixWorld.elements[14]; const flat = Math.hypot(corner.x, corner.z); if (Math.abs(corner.y) > flat * 1.7) all = true
    let a = Math.atan2(corner.x, -corner.z) - ahead; a -= Math.round(a / TURN) * TURN; least = Math.min(least, a); most = Math.max(most, a)
  }
  if (all || most - least > 2.6) { g.setDrawRange(0, steps * each); return }
  // nobody gets farther than 190 m from its middle, and it begins at 840: seen from there an arc lies up to a quarter of a radian elsewhere
  const from = Math.floor((ahead + least - 0.25) / TURN * steps), many = Math.ceil((most - least + 0.5) / TURN * steps) + 1; g.setDrawRange((((from % steps) + steps) % steps) * each, many * each)
}

// names what camera has in view, each lump as finely as it needs to be for a visitor at p. Before every picture, and every picture of the shadows.
// hide: leave out what houses hide from p, which must then be where the camera is
export function see(camera, p, hide = false) {
  camera.updateMatrixWorld(); const e = through.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements
  for (let i = 0; i < 6; i++) { const row = i >> 1, s = i & 1 ? -1 : 1; for (let k = 0; k < 4; k++) planes[i * 4 + k] = e[k * 4 + 3] + s * e[k * 4 + row] }
  if (hide) hidingFrom(p); else near.length = 0
  if (ring) arc(camera)
  for (const { mesh, found, unit } of all) {
    const starts = mesh._multiDrawStarts, counts = mesh._multiDrawCounts; let n = 0
    look: for (const l of found) {
      for (let i = 0; i < 24; i += 4) { const a = planes[i], b = planes[i + 1], c = planes[i + 2]; if (a * (a > 0 ? l.x1 : l.x0) + b * (b > 0 ? l.y1 : l.y0) + c * (c > 0 ? l.z1 : l.z0) + planes[i + 3] < 0) continue look }
      if (near.length && behind(l, p)) continue
      const d = Math.hypot(Math.max(l.x0 - p.x, 0, p.x - l.x1), Math.max(l.z0 - p.z, 0, p.z - l.z1)); let level = 0; while (level < 4 && d > FROM[level] * (l.level > level ? 0.92 : 1)) level++
      l.level = level; const v = l.at.length > 4 ? level : 0, start = l.at[v] * unit
      if (n && starts[n - 1] + counts[n - 1] * unit === start) counts[n - 1] += l.n[v]; else { starts[n] = start; counts[n++] = l.n[v] }
    }
    mesh._multiDrawCount = n; if (mesh.userData.lumped) mesh.visible = n > 0
  }
}
