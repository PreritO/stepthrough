// Hands and ears: thumbs, mouse and keys in; footsteps and the sounds of a yard behind a street out. (The hands are Dillon's, cut down.)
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
  let ctx, noise, wet, out, street, inside = 0
  const rnd = (a, b) => a + Math.random() * (b - a)
  const start = () => {
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return }
    ctx = new (window.AudioContext ?? window.webkitAudioContext)(); const rate = ctx.sampleRate, n = rate * 4; noise = ctx.createBuffer(1, n, rate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    // the yard: high plastered walls 16 m apart, open above: a few clear knocks back, then little
    const long = Math.round(rate * 0.9), yard = ctx.createBuffer(2, long, rate); for (let c = 0; c < 2; c++) { const r = yard.getChannelData(c); let y = 0; for (let i = 0; i < long; i++) { const t = i / rate, k = Math.min(0.88, 0.3 + t); y = y * k + (Math.random() * 2 - 1) * (1 - k); r[i] = y * 0.6 * Math.exp(-t * 8.5) * (t < 0.02 ? t / 0.02 : 1) } for (const [t, g] of [[0.031, 0.42], [0.047, 0.36], [0.058, 0.3], [0.083, 0.22], [0.112, 0.15]]) r[Math.round(rate * (t + c * 0.0023))] += g * 0.5 }
    out = ctx.createGain(); out.gain.value = 3; const top = ctx.createDynamicsCompressor(); top.threshold.value = -14; top.ratio.value = 6; top.attack.value = 0.002; top.release.value = 0.12; out.connect(top).connect(ctx.destination)          // (it also lifts everything by some 7 dB)
 wet = ctx.createConvolver(); wet.buffer = yard; const g = ctx.createGain(); g.gain.value = 0.7; wet.connect(g).connect(out); street = ctx.createGain(); street.gain.value = 1; street.connect(out)
    const bed = (type, hz, q, level, sway, period, to = street) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain(), l = ctx.createOscillator(), b = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; a.gain.value = level; l.frequency.value = 1 / period; b.gain.value = level * sway; l.connect(b).connect(a.gain); s.connect(f).connect(a).connect(to); s.start(0, Math.random() * 3); l.start() }
    // the city beyond the houses, air over the roofs. A phone's speaker plays next to nothing below 400 Hz: the two upper ones carry it there, reckoned to about -37 dB together
    bed('lowpass', 140, 0.5, 0.020, 0.4, 17); bed('bandpass', 560, 0.6, 0.0130, 0.6, 11); bed('bandpass', 1900, 0.6, 0.0048, 0.7, 7)
    later(bird, 3000, 9000); later(far, 6000, 20000); later(drip, 2000, 5000)
  }
  const later = (f, a, b) => setTimeout(() => { if (ctx.state === 'running' && !document.hidden) f(); later(f, a, b) }, rnd(a, b))
  const pan = v => { if (!ctx.createStereoPanner) return ctx.createGain(); const p = ctx.createStereoPanner(); p.pan.value = v; return p }
  // sparrows under the eaves
  const bird = () => { const p = pan(rnd(-0.8, 0.8)), hz = rnd(3300, 4600), many = 1 + Math.floor(rnd(0, 6)), v = rnd(0.004, 0.011); p.connect(wet); p.connect(street); let t = ctx.currentTime + 0.02; for (let i = 0; i < many; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), l = rnd(0.05, 0.09); g.gain.value = 0; o.frequency.setValueAtTime(hz * rnd(0.9, 1.1), t); o.frequency.exponentialRampToValueAtTime(hz * rnd(1.1, 1.35), t + l * 0.4); o.frequency.exponentialRampToValueAtTime(hz * rnd(0.75, 0.95), t + l); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(1e-4, t + l); o.connect(g).connect(p); o.start(t); o.stop(t + l + 0.02); t += l + rnd(0.05, 0.22) } }
  // from the street: hooves on setts, or a cart's iron tyres; now and then a horn
  const far = () => { const kind = Math.random(), p = pan(rnd(-0.6, 0.6)), t0 = ctx.currentTime; p.connect(street); if (kind < 0.6) { const n = 14 + Math.floor(rnd(0, 14)), beat = rnd(0.27, 0.34); for (let i = 0; i < n; i++) { const v = Math.sin(Math.PI * (i + 1) / (n + 1)) * 0.034; hit(i * beat + rnd(0, 0.03), 'bandpass', i % 2 ? 820 : 1050, 5, v, 0.05, p) } } else if (kind < 0.85) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 262; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2; for (const at of [0, 0.42]) { g.gain.value = 0; g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(0.006, t0 + at + 0.04); g.gain.setValueAtTime(0.006, t0 + at + 0.22); g.gain.linearRampToValueAtTime(0, t0 + at + 0.32) } o.connect(f).connect(g).connect(p); o.start(t0); o.stop(t0 + 0.9) } else for (let i = 0; i < 26; i++) hit(i * 0.09 + rnd(0, 0.04), 'bandpass', 640, 1, 0.017 * Math.sin(Math.PI * i / 26), 0.12, p) }
  const drip = () => { if (inside > 0.5 || Math.random() < 0.5) return; hit(0, 'bandpass', rnd(1500, 2300), 14, 0.030, 0.05) }          // the downpipe
  const hit = (at, type, hz, q, level, long, to) => { const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = hz * rnd(0.9, 1.1); f.Q.value = q; g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0002, t + long); s.connect(f).connect(g); g.connect(wet); g.connect(to ?? out); s.start(t, Math.random() * 3, long + 0.03) }
  let side = 1
  // a shoe on trodden earth between old setts; on the wooden stairs a hollow knock, a creak now and then; under a roof closer and duller
  const step = (up, hard) => { if (!ctx || ctx.state !== 'running') return; const k = hard ? 2.6 : 1.8; side = -side
    if (up) { hit(0, 'lowpass', 165 * (1 + side * 0.05), 1.9, 0.12 * k, 0.12); hit(0.003, 'bandpass', 560, 1.6, 0.11 * k, 0.07); hit(0.08, 'bandpass', 760, 1.6, 0.035 * k, 0.05); if (Math.random() < 0.16) creak() }
    else { hit(0, 'lowpass', 125, 1.2, 0.09 * k, 0.09); hit(0, 'bandpass', 700, 1.2, 0.055 * k, 0.06); hit(0.004, 'bandpass', 2300, 0.8, 0.030 * k, 0.06); hit(0.05, 'bandpass', 3100, 0.7, 0.014 * k, 0.07); hit(0.10 + Math.random() * 0.02, 'bandpass', 1500, 0.8, 0.020 * k, 0.06) } }
  const creak = () => { const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(rnd(60, 100), t); for (let i = 1; i < 7; i++) o.frequency.linearRampToValueAtTime(rnd(55, 120), t + 0.05 * i); f.type = 'bandpass'; f.frequency.value = rnd(640, 1100); f.Q.value = 5; g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.005, t + 0.1); g.gain.linearRampToValueAtTime(0, t + 0.3); o.connect(f).connect(g); g.connect(wet); g.connect(out); o.start(t); o.stop(t + 0.32) }
  return { start, step, under: v => { if (ctx && Math.abs(v - inside) > 0.03) { inside = v; street.gain.setTargetAtTime(1 - 0.42 * v, ctx.currentTime, 0.3) } }, sleep: () => ctx?.suspend(), wake: () => ctx?.resume() }
}
