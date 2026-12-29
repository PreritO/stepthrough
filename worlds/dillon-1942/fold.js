// The town is built out of some thirty thousand little shapes, and joined into a few dozen meshes. All of them alive at once, each with its own object, matrices and
// arrays, and then a second time while they were being joined, took more memory than everything else in the page together, and a phone's browser ends a page that takes too
// much. So they never are: as soon as a part of town stands (a shop, a car, a house) its shapes are folded into plain long lists of numbers, and their objects used again
// for the next part. What comes out is the same, corner for corner and in the same order, as if everything had waited for the end
import * as THREE from 'three'
import { dyed } from './plate.js'
import { free, lumpOf, lumps } from './far.js'

// a list of numbers that grows, in the room its numbers need and not in the eight bytes and more an array of the script's own takes for each
export class Pile {
  constructor(Kind = Float32Array, first = 384) { this.a = new Kind(first); this.length = 0 }
  // up to six at a time (and not any number, which would make an array of them on every call)
  push(p, q, r, s, t, u) {
    const n = arguments.length, at = this.length; if (at + n > this.a.length) { const old = this.a; this.a = new old.constructor(old.length * 2); this.a.set(old); free(old) }
    const { a } = this; a[at] = p; if (n > 1) a[at + 1] = q; if (n > 2) a[at + 2] = r; if (n > 3) a[at + 3] = s; if (n > 4) a[at + 4] = t; if (n > 5) a[at + 5] = u; this.length = at + n
  }
  done() { const b = this.a.slice(0, this.length); free(this.a); this.a = null; return b }          // cut to its length; nothing can be added any more
}

// what a corner may carry: how many numbers, of which sort
const CARRIES = { position: [3, Float32Array], normal: [3, Float32Array], dye: [4, Uint8Array, true], sway: [1, Float32Array], run: [1, Float32Array], from: [3, Float32Array], tint: [4, Uint8Array, true], base: [4, Uint8Array, true], pane: [4, Float32Array], shop: [4, Float32Array], fill: [4, Float32Array], car: [4, Float32Array], lay: [2, Int16Array, true] }
const ROOM = 6144          // corners in one block of a store. Blocks are never copied to grow, only added to
const turn = new THREE.Matrix3()

