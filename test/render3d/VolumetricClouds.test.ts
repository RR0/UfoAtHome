import { bufferChecksum } from "./bufferChecksum.js"
import { beforeAll, afterAll, describe, expect, it } from "vitest"
import { Group, PerspectiveCamera, Vector3, type Vector4, WebGLCubeRenderTarget, type WebGLRenderer, WebGLRenderTarget } from "three"
import { CLOUD_EARTH_RADIUS_M as R, cloudRayInterval, cloudSeed, cloudTransmissionShader, createCloudDetail, createCloudNoise, VolumetricCloudLayer } from "../../src/render3d/VolumetricClouds.js"
import type { CloudLight, CloudPicture } from "../../src/render3d/VolumetricClouds.js"
import { LayeredCloudSystem } from "../../src/render3d/LayeredCloudSystem.js"
import { DEFAULT_WEATHER } from "../../src/engine/model/Weather.js"
import type { CloudLayer } from "../../src/engine/model/CloudLayer.js"
const layer: CloudLayer = { id: "test", type: "stratus", baseM: 1500, thicknessM: 800, coverage: 1, sizeM: 1500, density: 1 }
let texture: ReturnType<typeof createCloudNoise>
beforeAll(() => { texture = createCloudNoise() })
afterAll(() => texture.dispose())

