/**
 * The events an `<rr0-interview-editor>` sends, named apart from the element so that the case editor can listen for them without loading it: most
 * cases have no interview, and the element (see InterviewEditorElement) is fetched only when one is shown.
 */

/** Sent, and bubbling, each time the interview is edited: what changed is the event the element holds, in place; for the transcript, its text is in `detail.text`. */
export const INTERVIEW_CHANGE_EVENT = "interviewchange"

/**
 * Sent, and bubbling, when the reader follows a passage of the dialogue to the moment of the observation it tells of: `detail` is the `sighting` (the
 * `id` of the observer's account, or the interview's own when the passage names none) and `at`, in seconds since the beginning of the observation.
 */
export const INTERVIEW_SEEK_EVENT = "interviewseek"

/**
 * Sent, and bubbling, when the author asks to link a turn to the value of the observation it states (see ValueSource.said): `detail` is the turn's
 * `segment` index, the words selected in it (`range`), the moments it is linked to (`refs`, the observation shown at the first), and what is said in it (`quote`). Offered only
 * where a host does it (see InterviewEditorElement.linksValues).
 */
export const INTERVIEW_LINK_VALUE_EVENT = "interviewlinkvalue"

/** A value of an observation a turn is the source of, as the host names it (see InterviewEditorElement.valueLinks). */
export interface InterviewValueLink {
  segment: number
  /** The words of the turn it rests on, as `[from, to)` character offsets; none for the whole turn. */
  range?: [number, number]
  /** The value, as the observation's editor names it ("Orientation · A"). */
  label: string
  /** Shows the value in its observation. */
  open(): void
  /** Takes the turn away from what the value rests on. */
  unlink?(): void
}

/** What a link to a value asks (see INTERVIEW_LINK_VALUE_EVENT). */
export interface InterviewLinkValue {
  segment: number
  /** The words selected, as `[from, to)` character offsets in the turn's text; none for the whole turn. */
  range?: [number, number]
  refs: { sighting?: string, at: number }[]
  quote: string
}

/**
 * Sent, and bubbling, when the author asks that a questionnaire's answers be set in the witness's observation (see QuestionnaireFeed): `detail` holds
 * the interview's `event` and its transcript `json`; the host that does it calls `detail.report` with how many values it set.
 */
export const QUESTIONNAIRE_FEED_EVENT = "questionnairefeed"

/**
 * Sent, and bubbling, when the witness asks that their filled questionnaire be sent to whom it is for (see SealRecipient.email): the host sends the
 * case, every file of it, through the device's sharing, else saves it and prepares a message in the witness's mail, and says which by `report`.
 */
export const QUESTIONNAIRE_SEND_EVENT = "questionnairesend"

/** What a send asks (see QUESTIONNAIRE_SEND_EVENT): where to, the message's subject and body (`{file}` the case's file), and what to say once done. */
export interface QuestionnaireSend {
  email?: string
  subject: string
  body: string
  /** Added to a message prepared in the mail, which cannot attach the case itself: to attach `{file}`, just saved. */
  attach: string
  report(outcome: "shared" | "prepared" | "failed", detail: string): void
}
