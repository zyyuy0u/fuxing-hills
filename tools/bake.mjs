// Irradiance volume in Three's y-up metres. Integrate hemisphere visibility and two
// diffuse bounces against the actual triangles of both exported GLBs, per location.
// First-order SH with the Lambert kernel folded in. RGB is incident diffuse / pi,
// alpha is unobstructed sky. Eight RGBA slabs: {day,dusk} x {L0,x,y,z}.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { isMainThread, Worker, workerData } from 'node:worker_threads'
import { availableParallelism } from 'node:os'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
const url = (path) => new URL(path, import.meta.url)
const studio = existsSync(url('../studio/environment/Plaza.glb'))
const {
  origin,
  size: [nx, ny, nz],
  spacing,
  rays,
} = JSON.parse(readFileSync(url('../src/hdr/probes.json')))
const volume = nx * ny * nz
const total = volume * 32

// Measured by eye in linear light, because some groups share the same atlas.
const finishes = {
  Road: [0.135, 0.137, 0.14],
  Concrete: [0.46, 0.44, 0.392],
  Steps: [0.43, 0.407, 0.36],
  Pavers: [0.29, 0.275, 0.238],
  Soil: [0.059, 0.046, 0.026],
  Window: [0.055, 0.071, 0.09],
  Sandstone: [0.51, 0.396, 0.242],
  Library: [0.57, 0.52, 0.44],
}
function mesh() {
  const pos = [],
    colors = []
  for (const f of ['Plaza', 'Garden']) {
    const bytes = readFileSync(url((studio ? '../studio/environment/' : '../assets/') + f + '.glb'))
    const n = bytes.readUInt32LE(12),
      model = JSON.parse(bytes.toString('utf8', 20, 20 + n))
    function get(i) {
      const a = model.accessors[i],
        v = model.bufferViews[a.bufferView]
      const C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[
        a.componentType
      ]
      if (v.byteStride) throw Error('Interleaved GLB needs deinterleaving')
      return new C(
        bytes.buffer,
        bytes.byteOffset + 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0),
        a.count * (a.type === 'VEC3' ? 3 : 1),
      )
    }
    for (const node of model.nodes) {
      if (node.mesh === undefined) continue
      const mat = new T.Matrix4().compose(
        new T.Vector3().fromArray(node.translation || [0, 0, 0]),
        new T.Quaternion().fromArray(node.rotation || [0, 0, 0, 1]),
        new T.Vector3().fromArray(node.scale || [1, 1, 1]),
      )
      const p = new T.Vector3()
      for (const prim of model.meshes[node.mesh].primitives) {
        const m = model.materials[prim.material],
          a = get(prim.attributes.POSITION),
          ids = get(prim.indices)
        // Thin transparent cutout billboards would otherwise act as solid walls.
        if (f === 'Garden' && !/Bark|Hedge/.test(m.name)) continue
        const rgb = finishes[m.name] ||
          m.pbrMetallicRoughness.baseColorFactor || [0.062, 0.11, 0.033]
        for (const i of ids) {
          p.fromArray(a, 3 * i).applyMatrix4(mat)
          pos.push(p.x, p.y, p.z)
          colors.push(rgb[0], rgb[1], rgb[2])
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const bvh = new MeshBVH(geo, { maxLeafTris: 6 })
  return { bvh, colors }
}
function integrate({ shared, start, step }) {
  const { bvh, colors } = mesh(),
    out = new Uint8Array(shared)
  const ray = new T.Ray(),
    v = new T.Vector3(),
    u = new T.Vector3(),
    dir = new T.Vector3(),
    normal = new T.Vector3()
  const sun = new T.Vector3(12, 25, 19).normalize(),
    low = new T.Vector3(-27, 5, -10).normalize()
  const origin3 = new T.Vector3(),
    sums = new Float64Array(32)
  let seed = 137
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function hit(d) {
    ray.direction.copy(d)
    return bvh.raycastFirst(ray, T.DoubleSide, 0.008, 94)
  }
  for (let i = start; i < volume; i += step) {
    seed = Math.imul(i + 181, 179424673) >>> 0
    const x = i % nx,
      y = Math.floor(i / nx) % ny,
      z = Math.floor(i / (nx * ny))
    origin3.set(origin[0] + spacing * x, origin[1] + spacing * y, origin[2] + spacing * z)
    sums.fill(0)
    const rot = rand() * 6.283185307
    for (let j = 0; j < rays; j++) {
      const dy = 1 - (2 * (j + 0.5)) / rays,
        r = Math.sqrt(1 - dy * dy),
        phi = 2.39996323 * j + rot
      const dx = r * Math.cos(phi),
        dz = r * Math.sin(phi)
      dir.set(dx, dy, dz)
      ray.origin.copy(origin3)
      let h = hit(dir),
        opened = !h && dy > 0 ? 1 : 0
      let a = 0,
        b = 0,
        c = 0,
        d = 0,
        e = 0,
        f = 0,
        cr = 1,
        cg = 1,
        cb = 1
      for (let bounce = 0; h && bounce < 2; bounce++) {
        normal.copy(h.face.normal)
        if (normal.dot(dir) > 0) normal.negate()
        const off = h.face.a * 3
        cr *= colors[off]
        cg *= colors[off + 1]
        cb *= colors[off + 2]
        ray.origin.copy(h.point).addScaledVector(normal, 0.014)
        const m = Math.max(normal.dot(sun), 0),
          k = Math.max(normal.dot(low), 0)
        if (m > 0 && !hit(sun)) {
          a += cr * m * 1.1
          b += cg * m * 0.985
          c += cb * m * 0.84
        }
        if (k > 0 && !hit(low)) {
          d += cr * k * 0.39
          e += cg * k * 0.164
          f += cb * k * 0.054
        }
        // Lambertian illumination of the passage floor under the two strips of fixtures.
        const q = ray.origin
        if (q.z < 2 && q.z > -12 && Math.abs(q.x) < 5.2 && q.y < 5) {
          const lx = (q.x < 0 ? -2.51 : 2.51) - q.x,
            ly = 4.996 - q.y
          const lz = -0.62 - 2.73 * T.MathUtils.clamp(Math.round((-q.z - 0.62) / 2.73), 0, 4) - q.z
          const w = lx * lx + ly * ly + lz * lz
          const g =
            (0.72 * Math.max(0, normal.x * lx + normal.y * ly + normal.z * lz)) /
            (Math.sqrt(w + 0.01) * (1 + 0.25 * w))
          d += cr * g
          e += cg * g * 0.631
          f += cb * g * 0.327
        }
        // Cosine-weighted hemisphere sampling cancels the BRDF/pdf factor.
        const theta = 6.2831853 * rand(),
          rr = Math.sqrt(rand())
        u.set(0, Math.abs(normal.y) < 0.96 ? 1 : 0, Math.abs(normal.y) < 0.96 ? 0 : 1)
          .cross(normal)
          .normalize()
        v.crossVectors(normal, u)
        dir
          .copy(normal)
          .multiplyScalar(Math.sqrt(1 - rr * rr))
          .addScaledVector(u, rr * Math.cos(theta))
          .addScaledVector(v, rr * Math.sin(theta))
        h = hit(dir)
        if (!h && dir.y > 0) {
          const sky = 0.54 + 0.46 * dir.y
          a += cr * sky * 0.39
          b += cg * sky * 0.49
          c += cb * sky * 0.64
          d += cr * sky * 0.16
          e += cg * sky * 0.187
          f += cb * sky * 0.307
        }
      }
      for (let l = 0; l < 4; l++) {
        const w = l === 0 ? 1 : l === 1 ? 2 * dx : l === 2 ? 2 * dy : 2 * dz,
          t = l * 4
        sums[t] += a * w
        sums[t + 1] += b * w
        sums[t + 2] += c * w
        sums[t + 3] += opened * w
        sums[t + 16] += d * w
        sums[t + 17] += e * w
        sums[t + 18] += f * w
        sums[t + 19] += opened * w
      }
    }
    for (let k = 0; k < 32; k++) {
      const v = sums[k] / rays
      const code =
        k % 16 < 4
          ? Math.sqrt(Math.max(0, v)) * 255
          : 128 + Math.sign(v) * Math.sqrt(Math.abs(v)) * 127
      out[(k >> 2) * volume * 4 + i * 4 + (k % 4)] = Math.min(255, Math.max(0, Math.round(code)))
    }
  }
}
if (isMainThread) {
  const shared = new SharedArrayBuffer(total),
    step = Math.min(8, Math.max(1, availableParallelism() - 2))
  console.log(volume, 'locations,', rays * volume, 'primary rays,', step, 'workers')
  await Promise.all(
    Array.from(
      { length: step },
      (_, start) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: { shared, start, step },
          })
          worker
            .on('error', reject)
            .on('exit', (code) => (code ? reject(Error('Worker exit ' + code)) : resolve()))
        }),
    ),
  )
  const result = new Uint8Array(shared)
  if (!result.some((x) => x > 150)) throw Error('No sky in bake')
  writeFileSync(url(studio ? '../studio/viewer/irradiance.bin' : '../assets/irradiance.bin'), result)
  console.log('Saved', total, 'bytes')
} else integrate(workerData)
