import * as T from 'three'
import { canvas } from './kit.js'

// A continuous light map over the school grounds. Two penumbra scales anchor
// small furniture and also attenuate skylight along the base of buildings.
export function groundLight(blocks) {
  const n = 2048,
    s = n / 240
  const light = canvas(n, n, (g) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, n, n)
    for (const [a, b, c, d] of blocks) {
      const big = Math.max(b - a, d - c) > 6
      const x = (a + 120) * s,
        y = (c + 92) * s,
        w = (b - a) * s,
        h = (d - c) * s
      for (const [r, opacity] of [
        [big ? 36 : 12, 0.29],
        [big ? 9 : 3, 0.49],
      ]) {
        const pad = big ? 1.3 : 0.8
        g.fillStyle = 'rgba(20,20,19,' + opacity + ')'
        g.shadowColor = g.fillStyle
        g.shadowBlur = r
        g.shadowOffsetX = 0
        g.fillRect(x - pad, y - pad, w + 2 * pad, h + 2 * pad)
      }
    }
  })
  light.colorSpace = T.NoColorSpace
  return light
}
export function finishSurfaces(materials, blocks) {
  const light = groundLight(blocks)
  for (const kind of ['road', 'pave', 'brick', 'wall', 'grass']) {
    const mat = materials[kind].mat
    mat.customProgramCacheKey = () => 'outdoor-' + kind
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.groundMap = { value: light }
      shader.vertexShader =
        'varying vec3 site;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsite=position;')
      shader.fragmentShader =
        `varying vec3 site;
     uniform sampler2D groundMap;
     float hashP(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z); }
     float pattern(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
       return mix(mix(hashP(i),hashP(i+vec2(1,0)),f.x),mix(hashP(i+vec2(0,1)),hashP(i+1.),f.x),f.y); }
     ` +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
       vec4 baseMap=texture2D(map,vMapUv);
       ${
         kind === 'road'
           ? `
       // Blend independent orientations with smooth, irregular boundaries.
       vec2 road=site.xz;
       float wear=pattern(road*.53)+.33*pattern(road*2.3);
       vec4 finer=texture2D(map,mat2(.78,-.63,.63,.78)*vMapUv*1.46+.25);
       vec4 coarse=texture2D(map,mat2(.92,.39,-.39,.92)*vMapUv*.79+.68);
       baseMap=mix(baseMap,coarse,smoothstep(.34,.96,wear));
       baseMap=mix(baseMap,finer,.36+.40*pattern(road*.19));
       float tire=1.-smoothstep(.13,.46,abs(abs(road.x+.13*sin(road.y*.15))-1.12));
       float side=1.-smoothstep(.18,.52,abs(abs(road.x)-6.24));
       float avenue=smoothstep(-4.,3.,road.y)*(1.-smoothstep(29.,32.,road.y));
       float damp=smoothstep(.63,1.16,wear+.18*pattern(road*6.));
       baseMap.rgb*=1.13+.28*pattern(road*.097)-.24*damp+avenue*(.07*tire-.37*side);
       `
           : ''
       }
       ${
         kind === 'brick' || kind === 'wall'
           ? `
       vec2 plane=vec2(site.x+site.z,site.y);
       float rain=pattern(plane*vec2(7.3,.55))*.34+pattern(plane*vec2(1.1,.32))*.66;
       baseMap.rgb*=.77+rain*.36+.1*pattern(plane*vec2(19.,.88));
       baseMap.rgb*=.78+.22*smoothstep(.02,.52,site.y+.13*rain);
       `
           : ''
       }
       float contact=texture2D(groundMap,vec2((site.x+120.)/240.,1.-(site.z+92.)/240.)).r;
       baseMap.rgb*=mix(.15+.85*contact,1.,smoothstep(.04,.94,abs(site.y)));
       diffuseColor*=baseMap;
     `,
        )
    }
  }
}

export function timber() {
  const t = canvas(1024, 256, (g, w, h) => {
    let seed = 593
    const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647
    g.fillStyle = '#ebd9c4'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 1850; i++) {
      const x = r() * w,
        y = r() * h,
        d = 55 + r() * w
      g.strokeStyle =
        r() < 0.65 ? 'rgba(73,50,35,' + r() * 0.23 + ')' : 'rgba(255,247,227,' + r() * 0.42 + ')'
      g.lineWidth = r() * 1.6
      g.beginPath()
      g.moveTo(x, y)
      g.bezierCurveTo(x + d * 0.24, y + 5 * r(), x + d * 0.53, y - 4 * r(), x + d, y)
      g.stroke()
      if (x + d > w) {
        g.beginPath()
        g.moveTo(0, y)
        g.lineTo(x + d - w, y)
        g.stroke()
      }
    }
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
