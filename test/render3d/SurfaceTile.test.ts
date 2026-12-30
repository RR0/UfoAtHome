import { describe, expect, it } from "vitest"
import { type BufferGeometry, Mesh, MeshLambertMaterial, RepeatWrapping } from "three"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import { SurfaceTile } from "../../src/render3d/SurfaceTile.js"
import { FacadeTexture } from "../../src/render3d/FacadeTexture.js"
import { SurveyedDecor } from "../../src/render3d/terrain/SurveyedDecor.js"
import { StoneSurface } from "../../src/render3d/StoneSurface.js"
import type { DecorObject } from "../../src/engine/model/Decor.js"

type Part = Mesh<BufferGeometry, MeshLambertMaterial>
const place = { id: "shape", eastM: 0, northM: 5 }
const parts = (object: DecorObject) => DecorSystem.bodyOf(DecorSystem.build(object, false)).children as Part[]

describe("primitive surfaces", () => {
  it("retains a known survey material and leaves an unknown wall unstated", () => {
    const building = { eastM: 0, northM: 15, widthM: 9, heightM: 7, lengthM: 6, headingDeg: 0 }
    const { planted } = SurveyedDecor.of("survey", {
      trees: [], bridges: [], lines: [], buildings: [building, { ...building, eastM: 30, wallMaterial: "brick" }]
    }, { kept: [], kindName: kind => kind })
    expect(planted.map(object => object.surfaces?.wall)).toEqual([undefined, "brick"])
  })

  it("uses one filtered texture per finish, at the same scale on boxes of different sizes", () => {
    const map = SurfaceTile.texture("concrete")
    expect(map.generateMipmaps).toBe(true)
    expect(map.wrapS).toBe(RepeatWrapping)
    expect(map.wrapT).toBe(RepeatWrapping)
    expect(new Set(map.image.data).size).toBeGreaterThan(30)
    for (const lengthM of [6, 21]) {
      const [mesh] = parts({ ...place, kind: "wall", sizeM: { lengthM }, surfaces: { wall: "concrete" } })
      expect(mesh.material.map).toBe(map)
      const uv = mesh.geometry.getAttribute("uv")
      expect(Math.abs(uv.getX(0) - uv.getX(1))).toBeCloseTo(lengthM / 3)
    }
  })

  it("shares the rubble and leaf litter maps across levels without drawing extra geometry", () => {
    const terrace: DecorObject = { ...place, kind: "terrace", surfaces: { wall: "rubble", ground: "leafLitter" } }
    const first = parts(terrace)
    const second = parts({ ...terrace, id: "other" })
    expect(first).toHaveLength(2)
    for (const [i, finish] of (["rubble", "leafLitter"] as const).entries()) {
      const tile = SurfaceTile.texture(finish)
      expect(first[i].material.map).toBe(tile)
      expect(second[i].material.map).toBe(tile)
      expect(new Set(tile.image.data).size).toBeGreaterThan(100)
    }
    expect(first[1].material.userData.grassOrigin).toBeUndefined()
    const earth = SurfaceTile.texture("dirt").image.data!
    expect(SurfaceTile.texture("leafLitter").image.data!.some((value, i) => value !== earth[i])).toBe(true)
  })

  it("keeps the ground and wall independent when a terrace is fitted again", () => {
    const terrace: DecorObject = { ...place, kind: "terrace", sizeM: { widthM: 24, lengthM: 6, heightM: 1 } }
    const [, grass] = parts(terrace)
    expect(grass.material.userData.grassOrigin).toBeDefined()
    terrace.surfaces = { wall: "brick", ground: "slabs" }
    const group = DecorSystem.build(terrace, false)
    const [wall, top] = DecorSystem.bodyOf(group).children as Part[]
    expect(wall.material.map).toBe(SurfaceTile.texture("brick"))
    expect(top.material.map).toBe(StoneSurface.texture())
    expect(top.material.userData.grassOrigin).toBeUndefined()
    for (const slope of [0, .1]) {
      DecorSystem.fitTerrace(group, terrace, x => slope * x)
      for (const [mesh, metres] of [[wall, 3], [top, 2.4]] as const) {
        const uv = mesh.geometry.getAttribute("uv"), p = mesh.geometry.getAttribute("position")
        expect(uv.count).toBe(p.count)
        expect(uv.getX(0)).toBeCloseTo(p.getX(0) / metres)
        expect(uv.getY(0)).toBeCloseTo((mesh === top ? p.getZ(0) : p.getY(0)) / metres)
      }
    }
  })

  it("leaves model dimensions, light emission and the number of facade draws independent of finish", () => {
    const building: DecorObject = { ...place, kind: "building", facade: { color: "#bbaabb" } }
    const [first] = parts(building)
    const second = parts({ ...building, surfaces: { wall: "brick" } })
    expect(second).toHaveLength(1)
    const [brick] = second
    expect(brick.material.map).toBe(FacadeTexture.texture("brick"))
    expect(first.material.map).not.toBe(brick.material.map)
    expect(first.material.emissiveMap).toBe(brick.material.emissiveMap)
    expect(first.material.color.equals(brick.material.color)).toBe(true)
    expect(first.geometry.attributes.position.array).toEqual(brick.geometry.attributes.position.array)
  })

  it("maps a wooden floor in both kinds of occupied house without repainting glass", () => {
    for (const openings of ["plain", "none"] as const) {
      const house = DecorSystem.build({ ...place, kind: "building", facade: { openings }, observerSide: "front", surfaces: { floor: "wood" } }, false)
      let floors = 0
      house.traverse(part => {
        if (!(part instanceof Mesh)) return
        if (part.material.map === SurfaceTile.texture("wood")) {
          expect(part.material).toBeInstanceOf(MeshLambertMaterial)
          expect(part.material.userData.roomLit).toBe(true)
          floors++
        }
        if (part.material.transparent) expect(part.material.map).toBeNull()
      })
      expect(floors).toBe(1)
    }
  })

  it("shares road grain on a bridge without cutting track edges into the deck", () => {
    const [concrete, deck, earth] = parts({ ...place, kind: "bridge", surfaces: { deck: "gravel" } })
    expect(concrete.material.map).toBe(SurfaceTile.texture("concrete"))
    expect(deck.material.customProgramCacheKey()).toBe("rr0-road-grain")
    expect(earth.material.userData.grassOrigin).toBeDefined()
  })
})
