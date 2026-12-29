// Rue de Valence, June 1922: builds the yard, opens on the photo, and lets one walk.
import * as THREE from 'three'
import { P, clamp, lerp, soft } from './measure.js'
import { Stock, newId } from './shape.js'
import { blocks, makeMask, meshOf, shared, wear } from './plate.js'
import { takePhoto } from './stuff.js'
import { light, lightKept, openness } from './light.js'
import { buildYard } from './yard.js'
import { buildThings } from './things.js'
import { buildRear } from './rear.js'
import { buildSky } from './air.js'
import { closeOff, floorAt, isUp, room } from './walk.js'
import { buildEars, buildHands } from './hands.js'
import { comeBack, forget } from './back.js'

const REPORT = 0       // 1: says at the start what it reckoned
const began = performance.now(), nap = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0) })
const times = {}, mark = what => { times[what] = Math.round(performance.now()) }; mark('scripts')          // for the visits' log: when each part was done
const canvas = document.createElement('canvas'); document.body.prepend(canvas)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor(0x0a0705, 1); renderer.info.autoReset = false
const most = Math.min(2, devicePixelRatio || 1); let sharp = most
const camera = new THREE.PerspectiveCamera(50, 1, 0.06, 260), scene = new THREE.Scene(); camera.rotation.order = 'YXZ'; scene.matrixWorldAutoUpdate = false

// ---- looking
const ratio = P.w / P.h, tall = () => Math.tan((innerWidth < innerHeight ? 70 : innerHeight < 500 ? 46 : 57) * Math.PI / 360), CROP = 0.70          // (index.html lays the photo the same way)
function frustum(x0, y0, w, h, T, t) {          // t: 0 the photo's own view of that piece of it, 1 an ordinary eye
  const a = innerWidth / innerHeight, n = camera.near, k = n / P.f; T *= n
  camera.projectionMatrix.makePerspective(lerp((x0 - P.cx) * k, -T * a, t), lerp((x0 + w - P.cx) * k, T * a, t), lerp((P.hy - y0) * k, T, t), lerp((P.hy - y0 - h) * k, -T, t), n, camera.far); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
function aim(t, x, y, z, yaw, pitch) {
  const a = innerWidth / innerHeight, w = a >= ratio ? P.w : P.h * a, h = a >= ratio ? P.w / a : P.h
  camera.position.set(x, y, z); camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, -P.roll * (1 - t)); camera.updateMatrixWorld(); frustum((P.w - w) * CROP, (P.h - h) * 0.5, w, h, tall(), t)
}
const size = () => { shared.dots.value = innerHeight * sharp / 720 * 0.543 / tall(); renderer.setPixelRatio(sharp); renderer.setSize(innerWidth, innerHeight, false) }

// ---- building
const image = window.firstPhoto ?? await (async () => { const i = new Image(); i.src = 'reference.jpg'; await i.decode(); return i })()
const photo = takePhoto(image); renderer.initTexture(shared.photo.value); photo.done(); await nap(); mark('photo')
const S = new Stock(), yard = buildYard(S); await nap(); buildThings(S); await nap(); buildRear(S, yard); closeOff(); await nap(); mark('shapes'); if (newId() > 255) console.warn('more things than the mask can tell apart: ' + newId())
const geometry = meshOf(S), material = wear(), all = new THREE.Mesh(geometry, material); all.frustumCulled = false; scene.add(all); scene.updateMatrixWorld()
const eye = new THREE.PerspectiveCamera(); eye.near = 0.8; eye.far = 120; eye.position.set(0, P.eye, 0); eye.rotation.z = -P.roll; { const k = eye.near / P.f; eye.projectionMatrix.makePerspective(-P.cx * k, (P.w - P.cx) * k, P.hy * k, (P.hy - P.h) * k, eye.near, eye.far); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.updateMatrixWorld() }
const mask = makeMask(renderer, scene, eye); await nap(); mark('mask')
const early = await lightKept(S, geometry), baked = early ? null : await light(renderer, S, geometry, photo, mask(), nap, REPORT); mark('light'); photo.half = null; await nap(); scene.remove(all); geometry.dispose(); scene.add(...blocks(geometry, material)); await nap(); buildSky(scene); scene.updateMatrixWorld()

