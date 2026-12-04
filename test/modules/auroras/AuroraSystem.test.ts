import { describe, expect, test } from "vitest"
import { AuroralHeights, AuroraSighting } from "../../../src/modules/sky-events/auroras/Aurora.js"
import type { AuroraView } from "../../../src/modules/sky-events/auroras/Aurora.js"
import { AuroraSystem } from "../../../src/modules/sky-events/auroras/AuroraSystem.js"

const TROMSO = { lat: 69.65, lng: 18.96, heightM: 0 }
const night: [number, number, number] = [0, -0.5, -0.866]

const viewOf = (kp: number): AuroraView =>
  AuroraSighting.viewAt({ id: "a", kp }, 0, TROMSO, new Date("2024-05-10T22:00:00Z"), night)!

describe("AuroraSystem.footRange", () => {
  test("takes in the diffuse band and every arc, at every hour", () => {
    const view = viewOf(3)
    const [low, high] = AuroraSystem.footRange(view)!
    const reach = 0.75 + 5 * AuroralHeights.ARC_THICKNESS_DEG
    expect(low).toBeLessThanOrEqual(view.edgeDeg - 1)
    expect(high).toBeGreaterThanOrEqual(view.edgeDeg + 8 + view.widthDeg + 1.5)
    for (const arc of view.arcs) {
      expect(low).toBeLessThanOrEqual(view.edgeDeg + arc.offsetDeg - reach)
      expect(high).toBeGreaterThanOrEqual(view.edgeDeg + 8 + arc.offsetDeg + reach)
    }
  })

  test("reaches far equatorward of the edge for a storm's red", () => {
    const view = viewOf(8)
    expect(view.redKR).toBeGreaterThan(0)
    expect(AuroraSystem.footRange(view)![0]).toBeLessThanOrEqual(view.edgeDeg - 1 - 18)
  })

  test("is nothing when nothing gives off light", () => {
    const view = { ...viewOf(3), diffuseKR: 0, redKR: 0, arcs: [] }
    expect(AuroraSystem.footRange(view)).toBeUndefined()
  })
})
