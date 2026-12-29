// How Claude sees while it builds a world. Six commands, always for one folder in worlds/:
//   shoot <world> <name> <view> [view...]        pictures of the running world, up to 6
//   look  <world> <name> <x,y,w,h>               part of the photo, enlarged, with a pixel ruler
//   cut   <world> <name> <w>x<h> <x,y x,y x,y x,y>   a flat, straightened piece of the photo (corners: top left, top right, bottom right, bottom left)
//   cost  <world> <name> <view> [view...]        how long one phone-sized picture takes to draw, in ms, up to 8 views
//   hear  <world> <name>                         how loud it is through a phone's small speaker, standing and walking
//   safari <world> <name> <view> [view...]      the same views in Safari on the iPhone simulator, up to 6 (EYES_PHONE says which one)
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'

const root = path.resolve(import.meta.dirname, '..')
const [command, world, rawName, ...rest] = process.argv.slice(2)
if (!['shoot', 'look', 'cut', 'cost', 'hear', 'safari'].includes(command) || !/^[\w-]+$/.test(world ?? '') || !/^[\w-]+$/.test(rawName ?? '')) {
  console.log(fs.readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 7).join('\n')); process.exit(1)
}
const home = path.join(root, 'worlds', world), name = rawName
fs.mkdirSync(path.join(home, 'shots'), { recursive: true }); fs.mkdirSync(path.join(home, 'tex'), { recursive: true })

const { chromium } = playwright()
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webp': 'image/webp' }
const talk = { said: [], next: null }
// the photo's own shape, so that its view can be compared whatever its format; and the full scan, if there is one, for sharper cuts
const [wide, high] = ['pixelWidth', 'pixelHeight'].map(k => +execFileSync('sips', ['-g', k, path.join(home, 'reference.jpg')], { encoding: 'utf8' }).match(/: (\d+)/)[1])
const fit = most => { const k = most / Math.max(wide, high); return [Math.round(wide * k), Math.round(high * k)] }
const [photoWidth, photoHeight] = fit(1280), sharpest = fs.existsSync(path.join(home, 'original.jpg')) ? 'original.jpg' : 'reference.jpg'
const server = http.createServer((ask, reply) => {
  if (command === 'safari' && ask.url === '/say') { let t = ''; ask.on('data', d => t += d); return ask.on('end', () => { talk.said.push(t); reply.end(JSON.stringify(talk.next)) }) }
  const file = path.join(root, decodeURIComponent(ask.url.split('?')[0]))
  if (file === path.join(root, 'blank')) { reply.writeHead(200, { 'content-type': 'text/html' }); return reply.end('<!doctype html><body>') }
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { reply.writeHead(404); return reply.end() }
  reply.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' })
  if (command === 'safari' && file.endsWith('index.html')) return reply.end(fs.readFileSync(file, 'utf8').replace(/<body[^>]*>/, t => t + inSafari))
  fs.createReadStream(file).pipe(reply)
}).listen(0, '127.0.0.1')
const inSafari = `<script>
const say = t => fetch('/say', { method: 'POST', body: t }).then(r => r.json())
addEventListener('error', e => say('PAGE ERROR: ' + (e.message ?? 'could not load ' + e.target?.src)), true); addEventListener('unhandledrejection', e => say('PAGE ERROR: ' + (e.reason?.stack ?? e.reason)))
for (const k of ['error', 'warn']) { const was = console[k]; console[k] = (...a) => { say(k + ': ' + a.join(' ').slice(0, 400)); was.apply(console, a) } }
const wait = t => new Promise(r => setTimeout(r, t)); addEventListener('load', async () => {
  while (!window.world?.ready) await wait(50)
  let next = await say('ready ' + (performance.now() / 1000).toFixed(1)), last; await wait(2500)
  const c = document.querySelector('canvas')?.getBoundingClientRect(); if (c && (Math.abs(c.height - innerHeight) > 1 || Math.abs(c.width - innerWidth) > 1)) say('error: the canvas is ' + [c.width, c.height].map(Math.round).join('x') + ' but the window is ' + innerWidth + 'x' + innerHeight + ', so the world is stretched and cut off. In Safari 100vh is taller than the window')
  while (next !== 'end') { if (next && next.at !== last) { last = next.at; next.view === 'photo' ? world.photoView() : world.setView(...next.view.split(',').map(Number)); await wait(1000); next = await say('shown ' + last) } else { await wait(100); next = await say('waiting') } }
  say('stats ' + JSON.stringify(world.stats?.() ?? {}))
})</script>`
await new Promise(r => server.once('listening', r))
const base = `http://127.0.0.1:${server.address().port}`
if (command === 'safari') { await safari(); server.close(); process.exit() }
const browser = await chromium.launch({ executablePath: chrome(), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })
const late = setTimeout(async () => { console.log('STOPPED: took over 100 s'); await browser.close(); process.exit(1) }, 100_000)
try { command === 'shoot' ? await shoot() : command === 'cost' ? await cost() : command === 'hear' ? await hear() : await fromPhoto() } finally { clearTimeout(late); await browser.close(); server.close() }

