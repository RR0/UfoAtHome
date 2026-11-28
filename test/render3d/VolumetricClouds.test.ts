import { beforeAll, afterAll, describe, expect, it } from "vitest"
import { Group, Vector3 } from "three"
import { CLOUD_EARTH_RADIUS_M as R, cloudRayInterval, cloudSeed, cloudTransmissionShader, createCloudNoise, VolumetricCloudLayer } from "../../src/render3d/VolumetricClouds.js"
import type { CloudLight } from "../../src/render3d/VolumetricClouds.js"
import { LayeredCloudSystem } from "../../src/render3d/LayeredCloudSystem.js"
import { DEFAULT_WEATHER } from "../../src/engine/model/Weather.js"
import type { CloudLayer } from "../../src/engine/model/CloudLayer.js"
const layer: CloudLayer = { id: "test", type: "stratus", baseM: 1500, thicknessM: 800, coverage: 1, sizeM: 1500, density: 1 }
let texture: ReturnType<typeof createCloudNoise>
beforeAll(() => { texture = createCloudNoise() })
afterAll(() => texture.dispose())

describe("curved cloud shell", () => {
  it("intersects the base and top vertically", () => {
    const [near, far] = cloudRayInterval(1, 2, 1500, 800)!
    expect(near).toBeCloseTo(1498)
    expect(far).toBeCloseTo(2298)
  })
  it("reaches high layers at the geometric horizon without a clamped vertical wall", () => {
    for (const base of [1000, 8000]) {
      const [near, far] = cloudRayInterval(0, 2, base, 800)!
      expect(near).toBeCloseTo(Math.sqrt((base - 2) * (2 * R + base + 2)))
      expect(far).toBeGreaterThan(near)
    }
    expect(cloudRayInterval(0, 2, 8000, 800)![0]).toBeGreaterThan(300000)
  })
  it("supports looking down from above and starting inside, but never sees through Earth", () => {
    expect(cloudRayInterval(-1, 3000, 1500, 800)![0]).toBeCloseTo(700)
    expect(cloudRayInterval(1, 1800, 1500, 800)![0]).toBe(0)
    expect(cloudRayInterval(-1, 2, 1500, 800)).toBeUndefined()
  })
  it("uses stable identities and keeps existing GPU resources during interpolation", () => {
    expect(cloudSeed({ ...layer })).toBe(cloudSeed(layer))
    const group = new Group()
    const clouds = new LayeredCloudSystem(group, 700, "volume")
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [layer] }, 2)
    const mesh = group.children[0]
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, baseM: 1600 }] }, 2)
    expect(group.children[0]).toBe(mesh)
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [] }, 2)
    expect(group.children).toHaveLength(0)
    clouds.dispose()
  })
  it("attenuates only the volume before the object, progressively inside the layer", () => {
    const cloud = new VolumetricCloudLayer(texture, 700)
    cloud.update(layer, 2)
    const up = new Vector3(0, 1, 0)
    expect(cloud.transmissionAt(up, 1000)).toBe(1)
    const inside = cloud.transmissionAt(up, 1800)
    const behind = cloud.transmissionAt(up, 3000)
    expect(inside).toBeLessThan(1)
    expect(behind).toBeLessThan(inside)
    expect(behind).toBeLessThan(0.15)
    cloud.update({ ...layer, coverage: 0 }, 2)
    expect(cloud.transmissionAt(up, 3000)).toBe(1)
    cloud.dispose()
  })
})

describe("coverage", () => {
  it("covers about the fraction of sky the coverage states", () => {
    // Directions spread over the sky above 17°, like the surface deck's own test: what is checked is
    // how much of the sky a ray finds less than half transparent, not any one ray.
    const cloud = new VolumetricCloudLayer(texture, 700)
    const fraction = (coverage: number) => {
      cloud.update({ ...layer, type: "cumulus", coverage }, 2)
      let covered = 0
      const count = 2000
      for (let i = 0; i < count; i++) {
        const altitude = Math.asin(0.3 + 0.7 * ((i * 0.618033988749895) % 1))
        const azimuth = (i / count) * Math.PI * 2
        const direction = { x: Math.sin(azimuth) * Math.cos(altitude), y: Math.sin(altitude), z: -Math.cos(azimuth) * Math.cos(altitude) }
        if (cloud.transmissionAt(direction) < 0.5) covered++
      }
      return covered / count
    }
    expect(fraction(0.12)).toBeGreaterThan(0.05)
    expect(fraction(0.12)).toBeLessThan(0.2)
    expect(fraction(0.55)).toBeGreaterThan(0.45)
    expect(fraction(0.55)).toBeLessThan(0.65)
    expect(fraction(0.8)).toBeGreaterThan(0.7)
    cloud.dispose()
  })
})

