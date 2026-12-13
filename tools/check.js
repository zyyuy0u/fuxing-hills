// Diagnostic entry point. This is not included in the release.
import { engine } from '../src/engine.js'
import { course, lapStart } from '../src/lap.js'
import { spots, doors } from '../src/layout.js'
const game = engine(null, { shadowMap: {}, setSize() {}, setPixelRatio() {}, render() {} }),
  p = game.p
const assert = (v, s) => {
  if (!v) throw Error(s)
}
const report = []
for (const a of spots) {
  game.go(a)
  assert(game.free(p.x, p.z, 0.31), 'blocked arrival ' + a.name)
  assert(game.free(a.x, a.z, 0.31), 'blocked marker ' + a.name)
  report.push(a.name + ' OK')
}
function walkTo(x, z) {
  let n = 0
  game.keys.add('KeyW')
  game.keys.add('ShiftLeft')
  while (n < 165 && Math.hypot(p.x - x, p.z - z) > 0.22) {
    p.yaw = Math.atan2(x - p.x, p.z - z)
    game.render(0.045, null)
    n++
  }
  game.clear()
  assert(n < 165, 'failed route ' + [x, z, p.x, p.z].join(' '))
}
game.go(spots[0])
walkTo(0, -11)
assert(game.door() === doors[0], 'class prompt')
for (let i = 0; i < 2; i++) {
  game.go(spots[i])
  const d = doors[i]
  walkTo(d.x, d.z)
  assert(game.door() === d, 'entrance prompt')
  game.enter(d)
  assert(p.room === d && game.free(p.x, p.z, 0.31), 'room spawn')
  walkTo(0, 0)
  game.enter(d)
  assert(!p.room && game.free(p.x, p.z, 0.31), 'room return')
  report.push(d.level + ' OK')
}
game.go(lapStart)
for (let a of course) walkTo(a.x, a.z)
report.push('lap ' + course.length + ' OK')
game.go(spots[0])
game.ride()
assert(p.riding, 'mount')
game.keys.add('KeyW')
game.keys.add('KeyA')
for (let i = 0; i < 15; i++) game.render(0.07, null)
assert(game.speed > 3 && Math.abs(p.yaw) > 0.1, 'accelerate + turn')
game.keys.delete('KeyW')
game.keys.add('Space')
for (let i = 0; i < 12; i++) game.render(0.07, null)
assert(game.speed < 0.2, 'brake')
game.ride()
assert(!p.riding, 'dismount')
report.push('scooter OK')
game.go(spots[0])
walkTo(6, -5)
game.keys.add('KeyW')
p.yaw = 0
for (let i = 0; i < 80; i++) game.render(0.1, null)
assert(p.z >= -8.25 && p.z < -8, 'planter collision ' + p.z)
game.go({ sx: 0.52, sz: -6, yaw: 0 })
game.keys.add('KeyW')
for (let i = 0; i < 40; i++) game.render(0.08)
assert(p.z > -8.7, 'stair rail collision')
game.go({ sx: -19.2, sz: -7.96, yaw: Math.PI / 2 })
walkTo(-6.65, -7.96)
assert(!p.riding && game.ride().includes('平地'), 'elevated mount')
report.push('front steps, western ramp and mounting rules OK')
report.push('collision OK')
window.testResults = report
