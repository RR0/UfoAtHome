import { AtmosphereProfile } from "./AtmosphereProfile.js"
import type { Rgb } from "./AerialPerspective.js"

export interface ScatteringPath {
  lengthM: number
  riseM: number
  /** Relative to the altitude at which the extinction coefficients are supplied. */
  eyeHeightM: number
  /** The finite-path atlas's observer altitude, above sea level. */
  atlasAltitudeM: number
  airPerM: Rgb
  hazePerM: Rgb
  /** Raw (possibly out-of-gamut) direct-radiance-per-loss nodes, at uniform atlas columns.
   * Angular interpolation and the source's physical strength/exposure are already applied. */
  sourceNodes: readonly Rgb[]
  /** Keep out-of-gamut RGB for linear source decomposition. Default preserves the legacy clamp. */
  sourceMode?: "clamped" | "signed"
  /** Signed [-1,1] is used only for a difference of physical transmissions. */
  transmissionDomain?: readonly [number,number]
  throughAtEye: number
  /** Uniform direct-source weight being replaced in the existing fog. Defaults to throughAtEye.
   * It can differ before the surroundings measurement is ready; it is not the field-edge fade. */
  sourceWeight?: number
  /** Must enclose effective cloud transmission everywhere in [a,b], including edge/height fade.
   * This callback is a contract, not an estimate from a few samples. */
  transmissionBounds(a: number, b: number): readonly [number, number]
  /** Optional Lipschitz derivative enclosure with respect to the physical ray fraction.
   * Supply this together with transmissionAt. It is not valid for a discontinuous field. */
  transmissionDerivativeBounds?(a:number,b:number):readonly [number,number]
  transmissionAt?(at:number):number
  /** Optional bound on total variation of T' in physical ray fraction, including
   * derivative jumps. This tightens a shared derivative interval using its secant. */
  transmissionDerivativeVariationBound?(a:number,b:number):number
}

export interface ScatteringAccuracy {
  absolute: Rgb
  /** Relative to the absolute clear direct contribution at the endpoint, not the signed correction. */
  relative: number
  maxIntervals: number
}

export interface BoundedScatteringResult {
  value: Rgb
  /** Analytic discretization bound for the supplied piecewise atlas and transmission enclosure.
   * Does not certify the physical LUT model, callback, or floating-point implementation. */
  errorBound: Rgb
  tolerance: Rgb
  converged: boolean
  intervals: number
  evaluations: number
}

type Point = { at: number, parameter:number, raw:Rgb, source: Rgb, loss: Rgb, transmission:Rgb, density:readonly[number,number], cumulative: Rgb }
type Interval = { left: Point, right: Point, value: Rgb, error: Rgb, priority: number }
type Range=readonly[number,number]
const product=(a:Range,b:Range):Range=>{
  const values=[a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]]
  return [Math.min(...values),Math.max(...values)]
}
const rgb = (at: (i: number) => number): Rgb => [at(0), at(1), at(2)]

/** Stable mean exponential density on a straight segment, including a horizontal path. */
export function meanDensity(fromM: number, riseM: number, scaleM: number): number {
  const x = riseM / scaleM
  if(x===0)return Math.exp(-fromM/scaleM)
  // Anchor at the denser endpoint, avoiding 0*Infinity on a long descent.
  return Math.exp(-Math.min(fromM,fromM+riseM)/scaleM)*(-Math.expm1(-Math.abs(x))/Math.abs(x))
}

/** Integrate (cloud transmission - existing uniform source weight) dC along a finite ray.
 * C = max(interpolated direct source,0) * (1-exp(-optical depth)), matching the
 * renderer's current RGB path model. In signed mode C retains the raw source
 * for linear direct/diffuse decomposition; clamp only after recomposition.
 * Split at every atlas knot: within each resulting cell source is monotone
 * per channel, and loss is nondecreasing.
 *
 * For an interval, variation(C) <= max(abs(source))*delta(loss) + max(loss)*abs(delta(source)).
 * Using the centre of the transmission enclosure therefore has error no greater
 * than half its width times this variation, even when a channel of C decreases.
 * When derivative enclosures exist, use atlas parameter u (source linear in u).
 * Let h=delta(u), w=dC/du. Gruss bounds covariance by h*range(w)*range(T)/4;
 * bounded T' gives error of its trapezoidal mean <= h*range(T')/8.
 * Their sum encloses the same integral and can be intersected with the first bound.
 * These are bounds in exact arithmetic; no GPU floating-point proof is implied.
 * Refinement sums these bounds; exhausted budgets return converged=false explicitly.
 * This CPU reference establishes the quadrature rule, not a cheap GPU implementation.
 */
