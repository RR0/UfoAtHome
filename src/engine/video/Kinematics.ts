import type { TrackMeasure } from "./TrackMeasures.js"

/** What is known of the camera and the scene to turn pixels into metres, each optional (see Kinematics.world). */
export interface WorldInputs {
  /** The field across the picture, degrees. */
  fieldDeg?: number
  /** A thing of known size at the objects' distance: its length across the line of sight, metres, and on the screen, pixels. */
  reference?: { lengthM: number, lengthPx: number }
  /** Distances the objects are supposed at, metres. */
  distancesM?: number[]
  /** A camera on an aircraft holding the ground: its speed (knots, indicated or true), its height above the ground and its line of sight's
   * depression under the horizontal. */
  camera?: { knots: number, indicated: boolean, heightM: number, depressionDeg: number }
}

/** What one object's size and rate are in the world, for what is known. */
export interface WorldObject {
  label: string
  sizePx?: number
  atReference?: { speedMs: number, sizeM?: number }
  atDistances: { distanceM: number, speedMs: number, sizeM?: number }[]
  airborne?: { groundSpeedMs: number, stillHeightM?: number, metresPerPixelThere?: number }
}

/** What the inputs give of the camera itself, and each object in the world. */
export interface WorldResult {
  radPerPx?: number
  referenceMetresPerPixel?: number
  referenceDistanceM?: number
  trueAirspeedMs?: number
  objects: WorldObject[]
}

/**
 * What a rate on the screen and a size in pixels become in the world, given what is known of the camera and the scene: the three ways the
 * mcDonald UAP Toolkit offers, and the one a moving camera calls for.
 *
 * A single camera does not see distance. A spot crossing the picture at 200 pixels a second is a bird at a few hundred metres or a jet at
 * ten kilometres, and only something else known tells them apart: a thing of known size at the same distance (a ship for a ruler), the
 * field of view and a distance one supposes (and then every distance, to see what each implies), or, for a camera on an aircraft, the
 * ground it holds in its picture, whose motion against the aircraft's own is what a targeting system turns into a speed when no laser has
 * measured the range (Haqq-Misra et al. 2026, "Six objects reported at 480 mph...", equations 3 to 5).
 */
export class Kinematics {
  static readonly DEG = Math.PI / 180
  /** The standard atmosphere's sea-level temperature, K, and its lapse rate, K/m, for a true airspeed. */
  static readonly T0_K = 288.15
  static readonly LAPSE_K_PER_M = 0.0065
  static readonly KNOT_MS = 1852 / 3600
  static readonly MPH_MS = 0.44704

  /**
   * Each object's size and rate in the world from whatever `inputs` say (see WorldInputs), for a picture `widthPx` across: at the known
   * length's distance, at each distance supposed (given the field), and for a camera on an aircraft (given the field), the speed over the
   * ground a targeting system gives it and the height a still object showing it would be at, with the metres a pixel spans there.
   */
  static world(measures: readonly TrackMeasure[], inputs: WorldInputs, widthPx: number): WorldResult {
    const radPerPx = inputs.fieldDeg && widthPx ? Kinematics.radiansPerPixel(inputs.fieldDeg, widthPx) : undefined
    const reference = inputs.reference && inputs.reference.lengthM > 0 && inputs.reference.lengthPx > 0 ? inputs.reference : undefined
    const referenceMetresPerPixel = reference ? Kinematics.metresPerPixel(reference.lengthM, reference.lengthPx) : undefined
    const referenceDistanceM = reference && radPerPx ? Kinematics.distanceOf(reference.lengthM, reference.lengthPx, radPerPx) : undefined
    const camera = inputs.camera && inputs.camera.knots > 0 && inputs.camera.heightM > 0 && inputs.camera.depressionDeg > 0 ? inputs.camera : undefined
    const trueAirspeedMs = camera && radPerPx
      ? (camera.indicated ? Kinematics.trueAirspeed(camera.knots * Kinematics.KNOT_MS, camera.heightM) : camera.knots * Kinematics.KNOT_MS) : undefined
    const distances = radPerPx ? (inputs.distancesM ?? []).filter(d => d > 0) : []
    const objects = measures.map(measure => {
      const at = (metresPerPixel: number) => ({
        speedMs: measure.rate.speedPxS * metresPerPixel,
        ...(measure.sizePx !== undefined ? { sizeM: measure.sizePx * metresPerPixel } : {})
      })
      const object: WorldObject = {
        label: measure.label,
        ...(measure.sizePx !== undefined ? { sizePx: measure.sizePx } : {}),
        ...(referenceMetresPerPixel ? { atReference: at(referenceMetresPerPixel) } : {}),
        atDistances: distances.map(distanceM => ({ distanceM, ...at(radPerPx! * distanceM) }))
      }
      if (camera && trueAirspeedMs !== undefined) {
        const ground = Kinematics.groundProjected(measure.rate.yPxS, measure.rate.xPxS, radPerPx!, camera.depressionDeg, camera.heightM)
        const stillHeightM = Kinematics.heightFor(ground.alongMs, trueAirspeedMs, camera.heightM)
        object.airborne = {
          groundSpeedMs: ground.speedMs,
          ...(stillHeightM !== undefined ? { stillHeightM, metresPerPixelThere: Kinematics.metresPerPixelAt(stillHeightM, camera.heightM, ground.metresPerPixel) } : {})
        }
      }
      return object
    })
    return { radPerPx, referenceMetresPerPixel, referenceDistanceM, trueAirspeedMs, objects }
  }

