import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import plasterUrl from '../media/concrete_wall_004.webp'
import gritUrl from '../media/asphalt_02.webp'
import skyUrl from '../media/sky.webp'

// Furniture and fittings are visual details attached to the room geometry.
// Keep their seed separate from the furniture layout and the evening scene.
export function daylight({
  lib,
  w,
  d,
  h,
  item,
  art,
  paint,
  neutral,
  silk,
  wood,
  post,
  lit,
  sheet,
  contact,
  label,
}) {
  let seed = 516
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const sides = [-1, 1]
  const half = Math.PI / 2
  const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.15)
  const edge = new RoundedBoxGeometry(1, 1, 1, 1, 0.035)
  const loader = new T.TextureLoader()
  const surface = (url) => {
    const map = loader.load(url)
    map.wrapS = map.wrapT = T.RepeatWrapping
    return map
  }
  const plaster = surface(plasterUrl),
    grit = surface(gritUrl)
  function shader(sh) {
    Object.assign(sh.uniforms, {
      enclosure: { value: new T.Vector3(w, h, d) },
      stucco: { value: plaster },
      grain: { value: grit },
    })
    sh.vertexShader =
      'varying vec3 coords;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncoords=(instanceMatrix * vec4(position,1.)).xyz;',
      )
    sh.fragmentShader =
      `
    varying vec3 coords;
    uniform sampler2D stucco,grain;
    uniform vec3 enclosure;
    // Offset from the nearest fluorescent fixture in the ceiling grid.
    vec2 fixture(vec2 at){
      vec2 local=mod(at+vec2(1.605,enclosure.z-.25),vec2(3.21,3.1))-vec2(1.605,1.55);
      return max(vec2(0.),abs(local)-vec2(.13,.45));
    }
    float squareLen(vec2 v){return dot(v,v);}
    ` +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 p=coords;
    vec3 n=normalize(inverseTransformDirection(normal,viewMatrix));
    vec3 viewDir=normalize(cameraPosition-p);
    vec3 wall=enclosure-abs(p);
    vec3 edge=1.-smoothstep(vec3(0.),vec3(.83,.69,.76),wall);
    float nearFloor=1.-smoothstep(.01,.88,p.y);
    float corner=max(edge.x*edge.z,max(edge.x,edge.z)*max(nearFloor,edge.y));
    vec2 grainPos=abs(n.y)>.6?p.xz:abs(n.x)>.6?p.zy:p.xy;
    float pores=texture2D(grain,grainPos*.85).r-.34;
    float broad=texture2D(stucco,grainPos*.25).r-.51;
    float isWall=1.-smoothstep(.0,.15,min(wall.x,wall.z));
    float wear=clamp(pores*.65+broad*(.08+.34*isWall),-.23,.17);
    float lightwell=exp(-max(0.,enclosure.x-p.x)*.49);
    float top=max(0.,n.y);
    float pool=exp(-squareLen(fixture(p.xz))*.96);
    float occlusion=(1.-.49*corner)*(1.-.31*nearFloor);
    float indirect=.61+.11*smoothstep(0.,1.7,p.y)+.09*pool;
    vec3 bounce=vec3(.70,.87,1.)*lightwell*(.36+.27*n.x+.23*top);
    bounce+=vec3(.81,.89,1.)*(.54*pool*edge.y+.07*smoothstep(-3.,4.,p.x));
    float right=exp(-abs(enclosure.x+p.x)*1.54);
    bounce+=vec3(.63,.91,.93)*right*.18;
    // Contact shade along the chalk rail and the bases of study partitions.
    if(enclosure.z<10.){
      vec2 a=vec2(max(0.,abs(p.x)-3.08),max(0.,abs(p.y-1.71)-.80));
      if(p.z<0. && wall.z<.012)occlusion*=1.-.50*exp(-squareLen(a)*53.);
      if(p.z<0. && wall.z<.43)bounce+=vec3(1.,.97,.80)*exp(-squareLen(vec2(a.x,p.y-2.51))*6.)*.64;
      if(abs(p.z+4.73)<.5 && abs(p.x)<.8 && p.y<.97)occlusion*=.68+.31*smoothstep(.0,.11,.97-p.y);
    }else if(abs(p.x)>1. && abs(p.x)<3.43 && p.y>.771 && p.y<1.25 && abs(p.z)<14.5){
      float dist=abs(mod(p.z+13.46+1.3125,2.625)-1.3125);
      occlusion*=1.-.52*exp(-abs(p.y-.78)*14.-dist*8.);
    }
    outgoingLight=(outgoingLight*indirect+diffuseColor.rgb*bounce)*occlusion*(1.+wear);
    // Approximate the polished floor's view-dependent strip and window
    // reflections. The same microtexture scatters them across tile joints.
    if(p.y<.002 && top>.98){
      vec3 ray=reflect(-viewDir,n);
      ray.xz+=vec2(pores,broad)*.28;
      float grazing=pow(1.-max(viewDir.y,0.),2.);
      vec3 point=p+ray*enclosure.y/max(.02,ray.y);
      float inRoom=1.-smoothstep(.0,1.5,max(abs(point.x)-enclosure.x,abs(point.z)-enclosure.z));
      float glint=inRoom/(1.+squareLen(fixture(point.xz)*vec2(3.2,1.32)));
      vec3 pane=p+ray*wall.x/max(.001,ray.x);
      float sky=smoothstep(.72,1.4,pane.y)*(1.-smoothstep(2.6,3.45,pane.y));
      sky*=1.-smoothstep(enclosure.z-.6,enclosure.z+.6,abs(pane.z));
      outgoingLight+=vec3(.84,.92,1.)*(.48*glint+.44*sky+.04)*grazing*clamp(.79+wear*2.,.2,1.);
      vec2 grid=abs(fract((p.xz+enclosure.xz)*round(enclosure.xz/.32)/(2.*enclosure.xz))-.5);
      outgoingLight*=1.-.32*smoothstep(.491,.5,max(grid.x,grid.y));
    }else if(top>.8 && p.y>.74 && p.y<1.28){
      outgoingLight+=vec3(.75,.86,1.)*pow(1.-max(dot(viewDir,n),.0),3.)*(.032+.088*lightwell);
    }
    #include <opaque_fragment>`,
      )
  }
  function sky(hills) {
    const sky = loader.load(skyUrl, (source) => {
      const c = hills.image.getContext('2d')
      const clouds = paint(2048, 230, (ctx, W, H) => {
        ctx.drawImage(source.image, 1536, 370, 2048, 510, 0, 0, W, H)
        const blend = ctx.createLinearGradient(0, 0, 0, H)
        blend.addColorStop(0, '#0009')
        blend.addColorStop(0.52, '#0008')
        blend.addColorStop(1, '#0000')
        ctx.globalCompositeOperation = 'destination-in'
        ctx.fillStyle = blend
        ctx.fillRect(0, 0, W, H)
      })
      c.drawImage(clouds.image, 0, 0)
      clouds.dispose()
      hills.needsUpdate = true
      sky.dispose()
    })
    art(w + 53, 0, 0, 224, 55, hills, -half, true)
  }
  // Insets and highlights on the rolled aluminium frame, the exposed slider
  // tracks and the gaskets on the separate upper ventilation panes.
  function windows() {
    const trim = 0x97a4a6
    for (const [y, depth] of [
      [1, 0.067],
      [2.29, 0.019],
      [2.36, 0.013],
      [h - 0.48, 0.017],
    ]) {
      item(w - 0.045, y, 0, 0.098, depth, d * 2, trim, silk)
      item(w - 0.097, y - 0.01, 0, 0.008, 0.012, 2 * d, 0x364348)
    }
    const n = lib ? 36 : 14
    for (let i = 1; i < n; i++) {
      const z = -d + (i * d * 2) / n
      for (const e of sides) {
        item(w - 0.024, 1.65, z + 0.031 * e, 0.08, 1.29, 0.012, 0x283633)
        item(w - 0.026, (h + 1.88) * 0.5, z + 0.033 * e, 0.083, h - 2.78, 0.016, 0x44504f)
      }
      if (i % 2) {
        item(w - 0.079, 1.42, z, 0.065, 0.115, 0.04, 0x516061, silk)
        item(w - 0.111, 1.453, z + 0.027, 0.022, 0.031, 0.082, trim, silk)
      }
    }
    const glass = paint(512, 768, (c, W, H) => {
      const g = c.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, '#c4dbef70')
      g.addColorStop(0.54, '#eaffff09')
      g.addColorStop(1, '#bfdeee49')
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      for (let j = 0; j < 3200; j++) {
        c.fillStyle = random() < 0.8 ? '#ffffff4a' : '#273c4114'
        c.fillRect(random() * W, random() * H, random() * 2, random() * 2)
      }
      for (let j = 0; j < 25; j++) {
        c.fillStyle = '#ffffff07'
        c.fillRect(random() * W, random() * H, 1 + random() * 4, 120 + random() * 600)
      }
    })
    const pane = new T.MeshBasicMaterial({ map: glass, transparent: true, depthWrite: false })
    for (let i = 0; i < n; i++)
      item(
        w + 0.044,
        (h + 0.5) / 2,
        -d + ((i + 0.5) * 2 * d) / n,
        (2 * d) / n,
        h - 1.47,
        1,
        0xffffff,
        pane,
        -half,
        sheet,
      )
    // Secondary crowns, trunks, rooftop pipes and water tank rims give
    // different depths to the view through the long bank of windows.
    const crown = paint(512, 512, (c) => {
      for (let i = 0; i < 60; i++) {
        const a = random() * 6.28,
          r = Math.sqrt(random()) * 184
        const px = 256 + Math.cos(a) * r,
          py = 246 + Math.sin(a) * r
        c.strokeStyle = '#4b5b41'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(256, 460)
        c.quadraticCurveTo(235, 350, px, py)
        c.stroke()
      }
      for (let i = 0; i < 112; i++) {
        const a = random() * 6.28,
          r = Math.sqrt(random()) * 186
        const x = 256 + Math.cos(a) * r,
          y = 210 + Math.sin(a) * r
        for (let j = 0; j < 175; j++) {
          const ang = random() * 6.28,
            rad = Math.sqrt(random()) * 51
          const dy = Math.sin(ang) * rad
          c.fillStyle =
            'hsl(' +
            (77 + random() * 30) +
            ',33%,' +
            (29 + (245 - y) * 0.08 + random() * 18 - dy * 0.27) +
            '%)'
          c.beginPath()
          c.ellipse(x + Math.cos(ang) * rad, y + dy, 4, 2, ang, 0, Math.PI * 2)
          c.fill()
        }
      }
    })
    const leaves = new T.MeshBasicMaterial({ map: crown, alphaTest: 0.36 })
    for (let z = -d - 6; z < d + 7; z += 2.53) {
      const x = w + 3.2 + random() * 5,
        y = -1.3 + random() * 2.5 + 0.44 * Math.sin(z)
      item(x, y - 2.7, z, 0.167, 2.5, 0.167, 0x534e3d, lit, 0, post)
      item(x, y, z, 4.3, 4.6, 1, random() < 0.46 ? 0xbdd8b2 : 0xfbfff5, leaves, -half + 0.3 * random(), sheet)
    }
  }
  // A pleated cloth mesh with a cinched waist. The lower hem hangs free.
  const fabric = new T.PlaneGeometry(1, 1, 96, 30)
  const pos = fabric.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      a = x * Math.PI * 15
    const cinch = Math.exp(-Math.pow((y + 0.23) * 7, 2))
    pos.setXYZ(
      i,
      x * (1 - 0.58 * cinch) + 0.009 * Math.sin(12 * y),
      y + 0.004 * Math.cos(a),
      (0.038 * Math.sin(a) + 0.01 * Math.cos(a * 2)) * (1 - 0.26 * cinch),
    )
  }
  fabric.computeVertexNormals()
  const linen = new T.MeshLambertMaterial({ side: T.DoubleSide })
  function curtain(z) {
    item(w - 0.37, 1.923, z, 0.826, 2.46, 1, 0x82aba8, linen, -half, fabric)
    item(w - 0.388, 1.36, z, 0.154, 0.104, 0.373, 0x46706b, neutral, 0, rounded)
    for (const s of sides) item(w - 0.456, 1.36 + s * 0.039, z, 0.012, 0.007, 0.341, 0x91b5b0)
    for (let i = -3; i <= 3; i++) item(w - 0.37, 3.164, z + i * 0.116, 0.027, 0.081, 0.018, 0x848f91, silk)
  }
  function fixture(x, z) {
    for (const s of sides) {
      item(x + s * 0.252, h - 0.11, z, 0.014, 0.044, 1.22, 0xbbc3bd, silk)
      item(x, h - 0.12, z + s * 0.58, 0.489, 0.045, 0.039, 0xb8c2c3)
      item(x + s * 0.069, h - 0.124, z, 0.009, 0.038, 1.153, 0xb2b9ba)
    }
    for (let j = -4; j <= 4; j++) item(x, h - 0.136, z + j * 0.122, 0.483, 0.016, 0.009, 0xdce0dc, silk)
  }
  function wipe(c) {
    c.save()
    for (let i = 0; i < 850; i++) {
      c.strokeStyle = random() < 0.55 ? '#d3dfc408' : '#20362d12'
      c.lineWidth = random() * 36 + 6
      const x = random() * 2048,
        y = random() * 512
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 140, y - 70, x + 40 + random() * 167, y + 15)
      c.stroke()
    }
    const haze = c.createLinearGradient(0, 0, 2048, 0)
    haze.addColorStop(0, '#02161057')
    haze.addColorStop(0.62, '#84a6900f')
    haze.addColorStop(1, '#dbe6cd30')
    c.fillStyle = haze
    c.fillRect(0, 0, 2048, 512)
    c.restore()
  }
  // Shared print textures keep the book and stationery batches small.
  const booklets = ['公 民 與 社 會', '高 中 英 文', '基 礎 數 學', '地 理   I'].map(
    (title, i) =>
      new T.MeshLambertMaterial({
        map: paint(256, 320, (c, W, H) => {
          c.fillStyle = ['#497e7e', '#354c70', '#ad6141', '#769674'][i]
          c.fillRect(0, 0, W, H)
          c.fillStyle = '#ede1af'
          c.fillRect(3, 0, 4, H)
          c.fillRect(25, 28, 42, 3)
          for (let k = 0; k < 19; k++) {
            c.strokeStyle = '#ffeddc6b'
            c.lineWidth = 1.3
            c.beginPath()
            c.arc(181, 218, 31 + k * 6, 0.2 * k, Math.PI * 2)
            c.stroke()
          }
          c.font = 'bold 26px sans-serif'
          c.fillText(title, 24, 73)
          c.font = '11px sans-serif'
          c.fillText('普 通 型 高 級 中 等 學 校', 24, 96)
          c.fillStyle = '#fcf2cf'
          c.fillRect(24, 259, 117, 37)
          c.fillStyle = '#31434d'
          c.fillText('班 級　　　　 座 號', 31, 282)
        }),
      }),
  )
  function cover(x, y, z, a) {
    // Use a flat, pre-rotated plane so yaw matches the book underneath.
    item(x, y + 0.0007, z, 0.218, 1, 0.278, 0xffffff, booklets[Math.floor(random() * 4)], a, flat)
  }
  const flat = sheet.clone().rotateX(-half)
  const paper = new T.MeshLambertMaterial({
    map: paint(768, 540, (c) => {
      c.fillStyle = '#fff7e2'
      c.fillRect(0, 0, 768, 540)
      for (const x of [0, 384]) {
        for (let k = 0; k < 20; k++) {
          c.fillStyle = '#bfcfd8'
          c.fillRect(x + 22, 52 + k * 23, 338, 1.4)
          if (random() > 0.76) continue
          c.strokeStyle = '#355c7b'
          c.lineWidth = 1.7
          c.beginPath()
          for (let i = 0, n = 20 + random() * 71; i < n; i++) {
            c.lineTo(x + 28 + i * 3.3, 43 + k * 23 + random() * 13 - i * 0.02)
          }
          c.stroke()
        }
        c.fillStyle = '#d99c88'
        c.fillRect(x + 46, 16, 1.5, 494)
      }
      c.fillStyle = '#704d3488'
      c.fillRect(379, 0, 10, 540)
    }),
  })
  function pages(x, y, z) {
    item(x, y + 0.0208, z, 0.335, 1, 0.226, 0xffffff, paper, 0, flat)
    contactPatch(x, lib ? 0.781 : 0.767, z, 0.342, 0.24)
  }
  const bags = [0x284360, 0x507e77, 0x8a4743, 0x384046, 0xa88d66]
  function bag(x, z, s) {
    const color = bags[Math.floor(random() * bags.length)]
    item(x, 0.646, z, 0.312, 0.374, 0.19, color, neutral, 0, rounded)
    item(x, 0.61, z - 0.097 * s, 0.258, 0.185, 0.074, 0x28313a, neutral, 0, rounded)
    item(x, 0.602, z - 0.105 * s, 0.262, 0.158, 0.067, color, neutral, 0, rounded)
    item(x, 0.721, z - 0.095 * s, 0.084, 0.043, 0.008, 0xd6ba87)
    item(x, 0.724, z - 0.1 * s, 0.055, 0.012, 0.003, 0x664a35)
    item(x + 0.093, 0.681, z - 0.137 * s, 0.011, 0.036, 0.008, 0xaca198, silk)
    item(x, 0.855, z, 0.099, 0.015, 0.026, 0x283139)
    for (const t of sides) {
      item(x + t * 0.047, 0.84, z, 0.015, 0.043, 0.026, 0x283139)
      item(x + t * 0.149, 0.582, z, 0.043, 0.179, 0.151, 0x29323a, neutral, 0, rounded)
      item(x + t * 0.152, 0.583, z, 0.041, 0.149, 0.155, color, neutral, 0, rounded)
    }
  }
  function chair(x, z, s) {
    if (random() < (lib ? 0.102 : 0.28)) bag(x, z - 0.021 * s, s)
    if (!lib) {
      for (const side of sides) {
        item(x + side * 0.174, 0.839, z + 0.172, 0.035, 0.018, 0.035, 0x384242, neutral, 0, rounded)
        item(x + side * 0.17, 0.382, z, 0.021, 0.042, 0.338, 0x50575b, silk)
      }
    }
  }
  function pencilcase(x, y, z) {
    contactPatch(x, y, z, 0.08, 0.19)
    const hue = bags[Math.floor(random() * bags.length)]
    item(x, y + 0.027, z, 0.082, 0.054, 0.19, hue, neutral, 0, rounded)
    item(x, y + 0.054, z, 0.008, 0.004, 0.177, 0x333536)
    item(x, y + 0.056, z + 0.056, 0.012, 0.005, 0.031, 0xb9b1a8, silk)
  }
  function desk(x, z, j, k) {
    if (random() < 0.34 || (j === 5 && k === 2)) pencilcase(x + 0.241, 0.766, z + 0.065)
    item(x, 0.65, z - 0.155, 0.553, 0.099, 0.016, 0x5c3a25)
    if (random() < 0.48) {
      const offset = (random() - 0.5) * 0.206
      item(x + offset, 0.611, z + 0.035, 0.229, 0.025, 0.29, 0xebe1be)
      item(x + offset, 0.627, z + 0.035, 0.235, 0.008, 0.295, 0x4a6574)
    }
    for (const side of sides) {
      item(x + side * 0.299, 0.675, z - 0.061, 0.012, 0.061, 0.013, 0x727976, silk)
      item(x + side * 0.31, 0.645, z - 0.061, 0.036, 0.011, 0.014, 0x727976, silk)
      item(x + side * 0.324, 0.658, z - 0.061, 0.009, 0.031, 0.014, 0x727976, silk)
    }
  }
  const etiquette = lib
    ? new T.MeshLambertMaterial({ map: label('請保持安靜', '#41676c', '#fff7df', 74) })
    : null
  function study(x, z, k, e) {
    const row = k * 2 + (e === 1 ? 1 : 0)
    for (const s of sides) {
      item(x + s * 1.134, 0.039, z, 0.054, 0.078, 1.233, 0x503120)
      item(x + s * 1.16, 0.682, z, 0.017, 0.019, 1.214, 0x71432b)
      item(x + s * 1.19, 1.012, z, 0.012, 0.052, 0.064, 0xe0e1df)
      for (const side of sides) {
        item(x + s * 1.168, 0.822, z + 0.063 * side, 0.048, 0.09, 0.034, 0xbcbbb2, silk)
        item(x + s * 1.163, 0.824, z + 0.084 * side, 0.013, 0.013, 0.012, 0x434b50, silk, 0, post, half)
      }
    }
    for (const side of sides) {
      const dx = x - side * 0.779
      item(dx, 1.173, z + side * 0.013, 0.177, 0.057, 1, 0xffffff, etiquette, side === 1 ? 0 : Math.PI, sheet)
      item(dx, 1.172, z + side * 0.01, 0.186, 0.067, 0.002, 0xbabeae)
    }
    if (row % 3 === 1 || row === 21) {
      pencilcase(x - 0.51, 0.78, z + 0.376)
      flask(x - 0.435, 0.781, z + 0.172)
      item(x - 0.435, 0.887, z + 0.172, 0.074, 0.218, 0.074, bags[row % 5], silk, 0, post)
      item(x - 0.435, 1.011, z + 0.172, 0.077, 0.041, 0.077, 0x343940, silk, 0, post)
    }
    if (row % 4 === 2) {
      pages(x, 0.764, z + 0.34)
      item(x, 0.788, z + 0.34, 0.012, 0.012, 0.146, 0x39619c, silk, 0.54)
    }
  }
  // A blurred footprint texture is reused across the tabletop objects.
  const penumbra = new T.MeshBasicMaterial({
    map: paint(128, 128, (c) => {
      c.fillStyle = '#1d1111'
      c.filter = 'blur(10px)'
      c.fillRect(24, 24, 80, 80)
    }),
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  })
  function contactPatch(x, y, z, s, t) {
    item(x, y + 0.0014, z, s * 1.68, 1, t * 1.68, 0xffffff, penumbra, 0, flat)
  }
  function flask(x, y, z) {
    contactPatch(x, y, z, 0.076, 0.076)
    for (const height of [0.014, 0.204]) item(x, y + height, z, 0.076, 0.008, 0.076, 0xdce0e2, silk, 0, post)
    item(x, y + 0.227, z, 0.077, 0.009, 0.077, 0x1f3038, silk, 0, post)
  }
  function shelf(x, z) {
    // Shelf markers, worn spine labels and a recessed back.
    item(x, 1, z - 0.16, 2.1, 1.91, 0.02, 0x543319, wood)
    art(
      x,
      2.084,
      z + 0.14,
      0.646,
      0.157,
      label(x < 0 ? '自然科學' : x > 0 ? '文學藝術' : '社會科學', '#35564d', '#ffeac8'),
    )
    item(x, 2.084, z + 0.127, 0.67, 0.182, 0.021, 0x735136, wood)
    for (let i = 0; i < 5; i++) {
      const y = 0.044 + 0.384 * i
      item(x, y + 0.002, z + 0.19, 2.13, 0.013, 0.009, 0xcfaa79)
      for (let j = 0; j < 30; j++) {
        const bx = x + (j - 14.5) * 0.068 + (j < 15 ? -0.01 : 0.01)
        item(bx, y + 0.099, z + 0.153, 0.033, 0.004, 0.003, 0x374243)
        item(
          bx,
          y + 0.068,
          z + 0.146,
          0.059,
          0.012,
          0.005,
          [0xcc5534, 0xdcab4c, 0x326b6f, 0x688e9e, 0x7c4624][i],
        )
        if (random() < 0.67) item(bx, y + 0.173, z + 0.146, 0.011, 0.058, 0.004, 0xdbcfab)
      }
    }
  }
  function timetable(title) {
    return paint(480, 640, (c, W, H) => {
      c.fillStyle = '#fffbee'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#346268'
      c.fillRect(0, 0, 480, 94)
      c.fillStyle = '#fcf5d8'
      c.font = 'bold 42px sans-serif'
      c.fillText(title, 28, 62)
      c.fillStyle = '#304c56'
      c.font = '22px sans-serif'
      const lessons = ['國文', '數學', '體育', '英文', '歷史', '生物', '美術', '地理', '音樂', '班會', '社團']
      for (let row = 0; row < 8; row++)
        for (let col = 0; col < 5; col++) {
          const x = 30 + 84 * col,
            y = 123 + 58 * row
          c.strokeStyle = '#829b9b'
          c.strokeRect(x, y, 84, 58)
          c.fillStyle = row === 0 ? '#a85040' : '#273f56'
          const idx = (row * 3 + col * 2) % 9
          c.fillText(
            row === 0 ? '週' + '一二三四五'[col] : row === 7 && col > 2 ? lessons[col + 6] : lessons[idx],
            x + 20,
            y + 38,
          )
        }
      c.fillStyle = '#537379'
      c.font = '17px sans-serif'
      c.fillText('復興高中   一年十班', 30, 620)
    })
  }
  function teacher() {
    // The angled notepad and tea cup face the teacher's side of the rostrum.
    const schedule = timetable('本 週 課 表')
    const pad = new T.MeshLambertMaterial({ map: schedule })
    contactPatch(0.037, 1.035, -4.72, 0.214, 0.295)
    item(0.037, 1.041, -4.72, 0.216, 0.014, 0.296, 0x354556, neutral, 0.13)
    item(0.037, 1.049, -4.72, 0.201, 1, 0.284, 0xffffff, pad, Math.PI + 0.13, flat)
    item(0.188, 1.041, -4.651, 0.012, 0.012, 0.163, 0x9d3a2c, silk, 0.27)
    item(0.166, 1.041, -4.727, 0.012, 0.012, 0.015, 0xbdbfc2, silk, 0.27)
    contactPatch(0.545, 1.035, -4.82, 0.098, 0.098)
    item(0.545, 1.094, -4.82, 0.097, 0.12, 0.097, 0x87b2aa, silk, 0, post)
    item(0.545, 1.154, -4.82, 0.099, 0.008, 0.099, 0xe6e4d2, silk, 0, post)
    item(0.545, 1.159, -4.82, 0.086, 0.002, 0.086, 0x482c1b, neutral, 0, post)
    item(0.601, 1.094, -4.82, 1, 1, 1, 0x87b2aa, silk, 0, new T.TorusGeometry(0.034, 0.007, 8, 18))
    item(0.56, 0.929, -d + 0.221, 0.195, 0.018, 0.109, 0x272d33)
    item(0.56, 0.986, -d + 0.221, 0.185, 0.013, 0.102, 0xa47944, wood)
    for (let k = 0; k < 35; k++)
      item(
        -1.98 + random() * 1.23,
        0.9215,
        -d + 0.19 + random() * 0.093,
        0.009 + random() * 0.025,
        0.003,
        0.006,
        0xf0e2c7,
        neutral,
        random(),
      )
    for (const sign of sides) {
      item(sign * 3.65, 2.412, -d + 0.02, 1.63, 0.035, 0.04, 0xc7c6ba)
      item(sign * 4.462, 1.73, -d + 0.024, 0.043, 1.433, 0.044, 0xc7c6ba)
      for (const y of [1.19, 1.67, 2.26]) item(sign * 4.462, y, -d + 0.024, 0.067, 0.025, 0.059, 0xa39d91)
      for (let i = 0; i < 9; i++)
        item(sign * 3.78 - 0.58 + i * 0.145, 2.605, -d + 0.305, 0.008, 0.071, 0.029, 0xa7aca8)
      item(sign * 4.462, 1.047, -d + 0.032, 0.143, 0.181, 0.065, 0xdedbce)
      for (let i = 0; i < 3; i++)
        item(sign * 4.462, 1.096 - 0.049 * i, -d + 0.068, 0.078, 0.025, 0.011, 0xf1f1e8)
      item(sign * 0.64, 0.496, -4.415, 0.017, 0.854, 0.017, 0xddae76, wood)
      item(0, 0.5 + sign * 0.414, -4.415, 1.283, 0.017, 0.017, 0xddae76, wood)
    }
    // Small magnetic clips for the class rota, wall controls and cabling.
    art(-3.61, 1.298, -d + 0.029, 0.474, 0.633, schedule)
    for (const sign of sides)
      item(-3.61 + sign * 0.182, 1.588, -d + 0.039, 0.031, 0.015, 0.031, 0x9c4135, silk, 0, post, half)
    item(0, 0.513, -4.402, 0.492, 0.157, 0.022, 0x986036, wood)
    art(0, 0.513, -4.388, 0.473, 0.126, label('復 興 高 中', '#704527', '#ffeaba', 60))
    art(-w + 0.026, 2.686, -4.72, 0.951, 0.238, label('一 年 十 班'), half)
    for (let i = 0; i < 7; i++) {
      const z = (i - 3) * 0.91
      item(-w + 0.184, 2.285, z, 0.029, 0.032, 0.889, 0x536465)
      item(-w + 0.191, 1.656, z + 0.349, 0.042, 0.102, 0.039, 0x495353, silk)
    }
    item(-w + 0.102, 1.316, 0, 0.277, 0.038, 6.5, 0xb3ac9b)
  }
  // Blurred transoms reflect the sky, silhouettes of far columns and
  // secondary glazing, with a band of dust at the bottom of each pane.
  function glass(c, W, H) {
    c.save()
    c.filter = 'blur(7px)'
    c.fillStyle = '#24374357'
    c.fillRect(37, 4, 17, 243)
    c.fillRect(145, 3, 14, 251)
    c.fillRect(-10, 77, W + 20, 12)
    c.fillRect(-10, 204, W + 20, 23)
    c.fillStyle = '#fefee578'
    c.fillRect(65, 17, 64, 51)
    c.fillRect(177, 17, 63, 51)
    c.fillStyle = '#35554055'
    for (let j = 0; j < 18; j++) {
      c.beginPath()
      c.arc(((j * 0.618) % 1) * W, 163 + Math.sin(j * 4.6) * 29, 28 + Math.cos(j) * 11, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
    const rim = c.createLinearGradient(0, 0, 0, H)
    rim.addColorStop(0, '#1724264f')
    rim.addColorStop(0.1, '#284b5200')
    rim.addColorStop(0.85, '#fffdeb00')
    rim.addColorStop(1, '#17364180')
    c.fillStyle = rim
    c.fillRect(0, 0, W, H)
  }
  function props() {
    windows()
    if (!lib) {
      teacher()
      item(w - 0.37, 3.195, 0, 0.036, 0.036, d * 2, 0x9caca8, silk)
    } else {
      for (let k = 0; k < 7; k++) {
        const z = -d + 1.38 + k * 4.74
        item(-w + 0.095, 1.013, z + 1.96, 0.218, 0.045, 3.39, 0x735233, wood)
        item(-w + 0.121, 2.026, z + 1.96, 0.042, 0.031, 3.328, 0x445052, silk)
        for (let j = 0; j < 4; j++)
          item(-w + 0.13, 1.402, z + 1.017 + 0.83 * j, 0.049, 0.133, 0.034, 0x3e4648, silk)
      }
    }
  }
  return {
    glass,
    contactPatch,
    flask,
    shelf,
    edge,
    shader,
    sky,
    props,
    fixture,
    desk,
    chair,
    study,
    cover,
    pages,
    curtain,
    wipe,
  }
}
