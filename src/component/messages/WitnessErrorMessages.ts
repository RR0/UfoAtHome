import type { Basis } from "../../engine/persistence/Provenance.js"
import type { LeadStatus, WitnessLawNote, WitnessParameter, WitnessParameterNote } from "../../engine/witness/WitnessError.js"
import type { WitnessExposure, WitnessWord } from "../../engine/model/Account.js"

/**
 * What the editor says of the errors an observer's values may hold (see WitnessError and docs/witness-error-model.md): each value's
 * basis and how it was obtained, the law of its error with its status, and the observer's conditions, Moon gauge and error parameters.
 * Figures in braces are filled in: `{low}`, `{high}` in the value's unit, and each law's own (`{minutes}`, `{factor}`…).
 */
export interface WitnessErrorMessages {
  basisTitle: string
  basisField: string
  howField: string
  rationaleField: string
  basisReset: string
  lawSources: string
  extrapolation: string
  sectionAccountConditions: string
  sectionViewing: string
  sectionMoon: string
  sectionErrorParameters: string
  errorModelField: string
  delayField: string
  delayUnit: string
  versionField: string
  wordField: string
  exposureField: string
  independenceField: string
  independentYes: string
  independentNo: string
  unknownChoice: string
  darkAdapted: string
  correctedVision: string
  /** What `correctedVision` leaves out, in its (?). */
  correctedVisionHint: string
  glare: string
  viewingNote: string
  moonIntro: string
  moonField: string
  moonHint: string
  moonNone: string
  moonFactor: string
  moonReal: string
  parametersIntro: string
  showMore: string
  basis: Record<Basis, string>
  /** The same for a field whose name is masculine, where the words agree with it (see BasisInputMessages.basisMasculine). */
  basisMasculine?: Record<Basis, string>
  how: Record<string, string>
  status: Record<LeadStatus, string>
  laws: Record<WitnessLawNote, string>
  parameterNames: Record<WitnessParameter["id"], string>
  parameterScopes: Record<WitnessParameter["id"], string>
  parameters: Record<WitnessParameterNote, string>
  words: Record<WitnessWord, string>
  exposures: Record<WitnessExposure, string>
  models: Record<string, string>
  /** The candidate explanations of the Summary section and the variant on show (see CandidatesView). */
  candidates: {
    title: string
    verdicts: Record<"consolidated" | "contested" | "incompatible", string>
    cost: string
    seeVariant: string
    variantLabel: string
    backToAccount: string
    costNote: string
    scopeNote: string
    fields: Record<"date" | "time" | "heading" | "elevation" | "size" | "duration" | "sweep", string>
    biases: Record<"date" | "mirror" | "clock" | "heading" | "elevation" | "size" | "duration" | "sweep", string>
    reasons: Record<"never-seen" | "direction" | "size" | "motion" | "growth", string>
    /** A structural reading a variant uses (see CandidateSearch's StructuralReading), and what heads its line. */
    readingTitle: string
    readings: Record<"grouped" | "still-seen-moving" | "moving-seen-still" | "brightening-as-approach", string>
    notAgainst: string
    noDirection: string
    noSky: string
    bodies: Record<string, string>
    /** The Poher matrix (1977) as the source of the candidates: loading, its verdicts, and the answers drawn from the recording. */
    /** What a computed candidate is called: an aircraft of the traffic record, a re-entry, a recorded fireball ({name}: what is known of it). */
    aircraft: string
    /** An interpretation as a candidate ({name}: its title), and the variants kept in the recording. */
    interpretation: string
    keepVariant: string
    keptTitle: string
    seeKept: string
    removeVariant: string
    keptRecomputed: string
    keptModel: string
    reentry: string
    fireball: string
    /** A bright star as a candidate ({name}: its name in the reader's language). */
    star: string
    poherLoading: string
    poherFailed: string
    /** The title of the matrix's other phenomena ({version}: the version read, as poherVersions names it). */
    poherTitle: string
    poherIntro: string
    /** The intro when the version read is RR0's, whose scores are Poher's or its own, with their reasons. */
    poherIntroRr0: string
    /** The label of the choice of the version read. */
    poherVersion: string
    poherVersions: Record<"poher-1977" | "rr0-2026", string>
    /** Beside a phenomenon the version read adds to Poher's. */
    poherAdded: string
    /** The reason of a score of RR0's that rules a phenomenon out ({why}). */
    poherRr0Reason: string
    poherPossible: string
    poherExcluded: string
    poherExcludedBy: string
    poherDoubted: string
    poherScore: string
    poherTag: string
    poherStatePossible: string
    poherStateExcluded: string
    /** Under a reading: where the matrix, asked about what the reading itself shows, puts the reading's own phenomenon (see PoherSelfCheck). */
    selfCheck: string
    /** `{n}` other phenomena ranked equal with it. */
    selfCheckTied: string
    /** The matrix rules out the reading's own phenomenon on what the reading shows: `{questions}`. */
    selfCheckExcluded: string
    /** The version of the matrix read does not know the reading's phenomenon. */
    selfCheckUnknown: string
    answersTitle: string
    firm: string
    soft: string
  }
}
