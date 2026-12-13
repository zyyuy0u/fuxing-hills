import { Reflector } from 'three/addons/objects/Reflector.js'

// One periodic texture. R = depressions at several scales, GB = aggregate
// perturbations, A = fissures. All distances in the shader are world metres.
function asphalt(T) {
  let state = 195818
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const n = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d')
  ctx.strokeStyle = 'white'
  ctx.lineJoin = 'round'
  // Short splitting cracks, feathering to hairlines. Keep all nine wrap
  // copies identical so even a crack crossing a tile boundary stays joined.
  function split(x, y, angle, count, width) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let i = 0; i < count; ++i) {
      angle += (random() - 0.5) * 1.16
      const len = 1 + random() * 5
      x += Math.cos(angle) * len
      y += Math.sin(angle) * len
      ctx.lineTo(x, y)
    }
    ctx.lineWidth = width
    for (let j = -1; j <= 1; ++j) {
      for (let k = -1; k <= 1; ++k) {
        ctx.setTransform(1, 0, 0, 1, j * n, k * n)
        ctx.stroke()
      }
    }
    ctx.resetTransform()
    if (count > 7) {
      split(x, y, angle - 0.48, count * 0.71, width * 0.78)
      split(x, y, angle + 0.61, count * 0.49, width * 0.57)
    }
  }
  for (let i = 0; i < 12; i++)
    split(random() * n, random() * n, random() * 6.28, 9 + random() * 16, 0.96)
  const data = ctx.getImageData(0, 0, n, n).data
  const heights = new Float32Array(n * n)
  const cubic = (t) => t * t * (3 - 2 * t)
  for (let freq = 4, weight = 0.45; freq <= n; freq *= 2, weight *= 0.635) {
    const noise = Float32Array.from({ length: freq * freq }, () => random() - 0.5)
    for (let y = 0; y < n; y++) {
      const v = (y * freq) / n,
        j = v | 0,
        b = cubic(v - j)
      const row = j * freq,
        next = ((j + 1) % freq) * freq
      for (let x = 0; x < n; x++) {
        const u = (x * freq) / n,
          i = u | 0,
          k = (i + 1) % freq,
          a = cubic(u - i)
        heights[y * n + x] +=
          weight *
          ((1 - b) * ((1 - a) * noise[row + i] + a * noise[row + k]) +
            b * ((1 - a) * noise[next + i] + a * noise[next + k]))
      }
    }
  }
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = 255 * (0.5 + heights[i])
    data[i * 4 + 1] = 255 * random()
    data[i * 4 + 2] = 255 * random()
  }
  const texture = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

const wetHeader = /* glsl */ `
  varying vec3 plazaPoint;
  uniform sampler2D wetDetail, wetMirror;
  uniform mat4 wetProject;
  uniform float wetClock, wetValid, wetRoad;
  uniform vec3 wetOrigin;

  // Each cell has its own sub-second wave train, followed by a pause.
  // Centres are inset further than the maximum radius, so rings never cut off.
  vec2 wetRings(vec2 p) {
    vec2 tile = p / 0.81;
    vec3 h = fract(floor(tile).xyx * vec3(.1031, .11369, .13787));
    h += dot(h, h.yxz + 33.33);
    h = fract((h.xxy + h.yzz) * h.zyx);
    vec2 delta = (fract(tile) - .24 - .52 * h.xy) * .81;
    float d = length(delta);
    float age = fract(wetClock * .243 + h.z) * 4.115;
    float x = d - age * .32;
    float wave = sin(x * 246.) * exp(-x * x * 1160.);
    wave *= smoothstep(.0, .08, age) * (1. - smoothstep(.12, .48, age));
    return delta / max(.002, d) * wave;
  }
`

