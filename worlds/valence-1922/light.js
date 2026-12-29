// The one light of the yard: a white sky, brighter towards the left, and what the walls throw back of it. Worked out once at the start for every corner of every shape:
//   sky     the scene drawn from many sides of the sky; what a corner can see of the sky from there falls on it
//   bounce  the big faces (quads) cut into patches that light each other; a loose grid of points remembers what arrives from six sides
// Then it is laid against the photo: how bright a stuff is in this light where the camera saw it gives the brightness of the same stuff where it didn't.
import * as THREE from 'three'
import { P, toPhoto, noise, clamp } from './measure.js'
import { M } from './stuff.js'

const LOBE = [-0.66, 0.62, 0.42], DIRS = 88, SPAN = 17, MID = [0.5, 3, -4.5], ACROSS = 1024
export const radiance = d => { const k = Math.max(0, d[0] * LOBE[0] + d[1] * LOBE[1] + d[2] * LOBE[2]); return (0.62 + 0.95 * k * k) * clamp(d[1] * 9) }

function skyLight(renderer, geometry, pos, nor, count) {
  const tall = Math.ceil(count / ACROSS), size = 1536, near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }
  const map = new THREE.WebGLRenderTarget(size, size, { ...near, depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType) }), sum = new THREE.WebGLRenderTarget(ACROSS, tall, { ...near, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false })
  const to = { value: new THREE.Matrix4() }, dir = { value: new THREE.Vector3() }, much = { value: 0 }
  const solid = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { to }, vertexShader: `uniform mat4 to; in vec4 inf; void main() { gl_Position = (int(inf.z + 0.5) & 68) != 0 ? vec4(2.0, 2.0, 2.0, 1.0) : to * vec4(position, 1.0); }`, fragmentShader: `precision mediump float; out vec4 c; void main() { c = vec4(1.0); }`, colorWrite: false })); solid.frustumCulled = false
  const dots = new THREE.BufferGeometry(); dots.setAttribute('position', new THREE.BufferAttribute(pos, 3)); dots.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true))
  const points = new THREE.Points(dots, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { to, dir, much, map: { value: map.depthTexture } },
    vertexShader: `uniform mat4 to; uniform vec3 dir; uniform float much; out vec3 s; flat out float k; void main() { int i = gl_VertexID; gl_Position = vec4((vec2(float(i % ${ACROSS}), float(i / ${ACROSS})) + 0.5) / vec2(${ACROSS}.0, ${tall}.0) * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = 1.0; vec4 p = to * vec4(position + normal * 0.035 + dir * 0.02, 1.0); s = p.xyz * 0.5 + 0.5; k = max(dot(normal, dir), 0.0) * much; }`,
    fragmentShader: `precision highp float; uniform highp sampler2D map; in vec3 s; flat in float k; out vec4 c; void main() { if (k <= 0.0) discard; float v = 0.0; vec2 q = s.xy * ${size}.0 - 0.5; if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0) v = 1.0; else { ivec2 b = ivec2(floor(q)); vec2 f = fract(q); for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1); v += (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y) * step(s.z, texelFetch(map, clamp(b + o, ivec2(0), ivec2(${size - 1})), 0).r + 0.00005); } } c = vec4(v * k); }` })); points.frustumCulled = false
  const a = new THREE.Scene(), b = new THREE.Scene(), eye = new THREE.Camera(), view = new THREE.Matrix4(), box = new THREE.Matrix4(); a.add(solid); b.add(points); renderer.setClearColor(0, 0); renderer.setRenderTarget(sum); renderer.clear(); const auto = renderer.autoClear; renderer.autoClear = false
  box.makeOrthographic(-SPAN, SPAN, SPAN, -SPAN, 1, 141)
  for (let i = 0; i < DIRS; i++) {
    const y = (i + 0.5) / DIRS, r = Math.sqrt(1 - y * y), t = i * 2.399963, d = [r * Math.cos(t), y, r * Math.sin(t)], e = new THREE.Vector3(MID[0] + d[0] * 71, MID[1] + d[1] * 71, MID[2] + d[2] * 71)
    view.lookAt(e, new THREE.Vector3(...MID), new THREE.Vector3(Math.sin(t * 3), 0.01, Math.cos(t * 3))); view.setPosition(e); to.value.multiplyMatrices(box, view.clone().invert()); dir.value.set(...d); much.value = radiance(d) * 2 / DIRS
    renderer.setRenderTarget(map); renderer.clear(); renderer.render(a, eye); renderer.setRenderTarget(sum); renderer.render(b, eye)
  }
  const out = new THREE.WebGLRenderTarget(ACROSS, tall, { ...near, depthBuffer: false }), s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, uniforms: { sum: { value: sum.texture } }, vertexShader: `void main() { gl_Position = vec4(position, 1.0); }`, fragmentShader: `precision highp float; uniform highp sampler2D sum; out vec4 c; void main() { float v = clamp(texelFetch(sum, ivec2(gl_FragCoord.xy), 0).r / 4.0, 0.0, 0.999) * 255.0; c = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0); }` })); m.frustumCulled = false; s.add(m); renderer.setRenderTarget(out); renderer.render(s, eye)
  const bytes = new Uint8Array(ACROSS * tall * 4); renderer.readRenderTargetPixels(out, 0, 0, ACROSS, tall, bytes); renderer.setRenderTarget(null); renderer.autoClear = auto
  const E = new Float32Array(count); for (let i = 0; i < count; i++) E[i] = (bytes[i * 4] + bytes[i * 4 + 1] / 255) / 255 * 4
  map.depthTexture.dispose(); for (const x of [map, sum, out, dots, g]) x.dispose(); return E
}

