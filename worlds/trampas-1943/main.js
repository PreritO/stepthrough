// Las Trampas, January 1943: builds the church, opens on the photo, and lets one walk.
import * as THREE from 'three'
import { P, REAR, STEPS, leftWall, rightWall, lerp, soft, toPhoto } from './measure.js'
import { Stock, newId } from './shape.js'
import { makeGrit, makeMask, makePlaster, meshOf, shared, swatchAt, wear } from './plate.js'
import { buildAir } from './air.js'
import { letGo, lightAt, lightRoom, relight } from './light.js'
import { buildShell } from './shell.js'
import { buildThings } from './things.js'
import { buildRear } from './rear.js'
import { buildEars, buildHands } from './hands.js'
import { comeBack, forget } from './back.js'

const DEBUG = 0        // 1: every thing in its own grey; 2: what the photo doesn't give is pink
const began = performance.now(), nap = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0) })
const canvas = document.createElement('canvas'); document.body.prepend(canvas)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x0a0705, 1); renderer.info.autoReset = false
const most = Math.min(2, devicePixelRatio || 1); let sharp = most
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60), scene = new THREE.Scene(); camera.rotation.order = 'YXZ'; scene.matrixWorldAutoUpdate = false

// ---- looking
const ratio = P.w / P.h, tall = () => Math.tan((innerWidth < innerHeight ? 70 : innerHeight < 500 ? 46 : 57) * Math.PI / 360), CROP = 0.56          // (index.html lays the photo the same way)
function aim(t, x, y, z, yaw, pitch) {          // t: 0 the photo's own view, 1 an ordinary eye
  const a = innerWidth / innerHeight, n = camera.near, w = a >= ratio ? P.w : P.h * a, h = a >= ratio ? P.w / a : P.h, x0 = (P.w - w) * CROP, y0 = (P.h - h) * 0.5, k = n / P.f, T = tall() * n
  camera.position.set(x, y, z); camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, -P.roll * (1 - t)); camera.updateMatrixWorld()
  camera.projectionMatrix.makePerspective(lerp((x0 - P.cx) * k, -T * a, t), lerp((x0 + w - P.cx) * k, T * a, t), lerp((P.hy - y0) * k, T, t), lerp((P.hy - y0 - h) * k, -T, t), n, camera.far); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
const size = () => { renderer.setPixelRatio(sharp); renderer.setSize(innerWidth, innerHeight, false); air?.size(innerHeight * sharp) }; let air

// ---- building
const photo = window.firstPhoto ?? await (async () => { const i = new Image(); i.src = 'reference.jpg'; await i.decode(); return i })()
makeGrit(); const plaster = makePlaster(); await nap()
const S = new Stock(), shell = buildShell(S), { lamps } = shell; await nap(); buildThings(S, photo); await nap(); const rear = buildRear(S, shell); await plaster; await nap(); if (newId() > 255) console.warn('more things than the mask can tell apart')
const texture = new THREE.Texture(photo); texture.flipY = false; texture.colorSpace = THREE.SRGBColorSpace; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); texture.generateMipmaps = true; texture.needsUpdate = true; shared.photo.value = texture
const geometry = meshOf(S), material = wear(), church = new THREE.Mesh(geometry, material); church.frustumCulled = false; scene.add(church); scene.updateMatrixWorld()
const sw = Array.from({ length: 64 }, (_, i) => { const s = swatchAt(i); return s ? [new THREE.Vector4(...s.o, ...s.u), new THREE.Vector4(...s.v, ...s.e)] : [new THREE.Vector4(), new THREE.Vector4()] }).flat(); shared.sw.value = sw
const eye = new THREE.PerspectiveCamera(); eye.near = 0.5; eye.far = 40; eye.position.set(0, P.eye, 0); eye.rotation.z = -P.roll; { const k = 0.5 / P.f; eye.projectionMatrix.makePerspective(-P.cx * k, (P.w - P.cx) * k, P.hy * k, (P.hy - P.h) * k, 0.5, 40); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.updateMatrixWorld() }
const mask = makeMask(renderer, scene, eye); await nap()
await lightRoom(photo, mask, [...lamps, ...rear.lamps], rear.boxes, { report: DEBUG > 0, nap }); relight(S, geometry); letGo(); await nap()
// what shining things mirror: the room, drawn once from beside the stove
{ const cube = new THREE.WebGLCubeRenderTarget(128, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), round = new THREE.CubeCamera(0.3, 40, cube); round.position.set(1.0, 1.5, -11.6); round.updateMatrixWorld(true); shared.stray.value = 1; round.update(renderer, scene); shared.room.value = cube.texture }
shared.plain.value = DEBUG; air = buildAir(scene)

