import { plazaBlocks, plazaRoad } from './plaza-fit.js'
import { parking } from './parking.js'
import { street } from './street.js'
import { hills } from './hills.js'
import { entrance } from './entrance.js'
import { reading } from './reading.js'
import * as T from 'three'
import { kit, PI, canvas } from './kit.js'
import { greenery } from './green.js'
import { architecture } from './buildings.js'
import { sports } from './sports.js'
import { bounds } from './layout.js'
export const heightAt = (x) => Math.max(-1.8, Math.min(0, (x + 64) * 0.45))
export function campus() {
  const scene = new T.Scene(),
    k = kit(scene)
  const { box: B, pole: P, oval: O, sign, bar, block, panel } = k
  const metal = 0x717878,
    white = 0xf6f3e9,
    grey = 0xa8a59c
  plazaRoad(k)
  B(-88, -2.05, 27, 40, 0.5, 211, 0xc2c6cd, 'road')
  B(0, -3, 0, 600, 1, 600, 0x86aa65, 'grass')
  for (let i = 0; i < 12; i++)
    B(-68 + (i + 0.5) / 3, -1.85 + 0.075 * (i + 1), 29, 0.345, 0.15 * (i + 1) + 0.1, 13, 0xd8d8cf, 'wall')
  for (let s of [-1, 1]) {
    const z = 29 + s * 6.6
    B(-67, -0.84, z, 10, 2.18, 0.44, 0xaaada9, 'wall')
    block(-67, z, 10, 0.53)
    bar([-68, -0.65, z], [-64, 1.05, z], 0.055, metal)
    B(-70, -0.56, z + s * 51, 7, 3.26, 101, 0xc9c3ae, 'wall')
    block(-70, z + s * 51, 7, 101, true)
    for (let j = 0; j < 3; j++) {
      let h = 3.9 - j * 0.52,
        Z = z + s * j * 1.49
      P(-72, -1.8 + h / 2, Z, 0.69, h, 0xc6c6b9, 'brick')
      for (let t = 0; t < 4; t++) P(-72, -1.87 + h - t * 0.14, Z, 0.74, 0.081, 0xcaaa52)
      O(-72, h - 1.74, Z, 1.34, 0.29, 1.34, white)
      for (let l = 0; l < 5; l++)
        B(-72.62, -1.43 + 0.33 * l, Z, 0.19, 0.2, 1.03, l % 2 ? 0xf3e7bd : 0xbb9b50, 'plain', 0)
      block(-72, Z, 1.56, 1.56, true)
    }
    for (let j = 1; j < 9; j++) {
      const Z = z - s * j * 0.22
      P(-72, -0.8, Z, 0.046, 2, 0x387259)
      bar([-72, -1.72, Z], [-72, 0.13, Z + s * 0.7], 0.026, 0x538967)
    }
    block(-72, z - s, 1, 2.12)
  }
  // Round-corner granite wall tablet on two short piers facing Fuxing 4th Road.
  for (const s of [-1, 1]) {
    const z = 29 + s * 11.8
    B(-74.25, -1.774, z, 3.4, 0.072, 11.5, 0x9ea673, 'grass')
    B(-76, -1.758, z, 0.125, 0.126, 11.62, 0xb3ac9e, 'wall')
    B(-76.16, -1.791, z, 0.137, 0.014, 11.6, 0xc46355)
    for (let i = 0; i < 9; i++) B(-75.998, -1.69, z + 5.59 - 1.34 * i, 0.129, 0.008, 0.009, 0x5b5a51)
  }
  for (const s of [-1, 1]) {
    B(-74.32, -1.46, 41.4 + s * 1.77, 0.64, 0.75, 0.83, 0xb5b2a7, 'wall')
    B(-74.32, -1.19, 41.4 + s * 1.77, 0.75, 0.16, 0.98, 0xa3a297, 'wall')
  }
  const profile = new T.Shape()
  profile.moveTo(-2.66, -0.81)
  profile.bezierCurveTo(-3.45, -0.74, -3.54, 0.46, -2.8, 0.74)
  profile.bezierCurveTo(-1.32, 1.06, 1.35, 1.05, 2.74, 0.78)
  profile.bezierCurveTo(3.5, 0.63, 3.53, -0.72, 2.65, -0.81)
  profile.closePath()
  const plaque = new T.Mesh(
    new T.ExtrudeGeometry(profile, {
      depth: 0.42,
      bevelThickness: 0.038,
      bevelSize: 0.029,
      bevelSegments: 3,
    }),
    new T.MeshStandardMaterial({ color: 0x363437, roughness: 0.54 }),
  )
  plaque.position.set(-74.12, -0.31, 41.4)
  plaque.rotation.y = -PI / 2
  plaque.castShadow = plaque.receiveShadow = true
  scene.add(plaque)
  sign(-74.594, 0.01, 41.4, 5.24, 0.55, '臺北市立復興高級中學', '#ffdc89', -PI / 2)
  for (const s of [-1, 1]) B(-74.602, -0.36, 41.4 + s * 1.5, 0.028, 0.018, 2.43, 0xffdf99)
  for (const d of [-0.06, 0.06])
    bar([-74.6, -0.455, 41.4 + d - 0.082], [-74.6, -0.259, 41.4 + d + 0.081], 0.022, 0xffdf99)
  B(-74.6, -0.779, 41.4, 0.027, 0.256, 6.06, 0xb8b4a7, 'wall')
  const en = canvas(2048, 80, (g, w, h) => {
    g.font = '600 65px Arial,sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#a44432'
    g.fillText('Taipei Municipal Fuxing Senior High School', w / 2, h / 2, w - 30)
  })
  panel(-74.625, -0.777, 41.4, 5.68, 0.203, en, -PI / 2)
  block(-74.32, 41.4, 1.1, 6.66)
  // Stainless nosings, landing grooves and recessed runners on the wide entrance stairs.
  for (let i = 0; i < 12; i++) {
    const x = -68 + i / 3,
      y = -1.8 + 0.15 * (i + 1)
    B(x + 0.027, y + 0.003, 29, 0.018, 0.008, 12.66, 0xd1c7ae)
    B(x + 0.075, y + 0.003, 29, 0.046, 0.007, 12.66, 0x767470)
    for (let z = 23.92; z < 35; z += 1.28) B(x + 0.165, y + 0.005, z, 0.325, 0.005, 0.012, 0x6b6a64)
  }
  B(-70.33, -1.793, 29, 4.66, 0.019, 10.81, 0xc0bdb0, 'pave')
  for (let x of [-72.07, -71.9, -68.14]) {
    B(x, -1.776, 29, 0.092, 0.015, 10.97, 0x424b49)
    for (let d of [-0.043, 0.043]) B(x + d, -1.767, 29, 0.012, 0.012, 10.98, 0xa8afa9)
  }
  for (let s of [-1, 1]) {
    let z = 29 + s * 6.6
    for (let i = 0; i < 8; i++) {
      const zz = z - s * (0.22 + i * 0.22)
      for (let y of [-0.43, -1.54, 0.03]) bar([-72.129, y, zz], [-72.065, y, zz], 0.033, 0xb8b6a4)
      if (i % 2 === 1) bar([-72.085, -1.68, zz], [-71.918, -1.68, zz], 0.1, 0x2c3033)
    }
    for (let e of [-1, 1])
      for (let y of [-1.57, 1.154])
        bar([-72.774, y, z + e * 0.445], [-72.747, y, z + e * 0.445], 0.024, 0xb7b8aa)
    for (const y of [0.257, 0.532, 0.807])
      for (let j = 0; j < 3; j++) {
        let a = z + s * (0.55 + j * 0.328)
        bar(
          [-72.35, y + 0.044 * (j % 2), a],
          [-72.35, y + 0.044 * ((j + 1) % 2), a + s * 0.33],
          0.046,
          0xd4c591,
        )
      }
  }
  for (let j = 0; j < 10; j++) B(-84.3 + 1.04 * j, -1.791, 29, 0.47, 0.01, 6, 0xeeeae1, 'wall')
  for (let z = -71; z < 128; z += 6) if (Math.abs(z - 29) > 5) B(-80, -1.79, z, 0.16, 0.012, 3.4, 0xffc34e)
  // Site edges and skyline
  for (let [x, z, w, d] of [
    [86, 28, 1, 210],
    [-1, -74, 174, 1],
    [0, 129, 174, 1],
  ]) {
    B(x, 0.68, z, w, 1.36, d, grey, 'wall')
    for (let y = 1.45; y < 2.3; y += 0.35) B(x, y, z, w, 0.047, d, metal)
    for (let i = 0; i < 65; i++) P(x + w * (i / 65 - 0.5), 1.81, z + d * (i / 65 - 0.5), 0.053, 1.01, metal)
  }
  hills(scene, k)
  // Path to library, inlaid tiles, tree lawn and steel rail
  B(-12, 0.012, 6, 9, 0.021, 15, 0xfaf9f5, 'pave')
  B(-16.5, 0.022, 6, 5, 0.026, 5, 0xc2b9ae, 'wall')
  const lawn = new T.Mesh(
    new T.CircleGeometry(7.3, 40, 0, PI / 2),
    new T.MeshLambertMaterial({ color: 0x6c8437 }),
  )
  lawn.rotation.x = -PI / 2
  lawn.position.set(-14, 0.042, 9)
  lawn.receiveShadow = true
  scene.add(lawn)
  for (let j = 0; j < 26; j++) {
    const a = ((j + 0.5) * PI) / 52
    if (a < 0.3) continue
    B(-14 + 7.32 * Math.cos(a), 0.052, 9 - 7.32 * Math.sin(a), 0.43, 0.099, 0.48, white, 'wall', a)
  }
  for (let x of [-9.2, -7.6]) {
    for (let j = 0; j <= 5; j++) P(x, 0.52, -0.3 - j, 0.034, 1.04, metal)
    for (let h of [0.45, 1.06]) B(x, h, -2.8, 0.07, 0.079, 5.08, metal)
    block(x, -2.8, 0.12, 5.08)
  }
  street(k)
  // Only mark bays outside the elevator approach and the two planted edges.
  for (let x = -43.5; x <= 43.5; x += 3)
    if (x < -19 || x > 10) B(x, Math.abs(x) < 27 ? 0.024 : 0.012, -9.19, 0.074, 0.01, 4.6, white)
  plazaBlocks(k)
  architecture(k)
  parking(k)
  entrance(k)
  reading(k)
  const shade = greenery(k)
  k.flush()
  sports(scene, k.blocks)
  let sun = new T.DirectionalLight(0xffe3bd, 3.16)
  let hemi = new T.HemisphereLight(0xdef0ff, 0xc8ac92, 1.61)
  scene.add(sun, sun.target, hemi)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.033
  sun.shadow.bias = -0.00017
  Object.assign(sun.shadow.camera, {
    top: 34,
    bottom: -34,
    left: -34,
    right: 34,
    near: 1,
    far: 150,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.autoUpdate = false
  return { ...k, bounds, sun, hemi, shade }
}
