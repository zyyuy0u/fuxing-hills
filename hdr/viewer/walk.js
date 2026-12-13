// Study coordinates use Three's +Z towards the southern end of the plaza.
// Surfaces are driven by the same provisional stair dimensions as Blender.
import plan from '../environment/measures.json'
const depth = plan.entrance_run * plan.entrance_risers
const landing = plan.entrance_risers * plan.entrance_rise
const channel = plan.entrance_half_width - 0.53
const outset = plan.planter_width / 2 + 0.35
export function floor(x, z) {
  if (z < -7.4 || z > 34.1 || x < -21 || x > 12.2) return null
  if (z > 10.82 && x < plan.library_face_x + 1.05) return null
  if (
    z > -plan.planter_y - plan.planter_length / 2 - 0.35 &&
    Math.abs(Math.abs(x) - plan.planter_x) < outset
  )
    return null
  if (z > 5.44) return 0
  if (x < -5.46) {
    if (z >= 3.5 && z <= 4.66 && x < -6.15)
      return Math.min(landing, 0.03 + (landing - 0.03) * Math.max(0, (x + 18.6) / 10.55))
    if (z >= 1.92 && z <= 4.15 && x > -7.68 && x < -6.13) return landing
    if (x < -19.03 || z > 5.4) return 0
    return null
  }
  if (Math.abs(x) > channel) return z > Math.max(depth, 3.62) + 0.32 ? 0 : null
  if (z >= depth + 0.2) return 0
  if (Math.abs(x - 0.52) < 0.34 && z > -0.26) return null
  return z < 0
    ? landing
    : Math.min(
        landing,
        plan.entrance_rise * Math.max(0, Math.ceil((depth - z) / plan.entrance_run)),
      )
}
export function walker(hero, camera, controls, animate, onView = () => {}, canSway = () => true) {
  const held = new Set()
  let moving = false,
    active = false,
    first = false
  const up = () => held.clear()
  addEventListener('blur', up)
  addEventListener('keydown', (e) => {
    if (
      !active ||
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.matches('input,textarea,select')
    )
      return
    if (e.code === 'KeyV') {
      toggle()
      return
    }
    held.add(e.code)
  })
  addEventListener('keyup', (e) => held.delete(e.code))
  let phase = 0,
    lag = 0
  const offset = hero.position.clone().set(0, 0, 0)
  function toggle() {
    if (!active) return
    first = !first
    const ray = camera.position.clone().sub(controls.target).normalize()
    const dist = first ? 0.06 : 4.8
    controls.minDistance = first ? 0.06 : 1.3
    controls.maxDistance = first ? 0.06 : 7
    phase = 0
    lag = 0
    offset.set(0, 0, 0)
    controls.target.x = hero.position.x
    controls.target.z = hero.position.z
    controls.maxPolarAngle = Math.PI * (first ? 0.83 : 0.526)
    controls.target.y = hero.position.y + (first ? 1.62 : 1.39)
    camera.position.copy(controls.target).addScaledVector(ray, dist)
    hero.visible = !first
    onView(first)
    controls.update()
  }
  function steady(dt, dist, vertical, axis) {
    phase += dist * ((2 * Math.PI) / 0.904)
    lag = (lag - vertical) * Math.exp(-dt * 11)
    const sway = first && canSway() && dist > 0.00005
    const roll = sway ? 0.016 * Math.sin(phase) : 0
    const lift = lag + (sway ? 0.02 * Math.sin(2 * phase - 0.6) : 0)
    const target = offset.clone().set(roll * Math.cos(axis), lift, -roll * Math.sin(axis))
    const step = target.sub(offset).multiplyScalar(1 - Math.exp(-dt * 24))
    if (step.lengthSq() < 1e-12) return
    camera.position.add(step)
    controls.target.add(step)
    offset.add(step)
    controls.update()
  }
  return {
    toggle,
    hold(code, on) {
      if (on && active) held.add(code)
      else held.delete(code)
    },
    start(on) {
      active = on
      lag = phase = 0
      offset.set(0, 0, 0)
      first = false
      moving = false
      up()
      hero.visible = true
      controls.enablePan = !on
      if (on) {
        controls.minDistance = 1.3
        controls.maxDistance = 7
        controls.maxPolarAngle = Math.PI * 0.526
        animate(false)
      } else controls.maxPolarAngle = Math.PI * 0.65
    },
    tick(dt) {
      if (!active) return
      const forward = Number(held.has('KeyW')) - Number(held.has('KeyS')),
        right = Number(held.has('KeyD')) - Number(held.has('KeyA'))
      const axis = controls.getAzimuthalAngle()
      const walk = !!(forward || right)
      if (walk !== moving) {
        moving = walk
        animate(walk)
      }
      if (!walk) {
        steady(dt, 0, 0, axis)
        return
      }
      const d = (Math.min(dt, 0.12) * 1.23) / Math.hypot(forward, right)
      const dx = (right * Math.cos(axis) - forward * Math.sin(axis)) * d
      const dz = (-forward * Math.cos(axis) - right * Math.sin(axis)) * d
      const pos = hero.position,
        prev = pos.clone()
      let height = floor(pos.x + dx, pos.z)
      if (height !== null && Math.abs(height - pos.y) < 0.26) {
        pos.x += dx
        pos.y = height + 0.004
      }
      height = floor(pos.x, pos.z + dz)
      if (height !== null && Math.abs(height - pos.y) < 0.26) {
        pos.z += dz
        pos.y = height + 0.004
      }
      const angle = Math.atan2(dx, dz) - hero.rotation.y
      hero.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 14)
      const delta = pos.clone().sub(prev)
      camera.position.add(delta)
      controls.target.add(delta)
      steady(dt, Math.hypot(delta.x, delta.z), delta.y, axis)
      controls.update()
    },
  }
}
