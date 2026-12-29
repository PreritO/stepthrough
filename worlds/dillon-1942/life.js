// What moves by itself: dust hanging in the sun, and the wires. Cloth stirs in plate.js, clouds drift in town.js.
import * as THREE from 'three'
import { clippings, shared } from './plate.js'
import { MEN } from './signs.js'
import { SUN } from './measure.js'

// motes in a box 12 m wide that travels with the walker; each keeps its place in the world and wraps round at the sides
export function buildDust(scene) {
  const many = 420, at = new Float32Array(many * 3); for (let i = 0; i < at.length; i++) at[i] = Math.random() * 12
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3))
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { time: shared.time, tall: { value: 800 }, sun: { value: SUN } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float time, tall; uniform vec3 sun; varying float glow;
      void main() {
        vec3 p = position + vec3(time * 0.11, 0.0, time * 0.05) + 0.22 * sin(time * vec3(0.23, 0.31, 0.19) + position.zxy * 3.0);
        p = mod(p - cameraPosition, 12.0) - 6.0; vec4 v = viewMatrix * vec4(p + cameraPosition, 1.0); gl_Position = projectionMatrix * v;
        float far = length(p); vec3 way = p / max(far, 0.01);
        // dust lights up when you look towards the sun through it
        glow = (0.05 + 0.5 * pow(max(dot(way, sun), 0.0), 3.0)) * smoothstep(0.5, 1.4, far) * smoothstep(6.0, 3.0, far) * (0.6 + 0.4 * sin(time * 1.7 + position.x * 40.0)) * smoothstep(0.05, 0.4, p.y + cameraPosition.y);
        gl_PointSize = max(1.5, tall * 0.0042 / max(-v.z, 0.1));
      }`,
    fragmentShader: `varying float glow; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * glow * smoothstep(1.0, 0.2, d), 1.0); }`
  }))
  dust.frustumCulled = false; dust.renderOrder = 5; scene.add(dust); return dust
}

// ---- a few people a long way off. They are the three men of the photo, cut out of it pixel by pixel, in other coats and hats. A flat figure bears no
// looking at from near by: whoever comes within some thirty metres sees them go in at the nearest door
const WIDE = 128, HIGH = 256, FOOT = 252, PER = 240          // a cell of their picture; where the soles are in it, and how many pixels a man is tall
// man: whose pixels. mid: the photo's column between his feet; hip: how high his coat ends, against his height; legs: half as wide as both, in cell pixels;
// faces: which way he looks in the photo. coat, trousers, hat: dyed so. way: doors he goes between, by where they are; spot: or where he stands, metres along
// the wall from his door and out from it; lean: how far he leans against that wall while he stands there
const CAST = [
  { man: 1, mid: 979, hip: 0.37, legs: 27, faces: -1, tall: 1.74, hat: [0.62, 0.50, 0.36], way: [[0, -74.4], [0, -105.8]] },
  { man: 0, mid: 916, hip: 0.39, legs: 24, faces: 1, tall: 1.80, coat: [1.75, 1.42, 1.10], trousers: [1.25, 1.15, 1.05], hat: [0.80, 0.66, 0.46], way: [[-66.6, -33.7]], spot: [0.86, 0.46], lean: 0.12 },
  { man: 2, mid: 3753.5, hip: 0.42, legs: 36, faces: 0, tall: 1.72, way: [[-77.8, -33.7], [-108, -33.7]] },
  { man: 0, mid: 916, hip: 0.39, legs: 24, faces: 1, tall: 1.70, coat: [1.05, 1.08, 1.12], hat: [0.30, 0.25, 0.22], way: [[0, -121.4], [-18.1, -133.1]] },
  { man: 1, mid: 979, hip: 0.37, legs: 27, faces: -1, tall: 1.83, coat: [2.7, 2.6, 2.35], trousers: [1.35, 1.12, 0.86], way: [[0, 35]], spot: [1.3, 1.1] }
]
const dressed = () => {
  const page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }) }, all = new Uint8Array(WIDE * CAST.length * HIGH * 4)
  CAST.forEach((who, i) => {
    const from = clippings[who.man === 2 ? 1 : 0], line = MEN[who.man].line, ys = line.map(p => p[1]), top = Math.min(...ys), foot = Math.max(...ys), k = PER / (foot - top), X = x => (x - who.mid) * k + WIDE / 2, Y = y => (y - foot) * k + FOOT
    const source = page(from.w, from.h), look = page(WIDE, HIGH), shape = page(WIDE, HIGH); source.putImageData(from.data, 0, 0); look.drawImage(source.canvas, X(from.x), Y(from.y), from.w * k, from.h * k)
    shape.fillStyle = '#fff'; const fill = points => { shape.beginPath(); for (const [x, y] of points) shape.lineTo(X(x), Y(y)); shape.closePath(); shape.fill() }; fill(line)
    if (who.man === 2) {          // a car hides one of his legs: it is the other one over again, turned round
      look.save(); look.translate(X(3759), Y(2433)); look.scale(-1, 1); look.drawImage(source.canvas, 3748 - from.x, 2433 - from.y, 21, 47, 0, 0, 21 * k, 47 * k); look.restore()
      const leg = [[3748, 2431], [3769, 2431], [3769, 2478], [3757, 2479], [3752, 2458]]; fill(leg); fill(leg.map(([x, y]) => [3738 + 3769 - x, y]))
    }
    const d = look.getImageData(0, 0, WIDE, HIGH).data, a = shape.getImageData(0, 0, WIDE, HIGH).data, hip = FOOT - who.hip * PER, brim = FOOT - PER * (who.man === 1 ? 0.915 : 0.895), known = new Uint8Array(WIDE * HIGH)
    for (let y = 0, n = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++, n++) {
      const p = n * 4, l = d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11, dye = y < brim ? l > 90 && who.hat : d[p + 2] > d[p] * 0.98 && (y < hip ? who.coat : who.trousers)          // cloth is blue in all their pictures, skin never
      if (dye) for (let c = 0; c < 3; c++) d[p + c] = Math.min(235, l * dye[c]); known[n] = a[p] > 200 ? 1 : 0
    }
    // what lay behind them mustn't shine through at their edges: their own colours are spread outwards
    for (let turn = 0; turn < 5; turn++) { const was = known.slice(); for (let y = 1; y < HIGH - 1; y++) for (let x = 1; x < WIDE - 1; x++) { const n = y * WIDE + x; if (was[n]) continue; let many = 0, r = 0, g = 0, b = 0; for (const o of [-1, 1, -WIDE, WIDE]) if (was[n + o]) { many++; r += d[(n + o) * 4]; g += d[(n + o) * 4 + 1]; b += d[(n + o) * 4 + 2] } if (many) { d[n * 4] = r / many; d[n * 4 + 1] = g / many; d[n * 4 + 2] = b / many; known[n] = 1 } } }
    for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) { const n = (y * WIDE + x) * 4, to = (y * WIDE * CAST.length + i * WIDE + x) * 4; for (let c = 0; c < 3; c++) all[to + c] = d[n + c]; all[to + 3] = a[n] }
  })
  const t = new THREE.DataTexture(all, WIDE * CAST.length, HIGH); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}
// doors: from ground.js; sunny: whether the sun gets to a spot; groundAt: how high the ground is; heard: told when a door has shut
export function buildFolk(scene, { doors, sunny, groundAt, heard }) {
  const map = { value: dressed() }, flat = Math.hypot(SUN.x, SUN.z), away_ = new THREE.Vector2(-SUN.x / flat, -SUN.z / flat), right = new THREE.Vector3(), last = new THREE.Vector3(1e9, 0, 0); let seed = 11; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const quads = list => {          // corners in metres, corners in the cell, and one number more
    const at = [], uv = [], leg = [], index = []; for (const { p, u, l } of list) { const n = at.length / 3; for (let k = 0; k < 4; k++) { at.push(...p[k]); uv.push(...u[k]); leg.push(l) } index.push(n, n + 1, n + 2, n, n + 2, n + 3) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('leg', new THREE.Float32BufferAttribute(leg, 1)); g.setIndex(index); return g
  }
  const near = ([x, z]) => doors.reduce((a, b) => Math.hypot(a.p.x - x, a.p.z - z) < Math.hypot(b.p.x - x, b.p.z - z) ? a : b), before = (d, out, along = 0) => new THREE.Vector2(d.p.x + d.n.x * out + d.n.z * along, d.p.z + d.n.z * out - d.n.x * along), IN = -0.9, OUT = 1.9
  const all = CAST.map((who, i) => {
    const m = who.tall / PER, hip = FOOT - who.hip * PER, piece = (x0, x1, y0, y1, l) => ({ l, p: [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => [(x - WIDE / 2) * m, (FOOT - y) * m, 0]), u: [[x0, y1], [x1, y1], [x1, y0], [x0, y0]].map(([x, y]) => [(i + x / WIDE) / CAST.length, y / HIGH]) }), c = WIDE / 2
    const strips = [0, 1, 2, 3].flatMap(k => { const y0 = hip + (HIGH - hip) * k / 4, y1 = hip + (HIGH - hip) * (k + 1) / 4; return [piece(c - who.legs, c, y0, y1, -1), piece(c, c + who.legs, y0, y1, 1)] })
    const uniforms = { map, phase: { value: 0 }, stride: { value: 0 }, along: { value: 0 }, turned: { value: 1 }, hip: { value: who.hip * who.tall }, light: { value: new THREE.Vector3(1, 1, 1) }, slope: { value: 0 }, there: { value: 0 } }
    const body = new THREE.Mesh(quads([...strips, piece(1, WIDE - 1, 1, hip, 0), piece(1, c - who.legs, hip, HIGH - 1, 0), piece(c + who.legs, WIDE - 1, hip, HIGH - 1, 0)]), new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute float leg; uniform float phase, stride, along, turned, hip; varying vec2 at; varying float side, far, behind;
        void main() {
          vec3 p = position; float k = clamp((hip - p.y) / hip, 0.0, 1.0) * abs(leg), s = sin(phase) * leg, up = max(cos(phase) * leg, 0.0) * stride;          // the leg that swings forward is lifted, and bent a little at the knee
          p.x += turned * along * stride * (0.25 * s * k - 0.10 * up * k * (1.0 - k) * 2.0); p.y += up * 0.055 * k + stride * 0.02 * abs(cos(phase)) * (1.0 - k);
          side = position.x * turned / 0.24; behind = 1.0 - 0.22 * stride * abs(leg) * step(leg, 0.0); at = uv; p.x *= turned; vec4 v = modelViewMatrix * vec4(p, 1.0); far = -v.z; gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 light; uniform float slope, there; varying vec2 at; varying float side, far, behind;
        void main() {
          vec4 c = texture2D(map, at); c.a = smoothstep(0.25, 0.75, c.a) * there; if (c.a < 0.01) discard;
          vec3 l = c.rgb * light * (1.0 + slope * clamp(side, -1.0, 1.0)) * behind; gl_FragColor = vec4(mix(l, vec3(0.40, 0.48, 0.64), 1.0 - exp(-far * 0.00006 - max(far - 90.0, 0.0) * 0.0009)), c.a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }))
    // his shadow on the ground: his own outline laid down away from the sun, and the dark just under his soles, which there is in the shade, too
    const long = who.tall * flat / SUN.y, x_ = -away_.y, z_ = away_.x, lie = (u, t) => [x_ * u + away_.x * t, 0, z_ * u + away_.y * t], w = WIDE / 2 * m, u0 = i / CAST.length, u1 = (i + 1) / CAST.length
    const dark = { map, sun: { value: 0 }, there: uniforms.there }
    const shade = new THREE.Mesh(quads([{ l: 0, p: [lie(-w, 0), lie(w, 0), lie(w, long * 1.05), lie(-w, long * 1.05)], u: [[u0, FOOT / HIGH], [u1, FOOT / HIGH], [u1, 0], [u0, 0]] }, { l: 1, p: [[-0.42, 0, -0.42], [0.42, 0, -0.42], [0.42, 0, 0.42], [-0.42, 0, 0.42]], u: [[-1, -1], [1, -1], [1, 1], [-1, 1]] }]), new THREE.ShaderMaterial({
      uniforms: dark, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
      vertexShader: 'attribute float leg; varying float spot; varying vec2 at; void main() { spot = leg; at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform float sun, there; varying float spot; varying vec2 at;
        void main() { float a = spot > 0.5 ? 0.55 * smoothstep(1.0, 0.1, length(at)) : sun * smoothstep(0.2, 0.8, texture2D(map, at, 1.0).a); gl_FragColor = vec4(mix(vec3(1.0), vec3(0.50, 0.53, 0.60), a * there), 1.0); }` }))
    for (const o of [body, shade]) { o.frustumCulled = false; o.visible = false; o.userData.keep = true; scene.add(o) } shade.renderOrder = 1.5; body.renderOrder = 2
    const [a, b = a] = who.way.map(near), route = who.spot ? [before(a, IN), before(a, who.spot[1]), before(a, who.spot[1], who.spot[0])] : [before(a, IN), before(a, OUT), before(b, OUT), before(b, IN)]
    return { who, body, shade, uniforms, dark, route, at: route[0].clone(), dir: new THREE.Vector2(a.n.x, a.n.z), looks: new THREE.Vector2(a.n.x * 0.4 + a.n.z, a.n.z * 0.4 - a.n.x), path: null, gone: 0, state: 'in', wait: 0, speed: 0, sun: 0, asked: 0, flees: false, paced: 0, tilt: 0, wall: a.n }
  })
  const length = path => path.reduce((s, q, i) => i ? s + q.distanceTo(path[i - 1]) : 0, 0), go = (p, path, flees = false) => { p.path = path; p.gone = 0; p.state = 'go'; p.flees = flees }
  // which door is nearest, on his side of the street, and rather one away from the visitor
  const refuge = (p, eye) => { let best = null, least = 1e9; for (const d of doors) { const off = (p.at.x - d.p.x) * d.n.x + (p.at.y - d.p.z) * d.n.z; if (off < 0.2 || off > 16) continue; const path = [p.at.clone(), before(d, Math.min(off, OUT)), before(d, IN)], l = length(path), cost = l + (Math.hypot(d.p.x - eye.x, d.p.z - eye.z) < p.away ? 5 : 0); if (cost < least) { least = cost; best = { path, l } } } return best }
  return {
    hide() { for (const p of all) p.body.visible = p.shade.visible = false },
    // shown: nobody but the photo's own men is in the photo's own view
    look(camera, dt, shown) {
      if (!shown) { this.hide(); last.x = 1e9; return }
      const eye = camera.position, jumped = eye.distanceTo(last) > 3, first = last.x > 1e8; last.copy(eye); right.setFromMatrixColumn(camera.matrixWorld, 0)
      for (const p of all) {
        const { who, uniforms: u } = p
        if (jumped) {          // set down here and not walked to: he is about his business, unless that is too near
          p.uniforms.there.value = first ? 0 : 1; if (who.spot) { p.state = 'stand'; p.at.copy(p.route[2]); p.wait = 30 + chance() * 60 } else { go(p, p.route); p.gone = length(p.route) * (0.25 + 0.3 * chance()); p.speed = 1.1 }
          p.asked = 0
        }
        if (p.state === 'go') {
          p.speed += ((p.flees ? 1.75 : 1.1) - p.speed) * Math.min(1, dt * 3); p.gone += p.speed * dt; p.paced += p.speed * dt; let left = p.gone, i = 1; while (i < p.path.length && left > p.path[i].distanceTo(p.path[i - 1])) left -= p.path[i].distanceTo(p.path[i++ - 1])
          if (i < p.path.length) { const a = p.path[i - 1], b = p.path[i]; p.dir.copy(b).sub(a).normalize(); p.at.copy(a).addScaledVector(p.dir, left) }
          else if (p.path[p.path.length - 1] === p.route[2] && who.spot) { p.state = 'stand'; p.at.copy(p.route[2]); p.wait = 40 + chance() * 80 }
          else { p.state = 'in'; p.wait = 14 + chance() * 30; if (!jumped) heard?.(p.at.x, p.at.y) }
        } else { p.speed *= Math.max(0, 1 - dt * 6); p.wait -= dt }
        p.away = Math.hypot(eye.x - p.at.x, eye.z - p.at.y)
        if (p.state === 'in' && p.wait < 0) { const from = who.faces && !who.spot && chance() < 0.5 ? [...p.route].reverse() : p.route; if (Math.hypot(eye.x - from[0].x, eye.z - from[0].y) > 48) go(p, from); else p.wait = 5 }
        if (p.state === 'stand' && p.wait < 0) go(p, [...p.route].reverse())
        if (p.state !== 'in' && !p.flees && p.away < 75 && ((p.looked = (p.looked ?? 0) - dt) < 0 || jumped)) { p.looked = 0.15; const r = refuge(p, eye); if (r && p.away < 26 + 4.5 * r.l / 1.7) { if (jumped) { p.state = 'in'; p.wait = 20 } else go(p, r.path, true) } }
        if (p.state === 'in') p.flees = false
        const on = p.state !== 'in'; p.body.visible = p.shade.visible = on; if (!on) continue
        const y = groundAt(p.at.x, p.at.y); p.body.position.set(p.at.x, y, p.at.y); p.shade.position.set(p.at.x, y + 0.012, p.at.y); p.body.rotation.y = Math.atan2(eye.x - p.at.x, eye.z - p.at.y)
        if (who.lean) { const to = p.state === 'stand' ? 1 : 0; p.tilt = jumped ? to : p.tilt + (to - p.tilt) * Math.min(1, dt * 3); p.body.rotation.z = who.lean * p.tilt * (right.x * p.wall.x + right.z * p.wall.z) }          // (towards the wall, as far as one sees it from here)
        if ((p.asked -= dt) < 0) { p.asked = 0.25; p.lit = sunny(p.at.x, y + 1.1, p.at.y) ? 1 : 0; if (jumped) p.sun = p.lit } p.sun += (p.lit - p.sun) * Math.min(1, dt * 4)
        const step = Math.min(1, p.speed / 0.9), across = p.dir.x * right.x + p.dir.y * right.z, eyes = p.speed > 0.2 ? across : p.looks.x * right.x + p.looks.y * right.z; if (who.faces && Math.abs(eyes) > 0.18) u.turned.value = Math.sign(eyes) * who.faces
        u.phase.value = p.paced / 0.68 * Math.PI; u.stride.value = step; u.along.value = across * step || 0; u.there.value = Math.min(1, u.there.value + dt / 0.5)
        // the sun is on one side of him and not on the other; seen against it he is darker
        const aside = (right.x * SUN.x + right.z * SUN.z) / flat, front = ((eye.x - p.at.x) * SUN.x + (eye.z - p.at.y) * SUN.z) / flat / p.away, s = p.sun; u.slope.value = 0.10 + aside * 0.42 * s - 0.10 * (1 - s); u.light.value.set(0.66 + s * (0.52 + 0.30 * front), 0.70 + s * (0.44 + 0.28 * front), 0.80 + s * (0.18 + 0.24 * front)); p.dark.sun.value = s
      }
    }
  }
}

