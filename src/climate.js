import * as T from 'three'
import { campusSky } from './hdr/sky.js'
import { campusDetails } from './hdr/details.js'
import { indirectLight } from './hdr/lighting.js'
import { wetGround } from './hdr/wet.js'
import { lens } from './hdr/camera.js'

// Keep the reflection pass local. Only the courtyard and nearby facades can be
// seen in its puddles. Exclude distant woods, track, map guides and their LODs.
function reflectionLayer(scene, plaza, garden, student) {
  const reflect = (o) => o.layers.enable(3)
  const region = new T.Box3(
    new T.Vector3(-29, -0.3, -18).add(plaza.position),
    new T.Vector3(29, 26, 42).add(plaza.position),
  )
  const bounds = new T.Box3()
  for (const child of scene.children) {
    if (child.name === '復興高中操場') continue
    if (
      child === plaza ||
      child === garden ||
      child === student ||
      child.isLight ||
      child.isGroup
    ) {
      child.traverse(reflect)
    } else if (child.isMesh && !child.isInstancedMesh && !child.material.transparent) {
      bounds.setFromObject(child)
      if (region.intersectsBox(bounds)) reflect(child)
    }
  }
}
function surfaces(group, renderer, shadow) {
  const seen = new Set()
  group.traverse((c) => {
    if (!c.isMesh) return
    if (shadow) c.castShadow = true
    c.receiveShadow = true
    const mat = c.material
    if (mat.name === 'Light' && c.parent.name.includes('Name_Tower')) {
      c.material = mat.clone()
      c.material.emissive.setRGB(0.018, 0.019, 0.021)
      return
    }
    if (seen.has(mat)) return
    seen.add(mat)
    if (mat.map) mat.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    if (mat.name.startsWith('Garden_') && mat.name !== 'Garden_Bark') {
      mat.transparent = false
      mat.depthWrite = true
      mat.alphaTest = 0.39
      mat.side = mat.shadowSide = T.DoubleSide
      mat.emissive.setRGB(0.001, 0.002, 0.0006)
      mat.color.multiplyScalar(0.78)
    }
    if (mat.name === 'Window') {
      mat.roughness = 0.23
      mat.metalness = 0.63
      mat.envMapIntensity = 1.35
    }
  })
}

export function climate({
  renderer,
  scene,
  camera,
  plaza,
  garden,
  student,
  assets,
  mobile,
  sun,
  hemi,
}) {
  const ctx = { THREE: T, scene, renderer, camera, plaza, mobile, assets }
  const sky = campusSky(ctx),
    fx = lens(renderer, mobile)
  // The HDR horizon already contains multiple layers of ridges.
  for (const ridge of scene.children) if (ridge.name === '北投遠山（示意）') ridge.visible = false
  // The district atlas is unlit. Match it to the sky instead of letting
  // exposure turn apartment exteriors white at twilight.
  const district = scene.getObjectByName('街區窗景（示意）')?.material
  const pitch = scene
    .getObjectByName('復興高中操場')
    ?.children.find(
      (o) => o.geometry?.isBufferGeometry && o.material?.map && o.material.isMeshStandardMaterial,
    )?.material
  const probes = indirectLight(assets.irradiance, plaza.position)
  for (const g of [plaza, garden, student]) surfaces(g, renderer, g !== student)
  const props = campusDetails(ctx)
  const warm = []
  for (const [x, y, z, strength, reach] of [
    [-5.86, 4.67, 0.84, 4.25, 6.6],
    [6.13, 4.76, 3.02, 6.8, 7],
    [0.28, 4.43, -1.65, 4.65, 6.4],
  ]) {
    const lamp = new T.PointLight(0xffbb75, 0, reach, 2)
    lamp.position.set(x, y, z)
    warm.push({ lamp, strength })
    plaza.add(lamp)
  }
  for (const g of [plaza, garden, student]) probes.apply(g)
  reflectionLayer(scene, plaza, garden, student)
  const water = wetGround(ctx)
  let index = 2
  // One directional sun for the entire map. The two dry times share the same
  // captured sky, rotated to match the light direction at each time.
  function light(i) {
    index = i
    const dusk = i === 2
    sky.setDusk(dusk)
    props.setDusk(dusk)
    water.setWet(dusk)
    probes.set(dusk, false)
    fx.setup(dusk, false, true)
    const [x, y, z, intensity, tint, ambient] = [
      [30, 62.5, 47.5, 3.42, 0xffefd7, 1.14],
      [-44, 82, 30, 3.24, 0xfff4de, 1.25],
      [-67.5, 12.5, -25, 1.37, 0xffa05a, 0.47],
    ][i]
    Object.assign(sun.userData, { x, y, z })
    sun.intensity = intensity
    sun.color.setHex(tint)
    sun.shadow.needsUpdate = true
    hemi.color.setHex(dusk ? 0xb6cdff : 0xdef0ff)
    hemi.groundColor.setHex(dusk ? 0x9d7c76 : 0xc8ac92)
    hemi.intensity = ambient
    district?.color.setHex(dusk ? 0x646784 : 0xbfc5cb)
    if (pitch) {
      // The bright polyurethane court also catches the photographic sky.
      pitch.color.setScalar(dusk ? 0.62 : 0.71)
      pitch.roughness = dusk ? 0.47 : 0.72
    }
    scene.backgroundIntensity = 1
    scene.environmentIntensity = dusk ? 1.03 : 0.9
    scene.fog = new T.FogExp2(dusk ? 0x737b99 : 0xcedae4, dusk ? 0.0047 : 0.0035)
    if (i === 1) {
      scene.backgroundRotation.y = scene.environmentRotation.y =
        Math.atan2(19, 12) - Math.atan2(z, x)
    }
    for (const { lamp, strength } of warm) lamp.intensity = dusk ? strength : 0
  }
  function render(dt, quality = 1) {
    // Fade the reflected layer well before disabling the second camera.
    const dx = Math.max(Math.abs(camera.position.x - plaza.position.x) - 18, 0)
    const dz = Math.max(Math.abs(camera.position.z - plaza.position.z - 14) - 24, 0)
    const nearby = 1 - T.MathUtils.smoothstep(Math.hypot(dx, dz), 0, 12)
    probes.set(index === 2, nearby)
    const prevTone = renderer.toneMapping,
      prevExp = renderer.toneMappingExposure
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1
    try {
      water.update(dt, nearby, quality)
      fx.render(scene, camera, dt)
    } finally {
      // The same player mesh also renders in rooms at unrelated coordinates.
      probes.set(index === 2, false)
      renderer.toneMapping = prevTone
      renderer.toneMappingExposure = prevExp
    }
  }
  light(2)
  return { light, render }
}
