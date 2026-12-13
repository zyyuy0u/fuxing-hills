import M from '../environment/measures.json'

// Local embellishments for the photo study. These are illustrative details, not surveyed fixtures.
export function campusDetails({ THREE: T, scene, plaza, mobile }) {
  const group = new T.Group()
  group.name = 'Campus architectural details'
  plaza.add(group)
  let seed = 8147
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const base = M.entrance_rise * M.entrance_risers
  const hall = M.tower_width / 2
  const X = (w) => [w, 0, 0],
    Y = (h) => [0, h, 0],
    Z = (d) => [0, 0, d]
  const v = (a) => new T.Vector3(...a)
  // One indexed batch per surface finish. Quad axes point right and up in texture space.
  function batch(name, material) {
    const p = [],
      c = [],
      uv = [],
      idx = []
    function face(center, right, up, tint = 0xffffff, crop = [0, 0, 1, 1]) {
      const n = p.length / 3,
        col = new T.Color(tint)
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        p.push(
          ...v(center)
            .addScaledVector(v(right), i - 0.5)
            .addScaledVector(v(up), j - 0.5)
            .toArray(),
        )
        uv.push(crop[2 * i], crop[2 * j + 1])
        c.push(col.r, col.g, col.b)
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
    face.build = () => {
      const g = new T.BufferGeometry()
      for (const [key, buf, n] of [
        ['position', p, 3],
        ['color', c, 3],
        ['uv', uv, 2],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(buf, n))
      g.setIndex(idx)
      g.computeVertexNormals()
      const mesh = new T.Mesh(g, material)
      mesh.name = name
      mesh.receiveShadow = material.isMeshStandardMaterial
      group.add(mesh)
      return mesh
    }
    return face
  }
  function texture(w, h, paint) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    const rect = (color, ...box) => {
      ctx.fillStyle = color
      ctx.fillRect(...box)
    }
    paint(ctx, rect)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = mobile ? 2 : 4
    return map
  }
  const solid = batch(
    'Conduits, frames and grilles',
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.32 }),
  )
  const steel = 0x9e9d90,
    shadow = 0x48463e
  function box(x, y, z, w, h, d, tint = steel) {
    for (const s of [-1, 1]) {
      solid([x, y, z + (s * d) / 2], X(w * s), Y(h), tint)
      solid([x + (s * w) / 2, y, z], Z(-d * s), Y(h), tint)
      solid([x, y + (s * h) / 2, z], X(w * s), Z(-d), tint)
    }
  }
  function tube(a, b, r = 0.018, color = steel) {
    const delta = v(b).sub(v(a)),
      axis = delta.clone().normalize()
    const side = axis
      .clone()
      .cross(v(Math.abs(axis.x) > 0.9 ? Y(1) : X(1)))
      .normalize()
      .multiplyScalar(r)
    const center = v(a).lerp(v(b), 0.5)
    const count = mobile ? 6 : 8
    for (let i = 0; i < count; i++) {
      const next = side.clone().applyAxisAngle(axis, (2 * Math.PI) / count)
      solid(
        center.clone().addScaledVector(side, 0.5).addScaledVector(next, 0.5).toArray(),
        next.clone().sub(side).toArray(),
        delta.toArray(),
        color,
      )
      side.copy(next)
    }
  }
  // Curtain folds, reflected sky, distant cabinets and ceiling lights behind the existing mullions.
  const windows = texture(1024, 512, (ctx, rect) => {
    for (let k = 0; k < 4; k++) {
      ctx.save()
      ctx.translate((k % 2) * 512, Math.floor(k / 2) * 256)
      ctx.beginPath()
      ctx.rect(0, 0, 512, 256)
      ctx.clip()
      const grad = ctx.createLinearGradient(0, 0, 0, 256)
      for (const [a, col] of [
        [0, '#22323d'],
        [0.34, '#706e60'],
        [0.36, '#474841'],
        [0.78, '#273335'],
        [1, '#121e23'],
      ])
        grad.addColorStop(a, col)
      rect(grad, 0, 0, 512, 256)
      for (let i = 0; i < 3; i++) {
        const x = -48 + 185 * i + rand() * 56,
          y = 28 + rand() * 22
        ctx.shadowColor = '#fff9d2'
        ctx.shadowBlur = 13
        rect('#e7e7cd', x, y, 102, 4)
        ctx.shadowBlur = 0
        rect('#1e292a', x, 126, 150, 102)
        for (let j = 0; j < 27; j++)
          rect(['#535046', '#72645a', '#47443e'][j % 3], x + j * 5, 134 + rand() * 9, 4, 25)
        rect('#111d23', x - 16, 178 + rand() * 23, 148, 57)
      }
      for (let i = 0; i < 512; i++) {
        if (i < [59, 175, 248, 34][k] || i > [376, 425, 235, 472][k]) {
          const a = 0.32 + 0.19 * Math.cos(i * 0.28) + 0.11 * Math.sin(i * 0.53) + 0.12 * rand()
          rect('#374441', i, 0, 1, 255)
          rect('rgba(205,201,167,' + a + ')', i, 0, 1, 239 + Math.sin(i * 0.28) * 3)
        }
      }
      const shine = ctx.createLinearGradient(0, 0, 70, 265)
      shine.addColorStop(0, '#96b3cf70')
      shine.addColorStop(0.66, '#3e718236')
      shine.addColorStop(1, '#13273566')
      rect(shine, 0, 0, 512, 256)
      for (let d = 0; d < 18; d++) {
        rect('#0b12171b', 0, d, 512, 1)
        rect('#0b121714', d, 0, 1, 256)
        rect('#0b121714', 511 - d, 0, 1, 256)
      }
      ctx.restore()
    }
  })
  const glass = [false, true].map((on) =>
    batch(
      on ? 'Occupied rooms' : 'Shaded rooms',
      new T.MeshStandardMaterial({
        map: windows,
        vertexColors: true,
        roughness: 0.21,
        metalness: 0.24,
        emissiveMap: windows,
        emissive: on ? 0xffb269 : 0x000000,
        emissiveIntensity: 0,
      }),
    ),
  )
  function pane(p, w, u, k, lit) {
    const x = (k % 2) / 2,
      y = k < 2 ? 0.5 : 0
    glass[+lit](p, w, u, new T.Color().setScalar(0.58 + 0.4 * rand()), [
      x + 0.005,
      y + 0.01,
      x + 0.495,
      y + 0.49,
    ])
  }
  // Fictitious art and reading posters, attached to the four existing corkboards.
  const notices = texture(1024, 1024, (ctx, rect) => {
    for (let n = 0; n < 2; n++) {
      ctx.save()
      ctx.translate(0, n * 512)
      rect('#21483e', 0, 0, 1024, 512)
      for (let j = 0; j < 7600; j++) rect('#081e1d38', rand() * 1024, rand() * 512, 3, 2)
      const text = (s, x, y, size, ink) => {
        ctx.fillStyle = ink
        ctx.font = 'bold ' + size + 'px "Microsoft JhengHei", sans-serif'
        ctx.fillText(s, x, y)
      }
      text(n ? '藝 文 活 動' : '校 園 公 告', 45, 62, 32, '#e4dcca')
      rect('#adb297', 44, 79, 940, 2)
      for (let i = 0; i < 5; i++) {
        ctx.save()
        ctx.translate(122 + i * 194, 266 + rand() * 38)
        ctx.rotate((rand() - 0.5) * 0.1)
        rect('#0d2725', -82, -152, 168, 319)
        rect(['#eee8d4', '#e2ddbf', '#ddede8', '#eccfa7'][(n + i) % 4], -84, -157, 168, 317)
        const ink = ['#795246', '#356261', '#b55c44'][(i + n) % 3]
        text(
          ['讀書會', '社團展', '音樂會', '美術展', '攝影展'][(i + 3 * n) % 5],
          -55,
          -105,
          34,
          ink,
        )
        rect(ink, -64, -86, 128, 3)
        if ((i + n) % 2 && i === 1) {
          rect('#91362f', -64, -64, 128, 126)
          ctx.fillStyle = '#ede2ba'
          for (let j = 0; j < 5; j++) {
            ctx.beginPath()
            ctx.ellipse(0, 0, 12, 52, (j * Math.PI) / 5, 0, Math.PI * 2)
            ctx.fill()
          }
          rect('#213637', -17, -17, 34, 34)
        } else if ((i + n) % 2) {
          rect('#628278', -64, -64, 128, 126)
          ctx.fillStyle = '#e6b56b'
          ctx.beginPath()
          ctx.arc(19, -21, 31, 0, 2 * Math.PI)
          ctx.fill()
          for (let j = 0; j < 128; j++)
            rect('#304949', j - 64, 62, 1, -43 + Math.sin(j * 0.06) * 19)
        }
        for (let j = (i + n) % 2 ? 82 : -65; j < 139; j += 14)
          rect('#756f5e', -63, j, rand() * 42 + 79, 4)
        rect('#b34f3b', -6, -151, 12, 11)
        ctx.restore()
      }
      ctx.restore()
    }
  })
  const board = batch(
    'Student notices',
    new T.MeshStandardMaterial({ map: notices, vertexColors: true, roughness: 0.79 }),
  )
  const stains = texture(512, 512, (ctx, rect) => {
    for (let i = 0; i < 110; i++) {
      const x = 10 + rand() * 480,
        h = rand() ** 3 * 415 + 67
      const fade = ctx.createLinearGradient(0, 0, 0, h)
      fade.addColorStop(0, '#392a1694')
      fade.addColorStop(1, '#423a2100')
      rect(fade, x, 0, 1 + rand() * 9, h)
    }
    for (let i = 0; i < 4400; i++) rect('#50452c60', rand() * 512, rand() ** 3 * 274, 2, 4)
  })
  const damp = batch(
    'Mineral trails',
    new T.MeshBasicMaterial({
      map: stains,
      vertexColors: true,
      opacity: 0.35,
      transparent: true,
      depthWrite: false,
    }),
  )
  const glow = texture(128, 128, (ctx, rect) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [k, a] of [
      [0, 1],
      [0.2, 0.64],
      [0.5, 0.22],
      [0.8, 0.04],
      [1, 0],
    ])
      g.addColorStop(k, 'rgba(255,255,255,' + a + ')')
    rect(g, 0, 0, 128, 128)
  })
  const pool = batch(
    'Fixture spill',
    new T.MeshBasicMaterial({
      map: glow,
      vertexColors: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.24,
    }),
  )
  for (const s of [-1, 1]) {
    const crop = s < 0 ? [0, 0, 1, 0.5] : [0, 0.5, 1, 1]
    board([s * (hall - 0.65), base + 1.7, -4.3], Z(s * 2.22), Y(1.3), 0xffffff, crop)
    board([s * (hall + 2.372), base + 1.552, -2.219], X(2.34), Y(1.25), 0xffffff, crop)
    for (const h of [-0.663, 0.663]) {
      box(s * (hall - 0.646), base + 1.7 + h, -4.3, 0.064, 0.041, 2.74)
      box(s * (hall + 2.372), base + 1.552 + h * 0.96, -2.227, 2.4, 0.041, 0.058)
    }
    for (const k of [-1, 1]) {
      box(s * (hall - 0.638), base + 1.7, -4.3 + k * 1.121, 0.05, 1.3, 0.039)
      box(s * (hall + 2.372) + k * 1.184, base + 1.552, -2.228, 0.035, 1.258, 0.056)
    }
    // Shade the contact at the wall skirtings and below the columns.
    for (let j = 0; j < 4; j++) {
      const z = -1.56 - j * 2.73
      damp([s * (hall - 0.476), base + 0.42, z], Z(-2.27 * s), Y(-0.344))
      damp([s * (hall - 0.683), base + 0.25, z + 1.35], Z(-0.456 * s), Y(-0.49))
    }
    for (let f = 0; f < M.floor_count; f++) {
      const y = base + M.floor_height * f
      if (f > 0) {
        const x = (s * (hall + 1.79)) / 2
        pane(
          [x, y + 2.84, -0.171],
          X(2.612),
          Y(1.93),
          f === 1 ? 2 : f === 2 ? 0 : 1,
          f === 1 || (s > 0 && f === 2),
        )
        damp([x, y + 1.266, 0.262], X(2.62), Y(1.12))
      }
      for (let q = 0; q < 5; q++) {
        const x = s * (hall + 2.372 + q * 4.2)
        const lit = (q + f + (s > 0 ? 1 : 0)) % 3 === 0
        pane([x, y + 2.13, -2.596], X(3.39), Y(1.88), Math.floor(rand() * 4), lit)
        if (!f && q % 2) pane([x, y + 1.71, -2.319], X(1.51), Y(1.11), 3, lit)
        // Clips and cable runs along each open corridor, above the window hoods.
        const cable = y + 3.21
        tube([x - 2.1, cable, -2.478], [x + 2.1, cable, -2.478], 0.021, 0x776f5d)
        box(x + 1.49, cable, -2.481, 0.075, 0.075, 0.082)
        if (!f) {
          box(x, y + 0.086, -2.676, 3.98, 0.173, 0.107, 0x74715e)
          if (q % 2 === 1) {
            box(x, y + 0.086, -2.358, 1.74, 0.172, 0.088, 0x9a9b94)
            for (const v of [-1, 1]) {
              box(x + v * 0.087, y + 1.37, -2.31, 0.038, 0.038, 0.234)
              box(x + v * 0.087, y + 0.85, -2.31, 0.038, 0.038, 0.234)
            }
          }
        }
        if (lit) pool([x, y + 0.014, -1.4], X(4), Z(-2.6), 0xffc58a)
        if (f) damp([x, y + 0.654, 0.034], X(3.7), Y(0.63))
      }
    }
    // Narrow conduit pairs run against the roof beams, with barrel joints and clamps.
    const x = s * 3.47,
      y = base + 3.14
    tube([x + s * 0.105, y, 0], [x + s * 0.105, y, -M.hall_depth], 0.021, 0x938979)
    for (let j = 0; j < 5; j++) {
      const z = -0.21 - j * 2.73
      box(x + s * 0.043, y + 0.054, z, 0.237, 0.067, 0.076, shadow)
      box(x + s * 0.043, y + 0.113, z, 0.042, 0.08, 0.04)
      tube([x, y, z - 0.067], [x, y, z + 0.067], 0.049, steel)
      // Beam faces and soffit catch the top edge of each fluorescent diffuser.
      pool([s * 2.51, 4.898, z - 0.201], X(-2.38), Y(0.38), 0xffe0ba)
      pool([s * 2.51, 4.697, z], X(2.1), Z(0.376), 0xffe2bb)
      pool([s * 2.51, 5.189, z - 0.967], X(2.06), Z(1.52), 0xffd59a)
      if (j < 3) pool([s * 2.51, base + 0.015, -1.51 - j * 2.58], X(5.1), Z(-3.02), 0xffce94)
      const stepY = base + 0.148 * (j * 2 + 1)
      for (let k = 0; k < 2; k++) {
        const pz = -8.2 - (j * 2 + k) * 0.338,
          py = stepY + 0.148 * k
        pool([s * 2.5, py + 0.005, pz], X(4.07), Z(-0.324), 0xda9953)
        solid([s * 2.25, py + 0.004, pz + 0.134], X(4.48), Z(-0.021), 0x6a655b)
      }
      pool([s * (hall - 0.481), 3.5, z - 0.95], Z(3.55 * s), Y(3.4), 0xffcc89)
    }
    tube([s * 4.67, base + 0.15, -1.42], [s * 4.67, 5.2, -1.42], 0.021)
    for (const h of [base + 0.28, base + 1.08, base + 1.57, base + 2.92]) {
      box(s * 4.68, h, -1.42, 0.11, 0.035, 0.067)
    }
    box(s * 4.66, base + 1.32, -1.42, 0.145, 0.29, 0.2)
    box(s * 4.58, base + 1.32, -1.42, 0.016, 0.227, 0.14, shadow)
    for (let i = 0; i < 6; i++) {
      const x = s * 7.03,
        z = 18.6 + i * 3.22
      // Crosspieces sit on the original grate's 68 mm upper face.
      for (let q = -3; q <= 3; q++)
        box(x + 0.045 * q, 0.071, z, 0.01, 0.007, 0.434, rand() > 0.7 ? 0x836854 : 0x575750)
      for (const d of [-1, 1]) box(x, 0.07, z + d * 0.217, 0.374, 0.009, 0.016, 0x706257)
      damp([x, 0.05, z + 0.61], X(0.6), Z(-0.78))
    }
    // The lower part of the library wall has rain streaks in the reference.
    for (let i = 0; i < 14; i++) {
      const z = 11.89 + i * 1.706
      if (s < 0) {
        damp([M.library_face_x + 0.692, 6.36, z], Z(-0.151), Y(2.64))
        damp([M.library_face_x + 0.692, 1.44, z], Z(0.151), Y(-2.87))
        damp([M.library_face_x + 0.524, 4.066, z + 0.78], Z(-1.477), Y(1.47))
        if (i < 6) {
          pane([M.library_face_x + 0.128, 6.293, z + 0.786], Z(-1.41), Y(2.94), i % 4, i % 5 === 3)
        }
        pane([M.library_face_x + 0.128, 1.887, z + 0.786], Z(-1.398), Y(2.69), i % 4, false)
      } else if (i < 8) {
        const eastZ = 9.917 + i * 3.2
        pane([M.auditorium_face_x - 0.138, 1.618, eastZ], Z(2.824), Y(3.064), i % 4, false)
        pane(
          [M.auditorium_face_x - 0.138, 5.46, eastZ],
          Z(2.824),
          Y(2.096),
          (i + 2) % 4,
          i === 2 || i === 5,
        )
        pane([M.auditorium_face_x - 0.138, 8.01, eastZ], Z(2.824), Y(2.096), (i + 1) % 4, false)
        damp([M.auditorium_face_x - 0.566, 3.549, eastZ], Z(3.028), Y(0.684))
      }
    }
    for (let j = 0; j < 22; j++) {
      const z = -M.planter_y - M.planter_length / 2 + ((j + 0.5) * M.planter_length) / 22
      damp([s * (M.planter_x - M.planter_width / 2 - 0.076), 0.22, z], Z(0.648 * s), Y(0.34))
    }
  }
  for (let i = 0; i < M.entrance_risers; i++) {
    const h = M.entrance_rise * (i + 1),
      z = M.entrance_run * (M.entrance_risers - i)
    for (let j = 0; j < 2; j++)
      box(0, h + 0.003, z - 0.077 - 0.024 * j, M.entrance_half_width * 2, 0.005, 0.013, 0x68645b)
    for (let j = -4; j <= 4; j++)
      solid([j * 1.082, h - 0.079, z + 0.004], X(0.007), Y(0.145), 0x8e816b)
  }
  // Flush trench between the two existing kerbs. Do not move or replace the road.
  const trench = 17.6
  solid([0, 0.005, trench], X(13.27), Z(-0.165), 0x252724)
  for (const s of [-1, 1]) box(0, 0.009, trench + s * 0.078, 13.27, 0.009, 0.016, 0x787365)
  const slats = mobile ? 188 : 282
  for (let i = 0; i < slats; i++) {
    const x = 13.24 * ((i + 0.5) / slats - 0.5)
    const w = i % (slats / 47) === 0 ? 0.022 : 0.011
    solid([x, 0.012, trench], X(w), Z(-0.145), rand() > 0.7 ? 0x7c6654 : 0x706d61)
    for (const s of [-1, 1])
      solid([x + (s * w) / 2, 0.0085, trench], Z(-s * 0.145), Y(0.007), shadow)
  }
  for (let i = 0; i < 8; i++) damp([5.85 + 0.5 * i, 0.9, 3.55], X(0.477), Y(1.08))
  for (const x of [-3.1, 0, 3.1]) pane([x, 4.81, -14.708], X(2.3), Y(1.8), 1, x === 0)
  solid.build()
  board.build()
  damp.build()
  glass[0].build()
  const occupied = glass[1].build()
  // Reuse the per-pane vertex brightness for the transmitted light too.
  occupied.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance*=vColor.rgb*vColor.rgb*1.23;',
    )
  }
  const evening = new T.Group()
  evening.name = 'Evening lamp glow'
  group.add(evening)
  const halo = new T.SpriteMaterial({
    map: glow,
    color: 0xffad57,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.32,
  })
  for (const [x, y, z] of [
    [-5.86, base + 3.244, 0.83],
    [6.127, base + 3.354, 3.017],
    [8.134, 3.504, 24.23],
  ]) {
    const light = new T.Sprite(halo)
    light.position.set(x, y + 0.086, z)
    light.scale.setScalar(2)
    evening.add(light)
    if (z > 20) pool([6.42, 0.011, z], X(4.4), Z(-6), 0xffad62)
    else if (x < 0) pool([-6.69, base + 0.018, 1.53], X(2.1), Z(-3.04), 0xffb771)
    else pool([6.55, 0.017, 4.66], X(2.6), Z(-2.1), 0xffb771)
  }
  evening.add(pool.build())
  const fixtures = new Set(),
    bowls = []
  // The translucent lower bowls share Gold with the elevator in the GLB.
  // Localise the warm glow to the globes, keeping the lift unlit.

  plaza.traverse((o) => {
    if (o.isMesh && o.material.name === 'Lamp') fixtures.add(o.material)
    if (o.isMesh && o.material.name === 'Gold' && o.parent.name.includes('Globe')) {
      o.material = o.material.clone()
      o.material.emissive.setHex(0xff9c25)
      bowls.push(o.material)
    }
  })
  function setDusk(enabled) {
    evening.visible = enabled
    for (const bowl of bowls) bowl.emissiveIntensity = enabled ? 1.38 : 0.06
    occupied.material.emissiveIntensity = enabled ? 1.65 : 0
    for (const m of fixtures) {
      m.emissive.setHex(enabled ? 0xffc689 : 0xffeed2)
      m.emissiveIntensity = enabled ? 4.3 : 0.58
    }
  }
  setDusk(false)
  return { setDusk }
}
