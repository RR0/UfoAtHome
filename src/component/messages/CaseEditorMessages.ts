import type { InputFileMessages } from "../InputFileElement.js"
/** What the case editor says — see CaseEditorElement. */
export interface CaseEditorMessages extends InputFileMessages {
  /** What the picker of the case's events is called: its options are the accounts, the readings and the interviews. */
  event: string
  /** Before the name of an observer, in the picker: "Observation of Q. B." */
  accountOf: string
  /** Before the name of the interview, in the link from a moment of the observation to the passage that tells of it: "Reported in Interview of Q. B." */
  passagesHeading: string
  /** Before the name of the witness interviewed: "Interview of Q. B." */
  interviewOf: string
  /** What an observation with no title shows in its place, to have its author give it one: "Sighting title". */
  observationTitle: string
  /** With `{n}`: an interview whose case gives no title. */
  untitledInterview: string
  deleteInterviewQuestion: string
  untitledReading: string
  /** What the observation shows over it when it was opened from an interview's link to one of its moments, and the way back. */
  citedMoment: string
  backToInterview: string
  openEvent: string
  /** A reading's kind, on its pill; and how many readings an account has. */
  kindReading: string
  readingsCount: string
  /** The filter over the list: one button per kind of event the case holds, named in the plural. */
  kindObservations: string
  kindReadings: string
  kindInterviews: string
  /** Before the authors a card names: "Interpretation of X and Y by Z". */
  byAuthor: string
  readingBy: string
  /** Between the last two events a card names, where it names several: "Interpretation of A and B". */
  linkAnd: string
  /** What a reading's findings come to (see ReadingVerdict), as said on its card. */
  readingVerdict: { incompatible: string, unsettled: string, compatible: string }
  /** How each test of a reading came out, said to whoever cannot see its mark. */
  findingOutcome: { holds: string, fails: string, untested: string }
  /** What a failed test was set against. */
  findingAgainst: { established: string, supposed: string }
  untitledObservation: string
  deleteRecording: string
  /** What cloning an event of the case does, on the button beside its removal. */
  /** The "+" of an event's card: what it is, then what it adds (a copy, a reading of it, an interview showing it, titled from `{title}`). */
  eventMore: string
  cloneEvent: string
  cloneChoice: string
  readThisEvent: string
  presentEvent: string
  presentationTitle: string
  /** Freezing an event, and thawing it: on the padlock beside the clone (see CaseEventJson.sealed). */
  freezeEvent: string
  unfreezeEvent: string
  /** On a frozen event's card, and why its removal is refused while it is frozen. */
  sealedChip: string
  deleteFrozen: string
  /** Over a frozen event's editor, which takes nothing typed into it, and what thaws it from there. */
  frozenNote: string
  thawButton: string
  /** On the padlock and over the editor of a reconstruction shown to the witness, which cannot be thawed (see CaseEventJson.shows). */
  thawShown: string
  frozenShownNote: string
  deleteReadingQuestion: string
  deleteObservationQuestion: string
  deleteRefused: string
  titleField: string
  authorField: string
  /** Who made a reading: an investigator, as a witness is who gave an account and an interviewer who held an interview. */
  investigatorField: string
  /** The dialog of the + button: it adds an event of the case, of the type chosen in it. */
  addTitle: string
  kindField: string
  kindObservation: string
  kindInterview: string
  /** The observer an interview is held with. */
  witnessField: string
  interviewerField: string
  /** What an interview is held through (see InterviewMedia). */
  mediumField: string
  /** The title of an event that is not a reading: the one of a reading is called "Title of the interpretation". */
  plainTitleField: string
  sourceField: string
  sourceBlank: string
  sourceFile: string
  observerField: string
  fileField: string
  loadFailed: string
  isACase: string
  ok: string
  cancel: string
  showRender: string
  caseHeading: string
  caseSummary: string
  /** The (i) of the event on show, and the link in it that lists what its scene owes to others. */
  eventInfo: string
  eventCredits: string
  caseId: string
  /** With `{id}`. */
  idDuplicated: string
  /** With `{id}`. */
  readingUnresolved: string
  /** With `{id}`: a reconstruction an interview shows that is not frozen. */
  shownUnsealed: string
  caseTitle: string
  /** Said by a title written where it is shown (the case's, an interview's), hovered. */
  titleHint: string
  caseTime: string
  /** The case editor's two groups, as the recording's editor has its own: the events, and the file `case.json` as text. */
  eventsTab: string
  fileTab: string
  /** The tab of what bears on the whole case: its readings compared, the hypotheses weighed, the tools of modules, its report (see CaseAnalysisElement). */
  analysisTab: string
  importFile: string
  fileNotACase: string
  /** A file in a version of its format this engine does not read (see FormatVersion). `{found}` is the version it states, `{supported}` the newest read. */
  formatVersionError: string
  /** Said while the text of the file is not a case the editor can read: the case keeps the last text it understood. */
  fileInvalid: string
  fileLoading: string
  add: string
  addHint: string
  interpretationOf: string
  readingOf: string
  onDate: string
  inYear: string
  readingUndated: string
  /** A colon as the language writes one between a heading and what follows it (French puts a no-break space before it). */
  colon: string
  /** A quotation as the language marks one, `{text}` standing for it. */
  quoted: string
  interpretationOfNone: string
  /** What sets each reading under the observation it reads, or back in the order of time (the reader has the same, see CaseMessages). */
  /** The field over the list of the case's events that keeps only those whose words hold what is typed in it: its placeholder. */
  searchEvents: string
  /** Under that field, when no event holds what is typed. */
  noEventFound: string
  groupReadings: string
  /** The grip between the history and what is open beside it: dragged, or moved with the arrows; double-clicked, back to its width. */
  resizeColumns: string
  /** Over what a reading set under an observation reads besides it. */
  alsoAbout: string
  foldReadings: string
  unfoldReadings: string
  exportButton: string
  /** What is edited, read as a reader sees it (see ReadEditSwitch). */
  readButton: string
  readTitle: string
  exportTitle: string
  exportAlso: string
  unsavedChanges: string
  discardQuestion: string
  discardTitle: string
  discardOk: string
  saveFailed: string
  caseOnlyOnExit: string
  saveBeforeLeaving: string
  quit: string
  leaveQuestion: string
  leaveOk: string
}
