import { Mesh, type MeshPhysicalMaterial, Raycaster, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { OpenSea } from "../../src/render3d/OpenSea.js"

describe("OpenSea", () => {
  const update = (sea: OpenSea, tMs: number, passedX = 0) => sea.update(tMs, 5, -3, -1, 30, { x: 0, z: 0 }, { x: passedX, z: 0 }, 10, 90)
  const uniformsOf = (sea: OpenSea) => (sea as unknown as { uniforms: { uSeaTrains: { value: { x: number, w: number }[] }, uSeaReach: { value: number } } }).uniforms

  it("lies round the eye at the sea's level, out past the horizon", () => {
    const sea = new OpenSea()
    update(sea, 0)
    const mesh = sea.group.children[0] as Mesh<never, MeshPhysicalMaterial>
    expect(mesh.position.toArray()).toEqual([5, -1, -3])
    // The horizon of a calm sea from 30 m up is some 20 km off.
    expect(uniformsOf(sea).uSeaReach.value).toBeGreaterThan(20000)
    sea.dispose()
  })

  it("moves its waves with the time, and leaves them where they are on the water when the ship moves on", () => {
    const sea = new OpenSea()
    update(sea, 0)
    const [train] = uniformsOf(sea).uSeaTrains.value
    const before = train.w
    update(sea, 1000)
    expect(train.w).not.toBeCloseTo(before)
    // A whole wavelength further on, the wave under the eye is the same.
    update(sea, 0, 2 * Math.PI / train.x)
    expect(Math.cos(train.w)).toBeCloseTo(Math.cos(before), 6)
    sea.dispose()
  })

  it("is not what a pointer is on", () => {
    const sea = new OpenSea()
    expect(new Raycaster(new Vector3(0, 10, 0), new Vector3(0, -1, 0)).intersectObject(sea.group)).toHaveLength(0)
    sea.dispose()
  })
})
