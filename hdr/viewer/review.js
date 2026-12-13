import { walker } from './walk.js'
import { indirectLight } from './lighting.js'
import { lens } from './camera.js'
import { wetGround } from './wet.js'
import { campusSky } from './sky.js'
import { campusDetails } from './details.js'
let motion,
  sky,
  water,
  probes,
  props,
  student,
  dusk = true,
  settle = 1.2
const mobile = matchMedia('(max-width: 820px)').matches
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
const $ = (id) => document.getElementById(id)
const video = $('video'),
  frame = $('frame'),
  stage = $('stage'),
  notes = []
const report = (s) => {
  $('notice').textContent = s
}
const profiles = {
  compare: [[-0.64, 1.64, 37.45], [0.26, 10.7, 0], 67],
  axis: [[0, 1.64, 36], [0, 6.35, 0], 54],
  explore: [[0, 1.98, 19.8], [0, 1.39, 15], 63],
  entry: [[3.36, 1.6, 10.5], [-1.85, 2.7, 0.42], 44],
  lift: [[-1.8, 1.66, 14], [-9.4, 6, 0], 54],
  front: [[0.94, 1.26, 3.46], [0, 0.89, 0], 33],
  back: [[-0.94, 1.52, -1.82], [0, 1.16, 0], 33],
}
let current = 'axis',
  videoURL = null,
  dirty = true,
  character = false,
  playing = false,
  mixer,
  action
function size() {
  const area = stage.getBoundingClientRect()
  const aspect =
    videoURL && video.videoWidth ? video.videoWidth / video.videoHeight : area.width / area.height
  const width = Math.max(1, Math.round(Math.min(area.width, area.height * aspect))),
    height = Math.max(1, Math.round(width / aspect))
  frame.style.width = width + 'px'
  frame.style.height = height + 'px'
  renderer.setSize(width, height, false)
  camera.aspect = aspect
  camera.updateProjectionMatrix()
  dirty = true
}
const world = new T.Scene(),
  campus = new T.Group(),
  camera = new T.PerspectiveCamera(41, 1, 0.025, 180)
const renderer = new T.WebGLRenderer({
  canvas: $('screen'),
  antialias: true,
  powerPreference: 'high-performance',
})
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.18 : 1.45))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
renderer.toneMapping = T.ACESFilmicToneMapping
const fx = lens(renderer, mobile)
$('range').textContent = fx.hdr ? 'HDR · GI' : 'SDR · GI'
const control = new OrbitControls(camera, renderer.domElement)
control.maxPolarAngle = Math.PI * 0.583
control.addEventListener('change', () => {
  dirty = true
  settle = 1.4
})
const loader = new GLTFLoader()
const parse = async (n) => {
  const bytes = Uint8Array.from(atob(blobs[n]), (c) => c.charCodeAt(0))
  delete blobs[n]
  return loader.parseAsync(bytes.buffer, '')
}
const sun = new T.DirectionalLight(0xffefd7, 3),
  ambient = new T.HemisphereLight(0xe4f1ff, 0xb49a87, 1.38)