async function safari() {
  const all = Object.values(JSON.parse(execFileSync('xcrun', ['simctl', 'list', 'devices', 'booted', '-j'])).devices).flat(), phone = process.env.EYES_PHONE ?? all.find(d => d.name.startsWith('iPhone'))?.udid
  if (!phone) return console.log('no iPhone simulator is running')
  const until = async (word, seconds) => { for (let i = 0; i < seconds * 10; i++) { const hit = talk.said.find(t => t.startsWith(word)); if (hit) return hit; await new Promise(r => setTimeout(r, 100)) } }
  // Safari starts afresh each time: no old tabs, and its memory is this page's alone
  const run = (cmd, ...a) => { try { return execFileSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }) } catch { return '' } }
  run('xcrun', 'simctl', 'terminate', phone, 'com.apple.mobilesafari'); await new Promise(r => setTimeout(r, 1500))
  const system = run('pgrep', '-f', `launchd_sim.*${phone}`).split('\n')[0]
  const memory = () => run('ps', '-axo', 'pid=,ppid=,comm=').split('\n').map(l => l.trim().split(/\s+/)).filter(l => l[1] === system && /WebKit\.(GPU|WebContent)/.test(l.join(' '))).map(l => {
    const t = run('footprint', '-p', l[0]), n = k => { const m = t.match(new RegExp(k + ': ([\\d.]+) (KB|MB|GB)')); return m ? Math.round(m[1] * { KB: 1 / 1024, MB: 1, GB: 1024 }[m[2]]) : 0 }
    return { kind: /GPU/.test(l.join(' ')) ? 'graphics' : 'page', now: n('phys_footprint'), peak: n('phys_footprint_peak') }
  }).filter(m => m.peak > 100)
  execFileSync('xcrun', ['simctl', 'openurl', phone, `${base}/worlds/${world}/index.html?${Date.now()}`])
  const ready = await until('ready', 45); console.log(ready ? ready + ' s' : 'window.world.ready never became true')
  await new Promise(r => setTimeout(r, 2000)); for (const m of memory()) console.log(`memory of the ${m.kind} process: ${m.now} MB now, ${m.peak} MB at most`)
  if (ready) for (const [i, view] of (rest.length ? rest : ['photo']).slice(0, 6).entries()) {
    talk.next = { at: i + 1, view }; if (!await until('shown ' + (i + 1), 12)) { console.log('no answer for', view); break }
    const file = `shots/${name}-${i + 1}.png`; execFileSync('xcrun', ['simctl', 'io', phone, 'screenshot', path.join(home, file)], { stdio: 'ignore' }); execFileSync('sips', ['-Z', '1400', path.join(home, file)], { stdio: 'ignore' }); console.log(file, view)
  }
  talk.next = 'end'; console.log(await until('stats', 4) ?? ''); const bad = [...new Set(talk.said.filter(t => /^(PAGE|error|warn)/.test(t)))]; console.log(bad.length ? bad.slice(0, 15).join('\n') : 'no console errors')
}

