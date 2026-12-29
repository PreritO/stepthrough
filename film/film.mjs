#!/usr/bin/env node
// node film/film.mjs [--draft] [shot...]     films the worlds as they are, picture by picture, into film/out/. Run bin/site first; needs ffmpeg.
// --draft takes five pictures a second and puts them on one sheet per shot. Without a shot's name all are filmed, one after the other, and cut together.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { SHOTS, cut } from './shots.mjs'

const root = path.resolve(import.meta.dirname, '..'), site = path.join(root, 'site'), out = path.join(root, 'film/out'), args = process.argv.slice(2), draft = args.includes('--draft'), names = args.filter(a => !a.startsWith('--')), FPS = 60, W = 540, H = 675
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }
const server = http.createServer((ask, reply) => { const u = decodeURIComponent(ask.url.split('?')[0]), f = path.join(site, u, u.endsWith('/') ? 'index.html' : ''); if (!f.startsWith(site) || !fs.existsSync(f)) { reply.writeHead(404); return reply.end() } reply.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(reply) }).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r)); const base = `http://127.0.0.1:${server.address().port}/`
const need = createRequire(path.join(root, 'bin/eyes.mjs')), cache = path.join(os.homedir(), '.npm/_npx'), pw = (() => { for (const d of ['', ...(fs.existsSync(cache) ? fs.readdirSync(cache) : [])]) try { return need(d ? path.join(cache, d, 'node_modules/playwright-core') : 'playwright-core') } catch {} console.log('Needs Playwright, see README.md'); process.exit(1) })()
const at = path.join(os.homedir(), 'Library/Caches/ms-playwright'), v = fs.readdirSync(at).filter(d => d.startsWith('chromium_headless_shell-')).sort((a, b) => b.split('-')[1] - a.split('-')[1])[0]
const open = () => pw.chromium.launch({ executablePath: path.join(at, v, 'chrome-headless-shell-mac-arm64/chrome-headless-shell'), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })

async function film(name) {
  const shot = SHOTS[name], to = path.join(out, name); fs.rmSync(to, { recursive: true, force: true }); fs.mkdirSync(to, { recursive: true })
  const browser = await open(), ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: draft ? 1 : 2, hasTouch: true }), page = await ctx.newPage(); page.on('pageerror', e => console.log(name, 'PAGE ERROR', e.message))
  await page.addInitScript({ path: path.join(root, 'film/clock.js') }); if (shot.back) await page.addInitScript(([w, b]) => sessionStorage.setItem(w, JSON.stringify(b)), [shot.world, shot.back]); await page.goto(base + (shot.world ? `worlds/${shot.world}/` : ''))
  await page.evaluate(async ([shot, wall]) => {
    if (shot.world) await new Promise(r => { const f = () => window.world?.ready ? r() : setTimeout(f, 5); f() }); else { while (!document.querySelector('.place')) await new Promise(r => setTimeout(r, 50)); await Promise.all([...document.images].map(i => i.decode())) }
    if (wall) shot.wall = (0, eval)(wall)(); film.start(shot)
  }, [{ ...shot, wall: undefined }, shot.wall?.toString()])
  await page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) film.tick(dt); film.zero?.() }, [Math.round((shot.before ?? 0) * FPS), 1 / FPS])
  const all = Math.round(shot.seconds * FPS), every = draft ? FPS / 5 : 1; let off = 0, n = 0; const began = Date.now()
  for (let i = 0; i < all; i++) {
    off = await page.evaluate(([dt, shown]) => { const o = film.tick(dt); return shown ? new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(o); c.port2.postMessage(0) }) : o }, [1 / FPS, i % every === 0])
    if (i % every === 0) await page.screenshot({ path: path.join(to, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: draft ? 80 : 96 })
  }
  const pcm = await page.evaluate(() => film.sound()); if (pcm) fs.writeFileSync(path.join(to, 'sound.pcm'), Buffer.from(pcm, 'base64')); const end = shot.world ? await page.evaluate(() => world.where()) : ''
  console.log(name, `${n} pictures in ${((Date.now() - began) / 1000).toFixed(0)} s`, shot.path ? `at most ${off.toFixed(2)} m off the line, ended at ${JSON.stringify(end)}` : ''); await browser.close()
  if (draft) execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '5', '-i', path.join(to, '%05d.jpg'), '-vf', `select=not(mod(n\\,2)),scale=300:-1,tile=8x${Math.ceil(n / 16)}`, '-frames:v', '1', path.join(out, name + '.png')])
}
for (const name of names.length ? names : Object.keys(SHOTS)) await film(name);          // one at a time: with several, the graphics chip drops one server.close()
if (!draft && !names.length || args.includes('--cut')) cut(out, FPS)
process.exit()          // or a connection the browser left open keeps it waiting