const fill = new T.DirectionalLight(0xc1ddff, 0.85)
fill.position.set(-2, 2, -2)
sun.castShadow = true
sun.shadow.mapSize.setScalar(mobile ? 1536 : 3072)
sun.shadow.bias = -0.0001
world.add(sun, sun.target, ambient, campus, fill)
const ground = new T.Mesh(
  new T.CircleGeometry(30, 64),
  new T.MeshStandardMaterial({ color: 0x778284, roughness: 0.95 }),
)
ground.rotation.x = -Math.PI / 2
ground.receiveShadow = true
world.add(ground)
const warmLights = []
for (const [x, y, z, strength, reach] of [
  [-5.86, 4.67, 0.84, 4.25, 6.6],
  [6.13, 4.76, 3.02, 6.8, 7],
  [0.28, 4.43, -1.65, 4.65, 6.4],
]) {
  const point = new T.PointLight(0xffbb75, 0, reach, 2)
  point.position.set(x, y, z)
  point.userData.strength = strength
  warmLights.push(point)
  campus.add(point)
}
function relight() {
  const night = dusk && !character
  sky.setDusk(night)
  props.setDusk(night)
  for (const p of warmLights) p.intensity = night ? p.userData.strength : 0
  water.setWet(night)
  probes.set(night, !character && $('bounce').checked)
  fx.setup(night, character, !videoURL && $('optics').checked)
  if (character) world.background = new T.Color(0x7c888c)
  world.fog = character
    ? new T.Fog(0x7c888c, 3.5, 10)
    : new T.FogExp2(night ? 0x737b99 : 0xcedae4, night ? 0.0047 : 0.0032)
  world.environmentIntensity = character ? 0.48 : night ? 1.05 : 0.91
  sun.target.position.set(0, character ? 0.86 : 0, character ? 0 : 10)
  sun.position
    .set(...(character ? [-2, 4, 3] : night ? [-37.8, 7, -14] : [15, 31.25, 23.75]))
    .add(sun.target.position)
  sun.color.setHex(night ? 0xffa05a : 0xffefd7)
  sun.intensity = character ? 2.1 : night ? 1.37 : 3.42
  ambient.intensity = character ? 1.26 : night ? 0.041 : 0.07
  fill.intensity = character ? 1 : 0
  renderer.shadowMap.needsUpdate = true
  $('dusk').setAttribute('aria-pressed', String(night))
  $('day').setAttribute('aria-pressed', String(!night))
  $('lighting').hidden = character
  settle = 1.4
  dirty = true
}
for (const id of ['dusk', 'day'])
  $(id).onclick = () => {
    dusk = id === 'dusk'
    relight()
  }
$('bounce').onchange = $('optics').onchange = () => relight()
$('expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await stage.requestFullscreen()
  } catch (e) {
    report('此瀏覽器不支援全螢幕。')
  }
}
document.addEventListener('fullscreenchange', () => {
  $('expand').textContent = document.fullscreenElement ? '退出全螢幕' : '全螢幕'
  size()
})

