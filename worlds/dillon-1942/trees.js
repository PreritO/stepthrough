// Cottonwoods, elms and a few poplars in a dusty August: a trunk, limbs that fork and rise, and at their ends separate clumps of leafy
// sprays, each spray a cut-out drawn in code. Between the clumps there is sky. How much sun gets to a spray is worked out once, by
// following the way to the sun through the rest of the crown, so that every tree has one clear light side, wherever it stands.
import * as THREE from 'three'
import { AIR, HAZE, shared } from './plate.js'
import { SUN } from './measure.js'
import { DISTRICTS, district } from './light.js'
import { Pile } from './fold.js'
import { free } from './far.js'

// four sprays on one sheet: twigs with heart-shaped leaves, lit from above
function sprays(chance) {
  const c = document.createElement('canvas'); c.width = c.height = 768; const g = c.getContext('2d'); g.scale(0.75, 0.75)
  for (let k = 0; k < 4; k++) {
    g.save(); g.translate((k % 2) * 512, Math.floor(k / 2) * 512); g.beginPath(); g.rect(6, 6, 500, 500); g.clip()
    const twig = (x, y, way, long, deep) => {
      const tx = x + Math.sin(way) * long, ty = y - Math.cos(way) * long
      g.strokeStyle = '#4b4232'; g.lineWidth = 1 + deep * 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + tx) / 2 + (chance() - 0.5) * 20, (y + ty) / 2, tx, ty); g.stroke()
      if (deep) for (let i = 0; i < 4; i++) { const t = 0.3 + i * 0.22; twig(x + (tx - x) * t, y + (ty - y) * t, way + (i % 2 ? 1 : -1) * (0.45 + chance() * 0.6), long * (0.42 + chance() * 0.2), deep - 1) }
      const many = deep ? 18 : 38
      for (let i = 0; i < many; i++) {
        // dusty on top, paler where the wind has turned one over
        const t = (i + 1) / many, r = 3.6 + chance() * 3.8, tone = 0.66 + chance() * 0.44, turned = chance() < 0.12 ? 13 : 0
        g.save(); g.translate(x + (tx - x) * t + (chance() - 0.5) * 46, y + (ty - y) * t + (chance() - 0.5) * 46); g.rotate(chance() * 6.28); g.scale(1, 0.5 + chance() * 0.5)
        g.fillStyle = `rgb(${89 * tone + 8 + turned},${101 * tone + 8 + turned},${51 * tone + 4 + turned})`; g.beginPath(); g.moveTo(0, r * 1.2); g.quadraticCurveTo(-r * 1.2, 0, -r * 0.3, -r * 0.7); g.lineTo(0, -r * 0.5); g.lineTo(r * 0.3, -r * 0.7); g.quadraticCurveTo(r * 1.2, 0, 0, r * 1.2); g.fill(); g.restore()
      }
    }
    twig(256, 500, (chance() - 0.5) * 0.2, 330, 2); twig(256, 440, -0.7, 210, 1); twig(256, 440, 0.7, 210, 1); g.restore()
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

