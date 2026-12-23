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
  throughAtEye: number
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
  private last?: {a:number,b:number,range:Range,derivative:Range}
  constructor(private readonly grid: CloudTransmissionGrid, private readonly ray: Point3) {
    this.scale = grid.scaleM ?? CLOUD_FIELD_SCALE_M
    if (!Number.isSafeInteger(grid.size) || grid.size < 2 || grid.values.length !== grid.size * grid.size
      || !(this.scale > 0) || !Number.isFinite(this.scale) || !(grid.projection.z > 0)
      || ![...[grid.eye,grid.mapEye,grid.projection,ray].flatMap(p=>[p.x,p.y,p.z]),grid.throughAtEye].every(Number.isFinite)
      || grid.throughAtEye < 0 || grid.throughAtEye > 1
      || !Array.from(grid.values).every(v => Number.isFinite(v) && v >= 0 && v <= 1)) throw Error("Invalid cloud transmission grid")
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
    let lo = 1, hi = 0, dxLo=Infinity,dxHi=-Infinity,dyLo=Infinity,dyHi=-Infinity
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
    this.last={a,b,range:[Math.max(0,Math.min(...corners)),Math.min(1,Math.max(...corners))],derivative:[first[0]+second[0],first[1]+second[1]]}
    return this.last
  }
}