describe("curved cloud shell", () => {
  it("preserves every density and detail byte of the original per-voxel sampling, including periodic seams", () => {
    const detail = createCloudDetail()
    expect(bufferChecksum(texture.image.data as Uint8Array)).toBe(678248549)
    expect(bufferChecksum(detail.image.data as Uint8Array)).toBe(2925206879)
    detail.dispose()
  })

  it("forgets the cached cloud picture and drops its GPU target when the context goes away", () => {
    const deck = new VolumetricCloudLayer(texture, 10000)
    const picture = deck.mesh.userData.cloudPicture as CloudPicture
    const target = new WebGLRenderTarget(2, 2)
    let releases = 0
    target.addEventListener("dispose", () => { releases++ })
    Object.assign(picture, { target, drawnCount: 7 })
    deck.releasePicture()
    expect(picture).toMatchObject({ target: undefined, drawnCount: -1 })
    deck.dispose()
    expect(releases).toBe(1)
  })

  it("reuses a full march for a cropped visibility mask and keeps the main target across cube faces", () => {
    const deck = new VolumetricCloudLayer(texture, 10000)
    const picture = deck.mesh.userData.cloudPicture as CloudPicture
    const camera = new PerspectiveCamera()
    const main = new WebGLRenderTarget(800, 600)
    const mask = new WebGLRenderTarget(400, 300)
    mask.scissorTest = true
    mask.scissor.set(10, 10, 30, 30)
    const probe = new WebGLCubeRenderTarget(128)
    let target: WebGLRenderTarget = main
    const draws: WebGLRenderTarget[] = []
    const renderer = {
      capabilities: { reversedDepthBuffer: true }, shadowMap: { autoUpdate: true },
      getRenderTarget: () => target, setRenderTarget: (next: WebGLRenderTarget) => { target = next },
      getCurrentViewport: (out: Vector4) => out.copy(target.viewport),
      getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
      getClearAlpha: () => 1, getClearColor() {}, setClearColor() {}, clear() {},
      render: () => draws.push(target)
    } as unknown as WebGLRenderer
    picture.prepare(renderer, camera)
    expect(target).toBe(main)
    expect(draws).toHaveLength(1)
    expect(draws[0].width).toBe(400)
    const full = draws[0]
    let releases = 0
    full.addEventListener("dispose", () => releases++)
    target = mask
    picture.prepare(renderer, camera)
    expect(draws).toHaveLength(1)
    target = probe
    picture.prepare(renderer, camera)
    const cube = draws[1]
    expect(cube.width).toBe(64)
    expect(cube).not.toBe(full)
    cube.addEventListener("dispose", () => releases++)
    target = main
    picture.prepare(renderer, camera)
    expect(draws[2]).toBe(full)
    expect(deck.mesh.material.uniforms.cloudPicture.value).toBe(full.texture)
    expect(deck.mesh.material.uniforms.cloudDepth.value).toBe(full.depthTexture)
    expect(releases).toBe(0)
    main.scissorTest = true
    main.scissor.set(10, 10, 30, 30)
    deck.uniforms.evolution.value += 1
    picture.prepare(renderer, camera)
    expect(draws).toHaveLength(4)
    expect(draws[3].scissorTest).toBe(true)
    deck.dispose()
    expect(releases).toBe(2)
    main.dispose()
    probe.dispose()
    mask.dispose()
  })

  it("uses the simpler shader only for decks without holes or individual clouds", () => {
    const deck = new VolumetricCloudLayer(texture, 10000)
    const march = (deck.mesh.userData.cloudPicture as CloudPicture).march
    const cloud = { id: "mass", eastM: 0, northM: 0, baseM: 1500, thicknessM: 800, widthM: 1000, depthM: 1000, rotationDeg: 0, density: 1 }
    deck.update(layer, 2)
    expect(march.defines.PROCEDURAL_DECK).toBe(1)
    const version = march.version
    deck.update(layer, 3)
    expect(march.version).toBe(version)
    deck.update(layer, 2, undefined, [cloud])
    expect(march.defines.PROCEDURAL_DECK).toBeUndefined()
    deck.update(layer, 2, cloud)
    expect(march.defines.PROCEDURAL_DECK).toBeUndefined()
    deck.update(layer, 2)
    expect(march.defines.PROCEDURAL_DECK).toBe(1)
    deck.dispose()
  })

  it("integrates Beer transmission on both sides of 1.5% and through much thicker columns", () => {
    const cloud = new VolumetricCloudLayer(texture, 700)
    cloud.update(layer, 2)
    const up = new Vector3(0, 1, 0)
    for (const transmission of [1, 0.016, 0.015, 0.014, 0.001, 1e-8, 1e-12]) {
      const density = -Math.log(transmission) / (layer.thicknessM * VolumetricCloudLayer.EXTINCTION)
      cloud.densityAt = () => density
      expect(cloud.transmissionAt(up) / transmission).toBeCloseTo(1, 9)
      expect(cloud.transmissionAt(up, layer.baseM - 2 + layer.thicknessM / 2) / Math.sqrt(transmission)).toBeCloseTo(1, 9)
    }
    cloud.dispose()
  })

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
  it("clips distant clouds at the apparent sea horizon even when the local eye is only two metres high", () => {
    const cloud = new VolumetricCloudLayer(texture, 700)
    cloud.update(layer, 2)
    const dip = 0.0058
    cloud.setHorizonSlope(Math.tan(dip))
    const interval = (angle: number) => cloudRayInterval(-Math.sin(angle), 2, 1500, 800, cloud.uniforms.seaM.value)
    expect(interval(dip - 0.00001)).toBeDefined()
    expect(interval(dip + 0.00001)).toBeUndefined()
    expect(cloudTransmissionShader("a_")).toContain("a_seaM")
    cloud.dispose()
  })
  it("attenuates only the volume before the object, progressively inside the layer", () => {
    const cloud = new VolumetricCloudLayer(texture, 700)
    cloud.update(layer, 2)
    const up = new Vector3(0, 1, 0)
    expect(cloud.transmissionAt(up, 1000)).toBe(1)
    // A few tens of metres into it: a cloud takes all of a light within a hundred or two (see EXTINCTION).
    const inside = cloud.transmissionAt(up, 1540)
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

  it("changes its clouds with the time, slowly, and keeps its cover", () => {
    const cloud = new VolumetricCloudLayer(texture, 700)
    cloud.update({ ...layer, type: "cumulus", coverage: 0.55 }, 2)
    const count = 2000
    const sky = (seconds: number) => {
      cloud.setAge(seconds)
      return Array.from({ length: count }, (_, i) => {
        const altitude = Math.asin(0.3 + 0.7 * ((i * 0.618033988749895) % 1))
        const azimuth = (i / count) * Math.PI * 2
        return cloud.transmissionAt({ x: Math.sin(azimuth) * Math.cos(altitude), y: Math.sin(altitude), z: -Math.cos(azimuth) * Math.cos(altitude) }) < 0.5
      })
    }
    const changed = (a: boolean[], b: boolean[]) => a.filter((covered, i) => covered !== b[i]).length / count
    const covered = (a: boolean[]) => a.filter(Boolean).length / count
    const start = sky(0)
    // Ten seconds on, the same sky; twenty minutes on, another one, as covered.
    expect(changed(start, sky(10))).toBeLessThan(0.02)
    const later = sky(1200)
    expect(changed(start, later)).toBeGreaterThan(0.2)
    // Of one sky, whose cover wanders by a few hundredths as it changes, as it does from one seed to another.
    expect(covered(later)).toBeGreaterThan(0.4)
    expect(covered(later)).toBeLessThan(0.7)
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
  // What a lens holds of a heaped cloud's water at the same density (see LENS_DENSITY).
  const thin = VolumetricCloudLayer.LENS_DENSITY
  it("is a lens: full on its axis, thinning to a sharp rim, nothing past it", () => {
    const { clouds, deck } = deckOf(lens)
    expect(deck.uniforms.lens.value).toBe(1)
    expect(deck.densityAt({ x: 0, y: middle, z: 0 })).toBeGreaterThan(0.6 * thin)
    // Half way out (rho 0.5), it is thick to |y| < 0.65 of its half thickness ((1 - rho^2)^1.5), no thicker.
    expect(deck.densityAt({ x: 1500, y: middle + 0.3 * 300, z: 0 })).toBeGreaterThan(0.3 * thin)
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
    expect(Math.min(...samples)).toBeGreaterThan(0.6 * thin)
    clouds.dispose()
  })
  it("stands where it is put while the wind carries its layer, and the layer's hole stays round it", () => {
    const { clouds, deck } = deckOf(lens, 0.5)
    const field = clouds.volumes.find(volume => volume.uniforms.localSize.value.x === 0)!
    clouds.setOffsets({ x: 0, z: 0 }, { [layer.id]: { x: 5000, z: 0 } })
    expect(deck.densityAt({ x: 0, y: middle, z: 0 })).toBeGreaterThan(0.6 * thin)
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
    const runs = column.map(d => d > 0.05 * thin).reduce((count, inside, i, all) => count + (inside && !all[i - 1] ? 1 : 0), 0)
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
  it("keeps physical depth above and below the eye, without clamping to the 700 m display shell", () => {
    const deck = new VolumetricCloudLayer(createCloudNoise(), 700)
    for (const eyeM of [1.6, 5000, 1.6]) {
      deck.update(layer, eyeM)
      expect((deck.mesh.userData.cloudPicture as CloudPicture).march.depthWrite).toBe(true)
      expect((deck.mesh.userData.cloudPicture as CloudPicture).march.fragmentShader).toContain("gl_FragDepth = firstM")
      expect(deck.mesh.material.fragmentShader).toContain("gl_FragDepth = texture2D(cloudDepth, uv).r")
      expect((deck.mesh.userData.cloudPicture as CloudPicture).march.fragmentShader).not.toContain("min(gl_FragCoord.z")
      expect(deck.mesh.material.fragmentShader).not.toContain("CLOUDS_BELOW_EYE")
    }
    deck.dispose()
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
  const eye = { x: 0, y: 1.6, z: 0 }

  it("places the return inside the cloud and conserves the returned flux across the core and halo", () => {
    const volume = lit()
    const u = volume.uniforms
    expect(u.lightCount.value).toBe(1)
    expect(u.lightCenter.value[0].x).toBe(3000)
    expect(u.lightCenter.value[0].y).toBeGreaterThan(layer.baseM - eye.y)
    expect(u.lightCenter.value[0].y).toBeLessThan(layer.baseM + 200)
    const peak = u.lightPeak.value[0].x
    expect(peak).toBeGreaterThan(0.05)
    expect(peak).toBeLessThan(0.12)
    const { x: halo2, y: core2, z: ratio } = u.lightSpread.value[0]
    expect(core2).toBeLessThan(halo2)
    expect(core2 * ratio).toBeCloseTo(halo2, 6)
    const sharpness = 4 * Math.LN2 / lamp.fwhmRad ** 2
    const depth = layer.thicknessM * VolumetricCloudLayer.EXTINCTION * (1 - VolumetricCloudLayer.CLOUD_ASYMMETRY)
    const returned = peak * 2 * Math.PI ** 2 * halo2
    expect(returned / (lamp.rgb[0] * Math.PI / sharpness)).toBeCloseTo(depth / (4 / 3 + depth), 2)
    volume.dispose()
  })

  it("follows a slanting beam to the water it encounters, and leaves no patch in a gap", () => {
    const volume = lit()
    const beam = { ...lamp, axis: { x: 0.6, y: 0.8, z: 0 } }
    let bottom = 1500
    volume.densityAt = p => p.y > bottom ? 1 : 0
    volume.setLights([beam], eye)
    const low = volume.uniforms.lightCenter.value[0].clone()
    bottom += 240
    volume.setLights([beam], eye)
    const high = volume.uniforms.lightCenter.value[0]
    expect(high.y - low.y).toBeCloseTo(240, -1)
    expect(high.x - low.x).toBeCloseTo(180, -1)
    bottom = 2400
    volume.setLights([beam], eye)
    expect(volume.uniforms.lightCount.value).toBe(0)
    volume.dispose()
  })

  it("loses and recovers the return as an isolated cloud drifts across the beam", () => {
    const volume = lit()
    volume.update({ ...layer, coverage: 0 }, eye.y, {
      id: "bank", eastM: lamp.x, northM: 0, widthM: 600, depthM: 600, rotationDeg: 0,
      baseM: layer.baseM, thicknessM: layer.thicknessM, density: 1
    })
    for (const offset of [0, 1000, 0]) {
      volume.setOffset(offset, 0)
      volume.setLights([lamp], eye)
      expect(volume.uniforms.lightCount.value).toBe(offset ? 0 : 1)
    }
    volume.dispose()
  })

  it("dims a return through lower clouds and in a translucent wisp, then clears it when switched off", () => {
    const volume = lit()
    const u = volume.uniforms
    const full = u.lightPeak.value[0].x
    volume.setLights([{ ...lamp, throughCloudsBelow: () => 0.5 }], eye)
    expect(u.lightPeak.value[0].x).toBeCloseTo(full / 2, 6)
    volume.densityAt = () => 0.005
    volume.setLights([lamp], eye)
    expect(u.lightPeak.value[0].x).toBeGreaterThan(0)
    expect(u.lightPeak.value[0].x).toBeLessThan(0.15 * full)
    volume.setLights([], eye)
    expect(u.lightCount.value).toBe(0)
    volume.dispose()
  })
})

describe("an overcast at night", () => {
  it("attenuates a star by more than 22 magnitudes through thick overcast", () => {
    const volume = new VolumetricCloudLayer(texture, 20000)
    volume.update({ id: "overcast", type: "stratocumulus", baseM: 900, thicknessM: 800, coverage: 1, sizeM: 1200, density: 2 }, 1.6)
    expect(volume.transmissionAt({ x: 0, y: 1, z: 0 })).toBeLessThan(10 ** (-0.4 * 22))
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
