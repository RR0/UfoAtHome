// Laboratory adapter. All inputs are read from a live SceneRenderer.
// No scene, weather or quality changes. Only one visible thin shell is supported.
import { FloatType, RedFormat, HalfFloatType, LinearFilter, RepeatWrapping, WebGLRenderTarget,
  GLSL3, RawShaderMaterial, Vector3 } from 'three'
import { cloudTransmissionShader } from '../../../src/render3d/VolumetricClouds.ts'
import { ScatteredSky } from '../../../src/render3d/ScatteredSky.ts'
import { AtmosphereTables } from '../../../src/render3d/AtmosphereTables.ts'
import { SURFACE_TRANSMISSION_GLSL, DECK_SHELL_RATIO } from '../../../src/render3d/CloudSystem.ts'
import { AerialPerspective } from '../../../src/engine/atmosphere/AerialPerspective.ts'
import { DiscTransmission } from '../../../src/render3d/DiscTransmission.ts'

const air = new AerialPerspective(1)
const vertexShader = 'in vec3 position; void main(){gl_Position=vec4(position.xy,0.,1.);}'
const shader = (uniforms, fragmentShader) => new RawShaderMaterial({
  uniforms, vertexShader, fragmentShader, glslVersion: GLSL3, depthTest: false, depthWrite: false
})
const weights = DiscTransmission.WEIGHTS
const ratio = DECK_SHELL_RATIO
const extent = Math.asinh(Math.sqrt(2*ratio+1)+1)
const fieldShader = size => `
  precision highp float;
  precision highp int;
  ${SURFACE_TRANSMISSION_GLSL}
  out vec4 result;
  void main() {
    vec2 grid = (gl_FragCoord.xy / ${size}.0 - .5) * ${2*extent};
    // Vertical surfaceBeam has zero horizontal reach. Coordinates are
    // displacements in the very same noise plane as the native shell.
    result = vec4(surfaceBeam(sinh(grid) * layerHeight / fieldScale, vec3(0.,1.,0.)));
  }`

