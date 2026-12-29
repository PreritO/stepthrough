// The photo as a plate: surfaces its camera saw wear it, unlit; anything hidden from it keeps its own lit material; and invented
// fronts wear pieces of the real ones, each point carrying the place on the real wall it is copied from, relit for where it stands.
import * as THREE from 'three'
import { FX, FZ, hit, photoCamera, SUN } from './measure.js'
import { GROUND_BODY, GROUND_HEAD, ground, groundHands, layGround } from './ground.js'
import { ROOM_HEAD, rooms, shelf, stockShops } from './rooms.js'
import { LIGHT, LIT_FRAGMENT, LIT_VERTEX, bakeLight, chart, lamps, light, nothing, silhouette, sunPicture } from './light.js'
import { free, see, unite } from './far.js'
import { comparesItself, deepPicture, deepWords } from './deep.js'

const eye = new THREE.PerspectiveCamera()
const target = () => {
  const t = new THREE.WebGLRenderTarget(2048, 1536, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat })      // only its depth is wanted
  t.depthTexture = deepPicture(2048, 1536); return t
}
const NEAREST = 5, FARTHEST = 900      // the photo sees nothing nearer than 12 m; over so short a range sixteen bits place a wall 60 m off to a centimetre
// two passes: exact, for the photo's own view; and with posts, signs, cloth and cars grown by a few pixels, for every
// other view, so that nothing of their rims is left printed on what stands behind them
const exact = target(), grown = target()
const PLATE_TOP = 640        // the rows above this are only sky, which is drawn anew, so they are never sent to the graphics chip
export const PLATE_TALL = 3072 / (3072 - PLATE_TOP)
export const shared = {
  plate: { value: null }, plateDepth: { value: grown.depthTexture }, plateExact: { value: exact.depthTexture }, noise: { value: null }, time: { value: 0 },
  plateMatrix: { value: new THREE.Matrix4() }, plateEye: { value: new THREE.Vector3() }, plateNear: { value: 0.1 }, plateFar: { value: 3000 },
  ...ground, ...rooms, ...light, brick: { value: null }, street: { value: null }, roofs: { value: null }, roofsWide: { value: null }, bounce: { value: null },
  closeDepth: { value: nothing }, closeJudged: { value: Object.assign(new THREE.DataTexture(new Uint16Array([0, 65535]), 1, 1, THREE.RGIntegerFormat, THREE.UnsignedShortType), { needsUpdate: true }) }, closeMatrix: { value: new THREE.Matrix4() }, closeOn: { value: 0 },
  framed: { value: 1 }          // 1 while the view is the photo's own frame, 0 once it shows what lies beside it
}

// which of the two depth pictures counts: the exact one only while the eye is where the photo's camera was
const always = { value: grown.depthTexture }          // a copied piece never shows in the photo's own view as what it is copied from
export const lookFrom = eye => { shared.plateDepth.value = eye.distanceTo(shared.plateEye.value) > 0.4 ? grown.depthTexture : exact.depthTexture }

// smooth noise from a table of 256 by 256 chances: the graphics chip does the smoothing between four of them in one read
export const SOFT = 'float soft(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(noise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r; }'
const dicer = () => new THREE.ShaderMaterial({ vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'void main() { vec2 p = mod(floor(gl_FragCoord.xy) + 128.0, 256.0) - 128.0; gl_FragColor = vec4(fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453), 0.0, 0.0, 1.0); }' })
function rollDice(renderer) {
  const t = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false, format: THREE.RedFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: false })
  over(renderer, t, dicer()); shared.noise.value = t.texture
}

const vec = a => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`, vec2 = a => `vec2(${a.map(v => v.toFixed(5)).join(', ')})`

// what the film and the air do to anything the photo didn't see. The film first: Kodachrome holds its colours strong and lets the dark go black, in doorways,
// under eaves, behind panes; what wears the photo has that in it already, so by says how much of a spot has its tone from there. Then the air: that morning
// one sees it only from some hundred metres on, a pale blue
export const AIR = `{
    float lit = dot(outgoingLight, vec3(0.30, 0.59, 0.11)), film = 1.0 - toned_;
    #ifdef GROUND
    film *= 0.35;
    #endif
    outgoingLight = max(mix(vec3(lit), outgoingLight, 1.0 + rich_ * film), 0.0);
    // blue skylight on red paint and brick is a dull brown to the eye, not violet
    float violet = max(min(outgoingLight.r, outgoingLight.b) - outgoingLight.g, 0.0) * (1.0 - toned_); outgoingLight += violet * vec3(-0.10, 0.22, -0.72);
    outgoingLight *= mix(1.0, 1.05 * lit / (lit + 0.014), film);
    float off_ = length(vViewPosition); outgoingLight = mix(outgoingLight, vec3(0.40, 0.48, 0.64), 1.0 - exp(-off_ * 0.00006 - max(off_ - 90.0, 0.0) * 0.00055));
  }`

// and the dust over the edge of town, where the trees and the houses are: more of it, but never more than lies before the hills
export const HAZE = 'outgoingLight = mix(outgoingLight, vec3(0.40, 0.47, 0.58), min(1.0 - exp(-max(length(vViewPosition) - 110.0, 0.0) * 0.0020), 0.27));'          // (an August afternoon in Montana is clear: with more of it trees were grey cut-outs before a wall of fog)

// how high and how low things reach over each spot of a square 190 m wide round the crossing: red the top, green 25.5 less the
// bottom, of what is under 3.6 m; blue and alpha the same for what is over it, so an awning and a cornice stay two things. From it
// every surface works out how much sky it sees. A second, coarser one covers 420 m, to the ends of the streets.
// hidden: meshes that are ground, sky or not really there
let heights_ = []
export function measureSky(renderer, scene, hidden) {
  heights_ = [heightMap(renderer, scene, hidden, 1024, 95, true), heightMap(renderer, scene, hidden, 1024, 210, true)]; shared.roofs.value = heights_[0].texture; shared.roofsWide.value = heights_[1].texture
  shared.bounce.value = sunlitGround(renderer)
  // and once more, small, for the light meter in adapt.js, which reads it without the graphics chip
  const small = heightMap(renderer, scene, hidden, 512, 210, true), heights = new Uint8Array(512 * 512 * 4); renderer.readRenderTargetPixels(small, 0, 0, 512, 512, heights); small.dispose(); return heights
}
// a surface's own colour, carried by its corners: square roots, halved, in a byte each
export function dyed(n, { r, g, b }, each) {
  const a = new Uint8Array(n * 4), code = v => Math.round(Math.sqrt(Math.min(v, 2) / 2) * 255); if (!each) { const c = [code(r), code(g), code(b)]; for (let i = 0; i < n; i++) { a[i * 4] = c[0]; a[i * 4 + 1] = c[1]; a[i * 4 + 2] = c[2] } }
  else for (let i = 0; i < n; i++) { a[i * 4] = code(r * each.getX(i)); a[i * 4 + 1] = code(g * each.getY(i)); a[i * 4 + 2] = code(b * each.getZ(i)) }
  return new THREE.BufferAttribute(a, 4, true)
}
// and then the light on everything, see light.js, after which the maps of heights have done their work. Once planLight() has been called nothing solid may
// be added. ground: the meshes that are walked on
let plan
const solid = scene => { const all = []; scene.traverse(m => { if (m.isMesh && m.material.userData?.kind !== undefined) all.push(m) }); return all }
export function planLight(scene, ground) { plan = chart(solid(scene).filter(m => !ground.includes(m)), shared) }
export function settleLight(renderer, scene, ground, hidden, leaves) {
  bakeLight(renderer, scene, { plan, grounds: ground, hidden, leaves, shared, taller: PLATE_TALL, grown: grown.depthTexture }); plan = undefined
  for (const m of solid(scene)) {
    const g = m.geometry, { normal, color, position } = g.attributes
    if (!g.attributes.dye) { g.setAttribute('dye', dyed(position.count, m.material.color, color)); g.deleteAttribute('color') }
    const sort = Math.max(familyOf(m.material).indexOf(m.material.userData.kind), 0), dye = g.attributes.dye.array; for (let i = 3; i < dye.length; i += 4) dye[i] = sort; g.attributes.dye.needsUpdate = true
    // which way it faces takes four bytes instead of twelve, but for what mirrors the street
    if (!/GLOSS|CHROME/.test(m.material.userData.kind) && !(normal.array instanceof Int8Array)) { const a = new Int8Array(position.count * 4); for (let i = 0; i < position.count; i++) for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.round(normal.array[i * 3 + k] * 127); g.dispose(); g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); free(normal.array) }
  }
  for (const h of heights_) h.dispose(); shared.roofs.value = shared.roofsWide.value = null
  unite(scene, m => m.material.userData.kind === undefined || m.material.map ? '' : familyOf(m.material).join() + m.material.side + m.castShadow)
}
const surveyor = half => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { half_: { value: half } }, depthTest: false, depthWrite: false, transparent: true, forceSinglePass: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: 'varying float y; uniform float half_; void main() { vec4 w = modelMatrix * vec4(position, 1.0); y = w.y; gl_Position = vec4((w.xz - vec2(-9.0, -24.0)) / half_, 0.0, 1.0); }',
  fragmentShader: 'varying float y; void main() { gl_FragColor = (y < 3.6 ? vec4(y, 25.5 - y, 0.0, 0.0) : vec4(0.0, 0.0, y, 25.5 - y)) / 25.5; }'
})
function heightMap(renderer, scene, hidden, size, half, whole = false) {
  const map = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false }), { background } = scene, heights = surveyor(half)
  const all = new THREE.OrthographicCamera(-900, 900, 900, -900, -900, 900); all.updateMatrixWorld()
  for (const m of hidden) m.visible = false
  scene.background = null; scene.overrideMaterial = heights
  renderer.setRenderTarget(map); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, all); renderer.setRenderTarget(null)
  scene.overrideMaterial = null; scene.background = background; for (const m of hidden) m.visible = true
  heights.dispose(); return whole ? map : map.texture
}
// one triangle over a whole target, for pictures that are worked out and not drawn
const over = (renderer, target, material) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g, material), s = new THREE.Scene(); m.frustumCulled = false; s.add(m)
  renderer.setRenderTarget(target); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); g.dispose(); material.dispose()
}
// where the sun reaches the ground, and, more weakly, which edges of buildings it reaches: what lights the shade from below. Read
// at a coarser level it is the light thrown back from the ground for some metres round
const sunner = () => new THREE.ShaderMaterial({
  uniforms: { roofsWide: shared.roofsWide }, vertexShader: 'varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 at; uniform sampler2D roofsWide; ${LIGHT}
    float top(vec2 p) { vec4 h = textureLod(roofsWide, p / 420.0 + 0.5, 0.0) * 25.5; return max(h.r, h.b); }
    float lit(vec2 p) { vec2 way = SUNWARD.xz / SUNWARD.y; for (int i = 1; i < 34; i++) { float y = float(i) * 0.7; if (top(p + way * y) > y + 0.4) return 0.0; } return 1.0; }
    void main() {
      vec2 p = (at - 0.5) * 420.0; float solid = step(3.0, top(p)); vec2 out_ = normalize(SUNWARD.xz) * 2.4;
      gl_FragColor = vec4(solid < 0.5 ? lit(p) : top(p + out_) < 3.0 ? 0.75 * lit(p + out_) : 0.0, 0.0, 0.0, 1.0);
    }`
})
function sunlitGround(renderer) {
  const t = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, format: THREE.RedFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  over(renderer, t, sunner()); return t.texture
}

// a second, fine picture of the sun's shadows, 32 m square, that goes with the visitor: 2 cm to a point, where the big one has 13.
// leaves: things whose shadows have holes in them, drawn with their own cut-outs
const CLOSE = 16, FINE = 1536, DEEP = 160, closeEye = new THREE.OrthographicCamera(-CLOSE, CLOSE, CLOSE, -CLOSE, 0, DEEP); let closeTarget, verdict
// the picture's own two directions, and how much deeper a surface facing n gets for every metre along them
closeEye.position.copy(SUN); closeEye.lookAt(0, 0, 0); closeEye.updateMatrixWorld(); const ACROSS = new THREE.Vector3().setFromMatrixColumn(closeEye.matrixWorld, 0), UPWARD = new THREE.Vector3().setFromMatrixColumn(closeEye.matrixWorld, 1)
const slope = n => [n.dot(ACROSS) / n.dot(SUN), n.dot(UPWARD) / n.dot(SUN)], SLOPES = [[0, 0, 1], [1, 0, 0], [0, 1, 0]].map(n => slope(new THREE.Vector3(...n))).concat([[0, 0]])
// what makes it cheap to read. For every patch of 3 by 3 of its points: how near and how far from the sun the things lie that a soft shadow
// there could come from, a hand's breadth round it. Kept four times over: with the slant taken out of whatever faces along z, along x, and up, and
// as it is. A wall in plain sun, or wholly in shade, is then known by one look; only along the edge of a shadow is there anything to search
const PATCH = FINE / 3, ROUND = 6
// two passes, along the rows of the picture and then down
const judges = () => {
  const slant = { value: 0 }, corner = { value: new THREE.Vector2() }, pass = body => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { slant, corner, from: { value: null } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `layout(location = 0) out highp uvec2 kept; uniform highp float slant; uniform highp vec2 corner; ${body}`
  })
  return [pass(`uniform highp sampler2D from;
      void main() { ivec2 at = ivec2(gl_FragCoord.xy); highp vec2 m = vec2(65535.0, 0.0); for (int i = ${-ROUND}; i <= ${ROUND + 2}; i++) { highp float d = texelFetch(from, ivec2(clamp(at.x * 3 + i, 0, ${FINE - 1}), at.y), 0).r * 65535.0 - slant * float(i - 1); m = vec2(min(m.x, d), max(m.y, d)); } kept = uvec2(clamp(vec2(floor(m.x), ceil(m.y)), 0.0, 65535.0)); }`),
  pass(`uniform highp usampler2D from;
      void main() { ivec2 at = ivec2(gl_FragCoord.xy - corner); highp vec2 m = vec2(65535.0, 0.0); for (int i = ${-ROUND}; i <= ${ROUND + 2}; i++) { highp vec2 d = vec2(texelFetch(from, ivec2(at.x, clamp(at.y * 3 + i, 0, ${FINE - 1})), 0).rg) - slant * float(i - 1); m = vec2(min(m.x, d.x), max(m.y, d.y)); } kept = uvec2(clamp(vec2(floor(m.x), ceil(m.y)), 0.0, 65535.0)); }`)]
}
function judge(renderer) {
  verdict ??= (() => {
    const whole = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGIntegerFormat, type: THREE.UnsignedShortType, depthBuffer: false }, unit = (2 * CLOSE / FINE) / DEEP * 65535
    const rows = new THREE.WebGLRenderTarget(PATCH, FINE, whole), all = new THREE.WebGLRenderTarget(PATCH * 2, PATCH * 2, whole); all.scissorTest = true
    const [across, down] = judges(), { slant, corner } = across.uniforms; across.uniforms.from.value = closeTarget.depthTexture; down.uniforms.from.value = rows.texture
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const sheet = new THREE.Mesh(g, across), s = new THREE.Scene(); sheet.frustumCulled = false; s.add(sheet)
    return { rows, all, across, down, sheet, s, slant, corner, unit, flat: new THREE.Camera() }
  })()
  // the fine picture is read here as it is; everywhere else through the graphics chip's own comparison, which is quick, and soft between its points
  const gl = renderer.getContext(), raw = on => { if (!comparesItself()) return; renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(closeTarget.depthTexture).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, on ? gl.NONE : gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, on ? gl.NEAREST : gl.LINEAR) }
  const v = verdict, { autoClear } = renderer; renderer.autoClear = false; raw(true)
  SLOPES.forEach(([a, b], k) => {
    v.sheet.material = v.across; v.slant.value = a * v.unit; renderer.setRenderTarget(v.rows); renderer.render(v.s, v.flat)
    v.corner.value.set(k % 2 * PATCH, (k >> 1) * PATCH); v.all.viewport.set(v.corner.value.x, v.corner.value.y, PATCH, PATCH); v.all.scissor.copy(v.all.viewport); v.sheet.material = v.down; v.slant.value = b * v.unit; renderer.setRenderTarget(v.all); renderer.render(v.s, v.flat)
  })
  raw(false); renderer.setRenderTarget(null); renderer.autoClear = autoClear; shared.closeJudged.value = v.all.texture
}
export function closeShade(renderer, scene, x, z, hidden, leaves) {
  if (!closeTarget) {
    closeTarget = new THREE.WebGLRenderTarget(FINE, FINE, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RedFormat }); closeTarget.depthTexture = deepPicture(FINE, FINE)
    shared.closeDepth.value = closeTarget.depthTexture
  }
  closeEye.position.set(x, 0, z).addScaledVector(SUN, DEEP * 0.6); closeEye.lookAt(x, 0, z); closeEye.updateMatrixWorld()
  see(closeEye, { x, z }); sunPicture(renderer, scene, closeEye, closeTarget, hidden, leaves)
  shared.closeMatrix.value.multiplyMatrices(closeEye.projectionMatrix, closeEye.matrixWorldInverse); shared.closeOn.value = 1; judge(renderer)
}
const CLOSE_SUN = `
  uniform highp DEEP closeDepth; uniform highp usampler2D closeJudged; uniform mat4 closeMatrix; uniform float closeOn;
  // how much of the sun reaches a spot near the visitor: x the part, y how far this fine picture is to be trusted there. Its edge is soft by as
  // much as the sun is wide, seen past whatever stands in its way: sharp under a car, a hand's breadth at the end of a pole's shadow
  vec2 closeSun(vec3 p, vec3 n) {
    if (closeOn < 0.5) return vec2(1.0, 0.0);
    // a ledge is only two or three points of the picture deep: the wall at its back must not count as standing in its sun
    vec3 q = (closeMatrix * vec4(p + n * 0.030 + SUNWARD * (n.y > 0.6 && p.y > 0.16 ? 0.050 : 0.012), 1.0)).xyz * 0.5 + 0.5; float trust = smoothstep(0.0, 0.06, min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y))) * step(q.z, 1.0); if (trust <= 0.0) return vec2(1.0, 0.0);
    // what judge() found out beforehand: nothing in the way, or everything; else how far off the farthest thing in the way is
    int facing = n.z > 0.99 ? 0 : n.x > 0.99 ? 1 : n.y > 0.99 ? 2 : 3; vec2 patch_ = q.xy * ${PATCH}.0, tilt = facing == 0 ? ${vec2(SLOPES[0])} : facing == 1 ? ${vec2(SLOPES[1])} : facing == 2 ? ${vec2(SLOPES[2])} : vec2(0.0);
    vec2 kept = vec2(texelFetch(closeJudged, ivec2(patch_) + ivec2(facing & 1, facing >> 1) * ${PATCH}, 0).rg); float deep = q.z * 65535.0 - dot(tilt, fract(patch_) - 0.5) * ${((2 * CLOSE / PATCH) / DEEP * 65535).toFixed(4)};
    if (deep <= kept.x + 4.0) return vec2(1.0, trust); if (deep > kept.y + 4.0) return vec2(0.0, trust);
    if (facing == 3) tilt = vec2(dot(n, ${vec(ACROSS.toArray())}), dot(n, ${vec(UPWARD.toArray())})) / max(dot(n, SUNWARD), 0.3);
    float turn = 6.2832 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))), c = cos(turn), s = sin(turn), wide = clamp((deep - kept.x) * ${(DEEP / 65535 * 0.0055).toFixed(8)}, 0.014, 0.10) / ${2 * CLOSE}.0, lit = 0.0; int looks = wide < ${(0.022 / (2 * CLOSE)).toFixed(6)} ? 4 : 8;
    // one spiral of looks, turned as a whole by a different angle in every pixel
    const vec2 SPIRAL[8] = vec2[8](${Array.from({ length: 8 }, (_, i) => vec2([Math.cos(i * 2.39996) * Math.sqrt(i + 0.5), Math.sin(i * 2.39996) * Math.sqrt(i + 0.5)])).join(', ')}); mat2 way = mat2(c, s, -s, c) * (wide / sqrt(float(looks)));
    // (counted to a fixed number, always: a loop whose end the browser can't be sure of is guarded in a way that slows the whole shader down threefold)
    for (int i = 0; i < 8; i++) { if (i >= looks) break; vec2 o = way * SPIRAL[i]; lit += deepAt(closeDepth, vec3(q.xy + o, q.z - 0.00008 + dot(tilt, o) * ${(2 * CLOSE / DEEP).toFixed(4)})); }
    return vec2(lit / float(looks), trust);
  }`

