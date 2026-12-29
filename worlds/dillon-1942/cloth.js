// Awnings: canvas over an iron frame, sagging between its ribs, with a scalloped edge that stirs in the wind.
import * as THREE from 'three'
import { wearPhoto } from './plate.js'

// a grid of points p(s, t) with s and t from 0 to 1; sway(s, t) says how freely each point moves
// bands: how many stripes there are from one side to the other
function sheet(p, sway, across, down, bands = 1, first = 0.34) {          // first: where the first dark stripe's middle is, in stripes; plate.js draws it at 0.34
  const at = [], free = [], run = [], index = []
  for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) { const q = p(i / across, j / down); at.push(q.x, q.y, q.z); free.push(sway(i / across, j / down)); run.push(i / across * bands + 0.34 - first) }
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) { const k = j * (across + 1) + i, m = k + across + 1; index.push(k, k + 1, m + 1, k, m + 1, m) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(free, 1)); g.setAttribute('run', new THREE.Float32BufferAttribute(run, 1))
  g.setIndex(index); g.computeVertexNormals(); return g
}
const between = (a, b, t) => new THREE.Vector3().lerpVectors(a, b, t)

// back: left and right corner on the wall; front: the same two at the outer bar; drop: metres the edge hangs below the bar.
// left and right are as you face the wall
// sag: how far the cloth hangs below a straight line from wall to bar; the photo's striped ones hang by a hand's length
// first: where its stripes begin. Counted in the photo: 41 dark ones across the right street's, 25 across the left's, one every 17.7 cm on all three
const STRIPE = 0.177
export function awning(add, parent, { back: [a, b], front: [d, c], drop, cloth, edge = cloth, iron, sag = 0.035, first }) {
  const width = c.distanceTo(d), ribs = Math.max(1, Math.round(width / 1.3)), lobes = Math.max(2, Math.round(width / 0.15))
  const slope = (s, t) => {                                     // t: 0 at the bar, 1 at the wall
    const q = between(between(d, c, s), between(a, b, s), t); q.y -= Math.sin(t * Math.PI) * (sag + 0.02 * Math.abs(Math.sin(s * ribs * Math.PI))); return q
  }
  const lobe = (s, n) => 0.045 * (1 - Math.abs(Math.sin(s * n * Math.PI)))
  // (it lies still where the end pieces are sewn to it, or in a gust one would see daylight between them)
  add(parent, sheet(slope, (s, t) => 0.3 * Math.sin(t * Math.PI) * Math.min(1, Math.min(s, 1 - s) * width / 0.5), ribs * 8, 8, width / STRIPE, first), cloth)
  add(parent, sheet((s, t) => { const q = between(d, c, s); q.y -= (1 - t) * (drop - lobe(s, lobes)); return q }, (s, t) => 1 - t, lobes * 6, 3), edge)
  const low = Math.min(d.y, c.y) - drop, side = Math.max(2, Math.round(a.distanceTo(d) / 0.15))
  for (const end of [0, 1]) {
    add(parent, sheet((s, t) => {
      const k = end ? s : 1 - s, top = slope(end, k), foot = low + lobe(s, side); return new THREE.Vector3(top.x, foot + (Math.max(top.y + 0.003, foot) - foot) * t, top.z)
    }, (s, t) => 0.6 * (1 - t), side * 6, 3, Math.hypot(a.x - d.x, a.z - d.z) / STRIPE, 0.13), cloth)
  }
  const rod = (p, q, r) => { const g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), 8).rotateX(Math.PI / 2), m = add(parent, g, iron); m.position.copy(p).lerp(q, 0.5); m.lookAt(parent.localToWorld(q.clone())) }
  const inward = new THREE.Vector3(a.x - d.x, 0, a.z - d.z).addScaledVector(new THREE.Vector3(b.x - c.x, 0, b.z - c.z), 1).normalize().multiplyScalar(0.05)
  const under = p => new THREE.Vector3(p.x, p.y - 0.03, p.z).add(inward)
  { const p = under(d), q = under(c), t = 0.05 / p.distanceTo(q); rod(between(p, q, t), between(p, q, 1 - t), 0.014) }          // (short of the end pieces, or its ends would show through them)
  for (const [w, f, way] of [[a, d, 1], [b, c, -1]]) { const clear = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize().multiplyScalar(0.035 * way); rod(new THREE.Vector3(w.x, f.y - 0.12, w.z).add(clear), under(f).add(clear), 0.012) }          // a little inside the end pieces, which stir
}

