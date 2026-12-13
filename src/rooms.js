import { daylight } from './daylight.js'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The library follows the third floor study room photo on the school website.
// Dimensions, furniture spacing, the view outside and class interior are inferred.
export function room(id) {
  const lib = id === 'library',
    w = lib ? 5.3 : 4.96,
    d = lib ? 16.8 : 6.3,
    h = lib ? 3.2 : 3.65
  const scene = new THREE.Scene(),
    blocks = [],
    bounds = [-w, w, -d, d]
  const spawn = [0, d - 2.65],
    exit = [0, d - 0.38]
  scene.background = new THREE.Color('#d9edf9')
  let seed = lib ? 145 : 805
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const choice = (a) => a[Math.floor(rnd() * a.length)]
  const block = (x, z, s, t) => blocks.push([x - s * 0.5, x + s * 0.5, z - t * 0.5, z + t * 0.5])
  function paint(width, height, draw) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d'), width, height)
    const tx = new THREE.CanvasTexture(canvas)
    tx.colorSpace = THREE.SRGBColorSpace
    tx.anisotropy = 4
    return tx
  }
  function label(text, background = '#215477', ink = '#ffffff', size = 64) {
    return paint(512, 128, (c, W, H) => {
      c.fillStyle = background
      c.fillRect(0, 0, W, H)
      c.fillStyle = ink
      c.font = 'bold ' + size + 'px sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 256, 69, 487)
    })
  }

  // One instance batch per finish and shape, even where individual colours vary.
  const cube = new THREE.BoxGeometry(1, 1, 1),
    post = new THREE.CylinderGeometry(0.5, 0.5, 1, 12)
  const sheet = new THREE.PlaneGeometry(1, 1)
  const neutral = new THREE.MeshLambertMaterial()
  const silk = new THREE.MeshStandardMaterial({ roughness: 0.46, metalness: 0.12 })
  const lit = new THREE.MeshBasicMaterial(),
    batches = new Map(),
    dummy = new THREE.Object3D()
  function item(x, y, z, s, a, t, col, mat = neutral, ry = 0, geo = cube, rx = 0, rz = 0) {
    const key = mat.id + '-' + geo.id
    if (!batches.has(key)) batches.set(key, { mat, geo, parts: [] })
    dummy.position.set(x, y, z)
    dummy.scale.set(s, a, t)
    dummy.rotation.set(rx, ry, rz)
    dummy.updateMatrix()
    batches.get(key).parts.push([dummy.matrix.clone(), new THREE.Color(col)])
  }
  function art(x, y, z, s, a, map, ry = 0, bright = false, rx = 0) {
    const m = bright ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshLambertMaterial({ map })
    item(x, y, z, s, a, 1, 0xffffff, m, ry, sheet, rx)
  }
  function finish() {
    for (const { mat, geo, parts } of batches.values()) {
      if (!mat.isMeshBasicMaterial) {
        mat.onBeforeCompile = day.shader
        mat.customProgramCacheKey = () => 'fhNoon2'
      }
      const mesh = new THREE.InstancedMesh(geo, mat, parts.length)
      parts.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = geo !== sheet && !mat.isMeshBasicMaterial
      mesh.receiveShadow = !mat.isMeshBasicMaterial
      scene.add(mesh)
    }
    batches.clear()
    contacts.length = 0
  }
  const sun = new THREE.DirectionalLight('#ffedce', 2.76)
  sun.position.set(19, 9, -7)
  sun.castShadow = true
  const span = lib ? 19 : 9
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 0.2,
    far: 48,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00026
  sun.shadow.normalBias = 0.013
  scene.add(new THREE.HemisphereLight('#ecf6ff', '#e8dcca', 2.08), sun)
  const fill = new THREE.DirectionalLight('#fff5dd', 0.61)
  fill.position.set(-6, 3, 1)
  scene.add(fill)
  const sides = [-1, 1],
    metal = 0x50575a,
    cream = 0xe8e1d4,
    white = 0xf7f8f2
  const wood = new THREE.MeshLambertMaterial({
    map: paint(256, 256, (c, W, H) => {
      c.fillStyle = '#fffaff'
      c.fillRect(0, 0, W, H)
      for (let k = 0; k < 500; k++) {
        c.fillStyle = 'rgba(95,52,18,' + (0.01 + rnd() * 0.13) + ')'
        c.fillRect(rnd() * W, rnd() * H, rnd() * 110, rnd() * 3)
      }
    }),
  })

  // Polished speckled tiles with a separate, room-scale contact shadow pass.
  const tile = paint(512, 512, (c, W, H) => {
    c.fillStyle = lib ? '#c5c6c3' : '#d0c9ba'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 47000; i++) {
      c.fillStyle = choice(['#efeae991', '#a69e8d70', '#5d695d50', '#ffffff66', '#62655549'])
      c.fillRect(rnd() * W, rnd() * H, rnd() * 3, rnd() * 3)
    }
    c.strokeStyle = '#756d6060'
    c.lineWidth = 2
    c.strokeRect(0, 0, W, H)
  })
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping
  tile.repeat.set(Math.round(w / 0.32), Math.round(d / 0.32))
  item(
    0,
    0,
    0,
    w * 2,
    d * 2,
    1,
    0xffffff,
    new THREE.MeshStandardMaterial({ map: tile, roughness: 0.57 }),
    0,
    sheet,
    -Math.PI / 2,
  )
  const contacts = []
  const day = daylight({
    lib,
    w,
    d,
    h,
    item,
    art,
    paint,
    neutral,
    silk,
    wood,
    post,
    lit,
    sheet,
    contact,
    label,
  })
  function contact(x, z, s, t, alpha = 0.28) {
    contacts.push([x, z, s, t, alpha])
  }
  function shadows() {
    const map = paint(1024, lib ? 2048 : 1024, (c, W, H) => {
      c.translate(W / 2, H / 2)
      c.scale(W / 2 / w, H / 2 / d)
      for (const [x, z, s, t, alpha] of contacts) {
        c.save()
        c.translate(x, z)
        c.scale(s, t)
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
        g.addColorStop(0, 'rgba(31,23,15,' + alpha + ')')
        g.addColorStop(1, 'rgba(31,23,15,0)')
        c.fillStyle = g
        c.fillRect(-1, -1, 2, 2)
        c.restore()
      }
      for (let i = 0; i < 4; i++) {
        c.fillStyle = '#2b161320'
        c.fillRect(-w, -d, 0.13 * i, d * 2)
        c.fillRect(w - 0.13 * i, -d, 0.13 * i, d * 2)
        c.fillRect(-w, -d, w * 2, 0.13 * i)
        c.fillRect(-w, d - 0.13 * i, w * 2, 0.13 * i)
      }
    })
    item(
      0,
      0.003,
      0,
      2 * w,
      2 * d,
      1,
      0xffffff,
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      0,
      sheet,
      -Math.PI / 2,
    )
  }
  const transom = new THREE.MeshLambertMaterial({
    map: paint(256, 256, (c, W, H) => {
      const g = c.createLinearGradient(30, 0, 184, H)
      g.addColorStop(0, '#aac6ca')
      g.addColorStop(0.25, '#c7d5d1')
      g.addColorStop(1, '#77999b')
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      for (let i = 0; i < 27; i++) {
        c.fillStyle = 'rgba(255,255,255,' + rnd() * 0.05 + ')'
        c.fillRect(0, rnd() * H, W, rnd() * 2 + 3)
      }
      day.glass(c, W, H)
    }),
  })
  const leftWall = lib ? 0xebe8dd : 0xdeebdf
  for (const sign of sides) {
    item(0, h / 2, sign * (d + 0.1), w * 2, h, 0.2, cream)
    item(0, 0.072, sign * (d - 0.015), 2 * w, 0.144, 0.032, metal)
    item(sign * (w - 0.015), 0.072, 0, 0.032, 0.144, d * 2, metal)
    item(0, h - 0.1, sign * (d - 0.08), w * 2, 0.2, 0.16, 0xdedacf)
  }
  item(-w - 0.09, h / 2, 0, 0.18, h, 2 * d, leftWall)
  item(w + 0.09, 0.475, 0, 0.18, 0.95, 2 * d, cream)
  item(w + 0.09, h - 0.21, 0, 0.18, 0.42, 2 * d, cream)
  item(w, 0.96, 0, 0.33, 0.065, d * 2, 0xc7b9a4)
  item(w + 0.025, h - 0.438, 0, 0.11, 0.088, d * 2, metal)
  item(w + 0.025, 2.32, 0, 0.11, 0.074, d * 2, metal)
  const n = lib ? 36 : 14
  for (let i = 0; i <= n; i++) {
    const z = -d + (2 * d * i) / n
    item(w + 0.01, (h + 0.55) * 0.5, z, 0.13, h - 1.36, 0.056, metal)
    item(w - 0.053, (h + 0.55) * 0.5, z, 0.012, h - 1.36, 0.032, 0xbabfc1)
    if (i % 4 === 2) {
      item(w - 0.11, h / 2, z, 0.35, h, 0.45, lib ? 0x915937 : cream, lib ? wood : neutral)
      if (lib) for (let k = -3; k <= 3; k++) item(w - 0.291, h / 2, z + 0.059 * k, 0.01, h, 0.014, 0x6e4229)
      if (!lib) day.curtain(z)
      block(w - 0.136, z, 0.61, 0.62)
    }
  }
  // Parallax beyond the side windows with Beitou hills, trees and apartment blocks.
  {
    const hills = paint(2048, 512, (c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#85c9fa')
      g.addColorStop(0.54, '#edf4f9')
      g.addColorStop(1, '#7f9d56')
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ['#95b8c9', '#8bacac', '#6b958b'][i]
        c.beginPath()
        c.moveTo(0, H)
        for (let k = 0; k <= W; k++)
          c.lineTo(
            k,
            196 +
              i * 55 +
              48 * Math.sin(k * 0.008 + i) +
              21 * Math.sin(k * 0.019) +
              6 * Math.cos(k * 0.071) +
              rnd() * 6,
          )
        c.lineTo(W, H)
        c.fill()
      }
    })
    day.sky(hills)
    for (let i = 0; i < 27; i++) {
      const x = w + 19 + rnd() * 15,
        z = (i - 13) * 3.8,
        top = -2 + rnd() * 6
      item(x, top - 8, z, 4, 16, 4, choice([0xc2c5ba, 0xb9b29d, 0xd0cfc4]), lit)
      item(x, top, z, 4.3, 0.27, 4.3, 0xebedee, lit)
      item(x, top + 0.68, z, 1.4, 1.3, 1.4, 0xb2b6b0, lit, 0, post)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++) {
          item(
            x - 2.05,
            top - 1.52 - j * 2.99,
            z - 1.25 + k * 1.25,
            0.1,
            1.45,
            0.78,
            choice([0x738289, 0x879aa3, 0x799195]),
            lit,
          )
          item(x - 2.104, top - 1.74 - j * 2.99, z - 1.25 + k * 1.25, 0.1, 0.074, 0.78, 0xc5c7be, lit)
          item(x - 2.11, top - 1.52 - j * 2.99, z - 1.25 + k * 1.25, 0.092, 1.45, 0.055, 0xc5c7be, lit)
          item(x - 2.13, top - 0.74 - j * 2.99, z - 1.25 + k * 1.25, 0.46, 0.12, 1.05, 0xe6e5e5, lit)
        }
    }
    const leaves = new THREE.MeshBasicMaterial({
      alphaTest: 0.29,
      map: paint(512, 512, (c, W, H) => {
        for (let j = 0; j < 55; j++) {
          const a = rnd() * 6.28,
            b = Math.sqrt(rnd()) * 193
          const x = 256 + Math.cos(a) * b,
            y = 250 + Math.sin(a) * b
          const hue = 65 + rnd() * 28
          for (let k = 0; k < 320; k++) {
            const ang = rnd() * 6.28,
              r = Math.sqrt(rnd()) * 57
            const u = x + Math.cos(ang) * r,
              v = y + Math.sin(ang) * r
            const light = 34 + (y - v) * 0.28 + (256 - y) * 0.065 + 19 * rnd()
            c.fillStyle = 'hsl(' + hue + ',40%,' + light + '%)'
            c.beginPath()
            c.ellipse(u, v, 6, 3, rnd() * 3.14, 0, Math.PI * 2)
            c.fill()
          }
        }
      }),
    })
    for (let i = 0; i < 122; i++) {
      let z = rnd() * (d * 2 + 32) - d - 16
      item(
        w + 4 + rnd() * 8,
        Math.sin(z * 0.73) * 1.67 - rnd() * 3.9 - 0.71,
        z,
        3.6 + rnd() * 2,
        4.7,
        1,
        choice([0xefffed, 0xc2d79c, 0xd2e3da, 0xc6e1ed]),
        leaves,
        -Math.PI / 2 + rnd() - 0.5,
        sheet,
      )
    }
  }
  // Ceiling tiles and suspended fluorescent fixtures
  item(0, h + 0.049, 0, 2 * w + 0.25, 0.1, 2 * d + 0.1, 0xf8f7f2)
  for (let x = -w + 0.3; x < w; x += 0.62) item(x, h - 0.01, 0, 0.014, 0.015, d * 2, 0xcacac4)
  for (let z = -d + 0.3; z < d; z += 0.62) item(0, h - 0.01, z, w * 2, 0.015, 0.014, 0xcacac4)
  for (let z = -d + 1.8; z < d; z += 3.1)
    for (const x of [-3.21, 0, 3.21]) {
      item(x, h - 0.06, z, 0.53, 0.08, 1.27, 0xb1aaa3)
      item(x, h - 0.092, z, 0.49, 0.036, 1.21, 0xedece6)
      day.fixture(x, z)
      for (let j = -1; j <= 1; j++) item(x + 0.142 * j, h - 0.12, z, 0.112, 0.038, 1.16, 0xfffffa, lit)
    }
  // Back exit, frosted glazing and directional signs.
  item(0, 1.15, d - 0.027, 2.22, 2.3, 0.08, metal)
  for (const s of sides) {
    item(0.542 * s, 1.114, d - 0.074, 1.047, 2.21, 0.058, lib ? 0xae7042 : 0x92b1ac)
    item(0.542 * s, 1.57, d - 0.108, 0.87, 1.08, 0.014, 0xb1c7c5, lit)
    item(0.125 * s, 0.96, d - 0.13, 0.032, 0.28, 0.055, metal, silk)
  }
  art(0, 2.54, d - 0.074, 0.92, 0.23, label('出  口    EXIT', '#168762'), Math.PI, true)
  art(0, 2.88, d - 0.05, 1.47, 0.367, label(lib ? '圖書館  ‧  自習室' : '復興大樓  ‧  110'), Math.PI)
  const pastel = [0xbb6057, 0xd3a871, 0x688594, 0x67988d, 0xdcd2bd, 0x474f5a, 0x607883, 0x417178, 0xd1b45c]
  function books(x, y, z, k) {
    day.contactPatch(x, lib ? 0.78 : y - 0.003, z, 0.22, 0.285)
    for (let i = 0; i < k; i++) {
      const a = rnd() * 0.28 - 0.14
      if (i === k - 1) day.cover(x, y + 0.034 + i * 0.032, z, a)
      item(x, y + 0.018 + i * 0.032, z, 0.22, 0.031, 0.283, choice(pastel), neutral, a)
      item(x, y + 0.019 + i * 0.032, z + 0.002, 0.221, 0.022, 0.281, 0xede2bb, neutral, a)
    }
  }
  function notes(x, y, z) {
    day.pages(x, y, z)
    item(x, y, z, 0.342, 0.011, 0.239, 0x274966)
    for (const s of sides) {
      item(x + s * 0.086, y + 0.011, z, 0.165, 0.017, 0.23, 0xfff8df)
      item(x + s * 0.086, y + 0.021, z - 0.089, 0.137, 0.006, 0.008, 0x7698b2)
    }
    item(x + 0.157, y + 0.031, z + 0.048, 0.011, 0.01, 0.14, 0x345481, silk, -0.73)
    item(x + 0.119, y + 0.031, z + 0.089, 0.012, 0.011, 0.035, 0xb8b5aa, silk, -0.73)
  }
  function plant(x, z) {
    const pot = new THREE.CylinderGeometry(0.5, 0.35, 1, 20)
    item(x, 0.204, z, 0.449, 0.408, 0.449, 0xe1cda8, silk, 0, pot)
    item(x, 0.412, z, 0.474, 0.072, 0.474, 0xd8b993, silk, 0, post)
    item(x, 0.451, z, 0.421, 0.035, 0.421, 0x483729, neutral, 0, post)
    const leaf = new THREE.SphereGeometry(0.5, 7, 6)
    for (let k = 0; k < 23; k++) {
      const a = k * 2.4,
        r = rnd() * 0.24,
        y = 0.671 + rnd() * 0.37
      const color = choice([0x588546, 0x719944, 0x476e4c, 0x446940])
      item(
        x + r * Math.cos(a),
        y,
        z - r * Math.sin(a),
        0.045,
        (y - 0.45) * 2.33,
        0.141,
        color,
        neutral,
        a,
        leaf,
        0,
        -Math.atan(r / (y - 0.45)),
      )
    }
    contact(x, z, 0.52, 0.53, 0.62)
    block(x, z, 0.45, 0.45)
  }
  function chair(x, z, s = 1) {
    const c = lib ? 0x914f28 : 0xca8540
    const frame = lib ? 0x763b20 : 0x62666a
    for (const e of sides)
      for (const j of sides) {
        const back = j === s,
          height = back ? 0.84 : 0.43
        item(x + e * 0.174, height / 2, z + 0.172 * j, 0.032, height, 0.032, frame, silk)
        contact(x + e * 0.174, z + 0.172 * j, 0.072, 0.072, 0.66)
        item(x + e * 0.174, 0.022, z + 0.172 * j, 0.037, 0.044, 0.037, 0x323338)
      }
    item(x, 0.442, z, 0.395, 0.041, 0.386, c, wood, 0, day.edge)
    if (lib) {
      for (let k = 0; k < 3; k++) item(x, 0.663 + k * 0.071, z + s * 0.175, 0.37, 0.051, 0.025, c, wood)
      for (const e of sides) item(x + 0.17 * e, 0.219, z, 0.025, 0.021, 0.343, frame)
    } else {
      item(x, 0.73, z + s * 0.173, 0.396, 0.175, 0.042, c, wood, 0, day.edge)
      for (const e of sides) item(x + 0.174 * e, 0.73, z + s * 0.197, 0.016, 0.016, 0.012, metal, silk)
    }
    day.chair(x, z, s)
    contact(x, z, 0.53, 0.51, 0.5)
  }
  function shelf(x, z, sign) {
    const c = 0xab7848
    block(x, z, 2.15, 0.4)
    for (let j = -1; j <= 1; j++) item(x + j * 1.047, 1, z, 0.045, 2, 0.38, c, wood)
    for (let i = 0; i <= 5; i++) {
      const y = 0.044 + 0.384 * i
      item(x, y, z, 2.13, 0.046, 0.38, c, wood)
      if (i === 5) continue
      for (let j = 0; j < 30; j++) {
        const a = 0.2 + rnd() * 0.12,
          bx = x + (j - 14.5) * 0.068 + (j < 15 ? -0.01 : 0.01)
        item(bx, y + 0.023 + a / 2, z, 0.064, a, 0.29, choice(pastel))
        item(bx, y + 0.102, z + 0.147 * sign, 0.054, 0.023, 0.009, 0xfff6dc)
      }
    }
    day.shelf(x, z)
    contact(x, z, 1.82, 0.64, 0.51)
  }
  function ac(x, z, sign) {
    item(x, 2.71, z, 1.4, 0.38, 0.268, white)
    item(x, 2.61, z + 0.14 * sign, 1.31, 0.09, 0.018, metal)
    item(x, 2.62, z + 0.16 * sign, 1.29, 0.026, 0.055, 0xaca8a0)
    item(x + 0.57, 2.74, z + 0.136 * sign, 0.03, 0.012, 0.01, 0x95ef87, lit)
  }
  function clock(x, y, z) {
    const map = paint(256, 256, (c) => {
      c.fillStyle = '#fcf9eb'
      c.fillRect(0, 0, 256, 256)
      c.translate(128, 128)
      c.fillStyle = '#282931'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 27px sans-serif'
      for (let i = 1; i <= 12; i++) {
        const a = (Math.PI * i) / 6
        c.fillText(i.toString(), Math.sin(a) * 91, -Math.cos(a) * 91)
        c.save()
        c.rotate(a)
        c.fillRect(-2, -115, 4, 9)
        c.restore()
      }
      c.rotate(Math.PI * 0.767)
      c.fillRect(-4, -61, 8, 70)
      c.rotate(0.462 * Math.PI)
      c.fillRect(-3, -81, 6, 89)
      c.fillStyle = '#a74e3a'
      c.beginPath()
      c.arc(0, 0, 6, 0, Math.PI * 2)
      c.fill()
    })
    item(
      x,
      y,
      z,
      0.53,
      0.064,
      0.53,
      metal,
      silk,
      0,
      new THREE.CylinderGeometry(0.5, 0.5, 1, 40),
      Math.PI / 2,
    )
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.241, 48), new THREE.MeshLambertMaterial({ map }))
    face.position.set(x, y, z + 0.034)
    scene.add(face)
  }
  function notice(x, y, z, sign) {
    const board = paint(1024, 512, (c) => {
      c.fillStyle = '#a88b67'
      c.fillRect(0, 0, 1024, 512)
      c.fillStyle = '#315455'
      c.fillRect(0, 0, 1024, 94)
      c.font = 'bold 52px sans-serif'
      c.fillStyle = '#f6eacc'
      c.fillText('復興高中   •   ' + (lib ? '閱讀情報站' : '班級布告欄'), 42, 67)
      const titles =
        x < 0
          ? ['山城書展', '活動日誌', '校園速報', '社團週']
          : ['本週精選', '休館公告', '校園講座', '作品展']
      titles.forEach((title, i) => {
        c.save()
        c.translate(38 + 245 * i, 123 + rnd() * 26)
        c.rotate((rnd() - 0.5) * 0.136)
        c.fillStyle = ['#f8e3b4', '#f8f9ed', '#a9dce3', '#efbeb0'][i]
        c.fillRect(0, 0, 213, 326)
        c.fillStyle = '#2c4254'
        c.font = 'bold 35px sans-serif'
        c.fillText(title, 21, 58)
        for (let j = 0; j < 10; j++) c.fillRect(22, 91 + 17 * j, 107 + rnd() * 63, 4)
        c.fillStyle = '#da4e36'
        c.beginPath()
        c.arc(107, 10, 8, 0, 2 * Math.PI)
        c.fill()
        c.restore()
      })
    })
    item(x, y, z, 2.56, 1.32, 0.056, metal)
    art(x, y, z + 0.033 * sign, 2.48, 1.24, board, sign > 0 ? 0 : Math.PI)
  }
  // Ceiling fan assembly repeated as one mesh.
  const blades = []
  for (let i = 0; i < 3; i++)
    blades.push(
      cube
        .clone()
        .scale(0.137, 0.017, 0.55)
        .translate(0, 0, 0.367)
        .rotateY((2 * Math.PI * i) / 3),
    )
  const fan = mergeGeometries(blades)
  for (const z of lib ? [-12, -6, 0, 6, 12] : [-2.1, 1.64])
    for (const s of sides) {
      const x = 1.78 * s
      item(x, h - 0.174, z, 0.039, 0.348, 0.039, metal, silk, 0, post)
      item(x, h - 0.39, z, 0.205, 0.13, 0.205, 0xd5d0c4, silk, 0, post)
      item(x, h - 0.394, z, 1, 1, 1, 0xb9b5a9, silk, rnd() * 3, fan)
    }

  if (lib) {
    const brown = 0xa26435
    for (const s of sides) plant(s * 4.39, -d + 0.71)
    // Two banks of ten six-seat study tables and two five-seat tables.
    const frosted = new THREE.MeshLambertMaterial({
      map: paint(128, 128, (c) => {
        const glaze = c.createLinearGradient(0, 0, 0, 128)
        glaze.addColorStop(0, '#cfbfb3')
        glaze.addColorStop(0.26, '#a2978f')
        glaze.addColorStop(1, '#ffffff')
        c.fillStyle = glaze
        c.fillRect(0, 0, 128, 128)
      }),
    })
    for (let k = 0; k < 11; k++)
      for (const e of sides) {
        const x = 2.22 * e,
          z = -13.46 + k * 2.625
        day.study(x, z, k, e)
        block(x, z, 2.37, 1.98)
        contact(x, z, 2, 1.55, 0.43)
        item(x, 0.745, z, 2.401, 0.069, 1.324, 0xeae7df)
        item(x, 0.693, z, 2.392, 0.046, 1.281, brown, wood)
        for (const s of sides) {
          item(x + s * 1.132, 0.361, z, 0.045, 0.719, 1.216, brown, wood)
          item(x + s * 1.17, 1.012, z, 0.039, 0.48, 0.103, white)
          for (const j of sides) {
            if (k === 10 && j === e && s === -1) continue
            chair(x + 0.79 * j, z + s * 0.854, s)
          }
          chair(x, z + s * 0.854, s)
        }
        if (rnd() < 0.37) books(x + 0.791, 0.776, z + 0.32, 1 + Math.floor(rnd() * 4))
        if (rnd() < 0.4 || (k === 10 && e > 0)) notes(x - 0.789, 0.783, z + 0.36)
        item(x, 1.012, z, 2.303, 0.469, 0.019, 0xfffaf9, frosted)
        item(x, 1.246, z, 2.37, 0.032, 0.073, white)
        item(x, 0.8, z, 2.36, 0.037, 0.096, 0xf5f4e9)
      }
    for (let j = -1; j <= 1; j++) shelf(2.23 * j, -d + 0.27, 1)
    for (const s of sides) {
      notice(2.88 * s, 1.56, d - 0.062, -1)
      ac(3.45 * s, -d + 0.154, 1)
    }
    for (let k = 0; k < 7; k++) {
      const z = -d + 1.38 + k * 4.74
      item(-w + 0.09, 1.61, z, 0.204, h, 0.35, 0x8c5432, wood)
      item(-w + 0.043, 1.76, z + 1.96, 0.1, 1.48, 3.31, 0x697c72)
      for (let j = 0; j < 4; j++)
        item(-w + 0.098, 1.76, z + 0.72 + 0.83 * j, 0.015, 1.367, 0.78, 0xffffff, transom)
    }
    item(0, 2.67, -d + 0.06, 4.94, 0.888, 0.11, 0x855238, wood)
    art(
      0,
      2.67,
      -d + 0.121,
      3.71,
      0.706,
      label('圖 書 館    ｜    自 習 室', '#644030', '#fdf2dc', 47),
      0,
      true,
    )
    for (const z of [-9.9, -2.1, 5.88, 11.21]) {
      for (const s of sides) item(0.479 * s, h - 0.161, z, 0.01, 0.322, 0.01, metal)
      item(0, h - 0.46, z, 1.24, 0.314, 0.036, 0x354767)
      for (const s of sides)
        art(
          0,
          h - 0.46,
          z + s * 0.022,
          1.222,
          0.303,
          label('自習區   QUIET', '#25476e', '#ffffff', 53),
          s > 0 ? 0 : Math.PI,
          true,
        )
    }
  } else {
    // Six rows and an open centre aisle.
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 6; k++) {
        const x = (k < 3 ? -1 : 1) * (1.02 + 1.347 * (k < 3 ? 2 - k : k - 3)),
          z = -3.16 + 1.174 * j
        const color = choice([0xce8640, 0xd9914a, 0xc3803e, 0xd49050])
        day.desk(x, z, j, k)
        item(x, 0.743, z, 0.641, 0.045, 0.455, color, wood, 0, day.edge)
        item(x, 0.677, z - 0.184, 0.609, 0.097, 0.035, color, wood)
        item(x, 0.587, z, 0.583, 0.021, 0.387, 0x9d6a39, wood)
        for (const e of sides) {
          item(x + 0.283 * e, 0.65, z, 0.021, 0.13, 0.402, color, wood)
          for (const l of sides) {
            item(x + 0.27 * e, 0.374, z + 0.169 * l, 0.027, 0.722, 0.027, metal, silk)
            item(x + 0.27 * e, 0.025, z + 0.169 * l, 0.033, 0.05, 0.033, 0x262828)
            contact(x + 0.27 * e, z + 0.169 * l, 0.064, 0.066, 0.6)
          }
          item(x + 0.269 * e, 0.246, z, 0.027, 0.021, 0.342, metal)
        }
        item(x, 0.234, z - 0.148, 0.542, 0.027, 0.027, metal)
        if ((j === 5 && k === 2) || (j === 3 && k === 4) || (j === 1 && k === 1)) notes(x - 0.023, 0.773, z)
        else if (rnd() < 0.29 || (j === 5 && k === 3))
          books(x - 0.073, 0.769, z - 0.01, 1 + Math.floor(rnd() * 3))
        if (rnd() < 0.21) {
          const col = choice(pastel)
          day.flask(x + 0.197, 0.766, z - 0.139)
          item(x + 0.197, 0.874, z - 0.139, 0.075, 0.217, 0.075, col, silk, 0, post)
          item(x + 0.197, 0.996, z - 0.139, 0.063, 0.036, 0.063, metal, silk, 0, post)
        }
        chair(x, z + 0.39 + rnd() * 0.065)
        contact(x, z, 0.628, 0.52, 0.29)
        block(x, z + 0.2, 0.64, 0.88)
      }
    // Projector, front-wall speakers and a paper notice by the doors.
    item(0, h - 0.245, -2.07, 0.052, 0.49, 0.052, 0x9b9890, silk, 0, post)
    item(0, h - 0.56, -2.07, 0.449, 0.138, 0.347, 0xece9df)
    item(-0.115, h - 0.56, -2.243, 0.105, 0.097, 0.105, metal, silk, 0, post, Math.PI / 2)
    item(-0.115, h - 0.56, -2.295, 0.071, 0.013, 0.071, 0x637892, silk, 0, post, Math.PI / 2)
    for (let j = 0; j < 12; j++) item(0.021 + j * 0.014, h - 0.56, -1.894, 0.006, 0.081, 0.013, metal)
    item(-0.167, h - 0.562, -1.894, 0.031, 0.012, 0.014, 0x4aaa70, lit)
    for (const e of sides) {
      const x = 3.648 * e
      item(x, 2.04, -d + 0.143, 0.33, 0.492, 0.246, 0x323334)
      item(x, 1.964, -d + 0.271, 0.226, 0.021, 0.226, 0x48494a, silk, 0, post, Math.PI / 2)
      item(x, 1.964, -d + 0.286, 0.097, 0.021, 0.097, 0x202123, silk, 0, post, Math.PI / 2)
      item(x, 2.186, -d + 0.271, 0.086, 0.021, 0.086, 0x515151, silk, 0, post, Math.PI / 2)
      item(-w + 0.035, 1.12, 3.668 * e, 0.047, 0.158, 0.129, white)
      for (const s of sides) item(-w + 0.064, 1.12, 3.668 * e + 0.031 * s, 0.012, 0.084, 0.034, 0xdbd5c5)
    }
    plant(4.18, -d + 0.609)
    // Teacher's rostrum and chalk board.
    item(0, 0.5, -4.73, 1.42, 1, 0.56, 0x9f6332, wood)
    item(0, 0.515, -4.437, 1.24, 0.768, 0.038, 0x80492c, wood)
    item(0, 1, -4.73, 1.55, 0.067, 0.66, 0xbb814b, wood)
    contact(0, -4.73, 1.4, 0.74, 0.52)
    block(0, -4.73, 1.55, 0.66)
    books(-0.43, 1.038, -4.73, 4)
    const board = paint(2048, 512, (c, W, H) => {
      c.fillStyle = '#174841'
      c.fillRect(0, 0, W, H)
      for (let i = 0; i < 5500; i++) {
        c.fillStyle = rnd() < 0.5 ? '#c5ddcb08' : '#1128200a'
        c.fillRect(rnd() * W, rnd() * H, rnd() * 140, rnd() * 16)
      }
      const chalk = (str, x, y, size = 51, color = '#ecf1dc') => {
        c.fillStyle = color
        c.font = size + 'px KaiTi, DFKai-SB, serif'
        c.fillText(str, x, y)
      }
      day.wipe(c)
      chalk('數學  Ⅰ    •    二次函數', 76, 90, 61, '#ffe9a2')
      chalk('y = a ( x − h )² + k', 98, 201, 76)
      chalk('頂點   ( h , k )', 139, 309)
      chalk('對稱軸   x = h', 139, 403)
      c.lineWidth = 5
      c.strokeStyle = '#cadcd8'
      c.beginPath()
      c.moveTo(765, 338)
      c.lineTo(1376, 338)
      c.moveTo(949, 48)
      c.lineTo(949, 456)
      c.stroke()
      c.beginPath()
      c.strokeStyle = '#ffdd99'
      for (let i = -166; i <= 166; i++) c.lineTo(i + 1108, 276 - i * i * 0.008)
      c.stroke()
      c.setLineDash([11, 9])
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(1108, 40)
      c.lineTo(1108, 421)
      c.stroke()
      chalk('( h , k )', 1143, 279, 39)
      chalk('x', 1346, 391, 42)
      chalk('y', 883, 80, 42)
      c.fillStyle = '#e9e8d975'
      c.fillRect(1462, 20, 4, 468)
      chalk('本 週 提 醒', 1543, 101, 57, '#fcc1be')
      chalk('一  ‧  社團活動', 1543, 205)
      chalk('三  ‧  英文小考', 1543, 301)
      chalk('五  ‧  班級讀書會', 1543, 395)
    })
    // Pull-down projection screen casing and the chalkboard light strip.
    item(0, 2.637, -d + 0.169, 5.81, 0.112, 0.163, 0xeeeeea)
    item(0, 2.583, -d + 0.167, 5.76, 0.017, 0.088, 0xfffef7, lit)
    item(0, 1.711, -d + 0.083, 6.18, 1.63, 0.134, 0x655640, wood)
    art(0, 1.711, -d + 0.156, 6.05, 1.5, board)
    item(0, 0.894, -d + 0.174, 6.18, 0.052, 0.239, 0xbdb4a3, silk)
    item(0.56, 0.953, -d + 0.221, 0.19, 0.067, 0.105, 0x355878)
    for (let j = 0; j < 6; j++)
      item(-1.79 + j * 0.122, 0.937, -d + 0.223, 0.094, 0.023, 0.026, choice([0xf8dea2, white, 0xffb2ae]))
    clock(0, 2.965, -d + 0.087)
    for (const sign of sides) {
      ac(sign * 3.778, -d + 0.145, 1)
      notice(2.86 * sign, 1.676, d - 0.05, -1)
      for (let j = 0; j < 5; j++) {
        const x = (1.34 + j * 0.607) * sign
        item(x, 0.396, d - 0.272, 0.596, 0.79, 0.442, 0x9b6741, wood)
        item(x, 0.396, d - 0.505, 0.563, 0.74, 0.028, 0xd4985d, wood)
        item(x + 0.18, 0.543, d - 0.524, 0.067, 0.04, 0.033, metal, silk)
        if (j % 2 === 0) books(x, 0.797, d - 0.256, j + 1)
      }
      block(2.556 * sign, d - 0.27, 3.047, 0.541)
      item(-w + 0.038, 1.16, sign * 4.71, 0.075, 2.32, 1.66, 0x476068)
      item(-w + 0.082, 1.122, sign * 4.71, 0.021, 2.201, 1.56, 0x9cb9af)
      item(-w + 0.102, 1.61, sign * 4.71, 0.02, 0.912, 1.31, 0xffffff, transom)
      item(-w + 0.148, 1, sign * 4.71 + 0.63, 0.047, 0.213, 0.029, metal, silk)
    }
    art(-w + 0.03, 2.69, 4.72, 0.956, 0.239, label('一 年 十 班'), Math.PI / 2)
    item(-w + 0.071, 2.001, 0, 0.144, 1.33, 6.45, 0x48565b)
    for (let i = 0; i < 7; i++)
      item(-w + 0.158, 2.001, (i - 3) * 0.91, 0.033, 1.24, 0.858, 0xffffff, transom)
  }
  day.props()
  shadows()
  finish()
  return {
    scene,
    blocks,
    spawn,
    exit,
    bounds,
  }
}
