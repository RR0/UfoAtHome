// Join native signed-source GPU anchors/certificates to the real material fog.
// This diagnostic supplies an explicit immutable-epoch flag, not a live owner.
export async function verifyAerialBatchMaterial(T,renderer,camera,target,certificate,anchors,input,volume,accuracy,pixels,distance,materialCase={}){
 const {AerialFog}=await import('/src/render3d/AerialFog.ts')
 const {aerialCorrectionShader}=await import('/src/render3d/AerialComposition.ts')
 const {COHERENT_OPTICAL_DEPTH}=await import('/src/render3d/AerialIntegration.ts')
 const check=(v,m)=>{if(!v)throw Error(m)}
 const mean=materialCase.mean??[.2,.25,.3],colour=materialCase.colour??[.05,.08,.12],fog=new AerialFog()
 fog.near=input.air.y;fog.far=input.haze.y;fog.color.setRGB(...mean)
 const uniforms={uNativeCurrent:{value:true},uAnchorRay:{value:anchors.textures[3]},uAnchorValue:{value:anchors.textures[0]},uFamily:{value:certificate.textures[0]},uFamilyX:{value:certificate.textures[1]},uFamilyY:{value:certificate.textures[2]},uFamilyZ:{value:certificate.textures[3]},uNativeDirect:{value:volume.texture},uWindow:{value:new T.Vector4(input.origin.x,input.origin.y,input.width,input.height)},uNativeScale:{value:volume.scale},uNativeAltitude:{value:volume.altitudeM},uNativeLayer:{value:input.atlas.sourceLayer},uAbsolute:{value:new T.Vector3().fromArray(accuracy.absolute)},uRelative:{value:accuracy.relative},uEye:{value:input.eye},uAir:{value:input.air},uHaze:{value:input.haze}}
 const provider=`
  #if defined(USE_FOG) && !defined(FOG_EXP2)
  uniform bool uNativeCurrent;
  uniform sampler2D uAnchorRay,uAnchorValue,uFamily,uFamilyX,uFamilyY,uFamilyZ,uNativeDirect;
  uniform vec4 uWindow;uniform float uNativeScale,uNativeAltitude,uNativeLayer,uRelative;
  uniform vec3 uAbsolute,uEye,uAir,uHaze;
  bool nativeCacheHit=false;
  ${COHERENT_OPTICAL_DEPTH}
  vec3 nativeDirectSlice(float tile,vec2 uv){
   vec2 start=vec2(mod(tile,5.),floor(tile/5.));
   return textureLod(uNativeDirect,vec2((uv.x+start.x)/5.,((uv.y+start.y)/5.+uNativeLayer-1.)/2.),0.).rgb;
  }
  vec3 nativeDirectEnd(vec3 ray){
   float d=length(ray),fraction=min(1.,max(d/65536.,-ray.y/uNativeAltitude)),q=sqrt(fraction);
   float column=24.*q/(q+sqrt(1.-fraction)),tile=min(floor(column),23.);
   float azimuth=fract(atan(ray.x,-ray.z)*.15915494309189535);
   float elevation=asin(clamp(ray.y/max(d,1.e-8),-1.,1.));
   vec2 uv=(vec2(azimuth*192.,(1.+sign(elevation)*sqrt(abs(elevation)*.63661977236758))*72.)+.5)/vec2(193.,145.);
   return mix(nativeDirectSlice(tile,uv),nativeDirectSlice(tile+1.,uv),column-tile)*uNativeScale;
  }
  bool aerialPathCorrection(vec3 ray,out vec3 integral){
   integral=vec3(0.);if(!uNativeCurrent)return false;
   ivec2 pixel=ivec2(floor(gl_FragCoord.xy-uWindow.xy));
   if(any(lessThan(pixel,ivec2(0)))||any(greaterThanEqual(pixel,ivec2(uWindow.zw))))return false;
   vec4 family=texelFetch(uFamily,pixel,0),anchor=texelFetch(uAnchorRay,pixel,0),value=texelFetch(uAnchorValue,pixel,0);
   vec3 radius=vec3(texelFetch(uFamilyX,pixel,0).a,texelFetch(uFamilyY,pixel,0).a,texelFetch(uFamilyZ,pixel,0).a);
   if(family.a!=1.||value.a!=1.||any(isnan(anchor))||any(isinf(anchor))||any(isnan(value))||any(isinf(value))||any(isnan(family))||any(isinf(family))||any(lessThan(family.rgb,vec3(0.)))
    ||any(isnan(radius))||any(isinf(radius))||any(lessThan(radius,vec3(0.)))||any(isnan(ray))||any(isinf(ray)))return false;
   vec3 displacement=abs(ray-anchor.xyz)+.00000095367431640625*(abs(ray)+abs(anchor.xyz));
   if(any(greaterThan(displacement,radius)))return false;
   vec3 budget=uAbsolute+uRelative*abs(nativeDirectEnd(ray)*directOpticalLoss(ray));
   // Explicit engineering reserve for Float32 composition, additional to
   // the fresh-integral/path-family allowance. Not a universal GPU proof.
   vec3 composition=.000003814697265625*(abs(gl_FragColor.rgb)+vec3(abs(fogColor.r),abs(fogColor.g),abs(fogColor.b))+abs(value.rgb));
   if(any(isnan(budget))||any(isinf(budget))||any(lessThanEqual(budget,vec3(0.)))
    ||any(isnan(composition))||any(isinf(composition))||any(greaterThan(family.rgb+composition,budget)))return false;
   if(all(equal(value.rgb,vec3(0.))))return false;
   integral=value.rgb;nativeCacheHit=true;return true;
  }
  #endif
 `
 const native=new T.MeshBasicMaterial({color:new T.Color(...colour),fog:true})
 const corrected=native.clone()
 corrected.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.fragmentShader=aerialCorrectionShader(shader.fragmentShader).replace('void main() {',provider+'\nvoid main() {')
  shader.fragmentShader=shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>','#if defined(USE_FOG) && !defined(FOG_EXP2)\ngl_FragColor.a=nativeCacheHit?1.:0.;\n#else\ngl_FragColor.a=0.;\n#endif\n#include <premultiplied_alpha_fragment>')
 }
 corrected.customProgramCacheKey=()=> 'physical-batch-native-material-v1'
 const geometry=new T.PlaneGeometry(20000,20000),surface=new T.Mesh(geometry,native),scene=new T.Scene()
 surface.position.z=-distance;scene.fog=fog;scene.add(surface)
 const oldClear=renderer.getClearColor(new T.Color()),oldAlpha=renderer.getClearAlpha(),oldTarget=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
 const draw=material=>{
  surface.material=material;renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,camera)
  const data=new Uint16Array(input.width*input.height*4)
  renderer.readRenderTargetPixels(target,input.origin.x,input.origin.y,input.width,input.height,data)
  return Array.from(data,T.DataUtils.fromHalfFloat)
 }
 try{
  const nativeBaseline=draw(native)
  // Isolate budget rejection from cross-program Float32 reassociation. Keep
  // the original exact native checks for all ordinary fixtures. HDR diagnostics
  // explicitly retain the independent-program discrepancy as an activation gate.
  uniforms.uNativeCurrent.value=false
  const rejectedBaseline=draw(corrected)
  uniforms.uNativeCurrent.value=true
  const baseline=materialCase.rejectAll?rejectedBaseline:nativeBaseline,active=draw(corrected),rows=[]
  const nativeProgramDelta=Math.max(...rejectedBaseline.map((v,i)=>i%4===3?0:Math.abs(v-nativeBaseline[i])))
  let hits=0,maxError=0
  for(let i=0;i<pixels.length;i++){
   const hit=active[4*i+3]===1;hits+=Number(hit)
   if(hit){
    const ray=pixels[i].ray,d=Math.hypot(...ray)
    // Native fog declares four-digit RGB extinction ratios. Its baseline is
    // checked in those exact units; the signed correction has its own source model.
    const meanDensity=(height,H)=>height===0?1:-Math.expm1(-height/H)/(height/H)
    const tau=[.422,1,2.4994].map((r,c)=>d*(input.air.y*r*meanDensity(ray[1],8000)+input.haze.y*[.7589,1,1.3365][c]*meanDensity(ray[1],1200)))
    const dense=pixels[i].points[0].referenceValue
    const expected=tau.map((t,c)=>colour[c]*Math.exp(-t)+Math.max(mean[c]*(-Math.expm1(-t))+dense[c],0))
    const error=expected.map((v,c)=>Math.abs(active[4*i+c]-v)),bound=pixels[i].bound
    // Bracket by adjacent destination values: this backend's RGBA16F
    // writes need not round to nearest. The native control below checks
    // that storage allowance independently of the physical correction.
    // This never enlarges the integration/composition acceptance budget.
    const halfRounding=expected.map(v=>Math.max(2**-24,2**(Math.floor(Math.log2(Math.max(Math.abs(v),2**-14)))-10)))
    const nativeExpected=tau.map((t,c)=>colour[c]*Math.exp(-t)+mean[c]*(-Math.expm1(-t)))
    const nativeStorage=nativeExpected.map(v=>Math.max(2**-24,2**(Math.floor(Math.log2(Math.max(Math.abs(v),2**-14)))-10)))
    check(nativeExpected.every((v,c)=>Math.abs(v-baseline[4*i+c])<=nativeStorage[c]+2e-7),'Native control exceeded adjacent-half storage bracket')
    check(error.every((e,c)=>e<=bound[c]+halfRounding[c]+2e-7),JSON.stringify({message:'Native physical material exceeded certificate and destination rounding',i,actual:active.slice(4*i,4*i+4),baseline:baseline.slice(4*i,4*i+4),expected,error,bound,halfRounding,ray,tau,dense,toneMapping:renderer.toneMapping}))
    maxError=Math.max(maxError,...error);rows.push({pixel:pixels[i].pixel,error,bound,halfRounding,nativeExpected,nativeStored:baseline.slice(4*i,4*i+3)})
   }else check([0,1,2].every(c=>active[4*i+c]===baseline[4*i+c]),JSON.stringify({message:'Rejected certificate changed native RGB',i,actual:active.slice(4*i,4*i+4),baseline:baseline.slice(4*i,4*i+4),mean,colour,materialCase}))
  }
  if(materialCase.rejectAll)check(hits===0,'Material outside declared magnitude envelope used a correction')
  else if(pixels.some(p=>p.accepted&&p.value.some(v=>v!==0)))check(hits>0,'Vacuous native physical material fixture')
  // Rejected/out-of-window paths must keep native RGB exactly. Epoch ownership
  // is deliberately supplied by the fixture; production still needs its owner.
  uniforms.uNativeCurrent.value=false
  const expired=draw(corrected)
  check(expired.every((v,i)=>i%4===3||v===baseline[i]),'Expired physical cache changed native RGB')
  uniforms.uNativeCurrent.value=true;uniforms.uNativeScale.value=NaN
  const invalidSource=draw(corrected)
  check(invalidSource.every((v,i)=>i%4===3?v===0:v===baseline[i]),'Nonfinite current source changed native RGB')
  uniforms.uNativeScale.value=volume.scale;surface.position.z+=1
  const movedOriginal=draw(native)
  uniforms.uNativeCurrent.value=false
  const movedRejected=draw(corrected)
  uniforms.uNativeCurrent.value=true
  const movedNative=materialCase.rejectAll?movedRejected:movedOriginal,moved=draw(corrected)
  check(moved.every((v,i)=>i%4===3?v===0:v===movedNative[i]),'Out-of-family surface used a cached correction')
  surface.position.z=-distance;native.fog=corrected.fog=false;native.needsUpdate=corrected.needsUpdate=true
  const exemptNative=draw(native),exempt=draw(corrected)
  check(exempt.every((v,i)=>i%4===3?v===0:v===exemptNative[i]),'Fog-exempt surface consumed an atmospheric correction')
  return {materialCase,nativeProgramDelta,independentNativeExact:nativeProgramDelta===0,hits,total:pixels.length,maxError,expiredControlExact:true,invalidSourceControlExact:true,movedControlExact:true,expiredNativeExact:nativeProgramDelta===0,invalidSourceNativeExact:nativeProgramDelta===0,movedNativeExact:movedRejected.every((v,i)=>i%4===3||v===movedOriginal[i]),fogExemptNativeExact:true,rows}
 }finally{
  surface.position.z=-distance;draw(native)
  renderer.setClearColor(oldClear,oldAlpha);renderer.setRenderTarget(oldTarget,face,mip)
  corrected.dispose();native.dispose();geometry.dispose();fog.dispose()
 }
}
