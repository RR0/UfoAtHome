import { describe, expect, it } from "vitest"
import { DirectionalLight, Group, PointLight, Vector3, SpotLight } from "three"
import { EmitterLights } from "../../src/render3d/EmitterLights.js"

/** Every file of the renderer, by name, without loading any (see Vite's import.meta.glob). */
// The systems of the scene, and those of the kinds of events of the sky that modules give (see src/modules/sky-events).
const render3d = Object.keys({ ...import.meta.glob("../../src/render3d/*.ts"), ...import.meta.glob("../../src/modules/sky-events/**/*.ts") }).map(file => file.split("/").pop()!)

describe("EmitterLights", () => {
  it("knows, for every system that draws, how its light reaches the scene", () => {
    // What gives out light lights what is round it, whatever it is: a system that draws something and says nothing of its light is how a
    // lantern let go from a terrace came to leave the terrace dark. A new system fails here until it says.
    const systems = render3d.filter(file => /(System|Effect|Field)\.ts$/.test(file)).map(file => file.replace(/\.ts$/, ""))
    const unsaid = systems.filter(system => !(system in EmitterLights.SYSTEMS))
    expect(unsaid).toEqual([])
    const gone = Object.keys(EmitterLights.SYSTEMS).filter(system => !systems.includes(system))
    expect(gone).toEqual([])
  })

  it("reserves only the required light slots, with zero flux until the first cast", () => {
    const lights = new EmitterLights(new Group(), () => 1)
    lights.prepareNear(false)
    expect(lights.all).toHaveLength(0)
    lights.set("body", [{ position: new Vector3(1, 2, 0), candela: 50, colour: [1, 1, 1] }])
    lights.prepareNear(false)
    expect(lights.all).toHaveLength(EmitterLights.NEAR)
    lights.prepareNear(true)
    const slots = lights.all
    expect(slots).toHaveLength(EmitterLights.NEAR + EmitterLights.FACING)
    expect(slots.every(light => light.intensity === 0)).toBe(true)
    lights.cast(new Vector3())
    expect(lights.all.every((light, i) => light === slots[i])).toBe(true)
    expect(slots[0].intensity).toBeCloseTo(50)
  })

  it("prepares a later glow without lighting the opening scene or recompiling at ignition", () => {
    const lights = new EmitterLights(new Group(), () => 1)
    lights.prepareNear(false, [{ track: [{ t: 0, appearance: { luminanceCdM2: 0 } }] }])
    expect(lights.all).toHaveLength(0)
    lights.prepareNear(false, [{ track: [{ t: 0, present: false }, { t: 30, present: true, appearance: { luminanceCdM2: 10 } }] }])
    lights.cast(new Vector3())
    const slots = lights.all
    expect(slots).toHaveLength(EmitterLights.NEAR)
    expect(slots.every(light => light.intensity === 0)).toBe(true)
    lights.set("body", [{ position: new Vector3(1, 0, 0), candela: 5, colour: [1, 1, 1] }])
    lights.cast(new Vector3())
    expect(lights.all[0]).toBe(slots[0])
    expect(slots[0].intensity).toBe(5)
  })

  it("lights the near emitters that light the observer most, with their luminous intensity", () => {
    const scene = new Group()
    const lights = new EmitterLights(scene, () => 0.5)
    const eye = new Vector3()
    const far = Array.from({ length: EmitterLights.NEAR }, (_, i) => ({ position: new Vector3(0, 0, 100 + i), candela: 100, colour: [1, 1, 1] as const }))
    const near = { position: new Vector3(0, 2, 0), candela: 50, colour: [1, 0.5, 0] as const }
    lights.set("a", far)
    lights.set("b", [near])
    lights.cast(eye)
    const point = lights.all.filter((light): light is PointLight => light instanceof PointLight)
    expect(point).toHaveLength(EmitterLights.NEAR)
    // 50 cd at 2 m outshines 100 cd at 100 m: it is the one lit first, at its candela in the scene's units.
    expect(point[0].position.y).toBe(2)
    expect(point[0].intensity).toBeCloseTo(25, 9)
  })

  it("stops a lamp shut in a cabin at its walls, and lets a free one go as far as it is seen", () => {
    const lights = new EmitterLights(new Group(), () => 0.5)
    lights.set("radio", [{ position: new Vector3(0, 1, 0.7), candela: 0.1, colour: [1, 0.6, 0.3] as const, reachM: 3 }])
    lights.set("lantern", [{ position: new Vector3(0, 1, 5), candela: 10, colour: [1, 1, 1] as const }])
    lights.cast(new Vector3(0, 1, 0))
    const point = lights.all.filter((light): light is PointLight => light instanceof PointLight && light.intensity > 0)
    expect(point.map(light => light.distance).sort()).toEqual([0, 3])
  })

  it("keeps what a source said until it says otherwise, and puts its lights out when it says nothing", () => {
    const scene = new Group()
    const lights = new EmitterLights(scene, () => 1)
    lights.set("lanterns", [{ position: new Vector3(0, 1, 0), candela: 10, colour: [1, 1, 1] }])
    lights.cast(new Vector3())
    // Drawn again with nothing new said: still lit.
    lights.cast(new Vector3())
    expect(Math.max(...lights.all.map(light => light.intensity))).toBeCloseTo(10, 9)
    lights.set("lanterns", [])
    lights.cast(new Vector3())
    expect(Math.max(...lights.all.map(light => light.intensity))).toBe(0)
    // Put out, not taken away: the scene keeps its number of lights.
    expect(scene.children.filter(child => child instanceof PointLight)).toHaveLength(EmitterLights.NEAR)
  })

  it("lights the ground from far emitters as the Moon does, from their direction, with their illuminance", () => {
    const scene = new Group()
    const lights = new EmitterLights(scene, () => 2)
    lights.set("meteors", [], [{ direction: new Vector3(0, 1, 0), lux: [0.01, 0.01, 0.01], sky: { altitudeDeg: 90, azimuthDeg: 0, magnitude: -12 } }])
    lights.cast(new Vector3())
    const directional = lights.all.filter((light): light is DirectionalLight => light instanceof DirectionalLight)
    expect(directional).toHaveLength(EmitterLights.FAR)
    expect(directional[0].intensity).toBeCloseTo(0.02, 9)
    expect(directional[0].position.y).toBeGreaterThan(0)
  })

  it("lights the ground with the pieces of a bolide as one, whose shadow holds all their light, and with what is elsewhere apart", () => {
    const lights = new EmitterLights(new Group(), () => 1)
    const far = (x: number, y: number, z: number, lux: number) =>
      ({ direction: new Vector3(x, y, z).normalize(), lux: [lux, lux, lux] as const, sky: { altitudeDeg: 40, azimuthDeg: 220, magnitude: -20 } })
    lights.set("meteors", [], [far(0.1, 1, 0, 1), far(0, 1, 0, 3), far(1, 0.2, 0, 2)])
    lights.cast(new Vector3())
    const [together, apart] = lights.all.filter((light): light is DirectionalLight => light instanceof DirectionalLight)
    expect(together.intensity).toBeCloseTo(4, 6)
    expect(together.position.x / together.position.y).toBeCloseTo(0.025, 3)
    expect(apart.intensity).toBeCloseTo(2, 6)
  })

  it("lights the sky with the brightest far emitter, when it is bright enough to", () => {
    const lights = new EmitterLights(new Group(), () => 1)
    const far = (magnitude: number) => ({ direction: new Vector3(0, 1, 0), lux: [1, 1, 1] as const, sky: { altitudeDeg: 40, azimuthDeg: 220, magnitude } })
    lights.set("meteors", [], [far(-3)])
    // A shower's meteor lights nothing of the sky an eye could see.
    expect(lights.brightestInSky).toBeUndefined()
    lights.set("reentries", [], [far(-20), far(-29)])
    expect(lights.brightestInSky?.magnitude).toBe(-29)
    lights.set("reentries", [])
    expect(lights.brightestInSky).toBeUndefined()
  })
})

