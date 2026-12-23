import {FloatType,GLSL3,HalfFloatType,Mesh,NearestFilter,NoBlending,OrthographicCamera,PlaneGeometry,RawShaderMaterial,RedFormat,Scene,WebGLRenderTarget,type Texture,type WebGLRenderer} from 'three'

/** Shared diagnostic delta producer. Differences of [0,1] HalfFloat samples are
 * exactly representable in Float32 (all are multiples of 2^-24). The two maps
 * must describe the SAME spatial mapping; camera/projection drift is a separate
 * temporal term and must not be silently treated as a vertex difference.
 */
export class CloudFieldDifference {
  readonly target=new WebGLRenderTarget(97,97,{format:RedFormat,type:FloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false})
  private readonly scene=new Scene()
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly geometry=new PlaneGeometry(2,2)
  private readonly material=new RawShaderMaterial({glslVersion:GLSL3,depthTest:false,depthWrite:false,blending:NoBlending,
    uniforms:{uOld:{value:null},uNew:{value:null}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;precision highp int;uniform sampler2D uOld,uNew;out float result;
    void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec2 v=vec2(texelFetch(uOld,p,0).r,texelFetch(uNew,p,0).r);
      if(any(isnan(v))||any(isinf(v))||any(lessThan(v,vec2(0.)))||any(greaterThan(v,vec2(1.))))result=uintBitsToFloat(0x7fc00000u);else result=v.y-v.x;}`})
  constructor(){this.scene.add(new Mesh(this.geometry,this.material))}
  update(renderer:WebGLRenderer,old:Texture,next:Texture){
    for(const map of [old,next]){const image=map.image as {width?:number,height?:number};if(map.type!==HalfFloatType||image?.width!==97||image?.height!==97)throw Error('Cloud delta requires two physical 97x97 HalfFloat maps')}
    if(old===this.target.texture||next===this.target.texture)throw Error('Cloud delta feedback')
    this.material.uniforms.uOld.value=old;this.material.uniforms.uNew.value=next
    const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),auto=renderer.autoClear
    try{renderer.autoClear=false;renderer.setRenderTarget(this.target);renderer.render(this.scene,this.camera)}finally{renderer.autoClear=auto;renderer.setRenderTarget(previous,face,mip)}
  }
  dispose(){this.target.dispose();this.geometry.dispose();this.material.dispose()}
}