function updateCamera() {
  camera.fov = Number($('fov').value)
  $('lens').value = camera.fov + '°'
  camera.updateProjectionMatrix()
  dirty = true
}
function preset(id) {
  if (current === 'explore' && id !== 'explore') $('clips').firstElementChild.click()
  current = id
  character = id === 'front' || id === 'back'
  campus.visible = !character
  ground.visible = character
  student.position.set(0, 0.008, character ? 0 : 15)
  student.rotation.y = character ? 0 : Math.PI
  relight()
  const d = character ? 1.6 : 26
  sun.shadow.normalBias = character ? 0.0013 : 0.022
  Object.assign(sun.shadow.camera, {
    top: d,
    bottom: -d,
    left: -d,
    right: d,
    near: 0.1,
    far: character ? 12 : 85,
  })
  sun.shadow.camera.updateProjectionMatrix()
  control.minDistance = character ? 0.41 : 1.4
  control.maxDistance = character ? 7 : 42
  const [eye, focus, fov] = profiles[id]
  camera.position.fromArray(eye)
  control.target.fromArray(focus)
  $('fov').value = fov
  updateCamera()
  for (let b of document.querySelectorAll('[data-view]')) {
    b.setAttribute('aria-pressed', String(b.dataset.view === id))
    if (b.dataset.view === id)
      $('tag').textContent = b.textContent + '　／　' + (character ? '原創角色' : '尺寸待校正')
  }
  $('walkpad').hidden = id !== 'explore'
  $('eye').setAttribute('aria-pressed', 'false')
  $('eye').textContent = '第一人稱  V'
  motion.start(id === 'explore')
  $('clips').hidden = id === 'explore'
  $('animtext').textContent =
    id === 'explore'
      ? 'WASD 走動，拖曳轉向，V 切換第一或第三人稱。'
      : '角色可作為比例參照。步行動作用於原地檢查。'
  renderer.shadowMap.needsUpdate = true
  control.update()
}
function fits(o) {
  o.traverse((c) => {
    if (!c.isMesh) return
    c.castShadow = c.receiveShadow = true
    const mat = c.material
    if (mat.map) mat.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    if (mat.name.startsWith('Garden_') && mat.name !== 'Garden_Bark') {
      mat.transparent = false
      mat.depthWrite = true
      mat.alphaTest = 0.39
      mat.side = T.DoubleSide
      mat.shadowSide = T.DoubleSide
      mat.emissive = new T.Color(0.001, 0.002, 0.0006)
      mat.color.multiplyScalar(0.78)
    }
    // The roof lettering gets a small amount of weathered white reflectance.
    if (mat.name === 'Light' && c.parent.name.includes('Name_Tower')) {
      c.material = mat.clone()
      c.material.emissive.setRGB(0.018, 0.019, 0.021)
    }
    if (mat.name === 'Window') {
      mat.roughness = 0.23
      mat.metalness = 0.63
      mat.envMapIntensity = 1.35
    }
  })
  return o
}
async function init() {
  const [plaza, garden, char] = await Promise.all([
    parse('Plaza'),
    parse('Garden'),
    parse('Student'),
  ])
  sky = campusSky({ THREE: T, scene: world, renderer, mobile })
  campus.add(fits(plaza.scene), fits(garden.scene))
  student = fits(char.scene)
  world.add(student)
  const shade = document.createElement('canvas')
  shade.width = shade.height = 96
  const ctx2 = shade.getContext('2d'),
    gr = ctx2.createRadialGradient(48, 48, 0, 48, 48, 48)
  gr.addColorStop(0, 'rgba(5,7,14,.63)')
  gr.addColorStop(0.52, 'rgba(9,13,19,.24)')
  gr.addColorStop(1, 'rgba(9,12,15,0)')
  ctx2.fillStyle = gr
  ctx2.fillRect(0, 0, 96, 96)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.8, 0.45),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  world.add(shadow)
  const ctx = { THREE: T, renderer, scene: world, camera, plaza: plaza.scene, mobile }
  props = campusDetails(ctx)
  probes = indirectLight()
  probes.apply(campus)
  probes.apply(student)
  water = wetGround(ctx)
  mixer = new T.AnimationMixer(student)
  let buttons = []
  function choose(i) {
    const clip = char.animations[i]
    mixer.stopAllAction()
    playing = !!clip
    if (clip) {
      action = mixer.clipAction(clip)
      action.timeScale = 1
      action.reset().play()
      mixer.update(0)
    }
    for (const [j, b] of buttons.entries()) b.setAttribute('aria-pressed', String(j === i + 1))
    renderer.shadowMap.needsUpdate = true
    dirty = true
  }
  for (let i = -1; i < char.animations.length; i++) {
    const b = document.createElement('button')
    const label = char.animations[i]?.name || ''
    b.textContent =
      i === -1 ? '靜態' : /walk/i.test(label) ? '步行' : /idle/i.test(label) ? '待機' : label
    b.onclick = () => choose(i)
    buttons.push(b)
    $('clips').append(b)
  }
  motion = walker(
    student,
    camera,
    control,
    (walking) => {
      choose(char.animations.findIndex((c) => (walking ? /walk/i : /idle/i).test(c.name)))
      if (action) action.timeScale = walking ? 1.23 / 0.904 : 1
    },
    (first) => {
      $('eye').setAttribute('aria-pressed', String(first))
      $('eye').textContent = first ? '第三人稱  V' : '第一人稱  V'
      $('fov').value = first ? 69 : 63
      updateCamera()
      renderer.shadowMap.needsUpdate = true
    },
    () => !reduce && !videoURL && $('optics').checked,
  )
  $('eye').onclick = () => motion.toggle()
  for (const b of document.querySelectorAll('[data-move]')) {
    b.onpointerdown = (ev) => {
      ev.preventDefault()
      b.setPointerCapture(ev.pointerId)
      motion.hold(b.dataset.move, true)
    }
    b.onpointerup =
      b.onlostpointercapture =
      b.onpointercancel =
        () => motion.hold(b.dataset.move, false)
  }
  choose(-1)
  $('animtext').textContent = '角色可作為比例參照。步行動作用於原地檢查。'
  for (let b of document.querySelectorAll('[data-view]')) b.onclick = () => preset(b.dataset.view)
  $('reset').onclick = () => preset(current)
  $('fov').oninput = updateCamera
  size()
  preset('axis')
  new ResizeObserver(size).observe(stage)
  let last = performance.now(),
    lastWater = 0
  function render(now) {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    motion.tick(dt)
    if (playing) {
      mixer.update(dt)
      if (student.visible) renderer.shadowMap.needsUpdate = true
      dirty = true
    }
    const activeWater = dusk && !character && !reduce && !videoURL
    if (dirty || settle > 0 || (activeWater && now - lastWater > 86)) {
      settle -= dt
      const elapsedWater = Math.min(0.2, (now - lastWater) / 1000)
      lastWater = now
      shadow.visible = student.visible
      if (shadow.visible) {
        shadow.position.copy(student.position)
        shadow.position.y += 0.003
        shadow.rotation.z = student.rotation.y
      }
      camera.updateMatrixWorld()
      water.update(reduce || videoURL ? 0 : elapsedWater)
      fx.render(world, camera, dt)
      const p = camera.position
      $('position').textContent =
        'X ' + p.x.toFixed(2) + '  Y ' + (-p.z).toFixed(2) + '  Z ' + p.y.toFixed(2) + ' m'
      dirty = false
    }
    requestAnimationFrame(render)
  }
  render(last)
  $('loading').hidden = true
}
init().catch((err) => {
  $('loading').textContent = '載入失敗，請用支援 WebGL 2 的桌面瀏覽器開啟。'
  console.error(err)
})
function clearVideo() {
  video.pause()
  video.removeAttribute('src')
  video.load()
  if (videoURL) URL.revokeObjectURL(videoURL)
  videoURL = null
  video.hidden = true
  $('videoUI').hidden = true
  $('choose').value = ''
  $('names').textContent = ''
  if (sky) relight()
  size()
}
$('clear').onclick = clearVideo
function opacity() {
  const value = $('mix').value
  $('opacity').value = value + '%'
  video.style.opacity = value / 100
}
$('mix').oninput = opacity
$('choose').onchange = (e) => {
  const file = e.target.files?.[0]
  if (!file) return
  clearVideo()
  videoURL = URL.createObjectURL(file)
  $('names').textContent = file.name
  relight()
  video.src = videoURL
}
document.querySelector('label[for=choose]').onkeydown = (e) => {
  if (['Enter', ' '].includes(e.key)) {
    $('choose').click()
    e.preventDefault()
  }
}
function time() {
  $('stamp').value = video.currentTime.toFixed(2) + ' / ' + video.duration.toFixed(2) + ' s'
  $('scrub').value = video.currentTime
}
video.onloadedmetadata = () => {
  $('scrub').max = video.duration
  video.hidden = false
  $('videoUI').hidden = false
  opacity()
  size()
  time()
}
video.onerror = () => {
  if (videoURL) {
    clearVideo()
    report('無法解碼這段影片，請改用瀏覽器支援的格式。')
  }
}
video.ontimeupdate = time
video.onplay = () => ($('play').textContent = '暫停')
video.onpause = () => ($('play').textContent = '播放')
$('play').onclick = () => {
  video.paused ? video.play() : video.pause()
}
$('scrub').oninput = () => {
  video.pause()
  video.currentTime = Number($('scrub').value)
}
for (let [id, d] of [
  ['prev', -0.1],
  ['next', 0.1],
])
  $(id).onclick = () => {
    video.pause()
    video.currentTime = T.MathUtils.clamp(video.currentTime + d, 0, video.duration)
  }
const toBlender = (v) => [v.x, -v.z, v.y].map((x) => Number(x.toFixed(4)))
$('add').onclick = () => {
  video.pause()
  notes.push({
    view: current,
    lighting: character ? 'studio' : dusk ? 'rain' : 'day',
    asset: character ? 'Student' : 'Plaza',
    camera_m: toBlender(camera.position),
    look_at_m: toBlender(control.target),
    vertical_fov_deg: camera.fov,
    aspect: camera.aspect,
    clip: $('names').textContent || null,
    seconds: videoURL ? video.currentTime : null,
    person_m: toBlender(student.position),
    person_visible: student.visible,
    person_yaw_rad: student.rotation.y,
    note: $('memo').value.trim(),
  })
  $('memo').value = ''
  $('download').disabled = false
  report('已記錄 ' + notes.length + ' 個機位，尚未匯出。')
}
$('download').onclick = () => {
  const a = document.createElement('a')
  a.download = 'Fuxing-views.json'
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { format: 'FuxingReview-1', coordinates: 'Blender world XYZ metres, Z up', notes },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  report('已送出 ' + notes.length + ' 筆下載。')
}
