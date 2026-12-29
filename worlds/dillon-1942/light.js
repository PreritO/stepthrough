// The light on everything that stands still, worked out once while the page loads: how much sky each spot sees, how much the sunlit street
// throws back at it, and whether the sun reaches it. Big flat pieces get a patch of their own in one picture, a point every 12 cm; small and round
// ones carry it at their corners; the ground has two maps. With it goes a second picture of what colour the photo has beside every spot
// that something hides. So a pixel only looks its light up, where it used to look forty times about itself.
import * as THREE from 'three'
import { SUN } from './measure.js'
import { deepPicture, deepWords } from './deep.js'
import { free } from './far.js'

const vec = a => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`
export const SUNLIT = [1.27, 1.22, 1.03]
// Measured in the photo: the road in shade is 0.09, 0.12, 0.29 of itself in sun. Everything unphotographed is lit by these three: the
// sun, the blue sky from the open part only, and what the pale sunlit street throws back
export const LIGHT = `
  const vec3 SUNWARD = ${vec(SUN.toArray())}, SUNLIT = ${vec(SUNLIT)}, SKYLIT = vec3(0.180, 0.226, 0.326), PALE = vec3(0.39, 0.335, 0.305);
  // light in the shade: blue from what sky is open, warm from the sunlit ground and walls near by, strongest low down. A wall right
  // beside sunlit pavement gets far more of it than one that sees some a street away
  vec3 shaded(vec3 p, vec3 n, float open, float thrown) { return SKYLIT * (0.56 + 0.44 * n.y) * (0.18 + 0.82 * open) + PALE * (0.10 + 0.90 * thrown + 0.75 * thrown * thrown * max(1.0 - abs(n.y), 0.0)) * (0.52 - 0.44 * n.y) * mix(0.45, 1.0, exp(-max(p.y, 0.0) * 0.14)) * (0.45 + 0.55 * open); }`

const ROUND_ABOUT = `
  uniform sampler2D roofs, roofsWide, bounce;
  // the part of the sky a spot can see: slanting looks upward, each stopped by whatever stands or hangs in its way
  float skyOpen(vec3 p, vec3 n) {
    vec3 from = p + n * (abs(n.y) < 0.5 ? 0.33 : 0.13); float sum = 0.0, all = 0.0;          // a wall starts its looks clear of its own mouldings
    for (int i = 0; i < 24; i++) {
      float a = 0.385 + float(i / 6) * 0.07 + float(i % 6) * 1.0472; vec3 d = vec3(cos(a), 0.85, sin(a)); float w = 0.3 + dot(d, n), t = 0.2, open = 1.0;
      if (w <= 0.0) continue;
      for (int j = 0; j < 5; j++) {
        vec3 s = from + d * t; vec2 at = s.xz - vec2(-9.0, -24.0); float off = max(abs(at.x), abs(at.y));
        if (off > 208.0) break;
        // what starts at the ground is solid all the way up
        vec4 h = (off < 94.0 ? textureLod(roofs, at / 190.0 + 0.5, 0.0) : textureLod(roofsWide, at / 420.0 + 0.5, 0.0)) * 25.5; bool stands = 25.5 - h.g < 0.3;
        // how far inside it the look has got, softly, the more so the farther off
        vec4 in_ = smoothstep(vec4(-0.14 * t), vec4(0.14 * t), vec4(h.r - s.y, s.y - 25.5 + h.g, h.b - s.y, s.y - 25.5 + h.a) - 0.03);
        float hid = stands ? max(in_.x, in_.z) : max(in_.x * in_.y, in_.z * in_.w);
        open = min(open, 1.0 - hid * (1.0 - float(j) * 0.07)); if (hid > 0.97) break;
        t *= 2.1;
      }
      sum += w * open; all += w;
    }
    return all > 0.0 ? sum / all : 0.25;
  }
  float sunlitRound(vec2 p, float level) { return textureLod(bounce, (p - vec2(-9.0, -24.0)) / 420.0 + 0.5, level).r; }
  float thrownBack(vec3 p, vec3 n) { return 0.45 * sunlitRound(p.xz + n.xz * 3.0, 2.5) + 0.35 * sunlitRound(p.xz + n.xz * 9.0, 3.6) + 0.20 * sunlitRound(p.xz + n.xz * 16.0, 4.5); }`

// everything that throws a shadow, as the sun sees it: only how far off it is. hidden: what throws none; leaves: what has holes in it, drawn with its own cut-outs
let cloth
export const silhouette = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }' })          // of its own, for three.js's would look for more in what far.js draws than there is
export function sunPicture(renderer, scene, eye, target, hidden, leaves) {
  cloth ??= silhouette()
  const { background } = scene, { autoClear } = renderer, was = scene.children.map(m => m.visible), only = keep => scene.children.forEach((m, i) => { m.visible = was[i] && keep(m) })
  scene.background = null; scene.overrideMaterial = cloth; only(m => m.castShadow && !hidden.includes(m) && !leaves.includes(m)); renderer.setRenderTarget(target); renderer.autoClear = true; renderer.render(scene, eye); renderer.autoClear = false
  if (leaves.length) { only(m => leaves.includes(m)); scene.overrideMaterial = leaves[0].customDepthMaterial; renderer.render(scene, eye) }
  scene.children.forEach((m, i) => { m.visible = was[i] }); scene.overrideMaterial = null; scene.background = background; renderer.autoClear = autoClear; renderer.setRenderTarget(null)
}

// the parts the town is drawn in, so that what lies behind the visitor is left out: the crossing, and each street near and far
export const DISTRICTS = 13
export const district = (x, z) => { x += 9; z += 24; const a = Math.abs(x), b = Math.abs(z), far = Math.max(a, b); return far < 30 ? 0 : (a > b ? (x < 0 ? 1 : 2) : z < 0 ? 3 : 4) + (far < 62 ? 0 : far < 112 ? 4 : 8) }

// ---- which piece goes where
const WIDTH = 2048, SMALL = 0.7
export const light = { lightmap: { value: null }, lentmap: { value: null }, tonemap: { value: null }, rimmap: { value: null }, groundLight: { value: null }, groundWide: { value: null }, groundLent: { value: null } }
const has = (m, word) => (m.material.userData.kind ?? '').split(' ').includes(word)

// A chart is a flat piece of something and its place in the picture. There are 159,000 of them, so what is known of each stands in plain lists, and not in an
// object of its own. size: from where to where it reaches along its two directions, those directions, and the way it faces; exact: how far off its plane is, and
// its grain; spot: how many points wide and high it is, and where; what: how it borrows, and its part in lay(); whose: its mesh, and its first triangle there
const LISTS = { size: [13, Float32Array], exact: [2, Float64Array], spot: [4, Int16Array], what: [2, Uint8Array], whose: [2, Int32Array] }
class Charts {
  constructor() { this.length = 0; this.dyes = new Map(); this.meshes = []; this.grow(65536) }
  grow(room) { this.room = room; for (const k in LISTS) { const [each, Kind] = LISTS[k], a = new Kind(room * each), old = this[k]; if (old) { a.set(old); free(old) } this[k] = a } }
  which(test) { const list = []; for (let c = 0; c < this.length; c++) if (test(this.what[c * 2], this.what[c * 2 + 1])) list.push(c); return list }
  done() { for (const k in LISTS) free(this[k]); this.meshes.length = 0 }
}
// a copied piece borrows beside the place it is copied from: how that place runs along with this one. k: its first triangle; T from a on and B from b on: its two directions
const beside_ = { from: 0, t0: 0, b0: 0, run: new Float64Array(6) }
function beside({ I, P, copy }, k, T, a, B, b) {
  const i0 = (I ? I[k] : k) * 3, i1 = (I ? I[k + 1] : k + 1) * 3, i2 = (I ? I[k + 2] : k + 2) * 3, along = (i, D, d) => (P[i] - P[i0]) * D[d] + (P[i + 1] - P[i0 + 1]) * D[d + 1] + (P[i + 2] - P[i0 + 2]) * D[d + 2]
  const t1 = along(i1, T, a), b1 = along(i1, B, b), t2 = along(i2, T, a), b2 = along(i2, B, b), e = t1 * b2 - t2 * b1; if (Math.abs(e) < 1e-9) return null
  for (let j = 0; j < 3; j++) { const f1 = copy[i1 + j] - copy[i0 + j], f2 = copy[i2 + j] - copy[i0 + j]; beside_.run[j * 2] = (f1 * b2 - f2 * b1) / e; beside_.run[j * 2 + 1] = (f2 * t1 - f1 * t2) / e }
  beside_.from = i0; beside_.t0 = P[i0] * T[a] + P[i0 + 1] * T[a + 1] + P[i0 + 2] * T[a + 2]; beside_.b0 = P[i0] * B[b] + P[i0 + 1] * B[b + 1] + P[i0 + 2] * B[b + 2]; return beside_
}

// the pieces a mesh falls into: corners that share triangles. Flat ones, and cloth, become charts; `lit` then holds for each corner its place in the
// picture in eighths of a point, or, below nought, its light itself (written later, by corners())
function pieces(m, charts, wants) {
  const g = m.geometry, n = g.attributes.position.count, I = g.index?.array, count = I ? I.length : n, sway = has(m, 'SWAY'), copy = has(m, 'COPY') ? g.attributes.from.array : null
  const wooden = (has(m, 'PAINT') || has(m, 'WOOD')) && !has(m, 'THING') && !has(m, 'FARSIDE'), dye = g.attributes.dye?.array, plainDye = m.material.color
  let P = g.attributes.position.array, N = g.attributes.normal.array
  if (!m.matrixWorld.equals(new THREE.Matrix4())) { P = g.attributes.position.clone().applyMatrix4(m.matrixWorld).array; N = g.attributes.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m.matrixWorld)).array }
  const root = new Int32Array(n), first = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) root[i] = i
  const find = i => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i] } return i }
  for (let k = 0; k < count; k += 3) { const a = find(I ? I[k] : k), b = find(I ? I[k + 1] : k + 1), c = find(I ? I[k + 2] : k + 2), low = Math.min(a, b, c); root[a] = root[b] = root[c] = low }
  for (let i = 0; i < n; i++) root[i] = root[root[i]]          // a piece's own number is its lowest corner's, so one pass is enough
  for (let k = 0; k < count; k += 3) { const r = root[I ? I[k] : k]; if (first[r] < 0) first[r] = k }
  // how large each is, measured along two directions in its own plane
  const own = new Int32Array(n).fill(-1); let many = 0; for (let r = 0; r < n; r++) if (root[r] === r && first[r] >= 0) own[r] = many++          // first which piece of the mesh it is, then which chart
  const flat = new Uint8Array(many).fill(1), T = new Float32Array(many * 3), B = new Float32Array(many * 3), span = new Float32Array(many * 4)
  for (let r = 0; r < n; r++) {
    const o = own[r]; if (o < 0) continue
    const x = N[r * 3], y = N[r * 3 + 1], z = N[r * 3 + 2]; let tx, ty = 0, tz
    if (Math.abs(y) < 0.9) { const l = Math.hypot(x, z) || 1; tx = z / l; tz = -x / l }
    else { const k = first[r], a = (I ? I[k] : k) * 3, b = (I ? I[k + 1] : k + 1) * 3; tx = P[b] - P[a]; ty = P[b + 1] - P[a + 1]; tz = P[b + 2] - P[a + 2]; const d = tx * x + ty * y + tz * z; tx -= d * x; ty -= d * y; tz -= d * z; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l }
    T[o * 3] = tx; T[o * 3 + 1] = ty; T[o * 3 + 2] = tz; B[o * 3] = y * tz - z * ty; B[o * 3 + 1] = z * tx - x * tz; B[o * 3 + 2] = x * ty - y * tx
    span[o * 4] = span[o * 4 + 2] = 1e9; span[o * 4 + 1] = span[o * 4 + 3] = -1e9
  }
  for (let i = 0; i < n; i++) {
    const r = root[i], o = own[r]; if (o < 0) continue; const f = r * 3, a = o * 3, c = i * 3, t = P[c] * T[a] + P[c + 1] * T[a + 1] + P[c + 2] * T[a + 2], b = P[c] * B[a] + P[c + 1] * B[a + 1] + P[c + 2] * B[a + 2], s = o * 4
    if (N[c] * N[f] + N[c + 1] * N[f + 1] + N[c + 2] * N[f + 2] < 0.9995) flat[o] = 0
    if (t < span[s]) span[s] = t; if (t > span[s + 1]) span[s + 1] = t; if (b < span[s + 2]) span[s + 2] = b; if (b > span[s + 3]) span[s + 3] = b
  }
  const here = charts.meshes.push({ I, P, copy }) - 1
  for (let r = 0; r < n; r++) {
    const o = own[r]; if (o < 0) continue; own[r] = -1; if (!(flat[o] || sway)) continue
    const s = o * 4, e = o * 3, w = span[s + 1] - span[s], h = span[s + 3] - span[s + 2], long = Math.max(w, h), t = (span[s] + span[s + 1]) / 2, b = (span[s + 2] + span[s + 3]) / 2, a = r * 3, d = P[a] * N[a] + P[a + 1] * N[a + 1] + P[a + 2] * N[a + 2]
    const x = T[e] * t + B[e] * b + N[a] * d, y = T[e + 1] * t + B[e + 1] * b + N[a + 1] * d, z = T[e + 2] * t + B[e + 2] * b + N[a + 2] * d, lent = wants(m, x, y, z, N[a], N[a + 1], N[a + 2], long)
    if (long < SMALL && !lent) continue
    const away = Math.max(Math.abs(x + 9), Math.abs(z + 24)), unseen = N[a + 1] > 0.9 && y > 4.6 || N[a + 1] < -0.9 && y < 0.6, grain = Math.max(long / 1000, unseen ? 1 : away < 40 ? 0.12 : away < 90 ? 0.212 : 0.345), least = lent ? 2 : 1          // roofs, and the undersides of what lies on the ground, nobody looks at
    if (charts.length === charts.room) charts.grow(charts.room + 32768); const c = own[r] = charts.length++, { size, exact, spot, what, whose } = charts, dyed = wooden && lent === 1, lends = lent && copy && !beside(charts.meshes[here], first[r], T, e, B, e) ? 0 : lent
    for (let j = 0; j < 4; j++) size[c * 13 + j] = span[s + j]; for (let j = 0; j < 3; j++) { size[c * 13 + 4 + j] = T[e + j]; size[c * 13 + 7 + j] = B[e + j]; size[c * 13 + 10 + j] = N[a + j] }
    exact[c * 2] = d; exact[c * 2 + 1] = grain; spot[c * 4] = w < 0.09 ? least : Math.max(2, Math.ceil(w / grain) + 1); spot[c * 4 + 1] = h < 0.09 ? least : Math.max(2, Math.ceil(h / grain) + 1); what[c * 2] = lends; what[c * 2 + 1] = sway ? 1 : dyed ? 0 : lends ? 2 : 3; whose[c * 2] = here; whose[c * 2 + 1] = first[r]
    if (dyed) charts.dyes.set(c, dye ? [0, 1, 2].map(j => (dye[r * 4 + j] / 255) ** 2 * 2) : plainDye.toArray())
  }
  for (const a of [first, flat, T, B, span]) free(a)
  m.userData.root = root; return { m, n, P, root, own }          // far.js wants to know, too
}
// row upon row, tallest first; cloth apart at the left, with room for its other side 1024 points to the right. What borrows lies lowest, so that
// the picture it borrows from need be no higher
function lay(charts) {
  let y = 0, lent = 0, painted = 0; const { spot, what } = charts
  for (let part = 0; part < 4; part++) {          // photographed boards, which have a clean tone, too; cloth, the rest of what borrows, all else
    const by = new Map(); for (let c = 0; c < charts.length; c++) if (part === what[c * 2 + 1]) { const ny = spot[c * 4 + 1], list = by.get(ny); list ? list.push(c) : by.set(ny, [c]) }
    let x = 0, high = 0; const wide = part === 1 ? WIDTH / 2 : WIDTH
    for (const k of [...by.keys()].sort((a, b) => b - a)) for (const c of by.get(k)) { const nx = spot[c * 4]; if (x + nx > wide) { x = 0; y += high; high = 0 } spot[c * 4 + 2] = x; spot[c * 4 + 3] = y; x += nx; high = Math.max(high, k) }
    y += high; if (part === 2) lent = y; if (part === 0) painted = y
  }
  return [y, Math.max(lent, 4), Math.max(painted, 4)]
}

const LIT =`${LIGHT} ${ROUND_ABOUT}
  uniform highp DEEP tile; uniform highp mat4 toTile;
  void lit(vec3 p, vec3 n, float grain) {
    vec3 q = (toTile * vec4(p, 1.0)).xyz; if (min(q.x, q.y) < 0.0 || max(q.x, q.y) >= 1.0) discard;          // another tile's
    vec3 s = normalize(abs(n.y) < 0.9 ? vec3(n.z, 0.0, -n.x) : vec3(1.0, 0.0, 0.0) - n * n.x), t = cross(n, s), from = p + n * 0.035 + SUNWARD * (n.y > 0.6 && p.y > 0.16 ? 0.060 : 0.015); float sun = 0.0;
    for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * grain * 0.7; q = (toTile * vec4(from + (s * cos(a) + t * sin(a)) * r, 1.0)).xyz; sun += deepAt(tile, q); }
    gl_FragColor = vec4(skyOpen(p, n), thrownBack(p, n), sun / 12.0, 1.0);
  }`
// the photo's colour beside a spot that something hides, evenly run on from what the camera saw on either side. Anything wider than a post finds nothing
const LENT = `
  uniform sampler2D plate; uniform highp DEEP plateDepth; uniform highp mat4 plateMatrix; uniform highp vec3 plateEye; uniform float plateNear, plateFar;
  float clearAt(vec2 uv, float w) { return deepAt(plateDepth, vec3(uv, plateFar / (plateFar - plateNear) * (1.0 - plateNear / max(w, 0.01)))); }
  vec3 photo(vec2 uv, float level) { return textureLod(plate, vec2(uv.x, uv.y * TALLER), level).rgb; }
  bool shown(vec3 p, float slack) { vec4 q = plateMatrix * vec4(p, 1.0); vec2 at = q.xy / q.w * 0.5 + 0.5; return min(min(at.x, at.y), min(1.0 - at.x, 1.0 - at.y)) > 0.0 && clearAt(at, q.w - slack) > 0.5 && clearAt(at, q.w + 0.45 + 2.0 * slack) < 0.5; }
  // what: 1 anything, 2 brick, 3 a copied piece, 4 cloth, 5 the ground
  vec4 lent(vec3 p, vec3 n, int what) {
    if (dot(n, plateEye - p) < 0.0) n = -n; vec4 c = plateMatrix * vec4(p, 1.0); if (c.w < 1.0) return vec4(0.0); float square = dot(n, normalize(plateEye - p)), slack = 0.05 + c.w * 0.0006 / max(square, 0.003); if (what == 4) slack += 13.0 * c.w / 5574.0 / max(square, 0.15);
    bool level = what == 5; vec3 along = level ? vec3(0.875, 0.0, -0.485) : normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-6)), sum = vec3(0.0); float weight = 0.0, clear_ = 7.0 * c.w / 5574.0 / max(square, 0.2);
    for (int s = 0; s < 4; s++) {
      if (s == 2 && (level || what == 2)) break;
      vec3 way = s == 0 ? along : s == 1 ? -along : vec3(0.0, s == 2 ? -1.0 : 1.0, 0.0); float hid = 0.0, open = 0.0, pace = s == 2 ? 0.17 : s == 3 ? 0.07 : 0.12;
      for (int i = 1; i <= 10; i++) { float d = float(i) * pace; if (shown(p + way * d, slack)) { open = d; break; } hid = d; }
      if (open == 0.0) continue;
      for (int i = 0; i < 4; i++) { float d = (hid + open) * 0.5; if (shown(p + way * d, slack)) open = d; else hid = d; }
      // far enough in to be clear of the edge itself
      float in_ = s > 1 ? 0.09 : 0.04 + clear_, sure = 1.0; if (!shown(p + way * (open + in_), slack)) { in_ = 0.04; sure = 0.3; }
      vec4 q = plateMatrix * vec4(p + way * (open + in_), 1.0); vec2 at = q.xy / q.w * 0.5 + 0.5; vec3 here = photo(at, level ? 4.0 : what == 3 ? (s > 1 ? 3.6 : 2.8) : (s > 1 ? 4.6 : 4.0));          // only the broad tone, or every line would be drawn out into a streak
      if (here.b > 0.28 && here.b > 1.35 * here.r) continue;                       // that was sky, past an edge
      float w = 1.0 - open / (pace * 10.2); w = sure * w * w / (open * open + 0.004); sum += here * w; weight += w;          // its say dies away with distance, so that no line shows where one way of looking gives out
    }
    return weight > 0.0 ? vec4(sqrt(clamp(sum / weight, 0.0, 1.0)), clamp(weight * 0.4, 0.0, 1.0)) : vec4(0.0);
  }`
// What a painted board is really like, for whoever stands before it: one clean strip of tone along the middle of each piece. The photo is asked at a few dozen places
// up and down the piece, never near its edges, and only where it shows the piece itself. Each answer is divided by the light it was taken in: sun or shade, whichever
// makes it the likelier paint, so the photo's shadows drop out whatever their shape; and what isn't likely either way (the soft edge of a shadow, a sign, a dark doorway
// seen past the edge) has next to no say
const TONE = `
  uniform sampler2D lightmap;
  bool itself(vec3 p, float square) { vec4 q = plateMatrix * vec4(p, 1.0); vec2 at = q.xy / q.w * 0.5 + 0.5; float low = 0.02 + q.w * 0.0006 / max(square, 0.05); return min(min(at.x, at.y), min(1.0 - at.x, 1.0 - at.y)) > 0.0 && clearAt(at, q.w - low) > 0.6 && clearAt(at, q.w + low + 0.045 / max(square, 0.1)) < 0.4; }
  vec4 toneOf(vec3 mid, vec3 along, vec3 over, vec3 n, vec3 paint) {
    const vec3 L = vec3(0.3, 0.59, 0.11); float usual = mix(0.34, 0.80, smoothstep(0.10, 0.60, dot(paint, L))), square = dot(n, normalize(plateEye - mid)); if (square < 0.05) return vec4(vec3(0.632456), sqrt(usual / 2.0));          // usual: the same as in deepShade() below
    vec3 given = texelFetch(lightmap, ivec2(gl_FragCoord.xy), 0).rgb, shade = shaded(mid, n, given.x, given.y), sun = SUNLIT * max(dot(n, SUNWARD), 0.0), sum = vec3(0.0); float all = 0.0, deep = 0.0, many = 0.0; bool two = dot(sun, L) > 0.12;
    // sun and shade are learnt apart: under an awning this film has dark paint at a third and less of what the light there would make of it, and a tone that is to serve for
    // both would be wrong in both. What lies in between is the soft edge of a shadow, and has little say in either
    for (int i = 0; i < 33; i++) {
      float a = (float(i % 11) - 5.0) / 5.0, b = float(i / 11) - 1.0; vec3 p = mid + along * a + over * b; if (!itself(p, square)) continue;
      vec4 q = plateMatrix * vec4(p, 1.0); vec3 here = photo(q.xy / q.w * 0.5 + 0.5, 0.6), lit = here / (paint * (sun + shade));
      float l = max(dot(lit, L), 0.02), d = max(dot(here, L) / dot(paint * shade, L), 0.02), w = 1.0 - 0.6 * a * a;
      if (two && l > 0.40) { float e = log(l), hue = length(lit / l - 1.0); w *= exp(-3.0 * e * e - 7.0 * hue * hue); sum += lit * w; all += w; }
      else { float e = log(d / usual); w *= exp(-0.9 * e * e); deep += log(d) * w; many += w; }
    }
    // the tone in sun as a root, one where nothing was found; and the depth of the shade, a root too, the usual one where nothing was found
    return vec4(sqrt(mix(vec3(1.0), clamp(sum / max(all, 1e-4), 0.0, 2.5), smoothstep(0.02, 1.2, all)) / 2.5), sqrt(clamp(mix(usual, exp(deep / max(many, 1e-4)), smoothstep(0.3, 3.0, many)), 0.02, 2.0) / 2.0));
  }`
export const LENT_SQUARE = [-27, -48, 96]         // the ground the photo shows: middle, and how wide the map of it is

// The two shaders that do all of it. way: what is being lit. 0 the sheet of charts; 1 cloth in its own folds; 2 the ground, from above; 3 every corner of what is
// small or round, a point each, to be read back. taller: how the photo is cropped
const SHEET = 'gl_Position = vec4(to / vec2(float(WIDE), tall) * 2.0 - 1.0, 0.0, 1.0);', numbers = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]))
const stage = (uniforms, vertexShader, fragmentShader, taller) => new THREE.ShaderMaterial({ uniforms: numbers({ way: 0, tall: 1, ...uniforms }), defines: { WIDE: WIDTH, TALLER: taller.toFixed(6) }, vertexShader, fragmentShader: deepWords() + fragmentShader, side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
export const nothing = Object.assign(deepPicture(1, 1), { needsUpdate: true })         // a depth picture for shaders that must have one, while there is none
export const lamps = taller => [
  stage({ shift: new THREE.Vector2(), turned: 1, half_: 95, from: 0, leafy: 0, roofs: null, roofsWide: null, bounce: null, tile: nothing, toTile: new THREE.Matrix4() }, `
    attribute vec2 spot, more, lit; uniform int way, from; uniform float tall, turned, half_, leafy; uniform vec2 shift; varying vec3 p, n; varying float grain;
    void main() {
      p = (modelMatrix * vec4(position, 1.0)).xyz; n = mat3(modelMatrix) * normal; vec2 to = spot; grain = more.x; gl_PointSize = 1.0;
      if (way == 1) { n *= turned; to = lit / 8.0 + shift + vec2(turned < 0.0 ? float(WIDE) * 0.5 : 0.0, 0.0); grain = 0.12; }
      if (way == 2) { n = vec3(0.0, 1.0, 0.0); grain = half_ / 800.0; }
      if (way == 3) { int i = from + gl_VertexID; p += leafy * ${vec(SUN.toArray())} * 0.6; to = vec2(float(i % WIDE), float(i / WIDE)) + 0.5; grain = leafy > 0.5 ? 0.9 : 0.07; }
      ${SHEET} if (way == 1 && lit.x < 0.0) gl_Position = vec4(9.0, 9.0, 0.0, 1.0); if (way == 2) gl_Position = vec4((p.xz - vec2(-9.0, -24.0)) / half_, 0.0, 1.0);
    }`, `varying vec3 p, n; varying float grain; ${LIT} void main() { lit(p, normalize(n), grain); }`, taller),
  // way: 0 the charts that borrow, 1 the ground
  stage({ plate: null, plateDepth: nothing,plateMatrix: new THREE.Matrix4(), plateEye: new THREE.Vector3(), plateNear: 0.1, plateFar: 3000 }, `attribute vec2 spot, more; uniform int way; uniform float tall; varying vec3 p, n; varying float what;
    void main() { vec2 to = spot; p = position; n = normal; what = more.y; ${SHEET} if (way == 1) { gl_Position = vec4(position.xy, 0.0, 1.0); p = vec3(position.x * ${(LENT_SQUARE[2] / 2).toFixed(1)} + ${LENT_SQUARE[0].toFixed(1)}, 0.0, position.y * ${(LENT_SQUARE[2] / 2).toFixed(1)} + ${LENT_SQUARE[1].toFixed(1)}); n = vec3(0.0, 1.0, 0.0); what = 5.0; } }`, `varying vec3 p, n; varying float what; ${LENT}
    void main() { vec3 m = normalize(cross(dFdx(p), dFdy(p)) + 1e-12), q = p; int k = int(what + 0.5); if (k == 5 && p.x < -13.8 && p.z < -29.1) q.y = 0.1; gl_FragColor = lent(q, k == 3 ? m : normalize(n), k); }`, taller),
  // way: 0 the tone of painted pieces, 1 how far every spot is from the four edges of its own piece, up to a quarter of a metre
  stage({ plate: null, plateDepth: nothing, plateMatrix: new THREE.Matrix4(), plateEye: new THREE.Vector3(), plateNear: 0.1, plateFar: 3000, lightmap: null }, `attribute vec2 spot; attribute vec3 along, over, paint; attribute vec4 rim; uniform int way; uniform float tall; varying vec3 p, n, a, o, c; varying vec4 r;
    void main() { vec2 to = spot; p = position; n = normal; a = along; o = over; c = paint; r = rim; ${SHEET} }`, `varying vec3 p, n, a, o, c; varying vec4 r; uniform int way; ${LIGHT} ${LENT} ${TONE}
    void main() { gl_FragColor = way == 1 ? clamp(r * 4.0, 0.0, 1.0) : toneOf(p, a, o, normalize(n), c); }`, taller)
]

// first where everything goes, which is only arithmetic. meshes: all that wears wearPhoto(); shared: plate.js's own pictures
export function chart(meshes, shared) {
  const charts = new Charts(), M = shared.plateMatrix.value.elements, eye = shared.plateEye.value
  // what may have to borrow: flat things the photo's camera looked at, and all that is copied from them
  const wants = (m, x, y, z, nx, ny, nz, long) => {
    if (has(m, 'THING') || has(m, 'GLASS') || has(m, 'INK') || has(m, 'STRIPE') || has(m, 'GLOSS') || has(m, 'CHROME')) return 0
    if (has(m, 'COPY')) return 3
    const w = M[3] * x + M[7] * y + M[11] * z + M[15], r = long / 2 + 0.5; if (w < -r || w > 125) return 0
    const u = (M[0] * x + M[4] * y + M[8] * z + M[12]) / Math.max(w, 1), v = (M[1] * x + M[5] * y + M[9] * z + M[13]) / Math.max(w, 1), k = 1 + r * 3 / Math.max(w, 1); if (w > r && (Math.abs(u) > k || Math.abs(v) > k)) return 0
    if (nx * (eye.x - x) + ny * (eye.y - y) + nz * (eye.z - z) <= 0 && !has(m, 'SWAY')) return 0; return has(m, 'BRICK') ? 2 : has(m, 'SWAY') ? 4 : 1
  }
  const found = meshes.map(m => pieces(m, charts, wants)), [high, lentHigh, tonedHigh] = lay(charts); if (high > 4095) console.error(`the picture of the light is ${high} points high, and only 4095 can be told apart`)
  const { size, exact, spot: place, what, whose, dyes } = charts
  // corners: their place in the picture
  for (const { m, n, P, root, own } of found) {
    const lit = new Int16Array(n * 2)
    for (let i = 0; i < n; i++) {
      const k = own[root[i]]; if (k < 0) { lit[i * 2] = -1; continue } const c = k * 13, q = k * 4, nx = place[q], ny = place[q + 1], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], t = x * size[c + 4] + y * size[c + 5] + z * size[c + 6] - size[c], b = x * size[c + 7] + y * size[c + 8] + z * size[c + 9] - size[c + 2]
      lit[i * 2] = Math.round((place[q + 2] + 0.5 + (nx > 1 ? t / (size[c + 1] - size[c]) * (nx - 1) : 0)) * 8); lit[i * 2 + 1] = Math.round((place[q + 3] + 0.5 + (ny > 1 ? b / (size[c + 3] - size[c + 2]) * (ny - 1) : 0)) * 8)
    }
    m.geometry.setAttribute('lit', new THREE.BufferAttribute(lit, 2)); free(own)
  }

  // one sheet of quads, a chart each, reaching half a point past its edge; and those that borrow once more, at the place they borrow from
  const CORNER = [0, 1, 2, 0, 2, 3]
  const quads = (list, borrows) => {          // a list of charts; borrows: at the place they borrow from
    const n = list.length, position = new Float32Array(n * 12), normal = new Float32Array(n * 12), spot = new Uint16Array(n * 8), more = new Float32Array(n * 8), index = new Uint32Array(n * 6)
    for (let i = 0; i < n; i++) {
      const c = list[i], s = c * 13, t0 = size[s], w = size[s + 1] - t0, b0 = size[s + 2], h = size[s + 3] - b0, d = exact[c * 2], nx = place[c * 4], ny = place[c * 4 + 1], mesh = charts.meshes[whose[c * 2]], f = borrows && mesh.copy ? beside(mesh, whose[c * 2 + 1], size, s + 4, size, s + 7) : null
      for (let k = 0; k < 4; k++) {
        const ex = k === 1 || k === 2 ? 1 : 0, ey = k > 1 ? 1 : 0, t = t0 + (nx > 1 ? (ex * nx - 0.5) / (nx - 1) : 0.5) * w, b = b0 + (ny > 1 ? (ey * ny - 0.5) / (ny - 1) : 0.5) * h, p = i * 12 + k * 3, q = i * 8 + k * 2
        for (let j = 0; j < 3; j++) { position[p + j] = f ? mesh.copy[f.from + j] + f.run[j * 2] * (t - f.t0) + f.run[j * 2 + 1] * (b - f.b0) : size[s + 4 + j] * t + size[s + 7 + j] * b + size[s + 10 + j] * d; normal[p + j] = size[s + 10 + j] }
        spot[q] = place[c * 4 + 2] + ex * nx; spot[q + 1] = place[c * 4 + 3] + ey * ny; more[q] = exact[c * 2 + 1]; more[q + 1] = what[c * 2]
      }
      for (let k = 0; k < 6; k++) index[i * 6 + k] = i * 4 + CORNER[k]
    }
    const g = new THREE.BufferGeometry(); for (const [name, a, k] of [['position', position, 3], ['normal', normal, 3], ['spot', spot, 2], ['more', more, 2]]) g.setAttribute(name, new THREE.BufferAttribute(a, k)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g
  }
  // the same quads for TONE: a narrow piece is asked along its middle line, a wide one round about each spot
  const strips = list => {
    const n = list.length, A = { position: 3, normal: 3, along: 3, over: 3, paint: 3, rim: 4, spot: 2 }, a = Object.fromEntries(Object.entries(A).map(([k, w]) => [k, new Float32Array(n * 4 * w)])), index = new Uint32Array(n * 6)
    list.forEach((k, i) => {
      const s = k * 13, c = { t: size[s], w: size[s + 1] - size[s], b: size[s + 2], h: size[s + 3] - size[s + 2], T: size.subarray(s + 4, s + 7), B: size.subarray(s + 7, s + 10), N: size.subarray(s + 10, s + 13), d: exact[k * 2], nx: place[k * 4], ny: place[k * 4 + 1], x0: place[k * 4 + 2], y0: place[k * 4 + 3], dye: dyes.get(k) }
      const upright = c.h > c.w, thin = Math.min(c.w, c.h) < 0.6, long = upright ? c.B : c.T, short = upright ? c.T : c.B, reach = thin ? 0.34 : 0.26, half = thin ? Math.min(c.w, c.h) * 0.2 : 0.12
      for (let k = 0; k < 4; k++) {
        const ex = k === 1 || k === 2 ? 1 : 0, ey = k > 1 ? 1 : 0, v = i * 4 + k; let t = c.t + (c.nx > 1 ? (ex * c.nx - 0.5) / (c.nx - 1) : 0.5) * c.w, b = c.b + (c.ny > 1 ? (ey * c.ny - 0.5) / (c.ny - 1) : 0.5) * c.h
        a.rim.set([t - c.t, c.t + c.w - t, b - c.b, c.b + c.h - b], v * 4); if (thin) { if (upright) t = c.t + c.w / 2; else b = c.b + c.h / 2 }
        for (let j = 0; j < 3; j++) { a.position[v * 3 + j] = c.T[j] * t + c.B[j] * b + c.N[j] * c.d; a.normal[v * 3 + j] = c.N[j]; a.along[v * 3 + j] = long[j] * reach; a.over[v * 3 + j] = short[j] * half; a.paint[v * 3 + j] = c.dye?.[j] ?? 0 }
        a.spot[v * 2] = c.x0 + ex * c.nx; a.spot[v * 2 + 1] = c.y0 + ey * c.ny
      }
      index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6)
    })
    const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(a[k], A[k])); g.setIndex(new THREE.BufferAttribute(index, 1)); return g
  }
  // forty megabytes, these sheets, so each is only made when it is to be drawn, and its lists go as soon as the graphics chip has them (three.js would look in them for the middle: it is told one)
  const sent = g => { g.boundingSphere = new THREE.Sphere(); for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(() => free(a.array)); return g }
  return { found: found.map(({ m, n }) => ({ m, n })), high, lentHigh, tonedHigh, sheet: () => sent(quads(charts.which(() => true), false)), borrowed: () => sent(quads(charts.which(lent => lent), true)), painted: () => sent(strips(charts.which((lent, part) => part === 0))), done: () => charts.done() }
}
// and then the light itself. plan: what chart() found; grounds: what is walked on; hidden and leaves as in sunPicture(); taller: how the photo is cropped
export function bakeLight(renderer, scene, { plan, grounds, hidden, leaves, shared, taller, grown }) {
  const { found, high, lentHigh, tonedHigh } = plan, [lamp, lender, toner] = lamps(taller), room = new THREE.Scene(), flat = new THREE.Camera(), { autoClear } = renderer
  const draw = (target, object, clear, told = {}) => { for (const k in told) object.material.uniforms[k].value = told[k]; object.material.uniformsNeedUpdate = true; room.clear(); object.frustumCulled = false; room.add(object); renderer.setRenderTarget(target); if (clear !== undefined) { renderer.setClearColor(0xffffff, clear); renderer.clear() } renderer.render(room, flat) }
  const picture = (w, h, more = {}) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false, ...more })
  const was = renderer.getClearColor(new THREE.Color()).clone(), alpha = renderer.getClearAlpha(); renderer.autoClear = false

  // the sun's own picture of the town, in six tiles as it sees them, 6 cm to a point
  const SIDE = 120, FAR = 460, view = new THREE.OrthographicCamera(-SIDE / 2, SIDE / 2, SIDE / 2, -SIDE / 2, 0, FAR), tile = new THREE.WebGLRenderTarget(2048, 2048, { format: THREE.RedFormat })
  tile.depthTexture = deepPicture(2048, 2048, THREE.UnsignedIntType)
  view.position.copy(SUN); view.lookAt(0, 0, 0); view.updateMatrixWorld(); const across = new THREE.Vector3().setFromMatrixColumn(view.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(view.matrixWorld, 1)
  const toTile = { value: new THREE.Matrix4() }; Object.assign(lamp.uniforms, { roofs: shared.roofs, roofsWide: shared.roofsWide, bounce: shared.bounce, tile: { value: tile.depthTexture }, toTile })
  const all = picture(WIDTH, high), near = picture(1536, 1536), wide = picture(1024, 1024), total = found.reduce((s, f) => s + f.n, 0) + leaves.reduce((s, m) => s + m.geometry.attributes.position.count, 0), rows = Math.ceil(total / WIDTH), each = picture(WIDTH, rows, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const sheet = new THREE.Mesh(plan.sheet(), lamp)
  // cloth hangs in folds, so its own shape is drawn, first shifted a point every way to fill its rim; and both its sides
  const folds = found.filter(f => has(f.m, 'SWAY')).map(f => { const g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'lit']) g.setAttribute(a, f.m.geometry.attributes[a]); g.setIndex(f.m.geometry.index); return g })
  let base = 0; const dots = [...found.map(f => [f.m, 0]), ...leaves.map(m => [m, 1])].map(([m, leaf]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', m.geometry.attributes.position); g.setAttribute('normal', m.geometry.attributes.normal); g.boundingSphere = new THREE.Sphere(); const d = { m, g, leaf, base, n: m.geometry.attributes.position.count }; base += d.n; return d })

  let start = true
  for (const v of [-0.5, 0.5]) for (const u of [-1, 0, 1]) {
    const o = new THREE.Vector3(-9, 0, -24).addScaledVector(across, u * SIDE).addScaledVector(up, v * SIDE); view.position.copy(o).addScaledVector(SUN, FAR / 2); view.lookAt(o); view.updateMatrixWorld()
    toTile.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse).premultiply(new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1))
    sunPicture(renderer, scene, view, tile, hidden, leaves); renderer.autoClear = false; const clear = start ? 1 : undefined; start = false
    draw(all, sheet, clear, { way: 0, tall: high })
    for (const turned of [1, -1]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0], [0, 0]]) for (const g of folds) draw(all, new THREE.Mesh(g, lamp), undefined, { way: 1, turned, shift: new THREE.Vector2(x, y) })
    for (const [t, half_] of [[near, 95], [wide, 210]]) grounds.forEach((m, i) => { const s = new THREE.Mesh(m.geometry, lamp); s.matrixAutoUpdate = false; s.matrix.copy(m.matrixWorld); draw(t, s, i ? undefined : clear, { way: 2, half_ }) })
    dots.forEach((d, i) => { const s = new THREE.Points(d.g, lamp); s.matrixAutoUpdate = false; s.matrix.copy(d.m.matrixWorld); draw(each, s, i ? undefined : clear, { way: 3, tall: rows, from: d.base, leafy: d.leaf }) })
  }
  // read them back and write them into the corners: openness and sun in one number below nought, what the street throws in the other
  const read = new Uint8Array(WIDTH * rows * 4); renderer.readRenderTargetPixels(each, 0, 0, WIDTH, rows, read)
  for (const { m, base, n, leaf } of dots) {
    if (leaf) m.geometry.setAttribute('lit', new THREE.Int16BufferAttribute(new Int16Array(n * 2).fill(-1), 2))
    const lit = m.geometry.attributes.lit, a = lit.array; for (let i = 0; i < n; i++) if (a[i * 2] < 0) { const k = (base + i) * 4; a[i * 2] = -1 - (read[k] * 128 + (read[k + 2] >> 1)); a[i * 2 + 1] = read[k + 1] } lit.needsUpdate = true
  }
  free(read)

  // ---- what the photo lends
  const lentTo = picture(WIDTH, lentHigh), groundLent = picture(1024, 1024); Object.assign(lender.uniforms, Object.fromEntries(['plate', 'plateMatrix', 'plateEye', 'plateNear', 'plateFar'].map(k => [k, shared[k]])), { plateDepth: { value: grown } })
  sheet.geometry.dispose(); const borrowed = plan.borrowed(); draw(lentTo, new THREE.Mesh(borrowed, lender), 0, { way: 0, tall: lentHigh }); borrowed.dispose()
  draw(groundLent, new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), lender), 0, { way: 1 })
  const toneTo = picture(WIDTH, tonedHigh), rimTo = picture(WIDTH, tonedHigh), painted = new THREE.Mesh(plan.painted(), toner); plan.done(); Object.assign(toner.uniforms, Object.fromEntries(['plate', 'plateMatrix', 'plateEye', 'plateNear', 'plateFar'].map(k => [k, shared[k]])), { plateDepth: { value: grown }, lightmap: { value: all.texture } })
  draw(toneTo, painted, 0, { way: 0, tall: tonedHigh }); draw(rimTo, painted, 1, { way: 1, tall: tonedHigh }); light.tonemap.value = toneTo.texture; light.rimmap.value = rimTo.texture; painted.geometry.dispose(); toner.dispose()
  Object.assign(light.lightmap, { value: all.texture }); light.lentmap.value = lentTo.texture; light.groundLight.value = near.texture; light.groundWide.value = wide.texture; light.groundLent.value = groundLent.texture
  renderer.autoClear = autoClear; renderer.setClearColor(was, alpha); renderer.setRenderTarget(null); each.dispose(); tile.dispose(); lamp.dispose(); lender.dispose()
}

// ---- in the shaders: x how much sky, y how much is thrown back, z how much sun
export const LIT_VERTEX = `
  attribute vec2 lit; uniform sampler2D lightmap; centroid varying vec4 vLit;
  void readLight() { if (lit.x < 0.0) { float k = -1.0 - lit.x, o = floor(k / 128.0); vLit = vec4(o / 255.0, lit.y / 255.0, (k - o * 128.0) / 127.0, 0.0); } else vLit = vec4(lit / 8.0 / vec2(textureSize(lightmap, 0)), 0.0, 1.0); }`
export const LIT_FRAGMENT = `
  uniform sampler2D lightmap, lentmap, groundLight, groundWide, groundLent, bounce; centroid varying vec4 vLit;
  float sunlitRound(vec2 p, float level) { return textureLod(bounce, (p - vec2(-9.0, -24.0)) / 420.0 + 0.5, level).r; }
  vec3 lightHere(vec3 p) {
    #if defined(GROUND) && !defined(KERB)
    vec2 at = p.xz - vec2(-9.0, -24.0); float off = max(abs(at.x), abs(at.y)); return off < 94.0 ? textureLod(groundLight, at / 190.0 + 0.5, 0.0).rgb : off < 208.0 ? textureLod(groundWide, at / 420.0 + 0.5, 0.0).rgb : vec3(1.0);
    #else
    if (vLit.w < 0.5) return vLit.xyz; vec2 at = vLit.xy;
    #ifdef SWAY
    if (!gl_FrontFacing) at.x += 0.5;
    #endif
    return textureLod(lightmap, at, 0.0).rgb;
    #endif
  }
  // the photo's colour run on behind what hides it, and how much of it there is
  vec4 lentHere(vec3 p) {
    #if defined(GROUND) && !defined(KERB)
    vec4 c = textureLod(groundLent, (p.xz - vec2(${LENT_SQUARE[0].toFixed(1)}, ${LENT_SQUARE[1].toFixed(1)})) / ${LENT_SQUARE[2].toFixed(1)} + 0.5, 0.0);
    #else
    float share = float(textureSize(lightmap, 0).y) / float(textureSize(lentmap, 0).y); vec4 c = vLit.w < 0.5 || vLit.y * share > 1.0 ? vec4(0.0) : textureLod(lentmap, vLit.xy * vec2(1.0, share), 0.0);
    #endif
    return vec4(c.rgb * c.rgb, c.a * 2.5);
  }
  #if !defined(GROUND) && !defined(SWAY)
  // the clean tone of a painted piece in sun, as a share of its own colour, and how deep its shade is on the film, as a share of the light there; and how far it is from
  // here to the piece's four edges, in metres
  uniform sampler2D tonemap, rimmap;
  float deepShade(vec3 paint) { return mix(0.34, 0.80, smoothstep(0.10, 0.60, dot(paint, vec3(0.3, 0.59, 0.11)))); }          // where the photo doesn't say
  vec4 toneHere(vec3 paint) { float share = float(textureSize(lightmap, 0).y) / float(textureSize(tonemap, 0).y); vec4 c = vec4(vec3(0.632456), 0.0); if (vLit.w > 0.5 && vLit.y * share <= 1.0) c = textureLod(tonemap, vLit.xy * vec2(1.0, share), 0.0); return vec4(c.rgb * c.rgb * 2.5, c.a > 0.06 ? c.a * c.a * 2.0 : deepShade(paint)); }
  vec4 rimHere() { float share = float(textureSize(lightmap, 0).y) / float(textureSize(tonemap, 0).y); return vLit.w < 0.5 || vLit.y * share > 1.0 ? vec4(0.25) : textureLod(rimmap, vLit.xy * vec2(1.0, share), 0.0) * 0.25; }
  #endif`
