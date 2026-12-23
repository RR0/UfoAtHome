import { describe, expect, it } from "vitest"
import { boundedScattering, meanDensity, type ScatteringPath } from "../../src/engine/atmosphere/BoundedScattering.js"
import type { Rgb } from "../../src/engine/atmosphere/AerialPerspective.js"

const path = (overrides: Partial<ScatteringPath> = {}): ScatteringPath => ({
  lengthM: 8000, riseM: 0, eyeHeightM: 0, atlasAltitudeM: 120,
  airPerM: [1e-4, 1e-4, 1e-4], hazePerM: [0, 0, 0],
  sourceNodes: [[.7, 1.3, 2], [.7, 1.3, 2]], throughAtEye: .4,
  transmissionBounds: () => [.2, .2], ...overrides
})
const accuracy = { absolute: [1e-9, 1e-9, 1e-9] as Rgb, relative: .002, maxIntervals: 4096 }
const enclosed = (actual: Rgb, result: ReturnType<typeof boundedScattering>, roundoff = 1e-12) => {
  expect(result.converged).toBe(true)
  for (let c = 0; c < 3; c++) {
    expect(Math.abs(actual[c] - result.value[c])).toBeLessThanOrEqual(result.errorBound[c] + roundoff)
    expect(result.errorBound[c]).toBeLessThanOrEqual(result.tolerance[c])
  }
}

