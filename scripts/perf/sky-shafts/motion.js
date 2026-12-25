// Fixed 60 Hz simulation steps, driven by RAF. The clock describes
// submission intervals only. Actual presentation is outside WebGL.
export async function motion(r,api,measure,capture,frames){
  const renderer=r.renderer, g=renderer.getContext(), ext=g.getExtension('EXT_disjoint_timer_query_webgl2')
  const rotation=r.camera.quaternion.clone(), offset=r.cloudOffsetM.clone(), layers=r.cloudLayerOffsetsM
  const age=r.cloudAgeS, shift=p=>({x:p.x+distance,z:p.z})
  let distance=0
  function pose(i){
    distance=i*4/60
    const shifted=Object.fromEntries(Object.entries(layers).map(([k,p])=>[k,shift(p)]))
    r.setCloudOffset(shift(offset),shifted,age+i/60)
    r.camera.quaternion.copy(rotation)
    r.camera.rotateY(Math.sin(i*.045)*.15)
    r.setAstronomy(r.lastAstronomy)
  }
  const batches=[]
  for(let pair=0;pair<4;pair++)for(const mode of (pair%2?['on','off']:['off','on'])){
    pose(0)
    api.set(mode)
    await measure(()=>{api.update(true);r.renderOnce()})
    const start=api.updates, before=api.reused, samples=[]
    for(let i=1;i<=frames;i++){
      await new Promise(requestAnimationFrame)
      pose(i)
      const q=g.createQuery()
      g.beginQuery(ext.TIME_ELAPSED_EXT,q)
      const at=performance.now()
      api.update(false,true)
      r.renderOnce()
      samples.push({at,cpu:performance.now()-at,q})
      g.endQuery(ext.TIME_ELAPSED_EXT)
    }
    g.flush()
    for(const s of samples){
      while(!g.getQueryParameter(s.q,g.QUERY_RESULT_AVAILABLE)){
        if(g.isContextLost()||performance.now()-s.at>30000)throw Error('GPU timeout')
        await new Promise(resolve=>setTimeout(resolve,5))
      }
      s.gpu=g.getQueryParameter(s.q,g.QUERY_RESULT)/1e6
      g.deleteQuery(s.q)
      delete s.q
    }
    if(g.getParameter(ext.GPU_DISJOINT_EXT))throw Error('Disjoint')
    batches.push({pair,mode,updates:api.updates-start,reused:api.reused-before,samples})
  }
  api.set('on')
  pose(0)
  api.update(true)
  const errors=[]
  for(let i=1;i<=frames;i++){
    pose(i)
    api.update(false,true)
    if(i%14===0){
      const read=()=>{
        const t=api.result
        const a=new Float32Array(t.width*t.height*4)
        renderer.readRenderTargetPixels(t,0,0,t.width,t.height,a,undefined,0)
        return a
      }
      const cached=read(), hdr=capture()
      api.update(true)
      const full=read(), exact=capture()
      const delta=(a,b,decode=x=>x)=>{
        let d=0,n=0,max=0
        for(let i=0;i<a.length;i++){
          const x=decode(a[i]),y=decode(b[i])
          d+=(x-y)**2
          n+=y*y
          max=Math.max(max,Math.abs(x-y))
        }
        return {relative:Math.sqrt(d/n),max}
      }
      const half=x=>{
        const e=(x>>10)&31,m=x&1023
        return (x&32768?-1:1)*(e===0?m*2**-24:(1+m/1024)*2**(e-15))
      }
      errors.push({i,loss:delta(cached,full),hdr:delta(hdr,exact,half)})
    }
  }
  pose(0)
  r.setCloudOffset(offset,layers,age)
  api.update(true)
  return {frames,batches,errors}
}
