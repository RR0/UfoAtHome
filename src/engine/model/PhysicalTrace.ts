import type { SaidText } from "./SaidText.js"

/** What kind of mark a phenomenon is reported to have left (see PhysicalTrace). */
export type PhysicalTraceKind =
  /** Something burnt or scorched. */
  | "burn"
  /** A hole, a furrow, a print: the ground pressed or dug. */
  | "imprint"
  /** Plants flattened, withered or discoloured, and not burnt. */
  | "vegetation"
  /** The ground itself changed: hardened, dried, soaked. */
  | "soil"
  /** A matter left there. */
  | "residue"
  /** Anything else, which its title says. */
  | "other"

/** The kinds of physical trace, in the order they are offered. */
export const PHYSICAL_TRACE_KINDS: readonly PhysicalTraceKind[] = ["burn", "imprint", "vegetation", "soil", "residue", "other"]

/**
 * A mark reported on the place after the phenomenon: what Hynek's close encounters of the second kind turn on.
 *
 * It says that the trace was REPORTED, by the observer or by those who came after, and not that it is unexplained: what the
 * investigators made of it is `Account.strangeness.traces`. Not to be confused with an InvestigatorTrace, a line drawn on a map.
 */
export interface PhysicalTrace {
  /** What it is known by in the recording. */
  id: string
  /** What kind of mark it is. */
  kind: PhysicalTraceKind
  /** What was found, as its source describes it. */
  title?: SaidText
}
