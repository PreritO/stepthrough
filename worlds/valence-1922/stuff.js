// What things are made of. The print is one brown for each brightness, so everything here is brightness alone, and a curve taken from the photo gives it its colour.
//   patches  pieces of the photo, set straight, their light divided out, closed to repeat without a seam: what the like of it looks like where the camera didn't look
//   micro    grain finer than the photo shows, for walking right up
import * as THREE from 'three'
import { P, A, B, D, T, G, W, toPhoto, clamp, random } from './measure.js'
import { KINDS, shared } from './plate.js'

const on = (wall, bottomLeft, topRight) => { const [u0, v0] = wall.px(...bottomLeft), [u1, v1] = wall.px(...topRight); return { size: [u1 - u0, v1 - v0], f: (s, t) => wall.at(u0 + (u1 - u0) * s, v0 + (v1 - v0) * t) } }
const quad = (size, ...q) => ({ size, px: (s, t) => { const a = [0, 1].map(k => q[0][k] * (1 - s) + q[1][k] * s), b = [0, 1].map(k => q[3][k] * (1 - s) + q[2][k] * s); return [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t] } })
// quads: from the corner where both count from, along the grain, across
const PATCHES = [
  { ...on(B, [2715, 800], [2990, 470]), hard: 4 },                                     // 0 pale stained plaster, rain-streaked
  on(G, [1760, 545], [2190, 60]),                                                      // 1 dark weathered plaster
  on(A, [12, 1800], [450, 1515]),                                                      // 2 rough stone, whitewash coming off
  quad([1.9, 0.95], [420, 1290], [1000, 1305], [1000, 1110], [420, 1095]),             // 3 roof tiles
  { size: [1.0, 1.35], even: 5, f: (s, t) => [-1.5 + s * 1.0, 0, -5.12 - t * 1.35] },  // 4 the ground. Seen at a slant it is blurred in depth, so it is blurred as much across (even), and gets grit
  quad([1.05, 0.27], [936, 1702], [937, 1442], [1012, 1442], [1010, 1702]),            // 5 weathered boards, grain along
  quad([0.52, 0.52], [2488, 1770], [2488, 1674], [2584, 1674], [2584, 1770]),          // 6 painted wood, spotted
  on(W, [560, 770], [1090, 590]),                                                      // 7 sooty plaster
  on(T, [1130, 930], [1240, 740]),                                                     // 8 pale front, far
  quad([0.62, 0.8], [3235, 2175], [3385, 2160], [3385, 1885], [3235, 1900]),           // 9 stone base
  quad([2.0, 2.2], [462, 420], [545, 428], [520, 190], [462, 170]),                    // 10 brick, far
  quad([1.8, 0.4], [1290, 1395], [1900, 1455], [1700, 1385], [1310, 1342]),            // 11 zinc
  // others of the same, so that no piece comes back too often
  { ...on(B, [2700, 560], [2990, 215]), hard: 7 },                                     // 12 the same wall higher up. Its one strong crack would be known again everywhere: held down to the depth of the stains (hard)
  on(A, [175, 1800], [450, 1520]),                                                     // 13 the right half of the rough stone
  { size: [1.0, 1.2], even: 5, f: (s, t) => [0.15 + s * 1.0, 0, -5.05 - t * 1.2] },    // 14 more ground
  on(B, [2660, 1420], [2880, 1240]),                                                   // 15 the wall beside the stairs
  quad([0.30, 0.40], [1812, 1972], [1896, 1980], [1898, 1856], [1806, 1846]),          // 16 the car's paint: its door
  quad([0.19, 0.34], [2158, 2024], [2232, 2024], [2236, 1896], [2158, 1890])           // 17 and its scuttle, scratched
]
const N = 512, EDGE = 90, SECOND = { 0: 12, 1: 7, 2: 13, 4: 14, 7: 1, 8: 12, 16: 17 }

// name: [patch, how much of its contrast, micro layer, repeats a metre, its strength]
export const STUFF = {
  none: [0, 0, 0, 1, 0], pale: [0, 0.85, 0, 2.3, 0.34], dark: [1, 1, 0, 2.1, 0.40], stone: [2, 1, 3, 2.6, 0.32], tile: [3, 1, 6, 2.6, 0.36], earth: [4, 1, 2, 1.7, 0.34], board: [5, 1, 1, 1.8, 0.44], paint: [6, 0.55, 1, 1.5, 0.26],
  soot: [7, 1, 0, 1.9, 0.38], front: [8, 1, 0, 1.7, 0.32], base: [9, 1, 3, 2.2, 0.34], brick: [10, 1, 3, 1.5, 0.3], zinc: [11, 0.6, 4, 1.7, 0.16], iron: [1, 0.35, 4, 2.3, 0.22], cloth: [0, 0.12, 5, 5, 0.16], leather: [1, 0.3, 5, 2.4, 0.22],
  glass: [1, 0.36, 4, 1.1, 0.10], rubber: [1, 0.75, 0, 3.1, 0.34], paper: [0, 0.10, 0, 3, 0.05], enamel: [16, 0.85, 4, 1.3, 0.08], wood: [5, 0.7, 1, 1.4, 0.36], hidden: [1, 0.4, 0, 2, 0.1],
  white: [0, 0.48, 0, 2, 0.20], canvas: [0, 0.32, 5, 5, 0.18]
}
export const M = Object.fromEntries(Object.keys(STUFF).map((k, i) => [k, i]))

