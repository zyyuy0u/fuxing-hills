import * as T from 'three'
import { canvas } from './kit.js'

// Fractal cloud cover, broadleaf clumps and two distant ridgelines, baked into
// vertex colours and a repeating canopy atlas so the horizon takes three draws.
export function hills(scene, k) {
  let seed = 3388
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const samples = Array.from({ length: 4096 }, rand)
  const noise = (t, f) => {
    let x = t * f,
      j = Math.floor(x),
      m = x - j
    return (
      T.MathUtils.lerp(samples[((j % f) + f) % f], samples[(((j + 1) % f) + f) % f], m * m * (3 - 2 * m)) -
      0.5
    )
  }
  const canopy = canvas(1024, 512, (g, w, h) => {
    g.fillStyle = '#7c897a'
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 4; j++) {
      const scale = [44, 21, 9, 3][j]
      for (let i = 0; i < (w * h * 1.7) / (scale * scale); i++) {
        const x = rand() * w,
          y = rand() * h,
          r = scale * (0.21 + rand() * 0.68)
        g.fillStyle = rand() < 0.5 ? 'rgba(255,254,198,.14)' : 'rgba(15,26,33,.2)'
        for (let u of [x, x < w / 2 ? x + w : x - w]) {
          g.beginPath()
          g.ellipse(u, y, r, r * 0.78, 0, 0, Math.PI * 2)
          g.fill()
        }
      }
    }
  })
  canopy.wrapS = T.RepeatWrapping
  canopy.repeat.x = 15
  for (let layer = 0; layer < 3; layer++) {
    const N = 1536,
      rows = 9
    const geo = new T.PlaneGeometry(1, 1, N, rows),
      p = geo.attributes.position,
      rgb = [],
      c = new T.Color()
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= N; j++) {
        const t = j / N,
          ang = t * Math.PI * 2,
          u = 1 - i / rows,
          phase = t + layer * 0.28
        const peaks =
          noise(phase, 9) * 33 +
          noise(phase, 21) * 13 +
          noise(phase, 63) * 5 +
          noise(phase, 103) * 2 +
          noise(phase, 250) * 1.6
        const y = (39 + layer * 20 + peaks) * u - 14 + rand() * 1.14
        const r = 160 + layer * 66 + u * 36 + noise(phase + i * 0.003, 36) * 27 + rand() * 2
        p.setXYZ(i * (N + 1) + j, Math.cos(ang) * r, y, Math.sin(ang) * r + 22)
        const shade = noise(phase + 0.01 * u, 18) * 0.74 + noise(phase + 0.006 * u, 52) * 0.38
        c.set([0x608357, 0x677f80, 0x8297ae][layer]).multiplyScalar(0.85 + shade + rand() * 0.26)
        rgb.push(c.r, c.g, c.b)
      }
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, map: canopy }),
    )
    mesh.name = '北投遠山（示意）'
    scene.add(mesh)
  }
  district(scene, k, rand)
}

