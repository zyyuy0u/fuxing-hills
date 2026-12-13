import * as T from 'three'
// Contact silhouettes for animated objects, independent of the cached static depth map.
export function groundShadow(parent, kind) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const ctx = c.getContext('2d'),
    tex = new T.CanvasTexture(c)
  const geo = new T.PlaneGeometry(1.32, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2)
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
      color: 0x081227,
    }),
  )
  mesh.position.y = 0.06
  parent.add(mesh)
  let last = -1
  function paint(step) {
    ctx.clearRect(0, 0, 128, 256)
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'white'
    ctx.fillStyle = 'white'
    function line(x, y, X, Y, w) {
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(x, 256 - y)
      ctx.lineTo(X, 256 - Y)
      ctx.stroke()
    }
    if (kind === 'bike') {
      line(15, 44, 113, 45, 30)
      line(39, 58, 78, 58, 43)
      line(74, 39, 99, 133, 17)
      line(76, 136, 112, 127, 13)
    } else {
      line(64, 206, 64, 222, 27)
      line(64, 144, 64, 185, 46)
      for (let s of [-1, 1]) {
        const swing = Math.sin(step) * s
        line(64 + 9 * s, 133, 64 + 10 * s, 77 + swing * 13, 16)
        line(64 + 10 * s, 77 + swing * 13, 64 + 12 * s + swing * 7, 13 + swing * 9, 14)
        line(64 + 21 * s, 188, 64 + 26 * s - swing * 8, 119 - swing * 9, 11)
      }
    }
    tex.needsUpdate = true
  }
  paint(0)
  return (sun, t, speed, show) => {
    mesh.visible = show
    if (!show) return
    const ang = Math.atan2(sun.x, sun.z)
    mesh.rotation.y = ang - parent.rotation.y
    mesh.scale.z = Math.min(2.4, (1.89 * Math.hypot(sun.x, sun.z)) / sun.y)
    mesh.material.opacity = sun.y < 20 ? 0.16 : 0.49
    const step = speed ? Math.round(t * Math.min(16, Math.abs(speed) * 3.8) * 3) / 3 : 0
    if (kind !== 'bike' && last !== step) {
      paint(step)
      last = step
    }
  }
}
