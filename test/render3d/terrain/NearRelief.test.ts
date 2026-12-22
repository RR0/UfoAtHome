import { describe, expect, it } from "vitest"
import type { Mesh } from "three"
import { NearRelief } from "../../../src/render3d/terrain/NearRelief.js"
import { buildTerrainMesh } from "../../../src/render3d/terrain/TerrainMeshBuilder.js"
import { geoToLocalMeters, localMetersToGeo } from "../../../src/render3d/terrain/GeoProjection.js"
import type { ElevationGrid, ElevationProvider } from "../../../src/render3d/terrain/ElevationProvider.js"
import { boundsAroundObserver, type GeoBounds } from "../../../src/render3d/terrain/GeoBounds.js"
import type { ImageryProvider } from "../../../src/render3d/terrain/ImageryProvider.js"

const PLACE = { lat: 49.0789, lng: 2.3274 }

/** A path at 125 m beside a cutting six metres deep that begins 3 m south of the witness, which a coarse grid cannot hold. */
const truth = (_x: number, z: number) => z < 3 ? 125 : Math.max(119, 125 - (z - 3))

function read(bounds: GeoBounds, side: number): ElevationGrid {
  const heights = new Float32Array(side * side)
  for (let row = 0; row < side; row++) {
    for (let column = 0; column < side; column++) {
      const { x, z } = geoToLocalMeters(bounds.north + (bounds.south - bounds.north) * row / (side - 1), bounds.west + (bounds.east - bounds.west) * column / (side - 1), PLACE.lat, PLACE.lng)
      // A coarse vertex is the mean of its cell, as a source gives it.
      const cell = Math.abs(geoToLocalMeters(PLACE.lat, bounds.east, PLACE.lat, bounds.west).x) / (side - 1)
      let sum = 0
      for (let k = 0; k < 8; k++) sum += truth(x, z + ((k + 0.5) / 8 - 0.5) * cell)
      heights[row * side + column] = sum / 8
    }
  }
  return { heights, width: side, height: side, bounds }
}

class Cutting implements ElevationProvider {
  asked = 0
  getElevationGrid = async (bounds: GeoBounds) => read(bounds, 65)
  getNearGrid = async (bounds: GeoBounds, { width }: { width: number }) => { this.asked++; return read(bounds, width) }
}

const imagery: ImageryProvider = {
  attribution: "",
  getImageryTexture: async bounds => ({ source: document.createElement("canvas"), width: 1, height: 1, bounds })
}

const heightsOf = (mesh: Mesh) => mesh.geometry.getAttribute("position")

describe("NearRelief", () => {
  it("stands the witness on their own path, not on the slope a coarse cell runs on under them", async () => {
    const { mesh, originElevationM } = await buildTerrainMesh(PLACE.lat, PLACE.lng, { elevation: new Cutting(), imagery }, 900)
    const near = NearRelief.of(mesh)!
    expect(originElevationM).toBeLessThan(124.5)
    expect(near.heightAt(0, 0)! + originElevationM!).toBeCloseTo(125, 1)
    expect(near.heightAt(0, 12)! + originElevationM!).toBeCloseTo(119, 0)
    expect(near.heightAt(500, 0)).toBeUndefined()
  })

  it("meets the patch without a step, draws its cells in the patch's place, and leaves every vertex of it", async () => {
    const { mesh } = await buildTerrainMesh(PLACE.lat, PLACE.lng, { elevation: new Cutting(), imagery }, 900)
    const near = NearRelief.of(mesh)!
    const [patch, side] = [heightsOf(mesh), 65]
    expect(patch.count).toBe(side * side)
    const cells = Math.round((near.east - near.west) / (patch.getX(1) - patch.getX(0)))
    expect(mesh.geometry.index!.count).toBe(((side - 1) ** 2 - cells ** 2) * 6)
    for (let i = 0; i < patch.count; i++) {
      const [x, z] = [patch.getX(i), patch.getZ(i)]
      if (Math.abs(x - near.west) < 1e-3 && z >= near.north && z <= near.south) expect(near.heightAt(near.west, z)).toBeCloseTo(patch.getY(i), 4)
    }
  })

  it("is not for somebody who drives off, nor a patch fine enough already, nor a source with nothing finer", async () => {
    const bounds = boundsAroundObserver(PLACE.lat, PLACE.lng, 900)
    const away = localMetersToGeo(200, 0, PLACE.lat, PLACE.lng)
    const steps = localMetersToGeo(10, 0, PLACE.lat, PLACE.lng)
    expect(NearRelief.windowFor(bounds, 257, [PLACE, away])).toBeUndefined()
    expect(NearRelief.windowFor(bounds, 257, [PLACE, steps])).toBeDefined()
    expect(NearRelief.windowFor(boundsAroundObserver(PLACE.lat, PLACE.lng, 200), 257)).toBeUndefined()
    const coarse: ElevationProvider = { getElevationGrid: async asked => read(asked, 65) }
    const { mesh } = await buildTerrainMesh(PLACE.lat, PLACE.lng, { elevation: coarse, imagery }, 900)
    expect(NearRelief.of(mesh)).toBeUndefined()
  })

  it("cuts a line finer inside the window only, its ends kept", () => {
    const near = { west: -50, east: 50, north: -50, south: 50, spacingM: 2 }
    const cuts = NearRelief.cuts({ x: -200, z: 0 }, { x: 200, z: 0 }, 8, near, 1.5)
    expect(cuts[0]).toBe(0)
    expect(cuts[cuts.length - 1]).toBe(1)
    for (let i = 1; i < cuts.length; i++) {
      const [from, to] = [-200 + cuts[i - 1] * 400, -200 + cuts[i] * 400]
      expect(to).toBeGreaterThan(from)
      expect(to - from).toBeLessThan(from >= -50 && to <= 50 ? 1.5001 : 8.0001)
    }
    expect(NearRelief.cuts({ x: -200, z: 90 }, { x: 200, z: 90 }, 8, near, 1.5)).toHaveLength(51)
  })
})
