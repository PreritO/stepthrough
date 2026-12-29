// Hands and ears: thumbs, mouse and keys in; footsteps, wind and a distant street out.

export function buildHands(canvas) {
  const keys = new Set(), hands = { forward: 0, side: 0, run: false, turn: 0, tilt: 0, touched: false }
  const ring = document.createElement('div'), knob = document.createElement('div')
  ring.style.cssText = 'position:fixed;width:96px;height:96px;margin:-48px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);pointer-events:none;opacity:0;transition:opacity .2s'
  knob.style.cssText = 'position:absolute;left:50%;top:50%;width:36px;height:36px;margin:-18px;border-radius:50%;background:rgba(255,255,255,.28)'
  ring.append(knob); document.body.append(ring)
  let stick = null, look = null
  const wake = () => { if (!hands.touched) { hands.touched = true; hands.onfirst?.() } }
  const put = (id, touch, x, y) => {
    if (touch && x < innerWidth / 2 && !stick) {
      stick = { id, x, y }; ring.style.left = x + 'px'; ring.style.top = y + 'px'; ring.style.opacity = 1; knob.style.transform = ''
    } else if (!look) look = { id, x, y, k: touch ? 0.28 : 0.16 }
  }
  const move = (id, toX, toY) => {
    if (stick?.id === id) {
      let x = toX - stick.x, y = toY - stick.y; const far = Math.hypot(x, y), most = 44
      if (far > most) { x *= most / far; y *= most / far }
      knob.style.transform = `translate(${x}px,${y}px)`; hands.side = x / most; hands.forward = -y / most; hands.push = far > 80
    } else if (look?.id === id) { hands.turn -= (toX - look.x) * look.k; hands.tilt += (toY - look.y) * look.k; look.x = toX; look.y = toY }
  }
  const up = e => {
    if (stick?.id === e.pointerId) { stick = null; ring.style.opacity = 0; hands.forward = hands.side = 0; hands.push = false }
    if (look?.id === e.pointerId) look = null
  }
  canvas.addEventListener('pointerdown', e => { wake(); canvas.setPointerCapture(e.pointerId); put(e.pointerId, e.pointerType === 'touch', e.clientX, e.clientY) })
  // heard on the window, not the canvas: a thumb that was put down on the waiting photo goes on telling the page, and not the canvas, where it is
  addEventListener('pointermove', e => move(e.pointerId, e.clientX, e.clientY))
  for (const what of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(what, up)
  // such a thumb is taken over here, the stick from where it was put down and as far out as it is by now (index.html kept count)
  for (const [id, { touch, x, y, toX, toY }] of window.thumbs ?? []) {
    if (!touch) try { canvas.setPointerCapture(id) } catch {}
    put(id, touch, x, y); if (look?.id === id) { look.x = toX; look.y = toY } move(id, toX, toY)
  }
  // everything let go of at once: when the phone is turned (what a thumb lay on is somewhere else then), when nobody is looking, and when the last finger is off the
  // glass, should the browser have forgotten to say so of one of them. A finger that is still down does nothing more until it is put down anew
  hands.release = () => { for (const id of [stick?.id, look?.id]) if (id !== undefined) up({ pointerId: id }); keys.clear(); hands.turn = hands.tilt = 0 }
  matchMedia('(orientation: portrait)').addEventListener('change', hands.release)
  for (const what of ['touchend', 'touchcancel']) addEventListener(what, e => { if (!e.touches.length) hands.release() })
  for (const what of ['gesturestart', 'contextmenu']) addEventListener(what, e => e.preventDefault())          // two fingers don't enlarge the page, and a long press asks nothing
  addEventListener('keydown', e => { if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { keys.add(e.code); wake(); e.preventDefault() } })
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear())
  hands.read = () => {
    const on = (...names) => names.some(n => keys.has(n)) ? 1 : 0
    let f = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown') + hands.forward, s = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') + hands.side
    const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n }
    const out = { forward: f, side: s, run: !!on('ShiftLeft', 'ShiftRight') || !!hands.push, turn: hands.turn, tilt: hands.tilt }
    hands.turn = hands.tilt = 0; return out
  }
  return hands
}

