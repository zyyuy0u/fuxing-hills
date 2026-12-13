// Field markings are drawn in metres, +x to the right and +z down the canvas.
// A single texture avoids coplanar markings and keeps the entire field one draw.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const TAU = 2 * Math.PI
const courts = [-17, 0, 17]
const volleyball = [-30, 30]
const sides = [-1, 1]

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}

function fieldMap() {
  // Leave headroom on mobile devices with a 4096 px maximum texture size.
  const resolution = globalThis.navigator?.maxTouchPoints ? 28 : 40
  const c = canvas(52 * resolution, 92 * resolution)
  c.scale(resolution, resolution)
  c.translate(26, 46)
  let seed = 1953
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function box(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x - w / 2, y - h / 2, w, h)
  }
  function line(x, y, a, b) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
  }
  function arc(x, y, r, a = 0, b = TAU, color = null) {
    c.beginPath()
    c.arc(x, y, r, a, b)
    if (color) {
      c.fillStyle = color
      c.fill()
    }
    c.stroke()
  }
  function oval(r, color) {
    c.beginPath()
    c.arc(0, -22, r, Math.PI, TAU)
    c.arc(0, 22, r, 0, Math.PI)
    c.closePath()
    if (color) {
      c.fillStyle = color
      c.fill()
    }
    c.stroke()
  }
  function occlusion(x, y, rx, ry) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, 'rgba(18,19,23,0.68)')
    g.addColorStop(0.32, 'rgba(18,19,23,0.22)')
    g.addColorStop(1, 'rgba(18,19,23,0)')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }

  box(0, 0, 52, 92, '#4a8062')
  c.strokeStyle = '#d3ddd5'
  c.lineWidth = 0.08
  // 44 m straights and 17.80 m radius give a 199.84 m inside edge.
  oval(23.15, '#155985')
  c.lineWidth = 0.048
  c.strokeStyle = '#b6d2dc'
  for (let i = 1; i < 5; ++i) oval(17.8 + 1.07 * i)
  c.save()
  for (let lane = 0; lane < 5; lane++) {
    c.strokeStyle = 'rgba(16,24,37,' + (0.03 - 0.003 * lane) + ')'
    for (const width of [0.9, 0.71, 0.53, 0.34]) {
      c.lineWidth = width
      oval(17.8 + 1.07 * (lane + 0.5))
    }
  }
  c.restore()
  oval(17.8, '#b1954e')
  c.strokeStyle = '#f3f2e7'
  c.lineWidth = 0.073
  oval(17.15, '#b55749')
  for (const s of sides) {
    // Staggered starts on the bend and lane stencils on the straight.
    c.save()
    c.scale(s, s)
    line(17.8, 21.2, 23.15, 21.2)
    c.font = 'bold 0.8px Arial, sans-serif'
    c.textAlign = 'center'
    for (let i = 0; i < 5; ++i) {
      const r = 17.8 + i * 1.07
      c.fillStyle = '#f1f2e6'
      c.fillText(String(i + 1), r + 0.535, 22.06)
      c.save()
      c.translate(0, -22)
      c.rotate((-TAU * i * 1.07) / (r + 0.535))
      line(r, 0, r + 1.07, 0)
      c.restore()
      box(r + 0.53, -6, 0.17, 0.11, '#ebc444')
    }
    for (let i = -21; i < 22; i += 2.5) {
      box(17.475, i, 0.28, 0.46, '#484f51')
      for (let j = -0.18; j < 0.19; j += 0.06) box(17.475, i + j, 0.24, 0.019, '#928774')
    }
    for (let i = 0; i < 21; ++i) {
      c.save()
      c.translate(0, -22)
      c.rotate((-Math.PI * (i + 0.5)) / 21)
      box(17.475, 0, 0.28, 0.46, '#525757')
      for (let j = -0.18; j < 0.19; j += 0.06) box(17.475, j, 0.24, 0.019, '#968d7b')
      c.restore()
    }
    c.restore()
  }
  c.lineWidth = 0.065
  c.strokeStyle = '#f5f6eb'
  for (const z of courts) {
    c.save()
    c.translate(0, z)
    box(0, 0, 28, 15, '#2188b7')
    c.strokeRect(-14, -7.5, 28, 15)
    arc(0, 0, 1.8, 0, TAU, '#b95a49')
    line(0, -7.5, 0, 7.5)
    for (const side of sides) {
      c.save()
      c.scale(side, 1)
      box(-11.1, 0, 5.8, 4.9, '#b95a49')
      c.strokeRect(-14, -2.45, 5.8, 4.9)
      arc(-8.2, 0, 1.8, -Math.PI / 2, Math.PI / 2)
      arc(-12.425, 0, 1.3, -Math.PI / 2, Math.PI / 2)
      const theta = Math.asin(6.6 / 6.75)
      arc(-12.425, 0, 6.75, -theta, theta)
      for (const s of sides) {
        line(-14, s * 6.6, -12.425 + 6.75 * Math.cos(theta), s * 6.6)
        for (const d of [9.05, 9.9, 10.75, 12.25]) line(-d, s * 2.45, -d, s * 2.62)
      }
      occlusion(-15.1, 0, 0.62, 0.62)
      c.restore()
    }
    c.restore()
  }
  for (const z of volleyball) {
    box(0, z, 18, 9, '#1586bb')
    c.strokeRect(-9, z - 4.5, 18, 9)
    for (const x of [-3, 0, 3]) line(x, z - 4.5, x, z + 4.5)
    for (const side of sides) {
      occlusion(0, z + side * 5, 0.48, 0.48)
      for (const x of [-3, 3]) {
        c.setLineDash([0.16, 0.15])
        line(x, z + side * 4.65, x, z + side * 6.25)
        c.setLineDash([])
      }
    }
  }

  // Embedded aggregate, UV fading and patches of worn rubber, all deterministic.
  const noise = canvas(256, 256)
  const pixels = noise.createImageData(256, 256)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = rand() * 255
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v
    pixels.data[i + 3] = 255
  }
  noise.putImageData(pixels, 0, 0)
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = 'soft-light'
  for (const [px, alpha] of [
    [256, 0.34],
    [1280, 0.115],
    [4096, 0.095],
  ]) {
    c.globalAlpha = alpha
    for (let i = 0; i < c.canvas.width; i += px) {
      for (let j = 0; j < c.canvas.height; j += px) c.drawImage(noise.canvas, i, j, px, px)
    }
  }
  c.restore()
  c.save()
  for (let i = 0; i < 620; ++i) {
    const x = (rand() - 0.5) * 51
    const y = (rand() - 0.5) * 91
    c.fillStyle = rand() < 0.4 ? '#302f23' : '#e7ddbd'
    for (let j = 0; j < 25; ++j) {
      c.globalAlpha = 0.02 + rand() ** 3 * 0.18
      c.fillRect(
        x + (rand() - 0.5) * 0.94,
        y + (rand() - 0.5) * 0.58,
        rand() * 0.12 + 0.01,
        rand() * 0.05 + 0.01,
      )
    }
  }
  c.restore()
  for (const z of [-13, 13]) occlusion(24.7, z, 2.65, 11)
  for (const z of [-19, -13, 13, 19]) occlusion(-24.9, z, 0.93, 2.5)
  for (const z of volleyball) occlusion(0, z - Math.sign(z) * 5.66, 0.83, 0.75)
  const map = new THREE.CanvasTexture(c.canvas)
  map.anisotropy = 8
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

