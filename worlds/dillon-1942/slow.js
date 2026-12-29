// A slow phone, to try the safety net in main.js on a quick machine. Only loaded for an address that asks for it:
//   index.html?slow=22            every picture costs 22 ms more on the graphics chip at full sharpness (less when it is coarser), and a quarter of that in the script
//   index.html?slow=22,8,10,14    the script's share by itself, 8 ms, and only from the 10th to the 14th second after the world is there
//   index.html?slow=0             costs nothing, and only shows the line at the top: seconds, sharpness, pictures a second, ms a picture
import * as THREE from 'three'

export function slowPhone(renderer) {
  const [chip, script = chip / 4, from = 0, to = 1e9] = location.search.match(/[?&]slow=([\d.,]*)/)[1].split(',').map(Number)
  const gl = renderer.getContext(), pixel = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  // real work for every pixel, and nothing of it to be seen
  const scene = new THREE.Scene(), flat = new THREE.Camera(), turns = { value: 0 }
  const veil = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({
    uniforms: { turns }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform int turns; void main() { float a = gl_FragCoord.x * 0.01; for (int i = 0; i < turns; i++) a = sin(a * 1.7 + gl_FragCoord.y * 0.013) + 0.5; gl_FragColor = vec4(a); }'
  })); veil.frustumCulled = false; scene.add(veil)
  const lay = () => { const { autoClear } = renderer; renderer.autoClear = false; renderer.render(scene, flat); renderer.autoClear = autoClear }
  if (chip) {          // how many turns make so many milliseconds here. A chip that has been idle is slow at first, so it is asked until it says the same twice
    turns.value = 60; for (let i = 0; i < 12; i++) { wait(); const t = performance.now(); for (let k = 0; k < 3; k++) lay(); wait(); const k = chip / ((performance.now() - t) / 3); turns.value = Math.max(1, Math.min(20000, Math.round(turns.value * k))); if (i > 3 && Math.abs(k - 1) < 0.06) break }
  }
  const line = document.createElement('div'); line.style.cssText = 'position:fixed;left:0;right:0;top:max(8px,env(safe-area-inset-top,0px));text-align:center;font:13px ui-monospace,Menlo,monospace;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none;z-index:9'; document.body.append(line)
  let began = 0, shown = 0, pictures = 0; const now_ = () => began ? (performance.now() - began) / 1000 : 0, on = () => { const t = now_(); return t >= from && t < to }
  return {
    log: [],
    chip() { if (chip && on()) lay() },
    script() { if (on()) { const end = performance.now() + script; while (performance.now() < end); } },
    tell(now, pacing) {          // once for every picture shown
      began ||= now; shown ||= now; pictures++; if (now - shown < 1000) return
      const said = `${now_().toFixed(0)}s  x${pacing.sharp.toFixed(2)}  ${Math.round(pictures * 1000 / (now - shown))}/s  ${pacing.cost.toFixed(1)}ms`; this.log.push(said); line.textContent = said; shown = now; pictures = 0
    }
  }
}
