// The ground. Three pieces of it, a little over a metre square, are laid stone by stone on the graphics chip while the page loads: the
// worn road, loose gravel, and concrete. Each keeps its colours apart from what the sun does to it (tiny shadows and lit edges), so that
// in the shade only the colours are left. A fourth, wider piece holds what wheels, feet and rain have done.
import * as THREE from 'three'
import { SUN } from './measure.js'

const TILE = 1.1, WEAR = 19          // metres
const vec = a => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`

const LUCK = `
  uvec3 mixed(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
  vec3 luck(ivec2 c, int n, int salt) { ivec2 m = ((c % n) + n) % n; return vec3(mixed(uvec3(uint(m.x), uint(m.y), uint(salt))) >> 8u) / 16777215.0; }
  // smooth noise that joins up with itself at the edges of the piece
  float lump(vec2 u, int n, int salt) {
    vec2 x = u * float(n), f = fract(x); ivec2 i = ivec2(floor(x)); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(luck(i, n, salt).x, luck(i + ivec2(1, 0), n, salt).x, f.x), mix(luck(i + ivec2(0, 1), n, salt).x, luck(i + ivec2(1, 1), n, salt).x, f.x), f.y);
  }
  float lumps(vec2 u, int n, int salt) { return lump(u, n, salt) * 0.5 + lump(u, n * 2, salt + 1) * 0.27 + lump(u, n * 4, salt + 2) * 0.15 + lump(u, n * 8, salt + 3) * 0.08; }`

// first the lie of it: height in two bytes, then which colour of stone. One shader for all three, told in numbers what to lay
const RELIEF = `varying vec2 at; uniform int kind; uniform vec4 bed, size_[4]; uniform vec3 look[4]; ${LUCK}
  // stones of one size, each somewhere in its own cell: few, how many cells have one; least and most, their radius in cells;
  // stick, how far they stand out for their size; sunk, how deep the lowest lie
  void lay(vec2 u, int n, float few, float least, float most, float stick, float sunk, int salt, inout float top, inout vec2 what) {
    vec2 x = u * float(n); ivec2 c = ivec2(floor(x));
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      ivec2 id = c + ivec2(i, j); vec3 a = luck(id, n, salt), b = luck(id, n, salt + 1), e = luck(id, n, salt + 2); if (b.x > few) continue;
      float r = mix(least, most, b.y * b.y); vec2 d = x - vec2(id) - 0.5 - (a.xy - 0.5) * 0.9; float w = a.z * 6.283; d = mat2(cos(w), sin(w), -sin(w), cos(w)) * d; d.y *= 1.0 + 0.7 * b.z;
      // broken, not turned: half round, half made of flat faces
      float f = 0.0; for (int k = 0; k < 6; k++) { float g = float(k) * 1.047 + e.x; f = max(f, dot(d, vec2(cos(g), sin(g))) / (r * (0.70 + 0.30 * fract(e.y * 7.0 + float(k) * 0.381)))); }
      float m = mix(length(d) / r, f, 0.62); if (m >= 1.0) continue;
      float size = r * ${TILE.toFixed(2)} / float(n), m2 = m * m, h = size * stick * (sqrt(1.0 - m2 * m2 * m) + 0.16 * dot(d, vec2(cos(e.y * 6.28), sin(e.y * 6.28))) / r) - size * sunk * e.x;          // worn flat on top, and seldom level
      if (h > top) { top = h; what = vec2(0.12 + 0.88 * e.y, e.z); }
    }
  }
  void main() {
    float rough = lumps(at, 9, 40), sand = luck(ivec2(at * 1024.0), 1024, 90).x; vec2 what = vec2(0.0, rough);
    float level = bed.x * (rough - 0.5) + bed.y * (lump(at, int(bed.w), 60) - 0.5) + bed.z * (sand - 0.5), top = kind == 2 ? -0.001 : level;
    for (int i = 0; i < 4; i++) { if (size_[i].x == 0.0) break; lay(at, int(size_[i].x), size_[i].y, size_[i].z, size_[i].w, look[i].x, look[i].y, int(look[i].z), top, what); }
    if (kind == 2) {
      // concrete: sand and a little fine gravel only where the skin of the cement has worn off
      float worn = smoothstep(0.42, 0.66, lumps(at, 6, 50)); if (top - 0.0006 * (1.0 - worn) <= level) { top = level; what = vec2(0.0, rough); }
      // pocks where grains have come out
      for (int k = 0; k < 2; k++) { int n = k == 0 ? 60 : 150; vec2 x = at * float(n); ivec2 c = ivec2(floor(x)); vec3 a = luck(c, n, 70 + k), b = luck(c, n, 75 + k); float r = 0.05 + 0.20 * b.y * b.y, q = length((x - vec2(c) - 0.3 - 0.4 * a.xy) * vec2(1.0, 0.7 + 0.6 * a.z)); if (b.x < 0.30 && q < r) { top -= 0.0022 * (1.0 - q / r); what = vec2(0.0, rough); } }
    }
    float h = clamp((top + 0.008) / 0.032, 0.0, 1.0) * 255.0; gl_FragColor = vec4(floor(h) / 255.0, fract(h), what);
  }`
// bed: how uneven what lies between the stones is, at three sizes, and how fine the middle one. size_: how many cells a side, and the first three
// numbers of lay(); look: the last three
const LAID = {
  road: { kind: 0, bed: [0.0015, 0.0004, 0.0005, 260], size_: [[210, 0.85, 0.26, 0.58], [104, 0.80, 0.26, 0.58], [52, 0.62, 0.22, 0.52], [27, 0.34, 0.18, 0.44]], look: [[0.40, 0.52, 1], [0.32, 0.44, 11], [0.27, 0.37, 21], [0.24, 0.31, 31]] },
  loose: { kind: 1, bed: [0.0014, 0.0006, 0.0007, 230], size_: [[200, 0.92, 0.28, 0.60], [96, 0.80, 0.26, 0.56], [46, 0.50, 0.20, 0.50], [19, 0.24, 0.14, 0.32]], look: [[0.62, 0.45, 2], [0.62, 0.52, 12], [0.58, 0.46, 22], [0.55, 0.36, 32]] },
  slab: { kind: 2, bed: [0.0012, 0.0005, 0.0004, 180], size_: [[230, 0.55, 0.24, 0.50], [90, 0.30, 0.20, 0.42], [0, 0, 0, 0], [0, 0, 0, 0]], look: [[0.24, 0.55, 3], [0.20, 0.50, 13], [0, 0, 0], [0, 0, 0]] }
}
// then its colours, against the ground's own colour as 1, and the sun on it, against the sun on level ground as 1; both halved to fit
const DRESS = `varying vec2 at; uniform int kind; uniform sampler2D relief; const vec3 S = ${vec(SUN.toArray())}; ${LUCK}
  float high(vec2 o) { vec4 r = texelFetch(relief, ivec2(gl_FragCoord.xy + o + 2048.0) % 1024, 0); return (r.r + r.g / 255.0) * 0.032; }
  void main() {
    const float one = ${(TILE / 1024).toFixed(7)}; vec4 here = texelFetch(relief, ivec2(gl_FragCoord.xy), 0); float h = high(vec2(0.0)), gone = 0.0, hid = 0.0;
    vec3 n = normalize(vec3(high(vec2(-1.0, 0.0)) - high(vec2(1.0, 0.0)), 2.0 * one, high(vec2(0.0, -1.0)) - high(vec2(0.0, 1.0)))); vec2 way = normalize(S.xz); float rise = S.y / length(S.xz) * one;
    for (int i = 1; i <= 30; i++) { float d = float(i) * 1.15; gone = max(gone, (high(way * d) - h - d * rise) / (one * (0.5 + 0.06 * d))); }
    for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; vec2 o = vec2(cos(a), sin(a)); hid += max(high(o * 4.0) - h, 0.0) / (4.0 * one) + max(high(o * 10.0) - h, 0.0) / (10.0 * one); }
    float sun = max(dot(n, S), 0.0) / S.y * (1.0 - clamp(gone, 0.0, 1.0)), tone = here.b, hue = here.a; vec3 c;
    if (tone < 0.05) c = (kind == 0 ? vec3(0.82, 0.795, 0.76) : kind == 1 ? vec3(0.86, 0.82, 0.76) : vec3(1.0)) * (0.86 + 0.28 * hue) * (0.92 + 0.16 * luck(ivec2(gl_FragCoord.xy), 1024, 91).x);
    else {
      tone = (tone - 0.12) / 0.88;
      if (kind == 0) c = hue < 0.11 ? vec3(0.70, 0.56, 0.44) * (0.7 + 0.6 * tone) : hue < 0.26 ? vec3(0.58, 0.58, 0.60) * (0.7 + 0.6 * tone) : hue < 0.38 ? vec3(1.62, 1.59, 1.50) * (0.80 + 0.30 * tone) : hue < 0.44 ? vec3(1.10, 0.85, 0.70) : vec3(1.13, 1.09, 1.03) * (0.72 + 0.56 * tone);
      else if (kind == 1) c = hue < 0.14 ? vec3(0.66, 0.51, 0.39) * (0.7 + 0.6 * tone) : hue < 0.23 ? vec3(0.58, 0.57, 0.58) * (0.7 + 0.6 * tone) : hue < 0.38 ? vec3(1.46, 1.45, 1.40) * (0.82 + 0.25 * tone) : hue < 0.43 ? vec3(1.06, 0.83, 0.68) : vec3(1.09, 1.05, 0.99) * (0.76 + 0.48 * tone);
      else c = hue < 0.16 ? vec3(0.74, 0.68, 0.61) : hue < 0.26 ? vec3(0.76) : hue < 0.36 ? vec3(1.20, 1.19, 1.15) : vec3(1.02, 1.0, 0.97) * (0.88 + 0.22 * tone);
    }
    gl_FragColor = vec4(c / (1.0 + 0.20 * hid) * 0.5, clamp(sun, 0.0, 2.0) * 0.5);
  }`
// red: grit and scuffing from 4 cm to a metre; green: broad swells of dust; blue: marks of tyres, drawn over it; alpha: where loose stones gather, in clumps
const WORN = `varying vec2 at; ${LUCK}
  void main() {
    float fine = lump(at, 380, 1) * 0.26 + lump(at, 190, 2) * 0.24 + lump(at, 90, 3) * 0.22 + lump(at, 41, 4) * 0.16 + lump(at, 19, 5) * 0.12, broad = lumps(at + 0.02 * vec2(lump(at, 11, 21), lump(at, 11, 22)), 5, 6);
    float clump = lump(at, 300, 10) * 0.34 + lump(at, 130, 11) * 0.30 + lump(at, 52, 12) * 0.20 + lump(at, 17, 13) * 0.16;
    gl_FragColor = vec4(clamp((fine - 0.5) * 1.9 + 0.5, 0.0, 1.0), clamp((broad - 0.5) * 1.6 + 0.5, 0.0, 1.0), 0.0, clamp((clump - 0.5) * 2.0 + 0.5, 0.0, 1.0));
  }`

export const ground = { road: { value: null }, loose: { value: null }, slab: { value: null }, wear: { value: null } }
// the four shaders that do it
const plane = 'varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }'
const bake = (vertexShader, fragmentShader, more = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, depthTest: false, depthWrite: false, ...more })
const HANDS = {
  relief: () => bake(plane, RELIEF, { uniforms: Object.fromEntries(['kind', 'bed', 'size_', 'look'].map(k => [k, { value: LAID.road[k] }])) }), dress: () => bake(plane, DRESS, { uniforms: { relief: { value: null }, kind: { value: 0 } } }), worn: () => bake(plane, WORN),
  tyres: () => bake('attribute vec3 across; varying vec3 e; varying vec2 at; void main() { e = across; at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }', `varying vec3 e; varying vec2 at; ${LUCK}
    void main() { float side = 1.0 - smoothstep(0.55, 1.0, abs(e.x)); gl_FragColor = vec4(0.0, 0.0, side * e.z * (0.35 + 0.65 * lump(fract(at * 0.5 + 0.5), 60, 5)), 0.0); }`, { side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
}
export const groundHands = () => Object.values(HANDS).map(f => f())
export function layGround(renderer) {
  const eye = new THREE.Camera(), { autoClear } = renderer
  const whole = new THREE.BufferGeometry(); whole.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const draw = (target, geometry, material) => { const m = new THREE.Mesh(geometry, material), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); renderer.setRenderTarget(target); renderer.render(s, eye) }
  const piece = (n = 1024) => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.texture.anisotropy = 16; return t }
  const relief = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const lay = HANDS.relief(), dress = HANDS.dress(), worn = HANDS.worn(), tyres = HANDS.tyres(); dress.uniforms.relief.value = relief.texture
  for (const kind of ['road', 'loose', 'slab']) {
    const t = piece(); for (const k in LAID[kind]) lay.uniforms[k].value = [LAID[kind][k]].flat(k === 'bed' ? 1 : 2); lay.uniforms.kind.value = LAID[kind].kind; dress.uniforms.kind.value = LAID[kind].kind
    draw(relief, whole, lay); draw(t, whole, dress); ground[kind].value = t.texture
  }
  relief.dispose()
  // tyre marks: pairs of long bent bands, a car's width apart, ribbed and patchy
  let seed = 77; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const at = [], across = [], index = []
  for (let k = 0; k < 9; k++) {
    let x = chance() * WEAR, y = chance() * WEAR, a = chance() * 6.283, bend = (chance() - 0.5) * 0.09; const turn = (chance() - 0.5) * 0.010, dark = 0.35 + chance() * 0.65, first = [at.length / 3, 0], n = 26 + Math.floor(chance() * 26), rows = []
    for (let i = 0; i <= n; i++) { rows.push([x, y, a]); x += Math.cos(a) * 0.36; y += Math.sin(a) * 0.36; a += bend; bend += turn * 0.3 }
    void first
    for (const track of [-0.72, 0.72]) for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) {
      const from = at.length / 3; rows.forEach(([rx, ry, ra], i) => { for (const e of [-1, 1]) { const o = track + e * 0.085; at.push(((rx - Math.sin(ra) * o) / WEAR + ox) * 2 - 1, ((ry + Math.cos(ra) * o) / WEAR + oy) * 2 - 1, 0); across.push(e, i * 0.36, dark * Math.sin(Math.min(1, i / 7, (n - i) / 7) * Math.PI / 2)) } if (i) { const p = from + i * 2; index.push(p - 2, p - 1, p, p, p - 1, p + 1) } })
    }
  }
  const marks = new THREE.BufferGeometry(); marks.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); marks.setAttribute('across', new THREE.Float32BufferAttribute(across, 3)); marks.setIndex(index)
  const wear = piece(768); draw(wear, whole, worn); renderer.autoClear = false; draw(wear, marks, tyres); for (const m of [lay, dress, worn, tyres]) m.dispose()
  renderer.autoClear = autoClear; renderer.setRenderTarget(null); ground.wear.value = wear.texture; whole.dispose(); marks.dispose()
}

// ---- what gathers before a door: a grey path trodden out from the step, slops thrown over it, drips and spots. It only darkens what is
// under it. Each door: where its middle is, which way it looks, how wide it is
export const doors = []
export const doorway = (frame, u, w, wide, high = 0.12) => { const p = frame.localToWorld(new THREE.Vector3(u, high, w)), n = new THREE.Vector3(0, 0, 1).transformDirection(frame.matrixWorld); doors.push({ p, n, wide }) }
export function soil(scene, plateEye) {
  const at = [], spot = [], index = []
  doors.forEach(({ p, n, wide }, k) => {
    const i = at.length / 3, luck = (k * 0.618034) % 1, y = p.x > -3 && p.x < 32 && p.z > -13.4 && p.z < 24 ? 0 : p.y          // the lot has no pavement
    for (const [a, b] of [[-1.7, 0], [1.7, 0], [1.7, 2.7], [-1.7, 2.7]]) { at.push(p.x + n.z * a + n.x * b, y + 0.004, p.z - n.x * a + n.z * b); spot.push(a, b, wide, luck) }
    index.push(i, i + 2, i + 1, i, i + 3, i + 2)
  })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('spot', new THREE.Float32BufferAttribute(spot, 4)); g.setIndex(index)
  const m = new THREE.Mesh(g, dirt(plateEye)); scene.add(m); return m
}
export const dirt = plateEye => new THREE.ShaderMaterial({
    uniforms: { plateEye }, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    vertexShader: 'attribute vec4 spot; varying vec4 s; varying vec3 p; void main() { s = spot; p = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec4 s; varying vec3 p; uniform vec3 plateEye;
      float dice(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); }
      float soft(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 q = p.xz; float u = s.x + 0.25 * (soft(q * 2.0) - 0.5), d = s.y, worn = soft(q * 3.1) * 0.45 + soft(q * 9.0) * 0.30 + soft(q * 27.0) * 0.25, hold = smoothstep(1.7, 1.2, abs(s.x)) * smoothstep(2.7, 1.9, d);
        // the path spreads as it leaves the step
        float path = exp(-pow(u / (s.z * 0.42 + 0.30 * d), 2.0)) * exp(-d * 0.75), dark = 1.05 * path * smoothstep(0.14, 0.70, worn);
        // under the sill dirt is never swept out
        dark = max(dark, 0.6 * exp(-d * 16.0) * smoothstep(s.z * 0.75, s.z * 0.5, abs(s.x)) * (0.5 + worn));
        // where the bucket goes: one ragged splash to one side, dried with a darker rim
        vec2 c = vec2((s.w < 0.5 ? -1.0 : 1.0) * (0.35 + 0.5 * s.w), 1.0 + 0.6 * fract(s.w * 7.0)); float r = length((s.xy - c) * vec2(1.0, 0.75)) + 0.34 * (soft(q * 4.0 + 7.0) - 0.5) + 0.10 * (soft(q * 15.0) - 0.5), size = 0.32 + 0.28 * fract(s.w * 13.0);
        dark = max(dark, step(0.35, fract(s.w * 5.0)) * (0.20 * smoothstep(size, size - 0.12, r) + 0.17 * smoothstep(0.05, 0.0, abs(r - size + 0.05))) * (0.6 + 0.6 * worn));
        // drips and trodden spots
        for (int k = 0; k < 2; k++) { float per = k == 0 ? 3.5 : 9.0; vec2 t = q * per, i = floor(t), e = fract(t) - 0.3 - 0.4 * vec2(dice(i), dice(i + 3.0)); float w = 0.02 + 0.10 * pow(dice(i + 5.0), 3.0); dark = max(dark, step(dice(i + 9.0), 0.30) * 0.55 * dice(i + 11.0) * smoothstep(w + 0.02, w - 0.01, length(e * vec2(1.0, 1.3)) + 0.02 * soft(q * 90.0)) * exp(-d * 0.5)); }
        gl_FragColor = vec4(mix(vec3(1.0), vec3(0.45, 0.41, 0.37), min(dark, 1.0) * hold * smoothstep(1.0, 6.0, distance(cameraPosition, plateEye))), 1.0);
      }`
})

