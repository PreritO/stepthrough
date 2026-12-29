// Signs on the shops the photo doesn't show, as a sign painter would have done them in the thirties and the weather since: boards over
// the window, small ones hung across the pavement, gold on the glass, white on the bare brick. Few, and no two alike on one street.
import * as THREE from 'three'
import { wearPhoto } from './plate.js'

const W = 2048, H = 1024
const SERIF = '"Bodoni 72", Didot, "Bodoni MT", "Times New Roman", serif', BLOCK = 'Futura, "Avenir Next Condensed", "Trebuchet MS", sans-serif', SLAB = 'Rockwell, "American Typewriter", Georgia, serif', SCRIPT = '"Snell Roundhand", "Apple Chancery", "Brush Script MT", cursive', PLATE = 'Copperplate, "Copperplate Gothic Bold", Georgia, serif'
// where on the sheet, what kind, ground, letters, their shade, lines of [text, font, weight, how high, where, spread]
const signs = [
  { at: [0, 0, 1024, 148], kind: 'board', ground: '#cfc3a4', ink: '#5b1f1a', shade: '#a79a7b', lines: [['MERCANTILE', SERIF, 'bold', 0.66, 0.5, 0.86]], rule: true },
  { at: [1024, 0, 1024, 148], kind: 'board', ground: '#26323b', ink: '#d5c48f', shade: '#10161a', lines: [['DRUGS', BLOCK, 'bold', 0.62, 0.5, 0.40], ['Prescriptions', SCRIPT, 'bold', 0.46, 0.5, 0.27, 0.32], ['Soda', SCRIPT, 'bold', 0.46, 0.5, 0.13, -0.38]] },
  { at: [0, 152, 1024, 148], kind: 'board', ground: '#4c2019', ink: '#d9cba6', shade: '#22100c', lines: [['HARNESS & SADDLERY', SLAB, 'bold', 0.52, 0.5, 0.88]], rule: true },
  { at: [1024, 152, 1024, 148], kind: 'board', ground: '#b9b3a2', ink: '#24262c', shade: '#8e8878', lines: [['SHOES', BLOCK, 'bold', 0.60, 0.5, 0.34, -0.26], ['REPAIRED', BLOCK, 'normal', 0.42, 0.5, 0.36, 0.22]] },
  { at: [0, 304, 1024, 148], kind: 'board', ground: '#33443a', ink: '#cfc59c', shade: '#17201b', lines: [['Bakery', SCRIPT, 'bold', 0.86, 0.5, 0.38]] },
  { at: [1024, 304, 1024, 148], kind: 'board', ground: '#d2ccb8', ink: '#2b3c52', shade: '#a8a28e', lines: [['FEED', BLOCK, 'bold', 0.6, 0.5, 0.2, -0.34], ['SEED', BLOCK, 'bold', 0.6, 0.5, 0.2, 0], ['COAL', BLOCK, 'bold', 0.6, 0.5, 0.2, 0.34]] },
  { at: [0, 456, 1024, 180], kind: 'wall', ink: '#e2dac6', lines: [['HOTEL', BLOCK, 'bold', 0.8, 0.5, 0.62]] },
  { at: [1024, 456, 1024, 180], kind: 'wall', ink: '#ddd2b6', lines: [['FURNITURE', SERIF, 'bold', 0.78, 0.5, 0.94]] },
  { at: [0, 640, 700, 190], kind: 'glass', ink: '#c9a352', shade: '#241a0c', arc: 0.16, lines: [['LUNCH', PLATE, 'bold', 0.62, 0.52, 0.8]] },
  { at: [700, 640, 700, 190], kind: 'glass', ink: '#cdaa5e', shade: '#241a0c', lines: [['Tailor', SCRIPT, 'bold', 0.86, 0.5, 0.62]] },
  { at: [1400, 640, 640, 190], kind: 'glass', ink: '#d8d2c2', shade: '#3c1a16', arc: 0.2, lines: [['BARBER', PLATE, 'bold', 0.5, 0.5, 0.84]] },
  { at: [0, 834, 400, 188], kind: 'hung', ground: '#d5cfbd', ink: '#6a231c', shade: '#aaa491', lines: [['ROOMS', BLOCK, 'bold', 0.52, 0.5, 0.82]] },
  { at: [404, 834, 400, 188], kind: 'hung', ground: '#22303e', ink: '#d9d2ba', shade: '#0e151c', lines: [['Radio', SCRIPT, 'bold', 0.56, 0.32, 0.6], ['SERVICE', BLOCK, 'bold', 0.26, 0.76, 0.7]] },
  { at: [808, 834, 400, 188], kind: 'hung', ground: '#5d241c', ink: '#e0d3b0', shade: '#2a100c', lines: [['CLEANERS', BLOCK, 'bold', 0.36, 0.34, 0.86], ['& DYERS', PLATE, 'normal', 0.24, 0.74, 0.5]] },
  { at: [1212, 834, 400, 188], kind: 'hung', ground: '#c7b37c', ink: '#25231f', shade: '#96854f', lines: [['MEATS', SLAB, 'bold', 0.52, 0.5, 0.8]] }
]

