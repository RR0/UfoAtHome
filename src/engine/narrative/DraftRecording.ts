import type { SightingRecordingJson } from "../persistence/sightingJson.js"
import type { DecorObject } from "../model/Decor.js"
import { DEFAULT_BUILDING_FLOORS, defaultWindows, hasWindows } from "../model/Decor.js"

/**
 * Turns what a provider proposes into something the editor can actually load.
 *
 * A draft states what the observer said, never how it is painted: a shape's angle, direction and name, and no pixel box,
 * transparency or halo scale, which would be canvas coordinates made up for a sighting nobody drew. Its shapes need nothing from
 * here: loading completes them (see KeyframeCompletion). Its decor objects do, below.
 */
export class DraftRecording {

  /** `draft` with every decor object completed, ready for fromSightingJson. */
  static loadable(draft: Partial<SightingRecordingJson>): Partial<SightingRecordingJson> {
    // The shapes go as stated: loading completes them (see KeyframeCompletion), holding from one keyframe to the next what a later
    // one leaves out, and giving a first appearance a box that asserts nothing. Completed here, keyframe by keyframe, every later
    // keyframe got that box and the default colour, and lost what the first had said of the shape's size and paint.
    return draft.decor ? { ...draft, decor: draft.decor.map((object, index) => DraftRecording.decor(object, index)) } : draft
  }

  /**
   * A decor object with what it cannot be drawn without.
   *
   * `id` and `kind` have no defaults in the model because nothing ever created one without them; a
   * draft can. The PLACEMENT is deliberately left exactly as stated, including 0,0 — which looks
   * like a mistake and is not: an object the observer is inside carries `observerSide`, and the
   * renderer then seats the camera within it (see DecorSystem.occupantView), so a car at the
   * observer's own position is a car around them rather than one drawn on the lens. Nudging it clear
   * would move the vehicle out from under its own driver.
   *
   * The WINDOWS are the reason this matters. A side absent from `windows` has no opening there at
   * all, so a vehicle drafted without the field is a sealed box — and a observer seated inside one
   * sees grey where the sky should be, which is exactly what the first real draft rendered. The
   * editor's own Add never had the problem because it spreads defaultWindows in; a draft has no
   * business inventing per-side opacities, so it gets the same defaults rather than a question.
   */
  private static decor(object: DecorObject, index: number): DecorObject {
    const kind = object.kind ?? "vehicle"
    return {
      ...(hasWindows(kind) ? { windows: defaultWindows(kind) } : {}),
      ...(kind === "building" ? { floors: DEFAULT_BUILDING_FLOORS } : {}),
      ...object,
      id: object.id ?? `decor-${index + 1}`,
      kind,
      eastM: object.eastM ?? 0,
      northM: object.northM ?? 0
    }
  }
}
