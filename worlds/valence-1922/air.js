// The sky: white and even as the plate of 1922 saw it, with cloud in it that one only notices when it has moved.
import * as THREE from 'three'
import { P } from './measure.js'
import { FILM, shared } from './plate.js'

export function buildSky(scene) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const turn = { value: new THREE.Matrix4() }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, depthFunc: THREE.LessEqualDepth, uniforms: { ...shared, turn }, vertexShader: `uniform mat4 turn; out vec3 ray; void main() { gl_Position = vec4(position.xy, 1.0, 1.0); vec4 a = turn * vec4(position.xy, 1.0, 1.0), b = turn * vec4(position.xy, -1.0, 1.0); ray = a.xyz / a.w - b.xyz / b.w; }`,
    fragmentShader: `precision highp float; precision highp sampler2D; precision highp sampler2DArray; uniform sampler2D photo; uniform sampler2DArray micro; uniform float stray, time, plain; in vec3 ray; out vec4 result;
${FILM}
float cloud(vec2 p) { return texture(micro, vec3(p, 0.0), 5.0).r * 0.55 + texture(micro, vec3(p * 2.3 + 0.3, 0.0), 4.0).r * 0.45; }
void main() {
  vec3 r = normalize(ray); vec2 q = r.xz / (max(r.y, 0.0) + 0.22); float n = cloud(q * 0.026 + time * 0.00025); float v = 0.93 + (n - 0.5) * 0.11 * smoothstep(0.0, 0.3, r.y); v = mix(0.90, v, smoothstep(-0.05, 0.25, r.y)); vec3 own = vec3(0.0);
  if (stray < 1.0 && r.z < -0.1) { float a = r.x / -r.z * ${P.f.toFixed(1)}, b = -r.y / -r.z * ${P.f.toFixed(1)}; vec2 p = vec2(${P.cx.toFixed(1)} + a + ${P.roll.toFixed(4)} * b, ${P.hy.toFixed(1)} + b - ${P.roll.toFixed(4)} * a) / vec2(${P.w}.0, ${P.h}.0); if (p.x > 0.0 && p.y > 0.0 && p.x < 1.0 && p.y < 1.0) { vec3 c = textureLod(photo, p, 0.0).rgb; float l = dot(c, vec3(0.30, 0.59, 0.11)); own = (c - brown(l)) * (1.0 - stray); v = mix(l, v, stray); } }
  result = plain > 0.5 && plain < 3.5 ? vec4(0.2, 0.5, 1.0, 1.0) : vec4(film(v, own, 0.008), 1.0);
}` })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m)
  m.onBeforeRender = (r, s, camera) => { turn.value.copy(camera.matrixWorld).setPosition(0, 0, 0).multiply(camera.projectionMatrixInverse); m.material.uniformsNeedUpdate = true }
  return m
}
