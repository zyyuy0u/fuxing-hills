import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import * as T from 'three'
import assert from 'node:assert/strict'
const path = fileURLToPath(new URL('.', import.meta.url))
const js = await build({
  entryPoints: ['walk.js'],
  absWorkingDir: path,
  write: false,
  bundle: true,
  format: 'esm',
})
const { walker, floor } = await import(
  'data:text/javascript;base64,' + Buffer.from(js.outputFiles[0].text).toString('base64')
)
const events = {}
globalThis.addEventListener = (name, fn) => (events[name] = fn)
const hero = new T.Object3D(),
  camera = new T.Object3D()
const controls = {
  target: new T.Vector3(0, 1.39, 15),
  update() {},
  getAzimuthalAngle() {
    return 0
  },
}
const move = walker(hero, camera, controls, () => {})
const key = (code) => events.keydown({ code, target: { matches: () => false } })
function step(k, frames) {
  key(k)
  const heights = new Set()
  for (let i = 0; i < frames; i++) {
    move.tick(0.04)
    heights.add(Math.round(100 * (hero.position.y - 0.004)))
    assert.notEqual(floor(hero.position.x, hero.position.z), null)
  }
  events.keyup({ code: k })
  return [...heights]
}
hero.position.set(0, 0.008, 15)
camera.position.set(0, 1.98, 19.8)
move.start(true)
assert.deepEqual(step('KeyW', 350), [0, 16, 32, 48, 64, 80, 96, 112, 128, 144])
assert.ok(hero.position.z < 0)
assert.deepEqual(step('KeyS', 350), [144, 128, 112, 96, 80, 64, 48, 32, 16, 0])
key('KeyV')
assert.equal(hero.visible, false)
key('KeyV')
assert.equal(hero.visible, true)
hero.position.set(0.52, 0.004, 5)
step('KeyW', 110)
assert.ok(hero.position.z >= 3.43)
hero.position.set(-20, 0.004, 4)
step('KeyD', 310)
assert.ok(Math.abs(hero.position.y - 1.444) < 0.01)
hero.position.set(8.6, 0.004, 16)
step('KeyS', 200)
assert.ok(hero.position.z < 19)
console.log('Verified stairs both ways, rail, ramp, planter, first-person view.')
// One complete first-person ascent. The camera must settle without accumulating bob.
hero.position.set(0, 0.004, 15)
controls.target.set(0, 1.39, 15)
camera.position.set(0, 1.98, 19.8)
move.start(true)
move.toggle()
let eye = camera.position.y - hero.position.y
let span = []
move.hold('KeyW', true)
for (let i = 0; i < 358; i++) {
  move.tick(0.04)
  if (hero.position.z > 5.5) span.push(camera.position.y - hero.position.y)
}
move.hold('KeyW', false)
for (let i = 0; i < 80; i++) move.tick(0.04)
assert.ok(Math.max(...span) - Math.min(...span) > 0.015)
assert.ok(Math.max(...span) - Math.min(...span) < 0.044)
assert.ok(Math.abs(camera.position.y - hero.position.y - eye) < 0.0001)
assert.ok(camera.position.y > 3.04 && camera.position.y < 3.11)
move.toggle()
assert.equal(hero.visible, true)
console.log('Verified first-person sway, stair smoothing and return to eye height.')
