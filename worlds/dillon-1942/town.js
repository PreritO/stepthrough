// The part of town the photo doesn't show. Layout and reasons in PLAN.md, "The other corners".
import * as THREE from 'three'
import { awning as cloths, furled } from './cloth.js'
import { SOFT, shared, wearPhoto } from './plate.js'
import { plantTrees } from './trees.js'
import { shopNames } from './shops.js'
import { copyist } from './copy.js'
import { SUN, hit } from './measure.js'
import { keep } from './rooms.js'
import { around, stands } from './far.js'

const TRADES = { Bakery: 0, LUNCH: 0, MERCANTILE: 1, DRUGS: 1, FEED: 1, MEATS: 1, 'HARNESS & SADDLERY': 2, SHOES: 2, Tailor: 2, CLEANERS: 2, FURNITURE: 2, BARBER: 3, Radio: 3, HOTEL: 3 }

export function buildTown({ scene, add, box, wall, M, solids, walks, onRight, opening, rightF, fold }) {
  let seed = 1942
  const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const pick = list => list[Math.floor(chance() * list.length)]
  // a frame for one side of a street: u runs along it, v up, w out over the pavement
  const frame = (x, z, turn) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); g.updateMatrixWorld(); return g }
  const solid = (g, u0, u1, w0, w1) => {
    const a = g.localToWorld(new THREE.Vector3(u0, 0, w0)), b = g.localToWorld(new THREE.Vector3(u1, 0, w1))
    solids.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) })
  }
  const awning = (g, u0, u1, v, out, cloth, fall = 0.40, drop = 0.21, back = 0.02) => {
    const p = (u, y, w) => new THREE.Vector3(u, y, w)
    cloths(add, g, { back: [p(u0, v, back), p(u1, v, back)], front: [p(u0, v - fall, back + out), p(u1, v - fall, back + out)], drop, cloth, edge: cloth === M.cloth ? M.valance : cloth, iron: M.tyre, sag: cloth === M.cloth ? 0.11 : 0.05 })
  }
  // a shop's awning is fastened where there is wood to hold it: under the ledge, over the small panes, or on the rail between two rows of them. From there it falls 31 to 39
  // degrees, as the café's does, let down as far as each shop likes, but its hem stays 2 m up: lower, and one walks through the cloth with one's face. Or it is wound up there.
  // (By a chance of its own, from its place: one more throw of the common one would build another town)
  const hang = (g, u0, u1, kit, H, cloth) => {
    const luck = k => { const s = Math.sin(u0 * 12.9898 + u1 * 4.13 + k * 78.233) * 43758.5453; return s - Math.floor(s) }, a = u0 + 0.3, b = u1 - 0.3, top = kit === 'brown' ? 3.64 : H > 4.6 ? 3.14 : H - 0.71
    box(g, a - 0.03, b + 0.03, top - 0.01, top + 0.07, 0.02, cloth === 'rolled' ? 0.27 : 0.15, M.umber)
    if (cloth === 'rolled') { furled(add, g, a, b, top - 0.115, { cloth: [M.cloth, M.ochre, M.green2][Math.floor(luck(1) * 3)], iron: M.tyre }); for (const u of [a + 0.04, b - 0.06]) box(g, u, u + 0.02, top - 1.05, top - 0.12, 0.10, 0.125, M.iron); return }
    const slope = Math.tan((31 + luck(2) * 8) * Math.PI / 180), drop = 0.20 + luck(3) * 0.08, out = Math.min(1.9, (top - 2.0 - drop) / slope) * (0.76 + 0.24 * luck(4)); awning(g, a, b, top, out, cloth, out * slope, drop, 0.11)
  }
  // windows down the side of a building, where a lower neighbour or a gap lets them be seen. way: -1 the u0 side, 1 the u1 side
  const sideWindows = (g, u, way, shop, floors, deep, trim, stone, blind, pane) => {
    const v = floors > 1 ? shop + 0.85 : 1.5, high = floors > 1 ? 2 : 1.3
    for (let w = -3.4; w > -deep + 1.4; w -= 3.3) {
      box(g, u, u + way * 0.1, v - 0.13, v, w - 0.62, w + 0.62, stone); box(g, u, u + way * 0.06, v + high, v + high + 0.2, w - 0.6, w + 0.6, stone)
      for (const s of [-1, 1]) box(g, u, u + way * 0.05, v, v + high, w + s * 0.44, w + s * 0.52, trim)
      box(g, u, u + way * 0.045, v + high / 2 - 0.03, v + high / 2 + 0.03, w - 0.44, w + 0.44, trim); box(g, u, u + way * 0.015, v, v + high, w - 0.44, w + 0.44, pane)
      if (chance() < 0.6) box(g, u, u + way * 0.022, v + high * (0.35 + chance() * 0.4), v + high, w - 0.44, w + 0.44, blind)
    }
  }

  const signs = shopNames(scene, box, M)
  // corner: which end (u0 -1, u1 1) meets another dressed side, so the plain body must stay behind that side's windows.
  // bare: an end with no windows. upstairs: window openings where the photo fixes them
  const front = (g, u0, u1, { floors, skin, trim, crown = trim, deep = 18, cloth, corner = 0, bare = 0, shop = 3.9 + chance() * 0.5, top = floors > 1 ? shop + 4.3 + chance() * 0.7 : shop + 1.1, upstairs, below: shopTrim = trim, stone = M.stone, blind = M.blind, pane = M.glass, side = skin, post = shopTrim, rim = trim, head = shopTrim, base = shopTrim, leaf = shopTrim, trade = 0 }) => {
    const width = u1 - u0
    // upstairs
    const n = Math.max(2, Math.round(width / (2 + chance() * 0.8))), pitch = width / n, holes = upstairs ?? []
    if (floors > 1 && !upstairs) for (let i = 0; i < n; i++) { const c = u0 + pitch * (i + 0.5); holes.push({ u0: c - 0.48, u1: c + 0.48, v0: shop + 0.85, v1: shop + 2.95 }) }
    wall(g, u0, u1, shop, top, holes, skin, 0.2)
    for (const h of holes) {
      const mid = (h.v0 + h.v1) / 2, drawn = h.v1 - (0.3 + chance() * 1.5)
      box(g, h.u0 - 0.12, h.u1 + 0.12, h.v0 - 0.14, h.v0, -0.05, 0.1, stone)
      box(g, h.u0 - 0.16, h.u1 + 0.16, h.v1, h.v1 + 0.24, -0.02, 0.07, trim)
      box(g, h.u0, h.u1, mid - 0.03, mid + 0.03, -0.2, -0.13, trim)
      for (const u of [h.u0, h.u1 - 0.06]) box(g, u, u + 0.06, h.v0, h.v1, -0.2, -0.13, trim)
      box(g, h.u0 + 0.06, h.u1 - 0.06, Math.max(drawn, h.v0 + 0.1), h.v1, -0.2, -0.185, blind)
    }
    // cornice: bed mould, brackets, crown, parapet
    box(g, u0, u1, top - 0.62, top - 0.5, 0, 0.1, trim); box(g, u0, u1, top - 0.22, top - 0.06, 0, 0.46, crown); box(g, u0, u1, top - 0.06, top + 0.04, 0, 0.54, crown)
    const brackets = Math.max(3, Math.round(width / 1.1))
    for (let i = 0; i <= brackets; i++) { const c = u0 + 0.1 + (width - 0.2) * i / brackets; box(g, c - 0.07, c + 0.07, top - 0.5, top - 0.22, 0, 0.34, trim); box(g, c - 0.05, c + 0.05, top - 0.62, top - 0.5, 0, 0.2, trim) }
    // the parapet reaches down past the roof, so that no light slips in between
    box(g, u0, u1, top - 0.35, top + 0.4, -0.4, 0.02, skin); box(g, u0, u1, top + 0.4, top + 0.48, -0.3, 0.07, stone)
    // shopfront: base, big panes, transoms, one door set among them
    const panes = Math.max(3, Math.round(width / 2.4)), p = width / panes, door = Math.floor(chance() * panes), below = []
    for (let i = 0; i < panes; i++) {
      const a = u0 + p * i + 0.14, b = u0 + p * (i + 1) - 0.14
      if (i === door) { const c = (a + b) / 2; below.push({ u0: c - 0.5, u1: c + 0.5, v0: 0.16, v1: 2.3, door: true }) } else below.push({ u0: a, u1: b, v0: 0.62, v1: 2.7 })
      below.push({ u0: a, u1: b, v0: 2.86, v1: shop - 0.62 })
    }
    wall(g, u0, u1, 0, shop, below, shopTrim, 0.14, M.glass, [[u0, u1, trade]])
    const ring = (h, t, w0, w1, m) => { box(g, h.u0, h.u0 + t, h.v0, h.v1, w0, w1, m); box(g, h.u1 - t, h.u1, h.v0, h.v1, w0, w1, m); box(g, h.u0, h.u1, h.v1 - t, h.v1, w0, w1, m); box(g, h.u0, h.u1, h.v0, h.v0 + t, w0, w1, m) }
    for (const h of below) if (h.door) {
      ring(h, 0.12, -0.14, -0.08, leaf); box(g, h.u0 + 0.12, h.u1 - 0.12, h.v0, 0.78, -0.14, -0.10, leaf); for (const [a, b] of [[h.u0 + 0.17, (h.u0 + h.u1) / 2 - 0.03], [(h.u0 + h.u1) / 2 + 0.03, h.u1 - 0.17]]) box(g, a, b, h.v0 + 0.14, 0.72, -0.10, -0.085, leaf)
      box(g, h.u0, h.u1, 0.02, h.v0, -0.14, 0.12, M.kerbStone); ring({ u0: h.u0 - 0.09, u1: h.u1 + 0.09, v0: 0, v1: h.v1 + 0.09 }, 0.09, 0, 0.045, rim); box(g, h.u1 - 0.09, h.u1 - 0.06, 1.0, 1.22, -0.08, -0.03, M.chrome)
    } else {
      // sashes let into the front, the lights over them divided by thin bars
      ring(h, 0.05, -0.14, -0.06, rim); const n = Math.max(1, Math.round((h.u1 - h.u0) / (h.v0 < 1 ? 1.6 : 0.62))); for (let i = 1; i < n; i++) { const u = h.u0 + (h.u1 - h.u0) * i / n; box(g, u - 0.018, u + 0.018, h.v0, h.v1, -0.14, -0.08, rim) }
      if (h.v0 < 1) { // a sill with a nose, two framed panels under it, a plinth
        box(g, h.u0 - 0.04, h.u1 + 0.04, h.v0 - 0.07, h.v0, 0, 0.09, rim); box(g, h.u0, h.u1, 0, 0.14, 0, 0.05, base); box(g, h.u0, h.u1, 0.14, h.v0 - 0.07, 0, 0.012, base); const mid = (h.u0 + h.u1) / 2; for (const [a, b] of [[h.u0 + 0.05, mid - 0.04], [mid + 0.04, h.u1 - 0.05]]) ring({ u0: a, u1: b, v0: 0.18, v1: h.v0 - 0.11 }, 0.045, 0.012, 0.035, base)
      }
    }
    for (let i = 0; i <= panes; i++) {
      const c = Math.min(u1 - 0.12, Math.max(u0 + 0.12, u0 + p * i)); box(g, c - 0.1, c + 0.1, 0, shop - 0.5, 0, 0.07, post); box(g, c - 0.13, c + 0.13, 0, 0.34, 0, 0.1, post); box(g, c - 0.13, c + 0.13, shop - 0.66, shop - 0.5, 0, 0.11, post)
      for (const o of [-0.055, 0.02]) box(g, c + o, c + o + 0.035, 0.42, shop - 0.74, 0.07, 0.085, post); box(g, c - 0.12, c + 0.12, 2.74, 2.82, 0, 0.09, post)          // two reeds up each, a collar at the height of the transom
    }
    box(g, u0, u1, shop - 0.5, shop - 0.1, 0, 0.12, head); box(g, u0, u1, shop - 0.44, shop - 0.40, 0.12, 0.15, head); box(g, u0, u1, shop - 0.1, shop + 0.04, 0, 0.3, head); for (let u = u0 + 0.12; u < u1 - 0.1; u += 0.24) box(g, u, u + 0.1, shop - 0.19, shop - 0.1, 0.12, 0.23, head)
    if (cloth) awning(g, u0 + 0.3, u1 - 0.3, 2.95, 1.6, cloth)
    // the body behind the front, and a chimney
    box(g, u0 + (corner < 0 ? 0.3 : 0), u1 - (corner > 0 ? 0.3 : 0), 0, top - 0.08, -deep, -0.26, side); stands(u0 + (corner < 0 ? 0.3 : 0), u1 - (corner > 0 ? 0.3 : 0), 0, top - 0.08, -deep, -0.26, g)
    const c = u0 + width * (0.2 + chance() * 0.6); box(g, c - 0.3, c + 0.3, top - 0.1, top + 1, -deep * 0.6, -deep * 0.6 + 0.6, skin); box(g, c - 0.36, c + 0.36, top + 0.86, top + 0.96, -deep * 0.6 - 0.06, -deep * 0.6 + 0.66, M.stone)
    for (const way of [-1, 1]) if (way !== corner && way !== bare) sideWindows(g, way < 0 ? u0 : u1, way, shop, floors, deep, trim, stone, blind, pane)
    solid(g, u0, u1, -deep, 0.1); fold()
  }

  // the fronts nobody photographed, put together from pieces of those somebody did: see copy.js. Walls: which real upper storey, how
  // it is dyed, what plain brick matches it round the side
  const real = copyist(scene, M, chance)
  const walls = [
    ['red', {}, M.brickL], ['pale', {}, M.brickR], ['dark', {}, M.brickD], ['red', { tint: [0.70, 0.66, 0.68], grey: 0.12 }, M.brickD], ['pale', { tint: [0.78, 0.65, 0.68] }, M.brickL],
    ['red', { tint: [1.75, 1.72, 1.56], grey: 0.72 }, M.wash], ['pale', { tint: [0.92, 0.95, 0.95], grey: 0.45 }, M.brickR], ['dark', { tint: [1.5, 1.35, 1.25] }, M.brickL]]
  const woods = {
    cream: [{}, { tint: [0.34, 0.42, 0.33], grey: 0.3 }, { tint: [0.46, 0.17, 0.13], grey: 0.1 }, { tint: [0.52, 0.56, 0.58], grey: 0.5 }, { tint: [0.80, 0.62, 0.36] }, { tint: [0.17, 0.25, 0.20], grey: 0.4 }, { tint: [0.40, 0.29, 0.19] }],
    brown: [{}, { tint: [0.72, 1.35, 0.72], grey: 0.75 }, { tint: [1.5, 1.6, 1.3], grey: 0.5 }, { tint: [0.6, 0.72, 0.72], grey: 0.4 }], mustard: [{ tint: [0.80, 0.78, 0.95], grey: 0.22 }, { tint: [0.52, 0.46, 0.55], grey: 0.15 }]
  }
  const doors = [{}, { tint: [0.45, 0.75, 0.7], grey: 0.5 }, { tint: [0.6, 0.5, 0.5] }, { tint: [1.45, 1.55, 1.62], grey: 0.8 }], eaves = { red: ['brown', 'stone', 'brown', 'grey'], pale: ['russet', 'stone', 'russet'], dark: ['stone', 'brown'] }
  // what gathers on a blank flank: a window bricked up, a downpipe, iron plates on the ends of the floor beams, a stovepipe, a side door
  const oldFlank = (g, u, way, deep, high, floor) => {
    const b = (w0, w1, v0, v1, out, m, from = -0.01) => box(g, u + way * from, u + way * out, v0, v1, w0, w1, m), w = -deep * 0.34, x = -deep * 0.72
    for (const [c, v, h, wide] of [[w, 1.05, 1.75, 1.1], [x, floor + 1.0, 1.7, 0.95]]) { b(c - wide / 2, c + wide / 2, v, v + h, 0.004, M.brickD); b(c - wide / 2 - 0.1, c + wide / 2 + 0.1, v - 0.14, v, 0.07, M.stone); b(c - wide / 2 - 0.12, c + wide / 2 + 0.12, v + h, v + h + 0.24, 0.02, M.brickL) }
    const pipe = (c, v0, v1, r, m) => { const o = add(g, new THREE.CylinderGeometry(r, r, v1 - v0, 10), m); o.position.set(u + way * (r + 0.05), (v0 + v1) / 2, c); for (let v = v0 + 0.6; v < v1; v += 1.7) b(c - r - 0.03, c + r + 0.03, v, v + 0.035, r * 2 + 0.06, M.iron) }
    pipe(-0.75, 0.25, high - 0.25, 0.05, M.tin); b(-0.88, -0.62, high - 0.32, high - 0.08, 0.2, M.tin); pipe(-deep * 0.53, floor + 0.3, high + 0.5, 0.065, M.tin)
    // (set where the beams end, not by a ruler, one of them gone; and rusty, not black)
    for (const [c, v, r] of [[-1.95, -0.13, 0.125], [-5.3, -0.17, 0.11], [-8.1, -0.12, 0.13], [-14.75, -0.19, 0.12]]) { const o = add(g, new THREE.CylinderGeometry(r, r, 0.022, 10).rotateZ(Math.PI / 2), M.bolt); o.position.set(u + way * 0.012, floor + v, c); b(c - 0.028, c + 0.028, floor + v - 0.028, floor + v + 0.028, 0.05, M.bolt) }
    const d = -deep * 0.86; b(d - 0.5, d + 0.5, 0.12, 2.2, 0.02, M.green); for (const c of [d - 0.56, d + 0.5]) b(c, c + 0.06, 0, 2.28, 0.05, M.umber); b(d - 0.56, d + 0.56, 2.2, 2.3, 0.05, M.umber); b(d - 0.7, d + 0.7, 0, 0.12, 0.42, M.kerbStone)
    for (const v of [0.2, 1.1]) b(d - 0.38, d + 0.38, v, v + 0.8, 0.03, M.umber)
  }
  let lastWall = -1, lastWood = ''
  const shop = (g, u0, u1, { two = true, deep = 18, corner = 0, bare = 0, cloth, wall: which, kit, wood, old = 0 }) => {
    const p = real.pen(g), W = u1 - u0, which_ = which
    which ??= Math.floor(chance() * walls.length); if (which === lastWall) which = (which + 3) % walls.length; lastWall = which
    const [kind, dye, usual] = walls[which], skin = old ? M.wash : usual; kit ??= cloth ? (chance() < 0.7 ? 'brown' : 'cream') : pick(['cream', 'cream', 'cream', 'brown', 'mustard'])
    wood ??= Math.floor(chance() * woods[kit].length); if (kit + wood === lastWood) wood = (wood + 1) % woods[kit].length; lastWood = kit + wood
    const look = woods[kit][wood], { H, show, windows } = real.shopfront(p, box, g, u0, u1, kit, look, { door: pick(doors), corner })
    let top = H; if (two) {
      top = real.storey(p, u0, u1, H, kind, dye); const { holes = [], pairs } = real.storey.heads ?? {}
      if (pairs) for (let i = 0; i < holes.length; i += 2) { const a = holes[i].u0, b = holes[i + 1].u1, { v0, v1 } = holes[i]; box(g, a - 0.16, b + 0.16, v1, v1 + 0.23, -0.02, 0.045, M.lime); box(g, a - 0.12, b + 0.12, v0 - 0.12, v0, -0.02, 0.10, M.lime) }
      else for (const { u0: a, u1: b, v0, v1 } of holes) { for (let u = a - 0.12; u < b + 0.06; u += 0.0785) box(g, u, Math.min(b + 0.12, u + 0.068), v1, v1 + 0.21, -0.02, 0.022, skin); box(g, a - 0.10, b + 0.10, v0 - 0.10, v0, -0.02, 0.08, M.lime) }          // bricks on end
      if (holes.length) box(g, u0, u1, H + 0.06, H + 0.17, 0, 0.05, M.lime)
    } else { top = H + 0.55 + chance() * 0.5; real.parapet(p, u0, u1, H, top, kind, dye) }
    // its cornice is painted like the shop below, or left as it is
    const eave = pick(eaves[kind]), painted = kit === 'cream' && (eave === 'stone' || eave === 'grey') && chance() < 0.6
    // and no street has one roofline: a cornice, a lower one, a stepped gable or two piers over it, or none, only bricks stepping out under a coping (from its place, not by chance(): one more throw would build another town)
    const crest = Math.floor(Math.abs(u0 * 5.1 + u1 * 2.3)) % 5, high = crest === 3 ? real.corbel(p, u0, u1, top, kind, dye) : real.cornice(p, u0, u1, top, eave, painted ? { ...look, tint: (look.tint ?? [1, 1, 1]).map(v => v * (eave === 'grey' ? 1.15 : 1.35)) } : {}, !two ? 0.72 : crest === 4 ? 0.8 : 1)
    { const mid = (u0 + u1) / 2, raise = (a, b, v0, v1) => { box(g, a, b, v0, v1, -0.34, 0.03, skin); box(g, a - 0.06, b + 0.06, v1, v1 + 0.075, -0.40, 0.09, M.stone) }
      if (crest === 3) box(g, u0, u1, high - 0.02, high + 0.07, -0.34, 0.25, M.stone)
      if (crest === 1) { raise(mid - W * 0.19, mid + W * 0.19, high - 0.1, high + 0.40); raise(mid - W * 0.11, mid + W * 0.11, high + 0.475, high + 0.80); box(g, mid - 0.42, mid + 0.42, high + 0.08, high + 0.32, 0.03, 0.06, M.stone) }
      if (crest === 2) { raise(u0 + 0.62, u1 - 0.62, high - 0.1, high + 0.20); for (const a of [u0 + 0.06, u1 - 0.56]) raise(a, a + 0.5, high - 0.1, high + 0.52) } }
    if (cloth) hang(g, u0, u1, kit, H, cloth)
    // the plain body behind, which throws the shadow; its flanks, a chimney, a downspout
    box(g, u0 + (corner < 0 ? 0.3 : 0), u1 - (corner > 0 ? 0.3 : 0), 0, high - 0.5, -deep, -0.62, skin); stands(u0 + (corner < 0 ? 0.3 : 0), u1 - (corner > 0 ? 0.3 : 0), 0, high - 0.5, -deep, -0.62, g); box(g, u0 + (corner < 0 ? 0.3 : 0), u1 - (corner > 0 ? 0.3 : 0), H - 0.3, high - 0.12, -0.7, -0.2, skin)
    for (const [e0, e1, way] of [[u0 + 0.006, u0 + 0.05, -1], [u1 - 0.05, u1 - 0.006, 1]]) if (way !== corner) box(g, e0, e1, 0, high - 0.12, -0.7, -0.02, skin)
    const c = u0 + W * (0.2 + chance() * 0.6), tall = high + 0.3 + chance() * 0.7; box(g, c - 0.3, c + 0.3, high - 0.6, tall, -deep * 0.6, -deep * 0.6 + 0.6, skin); box(g, c - 0.36, c + 0.36, tall - 0.14, tall - 0.04, -deep * 0.6 - 0.06, -deep * 0.6 + 0.66, M.stone)
    if (old) oldFlank(g, old < 0 ? u0 : u1, old, deep, high - 0.5, H)
    for (const way of [-1, 1]) if (way !== corner && way !== bare && way !== old) sideWindows(g, way < 0 ? u0 : u1, way, H, two ? 2 : 1, deep, M.umber, M.stone, M.blind, M.glass)
    if (chance() < 0.6) { const pipe = add(g, new THREE.CylinderGeometry(0.045, 0.045, top - 0.5, 10), M.pipe); pipe.position.set(u0 + 0.07, (top - 0.5) / 2 + 0.25, 0.2); box(g, u0 - 0.02, u0 + 0.16, top - 0.35, top - 0.15, 0.1, 0.3, M.tin)
      // held to the wall by straps, jointed, and turned out over the pavement at its foot
      for (let v = 0.75; v < top - 0.6; v += 1.62) { box(g, u0 + 0.008, u0 + 0.132, v, v + 0.03, 0.08, 0.253, M.clamp); const o = add(g, new THREE.CylinderGeometry(0.052, 0.052, 0.07, 10), M.pipe); o.position.set(u0 + 0.07, v + 0.5, 0.2) }
      const shoe = add(g, new THREE.CylinderGeometry(0.045, 0.05, 0.24, 10).rotateX(-0.95), M.pipe); shoe.position.set(u0 + 0.07, 0.23, 0.28) }
    if (Math.abs(u1 * 2.9 + u0) % 1 < 0.6) {          // the electric light comes in under the eaves, by three porcelain knobs and a pipe down the wall
      const c = u1 - 0.42, v = top - 0.42; box(g, c - 0.24, c + 0.24, v - 0.025, v + 0.025, 0.02, 0.09, M.iron)
      for (const u of [-0.18, 0, 0.18]) { const k = add(g, new THREE.LatheGeometry([[0.001, 0], [0.028, 0.004], [0.036, 0.022], [0.022, 0.034], [0.034, 0.05], [0.026, 0.07], [0.001, 0.076]].map(p => new THREE.Vector2(...p)), 10), M.post); k.position.set(c + u, v + 0.025, 0.055) }
      box(g, c + 0.20, c + 0.354, v - 0.012, v + 0.012, 0.02, 0.044, M.tin); box(g, c + 0.33, c + 0.354, H + 0.25, v, 0.02, 0.044, M.tin); for (let y = H + 0.6; y < v; y += 1.1) box(g, c + 0.31, c + 0.374, y, y + 0.02, 0.015, 0.05, M.iron)
    }
    solid(g, u0, u1, -deep, 0.1); const trade = signs.name(g, u0, u1, { H, show, kit, pale: kit === 'cream' && [0, 3, 4].includes(wood), awninged: !!cloth, bare: two ? [real.storey.clear, top] : null })
    const kindOf = TRADES[trade] ?? Math.floor(Math.abs(u0 * 7.3 + u1 * 3.1)) % 4; for (const w of windows) keep(w, kindOf)          // what is behind the glass goes with the name over it
    fold(); if (which_ === undefined || deep < 10) rear(g, u0 + (corner < 0 ? 0.3 : 0), u1 - (corner > 0 ? 0.3 : 0), deep, high - 0.5, H, two)          // (the two dressed corners have other houses at their backs)
    fold(); return { H, top, high }
  }
  // what a working town leaves standing about, built from few faces: a barrel, a crate, a dustbin
  const barrel = (g, x, y, z, k = 1, lying = false) => {
    const o = new THREE.Group(); o.position.set(x, y, z); if (lying) { o.rotation.set(Math.PI / 2, 0, 0.5); o.position.y += 0.31 * k; o.position.z += 0.4 } g.add(o)
    add(o, new THREE.LatheGeometry([[0.001, 0.80], [0.235, 0.80], [0.235, 0.84], [0.255, 0.84], [0.285, 0.64], [0.30, 0.42], [0.285, 0.20], [0.255, 0], [0.001, 0]].reverse().map(p => new THREE.Vector2(p[0] * k, p[1] * k)), 14), M.wood); for (const [y0, r] of [[0.07, 0.268], [0.24, 0.291], [0.58, 0.293], [0.75, 0.268]]) add(o, new THREE.CylinderGeometry(r * k, r * k, 0.035 * k, 14, 1, true), M.iron).position.y = y0 * k
  }
  const crate = (g, x, y, z, w, h, d) => { box(g, x + 0.012, x + w - 0.012, y, y + h, z + 0.012, z + d - 0.012, M.umber); for (let v = 0; v < 3; v++) { const a = y + h * (v / 3 + 0.02), b = y + h * ((v + 1) / 3 - 0.02); box(g, x, x + w, a, b, z, z + d, M.wood) } for (const u of [x - 0.012, x + w - 0.06]) box(g, u, u + 0.072, y, y + h, z - 0.012, z + d + 0.012, M.wood) }
  const bin = (g, x, y, z) => { const m = add(g, new THREE.LatheGeometry([[0.20, 0], [0.225, 0.2], [0.22, 0.22], [0.235, 0.42], [0.23, 0.44], [0.245, 0.62], [0.262, 0.625], [0.262, 0.66], [0.15, 0.71], [0.03, 0.72], [0.03, 0.75], [0.001, 0.75]].map(p => new THREE.Vector2(...p)), 26), M.tin); m.position.set(x, y, z) }
  // a gap between two shops: a board fence set back a step, its gate, and what is waiting to be fetched
  const yard = (g, u0, u1) => {
    const w = -0.7, gate = u0 + (u1 - u0) * 0.62, skin = Math.floor(Math.abs(u0)) % 2 ? M.wood : M.umber
    for (let u = u0, i = 0; u < u1 - 0.05; u += 0.182, i++) box(g, u, Math.min(u1, u + 0.168), 0.10, 1.92 + 0.05 * Math.abs(Math.sin(i * 7.7)), w - 0.024, w + 0.004 * Math.sin(i * 3.1), skin); for (const v of [0.5, 1.5]) box(g, gate - 0.5, gate + 0.5, v, v + 0.1, w + 0.004, w + 0.03, skin); box(g, gate + 0.36, gate + 0.42, 1.0, 1.16, w + 0.02, w + 0.05, M.iron); for (const u of [gate - 0.52, gate + 0.5]) box(g, u, u + 0.09, 0.1, 2.08, w - 0.05, w + 0.05, M.umber)
    bin(g, u0 + 0.5, 0.12, -0.32); crate(g, u0 + 0.95, 0.12, -0.6, 0.55, 0.36, 0.4); if (u1 - u0 > 4) barrel(g, u1 - 0.5, 0.12, -0.3); solid(g, u0, u1, -1.1, -0.05)
  }
  // beside a gap the bare walls are seen: on the one that faces the crossing an old painted sign, on the other a stovepipe coming out and going up.
  // (No chance() here: one more throw would build another town)
  const ghosts = [], painted = (g, u, way, { high }, two) => { const v0 = two ? 2.55 : 3.18, tall = Math.min(two ? 1.8 : 1.6, high - 0.68 - v0); if (tall > 0.9) ghosts.push({ g, u: u + way * 0.012, way, v0, v1: v0 + tall, w0: -1.35, w1: -1.35 - tall * 4, kind: ghosts.length % 3 }) }
  const flue = (g, u, way, { high }) => {
    const v = 3.35, out = u + way * 0.24, w = -2.1, r = 0.075; add(g, new THREE.CylinderGeometry(r, r, 0.24, 10, 1, true).rotateZ(Math.PI / 2), M.pipe).position.set(u + way * 0.12, v, w); add(g, new THREE.CylinderGeometry(r * 1.5, r * 1.5, 0.02, 12).rotateZ(Math.PI / 2), M.tin).position.set(u + way * 0.012, v, w)
    add(g, new THREE.SphereGeometry(r * 1.06, 10, 8), M.pipe).position.set(out, v, w); add(g, new THREE.CylinderGeometry(r, r, high + 0.7 - v, 10, 1, true), M.pipe).position.set(out, (high + 0.7 + v) / 2, w); add(g, new THREE.ConeGeometry(r * 2, 0.12, 12), M.tin).position.set(out, high + 0.82, w)
    for (let y = v + 0.75; y < high - 0.6; y += 1.1) { box(g, Math.min(u, out), Math.max(u, out), y, y + 0.025, w - 0.012, w + 0.012, M.clamp); add(g, new THREE.CylinderGeometry(r + 0.006, r + 0.006, 0.05, 10), M.pipe).position.set(out, y + 0.3, w) }
  }
  // the backs, which nobody dressed: windows where they were needed, a back door with its step, a gutter and its pipe, and behind some a stair or a shed knocked together
  // from boards, with what waits there to be fetched. (By a chance of its own, from its place: one more throw of the common one would build another town)
  // (each face of a box gets its patch of light, seen or not: what sits on a wall is built without the face towards it, what lies in it with the outer one alone)
  const part = faces => {
    const q = new THREE.BoxGeometry(1, 1, 1), g = new THREE.BufferGeometry(); for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(faces.flatMap(f => [...q.attributes[name].array.slice(f * 4 * k, (f + 1) * 4 * k)]), k))
    g.setIndex(faces.flatMap((_, i) => [0, 2, 1, 2, 3, 1].map(j => i * 4 + j))); return g
  }, ON = part([0, 1, 2, 3, 5]), IN = part([5]), TREAD = part([2, 3, 5]), LATH = part([0, 1, 5]), RIDGE = [part([1, 2]), part([0, 2])]
  const rear = (g, u0, u1, deep, top, H, two) => {
    const W = u1 - u0, luck = k => { const s = Math.sin(u0 * 12.9898 + W * 4.13 + deep + k * 78.233) * 43758.5453; return s - Math.floor(s) }
    const b = (a, c, v0, v1, out, m, from = 0.01, shape = ON) => { const o = add(g, shape, m); o.scale.set(c - a, v1 - v0, out + from); o.position.set((a + c) / 2, (v0 + v1) / 2, -deep + (from - out) / 2) }, S = v => -deep - v
    b(u0, u1, top, top + 0.07, 0.05, M.stone, 0.26); const plank = (shape, a, c, v0, v1, w0, w1, m) => { const o = add(g, shape, m); o.scale.set(c - a, v1 - v0, w1 - w0); o.position.set((a + c) / 2, (v0 + v1) / 2, (w0 + w1) / 2) }
    for (const [u, shape] of [[u0, RIDGE[0]], [u1 - 0.24, RIDGE[1]]]) plank(shape, u, u + 0.24, top, top + 0.07, -deep + 0.26, -0.72, M.stone)
    const window_ = (c, v, high, half, blind, barred) => {
      b(c - half - 0.17, c + half + 0.17, v - 0.12, v, 0.085, M.stone); b(c - half - 0.16, c + half + 0.16, v + high, v + high + 0.2, 0.03, M.stone); b(c - half, c + half, v, v + high, 0.012, M.glass, 0.01, IN)
      for (const s of [-1, 1]) b(Math.min(c + s * half, c + s * (half + 0.075)), Math.max(c + s * half, c + s * (half + 0.075)), v, v + high, 0.045, M.umber); b(c - half, c + half, v + high / 2 - 0.028, v + high / 2 + 0.028, 0.04, M.umber)
      if (blind) b(c - half, c + half, v + high * (1 - blind), v + high, 0.02, M.blind, 0.01, IN); if (barred) for (let u = c - half + 0.1; u < c + half - 0.04; u += 0.13) b(u, u + 0.018, v, v + high, 0.075, M.iron, -0.055)
    }
    const door_ = (c, v, skin) => {
      b(c - 0.46, c + 0.46, v, v + 2.08, 0.02, skin, 0.01, IN); for (const s of [-1, 1]) b(c + s * 0.505 - 0.05, c + s * 0.505 + 0.05, v, v + 2.16, 0.05, M.umber); b(c - 0.555, c + 0.555, v + 2.08, v + 2.18, 0.055, M.umber)
      for (const y of [0.16, 0.98, 1.72]) b(c - 0.42, c + 0.42, v + y, v + y + 0.13, 0.042, skin); b(c + 0.32, c + 0.36, v + 1.0, v + 1.12, 0.075, M.iron)
    }
    const n = Math.max(2, Math.round(W / (2.7 + luck(1) * 0.8))), pitch = W / n, stair = two && W > 7.4 && luck(2) < 0.42, shed = !stair && luck(3) < 0.55, at = stair || shed ? n - 1 : Math.floor(luck(4) * n), skins = [M.green, M.umber, M.wood]
    for (let i = 0; i < n; i++) {
      const c = u0 + pitch * (i + 0.5) + (luck(10 + i) - 0.5) * 0.5, what = luck(20 + i)
      if (i === at) { door_(c, 0.18, skins[Math.floor(luck(5) * 3)]); b(c - 0.62, c + 0.62, 0, 0.18, 0.46, M.kerbStone); if (luck(6) < 0.6) { const r = add(g, new THREE.BoxGeometry(1.5, 0.035, 0.8), M.tin); r.position.set(c, 2.62, S(0.36)); r.rotation.x = -0.24 } }
      else if (what > 0.62) window_(c, 1.45, 1.15, 0.38, 0, luck(30 + i) < 0.6)
      else if (what > 0.34) window_(c, 1.05, 1.65, 0.46, luck(30 + i) * 0.7, false)
      else if (what > 0.22) { b(c - 0.5, c + 0.5, 1.0, 2.65, 0.004, M.brickL, 0.01, IN); b(c - 0.62, c + 0.62, 2.65, 2.85, 0.03, M.stone); b(c - 0.62, c + 0.62, 0.88, 1.0, 0.07, M.stone) }          // one bricked up
      if (two && luck(40 + i) > 0.14) window_(c, H + 0.95, 1.7, 0.45, luck(50 + i) < 0.55 ? 0.25 + luck(60 + i) * 0.5 : 0, false)
    }
    { // the roof drains to the back
      b(u0 + 0.08, u1 - 0.08, top - 0.20, top - 0.08, 0.13, M.tin); const c = luck(7) < 0.5 ? u0 + 0.28 : u1 - 0.28, p = add(g, new THREE.CylinderGeometry(0.045, 0.045, top - 0.4, 8), M.tin); p.position.set(c, top / 2, S(0.085)); for (let v = 0.9; v < top - 0.5; v += 1.75) b(c - 0.075, c + 0.075, v, v + 0.03, 0.14, M.iron) }
    if (stair) { // up to the rooms over the shop
      const rise = H + 0.5, steps = Math.round(rise / 0.2), a = u0 + 0.5, run = Math.min(0.25, (W - 2.4) / steps), end = a + steps * run, long = Math.hypot(end - a, rise), lean = Math.atan2(rise, end - a)
      for (let i = 1; i < steps; i++) plank(TREAD, a + i * run - 0.02, a + (i + 1) * run + 0.02, i * rise / steps - 0.035, i * rise / steps, S(1.0), S(0.03), M.wood)
      for (const [v, high, out] of [[-0.05, 0.22, 1.0], [-0.05, 0.22, 0.03], [0.92, 0.08, 1.0]]) { const m = add(g, new THREE.BoxGeometry(long, high, 0.045), M.umber); m.position.set((a + end) / 2, rise / 2 + v, S(out)); m.rotation.z = lean }
      box(g, end, end + 1.25, rise - 0.06, rise, S(1.03), S(0), M.wood); box(g, end, end + 1.25, rise + 0.9, rise + 0.98, S(1.03), S(0.98), M.umber); door_(end + 0.66, rise, skins[Math.floor(luck(8) * 2)])
      for (const u of [end + 0.02, end + 1.16]) box(g, u, u + 0.09, 0, rise + 0.95, S(1.04), S(0.95), M.umber); for (let u = a + 1.3; u < end - 0.4; u += 1.3) { const v = (u - a) / (end - a) * rise; box(g, u, u + 0.07, 0, v + 0.92, S(1.03), S(0.96), M.umber) }
      solid(g, a, end + 1.25, S(1.05), S(0))
    }
    if (shed) {
      const wide = Math.min(W - pitch - 0.7, 2.6 + luck(8) * 1.6), out = 1.9 + luck(9) * 0.5, a = u0 + 0.35, skin = luck(11) < 0.5 ? M.wood : M.umber
      add(g, new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [out, 0], [out, 2.05], [0, 2.55]].map(p => new THREE.Vector2(...p))), { depth: wide, bevelEnabled: false }).rotateY(Math.PI / 2), skin).position.set(a, 0, S(0))
      for (let u = a; u < a + wide - 0.03; u += 0.30) plank(LATH, u, u + 0.03, 0.05, 2.03, S(out + 0.018), S(out), skin); const c = a + wide * 0.62; box(g, c - 0.42, c + 0.42, 0.06, 1.9, S(out + 0.04), S(out), M.green); for (const y of [0.3, 1.5]) box(g, c - 0.42, c + 0.42, y, y + 0.12, S(out + 0.062), S(out), M.umber)
      const r = add(g, new THREE.BoxGeometry(wide + 0.3, 0.05, Math.hypot(out, 0.5) + 0.3), M.tin); r.position.set(a + wide / 2, 2.31, S(out / 2 + 0.05)); r.rotation.x = -Math.atan2(0.5, out); solid(g, a, a + wide, S(out), S(0)); stands(a, a + wide, 0, 2.05, S(out), S(0), g)
    }
    const k = u0 + pitch * (at + 0.5) + (at ? -1.25 : 1.25); if (luck(12) < 0.75) bin(g, k, 0, S(0.42)); if (luck(13) < 0.5) crate(g, k + 0.38, 0, S(0.72), 0.6, 0.4, 0.45); if (luck(14) < 0.4 && !shed && !stair) barrel(g, u0 + 1.0, 0, S(0.42))
  }
  // a run of them, lower and more broken the further it is from the crossing
  const row = (g, from, to, cornered = false, bare = false) => {
    const way = Math.sign(to - from); let at = from, n = 0, hung = null, open = false
    while ((to - at) * way > 5) {                             // what is left in the row's own direction: a gap may step past the end
      const far = Math.abs(at - from), width = Math.min(6.5 + chance() * 6, Math.abs(to - at)), end = at + way * width, first = at === from
      // no street was built in one go: every fourth or so is a single storey, and no two neighbours hang out the same awning
      let two = ((cornered || bare) && first) || chance() < 0.85 - far / 150, cloth = chance() < 0.35 ? pick([M.cloth, M.ochre, M.green2]) : null; if (!first && n % 4 === 2) two = false
      if (cloth && cloth === hung) cloth = 'rolled'; else if (!cloth && !first && n % 3 === 1) cloth = Math.floor(Math.abs(at)) % 2 ? 'rolled' : [M.ochre, M.green2, M.cloth].find(c => c !== hung); hung = cloth ?? hung
      const built = shop(g, Math.min(at, end), Math.max(at, end), { corner: cornered && first ? -way : 0, old: bare && first ? -way : 0, two, cloth }); n++; if (open) painted(g, at, -way, built, two)
      const gap = n === 3 ? 4.4 : far > 45 && chance() < 0.3 ? 3 + chance() * 4 : 0; open = gap > 0 && Math.abs(to - end) > gap + 6; if (open) { yard(g, Math.min(end, end + way * gap), Math.max(end, end + way * gap)); flue(g, end, way, built) } at = end + way * gap
    }
  }
  const E = Math.PI / 2
  const swStreet = frame(-18.2, 0, E), swLeft = frame(0, -14.6, Math.PI), neStreet = frame(0.1, 0, -E), neRight = frame(0, -33.8, 0)
  row(swStreet, 14.6, -168, true); row(swLeft, 36.2, 172)      // south-west corner, both its streets
  row(neStreet, -33.8, -172, true); row(neRight, 18.1, 160)    // north-east corner, the one that shades the right street
  { // past the far block the photo shows only a low pale shed, so the next tall fronts start where they are out of its frame
    const g = frame(-18.2, 0, E); box(g, 107, 121, 0, 3.3, -13, -1.5, M.farCream); box(g, 106.6, 121.4, 3.3, 3.6, -13.4, -0.9, M.farGrey); solid(g, 107, 121, -13, -1.5)
    row(g, 125, 172)
  } row(frame(0, -33.8, 0), -39.2, -172)   // beyond what the photo shows on its own block
  row(frame(0.1, 0, -E), 26, 168, false, true); row(frame(0, -15.5, Math.PI), -34, -160, false, true) // past the open gravel lot
  { // the painted walls: three signs in one picture, all of them in one mesh. Lime and lead paint, gone first from the edges of the bricks
    // (the fourth is the photo's own: what is left of a word on the far block's side wall, half of it behind the photo's awning)
    const face = -onRight(3520, 2000)[0], put = (px, py) => { const q = hit(px, py, 'z', face); return [q.x + 18.2, q.y] }, [ends] = put(3503, 2310), [half] = put(3420, 2310)
    ghosts.push({ g: rightF, u: -face - 0.012, way: -1, v0: put(3460, 2338)[1], v1: put(3460, 2284)[1], w0: ends, w1: ends + 2 * (half - ends), kind: 3 })
    const c = document.createElement('canvas'); c.width = 560; c.height = 560; const p = c.getContext('2d'); p.scale(0.875, 0.875); p.textAlign = 'center'; p.textBaseline = 'middle'
    const text = (s, y, size, hue, wide = 590) => { p.fillStyle = hue; p.font = `bold ${size}px Georgia, serif`; p.fillText(s, 320, y, wide) }
    p.fillStyle = 'rgba(38,48,62,.44)'; p.fillRect(4, 4, 632, 152); text('FLOUR & FEED', 58, 84, 'rgba(222,208,180,.62)'); text('HAY · GRAIN · SALT', 125, 40, 'rgba(222,208,180,.54)')
    p.fillStyle = 'rgba(222,212,190,.50)'; p.fillRect(4, 164, 632, 152); text('OVERALLS', 218, 88, 'rgba(104,30,24,.78)'); text('THAT WEAR LIKE IRON', 285, 38, 'rgba(40,36,40,.72)')
    text('ROOT BEER', 372, 92, 'rgba(230,218,192,.72)'); text('ICE COLD  5¢', 442, 46, 'rgba(214,176,92,.72)'); text('RESTAURANT', 562, 118, 'rgba(206,188,168,.36)', 630)
    p.globalCompositeOperation = 'destination-out'; let s = 77; const luck = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
    for (let i = 0; i < 4200; i++) { p.fillStyle = `rgba(0,0,0,${luck() * 0.6})`; p.fillRect(luck() * 640, Math.floor(luck() * 107) * 6, 5 + luck() * 18, 1 + luck() * 4.5) }
    for (let i = 0; i < 60; i++) { const x = luck() * 640, y = Math.floor(luck() * 4) * 160, r = 12 + luck() * 46, l = 40 + luck() * 120, wash_ = p.createLinearGradient(0, y, 0, y + l); wash_.addColorStop(0, `rgba(0,0,0,${0.2 + luck() * 0.4})`); wash_.addColorStop(1, 'rgba(0,0,0,0)'); p.fillStyle = wash_; p.fillRect(x, y, r, l) }          // where rain ran down it
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const at = [], up = [], uv = [], index = []; ghosts.forEach(({ g, u, way, v0, v1, w0, w1, kind }, i) => {
      const [l, r] = way > 0 ? [w0, w1] : [w1, w0], n = new THREE.Vector3(way, 0, 0).transformDirection(g.matrixWorld)          // to someone facing the wall its left is the street on one side, the yard on the other
      for (const [w, v, x, y] of [[l, v0, 0, 0], [r, v0, 1, 0], [r, v1, 1, 1], [l, v1, 0, 1]]) { at.push(...g.localToWorld(new THREE.Vector3(u, v, w)).toArray()); up.push(n.x, n.y, n.z); uv.push(x, 1 - (kind + 1 - y) / 4) }
      index.push(...[0, 1, 2, 0, 2, 3].map(k => i * 4 + k))
    })
    const g = new THREE.BufferGeometry(); for (const [name, list, k] of [['position', at, 3], ['normal', up, 3], ['uv', uv, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, k)); g.setIndex(index)
    const m = new THREE.Mesh(g, wearPhoto(new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0.08, 'THING')); m.receiveShadow = true; m.userData.keep = true; scene.add(m)
  }
  { // the far block across the side street, which the photo sees slantwise over the parked cars: openings and roofline from its
    // pixels, the shopfronts behind the cars invented to match what shows above them
    const cuts = [3520, 3687, 3870, 3985].map(x => onRight(x, 2000)[0]), hole = o => opening(onRight, o)
    const top = [[3600, 1880], [3780, 1880], [3925, 1880]].map(p => onRight(p[0], p[1])[1] - 0.45)
    const same = { floors: 2, deep: 22, stone: M.farWhite, blind: M.farBlind, pane: M.glassS }
    front(rightF, cuts[0], cuts[1], { ...same, skin: M.farBrick, side: M.farFlank, trim: M.farWhite, crown: M.farDark, below: M.farMaroon, shop: 3.65, post: M.farShop, head: M.farDark, base: M.farShop, leaf: M.farDoor, trade: 0, top: top[0],
      upstairs: [[3537, 3551, 2000, 2162], [3573, 3587, 2005, 2165], [3612, 3625, 2010, 2172], [3636, 3645, 2012, 2175], [3660, 3671, 2015, 2178]].map(hole) })
    front(rightF, cuts[1], cuts[2], { ...same, skin: M.farRed, trim: M.farWhite, crown: M.farDark, below: M.farMaroon, shop: 3.65, post: M.farPost, head: M.farDark, base: M.farMaroon, leaf: M.farDoor, trade: 3, top: top[1],
      upstairs: [[3692, 3702, 1968, 2140], [3721, 3731, 1972, 2145], [3743, 3753, 1978, 2150], [3766, 3776, 1985, 2150], [3803, 3813, 2022, 2150], [3822, 3832, 2026, 2155], [3848, 3858, 2030, 2165]].map(hole) })
    front(rightF, cuts[2], cuts[3], { ...same, skin: M.farCream, trim: M.farCream, below: M.farCream, shop: 3.75, rim: M.farDark, base: M.farPost, leaf: M.farMaroon, trade: 0, top: top[2],
      upstairs: [[3884, 3893, 2035, 2170], [3906, 3915, 2035, 2170], [3928, 3937, 2035, 2172], [3946, 3954, 2036, 2174]].map(hole) })
    { // the side wall by the gap, from its own pixels: brick teeth between two ledges under its top, a sunken panel, a vent, an iron arm with a lamp
      const u = cuts[0], on = (px, py) => { const q = hit(px, py, 'z', -u); return [q.x + 18.2, q.y] }, bar = (w0, w1, v0, v1, out, m) => box(rightF, u - out, u + 0.01, v0, v1, Math.min(w0, w1), Math.max(w0, w1), m), back = -21.9
      const v0 = on(3480, 1903)[1], v1 = on(3480, 1876)[1], step = 0.25; box(rightF, u, u + 0.32, top[0] - 0.3, v1 + 0.34, back, -0.3, M.farFlank); box(rightF, u - 0.05, u + 0.36, v1 + 0.34, v1 + 0.40, back, -0.3, M.farGrey)          // (they stand on a parapet, higher than the roof)
      bar(back, -0.02, v0 - 0.07, v0, 0.045, M.farFlank); bar(back, -0.02, v1, v1 + 0.16, 0.075, M.farFlank); for (let w = -0.1; w > back; w -= step) bar(w - 0.12, w, v0, v1, 0.06, M.farFlank)
      const [p1, t1] = on(3490, 1916), t0 = on(3490, 1938)[1], p0 = p1 - 6.2; bar(p0, p1, t1 - 0.035, t1, 0.004, M.iron); for (const w of [p0, p1 - 0.035]) bar(w, w + 0.035, t0, t1, 0.004, M.iron); bar(p0, p1, t1, t1 + 0.07, 0.035, M.farFlank)
      const [a1, b1] = on(3450, 2236), [a0, b0] = on(3400, 2254); bar(a0, a1, b0, b1, 0.006, M.iron); bar(a0 - 0.06, a1 + 0.06, b0 - 0.07, b0, 0.05, M.farWhite); for (let v = b0 + 0.05; v < b1 - 0.02; v += 0.07) bar(a0, a1, v, v + 0.02, 0.022, M.farGrey)
      const [c1, h] = on(3452, 2224), [c0] = on(3366, 2224); box(rightF, u - 0.16, u - 0.13, h - 0.015, h + 0.015, c0, c1, M.iron); for (const w of [c0 + 0.1, c1 - 0.1]) box(rightF, u - 0.15, u, h - 0.012, h + 0.012, w - 0.012, w + 0.012, M.iron)
      add(rightF, new THREE.SphereGeometry(0.075, 14, 10), M.farWhite).position.set(u - 0.145, h - 0.09, c1 - 0.06); add(rightF, new THREE.ConeGeometry(0.13, 0.09, 16, 1, true), M.iron).position.set(u - 0.145, h - 0.02, c1 - 0.06) }
    // the middle one's balcony over its door
    const b0 = onRight(3700, 2190)[0], b1 = b0 + 5.4
    box(rightF, b0, b1, 3.4, 3.58, 0, 1.5, M.farGrey); for (const v of [3.95, 4.35]) { box(rightF, b0, b1, v, v + 0.04, 1.42, 1.46, M.iron); for (const u of [b0, b1 - 0.04]) box(rightF, u, u + 0.04, v, v + 0.04, 0, 1.46, M.iron) }
    for (let u = b0; u <= b1; u += 0.16) box(rightF, u, u + 0.018, 3.58, 4.35, 1.43, 1.45, M.iron)
    // roofline: urns on the piers, a round-headed gable with two spires on the middle one
    const urn = (px, base, tip, thick = 1) => {
      const [u, v] = onRight(px, base, 0.2), h = onRight(px, tip, 0.2)[1] - v
      add(rightF, new THREE.LatheGeometry([[0.24, 0], [0.24, 0.1], [0.1, 0.18], [0.2, 0.36], [0.24, 0.5], [0.16, 0.66], [0.06, 0.74], [0.07, 0.82], [0.005, 1]].map(p => new THREE.Vector2(p[0] * thick, p[1] * h)), 16), M.farWhite).position.set(u, v, 0.05)
    }
    urn(3545, 1862, 1822); urn(3712, 1822, 1778, 0.9); urn(3768, 1812, 1770, 0.9); urn(3811, 1872, 1846); urn(3908, 1852, 1826); urn(3997, 1892, 1866)
    // flagpoles standing on the urns, and two stovepipes behind the parapet
    const rod = (p, q, w, r, m) => { const a = new THREE.Vector3(...onRight(p[0], p[1], w), w), b = new THREE.Vector3(...onRight(q[0], q[1], w), w), o = add(rightF, new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10), m); o.position.copy(a).lerp(b, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()) }
    rod([3539, 1836], [3531, 1593], 0.05, 0.028, M.iron); rod([3714, 1802], [3716, 1688], 0.05, 0.03, M.iron); rod([3717, 1802], [3729, 1682], 0.05, 0.03, M.iron); rod([3769, 1772], [3769, 1734], 0.05, 0.02, M.farWhite); rod([3385, 1862], [3385, 1807], -5, 0.085, M.farGrey); rod([3415, 1862], [3415, 1765], -5, 0.075, M.farGrey)
    const s = new THREE.Shape([[3692, 1902], [3692, 1846], [3722, 1822], [3744, 1836], [3750, 1816], [3766, 1808], [3784, 1816], [3792, 1840], [3794, 1910]].map(p => new THREE.Vector2(...onRight(p[0], p[1], 0.3))))
    add(rightF, new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false }), M.farWhite).position.z = -0.2
    const t = new THREE.Shape([[3926, 1882], [3926, 1842], [3962, 1846], [3974, 1890]].map(p => new THREE.Vector2(...onRight(p[0], p[1], 0.3))))
    add(rightF, new THREE.ExtrudeGeometry(t, { depth: 0.5, bevelEnabled: false }), M.farCream).position.z = -0.2
  }
  // the two corner blocks need a second dressed side round the corner
  shop(swLeft, 18.2, 27.2, { deep: 14, corner: -1, wall: 0, kit: 'cream', wood: 0 }); shop(swLeft, 27.2, 36.2, { deep: 14, wall: 1, kit: 'brown', wood: 0, cloth: M.ochre })
  shop(neRight, 0.1, 9.1, { deep: 14, corner: -1, wall: 2, kit: 'mustard', wood: 0 }); shop(neRight, 9.1, 18.1, { deep: 14, wall: 4, kit: 'cream', wood: 1 })

  // the open lot: a board fence across its back, a low store shed, some timber, and faded lettering on the wall beside it
  for (let x = 18.6; x < 31.8; x += 0.19) { const h = 1.75 + chance() * 0.12; box(scene, x, x + 0.17, 0, h, 23.4 + chance() * 0.02, 23.43, M.wood) }
  for (const y of [0.5, 1.4]) box(scene, 18.6, 31.8, y, y + 0.09, 23.43, 23.49, M.wood)
  solids.push({ x0: 18.4, x1: 32, z0: 23.3, z1: 23.6 })
  { // August weeds, burnt to straw, where no wheel or foot reaches: along the walls, the fence and the timber, a few out in the open.
    // A clump is a fan of single blades, each one triangle bent over at the top
    const at = [], up = [], hue = [], dry = [new THREE.Color(0.52, 0.42, 0.21), new THREE.Color(0.40, 0.33, 0.16), new THREE.Color(0.24, 0.26, 0.11), new THREE.Color(0.17, 0.21, 0.09)], tone = new THREE.Color()
    const clump = (x, z, size) => {
      if ((z > 25 && Math.abs(x - 15.58) < 0.85) || (x > 33 && Math.abs(z) < 0.85)) return                    // not through the two back doorsteps
      const green = chance() < 0.4 ? 2 : 0
      for (let i = 0, n = 14 + Math.floor(chance() * 14); i < n; i++) {
        const a = chance() * 6.283, r = chance() * size * 0.3, h = size * (0.45 + chance() * 0.75), lean = (0.15 + chance() * 0.55) * h, w = 0.004 + chance() * 0.006, bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r, side = chance() * 6.283, dx = Math.cos(side) * w, dz = Math.sin(side) * w
        const mx = bx + Math.cos(a) * lean * 0.35, mz = bz + Math.sin(a) * lean * 0.35, my = h * 0.62, tx = bx + Math.cos(a) * lean, tz = bz + Math.sin(a) * lean
        at.push(bx - dx, 0, bz - dz, bx + dx, 0, bz + dz, mx, my, mz, mx - dx * 0.8, my * 0.97, mz - dz * 0.8, mx + dx * 0.8, my * 0.97, mz + dz * 0.8, tx, h, tz)
        for (let k = 0; k < 6; k++) { up.push(0, 1, 0); tone.copy(dry[green + (i % 2)]).multiplyScalar(k < 2 ? 0.45 : 0.75 + (i % 5) * 0.1); hue.push(tone.r, tone.g, tone.b) }
      }
    }
    const along = (x0, z0, x1, z1, n, off) => { for (let i = 0; i < n; i++) { const t = chance(), away = chance() ** 2 * off; clump(x0 + (x1 - x0) * t + (x0 === x1 ? -away : 0), z0 + (z1 - z0) * t + (z0 === z1 ? -away : 0), 0.14 + chance() ** 2 * 0.42) } }
    along(33.92, -14.5, 33.92, 2.4, 62, 0.9); along(0.6, 25.9, 18, 25.9, 58, 0.9); along(18.7, 23.3, 31.8, 23.3, 56, 1.0); along(9.8, 20.8, 15.9, 20.8, 14, 0.3)
    for (let i = 0; i < 70; i++) { const x = 17 + chance() * 16.6, z = 14.5 + chance() ** 0.6 * 9; if (Math.hypot(x - 25.5, z - 21) > 1.2) clump(x, z, 0.10 + chance() ** 2 * 0.38) }          // the back corner, where nobody drives
    for (let i = 0; i < 9; i++) { const x = 6 + chance() * 25, z = 9 + chance() * 12; for (let k = 0; k < 4; k++) clump(x + chance() * 0.7, z + chance() * 0.7, 0.05 + chance() * 0.11) }
    // (each blade has a back of its own, so that it can share its shader with everything solid)
    const g = new THREE.BufferGeometry(), n = at.length / 3, index = Array.from({ length: n * 2 }, (_, i) => i < n ? i : i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1); for (const [name, list] of [['position', [...at, ...at]], ['normal', [...up, ...up.map(v => -v)]], ['color', [...hue, ...hue]]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3))
    g.setIndex(index); const m = add(scene, g, M.weed); m.castShadow = false; m.userData.keep = true
  }
  {
    const g = frame(0, 15, Math.PI); shop(g, -31, -21.5, { two: false, deep: 7, wall: 2, kit: 'cream', wood: 3 })
    for (let i = 0; i < 14; i++) box(scene, 10 + chance() * 0.3, 15 + chance() * 0.6, 0.05 + Math.floor(i / 5) * 0.09, 0.12 + Math.floor(i / 5) * 0.09, 21 + (i % 5) * 0.26, 21.22 + (i % 5) * 0.26, M.wood)
    solids.push({ x0: 9.9, x1: 15.8, z0: 20.9, z1: 22.4 })
    // and along its edges what a hardware store, a carter and a back kitchen put out and forget
    for (const [x, z, k] of [[12.2, 25.5, 1], [12.85, 25.55, 1], [12.5, 24.95, 0.94], [13.6, 25.58, 0.8]]) barrel(scene, x, 0, z, k); barrel(scene, 11.2, 0, 24.7, 1, true); solids.push({ x0: 11.9, x1: 13.9, z0: 24.6, z1: 25.97 })
    crate(scene, 9.2, 0, 25.3, 0.75, 0.48, 0.55); crate(scene, 9.98, 0, 25.34, 0.7, 0.44, 0.5); crate(scene, 9.5, 0.48, 25.36, 0.72, 0.42, 0.48); solids.push({ x0: 9.1, x1: 10.8, z0: 25.2, z1: 25.97 })
    { const tub = add(scene, new THREE.LatheGeometry([[0.001, 0.03], [0.86, 0.03], [0.88, 0.60], [0.92, 0.62], [0.92, 0.58], [0.90, 0.40], [0.915, 0.38], [0.90, 0.36], [0.89, 0.2], [0.905, 0.18], [0.89, 0.16], [0.88, 0]].reverse().map(p => new THREE.Vector2(...p)), 28), M.tin); tub.position.set(5.2, 0, 24.7); solids.push({ x0: 4.3, x1: 6.1, z0: 23.8, z1: 25.6 }) }          // a tank for watering stock
    { const g_ = new THREE.Group(); g_.position.set(7.4, 0, 25.25); g_.rotation.x = 0.155; scene.add(g_); for (const u of [-0.21, 0.17]) box(g_, u, u + 0.04, 0, 4.4, -0.035, 0.035, M.wood); for (let v = 0.3; v < 4.3; v += 0.31) box(g_, -0.2, 0.2, v, v + 0.03, -0.015, 0.015, M.wood) }          // a ladder against the wall
    for (let i = 0; i < 5; i++) { const p = add(scene, new THREE.CylinderGeometry(0.09, 0.09, 1.9, 12, 1, true).rotateZ(Math.PI / 2), M.tin); p.position.set(2.9 + (i % 2) * 0.1, i < 3 ? 0.09 : 0.25, 25.3 + (i < 3 ? i * 0.19 : 0.1 + (i - 3) * 0.19)) }          // stovepipe
    for (const z of [-2.0, -2.62, -3.3]) bin(scene, 33.55, 0, z); box(scene, 32.9, 33.9, 0, 0.75, -7.4, -5.2, M.umber); { const lid = box(scene, 32.8, 33.95, 0.80, 0.85, -7.5, -5.1, M.wood); lid.rotation.z = 0.16; lid.position.y += 0.06 } for (const [y, z] of [[0, -9.6], [0.30, -9.58], [0.60, -9.62], [0, -10.2], [0.30, -10.22]]) crate(scene, 33.35, y, z, 0.48, 0.29, 0.52); solids.push({ x0: 32.8, x1: 33.95, z0: -7.5, z1: -5.1 }, { x0: 33.2, x1: 34, z0: -10.3, z1: -9 }, { x0: 33.25, x1: 34, z0: -3.6, z1: -1.7 })
    { // a farm wagon left by the fence, its pole on the ground
      const w = new THREE.Group(); w.position.set(25.2, 0, 21.4); w.rotation.y = 0.22; scene.add(w); const b = (...q) => box(w, ...q)
      b(-1.6, 1.6, 0.80, 0.85, -0.52, 0.52, M.wood); for (const z of [-0.53, 0.49]) for (const y of [0.85, 1.03, 1.21]) b(-1.62, 1.62, y, y + 0.165, z, z + 0.035, M.green); for (const x of [-1.62, 1.585]) b(x, x + 0.035, 0.85, 1.375, -0.5, 0.5, M.green); for (const x of [-1.2, 0, 1.2]) for (const z of [-0.57, 0.53]) b(x, x + 0.06, 0.72, 1.4, z, z + 0.04, M.umber)
      for (const x of [-1.05, 1.05]) { b(x - 0.05, x + 0.05, 0.47, 0.80, -0.5, 0.5, M.umber); const r = x < 0 ? 0.56 : 0.48; b(x - 0.04, x + 0.04, r - 0.04, r + 0.04, -0.8, 0.8, M.umber)
        for (const z of [-0.74, 0.74]) { const wheel = new THREE.Group(); wheel.position.set(x, r, z); wheel.rotation.z = x * 0.7; w.add(wheel); add(wheel, new THREE.TorusGeometry(r - 0.03, 0.032, 6, 28), M.redFoot); add(wheel, new THREE.CylinderGeometry(r, r, 0.045, 28, 1, true).rotateX(Math.PI / 2), M.iron); add(wheel, new THREE.CylinderGeometry(0.075, 0.09, 0.22, 10).rotateX(Math.PI / 2), M.redFoot); for (let i = 0; i < 12; i++) { const s = add(wheel, new THREE.BoxGeometry(0.03, r - 0.08, 0.026), M.redFoot), a = i / 12 * Math.PI * 2; s.position.set(Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5, 0); s.rotation.z = -a } } }
      const pole = b(1.5, 4.3, -0.04, 0.04, -0.045, 0.045, M.umber); pole.position.y = 0.27; pole.rotation.z = -0.165; for (const [x, z] of [[24.2, 21.4], [25.2, 21.3], [26.2, 21.1]]) solids.push({ x0: x - 0.85, x1: x + 0.85, z0: z - 0.85, z1: z + 0.85 })
    }
    const c = document.createElement('canvas'); c.width = 768; c.height = 315; const p = c.getContext('2d'); p.scale(0.75, 0.75)
    p.fillStyle = 'rgba(226,214,190,.62)'; p.textAlign = 'center'; p.font = 'bold 150px Georgia, serif'; p.fillText('HARDWARE', 512, 160, 960)
    p.font = 'bold 84px Georgia, serif'; p.fillText('STOVES · PAINT · ROPE', 512, 285, 940); p.fillRect(60, 330, 904, 10)
    p.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 5200; i++) { p.fillStyle = `rgba(0,0,0,${chance() * 0.7})`; p.fillRect(chance() * 1024, Math.floor(chance() * 62) * 7, 6 + chance() * 26, 1 + chance() * 5) }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 4.3), wearPhoto(new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 0.08, 'THING'))
    sign.position.set(9.2, 5.6, 25.97); sign.rotation.y = Math.PI; sign.receiveShadow = true; sign.userData.keep = true; scene.add(sign)
  }

  // a frame house of about 1905: lapped boards on a stone footing, a gable roof, sash windows, a porch across its front (+z)
  const house = (x, z, turn) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); g.updateMatrixWorld()
    const w = 6.4 + chance() * 2, l = 8.5 + chance() * 3, h = 3.3 + chance() * 1.6, rise = w * (0.36 + chance() * 0.12), skin = pick([M.lap, M.lap, M.lap2]), roof = pick([M.shingle, M.shingle, M.trim])
    box(g, -w / 2 + 0.05, w / 2 - 0.05, 0, 0.42, -l / 2 + 0.05, l / 2 - 0.05, M.stone); box(g, -w / 2, w / 2, 0.42, h, -l / 2, l / 2, skin)
    const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, rise]].map(q => new THREE.Vector2(...q))); add(g, new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }), skin).position.set(0, h, -l / 2)
    const slope = Math.atan2(rise, w / 2), long = Math.hypot(rise, w / 2) + 0.5
    for (const side of [-1, 1]) {
      const slab = add(g, new THREE.BoxGeometry(long, 0.1, l + 0.9), roof); slab.rotation.z = -side * slope
      slab.position.set(side * Math.cos(slope) * long / 2 + side * Math.sin(slope) * 0.05, h + rise - Math.sin(slope) * long / 2 + Math.cos(slope) * 0.05, 0)
      for (const e of [-1, 1]) { const barge = add(g, new THREE.BoxGeometry(long, 0.2, 0.05), M.white); barge.rotation.z = -side * slope; barge.position.set(side * Math.cos(slope) * long / 2, h + rise - Math.sin(slope) * long / 2 - 0.05, e * (l / 2 + 0.43)) }
      for (const e of [-1, 1]) box(g, side * w / 2 - 0.07, side * w / 2 + 0.07, 0.42, h, e * l / 2 - 0.07, e * l / 2 + 0.07, M.white)
    }
    // across: the axis the window runs along; at: the wall's place on the other one; way: which side is out
    const sash = (across, at, way, c, v, wide = 0.9, high = 1.5) => {
      const b = (a0, a1, v0, v1, o0, o1, material) => across === 'x' ? box(g, a0, a1, v0, v1, at + way * o0, at + way * o1, material) : box(g, at + way * o0, at + way * o1, v0, v1, a0, a1, material)
      b(c - wide / 2, c + wide / 2, v, v + high, 0, 0.02, M.glass); b(c - wide / 2, c + wide / 2, v + high / 2 - 0.03, v + high / 2 + 0.03, 0, 0.045, M.white)
      for (const e of [-1, 1]) b(c + e * wide / 2 - 0.02, c + e * (wide / 2 + 0.11), v - 0.02, v + high, 0, 0.055, M.white)
      b(c - wide / 2 - 0.15, c + wide / 2 + 0.15, v + high, v + high + 0.15, 0, 0.075, M.white); b(c - wide / 2 - 0.15, c + wide / 2 + 0.15, v - 0.09, v, 0, 0.1, M.white)
      if (chance() < 0.7) b(c - wide / 2 + 0.03, c + wide / 2 - 0.03, v + high * (0.45 + chance() * 0.35), v + high, 0, 0.026, M.blind)
    }
    for (const e of [-1, 1]) { for (let c = -l / 2 + 1.7; c < l / 2 - 1.2; c += 2.7) sash('z', e * w / 2, e, c, 1.15); sash('x', e * l / 2, e, 0, h + rise * 0.18, 0.7, Math.min(1.1, rise * 0.45)) }
    for (const c of [-w / 4, w / 4]) sash('x', -l / 2, -1, c, 1.15)
    sash('x', l / 2, 1, -w / 4, 1.15); box(g, w / 5 - 0.45, w / 5 + 0.45, 0.45, 2.5, l / 2, l / 2 + 0.03, M.wood); for (const u of [-0.53, 0.45]) box(g, w / 5 + u, w / 5 + u + 0.08, 0.45, 2.58, l / 2, l / 2 + 0.06, M.white)
    // porch
    const deck = l / 2 + 1.9
    box(g, -w / 2 + 0.2, w / 2 - 0.2, 0.3, 0.42, l / 2, deck, M.wood); box(g, w / 5 - 0.7, w / 5 + 0.7, 0, 0.2, deck, deck + 0.35, M.wood); box(g, -w / 2 + 0.25, w / 2 - 0.25, 0, 0.3, deck - 0.12, deck - 0.08, M.white)
    for (const u of [-w / 2 + 0.3, -w / 6, w / 2 - 0.42]) { box(g, u, u + 0.12, 0.42, 2.75, deck - 0.2, deck - 0.08, M.white); box(g, u - 0.05, u + 0.17, 2.6, 2.75, deck - 0.25, deck - 0.03, M.white) }
    box(g, -w / 2 + 0.2, w / 2 - 0.2, 2.75, 2.95, deck - 0.22, deck - 0.06, M.white); const cover = add(g, new THREE.BoxGeometry(w - 0.1, 0.08, 2.35), roof); cover.position.set(0, 3.12, l / 2 + 1.02); cover.rotation.x = 0.16
    box(g, w / 6, w / 6 + 0.55, h + rise * 0.3, h + rise + 0.75, -l / 5, -l / 5 + 0.55, M.brickD)
    solid(g, -w / 2, w / 2, -l / 2, deck); if (++built_ % 4 === 0) fold()
  }
  let built_ = 0
  // two that stand near enough to walk up to, across the end of the lot's back street
  house(45, 37, -E); house(47, 53, -E)

  // the edge of town: cottonwoods and small houses, thinning out into the fields
  const clear = (x, z) => Math.abs(x + 9) > 34 && Math.abs(z + 24) > 34 && !(x > -5 && x < 60 && z > -20 && z < 70)
  const trees = [[54, 30, 11], [39.5, 46, 9.5], [53, 60, 13], [36, 62, 10]]            // these four stand round the two near houses
  for (let i = 0, made = 0; i < 900 && made < 110; i++) {
    const a = chance() * Math.PI * 2, r = 55 + 330 * chance() ** 1.4, x = -9 + Math.sin(a) * r, z = -24 - Math.cos(a) * r
    if (!clear(x, z)) continue
    made++
    if (made % 5 === 0) house(x, z, Math.floor(chance() * 4) * Math.PI / 2)
    else trees.push([x, z, 7 + chance() * 8, chance() < 0.25])
  }
  // past the last shops both streets go on between houses, each behind its bit of lawn, under rows of cottonwoods and a few poplars
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    for (let d = 184; d < 300; d += 17 + chance() * 7) {
      const back = 14 + chance() * 5
      house(-9 + end * d, side < 0 ? -30.6 - back : -18.4 + back, side < 0 ? 0 : Math.PI)
      // up the right street the photo itself looks past its last building: nothing new may stand in that gap
      if (!(end < 0 && side < 0 && d < 212)) house(side < 0 ? -14.8 - back : -3.2 + back, -24 + end * d, side < 0 ? E : -E)
    }
    for (let d = 176; d < 420; d += 9 + chance() * 6 + (d > 300 ? 8 : 0)) {
      const tall = 9 + chance() * 6, thin = chance() < 0.2
      trees.push([-9 + end * d, side < 0 ? -34 - chance() * 2 : -15 + chance() * 2, tall * (thin ? 1.25 : 1), thin])
      if (!(end < 0 && side < 0 && d < 212)) trees.push([side < 0 ? -18.2 - chance() * 2 : 0.4 + chance() * 2, -24 + end * d, 9 + chance() * 6, false])
    }
  }
  { // what a railway town on the plain is known by from far off: the grain elevator, and the water tank on its legs
    const x = -352, z = -44, roof = (w, l, h, y, cx, cz, skin) => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, h]].map(q => new THREE.Vector2(...q))); add(scene, new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }), skin).position.set(cx, y, cz - l / 2) }
    box(scene, x - 6, x + 6, 0, 15, z - 6.5, z + 6.5, M.trim); roof(12.8, 13.6, 4, 15, x, z, M.shingle); box(scene, x - 2.6, x + 2.6, 15, 21.5, z - 5, z + 5, M.trim); roof(6, 10.8, 2, 21.5, x, z, M.shingle)
    box(scene, x + 6, x + 11, 0, 4.4, z - 5, z + 5, M.trim); roof(11, 10.4, 1.6, 4.4, x + 6, z, M.shingle)
    for (const [y, dz] of [[17, -2.4], [17, 2.4]]) { box(scene, x + 2.6, x + 2.66, y, y + 1.6, z + dz - 0.5, z + dz + 0.5, M.glass) }
    const tx = 22, tz = 318; add(scene, new THREE.CylinderGeometry(3.6, 3.6, 6, 28), M.brown).position.set(tx, 21, tz); add(scene, new THREE.ConeGeometry(4, 2, 28), M.shingle).position.set(tx, 25, tz)
    for (const y of [18.6, 20, 21.6, 23.2]) add(scene, new THREE.CylinderGeometry(3.64, 3.64, 0.1, 28), M.iron).position.set(tx, y, tz)
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const leg = add(scene, new THREE.CylinderGeometry(0.17, 0.2, 18.2, 8), M.brown); leg.position.set(tx + a * 2.9, 9, tz + b * 2.9); leg.rotation.set(-b * 0.05, 0, a * 0.05) }
    for (const y of [5, 10.5, 16]) for (const a of [-1, 1]) { box(scene, tx - 3, tx + 3, y, y + 0.16, tz + a * 2.9 - 0.08, tz + a * 2.9 + 0.08, M.brown); box(scene, tx + a * 2.9 - 0.08, tx + a * 2.9 + 0.08, y, y + 0.16, tz - 3, tz + 3, M.brown) }
  }
  // fewer and taller: none within a crown's width of another
  const stand = []; for (const [x, z, h, thin] of trees) if (!stand.some(s => Math.hypot(s[0] - x, s[1] - z) < (thin || s[3] ? 8 : 13))) stand.push([x, z, Math.min(21, h * (thin ? 1.2 : 1.45)), thin])
  fold(); plantTrees(scene, add, M.brown, stand, fold); signs.finish(); real.finish(); fold()

  // pavements with their kerbs
  for (const [x0, x1, z0, z1, h] of [[-420, -14.8, -18.4, 420, 0.12], [-3.2, 420, -420, -30.6, 0.12], [-3, 1.9, 24, 420, 0.12], [32, 420, -18.4, -13.6, 0.12]]) {
    // two of them meet the crossing: there they go round the corner in a bend, as the photographed one does
    const bend = 1.6, way = x0 === -3.2 ? 1 : x1 === -14.8 ? -1 : 0
    if (way) {
      const s = new THREE.Shape(), X = way > 0 ? x0 : -x1, Z = way > 0 ? z1 : -z0, FAR_X = way > 0 ? x1 : -x0, FAR_Z = way > 0 ? z0 : -z1          // (the one is the other turned half round)
      s.moveTo(X, -FAR_Z); s.lineTo(X, -Z + bend); s.quadraticCurveTo(X, -Z, X + bend, -Z); s.lineTo(FAR_X, -Z); s.lineTo(FAR_X, -FAR_Z); s.closePath()
      const m = add(scene, new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2), M.walk); if (way < 0) m.rotation.y = Math.PI
    } else box(scene, x0, x1, 0, h, z0, z1, M.walk)
    walks.push({ x0, x1, z0, z1, h })
  }
  // nobody walks off the edge of the world
  for (const s of [[-400, -166, -400, 400], [156, 400, -400, 400], [-400, 400, -400, -166], [-400, 400, 164, 400]]) solids.push({ x0: s[0], x1: s[1], z0: s[2], z1: s[3] })
}

