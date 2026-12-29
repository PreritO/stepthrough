// Dillon, Montana, August 1942: the block in the photo, the visitor, and the parts from the other files put together.
import * as THREE from 'three'
import { aimPlate, closeShade, loadPlate, lookAhead, lookFrom, measureDepth, measureSky, passes, planLight, reflectStreet, settleLight, shared, wearPhoto } from './plate.js'
import { early } from './early.js'
import { tryDepths } from './deep.js'
import { foliage } from './trees.js'
import { SUNLIT } from './light.js'
import { awning, painted } from './cloth.js'
import { buildFrontage } from './frontage.js'
import { buildUpstairs, dressBay } from './upstairs.js'
import { buildPeople, cutOut, hangSigns } from './signs.js'
import { buildDust, buildFolk, buildGust, buildSparrows, swing } from './life.js'
import { buildTown, buildSky } from './town.js'
import { buildCars } from './cars.js'
import { buildHands, buildEars } from './walk.js'
import { dirt, doors, doorway, soil } from './ground.js'
import { showcase } from './rooms.js'
import { lightMeter } from './adapt.js'
import { ready, see, stands, thinSome } from './far.js'
import { folder } from './fold.js'
import { answer, ask, later } from './gauge.js'
import { CORNICE, crisp, ribs, sweep } from './mould.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { FX, FZ, KERB, PHOTO, SUN, hit, hitPlane, heightAt, ray, scaleAt, photoCamera } from './measure.js'
import { comeBack, forget } from './back.js'

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight)          // now, and later only if it changes: the browser waits for all shaders under way before it gives a canvas another size
renderer.toneMapping = THREE.CustomToneMapping          // which does nothing at all while the exposure is 1, see adapt.js
renderer.domElement.style.visibility = 'hidden'          // until its first picture is drawn the page shows the photo itself
document.body.appendChild(renderer.domElement)
comeBack(renderer.domElement, { here: () => mode === 'free' ? { x: eye.x, z: eye.z, yaw: me.yaw, pitch: me.pitch } : {}, paint: () => paintOnce(), sleep: () => { if (window.world?.ready) { hands.release(); ears.sleep() } }, wake: () => { if (window.world?.ready) ears.wake() } })

const scene = new THREE.Scene()
scene.background = new THREE.Color(0xa9b6d3)
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 3000)
// two lamps, only for leaves and the few things that don't work out their own light, see light.js and plate.js
const sky_ = new THREE.HemisphereLight(new THREE.Color(0.46, 0.58, 1), new THREE.Color(0.56, 0.48, 0.43), 0.95); scene.add(sky_)
const sun =new THREE.DirectionalLight(new THREE.Color(1, SUNLIT[1] / SUNLIT[0], SUNLIT[2] / SUNLIT[0]), SUNLIT[0] * Math.PI); sun.position.copy(SUN).multiplyScalar(180); scene.add(sun)

// what is solid throws its shadow from its sunny side, so that no light creeps in along its foot
const paint = (c, side = THREE.FrontSide, graze, kind) => wearPhoto(new THREE.MeshLambertMaterial({ color: c, side, shadowSide: side }), graze, kind)
const tall = { value: 800 }          // the picture's height in real pixels, for things that must not get thinner than one
const aloft = new THREE.Scene(), { sky, hills } = buildSky(aloft), dust = buildDust(aloft), wire = () => swing(new THREE.MeshBasicMaterial({ color: 0x5a5d76 }), 0.0045, tall), lead = map => new THREE.MeshLambertMaterial(map ? { map } : { color: 0x22232e })
tryDepths(renderer)          // before the first shader is asked for
// from here on the graphics chip has something to do, and is looked after between one part of the town and the next
const chip = early(renderer, { lights: [sky_, sun], paint, passes, things: [sky, hills, dust], others: map => [foliage(map), dirt(shared.plateEye), wire(), lead(), lead(map), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), cutOut(map, Object.assign(map.clone(), { channel: 1 }))], ahead: () => lookAhead(renderer) })
const fetched = loadPlate(renderer, window.firstPhoto?.naturalWidth === PHOTO.w ? window.firstPhoto : undefined); window.firstPhoto = undefined          // (it goes when the page takes it down, and not before that because of this)
const M = {
  road: paint(0xa7a19a, THREE.FrontSide, 0.004, 'GROUND'), walk: paint(0xaea49e, THREE.FrontSide, 0.004, 'GROUND WALK'),
  brickL: paint(0xe2d2cc, THREE.FrontSide, 0.08, 'BRICK'), brickR: paint(0xfff2dc, THREE.FrontSide, 0.08, 'BRICK'),
  trim: paint(0x68383a, THREE.FrontSide, 0.08, 'PAINT'), cream: paint(0xd8ccb4, THREE.FrontSide, 0.08, 'PAINT'), glass: paint(0x23242c, THREE.FrontSide, 0.08, 'GLASS'), blind: paint(0xb8a878), white: paint(0xe8e6e4, THREE.FrontSide, 0.08, 'PAINT'),
  cloth: paint(0xdddce3, THREE.DoubleSide, 0.08, 'STRIPE SWAY'), valance: paint(0xd4d6e2, THREE.DoubleSide, 0.08, 'SWAY'), ochre: paint(0xa8754a, THREE.DoubleSide, 0.08, 'SWAY'), brown: paint(0x85746a, THREE.FrontSide, 0.08, 'WOOD'),
  canvas: paint(0x9d9a98, THREE.DoubleSide), counter: paint(0xa0763a, THREE.FrontSide, 0.08, 'WOOD'), lining: paint(0x6f675a, THREE.FrontSide, 0.08, 'PAINT THING'), post: paint(0xe4e3e2, THREE.FrontSide, 0.08, 'PAINT THING'), redFoot: paint(0x8a4236, THREE.FrontSide, 0.08, 'PAINT THING'), mustard: paint(0xb8842f, THREE.FrontSide, 0.08, 'PAINT'), edge: paint(0x37413f, THREE.DoubleSide, 0.08, 'THING'),
  farBrick: paint(0xfff2dc, THREE.FrontSide, 0.08, 'BRICK FARSIDE'), farFlank: paint(0x8a6156, THREE.FrontSide, 0.08, 'BRICK FARSIDE'),farRed: paint(0x8e4a3b, THREE.FrontSide, 0.08, 'PAINT FARSIDE'), farCream: paint(0xd2c8b0, THREE.FrontSide, 0.08, 'PAINT FARSIDE'),
  farWhite: paint(0xbdb8ac, THREE.FrontSide, 0.08, 'PAINT FARSIDE'), farDark: paint(0x4a4744, THREE.FrontSide, 0.08, 'PAINT FARSIDE'), farGrey: paint(0x77736f, THREE.FrontSide, 0.08, 'PAINT FARSIDE'), farShop: paint(0x84382a, THREE.FrontSide, 0.08, 'PAINT FARSIDE'), farBlind: paint(0xb8a878, THREE.FrontSide, 0.08, 'FARSIDE'),
  lap: paint(0xddd8cb, THREE.FrontSide, 0.08, 'BOARD PAINT'), lap2: paint(0xb3b69e, THREE.FrontSide, 0.08, 'BOARD PAINT'), shingle: paint(0x5d5652, THREE.FrontSide, 0.08, 'PAINT'),
  brickD: paint(0xa88880, THREE.FrontSide, 0.08, 'BRICK'), plaster: paint(0xb9ab94, THREE.FrontSide, 0.08, 'PAINT'), green: paint(0x4a564b, THREE.FrontSide, 0.08, 'PAINT'), green2: paint(0x6d7350, THREE.DoubleSide, 0.08, 'SWAY'),
  carBlue: paint(0x10172a, THREE.FrontSide, 0.08, 'GLOSS'), carBlack: paint(0x0b0c11, THREE.FrontSide, 0.08, 'GLOSS'), carBrown: paint(0x6b5a51, THREE.FrontSide, 0.08, 'GLOSS'),
  carWhite: paint(0xd9d5ca, THREE.FrontSide, 0.08, 'GLOSS'), carGreen: paint(0x1f5a40, THREE.FrontSide, 0.08, 'GLOSS'), steel: paint(0x3c3b3a, THREE.FrontSide, 0.08, 'GLOSS STEEL'), carGlass: paint(0x0c0d11, THREE.FrontSide, 0.08, 'GLOSS CABIN'), lens: paint(0xb9bab4, THREE.FrontSide, 0.08, 'GLOSS LENS'), mast: paint(0xdcdad4, THREE.FrontSide, 0.08, 'THING RUST'), mastRed: paint(0x8a4236, THREE.FrontSide, 0.08, 'THING RUST'), plugRed: paint(0xa02c1e, THREE.FrontSide, 0.08, 'THING RUST'), plugYellow: paint(0xc6952a, THREE.FrontSide, 0.08, 'THING RUST'), lamp: paint(0xb9bab4, THREE.FrontSide, 0.08, 'GLOSS'),
  chrome: paint(0xffffff, THREE.FrontSide, 0.08, 'CHROME'), tyre: paint(0x18181b, THREE.FrontSide, 0.08, 'THING'), rubber: paint(0x3b3835, THREE.FrontSide, 0.08, 'THING RUBBER'), rubberNew: paint(0x272523, THREE.FrontSide, 0.08, 'THING RUBBER'), disc: paint(0xc9bda0, THREE.FrontSide, 0.08, 'GLOSS'), wood: paint(0x8a7356, THREE.FrontSide, 0.08, 'PAINT WOOD'),
  trimL: paint(0x9a6259, THREE.FrontSide, 0.08, 'PAINT'), creamL: paint(0xf0e4c8, THREE.FrontSide, 0.08, 'PAINT'), slat: paint(0xd6cdb6), tile: paint(0x7f9a74, THREE.FrontSide, 0.08, 'PAINT'), card: paint(0xd9d2c0, THREE.FrontSide, 0.08, 'PAINT THING'),
  // the photographed upper storey: S for the right street, seen slantwise, L for the left
  brickS: paint(0xffeed8, THREE.FrontSide, 0.08, 'BRICK'), ringS: paint(0x9a7468, THREE.FrontSide, 0.08, 'BRICK'), glassS: paint(0x23242c, THREE.FrontSide, 0.08, 'GLASS'), sashS: paint(0x8f8a52, THREE.FrontSide, 0.08, 'PAINT'), darkS: paint(0x33323f, THREE.FrontSide, 0.08, 'PAINT'), blindS: paint(0xd9c999),
  ringL: paint(0x8f6c64, THREE.FrontSide, 0.08, 'BRICK'), sashL: paint(0x8f8a52, THREE.FrontSide, 0.08, 'PAINT'), darkL: paint(0x33323f, THREE.FrontSide, 0.08, 'PAINT'), kerbPlain: paint(0xaaa098, THREE.FrontSide, 0.004, 'GROUND KERB'),
  varnish: paint(0x94551f, THREE.FrontSide, 0.08, 'WOOD'), boards: paint(0x8f6044, THREE.FrontSide, 0.08, 'WOOD'), tin: paint(0x918c7f, THREE.FrontSide, 0.08, 'PAINT'),
  copy: paint(0xffffff, THREE.FrontSide, 0.08, 'COPY'), copyGlass: paint(0xffffff, THREE.FrontSide, 0.08, 'COPY GLASS'), wash: paint(0xfff2dc, THREE.FrontSide, 0.08, 'BRICK OLD'),
  shop: paint(0x23242c, THREE.FrontSide, 0.08, 'GLASS ROOM'), brass: paint(0x7a5c2c, THREE.FrontSide, 0.08, 'PAINT THING'), bolt: paint(0x5a2f1c, THREE.FrontSide, 0.08, 'THING'), pole: paint(0x6d5d50, THREE.FrontSide, 0.08, 'PAINT WOOD'), weed: paint(0xffffff, THREE.FrontSide, 0.08, 'THING'),
  glassIn: paint(0x23242c, THREE.FrontSide, 0.08, 'GLASS THING'), umber: paint(0x6a5038, THREE.FrontSide, 0.08, 'PAINT'), slate: paint(0x59636a, THREE.FrontSide, 0.08, 'PAINT'),
  redKerb: paint(0x8a4a40, THREE.FrontSide, 0.004, 'PAINT THING CHIPPED LOW'), kerbStone: paint(0x9c948e, THREE.FrontSide, 0.004, 'PAINT THING LOW'), trimR: paint(0x96605a, THREE.FrontSide, 0.08, 'PAINT'), yellow: paint(0xd2a024, THREE.FrontSide, 0.08, 'THING'), red: paint(0xb03020, THREE.FrontSide, 0.08, 'THING'), stone: paint(0xc9bfa6, THREE.FrontSide, 0.08, 'PAINT'), lime: paint(0xb6ac9d, THREE.FrontSide, 0.08, 'PAINT'), iron: paint(0x1c1c22, THREE.FrontSide, 0.08, 'THING'),
  clamp: paint(0x34383a, THREE.FrontSide, 0.08, 'THING RUST'), pipe: paint(0x5a534b, THREE.FrontSide, 0.08, 'THING RUST'), mastOld: paint(0xc3c0b9, THREE.FrontSide, 0.08, 'THING RUST'),
  brickB: paint(0xcabdc4, THREE.FrontSide, 0.08, 'BRICK'), straw: paint(0xb8986a, THREE.FrontSide, 0.08, 'PAINT'), amber: paint(0x9a4f14, THREE.FrontSide, 0.08, 'THING'),          // the house with the brewery's sign
  farPost: paint(0xa39d92, THREE.FrontSide, 0.08, 'PAINT FARSIDE'), farMaroon: paint(0x57302b, THREE.FrontSide, 0.08, 'PAINT FARSIDE'), farDoor: paint(0x9a4128, THREE.FrontSide, 0.08, 'PAINT FARSIDE')
}
// the paint of the photographed fronts as light.js finds it in the photo, on an average, with the light taken out; the photo's sunlit cream is as bright as film goes
M.creamL.color.setRGB(1.03, 0.93, 0.80); M.trimL.color.setRGB(0.285, 0.141, 0.130); M.trimR.color.setRGB(0.278, 0.129, 0.124); M.stone.color.setRGB(0.69, 0.44, 0.29); M.sashL.color.setRGB(0.39, 0.28, 0.14); M.sashS.color.setRGB(0.39, 0.28, 0.14); M.darkL.color.setRGB(0.058, 0.043, 0.053); M.darkS.color.setRGB(0.058, 0.043, 0.053)
M.carWhite.color.setHex(0xdcdedd); M.brickS.color.setRGB(1.30, 1.44, 1.66); M.ringS.color.setRGB(0.42, 0.33, 0.44)      // the right street's brick is paler and pinker than the left's, which it is laid from
const solids = []            // what a walker can't pass: { x0, x1, z0, z1 }
let slim = false             // set while making things that stand in front of walls, so that their rims are kept off them
const folding = folder(scene, paint), { fold } = folding          // fold(): what stands so far is finished, see fold.js
const add = (parent, geometry, material) => {
  const m = folding.mesh(geometry, material); m.castShadow = m.receiveShadow = true; m.userData.slim = slim; parent.add(m); chip.look(); return m
}
// (all boxes are one and the same, drawn out to its size: nobody may change the shape of one, only its place. One that is flat gets a shape of its own, or it would lose its sides' directions)
const CUBE = new THREE.BoxGeometry(1, 1, 1), box = (parent, u0, u1, v0, v1, w0, w1, material) => {
  const a = Math.abs(u1 - u0), b = Math.abs(v1 - v0), c = Math.abs(w1 - w0), whole = Math.min(a, b, c) > 1e-6, m = add(parent, whole ? CUBE : new THREE.BoxGeometry(a, b, c), material); if (whole) m.scale.set(a, b, c)
  m.position.set((u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2); return m
}
const quad = (a, b, c, d, material) => {
  const g = new THREE.BufferGeometry().setFromPoints([a, b, c, d]); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals()
  return add(scene, g, material)
}
const lathe = (points, x, z, material, sides = 40) => {
  const m = add(scene, new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), sides), material)
  m.position.set(x, 0, z); return m
}

