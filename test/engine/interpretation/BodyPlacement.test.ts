import { describe, expect, it } from "vitest"
import { BodyPlacement } from "../../../src/engine/interpretation/BodyPlacement.js"
import type { Ground, LocalPoint } from "../../../src/engine/interpretation/BodyPlacement.js"
import type { BodyJson } from "../../../src/engine/interpretation/Interpretation.js"

const flat: Ground = { heightAt: () => 0 }
/** Rising one metre every ten metres northwards. */
const slope: Ground = { heightAt: (_east, north) => Math.max(0, north) / 10 }
const eyeAtOrigin = (ground: Ground) => (): LocalPoint => ({ eastM: 0, northM: 0, upM: ground.heightAt(0, 0) + BodyPlacement.EYE_HEIGHT_M })

const craft = (track: BodyJson["track"]): BodyJson => ({ id: "craft", model: { id: "ellipsoid" }, track })

describe("BodyPlacement", () => {
  it("stands a body stated in the world where it says, its centre half its height above the ground", () => {
    const placement = new BodyPlacement(craft([{ t: 0, eastM: 10, northM: 20, onGround: true, sizeM: { widthM: 4, lengthM: 4, heightM: 2 } }]), flat, eyeAtOrigin(flat))
    expect(placement.at(0)).toMatchObject({ eastM: 10, northM: 20, upM: 1 })
  })

  it("counts its altitudes from the ground where it says, not from the ground at the origin: a lantern let go up a slope starts on it", () => {
    const lantern = { ...craft([{ t: 0, eastM: 0, northM: 20, altitudeM: 0, sizeM: { widthM: 0.6, lengthM: 0.6, heightM: 1 } }]), altitudeFrom: { eastM: 0, northM: 20 } }
    expect(new BodyPlacement(lantern, slope, eyeAtOrigin(slope)).at(0)!.upM).toBeCloseTo(2.5, 1)
    expect(new BodyPlacement(craft(lantern.track), slope, eyeAtOrigin(slope)).at(0)!.upM).toBeCloseTo(0.5, 6)
    // Drifting up the slope a metre above where it was let go, it rides over the ground there rather than through it.
    const drifting = { ...craft([{ t: 0, eastM: 0, northM: 20, altitudeM: 1, sizeM: { widthM: 0.6, lengthM: 0.6, heightM: 1 } }, { t: 1000, eastM: 0, northM: 60, altitudeM: 1 }]), altitudeFrom: { eastM: 0, northM: 20 } }
    expect(new BodyPlacement(drifting, slope, eyeAtOrigin(slope)).at(1000)!.upM).toBeCloseTo(6.5, 1)
  })

  it("brakes before it stands, and sets off gradually, being where the track says at the instants it says", () => {
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 0, altitudeM: 50 }, { t: 10_000, eastM: 100, northM: 0, altitudeM: 50 }, { t: 20_000, eastM: 100, northM: 0, altitudeM: 50 },
      { t: 24_000, eastM: 100, northM: 0, altitudeM: 90 }
    ]), flat, eyeAtOrigin(flat))
    const at = (t: number) => placement.at(t)!
    expect([at(0).eastM, at(10_000).eastM, at(15_000).eastM]).toEqual([0, 100, 100])
    expect(at(10_000).eastM - at(9900).eastM).toBeLessThan(0.1)
    expect(at(20_100).upM - at(20_000).upM).toBeLessThan(0.1)
    expect(at(24_000).upM).toBeCloseTo(90.5, 6)
  })

  it("leaves somebody walking at the pace of their steps", () => {
    const walker = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 0, onGround: true }, { t: 4000, eastM: 5, northM: 0, onGround: true }, { t: 8000, eastM: 5, northM: 0, onGround: true }
    ]), flat, eyeAtOrigin(flat))
    expect(walker.at(3000)!.eastM).toBeCloseTo(3.75, 9)
  })

  it("plays its model's movements where the track says: blended, held, and at nought before stated", () => {
    // Valensole's departure: the pivot drawn up, then the legs turning, the craft still on the ground.
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 90, onGround: true },
      { t: 246000, motions: { "pivot-retract": 0 } },
      { t: 248000, motions: { "pivot-retract": 1, "legs-turn": 0 } },
      { t: 250000, motions: { "legs-turn": 1 } },
      // A keyframe that moves the body says nothing about its movements, which go on turning.
      { t: 254000, eastM: 0, northM: 80, altitudeAboveGroundM: 5 },
      { t: 262000, motions: { "legs-turn": 7 } }
    ]), flat, eyeAtOrigin(flat))
    expect(placement.at(100000)?.motions).toEqual({ "pivot-retract": 0, "legs-turn": 0 })
    expect(placement.at(247000)?.motions?.["pivot-retract"]).toBeCloseTo(0.5, 9)
    expect(placement.at(249000)?.motions).toMatchObject({ "pivot-retract": 1, "legs-turn": 0.5 })
    expect(placement.at(256000)?.motions?.["legs-turn"]).toBeCloseTo(4, 9)
    // A keyframe that states only movements leaves the body where it stood.
    expect(placement.at(247000)?.northM).toBe(90)
  })

  it("switches each named light on its own, and leaves an unnamed one to the body's luminance", () => {
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 90, altitudeAboveGroundM: 20, lights: { steady: 2000, red: 3000 } },
      { t: 499, lights: { red: 3000 } },
      { t: 500, lights: { red: 0 } },
      { t: 2000, lights: { rear: 0 } },
      { t: 3000, lights: { rear: 1000 } }
    ]), flat, eyeAtOrigin(flat))
    // Before a light is first named it is left out, not put out.
    expect(placement.at(100)?.lights).toEqual({ steady: 2000, red: 3000 })
    // Two keyframes a millisecond apart switch it.
    expect(placement.at(600)?.lights?.red).toBe(0)
    expect(placement.at(2500)?.lights?.rear).toBeCloseTo(500, 9)
    expect(placement.at(9000)?.lights).toEqual({ steady: 2000, red: 0, rear: 1000 })
  })

  it("names no lights when its track names none", () => {
    expect(new BodyPlacement(craft([{ t: 0, eastM: 0, northM: 5, onGround: true }]), flat, eyeAtOrigin(flat)).at(0)?.lights).toBeUndefined()
  })

  it("does not exist before its first keyframe, and stays as its last one left it", () => {
    const placement = new BodyPlacement(craft([{ t: 1000, eastM: 0, northM: 5, onGround: true }]), flat, eyeAtOrigin(flat))
    expect(placement.at(999)).toBeUndefined()
    expect(placement.at(50000)?.northM).toBe(5)
  })

  // The rule the whole relief work was for: a body on the ground stands on the ground there, and
  // the uphill edge of its footprint decides, not its centre.
  it("stands a grounded body on the highest point under its footprint", () => {
    const placement = new BodyPlacement(craft([{ t: 0, eastM: 0, northM: 20, onGround: true, sizeM: { widthM: 2, lengthM: 4, heightM: 2 } }]), slope, eyeAtOrigin(slope))
    // Ground is 2 m at its centre and 2.2 m under its northern end.
    expect(placement.at(0)?.upM).toBeCloseTo(2.2 + 1, 6)
  })

  it("follows the ground between two grounded keyframes instead of cutting through it", () => {
    const hill: Ground = { heightAt: (_east, north) => (north > 40 && north < 60 ? 10 : 0) }
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 20, onGround: true, sizeM: { widthM: 1, lengthM: 1, heightM: 1 } },
      { t: 1000, eastM: 0, northM: 80, onGround: true }
    ]), hill, eyeAtOrigin(hill))
    expect(placement.at(500)?.upM).toBeCloseTo(10.5, 6)
  })

  it("puts a direction from the observer with a distance at that distance along it", () => {
    const placement = new BodyPlacement(craft([{ t: 0, azimuthDeg: 90, altitudeDeg: 30, distanceM: 100 }]), flat, eyeAtOrigin(flat))
    const state = placement.at(0)!
    expect(state.eastM).toBeCloseTo(100 * Math.cos(Math.PI / 6), 6)
    expect(state.northM).toBeCloseTo(0, 6)
    expect(state.upM).toBeCloseTo(BodyPlacement.EYE_HEIGHT_M + 50, 6)
  })

  it("finds the distance of a grounded body stated by direction alone where the line of sight meets the relief", () => {
    // Looking down at 1.6/16 from 1.6 m over flat ground meets it 16 m out.
    const altitudeDeg = -Math.atan(0.1) * 180 / Math.PI
    const placement = new BodyPlacement(craft([{ t: 0, azimuthDeg: 0, altitudeDeg, onGround: true }]), flat, eyeAtOrigin(flat))
    expect(placement.at(0)?.northM).toBeCloseTo(16, 3)
  })

  it("fixes a keyframe stated from the observer with their pose at its own instant, not the one being drawn", () => {
    // The observer walks 10 m north between the two instants; a body stated 20 m north of them at
    // t=0 is 20 m north of the start, wherever they walk to afterwards.
    const walking = (t: number): LocalPoint => ({ eastM: 0, northM: t / 100, upM: BodyPlacement.EYE_HEIGHT_M })
    const placement = new BodyPlacement(craft([{ t: 0, azimuthDeg: 0, altitudeDeg: 0, distanceM: 20 }]), flat, walking)
    expect(placement.at(1000)?.northM).toBeCloseTo(20, 6)
  })

  it("never finds ground along a line of sight above the horizon over a plain", () => {
    expect(BodyPlacement.lineOfSightMeetsGround({ eastM: 0, northM: 0, upM: 1.6 }, 0, 5, flat)).toBeUndefined()
  })

  it("carries what a keyframe leaves unstated over from the one before, and blends what both state", () => {
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 0, onGround: true, sizeM: { widthM: 2, lengthM: 2, heightM: 2 }, attitude: { headingDeg: 350 }, appearance: { color: "#ff0000" } },
      { t: 1000, eastM: 100, northM: 0, altitudeAboveGroundM: 50, attitude: { headingDeg: 10 } }
    ]), flat, eyeAtOrigin(flat))
    const middle = placement.at(500)!
    expect(middle.sizeM.widthM).toBe(2)
    expect(middle.appearance.color).toBe("#ff0000")
    // The short way round, through north.
    expect(middle.attitude.headingDeg).toBeCloseTo(0, 6)
    expect(middle.upM).toBeCloseTo(25 + 1, 6)
  })

  it("lights a flame at the keyframe that states it, holds it, and puts it out when told to", () => {
    const flame = { lengthM: 2, widthM: 1, color: "#7fc4ff", luminanceCdM2: 20000 }
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 10, onGround: true },
      { t: 1000, flame },
      { t: 2000 },
      { t: 3000, flame: { ...flame, luminanceCdM2: 0 } }
    ]), flat, eyeAtOrigin(flat))
    // Not fading in over the second before it catches.
    expect(placement.at(500)?.flame).toBeUndefined()
    expect(placement.at(1000)?.flame?.luminanceCdM2).toBe(20000)
    expect(placement.at(2000)?.flame?.luminanceCdM2).toBe(20000)
    expect(placement.at(2500)?.flame?.luminanceCdM2).toBe(10000)
    expect(placement.at(3000)?.flame).toBeUndefined()
  })

  it("is gone from the keyframe that says so, and back from the one that says that", () => {
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 10, onGround: true },
      { t: 1000, present: false },
      { t: 2000, present: true }
    ]), flat, eyeAtOrigin(flat))
    expect(placement.at(500)).toBeDefined()
    expect(placement.at(1500)).toBeUndefined()
    expect(placement.at(2500)?.northM).toBe(10)
  })

  it("lights a flame put out earlier again at the keyframe that relights it, not over the wait before", () => {
    const flame = { lengthM: 2, widthM: 1, color: "#7fc4ff", luminanceCdM2: 20000 }
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 10, onGround: true, flame },
      { t: 1000, flame: { ...flame, luminanceCdM2: 0 } },
      { t: 5000 },
      { t: 9000, flame }
    ]), flat, eyeAtOrigin(flat))
    expect(placement.at(7000)?.flame).toBeUndefined()
    expect(placement.at(9000)?.flame?.luminanceCdM2).toBe(20000)
  })
})