// what glass and chrome reflect: the street itself, taken from the crossing and from the middle of each of its four streets, and laid
// out as five panoramas under one another
// (none within five metres of a parked car: from nearer by it is drawn out over road and house fronts into a black fan)
export const STANDS = [[-8, 2, -23], [-8.8, 2, -78], [-66, 2, -24.4], [-9, 2, 30], [44, 2, -24.4]]
const paperer = () => new THREE.ShaderMaterial({
  uniforms: { side: { value: null }, view: { value: new THREE.Matrix4() } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'varying vec2 at; uniform sampler2D side; uniform mat4 view; void main() { float a = at.x * 6.28319, e = at.y * 1.7 - 0.5; vec4 q = view * vec4(-sin(a) * cos(e), sin(e), cos(a) * cos(e), 0.0); if (q.w <= 0.0 || max(abs(q.x), abs(q.y)) > q.w) discard; gl_FragColor = vec4(textureLod(side, q.xy / q.w * 0.5 + 0.5, 0.0).rgb, 1.0); }'
})
export function reflectStreet(renderer, scene) {
  // drawn on the canvas itself, which nobody sees yet, and copied from there: for a target of any other kind, even one that only keeps its colours in another
  // order, the graphics chip would have to make every shader ready a second time. (So its colours are encoded for the screen; seenFrom() decodes them)
  const { domElement } = renderer, wide = Math.min(384, domElement.width, domElement.height), one = wide / renderer.getPixelRatio()
  const side = new THREE.FramebufferTexture(wide, wide), all = new THREE.WebGLRenderTarget(1024, 1280, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping })
  side.minFilter = side.magFilter = THREE.LinearFilter; all.scissorTest = true
  const look = new THREE.PerspectiveCamera(90.6, 1, 0.3, 3000), view = new THREE.Matrix4(), { autoClear } = renderer
  // one side of the box round the stand at a time, each laid where it belongs in the panorama
  const paper = paperer(), full = renderer.getViewport(new THREE.Vector4()); paper.uniforms.side.value = side; paper.uniforms.view.value = view; renderer.setScissorTest(true)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const sheet = new THREE.Mesh(g, paper), s = new THREE.Scene(), flat = new THREE.Camera(); sheet.frustumCulled = false; s.add(sheet)
  STANDS.forEach((p, i) => {
    all.viewport.set(0, i * 256, 1024, 256); all.scissor.set(0, i * 256, 1024, 256)
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
      look.position.set(...p); look.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); look.lookAt(p[0] + d[0], p[1] + d[1], p[2] + d[2]); look.updateMatrixWorld()
      see(look, look.position); renderer.autoClear = true; renderer.setRenderTarget(null); renderer.setViewport(0, 0, one, one); renderer.setScissor(0, 0, one, one); renderer.render(scene, look); renderer.copyFramebufferToTexture(side)
      view.copy(look.matrixWorldInverse).setPosition(0, 0, 0).premultiply(look.projectionMatrix); renderer.autoClear = false; renderer.setRenderTarget(all); renderer.render(s, flat)
    }
  })
  renderer.autoClear = autoClear; renderer.setRenderTarget(null); renderer.setScissorTest(false); renderer.setViewport(full); renderer.setScissor(full); side.dispose(); paper.dispose(); g.dispose(); shared.street.value = all.texture
}

// for early.js: all the shaders that work pictures out. first: what lookAhead() needs; alone: drawn over a sheet of their own, in colours of a byte each; numbers:
// the same, but writing something else; whole: worn by the whole town at once
const plain = () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), nudged = nudge => {
  const m = plain(); m.onBeforeCompile = shader => {
    shader.uniforms.nudge = nudge
    shader.vertexShader = 'uniform vec2 nudge;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.xy += nudge * gl_Position.w;')
  }
  return m
}
export const passes = () => ({ targets: [exact, grown], first:[dicer(), ...groundHands(), shelf()], alone: [paperer(), ...lamps(PLATE_TALL)], numbers: [sunner(), ...judges(), nudged({ value: new THREE.Vector2() })], whole: [plain(), surveyor(1), silhouette()] })
// and what can be drawn before there is a town
export function lookAhead(renderer) { rollDice(renderer); layGround(renderer); stockShops(renderer) }

export const clippings = []          // the men in the photo, for life.js to dress others from: where they are in it, and the pixels
export async function loadPlate(renderer, photo) {
  const load = async url => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t }
  const crop = async () => {
    const image = photo ?? await new THREE.ImageLoader().loadAsync('reference.jpg'), c = document.createElement('canvas'); c.width = 4096; c.height = 3072 - PLATE_TOP; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, -PLATE_TOP); clippings.push(...[[880, 2330, 140, 224], [3730, 2360, 64, 126]].map(([x, y, w, h]) => ({ x, y, w, h, data: g.getImageData(x, y - PLATE_TOP, w, h) })))          // (willReadFrequently keeps this canvas off the graphics chip, where it would have to wait for all the shaders)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.onUpdate = () => { c.width = c.height = 1 }; renderer.initTexture(t); return t          // once it is on the graphics chip the canvas can go: at once, forty megabytes that need not be there while the town is built
  }
  const [plate, brick] = await Promise.all([crop(), load('tex/brick.jpg')])
  shared.plate.value = plate; shared.brick.value = brick
}

// what stands in front of what, seen from the photo's camera; once is enough for things that never move
// slim: the shapes of everything that stands in front of walls, one after another, each drawn again shifted a few pixels every way to grow it
export function aimPlate() {
  photoCamera(eye); eye.near = NEAREST; eye.far = FARTHEST
  { const e = eye.projectionMatrix.elements; e[10] = -(FARTHEST + NEAREST) / (FARTHEST - NEAREST); e[14] = -2 * FARTHEST * NEAREST / (FARTHEST - NEAREST); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert() }
  shared.plateMatrix.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  shared.plateEye.value.copy(eye.position); shared.plateNear.value = eye.near; shared.plateFar.value = eye.far
}
export function measureDepth(renderer, scene, slim) {
  const nudge = { value: new THREE.Vector2() }, moved = nudged(nudge), alone = new THREE.Scene(), { autoClear } = renderer
  scene.overrideMaterial = plain()
  renderer.setRenderTarget(exact); renderer.clear(); renderer.render(scene, eye)
  renderer.setRenderTarget(grown); renderer.clear(); renderer.render(scene, eye)
  scene.overrideMaterial = null; renderer.autoClear = false
  const mesh = new THREE.Mesh(undefined, moved); mesh.frustumCulled = false; alone.add(mesh)
  for (const shape of slim) {
    mesh.geometry = shape; for (const r of [3, 7, 11]) for (let i = 0; i < 8; i++) { nudge.value.set(Math.cos(i * Math.PI / 4) * r * 2 / 4096, Math.sin(i * Math.PI / 4) * r * 2 / 3072); renderer.render(alone, eye) }
    shape.deleteAttribute('position'); shape.dispose()          // (its corners belong to the town and stay)
  }
  renderer.autoClear = autoClear; renderer.setRenderTarget(null)
}

// the lettered windows of the left front, the Lobby Bar's, the café's, the barber's and that of the ROOMS, and the one left of the door at the corner: where each begins and ends along the
// street, and its middle; from photo pixels
const PANES = [280, 590, 900, 1230, 1385, 1650, 1905].map(px => hit(px, 2330, 'z', FZ).x.toFixed(2)), MIDDLES = [409, 710, 1160, 1324, 1775].map(px => hit(px, 2330, 'z', FZ).x.toFixed(2))

