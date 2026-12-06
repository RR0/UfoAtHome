import type { InterpretationJson } from "./Interpretation.js"
import type { RecordingIssue } from "../persistence/RecordingIssue.js"

/**
 * What a body is shaped like when its file does not say.
 *
 * A body has to have a model: every part of the player and the editor reads one. A file that leaves
 * it out (a draft that only knew the size the observer gave, say) gets the ellipsoid at that size —
 * the bounding shape the renderer already holds while a model loads, so nothing is drawn that the
 * file did not imply — and an issue that says so, rather than a scene that stops loading.
 */
export class BodyModels {

  /** What `{ "id": "ellipsoid" }` stands in for: no shape said. */
  static readonly UNSAID = { id: "ellipsoid" } as const

  /** `interpretation` with a model on every body, each one filled in said in `issues`. */
  static completed(interpretation: InterpretationJson | undefined, issues: RecordingIssue[]): InterpretationJson | undefined {
    const bodies = interpretation?.bodies
    if (!Array.isArray(bodies) || bodies.every(body => body?.model)) {
      return interpretation
    }
    return {
      ...interpretation!,
      bodies: bodies.map((body, index) => {
        if (body?.model) return body
        issues.push({ kind: "defaulted", path: `interpretation.bodies.${index}.model`, expected: JSON.stringify(BodyModels.UNSAID) })
        return { ...body, model: { ...BodyModels.UNSAID } }
      })
    }
  }
}