async function shoot() {
  const views = (rest.length ? rest : ['photo']).slice(0, 6), log = []
  const page = await browser.newPage({ viewport: { width: 1280, height: 960 } })
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 400)}`) })
  page.on('pageerror', e => log.push('PAGE ERROR: ' + String(e.stack ?? e).slice(0, 600)))
  await page.route('**/*', r => {
    const url = r.request().url()
    if (url.startsWith(base) || /^(data|blob):/.test(url)) return r.continue()
    log.push('blocked outside request ' + url); return r.abort()
  })
  const began = Date.now()
  await page.goto(`${base}/worlds/${world}/index.html`)
  const ok = await page.waitForFunction(() => window.world?.ready === true, null, { timeout: 60_000 }).then(() => true, () => false)
  console.log(ok ? `ready in ${((Date.now() - began) / 1000).toFixed(1)} s` : 'window.world.ready never became true')
  let i = 0
  for (const view of views) {
    let note = ''
    const [kind, body] = view.includes(':') ? view.split(':') : ['', view], n = (body ?? '').split(',').map(Number)
    await page.setViewportSize(kind === 'phone' ? { width: 402, height: 874 } : view === 'photo' ? { width: photoWidth, height: photoHeight } : { width: 1280, height: 720 })
    if (ok) try {
      if (view === 'photo') await page.evaluate(() => world.photoView())
      else if (kind === 'walk') note = JSON.stringify(await page.evaluate(async ([x, z, yaw, s]) => {
        world.standAt(x, z, yaw); const from = world.where(); await world.walk(1, 0, Math.min(s, 8)); return { from, to: world.where() }
      }, n))
      else await page.evaluate(a => world.setView(...a), n)
    } catch (e) { log.push(`VIEW FAILED ${view}: ${String(e).slice(0, 300)}`) }
    await page.waitForTimeout(700)
    const file = `shots/${name}-${++i}.png`, shot = await page.screenshot({ path: path.join(home, file) })
    console.log(file, view, note)
    if (view === 'photo' && ok) { await compare(shot, `shots/${name}-${i}-compare.png`); console.log(`shots/${name}-${i}-compare.png  photo | yours | halves swapped in strips | where edges differ (red: photo only, cyan: yours only)`) }
  }
  if (ok) console.log('stats', JSON.stringify(await page.evaluate(async () => {
    let n = 0; const t = performance.now()
    await new Promise(r => { const f = () => { n++; performance.now() - t < 1500 ? requestAnimationFrame(f) : r() }; requestAnimationFrame(f) })
    return { fps: Math.round(n / ((performance.now() - t) / 1000)), ...(world.stats?.() ?? {}) }
  })))
  console.log(log.length ? [...new Set(log)].slice(0, 15).join('\n') : 'no console errors')
}

// Everything that goes to the speaker also goes to a meter, through a filter like a phone's speaker: next to nothing below 400 Hz
async function hear() {
  const page = await browser.newPage({ viewport: { width: 402, height: 780 } }); page.on('pageerror', e => console.log('PAGE ERROR: ' + e.message))
  await page.addInitScript(() => {
    const was = AudioNode.prototype.connect; window.meters = new Map()
    AudioNode.prototype.connect = function (to, ...more) {
      if (to === this.context.destination && !(this.context instanceof OfflineAudioContext)) {
        let m = meters.get(this.context); if (!m) { const c = this.context, a = c.createBiquadFilter(), b = c.createBiquadFilter(), off = c.createGain(); m = c.createAnalyser(); m.fftSize = 32768; a.type = b.type = 'highpass'; a.frequency.value = b.frequency.value = 400; off.gain.value = 0; was.call(a, b); was.call(b, m); was.call(m, off); was.call(off, to); m.first = a; meters.set(c, m) }
        was.call(this, m.first)
      }
      return was.call(this, to, ...more)
    }
  })
  await page.goto(`${base}/worlds/${world}/index.html`)
  if (!await page.waitForFunction(() => window.world?.ready === true, null, { timeout: 60_000 }).then(() => true, () => false)) return console.log('window.world.ready never became true')
  await page.mouse.click(200, 400); await page.waitForTimeout(3500)
  const level = async (what, times) => {
    let sum = 0, top = 0, state = ''; for (let i = 0; i < times; i++) { await page.waitForTimeout(700); const r = await page.evaluate(() => { let s = 0, p = 0, on = ''; for (const [c, m] of meters) { on = c.state; const d = new Float32Array(m.fftSize); m.getFloatTimeDomainData(d); for (const x of d) { s += x * x / d.length; p = Math.max(p, Math.abs(x)) } } return [s, p, on] }); sum += r[0] / times; top = Math.max(top, r[1]); state = r[2] }
    const db = x => x > 1e-5 ? Math.round(20 * Math.log10(x)) + ' dB' : 'silent'; console.log(state ? `${what}: ${state}, on average ${db(Math.sqrt(sum))}, loudest ${db(top)}` : `${what}: no sound was made`)
  }
  await level('standing', 5); await page.keyboard.down('ArrowUp'); await level('walking', 6)

}

// Draws the same picture many times in a row and waits for the graphics chip to finish, so the answer isn't tied to the screen's rate.
async function cost() {
  const page = await browser.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 })
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext, next = window.requestAnimationFrame.bind(window), pixel = new Uint8Array(4); let gl
    HTMLCanvasElement.prototype.getContext = function (...a) { const g = get.apply(this, a); if (String(a[0]).startsWith('webgl')) gl ??= g; return g }
    const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    const ask = f => next(t => {
      if (!window.burst || !gl) return f(t)
      const own = window.requestAnimationFrame; window.requestAnimationFrame = () => 0
      wait(); const began = performance.now(); for (let i = 0; i < 12; i++) f(t); wait(); window.burst.push((performance.now() - began) / 12)
      window.requestAnimationFrame = own; f(t)
    })
    window.requestAnimationFrame = ask
  })
  await page.goto(`${base}/worlds/${world}/index.html`)
  if (!await page.waitForFunction(() => window.world?.ready === true, null, { timeout: 60_000 }).then(() => true, () => false)) return console.log('window.world.ready never became true')
  for (const view of rest.slice(0, 8)) {
    const ms = await page.evaluate(async ([view, n]) => {
      view === 'photo' ? world.photoView() : world.setView(...n); const nap = t => new Promise(r => setTimeout(r, t))
      await nap(500); window.burst = []; await nap(1500); const all = window.burst.sort((a, b) => a - b); window.burst = null; return all[all.length >> 1]
    }, [view, view.split(',').map(Number)])
    console.log(view, ms?.toFixed(2), 'ms')
  }
}

async function compare(shot, file) {
  const page = await browser.newPage({ viewport: { width: fit(800)[0] * 2, height: fit(800)[1] * 2 } })
  await page.goto(base + '/blank')
  await page.evaluate(async ([photo, mine, w, h]) => {
    document.body.style.margin = 0
    const load = src => new Promise((r, no) => { const i = new Image(); i.onload = () => r(i); i.onerror = no; i.src = src })
    const [a, b] = await Promise.all([load(photo), load(mine)])
    const c = document.body.appendChild(document.createElement('canvas')); c.width = 2 * w; c.height = 2 * h; c.style.display = 'block'
    const g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(a, 0, 0, w, h); g.drawImage(b, w, 0, w, h)
    for (let s = 0; s < 8; s++) { const i = s % 2 ? b : a; g.drawImage(i, i.width * s / 8, 0, i.width / 8, i.height, w * s / 8, h, w / 8, h) }
    const edges = x0 => {
      const d = g.getImageData(x0, 0, w, h).data, l = new Float32Array(w * h), e = new Uint8Array(w * h)
      for (let i = 0; i < l.length; i++) l[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; e[i] = Math.min(255, 2 * Math.hypot(l[i + 1] - l[i - 1], l[i + w] - l[i - w])) }
      return e
    }
    const p = edges(0), q = edges(w), out = g.createImageData(w, h)
    for (let i = 0; i < p.length; i++) { out.data[i * 4] = p[i]; out.data[i * 4 + 1] = out.data[i * 4 + 2] = q[i]; out.data[i * 4 + 3] = 255 }
    g.putImageData(out, w, h)
  }, [`${base}/worlds/${world}/reference.jpg`, 'data:image/png;base64,' + shot.toString('base64'), ...fit(800)])
  await page.screenshot({ path: path.join(home, file) }); await page.close()
}

async function fromPhoto() {
  const page = await browser.newPage(); await page.goto(base + '/blank')
  let size, corners
  if (command === 'look') { const [x, y, w, h] = rest[0].split(',').map(Number), k = Math.min(1400 / w, 1000 / h); size = [w * k, h * k].map(Math.round); corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }
  else { size = rest[0].split('x').map(Number); corners = rest.slice(1).join(' ').trim().split(/\s+/).map(p => p.split(',').map(Number)) }
  if (corners.length !== 4 || corners.flat().some(Number.isNaN) || !(size[0] > 0 && size[1] > 0) || Math.max(...size) > 4096) { console.log('Need four corners as x,y and a size up to 4096'); return }
  const data = await page.evaluate(async ([src, [W, H], q, ruler, wide]) => {
    const img = await new Promise((r, no) => { const i = new Image(); i.onload = () => r(i); i.onerror = no; i.src = src }), more = img.width / wide          // corners are given in the reference's pixels
    const s = new OffscreenCanvas(img.width, img.height).getContext('2d'); s.drawImage(img, 0, 0)
    const from = s.getImageData(0, 0, img.width, img.height), c = document.createElement('canvas'); c.width = W; c.height = H
    const g = c.getContext('2d'), out = g.createImageData(W, H)
    // the straight-line-keeping map from the unit square to the four corners
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q.map(p => p.map(n => n * more)), dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
    const det = dx1 * dy2 - dx2 * dy1, m = (dx3 * dy2 - dx2 * dy3) / det, n = (dx1 * dy3 - dx3 * dy1) / det
    const a = x1 - x0 + m * x1, b = x3 - x0 + n * x3, d = y1 - y0 + m * y1, e = y3 - y0 + n * y3
    const n2 = Math.max(1, Math.min(4, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / W)))
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const sum = [0, 0, 0]
      for (let sj = 0; sj < n2; sj++) for (let si = 0; si < n2; si++) {
        const u = (i + (si + .5) / n2) / W, v = (j + (sj + .5) / n2) / H, w = m * u + n * v + 1
        const x = Math.min(Math.max((a * u + b * v + x0) / w - .5, 0), img.width - 1.001), y = Math.min(Math.max((d * u + e * v + y0) / w - .5, 0), img.height - 1.001)
        const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, k = (yi * img.width + xi) * 4, r = img.width * 4
        for (let o = 0; o < 3; o++) sum[o] += (from.data[k + o] * (1 - fx) + from.data[k + 4 + o] * fx) * (1 - fy) + (from.data[k + r + o] * (1 - fx) + from.data[k + r + 4 + o] * fx) * fy
      }
      const k = (j * W + i) * 4; for (let o = 0; o < 3; o++) out.data[k + o] = sum[o] / n2 ** 2; out.data[k + 3] = 255
    }
    g.putImageData(out, 0, 0)
    if (ruler) {
      const [[x0, y0], [x1], , [, y3]] = q, w = x1 - x0, h = y3 - y0, step = [5, 10, 20, 50, 100, 200, 500].find(t => w / t <= 14) ?? 1000
      g.font = '13px sans-serif'; g.lineWidth = 1
      const line = (x, y, X, Y, t) => { g.strokeStyle = 'rgba(255,255,0,.45)'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); g.fillStyle = '#000'; g.fillRect(x + 1, y + 1, 36, 16); g.fillStyle = '#ff0'; g.fillText(t, x + 3, y + 14) }
      for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) line((x - x0) / w * W, 0, (x - x0) / w * W, H, x)
      for (let y = Math.ceil(y0 / step) * step; y < y3; y += step) line(0, (y - y0) / h * H, W, (y - y0) / h * H, y)
    }
    return c.toDataURL(ruler ? 'image/png' : 'image/jpeg', .92)
  }, [`${base}/worlds/${world}/${sharpest}`, size, corners, command === 'look', wide])
  const file = command === 'look' ? `shots/look-${name}.png` : `tex/${name}.jpg`
  fs.writeFileSync(path.join(home, file), Buffer.from(data.split(',')[1], 'base64')); console.log(file, size.join('x'))
}

// Playwright and its browser, wherever this Mac already has them.
function playwright() {
  const need = createRequire(import.meta.url)
  try { return need('playwright-core') } catch {}
  const cache = path.join(os.homedir(), '.npm/_npx')
  for (const d of fs.existsSync(cache) ? fs.readdirSync(cache) : []) try { return need(path.join(cache, d, 'node_modules/playwright-core')) } catch {}
  console.log('Needs Playwright: npm i -D playwright-core && npx playwright install chromium-headless-shell'); process.exit(1)
}
function chrome() {
  const at = path.join(os.homedir(), 'Library/Caches/ms-playwright'), all = fs.readdirSync(at).filter(d => d.startsWith('chromium_headless_shell-')).sort((a, b) => b.split('-')[1] - a.split('-')[1])
  return path.join(at, all[0], 'chrome-headless-shell-mac-arm64/chrome-headless-shell')
}