// ---- sparrows on the kerb and in the gravel, which are off as soon as one comes near
export function buildSparrows(scene, { groundAt, heard }) {
  const at = [], colour = [], wing = [], index = [], back = [0.088, 0.063, 0.043], pale = [0.25, 0.225, 0.19], dark = [0.036, 0.027, 0.022]
  const ball = (x, y, z, a, b, c, above, below) => { const n = at.length / 3; for (let j = 0; j <= 5; j++) for (let i = 0; i <= 8; i++) { const v = j / 5 * Math.PI, u = i / 8 * Math.PI * 2, up = Math.cos(v); at.push(x + Math.sin(v) * Math.cos(u) * a, y + up * b, z + Math.sin(v) * Math.sin(u) * c); colour.push(...(up > -0.1 ? above : below)); wing.push(0) } for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) { const p = n + j * 9 + i; index.push(p, p + 1, p + 9, p + 1, p + 10, p + 9) } }
  const sheet = (points, c, w) => { const n = at.length / 3; for (const p of points) { at.push(...p); colour.push(...c); wing.push(w) } for (let i = 2; i < points.length; i++) index.push(n, n + i - 1, n + i) }
  ball(0, 0.050, 0, 0.022, 0.022, 0.046, back, pale); ball(0, 0.077, 0.038, 0.0155, 0.0155, 0.018, back, pale); sheet([[-0.005, 0.078, 0.052], [0.005, 0.078, 0.052], [0, 0.074, 0.067]], dark, 0)
  sheet([[-0.010, 0.056, -0.040], [0.010, 0.056, -0.040], [0.015, 0.050, -0.098], [-0.015, 0.050, -0.098]], dark, 0); for (const s of [-1, 1]) { sheet([[s * 0.018, 0.068, 0.030], [s * 0.030, 0.066, 0.020], [s * 0.026, 0.056, -0.055], [s * 0.014, 0.062, -0.040]], back, s); sheet([[s * 0.007, 0.030, 0.004], [s * 0.010, 0.030, 0.004], [s * 0.010, 0, 0.008], [s * 0.007, 0, 0.008]], dark, 0) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3)); g.setAttribute('leg', new THREE.Float32BufferAttribute(wing, 1)); g.setIndex(index); g.computeVertexNormals()
  const blot = new THREE.CircleGeometry(0.055, 10).rotateX(-Math.PI / 2), under = new THREE.MeshBasicMaterial({ color: 0x1a1714, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
  const all = [[-5.2, -8.6], [-3.9, -9.9], [-3.6, -33.0], [-4.0, -34.6], [-31.5, -29.6], [-14.2, -57.0], [-13.8, -58.6]].map(([x, z], i) => {
    const flap = { value: 0 }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { flap }, side: THREE.DoubleSide, vertexShader: `attribute vec3 color; attribute float leg; uniform float flap; varying vec3 c; varying float up;
      void main() { vec3 p = position; if (leg != 0.0 && flap != 0.0) { float out_ = (0.03 - p.z) * 1.35, a = sin(flap) * 1.1 + 0.25; p = vec3(leg * (0.018 + out_ * cos(a)), 0.066 + out_ * sin(a), 0.030 - (0.03 - p.z) * 0.35 - 0.045 * step(0.024, abs(position.x))); }
        c = color; up = normalize((modelMatrix * vec4(normal, 0.0)).xyz).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`, fragmentShader: `varying vec3 c; varying float up; void main() { gl_FragColor = vec4(c * (0.85 + 0.45 * up), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })), s = new THREE.Mesh(blot, under); m.visible = s.visible = false; m.scale.setScalar(1.12); scene.add(m, s); m.userData.keep = s.userData.keep = true
    return { m, s, flap, home: new THREE.Vector3(x, groundAt(x, z), z), at: new THREE.Vector3(x, groundAt(x, z), z), yaw: i * 2.1, hop: 1 + i * 0.37, t: 0, fly: -1, dir: new THREE.Vector3(), rest: 0, nods: 0 }
  })
  return {
    hide() { for (const b of all) b.m.visible = b.s.visible = false },
    look(camera, dt, shown) {
      if (!shown) { this.hide(); return }
      for (const b of all) {
        const dx = b.at.x - camera.position.x, dz = b.at.z - camera.position.z, away = Math.hypot(dx, dz)
        if (b.fly < 0 && b.rest <= 0) {
          if (away < 6.5) { b.fly = 0; const a = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.2; b.dir.set(Math.sin(a), 0, Math.cos(a)); b.yaw = a; heard?.(b.at.x, b.at.z) }
          else {          // a hop, a look round, a peck
            b.hop -= dt; if (b.hop < 0 && b.t <= 0) { b.t = 0.16; b.hop = 0.5 + Math.random() * 2.6; if (Math.random() < 0.6) b.yaw += (Math.random() - 0.5) * 2.2; if (Math.random() < 0.5) b.nods = 0.5 }
            if (b.t > 0) { b.t -= dt; b.at.x += Math.sin(b.yaw) * dt * 0.55; b.at.z += Math.cos(b.yaw) * dt * 0.55; if (Math.hypot(b.at.x - b.home.x, b.at.z - b.home.z) > 0.5) b.yaw = Math.atan2(b.home.x - b.at.x, b.home.z - b.at.z) } b.nods = Math.max(0, b.nods - dt)
            b.m.position.set(b.at.x, b.home.y + Math.max(0, Math.sin(Math.max(b.t, 0) / 0.16 * Math.PI)) * 0.035, b.at.z); b.m.rotation.set(b.nods > 0 ? 0.75 * Math.abs(Math.sin(b.nods * 12.5)) : 0, b.yaw, 0, 'YXZ'); b.flap.value = 0; b.s.position.set(b.at.x, b.home.y + 0.006, b.at.z)
          }
        }
        if (b.fly >= 0) {
          b.fly += dt; const t = b.fly, go = 7.5 * t - 2.2 * (1 - Math.exp(-t * 2.5)); b.m.position.set(b.at.x + b.dir.x * go, b.home.y + 2.7 * t + 0.25 * Math.sin(t * 7) * Math.min(1, t), b.at.z + b.dir.z * go); b.m.rotation.set(-0.3 + 0.2 * Math.cos(t * 7), b.yaw, 0, 'YXZ'); b.flap.value = 0.1 + t * 84
          if (t > 4.5) { b.fly = -1; b.rest = 30 + Math.random() * 30; b.at.copy(b.home) }
        } else if (b.rest > 0 && away > 22) b.rest -= dt
        b.m.visible = (b.fly >= 0 || b.rest <= 0) && away < 45; b.s.visible = b.m.visible && b.fly < 0
      }
    }
  }
}

// ---- now and then the wind lifts some dust off the road and carries it across, low down
export function buildGust(scene) {
  const many = 34, at = new Float32Array(many * 3); for (let i = 0; i < at.length; i++) at[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3))
  const u = { from: { value: new THREE.Vector3() }, age: { value: -1 }, tall: { value: 800 }, noise: shared.noise }, LONG = 11
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform vec3 from; uniform float age, tall; varying float thick, low, wide, own;
      void main() {
        float own_ = fract(position.x * 7.0 + position.z * 3.0), t = clamp(age / ${LONG.toFixed(1)} * 1.5 - own_ * 0.5, 0.0, 1.0); wide = mix(0.7, 2.6, t) * (0.7 + 0.6 * position.y);
        vec3 p = from + vec3(0.88, 0.0, 0.47) * (t * 12.0 - 5.0 + position.x * 3.0) + vec3(-0.47, 0.0, 0.88) * (position.z - 0.5) * 7.0; p.y += 0.10 + 0.55 * t * position.y; low = p.y; own = position.y * 9.0;
        thick = sin(t * 3.14159) * 0.30; vec4 v = viewMatrix * vec4(p, 1.0); thick *= smoothstep(3.0, 9.0, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = min(tall * 0.5 * projectionMatrix[1][1] * wide / max(-v.z, 0.1), 500.0);
      }`,
    fragmentShader: `varying float thick, low, wide, own; float dice(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); } float soft(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 q = gl_PointCoord - 0.5; float d = length(q * vec2(1.0, 1.7)) * 2.0, y = low - q.y * wide, a = thick * smoothstep(1.0, 0.1, d + 0.5 * (soft(gl_PointCoord * 3.5 + own) - 0.5)) * smoothstep(0.0, 0.45, y); if (a < 0.003) discard; gl_FragColor = vec4(vec3(0.88, 0.80, 0.69), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))
  m.frustumCulled = false; m.renderOrder = 4; m.visible = false; m.userData.keep = true; scene.add(m); let wait = 6; const ahead = new THREE.Vector3()
  return { hide() { m.visible = false }, look(camera, dt, shown, tall) {
    if (!shown) { m.visible = false; return } u.tall.value = tall
    if (u.age.value < 0) { wait -= dt; if (wait < 0) { camera.getWorldDirection(ahead); const far = 15 + Math.random() * 14, x = camera.position.x + ahead.x * far, z = camera.position.z + ahead.z * far, right_ = Math.abs(x + 8.8) < Math.abs(z + 24.6); u.from.value.set(right_ ? -8.8 : x, 0, right_ ? z : -24.6); u.age.value = 0 } }
    else { u.age.value += dt; if (u.age.value > LONG) { u.age.value = -1; wait = 14 + Math.random() * 26 } } m.visible = u.age.value >= 0
  } }
}

// wires swing most in the middle of each span of 39.6 m. Where one is finer than a pixel it is drawn a pixel wide and fainter by as
// much, or it would break up into dots. thick: its radius in metres; tall: the picture's height in pixels
export function swing(material, thick, tall) {
  material.transparent = true; material.depthWrite = false
  material.onBeforeCompile = shader => {
    shader.uniforms.time = shared.time; shader.uniforms.tall = tall
    shader.vertexShader = 'uniform float time, tall; varying float faint;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float along = fract((-0.6 - position.x) / 39.6), free = sin(along * 3.14159), own = floor(position.y * 3.0);
        transformed.z += free * 0.035 * sin(time * 0.8 + own); transformed.y += free * 0.012 * sin(time * 1.1 + own * 1.7);
        // half a pixel, in metres, at this distance
        float pixel = 0.55 * 2.0 * -(modelViewMatrix * vec4(transformed, 1.0)).z / (projectionMatrix[1][1] * tall), wide = max(${thick.toFixed(4)}, pixel);
        faint = clamp(${thick.toFixed(4)} / wide, 0.0, 1.0); transformed += normal * (wide - ${thick.toFixed(4)}); }`)
    shader.fragmentShader = 'varying float faint;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a = min(1.0, faint * 0.95);')
  }
  return material
}
