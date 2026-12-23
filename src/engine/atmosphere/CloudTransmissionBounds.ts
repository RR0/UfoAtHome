import { CLOUD_FIELD_SCALE_M } from "./CloudField.js"

interface Point3 { x: number, y: number, z: number }
export interface CloudTransmissionGrid {
  /** Immutable row-major snapshot of the resolved, bilinearly filtered ground field. */
  values: ArrayLike<number>
  size: number
  scaleM?: number
  eye: Point3
  mapEye: Point3
  projection: Point3
  /** [-1,1] for a signed difference field; ordinary transmission stays [0,1]. */
  domain?:readonly[number,number]
  throughAtEye: number
}

export interface CloudRegularityBounds {
  from:number;to:number;lower:Point3;upper:Point3
  gradient:readonly[number,number];mixed:number;jump:readonly[number,number];raw:readonly[number,number]
}

type Range = readonly [number, number]
const product = (a: Range, b: Range): Range => {
  const v = [a[0]*b[0], a[0]*b[1], a[1]*b[0], a[1]*b[1]]
  return [Math.min(...v), Math.max(...v)]
}
const smoothstepDerivative = (x: number) => { const t=Math.max(0,Math.min(1,(x-.85)/.15)); return 6*t*(1-t)/.15 }
const smoothstep = (x: number) => { const t = Math.max(0, Math.min(1, (x - .85) / .15)); return t * t * (3 - 2 * t) }
const minAbs = (a: number, b: number) => a * b <= 0 ? 0 : Math.min(Math.abs(a), Math.abs(b))

/** Enclose the existing CloudShadows ground-map model along any interval of one ray.
 * Each warped coordinate is monotone: its endpoint rectangle contains the ray.
 * Bilinear extrema on that rectangle occur at its boundary or internal grid intersections.
 * Bounds of the edge/height fade are combined by interval arithmetic.
 * This CPU reference bounds the supplied field's mathematical interpolation, not GPU roundoff,
 * unresolved cloud structure, or the ground-map approximation inside/above clouds.
 */
