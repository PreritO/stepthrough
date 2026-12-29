// What the film shows. A path is a line through [seconds, x, z, yaw, pitch], in the world's own metres and degrees. Seconds count from the shot's first
// picture; `before` is time that passes unseen. A shot begins in the photo, or where `at` says; `back` begins like a visitor who comes back to a spot. `loud` is how many dB
// the world's own sound is turned up, and wind lower than `low` Hz is left out.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const paris = { world: 'valence-1922', pace: 1.5, k: .26, turn: -1, tilt: 1, loud: 17 }, church = { world: 'trampas-1943', pace: 1.2, k: .26, turn: -1, tilt: 1, loud: 15 }, dillon = { world: 'dillon-1942', pace: 1.5, k: .28, turn: -1, tilt: 1, loud: 14, low: 220 }
export const SHOTS = {
  // the wall: two swipes, a tap, and the print grows
  wall: { seconds: 3.7, wall: () => {
    const wall = document.querySelector('#wall'), all = [...wall.querySelectorAll('.place')], mid = e => e.offsetLeft + e.offsetWidth / 2 - innerWidth / 2, ease = u => 1 - (1 - Math.max(0, Math.min(1, u))) ** 3, thumb = document.createElement('div'); wall.style.scrollSnapType = 'none'
    thumb.style.cssText = 'position:fixed;z-index:9;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.42);border:1.5px solid rgba(255,255,255,.85);box-shadow:0 1px 8px rgba(0,0,0,.25);opacity:0'; document.body.append(thumb); let tapped
    const swipes = [[.55, 0, 1], [1.45, 1, 2]], show = (x, y, o, k = 1) => { thumb.style.left = x + 'px'; thumb.style.top = y + 'px'; thumb.style.opacity = o; thumb.style.transform = `scale(${k})` }
    return s => {
      let at = 0; for (const [t, , b] of swipes) if (s > t) at = b; const w = swipes.findLast(w => s > w[0]); wall.scrollLeft = w ? mid(all[w[1]]) + (mid(all[w[2]]) - mid(all[w[1]])) * ease((s - w[0]) / .75) : mid(all[0])
      const u = w ? (s - w[0]) / .32 : 2; if (u < 1.25) show(innerWidth * (.78 - .5 * Math.min(1, u)), innerHeight * .62, u < 1 ? .95 : .95 * (1.25 - u) / .25); else if (s > 2.35 && s < 2.8) show(innerWidth * .52, innerHeight * .55, Math.min(1, (s - 2.35) / .1, (2.8 - s) / .12), s < 2.55 ? 1.15 - (s - 2.35) * .9 : .97 + (s - 2.55)); else show(0, 0, 0)
      if (s > 2.6 && !tapped) { tapped = true; all[2].querySelector('.go').click() }
    } } },
  photo: { ...paris, seconds: 7.8, touch: .75, words: [[.25, 2.4, 'One photo. Paris, 1922']], path: [[1.75, 0, 0, 0, 0], [3.4, 1.0, -1.7, 4, 0], [5.0, 2.7, -3.4, -2, 0], [6.4, 4.4, -4.7, -20, 2], [8.4, 5.4, -7.3, -38, 6]] },
  // up the stairs, and round to look back over the yard
  stairs: { ...paris, seconds: 6.4, before: 1.7, at: [5.2, -8.8, -39], touch: -1.65, words: [[3.1, 6, 'Claude builds what the photo didn’t show']], path: [[-1.6, 5.2, -8.8, -39, 12], [2.1, 3.27, -11.2, -44, 0], [3.4, 3.25, -11.24, -100, -10], [5.3, 3.25, -11.24, -170, -13], [6.8, 3.25, -11.24, -176, -13]] },
  church: { ...church, seconds: 5.2, touch: .4, words: [[.25, 2.2, 'New Mexico, 1943']], path: [[1.4, 0, 0, 0, 0], [3.4, 0, -2.1, 0, 5], [5.8, 0, -4.9, 0, 7]] },
  street: { ...dillon, seconds: 3.2, touch: .3, words: [[.25, 2.2, 'Montana, 1942']], path: [[3.3, 0, 0, -29, 7], [5.6, -1.6, -3.0, -31, 7]] },
  corner: { ...dillon, seconds: 2.7, before: 1.2, back: { x: -6.2, z: -19.6, yaw: -44, pitch: 9 }, touch: -1.1, path: [[-1, -6.2, -19.6, -44, 9], [3.2, -9.2, -24.6, -48, 9]] },
  awnings: { ...dillon, seconds: 3, before: 1.2, back: { x: -14.3, z: -33, yaw: -22, pitch: 7 }, touch: -1.1, path: [[-1, -14.3, -33, -22, 7], [3.6, -15.2, -38.6, -14, 6]] },
  // back out of it, along the wall to the empty print
  end: { seconds: 3.8, before: .6, grow: true, wall: () => {
    const wall = document.querySelector('#wall'), all = [...wall.querySelectorAll('.place')], mid = e => e.offsetLeft + e.offsetWidth / 2 - innerWidth / 2, soft = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u) }; wall.style.scrollSnapType = 'none'; wall.scrollLeft = mid(all[0]); all[0].querySelector('.go').click(); let out
    return s => {
      for (const a of document.getAnimations()) if (a.effect?.target?.className === 'print') { a.pause(); a.currentTime = 950 * (1 - soft((s - .1) / .7)) }
      if (s > .45 && !out) { out = true; document.body.classList.remove('in') } if (s > .85) { for (const a of document.getAnimations()) if (a.effect?.target?.className === 'print') a.cancel(); document.querySelector('.front')?.classList.remove('front') }
      if (s > .9) wall.scrollLeft = mid(all[0]) + (mid(all[3]) - mid(all[0])) * soft((s - .9) / 1.3)
    } } },
}
const ORDER = ['wall', 'photo', 'stairs', 'church', 'street', 'corner', 'awnings', 'end'], FADE = { photo: .12, church: .35, street: .35, end: .25 }          // how long one melts into the next; the others follow with a cut

