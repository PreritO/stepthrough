// The photo on surfaces. Each spot of a surface looks up the pixel the camera saw it at. Whether the camera did see it is told by a picture of who is seen where
// (the mask): the scene drawn once from the photo's place, every thing in its own number. Near the edge of a thing the look-up is drawn a few pixels
// inwards, so that no rim of the wall behind sticks to a thing, nor its rim to the wall. Where the camera saw nothing of a spot it wears
//   - its surface's own colours, smoothed over the hole (atlas, light.js), with real plaster on top; or
//   - a swatch: a small piece of the photo's own wood, iron or cloth, turned over and over; or
//   - a copy from another place in the church; all of them relit (tint).
import * as THREE from 'three'
import { P } from './measure.js'

export const MW = 2048, MH = 1603          // the mask is half the photo's size
const COMMON = `
const float F = ${P.f.toFixed(1)}, CX = ${P.cx.toFixed(1)}, HY = ${P.hy.toFixed(1)}, EYE = ${P.eye.toFixed(3)}, ROLL = ${P.roll.toFixed(5)};
vec3 onPhoto(vec3 p) { float d = -p.z, a = p.x * F, b = (EYE - p.y) * F; return vec3(CX * d + a + ROLL * b, HY * d + b - ROLL * a, d); }`

export const shared = { photo: { value: null }, mask: { value: null }, atlas: { value: null }, plaster: { value: null }, grit: { value: null }, room: { value: null }, sw: { value: [] }, open: { value: 1 }, time: { value: 0 }, stray: { value: 0 }, fit: { value: 1 }, plain: { value: 0 }, seed: { value: 0 } }

// swatches: a corner of the photo in pixels, the ways along and across the grain in pixels a metre, how far each goes in metres, and where in the church it is (for its light)
const swatches = [{ o: [0, 0], u: [1, 0], v: [0, 1], e: [1, 1], p: [0, 1, -5], n: [0, 0, 1] }]
export const swatch = (o, u, v, e, p, n, gain = 1) => swatches.push({ o, u, v, e, p, n, gain }) - 1
export const swatchAt = i => swatches[i]

// cords and what hangs on them stir a little in the draught: map.x says how much, on things that are never taken from the photo
const STIR = `uniform float time;
vec3 stirred(vec3 p, vec2 m, float flags) { int f = int(flags + 0.5); if ((f & 9) == 8 && m.x > 0.0) p += m.x * vec3(0.009 * sin(time * 0.83 + p.y * 0.4) + 0.004 * sin(time * 1.9 + 1.0), 0.0, 0.007 * sin(time * 0.71 + 2.0 + p.y * 0.3)); return p; }`
const vertex = `
in vec3 src; in vec2 lay, map; in vec4 inf; in vec3 tint;
out vec3 q1, q2, vN, vP, vT; out vec2 vL, vC; flat out vec4 vI;
${COMMON}
uniform float fit;
${STIR}
void main() {
  if (inf.z > 8.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }          // a screen for the mask alone (kind 9)
  vec3 p = position; q1 = onPhoto(p); q2 = onPhoto(src); vN = normal; vT = tint; vL = lay; vC = vec2(map.x, map.y * fit); vI = inf;
  p = stirred(p, map, inf.w); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`