// ---- the big faces. add([place], [along], [up], how much it throws back): its light side is along x up
export const quads = []
export const face = (o, a, b, albedo) => { const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n), k = n.map(v => v / l), aa = a[0] ** 2 + a[1] ** 2 + a[2] ** 2, bb = b[0] ** 2 + b[1] ** 2 + b[2] ** 2, ab = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], det = aa * bb - ab * ab; quads.push({ o, a, b, n: k, area: l, albedo, off: k[0] * o[0] + k[1] * o[1] + k[2] * o[2], g: [aa / det, bb / det, ab / det] }) }
const blocked = (p, q) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2]
  for (const f of quads) {
    const n = f.n, den = n[0] * dx + n[1] * dy + n[2] * dz; if (den < 1e-6 && den > -1e-6) continue; const t = (f.off - n[0] * p[0] - n[1] * p[1] - n[2] * p[2]) / den; if (t < 0.015 || t > 0.985) continue
    const x = p[0] + dx * t - f.o[0], y = p[1] + dy * t - f.o[1], z = p[2] + dz * t - f.o[2], s = x * f.a[0] + y * f.a[1] + z * f.a[2], r = x * f.b[0] + y * f.b[1] + z * f.b[2], u = f.g[1] * s - f.g[2] * r; if (u < 0 || u > 1) continue; const v = f.g[0] * r - f.g[2] * s; if (v >= 0 && v <= 1) return true
  } return false
}
const GR = { x0: -9.5, y0: 0.35, z0: -15.5, sx: 1.25, sy: 1.6, sz: 1.25, nx: 17, ny: 5, nz: 28 }; let grid
export function bounceAt(px, py, pz, nx, ny, nz) {
  const x = clamp((px + nx * 0.25 - GR.x0) / GR.sx, 0, GR.nx - 1.001), y = clamp((py + ny * 0.25 - GR.y0) / GR.sy, 0, GR.ny - 1.001), z = clamp((pz + nz * 0.25 - GR.z0) / GR.sz, 0, GR.nz - 1.001), i = x | 0, j = y | 0, l = z | 0, u = x - i, v = y - j, w = z - l; let s = 0, all = 0
  for (let q = 0; q < 8; q++) { const at = (((l + (q >> 2)) * GR.ny + j + ((q >> 1) & 1)) * GR.nx + i + (q & 1)) * 7, k = grid[at + 6]; if (!k) continue; const f = (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w) + 1e-4; all += f; s += f * (nx * nx * grid[at + (nx > 0 ? 0 : 1)] + ny * ny * grid[at + (ny > 0 ? 2 : 3)] + nz * nz * grid[at + (nz > 0 ? 4 : 5)]) }
  return all ? s / all : 0
}
let skyGrid
export const openness = (x, y, z) => { const i = clamp(Math.round((x - GR.x0) / GR.sx), 0, GR.nx - 1), j = clamp(Math.round((y - GR.y0) / GR.sy), 0, GR.ny - 1), l = clamp(Math.round((z - GR.z0) / GR.sz), 0, GR.nz - 1); return skyGrid[(l * GR.ny + j) * GR.nx + i] }

