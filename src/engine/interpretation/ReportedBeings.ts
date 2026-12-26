import type { Sighting } from "../model/Sighting.js"
import type { BodyJson, InterpretationJson } from "./Interpretation.js"

/**
 * The beings an account reports, which every evaluation method asks about.
 *
 * They are said in two places: a decor object of the kind "entity", and a body of the WITNESS's reading that is a being (see
 * BodyJson.being). A body of any other interpretation is not one: the technicians of a balloon are what a hypothesis puts in the
 * place of what was seen, not beings somebody reported.
 */
export class ReportedBeings {
  /** The paths of those `sighting` states, in the vocabulary of an assessment's criteria. */
  static paths(sighting: Sighting): string[] {
    const placed = sighting.decor.flatMap((object, index) => object.kind === "entity" ? [`decor.${index}`] : [])
    if (!sighting.hasWitnessReading) return placed
    return [...placed, ...(sighting.interpretation?.bodies ?? [])
      .flatMap((body, index) => ReportedBeings.isBeing(body) ? [`interpretation.bodies.${index}`] : [])]
  }

  /**
   * The account as its witness reads it, for the evaluation methods, when a case holds that reading apart (see
   * CaseSession.separateWitnessReading): `sighting` with the witness's `reading` for its own. Itself when it already has one.
   */
  static withWitnessReading(sighting: Sighting, reading: InterpretationJson | undefined): Sighting {
    if (sighting.hasWitnessReading || !reading) return sighting
    return Object.create(sighting, { interpretation: { value: reading }, hasWitnessReading: { value: true } }) as Sighting
  }

  /** What the body says, else whether it is the standing silhouette, which is only ever a being's. */
  private static isBeing(body: BodyJson): boolean {
    return body.being ?? body.model?.id === "figure"
  }
}