const fragment = `
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D photo, mask, atlas, plaster, grit; uniform samplerCube room; uniform vec4 sw[SWN]; uniform float open, stray, plain, seed;
in vec3 q1, q2, vN, vP, vT; in vec2 vL, vC; flat in vec4 vI; out vec4 result;
const vec2 SIZE = vec2(${P.w}.0, ${P.h}.0);
vec3 pic(vec2 p, vec2 gx, vec2 gy) { return textureGrad(photo, p / SIZE, gx / SIZE, gy / SIZE).rgb; }
// how many pixels of the screen one of the photo's covers
float grown(vec2 gx, vec2 gy) { return inversesqrt(max(abs(gx.x * gy.y - gx.y * gy.x), 1e-5)); }
vec3 crisp(vec2 p, vec2 gx, vec2 gy, float g) {          // enlarged, its edges are drawn tighter, never beyond the colours around
  vec3 c = pic(p, gx, gy); if (g < 1.4) return c;
  vec3 a = pic(p + vec2(1.3, 0.0), gx, gy), b = pic(p - vec2(1.3, 0.0), gx, gy), d = pic(p + vec2(0.0, 1.3), gx, gy), e = pic(p - vec2(0.0, 1.3), gx, gy);
  return clamp(c + (c - (a + b + d + e) * 0.25) * 2.4 * min((g - 1.4) * 0.6, 1.0), min(c, min(min(a, b), min(d, e))), max(c, max(max(a, b), max(d, e))));
}
// close: how near, in the photo, something stands in front: 1 at its edge, 0 from some 45 pixels on
float seen(vec2 p, float d, float facing, out vec2 pull, out float close) {
  pull = vec2(0.0); close = 1.0; if (d < 0.6 || p.x < 0.0 || p.y < 0.0 || p.x > SIZE.x || p.y > SIZE.y) return 0.0;
  vec2 m = p * 0.5 - 0.5, f = fract(m); ivec2 b = ivec2(floor(m)); float w = 0.0, s = 0.0;
  for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1); vec4 t = texelFetch(mask, clamp(b + o, ivec2(0), ivec2(${MW - 1}, ${MH - 1})), 0); if (abs(t.a * 255.0 - vI.x) < 0.5) { float k = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y) + 0.002; w += k; s += k * t.b; pull += k * (t.rg * 255.0 - 128.0) / 16.0; } }
  if (w == 0.0) return 0.0; pull /= w; s /= w; close = 1.0 - s; float rim = min(min(p.x, SIZE.x - p.x), min(p.y, SIZE.y - p.y));
  return smoothstep(0.04, 0.17, s) * smoothstep(0.008, 0.03, facing) * mix(1.0, smoothstep(0.0, 110.0, rim), stray);
}
float fold(float x, float e) { return e - abs(mod(x, 2.0 * e) - e); }
// the film's blacks are a little green; once the eyes open to the dark that would show, so they take the brown of the shadows beside them
vec3 warm(vec3 c) { float l = dot(c, vec3(0.3, 0.6, 0.1)); return mix(c, l * vec3(1.50, 0.86, 0.34), 0.9 * stray * (1.0 - smoothstep(0.006, 0.03, l)) * smoothstep(0.60, 0.85, c.g / max(c.r, 1e-4)) * (vP.y < 0.03 ? 1.0 : 1.0 - smoothstep(0.50, 0.70, c.b / max(c.g, 1e-4)))); }          // (painted blues stay; the floor has none)
float rough(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  int kind = int(vI.z + 0.5), flags = int(vI.w + 0.5); vec3 N = normalize(vN), look = cameraPosition - vP; float far = length(look); vec3 V = look / far;
  vec2 p = q1.xy / q1.z, gx = dFdx(p), gy = dFdy(p), p2 = q2.xy / q2.z, hx = dFdx(p2), hy = dFdy(p2), lx = dFdx(vL), ly = dFdy(vL), pull;
  float close, w = (flags & 8) != 0 ? 0.0 : seen(p, q1.z, dot(N, normalize(vec3(0.0, EYE_Y, 0.0) - vP)), pull, close), g = 0.0; vec3 c = vec3(0.0), other = vec3(0.0);
  if ((flags & 64) != 0) w *= 1.0 - stray; if ((flags & 32) != 0) w *= 1.0 - smoothstep(0.6, 3.5, length(cameraPosition - vec3(0.0, EYE_Y, 0.0)));
  if (w > 0.004) {
    g = grown(gx, gy); c = crisp(p + pull * stray, gx, gy, g); float l = dot(c, vec3(0.3, 0.6, 0.1));
    if (stray > 0.0) {          // seen from elsewhere, crumbs of a thing's edge on the wall behind it would show, and of the wall on the thing
      if ((flags & 1) != 0 && kind == 1) w *= mix(1.0, smoothstep(0.05, 0.75, 1.0 - close), stray);          // plaster goes over softly into its own map
      if ((flags & 1) != 0) w *= 1.0 - stray * (kind == 1 ? (1.0 - smoothstep(0.55, 0.78, l / dot(texture(atlas, vC).rgb, vec3(0.3, 0.6, 0.1)))) * smoothstep(0.02, 0.3, close) : smoothstep(0.40, 0.66, close));
      if ((flags & 3) == 2 && kind == 1) w *= 1.0 - stray * max(smoothstep(0.1, 0.5, close), 1.0 - smoothstep(0.45, 0.75, l / dot(vT, vec3(0.3, 0.6, 0.1))));          // the window's bright sides
      if ((flags & 16) != 0) w *= 1.0 - stray * (kind == 3 ? smoothstep(0.24, 0.38, l) : smoothstep(0.055, 0.11, l));
      if ((flags & 128) != 0) w *= 1.0 - stray * smoothstep(0.09, 0.18, l) * smoothstep(0.26, 0.42, c.b / max(c.r, 0.01));          // pale: the wall's; wood shines yellow
      // where the camera saw a surface very flat, its pixels would be drawn out in streaks
      float fro = dot(gx, gx) + dot(gy, gy), area = max(abs(gx.x * gy.y - gx.y * gy.x), 1e-5), drawn = fro / area; w *= 1.0 - stray * (kind == 1 ? 0.9 * smoothstep(1.3, 3.0, sqrt(fro) / area) * smoothstep(2.2, 4.5, drawn) : smoothstep(0.6, 1.2, sqrt(fro) / area) * smoothstep(14.0, 21.0, drawn));
      c = warm(c);
    }
  }
  // in the photo's own place everything is simply the photo
  if (stray < 1.0 && q1.z > 0.6 && p.x > 0.0 && p.y > 0.0 && p.x < SIZE.x && p.y < SIZE.y) { if (w <= 0.004) { g = 1.0; c = pic(p, gx, gy); pull = vec2(0.0); } w = mix(1.0, w, stray); }
  if (w < 0.996) {
    float h = 1.0;
    if ((flags & 2) != 0) { other = vT; if (kind == 1) other *= mix(vec3(1.0), texture(plaster, vL * vec2(0.46, 0.35)).rgb * 2.0, 0.5); }
    else if ((flags & 1) != 0) {
      other = warm(texture(atlas, vC).rgb);
      if (kind == 1) { vec3 a = texture(plaster, vL * vec2(0.46, 0.35)).rgb, b = texture(plaster, vL.yx * vec2(0.21, 0.27) + 0.37).rgb; other *= mix(vec3(1.0), a * 2.0, 0.85) * mix(vec3(1.0), b * 2.0, 0.6); h = 0.004 / max(length(lx), 1e-5); }
    } else if (vI.y > 0.5) {
      int k = int(vI.y + 0.5) * 2; vec4 a = sw[k], b = sw[k + 1]; vec2 l = vec2(fold(vL.x, b.z), fold(vL.y, b.w)); hx = a.zw * lx.x + b.xy * lx.y; hy = a.zw * ly.x + b.xy * ly.y; h = grown(hx, hy); other = crisp(a.xy + a.zw * l.x + b.xy * l.y, hx, hy, h) * vT;
    } else { h = grown(hx, hy); other = crisp(p2, hx, hy, h); if ((flags & 128) != 0) other = mix(other, vec3(0.105, 0.046, 0.014), smoothstep(0.09, 0.18, dot(other, vec3(0.3, 0.6, 0.1))) * smoothstep(0.26, 0.42, other.b / max(other.r, 0.01))); other = warm(other * vT); }
    c = mix(other, c, w); g = mix(h, g, w);
  }
  // grit, only where the photo has no more to give
  float near = smoothstep(1.3, 3.5, g);
  if (near > 0.0 && kind > 0) {
    vec4 t = texture(grit, vL * 2.0), t2 = texture(grit, vL * 5.3 + 0.31); float k = kind == 1 ? (t.r - 0.5) * 0.13 + (t2.r - 0.5) * 0.13 : kind == 2 ? (t.g - 0.5) * 0.52 + (t2.g - 0.5) * 0.40 : kind == 3 ? (t.b - 0.5) * 0.24 + (t2.r - 0.5) * 0.12 : kind == 5 ? (t2.a - 0.5) * 0.22 : (t.a - 0.5) * 0.10;
    c *= 1.0 + k * near;
    // the far boards, drawn out along the nave: nicks and pores of a board near the camera, without its light
    if (kind == 2 && vP.y < 0.03 && abs(N.y) > 0.8) {
      vec4 a = sw[2], b = sw[3]; vec2 l = vec2(vP.z * 1.13 + floor(vP.x * 3.3) * 0.37, vP.x + 0.31 * vP.z * 0.02), dx = vec2(dFdx(vP.z) * 1.13, dFdx(vP.x)), dy = vec2(dFdy(vP.z) * 1.13, dFdy(vP.x)); vec2 q = a.xy + a.zw * fold(l.x, b.z) + b.xy * fold(l.y, b.w);
      vec3 fine = pic(q, a.zw * dx.x + b.xy * dx.y, a.zw * dy.x + b.xy * dy.y), calm = pic(q, vec2(40.0, 0.0), vec2(0.0, 40.0)); c *= mix(1.0, clamp(dot(fine, vec3(0.3, 0.6, 0.1)) / dot(calm, vec3(0.3, 0.6, 0.1)), 0.45, 1.5), 0.75 * near);
    }
  }
  if ((flags & 4) != 0) { vec3 R = reflect(-V, N); float f = (kind == 4 ? 0.03 : 0.05) + (kind == 4 ? 0.22 : 0.6) * pow(1.0 - max(dot(N, V), 0.0), 4.0); vec3 m = textureLod(room, R, kind == 4 ? 4.0 : 1.5).rgb; c += m * m * f * mix(1.0, stray * 0.5, w); }
  if (plain > 0.5) c = vec3(0.05 + 0.5 * fract(vI.x * 0.61803)) * (0.5 + 0.5 * abs(dot(N, normalize(vec3(0.3, 0.8, 0.5)))));
  if (plain > 1.5) c = w > 0.5 ? c : vec3(0.7, 0.0, 0.5);
  if (open > 1.0) { c *= open; vec3 over = max(c - 0.6, 0.0) / 0.4; c = min(c, 0.6 + 0.4 * (1.0 - exp(-over))); }
  c = clamp(c, 0.0, 1.0); c = mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float n = rough(gl_FragCoord.xy + seed) + rough(gl_FragCoord.yx * 1.31 + seed) - 1.0; c += n * mix(0.0035, 0.014, near * 0.7 + 0.3 * stray) * (1.0 - 0.6 * c.g);
  result = vec4(c, 1.0);
}`