// ---- holes closed: averages of ever larger squares, and back
function closeHoles(R, W, w, h) {
  if (w <= 1 && h <= 1) return; const w2 = Math.max(1, (w + 1) >> 1), h2 = Math.max(1, (h + 1) >> 1), R2 = new Float32Array(w2 * h2), W2 = new Float32Array(w2 * h2)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * w + i, b = (j >> 1) * w2 + (i >> 1), k = W[a]; if (k > 0) { W2[b] += k; R2[b] += R[a] * k } }
  for (let b = 0; b < W2.length; b++) if (W2[b] > 0) { R2[b] /= W2[b]; W2[b] = Math.min(1, W2[b]) }
  closeHoles(R2, W2, w2, h2)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * w + i, k = Math.min(1, W[a]); if (k >= 1) continue; const x = clamp(i / 2 - 0.25, 0, w2 - 1), y = clamp(j / 2 - 0.25, 0, h2 - 1), x0 = x | 0, y0 = y | 0, x1 = Math.min(w2 - 1, x0 + 1), y1 = Math.min(h2 - 1, y0 + 1), u = x - x0, v = y - y0; R[a] = R[a] * k + (1 - k) * ((R2[y0 * w2 + x0] * (1 - u) + R2[y0 * w2 + x1] * u) * (1 - v) + (R2[y1 * w2 + x0] * (1 - u) + R2[y1 * w2 + x1] * u) * v); W[a] = 1 }
}

// ---- the light, worked out beforehand. The yard never changes, and a phone takes seconds for it: tex/light.json holds what light() found, for exactly these shapes.
// Another number of corners, or corners elsewhere, and it is worked out anew. To make the file again after a change: open the page with ?bake and save window.world.baked
const TONE = 1000, SKY = 12000, few = S => { let s = 0; for (let i = 0; i < S.pos.length; i += 7) s += Math.abs(S.pos[i]); return s }
// numbers from 0 to 65535, every other one apart and low and high halves apart, which squeezes them to a quarter
const through = async (bytes, by) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(by)).arrayBuffer())
const pack = async a => { const n = a.length, m = (n + 1) >> 1, b = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { const k = (i & 1) * m + (i >> 1); b[k] = a[i] & 255; b[n + k] = a[i] >> 8 } const z = await through(b, new CompressionStream('gzip')); let s = ''; for (let i = 0; i < z.length; i += 32768) s += String.fromCharCode(...z.subarray(i, i + 32768)); return btoa(s) }
const unpack = async t => { const s = atob(t), z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i); const b = await through(z, new DecompressionStream('gzip')), n = b.length >> 1, m = (n + 1) >> 1, a = new Uint16Array(n); for (let i = 0; i < n; i++) { const k = (i & 1) * m + (i >> 1); a[i] = b[k] | b[n + k] << 8 } return a }
export const baking = /[?&]bake\b/.test(location.search), kept = baking ? null : fetch('tex/light.json').then(async r => { if (!r.ok) return null; const k = await r.json(); return { ...k, tone: await unpack(k.tone), sky: await unpack(k.sky) } }).catch(() => null)
export async function lightKept(S, geometry) {
  const k = await kept; if (!k || k.corners !== S.n || k.places !== S.idx.length || Math.abs(few(S) / k.sum - 1) > 1e-4) return false
  const t = k.tone, g = k.sky, tone = geometry.attributes.tone.array; if (t.length !== tone.length) return false
  for (let i = 0; i < t.length; i++) tone[i] = t[i] / TONE; skyGrid = Float32Array.from(g, v => v / SKY); geometry.attributes.tone.needsUpdate = true; forgetShapes(S); return true
}
const forgetShapes = S => { S.pos = S.nor = S.src = S.lay = S.inf = S.opt = S.idx = S.on = S.nodes = null; S.charts.length = 0 }

