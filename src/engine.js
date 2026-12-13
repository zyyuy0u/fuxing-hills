import { film } from './film.js'
import { groundShadow } from './feet.js'
import * as T from 'three'
import { campus } from './campus.js'
import { player } from './player.js'
import { fitPlaza } from './plaza-fit.js'
import { climate } from './climate.js'
import { ground, deck, facade, onStairs, rails } from './terrain.js'
import { actor, scooter } from './actor.js'
import { room } from './rooms.js'
import { doors, spots } from './layout.js'
const { sin, cos, abs, atan2, hypot, min, max, PI } = Math,
  clamp = T.MathUtils.clamp
const approach = (a, b, r) => a + atan2(sin(b - a), cos(b - a)) * r
export function engine(canvas, renderer, assets) {
  const r =
    renderer ||
    new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFShadowMap
  const draw = r.isWebGLRenderer ? film(r) : null
  const w = campus(),
    cam = new T.PerspectiveCamera(58, 1, 0.058, 600),
    rooms = {}
  let zone = w,
    hero = assets ? player(assets.student) : actor(),
    bike = scooter(),
    time = 0,
    speed = 0,
    heading = 0,
    sunX = -400,
    sunZ = 0,
    orbit = 0
  rails(w)
  const mobile = matchMedia('(max-width: 820px), (pointer:coarse)').matches
  const soften = matchMedia('(prefers-reduced-motion: reduce)').matches
  let weather,
    walking = 0,
    cameraY = null,
    stepWave = 0
  if (assets) {
    const plaza = assets.plaza.scene,
      garden = assets.garden.scene
    fitPlaza(plaza, garden)
    for (const group of [plaza, garden]) {
      group.position.set(0, deck, facade)
      w.scene.add(group)
    }
    w.scene.updateMatrixWorld()
  }
  const p = {
    x: 0,
    z: 21,
    yaw: 0,
    pitch: 0.046,
    riding: false,
    first: false,
    room: null,
    zoom: 5.28,
  }
  const start = [3.48, 18.65],
    bikePos = bike.root.position
  bikePos.set(start[0], ground(...start), start[1])
  bike.root.rotation.y = 0.88
  const keys = new Set(),
    joy = { x: 0, y: 0 },
    addShadow = (parent, wid, d) => {
      let m = new T.Mesh(
        new T.PlaneGeometry(wid, d),
        new T.MeshBasicMaterial({ map: w.shade, transparent: true, depthWrite: false }),
      )
      m.rotation.x = -PI / 2
      m.position.y = 0.056
      parent.add(m)
    }
  const staticOnly = (o) => {
    o.traverse((c) => (c.castShadow = false))
  }
  for (let a of [hero, bike]) {
    staticOnly(a.root)
    w.scene.add(a.root)
    addShadow(a.root, a === hero ? 1.35 : 1.48, a === hero ? 1.01 : 3.3)
  }
  const footShadow = groundShadow(hero.root, 'hero'),
    bikeShadow = groundShadow(bike.root, 'bike')
  const actors = [
    [-4, -5, -4, 20],
    [4.8, 0, 4.8, 32],
    [-3.45, 15, -3.45, -5],
    [3, 16, 3, -4],
    [-2, -16, -2, -3],
    [-60, 25, -48, 25],
    [-21, 24, -4, 24],
    [-18, 35, 22, 35],
    [-15, 62, -15, 92],
    [25, 90, 25, 64],
    [54, 62, 54, 94],
    [48, 28, 6, 28],
    [32, -28, -44, -28],
    [-22, 112, -22, 45],
    [-40, 86, -65, 86],
    [-29, 15, -57, 15],
  ].map(([x, z, X, Z], i) => {
    const m = actor((i % 5) + 1),
      a = atan2(X - x, z - Z)
    addShadow(m.root, 1.17, 0.8)
    staticOnly(m.root)
    w.scene.add(m.root)
    return {
      m,
      x,
      z,
      X,
      Z,
      a,
      len: hypot(X - x, Z - z),
      v: 1.05 + (i % 5) * 0.13,
      t: [0.42, 0.8, 0.37, 0.7, 0.28][i % 5],
    }
  })
  const ring = new T.Mesh(
    new T.RingGeometry(1.37, 1.48, 64),
    new T.MeshBasicMaterial({
      color: 0xffc52e,
      transparent: true,
      opacity: 0.82,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  ring.rotation.x = -PI / 2
  w.scene.add(ring)
  // Partition large foliage batches so both the camera and the shadow
  // frustum can discard the far courtyards, even at standard quality.
  const foliage = []
  const matrix = new T.Matrix4(),
    tint = new T.Color(),
    spread = new T.Vector3(1.16, 1.16, 1)
  for (const source of w.scene.children.slice()) {
    if (!source.isInstancedMesh || !source.instanceColor || source.count < 1700) continue
    const regions = new Map()
    for (let j = 0; j < source.count; j++) {
      source.getMatrixAt(j, matrix)
      const cell = Math.round(matrix.elements[12] / 42) + 16 * Math.round(matrix.elements[14] / 42)
      if (!regions.has(cell)) regions.set(cell, [])
      regions.get(cell).push(j)
    }
    for (const indices of regions.values()) {
      const make = (step) => {
        const part = new T.InstancedMesh(
          source.geometry,
          source.material,
          Math.ceil(indices.length / step),
        )
        part.castShadow = part.receiveShadow = true
        for (let j = 0; j < part.count; j++) {
          source.getMatrixAt(indices[j * step], matrix)
          source.getColorAt(indices[j * step], tint)
          part.setMatrixAt(j, step === 1 ? matrix : matrix.scale(spread))
          part.setColorAt(j, tint)
        }
        w.scene.add(part)
        return part
      }
      foliage.push([make(1), make(3)])
    }
    source.removeFromParent()
    source.dispose()
  }
  if (assets)
    weather = climate({
      renderer: r,
      scene: w.scene,
      camera: cam,
      plaza: assets.plaza.scene,
      garden: assets.garden.scene,
      student: hero.root,
      assets,
      mobile,
      sun: w.sun,
      hemi: w.hemi,
    })
  let quality = 1
  function resize(q = quality) {
    quality = q
    for (const [tree, low] of foliage) {
      tree.visible = q !== 0
      low.visible = q === 0
    }
    w.sun.shadow.needsUpdate = true
    r.setPixelRatio(
      min(
        devicePixelRatio,
        q === 2 ? 1.65 : q === 1 ? 1 : 0.62,
        (q === 2 ? 2560 : q === 1 ? 1920 : 1024) / max(innerHeight, innerWidth),
      ),
    )
    r.setSize(innerWidth, innerHeight, false)
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', () => resize())
  function light(i) {
    if (weather) weather.light(i)
    else w.sun.userData = { x: 29, y: 65, z: 45 }
    sunX = -400
  }
  light(2)
  const dist = (a) => hypot(p.x - a.x, p.z - a.z)
  const nearest = () => spots.reduce((best, a) => (dist(a) < dist(best) ? a : best))
  function clear() {
    keys.clear()
    joy.x = joy.y = 0
  }
  function travel(x, z, yaw = 0) {
    clear()
    speed = 0
    cameraY = null
    stepWave = walking = 0
    heading = yaw
    orbit = 0
    Object.assign(p, { x, z, yaw, pitch: p.room ? 0.31 : 0.046, riding: false })
    zone.scene.add(hero.root)
  }
  function go(a) {
    p.room = null
    zone = w
    travel(a.sx, a.sz, a.yaw)
    if (a.i === 0) {
      bikePos.set(start[0], ground(...start), start[1])
      bike.root.rotation.y = 0.88
    }
  }
  function door() {
    if (p.room) return hypot(p.x - zone.exit[0], p.z - zone.exit[1]) < 2.8 ? p.room : null
    return doors.find((d) => dist(d) < 3.25)
  }
  function enter(d) {
    if (p.riding) return false
    if (p.room) {
      p.room = null
      zone = w
      travel(d.x, d.z, d.id === 'class' ? PI : PI / 2)
    } else {
      p.room = d
      if (!rooms[d.id]) {
        const z = (rooms[d.id] = room(d.id))
        z.scene.traverse((o) => {
          if (o.shadow) {
            o.shadow.autoUpdate = false
            o.shadow.needsUpdate = true
          }
        })
      }
      zone = rooms[d.id]
      travel(...zone.spawn)
    }
    return true
  }
  function free(x, z, rad) {
    const [l, h, t, b] = zone.bounds
    return (
      (p.room || rad < 0.55 || ground(x, z) <= 0.1) &&
      x >= l + rad &&
      x <= h - rad &&
      z >= t + rad &&
      z <= b - rad &&
      !zone.blocks.some(([a, b, c, d]) => x > a - rad && x < b + rad && z > c - rad && z < d + rad)
    )
  }
  function ride() {
    if (p.room) return '請先離開室內'
    if (p.riding) {
      for (let a of [1, -1, 0, 2]) {
        let x = p.x + sin(heading + (a * PI) / 2) * 1.19,
          z = p.z - cos(heading + (a * PI) / 2) * 1.19
        if (free(x, z, 0.32)) {
          travel(x, z, heading)
          return '已下車'
        }
      }
      return '請先移至空曠處'
    }
    if (ground(p.x, p.z) > 0.1) return '請先走到平地再上車'
    if (dist(bikePos) < 5.3 && free(bikePos.x, bikePos.z, 0.58)) {
      p.x = bikePos.x
      p.z = bikePos.z
    } else if (!free(p.x, p.z, 0.58)) return '旁邊空間不足'
    heading = p.yaw
    speed = 0
    p.riding = true
    p.pitch = 0.11
    orbit = 0
    return '已騎上機車'
  }
  function look(dx, dy) {
    p.yaw += dx * 0.004
    p.pitch = clamp(p.pitch + dy * 0.0035, -0.81, 1.02)
    orbit = 1.15
  }
  function step(dt) {
    const held = (a, b) => +(keys.has(a) || (!!b && keys.has(b)))
    const forward = clamp(held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') - joy.y, -1, 1)
    const turn = held('ArrowRight', 'KeyE') - held('ArrowLeft', 'KeyQ')
    const right = clamp(held('KeyD') - held('KeyA') + joy.x, -1, 1)
    let dx, dz
    if (p.riding) {
      speed = clamp(
        speed + ((speed * forward < 0 ? 12 : 7) * forward - 1.28 * Math.sign(speed)) * dt,
        -4,
        13.8,
      )
      if (!forward) speed *= Math.exp(-0.58 * dt)
      if (keys.has('Space')) speed *= Math.exp(-9 * dt)
      if (!forward && abs(speed) < 0.06) speed = 0
      heading +=
        clamp(turn + right, -1, 1) * dt * (speed < -0.3 ? -1 : 1) * (1.92 - abs(speed) * 0.043)
      orbit -= dt
      if (orbit < 0) p.yaw = approach(p.yaw, heading, 1 - Math.exp(-6 * dt))
      dx = sin(heading) * speed
      dz = -cos(heading) * speed
    } else {
      p.yaw += turn * dt * 2.19
      let len = hypot(forward, right)
      speed = min(len, 1) * (held('ShiftLeft', 'ShiftRight') ? 5.7 : 2.7)
      const angle = p.yaw + atan2(right, forward)
      if (speed > 0.03) heading = approach(heading, angle, 1 - Math.exp(-16 * dt))
      dx = sin(angle) * speed
      dz = -cos(angle) * speed
    }
    const rad = p.riding ? 0.57 : 0.31
    let px = p.x,
      pz = p.z
    const allowed = (x, z) =>
      free(x, z, rad) && (p.room || abs(ground(x, z) - ground(p.x, p.z)) <= 0.205)
    if (allowed(p.x + dx * dt, p.z)) p.x += dx * dt
    if (allowed(p.x, p.z + dz * dt)) p.z += dz * dt
    if (!p.riding) walking += hypot(p.x - px, p.z - pz) * (speed > 3 ? 2.66 : 4.94)
    if (px === p.x && pz === p.z) speed = 0
  }
  const proj = new T.Vector3()
  function render(dt, target) {
    time += dt
    for (let left = dt; left > 0; left -= 0.016) step(min(0.016, left))
    const indoors = !!p.room,
      y = indoors ? 0 : ground(p.x, p.z),
      pos = hero.root.position
    pos.set(p.x, y, p.z)
    hero.root.rotation.y = -heading
    hero.update(time, speed, p.riding)
    if (p.riding) {
      bikePos.copy(pos)
      bike.root.rotation.y = -heading
    }
    bike.update(time, p.riding ? speed : 0, p.riding)
    if (!indoors) {
      footShadow(
        w.sun.userData,
        time,
        speed,
        !p.riding && !onStairs(p.x, p.z) && !(abs(p.x) < 4.6 && p.z < -11 && p.z > -24),
      )
      bikeShadow(w.sun.userData, time, 0, true)
      if (hypot(p.x - sunX, p.z - sunZ) > 7) {
        sunX = p.x
        sunZ = p.z
        const { x, y, z } = w.sun.userData
        w.sun.position.set(sunX + x, y, sunZ + z)
        w.sun.target.position.set(sunX, 0, sunZ)
        w.sun.shadow.needsUpdate = true
      }
      for (let { m, x, z, X, Z, a, len, v, t } of actors) {
        const phase = (t + (time * v) / len) % 2,
          u = 1 - abs(1 - phase)
        m.root.position.set(x + (X - x) * u, 0, z + (Z - z) * u)
        m.root.position.y = ground(m.root.position.x, m.root.position.z)
        const rx = m.root.position.x - p.x,
          rz = m.root.position.z - p.z
        const lateral = rx * cos(p.yaw) + rz * sin(p.yaw),
          back = -rx * sin(p.yaw) + rz * cos(p.yaw)
        m.root.visible =
          dist(m.root.position) < 43 &&
          dist(m.root.position) > 0.93 &&
          !(Math.abs(lateral) < 0.7 && back > 0 && back < 7)
        if (m.root.visible) {
          m.root.rotation.y = -a + (phase > 1 ? PI : 0)
          m.update(time, v)
        }
      }
    }
    ring.visible = !!target && !indoors
    if (ring.visible) {
      ring.position.set(target.x, ground(target.x, target.z) + 0.074, target.z)
      ring.material.opacity = 0.78 + 0.19 * sin(time * 3)
    }
    let d = p.first ? 0 : indoors ? 2.21 : p.zoom + (p.riding ? 1.1 : 0)
    const bx = -sin(p.yaw),
      bz = cos(p.yaw),
      ax = bx * cos(p.pitch),
      az = bz * cos(p.pitch)
    if (cameraY === null || abs(cameraY - y) > 0.6) cameraY = y
    cameraY = T.MathUtils.damp(cameraY, y, 13, dt)
    stepWave = T.MathUtils.damp(
      stepWave,
      p.first && !p.riding && !soften && speed > 0.01 ? (speed > 3 ? 0.03 : 0.017) : 0,
      15,
      dt,
    )
    const sway = stepWave * sin(walking)
    const focus =
      cameraY + (p.first ? 1.63 + stepWave * sin(walking * 2 - 0.5) : indoors ? 1.37 : 2.05)
    // Shorten the boom at solid walls, maintaining an unobstructed line of sight.
    const walls = indoors ? [] : w.walls,
      [l, h, t, b] = zone.bounds
    for (let i = 0.11; i <= d; i += 0.095) {
      const x = p.x + i * ax,
        z = p.z + i * az
      if (
        (indoors && (x < l + 0.13 || x > h - 0.13 || z < t + 0.13 || z > b - 0.13)) ||
        walls.some((r) => x > r[0] - 0.19 && x < r[1] + 0.19 && z > r[2] - 0.19 && z < r[3] + 0.19)
      ) {
        d = max(0, i - 0.12)
        break
      }
    }
    const fy = focus + sin(p.pitch) * d
    cam.position.set(
      p.x + ax * d + sway * bz,
      clamp(fy, y + 0.41, indoors ? 2.83 : 12),
      p.z + az * d - sway * bx,
    )
    if (!indoors && abs(cam.position.x) < 4.5 && cam.position.z < -11 && cam.position.z > -24)
      cam.position.y = min(cam.position.y, 4.35)
    cam.rotation.order = 'YXZ'
    cam.rotation.y = -p.yaw
    cam.rotation.x =
      abs(fy - cam.position.y) > 0.001 && d > 0
        ? -atan2(cam.position.y - focus, d * cos(p.pitch))
        : -p.pitch
    cam.fov =
      (indoors ? 68 : cam.aspect < 1 ? 73 : p.first ? 69 : 58) + (p.riding ? abs(speed) * 0.56 : 0)
    cam.updateProjectionMatrix()
    hero.root.visible = d > 0.65
    if (!indoors && weather) {
      cam.updateMatrixWorld()
      weather.render(dt, quality)
    } else if (quality && draw) draw(zone.scene, cam)
    else r.render(zone.scene, cam)
    if (!ring.visible) return null
    proj.copy(ring.position)
    proj.y += 0.17
    proj.project(cam)
    return {
      x: ((proj.x + 1) * innerWidth) / 2,
      y: ((1 - proj.y) * innerHeight) / 2,
      behind: proj.z > 1 || proj.z < -1,
    }
  }
  return {
    p,
    render,
    keys,
    joy,
    clear,
    resize,
    light,
    go,
    door,
    enter,
    ride,
    look,
    dist,
    nearest,
    bikePos,
    free,
    get speed() {
      return speed
    },
    get quality() {
      return quality
    },
  }
}