// ---- ground: road, then the pavement round the main block with its corner taken off
const road = add(scene, new THREE.PlaneGeometry(2700, 2700).rotateX(-Math.PI / 2), M.road); road.castShadow = false; folding.leave(road)
const kerbZ = -29.1, kerbX = -13.8, bayZ = -30.6          // left street kerb steps back to bayZ where cars park nose in
const kerbLine = x => (x > -23 ? kerbZ : x < -28 ? bayZ : kerbZ + (bayZ - kerbZ) * (-23 - x) / 5)
{
  const s = new THREE.Shape(), r = 1.6
  s.moveTo(-420, -bayZ); s.lineTo(-28, -bayZ); s.lineTo(-23, -kerbZ); s.lineTo(kerbX - r, -kerbZ); s.quadraticCurveTo(kerbX, -kerbZ, kerbX, -kerbZ + r)
  s.lineTo(kerbX, 420); s.lineTo(-420, 420); s.closePath()
  add(scene, new THREE.ExtrudeGeometry(s, { depth: KERB, bevelEnabled: false }).rotateX(-Math.PI / 2), M.walk)
}

// the painted kerb stones round the corner, in lengths with open joints
{
  // grey stones, the paint worn back to a band along their upper edge
  const stone = (x0, x1, z0, z1) => { box(scene, x0, x1, 0, KERB + 0.005, z0, z1, M.kerbPlain); const along = x1 - x0 > z1 - z0; box(scene, along ? x0 : x1 - 0.085, along ? x1 : x1 + 0.003, KERB - 0.022, KERB + 0.008, along ? z1 - 0.085 : z0, along ? z1 + 0.003 : z1, M.redKerb) }
  for (let x = -22.8; x < kerbX - 2.2; x += 1.22) stone(x, Math.min(x + 1.205, kerbX - 1.7), kerbZ - 0.15, kerbZ + 0.006)
  for (let z = kerbZ - 1.75; z > -34.5; z -= 1.22) stone(kerbX - 0.15, kerbX + 0.006, z - 1.205, z)
  const r = 1.6, x = kerbX, z = -kerbZ, bend = (out, wide, low, high, material) => {
    const s = new THREE.Shape(); s.moveTo(x - r, z - out); s.quadraticCurveTo(x + out, z - out, x + out, z + r); s.lineTo(x - wide, z + r); s.quadraticCurveTo(x - wide, z + wide, x - r, z + wide); s.closePath()
    add(scene, new THREE.ExtrudeGeometry(s, { depth: high - low, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2), material).position.y = low
  }
  // plain grey ones along the parking bay and on down both streets
  const plainStone = (x0, z0, x1, z1) => { const long = Math.hypot(x1 - x0, z1 - z0), m = add(scene, new THREE.BoxGeometry(long - 0.014, KERB + 0.005, 0.155), M.kerbPlain), a = Math.atan2(z1 - z0, x1 - x0); m.rotation.y = -a; m.position.set((x0 + x1) / 2 + Math.sin(a) * 0.072, (KERB + 0.005) / 2, (z0 + z1) / 2 - Math.cos(a) * 0.072) }
  for (let i = 0; i < 4; i++) plainStone(-28 + i * 1.25, bayZ + i * 0.375, -26.75 + i * 1.25, bayZ + (i + 1) * 0.375)
  for (let x = -28; x > -170; x -= 1.5) plainStone(x - 1.5, bayZ, x, bayZ)
  for (let z_ = -34.6; z_ > -170; z_ -= 1.5) plainStone(kerbX, z_, kerbX, z_ - 1.5)
  bend(0.006, 0.15, 0, KERB + 0.005, M.kerbPlain); bend(0.009, 0.085, KERB - 0.022, KERB + 0.008, M.redKerb)
}

// ---- main block. In each façade's own frame: u along the street to the photo's right, v up, w out of the wall
const left = new THREE.Group(); left.position.z = FZ
const rightF = new THREE.Group(); rightF.position.x = FX; rightF.rotation.y = Math.PI / 2
scene.add(left, rightF)
const onLeft = (px, py, out = 0) => { const p = hit(px, py, 'z', FZ + out); return [p.x, p.y] }
const onRight = (px, py, out = 0) => { const p = hit(px, py, 'x', FX + out); return [-p.z, p.y] }
const opening = (on, [x0, x1, top, bottom]) => {
  const mid = (x0 + x1) / 2; return { u0: on(x0, top)[0], u1: on(x1, top)[0], v0: on(mid, bottom)[1], v1: on(mid, top)[1] }
}
const upperLeft = [[655, 725, 1552, 1845], [802, 875, 1537, 1837], [927, 1003, 1524, 1832], [1099, 1178, 1509, 1822],
  [1266, 1354, 1490, 1811], [1489, 1581, 1469, 1798], [1725, 1824, 1449, 1787]].map(o => opening(onLeft, o))
const upperRight = [[2299, 2335, 1473, 1805], [2421, 2453, 1524, 1829], [2483, 2514, 1548, 1842], [2583, 2611, 1580, 1857],
  [2676, 2700, 1608, 1878], [2749, 2772, 1631, 1894], [2816, 2838, 1655, 1910], [2879, 2900, 1675, 1922], [2924, 2942, 1690, 1932],
  [2981, 3000, 1706, 1946], [3035, 3052, 1724, 1959], [3084, 3099, 1740, 1971], [3135, 3149, 1755, 1980], [3181, 3193, 1771, 1990],
  [3214, 3226, 1780, 1997], [3256, 3268, 1794, 2006], [3299, 3310, 1808, 2014]].map(o => opening(onRight, o))
const shopLeft = [[1415, 1510, 1962, 2130], [1530, 1632, 1958, 2130], [1660, 1772, 1952, 2128], [1788, 1893, 1946, 2126],
  [1410, 1620, 2330, 2448], [1660, 1893, 2320, 2452]].map(o => opening(onLeft, o))
// the cream front beside it: transoms, the café's window and deep doorway, the barber's window, the door to the rooms upstairs
const creamLeft = [[640, 782, 1990, 2086], [836, 1012, 1985, 2086], [1050, 1198, 1985, 2082], [1286, 1362, 1978, 2105], [637, 783, 2135, 2204], [637, 783, 2224, 2456],
  [838, 1008, 2140, 2541, 1.6], [1045, 1200, 2130, 2200], [1050, 1108, 2223, 2297], [1132, 1200, 2228, 2478], [1286, 1362, 2122, 2440]].map(o => ({ ...opening(onLeft, o), deep: o[4] }))
const barLeft = [[286, 575, 2155, 2238], [288, 575, 2256, 2402], [160, 278, 2150, 2534, 1.3]].map(o => ({ ...opening(onLeft, o), deep: o[4] }))
const shopRight = [[2330, 2388, 1972, 2146], [2400, 2456, 1985, 2154], [2467, 2519, 1995, 2162], [2539, 2585, 2003, 2166],
  [2594, 2636, 2010, 2170], [2660, 2713, 2018, 2176], [2737, 2770, 2030, 2182], [2776, 2848, 2036, 2190],
  [2262, 2380, 2340, 2452], [2396, 2518, 2345, 2446], [2535, 2588, 2350, 2440], [2737, 2845, 2355, 2440], [2966, 3056, 2354, 2438], [3082, 3152, 2352, 2438], [3182, 3298, 2352, 2438]].map(o => opening(onRight, o))
for (const h of [...shopLeft, ...shopRight]) if (h.v1 < 2.2) h.v1 = 2.68       // the awnings hide how high these windows go
shopRight.push(opening(onRight, [2262, 2311, 1960, 2139]))          // the first of the upper row, half behind the lamp post in the photo
const jeweller = { u0: onRight(2862, 2400)[0], u1: onRight(2948, 2400)[0], v0: 0.13, v1: 2.6, deep: 1.25 }      // the dark entrance with the bicycle in it
{ // the row of small upper windows runs on to the end of the block, all of one height
  const like = opening(onRight, [2776, 2848, 2036, 2190])
  for (const [x0, x1] of [[2853, 2886], [2894, 2913], [2920, 2952], [2962, 2991], [2996, 3025], [3029, 3067], [3076, 3097], [3104, 3131], [3135, 3156], [3168, 3189], [3194, 3212], [3218, 3236], [3244, 3261], [3266, 3292], [3297, 3314]])
    shopRight.push({ u0: onRight(x0, 2110)[0], u1: onRight(x1, 2110)[0], v0: like.v0, v1: like.v1 })
}

// shops: which rooms lie behind its big windows, [from, to, what kind]; a window may say itself what stands in it
const wall = (parent, u0, u1, v0, v1, holes, material, usual, glass = M.glass, shops = []) => {
  const s = new THREE.Shape([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => new THREE.Vector2(...p)))
  for (const h of holes) s.holes.push(new THREE.Path([[h.u0, h.v0], [h.u0, h.v1], [h.u1, h.v1], [h.u1, h.v0]].map(p => new THREE.Vector2(...p))))
  add(parent, new THREE.ShapeGeometry(s), material)
  for (const h of holes) {
    const t = 0.03, deep = h.deep ?? usual
    const sides = h.deep ? M.lining : material, pane = h.deep ? M.glassIn : glass                         // a deep doorway is lined, and never saw the photo's camera squarely
    box(parent, h.u0 - t, h.u0, h.v0, h.v1, -deep, -0.002, sides); box(parent, h.u1, h.u1 + t, h.v0, h.v1, -deep, -0.002, sides)
    box(parent, h.u0, h.u1, h.v1, h.v1 + t, -deep, -0.002, sides); box(parent, h.u0, h.u1, h.v0 - t, h.v0, -deep, -0.002, sides)
    const room = !h.deep && h.v0 < 1.4 && h.v1 - h.v0 > 0.8 && shops.find(([a, b]) => h.u0 > a - 0.1 && h.u1 < b + 0.1)
    if (room) showcase(parent, M.shop, h.u0, h.u1, h.v0, h.v1, -deep, { from: room[0], to: room[1], kind: room[2], ...h.show })
    else if (!h.deep && (glass === M.glass || glass === M.glassS) && h.v0 > 2 && h.v1 - h.v0 > 0.35) {
      // what is higher up has a room behind each pane, too. Upstairs the sash has its blind already, and its lower half a thin curtain, or none; over the shops
      // there is mostly only the dark, here and there a blind
      const up = h.v0 > 4.2, k = Math.abs(Math.sin(h.u0 * 12.9 + h.v0)) * 7 % 1; showcase(parent, M.shop, h.u0, h.u1, h.v0, h.v1, -deep, { from: h.u0 - 1.3, to: h.u1 + 1.6, floor: up ? h.v0 - 0.7 : h.v1 - 3.42, kind: Math.floor(k * 4), goods: [16, 16, 16], back: -1, hang: up ? (k < 0.6 ? 2.44 : 0) : k < 0.12 ? 1.3 + k * 3 : 0 })
    } else box(parent, h.u0, h.u1, h.v0, h.v1, -deep - 0.03, -deep, pane)
  }
}
const L0 = onLeft(590, 2000)[0], L1 = onLeft(1920, 2000)[0]          // ends of the left façade
const R0 = onRight(2245, 2000)[0], R1 = onRight(3335, 2000)[0]       // ends of the right façade
const bandL = onLeft(1888, 1853)[1], sillL = onLeft(1914, 1787)[1], footL = onLeft(1795, 1265)[1]
const bandR = onRight(2400, 1874)[1], sillR = onRight(2284, 1808)[1], footR = onRight(2284, 1294)[1]
wall(left, L0, FX, bandL, footL + 0.9, upperLeft, M.brickL, 0.2)       // upstairs both walls run on behind the bay to the true corner
const LC = onLeft(1368, 2200)[0]                                      // where the cream front ends and the café begins
const NONE = [16, 16, 16]          // what stands in the photographed windows is what the photo shows in them, as far as it can be made out
creamLeft[5].show = { hang: 0, goods: [8, 16, 16], back: 0 }; creamLeft[9].show = { hang: 0, goods: [16, 11, 16], back: 0 }; creamLeft[10].show = { hang: 2.52, goods: NONE, back: -1 }; barLeft[1].show = { hang: 0, goods: [16, 11, 8], back: 0 }
shopLeft[4].show = { hang: 0, goods: [14, 16, 16], back: 0 }; shopLeft[5].show = { hang: 0, goods: [16, 5, 16], back: 0 }; shopRight[8].show = { hang: 0, goods: [16, 3, 11], back: 0 }; shopRight[9].show = { hang: 0, goods: [5, 16, 16], back: 0 }
{ const seam = onLeft(824, 2300)[0], seam2 = onLeft(1030, 2300)[0], u = px => onRight(px, 2300)[0]
  wall(left, L0, LC, KERB, bandL, creamLeft, M.creamL, 0.12, M.glass, [[L0, seam, 0], [seam2, onLeft(1246, 2300)[0], 3], [onLeft(1250, 2300)[0], LC, 3]]); wall(left, LC, L1, KERB, bandL, shopLeft, M.trimL, 0.12, M.glass, [[LC, FX - 0.3, 0]])
  shopRight.rooms = [[R0, u(2645), 0], [u(2720), u(2862), 3], [u(2948), u(3066), 3], [u(3066), R1, 2]] }
wall(rightF, -FZ, R1, bandR, footR + 0.9, upperRight, M.brickS, 0.2, M.glassS)
wall(rightF, R0, R1, KERB, bandR, [...shopRight, jeweller], M.trimR, 0.12, M.glass, shopRight.rooms)
const levels = {}
for (const [g, u0, u1, band, sill, foot, on, edge, top, trim] of [
  [left, L0, L1, bandL, sillL, footL, onLeft, [1795, 1153], [1795, 1081], M.trimL],
  [rightF, R0, R1, bandR, sillR, footR, onRight, [2500, 1276], [2700, 1295], M.trimR]]) {
  { // shop cornice: on the left the brick over it begins a little higher than bandL says
    const y = g === left ? 5.28 : 5.266, run = (a, b, m) => { add(g, sweep(CORNICE, a, b), m).position.y = y }
    if (g === left) { const seam = onLeft(1236, 1900, 0.3)[0]; run(u0, seam, M.creamL); run(seam, u1, trim) } else run(u0, u1, trim)
  }
  box(g, u0, u1, sill - 0.12, sill, 0, 0.12, trim)                 // sill band
  box(g, u0, u1, foot, foot + 0.12, 0, 0.12, trim)
  const lip = on(edge[0], edge[1], 0.55)[1], high = Math.max(lip + 0.2, on(top[0], top[1], 0.1)[1])
  box(g, u0, u1, lip - 0.12, lip, 0, 0.55, trim); box(g, u0, u1, lip, lip + 0.06, 0, 0.58, trim); box(g, u0, u1, lip + 0.06, lip + 0.14, 0, 0.63, trim)                    // main cornice: its fascia and crown
  box(g, u0, u1, lip, high, -0.2, 0.1, trim); levels[g === left ? 'left' : 'right'] = { foot, soffit: lip - 0.12, top: high, u0, u1 }
  if (g === left) { box(g, u0 - 0.13, u0 + 0.1, lip + 0.14, high - 0.04, -0.3, 0.2, trim); box(g, u0 - 0.09, u0 + 0.06, high - 0.04, high + 0.02, -0.25, 0.16, trim) }          // a rounded pier ends the parapet
}
buildUpstairs({ add, box, M, left, rightF, onLeft, onRight, upperLeft, upperRight, levels })
box(scene, L0, FX - 0.05, footL + 0.6, footL + 0.7, FZ - 0.05, -R1, M.iron)   // roof
{ // the end over the side street and the long back, which the photo never saw: plain old brick, with a few windows at the end
  const top = footR + 1.0; box(scene, L0, FX - 0.06, 0, top, -R1, -R1 + 0.3, M.wash); box(scene, L0, L0 + 0.3, 0, top, -R1, FZ - 0.4, M.brickD)
  for (const x of [-21.5, -25, -28.5]) for (const [v, h] of [[1.3, 1.7], [bandR + 0.9, 1.9]]) { box(scene, x - 0.48, x + 0.48, v, v + h, -R1 - 0.012, -R1, M.glassIn); box(scene, x - 0.6, x + 0.6, v - 0.13, v, -R1 - 0.09, -R1, M.stone); box(scene, x - 0.6, x + 0.6, v + h, v + h + 0.2, -R1 - 0.03, -R1, M.stone); box(scene, x - 0.48, x + 0.48, v + h / 2 - 0.03, v + h / 2 + 0.03, -R1 - 0.04, -R1, M.umber); for (const s of [-0.5, 0.44]) box(scene, x + s, x + s + 0.06, v, v + h, -R1 - 0.045, -R1, M.umber) }
}
fold(); solids.push({ x0: L0, x1: FX, z0: -R1, z1: FZ })
stands(L0, FX - 3, KERB, Math.min(footL, footR) + 0.6, -R1, FZ - 3)          // closed all round, and clear of its doorways

// pediments: a peak and two feet, each in pixels on the parapet's plane
const gable = (g, on, feet, peak, deep, trim) => {
  const p = [feet[0], feet[1], peak].map(p => new THREE.Vector2(...on(p[0], p[1], 0.3))), mid = p[0].clone().add(p[1]).add(p[2]).divideScalar(3)
  add(g, new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: deep - 0.1, bevelEnabled: false }), trim).position.z = 0.3 - deep
  // two raised mouldings run round its sunk middle
  for (const [outer, inner, out] of [[1, 0.8, 0.3], [0.8, 0.7, 0.25]]) { const s = new THREE.Shape(p.map(q => q.clone().lerp(mid, 1 - outer))); s.holes.push(new THREE.Path(p.map(q => q.clone().lerp(mid, 1 - inner)).reverse())); add(g, new THREE.ExtrudeGeometry(s, { depth: out - 0.19, bevelEnabled: false }), trim).position.z = 0.19 }
}
gable(left, onLeft, [[715, 1265], [1062, 1222]], [893, 1106], 0.4, M.trimL)
gable(rightF, onRight, [[2452, 1200], [2608, 1285]], [2525, 1124], 0.4, M.trimR)
gable(rightF, onRight, [[3210, 1528], [3292, 1562]], [3254, 1484], 0.4, M.trimR)

