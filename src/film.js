import * as T from 'three'

// Paired depth samples cancel the tilt of an unoccluded plane. Each opposite
// pair spans a different radius in view space. This gives wheel arch, desk-leg
// and window-reveal shading without light probes or a per-frame shadow pass.
export function film(r) {
  const image = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    samples: Math.min(4, r.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uni = {
    src: { value: image.texture },
    depthMap: { value: image.depthTexture },
    invSize: { value: new T.Vector2() },
    clip: { value: new T.Vector2() },
    lens: { value: 1 },
  }
  const mat = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: uni,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;
 uniform sampler2D src,depthMap;
 uniform vec2 clip,invSize;
 uniform float lens;
 float linearZ(vec2 uv){
    float z=texture2D(depthMap,uv).r;
    return clip.x/(1.-z*(1.-clip.x/clip.y));
 }
 float horizon(float dz,float distanceXY){
   float sine=dz*inversesqrt(distanceXY*distanceXY+dz*dz);
   return sine*(1.-smoothstep(.14,.75,abs(dz)));
 }
 float contact(float z, float random) {
   if(z>50.)return 1.;
   float pixelWidth=z*lens;
   float radius=clamp(.46/pixelWidth,4.,38.);
   float occ=0.;
   float phi=.42+random*.59;
   vec2 direction=vec2(cos(phi),sin(phi));
   for(int i=0;i<6;i++){
     float t=(float(i)+.8)/6.;
     float d=1.+t*t*radius;
     vec2 offset=direction*d*invSize;
     float a=z-linearZ(v+offset),b=z-linearZ(v-offset);
     float h=horizon(a,d*pixelWidth)+horizon(b,d*pixelWidth);
     occ+=max(0.,h-.13);
     direction=mat2(-.73737,.67549,-.67549,-.73737)*direction;
   }
   return 1.-clamp(occ*.129,0.,.62)*(1.-smoothstep(24.,50.,z));
 }
 void main(){
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float z=linearZ(v);
    vec3 x=texture2D(src,v).rgb;
    vec3 lo=texture2D(src,v+vec2(invSize.x,0.)).rgb+texture2D(src,v-vec2(invSize.x,0.)).rgb+
       texture2D(src,v+vec2(0.,invSize.y)).rgb+texture2D(src,v-vec2(0.,invSize.y)).rgb;
    x+=clamp((x-lo*.25)*.18,vec3(-.023),vec3(.023));
    float lum=dot(x,vec3(.2126,.7152,.0722));
    x=mix(vec3(lum),x,.97);
    x*=mix(vec3(.91,.988,1.07),vec3(1.04,1.015,.985),smoothstep(.018,.38,lum));
    x=max(x,vec3(0.))*contact(z,grain);
    x=pow(x,vec3(1.032))*1.17;
    x=x/(1.+x*.14);
    x+=vec3(.001,.0015,.0025);
    gl_FragColor=vec4(x,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grain-.5)*.004;
 }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  quad.frustumCulled = false
  scene.add(quad)
  const size = new T.Vector2()
  return (world, camera) => {
    r.getDrawingBufferSize(size)
    image.setSize(size.x, size.y)
    uni.invSize.value.set(1 / size.x, 1 / size.y)
    uni.clip.value.set(camera.near, camera.far)
    uni.lens.value = 2 / (camera.projectionMatrix.elements[5] * size.y)
    r.setRenderTarget(image)
    r.render(world, camera)
    r.setRenderTarget(null)
    r.render(scene, cam)
  }
}
