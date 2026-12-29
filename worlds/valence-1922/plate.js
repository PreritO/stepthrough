// The photo on surfaces. Each spot of a surface looks up the pixel the camera saw it at. Whether the camera did see it is told by a picture of who is seen where, and how
// far off (the mask): the scene drawn once from the photo's place, every thing in its own number. Near the edge of a thing the look-up is drawn a few pixels inwards, so
// that no rim of the wall behind sticks to a thing, nor its rim to the wall. Where the camera saw nothing of a spot it wears
//   - the picture of a like spot (copy: the car's other side), or
//   - its own stuff (stuff.js) in the brightness worked out for it (light.js, attribute tone).
// Everything is reckoned in the print's brightness and gets the print's brown last of all.
import * as THREE from 'three'
import { P } from './measure.js'

export const MW = P.w / 2, MH = P.h / 2, KINDS = 24, PIECES = 18        // the mask is half the photo's size
const COMMON = `
const float F = ${P.f.toFixed(1)}, CX = ${P.cx.toFixed(1)}, HY = ${P.hy.toFixed(1)}, EYE = ${P.eye.toFixed(3)}, ROLL = ${P.roll.toFixed(5)};
vec3 onPhoto(vec3 p) { float d = -p.z, a = p.x * F, b = (EYE - p.y) * F; return vec3(CX * d + a + ROLL * b, HY * d + b - ROLL * a, d); }`

export const shared = { photo: { value: null }, mask: { value: null }, deep: { value: null }, curve: { value: null }, patches: { value: null }, micro: { value: null }, stuff: { value: [] }, fine: { value: [] }, piece: { value: [] }, open: { value: 1 }, time: { value: 0 }, stray: { value: 0 }, plain: { value: 0 }, seed: { value: 0 }, dots: { value: 1 } }

const vertex = `
in vec3 src; in vec2 lay, tone; in vec4 inf;
out vec3 q1, q2, vN, vP, vS; out vec2 vL, vT; flat out vec4 vI;
uniform float time;
${COMMON}
void main() {
  int f = int(inf.z + 0.5); if ((f & 64) != 0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = position; q1 = onPhoto(p); q2 = onPhoto(src); vS = src; vN = normal; vT = tone; vL = lay; vI = inf;
  if ((f & 8) != 0) { float m = inf.w / 1275.0; p += m * vec3(sin(time * 1.1 + p.y * 1.7 + p.x) * 0.6 + 0.4 * sin(time * 2.3 + p.y * 3.1), 0.0, 0.8 * sin(time * 0.9 + 1.3 + p.y * 1.2 + p.x * 0.7)); }
  vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`