describe("bounded direct cloud correction", () => {
  it("integrates uniform cloud transmission exactly, even across a source maximum and gamut clamp", () => {
    const p = path({ sourceNodes: [[.7, -1, 1], [4, 2, .1], [-.3, 3, 2], [1, .2, .4]],
      lengthM: 65536, riseM: -20, eyeHeightM: 50 })
    const result = boundedScattering(p, accuracy)
    const tau = p.lengthM * p.airPerM[0] * meanDensity(50, -20, 8000)
    enclosed([1, .2, .4].map(v => -.2 * v * -Math.expm1(-tau)) as Rgb, result)
    expect(result.errorBound).toEqual([0, 0, 0])
    expect(result.intervals).toBe(3)
  })

  it("encloses an independently integrated exponential path with linearly varying transmission", () => {
    const a = .1, b = .7, p = path({ transmissionBounds: (lo, hi) => [a + b * lo, a + b * hi] })
    const k = .8, loss = -Math.expm1(-k), firstMoment = (loss - k * Math.exp(-k)) / k
    const expected = [.7, 1.3, 2].map(v => v * ((a - p.throughAtEye) * loss + b * firstMoment)) as Rgb
    const result = boundedScattering(p, accuracy)
    enclosed(expected, result)
    expect(result.intervals).toBeGreaterThan(1)
    const tighter=boundedScattering({...p,transmissionAt:t=>a+b*t,transmissionDerivativeBounds:()=>[b,b]},accuracy)
    enclosed(expected,tighter)
    expect(tighter.intervals).toBeLessThan(result.intervals)
  })

  it("finds a thin shadow between uniform quadrature samples", () => {
    const lo = .391, hi = .394
    const p = path({ throughAtEye: 1, transmissionBounds: (a, b) => b < lo || a > hi ? [1, 1] : a >= lo && b <= hi ? [0, 0] : [0, 1] })
    const result = boundedScattering(p, { ...accuracy, relative: 1e-7 })
    const expected = [.7, 1.3, 2].map(v => -v * (Math.exp(-.8 * lo) - Math.exp(-.8 * hi))) as Rgb
    enclosed(expected, result)
    expect(result.intervals).toBeLessThan(80)
    // All 32 midpoint samples miss the shadow; agreement of coarse estimates is insufficient.
    expect(Array.from({ length: 32 }, (_, i) => (i + .5) / 32).some(t => t > lo && t < hi)).toBe(false)
    expect(result.value.every(v => v < 0)).toBe(true)
  })

  it("bounds decreasing cumulative RGB contributions instead of assuming they are monotone", () => {
    const nodes: Rgb[] = [[1, -.2, .7], [.01, 2, .1], [2, .1, -.5], [.2, .8, 1]]
    const p = path({ lengthM: 65536, sourceNodes: nodes, transmissionBounds: (a, b) => [.1 + .6 * a, .1 + .6 * b],transmissionAt:t=>.1+.6*t,transmissionDerivativeBounds:()=>[.6,.6] })
    const result = boundedScattering(p, accuracy)
    // Integration by parts: I = (T(1)-Teye) C(1) - integral C(t) T'(t) dt.
    // Dense Simpson integration avoids the adaptive rule and its variation bound.
    const reference = (steps: number): Rgb => {
      const sum: Rgb = [0, 0, 0], k = p.lengthM * p.airPerM[0]
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, q = Math.sqrt(t), u = 3 * q / (q + Math.sqrt(1 - t))
        const index = Math.min(2, Math.floor(u)), blend = u - index
        const weight = i === 0 || i === steps ? 1 : i % 2 ? 4 : 2
        for (let c = 0; c < 3; c++) sum[c] += weight * Math.max(0, nodes[index][c] * (1 - blend) + nodes[index + 1][c] * blend) * -Math.expm1(-k * t)
      }
      return sum.map((s, c) => (.7 - .4) * nodes[3][c] * -Math.expm1(-k) - .6 * s / (3 * steps)) as Rgb
    }
    const expected = reference(65536), coarser = reference(32768)
    expect(Math.max(...expected.map((x, c) => Math.abs(x - coarser[c])))).toBeLessThan(1e-7)
    enclosed(expected, result, 1e-7)
  })

  it("separates the fog's current source weight from the eye transmission used by the cloud field",()=>{
    const result=boundedScattering(path({sourceWeight:.7}),accuracy)
    enclosed([.7,1.3,2].map(v=>(.2-.7)*v*-Math.expm1(-.8)) as Rgb,result)
  })

  it("reports an insufficient budget explicitly, without declaring history reusable", () => {
    const result = boundedScattering(path({ transmissionBounds: () => [0, 1] }), { absolute: [0, 0, 0], relative: 0, maxIntervals: 1 })
    expect(result.converged).toBe(false)
    expect(result.intervals).toBe(1)
    expect(result.errorBound.every(e => e > 0)).toBe(true)
  })

  it("composes separate surface paths with their alpha weights and their error bounds", () => {
    const back = boundedScattering(path(), accuracy), front = boundedScattering(path({ lengthM: 4000 }), accuracy)
    const value = back.value.map((x, c) => .5 * (x + front.value[c]))
    const exact = [.7, 1.3, 2].map(v => -.1 * v * (-Math.expm1(-.8) - Math.expm1(-.4)))
    expect(Math.max(...value.map((x, c) => Math.abs(x - exact[c])))).toBeLessThan(1e-12)
    expect(Math.abs(value[0] - back.value[0])).toBeGreaterThan(.01)
  })

  it("rejects a malformed transmission enclosure and an insufficient initial knot budget", () => {
    expect(() => boundedScattering(path({ transmissionBounds: () => [.5, .2] }), accuracy)).toThrow("enclosure")
    expect(() => boundedScattering(path({ lengthM: 65536, sourceNodes: [[1, 1, 1], [2, 2, 2], [1, 1, 1]] }), { ...accuracy, maxIntervals: 1 })).toThrow("knots")
  })
})

it("retains exponential-density reciprocity and near-horizontal precision", () => {
  for (const rise of [0, 1e-9, -.0001, .1, -10, 3000]) {
    const forward = meanDensity(120, rise, 8000), backward = meanDensity(120 + rise, -rise, 8000)
    expect(Math.abs(forward - backward)).toBeLessThan(5e-16)
  }
  expect(Math.abs(meanDensity(120, 1e-9, 8000) - Math.exp(-120 / 8000))).toBeLessThan(1e-13)
})

it("recovers finite optical columns when descending from a height whose initial density underflows",()=>{
  for(const height of [100000,1000000])for(const H of [1200,8000]){
    const expected=H/height*(-Math.expm1(-height/H))
    expect(Math.abs(meanDensity(height,-height,H)-expected)).toBeLessThan(1e-16)
  }
})

