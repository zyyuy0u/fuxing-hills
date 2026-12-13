import * as THREE from 'three'

// All moving parts are joint-local. Bake each joint's pieces into one
// vertex-coloured mesh, preserving smooth normals across the fabric folds.
const PI = Math.PI,
  tau = PI * 2,
  V = THREE.Vector3
const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
const enamel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.29, metalness: 0.12 })
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.33 })
function joint(parent, x = 0, y = 0, z = 0) {
  const j = new THREE.Bone()
  j.position.set(x, y, z)
  parent.add(j)
  return j
}
function kit(simple = false) {
  const groups = new Map()
  function add(part, geometry, tint, x = 0, y = 0, z = 0, rot = null, material = cloth) {
    if (rot)
      geometry.applyQuaternion(
        rot.isQuaternion ? rot : new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      )
    geometry.translate(x, y, z)
    const { position, normal } = geometry.attributes,
      color = new THREE.Color(tint)
    if (!groups.has(part)) groups.set(part, new Map())
    const batch = groups.get(part)
    if (!batch.has(material)) batch.set(material, { p: [], n: [], c: [], i: [] })
    const { p, n, c, i } = batch.get(material),
      offset = p.length / 3
    p.push(...position.array)
    n.push(...normal.array)
    for (let a = 0; a < position.count; a++) c.push(color.r, color.g, color.b)
    if (geometry.index) for (const b of geometry.index.array) i.push(offset + b)
    else for (let a = 0; a < position.count; a++) i.push(offset + a)
    geometry.dispose()
  }
  function orb(part, color, x, y, z, rx, ry, rz, rot, mat, seg = simple ? 7 : 12) {
    add(
      part,
      new THREE.SphereGeometry(1, seg, Math.max(4, (seg * 0.65) | 0)).scale(rx, ry, rz),
      color,
      x,
      y,
      z,
      rot,
      mat,
    )
  }
  function rect(part, color, x, y, z, w, h, d, rot, mat) {
    add(part, new THREE.BoxGeometry(w, h, d), color, x, y, z, rot, mat)
  }
  function rod(part, color, start, end, r, r2 = r, mat = cloth, segs = 8) {
    const a = new V(...start),
      b = new V(...end),
      axis = b.clone().sub(a),
      mid = a.add(b).multiplyScalar(0.5)
    add(
      part,
      new THREE.CylinderGeometry(r2, r, axis.length(), segs),
      color,
      ...mid.toArray(),
      new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), axis.normalize()),
      mat,
    )
  }
  function tube(part, color, points, r, mat = cloth, steps = points.length * 2) {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new V(...p)))
    add(part, new THREE.TubeGeometry(path, steps, r, simple ? 4 : 6), color, 0, 0, 0, null, mat)
  }
  // Rows are [height,half-width,half-depth,front/back offset,side offset].
  function form(part, color, rows, exponent = 0.8, segments = simple ? 8 : 18, mat = cloth, ripple = 0) {
    const geo = new THREE.BufferGeometry(),
      positions = [],
      indices = []
    const power = (x) => Math.sign(x) * Math.pow(Math.abs(x), exponent)
    for (let k = 0; k < rows.length; k++) {
      const [y, rx, rz, z = 0, x = 0] = rows[k]
      for (let a = 0; a < segments; a++) {
        const angle = (tau * a) / segments,
          i = k * segments + a,
          j = k * segments + ((a + 1) % segments)
        const noise = ripple * Math.sin(3 * angle + k * 1.3)
        positions.push(
          x + power(Math.cos(angle)) * (rx + noise),
          y + noise * 1.4,
          z + power(Math.sin(angle)) * (rz + noise),
        )
        if (k > 0) indices.push(i - segments, i, j, j, j - segments, i - segments)
      }
    }
    // Duplicate cap edges so the end faces don't pinch the wall normals.
    const base = rows.length * segments,
      bottom = base,
      top = base + segments
    positions.push(...positions.slice(0, 3 * segments), ...positions.slice(-3 * segments))
    for (let j = 2; j < segments; j++)
      indices.push(bottom, bottom + j - 1, bottom + j, top, top + j, top + j - 1)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    add(part, geo, color, 0, 0, 0, null, mat)
  }
  function finish(root) {
    if (simple) {
      // Single rigid-weight skinned mesh for each background walker.
      // Bind pose joint transforms are translations only.
      const bones = [...groups.keys()],
        skin = [],
        weights = [],
        dst = { p: [], n: [], c: [], i: [] }
      root.updateMatrixWorld(true)
      bones.forEach((joint, index) => {
        const { p, n, c, i } = groups.get(joint).get(cloth)
        const base = dst.p.length / 3,
          pos = new V().setFromMatrixPosition(joint.matrixWorld)
        for (let a = 0; a < p.length; a += 3) {
          dst.p.push(p[a] + pos.x, p[a + 1] + pos.y, p[a + 2] + pos.z)
          skin.push(index, 0, 0, 0)
          weights.push(1, 0, 0, 0)
        }
        dst.n.push(...n)
        dst.c.push(...c)
        for (const k of i) dst.i.push(base + k)
      })
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(dst.p, 3))
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(dst.n, 3))
      geo.setAttribute('color', new THREE.Float32BufferAttribute(dst.c, 3))
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skin, 4))
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4))
      geo.setIndex(dst.i)
      const mesh = new THREE.SkinnedMesh(geo, cloth)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.bind(new THREE.Skeleton(bones))
      mesh.boundingSphere = new THREE.Sphere(new V(0, 1, 0), 1.35)
      root.add(mesh)
      groups.clear()
      return
    }
    for (const [part, batches] of groups)
      for (const [mat, { p, n, c, i }] of batches) {
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
        geometry.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
        geometry.setIndex(i)
        const mesh = new THREE.Mesh(geometry, mat)
        mesh.castShadow = mesh.receiveShadow = true
        part.add(mesh)
      }
    groups.clear()
  }
  return { add, orb, rect, rod, tube, form, finish }
}
export function actor(variant = 0) {
  const simple = !!variant
  const { orb, rect, rod, tube, form, finish } = kit(simple)
  const root = new THREE.Group(),
    hip = joint(root),
    chest = joint(hip, 0, 0.025, 0)
  const head = joint(chest, 0, 0.567, -0.018),
    limbs = []
  const skin = variant === 4 ? 0xb97b57 : 0xde9e79,
    chin = 0xd08d6c
  const hair = variant === 2 ? 0x372320 : 0x181820,
    pants = variant === 3 ? 0x625640 : 0x273249
  const shirt = [0xfafaf9, 0xe8eef4, 0xd2e3f0, 0x35425a, 0xeeeeec, 0xfbefe5][variant % 6]
  const seam = 0xc9d0dd,
    navy = 0x142039,
    black = 0x101523,
    blue = 0x273a5c,
    trim = 0x55647a,
    yellow = 0xffb32c
  const bag = [0x1d2f4f, 0x4a5a74, 0x704733, 0x393634, 0x263032, 0x7b5568][variant % 6]
  const white = 0xf4f4ef,
    shoe = variant % 2 ? 0x2d3346 : 0xe5e5e3
  orb(hip, pants, 0, 0.012, 0.008, 0.169, 0.111, 0.114)
  form(
    chest,
    shirt,
    [
      [-0.044, 0.182, 0.124, 0.004],
      [-0.028, 0.188, 0.127, 0.006],
      [0.012, 0.182, 0.119],
      [0.039, 0.179, 0.12],
      [0.054, 0.165, 0.11],
      [0.073, 0.177, 0.115],
      [0.137, 0.156, 0.102],
      [0.248, 0.164, 0.109, -0.004],
      [0.342, 0.188, 0.124, -0.008],
      [0.424, 0.198, 0.117],
      [0.484, 0.195, 0.098],
      [0.51, 0.152, 0.085],
      [0.54, 0.062, 0.06],
    ],
    0.78,
    simple ? 9 : 28,
    cloth,
    0.003,
  )
  rod(chest, skin, [0, 0.496, 0], [0, 0.636, -0.029], 0.069, 0.061)
  form(chest, shirt, [
    [0.501, 0.102, 0.089, -0.006],
    [0.523, 0.099, 0.085, -0.007],
    [0.567, 0.077, 0.07, -0.008],
  ])
  if (!simple) {
    const placket = [
      [0.02, 0.12],
      [0.08, 0.117],
      [0.136, 0.106],
      [0.246, 0.116],
      [0.343, 0.134],
      [0.424, 0.12],
      [0.484, 0.102],
    ]
    form(
      chest,
      seam,
      placket.map(([y, z]) => [y, 0.011, 0.007, -z + 0.002]),
      0.46,
      8,
    )
    form(
      chest,
      shirt,
      placket.map(([y, z]) => [y, 0.009, 0.008, -z + 0.001]),
      0.46,
      8,
    )
    for (const [y, z] of placket.slice(1, -1)) orb(chest, 0xa4adbb, 0, y, -z - 0.009, 0.005, 0.005, 0.004)
    for (const d of [-1, 1]) {
      rect(chest, shirt, d * 0.046, 0.486, -0.095, 0.057, 0.086, 0.017, [0.4, d * -0.3, d * -0.62])
    }
    rect(chest, seam, 0.082, 0.307, -0.122, 0.09, 0.082, 0.005, [0, -0.18, 0])
    rect(chest, shirt, 0.082, 0.31, -0.125, 0.086, 0.077, 0.005, [0, -0.18, 0])
    for (let j = 0; j < 3; j++) rect(chest, 0x26476a, 0.057 + j * 0.022, 0.373, -0.128, 0.016, 0.013, 0.004)
  }
  // Sculpted chin, ears, jaw, brows and short tapered fringe.
  form(head, skin, [
    [0.006, 0.023, 0.04, -0.038],
    [0.021, 0.055, 0.07, -0.025],
    [0.07, 0.079, 0.093, -0.008],
    [0.122, 0.086, 0.098],
    [0.18, 0.077, 0.089],
    [0.214, 0.04, 0.052],
  ])
  for (const d of [-1, 1]) {
    orb(head, skin, d * 0.085, 0.089, 0.005, 0.017, 0.032, 0.021, [-0.15, 0, 0])
    if (simple) {
      orb(head, 0x2c201e, d * 0.036, 0.099, -0.092, 0.011, 0.006, 0.005)
      orb(head, hair, d * 0.036, 0.113, -0.092, 0.022, 0.004, 0.005, [0, -d * 0.29, d * 0.07])
    } else {
      orb(head, chin, d * 0.096, 0.09, 0.003, 0.007, 0.022, 0.013)
      orb(head, 0xebe2d7, d * 0.036, 0.1, -0.091, 0.017, 0.006, 0.004, [0, -d * 0.34, 0])
      orb(head, 0x201914, d * 0.036, 0.101, -0.096, 0.007, 0.006, 0.004)
      orb(head, hair, d * 0.036, 0.116, -0.094, 0.023, 0.0045, 0.005, [0, -d * 0.29, d * 0.07])
    }
  }
  orb(head, 0xbf7358, 0, 0.04, -0.095, 0.022, 0.0035, 0.004)
  orb(head, skin, 0, 0.08, -0.098, 0.011, 0.021, 0.013, [-0.31, 0, 0])
  orb(
    head,
    hair,
    0,
    simple ? 0.179 : 0.163,
    0.006,
    0.099,
    simple ? 0.08 : 0.094,
    0.119,
    null,
    cloth,
    simple ? 11 : 20,
  )
  orb(head, hair, 0, 0.119, 0.056, 0.091, 0.084, 0.065)
  if (variant === 2 || variant === 5) {
    orb(head, hair, 0, 0.018, 0.125, 0.055, 0.155, 0.053, [-0.21, 0, 0])
    orb(head, navy, 0, 0.111, 0.114, 0.048, 0.021, 0.048)
  }
  if (!simple) {
    // Short textured layers follow the shape of the skull.
    for (let i = 0; i < 39; i++) {
      const a = i * 2.39996,
        bx = Math.sin(a),
        bz = Math.cos(a)
      const y = 0.141 - 0.033 * bz + 0.009 * Math.sin(8 * a)
      const c = [0x201e25, 0x17161d, 0x26252c, 0x1b1a20][i % 4]
      orb(
        head,
        c,
        bx * 0.081,
        y + 0.007,
        0.011 + bz * 0.1,
        0.018,
        0.057 + 0.008 * bx,
        0.016,
        [-0.25 * bz, a, 0.2 + bx * 0.12],
        cloth,
        8,
      )
      const u = 0.174 + 0.013 * bz + 0.008 * Math.sin(i)
      orb(
        head,
        c,
        bx * 0.084,
        u,
        0.01 + bz * 0.102,
        0.027,
        0.055,
        0.02,
        [0.33 * bz, a, -0.27 - 0.31 * bx],
        cloth,
        8,
      )
      if (i % 2)
        orb(
          head,
          c,
          bx * 0.044,
          0.226 + 0.007 * Math.cos(i),
          0.003 + bz * 0.062,
          0.031,
          0.024,
          0.053,
          [0.41 * bz, a, 0.32 * bx],
          cloth,
          8,
        )
    }
    orb(head, 0x1d1c21, -0.024, 0.175, -0.093, 0.066, 0.036, 0.029, [0.32, 0, -0.32])
  }
  const helmet = joint(head)
  if (!simple) {
    const cap = kit()
    cap.form(
      helmet,
      navy,
      [
        [0.119, 0.119, 0.129, 0.018],
        [0.143, 0.127, 0.153, 0.009],
        [0.181, 0.124, 0.151, 0.009],
        [0.229, 0.113, 0.137, 0.009],
        [0.266, 0.089, 0.114, 0.01],
        [0.29, 0.06, 0.076, 0.01],
        [0.303, 0.018, 0.022, 0.01],
      ],
      0.89,
      26,
      enamel,
    )
    cap.orb(helmet, navy, 0, 0.101, 0.087, 0.111, 0.084, 0.077, null, enamel, 20)
    cap.orb(helmet, black, 0, 0.154, -0.127, 0.12, 0.018, 0.062, [0.125, 0, 0], enamel, 18)
    cap.tube(
      helmet,
      yellow,
      [
        [0, 0.139, -0.141],
        [0, 0.25, -0.12],
        [0, 0.295, -0.06],
        [0, 0.3, 0.05],
        [0, 0.25, 0.138],
        [0, 0.178, 0.16],
        [0, 0.086, 0.164],
        [0, 0.032, 0.138],
      ],
      0.011,
      enamel,
      24,
    )
    for (const d of [-1, 1]) {
      cap.orb(helmet, navy, d * 0.087, 0.092, 0.025, 0.042, 0.078, 0.082, [0.18, 0, 0], enamel, 18)
      cap.orb(helmet, trim, d * 0.128, 0.128, -0.015, 0.006, 0.019, 0.019, null, metal)
      cap.rod(helmet, black, [d * 0.105, 0.071, -0.015], [d * 0.044, 0.008, -0.04], 0.009)
      cap.tube(
        helmet,
        white,
        [
          [d * 0.026, 0.14, -0.14],
          [d * 0.026, 0.25, -0.118],
          [d * 0.026, 0.292, -0.06],
          [d * 0.026, 0.298, 0.05],
          [d * 0.026, 0.25, 0.134],
          [d * 0.026, 0.174, 0.158],
          [d * 0.026, 0.082, 0.162],
          [d * 0.026, 0.038, 0.139],
        ],
        0.004,
        enamel,
        24,
      )
    }
    cap.finish()
  }
  // Back panel, two zipper runs, expandable front pocket and edging.
  form(
    chest,
    black,
    [
      [0.015, 0.104, 0.043, 0.121],
      [0.033, 0.151, 0.066, 0.133],
      [0.345, 0.147, 0.057, 0.132],
      [0.402, 0.116, 0.052, 0.146],
      [0.43, 0.052, 0.028, 0.142],
    ],
    0.48,
  )
  form(
    chest,
    bag,
    [
      [0.014, 0.116, 0.049, 0.194],
      [0.03, 0.147, 0.077, 0.195],
      [0.068, 0.154, 0.083, 0.195],
      [0.29, 0.151, 0.084, 0.192],
      [0.355, 0.144, 0.076, 0.192],
      [0.408, 0.119, 0.063, 0.184],
      [0.439, 0.074, 0.046, 0.171],
      [0.446, 0.035, 0.026, 0.169],
    ],
    0.52,
  )
  form(
    chest,
    navy,
    [
      [0.032, 0.101, 0.03, 0.266],
      [0.053, 0.126, 0.048, 0.264],
      [0.164, 0.123, 0.049, 0.264],
      [0.197, 0.103, 0.036, 0.263],
      [0.205, 0.073, 0.022, 0.264],
    ],
    0.5,
  )
  if (!simple) {
    form(
      chest,
      blue,
      [
        [0.041, 0.102, 0.029, 0.282],
        [0.059, 0.123, 0.038, 0.282],
        [0.158, 0.123, 0.038, 0.282],
        [0.189, 0.102, 0.029, 0.281],
        [0.198, 0.071, 0.021, 0.28],
      ],
      0.52,
    )
    tube(
      chest,
      black,
      [
        [-0.058, 0.41, 0.143],
        [-0.045, 0.476, 0.134],
        [0.04, 0.476, 0.134],
        [0.056, 0.408, 0.143],
      ],
      0.01,
    )
    for (const [z, c] of [
      [0.18, black],
      [0.237, navy],
    ]) {
      tube(
        chest,
        c,
        [
          [-0.151, 0.089, z],
          [-0.15, 0.315, z],
          [-0.117, 0.402, z - 0.012],
          [-0.048, 0.443, z - 0.028],
          [0.061, 0.44, z - 0.028],
          [0.125, 0.395, z - 0.012],
          [0.15, 0.314, z],
          [0.15, 0.088, z],
        ],
        0.005,
      )
    }
    rect(chest, black, 0, 0.148, 0.322, 0.218, 0.009, 0.004)
    rect(chest, trim, 0, 0.143, 0.323, 0.214, 0.002, 0.002)
    rect(chest, 0xc8995b, 0, 0.299, 0.274, 0.058, 0.052, 0.006, [0.05, 0, 0.785])
    for (const d of [-1, 1]) rect(chest, black, d * 0.009, 0.299, 0.279, 0.004, 0.024, 0.004, [0, 0, -0.08])
    rect(chest, black, -0.062, 0.093, 0.322, 0.051, 0.024, 0.004)
    for (let j = 0; j < 3; j++) rect(chest, white, -0.074 + j * 0.012, 0.093, 0.325, 0.006, 0.01, 0.002)
    for (const [x, y, z] of [
      [0.091, 0.149, 0.33],
      [0.141, 0.36, 0.24],
      [-0.145, 0.35, 0.188],
    ]) {
      rect(chest, 0xa5adbc, x, y, z, 0.012, 0.023, 0.009, [0.1, 0, 0.22])
      tube(
        chest,
        yellow,
        [
          [x, y - 0.007, z],
          [x + 0.013, y - 0.051, z + 0.001],
          [x - 0.002, y - 0.015, z + 0.003],
        ],
        0.0035,
      )
    }
    // Double insulated bottle in side pocket.
    rod(chest, 0x7e9caa, [-0.149, 0.164, 0.208], [-0.149, 0.243, 0.202], 0.032, 0.031)
    rod(chest, black, [-0.149, 0.24, 0.202], [-0.149, 0.265, 0.202], 0.032)
  }
  for (const d of [-1, 1]) {
    tube(
      chest,
      bag,
      [
        [d * 0.127, 0.155, 0.127],
        [d * 0.173, 0.205, 0.014],
        [d * 0.147, 0.322, -0.087],
        [d * 0.129, 0.476, -0.076],
        [d * 0.121, 0.52, -0.007],
        [d * 0.118, 0.496, 0.078],
        [d * 0.104, 0.388, 0.143],
      ],
      0.025,
    )
    if (!simple) {
      rect(chest, black, d * 0.153, 0.295, -0.099, 0.045, 0.039, 0.024, [-0.25, 0, d * 0.12])
      orb(chest, blue, d * 0.146, 0.109, 0.191, 0.045, 0.089, 0.071)
      rect(chest, black, d * 0.16, 0.167, 0.194, 0.049, 0.015, 0.11)
      rect(chest, trim, d * 0.17, 0.05, 0.164, 0.019, 0.171, 0.008, [-0.19, 0, d * 0.067])
      rect(chest, black, d * 0.17, 0.066, 0.161, 0.021, 0.17, 0.008, [-0.19, 0, d * 0.067])
    }
    const arm = joint(chest, d * 0.195, 0.439, 0),
      elbow = joint(arm, 0, -0.308, 0)
    const leg = joint(hip, d * 0.089, 0, 0),
      knee = joint(leg, 0, -0.422, 0),
      foot = joint(knee, 0, -0.414, 0)
    limbs.push({ arm, elbow, leg, knee, foot, d })
    form(
      arm,
      skin,
      [
        [-0.306, 0.039, 0.04],
        [-0.281, 0.043, 0.044],
        [-0.211, 0.05, 0.053],
        [-0.165, 0.051, 0.055],
      ],
      0.96,
    )
    orb(arm, skin, 0, -0.307, 0, 0.04, 0.04, 0.042, null, cloth, simple ? 8 : 16)
    form(
      arm,
      shirt,
      [
        [-0.195, 0.069, 0.073],
        [-0.181, 0.069, 0.074],
        [-0.15, 0.064, 0.074],
        [-0.102, 0.067, 0.076],
        [-0.028, 0.067, 0.083],
        [0.026, 0.059, 0.069],
        [0.055, 0.031, 0.04, 0, -d * 0.017],
      ],
      0.93,
      12,
      cloth,
      0.0025,
    )
    if (!simple) {
      rod(arm, seam, [0, -0.192, 0], [0, -0.189, 0], 0.071, 0.071)
      rect(arm, 0x255582, d * 0.066, -0.105, 0, 0.005, 0.039, 0.05)
      rect(arm, white, d * 0.069, -0.105, 0, 0.004, 0.023, 0.009)
      rect(arm, white, d * 0.069, -0.105, 0, 0.004, 0.009, 0.034)
    }
    form(
      elbow,
      skin,
      [
        [-0.272, 0.027, 0.032],
        [-0.226, 0.029, 0.035],
        [-0.094, 0.043, 0.046],
        [-0.051, 0.044, 0.046],
        [-0.023, 0.042, 0.044],
        [0, 0.039, 0.04],
      ],
      0.92,
    )
    orb(elbow, skin, 0, -0.296, 0, 0.028, 0.052, 0.041, [-0.12, 0, 0])
    if (simple) orb(elbow, skin, 0, -0.326, 0, 0.026, 0.059, 0.038)
    else
      for (let k = 0; k < 4; k++) {
        const z = (k - 1.5) * 0.018
        const length = [0.022, 0.034, 0.037, 0.032][k]
        orb(
          elbow,
          skin,
          -d * 0.006,
          -0.348 + (0.034 - length) * 0.9,
          z,
          0.014,
          length,
          0.011,
          [-0.09, 0, -d * 0.15],
          cloth,
          9,
        )
      }
    orb(elbow, skin, -d * 0.016, -0.293, -0.033, 0.016, 0.038, 0.017, [0.4, 0, 0])
    if (!simple && d === -1) {
      rod(elbow, black, [0, -0.249, 0], [0, -0.222, 0], 0.037)
      orb(elbow, 0x4c5a6b, d * 0.034, -0.234, 0, 0.009, 0.022, 0.022)
    }
    form(
      leg,
      pants,
      [
        [-0.452, 0.063, 0.073],
        [-0.408, 0.065, 0.073],
        [-0.368, 0.073, 0.08],
        [-0.343, 0.066, 0.079],
        [-0.26, 0.078, 0.085],
        [-0.099, 0.086, 0.103],
        [-0.041, 0.084, 0.101],
        [0.001, 0.075, 0.101],
        [0.049, 0.062, 0.09],
      ],
      0.8,
      simple ? 8 : 16,
      cloth,
      0.003,
    )
    form(
      knee,
      pants,
      [
        [-0.38, 0.055, 0.065],
        [-0.365, 0.06, 0.064],
        [-0.338, 0.054, 0.058],
        [-0.304, 0.06, 0.065],
        [-0.264, 0.054, 0.061],
        [-0.166, 0.063, 0.073, 0.009],
        [-0.094, 0.064, 0.07, 0.01],
        [-0.055, 0.062, 0.066],
        [0.006, 0.066, 0.073],
        [0.031, 0.055, 0.061],
      ],
      0.79,
      simple ? 8 : 16,
      cloth,
      0.003,
    )
    if (!simple) {
      tube(
        leg,
        0x212b3d,
        [
          [d * 0.086, -0.04, 0],
          [d * 0.083, -0.18, 0],
          [d * 0.067, -0.403, 0],
        ],
        0.003,
      )
      tube(
        knee,
        0x212b3d,
        [
          [d * 0.064, 0, 0],
          [d * 0.059, -0.22, 0],
          [d * 0.053, -0.38, 0],
        ],
        0.003,
      )
    }
    form(
      foot,
      white,
      [
        [-0.083, 0.043, 0.119, -0.052],
        [-0.078, 0.055, 0.131, -0.052],
        [-0.052, 0.056, 0.134, -0.052],
      ],
      0.65,
    )
    form(
      foot,
      shoe,
      [
        [-0.052, 0.054, 0.131, -0.052],
        [-0.029, 0.054, 0.125, -0.052],
        [-0.006, 0.053, 0.105, -0.033],
        [0.043, 0.048, 0.068],
        [0.067, 0.045, 0.059],
      ],
      0.68,
    )
    rect(foot, navy, 0, 0.009, 0.07, 0.064, 0.031, 0.008, [0.13, 0, 0])
    if (!simple) {
      for (let j = 0; j < 3; j++)
        rect(foot, white, 0, 0.028 - j * 0.012, -0.092 - j * 0.014, 0.067, 0.008, 0.012, [-0.7, 0, 0])
      rect(foot, blue, d * 0.051, -0.015, -0.037, 0.006, 0.018, 0.085, [0.46, 0, 0])
    }
  }
  finish(root)
  const phase = variant * 1.77
  let step = phase % 1,
    last = 0,
    blend = 0
  function update(t, speed = 0, riding = false) {
    const dt = Math.min(0.09, Math.max(0, t - last)),
      v = Math.abs(speed)
    last = t
    const run = THREE.MathUtils.smoothstep(v, 2.4, 5)
    blend = THREE.MathUtils.damp(blend, Math.min(1, v * 1.3), 18, dt)
    // Relative ankle velocity cancels travel during the planted phase.
    // Shorten ground contact at a run, keeping the stride within reach.
    const contact = 0.55 - 0.21 * run,
      span = 0.303 + 0.102 * run
    step = (step + dt * Math.min(2.66, (v * contact) / (2 * span))) % 1
    const swing = Math.cos(tau * step) * blend,
      stride = Math.sin(tau * step) * blend,
      breath = Math.sin(t * 2.3 + phase)
    const walkY = 0.9 - 0.052 * Math.sin(tau * (step - contact * 0.5)) ** 2
    const runY = 0.837 + 0.112 * Math.sin(tau * (step - contact * 0.5)) ** 2
    const y = 0.917 + blend * (walkY * (1 - run) + runY * run - 0.917)
    helmet.visible = riding
    hip.position.set(0.016 * stride, riding ? 0.862 : y, riding ? 0.129 : 0)
    hip.rotation.y = riding ? 0 : swing * 0.075
    chest.rotation.set(
      riding ? -0.145 : -0.035 - run * 0.174 + breath * 0.009,
      riding ? 0 : -0.181 * swing,
      riding ? 0 : -0.038 * stride,
    )
    head.rotation.set(
      0.04 + run * 0.13 + breath * 0.021,
      riding ? 0 : Math.sin(t * 0.72 + phase) * 0.072 + swing * 0.056,
      0,
    )
    for (const { arm, elbow, leg, knee, foot, d } of limbs) {
      if (riding) {
        leg.rotation.set(1.43, 0, d * 0.161)
        knee.rotation.x = -1.61
        foot.rotation.x = 0.18
        arm.rotation.set(0.513, 0, d * 0.184)
        elbow.rotation.set(1.221, 0, 0)
        continue
      }
      const p = (step + (d > 0 ? 0 : 0.5)) % 1,
        q = Math.max(0, (p - contact) / (1 - contact))
      const rise = Math.sin(PI * q) * blend
      const x = span * blend * (q > 0 ? -Math.cos(PI * q) : 1 - (2 * p) / contact) - rise * run * 0.165
      const drop = y - 0.083 - rise * (0.092 + run * 0.227) * (1 + 0.46 * Math.cos(PI * q))
      // Two-link inverse kinematics for 42.2 cm thighs and 41.4 cm shins.
      const L = Math.min(0.83595, Math.hypot(x, drop))
      const beta = Math.acos((L * L - 0.422 ** 2 - 0.414 ** 2) / (2 * 0.422 * 0.414))
      leg.rotation.set(Math.atan2(x, drop) + Math.asin((0.414 * Math.sin(beta)) / L), 0, d * 0.015)
      knee.rotation.x = -beta
      foot.rotation.x = beta - leg.rotation.x - rise * (0.417 + 0.811 * run)
      arm.rotation.set(
        -0.125 - d * swing * (0.37 + 0.31 * run) - run * 0.223,
        0,
        d * (0.154 + 0.045 * blend),
      )
      elbow.rotation.set(0.265 + 0.145 * blend + run * 0.99, 0, -d * 0.169)
    }
  }
  update(0)
  return { root, update }
}

