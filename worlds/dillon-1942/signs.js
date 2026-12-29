// Signs that hang out over the pavement, and the people the photo caught.
import * as THREE from 'three'
import { PLATE_TALL, shared } from './plate.js'
import { FX, FZ, PHOTO, hit, hitPlane, ray } from './measure.js'
import { free } from './far.js'

// a sign stands square to its wall. xs: left and right pixel of its face; ys: its corners' heights, from top left round to
// bottom left; wall 'z' is the left façade, where the sign's right end is at the wall, 'x' the right one, where its left end is
const cross = [[0, 0.17], [0.2, 0.17], [0.2, 0], [0.805, 0], [0.805, 0.17], [1, 0.17], [1, 0.845], [0.805, 0.845], [0.805, 1], [0.2, 1], [0.2, 0.845], [0, 0.845]]
const plain = [[0, 0], [1, 0], [1, 1], [0, 1]]
const boards = [
  { name: 'bud', xs: [794, 950], ys: [1935, 1945, 2057, 2050], wall: 'z', gap: 0.35, thick: 0.2, shape: cross },
  { name: 'johnny', xs: [720, 813], ys: [1795, 1806, 1892, 1885], wall: 'z', gap: 0.45, thick: 0.17 },
  { name: 'schlitz', xs: [147, 267], ys: [1963, 1960, 2089, 2085], wall: 'z', gap: 0.2, thick: 0.18 },
  { name: 'moose', xs: [1205, 1285], ys: [2121, 2127, 2172, 2168], wall: 'z', gap: 0.12, thick: 0.08 },
  { name: 'pheasant', xs: [3655, 3824], ys: [2150, 2148, 2173, 2173], wall: 'x', gap: 0.3, thick: 0.2 },
  { name: 'highlander', xs: [3598, 3722], ys: [2217, 2216, 2242, 2242], wall: 'x', gap: 0.15, thick: 0.2 },
  { name: 'eagle', xs: [3800, 3899], ys: [2205, 2205, 2226, 2226], wall: 'x', gap: 0.9, thick: 0.15 },
  { name: 'bud2', xs: [3783, 3900], ys: [2229, 2229, 2261, 2261], wall: 'x', gap: 0.6, thick: 0.15 },
  { name: 'mint', xs: [3911, 3953], ys: [2068, 2068, 2215, 2215], wall: 'x', gap: 0.3, thick: 0.3 }
]
const surface = (points, uvs, triangles) => {
  const g = new THREE.BufferGeometry().setFromPoints(triangles.flat().map(i => points[i]))
  if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(triangles.flat().flatMap(i => uvs[i]), 2))
  g.computeVertexNormals(); return g
}

// along one line of a picture, `size` pixels that lie `step` apart from s on: into b the mean of a over the 2k + 1 pixels round each
function mean(a, b, s, step, size, k) {
  let sum = 0; for (let i = -k; i <= k; i++) sum += a[s + Math.min(size - 1, Math.max(0, i)) * step]
  for (let i = 0; i < size; i++) { b[s + i * step] = sum / (2 * k + 1); sum += a[s + Math.min(size - 1, i + k + 1) * step] - a[s + Math.max(0, i - k) * step] }
}
// and into next the one of those best names, up to r pixels to either side, that is the lightest (way 1) or the darkest (-1). queue: the ones that may still be it farther on
function most(best, next, light, way, s, step, size, r, queue) {
  let head = 0, tail = 0, j = 0
  for (let i = 0; i < size; i++) {
    for (const end = Math.min(size - 1, i + r); j <= end; j++) { const v = light[best[s + j * step]] * way; while (tail > head && light[best[s + queue[tail - 1] * step]] * way < v) tail--; queue[tail++] = j }
    while (queue[head] < i - r) head++
    const b = best[s + i * step], q = best[s + queue[head] * step]; next[s + i * step] = (light[q] - light[b]) * way > 0 ? q : b
  }
}

