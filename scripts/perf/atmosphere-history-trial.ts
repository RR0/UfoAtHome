import { COHERENT_OPTICAL_DEPTH, MAX_RECURRENCE_EYE_HEIGHT_M } from "../../src/render3d/AerialIntegration.js"
import { CustomBlending, OneFactor, ZeroFactor, FloatType, Matrix4, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type PerspectiveCamera, type Texture, type WebGLRenderer } from "three"
import { aerialSampling, coherentAerialSampling } from "./atmosphere-history-volume.js"

interface ViewHistory {
  targets:WebGLRenderTarget[], step:number, key:string, view:Matrix4, inverse:Matrix4,
  origin:Vector3, eye:Vector3, scale:number, release():void
}

/** Diagnostic only: incomplete opaque main-view experiment, never installed by the engine.
 * The supplied volume must have the diagnostic sun-direct/moon-direct layout.
 * The key must change with the medium, illumination, cloud field and scene revisions. */
export class AtmosphereHistoryTrial {
  fastOptics=true
  readonly stats={calls:0,keyResets:0,inputKeyResets:0,allocations:0,sizeResets:0}
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly quad = new Mesh(new PlaneGeometry(2, 2))
  private readonly history = new WeakMap<object,WeakMap<WebGLRenderTarget,ViewHistory>>()
  private readonly views = new Set<ViewHistory>()
  historyFor(camera:object,target:WebGLRenderTarget):ViewHistory|undefined {return this.history.get(camera)?.get(target)}
  private readonly targets = new Set<WebGLRenderTarget>()
  private readonly material = new ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{uDepth:{value:null},uHistory:{value:null},uInverse:{value:new Matrix4()},uWorld:{value:new Matrix4()},uEye:{value:new Vector3()},uMapEye:{value:new Vector3()},uProjection:{value:new Vector3()},uMap:{value:null},uSource:{value:1},uThrough:{value:1},uPhase:{value:0},uBlend:{value:1},uSize:{value:new Vector2()},uPreviousView:{value:new Matrix4()},uPreviousInverse:{value:new Matrix4()},uOriginShift:{value:new Vector3()},uPreviousOrigin:{value:new Vector3()},uPreviousEye:{value:new Vector3()},uFastOptics:{value:true},uFastKernel:{value:true},uGeometryMode:{value:1},uFreshSteps:{value:32},uForceFresh:{value:false},uValid:{value:false},uDebug:{value:false},uHistoryScale:{value:1},uAir:{value:new Vector3()},uHaze:{value:new Vector3()},fogColor:{value:{volume:null,scale:0,replaced:{w:120}}}},
    vertexShader:'varying vec2 vUv; void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uDepth,uHistory,uMap;
      uniform mat4 uInverse,uWorld,uPreviousView,uPreviousInverse;
      uniform vec3 uOriginShift,uPreviousOrigin,uPreviousEye;
      uniform bool uValid,uDebug,uFastKernel,uFastOptics;
      uniform float uHistoryScale;
      uniform vec2 uSize;
      uniform int uFreshSteps,uGeometryMode;
      uniform vec3 uEye,uMapEye,uProjection,uAir,uHaze;
      uniform float uSource,uThrough,uPhase,uBlend;
      struct Airlight {sampler2D volume;float scale;vec4 replaced;};
      uniform Airlight fogColor;
      ${aerialSampling}
      ${coherentAerialSampling}
      ${COHERENT_OPTICAL_DEPTH}
      vec3 coarseCumulative[8];
      bool reuseCoarse=false;
      vec3 integratePath(vec3 end,float az,float jitter,int steps){
        vec3 sum=vec3(0.),previous=vec3(0.);
        if(uFastKernel)prepareAerialPath(end,az);
        if(uFastOptics)prepareOpticalDepth(end,steps);
        for(int i=0;i<steps;i++){
          float a=float(i)/float(steps),b=float(i+1)/float(steps);
          if(uFastOptics)advanceOpticalDepth();
          vec3 cumulative;
          if(steps==32&&reuseCoarse&&i%4==3)cumulative=coarseCumulative[i/4];
          else cumulative=(uFastKernel?coherentAerialPath(b,uSource):aerialPathLayer(end*b,az,uSource))*(uFastOptics?opticalLoss():directOpticalLoss(end*b));
          if(steps==8)coarseCumulative[i]=cumulative;
          vec3 q=uEye+end*mix(a,b,jitter)-uMapEye;
          vec2 ground=q.xz-q.y*uProjection.xy;
          vec2 uv=sign(ground)*(sqrt(1.+(12./450.)*abs(ground))-1.)/6.;
          float fade=smoothstep(.85,1.,max(max(abs(uv.x),abs(uv.y)),q.y/uProjection.z));
          float through=mix(texture2D(uMap,.5+uv*(48./97.)).r,uThrough,fade);
          sum+=(through-uThrough)*(cumulative-previous);previous=cumulative;
        }
        return sum;
      }
      void main(){
        float depth=texture2D(uDepth,vUv).r;
        if(depth<=0.){gl_FragColor=vec4(0.);return;}
        vec4 p=uInverse*vec4(vUv*2.-1.,depth,1.);p/=p.w;
        vec3 end=(uWorld*p).xyz-uEye;
        float az=fract(atan(end.x,-end.z)*.15915494309189535);
        float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uPhase);

