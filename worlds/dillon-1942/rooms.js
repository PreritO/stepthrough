// What is to be seen through the shop windows. Four shops and sixteen things to put in a window are built once, while the page loads, out
// of simple solid shapes, lit from the street, and photographed onto two sheets: a back wall and what stands in the middle of the
// room for each shop, and the goods. The glass then looks at them where they would be: goods a foot behind the pane, counters
// two metres in, the back wall further still, so that they shift against one another as one walks by.
import * as THREE from 'three'

const WIDE = 5.2, HIGH = 2.6, THING = 0.64          // metres: one picture of a room, and one of goods
export const rooms = { interior: { value: null }, goods: { value: null } }
let luck = 23; const chance = () => { luck = (luck * 16807) % 2147483647; return luck / 2147483647 }, pick = list => list[Math.floor(chance() * list.length)]
const C = hex => new THREE.Color(hex)

// ---- printed things: labels of tins and packets, cards, a menu, a calendar. Drawn on a canvas that is thrown away again
const labels = () => {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), say = (t, x, y, font, fill, most) => { g.font = font; g.fillStyle = fill; g.fillText(t, x, y, most) }
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle'
  const kinds = [['#8f2a1c', '#e9dcb8', 'PEACHES'], ['#2c4a33', '#e2d3a2', 'COFFEE'], ['#d6c79c', '#7c241b', 'CORN'], ['#1f3557', '#e6dfc9', 'SALMON'], ['#c9a13a', '#3a2016', 'SOAP'], ['#b9b29c', '#28405e', 'OATS'], ['#7a3a20', '#e8d9b0', 'COCOA'], ['#d9d4c4', '#a02d22', 'STARCH'],
    ['#4d2b46', '#e0cfa4', 'PLUMS'], ['#285a5c', '#e4dcc0', 'TEA'], ['#c2571f', '#f0e2bd', 'YAMS'], ['#e0d9bd', '#2f5136', 'PEAS'], ['#9c8a5e', '#2a1c14', 'TOBACCO'], ['#ddd6c6', '#1f2c4a', 'SALT'], ['#7d1f22', '#d8b45c', 'TOMATOES'], ['#cdbb8a', '#54301c', 'BISCUITS']]
  kinds.forEach(([ground, ink, word], i) => {
    g.save(); g.translate(i % 8 * 128, Math.floor(i / 8) * 128); g.fillStyle = ground; g.fillRect(0, 0, 128, 128); g.fillStyle = ink; g.globalAlpha = 0.85
    if (i % 4 === 0) { g.beginPath(); g.ellipse(64, 78, 34, 26, 0, 0, 7); g.fill() } else if (i % 4 === 1) { g.fillRect(0, 50, 128, 40) } else if (i % 4 === 2) { g.fillRect(0, 8, 128, 6); g.fillRect(0, 114, 128, 6); g.beginPath(); g.arc(64, 80, 22, 0, 7); g.fill() } else { g.beginPath(); g.moveTo(0, 128); g.lineTo(128, 60); g.lineTo(128, 128); g.fill() }
    g.globalAlpha = 1; say(word, 64, i % 4 === 1 ? 70 : 30, 'bold 27px "Avenir Next Condensed", Futura, sans-serif', i % 4 === 1 ? ground : ink, 112); g.restore()
  })
  // a black menu board with white letters pushed into it, and prices
  g.fillStyle = '#17181a'; g.fillRect(0, 256, 512, 256); say('TODAY', 256, 280, 'bold 30px Futura, sans-serif', '#d9d5c8', 300); g.font = 'bold 19px Futura, sans-serif'
  ;[['HAM & EGGS', '40'], ['HOT BEEF SANDWICH', '30'], ['CHILI', '15'], ['SOUP', '10'], ['STEAK, POTATOES', '65'], ['PIE', '10'], ['COFFEE', '5'], ['MILK', '5'], ['DOUGHNUTS', '10'], ['HAMBURGER', '15'], ['TOAST', '10'], ['ICE CREAM', '10'], ['ROOT BEER', '5'], ['CHEESE', '15']].forEach(([a, b], i) => { const x = i < 7 ? 24 : 276, y = 318 + i % 7 * 27; g.fillStyle = '#cfcbbd'; g.textAlign = 'left'; g.fillText(a, x, y, 170); g.textAlign = 'right'; g.fillText(b, x + 214, y) }); g.textAlign = 'center'
  { const s = g.createLinearGradient(0, 256, 0, 400); s.addColorStop(0, '#8fa3b8'); s.addColorStop(0.55, '#d8c9a4'); s.addColorStop(1, '#5a6a44'); g.fillStyle = s; g.fillRect(512, 256, 256, 150); g.fillStyle = '#4a5160'; g.beginPath(); g.moveTo(512, 360); g.lineTo(590, 300); g.lineTo(640, 345); g.lineTo(700, 290); g.lineTo(768, 350); g.lineTo(768, 380); g.lineTo(512, 380); g.fill(); g.fillStyle = '#e8e2d2'; g.fillRect(512, 406, 256, 106); say('AUGUST', 640, 422, 'bold 22px Georgia', '#a02d22', 200); for (let i = 0; i < 31; i++) say(String(i + 1), 540 + (i + 6) % 7 * 33, 444 + Math.floor((i + 6) / 7) * 13, '12px Georgia', '#26221e', 30) }
  g.fillStyle = '#c9bd9e'; g.fillRect(768, 256, 256, 256); g.fillStyle = '#6b5a42'; g.beginPath(); g.ellipse(896, 360, 52, 66, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(896, 500, 100, 84, 0, 0, 7); g.fill()
  // hand-lettered cards
  const card = (i, ground, rows) => { const x = i % 4 * 256, y = 512 + Math.floor(i / 4) * 256; g.fillStyle = ground; g.fillRect(x, y, 256, 256); for (const [t, down, size, ink, script] of rows) { g.save(); g.translate(x + 128, y + down); g.rotate((chance() - 0.5) * 0.05); say(t, 0, 0, `${script ? 'italic bold' : 'bold'} ${size}px ${script ? '"Snell Roundhand", "Brush Script MT", cursive' : 'Futura, "Trebuchet MS", sans-serif'}`, ink, 226); g.restore() } for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(90,60,30,${chance() * 0.08})`; g.beginPath(); g.arc(x + chance() * 256, y + chance() * 256, chance() * 26, 0, 7); g.fill() } }
  card(0, '#e6dcc2', [['Hot', 52, 62, '#8f241b', 1], ['LUNCH', 122, 66, '#1f2430'], ['35¢', 200, 74, '#8f241b']]); card(1, '#ddd6c4', [['BACK AT', 82, 50, '#22262e'], ['1', 168, 104, '#22262e']])
  card(2, '#eadfc6', [['Fresh', 56, 60, '#2c4a33', 1], ['PIES', 128, 84, '#7c241b'], ['today', 206, 56, '#2c4a33', 1]]); card(3, '#e2dccd', [['SHOES', 66, 66, '#1f2c4a'], ['half-soled', 136, 46, '#1f2c4a', 1], ['while you wait', 196, 40, '#7c241b', 1]])
  card(4, '#d8cba4', [['Shirts', 80, 76, '#28405e', 1], ['98¢', 176, 96, '#8f241b']]); card(5, '#e4dfd2', [['BUY', 60, 62, '#a02d22'], ['WAR', 128, 62, '#1f3557'], ['BONDS', 198, 58, '#a02d22']])
  card(6, '#e6e0d0', [['Watches', 80, 60, '#3a2016', 1], ['REPAIRED', 160, 44, '#3a2016']]); card(7, '#d9d2be', [['Open', 78, 70, '#22262e', 1], ['TILL 6', 170, 70, '#22262e']])
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
const LABEL = i => [i % 8 / 8, 1 - (Math.floor(i / 8) + 1) / 8, (i % 8 + 1) / 8, 1 - Math.floor(i / 8) / 8], CARD = i => [i % 4 / 4, 0.25 - Math.floor(i / 4) * 0.25, (i % 4 + 1) / 4, 0.5 - Math.floor(i / 4) * 0.25], MENU = [0, 0.5, 0.5, 0.75], CALENDAR = [0.5, 0.5, 0.75, 0.75], PORTRAIT = [0.75, 0.5, 1, 0.75]

// ---- the bench they are built on: only faces that look at the street are made. x to the right, y up, z towards the street
const bench = (wide, high) => {
  const at = [], up = [], tint = [], uv = [], home = [], WHITE = C(0xffffff); let ox = 0, oy = 0, cell = [0, 0], dim = null
  const put = (p, n, c, t, shine) => { at.push(p[0] + ox, p[1] + oy, p[2]); up.push(n[0], n[1], n[2]); const d = dim ? dim(p[0], p[1], p[2]) : 1; tint.push(c.r * d, c.g * d, c.b * d, shine); uv.push(t ? t[0] : -1, t ? t[1] : -1); home.push(cell[0], cell[1]) }
  const quad = (ps, ns, c, ts, shine = 0) => { for (const i of [0, 1, 2, 0, 2, 3]) put(ps[i], ns.length > 1 ? ns[i] : ns[0], c, ts && ts[i], shine) }
  const b = {
    begin: (i, j) => { cell = [i, j]; ox = i * wide; oy = j * high }, dim: f => { dim = f ?? null }, quad,
    brick: (x0, x1, y0, y1, z0, z1, c, l, shine = 0) => {
      quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[0, 0, 1]], l ? WHITE : c, l && [[l[0], l[1]], [l[2], l[1]], [l[2], l[3]], [l[0], l[3]]], shine)
      quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[0, 1, 0]], c, null, shine)
    },
    // turned on a lathe: profile [radius, height] from the bottom up; the label goes round the length numbered `on`
    turned: (x, y, z, profile, c, { l, on = 0, shine = 0, sides = 12, flat = 1 } = {}) => {
      for (let i = 1; i < profile.length; i++) {
        const [r0, h0] = profile[i - 1], [r1, h1] = profile[i], long = Math.hypot(r1 - r0, h1 - h0) || 1, out = (h1 - h0) / long, rise = (r0 - r1) / long, own = l && i - 1 === on
        for (let k = 0; k < sides; k++) {
          const p = (k / sides - 0.5) * Math.PI, q = ((k + 1) / sides - 0.5) * Math.PI, v = (a, r, h) => [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r * flat], n = a => [Math.sin(a) * out, rise, Math.cos(a) * out], u = a => l[0] + (l[2] - l[0]) * (a / Math.PI + 0.5)
          quad([v(p, r0, h0), v(q, r0, h0), v(q, r1, h1), v(p, r1, h1)], [n(p), n(q), n(q), n(p)], own ? WHITE : c, own && [[u(p), l[1]], [u(q), l[1]], [u(q), l[3]], [u(p), l[3]]], shine)
        }
      }
    },
    lump: (x, y, z, rx, ry, rz, c, shine = 0, n = 8) => {
      const v = (i, j) => { const a = (i / n - 0.5) * Math.PI, e = (j / n - 0.5) * Math.PI; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)] }, p = s => [x + s[0] * rx, y + s[1] * ry, z + s[2] * rz], m = s => { const q = [s[0] / rx, s[1] / ry, s[2] / rz], l = Math.hypot(...q) || 1; return q.map(t => t / l) }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const s = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)]; quad(s.map(p), s.map(m), c, null, shine) }
    },
    rod: (p, q, r, c, shine = 0.5) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, a = -(q[1] - p[1]) / l * r, e = (q[0] - p[0]) / l * r; quad([[p[0] - a, p[1] - e, p[2]], [p[0] + a, p[1] + e, p[2]], [q[0] + a, q[1] + e, q[2]], [q[0] - a, q[1] - e, q[2]]], [[-0.7, 0, 0.7], [0.7, 0, 0.7], [0.7, 0, 0.7], [-0.7, 0, 0.7]], c, null, shine) },
    mesh: () => { const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', at, 3], ['normal', up, 3], ['tint', tint, 4], ['uv', uv, 2], ['home', home, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); return g }
  }
  return b
}

const WOOD = C(0x5b3820), DARK = C(0x2c1a12), PALE = C(0xb9a888), STEEL = C(0xb9bcc0), BRASS = C(0xb08a3e), MARBLE = C(0xd6d2c6), GLASSY = C(0x9fb0b0)
const tin = (b, x, y, z, r, h, l) => b.turned(x, y, z, [[r * 0.97, 0], [r * 0.97, h], [r, h], [r, h + 0.004], [r * 0.9, h + 0.004], [0, h + 0.003]], STEEL, { l: LABEL(l), shine: 0.5, sides: 10 })
const bottle = (b, x, y, z, k, c, l) => b.turned(x, y, z, [[0.036 * k, 0], [0.037 * k, 0.05 * k], [0.037 * k, 0.13 * k], [0.036 * k, 0.17 * k], [0.013 * k, 0.225 * k], [0.013 * k, 0.28 * k], [0, 0.283 * k]], c, { l: l === undefined ? null : LABEL(l), on: 1, shine: 1, sides: 8 })
const stool = (b, x, z, c) => { b.turned(x, 0, z, [[0.15, 0], [0.14, 0.02], [0.03, 0.05], [0.028, 0.62], [0.06, 0.66]], STEEL, { shine: 1, sides: 10 }); b.turned(x, 0.66, z, [[0.17, 0], [0.18, 0.02], [0.18, 0.05]], STEEL, { shine: 1, sides: 12 }); b.turned(x, 0.71, z, [[0.18, 0], [0.175, 0.035], [0.12, 0.055], [0, 0.06]], c, { shine: 0.5, sides: 12 }) }
const hat = (b, x, y, z, k, c, band) => { b.turned(x, y, z, [[0.105 * k, -0.004], [0.150 * k, 0.004], [0.156 * k, 0.012], [0.088 * k, 0.016]], c, { sides: 16 }); b.turned(x, y + 0.016, z, [[0.088 * k, 0], [0.086 * k, 0.028]], band, { sides: 14 }); b.turned(x, y + 0.044, z, [[0.085 * k, 0], [0.080 * k, 0.05 * k], [0.060 * k, 0.078 * k], [0.02 * k, 0.070 * k], [0, 0.066 * k]], c, { sides: 14 }) }
const lampAt = (b, x, z, c = C(0xfff0cf)) => { b.rod([x, 2.42, z], [x, 2.6, z], 0.008, BRASS); b.turned(x, 2.14, z, [[0, 0], [0.09, 0.02], [0.14, 0.09], [0.13, 0.17], [0.06, 0.24], [0.05, 0.28]], c, { sides: 12 }) }
// a wall with skirting, dado and picture rail
const wall = (b, up, low, dado = 0.95) => { b.dim((x, y) => 0.70 + 0.32 * y / HIGH); b.brick(0, WIDE, dado, HIGH, -0.2, 0, up); b.brick(0, WIDE, 0, dado, -0.2, 0, low); b.dim(); b.brick(0, WIDE, dado - 0.03, dado + 0.03, 0, 0.03, low.clone().multiplyScalar(1.3)); b.brick(0, WIDE, 0, 0.14, 0, 0.02, low.clone().multiplyScalar(0.6)) }
// a case of shelves; fill(x0, x1, y, high, z) stocks one of them. Each shelf keeps the light off the one under it
const shelves = (b, x0, x1, y0, y1, n, wood, fill) => {
  const h = (y1 - y0) / n, bay = (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 1.05))
  for (let i = 0; i < n; i++) { const y = y0 + h * i; b.dim((x, v) => 0.95 - 0.68 * Math.min(1, Math.max(0, (v - y) / h)) ** 1.6); b.brick(x0, x1, y, y + h, 0, 0.02, wood.clone().multiplyScalar(0.55)); fill(x0 + 0.04, x1 - 0.04, y + 0.022, h - 0.05, 0.2); b.dim(); b.brick(x0, x1, y, y + 0.022, 0, 0.32, wood.clone().multiplyScalar(1.15)) }
  for (let x = x0; x < x1 + 0.01; x += bay) b.brick(x - 0.016, x + 0.016, y0, y1, 0, 0.33, wood); b.brick(x0 - 0.03, x1 + 0.03, y1, y1 + 0.06, 0, 0.36, wood.clone().multiplyScalar(1.2))
}
const stock = b => (x0, x1, y, high, z) => {          // runs of one thing after another, as a grocer sets them out
  let x = x0; while (x < x1 - 0.12) {
    const l = Math.floor(chance() * 16), kind = chance(), n = 2 + Math.floor(chance() * 5), full = chance()
    if (kind < 0.12) { x += 0.12 + chance() * 0.2; continue }
    for (let i = 0; i < n && x < x1 - 0.10; i++) {
      if (kind < 0.55) { const r = kind < 0.35 ? 0.042 : 0.055, h = kind < 0.35 ? 0.11 : 0.135; for (let k = 0; k < Math.min(full < 0.3 ? 1 : 3, Math.floor(high / (h + 0.005))); k++) if (!(i === n - 1 && k === 2)) tin(b, x + r, y + k * (h + 0.004), z - 0.02 * (i % 2), r, h, l); x += r * 2.06 }
      else if (kind < 0.85) { const w = 0.10 + (l % 3) * 0.03, h = Math.min(high - 0.02, 0.19 + (l % 4) * 0.025); b.brick(x, x + w - 0.004, y, y + h, 0, z + 0.05 + 0.01 * (i % 2), C(0x8c7b5c), LABEL(l)); x += w }
      else { bottle(b, x + 0.04, y, z, Math.min(1.1, high / 0.29), C([0x4a2410, 0x24402a, 0x8ea39c, 0x6a4a1c][l % 4]), l); x += 0.085 }
    }
    x += 0.01 + chance() * 0.03
  }
}

// ---- four shops: the back wall of each, then what stands before it
const furnish = b => {
  // 0: a lunch counter
  b.begin(0, 0); wall(b, C(0xa9a37f), C(0x5f2f24)); b.brick(0.45, 3.95, 0, 0.92, 0, 0.4, WOOD); b.brick(0.4, 4.0, 0.92, 0.96, 0, 0.44, MARBLE, null, 0.3); for (let i = 0; i < 7; i++) b.brick(0.52 + i * 0.49, 0.93 + i * 0.49, 0.14, 0.8, 0.4, 0.415, C(0x714628))
  { // the glass behind the counter, with the shop's own window bright in it
    b.brick(1.22, 3.18, 1.08, 2.24, 0, 0.05, DARK); b.dim((x, y) => 0.5 + 0.6 * (y - 1.1)); b.brick(1.3, 3.1, 1.15, 2.17, 0.05, 0.052, C(0x4c5450)); b.dim(); for (const x of [1.42, 2.02]) { b.dim((_, y) => 0.65 + 0.35 * (y - 1.25)); b.brick(x, x + 0.52, 1.24, 1.98, 0.052, 0.054, C(0xb9c0bd)); b.dim() } b.lump(2.75, 1.42, 0.054, 0.16, 0.3, 0.001, C(0x231d1a)); b.lump(2.75, 1.78, 0.054, 0.075, 0.1, 0.001, C(0x6a4a38)) }
  shelves(b, 0.5, 1.14, 1.12, 2.02, 3, WOOD, (x0, x1, y, h, z) => { for (let x = x0 + 0.05; x < x1; x += 0.066 + chance() * 0.03) if (chance() > 0.3) b.turned(x, y, z - chance() * 0.08, [[0.026, 0], [0.032, 0.11], [0.028, 0.11]], GLASSY, { shine: 1, sides: 6 }) })
  // cups in piles, as high as they were washed, and a gap where the ones in use come from
  shelves(b, 3.26, 3.9, 1.12, 2.02, 3, WOOD, (x0, x1, y, h, z) => { for (let x = x0 + 0.06; x < x1; x += 0.105 + chance() * 0.03) for (let k = Math.floor(chance() * 3.6) - 1; k >= 0; k--) b.turned(x + chance() * 0.012, y + k * 0.045, z, [[0.03, 0], [0.045, 0.02], [0.05, 0.07], [0.046, 0.07]], MARBLE, { shine: 0.6, sides: 8 }) })
  for (const x of [0.75, 1.12]) { b.turned(x, 0.96, 0.24, [[0.12, 0], [0.13, 0.03], [0.13, 0.40], [0.10, 0.47], [0.03, 0.50], [0.02, 0.55], [0, 0.56]], STEEL, { shine: 1, sides: 14 }); b.rod([x, 1.02, 0.4], [x, 1.1, 0.4], 0.012, BRASS) } for (let i = 0; i < 7; i++) bottle(b, 2.3 + i * 0.1, 0.96, 0.26, 0.9, C([0x4a2410, 0x7d1f16, 0x24402a][i % 3]), (i * 5) % 16)
  b.brick(4.2, 5.0, 0, 2.05, 0, 0.05, C(0x3b4c3e)); b.brick(4.13, 4.2, 0, 2.12, 0, 0.08, C(0x5f2f24)); b.brick(5.0, 5.07, 0, 2.12, 0, 0.08, C(0x5f2f24)); b.lump(4.6, 1.5, 0.05, 0.13, 0.13, 0.01, C(0xffd89a)); b.brick(4.2, 5.0, 0.1, 0.35, 0.05, 0.055, BRASS); b.brick(4.05, 5.1, 2.14, 2.56, 0, 0.03, DARK, MENU); b.brick(0.08, 0.36, 1.35, 1.8, 0, 0.01, PALE, CALENDAR)
  b.begin(0, 2); b.dim((x, y) => 0.45 + 0.6 * Math.min(1, y)); b.brick(0.2, 4.5, 0, 0.94, -0.6, 0, C(0x6d2a20)); for (let x = 0.24; x < 4.46; x += 0.105) b.brick(x, x + 0.092, 0.16, 0.84, 0, 0.012, C(0x7f3425)); b.brick(0.2, 4.5, 0, 0.13, 0, 0.02, DARK); b.dim(); b.brick(0.14, 4.56, 0.94, 0.985, -0.62, 0.07, MARBLE, null, 0.4); b.brick(0.2, 4.5, 0.2, 0.225, 0.02, 0.16, BRASS, null, 1)
  // (five stools where there were seven in a row like soldiers; what stands on the counter has been pushed about; a paper somebody left, plates, a broom)
  for (const [x, z, c] of [[0.52, 0.30, 0x8a241a], [1.17, 0.36, 0x7a1d16], [1.70, 0.31, 0x8a241a], [2.94, 0.41, 0x84261c], [3.49, 0.30, 0x7a1d16]]) stool(b, x, z, C(c))
  for (const [x, far, what] of [[0.71, -0.21, 7], [2.13, -0.11, 5], [3.62, -0.26, 6]]) { if (what & 1) b.brick(x, x + 0.09, 0.985, 1.11, far - 0.05, far + 0.05, STEEL, null, 1); if (what & 2) b.turned(x + 0.16, 0.985, far + 0.05, [[0.035, 0], [0.038, 0.09], [0.03, 0.12], [0.028, 0.14], [0, 0.15]], C(0xd9d6cc), { shine: 0.8, sides: 8 }); if (what & 4) bottle(b, x + 0.29 - 0.07 * (what & 1), 0.985, far, 0.62, C(0x8a1a10), 14) }
  b.quad([[1.32, 0.99, -0.08], [1.71, 0.99, -0.16], [1.66, 0.99, -0.42], [1.27, 0.99, -0.34]], [[0, 1, 0]], C(0xcfc8b4)); for (let k = 0; k < 6; k++) b.turned(4.16 + 0.006 * (k % 2), 0.985 + k * 0.014, -0.3, [[0.05, 0], [0.105, 0.010], [0.105, 0.013]], MARBLE, { shine: 0.5, sides: 14 }); b.rod([4.86, 0, 0.1], [4.98, 1.42, -0.2], 0.014, C(0x8a6a42), 0); b.lump(4.86, 0.11, 0.1, 0.10, 0.13, 0.04, C(0x9a7a42))
  b.turned(2.85, 0.985, -0.3, [[0.08, 0], [0.02, 0.02], [0.02, 0.1], [0.15, 0.115], [0.15, 0.125]], GLASSY, { shine: 1 }); b.turned(2.85, 1.11, -0.3, [[0.12, 0], [0.12, 0.07], [0, 0.075]], C(0x7a4a22)); for (const x of [0.9, 2.5, 4.1]) lampAt(b, x, -0.2)
  // 1: a grocer's
  b.begin(1, 0); wall(b, C(0x9a9176), C(0x4b3a28), 0.4); shelves(b, 0.05, 4.05, 0.42, 2.34, 5, C(0x6b5236), stock(b)); b.brick(4.3, 5.02, 0.9, 1.9, 0, 0.03, C(0xe9edf0)); for (const [x0, x1, y0, y1] of [[4.24, 5.08, 0.84, 0.9], [4.24, 5.08, 1.9, 1.98], [4.24, 4.3, 0.84, 1.98], [5.02, 5.08, 0.84, 1.98], [4.64, 4.68, 0.9, 1.9], [4.3, 5.02, 1.38, 1.42]]) b.brick(x0, x1, y0, y1, 0.03, 0.07, C(0x6b5236)); for (let i = 0; i < 6; i++) b.lump(0.4 + i * 0.6, 2.5, 0.2, 0.2, 0.09, 0.1, C([0x8b7a55, 0x7a6a48][i % 2]))
  b.begin(1, 2); b.dim((x, y) => 0.45 + 0.6 * Math.min(1, y)); b.brick(0.1, 3.4, 0, 0.9, -0.6, 0, C(0x4c3420)); for (let i = 0; i < 3; i++) { b.brick(0.2 + i * 1.08, 1.18 + i * 1.08, 0.3, 0.82, 0, 0.01, C(0x241812)); for (let k = 0; k < 7; k++) for (const y of [0.34, 0.58]) b.brick(0.24 + i * 1.08 + k * 0.13, 0.35 + i * 1.08 + k * 0.13, y, y + 0.1 + 0.05 * ((k * 7 + i) % 3) / 2, 0.01, 0.012, PALE, LABEL((k * 5 + i * 3) % 16)) } b.dim(); b.brick(0.04, 3.46, 0.9, 0.94, -0.62, 0.05, C(0x8a6a42), null, 0.3)
  { // scales, till, jars of sweets, a roll of paper
    b.turned(0.55, 0.94, -0.3, [[0.12, 0], [0.1, 0.04], [0.05, 0.08], [0.05, 0.16]], C(0xb8b4a6), { shine: 0.6 }); b.lump(0.55, 1.26, -0.28, 0.15, 0.16, 0.04, C(0xd8d4c6), 0.4); b.lump(0.55, 1.26, -0.24, 0.115, 0.125, 0.02, C(0xf0ece0)); b.rod([0.55, 1.26, -0.2], [0.61, 1.35, -0.2], 0.006, C(0x8f241b), 0); b.turned(0.55, 1.42, -0.3, [[0.02, 0], [0.16, 0.03], [0.17, 0.05]], STEEL, { shine: 1 })
    b.brick(1.2, 1.66, 0.94, 1.14, -0.5, -0.1, BRASS, null, 0.6); b.brick(1.24, 1.62, 1.14, 1.42, -0.5, -0.28, C(0x8a6a2c), null, 0.8); b.brick(1.3, 1.56, 1.42, 1.52, -0.45, -0.32, C(0x2a1c10)); for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) b.lump(1.27 + i * 0.065, 1.18 + k * 0.06, -0.26 + 0.02 * (2 - k), 0.018, 0.018, 0.01, C(0xe6e0d0), 0, 4)
    for (let i = 0; i < 4; i++) { const x = 2.05 + i * 0.27; b.turned(x, 0.94, -0.28, [[0.1, 0], [0.11, 0.05], [0.11, 0.2], [0.08, 0.26]], C([0xa83a2a, 0xc9a13a, 0x5a7a4a, 0xb06a80][i]), { shine: 1 }); b.turned(x, 1.2, -0.28, [[0.085, 0], [0.085, 0.03], [0.02, 0.05], [0.02, 0.07], [0, 0.075]], STEEL, { shine: 1 }) } }
  b.turned(4.0, 0, -0.1, [[0.24, 0], [0.29, 0.2], [0.30, 0.38], [0.29, 0.56], [0.25, 0.76]], C(0x6a4a2c), { sides: 14 }); for (const y of [0.12, 0.28, 0.52, 0.66]) b.turned(4.0, y, -0.1, [[0.295, 0], [0.297, 0.03]], C(0x2a2622)); b.lump(4.0, 0.77, -0.1, 0.24, 0.07, 0.2, C(0x9a3a22)); for (const [x, y, k] of [[4.62, 0.26, 1], [4.86, 0.22, 0.9], [4.7, 0.66, 0.85]]) b.lump(x, y, 0, 0.23 * k, 0.27 * k, 0.16, C(0xa08a62)); for (const x of [1.2, 3.6]) lampAt(b, x, -0.2)
  // 2: clothes and shoes
  b.begin(0, 1); wall(b, C(0x9c8f78), C(0x5b4632)); shelves(b, 0.08, 2.6, 0.5, 2.3, 7, C(0x7c6a50), (x0, x1, y, h, z) => { for (let x = x0; x < x1 - 0.16; x += 0.176) if (chance() > 0.08) { const c = C(pick([0xb9ad92, 0xa3906c, 0xc9c0ab, 0x8d5a40, 0xb9ad92])); b.brick(x, x + 0.168, y, y + h * 0.78, 0, z + 0.1 + chance() * 0.03, c); b.brick(x + 0.05, x + 0.12, y + h * 0.22, y + h * 0.52, z + 0.13, z + 0.131, C(0xe6e0cf)) } })
  b.brick(2.8, 3.42, 0.3, 2.15, 0, 0.05, C(0x4a2f1c)); b.dim((x, y) => 0.4 + 0.5 * (y - 0.3)); b.brick(2.87, 3.35, 0.37, 2.08, 0.05, 0.052, C(0x98a09e)); b.dim(); b.brick(2.95, 3.12, 1.0, 1.8, 0.052, 0.053, C(0xd4d8d6)); b.rod([3.6, 1.86, 0.3], [5.12, 1.86, 0.3], 0.015, BRASS)
  for (let i = 0; i < 13; i++) { const x = 3.68 + i * 0.112, c = C(pick([0x2b2f3a, 0x4a3a2c, 0x5a5a56, 0x6a2a24, 0x34423a, 0x8a7f6a, 0x20222a])), low = 0.55 + chance() * 0.4; b.turned(x, low, 0.3, [[0.075, 0], [0.06, 0.6], [0.065, 1.80 - low - 0.14], [0.02, 1.84 - low]], c, { sides: 7 }) } b.brick(3.0, 3.25, 2.25, 2.5, 0, 0.02, PALE, PORTRAIT)
  b.begin(0, 3); b.dim((x, y) => 0.5 + 0.6 * Math.min(1, y)); b.brick(0.9, 3.0, 0.72, 0.78, -0.7, 0.05, C(0x7a5836), null, 0.3); b.brick(0.95, 2.95, 0.58, 0.72, -0.1, 0, C(0x6a4a2c)); for (const x of [0.96, 2.86]) b.brick(x, x + 0.08, 0, 0.72, -0.08, 0, C(0x5a3c22)); b.dim(); for (let i = 0; i < 6; i++) for (let k = 0; k < 3 + (i * 5) % 4; k++) b.brick(1.02 + i * 0.32, 1.27 + i * 0.32 + (k % 2) * 0.01, 0.78 + k * 0.04, 0.815 + k * 0.04, -0.5, -0.05 - (k % 2) * 0.01, C([0xc9c2b0, 0x5c7088, 0x8a3a30, 0xb09a6a, 0x54604c, 0xd6d0c2][(i + k) % 6]))
  for (const [x, c, d] of [[0.45, 0x2c3a52, 0], [3.75, 0x7a2a28, 1], [4.55, 0x8a8470, 0]]) { b.turned(x, 0, 0, [[0.17, 0], [0.16, 0.03], [0.018, 0.06], [0.018, 0.75]], DARK, { sides: 10 }); b.turned(x, d ? 0.42 : 0.72, 0, d ? [[0.27, 0], [0.2, 0.35], [0.115, 0.58], [0.165, 0.80], [0.15, 0.95], [0.05, 1.0]] : [[0.18, 0], [0.165, 0.22], [0.19, 0.48], [0.18, 0.62], [0.055, 0.70]], C(c), { sides: 14, flat: 0.7 }); b.turned(x, 1.42, 0, [[0.05, 0], [0.045, 0.07], [0.05, 0.08], [0, 0.1]], C(0x8a7452)) } for (const x of [1.6, 4.1]) lampAt(b, x, -0.2)
  // 3: a barber's, or an office much like one
  b.begin(1, 1); wall(b, C(0x93a08f), C(0xb0ab98), 1.05); for (let x = 0; x < WIDE; x += 0.13) { b.brick(x, x + 0.008, 0.14, 1.02, 0, 0.004, C(0x77725f)) } for (const x of [0.5, 2.05]) { b.brick(x - 0.06, x + 1.16, 1.08, 2.16, 0, 0.05, C(0x3d2415)); b.dim((_, y) => 0.45 + 0.6 * (y - 1.1)); b.brick(x, x + 1.1, 1.14, 2.1, 0.05, 0.052, C(0x7c8684)); b.brick(x + 0.12, x + 0.55, 1.3, 1.9, 0.052, 0.054, C(0xdfe3e1)); b.dim(); b.brick(x - 0.08, x + 1.18, 0.98, 1.02, 0, 0.26, MARBLE, null, 0.4); for (let i = 0; i < 9; i++) bottle(b, x + 0.08 + i * 0.12, 1.02, 0.16, 0.55 + 0.1 * (i % 3), C([0x2f6a4a, 0x9a5a1c, 0x40608a, 0xb8b8ae, 0x8a2a20][i % 5])) }
  b.lump(3.62, 2.16, 0.03, 0.17, 0.17, 0.05, C(0x3d2415)); b.lump(3.62, 2.16, 0.07, 0.14, 0.14, 0.02, C(0xe8e2d0)); b.rod([3.62, 2.16, 0.1], [3.62, 2.26, 0.1], 0.006, DARK, 0); b.rod([3.62, 2.16, 0.1], [3.69, 2.13, 0.1], 0.006, DARK, 0); b.brick(3.45, 3.78, 1.35, 1.8, 0, 0.012, PALE, CALENDAR); b.brick(4.1, 4.9, 0, 2.08, 0, 0.04, C(0x4a3020)); b.brick(4.2, 4.8, 1.0, 1.95, 0.04, 0.045, C(0xf0f0ea)); b.brick(4.48, 4.52, 1.0, 1.95, 0.045, 0.05, C(0x4a3020)); b.brick(4.04, 4.1, 0, 2.15, 0, 0.07, C(0xb0ab98)); b.brick(4.9, 4.96, 0, 2.15, 0, 0.07, C(0xb0ab98))
  b.begin(1, 3); for (const x of [0.95, 2.35]) { // the chairs
    const L = C(0x6e2a1e), E = C(0xcfcabb); b.turned(x, 0, 0, [[0.26, 0], [0.25, 0.04], [0.09, 0.09], [0.07, 0.36], [0.12, 0.42]], E, { shine: 0.8 }); b.brick(x - 0.27, x + 0.27, 0.42, 0.50, -0.2, 0.18, E, null, 0.6); b.lump(x, 0.55, 0.05, 0.24, 0.07, 0.18, L, 0.5); b.brick(x - 0.225, x + 0.225, 0.58, 1.15, -0.2, -0.16, C(0x3a1610)); for (let i = -2; i < 3; i++) b.lump(x + i * 0.084, 0.87, -0.14, 0.047, 0.30, 0.05, L, 0.12, 10);          // leather sewn in upright pleats (in buttoned squares it looked like a traffic light)
 b.lump(x, 1.29, -0.16, 0.11, 0.055, 0.05, L, 0.5); b.brick(x - 0.02, x + 0.02, 1.14, 1.27, -0.2, -0.18, STEEL)
    for (const e of [-1, 1]) { b.brick(x + e * 0.29 - 0.03, x + e * 0.29 + 0.03, 0.70, 0.745, -0.2, 0.2, L, null, 0.4); b.brick(x + e * 0.29 - 0.02, x + e * 0.29 + 0.02, 0.46, 0.70, -0.1, 0.05, E, null, 0.6) } b.brick(x - 0.14, x + 0.14, 0.12, 0.17, 0.3, 0.42, STEEL, null, 1) }
  b.turned(3.7, 0, 0, [[0.2, 0], [0.05, 0.06], [0.022, 0.1], [0.022, 1.78], [0, 1.82]], DARK, { sides: 8 }); for (const e of [-1, 1]) b.rod([3.7, 1.66, 0], [3.7 + e * 0.16, 1.78, 0.05], 0.012, DARK, 0); hat(b, 3.86, 1.74, 0.06, 0.9, C(0x6a6258), C(0x1f1c1a)); b.turned(3.58, 0.92, 0.05, [[0.12, 0], [0.11, 0.45], [0.09, 0.72], [0.02, 0.80]], C(0x3a3a42), { sides: 8, flat: 0.6 })
  for (const x of [4.3, 4.85]) { b.brick(x - 0.2, x + 0.2, 0.43, 0.47, -0.2, 0.2, C(0x7a5030)); for (const e of [-0.19, 0.16]) { b.brick(x + e, x + e + 0.03, 0, 0.43, 0.15, 0.18, C(0x5a3820)); b.brick(x + e, x + e + 0.03, 0.47, 0.95, -0.2, -0.17, C(0x5a3820)) } for (let i = 0; i < 3; i++) b.brick(x - 0.18, x + 0.18, 0.6 + i * 0.13, 0.66 + i * 0.13, -0.2, -0.17, C(0x6a4428)) } lampAt(b, 1.7, -0.2)
}

// ---- sixteen things to stand in a window, each in a square of 64 cm
const MIDDLE = THING / 2
const goods = b => {
  let i = 0; const next = () => { b.begin(i % 4, Math.floor(i / 4)); i++ }
  const heap = (rows, r, h, l) => { for (let k = 0; k < rows; k++) for (let j = 0; j < rows - k; j++) tin(b, MIDDLE + (j - (rows - k - 1) / 2) * r * 2.06 + (chance() - 0.5) * 0.003, k * (h + 0.004), 0.02 * (rows - k), r, h, l) }
  const easel = (c, w, h) => { const y = 0.07; for (const e of [-1, 1]) b.rod([MIDDLE + e * w * 0.36, 0, 0.05], [MIDDLE + e * w * 0.2, y + h * 0.9, 0], 0.007, WOOD, 0); b.brick(MIDDLE - w / 2 + 0.006, MIDDLE + w / 2 + 0.006, y - 0.008, y + h - 0.006, 0, 0.05, C(0x3a3026)); b.brick(MIDDLE - w / 2, MIDDLE + w / 2, y, y + h, 0, 0.055, C(0xe6dcc2), CARD(c)) }
  next(); heap(4, 0.066, 0.118, 0)                                                 // 0, 1: tins built up
  next(); heap(3, 0.082, 0.152, 1)
  next(); for (const [x, h, c, band, k] of [[0.17, 0.36, 0x5c5a58, 0x1c1a1a, 1], [0.47, 0.25, 0xc9b27e, 0x2a1c16, 1.05], [0.30, 0.08, 0x5a4030, 0x2a1a12, 1]]) { b.turned(x, 0, h < 0.1 ? 0.12 : 0, [[0.05, 0], [0.045, 0.01], [0.008, 0.02], [0.008, h - 0.01], [0.05, h]], BRASS, { shine: 0.8, sides: 8 }); hat(b, x, h, h < 0.1 ? 0.12 : 0, k, C(c), C(band)) }
  next(); easel(0, 0.34, 0.34); next(); easel(1, 0.26, 0.26); next(); easel(2, 0.32, 0.32); next(); easel(4, 0.30, 0.30)
  next(); { // 7: shoes on two steps
    const shoe = (x, y, z, c, way) => { const s = C(c); b.brick(x - 0.13, x + 0.13, y, y + 0.012, z - 0.03, z + 0.045, DARK); b.brick(x - way * 0.13 - (way > 0 ? 0 : 0.055), x - way * 0.13 + (way > 0 ? 0.055 : 0), y - 0.002, y + 0.024, z - 0.03, z + 0.046, DARK); b.lump(x + way * 0.075, y + 0.035, z, 0.062, 0.032, 0.045, s, 0.22); b.lump(x - way * 0.07, y + 0.055, z, 0.066, 0.052, 0.042, s, 0.10); b.lump(x + way * 0.01, y + 0.052, z, 0.07, 0.038, 0.042, s, 0.06); b.lump(x - way * 0.07, y + 0.105, z, 0.052, 0.012, 0.030, C(0x1a1310)); for (let k = 0; k < 4; k++) b.rod([x + way * (0.0 + k * 0.014), y + 0.087 - k * 0.005, z + 0.05], [x + way * (0.016 + k * 0.014), y + 0.080 - k * 0.005, z + 0.052], 0.0025, C(0xcfc6b0), 0) }
    b.brick(0.05, 0.59, 0, 0.18, -0.1, 0, C(0x6a5a44)); shoe(0.19, 0.18, -0.04, 0x4a2412, 1); shoe(0.47, 0.18, -0.04, 0x17120f, 1); shoe(0.17, 0.004, 0.1, 0x17120f, -1); shoe(0.46, 0.004, 0.1, 0x7a4a26, -1); b.brick(0.29, 0.37, 0.18, 0.25, -0.02, 0.03, PALE, CARD(6)) }
  next(); for (let k = 0; k < 7; k++) bottle(b, 0.08 + k * 0.08, 0, k % 2 ? 0.05 : -0.03, 1.1 + 0.25 * ((k * 3) % 4) / 3, C([0x5a2c10, 0x24402a, 0xa9b6b0, 0x7a4a14, 0x1c2c4a, 0x5a2c10, 0x8a1a10][k]), [6, 12, 13, 8, 9, 6, 14][k])          // 8
  next(); for (const [x, y, l, w, h] of [[0.06, 0, 4, 0.17, 0.12], [0.235, 0, 4, 0.17, 0.12], [0.41, 0, 7, 0.17, 0.12], [0.10, 0.122, 4, 0.17, 0.12], [0.30, 0.122, 7, 0.17, 0.12], [0.19, 0.244, 4, 0.17, 0.12], [0.24, 0.366, 15, 0.12, 0.17]]) b.brick(x, x + w, y, y + h, 0, 0.1 - y * 0.1, C(0x9a8a62), LABEL(l))
  next(); { // 10: bolts of cloth, one opened over the others
    [[0.07, 0x7a2420, 0.46], [0.18, 0x24304a, 0.50], [0.30, 0xc9bfa4, 0.44], [0.42, 0x3f5a44, 0.52], [0.53, 0x9a7a3c, 0.47]].forEach(([x, c, h], k) => { b.turned(x, 0, -0.04 + 0.02 * (k % 2), [[0.055, 0], [0.057, h - 0.03], [0.05, h], [0.02, h + 0.002]], C(c), { sides: 10 }); for (let j = 0; j < 5; j++) b.lump(x + 0.022 * ((j * 7) % 5 - 2), h * (0.15 + j * 0.18), 0.02, 0.008, 0.008, 0.01, C(k % 2 ? 0xd8cfb8 : 0xb8a878), 0, 3) })
    for (let k = 0; k < 6; k++) b.turned(0.13 + k * 0.066, 0, 0.12, [[0.05, 0], [0.036, 0.07], [0.034, 0.17 + 0.05 * Math.sin(k)], [0.01, 0.2 + 0.05 * Math.sin(k)]], C(0x6a7f94), { sides: 6 }) }
  next(); { // 11: a geranium that somebody waters
    b.turned(MIDDLE, 0, 0, [[0.07, 0], [0.095, 0.13], [0.105, 0.13], [0.108, 0.165], [0.09, 0.165]], C(0x9c4a2a), { sides: 14 }); b.turned(MIDDLE, 0, 0, [[0.12, 0], [0.125, 0.015]], C(0x9c4a2a)); for (let k = 0; k < 150; k++) { const a = chance() * 6.28, e = chance(), r = 0.21 * Math.sqrt(chance()) * (1 - 0.4 * e), y = 0.17 + e * 0.30, g = 0.6 + 0.7 * e * chance(); b.lump(MIDDLE + Math.cos(a) * r, y, Math.sin(a) * r, 0.022 + chance() * 0.014, 0.013 + chance() * 0.014, 0.012, new THREE.Color(0.060 * g, 0.092 * g, 0.034 * g), 0, 4) }
    for (let k = 0; k < 6; k++) { const x = MIDDLE + (chance() - 0.5) * 0.34, y = 0.42 + chance() * 0.13; b.rod([MIDDLE + (x - MIDDLE) * 0.4, 0.28, 0.05], [x, y, 0.08], 0.003, C(0x4a5a2c), 0); for (let j = 0; j < 9; j++) b.lump(x + (chance() - 0.5) * 0.05, y + (chance() - 0.5) * 0.035, 0.1, 0.012, 0.011, 0.01, C(pick([0x9c2a20, 0x841c18, 0xa8463a])), 0, 4) } }
  next(); for (const [x, c1, c2] of [[0.12, 0xc03a2a, 0xe8d8c0], [0.32, 0xd8a83a, 0x9a4a1c], [0.52, 0x5a8a5a, 0xe0d4b4]]) { // 12: sweets in jars
    b.turned(x, 0, -0.03, [[0.085, 0], [0.092, 0.03], [0.092, 0.21], [0.06, 0.26]], C(0x5a4a38), { shine: 0 }); for (let y = 0.014; y < 0.2; y += 0.021) for (let k = -4; k <= 4; k++) { const o = k * 0.0205 + (Math.round(y / 0.021) % 2) * 0.01; if (Math.abs(o) < 0.084) b.lump(x + o, y, -0.03 + Math.sqrt(0.0074 - o * o * 0.95), 0.0115, 0.0115, 0.008, C(chance() < 0.6 ? c1 : c2), 0.3, 3) } b.turned(x, 0.26, -0.03, [[0.066, 0], [0.066, 0.03], [0.02, 0.05], [0.022, 0.075], [0, 0.08]], STEEL, { shine: 1 }); b.rod([x - 0.06, 0.02, 0.09], [x - 0.06, 0.2, 0.09], 0.005, C(0xe8ecec), 1) }
  next(); { // 13: a wireless
    b.brick(0.14, 0.50, 0, 0.30, -0.1, 0.06, C(0x5a3018), null, 0.25); b.lump(MIDDLE, 0.30, -0.02, 0.18, 0.18, 0.08, C(0x5a3018), 0.3, 12); b.lump(MIDDLE, 0.30, 0.0, 0.125, 0.125, 0.064, C(0x2a1a10), 0, 12); for (const e of [-0.07, 0, 0.07]) b.brick(MIDDLE + e - 0.007, MIDDLE + e + 0.007, 0.20, 0.42 - Math.abs(e) * 0.5, 0.06, 0.07, C(0x6a3c20)); b.brick(MIDDLE - 0.06, MIDDLE + 0.06, 0.10, 0.155, 0.06, 0.064, C(0xf0c878)); for (const e of [-0.12, 0, 0.12]) b.turned(MIDDLE + e, 0.045, 0.07, [[0.018, 0], [0.018, 0.02]], DARK, { shine: 0.8 }) }
  next(); { // 14: the lamp and the card the photo shows in the café's window
    b.turned(0.24, 0, 0, [[0.07, 0], [0.065, 0.02], [0.012, 0.04], [0.012, 0.28]], BRASS, { shine: 1 }); b.turned(0.24, 0.26, 0, [[0.15, 0], [0.13, 0.07], [0.09, 0.14], [0.05, 0.17], [0, 0.175]], C(0xd98a2c), { sides: 14 }); b.brick(0.32, 0.56, 0.01, 0.18, 0.1, 0.105, C(0xe6dcc2), CARD(7)) }
  next(); { // 15: a cat, asleep on its cushion
    b.lump(MIDDLE, 0.05, 0, 0.26, 0.055, 0.16, C(0x6a2a26), 0, 10); b.lump(MIDDLE + 0.02, 0.135, 0.02, 0.17, 0.082, 0.11, C(0x6a5a48), 0, 12); b.lump(MIDDLE - 0.14, 0.125, 0.08, 0.062, 0.052, 0.05, C(0x74634e), 0, 10); for (const e of [-1, 1]) b.quad([[MIDDLE - 0.14 + e * 0.034 - 0.018, 0.158, 0.09], [MIDDLE - 0.14 + e * 0.034 + 0.018, 0.158, 0.09], [MIDDLE - 0.14 + e * 0.042, 0.198, 0.08], [MIDDLE - 0.14 + e * 0.042, 0.198, 0.08]], [[0, 0.3, 0.95]], C(0x5a4a3a))
    for (let k = 0; k < 14; k++) b.lump(MIDDLE - 0.10 + k * 0.018, 0.072 + 0.006 * Math.sin(k), 0.125, 0.022, 0.018, 0.02, C(k % 3 ? 0x5a4a3a : 0x3a3028), 0, 5); for (let k = 0; k < 6; k++) b.lump(MIDDLE - 0.05 + k * 0.035, 0.19 - Math.abs(k - 2.5) * 0.007, 0.05, 0.007, 0.028, 0.05, C(0x3a3028), 0, 4); for (const e of [-1, 1]) b.rod([MIDDLE - 0.14 + e * 0.012, 0.128, 0.131], [MIDDLE - 0.14 + e * 0.03, 0.124, 0.131], 0.002, C(0x1a1410), 0) }
}

export const shelf = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { print: { value: null }, cell: { value: null }, all: { value: null }, lean: { value: 0 } },
  vertexShader: 'attribute vec4 tint; attribute vec2 home; uniform vec2 all; uniform float lean; varying vec3 n; varying vec2 w, t; varying vec4 c; varying vec2 h; void main() { n = normal; t = uv; c = tint; h = home; w = position.xy - vec2(0.0, lean * position.z); gl_Position = vec4(w / all * 2.0 - 1.0, -position.z * 0.5, 1.0); }',
  fragmentShader: `varying vec3 n; varying vec2 w, t; varying vec4 c; varying vec2 h; uniform sampler2D print; uniform vec2 cell;
    float dice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    void main() {
      if (any(notEqual(floor(w / cell), floor(h + 0.5)))) discard;
      vec3 m = normalize(n), k = c.rgb; if (t.x >= 0.0) k *= texture2D(print, t).rgb * 0.92;
      // daylight from the street, high and from the left of whoever looks in; what is polished shows the window itself
      float lit = 0.20 + 0.98 * pow(max(dot(m, vec3(-0.44, 0.46, 0.77)), 0.0), 1.5), glint = c.a * smoothstep(0.90, 0.985, dot(m, vec3(-0.44, 0.16, 0.884)));
      k = k * lit * (0.93 + 0.14 * dice(floor(w * 260.0))) + glint * vec3(0.62, 0.66, 0.70); gl_FragColor = vec4(sqrt(clamp(k, 0.0, 1.0)), 1.0);
    }`
})
// both sheets, taken from straight in front and a little above, so that the tops of things show
export function stockShops(renderer) {
  const kept = luck; luck = 897293415          // chances of its own, whenever it is done
  const print = labels(), eye = new THREE.Camera(), { autoClear } = renderer, was = new THREE.Color(), clear = renderer.getClearAlpha(); renderer.getClearColor(was)
  for (const [name, wide, high, columns, rows, fill, lean] of [['interior', WIDE, HIGH, 2, 4, furnish, 0.16], ['goods', THING, THING, 4, 4, goods, 0.22]]) {
    const b = bench(wide, high); fill(b); const g = b.mesh(), t = new THREE.WebGLRenderTarget(1024, 1024, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.texture.anisotropy = 4
    const m = new THREE.Mesh(g, shelf()), s = new THREE.Scene(); m.frustumCulled = false; s.add(m)
    Object.entries({ print, cell: new THREE.Vector2(wide, high), all: new THREE.Vector2(wide * columns, high * rows), lean }).forEach(([k, v]) => { m.material.uniforms[k].value = v })
    renderer.autoClear = true; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(t); renderer.render(s, eye); renderer.setRenderTarget(null); rooms[name].value = t.texture; g.dispose(); m.material.dispose()
  }
  renderer.setClearColor(was, clear); renderer.autoClear = autoClear; print.dispose(); luck = kept
}

// ---- one pane of a shop window. from, to: the walls of the room behind it; floor: its height; kind: which shop. hang: what hangs in it, a
// whole number and how much of it (1 blind, 2 half curtain, 3 drapes, 4 slatted blind); goods: up to three of the sixteen; back: how high the window is boarded off behind them
const SUITS = [[3, 5, 11, 14, 16, 15], [0, 1, 8, 9, 12, 3], [2, 7, 10, 6, 16, 11, 16], [8, 4, 11, 13, 16]], shown = []
export function showcase(parent, material, u0, u1, v0, v1, w, { from = u0 - 1.2, to = u1 + 1.2, floor = 0.12, kind = Math.floor(chance() * 4), hang, goods: things, back } = {}) {
  const g = new THREE.BufferGeometry(), W = u1 - u0, H = v1 - v0, all = list => new THREE.Float32BufferAttribute([...list, ...list, ...list, ...list], 4), room = Math.floor(Math.abs(from * 37.7 + to * 11.3)) % 100 + 0.02 + chance() * 0.96          // the shop's own number, and this pane's
  g.setAttribute('position', new THREE.Float32BufferAttribute([u0, v0, w, u1, v0, w, u1, v1, w, u0, v1, w], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('pane', new THREE.Float32BufferAttribute([0, 0, W, H, W, 0, W, H, W, H, W, H, 0, H, W, H], 4)); g.setAttribute('shop', all([u0 - from, to - from, v0 - floor, room]))
  const h = chance(); hang ??= h < 0.30 ? 1 + 0.12 + chance() * 0.42 : h < 0.44 ? 2 + 0.38 + chance() * 0.16 : h < 0.52 ? 3 + 0.3 + chance() * 0.3 : h < 0.60 ? 4 + 0.2 + chance() * 0.4 : 0
  const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true; mesh.userData.fill = { hang, things, back, W }; parent.add(mesh); keep(mesh, kind); return mesh
}
export function keep(mesh, kind) {          // set out a window as this kind of shop would
  const { hang, things, back, W } = mesh.userData.fill, many = W < 0.55 ? 0 : W < 1.0 ? 1 : W < 1.9 ? 2 : 3, list = things ? [...things] : []
  // never what stood in one of the last few windows, unless it is nothing
  if (!things && chance() > 0.16) for (let i = 0; i < many; i++) { let t = chance() < 0.85 ? pick(SUITS[kind].filter(s => s === 16 || !shown.includes(s))) ?? 16 : 16; list.push(t); if (t < 16) { shown.push(t); if (shown.length > 4) shown.shift() } }
  while (list.length < 3) list.push(16); const spread = many === 1 && !things ? [16, list[0], 16] : list
  const f = [kind, hang, spread[0] + 17 * spread[1] + 289 * spread[2], back ?? (kind === 2 && chance() < 0.4 ? 0.30 + chance() * 0.35 : 0)]; mesh.geometry.setAttribute('fill', new THREE.Float32BufferAttribute([...f, ...f, ...f, ...f], 4))
}

// ---- in the shader of the glass
export const ROOM_HEAD = `
  varying vec4 vPane, vShop, vFill; uniform sampler2D interior, goods;          // (time is declared in plate.js)
  // the sheets hold square roots, and what is cut out is already faded into nothing at its edges
  vec4 plain_(vec4 t) { return vec4(t.rgb * t.rgb / max(t.a, 0.02), t.a); }
  vec4 pictured(float which, vec2 q, float tooth) {
    // a room wider than its picture goes on otherwise: behind a lunch counter there are groceries, and the other way round; the other two run back into the dark. (As its own
    // mirror image it had every shelf twice.) Where the two meet something stands in the way of the light
    float tile = floor(q.x / ${WIDE.toFixed(1)}), x = q.x - tile * ${WIDE.toFixed(1)}, own_ = mod(which, 4.0), dim_ = smoothstep(0.0, 0.35, min(x, ${WIDE.toFixed(1)} - x)) * 0.7 + 0.3; if (mod(tile, 2.0) > 0.5) { if (own_ < 1.5) which += 1.0 - 2.0 * own_; else x = ${WIDE.toFixed(1)} - x; dim_ *= own_ < 1.5 ? 0.72 : 0.34; }
    float lod = clamp(log2(tooth / ${(WIDE / 512).toFixed(5)}), 0.0, 3.5), e = exp2(lod) * 0.6;
    // looked at four times over, half a step apart: the eye is on the glass, and the room behind it is a little out of focus
    vec2 at = clamp(vec2(x, q.y) * ${(512 / WIDE).toFixed(3)}, vec2(e + 0.6), vec2(511.4 - e, 255.4 - e)), cell = vec2(mod(which, 2.0), floor(which / 2.0)) * vec2(512.0, 256.0) + at; vec4 t = vec4(0.0);
    for (int i = 0; i < 4; i++) t += textureLod(interior, (cell + (i < 2 ? 0.45 : -0.45) * vec2(1.0, (i == 0 || i == 3) ? 0.45 : -0.45)) / 1024.0, lod);
    t = plain_(t * 0.25); t.rgb *= dim_; t.rgb *= 0.30 + 1.55 * dot(t.rgb, vec3(0.33)); return t;          // and film makes the dark parts of a dark room darker
  }
  vec3 room(vec3 p, vec3 n, vec3 sunny, vec3 sky) {
    vec3 v = normalize(p - cameraPosition), right = vec3(n.z, 0.0, -n.x); float into = max(-dot(v, n), 0.03), reach = distance(cameraPosition, p), tooth = max(length(fwidth(v)), 1e-5) * 0.7;
    vec2 go = vec2(dot(v, right), v.y) / into, at = vPane.xy, size = vPane.zw; float slant = length(vec3(go, 1.0)), seed = fract(vShop.w), house_ = floor(vShop.w) * 0.01, kind =floor(vFill.x + 0.5), light = dot(sky, vec3(0.3, 0.59, 0.11)), X = vShop.x + at.x, Y = vShop.z + at.y;
    vec3 c = vec3(0.0), day = sky * 0.5 + light * vec3(0.52, 0.49, 0.44), near_ = sunny * 0.62 + day * 0.80; float open = 1.0;          // open: how much of what lies further in still shows
    // ---- what hangs just inside the glass
    float hang = floor(vFill.y), much = fract(vFill.y); vec2 q = at + go * 0.045;
    // upstairs some windows stand open a hand's breadth, and the air moves what hangs in them
    float air = p.y > 4.2 && seed > 0.45 ? 0.6 * sin(time * 0.62 + seed * 40.0) + 0.4 * sin(time * 1.37 + seed * 23.0) : 0.0;
    if (hang > 0.5 && q.x > 0.0 && q.x < size.x) {
      vec3 cloth = seed < (p.y > 4.2 ? 0.62 : 0.4) ? vec3(0.50, 0.42, 0.28) : seed < 0.7 ? vec3(0.155, 0.205, 0.140) : vec3(0.58, 0.54, 0.45); float on = 0.0, soft_ = max(tooth * reach, 0.0015);
      if (hang < 1.5) {                              // a roller blind: creased, faded lower down, a lath in its hem and a ring on a string
        float low = size.y * (1.0 - much), hem = q.y - low; on = smoothstep(-soft_, soft_, hem) * step(0.012, min(q.x, size.x - q.x)); cloth *= (0.80 + 0.28 * soft(vec2(q.x * 1.7 + seed * 9.0, q.y * 7.0))) * (1.0 - 0.13 * smoothstep(0.55, 0.9, soft(vec2(q.x * 23.0, q.y * 3.0)))) * mix(1.0, 0.72, smoothstep(0.034, 0.026, hem)) * mix(0.55, 1.0, smoothstep(0.0, 0.006, abs(hem - 0.03)));
        float ring = abs(length(q - vec2(size.x * 0.5, low - 0.085)) - 0.013); on = max(on, max(smoothstep(0.004 + soft_, 0.003, ring), step(-0.072, hem) * step(hem, 0.0) * smoothstep(0.002 + soft_, 0.001, abs(q.x - size.x * 0.5)))); if (hem < 0.0) cloth = vec3(0.42, 0.38, 0.30);
      } else if (hang < 2.5) {                       // a half curtain on a brass rod
        float top_ = size.y * much, down = top_ - q.y, f = q.x * 74.0 + 7.0 * soft(vec2(q.x * 5.0, down * 0.5 + seed * 5.0)) + 3.0 * soft(vec2(q.x * 17.0, down * 0.8)) + air * 1.5 * smoothstep(0.0, 0.7, down) * sin(q.x * 6.0 + down * 2.0), fold = 0.5 + 0.5 * sin(f), small = 0.5 + 0.5 * sin(f * 2.7 + 1.0 + 2.0 * soft(vec2(q.x * 40.0, down * 2.0))); on = smoothstep(soft_, -soft_, q.y - top_);
        // gathered tight on the rod, falling open below it; thin enough to show the dark of the room in its flat parts
        cloth = mix(vec3(0.50, 0.475, 0.415), vec3(0.54, 0.47, 0.34), step(0.5, seed)) * (0.50 + 0.36 * fold + 0.18 * mix(small, 0.5, smoothstep(0.02, 0.35, down))) * (0.80 + 0.28 * soft(q * vec2(3.0, 1.5))) * mix(0.72, 1.0, smoothstep(0.0, 0.04, down)) * (0.94 + 0.12 * soft(q * vec2(700.0, 260.0)));
        if (seed > 0.72) cloth *= mix(vec3(1.0), vec3(0.72, 0.34, 0.30), 0.5 * step(0.5, fract(f * 0.42)) + 0.5 * step(0.5, fract(q.y * 13.0)));
        float rod = abs(q.y - top_ - 0.004); if (rod < 0.009) { on = max(on, smoothstep(0.009, 0.007, rod)); cloth = vec3(0.34, 0.24, 0.08) * (1.6 - rod * 130.0); }
      } else if (hang < 3.5) {                       // drapes, caught back at the sides
        float e = min(q.x, size.x - q.x), edge = (1.0 + 0.32 * air * smoothstep(1.0, 0.2, q.y / size.y)) * size.x * 0.5 * much * mix(0.42, 1.15, smoothstep(0.42, 1.0, q.y / size.y) + 0.35 * smoothstep(0.42, 0.0, q.y / size.y)), fold = 0.5 + 0.5 * sin(e / max(edge, 0.05) * 21.0 + 2.0 * soft(vec2(e * 9.0, q.y * 1.3))); on = smoothstep(soft_, -soft_, e - edge); cloth = (seed < 0.5 ? vec3(0.26, 0.09, 0.07) : vec3(0.16, 0.20, 0.13)) * (0.35 + 0.75 * fold);
      } else {                                        // slats, half shut
        float low = size.y * (1.0 - much), s = fract(q.y / 0.048), blur = clamp(soft_ / 0.048 * 2.0, 0.02, 0.5); on = step(low, q.y) * mix(smoothstep(0.62 + blur, 0.62 - blur, abs(s - 0.42) * 1.35), 0.82, smoothstep(0.2, 0.5, blur)); cloth = vec3(0.60, 0.56, 0.46) * mix(0.62, 1.05, s) * (0.9 + 0.2 * dice(vec2(floor(q.y / 0.048), seed))); float tape = min(abs(q.x - size.x * 0.22), abs(q.x - size.x * 0.78)); if (tape < 0.016 && q.y > low) { on = 1.0; cloth = vec3(0.46, 0.42, 0.34); }
      }
      c += cloth * (sunny * 0.80 + day * (p.y > 4.2 ? 1.60 : 1.05)) * on; open *= 1.0 - on;          // (upstairs nothing stands before the pane, and a blind there is as light as the wall beside it)
    }
    // ---- the goods, on the boards of the window
    if (open > 0.01) {
      float code = floor(vFill.z + 0.5), shade = 1.0, bed = at.y / max(-go.y, 1e-4), boards = vFill.w < -0.5 ? 0.0 : 0.80;          // a door has no boards behind it
      for (int i = 0; i < 3; i++) {
        float which = mod(code, 17.0); code = floor(code / 17.0); if (which > 15.5) continue;
        float deep = 0.24 + 0.26 * dice(vec2(seed * 91.0, float(i))), mid = size.x * (float(i) + 0.5) / 3.0 + 0.10 * (dice(vec2(float(i), seed * 57.0)) - 0.5); vec2 s = at + go * deep, u = vec2(s.x - mid, s.y) / ${THING.toFixed(2)} + vec2(0.5, 0.0); if (seed * 7.0 - floor(seed * 7.0) > 0.5 && which > 1.5 && which < 2.5) u.x = 1.0 - u.x;          // only the hats: tins have words on them
        if (-go.y > 0.0 && bed < boards) shade = min(shade, 1.0 - 0.62 * exp(-dot(vec2(at.x + go.x * bed - mid, (bed - deep) * 1.6), vec2(at.x + go.x * bed - mid, (bed - deep) * 1.6)) / 0.030));
        if (u.x <= 0.0 || u.x >= 1.0 || u.y <= 0.0 || u.y >= 1.0) continue;
        float lod = clamp(log2(tooth * (reach + deep * slant) / ${(THING / 256).toFixed(5)}), 0.0, 4.0), e = exp2(lod) * 0.6; vec2 t = (vec2(mod(which, 4.0), floor(which / 4.0)) * 256.0 + clamp(u * 256.0, vec2(e), vec2(256.0 - e))) / 1024.0;
        vec4 k = plain_(textureLod(goods, t, lod)); c += k.rgb * near_ * (1.05 - 0.6 * deep) * open; open *= 1.0 - k.a;
      }
      if (go.y < 0.0 && bed < boards) {               // painted boards, or crepe paper, thick with dust and dead flies towards the glass
        vec2 s = vec2(at.x + go.x * bed, bed); float plank = fract(s.y / 0.19), line = smoothstep(0.0, 0.03, min(plank, 1.0 - plank)); vec3 k = (seed < 0.35 ? vec3(0.34, 0.31, 0.26) : seed < 0.65 ? vec3(0.27, 0.17, 0.10) : vec3(0.20, 0.25, 0.20)) * (0.72 + 0.42 * soft(s * vec2(7.0, 40.0))) * mix(0.5, 1.0, line); k = mix(k, vec3(0.33, 0.30, 0.26), 0.45 * smoothstep(0.35, 0.0, bed) * soft(s * 19.0));
        c += k * near_ * shade * mix(1.0, 0.45, bed / boards) * open; open = 0.0;
      }
      float board = vFill.w; vec2 s = at + go * boards; if (open > 0.0 && board > 0.0 && s.y < board && s.x > -0.3 && s.x < size.x + 0.3) { float b_ = fract(s.x / 0.11); c += vec3(0.24, 0.17, 0.11) * (0.75 + 0.4 * soft(s * vec2(60.0, 3.0))) * mix(0.55, 1.0, smoothstep(0.0, 0.06, min(b_, 1.0 - b_))) * mix(0.62, 1.0, smoothstep(0.0, 0.10, board - s.y)) * day * 0.52 * open; open = 0.0; }
    }
    // ---- the room itself, darker the further from the window
    if (open > 0.01) {
      float deep = 5.4 + 1.6 * house_, wide = vShop.y, high = 3.5, side = go.x > 0.0 ? (wide - X) / max(go.x, 1e-4) : X / max(-go.x, 1e-4), flat_ = go.y > 0.0 ? (high - Y) / max(go.y, 1e-4) : Y / max(-go.y, 1e-4), far = min(deep, min(side, flat_)), middle = 1.9 + 0.7 * house_;
      vec3 indoors = light * vec3(1.02, 0.96, 0.88) * mix(1.05, 0.42, smoothstep(1.2, 6.0, reach)) * (1.0 + 2.1 * smoothstep(2.2, 0.7, reach));          // from the street a shop is black, as in the photo; eyes get used to it at the glass
      // the day falls in through this pane, slanting to the right as the sun stands, widens as it goes, and dies away: what lies beside it is only guessed at
      vec2 pool = (vec2(X + go.x * middle, X + go.x * far) - vShop.x - size.x * 0.5 - 0.30 * vec2(middle, far)) / (0.55 * size.x + 0.30 + 0.26 * vec2(middle, far)); pool = mix(vec2(0.30), vec2(1.25), exp(-pool * pool));
      if (far > middle) { vec2 s = vec2(X, Y) + go * middle; if (s.y < ${HIGH.toFixed(1)}) { vec4 k = pictured(kind + 4.0, s + vec2(house_ * 3.0, 0.0), tooth * (reach + middle * slant)); c += (k.rgb * indoors * pool.x * (0.36 + 0.40 * smoothstep(0.3, 1.1, s.y) * smoothstep(2.2, 1.2, s.y)) + smoothstep(0.35, 1.0, k.r) * smoothstep(2.0, 2.1, s.y) * vec3(0.20, 0.155, 0.085)) * open; open *= 1.0 - k.a; } }
      vec2 s = vec2(X, Y) + go * far; vec3 k; float fade = pool.y * 1.02 / (1.0 + 0.30 * far + 0.075 * far * far), t = tooth * (reach + far * slant);
      if (far >= deep) k = s.y < ${HIGH.toFixed(1)} ? pictured(kind, s + vec2(house_ * 3.0, 0.0), t).rgb : pictured(kind, vec2(s.x + house_ * 3.0,${(HIGH - 0.03).toFixed(2)}), 0.08).rgb;
      else if (side < flat_) k = pictured(kind, vec2(far + 1.7 + step(0.0, go.x) * 2.3, min(s.y, ${(HIGH - 0.03).toFixed(2)})), t * 1.6).rgb * 0.72;
      else if (go.y > 0.0) { vec2 e = abs(fract(vec2(s.x, far) / 0.6) - 0.5); k = vec3(0.42, 0.39, 0.33) * (0.85 + 0.15 * smoothstep(0.42, 0.47, max(e.x, e.y))) * 0.62; }
      else if (kind < 0.5 || kind > 2.5) { vec2 e = vec2(s.x, far) / 0.30; float odd = mod(floor(e.x) + floor(e.y), 2.0); k = mix(vec3(0.13, 0.115, 0.10), vec3(0.42, 0.38, 0.31), mix(odd, 0.5, smoothstep(0.05, 0.3, t))) * (0.75 + 0.3 * soft(e * 1.7)); }
      else { float b_ = s.x / 0.085; k = vec3(0.27, 0.18, 0.11) * (0.7 + 0.45 * dice(vec2(floor(b_), 3.0))) * (0.8 + 0.3 * soft(vec2(s.x * 40.0, far * 2.0))) * mix(mix(0.55, 1.0, smoothstep(0.0, 0.1, fract(b_))), 0.95, smoothstep(0.01, 0.05, t)); }
      // corners gather dark
      float corner = min(min(s.x, wide - s.x) + (side < flat_ && far < deep ? 9.0 : 0.0), deep - far + (far >= deep ? 9.0 : 0.0)); k *= mix(0.40, 1.0, smoothstep(0.0, 1.0, corner)) * mix(0.42, 1.0, smoothstep(3.6, 1.7, s.y)) * mix(0.45, 1.0, smoothstep(-0.3, 0.8, far >= deep || side < flat_ ? s.y : 1.0));
      c += k * indoors * fade * open;
    }
    // ---- and the glass: the street in it, faint from straight in front, and on it dust, smears where it was wiped, a run or two
    // (a pane has two faces, and each gives back a twenty-fifth: in shade, with the sunlit street before it, that is what one sees in it)
    vec4 m = mirrored(p, n, at); if (home(p) < 0.5) m.a += 0.050 * smoothstep(0.30, 0.0, dot(sunny, vec3(0.33))); vec2 rim = min(at, size - at); float edge = min(rim.x, rim.y), wiped = soft(at * vec2(3.0, 5.0) + 0.6 * soft(at * 4.0) + seed * 31.0);
    float dust = (0.35 * soft(at * 5.0) + 0.35 * soft(at * vec2(31.0, 17.0)) + 0.30 * soft(at * 120.0)) * (0.30 + 1.3 * exp(-edge * 11.0) + 0.7 * exp(-at.y * 3.0)) * (0.6 + 0.8 * wiped) + 0.35 * smoothstep(0.72, 0.80, soft(vec2(at.x * 24.0 + seed * 40.0, at.y * 0.8))) * smoothstep(0.4, 0.9, soft(vec2(at.x * 90.0, at.y * 7.0)));
    // nobody washes the panes over the shops, and no two look alike: in the photo they are blue-black, dust thick at the foot and in the corners, a few run with rain, one in
    // five dull all over, and across some lies a soft slanting gleam
    if (p.y > 2.76 && p.y < 4.2) {
      float a_ = dice(vec2(seed * 71.0, 1.0)), b_ = dice(vec2(seed * 71.0, 2.0)), d_ = dice(vec2(seed * 71.0, 3.0)), foot = exp(-at.y * mix(4.0, 13.0, a_)) * (0.5 + 0.9 * soft(vec2(at.x * 9.0 + seed * 30.0, at.y * 3.0))), nook = exp(-length(vec2(rim.x, at.y)) * mix(6.0, 15.0, b_));
      float runs = smoothstep(0.55, 0.88, soft(vec2(at.x * mix(13.0, 30.0, d_) + seed * 40.0, at.y * 0.7))) * smoothstep(0.55, 0.9, a_) * smoothstep(0.0, 0.5, size.y - at.y), gleam = step(0.45, d_) * smoothstep(0.34, 0.0, abs(dot(at - size * vec2(0.15 + 0.7 * b_, 0.5), normalize(vec2(1.0, -0.4 - 0.6 * a_)))));
      dust = dust * 0.45 + 0.25 + 1.3 * step(0.80, b_) + 1.7 * foot + 1.2 * nook + 0.8 * runs + 0.75 * gleam; c *= 0.5;
    }
    // from an arm's length the pane itself has to be there: the bright street stands in it, but for one's own shade, and one sees how it was wiped, in arcs, the dried
    // drops, and where people have pointed and leaned
    float by_ = smoothstep(2.6, 1.2, reach);
    if (by_ > 0.0) {
      // (the arcs: two sweeps of one cloth at most, each a hand wide and gone again after an arm's length, and only where light rakes over the pane: with more it was a record)
      m.a *= 1.0 + 1.1 * by_; vec2 o = at - vec2(size.x * (0.25 + 0.5 * seed), -0.45); float far_ = length(o), turn_ = atan(o.x, o.y), mark = 0.0, rake = clamp(1.6 * dot(sunny, vec3(0.33)), 0.0, 1.0) * 0.6 + 0.8 * smoothstep(0.75, 0.25, into);
      if (rake > 0.01) for (int i = 0; i < 2; i++) {
        float k = float(i), w = far_ - 1.15 - 0.55 * fract(seed * 7.3 + k * 0.37) - 0.05 * soft(vec2(turn_ * 2.0, seed * 30.0 + k * 5.0)), mid_ = 1.1 * (fract(seed * 13.7 + k * 0.61) - 0.5);
        mark += 0.55 * rake * smoothstep(0.055, 0.0, abs(w)) * smoothstep(0.42, 0.10, abs(turn_ - mid_)) * (0.25 + 0.75 * smoothstep(0.35, 0.75, soft(vec2(w * 260.0 + 9.0, turn_ * 2.3 + k * 7.0))));
      }
      { vec2 s = at * 105.0, n = floor(s), d = fract(s) - 0.3 - 0.4 * vec2(dice(n), dice(n + 5.0)); float w = 0.06 + 0.20 * pow(dice(n + 9.0), 4.0), l = length(d * vec2(1.0, 0.85)) / w; mark += step(dice(n + 13.0), 0.45) * smoothstep(1.0, 0.7, l) * (0.35 + 0.65 * smoothstep(0.3, 0.8, l)) * 1.1 * smoothstep(0.42, 0.75, soft(at * 5.0 + seed * 5.0)); }
      vec2 g = at * 7.0, id = floor(g), d = (fract(g) - 0.3 - 0.4 * vec2(dice(id + seed), dice(id + 3.0))) / 7.0; if (p.y > 0.95 && p.y < 1.75 && dice(id + 8.0 + seed) > 0.88) for (int i = 0; i < 3; i++) { vec2 e = (d - vec2(float(i) * 0.021 - 0.021, 0.007 * abs(float(i) - 1.0) + 0.004 * float(i))) / vec2(0.0070, 0.0135); mark += 0.75 * smoothstep(1.1, 0.0, dot(e, e)) * (0.5 + 0.8 * soft(at * 420.0)); }
      dust = (dust + mark) * (1.0 + 0.9 * by_);
    }
    return c * (1.0 - m.a) * 0.93 + m.rgb * m.a + (sunny * 0.022 + sky * 0.030) * dust;
  }`
