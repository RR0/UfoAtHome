// Exercise the actual cache projection shader; readbacks stay diagnostic-only.
export async function verifyAerialProjection(T,renderer,{matrix,uv,depth},anchorRay){
 const {AERIAL_CACHE_GLSL}=await import('/src/render3d/AerialViewCache.ts')
 const check=(v,m)=>{if(!v)throw Error(m)},m=Array.from(matrix.elements,Math.fround)
 const target=new T.WebGLRenderTarget(1,1,{count:2,type:T.FloatType,depthBuffer:false}),geometry=new T.PlaneGeometry(2,2)
 const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,
  uniforms:{uMatrix:{value:new T.Matrix4().fromArray(m)},uUvDepth:{value:new T.Vector3(...uv,depth)}},
  vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;precision highp int;uniform mat4 uMatrix;uniform vec3 uUvDepth;
   layout(location=0)out vec4 result;layout(location=1)out vec4 allowance;
   ${AERIAL_CACHE_GLSL}
   void main(){vec3 ray,rounding;bool valid=aerialCacheRay(uMatrix,uUvDepth.xy,uUvDepth.z,ray,rounding);result=vec4(ray,valid?1.:0.);allowance=vec4(rounding,valid?1.:0.);}`})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);scene.add(new T.Mesh(geometry,material))
 const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear,data=[new Float32Array(4),new Float32Array(4)]
 try{
  renderer.autoClear=false;renderer.setRenderTarget(target);renderer.render(scene,camera)
  renderer.getContext().bindBuffer(renderer.getContext().PIXEL_PACK_BUFFER,null)
  for(let i=0;i<2;i++)renderer.readRenderTargetPixels(target,0,0,1,1,data[i],0,i)
 }finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip);target.dispose();geometry.dispose();material.dispose()}
 check(data.every(v=>v[3]===1),'Cache projection rejected original D32F depth')
 const clip=[2*uv[0]-1,2*uv[1]-1,depth,1],h=[0,1,2,3].map(r=>clip.reduce((s,v,c)=>s+m[c*4+r]*v,0)),reference=h.slice(0,3).map(v=>v/h[3]),ray=Array.from(data[0].slice(0,3)),rounding=Array.from(data[1].slice(0,3))
 const referenceError=ray.map((v,c)=>Math.abs(v-reference[c]))
 check(referenceError.every((v,c)=>v<=rounding[c]),'Projection rounding escaped independent Float64 reference')
 // The fresh integral was evaluated at anchorRay, not at this shader's centre.
 // Enclose BOTH projection uncertainty and that independently measured offset.
 const anchorOffset=ray.map((v,c)=>Math.abs(v-anchorRay.getComponent(c))),radius=rounding.map((v,c)=>(v+anchorOffset[c])*(1+1e-12)+1e-30)
 return {matrix:m,uv,depth,ray,reference,referenceError,rounding,anchorOffset,radius}
}