// places: [x, z, height, whether it is a poplar, a tall narrow column]
export function plantTrees(scene, add, bark, places, fold) {
  let seed = 4211, other = 977, grown = 0; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, common = chance, luck = () => { other = (other * 16807) % 2147483647; return other / 2147483647 }
  const parts = Array.from({ length: DISTRICTS }, () => [0, 1, 2, 3, 4].map(() => new Pile())), v = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), out = new THREE.Vector3(), OVER = new THREE.Vector3(0, 1, 0)
  const limb = (p, q, r0, r1, sides) => { const m = add(scene, new THREE.CylinderGeometry(r1, r0, p.distanceTo(q), sides, 1, true).rotateX(Math.PI / 2), bark); m.position.copy(p).lerp(q, 0.5); m.lookAt(q) }
  for (const [x, z, h, poplar] of places) {
    const [at, normal, uv, give, colour] = parts[district(x, z)]
    const away = Math.hypot(x + 9, z + 24), near = away < 110, mid = away < 250, tint = 0.86 + chance() * 0.34, gold = chance() * 0.16, turn = chance() * 6.283, elm = !poplar && chance() < 0.4, clumps = []
    const fork = h * (poplar ? 0.10 : elm ? 0.20 : 0.23 + chance() * 0.09), slant = h * 0.05 * chance(), foot = new THREE.Vector3(x, 0, z), crotch = new THREE.Vector3(x + Math.sin(turn) * slant, fork, z + Math.cos(turn) * slant)
    if (poplar) {
      limb(foot, new THREE.Vector3(x, h * 0.8, z), h * 0.018, h * 0.004, near ? 8 : 5)
      for (let i = 0; i < 11; i++) { const t = i / 10, a = i * 2.4 + chance(); clumps.push([x + Math.sin(a) * h * 0.022, h * (0.15 + 0.79 * t), z + Math.cos(a) * h * 0.022, h * (0.030 + 0.045 * Math.sin((0.12 + t * 0.84) * Math.PI)) * (0.85 + 0.3 * chance())]) }
    } else {
      limb(foot, crotch, h * 0.031, h * 0.0225, near ? 9 : 6); { const knee = add(scene, new THREE.SphereGeometry(h * 0.0235, near ? 9 : 6, near ? 6 : 4), bark); knee.position.copy(crotch) }          // where the limbs part it swells, and no end of the trunk shows
      const many = 6 + Math.floor(chance() * 3)
      for (let i = 0; i < many; i++) {
        // one leader, the rest leaving it at their own angle and to their own length: nothing about the outline is round
        const a = turn + i * 6.283 / many + (chance() - 0.5) * 0.9, lead = i === 0, far = lead ? 0.05 + 0.05 * chance() : elm ? 0.28 + 0.16 * chance() : 0.20 + 0.24 * chance(), rise = lead ? 0.92 - fork / h : elm ? 0.48 + 0.17 * chance() : 0.14 + 0.46 * ((i * 0.382 + chance() * 0.3) % 1)
        const way = t => new THREE.Vector3(crotch.x + Math.sin(a) * h * far * t ** (elm ? 1.5 : 0.9), fork + h * rise * t ** (elm ? 0.8 : 1.05), crotch.z + Math.cos(a) * h * far * t ** (elm ? 1.5 : 0.9)), mid_ = way(0.5), tip = way(0.95)
        limb(crotch, mid_, h * 0.0145, h * 0.0085, near ? 6 : 4); limb(mid_, tip, h * 0.0085, h * 0.003, near ? 5 : 3)
        for (const t of [0.34, 0.52, 0.72, 0.90, 1.05]) {
          if (t < 1 && chance() < 0.13) continue          // a limb lost, a hole to the sky
          const q = way(t), r = h * (0.066 + 0.056 * chance()) * (t > 1 ? 0.80 : 1); q.x += (chance() - 0.5) * h * 0.13; q.y += (chance() - 0.4) * h * 0.08; q.z += (chance() - 0.5) * h * 0.13; clumps.push([q.x, q.y, q.z, r]); if (near) limb(way(Math.min(t, 0.95) * 0.86), q, h * 0.004, h * 0.0015, 3)
        }
      }
    }
    // how much of the crown lies between a point and the light coming from s
    const through = (p, s) => { let sum = 0; for (const [a, b, c, r] of clumps) { const dx = a - p.x, dy = b - p.y, dz = c - p.z, along = dx * s.x + dy * s.y + dz * s.z; if (along < -r) continue; const off = dx * dx + dy * dy + dz * dz - along * along; if (off < r * r) { const half = Math.sqrt(r * r - off); sum += Math.min(2 * half, Math.max(0, along + half)) } } return sum }
    const thick = h * (poplar ? 0.055 : 0.110), leafy = near ? 30 : mid ? 11 : 5, inner = near ? 5 : mid ? 2 : 1, rim = near ? 18 : mid ? 6 : 0, wide = near ? 0.54 : mid ? 0.74 : 1.12
    // rim: single small twigs that stand out beyond the rest, so that a crown ends in leaves and not in the edges of cards. (By dice of their own: one more throw of the common ones would grow other trees)
    for (const [cx, cy, cz, r] of clumps) for (let i = 0; i < leafy + inner + rim; i++) {
      const deep = i >= leafy && i < leafy + inner, fine = i >= leafy + inner, chance = fine ? luck : common, a = chance() * 6.283, c = chance() * 2 - 1, s = Math.sqrt(1 - c * c); out.set(Math.sin(a) * s, c, Math.cos(a) * s)
      v.set(cx, cy, cz).addScaledVector(out, deep ? r * 0.2 : fine ? r * (0.92 + 0.30 * chance()) : r * (0.38 + 0.66 * Math.sqrt(chance()))); v.y -= (v.y - cy) * 0.2
      up.copy(out).multiplyScalar(0.7).add(new THREE.Vector3(chance() - 0.5, chance() * 0.8 - 0.25, chance() - 0.5)).normalize(); side.set(chance() - 0.5, chance() - 0.5, chance() - 0.5).cross(up).normalize()
      const cell = Math.floor(chance() * 4), u0 = (cell % 2) * 0.5, v0 = Math.floor(cell / 2) * 0.5, k = r * wide * (deep ? 1.15 : (0.7 + chance() * 0.6) * (fine ? 0.52 : 1)), sun = Math.exp(-through(v, SUN) / thick), sky = Math.exp(-through(v, OVER) / (thick * 2.6)), l = tint * (0.84 + chance() * 0.38) * (0.46 + 0.54 * sky) * (deep ? 0.6 : 1)
      for (const [p, q] of [[-1, 0], [1, 0], [1, 2], [-1, 0], [1, 2], [-1, 2]]) {
        at.push(v.x + side.x * p * k + up.x * (q - 0.8) * k, v.y + side.y * p * k + up.y * (q - 0.8) * k, v.z + side.z * p * k + up.z * (q - 0.8) * k)
        normal.push(out.x * 0.4 + SUN.x * 0.6, out.y * 0.4 + SUN.y * 0.6 + 0.25, out.z * 0.4 + SUN.z * 0.6); uv.push(u0 + (p + 1) * 0.25, v0 + q * 0.25); give.push(q * 0.5 * h * 0.006, 0.06 + 0.94 * sun); colour.push(l * (1 + gold), l, l * (1 - gold))
      }
    }
    if (++grown % 12 === 0) fold()
  }
  const map = sprays(chance), leaf = foliage(map)
  const holes = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide })
  for (const lists of parts) if (lists[0].length) {
    const g = new THREE.BufferGeometry(); [['position', 3], ['normal', 3], ['uv', 2], ['give', 2], ['color', 3]].forEach(([name, n], i) => g.setAttribute(name, new THREE.BufferAttribute(lists[i].done(), n)))
    g.computeBoundingSphere(); for (const a of Object.values(g.attributes)) a.onUpload(() => free(a.array))          // the script's own copy goes once the graphics chip has one, as in far.js
    const m = new THREE.Mesh(g, leaf); m.castShadow = true; m.userData.keep = true; m.customDepthMaterial = holes; scene.add(m)
  }
}
export function foliage(map) {
  const leaf = new THREE.MeshLambertMaterial({ map, alphaTest: 0.30, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true,
    // the picture itself stays opaque: a leaf's soft edge written into its alpha would let the page behind the canvas shine through, a pale line round every spray
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })
  leaf.onBeforeCompile = shader => {
    shader.uniforms.time = shared.time
    // lit: what light.js found out, of which only the sun counts here: what houses and other trees leave of it
    shader.vertexShader = 'uniform float time; attribute vec2 give, lit; varying float vLit;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLit = give.y * (0.10 + 0.90 * mod(-1.0 - lit.x, 128.0) / 127.0); transformed += give.x * vec3(sin(time * 1.3 + position.x + position.y * 0.7), 0.5 * sin(time * 2.1 + position.z * 1.3), sin(time * 1.1 + position.z + position.y * 0.5));`)
    // soft edges, but never a half-covered middle: sprays behind one another would all leave out the same dots, and the sky shine through
    shader.fragmentShader = 'varying float vLit;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', '{ float off_ = clamp(length(vViewPosition) / 150.0, 0.0, 1.0), least = mix(0.24, 0.07, off_); diffuseColor.a = smoothstep(least, least + clamp(fwidth(diffuseColor.a), mix(0.04, 0.25, off_), mix(0.16, 0.38, off_)), diffuseColor.a); if (diffuseColor.a < 0.02) discard; }')
    // a leaf lets the light through: both its faces take the sun as the crown does, never the back of a card
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n// (and in the depth of it one leaf lights the next, green: without that the side away from the sun was black, and its edge against the sky like cut paper)\nreflectedLight.directDiffuse *= mix(vec3(vLit) + vec3(0.190, 0.225, 0.110) * (1.0 - vLit), vec3(0.24 + 0.72 * vLit), smoothstep(50.0, 170.0, length(vViewPosition)));')
      // from far off leaves melt into one another
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, 1.6 * smoothstep(60.0, 180.0, length(vViewPosition)));')
      // seen towards the sun a crown glows yellow-green at its edges; and it sits back in the air sooner than wood or brick, softer the farther off it is
      .replace('#include <opaque_fragment>', `{ float through = pow(max(dot(normalize(-vViewPosition), normalize((viewMatrix * vec4(${SUN.toArray().map(v => v.toFixed(3)).join(', ')}, 0.0)).xyz)), 0.0), 2.0); outgoingLight += diffuseColor.rgb * vec3(0.75, 0.85, 0.25) * through * 0.6 * vLit; }
        const float toned_ = 0.0, rich_ = 0.18;
        ${HAZE}
        ${AIR}\n#include <opaque_fragment>`)
  }
  return leaf
}
