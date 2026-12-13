import * as T from 'three'
import { canvas, PI } from './kit.js'

// The entrance looks along +X. The administrative block faces the school gate.
export function entrance(k) {
  const { box: B, pole: P, oval: O, bar, sign, panel, block, scene } = k
  const west = -PI / 2,
    stone = 0xd5ccc0,
    white = 0xf3f2e9,
    trim = 0xaaa898
  const metal = 0x8c9a99
  let seed = 2653
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const shades = [0x405461, 0x445860, 0x394a52, 0x324651, 0x5c7077, 0x465862]
  const pane = () => shades[Math.floor(rnd() * shades.length)]
  // Terracotta fins and deep, two-storey colonnade.
  B(-44.69, 5.63, 30, 0.24, 11.26, 21.98, 0xc2b4a6, 'brick')
  block(-44.65, 30, 0.4, 22, true)
  B(-44.81, 11.54, 30, 0.54, 0.83, 22.1, 0xb79c8b, 'brick')
  B(-44.86, 12, 30, 0.63, 0.12, 22.23, 0x82776d)
  B(-45.95, 8.06, 30, 2.82, 0.53, 16.82, 0xb8a898, 'brick')
  B(-46.13, 8.34, 30, 2.76, 0.135, 16.98, 0xe8e0d8, 'wall')
  B(-46.13, 7.75, 30, 2.75, 0.12, 16.69, 0x7d7773)
  for (let z of [22.05, 26.03, 30.01, 33.99, 37.97]) {
    B(-46.71, 3.9, z, 0.69, 7.8, 0.61, 0xe6e2d7, 'wall')
    B(-46.71, 0.36, z, 0.76, 0.72, 0.69, 0x928e83, 'wall')
    B(-46.71, 0.743, z, 0.78, 0.065, 0.73, 0xb0ae9e)
    B(-46.71, 7.51, z, 0.78, 0.39, 0.71, stone, 'wall')
    block(-46.71, z, 0.76, 0.69, true)
  }
  // Two central doors are under a single lintel. Brass pulls and transoms.
  for (let f = 0; f < 3; f++) {
    const y = f * 3.72
    for (let i = 0; i < 10; i++) {
      const z = 20.1 + i * 2.2
      const door = f === 0 && (i === 4 || i === 5)
      const h = door ? 3 : 2.18,
        cy = y + (door ? 1.59 : 2)
      B(-44.855, cy, z, 0.11, h + 0.14, 2.07, 0xbcbbb1)
      for (const s of [-1, 1]) {
        B(-44.924, cy, z + s * 0.491, 0.04, h, 0.918, door ? 0x2c3e45 : pane())
        if (door) {
          B(-44.977, 0.2, z + s * 0.49, 0.065, 0.29, 0.96, metal)
          P(-45.024, 1.27, z + s * 0.136, 0.025, 0.65, 0xe2cb92)
          for (const a of [-1, 1]) B(-44.98, 1.27 + a * 0.295, z + s * 0.136, 0.114, 0.039, 0.04, 0xccc4a4)
        }
      }
      B(-44.975, cy + (door ? 0.73 : 0.42), z, 0.081, 0.059, 2, 0xb3b3ab)
      if (!door) B(-44.995, cy - h / 2, z, 0.36, 0.102, 2.14, 0xece4d4)
    }
    if (f !== 2) B(-45.28, y + 3.62, 30, 1.06, 0.33, 21.96, stone, 'brick')
  }
  for (let i = 0; i <= 10; i++) {
    const z = 19 + i * 2.2
    B(-45.09, 9.86, z, 0.53, 3.57, 0.255, stone, 'wall')
    if (i === 0 || i === 1 || i === 9 || i === 10) B(-45.04, 4.07, z, 0.39, 7.98, 0.18, stone, 'wall')
    for (let j = 1; j < 6 && i < 10; j++) B(-45.02, 9.69, z + (j * 2.2) / 6, 0.24, 2.47, 0.069, 0xb6b1a4)
  }
  for (let z of [23.8, 27.8, 32.2, 36.2]) {
    B(-45.86, 3.418, z, 0.25, 0.11, 1.38, 0xfceabf)
    B(-45.78, 7.648, z, 0.21, 0.072, 1.52, white)
  }
  B(-46.45, 3.69, 30, 1.48, 0.59, 8.36, stone, 'brick')
  B(-47.24, 3.69, 30, 0.22, 0.93, 5.29, 0x554739, 'wall')
  for (const y of [3.27, 4.11]) B(-47.36, y, 30, 0.024, 0.027, 5.18, 0xd0ac6b)
  sign(-47.38, 3.68, 30, 3.83, 0.78, '行政大樓', '#f5dda6', west)
  B(-47.526, 7.86, 30, 0.187, 0.82, 13.96, 0x9d3b31)
  sign(-47.63, 7.86, 30, 8.76, 0.675, '美麗山城　文藝復興', '#fff0cd', west)
  B(-45.45, 0.062, 30, 1.62, 0.124, 10.46, 0xd3d1c2, 'pave')
  B(-54.43, 0.006, 29, 19, 0.021, 11.23, 0xe1ddd1, 'pave')
  for (let s of [-1, 1]) {
    B(-54.46, 0.021, 29 + s * 5.53, 19, 0.022, 0.138, 0x797e7a)
    for (let x = -62; x < -47; x += 1.1) B(x, 0.02, 29 + s * 5.19, 0.88, 0.015, 0.16, 0xc49d58)
  }

  // Layered garden beds. A local seed keeps the surrounding trees stable.
  const flowers = canvas(256, 128, (g) => {
    for (let i = 0; i < 590; i++) {
      const x = rnd() * 256,
        y = 124 - rnd() * 99
      g.fillStyle = ['#2d5125', '#3b7025', '#6e942e', '#799d31', '#94a438'][Math.floor(rnd() * 5)]
      g.beginPath()
      g.ellipse(x, y, 3 + rnd() * 5, 5 + rnd() * 12, rnd() * PI, 0, 2 * PI)
      g.fill()
    }
    for (let i = 0; i < 22; i++) {
      const x = rnd() * 256,
        y = rnd() * 72 + 13
      for (let j = 0; j < 5; j++) {
        g.fillStyle = ['#f6aab6', '#ff7192', '#ff4167', '#f9d0ba', '#ef548a'][j]
        g.beginPath()
        g.arc(x + 4 * Math.cos(j * 1.257), y + 4 * Math.sin(j * 1.257), 4, 0, 2 * PI)
        g.fill()
      }
    }
  })
  const beds = []
  for (let s of [-1, 1]) {
    const z = 29 + 7.08 * s
    B(-57, 0.19, z, 10.64, 0.38, 1.58, 0xbdb4a6, 'brick')
    B(-57, 0.398, z, 10.73, 0.079, 1.65, 0xe6ded2, 'wall')
    B(-57, 0.61, z, 10.48, 0.44, 1.49, 0x41622a)
    block(-57, z, 10.7, 1.65)
    for (let j = 0; j < 43; j++)
      beds.push([-62.1 + j * 0.239, 0.72 + rnd() * 0.13, z + (rnd() - 0.5) * 1.67])
    const gz = 29 + s * 9
    for (let j = 0; j < 20; j++)
      beds.push([-71.16 + rnd() * 3.48, 1.06 + rnd() * 0.22, gz + s * rnd() * 3.64])
    // Bronze bollards and a small spherical lantern at the landing.
    P(-62.04, 0.93, z, 0.074, 1.86, 0x594934)
    P(-62.04, 1.89, z, 0.22, 0.12, 0x965f34)
    O(-62.04, 2.21, z, 0.365, 0.374, 0.365, 0xffefc9)
    P(-62.04, 2.585, z, 0.11, 0.067, 0x905130)
    for (let i = 0; i < 4; i++) {
      const zz = 29 + s * (6.19 + i * 1.61)
      P(-75.67, -1.51, zz, 0.171, 0.58, 0xbdb8af, 'wall')
      P(-75.67, -1.35, zz, 0.176, 0.053, 0xf3dfae)
      block(-75.67, zz, 0.37, 0.37)
    }
  }
  const shrub = new T.InstancedMesh(
    new T.PlaneGeometry(1.54, 0.83),
    new T.MeshLambertMaterial({ map: flowers, alphaTest: 0.43, side: T.DoubleSide }),
    beds.length,
  )
  const holder = new T.Object3D()
  beds.forEach(([x, y, z], i) => {
    holder.position.set(x, y, z)
    holder.rotation.set(-0.46 - rnd() * 0.68, rnd() * PI, (rnd() - 0.5) * 0.27, 'YXZ')
    holder.updateMatrix()
    shrub.setMatrixAt(i, holder.matrix)
  })
  shrub.receiveShadow = true
  scene.add(shrub)

  // Split gold-and-white wave inlays on the gateposts.
  for (const s of [-1, 1]) {
    const z = 29 + 6.6 * s
    const inlay = canvas(192, 512, (g, w, h) => {
      if (s === -1) {
        g.translate(w, 0)
        g.scale(-1, 1)
      }
      g.fillStyle = '#858987'
      g.fillRect(0, 0, w, h)
      for (const [dy, c] of [
        [0, '#fcfbeb'],
        [78, '#dfc36e'],
        [140, '#fcfaf1'],
      ]) {
        g.fillStyle = c
        g.beginPath()
        g.moveTo(w, dy)
        g.quadraticCurveTo(22, 94 + dy, 0, 306)
        g.quadraticCurveTo(92, 219 + dy * 0.35, w, 218 + dy)
        g.fill()
      }
      g.fillStyle = '#d6b44e'
      g.beginPath()
      g.moveTo(0, 323)
      g.quadraticCurveTo(134, 355, w, h)
      g.lineTo(0, h)
      g.fill()
    })
    B(-72.623, -0.214, z, 0.225, 2.89, 1.078, 0x858886)
    panel(-72.746, -0.214, z, 1.06, 2.88, inlay, west)
    for (let j = 1; j < 9; j++) {
      const zz = z - s * j * 0.22
      bar([-72.06, -1.72, zz + s * 0.72], [-72.06, 0.13, zz], 0.022, 0x89ad99)
      P(-72, 0.18, zz, 0.052, 0.125, 0xd4ded6)
    }
    for (const y of [-1.54, -0.43, 0.03]) B(-72.06, y, z - s * 1, 0.095, 0.057, 1.66, 0x6e9785)
    B(-72, -0.79, z - s * 1.91, 0.233, 1.98, 0.213, 0x577865)
    for (const y of [-1.57, -1.42]) B(-72.13, y, z - s * 1.91, 0.06, 0.049, 0.197, 0xc7ccbe)
    // Handrail uprights and short horizontal landing extensions.
    for (let i = 0; i <= 4; i++) P(-68 + i, -1.06 + 0.425 * i, z, 0.04, 0.83, metal)
    bar([-64, 1.05, z], [-62.4, 1.05, z], 0.054, metal)
    P(-62.4, 0.64, z, 0.052, 0.86, metal)
  }

  // A gently folded national flag on the plaza.
  const fx = -51.11,
    fz = 21.83
  P(fx, 0.16, fz, 0.35, 0.32, trim, 'wall')
  P(fx, 5.06, fz, 0.052, 10.12, 0xc7c7bf)
  O(fx, 10.17, fz, 0.1, 0.1, 0.1, 0xf0cc77)
  block(fx, fz, 0.61, 0.61)
  const flag = canvas(384, 256, (g) => {
    g.fillStyle = '#ee1827'
    g.fillRect(0, 0, 384, 256)
    g.fillStyle = '#13217a'
    g.fillRect(0, 0, 192, 128)
    g.translate(96, 64)
    g.fillStyle = '#fff'
    for (let i = 0; i < 12; i++) {
      g.rotate(PI / 6)
      g.beginPath()
      g.moveTo(0, -48)
      g.lineTo(-8.8, -18)
      g.lineTo(8.8, -18)
      g.fill()
    }
    for (const [r, c] of [
      [27.2, '#13217a'],
      [24, 'white'],
    ]) {
      g.fillStyle = c
      g.beginPath()
      g.arc(0, 0, r, 0, 2 * PI)
      g.fill()
    }
  })
  const cloth = new T.PlaneGeometry(2.49, 1.66, 28, 8),
    p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = cloth.attributes.uv.getX(i)
    p.setZ(i, Math.sin(t * 10 + p.getY(i) * 0.33) * (0.03 + t * 0.21))
    p.setY(i, p.getY(i) - t * t * 0.39)
  }
  cloth.computeVertexNormals()
  const banner = new T.Mesh(cloth, new T.MeshLambertMaterial({ map: flag, side: T.DoubleSide }))
  banner.rotation.y = west
  banner.position.set(fx, 9.08, fz + 1.25)
  banner.castShadow = true
  scene.add(banner)
}