export class CloudTransmissionBounds {
  readonly stats = { queries: 0, interpolations: 0 }
  private readonly scale: number
  private readonly domain:readonly[number,number]
  private last?: {a:number,b:number,range:Range,derivative:Range}
  constructor(private readonly grid: CloudTransmissionGrid, private readonly ray: Point3) {
    this.scale = grid.scaleM ?? CLOUD_FIELD_SCALE_M
    this.domain=[...(grid.domain??[0,1])] as [number,number]
    if (!Number.isSafeInteger(grid.size) || grid.size < 2 || grid.values.length !== grid.size * grid.size
      || !(this.scale > 0) || !Number.isFinite(this.scale) || !(grid.projection.z > 0)
      || ![...[grid.eye,grid.mapEye,grid.projection,ray].flatMap(p=>[p.x,p.y,p.z]),grid.throughAtEye].every(Number.isFinite)
      || this.domain.length!==2||!this.domain.every(Number.isFinite)||this.domain[0]>=this.domain[1]
      || grid.throughAtEye < this.domain[0] || grid.throughAtEye > this.domain[1]
      || !Array.from(grid.values).every(v => Number.isFinite(v) && v >= this.domain[0] && v <= this.domain[1])) throw Error("Invalid cloud transmission grid")
    // Memoized enclosures describe this snapshot, not mutable camera/array objects owned by the caller.
    this.grid={...grid,values:Float64Array.from(grid.values),eye:{...grid.eye},mapEye:{...grid.mapEye},projection:{...grid.projection}}
    this.ray={...ray}
  }
  private coordinates(t: number): [number, number, number] {
    const { eye, mapEye, projection } = this.grid
    const y = eye.y - mapEye.y + this.ray.y * t
    const x = eye.x - mapEye.x + this.ray.x * t - y * projection.x
    const z = eye.z - mapEye.z + this.ray.z * t - y * projection.y
    // Rationalized sqrt keeps near-origin coordinates accurate in this double-precision reference.
    const warp = (v: number) => {
      const a = 12 / this.scale * Math.abs(v)
      return Math.sign(v) * a / (6 * (Math.sqrt(1 + a) + 1))
    }
    const result: [number, number, number] = [warp(x), warp(z), y / projection.z]
    if (!result.every(Number.isFinite)) throw Error("Cloud coordinates exceed the numerical domain")
    return result
  }
  private atGrid(x: number, y: number): number {
    this.stats.interpolations++
    const n = this.grid.size, values = this.grid.values
    x = Math.max(0, Math.min(n - 1, x)); y = Math.max(0, Math.min(n - 1, y))
    const a = Math.floor(x), b = Math.floor(y), c = Math.min(n - 1, a + 1), d = Math.min(n - 1, b + 1)
    const u = x - a, v = y - b
    return (values[b * n + a] * (1 - u) + values[b * n + c] * u) * (1 - v)
      + (values[d * n + a] * (1 - u) + values[d * n + c] * u) * v
  }
  at(t: number): number {
    const [x, y, h] = this.coordinates(t), half = (this.grid.size - 1) / 2
    const value = this.atGrid(half * (1 + x), half * (1 + y)), fade = smoothstep(Math.max(Math.abs(x), Math.abs(y), h))
    return value * (1 - fade) + this.grid.throughAtEye * fade
  }
  bounds(a:number,b:number):Range { return this.enclose(a,b).range }
  /** Derivative with respect to the physical ray fraction, valid almost everywhere.
   * Bilinear grid and fade boundaries remain Lipschitz; no derivative continuity is assumed. */
  derivativeBounds(a:number,b:number):Range { return this.enclose(a,b).derivative }
  /** Full-cell regularity metadata, shareable across a box of rays and a coarse
   * interval. Bounds include both normal-gradient jumps at every cell boundary. */
  regularityBounds(a:number,b:number,lower:Point3=this.ray,upper:Point3=this.ray,entireGrid=false):CloudRegularityBounds{
    if(!(a>=0&&a<=b&&b<=1)||![lower,upper].every(p=>[p.x,p.y,p.z].every(Number.isFinite))
      ||lower.x>upper.x||lower.y>upper.y||lower.z>upper.z)throw Error("Invalid regularity domain")
    const {eye,mapEye,projection}=this.grid,n=this.grid.size,half=(n-1)/2
    const y=eye.y-mapEye.y
    const speed=(i:"x"|"z",p:number):Range=>{
      const u=lower.y*p,v=upper.y*p
      return [lower[i]-Math.max(u,v),upper[i]-Math.min(u,v)]
    }
    const warp=(v:number)=>{const u=12/this.scale*Math.abs(v);return Math.sign(v)*u/(6*(Math.sqrt(1+u)+1))}
    const axis=(i:"x"|"z",p:number)=>{
      const s=speed(i,p),base=eye[i]-mapEye[i]-y*p
      const error=128*Number.EPSILON*(1+Math.abs(eye[i])+Math.abs(mapEye[i])+(Math.abs(eye.y)+Math.abs(mapEye.y))*Math.abs(p)
        +Math.max(Math.abs(lower[i]),Math.abs(upper[i]))+Math.max(Math.abs(lower.y),Math.abs(upper.y))*Math.abs(p))
      const lo=half*(1+warp(base+Math.min(s[0]*a,s[0]*b)-error)),hi=half*(1+warp(base+Math.max(s[1]*a,s[1]*b)+error))
      if(!Number.isFinite(lo)||!Number.isFinite(hi))throw Error("Regularity coordinates exceed the numerical domain")
      const pad=64*Number.EPSILON*(1+Math.max(Math.abs(lo),Math.abs(hi)))
      return [Math.min(n-2,Math.max(0,Math.ceil(lo-pad)-1)),Math.min(n-2,Math.max(0,Math.floor(hi+pad)))]
    }
    const x=entireGrid?[0,n-2]:axis("x",projection.x),z=entireGrid?[0,n-2]:axis("z",projection.y)
    let gx=0,gz=0,mixed=0,jx=0,jz=0,lo=this.domain[1],hi=this.domain[0]
    const value=(i:number,j:number)=>this.grid.values[Math.max(0,Math.min(n-1,j))*n+Math.max(0,Math.min(n-1,i))]
    for(let j=z[0];j<=z[1];j++)for(let i=x[0];i<=x[1];i++){
      const a=value(i,j),b=value(i+1,j),c=value(i,j+1),d=value(i+1,j+1)
      lo=Math.min(lo,a,b,c,d);hi=Math.max(hi,a,b,c,d)
      gx=Math.max(gx,Math.abs(b-a),Math.abs(d-c));gz=Math.max(gz,Math.abs(c-a),Math.abs(d-b))
      mixed=Math.max(mixed,Math.abs(d-b-c+a))
      for(const row of [j,j+1])for(const col of [i,i+1]){
        jx=Math.max(jx,Math.abs(value(col+1,row)-2*value(col,row)+value(col-1,row)))
        jz=Math.max(jz,Math.abs(value(col,row+1)-2*value(col,row)+value(col,row-1)))
      }
    }
    return {from:a,to:b,lower:{...lower},upper:{...upper},gradient:[gx,gz],mixed,jump:[jx,jz],raw:[lo,hi]}
  }
  /** One source-grid bound usable by every finite ray, without a per-camera atlas. */
  globalRegularityBounds():CloudRegularityBounds{
    const v=Number.MAX_VALUE
    return this.regularityBounds(0,1,{x:-v,y:-v,z:-v},{x:v,y:v,z:v},true)
  }
  /** Upper bound on total variation of T' on [a,b]. Within each bilinear cell,
   * |R''| <= Gx|X''|+Gz|Z''|+2D|X'Z'|. Grid seams add only the normal gradient
   * jump times coordinate speed. For the fade, pairs of max candidates have at
   * most 2+4+4 isolated intersections (inverse warp is quadratic in height).
   * Identical candidates have no derivative jump; counting ten switches is safe.
   * Consequently range(T') <= variation(T'), even through grid/fade kinks.
   * This is a real-arithmetic model bound, not a floating-point certificate. */
  derivativeVariationBound(a:number,b:number,metadata=this.regularityBounds(a,b)):number{
    const m=metadata
    if(!(a>=m.from&&a<=b&&b<=m.to&&m.from>=0&&m.to<=1)
      ||![...m.gradient,m.mixed,...m.jump].every(v=>Number.isFinite(v)&&v>=0)||!m.raw.every(Number.isFinite)
      ||m.raw[0]>m.raw[1]||m.raw[0]<this.domain[0]||m.raw[1]>this.domain[1]
      ||!["x","y","z"].every(i=>this.ray[i as keyof Point3]>=m.lower[i as keyof Point3]&&this.ray[i as keyof Point3]<=m.upper[i as keyof Point3]))throw Error("Invalid shared regularity enclosure")
    const p=this.coordinates(a),q=this.coordinates(b),half=(this.grid.size-1)/2
    const ranges=[0,1,2].map(i=>[Math.min(p[i],q[i]),Math.max(p[i],q[i])] as const)
    const absolute=(r:Range):Range=>[minAbs(r[0],r[1]),Math.max(Math.abs(r[0]),Math.abs(r[1]))]
    const absx=absolute(ranges[0]),absz=absolute(ranges[1]),height=ranges[2]
    const low=Math.max(absx[0],absz[0],height[0]),high=Math.max(absx[1],absz[1],height[1])
    const fadeLo=smoothstep(low),fadeHi=smoothstep(high)
    if(fadeLo===1)return 0
    const sx=this.ray.x-this.ray.y*this.grid.projection.x,sz=this.ray.z-this.ray.y*this.grid.projection.y
    const speed=(s:number,r:Range)=>Math.abs(s)/(this.scale*(1+6*r[0]))
    const curve=(s:number,r:Range)=>6*(s/this.scale)**2/(1+6*r[0])**3
    const px=speed(sx,absx),pz=speed(sz,absz),kx=curve(sx,absx),kz=curve(sz,absz)
    const x1=half*px,z1=half*pz,x2=half*kx,z2=half*kz
    const raw1=m.gradient[0]*x1+m.gradient[1]*z1
    const raw2=m.gradient[0]*x2+m.gradient[1]*z2+2*m.mixed*x1*z1
    const crossings=(r:Range,s:number)=>{
      if(s===0)return 0
      const lo=half*(1+r[0]),hi=half*(1+r[1]),pad=64*Number.EPSILON*(1+Math.max(Math.abs(lo),Math.abs(hi)))
      return Math.max(0,Math.min(this.grid.size-1,Math.floor(hi+pad))-Math.max(0,Math.ceil(lo-pad))+1)
    }
    const gridJumps=m.jump[0]*x1*crossings(ranges[0],sx)+m.jump[1]*z1*crossings(ranges[1],sz)
    if(fadeHi===0)return (b-a)*raw2+gridJumps
    const absSlope=(s:number,r:Range,ab:Range):Range=>{
      const v:Range=[Math.min(s/(this.scale*(1+6*ab[1])),s/(this.scale*(1+6*ab[0]))),Math.max(s/(this.scale*(1+6*ab[1])),s/(this.scale*(1+6*ab[0])))]
      return product(r[0]>=0?[1,1]:r[1]<=0?[-1,-1]:[-1,1],v)
    }
    const candidates=[{range:absx,slope:absSlope(sx,ranges[0],absx),curve:kx},{range:absz,slope:absSlope(sz,ranges[1],absz),curve:kz},
      {range:height,slope:[this.ray.y/this.grid.projection.z,this.ray.y/this.grid.projection.z] as Range,curve:0}].filter(c=>c.range[1]>=low)
    const dLo=Math.min(...candidates.map(c=>c.slope[0])),dHi=Math.max(...candidates.map(c=>c.slope[1]))
    const d1=Math.max(Math.abs(dLo),Math.abs(dHi)),d2=Math.max(...candidates.map(c=>c.curve))
    const fa=smoothstepDerivative(low),fb=smoothstepDerivative(high),f1=low<=.925&&high>=.925?10:Math.max(fa,fb)
    const f2=6/(.15*.15),delta=Math.max(Math.abs(this.grid.throughAtEye-m.raw[0]),Math.abs(this.grid.throughAtEye-m.raw[1]))
    const smooth=(1-fadeLo)*raw2+2*raw1*f1*d1+delta*(f2*d1*d1+f1*d2)
    const maxJumps=candidates.length<2?0:10*delta*f1*(dHi-dLo)
    return (b-a)*smooth+(1-fadeLo)*gridJumps+maxJumps
  }
  private gradientBounds(x:number,y:number):{x:Range,y:Range}{
    const n=this.grid.size,data=this.grid.values
    const adjacent=(v:number)=>{
      const k=Math.floor(v),cells=[Math.min(n-2,k)]
      if(v===k&&k>0)cells.push(k-1)
      return cells
    }
    let xlo=Infinity,xhi=-Infinity,ylo=Infinity,yhi=-Infinity
    for(const i of adjacent(x))for(const j of adjacent(y)){
      const u=x-i,v=y-j
      const a=data[j*n+i],b=data[j*n+i+1],c=data[(j+1)*n+i],d=data[(j+1)*n+i+1]
      const dx=(b-a)*(1-v)+(d-c)*v,dy=(c-a)*(1-u)+(d-b)*u
      xlo=Math.min(xlo,dx);xhi=Math.max(xhi,dx);ylo=Math.min(ylo,dy);yhi=Math.max(yhi,dy)
    }
    return {x:[xlo,xhi],y:[ylo,yhi]}
  }
  private enclose(a:number,b:number):{range:Range,derivative:Range}{
    if(this.last?.a===a&&this.last.b===b)return this.last
    this.stats.queries++
    if (!(a >= 0 && a <= b && b <= 1)) throw Error("Invalid ray interval")
    const p = this.coordinates(a), q = this.coordinates(b), half = (this.grid.size - 1) / 2
    const fadeLo = smoothstep(Math.max(minAbs(p[0], q[0]), minAbs(p[1], q[1]), Math.min(p[2], q[2])))
    const fadeHi = smoothstep(Math.max(Math.abs(p[0]), Math.abs(q[0]), Math.abs(p[1]), Math.abs(q[1]), p[2], q[2]))
    const mean = this.grid.throughAtEye
    if (fadeLo === 1) {this.last={a,b,range:[mean,mean],derivative:[0,0]};return this.last}
    const partition = (x: number, y: number) => {
      const lo = Math.max(0, Math.min(2 * half, half * (1 + Math.min(x, y))))
      const hi = Math.max(0, Math.min(2 * half, half * (1 + Math.max(x, y))))
      const points = [lo]
      for (let k = Math.floor(lo) + 1; k < hi; k++) points.push(k)
      if (hi !== lo) points.push(hi)
      return points
    }
    let lo = this.domain[1], hi = this.domain[0], dxLo=Infinity,dxHi=-Infinity,dyLo=Infinity,dyHi=-Infinity
    for (const x of partition(p[0], q[0])) for (const y of partition(p[1], q[1])) {
      const value = this.atGrid(x, y)
      lo = Math.min(lo, value); hi = Math.max(hi, value)
      const gradient=this.gradientBounds(x,y)
      dxLo=Math.min(dxLo,gradient.x[0]);dxHi=Math.max(dxHi,gradient.x[1])
      dyLo=Math.min(dyLo,gradient.y[0]);dyHi=Math.max(dyHi,gradient.y[1])
    }
    const corners = [lo * (1 - fadeLo) + mean * fadeLo, lo * (1 - fadeHi) + mean * fadeHi,
      hi * (1 - fadeLo) + mean * fadeLo, hi * (1 - fadeHi) + mean * fadeHi]
    // Texture clamping also admits zero coordinate derivatives outside the boundary.
    if(Math.min(p[0],q[0])<=-1||Math.max(p[0],q[0])>=1){dxLo=Math.min(0,dxLo);dxHi=Math.max(0,dxHi)}
    if(Math.min(p[1],q[1])<=-1||Math.max(p[1],q[1])>=1){dyLo=Math.min(0,dyLo);dyHi=Math.max(0,dyHi)}
    const warpDerivative=(index:number,speed:number):Range=>{
      const x=speed/(this.scale*(1+6*minAbs(p[index],q[index])))
      const y=speed/(this.scale*(1+6*Math.max(Math.abs(p[index]),Math.abs(q[index]))))
      return [Math.min(x,y),Math.max(x,y)]
    }
    const qx=warpDerivative(0,this.ray.x-this.ray.y*this.grid.projection.x)
    const qy=warpDerivative(1,this.ray.z-this.ray.y*this.grid.projection.y)
    const dx=product([dxLo*half,dxHi*half],qx),dy=product([dyLo*half,dyHi*half],qy)
    const rawDerivative:Range=[dx[0]+dy[0],dx[1]+dy[1]]
    const sign=(i:number):Range=>p[i]>=0&&q[i]>=0?[1,1]:p[i]<=0&&q[i]<=0?[-1,-1]:[-1,1]
    const candidates=[
      {lo:minAbs(p[0],q[0]),hi:Math.max(Math.abs(p[0]),Math.abs(q[0])),derivative:product(sign(0),qx)},
      {lo:minAbs(p[1],q[1]),hi:Math.max(Math.abs(p[1]),Math.abs(q[1])),derivative:product(sign(1),qy)},
      {lo:Math.min(p[2],q[2]),hi:Math.max(p[2],q[2]),derivative:[this.ray.y/this.grid.projection.z,this.ray.y/this.grid.projection.z] as Range}
    ]
    const lower=Math.max(...candidates.map(c=>c.lo)),upper=Math.max(...candidates.map(c=>c.hi))
    const possible=candidates.filter(c=>c.hi>=lower)
    const slope:Range=[Math.min(...possible.map(c=>c.derivative[0])),Math.max(...possible.map(c=>c.derivative[1]))]
    const fa=smoothstepDerivative(lower),fb=smoothstepDerivative(upper)
    const fadeSlope=product([Math.min(fa,fb),lower<=.925&&upper>=.925?10:Math.max(fa,fb)],slope)
    const first=product([1-fadeHi,1-fadeLo],rawDerivative),second=product(fadeSlope,[mean-hi,mean-lo])
    this.last={a,b,range:[Math.max(this.domain[0],Math.min(...corners)),Math.min(this.domain[1],Math.max(...corners))],derivative:[first[0]+second[0],first[1]+second[1]]}
    return this.last
  }
}
