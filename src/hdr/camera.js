import * as T from 'three'
// Keep HDR until the last draw. Two 1x1 GPU targets store adapted exposure,
// avoiding synchronous readPixels or a frame of CPU/GPU stalls.
export function lens(renderer, mobile) {
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const frame = new T.WebGLRenderTarget(1, 1, {
    type,
    depthBuffer: true,
    samples: mobile ? 0 : 2,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const buffer = () => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false })
  let history = buffer(),
    next = buffer()
  const fsCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  fsCamera.position.z = 1
  const view = new T.Mesh(new T.PlaneGeometry(2, 2))
  view.frustumCulled = false
  const vertexShader =
    'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const uniforms = {
    imageHDR: { value: frame.texture },
    memory: { value: history.texture },
    phase: { value: 0 },
    blend: { value: 1 },
    keyExposure: { value: 1 },
    strength: { value: 1 },
    adapt: { value: 1 },
  }
  const meter = new T.ShaderMaterial({
    vertexShader,
    uniforms,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D imageHDR,memory;
 uniform float keyExposure,blend,adapt;
 void main(){
  float acc=0.;
  for(int i=0;i<6;i++) for(int j=0;j<6;j++){
    vec2 p=vec2(float(i),float(j))/5.*vec2(.8,.59)+vec2(.1,.16);
    vec3 c=textureLod(imageHDR,p,4.).rgb;
    acc+=log(clamp(dot(c,vec3(.2126,.7152,.0722)),.005,1.45));
  }
  float lum=exp(acc/36.);
  float ev=clamp(pow(.186/(lum*keyExposure+.005),.48),.68,2.10);
  float prev=texture2D(memory,vec2(.5)).r;
  gl_FragColor=vec4(mix(prev,keyExposure*mix(1.,ev,adapt)*.125,blend),0,0,1);
 }`,
  })
  const screen = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
 varying vec2 coord;
 uniform sampler2D imageHDR,memory;
 uniform float phase,strength;

 vec3 bright(vec2 uv, float level, float expScale) {
   vec3 a=textureLod(imageHDR,uv,level).rgb*expScale;
   float l=dot(a,vec3(.2126,.7152,.0722));
   return a*smoothstep(.59,2.,l);
 }
 void main(){
   vec2 p=coord*2.-1.;
   float r2=dot(p,p);
   vec2 uv=.5+.5*p*(1.+strength*.009*(r2-2.));
   float gain=texture2D(memory,vec2(.5)).r*8.;
   vec3 color=texture2D(imageHDR,uv).rgb*gain;
   vec3 bloom=.5*bright(uv,2.5,gain)+.3*bright(uv,4.,gain)+.2*bright(uv,5.5,gain);
   color=(color+.074*strength*bloom)*(1.-strength*.083*r2);
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy+phase,vec2(.06711056,.00583715))))-.5;
   gl_FragColor.rgb += grain*(.008*strength);
 }`,
  })
  const dim = new T.Vector2()
  let reset = true
  return {
    hdr,
    setup(dusk, portrait, enabled) {
      uniforms.keyExposure.value = portrait ? 0.94 : dusk ? 1.72 : 1.03
      uniforms.strength.value = enabled && !portrait ? 1 : 0
      uniforms.adapt.value = enabled && !portrait ? 1 : 0
      reset = true
    },
    render(scene, camera, dt) {
      renderer.getDrawingBufferSize(dim)
      if (frame.width !== dim.x || frame.height !== dim.y) frame.setSize(dim.x, dim.y)
      renderer.setRenderTarget(frame)
      renderer.render(scene, camera)
      uniforms.phase.value = (uniforms.phase.value + 1.34) % 243
      uniforms.blend.value = reset ? 1 : 1 - Math.exp(-2.28 * dt)
      reset = false
      view.material = meter
      uniforms.memory.value = history.texture
      renderer.setRenderTarget(next)
      renderer.render(view, fsCamera)
      ;[history, next] = [next, history]
      uniforms.memory.value = history.texture
      view.material = screen
      renderer.setRenderTarget(null)
      renderer.render(view, fsCamera)
    },
  }
}