export const wear = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment, uniforms: shared, defines: { EYE_Y: P.eye.toFixed(3), SWN: 128 }, side: THREE.DoubleSide, toneMapped: false })

export function meshOf(stock) {
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n)
  g.setAttribute('position', f(stock.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(stock.nor, v => Math.round(Math.max(-1, Math.min(1, v)) * 127)), 3, true))
  g.setAttribute('src', f(stock.src, 3)); g.setAttribute('lay', f(stock.lay, 2)); g.setAttribute('map', f(stock.map, 2)); g.setAttribute('inf', new THREE.BufferAttribute(new Uint8Array(stock.inf), 4)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(stock.n * 3).fill(1), 3))
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(stock.idx), 1)); g.computeBoundingSphere(); return g
}

// what the graphics chip can work out by itself, whole pictures at a time
const pass = (renderer, material, target) => { const s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.Mesh(g, material); m.frustumCulled = false; s.add(m); renderer.setRenderTarget(target); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); g.dispose() }

// who is seen where. Returns the numbers and distances for light.js too
export function makeMask(renderer, scene, camera) {
  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }, ids = new THREE.WebGLRenderTarget(MW, MH, { ...near, depthBuffer: true })
  const material = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: `in vec4 inf; flat out float who; out float d; void main() { who = inf.x; d = -position.z; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`, fragmentShader: `precision highp float; flat in float who; in float d; out vec4 c; void main() { float k = clamp(d / 32.0, 0.0, 0.999) * 255.0; c = vec4(who / 255.0, floor(k) / 255.0, fract(k), 1.0); }` })
  const was = scene.overrideMaterial, clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(); renderer.setClearColor(0, 1); scene.overrideMaterial = material; renderer.setRenderTarget(ids); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = was; renderer.setClearColor(clear, alpha)
  const target = new THREE.WebGLRenderTarget(MW, MH, { ...near, depthBuffer: false })
  const around = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { ids: { value: ids.texture } }, vertexShader: `void main() { gl_Position = vec4(position, 1.0); }`, fragmentShader: `precision highp float; uniform highp sampler2D ids; out vec4 c;
    void main() { ivec2 at = ivec2(gl_FragCoord.xy); at.y = ${MH - 1} - at.y; vec4 own = texelFetch(ids, at, 0); float d = own.g + own.b / 255.0, n = 0.0, close = 9.0; vec2 sum = vec2(0.0);
      for (int j = -4; j <= 4; j++) for (int i = -4; i <= 4; i++) { ivec2 q = at + ivec2(i, j); if (q.x < 0 || q.y < 0 || q.x >= ${MW} || q.y >= ${MH}) continue; float r = length(vec2(i, j)); if (r > 4.5) continue; vec4 t = texelFetch(ids, q, 0);
        if (abs(t.r - own.r) < 0.001) { sum += vec2(i, -j); n += 1.0; } else if (t.g + t.b / 255.0 < d - 0.0004) close = min(close, r); }
      if (close > 8.0) { close = 24.0; for (int k = 0; k < 64; k++) { float r = k < 12 ? 6.0 : k < 26 ? 9.0 : k < 44 ? 14.0 : 20.0, a = float(k) * 2.39996; ivec2 q = at + ivec2(r * cos(a), r * sin(a)); if (r > close || q.x < 0 || q.y < 0 || q.x >= ${MW} || q.y >= ${MH}) continue; vec4 t = texelFetch(ids, q, 0); if (abs(t.r - own.r) > 0.001 && t.g + t.b / 255.0 < d - 0.0004) close = r; } }
      c = vec4((sum / n * 2.0 * 16.0 + 128.0) / 255.0, close / 24.0, own.r); }` })
  pass(renderer, around, target); const flip = new THREE.WebGLRenderTarget(MW, MH, { ...near, depthBuffer: false })
  pass(renderer, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { ids: { value: ids.texture } }, vertexShader: `void main() { gl_Position = vec4(position, 1.0); }`, fragmentShader: `precision highp float; uniform highp sampler2D ids; out vec4 c; void main() { ivec2 at = ivec2(gl_FragCoord.xy); at.y = ${MH - 1} - at.y; c = texelFetch(ids, at, 0); }` }), flip)
  const seen = new Uint8Array(MW * MH * 4); renderer.readRenderTargetPixels(flip, 0, 0, MW, MH, seen); flip.dispose(); ids.dispose(); shared.mask.value = target.texture
  return { w: MW, h: MH, seen }
}

