import { Instruments } from "../../src/engine/instrument/Instrument.js"
import { GroundCover } from "../../src/render3d/terrain/TerrainSurfaceDetail.js"
import { describe, expect, it, vi } from "vitest"
import { BoxGeometry, BufferGeometry, DirectionalLight, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PerspectiveCamera, Raycaster, Sprite, Texture, Vector3, WebGLCubeRenderTarget } from "three"
import * as gltf from "../../src/render3d/decor/loadGltfScene.js"
import { CloudDimming } from "../../src/render3d/CloudDimming.js"
import type { VolumetricCloudLayer } from "../../src/render3d/VolumetricClouds.js"
import { SceneRenderer } from "../../src/render3d/SceneRenderer.js"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import { RoadSystem } from "../../src/render3d/RoadSystem.js"
import { MirrorSystem } from "../../src/render3d/MirrorSystem.js"
import { CabinMask } from "../../src/render3d/CabinMask.js"
import { HeadlightSystem } from "../../src/render3d/HeadlightSystem.js"
import { AerialPerspective } from "../../src/engine/atmosphere/AerialPerspective.js"

/** The renderer's own tests of what it may skip, which are private (see SceneRenderer.onlyMoved). */
const SceneRendererTesting = SceneRenderer as unknown as { onlyMoved(previous: unknown[], next: unknown[]): boolean }

// Exercise the CPU scene updates without constructing a WebGL context.
function renderer() {
  return Object.assign(Object.create(SceneRenderer.prototype), {
    instrument: Instruments.default, objective: false, terrainProviders: {},
    cloudRendering: "surface", weather: { cloudCover: 0.3, cloudDarkness: 0.2, highCloudCover: 0.1 },
    observerElevationM: 0, cloudFieldOffset: new Vector3(), celestialGroup: new Group(),
    camera: new PerspectiveCamera(), scene: new Group(), decorGroups: new Map(), lampNudges: new Map(), decorPresence: new Map(), decorSunlight: new Map(), pendingTrafficModels: new Map(), skyEventLayers: new Map(), sceneSunBeam: [0, 0, 0], groundRadius: 1000,
    compassForced: false, groundCover: new GroundCover(),
    gaitOffset: { eastM: 0, northM: 0, upM: 0 }, poseCameraY: 1.6,
    // What the real constructor builds from the card — see AdaptiveResolution; nothing here has a card.
    resolution: { beginDrawing(): void {}, endDrawing(): void {}, update(): undefined { return undefined }, reset(): void {} },
    // Also built by the constructor: the roads ride with the patch, so anchoring the decor moves
    // them too (see SceneRenderer.updateDecorAnchoring).
    roadSystem: new RoadSystem(),
    // The air a star's light crosses (see SceneRenderer.arrivingIlluminance).
    air: new AerialPerspective(), siteElevationM: 0,
    // The interpretation's bodies, which the map must not cover either.
    bodySystem: { reflectors: [], sunlitAloft: new Map() },
    // The Sun's light and the scratch its shadow frustum is placed with (see placeShadowFrustum).
    celestialLight: new DirectionalLight(), celestialLightTarget: new Object3D(), lightDirection: new Vector3(0, 1, 0),
    shadowUp: new Vector3(0, 1, 0), shadowAxisX: new Vector3(), shadowAxisY: new Vector3(), shadowWorld: new Vector3(),
    // The mirrors a pointer may be sent on through, and the silhouette of the cabin round the eye (see MirrorSystem, CabinMask): none here.
    mirrors: new MirrorSystem(), cabinMask: new CabinMask(), cabinGroups: []
  })
}