const prefixShader = (width, height, steps, exact, dipped = false) => AtmosphereTables.COMMON + `
  uniform vec4 uCieX[4], uCieY[4], uCieZ[4], uScotopic[4];
  uniform vec3 rays[9];
  uniform float uObserverRadius, deckHeight;
  uniform sampler2D field;
  uniform vec2 shift;
  layout(location=0) out vec4 lost;
  layout(location=1) out vec4 prefix;
  layout(location=2) out vec4 through;
  ${exact ? SURFACE_TRANSMISSION_GLSL : ''}

  // p relative to observer, c = squared cloud radius minus squared radial
  // distance at p (expanded to avoid cancellation). Each ray has its own hit.
  float visibility(vec3 p, float c) {
    float mean = 0.;
    for (int j=0; j<9; ++j) {
      vec3 l = rays[j];
      float b = dot(p,l) + uObserverRadius*l.y;
      float root = sqrt(max(0.,b*b+c));
      float t = b >= 0. ? c/(b+root) : root-b;
      vec3 d = normalize(p+t*l);
      ${exact ? 'float v = surfaceBeam(vec2(0.),d);' : `
      // Map the physical intersection through the shell's native texture
      // parameterisation, including its fixed curvature in noise coordinates.
      float s = max(d.y,0.)*${ratio}.0;
      vec2 q = d.xz * (${2*ratio+1}.0/(s+sqrt(s*s+${2*ratio+1}.0))) + shift;
      vec2 uv = .5 + asinh(q) / ${2*extent};
      float v = textureLod(field, uv, 0.).r;`}
      int rank = abs(j%3-1) + abs(j/3-1);
      mean += v * (rank==0 ? ${weights[0]} : (rank==1 ? ${weights[1]} : ${weights[2]}));
    }
    return clamp(mean,0.,1.);
  }

  vec4 convert(vec4 a, int k) {
    return vec4(dot(a,uCieX[k]),dot(a,uCieY[k]),dot(a,uCieZ[k]),dot(a,uScotopic[k]));
  }
  void main() {
    vec2 uv = gl_FragCoord.xy / vec2(${width}.0,${height}.0);
    float az = (uv.x-.5)*2.*PI;
    float dip = ${dipped ? 'acos(GROUND/uObserverRadius)' : '0.'};
    float el = uv.y*(PI*.5+dip)-dip;
    vec3 dir = vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
    float r = uObserverRadius;
    float c = deckHeight*(2.*r+deckHeight);
    float b = r*dir.y;
    float len = c/(b+sqrt(b*b+c));
    float angle = dot(dir,rays[4]);
    float pr = rayleighPhase(angle), pa = aerosolPhase(angle);
    vec4 sum[4], loss[4], T[4], beam[4], multi[4];
    for(int k=0;k<4;k++){sum[k]=vec4(0.);loss[k]=vec4(0.);T[k]=vec4(1.);}
    vec2 column=vec2(0.);
    const int N=${steps};
    for(int i=0;i<N;i++){
      float a=float(i)/float(N), z=float(i+1)/float(N);
      float t=len*.5*(a*a+z*z), dt=len*(z*z-a*a);
      float increase=t*(2.*b+t);
      float radius=sqrt(r*r+increase);
      float mu=(r*rays[4].y+t*angle)/radius;
      float h=radius-GROUND, dr=rayleighDensity(h), da=aerosolDensity(h);
      column+=vec2(dr,da)*dt;
      float blocked=1.-visibility(dir*t,max(0.,c-increase));
      transmittanceToTop(radius,mu,beam);
      multipleAt(radius,mu,multi);
      float lit=distanceToGround(radius,mu)>=0.?0.:1.;
      for(int k=0;k<4;k++){
        vec4 rs=uRayleigh[k]*dr, aerosols=uAerosolScattering[k]*da;
        vec4 tau=(rs+uAerosolExtinction[k]*da+uOzone[k]*ozoneDensity(h))*dt;
        vec4 kept=exp(-tau);
        vec4 path=T[k]*dt*mix((1.-kept)/max(tau,vec4(1e-30)),1.-tau*.5+tau*tau/6.,lessThan(tau,vec4(.01)));
        vec4 direct=lit*beam[k]*(rs*pr+aerosols*pa);
        sum[k]+=path*(direct+multi[k]*(rs+aerosols));
        loss[k]+=path*direct*blocked;
        T[k]*=kept;
      }
    }
    lost=vec4(0.); prefix=vec4(0.);
    for(int k=0;k<4;k++){
      lost+=convert(loss[k],k);
      prefix+=convert(sum[k],k);
    }
    // Same RGB approximation for materials as AerialVolume.
    vec3 tau=vec3(${air.rayleigh.join(',')})*column.x
      +vec3(${air.aerosol.join(',')})*(AEROSOL_HEIGHT*uAerosolExtinction[1].w*column.y);
    through=vec4(exp(-tau),1.);
  }`

function replace(source, token, replacement) {
  if (!source.includes(token)) throw Error('Shader changed: '+token)
  return source.replace(token,replacement)
}

// Both paths use the sky's own radiance and eye transfer. Keep resolved
// sources, halo, disc, terrain depth and shell opacity in native passes.
function composition(cloud, moon) {
  const scale = moon ? 'uMoonScale' : 'uSunScale'
  const helper = `
    uniform sampler2D uLost, uPrefix, uThrough;
    uniform float uOcclude;
    vec2 shaftUv(vec3 d){
      float a = length(d.xz)>1e-6 ? atan(d.x,-d.z) : 0.;
      return vec2(.5+a/6.28318530718,asin(clamp(d.y,0.,1.))/1.57079632679);
    }
    vec3 eyeOf(vec4 a){ return relativeOf(a.xyz*uExposureScale,a.w*uExposureScale); }
    vec4 lossAt(vec2 uv){return ${scale}*uOcclude*textureLod(uLost,uv,0.);}
  `
  const common = ScatteredSky.radianceShader()+helper
  const dome = ScatteredSky.fragment(helper)
  const deck = replace(replace(cloud,'void main() {',common+'\nvoid main() {'),
    'gl_FragColor = uPremultiplied',`if(dir.y>0. && alpha>0.){
      vec2 uv=shaftUv(dir);
      vec4 clear=nativeLight(dir);
      vec4 R=clear-lossAt(uv);
      vec4 behind=clear-${scale}*textureLod(uPrefix,uv,0.);
      // Native blending already supplies (1-alpha)*eyeOf(R). Restore
      // precisely the difference AFTER evaluating the complete XYZs sum.
      vec3 base=eyeOf(R);
      color=color*textureLod(uThrough,uv,0.).rgb+base+(eyeOf(R-alpha*behind)-base)/alpha;
    }
    gl_FragColor = uPremultiplied`)
  return [dome,deck]
}

