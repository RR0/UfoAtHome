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
