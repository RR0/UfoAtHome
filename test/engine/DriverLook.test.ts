import { describe, expect, it } from "vitest"
import { DriverLook } from "../../src/engine/place/DriverLook.js"
import { Gait } from "../../src/engine/place/Gait.js"
import { Sighting } from "../../src/engine/model/Sighting.js"
import type { DecorObject } from "../../src/engine/model/Decor.js"
import { localMetersToGeo } from "../../src/render3d/terrain/GeoProjection.js"

const LAT = 48
const LNG = 2

/** A drive at 10 m/s: north for 5 s, then a bend to the right over 3 s, then east. `lookOffDeg` is how far off the road the look is stated. */
function drive(options: { kind?: "vehicle" | "aircraft", seated?: boolean, lookOffDeg?: number, speed?: number } = {}): Sighting {
  const { kind = "vehicle", seated = true, lookOffDeg = 0, speed = 10 } = options
  const sighting = Sighting.create(undefined, [{ lat: LAT, lng: LNG }])
  let east = 0
  let north = 0
  for (let t = 0; t <= 14_000; t += 250) {
    const headingDeg = Math.min(90, Math.max(0, (t - 5000) / 3000 * 90))
    const at = localMetersToGeo(east, -north, LAT, LNG)
    sighting.observerTrack.addKeyframe(t, { lat: at.lat, lng: at.lng, elevationM: 0, headingDeg: (headingDeg + lookOffDeg + 360) % 360, pitchDeg: 0, fovDeg: 60 })
    east += Math.sin(headingDeg * Math.PI / 180) * speed / 4
    north += Math.cos(headingDeg * Math.PI / 180) * speed / 4
  }
  sighting.decor = [{ id: "ride", kind, eastM: 0, northM: 0, ...(seated ? { observerSide: "front-left" } : {}) } as DecorObject]
  return sighting
}

describe("DriverLook", () => {
  it("looks straight down a straight road", () => {
    expect(Math.abs(DriverLook.yawAt(drive(), 2000))).toBeLessThan(0.5)
    expect(Math.abs(DriverLook.yawAt(drive(), 11_000))).toBeLessThan(0.5)
  })

  it("turns into a bend before the car does, to the side the road goes", () => {
    const sighting = drive()
    expect(DriverLook.yawAt(sighting, 4400)).toBeGreaterThan(3)
    expect(DriverLook.yawAt(sighting, 6000)).toBeGreaterThan(10)
  })

  it("moves without a jump", () => {
    const sighting = drive()
    for (let t = 0; t < 14_000; t += 50) expect(Math.abs(DriverLook.yawAt(sighting, t + 50) - DriverLook.yawAt(sighting, t))).toBeLessThan(1.5)
  })

  it("leaves a look stated elsewhere than on the road as it is stated", () => {
    expect(DriverLook.yawAt(drive({ lookOffDeg: -60 }), 6000)).toBe(0)
  })

  it("adds nothing on foot, in an aircraft, or in a vehicle standing still", () => {
    expect(DriverLook.yawAt(drive({ seated: false }), 6000)).toBe(0)
    expect(DriverLook.yawAt(drive({ kind: "aircraft" }), 6000)).toBe(0)
    expect(DriverLook.yawAt(drive({ speed: 0 }), 6000)).toBe(0)
  })

  it("adds nothing to a camera, whose picture shows where it pointed", () => {
    const sighting = drive()
    sighting.instrumentId = "slr-35mm-50"
    expect(sighting.instrumentAt(6000).detailUm).toBeDefined()
    expect(DriverLook.yawAt(sighting, 6000)).toBe(0)
  })

  it("is part of what the body does to the view, paused or not, but where an author sets the look", () => {
    const sighting = drive()
    expect(Gait.bodyAt(sighting, 6000, true).yawDeg).toBeCloseTo(DriverLook.yawAt(sighting, 6000), 6)
    expect(Gait.bodyAt(sighting, 6000, true, true).yawDeg).toBe(0)
  })
})
