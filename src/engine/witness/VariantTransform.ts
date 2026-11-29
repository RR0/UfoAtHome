import type { ShapeAim } from "../shape/Shape.js"
import type { AngularExtent } from "../shape/ApparentSize.js"
import type { Variant } from "./CandidateSearch.js"
import { CandidateSearch } from "./CandidateSearch.js"

/** The witness parameters of a variant (see Variant.parameters, VariantJson.parameters). */
export type VariantParameters = Variant["parameters"]

/**
 * The account as a variant reads it (see CandidateSearch): what the observer would have seen had they erred the way the variant says, which
 * is what the scene draws while the variant is on show, or replayed once kept. The account itself never changes: each value is read from it
 * and moved here.
 *
 * - the sky is shown later by the clock offset and the date shift: the instant the candidate was where the variant has it;
 * - each direction has its heading mirrored when the variant says so, then rotated by `headingDeg`, and its height multiplied by
 *   `elevationFactor` (the search reads the candidate's height over the stated one);
 * - each size is divided by `sizeFactor` (the stated size over the candidate's);
 * - the account's motion is played `durationFactor` times slower: it lasted that much longer than the witness said.
 */
export class VariantTransform {

  constructor(readonly parameters: VariantParameters) {
  }

  /** How much later the sky is shown than the account says, in milliseconds. */
  get skyShiftMs(): number {
    return (this.parameters.clockMinutes + (this.parameters.dateShiftDays ?? 0) * 1440) * 60_000
  }

  /** The instant of the account, in milliseconds from its start, that the variant shows at `t`. */
  accountT(t: number): number {
    const factor = this.parameters.durationFactor
    return factor && factor > 0 ? t / factor : t
  }

  aim(aim: ShapeAim): ShapeAim {
    const azimuth = this.parameters.mirrored ? CandidateSearch.mirrored(aim.azimuthDeg) : aim.azimuthDeg
    return {
      azimuthDeg: (((azimuth + this.parameters.headingDeg) % 360) + 360) % 360,
      altitudeDeg: aim.altitudeDeg * this.parameters.elevationFactor
    }
  }

  angular(angular: AngularExtent): AngularExtent {
    const factor = this.parameters.sizeFactor > 0 ? this.parameters.sizeFactor : 1
    return { widthDeg: angular.widthDeg / factor, heightDeg: angular.heightDeg / factor }
  }

  /** Whether it moves nothing: the account as given. */
  get identity(): boolean {
    const p = this.parameters
    return this.skyShiftMs === 0 && p.headingDeg === 0 && p.elevationFactor === 1 && p.sizeFactor === 1 && !p.mirrored && (p.durationFactor ?? 1) === 1
  }
}
