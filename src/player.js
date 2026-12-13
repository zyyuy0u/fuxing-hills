// The Blender student faces +Z. All posing is done in that bind space before
// rotating the complete character to the game's -Z forward convention.
import * as T from 'three'
const { PI, sin, cos, sqrt, acos, atan2 } = Math
const V = T.Vector3,
  Q = T.Quaternion
const clamp = T.MathUtils.clamp

function ridingHelmet(head, bind) {
  const group = new T.Group()
  group.quaternion.copy(bind).invert()
  group.name = 'Open-face helmet'
  head.add(group)
  const shell = new T.MeshStandardMaterial({
    color: 0x1a304c,
    metalness: 0.24,
    roughness: 0.3,
    side: T.DoubleSide,
  })
  const trim = new T.MeshStandardMaterial({ color: 0x151c26, roughness: 0.58 })
  const pin = new T.MeshStandardMaterial({ color: 0xe8b358, roughness: 0.37, metalness: 0.48 })
  function add(g, m, x, y, z, sx, sy, sz) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(sx, sy, sz)
    group.add(o)
    return o
  }
  const sphere = new T.SphereGeometry(1, 20, 10)
  add(
    new T.SphereGeometry(1, 32, 14, 0, 2 * PI, 0, 1.72),
    shell,
    0,
    0.134,
    -0.009,
    0.112,
    0.118,
    0.135,
  )
  add(
    new T.SphereGeometry(1, 32, 12, PI - 0.26, PI + 0.52, 1.72, 0.8),
    shell,
    0,
    0.134,
    -0.009,
    0.112,
    0.118,
    0.135,
  )
  add(sphere, trim, 0, 0.127, 0.112, 0.111, 0.01, 0.051).rotation.x = 0.07
  for (const side of [-1, 1]) {
    add(sphere, shell, side * 0.089, 0.079, -0.014, 0.028, 0.063, 0.06)
    add(sphere, pin, side * 0.117, 0.096, 0.011, 0.004, 0.011, 0.011)
    const a = new V(0.091 * side, 0.089, 0.015),
      b = new V(0.031 * side, -0.021, 0.058)
    const strap = new T.Mesh(new T.BoxGeometry(0.008, a.distanceTo(b), 0.016), trim)
    strap.position.lerpVectors(a, b, 0.5)
    strap.quaternion.setFromUnitVectors(new V(0, 1, 0), a.sub(b).normalize())
    group.add(strap)
  }
  add(sphere, trim, 0, -0.02, 0.058, 0.038, 0.006, 0.011)
  return group
}

// The source has a single bone per hand. Add a small bind-space curl morph
// for the four fingers, leaving the thumb on the far side of the grip.
function gripMorph(mesh) {
  const g = mesh.geometry,
    { position, normal } = g.attributes
  const p = position.clone(),
    n = normal.clone()
  const side = Math.sign(position.getX(0))
  const radius = 0.026
  for (let i = 0; i < p.count; i++) {
    const x = side * p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const arc = 0.732 - y
    if (arc <= 0 || (z > 0.081 && x < 0.246 && y > 0.699)) continue
    const angle = arc / radius
    const center = 0.255 - 0.285 * Math.max(0, arc - 0.018)
    const reach = radius + x - center
    p.setX(i, side * (0.255 - radius + reach * cos(angle)))
    p.setY(i, 0.732 - reach * sin(angle))
    const nx = side * n.getX(i),
      ny = n.getY(i)
    n.setX(i, side * (nx * cos(angle) + ny * sin(angle)))
    n.setY(i, ny * cos(angle) - nx * sin(angle))
  }
  g.morphAttributes = { position: [p], normal: [n] }
  mesh.updateMorphTargets()
  return mesh.morphTargetInfluences
}