// ---- relief on the shopfronts: what stands out from the wall, [left, right, top, bottom] in pixels and how far out
// the photo sees one side of each board as well as its face, so on that side the edge measured is the one at the wall
const relief = (g, on, list) => { for (const [x0, x1, top, bottom, out, material] of list) { const o = opening((x, y) => on(x, y, out), [x0, x1, top, bottom]); box(g, g === left ? o.u0 : on(x0, top, 0)[0], g === left ? on(x1, top, 0)[0] : o.u1, o.v0, o.v1, 0, out, material) } }
relief(left, onLeft, [
  [588, 633, 1972, 2535, 0.1, M.creamL], [787, 834, 1985, 2536, 0.1, M.creamL], [1015, 1041, 1965, 2538, 0.1, M.creamL], [1207, 1246, 1962, 2536, 0.1, M.creamL], [1252, 1282, 1985, 2538, 0.05, M.creamL],
  [637, 785, 2468, 2534, 0.04, M.creamL], [634, 786, 2206, 2222, 0.05, M.creamL], [1043, 1204, 2203, 2220, 0.05, M.creamL], [1128, 1204, 2482, 2536, 0.04, M.creamL],
  // the café: posts between its windows and a sill under them, and the board behind the awning that the photo can't show
  [1372, 1408, 1950, 2545, 0.09, M.trimL], [1624, 1656, 1950, 2550, 0.09, M.trimL], [1896, 1916, 1950, 2552, 0.05, M.trimL], [1410, 1894, 2136, 2150, 0.1, M.trimL]
])
// under the café's windows, as the photo has it where the sun reaches in under the awning: a varnished sill, a strip of green glass tile, a band with a round moulding at its
// foot, and plain boards down to the pavement. foot: how high the pane begins
const stall = (g, u0, u1, foot, trim) => {
  const run = (profile, m) => { add(g, sweep(profile, u0, u1), m).position.y = foot }
  run([[0, 0], [0.098, -0.012], [0.108, -0.024], [0.108, -0.052], [0.092, -0.072], [0.045, -0.080], [0, -0.082]], M.varnish); run([[0, -0.082], [0.026, -0.082], [0.026, -0.212], [0, -0.212]], M.tile)
  run([[0, -0.206], [0.050, -0.210], [0.058, -0.222], [0.058, -0.236], [0.046, -0.244], [0.046, -0.318], [0.060, -0.324], [0.072, -0.338], [0.072, -0.352], [0.058, -0.366], [0.034, -0.372], [0.034, KERB - foot + 0.165], [0.050, KERB - foot + 0.150], [0.050, KERB - foot], [0, KERB - foot]], trim)
  for (let u = u0 + 0.152; u < u1; u += 0.152) box(g, u - 0.0012, u + 0.0012, foot - 0.206, foot - 0.086, 0.02, 0.0268, M.iron)
}
{ const at = px => onLeft(px, 2300)[0]; stall(left, at(1408), at(1625), shopLeft[4].v0, M.trimL); stall(left, at(1655), at(1897), shopLeft[5].v0, M.trimL) }
// a post isn't a plain board: a raised fillet down its middle between two beads, a block at its head and one at its foot
const flute = (g, a, b, low, high, out, trim) => {
  const w = b - a, mid = (a + b) / 2, half = w * 0.17; box(g, mid - half, mid + half, low + 0.34, high - 0.10, 0, out + 0.018, trim); for (const s of [a + w * 0.10, b - w * 0.10 - 0.013]) box(g, s, s + 0.013, low + 0.34, high - 0.10, 0, out + 0.010, trim)
  box(g, a - 0.014, b + 0.014, high - 0.095, high - 0.02, 0, out + 0.034, trim); box(g, a - 0.007, b + 0.007, high - 0.115, high - 0.095, 0, out + 0.020, trim); box(g, a - 0.010, b + 0.010, low, low + 0.30, 0, out + 0.022, trim); box(g, a - 0.004, b + 0.004, low + 0.30, low + 0.33, 0, out + 0.012, trim)
}
for (const [x0, x1, out] of [[1372, 1408, 0.09], [1624, 1656, 0.09]]) flute(left, onLeft(x0, 2300, 0)[0], onLeft(x1, 2300, 0)[0], KERB, 4.55, out, M.trimL)
for (const [u0, u1, g, y0, y1] of [[onLeft(1410, 2200)[0], onLeft(1620, 2200)[0], left], [onLeft(1660, 2200)[0], onLeft(1893, 2200)[0], left], [onRight(2262, 2200)[0], onRight(2388, 2200)[0], rightF], [onRight(2400, 2200)[0], onRight(2520, 2200)[0], rightF], [onRight(2737, 2250)[0], onRight(2850, 2250)[0], rightF], [onRight(2966, 2250)[0], onRight(3056, 2250)[0], rightF]]) {
  // three sunk panels over each window
  const v0 = 2.77, v1 = g === left ? 3.04 : 2.88, p = (u1 - u0) / 3; box(g, u0, u1, v0 - 0.09, v0, 0, 0.045, M.trimL); box(g, u0, u1, v1, v1 + 0.09, 0, 0.045, M.trimL)
  for (let i = 0; i <= 3; i++) { const u = u0 + p * i; box(g, Math.max(u0, u - 0.05), Math.min(u1, u + 0.05), v0, v1, 0, 0.045, M.trimL) }
}
// the right street's shopfronts: posts between the windows, a sill under each, sunk panels below it, a plinth
relief(rightF, onRight, [[2243, 2260], [2382, 2395], [2520, 2534], [2590, 2602], [2640, 2656], [2722, 2736], [2848, 2862], [2950, 2965], [3058, 3074], [3160, 3174], [3308, 3332]].map(([a, b]) => [a, b, 1962 + (a - 2243) * 0.09, 2565 - (a - 2243) * 0.045, 0.07, M.trimR]))
for (const [x0, x1] of [[2243, 2260], [2382, 2395], [2520, 2534], [2590, 2602], [2640, 2656], [2722, 2736], [2848, 2862], [2950, 2965], [3058, 3074], [3160, 3174]]) flute(rightF, onRight(x0, 2300)[0], onRight(x1, 2300)[0], KERB, 4.58, 0.07, M.trimR)
{ const at = px => onRight(px, 2300)[0]; stall(rightF, at(2260), at(2382), shopRight[8].v0, M.trimR); stall(rightF, at(2395), at(2520), shopRight[9].v0, M.trimR); stall(rightF, at(2534), at(2590), shopRight[10].v0, M.trimR) }
for (const h of shopRight.filter(h => h.v1 < 2.7 && !shopRight.slice(8, 11).includes(h))) {
  box(rightF, h.u0 - 0.06, h.u1 + 0.06, h.v0 - 0.075, h.v0 - 0.01, 0, 0.085, M.trimR); const n = Math.max(1, Math.round((h.u1 - h.u0) / 1.1)), p = (h.u1 - h.u0) / n
  box(rightF, h.u0, h.u1, h.v0 - 0.17, h.v0 - 0.11, 0, 0.03, M.trimR); box(rightF, h.u0, h.u1, 0.3, 0.38, 0, 0.03, M.trimR)
  if (Math.abs(h.u0 - onRight(3082, 2352)[0]) < 0.01) { for (let u = h.u0; u < h.u1; u += 0.112) box(rightF, u, Math.min(h.u1, u + 0.1), 0.27, h.v0 - 0.08, 0, 0.045, M.boards); continue }          // varnished boards under this one
  for (let i = 0; i <= n; i++) box(rightF, Math.max(h.u0, h.u0 + p * i - 0.04), Math.min(h.u1, h.u0 + p * i + 0.04), 0.38, h.v0 - 0.17, 0, 0.03, M.trimR)
}
box(rightF, R0, jeweller.u0, KERB, 0.27, 0, 0.05, M.trimR); box(rightF, jeweller.u1, R1, KERB, 0.27, 0, 0.05, M.trimR)
{ // two doors on this street: the varnished one between the café and the jeweller's, and the jeweller's own at the back of its entrance
  const door = (u0, u1, wood, back = 0) => {
    const b = (a0, a1, v0, v1, out, m = wood) => box(rightF, a0, a1, v0, v1, back, back + out, m)
    b(u0 - 0.12, u0, KERB, 2.72, 0.07, M.trimR); b(u1, u1 + 0.12, KERB, 2.72, 0.07, M.trimR); b(u0 - 0.12, u1 + 0.12, 2.62, 2.74, 0.08, M.trimR); b(u0, u1, 2.2, 2.26, 0.05, M.trimR); b(u0, u1, 2.26, 2.62, 0.012, M.glass)
    b(u0, u0 + 0.12, 0.13, 2.2, 0.035); b(u1 - 0.12, u1, 0.13, 2.2, 0.035); b(u0, u1, 2.06, 2.2, 0.035); b(u0, u1, 0.13, 0.4, 0.035); b(u0, u1, 0.82, 0.96, 0.035); b(u0 + 0.12, u1 - 0.12, 0.4, 0.82, 0.018); b(u0 + 0.12, u1 - 0.12, 0.96, 2.06, 0.012, M.glass)
    b(u0 + 0.045, u0 + 0.075, 1.02, 1.2, 0.05, M.chrome); b(u0, u1, KERB, 0.13, 0.1, M.kerbStone)
  }
  { const a = onRight(2602, 2300)[0], c = onRight(2638, 2300)[0], mid = (a + c) / 2; door(a, c, M.trimR); for (const [p, q] of [[a + 0.13, mid - 0.025], [mid + 0.025, c - 0.13]]) box(rightF, p, q, 0.43, 0.79, 0.018, 0.026, M.tile) }          // the café's side door, two green panes at its foot
  { const a = onRight(2664, 2300)[0], c = onRight(2701, 2300)[0]; door(a, c, M.varnish); box(rightF, a + 0.17, c - 0.2, 1.22, 1.58, 0.012, 0.016, M.card) }         // with a card in its window
  const { u0, u1, deep } = jeweller, mid = (u0 + u1) / 2; door(mid - 0.48, mid + 0.48, M.wood, -deep); box(rightF, u0, u1, KERB, KERB + 0.03, -deep, 0.02, M.kerbStone)
  // its show windows turn the corner into the entrance on both sides
  for (const [u, way] of [[u0, 1], [u1, -1]]) {
    const s = (a, b, v0, v1, w0, w1, m) => box(rightF, u + way * a, u + way * b, v0, v1, w0, w1, m)
    s(0, 0.012, 0.75, 2.4, -deep + 0.1, -0.1, M.glass); s(0, 0.05, 0.68, 0.76, -deep, 0, M.trimR); s(0, 0.05, 2.4, 2.5, -deep, 0, M.trimR); for (const w of [-deep, -0.1]) s(0, 0.05, KERB, 2.5, w, w + 0.1, M.trimR); s(0, 0.025, 0.2, 0.6, -deep + 0.2, -0.2, M.trimR)
  }
}
{ // the Moose Bar's doorway. Worked out from its pixels, the window with the neon stands square to the street, down the recess's left side,
  // and the doors are at the back, where the photo has only darkness
  const deep = 1.6, [u0] = onLeft(838, 2300), [u1] = onLeft(1008, 2300), side = (px, py) => hit(px, py, 'x', u0), foot = side(860, 2474).y, b = (a0, a1, v0, v1, w0, w1, m) => box(left, a0, a1, v0, v1, w0, w1, m)
  b(u0, u0 + 0.008, foot, 2.86, -deep, -0.05, M.glass); b(u0, u0 + 0.02, KERB, foot - 0.06, -deep, -0.02, M.creamL); b(u0 - 0.03, u0 + 0.05, foot - 0.06, foot, -deep, -0.02, M.creamL); b(u0 - 0.03, u0 + 0.04, 2.86, 2.95, -deep, -0.02, M.creamL)
  b(u0, u0 + 0.045, foot, 2.86, -0.08, -0.03, M.creamL); b(u0, u0 + 0.045, foot, 2.86, -0.84, -0.79, M.creamL); b(u0, u0 + 0.045, foot, 2.86, -deep, -deep + 0.06, M.lining)
  b(u0, u1, KERB, 0.165, -deep, 0.04, M.kerbStone)
  const mid = (u0 + u1) / 2
  for (const [a, c, pull] of [[mid - 0.8, mid - 0.01, 1], [mid + 0.01, mid + 0.8, -1]]) {
    b(a, c, 2.18, 2.26, -deep, -deep + 0.06, M.umber); b(a, a + 0.1, 0.165, 2.18, -deep, -deep + 0.05, M.umber); b(c - 0.1, c, 0.165, 2.18, -deep, -deep + 0.05, M.umber); b(a, c, 0.165, 0.42, -deep, -deep + 0.05, M.umber); b(a, c, 0.95, 1.06, -deep, -deep + 0.05, M.umber); b(a + 0.1, c - 0.1, 0.42, 0.95, -deep, -deep + 0.03, M.umber)
    const h = pull > 0 ? c - 0.07 : a + 0.04; b(h, h + 0.03, 0.98, 1.24, -deep + 0.05, -deep + 0.1, M.chrome)
  }
  for (const [a, c] of [[u0, mid - 0.8], [mid + 0.8, u1]]) b(a, c, 0.165, 3.1, -deep, -deep + 0.07, M.lining); b(u0, u1, 2.9, 3.0, -deep, -deep + 0.06, M.lining)
}
// the bar's deep doorway: a door at the back, and the shop window turning the corner into it
for (const [x0, x1, deep, frame, foot] of [[160, 278, 1.3, M.mustard, 0.75]]) {
  const [u0] = onLeft(x0, 2300), [u1] = onLeft(x1, 2300), b = (a0, a1, v0, v1) => box(left, a0, a1, v0, v1, -deep, -deep + 0.06, frame)
  b(u0, u0 + 0.1, KERB, 3.1); b(u1 - 0.1, u1, KERB, 3.1); b(u0, u1, 2.25, 2.35); b(u0, u1, KERB, 0.75); box(left, u1 - 0.2, u1 - 0.17, 1.0, 1.25, -deep + 0.06, -deep + 0.11, M.chrome)
  box(left, u0, u0 + 0.012, foot, 2.72, -deep + 0.12, -0.1, M.glass)
  for (const [v, w0, w1, t] of [[foot - 0.05, -deep + 0.06, 0, 0.09], [2.72, -deep + 0.06, 0, 0.08]]) box(left, u0, u0 + 0.05, v, v + t, w0, w1, M.post)
  for (const w of [-deep + 0.06, -0.11]) box(left, u0, u0 + 0.05, KERB + 0.1, 2.75, w, w + 0.09, M.post)
  box(left, u0, u0 + 0.025, KERB + 0.12, foot - 0.05, -deep + 0.2, -0.16, M.post); box(left, u0, u1, KERB, KERB + 0.03, -deep, 0.02, M.brown)
}
relief(left, onLeft, [[570, 640, 1893, 1978, 0.36, M.creamL]])            // the carved end of the cream front's cornice
// the canvas rolled up over the cream front
slim = true
add(scene, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[600, 2106], [760, 2104], [930, 2101], [1080, 2094], [1222, 2084]].map(p => hit(p[0], p[1], 'z', FZ + 0.3))), 60, 0.095, 14), M.canvas)
{ // and its loose end hanging a hand's breadth below
  const top = [[600, 2108], [760, 2106], [930, 2103], [1080, 2096], [1222, 2086]], p = (q, down) => hit(q[0], q[1] + down, 'z', FZ + 0.36)
  for (let i = 0; i < 4; i++) quad(p(top[i], 15), p(top[i + 1], i === 3 ? 12 : 15), p(top[i + 1], 0), p(top[i], 0), M.canvas)
}
slim = false