// The near signs are only 80 to 160 photo pixels wide, and soft when you stand under them. Their letters keep the photo's own
// shapes, but every blurred edge is drawn again as a clean one between the darkest and the lightest colour within r pixels
function crisp(image, r = 8) {
  const w = image.width, h = image.height, c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0); const d = g.getImageData(0, 0, w, h), from = d.data.slice(), n = w * h, light = new Float32Array(n)
  for (let i = 0; i < n; i++) light[i] = from[i * 4] * 0.3 + from[i * 4 + 1] * 0.59 + from[i * 4 + 2] * 0.11
  const spare = new Float32Array(n), queue = new Int32Array(Math.max(w, h))
  const smooth = (a, k) => { for (let y = 0; y < h; y++) mean(a, spare, y * w, 1, w, k); for (let x = 0; x < w; x++) mean(spare, a, x, w, h, k); return a }
  smooth(smooth(light, 2), 2)          // (first the ripples of the enlarged photo go, or every one of them becomes a blot on a letter's edge)
  // which pixel near each one is the lightest (way 1) or the darkest (way -1): first along the rows, then down the columns
  const pick = way => {
    const best = new Int32Array(n), next = new Int32Array(n); for (let i = 0; i < n; i++) best[i] = i
    for (let y = 0; y < h; y++) most(best, next, light, way, y * w, 1, w, r, queue); for (let x = 0; x < w; x++) most(next, best, light, way, x, w, h, r, queue); free(next); return best
  }
  // enamel is one even red and one even white: the colours of either side are evened out over a hand's breadth
  const low = pick(-1), high = pick(1), even = from_ => [0, 1, 2].map(k => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = from[from_[i] * 4 + k]; return smooth(a, 7) }), dark = even(low), pale = even(high)
  for (let i = 0; i < n; i++) {
    const a = low[i], b = high[i], span = light[b] - light[a]; if (span < 24) continue
    let t = Math.min(1, Math.max(0, ((light[i] - light[a]) / span - 0.39) / 0.18)); t = t * t * (3 - 2 * t); const sure = Math.min(1, (span - 24) / 40)
    for (let k = 0; k < 3; k++) d.data[i * 4 + k] = from[i * 4 + k] * (1 - sure) + (dark[k][i] * (1 - t) + pale[k][i] * t) * sure
  }
  g.putImageData(d, 0, 0); for (const a of [low, high, ...dark, ...pale, light, spare, from]) free(a); return c
}
// the photo holds too little of this one to draw up again, so it is lettered afresh, each word where the photo has it
function rooms() {
  const c = document.createElement('canvas'); c.width = 500; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#2b2f35'; g.fillRect(0, 0, 500, 300); g.fillStyle = '#121012'; g.fillRect(100, 34, 372, 180)
  g.strokeStyle = '#5a5c68'; g.lineWidth = 3; g.strokeRect(100, 34, 372, 180); g.fillStyle = g.strokeStyle = '#a9a4b0'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = 'bold 60px Georgia, "Times New Roman", serif'; g.fillText('MOOSE', 340, 90, 236); g.fillText('ROOMS', 324, 172, 218)
  g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(190, 72); g.bezierCurveTo(150, 40, 104, 66, 116, 104); g.bezierCurveTo(128, 138, 180, 122, 186, 76); g.bezierCurveTo(194, 130, 186, 172, 160, 194); g.stroke()      // the flourish beside them
  return c
}

