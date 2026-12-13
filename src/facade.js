import * as T from 'three'
import { canvas, PI } from './kit.js'

// Two batches across all elevations. Window interiors, curtains and reflected
// surroundings share one atlas, independent of the campus placement seed.
export function facades(k) {
  let seed = 5562
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function gradient(g, x, y, w, h, colors) {
    const grad = g.createLinearGradient(x, y, x, y + h)
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c))
    g.fillStyle = grad
    g.fillRect(x, y, w, h)
  }
  const windows = canvas(1024, 1024, (g) => {
    for (let j = 0; j < 8; j++) {
      g.save()
      g.translate((j % 2) * 512, Math.floor(j / 2) * 256)
      g.beginPath()
      g.rect(0, 0, 512, 256)
      g.clip()
      gradient(g, 0, 0, 512, 256, ['#1b2529', '#455154', '#303b41', '#16222a'])
      // Inside wall, opposite clerestory, desks and underlit ceiling.
      for (let x = -20; x < 550; x += 69) {
        g.fillStyle = j % 2 ? '#6b8287' : '#475964'
        g.fillRect(x, 80, 62, 77)
        g.fillStyle = '#263135'
        g.fillRect(x, 96, 65, 4)
        g.fillRect(x + 31, 80, 3, 77)
        g.fillRect(x + 3, 177, 49, 41)
        g.fillStyle = '#746550'
        g.fillRect(x, 174, 57, 6)
      }
      for (let x = -68; x < 512; x += 186) {
        g.fillStyle = [1, 3, 5].includes(j) ? '#d7e7db' : '#647171'
        g.fillRect(x, 32, 118, 6)
        g.fillRect(x + 45, 57, 66, 3)
      }
      if (j < 6)
        for (const side of [1, -1]) {
          g.save()
          if (side < 0) {
            g.translate(512, 0)
            g.scale(-1, 1)
          }
          const width = j === 2 ? 256 : 12 + rand() * rand() * 265
          for (let a = 0; a < width; a++) {
            const val = Math.floor(116 + 23 * Math.sin(a * 0.37) + 14 * Math.cos(a * 0.135) + rand() * 4)
            g.fillStyle = 'rgb(' + val + ',' + (val + 7) + ',' + (j % 2 ? val + 5 : val + 15) + ')'
            g.fillRect(a, 0, 1, 240 + 3 * Math.cos(a * 0.37))
          }
          g.restore()
        }
      if (j === 6) {
        gradient(g, 0, 0, 512, 256, ['#354650', '#596c77', '#485a62', '#3b4b56'])
        for (let x of [39, 68, 427, 455]) {
          g.fillStyle = '#28373e9e'
          g.fillRect(x, 0, 14, 256)
          g.fillStyle = '#c5d3d69e'
          g.fillRect(x + 13, 0, 3, 256)
        }
      }
      // Weathered glass. Keep reflections low-contrast in the shaded galleries.
      gradient(g, 0, 0, 512, 256, ['#91bde041', '#87c0d246', '#b8d3db32', '#34434934', '#24293222'])
      if (j !== 6)
        for (let x = -15; x < 512; x += 94) {
          g.fillStyle = '#8f9c983f'
          g.fillRect(x, 102, 14, 132)
          for (let y = 101; y < 235; y += 56) {
            g.fillRect(x, y, 94, 13)
            g.fillStyle = '#0e212226'
            g.fillRect(x, y + 13, 94, 26)
            g.fillStyle = '#9ca49e42'
          }
        }
      if (j !== 6 && j !== 3 && j !== 1)
        for (let x = rand() * 470 - 75; x < 620; x += 283) {
          const y = 140 + rand() * 73
          g.fillStyle = '#1d34336e'
          g.fillRect(x, y, 11, 135)
          for (let n = 0; n < 800; n++) {
            const a = rand() * PI * 2,
              r = Math.sqrt(rand()) * 94
            g.fillStyle = ['#1a333551', '#243c315a', '#67805e37'][n % 3]
            g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 7, 9)
          }
        }
      for (let n = 0; n < 1300; n++) {
        g.fillStyle = n % 2 ? '#ecdcd41b' : '#1b293512'
        g.fillRect(rand() * 512, rand() * 256, 1, 1 + rand() ** 9 * 28)
      }
      gradient(g, 0, 0, 512, 50, ['#080c17b4', '#080c173a', '#080c1700'])
      gradient(g, 0, 220, 512, 36, ['#181b2200', '#131a2080'])
      g.restore()
    }
  })
  const wash = canvas(512, 128, (g) => {
    gradient(g, 0, 0, 512, 128, ['#2d2017a9', '#2f23182c', '#3e2c140c', '#38201100'])
    for (let i = 0; i < 380; i++) {
      const x = rand() * 512,
        h = rand() ** 3 * 111
      gradient(g, x, 0, 2 + rand() * 5, h, ['#33261531', '#51391800'])
    }
  })
  function batch(material, name) {
    const p = [],
      uv = [],
      ix = [],
      n = [],
      color = []
    function add(x, y, z, w, h, ry = 0, cell = null, tone = 1) {
      const a = Math.sin(ry),
        b = Math.cos(ry),
        start = p.length / 3
      const flip = cell !== 6 && Math.sin(x * 1.8 + y * 2.5 + z * 0.9) > 0
      for (let [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        p.push(x + (u - 0.5) * w * b, y + (v - 0.5) * h, z - (u - 0.5) * w * a)
        n.push(a, 0, b)
        color.push(tone, tone, tone)
        if (cell === null) uv.push(u, v)
        else
          uv.push(
            ((cell % 2) + 0.009 + (flip ? 1 - u : u) * 0.982) * 0.5,
            (3 - Math.floor(cell / 2) + 0.016 + v * 0.968) * 0.25,
          )
      }
      ix.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
    function flush() {
      const geo = new T.BufferGeometry()
      for (const [key, a, size] of [
        ['position', p, 3],
        ['uv', uv, 2],
        ['normal', n, 3],
        ['color', color, 3],
      ])
        geo.setAttribute(key, new T.Float32BufferAttribute(a, size))
      geo.setIndex(ix)
      const mesh = new T.Mesh(geo, material)
      mesh.receiveShadow = !material.transparent
      mesh.name = name
      k.scene.add(mesh)
    }
    return { add, flush }
  }
  const glass = batch(
    new T.MeshPhongMaterial({
      map: windows,
      vertexColors: true,
      envMap: k.scene.background,
      combine: T.MixOperation,
      reflectivity: 0.063,
      shininess: 32,
      specular: 0x3e4144,
    }),
    '教室與電梯窗',
  )
  const patina = batch(
    new T.MeshBasicMaterial({ map: wash, transparent: true, depthWrite: false }),
    '簷下水痕',
  )
  function pane(x, y, z, w, h, a = 0, cell = Math.floor(rand() * 6), tone = 1) {
    glass.add(x, y, z, w, h, a, cell, tone)
  }
  function stain(x, y, z, w, h, a = 0) {
    patina.add(x, y - h / 2, z, w, h, a)
  }
  return {
    pane,
    stain,
    flush() {
      glass.flush()
      patina.flush()
    },
  }
}

function noticeMap(title) {
  return canvas(1024, 448, (g) => {
    g.fillStyle = '#284f4c'
    g.fillRect(0, 0, 1024, 448)
    g.fillStyle = '#173a37'
    g.fillRect(0, 0, 1024, 56)
    g.font = 'bold 32px sans-serif'
    g.fillStyle = '#f3e9d1'
    g.fillText(title, 28, 40)
    g.font = '18px sans-serif'
    g.fillText('臺北市立復興高級中學', 809, 36)
    const offset = title.charCodeAt(0) % 7
    for (let j = 0; j < 7; j++) {
      const column = (j + offset) % 7
      const large = column === 0 || column === 4
      for (let i = 0; i < (large ? 1 : 2); i++) {
        g.save()
        g.translate(24 + j * 140, 80 + i * 177)
        g.rotate(Math.sin(j * 3 + i) * 0.034)
        const h = large ? 298 : 150
        g.shadowColor = '#0f1d1d'
        g.shadowBlur = 5
        g.shadowOffsetY = 3
        g.fillStyle = ['#efede1', '#f9edce', '#e6edec', '#efdfc9', '#b1d5d7'][(column + 3 * i) % 5]
        g.fillRect(0, 0, 122, h)
        g.shadowColor = 'transparent'
        g.fillStyle = '#37474b'
        g.font = 'bold 15px sans-serif'
        g.fillText(
          ['社團成果展', '學習資源', '閱讀心得', '校園生活', '藝文季', '志工招募', '借閱須知'][
            (column + i) % 7
          ],
          12,
          27,
        )
        if (large) {
          g.fillStyle = ['#317183', '#c56945', '#338373', '#473f67'][(j + column) % 4]
          g.fillRect(9, 39, 104, 145)
          g.fillStyle = '#ffe5aa'
          g.beginPath()
          g.arc(60, 97, 36, 0, PI * 2)
          g.fill()
          g.fillStyle = '#293f4c'
          g.beginPath()
          g.moveTo(9, 170)
          g.lineTo(83, 81)
          g.lineTo(113, 151)
          g.lineTo(113, 184)
          g.lineTo(9, 184)
          g.fill()
        }
        g.fillStyle = '#686457'
        for (let t = 0; t < 10; t++)
          g.fillRect(11, (large ? 198 : 37) + 9 * t, 88 + 11 * Math.sin(t * 4 + j), 2)
        g.fillStyle = '#ae4328'
        g.fillRect(59, 3, 6, 6)
        g.restore()
      }
    }
  })
}

export function notice(k, x, y, z, a, title) {
  const s = Math.sin(a),
    c = Math.cos(a)
  k.box(x, y, z, 3.12, 1.44, 0.11, 0x999997, 'plain', a)
  k.panel(x + s * 0.06, y, z + c * 0.06, 3.02, 1.33, noticeMap(title), a)
  for (const h of [-0.7, 0.7]) k.box(x, y + h, z, 3.18, 0.044, 0.19, 0xe1ded4, 'plain', a)
  for (const t of [-1.53, 0, 1.53])
    k.box(x + c * t + 0.09 * s, y, z - s * t + 0.09 * c, 0.026, 1.4, 0.043, 0xb7b3ab, 'plain', a)
}