export function cut(out, fps) {
  const input = [], v = [], a = []; let last = 'v0', sound = 'a0', at = SHOTS[ORDER[0]].seconds
  ORDER.forEach((name, i) => {
    const pcm = path.join(out, name, 'sound.pcm'), s = SHOTS[name], before = s.before ?? 0; input.push('-framerate', String(fps), '-i', path.join(out, name, '%05d.jpg')); v.push(`[${2 * i}:v]format=yuv420p,settb=1/${fps},setpts=PTS-STARTPTS[v${i}]`)
    input.push(...fs.existsSync(pcm) ? ['-f', 's16le', '-ar', '48000', '-ac', '2', '-i', pcm] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']); a.push(`[${2 * i + 1}:a]atrim=${before}:${before + s.seconds},asetpts=PTS-STARTPTS,highpass=f=${s.low ?? 40},highpass=f=${s.low ?? 40},volume=${s.loud ?? 0}dB,apad=whole_dur=${s.seconds}[a${i}]`)
    if (!i) return; const f = FADE[name] ?? 1 / fps, soft = Math.max(f, .12); at -= f
    v.push(`[${last}][v${i}]xfade=transition=fade:duration=${f}:offset=${at.toFixed(4)}[w${i}]`); a.push(`[${sound}][a${i}]acrossfade=d=${f}:c1=tri:c2=tri[b${i}]`); last = 'w' + i; sound = 'b' + i; at += s.seconds
  })
  a.push(`[${sound}]alimiter=limit=.75:level=false,afade=t=out:st=${(at - 1.2).toFixed(2)}:d=1.2,aresample=48000[sound]`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...input, '-filter_complex', [...v, ...a].join(';'), '-map', `[${last}]`, '-map', '[sound]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', at.toFixed(3), path.join(out, 'stepthrough.mp4')], { stdio: 'inherit' })
  console.log(`film/out/stepthrough.mp4, ${at.toFixed(1)} s`)
}
