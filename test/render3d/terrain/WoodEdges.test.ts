import { describe, expect, it } from "vitest"
import { PlaneGeometry } from "three"
import { WoodEdges, type TreeCards, type WoodEdgesOptions } from "../../../src/render3d/terrain/WoodEdges.js"
import { localMetersToGeo } from "../../../src/render3d/terrain/GeoProjection.js"

describe("Woods of level ground", () => {
  const [lat, lng] = [52, 1.4]
  const ground = (slope = 0) => {
    const geometry = new PlaneGeometry(1800, 1800, 64, 64).rotateX(-Math.PI / 2)
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, slope * p.getX(i))
    geometry.computeVertexNormals()
    return { position: p, normal: geometry.attributes.normal }
  }
  /** A wood that starts 300 m east of the witness. */
  const east = (x: number) => x > 300
  const cards = (options: Partial<WoodEdgesOptions> = {}, slope = 0, wooded: (x: number, z: number, r: number) => boolean = east): TreeCards => {
    const steps = WoodEdges.cards(ground(slope), wooded, { lat, lng, radiusM: 900, innerM: 0, cellM: 14, ...options })
    let step = steps.next()
    while (!step.done) step = steps.next()
    return step.value
  }
  const places = ({ positions, tiles }: TreeCards) => tiles.map((_, i) => ({ x: (positions[i * 12] + positions[i * 12 + 6]) / 2, z: (positions[i * 12 + 2] + positions[i * 12 + 8]) / 2 }))

  it("stand along the edge of the wood, and not deep in it nor in the open", () => {
    const trees = places(cards())
    expect(trees.length).toBeGreaterThan(80)
    for (const { x } of trees) {
      expect(x).toBeGreaterThan(300)
      expect(x).toBeLessThan(320)
    }
  })

  it("leave slopes to the ridge canopy", () => {
    expect(cards({}, .25).tiles).toHaveLength(0)
  })

  it("close the view of whoever is in the wood, past what is near their way", () => {
    const route = [{ lat, lng }, localMetersToGeo(200, 0, lat, lng)]
    const trees = places(cards({ route }, 0, () => true))
    expect(trees.length).toBeGreaterThan(50)
    for (const { x, z } of trees) {
      const away = Math.hypot(x - Math.max(0, Math.min(200, x)), z)
      expect(away).toBeGreaterThanOrEqual(WoodEdges.NEAR_M - .01)
      expect(away).toBeLessThan(WoodEdges.NEAR_M + 25)
    }
  })

  it("are the same trees for the next patch on the way", () => {
    const next = localMetersToGeo(100, 40, lat, lng)
    const here = places(cards()).filter(({ z }) => Math.abs(z) < 400).map(({ x, z }) => `${Math.round(x)} ${Math.round(z)}`)
    const there = new Set(places(cards({ ...next }, 0, x => x > 200)).flatMap(({ x, z }) => [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => `${Math.round(x + 100) + a} ${Math.round(z + 40) + b}`))))
    expect(here.filter(tree => there.has(tree)).length).toBe(here.length)
  })

  it("leave a lamp of the recording in view", () => {
    const lamp = localMetersToGeo(5000, 0, lat, lng)
    const hidden = (trees: { x: number, z: number }[]) => trees.some(({ z }) => Math.abs(z) < 5)
    expect(hidden(places(cards()))).toBe(true)
    expect(hidden(places(cards({ lamps: [lamp] })))).toBe(false)
  })
})
