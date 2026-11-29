import { describe, expect, it } from "vitest"
import { VectorAnnex, type VectorAnnexV1 } from "../../../../src/render3d/terrain/snapshot/VectorAnnex.js"

describe("VectorAnnex", () => {
  const street = (id: string) => ({ id, name: id, surface: "paved", widthM: 5.5, kind: "road", points: [{ lat: 33.56, lng: -101.87 }] })
  // Two patches nested one in the other, as an eye coming down from 2 m to the ground makes them: the inner one's streets are the outer one's too.
  const v1: VectorAnnexV1<ReturnType<typeof street>> = {
    version: 1, takenOn: "2026-11-29", attribution: "© OpenStreetMap contributors", contemporary: true,
    patches: [
      { lat: 33.5688, lng: -101.8706, radiusM: 4582, items: [street("a"), street("b"), street("c")] },
      { lat: 33.5689, lng: -101.8706, radiusM: 900, items: [street("b"), street("c")] }
    ]
  }

  it("holds each item once, and each patch the places of its own", () => {
    const { version: _version, patches, ...head } = v1
    const v2 = VectorAnnex.of(head, patches)
    expect(v2.version).toBe(2)
    expect(v2.items.map(item => item.id)).toEqual(["a", "b", "c"])
    expect(v2.patches.map(patch => patch.at)).toEqual([[0, 1, 2], [1, 2]])
    expect(v2.attribution).toBe(v1.attribution)
  })

  it("gives back every patch with its items, from either version", () => {
    const { version: _version, patches, ...head } = v1
    expect(VectorAnnex.patchesOf(VectorAnnex.of(head, patches))).toEqual(v1.patches)
    expect(VectorAnnex.patchesOf(v1)).toEqual(v1.patches)
  })
})