// ---- walking
const EYE = 1.65, spot = { x: 0, z: 0, yaw: 0, pitch: 0, y: 0 }; let mode = 'photo', glide = 0, bob = 0, swayed = 0
const solids = [[-3.7, -2.705, 7.81, 9.41], [2.5, 3.3, 8.18, 9.91], [2.13, 3.3, 6.5, 8.0], [-3.7, -3.3, 10.0, 13.8], [2.95, 3.5, 12.35, 16.0], [1.76, 2.38, 12.2, 12.8], [2.32, 2.86, 11.62, 11.95, 0.3], [2.95, 3.5, 15.9, 16.6], [-4.3, -0.92, 16.6, 21, 0.5, 0.42], [0.69, 4.0, 16.6, 21, 0.5, 0.42], [-1, 1, 18.66, 21, 0.45], ...rear.solids]          // x, x, d, d, how far one keeps from it, and sideways
const gapAt = (x, d) => { let g = Math.min(x - leftWall(d, 1.2) - 0.85, rightWall(d, 1.2) - 0.85 - x, d + REAR - 0.88); for (const [x0, x1, d0, d1, m = 0.48, side = m] of solids) g = Math.min(g, Math.max((x0 - x) / side, (x - x1) / side, (d0 - d) / m, (d - d1) / m) * m - m); return g }
const groundAt = (x, d) => { let y = 0; if (Math.abs(x) < 1.2) for (const [at, h] of STEPS) { const t = Math.min(1, Math.max(0, (d - at + 0.20) / 0.26)); y = Math.max(y, lerp(y, h, soft(t))) } return y }
const step = (dx, dz) => { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04)); for (let i = 0; i < n; i++) { const a = dx / n, b = dz / n, here = gapAt(spot.x, -spot.z), ok = (x, z) => { const g = gapAt(x, -z); return g >= 0 || g > here + 1e-6 }; if (ok(spot.x + a, spot.z + b)) { spot.x += a; spot.z += b } else { const e = 0.02, gx = gapAt(spot.x + e, -spot.z) - gapAt(spot.x - e, -spot.z), gz = gapAt(spot.x, -spot.z - e) - gapAt(spot.x, -spot.z + e), l = Math.hypot(gx, gz) || 1, nx = gx / l, nz = gz / l, k = a * nx + b * nz, sx = a - nx * k, sz = b - nz * k; if (ok(spot.x + sx, spot.z + sz)) { spot.x += sx; spot.z += sz } else if (ok(spot.x + a, spot.z)) spot.x += a; else if (ok(spot.x, spot.z + b)) spot.z += b } } }
let pressed = 0
const move = (f, s, run, dt) => {          // steps, and pushing on into a wall turns the view gently along it
  const pace = run ? 2.5 : 1.2, a = spot.yaw * Math.PI / 180, vx = (Math.sin(a) * f + Math.cos(a) * s) * pace, vz = (-Math.cos(a) * f + Math.sin(a) * s) * pace, x = spot.x, z = spot.z; step(vx * dt, vz * dt); const went = Math.hypot(spot.x - x, spot.z - z), want = Math.hypot(vx, vz) * dt
  if (f > 0.5 && want > 0 && went < want * 0.8) { pressed += dt; if (pressed > 0.6) { const l = went > 1e-5 ? Math.atan2(spot.x - x, -(spot.z - z)) : a + (Math.sin(a * 2) > 0 ? 0.6 : -0.6), turn = Math.atan2(Math.sin(l - a), Math.cos(l - a)); if (Math.abs(turn) > 0.25 && Math.abs(turn) < 1.5) spot.yaw += Math.sign(turn) * 34 * dt * Math.min(1, Math.abs(turn)) } } else pressed = 0
  return went
}
const hands = buildHands(canvas), ears = buildEars(); hands.onfirst = () => ears.start(); for (const w of ['pointerup', 'touchend', 'keydown']) addEventListener(w, () => ears.start(), { passive: true })