// Independent, dense direct evaluation of the native air pass for quality.js.
// Use the same angular domain down to the depressed horizon.
export function reference(r, {width, height, steps}) {
  const tables = r.scatteredSky.tables
  const layers = r.shafts.layers
  const sheet = r.shafts.sheet
  const uniforms = {...tables.pathInputs.uniforms, ...sheet, rays:{value:r.shadowSource.directions},
    deckHeight:{value:r.shafts.pass.uniforms.deckHeight.value}}
  let code = prefixShader(width,height,steps,true,true)
  if (!sheet) {
    // No projected field here. Intersect all nine rays from each actual air
    // sample, then march through each volume with its native extinction.
    let definitions = '', transmission = '1.'
    layers.forEach(({layer},i)=>{
      if (!layer.uniforms) throw Error('Use a single surface or volumes only for this reference')
      const id = `v${i}_`
      for (const [k,v] of Object.entries(layer.uniforms)) uniforms[id+k]=v
      definitions += cloudTransmissionShader(id) + `
        float ${id}beam(vec3 p, vec3 l) {
          float c = dot(p,p) + 2.*(${id}R+${id}eyeM)*p.y;
          float b = dot(p,l);
          float enter = ${id}rootsFrom(l.y,${id}baseM,b,c).y;
          float exitM = ${id}rootsFrom(l.y,${id}baseM+${id}thicknessM,b,c).y;
          return ${id}integrateCloud(p,l,max(0.,enter),exitM);
        }
      `
      transmission += ` * ${id}beam(p,l)`
    })
    code = code.replace(SURFACE_TRANSMISSION_GLSL,definitions)
      .replace('surfaceBeam(vec2(0.),d)', transmission)
  }
  const result = new WebGLRenderTarget(width, height, {count:3, type:FloatType, depthBuffer:false})
  const pass = shader(uniforms,code)
  // Split this offline reference into short draws for the GPU watchdog.
  result.scissorTest = true
  return {result, set(){}, update(){
    const rows = sheet ? 4 : 1
    for(let y=0;y<height;y+=rows) {
      result.scissor.set(0,y,width,Math.min(rows,height-y))
      tables.drawPath(pass,result)
      r.renderer.readRenderTargetPixels(result,0,y,1,1,new Float32Array(4))
    }
  }, dispose(){pass.dispose();result.dispose()}}
}