// textures made here: fine grit (plaster, wood along x, old paint, weave) and the plaster cut from the photo, its light taken out
export function makeGrit() {
  const N = 512, d = new Uint8Array(N * N * 4), lat = (n, seed) => { const a = new Float32Array(n * n); let s = seed; for (let i = 0; i < a.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917 | 0; a[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296 } return a }
  const layer = (nx, ny, seed) => { const m = Math.max(nx, ny), a = lat(m, seed); return (x, y) => { const u = x / N * nx, v = y / N * ny, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, at = (p, q) => a[(q % ny) * m + p % nx], a0 = at(i, j) * (1 - s) + at(i + 1, j) * s; return a0 * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t } }
  const p1 = layer(64, 64, 11), p2 = layer(170, 170, 12), p3 = layer(256, 256, 13), g1 = layer(6, 128, 21), g2 = layer(16, 256, 22), g3 = layer(3, 40, 23), g4 = layer(40, 256, 24), b1 = layer(24, 24, 31), b2 = layer(90, 90, 32), pore = layer(20, 256, 25)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = (y * N + x) * 4, wob = (g3(x, y) - 0.5) * 5, yy = (y + wob + N) % N, pit = p2(x, y) > 0.86 ? 0.3 : 0, crack = Math.abs(b1(x, y) + b2(x, y) * 0.25 - 0.62) < 0.012 ? 0.45 : 0
    d[k] = 255 * Math.min(1, Math.max(0, p1(x, y) * 0.35 + p2(x, y) * 0.35 + p3(x, y) * 0.3 - pit + 0.02)); d[k + 1] = 255 * Math.min(1, Math.max(0, g1(x, yy) * 0.35 + g2(x, yy) * 0.35 + g4(x, yy) * 0.3 - (pore(x, yy) > 0.82 ? 0.35 : 0) + 0.06)); d[k + 2] = 255 * Math.min(1, Math.max(0, 0.5 + (p2(x, y) - 0.5) * 0.7 + (b2(x, y) - 0.5) * 0.5 - crack)); d[k + 3] = 255 * Math.min(1, Math.max(0, 0.5 + 0.25 * Math.sin(x * Math.PI / 2) * Math.sin(y * Math.PI / 2) + (p3(x, y) - 0.5) * 0.7))
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; shared.grit.value = t
}
export async function makePlaster() {
  const i = new Image(); i.src = 'tex/plaster.jpg'; await i.decode(); const W = 460, H = 1024, w = 256, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, W, H, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), a = im.data
  // its slow changes of light are divided out; what is darker than a speck of dirt was dust on the film
  const R = 40, blur = (src, w, h, dx) => { const o = new Float32Array(src.length); for (let ch = 0; ch < 3; ch++) for (let j = 0; j < (dx ? h : w); j++) { const n = dx ? w : h, at = i => ((dx ? j * w + i : i * w + j) * 3 + ch); let s = 0, k = 0; for (let i = -R; i < n; i++) { if (i + R < n) { s += src[at(i + R)]; k++ } if (i - R > 0) { s -= src[at(i - R - 1)]; k-- } if (i >= 0) o[at(i)] = s / k } } return o }
  let f = new Float32Array(w * h * 3); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = a[i * 4 + k]; const low = blur(blur(f, w, h, true), w, h, false)
  for (let i = 0; i < w * h; i++) { const r = [0, 1, 2].map(k => Math.pow(f[i * 3 + k] / low[i * 3 + k], 2.2)), l = (r[0] + r[1] + r[2]) / 3, keep = Math.max(l, 0.95 + (l - 0.95) * 0.12) / l; for (let k = 0; k < 3; k++) a[i * 4 + k] = Math.min(255, 127.5 * (1 + (r[k] * keep - 1) * 1.15)) }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; shared.plaster.value = t
}