// ---- one picture
const place = (t = 1) => aim(t, spot.x, spot.y + lerp(P.eye, EYE, t) + bob, spot.z, spot.yaw, spot.pitch)
const paint = () => { shared.stray.value = Math.min(1, Math.hypot(camera.position.x, camera.position.y - P.eye, camera.position.z) / 0.3 + (mode === 'photo' ? 0 : 0.15)); shared.time.value = performance.now() / 1000 % 3600; renderer.info.reset(); renderer.render(scene, camera) }
// eyes open wider where it is darker than in the photo: by the light that comes from where one looks
const ahead = (x, y, z, yaw, pitch) => { const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180, l = lightAt([x, y, z], [Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)]); return l[0] * 0.3 + l[1] * 0.6 + l[2] * 0.1 }, usual = ahead(0, P.eye, 0, 0, 0)
const wide = (x, y, z, yaw, pitch) => Math.min(2.1, Math.max(1, Math.pow(usual / Math.max(1e-4, ahead(x, y, z, yaw, pitch)), 0.55)))
let last = performance.now(), slow = 0, quick = 0, stride = 0, waited = 0
const pace = took => { if (document.hidden || took > 200) return; if (took > 19.5) { slow++; quick = 0 } else { slow = Math.max(0, slow - 0.34); quick++ } if (slow > 24 && sharp > 1) { sharp = Math.max(1, sharp - 0.15); slow = 0; quick = 0; size() } else if (quick > 1500 && sharp < most) { sharp = Math.min(most, sharp + 0.1); quick = 0; size() } }
function frame(now) {
  requestAnimationFrame(frame); const took = now - last, dt = Math.min(0.1, took / 1000); last = now
  if (mode === 'photo' || mode === 'hold') { if (mode === 'photo' && window.world.ready && !held) { waited += dt; if (waited > 1.8 || window.eager || hands.touched) { mode = 'glide'; glide = 0 } } if (mode === 'photo') aim(0, 0, P.eye, 0, 0, 0); paint(); return }
  if (mode === 'glide') { glide = Math.min(1, glide + dt / 2.6); if (glide === 1) mode = 'walk' }
  const h = hands.read(); spot.yaw += h.turn; spot.pitch = Math.max(-78, Math.min(78, spot.pitch + h.tilt)); const f = h.forward, s = h.side, k = Math.min(1, Math.hypot(f, s)); let went = 0
  if (k > 0.05 && glide > 0.35) { went = move(f, s, h.run, dt); stride += went; const long = h.run ? 0.95 : 0.66; if (stride > long) { stride = 0; ears.step(spot, h.run) } }
  swayed += ((went > 0.001 ? 1 : 0) - swayed) * Math.min(1, dt * 6); bob = 0.010 * swayed * Math.cos(stride / 0.66 * Math.PI * 2); spot.y += (groundAt(spot.x, -spot.z) - spot.y) * Math.min(1, dt * 9)
  const w = wide(spot.x, spot.y + EYE, spot.z, spot.yaw, spot.pitch); shared.open.value += (1 + (w - 1) * soft(glide) - shared.open.value) * Math.min(1, dt * 1.3)
  place(soft(glide)); paint(); pace(took)
}
let held = false; const clear = () => { for (const e of document.querySelectorAll('.photo, .wait')) e.remove() }
window.world = {
  ready: false, photoView() { clear(); held = true; mode = 'photo'; shared.open.value = 1; Object.assign(spot, { x: 0, z: 0, yaw: 0, pitch: 0, y: 0 }) },
  setView(x, y, z, yaw, pitch) { if (x !== x) return this.photoView(); clear(); held = true; mode = 'hold'; shared.open.value = wide(x, y, z, yaw, pitch); aim(1, x, y, z, yaw, pitch) },
  standAt(x, z, yaw) { shared.open.value = wide(x, 1.65, z, yaw, 0); held = true; mode = 'walk'; glide = 1; Object.assign(spot, { x, z, yaw, pitch: 0, y: groundAt(x, -z) }) },
  walk(f, s, seconds) { mode = 'walk'; glide = 1; const from = performance.now(); let at = from; return new Promise(done => { const go = () => { const t = performance.now(), dt = Math.min(0.05, (t - at) / 1000); at = t; stride += move(f, s, false, dt); t - from < seconds * 1000 ? setTimeout(go, 8) : done() }; go() }) },
  where: () => ({ x: +spot.x.toFixed(2), y: +(spot.y + EYE).toFixed(2), z: +spot.z.toFixed(2), ground: +spot.y.toFixed(2), yaw: +spot.yaw.toFixed(1) }), stats: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, built: Math.round(built) })
}
size(); addEventListener('resize', () => { size(); if (mode === 'hold') camera.updateMatrixWorld() })
const back = window.back; if (back?.x !== undefined) { Object.assign(spot, { x: back.x, z: back.z, yaw: back.yaw, pitch: back.pitch, y: groundAt(back.x, -back.z) }); mode = 'walk'; glide = 1; shared.open.value = wide(back.x, EYE, back.z, back.yaw, back.pitch); place(1); forget() } else aim(0, 0, P.eye, 0, 0, 0)
paint(); renderer.getContext().finish(); const built = performance.now() - began
comeBack(canvas, { here: () => mode === 'photo' ? {} : { x: spot.x, z: spot.z, yaw: spot.yaw, pitch: spot.pitch }, paint, sleep: () => { ears.sleep(); hands.release() }, wake: () => { ears.wake(); last = performance.now() } })
requestAnimationFrame(t => { last = t; frame(t) }); requestAnimationFrame(() => requestAnimationFrame(() => { window.world.ready = true; for (const e of document.querySelectorAll('.photo, .wait')) { e.style.opacity = 0; setTimeout(() => e.remove(), 1300) } }))
