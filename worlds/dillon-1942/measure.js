// The photo's camera, and the way from a photo pixel to a point in the world. Working in PLAN.md.
import * as THREE from 'three'

export const PHOTO = { w: 4096, h: 3072, f: 5574, cx: 2048, horizon: 2362, eye: 1.6, yaw: -29 }
const a = PHOTO.yaw * Math.PI / 180
const ahead = [Math.sin(a), -Math.cos(a)], right = [Math.cos(a), Math.sin(a)]

// planes of the main block
export const FX = -18.2      // right façade, faces +x, runs along -z
export const FZ = -33.8      // left façade, faces +z, runs along -x
export const KERB = 0.1       // 0.14 on the left street, 0.08 along the right one

export function ray(px, py) {
  const s = (px - PHOTO.cx) / PHOTO.f, u = (PHOTO.horizon - py) / PHOTO.f
  return new THREE.Vector3(ahead[0] + s * right[0], u, ahead[1] + s * right[1])
}
// where the line of sight through a pixel meets the plane axis = at
export function hit(px, py, axis, at) {
  const r = ray(px, py), t = (at - (axis === 'y' ? PHOTO.eye : 0)) / r[axis]
  return new THREE.Vector3(r.x * t, PHOTO.eye + r.y * t, r.z * t)
}
// the same for any upright plane through point p with level normal n
export function hitPlane(px, py, p, n) {
  const r = ray(px, py), t = (p.x * n.x + p.z * n.z) / (r.x * n.x + r.z * n.z)
  return new THREE.Vector3(r.x * t, PHOTO.eye + r.y * t, r.z * t)
}
// height of a pixel seen on something standing at world x, z
export function heightAt(py, x, z) {
  return PHOTO.eye + (PHOTO.horizon - py) / PHOTO.f * (x * ahead[0] + z * ahead[1])
}
// metres per photo pixel at world x, z
export const scaleAt = (x, z) => (x * ahead[0] + z * ahead[1]) / PHOTO.f

// aspect: the window's shape; the photo fills it, cropped about its middle. t: 0 the photo's view, 1 an ordinary eye of
// half-height tall (a tangent), looking level but tipped up by tip degrees
export function photoCamera(camera, aspect = PHOTO.w / PHOTO.h, t = 0, tall = 0.5, tip = 0) {
  const n = 0.1, k = n / PHOTO.f, wide = aspect >= PHOTO.w / PHOTO.h
  const w = (wide ? PHOTO.w : PHOTO.h * aspect) / 2, h = (wide ? PHOTO.w / aspect : PHOTO.h) / 2, mix = (p, q) => p + (q - p) * t
  const low = PHOTO.horizon - PHOTO.h / 2 - (aspect >= 2 ? (PHOTO.h / 2 - h) * 0.44 : 0)          // a phone held sideways: rather less sky than no pavement. index.html lays the photo the same way
  camera.position.set(0, PHOTO.eye + 0.05 * t, 0)
  camera.rotation.set(tip * t * Math.PI / 180, -a, 0, 'YXZ')
  camera.near = n; camera.far = 3000
  camera.projectionMatrix.makePerspective(mix(-w * k, -tall * aspect * n), mix(w * k, tall * aspect * n), mix((low + h) * k, tall * n), mix((low - h) * k, -tall * n), n, camera.far)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
}

// towards the sun: yaw 126, 38 degrees high
const sy = 126 * Math.PI / 180, se = 38 * Math.PI / 180
export const SUN = new THREE.Vector3(Math.sin(sy) * Math.cos(se), Math.sin(se), -Math.cos(sy) * Math.cos(se))
