// What stands in one's way: convex outlines seen from above, [x, d], each with the distance people keep from it.
import { clamp } from './measure.js'

export const solids = []
export const ccw = l => { let s = 0; l.forEach(([x, y], i) => { const [X, Y] = l[(i + 1) % l.length]; s += x * Y - X * y }); return s < 0 ? [...l].reverse() : l }
// how far a place is outside a convex outline (inside: less than 0)
export const outside = (l, x, d) => { let most = -1e9, near = 1e9; for (let i = 0; i < l.length; i++) { const [ax, ay] = l[i], [bx, by] = l[(i + 1) % l.length], ex = bx - ax, ey = by - ay, m = Math.hypot(ex, ey), s = ((x - ax) * ey - (d - ay) * ex) / m, t = clamp(((x - ax) * ex + (d - ay) * ey) / (m * m)); most = Math.max(most, s); near = Math.min(near, Math.hypot(x - ax - ex * t, d - ay - ey * t)) } return most > 0 ? near : most }
export const solid = (outline, keep = 0.5) => solids.push([ccw(outline), keep])
export const nearSolid = (x, d) => { let g = 9; for (const [l] of solids) g = Math.min(g, outside(l, x, d)); return g }
