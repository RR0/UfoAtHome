import { describe, expect, it } from "vitest"
import { CloudTransmissionBounds, type CloudTransmissionGrid } from "../../src/engine/atmosphere/CloudTransmissionBounds.js"

const grid = (values: number[], overrides: Partial<CloudTransmissionGrid> = {}): CloudTransmissionGrid => ({
  values, size: Math.sqrt(values.length), eye: { x: 0, y: 0, z: 0 }, mapEye: { x: 0, y: 0, z: 0 },
  projection: { x: 0, y: 0, z: 1000 }, throughAtEye: .4, ...overrides
})

describe("cloud transmission enclosures", () => {
  it("retains a constant map exactly below its edge and height fades", () => {
    const field = new CloudTransmissionBounds(grid(Array(25).fill(.25)), { x: 10, y: 3, z: -5 })
    expect(field.bounds(0, 1)).toEqual([.25, .25])
    expect(field.at(.37)).toBe(.25)
  })

  it("shrinks to the actual bilinear value inside a cell, rather than its four full texel values", () => {
    const field = new CloudTransmissionBounds(grid([0, .2, .4, .6, .8, 1, .1, .3, .5]), { x: 20, y: 0, z: 20 })
    const [lo, hi] = field.bounds(.25, .25)
    expect(lo).toBe(field.at(.25)); expect(hi).toBe(lo)
    const width = (a: number, b: number) => { const [lo, hi] = field.bounds(a, b); return hi - lo }
    expect(width(.2, .3)).toBeLessThan(width(.1, .4))
  })

  it("finds a shadow at an internal grid intersection when the endpoints are clear", () => {
    const data = Array(25).fill(1); data[12] = 0
    const field = new CloudTransmissionBounds(grid(data, { eye: { x: -180, y: 0, z: 0 } }), { x: 360, y: 0, z: 0 })
    expect(field.at(0)).toBeGreaterThan(0)
    expect(field.at(1)).toBeGreaterThan(0)
    expect(field.at(.5)).toBe(0)
    expect(field.bounds(0, 1)[0]).toBe(0)
  })

  it("encloses simultaneous grid-edge and cloud-height fading, including a crossed coordinate axis", () => {
    const data = Array.from({ length: 49 }, (_, i) => ((i * 13 + 7) % 29) / 28)
    for (const ray of [{ x: 4000, y: 1200, z: -1600 }, { x: -8000, y: -300, z: 2000 }, { x: .001, y: 1100, z: 0 }]) {
      const field = new CloudTransmissionBounds(grid(data, { eye: { x: -400, y: 20, z: 30 }, projection: { x: .4, y: -.2, z: 700 } }), ray)
      for (const [a, b] of [[0, 1], [.02, .12], [.3, .7], [.8, .95]]) {
        const [lo, hi] = field.bounds(a, b)
        for (let i = 0; i <= 256; i++) {
          const value = field.at(a + (b - a) * i / 256)
          expect(value).toBeGreaterThanOrEqual(lo - 2e-15)
          expect(value).toBeLessThanOrEqual(hi + 2e-15)
        }
      }
    }
  })

  it("returns the source mean beyond the map without scanning its texels", () => {
    const field = new CloudTransmissionBounds(grid(Array(25).fill(0), { eye: { x: 100000, y: 0, z: 0 } }), { x: 1000, y: 0, z: 0 })
    expect(field.bounds(0, 1)).toEqual([.4, .4])
    expect(field.stats.interpolations).toBe(0)
  })

  it("bounds bilinear and fade derivatives against independently differentiated cases",()=>{
    const data=Array.from({length:9},(_,i)=>.1+.1*(i%3)+.2*Math.floor(i/3))
    const field=new CloudTransmissionBounds(grid(data),{x:20,y:0,z:10})
    const t=.4,expected=.1*20/(450*Math.sqrt(1+12/450*20*t))+.2*10/(450*Math.sqrt(1+12/450*10*t))
    const derivative=field.derivativeBounds(t,t)
    expect(derivative[0]).toBeCloseTo(expected,14);expect(derivative[1]).toBeCloseTo(expected,14)
    const vertical=new CloudTransmissionBounds(grid(Array(9).fill(.25)),{x:0,y:1200,z:0})
    const fade=vertical.derivativeBounds(.75,.75)
    expect(fade[0]).toBeCloseTo(1.6,12);expect(fade[1]).toBeCloseTo(1.6,12)
  })

  it("encloses derivatives across grid-cell, fade and coordinate-axis transitions",()=>{
    const field=new CloudTransmissionBounds(grid(Array.from({length:49},(_,i)=>((i*13+7)%29)/28),
      {eye:{x:-400,y:20,z:30},projection:{x:.4,y:-.2,z:700}}),{x:4000,y:1200,z:-1600})
    for(const [a,b] of [[0,1],[.02,.12],[.3,.7],[.8,.95]]){
      const [lo,hi]=field.derivativeBounds(a,b)
      for(let i=1;i<128;i++){
        const t=a+(b-a)*i/128,epsilon=(b-a)*1e-7
        const d=(field.at(t+epsilon)-field.at(t-epsilon))/(2*epsilon)
        expect(d).toBeGreaterThanOrEqual(lo-1e-7);expect(d).toBeLessThanOrEqual(hi+1e-7)
      }
    }
  })

  it("keeps cached bounds tied to its immutable field and camera snapshot",()=>{
    const data=Array(9).fill(.25),g=grid(data),ray={x:20,y:0,z:0}
    const field=new CloudTransmissionBounds(g,ray),before=field.bounds(0,1)
    data.fill(1);g.eye.x=100000;ray.x=-100000
    expect(field.bounds(0,1)).toEqual(before)
    expect(field.bounds(.1,.9)).toEqual(before)
    expect(field.at(.5)).toBe(.25)
  })

  it("rejects malformed fields and invalid intervals", () => {
    expect(() => new CloudTransmissionBounds(grid([1, 1, 1]), { x: 1, y: 0, z: 0 })).toThrow("grid")
    const field = new CloudTransmissionBounds(grid([0, 0, 0, 0]), { x: 1, y: 0, z: 0 })
    expect(() => field.bounds(.8, .2)).toThrow("interval")
  })
})