// ---- walking
const EYE = 1.65, spot = { x: 0, z: 0, yaw: 0, pitch: 0, y: 0 }; let mode = 'photo', glide = 0, bob = 0, swayed = 0, pressed = 0, debug = null
const upNow = () => isUp(spot.x, spot.z, spot.y), gap = (x, z) => room(x, z, upNow())
const step = (dx, dz) => { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04)); for (let i = 0; i < n; i++) { const a = dx / n, b = dz / n, here = gap(spot.x, spot.z), ok = (x, z) => { const g = gap(x, z); return g >= 0 || g > here + 1e-6 }; if (ok(spot.x + a, spot.z + b)) { spot.x += a; spot.z += b } else { const e = 0.02, gx = gap(spot.x + e, spot.z) - gap(spot.x - e, spot.z), gz = gap(spot.x, spot.z + e) - gap(spot.x, spot.z - e), l = Math.hypot(gx, gz) || 1, nx = gx / l, nz = gz / l, k = a * nx + b * nz, sx = a - nx * k, sz = b - nz * k; if (ok(spot.x + sx, spot.z + sz)) { spot.x += sx; spot.z += sz } else if (ok(spot.x + a, spot.z)) spot.x += a; else if (ok(spot.x, spot.z + b)) spot.z += b } } }
const move = (f, s, run, dt) => {          // steps, and pushing on into a wall turns the view gently along it
  const up = upNow(), covered = under() > 0.6, pace = up ? 0.95 : run ? (covered ? 2.5 : 4.5) : covered ? 1.2 : 1.5, a = spot.yaw * Math.PI / 180, vx = (Math.sin(a) * f + Math.cos(a) * s) * pace, vz = (-Math.cos(a) * f + Math.sin(a) * s) * pace, x = spot.x, z = spot.z; step(vx * dt, vz * dt); const went = Math.hypot(spot.x - x, spot.z - z), want = Math.hypot(vx, vz) * dt
  if (f > 0.5 && want > 0 && went < want * 0.8) { pressed += dt; if (pressed > 0.6) { const l = went > 1e-5 ? Math.atan2(spot.x - x, -(spot.z - z)) : a + (Math.sin(a * 2) > 0 ? 0.6 : -0.6), turn = Math.atan2(Math.sin(l - a), Math.cos(l - a)); if (Math.abs(turn) > 0.25 && Math.abs(turn) < 1.5) spot.yaw += Math.sign(turn) * 34 * dt * Math.min(1, Math.abs(turn)) } } else pressed = 0
  spot.y += (floorAt(spot.x, spot.z, upNow()) - spot.y) * Math.min(1, dt * 11); return went
}
const under = () => clamp(1 - openness(spot.x, spot.y + 1.4, spot.z) / 0.22)
const hands = buildHands(canvas), ears = buildEars(); hands.onfirst = () => ears.start(); for (const w of ['pointerup', 'touchend', 'keydown']) addEventListener(w, () => ears.start(), { passive: true })