describe("local cloud masses", () => {
  it("is a piece of its layer's field, and the layer leaves room for it", () => {
    const group = new Group(), clouds = new LayeredCloudSystem(group, 700, "volume")
    const instance = { id: "mass", eastM: 0, northM: 0, baseM: 1500, thicknessM: 800, widthM: 1000, depthM: 1000, rotationDeg: 0, density: 1 }
    const field = { ...layer, id: "low", type: "cumulus" as const, coverage: 0.6, sizeM: 1400, seed: undefined, instances: [instance] }
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [field] }, 2)
    const [deckOfField, deckOfMass] = [...clouds.volumes].sort((a, b) => a.uniforms.localSize.value.x - b.uniforms.localSize.value.x)
    // Same noise: the layer's scale and seed, not a scale of the mass's own size.
    expect(deckOfMass.uniforms.sizeM.value).toBe(1400)
    expect(deckOfMass.uniforms.seedOffset.value).toEqual(deckOfField.uniforms.seedOffset.value)
    expect(deckOfMass.uniforms.coverage.value).toBe(0.6)
    // The layer's field is nought where the mass stands, and back to itself well past its rim.
    expect(deckOfField.uniforms.holeCount.value).toBe(1)
    expect(deckOfField.densityAt({ x: 0, y: 1800, z: 0 })).toBe(0)
    expect(deckOfMass.densityAt({ x: 0, y: 1800, z: 0 })).toBeGreaterThan(0)
    const samples = Array.from({ length: 40 }, (_, i) => ({ x: 3000 + i * 250, y: 1800, z: (i % 5) * 700 }))
    expect(samples.some(p => deckOfField.densityAt(p) > 0)).toBe(true)
    expect(samples.every(p => deckOfMass.densityAt(p) === 0)).toBe(true)
    clouds.dispose()
  })
  it("makes a layer that holds one a volume, whichever rendering was asked for", () => {
    const group = new Group(), clouds = new LayeredCloudSystem(group, 700, "surface")
    const instance = { id: "mass", eastM: 0, northM: 0, baseM: 1500, thicknessM: 800, widthM: 1000, depthM: 1000, rotationDeg: 0, density: 1 }
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, type: "cumulus", coverage: 0.6 }] }, 2)
    expect(clouds.volumes).toHaveLength(0)
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, type: "cumulus", coverage: 0.6, instances: [instance] }] }, 2)
    expect(clouds.volumes).toHaveLength(2)
    clouds.dispose()
  })
  it("does not repeat the same density at the old texture tile interval", () => {
    const cloud = new VolumetricCloudLayer(texture, 700)
    cloud.update({ ...layer, type: "cumulus", coverage: 0.6 }, 2)
    const samples = Array.from({ length: 30 }, (_, i) => ({ x: i * 173, y: 1750, z: i * 91 }))
    expect(samples.some(p => Math.abs(cloud.densityAt(p) - cloud.densityAt({ ...p, x: p.x + layer.sizeM * 4 })) > 0.05)).toBe(true)
    cloud.dispose()
  })
  it("adds a bounded mass to an otherwise clear layer and follows translation and resize", () => {
    const group = new Group(), clouds = new LayeredCloudSystem(group, 700, "volume")
    const instance = { id: "mass", eastM: 0, northM: 0, baseM: 1500, thicknessM: 800, widthM: 1000, depthM: 1000, rotationDeg: 0, density: 1 }
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, coverage: 0, instances: [instance] }] }, 2)
    expect(clouds.volumes).toHaveLength(1)
    expect(clouds.pickInstance(new Vector3(0, 1, 0))?.instanceId).toBe("mass")
    expect(clouds.pickInstance(new Vector3(1, 0, 0))).toBeUndefined()
    const cloud = clouds.volumes[0]
    expect(cloud.densityAt({ x: 0, y: 1800, z: 0 })).toBeGreaterThan(0)
    expect(cloud.densityAt({ x: 2000, y: 1800, z: 0 })).toBe(0)
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, coverage: 0, instances: [{ ...instance, eastM: 2000 }] }] }, 2)
    expect(cloud.densityAt({ x: 0, y: 1800, z: 0 })).toBe(0)
    expect(cloud.densityAt({ x: 2000, y: 1800, z: 0 })).toBeGreaterThan(0)
    expect(clouds.pickInstance(new Vector3(0, 1, 0))).toBeUndefined()
    clouds.setOffsets({ x: 2000, z: 0 }, {})
    expect(clouds.pickInstance(new Vector3(0, 1, 0))?.instanceId).toBe("mass")
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, coverage: 0, instances: [] }] }, 2)
    expect(clouds.volumes).toHaveLength(0)
    clouds.dispose()
  })
})