// the print's look, the same for everything: its brown, a little grain. v: brightness; own: what the photo's own colour differs from the curve
export const FILM = `
uniform sampler2D curve; uniform float open, seed;
float rough(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 brown(float v) { return texture(curve, vec2(clamp(v, 0.0, 1.0) * 0.99609 + 0.00195, 0.5)).rgb; }
vec3 film(float v, vec3 own, float grain) {
  if (open != 1.0) { v = max(v, 0.0); float o = 1.0 + (open - 1.0) * (1.0 - smoothstep(0.35, 0.95, v)); v = v * o / (1.0 + (o - 1.0) * v); }          // the darks are lifted, a pale wall stays as pale as it is in the photo
  float n = rough(gl_FragCoord.xy + seed) + rough(gl_FragCoord.yx * 1.31 + seed) - 1.0; v += n * grain * (0.35 + 0.65 * (1.0 - v) * smoothstep(0.0, 0.25, v));
  return brown(v) + own;
}`
const fragment = `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
uniform sampler2D photo, mask, deep; uniform sampler2DArray patches, micro; uniform vec4 stuff[KINDS], fine[KINDS]; uniform vec3 piece[PIECES]; uniform float stray, plain, time, dots;
in vec3 q1, q2, vN, vP, vS; in vec2 vL, vT; flat in vec4 vI; out vec4 result;
const vec2 SIZE = vec2(${P.w}.0, ${P.h}.0);
${FILM}
float lum(vec3 c) { return dot(c, vec3(0.30, 0.59, 0.11)); }
vec3 pic(vec2 p, vec2 gx, vec2 gy) { return textureGrad(photo, p / SIZE, gx / SIZE, gy / SIZE).rgb; }
// how many pixels of the screen one of the photo's covers
float grown(vec2 gx, vec2 gy) { return inversesqrt(max(abs(gx.x * gy.y - gx.y * gy.x), 1e-5)); }
vec3 crisp(vec2 p, vec2 gx, vec2 gy, float g) {          // enlarged, its edges are drawn tighter, never beyond the colours around
  vec3 c = pic(p, gx, gy); if (g < 1.4) return c;
  vec3 a = pic(p + vec2(1.2, 0.0), gx, gy), b = pic(p - vec2(1.2, 0.0), gx, gy), d = pic(p + vec2(0.0, 1.2), gx, gy), e = pic(p - vec2(0.0, 1.2), gx, gy);
  return clamp(c + (c - (a + b + d + e) * 0.25) * 2.4 * min((g - 1.4) * 0.6, 1.0), min(c, min(min(a, b), min(d, e))), max(c, max(max(a, b), max(d, e))));
}
// outside the lens's circle the print is black, which is no part of the place
float lens(vec2 p) { return 1.0 - smoothstep(1985.0, 2080.0, distance(p, vec2(1760.0, 1740.0))); }
// towards the photo's edge it goes over into the worked-out wall along the plaster's own blots, not along a line
float frayed(float rim) { return smoothstep(0.0, 40.0, rim) * smoothstep(0.15, 0.85, rim / 230.0 + (textureLod(patches, vec3(vL * 0.37, 0.0), 2.0).r - 0.5) * 1.1); }
// was this spot of this thing seen? close: how near, in the photo, something stands in front: 1 at its edge, 0 from some 45 pixels on
float seen(vec2 p, float d, float facing, out vec2 pull, out float close) {
  pull = vec2(0.0); close = 1.0; if (d < 0.8 || p.x < 0.0 || p.y < 0.0 || p.x > SIZE.x || p.y > SIZE.y) return 0.0;
  vec2 m = p * 0.5 - 0.5, f = fract(m); ivec2 b = ivec2(floor(m)); float w = 0.0, s = 0.0, all = 0.0, slack = 0.05 + 0.0016 * d / max(facing, 0.05);
  for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1), q = clamp(b + o, ivec2(0), ivec2(${MW - 1}, ${MH - 1})); vec4 t = texelFetch(mask, q, 0); vec3 e = texelFetch(deep, q, 0).rgb; float k = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y) + 0.002; all += k;
    if (abs(t.a * 255.0 - vI.x) < 0.5 && d - (e.g + e.b / 255.0) * 128.0 < slack) { w += k; s += k * t.b; pull += k * (t.rg * 255.0 - 128.0) / 16.0; } }
  if (w == 0.0) return 0.0; pull /= w; close = 1.0 - s / w; float rim = min(min(p.x, SIZE.x - p.x), min(p.y, SIZE.y - p.y));
  return smoothstep(0.2, 0.7, w / all) * mix(1.0, frayed(rim) * lens(p) * (abs(vN.y) > 0.75 ? smoothstep(0.05, 0.13, facing) : smoothstep(0.12, 0.30, facing)), stray);          // walls hardly faced are drawn out too far, the ground may be
}
vec2 thrown(ivec2 i) { uvec2 u = uvec2(i + 4096) * uvec2(1597334677u, 3812015801u); uint n = (u.x ^ u.y) * 1597334677u; return vec2(uvec2(n, n * 48271u) >> 16) / 65536.0; }
float bit(ivec2 i, vec2 two, float free, vec2 uv, vec2 lx, vec2 ly) { vec2 r = thrown(i); int l = int((fract(r.x * 7.31) < 0.5 ? two.x : two.y) + 0.5); vec2 k = piece[l].xy; if (free > 1.5) { float a = r.y * 6.2832; mat2 t = mat2(cos(a), sin(a), -sin(a), cos(a)); uv = t * uv; lx = t * lx; ly = t * ly; } return textureGrad(patches, vec3(uv * k * vec2(fract(r.y * 5.17) < 0.5 ? -1.0 : 1.0, free > 0.5 && fract(r.x * 3.77) < 0.5 ? -1.0 : 1.0) + r * vec2(1.0, free), float(l)), lx * k, ly * k).r; }
float detail(int m, vec2 uv, vec2 lx, vec2 ly, out float h) {
  // no repeat is to be seen: three samples from places thrown for each corner of a grid of triangles, one passing into the next. fine.w: whether it may be thrown across its grain
  vec4 a = stuff[m]; vec2 q = uv * a.z, s = mat2(1.0, 0.0, -0.57735, 1.15470) * q; ivec2 b = ivec2(floor(s)); vec3 t = vec3(fract(s), 0.0); t.z = 1.0 - t.x - t.y;
  float up = step(0.0, -t.z), sg = 2.0 * up - 1.0; vec3 w = vec3(-t.z * sg, up - t.y * sg, up - t.x * sg); w = pow(max(w, 0.0), vec3(6.0)); w /= w.x + w.y + w.z; w = max(w - 0.02, 0.0); w /= w.x + w.y + w.z; ivec2 i1 = b + ivec2(up), i2 = b + ivec2(up, 1.0 - up), i3 = b + ivec2(1.0 - up, up); float z = fine[m].w;
  float v = 0.0; if (w.x > 0.0) v += w.x * bit(i1, a.xy, z, uv, lx, ly); if (w.y > 0.0) v += w.y * bit(i2, a.xy, z, uv, lx, ly); if (w.z > 0.0) v += w.z * bit(i3, a.xy, z, uv, lx, ly); vec3 k          // mostly one of them is enough
 = piece[int(a.x + 0.5)];          // k.z: how much the piece itself is enlarged from the photo
  h = k.z / max(512.0 * length(vec2(length(lx * k.xy), length(ly * k.xy))), 1e-4); return 1.0 + (v * 2.0 - 1.0) * a.w;
}
// what a window mirrors: roofs against the sky, all round, lower the higher the window lies. One picture for all panes; that each hangs a little askew breaks it from pane to pane
float mirrored(vec3 r) {
  r += 0.018 * vec3(sin(vP.y * 9.0 + vP.z * 5.0), sin(vP.x * 7.0 + vP.z * 8.0), sin(vP.y * 11.0 + vP.x * 4.0));          // blown glass is never quite flat
  float a = atan(r.x, -r.z), up = r.y / max(length(r.xz), 0.05), roofs = 0.44 + 0.10 * sin(a * 2.3 + 1.0) + 0.11 * smoothstep(-0.1, 0.3, sin(a * 5.0 + 2.0)) - 0.035 * max(vP.y - 1.6, 0.0);
  float house = 0.33 + 0.06 * sin(a * 7.0) + 0.09 * smoothstep(-0.25, 0.25, sin(a * 3.1)) + 0.03 * sin(a * 21.0) * sin(up * 17.0);
  return mix(mix(0.30, house, smoothstep(-0.10, 0.12, up)), 0.84, smoothstep(roofs - 0.05, roofs + 0.05, up));
}
float soften(float v) { return v < 0.66 ? v : 0.66 + 0.25 * (1.0 - exp((0.66 - v) * 4.0)); }          // the print's whites keep some drawing: nothing invented is burnt out
float sky(vec3 r) { return mix(0.10, 0.80, smoothstep(0.10, 0.85, r.y)) * (0.85 - 0.25 * r.x); }          // what a shining thing mirrors: houses all round, sky above, brighter at the left
void main() {
  int m = int(vI.y + 0.5), flags = int(vI.z + 0.5); vec3 look = cameraPosition - vP; float far = length(look); vec3 V = look / far, N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
  vec2 p = q1.xy / q1.z, gx = dFdx(p), gy = dFdy(p), p2 = q2.xy / q2.z, hx = dFdx(p2), hy = dFdy(p2), lx = dFdx(vL), ly = dFdy(vL), pull; float facing = abs(dot(normalize(vN), normalize(vec3(0.0, EYE_Y, 0.0) - vP)));
  vec3 sn = cross(dFdx(vS), dFdy(vS)); float facing2 = abs(dot(sn, vec3(0.0, EYE_Y, 0.0) - vS)) / max(length(sn) * distance(vS, vec3(0.0, EYE_Y, 0.0)), 1e-12);
  float close, w = (flags & 5) != 0 ? 0.0 : seen(p, q1.z, facing, pull, close), g = 0.0, v = 0.0, grit = -1.0, fineness = 1.0; vec3 own = vec3(0.0);
  if (w > 0.004) {
    g = grown(gx, gy); float drawn = max(length(gx), length(gy)) * g * g / dots, k = m == EARTH ? stray * smoothstep(0.75, 1.8, drawn) : 0.0;          // drawn: how long, on the screen, one of the photo's pixels has become
    if (k < 1.0) { vec3 c = crisp(p + pull * stray, gx, gy, g); v = lum(c); own = c - brown(v); }
    if (m != EARTH) w *= 1.0 - stray * (m == 13 || m == 15 || m == 17 ? smoothstep(1.7, 4.2, drawn) : smoothstep(3.6, 8.5, drawn));          // sooner on iron, hide and tyres, whose lines are thin
    else if (k > 0.0) { grit = detail(m, vL, lx, ly, fineness); v = mix(v, lum(pic(p, vec2(44.0, 0.0), vec2(0.0, 20.0))) * grit, k); own *= 1.0 - k; }          // the ground was seen at a slant: looked down on, its pixels are drawn out. There it keeps the photo's light and shade and gets grit of its own
    if (dot(vN, vec3(0.0, EYE_Y, 0.0) - vP) * dot(vN, V) < 0.0 && abs(dot(normalize(vN), V)) > 0.04) w *= 1.0 - stray;          // the camera saw its other side
    if (stray > 0.0) {          // seen from elsewhere, crumbs of a thing's edge would show on the wall behind it
      w *= 1.0 - stray * (m == EARTH ? max(smoothstep(0.25, 0.85, close), smoothstep(10.3, 11.0, q1.z)) : smoothstep(0.76, 0.90, close));          // (the garage's floor, from 10.3 m on, was seen only through the things in its mouth)
      if ((flags & 32) != 0) w *= 1.0 - stray * smoothstep(0.40, 0.85, close) * (1.0 - smoothstep(0.55, 0.80, lum(textureLod(photo, p / SIZE, 2.5).rgb) / max(vT.x, 0.02)));          // judged by the blurred photo, or every dark blot would keep its outline
      if ((flags & 16) != 0) w *= 1.0 - stray * smoothstep(vT.x * 1.4 + 0.05, vT.x * 1.9 + 0.12, v);
    }
  }
  bool inside = q1.z > 0.8 && p.x > 0.0 && p.y > 0.0 && p.x < SIZE.x && p.y < SIZE.y;
  if (stray < 1.0 && inside) { if (w <= 0.004) { g = 1.0; vec3 c = pic(p, gx, gy); v = lum(c); own = c - brown(v); } w = mix(1.0, w, stray); }          // in the photo's own place everything is simply the photo
  float shine = (flags & 8) != 0 ? 0.0 : vI.w / 255.0;
  if (w < 0.996) {
    float h = 1.0, other;
    if (m == 0) other = vT.x; else { if (grit < 0.0) grit = detail(m, vL, lx, ly, fineness); other = vT.x * grit; h = fineness; if ((flags & 2) != 0) { vec2 u; float c2, w2 = seen(p2, q2.z, facing2, u, c2) * (1.0 - smoothstep(0.80, 0.92, c2)) * smoothstep(0.10, 0.22, facing2); if (w2 > 0.004) { float h2 = grown(hx, hy); float d2 = max(length(hx), length(hy)) * h2 * h2 / dots; w2 *= 1.0 - (m == 13 || m == 15 || m == 17 || m == 19 ? smoothstep(1.6, 3.6, d2) : smoothstep(3.0, 7.0, d2)); other = mix(other, lum(crisp(p2 + u, hx, hy, h2)) * vT.y, w2); h = mix(h, h2, w2); } } }
    other = mix(soften(other), 0.88, 1.0 - exp(-far * 0.0035)); v = mix(other, v, w); own *= w; g = mix(h, g, w);
  }
  float near = smoothstep(1.3, 3.6, g);          // finer grain, only where the photo has no more to give
  if (near > 0.0) { vec4 a = fine[m]; float t = texture(micro, vec3(vL * a.y, a.x)).r + texture(micro, vec3(vL * a.y * 2.63 + 0.31, a.x)).r - 1.0; v *= 1.0 + t * a.z * near * ((flags & 128) != 0 ? 0.4 : 1.0) * mix(1.0, 0.55, w); v = mix(soften(v), v, w); }
  if (m == GLASS && shine > 0.3) { float f = (0.26 + 0.70 * pow(1.0 - max(dot(N, V), 0.0), 3.0)) * (1.0 - w); v = v * (1.0 - 0.7 * f) + mirrored(reflect(-V, N)) * f; }
  else if (shine > 0.0) { vec3 R = reflect(-V, N); float f = shine * (0.05 + 0.75 * pow(1.0 - max(dot(N, V), 0.0), 4.0)); v += (sky(R) - v * 0.5) * f * mix(1.0, stray * 0.35, w); }
  if (plain > 3.5) { vec3 c = inside ? texture(photo, p / SIZE).rgb : vec3(0.5); result = vec4(mix(c, fract(vI.x * vec3(0.61803, 0.41421, 0.73205)) * (0.35 + 0.65 * abs(dot(N, normalize(vec3(0.3, 0.8, 0.5))))), 0.42), 1.0); return; }
  if (plain > 0.5) { if (plain < 1.5) { result = vec4(fract(vI.x * vec3(0.61803, 0.41421, 0.73205)) * (0.35 + 0.65 * abs(dot(N, normalize(vec3(0.3, 0.8, 0.5))))), 1.0); return; } if (plain < 2.5 && w < 0.5) { result = vec4(0.7 * vT.x, 0.0, 0.5, 1.0); return; } if (plain > 2.5) { result = vec4(brown(vT.x), 1.0); return; } }
  result = vec4(film(v, own, mix(0.008, 0.030, max(stray * 0.4, near))), 1.0);
}`
export const wear = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, uniforms: shared, defines: { EYE_Y: P.eye.toFixed(3), KINDS, PIECES, EARTH: 5, GLASS: 16 }, side: THREE.DoubleSide, toneMapped: false })