class Store {
  constructor(names) { this.names = names; this.blocks = []; this.pieces = [] }
  block(n, m) {
    const last = this.blocks[this.blocks.length - 1]; if (last && last.n + n <= last.most && last.m + m <= last.index.length) return last
    const most = Math.max(n, ROOM), b = { n: 0, m: 0, most, index: new Uint32Array(Math.max(m, ROOM * 1.6 | 0)) }; for (const name of this.names) b[name] = new CARRIES[name][1](most * CARRIES[name][0]); this.blocks.push(b); return b
  }
  // one shape, set down where it stands. both: a sheet to be seen from either side gets a back of its own; slim: it stands in front of walls, see measureDepth() in plate.js
  take(geometry, matrix, { order = 0, dye, both = false, slim = false } = {}) {
    const { index, attributes } = geometry, n = attributes.position.count, I = index?.array, m = I ? I.length : n, k = both ? 2 : 1, b = this.block(n * k, m * k), e = matrix.elements, P = attributes.position.array, X = b.position, v = b.n, i = b.m
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let c = 0, p = 0, q = v * 3; c < n; c++, p += 3, q += 3) {
      const x = P[p], y = P[p + 1], z = P[p + 2], a = X[q] = Math.fround(e[0] * x + e[4] * y + e[8] * z + e[12]), h = X[q + 1] = Math.fround(e[1] * x + e[5] * y + e[9] * z + e[13]), d = X[q + 2] = Math.fround(e[2] * x + e[6] * y + e[10] * z + e[14])
      if (a < x0) x0 = a; if (a > x1) x1 = a; if (h < y0) y0 = h; if (h > y1) y1 = h; if (d < z0) z0 = d; if (d > z1) z1 = d
    }
    if (both) X.copyWithin((v + n) * 3, v * 3, (v + n) * 3)
    for (const name of this.names) {
      if (name === 'position') continue
      const each = CARRIES[name][0], to = b[name]
      if (name === 'dye') { for (let q = v * 4, end = (v + n * k) * 4; q < end; q += 4) { to[q] = dye[0]; to[q + 1] = dye[1]; to[q + 2] = dye[2] } continue }
      if (name === 'normal') {
        const N = attributes.normal.array, t = turn.getNormalMatrix(matrix).elements
        for (let c = 0, p = 0, q = v * 3; c < n; c++, p += 3, q += 3) { const x = N[p], y = N[p + 1], z = N[p + 2], a = t[0] * x + t[3] * y + t[6] * z, h = t[1] * x + t[4] * y + t[7] * z, d = t[2] * x + t[5] * y + t[8] * z, l = 1 / (Math.sqrt(a * a + h * h + d * d) || 1); to[q] = a * l; to[q + 1] = h * l; to[q + 2] = d * l }
        if (both) for (let q = v * 3, end = (v + n) * 3; q < end; q++) to[q + n * 3] = -to[q]; continue
      }
      if (name === 'lay' && !attributes.lay) continue          // most of a car has nothing laid on it: noughts
      to.set(attributes[name].array, v * each); if (both) to.copyWithin((v + n) * each, v * each, (v + n) * each)
    }
    if (I) b.index.set(I, i); else for (let c = 0; c < m; c++) b.index[i + c] = c
    if (both) for (let c = 0; c < m; c += 3) { b.index[i + m + c] = b.index[i + c] + n; b.index[i + m + c + 1] = b.index[i + c + 2] + n; b.index[i + m + c + 2] = b.index[i + c + 1] + n }
    b.n += n * k; b.m += m * k; this.pieces.push({ b, v, n: n * k, i, count: m * k, order, slim, key: lumpOf((x0 + x1) / 2, (z0 + z1) / 2), x0, y0, z0, x1, y1, z1 })
  }
  // all of it as one geometry, the pieces of one lump together, and otherwise in the order of the scene. The store is empty then
  join() {
    const list = this.pieces.sort((a, b) => a.key - b.key || a.order - b.order), corners = list.reduce((s, p) => s + p.n, 0), index = new Uint32Array(list.reduce((s, p) => s + p.count, 0)), g = new THREE.BufferGeometry()
    for (const name of this.names) {
      const [each, Kind, share = false] = CARRIES[name], all = new Kind(corners * each); let at = 0
      for (const p of list) { all.set(p.b[name].subarray(p.v * each, (p.v + p.n) * each), at); at += p.n * each } for (const b of this.blocks) { free(b[name]); b[name] = null }
      g.setAttribute(name, new THREE.BufferAttribute(all, each, share))
    }
    let first = 0, at = 0; for (const p of list) { const I = p.b.index; for (let k = 0; k < p.count; k++) index[at + k] = I[p.i + k] + first; first += p.n; at += p.count }
    for (const b of this.blocks) free(b.index); for (const p of list) p.b = null; g.setIndex(new THREE.BufferAttribute(index, 1)); this.blocks = []; this.pieces = []; return { g, list }
  }
}