export function shopNames(scene, box, M) {
  let seed = 417
  const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; const out = sheet.getContext('2d')
  for (const s of signs) {
    const [x, y, w, h] = s.at, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')
    if (s.ground) {
      g.fillStyle = s.ground; g.fillRect(0, 0, w, h)
      // brushed on in long strokes over boards whose joints show
      for (let i = 0; i < 260; i++) { g.fillStyle = chance() < 0.5 ? `rgba(255,248,230,${chance() * 0.06})` : `rgba(20,14,10,${chance() * 0.07})`; g.fillRect(chance() * w - 60, chance() * h, 60 + chance() * 300, 1 + chance() * 3) }
      g.fillStyle = 'rgba(15,10,8,.35)'; for (let k = 1; k < 3; k++) g.fillRect(0, h * k / 3 + chance() * 2, w, 1.4)
      if (s.rule) { g.strokeStyle = s.ink; g.lineWidth = 3; g.strokeRect(9, 9, w - 18, h - 18) }
    }
    for (const [text, font, weight, high, down, spread, aside = 0] of s.lines) {
      const size = h * high * 1.18, script = font === SCRIPT, mid = w * (0.5 + aside); g.font = `${weight} ${size}px ${font}`; g.textBaseline = 'middle'; g.textAlign = 'center'
      const total = w * spread, letters = script ? [text] : [...text], widths = letters.map(l => l === ' ' ? size * 0.22 : g.measureText(l).width + size * 0.1), k = total / widths.reduce((p, q) => p + q, 0); let at = mid - total / 2
      letters.forEach((l, i) => {
        const cx = at + widths[i] * k / 2, t = (cx - w / 2) / (w / 2), up = (s.arc ?? 0) * h * (t * t * 1.6 - 0.35)
        for (const [dx, dy, colour] of s.shade ? [[size * 0.045, size * 0.05, s.shade], [0, 0, s.ink]] : [[0, 0, s.ink]]) {
          g.save(); g.translate(cx + dx, h * down + up + dy + (chance() - 0.5) * size * 0.025); g.rotate((s.arc ?? 0) * t * 0.7 + (script ? -0.03 : (chance() - 0.5) * 0.03)); g.scale(script ? Math.min(k, 1.25) : Math.min(1.5, Math.max(0.6, k)) * (0.97 + chance() * 0.06), 1); g.fillStyle = colour; g.fillText(l, 0, 0); g.restore()
        }
        at += widths[i] * k
      })
    }
    // a hand is not a ruler: the whole of it wavers by a pixel or two
    const bent = document.createElement('canvas'); bent.width = w; bent.height = h; const b = bent.getContext('2d'), p = chance() * 9
    for (let i = 0; i < w; i += 4) b.drawImage(c, i, 0, 5, h, i, 1.7 * Math.sin(i * 0.021 + p) + 0.9 * Math.sin(i * 0.083 + p * 2), 5, h)
    // weather. On a board: flakes gone to bare wood, rust run down from its nails, soot along the top. Elsewhere paint is simply missing
    if (s.ground) {
      b.globalCompositeOperation = 'source-atop'
      for (let i = 0; i < 520; i++) { const r = chance() ** 3 * 7, bare = chance(); b.fillStyle = bare < 0.6 ? `rgba(122,108,92,${0.3 + chance() * 0.5})` : `rgba(70,58,48,${0.2 + chance() * 0.4})`; b.fillRect(chance() * w, chance() * h, r * (1 + chance() * 5), 0.6 + r * 0.4) }
      for (let i = 0; i < 7; i++) { const u = chance() * w, long = h * (0.25 + chance() * 0.6), grad = b.createLinearGradient(0, 0, 0, long); grad.addColorStop(0, 'rgba(96,50,26,.5)'); grad.addColorStop(1, 'rgba(96,50,26,0)'); b.fillStyle = grad; b.fillRect(u, 6, 1.5 + chance() * 4, long) }
      const top = b.createLinearGradient(0, 0, 0, h); top.addColorStop(0, 'rgba(24,20,20,.34)'); top.addColorStop(0.3, 'rgba(120,112,100,.12)'); top.addColorStop(1, 'rgba(70,60,48,.24)'); b.fillStyle = top; b.fillRect(0, 0, w, h)
    } else {
      b.globalCompositeOperation = 'destination-out'
      if (s.kind === 'wall') { b.fillStyle = 'rgba(0,0,0,.30)'; b.fillRect(0, 0, w, h); for (let v = 0; v < h; v += h / 9) { b.fillStyle = 'rgba(0,0,0,.5)'; b.fillRect(0, v, w, 2.5) } }          // the joints of the brick under it
      for (let i = 0; i < 2600; i++) { b.fillStyle = `rgba(0,0,0,${chance() * (s.kind === 'wall' ? 0.8 : 0.3)})`; const r = chance() ** 2 * (s.kind === 'wall' ? 16 : 5); b.fillRect(chance() * w, chance() * h, 1 + r, 1 + chance() * 3) }
    }
    out.drawImage(bent, x, y); c.width = c.height = bent.width = bent.height = 0          // (thirty of them, else, until the browser next clears away)
  }
  const map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const at = [], uv = [], normal = [], v = new THREE.Vector3(), used = []

  // may this sign go up here? never two of the same within sixty metres
  const take = (kind, frame, u) => {
    v.set(u, 0, 0).applyMatrix4(frame.matrixWorld); const here = v.clone(), free = signs.filter(s => s.kind === kind && !used.some(q => q.s === s && q.p.distanceTo(here) < 60)); if (!free.length) return
    const s = free.sort((p, q) => used.filter(o => o.s === p).length - used.filter(o => o.s === q).length || signs.indexOf(p) - signs.indexOf(q))[0]; used.push({ s, p: here }); return s
  }
  const put = (frame, s, u, y, w, face, wide) => {
    const [x, top, cw, ch] = s.at, tall = wide * ch / cw, across = [face[2], 0, -face[0]], n = new THREE.Vector3(...face).transformDirection(frame.matrixWorld)
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      v.set(u + across[0] * p * wide / 2, y + q * tall / 2, w + across[2] * p * wide / 2).applyMatrix4(frame.matrixWorld); at.push(v.x, v.y, v.z); normal.push(n.x, n.y, n.z); uv.push((x + 1 + (p + 1) / 2 * (cw - 2)) / W, 1 - (top + 1 + (1 - q) / 2 * (ch - 2)) / H)
    }
    return tall
  }
  return {
    // one shop: H the height of its ground floor, show its biggest window, bare the brick between the window heads and the cornice, from and to
    name(frame, u0, u1, { H: high, show, awninged, bare }) {
      const mid = (u0 + u1) / 2, wide = u1 - u0, luck = chance(), before = used.length
      if (luck < 0.42) {
        const s = take('board', frame, mid); if (s) { const long = Math.min(wide * 0.78, 4.6), tall = long * s.at[3] / s.at[2], y = high - 0.24; box(frame, mid - long / 2 - 0.02, mid + long / 2 + 0.02, y - tall / 2 - 0.02, y + tall / 2 + 0.02, 0.2, 0.315, M.umber); put(frame, s, mid, y, 0.318, [0, 0, 1], long) }
      } else if (luck < 0.60 && bare && bare[1] - bare[0] > 0.42) { const s = take('wall', frame, mid); if (s) put(frame, s, mid, (bare[0] + bare[1]) / 2, 0.012, [0, 0, 1], Math.min(wide * 0.8, 5.2, (bare[1] - bare[0] - 0.06) * s.at[2] / s.at[3])) }          // as tall as the brick is free there, never across a window
      if (show && chance() < 0.4) { const s = take('glass', frame, mid); if (s) put(frame, s, (show[0] + show[1]) / 2, 1.72, -0.12, [0, 0, 1], Math.min((show[1] - show[0]) * 0.74, 1.35)) }
      if (!awninged && chance() < 0.3) {
        const s = take('hung', frame, mid); if (s) {
          const u = chance() < 0.5 ? u0 + 0.55 : u1 - 0.55, long = 1.1, y = 3.1, tall = long * s.at[3] / s.at[2], w = 0.3 + long / 2; box(frame, u - 0.03, u + 0.03, y - tall / 2 - 0.02, y + tall / 2 + 0.02, 0.28, 0.32 + long, M.umber)
          box(frame, u - 0.014, u + 0.014, y + tall / 2 + 0.12, y + tall / 2 + 0.148, 0, long + 0.4, M.iron); for (const o of [0.42, long + 0.18]) box(frame, u - 0.006, u + 0.006, y + tall / 2, y + tall / 2 + 0.13, o, o + 0.012, M.iron)
          for (const way of [-1, 1]) put(frame, s, u + way * 0.032, y, w, [way, 0, 0], long)
        }
      }
      return used.slice(before).map(q => q.s.lines[0][0]).filter(t => t !== 'ROOMS')[0]          // the trade it names, if any
    },
    finish() {
      const s = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2]]) s.setAttribute(name, new THREE.Float32BufferAttribute(list, n))
      const m = new THREE.Mesh(s, wearPhoto(new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0.08, 'THING'))
      m.receiveShadow = true; m.userData.keep = true; scene.add(m)
    }
  }
}