// ---- in the shader of everything one walks on
export const GROUND_HEAD = `
  // (everything here is left out, by a real branch, wherever it can be known beforehand that it would change nothing)
  uniform sampler2D road, loose, slab, wear; varying vec4 vRoad, vLoose, vSlab;
  // the wear of the ground, at two sizes
  vec4 worn_, wider_; void wornAt() { vec2 p = vPlace.xz; worn_ = texture2D(wear, p / ${WEAR.toFixed(1)}); wider_ = texture2D(wear, mat2(0.80, 0.60, -0.60, 0.80) * p / 43.0 + 0.31); }
  // a piece taken from two places at once and joined between its stones, so that it never lines up with itself. from_: which two, how far from the one to the other
  vec4 from_; float over_; vec2 at_, gx_, gy_;
  void strew(vec2 p, vec2 dx, vec2 dy) { float k = soft(p * 0.9 + 3.0) * 7.0, i = floor(k); over_ = k - i; at_ = p / ${TILE.toFixed(2)}; gx_ = dx; gy_ = dy; from_ = vec4(dice(vec2(i, 1.0)), dice(vec2(i, 2.0)), dice(vec2(i + 1.0, 1.0)), dice(vec2(i + 1.0, 2.0))); }
  // (once the one is read it is known whether anything of the other can still show, whatever it may be there)
  vec4 strewn(sampler2D t, vec4 middling) {
    vec4 a, b;
    if (over_ < 0.5) { a = textureGrad(t, at_ + from_.xy, gx_, gy_); if (over_ + 0.5 * (1.0 - a.a) <= 0.38) return a / middling; b = textureGrad(t, at_ + from_.zw, gx_, gy_); }
    else { b = textureGrad(t, at_ + from_.zw, gx_, gy_); if (over_ - 0.5 * (1.0 - b.a) >= 0.62) return b / middling; a = textureGrad(t, at_ + from_.xy, gx_, gy_); }
    return mix(a, b, smoothstep(0.38, 0.62, over_ + 0.5 * (b.a - a.a))) / middling;
  }
  // single stones too big and too rare for the pieces, one at most in each cell of the ground: colour in rgb, how much of it here in a; dims what lies in its shadow
  vec4 pebble(vec2 p, float per, float few, float least, float most, float tooth, inout float shade) {
    vec2 q = p * per, id = floor(q); if (dice(id + 11.0) > few) return vec4(0.0);
    float r = mix(least, most, pow(dice(id + 5.0), 3.0)), edge = max(tooth * per * 0.7, r * 0.12); vec2 d = fract(q) - 0.25 - 0.5 * vec2(dice(id), dice(id + 1.7)); if (dot(d, d) > (2.0 * r + 1.3 * edge) * (2.0 * r + 1.3 * edge)) return vec4(0.0);
    float a = 6.283 * dice(id + 2.3), k = dice(id + 9.0), seen = clamp(r / max(tooth * per * 0.8, 1e-5), 0.0, 1.0);
    vec2 s = vec2(${(SUN.x / Math.hypot(SUN.x, SUN.z)).toFixed(3)}, ${(SUN.z / Math.hypot(SUN.x, SUN.z)).toFixed(3)}), e = mat2(cos(a), sin(a), -sin(a), cos(a)) * d; e.y *= 1.0 + 0.6 * dice(id + 3.1);
    float round_ = length(e) * (1.0 + 0.13 * sin(3.0 * atan(e.y, e.x) + a) + 0.07 * sin(5.0 * atan(e.y, e.x) + 2.0 * a)), on = 1.0 - smoothstep(r - edge, r + edge, round_);
    vec2 t = d + s * r * 0.75; t -= s * clamp(dot(t, s), -r * 0.5, r * 0.4); shade = min(shade, 1.0 - 0.80 * seen * (1.0 - on) * (1.0 - smoothstep(r * 0.72 - edge, r * 0.72 + edge, length(t))));
    vec3 c = k < 0.30 ? vec3(0.27, 0.205, 0.15) : k < 0.45 ? vec3(0.21, 0.205, 0.20) : k < 0.72 ? vec3(0.62, 0.60, 0.56) : vec3(0.43, 0.40, 0.36);
    return vec4(c * (0.8 + 0.4 * dice(id + 6.0)) * (1.0 + 0.55 * dot(d / r, s)), on * seen * seen);
  }
  // a crack along a wandering line: x how far into it, y the lit or shaded lip beside it. off: metres from the line, signed; sunny: which side of it faces the sun
  vec2 crack(float off, vec2 p, float tooth, float sunny, float open) {          // open: 1 for the road; a slab of concrete only parts by a hair
    float bits = soft(p * 31.0) * 0.6 + soft(p * 83.0) * 0.4, wide = 0.0012 + open * (0.0003 + 0.010 * pow(soft(p * 2.3 + 17.0), 2.0) + 0.016 * smoothstep(0.62, 0.80, soft(p * 9.0)) * bits), blur = max(tooth * 0.75, 0.0015), d = abs(off + 0.010 * (soft(p * 14.0) - 0.5) + 0.004 * (soft(p * 47.0) - 0.5)) - wide;
    return vec2((1.0 - smoothstep(-blur, blur, d)) * clamp((wide + 0.002) / blur, 0.0, 1.0), sign(off) * sunny * (1.0 - smoothstep(0.0, 0.012 + blur, abs(d - 0.004))) * clamp(0.006 / blur, 0.0, 1.0));
  }`

