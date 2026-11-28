import type { SceneReference } from "../../engine/model/Reference.js"
import type { Sighting } from "../../engine/model/Sighting.js"
import type { SaidText } from "../../engine/model/SaidText.js"
import { SightingShapes } from "../../engine/persistence/SightingShapes.js"
import { createOval } from "../../engine/shape/Shape.js"
import { TrackShapes } from "../../engine/video/TrackShapes.js"
import { seriesColour } from "./SpectrumChart.js"
import type { VideoAnalysisResult } from "./VideoAnalysisElement.js"

/**
 * Adds the objects followed in a video reference to the account a recording holds: a shape per object, in the colour the analysis drew it
 * in, aimed where its pixels point at each instant sampled (see TrackShapes), the shapes then drawn as a recording read from a file is
 * (SightingShapes.toBounds, toPosition), and grouped when there are several, so that one id says them all. Loaded with the analysis.
 *
 * @returns how many shapes were added.
 */
export function addTracksToAccount(sighting: Sighting, reference: SceneReference, result: VideoAnalysisResult, ids: readonly string[],
                                   titleOf: (label: string) => SaidText): number {
  const shapes = TrackShapes.of(result.tracks, result.measures, reference, result.width, result.height).filter(shape => shape.keys.length > 0)
  shapes.forEach((shape, k) => {
    const oval = createOval({ x: 0, y: 0, width: 1, height: 1 }, seriesColour(k, false))
    const title = titleOf(shape.label)
    for (const key of shape.keys) {
      sighting.timeline.addKeyframe(key.t, [{ sourceId: ids[k], shape: { ...oval, title, aim: key.aim, angular: key.angular } }])
    }
  })
  const added = ids.slice(0, shapes.length)
  if (added.length > 1) sighting.timeline.group(added)
  const last = Math.max(0, ...shapes.flatMap(shape => shape.keys.map(key => key.t)))
  if (last > sighting.timeline.duration) sighting.timeline.setSpan(last)
  SightingShapes.toBounds(sighting)
  SightingShapes.toPosition(sighting)
  return shapes.length
}
