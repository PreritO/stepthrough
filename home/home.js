// The wall of photographs. Whoever has the key can also add photos of their own (it comes once, behind the # of the address or when the Mac
// allows this phone, and stays in this browser), watch them being built and decide whether others see them. Everyone else sees only what is shown.
const wall = document.querySelector('#wall'), still = matchMedia('(prefers-reduced-motion: reduce)')
let key = (() => { const k = new URLSearchParams(location.hash.slice(1)).get('key'); try { if (k) { localStorage.key1 = k; history.replaceState(null, '', location.pathname) } return k ?? localStorage.key1 } catch { return k } })()
const make = (tag, has = {}, ...inside) => { const e = Object.assign(document.createElement(tag), has); e.append(...inside); return e }
const tell = text => { const p = make('p', {}, text); document.querySelector('#words').replaceChildren(p); setTimeout(() => p.remove(), 6000) }
const ask = async (what, more = {}) => {
  const r = await fetch(what, { ...more, headers: { ...more.headers, ...(key ? { 'x-key': key } : {}) } }).catch(() => { throw Error('The Mac that runs this page can’t be reached. Check that it’s awake and on the same Wi-Fi.') })
  const t = await r.text(); if (!r.ok) throw Error(t || 'That didn’t work. Try again.'); return t ? JSON.parse(t) : null
}
const minutes = t => { const m = Math.max(1, Math.round(t / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min` }
const STAGE = { waiting: 'Waiting for the one before it', study: 'Studying the photo', shape: 'Building the shapes', dress: 'Dressing them with the photo', improve: 'Looking it over and improving it' }, MUCH = { waiting: .1, study: .18, shape: .34, dress: .56, improve: .8 }

let places = [], mine = false, adds = false, code, busy = false, drawn = ''
async function load(first) {
  const all = await ask('worlds.json'), now = JSON.stringify(all, (k, v) => k === 'spent' ? undefined : v); mine = all.mine; adds = all.adds; code = all.code; places = all.worlds
  if (now !== drawn && !busy) { drawn = now; draw(first) } else for (const p of places) { const t = document.querySelector(`[data-name="${p.name}"] .time`); if (t) t.textContent = minutes(p.spent) }
}

// back from a world, one stands before the photo one stepped into
function back(name) { try { if (name) sessionStorage.last = name; else return sessionStorage.last } catch {} }
function draw(first) {
  const at = wall.scrollLeft
  wall.replaceChildren(...places.map(place), ...(adds ? [adder()] : code ? [yours()] : []))
  if (!places.length && !adds) wall.append(make('p', { className: 'say' }, 'There are no photos here yet.'))
  const came = first && back(), from = came && [...wall.children].find(e => e.dataset.name === came)
  measure(); wall.scrollLeft = from ? from.offsetLeft + from.offsetWidth / 2 - innerWidth / 2 : first ? 0 : at
  colour()
}
function place(p) {
  const wet = p.state !== 'ready', open = p.open
  const print = make(open ? 'a' : 'div', { className: 'print' + (wet ? ' wet' : '') },
    make('span', { className: 'picture' }, make('img', { src: p.print, alt: p.about || `Photograph: ${p.where}${p.when ? ', ' + p.when : ''}`, draggable: false })),
    make('span', { className: 'border' }, make('span', {}, p.where || 'No place written down'), make('span', {}, p.when)))
  if (wet) print.style.setProperty('--much', p.state === 'building' ? MUCH[p.stage] : p.state === 'waiting' ? MUCH.waiting : .3)
  const e = make('article', { className: 'place' }, print); e.dataset.name = p.name; e.dataset.light = p.light; e.dataset.crop = (p.crop ?? [50, 50]).join(); e.style.setProperty('--shape', p.width / p.height)
  const row = make('div', { className: 'row' }), act = (text, what, sure) => { const b = make('button', { className: 'plain', type: 'button' }, text); b.onclick = async () => { if (sure && !confirm(sure)) return; b.disabled = true; try { await ask(`do/${what}/${p.name}`, { method: 'POST' }) } catch (e) { tell(e.message) } drawn = ''; load() }; row.append(b) }
  if (open) { print.href = p.open; const go = make('a', { className: 'go', href: p.open }, wet ? 'See it so far' : 'Step in'); row.append(go); for (const a of [print, go]) a.onclick = event => { back(p.name); if (event.metaKey || event.ctrlKey || event.shiftKey || still.matches) return; event.preventDefault(); stepIn(e, p.open) } }
  if (wet) e.append(make('p', { className: 'say' }, ...({
    building: [`${STAGE[p.stage]}, `, make('span', { className: 'time' }, minutes(p.spent)), ' so far. A world usually takes one to two hours.'], waiting: [STAGE.waiting + '.'],
    stopped: ['Stopped. You can carry on from here.'], failed: [p.why || 'The build ended early. You can carry on from here.'] })[p.state]))
  if (mine && p.name.startsWith('my-')) {
    if (p.state === 'building' || p.state === 'waiting') act('Stop', 'stop'); else if (wet) act('Carry on', 'build')
    if (p.state === 'ready') { act(p.shown ? 'Hide from others' : 'Show to everyone', p.shown ? 'hide' : 'show'); act('Improve it', 'build', 'Another round takes about an hour and uses your Claude plan. The version you have now is kept. Start it?') }
  }
  if (row.children.length) e.append(row)
  return e
}

// the first time, the Mac is asked whether this phone may add photos. Both show the same four digits
async function pair(say) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0'), before = say.textContent
  say.replaceChildren('Press Allow on your Mac. It shows this code: ', make('b', { className: 'code4' }, code), '. You only do this once.')
  try { key = (await ask('pair', { method: 'POST', headers: { 'x-pair': code } })).key; mine = true; try { localStorage.key1 = key } catch {} } finally { say.textContent = before }
}
// the empty print at the end, where nobody can add photos (see bin/site): how to do it at home
function yours() {
  const e = make('article', { className: 'place' }, make('a', { className: 'print empty', href: code }, make('span', { className: 'pick' }, 'Your photo')), make('p', { className: 'say' }, 'Walk into one of your own. You need a Mac, Claude Code and an hour or two.'), make('div', { className: 'row' }, make('a', { className: 'go', href: code }, 'Get it on GitHub')))
  e.dataset.light = '#c3ccd0'; e.style.setProperty('--shape', 4 / 3); return e
}
// the same print, where one can
function adder() {
  const file = make('input', { type: 'file', accept: 'image/*', ariaLabel: 'Choose a photo' }), words = make('span', {}, 'Upload a photo'), pick = make('label', { className: 'pick' }, words, file)
  const where = make('input', { name: 'where', placeholder: 'Where is it?', maxLength: 80, autocomplete: 'off' }), when = make('input', { name: 'when', placeholder: 'When?', maxLength: 40, autocomplete: 'off' })
  const about = make('textarea', { name: 'about', rows: 2, maxLength: 1500, placeholder: 'Anything it doesn’t show: what’s round the corner, behind you, through the door' })
  const fields = make('div', { className: 'fields', hidden: true }, where, when, about), go = make('button', { className: 'go', type: 'submit', hidden: true }, 'Build this world'), not = make('button', { className: 'plain', type: 'button', hidden: true }, 'Not this one')
  const say = make('p', { className: 'say', role: 'status' }, 'Outdoors or a whole room works best, with few people in it.'), form = make('form', { className: 'place' }, make('div', { className: 'print empty' }, pick, fields), say, make('div', { className: 'row' }, go, not))
  form.dataset.light = '#c3ccd0'; form.style.setProperty('--shape', 4 / 3); fields.style.display = 'none'; let photo
  const choose = async f => {
    if (!f) return; photo = f; busy = true; const img = make('img', { src: URL.createObjectURL(f), alt: '' })
    fields.style.display = ''; form.querySelector('.print').classList.remove('empty'); form.querySelector('.phone')?.remove(); fields.hidden = go.hidden = not.hidden = false; say.textContent = 'It takes one to two hours on your Mac and uses your Claude plan. The photo goes to Anthropic. Nobody else sees it unless you show it.'
    const ok = await img.decode().then(() => true, () => false), frame = make('span', { className: 'picture' }, ok ? img : make('span', { className: 'pick' }, f.name)); if (ok) form.style.setProperty('--shape', img.naturalWidth / img.naturalHeight)
    // the same limits as in bin/photo.swift, said before anything is filled in
    const [w, h] = [img.naturalWidth, img.naturalHeight], short = Math.min(w, h), no = !ok ? '' : short < 400 ? `This photo is too small to walk into: ${w} by ${h} pixels. It needs at least 400 on its shorter side. If it came through a chat, look for the original.` : Math.max(w, h) / short > 3 ? 'This photo is too long and narrow to walk into. Crop it in Photos to at most three times as long as it is wide, then choose it again.' : ''
    if (no) { say.textContent = no; fields.style.display = 'none'; go.hidden = true; not.textContent = 'Choose another' } else if (ok && short < 1000) say.textContent = `This photo is small, ${w} by ${h} pixels, so up close its world will look soft. ` + say.textContent
    pick.style.display = 'none'; form.querySelector('.picture')?.remove(); pick.after(frame); measure(); form.scrollIntoView({ inline: 'center', block: 'nearest' })
  }
  file.onchange = () => choose(file.files[0]); not.onclick = () => { busy = false; draw(); form.isConnected || wall.lastElementChild.scrollIntoView({ inline: 'center', block: 'nearest' }) }
  pick.ondragover = e => { e.preventDefault(); pick.classList.add('over') }; pick.ondragleave = () => pick.classList.remove('over'); pick.ondrop = e => { e.preventDefault(); pick.classList.remove('over'); choose(e.dataTransfer.files[0]) }
  form.onsubmit = async e => {
    e.preventDefault(); go.disabled = not.disabled = true; go.textContent = 'Getting it ready'; const body = new FormData(); for (const f of [where, when, about]) body.set(f.name, f.value.trim()); body.set('photo', photo)
    try { if (!mine) await pair(say); await ask('add', { method: 'POST', body }); busy = false; drawn = ''; await load(); wall.lastElementChild.previousElementSibling?.scrollIntoView({ inline: 'center', block: 'nearest' }) } catch (e) { say.textContent = e.message; go.disabled = not.disabled = false; go.textContent = 'Build this world' }
  }
  if (mine && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { const phone = make('button', { className: 'plain phone', type: 'button' }, 'Add from my phone'); phone.onclick = showCode; form.querySelector('.row').append(phone) }
  return form
}
async function showCode() {
  try {
    const { code, address } = await ask('phone'), box = make('dialog', {}, make('img', { className: 'code', src: code, alt: 'QR code' }), make('p', { className: 'say' }, address ? 'Scan this with your phone on the same Wi-Fi. It lets that phone add photos, so keep it to yourself.' : ''), make('button', { className: 'plain', type: 'button', onclick: () => box.close() }, 'Close'))
    document.body.append(box); box.onclose = () => box.remove(); box.showModal()
  } catch (e) { tell(e.message) }
}

// which print is in front, and the wall's colour with it
const middle = () => { const x = innerWidth / 2; return [...wall.querySelectorAll('.place')].map(e => { const r = e.getBoundingClientRect(); return [Math.abs(r.left + r.width / 2 - x), e] }).sort((a, b) => a[0] - b[0])[0]?.[1] }
const lit = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), l = c[0] * .3 + c[1] * .59 + c[2] * .11, up = l < .62 ? (.62 - l) / (1 - l) : 0; return '#' + c.map(v => Math.round((v + (1 - v) * up) * 255).toString(16).padStart(2, '0')).join('') }          // light enough to read dark words on
function colour() { const e = middle(); if (!e) return; const c = lit(e.dataset.light); document.documentElement.style.setProperty('--wall', c); document.body.style.setProperty('--wall', c); document.querySelector('meta[name=theme-color]').content = c }
function measure() { const all = wall.querySelectorAll('.place'); wall.style.setProperty('--half', (all[0]?.offsetWidth ?? 0) / 2 + 'px') }
let soon; wall.addEventListener('scroll', () => { cancelAnimationFrame(soon); soon = requestAnimationFrame(colour) }, { passive: true }); addEventListener('resize', () => { measure(); colour() })
addEventListener('keydown', e => { if (/INPUT|TEXTAREA/.test(document.activeElement.tagName) || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; const all = [...wall.querySelectorAll('.place')], to = all[all.indexOf(middle()) + (e.key === 'ArrowRight' ? 1 : -1)]; if (to) { e.preventDefault(); to.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' }) } })

// The print grows until the photo fills the window just as the world's own first picture will, so that one turns into the other
let growing, scrolled = 0
function stepIn(e, to) {
  const print = e.querySelector('.print'), a = e.querySelector('.picture').getBoundingClientRect(), p = print.getBoundingClientRect(), k = Math.max(innerWidth / a.width, innerHeight / a.height), [right, down] = e.dataset.crop.split(',').map(v => v / 100)          // the world may not begin at the photo's middle
  const x = (innerWidth - a.width * k) * right - (a.left - p.left) * k - p.left, y = (innerHeight - a.height * k) * down - (a.top - p.top) * k - p.top
  scrolled = wall.scrollLeft; e.classList.add('front'); document.body.classList.add('in'); wall.style.translate = -scrolled + 'px'          // it doesn't scroll any more now, so that nothing cuts the print off: moved by as much instead
  growing = print.animate([{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(${k})` }], { duration: 950, easing: 'cubic-bezier(.6, 0, .25, 1)', fill: 'forwards' })
  growing.onfinish = () => { location.href = to }
}
// and back out of it
addEventListener('pageshow', e => { if (!e.persisted || !growing) return; const g = growing; growing = null; g.onfinish = () => { g.cancel(); document.body.classList.remove('in'); wall.style.translate = ''; wall.scrollLeft = scrolled; document.querySelector('.front')?.classList.remove('front') }; g.playbackRate = -1.4; g.play() })

load(true).catch(e => wall.replaceChildren(make('p', { className: 'say' }, e.message)))
setInterval(() => { if (mine && !document.hidden) load().catch(() => {}) }, 8000)
