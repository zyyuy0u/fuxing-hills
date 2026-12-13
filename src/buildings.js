import * as T from 'three'
import { PI, rnd } from './kit.js'
import { facades, notice } from './facade.js'
import { buildings } from './layout.js'
export function architecture(k) {
  const { scene, box: B, block, sign, pole, bar } = k
  const detail = facades(k)
  const shell = 0xe8d9c2,
    white = 0xf6f2e8,
    tan = 0xe0c398,
    edge = 0x908170,
    steel = 0x8fa3a6
  const glass = [0x436075, 0x3a525d, 0x536772, 0x415264, 0x2e434d, 0x6b7f85]
  const pane = () => glass[Math.floor(rnd() * glass.length)]
  function window(x, y, z, w, h, sub = 4, frame = 0xe0dcd0) {
    B(x, y, z, w + 0.1, h + 0.12, 0.13, frame)

    detail.pane(x, y, z + 0.079, w, h, 0, w < 3 && y < 7 ? 2 : undefined, w > 3 && y > 3 ? 0.42 : 1)
    // Keep the shared random stream in step with the original windows.
    for (let j = 0; j < sub; j++) {
      rnd()
      if (j) B(x - w / 2 + (j * w) / sub, y, z + 0.092, 0.045, h, 0.057, frame)
    }
    for (const t of w < 3 ? [-0.31, -0.09, 0.13, 0.31] : [0.2])
      B(x, y + h * t, z + 0.109, w, 0.044, 0.044, frame)
    B(x, y - h / 2, z + 0.07, w + 0.2, 0.09, 0.29, frame)
    if (w < 3) detail.stain(x, y - h / 2 - 0.03, -11.562, w, 0.95)
  }
  function ac(x, y, z) {
    B(x, y, z, 1.01, 0.68, 0.46, 0xd6d5c8)
    B(x, y - 0.36, z, 1.13, 0.06, 0.57, steel)
    B(x - 0.1, y, z + 0.234, 0.66, 0.53, 0.04, 0x373a38)
    for (let j = -4; j <= 4; j++) B(x - 0.1, y + j * 0.056, z + 0.26, 0.68, 0.019, 0.018, 0xb9bbb0)
    for (let j = -2; j <= 2; j++) B(x - 0.1 + j * 0.135, y, z + 0.27, 0.014, 0.55, 0.018, 0xc6c5b9)
    B(x + 0.37, y + 0.11, z + 0.24, 0.13, 0.05, 0.035, 0x47778c)
    B(x + 0.37, y - 0.06, z + 0.24, 0.103, 0.13, 0.024, 0xe9eadf)
    for (let t of [-1, 1]) {
      B(x + 0.39 * t, y - 0.41, z - 0.06, 0.065, 0.044, 0.61, 0x687070)
      bar([x + 0.39 * t, y - 0.39, z + 0.18], [x + 0.39 * t, y - 0.61, z - 0.23], 0.022, 0x71726d)
    }
    const pipe = [
      [x + 0.5, y - 0.14, z],
      [x + 0.65, y - 0.14, z],
      [x + 0.72, y - 0.02, z],
      [x + 0.72, y + 0.53, z],
      [x + 0.72, y + 0.68, z - 0.16],
      [x + 0.72, y + 0.68, z - 0.58],
    ]
    for (let i = 1; i < pipe.length; i++) bar(pipe[i - 1], pipe[i], 0.034, 0xd7d6cb)
  }
  // The imported building supplies the middle 53.2 m. Extend its ends to
  // the map footprint and build an occupied-looking rear elevation.
  const wingWidth = 26.4,
    wingMid = 39.8,
    slab = 1.458
  for (let s of [-1, 1]) {
    const mid = wingMid * s
    B(mid, 8.22, -19.2, wingWidth, 16.44, 9.6, 0xc8baa8, 'brick')
    B(mid, slab / 2, -13.1, wingWidth, slab, 2.84, 0xa69786, 'wall')
    B(15.9 * s, 8.22, -23.955, 21.38, 16.44, 0.138, 0xc8baa8, 'brick')
    for (let j = 0; j < 4; j++) {
      const y = slab + j * 3.75
      B(mid, y + 3.6, -13, wingWidth, 0.32, 3, 0xb5a38c, 'wall')
      B(mid, y + 3.2, -11.87, wingWidth, 0.58, 0.48, 0xa79786, 'brick')

      // Deep fascia, horizontal sun breakers and a dark drip edge.
      B(mid, y + 3.08, -11.586, wingWidth, 0.32, 0.14, 0x574f45)
      if (j > 0)
        for (let r = 0; r < 6; r++) B(mid, y + 2.94 + r * 0.086, -11.41, wingWidth, 0.048, 0.4, 0xa49984)
      B(mid, y + 3.04, -12.8, wingWidth, 0.12, 0.13, 0x52504b)
      B(mid, y + 3.21, -13.06, wingWidth, 0.083, 0.084, 0xb9b19e)
      if (j > 0) {
        B(mid, y + 0.51, -11.83, wingWidth, 1.07, 0.32, 0xc7af8e, 'brick')
        B(mid, y + 1.08, -11.8, wingWidth, 0.09, 0.41, edge)
        B(mid, y + 1.26, -11.8, wingWidth, 0.045, 0.05, steel)
      }
      B(29.1 * s, y + 1.95, -24.035, 46.8, 1.86, 0.05, pane())
      for (const x of [6.33 * s, 51.79 * s]) {
        detail.pane(x, y + 1.95, -24.077, 1.39, 1.84, PI)
        B(x, y + 1.95, -24.106, 0.045, 1.82, 0.055, 0xbbbcb6)
      }
      for (let i = 0; i < 12; i++) {
        const pier = s * (5.31 + (47.4 * (i + 0.5)) / 12)
        B(pier, y + 1.98, -24.1, 0.67, 2.25, 0.2, shell, 'brick')

        const rear = pier + s * 1.975
        if (i < 11) {
          detail.pane(rear, y + 1.95, -24.077, 3.39, 1.84, PI)
          for (let dx of [-0.84, 0, 0.84]) B(rear + dx, y + 1.95, -24.096, 0.046, 1.82, 0.055, 0xbbbcb6)
        }
        if (i < 6) continue
        const x = s * (26.6 + ((i - 5.5) * wingWidth) / 6)
        window(x, y + 1.96, -14.35, 3.4, 1.87, 4, 0xacaaa1)
        if (j) {
          detail.stain(x, y + 1.052, -11.66, 3.7, 1.01)
          if ((i + j) % 3 === 0) ac(x, y + 0.53, -11.49)
          else {
            B(x, y + 0.96, -11.47, 1.54, 0.138, 0.39, 0x916048)
            B(x, y + 1.052, -11.47, 1.59, 0.046, 0.44, 0xb77c55)
            B(x, y + 1.083, -11.47, 1.5, 0.018, 0.376, 0x514237)
            if ((i + j + (s + 1)) % 4 === 0) {
              for (let f = 0; f < 6; f++) {
                B(
                  x - 0.57 + f * 0.219,
                  y + 1.122,
                  -11.47,
                  0.24,
                  0.09 + 0.13 * Math.sin(f * 1.74) ** 2,
                  0.286,
                  f % 2 ? 0x53602c : 0x496036,
                  'wall',
                )
              }
            }
            for (let t of [-1, 1]) B(x + t * 0.6, y + 0.845, -11.495, 0.065, 0.1, 0.36, 0x756953)
          }
        } else {
          B(x, slab + 0.24, -14.316, 4.04, 0.48, 0.19, 0x78736b, 'wall')
          B(x, slab + 3.06, -13.66, 0.05, 0.13, 1.66, 0x887b66)
          B(x, slab + 2.987, -13.2, 1.2, 0.072, 0.157, 0xe0e2d3)
          B(x, slab + 0.026, -13.28, 4.026, 0.052, 2.25, 0xcac2b2, 'pave')
        }
        if (j) B(x, y + 1.14, -11.81, 0.046, 0.26, 0.05, steel)
      }
    }
    // Exposed end elevations of the main teaching block.
    for (let level = 0; level < 4; level++) {
      const y = slab + 1.99 + level * 3.75
      for (let t of [-1, 1]) {
        detail.pane(s * 53.021, y, -19.2 + t * 1.719, 3.383, 1.817, (s * PI) / 2)
        for (let j = -2; j <= 2; j++)
          B(s * 53.075, y, -19.2 + t * 1.719 + j * 0.84, 0.144, 1.94, 0.059, shell)
      }
      for (let t of [-0.95, 0.293, 0.95]) B(s * 53.1, y + t, -19.2, 0.291, 0.083, 6.863, shell)
      detail.stain(s * 53.016, y - 1.022, -19.2, 6.864, 0.837, (s * PI) / 2)
    }
    for (let i = 0; i <= 6; i++) {
      const x = s * (26.6 + (i * wingWidth) / 6)
      B(x, 8.25, -11.84, 0.42, 16.5, 0.58, 0xc7ae90, 'brick')

      B(x, 0.294, -11.84, 0.484, 0.59, 0.633, 0x81796b, 'wall')
      for (let j = 1; j <= 4; j++)
        B(x, slab + 3.75 * j + 0.116, -11.508, 0.365, 0.596, 0.32, 0xb8a184, 'wall')
      if (i % 3 === 0) {
        pole(x + 0.25, 7.44, -11.51, 0.066, 14.87, 0xa29785)
        for (let j = 0; j < 8; j++) pole(x + 0.25, 1.47 + j * 1.873, -11.51, 0.081, 0.055, 0x69685e)
      }
    }
    B(mid, slab + 15.44, -18, wingWidth, 0.98, 12.65, tan, 'brick')
    for (let i = 0; i < 3; i++) detail.stain(s * (31 + i * 8.8), slab + 15.91, -11.66, 8.78, 0.96)
    B(28.75 * s, 7.54, -24.03, 48.5, 0.17, 0.46, 0x857975)
    for (let j = 0; j < 4; j++) {
      B(28.75 * s, slab + j * 3.75 + 1, -24.12, 48.5, 0.095, 0.35, 0xa29481)
      B(28.75 * s, slab + j * 3.75 + 2.34, -24.085, 47.32, 0.043, 0.12, 0xbfb9a5)
    }
    B(mid, slab + 15.97, -18, wingWidth, 0.11, 12.8, edge)

    // Return the walls at the stair landing so the rear courtyard has
    // continuous edges, without closing off the outdoor route behind it.
    B(s * 5.093, 3.58, -25.51, 0.26, 7.16, 3.04, 0xcab9a1, 'brick')
    pole(s * 4.67, 3.38, -27.213, 0.078, 6.73, 0x8b837c)
    for (let j = 0; j < 4; j++) B(s * 4.67, 0.51 + 1.61 * j, -27.173, 0.194, 0.052, 0.27, 0x676966)
    B(s * 4.8, 3.48, -25.52, 0.12, 6.96, 3.04, 0x988970, 'wall')
  }
  B(0, 7.03, -25.52, 10.46, 0.21, 3.25, edge, 'wall')
  B(0, 6.83, -27.05, 10.42, 0.34, 0.21, 0xb59e84, 'brick')
  B(0, 1.52, -26.99, 10.4, 3.04, 0.17, 0xaa9787, 'wall')
  // Match the three interior stairwell windows on the imported landing.
  B(0, 4.836, -27.044, 10.42, 3.74, 0.092, 0xe0c6ae, 'brick')
  B(0, 3.03, -27.08, 10.44, 0.141, 0.29, 0xb59e84, 'wall')
  for (const x of [-3.1, 0, 3.1]) {
    detail.pane(x, 4.828, -27.117, 2.32, 1.82, PI)
    for (const dx of [-1.16, -0.387, 0.387, 1.16]) B(x + dx, 4.828, -27.15, 0.052, 1.866, 0.134, white)
    for (const y of [3.918, 4.828, 5.738]) B(x, y, -27.148, 2.36, 0.051, 0.119, white)
    B(x, 3.834, -27.19, 2.57, 0.126, 0.337, 0x948174, 'wall')
    detail.stain(x, 3.762, -27.101, 2.43, 0.68, true)
  }
  B(0, 12.18, -23.99, 10.39, 10.32, 0.133, 0xceb692, 'brick')
  for (let level = 0; level < 3; ++level) {
    const y = 8.25 + 3.76 * level
    for (let x of [-3.14, 0, 3.14]) {
      detail.pane(x, y, -24.074, 2.63, 1.82, PI)
      for (let j = -2; j <= 2; ++j) B(x + j * 0.66, y, -24.104, 0.041, 1.89, 0.082, white)
      for (let dy of [-0.92, 0.28, 0.92]) B(x, y + dy, -24.11, 2.72, 0.048, 0.09, white)
      B(x, y - 0.997, -24.15, 2.83, 0.105, 0.26, 0x928779, 'wall')
    }
  }
  // A reusable local frame lets front elevations face the courtyard.
  for (let [i, [name, x, z, w, d, floors]] of buildings.entries()) {
    if (i === 0) continue
    block(x, z, w, d, true)
    const a =
      i === 3 || i >= 13 ? -PI / 2 : i === 2 || i === 4 || i === 8 ? PI / 2 : i >= 9 && i <= 12 ? PI : 0
    const cs = Math.cos(a),
      sn = Math.sin(a),
      W = Math.abs(sn) > 0.5 ? d : w,
      D = Math.abs(sn) > 0.5 ? w : d
    const pos = (u, v) => [x + cs * u + sn * v, z - sn * u + cs * v]
    function box(u, y, v, l, h, t, c, k) {
      let [X, Z] = pos(u, v)
      B(X, y, Z, l, h, t, c, k, a)
    }
    function label(u, y, v, l, h, txt, clr, vertical = false) {
      let [X, Z] = pos(u, v)
      sign(X, y, Z, l, h, txt, clr, a, vertical)
    }
    let F = D / 2,
      H = floors * 3.72

    function glass(u, y, v, width, height, cell, brightness = 1, back = false) {
      const [X, Z] = pos(u, v)
      detail.pane(X, y, Z, width, height, a + (back ? PI : 0), cell, brightness)
    }
    function stain(u, y, v, width, height, back = false) {
      const [X, Z] = pos(u, v)
      detail.stain(X, y, Z, width, height, a + (back ? PI : 0))
    }
    function doors(u, v, metal, cap) {
      box(u, 1.54, v, 2.48, 3.08, 0.11, 0x404c52)
      glass(u, 1.56, v + 0.064, 2.34, 2.954, i === 3 && Math.abs(u) > 2 ? 3 : 7, 0.77)
      for (let t of [-1, 0, 1]) box(u + t * 1.171, 1.535, v + 0.097, 0.065, 3.055, 0.112, metal)
      for (let h of [0.095, 0.866, 2.319, 3.038]) box(u, h, v + 0.103, 2.39, 0.086, 0.085, metal)
      for (let t of [-1, 1]) {
        box(u + t * 0.136, 1.164, v + 0.226, 0.037, 0.531, 0.038, cap)
        box(u + t * 0.585, 0.242, v + 0.126, 1.065, 0.21, 0.029, metal)
        for (let h of [0.93, 1.396]) box(u + t * 0.136, h, v + 0.17, 0.042, 0.054, 0.139, cap)
        for (let h of [0.33, 1.94]) box(u + t * 1.13, h, v + 0.167, 0.046, 0.161, 0.053, cap)
      }
    }
    if (i === 3) {
      box(0, 6.5, 0, W, 13, D, 0xe4daca, 'brick')
      const roof = new T.Mesh(
        new T.CylinderGeometry(W / 2 + 0.28, W / 2 + 0.28, D + 0.8, 42, 1, false, PI / 2, PI),
        new T.MeshLambertMaterial({ color: 0x8a9fa6 }),
      )
      roof.rotation.set(PI / 2, a, 0, 'YXZ')
      roof.scale.z = 0.33
      roof.position.set(x, 12.86, z)
      roof.castShadow = true
      scene.add(roof)
      box(0, 12.927, 0, W + 0.539, 0.274, D + 0.826, 0x798b91)
      box(0, 13.087, F + 0.436, W + 0.595, 0.091, 0.168, 0xb7c0bd)
      // Exposed seams along the curve of the sheet-metal roof.
      for (let j = -17; j <= 17; j++) {
        const angle = (j * PI) / 36
        box(
          Math.sin(angle) * (W / 2 + 0.275),
          12.865 + 0.33 * Math.cos(angle) * (W / 2 + 0.28),
          0,
          0.095,
          0.073,
          D + 0.816,
          0xb4bfc1,
        )
      }
      for (let s of [-1, 1]) {
        box(s * 6.7, 8.36, F + 0.24, 2.18, 16.72, 2.19, 0xefede2, 'brick')
        box(s * 6.7, 8.36, F + 1.36, 1.44, 16.6, 0.11, 0x88989b)
        box(s * 10, 9, F, 2.56, 1.48, 0.28, 0x27363f)
      }
      box(0, 2.1, F, 11, 4.25, 0.44, 0x3b4850)

      const bronze = 0xae8354
      box(0, 0.042, F + 1.176, 11.64, 0.086, 2.25, 0xbeb7a9, 'pave')
      for (let t of [-1, 1]) {
        doors(t * 1.242, F + 0.279, bronze, 0xf2dca7)
        doors(t * 3.726, F + 0.279, bronze, 0xf2dca7)
        glass(t * 10, 9, F + 0.16, 2.53, 1.461, 7)
        for (let j = 0; j < 12; j++) box(t * 10, 8.334 + j * 0.126, F + 0.208, 2.61, 0.044, 0.157, 0x7c8485)
        // Recessed ribs between tiled flanks, stone plinth and bronze trim.
        for (let j = -4; j <= 4; j++) box(t * 6.7 + j * 0.153, 8.34, F + 1.476, 0.044, 16.57, 0.24, 0xc8cdc7)
        for (let j = 0; j < 6; j++) box(t * 6.7, j * 3.21 + 0.55, F + 1.486, 1.53, 0.106, 0.29, 0x9da9a7)
        box(t * 6.7, 0.266, F + 0.4, 2.251, 0.53, 2.49, 0x79746e, 'wall')
        box(t * 6.7, 16.74, F + 0.359, 2.262, 0.18, 2.527, 0xc1c1b4)
        box(t * 5.254, 2.07, F + 0.342, 0.476, 4.012, 0.283, bronze)
        for (let j = 0; j < 3; j++) box(t * (0.94 + j * 1.576), 4.059, F + 1.446, 0.766, 0.09, 0.167, white)
        const [X, Z] = pos(t * 9.986, F + 0.098)
        notice(k, X, 1.76, Z, a, t > 0 ? '藝文活動' : '社團公告')
        box(t * 9.986, 0.345, F + 0.08, 4.601, 0.69, 0.208, 0x8f8b85, 'wall')
        box(t * 9.986, 2.744, F + 0.29, 3.69, 0.137, 0.66, 0xc7c5b8)
        stain(t * 9.986, 2.642, F + 0.018, 3.68, 0.782)
        for (let j = 0; j < 8; j++) box(t * (7.97 + j * 0.542), 6.28, F + 0.042, 0.068, 3.304, 0.16, 0xd7cfc1)
        box(t * 12.176, 6.506, F + 0.126, 0.134, 12.98, 0.155, 0xa9aaaa)
        for (let j = 0; j < 5; j++) box(t * 12.176, 1 + j * 2.59, F + 0.148, 0.19, 0.072, 0.2, 0x747372)
      }
      for (let j = -2; j < 2; j++) glass((j + 0.5) * 2.49, 3.583, F + 0.259, 2.414, 0.881, 6, 0.68)
      for (let j = -4; j <= 4; j++) box(j * 1.24, 3.599, F + 0.322, 0.068, 1.043, 0.144, bronze)
      box(0, 3.089, F + 0.361, 10.3, 0.102, 0.224, bronze)

      box(0, 4.034, F + 2.283, 12.04, 0.134, 0.128, 0x605749)
      box(0, 4.383, F + 2.289, 12.021, 0.072, 0.126, 0xe9ddc4)
      for (let j = 0; j < 6; j++) box(0, 4.043, F + 0.521 + j * 0.283, 11.092, 0.084, 0.049, 0x756753)
      box(0, 4.603, F + 0.453, 11.198, 0.364, 1.02, 0x82766a)
      stain(0, 12.956, F + 0.012, 11.126, 2.88)
      stain(0, 6.54, F + 0.012, 11.126, 0.83)
      box(0, 6.598, F + 0.052, 11.197, 0.113, 0.157, 0xb6ada0)
      for (let j = 0; j < 20; j++) box(0, 5.134 + j * 0.061, F + 0.039, 10.952, 0.023, 0.067, 0x958b7e)
      // Return walls of the auditorium and the high clerestory.
      for (let t of [-1, 1]) {
        box(0, 0.326, t * (F + 0.06), W, 0.652, 0.128, 0x979389, 'wall')
        box((t * W) / 2, 0.33, 0, 0.16, 0.66, D, 0x979389, 'wall')
        box(t * (W / 2 + 0.031), 12.846, 0, 0.224, 0.211, D + 0.241, 0xc6bfb0)
        for (let m = -3; m <= 3; m++) {
          const [X, Z] = pos(t * (W / 2 + 0.057), m * 4.608)
          detail.pane(X, 8.087, Z, 3.68, 2.124, a + (t * PI) / 2, undefined, 0.74)
          for (let n = -2; n <= 2; n++)
            box(t * (W / 2 + 0.136), 8.081, m * 4.608 + n * 0.921, 0.349, 2.398, 0.091, 0xb7b6ad)
          box(t * (W / 2 + 0.18), 6.986, m * 4.608, 0.442, 0.149, 3.934, 0xbcb7a9)
          box(t * (W / 2 + 0.14), 8.467, m * 4.608, 0.3, 0.07, 3.901, 0xc8c4bc)
          box(t * (W / 2 + 0.142), 9.257, m * 4.608, 0.551, 0.182, 3.934, 0xc9beb3)
          box(t * (W / 2 + 0.1), 5.497, m * 4.608 + 2.304, 0.284, 10.94, 0.394, 0xd4cabb, 'brick')
        }
      }

      // Keep the rear elevation legible from the adjacent courts.
      stain(0, 12.926, -F - 0.016, W - 0.245, 2.64, true)
      for (let m = -2; m <= 2; m++) {
        const u = m * 4.567
        glass(u, 8.061, -F - 0.016, 3.8, 2.104, undefined, 0.71, true)
        for (let j = -2; j <= 2; j++) box(u + j * 0.945, 8.067, -F - 0.098, 0.095, 2.233, 0.188, 0xb3b4ae)
        for (let h of [6.982, 8.384, 9.148]) box(u, h, -F - 0.121, 3.97, 0.105, 0.242, 0xc4bfb2)
        box(u, 6.716, -F - 0.096, 4.207, 0.108, 0.261, 0x938b7f)
        stain(u, 6.641, -F - 0.021, 4.088, 1.47, true)
        if (m !== 0) box(u + Math.sign(m) * 1.998, 3.32, -F - 0.094, 0.296, 6.642, 0.307, 0xd6cfc2, 'brick')
      }
      for (let t of [-1, 1]) {
        box(t * 11.687, 6.41, -F - 0.126, 0.132, 12.815, 0.164, 0x928f89)
        for (let j = 0; j < 5; j++) box(t * 11.687, 1 + j * 2.59, -F - 0.148, 0.19, 0.072, 0.2, 0x747372)
      }
      box(0, 4.26, F + 1.1, 12, 0.33, 2.4, 0xb3ada5)
      label(0, 9.5, F + 0.04, 7.1, 2.1, name, '#65372f')
      continue
    }
    let color = [0, 0xe9d8cc, 0xe6d8ca, 0, 0xe8cec3, 0xe7c6a3, 0xe7c6a3, 0xbfc8cc, 0xd4cfc3][i] || 0xe0e2dc
    let n = Math.ceil(W / 4.1),
      span = W / n
    box(0, H / 2, -0.68, W, H, D - 1.36, color, 'brick')
    box(0, H + 0.37, 0, W + 0.3, 0.82, D + 0.28, color, 'brick')
    box(0, H + 0.81, 0, W + 0.45, 0.11, D + 0.5, 0x867f7c)
    box(0, 0.36, 0, W + 0.03, 0.72, D - 0.14, 0x8d8175, 'wall')
    for (let j = 0; j < floors; j++) {
      let y = j * 3.72
      box(0, y + 3.48, F - 0.69, W + 0.1, 0.53, 1.73, color, 'brick')

      box(0, y + 3.239, F + 0.173, W + 0.147, 0.074, 0.065, 0x9a9184)
      box(0, y + 2.91, F - 1.189, W - 0.188, 0.132, 0.192, 0x989185)
      box(0, y + 0.977, F - 1.195, W - 0.145, 0.101, 0.299, 0xbab6aa)
      box(0, y + 0.988, -F - 0.073, W - 0.578, 0.112, 0.29, 0xb9b1ab)
      box(0, y + 2.355, -F - 0.092, W - 0.658, 0.048, 0.084, 0xb7b9b4)
      box(0, y + 2.964, -F - 0.093, W - 0.761, 0.148, 0.349, 0xbbbab2)
      if (j > 0) box(0, y + 1.266, F - 0.011, W - 0.231, 0.047, 0.048, 0xaaa9a1)
      if (j > 0) {
        stain(0, y + 1.026, F + 0.029, W - 0.128, 0.843)
        box(0, y + 0.105, F + 0.027, W, 0.114, 0.073, 0xb6ab9d)
      }
      box(0, y + 1.95, -F - 0.01, W - 1.54, 1.8, 0.065, pane())
      box(0, y + 2, F - 1.35, W - 0.36, 2.03, 0.1, 0x384854)
      box(0, y + 2.43, F - 1.27, W, 0.075, 0.11, 0x9ea39d)
      if (j > 0) box(0, y + 0.52, F - 0.14, W, 1.05, 0.32, color, 'brick')
      if (j > 0) box(0, y + 1.09, F - 0.09, W, 0.08, 0.47, 0x888780)
      for (let l = 0; l < n; l++) {
        let u = -W / 2 + span * (l + 0.5)
        box(u, y + 1.97, F - 1.25, 0.102, 2.04, 0.14, white)
        box(u, y + 1.94, -F - 0.07, 0.36, 2.08, 0.11, color)

        glass(u, y + 1.939, F - 1.285, span - 0.098, 1.882, undefined, 0.65)
        if (l < n - 1) glass(u + span / 2, y + 1.94, -F - 0.06, span - 0.34, 1.813, undefined, 0.93, true)
        for (let t of [-1, 1]) box(u + t * span * 0.25, y + 1.961, F - 1.212, 0.054, 1.98, 0.076, 0xacaca6)
        if (l < n - 1)
          for (let t of [-1, 0, 1])
            box(u + span / 2 + t * 0.216 * span, y + 1.948, -F - 0.075, 0.059, 1.834, 0.066, 0xb5b6b1)
        if (j > 0) box(u, y + 1.16, F - 0.004, 0.039, 0.219, 0.048, 0x96988f)
        if (j === 2 && i === 1) {
          glass(u, y + 1.63, F + 0.069, span - 0.222, 2.482)

          box(u, y + 1.63, F, span - 0.21, 2.51, 0.11, 0x476167)
          for (let f = 0; f < 4; f++) box(u, y + 0.77 + f * 0.56, F + 0.1, span, 0.086, 0.3, 0xb0bcb8)
          for (let f = -1; f <= 1; f++) box(u + (f * span) / 3, y + 1.68, F + 0.08, 0.1, 2.81, 0.32, white)
        }
      }
    }

    stain(0, H + 0.748, F + 0.152, W, 0.882)
    stain(0, H + 0.748, -F - 0.152, W, 0.882, true)
    // Raised entrance, transom, canopy and small accents distinguish the wings.
    const entry = -W / 2 + span * (n < 5 ? 0.5 : Math.floor(n * 0.4) + 0.5)
    const trim = [0x736758, 0x685044, 0x465c69, 0x886955, 0x6d7561][i % 5]
    doors(entry, F + 0.017, trim, 0xc7c7bd)
    box(entry, 1.528, F - 0.14, span - 0.39, 3.056, 0.206, color, 'brick')
    box(entry, 3.097, F + 0.091, 2.746, 0.217, 0.269, trim)
    for (let j = 1; j < floors; j++) {
      for (let l = 0; l < n; l += 3) {
        const u = -W / 2 + span * (l + 0.5)
        box(u, 3.72 * j + 3.166, F - 0.641, 1.221, 0.092, 0.182, 0xcfd2c9)
      }
    }
    box(entry, 3.258, F + 0.28, span + 0.325, 0.15, 0.876, 0xc8bfb1)
    box(entry, 3.258, F + 0.715, span + 0.387, 0.094, 0.088, trim)
    box(entry, 0.038, F - 0.189, span, 0.077, 1.08, 0xc6bfb2, 'pave')
    for (let t of [-1, 1]) box(entry + t * 1.28, 1.539, F - 0.054, 0.102, 3.078, 0.194, 0xd4cfc2)
    for (let l = 0; l < n; l += 4) {
      let u = -W / 2 + span * l + 0.225
      box(u, H / 2, F + 0.135, 0.098, H, 0.092, 0x9a9b94)
      for (let j = 0; j < floors; j++) box(u, 2.934 + 3.72 * j, F + 0.144, 0.141, 0.059, 0.124, 0x65645f)
    }
    box(0, 0.319, -F - 0.038, W, 0.647, 0.116, 0x79746e, 'wall')
    for (let l = 0; l <= n; l++) box(-W / 2 + span * l, H / 2, F - 0.18, 0.41, H, 0.53, color, 'brick')
    for (let s of [-1, 1]) {
      box(s * (W / 2 - 0.23), H / 2, 0, 0.5, H, D, color, 'brick')
      for (let j = 0; j < floors; j++) {
        box(s * (W / 2 + 0.026), j * 3.72 + 2, 0, 0.08, 1.7, D * 0.67, 0x415463)
        for (let t of [-2, 0, 2]) {
          const [X, Z] = pos(s * (W / 2 + 0.084), t * D * 0.104)
          detail.pane(X, j * 3.72 + 2, Z, D * 0.208, 1.701, a + (s * PI) / 2)
          for (let m of [-1, 1])
            box(s * (W / 2 + 0.105), j * 3.72 + 2, D * 0.104 * (t + 0.5 * m), 0.097, 1.7, 0.052, 0xbdbcb6)
        }
        box(s * (W / 2 + 0.12), j * 3.72 + 2.321, 0, 0.096, 0.064, D * 0.643, 0xacb0ac)
        box(s * (W / 2 + 0.147), j * 3.72 + 1.127, 0, 0.366, 0.096, D * 0.684, 0xbebdb3)
        box(s * (W / 2 + 0.147), j * 3.72 + 2.896, 0, 0.38, 0.116, D * 0.684, 0xbebdb3)
        const [X, Z] = pos(s * (W / 2 + 0.028), 0)
        detail.stain(X, j * 3.72 + 1.061, Z, D * 0.67, 0.881, a + (s * PI) / 2)

        for (let t = -3; t <= 3; t++)
          box(s * (W / 2 + 0.106), j * 3.72 + 2, t * D * 0.104, 0.17, 1.83, 0.14, white)
      }
    }
    const u = W / 2 - 2.5
    box(u, H * 0.54, F - 0.03, 4.6, H * 1.08, 1.85, color, 'brick')
    box(u, H * 1.08, F - 0.03, 5.06, 0.3, 2.2, edge)

    stain(u, H * 1.08 - 0.147, F + 0.91, 4.59, 1.647)
    for (let t of [-1, 1]) {
      box(u + t * 1.607, H * 0.544, F + 0.922, 0.078, H * 1.068, 0.166, 0xaa9e91)
      for (let j = 0; j < floors; j++) {
        glass(u + t * 1.949, 2.1 + j * 3.72, F + 0.91, 0.457, 1.86, undefined, 0.55)
        box(u + t * 1.949, 2.407 + j * 3.72, F + 0.941, 0.492, 0.059, 0.084, 0x9e9f9a)
        box(u + t * 1.949, 1.16 + j * 3.72, F + 0.948, 0.515, 0.082, 0.142, 0xb1aba5)
      }
    }
    box(u, 0.363, F + 0.885, 4.608, 0.724, 0.16, 0x817b73, 'wall')
    label(u, H * 0.69, F + 0.975, 1.14, name.length * 1.37, name, '#6e3731', true)
    if (i === 16) {
      for (let t of [-1, 1]) {
        // Slender paired windows on the arts building's projecting towers.
        for (let j = 0; j < 7; j++) {
          for (let side of [-1, 1]) {
            const u = t * W * 0.31 + side * 2.287
            glass(u, 2.214 + j * 3.72, F + 2.194, 0.844, 1.887, undefined, 0.73)
            box(u, 2.51 + j * 3.72, F + 2.24, 0.904, 0.054, 0.104, 0xe7e6dc)
            box(u, 2.174 + j * 3.72, F + 2.24, 0.037, 1.974, 0.104, 0xe7e6dc)
            box(u, 1.24 + j * 3.72, F + 2.274, 1.062, 0.096, 0.228, 0xbcbcb3)
          }
        }
        stain(t * W * 0.31, 27.981, F + 2.202, 6.186, 1.926)
        box(t * W * 0.31, 0.421, F + 2.178, 6.275, 0.842, 0.147, 0x898783, 'wall')
        box(t * W * 0.31, 14, F + 0.6, 6.2, 28, 3.16, 0xdddcd5, 'brick')
        for (let l = -4; l < 5; l++) {
          const h = l * l * 0.042
          box(t * W * 0.31 + l * 0.73, 27.899 + h / 2, F + 0.6, 0.731, 0.266 + h, 3.158, 0xd9d7cb, 'brick')
          box(t * W * 0.31 + l * 0.73, 28.1 + h, F + 0.6, 0.8, 0.28, 4, 0x7f8e94)
        }
      }
      label(-W * 0.31, 21, F + 2.24, 1.52, 7, '藝術大樓', '#713633', true)
    }
  }
  detail.flush()
}
