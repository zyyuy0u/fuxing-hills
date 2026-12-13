import * as T from 'three'
import { canvas, PI } from './kit.js'
import bark from '../media/bark_brown_01.webp'

const { sin, cos } = Math

// Each card is a spray on one twig. The tint and the incoming light are applied by
// the instanced mesh. Paint the veins and the folded faces into the sRGB texture.
export function foliageMaps(random) {
  function stroke(c, x, y, u, v, width, rgb) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.strokeStyle = rgb
    c.lineWidth = width
    c.stroke()
  }

  function blade(c, x, y, angle, length, width, light) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    const shade = (m) => 'rgb(' + [250 * light * m, 255 * light * m, 231 * light * m].join(',') + ')'
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(length * 0.35, s * width, length * 0.6, s * width * 0.76, length, 0)
      c.fillStyle = shade(s < 0 ? 1 : 0.78)
      c.fill()
    }
    if (width > 7) stroke(c, 0, 0, length * 0.87, 0, 1.1, shade(1.2))
    c.restore()
  }

  function spray(shrub, fir = false) {
    return canvas(512, 512, (c) => {
      c.translate(22, 18)
      c.scale(0.91, 0.93)
      const twigs = shrub ? 18 : fir ? 28 : 34
      for (let j = 0; j < twigs; j++) {
        const a = 1.22 * sin(j * 2.42) * (0.66 + random() * 0.42)
        const length = (0.62 + 0.38 * random()) * (shrub ? 344 : 375) * (1 - Math.abs(a) * 0.29)
        const x = 252 + (random() - 0.5) * 48,
          y = 440 - random() * 55,
          u = x + sin(a) * length,
          v = y - cos(a) * length
        const light = 0.59 + random() * 0.32 + (0.13 * j) / twigs
        stroke(c, x, y, u, v, shrub ? 3 : 2.5, '#976d53')
        const count = fir ? 60 : shrub ? 12 : 25
        for (let i = 0; i < count; i++) {
          const t = (shrub ? 0.2 : 0.3) + ((shrub ? 0.8 : 0.7) * (i + random())) / count
          const scale = (0.45 + random() * 0.65) * (1.3 - 0.4 * t)
          const dir = a - PI / 2 + (i % 2 ? -1 : 1) * (random() * 0.95 + 0.44)
          blade(
            c,
            x + (u - x) * t,
            y + (v - y) * t,
            dir,
            (fir ? 49 : shrub ? 67 : 43) * scale,
            (fir ? 5 : shrub ? 22 : 13) * scale,
            light * (0.48 + 0.47 * t + random() * 0.34),
          )
        }
      }
    })
  }
  const blossoms = canvas(256, 256, (c) => {
    for (const [x, y, r] of [
      [48, 98, 41],
      [147, 57, 47],
      [201, 151, 38],
      [96, 184, 57],
    ]) {
      c.save()
      c.translate(x, y)
      c.rotate(random() * PI)
      c.scale(1, 0.66 + random() * 0.32)
      const tint = c.createRadialGradient(0, 0, 0, 0, 0, r)
      tint.addColorStop(0, '#881b31')
      tint.addColorStop(0.43, '#edacbe')
      tint.addColorStop(1, '#fff8fa')
      for (let j = 0; j < 5; j++) {
        c.rotate((2 * PI) / 5)
        c.beginPath()
        c.ellipse(r * 0.47, 0, 0.53 * r, 0.36 * r, 0.15, 0, PI * 2)
        c.fillStyle = tint
        c.fill()
        stroke(c, 0, 0, 0.83 * r, 0.06 * r, 1, '#ffedee86')
      }
      for (let j = 0; j < 9; j++) {
        const q = random() * r * 0.26
        stroke(c, 0, 0, q * cos(j * 2.4), q * sin(j * 2.4), 2.4, '#ffc153')
      }
      c.restore()
    }
  })
  return [spray(false), spray(false, true), spray(true), blossoms]
}

// A continuous tapered tube needs only one ring per bend. Keep the bark UVs
// continuous along each limb and duplicate only the vertices at the back seam.
export function trunkBatch(scene) {
  const p = [],
    n = [],
    uv = [],
    colors = [],
    ix = []
  const tangent = new T.Vector3(),
    radial = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3()
  const ring = new T.Vector3(),
    tint = new T.Color()
  function limb(path, sides, color) {
    tint.set(color)
    let distance = 0
    for (let j = 0; j < path.length; j++) {
      const a = path[Math.max(0, j - 1)],
        b = path[Math.min(path.length - 1, j + 1)],
        [x, y, z, r] = path[j]
      tangent.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      if (j === 0) u.set(Math.abs(tangent.x) < 0.9 ? 1 : 0, 0, Math.abs(tangent.x) < 0.9 ? 0 : 1)
      v.crossVectors(tangent, u).normalize()
      u.crossVectors(v, tangent)
      distance += Math.hypot(x - a[0], y - a[1], z - a[2])
      for (let i = 0; i <= sides; i++) {
        const angle = (i * 2 * PI) / sides
        radial.copy(u).multiplyScalar(cos(angle)).addScaledVector(v, sin(angle))
        const lobe = 1 + 0.085 * sin(angle * 4 + x) + 0.055 * sin(angle * 3 + distance)
        ring.set(x, y, z).addScaledVector(radial, r * lobe)
        const k = p.length / 3
        p.push(ring.x, ring.y, ring.z)
        n.push(radial.x, radial.y, radial.z)
        uv.push((i / sides) * Math.max(0.31, path[0][3] * 3.8), distance / 1.76)
        const ao = Math.min(1, 0.49 + y * 0.46) * (0.96 + (lobe - 1) * 1.46)
        colors.push(tint.r * ao, tint.g * ao, tint.b * ao)
        if (j && i) ix.push(k - sides - 2, k - sides - 1, k, k, k - 1, k - sides - 2)
      }
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', p, 3],
      ['normal', n, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, size))
    g.setIndex(ix)
    const map = new T.TextureLoader().load(bark)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ map, vertexColors: true }))
    mesh.name = '枝幹與板根'
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  return { limb, finish }
}