fold()
// ---- the corner: cut-off shop door below, round bay and flared roof above
const c0 = new THREE.Vector3(L1, 0, FZ), c1 = new THREE.Vector3(FX, 0, -R0)
const cn = new THREE.Vector3(-(c1.z - c0.z), 0, c1.x - c0.x).normalize()
{ // upstairs the walls run on to the true corner: the three-cornered piece over the cut-off door is boarded underneath
  const s = new THREE.Shape([[L1 - 0.3, -FZ], [FX, -FZ], [FX, R0 + 0.3]].map(p => new THREE.Vector2(...p))), low = Math.min(bandL, bandR) - 0.05
  add(scene, new THREE.ExtrudeGeometry(s, { depth: Math.max(bandL, bandR) + 0.03 - low, bevelEnabled: false }).rotateX(-Math.PI / 2), M.trimL).position.y = low
}
buildFrontage({ scene, box, wall, M, left, rightF, onLeft, onRight, opening, c0, c1, cn, bandL })
const TX = FX - 0.07, TZ = FZ + 0.04, k = scaleAt(TX, TZ), yy = py => heightAt(py, TX, TZ)
// half widths in pixels against pixel height; the flare is one hollow curve through its measured points
const flare = new THREE.SplineCurve([[212, 1100], [199, 1090], [162, 1050], [133, 1000], [113, 950], [101, 900], [95, 850], [91, 812]].map(p => new THREE.Vector2(...p))).getPoints(28)
// its underside, as far as the photo's shade lets one see: a knob, two raised rings on a shallow bowl, a deep hollow behind the belt; and the belt itself, two fasciae with a bead between
lathe(crisp([[2, 1968], [9, 1967], [14, 1961], [12, 1954], [24, 1951], [26, 1946], [50, 1941], [74, 1933], [80, 1931], [86, 1925], [82, 1920], [98, 1916], [118, 1913], [128, 1911], [131, 1905], [126, 1901], [140, 1897], [168, 1889], [184, 1880], [186, 1877], [203, 1877.5], [203, 1858.5], [194, 1857], [194, 1852], [198, 1851], [198, 1849], [192, 1848], [192, 1845], [200, 1843.5], [200, 1840], [186, 1830], [181, 1826], [180, 1805], [180, 1262], [186, 1256], [186, 1206], [192, 1200],
  [196, 1168], [226, 1158], [240, 1128], [238, 1112], ...flare.map(p => [p.x, p.y]), [98, 806], [100, 796], [97, 784], [2, 780]]).map(p => [p[0] * k, yy(p[1])]), TX, TZ, M.trimL, 72)
for (const part of [[[184, 1880], [168, 1889], [140, 1897], [128, 1901]], [[82, 1920], [98, 1916], [118, 1913]].reverse(), [[74, 1933], [50, 1941], [27, 1946]]]) { const m = add(scene, ribs(part.map(p => [p[0] * k, yy(p[1])]), 16, 0.05, 0.016), M.trimL); m.position.set(TX, 0, TZ) }
dressBay({ add, scene, lathe, M, TX, TZ, k, yy })
{ // the iron crown: two rails, a paling with spear heads, crossed bars with scrolls between
  const R = 90 * k, low = yy(788), rail = yy(764), high = yy(718), tip = yy(702), parts = [], many = 18
  const at = (i, y, r = R) => new THREE.Vector3(TX + Math.sin(i / many * Math.PI * 2) * r, y, TZ + Math.cos(i / many * Math.PI * 2) * r)
  const line = (p, q, r) => { const g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), 5).rotateX(Math.PI / 2), m = new THREE.Matrix4().lookAt(q, p, new THREE.Vector3(0.01, 1, 0)); m.setPosition(p.clone().lerp(q, 0.5)); parts.push(g.applyMatrix4(m)) }
  for (const y of [rail, high]) parts.push(new THREE.TorusGeometry(R, 0.014, 6, 72).rotateX(Math.PI / 2).translate(TX, y, TZ))
  for (let i = 0; i < many; i++) {
    line(at(i, low), at(i, tip), 0.011); line(at(i, rail), at(i + 1, high), 0.007); line(at(i + 1, rail), at(i, high), 0.007); line(at(i, low), at(i + 1, rail), 0.006); line(at(i + 1, low), at(i, rail), 0.006)
    const p = at(i, tip); parts.push(new THREE.ConeGeometry(0.026, 0.09, 6).translate(p.x, p.y + 0.03, p.z), new THREE.SphereGeometry(0.022, 8, 6).translate(p.x, p.y - 0.03, p.z))
    for (const [f, y] of [[0.22, high - 0.055], [0.78, high - 0.055], [0.5, (rail + high) / 2], [0.3, high + 0.05], [0.7, high + 0.05]]) {
      const q = at(i + f, y); parts.push(new THREE.TorusGeometry(0.035, 0.006, 5, 12).rotateY((i + f) / many * Math.PI * 2).translate(q.x, q.y, q.z))
    }
  }
  add(scene, mergeGeometries(parts.map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n })), lead())
}
{ // the old aerial mast on the roof behind the gable, its wire run off along the parapet
  const at = (px, py, back = 3) => hit(px, py, 'z', FZ - back), rod = (p, q, r, m) => { const g = add(scene, new THREE.CylinderGeometry(r * 0.8, r, p.distanceTo(q), 8).rotateX(Math.PI / 2), m); g.position.copy(p).lerp(q, 0.5); g.lookAt(q) }
  rod(at(850, 1190), at(866, 908), 0.045, M.brown); rod(at(848, 1132), at(782, 1004), 0.03, M.brown)
  const hang = (points, r = 0.007) => add(scene, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 30, r, 4), M.brown)
  hang([at(866, 926), at(924, 971), at(986, 1006, 2.6), at(1130, 1085, 2), at(1290, 1152, 1.4)]); hang([at(924, 971), at(960, 1042, 2), at(1010, 1112, 1), at(1100, 1168, 0.2)], 0.005)
}

fold()
// ---- awnings: back edge on the wall, front edge further out, both from their pixels
slim = true
const hems = []             // the lower edges of what hangs over the pavement: { from, to, y }, for those who have to stoop under them
{
  const lay = (at, out, back, front, drop, cloth, edge, words, look, first) => {
    const shape = { first, back: back.map(p => at(p, 0.02)), front: front.map(p => at(p, out)), drop, cloth, edge, iron: M.tyre, sag: cloth === M.cloth ? 0.13 : 0.03 }
    { const [a, b] = shape.back, [d, c] = shape.front, y = Math.min(d.y, c.y) - drop; hems.push({ from: a, to: d, y }, { from: d, to: c, y }, { from: c, to: b, y }) }
    // letters are given by the pixels each begins and ends on, so that mine and the photo's fall on one another where the one takes over from the other
    const share = px => at([px, front[0][1]], out).setY(0).distanceTo(shape.front[0].clone().setY(0)) / shape.front[1].clone().setY(0).distanceTo(shape.front[0].clone().setY(0))
    awning(add, scene, shape); if (words) painted(scene, shape, words.map(w => Array.isArray(w[1]) ? [w[0], w[1].map(ends => ends.map(share))] : w), look)
  }
  const onZ = (p, out) => hit(p[0], p[1], 'z', FZ + out), onX = (p, out) => hit(p[0], p[1], 'x', FX + out), cut = (p, out) => hitPlane(p[0], p[1], c0.clone().addScaledVector(cn, out), cn)
  lay(onZ, 1.6, [[1380, 2152], [1895, 2146]], [[1250, 2290], [1765, 2290]], 0.31, M.cloth, M.valance, [['AIR', [[1312.6, 1333.6], [1343.5, 1351], [1362, 1384]]], ['CONDITIONED', [[1419.4, 1437.4], [1441.6, 1463.5], [1465, 1485.4], [1488.4, 1508.5], [1513.6, 1521.4], [1525.6, 1547.5], [1555, 1563], [1573, 1595.5], [1604.5, 1625.5], [1634, 1654], [1663, 1684]]]], undefined, 0.17)
  lay(onX, 1.6, [[2255, 2160], [2660, 2183]], [[2467, 2286], [2836, 2288]], 0.34, M.cloth, M.valance, [['AIR', [[2573.6, 2583.3], [2587.2, 2591], [2595.7, 2605]]], ['CONDITIONED', [[2621.7, 2630.3], [2634, 2644], [2647.4, 2657], [2660.3, 2669], [2672.6, 2676.4], [2679.3, 2688.6], [2692.9, 2696.9], [2700, 2709.3], [2712, 2720.7], [2724, 2732], [2736, 2744.6]]]], undefined, 0.35)
  lay(cut, 1.4, [[1928, 2148], [2235, 2150]], [[1985, 2278], [2300, 2278]], 0.26, M.cloth, M.valance, [['CAFE', [[2074.5, 2099], [2113, 2140], [2151, 2171], [2184, 2204]]]], { colour: '#5d4b53', high: 0.58, foot: 0.38 }, 0.26)
  lay(onX, 1.63, [[2733, 2183], [3072, 2213]], [[2915, 2320], [3230, 2316]], 0.24, M.ochre, M.ochre, [['JEWELERS', [[3052.5, 3058.7], [3061, 3067.9], [3069.5, 3078.2], [3080.1, 3086.7], [3088.5, 3095.3], [3096.4, 3102.8], [3104.4, 3112], [3113.8, 3121.9]]]], { colour: '#4a3420', high: 0.62, foot: 0.32 })
  lay(onX, 1.2, [[3245, 2245], [3325, 2250]], [[3315, 2322], [3400, 2322]], 0.1, M.green2, M.green2)
  lay(onZ, 0.55, [[212, 2099], [580, 2091]], [[203, 2120], [574, 2114]], 0.19, M.ochre, M.ochre)
}
slim = false