export function meshOf(stock) {
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n)
  g.setAttribute('position', f(stock.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(stock.nor, v => Math.round(Math.max(-1, Math.min(1, v)) * 127)), 3, true))
  g.setAttribute('src', f(stock.src, 3)); g.setAttribute('lay', f(stock.lay, 2)); g.setAttribute('inf', new THREE.BufferAttribute(new Uint8Array(stock.inf), 4)); g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(stock.n * 2).fill(0.5), 2))
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(stock.idx), 1)); g.computeBoundingSphere(); return g
}

// once lit, the one big thing is cut into blocks some metres wide, so that only what is in view is worked on. They share its corners
export function blocks(geometry, material, wide = 5) {
  const p = geometry.attributes.position.array, idx = geometry.index.array, sorted = new Map(), out = []
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, k = [0, 1, 2].map(q => Math.floor((p[a + q] + p[b + q] + p[c + q]) / 3 / (Math.abs(p[a]) > 20 || Math.abs(p[a + 2]) > 30 ? 40 : wide))).join(); let l = sorted.get(k); if (!l) sorted.set(k, l = []); l.push(idx[i], idx[i + 1], idx[i + 2]) }
  for (const l of sorted.values()) {
    const g = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) box.expandByPoint(v.fromArray(p, i * 3)); for (const [n, a] of Object.entries(geometry.attributes)) g.setAttribute(n, a)
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(l), 1)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 0.3; out.push(new THREE.Mesh(g, material))          // (0.3: cloths stir)
  }
  return out
}