describe("lenticular clouds", () => {
  const lens = { id: "lens", eastM: 0, northM: 0, baseM: 4000, thicknessM: 600, widthM: 6000, depthM: 2500, rotationDeg: 0, density: 1,
    form: "lenticular" as const }
  const deckOf = (instance: typeof lens & { plates?: number }, coverage = 0) => {
    const clouds = new LayeredCloudSystem(new Group(), 700, "volume")
    clouds.update({ ...DEFAULT_WEATHER, cloudLayers: [{ ...layer, coverage, instances: [instance] }] }, 2)
    const deck = clouds.volumes.find(volume => volume.uniforms.localSize.value.x > 0)!
    return { clouds, deck }
  }
  const middle = 4300 - 2
  it("is a lens: full on its axis, thinning to a sharp rim, nothing past it", () => {
    const { clouds, deck } = deckOf(lens)
    expect(deck.uniforms.lens.value).toBe(1)
    expect(deck.densityAt({ x: 0, y: middle, z: 0 })).toBeGreaterThan(0.6)
    // Half way out (rho 0.5), it is thick to |y| < 0.65 of its half thickness ((1 - rho^2)^1.5), no thicker.
    expect(deck.densityAt({ x: 1500, y: middle + 0.3 * 300, z: 0 })).toBeGreaterThan(0.3)
    expect(deck.densityAt({ x: 1500, y: middle + 0.9 * 300, z: 0 })).toBe(0)
    // Near its tip (rho 0.9), a sliver.
    expect(deck.densityAt({ x: 2700, y: middle + 0.3 * 300, z: 0 })).toBe(0)
    // Past its rim, nothing: a cumulus's billows would have frayed far further.
    expect(deck.densityAt({ x: 3100, y: middle, z: 0 })).toBe(0)
    expect(deck.densityAt({ x: 0, y: middle, z: 1300 })).toBe(0)
    clouds.dispose()
  })
  it("is smooth: no billows bite into it, as they do into a mass of the field", () => {
    const { clouds, deck } = deckOf(lens)
    const samples = Array.from({ length: 30 }, (_, i) => deck.densityAt({ x: -1200 + i * 80, y: middle, z: 0 }))
    expect(Math.min(...samples)).toBeGreaterThan(0.6)
    clouds.dispose()
  })
  it("stands where it is put while the wind carries its layer, and the layer's hole stays round it", () => {
    const { clouds, deck } = deckOf(lens, 0.5)
    const field = clouds.volumes.find(volume => volume.uniforms.localSize.value.x === 0)!
    clouds.setOffsets({ x: 0, z: 0 }, { [layer.id]: { x: 5000, z: 0 } })
    expect(deck.densityAt({ x: 0, y: middle, z: 0 })).toBeGreaterThan(0.6)
    expect(field.densityAt({ x: 0, y: middle, z: 0 })).toBe(0)
    expect(clouds.pickInstance(new Vector3(0, 1, 0))?.instanceId).toBe("lens")
    // A mass of the field went with the wind, as before.
    const mass = deckOf({ ...lens, form: undefined as unknown as "lenticular" })
    mass.clouds.setOffsets({ x: 0, z: 0 }, { [layer.id]: { x: 5000, z: 0 } })
    expect(mass.deck.densityAt({ x: 0, y: middle, z: 0 })).toBe(0)
    mass.clouds.dispose()
    clouds.dispose()
  })
  it("is stacked of plates, clear air between each and the next", () => {
    const { clouds, deck } = deckOf({ ...lens, plates: 3 })
    expect(deck.uniforms.lensPlates.value).toBe(3)
    const column = Array.from({ length: 60 }, (_, i) => deck.densityAt({ x: 0, y: 4000 - 2 + 5 + i * 10, z: 0 }))
    // Three runs of cloud, two gaps between them.
    const runs = column.map(d => d > 0.05).reduce((count, inside, i, all) => count + (inside && !all[i - 1] ? 1 : 0), 0)
    expect(runs).toBe(3)
    clouds.dispose()
  })
})

describe("the cloud noise", () => {
  it("is worked out once, however many renderers ask: each gets a texture of its own over the same bytes", () => {
    const first = createCloudNoise()
    const second = createCloudNoise()
    expect(second).not.toBe(first)
    expect(second.image.data).toBe(first.image.data)
    expect(first.image.data).toHaveLength(64 ** 3)
  })
})