// ---- neighbours the photo sees
{
  const e = onLeft(65, 2000)[0], roof = onLeft(330, 1500)[1]
  const pier = onLeft(120, 2300)[0]; wall(left, e, pier, KERB, 3.9, [], M.brickR, 0.1)          // brick up to the bar's own front, as the photo has it behind the car
  wall(left, pier, L0, KERB, 3.9, barLeft, M.mustard, 0.12, M.glass, [[onLeft(280, 2300)[0], L0, 0]]); box(left, e, L0, KERB, 3.9, -18, -1.45, M.wood); box(left, e, L0, 3.9, roof, -18, -0.3, M.brickB)
  { // upstairs three windows under flat arches of bricks on end, pale wood frames, brown stone sills
    const holes = [[155, 217, 1803, 2011], [306, 371, 1791, 2012], [457, 524, 1779, 2007]].map(o => opening(onLeft, o)); wall(left, e, L0, 3.9, roof, holes, M.brickB, 0.19)
    holes.forEach((h, i) => {
      const mid = (h.u0 + h.u1) / 2, half = (h.u1 - h.u0) / 2, rise = 0.12, R = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / R), t = Math.PI / 2, b = (a0, a1, v0, v1, w0, w1, m) => box(left, a0, a1, v0, v1, w0, w1, m), slab = (s, w0, w1, m) => add(left, new THREE.ExtrudeGeometry(s, { depth: w1 - w0, bevelEnabled: false, curveSegments: 10 }), m).position.set(mid, h.v1, w0)
      const fill = new THREE.Shape(); fill.moveTo(-half, 0.01); fill.lineTo(-half, -rise); fill.absarc(0, -R, R, t + a, t - a, true); fill.lineTo(half, 0.01); fill.closePath(); slab(fill, -0.19, -0.0005, M.brickB)
      for (const [r0, r1, out] of [[0, 0.10, 0.012], [0.106, 0.20, 0.03]]) { const s = new THREE.Shape(), k = a * 1.16; s.absarc(0, -R, R + r1, t + k, t - k, true); s.absarc(0, -R, R + r0, t - k, t + k, false); s.closePath(); slab(s, -0.01, out, M.ringL) }
      b(h.u0 - 0.13, h.u1 + 0.13, h.v0 - 0.13, h.v0, -0.19, 0.055, M.umber); const c = h.v0 + (h.v1 - h.v0) * 0.52, m = M.straw
      b(h.u0, h.u0 + 0.07, h.v0, h.v1, -0.19, -0.05, m); b(h.u1 - 0.07, h.u1, h.v0, h.v1, -0.19, -0.05, m); b(h.u0, h.u1, h.v0, h.v0 + 0.05, -0.19, -0.05, m); b(h.u0, h.u1, h.v1 - rise - 0.05, h.v1, -0.19, -0.09, m)
      b(h.u0 + 0.07, h.u1 - 0.07, c - 0.025, c + 0.03, -0.19, -0.10, m); for (const [v0, v1, w] of [[h.v0 + 0.05, c, -0.145], [c, h.v1, -0.115]]) for (const [p, q] of [[h.u0 + 0.07, h.u0 + 0.11], [h.u1 - 0.11, h.u1 - 0.07]]) b(p, q, v0, v1, -0.19, w, m); b(h.u0 + 0.07, h.u1 - 0.07, h.v0 + 0.05, h.v0 + 0.11, -0.19, -0.145, m)
      const foot = h.v1 - (h.v1 - h.v0) * [0.62, 0.60, 0.70][i]; b(h.u0 + 0.11, h.u1 - 0.11, foot, h.v1, -0.188, -0.18, M.blind)
    })
    const v = onLeft(400, 2041)[1]; box(left, e, L0, v - 0.035, v + 0.03, 0, 0.022, M.brickB)          // a course that stands out under them
  }
  box(left, e, L0, roof - 0.5, roof, 0, 0.45, M.stone)
  relief(left, onLeft, [[122, 158, 2146, 2536, 0.08, M.mustard], [280, 577, 2239, 2255, 0.06, M.mustard], [280, 292, 2150, 2536, 0.06, M.mustard], [572, 586, 2100, 2538, 0.12, M.brickL],
    [288, 574, 2406, 2478, 0.04, M.post], [284, 576, 2480, 2534, 0.08, M.counter], [342, 350, 2155, 2238, 0.02, M.mustard], [410, 418, 2155, 2238, 0.02, M.mustard], [476, 484, 2155, 2238, 0.02, M.mustard]])
  box(left, onLeft(162, 2300)[0], onLeft(276, 2300)[0], KERB, 0.8, -1.3, -1.24, M.mustard)
  // only the strip the photo shows, with the last of a dark window in it; town.js goes on from here
  { const q = onLeft(58, 2075); box(left, -39.2, e, KERB, roof - 0.2, -18, -0.2, M.brickR); wall(left, -39.2, e, KERB, roof - 0.2, [{ u0: -39.17, u1: q[0], v0: 0.62, v1: q[1] }], M.brickR, 0.16); box(left, -39.2, q[0] + 0.05, 0.54, 0.62, -0.16, 0.05, M.stone) }
  solids.push({ x0: -39.2, x1: L0, z0: FZ - 18, z1: FZ }); stands(e, L0, KERB, roof, FZ - 18, FZ - 1.45); stands(-39.2, e, KERB, roof - 0.2, FZ - 18, FZ)
}