describe("scene playback resource reuse", () => {
  it("retires the searchlights and their contributions when the next sky has none", () => {
    const r = renderer()
    const dispose = vi.fn()
    r.skyEventLayers.set("searchlights", { kind: {}, events: [{}], simulation: { dispose } })
    r.skyEventLight = vi.fn()
    r.skyEventGlare = vi.fn()
    r.skyEventCloudLight = vi.fn()
    r.setSkyEvents({ searchlights: [] })
    r.setSkyEvents(undefined)
    expect(r.skyEventLayers.size).toBe(0)
    expect(dispose).toHaveBeenCalledOnce()
    for (const clear of [r.skyEventLight, r.skyEventGlare, r.skyEventCloudLight]) {
      expect(clear).toHaveBeenCalledExactlyOnceWith("searchlights", [])
    }
  })

  it("releases cloud programs on a new deck and rebinds its uniforms without a unique shader per scene", () => {
    const layer = () => ({ mesh: new Mesh(), uniforms: { baseM: { value: 100 } } }) as unknown as VolumetricCloudLayer
    const a = layer(), b = layer(), material = new MeshBasicMaterial()
    const dispose = vi.spyOn(material, "dispose")
    CloudDimming.apply(material, [a])
    const key = material.customProgramCacheKey()
    CloudDimming.apply(material, [a])
    expect(dispose).not.toHaveBeenCalled()
    CloudDimming.apply(material, [b])
    expect(dispose).toHaveBeenCalledOnce()
    expect(material.customProgramCacheKey()).toBe(key)
    const uniforms: Record<string, unknown> = {}
    material.onBeforeCompile({ uniforms, vertexShader: "", fragmentShader: "" } as never, undefined as never)
    expect(uniforms.dim0_baseM).toBe(b.uniforms.baseM)
    CloudDimming.apply(material, [])
    expect(dispose).toHaveBeenCalledTimes(2)
    expect(material.customProgramCacheKey()).not.toBe(key)
  })

  it("uses the current instrument and restores the visual model on leaving the objective view", () => {
    const r = renderer()
    r.render = vi.fn()
    expect(r.witnessVision).toBe(true)
    r.objectiveView = true
    expect(r.witnessVision).toBe(false)
    r.setInstrument(Instruments.byId("binoculars-zeiss-6x30"))
    expect(r.witnessVision).toBe(false)
    r.objectiveView = false
    expect(r.witnessVision).toBe(true)
    r.setInstrument(Instruments.byId("rectilinear-lens"))
    expect(r.witnessVision).toBe(false)
    r.objectiveView = true
    r.objectiveView = false
    expect(r.witnessVision).toBe(false)
    r.setInstrument(Instruments.default)
    expect(r.witnessVision).toBe(true)
  })

  it("only updates the ground uniform while snow settles during playback", () => {
    const r = renderer()
    const cover = r.groundCover
    Object.assign(r, { frameDirty: false, framesDriven: true, render: vi.fn() })
    r.setWeather({ ...r.weather, snowCover: .4 })
    expect(cover.value.x).toBe(.4)
    expect(r.frameDirty).toBe(true)
    expect(r.render).not.toHaveBeenCalled()
    r.framesDriven = false
    r.setWeather({ ...r.weather, snowCover: 0 })
    expect(cover.value.x).toBe(0)
    expect(r.render).toHaveBeenCalledOnce()
  })

  it("moves wet patches with their source without creating a precipitation mesh", () => {
    const r = renderer()
    r.framesDriven = true
    r.setWeather({ ...r.weather, puddles: .32, snowWater: .2 })
    expect(r.groundCover.value.z).toBe(.32)
    expect(r.groundCover.melt.value.toArray()).toEqual([.2, 0])
    r.frameDirty = false
    r.setWeather({ ...r.weather, puddles: .32, hailWater: .2 })
    expect(r.frameDirty).toBe(true)
    expect(r.groundCover.melt.value.toArray()).toEqual([0, .2])
    expect(r.precipitation).toBeUndefined()
    expect(r.scene.children).toHaveLength(0)
  })

  it("keeps the decor's groups when it is only moved, as an observer walking moves all of it back, and builds them again when anything else changes", () => {
    const r = renderer()
    const tree = { id: "t", kind: "tree" as const, eastM: 5, northM: 10, sizeM: { heightM: 8 } }
    const groups = new Map([["t", new Group()]])
    Object.assign(r, { decorObjects: [tree], decorGroups: groups, observerRoute: undefined, terrainProviders: {} })
    const rebuilt = vi.spyOn(DecorSystem, "build")
    r.setDecor([{ ...tree, eastM: 4, northM: 9 }])
    expect(rebuilt).not.toHaveBeenCalled()
    expect(r.decorGroups.get("t")).toBe(groups.get("t"))
    expect(r.decorObjects[0].eastM).toBe(4)
    rebuilt.mockRestore()
    expect(SceneRendererTesting.onlyMoved([tree], [{ ...tree, sizeM: { heightM: 9 } }])).toBe(false)
    expect(SceneRendererTesting.onlyMoved([tree], [{ ...tree, id: "u" }])).toBe(false)
    expect(SceneRendererTesting.onlyMoved([tree], [tree, tree])).toBe(false)
  })

  /** A renderer that can build its decor whole (see setDecor), models left out. */
  function decorRenderer() {
    const r = renderer()
    Object.assign(r, {
      decorObjects: [], observerRoute: undefined, terrainProviders: {}, decorModelToken: 0, decorModelCredits: new Map(), streetlightLights: new Map(),
      headlightSettings: new Map(), roomReflection: new Group(), lampsLit: new Map(), loadedDecorModels: new Map(), standInScenes: new Map()
    })
    r.reuseLoadedDecorModel = () => true
    r.syncHeadlightBeams = () => undefined
    r.render = () => undefined
    return r
  }

  const lamp = (id: string, northM: number) => ({ id, kind: "streetlight" as const, eastM: 0, northM })

  it("retires the windows of a building's temporary facade when its model arrives", async () => {
    const r = decorRenderer()
    delete r.reuseLoadedDecorModel
    const arrivals: Promise<unknown>[] = []
    r.awaitArrival = (promise: Promise<unknown>) => arrivals.push(promise)
    const file = new Group().add(new Mesh(new BoxGeometry(), new MeshBasicMaterial()))
    const load = vi.spyOn(gltf, "loadGltfScene").mockResolvedValue(file)
    const building = { kind: "building", eastM: 50, northM: 20, sizeM: { heightM: 8, lengthM: 12, widthM: 10 } }
    try {
      r.setDecor([{ ...building, id: "house", model: { url: "https://example.org/house.glb", credit: {} } },
        { ...building, id: "other", eastM: 80 }])
      expect(r.facadeMeshes).toHaveLength(2)
      const [temporary, other] = r.facadeMeshes
      await Promise.all(arrivals)
      expect(load).toHaveBeenCalledOnce()
      // The discarded wall still has a parent, but that parent is no longer in the scene.
      expect(temporary.parent.parent).toBeNull()
      expect(r.facadeMeshes).toHaveLength(1)
      expect(r.facadeMeshes[0]).toBe(other)
    } finally {
      load.mockRestore()
    }
  })

  it("releases a streetlight's cube shadow when the decor leaves", () => {
    const r = decorRenderer()
    r.setDecor([lamp("old", 20)])
    const shadow = new WebGLCubeRenderTarget(16)
    r.streetlightLights.get("old").shadow.map = shadow
    const freed = vi.spyOn(shadow, "dispose")
    r.setDecor([])
    expect(freed).toHaveBeenCalledOnce()
  })

  it.each(["tree", "shrub"])("shares a %s file across objects and edits, then frees its buffers and maps once", async kind => {
    const r = decorRenderer()
    delete r.reuseLoadedDecorModel
    const arrivals: Promise<unknown>[] = []
    r.awaitArrival = (promise: Promise<unknown>) => arrivals.push(promise)
    r.decorModelProvider = { entry: async () => ({ url: "/tree.glb", credit: {} }) }
    const map = new Texture(), envMap = new Texture()
    const material = new MeshBasicMaterial({ map, envMap })
    const geometry = new BoxGeometry()
    const file = new Group().add(new Mesh(geometry, material), new Mesh(geometry, material))
    const released = [geometry, material, map].map(resource => vi.spyOn(resource, "dispose"))
    const environment = vi.spyOn(envMap, "dispose")
    const load = vi.spyOn(gltf, "loadGltfScene").mockResolvedValue(file)
    const plant = (id: string) => ({ id, kind, model: { id: kind + "-" + id }, eastM: 5, northM: 20 })
    try {
      r.setDecor([plant("a"), plant("b")])
      await Promise.all(arrivals)
      expect(load).toHaveBeenCalledOnce()
      expect(r.loadedDecorModels.size).toBe(2)
      r.setDecor([plant("b")])
      await Promise.resolve()
      expect(r.loadedDecorModels.size).toBe(1)
      expect(r.standInScenes.size).toBe(1)
      for (const free of released) expect(free).not.toHaveBeenCalled()
      r.setDecor([])
      await Promise.resolve()
      expect(r.loadedDecorModels.size).toBe(0)
      expect(r.standInScenes.size).toBe(0)
      for (const free of released) expect(free).toHaveBeenCalledOnce()
      expect(environment).not.toHaveBeenCalled()
    } finally {
      load.mockRestore()
    }
  })

  it("releases a personal model that finished loading after another scene took its place", async () => {
    const r = decorRenderer()
    delete r.reuseLoadedDecorModel
    const arrivals: Promise<unknown>[] = []
    r.awaitArrival = (promise: Promise<unknown>) => arrivals.push(promise)
    const geometry = new BoxGeometry()
    const freed = vi.spyOn(geometry, "dispose")
    const load = vi.spyOn(gltf, "loadGltfScene").mockResolvedValue(new Mesh(geometry, new MeshBasicMaterial()))
    try {
      r.setDecor([{ id: "plane", kind: "aircraft", model: { url: "https://example.org/plane.glb", credit: {} }, eastM: 0, northM: 100 }])
      r.setDecor([])
      await Promise.all(arrivals)
      expect(freed).toHaveBeenCalledOnce()
      expect(r.loadedDecorModels.size).toBe(0)
    } finally {
      load.mockRestore()
    }
  })

  it("builds only what a walk planted at the end of the decor, the town already there kept as it was", () => {
    const r = decorRenderer()
    const town = Array.from({ length: 20 }, (_, i) => ({ id: `b${i}`, kind: "building" as const, eastM: i * 12, northM: 30, sizeM: { widthM: 8, lengthM: 10, heightM: 6 } }))
    r.setDecor(town)
    const first = r.decorGroups.get("b0")
    const built = vi.spyOn(DecorSystem, "build")
    const ahead = [{ id: "b20", kind: "building" as const, eastM: 0, northM: 120 }, { id: "t0", kind: "tree" as const, eastM: 4, northM: 110 }]
    // Moved back by the walk as the answer came, as SightingEditorElement.keepDecorInPlace does.
    r.setDecor([...town.map(object => ({ ...object, northM: object.northM - 1 })), ...ahead])
    expect(built).toHaveBeenCalledTimes(2)
    expect(r.decorGroups.get("b0")).toBe(first)
    expect(r.decorGroups.size).toBe(22)
    expect(r.scene.children).toContain(r.decorGroups.get("t0"))
    // Anything else than an addition at the end is the whole decor built again.
    built.mockClear()
    r.setDecor([...r.decorObjects.slice(1), { id: "b21", kind: "building" as const, eastM: 0, northM: 140 }])
    expect(built).toHaveBeenCalledTimes(22)
    built.mockRestore()
  })

  it("moves the streetlights' real lights to the nearest of them as more are planted, never making one more", () => {
    const r = decorRenderer()
    const lamps = Array.from({ length: 8 }, (_, i) => lamp(`l${i}`, 10 * (i + 1)))
    r.setDecor(lamps)
    const lights = new Set(r.streetlightLights.values())
    expect(lights.size).toBe(8)
    r.setDecor([...lamps, lamp("near", 5)])
    expect(r.decorGroups.size).toBe(9)
    expect(new Set(r.streetlightLights.values())).toEqual(lights)
    expect(r.streetlightLights.has("l7")).toBe(false)
    expect(r.streetlightLights.get("near").parent).toBe(r.decorGroups.get("near"))
    expect(r.streetlightLights.get("near").castShadow).toBe(true)
    expect(r.streetlightLights.get("l1").castShadow).toBe(false)
    expect([...lights].filter(light => (light as { castShadow: boolean }).castShadow)).toHaveLength(2)
  })

  it("builds the whole decor again when a light more is wanted, which every program compiled again would follow anyway", () => {
    const r = decorRenderer()
    r.setDecor([lamp("a", 10)])
    const first = r.decorGroups.get("a")
    r.setDecor([...r.decorObjects, lamp("b", 20)])
    expect(r.decorGroups.get("a")).not.toBe(first)
    expect(r.streetlightLights.size).toBe(2)
    expect(r.scene.children.filter((child: Object3D) => child === first)).toHaveLength(0)
  })

  it("projects only the latest instant when a closed map is reopened on a paused picture", () => {
    const r = renderer()
    let x = 0.1
    r.mapSubjectBounds = vi.fn(() => [{ x }])
    r.onMapSubjectBounds = vi.fn()
    r.observerMapOpen = false
    r.collectMapSubjectBounds(false)
    x = 0.8
    r.collectMapSubjectBounds(false)
    expect(r.mapSubjectBounds).not.toHaveBeenCalled()
    r.observerMapOpen = true
    expect(r.mapSubjectBounds).toHaveBeenCalledTimes(1)
    expect(r.onMapSubjectBounds).toHaveBeenCalledWith([{ x: 0.8 }])
    x = 0.6
    r.collectMapSubjectBounds(false)
    expect(r.onMapSubjectBounds).toHaveBeenLastCalledWith([{ x: 0.6 }])
  })

  it("keeps the entire exposure trail even when the map was closed as it was drawn", () => {
    const r = renderer()
    r.exposureSubjectBounds = []
    r.mapSubjectBounds = vi.fn().mockReturnValueOnce([{ x: 0.1 }]).mockReturnValueOnce([{ x: 0.9 }])
    r.onMapSubjectBounds = vi.fn()
    r.observerMapOpen = false
    r.collectMapSubjectBounds(false)
    r.collectMapSubjectBounds(true)
    r.collectMapSubjectBounds(true)
    expect(r.exposureSubjectBounds).toEqual([{ x: 0.1 }, { x: 0.9 }])
    r.observerMapOpen = true
    expect(r.mapSubjectBounds).toHaveBeenCalledTimes(2)
    expect(r.onMapSubjectBounds).not.toHaveBeenCalled()
  })

  it("reports projected aircraft bounds but excludes background scenery", () => {
    const r = renderer()
    const aircraft = new Group()
    aircraft.add(new Mesh(new BoxGeometry(2, 2, 2)))
    aircraft.position.set(6, 2, -10)
    r.decorGroups.set("plane", aircraft)
    r.decorObjects = [{ id: "plane", kind: "aircraft" }, { id: "crop", kind: "crop" }]
    r.decorGroups.set("crop", new Group())
    r.screenPointOf = (direction: Vector3) => direction.z < 0
      ? { ndcX: direction.x / -direction.z, ndcY: direction.y / -direction.z } : undefined
    const right = r.mapSubjectBounds()
    expect(right).toHaveLength(1)
    expect(right[0].x).toBeGreaterThan(0.5)
    expect(right[0].width).toBeGreaterThan(0)
    aircraft.position.x = -6
    expect(r.mapSubjectBounds()[0].x).toBeLessThan(0.5)
    aircraft.position.z = 10
    expect(r.mapSubjectBounds()).toEqual([])
    DecorSystem.dispose(aircraft)
  })
  it("counts the interpretation's bodies as subjects the map must not cover", () => {
    const r = renderer()
    const craft = new Group()
    craft.add(new Mesh(new BoxGeometry(2, 2, 2)))
    craft.position.set(-6, 2, -10)
    r.decorObjects = []
    r.bodySystem = { reflectors: [{ id: "craft", holder: craft, shiny: false }] }
    r.screenPointOf = (direction: Vector3) => direction.z < 0
      ? { ndcX: direction.x / -direction.z, ndcY: direction.y / -direction.z } : undefined
    const bounds = r.mapSubjectBounds()
    expect(bounds).toHaveLength(1)
    expect(bounds[0].x + bounds[0].width).toBeLessThan(0.5)
  })
  it("does not count what is behind the eye or beside the picture as covering it", () => {
    const r = renderer()
    const tractor = new Group()
    tractor.add(new Mesh(new BoxGeometry(3.4, 2.4, 3.2)))
    r.decorObjects = [{ id: "tractor", kind: "vehicle" }]
    r.decorGroups.set("tractor", tractor)
    r.bodySystem = { reflectors: [] }
    // An eye's projection: every direction lands somewhere, the angle from the axis as the radius —
    // what puts a thing behind the observer far outside the picture on every side at once.
    r.screenPointOf = (direction: Vector3) => {
      const angle = Math.acos(Math.max(-1, Math.min(1, -direction.z)))
      const around = Math.atan2(direction.y, direction.x)
      const radius = angle / (Math.PI / 6)
      return { ndcX: radius * Math.cos(around), ndcY: radius * Math.sin(around) }
    }
    tractor.position.set(0, 0, 90)
    expect(r.mapSubjectBounds()).toEqual([])
    tractor.position.set(-40, 0, -10)
    expect(r.mapSubjectBounds()).toEqual([])
    tractor.position.set(0, 0, -30)
    expect(r.mapSubjectBounds()).toHaveLength(1)
  })
  it("keeps compass captions out of the accumulated exposure samples", () => {
    const r = renderer()
    const sprite = new Sprite()
    r.compassSprites = [sprite]
    r.exposureInstants = 1
    r.exposureInstantsDone = 0
    r.exposureInstantAt = vi.fn()
    r.exposureAccumulation = { instantTarget: { scene: { width: 1, height: 1 } }, add: vi.fn() }
    r.renderOnce = vi.fn(() => expect(sprite.visible).toBe(false))
    r.presentExposure = vi.fn()
    r.developExposure()
    expect(r.renderOnce).toHaveBeenCalledOnce()
    expect(sprite.visible).toBe(true)
    expect(r.presentExposure).toHaveBeenCalledOnce()
  })
  it("does not redraw when shown or hidden while no compass exists", () => {
    const r = renderer()
    r.compassSprites = []
    r.render = vi.fn()
    r.setCompassForced(true)
    r.setCompassForced(false)
    expect(r.render).not.toHaveBeenCalled()
  })

  it("redisplays the same exposure when the compass is shown without restarting or resampling it", () => {
    const r = renderer()
    const sprite = new Sprite()
    sprite.visible = false
    r.compassSprites = [sprite]
    r.exposureInstants = 100
    r.exposureInstantsDone = 40
    r.exposureInstantAt = vi.fn()
    r.exposureFrameId = 123
    r.render = vi.fn()
    const develop = vi.fn()
    r.exposureAccumulation = { develop }
    r.renderer = { autoClear: true, render: vi.fn() }
    r.screenPointOf = () => ({ ndcX: 0, ndcY: 0 })
    r.setCompassForced(true)
    expect(sprite.visible).toBe(true)
    expect(develop).toHaveBeenLastCalledWith(r.renderer, 2.5)
    expect(r.renderer.render).toHaveBeenCalledOnce()
    r.setCompassForced(false)
    expect(sprite.visible).toBe(false)
    expect(develop).toHaveBeenCalledTimes(2)
    expect(r.render).not.toHaveBeenCalled()
    expect(r.exposureInstantAt).not.toHaveBeenCalled()
    expect(r.exposureInstantsDone).toBe(40)
    expect(r.exposureFrameId).toBe(123)
    expect(r.renderer.autoClear).toBe(true)
  })
  it("retains star shaders while updating their positions between exposure instants", () => {
    const r = renderer()
    r.starTiers = []
    r.startTwinkle = vi.fn()
    r.syncAnimationLoop = vi.fn()
    const stars = {
      catalog: { count: 1, ra: new Float32Array([6]), dec: new Float32Array([80]), mag: new Float32Array([1]) },
      date: new Date("1990-11-05T18:00:00Z"), observer: { lat: 49, lng: 2, elevationM: 0 }
    }
    r.buildStars(stars, 5)
    const points = r.starTiers.map((tier: { points: Mesh }) => tier.points)
    const materials = points.map((point: Mesh) => point.material)
    const positions = r.starTiers.flatMap((tier: { points: Mesh }) => Array.from(tier.points.geometry.getAttribute("position").array))
    r.buildStars({ ...stars, date: new Date("1990-11-05T18:00:20Z") }, 5)
    expect(r.starTiers.map((tier: { points: Mesh }) => tier.points)).toEqual(points)
    expect(r.starTiers.map((tier: { points: Mesh }) => tier.points.material)).toEqual(materials)
    expect(r.starTiers.flatMap((tier: { points: Mesh }) => Array.from(tier.points.geometry.getAttribute("position").array))).not.toEqual(positions)
    r.buildStars(undefined, 5)
    expect(r.starTiers).toHaveLength(0)
  })
  it("reuses the sky and ground across exposure instants while updating the sky colours", () => {
    const r = renderer()
    r.buildSky({ altitudeDeg: -15, azimuthDeg: 90 })
    r.buildGround()
    const sky = r.skyMesh, ground = r.groundMesh
    const colors = sky.geometry.getAttribute("color")
    const before = Array.from(colors.array)
    const disposeSky = vi.spyOn(sky.material, "dispose")
    const disposeGround = vi.spyOn(ground.material, "dispose")
    for (let i = 0; i < 60; i++) {
      r.buildSky({ altitudeDeg: i / 2, azimuthDeg: 90 + i })
      r.buildGround()
    }
    expect(r.skyMesh).toBe(sky)
    expect(r.skyMesh.geometry.getAttribute("color")).toBe(colors)
    expect(Array.from(colors.array)).not.toEqual(before)
    expect(r.groundMesh).toBe(ground)
    expect(disposeSky).not.toHaveBeenCalled()
    expect(disposeGround).not.toHaveBeenCalled()
    r.observerElevationM = 1000
    r.buildGround()
    expect(r.groundMesh).not.toBe(ground)
    expect(disposeGround).toHaveBeenCalledOnce()
    r.disposeMesh(sky)
    r.disposeMesh(r.groundMesh)
  })
  it("updates interpolated surface weather without replacing geometry or materials", () => {
    const r = renderer()
    r.buildClouds()
    r.buildCirrus()
    const cloud = r.cloudMesh, cirrus = r.cirrusMesh
    const dispose = vi.spyOn(cloud.material, "dispose")
    for (let i = 0; i < 60; i++) {
      r.weather = { cloudCover: 0.3 + i / 1000, cloudDarkness: 0.2 + i / 1000, highCloudCover: 0.1 + i / 1000 }
      r.buildClouds()
      r.buildCirrus()
    }
    expect(r.cloudMesh).toBe(cloud)
    expect(r.cirrusMesh).toBe(cirrus)
    expect(dispose).not.toHaveBeenCalled()
    expect(r.cloudUniforms.coverage.value).toBeCloseTo(0.359)
    expect(r.cirrusUniforms.coverage.value).toBeCloseTo(0.159)
    r.weather.cloudCover = 1
    r.buildClouds()
    expect(r.cloudMesh).toBe(cloud)
    expect(r.computeCloudTransmission({ altitudeDeg: 90, azimuthDeg: 0 })).toBe(0)
    r.weather.cloudCover = 0
    r.weather.highCloudCover = 0
    r.buildClouds()
    r.buildCirrus()
    expect(dispose).toHaveBeenCalledOnce()
    expect(r.cloudMesh).toBeUndefined()
    expect(r.cirrusMesh).toBeUndefined()
  })

  it("keeps crops fixed to the terrain during gait but refits after a real placement change", () => {
    const r = renderer()
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute([-100, 0, -100, 100, 20, -100, -100, 0, 100, 100, 20, 100], 3))
    r.terrainMesh = new Mesh(geometry)
    r.terrainOrigin = { lat: 43, lng: 6 }
    r.terrainMeshOrigin = { lat: 43, lng: 6 }
    const object = { id: "crop", kind: "crop" as const, eastM: 10, northM: 20 }
    r.decorObjects = [object]
    const group = DecorSystem.build(object, false)
    r.decorGroups.set(object.id, group)
    const pose = { lat: 43, lng: 6 }
    const fit = vi.spyOn(DecorSystem, "fitCropToGround")
    r.updateDecorAnchoring(pose, pose)
    const local = group.position.clone().sub(r.terrainMesh.position)
    for (let i = 0; i < 60; i++) {
      r.gaitOffset = { eastM: Math.sin(i) * 0.03, northM: Math.cos(i) * 0.03, upM: 0 }
      r.updateDecorAnchoring(pose, pose, i * 16)
      expect(group.position.clone().sub(r.terrainMesh.position).distanceTo(local)).toBeLessThan(1e-8)
    }
    expect(fit).toHaveBeenCalledOnce()
    object.eastM += 10
    r.updateDecorAnchoring(pose, pose, 1000)
    expect(fit).toHaveBeenCalledTimes(2)
    expect(group.position.y).toBeGreaterThan(local.y)
    fit.mockRestore()
    DecorSystem.dispose(group)
    geometry.dispose()
  })

  // A patch is asked for a hundred and fifty metres on, and lands a second or two later. In that second the ground on screen is still the old
  // patch: it stood where its own origin puts it, and was placed by the origin of the patch to come, which sent the whole ground a hundred and fifty metres
  // away at every request (and back, when the new one landed). The patch fading out under the new one went on standing where it was when it was replaced.
  it("places each patch by its own origin: the one on screen while the next is asked for, and the one fading out", () => {
    const r = renderer()
    const shown = new Mesh(new BufferGeometry())
    const fading = new Mesh(new BufferGeometry())
    r.terrainMesh = shown
    r.terrainMeshOrigin = { lat: 49.1, lng: 2.75 }
    // Asked for, not here yet: it must not move the patch that is.
    r.terrainOrigin = { lat: 49.1013, lng: 2.7518 }
    r.fadingTerrain = { mesh: fading, origin: { lat: 49.0987, lng: 2.7482 }, frameId: 0 }
    r.placeTerrain(49.1004, 2.7508, 0, 0)
    const metresPerDegree = 111320
    expect(shown.position.z).toBeCloseTo(-(49.1 - 49.1004) * metresPerDegree, 1)
    expect(shown.position.x).toBeCloseTo((2.75 - 2.7508) * metresPerDegree * Math.cos(49.1004 * Math.PI / 180), 1)
    // The fading one, a patch behind, stands further behind the observer than the one on screen, by the distance between their two origins.
    expect(fading.position.z - shown.position.z).toBeCloseTo(-(49.0987 - 49.1) * metresPerDegree, 1)
    expect(fading.position.x).toBeLessThan(shown.position.x)
    // And as the observer drives on, both move with him.
    const before = shown.position.z
    r.placeTerrain(49.1010, 2.7508, 0, 0)
    expect(shown.position.z - before).toBeCloseTo(0.0006 * metresPerDegree, 1)
  })
})

