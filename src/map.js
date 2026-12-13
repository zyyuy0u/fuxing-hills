import { spots, buildings, doors } from './layout.js'
const road = [
  [
    [-82, -83],
    [-82, 135],
    [90, 135],
    [90, -82],
    [-82, -82],
  ],
  [
    [-83, 29],
    [-53, 29],
    [-53, 17],
    [4, 17],
  ],
  [
    [1, -39],
    [1, 40],
    [-23, 40],
    [-23, 126],
  ],
  [
    [1, 25],
    [57, 25],
    [57, 104],
  ],
  [
    [-62, -8],
    [64, -8],
    [64, -36],
  ],
  [
    [-60, -9],
    [-60, 41],
    [-23, 41],
  ],
  [
    [0, -39],
    [38, -39],
  ],
  [
    [0, -33],
    [-43, -33],
    [-43, -7],
  ],
  [
    [0, 4],
    [-15, 4],
  ],
  [
    [0, 4],
    [14, 4],
  ],
  [
    [33, 25],
    [33, 127],
  ],
  [
    [53, 64],
    [33, 64],
  ],
]
let base
function drawBase() {
  base = document.createElement('canvas')
  base.width = base.height = 1440
  const g = base.getContext('2d')
  g.fillStyle = '#273b43'
  g.fillRect(0, 0, 1440, 1440)
  g.translate(720, 720)
  g.scale(5, 5)
  g.translate(0, -27)
  for (let i = -145; i < 176; i += 17) {
    g.fillStyle = '#41525a'
    g.fillRect(i, -131, 14, 41)
    g.fillRect(i, 143, 14, 34)
    g.fillRect(-137, i, 44, 14)
    g.fillRect(99, i, 46, 14)
  }
  g.fillStyle = '#405857'
  g.fillRect(-75, -73, 159, 202)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  for (let arr of road) {
    g.beginPath()
    for (let [x, z] of arr) g.lineTo(x, z)
    g.strokeStyle = '#8d9c9f'
    g.lineWidth = 7
    g.stroke()
    g.strokeStyle = '#bcc6c6'
    g.lineWidth = 5.3
    g.stroke()
  }
  g.fillStyle = '#467981'
  g.beginPath()
  g.roundRect(-18, 32, 46, 90, 23)
  g.fill()
  g.strokeStyle = '#a0c9cf'
  g.lineWidth = 0.7
  g.stroke()
  g.fillStyle = '#326652'
  g.beginPath()
  g.roundRect(-13, 37, 36, 80, 18)
  g.fill()
  for (let z of [59, 76, 93]) {
    g.strokeRect(-8, z - 7, 26, 14)
    g.beginPath()
    g.arc(5, z, 2.2, 0, 7)
    g.stroke()
  }
  for (let [, x, z, w, d] of buildings) {
    g.fillStyle = '#23333b'
    g.fillRect(x - w / 2 - 1, z - d / 2 + 1, w + 1, d)
    g.fillStyle = '#79878b'
    g.fillRect(x - w / 2, z - d / 2, w, d)
    g.strokeStyle = '#9eacae'
    g.strokeRect(x - w / 2, z - d / 2, w, d)
  }
  g.fillStyle = '#bfcacc'
  g.fillRect(-4.5, -19.9, 9, 11.1)
  g.fillStyle = '#405857'
  for (const x of [-8.7, 8.7]) g.fillRect(x - 1.32, 6.93, 2.64, 15.14)
  g.strokeStyle = '#91a197'
  g.lineWidth = 0.24
  for (let j = 0; j < 9; j++) {
    g.beginPath()
    g.moveTo(-5.25, -12 + 0.36 * j)
    g.lineTo(5.25, -12 + 0.36 * j)
    g.stroke()
  }
}
export function map(cv, p, target, collected, large = false, pick = 0) {
  if (!base) drawBase()
  const g = cv.getContext('2d'),
    w = cv.width,
    h = cv.height,
    s = large ? h / 223 : w / 118
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, w, h)
  g.save()
  g.translate(w / 2, h / 2)
  g.scale(s, s)
  if (large) g.translate(0, -27)
  else {
    g.rotate(-p.yaw)
    g.translate(-p.x, -p.z)
  }
  g.drawImage(base, -144, -117, 288, 288)
  function dot(x, z, r, bg, bd = '#152930') {
    g.beginPath()
    g.arc(x, z, r, 0, Math.PI * 2)
    g.fillStyle = bg
    g.fill()
    g.lineWidth = 0.67
    g.strokeStyle = bd
    g.stroke()
  }
  if (large) {
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = 'bold 3.55px sans-serif'
    for (const [i, [name, x, z, r, d]] of buildings.entries()) {
      if (i === 6 || i === 15) continue
      g.save()
      g.translate(x, z)
      g.fillStyle = '#fff'
      g.shadowColor = '#0a151e'
      g.shadowBlur = 4
      if (d > r) g.rotate(Math.PI / 2)
      g.fillText(name, 0, 0)
      g.restore()
    }
  }
  if (target) {
    g.beginPath()
    g.moveTo(p.x, p.z)
    g.lineTo(target.x, target.z)
    g.strokeStyle = '#ffd252'
    g.lineWidth = 1.2
    g.setLineDash([2.3, 1.6])
    g.stroke()
    g.setLineDash([])
  }
  if (target && target.i == null) dot(target.x, target.z, 3.45, '#ffcf46')
  for (let a of spots) {
    const active = large ? pick === a.i : target === a
    if (!large && !active) {
      dot(a.x, a.z, 1.75, collected[a.i] ? '#4ae49d' : '#fff')
      continue
    }
    dot(a.x, a.z, active ? 4.45 : 3.85, active ? '#ffcc44' : collected[a.i] ? '#54edae' : '#ecf6fa')
    g.save()
    g.translate(a.x, a.z)
    if (!large) g.rotate(p.yaw)
    g.fillStyle = '#14272f'
    g.font = '900 4.6px Arial'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(a.i + 1, 0, 0.37)
    g.restore()
  }
  if (!large) {
    for (const a of doors) {
      g.fillStyle = '#76e5df'
      g.fillRect(a.x - 1.2, a.z - 1.2, 2.4, 2.4)
    }
  }
  g.translate(p.x, p.z)
  g.rotate(p.yaw)
  g.beginPath()
  g.moveTo(0, 0)
  g.arc(0, 0, 24, -2.15, -1)
  g.closePath()
  g.fillStyle = '#abedff46'
  g.fill()
  g.beginPath()
  g.moveTo(0, -5.6)
  g.lineTo(4, 4.2)
  g.lineTo(0, 2.6)
  g.lineTo(-4, 4.2)
  g.closePath()
  g.strokeStyle = 'white'
  g.lineWidth = 0.94
  g.fillStyle = '#10bde2'
  g.shadowColor = '#011524'
  g.shadowBlur = 6
  g.fill()
  g.stroke()
  g.restore()
}