// White chips in a weathered grey cement matrix. One repeated map is sampled
// in local metres so the chip size stays constant across the different beds.
export function planterEdging(scene, random) {
  const aggregate = canvas(512, 512, (c) => {
    c.fillStyle = '#a49f95'
    c.fillRect(0, 0, 512, 512)
    const palette = ['#dfdcd4', '#ccc6ba', '#7e7975', '#686560', '#e4dbcb', '#514f4b']
    for (let j = 0; j < 31000; j++) {
      const x = random() * 512,
        y = random() * 512
      const s = 0.45 + random() ** 3 * 2.2
      c.fillStyle = palette[Math.floor(random() * palette.length)]
      c.beginPath()
      c.ellipse(x, y, s, s * 0.79, x, 0, PI * 2)
      c.fill()
    }
    for (let j = 0; j < 170; j++) {
      c.fillStyle = random() > 0.5 ? '#68634d0c' : '#ffffff0e'
      c.beginPath()
      c.ellipse(random() * 512, random() * 512, 8 + random() * 76, random() * 45, random(), 0, PI * 2)
      c.fill()
    }
  })
  aggregate.wrapS = aggregate.wrapT = T.RepeatWrapping
  const p = [],
    uv = [],
    colors = [],
    ix = []
  const tone = new T.Color()
  // Trace both flanks, the eased corners and top of each scalloped coping
  // stone. Darken the bottom and the joints in the vertex colours.
  function stone(x, z, width, height, along, color) {
    tone.set(color)
    const from = p.length / 3
    const steps = 10
    const arc = (t) => height + 0.161 * Math.sqrt(Math.max(0, 1 - t * t))
    const u0 = random()
    for (let i = 0; i <= steps; i++) {
      const t = -cos((PI * i) / steps)
      const top = arc(t)
      const l = width * t * 0.5
      const edge = i === 0 || i === steps
      const points = [
        [-0.066, 0, 0.41],
        [-0.066, top - 0.012, 1],
        [-0.054, top, 1.19],
        [0.054, top, 1.19],
        [0.066, top - 0.012, 1],
        [0.066, 0, 0.41],
      ]
      for (let j = 0; j < points.length; j++) {
        const [d, y, bright] = points[j]
        const k = p.length / 3
        p.push(x + (along ? l : -d), y, z + (along ? d : l))
        const b = bright * (edge ? 0.65 : 1)
        colors.push(tone.r * b, tone.g * b, tone.b * b)
        uv.push(u0 + l, j <= 1 ? y : j > 3 ? 1.1 - y : top + 0.066 + d)
        if (i && j) ix.push(k - 7, k - 6, k, k, k - 1, k - 7)
      }
    }
    for (const k of [from, from + steps * 6]) ix.push(k, k + 1, k + 4, k, k + 4, k + 5)
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [name, data, size] of [
      ['position', p, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, size))
    g.setIndex(ix)
    g.computeVertexNormals()
    const mesh = new T.Mesh(
      g,
      new T.MeshLambertMaterial({
        vertexColors: true,
        map: aggregate,
        side: T.DoubleSide,
      }),
    )
    mesh.name = '扇形磨石花台'
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  return { stone, finish }
}

// A small crease and a curling tip keep fallen leaves from looking painted on.
export function fallenLeaves(scene, random) {
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -0.55, 0, 0, -0.17, 0.047, 0.17, 0.17, 0.026, 0.14, 0.5, 0.084, 0, 0.18, 0.063, -0.11, -0.16, 0.052,
        -0.14, -0.1, 0, 0,
      ],
      3,
    ),
  )
  geo.setAttribute(
    'uv',
    new T.Float32BufferAttribute([0, 0.5, 0.3, 1, 0.7, 1, 1, 0.5, 0.7, 0, 0.3, 0, 0.4, 0.5], 2),
  )
  geo.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6])
  geo.computeVertexNormals()
  const leaves = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide }), 480)
  const colors = [0x966435, 0xb18a45, 0xad7740, 0xb79c52, 0x777438, 0x9d923a]
  const t = new T.Object3D(),
    c = new T.Color()
  let x, z
  for (let i = 0; i < leaves.count; i++) {
    if (i % 6 === 0) {
      const edge = (random() - 0.5) * 2
      x = Math.sign(edge) * (7.29 - 4.1 * Math.abs(edge) ** 3)
      z = 0.5 + random() * 30
    }
    const size = 0.065 + random() * 0.091
    t.position.set(x + random() - 0.5, 0.033, z + random() - 0.5)
    t.rotation.y = 2 * PI * random()
    t.scale.setScalar(size)
    t.updateMatrix()
    leaves.setMatrixAt(i, t.matrix)
    leaves.setColorAt(i, c.set(colors[i % colors.length]))
  }
  leaves.receiveShadow = true
  scene.add(leaves)
}