describe("a view turned, the world unchanged", () => {
  // A probe is photographed again when the scene's version has moved (see Reflections.refresh): a reader dragging round Duboc's sky made
  // it six renders and a wait for the card four times a second, the drag jerking at a frame of a tenth of a second.
  it("draws a turn of the view without making the eye's photograph of the world out of date", () => {
    const scene = Object.assign(renderer(), { viewTurning: 0, sceneVersion: 0, frameDirty: false, suspended: true, restatingExposure: false,
      resolution: { noteChange(): void {} } }) as unknown as { render(): void, turningView(change: () => void): void, sceneVersion: number, frameDirty: boolean }
    scene.render()
    expect(scene.sceneVersion).toBe(1)
    scene.frameDirty = false
    scene.turningView(() => { scene.render(); scene.render() })
    expect(scene.sceneVersion).toBe(1)
    expect(scene.frameDirty).toBe(true)
    // Once turned, a change is the world's again, even after a turn that threw.
    expect(() => scene.turningView(() => { throw new Error("turn") })).toThrow("turn")
    scene.render()
    expect(scene.sceneVersion).toBe(2)
  })
})

describe("the view turned alone", () => {
  // A drag turns the view twice for each move of the pointer, and asks where the picture now looks in between (see PlayerInspection.keepUnder).
  it("turns the eye at once from the gaze it was last aimed at, without the scene being restated", () => {
    const r = Object.assign(renderer(), { render(): void {} })
    r.lookFrom(90, 5, 0)
    r.setLookOffset(30, -10)
    expect(r.camera.rotation.y).toBeCloseTo(-120 * Math.PI / 180)
    expect(r.camera.rotation.x).toBeCloseTo(-5 * Math.PI / 180)
  })

  // Twenty rays walked over the relief at every frame of a drag round Silly's sky, for shares a turn cannot change (see hideVeilsBehindDecor).
  it("reads what hides the veils again only once the world has changed", () => {
    const r = Object.assign(renderer(), { sceneVersion: 3, glareSprites: new Map(), renderer: {}, veilTargetScratch: new Vector3(), veilsVersion: -1 })
    r.cabinMask = { update(): void {} }
    const veil = { mesh: new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial()), share: 1 }
    ;(veil.mesh.material as unknown as { uniforms: unknown }).uniforms = { uSourceDeg: { value: 0 } }
    r.glareSprites.set("moon", veil)
    const occluded = vi.fn(() => true)
    r.isOccludedToward = occluded
    r.raycastableDecor = () => []
    r.hideVeilsBehindDecor()
    expect(veil.share).toBe(0)
    r.hideVeilsBehindDecor()
    expect(occluded).toHaveBeenCalledTimes(1)
    r.sceneVersion = 4
    r.hideVeilsBehindDecor()
    expect(occluded).toHaveBeenCalledTimes(2)
  })
})

