// A measuring aid: switches parts of the picture off, one at a time, to see what each costs. A seventh number on a view of
// `eyes.mjs cost` says which: x,y,z,yaw,pitch,0,<number>. Nothing here does anything unless it is asked.
export const probe = { now: 0 }
const swap = (s, from, to) => { if (!s.includes(from)) console.warn('probe: nothing like ' + from.slice(0, 60)); return s.replace(from, to) }
// every shader counts as never seen, as on a first opening
export function forget(gl) {
  const n = Math.floor(Math.random() * 1e6) + 1, give = gl.shaderSource.bind(gl)
  gl.shaderSource = (shader, s) => give(shader, s.replace(/void main\s*\(\s*\)\s*\{/, gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? `void main() { if (gl_VertexID < -${n}) { gl_Position = vec4(${n}.0); return; }` : `void main() { if (gl_FragCoord.x < -${n}.0) discard;`))
}
export function probed(s, kind) {          // several at once: two figures each, 40612 is 4, 6 and 12
  for (let p = probe.now; p; p = Math.floor(p / 100)) s = without(s, kind, p % 100); return s
}
function without(s, kind, p) {
  const has = k => kind.split(' ').includes(k)
  if (p === 1) return swap(s, 'void main() {', 'void main() { gl_FragColor = vec4(fract(vPlace) * 0.01 + 0.4, 1.0); return;')      // triangles only
  if (p === 3) { s = swap(s, 'seen += clearAt(uv + o, c.w - slack) * 0.2;', ''); s = swap(s, 'float hold_ = 1.0;', 'float hold_ = 1.0; seen = 0.0;'); return swap(s, 'if (hold_ > 0.0 && seen < 0.99', 'if (false && hold_ > 0.0 && seen < 0.99') }      // no photo at all
  if (p === 4) return swap(s, 'float open = skyOpen(p, n), low', 'float open = 0.7, low')
  if (p === 5) return swap(s, 'if (closeOn < 0.5)', 'if (true)')
  if (p === 6) return '#undef USE_SHADOWMAP\n' + s
  if (p === 7) return swap(swap(s, 'float soft(vec2 p) {', 'float soft(vec2 p) { return 0.5;'), 'float dice(vec2 p) {', 'float dice(vec2 p) { return 0.5;')
  if (p === 8) return has('GLASS') ? swap(s, 'void main() {', 'void main() { gl_FragColor = vec4(fract(vPlace) * 0.01 + 0.1, 1.0); return;') : s
  if (p === 10) return has('GROUND') ? swap(s, 'void main() {', 'void main() { gl_FragColor = vec4(fract(vPlace) * 0.01 + 0.4, 1.0); return;') : s
  if (p >= 30 && p < 40) {          // whole kinds, drawn flat
    const which = [['PAINT'], ['COPY'], ['GLOSS', 'CHROME', 'RUBBER'], ['BRICK'], ['SWAY'], ['THING'], ['WOOD', 'BOARD']][p - 30]; return which.some(has) ? swap(s, 'void main() {', 'void main() { gl_FragColor = vec4(fract(vPlace) * 0.01 + 0.4, 1.0); return;') : s
  }
  if (p === 40) return swap(s, 'if (bare > 0.0 && ', 'if (false && ')
  if (p === 41) return swap(s, 'if (say > 0.0) {', 'if (false) {')
  if (p === 42) return s.replace('vec2 near_ = closeSun(vPlace, n);', 'vec2 near_ = vec2(1.0, 0.0);')
  if (p >= 20 && p < 30) {          // parts of the ground
    if (!has('GROUND')) return s
    if (p === 20) return swap(s, 'inout float shade) {', 'inout float shade) { return vec4(0.0);')
    if (p === 21) return swap(s, 'vec4 strewn(sampler2D t, vec2 p, vec2 dx, vec2 dy) {', 'vec4 strewn(sampler2D t, vec2 p, vec2 dx, vec2 dy) { return vec4(1.0);')
    if (p === 22) return swap(s, 'float sunny, float open) {', 'float sunny, float open) { return vec2(0.0);')
    if (p === 23) return swap(s, 'float dice(vec2 p) {', 'float dice(vec2 p) { return 0.5;')
    if (p === 24) return swap(s, 'float soft(vec2 p) {', 'float soft(vec2 p) { return 0.5;')
    if (p === 25) return swap(s, 'if (seen < 0.99', 'if (false')
    if (p === 26) return s.replace('for (int i = 0; i < 2; i++) {\n        float a = i == 0 ? p.x + 8.5', 'for (int i = 0; i < 0; i++) {\n        float a = i == 0 ? p.x + 8.5')
    if (p === 27) return swap(s, 'if (open_ > 0.01) {', 'if (false) {')
    if (p === 28) { const a = s.indexOf('float sunOn = 1.0;'), b = s.indexOf('#include <color_fragment>'); return s.slice(0, a) + 'float sunOn = 1.0; vec3 grit = vec3(1.0);\n' + (s.slice(a, b).includes('#ifdef STRIPE') ? s.slice(a + s.slice(a, b).indexOf('#ifdef STRIPE') - 0) : s.slice(b)).replace(/^#endif/, '') }
  }
  if (p === 12) return has('GROUND') || !s.includes('if (hold_ > 0.0 && seen < 0.99') ? s : swap(s, 'if (hold_ > 0.0 && seen < 0.99', 'if (false && hold_ > 0.0 && seen < 0.99')      // nothing run on behind posts
  if (p === 14) return swap(s, 'if (facing == 3) tilt', 'return vec2(0.5, trust); if (facing == 3) tilt')          // no search along the edges of shadows
  if (p === 17) return swap(s, 'if (facing == 3) tilt', 'if (closeOn < 5.0) return vec2(0.5, trust); if (facing == 3) tilt')          // the search is there, but never entered
  if (p === 18) return swap(s, 'if (facing == 3) tilt', 'if (closeOn > 5.0) return vec2(0.5, trust); if (facing == 3) tilt').replace('int looks = wide <', 'int looks = 1; bool never = wide <').replace('? 4 : 8;', '? true : false;')
  if (p === 15) return swap(s, 'vec2 kept = vec2(', 'return vec2(1.0, trust); vec2 kept = vec2(')
  if (p === 16) return swap(s, 'if (deep <= kept.x + 4.0) return vec2(1.0, trust); if (deep > kept.y + 4.0) return vec2(0.0, trust);', 'if (deep <= kept.x + 4.0) return vec2(1.0, trust); if (deep > kept.y + 4.0) return vec2(0.0, trust); return vec2(facing == 3 ? 40.0 : 0.0, 1.0) + vec2(0.0, 0.0);').replace('outgoingLight = diffuseColor.rgb * (sunny + sky);', 'outgoingLight = diffuseColor.rgb * (sunny + sky); if (sunny.r > 20.0) outgoingLight = vec3(0.0, 0.0, 1.0);')
  if (p === 13) return s.replace('float say = max(near * seen, there * (1.0 - seen));', 'float say = 0.0;')
  return s
}
