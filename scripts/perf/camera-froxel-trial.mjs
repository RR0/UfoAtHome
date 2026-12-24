// Per-view diagnostic, never imported by the engine. A separate producer keeps
// integration loops out of surfaces. Refresh camera/inputs explicitly before use;
// no temporal history or reuse across a changed pose is accepted.
export async function cameraFroxelTrial(host,reference,{width=32,height=18,depth=16,steps=32,camera=host.camera,depthInterpolation='linear',lookup='screen',highpSamplers=true,normalization='distance'}={}){
 if(reference.samplerDisposed)throw Error('Disposed source sampler')
 const T=await import('/scripts/perf/render-test-three.mjs')
 const {EXPONENTIAL_MEAN_DENSITY_GLSL}=await import('/src/render3d/AerialIntegration.ts')
 const {FINITE_FLOAT_GLSL}=await import('/src/render3d/FiniteFloat.ts')
 const {AerialPerspective}=await import('/src/engine/atmosphere/AerialPerspective.ts')
 if(![width,height,depth,steps].every(n=>Number.isSafeInteger(n)&&n>=2)||steps>256)throw Error('Invalid froxel grid')
 if(!['linear','monotone'].includes(depthInterpolation))throw Error('Invalid depth interpolation')
 if(!['screen','ray'].includes(lookup))throw Error('Invalid field lookup')
 if(!['distance','optical'].includes(normalization))throw Error('Invalid field normalization')
 const renderer=host.renderer,c=host.scene.fog.color
 const columns=Math.ceil(Math.sqrt(depth)),rows=Math.ceil(depth/columns),tile=new T.Vector2(width+2,height+2)
 const output=new T.WebGLRenderTarget(tile.x*columns,tile.y*rows,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false})
 const ratios=new AerialPerspective(1),air=new T.Vector3().fromArray(ratios.rayleighRatios.map(x=>Math.fround(host.scene.fog.near*Number(x.toFixed(4)))))
 const haze=new T.Vector3().fromArray(ratios.aerosol.map(x=>Math.fround(host.scene.fog.far*Number((x/ratios.aerosol[1]).toFixed(4)))))
 const rotation=camera.matrixWorld.clone();rotation.setPosition(0,0,0)
 const view=camera.matrixWorldInverse.clone();view.setPosition(0,0,0)
 const sourceProjection=camera.projectionMatrix.elements.map(Math.fround),sourceView=camera.matrixWorldInverse.elements.map(Math.fround),viewport=new T.Vector4()
 const uniforms={fieldEnabled:{value:false},fieldViewport:{value:new T.Vector4()},fieldForward:{value:new T.Vector3(-sourceView[2],-sourceView[6],-sourceView[10])},fieldValue:{value:output.texture},fieldEye:{value:new T.Vector3().setFromMatrixPosition(camera.matrixWorld)},fieldView:{value:camera.matrixWorldInverse.clone()},fieldClip:{value:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,view)},fieldFar:{value:camera.far}}
 const clip=uniforms.fieldClip.value.elements
 uniforms.fieldClipX={value:new T.Vector3(clip[0],clip[4],clip[8])}
 uniforms.fieldClipY={value:new T.Vector3(clip[1],clip[5],clip[9])}
 const fog={volume:c.volume.texture,scale:c.volume.scale,replaced:c.replaced.clone(),cloudMap:c.cloudMap,eye:c.eye.clone(),projection:c.projection.clone(),through:c.through}
 const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms:{...reference.uniforms,testEye:uniforms.fieldEye,testAir:{value:air},testHaze:{value:haze},fieldRotation:{value:rotation},fieldInverse:{value:camera.projectionMatrixInverse.clone()},fieldFar:uniforms.fieldFar,fogColor:{value:fog}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;${highpSamplers?'precision highp sampler2D;':''}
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
   integral=${reference.cachedSourceNodes?'trialSliceUncached':'trialSlice'}(0.,sourceUv)*trialScale*length(unitRay)*(testAir*exp(-testEye.y/8000.)+testHaze*exp(-testEye.y/1200.))*(trialTransmission(testEye)-fogColor.through);
   ${normalization==='optical'?`float derivative=length(unitRay)*(testAir.g*exp(-testEye.y/8000.)+testHaze.g*exp(-testEye.y/1200.));if(!(derivative>0.))return;integral/=derivative;`:''}
  }else{aerialPathCorrection(ray,integral);${normalization==='optical'?`vec3 air,haze;aerialExtinctions(air,haze);float loss=trialLoss(vec3(length(ray)*(air.g+haze.g))).g;if(!(loss>0.))return;integral/=loss;`:'integral/=distance;'}}
  value=vec4(integral,1.);
 }`})
 const scene=new T.Scene(),quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),geometry=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(geometry,material))
 let valid=false,producedSource,cloudRevision,producedFade,producedScale,inputNear=host.scene.fog.near,inputHaze=host.scene.fog.far
 const same=(a,b)=>Number.isFinite(Math.fround(a))&&Math.fround(a)===Math.fround(b)
 const same3=(a,b)=>same(a.x,b.x)&&same(a.y,b.y)&&same(a.z,b.z)
 const currentInputs=()=>{
  if(!valid||producedSource!==reference.source||!reference.isCurrent())return false
  const current=host.scene.fog?.color
  const selected=host.shadowSource===host.solarTransmission?1:host.shadowSource===host.lunarTransmission?2:0
  const fade=selected===1?host.sunThrough:selected===2?host.moonThrough:undefined
  return !!current?.volume&&selected===reference.selected&&same(fade,producedFade)
   &&current.volume.texture===fog.volume&&same(current.volume.scale,producedScale)
   &&current.cloudMap===fog.cloudMap&&host.cloudShadows?.revision===cloudRevision
   &&same3(current.eye,fog.eye)&&same3(current.projection,fog.projection)
   &&same(current.through,fog.through)&&same(current.replaced.w,fog.replaced.w)
   &&same(host.scene.fog.near,inputNear)&&same(host.scene.fog.far,inputHaze)
 }
 const updateCamera=view=>{
  valid=false
  const current=host.scene.fog.color
  if(!view.isPerspectiveCamera||!Number.isFinite(view.far)||!(view.far>0)||!reference.refresh())return false
  rotation.copy(view.matrixWorld);rotation.setPosition(0,0,0)
  view.projectionMatrix.elements.forEach((v,i)=>sourceProjection[i]=Math.fround(v))
  view.matrixWorldInverse.elements.forEach((v,i)=>sourceView[i]=Math.fround(v))
  uniforms.fieldEye.value.setFromMatrixPosition(view.matrixWorld)
  uniforms.fieldForward.value.set(-sourceView[2],-sourceView[6],-sourceView[10]);uniforms.fieldFar.value=view.far
  uniforms.fieldClip.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  uniforms.fieldClipX.value.set(clip[0],clip[4],clip[8]);uniforms.fieldClipY.value.set(clip[1],clip[5],clip[9])
  material.uniforms.fieldInverse.value.copy(view.projectionMatrixInverse)
  inputNear=host.scene.fog.near;inputHaze=host.scene.fog.far
  air.fromArray(ratios.rayleighRatios.map(x=>Math.fround(host.scene.fog.near*Number(x.toFixed(4)))))
  haze.fromArray(ratios.aerosol.map(x=>Math.fround(host.scene.fog.far*Number((x/ratios.aerosol[1]).toFixed(4)))))
  fog.volume=current.volume.texture;fog.scale=current.volume.scale;fog.replaced.copy(current.replaced)
  fog.cloudMap=current.cloudMap;fog.eye.copy(current.eye);fog.projection.copy(current.projection);fog.through=current.through
  return true
 }
 const generate=(intervals=steps)=>{
  if(!Number.isSafeInteger(intervals)||intervals<2||intervals>256)throw Error('Invalid integration interval count')
  if(!reference.isCurrent()){valid=false;return false}
  const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
  try{renderer.autoClear=false;renderer.setRenderTarget(output);const enabled=reference.uniforms.trialEnabled.value,n=reference.uniforms.trialSteps.value
   try{reference.uniforms.trialEnabled.value=true;reference.uniforms.trialSteps.value=intervals;renderer.render(scene,quadCamera);producedSource=reference.source;cloudRevision=host.cloudShadows?.revision;producedFade=reference.uniforms.trialFade.value;producedScale=reference.uniforms.trialScale.value;valid=true}
   finally{reference.uniforms.trialEnabled.value=enabled;reference.uniforms.trialSteps.value=n}
  }finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
 }
 const provider=`
 #if defined(USE_FOG) && !defined(FOG_EXP2)
 ${FINITE_FLOAT_GLSL}
 uniform sampler2D fieldValue;uniform vec3 fieldForward,fieldClipX,fieldClipY;uniform vec4 fieldViewport;uniform bool fieldEnabled;uniform float fieldFar;
 vec3 fieldSlice(float slice,vec2 uv){vec2 tile=vec2(mod(slice,${columns}.),floor(slice/${columns}.));vec2 at=tile*vec2(${width+2}.,${height+2}.)+vec2(1.5)+uv*vec2(${width-1}.,${height-1}.);return texture2D(fieldValue,at/vec2(${output.width}.,${output.height}.)).rgb;}
 ${depthInterpolation==='monotone'?`
 // Nonuniform PCHIP slopes, scaled by the current interval. Positive weights
 // and same-sign secants preserve monotonicity; signed radiance is retained.
 vec3 fieldSlope(vec3 a,vec3 b,float weight){
  vec3 result=vec3(0.);
  for(int c=0;c<3;c++)if((a[c]>0.&&b[c]>0.)||(a[c]<0.&&b[c]<0.)){
   float scale=max(abs(a[c]),abs(b[c])),x=a[c]/scale,y=b[c]/scale;
   result[c]=(x*y/(weight*y+(1.-weight)*x))*scale;
  }
  return result;
 }`:''}
 bool aerialPathCorrection(vec3 ray,out vec3 integral){
  integral=vec3(0.);
  // The caller establishes the frozen view once per draw, not per fragment.
  if(!fieldEnabled)return false;
  float forward=dot(fieldForward,ray);if(!(forward>0.)||forward>fieldFar)return false;
  vec2 uv=${lookup==='ray'?'vec2(dot(fieldClipX,ray),dot(fieldClipY,ray))*(.5/forward)+.5':'(gl_FragCoord.xy-fieldViewport.xy)/fieldViewport.zw'};
  if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return false;
  float z=pow(forward/fieldFar,1./3.)*${depth-1}.,lo=min(floor(z),${depth-2}.);
  float a=lo/${depth-1}.,b=(lo+1.)/${depth-1}.;
  float da=fieldFar*a*a*a,db=fieldFar*b*b*b;
  float t=clamp((forward-da)/(db-da),0.,1.);vec3 aValue=fieldSlice(lo,uv),bValue=fieldSlice(lo+1.,uv),value=mix(aValue,bValue,t);
  ${depthInterpolation==='monotone'?`
  if(lo>=1.&&lo+2.<${depth}.){
   float p=(lo-1.)/${depth-1}.,q=(lo+2.)/${depth-1}.;
   float h0=da-fieldFar*p*p*p,h1=db-da,h2=fieldFar*q*q*q-db;
   vec3 d0=(aValue-fieldSlice(lo-1.,uv))*(h1/h0),d1=bValue-aValue,d2=(fieldSlice(lo+2.,uv)-bValue)*(h1/h2);
   vec3 m0=fieldSlope(d0,d1,(2.*h1+h0)/(3.*(h1+h0))),m1=fieldSlope(d1,d2,(2.*h2+h1)/(3.*(h1+h2)));
   value+=t*(1.-t)*((1.-t)*(m0-d1)+t*(d1-m1));
   value=clamp(value,min(aValue,bValue),max(aValue,bValue));
  }`:''}
  ${normalization==='optical'?`
  vec3 air,haze;aerialExtinctions(air,haze);float tau=length(ray)*(air.g+haze.g);
  float loss=tau<.1?tau*(1.-tau*(.5-tau*(1./6.-tau*(1./24.-tau*(1./120.-tau/720.))))):1.-exp(-tau);
  integral=value*loss;`:'integral=value*forward;'}
  return aerialFiniteFloat(integral);
 }
 #endif`
 const withCamera=(view,target,draw)=>{
  const previous=uniforms.fieldEnabled.value
  renderer.getCurrentViewport(viewport)
  const matches=valid&&!!target&&view.isPerspectiveCamera&&view.projectionMatrix.elements.every((v,i)=>Math.fround(v)===sourceProjection[i])&&view.matrixWorldInverse.elements.every((v,i)=>Math.fround(v)===sourceView[i])&&currentInputs()
  uniforms.fieldEnabled.value=matches
  if(matches)uniforms.fieldViewport.value.copy(viewport)
  try{return draw()}finally{uniforms.fieldEnabled.value=previous}
 }
 return {grid:{width,height,depth},normalization,depthInterpolation,provider,uniforms,withCamera,updateCamera,key:`froxel-normalized-viewport-trial-${width}-${height}-${depth}-${depthInterpolation}-${lookup}-${normalization}`,generate,output,bytes:output.width*output.height*16,get valid(){return currentInputs()},dispose(){valid=false;output.dispose();material.dispose();geometry.dispose()}}
}