// A shared atlas for the less accessible street blocks. Each elevation has
// different sliding aluminium frames, blinds, AC condensers and balcony rails.
function district(scene, k, r) {
  const pick = (a) => a[Math.floor(r() * a.length)]
  const tex = canvas(1536, 1536, (g) => {
    const fill = (x, y, w, h, c) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 384,
          y = j * 192
        fill(x, y, 384, 192, ['#a9a8a2', '#af9786', '#bebeb6', '#a59d96'][i])
        for (let a = 0; a < 384; a += 7) fill(x + a, y, 1, 192, '#302f2a20')
        for (let a = 0; a < 192; a += 8) fill(x, y + a, 384, 1, '#12131824')
        const shade = g.createLinearGradient(0, y, 0, y + 50)
        shade.addColorStop(0, '#221e1aac')
        shade.addColorStop(1, '#28151500')
        fill(x, y, 384, 52, shade)
        fill(x + 12, y + 26, 360, 123, '#3f413e')
        for (let a = 0; a < 6; a++) {
          let u = x + 16 + 59 * a
          fill(u, y + 28, 56, 118, pick(['#273134', '#47575b', '#2c3f4a', '#1d2629', '#3f4545']))
          fill(u, y + 28, 56, 29, '#7497a24d')
          fill(u, y + 56, 56, 3, '#767a7c')
          fill(u, y + 28, 2, 118, '#899395')
          if (r() > 0.48) {
            const width = 12 + r() * 42
            fill(u, y + 60, width, 86, pick(['#968675', '#8f9d97', '#837870', '#788d96']))
            for (let v = 2; v < width; v += 6) fill(u + v, y + 60, 2, 86, '#24252447')
          }
        }
        fill(x + 7, y + 149, 370, 8, '#686765')
        if (i === 1 || j % 3 === 0) {
          for (let a = 0; a < 384; a += 12) fill(x + a, y + 92, 3, 66, '#777e7a')
          fill(x, y + 92, 384, 4, '#bfbdb3')
          fill(x, y + 151, 384, 16, '#b3afa5')
        }
        if (r() < 0.77) {
          let u = x + pick([15, 263])
          fill(u + 6, y + 118, 94, 62, '#25272477')
          fill(u, y + 110, 92, 60, '#c4c4b8')
          fill(u + 4, y + 114, 52, 52, '#494b4b')
          for (let a = 0; a < 51; a += 4) fill(u + 4, y + 114 + a, 52, 2, '#989c99')
          fill(u + 62, y + 118, 23, 6, '#68757a')
        }
        fill(x, y + 188, 384, 4, '#605e57')
      }
  })
  const pos = [],
    uv = [],
    idx = []
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < (row ? 23 : 22); i++) {
      const j = pick([0, 1, 2, 3]),
        floors = 2 + Math.floor(r() * 6)
      const w = 9 + r() * 1.76,
        h = floors * 3.17
      const x = row ? (row === 1 ? -1 : 1) * (99 + r() * 7) : i * 10.85 - 111
      const z = row ? i * 11 - 92 : 150 + r() * 7
      const normal = row === 0 ? -1 : row === 1 ? 1 : -1
      const paint = pick([0xc1b8aa, 0xbfbdb5, 0xb7a093, 0xb1b5b2, 0xc8b7a9])
      function add(u, y, offset, W, H, D, c, kind) {
        const t = normal * (5.21 + offset)
        k.box(x + (row ? t : u), y, z + (row ? u : t), row ? D : W, H, row ? W : D, c, kind)
      }
      add(0, h / 2 - 2, -5.21, w, h + 4, 10.4, paint, 'wall')
      add(0, h + 0.06, -5.21, w + 0.18, 0.18, 10.68, 0x8c918f)
      if (r() < 0.85) {
        add(-2, h + 0.98, -5.24, 3.5, 2.14, 5, paint, 'wall')
        add(-2, h + 2.19, -5.24, 3.88, 0.19, 5.4, pick([0x728789, 0x845350, 0x757a7a]))
        const a = x + (row ? 0 : 2),
          b = z + (row ? 2 : 0)
        k.pole(a, h + 1.28, b, 0.79, 2.14, 0x99a3a4)
        for (const y of [0.25, 1.2, 2.34]) k.pole(a, h + y, b, 0.83, 0.1, 0xd7d8d1)
        k.pole(x + 0.5, h + 1.68, z, 0.046, 3.63, 0x667376)
      }
      const width = (w - 1.19) / 2
      for (let s of [-1, 1]) {
        const u = s * (width * 0.5 + 0.2),
          o = pos.length / 3,
          texcol = (j + (r() < 0.36 ? 1 : 0)) % 4
        for (let corner of [0, 1, 3, 2]) {
          const a = u + ((corner % 2) - 0.5) * width,
            b = normal * 5.24
          pos.push(x + (row ? b : a), corner > 1 ? h : 0, z + (row ? a : b))
          uv.push((texcol + (corner % 2)) / 4, corner > 1 ? 1 : 1 - floors / 8)
        }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
      }
      for (let f = 1; f <= floors; f++) {
        const y = f * 3.17
        if (j !== 2 || f === floors) add(0, y - 0.07, 0.16, w, 0.16, 0.69, paint)
        if (r() < 0.32)
          add(
            (r() < 0.5 ? -1 : 1) * w * 0.25,
            y - 0.44,
            0.33,
            w * 0.43,
            0.09,
            1.06,
            pick([0x486c76, 0x884d48, 0x327568]),
          )
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }))
  mesh.name = '街區窗景（示意）'
  scene.add(mesh)
}