const wetSurface = /* glsl */ `
  vec2 wetPos = plazaPoint.xz - wetOrigin.xz;
  vec2 wetRot = mat2(.8, -.6, .6, .8) * wetPos;
  vec4 basin = texture2D(wetDetail, wetPos / vec2(13.4, 8.3) + vec2(.218, .471));
  vec4 wear = texture2D(wetDetail, wetRot / 3.58);
  vec4 grit = texture2D(wetDetail, wetPos / 1.13);
  vec4 speck = texture2D(wetDetail, wetRot.yx / .43);
  float fine = speck.r;
  float level = basin.r * .73 + wear.r * .19 + grit.r * .08 + (fine - .5) * .064;
  // Two very shallow hollows in front of the approach and around the
  // circular markings. The noisy rim breaks up both outlines.
  vec2 pathA = (wetPos - vec2(-.79, 26.1)) / vec2(3.9, 2.17);
  vec2 pathB = (wetPos - vec2(.3, 13.8)) / vec2(3.6, 1.9);
  level += .193 * exp(-min(dot(pathA,pathA), dot(pathB,pathB)));
  level += .051 * (fine - .5) - .041 * (speck.b - .5);
  float dirt = smoothstep(.54, .77, wear.r + (fine - .5) * .4);
  float scar = max(wear.a, grit.a * .45);
  float damp = smoothstep(.275, .571, level);
  float pool = wetRoad * smoothstep(.554, .598, level);
  vec2 grain = grit.gb - .5 + .44 * (wear.gb - .5);
  vec2 wave = .017 * vec2(
    texture2D(wetDetail,wetPos / 1.78 + wetClock * vec2(.006,.013)).r - .5,
    texture2D(wetDetail,wetRot / 1.04 + wetClock * vec2(.012,-.004)).r - .5);
  wave += .031 * wetRings(wetRot);
  vec2 slope = mix(grain * .144, wave, pool);
  normal = normalize(normal + mat3(viewMatrix) * vec3(slope.x, 0., slope.y));
  #ifdef ASPHALT_SURFACE
    // The asphalt albedo spans 10.5 m. Reduce harsh white flecks at eye
    // height, then interleave 3–8 mm aggregate without another sampler.
    float pebble = smoothstep(.52, .77, fine + .08 * grain.x);
    float luminance = dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    diffuseColor.rgb /= 1. + 2.38 * luminance;
    diffuseColor.rgb *= .86 + .36 * pebble + .32 * (speck.g - .5);
  #endif
  diffuseColor.rgb *= mix(vec3(1.),vec3(.48,.50,.53),damp) * (1. - .21 * pool);
  diffuseColor.rgb *= (1. - .69 * scar) * (1. + .18 * grain.y);
  diffuseColor.rgb *= mix(vec3(1.),vec3(.8,.726,.59),dirt * .72);
  roughnessFactor = mix(clamp(roughnessFactor - damp * .42 + grain.x * .17 + scar * .16, .27, .95),
                        .095 + .065 * wear.r, pool);
`

const wetLighting = /* glsl */ `
  // Replace the smooth sky lobe with the projected scene in linear HDR.
  // Retain physically lit direct highlights, shadows and diffuse GI below it.
  vec4 hit = wetProject * vec4(plazaPoint.x, wetOrigin.y, plazaPoint.z, 1.);
  vec2 sampleUV = hit.xy / max(.001, hit.w) * .5 + .5;
  vec2 edge = min(sampleUV, 1. - sampleUV);
  float visible = wetValid * smoothstep(0., .037, min(edge.x, edge.y));
  vec2 wobble = (mat3(viewMatrix) * vec3(slope.x, 0., slope.y)).xy;
  sampleUV += .36 * wobble + vec2(.0, .004 * (wear.r - .5));
  float gloss = clamp(.34 + 1.76 * (1. - pool) + (fine - .5) * 1.5, .0, 3.);
  vec3 image = textureLod(wetMirror, sampleUV, gloss).rgb;
  float incidence = clamp(dot(normalize(vViewPosition), normal), 0., 1.);
  float fresnel = .021 + .979 * pow(1. - incidence, 5.);
  float coverage = visible * wetRoad * mix(.055 * damp, .93, pool);
  outgoingLight -= coverage * reflectedLight.indirectSpecular;
  outgoingLight = mix(outgoingLight, image, coverage * fresnel);
`