fold()
// ---- things that stand on the ground, each from the pixel where it touches it
slim = true
const lampPost = (px, py, ground, topPx, material, lean = 0) => {      // lean: how many photo pixels the top stands right of the foot
  const p = hit(px, py, 'y', ground), h = heightAt(topPx, p.x, p.z) - ground, y = t => ground + h * t
  const off = lean * scaleAt(p.x, p.z) / h, tilt = new THREE.Matrix4().set(1, off * 0.8746, 0, -off * 0.8746 * ground, 0, 1, 0, 0, 0, -off * 0.4848, 1, off * 0.4848 * ground, 0, 0, 0, 1)
  if (px > 2000) lathe([[0.224, y(0)], [0.224, y(0.046)], [0.19, y(0.052)]], p.x, p.z, M.mastRed, 40)      // the corner post stands on a red painted foot
  const turned = lathe([[0.22, y(0)], [0.22, y(0.045)], [0.19, y(0.05)], [0.115, y(0.12)], [0.075, y(0.207)], [0.058, y(0.775)], [0.1, y(0.785)], [0.1, y(0.83)], [0.085, y(0.855)],
    [0.115, y(0.862)], [0.2, y(0.93)], [0.205, y(0.938)], [0.11, y(0.958)], [0.04, y(0.975)], [0.01, y(1)]], p.x, p.z, material, 40)
  turned.geometry.applyMatrix4(tilt)
  solids.push({ x0: p.x - 0.22, x1: p.x + 0.22, z0: p.z - 0.22, z1: p.z + 0.22 })
}
// more of the same posts along both streets; the first is the one the photo shows by the far block
for (const [x, z] of [[-14.3, -59], [-14.3, -96], [-14.3, -132], [-2.7, -44], [-2.7, -80], [-2.7, -118], [-15.3, 14], [-15.3, 50], [-15.3, 88], [-2.5, 58], [-2.5, 96],
  [-58, -31.1], [-94, -31.1], [-130, -31.1], [-44, -18.9], [-76, -18.9], [-112, -18.9], [22, -31.1], [58, -31.1], [96, -31.1], [40, -17.9], [76, -17.9], [114, -17.9]]) {
  const h = 3.45, g = 0.1, y = t => g + h * t
  // cast with eight flat sides, whose edges stand out against one another as the photographed one's do; turned rings at its foot and neck
  const shaft = lathe([[0.205, y(0.045)], [0.198, y(0.052)], [0.125, y(0.118)], [0.083, y(0.207)], [0.063, y(0.775)]], x, z, M.mastOld, 8); shaft.geometry = shaft.geometry.toNonIndexed(); shaft.geometry.computeVertexNormals(); shaft.rotation.y = 0.39
  { // (each side a little hollowed out by its light, as castings are: rust is laid round a post by the way it faces, and on quite flat sides every patch of it was a stripe)
    const p = shaft.geometry.attributes.position, q = shaft.geometry.attributes.normal; for (let i = 0; i < q.count; i++) { const l = Math.hypot(p.getX(i), p.getZ(i)) || 1, a = q.getX(i) + p.getX(i) / l * 0.9, b = q.getY(i), c = q.getZ(i) + p.getZ(i) / l * 0.9, m = Math.hypot(a, b, c); q.setXYZ(i, a / m, b / m, c / m) } }
  { // towards the pavement the little iron door to its wires, held by two bolts; at the height of a hand two straps where bills and signs were hung, and a scrap of one left
    const way = Math.abs(x + 14.3) < 0.1 || Math.abs(x + 15.3) < 0.1 ? [-1, 0] : Math.abs(x + 2.6) < 0.2 ? [1, 0] : [0, z < -25 ? -1 : 1], turn = Math.atan2(way[0], way[1]), k = Math.abs(x * 0.37 + z * 0.61) % 1
    const at = (geometry, material, out, v, lean = 0) => { const m = add(scene, geometry, material); m.position.set(x + way[0] * out, v, z + way[1] * out); m.rotation.set(-lean, turn, 0, 'YXZ'); return m }
    at(new THREE.BoxGeometry(0.078, 0.21, 0.014), M.mastOld, 0.104, y(0.155), 0.136); at(new THREE.BoxGeometry(0.09, 0.224, 0.006), M.iron, 0.102, y(0.155), 0.136); for (const o of [-0.08, 0.08]) at(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6).rotateX(Math.PI / 2), M.clamp, 0.113 - o * 0.136, y(0.155) + o, 0.136)
    const r = v => 0.083 - 0.020 * (v / h - 0.207) / 0.568, hung = 1.5 + 0.25 * k; for (const v of [hung, hung + 0.46]) { const m = add(scene, new THREE.CylinderGeometry(r(v) + 0.004, r(v) + 0.005, 0.02, 16, 1, true), M.clamp); m.position.set(x, v + g, z); at(new THREE.BoxGeometry(0.022, 0.026, 0.022), M.clamp, r(v) + 0.008, v + g) }
    if (k < 0.6) at(new THREE.BoxGeometry(0.062, 0.11 + 0.1 * k, 0.003), M.farBlind, r(hung + 0.3) + 0.0005, hung + 0.28 + g)
  }
  lathe([[0.22, y(0)], [0.22, y(0.04)], [0.205, y(0.047)], [0.19, y(0.047)]], x, z, M.mastOld, 16); lathe([[0.085, y(0.2)], [0.095, y(0.205)], [0.095, y(0.214)], [0.08, y(0.22)]], x, z, M.mastOld, 16); lathe([[0.06, y(0.768)], [0.1, y(0.785)], [0.1, y(0.795)], [0.088, y(0.80)], [0.1, y(0.81)], [0.1, y(0.83)], [0.085, y(0.855)], [0.115, y(0.862)]], x, z, M.mastOld, 16)
  lathe([[0.115, y(0.862)], [0.2, y(0.93)], [0.205, y(0.938)], [0.11, y(0.958)], [0.04, y(0.975)], [0.01, y(1)]], x, z, M.lamp, 16)
  solids.push({ x0: x - 0.22, x1: x + 0.22, z0: z - 0.22, z1: z + 0.22 })
}
fold(); lampPost(538, 2745, 0.12, 1755, M.mast, 20)
lampPost(2218, 2608, KERB, 1970, M.mast, 16)
{ // the barber's pole by the shop door
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#cdc5b1'; g.fillRect(0, 0, 64, 256)
  for (let i = -1; i < 5; i++) for (const [colour, at] of [['#8e3b31', 0], ['#3d4763', 32]]) { g.fillStyle = colour; g.beginPath(); g.moveTo(0, i * 64 + at); g.lineTo(64, i * 64 + at + 64); g.lineTo(64, i * 64 + at + 78); g.lineTo(0, i * 64 + at + 14); g.fill() }
  { // ten summers on it: bleached on one side, streaked by rain, chipped to the wood, dirty where it meets its caps
    let s = 1932; const luck = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }, pale = g.createLinearGradient(0, 0, 64, 0); for (const [t, a] of [[0, 0.05], [0.4, 0.34], [0.8, 0.05], [1, 0.05]]) pale.addColorStop(t, `rgba(214,202,178,${a})`); g.fillStyle = pale; g.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(74,62,46,${luck() * 0.22})`; g.fillRect(luck() * 64, luck() * 200, 1 + luck() * 2, 20 + luck() * 90) }
    for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(112,92,70,${0.35 + luck() * 0.5})`; g.beginPath(); g.ellipse(luck() * 64, luck() * 256, 0.5 + luck() ** 2 * 2.4, 0.6 + luck() ** 2 * 4.5, 0, 0, 7); g.fill() }
    for (const [y0, y1] of [[0, 30], [256, 218]]) { const dirt = g.createLinearGradient(0, y0, 0, y1); dirt.addColorStop(0, 'rgba(52,42,32,.55)'); dirt.addColorStop(1, 'rgba(52,42,32,0)'); g.fillStyle = dirt; g.fillRect(0, Math.min(y0, y1), 64, Math.abs(y1 - y0)) }
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  const p = hit(1211, 2335, 'z', FZ + 0.2), y0 = heightAt(2374, p.x, p.z), y1 = heightAt(2308, p.x, p.z), tall = y1 - y0
  const m = add(scene, new THREE.CylinderGeometry(0.05, 0.05, tall, 18, 1, true), wearPhoto(new THREE.MeshLambertMaterial({ map, transparent: true }), 0.08, 'THING')); m.position.set(p.x, (y0 + y1) / 2, p.z); m.userData.keep = true          // (transparent it isn't, but so are the lettered walls it shares a shader with)
  lathe([[0.005, y0 - 0.07], [0.045, y0 - 0.05], [0.062, y0], [0.05, y0 + 0.01]], p.x, p.z, M.post, 16); lathe([[0.05, y1], [0.066, y1 + 0.015], [0.03, y1 + 0.04], [0.06, y1 + 0.09], [0.05, y1 + 0.135], [0.005, y1 + 0.15]], p.x, p.z, M.post, 16)
  for (const y of [y0 + 0.04, y1 - 0.04]) box(scene, p.x - 0.015, p.x + 0.015, y - 0.015, y + 0.015, FZ, p.z - 0.04, M.edge)
}
// a painted enamel face, 256 pixels wide, on whatever shape it is given; draw(g, w, h) letters it
const enamel = (geometry, h, draw) => {
  const c = document.createElement('canvas'); c.width = 256; c.height = h; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, 256, h)
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(92,58,38,${Math.random() * 0.4})`; g.beginPath(); const r = Math.random() ** 3 * 5; g.arc(Math.random() * 256, Math.random() * h, r, 0, 7); g.fill() }          // chipped to rust
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const m = new THREE.Mesh(geometry, wearPhoto(new THREE.MeshLambertMaterial({ map, transparent: true }), 0.08, 'THING')); m.receiveShadow = true; m.userData.keep = true; m.userData.slim = true; return m
}
{ // the round face of the parking sign
  const p = hit(1163, 2578, 'y', KERB), k = scaleAt(p.x, p.z), disc = add(scene, new THREE.CylinderGeometry(25 * k, 25 * k, 0.015, 40).rotateX(Math.PI / 2), M.yellow)
  disc.position.set(p.x + 0.02, heightAt(2443, p.x, p.z), p.z + 0.05); disc.rotation.y = 29 * Math.PI / 180
  const face = enamel(new THREE.CircleGeometry(24.6 * k, 40), 256, (g, w) => {
    g.fillStyle = '#d6a628'; g.fillRect(0, 0, w, w); g.strokeStyle = '#1f1c16'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); g.fillStyle = '#1f1c16'
    g.font = 'bold 58px Arial, sans-serif'; g.fillText('NO', 128, 72); g.font = 'bold 50px "Arial Narrow", Arial, sans-serif'; g.fillText('PARKING', 128, 128, 206); g.font = 'bold 26px Arial, sans-serif'; g.fillText('CITY ORDINANCE', 128, 176, 160)
  })
  face.position.copy(disc.position).add(new THREE.Vector3(Math.sin(disc.rotation.y), 0, Math.cos(disc.rotation.y)).multiplyScalar(0.0085)); face.rotation.y = disc.rotation.y; scene.add(face)
}
{ // yesterday's paper, blown against the kerb across the left street, where the photo doesn't look: askew on the road, a corner against the kerb, another lifted, creased and not quite flat
  const sheet = new THREE.PlaneGeometry(0.58, 0.40, 20, 14), p = sheet.attributes.position, turn = 0.56, cos = Math.cos(turn), sin = Math.sin(turn)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), u = x / 0.58 + 0.5, t = y / 0.40 + 0.5, lift = Math.max(0, 1 - (u + t) * 1.7) ** 2, X = x + 0.10 * lift, Y = y + 0.07 * lift
    p.setXYZ(i, -27.4 - X * cos - Y * sin, 0.008 + 0.085 * lift + 0.012 * Math.exp(-((x * 14) ** 2)) + 0.005 * (1 + Math.sin(u * 11 + t * 7)), -18.735 - X * sin + Y * cos)
  }
  sheet.computeVertexNormals()
  scene.add(enamel(sheet, 176, (g, w, h) => {
    g.fillStyle = '#bfb298'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(110,92,66,${0.03 + 0.05 * Math.random()})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 40, 0, 7); g.fill() } g.fillStyle = '#4a443b'; g.font = 'bold 23px Georgia, serif'; g.fillText('The Morning News', w / 2, 17, 230); g.fillRect(8, 31, w - 16, 1); g.font = 'bold 15px Georgia, serif'; g.fillText('RAIN BY FRIDAY, RANCHERS HOPE', w / 2, 42, 238)
    g.fillStyle = 'rgba(60,56,50,.55)'; for (let c = 0; c < 6; c++) for (let y = 54; y < h - 6; y += 3.2) if (!(c > 1 && c < 4 && y < 104)) g.fillRect(9 + c * 40.5, y, (y * 7 + c * 13) % 17 < 2 ? 18 : 35, 1.3)
    g.fillStyle = '#7b756a'; g.fillRect(90, 54, 76, 46); g.fillStyle = '#4c473f'; g.beginPath(); g.moveTo(90, 92); g.lineTo(112, 72); g.lineTo(128, 86); g.lineTo(146, 66); g.lineTo(166, 88); g.lineTo(166, 100); g.lineTo(90, 100); g.fill()
    g.fillStyle = 'rgba(255,250,235,.25)'; g.fillRect(w / 2 - 1, 0, 2, h); g.fillStyle = 'rgba(60,50,40,.22)'; g.fillRect(w / 2 + 1, 0, 3, h)          // where it was folded
  }))
}
// what hangs on the two lamp posts, each a box between two pixel corners, turned to the photo's camera, so many metres nearer to it than the post
const hung = (foot, ground, x0, y0, x1, y1, nearer, deep, material) => {
  const p = hit(foot[0], foot[1], 'y', ground), away = Math.hypot(p.x, p.z), k = scaleAt(p.x, p.z) * (1 - nearer / away)
  const g = new THREE.Group(); g.position.set(p.x * (1 - nearer / away), 0, p.z * (1 - nearer / away)); g.rotation.y = 29 * Math.PI / 180; scene.add(g)
  const mid = 2048 + (p.x * 0.8746 - p.z * 0.4848) / scaleAt(p.x, p.z), high = y => 1.6 + (2362 - y) * k
  box(g, (x0 - mid) * k, (x1 - mid) * k, high(y1), high(y0), -deep, 0, material)
  return { g, x: ((x0 + x1) / 2 - mid) * k, y: (high(y0) + high(y1)) / 2, w: (x1 - x0) * k, h: (y1 - y0) * k }
}
const signFace = (s, draw) => { const m = enamel(new THREE.PlaneGeometry(s.w, s.h), Math.round(256 * s.h / s.w), draw); m.position.set(s.x, s.y, 0.002); s.g.add(m) }
// an iron clamp round the post and an arm to what it holds; z: where the post's middle is as the hung thing sees it, to: where the arm ends
const leans = y => 0.025 * (y - KERB), clamp = (s, y, z, x0, x1, to) => {          // the post leans and grows thinner as it goes up
  const r = 0.0865 - 0.0072 * (y - KERB), ring = add(s.g, new THREE.CylinderGeometry(r, r, 0.035, 20), M.clamp); ring.position.set(leans(y), y, z); box(s.g, x0, x1, y - 0.014, y + 0.014, Math.min(z, to), Math.max(z, to), M.clamp)
}
const clamped = s => { for (const part of [-0.3, 0.3]) { const y = s.y + s.h * part; clamp(s, y, -0.12, leans(y) - 0.02, leans(y) + 0.02, -0.018) } return s }
signFace(clamped(hung([2218, 2608], KERB, 2192, 2312, 2236, 2382, 0.12, 0.02, M.post)), (g, w, h) => {
  g.fillStyle = '#dcd9d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c1b1d'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#1c1b1d'
  g.font = 'bold 84px Arial, sans-serif'; g.fillText('NO', w / 2, h * 0.2); g.font = 'bold 150px Arial, sans-serif'; g.fillText('U', w / 2, h * 0.51); g.font = 'bold 76px "Arial Narrow", Arial, sans-serif'; g.fillText('TURN', w / 2, h * 0.83, w - 56)
})
signFace(clamped(hung([2218, 2608], KERB, 2196, 2222, 2226, 2284, 0.12, 0.02, M.post)), (g, w, h) => {      // the smaller plate over it: the highway's number
  g.fillStyle = '#dcd9d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1b1d'; g.lineWidth = 7; g.strokeStyle = '#1c1b1d'; g.beginPath(); g.moveTo(40, 120); g.quadraticCurveTo(128, 80, 216, 120); g.quadraticCurveTo(236, 260, 128, 400); g.quadraticCurveTo(20, 260, 40, 120); g.stroke()
  g.font = 'bold 46px Arial, sans-serif'; g.fillText('U S', w / 2, 158); g.font = 'bold 128px "Arial Narrow", Arial, sans-serif'; g.fillText('91', w / 2, 256)
})
{ // the signal lamp: an iron case with a red lens under a short hood
  const s = hung([2218, 2608], KERB, 2214, 2066, 2264, 2122, 0.16, 0.26, M.iron), r = Math.min(s.w, s.h) * 0.36
  const lens = add(s.g, new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1).rotateX(Math.PI / 2), M.red); lens.position.set(s.x, s.y, 0.002)
  const rim = add(s.g, new THREE.TorusGeometry(r * 1.06, 0.012, 8, 32), M.chrome); rim.position.set(s.x, s.y, 0.004); const hood = add(s.g, new THREE.CylinderGeometry(r * 1.12, r * 1.16, 0.13, 24, 1, true, Math.PI * 0.5, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), M.edge); hood.position.set(s.x, s.y, 0.062)
}
{ // behind the sign the signal's works, in a cast case: lid, door, hasp, two clamps, and a pipe down the far side of the post into its foot
  const s = hung([2218, 2608], KERB, 2234, 2330, 2252, 2392, -0.1, 0.1, M.clamp), x0 = s.x - s.w / 2, x1 = s.x + s.w / 2, y0 = s.y - s.h / 2, y1 = s.y + s.h / 2
  box(s.g, x0 - 0.008, x1 + 0.010, y1 - 0.012, y1 + 0.010, -0.112, 0.004, M.clamp); box(s.g, x0 + 0.010, x1 - 0.010, y0 + 0.020, y1 - 0.030, -0.107, -0.099, M.clamp); box(s.g, x0 + 0.014, x0 + 0.030, s.y - 0.022, s.y + 0.022, -0.114, -0.106, M.mast)
  for (const part of [0.62, 0.38]) box(s.g, x1 - 0.013, x1 - 0.004, y0 + s.h * (part > 0.5 ? 0.80 : 0.14), y0 + s.h * (part > 0.5 ? 0.80 : 0.14) + 0.045, -0.112, -0.098, M.clamp)
  for (const part of [-0.32, 0.32]) clamp(s, s.y + s.h * part, 0.1, leans(s.y), s.x, -0.002)
  const pipe = add(s.g, new THREE.CylinderGeometry(0.013, 0.013, y0 - 0.02 - KERB, 10), M.mast); pipe.position.set(0.02, (y0 - 0.02 + KERB) / 2, 0.012); box(s.g, 0.008, s.x, y0 - 0.032, y0 - 0.006, -0.002, 0.024, M.mast)
}
hung([538, 2745], 0.12, 506, 2128, 584, 2150, 0.1, 0.18, M.white)           // bracket on the near post
const post = (px, py, topPx, r, material) => {
  const p = hit(px, py, 'y', KERB), h = heightAt(topPx, p.x, p.z); lathe([[r, KERB], [r, h], [0.01, h + r]], p.x, p.z, material, 16)
  solids.push({ x0: p.x - r, x1: p.x + r, z0: p.z - r, z1: p.z + r })
}
post(1163, 2578, 2425, 0.04, M.plugYellow); post(2467, 2585, 2352, 0.08, M.mast)

{
  const { car, motorcycle, bicycle, hydrant, finish } = buildCars({ scene, add, M, solids, fold })
  { const p = hit(2885, 2500, 'x', FX + 0.45); bicycle(p.x, KERB, p.z - 0.05, -40) }             // its front wheel out of the jeweller's doorway
  const a = hit(140, 2580, 'y', 0), b = hit(487, 2591, 'y', 0), m = hit(2757, 2607, 'y', 0), h = hit(1324, 2584, 'y', KERB)
  car(a.x, a.z, -52, true, { paint: M.carBlack, length: 4.6, spare: true }); car(b.x, b.z, -52, true, { paint: M.carBrown })
  car(-13, -41.4, 0, false, { paint: M.carBlue, pickup: true, length: 4.8 }); car(-13, -46.6, 0, false, { paint: M.carWhite })
  car(-13, -52.8, 0, false, { paint: M.carBlack }); car(-13, -61.5, 0, false, { paint: M.carWhite }); car(-13, -72, 0, false, { paint: M.carBlue })
  // parked along the streets the photo doesn't show
  // (beside their kerbs, half a step off: they all stood up on the pavement)
  car(-13.5, 22, 180, false, { paint: M.carBlack }); car(-13.6, 41, 180, false, { paint: M.carBrown }); car(-4.45, -60, 180, false, { paint: M.carBlack }); car(-4.5, -84, 180, false, { paint: M.carWhite })
  car(-74, -29.3, -90, false, { paint: M.carBlue, pickup: true, length: 4.8 }); car(66, -19.65, 90, false, { paint: M.carBlack })
  car(-60, -19.7, 90, false, { paint: M.carWhite }); car(38, -29.35, -90, false, { paint: M.carBrown }); car(12, 6, -35, true, { paint: M.carBlack })
  motorcycle(m.x, m.z - 0.2, -18); hydrant(h.x, KERB, h.z); finish()
}
await hangSigns({ scene, add, M })
{ // over the brewery's sign an iron scroll with a lantern of amber glass hung in it, in the plane of the sign
  const x = hit(267, 2025, 'z', FZ + 0.2).x - 0.09, at = (px, py) => hit(px, py, 'x', x), tube = (points, r) => add(scene, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => at(...p))), 40, r, 6), M.tin)
  tube([[226, 1880], [216, 1874], [210, 1861], [211, 1846], [220, 1836], [236, 1834], [252, 1841], [264, 1858], [268, 1882], [264, 1908], [252, 1928], [234, 1939], [208, 1945], [180, 1946], [160, 1938]], 0.016); tube([[226, 1880], [238, 1874], [252, 1874], [264, 1880]], 0.012)
  const top = at(227, 1889), foot = at(227, 1923), high = top.y - foot.y, r = Math.abs(at(241, 1895).z - at(213, 1895).z) * 0.5, turned = (r0, r1, h, y, m) => { const o = add(scene, new THREE.CylinderGeometry(r0, r1, h, 4, 1).rotateY(Math.PI / 4), m); o.position.set(x, y, top.z) }
  turned(r * 1.25, r * 0.82, high, foot.y + high / 2, M.amber); turned(0.02, r * 1.62, 0.09, top.y + 0.045, M.edge); turned(r * 0.88, r * 0.7, 0.025, foot.y - 0.012, M.edge); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const o = add(scene, new THREE.CylinderGeometry(0.008, 0.008, high, 5), M.edge); o.position.set(x + a * r * 0.735, foot.y + high / 2, top.z + b * r * 0.735); o.rotation.set(b * r * 0.30 / high, 0, -a * r * 0.30 / high) }
}
const people = buildPeople(scene)
slim = false

// the utility pole that throws the long shadow: foot just out of the picture to the right, crossarm shadow at (2290, 2730)
{
  const x = -0.6, z = -13.7
  lathe([[0.16, 0], [0.1, 10.2], [0.01, 10.22]], x, z, M.pole, 12)
  const p = hit(2110, 2755, 'y', 0), q = hit(2410, 2710, 'y', 0)
  const arm = box(scene, -1.2, 1.2, 9.75, 9.87, -0.05, 0.05, M.brown); arm.position.x = x; arm.position.z = z; arm.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x)
  solids.push({ x0: x - 0.16, x1: x + 0.16, z0: z - 0.16, z1: z + 0.16 })
}

{ // the other long shadow, from the left lamp post down to the photo's bottom edge, is a mast's: 17 m tall by the length of it, and just out of the picture
  const x = -0.43, z = -7.1; lathe([[0.19, 0], [0.11, 17], [0.01, 17.03]], x, z, M.pole, 14); for (let y = 2.6; y < 16; y += 0.42) { const way = Math.round(y / 0.42) % 2 ? 1 : -1; box(scene, x + way * 0.1, x + way * 0.3, y, y + 0.018, z - 0.009, z + 0.009, M.iron) }
  solids.push({ x0: x - 0.19, x1: x + 0.19, z0: z - 0.19, z1: z + 0.19 })
}

const walks = []             // raised pavements outside the photo: { x0, x1, z0, z1, h }
fold(); buildTown({ scene, add, box, wall, M, solids, walks, onRight, opening, rightF, fold })

// nothing here travels, so everything of one material becomes one mesh, see fold.js; cloth keeps how freely each point may stir
const is =(m, word) => (m.material?.userData.kind ?? '').split(' ').includes(word)
{
  const flat = new THREE.Matrix4()
  // what the photo shows wider than my shapes of it: [left, top, right, bottom] in pixels, metres along the view. Kept off the walls behind
  for (const [x0, y0, x1, y1, far] of [...people.boxes, [3790, 2370, 3850, 2470, 71.6], [4, 2392, 278, 2592, 40.2], [48, 2348, 234, 2400, 41.6], [352, 2400, 618, 2596, 39.0], [378, 2356, 594, 2410, 40.6], [3062, 2372, 3330, 2575, 42.0], [3322, 2378, 3546, 2560, 47.5],
    [3528, 2380, 3772, 2540, 53.5], [3768, 2386, 3990, 2515, 62.0], [2684, 2472, 2800, 2616, 36.0], [2862, 2460, 2920, 2540, 42.5], [1134, 2414, 1192, 2474, 39.0], [1150, 2470, 1177, 2592, 39.0],[1294, 2484, 1352, 2592, 37.0], [500, 1960, 598, 2160, 22.5], [480, 1750, 622, 1975, 22.5], [2168, 1965, 2272, 2130, 33.0], [2186, 2215, 2270, 2400, 33.0]]) {
    const only = new THREE.BufferGeometry().setFromPoints([[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => { const q = ray(x, y).multiplyScalar(far); q.y += PHOTO.eye; return q })); only.setIndex([0, 1, 2, 0, 2, 3]); folding.rest.take(only, flat)
  }
  folding.finish(add)
}
scene.add(sky, hills)

// ---- moving about
let still = false            // held for a picture: no glide, no hands
const eye = { x: 0, z: 0 }
const groundAt = (x, z) => {
  if (x < kerbX && z < kerbLine(x)) return KERB
  for (const w of walks) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) return w.h
  return 0
}
// how far inside something a spot is, 0 for free ground. Walls keep people an arm's length off, cars and posts let them nearer
const room = s => s.room ??= Math.max(s.x1 - s.x0, s.z1 - s.z0) > 6 ? 0.9 : Math.max(s.x1 - s.x0, s.z1 - s.z0) > 1 ? 0.55 : 0.42
const within = (x, z) => { let d = 0; for (const s of solids) { const r = room(s); d = Math.max(d, Math.min(x - s.x0 + r, s.x1 + r - x, z - s.z0 + r, s.z1 + r - z)) } return d }
const angle = () => innerWidth < innerHeight ? 68 : innerHeight < 500 ? 42 : 50          // from top to bottom. A phone held sideways is so wide that 50 would pull its ends out of shape
const plain = (yaw, pitch) => {
  camera.near = 0.05; camera.fov = angle(); camera.aspect = innerWidth / innerHeight
  camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, 0, 'YXZ'); camera.updateProjectionMatrix()
}
// what all the pictures weigh on the graphics chip, worked out from their sizes: a third more for those with smaller copies of themselves
const pictures = () => {
  const all = new Set(); for (const u of Object.values(shared)) if (u.value?.isTexture) all.add(u.value)
  scene.traverse(m => { for (const t of [m.material?.map, m.material?.alphaMap, ...Object.values(m.material?.uniforms ?? {}).map(u => u.value)]) if (t?.isTexture) all.add(t) }); return all
}
// a picture drawn in code is only needed until the graphics chip has it; its canvas is emptied then
const emptyCanvases = () => {
  const all = [...pictures()]
  for (const t of all) {
    const c = t.image; if (!(c instanceof HTMLCanvasElement) || c.width < 2 || all.some(o => o !== t && o.source === t.source)) continue
    const empty = () => { t.userData.size = { width: c.width, height: c.height }; c.width = c.height = 1; t.onUpdate = null }; if (renderer.properties.get(t).__version === t.version) empty(); else t.onUpdate = empty
  }
}
const weight = () => {
  const all = pictures(); let bytes = 0
  for (const t of all) { const i = t === shared.plate.value ? { width: 4096, height: 2432 } : t.userData.size ?? t.image; if (i?.width) bytes += i.width * i.height * (t.isDepthTexture ? 3 : t.format === THREE.RedFormat ? 1 : 4) * (t.generateMipmaps ? 4 / 3 : 1) }      // a depth picture with its one-byte partner
  return Math.round(bytes / 1048576)
}
let mode = 'photo', meter = () => 1
// the photo the page opened with lies over the world until there is one, see index.html
const cover = document.querySelector('.photo'), drifting = cover?.firstElementChild, uncover = () => { for (const p of document.querySelectorAll('.photo, .wait')) p.remove() }
// the photo drifts inwards while the page loads. How much larger it is by now, about a spot 60 % down the window; the world is drawn just as much larger while it
// lies over it, and still is when it has gone, until the glide has taken it back
let nearer = 1
const zoomed = s => { const e = camera.projectionMatrix.elements; for (let i = 0; i < 16; i += 4) { e[i] *= s; e[i + 1] = s * e[i + 1] - 0.2 * (1 - s) * e[i + 3] } camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert() }
const size = () => {
  const now = renderer.getSize(new THREE.Vector2()); if (now.x !== innerWidth || now.y !== innerHeight) renderer.setSize(innerWidth, innerHeight)
  tall.value = renderer.domElement.height
  if (mode === 'photo') { photoCamera(camera, innerWidth / innerHeight); zoomed(nearer) } else { if (!still) camera.fov = angle(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
}
addEventListener('resize', size)
const step = (dx, dz) => {
  // whoever is set down inside something can walk out of it, but no deeper in
  if (within(eye.x + dx, eye.z) <= within(eye.x, eye.z)) eye.x += dx
  if (within(eye.x, eye.z + dz) <= within(eye.x, eye.z)) eye.z += dz
  const tall = groundAt(eye.x, eye.z) + 1.65; camera.position.set(eye.x, tall - stoop(eye.x, eye.z, tall), eye.z)
}
// whoever keeps pushing against a wall is turned along it, slowly, to the side they lean to; not while their own thumb is turning them. x, z: where they were before this step
let pushed = 0
const along = (yaw, vx, vz, x, z, pushing, dt) => {
  const offX = Math.abs(vx) > 0.25 && eye.x === x, offZ = Math.abs(vz) > 0.25 && eye.z === z; pushed = pushing && offX !== offZ ? pushed + dt : 0; if (pushed < 0.7) return yaw
  const a = yaw * Math.PI / 180, to = offX ? (Math.cos(a) > 0 ? 0 : 180) : Math.sin(a) > 0 ? 90 : -90, by = ((to - yaw) % 360 + 540) % 360 - 180
  return Math.abs(by) > 14 ? yaw + Math.sign(by) * Math.min(38, (pushed - 0.7) * 60) * dt : yaw
}
window.world = {
  ready: false,
  photoView() { uncover(); mode = 'photo'; still = true; nearer = 1; shared.framed.value = 1; size() },
  setView(x, y, z, yaw, pitch, wide, ...spots) {          // spots: what gauge.js is to measure
    ask(spots, [x, z, yaw].join()); uncover(); mode = 'free'; still = true; shared.framed.value = 0; eye.x = x; eye.z = z; plain(yaw, pitch); if (wide) { camera.fov = wide; camera.updateProjectionMatrix() } camera.position.set(x, y, z) },      // wide: an angle, to look closer without going closer
  standAt(x, z, yaw) { uncover(); mode = 'free'; still = true; shared.framed.value = 0; eye.x = x; eye.z = z; plain(yaw, 0); step(0, 0) },
  walk(forward, side, seconds) {
    const began = performance.now(); let last = began, yaw = -camera.rotation.y; pushed = 0
    return new Promise(done => {
      const go = now => {
        const dt = Math.min(0.05, Math.max(0, now - last) / 1000), vx = (Math.sin(yaw) * forward + Math.cos(yaw) * side) * 1.5, vz = (-Math.cos(yaw) * forward + Math.sin(yaw) * side) * 1.5, { x, z } = eye; last = now
        step(vx * dt, vz * dt); yaw = along(yaw * 180 / Math.PI, vx, vz, x, z, forward > 0.5 && dt > 0, dt) * Math.PI / 180; camera.rotation.y = -yaw          // the same turning as a visitor gets
        now - began < seconds * 1000 ? requestAnimationFrame(go) : done()
      }
      requestAnimationFrame(go)
    })
  },
  where() { const p = camera.position; return { x: p.x, y: p.y, z: p.z, ground: groundAt(p.x, p.z) } },
  stats() { return { megabytes: weight(), exposure: +renderer.toneMappingExposure.toFixed(3), sharp: pacing.sharp, cost: +pacing.cost.toFixed(2), triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, programs: renderer.info.programs.length, textures: renderer.info.memory.textures } }
}
size()
aimPlate(); const poles = [], airy = []
{ // the photo's wires: one sagging span from the pole by the lot to the next pole down the left street, then on from pole to pole
  const p0 = new THREE.Vector3(-0.6, 0, -13.7), p1 = new THREE.Vector3(-40.2, 0, -17.4), n = new THREE.Vector3(3.7, 0, -39.6).normalize()
  const post = M.pole, tubes = [], wood = []
  const pole = (x, z) => {
    wood.push(new THREE.CylinderGeometry(0.1, 0.16, 10.4, 12).translate(x, 5.2, z)); for (const y of [9.85, 9.1, 8.3]) wood.push(new THREE.BoxGeometry(0.1, 0.12, 2.3).translate(x, y, z))
    solids.push({ x0: x - 0.16, x1: x + 0.16, z0: z - 0.16, z1: z + 0.16 })
  }
  for (const x of [-40.2, -79.8, -119.4, -159]) pole(x, -17.4)
  for (const x of [39, 78.6, 118.2]) pole(x, -13.7)
  const ends = [[339, 1207], [398, 1450], [431, 1607], [454, 1728], [504, 1953], [559, 2213], [620, 2500], [633, 2620], [707, 2926], [752, 3060], [818, 3148]]
  ends.forEach(([y0, x1], i) => {
    const a = hitPlane(0, y0, p0, n), b = hitPlane(x1, 0, p0, n), c = hitPlane(x1 * 0.55, y0 * 0.45 + 24 * (x1 / 3148) ** 2, p0, n)
    const high = x => a.y * (x - b.x) * (x - c.x) / ((a.x - b.x) * (a.x - c.x)) + b.y * (x - a.x) * (x - c.x) / ((b.x - a.x) * (b.x - c.x)) + c.y * (x - a.x) * (x - b.x) / ((c.x - a.x) * (c.x - b.x))
    for (let span = -3; span < 4; span++) {
      const points = [], move = -39.6 * span
      for (let j = 0; j <= 16; j++) {
        const x = p0.x + (p1.x - p0.x) * j / 16, z = span === 0 ? p0.z + (p1.z - p0.z) * j / 16 : span > 0 ? -17.4 : -13.7
        points.push(new THREE.Vector3(x + move, Math.min(high(x), 10.6), z + (span ? (i % 4 - 1.5) * 0.5 : 0)))
      }
      tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.0045, 4))
    }
  })
  // the wires over the side street past the block, between a pole on either side: [height in pixels at x 3343, at x 4096]
  for (const px of [-40, -2.4]) { wood.push(new THREE.CylinderGeometry(0.1, 0.15, 9.4, 12).translate(px, 4.7, -68)); for (const y of [8.8, 7.0]) wood.push(new THREE.BoxGeometry(0.1, 0.11, 1.9).translate(px, y, -68)); solids.push({ x0: px - 0.16, x1: px + 0.16, z0: -68.16, z1: -67.84 }) }
  for (const [ya, yb] of [[1775, 1725], [1790, 1740], [1824, 1782], [1839, 1812], [1848, 1822], [1947, 1907], [1958, 1915]]) {
    const a = hit(3343, ya, 'z', -68), b = hit(4096, yb, 'z', -68), points = []
    for (let j = 0; j <= 14; j++) { const x = -40 + 37.6 * j / 14; points.push(new THREE.Vector3(x, a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x) + (x - a.x) * (x - b.x) * 0.0014, -68)) }
    tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.0045, 4))
  }
  airy.push(new THREE.Mesh(mergeGeometries(tubes), wire())); const m = new THREE.Mesh(mergeGeometries(wood), post); m.castShadow = true; poles.push(m); scene.add(airy[0], m)
}
{ // the doors of the photographed fronts; those of the others are noted as they are built
  left.updateMatrixWorld(); rightF.updateMatrixWorld(); const l = (a, b) => doorway(left, (onLeft(a, 2540)[0] + onLeft(b, 2540)[0]) / 2, 0.02, Math.abs(onLeft(b, 2540)[0] - onLeft(a, 2540)[0]), KERB), r = (a, b) => doorway(rightF, (onRight(a, 2500)[0] + onRight(b, 2500)[0]) / 2, 0.02, Math.abs(onRight(b, 2500)[0] - onRight(a, 2500)[0]), KERB)
  l(838, 1008); l(1041, 1109); l(1286, 1362); l(160, 278); r(2602, 2638); r(2664, 2701); r(2862, 2948); const corner = new THREE.Group(); corner.position.copy(c0).lerp(c1, 0.5); corner.rotation.y = Math.atan2(cn.x, cn.z); corner.updateMatrixWorld(); doorway(corner, 0, 0.02, 1, KERB); airy.push(soil(scene, shared.plateEye))
}
const leaves = scene.children.filter(m => m.customDepthMaterial), trodden = scene.children.filter(m => is(m, 'GROUND') && !is(m, 'KERB'))
planLight(scene, trodden)          // the last that can be done without an answer from the graphics chip
chip.look(true); await fetched
{ const thin = [...poles, ...airy]; for (const m of thin) m.visible = false; measureDepth(renderer, scene, folding.front()); people.dress(); for (const m of thin) m.visible = true }          // which the photo's own depth knows nothing of
{ // the main block is walls and a roof with nothing between; for shading the sky it counts as solid
  const s = new THREE.Shape([[L0, -FZ], [L1, -FZ], [FX, R0], [FX, R1], [L0, R1]].map(p => new THREE.Vector2(...p)))
  const block = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: footL, bevelEnabled: false }).rotateX(-Math.PI / 2)); block.updateMatrixWorld(); scene.add(block)
  const ground = []; scene.traverse(m => { if (m === road || m === sky || m === hills || poles.includes(m) || is(m, 'WALK') || is(m, 'CHIPPED') || is(m, 'KERB') || m.material?.transparent) ground.push(m) })
  meter = lightMeter(measureSky(renderer, scene, ground)); block.removeFromParent(); block.geometry.dispose()
}
settleLight(renderer, scene, trodden, [road], leaves); ready(scene); scene.add(dust)
const life = [buildFolk(scene, { doors, sunny: meter.sunny, groundAt, heard: (x, z) => ears.far('door', x, z, camera) }), buildSparrows(scene, { groundAt, heard: (x, z) => ears.far('flutter', x, z, camera) }), buildGust(scene)]
await renderer.compileAsync(scene, camera)          // there should be nothing left to make, see early.js; if there is, side by side and not one after another
emptyCanvases(); people.hide(); for (const m of poles) m.visible = false; reflectStreet(renderer, scene); for (const m of poles) m.visible = true; chip.done()          // (without the telegraph poles: bent by old glass, one looked like a figure with its arms out)

// ---- a visitor: the photo, a slow glide to standing height, then walking
const hands = buildHands(renderer.domElement), ears = buildEars(), TIP = 7
const hint = document.createElement('div')
hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Left thumb walks, right thumb looks' : 'WASD or arrows to walk, drag to look'
hint.style.cssText = 'position:fixed;left:0;right:0;bottom:max(7vh,calc(env(safe-area-inset-bottom,0px) + 14px));text-align:center;font:15px Georgia,serif;color:#fff;text-shadow:0 1px 5px rgba(0,0,0,.6);opacity:0;transition:opacity 1.2s;pointer-events:none'
document.body.append(hint)
const quiet = () => { hint.style.opacity = 0; setTimeout(() => hint.remove(), 1500) }
hands.onfirst = () => ears.start(); for (const what of ['pointerup', 'touchend']) addEventListener(what, () => ears.start())
{ // film: a light grain and a slight fall-off to the corners, the same over everything
  const grain = innerWidth < 600 || innerHeight < 600 ? 5 : 9      // a small screen is held close, and needs less
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256)
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() + Math.random() + Math.random() > 1.5 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * grain }
  g.putImageData(d, 0, 0)
  const film = document.createElement('div')
  film.style.cssText = `position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(20,14,24,0) 62%,rgba(20,14,24,.13) 100%),url(${c.toDataURL()});background-size:100% 100%,180px 180px`
  document.body.append(film)
}
// how far one bends one's knees here: under a hem that hangs lower than a hand's breadth over the eyes, from a step before it to a step behind it
const stoop = (x, z, tall) => {
  let low = 0
  for (const { from, to, y } of hems) {
    if (y > tall + 0.10) continue; const dx = to.x - from.x, dz = to.z - from.z, t = Math.max(0, Math.min(1, ((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz)))
    low = Math.max(low, (tall + 0.10 - y) * (1 - THREE.MathUtils.smoothstep(Math.hypot(x - from.x - dx * t, z - from.z - dz * t), 0.30, 0.95)))
  }
  return Math.min(low, 0.45)
}
const me = { yaw: -29, pitch: TIP, vx: 0, vz: 0, y: 1.65, paced: 0, glide: 0, seen: 0 }
const visit = dt => {
  const h = hands.read(); me.seen += dt
  if (mode === 'photo') {
    if (drifting?.isConnected) nearer = new DOMMatrix(getComputedStyle(drifting).transform).a; else if (nearer > 1) nearer += dt * 0.005          // at the pace index.html gave it, so that it never stops
    const go = me.seen > (window.eager ? 0.3 : 3.2) || hands.touched; if (go) me.glide = Math.min(1, me.glide + dt / (hands.touched ? 1.2 : 3)); const t = me.glide * me.glide * (3 - 2 * me.glide), fov = angle()
    photoCamera(camera, innerWidth / innerHeight, t, Math.tan(fov * Math.PI / 360), TIP); zoomed(1 + (nearer - 1) * (1 - t))
    me.yaw += h.turn; me.pitch = Math.max(-80, Math.min(80, me.pitch + h.tilt)); if (!go) return
    shared.framed.value = Math.max(0, 1 - t * (innerWidth / innerHeight > 1.4 ? 16 : 4))      // soft before the frame's edge comes into view, which in a wide window is at once
    // whoever looks round on the way does so: hardly at first, while it is still the photo, and wholly by the end, so that nothing jumps there
    if (me.yaw !== -29 || me.pitch !== TIP) { const w = (1 - (1 - t) ** 3) * (1 - shared.framed.value) * Math.PI / 180; camera.rotation.x += (me.pitch - TIP) * w; camera.rotation.y -= (me.yaw + 29) * w; camera.updateMatrixWorld() }
    if (me.glide === 1) { mode = 'free'; eye.x = eye.z = 0; plain(me.yaw, me.pitch); if (!me.walked) hint.style.opacity = 1; setTimeout(quiet, 15000) }
    return
  }
  if (!me.walked && (h.forward || h.side)) { me.walked = true; quiet() }          // they know how now
  me.yaw += h.turn; me.pitch = Math.max(-80, Math.min(80, me.pitch + h.tilt))
  const a = me.yaw * Math.PI / 180, pace = h.run ? 4.5 : 1.5; let gone = 0
  for (let n = Math.ceil(dt / 0.05), i = 0; i < n; i++) {          // a slow phone's long step is taken in short ones: nobody walks slower there, nor through a post
    const d = dt / n, ease = 1 - Math.exp(-d * 9)
    me.vx += ((Math.sin(a) * h.forward + Math.cos(a) * h.side) * pace - me.vx) * ease; me.vz += ((-Math.cos(a) * h.forward + Math.sin(a) * h.side) * pace - me.vz) * ease
    const x = eye.x, z = eye.z; step(me.vx * d, me.vz * d); me.yaw = along(me.yaw, me.vx, me.vz, x, z, h.forward > 0.5 && !h.turn, d); gone += Math.hypot(eye.x - x, eye.z - z)
  }
  const stride = h.run ? 1.15 : 0.74, was = Math.floor(me.paced / stride); me.paced += gone
  if (gone > 0.0005 && Math.floor(me.paced / stride) !== was) ears.step(Math.min(Math.abs(eye.x + 8.8) - 5.8, Math.abs(eye.z + 24.6) - 6.1) > 4.7 || (eye.z > -16 && eye.z < 25 && eye.x > -13) ? 'gravel' : groundAt(eye.x, eye.z) > 0 ? 'walk' : 'road', h.run)
  { const tall = groundAt(eye.x, eye.z) + 1.65; me.y += (tall - stoop(eye.x, eye.z, tall) - me.y) * (1 - Math.exp(-dt * 14)) }
  const moving = Math.min(1, gone / Math.max(dt, 0.001) / 1.5)
  camera.position.set(eye.x, me.y + Math.abs(Math.sin(me.paced / stride * Math.PI)) * 0.016 * moving - 0.008 * moving, eye.z)
  camera.rotation.set(me.pitch * Math.PI / 180, -a, 0, 'YXZ')
}
const drag = /[?&]slow=\d/.test(location.search) ? (await import('./slow.js')).slowPhone(renderer) : null          // a slow phone to try the next lines on; nothing at all for a visitor
const paintOnce = () => { see(camera, camera.position, true); lookFrom(camera.position); renderer.render(scene, camera); drag?.chip() }
// a phone that can't keep 60 pictures a second gets coarser ones instead of slower ones. How coarse is not guessed: a picture is timed, the graphics chip
// waited for, and the sharpness set at once to what fits into HOLD milliseconds. Never below 0.8
const HOLD = 12, LEAST = 0.8, most = renderer.getPixelRatio(), pacing = { sharp: most, frames: 0, late: 0, began: 0, calm: 0, rough: 0, wait: 6, rose: -1e9, deaf: 0, hush: 20000, cost: 0 }
const gl = renderer.getContext(), drop = new Uint8Array(4), settled = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, drop)
const timed = n => { settled(); const t = performance.now(); for (let i = 0; i < n; i++) paintOnce(); settled(); return (performance.now() - t) / n }
const sharpen = to => { pacing.sharp = to; pacing.calm = 0; renderer.setPixelRatio(to); size() }
// what a picture of t milliseconds should be drawn at. A fifth of its time goes into shapes, whatever its size; the rest is by the pixel
const fitting = t => Math.max(LEAST, Math.min(most, Math.floor(pacing.sharp * Math.sqrt(Math.max(HOLD - t * 0.2, 1) / (t * 0.8)) * 20) / 20))
const pace = (now, took) => {
  const p = pacing; if (!window.world.ready || took > 250) { p.frames = p.late = 0; p.began = now; return }       // the page was asleep, or has just begun
  p.frames++; if (took > 20) p.late++
  if (now - p.began < 1500) return
  const slow = p.late / p.frames; p.frames = p.late = 0; p.began = now; p.calm = slow < 0.06 ? p.calm + 1.5 : 0; p.rough = slow > 0.03 ? p.rough + 1 : 0
  if (slow > 0.5 && p.sharp > LEAST && now > p.deaf) {
    // late, but is it the drawing? A phone saving its battery shows a steady 30, however quick the pictures are, and coarser ones would gain nothing
    p.cost = timed(2); const to = fitting(p.cost); if (p.cost < HOLD || to >= p.sharp) { p.deaf = now + p.hush; p.hush = Math.min(240000, p.hush * 2); return }
    if (now - p.rose < 8000) p.wait = Math.min(240, p.wait * 2); sharpen(to)          // a step up that proved too much is not tried again for twice as long, so it can never swing to and fro
  } else if (p.rough > 2 && p.sharp > LEAST && p.cost > HOLD * 0.6) {
    // two or three late in every second, and that for five seconds: it all but fits. A small step down, and a minute or more before the next one up
    p.rough = 0; p.wait = Math.min(240, Math.max(60, p.wait * 2)); sharpen(Math.max(LEAST, Math.round(p.sharp * 20 - 2) / 20))
  } else if (p.sharp < most && p.calm >= p.wait) {
    p.cost = timed(2); p.calm = 0; const to = Math.min(fitting(p.cost), p.sharp + 0.25); if (to > p.sharp) { p.rose = now; sharpen(to) } else p.wait = Math.min(240, p.wait * 2)          // (timing is a small hitch itself: no asking every few seconds where nothing is to be had)
  }
}
{ // before anything is shown: a few pictures nobody sees, looking up the street where there is most to draw, and the sharpness this device can hold there
  const at = (x, y, z, yaw, pitch) => { camera.fov = angle(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.position.set(x, y, z); camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, 0, 'YXZ') }
  shared.framed.value = 0; at(-9, 1.65, -38, -35, -6); timed(1); pacing.cost = timed(3) * 1.1; if (pacing.cost > HOLD) sharpen(fitting(pacing.cost)); shared.framed.value = 1; size()          // (the shadows close by aren't there yet: a tenth more)
}
const fine = { x: 1e9, z: 0 }          // where the fine picture of the shadows was last taken
const lens = { want: 1, looked: 0 }
const expose = (now, dt) => {
  if (mode === 'photo') { lens.want = renderer.toneMappingExposure = 1; return }
  if (still || now - lens.looked > 200) { lens.looked = now; lens.want = meter(camera) }
  const e = renderer.toneMappingExposure, next = still ? lens.want : e + (lens.want - e) * (1 - Math.exp(-dt / (lens.want > e ? 0.75 : 0.45)))          // eyes open slower than they close
  renderer.toneMappingExposure = Math.abs(next - lens.want) < 0.002 ? lens.want : next
}
if (window.back?.x !== undefined) {          // back again: where they stood, looking the way they looked, and nothing to be told
  const { x, z, yaw, pitch } = window.back; mode = 'free'; shared.framed.value = 0; nearer = 1; eye.x = x; eye.z = z; Object.assign(me, { yaw, pitch, walked: true, y: groundAt(x, z) + 1.65 }); quiet(); plain(yaw, pitch); camera.position.set(x, me.y, z); camera.updateMatrixWorld(); lens.want = renderer.toneMappingExposure = meter(camera)
}
if (!document.hidden) forget()
let before = 0, thinned = false, usual = 16
renderer.setAnimationLoop(now => {
  // (one long picture among quick ones is a hiccup, and nobody should be thrown forward by it; where all are long, they are as long as they are)
  const took = now - before, dt = Math.min(0.05, took / 1000), stretch = Math.min(took, Math.max(50, usual * 1.5), 250) / 1000; before = now; usual += (Math.min(took, 250) - usual) * 0.15
  if (drag) { drag.script(); drag.tell(now, pacing) }
  if (!still || drag) pace(now, took)
  if (!still) visit(stretch)
  expose(now, dt)
  if (Math.hypot(camera.position.x - fine.x, camera.position.z - fine.z) > 6) { fine.x = Math.round(camera.position.x); fine.z = Math.round(camera.position.z); closeShade(renderer, scene, fine.x, fine.z, [road], leaves) }
  if (window.world.ready && !thinned) thinned = thinSome(still ? 1e4 : mode === 'photo' ? 7 : 3)
  shared.time.value = now / 1000 + later.by; people.look(camera, dt, still); for (const l of life) l.look(camera, dt, mode !== 'photo' || me.glide > 0.1,renderer.domElement.height);          // (they come while the visitor steps out of the picture)
 dust.visible = mode !== 'photo'; dust.material.uniforms.tall.value = renderer.domElement.height
  sky.position.copy(camera.position); sky.material.uniforms.time.value = now / 1000
  paintOnce(); if (still) answer(renderer, camera)
  if (!window.world.ready) { renderer.domElement.style.visibility = 'visible'; if (!still && cover) requestAnimationFrame(() => {
    // for whoever is waiting to go in the photo is gone in a moment
    if (window.eager) cover.style.transitionDuration = '.35s'; cover.style.opacity = 0; setTimeout(uncover, 1300)
    const line = document.querySelector('.wait'); if (line) { line.style.opacity = getComputedStyle(line).opacity; line.style.animation = 'none'; void line.offsetWidth; line.style.opacity = 0 }
  }) }
  window.world.ready = true
})