  /** The angle one pixel spans, radians, for a picture `widthPx` across taking in `fieldDeg` across (the small angles of a long lens). */
  static radiansPerPixel(fieldDeg: number, widthPx: number): number {
    return fieldDeg * Kinematics.DEG / widthPx
  }

  /** What `pixels` (a size, or a rate a second) are at `distanceM`, metres (or m/s), for a pixel spanning `radPerPx`. */
  static atDistance(pixels: number, radPerPx: number, distanceM: number): number {
    return pixels * radPerPx * distanceM
  }

  /** Metres a pixel at the distance of a thing of known `lengthM` that spans `lengthPx` on the screen, across the line of sight. */
  static metresPerPixel(lengthM: number, lengthPx: number): number {
    return lengthM / lengthPx
  }

  /** The distance a thing of known `lengthM` spanning `lengthPx` is at, for a pixel spanning `radPerPx`. */
  static distanceOf(lengthM: number, lengthPx: number, radPerPx: number): number {
    return lengthM / (lengthPx * radPerPx)
  }

  /**
   * An aircraft's true airspeed from its indicated airspeed at `heightM`: the indicator reads dynamic pressure, so the true speed is the
   * indicated one over the square root of the air's density relative to sea level's (the standard atmosphere, below 11 km).
   */
  static trueAirspeed(indicatedMs: number, heightM: number): number {
    const sigma = (1 - Kinematics.LAPSE_K_PER_M * Math.min(Math.max(heightM, 0), 11000) / Kinematics.T0_K) ** 4.256
    return indicatedMs / Math.sqrt(sigma)
  }

  /**
   * The ground-projected motion of a spot seen from a camera `heightM` over flat ground, looking `depressionDeg` under the horizontal: what a
   * targeting system makes of a spot crossing its picture when it has no range for it but the ground's where its line of sight meets it.
   * A rate down the screen is a speed along the line of sight on the ground (over the sine of the depression); a rate across, a speed across
   * it. The rates are against the ground the camera holds (its own panning taken away).
   *
   * @returns the speeds along (positive away from the camera) and across the line of sight, m/s, the range to the ground point, and the
   *   metres a pixel spans there.
   */
  static groundProjected(rateDownPxS: number, rateAcrossPxS: number, radPerPx: number, depressionDeg: number, heightM: number):
    { alongMs: number, acrossMs: number, speedMs: number, groundRangeM: number, metresPerPixel: number } {
    const sine = Math.sin(depressionDeg * Kinematics.DEG)
    const groundRangeM = heightM / sine
    const metresPerPixel = groundRangeM * radPerPx
    // Down the screen is nearer the camera on the ground: toward it.
    const alongMs = -rateDownPxS * metresPerPixel / sine
    const acrossMs = rateAcrossPxS * metresPerPixel
    return { alongMs, acrossMs, speedMs: Math.hypot(alongMs, acrossMs), groundRangeM, metresPerPixel }
  }

  /**
   * The height of an object on the line of sight whose own speed along the camera's track is `objectMs` and which shows the ground-projected
   * speed `groundMs` from a camera at `cameraHeightM` flying `cameraMs` (both speeds along its track, positive the way it flies):
   * h = H (1 − (v − V) / (v_ground − V)). A stationary object shows a ground-projected speed against the camera's track, the nearer the
   * camera the faster: the parallax that turns a slow bird into a jet when no range is measured. Undefined when no height on the line of
   * sight between the ground and the camera gives it.
   */
  static heightFor(groundMs: number, cameraMs: number, cameraHeightM: number, objectMs = 0): number | undefined {
    if (groundMs === cameraMs) return undefined
    const height = cameraHeightM * (1 - (objectMs - cameraMs) / (groundMs - cameraMs))
    return height >= 0 && height < cameraHeightM ? height : undefined
  }

  /** The metres a pixel spans at an object `objectHeightM` up on the line of sight to a ground point where it spans `groundMetresPerPixel`. */
  static metresPerPixelAt(objectHeightM: number, cameraHeightM: number, groundMetresPerPixel: number): number {
    return groundMetresPerPixel * (1 - objectHeightM / cameraHeightM)
  }
}
