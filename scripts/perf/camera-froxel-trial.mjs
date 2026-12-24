// Per-view diagnostic, never imported by the engine. A separate producer keeps
// integration loops out of surfaces. Refresh camera/inputs explicitly before use;
// no temporal history or reuse across a changed pose is accepted.
export async function cameraFroxelTrial(host,reference,{width=32,height=18,depth=16,steps=32,camera=host.camera}={}){
 const T=await import('/scripts/perf/render-test-three.mjs')
 const {EXPONENTIAL_MEAN_DENSITY_GLSL}=await import('/src/render3d/AerialIntegration.ts')
 const {FINITE_FLOAT_GLSL}=await import('/src/render3d/FiniteFloat.ts')
 const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
 if(![width,height,depth,steps].every(n=>Number.isSafeInteger(n)&&n>=2)||steps>256)throw Error('Invalid froxel grid')
 const renderer=host.renderer,c=host.scene.fog.color
 const columns=Math.ceil(Math.sqrt(depth)),rows=Math.ceil(depth/columns),tile=new T.Vector2(width+2,height+2)
 const output=new T.WebGLRenderTarget(tile.x*columns,tile.y*rows,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
 const ratios=new AerialPerspective(1),air=new T.Vector3().fromArray(ratios.rayleighRatios.map(x=>Math.fround(host.scene.fog.near*Number(x.toFixed(4)))))
 const haze=new T.Vector3().fromArray(ratios.aerosol.map(x=>Math.fround(host.scene.fog.far*Number((x/ratios.aerosol[1]).toFixed(4)))))
 const rotation=camera.matrixWorld.clone();rotation.setPosition(0,0,0)
 const view=camera.matrixWorldInverse.clone();view.setPosition(0,0,0)
 const sourceProjection=camera.projectionMatrix.elements.map(Math.fround),sourceView=camera.matrixWorldInverse.elements.map(Math.fround),viewport=new T.Vector4()
 const uniforms={fieldEnabled:{value:false},fieldViewport:{value:new T.Vector4()},fieldForward:{value:new T.Vector3(-sourceView[2],-sourceView[6],-sourceView[10])},fieldValue:{value:output.texture},fieldEye:{value:camera.position.clone()},fieldView:{value:camera.matrixWorldInverse.clone()},fieldClip:{value:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,view)},fieldFar:{value:camera.far}}
 const fog={volume:c.volume.texture,scale:c.volume.scale,replaced:c.replaced.clone(),cloudMap:c.cloudMap,eye:c.eye.clone(),projection:c.projection.clone(),through:c.through}
 const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms:{...reference.uniforms,testEye:uniforms.fieldEye,testAir:{value:air},testHaze:{value:haze},fieldRotation:{value:rotation},fieldInverse:{value:camera.projectionMatrixInverse.clone()},fieldFar:uniforms.fieldFar,fogColor:{value:fog}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;
 #define USE_FOG
 uniform vec3 testEye,testAir,testHaze;uniform mat4 fieldRotation,fieldInverse;uniform float fieldFar;vec3 vAerialWorld;
 struct Airlight{sampler2D volume;sampler2D cloudMap;float scale;vec4 replaced;vec3 eye;vec3 projection;float through;};uniform Airlight fogColor;
 ${EXPONENTIAL_MEAN_DENSITY_GLSL}
 void aerialExtinctions(out vec3 air,out vec3 haze){air=testAir*aerialMeanDensity(testEye.y,vAerialWorld.y,8000.);haze=testHaze*aerialMeanDensity(testEye.y,vAerialWorld.y,1200.);}
 ${reference.provider.replaceAll('cameraPosition','testEye').replaceAll('texture2D(','texture(')}
 out vec4 value;
 void main(){
  ivec2 at=ivec2(gl_FragCoord.xy),cell=at/ivec2(${width+2},${height+2});int slice=cell.y*${columns}+cell.x;
  value=vec4(0.);if(slice>=${depth})return;
  vec2 uv=vec2(at%ivec2(${width+2},${height+2})-1)/vec2(${width-1}.,${height-1}.);
  float fraction=float(slice)/${depth-1}.,distance=fieldFar*fraction*fraction*fraction;
  vec4 near=fieldInverse*vec4(uv*2.-1.,1.,1.);vec3 local=near.xyz*(-distance/near.z);
  vec3 ray=(fieldRotation*vec4(local,0.)).xyz;vAerialWorld=testEye+ray;
  vec3 integral;
  if(slice==0){
   vec3 unitRay=(fieldRotation*vec4(near.xyz*(-1./near.z),0.)).xyz;
   float az=fract(atan(unitRay.x,-unitRay.z)*.15915494309189535),elevation=asin(clamp(unitRay.y/length(unitRay),-1.,1.));
   float row=(1.+sign(elevation)*sqrt(abs(elevation)*.63661977236758))*72.;vec2 sourceUv=(vec2(az*192.,row)+.5)/vec2(193.,145.);
   integral=trialSlice(0.,sourceUv)*trialScale*length(unitRay)*(testAir*exp(-testEye.y/8000.)+testHaze*exp(-testEye.y/1200.))*(trialTransmission(testEye)-fogColor.through);
  }else{aerialPathCorrection(ray,integral);integral/=distance;}
  value=vec4(integral,1.);
 }`})
 const scene=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material))
 let valid=false
 const updateCamera=view=>{
  valid=false
  const current=host.scene.fog.color
  if(!view.isPerspectiveCamera||!Number.isFinite(view.far)||!(view.far>0)||!reference.refresh())return false
  rotation.copy(view.matrixWorld);rotation.setPosition(0,0,0)
  view.projectionMatrix.elements.forEach((v,i)=>sourceProjection[i]=Math.fround(v))
  view.matrixWorldInverse.elements.forEach((v,i)=>sourceView[i]=Math.fround(v))
  uniforms.fieldEye.value.setFromMatrixPosition(view.matrixWorld)
  uniforms.fieldForward.value.set(-sourceView[2],-sourceView[6],-sourceView[10]);uniforms.fieldFar.value=view.far
  material.uniforms.fieldInverse.value.copy(view.projectionMatrixInverse)
  air.fromArray(ratios.rayleighRatios.map(x=>Math.fround(host.scene.fog.near*Number(x.toFixed(4)))))
  haze.fromArray(ratios.aerosol.map(x=>Math.fround(host.scene.fog.far*Number((x/ratios.aerosol[1]).toFixed(4)))))
  fog.volume=current.volume.texture;fog.scale=current.volume.scale;fog.replaced.copy(current.replaced)
  fog.cloudMap=current.cloudMap;fog.eye.copy(current.eye);fog.projection.copy(current.projection);fog.through=current.through
  return true
 }
 const generate=()=>{
  const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
  try{renderer.autoClear=false;renderer.setRenderTarget(output);const enabled=reference.uniforms.trialEnabled.value,n=reference.uniforms.trialSteps.value
   try{reference.uniforms.trialEnabled.value=true;reference.uniforms.trialSteps.value=steps;renderer.render(scene,quadCamera);valid=true}
   finally{reference.uniforms.trialEnabled.value=enabled;reference.uniforms.trialSteps.value=n}
  }finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
 }
 const provider=`
 #if defined(USE_FOG) && !defined(FOG_EXP2)
 ${FINITE_FLOAT_GLSL}
 uniform sampler2D fieldValue;uniform vec3 fieldForward;uniform vec4 fieldViewport;uniform bool fieldEnabled;uniform float fieldFar;
 vec3 fieldSlice(float slice,vec2 uv){vec2 tile=vec2(mod(slice,${columns}.),floor(slice/${columns}.));vec2 at=tile*vec2(${width+2}.,${height+2}.)+vec2(1.5)+uv*vec2(${width-1}.,${height-1}.);return texture2D(fieldValue,at/vec2(${output.width}.,${output.height}.)).rgb;}
 bool aerialPathCorrection(vec3 ray,out vec3 integral){
  integral=vec3(0.);
  // The caller establishes the frozen view once per draw, not per fragment.
  if(!fieldEnabled)return false;
  float forward=dot(fieldForward,ray);if(!(forward>0.)||forward>fieldFar)return false;
  vec2 uv=(gl_FragCoord.xy-fieldViewport.xy)/fieldViewport.zw;
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return false;
  float z=pow(forward/fieldFar,1./3.)*${depth-1}.,lo=min(floor(z),${depth-2}.);
  float a=lo/${depth-1}.,b=(lo+1.)/${depth-1}.;
  float da=fieldFar*a*a*a,db=fieldFar*b*b*b;
  integral=mix(fieldSlice(lo,uv),fieldSlice(lo+1.,uv),clamp((forward-da)/(db-da),0.,1.))*forward;
  return aerialFiniteFloat(integral);
 }
 #endif`
 const withCamera=(view,target,draw)=>{
  const previous=uniforms.fieldEnabled.value
  renderer.getCurrentViewport(viewport)
  const matches=valid&&!!target&&view.isPerspectiveCamera&&view.projectionMatrix.elements.every((v,i)=>Math.fround(v)===sourceProjection[i])&&view.matrixWorldInverse.elements.every((v,i)=>Math.fround(v)===sourceView[i])
  uniforms.fieldEnabled.value=matches
  if(matches)uniforms.fieldViewport.value.copy(viewport)
  try{return draw()}finally{uniforms.fieldEnabled.value=previous}
 }
 return {provider,uniforms,withCamera,updateCamera,key:`froxel-normalized-viewport-trial-${width}-${height}-${depth}`,generate,output,bytes:output.width*output.height*16,get valid(){return valid},dispose(){output.dispose();material.dispose();geometry.dispose()}}
}
