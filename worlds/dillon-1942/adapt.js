// Eyes that get used to the shade. A few times a second some dozens of looks are followed from the visitor into the view, over a coarse
// map of how high things stand, to see how much of it lies in shade. When nearly all does, the lens opens by up to a stop, or not
// quite a stop and a half where there is no sky in the view either, over a second or two, and closes again in the sun. In the photo's own view, and wherever the sun has a fair share of the picture, it stays
// exactly as it was: 1.
import * as THREE from 'three'
import { SUN } from './measure.js'

// opened up, film keeps something in its brightest parts: they bend over towards white instead of being cut off. At 1 nothing changes
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  if (toneMappingExposure <= 1.0) return color;
  float toe = 0.016 * min(toneMappingExposure - 1.0, 1.0);          // and what was black stays black: without this an open lens lays a grey veil over it, which the photo has nowhere
  vec3 c = max(color, 0.0) * toneMappingExposure; c *= c * (1.0 + toe) / (c + toe); vec3 over = max(c - 0.55, 0.0) / 0.45; return mix(c, min(c, 0.55 + 0.45 * (1.0 - exp(-over * 0.9))), min((toneMappingExposure - 1.0) * 2.5, 1.0));
}`)

const N = 512, HALF = 210, MOST = 1.0, MORE = 0.7
export function lightMeter(heights) {          // heights: from plate.js, low things' top, 25.5 less their bottom, high things' top, 25.5 less their bottom
  const at = (x, z) => { const i = Math.floor(((x + 9) / HALF * 0.5 + 0.5) * N), j = Math.floor(((z + 24) / HALF * 0.5 + 0.5) * N); return i < 0 || j < 0 || i >= N || j >= N ? -1 : (j * N + i) * 4 }
  // what starts at the ground is solid all the way up, as it is for the light in plate.js: from above a plain house shows only its roof and its floor
  // y to up: the stretch of height one step crosses; an awning is a sheet with no thickness, and a step that asked only at its end would pass through it
  const solid = (k, y, up) => k >= 0 && (heights[k + 1] > 252 && Math.max(heights[k], heights[k + 2]) > Math.max(3, up * 10) || (heights[k] / 10 >= y && 25.5 - heights[k + 1] / 10 <= up && heights[k] > 3) || (heights[k + 2] / 10 >= y && 25.5 - heights[k + 3] / 10 <= up && heights[k + 2] > 0))
  const sunny = (x, y, z) => { for (let h = 0.35, was = 0.1; h < 16; was = h, h += 0.3) { const s = h / SUN.y; if (solid(at(x + SUN.x * s, z + SUN.z * s), y + was, y + h)) return false } return true }
  const way = new THREE.Vector3(), q = new THREE.Quaternion()
  return Object.assign(camera => {
    camera.updateMatrixWorld(); camera.getWorldQuaternion(q); const { x, y, z } = camera.position, high = Math.tan(camera.fov * Math.PI / 360), wide = high * camera.aspect; let sun = 0, shade = 0, open = 0
    for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) {
      const w = 1.25 - 0.5 * Math.max(Math.abs(i) / 4, Math.abs(j) / 3); way.set(i / 4.4 * wide, j / 3.4 * high, -1).normalize().applyQuaternion(q)
      let lit = null, px = x, py = y, pz = z
      for (let t = 0.25; t < 70; t += 0.25 + t * 0.035) {
        const nx = x + way.x * t, ny = y + way.y * t, nz = z + way.z * t
        if (ny < 0.12) { const s = way.y < -1e-4 ? (0.15 - y) / way.y : t; lit = sunny(x + way.x * s, 0.15, z + way.z * s); break }
        if (solid(at(nx, nz), Math.min(py, ny), Math.max(py, ny))) { lit = sunny(px, py, pz); break }
        px = nx; py = ny; pz = nz
      }
      if (lit === null) { sun += w * 0.35; open += w * 0.35 } else if (lit) sun += w; else shade += w          // open sky, or something far off, is bright, but nobody sets the lens by it
    }
    // before a front in full shade that fills the view it opens a little further still; not with sky in the picture, which would bleach
    const part = shade / (sun + shade), s = Math.min(1, Math.max(0, (part - 0.70) / 0.28)), deep = Math.min(1, Math.max(0, (part - 0.90) / 0.09)) * Math.max(0, 1 - open / (sun + shade) * 40); return 1 + MOST * s * s * (3 - 2 * s) + MORE * deep * deep * (3 - 2 * deep)
  }, { sunny })
}