const has = (material, word) => (material?.userData.kind ?? '').split(' ').includes(word)
// paint: as in main.js
export function folder(scene, paint) {
  const stores = new Map(), rest = new Store(['position']), dyes = new Map(), done = new WeakSet(), spare = [], MANY = 200000, fronts = []; let counted = 0
  // where an object comes when the scene is gone through from the top: the number of whatever it hangs in, then its own. They get their numbers in that order when they are first seen
  const place = m => { let at = 0, deep = 0, unit = 1; for (let o = m; o !== scene; o = o.parent) deep++; if (deep > 3 || counted >= MANY) console.error('fold.js: deeper or more than it can count'); for (let i = deep; i < 3; i++) unit *= MANY; for (let o = m; o !== scene; o = o.parent) { at += o.serial * unit; unit *= MANY } return at }
  const fold = () => {
    scene.updateMatrixWorld(true); const found = [], parents = new Set(); scene.traverse(m => { m.serial ??= ++counted; if (m.isMesh && !done.has(m)) found.push(m) })
    for (const m of found) {
      const { material, geometry, matrixWorld, userData } = m, { kind, graze } = material.userData, sway = has(material, 'SWAY'), both = material.side === THREE.DoubleSide && kind !== undefined && !sway && !userData.keep
      if (userData.keep) { if (userData.slim) rest.take(geometry, matrixWorld); done.add(m); continue }
      // what is of one kind has one material and is one mesh, whatever its colour, which its corners carry. In lumps, see far.js
      const side = both ? THREE.FrontSide : material.side, name = kind === undefined ? material.uuid : [kind, graze, side].join(); let s = stores.get(name)
      if (!s) {
        s = new Store(['position', 'normal', ...(sway ? ['sway', 'run'] : []), ...(has(material, 'COPY') ? ['from', 'tint', 'base'] : []), ...(has(material, 'ROOM') ? ['pane', 'shop', 'fill'] : []), ...(has(material, 'CABIN') || has(material, 'LENS') ? ['car'] : has(material, 'GLOSS') || has(material, 'CHROME') ? ['lay'] : []), ...(kind === undefined ? [] : ['dye'])])
        stores.set(name, Object.assign(s, { first: Infinity, kind, graze }))
      }
      if (kind !== undefined && !dyes.has(material)) dyes.set(material, dyed(1, material.color).array)
      const order = place(m); if (order < s.first) Object.assign(s, { first: order, own: both, material }); s.take(geometry, matrixWorld, { order, dye: dyes.get(material), both, slim: userData.slim }); parents.add(m.parent)
      spare.push(m)
    }
    for (const p of parents) p.children = p.children.filter(m => !m.isMesh || done.has(m)); for (const m of spare) if (m.parent) { m.parent = null; m.geometry = m.material = undefined; m.serial = undefined }
  }
  return {
    fold, rest,
    // a mesh to build with, perhaps one that has served before. Whoever gets one may turn and move it until the next fold()
    mesh(geometry, material) {
      const m = spare.pop(); if (!m) return new THREE.Mesh(geometry, material)
      m.geometry = geometry; m.material = material; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0, 'XYZ'); m.scale.set(1, 1, 1); m.userData = {}; return m
    },
    leave(m) { done.add(m) },          // one that stays as it is
    // and at the end each store is a mesh, one after the other
    finish(add) {
      fold(); spare.length = 0
      for (const s of [...stores.values()].sort((a, b) => a.first - b.first)) {
        const { g, list } = s.join(), m = add(scene, g, s.own ? paint(0xffffff, THREE.FrontSide, s.graze, s.kind) : s.material)
        if (has(m.material, 'WALK') || has(m.material, 'COPY')) m.castShadow = false          // pavements throw no shadow (their kerbstones do): lying flat, they would only shade themselves, in rows like brick paving
        if (s.kind !== undefined) lumps(m, list); let at = 0; const parts = []; for (const p of list) { if (p.slim) parts.push(at, p.count); at += p.count } if (parts.length) fronts.push([g, parts])
      }
      stores.clear()
    },
    // everything that stands in front of walls, one shape after another: the corners are the town's own, only the lists of them are made for it. Once
    *front() {
      yield rest.join().g
      for (const [g, parts] of fronts) {
        const I = g.index.array, own = new Uint32Array(parts.reduce((s, n, i) => i % 2 ? s + n : s, 0)); let at = 0; for (let i = 0; i < parts.length; i += 2) { own.set(I.subarray(parts[i], parts[i] + parts[i + 1]), at); at += parts[i + 1] }
        const only = new THREE.BufferGeometry(); only.setAttribute('position', g.attributes.position); only.setIndex(new THREE.BufferAttribute(own, 1)); yield only; free(own)
      }
      fronts.length = 0
    }
  }
}
