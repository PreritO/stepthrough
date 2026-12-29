// The upper storey of the photographed block: brick arches over its windows, sashes and blinds in them, and the iron cornice
// with its scrolled brackets. Measured in the photo; the places of the brackets are photo pixels where each meets the wall.
import * as THREE from 'three'

export function buildUpstairs({ add, box, M, left, rightF, onLeft, onRight, upperLeft, upperRight, levels }) {
  // a flat outline standing out of the wall from w0 to w1
  const slab = (g, u, v, outline, w0, w1, m) => {
    const o = add(g, new THREE.ExtrudeGeometry(outline, { depth: w1 - w0, bevelEnabled: false, curveSegments: 12 }), m); o.position.set(u, v, w0); return o
  }

  // ---- windows. h: the opening, its v1 the crown of the arch
  const dress = (g, h, i, { brick, dark, frame, upper, lower, blind, strip }) => {
    const mid = (h.u0 + h.u1) / 2, half = (h.u1 - h.u0) / 2, rise = Math.min(0.13, half * 0.42), R = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / R), top = Math.PI / 2
    // brick filling the opening's square corners up to the arch
    const fill = new THREE.Shape(); fill.moveTo(-half, 0.01); fill.lineTo(-half, -rise); fill.absarc(0, -R, R, top + a, top - a, true); fill.lineTo(half, 0.01); fill.closePath(); slab(g, mid, h.v1, fill, -0.2, -0.0005, brick)
    // three rings, each standing out further than the one under it, the last of dark brick on end
    for (const [r0, r1, out, m] of [[0, 0.085, 0.03, brick], [0.095, 0.18, 0.055, brick], [0.19, 0.29, 0.085, dark]]) {
      const s = new THREE.Shape(); s.absarc(0, -R, R + r1, top + a, top - a, true); s.absarc(0, -R, R + r0, top - a, top + a, false); s.closePath(); slab(g, mid, h.v1, s, 0, out, m)
    }
    // shoulders the arch springs from, each on two stepped corbels
    const x = (R + 0.29) * Math.sin(a), y = (R + 0.29) * Math.cos(a) - R, far = Math.max(half + 0.25, x + 0.05)
    for (const s of [-1, 1]) {
      const p = [[half + 0.012, -0.2], [half + 0.012, -rise], [x, y], [x, y + 0.09], [far, y + 0.09], [far, -0.2]].map(q => new THREE.Vector2(q[0] * s, q[1])); if (s < 0) p.reverse()
      slab(g, mid, h.v1, new THREE.Shape(p), 0, 0.06, brick); const c = mid + s * (half + far) / 2, v = h.v1 - 0.2
      box(g, c - 0.1, c + 0.1, v - 0.062, v, 0, 0.052, dark); box(g, c - 0.055, c + 0.055, v - 0.125, v - 0.062, 0, 0.042, dark)
    }
    // darker bricks toothed into the wall down one side
    if (strip) for (let v = h.v0, j = 0; v < h.v1 - 0.4; v += 0.134, j++) box(g, h.u1 + 0.075, h.u1 + (j % 2 ? 0.135 : 0.18), v, v + 0.128, 0, 0.004, dark)
    // a wooden frame, the upper sash in front of the lower, a blind drawn part of the way
    const meet = h.v0 + (h.v1 - h.v0) * 0.5, b = (u0, u1, v0, v1, w0, w1, m) => box(g, u0, u1, v0, v1, w0, w1, m), in0 = h.u0 + 0.06, in1 = h.u1 - 0.06
    b(h.u0, in0, h.v0, h.v1, -0.2, -0.07, frame); b(in1, h.u1, h.v0, h.v1, -0.2, -0.07, frame); b(h.u0, h.u1, h.v0, h.v0 + 0.035, -0.2, -0.05, frame)
    b(in0, in0 + 0.04, meet, h.v1, -0.2, -0.12, upper); b(in1 - 0.04, in1, meet, h.v1, -0.2, -0.12, upper); b(in0, in1, meet - 0.005, meet + 0.035, -0.2, -0.115, upper); b(in0, in1, h.v1 - rise - 0.02, h.v1, -0.2, -0.12, upper)
    b(in0, in0 + 0.045, h.v0 + 0.035, meet, -0.2, -0.155, lower); b(in1 - 0.045, in1, h.v0 + 0.035, meet, -0.2, -0.155, lower); b(in0, in1, h.v0 + 0.035, h.v0 + 0.11, -0.2, -0.155, lower); b(in0, in1, meet - 0.045, meet - 0.005, -0.2, -0.15, lower)
    const drawn = [0.44, 0.52, 0.38, 0.62, 0.47, 0.55, 0.41][(i * 5) % 7], foot = h.v1 - (h.v1 - h.v0) * drawn
    b(in0 + 0.04, in1 - 0.04, foot, h.v1, -0.2, -0.187, blind); b(in0 + 0.04, in1 - 0.04, foot, foot + 0.022, -0.2, -0.182, frame)
  }
  upperLeft.forEach((h, i) => dress(left, h, i, { brick: M.brickL, dark: M.ringL, frame: M.trimL, upper: M.sashL, lower: M.darkL, blind: M.blind }))
  upperRight.forEach((h, i) => dress(rightF, h, i, { brick: M.brickS, dark: M.ringS, frame: M.trimR, upper: M.sashS, lower: M.darkS, blind: M.blindS, strip: true }))
  { // the cooler sitting in one of them
    const h = upperRight[3]; box(rightF, h.u0 + 0.05, h.u1 - 0.05, h.v0 + 0.03, h.v0 + 0.5, -0.16, 0.24, M.lining); for (let u = h.u0 + 0.09; u < h.u1 - 0.08; u += 0.05) box(rightF, u, u + 0.018, h.v0 + 0.07, h.v0 + 0.46, 0.24, 0.255, M.slat)
  }

  // ---- cornices
  const scroll = high => {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.1, 0); s.quadraticCurveTo(0.17, 0.03, 0.13, 0.1); s.quadraticCurveTo(0.17, 0.12, 0.25, high * 0.5); s.quadraticCurveTo(0.42, high * 0.55, 0.42, high * 0.78); s.quadraticCurveTo(0.47, high * 0.82, 0.47, high); s.lineTo(0, high); s.closePath(); return s
  }
  for (const [g, on, trim, wide, feet, way, bays] of [
    [left, onLeft, M.trimL, 0.17, [625, 795, 1070, 1267, 1494, 1712], -1, 0.42],
    [rightF, onRight, M.trimR, 0.17, [2387, 2557, 2651, 2733, 2803, 2863, 2966, 3029, 3082, 3132, 3179, 3254, 3297, 3322], 1, 0.45]]) {
    const { foot, soffit, top, u0: first, u1: last } = levels[g === left ? 'left' : 'right'], low = foot - 0.02, high = soffit - low
    box(g, first, last, foot + 0.12, soffit, 0, 0.035, trim); box(g, first, last, foot - 0.05, foot, 0, 0.06, trim); box(g, first, last, foot + 0.12, foot + 0.155, 0, 0.09, trim)
    // way: which side of the bracket the photo shows meeting the wall
    const spots = feet.map(px => on(px, g === left ? 1290 : 1400)[0]).map(u => way < 0 ? [u - wide, u] : [u, u + wide]).filter(([a, b]) => a >= first && b <= last)
    for (const [a, b] of spots) {
      const o = add(g, new THREE.ExtrudeGeometry(scroll(high), { depth: b - a, bevelEnabled: false, curveSegments: 5 }).rotateY(-Math.PI / 2), trim); o.position.set(b, low, 0)
      box(g, a - 0.015, b + 0.015, soffit - 0.05, soffit, 0, 0.49, trim); box(g, a + 0.04, b - 0.04, low - 0.13, low, 0, 0.09, trim); box(g, a + 0.055, b - 0.055, low - 0.17, low - 0.13, 0, 0.06, trim)
      box(g, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, top - 0.26, top - 0.05, 0.1, 0.145, trim)               // a clip on the parapet above each
    }
    // between them small blocks under the eave, and the toothed edge of the frieze
    const ends = [first, ...spots.flat(), last]
    for (let i = 0; i < ends.length; i += 2) {
      const a = ends[i], b = ends[i + 1], n = Math.round((b - a) / bays); if (n < 1) continue
      for (let j = 0; j < n; j++) { const c = a + (b - a) * (j + 0.5) / n; box(g, c - 0.045, c + 0.045, soffit - 0.09, soffit, 0.02, 0.4, trim); box(g, c - 0.03, c + 0.03, foot + 0.2, foot + 0.26, 0.035, 0.055, trim) }
      for (let j = 0; j <= n; j++) { const c = Math.min(b - 0.04, Math.max(a + 0.04, a + (b - a) * j / n)); box(g, c - 0.04, c + 0.04, soffit - 0.15, soffit, 0.035, 0.075, trim) }
    }
    box(g, first, last, top - 0.05, top, 0.1, 0.16, trim)           // the parapet's cap
  }

  // ---- the stepped centrepiece on the right parapet: two deep piers, a balustrade and a name panel between them, scrolls outside
  {
    const m = M.trimR, base = levels.right.soffit + 0.12, u = (px, out) => onRight(px, 1350, out)[0], v = (px, py, out) => onRight(px, py, out)[1], b = (u0, u1, v0, v1, w0, w1) => box(rightF, u0, u1, v0, v1, w0, w1, m)
    const pier = (x0, x1, y0, y1) => {
      const a = u(x0, 0.55), c = u(x1, 0.55), top = v((x0 + x1) / 2, y0, 0.55), low = v((x0 + x1) / 2, y1, 0.55), h = top - low
      b(a, c, low, top - 0.05, -0.02, 0.55); b(a + 0.03, c - 0.03, top - 0.05, top, 0.02, 0.51); b(a + 0.04, c - 0.04, base, low, 0, 0.42)
      for (const t of [0.24, 0.72]) b(a - 0.012, c + 0.012, low + h * t, low + h * t + 0.03, -0.03, 0.565); b(a - 0.02, c + 0.02, low - 0.07, low, 0, 0.5); b(a, c, base, base + 0.2, 0, 0.5); return [a, c, low, top]
    }
    const [a0, a1] = pier(2925, 2936, 1249, 1318), [b0, b1] = pier(3022, 3033, 1301, 1370), top = v(2937, 1305, 0.25), wide = b0 - a1, low = v(2937, 1337, 0.25)
    b(a1, b0, base, top, -0.2, 0.2); b(a1, b0, top - 0.09, top, 0.2, 0.36); b(a1, b0, top - 0.13, top - 0.09, 0.2, 0.3); b(a1, b0, low - 0.06, low, 0.2, 0.3)
    for (let i = 0; i < 11; i++) { const c = a1 + wide * (i + 0.5) / 11; b(c - 0.045, c + 0.045, low, top - 0.13, 0.2, 0.27); b(c - 0.06, c + 0.06, low + 0.06, low + 0.11, 0.2, 0.285) }
    for (const [d, out] of [[0.2, 0.26], [0.27, 0.32], [0.34, 0.27]]) b(a1, b0, low - d - 0.04, low - d, 0.2, out)
    // the name panel: a raised border, and lettering too weathered to read
    const p1 = low - 0.44, p0 = base + 0.12; for (const [x0, x1, y0, y1] of [[a1, b0, p1 - 0.035, p1], [a1, b0, p0, p0 + 0.035], [a1 + 0.04, a1 + 0.08, p0, p1], [b0 - 0.08, b0 - 0.04, p0, p1]]) b(x0, x1, y0, y1, 0.2, 0.24)
    for (let i = 0; i < 9; i++) { const c = a1 + 0.2 + (wide - 0.4) * (i + 0.5) / 9 + (i > 4 ? 0.05 : -0.05), h = (p1 - p0) * 0.3, y = p0 + (p1 - p0) * 0.52; b(c - 0.06, c - 0.03, y, y + h, 0.2, 0.228); if (i % 3) b(c - 0.03, c + 0.05, y + h - 0.03, y + h, 0.2, 0.228); if (i % 2) b(c + 0.02, c + 0.05, y, y + h, 0.2, 0.228) }
    for (const t of [0.22, 0.42, 0.6]) b(a1 + wide * t - 0.07, a1 + wide * t + 0.07, top, top + 0.13, 0.06, 0.26)          // knobs along its top
    const wing = points => { const s = new THREE.Shape(points.map(q => new THREE.Vector2(...onRight(q[0], q[1], 0.12)))); add(rightF, new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }), m).position.z = -0.12 }
    wing([[2846, 1372], [2852, 1346], [2866, 1333], [2884, 1318], [2906, 1318], [2906, 1396]]); wing([[3006, 1440], [3006, 1384], [3022, 1392], [3034, 1416], [3046, 1447], [3046, 1456]])
    void b1; void a0
  }
}