export function buildEars() {
  let ctx, noise, all
  const start = () => {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return }          // (an iPhone lets sound begin when a finger is lifted, not when it is put down; and after a call it wants to be asked again)
    ctx = new (window.AudioContext ?? window.webkitAudioContext)()
    all = ctx.createGain(); all.gain.value = 3.6; const top = ctx.createDynamicsCompressor(); top.threshold.value = -14; top.ratio.value = 6; top.attack.value = 0.002; top.release.value = 0.12; all.connect(top).connect(ctx.destination)
    const n = ctx.sampleRate * 4; noise = ctx.createBuffer(1, n, ctx.sampleRate); const d = noise.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    const bed = (type, hz, q, level, sway, period) => {
      const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q
      const g = ctx.createGain(); g.gain.value = level; const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = 1 / period; a.gain.value = level * sway
      l.connect(a).connect(g.gain); s.connect(f).connect(g).connect(all); s.start(0, Math.random() * 3); l.start()
    }
    bed('lowpass', 260, 0.4, 0.05, 0.6, 9); bed('bandpass', 620, 0.5, 0.012, 0.8, 14); bed('lowpass', 90, 0.7, 0.09, 0.3, 23)
    const pass = () => {                                    // a car going by a few streets away
      if (ctx.state !== 'running') { setTimeout(pass, 9000); return }          // or they would all come at once when the page is back
      const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner?.()
      s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(140, t); f.frequency.linearRampToValueAtTime(320, t + 5); f.frequency.linearRampToValueAtTime(120, t + 11)
      g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 5); g.gain.linearRampToValueAtTime(0, t + 11); s.connect(f).connect(g)
      if (p) { p.pan.setValueAtTime(-0.8, t); p.pan.linearRampToValueAtTime(0.8, t + 11); g.connect(p).connect(all) } else g.connect(all)
      s.start(t); s.stop(t + 11.2); setTimeout(pass, 22000 + Math.random() * 40000)
    }
    setTimeout(pass, 6000); setTimeout(twitter, 2500)
  }
  // ground: 'gravel' crunches, 'walk' taps, 'road' is between the two
  const step = (ground, hard) => {
    if (!ctx) return
    const hit = (at, hz, q, level, long) => {
      const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
      s.buffer = noise; f.type = 'bandpass'; f.frequency.value = hz * (0.88 + Math.random() * 0.24); f.Q.value = q
      g.gain.value = 0; g.gain.setValueAtTime(level * (hard ? 1.5 : 1), t); g.gain.exponentialRampToValueAtTime(0.0004, t + long); s.connect(f).connect(g).connect(all); s.start(t, Math.random() * 3, long + 0.02)
    }
    if (ground === 'gravel') for (let i = 0; i < 6; i++) hit(i * 0.018 + Math.random() * 0.012, 2300 + Math.random() * 1500, 1.4, 0.080, 0.05)
    if (ground === 'walk') { hit(0, 900, 1.6, 0.14, 0.05); hit(0.07, 1500, 1.2, 0.05, 0.05) }
    if (ground === 'road') { hit(0, 520, 0.9, 0.14, 0.07); hit(0.03, 2400, 0.9, 0.035, 0.08) }
  }
  // sounds from somewhere: quieter the farther off, and from the side they are on
  const out = (level, side) => { const g = ctx.createGain(), p = ctx.createStereoPanner?.(); g.gain.value = level; if (p) { p.pan.value = side; g.connect(p).connect(all) } else g.connect(all); return g }
  const chirp = (to, t, hz) => {          // a sparrow's note goes up a little and falls off fast
    const o = ctx.createOscillator(), g = ctx.createGain(), long = 0.055 + Math.random() * 0.05; o.type = 'sine'; o.frequency.setValueAtTime(hz * 0.86, t); o.frequency.exponentialRampToValueAtTime(hz * 1.12, t + long * 0.35); o.frequency.exponentialRampToValueAtTime(hz * 0.72, t + long)
    g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + long * 0.25); g.gain.exponentialRampToValueAtTime(0.0008, t + long); o.connect(g).connect(to); o.start(t); o.stop(t + long + 0.02)
  }
  const puff = (to, t, type, hz, q, level, long) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0006, t + long); s.connect(f).connect(g).connect(to); s.start(t, Math.random() * 3, long + 0.02) }
  const twitter = () => { if (!document.hidden && ctx.state === 'running') { const to = out(0.006 + Math.random() * 0.010, Math.random() * 1.6 - 0.8), hz = 3300 + Math.random() * 1100; let t = ctx.currentTime + 0.05; for (let i = 2 + Math.floor(Math.random() * 5); i > 0; i--) { chirp(to, t, hz * (0.94 + Math.random() * 0.12)); t += 0.16 + Math.random() * 0.3 } } setTimeout(twitter, 7000 + Math.random() * 19000) }
  const far = (what, x, z, camera) => {
    if (!ctx) return; const e = camera.matrixWorld.elements, dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz), side = Math.max(-0.9, Math.min(0.9, (dx * e[0] + dz * e[2]) / Math.max(d, 1))), t = ctx.currentTime + 0.02
    if (what === 'door') {          // a screen door: its spring sings, it claps to, and once more, lighter
      const to = out(Math.min(0.5, 7 / Math.max(d, 8)) * 0.72, side), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(980, t + 0.35); o.frequency.linearRampToValueAtTime(560, t + 0.75); g.gain.value = 0; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.018, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 0.78); o.connect(g).connect(to); o.start(t); o.stop(t + 0.8)
      for (const [at, level] of [[0.80, 1], [0.93, 0.35], [1.01, 0.14]]) { puff(to, t + at, 'lowpass', 420, 0.8, level * 1.6, 0.11); puff(to, t + at, 'bandpass', 1700, 1.1, level * 0.5, 0.05) }
    } else { const to = out(0.10, side); for (let i = 0; i < 12; i++) puff(to, t + i * 0.052, 'bandpass', 900 + Math.random() * 500, 0.8, 0.55 * (1 - i / 13), 0.04); const high = out(0.016, side); for (let i = 0; i < 3; i++) chirp(high, t + 0.05 + i * 0.13, 3900 + Math.random() * 500) }
  }
  return { start, step, far, sleep: () => ctx?.suspend(), wake: () => ctx?.resume() }
}
