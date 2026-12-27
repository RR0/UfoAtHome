import { SaidTexts } from "../../../src/engine/model/SaidText.js"
import { REENTRY_KIND } from "../../../src/modules/sky-events/reentries/reentryKind.js"
import { reentryKindMessages_fr } from "../../../src/modules/sky-events/reentries/messages/ReentryKindMessages_fr.js"
import { describe, expect, test } from "vitest"
import { Vector3 } from "three"
import { horizontalToCartesian } from "../../../src/render3d/skyColors.js"
import type { SkyEventFrame } from "../../../src/modules/sky-events/SkyEventKind.js"
import type { ReentryFragmentView, ReentryJson, SkyPoint } from "../../../src/modules/sky-events/reentries/Reentry.js"
import { ReentrySystem } from "../../../src/modules/sky-events/reentries/ReentrySystem.js"
import { ReentryDust } from "../../../src/modules/sky-events/reentries/ReentryDust.js"
import { ReentrySimulation } from "../../../src/modules/sky-events/reentries/ReentrySimulation.js"

const direction = (point: SkyPoint) => new Vector3().copy(horizontalToCartesian(point.altitudeDeg, point.azimuthDeg, 1))
const train = [359, 1, 3, 5].map((azimuthDeg, i) => ({ azimuthDeg, altitudeDeg: 35, distanceKm: 100 + i * 10 }))
const view: ReentryFragmentView = {
  reentryId: "entry", fragmentId: "piece", head: train[0], magnitude: 0, fade: 1, color: "#ffffff",
  train, trainMagnitudes: [0, 0, 0, 0], trainFraction: 0.8, trainRadiusM: 10, trainLightRatio: 0.1
}
const between = (i: number) => direction(train[i]).add(direction(train[i + 1])).normalize()

describe("Re-entry hover", () => {
  test("keeps all measurements in the Alt description, with magnitude only for a head", () => {
    const event = { id: "entry", title: "Zond IV", track: [], fragments: [] }
    const label = (detail: unknown) => REENTRY_KIND.describe!(event, { id: event.id, detail }, {
      texts: reentryKindMessages_fr, said: new SaidTexts(["fr"]), name: event.title, distance: String
    })
    for (const [fragmentId, name] of [["piece", "Zond IV"], ["piece.1", "Fragment"]]) {
      const head = label({ part: "head", view: { ...view, fragmentId }, magnitude: -3 })
      expect(head.name).toBe(name)
      expect(head.detail).toContain("mag -3")
      expect(head.detail).toContain("km")
    }
    for (const [part, name] of [["train", "Traînée lumineuse"], ["dust", "Panache de poussières"]]) {
      const trail = label({ part, position: train[1] })
      expect(trail.name).toBe(name)
      expect(trail.detail).toContain("Zond IV")
      expect(trail.detail).toContain("110")
      expect(trail.detail).not.toContain("mag")
    }
  })

  test("interpolates along a train across north, even inside the search radius of a head", () => {
    const system = new ReentrySystem()
    try {
      system.set([view], 6, () => 1, () => [1, 1, 1], 0.0001)
      const pick = (aim: Vector3) => system.pick(aim, Math.cos(0.03), 0.001)
      expect(pick(direction(train[0]))?.part).toBe("head")
      const hit = pick(between(0))
      expect(hit?.part).toBe("train")
      if (hit && hit.part !== "head") {
        expect(hit.position.distanceKm).toBeCloseTo(105)
        expect(hit.reentryId).toBe(view.reentryId)
      }
      expect(pick(between(0).negate())).toBeUndefined()
      expect(pick(direction({ ...train[1], altitudeDeg: 45 }))).toBeUndefined()
    } finally {
      system.dispose()
    }
  })

  test("allows a detached train but neither an unlit gap nor a stale hit after a seek", () => {
    const system = new ReentrySystem()
    try {
      const pick = (i: number) => system.pick(between(i), Math.cos(0.001), 0.001)
      system.set([{ ...view, head: { ...view.head } }], 6, point => point === train[0] || point === train[3] ? 1 : 0,
        () => [1, 1, 1], 0.0001)
      expect(system.count).toBe(0)
      expect(pick(0)?.part).toBe("train")
      expect(pick(1)).toBeUndefined()
      expect(pick(2)?.part).toBe("train")
      system.set([], 6, () => 1, () => [1, 1, 1], 0.0001)
      expect(pick(2)).toBeUndefined()
    } finally {
      system.dispose()
    }
  })

  test("identifies each drifting plume after extinction and forgets it in shadow or before deposition", () => {
    const sim = new ReentrySimulation()
    const frame = {
      observer: { lat: 0.1, lng: 0, heightM: 0 }, pixelRad: 0.0001, relativeScale: 1,
      sun: { magnitude: -26.74, altitudeDeg: 60, azimuthDeg: 150 },
      air: { transmittanceFromSpace: () => [1, 1, 1] }, transmittanceFromSpace: () => [1, 1, 1],
      cloudTransmission: () => 1, lightFrom: () => {}, glareFrom: () => {}
    } as unknown as SkyEventFrame
    const events: ReentryJson[] = [-1, 1].map(side => ({
      id: String(side), fragments: [],
      track: [0, 2000].map(t => ({ t, lat: 0, lng: side * (0.1 + t / 20000), altitudeKm: 30 })),
      dust: [0, 2000].map(t => ({ t, widthM: 200, opticalDepth: 0.1, riseMS: 30 })),
      dustWind: [{ heightM: 30000, eastMS: 40, northMS: -30 }]
    }))
    const aim = (event: ReentryJson) => direction(ReentryDust.columns(event, 50000, frame)[0][8].position)
    const pick = (ray: Vector3) => sim.pick(new Vector3(), ray, { toleranceRad: 0.0001, nearestCos: 1, skyLightTowards: () => 0 })
    try {
      sim.update(events, 50000, frame)
      expect(sim.drawnCount).toBe(0)
      expect(sim.hasPickTargets).toBe(true)
      for (const event of events) expect(pick(aim(event))).toMatchObject({ id: event.id, detail: { part: "dust" } })
      expect(pick(aim(events[0]).negate())).toBeUndefined()
      sim.update(events, 50000, { ...frame, cloudTransmission: () => 0 })
      expect(pick(aim(events[0]))).toBeUndefined()
      sim.update(events, 50000, frame)
      sim.update(events, 0, frame)
      expect(sim.hasPickTargets).toBe(false)
      expect(pick(aim(events[0]))).toBeUndefined()
    } finally {
      sim.dispose()
    }
  })
})