it("prepares a scheduled meteor's shadow once and keeps the same programs when it appears", () => {
  const lights = new EmitterLights(new Group(), () => 1, {
    halfExtentM: 50, depthHalfRangeM: 100, biasM: 0.1, normalBiasM: 0, mapSize: 1024
  })
  expect(lights.all).toHaveLength(0)
  lights.prepareFar()
  const reserved = lights.all
  expect(reserved).toHaveLength(EmitterLights.FAR)
  expect(reserved.every(light => light.intensity === 0)).toBe(true)
  const shadow = reserved[0].shadow
  expect(shadow.needsUpdate).toBe(true)
  shadow.needsUpdate = false
  lights.prepareFar()
  lights.cast(new Vector3())
  expect(shadow.autoUpdate).toBe(false)
  expect(shadow.needsUpdate).toBe(false)
  lights.set("meteors", [], [{ direction: new Vector3(0, 1, 0), lux: [1, 1, 1], sky: { altitudeDeg: 90, azimuthDeg: 0, magnitude: -12 } }])
  lights.cast(new Vector3())
  expect(shadow.autoUpdate).toBe(true)
  expect(reserved[0].intensity).toBeGreaterThan(0)
  expect(lights.all).toHaveLength(reserved.length)
  lights.all.forEach((light, i) => expect(light).toBe(reserved[i]))
  lights.set("meteors", [])
  lights.cast(new Vector3())
  expect(shadow.autoUpdate).toBe(false)
  expect(reserved[0].intensity).toBe(0)
})

it("draws one shadow of what stands between the observer and the near light that lights them most, its flame with it", () => {
  const lights = new EmitterLights(new Group(), () => 1, { halfExtentM: 50, depthHalfRangeM: 100, biasM: 0.1, normalBiasM: 0, mapSize: 1024 })
  const eye = new Vector3(0, 1.6, 0)
  const near = (y: number, z: number, candela: number, reachM?: number) =>
    ({ position: new Vector3(0, y, z), candela, colour: [1, 1, 1] as const, ...(reachM ? { reachM } : {}) })
  lights.set("bodies", [near(24, -40, 3000), near(18, -40, 1000), near(3, 30, 10)])
  lights.cast(eye)
  const reserved = lights.all
  const [shadowed, ...others] = reserved
  expect(shadowed).toBeInstanceOf(SpotLight)
  expect(shadowed.castShadow).toBe(true)
  expect(shadowed.intensity).toBeCloseTo(4000, 6)
  expect(shadowed.position.y).toBeCloseTo(22.5, 6)
  // Lit all round, as by a point light: nothing is outside its cone.
  expect(Math.cos((shadowed as SpotLight).angle)).toBeCloseTo(-1, 9)
  expect((shadowed as SpotLight).shadow.autoUpdate).toBe(true)
  expect(others.filter(light => light.intensity > 0).map(light => light.intensity)).toEqual([10])
  // A lamp shut in the cabin needs none, and nothing is drawn for it, nor any light added that would compile the scene again.
  lights.set("bodies", [near(1.2, -0.5, 5, 2)])
  lights.cast(eye)
  expect((shadowed as SpotLight).shadow.autoUpdate).toBe(false)
  expect(shadowed.intensity).toBe(0)
  expect(others[0].intensity).toBe(5)
  expect(lights.all).toHaveLength(reserved.length)
})
