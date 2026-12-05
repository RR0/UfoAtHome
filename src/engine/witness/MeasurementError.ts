import type { ErrorLaw, LeadStatus, WitnessLawNote, WitnessValue } from "./WitnessError.js"

/** What one instrument is read to: half-width, in the value's unit (minutes, degrees), with the saying of it and where it comes from. */
export interface Tolerance {
  tolerance: number
  note: WitnessLawNote
  status: LeadStatus
  sources: readonly string[]
}

/**
 * The error of a measurement as it was read: what a value `measured` (read off an instrument during the sighting) or `established`
 * (settled away from it, a register, a survey) is known to within. Not a law of how witnesses perceive: such a value owes nothing to
 * the witness's memory, and which reading of the literature on perception a reader picks (see ErrorModel) changes nothing of it.
 *
 * Its own `range` first, when the recording gives both bounds: what the instrument is worth, said by whoever knows it. Otherwise what
 * the instrument named by its `how` is read to (see INSTRUMENTS), and for an angular size measured on a picture, the resolution of the
 * instrument at that field.
 */
export class MeasurementError {

  /**
   * What each instrument is read to, per kind of value, as the sources give it (see docs/witness-error-model.md, "Measured values"),
   * none of them measured on witnesses. A scale read to its smallest mark is anywhere within half of it (JCGM 100:2008, F.2.2.1).
   *
   * - a time read on a clock or a watch, to the minute: within half a minute. How far the clock itself was off is not in it: nothing
   *   puts a figure on it (a mechanical watch drifts tens of seconds a day, Seiko cal. 4R35), so it goes in the value's `range`;
   * - an elevation: a clinometer to a quarter of a degree (Suunto PM-5), a phone 1.7° off (Lee 2013);
   * - a heading: a baseplate compass graduated every 2° to within 1°, a phone 12° off uncalibrated (IPIN 2013; 2.6° outdoors once
   *   calibrated, Lee 2013). An ignored declination comes on top, as a bias, not in this.
   *
   * The instrument is the value's `how`; where it is not named (`instrument`, or nothing), the widest of its kind: not knowing which it
   * was is knowing no better than the worst.
   */
  static readonly INSTRUMENTS: Readonly<Record<"time" | "elevation" | "heading", Readonly<Record<string, Tolerance>>>> = {
    time: { clock: { tolerance: 0.5, note: "timeClock", status: "specified", sources: ["JCGM 100:2008"] } },
    elevation: {
      clinometer: { tolerance: 0.25, note: "measuredClinometer", status: "specified", sources: ["Suunto PM-5"] },
      phone: { tolerance: 1.7, note: "measuredPhone", status: "single", sources: ["Lee 2013"] }
    },
    heading: {
      compass: { tolerance: 1, note: "measuredCompass", status: "specified", sources: ["JCGM 100:2008"] },
      phone: { tolerance: 12, note: "measuredPhone", status: "single", sources: ["IPIN 2013", "Lee 2013"] }
    }
  }

  /** An angular size whose resolution is not known, within a fifth either way: a convention, which no source puts a figure on. */
  static readonly UNKNOWN_RESOLUTION_FRACTION = 0.2

  /** The tolerance of `kind` read on `how`, or on an instrument not named: the widest of its kind (see INSTRUMENTS). */
  static instrument(kind: "time" | "elevation" | "heading", how: string | undefined): Tolerance {
    const known = MeasurementError.INSTRUMENTS[kind]
    const named = how !== undefined ? known[how] : undefined
    if (named) return named
    const widest = Object.values(known).reduce((wide, one) => one.tolerance > wide.tolerance ? one : wide)
    return kind === "time" ? widest : { ...widest, note: "measuredUnknown" }
  }

  /**
   * Whether an angle the witness gives was read on an instrument (`how`): their report of a reading, held at least to what the
   * instrument is read to, which is what the error model then says of it.
   */
  static readOn(kind: string, how: string | undefined): kind is "elevation" | "heading" {
    return (kind === "elevation" || kind === "heading") && how !== undefined && (how === "instrument" || how in MeasurementError.INSTRUMENTS[kind])
  }

  /** The law of an angle `v` read on `how` (see instrument). */
  static instrumentLaw(kind: "elevation" | "heading", how: string | undefined, v: number): ErrorLaw {
    const t = MeasurementError.instrument(kind, how)
    return { shape: "range", low: v - t.tolerance, high: v + t.tolerance, note: t.note, params: { degrees: t.tolerance }, status: t.status, sources: [...t.sources] }
  }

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
    switch (value.kind) {
      case "time": {
        const t = MeasurementError.instrument("time", value.how)
        return { shape: "range", low: -t.tolerance, high: t.tolerance, note: t.note, params: { minutes: t.tolerance }, status: t.status, sources: [...t.sources] }
      }
      case "elevation":
      case "heading":
        return MeasurementError.instrumentLaw(value.kind, value.how, v)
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
   * - The resolution unknown: within a fifth either way (UNKNOWN_RESOLUTION_FRACTION).
   */
  static sizeLaw(v: number, resolutionDeg: number | undefined): ErrorLaw {
    if (resolutionDeg === undefined || !(resolutionDeg > 0)) {
      const fraction = MeasurementError.UNKNOWN_RESOLUTION_FRACTION
      return { shape: "range", low: v / (1 + fraction), high: v * (1 + fraction), note: "sizeMeasured", params: { percent: fraction * 100 }, status: "argued", sources: [] }
    }
    if (v <= resolutionDeg) {
      return { shape: "range", low: 0, high: resolutionDeg, note: "sizeUnresolved", params: { resolution: resolutionDeg }, status: "specified", sources: ["JCGM 100:2008"] }
    }
    return { shape: "range", low: v - resolutionDeg, high: v + resolutionDeg, note: "sizeResolved", params: { resolution: resolutionDeg }, status: "specified", sources: ["JCGM 100:2008", "Steger 1998"] }
  }
}
