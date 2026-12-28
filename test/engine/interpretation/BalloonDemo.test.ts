import { expect, test } from "vitest"
import dusk from "../../../public/demo-data/sky-test-balloons-dusk.json"
import { BodyConfrontation } from "../../../src/engine/interpretation/BodyConfrontation.js"
import { BodyPlacement } from "../../../src/engine/interpretation/BodyPlacement.js"
import { resolveObserverPoseAt } from "../../../src/engine/model/Sighting.js"
import { fromSightingJson, type SightingRecordingJson } from "../../../src/engine/persistence/sightingJson.js"
import { BalloonFlight } from "../../../src/modules/interpretations/balloons/BalloonFlight.js"

test("the dusk demo resolves each sunlit point, follows its drift and returns to the wide field", () => {
  const sighting = fromSightingJson(dusk as unknown as SightingRecordingJson)
  const eye = { eastM: 0, northM: 0, upM: BodyPlacement.EYE_HEIGHT_M }
  const pose = (t: number) => resolveObserverPoseAt(sighting, t)!
  expect(sighting.sway).toBe(0)
  expect(pose(21000).fovDeg).toBe(pose(0).fovDeg)
  for (const [id, start] of [["stratospheric", 5000], ["weather", 14500]] as const) {
    const flight = sighting.interpretation!.balloons!.find(each => each.id === id)!
    const [body] = BalloonFlight.bodiesOf(flight)
    const path = new BodyPlacement(body, { heightAt: () => 0 }, () => eye)
    for (let t = start; t <= start + 1500; t += 250) {
      const { aim, angular } = BodyConfrontation.projectionOf(path.at(t)!, eye)!
      const view = pose(t)
      expect(Math.abs(view.headingDeg! - aim.azimuthDeg)).toBeLessThan(view.fovDeg / 8)
      expect(Math.abs(view.pitchDeg - aim.altitudeDeg)).toBeLessThan(view.fovDeg / 8)
      expect(angular.widthDeg / view.fovDeg).toBeGreaterThan(0.1)
      expect(angular.heightDeg / view.fovDeg).toBeLessThan(0.6)
    }
  }
})
