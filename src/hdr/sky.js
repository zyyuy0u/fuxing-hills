// The two photographic, linear RGBE panoramas are local. No network requests.
// CC0, https://polyhaven.com/license
// day.hdr  Greg Zaal / Jarod Guest, https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky
// dusk.hdr Sergej Majboroda / Jarod Guest, https://polyhaven.com/a/industrial_sunset_puresky
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const tau = 2 * Math.PI
const saturate = (x) => Math.max(0, Math.min(1, x))
function smooth(lo, hi, x) {
  const t = saturate((x - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}

// Periodic value noise for three receding foothill silhouettes. They are an
// atmospheric horizon, not a claim about measured mountain profiles at school.
function terrain(u, layer) {
  let y = 0
  for (let f = 5, a = 0.084; f <= 2560; f *= 2, a *= 0.61) {
    const x = (u + layer * 0.235) * f
    const j = Math.floor(x)
    const hash = (n) => {
      const h = Math.sin((((n % f) + f) % f) * 43.23 + 5.2 * f + 73.9 * layer) * 42532.36
      return h - Math.floor(h) - 0.5
    }
    y += a * (hash(j) + (hash(j + 1) - hash(j)) * smooth(0, 1, x - j))
  }
  return y
}

function bake(T, source, dusk, small) {
  const {
    data,
    width: iw,
    height: ih,
  } = new HDRLoader().setDataType(T.FloatType).parse(source.buffer)
  const w = small ? 1024 : 2048,
    h = w / 2
  const rgba = new Uint16Array(w * h * 4)
  const half = T.DataUtils.toHalfFloat
  const azimuth = dusk ? Math.atan2(-10, -27) : Math.atan2(19, 12)
  // Match the bright area of each panorama to the shadow-casting sun.
  const dx = Math.round(iw * ((dusk ? 0.601074 : 0.594727) - 0.5 - azimuth / tau))
  const ranges = Array.from({ length: 3 }, () => new Float32Array(w))
  const towards = new Float32Array(w)
  for (let x = 0; x < w; x++) {
    const u = x / w
    const light = 0.5 + 0.5 * Math.cos((u - 0.5) * tau - azimuth)
    towards[x] = light
    const saddle = 0.11 * Math.pow(0.5 + 0.5 * Math.cos(u * tau + 1.9), 8)
    for (let j = 0; j < 3; j++) {
      const profile = 0.147 + saddle - j * 0.052 + terrain(u, j) * (1.7 - j * 0.23)
      ranges[j][x] =
        (0.015 + Math.log1p(Math.exp(37 * profile)) / 37) * (1 - 0.78 * Math.pow(light, 18))
    }
  }

  // Rebuild the lower hemisphere. Pure-sky HDRIs mirror their sun below
  // the horizon, which would otherwise illuminate the underside of eaves.
  for (let y = 0; y < h; y++) {
    const elevation = (0.5 - (y + 0.5) / h) * Math.PI
    const angle = dusk ? elevation * (0.43 + 0.57 * smooth(0.12, 0.69, elevation)) : elevation
    const srcY = Math.min(ih / 2 - 1, Math.max(0, (0.5 - angle / Math.PI) * ih - 0.5))
    const low = Math.floor(srcY)
    const v = srcY - low
    const horizon = 1 - smooth(0.03, 0.83, elevation)
    const haze = smooth(-0.115, -0.012, elevation)
    for (let x = 0; x < w; x++) {
      const out = (y * w + x) * 4
      const light = towards[x]
      const index = 4 * (low * iw + ((Math.floor((x * iw) / w) + dx + iw) % iw))
      const next = index + 4 * iw
      let r, g, b
      if (elevation < 0) {
        r = dusk ? 0.027 : 0.133
        g = dusk ? 0.035 : 0.135
        b = dusk ? 0.047 : 0.127
      } else {
        r = data[index] * (1 - v) + data[next] * v
        g = data[index + 1] * (1 - v) + data[next + 1] * v
        b = data[index + 2] * (1 - v) + data[next + 2] * v
        if (dusk) {
          // Cloud bodies are less blue than clear sky. Warm their sun-facing
          // faces while leaving the upper sky and cloud shadows slate blue.
          const cloud = smooth(0.4, 1.02, r / Math.max(0.001, b))
          const edge = smooth(0.49, 1.46, r)
          const warm = (0.18 + 0.82 * light) * horizon
          const rim = warm * cloud * edge
          r *= 0.054 + 0.084 * cloud + 0.104 * warm + 0.5 * rim
          g *= 0.096 + 0.064 * cloud + 0.028 * warm + 0.097 * rim
          b *= 0.194 + 0.029 * horizon - 0.032 * rim
        } else {
          r *= 0.92
          g *= 0.94
          b *= 0.97
        }
        // The directional light models the solar disc separately with
        // occlusion. Keep cloud highlights HDR without double-counting it.
        const peak = Math.max(r, g, b)
        if (peak > 4) {
          const gain = (4 + 18 * (1 - Math.exp((4 - peak) / 18))) / peak
          r *= gain
          g *= gain
          b *= gain
        }
      }
      if (elevation < 0.4 && elevation > -0.115) {
        for (let j = 0; j < 3; j++) {
          const ridge = ranges[j][x]
          const mask = haze * (1 - smooth(ridge - 0.002, ridge + 0.002, elevation))
          if (mask <= 0) continue
          const mist = (1 - j * 0.34) * (0.82 + 0.18 * light)
          const slope = ranges[j][(x + 4) % w] - ranges[j][(x + w - 4) % w]
          const distance = Math.max(0, ridge - elevation)
          const ridges = Math.sin(
            224 * ridge + 12 * elevation + 7 * Math.sin((x * tau * 19) / w + elevation * 8),
          )
          const fold = (0.038 * ridges + 1.1 * slope) * Math.exp(-distance * 11)
          const nearness = (1 + fold) * mist * (0.875 + 0.285 * smooth(0.002, 0.099, distance))
          const aureole = light ** 6 * mist * mist
          r += mask * ((dusk ? 0.095 : 0.215) * nearness + (dusk ? 0.11 : 0.075) * aureole - r)
          g += mask * ((dusk ? 0.091 : 0.305) * nearness + 0.042 * aureole - g)
          b += mask * ((dusk ? 0.153 : 0.37) * nearness + 0.031 * aureole - b)
        }
      }
      rgba[out] = half(r)
      rgba[out + 1] = half(g)
      rgba[out + 2] = half(b)
      rgba[out + 3] = 0x3c00
    }
  }
  const sky = new T.DataTexture(rgba, w, h, T.RGBAFormat, T.HalfFloatType)
  sky.flipY = true
  sky.colorSpace = T.LinearSRGBColorSpace
  sky.mapping = T.EquirectangularReflectionMapping
  sky.magFilter = sky.minFilter = T.LinearFilter
  sky.wrapS = T.RepeatWrapping
  sky.needsUpdate = true
  return sky
}

export function campusSky({ THREE: T, scene, renderer, mobile, assets }) {
  const maps = new Map()
  function setDusk(enabled) {
    const key = enabled ? 'dusk' : 'day'
    if (!maps.has(key)) {
      const bytes = assets[key]
      const sky = bake(
        T,
        bytes.byteOffset === 0 && bytes.byteLength === bytes.buffer.byteLength
          ? bytes
          : bytes.slice(),
        enabled,
        mobile,
      )
      const pmrem = new T.PMREMGenerator(renderer)
      const atlas = pmrem.fromEquirectangular(sky)
      atlas.texture.name = 'Campus / ' + key
      // At roughness zero this same atlas supplies the sharp background.
      maps.set(key, atlas)
      pmrem.dispose()
      sky.dispose()
    }
    scene.background = scene.environment = maps.get(key).texture
    scene.environmentRotation.set(0, 0, 0)
    scene.backgroundRotation.set(0, 0, 0)
    scene.backgroundBlurriness = 0
  }
  function dispose() {
    for (const tex of maps.values()) tex.dispose()
    maps.clear()
  }
  return { setDusk, dispose }
}
