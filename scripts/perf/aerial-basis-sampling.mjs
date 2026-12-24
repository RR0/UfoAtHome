// Compare on-demand native source reconstruction against the actual companion GPU texture.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const origin=process.env.PROFILE_ORIGIN||'http://127.0.0.1:51874',directory=mkdtempSync('scripts/perf/.deferred-scene-')
writeFileSync(directory+'/harness.html','<!doctype html><link rel="icon" href="data:,"><body style="margin:0"><rr0-scene style="display:block;width:1000px;height:563px"></rr0-scene></body>')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:false})
 const rows=[]
 for(const demo of process.argv.slice(2)){
  const page=await browser.newPage({viewport:{width:1000,height:800},deviceScaleFactor:2}),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
  await page.goto(origin+'/scripts/perf/'+basename(directory)+'/harness.html')
  await page.evaluate(async demo=>{
   await import('/@vite/env');const {registerScene}=await import('/src/component/SceneElement.ts');registerScene()
   const s=window.scene=document.querySelector('rr0-scene');s.setAttribute('max-pixel-ratio','1.5');s.sceneRenderer.holdPixelRatio(1.5);s.sceneRenderer.setReferencesShown(false)
   await s.loadFromSrc('/demo-data/'+demo+'.json');s.showPoster(undefined);s.ufoElement.currentTime=8000
  },demo)
  console.error('Loading',demo)
  await page.waitForFunction(()=>scene.sceneRenderer.framesDrawn>0&&scene.sceneRenderer.sceneSettled()&&!scene.sceneRenderer.railwayPreparing,undefined,{timeout:120000}).catch(async e=>{console.error(await page.evaluate(()=>{const r=scene.sceneRenderer;return{frames:r.framesDrawn,settled:r.sceneSettled(),railway:r.railwayPreparing,terrain:!!r.terrainMesh,lost:r.renderer.getContext().isContextLost()}}));throw e})
  console.error('Loaded',demo)
  await page.waitForTimeout(2000)
  const result=await page.evaluate(async()=>{
   const T=await import('/scripts/perf/render-test-three.mjs'),{AERIAL_BASIS_SAMPLING_GLSL,AerialBasisFilter}=await import('/src/render3d/AerialBasisSampling.ts'),{AtmosphereTables}=await import('/src/render3d/AtmosphereTables.ts'),{directPathFragment,pathWidth,directPathHeight}=await import('/src/render3d/AerialVolume.ts')
   const host=scene.sceneRenderer,r=host.renderer,table=host.scatteredSky.tables,check=(v,m)=>{if(!v)throw Error(m)};host.suspend();host.renderOnce()
   const before={textures:r.info.memory.textures,calls:r.info.render.calls,directAllocated:!!table.directPaths},first=table.aerialSourceBasis(host.scene.fog.color.volume.texture)
   check(r.info.memory.textures===before.textures&&r.info.render.calls===before.calls&&!table.directPaths,'Basis observation performed GPU work')
   let light=table.pathsMaterial.uniforms.uSunMoon.value
   if(!first)table.aerialTexture(light.x*180/Math.PI,light.y*180/Math.PI,light.z,light.w)
   let basis=table.aerialSourceBasis(host.scene.fog.color.volume.texture);check(basis,'No current basis after explicit diagnostic preparation')
   check(table.isAerialBasisCurrent(basis,basis.totalTexture),'Basis not current')
   const width=256,height=64,n=width*height,queryData=new Float32Array(n*4)
   let seed=12719
   const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   for(let i=0;i<n;i++){
    const x=Math.floor(random()*pathWidth),y=Math.floor(random()*directPathHeight)
    queryData[4*i]=(x+random())/pathWidth;queryData[4*i+1]=(y+random())/directPathHeight;queryData[4*i+2]=x;queryData[4*i+3]=y
   }
   let at=0;for(let layer=0;layer<2;layer++)for(let tile=0;tile<25;tile++)for(const x of [0,96,192])for(const y of [0,72,144]){
    const px=tile%5*193+x,py=(layer*5+Math.floor(tile/5))*145+y
    queryData[4*at]=(px+.5)/pathWidth;queryData[4*at+1]=(py+.5)/directPathHeight;queryData[4*at+2]=px;queryData[4*at+3]=py;at++
   }
   const queries=new T.DataTexture(queryData,width,height,T.RGBAFormat,T.FloatType);queries.needsUpdate=true
   const output=new T.WebGLRenderTarget(width,height,{count:2,type:T.FloatType,depthBuffer:false}),geometry=new T.PlaneGeometry(2,2),s=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
   const filter=new AerialBasisFilter(),mu={value:new T.Vector2()},lights={value:new T.Vector4()}
   const material=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{...filter.uniforms,aerialBasisTerms:{value:basis.texture},aerialBasisMu:mu,aerialBasisLights:lights,queries:{value:queries},reference:{value:null},pixelMode:{value:true}},vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;precision highp int;precision highp sampler2D;
    uniform sampler2D queries,reference;uniform bool pixelMode;layout(location=0)out vec4 actual;layout(location=1)out vec4 expected;
    ${AERIAL_BASIS_SAMPLING_GLSL}
    void main(){vec4 q=texelFetch(queries,ivec2(gl_FragCoord.xy),0);actual=vec4(pixelMode?aerialBasisPixel(ivec2(q.zw)):aerialBasisFiltered(q.xy),1.);expected=vec4(pixelMode?texelFetch(reference,ivec2(q.zw),0).rgb:textureLod(reference,q.xy,0.).rgb,1.);}`})
   const quad=new T.Mesh(geometry,material);s.add(quad);const previous=r.getRenderTarget(),rows=[]
   const probe=(name,meta,reference,pixelMode)=>{
    mu.value.set(meta.sunMu,meta.moonMu);lights.value.set(meta.sunAzimuthRad,meta.moonAzimuthRad,meta.sunScale,meta.moonScale)
    material.uniforms.reference.value=reference;material.uniforms.pixelMode.value=pixelMode
    r.setRenderTarget(output);r.render(s,camera);const actual=new Float32Array(n*4),expected=new Float32Array(n*4)
    r.readRenderTargetPixels(output,0,0,width,height,actual,0,0);r.readRenderTargetPixels(output,0,0,width,height,expected,0,1)
    let maxError=0,maxRatio=0,failed=0,negative=0,nonzero=0
    for(let i=0;i<n;i++){
     const magnitude=Math.max(Math.abs(expected[4*i]),Math.abs(expected[4*i+1]),Math.abs(expected[4*i+2])),tolerance=16*2**-23*magnitude+1e-12
     for(let c=0;c<3;c++){const a=actual[4*i+c],b=expected[4*i+c];check(Number.isFinite(a)&&Number.isFinite(b),'Nonfinite source');const error=Math.abs(a-b);maxError=Math.max(maxError,error);maxRatio=Math.max(maxRatio,error/tolerance);if(error>tolerance)failed++;if(b<0){negative++;check(a<0,'Signed source lost')}if(b!==0)nonzero++}
    }
    rows.push({name,pixelMode,samples:n,components:n*3,maxError,maxRatio,failed,negative,nonzero})
   }
   const initial=basis
   try{
    for(const [name,azimuthDelta,scale] of [['initial',0,1],['turned-and-dimmed',.03,.7],['turned-again',-.05,1.2]]){
     if(azimuthDelta){table.aerialTexture((initial.sunAzimuthRad+azimuthDelta)*180/Math.PI,(initial.moonAzimuthRad-azimuthDelta)*180/Math.PI,initial.sunScale*scale,initial.moonScale*scale);check(!table.isAerialBasisCurrent(basis),'Old illumination epoch accepted')}
     basis=table.aerialSourceBasis(initial.totalTexture);check(basis&&table.isAerialBasisCurrent(basis),'Missing updated basis')
     material.uniforms.aerialBasisTerms.value=basis.texture
     const companion=table.aerialDirectSources();check(companion,'Missing reference companion')
     probe(name,basis,companion.texture,true);probe(name,basis,companion.texture,false)
    }
    const data=new Float32Array(75*294*4);for(let y=0;y<294;y++)for(let x=0;x<75;x++){const i=(y*75+x)*4;data[i]=.02*Math.sin(x*.31+y*.03);data[i+1]=.03*Math.cos(y*.11);data[i+2]=-.01-Math.abs(.02*Math.sin(x*.17));data[i+3]=1}
    const toy=new T.DataTexture(data,75,294,T.RGBAFormat,T.FloatType);toy.minFilter=toy.magFilter=T.LinearFilter;toy.needsUpdate=true
    const reference=new T.WebGLRenderTarget(pathWidth,directPathHeight,{type:T.FloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false}),native=new T.RawShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{uTerms:{value:toy},uSourceMu:{value:new T.Vector2(.3,-.4)},uSunMoon:{value:new T.Vector4(.7,-.9,1,.25)}},vertexShader:material.vertexShader,fragmentShader:AtmosphereTables.COMMON+directPathFragment})
    quad.material=native;r.setRenderTarget(reference);r.render(s,camera);quad.material=material;material.uniforms.aerialBasisTerms.value=toy
    const synthetic={sunMu:.3,moonMu:-.4,sunAzimuthRad:.7,moonAzimuthRad:-.9,sunScale:1,moonScale:.25}
    probe('signed-basis',synthetic,reference.texture,true);probe('signed-basis',synthetic,reference.texture,false)
    toy.dispose();reference.dispose();native.dispose()
    const glError=r.getContext().getError();check(glError===0,'WebGL error '+glError)
    return {before,firstReady:!!first,filterBytes:filter.bytes,rawBytes:75*294*16,companionBytes:pathWidth*directPathHeight*16,rows,glError,allWithinBudget:rows.every(q=>q.failed===0)}
   }finally{r.setRenderTarget(previous);geometry.dispose();material.dispose();output.dispose();queries.dispose();filter.dispose()}
  })
  assert.deepEqual(errors,[]);assert.equal(result.glError,0,'WebGL error');assert.equal(result.allWithinBudget,true,'On-demand source exceeded the existing Float32 budget');rows.push({demo,result,errors});await page.close()
 }
 console.log(JSON.stringify(rows,null,2))
}finally{try{await browser?.close()}finally{rmSync(directory,{recursive:true})}}