export function sports(scene, blocks) {
  const field = new THREE.Group()
  field.name = '復興高中操場'
  field.position.set(5, 0, 77)
  scene.add(field)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 92),
    new THREE.MeshStandardMaterial({
      map: fieldMap(),
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -0.25,
      polygonOffsetUnits: -1,
    }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.03
  floor.receiveShadow = true
  field.add(floor)

  function block(x, z, w, d) {
    blocks.push([5 + x - w / 2, 5 + x + w / 2, 77 + z - d / 2, 77 + z + d / 2])
  }
  const solids = []
  const strings = []
  function solid(geo, tint) {
    const rgb = new THREE.Color(tint)
    const colors = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.deleteAttribute('uv')
    solids.push(geo)
  }
  function box(x, y, z, w, h, d, tint) {
    solid(new THREE.BoxGeometry(w, h, d).translate(x, y, z), tint)
  }
  function pole(x, z, bottom, top, r, tint) {
    solid(new THREE.CylinderGeometry(r, r, top - bottom, 12).translate(x, (top + bottom) / 2, z), tint)
  }
  function bar(x1, y1, z1, x2, y2, z2, r, tint) {
    const axis = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1)
    const tube = new THREE.CylinderGeometry(r, r, axis.length(), 7)
    tube.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()),
    )
    solid(tube.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), tint)
  }
  function string(x1, y1, z1, x2, y2, z2) {
    strings.push(x1, y1, z1, x2, y2, z2)
  }
  for (const z of courts)
    for (const s of sides) {
      const x = s * 15.1
      const board = s * 12.8
      const rim = s * 12.425
      block(x, z, 0.38, 0.38)
      pole(x, z, 0.03, 3.85, 0.088, 0x788b93)
      pole(x, z, 0.03, 2.03, 0.145, 0x194576)
      pole(x, z, 2, 2.07, 0.15, 0x293f5c)
      pole(x, z, 3.78, 3.86, 0.13, 0x354451)
      box(board, 3.505, z, 0.065, 1.05, 1.8, 0xd8ddda)
      box(board - s * 0.036, 3.32, z, 0.02, 0.45, 0.59, 0xa4492c)
      box(board - s * 0.045, 3.32, z, 0.016, 0.36, 0.5, 0xe1e3da)
      box(board - s * 0.09, 3.05, z, 0.25, 0.095, 0.18, 0xba4425)
      for (const y of [3, 4.01]) box(board, y, z, 0.095, 0.045, 1.83, 0x546770)
      for (const side of sides) {
        box(board, 3.505, z + side * 0.895, 0.095, 1.05, 0.04, 0x546770)
        const brace = z + side * 0.54
        box(board + s * 0.053, 3.48, brace, 0.05, 0.97, 0.065, 0x788b93)
        bar(x, 3.8, z, board, 3.8, brace, 0.036, 0x54758c)
        bar(x, 3.03, z, board, 3.8, brace, 0.025, 0x54758c)
        bar(x, 3.03, z, board, 3.03, brace, 0.026, 0x54758c)
      }
      solid(
        new THREE.TorusGeometry(0.23, 0.015, 6, 28).rotateX(Math.PI / 2).translate(rim, 3.08, z),
        0xe35825,
      )
      for (let j = 0; j < 12; j++) {
        let a = (j * TAU) / 12
        for (let i = 0; i < 5; i++) {
          const r1 = 0.227 - Math.min(3, i) * 0.03,
            r2 = 0.227 - Math.min(3, i + 1) * 0.03
          const y = 3.074 - i * 0.084
          for (const side of sides) {
            const a2 = a + (side * TAU) / 24
            string(
              rim + r1 * Math.cos(a),
              y,
              z + r1 * Math.sin(a),
              rim + r2 * Math.cos(a2),
              y - 0.084,
              z + r2 * Math.sin(a2),
            )
          }
          a += TAU / 24
        }
      }
    }

  // Slightly sagging volleyball nets with white PVC tape and padded posts.
  const netLines = []
  for (const z of volleyball) {
    block(0, z, 0.07, 10)
    for (const s of sides) {
      const pz = z + s * 5
      block(0, pz, 0.24, 0.24)
      pole(0, pz, 0.03, 2.71, 0.046, 0x595e60)
      pole(0, pz, 0.03, 1.84, 0.094, 0x1e4571)
      pole(0, pz, 1.8, 1.85, 0.099, 0x333f54)
      pole(0, pz, 2.65, 2.72, 0.06, 0xdcd6be)
      for (let i = 0; i < 6; ++i)
        pole(0, z + s * 4.5, 2.41 + i * 0.12, 2.53 + i * 0.12, 0.015, i % 2 ? 0xf4eee2 : 0xb73a26)
      bar(0, 2.46, pz, 0, 2.41, z, 0.031, 0xedeade)
      bar(0, 1.46, pz, 0, 1.41, z, 0.016, 0xe3ddca)
      for (let j = 0; j <= 10; ++j) netLines.push(0, 2.46 - j * 0.1, pz, 0, 2.41 - j * 0.1, z)
    }
    for (let i = -48; i <= 48; ++i) {
      const y = 2.41 + Math.abs(i) * 0.001
      netLines.push(0, y, z + i * 0.1, 0, y - 1, z + i * 0.1)
    }
    // Aluminium referee's chair beside the net, facing the court.
    const s = Math.sign(z),
      chair = z - s * 5.66
    block(0, chair, 0.84, 0.76)
    const metal = 0x969e99
    for (const a of sides) {
      for (const b of sides)
        bar(0.38 * a, 0.03, chair + 0.33 * b, 0.24 * a, 1.64, chair + 0.21 * b, 0.025, metal)
      bar(0.24 * a, 1.64, chair - 0.21 * s, 0.24 * a, 2.02, chair - 0.25 * s, 0.022, metal)
      bar(0.24 * a, 1.8, chair - 0.23 * s, 0.24 * a, 1.8, chair + 0.14 * s, 0.019, metal)
      bar(0.24 * a, 1.8, chair + 0.14 * s, 0.24 * a, 1.58, chair + 0.14 * s, 0.019, metal)
      bar(0.35 * a, 0.46, chair - 0.3, 0.35 * a, 0.46, chair + 0.3, 0.021, metal)
    }
    for (let i = 1; i <= 5; i++) {
      const y = 0.03 + i * 0.294,
        w = 0.38 - 0.025 * i,
        d = (0.33 - 0.022 * i) * s
      bar(-w, y, chair - d, w, y, chair - d, 0.022, metal)
    }
    box(0, 1.64, chair, 0.49, 0.062, 0.45, 0x265a7b)
    box(0, 1.95, chair - 0.243 * s, 0.49, 0.2, 0.058, 0x265a7b)
    box(0, 1.25, chair + 0.31 * s, 0.61, 0.05, 0.25, metal)
  }

  // A short concrete grandstand, green steel railing and perimeter benches.
  for (const z of [-13, 13]) {
    block(24.61, z, 2.42, 15.4)
    for (let i = 0; i < 4; i++) {
      const x = 23.7 + i * 0.59,
        h = 0.27 * (i + 1)
      box(x, h / 2 + 0.03, z, 0.59, h, 15, 0x898780)
      box(x, h + 0.04, z, 0.61, 0.052, 15, 0xbab5a8)
      box(x - 0.31, h - 0.01, z, 0.025, 0.047, 15, 0x4d5451)
      for (const s of sides) box(x, h / 2 + 0.115, z + s * 7.58, 0.59, h + 0.17, 0.18, 0xa85e50)
      for (let j = -7; j <= 7; j += 2) box(x, h + 0.067, z + j, 0.57, 0.005, 0.024, 0x706b64)
    }
    for (let j = -7.5; j <= 7.5; j += 1.5) pole(25.64, z + j, 1.1, 2.13, 0.029, 0x3b665d)
    for (const y of [1.59, 2.12]) bar(25.64, y, z - 7.56, 25.64, y, z + 7.56, 0.035, 0x527469)
  }
  // Fine diamond mesh in two short sections above the perimeter wall.
  const fence = []
  for (const s of sides) {
    const x = 25.65,
      a = s * 21,
      b = s * 35
    block(x, (a + b) * 0.5, 0.3, 14)
    box(x, 0.265, (a + b) * 0.5, 0.28, 0.47, 14, 0x945a4a)
    box(x, 0.51, (a + b) * 0.5, 0.32, 0.055, 14, 0xb2aca0)
    for (let j = 0; j <= 7; j++) pole(x, a + s * j * 2, 0.51, 2.65, 0.035, 0x356964)
    for (const y of [0.58, 1.58, 2.58]) bar(x, y, a, x, y, b, 0.023, 0x30625a)
    for (let j = -14; j <= 98; ++j) {
      const l = Math.max(0, j / 7),
        r = Math.min(14, j / 7 + 2)
      const p = l - j / 7,
        q = r - j / 7
      fence.push(
        x,
        0.58 + p,
        a + s * l,
        x,
        0.58 + q,
        a + s * r,
        x,
        2.58 - p,
        a + s * l,
        x,
        2.58 - q,
        a + s * r,
      )
    }
  }
  for (const z of [-19, -13, 13, 19]) {
    const x = -24.9
    block(x, z, 0.58, 3.2)
    for (const s of sides) {
      box(x, 0.244, z + s * 1.12, 0.49, 0.428, 0.19, 0xb9b4a9)
      box(x, 0.477, z + s * 1.12, 0.55, 0.05, 0.21, 0x515f60)
    }
    for (let i = -1; i <= 1; i++) box(x + i * 0.17, 0.535, z, 0.15, 0.08, 3.2, 0x90735c)
  }
  // Loose practice gear left on the benches.
  for (const z of [-19, 13]) {
    const x = -24.9,
      y = 0.695
    solid(new THREE.SphereGeometry(0.12, 24, 12).translate(x, y, z), 0xbf5726)
    for (const a of [0, Math.PI / 2]) {
      solid(
        new THREE.TorusGeometry(0.119, 0.0038, 4, 32).rotateY(a).rotateZ(0.34).translate(x, y, z),
        0x392a24,
      )
    }
    for (const s of sides) {
      solid(
        new THREE.TorusGeometry(0.101, 0.0035, 4, 30)
          .rotateX(Math.PI / 2)
          .translate(0, s * 0.064, 0)
          .rotateZ(0.34)
          .translate(x, y, z),
        0x392a24,
      )
    }
    pole(x, z + 0.33, 0.575, 0.8, 0.045, 0x668d9a)
    pole(x, z + 0.33, 0.61, 0.744, 0.046, 0xc4d3ca)
    pole(x, z + 0.33, 0.8, 0.84, 0.026, 0x38688a)
    box(x, 0.6, z - 0.64, 0.37, 0.05, 0.56, 0xd8d6ca)
    for (let j = 0; j < 2; j++) box(x, 0.627, z - 0.42 - j * 0.04, 0.37, 0.005, 0.018, 0x526780)
  }

  const equipment = new THREE.Mesh(
    mergeGeometries(solids),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12 }),
  )
  for (const part of solids) part.dispose()
  equipment.castShadow = equipment.receiveShadow = true
  field.add(equipment)
  function addStrings(points, color, opacity) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    field.add(
      new THREE.LineSegments(
        g,
        new THREE.LineBasicMaterial({ color, opacity, transparent: true, depthWrite: false }),
      ),
    )
  }
  addStrings(strings, 0xf3efe1, 0.76)
  addStrings(netLines, 0x222c39, 0.47)
  addStrings(fence, 0x265049, 0.23)
  return field
}