export const GROUND_BODY = `
  {
    vec2 p = vPlace.xz; float tooth = length(span_.xz) * 0.7; bool level = abs(flat_.y) > 0.5;
    vec2 g = level ? p : vec2(p.x + p.y, vPlace.y); vec4 stones = vec4(1.0);
    strew(g, (level ? px_.xz : vec2(px_.x + px_.z, px_.y)) / ${TILE.toFixed(2)}, (level ? py_.xz : vec2(py_.x + py_.z, py_.y)) / ${TILE.toFixed(2)});
    #ifdef KERB
    {
      // cast in lengths, rounded and knocked along the edge, dirty at the foot
      stones = strewn(slab, vSlab); vec3 c = diffuseColor.rgb; float along = p.x + p.y, foot = vPlace.y / 0.10, knock = soft(vec2(along * 9.0, vPlace.y * 14.0)) * 0.5 + soft(vec2(along * 31.0, vPlace.y * 40.0 + (p.x - p.y) * 20.0)) * 0.5;
      { float piece = along / 1.83, e = abs(fract(piece) - 0.5) * 1.83; c *= mix(0.80, 1.10, dice(vec2(floor(piece), 31.0))) * (1.0 - 0.45 * smoothstep(0.905, 0.912, e) * clamp(0.02 / max(tooth, 0.001), 0.0, 1.0)); }          // each length its own tone, a dark joint between
      c *= mix(0.86, 1.06, soft(vec2(along * 0.7, 1.0))) * mix(0.80, 1.05, soft(vec2(along * 5.0, vPlace.y * 11.0)));
      c *= mix(vec3(1.0), vec3(0.62, 0.57, 0.50), (level ? 0.0 : 1.0) * smoothstep(0.55, 0.0, foot + 0.35 * (soft(vec2(along * 3.0, 4.0)) - 0.5)));
      c = mix(c, vec3(0.45, 0.42, 0.375), 0.6 * smoothstep(0.66, 0.74, knock) * smoothstep(0.45, 0.9, foot)); if (level) c *= 1.0 - 0.25 * smoothstep(0.55, 0.8, soft(p * 6.0)) * soft(p * 27.0);
      diffuseColor.rgb = c * stones.rgb; sunOn = level ? stones.a : 1.0; grit = stones.rgb;
    }
    #else
    // where the open lot is, where grass begins well away from the streets, and trodden earth behind the pavements
    float lot = smoothstep(-19.0, -13.5, p.y + 1.5 * sin(p.x * 0.4)) * smoothstep(-14.5, -11.0, p.x + 1.2 * sin(p.y * 0.5)); vec2 off = abs(p + vec2(9.0, 24.0)); float beside = min(off.x, off.y), out_ = smoothstep(172.0, 178.0, max(off.x, off.y));
    float field = beside < 36.0 && out_ <= 0.0 ? 0.0 : smoothstep(mix(42.0, 9.0, out_), mix(56.0, 10.4, out_), beside + mix(5.0, 1.0, out_) * soft(p * mix(0.08, 1.1, out_))), yard = lot * (1.0 - smoothstep(20.0, 28.0, p.y));
    float behind = min(abs(p.x + 8.8) - 5.8, abs(p.y + 24.6) - 6.1), back = level && behind > 4.2 ? smoothstep(4.5, 4.9, behind + 0.25 * soft(p * 2.3)) * (1.0 - field) * (1.0 - lot * (1.0 - smoothstep(24.0, 34.0, p.x))) : 0.0;
    vec4 w = worn_, v = wider_; vec3 c = diffuseColor.rgb; float shade = 1.0;
    // the same picture of wear twice more, very large, for shapes from three to thirty metres; less of it round the crossing, where the photo lies with its own
    float away = mix(0.85, 1.0, smoothstep(9.0, 24.0, length(p + vec2(9.0, 24.0)))); vec2 big_ = vec2(0.5);
    if (away > 0.0) big_ = vec2(texture2D(wear, mat2(0.28, 0.96, -0.96, 0.28) * p / 131.0 + 0.17).g, texture2D(wear, mat2(0.92, -0.39, 0.39, 0.92) * p / 67.0 + 0.57).g);
    #ifdef HAS_WALK
    if (IS_WALK && back < 0.5 && field < 0.5) {          // and in front of the houses, past the shops, it is a lawn
      // slabs five feet square, poured by hand: each its own tone, their edges broken, dirt and sand packed in the joints
      stones = strewn(slab, vSlab);
      if (level) {
        vec2 q = p / 1.52 + vec2(0.13, 0.42), id = floor(q), f = fract(q), e = min(f, 1.0 - f) * 1.52; float edge = min(e.x, e.y), corner = max(e.x, e.y), luck_ = dice(id + 3.0);
        float blur = max(tooth * 0.8, 0.0012), joint = 0.0, deep = 0.0, thin = clamp(0.009 / blur, 0.0, 1.0);
        if (edge < 0.12 + blur) {
          float gnawed = soft(p * 23.0) * 0.55 + soft(p * 61.0) * 0.45, bite = 0.0035 + 0.007 * soft(p * 7.0) + 0.050 * smoothstep(0.60, 0.80, soft(p * 3.1 + 8.0)) * smoothstep(0.35, 0.75, gnawed) + 0.055 * smoothstep(0.16, 0.02, corner) * step(0.62, dice(floor(q + 0.5) + 5.0)) * gnawed;
          joint = 1.0 - smoothstep(-blur, blur, edge - bite); deep = 1.0 - smoothstep(-blur, blur, edge - 0.0045);
        }
        float calm = smoothstep(0.16, 0.03, tooth);          // far off slabs run into one another; drawn one by one they would look like bricks
        thin *= mix(0.3, 1.0, calm); c *= mix(0.98, mix(0.95, 1.01, dice(id)), calm) * mix(vec3(1.0), mix(vec3(0.993, 1.0, 1.007), vec3(1.01, 1.0, 0.987), dice(id + 8.0)), calm) * (1.0 + (0.05 + 0.12 * smoothstep(0.002, 0.012, tooth)) * (w.r - 0.5) + 0.10 * (soft(p * vec2(37.0, 5.0)) * soft(p * vec2(6.0, 41.0)) - 0.25) + 0.16 * (v.g - 0.5)) * (1.0 - 0.13 * calm * exp(-edge * 11.0) * (0.4 + 0.9 * w.a));
        // not all poured in one year: here a dark old one, there a pale new one; and over them all, stains that know nothing of joints
        float year = dice(id + 14.0); c *= mix(1.0, year < 0.035 ? 0.86 : year > 0.975 ? 1.10 : mix(0.98, 1.013, dice(id + 15.0)), calm) * (1.0 - away * 0.26 * smoothstep(0.52, 0.74, big_.y * 0.55 + v.g * 0.45 + 0.25 * (w.r - 0.5))) * (1.0 + away * 0.10 * smoothstep(0.55, 0.75, big_.x));
        // where the skin of the cement has gone, the sand in it shows
        float sandy = 0.8 * smoothstep(0.52, 0.66, v.r * 0.5 + w.g * 0.5 + 0.3 * (stones.g - 1.0)); if (sandy > 0.0) stones = mix(stones, vec4(mix(vec3(1.0), strewn(road, vRoad).rgb, 0.55) * 0.95, stones.a), sandy);
        // rain has run dirt towards the kerb in places, feet have polished the middle
        c *= 1.0 - 0.15 * smoothstep(0.56, 0.80, w.g * 0.6 + w.r * 0.4);
        if (luck_ > 0.83) {
          float a = 6.283 * dice(id + 1.0); vec2 n = vec2(cos(a), sin(a)); float line = dot(p - (id - vec2(0.13, 0.42) + 0.35 + 0.3 * vec2(dice(id + 6.0), dice(id + 7.0))) * 1.52, n) + 0.26 * (soft(p * 1.9 + 40.0) - 0.5) + 0.07 * (soft(p * 6.0) - 0.5);
          vec2 k = crack(line, p, tooth, dot(n, vec2(0.809, 0.588)), 0.28); c *= mix(vec3(1.0), vec3(0.34, 0.30, 0.26), 0.85 * k.x); shade *= 1.0 + 0.22 * k.y;
        }
        // no broom gets right up to the foot of a wall
        float foot = p.y < -33.6 || p.y > -14.8 ? min(abs(p.x + 18.2), abs(p.x - 0.1)) : 9.0; if (p.x < -18.0 || p.x > -0.1) foot = min(foot, min(abs(p.y + 33.8), abs(p.y + 14.6)));
        c *= mix(vec3(1.0), vec3(0.52, 0.48, 0.43), (0.75 * exp(-foot * 14.0) + 0.30 * exp(-foot * 2.6)) * (0.35 + 0.8 * w.r) * smoothstep(0.1, 0.5, soft(p * 0.9 + 5.0) + 0.2));
        // black spots trodden in, and small round drips
        for (int i = 0; i < 2; i++) { float per = i == 0 ? 2.3 : 8.0; vec2 s = p * per, n = floor(s); if (dice(n + 24.0) > 0.16) continue; vec2 d = fract(s) - 0.3 - 0.4 * vec2(dice(n + 21.0), dice(n + 22.0)); float r = (i == 0 ? 0.045 : 0.06) * (0.25 + pow(dice(n + 23.0), 2.0)), b = max(tooth * per, r * 0.25), a = atan(d.y, d.x) + 6.28 * dice(n + 25.0); c *= 1.0 - (i == 0 ? 0.42 : 0.26) * dice(n + 26.0) * (1.0 - smoothstep(r - b, r + b, length(d * vec2(1.0, 1.0 + 0.5 * dice(n + 27.0))) * (1.0 + 0.10 * sin(a * 2.0) + 0.08 * sin(a * 5.0)))) * clamp(r / b, 0.0, 1.0); }
        vec3 chipped = c * vec3(0.88, 0.85, 0.80); c *= stones.rgb; sunOn = stones.a;
        if (max(joint, deep) * thin > 0.002) {
          vec4 sand = strewn(loose, vLoose); vec3 dirt = vec3(0.235, 0.205, 0.165) * sand.rgb * (0.75 + 0.5 * w.r);
          c = mix(c, chipped * sand.rgb, joint * 0.8 * thin); c = mix(c, mix(dirt, dirt * 0.45, smoothstep(0.55, 0.3, soft(p * 4.0 + 11.0))), deep * thin); sunOn = mix(stones.a, sand.a * 0.8, joint * thin);
        }
        vec4 grain = pebble(p, 5.0, 0.10, 0.012, 0.05, tooth, shade); c = mix(c, grain.rgb, grain.a);
        grit = stones.rgb * mix(1.0, stones.a, 0.8);
      } else c *= stones.rgb * mix(0.8, 1.05, soft(vec2(g.x * 4.0, g.y * 9.0))) * mix(vec3(0.70, 0.65, 0.58), vec3(1.0), smoothstep(0.0, 0.06, vPlace.y));
    } else
    #endif
    {
      // ---- the road: old gravel and oil, rolled flat by thirty years of wheels
      float open_ = (1.0 - yard) * (1.0 - field) * (1.0 - back), town = smoothstep(14.0, 70.0, length(p + vec2(9.0, 24.0))); vec3 tar = c * mix(vec3(1.0), vec3(0.87, 0.88, 0.90), town), pale = vec3(0.640, 0.592, 0.540);
      // the lanes of both streets, each fading out at the crossing: wheels wear two smooth, darker tracks, and throw what is loose to the crown and the kerb
      float track = 0.0, thrown = 0.0, oil = 0.0;
      for (int i = 0; i < 2; i++) {
        float a = i == 0 ? p.x + 8.5 : p.y + 24.4, l = i == 0 ? p.y : p.x, half_ = i == 0 ? 5.3 : 5.9, on = smoothstep(half_ + 0.05, half_ - 0.1, abs(a)) * smoothstep(5.0, 14.0, abs(i == 0 ? p.y + 24.4 : p.x + 8.5)); if (on <= 0.0) continue;
        float s = a + 0.8 * (soft(vec2(l * 0.06, 3.0 + a * 0.2)) - 0.5) + 0.16 * (w.r - 0.5), lane = abs(abs(s) - 1.75);
        track = max(track, on * exp(-pow((lane - 0.72) / 0.30, 2.0)) * (0.45 + 0.55 * soft(vec2(l * 0.11, sign(s) * 5.0)))); thrown = max(thrown, on * max(smoothstep(1.5, 0.05, half_ - abs(a)) * (0.55 + 0.45 * soft(vec2(l * 0.23, sign(a) * 3.0))), 0.62 * exp(-pow(s / 0.6, 2.0)) * soft(vec2(l * 0.13, 4.0))));
        // engines drip along the middle of each lane, and stand and drip where cars are left by the kerb
        float in_ = half_ - abs(a); oil = max(oil, on * max(0.40 * exp(-pow(lane / 0.24, 2.0)), smoothstep(0.35, 0.95, in_) * smoothstep(2.5, 1.7, in_) * smoothstep(0.40, 0.72, soft(vec2(l * 0.29, sign(a) * 9.0 + 20.0)))));
      }
      // drifts of loose gravel: along the gutters and the crown, along the edge of the lot, here and there elsewhere
      float edge_ = lot * (1.0 - lot) * 4.0, drift = max(max(thrown, 0.80 * edge_), 0.62 * smoothstep(0.66, 0.86, v.g)) * open_ + 0.30 * (w.a - 0.5); vec4 grains = vec4(1.0);
      // it thins out stone by stone, not along a line
      if (drift > 0.12 || yard > 0.1 || back > 0.0) { grains = strewn(loose, vLoose); drift = smoothstep(0.36, 0.84, drift + 0.25 * (grains.a - 1.0)); } else drift = 0.0;
      float strewn_ = clamp(max(drift * 0.85, max(smoothstep(0.35, 0.65, yard + 0.45 * (w.a - 0.5)), back)), 0.0, 1.0);
      // dust has settled over the stones in one place and been blown off them in another
      stones = grains; if (strewn_ < 0.998) { stones = strewn(road, vRoad); float dusty = smoothstep(0.38, 0.72, w.r * 0.65 + w.g * 0.35 + 0.25 * (1.0 - stones.g)); stones = mix(stones, vec4(1.03, 1.0, 0.96, 1.0), 0.62 * dusty); stones = mix(stones, grains, strewn_); }
      stones = mix(vec4(1.0), stones, 1.0 - 0.38 * track * open_); float far_ = smoothstep(0.002, 0.012, tooth);
      vec3 rolled = tar * (1.0 - 0.13 * track) * (1.0 + (0.05 + 0.08 * far_) * (w.r - 0.5) + 0.14 * (v.r - 0.5) + 0.12 * (w.g - 0.5) + 0.16 * (v.g - 0.5)) * (1.0 - 0.17 * w.b * (0.5 + w.r));
      // the big shapes, as the photo's road has them: pale dust lying in sheets, dark where water stood or oil was sprinkled to hold it, and wheels cutting through both
      if (away > 0.0) {
        float ragged = 0.13 * (w.r - 0.5) + 0.10 * (v.r - 0.5) + 0.10 * (w.a - 0.5), dusty_ = smoothstep(0.46, 0.68, big_.x * 0.62 + big_.y * 0.38 + ragged), damp = smoothstep(0.49, 0.66, big_.y * 0.40 + (1.0 - big_.x) * 0.25 + v.g * 0.35 + ragged) * (1.0 - dusty_);
        rolled = mix(rolled, pale * vec3(1.0, 0.99, 0.97) * (0.93 + 0.14 * w.g), 0.62 * dusty_ * (1.0 - 0.65 * track) * away); rolled *= mix(vec3(1.0), vec3(0.69, 0.68, 0.68), damp * away);
        rolled *= 1.0 - away * (0.17 * track + 0.16 * w.b + 0.36 * oil* smoothstep(0.30, 0.62, w.g * 0.5 + w.a * 0.3 + v.r * 0.2));
      }
      if (open_ > 0.01) {
        // dug up and mended: squarish, sharp-edged, darker and finer, a bead of tar round it
        vec2 plot = floor(p / 11.0);
        if (dice(plot + 2.0) >= 0.70) {
          vec2 m = abs(p / 11.0 - plot - 0.5 - 0.3 * (vec2(dice(plot), dice(plot + 4.0)) - 0.5)) * 11.0 - vec2(0.5 + 1.6 * dice(plot + 8.0), 0.4 + 0.9 * dice(plot + 9.0)); float blur = max(tooth, 0.004), rim = max(m.x, m.y);
          if (rim < 0.12 + blur) {
            rim += 0.10 * (soft(p * 2.1) - 0.5) + 0.035 * (soft(p * 13.0) - 0.5) + 0.02 * (soft(p * 41.0) - 0.5);
            rolled *= mix(1.0, 0.86, 1.0 - smoothstep(-blur, blur, rim)) * (1.0 - 0.34 * (1.0 - smoothstep(0.0, blur, abs(rim) - 0.012 * soft(p * 5.0) * 2.0)) * clamp(0.02 / blur, 0.0, 1.0));
          }
        }
        // long cracks across and along, which wander, stop and start again; dirt lies in them. first: where each would run but for its smaller
        // turns; near: how close to it one must be to see anything of it. Only there is the rest of it looked at
        vec2 first = vec2(p.y / 6.7 + 0.30 * soft(p * vec2(0.45, 0.2)), p.x / 5.3 + 0.32 * soft(p * vec2(0.2, 0.4) + 7.0)), near_ = (0.055 + max(tooth * 0.75, 0.0015)) / vec2(6.7, 5.3), wander = vec2(0.064, 0.076), k = vec2(0.0); bvec2 may = lessThan(fract(first - 0.5 + wander + near_), wander + 2.0 * near_);
        if (may.x) { float run = first.x + 0.05 * soft(p * 2.3) + 0.014 * soft(p * 7.0), o = (fract(run) - 0.5) * 6.7, on = smoothstep(0.50, 0.60, soft(vec2(p.x * 0.23, floor(run) * 5.3))); if (on > 0.0) k += crack(o, p, tooth, 0.588, 1.0) * on; }
        if (may.y) { float run = first.y + 0.06 * soft(p * 2.1 + 3.0) + 0.016 * soft(p * 6.0), o = (fract(run) - 0.5) * 5.3, on = smoothstep(0.52, 0.62, soft(vec2(p.y * 0.21, floor(run) * 7.1))); if (on > 0.0) k += crack(o, p, tooth, 0.809, 1.0) * on; }
        rolled *= mix(vec3(1.0), vec3(0.42, 0.37, 0.31), 0.80 * min(k.x, 1.0)); shade *= 1.0 + 0.16 * clamp(k.y, -1.0, 1.0) * open_;
      }
      vec3 swept = mix(c, pale, 0.26) * vec3(1.02, 1.0, 0.96) * (1.0 + 0.16 * (w.a - 0.5)); c = mix(rolled, swept, drift * open_ * 0.72);
      // ---- the lot: pale gravel, packed darker where cars cut across, stained where they stood
      if (yard > 0.0) {
        float dug = smoothstep(7.0, 17.0, length(p - vec2(-3.0, -6.0))), packed_ = smoothstep(0.42, 0.62, v.g * 0.55 + w.g * 0.30 + w.r * 0.15);
        float cut = abs(abs(p.y + 1.5 - 0.0125 * (p.x - 14.0) * (p.x - 14.0) + 0.9 * (soft(p * 0.17) - 0.5)) - 0.74), cut2 = abs(abs(p.x - 11.0 - 0.02 * (p.y - 4.0) * (p.y - 4.0) + 0.9 * (soft(p * 0.21 + 8.0) - 0.5)) - 0.74), ragged = 0.20 * (w.a - 0.5);
        float wheels = dug * max(smoothstep(0.30, 0.10, cut + ragged) * smoothstep(0.25, 0.6, soft(p * 0.4 + 1.0)), smoothstep(0.30, 0.10, cut2 + ragged) * smoothstep(0.35, 0.65, soft(p * 0.4 + 6.0)));
        float foot_ = min(34.0 - p.x, 26.0 - p.y); if (p.x > 17.5) foot_ = min(foot_, 23.4 - p.y); float straw = dug * smoothstep(0.42, 0.62, smoothstep(3.2, 0.0, foot_) + 0.55 * (w.a - 0.5) + 0.30 * (w.g - 0.5));
        float wide_ = soft(p * 0.11 + 2.0) * 0.6 + soft(p * 0.29 + 5.0) * 0.4, clay = dug * smoothstep(0.56, 0.68, soft(p * 0.17 + 12.0) * 0.7 + v.r * 0.3), brim = dug * smoothstep(0.045, 0.0, abs(soft(p * 0.17 + 12.0) * 0.7 + v.r * 0.3 - 0.60));
        vec3 bed = pale * mix(vec3(1.0), vec3(0.80, 0.775, 0.735), dug * smoothstep(0.30, 0.70, wide_)) * (1.0 + 0.06 * (w.r - 0.5) + 0.20 * (v.g - 0.5) + 0.16 * (w.g - 0.5)) * mix(vec3(1.0), vec3(0.76, 0.735, 0.70), packed_ * mix(0.35, 1.0, dug)) * (1.0 - 0.36 * wheels) * (1.0 - 0.15 * w.b);
        // where rain stood it has dried smooth and a little brown, with a darker brim; and black where engines have dripped
        bed = mix(bed, vec3(0.455, 0.400, 0.335) * (0.94 + 0.12 * w.r), 0.55 * clay) * (1.0 - 0.10 * brim); stones = mix(stones, mix(stones, vec4(1.0), 0.6), clay * yard);
        { vec2 s = p / 4.6, n = floor(s), d = fract(s) - 0.3 - 0.4 * vec2(dice(n + 51.0), dice(n + 52.0)); float r = (0.05 + 0.07 * dice(n + 53.0)) * step(0.52, dice(n + 54.0)) * dug; bed *= 1.0 - 0.45 * smoothstep(r, r * 0.35, length(d) + 0.05 * (soft(p * 5.0) - 0.5) + 0.02 * (soft(p * 17.0) - 0.5)) * step(0.01, r); }
        bed = mix(bed, vec3(0.36, 0.30, 0.19) * (0.7 + 0.6 * w.r), 0.75 * straw); stones = mix(stones, mix(stones, vec4(1.0), 0.45), wheels * yard); c = mix(c, bed, yard);
      }
      // trodden earth, and dry grass
      c = mix(c, vec3(0.46, 0.405, 0.325) * (0.80 + 0.22 * w.r + 0.18 * v.g), back * (1.0 - yard));
      if (field > 0.0) {
        vec3 grass = mix(vec3(0.36, 0.29, 0.165), vec3(0.19, 0.215, 0.085), out_ * (1.0 - smoothstep(28.0, 40.0, beside)) * smoothstep(0.25, 0.6, soft(p * 0.11 + 4.0)));
        c = mix(c, grass * mix(0.66, 1.26, soft(p * 0.012) * 0.35 + soft(p * 0.05) * 0.25 + w.r * 0.25 + w.g * 0.15), field); stones = mix(stones, vec4(1.0), 0.5 * field);
      }
      c *= stones.rgb; sunOn = stones.a; grit = stones.rgb * mix(1.0, stones.a, 0.8);
      if (field < 0.5) {
        vec4 big = pebble(p, 1.9, 0.30 + 0.35 * strewn_, 0.010, 0.055, tooth, shade), small = pebble(mat2(0.80, 0.60, -0.60, 0.80) * p, 6.7, 0.24 + 0.30 * strewn_, 0.030, 0.105, tooth, shade); c = mix(c, small.rgb, small.a); c = mix(c, big.rgb, big.a);
      }
    }
    diffuseColor.rgb = c; sunOn *= shade; grit *= mix(1.0, shade, 0.7);
    #endif
  }`