// ---- the corner bay above the café. at(angle, out) is a spot on it, angle in degrees from the side the photo's camera sees
export function dressBay({ add, scene, lathe, M, TX, TZ, k, yy }) {
  const facing = Math.atan2(-TX, -TZ), R = 180 * k, m = M.trimL
  const block = (angle, wide, y0, y1, out, r = R) => {
    const a = facing + angle * Math.PI / 180, o = add(scene, new THREE.BoxGeometry(wide, yy(y0) - yy(y1), out + 0.06), m); o.position.set(TX + Math.sin(a) * (r + (out - 0.06) / 2), (yy(y0) + yy(y1)) / 2, TZ + Math.cos(a) * (r + (out - 0.06) / 2)); o.rotation.y = a
  }
  for (const [y0, y1, out] of [[1296, 1304, 5], [1208, 1216, 5], [1766, 1778, 7], [1420, 1426, 2]]) lathe([[180, y1], [180 + out, y1], [180 + out, y0], [180, y0]].map(p => [p[0] * k, yy(p[1])]), TX, TZ, m, 72)
  for (const a of [-137, -87, -37, 14, 62, 113]) {      // panelled pilasters between the windows, each with its bosses and cap
    block(a, 0.24, 1448, 1764, 0.03); block(a, 0.27, 1436, 1450, 0.06); block(a, 0.27, 1478, 1486, 0.05); block(a, 0.27, 1750, 1790, 0.06); for (const s of [-1, 1]) block(a + s * 4.2, 0.03, 1490, 1748, 0.05)
    for (let y = 1505; y < 1745; y += 38) block(a, 0.06, y, y + 9, 0.055); block(a, 0.15, 1126, 1190, 0.16, 192 * k); block(a, 0.1, 1190, 1214, 0.08, 186 * k)
  }
  for (const a of [-112, -62, -12, 38, 88]) {             // sunk panels over them, and small blocks under the eave
    for (const [y0, y1] of [[1240, 1246], [1276, 1282], [1328, 1333]]) for (const s of [-1, 0, 1]) block(a + s * 12, 0.29, y0, y1, 0.022)
    for (const s of [-17, 17]) { block(a + s, 0.025, 1240, 1282, 0.022); block(a + s, 0.025, 1328, 1400, 0.022) } for (const s of [-12, 0, 12]) block(a + s, 0.07, 1130, 1142, 0.2, 192 * k)
    if (Math.abs(a) > 80) { block(a, 0.8, 1440, 1446, 0.05); block(a, 0.8, 1752, 1764, 0.06); for (const s of [-15, 15]) block(a + s, 0.05, 1446, 1752, 0.04) }
  }
}
