import { canvas, PI } from './kit.js'

export function street(k) {
  const { box: B, pole: P, oval: O, bar, block, panel } = k
  const iron = 0x424c4a,
    black = 0x272c2e,
    zinc = 0x969690
  // The side gutters change to recessed grilles at regular intervals.
  const grille = canvas(384, 512, (g, w, h) => {
    g.fillStyle = '#252424'
    g.fillRect(0, 0, w, h)
    const border = (x, y, w, h) => {
      g.fillStyle = '#a0998b'
      g.fillRect(x, y, w, h)
      g.fillStyle = '#4d4a42'
      g.fillRect(x + 3, y + 3, w - 3, h - 3)
      g.fillStyle = '#746f67'
      g.fillRect(x + 3, y + 3, w - 6, h - 6)
    }
    border(3, 3, w - 6, h - 6)
    for (let y = 39; y < 475; y += 38)
      for (let x of [32, 204]) {
        g.fillStyle = '#958e80'
        g.fillRect(x, y, 146, 27)
        g.fillStyle = '#181814'
        g.fillRect(x, y, 144, 23)
        g.fillStyle = '#302e2b'
        g.fillRect(x + 4, y + 6, 140, 16)
      }
    for (let x of [16, 368])
      for (let y of [16, 496]) {
        g.fillStyle = '#353533'
        g.beginPath()
        g.arc(x, y, 8, 0, 2 * PI)
        g.fill()
        g.fillStyle = '#a59b8b'
        g.fillRect(x - 4, y - 5, 9, 9)
      }
  })
  const cover = canvas(512, 512, (g) => {
    g.translate(256, 256)
    const circle = (r, c, w) => {
      g.beginPath()
      g.arc(0, 0, r, 0, PI * 2)
      if (w) {
        g.lineWidth = w
        g.strokeStyle = c
        g.stroke()
      } else {
        g.fillStyle = c
        g.fill()
      }
    }
    circle(255, '#373632')
    circle(248, '#68655d')
    circle(232, '#312e2e', 8)
    for (let i = 0; i < 50; i++) {
      for (let j = 0; j < 5; j++) {
        let y = 100 + j * 25
        g.fillStyle = '#393936'
        g.fillRect(-6, y, 12, 19)
        g.fillStyle = '#918a78'
        g.fillRect(-7, y - 2, 10, 16)
      }
      g.rotate(PI / 25)
    }
    circle(89, '#a09885', 6)
    circle(81, '#4b4945', 4)
    g.fillStyle = '#b4afa0'
    g.textAlign = 'center'
    g.font = 'bold 48px sans-serif'
    g.fillText('雨水', 0, 15)
    for (let x of [-81, 81]) {
      g.fillStyle = '#2c2a28'
      g.fillRect(x - 7, -16, 14, 32)
    }
  })
  function decal(x, y, z, w, h, m, rot = 0) {
    const obj = panel(x, y, z, w, h, m)
    obj.rotation.set(-PI / 2, 0, rot)
    obj.material.polygonOffset = true
    obj.material.polygonOffsetFactor = -1
    obj.material.polygonOffsetUnits = -1
  }
  for (let [x, z] of [
    [-3.46, 22.8],
    [4.1, 9.6],
    [12, 27],
    [-19, 24.8],
    [-5, -32],
    [26, -30],
    [-50, 32],
    [31, 54],
    [32, 101],
  ])
    decal(x, Math.abs(x) < 27 && z >= -27 && z < 26 ? 0.027 : 0.009, z, 0.74, 0.74, cover, x)
  const palette = [0xc18a5c, 0xaa6f44, 0xc88958, 0xb27545, 0xc58a59, 0xb47645]
  for (const s of [-1, 1]) {
    for (let z of [27]) {
      const x = 7.32 * s
      P(x, 0.07, z, 0.196, 0.14, iron)
      P(x, 0.405, z, 0.105, 0.605, iron)
      P(x, 1.855, z, 0.061, 2.55, iron)
      for (let [y, r, h] of [
        [0.14, 0.16, 0.06],
        [0.24, 0.134, 0.04],
        [0.696, 0.128, 0.051],
        [0.76, 0.093, 0.13],
        [2.91, 0.079, 0.06],
        [3.01, 0.11, 0.14],
        [3.08, 0.155, 0.07],
        [3.133, 0.211, 0.066],
      ])
        P(x, y, z, r, h, y === 2.91 ? 0xba965e : black)
      for (let i = 0; i < 8; i++) {
        const a = (PI * i) / 4
        P(x + 0.105 * Math.sin(a), 0.445, z + 0.105 * Math.cos(a), 0.012, 0.43, 0x545954)
      }
      O(x, 3.435, z, 0.34, 0.345, 0.34, 0xffe8a1)
      P(x, 3.427, z, 0.359, 0.023, 0xbf904e)
      P(x, 3.775, z, 0.11, 0.053, iron)
      O(x, 3.836, z, 0.055, 0.057, 0.055, 0x937746)
      block(x, z, 0.34, 0.34)
    }
    for (let z of [29]) {
      const x = 6.9 * s
      for (let i = 0; i < 6; i++) {
        const u = x + s * (i - 2.5) * 0.082
        B(u, 0.473, z, 0.074, 0.049, 2.42, palette[i], 'wood')
        for (const j of [-0.878, 0.878]) P(u, 0.499, z + j, 0.009, 0.004, zinc)
      }
      for (let i = 0; i < 4; i++) {
        const u = x + s * (0.214 + i * 0.018),
          y = 0.64 + i * 0.105
        B(u, y, z, 0.041, 0.094, 2.42, palette[i + 1], 'wood')
        for (const j of [-0.878, 0.878]) B(u - 0.021 * s, y, z + j, 0.006, 0.018, 0.018, zinc)
      }
      for (const j of [-0.878, 0.878]) {
        const Z = z + j
        B(x, 0.42, Z, 0.56, 0.065, 0.066, iron)
        bar([x + 0.228 * s, 0.4, Z], [x + 0.309 * s, 1.01, Z], 0.031, iron)
        for (const e of [-1, 1]) {
          B(x + e * 0.178, 0.042, Z, 0.137, 0.054, 0.145, black)
          bar([x + e * 0.182, 0.067, Z], [x + e * 0.115, 0.41, Z], 0.035, iron)
          B(x + e * 0.178, 0.073, Z + 0.048, 0.027, 0.016, 0.024, zinc)
        }
        bar([x - 0.2 * s, 0.46, Z], [x - 0.18 * s, 0.683, Z], 0.025, iron)
        bar([x - 0.18 * s, 0.683, Z], [x + 0.24 * s, 0.683, Z], 0.025, iron)
        B(x, 0.689, Z, 0.41, 0.034, 0.068, 0x9a6245, 'wood')
      }
      B(x, 0.323, z, 0.064, 0.066, 1.81, black)
      block(6.87 * s, z, 0.67, 2.6)
    }
    // Continue the imported gutters from their south end to the running track.
    const x = 7.03 * s
    B(x, 0.004, 28, 0.74, 0.008, 6, 0x424344)
    for (let j = 0; j < 5; j++) {
      const z = 25.6 + 1.2 * j
      B(x, 0.022, z, 0.74, 0.04, 1.18, [0xb4b2a9, 0xaaa9a4, 0x9f9e99, 0xb5b5ad][j % 4], 'wall')
      if (j % 4 === 0) decal(x, 0.047, z, 0.39, 0.53, grille)
    }
  }
  for (let x of [-21, 11.7, 14.7, 17.7, 20.7]) {
    B(x, 0.073, -10.97, 1.58, 0.114, 0.145, 0xd4b05c)
    for (let dx of [-0.59, -0.22, 0.22, 0.59]) B(x + dx, 0.077, -10.97, 0.18, 0.123, 0.148, black)
  }
}