// ---- one picture
const place = (t = 1) => aim(t, spot.x, spot.y + lerp(P.eye, EYE, t) + bob, spot.z, spot.yaw, spot.pitch)
const paint = () => { shared.stray.value = debug?.stray ?? Math.min(1, Math.hypot(camera.position.x, camera.position.y - P.eye, camera.position.z) / 0.3 + (mode === 'photo' ? 0 : 0.15)); shared.plain.value = debug?.plain ?? 0; shared.time.value = performance.now() / 1000 % 3600; renderer.info.reset(); renderer.render(scene, camera) }
// eyes open wider where it is dark: by the sky that reaches a few points ahead of one
const ahead = (x, y, z, yaw) => { const a = yaw * Math.PI / 180; let s = 0; for (const [d, w] of [[0.3, 0.45], [2, 0.35], [4, 0.2]]) s += w * openness(x + Math.sin(a) * d, y, z - Math.cos(a) * d); return s }
const wide = (x, y, z, yaw) => lerp(2.05, 1, clamp(ahead(x, y, z, yaw) / 0.38))
let last = performance.now(), slow = 0, quick = 0, stride = 0, waited = 0
const pace = took => { if (document.hidden || took > 200) return; if (took > 19.5) { slow++; quick = 0 } else { slow = Math.max(0, slow - 0.34); quick++ } if (slow > 24 && sharp > 1) { sharp = Math.max(1, sharp - 0.15); slow = 0; quick = 0; size() } else if (quick > 1500 && sharp < most) { sharp = Math.min(most, sharp + 0.1); quick = 0; size() } }
function frame(now) {
  requestAnimationFrame(frame); const took = now - last, dt = Math.min(0.1, took / 1000); last = now
  if (mode === 'photo' || mode === 'hold') { if (mode === 'photo' && window.world.ready && !held) { waited += dt; if (waited > 1.8 || window.eager || hands.touched) { mode = 'glide'; glide = 0 } } if (mode === 'photo') aim(0, 0, P.eye, 0, 0, 0); paint(); return }
  if (mode === 'glide') { glide = Math.min(1, glide + dt / 2.6); if (glide === 1) mode = 'walk' }
  const h = hands.read(); spot.yaw += h.turn; spot.pitch = clamp(spot.pitch + h.tilt, -80, 80); const f = h.forward, s = h.side, k = Math.min(1, Math.hypot(f, s)); let went = 0
  if (k > 0.05 && glide > 0.35) { went = move(f, s, h.run, dt); stride += went; const long = h.run ? 1.05 : 0.7; if (stride > long) { stride = 0; ears.step(upNow(), h.run) } } else spot.y += (floorAt(spot.x, spot.z, upNow()) - spot.y) * Math.min(1, dt * 11)
  swayed += ((went > 0.001 ? 1 : 0) - swayed) * Math.min(1, dt * 6); bob = 0.011 * swayed * Math.cos(stride / 0.7 * Math.PI * 2)
  const w = wide(spot.x, spot.y + 1.2, spot.z, spot.yaw); shared.open.value += (1 + (w - 1) * soft(glide) - shared.open.value) * Math.min(1, dt * 1.3); ears.under(under())
  place(soft(glide)); paint(); pace(took)
}
let held = false; const clear = () => { for (const e of document.querySelectorAll('.photo, .wait')) e.remove() }
window.world = {
  ready: false, times, baked, early, photoView() { clear(); held = true; mode = 'photo'; shared.open.value = 1; Object.assign(spot, { x: 0, z: 0, yaw: 0, pitch: 0, y: 0 }) },
  // a sixth number is for checking: 1 every thing in its own colour, 2 what the photo doesn't give is purple, 3 the worked-out tones alone; 20 to 25: x, y, z are a photo pixel and
  // an enlargement, seen from the photo's place: 20 the photo with the things over it, 21 to 23 as above, 25 the world as it is there without the photo's help
  setView(x, y, z, yaw, pitch, how = 0) {
    if (x !== x) return this.photoView(); clear(); held = true; mode = 'hold'; debug = how ? { plain: how >= 20 ? how === 20 ? 4 : how === 25 ? 0 : how - 20 : how, stray: how >= 20 ? 1 : undefined } : null
    if (how >= 20) { shared.open.value = 1; camera.position.set(0, P.eye, 0); camera.rotation.set(0, 0, -P.roll); camera.updateMatrixWorld(); const w = innerWidth / z, h = innerHeight / z; frustum(x - w / 2, y - h / 2, w, h, 1, 0); return }
    shared.open.value = wide(x, y - 0.4, z, yaw); aim(1, x, y, z, yaw, pitch)
  },
  standAt(x, z, yaw) { debug = null; shared.open.value = wide(x, 1.2, z, yaw); held = true; mode = 'walk'; glide = 1; Object.assign(spot, { x, z, yaw, pitch: 0, y: 0 }); spot.y = floorAt(x, z, false) },
  walk(f, s, seconds) { mode = 'walk'; glide = 1; const from = performance.now(); let at = from; return new Promise(done => { const go = () => { const t = performance.now(), dt = Math.min(0.05, (t - at) / 1000); at = t; stride += move(f, s, false, dt); t - from < seconds * 1000 ? setTimeout(go, 8) : done() }; go() }) },
  where: () => ({ x: +spot.x.toFixed(2), y: +(spot.y + EYE).toFixed(2), z: +spot.z.toFixed(2), ground: +spot.y.toFixed(2), yaw: +spot.yaw.toFixed(1) }), stats: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, built: Math.round(built) })
}
size(); addEventListener('resize', () => { size() })
const back = window.back; if (back?.x !== undefined) { Object.assign(spot, { x: back.x, z: back.z, yaw: back.yaw, pitch: back.pitch, y: back.y ?? 0 }); mode = 'walk'; glide = 1; shared.open.value = wide(back.x, spot.y + 1.2, back.z, back.yaw); place(1); forget() } else aim(0, 0, P.eye, 0, 0, 0)
paint(); renderer.getContext().finish(); mark('first picture'); const built = performance.now() - began
comeBack(canvas, { here: () => mode === 'photo' ? {} : { x: spot.x, z: spot.z, y: spot.y, yaw: spot.yaw, pitch: spot.pitch }, paint, sleep: () => { ears.sleep(); hands.release() }, wake: () => { ears.wake(); last = performance.now() } })
requestAnimationFrame(t => { last = t; frame(t) }); requestAnimationFrame(() => requestAnimationFrame(() => { window.world.ready = true; for (const e of document.querySelectorAll('.photo, .wait')) { e.style.opacity = 0; setTimeout(() => e.remove(), 1300) } }))
