import { Messages } from "../../i18n/MessageCatalog.js"

/** What the analysis of a case says (see CaseAnalysisElement), in the reader's language. */
export interface CaseAnalysisMessages {
  /** Over the page. */
  heading: string
  /** Under it: what the page gathers, as against what is read event by event. */
  intro: string
  /** When the case has nothing to analyse: no reading, no weighing, no tool of a module. */
  empty: string
  /** The button that codes the case for a tool of a module (see OrientationProvider.exportCase). */
  code: string
  /** While it codes. */
  coding: string
  /** `{error}`: why the coding failed. */
  codeFailed: string
  /** When the case has no observation the tool could be sent. */
  noAccount: string
  /** `{events}`: the observations whose recording could not be read, left out of what is coded. */
  unread: string
  /** The button that saves the file to hand to the tool. */
  download: string
  /** The button that reads what the tool gave back, from a file. */
  readResults: string
  /** `{error}`: why it could not be read. */
  resultsFailed: string
  /** `{profile}` coded: over its table. */
  profile: string
  /** Before the events a profile gathers. */
  episodes: string
  /** The columns of what was coded. */
  field: string
  codes: string
  origin: string
  basis: string
  /** A value the tool was sent no code for. */
  unknown: string
  /** Where a coded value came from (see OrientationOrigin). */
  originSaid: string
  originStated: string
  originDrawn: string
}

export const caseAnalysisMessages = Messages.catalog<CaseAnalysisMessages>({
  en: () => import("./CaseAnalysisMessages_en.js").then(module => module.caseAnalysisMessages_en),
  fr: () => import("./CaseAnalysisMessages_fr.js").then(module => module.caseAnalysisMessages_fr),
  es: () => import("./CaseAnalysisMessages_es.js").then(module => module.caseAnalysisMessages_es),
  it: () => import("./CaseAnalysisMessages_it.js").then(module => module.caseAnalysisMessages_it)
})