it("tightens shared derivative bounds using a local variation certificate at unchanged tolerance",()=>{
  const p=path({transmissionBounds:()=>[0,1],transmissionAt:t=>.1+.7*t,transmissionDerivativeBounds:()=>[-2,2]})
  const coarse=boundedScattering(p,{...accuracy,relative:1e-4})
  const tight=boundedScattering({...p,transmissionDerivativeVariationBound:()=>0},{...accuracy,relative:1e-4})
  const k=.8,loss=-Math.expm1(-k),moment=(loss-k*Math.exp(-k))/k
  enclosed([.7,1.3,2].map(v=>v*((.1-.4)*loss+.7*moment)) as Rgb,tight)
  expect(tight.tolerance).toEqual(coarse.tolerance)
  expect(tight.intervals).toBeLessThan(coarse.intervals/5)
  expect(()=>boundedScattering({...p,transmissionDerivativeVariationBound:()=>-1},accuracy)).toThrow("variation")
})

it("encloses a quadratic transmission using shared first-derivative and local variation bounds",()=>{
  const k=.8,loss=-Math.expm1(-k),second=(2*loss-(k*k+2*k)*Math.exp(-k))/(k*k)
  const result=boundedScattering(path({transmissionBounds:()=>[.1,.8],transmissionAt:t=>.1+.7*t*t,transmissionDerivativeBounds:()=>[0,1.4],transmissionDerivativeVariationBound:(a,b)=>1.4*(b-a)}),{...accuracy,relative:1e-4})
  enclosed([.7,1.3,2].map(v=>v*((.1-.4)*loss+.7*second)) as Rgb,result)
})

it("encloses continuous transmission with a derivative jump instead of assuming smoothness",()=>{
  const k=.8,loss=-Math.expm1(-k),jumpIntegral=(2*-Math.expm1(-k*.5)-loss)/k
  const result=boundedScattering(path({transmissionBounds:()=>[.1,.45],transmissionAt:t=>.1+.7*Math.abs(t-.5),transmissionDerivativeBounds:()=>[-.7,.7],transmissionDerivativeVariationBound:(a,b)=>a<=.5&&b>=.5?1.4:0}),{...accuracy,relative:1e-4})
  enclosed([.7,1.3,2].map(v=>v*(.05*loss-.7*jumpIntegral)) as Rgb,result)
  expect(result.intervals).toBeLessThan(100)
})

it("retains signed out-of-gamut channels and encloses their independent linear decomposition",()=>{
 const nodes:Rgb[]=[[-2,1,-.3],[1,-3,.2],[-1,2,-2],[.4,-1,-.8]]
 for(const derivatives of [false,true]){
  const p=path({lengthM:65536,sourceNodes:nodes,sourceMode:"signed",
   transmissionBounds:(a,b)=>[.1+.6*a,.1+.6*b],
   ...(derivatives?{transmissionAt:(t:number)=>.1+.6*t,transmissionDerivativeBounds:()=>[.6,.6] as const}:{})})
  const r=boundedScattering(p,accuracy)
  // S = max(S,0) - max(-S,0) pointwise, including zero crossings within cells.
  const decompositionAccuracy={...accuracy,absolute:[1e-4,1e-4,1e-4] as Rgb,maxIntervals:65536}
  const positive=boundedScattering({...p,sourceMode:"clamped"},decompositionAccuracy)
  const negative=boundedScattering({...p,sourceMode:"clamped",sourceNodes:nodes.map(n=>n.map(v=>-v) as Rgb)},decompositionAccuracy)
  expect([r.converged,positive.converged,negative.converged],JSON.stringify({derivatives,r,positive,negative})).toEqual([true,true,true])
  for(let c=0;c<3;c++){
   expect(Math.abs(r.value[c]-(positive.value[c]-negative.value[c]))).toBeLessThanOrEqual(r.errorBound[c]+positive.errorBound[c]+negative.errorBound[c]+1e-12)
   expect(r.tolerance[c]).toBeGreaterThan(0)
  }
 }
})
it("integrates negative signed endpoints exactly without a negative relative tolerance",()=>{
 const r=boundedScattering(path({sourceMode:"signed",sourceNodes:[[-1,-2,-3],[-1,-2,-3]]}),accuracy)
 enclosed([1,2,3].map(v=>.2*v*-Math.expm1(-.8)) as Rgb,r)
 expect(r.errorBound).toEqual([0,0,0])
})
