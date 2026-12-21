import { afterEach, expect, it, vi } from "vitest"
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial, Vector3 } from "three"
import { GrassTufts, registerGrass } from "../../../src/render3d/terrain/GrassTufts.js"
import { RoadSystem } from "../../../src/render3d/RoadSystem.js"

afterEach(() => vi.unstubAllGlobals())

it("keeps triangles touching the grass mask and updates bounds after geometry or index edits", () => {
  const starts: number[] = []
  const ctx = {
    drawImage() {}, setTransform() {}, beginPath() {}, closePath() {}, lineTo() {}, fill() {}, stroke() {},
    moveTo(x: number) { starts.push(x) },
    getImageData() { return { data: undefined } }
  }
  vi.stubGlobal("CanvasRenderingContext2D", class {})
  vi.stubGlobal("document", { createElement: () => ({ getContext: () => ctx }) })
  const patch = new Mesh(new BufferGeometry(), new MeshLambertMaterial())
  patch.material.userData.grassOrigin = { x: 0, y: 0 }
  registerGrass(patch, {
    source: {} as CanvasImageSource, width: 512, height: 512, bounds: { west: -1, east: 1, south: -1, north: 1 }
  }, 0, 0)
  const roads = new RoadSystem()
  const geometry = new BufferGeometry()
  const points = new Float32BufferAttribute([50, 0, 0, 51, 0, 0, 50, 0, 1, 26, 0, 0], 3)
  geometry.setAttribute("position", points)
  geometry.setIndex([...Array.from({ length: 64 }, () => [0, 1, 2]).flat(), 3, 1, 2])
  roads.group.add(new Mesh(geometry))
  const grass = new GrassTufts()
  const draw = (x: number) => {
    starts.length = 0
    grass.update(patch, new Vector3(x, 0, 0), 0, roads, undefined, undefined, undefined, () => () => 0)
    return [...starts]
  }
  expect(draw(0)).toEqual([26])
  expect(draw(-12)).toEqual([])
  points.setX(0, 0)
  points.needsUpdate = true
  expect(draw(0)).toEqual([...Array(64).fill(0), 26])
  for (let i = 0; i < 64; i++) geometry.index!.setX(3 * i, 1)
  geometry.index!.needsUpdate = true
  expect(draw(12)).toEqual([14])
})
