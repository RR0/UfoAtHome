import { reference } from './shafts.js'

export function checkNative(r) {
  return check(r, reference, {result:r.shafts.result, dispose(){}})
}

// Compare between nodes, not just at the angular table's own centres.
// Same source physics, independent sampling without either spatial cache.
export function check(r,prepare,api){
  const read=(target,index)=>{
    const {width:w,height:h}=target
    const a=new Float32Array(w*h*4)
    r.renderer.readRenderTargetPixels(target,0,0,w,h,a,undefined,index)
    if(r.renderer.getContext().isContextLost())throw Error('GPU context lost')
    if(!a.every(Number.isFinite))throw Error('non-finite sample')
    return a
  }
  const sample=(a,x,y,k)=>{
    const {width:w,height:h}=api.result
    const u=x*w-.5, v=Math.min(h-1,Math.max(0,y*h-.5))
    const i=Math.floor(u),j=Math.floor(v)
    const row=l=>a[4*(l*w+(i+w)%w)+k]*(1-u+i)+a[4*(l*w+(i+1)%w)+k]*(u-i)
    return row(j)*(1-v+j)+row(Math.min(h-1,j+1))*(v-j)
  }
  const loss=read(api.result,0), prefix=read(api.result,1)
  api.dispose()
  const [width,height]=r.shafts?.volume ? [59,15] : [113,29]
  function evaluate(steps){
    const ref=prepare(r,{width,height,steps,exact:true})
    ref.set('on')
    ref.update()
    const result=[read(ref.result,0),read(ref.result,1)]
    ref.dispose()
    return result
  }
  const steps=r.shafts?.volume ? 48 : 192
  const [ref,p]=evaluate(steps),[denser,p2]=evaluate(2*steps)
  const calc=(fn,expected,base)=>{
    let error=0,norm=0,max=0
    const ratios=[]
    for(let i=0;i<expected.length;i++){
      const delta=fn(i)-expected[i]
      norm+=base[i]**2
      error+=delta**2
      const ratio=Math.abs(delta)/Math.max(base[i],1e-10)
      if(i%4===1) ratios.push(ratio)
      max=Math.max(max,ratio)
    }
    ratios.sort((a,b)=>a-b)
    return {l2:Math.sqrt(error/norm),max,p95Y:ratios[Math.floor(.95*ratios.length)]}
  }
  const f=a=>i=>sample(a,((Math.floor(i/4)%width)+.5)/width,(Math.floor(i/(4*width))+.5)/height,i%4)
  const result={width,height,loss:calc(f(loss),denser,denser),prefix:calc(f(prefix),p2,p2),
    lossOverPrefix:calc(f(loss),denser,p2),referenceChange:calc(i=>ref[i],denser,p2),
    prefixChange:calc(i=>p[i],p2,p2)}
  if(!Number.isFinite(result.loss.l2) || !Number.isFinite(result.lossOverPrefix.l2)) throw Error('Invalid reference')
  return result
}