export function boundedScattering(path: ScatteringPath, accuracy: ScatteringAccuracy): BoundedScatteringResult {
  const n = path.sourceNodes.length,sourceWeight=path.sourceWeight??path.throughAtEye,domain=path.transmissionDomain??[0,1]
  if (path.sourceMode!==undefined&&path.sourceMode!=="clamped"&&path.sourceMode!=="signed" || n < 2 || path.airPerM.length!==3 || path.hazePerM.length!==3 || accuracy.absolute.length!==3 || !(path.lengthM > 0) || !(path.atlasAltitudeM > 0)
    || ![path.lengthM, path.riseM, path.eyeHeightM, path.atlasAltitudeM, path.throughAtEye].every(Number.isFinite)
    || domain.length!==2||!domain.every(Number.isFinite)||domain[0]>=domain[1]
    || path.throughAtEye < domain[0] || path.throughAtEye > domain[1] || !Number.isFinite(sourceWeight) || sourceWeight<domain[0] || sourceWeight>domain[1]
    || ![...path.airPerM, ...path.hazePerM].every(x => Number.isFinite(x) && x >= 0)
    || !path.sourceNodes.every(node => node.length === 3 && node.every(Number.isFinite))
    || !Number.isFinite(accuracy.relative) || accuracy.relative < 0
    || !accuracy.absolute.every(x => Number.isFinite(x) && x >= 0)
    || !!path.transmissionAt !== !!path.transmissionDerivativeBounds
    || !!path.transmissionDerivativeVariationBound&&!path.transmissionAt
    || !Number.isSafeInteger(accuracy.maxIntervals) || accuracy.maxIntervals < 1) throw Error("Invalid bounded scattering inputs")
  const extent = Math.max(path.lengthM / 65536, -path.riseM / path.atlasAltitudeM)
  let evaluations = 0
  const point = (at: number): Point => {
    evaluations++
    const f = Math.min(1, extent * at), q = Math.sqrt(f)
    const column = (n - 1) * q / (q + Math.sqrt(1 - f))
    const cell = Math.min(n - 2, Math.floor(column)), weight = column - cell
    const raw = rgb(c => path.sourceNodes[cell][c]*(1-weight)+path.sourceNodes[cell+1][c]*weight)
    const source = rgb(c => path.sourceMode==="signed"?raw[c]:Math.max(0,raw[c]))
    const rayleigh = meanDensity(path.eyeHeightM, path.riseM * at, AtmosphereProfile.RAYLEIGH_SCALE_HEIGHT_M)
    const haze = meanDensity(path.eyeHeightM, path.riseM * at, AtmosphereProfile.AEROSOL_SCALE_HEIGHT_M)
    const tau=rgb(c=>path.lengthM*at*(path.airPerM[c]*rayleigh+path.hazePerM[c]*haze))
    const loss=rgb(c=>-Math.expm1(-tau[c])),transmission=rgb(c=>Math.exp(-tau[c]))
    const density=[Math.exp(-(path.eyeHeightM+path.riseM*at)/AtmosphereProfile.RAYLEIGH_SCALE_HEIGHT_M),Math.exp(-(path.eyeHeightM+path.riseM*at)/AtmosphereProfile.AEROSOL_SCALE_HEIGHT_M)] as const
    if (![...source, ...loss].every(Number.isFinite)) throw Error("Scattering path exceeds the numerical domain")
    return { at, parameter:column/(n-1),raw,source,loss,transmission,density,cumulative: rgb(c => source[c] * loss[c]) }
  }
  const endpoint = point(1), tolerance = rgb(c => accuracy.absolute[c] + accuracy.relative * Math.abs(endpoint.cumulative[c]))
  if(!tolerance.every(Number.isFinite))throw Error("Scattering accuracy exceeds the numerical domain")
  const interval = (left: Point, right: Point): Interval => {
    let [lo, hi] = path.transmissionBounds(left.at, right.at)
    if (![lo, hi].every(Number.isFinite) || lo < domain[0] || hi > domain[1] || lo > hi) throw Error("Invalid cloud transmission enclosure")
    const middle = (lo + hi) / 2 - sourceWeight
    const value = rgb(c => middle * (right.cumulative[c] - left.cumulative[c]))
    const error = rgb(c => (hi - lo) / 2 * (
      Math.max(Math.abs(left.source[c]), Math.abs(right.source[c])) * Math.max(0, right.loss[c] - left.loss[c])
      + Math.max(left.loss[c], right.loss[c]) * Math.abs(right.source[c] - left.source[c])
    ))
    if(error.some(e=>e>0)&&path.transmissionAt&&path.transmissionDerivativeBounds&&right.parameter>left.parameter&&right.at<=1/extent){
      // In atlas-column parameter u the source is linear. Gruss bounds covariance of
      // transmission with C'(u); a derivative enclosure bounds its trapezoidal mean.
      // This remains valid across Lipschitz grid/fade kinks, without a smoothness guess.
      const ta=path.transmissionAt(left.at),tb=path.transmissionAt(right.at)
      let slope=path.transmissionDerivativeBounds(left.at,right.at)
      if(![ta,tb,...slope].every(Number.isFinite)||ta<domain[0]||ta>domain[1]||tb<domain[0]||tb>domain[1]||slope[0]>slope[1])throw Error("Invalid cloud derivative enclosure")
      if(path.transmissionDerivativeVariationBound){
        const variation=path.transmissionDerivativeVariationBound(left.at,right.at),h=right.at-left.at
        if(!(variation>=0))throw Error("Invalid derivative variation enclosure")
        const secant=(tb-ta)/h,roundoff=64*Number.EPSILON*(1+Math.max(Math.abs(ta),Math.abs(tb))),pad=roundoff/h+64*Number.EPSILON*(1+Math.abs(secant)+variation)
        const tightened:Range=[Math.max(slope[0],secant-variation-pad),Math.min(slope[1],secant+variation+pad)]
        if(tightened[0]>tightened[1])throw Error("Inconsistent derivative variation enclosure")
        slope=tightened
        // The chord deviation of a Lipschitz function with derivative range D
        // is at most h*width(D)/4. Also enclose it by integrating from either end.
        const bulge=h*(slope[1]-slope[0])/4
        lo=Math.max(lo,Math.min(ta,tb)-bulge-roundoff,ta+Math.min(0,slope[0]*h)-roundoff,tb+Math.min(0,-slope[1]*h)-roundoff)
        hi=Math.min(hi,Math.max(ta,tb)+bulge+roundoff,ta+Math.max(0,slope[1]*h)+roundoff,tb+Math.max(0,-slope[0]*h)+roundoff)
        if(lo>hi)throw Error("Inconsistent transmission variation enclosure")
        for(let c=0;c<3;c++){
          value[c]=((lo+hi)/2-sourceWeight)*(right.cumulative[c]-left.cumulative[c])
          error[c]=(hi-lo)/2*(Math.max(Math.abs(left.source[c]),Math.abs(right.source[c]))*Math.max(0,right.loss[c]-left.loss[c])+Math.max(left.loss[c],right.loss[c])*Math.abs(right.source[c]-left.source[c]))
        }
      }
      const du=right.parameter-left.parameter
      const derivative=(u:number)=>{const d=u*u+(1-u)*(1-u);return 2*u*(1-u)/(d*d*extent)}
      const da=derivative(left.parameter),db=derivative(right.parameter)
      const dt:Range=[Math.min(da,db),left.parameter<=.5&&right.parameter>=.5?2/extent:Math.max(da,db)]
      const cloudSlope=product(slope,dt)
      const cell=Math.min(n-2,Math.floor((left.parameter+right.parameter)*.5*(n-1)))
      for(let c=0;c<3;c++){
        const sourceSlope=(n-1)*(path.sourceNodes[cell+1][c]-path.sourceNodes[cell][c])
        const dSource:Range=path.sourceMode==="signed"?[sourceSlope,sourceSlope]:left.raw[c]>=0&&right.raw[c]>=0?[sourceSlope,sourceSlope]:left.raw[c]<=0&&right.raw[c]<=0?[0,0]:[Math.min(0,sourceSlope),Math.max(0,sourceSlope)]
        const a=path.lengthM*(path.airPerM[c]*left.density[0]+path.hazePerM[c]*left.density[1])
        const b=path.lengthM*(path.airPerM[c]*right.density[0]+path.hazePerM[c]*right.density[1])
        const dLoss:Range=[right.transmission[c]*Math.min(a,b),left.transmission[c]*Math.max(a,b)]
        const first=product(dSource,[left.loss[c],right.loss[c]])
        const second=product([Math.min(left.source[c],right.source[c]),Math.max(left.source[c],right.source[c])],product(dLoss,dt))
        const kernelWidth=Math.max(0,first[1]+second[1]-first[0]-second[0])
        const estimate=((ta+tb)*.5-sourceWeight)*(right.cumulative[c]-left.cumulative[c])
        const bound=Math.abs(right.cumulative[c]-left.cumulative[c])*du/8*(cloudSlope[1]-cloudSlope[0])+du/4*kernelWidth*(hi-lo)
        // Both independently valid enclosures can be intersected, including non-monotone RGB C.
        const low=Math.max(value[c]-error[c],estimate-bound),high=Math.min(value[c]+error[c],estimate+bound)
        if(low<=high){value[c]=(low+high)*.5;error[c]=(high-low)*.5}
        else if(low-high>64*Number.EPSILON*(1+Math.abs(value[c])+Math.abs(estimate)))throw Error("Inconsistent quadrature enclosures")
      }
    }
    const priority = Math.max(...error.map((e, c) => e === 0 ? 0 : e / tolerance[c]))
    return { left, right, value, error, priority }
  }
  const heap: Interval[] = []
  const push = (value: Interval) => {
    let i = heap.length
    heap.push(value)
    while (i > 0) {
      const p = (i - 1) >> 1
      if (heap[p].priority >= value.priority) break
      heap[i] = heap[p]; i = p
    }
    heap[i] = value
  }
  const pop = (): Interval => {
    const first = heap[0], last = heap.pop()!
    if (heap.length) {
      let i = 0
      while (i * 2 + 1 < heap.length) {
        let child = i * 2 + 1
        if (child + 1 < heap.length && heap[child + 1].priority > heap[child].priority) child++
        if (last.priority >= heap[child].priority) break
        heap[i] = heap[child]; i = child
      }
      heap[i] = last
    }
    return first
  }
  // Atlas fraction x = s²/(s²+(1-s)²); do not span a source extremum with one bound.
  const knots = [0]
  for (let k = 1; k < n; k++) {
    const s = k / (n - 1), f = s * s / (s * s + (1 - s) * (1 - s)), at = f / extent
    if (at >= 1) break
    knots.push(at)
  }
  knots.push(1)
  if (accuracy.maxIntervals < knots.length - 1) throw Error("Interval budget does not cover the atlas knots")
  const value: Rgb = [0, 0, 0], errorBound: Rgb = [0, 0, 0]
  const accumulate = (part: Interval, sign: number) => {
    for (let c = 0; c < 3; c++) { value[c] += sign * part.value[c]; errorBound[c] += sign * part.error[c] }
    if(![...value,...errorBound].every(Number.isFinite))throw Error("Scattering accumulation exceeds the numerical domain")
  }
  let left = point(0)
  for (const at of knots.slice(1)) {
    const right = at === 1 ? endpoint : point(at), part = interval(left, right)
    push(part); accumulate(part, 1); left = right
  }
  const accepted = () => errorBound.every((e, c) => e <= tolerance[c])
  while (!accepted() && heap.length < accuracy.maxIntervals) {
    const part = pop(), at = (part.left.at + part.right.at) / 2
    if (at === part.left.at || at === part.right.at) { push(part); break }
    const middle = point(at), a = interval(part.left, middle), b = interval(middle, part.right)
    accumulate(part, -1); accumulate(a, 1); accumulate(b, 1)
    push(a); push(b)
  }
  return { value, errorBound: rgb(c => Math.max(0, errorBound[c])), tolerance,
    converged: accepted(), intervals: heap.length, evaluations }
}
