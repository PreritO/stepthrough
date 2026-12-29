// What a visit was like, noted on the Mac that serves the world and nowhere else: how smoothly it ran and where, whether its sound was on, how long it took to open, what went wrong.
// No names, no addresses, no pictures. bin/pull-logs shows it.
(() => {
  const name = location.pathname.replace(/\/[^/]*$/, '').split('/').pop(), id = Math.random().toString(36).slice(2, 8), lines = []
  const put = (what, more) => { if (lines.length < 200) lines.push({ id, name, at: +(performance.now() / 1000).toFixed(1), what, ...more }) }
  const send = () => { if (lines.length) navigator.sendBeacon('/visit', JSON.stringify(lines.splice(0))) }
  put('open', { width: innerWidth, height: innerHeight, dots: devicePixelRatio, how: performance.getEntriesByType('navigation')[0]?.type, agent: navigator.userAgent })
  addEventListener('error', e => put('error', { text: String(e.message ?? 'could not load ' + (e.target?.src ?? e.target?.href)).slice(0, 300) }), true)
  addEventListener('unhandledrejection', e => put('error', { text: String(e.reason?.stack ?? e.reason).slice(0, 300) }))
  for (const k of ['error', 'warn']) { const was = console[k]; console[k] = (...a) => { put(k, { text: a.join(' ').slice(0, 300) }); was.apply(console, a) } }
  addEventListener('webglcontextlost', () => { put('graphics lost'); send() }, true)
  let sound = 'none'; addEventListener('sound', e => { sound = e.detail; put('sound', { text: sound }) }); addEventListener('soundask', () => put('sound', { text: 'asked for a tap' }))          // home/ears.js says so
  let last = 0, since = 0, n = 0, slow = 0, worst = 0, ready = false
  const sum = () => { if (n > 20) { const w = window.world?.where?.() ?? {}; put('ran', { fps: Math.round(n * 1000 / (last - since)), slow, worst: Math.round(worst), x: w.x, z: w.z, yaw: w.yaw, sound }) } n = slow = worst = 0; since = last }
  requestAnimationFrame(function tick(now) {
    requestAnimationFrame(tick); if (!ready) { if (!window.world?.ready) return; ready = true; const got = performance.getEntriesByType('resource').filter(r => r.responseEnd); put('ready', { times: window.world.times, kb: Math.round(got.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024), loaded: got.sort((a, b) => b.duration - a.duration).slice(0, 4).map(r => `${r.name.split('/').pop()} ${Math.round(r.startTime)}-${Math.round(r.responseEnd)}`) }); since = last = now; return }
    if (!last) { since = last = now; return }
    const took = now - last; last = now; n++; if (took > 25) slow++; if (took > worst) worst = took; if (now - since > 5000) { sum(); send() }
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { sum(); put('away'); send(); last = 0 } else put('back') })
  addEventListener('pagehide', () => { put('left'); send() })
  setTimeout(send, 3000)
})()