        vec3 world=(uWorld*p).xyz;
        vec3 previousPoint=world+uOriginShift;
        vec4 oldClip=uPreviousView*vec4(previousPoint,1.);
        vec2 oldUv=oldClip.xy/oldClip.w*.5+.5;
        bool valid=uValid&&oldClip.w>0.&&oldClip.z>=0.&&oldClip.z<=oldClip.w&&all(greaterThanEqual(oldUv,vec2(0.)))&&all(lessThanEqual(oldUv,vec2(1.)));
        vec4 history=texture2D(uHistory,clamp(oldUv,0.,1.));
        if(uGeometryMode==0){
        // A historical metric sample belongs to the centre of its actual texel,
        // never the continuous projected UV used to find that texel.
        vec2 sampleUv=(floor(clamp(oldUv,vec2(0.),vec2(1.)-1./uSize)*uSize)+.5)/uSize;
        vec4 oldFar=uPreviousInverse*vec4(sampleUv*2.-1.,0.,1.);oldFar/=oldFar.w;
        vec3 oldDirection=normalize(oldFar.xyz-uPreviousEye);
        vec3 oldPoint=uPreviousEye+oldDirection*history.a;
        // Empirical Float32-sized allowance, not a certified transform-error bound.
        // No fixed D24-depth quantum.
        float uncertainty=max(1e-4,max(history.a,length(end))*9.5367431640625e-7);
        valid=valid&&history.a>0.&&distance(oldPoint,previousPoint)<uncertainty;
        }else{
          // Projected depth is affine over an opaque plane. Only interpolate a
          // tightly coherent 2x2 footprint; large depth jumps and missing neighbours fail.
          vec2 index=oldUv*uSize-.5, base=floor(index), weight=fract(index);
          valid=valid&&all(greaterThanEqual(base,vec2(0.)))&&all(lessThan(base+1.,uSize));
          vec2 uv00=(base+.5)/uSize;
          vec4 h00=texture2D(uHistory,uv00);
          vec4 h10=texture2D(uHistory,uv00+vec2(1./uSize.x,0.));
          vec4 h01=texture2D(uHistory,uv00+vec2(0.,1./uSize.y));
          vec4 h11=texture2D(uHistory,uv00+1./uSize);
          history=mix(mix(h00,h10,weight.x),mix(h01,h11,weight.x),weight.y);
          float lo=min(min(h00.a,h10.a),min(h01.a,h11.a));
          float hi=max(max(h00.a,h10.a),max(h01.a,h11.a));
          float expected=oldClip.z/oldClip.w;
          float tolerance=max(abs(expected),hi)*9.5367431640625e-7;
          valid=valid&&lo>0.&&hi<=1.&&hi-lo<=tolerance&&abs(expected-history.a)<=tolerance;
        }
        reuseCoarse=false;
        int intervals=valid?8:uFreshSteps;
        vec3 sum=integratePath(end,az,jitter,intervals);
        reuseCoarse=valid;
        history.rgb*=uHistoryScale;
        float change=length(history.rgb-sum);
        float scale=max(length(sum),1e-5);
        if(valid&&change>.01*scale){intervals+=32;sum=integratePath(end,az,jitter,32);change=length(history.rgb-sum);scale=max(length(sum),1e-5);}
        valid=valid&&change<.01*scale;
        gl_FragColor=vec4(mix(sum,history.rgb,valid?1.-uBlend:0.),uGeometryMode==0?length(end):depth);
        if(uDebug)gl_FragColor=vec4(valid?1.:0.,change/scale,float(intervals),length(end));
      }`
  })
  private readonly add = new ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor,
    uniforms:{uCorrection:{value:null}},vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 vUv;uniform sampler2D uCorrection;void main(){gl_FragColor=vec4(texture2D(uCorrection,vUv).rgb,0.);}'})
  constructor(){this.scene.add(this.quad)}
  render(renderer:WebGLRenderer,target:WebGLRenderTarget,camera:PerspectiveCamera,volume:{texture:Texture,scale:number,altitudeM:number},map:Texture,mapEye:Vector3,projection:Vector3,source:number,through:number,air:Vector3,haze:Vector3,key:string, origin=new Vector3()):void{
    const width=Math.max(1,target.width),height=Math.max(1,target.height)
    let byTarget=this.history.get(camera)
    if(!byTarget){byTarget=new WeakMap();this.history.set(camera,byTarget)}
    let h=byTarget.get(target)
    if(h&&(h.targets[0].width!==width||h.targets[0].height!==height)){this.stats.sizeResets++;h.release();h=undefined}
    if(!h){
      this.stats.allocations++
      let released=false
      const view:ViewHistory={targets:[0,1].map(()=>new WebGLRenderTarget(width,height,{type:FloatType,minFilter:NearestFilter,magFilter:NearestFilter,depthBuffer:false})),
        step:0,key:'',view:new Matrix4(),inverse:new Matrix4(),origin:new Vector3(),eye:new Vector3(),scale:volume.scale,
        release:()=>{
          if(released)return
          released=true
          target.removeEventListener('dispose',onDispose)
          view.targets.forEach(t=>{this.targets.delete(t);t.dispose()})
          byTarget!.delete(target);this.views.delete(view)
        }}
      const onDispose=()=>{
        if(target.width!==width||target.height!==height)this.stats.sizeResets++
        view.release()
      }
      target.addEventListener('dispose',onDispose)
      view.targets.forEach(t=>this.targets.add(t));this.views.add(view);byTarget.set(target,view);h=view
    }
    const u=this.material.uniforms
    const viewKey=key
    this.stats.calls++
    if(viewKey!==h.key){if(h.step>0)this.stats.inputKeyResets++;this.stats.keyResets++;h.step=0;h.key=viewKey}
    u.uHistoryScale.value=h.scale>0?volume.scale/h.scale:1
    u.uValid.value=h.step>0&&!u.uForceFresh.value
    u.uPreviousView.value.copy(h.view);u.uPreviousInverse.value.copy(h.inverse)
    u.uOriginShift.value.copy(h.origin).sub(origin);u.uPreviousOrigin.value.copy(h.origin);u.uPreviousEye.value.copy(h.eye)
    u.uSize.value.set(width,height)
    u.uDepth.value=target.depthTexture;u.uHistory.value=h.targets[h.step%2].texture
    u.uInverse.value.copy(camera.projectionMatrixInverse);u.uWorld.value.copy(camera.matrixWorld)
    camera.getWorldPosition(u.uEye.value)
    // Do not advance an underflowed density from zero toward the dense end of a high-altitude descent.
    // Analytic evaluation remains the same model and has no recurrence drift.
    u.uFastOptics.value=this.fastOptics&&Math.abs(u.uEye.value.y)<=MAX_RECURRENCE_EYE_HEIGHT_M
    u.uMapEye.value.copy(mapEye);u.uProjection.value.copy(projection)
    u.uMap.value=map;u.uSource.value=source;u.uThrough.value=through;u.uAir.value.copy(air);u.uHaze.value.copy(haze)
    u.uPhase.value=h.step*.618033988749895;u.uBlend.value=1/Math.min(h.step+1,16)
    u.fogColor.value={volume:volume.texture,scale:volume.scale,replaced:new Vector4(0,0,0,volume.altitudeM)}
    const current=h.targets[(h.step+1)%2]
    const auto=renderer.autoClear
    try{
      renderer.autoClear=true;renderer.setRenderTarget(current);this.quad.material=this.material;renderer.render(this.scene,this.camera)
      renderer.autoClear=false;renderer.setRenderTarget(target);this.add.uniforms.uCorrection.value=current.texture;this.quad.material=this.add;renderer.render(this.scene,this.camera)
    }finally{renderer.autoClear=auto;renderer.setRenderTarget(target)}
    h.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    h.inverse.copy(h.view).invert();h.origin.copy(origin);camera.getWorldPosition(h.eye);h.scale=volume.scale
    h.step++
  }
  dispose(){for(const view of [...this.views])view.release();this.material.dispose();this.add.dispose();this.quad.geometry.dispose()}
}
