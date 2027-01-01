import type { Basis } from "../../engine/persistence/Provenance.js"
import type { SightingLabels } from "./SightingLabels.js"

/** Contract for `<rr0-sighting>`'s user-visible label strings — implemented per language
 * under this directory (`SightingMessages_en.ts`, `SightingMessages_fr.ts`) and loaded via
 * `loadSightingMessages`. */
/* `tags` is not repeated here: SightingLabels already names that field, and one string with two
 * homes is one string that can end up translated two ways. */
export interface SightingMessages extends SightingLabels {
  /** Before the witness's name on the toolbar: "Observation of Q. B.", as a case calls one of its observations. */
  accountBy: string
  /** A listed observer with no name of any kind in their own recording, `{n}` being their place in
   * the list. Only ever needed for a MANIFEST — a single unnamed observer gets no line at all, see
   * SightingElement.updateAccountLine. */
  unnamedObserver: string
  about: string
  measurePlayback: string
  savePlayback: string
  close: string
  observation: string
  date: string
  location: string
  case: string
  /** On the case's name in the toolbar: what opens the interviews the case holds. */
  caseInterviews: string
  description: string
  /** The info panel's label for where the account can be read as given — see RecordingSource. */
  source: string
  /** The tag after a line of the info panel saying how it is known — see Basis. */
  basis: Record<Basis, string>
  credits: string
  /** Title of the info panel's app link, which opens the observation being shown in the editor. */
  editThisObservation: string
  /** The button that opens the share dialog, its title, its embed view's title, and its way back. */
  share: string
  embedObservation: string
  back: string
  /** The share dialog's option to open the link at the position on show, its value in seconds. */
  /** The share dialog's choice of what is shared when the recording is one of a case's: the whole case, or one of its recordings. */
  shareScope: string
  shareScopeCase: string
  /** The recording the shared case opens on first. */
  shareOpensOn: string
  shareStartAt: string
  /** The share dialog's options on how the shared replay opens: the chips, the observer map, the named moments, the comparison. */
  shareOptionLabels: string
  shareOptionMap: string
  shareOptionMilestones: string
  shareOptionCompare: string
  /** The info panel's toggle for the parameter strip under the render — what the recording states,
   * field by field, in the same words the editor uses for the same fields. */
  showLabels: string
  hideLabels: string
  /** The choice of what to replay the account with — see SightingElement.interpretationSelect. */
  interpretation: string
  witnessReading: string
  /** The menu of a witness right-clicked in the picture or on the map: their account, and their own reading of it. */
  viewTestimony: string
  viewInterpretation: string
  /** An analyst's, `{title}` being what the case calls it and `{by}` who claims it. */
  interpretationBy: string
  /** Heading of the lines that set the interpretation's bodies against what the observer said. */
  confrontation: string
  /** `{deg}` degrees between the direction the observer gave and the one the body is in. */
  confrontationDirection: string
  /** What a reading of the case on show comes to (see ReadingVerdict), how each test of it came out, and what a failed one failed against. */
  readingVerdict: { incompatible: string, unsettled: string, compatible: string }
  findingOutcome: { holds: string, fails: string, untested: string }
  findingAgainst: { established: string, supposed: string }
  /** The reading's chip: its verdict and how many tests it was put to. */
  readingChip: string
  /** What the reading's chip is called in the Summary's box. */
  readingLabel: string
  /** The same, for a reading put to one test only. */
  readingChipOne: string
  /** `{ratio}`: how many times wider (or taller) the body looks than the observer said. */
  confrontationWidth: string
  confrontationHeight: string
  /** What the account says hid the phenomenon then, `{what}`, how far that stood along the line of sight, `{mask}`, and how far the body is,
   * `{body}`: in red when the body is nearer, and would have been seen in front of it. */
  confrontationMasked: string
  /** The toggle that shows the account beside an interpretation, as it reads each way. */
  showComparison: string
  hideComparison: string
  /** A variant the recording keeps (see InterpretationJson.variant), as the choice and its chip under the render name it ({name}: its candidate). */
  variant: string
  /** What the search made of each variant, in the words of the editor's candidates. */
  verdicts: { consolidated: string, contested: string, incompatible: string }
  /** The values a variant moves, as the line under the render names them. */
  variantFields: { date: string, time: string, heading: string, elevation: string, size: string, duration: string, sweep: string }
  /** The structural readings a variant uses (see CandidateSearch's StructuralReading), as the line under the render says them. */
  variantReadings: Record<string, string>
}