// what the graphics chip can work out by itself, whole pictures at a time
export const pass = (renderer, material, target) => { const s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.Mesh(g, material); m.frustumCulled = false; s.add(m); renderer.setRenderTarget(target); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); g.dispose() }

// who is seen where, and how far off. Returns the numbers for light.js too
export function makeMask(renderer, scene, camera) {
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }, ids = new THREE.WebGLRenderTarget(MW, MH, { ...near, depthBuffer: true })
  const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: `in vec4 inf; flat out float who; out float d; void main() { who = inf.x; d = -position.z; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, fragmentShader: `precision highp float; flat in float who; in float d; out vec4 c; void main() { float k = clamp(d / 128.0, 0.0, 0.999) * 255.0; c = vec4(who / 255.0, floor(k) / 255.0, fract(k), 1.0); }` })
  const was = scene.overrideMaterial, clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); renderer.setClearColor(0, 1); scene.overrideMaterial = material; renderer.setRenderTarget(ids); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = was; renderer.setClearColor(clear, alpha)
  const target = new THREE.WebGLRenderTarget(MW, MH, { ...near, depthBuffer: false }), plain = `void main() { gl_Position = vec4(position, 1.0); }`
  pass(renderer, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { ids: { value: ids.texture } }, vertexShader: plain, fragmentShader: `precision highp float; uniform highp sampler2D ids; out vec4 c;
    void main() { ivec2 at = ivec2(gl_FragCoord.xy); at.y = ${MH - 1} - at.y; vec4 own = texelFetch(ids, at, 0); float d = own.g + own.b / 255.0, n = 0.0, close = 9.0; vec2 sum = vec2(0.0);
      for (int j = -4; j <= 4; j++) for (int i = -4; i <= 4; i++) { ivec2 q = at + ivec2(i, j); if (q.x < 0 || q.y < 0 || q.x >= ${MW} || q.y >= ${MH}) continue; float r = length(vec2(i, j)); if (r > 4.5) continue; vec4 t = texelFetch(ids, q, 0);
        if (abs(t.r - own.r) < 0.001) { sum += vec2(i, -j); n += 1.0; } else if (t.g + t.b / 255.0 < d - 0.0002) close = min(close, r); }
      if (close > 8.0) { close = 24.0; for (int k = 0; k < 64; k++) { float r = k < 12 ? 6.0 : k < 26 ? 9.0 : k < 44 ? 14.0 : 20.0, a = float(k) * 2.39996; ivec2 q = at + ivec2(r * cos(a), r * sin(a)); if (r > close || q.x < 0 || q.y < 0 || q.x >= ${MW} || q.y >= ${MH}) continue; vec4 t = texelFetch(ids, q, 0); if (abs(t.r - own.r) > 0.001 && t.g + t.b / 255.0 < d - 0.0002) close = r; } }
      c = vec4((sum / n * 2.0 * 16.0 + 128.0) / 255.0, close / 24.0, own.r); }` }), target)
  const flip = new THREE.WebGLRenderTarget(MW, MH, { ...near, depthBuffer: false })
  pass(renderer, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { ids: { value: ids.texture } }, vertexShader: plain, fragmentShader: `precision highp float; uniform highp sampler2D ids; out vec4 c; void main() { ivec2 at = ivec2(gl_FragCoord.xy); at.y = ${MH - 1} - at.y; c = texelFetch(ids, at, 0); }` }), flip)
  ids.dispose(); shared.mask.value = target.texture; shared.deep.value = flip.texture
  return () => { const seen = new Uint8Array(MW * MH * 4), close = new Uint8Array(MW * MH * 4); renderer.readRenderTargetPixels(flip, 0, 0, MW, MH, seen); renderer.readRenderTargetPixels(target, 0, 0, MW, MH, close); return { w: MW, h: MH, seen, close } }          // read back only for working out the light
}
