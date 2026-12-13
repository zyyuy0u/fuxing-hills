import * as T from 'three'
import { canvas, PI } from './kit.js'
import grass from '../media/grass_ground.webp'

// East-facing library entrance and the two-tree plaza. The upper strip of
// shaded windows and the stair rail proportions follow the 2023 project photos.
export function reading(k) {
  const { scene, box: B, bar, panel, pole: P, block } = k
  const pearl = 0xf0efeb,
    tile = 0xdac5bd,
    metal = 0xa2afb1,
    dark = 0x444d4f
  const sides = [-1, 1],
    zMid = 6
  const face = (y, z, s, h, t, c, kind, x = -15.76) => B(x, y, z, t, h, s, c, kind)
  let seed = 3861
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  // Recessed doors, opaque transom and two reflecting glass sidelights.
  B(-15.93, 5.47, 6, 0.39, 10.94, 15.98, tile, 'brick')
  block(-15.9, 6, 0.44, 16, true)
  face(2.06, 6, 4.81, 2.84, 0.22, 0xf7f0df, 'wall', -15.65)
  const reflection = canvas(1024, 512, (g, w, h) => {
    const shade = g.createLinearGradient(0, 0, 25, h)
    shade.addColorStop(0, '#425e68')
    shade.addColorStop(0.44, '#7397a0')
    shade.addColorStop(0.67, '#536565')
    shade.addColorStop(1, '#27343a')
    g.fillStyle = shade
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 15; i++) {
      g.fillStyle = '#e2e6d94a'
      g.fillRect(i * 74, 30, 14, 421)
      g.fillStyle = '#23353d83'
      g.fillRect(i * 74 + 14, 92, 60, 86)
      g.fillStyle = '#3547468a'
      g.fillRect(i * 74 + 14, 207, 60, 94)
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#162f3677'
      g.fillRect(0, 70 + i * 115, w, 11)
      g.fillStyle = '#d6cfaf30'
      g.fillRect(0, 87 + i * 115, w, 8)
    }
    for (let j = 0; j < 2; j++) {
      const x = 206 + 614 * j
      g.fillStyle = '#191b2064'
      g.fillRect(x, 141, 26, 248)
      for (let i = 0; i < 1500; i++) {
        const a = random() * PI * 2,
          r = Math.sqrt(random()) * 186
        g.fillStyle = ['#2843406e', '#354d3b73', '#5f6c4480', '#293c4350'][i % 4]
        g.beginPath()
        g.ellipse(
          x + r * Math.cos(a),
          82 + r * Math.sin(a),
          random() * 13,
          random() * 17,
          random() * PI,
          0,
          2 * PI,
        )
        g.fill()
      }
    }
    g.fillStyle = '#17222d48'
    g.fillRect(0, 0, w, h)
  })
  panel(-15.525, 2.064, 6, 4.43, 2.568, reflection, PI / 2)
  for (const dz of [-2.21, -1.13, 0, 1.13, 2.21])
    face(2.052, 6 + dz, 0.068, 2.61, 0.102, 0xbfc4be, 'plain', -15.488)
  for (const y of [0.796, 1.006, 2.918, 3.35])
    face(y, 6, 4.55, y === 1.006 ? 0.156 : 0.069, 0.102, 0xc9cac1, 'plain', -15.482)
  for (const s of sides) {
    const z = zMid + s * 0.126
    P(-15.32, 1.804, z, 0.022, 0.426, pearl)
    for (const y of [1.628, 1.976]) B(-15.427, y, z, 0.227, 0.036, 0.04, 0xb4aa90)
    face(1.834, 6 + s * 1.186, 1.973, 0.098, 0.036, 0xc8e0d5, 'plain', -15.46)
  }
  // Stone frame and raised lettering on the door header.
  face(3.968, 6, 5.59, 1.054, 0.352, 0x796b5f, 'wall', -15.5)
  face(3.968, 6, 5.462, 0.91, 0.072, 0x344c4e, 'plain', -15.3)
  const name = canvas(1536, 256, (g, w, h) => {
    g.fillStyle = '#fff6dc'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '900 152px "Noto Serif TC",serif'
    g.fillText('圖   書   館', w / 2, 101)
    g.font = 'bold 36px sans-serif'
    g.fillStyle = '#e7ce98'
    g.fillText('F U X I N G    •    L I B R A R Y', w / 2, 217)
    for (let x of [78, 1210]) g.fillRect(x, 122, 248, 4)
  })
  panel(-15.25, 3.967, 6, 5.41, 0.89, name, PI / 2)
  B(-15.222, 4.627, 6, 1.452, 0.146, 5.99, 0xd5cbbd, 'wall')
  B(-14.511, 4.593, 6, 0.094, 0.191, 6.02, 0xb9b4a7)
  for (const s of sides) {
    const z = 6 + 2.82 * s
    face(2.28, z, 0.39, 4.57, 0.538, 0xebe4d9, 'wall', -15.55)
    block(-15.48, z, 0.57, 0.392, true)
    face(2.45, z, 0.215, 0.448, 0.119, 0x465a5c, 'plain', -15.217)
    face(2.454, z, 0.192, 0.326, 0.09, 0xfff5bc, 'plain', -15.166)
    B(-14.992, 4.556, 6 + 1.52 * s, 0.16, 0.043, 1.162, 0xfff4d9)
    // Main ground level recess, seating and column caps
    const mid = 6 + 5.465 * s
    face(1.795, mid, 4.91, 3.59, 0.165, 0xc2aea9, 'brick', -15.692)
    face(0.377, mid, 4.945, 0.754, 0.35, 0xf0eadd, 'wall', -15.556)
    face(0.795, mid, 4.955, 0.085, 0.418, 0xf2f1ea, 'pave', -15.54)
    face(2.26, 6 + 7.7 * s, 0.48, 4.52, 0.72, 0xe7ded0, 'wall', -15.516)
    for (let j = 0; j < 7; j++)
      face(4.525 - 0.053 * j, 6 + 7.7 * s, 1.12 - 0.085 * j, 0.059, 0.72, 0xe7ded0, 'wall', -15.516)
    block(-15.48, 6 + 7.7 * s, 0.662, 0.472, true)
    const seatZ = 6 + 5.308 * s
    B(-15.024, 0.22, seatZ, 0.638, 0.443, 3.62, 0xe4dfd6, 'wall')
    for (let j = 0; j < 9; j++)
      B(-15.026, 0.464, seatZ + (j - 4) * 0.4, 0.676, 0.07, 0.395, 0xfffdf8, 'pave')
    block(-15.024, seatZ, 0.68, 3.61)
    const zPipe = 6 + 7.257 * s
    P(-15.495, 2.362, zPipe, 0.062, 4.724, 0xaaafa3)
    for (let j = 0; j < 5; j++) P(-15.495, 0.546 + j * 0.925, zPipe, 0.083, 0.042, metal)
  }

  // Reference architecture has mint horizontal sunbreaks, grey fins and a
  // continuous course of pale pink tile between levels.
  for (const y of [6.39, 9.51]) {
    face(y, 6, 15.99, 2.307, 0.22, 0x304b55, 'plain', -15.654)
    face(y - 1.211, 6, 16.015, 0.141, 0.544, 0xc4b8ad, 'wall', -15.459)
    face(y + 1.219, 6, 16.037, 0.2, 0.666, 0xd5c1b9, 'brick', -15.442)
    for (let j = 0; j < 14; j++) {
      const z = -1.8 + ((j + 0.5) * 15.6) / 14
      const glass = [0x49616a, 0x557581, 0x3c5e64, 0x50646e, 0x3e5d65]
      face(y, z, 1.055, 2.191, 0.053, glass[j % 5], 'plain', -15.509)
      face(y + 0.664, z, 1.045, 0.697, 0.052, 0x6d878c, 'plain', -15.46)
      face(y + 0.306, z, 1.101, 0.047, 0.127, 0xbdc6be, 'plain', -15.4)
      face(y, z, 0.037, 2.17, 0.112, metal, 'plain', -15.43)
      for (let i = 0; i < 5; i++) {
        face(y - 0.878 + i * 0.296, z, 1.11, 0.095, 0.27, 0x658784, 'plain', -15.235)
        face(y - 0.855 + i * 0.296, z, 1.113, 0.028, 0.278, 0xb4c9c3, 'plain', -15.23)
      }
    }
    for (let j = 0; j <= 14; j++) {
      const z = -1.8 + (j * 15.6) / 14
      face(y, z, 0.132, 2.425, 0.619, 0xdeddd5, 'wall', -15.347)
      face(y, z, 0.117, 2.451, 0.104, 0xe1e8dd, 'plain', -15.057)
    }
  }
  face(4.879, 6, 16.057, 0.567, 0.84, 0xdac3b8, 'brick', -15.49)
  face(11.384, 6, 16.125, 1.033, 0.948, 0xd8c0b7, 'brick', -15.557)
  face(11.963, 6, 16.347, 0.113, 1.069, 0x90877b, 'wall', -15.589)

  // Five steps. Keep the top profile in sync with heightAt().
  for (let j = 0; j < 5; j++) {
    const x = -14 - 0.3 * j,
      y = 0.14 * (j + 1)
    B(x - 0.15, y / 2, 6, 0.3, y, 5.01, 0xc3beb4, 'pave')
    B(x - 0.047, y + 0.002, 6, 0.039, 0.008, 4.913, 0x807c72)
    B(x - 0.096, y + 0.002, 6, 0.026, 0.007, 4.913, 0x8f8b84)
    B(x + 0.002, y - 0.039, 6, 0.011, 0.057, 4.912, 0xe8e4d3)
  }
  B(-15.75, 0.35, 6, 0.5, 0.7, 5, 0xcec9bd, 'pave')
  for (const s of sides) {
    const z = 6 + 2.5 * s
    for (let j = 0; j <= 5; j++) {
      let x = -13.938 - 0.291 * j,
        y = 0.908 + j * 0.14
      B(x, y * 0.433, z, 0.277, 0.87 * y, 0.161, 0xd2c8b5, 'wall')
      if (j % 2 === 0) P(x, y * 0.5, z, 0.029, y, metal)
    }
    for (const h of [0.795, 0.956]) bar([-13.86, h, z], [-15.503, h + 0.78, z], 0.042, metal)
    block(-14.64, z, 1.894, 0.168)
  }

  // Inlaid 60 cm tile module in the garden. Preserve the existing circular
  // mesh and edge stones, replacing the solid fill with the turf texture.
  const lawn = scene.children.find((o) => o.geometry?.type === 'CircleGeometry' && o.position.x === -14)
  if (lawn) {
    const turf = new T.TextureLoader().load(grass)
    turf.colorSpace = T.SRGBColorSpace
    turf.wrapS = turf.wrapT = T.RepeatWrapping
    turf.repeat.set(3.2, 3.2)
    turf.anisotropy = 4
    lawn.material.map = turf
    lawn.material.color.set(0xc8ffb2).multiplyScalar(1.89)
    lawn.material.needsUpdate = true
  }
  for (let i = 0; i < 13; i++) B(-15.945 + i * 0.6, 0.029, 6, 0.013, 0.008, 14.99, 0x847e73, 'wall')
  for (let i = 0; i < 25; i++) B(-11.846, 0.03, -1.2 + i * 0.6, 8.182, 0.008, 0.016, 0x847e73, 'wall')
  // Stone path and fallen leaves beneath the crowns.
  for (let ix = 0; ix < 10; ix++)
    for (let iz = 0; iz < 4; iz++) {
      B(
        -13.7 + 0.6 * ix,
        0.046,
        5.1 + 0.6 * iz,
        0.592,
        0.017,
        0.592,
        [0xe5e3da, 0xf3eee6, 0xebe9e0][(ix + iz) % 3],
        'pave',
      )
    }
  for (let row = 0; row < 4; row++) {
    const z = 5.1 + 0.6 * row
    const l = Math.sqrt(7.27 ** 2 - (z - 9) ** 2) - 6 + 0.12
    B(-8 + l * 0.5, 0.046, z, l - 0.008, 0.017, 0.592, 0xece9df, 'pave')
  }
  for (let j = 0; j < 120; j++) {
    const a = PI * random() * 0.5,
      r = Math.sqrt(random()) * 7.04
    const x = -14 + Math.cos(a) * r,
      z = 9 - Math.sin(a) * r
    const shade = [0x859142, 0xb68837, 0x8d6e31, 0x647132, 0xd3a557, 0x607732][j % 6]
    const y = Math.abs(z - 6) < 1.2 ? 0.059 : 0.047
    B(x, y, z, 0.026 + random() * 0.044, 0.006, 0.013 + random() * 0.019, shade, 'plain', random() * PI)
  }
  // Recessed drain along the edge of the stone paving.
  B(-13.89, 0.055, 6, 0.178, 0.011, 4.983, 0x4a504d)
  for (let i = 0; i < 94; i++) B(-13.89, 0.063, 3.53 + i * 0.053, 0.176, 0.009, 0.028, 0xa2a7a5)
  for (let s of sides) B(-13.89 + s * 0.081, 0.064, 6, 0.019, 0.012, 4.987, 0xb0ac9e)
  // Side railing infill along the accessible approach.
  for (const x of [-9.2, -7.6]) {
    for (let i = 0; i < 22; i++) P(x, 0.626, -0.305 - i / 3, 0.014, 0.848, 0xb8bdbb)
    for (const y of [0.203, 0.72]) B(x, y, -3.8, 0.044, 0.031, 7.04, 0xb5b5a9)
  }
  B(-8.4, 0.017, -3.81, 1.75, 0.034, 7.11, 0xdadad3, 'pave')
  // Library notice panels by the stairs, with the reading-room level.
  for (const s of sides) {
    const z = 6 + 5.29 * s
    const poster = canvas(640, 380, (g, w, h) => {
      g.fillStyle = s > 0 ? '#344e54' : '#dcd8bc'
      g.fillRect(0, 0, w, h)
      g.fillStyle = s > 0 ? '#f8f5dd' : '#233c3a'
      g.textAlign = 'left'
      g.textBaseline = 'middle'
      g.font = '900 68px sans-serif'
      g.fillText(s > 0 ? '閱 讀 北 投' : '圖書館索引', 36, 65)
      g.font = '31px sans-serif'
      if (s > 0) {
        g.fillText('山 城 書 展     F U X I N G', 42, 153)
        for (let j = 0; j < 22; j++) {
          g.fillStyle = ['#f1ca73', '#cc6858', '#f9eacc', '#739f98'][j % 4]
          g.fillRect(42 + j * 25, 204 + random() * 56, 21, 180)
        }
      } else {
        ;['3F      自習室    ・    雲端教室', '2F      閱覽區    ・    期刊區', '1F      書庫'].forEach(
          (t, j) => {
            g.fillRect(40, 134 + j * 76, 553, 2)
            g.fillText(t, 42, 178 + j * 76)
          },
        )
      }
    })
    face(2.319, z, 2.423, 1.492, 0.072, dark, 'plain', -15.541)
    panel(-15.495, 2.32, z, 2.317, 1.397, poster, PI / 2)
  }
}