export function prepare(r, {size=1024,width=512,height=128,steps=48,exact=false}={}) {
  const sky=r.scatteredSky, layers=r.layeredClouds, source=r.shadowSource
  const u=layers?.shadowLayers[0]
  if (!sky?.ready || !source || source.directions.some(d=>d.y<=0) ||
      layers?.shadowLayers.length!==1 || !u?.fieldOffset || u.uBelowM.value>=0 ||
      !r.renderer.extensions.has('OES_texture_float_linear')) return
  const moon=source===r.lunarTransmission
  const deck=layers.meshes.find(m=>m.material.uniforms===u)
  if (!deck) return
  const tables=sky.tables, renderer=r.renderer
  const atlas=new WebGLRenderTarget(size,size,{format:RedFormat,type:HalfFloatType,depthBuffer:false})
  const result=new WebGLRenderTarget(width,height,{count:3,type:FloatType,minFilter:LinearFilter,
    magFilter:LinearFilter,wrapS:RepeatWrapping,depthBuffer:false})
  const anchor=new Vector3()
  const map=shader({...u,fieldOffset:{value:anchor}},fieldShader(size))
  const shift={value:[0,0]}
  const pass=shader({...tables.skyViewMaterial.uniforms,...u,rays:{value:source.directions},
    deckHeight:{value:-u.uBelowM.value},field:{value:atlas.texture},shift},prefixShader(width,height,steps,exact))
  const materials=[sky.material,deck.material], original=materials.map(m=>m.fragmentShader)
  const modified=composition(original[1],moon)
  const additions={uLost:{value:result.textures[0]},uPrefix:{value:result.textures[1]},
    uThrough:{value:result.textures[2]},uOcclude:{value:1}}
  Object.assign(deck.material.uniforms,sky.material.uniforms,additions)
  Object.assign(sky.material.uniforms,additions)
  let mode='off', mapKey, previous
  // Reuse is optional and confined to playback. A seek or a paused view
  // requests exact coordinates. Bound translation by 1/32 of the finest
  // atlas cell and the disc motion by 50 microradians per ray.
  function matches(a,b,playing){
    if(!a || a.shape!==b.shape || a.height!==b.height || a.radius!==b.radius || a.air!==b.air)return false
    const limit=playing?u.layerHeight.value*2*extent/(32*size):0
    return Math.hypot(a.x-b.x,a.z-b.z)<=limit &&
      a.dirs.every((d,i)=>d.distanceTo(b.dirs[i])<=(playing ? .00005 : 0))
  }
  const api={
    result,atlas,moon,updates:0,maps:0,reused:0,
    set(next){
      if ((mode==='off')!==(next==='off')) materials.forEach((m,i)=>{
        m.fragmentShader=(next==='off'?original:modified)[i]
        m.needsUpdate=true
      })
      mode=next
      additions.uOcclude.value=mode==='clear'?0:1
    },
    update(force=false,playing=false){
      if(mode==='off') return
      if(!tables.ready || r.shadowSource!==source || layers!==r.layeredClouds || layers.shadowLayers.length!==1 ||
          layers.shadowLayers[0]!==u || u.uBelowM.value>=0 || source.directions.some(d=>d.y<=0)){
        api.set('off')
        return
      }
      const offset=u.fieldOffset.value, h=u.layerHeight.value
      const shape=[h,u.fieldScale.value,u.fibrous.value,u.coverage.value,u.opticalDensity.value].join(',')
      const state={shape,x:offset.x,z:offset.z,height:u.uBelowM.value,air:tables.mediumKey,
        radius:pass.uniforms.uObserverRadius.value,dirs:source.directions}
      if(!force && matches(previous,state,playing)){
        api.reused++
        return
      }
      const target=renderer.getRenderTarget(), face=renderer.getActiveCubeFace(), mip=renderer.getActiveMipmapLevel()
      try{
        if(!exact && (shape!==mapKey || Math.max(Math.abs(anchor.x-offset.x),Math.abs(anchor.z-offset.z))>h*.9)){
          anchor.copy(offset)
          tables.draw(map,atlas)
          mapKey=shape
          api.maps++
        }
        shift.value=[(offset.x-anchor.x)/h,(offset.z-anchor.z)/h]
        pass.uniforms.deckHeight.value=-u.uBelowM.value
        tables.draw(pass,result)
        api.updates++
        previous={...state,dirs:state.dirs.map(d=>d.clone())}
      } finally {renderer.setRenderTarget(target,face,mip)}
    },
    dispose(){
      api.set('off')
      for(const name of Object.keys(additions)) delete sky.material.uniforms[name]
      for(const name of [...Object.keys(additions),...Object.keys(sky.material.uniforms)]) delete deck.material.uniforms[name]
      for(const m of [pass,map,atlas,result]) m.dispose()
    }
  }
  return api
}
