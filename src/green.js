import * as T from 'three'
import { canvas, PI } from './kit.js'
import { foliageMaps, trunkBatch, planterEdging, fallenLeaves } from './foliage.js'

export function greenery(k) {
  const { scene, block, box: B } = k
  const { sin, cos, abs } = Math
  // Keep the garden identical after reloading or changing the building generator.
  let seed = 1087
  function rnd() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const vary = (scale) => (rnd() - 0.5) * scale
  const choose = (list) => list[Math.floor(rnd() * list.length)]
  const bark = trunkBatch(scene)
  const maps = foliageMaps(rnd)
  const edging = planterEdging(scene, rnd)
  const layers = maps.map(() => []),
    shadows = [],
    obj = new T.Object3D(),
    color = new T.Color()
  function cluster(x, y, z, w, h, c, level, tilt, layer, roll = vary(1.2)) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, 1)
    obj.rotation.set(tilt, rnd() * PI * 2, roll, 'YXZ')
    obj.updateMatrix()
    layers[layer].push([obj.matrix.clone(), color.set(c).multiplyScalar(level).clone()])
  }
  function shadow(x, z, w, d, base = 0) {
    obj.position.set(x, base + 0.051, z)
    obj.rotation.set(-PI / 2, 0, 0)
    obj.scale.set(w, d, 1)
    obj.updateMatrix()
    shadows.push(obj.matrix.clone())
  }

  function tree(x, z, h, r, pine = false) {
    block(x, z, 0.54, 0.54)
    // The outer row follows the lower street beyond the entrance ramp.
    const base = x < -68 ? -1.8 : 0
    shadow(x, z, r * 2.75, r * 2.42, base)
    shadow(x, z, 1.7, 1.7, base)
    const central = abs(x) < 16 && z > -8
    const near = central || (abs(x) < 46 && abs(z) < 36)
    const slender = pine || (central && x < 0 && z >= 15)
    const tint = slender
      ? choose([0x55905d, 0x537b53])
      : choose([0x82a351, 0x749649, 0x9eb85e, 0x699150, 0x829b55])
    const wood = choose([0xc9bfb7, 0xc9c8bd, 0xf4eddc, 0xb9b7ad])
    const radius = Math.min(0.27, h * (pine ? 0.016 : 0.02) + rnd() * 0.047)
    const fork = h * (pine ? 0.2 : slender ? 0.19 : 0.305 + rnd() * 0.105)
    const drift = pine ? 0.36 : 1.22
    const dx = vary(drift),
      dz = vary(drift)
    const stem = [
      [x, base - 0.08, z, radius * 1.56],
      [x, base + 0.37, z, radius * 1.16],
      [x + dx * 0.3, fork * 0.58, z + dz * 0.3, radius],
    ]
    const count = pine ? 9 : 5
    for (let i = 0; i <= count; i++) {
      const t = i / count
      stem.push([
        x + dx * (0.66 + t) + vary(drift * 0.19),
        fork + t * (h - fork),
        z + dz * (0.66 + t) + vary(drift * 0.19),
        radius * (0.91 - t * 0.89),
      ])
    }
    bark.limb(stem, near ? 11 : 7, wood)
    for (let j = 0; j < (central ? 8 : 5); j++) {
      const a = j * 2.4,
        w = radius * (2 + rnd() * 1.5)
      bark.limb(
        [
          [x, base + radius * (2.8 + rnd() * 2.2), z, radius * 0.82],
          [x + w * 0.45 * sin(a), base + 0.15, z + w * 0.45 * cos(a), radius * 0.51],
          [x + w * sin(a + 0.25), base - 0.03, z + w * cos(a + 0.25), radius * 0.14],
        ],
        5,
        wood,
      )
    }
    const branches = pine ? 42 : near ? 18 : 14
    const start = rnd() * 2 * PI
    for (let i = 0; i < branches; i++) {
      const t = i / branches
      const tier = Math.floor(t * count)
      const fraction = pine ? 0 : t * count - tier
      const [sx, sy, sz, sr] = stem[3 + tier].map((v, j) => v + fraction * (stem[4 + tier][j] - v))
      const a = start + i * 2.4 + vary(0.54)
      const span = r * (0.76 + rnd() * 0.37) * (slender ? 0.82 - t * 0.65 : Math.sqrt(1 - t * t))
      const Y = pine ? sy + 0.46 + vary(0.41) : Math.min(h, sy + (h - sy) * (0.24 + 0.19 * rnd()))
      const X = sx + sin(a) * span,
        Z = sz + cos(a) * span
      const size = Math.min(sr * 0.79, radius * (pine ? 0.23 : 0.51))
      const mid = [
        sx + span * sin(a - 0.16) * 0.48,
        sy + (Y - sy) * 0.4 + vary(0.4),
        sz + span * cos(a - 0.16) * 0.48,
        size * 0.59,
      ]
      bark.limb([[sx, sy, sz, size], mid, [X, Y, Z, 0.009]], near ? 6 : 4, wood)
      const width = pine ? 1.65 - t * 0.67 : slender ? 1.34 : r * (0.53 + 0.2 * rnd())
      const sprays = pine ? 6 : central ? 13 : near ? 10 : 8
      const bright = 0.42 + t * 0.51 + rnd() * 0.38
      for (let j = 0; j < sprays; j++) {
        const f = (j + rnd()) / sprays
        const u = mid[0] + f * (X - mid[0]) + vary(width * 0.65)
        const v = mid[2] + f * (Z - mid[2]) + vary(width * 0.65)
        const y = mid[1] + f * (Y - mid[1]) + vary(width * (pine ? 0.35 : 0.55)) + width * 0.16
        if (central && j % 4 === 2) bark.limb([mid, [u, y, v, 0.007]], 4, wood)
        const L = width * (0.79 + rnd() * 0.52)
        cluster(
          u,
          y,
          v,
          L,
          L * (pine ? 0.61 : 0.87),
          tint,
          bright * (0.56 + rnd() * 0.56 + f * 0.43),
          vary(2.67),
          +slender,
          vary(2.7),
        )
      }
    }
    for (let j = 0; j < 6; j++) {
      const [u, y, v] = stem.at(-1)
      cluster(u, y, v, 0.68 + rnd(), 1.26, tint, 1.23, vary(1.2), +slender)
    }
  }
  function hedge(x, z, w, d, h, flowers = false) {
    const y = h * 0.32
    B(x, y * 0.5, z, w - 0.08, y, d - 0.08, 0x745c47, 'wall')
    block(x, z, w, d)
    shadow(x, z, w * 1.44, d * 1.85)
    // Weathered concrete edging is made of separate stones with recessed joints.
    for (const side of [-1, 1]) {
      for (const along of [true, false]) {
        const len = along ? w : d - 0.25
        const n = Math.round(len / 0.58)
        for (let i = 0; i < n; i++) {
          const a = len * ((i + 0.5) / n - 0.5)
          const px = x + (along ? a : side * (w / 2 - 0.06))
          const pz = z + (along ? side * (d / 2 - 0.06) : a)
          const tint = choose([0xd5cebd, 0xbcbab4, 0xc8c5bc, 0xbfb9b4])
          const H = y + 0.05 + vary(0.015)
          edging.stone(px, pz, len / n - 0.009, H, along, tint)
        }
      }
    }
    const rows = Math.floor(d / 0.39),
      cols = Math.floor(w / 0.39)
    const flowersTint = choose([0xff6485, 0xff91aa, 0xffacc5])
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const u = x + (w - 0.25) * ((i + 0.5) / cols - 0.5) + vary(0.13)
        const v = z + (d - 0.2) * ((j + 0.5) / rows - 0.5) + vary(0.13)
        const bed = sin(2.3 * u + v * 0.62) + cos(v * 1.89 - u)
        const height = h * (0.83 + bed * 0.11 + vary(0.24))
        const tint = bed > 0.67 ? 0xb1c75a : bed < -1 ? 0x789552 : 0x739c49
        for (let l = 0; l < 4; l++) {
          const s = height * (1.18 + rnd() * 0.29)
          cluster(
            u + vary(0.31),
            y + height * 0.43,
            v + vary(0.31),
            s,
            s,
            tint,
            0.72 + rnd() * 0.69,
            vary(1.6),
            2,
          )
        }
        if (flowers && bed > 0 && rnd() < 0.49) {
          for (let l = 0; l < 4; l++) {
            const scale = 0.17 + rnd() * 0.1
            cluster(
              u + vary(0.3),
              y + height * (0.72 + rnd() * 0.21),
              v + vary(0.3),
              scale,
              scale,
              flowersTint,
              0.98 + rnd() * 0.7,
              vary(2.75),
              3,
            )
          }
        }
      }
    }
  }
  // Red ti plants beside the lanterns. Each long blade has a rolled edge,
  // a warm midrib and an arcing centreline that droops towards the tip.
  function groundPlants() {
    const positions = [],
      colors = [],
      indices = []
    const tint = new T.Color()
    for (const [x, z, h] of [
      [9.32, 3.95, 1.78],
      [10.14, 4.56, 1.48],
    ]) {
      bark.limb(
        [
          [x, 0.28, z, 0.036],
          [x + 0.04, 0.73, z, 0.031],
          [x, h, z, 0.02],
        ],
        6,
        0xc8acc0,
      )
      for (let blade = 0; blade < 34; blade++) {
        const a = blade * 2.4 + vary(0.38)
        const tier = blade / 34
        const radius = 0.46 - tier * 0.28 + vary(0.2)
        tint.set(choose([0x8f2735, 0xb93945, 0xb84b3c, 0xdb5367, 0x9d374e]))
        for (let i = 0; i <= 6; i++) {
          const t = i / 6
          const sway = sin(t * PI) * 0.06
          const y = h - (1 - tier) * 0.41 + sin(t * 2.34) * 0.16 + (tier - 0.53) * t * 0.61
          for (const side of [-1, 0, 1]) {
            const k = positions.length / 3
            const w = side * (0.006 + sin(t * PI) * 0.074) + sway
            positions.push(
              x + sin(a) * radius * t + cos(a) * w,
              y + abs(side) * 0.015,
              z + cos(a) * radius * t - sin(a) * w,
            )
            const energy = (0.49 + tier * 0.55) * (side === 0 ? 1.36 : 0.91)
            colors.push(tint.r * energy, tint.g * energy, tint.b * energy)
            if (i && side > -1) indices.push(k - 4, k - 3, k, k, k - 1, k - 4)
          }
        }
      }
    }
    // The library lawn follows the quarter circle in campus.js. Short
    // clipped tufts break up the edge, with a few taller blades near roots.
    for (let i = 0; i < 960; i++) {
      const a = (rnd() * PI) / 2
      const dist = Math.sqrt(rnd()) * 7.04
      const x = -14 + dist * cos(a),
        z = 9 - dist * sin(a)
      if (abs(z - 6) < 1.34 || x < -13.7 || z > 8.91) continue
      const high = Math.min(Math.hypot(x + 11.75, z - 3.6), Math.hypot(x + 11.4, z - 8.1)) < 1.1
      tint.set(choose([0x87914c, 0x93985a, 0x657433, 0x818f43, 0xa59962]))
      const size = high ? 0.16 : 0.07
      for (let j = 0; j < 6; j++) {
        const k = positions.length / 3
        const d = 2.4 * j + a
        const u = x + sin(d) * 0.042,
          v = z + cos(d) * 0.042
        positions.push(
          u - 0.015 * cos(d),
          0.043,
          v + 0.015 * sin(d),
          u + 0.015 * cos(d),
          0.043,
          v - 0.015 * sin(d),
          u + sin(d) * size,
          0.043 + size * rnd(),
          v + cos(d) * size,
        )
        for (const level of [0.52, 0.61, 1.36]) colors.push(tint.r * level, tint.g * level, tint.b * level)
        indices.push(k, k + 1, k + 2)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const plants = new T.Mesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
    plants.name = '朱蕉與草坪'
    plants.receiveShadow = plants.castShadow = true
    scene.add(plants)
  }
  for (let s of [-1, 1]) {
    // GLB planting beds end at world z=22.07. Continue toward the track.
    const bedZ = 26.52
    hedge(s * 8.75, bedZ, 2.55, 8.6, 0.88, true)
    tree(s * 8.75, bedZ + 1, 12 + rnd() * 4, 2.47, true)
    tree(s * 8.75, bedZ - 2, 6 + rnd() * 2, 2.16)
    for (let x = s < 0 ? 27 : 17; x <= 48; x += 10) {
      hedge(x * s, -6, 7.6, 1.64, 0.9, true)
      tree(s * x, -6, 10 + rnd() * 4, 3.76)
    }
    for (let x = -39; x < 46; x += 12) {
      if (s > 0) tree(x, -31, 10 + rnd() * 5, 4.4)
    }
    for (let z = 30; z < 125; z += 12) tree(s < 0 ? -24 : 34, z, 9 + rnd() * 4, 3.11)
  }
  // Coordinate arc of the reading garden with both trunks.
  tree(-11.75, 3.6, 13.4, 2.8)
  tree(-11.4, 8.1, 14.8, 3.15)
  tree(9.8, 1, 13.8, 3.78)
  tree(10.7, 5.4, 9.54, 2.65)
  hedge(10.1, 2.9, 2.46, 7.54, 1.14, true)
  for (let x = -59; x <= -20; x += 10) {
    tree(x, 17, 10.9, 3.5)
    tree(x, 42.3, 11, 3)
  }
  for (let z = -63; z < 124; z += 10) {
    if (z < 17 || z > 40) tree(-77, z, 12, 3.5)
    tree(82, z, 13 + rnd() * 4, 4)
  }
  for (let x = -60; x < 86; x += 13) tree(x, -71.4, 15, 4)
  for (let x of [54, 61]) for (let z of [20, 34, 61, 94, 105]) tree(x, z, 11.7, 3.37)
  groundPlants()
  // A loose row behind the southern athletics fence.
  for (let x = -32; x <= 40; x += 6) tree(x + vary(1.8), 131.3 + vary(1.5), 5 + 3 * rnd(), 2.45 + rnd() * 0.6)
  // Dense roadside hedge above the masonry retaining wall.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 50; i++) {
      const z = 29 + side * (8.9 + i * 0.27)
      for (let row = 0; row < 9; row++) {
        const y = -1.46 + row * 0.425 + vary(0.19)
        cluster(
          -73.62 + vary(0.28),
          y,
          z,
          1.27,
          1.34,
          choose([0x556b3c, 0x697f41, 0x60833e]),
          0.45 + row * 0.082 + rnd() * 0.22,
          vary(1.08),
          2,
        )
      }
    }
  }
  bark.finish()
  edging.finish()
  fallenLeaves(scene, rnd)
  for (let [i, arr] of layers.entries()) {
    // Bow each spray across both axes to keep a silhouette when viewed edge-on.
    const geo = new T.PlaneGeometry(1, 1, 2, 2),
      position = geo.attributes.position,
      normal = geo.attributes.normal
    for (let j = 0; j < position.count; j++) {
      const x = position.getX(j),
        y = position.getY(j)
      position.setZ(j, (x * x - y * y) * (i === 3 ? 0.17 : 0.52))
      normal.setXYZ(j, 0, 1, 0)
    }
    const m = new T.MeshLambertMaterial({
      map: maps[i],
      alphaTest: i === 0 ? 0.41 : 0.34,
      side: T.DoubleSide,
      vertexColors: false,
    })
    // Retain soft sky lighting while varying the normal with the twig angle.
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        '#include <defaultnormal_vertex>',
        '#include <defaultnormal_vertex>\ntransformedNormal=mat3(viewMatrix)*normalize(vec3(0.,1.,0.) + 0.34 * instanceMatrix[2].xyz);',
      )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n normal=normalize(vNormal);',
      )
    }
    const trees = new T.InstancedMesh(geo, m, arr.length)
    arr.forEach(([matrix, c], j) => {
      trees.setMatrixAt(j, matrix)
      trees.setColorAt(j, c)
    })
    trees.castShadow = true
    trees.receiveShadow = true
    scene.add(trees)
  }
  const ombre = canvas(96, 96, (g) => {
    let a = g.createRadialGradient(48, 48, 1, 48, 48, 48)
    a.addColorStop(0, '#191108a0')
    a.addColorStop(0.55, '#201a1529')
    a.addColorStop(1, '#120e0a00')
    g.fillStyle = a
    g.fillRect(0, 0, 96, 96)
  })
  const sh = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ map: ombre, transparent: true, depthWrite: false }),
    shadows.length,
  )
  shadows.forEach((m, i) => sh.setMatrixAt(i, m))
  scene.add(sh)
  return ombre
}
