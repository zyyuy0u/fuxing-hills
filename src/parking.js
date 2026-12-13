import * as T from 'three'

// Parked vehicles use metres and face +Z. The roof, doors and curved glass
// share the same belt line so their edges stay aligned on both body styles.
export function parking(k) {
  const { scene } = k
  const dark = 0x16191d,
    rubber = 0x26272a,
    silver = 0xc5c9c9,
    trim = 0x4b4f51,
    nickel = 0x939a9c,
    glass = 0x192931,
    red = 0xa32420,
    white = 0xf4f2e9
  const mix = (a, b, t) => a + (b - a) * t,
    sq = (x) => x * x,
    arch = (t) => 4 * t * (1 - t)
  const paint = new T.MeshPhongMaterial({
    vertexColors: true,
    envMap: scene.background,
    combine: T.MixOperation,
    reflectivity: 0.045,
    shininess: 62,
    specular: 0x474a4d,
  })
  const windows = new T.MeshPhongMaterial({
    vertexColors: true,
    envMap: scene.background,
    combine: T.MixOperation,
    reflectivity: 0.217,
    shininess: 82,
    specular: 0x868a90,
  })
  const matte = new T.MeshLambertMaterial({ vertexColors: true })
  const groups = new Map(
    [
      [paint, '鈑金與輪圈'],
      [windows, '擋風玻璃與車燈'],
      [matte, '輪胎與車架'],
    ].map(([material, name]) => [material, { p: [], uv: [], c: [], ix: [], name }]),
  )
  const col = new T.Color()
  for (const wagon of [true, false]) {
    const X = wagon ? 11.7 : -21,
      Z = -8.55
    const body = wagon ? 0xe3e5e1 : 0x303a46
    const rise = wagon ? 0.081 : 0
    k.block(X, Z, 1.92, 4.422)
    function box(x, y, z, w, h, d, c) {
      k.box(X + x, y, Z + z, w, h, d, c)
    }
    function line(a, b, r, c) {
      k.bar([X + a[0], a[1], Z + a[2]], [X + b[0], b[1], Z + b[2]], r, c)
    }
    // Parametric patches keep normals smooth within a panel and split them at seams.
    function surface(mat, color, cols, rows, fn, reverse = false) {
      const { p, uv, c, ix } = groups.get(mat),
        base = p.length / 3
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = i / cols,
            v = j / rows,
            [x, y, z] = fn(u, v)
          p.push(X + x, y, Z + z)
          uv.push(u, v)
          col.set(typeof color === 'function' ? color(u, v) : color)
          c.push(col.r, col.g, col.b)
          if (i && j) {
            const d = base + j * (cols + 1) + i,
              b = d - cols - 1,
              a = b - 1,
              e = d - 1
            if (reverse) ix.push(a, d, b, a, e, d)
            else ix.push(a, b, d, a, d, e)
          }
        }
    }
    const radius = 0.33,
      axle = 1.325
    function wheel(s, z) {
      const point = (r, x, t) => [s * x, radius + r * Math.cos(t), z + r * Math.sin(t)]
      const rings = [
        [0.638, 0.207, dark],
        [0.642, 0.298, rubber],
        [0.671, 0.323, rubber],
        [0.699, 0.331, rubber],
        [0.825, 0.331, rubber],
        [0.863, 0.318, rubber],
        [0.882, 0.286, rubber],
        [0.879, 0.237, rubber],
        [0.882, 0.222, dark],
        [0.889, 0.219, silver],
        [0.889, 0.202, silver],
        [0.849, 0.186, trim],
        [0.843, 0.001, dark],
      ]
      for (let j = 1; j < rings.length; j++) {
        const [x, r] = rings[j - 1],
          [x1, r1, c] = rings[j]
        surface(
          j > 8 ? paint : matte,
          c,
          28,
          1,
          (u, v) => point(mix(r, r1, v), mix(x, x1, v), u * 2 * Math.PI),
          s < 0,
        )
      }
      function disc(r, x, color) {
        surface(paint, color, 20, 1, (u, v) => point(mix(0.0001, r, v), x, u * 2 * Math.PI), s > 0)
      }
      disc(0.16, 0.854, trim)
      disc(0.128, 0.855, nickel)
      disc(0.083, 0.856, dark)
      disc(0.062, 0.895, nickel)
      disc(0.036, 0.897, trim)
      for (let j = 0; j < 5; j++) {
        const theta = (2 * Math.PI * j) / 5
        for (let t of [-1, 1]) {
          surface(
            paint,
            silver,
            2,
            2,
            (u, v) =>
              point(
                0.05 + v * 0.159,
                0.891 - 0.013 * sq(2 * v - 1) - 0.008 * Math.abs(2 * u - 1),
                theta + t * (0.09 + v * 0.172) + (u - 0.5) * (0.35 - v * 0.206),
              ),
            s > 0,
          )
        }
        box(
          s * 0.898,
          radius + 0.049 * Math.cos(theta),
          z + 0.049 * Math.sin(theta),
          0.007,
          0.013,
          0.013,
          dark,
        )
      }
    }
    box(0, 0.253, 0, 1.386, 0.207, 4.096, dark)
    box(0, 0.478, 0, 1.319, 0.39, 3.915, dark)
    const H = (z) => 0.968 + rise - 0.031 * z - 0.101 * Math.max(0, z - 1) - 0.09 * Math.max(0, -z - 1.4)
    const W = (z) => 0.887 - 0.096 * Math.pow(z / 2.144, 6)
    const top = (z, u) => H(z) - 0.079 * u * u - 0.021 * Math.pow(u, 8)
    const bottom = (z) => {
      const d = Math.abs(Math.abs(z) - axle)
      return d > 0.385 ? 0.199 : radius + Math.sqrt(Math.max(0, 0.145 - sq(d)))
    }
    const flank = (s, z, t) => {
      const y = mix(bottom(z), H(z) - 0.1, t)
      return [s * (W(z) + 0.026 * arch(t) - 0.027 * sq(1 - t)), y, z]
    }
    // Curved hood, shoulder and boot lid.
    surface(
      paint,
      body,
      22,
      36,
      (u, v) => {
        const t = 2 * u - 1,
          z = 4.26 * v - 2.13
        return [W(z) * t, top(z, t), z + Math.sign(z) * 0.096 * (1 - t * t) * Math.pow(z / 2.13, 10)]
      },
      true,
    )
    for (const s of [-1, 1]) {
      for (let t of [-1, 1]) wheel(s, axle * t)
      surface(paint, body, 124, 7, (u, v) => flank(s, mix(-2.13, 2.13, u), v), s > 0)
      // Rocker trim and a subtle fold stamped into the shoulder.
      for (let h of [0.046]) {
        surface(
          paint,
          body,
          40,
          3,
          (u, v) => {
            const z = mix(-2.065, 2.065, u),
              y = H(z) - 0.115 - h + 0.019 * v
            const [x] = flank(s, z, (y - bottom(z)) / (H(z) - 0.1 - bottom(z)))
            return [x + s * 0.009 * arch(v), y, z]
          },
          s > 0,
        )
      }
      box(s * 0.854, 0.194, 0, 0.087, 0.066, 1.895, dark)
      box(s * 0.899, 0.222, 0, 0.027, 0.034, 1.866, nickel)
      for (const t of [-1, 1]) {
        const at = (u, v, r) => {
          const a = (u * 1.16 - 0.08) * Math.PI
          return [s * v, radius + r * Math.sin(a), axle * t + r * Math.cos(a)]
        }
        surface(matte, dark, 32, 1, (u, v) => at(u, mix(0.62, 0.909, v), 0.378), s < 0)
        surface(matte, dark, 32, 1, (u, v) => at(u, 0.635, 0.378 * v), s < 0)
        surface(matte, dark, 32, 1, (u, v) => at(u, 0.879, 0.378 + 0.021 * v), s < 0)
        surface(matte, dark, 32, 1, (u, v) => at(u, mix(0.875, 0.912, v), 0.363), s < 0)
        surface(
          matte,
          wagon ? rubber : trim,
          32,
          1,
          (u, v) => at(u, 0.916 + 0.007 * arch(v), 0.364 + 0.044 * v),
          s < 0,
        )
      }
      // Door gaps follow the compound curvature of the door skins.
      for (let t of [-0.936, -0.214, 0.892]) {
        surface(
          matte,
          trim,
          1,
          10,
          (u, v) => {
            const z = t + 0.008 * u + (t > 0 ? 0.024 : -0.017) * v
            const [x, y] = flank(s, z, v)
            return [x + s * 0.006, y, z]
          },
          s > 0,
        )
      }
      for (const z of [-0.731, -0.026]) {
        const y = H(z) - 0.168
        box(0.902 * s, y, z, 0.025, 0.041, 0.178, trim)
        box(0.915 * s, y + 0.008, z, 0.025, 0.028, 0.161, silver)
      }
      // Running crease of the bonnet.
      surface(
        matte,
        trim,
        1,
        11,
        (u, v) => {
          const z = 1.03 + 1.1 * v,
            t = 0.72 + 0.061 * v + 0.008 * u
          return [s * W(z) * t, top(z, t) + 0.002, z + 0.096 * (1 - t * t) * Math.pow(z / 2.13, 10)]
        },
        s > 0,
      )
    }
    // Fascias are crowned in plan view, with all optical elements on that curve.
    for (let t of [-1, 1]) {
      const end = 2.13 * t,
        w = W(end)
      function face(x, y, d) {
        return [x, y, t * (2.13 + 0.096 * (1 - sq(x / w)) + d)]
      }
      surface(
        paint,
        body,
        24,
        5,
        (u, v) => {
          const r = u * 2 - 1
          const x = (w - 0.027 * sq(1 - v) + 0.026 * arch(v)) * r
          return [
            x,
            mix(0.199, top(end, r), v),
            t * (2.13 + 0.096 * (1 - r * r) - 0.036 * (1 - v) ** 5 * (1 - r * r)),
          ]
        },
        t < 0,
      )
      function band(x, y, width, height, d, c, mat = matte) {
        surface(mat, c, 12, 1, (u, v) => face(x + width * (u - 0.5), y + height * (v - 0.5), d), t < 0)
      }
      for (const s of [-1, 1]) {
        const y = t > 0 ? 0.639 : 0.737
        function sideLamp(u, v, d) {
          const z = t * (2.13 - u * 0.346),
            h = H(z) - 0.1
          const level = mix(y - 0.036 + 0.046 * u, y + 0.041 + 0.007 * u, v * (1 - u * 0.785))
          const [x] = flank(s, z, (level - 0.199) / (h - 0.199))
          return [x + s * d, level, z]
        }
        surface(matte, dark, 7, 1, (u, v) => sideLamp(u, v, 0.007), s * t < 0)
        surface(
          windows,
          t > 0 ? nickel : red,
          7,
          1,
          (u, v) => sideLamp(u * 0.966, 0.094 + v * 0.789, 0.012),
          s * t < 0,
        )
        surface(
          paint,
          t > 0 ? 0xe1b96d : 0xe94028,
          6,
          1,
          (u, v) => sideLamp(u * 0.634, 0.286 + v * 0.31, 0.017),
          s * t < 0,
        )
      }
      surface(
        paint,
        body,
        20,
        4,
        (u, v) => {
          const r = 2 * u - 1
          return face(r * 0.761, 0.234 + v * 0.076, 0.035 * arch(v) + 0.008)
        },
        t < 0,
      )
      band(0, 0.227, 1.49, 0.099, 0.008, dark)
      band(0, 0.235, 1.411, 0.028, 0.016, nickel, paint)
      if (t > 0) {
        surface(matte, dark, 14, 1, (u, v) => face((u - 0.5) * (0.922 - 0.176 * v), 0.284 + 0.212 * v, 0.016))
        surface(matte, dark, 14, 2, (u, v) => face((u - 0.5) * (0.676 + 0.184 * v), 0.527 + 0.141 * v, 0.015))
        for (let j = 0; j < 6; j++) band(0, 0.304 + j * 0.033, 0.854 - j * 0.025, 0.009, 0.022, trim)
        for (let j = 0; j < 3; j++)
          band(0, 0.547 + j * 0.05, 0.695 + j * 0.042, 0.014, 0.021, j === 2 ? silver : trim, paint)
      } else {
        band(0, 0.615, 0.657, 0.196, 0.013, trim)
        band(0, 0.741, 1.18, 0.023, 0.017, silver, paint)
        band(0.492, 0.21, 0.146, 0.064, 0.027, trim)
        band(0.492, 0.211, 0.119, 0.044, 0.03, dark)
      }
      for (let s of [-1, 1]) {
        const lens = (u, v, d) => {
          const x = 0.361 + u * 0.41
          const y = t > 0 ? 0.541 + 0.087 * u + 0.109 * v - 0.036 * u * u : 0.59 + 0.069 * u + 0.139 * v
          return face(s * x, y, d)
        }
        surface(matte, dark, 10, 2, (u, v) => lens(u, v, 0.019), s * t < 0)
        surface(
          windows,
          t > 0 ? nickel : red,
          10,
          3,
          (u, v) => lens(0.036 + u * 0.921, 0.097 + v * 0.786, 0.026),
          s * t < 0,
        )
        surface(
          paint,
          t > 0 ? white : 0xe64b35,
          10,
          1,
          (u, v) => lens(0.046 + u * 0.874, 0.689 + v * 0.188, 0.031),
          s * t < 0,
        )
        surface(
          paint,
          t > 0 ? 0xe6a447 : 0x87312a,
          3,
          1,
          (u, v) => lens(0.808 + u * 0.127, 0.136 + v * 0.51, 0.033),
          s * t < 0,
        )
        for (let j of [0.28, 0.56]) {
          surface(
            matte,
            trim,
            12,
            1,
            (u, v) =>
              lens(
                j + 0.112 * v * Math.cos(u * 2 * Math.PI),
                0.388 + 0.271 * v * Math.sin(u * 2 * Math.PI),
                0.034,
              ),
            s * t > 0,
          )
          surface(
            paint,
            t > 0 ? 0xd3e4ee : 0xf38672,
            10,
            1,
            (u, v) =>
              lens(
                j + 0.083 * v * Math.cos(u * 2 * Math.PI),
                0.388 + 0.206 * v * Math.sin(u * 2 * Math.PI),
                0.038,
              ),
            s * t > 0,
          )
        }
        if (t > 0) {
          band(s * 0.615, 0.381, 0.227, 0.134, 0.023, dark)
          band(s * 0.616, 0.359, 0.184, 0.022, 0.027, silver, paint)
          band(s * 0.616, 0.393, 0.122, 0.023, 0.029, trim)
        } else band(s * 0.601, 0.328, 0.21, 0.04, 0.023, red)
      }
      band(0, t > 0 ? 0.478 : 0.606, 0.411, 0.149, 0.036, dark)
      band(0, t > 0 ? 0.478 : 0.606, 0.383, 0.125, 0.041, 0xd0d1c9, paint)
    }
    // The rear screen is steeper on the white estate.
    const front = 1.115,
      rear = wagon ? -1.918 : -1.705,
      roofA = 0.318,
      roofB = wagon ? -1.553 : -0.903
    const roofY = 1.493 + 1.33 * rise
    function cabin(s, u, v) {
      const z = mix(mix(rear, front, u), mix(roofB, roofA, u), v)
      const x = mix(0.811, 0.645, v) + 0.036 * arch(v)
      return [s * x, mix(H(z) - 0.061, roofY - 0.061, v) + 0.027 * arch(u) * v, z]
    }
    for (let s of [-1, 1]) {
      surface(paint, body, 18, 7, (u, v) => cabin(s, u, v), s > 0)
      function side(color, u0, u1, v0, v1, d, mat = matte) {
        surface(
          mat,
          color,
          10,
          4,
          (u, v) => {
            const h = mix(v0, v1, v)
            const [x, y, z] = cabin(s, mix(u0, u1, u), h)
            return [x + s * d, y, z]
          },
          s > 0,
        )
      }
      side(dark, 0.063, 0.971, 0.058, 0.952, 0.009)
      side(glass, 0.079, 0.259, 0.105, 0.909, 0.014, windows)
      side(glass, 0.273, 0.544, 0.105, 0.909, 0.014, windows)
      side(glass, 0.592, 0.948, 0.105, 0.909, 0.014, windows)
      side(silver, 0.053, 0.97, 0.044, 0.071, 0.016, paint)
      line([s * 0.799, H(0.851) + 0.023, 0.851], [s * 0.974, 1.004 + rise, 0.804], 0.039, dark)
      k.oval(X + s * 0.971, 1.056 + rise, Z + 0.798, 0.134, 0.069, 0.092, body)
      k.oval(X + s * 0.971, 1.043 + rise, Z + 0.741, 0.122, 0.049, 0.045, trim)
      box(s * 0.986, 1.043 + rise, 0.883, 0.134, 0.011, 0.014, white)
    }
    surface(
      paint,
      body,
      14,
      10,
      (u, v) => [
        (u * 2 - 1) * 0.645,
        roofY - 0.061 + 0.027 * arch(v) + 0.059 * arch(u),
        mix(roofB, roofA, v),
      ],
      true,
    )
    for (let t of [-1, 1]) {
      const end = t > 0 ? 1 : 0
      function screen(u, v, d) {
        const [x, y, z] = cabin(1, end, v)
        return [
          x * (2 * u - 1),
          y + (0.065 - 0.006 * v) * arch(u) + d * 0.67,
          z + t * (0.046 * arch(u) * (1 - v) + d),
        ]
      }
      surface(paint, body, 17, 7, (u, v) => screen(u, v, 0), t < 0)
      surface(matte, dark, 16, 7, (u, v) => screen(0.019 + 0.962 * u, 0.021 + 0.966 * v, 0.008), t < 0)
      surface(windows, glass, 16, 7, (u, v) => screen(0.049 + 0.902 * u, 0.071 + 0.862 * v, 0.015), t < 0)
      if (t > 0)
        for (let x of [0.129, 0.532])
          line(screen(x, 0.081, 0.031), screen(x + 0.352, 0.154, 0.029), 0.011, dark)
      else
        for (let i = 0; i < 6; i++)
          surface(
            matte,
            trim,
            10,
            1,
            (u, v) => screen(0.063 + 0.874 * u, 0.178 + i * 0.127 + v * 0.004, 0.019),
            true,
          )
    }
    if (wagon)
      for (let s of [-1, 1]) {
        line([s * 0.543, roofY + 0.031, -1.429], [s * 0.543, roofY + 0.031, 0.154], 0.022, nickel)
        for (let z of [-1.356, -0.447, 0.085]) box(s * 0.543, roofY - 0.023, z, 0.047, 0.119, 0.113, dark)
      }
  }
  for (const [material, { p, c, uv, ix, name }] of groups) {
    const g = new T.BufferGeometry()
    for (const [key, data, size] of [
      ['position', p, 3],
      ['uv', uv, 2],
      ['color', c, 3],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, size))
    g.setIndex(ix)
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, material)
    mesh.name = name
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}