export async function light(renderer, S, geometry, photo, mask, nap, report) {
  // everything that wants to know its light: corners, the charts' points, the places copies are taken from, the patches, the grid's points
  const copies = []; for (let i = 0; i < S.n; i++) if (S.inf[i * 4 + 2] & 2) copies.push(i)
  const patches = []; for (const q of quads) { const nu = Math.max(1, Math.round(Math.hypot(...q.a) / 1.35)), nv = Math.max(1, Math.round(Math.hypot(...q.b) / 1.35)); if (q.albedo > 0) for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const s = (i + 0.5) / nu, t = (j + 0.5) / nv; patches.push({ p: [0, 1, 2].map(k => q.o[k] + q.a[k] * s + q.b[k] * t + q.n[k] * 0.02), n: q.n, area: q.area / nu / nv, albedo: q.albedo, b: 0, e: 0 }) } }
  const nodes = S.nodes.length / 6, cells = GR.nx * GR.ny * GR.nz, count = S.n + nodes + copies.length + patches.length + cells, pos = new Float32Array(count * 3), nor = new Int8Array(count * 3); pos.set(S.pos); for (let i = 0; i < S.n * 3; i++) nor[i] = Math.round(clamp(S.nor[i], -1, 1) * 127)
  let at = S.n; const put = (x, y, z, a, b, c) => { pos[at * 3] = x; pos[at * 3 + 1] = y; pos[at * 3 + 2] = z; nor[at * 3] = a * 127; nor[at * 3 + 1] = b * 127; nor[at * 3 + 2] = c * 127; at++ }, N0 = at
  for (let i = 0; i < nodes; i++) put(...S.nodes.slice(i * 6, i * 6 + 6)); const C0 = at
  for (const i of copies) { const a = [S.pos[i * 3], S.pos[i * 3 + 1], S.pos[i * 3 + 2]], n = S.opt[i].copy?.(a, [S.nor[i * 3], S.nor[i * 3 + 1], S.nor[i * 3 + 2]])?.n ?? [S.nor[i * 3], S.nor[i * 3 + 1], S.nor[i * 3 + 2]]; put(S.src[i * 3], S.src[i * 3 + 1], S.src[i * 3 + 2], ...n) } const Q0 = at
  for (const q of patches) put(...q.p, ...q.n); const G0 = at
  for (let l = 0; l < GR.nz; l++) for (let j = 0; j < GR.ny; j++) for (let i = 0; i < GR.nx; i++) put(GR.x0 + i * GR.sx, GR.y0 + j * GR.sy, GR.z0 + l * GR.sz, 0, 1, 0)
  await nap(); const E = skyLight(renderer, geometry, pos, nor, count); await nap()

  // patches light each other
  const n = patches.length, form = []; patches.forEach((q, i) => { q.e = E[Q0 + i]; q.b = q.e * q.albedo })
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = patches[i], b = patches[j], dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2], ca = dx * a.n[0] + dy * a.n[1] + dz * a.n[2], cb = -(dx * b.n[0] + dy * b.n[1] + dz * b.n[2]); if (ca <= 0 || cb <= 0) continue; const r2 = dx * dx + dy * dy + dz * dz, k = ca * cb / (r2 * Math.PI * r2); if (k < 1.2e-3 || blocked(a.p, b.p)) continue; form.push(i, j, k * b.area / (1 + k * b.area), k * a.area / (1 + k * a.area)) }
  for (let round = 0; round < 4; round++) { const g = new Float32Array(n); for (let k = 0; k < form.length; k += 4) { g[form[k]] += form[k + 2] * patches[form[k + 1]].b; g[form[k + 1]] += form[k + 3] * patches[form[k]].b } patches.forEach((q, i) => { q.b = (q.e + g[i]) * q.albedo }) }
  await nap(); grid = new Float32Array(cells * 7); skyGrid = new Float32Array(cells); const bright = patches.filter(q => q.b > 0.004)
  for (let c = 0; c < cells; c++) {
    const g = (G0 + c) * 3, p = [pos[g], pos[g + 1], pos[g + 2]], o = c * 7; skyGrid[c] = E[G0 + c]; let front = 0, behind = 0
    for (const q of bright) { const dx = q.p[0] - p[0], dy = q.p[1] - p[1], dz = q.p[2] - p[2], cb = -(dx * q.n[0] + dy * q.n[1] + dz * q.n[2]), r2 = dx * dx + dy * dy + dz * dz + 0.1, r = Math.sqrt(r2); if (cb <= 0) { if (r2 < 9) behind++; continue } const k = cb / r * q.area / (Math.PI * r2 + q.area); if (k * q.b < 7e-4 || blocked(p, q.p)) continue; front++; const v = k * q.b / r; if (dx > 0) grid[o] += v * dx; else grid[o + 1] -= v * dx; if (dy > 0) grid[o + 2] += v * dy; else grid[o + 3] -= v * dy; if (dz > 0) grid[o + 4] += v * dz; else grid[o + 5] -= v * dz }
    grid[o + 6] = front > 2 ? 1 : 0; if (c % 600 === 599) await nap()
  }
  const total = (i, x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]) => { const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; return Math.max(1e-4, E[i] + bounceAt(x, y, z, nor[i * 3] / l, nor[i * 3 + 1] / l, nor[i * 3 + 2] / l)) }

  // what the photo shows at a place of a thing, as brightness averaged over r half-pixels round it; 0 where it wasn't seen
  const { half, LW, LH } = photo, look = (x, y, z, id, r) => {
    const [px, py, d] = toPhoto(x, y, z); if (d < 1 || Math.hypot(px - 1760, py - 1740) > 1985) return 0; const X = Math.round(px / 2 - 0.5), Y = Math.round(py / 2 - 0.5); if (X < r + 2 || Y < r + 2 || X > LW - r - 3 || Y > LH - r - 3) return 0
    for (const [a, b] of [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]]) { const k = ((Y + b) * mask.w + X + a) * 4; if (mask.seen[k] !== id) return 0 } const k = (Y * mask.w + X) * 4; if (d - (mask.seen[k + 1] + mask.seen[k + 2] / 255) / 255 * 128 > 0.12 + d * 0.012 || mask.close[k + 2] < 60) return 0
    let s = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) s += half[(Y + b) * LW + X + a]; return Math.max(0.02, s / (2 * r + 1) ** 2)
  }, lin = v => Math.pow(v, 2.2), enc = v => Math.pow(v, 1 / 2.2)
  const bend = v => v < 0.62 ? v : 0.62 + 0.24 * (1 - Math.exp(-(v - 0.62) / 0.24))          // whites are bent, not cut
  // how bright each stuff and each thing is in this light
  const stuff = new Map(), things = new Map(), tell = (map, key, v) => { const m = map.get(key) ?? [0, 0]; m[0] += v; m[1]++; map.set(key, m) }, known = new Float32Array(S.n)
  for (const c of S.charts) { const k = c.nu * c.nv, R = c.R = new Float32Array(k), W = c.W = new Float32Array(k), L = c.L = new Float32Array(k), K = c.K = new Float32Array(k); for (let i = 0; i < k; i++) { const q = N0 + c.first + i; L[i] = total(q); if (c.o.never || (c.o.m === M.earth && pos[q * 3 + 2] < -10.3)) continue; const v = look(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2], c.o.id, 5); if (!v) continue; K[i] = lin(v); W[i] = 1; R[i] = Math.log(K[i] / Math.max(L[i], 0.02)); if (i % 3 === 0 && L[i] > 0.02) { tell(stuff, c.o.m, R[i]); tell(things, c.o.id, R[i]) } } }
  for (let i = 0; i < S.n; i++) { const o = S.opt[i]; if (S.on[i * 3] || o.never || o.copy || o.glow !== undefined || (o.m === M.earth && pos[i * 3 + 2] < -10.3)) continue;          // (the garage's floor: what the photo has there are the things in its mouth)
 const v = look(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], o.id, 2); if (!v) continue; known[i] = lin(v); const e = total(i); if (e < 0.02) continue; const r = Math.log(known[i] / e); tell(things, o.id, r); tell(stuff, o.m, r) }          // corners stuck in another thing get no light and tell nothing
  const usual = { [M.earth]: -1.9, [M.wood]: -2.2, [M.iron]: -3.2, [M.cloth]: -1.0, [M.glass]: -3.4, [M.brick]: -2, [M.paper]: -0.6 }, of = o => { const s = stuff.get(o.m), like = s && s[1] > 8 ? s[0] / s[1] : usual[o.m] ?? -1.8, t = things.get(o.id); return t && t[1] > 8 ? clamp(t[0] / t[1], like - 1.6, like + 0.9) : like }
  if (report) { const name = Object.keys(M); console.warn('STUFF ' + [...stuff].map(([k, [s, m]]) => `${name[k]} ${(s / m).toFixed(2)} (${m})`).join(', ')); console.warn(`LIGHT corners ${S.n} nodes ${nodes} patches ${n} pairs ${form.length / 4} faces ${quads.length} things ${things.size}`) }
  for (const c of S.charts) {
    const { nu, nv, R, W, L, K } = c, mean = of(c.o), T = c.T = new Float32Array(nu * nv), a = N0 + c.first, gap = (i, j) => Math.hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]), su = gap(a, a + 1), sv = gap(a, a + nu), D = Float32Array.from(W, w => w ? 0 : 99); let any = 0; for (const w of W) any += w
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * nu + i; if (i) D[k] = Math.min(D[k], D[k - 1] + su); if (j) D[k] = Math.min(D[k], D[k - nu] + sv) }
    for (let j = nv - 1; j >= 0; j--) for (let i = nu - 1; i >= 0; i--) { const k = j * nu + i; if (i < nu - 1) D[k] = Math.min(D[k], D[k + 1] + su); if (j < nv - 1) D[k] = Math.min(D[k], D[k + nu] + sv) }
    const seen = Float32Array.from(W); if (any > 3) closeHoles(R, W, nu, nv); const m = c.o.tone ?? 1
    for (let k = 0; k < T.length; k++) { if (seen[k]) { T[k] = enc(K[k]); continue } const f = any > 3 ? Math.exp(-((D[k] / 2.5) ** 2)) : 0, x = pos[(a + k) * 3], y = pos[(a + k) * 3 + 1], z = pos[(a + k) * 3 + 2], far = 1 - f, spots = far * (0.16 * noise(x * 0.7 + z * 0.5, y * 0.8 + 3) + 0.14 * noise(x * 2.1 - z * 1.7, y * 0.6 + 7) + 0.10 * noise(x * 4.3 + z * 3.1, y * 3.7)); T[k] = bend(enc(L[k] * Math.exp(R[k] * f + mean * far + spots)) * (1 + (m * (c.o.weather?.(x, y, z) ?? 1) - 1) * far)) }
    c.K = c.L = c.R = c.W = null
  }
  const tone = geometry.attributes.tone.array
  for (let i = 0; i < S.n; i++) {
    const o = S.opt[i], c = S.on[i * 3]; if (o.glow !== undefined) { tone[i * 2] = typeof o.glow === 'function' ? o.glow([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]) : o.glow; continue }
    if (c) { const x = clamp(S.on[i * 3 + 1], 0, 0.99999) * (c.nu - 1), y = clamp(S.on[i * 3 + 2], 0, 0.99999) * (c.nv - 1), a = x | 0, b = y | 0, u = x - a, v = y - b, T = c.T, k = b * c.nu + a; tone[i * 2] = (T[k] * (1 - u) + T[k + 1] * u) * (1 - v) + (T[k + c.nu] * (1 - u) + T[k + c.nu + 1] * u) * v; continue }
    const e = total(i), model = bend(enc(e * Math.exp(of(o))) * (o.tone ?? 1)); tone[i * 2] = known[i] ? model ** 0.25 * enc(known[i]) ** 0.75 : model
  }
  copies.forEach((i, k) => { tone[i * 2 + 1] = clamp(enc(total(i) / total(C0 + k)), 0.15, 1.6) }); geometry.attributes.tone.needsUpdate = true
  const baked = baking ? { corners: S.n, places: S.idx.length, sum: few(S), tone: await pack(Uint16Array.from(tone, v => clamp(Math.round(v * TONE), 0, 65535))), sky: await pack(Uint16Array.from(skyGrid, v => clamp(Math.round(v * SKY), 0, 65535))) } : null
  forgetShapes(S); return baked
}