const blur = (src, w, h, r) => { const pass = (a, dx) => { const o = new Float32Array(a.length), n = dx ? w : h, m = dx ? h : w; for (let j = 0; j < m; j++) { const at = i => dx ? j * w + i : i * w + j; let s = 0; for (let i = -r; i <= r; i++) s += a[at((i + n * 4) % n)]; for (let i = 0; i < n; i++) { o[at(i)] = s / (2 * r + 1); s += a[at((i + r + 1) % n)] - a[at((i - r + n * 4) % n)] } } return o }; return pass(pass(src, true), false) }

// faults of the print that lie over the place are filled from beside them: [middle, half size, from where]
const FAULTS = [[78, 2478, 60, 84, 150, -30], [790, 14, 32, 40, 74, 4], [2985, 26, 36, 60, 82, 6]]
const HAIRS = [[[735, 1498], [800, 1520], [850, 1535], [920, 1553], [990, 1569]], [[480, 2063], [620, 2068], [690, 2076]], [[2900, 2345], [2925, 2318], [2960, 2298], [3005, 2284]], [[2870, 2440], [2884, 2392], [2900, 2345]]]

export function takePhoto(image) {
  const c = document.createElement('canvas'); c.width = P.w; c.height = P.h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0, P.w, P.h)
  for (const [x, y, rx, ry, dx, dy] of FAULTS) {
    const p = document.createElement('canvas'); p.width = rx * 2; p.height = ry * 2; const q = p.getContext('2d'); q.drawImage(c, x - rx + dx, y - ry + dy, rx * 2, ry * 2, 0, 0, rx * 2, ry * 2)
    q.globalCompositeOperation = 'destination-in'; q.translate(rx, ry); q.scale(rx, ry); const f = q.createRadialGradient(0, 0, 0.78, 0, 0, 1); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); q.fillStyle = f; q.fillRect(-1, -1, 2, 2); g.drawImage(p, x - rx, y - ry)
  }
  const im = g.getImageData(0, 0, P.w, P.h), d = im.data
  for (const line of HAIRS) for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), upright = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]); for (let k = 0; k <= n; k++) { const x = Math.round(a[0] + (b[0] - a[0]) * k / n), y = Math.round(a[1] + (b[1] - a[1]) * k / n), at = o => ((upright ? y : y + o) * P.w + (upright ? x + o : x)) * 4; for (let o = -4; o <= 4; o++) for (let q = 0; q < 3; q++) d[at(o) + q] = d[at(-7) + q] * (4 - o) / 8 + d[at(7) + q] * (4 + o) / 8 } }
  g.putImageData(im, 0, 0)
  const lum = (x, y) => { x = clamp(x - 0.5, 0, P.w - 1.01); y = clamp(y - 0.5, 0, P.h - 1.01); const i = x | 0, j = y | 0, u = x - i, v = y - j, l = k => d[k] * 0.30 + d[k + 1] * 0.59 + d[k + 2] * 0.11, k = (j * P.w + i) * 4; return ((l(k) * (1 - u) + l(k + 4) * u) * (1 - v) + (l(k + P.w * 4) * (1 - u) + l(k + P.w * 4 + 4) * u) * v) / 255 }
  // the print's brown for each brightness
  const sum = new Float64Array(256 * 4); for (let k = 0; k < d.length; k += 4 * 13) { const l = Math.round(d[k] * 0.30 + d[k + 1] * 0.59 + d[k + 2] * 0.11) * 4; sum[l] += d[k]; sum[l + 1] += d[k + 1]; sum[l + 2] += d[k + 2]; sum[l + 3]++ }
  const tone = new Uint8Array(256 * 4), rgb = i => { let r = 0, gg = 0, b = 0, n = 0; for (let w = 2; n < 60 && w < 90; w += 3) { r = gg = b = n = 0; for (let k = Math.max(0, i - w); k <= Math.min(255, i + w); k++) { r += sum[k * 4]; gg += sum[k * 4 + 1]; b += sum[k * 4 + 2]; n += sum[k * 4 + 3] } } const l = (r * 0.30 + gg * 0.59 + b * 0.11) / n; return [r / n, gg / n, b / n].map(v => l > 1 ? v * i / l : 0) }
  for (let i = 0; i < 256; i++) { const c = rgb(i); for (let k = 0; k < 3; k++) tone[i * 4 + k] = clamp(Math.round(c[k]), 0, 255); tone[i * 4 + 3] = 255 }
  const t = new THREE.DataTexture(tone, 256, 1); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; shared.curve.value = t
  // pieces of it
  const all = new Uint8Array(N * N * PATCHES.length)
  PATCHES.forEach((p, l) => {
    const m = N + EDGE, a = new Float32Array(m * m), at = p.px ?? ((s, t) => toPhoto(...p.f(s, t)))
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const [x, y] = at((i + 0.5) / m, (j + 0.5) / m); a[j * m + i] = lum(x, y) }
    const b = new Float32Array(N * N), mix = (i, j) => { const u = i < EDGE ? i / EDGE : 1, r = u < 1 ? a[j * m + i] * u + a[j * m + i + N] * (1 - u) : a[j * m + i]; return r }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = j < EDGE ? j / EDGE : 1; b[j * N + i] = v < 1 ? mix(i, j) * v + mix(i, j + N) * (1 - v) : mix(i, j) }
    if (p.even) {          // as sharp one way as the other; then small stones, pale and dark, of many sizes, and fine grit, all closed at the seams
      const c = new Float32Array(N * N), r = p.even; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0, w = 0; for (let k = -2 * r; k <= 2 * r; k++) { const q = Math.exp(-((k / r) ** 2)); s += b[j * N + (i + k + N) % N] * q; w += q } c[j * N + i] = s / w } b.set(c)
      const dice = random(l * 91 + 3), sx = N / p.size[0], sy = N / p.size[1]; for (let k = 0; k < 2600; k++) { const x = dice() * N, y = dice() * N, big = 0.0022 + 0.011 * dice() ** 5, a = dice() * 3.14, flat = 0.55 + 0.45 * dice(), up = (dice() < 0.62 ? 1 : -0.8) * (0.10 + 0.32 * dice() ** 2), R = Math.ceil(big * 1.8 * sx); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = i / sx, v = j / sy, m = (u * Math.cos(a) + v * Math.sin(a)) / big, n = (v * Math.cos(a) - u * Math.sin(a)) / big / flat, d = m * m + n * n; if (d > 2.6) continue; const at = ((Math.round(y) + j + N) % N) * N + (Math.round(x) + i + N) % N; b[at] *= d < 1 ? 1 + up * (1 - d * d * 0.6) * (1 + 0.5 * n) : 1 - Math.abs(up) * 0.45 * (1 - (d - 1) / 1.6) * (n < 0 ? 1 : 0.3) } }
      for (let i = 0; i < N * N; i++) c[i] = dice(); const g1 = blur(c, N, N, 1), g2 = blur(c, N, N, 3); for (let i = 0; i < N * N; i++) b[i] *= 1 + (g1[i] - 0.5) * 0.55 + (g2[i] - 0.5) * 0.9
    }
    const low = blur(blur(b, N, N, 62), N, N, 40); for (let i = 0; i < N * N; i++) { const e = b[i] / Math.max(0.02, low[i]) - 1; all[l * N * N + i] = clamp(Math.round(127.5 * (1 + 1.1 * e / (1 + (e < 0 ? p.hard ?? 1.7 : 1.0) * Math.abs(e)))), 0, 255) }          // marks one would know again are softened
  })
  const stack = (data, n, size, layers) => { const t = new THREE.DataArrayTexture(data, size, size, layers); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.unpackAlignment = 1; t.needsUpdate = true; return t }
  shared.patches.value = stack(all, PATCHES.length, N, PATCHES.length); shared.micro.value = stack(makeMicro(), 7, N, 7)
  const kinds = Object.values(STUFF); while (kinds.length < KINDS) kinds.push(STUFF.none)
  shared.piece.value = PATCHES.map(p => { const at = p.px ?? ((s, t) => toPhoto(...p.f(s, t))), [a, b, c] = [at(0, 0), at(1, 0), at(0, 1)], span = Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - a[0], c[1] - a[1])); return new THREE.Vector3(1 / p.size[0], 1 / p.size[1], p.even ? 1 : 1.7 * clamp(N / span, 1, 3)) }); shared.stuff.value = kinds.map(s => new THREE.Vector4(s[0], SECOND[s[0]] ?? s[0], 1.5 / Math.sqrt(PATCHES[s[0]].size[0] * PATCHES[s[0]].size[1]), s[1])); shared.fine.value = kinds.map(s => new THREE.Vector4(s[2], s[3], s[4], [3, 5, 10, 11].includes(s[0]) ? 0 : s[0] === 4 ? 2 : 1))
  const tex = new THREE.CanvasTexture(c); tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 8; shared.photo.value = tex
  // a small copy for reckoning with, blurred to about what a hand's breadth is far off
  const LW = P.w >> 1, LH = P.h >> 1, half = new Float32Array(LW * LH); for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) { const k = (j * 2 * P.w + i * 2) * 4, l = k => d[k] * 0.30 + d[k + 1] * 0.59 + d[k + 2] * 0.11; half[j * LW + i] = (l(k) + l(k + 4) + l(k + P.w * 4) + l(k + P.w * 4 + 4)) / 1020 }
  return { half, LW, LH, done: () => { c.width = c.height = 0 } }
}