const pictures = new Map(boards.filter(b => b.name !== 'moose').map(({ name }) => [name, new THREE.ImageLoader().loadAsync(`tex/sign-${name}.jpg`)]))          // fetched at once, while the script does other things
export async function hangSigns({ scene, add, M }) {
  await Promise.all(boards.map(async ({ name, xs: [x0, x1], ys, wall, gap, thick, shape = plain }) => {
    const picture_ = name === 'moose' ? rooms() : await pictures.get(name), map = new THREE.CanvasTexture(['bud', 'johnny', 'schlitz', 'pheasant'].includes(name) ? crisp(picture_) : picture_); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
    const mid = (ys[0] + ys[2]) / 2, end = wall === 'z' ? hit(x1, mid, 'z', FZ + gap) : hit(x0, mid, 'x', FX + gap), axis = wall === 'z' ? 'x' : 'z', at = end[axis]
    const [tl, tr, br, bl] = [[x0, ys[0]], [x1, ys[1]], [x1, ys[2]], [x0, ys[3]]].map(p => hit(p[0], p[1], axis, at))
    const spot = ([u, v]) => new THREE.Vector3().lerpVectors(new THREE.Vector3().lerpVectors(tl, tr, u), new THREE.Vector3().lerpVectors(bl, br, u), v)
    const face = shape.map(spot), rear = face.map(p => { const q = p.clone(); q[axis] -= thick; return q })
    const triangles = THREE.ShapeUtils.triangulateShape(shape.map(p => new THREE.Vector2(p[0], 1 - p[1])), []), n = shape.length
    // the photo's own light is already in the picture, so it takes no more; the other side carries the same words, in the shade
    const picture = (points, flip, colour) => {
      const m = add(scene, surface(points, shape.map(([u, v]) => [flip ? 1 - u : u, 1 - v]), triangles), new THREE.MeshBasicMaterial({ map, color: colour, side: THREE.DoubleSide })); m.userData.keep = true
    }
    picture(face, false, 0xffffff); picture(rear, true, 0x8e8c96)
    add(scene, surface([...face, ...rear], null, face.flatMap((_, i) => { const j = (i + 1) % n; return [[i, j, n + j], [i, n + j, n + i]] })), M.edge)
    // the arm it hangs from
    const from = wall === 'z' ? new THREE.Vector3(at, Math.max(tl.y, tr.y) + 0.12, FZ) : new THREE.Vector3(FX, Math.max(tl.y, tr.y) + 0.12, at), out = wall === 'z' ? tl.z - FZ : tr.x - FX
    const arm = add(scene, new THREE.CylinderGeometry(0.02, 0.02, out + 0.1, 8).rotateX(Math.PI / 2), M.edge)
    if (wall === 'z') arm.position.set(at - thick / 2, from.y, FZ + out / 2 + 0.05); else { arm.rotation.y = Math.PI / 2; arm.position.set(FX + out / 2 + 0.05, from.y, at - thick / 2) }
  }))
}

