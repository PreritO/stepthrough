// Where one can walk: how much room there is at a place, and how high the ground is. Solids are convex outlines seen from above, [x, d], each with the distance people keep
// from it. The stairs and their landing are a second level, entered at the foot only.
import { A, B, BE, H, L, PASS, R, STAIR, clamp, ground, lerp, soft } from './measure.js'
import { LANDING, STEP } from './yard.js'
import { ccw, outside, solid, solids } from './solids.js'

const xd = p => [p[0], -p[2]]
// a stretch of a wall, thick to its back
export const block = (w, u0, u1, back, keep, out = 0) => solid([w.at(u0, 0, out), w.at(u1, 0, out), w.at(u1, 0, -back), w.at(u0, 0, -back)].map(xd), keep)

export function closeOff() {
  block(A, -8, 1.8, 0.5, 0.8); block(A, 1.8, 2.5, 0.5, 0.40); block(A, 5.97, 6.95, 0.5, 0.52)        // the shed's front with the garage's mouth between
  block(H, -1, PASS.u0, 1, 0.9); block(H, PASS.u1, 17, 1, 0.9); block(H, PASS.u0 - 1, PASS.u0, PASS.long, 0.6, -0.3); block(H, PASS.u1, PASS.u1 + 1, PASS.long, 0.6, -0.3); block(H, PASS.u0 - 1, PASS.u1 + 1, PASS.long + 1, 0.55, -PASS.gate)
  block(L, -1, 17, 1, 0.9); block(R, 0, 14, 1, 0.9)
}
const FOOT = STEP.first + (STEP.n - 1) * STEP.run, WIDE = 0.95
export const onStairs = (x, z) => { const u = STAIR.along(x, z), w = STAIR.out(x, z); return { u, w, corridor: Math.min(-w - 0.36, w + WIDE - 0.34, FOOT + 0.75 - u, u + 0.12) } }
const landing = ccw(LANDING)
// the room there is at a place; up: whether one is on the stairs
export function room(x, z, up) {
  const s = onStairs(x, z), d = -z; if (up) return Math.max(s.corridor, -outside(landing, x, d) - 0.27)
  let g = 1e9; for (const [l, keep] of solids) g = Math.min(g, outside(l, x, d) - keep)
  const a = B.along(x, z) - BE, o = B.out(x, z); g = Math.min(g, (a <= 0 ? o : Math.hypot(a, Math.max(0, o))) - lerp(0.45, 0.9, clamp((s.u - FOOT - 0.2) / 1.0)))          // B up to its end, closer beside the stairs' foot
  const box = Math.max(s.u - FOOT - 0.05, s.w); g = Math.min(g, (box > 0 ? Math.hypot(Math.max(0, s.u - FOOT - 0.05), Math.max(0, s.w)) : box) - 0.42)          // the stairs' side
  return Math.max(g, s.u > FOOT - 0.25 ? s.corridor : -1)
}
export const isUp = (x, z, y) => { const s = onStairs(x, z); return y > 0.5 || (s.corridor > -0.05 && s.u < FOOT) }
export function floorAt(x, z, up) {
  const g = ground(x, z); if (!up) return g; const s = onStairs(x, z); if (s.u <= STEP.first - STEP.run || s.w > -0.02) return STEP.top
  const k = (s.u - STEP.first) / STEP.run + 1, i = Math.floor(k), f = k - i; return Math.max(g, STEP.top - STEP.rise * (i + soft(clamp((f - 0.35) / 0.65))))
}
