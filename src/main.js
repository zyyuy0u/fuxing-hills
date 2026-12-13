import { course, lapStart } from './lap.js'
import { loadCampus } from './assets.js'
import { engine } from './engine.js'
import { spots, doors } from './layout.js'
import { icon } from './icons.js'
import { map } from './map.js'
const $ = (id) => document.getElementById(id),
  on = (id, cb) => ($(id).onclick = cb)
const clamp = (x, l, h) => Math.min(h, Math.max(l, x))
async function start() {
  const assets = await loadCampus()
  const game = engine($('game'), null, assets)
  const { p, keys, joy, dist, nearest } = game
  let view = '',
    active = 0,
    photos = {},
    last = 0,
    light = 2,
    muted = true,
    context,
    motor,
    volume,
    timer,
    cache = '',
    pointer = null
  const storeKey = 'fuxing.photo.v1'
  try {
    photos = JSON.parse(localStorage.getItem(storeKey) || '{}') || {}
  } catch {}
  function next() {
    active = spots.findIndex((a) => !photos[a.i])
  }
  next()
  const count = () => Object.keys(photos).length
  let lap = null,
    best = 0
  try {
    best = Number(localStorage.getItem('fuxing.best')) || 0
  } catch {}
  const target = () => (lap ? course[lap.index] : spots[active])
  function setLap(v) {
    lap = v
    $('mission').querySelector('b').textContent = v ? '環場計時跑' : '校園攝影誌'
    $('mission').querySelector('.cam').innerHTML = icon(v ? 'run' : 'camera')
    $('mission').querySelector('.counter').innerHTML =
      '<strong id="score">0</strong> / ' + (v ? course.length : 7)
    $('mission').onclick = v ? menu : album
  }
  function startLap() {
    setLap({ index: 0, time: 0, moving: false })
    game.go(lapStart)
    p.first = false
    close()
    speak('移動後開始計時，沿跑道依序通過黃圈')
  }
  function lapTick(dt) {
    if (!lap) return
    if (game.speed > 0.05) lap.moving = true
    if (lap.moving) lap.time += dt
    if (dist(target()) < 2.63) {
      lap.index++
      chime(lap.index * 21 + 454)
      if (lap.index === course.length) {
        let result = lap.time,
          record = !best || result < best
        if (record) {
          best = result
          try {
            localStorage.setItem('fuxing.best', String(best))
          } catch {}
        }
        setLap(null)
        modal(
          'finish',
          record ? '個人最佳紀錄！' : '完成一圈',
          '<p>本次成績　' +
            result.toFixed(2) +
            ' 秒　　最佳成績　' +
            best.toFixed(2) +
            ' 秒</p><div class="row"><button id="retry">再跑一次</button><button class="primary" id="back">繼續探索</button></div>',
        )
        on('retry', startLap)
        on('back', close)
      }
    }
  }
  function speak(s) {
    $('toast').textContent = s
    clearTimeout(timer)
    timer = setTimeout(() => ($('toast').textContent = ''), 2450)
  }
  function toggleSound() {
    muted = !muted
    if (!context) {
      context = new AudioContext()
      motor = context.createOscillator()
      volume = context.createGain()
      motor.type = 'triangle'
      volume.gain.value = 0
      motor.connect(volume).connect(context.destination)
      motor.start()
    }
    context.resume()
    $('volume').innerHTML = icon(muted ? 'off' : 'on')
    chime(600)
  }
  function chime(hz) {
    if (!context || muted) return
    const t = context.currentTime,
      g = context.createGain(),
      o = context.createOscillator()
    o.frequency.value = hz
    g.gain.setValueAtTime(0.07, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25)
    o.connect(g).connect(context.destination)
    o.start()
    o.stop(t + 0.27)
  }
  function resetInput() {
    game.clear()
    pointer = null
    $('stick').firstElementChild.style.transform = ''
    $('sprint').classList.remove('active')
  }
  function modal(id, title, body) {
    resetInput()
    view = id
    $('overlay').hidden = false
    $('hud').hidden = true
    $('title').textContent = title
    $('content').innerHTML = body
    document.querySelector('article').scrollTop = 0
    if (volume) volume.gain.value = 0
  }
  function close() {
    view = ''
    $('overlay').hidden = true
    $('hud').hidden = false
    last = performance.now()
    $('content').innerHTML = ''
  }
  function menu() {
    modal(
      'menu',
      '遊戲暫停',
      '<div class="row"><button id="back" class="primary">繼續遊戲</button><button id="atlas">校園地圖</button><button id="album">攝影誌 ' +
        count() +
        ' / 7</button></div>' +
        '<p>用 WASD 走動，按住 Shift 跑步。拖曳畫面或用 Q、E 轉向，滾輪調整鏡頭距離，V 切換第一與第三人稱。按 T 或點選右上角時間，可切換晴天與雨後黃昏。按 F 上車或下車，車輛不在身邊時會移到你身旁。騎車時 W 加速，S 倒車，A、D 轉向，空白鍵煞車。</p>' +
        '<p>按 M 開啟地圖。到黃圈附近按 C 拍照，收集七個地標。走到復興大樓穿堂或圖書館門口，按 R 參觀室內。觸控裝置可用左搖桿移動、拖曳右側轉向、點選提示進門。</p>' +
        '<div class="row"><button id="lap">' +
        (lap ? '結束計時跑' : '環場計時跑　' + (best ? best.toFixed(2) + ' 秒' : '挑戰一圈')) +
        '</button></div><div class="options"><label>畫質　<select id="quality"><option>效能</option><option>標準</option><option>高解析</option></select></label><button class="action" id="sound">音效　' +
        (muted ? '關' : '開') +
        '</button><button class="action" id="full">切換全螢幕</button></div>' +
        '<div class="row"><button id="home">回到起點</button><button id="reset">清除攝影誌</button></div>' +
        '<p>臺北市立復興高級中學 · 非官方互動作品<br>參考校方 115 學年配置圖與公開照片。尺寸、坡度、內裝及人物皆含推估，僅供遊戲體驗。環境貼圖來自 Poly Haven（CC0）。</p>',
    )
    on('back', close)
    on('atlas', () => atlas())
    on('album', album)
    on('lap', () => {
      if (lap) {
        setLap(null)
        close()
        speak('已結束計時跑')
      } else startLap()
    })
    $('quality').selectedIndex = game.quality
    $('quality').onchange = () => game.resize($('quality').selectedIndex)
    on('sound', () => {
      toggleSound()
      menu()
    })
    on('full', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        $('full').textContent = '裝置不支援'
      }
    })
    on('home', () => {
      setLap(null)
      game.go(spots[0])
      p.first = false
      p.zoom = 5.28
      close()
    })
    on('reset', () => {
      modal(
        'reset',
        '清除本機攝影誌？',
        '<p>這將移除本瀏覽器儲存的遊戲照片與打卡進度，無法復原。</p><div class="row"><button id="cancel">取消</button><button id="confirm">確定清除</button></div>',
      )
      on('cancel', menu)
      on('confirm', () => {
        photos = {}
        next()
        try {
          localStorage.removeItem(storeKey)
        } catch {}
        close()
        speak('已清除攝影誌')
      })
    })
  }
  function atlas(i = active === -1 ? 0 : active) {
    const closeTo = (a) => Math.hypot((p.room || p).x - a.x, (p.room || p).z - a.z)
    if (lap) {
      speak('請先在暫停選單結束計時跑')
      menu()
      return
    }
    modal(
      'map',
      '校園地圖',
      '<div class="mapgrid"><canvas id="big" width="820" height="850"></canvas><div>' +
        spots
          .map(
            (a) =>
              '<button class="place ' +
              (a.i === i ? 'active' : '') +
              '" id="spot' +
              a.i +
              '">' +
              (a.i + 1) +
              '　' +
              a.name +
              '<span>' +
              (photos[a.i] ? '✓ 已拍攝' : Math.round(closeTo(a)) + ' m') +
              '</span></button>',
          )
          .join('') +
        '<p>' +
        spots[i].description +
        '</p><div class="row"><button id="track">標記目的地</button><button class="primary" id="go">快速移動</button></div></div></div>' +
        '<p>可入內參觀　<button class="action" id="class">復興大樓 4F · 110</button>　<button class="action" id="library">圖書館 3F · 自習室</button></p>',
    )
    const pos = p.room ? { ...p.room, yaw: 0 } : p
    map($('big'), pos, spots[i], photos, true, i)
    $('big').onclick = (e) => {
      let cv = $('big'),
        box = cv.getBoundingClientRect(),
        scale = (Math.min(box.width / cv.width, box.height / cv.height) * cv.height) / 223
      let x = (e.clientX - box.x - box.width / 2) / scale,
        z = (e.clientY - box.y - box.height / 2) / scale + 27
      let a = spots
        .slice()
        .sort((a, b) => Math.hypot(x - a.x, z - a.z) - Math.hypot(x - b.x, z - b.z))[0]
      atlas(a.i)
    }
    for (let a of spots) on('spot' + a.i, () => atlas(a.i))
    on('track', () => {
      active = i
      close()
      speak('已標記　' + target().name)
    })
    on('go', () => {
      active = i
      game.go(spots[i])
      close()
      speak(spots[i].name)
    })
    for (let d of doors)
      on(d.id, () => {
        game.go(spots[0])
        game.enter(d)
        close()
        speak(d.level + ' · ' + d.name)
      })
  }
  function album() {
    if (lap) {
      menu()
      return
    }
    modal(
      'album',
      '校園攝影誌　' + count() + ' / 7',
      '<div class="album">' +
        spots
          .map(
            (a) =>
              '<button class="card" id="card' +
              a.i +
              '">' +
              (photos[a.i]
                ? '<img alt="' + a.name + '">'
                : '<div class="empty">' + icon('camera') + '</div>') +
              '<div>' +
              (a.i + 1) +
              '　' +
              a.name +
              '</div></button>',
          )
          .join('') +
        '</div><p>' +
        (count() === 7
          ? '七個地標已集齊！點選照片可以開啟或下載。'
          : '選擇尚未拍攝的地標查看位置，靠近標記後按 C 拍照。') +
        ' 照片只存於此瀏覽器。</p><div class="row"><button id="atlas">校園地圖</button><button id="back" class="primary">繼續探索</button></div>',
    )
    for (let a of spots) {
      let id = 'card' + a.i
      if (photos[a.i]) $(id).firstChild.src = photos[a.i]
      on(id, () => (photos[a.i] ? preview(photos[a.i], a.name, '') : atlas(a.i)))
    }
    on('atlas', () => atlas())
    on('back', close)
  }
  function preview(data, title, msg) {
    modal(
      'photo',
      title,
      '<img class="preview" id="photo" alt="遊戲內攝影"><p>' +
        msg +
        '</p><div class="row"><button id="save">下載照片</button><button id="album">攝影誌</button><button id="back" class="primary">繼續探索</button></div>',
    )
    $('photo').src = data
    on('save', () => {
      let link = document.createElement('a')
      link.download = '復興山城-' + title + '.jpg'
      link.href = data
      link.click()
    })
    on('album', album)
    on('back', close)
  }
  function shot() {
    if (lap) {
      speak('計時跑結束後可拍照')
      return
    }
    if (view) return
    const a = !p.room && (target() && dist(target()) <= 8.25 ? target() : nearest())
    const valid = a && dist(a) <= 8.25
    const title = p.room ? p.room.name : valid ? a.name : '山城隨拍'
    game.render(0, null)
    const frame = $('game'),
      data = frame.toDataURL('image/jpeg', 0.94)
    let msg = p.room ? '室內隨拍可下載留存。' : '靠近地圖上的攝影點即可收入攝影誌。'
    if (valid) {
      const cv = document.createElement('canvas'),
        factor = Math.min(1, 870 / Math.max(frame.width, frame.height))
      cv.width = frame.width * factor
      cv.height = frame.height * factor
      cv.getContext('2d').drawImage(frame, 0, 0, cv.width, cv.height)
      if (!photos[a.i]) {
        photos[a.i] = cv.toDataURL('image/jpeg', 0.81)
        msg =
          count() === 7
            ? '完成校園攝影誌！七個地標已全部收集。'
            : '已收入校園攝影誌　' + count() + ' / 7'
        try {
          localStorage.setItem(storeKey, JSON.stringify(photos))
        } catch {
          msg += '　瀏覽器無法儲存，請先下載照片。'
        }
      } else msg = '已拍過此地標。攝影誌會保留第一次的照片。'
      if (a.i === active) next()
    }
    chime(980)
    $('flash').animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 320 })
    preview(data, title, msg)
  }
  function enter() {
    if (lap) return
    if (p.room) {
      game.enter(p.room)
      speak('返回校園')
      return
    }
    const d = game.door()
    if (!d) {
      speak('靠近復興大樓穿堂或圖書館入口')
      return
    }
    if (game.enter(d)) speak(d.level + ' · ' + d.name)
    else speak('請先下車')
  }
  function ride() {
    if (lap) {
      speak('計時跑期間限徒步')
      return
    }
    speak(game.ride())
  }
  function first() {
    p.first = !p.first
    p.pitch = p.first ? 0 : p.room ? 0.31 : 0.046
    speak(p.first ? '第一人稱' : '第三人稱')
  }
  function changeTime() {
    light = (light + 1) % 3
    game.light(light)
    $('time').querySelector('i').innerHTML = icon(light === 2 ? 'rain' : 'sun')
    $('clock').textContent = ['15:30', '10:20', '17:10'][light]
    speak(['晴天午後', '晴天上午', '雨後黃昏'][light])
  }
  on('mission', album)
  on('radar', () => atlas())
  on('close', close)
  on('pause', menu)
  on('time', changeTime)
  on('view', first)
  on('ride', ride)
  on('shutter', shot)
  on('volume', toggleSound)
  $('volume').innerHTML = icon('off')
  on('sprint', () => {
    let b = $('sprint').classList.toggle('active')
    if (b) keys.add('ShiftLeft')
    else keys.delete('ShiftLeft')
  })
  $('overlay').onclick = (e) => {
    if (e.target === $('overlay')) close()
  }
  addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
    let a = e.code
    if (a === 'Escape') {
      view ? close() : menu()
      return
    }
    if (a === 'KeyM') {
      view === 'map' ? close() : atlas()
      return
    }
    if (view) return
    if (a === 'Space' || a.startsWith('Arrow')) e.preventDefault()
    keys.add(a)
    const fn = { KeyT: changeTime, KeyF: ride, KeyC: shot, KeyR: enter, KeyV: first, KeyP: album }[
      a
    ]
    if (fn) fn()
  })
  addEventListener('keyup', (e) => keys.delete(e.code))
  addEventListener('blur', resetInput)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !view) menu()
  })
  const screen = $('game')
  screen.onpointerdown = (e) => {
    screen.setPointerCapture(e.pointerId)
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  screen.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId || view) return
    game.look(e.clientX - pointer.x, e.clientY - pointer.y)
    pointer.x = e.clientX
    pointer.y = e.clientY
  }
  screen.onlostpointercapture = () => (pointer = null)
  screen.oncontextmenu = (e) => e.preventDefault()
  screen.onwheel = (e) => {
    p.zoom = clamp(p.zoom + e.deltaY * 0.003, 2.4, 7.9)
  }
  let stick = $('stick')
  function drag(e) {
    const b = stick.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2,
      r = Math.max(40, Math.hypot(x, y))
    joy.x = x / r
    joy.y = y / r
    stick.firstElementChild.style.transform = 'translate(' + joy.x * 40 + 'px,' + joy.y * 40 + 'px)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    drag(e)
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) drag(e)
  }
  stick.onlostpointercapture = () => {
    joy.x = joy.y = 0
    stick.firstElementChild.style.transform = ''
  }
  function hud(pt) {
    const a = target(),
      d = game.door(),
      near = nearest(),
      indoor = !!p.room
    $('pin').hidden = !pt || indoor
    if (pt && !indoor) {
      if ($('pin').dataset.mode !== String(!!lap)) {
        $('pin').dataset.mode = !!lap
        $('pin').querySelector('i').innerHTML = lap ? icon('run') : icon('camera')
      }
      let x = pt.x,
        y = pt.y
      if (Math.abs(x - innerWidth / 2) < innerWidth * 0.062 && y > innerHeight * 0.54)
        y = innerHeight * 0.53
      if (innerHeight < 480 && Math.abs(x - innerWidth / 2) < 50) x += 59
      const out = pt.behind || x < 45 || x > innerWidth - 45 || y < 90 || y > innerHeight - 35
      if (out) {
        const dir = Math.atan2(a.x - p.x, p.z - a.z) - p.yaw
        x = Math.sin(dir) > 0 ? innerWidth - 50 : 50
        y = innerHeight * 0.56
      }
      $('pin').style.left = x + 'px'
      $('pin').style.top = y + 'px'
      $('meters').textContent = Math.round(dist(a)) + ' m'
    }
    const pos = indoor ? { ...p.room, yaw: 0 } : p
    map($('mini'), pos, a, photos)
    const dir = pos.yaw
    document.querySelector('.north').style.cssText =
      'left:' +
      (50 - Math.sin(dir) * 50) +
      '%;top:' +
      (50 - Math.cos(dir) * 50) +
      '%;transform:translate(-50%,-50%)'
    $('loc').textContent = indoor
      ? p.room.level
      : Math.abs(p.x) < 16 && p.z >= 0 && p.z < 30
        ? '中央廣場'
        : p.x >= -21 && p.x < 31 && p.z >= 31
          ? '運動場'
          : near.area
    $('score').textContent = lap ? lap.index : count()
    $('goal').textContent = lap
      ? lap.time.toFixed(2) + ' 秒 · 通過黃圈'
      : a
        ? '前往' + a.name + '拍照'
        : '已完成所有地標'
    const canShoot = !indoor && dist(near) <= 8.25 && !photos[near.i]
    let action = lap ? '' : indoor ? 'exit' : d && !p.riding ? 'enter' : canShoot ? 'photo' : ''
    let hint = indoor
      ? '<kbd>R</kbd> 返回校園'
      : action === 'enter'
        ? '<kbd>R</kbd> 進入' + d.name
        : action === 'photo'
          ? '<kbd>C</kbd> 拍攝' + near.name
          : ''
    if (cache !== hint) {
      cache = hint
      $('hint').innerHTML = hint
      on('hint', action === 'photo' ? shot : enter)
    }
    const riding = p.riding
    $('speed').innerHTML = riding
      ? '<b>' + Math.round(Math.abs(game.speed) * 3.6) + '</b> km/h'
      : ''
    if ($('commands').dataset.mode !== String(riding)) {
      $('commands').dataset.mode = riding
      $('commands').innerHTML = (
        riding
          ? [
              ['W / S', '加減速'],
              ['A / D', '轉向'],
              ['Space', '煞車'],
              ['F', '下車'],
              ['C', '拍照'],
            ]
          : [
              ['WASD', '移動'],
              ['Shift', '跑步'],
              ['F', '騎車'],
              ['C', '拍照'],
              ['V', '視角'],
            ]
      )
        .map(([key, s]) => '<span><kbd>' + key + '</kbd> ' + s + '</span>')
        .join('')
    }
  }
  function tick(now) {
    requestAnimationFrame(tick)
    if (view) return
    const elapsed = last ? Math.max(0, (now - last) * 0.001) : 0,
      dt = Math.min(elapsed, 0.1)
    last = now
    const pt = game.render(dt, target())
    lapTick(Math.max(dt, elapsed))
    hud(pt)
    if (volume) {
      volume.gain.value = muted || !p.riding ? 0 : 0.046
      motor.frequency.value = 56 + Math.abs(game.speed) * 8
    }
  }
  function begin() {
    $('loading').hidden = true
    requestAnimationFrame(tick)
  }
  if (document.readyState === 'complete') begin()
  else window.addEventListener('load', begin, { once: true })
}
start().catch((e) => {
  console.error(e)
  const loading = $('loading')
  loading.hidden = false
  loading.innerHTML =
    '<strong>校園載入中斷</strong><span>請確認連線，並使用支援 WebGL 2 的瀏覽器。</span><button class="primary" id="retry-load">重新載入</button>'
  $('retry-load').onclick = () => location.reload()
})
