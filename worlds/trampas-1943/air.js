// What hangs in the air: dust that shines where the sun comes in, the faintest trace of the two beams themselves, and the glare round the bright window.
// None of it is there in the photo's own view (stray); it comes as one walks.
import * as THREE from 'three'
import { SUN, lerp, random } from './measure.js'
import { shared } from './plate.js'

// a beam: where it comes in (four corners of its opening), and how far it runs along the sun
const DIR = SUN.map(v => -v), BEAMS = [
  { from: [3.90, 3.02, -5.715], up: 1.42, wide: [0, 0, 0], thick: 0.035, long: 7.6, motes: 230, glow: 0.016 },
  { from: [3.20, 2.75, -10.80], up: 0.95, wide: [0, 0, -0.17], thick: 0.16, long: 6.4, motes: 150, glow: 0.006 }]

export function buildAir(scene) {
  const dice = random(43), at = [], own = [], side = [], uniforms = { stray: shared.stray, time: shared.time, size: { value: 1 } }
  for (const b of BEAMS) for (let i = 0; i < b.motes; i++) {
    const h = dice(), t = Math.pow(dice(), 0.8) * b.long, w = dice(); at.push(b.from[0] + DIR[0] * t + b.wide[0] * w, b.from[1] + h * b.up + DIR[1] * t, b.from[2] + DIR[2] * t + b.wide[2] * w); own.push(dice(), dice(), dice() ** 3, b.thick)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 4))
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms,
    vertexShader: `in vec4 own; uniform float time, stray, size; out float lit;
      void main() { float a = own.x * 6.283, b = own.y * 6.283, s = 0.5 + own.y; vec3 p = position + vec3(0.10 * sin(time * 0.071 * s + a) + 0.03 * sin(time * 0.23 + b), 0.09 * sin(time * 0.053 * s + b) + 0.02 * sin(time * 0.31 + a), 0.0);
        float across = sin(time * 0.11 * s + a * 3.0) * 1.6; p += vec3(0.6, 0.0, -0.8) * across * own.w; lit = exp(-across * across * 1.6) * (0.35 + 0.65 * abs(sin(time * (0.4 + own.x) + b))) * stray;
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float d = max(0.3, -v.z), real = (0.0012 + 0.0022 * own.z) * projectionMatrix[1][1] * size / d, soft = max(real, 1.7) + 1.2 / d; gl_PointSize = min(soft, 14.0); lit *= min(1.0, real * real / (soft * soft) * 3.0) * smoothstep(0.25, 0.7, d); }`,
    fragmentShader: `precision highp float; in float lit; out vec4 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; c = vec4(vec3(1.0, 0.90, 0.70) * lit * smoothstep(1.0, 0.25, r), 0.0); }` })); dust.frustumCulled = false; dust.renderOrder = 3; scene.add(dust)

  // the beams, seen best along themselves, and the window's glare
  const P = [], C = [], K = [], I = [], quad = (l, colour, kind) => { const n = P.length / 3; for (const [p, u, v] of l) { P.push(...p); C.push(...colour); K.push(u, v, kind) } I.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  for (const b of BEAMS) for (const w of b.wide[2] ? [0.1, 0.5, 0.9] : [0.5]) { const a = [0, 1, 2].map(k => b.from[k] + b.wide[k] * w), up = [a[0], a[1] + b.up, a[2]], go = p => p.map((v, k) => v + DIR[k] * b.long); quad([[a, 0, 0], [go(a), 1, 0], [go(up), 1, 1], [up, 0, 1]], [b.glow, b.glow * 0.86, b.glow * 0.62], 0) }
  const [y0, y1, z0, z1] = [0.9, 6.1, -8.7, -12.5]; quad([[[3.0, y0, z0], 0, 0], [[3.0, y0, z1], 1, 0], [[3.0, y1, z1], 1, 1], [[3.0, y1, z0], 0, 1]], [0.20, 0.17, 0.10], 1)
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('tone', new THREE.Float32BufferAttribute(C, 3)); s.setAttribute('at', new THREE.Float32BufferAttribute(K, 3)); s.setIndex(I)
  const glare = new THREE.Mesh(s, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, uniforms,
    vertexShader: `in vec3 tone, at; out vec3 t, a, w; void main() { t = tone; a = at; w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; in vec3 t, a, w; uniform float stray; out vec4 c;
      void main() { vec3 to = cameraPosition - w; float far = length(to), k; vec3 n = normalize(cross(dFdx(w), dFdy(w)));
        if (a.z < 0.5) k = smoothstep(0.0, 0.12, a.y) * smoothstep(1.0, 0.88, a.y) * smoothstep(1.0, 0.75, a.x) * min(0.22 / max(abs(dot(n, to / far)), 0.03), 3.0) * smoothstep(0.1, 1.0, far);
        else { vec2 q = (a.xy - vec2(0.5, 0.508)) * vec2(3.8, 5.2), e = max(abs(q) - vec2(0.36, 1.15), 0.0); k = exp(-dot(e, e) * 2.6) * smoothstep(0.0, 0.12, min(min(a.x, 1.0 - a.x), min(a.y, 1.0 - a.y))) * abs(dot(n, to / far)); }
        c = vec4(t * k * stray, 0.0); }` })); glare.frustumCulled = false; glare.renderOrder = 2; scene.add(glare)
  return { size: h => { uniforms.size.value = h }, hide: on => { dust.visible = glare.visible = !on } }
}
