import type { ErrorLaw, WitnessValue } from "./WitnessError.js"

/**
 * The error of a measurement as it was read: what a value `measured` (read off an instrument during the sighting) or `established`
 * (settled away from it, a register, a survey) is known to within. Not a law of how witnesses perceive: such a value owes nothing to
 * the witness's memory, and which reading of the literature on perception a reader picks (see ErrorModel) changes nothing of it.
 *
 * Its own `range` first, when the recording gives both bounds: what the instrument is worth, said by whoever knows it. Otherwise a
 * default per kind of value (see DEFAULTS), and for an angular size measured on a picture, the resolution of the instrument at that field.
 */
export class MeasurementError {

  /**
   * The tolerance applied when nothing better is said, per kind of value, for an instrument that is not known. Argued from what the
   * sources say of each instrument, not measured on witnesses (see docs/witness-error-model.md, "Measured values"):
   *
   * - a scale read to its smallest mark is anywhere within half of it (JCGM 100:2008, F.2.2.1);
   * - a time: a watch read to the minute is within half a minute, set within a minute or so (a mechanical one drifts tens of seconds a
   *   day: Seiko's cal. 4R35 gives +45 to −35 s);
   * - an elevation: a clinometer is good to a quarter of a degree (Suunto PM-5), a phone held up to the sky about 1.7° off (Lee 2013);
   * - a heading: a baseplate compass to a degree or two, a phone 2.6° outdoors (Lee 2013) to 12° indoors uncalibrated (IPIN 2013), the
   *   declination ignored adding its own, a bias;
   * - an angular size whose resolution is not known: no source gives a figure; a fifth is a convention.
   */
  static readonly DEFAULTS = { timeMinutes: 1, elevationDeg: 2, headingDeg: 5, sizeFraction: 0.2 }

  /** Whether `value` is a measurement, whose error is this class's rather than an error model's. */
  static applies(value: Pick<WitnessValue, "basis">): boolean {
    return value.basis === "measured" || value.basis === "established"
  }

  /** The error of `value` as a measurement, or nothing when it is not one (see applies) or nothing is known of it (a duration). */
  static law(value: WitnessValue): ErrorLaw | undefined {
    if (!MeasurementError.applies(value)) return undefined
    const v = value.value
    const range = value.range
    // A time's range is an EDTF interval of dates, which says when and not how far off a reading was: it is the ReadingCheck's.
    if (value.kind !== "time" && Array.isArray(range) && typeof range[0] === "number" && typeof range[1] === "number") {
      return { shape: "range", low: range[0], high: range[1], note: "measuredRange", status: "given", sources: [] }
    }
    const d = MeasurementError.DEFAULTS
    switch (value.kind) {
      case "time":
        return { shape: "range", low: -d.timeMinutes, high: d.timeMinutes, note: "timeClock", params: { minutes: d.timeMinutes }, status: "argued", sources: ["JCGM 100:2008", "Seiko 4R35"] }
      case "elevation":
        return { shape: "range", low: v - d.elevationDeg, high: v + d.elevationDeg, note: "measuredInstrument", params: { degrees: d.elevationDeg }, status: "argued", sources: ["Suunto PM-5", "Lee 2013"] }
      case "heading":
        return { shape: "range", low: v - d.headingDeg, high: v + d.headingDeg, note: "measuredInstrument", params: { degrees: d.headingDeg }, status: "argued", sources: ["Lee 2013", "IPIN 2013"] }
      case "angularSize":
        return MeasurementError.sizeLaw(v, value.resolutionDeg)
      case "duration":
        // No default for a timed duration yet: a stopwatch and a video differ by orders of magnitude, and a minute would swallow a
        // four-second sighting. Its range says it; without one, the error model's law stays.
        return undefined
      case "distance":
        return { shape: "anchored", note: "distanceAnchored", status: "argued", sources: [] }
    }
  }

  /**
   * An angular size read off a picture: what its instrument resolves.
   *
   * - Larger than the instrument resolves: known to within one resolution element either way, each edge being blurred by half of one.
   * - Not larger: the thing was unresolved, its image the instrument's own blur (or what a threshold kept of it), and the size says only
   *   that it was no larger than that; anything smaller makes the same image.
   * - The resolution unknown: within a fifth either way (DEFAULTS).
   */
  static sizeLaw(v: number, resolutionDeg: number | undefined): ErrorLaw {
    if (resolutionDeg === undefined || !(resolutionDeg > 0)) {
      const f = 1 + MeasurementError.DEFAULTS.sizeFraction
      return { shape: "range", low: v / f, high: v * f, note: "sizeMeasured", params: { percent: MeasurementError.DEFAULTS.sizeFraction * 100 }, status: "argued", sources: [] }
    }
    if (v <= resolutionDeg) {
      return { shape: "range", low: 0, high: resolutionDeg, note: "sizeUnresolved", params: { resolution: resolutionDeg }, status: "argued", sources: ["JCGM 100:2008"] }
    }
    return { shape: "range", low: v - resolutionDeg, high: v + resolutionDeg, note: "sizeResolved", params: { resolution: resolutionDeg }, status: "argued", sources: ["JCGM 100:2008", "Steger 1998"] }
  }
}
