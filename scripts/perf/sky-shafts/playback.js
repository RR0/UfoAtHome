// Alternate the player from the same timeline position in one page.
// Preserve individual draws, including the first after a seek.
export async function playback(host,r,prepare,count){
  const ufo=host.ufoElement, start=ufo.currentTime
  const gl=r.renderer.getContext(), ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const original=r.renderOnce, batches=[]
  for(let pair=0;pair<count;pair++)for(const enabled of (pair%2?[true,false]:[false,true])){
    ufo.currentTime=start
    original.call(r)
    const api=enabled?prepare(r):undefined
    if(enabled&&!api) throw Error('Unavailable at seek')
    api?.set('on')
    api?.update(true)
    original.call(r)
    const samples=[]
    let nested=false
    r.renderOnce=function(...args){
      if(nested)return original.apply(this,args)
      nested=true
      const q=samples.length%3===0 && !gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY) ? gl.createQuery() : null
      if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
      const at=performance.now(), previous=api?.updates
      try{
        api?.update(false,true)
        return original.apply(this,args)
      }finally{
        const cpu=performance.now()-at
        if(q)gl.endQuery(ext.TIME_ELAPSED_EXT)
        samples.push({at,cpu,q,refresh:api?.updates!==previous})
        nested=false
      }
    }
    try{
      r.resume()
      ufo.play()
      await new Promise(resolve=>setTimeout(resolve,1100))
      ufo.pause()
    }finally{
      r.suspend()
      r.renderOnce=original
      api?.dispose()
    }
    original.call(r)
    gl.flush()
    const deadline=performance.now()+3000
    for(const s of samples){
      if(!s.q){delete s.q;continue}
      while(!gl.getQueryParameter(s.q,gl.QUERY_RESULT_AVAILABLE)){
        if(gl.isContextLost())throw Error('Context lost')
        if(performance.now()>deadline){s.invalid=true;break}
        await new Promise(resolve=>setTimeout(resolve,5))
      }
      if(!s.invalid)s.gpu=gl.getQueryParameter(s.q,gl.QUERY_RESULT)/1e6
      gl.deleteQuery(s.q)
      delete s.q
    }
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)) throw Error('Disjoint')
    batches.push({pair,mode:enabled?'on':'off',start,end:ufo.currentTime,
      updates:api?.updates,reused:api?.reused,maps:api?.maps,samples})
    if(enabled && api.updates+api.reused!==samples.length+1)throw Error('Candidate dropped out')
  }
  return batches
}