export function scooter() {
  const { add, orb, form, tube, rod, rect, finish } = kit()
  const root = new THREE.Group(),
    frame = joint(root),
    wheels = []
  const paint = 0xfdb01e,
    shade = 0xc57a1c,
    chrome = 0xd0d6d9,
    gunmetal = 0x555961,
    black = 0x1b2029
  const rubber = 0x191a20,
    vinyl = 0x402622,
    light = 0xfff7d9,
    amber = 0xfd7926,
    crimson = 0xea2a31
  const torus = (part, col, pos, r, t, mat, rot = [0, PI / 2, 0]) =>
    add(part, new THREE.TorusGeometry(r, t, 10, 40), col, ...pos, rot, mat)
  for (const side of [-1, 1]) {
    const z = side * 0.594,
      wheel = joint(frame, 0, 0.25, z)
    wheels.push(wheel)
    torus(wheel, rubber, [0, 0, 0], 0.19, 0.06, cloth)
    for (const d of [-1, 1]) {
      torus(wheel, 0x39383a, [d * 0.056, 0, 0], 0.185, 0.004, cloth)
      torus(wheel, chrome, [d * 0.044, 0, 0], 0.14, 0.012, metal)
      torus(wheel, gunmetal, [d * 0.038, 0, 0], 0.118, 0.013, metal)
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5
        rod(
          wheel,
          chrome,
          [d * 0.04, 0.042 * Math.sin(a), 0.042 * Math.cos(a)],
          [d * 0.032, 0.123 * Math.sin(a + 0.26), 0.123 * Math.cos(a + 0.26)],
          0.014,
          0.018,
          metal,
          6,
        )
      }
    }
    rod(wheel, gunmetal, [-0.056, 0, 0], [0.056, 0, 0], 0.05, 0.05, metal, 20)
    rod(wheel, chrome, [-0.078, 0, 0], [0.078, 0, 0], 0.026, 0.026, metal, 16)
    rod(wheel, gunmetal, [-0.082, 0, 0], [0.082, 0, 0], 0.013, 0.013, metal)
  }
  for (const d of [-1, 1]) {
    rod(frame, gunmetal, [0.084 * d, 0.246, -0.594], [0.084 * d, 0.519, -0.532], 0.028, 0.026, metal)
    rod(frame, chrome, [0.084 * d, 0.513, -0.532], [0.051 * d, 0.76, -0.478], 0.018, 0.018, metal)
    rod(frame, black, [0.097 * d, 0.25, 0.594], [0.11 * d, 0.291, 0.101], 0.045, 0.058)
    rod(frame, gunmetal, [0.101 * d, 0.258, 0.546], [0.135 * d, 0.527, 0.465], 0.028, 0.026, metal)
    orb(frame, black, 0.092 * d, 0.248, 0.595, 0.021, 0.021, 0.021)
  }
  // Rounded front mudguard, underbody, floor runner and leg shield.
  form(
    frame,
    paint,
    [
      [0.375, 0.087, 0.234, -0.59],
      [0.407, 0.102, 0.249, -0.591],
      [0.45, 0.101, 0.238, -0.596],
      [0.504, 0.075, 0.165, -0.586],
      [0.531, 0.025, 0.084, -0.58],
    ],
    0.91,
    28,
    enamel,
  )
  form(frame, black, [
    [0.171, 0.108, 0.367, -0.014],
    [0.239, 0.172, 0.424, -0.02],
    [0.263, 0.188, 0.435, -0.021],
  ])
  form(
    frame,
    paint,
    [
      [0.222, 0.154, 0.404, -0.012],
      [0.251, 0.19, 0.443, -0.01],
      [0.294, 0.192, 0.446, -0.012],
      [0.306, 0.17, 0.427, -0.01],
    ],
    0.44,
    24,
    enamel,
  )
  rect(frame, black, 0, 0.306, -0.176, 0.357, 0.015, 0.492)
  for (let x = -4; x <= 4; x++) rect(frame, gunmetal, 0.038 * x, 0.315, -0.18, 0.011, 0.003, 0.39)
  form(
    frame,
    paint,
    [
      [0.241, 0.121, 0.054, -0.371],
      [0.32, 0.185, 0.064, -0.414],
      [0.442, 0.213, 0.056, -0.461],
      [0.571, 0.226, 0.073, -0.51],
      [0.686, 0.218, 0.048, -0.502],
      [0.779, 0.193, 0.036, -0.486],
      [0.852, 0.068, 0.028, -0.466],
    ],
    0.61,
    24,
    enamel,
  )
  tube(
    frame,
    chrome,
    [
      [-0.187, 0.271, 0.196],
      [-0.191, 0.268, -0.342],
      [-0.209, 0.369, -0.43],
      [-0.224, 0.587, -0.505],
      [-0.188, 0.774, -0.489],
      [0, 0.854, -0.475],
      [0.188, 0.774, -0.489],
      [0.224, 0.587, -0.505],
      [0.209, 0.369, -0.43],
      [0.191, 0.268, -0.342],
      [0.187, 0.271, 0.196],
    ],
    0.008,
    metal,
    59,
  )
  rod(frame, paint, [0, 0.567, -0.482], [0, 1.025, -0.458], 0.082, 0.063, enamel, 20)
  orb(frame, paint, 0, 0.722, -0.532, 0.074, 0.159, 0.047, [0.18, 0, 0], enamel, 20)
  for (let j = 0; j < 3; j++) rect(frame, gunmetal, 0, 0.659 - j * 0.023, -0.581, 0.089, 0.009, 0.005)
  rect(frame, chrome, 0, 0.782, -0.567, 0.036, 0.035, 0.008, [0.19, 0, 0.785], metal)
  // Rear bodywork, twin side pods, intake cuts, exhaust and stitched saddle.
  form(
    frame,
    paint,
    [
      [0.26, 0.14, 0.183, 0.197],
      [0.332, 0.179, 0.248, 0.209],
      [0.44, 0.198, 0.32, 0.277],
      [0.55, 0.216, 0.414, 0.338],
      [0.61, 0.219, 0.444, 0.36],
      [0.709, 0.192, 0.415, 0.36],
      [0.742, 0.155, 0.373, 0.345],
    ],
    0.75,
    30,
    enamel,
  )
  for (const d of [-1, 1]) {
    orb(frame, paint, d * 0.157, 0.482, 0.398, 0.108, 0.184, 0.394, [-0.21, 0, 0], enamel, 28)
    tube(
      frame,
      chrome,
      [
        [d * 0.239, 0.416, 0.139],
        [d * 0.264, 0.466, 0.395],
        [d * 0.242, 0.521, 0.632],
        [d * 0.201, 0.55, 0.736],
      ],
      0.006,
      metal,
    )
    for (let i = 0; i < 4; i++) {
      orb(
        frame,
        shade,
        d * (0.261 - 0.003 * i),
        0.505 + i * 0.019,
        0.363 + i * 0.041,
        0.005,
        0.046,
        0.011,
        [0.49, 0, 0],
        enamel,
      )
    }
    rod(frame, chrome, [d * 0.149, 0.694, 0.346], [d * 0.188, 0.746, 0.438], 0.019, 0.013, metal)
  }
  rod(frame, black, [0.178, 0.243, 0.293], [0.175, 0.299, 0.786], 0.068, 0.056, metal, 20)
  rod(frame, chrome, [0.231, 0.242, 0.378], [0.22, 0.292, 0.712], 0.036, 0.032, metal, 20)
  rod(frame, gunmetal, [0.175, 0.3, 0.781], [0.175, 0.302, 0.815], 0.039, 0.038, metal, 18)
  rod(frame, black, [0.175, 0.302, 0.815], [0.175, 0.303, 0.82], 0.026)
  form(
    frame,
    vinyl,
    [
      [0.705, 0.128, 0.357, 0.338],
      [0.73, 0.158, 0.382, 0.336],
      [0.769, 0.162, 0.376, 0.336],
      [0.793, 0.147, 0.359, 0.34],
      [0.813, 0.118, 0.229, 0.447],
      [0.818, 0.095, 0.162, 0.468],
    ],
    0.56,
    28,
  )
  tube(
    frame,
    0xd6aa7c,
    [
      [-0.157, 0.774, 0.297],
      [-0.151, 0.78, 0.561],
      [-0.105, 0.78, 0.682],
      [0, 0.78, 0.707],
      [0.105, 0.78, 0.682],
      [0.151, 0.78, 0.561],
      [0.157, 0.774, 0.297],
    ],
    0.004,
  )
  tube(
    frame,
    chrome,
    [
      [-0.188, 0.746, 0.438],
      [-0.195, 0.78, 0.668],
      [-0.139, 0.789, 0.782],
      [0, 0.792, 0.806],
      [0.139, 0.789, 0.782],
      [0.195, 0.78, 0.668],
      [0.188, 0.746, 0.438],
    ],
    0.015,
    metal,
    27,
  )
  orb(frame, black, 0, 0.603, 0.783, 0.119, 0.076, 0.038, [-0.28, 0, 0], metal)
  orb(frame, chrome, 0, 0.612, 0.798, 0.106, 0.062, 0.034, [-0.28, 0, 0], metal)
  orb(frame, crimson, 0, 0.614, 0.817, 0.096, 0.053, 0.032, [-0.28, 0, 0], enamel)
  for (let i = -4; i <= 4; i++)
    rect(
      frame,
      0xff6c56,
      0.014 * i,
      0.628,
      0.845 - i * i * 0.0008,
      0.007,
      0.022,
      0.004,
      [-0.25, 0, 0],
      enamel,
    )
  for (const d of [-1, 1]) {
    rod(frame, black, [0, 0.574, 0.758], [d * 0.179, 0.575, 0.758], 0.016)
    orb(frame, gunmetal, d * 0.165, 0.574, 0.758, 0.048, 0.039, 0.048)
    orb(frame, amber, d * 0.165, 0.578, 0.786, 0.042, 0.031, 0.034, null, enamel)
  }
  rect(frame, black, 0, 0.427, 0.829, 0.143, 0.303, 0.04, [-0.41, 0, 0])
  rect(frame, crimson, 0, 0.314, 0.905, 0.071, 0.023, 0.008, [-0.41, 0, 0], enamel)
  const plate = joint(frame, 0, 0.456, 0.85)
  plate.rotation.x = -0.41
  rect(plate, black, 0, 0, 0, 0.25, 0.133, 0.012)
  rect(plate, 0xf8f5e9, 0, 0, 0.007, 0.237, 0.122, 0.004)
  // Fictional FH-1953 plate commemorates the school's founding year.
  const digits = ['afeg', 'bfegc', 'g', 'bc', 'abfgcd', 'afgcd', 'abgcd']
  for (let i = 0; i < digits.length; i++) {
    const x = (i - 3) * 0.031
    for (const s of digits[i]) {
      const h = 'adg'.includes(s)
      rect(
        plate,
        black,
        x + (h ? 0 : 'bc'.includes(s) ? 0.011 : -0.011),
        s === 'g' ? 0 : s === 'a' ? 0.027 : s === 'd' ? -0.027 : 'bf'.includes(s) ? 0.0135 : -0.0135,
        0.01,
        h ? 0.024 : 0.004,
        h ? 0.004 : 0.027,
        0.002,
      )
    }
  }
  for (const d of [-1, 1]) orb(plate, gunmetal, 0.089 * d, 0.045, 0.011, 0.006, 0.006, 0.003)
  // Handlebar, chrome mirrors, front indicators, speedometer and headlamp.
  orb(frame, paint, 0, 1.045, -0.462, 0.243, 0.073, 0.092, null, enamel, 26)
  orb(frame, paint, 0, 1.08, -0.47, 0.12, 0.109, 0.118, null, enamel, 24)
  torus(frame, chrome, [0, 1.089, -0.554], 0.09, 0.012, metal, [0, 0, 0])
  orb(frame, light, 0, 1.089, -0.564, 0.086, 0.086, 0.037, null, enamel, 24)
  orb(frame, chrome, 0, 1.124, -0.387, 0.081, 0.041, 0.055, [-0.36, 0, 0], metal)
  orb(frame, 0x334659, 0, 1.129, -0.38, 0.074, 0.042, 0.053, [-0.36, 0, 0], enamel)
  rect(frame, crimson, 0.006, 1.165, -0.351, 0.005, 0.005, 0.044, [-0.53, 0.18, 0])
  for (const d of [-1, 1]) {
    rod(frame, chrome, [d * 0.143, 1.043, -0.448], [d * 0.222, 1.04, -0.371], 0.024, 0.019, metal)
    rod(frame, black, [d * 0.197, 1.039, -0.38], [d * 0.352, 1.036, -0.354], 0.022, 0.022, cloth, 14)
    rod(frame, chrome, [d * 0.351, 1.036, -0.354], [d * 0.366, 1.036, -0.352], 0.022, 0.02, metal)
    tube(
      frame,
      chrome,
      [
        [0.206 * d, 1.04, -0.412],
        [0.238 * d, 1.033, -0.446],
        [0.342 * d, 1.024, -0.426],
      ],
      0.008,
      metal,
    )
    tube(
      frame,
      chrome,
      [
        [0.172 * d, 1.047, -0.481],
        [0.222 * d, 1.186, -0.474],
        [0.309 * d, 1.231, -0.443],
      ],
      0.009,
      metal,
    )
    orb(frame, chrome, 0.324 * d, 1.246, -0.442, 0.069, 0.069, 0.022, [0, -0.28 * d, 0], metal, 18)
    orb(frame, 0xabc8d4, 0.32 * d, 1.247, -0.433, 0.063, 0.063, 0.021, [0, -0.28 * d, 0], enamel, 18)
    orb(frame, amber, 0.173 * d, 0.688, -0.549, 0.027, 0.054, 0.021, [0.28, 0, 0], enamel)
  }
  finish()
  let roll = 0,
    last = 0
  function update(t, speed = 0, riding = false) {
    roll -= (speed * Math.max(0, Math.min(0.1, t - last))) / 0.25
    last = t
    for (const wheel of wheels) wheel.rotation.x = roll
    frame.rotation.z = riding ? 0 : 0.058
  }
  update(0)
  return { root, update }
}
