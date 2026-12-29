// Hands and ears: thumbs, mouse and keys in; footsteps on loose boards and the quiet of a thick-walled church out. (The hands are Dillon's, cut down.)
export function buildHands(canvas) {
  const keys = new Set(), hands = { forward: 0, side: 0, turn: 0, tilt: 0, touched: false }, ring = document.createElement('div'), knob = document.createElement('div')
  ring.style.cssText = 'position:fixed;width:96px;height:96px;margin:-48px;border-radius:50%;border:1.5px solid rgba(255,240,215,.3);pointer-events:none;opacity:0;transition:opacity .2s'
  knob.style.cssText = 'position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px;border-radius:50%;background:rgba(255,240,215,.24)'; ring.append(knob); document.body.append(ring)
  let stick = null, look = null; const wake = () => { if (!hands.touched) { hands.touched = true; hands.onfirst?.() } }
  const put = (id, touch, x, y) => { if (touch && x < innerWidth / 2 && !stick) { stick = { id, x, y }; ring.style.left = x + 'px'; ring.style.top = y + 'px'; ring.style.opacity = 1; knob.style.transform = '' } else if (!look) look = { id, x, y, k: touch ? 0.26 : 0.16 } }
  const move = (id, toX, toY) => {
    if (stick?.id === id) { let x = toX - stick.x, y = toY - stick.y; const far = Math.hypot(x, y), most = 44; if (far > most) { x *= most / far; y *= most / far } knob.style.transform = `translate(${x}px,${y}px)`; hands.side = x / most; hands.forward = -y / most; hands.push = far > 80 }
    else if (look?.id === id) { hands.turn -= (toX - look.x) * look.k; hands.tilt += (toY - look.y) * look.k; look.x = toX; look.y = toY }
  }
  const up = e => { if (stick?.id === e.pointerId) { stick = null; ring.style.opacity = 0; hands.forward = hands.side = 0; hands.push = false } if (look?.id === e.pointerId) look = null }
  canvas.addEventListener('pointerdown', e => { wake(); try { canvas.setPointerCapture(e.pointerId) } catch {} put(e.pointerId, e.pointerType === 'touch', e.clientX, e.clientY) })
  addEventListener('pointermove', e => move(e.pointerId, e.clientX, e.clientY)); for (const what of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(what, up)
  // a thumb that was put down on the waiting photo is taken over as it lies
  for (const [id, { touch, x, y, toX, toY }] of window.thumbs ?? []) { put(id, touch, x, y); if (look?.id === id) { look.x = toX; look.y = toY } move(id, toX, toY) }
  hands.release = () => { for (const id of [stick?.id, look?.id]) if (id !== undefined) up({ pointerId: id }); keys.clear(); hands.turn = hands.tilt = 0 }
  matchMedia('(orientation: portrait)').addEventListener('change', hands.release); for (const what of ['touchend', 'touchcancel']) addEventListener(what, e => { if (!e.touches.length) hands.release() })
  for (const what of ['gesturestart', 'contextmenu']) addEventListener(what, e => e.preventDefault())
  addEventListener('keydown', e => { if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { keys.add(e.code); wake(); e.preventDefault() } }); addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear())
  hands.read = () => { const on = (...n) => n.some(k => keys.has(k)) ? 1 : 0; let f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + hands.forward, s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + hands.side; const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n } const out = { forward: f, side: s, run: !!on('ShiftLeft', 'ShiftRight') || !!hands.push, turn: hands.turn, tilt: hands.tilt }; hands.turn = hands.tilt = 0; return out }
  return hands
}