export function player(gltf) {
  const root = new T.Group()
  const body = gltf.scene,
    grips = []
  body.updateMatrixWorld(true)
  const bones = {},
    bind = {},
    parentInverse = {}
  body.traverse((o) => {
    if (o.isSkinnedMesh) {
      // A rest-pose bounding sphere can exclude a swinging shoe or hand.
      o.frustumCulled = false
      o.receiveShadow = true
      if (o.parent.name.includes('Hands')) grips.push(gripMorph(o))
    }
    if (!o.isBone) return
    bones[o.name] = o
    bind[o.name] = o.getWorldQuaternion(new Q())
    parentInverse[o.name] = o.parent.getWorldQuaternion(new Q()).invert()
  })
  const helmet = ridingHelmet(bones.head, bind.head)
  const sides = [
    [-1, '_r'],
    [1, '_l'],
  ]
  // Convert model-space offsets to the roll and local axes of each Blender bone.
  function pose(name, x = 0, y = 0, z = 0) {
    bones[name].quaternion
      .copy(parentInverse[name])
      .multiply(new Q().setFromEuler(new T.Euler(x, y, z, 'XYZ')))
      .multiply(bind[name])
  }
  const pelvis = bones.pelvis
  const rest = Object.values(bones).map((b) => [b, b.position.clone(), b.quaternion.clone()])
  function reset() {
    for (const [b, p, q] of rest) {
      b.position.copy(p)
      b.quaternion.copy(q)
    }
  }
  // Sample once at load, then let AnimationMixer cross-fade the original
  // idle and walk with the longer, faster strides required by free roam.
  function sample(name, frames, set) {
    const times = [],
      tracks = [],
      positions = []
    const values = rest.map(() => [])
    for (let i = 0; i <= frames; i++) {
      reset()
      set(i / frames)
      times.push(i / frames)
      positions.push(...pelvis.position.toArray())
      rest.forEach(([b], j) => values[j].push(...b.quaternion.toArray()))
    }
    tracks.push(new T.VectorKeyframeTrack('pelvis.position', times, positions))
    rest.forEach(([b], j) =>
      tracks.push(new T.QuaternionKeyframeTrack(b.name + '.quaternion', times, values[j])),
    )
    reset()
    body.updateMatrixWorld(true)
    return new T.AnimationClip(name, 1, tracks)
  }
  function gait(t, run) {
    const span = run ? 0.378 : 0.318,
      contact = run ? 0.32 : 0.5
    const phase = (t + 0.25 - contact / 2) * 2 * PI
    const swing = cos(phase)
    const legs = []
    let hip = run ? 0.792 + 0.082 * swing * swing : 0.89 - 0.065 * swing * swing
    for (const [side, s] of sides) {
      const u = (t + (side > 0 ? 0 : 0.5)) % 1,
        q = Math.max(0, (u - contact) / (1 - contact))
      const lift = sin(PI * q)
      const z = span * (q > 0 ? -cos(PI * q) : 1 - (2 * u) / contact) - (run ? 0.108 : 0) * lift
      const y = 0.085 + lift * (run ? 0.294 : 0.133) * (1 + 0.44 * cos(PI * q))
      hip = Math.min(hip, y + sqrt(0.815 ** 2 - z * z))
      legs.push({ side, s, z, y, lift })
    }
    pelvis.position.set(0.012 * sin(phase), hip, 0)
    pose('spine', run ? 0.14 : 0.05, -0.07 * swing, 0.028 * sin(phase))
    pose('chest', run ? 0.05 : 0.01, -0.062 * swing)
    pose('head', run ? -0.16 : -0.06, 0.1 * swing, -0.022 * sin(phase))
    for (const { side, s, z, y, lift } of legs) {
      const a = 0.4383,
        b = 0.3778,
        drop = hip - y
      const knee = acos(clamp((z * z + drop * drop - a * a - b * b) / (2 * a * b), -1, 1))
      const thigh = atan2(-z, drop) - atan2(b * sin(knee), a + b * cos(knee))
      pose('thigh' + s, thigh + 0.0365)
      pose('calf' + s, knee - 0.1001)
      pose('foot' + s, 0.0636 - thigh - knee + lift * (run ? 0.91 : 0.36))
      pose('upperarm' + s, side * swing * (run ? 0.68 : 0.42) + (run ? 0.21 : 0), 0, side * 0.085)
      pose('lowerarm' + s, run ? -1.24 : -0.24, 0, -side * 0.087)
    }
  }
  // The footboards and grips are fixed relative to the scooter. Solve the
  // two-link chains against those points in the unrotated model space.
  function riding() {
    pelvis.position.set(0, 0.866, -0.129)
    pose('spine', 0.175)
    pose('head', -0.175)
    function absolute(name, rotation) {
      const bone = bones[name]
      bone.quaternion
        .copy(bone.parent.getWorldQuaternion(new Q()).invert())
        .multiply(rotation)
        .multiply(bind[name])
    }
    function link(a, b, c, target, pole) {
      const start = bones[a].getWorldPosition(new V())
      const straight = target.clone().sub(start),
        dist = straight.length()
      straight.normalize()
      const l = bones[b].position.length(),
        r = bones[c].position.length()
      const reach = (l * l + dist * dist - r * r) / (2 * dist)
      const bend = pole.addScaledVector(straight, -pole.dot(straight)).normalize()
      const first = straight
        .clone()
        .multiplyScalar(reach)
        .addScaledVector(bend, sqrt(Math.max(0, l * l - reach * reach)))
      const second = target.sub(start).sub(first)
      function aim(parent, child, d) {
        const restDir = bones[child].position.clone().applyQuaternion(bind[parent]).normalize()
        absolute(parent, new Q().setFromUnitVectors(restDir, d.normalize()))
      }
      aim(a, b, first)
      aim(b, c, second)
    }
    for (const [side, s] of sides) {
      link(
        'thigh' + s,
        'calf' + s,
        'foot' + s,
        new V(0.125 * side, 0.401, 0.15),
        new V(0.32 * side, 0, 1),
      )
      absolute('foot' + s, new Q())
      link(
        'upperarm' + s,
        'lowerarm' + s,
        'hand' + s,
        new V(0.283 * side, 1.082, 0.304),
        new V(0.38 * side, -1, 0),
      )
      absolute('hand' + s, new Q().setFromEuler(new T.Euler(-1.285, -side * 1.45, 0)))
    }
  }
  const stride = sample('Stride', 48, (t) => gait(t, false))
  const run = sample('Run', 48, (t) => gait(t, true))
  const seat = sample('Ride', 1, riding)
  const mixer = new T.AnimationMixer(body)
  const clips = ['Idle', 'Walk'].map((name) => T.AnimationClip.findByName(gltf.animations, name))
  const actions = [...clips, stride, run, seat].map((clip) => mixer.clipAction(clip).play())
  body.rotation.y = PI
  root.add(body)
  let last = 0,
    blend = 0,
    phase = 0,
    pace = 0
  function update(time, speed = 0, riding = false) {
    const dt = clamp(time - last, 0, 0.1),
      v = Math.abs(speed)
    last = time
    blend = riding ? 0 : T.MathUtils.damp(blend, Math.min(1, v * 2.35), 24, dt)
    pace = T.MathUtils.damp(pace, riding ? 0 : v, 17, dt)
    const brisk = T.MathUtils.smoothstep(pace, 1.38, 2.65)
    const fast = T.MathUtils.smoothstep(pace, 2.8, 5.4)
    const cycle = T.MathUtils.lerp(T.MathUtils.lerp(0.904, 1.272, brisk), 2.3625, fast)
    phase = (phase + dt * (riding ? 0 : Math.min(2.72, v / cycle))) % 1
    const weights = [
      riding ? 0 : 1 - blend,
      blend * (1 - brisk),
      blend * (brisk - fast),
      blend * fast,
      riding ? 1 : 0,
    ]
    for (let i = 0; i < actions.length; i++) {
      const a = actions[i]
      a.enabled = weights[i] > 0.00001
      a.weight = weights[i]
      a.time = i === 0 ? time % a.getClip().duration : phase
    }
    for (const grip of grips) grip[0] = riding ? 1 : 0.115 + 0.53 * fast
    helmet.visible = riding
    mixer.update(0)
  }
  update(0)
  return { root, update }
}