describe("The observer's eye", () => {
  it("stands at the origin, over the ground there, in a recording with no place yet", async () => {
    const { fromSightingJson } = await import("../../../src/engine/persistence/sightingJson.js")
    const sighting = fromSightingJson({ version: 5, timeline: { keyframes: [] } })
    const ground = { heightAt: () => 3 }
    expect(BodyPlacement.eyeOf(sighting, 0, ground)).toMatchObject({ eastM: 0, northM: 0, upM: 3 + BodyPlacement.EYE_HEIGHT_M })
  })

  it("blends a colour between two keyframes instead of switching at the second", () => {
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 50, appearance: { color: "#000000" } },
      { t: 1000, eastM: 0, northM: 50, appearance: { color: "#ff8000" } }
    ]), flat, eyeAtOrigin(flat))
    expect(placement.at(500)?.appearance.color).toBe("#804000")
    expect(placement.at(0)?.appearance.color).toBe("#000000")
    expect(placement.at(1000)?.appearance.color).toBe("#ff8000")
  })

  it("blends transparency and halo between keyframes, and holds them from the keyframe before", () => {
    const placement = new BodyPlacement(craft([
      { t: 0, eastM: 0, northM: 50, appearance: { transparency: 0, haloScale: 1 } },
      { t: 1000, eastM: 0, northM: 50, appearance: { transparency: 1, haloScale: 3 } },
      { t: 2000, eastM: 0, northM: 50 }
    ]), flat, eyeAtOrigin(flat))
    expect(placement.at(500)?.appearance).toMatchObject({ transparency: 0.5, haloScale: 2 })
    expect(placement.at(2000)?.appearance).toMatchObject({ transparency: 1, haloScale: 3 })
  })

  it("is opaque and has a halo of its own size unless it says otherwise", () => {
    const placement = new BodyPlacement(craft([{ t: 0, eastM: 0, northM: 50 }]), flat, eyeAtOrigin(flat))
    expect(placement.at(0)?.appearance).toMatchObject({ transparency: 0, haloScale: 1 })
  })

  it("walks or runs on the ground and nowhere else", () => {
    const sizeM = { widthM: 0.5, lengthM: 0.3, heightM: 1.7 }
    const being = (track: BodyJson["track"]) => new BodyPlacement(craft(track), flat, eyeAtOrigin(flat))
    const runner = being([{ t: 0, eastM: 0, northM: 20, onGround: true, sizeM, attitude: { headingDeg: 90 } }, { t: 2000, eastM: 8, northM: 20, onGround: true }])
    expect(runner.at(1000)!.steps!.ways.map(({ way }) => way.name)).toEqual(["run"])
    const flier = being([{ t: 0, eastM: 0, northM: 20, onGround: true, sizeM }, { t: 2000, eastM: 8, northM: 20, altitudeAboveGroundM: 5 }, { t: 4000, eastM: 12, northM: 20 }])
    expect(flier.at(1000)!.steps).toBeUndefined()
    expect(being([{ t: 0, eastM: 0, northM: 20, onGround: true, sizeM }]).at(0)!.steps).toBeUndefined()
  })
})
