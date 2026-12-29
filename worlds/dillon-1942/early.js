// Getting the graphics chip ready while the town is still being built. The first time a page is opened every shader has to be made, which takes
// seconds, but the chip's side of the browser does that by itself, next to the script. So all of them are asked for before the first wall stands,
// each worn by a triangle of no size. A shader is only finished when something is first drawn with it, on the kind of surface and with the kind of
// corners it is meant for; so those triangles are drawn too, in two goes, see look().
// Nothing depends on this. A shader that is missing here, or asked for with the wrong corners, is only made later, when it is first needed
import * as THREE from 'three'

const KINDS = ['GROUND', 'THING', 'GLASS ROOM', 'COPY', 'BRICK', 'GLOSS CABIN', 'GLOSS', 'SWAY', 'GROUND KERB', 'GLASS', 'INK SWAY map', 'INK map', 'THING map']
const CORNERS = { SWAY: [['sway', 1], ['run', 1]], COPY: [['from', 3], ['tint', 4, Uint8Array], ['base', 4, Uint8Array]], ROOM: [['pane', 4], ['shop', 4], ['fill', 4]], CABIN: [['car', 4]], map: [['uv', 2]] }          // what a kind has besides what all have
const ANY = [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 2], ['color', 3], ['give', 2], ['lit', 2, Int16Array], ['spot', 4]], SHEET = [['position', 3], ['normal', 3], ['spot', 2], ['more', 2], ['lit', 2, Int16Array], ['along', 3], ['over', 3], ['paint', 3], ['rim', 4]]         // and what everything else may have

// lights: the scene's; paint: as in main.js; passes: the shaders that work pictures out, see plate.js; things: what is there already; others: materials of what is
// yet to come, given a picture of one point to wear; ahead: what can be drawn before there is a town
export function early(renderer, { lights, paint, passes, things, others, ahead }) {
  const lit = () => { const s = new THREE.Scene(); for (const l of lights) s.add(l.clone()); return s }, eye = new THREE.Camera(), dot = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1); dot.colorSpace = THREE.SRGBColorSpace; dot.needsUpdate = true
  const corners = list => { const g = new THREE.BufferGeometry(); for (const [what, n, Kind = Float32Array] of list) g.setAttribute(what, new THREE.BufferAttribute(new Kind(n * 3), n, Kind === Uint8Array || Kind === Int8Array || what === 'lay')); g.setIndex(new THREE.BufferAttribute(new Uint32Array([0, 1, 2]), 1)); return g }
  const any = corners(ANY), sheet = corners(SHEET), wear = (scene, geometry, material) => { const m = new THREE.Mesh(geometry, material); m.frustumCulled = false; scene.add(m); return m }
  const { targets, first, alone, numbers, whole } = passes(), rest = others(dot), town = lit(), bare = new THREE.Scene(), aside = new THREE.Scene(), over = lit(), spare = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const kinds = KINDS.map(name => {
    const words = name.split(' '), map = words.includes('map'), kind = words.filter(w => w !== 'map').join(' ')
    const material = paint(0xffffff, kind === 'SWAY' ? THREE.DoubleSide : THREE.FrontSide, 0.08, kind); if (map) Object.assign(material, { map: dot, transparent: true, depthWrite: false })
    // drawn the way far.js has them drawn
    return Object.assign(wear(town, corners([['position', 3], ['normal', ...(words.includes('GLOSS') ? [3] : [4, Int8Array])], ['dye', 4, Uint8Array], ['lit', 2, Int16Array], ...(kind === 'GLOSS' ? [['lay', 2, Int16Array]] : []), ...words.flatMap(w => CORNERS[w] ?? [])]), material),
      { isBatchedMesh: true, _colorsTexture: null, _matricesTexture: null, _indirectTexture: null, _multiDrawInstances: null, _multiDrawStarts: new Int32Array(1), _multiDrawCounts: new Int32Array([3]), _multiDrawCount: 1 })
  })
  for (const m of rest) wear(town, any, m); town.add(...things); for (const m of alone) wear(bare, sheet, m); for (const m of [...first, ...numbers]) wear(aside, sheet, m); for (const m of whole) wear(over, any, m)
  for (const t of targets) renderer.initRenderTarget(t)          // or there would be nothing to compare with in them
  renderer.compile(town, eye); renderer.setRenderTarget(spare); for (const s of [aside, bare, over]) renderer.compile(s, eye); renderer.setRenderTarget(null)
  // everything there is to draw: which shaders it takes, and how
  const made = materials => [...new Set(materials.flatMap(m => [...renderer.properties.get(m).programs.values()]))], tasks = [{ needs: made(first), draw: ahead }]
  for (const [scene, target] of [[town, null], [bare, spare]]) for (const m of scene.children) if (m.material) tasks.push({ needs: made([m.material]), scene, target, m })
  const later = made([...numbers, ...whole]), many = tasks.length; let looked = 0
  return {
    // to be asked again and again. A question to a shader waits until the chip has done what it was told before, and the script with it. So it is done in two
    // goes: once half the shaders are there, and, now being true, the rest when the script has nothing else left to do. Each time all questions come first
    look(now = false) {
      if (!tasks.length || (!now && (tasks.length < many || performance.now() - looked < 30))) return; looked = performance.now()
      const due = tasks.filter(t => now || t.needs.every(p => p.isReady())); if (!now && due.length < many / 2) return; for (const p of [...due.flatMap(t => t.needs), ...(now ? later : [])]) { p.getUniforms(); p.getAttributes() }
      for (const t of due) tasks.splice(tasks.indexOf(t), 1); const { autoClear } = renderer; renderer.autoClear = false; for (const t of due) t.draw?.()          // (first, for it asks questions, too)
      for (const [scene, target] of [[town, null], [bare, spare]]) if (due.some(t => t.scene === scene)) { for (const m of scene.children) if (m.material) m.visible = due.some(t => t.m === m); renderer.setRenderTarget(target); renderer.render(scene, eye) }
      renderer.setRenderTarget(null); renderer.autoClear = autoClear; for (const { m } of due) { m && (m.visible = true); if (things.includes(m) && m.parent === town) town.remove(m) }          // (by now they may stand in the real scene, and there they stay)
    },
    // once everything has been drawn for real
    done() { for (const m of [...kinds.map(m => m.material), ...rest, ...first, ...alone, ...numbers, ...whole]) m.dispose(); for (const { geometry } of kinds) geometry.dispose(); any.dispose(); sheet.dispose(); spare.dispose(); dot.dispose() }
  }
}
