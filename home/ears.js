// Help that is the same for every world: how to walk, and sound on a phone.
// Who has never walked, and does nothing once the world is there, is told how. (A world may say it itself.)
(() => {
  try { if (localStorage.walked) return } catch {}
  let line, timer, done; const gone = () => { if (done) return; done = true; clearTimeout(timer); try { localStorage.walked = 1 } catch {} if (line) { line.style.opacity = 0; setTimeout(() => line.remove(), 900) } }
  const wait = () => { if (window.world?.ready) timer = setTimeout(show, 4500); else timer = setTimeout(wait, 300) }
  const show = () => {
    const words = matchMedia('(pointer: coarse)').matches ? 'Left thumb walks, right thumb looks' : 'WASD or arrows to walk, drag to look'; if (document.body.textContent.includes(words)) return
    line = document.createElement('div'); line.textContent = words
    line.style.cssText = 'position:fixed;z-index:9;left:0;right:0;bottom:max(7vh,calc(env(safe-area-inset-bottom,0px) + 14px));text-align:center;font:15px Georgia,serif;color:#fff;text-shadow:0 1px 5px rgba(0,0,0,.6);opacity:0;transition:opacity .8s;pointer-events:none'
    document.body.append(line); requestAnimationFrame(() => requestAnimationFrame(() => { line.style.opacity = 1 }))
  }
  wait(); let far = 0; addEventListener('pointermove', e => { if (window.world?.ready && (e.buttons || e.pointerType === 'touch') && (far += Math.hypot(e.movementX, e.movementY)) > 40) gone() }, { passive: true }); addEventListener('keydown', e => { if (window.world?.ready && /^(Key[WASD]|Arrow)/.test(e.code)) gone() })
})();
// An iPhone lets a page make sound only after a plain tap, never after a drag, and walking is all drags.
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
