// Depth pictures, and the question all of them are asked: is this spot nearer than what is there? The graphics chip can answer that by itself, for four
// points at once and softly between them. One that can't (the iPhone simulator's) says no to everything, and no error tells of it. So it is tried once,
// before the first shader is made; if the answer is wrong, the shaders read the plain depths and compare for themselves: the same picture, a little slower.
import * as THREE from 'three'

let itself = true
const all = [], fit = t => { t.compareFunction = itself ? THREE.LessEqualCompare : null; t.minFilter = t.magFilter = itself ? THREE.LinearFilter : THREE.NearestFilter; return t }
export const deepPicture = (w, h, type = THREE.UnsignedShortType) => { const t = fit(new THREE.DepthTexture(w, h, type)); all.push(t); return t }
export const comparesItself = () => itself

// for the head of every shader that asks: DEEP is the kind of picture, deepAt(picture, vec3(place, depth)) the question
export const deepWords = () => itself ? '#define DEEP sampler2DShadow\n#define deepAt(s, q) textureLod(s, q, 0.0)\n' : `#define DEEP sampler2D
  float deepAt(highp sampler2D s, highp vec3 q) {
    ivec2 last = textureSize(s, 0) - 1; highp vec2 at = q.xy * vec2(last + 1) - 0.5, f = fract(at); ivec2 a = ivec2(floor(at)), b = clamp(a + 1, ivec2(0), last); a = clamp(a, ivec2(0), last);
    vec4 ok = step(vec4(q.z), vec4(texelFetch(s, a, 0).r, texelFetch(s, ivec2(b.x, a.y), 0).r, texelFetch(s, ivec2(a.x, b.y), 0).r, texelFetch(s, b, 0).r));
    return mix(mix(ok.x, ok.y, f.x), mix(ok.z, ok.w, f.x), f.y);
  }\n`

export function tryDepths(renderer) {
  const from = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat }), to = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), said = new Uint8Array(4), { depth } = renderer.state.buffers
  from.depthTexture = fit(new THREE.DepthTexture(4, 4, THREE.UnsignedShortType)); renderer.setRenderTarget(from); depth.setClear(0.5); renderer.clear(); depth.setClear(1)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { deep: { value: from.depthTexture } }, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform highp sampler2DShadow deep; void main() { gl_FragColor = vec4(textureLod(deep, vec3(0.5, 0.5, 0.3), 0.0), textureLod(deep, vec3(0.5, 0.5, 0.7), 0.0), 1.0, 1.0); }' })), s = new THREE.Scene(); m.frustumCulled = false; s.add(m)
  renderer.setRenderTarget(to); renderer.render(s, new THREE.Camera()); renderer.readRenderTargetPixels(to, 0, 0, 1, 1, said); renderer.setRenderTarget(null)
  from.depthTexture.dispose(); from.dispose(); to.dispose(); g.dispose(); m.material.dispose()
  itself = said[0] > 200 && said[1] < 50; if (!itself) all.forEach(fit); return itself
}
