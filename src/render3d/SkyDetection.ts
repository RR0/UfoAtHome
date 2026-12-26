import { Euler, Quaternion, Vector3 } from "three"
import { ForwardDiffraction } from "../engine/atmosphere/ForwardDiffraction.js"
import type { HorizontalPosition } from "../engine/astronomy/CelestialPositions.js"
import { Instruments, type Instrument } from "../engine/instrument/Instrument.js"
import { LimitingMagnitude } from "../engine/instrument/LimitingMagnitude.js"
import type { ObserverPose } from "../engine/model/ObserverTrack.js"
import { horizontalToCartesian } from "./skyColors.js"

export interface SkyTracking {
  from: ObserverPose
  to: ObserverPose
  seconds: number
}

/** Detection relative to this sky's stationary point limit. All angles are on the
 * sky before display cropping. Fluxes are lux and backgrounds cd/m². */
export class SkyDetection {
  private readonly angularVelocity = new Vector3()
  private readonly current = new Vector3()
  private readonly previous = new Vector3()
  readonly resolutionRad: number
  readonly seconds: number
  /** Visual contrast thresholding applies before the eye finish. A sensor records scene radiance. */
  readonly visual: boolean
  private readonly thresholdLux: number
  private readonly zenith: number

  constructor(instrument: Instrument, fieldDeg: number, fNumber: number | undefined, exposure: number | undefined,
    magnitudeLimit: number, private readonly background: (altitudeDeg: number) => number, tracking?: SkyTracking) {
    const focalLengthMm = Instruments.focalLengthMmFor(instrument, fieldDeg)
    const grasp = LimitingMagnitude.graspOf(instrument, { focalLengthMm, fNumber, exposureSeconds: exposure })
    this.visual = instrument.category === "eye" || !!instrument.visualAid
    this.seconds = this.visual ? grasp.exposureSeconds : (exposure || instrument.exposureSeconds || grasp.exposureSeconds)
    const stopped = fNumber === undefined ? instrument : { ...instrument, fNumber }
    this.resolutionRad = Math.max(grasp.resolutionArcsec / LimitingMagnitude.ARCSEC_PER_RADIAN,
      this.visual ? 0 : (Instruments.resolutionDeg(stopped, fieldDeg) ?? 0) * Math.PI / 180)
    // Undo the stellar drift cap before applying the object's own motion, once.
    this.thresholdLux = ForwardDiffraction.illuminanceOf(magnitudeLimit) * Math.sqrt(grasp.exposureSeconds / this.seconds)
    this.zenith = Math.max(1e-5, background(90))
    if (tracking && tracking.seconds > 0) {
      const rad = Math.PI / 180
      const orientation = (p: ObserverPose) => new Quaternion().setFromEuler(new Euler(
        p.pitchDeg * rad, -(p.headingDeg ?? 0) * rad, (p.rollDeg ?? 0) * rad, "YXZ"))
      const delta = orientation(tracking.to).multiply(orientation(tracking.from).invert())
      // Short-interval rotation vector in world axes. Use the short arc across north.
      this.angularVelocity.set(delta.x, delta.y, delta.z).multiplyScalar((delta.w < 0 ? -2 : 2) / tracking.seconds)
    }
  }

  /** Motion in the image. Tracking the head cancels its motion, including near the zenith. */
  speed(head: HorizontalPosition, past: HorizontalPosition, seconds: number): number {
    if (!(seconds > 0)) return 0
    const direction = (p: HorizontalPosition) => horizontalToCartesian(p.altitudeDeg, p.azimuthDeg, 1)
    const n = this.current.copy(direction(head))
    const v = this.previous.copy(direction(past)).sub(n).multiplyScalar(-1 / seconds)
    v.addScaledVector(n, -v.dot(n))
    const w = this.angularVelocity
    return Math.hypot(v.x - (w.y * n.z - w.z * n.y), v.y - (w.z * n.x - w.x * n.z), v.z - (w.x * n.y - w.y * n.x))
  }

  /** Jones, Rubin SMTN-003, S/N loss for a matched streak, https://smtn-003.lsst.io/
   * Use as a spatial summation approximation over the eye's integration time too.
   * This changes detectability only. The shutter already spreads the actual light. */
  headLimitLux(altitudeDeg: number, speedRadS: number): number {
    const x = speedRadS * this.seconds / this.resolutionRad
    return this.pointLimit(altitudeDeg) * Math.sqrt(1 + 0.761 * x * x / (1 + 1.162 * x))
  }

  private pointLimit(altitudeDeg: number): number {
    // The global limit already includes sky brightness. Only apply the local change.
    return this.thresholdLux * Math.sqrt(Math.max(1e-5, this.background(altitudeDeg)) / this.zenith)
  }

  /** Minimum excess luminance for a patch with this effective solid angle.
   * The detector collects sky noise from each independent resolution element.
   * For vision use the large-target asymptotes and joining law of Crumey (2014),
   * eqs. 35–44, https://doi.org/10.1093/mnras/stu992, anchored to the scene's
   * point limit. Treating a tapered streak as an equal-area patch is approximate. */
  trainLimitCdM2(altitudeDeg: number, areaSr: number): number {
    const cell = this.resolutionRad ** 2
    const area = Math.max(cell, areaSr)
    const small = this.pointLimit(altitudeDeg) / area
    if (!this.visual) return small * Math.sqrt(area / cell)
    const sky = Math.max(1e-5, this.background(altitudeDeg))
    const large = sky * Math.max(0.00272, 0.007633 * sky ** -0.25 - 0.007174)
    const log = Math.log10(sky)
    const q = sky < 0.193 ? 0.6 : sky < 3.4 ? 0.8861 + 0.4 * log : 1.146 - 0.0885 * log
    return (small ** q + large ** q) ** (1 / q)
  }

  /** Soft transition over a factor of two either side of threshold to prevent flicker. */
  static visibility(signal: number, threshold: number): number {
    if (signal >= 2 * threshold) return 1
    if (signal <= 0.5 * threshold) return 0
    const x = 0.5 + 0.5 * Math.log2(signal / threshold)
    return x * x * (3 - 2 * x)
  }
}