// one wound up: the cloth on its roller, uneven as hands leave it, and under it the bar with the scalloped edge hanging down. u0, u1: its ends along the wall, v: the roller's height
export function furled(add, parent, u0, u1, v, { cloth, iron, drop = 0.19 }) {
  const width = u1 - u0, rings = Math.max(6, Math.round(width / 0.16)), at_ = (s, a) => {          // a: round the roll, 0 straight out from the wall. Where the turns lie over one another it is a little thicker
    const x = s * width, r = 0.092 + 0.007 * Math.sin(x * 4.1 + u0) + 0.005 * Math.sin(x * 9.7 + u1) + 0.006 * Math.sin(a * 3 + x * 1.3); return new THREE.Vector3(u0 + x, v + Math.sin(a) * r - 0.018 * Math.sin(s * Math.PI), 0.155 + Math.cos(a) * r)
  }
  // (its front in two halves, below and above: light.js lays each piece of cloth out flat, and a whole roll would lie on itself)
  for (const [from, to] of [[-1.7, -0.25], [-0.25, 1.2]]) add(parent, sheet((s, t) => at_(s, from + (to - from) * t), () => 0, rings, 5, width / STRIPE), cloth)
  const lobes = Math.max(2, Math.round(width / 0.15)), bar = v - 0.095, at = 0.225
  add(parent, sheet((s, t) => new THREE.Vector3(u0 + width * s, bar - (1 - t) * (drop - 0.045 * (1 - Math.abs(Math.sin(s * lobes * Math.PI)))) - 0.012 * Math.sin(s * Math.PI), at + 0.012 * Math.sin(s * width * 3.3) * (1 - t)), (s, t) => 0.7 * (1 - t), lobes * 6, 3, width / STRIPE), cloth)
  add(parent, new THREE.CylinderGeometry(0.014, 0.014, width, 8).rotateZ(Math.PI / 2), iron).position.set((u0 + u1) / 2, bar, at - 0.018)
}

// words painted on the hanging edge: [text, from, to] as parts of its width, or [text, [[begin, end] of every letter]]
export function painted(scene, { front: [d, c], drop }, words, { colour = '#33262d', high = 0.62, foot = 0.24 } = {}) {
  const width = c.distanceTo(d), canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = Math.round(2048 * drop / width)
  const g = canvas.getContext('2d'), tall = canvas.height * high
  g.fillStyle = colour; g.textBaseline = 'alphabetic'
  for (const [text, from, to] of words) {
    // each letter by hand: set on its own place, a hair off level, as a brush would leave it
    const own = Array.isArray(from), each = own ? 0 : (to - from) * 2048 / text.length; g.font = `bold ${tall * 1.36}px Futura, "Avenir Next Condensed", "Trebuchet MS", sans-serif`          // own: where every letter begins and ends is known
    for (let i = 0; i < text.length; i++) {
      g.textAlign = 'center'; const { width, actualBoundingBoxLeft: before, actualBoundingBoxRight: after } = g.measureText(text[i]), k = own ? (from[i][1] - from[i][0]) * 2048 / (before + after) : Math.min(1.25, each * 0.8 / width)
      g.save(); g.translate(own ? from[i][0] * 2048 + before * k : from * 2048 + each * (i + 0.5), canvas.height * (1 - foot) + Math.sin(i * 7.3) * tall * 0.03); g.rotate(Math.sin(i * 4.1) * 0.025)
      g.scale(k, 1); g.fillText(text[i], 0, 0); g.restore()
    }
  }
  g.globalCompositeOperation = 'destination-out'
  // worn along the weave of the cloth: many hairline specks, no big chips
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.13})`; const x = Math.random() * 2048, y = Math.random() * canvas.height; if (i % 2) g.fillRect(x, y, 1 + Math.random() * 3, 0.8); else g.fillRect(x, y, 0.8, 1 + Math.random() * 3) }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const out = new THREE.Vector3().subVectors(c, d).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(0.006)
  const quad = sheet((s, t) => { const q = between(d, c, s).add(out); q.y -= (1 - t) * drop; return q }, (s, t) => 1 - t, 48, 3), uv = []
  for (let j = 0; j <= 3; j++) for (let i = 0; i <= 48; i++) uv.push(i / 48, j / 3)
  quad.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const m = new THREE.Mesh(quad, wearPhoto(new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false }), 0.08, 'INK SWAY'))
  m.receiveShadow = true; m.userData.keep = true; scene.add(m)
}