// graze: how squarely the camera must have seen a surface before its photo is worth using
// kind: what the surface is made of where the photo can't say, one or more words:
//   GROUND gravel grain, and its own lit road where the photo is too coarse; WALK adds slabs and joints
//   BRICK laid from the straightened piece of the left façade; PAINT worn paint; WOOD old varnish; CHIPPED kerb paint; BOARD lapped boards
//   STRIPE awning cloth; GLASS rooms behind panes; GLOSS, CHROME reflect the street; THING small rounded things
//   SWAY cloth that stirs; NEAR joinery of its own for close to; INK lettering, there only where the photo's own is not
//   COPY an invented surface made of a piece of the photographed ones
//   LOW the photo is good for it even when it saw it nearly edge on, as it did all that lies on the ground
// The graphics chip takes a tenth of a second to make one of these shaders ready, the first time a page is opened, and most of that goes into what they all
// have in common. So kinds that are nearly the same share one, and once the light is settled one mesh too: which of them a surface is then stands in the
// fourth byte of its corners' colour. In the shader GLASS is defined where all of a family is glass and HAS_GLASS where any of it is, and IS_GLASS asks
const FAMILIES = [
  ['', 'THING', 'THING RUST', 'THING RUBBER', 'FARSIDE', 'PAINT', 'PAINT THING', 'PAINT THING LOW', 'PAINT THING CHIPPED LOW', 'PAINT FARSIDE', 'PAINT WOOD', 'BOARD PAINT', 'WOOD'],
  ['BRICK', 'BRICK OLD', 'BRICK FARSIDE'], ['SWAY', 'STRIPE SWAY'], ['GLASS', 'GLASS THING'], ['GLOSS', 'GLOSS STEEL', 'CHROME'], ['GLOSS CABIN', 'GLOSS LENS'], ['COPY', 'COPY GLASS'], ['GROUND', 'GROUND WALK']
]
const WORDS = ['GROUND', 'WALK', 'KERB', 'BRICK', 'OLD', 'FARSIDE', 'PAINT', 'WOOD', 'CHIPPED', 'BOARD', 'STRIPE', 'SWAY', 'GLASS', 'ROOM', 'THING', 'LOW', 'RUST', 'RUBBER', 'GLOSS', 'STEEL', 'CABIN', 'LENS', 'CHROME', 'INK', 'COPY']
const familyOf = ({ map, userData: { kind } }) => (map ? null : FAMILIES.find(f => f.includes(kind))) ?? [kind], says = (kind, word) => kind.split(' ').includes(word)
// (never a flat varying: OpenGL takes such a value from a triangle's last corner and Metal from its first, so the browser would write the whole list
// of corners anew for every lump of every picture. This one is the same at all three corners and needs only rounding)
const wordsOf = family => 'varying float vSort;\n' + WORDS.map(w => {
  const which = family.reduce((s, kind, i) => says(kind, w) ? s | 1 << i : s, 0), every = which === (1 << family.length) - 1
  return `#define IS_${w} ${every ? 'true' : which ? `(((${which} >> int(vSort + 0.5)) & 1) != 0)` : 'false'}\n${which ? `#define HAS_${w}\n` : ''}${every ? `#define ${w}\n` : ''}`
}).join('') + '#define IS_SMALL (IS_GLOSS || IS_CHROME || IS_THING)\n#if defined(HAS_GLOSS) || defined(HAS_CHROME)\n#define SHINY\n#endif\n'
export function wearPhoto(material, graze = 0.08, kind = '') {
  Object.assign(material.userData, { kind, graze })
  material.onBeforeCompile = shader => {
    const words = wordsOf(familyOf(material))
    Object.assign(shader.uniforms, shared, { graze: { value: graze } }, kind.includes('COPY') ? { plateDepth: always } : {})
    // nothing of Three's own shader is kept but its handling of a picture on the surface: the light is all worked out here
    shader.vertexShader = `${words}
        #include <common>
        #include <uv_pars_vertex>
        varying vec3 vPlace, vOut; attribute vec4 dye; varying vec3 vDye; ${LIT_VERTEX}
        #ifdef SWAY
        attribute float sway, run; uniform float time; varying float vRun, vSway;
        #endif
        #ifdef COPY
        attribute vec3 from; attribute vec4 tint, base; varying vec3 vFrom; varying vec4 vTint, vBase;
        #endif
        #ifdef ROOM
        attribute vec4 pane, shop, fill; varying vec4 vPane, vShop, vFill;
        #endif
        #if defined(HAS_CABIN) || defined(HAS_LENS)
        attribute vec4 car; varying vec4 vCar;
        #endif
        #ifdef HAS_CHROME
        attribute vec2 lay; varying vec2 vLay;
        #endif
        #ifdef GROUND
        uniform sampler2D road, loose, slab; varying vec4 vRoad, vLoose, vSlab;
        #endif
        void main() {
        #ifdef GROUND
        // each piece of ground's own middling colour, the last and smallest version of its picture
        vRoad = max(textureLod(road, vec2(0.5), 10.0), 0.05); vLoose = max(textureLod(loose, vec2(0.5), 10.0), 0.05); vSlab = max(textureLod(slab, vec2(0.5), 10.0), 0.05);
        #endif
        #include <uv_vertex>
        vDye = dye.rgb * dye.rgb * 2.0; vSort = dye.a * 255.0;
        // the picture stays on the cloth when the cloth moves
        vec3 transformed = position; vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz; vOut = mat3(modelMatrix) * normal; readLight();
        #ifdef COPY
        vFrom = from; vTint = tint; vBase = base;
        #endif
        #ifdef ROOM
        vPane = pane; vShop = shop; vFill = fill;
        #endif
        #if defined(HAS_CABIN) || defined(HAS_LENS)
        vCar = car;
        #endif
        #ifdef HAS_CHROME
        vLay = lay;
        #endif
        #ifdef SWAY
        vRun = run; vSway = sway; float gust = 0.55 + 0.45 * sin(time * 0.31 + position.x * 0.05);
        transformed += normal * sway * gust * 0.022 * (sin(time * 1.5 + position.x * 1.1 + position.z * 1.1) + 0.5 * sin(time * 3.7 + position.x * 2.9 - position.z * 2.3));
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
        }`
    shader.fragmentShader = `${words}
        ${deepWords()}
        varying vec3 vDye;
        #define diffuse vDye
        #include <common>
        #include <uv_pars_fragment>
        #include <map_pars_fragment>
        varying vec3 vPlace, vOut;
        #define vViewPosition (vPlace - cameraPosition)
        // how the place changes from this pixel to the next: asked once, at the very beginning, because inside a branch there is no telling
        vec3 px_, py_, span_, flat_; float runs_;
        // what own() finds out: the surface's colour, how worn it is, what its stones do to the sunlight, and to a photograph too coarse to hold them
        vec4 diffuseColor; vec3 wear_, grit, tone_; float sunOn, toned_, whole_, hale_, rich_, deep_ = 1.0;          // tone_: a photographed board's own clean tone, see joinery(); deep_: what the film leaves of its light in shade; hale_: how much sounder its paint is than elsewhere; rich_: how much colour film adds, see AIR
        uniform float time;
        float home(vec3 p) { return step(-39.3, p.x) * step(p.x, ${(FX + 3).toFixed(2)}) * step(-66.0, p.z) * step(p.z, ${(FZ + 3).toFixed(2)}); }          // the block in the photograph
         // toned_: how much of the surface's tone the photo has given it; whole_: how much of its broad wear is its own to draw, and not the photo's
        #ifdef COPY
        varying vec3 vFrom; varying vec4 vTint, vBase;
        #else
        #define vFrom vPlace
        #endif
        #ifdef SWAY
        varying float vRun, vSway;
        #endif
        uniform sampler2D plate, noise; uniform highp DEEP plateDepth; uniform mat4 plateMatrix;
        uniform vec3 plateEye; uniform float plateNear, plateFar, graze, framed;
        ${LIGHT}
        ${LIT_FRAGMENT}
        ${CLOSE_SUN}
        // the photo at a place in its frame, at a chosen fineness
        vec3 photo(vec2 uv, float level) { return textureLod(plate, vec2(uv.x, uv.y * ${PLATE_TALL.toFixed(6)}), level).rgb; }
        // the same enlarged without steps or squares: a cubic curve through its points, in four reads
        vec3 photoSoft(vec2 uv, float level) {
          vec2 full = vec2(4096.0, 3072.0) / exp2(floor(level)), p = uv * full - 0.5, f = fract(p), i = p - f, e = 1.0 - f, w0 = e * e * e / 6.0, w3 = f * f * f / 6.0, w1 = (4.0 - 3.0 * f * f * (2.0 - f)) / 6.0, g0 = w0 + w1, a = (i - 0.5 + w1 / g0) / full, b = (i + 1.5 + w3 / (1.0 - g0)) / full;
          return mix(mix(photo(b, level), photo(vec2(a.x, b.y), level), g0.x), mix(photo(vec2(b.x, a.y), level), photo(a, level), g0.x), g0.y);
        }
        // did the photo's camera see as far as w there? A soft yes or no, even between the points of the depth picture
        float clearAt(vec2 uv, float w) { return deepAt(plateDepth, vec3(uv, plateFar / (plateFar - plateNear) * (1.0 - plateNear / max(w, 0.01)))); }
        float dice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        ${SOFT}
        #ifdef GROUND
        ${GROUND_HEAD}
        #endif
        #if defined(HAS_PAINT) || defined(COPY)
        float flaking(vec2 q) { return soft(q * vec2(11.0, 7.0) + 3.0) * 0.43 + soft(q * vec2(38.0, 21.0)) * 0.30 + soft(q * vec2(113.0, 71.0)) * 0.17 + soft(q * vec2(331.0, 240.0)) * 0.10; }
        // where paint lets go: not everywhere a little, but here a whole family of chips and there a yard without one. Hands get at it at one height and shoes at another
        float letsGo(vec2 q, float y) { return smoothstep(0.50, 0.74, soft(q * vec2(1.7, 1.1) + 50.0) + 0.16 * exp(-pow((y - 1.12) / 0.20, 2.0)) + 0.20 * smoothstep(0.50, 0.22, y)); }
        // from arm's length: what a brush, fifty summers and other people's boxes have done to it. Dims or lights the paint; light comes from above
        vec3 handled(vec3 colour, vec3 p, vec3 n, vec2 q, float close, float flake, float low) {
          // strokes of the brush, along the board; the grain of the wood under it, which has opened in places
          float brush = soft(vec2(q.x * 230.0, q.y * 6.0)) * 0.55 + soft(vec2(q.x * 520.0 + 3.0, q.y * 15.0)) * 0.45, bend = 1.6 * soft(q * vec2(3.0, 1.1));
          // (as fine as a phone shows it at arm's length: a split is two or three millimetres wide and has an edge, a bristle's mark is thinner still)
          float grain = soft(vec2(q.x * 235.0 + bend * 2.0, q.y * 2.7)) * 0.62 + soft(vec2(q.x * 560.0 + bend * 3.0, q.y * 6.0)) * 0.38, open = smoothstep(0.745, 0.775, grain) * smoothstep(0.42, 0.62, soft(q * vec2(8.0, 1.7) + 21.0)), lip = smoothstep(0.67, 0.74, grain) - smoothstep(0.745, 0.775, grain);
          colour *= 1.0 + close * (0.13 * (soft(vec2(q.x * 1150.0, q.y * 21.0)) - 0.5) + 0.10 * (soft(q * vec2(900.0, 640.0)) - 0.5) - 0.10 * smoothstep(0.80, 0.92, soft(q * vec2(330.0, 270.0) + 7.0)));
          // (it had fine crooked cells, too, drawn along the middle of a noise: lines like those on a map. Paint splits along the grain, and that is all it does now)
          colour *= (0.90 + 0.20 * brush) * (1.0 - 0.62 * open * close) * (1.0 + 0.16 * lip);
          // runs that set before they reached the bottom: a thread with a bead on its end, lit on one side
          vec2 r = vec2(q.x * 17.0, q.y * 1.35); float id = floor(r.x), start = dice(vec2(id, 5.0)), v = fract(r.y + start), wide = 0.045 + 0.05 * smoothstep(0.45, 0.38, v), x = (fract(r.x) - 0.3 - 0.4 * dice(vec2(id, 8.0)) + 0.04 * soft(vec2(q.y * 9.0, id))) / wide;
          float run = step(0.66, dice(vec2(id, floor(r.y + start)))) * smoothstep(0.32, 0.38, v) * smoothstep(0.98, 0.70, v) * smoothstep(1.0, 0.6, abs(x)); colour *= 1.0 + 0.20 * run * x - 0.05 * run;
          // the edge of what has flaked off throws a thread of shadow, and its lower edge catches the light
          float under = flaking(q + vec2(0.0, 0.0035)); colour *= 1.0 + clamp((flake - under) * 7.0, -0.30, 0.22) * smoothstep(-0.014, 0.002, flake - 0.765 - hale_ + low) * smoothstep(0.045, 0.02, flake - 0.765 - hale_ + low);          // (only at the rim of a real chip: further out it drew the noise itself)
          // knocks, scrapes and the grease of hands at the height hands are
          vec2 at = q * 19.0, cell = floor(at), d = fract(at) - 0.3 - 0.4 * vec2(dice(cell + 2.0), dice(cell + 4.0)); float size = 0.05 + 0.13 * pow(dice(cell + 6.0), 3.0), dent = length(d * vec2(1.0, 0.6 + 0.8 * dice(cell + 8.0))) + 0.05 * (soft(q * 160.0) - 0.5);
          float scrape = smoothstep(0.80, 0.86, soft(vec2(q.x * 6.0 + q.y * 3.0, q.y * 160.0 - q.x * 60.0))) * smoothstep(0.55, 0.75, soft(q * 3.7 + 17.0));
          colour *= 1.0 - step(dice(cell + 10.0), 0.13) * smoothstep(size, size - 0.03, dent) * (0.30 + 0.9 * clamp(d.y / size, -0.3, 0.4));          // dents: dark above, light below
          colour = mix(colour, colour * 1.25 + 0.03, 0.40 * scrape); colour *= 1.0 - 0.17 * exp(-pow((p.y - 1.15) / 0.28, 2.0)) * smoothstep(0.35, 0.7, soft(q * vec2(5.0, 3.0)));
          return colour;
        }
        // old paint outdoors: faded in patches, streaked by rain, dirty near the ground
        vec3 worn(vec3 colour, vec3 p, vec3 n) {
          vec2 q = abs(n.y) > 0.6 ? p.xz : vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y); float fine = length(abs(n.y) > 0.6 ? span_.xz : vec2(abs(n.x) > abs(n.z) ? span_.z : span_.x, span_.y)), close = smoothstep(0.009, 0.0028, fine), low = 0.10 * exp(-max(p.y - 0.1, 0.0) * 1.8);
          float patches = soft(q * 1.3) * 0.5 + soft(q * 5.0) * 0.3 + soft(q * 23.0) * 0.2;
          float rain = soft(vec2(q.x * 14.0, q.y * 0.7)) * 0.6 + soft(vec2(q.x * 47.0, q.y * 1.9)) * 0.4;
          float dirt = 1.0 - 0.42 * whole_ * exp(-max(p.y - 0.1, 0.0) * 3.2) * (0.5 + soft(q * vec2(6.0, 9.0)));
          colour = mix(colour, vec3(dot(colour, vec3(0.33))) * vec3(1.12, 1.0, 0.93), 0.20 * whole_ * smoothstep(0.45, 0.8, soft(q * 0.8 + 5.0)));      // bleached where the sun has had it longest
          // it has cracked along the grain and flaked off, most of all low down, to the grey wood under it
          float flake = 0.0, gone = 0.0; if (fine < 0.02) { flake = flaking(q); low += 0.12 * letsGo(q, p.y) - 0.085; gone = smoothstep(0.0, 0.03, flake - 0.765 - hale_ + low) * smoothstep(0.02, 0.006, fine); }
          colour *= mix(0.90, mix(0.72, 1.16, patches) * mix(0.84, 1.07, rain), whole_); if (close > 0.0) colour = mix(colour, handled(colour, p, n, q, close, flake, low), close);
          if (gone > 0.0) colour = mix(colour, vec3(0.27, 0.215, 0.165) * (0.7 + 0.6 * soft(vec2(q.x * 90.0, q.y * 7.0))), gone * 0.6); colour *= dirt;
          // dust lies on every ledge, thickest at the back where nobody wipes
          if (n.y > 0.6) colour = mix(colour, vec3(0.315, 0.232, 0.150) * (0.8 + 0.4 * soft(q * 130.0)), 0.25 + 0.40 * smoothstep(0.3, 0.7, soft(q * 7.0) * 0.6 + soft(q * 43.0) * 0.4));
          return colour;
        }
        #endif
        #if (defined(HAS_PAINT) || defined(HAS_WOOD)) && !defined(COPY)
        // a photographed board seen from near by: its paint in the photo's tone, its arrises rounded by seven coats, catching light on the one side and losing it on the other, knocked
        // bare here and there; and the dark seam where it meets the wall
        vec3 joinery(vec3 colour, vec3 sunny, vec3 sky) {
          vec4 r = rimHere(); float fine = 0.5 * (length(px_) + length(py_)), e = min(min(r.x, r.y), min(r.z, r.w)), q = vPlace.x + vPlace.z + 1.7 * vPlace.y; float full = max(dot(normalize(vOut), SUNWARD), 0.0) * SUNLIT.g, sunlit = full > 0.02 ? clamp(sunny.g / full, 0.0, 1.0) : 0.0; vec3 light = sunny + sky * mix(deep_, 1.0, sunlit); float lift = 0.0;
          if (e < 0.03 && fine < 0.012) {
            float soft_ = 0.0035 + fine, thin = min(1.0, 0.0035 / fine + 0.25); vec4 on = smoothstep(vec4(soft_), vec4(0.0), r) * thin; vec3 t = vec3(flat_.z, 0.0, -flat_.x);
            float side = dot(t, SUNWARD); lift = dot(on, vec4(-side, side, -SUNWARD.y, SUNWARD.y));
            // (one size of bite at even distances was a row of little leaves. Now few and of every size: one as long as a finger, crumbs beside it, and then nothing for a yard)
            float where_ = smoothstep(0.30, 0.85, letsGo(vec2(q, vPlace.y * 0.6 + 7.0), vPlace.y)) * smoothstep(0.40, 0.60, soft(vec2(q * 1.3 + 40.0, floor((vPlace.x + vPlace.z) * 6.0) * 3.7))), jag = 0.0030 * (soft(vec2(q * 290.0, e * 330.0)) - 0.5) + 0.0024 * (soft(vec2(q * 97.0, 4.0)) - 0.5);
            float bite = where_ * step(0.05, min(r.x + r.y, r.z + r.w)) * max(0.0125 * smoothstep(0.62, 0.92, soft(vec2(q * 8.3, 3.0))) * (0.55 + 0.6 * soft(vec2(q * 41.0, 1.0))), 0.0048 * smoothstep(0.70, 0.90, soft(vec2(q * 61.0, 12.0)))); bite = max(bite + jag * step(0.0008, bite), 0.0);
            colour = mix(colour, mix(vec3(0.200, 0.142, 0.112), colour, 0.25) * (0.75 + 0.5 * soft(vPlace.xy * 210.0 + vPlace.z * 190.0)), 0.85 * (1.0 - smoothstep(bite - fine, bite + fine, e)) * step(0.0005, bite));
          }
          // nails along both edges of a board, set in and painted over; the paint has sunk round some, and rust weeps from others
          if (fine < 0.0022 && abs(flat_.y) < 0.5) {
            bool up_ = r.x + r.y < r.z + r.w; float wide_ = up_ ? r.x + r.y : r.z + r.w, in_ = up_ ? min(r.x, r.y) : min(r.z, r.w), run = (up_ ? vPlace.y : vPlace.x + vPlace.z) / 0.37 + 0.3, id = floor(run), luck_ = dice(vec2(id, floor((up_ ? vPlace.x + vPlace.z : vPlace.y) * 9.0)));
            if (wide_ > 0.045) {
              vec2 o = vec2(in_ - 0.019, (fract(run) - 0.35 - 0.3 * luck_) * 0.37); float away_ = length(o), head = smoothstep(0.0036 + 0.5 * fine, 0.0036 - 0.5 * fine, away_), ring_ = smoothstep(0.0024, 0.0, abs(away_ - 0.0038)), fall = up_ ? -o.y : 1.0;
              colour *= 1.0 - (0.30 * ring_ + 0.16 * head) * (0.6 + 0.6 * luck_) + 0.16 * head * clamp(o.y / 0.0036, -1.0, 1.0);
              if (luck_ > 0.55) colour = mix(colour, colour * vec3(0.80, 0.52, 0.34), 0.75 * max(head, step(0.0, fall) * smoothstep(0.0045, 0.0005, abs(o.x + 0.002 * (soft(vec2(o.y * 90.0, id)) - 0.5))) * smoothstep(0.075 * luck_, 0.0, fall)));
            }
          }
          // what the photo shows on every board of these fronts: grey runs from the sills, pale scratches down the grain, cloudy patches where it was scrubbed, and a dark splashed foot
          if (abs(flat_.y) < 0.5) {
            float u = vPlace.x + vPlace.z, y = vPlace.y, runs = soft(vec2(u * 9.0, y * 0.55 + 3.0)) * 0.55 + soft(vec2(u * 31.0, y * 1.1)) * 0.45, cloud = soft(vec2(u * 1.9, y * 2.3) + 11.0) * 0.5 + soft(vec2(u * 5.3, y * 6.1)) * 0.3 + soft(vec2(u * 17.0, y * 19.0)) * 0.2;
            float scratch = smoothstep(0.74, 0.88, soft(vec2(u * 88.0 + 0.8 * soft(vec2(u * 3.0, y * 2.0)), y * 2.6)) * 0.72 + soft(vec2(u * 260.0, y * 9.0)) * 0.28) * smoothstep(0.42, 0.62, soft(vec2(u * 2.7, y * 1.3) + 5.0)) * smoothstep(0.012, 0.004, fine);
            colour *= mix(0.92, 1.045, smoothstep(0.22, 0.72, runs)) * mix(0.82, 1.15, smoothstep(0.28, 0.72, cloud)); colour = mix(colour, colour * 1.45 + vec3(0.022, 0.018, 0.016), 0.75 * scratch);          // (paler, but still of its own paint: grey ones took the red out of a whole front)
            colour *= mix(vec3(1.0), vec3(0.58, 0.54, 0.50), smoothstep(0.34, 0.12, y + 0.16 * (runs - 0.5) + 0.10 * (cloud - 0.5)) * 0.75);
          }
          // (facing along the wall: a side of something that stands on it)
          float proud = 1.0; if (vPlace.z > ${(FZ - 0.4).toFixed(3)} && abs(flat_.x) > 0.7 && vPlace.x < ${(FX - 0.4).toFixed(3)}) proud = vPlace.z - ${FZ.toFixed(3)}; else if (abs(flat_.z) > 0.7 && vPlace.x > ${(FX - 0.2).toFixed(3)}) proud = vPlace.x - ${FX.toFixed(3)};
          if (proud > -0.004) light *= 1.0 - 0.62 * smoothstep(0.014 + fine, 0.0, proud) * min(1.0, 0.012 / fine) - 0.20 * smoothstep(0.07, 0.0, proud);
          // (the film's contrast is in deep_ already, as light.js measured it: under the awning the photo has red paint at a tenth of what it is in the sun, though white paint there is at a third)
          vec3 c = colour * light * (1.0 + 0.55 * lift); vec3 over = max(c - 0.74, 0.0); return min(c, 0.74) + 0.26 * (1.0 - exp(-over / 0.26));          // pale paint in full sun bends over towards white, as on film
        }
        #endif
        #if defined(HAS_GLASS) || defined(SHINY)
        uniform sampler2D street;
        // what is seen from p looking along r: followed to the ground, the far side of the street or the sky, and looked up in the
        // panorama taken nearest to p, so that a window shows what really stands opposite
        vec3 fromStreet(vec2 at, float level) { return pow(textureLod(street, at, level).rgb, vec3(2.2)); }
        float pastCross(vec3 p) { vec2 off = abs(p.xz - vec2(-9.0, -24.0)); return max(off.x, off.y) - 21.0; }
        vec2 whereSeen(vec3 p, vec3 r, bool cross_) {
          vec2 off = p.xz - vec2(-9.0, -24.0); bool along = abs(off.x) > abs(off.y); float far = 40.0;
          int which = cross_ ? 0 : along ? (off.x < 0.0 ? 2 : 4) : (off.y < 0.0 ? 1 : 3);
          vec3 stand = ${STANDS.map((p, i) => (i < 4 ? `which == ${i} ? ` : '') + `vec3(${p.map(n => n.toFixed(1)).join(', ')})`).join(' : ')};
          if (cross_) far = 16.0;
          else if (along) { float wall = r.z > 0.0 ? -14.6 : -33.8, t = (wall - p.z) / (abs(r.z) < 0.01 ? 0.01 : r.z); if (t > 0.5 && p.y + r.y * t < 9.0) far = min(far, t); }
          else { float wall = r.x > 0.0 ? 0.1 : -18.2, t = (wall - p.x) / (abs(r.x) < 0.01 ? 0.01 : r.x); if (t > 0.5 && p.y + r.y * t < 9.0) far = min(far, t); }
          if (r.y < -0.01) far = min(far, p.y / -r.y);
          vec3 d = normalize(p + r * far - stand); float e = asin(clamp(d.y, -1.0, 1.0));
          return vec2(atan(-d.x, d.z) / 6.28319, (float(which) + clamp((e + 0.5) / 1.7, 0.02, 0.98)) / 5.0);
        }
        vec2 whereSeen(vec3 p, vec3 r) { return whereSeen(p, r, pastCross(p) < 0.0); }
        // from one panorama to the next over three metres of street, or a pane that stands on the border would be cut in two
        vec3 seenFrom(vec3 p, vec3 r, float level) {
          float past = pastCross(p); if (abs(past) >= 1.5) return fromStreet(whereSeen(p, r, past < 0.0), level);
          return mix(fromStreet(whereSeen(p, r, true), level), fromStreet(whereSeen(p, r, false), level), past / 3.0 + 0.5);
        }
        // for panes, which are large and looked at from near by: the same picture without the steps of its points (a cubic curve through them, in four reads), never blacker than
        // a part of the street's broad tone, for dust and the pane's second face always lay some light over it; and right below its stand, where everything is drawn out into a fan,
        // only that broad tone
        vec3 softStreet(vec2 at, bool far_) {
          float strip = floor(at.y * 5.0), v = at.y * 5.0 - strip; vec3 wide = fromStreet(vec2(at.x, (strip + clamp(v, 0.14, 0.86)) / 5.0), 5.3), veil = vec3(0.034, 0.036, 0.040);          // (veil: the light on dusty glass; nothing in it is quite black)
          float broad = max(0.30, smoothstep(0.17, 0.05, v)); if (far_) return mix(fromStreet(at, 1.7), wide, broad) + veil;          // from farther off nobody sees the steps
          vec2 full = vec2(512.0, 640.0), p = at * full - 0.5, f = fract(p), i = p - f, e = 1.0 - f, w0 = e * e * e / 6.0, w3 = f * f * f / 6.0, w1 = (4.0 - 3.0 * f * f * (2.0 - f)) / 6.0, g0 = w0 + w1, a = (i - 0.5 + w1 / g0) / full, b = (i + 1.5 + w3 / (1.0 - g0)) / full;
          vec3 c = mix(mix(fromStreet(b, 1.0), fromStreet(vec2(a.x, b.y), 1.0), g0.x), mix(fromStreet(vec2(b.x, a.y), 1.0), fromStreet(a, 1.0), g0.x), g0.y);
          return mix(c, wide, broad) + veil;
        }
        vec3 softFrom(vec3 p, vec3 r) {
          bool far_ = distance(p, cameraPosition) > 14.0; float past = pastCross(p); if (abs(past) >= 1.5) return softStreet(whereSeen(p, r, past < 0.0), far_);
          return mix(softStreet(whereSeen(p, r, true), far_), softStreet(whereSeen(p, r, false), far_), past / 3.0 + 0.5);
        }
        // old glass is not quite flat; how much of the street it gives back, by how squarely it is looked at. Where the visitor's own head,
        // hat and shoulders stand in it there is no street, and there one sees in
        vec4 mirrored(vec3 p, vec3 n, vec2 at) {
          // (panes higher up are older, and break what is in them into waves)
          vec3 v = normalize(p - cameraPosition), r = reflect(v, normalize(n + (p.y > 2.76 ? 0.015 : 0.007) * vec3(soft(at * 2.1) - 0.5, soft(at * 1.7 + 9.0) - 0.5 + 0.45 * (soft(at * vec2(7.0, 4.0) + 2.0) - 0.5), soft(at * 2.6 + 4.0) - 0.5)));
          vec2 back = cameraPosition.xz - p.xz; float t = max(dot(back, r.xz) / max(dot(r.xz, r.xz), 1e-4), 0.0), aside = length(back - r.xz * t), up = p.y + r.y * t - cameraPosition.y;
          // chin at -0.13, brim of the hat at 0.07, its crown up to 0.19
          float half_ = up < -0.11 ? 0.058 + 0.165 * smoothstep(-0.15, -0.31, up) : up < 0.062 ? 0.080 * sqrt(max(0.0, 1.0 - up * up / 0.021)) : up < 0.082 ? 0.150 : 0.090 - 0.10 * (up - 0.08);
          float me = 0.92 * smoothstep(half_ + 0.012, half_ - 0.012, aside) * smoothstep(0.195, 0.180, up);
          return vec4(mix(softFrom(p, r), vec3(0.020, 0.019, 0.020), me), 0.034 + 0.62 * pow(1.0 - clamp(-dot(v, n), 0.0, 1.0), 5.0));
        }
        #endif
        #ifdef ROOM
        ${ROOM_HEAD}
        #endif
        #if defined(HAS_CABIN) || defined(HAS_LENS)
        varying vec4 vCar;          // where the car's nose is, and which way it looks, as long as the car is; ten metres longer for a pickup
        #endif
        #ifdef HAS_CHROME
        // x: what is drawn on a band laid on the body, and how many metres from its middle line one is: 0.25 a seam, 0.5 the bead along the waist, 0.75 a bright strip,
        // below -0.25 the mat on a running board; 0 plain paint. y: shade of what stands close by, or, below nought, dust thrown up by a wheel. See cars.js
        varying vec2 vLay;
        // how much of a pixel px wide, d from the middle, lies between a and b: so a line fainter than a pixel gets fainter, and never breaks into dashes
        float covers(float d, float px, float a, float b) { return max(min(d + 0.5 * px, b) - max(d - 0.5 * px, a), 0.0) / px; }
        #endif
        #ifdef HAS_CABIN
        vec3 cabin(vec3 p, vec3 v, vec3 sunny, vec3 sky) {
          float L = length(vCar.zw); vec2 f = vCar.zw / L; bool truck = L > 8.0; if (truck) L -= 10.0;
          vec2 o = p.xz - vCar.xy, g = vec2(f.y, -f.x); vec3 a = vec3(dot(o, g), p.y, dot(o, f)), d = vec3(dot(v.xz, g), v.y, dot(v.xz, f)); d += vec3(1e-4) * (step(0.0, d) * 2.0 - 1.0);
          float front = -0.365 * L, back = -(truck ? 0.60 : 0.86) * L; vec3 t = (vec3(d.x > 0.0 ? 0.63 : -0.63, d.y > 0.0 ? 1.60 : 0.6, d.z > 0.0 ? front : back) - a) / d; float far = max(min(t.x, min(t.y, t.z)), 0.03); vec3 e = a + d * far;
          float s = -e.z / L, clear_ = 0.0, y = abs(e.y - (truck ? 1.415 : 1.357)), glow = dot(sky, vec3(0.3, 0.5, 0.2)); vec3 c = vec3(0.105, 0.095, 0.080) * mix(0.35, 1.0, smoothstep(0.7, 1.5, e.y));
          // which windows the look goes out by
          if (t.x <= min(t.y, t.z)) { vec3 k = truck ? vec3(abs(s - 0.492) - 0.050, 1.0, 1.0) : vec3(abs(s - 0.462) - 0.053, abs(s - 0.604) - 0.049, abs(s - 0.715) - 0.027); clear_ = smoothstep(0.004, -0.004, min(k.x, min(k.y, k.z))) * smoothstep(0.130, 0.115, y); }
          else if (t.z <= t.y) clear_ = d.z > 0.0 ? smoothstep(0.51, 0.48, abs(e.x)) * smoothstep(0.02, 0.035, abs(e.x)) * smoothstep(0.125, 0.105, y) : smoothstep(0.37, 0.34, abs(e.x)) * smoothstep(0.095, 0.08, abs(e.y - (truck ? 1.44 : 1.41)));
          c = mix(c * (glow * 0.55 + sunny * 0.05), seenFrom(p + v * far, v, 1.0) * vec3(0.72, 0.78, 0.73), clear_);
          // seat backs, rounded at their corners, and the steering wheel
          for (int i = 0; i < 2; i++) { if (truck && i == 1) break; float w = (-(i == 0 ? 0.545 : 0.77) * L - a.z) / d.z; if (w > 0.0 && w < far) { vec2 q = (a + d * w).xy; float top = 1.17 - 0.10 * pow(abs(q.x) / 0.62, 6.0); c = mix(c, vec3(0.17, 0.14, 0.11) * (0.7 + 0.3 * sin(q.x * 60.0) * sin(q.x * 60.0)) * (glow * 0.75 + sunny * 0.08) * mix(0.4, 1.0, smoothstep(0.75, 1.15, q.y)), smoothstep(0.01, -0.01, q.y - top)); } }
          { float w = (-0.415 * L + 0.0 - a.z) / d.z; if (w > 0.0 && w < far) { vec2 q = (a + d * w).xy - vec2(0.33, 1.10); float r = length(q * vec2(1.0, 1.15)); c = mix(c, vec3(0.012), max(smoothstep(0.018, 0.010, abs(r - 0.185)), step(r, 0.185) * smoothstep(0.014, 0.008, abs(q.y + 0.02)))); } }
          return c;
        }
        #endif
        #ifdef HAS_RUST
        // painted iron: chipped to the red metal, each chip weeping a brown run below it; rust round every joint, a dark splashed foot.
        // at: round it and up it, in metres
        float chipped(vec2 at) { return soft(at * vec2(17.0, 11.0)) * 0.50 + soft(at * vec2(46.0, 34.0) + 5.0) * 0.30 + soft(at * 131.0) * 0.20; }
        vec3 weathered(vec3 colour, vec2 at, vec3 p, vec3 n, float fine) {
          vec3 rust = mix(vec3(0.17, 0.066, 0.028), vec3(0.26, 0.125, 0.055), soft(at * 90.0)); float close = smoothstep(0.012, 0.003, fine);
          colour *= mix(0.68, 1.10, soft(vec2(at.x * 21.0, at.y * 0.9)) * 0.6 + soft(at * vec2(9.0, 3.0) + 8.0) * 0.4) * mix(0.90, 1.03, soft(vec2(at.x * 60.0, at.y * 1.6))) * (1.0 - 0.10 * close * soft(at * vec2(170.0, 60.0)));
          // worst at the foot, where carts and boots reach it, and here and there one bad place higher up; the rest of it keeps its paint
          float bad = 0.95 * exp(-max(p.y - 0.12, 0.0) * 2.6) + 0.55 * smoothstep(0.66, 0.86, soft(at * vec2(2.6, 1.7) + 3.0)), least = 0.875 - 0.20 * bad, here = chipped(at), run = 0.0;
          for (int i = 1; i < 4; i++) run = max(run, smoothstep(least + 0.03, least + 0.08, chipped(at + vec2(0.004 * (soft(vec2(at.y * 40.0, 2.0)) - 0.5), float(i) * 0.034))) * (1.0 - 0.27 * float(i)));
          colour = mix(colour, colour * vec3(0.74, 0.52, 0.36), run * 0.55 * close); colour *= 1.0 - 0.30 * close * smoothstep(least - 0.035, least, here); colour = mix(colour, rust, smoothstep(least, least + 0.02, here) * mix(0.45, 1.0, close));
          float foot = exp(-max(p.y - 0.12, 0.0) * 6.0) * (0.4 + 0.8 * soft(at * 21.0)); colour = mix(colour, vec3(0.20, 0.165, 0.125) * (0.7 + 0.5 * soft(at * 60.0)), clamp(foot * 0.75, 0.0, 0.8));
          if (n.y > 0.5) colour = mix(colour, vec3(0.30, 0.265, 0.22), 0.35 * soft(p.xz * 60.0)); return colour;
        }
        #endif
        #ifdef HAS_GLASS
        // a room behind the pane, found by following the line of sight to its walls, under a reflection of the street
        vec3 pane(vec3 p, vec3 n, vec3 sky) {
          vec3 v = normalize(p - cameraPosition);
          bool side = abs(n.x) > abs(n.z);
          float into = max(side ? abs(v.x) : abs(v.z), 0.02), upstairs = step(3.95, p.y);
          vec2 at = vec2(side ? p.z : p.x, p.y), go = vec2(side ? v.z : v.x, v.y) / into;
          vec2 size = vec2(mix(5.2, 3.1, upstairs), mix(3.85, 4.3, upstairs)), base = vec2(0.0, mix(0.1, 3.95, upstairs));
          vec2 cell = floor((at - base) / size), f = at - base - cell * size;
          float deep = mix(6.5, 3.6, upstairs), luck = dice(cell + 7.0);
          vec2 t = (mix(vec2(0.0), size, step(0.0, go)) - f) / (go + vec2(1e-4) * (step(0.0, go) * 2.0 - 1.0));
          float d = min(deep, min(t.x, t.y)); vec2 h = f + go * d;
          vec3 wall = mix(vec3(0.13, 0.10, 0.07), vec3(0.09, 0.10, 0.09), luck), c = wall;
          if (d >= deep) {                                       // back wall: shelves of stock over a counter
            float row = floor(h.y / 0.42), v = fract(h.y / 0.42) * 0.42, along = h.x / 0.12 + 0.4 * sin(h.x * 8.0 + row * 4.0 + cell.x);
            vec2 which = vec2(floor(along), row + cell.x * 13.0); float thing = dice(which), k = dice(which + 31.0), u = abs(fract(along) - 0.5) * 2.0;
            float up = (v - 0.02) / (0.10 + 0.22 * dice(which + 17.0)), wide = thing < 0.55 ? 0.72 * (1.0 - 0.6 * smoothstep(0.55, 0.8, up)) : 0.90;
            float shelved = step(0.95, h.y) * step(h.y, 2.5) * (1.0 - upstairs);
            float full = step(0.18, thing) * (1.0 - smoothstep(wide - 0.16, wide + 0.04, u)) * step(0.0, up) * (1.0 - smoothstep(0.92, 1.0, up));
            vec3 stock = k < 0.35 ? vec3(0.150, 0.125, 0.090) : k < 0.60 ? vec3(0.185, 0.175, 0.145) : k < 0.80 ? vec3(0.090, 0.110, 0.095) : vec3(0.150, 0.085, 0.065);
            c = mix(wall * 0.7, stock * (1.0 - 0.45 * u * u), full); c = mix(c, vec3(0.14, 0.11, 0.08), step(v, 0.02)); c = mix(wall, c, shelved);
            c = mix(c, vec3(0.055, 0.032, 0.02), step(h.y, 0.95) * (1.0 - upstairs));
          } else if (t.y <= t.x) c = go.y < 0.0 ? vec3(0.10, 0.07, 0.05) : vec3(0.12, 0.115, 0.10);
          c *= vec3(1.0, 0.90, 0.83) * (0.75 * exp(-d * 0.42) + 0.07) * dot(sky, vec3(0.6, 1.2, 0.2));
          // the first hand's breadth of floor inside is as light as the street lets it be
          if (upstairs < 0.5 && go.y < 0.0) { float shelf = (at.y - 0.62) / -go.y; if (shelf > 0.0 && shelf < 0.8) c = vec3(0.26, 0.20, 0.15) * sky * (1.0 - shelf) * (0.7 + 0.5 * soft((at + go * shelf).xx * 13.0)); }
          vec4 m = mirrored(p, n, at);
          // dust, thickest along the bottom and in the corners of each pane, wiped here and there
          float dust = (soft(at * 3.0) * 0.5 + soft(at * vec2(17.0, 9.0)) * 0.3 + soft(at * 61.0) * 0.2) * (0.6 + 0.8 * smoothstep(1.3, 0.6, p.y));
          return c * (1.0 - m.a) + m.rgb * m.a + vec3(0.0075, 0.0066, 0.0080) * dust * dust * 1.6;
        }
        #endif
        #ifdef BRICK
        uniform sampler2D brick;
        float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        // a tile is 4 bricks by 24 courses (0.80 m by 1.61 m); each is slid by whole bricks and pairs of courses
        vec3 laid(vec3 p, vec3 n) {
          vec2 q = vec2(abs(n.x) > abs(n.z) ? p.z : p.x, p.y) / vec2(0.80, 1.607), id = floor(q), f = fract(q);
          f = fract(f + vec2(floor(chance(id) * 4.0) / 4.0, floor(chance(id + 17.0) * 12.0) / 12.0));
          vec2 size = vec2(468.0 / 580.0, 942.0 / 1020.0), at = vec2(6.0 / 580.0, 58.0 / 1020.0) + f * size;
          if (abs(n.y) > 0.7) return vec3(0.09, 0.085, 0.085);
          bool side_ = abs(n.x) > abs(n.z); vec2 qx = vec2(side_ ? px_.z : px_.x, px_.y), qy = vec2(side_ ? py_.z : py_.x, py_.y);
          vec3 c = textureGrad(brick, at, qx / vec2(0.80, 1.607) * size, qy / vec2(0.80, 1.607) * size).rgb;
          // no two bricks were burnt alike; and rain, soot, damp and lime have been at the wall for fifty years
          vec2 w = vec2(q.x * 0.80 + (abs(n.x) > abs(n.z) ? p.x : p.z) * 3.1, p.y); float fine = length(abs(qx + vec2((side_ ? px_.x : px_.z) * 3.1, 0.0)) + abs(qy + vec2((side_ ? py_.x : py_.z) * 3.1, 0.0)));
          // the courses where the tile has them: its joints lie a little off the whole numbers
          // (and a bricklayer's string sags: no course is quite level, no brick quite as long as the next)
          float close_ = smoothstep(0.019, 0.010, fine), up_ = q.y * 24.0 - 0.38, ragged = 0.0; if (close_ > 0.0) up_ += close_ * 0.17 * (soft(vec2(w.x * 1.9, w.y * 0.8)) - 0.5 + 0.35 * (soft(vec2(w.x * 7.0, w.y * 6.0)) - 0.5));
          float row_ = floor(up_), odd = 0.5 * mod(row_, 2.0), on_ = q.x * 4.0 + 0.169 + odd;
          if (close_ > 0.0) { on_ += close_ * 0.16 * (soft(vec2(w.x * 2.7, row_ * 5.3)) - 0.5); ragged = close_ * (0.0062 * (soft(w * 47.0) - 0.5) + 0.0040 * (soft(w * 170.0) - 0.5) + 0.0040 * (soft(w * 4.0 + 9.0) - 0.5) - 0.0075 * smoothstep(0.70, 0.86, soft(w * 23.0 + 4.0))); }
          vec2 one = vec2(floor(on_), row_), in_ = vec2(on_, up_) - one, gap = (0.5 - abs(in_ - 0.5)) * vec2(0.20, 0.067);
          float face =smoothstep(0.0036 - fine, 0.0052 + fine, min(gap.x, gap.y) + ragged);
          float burnt = chance(one), clear_ = smoothstep(0.10, 0.03, fine);
          if (close_ > 0.0) {
            // from a few steps off the picture of the bricks is only a blur. Each is made afresh in the colour the picture has at its middle: sandy,
            // pitted, its edges broken, and between them lime raked back a finger's breadth, dark under the brick above it
            vec2 mid = vec2((one.x + 0.331 - odd) / 4.0, (row_ + 0.88) / 24.0), tile = floor(mid), g = fract(fract(mid) + vec2(floor(chance(tile) * 4.0) / 4.0, floor(chance(tile + 17.0) * 12.0) / 12.0));
            vec3 body = textureLod(brick, vec2(6.0 / 580.0, 58.0 / 1020.0) + g * size, 3.3).rgb * 0.92; vec2 own = w + one * 0.37;
            float clay = soft(own * vec2(34.0, 58.0)) * 0.45 + soft(own * vec2(110.0, 160.0)) * 0.33 + soft(own * 430.0) * 0.22, pits = smoothstep(0.74, 0.90, soft(own * 390.0) * 0.6 + soft(own * vec2(150.0, 230.0) + 5.0) * 0.4) * smoothstep(0.42, 0.80, soft(own * 21.0 + 3.0)), spalt = step(0.88, chance(one + 9.0)) * smoothstep(0.46, 0.54, soft(own * 19.0) * 0.8 + soft(own * 90.0) * 0.2);
            body *= (0.70 + 0.60 * clay) * (1.0 - 0.50 * pits); body = mix(body, body * vec3(1.42, 1.20, 1.08), spalt); body = mix(body, vec3(0.40, 0.31, 0.25), 0.26 * smoothstep(0.45, 0.8, soft(own * vec2(8.0, 27.0))));
            body *= 1.0 + 0.16 * smoothstep(0.011, 0.004, (1.0 - in_.y) * 0.067) - 0.26 * smoothstep(0.012, 0.004, in_.y * 0.067);
            float from_ = in_.y > 0.5 ? in_.y - 1.0 : in_.y;
            vec3 lime = vec3(0.45, 0.365, 0.295) * (0.62 + 0.40 * soft(w * 85.0) + 0.30 * soft(w * 330.0)) * (1.0 - 0.58 * smoothstep(-0.05, 0.05, from_) * smoothstep(0.013, 0.007, gap.y)) * mix(1.0, 0.45, smoothstep(0.72, 0.80, soft(w * vec2(13.0, 24.0))));          // and here and there gone altogether
            #ifdef HAS_OLD
            // under a coat of paint they aged alike: one firing, one red, and what differs is what is left on them (each in its own colour it was a sample card)
            if (IS_OLD) { vec3 all_ = textureLod(brick, vec2(0.5), 9.0).rgb; float l_ = dot(body, vec3(0.3, 0.59, 0.11)) / dot(all_, vec3(0.3, 0.59, 0.11)); body = mix(all_ * mix(1.0, l_, 0.55), body, 0.22); }
            #endif
            c = mix(c, mix(lime, body, face), close_);
          }
          float apart_ = side_ && p.y > 4.2 && home(p) > 0.5 ? 0.62 : 1.0;
          #ifdef HAS_OLD
          if (IS_OLD) apart_ = 0.30;
          #endif
          c *= mix(1.0, burnt < 0.10 ? 0.52 : burnt > 0.95 ? 1.28 : 0.80 + 0.36 * chance(one + 3.0), clear_ * face * apart_);
          // here and there one has lost its face, and shows pale: the photo's dark walls are flecked with them
          float flecked = !side_ && p.x < -32.26 && p.x > -38.34 && p.z > -33.95 && p.y > 3.9 ? 0.91 : 0.988;          // (the house with the brewery's sign has pale ones laid in all over)
          c = mix(c, vec3(0.52, 0.40, 0.33), step(flecked, chance(one + 21.0)) * step(abs(in_.x - 0.5), 0.16 + 0.3 * burnt) * clear_ * face * 0.75);
          float broad = soft(w * 0.23) * 0.55 + soft(w * 0.9 + 7.0) * 0.45, run_ = soft(vec2(w.x * 2.6, w.y * 0.16)) * 0.6 + soft(vec2(w.x * 9.0, w.y * 0.5) + 3.0) * 0.4;
          float grey = dot(c, vec3(0.3, 0.59, 0.11)), even_ = side_ && p.y > 4.2 ? home(p) : 0.0;          // (the right front over the shops is one even orange in the photo, without clouds or soot; measured with gauge.js)
          broad = mix(broad, 0.66, 0.70 * even_); run_ = mix(run_, 0.68, 0.70 * even_);
          c = mix(c, vec3(grey) * vec3(1.05, 0.98, 0.95), (0.03 + 0.17 * smoothstep(0.35, 0.75, broad)) * (1.0 - even_)) * mix(0.66, 1.18, broad) * mix(0.66, 1.14, run_);
          float damp = exp(-max(p.y - 0.12, 0.0) * 1.3) * (0.4 + 0.9 * soft(vec2(w.x * 1.7, 2.0)));
          c = mix(c, vec3(dot(c, vec3(0.4))) * vec3(0.92, 0.88, 0.86), 0.55 * clamp(damp, 0.0, 1.0));
          // lime that has come out of the joints in pale tongues
          c = mix(c, vec3(0.36, 0.31, 0.27), 0.30 * smoothstep(0.62, 0.80, soft(vec2(w.x * 1.3, w.y * 0.35) + 11.0)) * smoothstep(0.35, 0.65, soft(w * vec2(5.0, 2.1))));
          #ifdef HAS_OLD
          if (IS_OLD) {
          // and here an old coat of whitewash, gone from the face of the bricks in most places and still in the joints
          float coat = soft(w * 0.31 + 2.0) * 0.5 + soft(w * vec2(1.1, 0.6)) * 0.3 + soft(w * 4.7) * 0.2, lost = soft(w * vec2(11.0, 21.0)) * 0.50 + soft(w * 57.0) * 0.32 + soft(w * 190.0) * 0.18 + 0.16 * (1.0 - face) * close_;
          float on = smoothstep(0.44, 0.66, coat - 0.05 * p.y * 0.35) * mix(0.62, smoothstep(0.30, 0.56, lost), smoothstep(0.12, 0.03, fine));
          c = mix(c, vec3(0.43, 0.40, 0.36) * mix(0.78, 1.08, run_), 0.80 * on);
          // a stretch laid again with other bricks
          float again = smoothstep(0.02, 0.0, max(abs(fract(w.x / 13.0 + 0.31) - 0.5) - 0.09 - 0.02 * chance(vec2(row_ * 0.5, 4.0)), abs(w.y - 2.6) - 1.5) );
          c = mix(c, c.rrr * vec3(0.98, 0.52, 0.36), 0.55 * again * (1.0 - on));
          // the two bare walls by the lot, which everybody sees who turns round: a_ is the way in from the street
          float a_ = side_ ? p.z + 15.5 : p.x;
          if (side_ ? abs(p.x - 34.0) < 0.5 : abs(p.z - 26.0) < 0.5 && a_ > -0.5) {
            // soot and rain run down from under their sills, most at the ends of the stone; and rust from where the stovepipe comes out
            float stain = 0.0; for (int i = 0; i < 2; i++) {
              vec2 s = i == 0 ? vec2(6.12, 0.91) : vec2(12.96, side_ ? 5.21 : 5.71); float half_ = i == 0 ? 0.64 : 0.57, d = s.y - p.y, e = abs(a_ - s.x) + 0.12 * (soft(vec2(a_ * 9.0, p.y * 0.8)) - 0.5);
              if (d > 0.0) stain = max(stain, smoothstep(0.0, 0.05, d) * exp(-d * 0.70) * smoothstep(half_ + 0.06, half_ - 0.05, e) * (0.30 + 0.70 * smoothstep(0.35, 0.70, soft(vec2(a_ * 13.0, p.y * 0.35 + float(i))))) * (0.55 + 0.45 * smoothstep(half_ - 0.35, half_ - 0.05, e)));
            }
            c *= 1.0 - 0.58 * stain; float below = (side_ ? 4.65 : 5.15) - p.y; c = mix(c, c * vec3(0.92, 0.60, 0.42), 0.85 * smoothstep(0.17, 0.02, abs(a_ - 9.54 - 0.10 * (soft(vec2(p.y * 1.3, 3.0)) - 0.5))) * smoothstep(0.0, 0.05, below) * exp(-max(below, 0.0) * 0.55));
            if (side_) { // a shed stood against this one: the line of its roof is still there in lime and tar, and under it the wall has been kept from the weather
              float off = abs(a_ - 9.5), roof_ = p.y - 3.95 + 0.56 * off, worn_ = soft(vec2(a_ * 3.1, p.y * 3.1) + 7.0), torn = 0.05 * (soft(w * 14.0) - 0.5), within_ = smoothstep(0.03, -0.03, max(roof_, off - 2.35));
              c = mix(c, mix(c, vec3(dot(c, vec3(0.34))) * vec3(1.22, 1.08, 0.94), 0.45) * 1.13, 0.75 * within_);
              float line_ = max(smoothstep(0.085, 0.055, abs(roof_ - 0.02 + torn)) * step(off, 2.60), smoothstep(0.055, 0.030, abs(off - 2.38 + torn * 0.7)) * step(roof_, 0.0) * 0.7); c = mix(c, vec3(0.46, 0.41, 0.35) * mix(0.75, 1.1, run_), 0.80 * line_ * smoothstep(0.24, 0.46, worn_));
              c *= 1.0 - 0.30 * smoothstep(0.16, 0.0, abs(roof_ - 0.15)) * step(off, 2.60) * smoothstep(0.4, 0.7, worn_);
            }
          }
          }
          #endif
          // every house had its bricks from another kiln: rose, yellowish or brown, but all as dusty as the photo's, whose green and blue lie closer together than this tile's
          if (home(p) < 0.5) {
            float wall_ = side_ ? p.x : p.z, a = 0.5 + 0.5 * sin(wall_ * 1.7 + 0.6), b = 0.5 + 0.5 * sin(wall_ * 2.9 + 2.0);
            c *= mix(vec3(0.97, 0.94, 1.17), vec3(1.05, 1.15, 1.12), a) * mix(0.84, 1.08, b); c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(1.06, 1.0, 0.96), 0.16); rich_ = 0.0;
          }
          return c;
        }
        #endif
        // the surface by itself, as if there were no photograph. Worked out only where the photograph leaves something of it to be seen
        void own() {
        #ifdef COPY
        // the woodwork of a shopfront is as worn as any; what is over it is brick, seen from below
        if (!IS_GLASS && (vPlace.y < 4.1 || vBase.a < 0.75)) { wear_ = worn(vec3(0.30), vPlace, flat_) / 0.30; diffuseColor.rgb *= wear_; }
        // rain has drawn the soot down it in long uneven streaks
        else if (!IS_GLASS) { float q = vPlace.x + vPlace.z; wear_ = vec3(0.62 + 0.50 * soft(vec2(q * 5.0, vPlace.y * 0.33)) + 0.24 * soft(vec2(q * 19.0, vPlace.y * 1.1))); }
        #endif
        #ifdef GROUND
        ${GROUND_BODY}
        #endif
        #ifdef HAS_STRIPE
        if (IS_STRIPE) {
          // awning cloth: dark bands running down the slope where the photo has them, faded and a little dirty
          float soften = clamp(runs_ * 1.5, 0.04, 0.5), f = abs(fract(vRun - 0.34) - 0.5) * 2.0;
          diffuseColor.rgb *= mix(vec3(0.115, 0.085, 0.10), vec3(1.0), smoothstep(0.5 + soften, 0.5 - soften, f)) * mix(0.82, 1.05, soft(vPlace.xy * 3.0 + vPlace.z * 2.0));
        }
        #endif
        #ifdef SWAY
        { // no canvas hangs flat: long gathers from the wall to the bar, short ones in what hangs down, each with a light side and a dark one
          bool side_ = abs(flat_.x) > abs(flat_.z), lies_ = abs(flat_.y) > 0.3; float u = side_ ? vPlace.z : vPlace.x, y = vPlace.y;
          vec2 q = lies_ ? vec2(u * 3.1 + y * 1.8 + 0.9 * soft(vec2(u * 0.9, y * 1.7)), y * 1.1) : vec2(u * 7.0 + 0.7 * soft(vec2(u * 3.0, y * 1.2)), y * 0.7), k = q * vec2(3.1, 1.7) + 7.0;          // (what hangs, hangs straight: wavering from hand to hand it looked like the grain of polished wood)
          float fold = (lies_ ? 0.62 : 0.48) * (soft(q) - soft(q + vec2(0.45, 0.10))) + 0.26 * (soft(k) - soft(k + vec2(0.45, 0.10)));
          diffuseColor.rgb *= 1.0 + (IS_STRIPE ? 0.7 : 1.0) * fold;
          // where two widths are sewn together the seam is pulled open here and there, and one sees the dark under it
          if (!IS_STRIPE && lies_) { float b = u / 0.74, at = (abs(fract(b + 0.5) - 0.5)) * 0.74, id = floor(b + 0.5), much = step(0.55, dice(vec2(id, 11.0))) * smoothstep(0.50, 0.72, soft(vec2(id * 3.7, y * 3.2))); diffuseColor.rgb *= 1.0 - 0.72 * much * smoothstep(0.018 + (side_ ? span_.z : span_.x), 0.004, at); }
        }
        if (!IS_STRIPE) {
          // plain cloth: sewn from widths of canvas, each faded its own way, streaked where rain has run down it
          bool side_ = abs(flat_.x) > abs(flat_.z); float u = side_ ? vPlace.z : vPlace.x, b = u / 0.74, seam = min(fract(b), 1.0 - fract(b)) * 0.74;
          diffuseColor.rgb *= mix(0.90, 1.07, dice(vec2(floor(b), 3.0))) * mix(0.80, 1.10, soft(vec2(u * 7.0, vPlace.y * 1.3)) * 0.6 + soft(vec2(u * 2.1, vPlace.y * 2.6) + 4.0) * 0.4) * mix(0.84, 1.0, smoothstep(0.0, 0.012 + (side_ ? span_.z : span_.x), seam));
        }
        #endif
        #ifdef HAS_BOARD
        if (IS_BOARD) {
          // lapped boards 13 cm deep, each throwing a thin shadow on the next
          float b = fract(vPlace.y / 0.13), far = clamp(span_.y / 0.13 * 1.6, 0.0, 1.0);
          diffuseColor.rgb *= mix(mix(0.5, 1.0, smoothstep(0.02, 0.12, b)) * mix(1.04, 0.94, b), 0.95, far) * mix(0.94, 1.05, dice(vec2(floor(vPlace.y / 0.13), 4.0)));
        }
        #endif
        #ifdef HAS_CHIPPED
        if (IS_CHIPPED) {
          // paint scuffed off by feet and tyres, down to the stone
          float left_ = soft(vPlace.xz * 6.0 + vPlace.y * 9.0) * 0.5 + soft(vPlace.zx * 21.0 + vPlace.y * 31.0) * 0.32 + soft(vPlace.xz * 70.0) * 0.18;
          diffuseColor.rgb = mix(vec3(0.33, 0.30, 0.275), diffuseColor.rgb, smoothstep(0.44, 0.54, left_));
        }
        #endif
        #ifdef HAS_WOOD
        if (IS_WOOD) {
          // varnish gone patchy over upright grain, darker where hands and rain have been
          // (on what lies flat the grain runs along x)
          bool lies = abs(flat_.y) > 0.6; float along = lies ? vPlace.z : vPlace.x + vPlace.z, run_ = lies ? vPlace.x : vPlace.y;
          float grainy = soft(vec2(along * 55.0 + 1.5 * soft(vec2(run_) * 3.0), run_ * 2.2)) * 0.55 + soft(vec2(along * 190.0, run_ * 7.0)) * 0.45;
          diffuseColor.rgb *= mix(vec3(0.66, 0.58, 0.50), vec3(1.04), smoothstep(0.15, 0.75, grainy)) * mix(0.72, 1.05, soft(vec2(along * 4.0, run_ * 2.4)));
          if (!IS_PAINT) {          // a door's varnish: gone to grey wood where rain and shoes reach it, black with hands at the height of the latch
            // (soft and only half way: with hard edges it was striped like a zebra)
            float bare_ = smoothstep(0.44, 0.84, 0.70 * soft(vec2(along * 6.0, run_ * 1.6) + 3.0) + 0.30 * grainy + 0.30 * smoothstep(0.75, 0.16, vPlace.y));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.215, 0.150, 0.095) * (0.65 + 0.55 * grainy), 0.55 * bare_);
            float hand_ = (vPlace.y - 1.12) / 0.20; diffuseColor.rgb *= 1.0 - 0.42 * exp(-hand_ * hand_) * (0.4 + 0.9 * soft(vec2(along * 21.0, run_ * 17.0)));
          }
        }
        #endif
        #ifdef HAS_RUST
        if (IS_RUST) {
          // round a post by the way it faces, so that nothing shows where one side ends and the next begins; the step at the back is hidden in the noise
          vec3 w = normalize(vOut); float round_ = atan(w.z, w.x); vec2 at = vec2(round_ * 0.11, vPlace.y + 0.31 * vPlace.x * step(0.75, abs(w.y))); diffuseColor.rgb = weathered(diffuseColor.rgb, at, vPlace, w, length(span_));
        }
        #endif
        #ifdef HAS_RUBBER
        if (IS_RUBBER) {
          // grey with the road, blacker where it flexes
          float dusty = 0.45 + 0.45 * soft(vPlace.xy * 6.0 + vPlace.z * 5.0) + 0.25 * (soft(vPlace.xy * 47.0 + vPlace.z * 39.0) - 0.5); diffuseColor.rgb = mix(vec3(0.022, 0.021, 0.021), vec3(0.235, 0.205, 0.165), clamp(dusty * mix(0.85, 0.17, smoothstep(0.02, 0.32, vPlace.y)), 0.0, 1.0)) * min(1.0, diffuse.r / 0.0437);
        }
        #endif
        #ifdef HAS_PAINT
        if (IS_PAINT) diffuseColor.rgb = worn(diffuseColor.rgb, vPlace, flat_);
        #endif
        #ifdef BRICK
        diffuseColor.rgb *= laid(vPlace, flat_);
        #endif
        }
        void main() {
        diffuseColor = vec4(diffuse, 1.0); wear_ = grit = tone_ = vec3(1.0); sunOn = whole_ = 1.0; toned_ = hale_ = 0.0; rich_ = 0.18; vec3 outgoingLight = vec3(0.0), facing_ = normalize(vOut);
        px_ = dFdx(vPlace); py_ = dFdy(vPlace); span_ = abs(px_) + abs(py_); flat_ = normalize(cross(px_, py_));
        #ifdef SWAY
        runs_ = fwidth(vRun);
        #endif
        #if defined(GROUND) && !defined(KERB)
        wornAt();
        #endif
        #ifdef DOUBLE_SIDED
        if (!gl_FrontFacing) facing_ = -facing_;
        #endif
        #include <map_fragment>
        #ifdef COPY
        diffuseColor.rgb = vBase.rgb * vBase.rgb;
        #endif
        {
          vec4 c = plateMatrix * vec4(vFrom, 1.0);
          vec2 uv = c.xy / c.w * 0.5 + 0.5, inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
          vec2 sheet = vec2(uv.x, uv.y * ${PLATE_TALL.toFixed(6)});
          vec3 colour = texture2D(plate, sheet).rgb;
          vec3 n = flat_, ns = n; bool sighted = c.w > 0.0 && inside.x * inside.y > 0.5;
          #ifdef COPY
          ns = normalize(cross(dFdx(vFrom), dFdy(vFrom)) + 1e-9); if (dot(ns, plateEye - vFrom) < 0.0) ns = -ns;
          float strayed = 99.0;
          // how much wider a piece stands here than where it was copied from: the side of a corner post is a narrow strip drawn out, and only a blur
          float drawnOut = smoothstep(1.4, 2.6, (length(px_.xz) + length(py_.xz)) / max(length(dFdx(vFrom).xz) + length(dFdy(vFrom).xz), 1e-5));
          #else
          float strayed = distance(cameraPosition, plateEye);
          #endif
          if (IS_SMALL && strayed >= 7.0) sighted = false;          // farther from the photo's place than that, nothing of it is left on them, see below
          float reach = distance(cameraPosition, vPlace), square = dot(ns, normalize(plateEye - vFrom));
          #ifdef SWAY
          square = dot(facing_, normalize(plateEye - vFrom));          // by its rounded surface and not by its flat pieces, or each would hand over by itself, in steps
          #endif
          // how many pixels of this view one of the photo's covers; on a wall seen at a slant, between its long side and its short
          float size = c.w / 5574.0 / pow(max(square, 0.1), 0.7) / (reach / 900.0), bare = smoothstep(1.5, 5.0, size), near = smoothstep(7.0, 15.0, size);
          // within a few steps the photo hands over sooner, at the point where its edges begin to swim
          #if defined(INK) && !defined(SWAY)
          bool onPane = !(vPlace.z > -33.75 && vPlace.x < -20.0);          // letters on a pane hand over with it, or they would be read twice; only one word stands on a post
          #else
          const bool onPane = false;
          #endif
          if (IS_GLASS || onPane) {
          near = max(smoothstep(4.5, 9.0, size), smoothstep(1.0, 1.4, size) * smoothstep(7.5, 6.0, reach));
          if (vPlace.z < -66.0) near = max(near, max(smoothstep(1.3, 3.0, size), smoothstep(6.0, 16.0, strayed) * smoothstep(36.0, 24.0, reach)));          // the far block's panes let go with its walls, or the white of its trim smears over them
          else if (abs(ns.x) > 0.7) near = max(near, smoothstep(9.0, 18.0, strayed) * smoothstep(24.0, 16.0, reach));          // and those of the right front, taken at a slant, have the red posts beside them in the glass, out of place for anyone who stands before them
          // a window with letters on it lets go of the photo all at once, when one is so near its middle, and within a hand's breadth of a step: pixel by pixel, over a metre and a half, one read everything twice
          if (abs(ns.z) > 0.7 && abs(vPlace.z - ${(FZ - 0.09).toFixed(2)}) < 0.10 && vPlace.y < 4.1 && vPlace.x > ${PANES[0]} && vPlace.x < ${PANES[6]} && (vPlace.x < ${PANES[4]} || vPlace.x > ${PANES[5]})) near = smoothstep(6.95, 6.75, distance(cameraPosition.xz, vec2(vPlace.x < ${PANES[1]} ? ${MIDDLES[0]} : vPlace.x < ${PANES[2]} ? ${MIDDLES[1]} : vPlace.x < ${PANES[3]} ? ${MIDDLES[2]} : vPlace.x < ${PANES[4]} ? ${MIDDLES[3]} : ${MIDDLES[4]}, ${FZ.toFixed(2)})));
          } else
          #ifdef SWAY
          near = IS_STRIPE ? smoothstep(1.0, 1.25, size) : smoothstep(1.05, 1.3, size);         // cloth keeps its photograph, folds, dirt, letters and all, down to some five metres, where it begins to blur, and then lets go of it quickly, or its letters would be seen twice
          if (vPlace.x > -20.0 && vPlace.z > -36.0) near = max(near, smoothstep(1.5, 5.0, strayed));          // over the café's door the photo has the lamp post before half of its letters: that awning is its own as soon as one leaves the photo's place, and all of it at once
          near = max(near, smoothstep(0.95, 1.15, size) * smoothstep(0.56, 0.48, square));        // on the right street, which the photo took at a slant, letters and folds smear sooner, and the painted ones take over there; by size and not by distance, as the far awning is coarser in the photo than the near one
          #elif defined(INK)
          near = max(near, smoothstep(9.5, 6.5, reach));          // letters on a post go with the post
          #else
          near = max(near, smoothstep(1.3, 1.9, size) * smoothstep(6.4, 4.8, reach));
          #endif
          float stretch_ = 1.0;          // how much longer than wide one of the photo's pixels lies on the surface, as seen from here
          if (IS_STRIPE) near = max(near, max(smoothstep(1.9, 2.8, size) * smoothstep(0.42, 0.25, square), smoothstep(0.62, 0.85, size) * smoothstep(0.35, 0.25, abs(flat_.y))));              // stripes taken slantwise run into one another; and an awning's end pieces, small in the photo and full of folds, go before the rest
          if (IS_FARSIDE) near = max(smoothstep(1.3, 3.0, size), smoothstep(6.0, 16.0, strayed) * smoothstep(36.0, 24.0, reach));                       // taken from far off and nearly edge on, it smears sooner than the rest
          #if !defined(GROUND) && !defined(COPY) && !defined(GLASS) && !defined(SWAY) && !defined(INK)
          // a wall the photo took at a slant and the visitor stands before: each of its pixels is drawn out to a streak. Where that is more than twice as long as
          // it is wide, and long enough to be seen, the wall is better off as itself
          if (sighted && !IS_FARSIDE && strayed > 2.0) {
            vec3 ray = normalize(vPlace - plateEye), to = normalize(vPlace - cameraPosition), along = ray - n * dot(ray, n); float slant = length(along);
            if (slant > 0.05) {
              along /= slant; float a = length(cross(along, to)) / max(square, 0.05), b = length(cross(cross(n, along), to));
              stretch_ = max(a, b) / max(min(a, b), 0.01); float long_ = max(a, b) * c.w / 5574.0 / (reach / 900.0); near = max(near, smoothstep(1.7, 2.3, stretch_) * smoothstep(1.5, 2.5, long_));
              #ifdef BRICK
              near = max(near, smoothstep(1.5, 2.1, stretch_) * smoothstep(0.95, 1.6, long_));          // (bricks run together into corduroy before anything else does, and drawn ones hold from further off now)
              #endif
              if (IS_PAINT || IS_WOOD) near = max(near, smoothstep(1.35, 1.8, stretch_) * smoothstep(0.9, 1.5, long_));          // boards drawn afresh are good from further off, see joinery()
            }
          }
          #endif
          // painted wood of the photographed fronts: within some six metres, and wherever its photo is drawn out, it is drawn itself, in the clean tone light.js took from the
          // middle of each piece, under the world's own sun and shadow. Nothing of the photo's shadows, or of what stood beside it there, comes along
          bool drawn_ = false;
          #if (defined(HAS_PAINT) || defined(HAS_WOOD)) && !defined(COPY)
          if ((IS_PAINT || IS_WOOD) && !IS_THING && !IS_FARSIDE && !IS_LOW && strayed > 2.0) { near = max(near, smoothstep(9.5, 6.5, reach)); drawn_ = near > 0.0; if (drawn_) { vec4 t = toneHere(diffuse); tone_ = t.rgb / (IS_PAINT ? IS_WOOD ? 0.62 : 0.86 : 0.74); deep_ = t.a / max(dot(t.rgb, vec3(0.3, 0.59, 0.11)), 0.3); hale_ = 0.05; diffuseColor.rgb *= tone_; } }
          #endif
          #ifdef GROUND
          // road covered by one photo pixel, against road covered by one pixel of this view
          float coarse = smoothstep(0.35, 1.2, (c.w * c.w / 8918.0) / (reach * reach / 1485.0));
          if (coarse >= 1.0 && strayed >= 2.5) sighted = false;          // nothing of the photo would be left of it further down, so it need not be asked at all
          #else
          #ifdef GLASS
          if (near >= 1.0) sighted = false;          // nor on a pane that is wholly itself
          #endif
          #ifdef COPY
          if (bare > 0.0 && sighted) {
          #else
          if (bare > 0.0 && near < 1.0 && sighted) {
          #endif
            // nearer than the photo can resolve: what enlarging has softened is drawn up again, each edge between the darkest and the
            // lightest colour beside it, and a little ragged, as a brushed or broken edge is
            #ifdef SWAY
            const float apart = 1.7, least_ = 0.05, clear_ = 0.22;          // cloth is all soft folds and hard stripes: only the stripes are drawn up
            #else
            const float apart = 1.15, least_ = 0.004, clear_ = 0.03;
            #endif
            vec2 q = vec2(abs(n.x) > abs(n.z) ? vPlace.z : vPlace.x, vPlace.y), d = vec2(apart / 4096.0, apart / 3072.0), at = uv + (vec2(soft(q * 70.0), soft(q * 70.0 + 31.0)) - 0.5) * 0.55 * bare / vec2(4096.0, 3072.0);
            vec3 mid = mix(photo(at, 0.0), photoSoft(at, 0.0), smoothstep(1.5, 2.6, size)), a = photo(at + d, 0.0), b = photo(at - d, 0.0), e = photo(at + vec2(d.x, -d.y), 0.0), g = photo(at + vec2(-d.x, d.y), 0.0);
            const vec3 L = vec3(0.3, 0.59, 0.11); float l = dot(mid, L), la = dot(a, L), lb = dot(b, L), le = dot(e, L), lg = dot(g, L), lo = min(l, min(min(la, lb), min(le, lg))), hi = max(l, max(max(la, lb), max(le, lg)));
            float t = clamp((l - lo) / max(hi - lo, 1e-4), 0.0, 1.0), steep = 0.28 - 0.14 * smoothstep(2.0, 6.0, size), sharp = mix(t, smoothstep(0.5 - steep, 0.5 + steep, t), 0.85 * bare * smoothstep(least_, clear_, hi - lo));
            mid *= clamp((lo + (hi - lo) * sharp) / max(l, 1e-4), 0.35, 2.2);
            // and it takes fine grit, brush marks and hairline dirt of its own
            #ifndef SWAY
            float grit = soft(q * 70.0) * 0.35 + soft(q * 190.0) * 0.35 + soft(q * vec2(420.0, 90.0)) * 0.3, dirt = smoothstep(0.62, 0.9, soft(q * 9.0) * 0.6 + soft(q * 31.0) * 0.4);
            #endif
            #ifdef SWAY
            // the weave of canvas, and nothing coarser
            mid *= 1.0 + 0.17 * bare * (soft(vec2(q.x * 900.0, q.y * 260.0)) + soft(vec2(q.x * 260.0, q.y * 900.0)) - 1.0);
            // enlarged this far, the film's violet fringes would show on white cloth
            if (diffuse.r < 1.25 * diffuse.b) mid = mix(mid, vec3(dot(mid, L)) * vec3(0.99, 0.99, 1.03), 0.75 * smoothstep(1.5, 3.0, size));
            #else
            if (IS_GLASS) mid *= 1.0 + (grit - 0.5) * 0.25 * bare; else mid = mid * (1.0 + (grit - 0.5) * 0.42 * bare) * (1.0 - 0.14 * dirt * bare) + vec3(0.006, 0.0055, 0.005) * grit * bare;
            #endif
            colour = mix(colour, mid, smoothstep(0.0, 0.2, bare));
          }
          #endif
          // one depth texel covers two photo pixels, which on ground seen at a shallow angle is a long way
          // (and on a wall it saw at a slant the looks round a spot, up to three texels off, are farther away than the spot by more than that: every other strip of the right front
          // counted as hidden, and its bricks looked like corduroy)
          float slack = 0.05 + c.w * mix(0.0006, 0.0014, strayed > 0.4 ? smoothstep(0.62, 0.45, square) : 0.0) / max(square, 0.003);
          if (square < 0.0) slack = 0.4;                            // the far side of a post belongs to it; the far side of a building does not
          #ifdef SWAY
          slack += 13.0 * c.w / 5574.0 / max(square, 0.15);          // cloth must not count as hidden by its own grown outline
          #endif
          // from the photo's place the border of what it saw is sharp; from anywhere else it is a soft one, a hand wide
          float seen = 0.0, loose = strayed > 0.4 ? 3.0 : 0.7;
          if (sighted) for (int i = 0; i < 5; i++) {
            float turn = float(i) * 2.399 + 0.4; vec2 o = vec2(cos(turn), sin(turn)) * sqrt((float(i) + 0.5) / 5.0) * loose / vec2(2048.0, 1536.0);
            seen += clearAt(uv + o, c.w - slack) * 0.2;
          }
          // a pane sits back in its frame, so away from the photo's place it keeps clear of the frame's own picture
          if ((IS_GLASS || onPane) && strayed > 0.4 && seen > 0.0) seen *= clearAt(uv - vec2(9.0 / 4096.0, 0.0), c.w - slack) * clearAt(uv + vec2(5.0 / 4096.0, 0.0), c.w - slack);
          #ifdef HAS_FARSIDE
          if (IS_FARSIDE) {
          // the far block is photographed small and at a slant: from behind the photo's view of it, it is better off as itself
          seen *= smoothstep(-0.35, 0.25, dot(normalize(plateEye.xz - vPlace.xz), normalize(cameraPosition.xz - vPlace.xz)));
          // and a low cream shop that stands before its side wall in the photo must not be left on the bricks
          seen *= mix(1.0, smoothstep(3402.0 / 4096.0, 3424.0 / 4096.0, uv.x), smoothstep(6.0, 16.0, strayed));
          // and nearer than a street's length its few pixels run out into lilac smears down the wall, where the drawn house beneath has edges
          seen *= mix(1.0, smoothstep(1.08, 0.74, size), smoothstep(6.0, 16.0, strayed));
          }
          #endif
          float hold_ = 1.0;
          #ifdef BRICK
          // right beside the turret the photo has the turret's own edge, a little wider than mine: a grey smear on the brick, so that begins past it
          float beside_ = vPlace.y > 4.2 && abs(vPlace.x - ${FX.toFixed(3)}) < 0.15 ? mix(1.0, smoothstep(2274.0 / 4096.0, 2290.0 / 4096.0, uv.x), smoothstep(0.4, 3.0, strayed)) : 1.0;
          // and on the pier at the photo's left edge it has an awning and its shade, green-black, like a shutter painted on the bricks: only its own view keeps that
          if (vPlace.y < 3.95 && vPlace.x < -36.2 && vPlace.x > -39.3 && abs(vPlace.z - ${FZ.toFixed(2)}) < 0.4) beside_ *= 1.0 - smoothstep(0.5, 4.0, strayed);
          seen *= beside_;
          #endif
          #ifdef SWAY
          // the hem of an awning: my scallops and the photo's are not the same ones, and between them it has only the dark behind
          if (!IS_STRIPE) seen *= 1.0 - smoothstep(0.72, 0.90, vSway) * smoothstep(0.30, 0.12, dot(photo(uv, 1.0), vec3(0.3, 0.59, 0.11)) / max(dot(diffuse, vec3(0.3, 0.59, 0.11)), 0.05)) * smoothstep(1.0, 2.0, size);
          #endif
          #if !defined(GROUND) && !defined(COPY)
          // behind the last house of the far block the photo has only sky, wires and signs; and over that block's cornice, taken nearly edge on, it
          // has slivers of white that fit nothing. Both are the photo's only in its own view
          bool past = vPlace.z < -106.5 || (IS_FARSIDE && vPlace.y > 7.2);
          #ifdef SWAY
          past = past || !gl_FrontFacing;          // nor does it know the inside of an awning: what it has there is whatever stood beneath
          #endif
          if (past) { hold_ = 1.0 - smoothstep(3.0, 11.0, strayed); seen *= hold_; }
          #endif
          float there = seen;                                                      // the spot was in sight, whichever way it faces
          float least = IS_LOW ? 0.004 : graze; seen *= smoothstep(least * 0.5, least + 0.0001, square);
          vec3 lentTone = vec3(0.0), passed = vec3(0.0); float lent = 0.0, by = 0.0;          // passed: the colour run on behind something, and by: how much of this spot has only that
          // a small rounded thing never matches its picture exactly: away from the photo's own place it is itself
          if (IS_SMALL) seen *= 1.0 - smoothstep(2.0, 7.0, strayed);
          // close to, a wall is split between the two: the photo keeps all that is larger than its own pixels, tone, stains, soft shadow, and the drawing adds only what is
          // finer. Not on brick, whose courses would be seen double, nor where the photo is drawn out too long to be of use
          float split_ = 0.0;
          #if !defined(GROUND) && !defined(COPY) && !defined(GLASS) && !defined(SWAY) && !defined(INK) && !defined(BRICK) && !defined(SHINY)
          if (sighted && !IS_FARSIDE && !IS_THING && !drawn_) { split_ = near * seen * smoothstep(7.0, 4.0, stretch_) * smoothstep(0.6, 0.9, there); whole_ = 1.0 - split_; }
          #endif
          // does anything of the surface itself show? If not, its bricks, its paint and its stones need not be laid
          #if defined(INK)
          own();
          #elif defined(COPY)
          bool plain_ = !IS_GLASS && vBase.a < 0.75;          // a post, a rail, a frame: see copy.js
          if (plain_ || seen * (1.0 - 0.5 * near) < 0.995 || size > 1.0 || drawnOut > 0.0 || vPlace.y >= 4.1) own();
          #elif defined(GROUND)
          vec2 rim = vec2(1.0), brink = min(uv, 1.0 - uv);
          if (framed < 1.0 && sighted && (brink.x < 0.17 || brink.y < 0.06)) rim = smoothstep(vec2(0.0), vec2(0.12, 0.045), brink - vec2(0.05, 0.015) * vec2(soft(vPlace.xz * 0.7), soft(vPlace.zx * 0.9)));
          if (seen < 0.995 || coarse > 0.0 || rim.x * rim.y < 0.995) own();
          vec3 stony = grit;
          if (sighted) {
            if (coarse > 0.0) colour = mix(colour, photo(uv, 3.5) * stony, coarse);
            // the film gave this road a mauve cast, its shadows most of all and the gravel in front none; beside the rest of it, which has none either, it would show.
            // Each spot gets back the green it lacks between its red and its blue
            colour += max(0.5 * (colour.r + colour.b) - colour.g, 0.0) * smoothstep(1.0, 6.0, strayed) * vec3(-0.45, 0.55, -0.45);
            // red kerb paint seen this flat would smear over the pavement; close to, the painted kerb stones carry it instead
            float light = dot(colour, vec3(0.3, 0.59, 0.11));
            colour = mix(colour, light * vec3(1.06, 0.98, 0.96), smoothstep(1.16, 1.36, colour.r / max(colour.g, 0.01)) * smoothstep(2.0, 10.0, strayed));
          }
          #elif !defined(GLASS)
          if (seen < 0.995 || near > 0.0 || (vFrom.y > 4.6 && colour.b > 0.36 && colour.b > 1.55 * colour.r)) own();
          #endif
          #if !defined(SHINY) && !defined(GLASS) && !defined(INK)
          // (glass is not lent anything: it is dark and full of the street, and its own is as good; nor are letters, which the
          // cloth beside them would wipe out)
          // hidden behind a post: run the surface on, evenly, between what the camera saw on either side. Anything wider than a
          // post is left to the surface's own material, in the colour of what is seen beside it; striped cloth has its own stripes
          if (!IS_THING && !IS_STRIPE && !IS_GLASS && hold_ > 0.0 && seen < 0.99 && square > least && sighted) {
            // and what an awning hides runs on from what shows under it. All of that was looked for beforehand, see light.js
            vec4 borrowed = lentHere(vPlace);
            if (borrowed.a > 0.02) {
              float weight = borrowed.a * hold_; vec3 here = borrowed.rgb;
              #if defined(GROUND)
              here *= stony;
              #elif defined(COPY)
              here *= 0.92 + 0.16 * soft(vPlace.xy * 31.0 + vPlace.z * 17.0);
              #else
              // only the broad tone is lent; the wear is the surface's own
              vec3 worn_ = clamp(diffuseColor.rgb / max(diffuse, vec3(0.02)), 0.62, 1.35); here *= worn_;
              #ifndef BRICK
              // what a wall can be, in this light: anything far from it is a car or a sign seen past an edge, and is held back
              vec3 given = lightHere(vPlace), self = diffuse * (SUNLIT * max(dot(facing_, SUNWARD), 0.0) * given.z + shaded(vPlace, facing_, given.x, given.y));
              here = mix(here, clamp(here, self * 0.6, self * 1.45), smoothstep(1.0, 5.0, strayed));
              #endif
              #endif
              #ifdef BRICK
              lentTone = here; lent = clamp(weight * 0.4, 0.0, 1.0) * beside_;                             // its own courses, in this colour
              #else
              passed = here; by = (1.0 - seen) * smoothstep(0.0, 0.25, weight);
              #if !defined(GROUND) && !defined(COPY)
              passed /= worn_;
              #endif
              colour = mix(here, colour, seen); seen = max(seen, smoothstep(0.0, 0.25, weight));
              #endif
            }
          }
          #endif
          #ifdef GROUND
          // where a photo pixel covers far more road than one of this view, the road is its own gravel under the same sun
          seen *= mix(1.0, 1.0 - coarse, smoothstep(0.4, 2.5, strayed));
          // no hard edge where the picture ends, except in the picture's own view, where that edge is the frame
          seen *= mix(rim.x * rim.y, 1.0, framed);
          near = 0.0;
          #else
          // sky the photo shows past an edge is not paint
          if (vFrom.y > 4.6 && there > 0.0) { vec3 wide_ = photo(uv, 2.6); float sky_ = step(0.36, colour.b) * step(1.55, colour.b / max(colour.r, 0.01)); seen *= 1.0 - sky_; there *= 1.0 - max(sky_, step(0.28, wide_.b) * step(1.30, wide_.b / max(wide_.r, 0.01))); }
          #endif

          #ifdef INK
          // letters drawn afresh, for where the photo's own are hidden or have grown too coarse
          if (onPane) seen = smoothstep(0.02, 0.40, seen);          // on a pane, wherever the photo shows at all: a fifth of a letter over the photo's own is a ghost
          diffuseColor.a *= 1.0 - seen * (1.0 - near); seen = 0.0; near = 0.0;
          #endif
          #ifdef COPY
          bool alone = true;
          #else
          bool alone = seen < 0.995 || near > 0.0;
          #endif
          #ifdef SHINY
          vec3 across = fwidth(facing_); float blur = clamp(log2(max(across.x, max(across.y, across.z)) * 220.0), 0.0, 5.0);      // thin bright rods would break up into dots
          if (IS_GLOSS) blur = max(blur, 0.8);
          #endif
          #ifdef HAS_CHROME
          float fineLay_ = max(fwidth(vLay.x), 0.0002);
          #endif
          if (alone) {
            // the surface by itself, in this light
            vec3 given = lightHere(vPlace), sunny = vec3(0.0), sky = shaded(vPlace, facing_, given.x, given.y); float square_ = dot(facing_, SUNWARD);          // given: how much sky, thrown light and sun it gets
            #if !defined(GROUND) && !defined(SHINY) && !defined(INK)
            // the fronts across from the photographed ones, which never see the sun: film and eye both open up for them. Their wood and brick, not their panes and rooms
            if (!IS_GLASS) sky *= mix(vec3(1.0), vec3(1.98, 1.98, 1.97),smoothstep(0.30, -0.10, square_) * smoothstep(0.75, 0.35, abs(facing_.y)) * (1.0 - home(vPlace)));
            #endif
            if (square_ > 0.0) { vec2 near_ = closeSun(vPlace, n); sunny = SUNLIT * square_ * mix(given.z, near_.x, near_.y); }
            #ifdef GROUND
            sunny *= sunOn;
            #endif
            // over the far ends of the streets the shadows of clouds go by, slowly
            float off_ = max(abs(vPlace.x + 9.0), abs(vPlace.z + 24.0));
            // (thin ones, with a wide soft edge, and seldom; for the first minute of a visit none comes within a hundred metres)
            if (off_ > 62.0) { vec2 q = vPlace.xz / 74.0 + time * vec2(0.035, 0.067); sunny *= 1.0 - 0.38 * smoothstep(0.44, 0.72, soft(q) * 0.75 + soft(q * 2.3 + 7.0) * 0.25) * smoothstep(62.0, 90.0, off_) * smoothstep(0.35, 0.60, soft(vec2(time / 95.0, 3.0))) * max(smoothstep(70.0, 100.0, time), smoothstep(105.0, 140.0, distance(vPlace.xz, cameraPosition.xz))); }
            #ifdef HAS_GLASS
            if (IS_GLASS) {
            #ifdef ROOM
            outgoingLight = room(vPlace, n, sunny, sky);
            #else
            outgoingLight = pane(vPlace, n, sky);
            #endif
            } else
            #endif
            outgoingLight = diffuseColor.rgb * (sunny + sky);
            #if (defined(HAS_PAINT) || defined(HAS_WOOD)) && !defined(COPY)
            vec3 mine_ = outgoingLight; if (drawn_) { mine_ = joinery(diffuseColor.rgb, sunny, sky); outgoingLight /= tone_; }
            #endif
            #ifdef SWAY
            // sun coming through the cloth, seen from underneath
            if (!gl_FrontFacing) outgoingLight += diffuseColor.rgb * vec3(0.30, 0.27, 0.22) * smoothstep(0.2, 0.8, sunlitRound(vPlace.xz + SUNWARD.xz * 7.0, 1.0));
            #endif
            #ifdef SHINY
            {
              vec3 v = normalize(vPlace - cameraPosition), w = facing_, r = reflect(v, w);
              // the sun itself, too small and too bright for the picture of the street: a hard spark wherever the curve throws it to the eye,
              // spread out where one pixel holds a whole curve, and a little haze round it
              float up_ = dot(w, SUNWARD), sunHere = up_ > 0.02 ? clamp(sunny.r / (SUNLIT.r * up_), 0.0, 1.0) : 0.0, turn_ = max(max(across.x, max(across.y, across.z)), 1e-4), tight = min(1800.0, 0.16 / (turn_ * turn_)), toSun = max(dot(r, SUNWARD), 0.0);
              float spark = sunHere * pow(toSun, tight) * min(tight / 1800.0 * 3.0, 1.0), haze = sunHere * pow(toSun, 36.0), graze_ = pow(1.0 - clamp(-dot(v, w), 0.0, 1.0), 5.0);
              float mottle = 0.45 + 0.75 * soft(vPlace.xy * 5.0 + vPlace.z * 4.0) * (0.6 + 0.6 * soft(vPlace.zy * vec2(29.0, 11.0) + vPlace.x * 17.0));
              if (IS_CHROME) {
              // black and white, as plating is: sky in its upper half, a dark line of houses, the pale road below that, and the dark under its own car
              // (a rod one or two pixels wide turns through sky and road within a pixel: there it gets the middle of the two, or it falls apart into dashes)
              float thin_ = smoothstep(0.30, 0.80, max(across.x, max(across.y, across.z))); spark *= 1.0 - 0.85 * thin_;
              vec3 c = seenFrom(vPlace, normalize(vec3(r.x, mix(r.y, 0.30, thin_), r.z)), max(blur, 5.0 * thin_)); c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(0.96, 1.0, 1.06), c, 0.55); c = mix(c, c * c * 2.4, 0.5) * mix(0.30, 1.0, smoothstep(-0.97, -0.55, r.y)); float pits = smoothstep(0.80, 0.88, soft(vPlace.xy * 310.0 + vPlace.z * 270.0)) * smoothstep(0.5, 0.75, soft(vPlace.xy * 13.0 + vPlace.z * 11.0));
              outgoingLight = c * vec3(0.84, 0.85, 0.87) + spark * vec3(4.0, 3.8, 3.3) + haze * 0.10 + (sunny + sky) * vec3(0.33, 0.29, 0.25) * 0.10 * mottle * (0.3 + 0.7 * max(w.y, 0.0)); outgoingLight = mix(outgoingLight, (sunny + sky) * vec3(0.16, 0.08, 0.04), 0.7 * pits * (1.0 - thin_) * smoothstep(5.0, 2.0, reach));
              } else {
              float shine = 0.045 + 0.80 * graze_;
              if (IS_STEEL) { shine = 0.15 + 0.45 * graze_; blur += 3.0; }          // cast, not plated
              #ifdef HAS_CABIN
              if (IS_CABIN) {
              // the windows of a car: through them its seats, its wheel, and the street beyond by the windows on the other side
              shine = 0.065 + 0.80 * graze_; float film = 0.10 * mottle + 0.16 * smoothstep(0.70, 1.0, soft(vPlace.xy * 9.0 + vPlace.z * 7.0));
              outgoingLight = cabin(vPlace, v, sunny, sky) * (1.0 - shine) + seenFrom(vPlace, r, max(blur - 1.0, 0.0)) * shine + spark * 2.5 + haze * 0.035 + (sunny + sky) * vec3(0.33, 0.30, 0.26) * film * 0.22;
              } else {
              // a headlamp: ribbed glass before a silvered bowl, which turns the street upside down; dark at its rim, the bulb in the middle
              vec2 fore = normalize(vCar.zw); vec3 ahead = vec3(fore.x, 0.0, fore.y), aside = vec3(fore.y, 0.0, -fore.x); vec2 q = vec2(dot(w, aside), w.y); float out_ = length(q), rib = sin(q.x * 46.0);
              vec3 hollow = normalize(ahead - 1.15 * (aside * (q.x + 0.05 * rib) + vec3(0.0, q.y, 0.0))), c = seenFrom(vPlace, reflect(v, hollow), 1.5); c = mix(c, c * c * 2.0, 0.5);
              outgoingLight = c * (0.62 + 0.16 * rib) * mix(1.0, 0.25, smoothstep(0.62, 0.95, out_)) * vec3(0.95, 0.96, 0.90) + (sunny + sky) * 0.10 * smoothstep(0.9, 0.3, out_); outgoingLight = mix(outgoingLight, (sunny + sky) * 0.42, 0.6 * smoothstep(0.17, 0.10, length(q - vec2(0.0, 0.02))));
              outgoingLight = outgoingLight * 0.92 + seenFrom(vPlace, r, 0.5) * shine + spark * 3.0 + (sunny + sky) * vec3(0.33, 0.29, 0.25) * 0.10 * mottle;
              }
              #else
              // lacquer: deep, nearly black where it is dark, with the street hard in it. After a dry August on gravel roads dust lies along
              // the sills and the wheel arches and thinly on what faces up, and takes the shine off
              float low = max(vPlace.y - 0.20, 0.0), film = clamp((0.012 + 0.95 * exp(-low * low * 13.0) * (0.62 + 0.38 * smoothstep(0.3, 0.7, soft(abs(w.y) > 0.7 ? vPlace.xz * 23.0 : vec2((vPlace.x + vPlace.z) * 15.0, vPlace.y * 27.0)))) + 0.05 * smoothstep(0.5, 1.0, w.y)) * mottle, 0.0, 0.92);
              if (IS_STEEL) film *= 0.30;          // somebody wipes his engine
              float shade_ = max(vLay.y, 0.0), pale_ = smoothstep(0.10, 0.45, dot(diffuse, vec3(0.3, 0.59, 0.11))); if (vLay.y < 0.0) film = min(film - vLay.y * (0.62 + 0.40 * soft(vec2((vPlace.x + vPlace.z) * 5.0, vPlace.y * 9.0))), 0.92);
              vec2 there_ = whereSeen(vPlace, r); vec3 mirror = mix(fromStreet(there_, blur), fromStreet(there_, blur + 2.6), 0.20); mirror = mix(mirror, mirror * mirror * 2.2, 0.55);
              if (!IS_STEEL) {
              // what makes enamel of it: along the flanks the street stands in it with a hard edge, the light road under a dark row of houses, and the sky above those on whatever leans back
              float edge_ = max(fwidth(r.y) * 1.2, 0.006); mirror *= mix(0.80, mix(0.36, 1.28, smoothstep(0.06, 0.36, r.y)), smoothstep(-edge_, edge_, r.y - 0.012)); shine = 0.058 + 0.80 * graze_;
              // dark lacquer has no colour of its own to speak of, only depth; and any car is darker towards its sills, which see more of the road's shade than of the sky
              outgoingLight *= mix(0.62, 1.0, smoothstep(0.02, 0.30, dot(diffuse, vec3(0.3, 0.59, 0.11)))) * mix(1.0, mix(0.60, 1.0, smoothstep(0.28, 0.98, vPlace.y)), smoothstep(0.75, 0.35, abs(w.y)));
              // white enamel three summers old: chalky, so it shines less; the sky's blue on what faces up, the road's grey-brown on what faces down, a soft shade under the waist
              shine *= 1.0 - 0.40 * pale_; float under_ = smoothstep(0.10, -0.70, w.y), chalk_ = pale_ > 0.0 ? soft(vec2((vPlace.x + vPlace.z) * 7.0, vPlace.y * 1.6)) * 0.6 + 0.2 : 0.5;
              outgoingLight *= mix(vec3(1.0), mix(vec3(1.0), vec3(0.88, 0.94, 1.03), smoothstep(0.30, 0.95, w.y)) * (0.93 + 0.12 * chalk_), pale_) * mix(vec3(1.0), vec3(0.82, 0.74, 0.64), under_);
              outgoingLight *= 1.0 - 0.15 * smoothstep(1.02, 0.985, vPlace.y) * smoothstep(0.82, 0.975, vPlace.y) * smoothstep(0.55, 0.25, abs(w.y));
              }
              outgoingLight *= 1.0 - 0.66 * shade_; mirror *= 1.0 - 0.85 * shade_; shine *= 1.0 - 0.5 * shade_;
              outgoingLight = mix(outgoingLight * 0.92, (sunny + sky) * (1.0 - 0.45 * shade_) * vec3(0.35, 0.305, 0.25), film * 0.75) * (1.0 - shine) + mirror * shine * 1.45 * (1.0 - 0.85 * film) + (spark * 60.0 + haze * 1.1) * shine * (1.0 - 0.9 * film);
              if (vLay.x > 0.2) {
                float what_ = floor(vLay.x * 4.0 + 0.5), d = vLay.x - what_ * 0.25;
                if (what_ < 1.5) outgoingLight *= 1.0 - 0.74 * covers(d, fineLay_, -0.0016, 0.0016) - 0.13 * covers(d, fineLay_, -0.0050, 0.0050);          // the gap round a door, its edges rolled
                else if (what_ < 2.5) outgoingLight = outgoingLight * (1.0 + 0.10 * covers(d, fineLay_, 0.0000, 0.0065) - 0.36 * covers(d, fineLay_, -0.0100, -0.0030)) + (sunny + sky) * vec3(0.060, 0.062, 0.066) * covers(d, fineLay_, 0.0010, 0.0055);
                else {
                  // a bright half-round strip: from its upper edge to its lower one it turns from the sky to the road, or gives the middle of the two where it is thinner than a pixel
                  float thin_ = smoothstep(0.0015, 0.0050, fineLay_); vec3 c = fromStreet(whereSeen(vPlace, normalize(vec3(r.x, mix(mix(-0.55, 1.0, clamp(d / 0.012 + 0.5, 0.0, 1.0)), 0.34, thin_), r.z))), mix(1.5, 5.0, thin_));
                  outgoingLight = mix(outgoingLight * (1.0 - 0.45 * covers(d, fineLay_, -0.0100, -0.0060)), c * vec3(0.84, 0.85, 0.87) + (sunny + sky) * 0.05, covers(d, fineLay_, -0.0060, 0.0060));
                }
              } else if (vLay.x < -0.25) {
                // the rubber mat on a running board: ribs along it, and dust trodden into the grooves
                float t = fract((-vLay.x - 0.3) / 0.0225), k = fineLay_ / 0.0225, rib_ = mix(0.60, smoothstep(0.30 - k, 0.30 + k, t) * smoothstep(1.0 + k, 1.0 - k, t), smoothstep(0.55, 0.20, k)), dust_ = clamp(0.30 + 0.75 * (soft(vPlace.xz * 7.0) - 0.35) + 0.25 * soft(vPlace.xz * 61.0), 0.0, 0.8);
                outgoingLight = (sunny + sky) * mix(vec3(0.075, 0.070, 0.066), vec3(0.30, 0.262, 0.215), dust_ * 0.75) * mix(0.42, 1.0, rib_);
              }
              #endif
              }
            }
            #endif
            #if !defined(COPY) && !defined(GLASS) && !defined(GROUND)
            if (!drawn_ || near < 1.0) {
              // wherever the photo has a say, its broad colour and dirt go over the surface's own detail, so that nobody sees the change
              vec3 plain = max(diffuse * (sunny + sky), vec3(0.004));
              #ifdef BRICK
              plain *= vec3(0.40, 0.185, 0.125);
              if (lent > 0.0) { vec3 k = clamp(lentTone / plain, 0.5, 1.6); outgoingLight *= mix(vec3(1.0), mix(vec3(dot(k, vec3(0.33))), k, 0.5), lent); }
              #endif
              float say = max(near * seen, there * (1.0 - seen)) * (1.0 - split_);                    // also over the edges and undersides of what was in sight
              #ifdef SHINY
              say *= 1.0 - smoothstep(2.0, 7.0, strayed);          // its edges would leave blocks of shade on smooth paint
              #endif
              toned_ = max(max(say, lent), split_);
              if (split_ > 0.0) {
                vec3 finer = clamp(diffuseColor.rgb / max(diffuse * (IS_WOOD ? IS_PAINT ? 0.66 : 0.76 : IS_PAINT ? 0.86 : 1.0), vec3(0.015)), 0.30, 1.6);
                vec3 kept_ = photoSoft(uv, clamp(1.7 * log2(stretch_) - 0.2, 0.0, 3.0));
                // red paint is never bluer than it is red: where the photo is, that was a pane or a gap beside it. Only how dark it is there counts
                if (diffuse.r > 1.6 * diffuse.b) kept_ = mix(kept_, dot(kept_, vec3(0.3, 0.59, 0.11)) / max(dot(diffuse, vec3(0.3, 0.59, 0.11)), 0.01) * diffuse, smoothstep(1.25, 0.95, kept_.r / max(kept_.b, 0.002)));
                // nor is pale paint ever as red as a sign that hung in the window over it
                else if (diffuse.b > 0.30) kept_ = mix(kept_, dot(kept_, vec3(0.45, 0.45, 0.10)) / max(dot(diffuse, vec3(0.45, 0.45, 0.10)), 0.01) * diffuse, smoothstep(1.7, 2.6, kept_.r / max(kept_.g, 0.002)));
                outgoingLight = mix(outgoingLight, kept_ * finer, split_);         // (drawn out long, it is read coarser, or every line of it would lie beside its own edge)
              }
              if (IS_FARSIDE) { if (say > 0.0) { vec3 k = clamp(photo(uv, 5.0) / plain, 0.5, 1.6); outgoingLight *= mix(vec3(1.0), mix(vec3(dot(k, vec3(0.33))), k, 0.3), 0.5 * say); } }      // no more than its general tone, and little of its colour
              else if (!IS_THING) {
              // striped or lettered cloth lends only its general tone, or the photo's stripes and letters would lie as ghosts beside its own
              #ifdef SWAY
              const float broad = 5.0;
              #else
              float broad = mix(2.6, 4.6, near);          // the closer, the broader, or its shadows and signs lie about as smears
              #endif
              if (say > 0.0) {
                // four looks round the spot, each only as good as it is clear of whatever stood in front there
                vec2 o = exp2(broad) * 0.7 / vec2(4096.0, 3072.0); vec3 tone = photo(uv, broad) * 0.05; float many = 0.05;
                for (int i = 0; i < 4; i++) { vec2 at = uv + o * vec2(i < 2 ? 1.0 : -1.0, i == 0 || i == 3 ? 1.0 : -1.0); float w = clearAt(at + (at - uv) * 0.6, c.w - slack); tone += photo(at, broad) * w; many += w; }
                tone /= many; tone = mix(tone, passed, by); outgoingLight = mix(outgoingLight, outgoingLight * clamp(tone / plain, mix(0.12, 0.40, near), mix(2.6, 1.7, near)), (0.8 - 0.15 * near) * say); }
              }
            }
            #if (defined(HAS_PAINT) || defined(HAS_WOOD)) && !defined(COPY)
            if (drawn_) { outgoingLight = mix(outgoingLight, mine_, near); toned_ = max(toned_, near); }
            #endif
            #endif
            #ifdef COPY
            {
              // a copied piece keeps its photograph, with the light it was taken in changed for the light where it stands
              vec3 was = SUNLIT * max(dot(ns, SUNWARD), 0.0) + SKYLIT * 0.5 + PALE * 0.3, now_ = sunny + sky, change = now_ / was; float dim = smoothstep(0.75, 0.3, change.g);
              // close to, where the picture is only a blur, the wood shows its own cracks and dirt; and pale paint in full sun stops short of burning out
              // the photo's small hard contrasts, which a picture loses each time it is laid out anew, given back: what a spot differs by from its near surroundings counts for more
              if (sighted) { vec3 round_ = photo(uv, max(-log2(max(size, 0.01)), 0.0) + 2.0); colour = clamp(colour + (colour - round_) * (0.65 + 0.35 * dim), colour * 0.35, colour * 1.7 + 0.01); }
              // brick from the right façade was photographed at a slant: its courses are there, but its upright joints have run into streaks. On the plain wall between and
              // over the windows (the arches keep the picture) three looks a third of a course apart leave the photo's tone and stains and none of its courses, and in that
              // tone bricks are laid afresh
              if (sighted && !IS_GLASS && !plain_ && vFrom.z < ${(FZ - 1).toFixed(2)} && vFrom.y > 5.62 && vFrom.y < 9.19) {
                float laid_ = (smoothstep(5.62, 5.68, vFrom.y) * smoothstep(7.70, 7.56, vFrom.y) + smoothstep(8.44, 8.54, vFrom.y)) * smoothstep(0.35, 0.75, size);
                if (laid_ > 0.0) {
                  float level = max(-log2(max(size, 0.01)), 0.0), third = 0.0457 / c.w, fine = 0.5 * (length(px_) + length(py_)); bool side_ = abs(n.x) > abs(n.z); vec2 w = vec2(side_ ? vPlace.z : vPlace.x, vPlace.y);
                  vec3 tone = (photo(uv, level) + photo(uv + vec2(0.0, third), level) + photo(uv - vec2(0.0, third), level)) / 3.0;
                  // a bricklayer's string sags, and no brick is quite as long as the next
                  vec2 k = w / vec2(0.207, 0.0685); k.y += 0.16 * (soft(vec2(w.x * 1.9, w.y * 0.8)) - 0.5); float row = floor(k.y); k.x += 0.5 * mod(row, 2.0) + 0.16 * (soft(vec2(w.x * 2.7, row * 5.3)) - 0.5);
                  vec2 one = floor(k), in_ = k - one, gap = (0.5 - abs(in_ - 0.5)) * vec2(0.207, 0.0685), own_ = w + one * 0.37; float b = dice(one), close_ = smoothstep(0.009, 0.004, fine);
                  float ragged = close_ * (0.005 * (soft(w * 47.0) - 0.5) + 0.004 * (soft(w * 170.0) - 0.5)), lime = (1.0 - clamp((min(gap.x, gap.y) + ragged - 0.0045) / max(fine, 0.0012) + 0.5, 0.0, 1.0)) * min(1.0, 0.0105 / fine);
                  vec3 body = tone * 0.95 * (b < 0.09 ? 0.62 : b > 0.95 ? 1.22 : 0.84 + 0.32 * dice(one + 3.0)); body *= mix(vec3(1.0), vec3(1.08, 0.97, 0.90), dice(one + 7.0));
                  if (close_ > 0.0) body *= 1.0 + close_ * (0.40 * (soft(own_ * vec2(34.0, 58.0)) - 0.5) + 0.30 * (soft(own_ * vec2(110.0, 160.0)) - 0.5));
                  vec3 mortar = mix(tone, vec3(dot(tone, vec3(0.3, 0.59, 0.11))) * vec3(1.10, 1.0, 0.90), 0.55) * 1.34 * (1.0 - 0.45 * close_ * smoothstep(0.75, 0.97, 1.0 - in_.y) * step(gap.y, gap.x)) * (0.82 + 0.36 * soft(w * vec2(9.0, 16.0)));
                  colour = mix(colour, mix(body, mortar, lime), laid_);
                }
              }
              float at_hand = max(smoothstep(1.0, 2.2, size), drawnOut); colour *= mix(vec3(1.0), wear_, vPlace.y < 4.1 ? at_hand : 0.85) /(1.0 + 0.6 * at_hand * max(dot(colour, vec3(0.3, 0.59, 0.11)) - 0.42, 0.0));
              float l = dot(colour, vec3(0.3, 0.59, 0.11)); colour = mix(colour, vec3(l), vTint.a) * vTint.rgb * vTint.rgb * 4.0;
              // shade is flatter than sun: what was dark under a cornice in the photo's afternoon had its shadow from that sun. What is really black, a gap or a pane, stays so
              // (over the shops there are no gaps but the windows, and those are glass: what is black there is only wood the film gave up on)
              if (!IS_GLASS) { if (vPlace.y > 4.1) colour += vec3(0.0085, 0.0050, 0.0044) * dim * vTint.rgb * 2.0; float d = max(dot(colour, vec3(0.3, 0.59, 0.11)), 1e-4); colour *= mix(1.0, vPlace.y > 4.1 ? pow(max(d, 0.004) / 0.20, -0.48) : pow(d / 0.20, -0.33) * smoothstep(0.0, 0.016, d), dim * step(d, 0.20)); rich_ = vPlace.y > 4.1 && !plain_ ? 0.02 : 0.18 - 0.10 * dim; }
              colour *= change;
              if (IS_GLASS) { vec2 at = vec2(abs(n.x) > abs(n.z) ? vPlace.z : vPlace.x, vPlace.y); vec4 m = mirrored(vPlace, n, at); m.a += 0.050 * smoothstep(0.30, 0.0, dot(sunny, vec3(0.33))); colour = colour * (1.0 - m.a) + m.rgb * m.a; near = 0.0; }          // (as in rooms.js)
              if (plain_) {
                // drawn wood, about as light or dark as the photo has it here (the root of it, so that the few pixels it had for a post don't show as clouds and bars)
                // (asked eight pixels wide, and in the light it has here: the drawn post must be as light and as warm as the picture it takes over from, or it changes as one walks up)
                vec3 self = max(vBase.rgb * vBase.rgb * now_, vec3(0.003)), wide_ = photo(uv, 3.0); wide_ = mix(wide_, vec3(dot(wide_, vec3(0.3, 0.59, 0.11))), vTint.a) * vTint.rgb * vTint.rgb * 4.0;
                { float d = max(dot(wide_, vec3(0.3, 0.59, 0.11)), 1e-4); wide_ *= mix(1.0, vPlace.y > 4.1 ? pow(max(d, 0.004) / 0.20, -0.48) : pow(d / 0.20, -0.33) * smoothstep(0.0, 0.016, d), dim * step(d, 0.20)); }
                vec3 tone = clamp(wide_ * change / self, 0.40, 2.6); tone = mix(vec3(dot(tone, vec3(0.3, 0.59, 0.11))), tone, 0.8) * 1.12;
                vec3 wood_ = outgoingLight * mix(vec3(1.0), tone, 0.92 * seen * (1.0 - 0.8 * drawnOut));
                // the side of a corner post is no picture at all, only a strip drawn out: there it is matchboard, each board its own, with a dark joint between
                if (vBase.a < 0.35 && drawnOut > 0.0) {
                  float across_ = (abs(n.x) > abs(n.z) ? vPlace.z : vPlace.x) / 0.115, fine = max(abs(n.x) > abs(n.z) ? span_.z : span_.x, 0.0008), joint = (0.5 - abs(fract(across_) - 0.5)) * 0.115, foot_ = smoothstep(0.55, 0.05, vPlace.y + 0.25 * (soft(vec2(across_ * 0.9, 3.0)) - 0.5));
                  wood_ *= 1.0 + drawnOut * (mix(0.90, 1.05, dice(vec2(floor(across_), 7.0))) * (1.0 - 0.62 * (1.0 - smoothstep(0.0025, 0.0025 + fine, joint)) * min(1.0, 0.006 / fine)) * mix(1.0, 0.72, foot_) - 1.0);
                }
                outgoingLight = mix(mix(outgoingLight, colour, seen), wood_, max(smoothstep(0.55, 1.4, size), drawnOut));
              } else
              outgoingLight = mix(outgoingLight, colour, seen * (1.0 - 0.5 * near));
              seen = 0.0;
            }
            #endif
            #if !defined(GROUND) && !defined(COPY) && !defined(SHINY) && !defined(INK)
            { vec2 out_ = abs(vPlace.xz - vec2(-9.0, -24.0)); if (max(out_.x, out_.y) > 168.0) { ${HAZE} } }
            #endif
            ${AIR}
          }
          outgoingLight = mix(outgoingLight, colour, seen * (1.0 - near));
        }
        #include <opaque_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`
  }
  material.customProgramCacheKey = () => 'plate ' + familyOf(material).join('/')
  return material
}
