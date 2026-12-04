import { describe, expect, it } from "vitest"
import { FacadeLayout, FacadeWindows } from "../../../src/engine/model/FacadeLayout.js"
import type { DecorObject } from "../../../src/engine/model/Decor.js"

describe("FacadeLayout", () => {
  const layout = new FacadeLayout(15, 9, 12)

  it("cuts each face into bays of about three metres and the walls into storeys", () => {
    expect(layout.levels).toBe(4)
    expect(layout.faces.front.bays).toBe(5)
    expect(layout.faces.left.bays).toBe(3)
  })

  it("names the window at a point of the walls by its face, its floor and its bay counted from the left of someone outside facing it", () => {
    // The front is at -z; seen from outside, its left is at +x.
    expect(layout.placeAt(7, 1, -4.5)).toEqual({ face: "front", floor: 0, bay: 1 })
    expect(layout.placeAt(-7, 10, -4.5)).toEqual({ face: "front", floor: 3, bay: 5 })
    expect(layout.placeAt(-7, 4, 4.5)).toEqual({ face: "behind", floor: 1, bay: 1 })
    expect(layout.placeAt(-7.5, 4, -4)).toEqual({ face: "left", floor: 1, bay: 1 })
    expect(layout.placeAt(7.5, 4, -4)).toEqual({ face: "right", floor: 1, bay: 3 })
  })

  it("tells a point on a window from one on the wall round it", () => {
    const glass = { u0: 0.3, u1: 0.7, v0: 0.3, v1: 0.75 }
    const foot = layout.footOf({ face: "front", floor: 1, bay: 2 })
    // The middle of the glass, then the foot of the bay and its edge: wall.
    expect(layout.onWindow(foot.x, foot.y + layout.floorM * 0.5, foot.z, glass)).toBe(true)
    expect(layout.onWindow(foot.x, foot.y + layout.floorM * 0.05, foot.z, glass)).toBe(false)
    const { direction } = layout.frameOf("front")
    const bayM = layout.faces.front.bayM
    expect(layout.onWindow(foot.x + direction[0] * bayM * 0.45, foot.y + layout.floorM * 0.5, foot.z + direction[1] * bayM * 0.45, glass)).toBe(false)
  })

  it("finds again the window it puts a foot to", () => {
    for (const face of FacadeLayout.FACES) {
      const place = { face, floor: 2, bay: 2 }
      const foot = layout.footOf(place)
      expect(layout.placeAt(foot.x, foot.y + 1, foot.z)).toEqual(place)
    }
  })

  it("keeps a window within the facade", () => {
    expect(layout.clamp({ face: "left", floor: 9, bay: 7 })).toEqual({ face: "left", floor: 3, bay: 3 })
    expect(layout.middleBay("front")).toBe(3)
  })
})

describe("FacadeWindows.changed", () => {
  const building: DecorObject = { id: "b", kind: "building", eastM: 0, northM: 0, facade: { color: "#ffffff" } }
  const place = { face: "front" as const, floor: 1, bay: 2 }

  it("writes a window's state where it is, and takes the window away once it states nothing", () => {
    const shut = FacadeWindows.changed(building, place, window => Object.assign(window, { lit: false, curtains: "opaque" }))
    expect(shut.facade).toEqual({ color: "#ffffff", windows: [{ face: "front", floor: 1, bay: 2, curtains: "opaque", lit: false }] })
    const back = FacadeWindows.changed(shut, place, window => { delete window.lit; delete window.curtains })
    expect(back.facade).toEqual({ color: "#ffffff" })
  })

  it("says nothing of how a lamp is lit for a window kept dark, nor of a window closed with its shutters open", () => {
    expect(FacadeWindows.with(undefined, { face: "left", floor: 0, bay: 1, open: false, shutters: "open" })).toBeUndefined()
    const dark = FacadeWindows.changed(building, { face: "left", floor: 0, bay: 1 }, window => Object.assign(window, { lit: false, light: { level: "bright" } }))
    expect(dark.facade?.windows).toEqual([{ face: "left", floor: 0, bay: 1, lit: false }])
  })
})