export function wetGround({ THREE: T, renderer, scene, camera, plaza, mobile = false }) {
  const mirror = new Reflector(new T.BufferGeometry(), {
    textureWidth: 2,
    textureHeight: 2,
    multisample: 0,
  })
  mirror.position.copy(plaza.position)
  mirror.camera.layers.set(3)
  mirror.rotation.x = -Math.PI / 2
  mirror.updateMatrixWorld()
  // This helper is never attached to the scene. Only its clipped virtual
  // camera renders, once per update at most, even during nested render calls.
  const target = mirror.getRenderTarget()
  if (!renderer.extensions.has('EXT_color_buffer_float')) target.texture.type = T.UnsignedByteType
  target.texture.generateMipmaps = true
  target.texture.minFilter = T.LinearMipmapLinearFilter
  const detail = asphalt(T)
  const projection = new T.Matrix4()
  const uniforms = {
    wetOrigin: { value: plaza.position },
    wetProject: { value: projection },
    wetDetail: { value: detail },
    wetMirror: { value: target.texture },
    wetClock: { value: 0 },
    wetValid: { value: 0 },
  }
  const patches = []
  ;(plaza.scene || plaza).traverse((mesh) => {
    if (!mesh.isMesh) return
    const name = mesh.material.name
    const section = mesh.parent.userData.section || mesh.parent.name.replace(/^SM_/, '')
    const road = section === 'Ground' && ['Road', 'Gutter', 'Line', 'Teal'].includes(name)
    if (!road && !(section === 'Walkways' && ['Concrete', 'Pavers', 'Steps'].includes(name))) return
    const original = mesh.material
    const wet = original.clone()
    if (name === 'Road') wet.defines.ASPHALT_SURFACE = 1
    const key = original.customProgramCacheKey() + '/plaza-water-v1'
    wet.customProgramCacheKey = () => key
    wet.onBeforeCompile = function (shader, gl) {
      original.onBeforeCompile.call(this, shader, gl)
      Object.assign(shader.uniforms, uniforms, { wetRoad: { value: road ? 1 : 0 } })
      shader.vertexShader =
        'varying vec3 plazaPoint;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nplazaPoint = (modelMatrix * vec4(transformed,1.)).xyz;',
        )
      shader.fragmentShader =
        wetHeader +
        shader.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            '#include <normal_fragment_maps>\n' + wetSurface,
          )
          .replace('#include <opaque_fragment>', wetLighting + '\n#include <opaque_fragment>')
    }
    patches.push({ mesh, original, wet, road })
  })
  let enabled = false,
    busy = false,
    age = Infinity
  const frame = new T.Vector2()
  const previous = new T.Matrix4(),
    previousLens = new T.Matrix4()
  function setWet(value) {
    if (enabled === !!value) return
    enabled = !!value
    for (const patch of patches) patch.mesh.material = enabled ? patch.wet : patch.original
    uniforms.wetValid.value = 0
    age = Infinity
  }
  function update(dt = 0, strength = 1, quality = 1) {
    if (!enabled || busy) return
    uniforms.wetClock.value += dt
    age += dt
    camera.updateWorldMatrix(true, false)
    if (strength <= 0.001 || camera.matrixWorld.elements[13] <= plaza.position.y + 0.01) {
      uniforms.wetValid.value = 0
      return
    }
    renderer.getDrawingBufferSize(frame)
    const compact = mobile || quality === 0
    const ratio = Math.min(
      compact ? 0.43 : quality === 2 ? 0.65 : 0.52,
      (compact ? 448 : quality === 2 ? 1100 : 800) / Math.max(frame.x, frame.y),
    )
    const w = Math.max(2, Math.round(frame.x * ratio)),
      h = Math.max(2, Math.round(frame.y * ratio))
    const stable =
      previous.equals(camera.matrixWorld) && previousLens.equals(camera.projectionMatrix)
    if (
      age < (stable ? 0.135 : compact ? 0.077 : quality === 2 ? 0 : 0.035) &&
      w === target.width &&
      h === target.height &&
      uniforms.wetValid.value
    ) {
      uniforms.wetValid.value = strength
      return
    }
    target.setSize(w, h)
    const currentTarget = renderer.getRenderTarget()
    const xr = renderer.xr.enabled
    const auto = renderer.shadowMap.autoUpdate
    const shadows = renderer.shadowMap.needsUpdate
    busy = true
    try {
      for (const p of patches) {
        p.visible = p.mesh.visible
        if (p.road) p.mesh.visible = false
        else p.mesh.material = p.original
      }
      renderer.shadowMap.needsUpdate = false
      mirror.onBeforeRender(renderer, scene, camera)
      projection.multiplyMatrices(mirror.camera.projectionMatrix, mirror.camera.matrixWorldInverse)
      previous.copy(camera.matrixWorld)
      previousLens.copy(camera.projectionMatrix)
      uniforms.wetValid.value = strength
      age = 0
    } finally {
      for (const p of patches) {
        p.mesh.visible = p.visible
        p.mesh.material = p.wet
      }
      if (renderer.getRenderTarget() !== currentTarget) renderer.setRenderTarget(currentTarget)
      renderer.xr.enabled = xr
      renderer.shadowMap.autoUpdate = auto
      renderer.shadowMap.needsUpdate = shadows
      busy = false
    }
  }
  function dispose() {
    setWet(false)
    for (const p of patches) p.wet.dispose()
    detail.dispose()
    mirror.geometry.dispose()
    mirror.dispose()
  }
  return { setWet, update, dispose }
}
