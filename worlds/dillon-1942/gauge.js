// Only for checking, never for a visitor: what colour a spot of the world has on the screen, next to what the photo has at the same spot. Asked for by giving
// setView() more numbers after the angle: x, y, z and half a width in metres, for each spot. Writes one line for a view: middle colour, darkest and brightest tenth
import * as THREE from 'three'
import { PHOTO } from './measure.js'

let asked = null, photo = null
const a = PHOTO.yaw * Math.PI / 180, ahead = [Math.sin(a), -Math.cos(a)], right = [Math.cos(a), Math.sin(a)]
const inPhoto = async () => {
  if (photo) return photo; const i = new Image(); i.src = 'reference.jpg'; await i.decode(); const c = document.createElement('canvas'); c.width = PHOTO.w; c.height = PHOTO.h
  photo = c.getContext('2d', { willReadFrequently: true }); photo.drawImage(i, 0, 0); return photo
}
const sum = d => {
  const n = d.length / 4, m = [0, 0, 0], l = []; for (let i = 0; i < d.length; i += 4) { for (let k = 0; k < 3; k++) m[k] += d[i + k]; l.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) }
  l.sort((p, q) => p - q); return `${m.map(v => Math.round(v / n)).join(',')} (${Math.round(l[Math.floor(n * 0.1)])}-${Math.round(l[Math.floor(n * 0.9)])})`
}
// (or a single number instead of a spot: then it says how much of the whole picture is darker than that, of 1, and how much of the photo is)
const darker = (d, than) => { let n = 0, all = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 2] > 120 && d[i + 2] > d[i] + 14) continue; all++; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < than * 255) n++ } return (n / all * 100).toFixed(1) + ' % of all but the sky' }
// (a second number: so many seconds later, to see what clouds do)
export const later = { by: 0 }
export const ask = (spots, name) => { later.by = spots.length === 2 ? spots.pop() : 0; if (spots.length > 3 || spots.length === 1) { asked = { at: performance.now() + 420, spots, name }; inPhoto() } }
export function answer(renderer, camera) {          // right after a picture was drawn, while it is still there
  if (!asked || performance.now() < asked.at) return; const { spots, name } = asked, gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, here = []; asked = null
  if (spots.length === 1) { const d = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, d); inPhoto().then(g => console.warn(`GAUGE ${name}: darker than ${spots[0]}: ${darker(d, spots[0])} photo ${darker(g.getImageData(0, 0, PHOTO.w, PHOTO.h).data, spots[0])}`)); return }
  for (let i = 0; i + 3 < spots.length; i += 4) {
    const p = new THREE.Vector3(spots[i], spots[i + 1], spots[i + 2]), far = p.distanceTo(camera.position), q = p.clone().project(camera), r = Math.max(2, spots[i + 3] * H / 2 * camera.projectionMatrix.elements[5] / far), x = (q.x * 0.5 + 0.5) * W, y = (q.y * 0.5 + 0.5) * H
    const x0 = Math.max(0, Math.round(x - r)), y0 = Math.max(0, Math.round(y - r)), w = Math.min(W, Math.round(x + r)) - x0, h = Math.min(H, Math.round(y + r)) - y0
    if (q.z > 1 || w < 2 || h < 2) { here.push('not in view'); continue } const d = new Uint8Array(w * h * 4); gl.readPixels(x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); here.push(sum(d))
  }
  inPhoto().then(g => console.warn(`GAUGE ${name}: ` + here.map((t, i) => {
    const [x, y, z, r] = spots.slice(i * 4), d = x * ahead[0] + z * ahead[1], u = PHOTO.cx + PHOTO.f * (x * right[0] + z * right[1]) / d, v = PHOTO.horizon - PHOTO.f * (y - PHOTO.eye) / d, k = Math.max(1, Math.round(r * PHOTO.f / d))
    return `${t} photo ${u > k && v > k && u < PHOTO.w - k && v < PHOTO.h - k ? sum(g.getImageData(Math.round(u) - k, Math.round(v) - k, 2 * k, 2 * k).data) : '-'}`
  }).join(' | ')))
}
