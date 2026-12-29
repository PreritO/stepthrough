// Sound on a phone, the same for every world. An iPhone lets a page make sound only after a plain tap, never after a drag, and walking is all drags.
// So when a world's sound is still waiting a moment into the walk, one line asks for that tap.
(() => {
  try { navigator.audioSession.type = 'playback' } catch {}          // like a film: also when the ring switch is on silent
  const Own = window.AudioContext, tell = state => dispatchEvent(new CustomEvent('sound', { detail: state })); if (!Own) return
  let ctx, line
  const hush = () => { if (!line) return; const l = line; line = null; l.style.opacity = 0; setTimeout(() => l.remove(), 900) }
  const ask = () => {
    if (ctx.state !== 'suspended' || document.hidden) return
    line = document.createElement('div'); line.textContent = matchMedia('(pointer: coarse)').matches ? 'Tap once for sound' : 'Click once for sound'
    line.style.cssText = 'position:fixed;z-index:9;left:0;right:0;bottom:max(7vh,calc(env(safe-area-inset-bottom,0px) + 14px));text-align:center;font:15px Georgia,serif;color:#fff;text-shadow:0 1px 5px rgba(0,0,0,.6);opacity:0;transition:opacity .8s;pointer-events:none'
    dispatchEvent(new Event('soundask')); document.body.append(line); requestAnimationFrame(() => requestAnimationFrame(() => { if (line) line.style.opacity = 1 })); setTimeout(hush, 12000)
  }
  window.AudioContext = class extends Own {
    constructor(...a) { super(...a); if (ctx) return; ctx = this; tell(this.state); this.addEventListener('statechange', () => { tell(this.state); if (this.state === 'running') hush() }); setTimeout(ask, 2500) }
  }
  for (const what of ['touchend', 'click', 'keydown']) addEventListener(what, () => { if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}) }, { passive: true })
})()
