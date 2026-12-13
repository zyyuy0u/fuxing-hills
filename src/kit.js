import * as T from 'three'
import { finishSurfaces, timber } from './surfaces.js'
import road from '../media/asphalt_02.webp'
import tile from '../media/rectangular_facade_tiles.webp'
import concrete from '../media/concrete_wall_004.webp'
import paving from '../media/concrete_pavement_02.webp'
import grass from '../media/grass_ground.webp'
import bark from '../media/bark_brown_01.webp'
import sky from '../media/sky.webp'
export const PI = Math.PI,
  V = T.Vector3
let seed = 827
export function rnd() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
export function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function kit(scene) {
  const blocks = [],
    walls = [],
    batches = new Map(),
    materials = {}
  function block(x, z, w, d, tall = false) {
    const b = [x - w / 2, x + w / 2, z - d / 2, z + d / 2]
    blocks.push(b)
    if (tall) walls.push(b)
  }
  const loader = new T.TextureLoader()
  for (let [n, url, f, v] of [
    ['road', road, 7.4, 1.1],
    ['brick', tile, 2.45, 5.3],
    ['wall', concrete, 4, 2.9],
    ['pave', paving, 3.6, 2.15],
    ['grass', grass, 5, 1.65],
    ['bark', bark, 2, 0.84],
    ['plain', null, 1, 1],
  ]) {
    const t = url ? loader.load(url) : null
    if (t) {
      t.colorSpace = T.SRGBColorSpace
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = 8
    }
    materials[n] = {
      f,
      mat: new T.MeshLambertMaterial({ map: t, vertexColors: true, color: new T.Color(v, v, v) }),
    }
  }
  materials.wood = { f: 2.7, mat: new T.MeshLambertMaterial({ map: timber(), vertexColors: true }) }
  const env = loader.load(sky)
  env.colorSpace = T.SRGBColorSpace
  env.mapping = T.EquirectangularReflectionMapping
  scene.background = env
  scene.backgroundRotation.y = 1.9
  scene.backgroundIntensity = 1.36
  scene.fog = new T.FogExp2(0xd4e4ed, 0.00445)
  const cube = new T.BoxGeometry(),
    pipe = new T.CylinderGeometry(1, 1, 1, 10),
    ball = new T.SphereGeometry(1, 12, 8)
  const m = new T.Matrix4(),
    rot = new T.Quaternion(),
    vec = new V(),
    normal = new V(),
    col = new T.Color(),
    nm = new T.Matrix3()
  const up = new V(0, 1, 0),
    scale = new V()
  // Bake static transform, colour and world-scale UVs into spatial batches.
  function put(g, x, y, z, w, h, d, c, kind = 'plain', q = null) {
    const k = kind + ':' + (Math.floor(x / 64) + 8 * Math.floor(z / 64))
    if (!batches.has(k)) batches.set(k, { p: [], uv: [], n: [], c: [], ix: [], kind })
    const b = batches.get(k),
      { position: p, normal: n, uv } = g.attributes,
      base = b.p.length / 3
    col.set(c)
    m.compose(vec.set(x, y, z), q || rot.identity(), scale.set(w, h, d))
    nm.getNormalMatrix(m)
    const freq = materials[kind].f
    for (let i = 0; i < p.count; i++) {
      vec.fromBufferAttribute(p, i).applyMatrix4(m)
      normal.fromBufferAttribute(n, i).applyMatrix3(nm).normalize()
      b.p.push(vec.x, vec.y, vec.z)
      b.n.push(normal.x, normal.y, normal.z)
      const v = p.getY(i) < 0 && h > 1.5 && y - h * 0.5 < 0.3 ? 0.66 : 1
      b.c.push(col.r * v, col.g * v, col.b * v)
      if (kind === 'wood') b.uv.push(vec.z / freq, (vec.x + vec.y) * 1.6)
      else if (g === cube)
        b.uv.push(
          (Math.abs(normal.x) > 0.8 ? vec.z : vec.x) / freq,
          (Math.abs(normal.y) > 0.8 ? vec.z : vec.y) / freq,
        )
      else b.uv.push((uv.getX(i) * w * 5) / freq, (uv.getY(i) * h) / freq)
    }
    for (let i of g.index.array) b.ix.push(base + i)
  }
  function box(x, y, z, w, h, d, c, kind, ry = 0) {
    put(cube, x, y, z, w, h, d, c, kind, ry ? rot.setFromAxisAngle(up, ry) : null)
  }
  function pole(x, y, z, r, h, c, kind) {
    put(pipe, x, y, z, r, h, r, c, kind)
  }
  function oval(x, y, z, w, h, d, c) {
    put(ball, x, y, z, w, h, d, c)
  }
  function bar(a, b, r, c, kind) {
    const dir = new V().fromArray(b).sub(vec.fromArray(a)),
      l = dir.length()
    put(
      pipe,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      l,
      r,
      c,
      kind,
      rot.setFromUnitVectors(up, dir.normalize()),
    )
  }
  function panel(x, y, z, w, h, map, ry = 0) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, alphaTest: 0.32 }))
    mesh.position.set(x, y, z)
    mesh.rotation.y = ry
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const signs = new Map()
  function sign(x, y, z, w, h, txt, color = '#363435', ry = 0, vertical = false, bg = null) {
    const key = [txt, color, vertical, bg].join()
    if (!signs.has(key))
      signs.set(
        key,
        canvas(vertical ? 160 : 160 * txt.length, vertical ? 160 * txt.length : 160, (g, W, H) => {
          if (bg) {
            g.fillStyle = bg
            g.fillRect(0, 0, W, H)
          }
          g.textAlign = 'center'
          g.textBaseline = 'middle'
          g.font = '900 125px "Noto Serif TC","Microsoft JhengHei",serif'
          g.fillStyle = color
          g.shadowColor = '#160e06'
          g.shadowBlur = 5
          g.shadowOffsetX = 3
          g.shadowOffsetY = 5
          Array.from(txt).forEach((ch, i) =>
            g.fillText(ch, vertical ? 80 : 80 + i * 160, vertical ? 82 + 160 * i : 82),
          )
        }),
      )
    return panel(x, y, z, w, h, signs.get(key), ry)
  }
  function flush() {
    if ([...batches.values()].some((b) => b.kind === 'road')) finishSurfaces(materials, blocks)
    for (let b of batches.values()) {
      let g = new T.BufferGeometry()
      for (let [key, a, n] of [
        ['position', b.p, 3],
        ['normal', b.n, 3],
        ['color', b.c, 3],
        ['uv', b.uv, 2],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(a, n))
      g.setIndex(b.ix)
      const o = new T.Mesh(g, materials[b.kind].mat)
      o.castShadow = !['road', 'grass', 'pave'].includes(b.kind)
      o.receiveShadow = true
      scene.add(o)
    }
    batches.clear()
  }
  return { scene, block, blocks, walls, box, pole, oval, bar, sign, panel, flush }
}