describe("how far a deck says its clouds are", () => {
  const layer: CloudLayer = { id: "deck", type: "cumulus", baseM: 3500, thicknessM: 800, coverage: 0.3, sizeM: 2500, density: 1 }
  const defines = (deck: VolumetricCloudLayer) => deck.mesh.material.defines?.CLOUDS_BELOW_EYE

  it("says it for a deck below the eye only, the ground under it being behind it", () => {
    const deck = new VolumetricCloudLayer(createCloudNoise(), 700)
    deck.update(layer, 1.6)
    expect(defines(deck)).toBeUndefined()
    deck.update(layer, 5000)
    expect(defines(deck)).toBe(1)
    deck.update(layer, 1.6)
    expect(defines(deck)).toBeUndefined()
  })

  it("leaves the phenomena's own reading of the field out of it", () => {
    expect(cloudTransmissionShader("a_")).not.toContain("projectionMatrix")
  })
})

describe("lit from below by a beam", () => {
  // A searchlight 3 km off on the ground, its beam straight up into a deck at 1500 m, seen from the eye.
  const lamp = { x: 3000, y: 0, z: 0, axis: { x: 0, y: 1, z: 0 }, fwhmRad: Math.PI / 180, rgb: [3e8, 3e8, 3e8] as [number, number, number] }
  const lit = (lights: CloudLight[] = [lamp]) => {
    const volume = new VolumetricCloudLayer(texture, 20000)
    volume.update(layer, 1.6)
    volume.setLights(lights, { x: 0, y: 1.6, z: 0 })
    return volume
  }
  const toward = (p: { x: number, y: number, z: number }) => {
    const length = Math.hypot(p.x, p.y, p.z)
    return { x: p.x / length, y: p.y / length, z: p.z / length }
  }

  it("sends back what a matt cloud does of the beam where it meets the base: some 30 cd/m² for a skytracker's head 1.5 km off", () => {
    const volume = lit()
    const base = { x: 3000, y: 1500 - 1.6, z: 0 }
    const [r] = volume.beamsLightAt(base, toward(base), 1)
    // 3 × 10⁸ cd at 1.5 km is 133 lux; a cloud lit from below sends back some 0.2 to 0.3 of it a steradian, seen from the side.
    expect(r).toBeGreaterThan(0.15 * 133)
    expect(r).toBeLessThan(0.35 * 133)
    volume.dispose()
  })

  it("is dark off the beam, dimmer deeper in, and wider than the beam as it goes in", () => {
    const volume = lit()
    const at = (x: number, upM: number) => volume.beamsLightAt({ x, y: 1500 + upM - 1.6, z: 0 }, toward({ x, y: 1500 + upM, z: 0 }), 1)[1]
    const centre = at(3000, 1)
    // Forty metres aside, at the base: past the beam (26 m wide there).
    expect(at(3040, 1)).toBeLessThan(0.01 * centre)
    expect(at(3000, 60)).toBeLessThan(0.5 * centre)
    // Sixty metres in, the light spread round the beam reaches forty metres aside.
    expect(at(3040, 60)).toBeGreaterThan(0.01 * at(3000, 60))
    volume.dispose()
  })

  it("is as bright as what the clouds below its base let through, and nothing with no light", () => {
    const half = lit([{ ...lamp, throughCloudsBelow: () => 0.5 }])
    const full = lit()
    const base = { x: 3000, y: 1500 - 1.6, z: 0 }
    expect(half.beamsLightAt(base, toward(base), 1)[0]).toBeCloseTo(full.beamsLightAt(base, toward(base), 1)[0] / 2, 6)
    const none = lit([])
    expect(none.beamsLightAt(base, toward(base), 1)).toEqual([0, 0, 0])
    expect(none.uniforms.lightCount.value).toBe(0)
    for (const volume of [half, full, none]) volume.dispose()
  })
})

describe("an overcast at night", () => {
  it("lets no star through: a ray stopped by the cloud is all cloud past there", () => {
    const volume = new VolumetricCloudLayer(texture, 20000)
    volume.update({ id: "overcast", type: "stratocumulus", baseM: 900, thicknessM: 800, coverage: 1, sizeM: 1200, density: 2 }, 1.6)
    expect(volume.transmissionAt({ x: 0, y: 1, z: 0 })).toBe(0)
    volume.dispose()
  })

  it("keeps the towns' light on its base through a change of the decks", () => {
    const group = new Group()
    const system = new LayeredCloudSystem(group, 20000, "volume")
    const weather = { ...DEFAULT_WEATHER, cloudLayers: [layer] }
    system.update(weather, 1.6)
    system.setLightFromBelow([0.2, 0.1, 0.03])
    system.update({ ...weather, cloudLayers: [layer, { ...layer, id: "second", baseM: 3000 }] }, 1.6)
    for (const volume of system.volumes) expect(volume.uniforms.belowColor.value.toArray()).toEqual([0.2, 0.1, 0.03])
    system.dispose()
  })
})