it("bounds derivative variation using shared curvature and seam jumps",()=>{
  const data=Array.from({length:49},(_,i)=>((i*13+7)%29)/28)
  for(const ray of [{x:4000,y:1200,z:-1600},{x:-8000,y:-300,z:2000},{x:1600,y:0,z:1600},{x:0,y:1200,z:0}]){
    const field=new CloudTransmissionBounds(grid(data,{eye:{x:-400,y:20,z:30},projection:{x:.4,y:-.2,z:700}}),ray)
    const metadata=field.regularityBounds(0,1)
    for(const [a,b] of [[0,1],[.02,.12],[.3,.7],[.8,.95]]){
      const bound=field.derivativeVariationBound(a,b,metadata)
      let previous=0,variation=0
      for(let i=0;i<2048;i++){
        const t=a+(b-a)*(i+.5)/2048,d=field.derivativeBounds(t,t),slope=(d[0]+d[1])/2
        if(i)variation+=Math.abs(slope-previous)
        previous=slope
      }
      expect(variation).toBeLessThanOrEqual(bound+1e-8)
    }
  }
})

it("shrinks local derivative variation without shrinking the shared metadata domain",()=>{
  const ray={x:100,y:0,z:80},field=new CloudTransmissionBounds(grid(Array.from({length:49},(_,i)=>((i*13+7)%29)/28)),ray)
  const metadata=field.regularityBounds(0,1,{x:80,y:0,z:60},{x:120,y:0,z:100})
  const wide=field.derivativeVariationBound(.321,.322,metadata),fine=field.derivativeVariationBound(.321,.3211,metadata)
  expect(fine).toBeLessThan(wide*.101)
  expect(()=>field.derivativeVariationBound(0,1,{...metadata,from:.2})).toThrow("regularity")
  expect(()=>field.derivativeVariationBound(0,1,{...metadata,upper:{x:99,y:0,z:100}})).toThrow("regularity")
})

it("retains the normal-gradient jump at a bilinear seam in an arbitrarily short interval",()=>{
  const field=new CloudTransmissionBounds(grid([0,1,0,0,1,0,0,1,0],{eye:{x:-180,y:0,z:0}}),{x:360,y:0,z:0})
  const a=.5-1e-6,b=.5+1e-6
  const left=field.derivativeBounds(a,a)[0],right=field.derivativeBounds(b,b)[0]
  expect(Math.abs(right-left)).toBeGreaterThan(1.59)
  expect(field.derivativeVariationBound(a,b,field.globalRegularityBounds())).toBeGreaterThanOrEqual(Math.abs(right-left))
})

it("retains a fade derivative jump where height overtakes the warped map edge",()=>{
  const field=new CloudTransmissionBounds(grid(Array(9).fill(.25),{eye:{x:1800,y:800,z:0}}),{x:-576,y:200,z:0})
  const crossing=1152/(1098+Math.sqrt(1098**2+4*54*576)),a=crossing-1e-6,b=crossing+1e-6
  const left=field.derivativeBounds(a,a)[0],right=field.derivativeBounds(b,b)[0]
  expect(Math.abs(right-left)).toBeGreaterThan(.4)
  expect(field.derivativeVariationBound(a,b,field.globalRegularityBounds())).toBeGreaterThanOrEqual(Math.abs(right-left))
})
it("allows negative values only in an explicitly signed difference domain",()=>{
 const g=grid(Array(9).fill(-.2),{throughAtEye:-.1})
 expect(()=>new CloudTransmissionBounds(g,{x:10,y:0,z:0})).toThrow("grid")
 const domain:[number,number]=[-1,1],field=new CloudTransmissionBounds({...g,domain},{x:10,y:0,z:0})
 domain[0]=0
 expect(field.bounds(0,1)).toEqual([-.2,-.2])
 expect(field.derivativeBounds(0,1)).toEqual([0,0])
})