// grain, 512 to a side, seamless: 0 plaster, 1 wood along x, 2 earth, 3 stone, 4 metal, 5 cloth and hide, 6 fired clay
function makeMicro() {
  const n = N, d = new Uint8Array(n * n * 7), lat = (m, seed) => { const a = new Float32Array(m * m); let s = seed; for (let i = 0; i < a.length; i++) { s = Math.imul(s ^ (s >>> 15), 2246822519) + 3266489917 | 0; a[i] = ((s ^ (s >>> 13)) >>> 0) / 4294967296 } return a }
  const layer = (nx, ny, seed) => { const m = Math.max(nx, ny), a = lat(m, seed), o = new Float32Array(n * n); for (let y = 0; y < n; y++) { const v = y / n * ny, j = v | 0, t = v - j, ts = t * t * (3 - 2 * t), r0 = (j % ny) * m, r1 = ((j + 1) % ny) * m; for (let x = 0; x < n; x++) { const u = x / n * nx, i = u | 0, s = u - i, ss = s * s * (3 - 2 * s), p = i % nx, q = (i + 1) % nx; o[y * n + x] = (a[r0 + p] * (1 - ss) + a[r0 + q] * ss) * (1 - ts) + (a[r1 + p] * (1 - ss) + a[r1 + q] * ss) * ts } } return o }
  const c8 = layer(8, 8, 3), c20 = layer(20, 20, 5), c44 = layer(44, 44, 7), c90 = layer(90, 90, 9), c170 = layer(170, 170, 11), c256 = layer(256, 256, 13), w1 = layer(4, 110, 21), w2 = layer(12, 250, 22), w3 = layer(3, 30, 23), w4 = layer(30, 256, 24), s1 = layer(256, 14, 31), s2 = layer(12, 256, 33)
  const put = (l, k, v) => { d[l * n * n + k] = 255 * clamp(v) }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = y * n + x, f = c90[k] * 0.32 + c170[k] * 0.34 + c256[k] * 0.34
    const crack = Math.abs(c8[k] * 0.6 + c20[k] * 0.3 + c44[k] * 0.1 - 0.5) < 0.0045 ? 0.34 : 0, pit = c90[k] * 0.5 + c170[k] * 0.5 > 0.79 ? 0.28 : 0
    put(0, k, 0.5 + (f - 0.5) * 1.1 + (c20[k] - 0.5) * 0.3 - crack - pit)
    const yy = ((y + Math.round((w3[k] - 0.5) * 9) + n) % n) * n + x; put(1, k, 0.52 + (w1[yy] - 0.5) * 0.5 + (w2[yy] - 0.5) * 0.5 + (w4[yy] - 0.5) * 0.45 - (w4[yy] > 0.86 ? 0.25 : 0))
    const g = Math.max(c44[k], c90[k] * 0.98); put(2, k, 0.46 + (f - 0.5) * 1.2 + (g > 0.80 ? (g - 0.80) * 2.2 : 0) - (c44[k] < 0.17 ? 0.2 : 0) + (c20[k] - 0.5) * 0.35)
    put(3, k, 0.52 + (f - 0.5) * 1.35 + (c44[k] - 0.5) * 0.22 + (c20[k] - 0.5) * 0.10 - crack * 0.8 - (c44[k] * 0.5 + c90[k] * 0.5 > 0.76 ? 0.34 : 0))
    put(4, k, 0.5 + (c256[k] - 0.5) * 0.4 + (s1[k] - 0.5) * 0.25 + (s2[k] - 0.5) * 0.25 + (c44[k] - 0.5) * 0.35 - (c90[k] > 0.93 ? 0.35 : 0))
    put(5, k, 0.5 + 0.20 * Math.sin(x * Math.PI / 2 + 0.6) * Math.sin(y * Math.PI / 2 + 0.6) + (c170[k] - 0.5) * 0.5 + (c44[k] - 0.5) * 0.5)
    put(6, k, 0.5 + (f - 0.5) * 0.9 + (c44[k] - 0.5) * 0.4 - (c90[k] > 0.9 ? 0.3 : 0) + (c20[k] - 0.5) * 0.3)
  }
  return d
}
