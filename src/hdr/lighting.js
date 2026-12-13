import * as T from 'three'
import grid from './probes.json'
export function indirectLight(data, offset) {
  const [w, h, d] = grid.size
  if (data.length !== w * h * d * 32) throw Error('Invalid irradiance volume')
  const volume = new T.Data3DTexture(data, w, h, 8 * d)
  volume.format = T.RGBAFormat
  volume.type = T.UnsignedByteType
  volume.minFilter = volume.magFilter = T.LinearFilter
  volume.needsUpdate = true
  const globals = {
    bounceData: { value: volume },
    volumeOrigin: { value: new T.Vector3().fromArray(grid.origin).add(offset) },
    volumeSize: { value: new T.Vector3(w, h, d) },
    volumeSpacing: { value: grid.spacing },
    bounceRegime: { value: 0 },
    giIntensity: { value: 1 },
  }
  const attached = new WeakSet()
  function apply(group) {
    group.traverse((o) => {
      const m = o.material
      if (!m?.isMeshStandardMaterial || attached.has(m)) return
      attached.add(m)
      const previous = m.onBeforeCompile,
        key = m.customProgramCacheKey()
      m.customProgramCacheKey = () => key + '/fh-volume-1'
      m.onBeforeCompile = function (sh, r) {
        previous.call(this, sh, r)
        Object.assign(sh.uniforms, globals)
        sh.vertexShader =
          'varying vec3 probeWorld;\n' +
          sh.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n probeWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
          )
        sh.fragmentShader =
          `
        varying vec3 probeWorld;
        uniform highp sampler3D bounceData;
        uniform vec3 volumeOrigin, volumeSize;
        uniform float volumeSpacing, bounceRegime, giIntensity;
        vec4 firstMoment(vec3 uv, float layer){
          vec4 value=(texture(bounceData,uv+vec3(0,0,layer*.125))*255.-128.)/127.;
          return value*abs(value);
        }
        ` +
          sh.fragmentShader.replace(
            '#include <lights_fragment_maps>',
            `
        #include <lights_fragment_maps>
        vec3 nWorld=inverseTransformDirection(geometryNormal, viewMatrix);
        vec3 probePos=(probeWorld-volumeOrigin)/volumeSpacing+nWorld*.39;
        // Fade probes at the boundary instead of projecting the last row all over campus.
        vec2 margin = min(probePos.xz,volumeSize.xz-1.-probePos.xz);
        float influence=giIntensity*smoothstep(.0,3.,min(margin.x,margin.y));
        if (influence>0.) {
        vec3 gridUv=(clamp(probePos,vec3(0.),volumeSize-1.)+.5)/volumeSize;
        gridUv.z=gridUv.z*.125+bounceRegime*.5;
        vec4 base=texture(bounceData,gridUv);
        vec4 response=base*base + firstMoment(gridUv,1.)*nWorld.x
           + firstMoment(gridUv,2.)*nWorld.y + firstMoment(gridUv,3.)*nWorld.z;
        float visibility=clamp(response.a/max(.28,.5+.5*nWorld.y),.0,1.);
        iblIrradiance *= mix(1.,mix(.12,1.,visibility),influence);
        radiance *= mix(1.,mix(.35,1.,visibility),influence);
        // The local bake already models diffuse skylight inside the arcade.
        irradiance *= mix(1.,.11,influence);
        irradiance += PI*max(vec3(0.),response.rgb)*influence;
        }
        `,
          )
      }
    })
  }
  return {
    apply,
    set(dusk, active) {
      globals.bounceRegime.value = Number(dusk)
      globals.giIntensity.value = Number(active)
    },
  }
}