export function buildEars() {
  let ctx, noise, wet, out
  const start = () => {
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return }
    ctx = new (window.AudioContext ?? window.webkitAudioContext)(); const rate = ctx.sampleRate, n = rate * 4; noise = ctx.createBuffer(1, n, rate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    // the room: 7 by 20 m of plaster, wood overhead: a second and a bit, soft in the heights
    const long = Math.round(rate * 1.5), room = ctx.createBuffer(2, long, rate); for (let c = 0; c < 2; c++) { const r = room.getChannelData(c); let y = 0; for (let i = 0; i < long; i++) { const t = i / rate, k = Math.min(0.9, 0.35 + t * 0.6); y = y * k + (Math.random() * 2 - 1) * (1 - k); r[i] = y * Math.exp(-t * 4.6) * (t < 0.012 ? t / 0.012 : 1) } for (const [t, g] of [[0.017, 0.5], [0.021, 0.4], [0.031, 0.32], [0.047, 0.25], [0.071, 0.2]]) r[Math.round(rate * (t + c * 0.0017))] += g * 0.4 }
    out = ctx.createGain(); out.gain.value = 3.6; const top = ctx.createDynamicsCompressor(); top.threshold.value = -14; top.ratio.value = 6; top.attack.value = 0.002; top.release.value = 0.12; out.connect(top).connect(ctx.destination); wet = ctx.createConvolver(); wet.buffer = room; const g = ctx.createGain(); g.gain.value = 0.9; wet.connect(g).connect(out)
    const bed = (type, hz, q, level, sway, period) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(), l = ctx.createOscillator(), b = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; a.gain.value = level; l.frequency.value = 1 / period; b.gain.value = level * sway; l.connect(b).connect(a.gain); s.connect(f).connect(a).connect(out); s.start(0, Math.random() * 3); l.start() }
    bed('lowpass', 110, 0.5, 0.030, 0.4, 19); bed('bandpass', 420, 0.8, 0.012, 0.7, 13); bed('bandpass', 1500, 2.5, 0.0024, 0.9, 9)          // winter air outside, a breath of it at the shutters
    setTimeout(creak, 9000)
  }
  const hit = (at, type, hz, q, level, long, to) => { const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = hz * (0.9 + Math.random() * 0.2); f.Q.value = q; g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0002, t + long); s.connect(f).connect(g); g.connect(wet); g.connect(to ?? out); s.start(t, Math.random() * 3, long + 0.03) }
  const groan = (level, hz, long) => { const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, t); for (let i = 1; i < 7; i++) o.frequency.linearRampToValueAtTime(hz * (0.85 + Math.random() * 0.5), t + long * i / 6); f.type = 'bandpass'; f.frequency.value = 640 + Math.random() * 500; f.Q.value = 5; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + long * 0.3); g.gain.linearRampToValueAtTime(0, t + long); o.connect(f).connect(g); g.connect(wet); g.connect(out); o.start(t); o.stop(t + long + 0.05) }
  const creak = () => { if (ctx.state === 'running' && !document.hidden) { if (Math.random() < 0.6) hit(0, 'bandpass', 900 + Math.random() * 900, 6, 0.012, 0.05); else groan(0.0016, 46, 0.5) } setTimeout(creak, 14000 + Math.random() * 30000) }          // old wood, moving in the cold
  let side = 1
  // a shoe on thick loose planks over earth: a dull knock, a little of the board itself, now and then its creak; on the stairs hollower
  const step = (where, hard) => { if (!ctx || ctx.state !== 'running') return; const k = hard ? 1.5 : 1, hollow = where.y > 0.1; side = -side; const plank = 0.85 + 0.3 * Math.abs(Math.sin(Math.floor(where.x * 3.1) * 12.9 + Math.floor(where.z / 1.7) * 7.7)); hit(0, 'lowpass', (hollow ? 130 : 170) * plank, 1.8, 0.30 * k, 0.11); hit(0.002, 'bandpass', 330 * plank, 2.4, 0.17 * k, 0.07); hit(0.004, 'bandpass', 1500, 0.9, 0.060 * k, 0.035); hit(0.085 + Math.random() * 0.02, 'bandpass', 520 * plank, 1.6, 0.060 * k, 0.05); if (Math.random() < 0.10) groan(0.0045, 60 + Math.random() * 40, 0.24) }
  return { start, step, sleep: () => ctx?.suspend(), wake: () => ctx?.resume() }
}
