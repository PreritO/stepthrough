// A phone that is locked, or shows another app, may take the drawing surface away, and now and then the whole page. What was on the graphics chip is gone then, and far.js
// has let go of the script's own copies. So the page is loaded anew, and opens where the visitor stood, looking the same way: behind the last picture they saw, if
// there was time to keep one, else behind the photo. index.html reads the note this leaves, main.js takes the visitor back
const NAME = 'dillon-1942', OFTEN = 3          // so many times within a minute, and then it waits to be touched
const keep = note => { for (const n of [note, { ...note, picture: undefined }]) try { sessionStorage.setItem(NAME, JSON.stringify(n)); return } catch {} }          // (without the picture, if that is too large)
export const forget = () => { try { sessionStorage.removeItem(NAME) } catch {} }

// here: where the visitor is, or nothing while the photo is still up; paint: draws one picture; sleep, wake: for what else has to stop while nobody is looking
export function comeBack(canvas, { here, paint, sleep, wake }) {
  let last = {}, lost = false, leaving = false; const before = window.back ?? {}, times = () => (before.times ?? []).filter(t => Date.now() - t < 60000)
  const place = () => window.world?.ready ? here() : { x: before.x, z: before.z, yaw: before.yaw, pitch: before.pitch, picture: before.picture }
  const again = () => { leaving = true; location.reload() }
  const picture = () => {
    if (!window.world?.ready) return
    try { const c = document.createElement('canvas'), k = Math.min(1, innerWidth * 1.5 / canvas.width); c.width = canvas.width * k; c.height = canvas.height * k; paint(); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8) } catch {}
  }
  const cover = (src, say) => {
    const d = document.createElement('div'); d.className = 'photo'; d.innerHTML = '<div style="animation:none"><img alt=""></div>'; d.querySelector('img').src = src ?? 'tex/first.jpg'; document.body.append(d)
    if (say) { const line = document.createElement('div'); line.className = 'wait'; line.textContent = say; document.body.append(line) }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { sleep(); if (!lost) { last = { picture: picture(), ...place() }; keep({ ...last, times: times() }) } }
    else if (lost) again(); else { if (window.world?.ready) forget(); wake() }
  })
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); if (lost) return; lost = true; sleep(); const many = [...times(), Date.now()], now = { picture: last.picture, ...place() }; if (!document.hidden) delete now.picture; keep({ ...now, times: many })
    cover(now.picture, many.length > OFTEN && 'Touch the photo to step in again'); if (document.hidden) return
    if (many.length > OFTEN) addEventListener('pointerup', again, { once: true }); else setTimeout(again, 80)
  })
  // whoever goes away or loads the page anew by hand begins at the photo again
  addEventListener('pagehide', () => { if (!leaving) forget() })
  // to try it: index.html?lose takes the surface away five seconds after the world is there, once
  if (/[?&]lose\b/.test(location.search) && !before.times?.length) { const look = setInterval(() => { if (!window.world?.ready) return; clearInterval(look); setTimeout(() => canvas.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext(), 5000) }, 200) }
}
