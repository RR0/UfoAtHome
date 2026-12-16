import { CaseFile } from "../persistence/caseJson.js"
import type { CaseEventJson, CaseJson } from "../persistence/caseJson.js"
import type { InterviewJson } from "../persistence/interviewJson.js"
import type { OrientationAccount, OrientationRequest } from "./OrientationProvider.js"
import { RecordingDigest } from "./RecordingDigest.js"

/** How the host of a case gives what a request is made of: each read where it is, as it stands (an editor's, as it is being edited). */
export interface OrientationReads {
  /** The recording an observation of the case lists, as in its file; undefined when it cannot be read. */
  recording(event: CaseEventJson): Promise<object | undefined>
  /** The transcript an interview of the case lists; undefined when it cannot be read. */
  interview(event: CaseEventJson): Promise<InterviewJson | undefined>
}

/** What a statistical orientation tool is sent for a case (see OrientationProvider): its observations, and the interviews held with their witnesses. */
export class OrientationRequests {

  /**
   * The request for `json`: one account per observation of the case that has an id (a reading is not an account: it reads one), with the
   * interviews held with its witness. An observation whose recording cannot be read is left out, and named in `unread`.
   */
  static async of(json: CaseJson, reads: OrientationReads): Promise<{ request: OrientationRequest, unread: string[] }> {
    const events = json.events ?? []
    const observations = events.filter(event => event.eventType === CaseFile.SIGHTING_EVENT && event.interpretationOf === undefined && event.id !== undefined)
    const interviews = events.filter(event => event.eventType === CaseFile.INTERVIEW_EVENT)
    const unread: string[] = []
    const accounts = (await Promise.all(observations.map(async (event): Promise<OrientationAccount | undefined> => {
      const recording = await reads.recording(event).catch(() => undefined)
      if (!recording) {
        unread.push(event.id!)
        return undefined
      }
      const held = interviews.filter(interview => [interview.interviewOf].flat().includes(event.id))
      const transcripts = await Promise.all(held.map(async interview => ({ interview, json: await reads.interview(interview).catch(() => undefined) })))
      return {
        event: event.id!, recording, digest: await RecordingDigest.of(recording), ...(event.sealed ? { sealed: true } : {}),
        interviews: transcripts.filter((held): held is { interview: CaseEventJson, json: InterviewJson } => held.json !== undefined)
          .map(({ interview, json }) => ({ ...(interview.id !== undefined ? { id: interview.id } : {}), json }))
      }
    }))).filter((account): account is OrientationAccount => account !== undefined)
    return { request: { ...(json.id !== undefined ? { case: json.id } : {}), accounts }, unread }
  }

  /** The digest of each account of `request`, by its event: what a result is checked against (see Orientation.stale). */
  static digests(request: OrientationRequest): Map<string, string> {
    return new Map(request.accounts.map(account => [account.event, account.digest]))
  }
}
