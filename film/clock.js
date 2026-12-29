// Runs inside the page before anything else. Once film.start() is called, time only moves when film.tick() says so: every picture is exactly one frame
// apart, however long it takes to draw, and the page's sound is written down for the same clock and worked out at the end.
(() => {
  const raf = window.requestAnimationFrame.bind(window), later = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window), clock = performance.now.bind(performance), date = Date.now, Offline = window.OfflineAudioContext
  let on = false, t = 0, zero = 0, n = 1e9, ctx, frames = new Map(), timers = new Map()
  window.requestAnimationFrame = f => { if (on) { frames.set(++n, f); return n } return raf(x => on ? frames.set(++n, f) : f(x)) }
  const drop = window.cancelAnimationFrame.bind(window); window.cancelAnimationFrame = i => { frames.delete(i); if (i < 1e9) drop(i) }
  window.setTimeout = (f, ms = 0, ...a) => { if (!on || typeof f !== 'function') return later(f, ms, ...a); timers.set(++n, { at: t + Math.max(0, ms), f: () => f(...a) }); return n }
  window.clearTimeout = i => { timers.delete(i); if (i < 1e9) clear(i) }
  performance.now = () => on ? t : clock(); Date.now = () => on ? date.call(Date) - clock() + t : date.call(Date)
  try { localStorage.walked = 1 } catch {}          // no line about how to walk
  HTMLCanvasElement.prototype.setPointerCapture = () => {}
  const RATE = 48000; let seconds = 30
  window.AudioContext = class extends Offline {
    constructor() { super(2, RATE * seconds, RATE); ctx = this }
    get currentTime() { return on ? (t - zero) / 1000 : 0 } get state() { return 'running' } resume() { return Promise.resolve() } suspend() { return Promise.resolve() }
  }
  const point = (what, id, x, y, on = window) => on.dispatchEvent(new PointerEvent(what, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, buttons: 1, clientX: x, clientY: y, bubbles: true }))

  // where one should be at a time: a smooth line through [seconds, x, z, yaw, pitch]
  const along = (keys, s) => {
    const i = Math.max(0, Math.min(keys.length - 2, keys.findLastIndex(k => k[0] <= s))), a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = Math.max(0, Math.min(1, (s - a[0]) / h)), slope = (j, c) => j <= 0 || j >= keys.length - 1 ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0])
    return [1, 2, 3, 4].map(c => { const m = slope(i, c) * h, k = slope(i + 1, c) * h, u2 = u * u, u3 = u2 * u; return a[c] * (2 * u3 - 3 * u2 + 1) + m * (u3 - 2 * u2 + u) + b[c] * (3 * u2 - 2 * u3) + k * (u3 - u2) })
  }
  let shot, stick, eye, off = 0, words; const from = () => shot.path[0][0], down = () => shot.touch ?? from() - 1.3
  window.film = {
    // shot: { seconds, path, touch, at, pace, k, turn, tilt, words: [[from, to, text]] }. at: begin there and not in the photo; touch: when the thumbs come down
    start(s) { shot = s; seconds = s.seconds + (s.before ?? 0) + 1; t = clock(); zero = t; on = true; for (const e of document.querySelectorAll('.photo, .wait')) e.remove(); if (s.at) world.standAt(...s.at) },
    tick(dt) {
      t += dt * 1000; const s = (t - zero) / 1000 - (shot.before ?? 0); for (const [i, w] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (w.at <= t) { timers.delete(i); w.f() }
      for (const a of document.getAnimations()) { if (a.playState === 'running') a.pause(); const end = a.effect?.getComputedTiming().endTime ?? 0, to = (+a.currentTime || 0) + dt * 1000; if (a.effect?.target?.className === 'print' && shot.grow) continue; if (to >= end && a.effect?.target?.className !== 'print') a.finish(); else a.currentTime = Math.min(to, end) }
      shot.path ? walk(s, dt) : shot.wall?.(s, dt); say(s)
      const all = [...frames.values()]; frames.clear(); for (const f of all) f(t); return shot.path ? off : 0
    },
    // the sound, as 16 bit stereo in base64
    async sound() {
      if (!ctx) return null; const b = await ctx.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), o = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767 }
      const u = new Uint8Array(o.buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t)
    }, along
  }
  // two thumbs that keep to the line: the left one walks, the right one looks
  function walk(s, dt) {
    const c = document.querySelector('canvas'), X = innerWidth * .2, Y = innerHeight * .8, path = shot.path
    if (!stick && s >= down()) { point('pointerdown', 11, X, Y, c); point('pointerdown', 12, innerWidth * .8, Y, c); stick = [X, Y]; eye = [innerWidth * .8, Y, path[0][3], path[0][4]] }
    if (!stick || s < from()) return
    const want = along(path, s), next = along(path, s + dt), here = { yaw: eye[2], ...world.where() }, a = here.yaw * Math.PI / 180, vx = (next[0] - want[0]) / dt + (want[0] - here.x) * 3, vz = (next[1] - want[1]) / dt + (want[1] - here.z) * 3
    let f = (Math.sin(a) * vx - Math.cos(a) * vz) / shot.pace, r = (Math.cos(a) * vx + Math.sin(a) * vz) / shot.pace; const n = Math.hypot(f, r); if (n > 1) { f /= n; r /= n } if (n < .04) f = r = 0
    off = Math.max(off, Math.hypot(want[0] - here.x, want[1] - here.z)); point('pointermove', 11, stick[0] + r * 44, stick[1] - f * 44)
    const yaw = next[2] - eye[2] + (eye[2] - here.yaw) * .04, pitch = next[3] - eye[3]; eye[2] = next[2]; eye[3] = next[3]; eye[0] += yaw / shot.k * shot.turn; eye[1] += pitch / shot.k * shot.tilt; point('pointermove', 12, eye[0], eye[1])
  }
  // words over the picture, like the Pluck film's
  function say(s) {
    const now = (shot.words ?? []).find(w => s >= w[0] && s < w[1]); if (!words) { words = document.createElement('div'); words.style.cssText = 'position:fixed;z-index:99;left:50%;top:30px;transform:translateX(-50%);padding:10px 18px 11px;border-radius:21px;background:rgba(28,26,26,.62);color:#fff;font:600 17px/1.2 -apple-system,system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;opacity:0;pointer-events:none'; document.body.append(words) }
    if (now) { words.textContent = now[2]; words.style.opacity = Math.max(0, Math.min(1, (s - now[0]) / .3, (now[1] - s) / .3)) } else words.style.opacity = 0
  }
})()
