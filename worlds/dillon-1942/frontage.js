// The joinery of the photographed shopfronts, for standing right in front of them: the café's corner door, the cream front's
// bordered transoms, screen door, blinds and carved columns, and the lettering on glass and boards. Places are photo pixels.
import * as THREE from 'three'
import { KERB, hitPlane } from './measure.js'
import { wearPhoto } from './plate.js'

export function buildFrontage({ scene, box, wall, M, left, rightF, onLeft, onRight, opening, c0, c1, cn, bandL }) {
  // ---- the corner: its own frame, u from the left façade's end to the right one's
  const along = c1.clone().sub(c0), wide = along.length(); along.normalize()
  const cut = new THREE.Group(); cut.position.copy(c0); cut.rotation.y = Math.atan2(-along.z, along.x); scene.add(cut); cut.updateMatrixWorld()
  left.updateMatrixWorld(); rightF.updateMatrixWorld()
  const onCut = (px, py, out = 0) => { const p = hitPlane(px, py, c0.clone().addScaledVector(cn, out), cn); return [p.clone().sub(c0).dot(along), p.y] }
  const piece = (g, on, [x0, x1, y0, y1], w0, w1, m) => { const o = opening((x, y) => on(x, y, w1), [x0, x1, y0, y1]); return box(g, o.u0, o.u1, o.v0, o.v1, w0, w1, m) }
  {
    const at = o => opening(onCut, o), lights = [at([1937, 1986, 2300, 2454]), at([2144, 2200, 2300, 2454])], door = at([1994, 2134, 2300, 2556])
    for (const h of lights) h.v1 = 2.68; door.v0 = KERB + 0.01; door.v1 = 2.68
    const none = { hang: 0, goods: [16, 16, 16], back: -1 }; wall(cut, 0, wide, KERB, bandL, [at([1942, 2067, 1952, 2127]), at([2087, 2214, 1952, 2127]), ...lights.map(h => ({ ...h, show: { ...none, back: 0 } })), { ...door, show: none }], M.trimL, 0.14, M.glass, [[-3, wide + 3, 0]])
    const p = (o, w0, w1, m = M.trimL) => piece(cut, onCut, o, w0, w1, m)
    p([1912, 1933, 1950, 2558], 0, 0.07); p([2218, 2241, 1950, 2558], 0, 0.07); p([1935, 2218, 2130, 2146], 0, 0.06)
    // the door: stiles, rails, a tall pane, a pull handle on its plate, a worn brass foot
    const d = door, back = -0.14, b = (u0, u1, v0, v1, out, m = M.trimL) => box(cut, u0, u1, v0, v1, back, back + out, m), mid = (d.u0 + d.u1) / 2, half = 0.47
    for (const [a, c] of [[d.u0, mid - half], [mid + half, d.u1]]) b(a, c, d.v0, d.v1, 0.12)
    b(mid - half, mid + half, 2.24, 2.32, 0.1); b(mid - half, mid - half + 0.13, 0.13, 2.24, 0.05); b(mid + half - 0.13, mid + half, 0.13, 2.24, 0.05); b(mid - half, mid + half, 2.1, 2.24, 0.05); b(mid - half, mid + half, 0.13, 0.46, 0.05)
    b(mid - half + 0.13, mid + half - 0.13, 0.46, 0.49, 0.035); b(mid - half + 0.16, mid + half - 0.16, 0.15, 0.3, 0.058, M.counter); b(mid - half, mid + half, KERB, 0.13, 0.13, M.kerbStone)
    b(mid - half + 0.045, mid - half + 0.085, 0.92, 1.24, 0.056, M.iron); b(mid - half + 0.055, mid - half + 0.075, 0.97, 1.15, 0.1, M.chrome)
    // under each side light a sill, a framed strip of green glass tile, and a plinth
    for (const [h, s] of [[lights[0], [1937, 1986]], [lights[1], [2144, 2200]]]) {
      box(cut, h.u0 - 0.04, h.u1 + 0.04, h.v0 - 0.06, h.v0, 0, 0.07, M.trimL); const v = h.v0 - 0.12, low = v - 0.17
      box(cut, h.u0, h.u1, low, v, 0, 0.012, M.tile); for (let u = h.u0 + 0.02; u < h.u1; u += 0.055) box(cut, u, u + 0.012, low, v, 0, 0.02, M.green)
      box(cut, h.u0 - 0.04, h.u1 + 0.04, v, v + 0.05, 0, 0.035, M.trimL); box(cut, h.u0 - 0.04, h.u1 + 0.04, low - 0.05, low, 0, 0.035, M.trimL); for (const u of [h.u0 - 0.04, h.u1]) box(cut, u, u + 0.04, low, v, 0, 0.035, M.trimL)
      p([s[0] - 4, s[1] + 4, 2516, 2558], 0, 0.045)
    }
  }

  { // the yellow louvre over the café, a short pane left under it
    const h = opening((x, y) => onLeft(x, y, -0.04), [1414, 1511, 1964, 2078]), n = 12, p = (h.v1 - h.v0) / n; box(left, h.u0, h.u1, h.v0, h.v1, -0.119, -0.112, M.iron)
    for (let i = 0; i < n; i++) { const s = box(left, h.u0 + 0.03, h.u1 - 0.03, h.v0 + p * (i + 0.22), h.v0 + p * (i + 0.36), -0.10, -0.03, M.mustard); s.rotation.x = 0.62 }
    for (const [a, b, c, d] of [[h.u0, h.u0 + 0.035, h.v0, h.v1], [h.u1 - 0.035, h.u1, h.v0, h.v1], [h.u0, h.u1, h.v1 - 0.03, h.v1]]) box(left, a, b, c, d, -0.112, -0.02, M.mustard); box(left, h.u0 - 0.02, h.u1 + 0.02, h.v0 - 0.09, h.v0, -0.119, -0.01, M.trimL)
  }

  // ---- the cream front
  const p = (o, w0, w1, m) => piece(left, onLeft, o, w0, w1, m)
  // transoms with a border of little panes
  for (const o of [[640, 782, 1990, 2086], [1050, 1198, 1985, 2082], [1286, 1362, 1978, 2105]]) {
    const h = opening(onLeft, o), e = 0.1, t = 0.011, bar = (a0, a1, b0, b1) => box(left, a0, a1, b0, b1, -0.12, -0.08, M.post)
    for (const u of [h.u0 + e, h.u1 - e, ...(h.u1 - h.u0 > 0.9 ? [(h.u0 + h.u1) / 2] : [])]) bar(u - t, u + t, h.v0, h.v1); for (const v of [h.v0 + e, h.v1 - e]) bar(h.u0, h.u1, v - t, v + t)
    for (let v = h.v0 + e; v < h.v1 - e; v += 0.105) for (const u of [h.u0, h.u1 - e]) bar(u, u + e, v - t * 0.7, v + t * 0.7)
    for (let u = h.u0 + e; u < h.u1 - e; u += 0.105) for (const v of [h.v0, h.v1 - e]) bar(u - t * 0.7, u + t * 0.7, v, v + e)
  }
  for (const [x, y0, y1] of [[683, 2135, 2204], [740, 2135, 2204], [1094, 2130, 2200], [1154, 2130, 2200], [922, 1985, 2086]]) p([x - 2.5, x + 2.5, y0, y1], -0.12, -0.06, M.creamL)
  // the varnished screen door beside the barber's window
  for (const o of [[1041, 1048, 2308, 2538], [1102, 1109, 2308, 2538], [1041, 1109, 2308, 2316], [1041, 1109, 2445, 2453], [1041, 1109, 2488, 2497], [1041, 1109, 2531, 2538], [1072, 1077, 2453, 2531]]) p(o, 0, 0.05, M.varnish)
  p([1046, 1050, 2316, 2488], 0, 0.058, M.varnish); p([1100, 1104, 2316, 2488], 0, 0.058, M.varnish)                             // beads that hold the wire screen
  p([1043, 1107, 2312, 2492], 0, 0.02, M.glass); p([1043, 1107, 2492, 2534], 0, 0.028, M.tin); p([1101, 1106, 2424, 2438], 0.05, 0.056, M.iron); p([1102, 1105, 2429, 2432], 0.05, 0.1, M.iron)
  { // his venetian blind, half drawn
    const h = opening((x, y) => onLeft(x, y, -0.1), [1136, 1199, 2232, 2356]); for (let v = h.v0; v < h.v1; v += 0.047) { const s = box(left, h.u0, h.u1, v, v + 0.004, -0.115, -0.077, M.slat); s.rotation.x = 0.75 }
    for (const t of [0.25, 0.75]) { const u = h.u0 + (h.u1 - h.u0) * t; box(left, u - 0.013, u + 0.013, h.v0, h.v1, -0.079, -0.077, M.slat) } box(left, h.u0, h.u1, h.v0 - 0.02, h.v0 + 0.012, -0.112, -0.08, M.slat)
  }
  // panels below the windows
  for (const o of [[643, 697, 2480, 2516], [717, 778, 2480, 2516], [1134, 1197, 2494, 2526], [1290, 1358, 2456, 2486], [1290, 1358, 2496, 2528]]) {
    const h = opening((x, y) => onLeft(x, y, 0.04), o); for (const [a, b, c, d] of [[h.u0 - 0.03, h.u1 + 0.03, h.v1, h.v1 + 0.03], [h.u0 - 0.03, h.u1 + 0.03, h.v0 - 0.03, h.v0], [h.u0 - 0.03, h.u0, h.v0, h.v1], [h.u1, h.u1 + 0.03, h.v0, h.v1]]) box(left, a, b, c, d, 0, 0.062, M.creamL)
  }
  // carved columns: a fluted shaft between turned blocks
  for (const [x0, x1] of [[598, 614], [783, 797], [1008, 1022], [1206, 1221]]) {
    p([x0, x1, 1990, 2538], 0, 0.115, M.creamL); for (const [y0, y1, out] of [[1964, 1978, 0.19], [1978, 1990, 0.155], [2290, 2297, 0.165], [2297, 2322, 0.145], [2322, 2329, 0.16], [2438, 2446, 0.165], [2446, 2482, 0.145], [2482, 2490, 0.165], [2512, 2538, 0.155]]) p([x0 - 2, x1 + 2, y0, y1], 0, out, M.creamL)
    const w = (x1 - x0) / 4; for (let i = 0; i < 4; i++) for (const [y0, y1] of [[1994, 2286], [2333, 2434]]) p([x0 + w * i + 0.7, x0 + w * (i + 1) - 0.7, y0, y1], 0.115, 0.127, M.creamL)
    for (let i = 0; i < 3; i++) p([x0 + 1, x1 - 1, 2300 + i * 7.5, 2304 + i * 7.5], 0.145, 0.156, M.creamL)
  }
  // the grating of the café's cellar
  box(left, -22.92, -22.48, 0.14, 0.34, 0, 0.012, M.iron); for (let u = -22.9; u < -22.5; u += 0.045) box(left, u, u + 0.016, 0.14, 0.34, 0.012, 0.026, M.lining)
  { const [a] = onRight(2424, 2545), [c] = onRight(2470, 2545); box(rightF, a, c, 0.14, 0.36, 0, 0.055, M.iron); for (let u = a + 0.02; u < c; u += 0.045) box(rightF, u, u + 0.016, 0.14, 0.36, 0.055, 0.069, M.lining) }          // and the one round the corner

  // ---- lettering and window cards, drawn as a sign painter would have, on one sheet
  const K = 420, c = document.createElement('canvas'); c.width = 2048; c.height = 640; const g = c.getContext('2d'), at = [], uv = [], normal = []
  let x = 4, y = 4, tall = 0, under = null, luck = 7; const chance = () => { luck = (luck * 16807) % 2147483647; return luck / 2147483647 }
  const lay = (frame, on, [x0, x1, y0, y1], w, worn, draw, k = K) => {
    const h = opening((px, py) => on(px, py, w), [x0, x1, y0, y1]), W = Math.round((h.u1 - h.u0) * k), H = Math.round((h.v1 - h.v0) * k)
    const full = x + W > 2040, below = full && under && W <= under.W && under.y + H <= 640, next = [x, y]          // what no longer fits goes under its neighbour, if there is room
    if (below) { x = under.x; y = under.y } else { if (full) { x = 4; y += tall + 6; tall = 0 } tall = Math.max(tall, H); under = { x, y: y + H + 6, W } }
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(W, H)
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < W * H * worn; i++) { g.fillStyle = `rgba(0,0,0,${chance() * 0.5})`; g.fillRect(chance() * W, chance() * H, 1 + chance() * 3, 1 + chance() * 1.5) } g.restore()
    const n = new THREE.Vector3(0, 0, 1).transformDirection(frame.matrixWorld)
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const q = new THREE.Vector3(h.u0 + (h.u1 - h.u0) * a, h.v0 + (h.v1 - h.v0) * b, w).applyMatrix4(frame.matrixWorld); at.push(q.x, q.y, q.z); normal.push(n.x, n.y, n.z); uv.push((x + W * a) / 2048, 1 - (y + H * (1 - b)) / 640) }
    if (y + H > 640) console.warn(`the sheet of lettering is full: ${x} ${y} ${W} ${H}`)
    if (below) { [x, y] = next; under = null } else x += W + 6
  }
  const say = (text, px, py, font, fill, most, back) => { g.font = font; if (back) { g.fillStyle = back; g.fillText(text, px + 3, py + 3, most) } g.fillStyle = fill; g.fillText(text, px, py, most) }
  const script = '"Snell Roundhand", "Brush Script MT", "Segoe Script", cursive'
  // the brewery's card: red, its name in white script, an eagle in a ring on black wings
  const beer = (W, H, name) => {
    g.fillStyle = '#a92b1f'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1716'; g.beginPath(); g.moveTo(W * 0.1, H * 0.62); g.lineTo(W * 0.9, H * 0.62); g.lineTo(W * 0.74, H * 0.97); g.lineTo(W * 0.26, H * 0.97); g.fill()
    g.strokeStyle = '#a92b1f'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, H * (0.62 + i * 0.06)); g.lineTo(W, H * (0.62 + i * 0.06)); g.stroke() }
    g.fillStyle = '#e8e0d0'; g.beginPath(); g.arc(W / 2, H * 0.76, H * 0.2, 0, 7); g.fill(); g.fillStyle = '#1b1716'; g.beginPath(); g.moveTo(W / 2, H * 0.62); g.bezierCurveTo(W / 2 + H * 0.05, H * 0.7, W / 2 + H * 0.18, H * 0.66, W / 2 + H * 0.13, H * 0.82); g.lineTo(W / 2 + H * 0.03, H * 0.8); g.lineTo(W / 2, H * 0.92); g.lineTo(W / 2 - H * 0.03, H * 0.8); g.lineTo(W / 2 - H * 0.13, H * 0.82); g.bezierCurveTo(W / 2 - H * 0.18, H * 0.66, W / 2 - H * 0.05, H * 0.7, W / 2, H * 0.62); g.fill()
    say(name, W / 2, H * 0.34, `bold ${H * 0.4}px ${script}`, '#f0eadb', W * 0.92, '#5a140e')
  }
  const glass = (W, H) => { // the small card with a glass of beer
    g.fillStyle = '#8e2419'; g.fillRect(0, 0, W, H); g.strokeStyle = '#d8b25a'; g.lineWidth = 3; g.strokeRect(5, 5, W - 10, H - 10); g.fillStyle = '#d99a2a'; g.beginPath(); g.moveTo(W * 0.33, H * 0.26); g.lineTo(W * 0.67, H * 0.26); g.lineTo(W * 0.6, H * 0.6); g.lineTo(W * 0.4, H * 0.6); g.fill()
    g.fillStyle = '#f4ecdc'; g.beginPath(); g.ellipse(W / 2, H * 0.24, W * 0.19, H * 0.07, 0, 0, 7); g.fill(); g.beginPath(); g.arc(W / 2, H * 0.78, H * 0.11, 0, 7); g.fill()
  }
  const L = [left, onLeft], inside = -0.086, pane = -0.114, serif = 'Georgia, "Times New Roman", serif'
  lay(...L, [637, 662, 2404, 2457], inside, 0, glass); lay(...L, [757, 783, 2404, 2457], inside, 0, glass); lay(...L, [672, 746, 2386, 2457], inside, 0, (W, H) => beer(W, H, 'Budweiser'))
  lay(...L, [644, 774, 2284, 2380], pane, 0.02, (W, H) => {
    g.fillStyle = '#7a2a1c'; g.beginPath(); g.ellipse(W * 0.085, H * 0.42, W * 0.075, H * 0.15, 0, 0, 7); g.fill(); say('M O O S E', W * 0.58, H * 0.43, `bold ${H * 0.34}px ${serif}`, '#c8963a', W * 0.78, '#3b2410')
    say('Bar', W * 0.50, H * 0.76, `italic ${H * 0.3}px ${script}`, '#6f93cf', W * 0.42); g.font = `bold ${H * 0.13}px Arial, sans-serif`; say('MEALS  AT  ALL  HOURS', W * 0.5, H * 0.1, g.font, 'rgba(214,208,190,.8)', W * 0.8)
  })
  lay(...L, [1132, 1192, 2308, 2362], pane + 0.045, 0.03, (W, H) => { say('MOOSE', W * 0.49, H * 0.21, `bold ${H * 0.38}px ${serif}`, '#e6e2da', W * 0.90, '#8b2d22'); say('BARBER', W * 0.50, H * 0.48, `bold ${H * 0.21}px Arial, sans-serif`, '#b8452f', W * 0.72); say('SHOP', W * 0.53, H * 0.74, `bold ${H * 0.35}px ${serif}`, '#e6e2da', W * 0.66, '#8b2d22') })
  lay(...L, [1288, 1360, 2336, 2366], pane, 0.05, (W, H) => say('ROOMS', W / 2, H / 2, `bold ${H * 0.6}px ${serif}`, '#8f8066', W * 0.7))
  lay(...L, [801, 829, 2232, 2317], 0.103, 0.04, (W, H) => { ['C', 'A', 'F', 'E'].forEach((t, i) => say(t, W / 2, H * (0.13 + i * 0.25), `900 ${H * 0.23}px "Arial Black", Arial, sans-serif`, '#a5342a', W * 0.52)) })
  lay(...L, [350, 470, 2280, 2384], pane, 0.03, (W, H) => {
    // each letter where the photo has it: its middle and its width in photo pixels, its lean in degrees. LOBBY stands in an arch, and all of it has a red side to the left and below
    for (const [t, px, py, wide, lean] of [['L', 374, 2321, 21, -12], ['O', 390, 2313, 20, -6], ['B', 410, 2311, 19, 0], ['B', 431, 2313, 20, 4], ['Y', 451, 2318, 23, 10], ['B', 389, 2365, 21, 0], ['A', 411, 2364, 23, 0], ['R', 433, 2365, 22, 0]]) {
      g.save(); g.translate((px - 350) / 120 * W, (py - 2280) / 104 * H); g.rotate(lean * Math.PI / 180); g.font = `bold ${H * 0.43}px ${serif}`; const most = wide / 120 * W
      g.fillStyle = '#8b1f1c'; for (let i = 5; i > 0; i--) g.fillText(t, -i, i * 0.8, most); g.fillStyle = '#dcc4c0'; g.fillText(t, 0, 0, most); g.restore()
    }
  }, 298)          // on the photo's own, letter for letter; so large, they need no finer
  lay(...L, [1749, 1823, 2334, 2367], pane, 0.06, (W, H) => say('CAFE', W / 2, H / 2, `bold ${H * 0.82}px Arial, sans-serif`, '#b8b2a4', W * 0.9))          // on the photo's own, as is what stands low in the same window
  const booths = (W, H) => { say('Booths', W * 0.44, H * 0.2, `italic bold ${H * 0.28}px ${serif}`, '#c8574a', W * 0.78); say('and', W * 0.44, H * 0.5, `italic ${H * 0.2}px ${serif}`, '#d8d0c0', W); say('Tables', W * 0.44, H * 0.8, `italic bold ${H * 0.28}px ${serif}`, '#c8574a', W * 0.78) }
  lay(...L, [1842, 1891, 2396, 2438], pane, 0.03, (W, H) => { for (const [t, y, tall, wide] of [['24 Hour', 0.24, 0.28, 0.68], ['SERVICE', 0.46, 0.17, 0.58], ['Tables', 0.76, 0.32, 0.70]]) say(t, W * 0.5, H * y, `bold ${H * tall}px ${serif}`, '#b9b3c0', W * wide) })
  lay(rightF, onRight, [2284, 2342, 2338, 2372], pane, 0.06, (W, H) => say('CAFE', W / 2, H / 2, `bold ${H * 0.82}px Arial, sans-serif`, '#b8b2a4', W * 0.9)); lay(rightF, onRight, [2470, 2512, 2396, 2438], pane, 0.03, booths)
  { // the card in the varnished door's window
    const [a] = onRight(2664, 2300), [b] = onRight(2701, 2300), same = ([x, y]) => [x, y]
    lay(rightF, (px, py) => same([px, py]), [a + 0.17, b - 0.2, 1.58, 1.22], 0.0165, 0.02, (W, H) => { say('ROOMS', W / 2, H * 0.24, `bold ${H * 0.2}px ${serif}`, '#7d2a20', W * 0.86); say('BY DAY OR WEEK', W / 2, H * 0.47, `bold ${H * 0.085}px Arial, sans-serif`, '#2b2622', W * 0.86); g.fillStyle = '#2b2622'; g.fillRect(W * 0.2, H * 0.58, W * 0.6, 1.5); say('inquire at', W / 2, H * 0.69, `italic ${H * 0.1}px ${serif}`, '#2b2622', W * 0.8); say('the Moose', W / 2, H * 0.83, `italic bold ${H * 0.13}px ${serif}`, '#2b2622', W * 0.86) })
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const m = new THREE.Mesh(s, wearPhoto(new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0.08, 'INK')); m.receiveShadow = true; m.userData.keep = true; scene.add(m)
}