describe("a paused picture dragged round", () => {
  // Paused, no animation loop runs, and only its frames let the pixel ratio follow what they cost: a drag round Duboc's sky in the player's
  // inspection drew every frame at every pixel of a Retina display (see SceneRenderer.followStillChanges).
  it("draws fewer pixels while the changes keep coming, and every pixel again once they stop", async () => {
    vi.useFakeTimers()
    const frames: ((timeMs: number) => void)[] = []
    vi.stubGlobal("requestAnimationFrame", (callback: (timeMs: number) => void) => frames.push(callback))
    try {
      let ratio = 2
      const drawn: number[] = []
      const resolution = { maximum: 2, changing: false, noteChange(): void {}, ratioFor(): number { return this.changing ? 1.5 : 2 } }
      const scene = Object.assign(renderer(), {
        viewTurning: 0, sceneVersion: 0, frameDirty: false, suspended: false, restatingExposure: false, animationsRunning: false,
        pixelRatioHeld: false, animationFrameId: null, framesDriven: false, flushFrameId: null, resolution,
        renderer: { getPixelRatio: () => ratio }, syncAnimationLoop(): void {}, applyPixelRatio(next: number): void { ratio = next },
        drawIfDirty(this: { frameDirty: boolean }): void { if (this.frameDirty) drawn.push(ratio); this.frameDirty = false }
      }) as unknown as { render(): void }
      const nextFrame = (timeMs: number) => frames.splice(0).forEach(frame => frame(timeMs))
      resolution.changing = true
      scene.render()
      nextFrame(16)
      scene.render()
      nextFrame(33)
      expect(drawn).toEqual([1.5, 1.5])
      // Let go: nothing else asks for a frame, yet the still picture is drawn sharp.
      resolution.changing = false
      await vi.advanceTimersByTimeAsync(1000)
      nextFrame(1050)
      expect(drawn).toEqual([1.5, 1.5, 2])
    } finally {
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })
})

describe("the beams of the vehicles", () => {
  function withBeams() {
    const r = renderer()
    r.headlightSystem = new HeadlightSystem(r.scene)
    r.air = { transmittance: () => [1, 1, 1] }
    r.siteElevationM = 0
    r.scatteredSky = { relativeScale: 1 }
    r.camera.position.y = 1.6
    return r
  }
  const at = (r: ReturnType<typeof renderer>) => r.headlightSystem.lamps("observer")[0]
  const lamps = (r: ReturnType<typeof renderer>) => r.headlightSystem.lamps("observer")

  it("gives the observer's own vehicle a beam ahead of the eye, under it, facing the way it goes", () => {
    const r = withBeams()
    r.setObserverHeadlights({ setting: "dipped", headingDeg: 90 })
    const beam = at(r)!
    expect(beam.intensity).toBeGreaterThan(0)
    // East is +x, and the lamps are ahead of the eye and well under it.
    expect(beam.position.x).toBeGreaterThan(2)
    // Two lamps, one either side of the middle of the front: east is +x, so they are north and south of the line the vehicle goes along.
    const [left, right] = lamps(r)
    expect(left.position.x).toBeCloseTo(right.position.x, 3)
    expect(Math.abs(left.position.z - right.position.z)).toBeGreaterThan(1)
    expect(left.position.z + right.position.z).toBeCloseTo(0, 3)
    expect(beam.position.y).toBeLessThan(1.6 - 0.5)
    expect(beam.target.position.x).toBeGreaterThan(beam.position.x + 40)
    // Aimed a little under the horizontal, which is what a dipped beam is.
    expect(beam.target.position.y).toBeLessThan(beam.position.y)
  })

  it("aims north to -z and south to +z, the scene's own convention", () => {
    const r = withBeams()
    r.setObserverHeadlights({ setting: "main", headingDeg: 0 })
    expect(at(r)!.target.position.z).toBeLessThan(-40)
    r.setObserverHeadlights({ setting: "main", headingDeg: 180 })
    expect(at(r)!.target.position.z).toBeGreaterThan(40)
  })

  it("gives the vehicle two beams, one to each lamp, that share the intensity of the setting and cross far ahead", () => {
    const r = withBeams()
    r.setObserverHeadlights({ setting: "dipped", headingDeg: 0 })
    const [one, other] = lamps(r)
    expect(lamps(r)).toHaveLength(2)
    expect(one.intensity).toBeCloseTo(other.intensity, 6)
    // Facing north (-z), the lamps are to the west and the east of the middle, a vehicle's width apart or so.
    expect(Math.abs(one.position.x - other.position.x)).toBeGreaterThan(1)
    expect(Math.abs(one.position.x + other.position.x)).toBeLessThan(0.01)
    // Each is turned a little towards the other: the lamp on the west aims a little east.
    const west = one.position.x < other.position.x ? one : other
    const east = west === one ? other : one
    expect(west.target.position.x - west.position.x).toBeGreaterThan(0)
    expect(east.target.position.x - east.position.x).toBeLessThan(0)
    // The two share what one setting gives: together, the intensity of the beam.
    r.setObserverHeadlights({ setting: "main", headingDeg: 0 })
    expect(lamps(r)[0].intensity + lamps(r)[1].intensity).toBeCloseTo(120_000 * 0.006 * 1, 3)
  })

  it("keeps the beam in the scene when the lights are off, with no intensity: the scene's count of lights does not change", () => {
    const r = withBeams()
    r.setObserverHeadlights({ setting: "dipped", headingDeg: 0 })
    const beam = at(r)!
    r.setObserverHeadlights({ setting: "off", headingDeg: 0 })
    expect(at(r)).toBe(beam)
    expect(beam.intensity).toBe(0)
    r.setObserverHeadlights({ setting: "position", headingDeg: 0 })
    expect(beam.intensity).toBe(0)
    r.setObserverHeadlights({ setting: "main", headingDeg: 0 })
    expect(beam.intensity).toBeGreaterThan(0)
  })

  it("is stronger and narrower on the main beam than on the dipped one, and follows the scene's relative scale", () => {
    const r = withBeams()
    r.setObserverHeadlights({ setting: "dipped", headingDeg: 0 })
    const dipped = { intensity: at(r)!.intensity, angle: at(r)!.angle }
    r.setObserverHeadlights({ setting: "main", headingDeg: 0 })
    expect(at(r)!.intensity).toBeGreaterThan(dipped.intensity)
    expect(at(r)!.angle).toBeLessThan(dipped.angle)
    const before = at(r)!.intensity
    r.scatteredSky = { relativeScale: 0.5 }
    r.setObserverHeadlights({ setting: "main", headingDeg: 0 })
    expect(at(r)!.intensity).toBeCloseTo(before / 2, 3)
  })

  it("puts the lights on at the dusk by itself, and not by day, for a vehicle that is not told (auto)", () => {
    const r = withBeams()
    r.lastAstronomy = { sun: { altitudeDeg: 20 } }
    r.setObserverHeadlights({ setting: "auto", headingDeg: 0 })
    expect(at(r)!.intensity).toBe(0)
    r.lastAstronomy = { sun: { altitudeDeg: -12 } }
    r.setObserverHeadlights({ setting: "auto", headingDeg: 0 })
    expect(at(r)!.intensity).toBeGreaterThan(0)
    // Told, it does what it is told: lights out in the dark.
    r.setObserverHeadlights({ setting: "off", headingDeg: 0 })
    expect(at(r)!.intensity).toBe(0)
  })

  it("has no beam for a recording with no vehicle, and takes it down when the vehicle goes", () => {
    const r = withBeams()
    r.setObserverHeadlights(undefined)
    expect(at(r)).toBeUndefined()
    r.setObserverHeadlights({ setting: "dipped", headingDeg: 0 })
    expect(at(r)).toBeDefined()
    r.setObserverHeadlights(undefined)
    expect(at(r)).toBeUndefined()
  })

  it("puts a decor vehicle's beam at the front of the vehicle, facing the way it faces", () => {
    const r = withBeams()
    const car = { id: "car", kind: "vehicle" as const, eastM: 10, northM: 5, headingDeg: 90 }
    const group = new Group()
    group.position.set(10, 0, -5)
    // Heading 90 is east: the front of the model is -Z, turned a quarter turn to +X.
    group.rotation.y = -Math.PI / 2
    r.headlightSystem.add("car")
    r.aimDecorBeam(car, group, "main")
    const [first, second] = r.headlightSystem.lamps("car")
    const beam = first
    expect(beam.position.x).toBeGreaterThan(10 + 1.5)
    // The two lamps are either side of the vehicle's axis, which runs east to west through z = -5.
    expect((first.position.z + second.position.z) / 2).toBeCloseTo(-5, 3)
    expect(Math.abs(first.position.z - second.position.z)).toBeGreaterThan(1)
    expect(beam.position.y).toBeGreaterThan(0.5)
    expect(beam.position.y).toBeLessThan(1)
    expect(beam.target.position.x).toBeGreaterThan(beam.position.x + 40)
    expect(beam.intensity).toBeGreaterThan(0)
    r.aimDecorBeam(car, group, "position")
    expect(first.intensity).toBe(0)
    expect(second.intensity).toBe(0)
  })

  it("brings the code of the beams in only for a scene that has a vehicle: none for an observer on foot", async () => {
    const r = renderer()
    r.air = { transmittance: () => [1, 1, 1] }
    r.siteElevationM = 0
    r.scatteredSky = { relativeScale: 1 }
    r.compileNextFrameOffThread = () => undefined
    r.render = () => undefined
    r.decorObjects = []
    r.setObserverHeadlights(undefined)
    expect(r.headlightLoading).toBeUndefined()
    expect(r.headlightSystem).toBeUndefined()
    // A vehicle of the observer's: now it loads, once, and the beam is there when it has.
    r.setObserverHeadlights({ setting: "dipped", headingDeg: 0 })
    expect(r.headlightLoading).toBeDefined()
    await r.headlightLoading
    expect(r.headlightSystem).toBeInstanceOf(HeadlightSystem)
    expect(r.headlightSystem.has("observer")).toBe(true)
    r.setObserverHeadlights({ setting: "dipped", headingDeg: 90 })
    expect(r.headlightSystem.size).toBe(1)
  })

  it("gives only the first few vehicles a real beam", () => {
    const r = withBeams()
    for (const id of ["a", "b", "c", "d", "e", "f"]) r.headlightSystem.add(id)
    expect(r.headlightSystem.size).toBe(4)
  })
})

describe("the patch of real ground for scenery out of the observer's reach", () => {
  const object = (kind: string, eastM: number, northM: number, sizeM?: { widthM: number, lengthM: number, heightM: number }, extra: Record<string, unknown> = {}) =>
    ({ id: `${kind}-${eastM}`, kind, eastM, northM, sizeM, ...extra }) as never
  const reach = (decor: unknown[], route?: { lat: number, lng: number }[]) => SceneRenderer.terrainReachFor(decor as never, route)
  const metresPerDegree = 111320

  it("makes none for scenery that is all near: the ground of the observer's reach is wide enough", () => {
    expect(reach([object("building", 300, 100), object("tree", -400, 200)])).toBe(0)
    expect(reach([])).toBe(0)
  })

  it("widens it, for a still observer, to hold the farthest thing that stands on the ground, whole and not in the fade of its rim", () => {
    // Silos 1.2 km off: whole ground out to 1.2 km means a patch where the first 700/900 of it reaches there, 1.6 km or so.
    const radius = reach([object("building", 1122, -476, { widthM: 29, lengthM: 28, heightM: 27 }), object("building", 40, 40)])
    expect(radius).toBeGreaterThan(1500)
    expect(radius).toBeLessThanOrEqual(1700)
  })

  it("keeps it at three kilometres at most", () => {
    expect(reach([object("building", 9000, 0)])).toBe(3000)
  })

  it("leaves out what flies, what moves and the observer's own place: they do not stand on it", () => {
    expect(reach([object("aircraft", 4000, 0), object("vehicle", 3000, 0, undefined, { track: [{ t: 0 }] }), object("observer", 2000, 0)])).toBe(0)
  })

  it("makes none for an observer who goes somewhere: the patches of a drive follow it, and what is out of reach now is within it later", () => {
    const drive = [{ lat: 49.1, lng: 2.75 }, { lat: 49.1 + 800 / metresPerDegree, lng: 2.75 }]
    expect(reach([object("building", 1200, 0)], drive)).toBe(0)
    // A few steps and a turn of the head: the same observer.
    const still = [{ lat: 49.1, lng: 2.75 }, { lat: 49.1 + 5 / metresPerDegree, lng: 2.75 }]
    expect(reach([object("building", 1200, 0)], still)).toBeGreaterThan(1500)
  })
})

// An editor opened on an empty observation redrew its whole picture sixty to a hundred and twenty times a
// second for as long as it was open, of a Sun's flare that was under the horizon and out of the picture.
describe("what keeps the animation loop running", () => {
  function sunAt(altitudeDeg: number, position: Vector3) {
    return Object.assign(renderer(), {
      starTiers: [], precipitation: undefined,
      lensFlare: { mesh: {} }, sunVisible: true, sunWorldPosition: position,
      lastAstronomy: { sun: { altitudeDeg } }, lensFlareScratch: new Vector3(), flareAimScratch: new Vector3()
    })
  }

  it("runs for a Sun above the horizon and in front of the camera", () => {
    expect(sunAt(10, new Vector3(0, 100, -500)).hasAnimations()).toBe(true)
  })

  it("does not run for a Sun behind the camera", () => {
    expect(sunAt(10, new Vector3(0, 100, 500)).hasAnimations()).toBe(false)
  })

  it("does not run for a Sun under the horizon, though its mesh still stands", () => {
    expect(sunAt(-2.9, new Vector3(0, -20, -500)).hasAnimations()).toBe(true)
    expect(sunAt(-10, new Vector3(0, -80, -500)).hasAnimations()).toBe(false)
  })

  it("runs for stars to twinkle, but not for tiers with none in them", () => {
    const r = sunAt(-30, new Vector3(0, -300, 500))
    r.starTiers = [{ brightness: new Float32Array(0) }]
    expect(r.hasAnimations()).toBe(false)
    r.starTiers = [{ brightness: new Float32Array(0) }, { brightness: new Float32Array(3) }]
    expect(r.hasAnimations()).toBe(true)
  })
})

describe("first frame of a replacement recording", () => {
  it("keeps the terrain request of a reading when the account's index finishes first", async () => {
    const r = Object.assign(renderer(), { awaitArrival: (arrival: Promise<unknown>) => arrival })
    let finishAccount!: () => void, finishReading!: () => void
    const account = new Promise<void>(resolve => { finishAccount = resolve })
    const reading = new Promise<void>(resolve => { finishReading = resolve })
    r.terrainProviders = { patches: { ready: account, loaded: false } }
    r.setTerrainOrigin(1, 2)
    r.terrainProviders = { patches: { ready: reading, loaded: false } }
    r.setTerrainOrigin(3, 4)
    const settled = vi.fn()
    r.setTerrainOrigin(5, 6, settled)
    r.setTerrainOrigin = vi.fn()
    finishAccount()
    await account
    expect(r.setTerrainOrigin).not.toHaveBeenCalled()
    finishReading()
    await reading
    expect(r.setTerrainOrigin).toHaveBeenCalledExactlyOnceWith(5, 6, settled)
  })

  it("waits for the card without blocking, drawing again or releasing a newer scene", () => {
    vi.useFakeTimers()
    try {
      const gl = {
        SYNC_GPU_COMMANDS_COMPLETE: 1, TIMEOUT_EXPIRED: 2, fenceSync: vi.fn(() => ({})),
        clientWaitSync: vi.fn().mockReturnValueOnce(2).mockReturnValue(3), flush: vi.fn(), deleteSync: vi.fn()
      }
      const hold = vi.fn()
      const r = Object.assign(renderer(), {
        renderer: { getContext: () => gl }, onFirstFrameHold: hold, frameDirty: true, framesDriven: true,
        skyHoldUntilMs: -1, arrivalDeadlineMs: 0, sceneVersion: 0, sceneSettled: () => true,
        renderOnce: vi.fn(), refreshReflections: vi.fn(), render: vi.fn()
      })
      r.drawIfDirty()
      expect(gl.flush).toHaveBeenCalledOnce()
      vi.advanceTimersByTime(0)
      expect(gl.clientWaitSync).toHaveBeenCalledWith(expect.anything(), 0, 0)
      r.frameDirty = true
      r.drawIfDirty()
      expect(r.renderOnce).toHaveBeenCalledOnce()
      expect(hold).not.toHaveBeenCalled()
      r.holdForNewScene()
      vi.advanceTimersByTime(10)
      expect(hold.mock.calls).toEqual([[true]])
      r.drawIfDirty()
      vi.advanceTimersByTime(0)
      expect(hold.mock.calls).toEqual([[true], [false]])
      expect(gl.deleteSync).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it("keeps the observation clock held through first drawing and pipeline preparation", () => {
    const order: string[] = []
    let elapsed = 0
    const r = Object.assign(renderer(), {
      skyHoldUntilMs: -1, frameDirty: true, framesDriven: true,
      sceneSettled: () => true,
      refreshReflections: vi.fn(),
      renderOnce: vi.fn(() => { order.push("draw"); elapsed += 2000 }),
      prepareViewChanges: vi.fn(() => { order.push("prepare"); elapsed += 3000 }),
      onFirstFrameHold: vi.fn((held: boolean) => {
        expect(held).toBe(false)
        expect(elapsed).toBe(5000)
        order.push("release")
      })
    })
    r.drawIfDirty()
    expect(order).toEqual(["draw", "prepare", "release"])
    expect(r.renderOnce).toHaveBeenCalledOnce()
    expect(r.prepareViewChanges).toHaveBeenCalledOnce()
    r.frameDirty = true
    r.drawIfDirty()
    expect(r.onFirstFrameHold).toHaveBeenCalledOnce()
    expect(r.prepareViewChanges).toHaveBeenCalledOnce()
  })

  it("advances as resources settle, without backing up for late discoveries or counting a timeout twice", async () => {
    vi.useFakeTimers()
    try {
      const progress: number[] = []
      const r = Object.assign(renderer(), {
        framesDriven: true, arrivalsPending: 0, arrivalDeadlineMs: 0, sceneVersion: 0,
        onFirstFrameProgress: (percent: number) => progress.push(percent),
        render: vi.fn(), renderOnce: vi.fn(), refreshReflections: vi.fn()
      })
      let finish!: () => void
      const slow = new Promise<void>(resolve => { finish = resolve })
      r.holdForNewScene(Promise.resolve())
      void r.awaitArrival(slow, 500)
      await vi.advanceTimersByTimeAsync(0)
      expect(progress).toHaveLength(1)
      expect(progress[0]).toBeGreaterThan(0)
      r.holdUntil(Promise.reject(new Error("network")))
      r.holdUntil(slow)
      r.holdUntil(slow)
      await vi.advanceTimersByTimeAsync(500)
      expect(r.arrivalsPending).toBe(2)
      finish()
      await vi.advanceTimersByTimeAsync(0)
      expect(r.arrivalsPending).toBe(0)
      r.drawIfDirty()
      expect(r.refreshReflections).toHaveBeenCalledWith(true)
      r.eyeSettledVersion = r.lastArrivalVersion
      r.drawIfDirty()
      expect(progress.length).toBeGreaterThan(3)
      expect(progress.every((p, i) => p > (progress[i - 1] ?? 0) && p < 100)).toBe(true)
      r.holdForNewScene(Promise.resolve())
      await vi.advanceTimersByTimeAsync(0)
      expect(progress.at(-1)).toBeLessThan(progress.at(-2)!)
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(["loaded", "failed"])("does not uncover the old scene at the sky timeout while the recording is pending (%s)", async status => {
    vi.useFakeTimers()
    try {
      const hold = vi.fn()
      const r = Object.assign(renderer(), {
        onFirstFrameHold: hold, frameDirty: true, framesDriven: true, arrivalsPending: 0,
        arrivalDeadlineMs: 0, sceneVersion: 0, render: vi.fn(), renderOnce: vi.fn(), refreshReflections: vi.fn()
      })
      let finish!: () => void
      const pending = new Promise<void>((resolve, reject) => {
        finish = status === "loaded" ? resolve : () => reject(new Error("network"))
      })
      r.holdForNewScene(pending)
      await vi.advanceTimersByTimeAsync(15000)
      r.drawIfDirty()
      expect(hold.mock.calls).toEqual([[true]])
      expect(r.renderOnce).not.toHaveBeenCalled()
      finish()
      await vi.advanceTimersByTimeAsync(0)
      r.drawIfDirty()
      expect(hold.mock.calls).toEqual([[true], [false]])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe("a scene out of sight", () => {
  function suspendable() {
    const draws: string[] = []
    const r = Object.assign(renderer(), {
      suspended: false, frameDirty: false, contextReleased: false, flushFrameId: null, animationFrameId: null,
      exposureFrameId: null, scatteredSkyFrameId: null, reflectionTimer: undefined, framesDriven: false, animationsRunning: true,
      starTiers: [{ brightness: new Float32Array(3) }], sceneVersion: 0,
      resolution: { noteChange(): void {}, beginDrawing(): void {}, endDrawing(): void {}, update(): undefined { return undefined }, reset(): void {} },
      skyColoursStale: false, lastAstronomy: undefined, compileBeforeNextDraw: false, compiling: undefined, skyHoldUntilMs: null
    })
    return { r, draws }
  }

  it("keeps no animation loop, even for stars to twinkle", () => {
    const { r } = suspendable()
    expect(r.needsAnimationLoop()).toBe(true)
    r.suspend()
    expect(r.needsAnimationLoop()).toBe(false)
    r.suspended = false
    expect(r.needsAnimationLoop()).toBe(true)
  })

  it("remembers a change without scheduling a frame for it", () => {
    const { r } = suspendable()
    const requested = vi.spyOn(globalThis, "requestAnimationFrame").mockReturnValue(1)
    try {
      r.suspend()
      r.render()
      expect(r.frameDirty).toBe(true)
      expect(requested).not.toHaveBeenCalled()
    } finally {
      requested.mockRestore()
    }
  })
})

describe("decor that exists only for a while", () => {
  /** A renderer with one moving aircraft whose track starts at 10 s and ends at 20 s. */
  function withAircraft() {
    const r = renderer()
    const object = {
      id: "traffic-1-0", kind: "aircraft" as const, eastM: 0, northM: 50_000,
      track: [{ t: 10_000, eastM: 0, northM: 50_000, altitudeM: 8000 }, { t: 20_000, eastM: 0, northM: 51_000, altitudeM: 8000 }]
    }
    const group = new Group()
    r.decorObjects = [object]
    r.decorGroups.set(object.id, group)
    r.setDecorPresence(new Map([[object.id, { fromMs: 10_000, untilMs: 20_000 }]]))
    return { r, group }
  }
  const pose = { lat: 43, lng: 6 }

  it("is drawn from its first position to its last, and not before or after", () => {
    const { r, group } = withAircraft()
    for (const [t, visible] of [[0, false], [9_999, false], [10_000, true], [15_000, true], [20_000, true], [20_001, false], [60_000, false]] as const) {
      r.updateDecorAnchoring(pose, pose, t)
      expect(group.visible, `at ${t} ms`).toBe(visible)
    }
  })

  describe("its 3D model", () => {
    /** An aircraft that flies from far off, over the observer, to far off again: 20 km, 3 km, 20 km. */
    function withModelledAircraft() {
      const r = renderer()
      const object = {
        id: "traffic-1-0", kind: "aircraft" as const, eastM: 20_000, northM: 0, model: { id: "amvlab-a320" },
        track: [{ t: 0, eastM: 20_000, northM: 0, altitudeM: 100 }, { t: 10_000, eastM: 3_000, northM: 0, altitudeM: 100 }, { t: 20_000, eastM: 20_000, northM: 0, altitudeM: 100 }]
      }
      r.decorObjects = [object]
      r.decorGroups.set(object.id, new Group())
      r.pendingTrafficModels.set(object.id, object)
      const load = vi.fn(async () => undefined)
      r.loadDecorModel = load
      return { r, load, object }
    }
    const pose = { lat: 43, lng: 6 }

    it("is not fetched while the aircraft is further off than its shape can be seen from", () => {
      const { r, load } = withModelledAircraft()
      r.updateDecorAnchoring(pose, pose, 0)
      expect(load).not.toHaveBeenCalled()
      expect(r.pendingTrafficModels.size).toBe(1)
    })

    it("is fetched once the aircraft comes within 5 km, and only once", () => {
      const { r, load, object } = withModelledAircraft()
      r.updateDecorAnchoring(pose, pose, 10_000)
      expect(load).toHaveBeenCalledTimes(1)
      expect(load).toHaveBeenCalledWith(object, r.decorModelToken)
      r.updateDecorAnchoring(pose, pose, 10_500)
      r.updateDecorAnchoring(pose, pose, 15_000)
      expect(load).toHaveBeenCalledTimes(1)
      expect(r.pendingTrafficModels.size).toBe(0)
    })

    it("is fetched from further off for a longer aircraft, in proportion: an A380 is seen from twice the distance of an A320", () => {
      const at9km = (lengthM: number) => {
        const r = renderer()
        const object = { id: "traffic-1-0", kind: "aircraft" as const, eastM: 9_000, northM: 0, sizeM: { lengthM }, model: { id: "m" },
          track: [{ t: 0, eastM: 9_000, northM: 0, altitudeM: 100 }, { t: 20_000, eastM: 9_000, northM: 0, altitudeM: 100 }] }
        r.decorObjects = [object]
        r.decorGroups.set(object.id, new Group())
        r.pendingTrafficModels.set(object.id, object)
        r.loadDecorModel = vi.fn(async () => undefined)
        r.updateDecorAnchoring(pose, pose, 5_000)
        return r.loadDecorModel as ReturnType<typeof vi.fn>
      }
      expect(at9km(37.6)).not.toHaveBeenCalled()
      expect(at9km(72.7)).toHaveBeenCalledTimes(1)
    })

    it("is not fetched for an aircraft that is not there, however near its resting place", () => {
      const { r, load } = withModelledAircraft()
      r.setDecorPresence(new Map([["traffic-1-0", { fromMs: 12_000, untilMs: 20_000 }]]))
      r.updateDecorAnchoring(pose, pose, 10_000)
      expect(load).not.toHaveBeenCalled()
    })
  })

  it("does not push the far plane out for an aircraft that is not there", () => {
    const { r } = withAircraft()
    r.updateDecorAnchoring(pose, pose, 0)
    const farWhileAbsent = r.camera.far
    r.updateDecorAnchoring(pose, pose, 15_000)
    expect(r.camera.far).toBeGreaterThan(farWhileAbsent)
    expect(r.camera.far).toBeGreaterThan(50_000)
  })

  it("leaves alone an object with no presence, which is always there", () => {
    const { r } = withAircraft()
    const still = new Group()
    r.decorObjects = [...r.decorObjects, { id: "shack", kind: "building", eastM: 5, northM: 5 }]
    r.decorGroups.set("shack", still)
    for (const t of [0, 15_000, 60_000]) {
      r.updateDecorAnchoring(pose, pose, t)
      expect(still.visible).toBe(true)
    }
  })
})

describe("the Sun on an aircraft", () => {
  const pose = { lat: 43, lng: 6 }
  const SUN_MAGNITUDE = -26.74

  /** One aircraft: a white body and a lamp, in a scene whose own light is the Sun at `groundSun` degrees (a beam of what the ground gives it, or none under the horizon). */
  function aircraftUnder(groundSunDeg: number, sunlight: { heightM: number; sunElevationDeg: number }, cloudTransmission = 1) {
    const r = renderer()
    r.lastAstronomy = { sun: { altitudeDeg: groundSunDeg, azimuthDeg: 250, magnitude: SUN_MAGNITUDE } }
    r.cloudTransmission = () => cloudTransmission
    // What the scene's own light is: the beam the ground sees, the way updateCelestialLight works it out, or none.
    const illuminance = 1.3e5 * 1e-4 * 0 + (r.relativeScale as number) * 1.3e5
    const ground = groundSunDeg >= 0 ? r.air.transmittanceFromSpace(0, groundSunDeg).map((t: number) => illuminance * t * cloudTransmission) : [0, 0, 0]
    r.sceneSunBeam = ground
    const group = new Group()
    const body = new Mesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial({ color: 0xffffff }))
    const lamp = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 0xff0000 }))
    lamp.userData = { emissive: true }
    group.add(body, lamp)
    const object = { id: "traffic-1-0", kind: "aircraft" as const, eastM: 0, northM: 0 }
    r.decorObjects = [object]
    r.decorGroups.set(object.id, group)
    r.setDecorSunlight(new Map([[object.id, sunlight]]))
    r.updateDecorAnchoring(pose, pose, 0)
    const emissive = (body.material as MeshLambertMaterial).emissive
    return { r, emissive: [emissive.r, emissive.g, emissive.b], lamp, body }
  }

  it("lights an airliner at cruising height orange against a dusk that has already gone dark on the ground", () => {
    const { emissive } = aircraftUnder(-2, { heightM: 10668, sunElevationDeg: -2 })
    expect(emissive[0]).toBeGreaterThan(0)
    // Reddened by the air the light crosses at a grazing angle, over the thin air above it.
    expect(emissive[0] / emissive[2]).toBeGreaterThan(1.5)
    expect(emissive[0]).toBeGreaterThan(emissive[1])
  })

  it("leaves it dark once the Sun is under its own horizon, and in the night", () => {
    expect(aircraftUnder(-6, { heightM: 10668, sunElevationDeg: -6 }).emissive).toEqual([0, 0, 0])
    expect(aircraftUnder(-30, { heightM: 10668, sunElevationDeg: -30 }).emissive).toEqual([0, 0, 0])
  })

  it("does not light a low aircraft in the dusk that has put the ground in the dark: its horizon is the ground's", () => {
    expect(aircraftUnder(-2, { heightM: 300, sunElevationDeg: -2 }).emissive).toEqual([0, 0, 0])
  })

  it("adds almost nothing at noon, when the scene's own light is already the Sun", () => {
    const dusk = aircraftUnder(-2, { heightM: 10668, sunElevationDeg: -2 }).emissive
    const noon = aircraftUnder(45, { heightM: 10668, sunElevationDeg: 45 }).emissive
    // At altitude the beam is only slightly whiter than at the ground: a fraction of what the dusk adds to an unlit body.
    expect(noon[1]).toBeLessThan(dusk[1] * 0.5)
  })

  it("keeps the Sun off an aircraft under the observer's overcast, but not one above every deck", () => {
    const under = aircraftUnder(-0.2, { heightM: 5000, sunElevationDeg: -0.2 }, 0.0)
    const above = aircraftUnder(-0.2, { heightM: 10668, sunElevationDeg: -0.2 }, 0.0)
    expect(under.emissive).toEqual([0, 0, 0])
    expect(above.emissive[0]).toBeGreaterThan(0)
  })

  it("never touches the lamps, which are lights and not surfaces", () => {
    const { lamp } = aircraftUnder(-2, { heightM: 10668, sunElevationDeg: -2 })
    expect((lamp.material as MeshBasicMaterial).color.getHex()).toBe(0xff0000)
    expect("emissive" in (lamp.material as object)).toBe(false)
  })

  it("is the same body again once the Sun has left it", () => {
    const { r, body, emissive } = aircraftUnder(-2, { heightM: 10668, sunElevationDeg: -2 })
    expect(emissive[0]).toBeGreaterThan(0)
    r.setDecorSunlight(new Map([["traffic-1-0", { heightM: 10668, sunElevationDeg: -9 }]]))
    r.updateDecorAnchoring(pose, pose, 0)
    expect((body.material as MeshLambertMaterial).emissive.r).toBe(0)
  })

  it("leaves a still object alone: only what the scene was told flies is lit from above", () => {
    const r = renderer()
    r.lastAstronomy = { sun: { altitudeDeg: -2, azimuthDeg: 250, magnitude: SUN_MAGNITUDE } }
    const group = new Group()
    const body = new Mesh(new BoxGeometry(1, 1, 1), new MeshLambertMaterial({ color: 0xffffff }))
    group.add(body)
    r.decorObjects = [{ id: "shack", kind: "building", eastM: 5, northM: 5 }]
    r.decorGroups.set("shack", group)
    r.updateDecorAnchoring(pose, pose, 0)
    expect((body.material as MeshLambertMaterial).emissive.r).toBe(0)
  })
})

describe("pointing at an aircraft of the record of air traffic", () => {
  /** Aircraft ten kilometres off, none of them a pixel across: a ray never meets them, so they are picked by angle. */
  function sky() {
    const r = renderer()
    r.raycaster = new Raycaster()
    r.camera.position.set(0, 0, 0)
    r.camera.fov = 60
    r.camera.updateProjectionMatrix()
    r.camera.updateMatrixWorld(true)
    const place = (id: string, x: number, y: number, z: number, visible = true) => {
      const group = new Group()
      group.position.set(x, y, z)
      group.visible = visible
      r.decorGroups.set(id, group)
    }
    place("traffic-aaaaaa-0", 0, 1000, -10000)
    place("traffic-bbbbbb-0", 5000, 1000, -10000)
    place("traffic-cccccc-0", 0, 1000, -10000, false)
    place("shack", 0, 0, -50)
    return r
  }

  it("picks the aircraft nearest the pointer, though it is under a pixel across", () => {
    const r = sky()
    // The first stands 5.7 degrees up, dead ahead; the second 26.6 degrees to the right.
    const ahead = new Vector3(0, 1000, -10000).project(r.camera)
    expect(r.pickTrafficAt(ahead.x, ahead.y)).toBe("traffic-aaaaaa-0")
    const right = new Vector3(5000, 1000, -10000).project(r.camera)
    expect(r.pickTrafficAt(right.x, right.y)).toBe("traffic-bbbbbb-0")
  })

  it("picks nothing when the pointer is far from every aircraft", () => {
    const r = sky()
    expect(r.pickTrafficAt(-0.9, -0.9)).toBeUndefined()
  })

  it("does not pick an aircraft that is not there, nor anything the recording stands in the decor", () => {
    const r = sky()
    r.decorGroups.get("traffic-aaaaaa-0")!.visible = false
    const hidden = new Vector3(0, 1000, -10000).project(r.camera)
    // The hidden ones are not picked; what is near the pointer is the next, or none.
    expect(r.pickTrafficAt(hidden.x, hidden.y)).not.toBe("traffic-aaaaaa-0")
    expect(r.pickTrafficAt(hidden.x, hidden.y)).not.toBe("traffic-cccccc-0")
    const shack = new Vector3(0, 0, -50).project(r.camera)
    expect(r.pickTrafficAt(shack.x, shack.y)).not.toBe("shack")
  })
})

describe("the Sun's shadow as the observer walks", () => {
  it("keeps each shadow texel on the same ground while the world slides under the eye", () => {
    const light = new DirectionalLight()
    light.shadow.mapSize.set(1024, 1024)
    Object.assign(light.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120 })
    const r = Object.assign(Object.create(SceneRenderer.prototype), {
      celestialLight: light, celestialLightTarget: new Object3D(), lightDirection: new Vector3(0.3, 0.12, -0.9).normalize(),
      shadowUp: new Vector3(0, 1, 0), shadowAxisX: new Vector3(), shadowAxisY: new Vector3(), shadowWorld: new Vector3(),
      bodyOrigin: { x: 0, z: 0 }, shadowLightDistanceM: 850
    })
    const texel = 240 / 1024
    // Where a fixed point of the world falls on the shadow map, in texels, for a world slid by (x, z).
    const texelOf = (x: number, z: number) => {
      r.bodyOrigin = { x, z }
      r.placeShadowFrustum()
      light.shadow.camera.position.copy(light.position)
      light.shadow.camera.lookAt(r.celestialLightTarget.position)
      light.shadow.camera.updateMatrixWorld()
      const point = new Vector3(5 + x, 0, -7 + z).applyMatrix4(light.shadow.camera.matrixWorldInverse)
      return [point.x / texel, point.y / texel]
    }
    const [x0, y0] = texelOf(0, 0)
    for (const [x, z] of [[0.013, 0.004], [0.37, -1.2], [11.1, 7.45]]) {
      const [x1, y1] = texelOf(x, z)
      // The same fraction of a texel: the world moved by whole texels as far as the map is concerned.
      expect(Math.abs(((x1 - x0) % 1 + 1.5) % 1 - 0.5)).toBeLessThan(1e-3)
      expect(Math.abs(((y1 - y0) % 1 + 1.5) % 1 - 0.5)).toBeLessThan(1e-3)
    }
  })
})

describe("the Sun's shadow box", () => {
  it("takes in a body standing past the decor's couple of hundred metres, and narrows back", () => {
    const light = new DirectionalLight()
    light.shadow.mapSize.set(1024, 1024)
    Object.assign(light.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120 })
    let reach = 270
    const r = Object.assign(Object.create(SceneRenderer.prototype), {
      celestialLight: light, celestialLightTarget: new Object3D(), lightDirection: new Vector3(0.3, 0.12, -0.9).normalize(),
      shadowUp: new Vector3(0, 1, 0), shadowAxisX: new Vector3(), shadowAxisY: new Vector3(), shadowWorld: new Vector3(),
      bodyOrigin: { x: 0, z: 0 }, shadowLightDistanceM: 850, shadowHalfExtentM: 120,
      camera: { position: new Vector3() }, bodySystem: { reachFrom: () => reach }
    })
    r.fitShadowToBodies()
    const camera = light.shadow.camera
    expect(camera.right).toBeGreaterThanOrEqual(270)
    expect(light.shadow.mapSize.x).toBe(2048)
    // Deep enough for the box seen from the light, which stands beyond that depth.
    expect(camera.far - camera.near).toBeGreaterThanOrEqual(2 * camera.right)
    expect(camera.near).toBeGreaterThan(0)
    reach = 40
    r.fitShadowToBodies()
    expect(camera.right).toBe(120)
    expect(light.shadow.mapSize.x).toBe(1024)
  })
})

describe("shader preparation during a drive", () => {
  function compiling() {
    const r = renderer()
    const compile = vi.fn(() => new Set())
    r.drawn = 1
    r.compileTarget = {}
    r.facadeMeshes = []
    r.emitterLights = { prepareNear: vi.fn() }
    r.withTrees = (draw: () => void) => draw()
    r.renderer = { compile, extensions: { get: () => null }, getRenderTarget: () => null, setRenderTarget: vi.fn() }
    return r
  }

  it("collects linked uniforms during the initial hold, never during a live replacement", async () => {
    const r = compiling()
    const ground = new Mesh()
    const program = { isReady: () => true, getUniforms: vi.fn() }
    r.renderer.compile.mockReturnValue(new Set([ground.material]))
    r.renderer.extensions.get = () => ({})
    r.renderer.properties = { get: () => ({ programs: new Map([["linear", program]]) }) }
    r.skyHoldUntilMs = performance.now() + 1000
    await r.compileOffThread()
    expect(program.getUniforms).toHaveBeenCalledOnce()
    await r.compileOffThread(new Set([ground]))
    r.skyHoldUntilMs = null
    await r.compileOffThread()
    expect(program.getUniforms).toHaveBeenCalledOnce()
  })

  it("collects each ready variant while other initial variants still link", async () => {
    vi.useFakeTimers()
    try {
      const r = compiling(), material = new Mesh().material
      let linked = false
      const ready = { isReady: () => true, getUniforms: vi.fn() }
      const waiting = { isReady: () => linked, getUniforms: vi.fn() }
      r.renderer.compile.mockReturnValue(new Set([material]))
      r.renderer.extensions.get = () => ({})
      r.renderer.properties = { get: () => ({ programs: new Map([["ready", ready], ["waiting", waiting]]) }) }
      r.skyHoldUntilMs = performance.now() + 1000
      const pending = r.compileOffThread()
      expect(ready.getUniforms).toHaveBeenCalledOnce()
      expect(waiting.getUniforms).not.toHaveBeenCalled()
      linked = true
      await vi.advanceTimersByTimeAsync(10)
      await pending
      expect(waiting.getUniforms).toHaveBeenCalledOnce()
    } finally { vi.useRealTimers() }
  })

  it("keeps the first view and shadow state intact if the offscreen sample fails", () => {
    const r = compiling()
    const before = {}, light = new DirectionalLight(), stalk = new Mesh()
    r.scene.add(light)
    const dispose = vi.fn()
    r.observerRoute = [{ lat: 1, lng: 2 }, { lat: 1.01, lng: 2 }]
    r.cropSystem = { sampleStalk: () => Object.assign(stalk, { dispose }) }
    r.bodySystem = { prepareOpaque: vi.fn() }
    r.renderer.shadowMap = { autoUpdate: true, needsUpdate: true }
    r.renderer.getRenderTarget = () => before
    r.renderer.render = (scene: Group) => {
      expect(scene).not.toBe(r.scene)
      expect(scene.children).toContain(light)
      expect(scene.children).toContain(stalk)
      expect(r.renderer.shadowMap).toEqual({ autoUpdate: false, needsUpdate: false })
      throw Error("interrupted")
    }
    expect(() => r.prepareViewChanges()).toThrow("interrupted")
    expect(light.parent).toBe(r.scene)
    expect(r.renderer.setRenderTarget).toHaveBeenLastCalledWith(before)
    expect(r.renderer.shadowMap).toEqual({ autoUpdate: true, needsUpdate: true })
    expect(dispose).toHaveBeenCalledOnce()
  })

  it.each([true, false])("draws replacement ground on this tick only if all variants are ready (%s)", async ready => {
    vi.useFakeTimers()
    try {
      const r = compiling()
      const ground = new Mesh()
      r.scene.add(ground)
      r.renderer.compile.mockReturnValue(new Set([ground.material]))
      r.renderer.extensions.get = () => ({})
      let linked = ready
      const programs = new Map([["canvas", { isReady: () => true }], ["linear", { isReady: () => linked }]])
      r.renderer.properties = { get: () => ({ programs }) }
      Object.assign(r, { frameDirty: true, framesDriven: true, refreshReflections: vi.fn(), renderOnce: vi.fn(), render: vi.fn() })
      r.compileGroundChange(ground)
      r.drawIfDirty()
      expect(r.renderOnce).toHaveBeenCalledTimes(ready ? 1 : 0)
      if (!ready) {
        expect(r.frameDirty).toBe(true)
        linked = true
        await vi.advanceTimersByTimeAsync(10)
        expect(r.render).toHaveBeenCalledOnce()
        r.drawIfDirty()
        expect(r.renderOnce).toHaveBeenCalledOnce()
      }
    } finally {
      vi.useRealTimers()
    }
  })

  it("only visits the new ground once with the scene lights and leaves its parents intact", async () => {
    const r = compiling()
    const ground = new Mesh(), roads = new Group(), gone = new Group()
    r.scene.add(ground, roads, new Group())
    for (const root of [ground, roads, roads, gone]) r.compileGroundChange(root)
    await r.compileOffThread()
    expect(r.renderer.compile).toHaveBeenCalledTimes(1)
    const [subject, camera, environment] = r.renderer.compile.mock.calls[0]
    expect(subject.children).toEqual([ground, roads])
    expect(camera).toBe(r.camera)
    expect(environment).toBe(r.scene)
    expect(ground.parent).toBe(r.scene)
    expect(roads.parent).toBe(r.scene)
    expect(r.renderer.setRenderTarget).toHaveBeenLastCalledWith(null)
  })

  it("coalesces requests behind the loader until arrivals finish, without extending the hold", () => {
    for (const expired of [false, true]) {
      const r = compiling()
      Object.assign(r, { frameDirty: true, skyHoldUntilMs: performance.now() + 1000, arrivalsPending: 2, render: vi.fn() })
      r.compileNextFrameOffThread()
      r.drawIfDirty()
      r.arrivalsPending--
      r.compileNextFrameOffThread()
      r.drawIfDirty()
      expect(r.renderer.compile).not.toHaveBeenCalled()
      expect(r.frameDirty).toBe(true)
      if (expired) r.skyHoldUntilMs = performance.now() - 1
      else r.arrivalsPending--
      r.drawIfDirty()
      expect(r.renderer.compile).toHaveBeenCalledTimes(1)
    }
  })

  it("keeps a full compile requested before or after a road change", async () => {
    for (const first of [true, false]) {
      const r = compiling()
      if (first) r.compileNextFrameOffThread()
      r.compileGroundChange(new Mesh())
      if (!first) r.compileNextFrameOffThread()
      await r.compileOffThread()
      expect(r.renderer.compile).toHaveBeenCalledTimes(1)
      expect(r.renderer.compile.mock.calls[0][0]).toBe(r.scene)
      expect(r.renderer.setRenderTarget.mock.calls).toEqual([[r.compileTarget], [null]])
      expect(r.emitterLights.prepareNear).toHaveBeenCalledBefore(r.renderer.compile)
    }
  })
})

describe("préparation du terrain sur un trajet enregistré", () => {
  it("réserve une seule zone et conserve le relief visible jusqu'au raccord", async () => {
    const builder = await import("../../src/render3d/terrain/TerrainMeshBuilder.js")
    const build = vi.spyOn(builder, "buildTerrainMesh").mockResolvedValue({ mesh: new Mesh(), attribution: "" })
    try {
      const current = { lat: 49, lng: 2, radiusM: 900 }
      const next = { ...current, lat: 49.002 }
      const patches = { loaded: true, forRoute: vi.fn().mockReturnValue(current) }
      const visible = new Mesh()
      const r = Object.assign(Object.create(SceneRenderer.prototype), {
        terrainProviders: { patches }, observerRoute: [current, next], terrainMesh: visible,
        terrainMeshOrigin: current, terrainOrigin: current, terrainRadius: 900, decorObjects: [],
        decorTime: 0, lastPredictionMs: -Infinity, prepareTerrain: vi.fn().mockResolvedValue(undefined),
        disposeMesh: vi.fn()
      })
      const future = vi.fn(() => ({ ...next, elevationM: 0 }))
      r.anticipateTerrain(future)
      expect(build).not.toHaveBeenCalled()
      patches.forRoute.mockReturnValue(next)
      r.decorTime = 100
      r.anticipateTerrain(future)
      expect(future).toHaveBeenCalledTimes(1)
      for (const t of [200, 400, 600]) {
        r.decorTime = t
        r.anticipateTerrain(future)
      }
      expect(build).toHaveBeenCalledTimes(1)
      expect(r.prepareTerrain).toHaveBeenCalledTimes(1)
      expect(r.terrainMesh).toBe(visible)
      expect(r.ahead.matches(next.lat, next.lng, 900, visible)).toBe(true)
      patches.forRoute.mockReturnValue(current)
      r.decorTime = 0
      r.anticipateTerrain(future)
      await Promise.resolve()
      expect(r.ahead).toBeUndefined()
      expect(r.disposeMesh).toHaveBeenCalledTimes(1)
    } finally {
      build.mockRestore()
    }
  })
})

it("samples both ground triangles and refreshes the bounds after a grid change", () => {
  const renderer = Object.create(SceneRenderer.prototype)
  const geometry = new BufferGeometry()
  const position = new Float32BufferAttribute([0, 0, 0, 2, 2, 0, 0, 4, 2, 2, 10, 2], 3)
  geometry.setAttribute("position", position)
  const mesh = new Mesh(geometry)
  expect(renderer.groundYOfPatch(mesh, .5, .5)).toBe(1.5)
  expect(renderer.groundYOfPatch(mesh, 1.5, 1.5)).toBe(6.5)
  expect(renderer.groundYOfPatch(mesh, 3, 3)).toBe(10)
  position.setX(1, 4)
  position.setX(3, 4)
  position.needsUpdate = true
  expect(renderer.groundYOfPatch(mesh, 2, 0)).toBe(1)
})

describe("the ground far scenery stands on", () => {
  const patch = (halfM: number, heightM: number) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute([-halfM, heightM, -halfM, halfM, heightM, -halfM, -halfM, heightM, halfM, halfM, heightM, halfM], 3))
    return new Mesh(geometry)
  }

  // The lighthouse of Orfordness, 8 km from Rendlesham's fields, stood on the height of the edge of the patch round the witness, whole above the horizon.
  it("is the far ring's past the patch of the place, and the patch's nearest with no ring", () => {
    const renderer = Object.assign(Object.create(SceneRenderer.prototype), { terrainMesh: patch(900, 15), terrainRadius: 900, terraces: [], siteElevationM: 100 })
    expect(renderer.groundYUnder(8000, 0)).toBe(15)
    renderer.farRing = { mesh: patch(38000, -4), origin: { lat: 52, lng: 1.4 } }
    expect(renderer.groundYUnder(8000, 0)).toBe(-4)
    expect(renderer.footprintGround()(8000, 0)).toBe(-4)
    expect(renderer.groundYUnder(500, 0)).toBe(15)
  })

  it("is asked for once the scenery that needs it has come, and not again at every frame", () => {
    const place = { lat: 52.0885, lng: 1.4488 }
    const buildFarRing = vi.fn()
    const renderer = Object.assign(Object.create(SceneRenderer.prototype), {
      terrainMesh: patch(900, 15), terrainMeshOrigin: place, terrainRadius: 900, siteElevationM: 20, decorReferencePose: place, decorObjects: [], buildFarRing
    })
    renderer.groundFarDecor()
    expect(buildFarRing).not.toHaveBeenCalled()
    renderer.decorObjects = [{ id: "lighthouse", kind: "building", eastM: 8500, northM: 0 }]
    renderer.groundFarDecor()
    renderer.groundFarDecor()
    expect(buildFarRing).toHaveBeenCalledTimes(1)
  })
})

describe("an eye's glare round a lamp", () => {
  it("does not grow with a picture a reader magnifies, and is never under a pixel", () => {
    const renderer = Object.assign(Object.create(SceneRenderer.prototype), {
      camera: { fov: 60 }, renderer: { getDrawingBufferSize: () => ({ y: 1000 }) }, magnification: 1
    })
    expect(renderer.lampBloomRadiusRad()).toBeUndefined()
    renderer.setMagnification(40)
    renderer.camera.fov = 1.5
    expect(renderer.lampBloomRadiusRad()).toBeCloseTo(DecorSystem.EYE_GLARE_RADIUS_RAD / 40, 9)
    renderer.setMagnification(200)
    expect(renderer.lampBloomRadiusRad()).toBeCloseTo(1.5 * Math.PI / 180 / 1000, 9)
  })
})