// The men the photo caught, cut out of it along their outlines (photo pixels) and standing where they stood. Each turns a little
// towards the visitor; a flat figure can't be walked round, so whoever comes close, or far to one side, sees them go indoors.
// foot: where they touch the ground; far: metres along the view; into: the way in; near: how close is too close
export const MEN = [
  { foot: [920, 2543], far: 44.0, into: [0.35, 0, -1.25], near: 7, line: [[909, 2356], [909, 2345], [913, 2342], [925, 2340], [930, 2347], [938, 2352], [939, 2358], [933, 2361], [934, 2368], [931, 2375], [934, 2386], [939, 2393], [941, 2410], [942, 2424], [947, 2436], [950, 2447], [948, 2458], [942, 2460], [940, 2464], [940, 2480], [936, 2500], [933, 2520], [933, 2536], [936, 2543], [899, 2544], [898, 2534], [902, 2518], [903, 2500], [903, 2478], [903, 2461], [893, 2456], [892, 2450], [900, 2447], [898, 2420], [899, 2392], [902, 2378], [911, 2370], [913, 2362]] },
  { foot: [980, 2543], far: 44.2, into: [-0.2, 0, -1.2], near: 7, line: [[969, 2355], [977, 2350], [979, 2341], [984, 2338], [996, 2338], [999, 2347], [1003, 2352], [1001, 2356], [999, 2366], [1003, 2374], [1006, 2390], [1006, 2420], [1005, 2440], [1004, 2453], [1000, 2463], [996, 2466], [999, 2478], [999, 2500], [1000, 2520], [998, 2536], [1001, 2544], [956, 2544], [957, 2538], [968, 2535], [970, 2520], [968, 2500], [969, 2478], [974, 2466], [976, 2450], [975, 2430], [975, 2405], [974, 2398], [979, 2388], [984, 2378], [983, 2372], [978, 2370], [976, 2362]] },
  { foot: [3761, 2479], far: 71.4, into: [-2.2, 0, 0], near: 16, line: [[3745, 2380], [3750, 2373], [3756, 2370], [3762, 2373], [3766, 2380], [3764, 2387], [3773, 2391], [3779, 2402], [3783, 2416], [3782, 2429], [3784, 2434], [3784, 2451], [3777, 2452], [3776, 2459], [3768, 2459], [3768, 2478], [3757, 2479], [3754, 2465], [3750, 2450], [3746, 2434], [3740, 2430], [3739, 2416], [3740, 2400], [3742, 2391], [3750, 2387], [3750, 2382]] }
]
export const cutOut = (map = null, alphaMap = null) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map, alphaMap })
export function buildPeople(scene) {
  const c = document.createElement('canvas'); c.width = 128 * MEN.length; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, 512); g.lineJoin = 'round'
  const uv1 = (i, x, y, box) => [(i * 128 + 6 + (x - box[0]) * 2) / c.width, 1 - (6 + (y - box[1]) * 2) / 512]
  const all = MEN.map((man, i) => {
    const xs = man.line.map(p => p[0]), ys = man.line.map(p => p[1]), box = [Math.min(...xs) - 2, Math.min(...ys) - 2, Math.max(...xs) + 2, Math.max(...ys) + 2]
    g.beginPath(); for (const [x, y] of man.line) g.lineTo(i * 128 + 6 + (x - box[0]) * 2, 6 + (y - box[1]) * 2); g.closePath(); g.strokeStyle = 'rgb(105,105,105)'; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#fff'; g.fill()
    const foot = ray(...man.foot).multiplyScalar(man.far); foot.y += PHOTO.eye; const n = new THREE.Vector3(-foot.x, 0, -foot.z).normalize(), r = new THREE.Vector3(n.z, 0, -n.x)
    const s = new THREE.PlaneGeometry(1, 1, 3, 8), at = s.attributes.position, uv = s.attributes.uv, second = []
    for (let k = 0; k < at.count; k++) {
      const x = box[0] + uv.getX(k) * (box[2] - box[0]), y = box[3] - uv.getY(k) * (box[3] - box[1]), q = hitPlane(x, y, foot, n).sub(foot); at.setXYZ(k, q.dot(r), q.y, 0); uv.setXY(k, x / PHOTO.w, (1 - y / PHOTO.h) * PLATE_TALL); second.push(...uv1(i, x, y, box))
    }
    s.setAttribute('uv1', new THREE.Float32BufferAttribute(second, 2)); s.computeBoundingSphere()
    const m = new THREE.Mesh(s, cutOut()); m.visible = false; m.userData.keep = true; m.renderOrder = 2; m.position.copy(foot); scene.add(m)
    return { ...man, m, foot, box, home: Math.atan2(n.x, n.z), turn: 0, in_: 0, going: false }
  })
  const mask = new THREE.CanvasTexture(c); mask.channel = 1
  const to = new THREE.Vector3(), ahead = new THREE.Vector3()
  return {
    boxes: all.map(p => [...p.box, p.far]),
    dress() { for (const { m } of all) { m.material.map = shared.plate.value; m.material.alphaMap = mask; m.material.needsUpdate = true } },
    hide() { for (const { m } of all) m.visible = false },
    // held: the view has been set down here and not walked to, so nothing is caught half way
    look(camera, dt, held) {
      const strayed = camera.position.distanceTo(shared.plateEye.value)
      for (const p of all) {
        to.copy(camera.position).sub(p.foot); to.y = 0; const away = to.length(); let side = Math.atan2(to.x, to.z) - p.home; side = Math.atan2(Math.sin(side), Math.cos(side))
        const shy = away < p.near || Math.abs(side) > 1.05
        if (shy) p.going = true
        else if (p.going && away > p.near + 7 && Math.abs(side) < 0.8 && (held || camera.getWorldDirection(ahead).dot(to) > 0)) { p.going = false; p.in_ = 0 }          // out again only behind the visitor's back
        p.in_ = held ? (p.going ? 1 : 0) : Math.min(1, p.in_ + (p.going ? dt / 1.7 : 0))
        const t = p.in_, want = Math.max(-0.6, Math.min(0.6, side * 0.72)); p.turn = held ? want : p.turn + (want - p.turn) * (1 - Math.exp(-dt * 1.6))
        p.m.visible = t < 1; if (t === 1) continue
        const walk = t * t * (3 - 2 * t), dim = 1 - 0.9 * Math.min(1, walk * 1.25); p.m.position.set(p.foot.x + p.into[0] * walk, p.foot.y + Math.abs(Math.sin(t * 9)) * 0.012, p.foot.z + p.into[2] * walk)
        p.m.rotation.y = p.home + p.turn * (1 - walk); p.m.scale.setScalar(1 + 0.06 * THREE.MathUtils.smoothstep(strayed, 1, 9)); p.m.material.color.setScalar(dim); p.m.material.opacity = 1 - THREE.MathUtils.smoothstep(t, 0.6, 1)
      }
    }
  }
}
