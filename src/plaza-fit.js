// Both glTFs share one local frame. The caller places the group at (0, .018, -12).
// Keep the full library and auditorium from the playable campus. The photo study
// only contains detached frontage strips for those buildings.
export function fitPlaza(plaza, garden) {
  for (const child of [...plaza.children]) {
    if (['Library_Glazing', 'Auditorium_Fragment'].includes(child.userData.section)) {
      child.removeFromParent()
    }
  }
  plaza.name = '復興大樓與中央廣場'
  garden.name = '中央廣場花台'
}

// Collision rectangles in world metres. The stair and ramp grades are handled
// by the movement controller. A low planter blocks feet but not the camera.
export function plazaBlocks({ block }) {
  const rect = (l, r, a, b, tall = false) => block((l + r) / 2, (a + b) / 2, r - l, b - a, tall)
  for (const side of [-1, 1]) {
    block(side * 28.75, -18.02, 48.5, 12.18, true)
    block(side * 8.7, 14.5, 2.64, 15.14)
  }
  // Back of the stair hall and the projecting stair landing at the rear.
  rect(-5.22, 5.22, -27.12, -20.02, true)
  rect(-10.97, -7.74, -12.12, -10.02, true)
  rect(5.54, 9.66, -11.25, -8.39)
  block(-5.86, -11.17, 0.18, 0.18) // Globe lamp by the lift
}

// Leave a 54 m × 53 m opening for SM_Ground to avoid depth fighting at
// shallow viewing angles. Keep the surrounding road UVs in world space.
export function plazaRoad({ box: B }) {
  const strip = (x, z, w, d) => B(x, -0.2, z, w, 0.4, d, 0xd6dae0, 'road')
  strip(-45.5, 27, 37, 211)
  strip(57.5, 27, 61, 211)
  strip(0, -52.75, 54, 51.5)
  strip(0, 79.25, 54, 106.5)
  // Bridge the pavement transition with precast covers and inset steel drains.
  function channel(x, z, length, alongZ = false) {
    function part(u, v, y, w, d, h, c, kind) {
      if (alongZ) B(x + v, y, z + u, d, h, w, c, kind)
      else B(x + u, y, z + v, w, h, d, c, kind)
    }
    const count = Math.round(length / 0.9),
      span = length / count
    part(0, 0, 0, length, 0.36, 0.044, 0x494746)
    for (let i = 0; i < count; i++) {
      const u = span * (i + 0.5) - length / 2
      part(u, 0, 0.008, span - 0.008, 0.346, 0.043, i % 2 ? 0xc8b9a9 : 0xbdb3aa, 'wall')
      if (i % 6 !== 2) continue
      part(u, 0, 0.03, 0.49, 0.296, 0.008, 0x222423)
      for (let j = -5; j <= 5; j++) part(u + 0.042 * j, 0, 0.036, 0.021, 0.282, 0.009, 0x6f706c)
    }
  }
  channel(0, 26, 54)
  for (const s of [-1, 1]) {
    channel(s * 16.34, -27, 21.32)
    channel(s * 27, 7.25, 37.1, true)
  }
}