// sky: the photo's pale blue, lighter low down, with thin high cloud; and the dry hills round the valley
export function buildSky(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2600, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { time: { value: 0 }, noise: shared.noise },
    vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform float time; uniform sampler2D noise; ${SOFT}
      void main() {
        vec3 r = normalize(d); float up = max(r.y, 0.0);
        vec2 p = r.xz / (up + 0.18) * 1.3 + vec2(time * 0.002, 0.0);
        float c = soft(p) * 0.5 + soft(p * 2.1 + 5.0) * 0.27 + soft(p * 4.3 + 9.0) * 0.14 + soft(p * 9.1) * 0.07;
        vec3 blue = mix(vec3(0.335, 0.475, 0.765), vec3(0.28, 0.43, 0.77), smoothstep(0.0, 0.75, up));
        // paler and a little lilac opposite the sun, as the photo has it towards its left edge
        blue = mix(blue, vec3(0.47, 0.575, 0.845), 0.9 * smoothstep(0.70, 1.0, dot(normalize(r.xz + 1e-4), vec2(-0.809, -0.588))) * smoothstep(0.93, 0.55, up));          // (gone well before overhead: carried up to the zenith it ended there in a point)
        gl_FragColor = vec4(mix(blue, vec3(0.55, 0.67, 0.88), smoothstep(0.32, 0.78, c) * 0.75), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder = 1; sky.frustumCulled = false; scene.add(sky)          // after all that is solid, so that it is worked out only where it shows
  // the hills: a ring of real ground, benches first and then the range, worn into spurs and gullies, under the same sun and paled by the air
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s) }
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v }
  const S = THREE.MathUtils.smoothstep
  const tall = (x, z) => {
    const r = Math.hypot(x, z); let spur = 0, amp = 0.5; for (let o = 0, f = 1 / 420; o < 5; o++, f *= 2.1, amp *= 0.48) spur += amp * (1 - Math.abs(2 * n(x * f + 31 * o, z * f + 17 * o) - 1))
    return -3 + S(r, 860, 1300) * 50 * (0.25 + 0.95 * spur) + S(r, 1350, 2050) * 118 * (0.1 + 1.15 * spur ** 1.4) * (0.6 + 0.8 * n(x / 900 + 7, z / 900))
  }
  const round = 720, rings = 22, points = [], colours = [], index = [], up = new THREE.Vector3(), tone = new THREE.Color(), air = new THREE.Color(0.40, 0.48, 0.64)
  const grass = new THREE.Color(0.40, 0.33, 0.20), sage = new THREE.Color(0.25, 0.25, 0.17), pine = new THREE.Color(0.075, 0.10, 0.075)
  for (let k = 0; k <= rings; k++) for (let i = 0; i <= round; i++) {
    const r = 840 + 1360 * (k / rings), a = i / round * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r, y = tall(x, z); points.push(x, y, z)
    up.set(tall(x - 14, z) - tall(x + 14, z), 28, tall(x, z - 14) - tall(x, z + 14)).multiply(new THREE.Vector3(1.7, 1, 1.7)).normalize()          // a little steeper than they are: the shading of a longer day
    tone.copy(grass).lerp(sage, S(n(x / 70, z / 70), 0.35, 0.7)).lerp(pine, S(y + 60 * n(x / 55 + 3, z / 55), 95, 125) * S(-up.x * 0.5 - up.z * -0.5 + n(x / 40, z / 40), 0.35, 0.7) * 0.85)
    tone.multiplyScalar(0.34 + 0.95 * Math.max(0, up.dot(SUN))).lerp(air, 1 - Math.exp(-r / 1700)); colours.push(tone.r, tone.g, tone.b)
  }
  for (let turn = 0; turn < 2; turn++) for (let i = 0; i < round; i++) for (let k = 0; k < rings; k++) { const p = k * (round + 1) + i, q = p + round + 1; index.push(p, p + 1, q, p + 1, q + 1, q) }          // one step round after the other, and all of it twice, see around()
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3)); g.setIndex(index)
  const hills = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); scene.add(hills); around(hills, round); g.setDrawRange(0, index.length / 2)
  return { sky, hills }
}
