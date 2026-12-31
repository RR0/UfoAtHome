import { describe, expect, it, afterEach, beforeAll, vi } from "vitest"
import { DecorSystem } from "../../src/render3d/DecorSystem.js"
import { InterpretationRegistry } from "../../src/modules/interpretations/interpretationSources.js"
import { InterpretationKinds } from "../../src/modules/interpretations/InterpretationKind.js"
import { SourceCredentials } from "../../src/engine/source/SourceCredentials.js"
import { sightingLabels_en } from "../../src/component/messages/SightingLabels_en.js"
import { Vector3 } from "three"
import { EditorView } from "@codemirror/view"
import { register, ELEMENT_NAME } from "../../src/component/SightingEditorElement.js"
import type { SceneElement } from "../../src/component/SceneElement.js"
import type { SightingEditorElement } from "../../src/component/SightingEditorElement.js"
import type { PolygonShape, Shape } from "../../src/engine/shape/Shape.js"
import { ShapeHandles } from "../../src/engine/shape/ShapeHandles.js"
import { ApparentSize } from "../../src/engine/shape/ApparentSize.js"
import { ImageProjection } from "../../src/engine/instrument/ImageProjection.js"
import type { WeatherProvider } from "../../src/engine/weather/WeatherProvider.js"
import type { Weather } from "../../src/engine/model/Weather.js"
import { DEFAULT_WEATHER } from "../../src/engine/model/Weather.js"
import { ModuleRegistry } from "../../src/modules/ModuleRegistry.js"
import { SOUND_KINDS } from "../../src/engine/model/Sound.js"
import { sightingEditorMessages_en } from "../../src/component/messages/SightingEditorMessages_en.js"
import { Comets } from "../../src/engine/astronomy/Comets.js"
import { Novae } from "../../src/engine/astronomy/Novae.js"
import type { PlaceMatch, PlaceProvider } from "../../src/engine/place/PlaceProvider.js"

register()

// SightingEditorElement now nests a <rr0-scene> (see its own class doc comment) instead of a bare
// <rr0-ufo>, so mounting it also constructs a SceneRenderer — which jsdom's <canvas> can't back
// with a real WebGL context (no native `canvas` package here, same reason as the 2D mock below).
// Stubbed out entirely: these tests exercise the 2D shape/appearance/observer/time editing logic,
// not 3D rendering, which has no unit tests of its own for the same jsdom-has-no-WebGL reason
// (see SceneRenderer.ts's own lack of a dedicated test file).
vi.mock("../../src/render3d/SceneRenderer.js", () => ({
  SceneRenderer: class {
    resize(): void {}
    setObserverPose(): void {}
    turningView(change: () => void): void { change() }
    setLookOffset(): void {}
    cloudDirectionAt() { return { x: 0, y: 0.4, z: -0.9165 } }
    setCloudRendering(): void {}
    setCloudOffset(): void {}
    setGait(): void {}
    setTerrainOrigin(): void {}
    setObserverRoute(): void {}
    setObserverHeadlights(): void {}
    setStatedRoads(): void {}
    setAdoptedRoads(): void {}
    surveyedRoads(): undefined { return undefined }
    setTraces(): void {}
    setTracesShown(): void {}
    setTerrainProviders(): void {}
    setPlaceMesh(): void {}
    setPlaceMeshHides(): void {}
    get currentTerrainAttribution(): undefined {
      return undefined
    }
    setDecorModelProvider(): void {}
    entryOfDecorModel(): Promise<undefined> { return Promise.resolve(undefined) }
    get currentDecorModelCredits(): never[] {
      return []
    }
    setAstronomy(): void {}
    setShowCompass(): void {}
    setCompassPoints(): void {}
    setCompassForced(): void {}
    setWeather(): void {}
    setDecor(): void {}
    groundAltitudeM = 0
    setDecorPresence(): void {}
    setDecorSunlight(): void {}
    setContrails(): void {}
    setContrailSunlight(): void {}
    setReferences(): void {}
    setReferencesShown(): void {}
    setReferencesTime(): void {}
    setReferenceView(): void {}
    referenceFailure(): undefined {
      return undefined
    }
    /** A loaded 3:2 photograph, so the editor can tell the picture from the scene around it. */
    referenceAspect(): number {
      return 1.5
    }
    directionAt(): { x: number; y: number; z: number } {
      return { x: 0, y: 0, z: -1 }
    }
    setPhenomena(): void {}
    horizonDirection(azimuthDeg: number) {
      const azimuth = azimuthDeg * Math.PI / 180
      return { x: Math.sin(azimuth), y: 0, z: -Math.cos(azimuth) }
    }
    screenPointOf(): undefined {
      return undefined
    }
    updateDecorAnchoring(): void {}
    setBodies(): void {}
    pickPlacedBodyAt(): undefined { return undefined }
    /** Every body covers the middle of the picture, a fifth of it across. */
    bodyScreenBox() { return { minX: -0.1, minY: -0.1, maxX: 0.1, maxY: 0.1 } }
    get bodyGround() { return { heightAt: () => 0 } }
    updateDecorLitState(): void {}
    pickBodyAt(): undefined {
      return undefined
    }
    pickLampAt(): undefined {
      return undefined
    }

    pickDecorAt(): undefined {
      return undefined
    }
    decorDistanceM() {
      return undefined
    }
    pickFacadeWindowAt(): undefined {
      return undefined
    }
    windowScreenQuad(): undefined {
      return undefined
    }
    decorScreenBox(): undefined {
      return undefined
    }
    decorGrabHeightAt(): number {
      return 0
    }
    decorMetresPerNdcY(): number {
      return 0
    }
    setLightning(): void {}
    updateLightning(): void {}
    setSatellites(): void {}
    setSkyEvents(): void {}
    pickTrafficAt(): undefined {
      return undefined
    }
    pickOpticsAt(): undefined {
      return undefined
    }
    pickPeakAt(): undefined {
      return undefined
    }

    pickRailwayAt(): undefined {
      return undefined
    }
    pickSatelliteAt(): undefined {
      return undefined
    }
    pickStarAt(): undefined {
      return undefined
    }
    decorDistancesAt(): { behindM?: number; inFrontM?: number } {
      return {}
    }
    setInstrument(): void {}
    setInstrumentGain(): void {}
    setLightPollution(): void {}
    setLightPollutionAround(): void {}
    setRecordingTime(): void {}
    setRetinaHistory(): void {}
    setMedium(): void {}
    setLensGhosts(): void {}
    pickGhostAt(): undefined { return undefined }
    pickAfterimageAt(): boolean { return false }
    pickDropAt(): boolean { return false }
    setPerception(): void {}
    setSkyUnknown(): void {}
    setLensOptics(): void {}
    setMagnification(): void {}
    setFieldStretch(): void {}
    setExposure(): void {}
    private meteors: { t: number; durationMs: number }[] = []
    setMeteorShower(meteors: { t: number; durationMs: number }[]): void {
      this.meteors = meteors
    }
    get meteorSchedule(): { t: number; durationMs: number }[] {
      return this.meteors
    }
    groundHidesDirection(altitudeDeg: number): boolean {
      return altitudeDeg < 0
    }
    get groundKey(): string {
      return ""
    }
    meteorMidpoint(): { altitudeDeg: number; azimuthDeg: number } {
      return { altitudeDeg: 42, azimuthDeg: 137 }
    }
    updateMeteors(): void {}
    render(): void {}
    dispose(): void {}
    startTwinkle(): void {}
    frame(): void {}
    compileNextFrameOffThread(): void {}
    holdForNewScene(): void {}
    holdUntil(): void {}
    releaseContext(): void {}
    restoreContext(): void {}
    stopTwinkle(): void {}
    setAnimationsRunning(): void {}
  }
}))

// The chunks the editor loads only when asked (the scenery's registry, the assessors, the File group's text editor, the other languages...),
// loaded once before any test. On a Windows runner (Node 22, since 0.133.0) the worker running this long file stopped being sent any
// module it had not had yet, after a few hundred tests: every mount's import() then waited until the run ended (407 "Timeout calling
// fetch"), and the 14 tests that wait on one of them (the assessment's marks, the File group) ran out of time.
beforeAll(async () => {
  await Promise.all([
    import("../../src/modules/providers/terrain/surroundingsSources.js"),
    import("../../src/modules/assessors/CoverageAssessor.js"),
    import("../../src/modules/assessors/HynekAssessor.js"),
    import("../../src/component/SightingFileEditor.js"),
    import("../../src/component/BodyEditor.js"),
    import("../../src/modules/sky-events/beams/BeamEditor.js"),
    import("../../src/modules/sky-events/launches/LaunchEditor.js"),
    import("../../src/component/InputFileElement.js"),
    import("../../src/render3d/decor/ModelViewer.js"),
    import("../../src/render3d/decor/ModelThumbnails.js"),
    import("../../src/component/trafficRuntime.js"),
    import("../../src/component/vehicleRuntime.js"),
    import("../../src/engine/interop/KmlImport.js"),
    import("../../src/engine/astronomy/SatellitePasses.js"),
    import("../../src/generated/sightingSchema.json"),
    import("fflate"),
    ...Object.values(import.meta.glob("../../src/component/messages/*_{en,fr,es,it}.ts")).map(load => load())
  ])
}, 120_000)

// jsdom's <canvas> has no real 2D context (getContext("2d") returns null without the
// native `canvas` package) — stub it, same as test/render/CanvasRenderer.test.ts's mock,
// so mounting the component doesn't throw when it paints its initial preview.
beforeAll(() => {
  // jsdom lays nothing out and has no Range geometry; CodeMirror (the File group's text editor) measures with it.
  const emptyRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList
  Range.prototype.getClientRects ??= emptyRects
  Range.prototype.getBoundingClientRect ??= () => new DOMRect()
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    // A fresh object per canvas, not one shared: a renderer that sizes itself from its own canvas
    // (see ObserverMapRenderer) reads ctx.canvas, and one shared object makes every canvas claim to
    // be the same one. Plain no-ops, not vi.fn(): vitest keeps every mock it ever made (and the `this` each
    // was called on, here the context and so its canvas and the whole editor around it) for the life of
    // the worker, which is what held every mounted editor in memory after its test.
    const noop = (): void => {}
    return {
      canvas: this,
      save: noop,
      restore: noop,
      beginPath: noop,
      closePath: noop,
      fill: noop,
      ellipse: noop,
      moveTo: noop,
      lineTo: noop,
      translate: noop,
      rotate: noop,
      clearRect: noop,
      strokeRect: noop,
      stroke: noop,
      fillRect: noop,
      arc: noop,
      fillText: noop,
      strokeText: noop,
      drawImage: noop,
      createRadialGradient: () => ({ addColorStop: noop }),
      measureText: (text: string) => ({ width: text.length * 5 }),
    } as unknown as CanvasRenderingContext2D
  } as unknown as typeof HTMLCanvasElement.prototype.getContext
  // The nested <rr0-scene> lazily fetches the star catalog on connect — stub a tiny valid
  // response so that fire-and-forget fetch resolves instead of rejecting (jsdom's fetch can't
  // resolve a relative URL against a real page origin anyway). Plain assignment, not
  // vi.stubGlobal: the "export button" describe block below calls vi.unstubAllGlobals() in its
  // own afterEach to clean up its own Blob/URL stubs, which would otherwise also wipe these two
  // needed by every other describe block's mount().
  globalThis.fetch = (() => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })) as unknown as typeof fetch
  // jsdom has no ResizeObserver — SceneElement.connectedCallback() (also nested now) uses one to
  // track its canvas size.
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver
})

// Whatever a test spied on (a canvas' getBoundingClientRect, a window method) is released with it, and the
// editors it mounted go with the page. vitest keeps every spy in a registry for the life of the worker, and a
// spy holds what it was set on: a spied canvas kept its editor, and everything the editor nests, alive
// until the file ended, which took this file past 4 GB of heap.
afterEach(() => {
  document.body.innerHTML = ""
  vi.restoreAllMocks()
})

/** Weather is looked up from a real meteorological record as soon as a recording states a date and
 * a place (see SightingEditorElement.inferWeather), so every editor mounted here gets a provider that
 * answers "no record" — the suite must never reach the network, and the weather tests below
 * substitute their own answers. */
const NO_RECORD_PROVIDER: WeatherProvider = { getWeather: () => Promise.resolve(undefined) }

/** An editor holding one shape, "ufo-1", added with + as an author would: a new editor starts
 * empty (see mountEmpty), and most of these tests are about editing a shape. */
async function mount(weatherProvider: WeatherProvider = NO_RECORD_PROVIDER): Promise<SightingEditorElement> {
  const element = await mountEmpty(weatherProvider)
  ;(element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement).click()
  return element
}

/** An editor as it opens, its words come: no shape at all. */
async function mountEmpty(weatherProvider: WeatherProvider = NO_RECORD_PROVIDER): Promise<SightingEditorElement> {
  const element = document.createElement(ELEMENT_NAME) as SightingEditorElement
  element.weatherProvider = weatherProvider
  document.body.appendChild(element)
  await element.ready
  return element
}

/** The nested <rr0-ufo> now lives inside the recorder's own nested <rr0-scene> (see
 * SightingEditorElement's class doc comment) instead of being a direct shadow child — this centralizes
 * the extra hop so test call sites don't all need to know that. */
function nestedUfo(element: SightingEditorElement): Element {
  return element.shadowRoot!.querySelector("rr0-scene")!.shadowRoot!.querySelector("rr0-ufo")!
}

/** Generous on purpose: it only bounds how long a FAILING wait takes, and a shared CI runner with the
 * other test workers on its two cores has taken close to three seconds over a FileReader load, and more
 * than five on a slow macOS one. */
async function waitFor(check: () => boolean, timeoutMs = 20000): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error("waitFor timed out")
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}



describe("SightingEditorElement appearance toolbar", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("uses the witness's vision during editor playback and restores the objective view on pause", async () => {
    const editor = await mount()
    const scene = editor.shadowRoot!.querySelector<SceneElement>("rr0-scene")!
    const player = scene.ufoElement
    player.durationSeconds = 5
    expect(scene.objectiveView).toBe(true)
    player.play()
    expect(player.playbackState).toBe("playing")
    expect(scene.objectiveView).toBe(false)
    player.currentTime = 500
    expect(scene.objectiveView).toBe(false)
    player.pause()
    expect(scene.objectiveView).toBe(true)
    scene.editing = false
    expect(scene.objectiveView).toBe(false)
    await player.toggleInspection()
    expect(scene.objectiveView).toBe(true)
    await player.toggleInspection()
    expect(scene.objectiveView).toBe(false)
  })

  it("defaults to an oval, opaque, green appearance", async () => {
    const element = await mount()
    expect(element.appearance).toEqual({ presetId: "oval", color: "#39ff14", transparency: 0, haloScale: 1.5, blur: 0, brightness: 0 })
  })

  it("asks the kind of a new shape from its \"+\", and offers no way to change it after: another kind is another shape", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const add = shadow.getElementById("add-shape") as HTMLButtonElement
    expect(add.getAttribute("popovertarget")).toBe("add-shape-kind")
    ;(shadow.getElementById("add-shape-polygon") as HTMLButtonElement).click()
    expect(element.appearance.presetId).toBe("polygon")
    expect(element.sightingData.timeline.keyframes[0].shapes.at(-1)!.shape.kind).toBe("polygon")
    expect(shadow.getElementById("preset-oval")).toBeNull()
    expect(shadow.getElementById("preset-polygon")).toBeNull()
  })

  it("changing color/transparency/halo inputs updates the appearance", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const colorInput = shadow.getElementById("color") as HTMLInputElement
    const transparencyInput = shadow.getElementById("transparency") as HTMLInputElement
    const haloInput = shadow.getElementById("haloScale") as HTMLInputElement

    colorInput.value = "#ff8800"
    colorInput.dispatchEvent(new Event("input"))
    transparencyInput.value = "0.6"
    transparencyInput.dispatchEvent(new Event("input"))
    haloInput.value = "2.5"
    haloInput.dispatchEvent(new Event("input"))

    expect(element.appearance).toEqual({ presetId: "oval", color: "#ff8800", transparency: 0.6, haloScale: 2.5, blur: 0, brightness: 0 })
  })

  it("the appearance setter merges partial updates", async () => {
    const element = await mount()
    element.appearance = { color: "#0000ff" }
    expect(element.appearance).toEqual({ presetId: "oval", color: "#0000ff", transparency: 0, haloScale: 1.5, blur: 0, brightness: 0 })
  })

  it("changing color/transparency/halo preserves a custom-edited polygon's own points — the real bug this fixes: appearance edits used to always rebuild geometry from the preset's default shape, silently discarding vertex edits", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("add-shape-polygon") as HTMLButtonElement).click()

    // Reshape it: drag a vertex handle to a custom position (see the "polygon vertex editing"
    // describe block for the same drag mechanics, reused inline here since this test cares about
    // what happens to the RESULT after that edit, not the drag itself).
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    const shapeBefore = element.sightingData.timeline.keyframes[0].shapes.at(-1)!.shape as { bounds: { x: number; y: number } }
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: shapeBefore.bounds.x, clientY: shapeBefore.bounds.y }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: shapeBefore.bounds.x - 15, clientY: shapeBefore.bounds.y - 10 }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: shapeBefore.bounds.x - 15, clientY: shapeBefore.bounds.y - 10 }))
    const reshaped = element.sightingData.timeline.keyframes[0].shapes.at(-1)!.shape as { points: unknown; bounds: unknown }
    expect(reshaped.points).not.toEqual([
      { x: 0, y: 0 },
      { x: 48, y: 0 },
      { x: 48, y: 28 },
      { x: 0, y: 28 }
    ]) // sanity check the drag actually reshaped it before testing the color-edit path

    const colorInput = shadow.getElementById("color") as HTMLInputElement
    colorInput.value = "#ff8800"
    colorInput.dispatchEvent(new Event("input"))

    const afterColorChange = element.sightingData.timeline.keyframes[0].shapes.at(-1)!.shape as { kind: string; points: unknown; bounds: unknown; color: string }
    expect(afterColorChange.color).toBe("#ff8800")
    expect(afterColorChange.kind).toBe("polygon")
    expect(afterColorChange.points).toEqual(reshaped.points)
    expect(afterColorChange.bounds).toEqual(reshaped.bounds)
  })

  it("adding a polygon builds its own four points (only appearance-only edits preserve an edited one)", async () => {
    const element = await mount() // default oval
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("add-shape-polygon") as HTMLButtonElement).click()

    const shape = element.sightingData.timeline.keyframes[0].shapes.at(-1)!.shape as { kind: string; points?: unknown[] }
    expect(shape.kind).toBe("polygon")
    expect(shape.points).toHaveLength(4)
  })
})

describe("SightingEditorElement observer/time fields", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  describe("a place that is not where the witness stood", () => {
    // The craft of Valensole, 90 m from where Masse sets off.
    const site = { value: { locations: [{ lat: 43.8429511, lng: 5.9686322 }] }, basis: "derived", rationale: "The field, after the aerial photograph" }
    const loaded = async () => {
      const element = await mount()
      element.sightingData = {
        version: 5, id: "site", time: "1965-07-01T05:45", durationSeconds: 10, place: site,
        timeline: { keyframes: [] }, observerTrack: { keyframes: [{ t: 0, pose: { lat: 43.8436653, lng: 5.9681094, elevationM: 0, headingDeg: 152, pitchDeg: 2, fovDeg: 60 } }] }
      } as unknown as typeof element.sightingData
      return element
    }

    it("stays where it is, and what it rests on with it, when the look turns", async () => {
      const element = await loaded()
      setInput(element.shadowRoot!, "heading", "120")
      expect(element.sightingData.observerTrack?.keyframes?.[0].pose).toMatchObject({ lat: 43.8436653, headingDeg: 120 })
      expect(element.sightingData.place).toEqual(site)
    })

    it("stays when the witness is moved near it, and follows them when they are taken away", async () => {
      const element = await loaded()
      setInput(element.shadowRoot!, "lat", "43.8437")
      expect(element.sightingData.place).toEqual(site)
      setInput(element.shadowRoot!, "lat", "44.5")
      expect(element.sightingData.place).toMatchObject({ locations: [{ lat: 44.5, lng: 5.9681094 }] })
    })
  })

  it("writes lat/lng/heading into both place and a t=0 observerTrack keyframe", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.993")
    setInput(shadow, "heading", "270")

    expect(element.sightingData.place).toEqual({ locations: [{ lat: 43.837, lng: 5.993 }] })
    expect(element.sightingData.observerTrack?.keyframes).toEqual([
      { t: 0, pose: { lat: 43.837, lng: 5.993, elevationM: 0, headingDeg: 270, pitchDeg: 0, fovDeg: 60 } }
    ])
  })

  it("restores a partial survey automatically when the author turns the observer", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const getRoads = vi.fn(async () => [])
    vi.spyOn(element, "snapshotSources").mockReturnValue({
      elevation: { getElevationGrid: vi.fn() }, elevationCredit: "", imagery: "",
      roads: { attribution: "fresh", contemporary: true, getRoads }
    })
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.993")
    setInput(shadow, "heading", "270")
    element.sightingData = { ...element.sightingData, snapshots: { roads: { src: "view.playback.roads.json" } } }
    expect(element.sightingData.snapshots?.roads?.partialView).toBeTruthy()
    expect(getRoads).not.toHaveBeenCalled()
    setInput(shadow, "heading", "90")
    setInput(shadow, "heading", "95")
    await vi.waitFor(() => expect(element.sightingData.snapshots?.roads?.attribution).toBe("fresh"), { timeout: 2500 })
    expect(getRoads).toHaveBeenCalledOnce()
    expect(element.sightingData.snapshots?.roads?.partialView).toBeUndefined()
  })

  it("leaves heading undefined (not defaulted to north) when left blank", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.993")

    expect(element.sightingData.observerTrack?.keyframes[0].pose.headingDeg).toBeUndefined()
  })

  it("clearing every field removes both place and the observerTrack keyframe", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.993")
    setInput(shadow, "lat", "")
    setInput(shadow, "lng", "")

    expect(element.sightingData.place).toBeUndefined()
    expect(element.sightingData.observerTrack?.keyframes).toEqual([])
  })

  it("clearing only lat drops place (needs both) but keeps a partial observerTrack pose (lng alone is still meaningful)", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.993")
    setInput(shadow, "lat", "")

    expect(element.sightingData.place).toBeUndefined()
    expect(element.sightingData.observerTrack?.keyframes).toEqual([
      { t: 0, pose: { lat: undefined, lng: 5.993, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 } }
    ])
  })

  it("setting only heading (no lat/lng at all) still writes an observerTrack keyframe, not silently discarded", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "heading", "270")

    expect(element.sightingData.place).toBeUndefined()
    expect(element.sightingData.observerTrack?.keyframes).toEqual([
      { t: 0, pose: { lat: undefined, lng: undefined, elevationM: 0, headingDeg: 270, pitchDeg: 0, fovDeg: 60 } }
    ])
  })

  it("turns the witness alone when the look is changed on the way: what they saw keeps the direction it states", async () => {
    const { fromSightingJson } = await import("../../src/engine/persistence/sightingJson.js")
    const element = await mount()
    const shadow = element.shadowRoot!
    const pose = { elevationM: 0, headingDeg: 152, pitchDeg: 2, fovDeg: 60 }
    const seen = (t: number) => ({
      t, shapes: [{ sourceId: "craft", shape: {
        kind: "ellipse", bounds: { x: 300, y: 200, width: 40, height: 20 }, color: "#888888", angle: 0, transparency: 0, haloScale: 0, selected: false,
        aim: { azimuthDeg: 152, altitudeDeg: 1 }, angular: { widthDeg: 6, heightDeg: 3 }
      } }]
    })
    element.sightingData = {
      ...element.sightingData, observerTrack: { keyframes: [{ t: 0, pose }, { t: 20000, pose }] }, timeline: { keyframes: [seen(0), seen(10000), seen(20000)] }
    } as unknown as import("../../src/engine/persistence/sightingJson.js").SightingRecordingJson
    const ufo = nestedUfo(element) as import("../../src/component/UfoElement.js").UfoElement
    ufo.currentTime = 10000
    setInput(shadow, "heading", "120")

    const written = element.sightingData
    expect(written.observerTrack!.keyframes.map(({ t, pose }) => [t, pose.headingDeg])).toEqual([[0, 152], [10000, 120], [20000, 152]])
    const aims = [0, 10000, 20000].map(t => fromSightingJson(written).timeline.getInterpolatedShapeAt(t, "craft")!.aim!)
    for (const aim of aims) {
      expect(aim.azimuthDeg).toBeCloseTo(152, 3)
      expect(aim.altitudeDeg).toBeCloseTo(1, 3)
    }
  })

  it("keeps a ten-second exposure stated on its own, with nothing else about the observer set — it used to be discarded the instant it was typed, the field snapping back to the camera's 1/250", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const instrument = shadow.getElementById("instrument") as HTMLSelectElement
    instrument.value = "slr-35mm-50"
    instrument.dispatchEvent(new Event("change"))
    setInput(shadow, "exposureSeconds", "10")

    expect(element.sightingData.exposureSeconds).toBe(10)
    expect((shadow.getElementById("exposureSeconds") as HTMLInputElement).value).toBe("10")
  })

  it("still removes the keyframe when the optics only ever showed what the camera itself is set to — those the recorder wrote, nobody stated", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const instrument = shadow.getElementById("instrument") as HTMLSelectElement
    instrument.value = "slr-35mm-50"
    instrument.dispatchEvent(new Event("change"))
    setInput(shadow, "exposureSeconds", "10")
    setInput(shadow, "exposureSeconds", "1/250")

    expect(element.sightingData.observerTrack?.keyframes).toEqual([])
  })

  it("holds an exposure to what the device could actually do, and shows what it held", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const instrument = shadow.getElementById("instrument") as HTMLSelectElement
    instrument.value = "phone-landscape"
    instrument.dispatchEvent(new Event("change"))
    const exposure = shadow.getElementById("exposureSeconds") as HTMLInputElement
    setInput(shadow, "exposureSeconds", "600")

    // A phone's night mode stops at ten seconds; a ten-minute pose on one is not a account.
    expect(element.sightingData.exposureSeconds).toBe(10)
    expect(exposure.value).toBe("10")

    setInput(shadow, "exposureSeconds", "5")
    expect(element.sightingData.exposureSeconds).toBe(5)

    // And the other end of the range, which a thousandth of a second is past on this device.
    setInput(shadow, "exposureSeconds", "1/100000")
    expect(element.sightingData.exposureSeconds).toBe(1 / 8000)
  })

  it("lets an SLR hold its shutter open on B, which is the only setting on the list that draws a star trail", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const instrument = shadow.getElementById("instrument") as HTMLSelectElement
    instrument.value = "slr-35mm-50"
    instrument.dispatchEvent(new Event("change"))
    setInput(shadow, "exposureSeconds", "600")

    expect(element.sightingData.exposureSeconds).toBe(600)
  })

  it("moves a stated shutter onto the new device when the instrument changes, and drops one nobody stated", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const instrument = shadow.getElementById("instrument") as HTMLSelectElement
    instrument.value = "slr-35mm-50"
    instrument.dispatchEvent(new Event("change"))
    setInput(shadow, "exposureSeconds", "600")

    // A ten-minute pose does not survive a switch to a phone that stops at ten seconds.
    instrument.value = "phone-landscape"
    instrument.dispatchEvent(new Event("change"))
    expect(element.sightingData.exposureSeconds).toBe(10)

    // ...and one that only ever read as the previous device's own follows the new device instead of
    // claiming the old camera's speed.
    instrument.value = "slr-35mm-50"
    instrument.dispatchEvent(new Event("change"))
    setInput(shadow, "exposureSeconds", "1/250")
    instrument.value = "instamatic-126"
    instrument.dispatchEvent(new Event("change"))
    expect(element.sightingData.exposureSeconds).toBeUndefined()
    expect((shadow.getElementById("exposureSeconds") as HTMLInputElement).value).toBe("1/90")
  })

  it("keeps the birth date and the age then in step, both ways, against the observation date", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const age = shadow.getElementById("observerAge") as HTMLInputElement
    setInput(shadow, "obs-time", "1974-03-10")

    // A birth date gives the age...
    setInput(shadow, "observer-birth", "1931-03-14")
    expect(age.value).toBe("42")
    expect(element.sightingData.account?.observerAgeYears).toBe(42)
    expect(element.sightingData.account?.observerBirth?.year).toBe(1931)

    // ...an age that disagrees with it replaces it by the approximate year it implies...
    setInput(shadow, "observerAge", "50")
    expect(element.sightingData.account?.observerBirth).toEqual({ year: 1924, raw: "1924~" })
    expect((shadow.getElementById("observer-birth") as HTMLInputElement).value).toBe("1924~")

    // ...and an age that is consistent with a stated birth leaves it alone.
    setInput(shadow, "observer-birth", "1931-03-14")
    setInput(shadow, "observerAge", "42")
    expect(element.sightingData.account?.observerBirth?.raw).toBe("1931-03-14")

    // Correcting the observation date moves the age of a firm birth.
    setInput(shadow, "obs-time", "1980-03-10")
    expect(age.value).toBe("48")
  })

  it("takes a birth date from a date-only picker, with no hour to type, and gives the age", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-time", "2024-09-01T12:00")
    const picker = shadow.getElementById("observer-birth-native") as HTMLInputElement
    expect(picker.type).toBe("date")
    picker.value = "1972-08-12"
    picker.dispatchEvent(new Event("change"))

    expect((shadow.getElementById("observerAge") as HTMLInputElement).value).toBe("52")
    expect(element.sightingData.account?.observerBirth?.raw).toBe("1972-08-12")
  })

  it("offers each observer provider's settings, and stores only what differs from the default", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const type = shadow.getElementById("color-vision-type") as HTMLSelectElement
    type.value = "deutan"
    type.dispatchEvent(new Event("change", { bubbles: true }))
    expect(element.sightingData.account?.observerPerception).toEqual({ "color-vision": { type: "deutan" } })

    setInput(shadow, "intoxication-bloodAlcohol", "0.08")
    expect(element.sightingData.account?.observerPerception).toEqual({
      "color-vision": { type: "deutan" },
      intoxication: { bloodAlcohol: 0.08 }
    })

    type.value = "normal"
    type.dispatchEvent(new Event("change", { bubbles: true }))
    setInput(shadow, "intoxication-bloodAlcohol", "0")
    expect(element.sightingData.account).toBeUndefined()
  })

  it("writes the observation-start EDTF text field into event.time", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-time", "1965-07-01T05:00")

    expect(element.sightingData.time).toBe("1965-07-01T05:00")
  })

  it("clears event.time entirely once the observation-start field is emptied", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-time", "1965")
    setInput(shadow, "obs-time", "")

    expect(element.sightingData.time).toBeUndefined()
  })

  it("does not mark the observation-start field invalid while still typing garbage", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-time", "1965-07-01T05:00")
    setInput(shadow, "obs-time", "not a date")

    const input = shadow.getElementById("obs-time") as HTMLInputElement
    expect(input.classList.contains("invalid")).toBe(false)
    expect(element.sightingData.time).toBe("1965-07-01T05:00")
  })

  it("marks the observation-start field invalid only on blur, leaving event.time unchanged", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-time", "1965-07-01T05:00")
    setInput(shadow, "obs-time", "not a date")

    const input = shadow.getElementById("obs-time") as HTMLInputElement
    input.dispatchEvent(new Event("blur"))

    expect(input.classList.contains("invalid")).toBe(true)
    expect(input.validationMessage).not.toBe("")
    expect(element.sightingData.time).toBe("1965-07-01T05:00")
  })

  it("clears the invalid flag on blur once the text is fixed to something valid", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const input = shadow.getElementById("obs-time") as HTMLInputElement
    setInput(shadow, "obs-time", "not a date")
    input.dispatchEvent(new Event("blur"))
    expect(input.classList.contains("invalid")).toBe(true)

    setInput(shadow, "obs-time", "1965")

    expect(input.classList.contains("invalid")).toBe(false)
  })

  it("round-trips EDTF qualifiers (uncertain/approximate/masked year) verbatim through sightingData", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-time", "2025-06?")

    // Written as EDTF (format version 2), as typed.
    expect(element.sightingData.time).toBe("2025-06?")
  })

  it("loading sightingData re-populates the observer/time fields", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      time: "1948-07-24T02:45",
      place: { locations: [{ lat: 32.3792, lng: -86.3077 }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 32.3792, lng: -86.3077, elevationM: 0, headingDeg: 45, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] }
    }

    const shadow = element.shadowRoot!
    expect((shadow.getElementById("lat") as HTMLInputElement).value).toBe("32.3792")
    expect((shadow.getElementById("lng") as HTMLInputElement).value).toBe("-86.3077")
    expect((shadow.getElementById("heading") as HTMLInputElement).value).toBe("45")
    expect((shadow.getElementById("obs-time") as HTMLInputElement).value).toBe("1948-07-24T02:45")
  })
})

describe("SightingEditorElement metadata fields", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement | HTMLTextAreaElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  it("writes the observation-end EDTF text field into event.endTime", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-end-time", "1965-07-01T05:30")

    expect(element.sightingData.endTime).toBe("1965-07-01T05:30")
  })

  it("clears event.endTime entirely once the observation-end field is emptied", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-end-time", "1965")
    setInput(shadow, "obs-end-time", "")

    expect(element.sightingData.endTime).toBeUndefined()
  })

  it("writes the 4 observer fields into a single observer object, and the sighting's own id beside it", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "observerId", "ChilesClarence")
    setInput(shadow, "observerTitle", "Clarence Chiles")
    setInput(shadow, "observerLastName", "Chiles")
    setInput(shadow, "observerFirstNames", "Clarence")
    setInput(shadow, "sightingId", "1948-07-24-ChilesClarence")

    expect(element.sightingData.observer).toEqual({
      id: "ChilesClarence",
      title: "Clarence Chiles",
      lastName: "Chiles",
      firstNames: ["Clarence"]
    })
    expect(element.sightingData.id).toBe("1948-07-24-ChilesClarence")
  })

  it("writes no case: a account does not name the case it belongs to", async () => {
    const element = await mount()
    expect(element.shadowRoot!.getElementById("caseId")).toBe(null)
    expect(element.shadowRoot!.getElementById("observerDirName")).toBe(null)
    setInput(element.shadowRoot!, "sightingId", "1948-07-24-ChilesClarence")
    expect(Object.keys(element.sightingData)).not.toContain("caseId")
  })

  it("splits observerFirstNames on commas, trimming whitespace and dropping empties", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "observerLastName", "Chiles")
    setInput(shadow, "observerFirstNames", "Clarence,  Édouard , ")

    expect(element.sightingData.observer?.firstNames).toEqual(["Clarence", "Édouard"])
  })

  it("clearing every observer field back to empty clears observer to undefined", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "observerTitle", "Clarence Chiles")
    setInput(shadow, "observerTitle", "")

    expect(element.sightingData.observer).toBeUndefined()
  })

  it("writes description", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "description", "Bright light hovering over the field.")

    expect(element.sightingData.description).toBe("Bright light hovering over the field.")
  })

  it("splits tags on commas, trimming whitespace and dropping empties", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "tags", "hovering,  night , , silent")

    expect(element.sightingData.tags).toEqual(["hovering", "night", "silent"])
  })

  it("clearing tags back to empty clears it to undefined, not an empty array", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "tags", "hovering")
    setInput(shadow, "tags", "")

    expect(element.sightingData.tags).toBeUndefined()
  })

  it("loading sightingData re-populates the metadata fields", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      endTime: "1948-07-24T03:00",
      id: "1948-07-24-ChilesClarence",
      observer: { id: "ChilesClarence", title: "Clarence Chiles", lastName: "Chiles", firstNames: ["Clarence"] },
      description: "Bright light hovering over the field.",
      tags: ["hovering", "night"],
      timeline: { keyframes: [] }
    }

    const shadow = element.shadowRoot!
    expect((shadow.getElementById("obs-end-time") as HTMLInputElement).value).toBe("1948-07-24T03:00")
    expect((shadow.getElementById("observerId") as HTMLInputElement).value).toBe("ChilesClarence")
    expect((shadow.getElementById("observerTitle") as HTMLInputElement).value).toBe("Clarence Chiles")
    expect((shadow.getElementById("observerLastName") as HTMLInputElement).value).toBe("Chiles")
    expect((shadow.getElementById("observerFirstNames") as HTMLInputElement).value).toBe("Clarence")
    expect((shadow.getElementById("sightingId") as HTMLInputElement).value).toBe("1948-07-24-ChilesClarence")
    expect((shadow.getElementById("description") as HTMLTextAreaElement).value).toBe("Bright light hovering over the field.")
    expect((shadow.getElementById("tags") as HTMLInputElement).value).toBe("hovering, night")
  })
})

describe("SightingEditorElement observer keyframes over time", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function seekNestedUfoTo(element: SightingEditorElement, t: number): void {
    const seekInput = nestedUfo(element)!.shadowRoot!.getElementById("seek") as HTMLInputElement
    seekInput.value = String(t)
    seekInput.dispatchEvent(new Event("input"))
  }

  it("records a keyframe at the scrubbed-to instant, not always at t=0", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 43.837, lng: 5.993, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] },
      durationSeconds: 5
    }
    const shadow = element.shadowRoot!
    seekNestedUfoTo(element, 2000)
    setInput(shadow, "lat", "44.0")
    setInput(shadow, "lng", "6.5")

    expect(element.sightingData.observerTrack?.keyframes).toEqual([
      { t: 0, pose: { lat: 43.837, lng: 5.993, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 } },
      { t: 2000, pose: { lat: 44.0, lng: 6.5, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 } }
    ])
  })

  it("editing at two different scrubbed instants produces two independent keyframes", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 5 }
    const shadow = element.shadowRoot!

    seekNestedUfoTo(element, 0)
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.993")
    seekNestedUfoTo(element, 3000)
    setInput(shadow, "lat", "43.9")
    setInput(shadow, "lng", "6.1")

    expect(element.sightingData.observerTrack?.keyframes.map(k => k.t)).toEqual([0, 3000])
  })

  it("blanking fields at a scrubbed instant removes just that keyframe, leaving others intact", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 5 }
    const shadow = element.shadowRoot!

    seekNestedUfoTo(element, 0)
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.993")
    seekNestedUfoTo(element, 3000)
    setInput(shadow, "lat", "43.9")
    setInput(shadow, "lng", "6.1")
    setInput(shadow, "lat", "")
    setInput(shadow, "lng", "")

    expect(element.sightingData.observerTrack?.keyframes).toEqual([
      { t: 0, pose: { lat: 43.837, lng: 5.993, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 } }
    ])
  })

  it("scrubbing between two observer keyframes repopulates the fields with the interpolated pose", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: {
        keyframes: [
          { t: 0, pose: { lat: 40, lng: 0, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 } },
          { t: 1000, pose: { lat: 42, lng: 2, elevationM: 0, headingDeg: 90, pitchDeg: 0, fovDeg: 60 } }
        ]
      },
      timeline: { keyframes: [] },
      durationSeconds: 5
    }
    seekNestedUfoTo(element, 500)

    const shadow = element.shadowRoot!
    expect((shadow.getElementById("lat") as HTMLInputElement).value).toBe("41")
    expect((shadow.getElementById("lng") as HTMLInputElement).value).toBe("1")
    // A look turns as a head does, still short of half-way round at half-time (see HumanMotion.gaze).
    const heading = Number((shadow.getElementById("heading") as HTMLInputElement).value)
    expect(heading).toBeGreaterThan(30)
    expect(heading).toBeLessThan(45)
  })

  it("pauses on a click on the scene while it plays, not at the end of a drag, and never starts it", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] }
        ]
      }
    }
    const ufo = nestedUfo(element) as unknown as { playbackState: string, canvasElement: HTMLCanvasElement }
    const canvas = ufo.canvasElement
    const press = (x: number, upX = x) => {
      canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: x, clientY: 10, bubbles: true }))
      canvas.dispatchEvent(new MouseEvent("click", { clientX: upX, clientY: 10, bubbles: true }))
    }
    press(20)
    expect(ufo.playbackState).not.toBe("playing")
    ;(nestedUfo(element)!.shadowRoot!.getElementById("play-pause") as HTMLButtonElement).click()
    expect(ufo.playbackState).toBe("playing")
    press(20, 80)
    expect(ufo.playbackState).toBe("playing")
    press(20)
    expect(ufo.playbackState).toBe("paused")
    expect((element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement).dataset.icon).toBe("▶")
  })

  it("does not write or resync observer fields while the nested player is playing", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 43.837, lng: 5.993, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] }
        ]
      }
    }
    const ufo = nestedUfo(element) as unknown as { playbackState: string }
    const playButton = nestedUfo(element)!.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playButton.click()
    expect(ufo.playbackState).toBe("playing")

    const before = JSON.stringify(element.sightingData)
    const shadow = element.shadowRoot!
    setInput(shadow, "lat", "0")
    setInput(shadow, "lng", "0")

    expect(JSON.stringify(element.sightingData)).toBe(before)
  })

  it("does not clobber a field's in-progress value while it's focused (regression: typing a decimal lat/lng)", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 40, lng: 0, elevationM: 0, headingDeg: undefined, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] }
    }
    const shadow = element.shadowRoot!
    const latInput = shadow.getElementById("lat") as HTMLInputElement
    latInput.focus()
    // "43.50" round-trips through Number()/String() as "43.5" (its trailing zero dropped) — every
    // keystroke used to trigger a full resync from the just-parsed (and therefore reformatted)
    // stored pose, silently stripping whatever the user had typed past the significant digits on
    // every single character, making it impossible to ever finish typing a value like this.
    latInput.value = "43.50"
    latInput.dispatchEvent(new Event("input"))

    expect(latInput.value).toBe("43.50")
  })

  it("wraps orientation to 0 once it reaches 360, both in the field and the stored pose", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "heading", "360")

    const headingInput = shadow.getElementById("heading") as HTMLInputElement
    expect(headingInput.value).toBe("0")
    expect(element.sightingData.observerTrack?.keyframes[0].pose.headingDeg).toBe(0)
  })
})

describe("SightingEditorElement weather keyframes over time", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function seekNestedUfoTo(element: SightingEditorElement, t: number): void {
    const seekInput = nestedUfo(element)!.shadowRoot!.getElementById("seek") as HTMLInputElement
    seekInput.value = String(t)
    seekInput.dispatchEvent(new Event("input"))
  }

  it("records a weather keyframe at the scrubbed-to instant, not always at t=0", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 5 }
    const shadow = element.shadowRoot!
    seekNestedUfoTo(element, 2000)
    setInput(shadow, "precipitationType", "rain")
    setInput(shadow, "precipitationIntensity", "0.6")

    const keyframes = element.sightingData.weatherTrack?.keyframes
    expect(keyframes).toHaveLength(1)
    expect(keyframes?.[0].t).toBe(2000)
    expect(keyframes?.[0].weather.precipitationType).toBe("rain")
  })

  it("it starts raining then stops: editing weather at two different scrubbed instants produces two independent keyframes", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 5 }
    const shadow = element.shadowRoot!

    seekNestedUfoTo(element, 0)
    setInput(shadow, "precipitationType", "rain")
    setInput(shadow, "precipitationIntensity", "0.7")
    seekNestedUfoTo(element, 3000)
    setInput(shadow, "precipitationType", "none")
    setInput(shadow, "precipitationIntensity", "0")

    const keyframes = element.sightingData.weatherTrack?.keyframes
    expect(keyframes?.map(k => k.t)).toEqual([0, 3000])
    expect(keyframes?.[0].weather.precipitationType).toBe("rain")
    expect(keyframes?.[1].weather.precipitationType).toBe("none")
  })

  it("scrubbing between two weather keyframes blends continuous fields but holds precipitationType", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      weatherTrack: {
        keyframes: [
          { t: 0, weather: { cloudCover: 0, cloudDarkness: 0, precipitationType: "none", precipitationIntensity: 0, windDirectionDeg: 0, windSpeed: 0, storm: false } },
          { t: 1000, weather: { cloudCover: 1, cloudDarkness: 0, precipitationType: "rain", precipitationIntensity: 1, windDirectionDeg: 0, windSpeed: 10, storm: false } }
        ]
      },
      timeline: { keyframes: [] },
      durationSeconds: 5
    }
    seekNestedUfoTo(element, 500)

    const shadow = element.shadowRoot!
    expect((shadow.getElementById("cloudCover") as HTMLInputElement).value).toBe("0.5")
    expect((shadow.getElementById("windSpeed") as HTMLInputElement).value).toBe("5")
    // Held, not blended — there's no meaningful halfway point between "none" and "rain" (see
    // WeatherTrack.test.ts's own coverage of this at the model layer).
    expect((shadow.getElementById("precipitationType") as HTMLSelectElement).value).toBe("none")
  })

  it("does not write or resync weather fields while the nested player is playing", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      weatherTrack: { keyframes: [{ t: 0, weather: { cloudCover: 0, cloudDarkness: 0, precipitationType: "none", precipitationIntensity: 0, windDirectionDeg: 0, windSpeed: 0, storm: false } }] },
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] }
        ]
      }
    }
    const ufo = nestedUfo(element) as unknown as { playbackState: string }
    const playButton = nestedUfo(element)!.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playButton.click()
    expect(ufo.playbackState).toBe("playing")

    const before = JSON.stringify(element.sightingData)
    const shadow = element.shadowRoot!
    setInput(shadow, "precipitationType", "hail")

    expect(JSON.stringify(element.sightingData)).toBe(before)
  })

  it("wraps wind direction to 0 once it reaches 360, both in the field and the stored weather", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    setInput(shadow, "windDirection", "360")

    const windDirectionInput = shadow.getElementById("windDirection") as HTMLInputElement
    expect(windDirectionInput.value).toBe("0")
    expect(element.sightingData.weatherTrack?.keyframes[0].weather.windDirectionDeg).toBe(0)
  })
})

describe("SightingEditorElement composes a nested rr0-ufo", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("nests a real, upgraded UfoElement instance", async () => {
    const element = await mount()
    const ufo = nestedUfo(element)
    expect(ufo).not.toBeNull()
    // Would be undefined on a not-yet-upgraded element (see the constructor's
    // document.createElement comment) — asserting it's present proves the fix.
    expect((ufo as unknown as { canvasElement: unknown }).canvasElement).toBeDefined()
  })

  it("disables the nested ufo element's click-to-play (the canvas is used for drag-to-record instead)", async () => {
    const element = await mount()
    const ufo = nestedUfo(element) as unknown as { enableClickToPlay: boolean }
    expect(ufo.enableClickToPlay).toBe(false)
  })

  it("sightingData get/set delegates to the nested ufo element", async () => {
    const element = await mount()
    const json = {
      version: 5 as const,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 1, y: 2, width: 3, height: 4 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      },
      observerTrack: { keyframes: [] },
      weatherTrack: { keyframes: [] }
    }
    element.sightingData = json
    // timeline.order/groups are always present on the way out (order: z-order support, groups:
    // multi-select grouping), even though the hand-written fixture above predates both and omits
    // them. decor is likewise always present (see Decor.ts), empty here since none was set, and so
    // is soundTrack (see SoundTrack.ts) — empty meaning nothing was recorded about sound.
    // Every shape also comes back stating the angle its box subtends — see BaseShape.angular.
    const angular = new ImageProjection("equidistant", ApparentSize.CANVAS_HEIGHT_PX, 60).ofBounds({ width: 3, height: 4 })
    const keyframesOut = json.timeline.keyframes.map(keyframe => ({
      ...keyframe,
      shapes: keyframe.shapes.map(state => ({ ...state, shape: { ...state.shape, angular } }))
    }))
    expect(element.sightingData).toEqual({
      ...json,
      version: 5,
      timeline: { keyframes: keyframesOut, order: ["ufo-1"], groups: [] },
      soundTrack: { keyframes: [] },
      decor: []
    })
  })

  it("recording appends a keyframe to the nested ufo element's timeline", async () => {
    // Uses real timers deliberately: RafSamplingClock drives recording via the real
    // requestAnimationFrame/performance.now (jsdom's own rAF polyfill, not a sinon-fake-timer
    // concept — see engine/record/SamplingClock.ts's IntervalSamplingClock, which is the
    // fake-timer-friendly variant already covered by test/engine/Recorder.test.ts).
    const element = await mount()
    const shadow = element.shadowRoot!
    const recordButton = shadow.getElementById("record") as HTMLButtonElement
    const canvas = nestedUfo(element).shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0 } as DOMRect)

    recordButton.click()
    // jsdom has no global PointerEvent; onPointerMove only reads clientX/clientY, so a
    // plain MouseEvent dispatched as "pointermove" exercises the same handler.
    canvas.dispatchEvent(new MouseEvent("pointermove", { clientX: 50, clientY: 60 }))
    await new Promise(resolve => setTimeout(resolve, 150))
    recordButton.click()

    expect(element.sightingData.timeline.keyframes.length).toBeGreaterThan(0)
  })
})

describe("SightingEditorElement post-hoc appearance editing + multi-shape authoring", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function seekNestedUfoTo(element: SightingEditorElement, t: number): void {
    const seekInput = nestedUfo(element)!.shadowRoot!.getElementById("seek") as HTMLInputElement
    seekInput.value = String(t)
    seekInput.dispatchEvent(new Event("input"))
  }

  it("changing color while paused at a scrubbed instant writes a keyframe there, leaving other sources at that t untouched", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          {
            t: 500,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } },
              { sourceId: "ufo-2", shape: { kind: "oval", bounds: { x: 50, y: 0, width: 10, height: 10 }, color: "#ff0000", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }
            ]
          }
        ]
      }
    }
    seekNestedUfoTo(element, 500)

    const colorInput = element.shadowRoot!.getElementById("color") as HTMLInputElement
    colorInput.value = "#0000ff"
    colorInput.dispatchEvent(new Event("input"))

    const keyframe = element.sightingData.timeline.keyframes.find(k => k.t === 500)!
    expect(keyframe.shapes.find(s => s.sourceId === "ufo-1")?.shape.color).toBe("#0000ff")
    expect(keyframe.shapes.find(s => s.sourceId === "ufo-2")?.shape.color).toBe("#ff0000")
  })

  it("preserves an existing shape's title when editing its appearance", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false, title: "Observer A" } }] }
        ]
      }
    }
    const colorInput = element.shadowRoot!.getElementById("color") as HTMLInputElement
    colorInput.value = "#abcdef"
    colorInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.title).toBe("Observer A")
  })

  it("writes the Name field into the shape's title at the current playhead", async () => {
    const element = await mount()
    const titleInput = element.shadowRoot!.getElementById("shapeTitle") as HTMLInputElement
    titleInput.value = "Vaisseau principal"
    titleInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.title).toBe("Vaisseau principal")
  })

  it("clearing the Name field back to empty clears title to undefined", async () => {
    const element = await mount()
    const titleInput = element.shadowRoot!.getElementById("shapeTitle") as HTMLInputElement
    titleInput.value = "Vaisseau principal"
    titleInput.dispatchEvent(new Event("input"))
    titleInput.value = ""
    titleInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.title).toBeUndefined()
  })

  it("shows the shape's title in the source dropdown, starting from its own auto-generated one", async () => {
    const element = await mount()
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    // Auto-filled from the start (see addShape's own nextShapeLabel) — no separate naming step
    // needed before the dropdown shows something real instead of the raw internal sourceId.
    expect(sourceSelect.options[0].textContent).toBe("Shape 1")

    const titleInput = element.shadowRoot!.getElementById("shapeTitle") as HTMLInputElement
    titleInput.value = "Vaisseau principal"
    titleInput.dispatchEvent(new Event("input"))

    expect(sourceSelect.options[0].textContent).toBe("Vaisseau principal")
  })

  it("derives the same 'Shape N' label from a standard sourceId loaded with no title, not the raw id — same formula addShape() itself fills in with, so clearing a title never jumps to different-looking text", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }]
      }
    }
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.options[0].textContent).toBe("Shape 1")
  })

  it("falls back to the raw sourceId only when it doesn't follow the ufo-N convention at all (hand-written/older data)", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [{ t: 0, shapes: [{ sourceId: "observer-drawing", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }]
      }
    }
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.options[0].textContent).toBe("observer-drawing")
  })

  it("keeps the exact same dropdown label after clearing an auto-filled title — no jarring jump to the raw sourceId", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("add-shape-oval") as HTMLButtonElement).click() // "ufo-2", auto-titled "Shape 2"
    const sourceSelect = shadow.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.options[1].textContent).toBe("Shape 2")

    const titleInput = shadow.getElementById("shapeTitle") as HTMLInputElement
    titleInput.value = ""
    titleInput.dispatchEvent(new Event("input"))

    expect(sourceSelect.options[1].textContent).toBe("Shape 2")
    expect(element.sightingData.timeline.keyframes[0].shapes.find(s => s.sourceId === "ufo-2")?.shape.title).toBeUndefined()
  })

  it("does not clobber the Name field's in-progress value while it's focused", async () => {
    const element = await mount()
    const titleInput = element.shadowRoot!.getElementById("shapeTitle") as HTMLInputElement
    titleInput.focus()
    titleInput.value = "Vais"
    titleInput.dispatchEvent(new Event("input"))

    expect(titleInput.value).toBe("Vais")
  })

  it("does not write an appearance keyframe while recording", async () => {
    const element = await mount()
    const keyframesBefore = element.sightingData.timeline.keyframes.length
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement
    recordButton.click()

    const colorInput = element.shadowRoot!.getElementById("color") as HTMLInputElement
    colorInput.value = "#0000ff"
    colorInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.timeline.keyframes).toHaveLength(keyframesBefore)
    recordButton.click()
  })

  it("does not write or resync appearance while the nested player is playing", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] }
        ]
      }
    }
    const ufo = nestedUfo(element) as unknown as { playbackState: string }
    const playButton = nestedUfo(element)!.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playButton.click()
    expect(ufo.playbackState).toBe("playing")

    const before = JSON.stringify(element.sightingData)
    const colorInput = element.shadowRoot!.getElementById("color") as HTMLInputElement
    colorInput.value = "#abcdef"
    colorInput.dispatchEvent(new Event("input"))

    expect(JSON.stringify(element.sightingData)).toBe(before)
  })

  it("shows a shape's rotation in degrees, and turns the shape when it is typed", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const field = root.getElementById("shapeRotation") as HTMLInputElement
    expect(field.value).toBe("0")
    field.value = "-45"
    field.dispatchEvent(new Event("input", { bubbles: true }))
    const shape = element.sightingData.timeline.keyframes.at(-1)!.shapes[0].shape
    expect(shape.angle).toBeCloseTo(-Math.PI / 4)
  })

  it("leaves the shapes' picker enabled when a saucer is added, its dome and disc both selected", async () => {
    const element = await mountEmpty()
    ;(element.shadowRoot!.getElementById("add-shape-saucer") as HTMLButtonElement).click()
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.options.length).toBe(2)
    expect(sourceSelect.disabled).toBe(false)
  })

  it("disables the source select, add-shape and delete-shape buttons while recording", async () => {
    const element = await mount()
    ;(element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement).click() // a 2nd shape, so delete-shape isn't disabled for an unrelated reason below
    const addShapeButton = element.shadowRoot!.getElementById("add-shape") as HTMLButtonElement
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    const deleteShapeButton = element.shadowRoot!.getElementById("delete-shape") as HTMLButtonElement
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement

    recordButton.click()
    expect(sourceSelect.disabled).toBe(true)
    expect(addShapeButton.disabled).toBe(true)
    expect(deleteShapeButton.disabled).toBe(true)

    recordButton.click()
    expect(sourceSelect.disabled).toBe(false)
    expect(addShapeButton.disabled).toBe(false)
    expect(deleteShapeButton.disabled).toBe(false)
  })

  it("Escape stops an in-progress recording, same as clicking Stop", async () => {
    const element = await mount()
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement
    recordButton.click()
    expect(element.shadowRoot!.getElementById("source")!.hasAttribute("disabled")).toBe(true)

    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))

    expect(element.shadowRoot!.getElementById("source")!.hasAttribute("disabled")).toBe(false)
  })

  it("Escape does nothing while not recording", async () => {
    const element = await mount()
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement

    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))

    expect(recordButton.title).toBe("Record")
  })

  it("Add shape creates a genuinely new source instead of silently reusing the still-unused default", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement
    addShapeButton.click()

    // "ufo-1" already exists (construction places an immediately selectable initial keyframe —
    // see the "au démarrage" fix) — Add shape must create an ADDITIONAL "ufo-2", not collide
    // with or replace it.
    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1", "ufo-2"])
  })

  it("Delete shape removes the selected source from every keyframe it appears in", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement
    addShapeButton.click() // now "ufo-1" (construction default) + "ufo-2"
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    sourceSelect.value = "ufo-1"
    sourceSelect.dispatchEvent(new Event("change"))

    const deleteShapeButton = element.shadowRoot!.getElementById("delete-shape") as HTMLButtonElement
    deleteShapeButton.click()

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-2"])
  })

  it("auto-names a freshly added shape, matching the dropdown/tooltip label, instead of leaving it untitled", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement

    addShapeButton.click()
    addShapeButton.click()

    const sourceIds = element.sightingData.timeline.keyframes[0].shapes.map(s => s.sourceId)
    const titles = element.sightingData.timeline.keyframes[0].shapes.map(s => s.shape.title)
    expect(sourceIds).toEqual(["ufo-1", "ufo-2", "ufo-3"])
    expect(titles).toEqual(["Shape 1", "Shape 2", "Shape 3"])
    const shapeTitleInput = element.shadowRoot!.getElementById("shapeTitle") as HTMLInputElement
    expect(shapeTitleInput.value).toBe("Shape 3") // the just-added, now-selected one
  })

  it("flags the shape Name field invalid when cleared, clears the flag once it's non-empty again", async () => {
    const element = await mount()
    const titleInput = element.shadowRoot!.getElementById("shapeTitle") as HTMLInputElement
    expect(titleInput.classList.contains("invalid")).toBe(false)

    titleInput.value = ""
    titleInput.dispatchEvent(new Event("input"))
    expect(titleInput.classList.contains("invalid")).toBe(true)
    expect(titleInput.getAttribute("aria-invalid")).toBe("true")

    titleInput.value = "Renamed"
    titleInput.dispatchEvent(new Event("input"))
    expect(titleInput.classList.contains("invalid")).toBe(false)
    expect(titleInput.getAttribute("aria-invalid")).toBe("false")
  })

  it("Delete shape falls back to the next remaining source and resyncs the toolbar to it", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [
            { sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } },
            { sourceId: "ufo-2", shape: { kind: "oval", bounds: { x: 50, y: 0, width: 10, height: 10 }, color: "#ff8800", angle: 0, transparency: 0.5, haloScale: 2, selected: false } }
          ] }
        ]
      }
    }
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.value).toBe("ufo-1")

    const deleteShapeButton = element.shadowRoot!.getElementById("delete-shape") as HTMLButtonElement
    deleteShapeButton.click()

    expect(sourceSelect.value).toBe("ufo-2")
    expect(element.appearance).toEqual({ presetId: "oval", color: "#ff8800", transparency: 0.5, haloScale: 2, blur: 0, brightness: 0 })
  })

  it("Delete shape removes the last shape too — a recording may hold only bodies", async () => {
    const element = await mount() // just the construction default, "ufo-1"
    const deleteShapeButton = element.shadowRoot!.getElementById("delete-shape") as HTMLButtonElement
    expect(deleteShapeButton.disabled).toBe(false)

    deleteShapeButton.click()

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual([])
    // Nothing real left to delete: the picker shows the not-yet-drawn default, as for a recording
    // loaded without any shape.
    expect(deleteShapeButton.disabled).toBe(true)
  })

  it("deletes at once, asking nothing and never through window.confirm: undo is what puts it back", async () => {
    // The bug this replaced, reported from a browser that disables JavaScript dialogs: a suppressed confirm() returns
    // FALSE, which is indistinguishable from the reader declining. Clicking the bin did nothing at all, silently.
    // Nothing asks any more, since a deletion can be undone, and nothing can be suppressed.
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false)
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("add-shape-oval") as HTMLButtonElement).click()

    ;(shadow.getElementById("delete-shape") as HTMLButtonElement).click()

    expect(confirmSpy).not.toHaveBeenCalled()
    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1"])
    confirmSpy.mockRestore()
  })

  it("Delete shape stays available once deletion brings the count back down to one", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement
    addShapeButton.click() // "ufo-1" + "ufo-2"
    const deleteShapeButton = element.shadowRoot!.getElementById("delete-shape") as HTMLButtonElement
    expect(deleteShapeButton.disabled).toBe(false)

    deleteShapeButton.click()

    expect(deleteShapeButton.disabled).toBe(false)
    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1"])
  })

  it("loading sightingData with different source ids resets the editing target instead of using the stale default", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "observer-a", shape: { kind: "oval", bounds: { x: 5, y: 5, width: 10, height: 10 }, color: "#123456", angle: 0, transparency: 0, haloScale: 1, selected: false } }] }
        ]
      }
    }
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.value).toBe("observer-a")

    const colorInput = element.shadowRoot!.getElementById("color") as HTMLInputElement
    colorInput.value = "#abcdef"
    colorInput.dispatchEvent(new Event("input"))

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["observer-a"])
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.color).toBe("#abcdef")
  })

  it("selecting a different source syncs the toolbar from that source's shape at the current playhead", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } },
              {
                sourceId: "ufo-2",
                shape: {
                  kind: "polygon",
                  bounds: { x: 20, y: 0, width: 10, height: 10 },
                  points: [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 0, y: 10 }],
                  color: "#ff8800",
                  angle: 0,
                  transparency: 0.5,
                  haloScale: 2,
                  selected: false
                }
              }
            ]
          }
        ]
      }
    }
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    sourceSelect.value = "ufo-2"
    sourceSelect.dispatchEvent(new Event("change"))

    expect(element.appearance).toEqual({ presetId: "polygon", color: "#ff8800", transparency: 0.5, haloScale: 2, blur: 0, brightness: 0 })
  })
})

describe("SightingEditorElement click-to-select", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function nestedCanvas(element: SightingEditorElement): HTMLCanvasElement {
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    // 1:1 scale (matches the canvas's own 640x360 drawing buffer) so click coordinates map
    // directly onto Shape.bounds without needing to account for scaling in the test itself.
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return canvas
  }

  // jsdom has no global PointerEvent — a plain MouseEvent dispatched as "pointerdown"/
  // "pointerup" exercises the same handlers, which only read clientX/clientY.
  function clickAt(canvas: HTMLCanvasElement, x: number, y: number): void {
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: x, clientY: y }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: x, clientY: y }))
  }

  function twoShapesJson() {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } },
              { sourceId: "ufo-2", shape: { kind: "oval" as const, bounds: { x: 100, y: 100, width: 20, height: 20 }, color: "#ff0000", angle: 0, transparency: 0, haloScale: 0, selected: false } }
            ]
          }
        ]
      }
    }
  }

  it("the default shape shown at construction (before any recording/loading) is immediately selectable", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    // Centered default bounds: canvas 640x360, DEFAULT_SHAPE_SIZE 48x28 (see defaultBounds()).
    const centerX = 640 / 2
    const centerY = 360 / 2

    const ufo = nestedUfo(element) as unknown as { selectedSourceIds: Set<string> }
    clickAt(canvas, centerX, centerY) // selected from the start: a click on it deselects it
    expect([...ufo.selectedSourceIds]).toEqual([])
    clickAt(canvas, centerX, centerY)
    expect([...ufo.selectedSourceIds]).toEqual(["ufo-1"])
  })

  it("clicking inside a shape's bounds selects it: updates the dropdown and the nested ufo's highlight", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)

    clickAt(canvas, 105, 105) // inside ufo-2's bounds, outside ufo-1's

    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.value).toBe("ufo-2")
    const ufo = nestedUfo(element) as unknown as { selectedSourceIds: Set<string> }
    expect([...ufo.selectedSourceIds]).toEqual(["ufo-2"])
  })

  // Its replacement for the appearance chips the summary used to carry: with those gone, clicking
  // the shape is the only way left to the fields that describe it, so it has to arrive there.
  it("clicking a shape opens the Phenomenon panel on it", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    const open = (): string[] =>
      [...element.shadowRoot!.querySelectorAll<HTMLElement>(".group-panel")].filter(panel => !panel.hidden).map(panel => panel.id)
    element.shadowRoot!.getElementById("group-observer")!.hidden = false

    clickAt(canvas, 105, 105)

    expect(open()).toEqual(["group-shape"])
    expect((element.shadowRoot!.getElementById("source") as HTMLSelectElement).value).toBe("ufo-2")
  })

  it("leaves the Phenomenon panel open when the shape clicked was already the selected one", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    clickAt(canvas, 105, 105)

    clickAt(canvas, 105, 105)

    expect(element.shadowRoot!.getElementById("group-shape")!.hidden).toBe(false)
  })

  it("clicking empty canvas is a no-op — keeps the previous selection", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    clickAt(canvas, 105, 105) // select ufo-2 first

    clickAt(canvas, 300, 300) // empty space

    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.value).toBe("ufo-2")
  })

  it("clicking while recording is a no-op", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement
    recordButton.click()

    clickAt(canvas, 105, 105)

    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.value).toBe("ufo-1")
    recordButton.click()
  })

  it("clicking where two shapes overlap selects the topmost (later-added) one", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } },
              { sourceId: "ufo-2", shape: { kind: "oval", bounds: { x: 5, y: 5, width: 20, height: 20 }, color: "#ff0000", angle: 0, transparency: 0, haloScale: 0, selected: false } }
            ]
          }
        ]
      }
    }
    const canvas = nestedCanvas(element)

    clickAt(canvas, 10, 10) // inside both bounds

    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.value).toBe("ufo-2")
  })

  it("selecting via the dropdown also propagates to the nested ufo's highlight", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    sourceSelect.value = "ufo-2"
    sourceSelect.dispatchEvent(new Event("change"))

    const ufo = nestedUfo(element) as unknown as { selectedSourceIds: Set<string> }
    expect([...ufo.selectedSourceIds]).toEqual(["ufo-2"])
  })

  it("addShape also propagates the new shape's selection to the nested ufo's highlight", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement
    addShapeButton.click()

    const ufo = nestedUfo(element) as unknown as { selectedSourceIds: Set<string> }
    expect([...ufo.selectedSourceIds]).toEqual(["ufo-2"])
  })
})

describe("SightingEditorElement right-click context menu", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function nestedCanvas(element: SightingEditorElement): HTMLCanvasElement {
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return canvas
  }

  function rightClickAt(canvas: HTMLCanvasElement, x: number, y: number): void {
    canvas.dispatchEvent(new MouseEvent("contextmenu", { clientX: x, clientY: y, bubbles: true, cancelable: true, composed: true }))
  }

  function twoShapesJson() {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } },
              { sourceId: "ufo-2", shape: { kind: "oval" as const, bounds: { x: 100, y: 100, width: 20, height: 20 }, color: "#ff0000", angle: 0, transparency: 0, haloScale: 0, selected: false } }
            ]
          }
        ]
      }
    }
  }

  it("right-clicking a shape opens the menu and selects that shape, suppressing the native menu", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    const menu = element.shadowRoot!.getElementById("context-menu") as HTMLElement

    const event = new MouseEvent("contextmenu", { clientX: 105, clientY: 105, bubbles: true, cancelable: true, composed: true })
    canvas.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(menu.hidden).toBe(false)
    const sourceSelect = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    expect(sourceSelect.value).toBe("ufo-2") // the shape actually under the cursor, not whatever was selected before
  })

  it("right-clicking empty canvas suppresses the native menu but doesn't open ours", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const menu = element.shadowRoot!.getElementById("context-menu") as HTMLElement

    rightClickAt(canvas, 600, 340) // well outside the default centered shape
    expect(menu.hidden).toBe(true)
  })

  it("Bring to front / Send to back reorder the timeline, and repaint immediately", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson() // order: ufo-1, ufo-2 (ufo-2 in front)
    const canvas = nestedCanvas(element)
    const frontButton = element.shadowRoot!.getElementById("context-bring-to-front") as HTMLButtonElement
    const backButton = element.shadowRoot!.getElementById("context-send-to-back") as HTMLButtonElement

    rightClickAt(canvas, 5, 5) // selects ufo-1 (only ufo-1 covers this point)
    frontButton.click()

    expect(element.sightingData.timeline.order).toEqual(["ufo-2", "ufo-1"])
    const menu = element.shadowRoot!.getElementById("context-menu") as HTMLElement
    expect(menu.hidden).toBe(true) // clicking an item closes the menu

    rightClickAt(canvas, 5, 5) // ufo-1 is now on top at this point too
    backButton.click()

    expect(element.sightingData.timeline.order).toEqual(["ufo-1", "ufo-2"])
  })

  it("Delete in the context menu deletes, same as the toolbar button", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    const contextDelete = element.shadowRoot!.getElementById("context-delete") as HTMLButtonElement

    rightClickAt(canvas, 105, 105) // selects ufo-2
    contextDelete.click()

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1"])
  })

  it("Escape closes the context menu", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const menu = element.shadowRoot!.getElementById("context-menu") as HTMLElement
    rightClickAt(canvas, 320, 180) // hits the default centered shape
    expect(menu.hidden).toBe(false)

    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))

    expect(menu.hidden).toBe(true)
  })

  it("a click outside the menu closes it", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const menu = element.shadowRoot!.getElementById("context-menu") as HTMLElement
    rightClickAt(canvas, 320, 180)
    expect(menu.hidden).toBe(false)

    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }))

    expect(menu.hidden).toBe(true)
  })

  it("reordering is disabled for the only remaining shape, with a title explaining why, and deleting it is not", async () => {
    const element = await mount() // just "ufo-1"
    const canvas = nestedCanvas(element)
    const frontButton = element.shadowRoot!.getElementById("context-bring-to-front") as HTMLButtonElement
    const backButton = element.shadowRoot!.getElementById("context-send-to-back") as HTMLButtonElement
    const contextDelete = element.shadowRoot!.getElementById("context-delete") as HTMLButtonElement

    rightClickAt(canvas, 320, 180) // hits the default centered shape

    expect(frontButton.disabled).toBe(true)
    expect(backButton.disabled).toBe(true)
    expect(contextDelete.disabled).toBe(false)
    expect(frontButton.title).toBe("There is only one shape")
    expect(backButton.title).toBe("There is only one shape")
  })

  it("Bring to front is disabled (with a title) for a shape that's already frontmost", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson() // z-order: ufo-1 (back), ufo-2 (front)
    const canvas = nestedCanvas(element)
    const frontButton = element.shadowRoot!.getElementById("context-bring-to-front") as HTMLButtonElement
    const backButton = element.shadowRoot!.getElementById("context-send-to-back") as HTMLButtonElement

    rightClickAt(canvas, 105, 105) // selects ufo-2, already frontmost

    expect(frontButton.disabled).toBe(true)
    expect(frontButton.title).toBe("This shape is already at the front")
    expect(backButton.disabled).toBe(false) // not backmost — still a real reorder
    expect(backButton.title).toBe("")
  })

  it("Send to back is disabled (with a title) for a shape that's already backmost", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson() // z-order: ufo-1 (back), ufo-2 (front)
    const canvas = nestedCanvas(element)
    const frontButton = element.shadowRoot!.getElementById("context-bring-to-front") as HTMLButtonElement
    const backButton = element.shadowRoot!.getElementById("context-send-to-back") as HTMLButtonElement

    rightClickAt(canvas, 5, 5) // selects ufo-1, already backmost

    expect(backButton.disabled).toBe(true)
    expect(backButton.title).toBe("This shape is already at the back")
    expect(frontButton.disabled).toBe(false) // not frontmost — still a real reorder
    expect(frontButton.title).toBe("")
  })

  it("both are enabled, with no leftover title, for a shape in the middle of the z-order", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [
            { sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } },
            { sourceId: "ufo-2", shape: { kind: "oval", bounds: { x: 40, y: 40, width: 20, height: 20 }, color: "#ff0000", angle: 0, transparency: 0, haloScale: 0, selected: false } },
            { sourceId: "ufo-3", shape: { kind: "oval", bounds: { x: 80, y: 80, width: 20, height: 20 }, color: "#0000ff", angle: 0, transparency: 0, haloScale: 0, selected: false } }
          ] }
        ]
      }
    } // z-order: ufo-1 (back), ufo-2 (middle), ufo-3 (front)
    const canvas = nestedCanvas(element)
    const frontButton = element.shadowRoot!.getElementById("context-bring-to-front") as HTMLButtonElement
    const backButton = element.shadowRoot!.getElementById("context-send-to-back") as HTMLButtonElement
    const contextDelete = element.shadowRoot!.getElementById("context-delete") as HTMLButtonElement

    rightClickAt(canvas, 45, 45) // selects ufo-2, the middle one

    expect(frontButton.disabled).toBe(false)
    expect(backButton.disabled).toBe(false)
    expect(contextDelete.disabled).toBe(false)
    expect(frontButton.title).toBe("")
    expect(backButton.title).toBe("")
    expect(contextDelete.title).toBe("")
  })

  it("does not open while recording or playing", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const menu = element.shadowRoot!.getElementById("context-menu") as HTMLElement
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement

    recordButton.click()
    rightClickAt(canvas, 320, 180)
    expect(menu.hidden).toBe(true)
    recordButton.click() // stop

    const playButton = nestedUfo(element)!.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    const ufo = nestedUfo(element)! as unknown as { durationSeconds: number }
    ufo.durationSeconds = 5 // Play is disabled for a zero-duration recording — see UfoElement's own test
    playButton.click()
    rightClickAt(canvas, 320, 180)
    expect(menu.hidden).toBe(true)
  })
})

describe("SightingEditorElement Delete/Backspace key", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  /** Dispatched ON the editor, which is where a key actually lands once it has the focus — it no
   * longer listens on document, so that a page's own forms keep their keys (see the two tests at
   * the end of this block). */
  function pressKey(element: SightingEditorElement, key: string): void {
    element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true }))
  }

  it("deletes the selected shape, as the toolbar button does", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement
    addShapeButton.click() // "ufo-1" + "ufo-2", "ufo-2" selected

    pressKey(element, "Delete")

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1"])
  })

  it("Backspace works the same as Delete", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement
    addShapeButton.click()

    pressKey(element, "Backspace")

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1"])
  })

  it("deletes the only remaining shape too", async () => {
    const element = await mount() // just "ufo-1"

    pressKey(element, "Delete")

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual([])
  })

  it("does nothing when Delete/Backspace originates from a focused text input", async () => {
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement
    addShapeButton.click()
    const latInput = element.shadowRoot!.getElementById("lat") as HTMLInputElement
    latInput.focus()
    latInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, composed: true }))

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1", "ufo-2"])
  })

  it("ignores a key pressed in another form on the same page", async () => {
    const element = await mount()
    ;(element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement).click()
    const foreign = document.createElement("input")
    document.body.appendChild(foreign)
    foreign.focus()

    foreign.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, composed: true }))

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1", "ufo-2"])
  })

  it("ignores a key from a field inside a CLOSED shadow root elsewhere on the page", async () => {
    // The bug this block exists for. rr0.org's own <rr0-search> attaches a closed shadow root, so
    // its input never appears in composedPath() — the path stops at the host. A document-level
    // listener testing "did this come from an input?" therefore saw a custom element, decided it
    // had not, and Backspace in the site's search box asked to delete the shape being edited.
    const element = await mount()
    ;(element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement).click()
    const host = document.createElement("div")
    document.body.appendChild(host)
    const closed = host.attachShadow({ mode: "closed" })
    const search = document.createElement("input")
    closed.appendChild(search)
    search.focus()

    search.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true, composed: true }))

    const sourceIds = element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(s => s.sourceId))
    expect(sourceIds).toEqual(["ufo-1", "ufo-2"])
  })

  it("takes the focus when the canvas is used, so its own keys reach it at all", async () => {
    const element = await mount()
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    const foreign = document.createElement("input")
    document.body.appendChild(foreign)
    foreign.focus()
    expect(document.activeElement).toBe(foreign)

    // jsdom has no global PointerEvent — a plain MouseEvent dispatched as "pointerdown" is what
    // the rest of this file uses, and what the element listens for.
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 320, clientY: 180, bubbles: true }))

    expect(nestedUfo(element).shadowRoot!.activeElement).toBe(canvas)
    expect(document.activeElement).toBe(element)
  })
})

describe("SightingEditorElement drag-to-move/resize/rotate", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function nestedCanvas(element: SightingEditorElement): HTMLCanvasElement {
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return canvas
  }

  // jsdom has no global PointerEvent — plain MouseEvents dispatched as "pointerdown"/
  // "pointermove"/"pointerup" exercise the same handlers, which only read clientX/clientY.
  // pointermove/pointerup are dispatched on `document` (not the canvas), matching how the
  // real drag listeners are wired, so this also proves the drag ends correctly even when the
  // pointer isn't over the canvas at release.
  function clickAt(canvas: HTMLCanvasElement, x: number, y: number): void {
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: x, clientY: y }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: x, clientY: y }))
  }

  function dragFromTo(canvas: HTMLCanvasElement, from: { x: number; y: number }, to: { x: number; y: number }): void {
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: from.x, clientY: from.y }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: to.x, clientY: to.y }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: to.x, clientY: to.y }))
  }

  function oneShapeJson(overrides: Partial<{ angle: number; transparency: number; haloScale: number }> = {}) {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              {
                sourceId: "ufo-1",
                shape: {
                  kind: "oval" as const,
                  bounds: { x: 100, y: 100, width: 20, height: 20 },
                  color: "#39ff14",
                  angle: 0,
                  transparency: 0,
                  haloScale: 0,
                  selected: false,
                  ...overrides
                }
              }
            ]
          }
        ]
      }
    }
  }

  it("dragging the shape's body moves it, appearance unchanged", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson({ transparency: 0.2, haloScale: 1 })
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 110, y: 110 }, { x: 150, y: 130 }) // pointerdown inside the body

    const shape = element.sightingData.timeline.keyframes[0].shapes[0].shape
    // toBeCloseTo, not toEqual: the CSS-px -> 640x360-buffer conversion (rect.height=360 not
    // a power of 2) introduces sub-pixel float rounding, not a logic bug.
    expect(shape.bounds.x).toBeCloseTo(140)
    expect(shape.bounds.y).toBeCloseTo(120)
    expect(shape.bounds.width).toBe(20)
    expect(shape.bounds.height).toBe(20)
    expect(shape.color).toBe("#39ff14")
    expect(shape.transparency).toBe(0.2)
    expect(shape.haloScale).toBe(1)
  })

  it("dragging the 'e' resize handle changes only bounds, not appearance", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 120, y: 110 }, { x: 150, y: 110 }) // "e" handle at (x+width, y+height/2)

    const shape = element.sightingData.timeline.keyframes[0].shapes[0].shape
    expect(shape.bounds).toEqual({ x: 100, y: 100, width: 50, height: 20 })
    expect(shape.color).toBe("#39ff14")
  })

  it("dragging the rotate handle changes only angle", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 110, y: 76 }, { x: 150, y: 100 }) // rotate handle at (x+width/2, y-24)

    const shape = element.sightingData.timeline.keyframes[0].shapes[0].shape
    expect(shape.angle).not.toBe(0)
    expect(shape.bounds).toEqual({ x: 100, y: 100, width: 20, height: 20 })
    expect(shape.color).toBe("#39ff14")
  })

  it("a plain click (pointerdown+pointerup, no movement) selects but writes nothing", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)

    clickAt(canvas, 110, 110) // shape center — inside the body, not near any handle

    expect(element.sightingData.timeline.keyframes).toHaveLength(1)
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({
      x: 100,
      y: 100,
      width: 20,
      height: 20
    })
  })

  it("dragging while recording is a no-op", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement
    recordButton.click()

    dragFromTo(canvas, { x: 110, y: 110 }, { x: 200, y: 200 })

    recordButton.click()
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({
      x: 100,
      y: 100,
      width: 20,
      height: 20
    })
  })

  it("dragging while playing is a no-op", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)
    // Play is disabled for a genuinely zero-duration recording (see UfoElement's own "disables
    // Play..." test) — oneShapeJson() has just the one keyframe, so a real duration has to be
    // declared for the click below to actually start playback at all.
    const ufo = nestedUfo(element) as unknown as { durationSeconds: number }
    ufo.durationSeconds = 5
    const playButton = nestedUfo(element)!.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playButton.click()

    dragFromTo(canvas, { x: 110, y: 110 }, { x: 300, y: 300 })

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({
      x: 100,
      y: 100,
      width: 20,
      height: 20
    })
  })

  it("loading new sightingData mid-drag cancels the drag instead of writing into the new timeline", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 110, clientY: 110 })) // begin a move-drag

    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "other", shape: { kind: "oval", bounds: { x: 5, y: 5, width: 10, height: 10 }, color: "#000", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }

    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 300, clientY: 300 }))

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({ x: 5, y: 5, width: 10, height: 10 })
  })

  it("starting a recording mid-drag cancels the drag instead of writing into the shape being recorded", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 110, clientY: 110 })) // begin a move-drag

    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement
    recordButton.click() // starts recording — should cancel the drag

    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 300, clientY: 300 }))

    recordButton.click() // stop
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({
      x: 100,
      y: 100,
      width: 20,
      height: 20
    })
  })

  it("dragging empty canvas (the 'landscape') sets heading/pitch instead of moving a shape", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson() // shape sits at (100,100)-(120,120) — well away from the drag below
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 300, y: 300 }, { x: 400, y: 250 }) // dx=+100 (right), dy=-50 (up)

    expect(element.sightingData.observerTrack?.keyframes).toEqual([{ t: 0, pose: { lat: undefined, lng: undefined, elevationM: 0, headingDeg: 20, pitchDeg: 10, fovDeg: 60 } }])
    // The shape itself must be untouched — this was a landscape drag, not a shape drag.
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({ x: 100, y: 100, width: 20, height: 20 })
  })

  it("with Alt held, a landscape drag sets the view of its instant alone, and says so while it turns", async () => {
    const element = await mount()
    element.sightingData = { ...oneShapeJson(), instrument: "rectilinear-lens", exposureSeconds: 4 }
    const canvas = nestedCanvas(element)
    const hint = element.shadowRoot!.getElementById("view-drag-hint")!
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 300, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 340, clientY: 300 }))
    // While the view turns: what Alt would do.
    expect(hint.hidden).toBe(false)
    expect(hint.hasAttribute("data-held")).toBe(false)
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 400, clientY: 300, altKey: true }))
    expect(hint.hasAttribute("data-held")).toBe(true)
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 400, clientY: 300, altKey: true }))
    expect(hint.hidden).toBe(true)
    expect(element.sightingData.observerTrack?.keyframes[0].viewOnly).toBe(true)
    // Again without Alt: a key like any other.
    dragFromTo(canvas, { x: 300, y: 300 }, { x: 320, y: 300 })
    expect(element.sightingData.observerTrack?.keyframes[0].viewOnly).toBeUndefined()
  })

  it.each([["an eye", {}], ["a snapshot", { instrument: "rectilinear-lens" }]])("says nothing of the pose while the view turns through %s, whose picture has no trail", async (_name, through) => {
    const element = await mount()
    element.sightingData = { ...oneShapeJson(), ...through }
    const hint = element.shadowRoot!.getElementById("view-drag-hint")!
    nestedCanvas(element).dispatchEvent(new MouseEvent("pointerdown", { clientX: 300, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 340, clientY: 300, altKey: true }))
    expect(hint.hidden).toBe(true)
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 340, clientY: 300 }))
  })

  it("a landscape drag keeps a flying witness's altitude above the sea, and the height their cabin was stated against", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: { keyframes: [{ t: 0, pose: { lat: undefined, lng: undefined, elevationM: 2267, altitudeM: 2804, headingDeg: 10, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] }
    }
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 300, y: 300 }, { x: 400, y: 300 })

    const pose = element.sightingData.observerTrack?.keyframes[0].pose
    expect(pose).toMatchObject({ elevationM: 2267, altitudeM: 2804, headingDeg: 30 })
  })

  it("a landscape drag wraps heading past 360 back to 0, same as typing it", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: { keyframes: [{ t: 0, pose: { lat: undefined, lng: undefined, elevationM: 0, headingDeg: 350, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] }
    }
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 300, y: 300 }, { x: 400, y: 300 }) // +100px right = +20deg: 350 -> 370 -> wraps to 10

    expect(element.sightingData.observerTrack?.keyframes[0].pose.headingDeg).toBe(10)
  })

  it("a landscape drag clamps pitch to [-90, 90]", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 300, y: 300 }, { x: 300, y: -300 }) // dy=-600 (far up) = +120deg, clamped to 90

    expect(element.sightingData.observerTrack?.keyframes[0].pose.pitchDeg).toBe(90)
  })

  it("hovering the scene shows no compass; a landscape drag says only what it turns, the heading with the compass or the elevation with the horizon", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const canvas = nestedCanvas(element)
    const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as { horizonPointAt(azimuthDeg: number): { x: number; y: number } | undefined }
    // A picture showing the horizon from north-west to north-east, level across its middle.
    vi.spyOn(scene, "horizonPointAt").mockImplementation(azimuth => {
      const off = ((azimuth + 180) % 360) - 180
      return Math.abs(off) <= 60 ? { x: 0.5 + off / 90, y: 0.5 } : undefined
    })
    const overlay = element.shadowRoot!.querySelector(".scene-field-overlay") as HTMLElement
    expect(element.shadowRoot!.querySelector("rr0-scene")!.hasAttribute("show-compass")).toBe(false)
    canvas.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 300 }))
    expect(overlay.hidden).toBe(true)
    // Level: the heading and its compass, nothing of the elevation.
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 300, clientY: 300 }))
    expect(overlay.hidden).toBe(true)
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 400, clientY: 300 }))
    expect(overlay.hidden).toBe(false)
    expect(overlay.querySelector(".sfo-heading")?.textContent).toBe("Heading 20° · NNE")
    expect([...overlay.querySelectorAll(".sfo-compass")].map(mark => mark.textContent)).toEqual(["N", "NE", "NW"])
    expect(overlay.querySelector(".sfo-curve")).toBeNull()
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 400, clientY: 300 }))
    expect(overlay.hidden).toBe(true)
    // Straight up: the horizon and the elevation, no compass.
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 300, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 250 }))
    expect(overlay.querySelector(".sfo-heading")).toBeNull()
    expect(overlay.querySelector(".sfo-compass")).toBeNull()
    expect(overlay.querySelector(".sfo-curve path")?.getAttribute("d")).toMatch(/^M/)
    expect(overlay.querySelector(".sfo-horizon-label")?.textContent).toBe("Horizon · tilt 10°")
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 300, clientY: 250 }))
    expect(overlay.hidden).toBe(true)
  })

  it("does not start a landscape drag while playing", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: { keyframes: [{ t: 0, pose: { lat: undefined, lng: undefined, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] }
        ]
      }
    }
    const ufo = nestedUfo(element) as unknown as { playbackState: string }
    const playButton = nestedUfo(element)!.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playButton.click()
    expect(ufo.playbackState).toBe("playing")

    const canvas = nestedCanvas(element)
    dragFromTo(canvas, { x: 300, y: 300 }, { x: 400, y: 250 })

    expect(element.sightingData.observerTrack?.keyframes[0].pose.headingDeg).toBe(0)
  })
})

describe("SightingEditorElement arrow-key move/resize", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function oneShapeJson() {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 100, y: 100, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }
            ]
          }
        ]
      }
    }
  }

  function pressKey(element: SightingEditorElement, key: string, options: { shiftKey?: boolean } = {}): void {
    element.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey: options.shiftKey ?? false, bubbles: true, composed: true }))
  }

  describe("walking the observer with the arrows", () => {
    const facingEast = () => ({
      version: 5 as const,
      place: { locations: [{ lat: 48.8946, lng: 2.196 }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 48.8946, lng: 2.196, elevationM: 0, headingDeg: 90, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] }
    })
    const pose = (element: SightingEditorElement) => element.sightingData.observerTrack!.keyframes[0].pose

    it("walks a step forward along the heading with up and back with down, ten with Shift, and the page does not scroll", async () => {
      const element = await mount()
      element.sightingData = facingEast()
      const up = new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, composed: true, cancelable: true })
      element.dispatchEvent(up)
      expect(up.defaultPrevented).toBe(true)
      const metresEast = (pose(element).lng! - 2.196) * 111320 * Math.cos(48.8946 * Math.PI / 180)
      expect(metresEast).toBeCloseTo(1, 1)
      expect(pose(element).lat).toBeCloseTo(48.8946, 6)
      pressKey(element, "ArrowDown", { shiftKey: true })
      expect((pose(element).lng! - 2.196) * 111320 * Math.cos(48.8946 * Math.PI / 180)).toBeCloseTo(-9, 1)
    })

    it("turns with left and right, five degrees a press, fifty with Shift", async () => {
      const element = await mount()
      element.sightingData = facingEast()
      pressKey(element, "ArrowRight")
      expect(pose(element).headingDeg).toBe(95)
      pressKey(element, "ArrowLeft", { shiftKey: true })
      expect(pose(element).headingDeg).toBe(45)
    })

    it("leaves the decor where it stands in the world: measured from where the recording sets off, it is moved back by each step", async () => {
      const element = await mount()
      element.sightingData = { ...facingEast(), decor: [{ id: "oak", kind: "tree", eastM: 5, northM: 2 }] }
      pressKey(element, "ArrowUp", { shiftKey: true })
      const oak = element.sightingData.decor!.find(object => object.id === "oak")!
      expect(oak.eastM).toBeCloseTo(-5, 2)
      expect(oak.northM).toBeCloseTo(2, 2)
    })

    it("leaves the arrows to a field of the editor that has the focus", async () => {
      const element = await mount()
      element.sightingData = facingEast()
      const heading = element.shadowRoot!.getElementById("heading") as HTMLInputElement
      heading.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, composed: true }))
      expect(pose(element).headingDeg).toBe(90)
    })
  })

  it("arrow keys move the selected shape by a fixed step", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    pressKey(element, "ArrowRight")
    pressKey(element, "ArrowDown")

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({ x: 104, y: 104, width: 20, height: 20 })
  })

  it("Shift+arrow resizes the selected shape instead, growing/shrinking around its center", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    pressKey(element, "ArrowRight", { shiftKey: true }) // widen
    pressKey(element, "ArrowUp", { shiftKey: true }) // shrink height

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({ x: 98, y: 102, width: 24, height: 16 })
  })

  it("Shift+arrow never shrinks a shape below MIN_SHAPE_SIZE", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 100, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1.5, selected: false } }] }]
      }
    }
    pressKey(element, "ArrowLeft", { shiftKey: true })
    pressKey(element, "ArrowUp", { shiftKey: true })

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds.width).toBe(8)
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds.height).toBe(8)
  })

  it("does not move the shape when an arrow key originates from a text input (e.g. editing lat/lng)", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()
    const latInput = element.shadowRoot!.getElementById("lat") as HTMLInputElement
    latInput.focus()
    latInput.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, composed: true }))

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({ x: 100, y: 100, width: 20, height: 20 })
  })

  it("does nothing while recording or playing", async () => {
    const element = await mount()
    element.sightingData = oneShapeJson()

    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement
    recordButton.click()
    pressKey(element, "ArrowRight")
    recordButton.click()

    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds).toEqual({ x: 100, y: 100, width: 20, height: 20 })
  })

  describe("moving only what is selected", () => {
    const openGroup = (element: SightingEditorElement, groupId: string) => {
      const tab = [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")].find(candidate => candidate.getAttribute("aria-controls") === groupId)!
      if (tab.getAttribute("aria-expanded") !== "true") tab.click()
    }
    const canvasOf = (element: SightingEditorElement) => {
      const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
      canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
      return canvas
    }
    const click = (canvas: HTMLCanvasElement, x: number, y: number) => {
      canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: x, clientY: y }))
      document.dispatchEvent(new MouseEvent("pointerup", { clientX: x, clientY: y }))
    }
    const withOakFacingNorth = () => ({
      ...oneShapeJson(),
      place: { locations: [{ lat: 48.8946, lng: 2.196 }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 48.8946, lng: 2.196, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 60 } }] },
      decor: [{ id: "oak", kind: "tree" as const, eastM: 5, northM: 20 }]
    })
    const shapeBounds = (element: SightingEditorElement) => element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds
    /** Where the shape is in the landscape: what stays when the witness turns, its box following on the picture. */
    const shapeAim = (element: SightingEditorElement) => element.sightingData.timeline.keyframes[0].shapes[0].shape.aim!
    const expectSameAim = (element: SightingEditorElement, before: { azimuthDeg: number, altitudeDeg: number }) => {
      expect(shapeAim(element).azimuthDeg).toBeCloseTo(before.azimuthDeg, 3)
      expect(shapeAim(element).altitudeDeg).toBeCloseTo(before.altitudeDeg, 3)
    }
    const oak = (element: SightingEditorElement) => element.sightingData.decor!.find(object => object.id === "oak")!
    const pose = (element: SightingEditorElement) => element.sightingData.observerTrack!.keyframes[0].pose

    it("moves the decor object selected in the Environment group, not the phenomenon's shapes", async () => {
      const element = await mount()
      element.sightingData = withOakFacingNorth()
      openGroup(element, "group-decor")
      pressKey(element, "ArrowUp")
      pressKey(element, "ArrowRight", { shiftKey: true })
      expect(oak(element).northM).toBeCloseTo(21, 3)
      expect(oak(element).eastM).toBeCloseTo(15, 3)
      expect(shapeBounds(element)).toEqual({ x: 100, y: 100, width: 20, height: 20 })
    })

    it("in the room of the window the witness stands at, steps where they look and turns their heading, within the room's walls", async () => {
      const element = await mount()
      // No shape to select, which the arrows would move.
      element.sightingData = {
        ...withOakFacingNorth(), timeline: { keyframes: [] },
        decor: [{ id: "home", kind: "building" as const, eastM: 0, northM: 0, headingDeg: 0, sizeM: { widthM: 12, lengthM: 10, heightM: 9 }, observerSide: "front" as const, occupiedFloor: 1 }]
      }
      const stand = () => element.sightingData.decor![0].observerStand
      pressKey(element, "ArrowUp")
      // A step toward the window, from 1.2 m back.
      expect(stand()).toEqual({ acrossM: 0, backM: 0.95 })
      // Turned a quarter to the right, a step goes to the right of the window.
      for (let i = 0; i < 18; i++) pressKey(element, "ArrowRight")
      // The witness's own heading, as outdoors: the room does not turn them.
      expect(pose(element).headingDeg).toBe(90)
      pressKey(element, "ArrowUp")
      expect(stand()!.acrossM).toBeCloseTo(0.25, 5)
      expect(stand()!.backM).toBeCloseTo(0.95, 5)
      // Never through a wall: the room is a bay across.
      for (let i = 0; i < 20; i++) pressKey(element, "ArrowUp")
      expect(stand()!.acrossM).toBeLessThan(2)
      // The witness never walks out of the building on the ground.
      expect(element.sightingData.observerTrack!.keyframes[0].pose.lat).toBe(48.8946)
    })

    it("walks the observer once the decor object is deselected, and Delete then deletes nothing", async () => {
      const element = await mount()
      element.sightingData = withOakFacingNorth()
      openGroup(element, "group-decor");
      (element as unknown as { deselectDecor(): void }).deselectDecor()
      pressKey(element, "ArrowRight")
      pressKey(element, "Delete")
      expect(pose(element).headingDeg).toBe(5)
      expect(oak(element).northM).toBe(20)
      expect(element.sightingData.decor).toHaveLength(1)
      expect(element.sightingData.timeline.keyframes[0].shapes).toHaveLength(1)
    })

    it("a click again on a selected shape deselects it: the arrows then walk the observer, and a click once more selects it", async () => {
      const element = await mount()
      element.sightingData = withOakFacingNorth()
      openGroup(element, "group-shape")
      const canvas = canvasOf(element)
      const aim = shapeAim(element)
      click(canvas, 110, 110)
      pressKey(element, "ArrowRight")
      expectSameAim(element, aim)
      expect(pose(element).headingDeg).toBe(5)
      const turned = shapeBounds(element)
      expect(turned.x).toBeLessThan(100)
      click(canvas, turned.x + 10, turned.y + 10)
      pressKey(element, "ArrowRight")
      expect(shapeBounds(element).x).toBeCloseTo(turned.x + 4)
      expect(shapeBounds(element).y).toBeCloseTo(turned.y)
      expect(pose(element).headingDeg).toBe(5)
    })

    it("a click on a selected shape so small that it is all handles still deselects it", async () => {
      const element = await mount()
      const tiny = oneShapeJson()
      tiny.timeline.keyframes[0].shapes[0].shape.bounds = { x: 150, y: 150, width: 10, height: 3 }
      element.sightingData = tiny
      openGroup(element, "group-shape")
      const canvas = canvasOf(element)
      click(canvas, 155, 151)
      const ufo = nestedUfo(element) as unknown as { selectedSourceIds: Set<string> }
      expect([...ufo.selectedSourceIds]).toEqual([])
      expect(shapeBounds(element)).toEqual({ x: 150, y: 150, width: 10, height: 3 })
    })

    it("a drag of a selected shape moves it and keeps it selected", async () => {
      const element = await mount()
      element.sightingData = oneShapeJson()
      openGroup(element, "group-shape")
      const canvas = canvasOf(element)
      canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 110, clientY: 110 }))
      document.dispatchEvent(new MouseEvent("pointermove", { clientX: 130, clientY: 110 }))
      document.dispatchEvent(new MouseEvent("pointerup", { clientX: 130, clientY: 110 }))
      pressKey(element, "ArrowDown")
      expect(shapeBounds(element)).toEqual({ x: 120, y: 104, width: 20, height: 20 })
    })

    it("moves no shape from a group that does not select them", async () => {
      const element = await mount()
      element.sightingData = withOakFacingNorth()
      const aim = shapeAim(element)
      openGroup(element, "group-weather")
      pressKey(element, "ArrowLeft")
      expectSameAim(element, aim)
      expect(pose(element).headingDeg).toBe(355)
    })
  })
})

describe("SightingEditorElement duration input", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  it("defaults to empty (no known real duration)", async () => {
    const element = await mount()
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    expect(durationInput.value).toBe("")
  })

  it("typing a value sets the nested ufo's durationSeconds", async () => {
    const element = await mount()
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement

    durationInput.value = "45.5"
    durationInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.durationSeconds).toBe(45.5)
  })

  it("clearing the input clears durationSeconds", async () => {
    const element = await mount()
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    durationInput.value = "45"
    durationInput.dispatchEvent(new Event("input"))

    durationInput.value = ""
    durationInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.durationSeconds).toBeUndefined()
  })

  it("loading sightingData with a known durationSeconds pre-fills the input", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      durationSeconds: 120,
      timeline: { keyframes: [{ t: 0, shapes: [] }] }
    }

    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    expect(durationInput.value).toBe("120")
  })

  it("loading sightingData with no durationSeconds resets the input to empty", async () => {
    const element = await mount()
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    durationInput.value = "45"
    durationInput.dispatchEvent(new Event("input"))

    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [] }] } }

    expect(durationInput.value).toBe("")
  })

  it("marks Duration missing on a freshly mounted element (nothing set yet)", async () => {
    const element = await mount()
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    expect(durationInput.classList.contains("missing-required")).toBe(true)
    expect(durationInput.getAttribute("aria-invalid")).toBe("true")
  })

  it("clears the missing mark once a value is typed", async () => {
    const element = await mount()
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    durationInput.value = "45"
    durationInput.dispatchEvent(new Event("input"))

    expect(durationInput.classList.contains("missing-required")).toBe(false)
    expect(durationInput.getAttribute("aria-invalid")).toBe("false")
  })

  it("auto-fills Duration from start/end dates when no explicit duration is set, and clears the invalid flag", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const durationInput = shadow.getElementById("durationSeconds") as HTMLInputElement
    setInput(shadow, "obs-time", "1965-07-01T05:00")
    setInput(shadow, "obs-end-time", "1965-07-01T05:10")

    expect(durationInput.value).toBe("600") // 10 minutes
    expect(durationInput.classList.contains("missing-required")).toBe(false)
    expect(element.sightingData.durationSeconds).toBeUndefined() // derived, not persisted as explicit
  })

  it("an explicit Duration value overrides the one computed from start/end dates", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const durationInput = shadow.getElementById("durationSeconds") as HTMLInputElement
    setInput(shadow, "obs-time", "1965-07-01T05:00")
    setInput(shadow, "obs-end-time", "1965-07-01T05:10")

    durationInput.value = "30"
    durationInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.durationSeconds).toBe(30)
  })

  it("leaves Duration marked missing with an explanatory title when start/end are known to different precisions", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const durationInput = shadow.getElementById("durationSeconds") as HTMLInputElement
    setInput(shadow, "obs-time", "2025-06-15") // date only, no time of day
    setInput(shadow, "obs-end-time", "2025-06-15T14:50")

    expect(durationInput.value).toBe("")
    expect(durationInput.classList.contains("missing-required")).toBe(true)
    // The explanation stands on the duration element, which holds the number and the text alike.
    expect(shadow.querySelector("rr0-duration-input")!.getAttribute("title")).toBeTruthy()
  })

  it("still computes a duration when only one side has seconds — a missing second defaults to :00, not a blocking mismatch", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const durationInput = shadow.getElementById("durationSeconds") as HTMLInputElement
    setInput(shadow, "obs-time", "1926-08-12T10:18")
    setInput(shadow, "obs-end-time", "1926-08-12T10:20:30")

    expect(durationInput.value).toBe("150") // 2m30s
    expect(durationInput.classList.contains("missing-required")).toBe(false)
  })

  it("does not clobber Duration's in-progress value while it's focused", async () => {
    const element = await mount()
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    durationInput.focus()
    durationInput.value = "4"
    durationInput.dispatchEvent(new Event("input"))

    expect(durationInput.value).toBe("4")
  })
})

describe("SightingEditorElement export button", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  it("downloads the current sightingData as a JSON file, named from the observer reference", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observer: { id: "chiles" },
      timeline: { keyframes: [{ t: 0, shapes: [] }] }
    }

    // jsdom's own Blob doesn't implement .text() — capture the constructor's parts directly
    // instead of reading it back, so the test doesn't depend on that.
    class FakeBlob {
      constructor(
        public parts: BlobPart[],
        public options?: { type?: string }
      ) {}
    }
    vi.stubGlobal("Blob", FakeBlob)
    const createObjectURL = vi.fn().mockReturnValue("blob:fake-url")
    const revokeObjectURL = vi.fn()
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL })
    let downloadedName: string | undefined
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download
    })

    const exportButton = element.shadowRoot!.getElementById("export") as HTMLButtonElement
    exportButton.click()

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    const blob = createObjectURL.mock.calls[0][0] as FakeBlob
    expect(blob.options?.type).toBe("application/json")
    expect(JSON.parse(blob.parts[0] as string)).toEqual(element.sightingData)
    expect(downloadedName).toBe("chiles-sighting.json")
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:fake-url")

    clickSpy.mockRestore()
  })

  it("falls back to a generic file name when there's no observer", async () => {
    const element = await mount()
    vi.stubGlobal("URL", { ...URL, createObjectURL: vi.fn().mockReturnValue("blob:fake-url"), revokeObjectURL: vi.fn() })
    let downloadedName: string | undefined
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download
    })

    const exportButton = element.shadowRoot!.getElementById("export") as HTMLButtonElement
    exportButton.click()

    expect(downloadedName).toBe("sighting-sighting.json")
    clickSpy.mockRestore()
  })
})

describe("SightingEditorElement export of a recording that names somebody", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  async function mountAndWatchDownloads() {
    const element = await mount()
    vi.stubGlobal("URL", { ...URL, createObjectURL: vi.fn().mockReturnValue("blob:fake-url"), revokeObjectURL: vi.fn() })
    const downloads: string[] = []
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download)
    })
    return { element, downloads, clickSpy }
  }

  const shadowOf = (element: HTMLElement) => element.shadowRoot!
  const button = (element: HTMLElement, id: string) => shadowOf(element).getElementById(id) as HTMLButtonElement
  const named = { version: 5, observer: { lastName: "Zamora", firstNames: ["Lonnie"] }, timeline: { keyframes: [{ t: 0, shapes: [] }] } } as const

  it("asks before saving a name the author just typed, and saves nothing until told to", async () => {
    const { element, downloads, clickSpy } = await mountAndWatchDownloads()
    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [] }] } }
    const lastName = shadowOf(element).getElementById("observerLastName") as HTMLInputElement
    lastName.value = "Zamora"
    lastName.dispatchEvent(new Event("input"))

    button(element, "export").click()
    expect(downloads).toEqual([])
    expect(shadowOf(element).getElementById("identity-ask-found")!.textContent).toContain("Zamora")

    button(element, "identity-ask-keep").click()
    expect(downloads).toHaveLength(1)
    clickSpy.mockRestore()
  })

  it("resets the playback option on a new recording and treats the checkbox as a save setting", async () => {
    const element = await mount()
    const playback = shadowOf(element).querySelector<HTMLInputElement>("#export-playback")!
    playback.click()
    expect(playback.checked).toBe(true)
    expect(element.edited).toBe(false)
    element.sightingData = { version: 5, timeline: { keyframes: [] } }
    expect(playback.checked).toBe(false)
  })

  it("preserves the playback export choice through identity confirmation and keeps edits unsaved", async () => {
    const { element, downloads, clickSpy } = await mountAndWatchDownloads()
    try {
      element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [] }] } }
      const lastName = shadowOf(element).getElementById("observerLastName") as HTMLInputElement
      lastName.value = "Zamora"
      lastName.dispatchEvent(new Event("input"))
      const playback = shadowOf(element).querySelector<HTMLInputElement>("#export-playback")!
      expect(playback.type).toBe("checkbox")
      expect(playback.checked).toBe(false)
      playback.click()
      expect(downloads).toEqual([])
      button(element, "export").click()
      expect(downloads).toEqual([])
      button(element, "identity-ask-keep").click()
      expect(playback.checked).toBe(false)
      expect(downloads[0]).toMatch(/\.playback\.json$/)
      expect(element.dirty).toBe(true)
      button(element, "export").click()
      button(element, "identity-ask-keep").click()
      expect(downloads[1]).not.toContain(".playback.")
      expect(element.dirty).toBe(false)
    } finally {
      clickSpy.mockRestore()
    }
  })

  it("saves nothing when the author goes back", async () => {
    const { element, downloads, clickSpy } = await mountAndWatchDownloads()
    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [] }] } }
    const lastName = shadowOf(element).getElementById("observerLastName") as HTMLInputElement
    lastName.value = "Zamora"
    lastName.dispatchEvent(new Event("input"))
    button(element, "export").click()
    button(element, "identity-ask-back").click()
    expect(downloads).toEqual([])
    clickSpy.mockRestore()
  })

  it("does not ask about a name the recording already stated when it was opened", async () => {
    const { element, downloads, clickSpy } = await mountAndWatchDownloads()
    element.sightingData = JSON.parse(JSON.stringify(named))
    button(element, "export").click()
    expect(downloads).toHaveLength(1)
    clickSpy.mockRestore()
  })

  it("writes the names as initials without saving, and then saves without asking", async () => {
    const { element, downloads, clickSpy } = await mountAndWatchDownloads()
    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [] }] } }
    const input = (id: string) => shadowOf(element).getElementById(id) as HTMLInputElement
    input("sightingId").value = "1964-04-24-ZamoraLonnie"
    input("observerLastName").value = "Zamora"
    input("observerFirstNames").value = "Lonnie"
    for (const id of ["sightingId", "observerLastName", "observerFirstNames"]) input(id).dispatchEvent(new Event("input"))

    button(element, "export").click()
    button(element, "identity-ask-initials").click()
    expect(downloads).toEqual([])
    expect(input("observerLastName").value).toBe("Z.")
    expect(input("observerFirstNames").value).toBe("L.")
    expect(input("sightingId").value).toBe("1964-04-24-ZL")

    button(element, "export").click()
    expect(downloads).toHaveLength(1)
    clickSpy.mockRestore()
  })
})

describe("SightingEditorElement import controls", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  // `files` is normally read-only (only the browser's own file picker can set it) — this is the
  // standard jsdom/testing-library trick to inject a fake FileList for a "change" event.
  function setFile(input: HTMLInputElement, content: string): void {
    const file = new File([content], "sighting.json", { type: "application/json" })
    Object.defineProperty(input, "files", { value: [file], configurable: true })
    input.dispatchEvent(new Event("change"))
  }

  it("loads a sighting from a picked file, then resets the input", async () => {
    const element = await mount()
    const fileInput = element.shadowRoot!.getElementById("import-file") as HTMLInputElement
    setFile(fileInput, JSON.stringify({ version: 5, observer: { id: "chiles" }, timeline: { keyframes: [] } }))
    // FileReader.readAsText is genuinely async (a task, not a microtask) — a single setTimeout(0)
    // isn't reliably enough ticks for it to have fired its "load" event yet.
    await waitFor(() => element.sightingData.observer !== undefined)

    expect(element.sightingData.observer).toEqual({ id: "chiles" })
    expect(fileInput.value).toBe("")
  })

  const loadError = (element: SightingEditorElement): HTMLElement => element.shadowRoot!.getElementById("load-error")!

  it("says so on the editor and leaves sightingData unchanged when the picked file isn't valid JSON", async () => {
    const element = await mount()
    const before = element.sightingData
    const fileInput = element.shadowRoot!.getElementById("import-file") as HTMLInputElement
    setFile(fileInput, "not json")
    await waitFor(() => !loadError(element).hidden)

    expect(loadError(element).textContent).not.toBe("")
    expect(loadError(element).classList).toContain("message-error")
    expect(element.sightingData).toEqual(before)
  })

  it("says why a recording failed to load even before the editor's words have come, then takes it back at the next one", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }))
    const element = document.createElement(ELEMENT_NAME) as SightingEditorElement
    element.setAttribute("src", "https://example.org/missing.json")
    document.body.appendChild(element)
    await element.ready
    await waitFor(() => !loadError(element).hidden && loadError(element).textContent !== "")
    expect(loadError(element).textContent).toContain("404")

    const fileInput = element.shadowRoot!.getElementById("import-file") as HTMLInputElement
    setFile(fileInput, JSON.stringify(element.sightingData))
    await waitFor(() => loadError(element).hidden)
  })

  it("loads a sighting fetched from the URL field", async () => {
    const element = await mount()
    const json = { version: 5, observer: { id: "wilcox" }, timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(json) }))
    const urlInput = element.shadowRoot!.getElementById("import-url") as HTMLInputElement
    urlInput.value = "https://example.org/sighting.json"
    const loadButton = element.shadowRoot!.getElementById("import-url-button") as HTMLButtonElement
    loadButton.click()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(element.sightingData.observer).toEqual({ id: "wilcox" })
  })

  it("shows in the URL field the recording a src attribute opened, as a full address", async () => {
    // The site's ?sighting= link sets src; the field is where a reader looks for which file is open.
    const json = { version: 5, observer: { id: "zamora" }, timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(json) }))
    const element = await mount()
    element.setAttribute("src", "/demo-data/observer-socorro.json")
    const urlInput = element.shadowRoot!.getElementById("import-url") as HTMLInputElement
    await waitFor(() => urlInput.value !== "")
    expect(urlInput.value).toBe(new URL("/demo-data/observer-socorro.json", location.href).href)
    expect(element.sightingData.observer).toEqual({ id: "zamora" })
  })

  it("empties the URL field once a file from disk replaces the recording it named", async () => {
    const json = { version: 5, observer: { id: "zamora" }, timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(json) }))
    const element = await mount()
    element.setAttribute("src", "https://example.org/sighting.json")
    const urlInput = element.shadowRoot!.getElementById("import-url") as HTMLInputElement
    await waitFor(() => urlInput.value !== "")
    setFile(element.shadowRoot!.getElementById("import-file") as HTMLInputElement,
      JSON.stringify({ version: 5, observer: { id: "chiles" }, timeline: { keyframes: [] } }))
    await waitFor(() => urlInput.value === "")
    expect(element.sightingData.observer).toEqual({ id: "chiles" })
  })

  it("does nothing when the URL field is empty", async () => {
    const element = await mount()
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const loadButton = element.shadowRoot!.getElementById("import-url-button") as HTMLButtonElement
    loadButton.click()

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("says what a failed fetch answered (non-ok response)", async () => {
    const element = await mount()
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }))
    const urlInput = element.shadowRoot!.getElementById("import-url") as HTMLInputElement
    urlInput.value = "https://example.org/missing.json"
    const loadButton = element.shadowRoot!.getElementById("import-url-button") as HTMLButtonElement
    loadButton.click()
    await waitFor(() => !loadError(element).hidden)

    expect(loadError(element).textContent).toContain("404")
  })
})

describe("SightingEditorElement sound keyframes over time", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function seekNestedUfoTo(element: SightingEditorElement, t: number): void {
    const seekInput = nestedUfo(element)!.shadowRoot!.getElementById("seek") as HTMLInputElement
    seekInput.value = String(t)
    seekInput.dispatchEvent(new Event("input"))
  }

  it("offers every SoundKind, built from the model rather than from markup", async () => {
    const element = await mount()
    const options = [...(element.shadowRoot!.getElementById("soundKind") as HTMLSelectElement).options]
    expect(options.map(option => option.value)).toEqual(SOUND_KINDS)
    expect(options.every(option => option.textContent !== "")).toBe(true)
  })

  // The case this whole feature was asked for: an object silent on the ground, heard only once it
  // takes off — which is exactly two keyframes at two instants, not one sound for the sighting.
  it("records a sound keyframe at the scrubbed-to instant, not always at t=0", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 10 }
    const shadow = element.shadowRoot!
    setInput(shadow, "soundKind", "none")
    seekNestedUfoTo(element, 4000)
    setInput(shadow, "soundKind", "hum")
    setInput(shadow, "soundVolume", "0.8")

    const keyframes = element.sightingData.soundTrack?.keyframes ?? []
    expect(keyframes.map(keyframe => keyframe.t)).toEqual([0, 4000])
    expect(keyframes[0].sound.kind).toBe("none")
    expect(keyframes[1].sound).toMatchObject({ kind: "hum", volume: 0.8 })
  })

  it("resyncs the sound fields to whatever the track says at the scrubbed-to instant", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      durationSeconds: 10,
      timeline: { keyframes: [] },
      soundTrack: {
        keyframes: [
          { t: 0, sound: { kind: "none", volume: 0, pitchHz: 100 } },
          { t: 4000, sound: { kind: "whistle", volume: 1, pitchHz: 900 } }
        ]
      }
    }
    const shadow = element.shadowRoot!
    seekNestedUfoTo(element, 4000)
    expect((shadow.getElementById("soundKind") as HTMLSelectElement).value).toBe("whistle")
    expect((shadow.getElementById("soundVolume") as HTMLInputElement).value).toBe("1")
    expect((shadow.getElementById("soundPitch") as HTMLInputElement).value).toBe("900")
    expect(shadow.getElementById("sound-pitch-value")!.textContent).toBe("900 Hz")
  })

  it("lays no title over its scene, where it covered what is pointed at and selected", async () => {
    const element = await mount()
    element.sightingData = { version: 5, durationSeconds: 10, observer: { id: "w", title: "A witness" }, timeline: { keyframes: [] } }
    const title = nestedUfo(element)!.shadowRoot!.getElementById("player-title")!
    expect(title.textContent).toBe("A witness")
    expect(title.hidden).toBe(true)
    // Nor the © of the credits: each source is credited where its data is set.
    const scene = element.shadowRoot!.querySelector("rr0-scene")!
    expect((scene.shadowRoot!.getElementById("credits-button") as HTMLButtonElement).hidden).toBe(true)
  })

  it("mutes and sets the volume from its own playback row, the player's button being hidden with its controls", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const mute = shadow.getElementById("editor-mute") as HTMLButtonElement
    const volume = shadow.getElementById("editor-volume") as HTMLInputElement
    element.sightingData = { version: 5, durationSeconds: 10, timeline: { keyframes: [] } }
    // Nothing to hear: a muted speaker that cannot be pressed, and no volume.
    expect([mute.disabled, volume.hidden]).toEqual([true, true])
    element.sightingData = {
      version: 5, durationSeconds: 10, timeline: { keyframes: [] },
      soundTrack: { keyframes: [{ t: 0, sound: { kind: "hum", volume: 1, pitchHz: 100 } }] }
    }
    const ufo = nestedUfo(element) as unknown as { muted: boolean, volume: number }
    expect([mute.disabled, volume.hidden]).toEqual([false, false])
    mute.click()
    expect(ufo.muted).toBe(true)
    expect(mute.getAttribute("aria-pressed")).toBe("true")
    mute.click()
    volume.value = "0.4"
    volume.dispatchEvent(new Event("input"))
    expect(ufo.volume).toBe(0.4)
    expect(mute.getAttribute("aria-pressed")).toBe("false")
  })

  it("disables the fields a silent sighting has no use for, and the pitch a real recording carries itself", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 10 }
    const shadow = element.shadowRoot!
    setInput(shadow, "soundKind", "none")
    expect((shadow.getElementById("soundVolume") as HTMLInputElement).disabled).toBe(true)
    expect((shadow.getElementById("soundPitch") as HTMLInputElement).disabled).toBe(true)

    setInput(shadow, "soundKind", "hum")
    expect((shadow.getElementById("soundVolume") as HTMLInputElement).disabled).toBe(false)
    expect((shadow.getElementById("soundPitch") as HTMLInputElement).disabled).toBe(false)

    setInput(shadow, "soundSrc", "https://example.org/hum.ogg")
    expect((shadow.getElementById("soundPitch") as HTMLInputElement).disabled).toBe(true)
    expect(element.sightingData.soundTrack?.keyframes[0].sound.src).toBe("https://example.org/hum.ogg")
  })

  it("treats a blank recording URL as no recording at all", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 10 }
    const shadow = element.shadowRoot!
    setInput(shadow, "soundKind", "hum")
    setInput(shadow, "soundSrc", "   ")
    expect(element.sightingData.soundTrack?.keyframes[0].sound.src).toBeUndefined()
  })
})

describe("SightingEditorElement canvas mode", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function withPicture() {
    return {
      version: 5 as const,
      timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 300, y: 160, width: 40, height: 40 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 44.98, lng: 2.92, elevationM: 0, headingDeg: 288, pitchDeg: 2, fovDeg: 60 } }] },
      references: [{ id: "vue", kind: "photo" as const, src: "https://example.org/vue.jpg", opacity: 0.5, registration: { headingDeg: 275, pitchDeg: -1, fovDeg: 27 } }]
    }
  }

  /** Where each canvas point looks, for the observer of withPicture: facing 288° with 60° of height
   * in 16:9. The scene double answers one fixed direction otherwise, and the picture, at 275°, is
   * then never under the pointer. */
  function lookingAsTheObserver(element: SightingEditorElement): void {
    const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as { directionAt: (x: number, y: number) => Vector3 }
    scene.directionAt = (ndcX: number, ndcY: number) => {
      const az = ((288 + ndcX * 53) * Math.PI) / 180, alt = ((2 + ndcY * 30) * Math.PI) / 180
      return new Vector3(Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az))
    }
  }

  function open(element: SightingEditorElement, groupId: string): void {
    const tab = [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")].find(candidate => candidate.getAttribute("aria-controls") === groupId)!
    if (tab.getAttribute("aria-expanded") !== "true") tab.click()
  }

  function drag(element: SightingEditorElement, from: { x: number; y: number }, to: { x: number; y: number }): void {
    const canvas = nestedUfo(element).shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: from.x, clientY: from.y }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: to.x, clientY: to.y }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: to.x, clientY: to.y }))
  }

  /** What lines a picture up is loaded when the Pictures group opens on one (see SightingEditorElement.loadPictureRegistration). */
  async function linedUp(element: SightingEditorElement): Promise<void> {
    // Wait for the lazy module itself, rather than a one-second polling deadline on shared CI runners.
    await vi.dynamicImportSettled()
    expect((element as unknown as { pictureRegistration?: unknown }).pictureRegistration).toBeDefined()
  }

  it("hands the canvas to the picture while the Pictures group is open, and to the shapes while Phenomenon is", async () => {
    const element = await mount()
    element.sightingData = withPicture()
    lookingAsTheObserver(element)
    const headingOf = () => element.sightingData.references![0]!.registration.headingDeg
    const shapeX = () => element.sightingData.timeline.keyframes[0]!.shapes[0]!.shape.bounds.x
    // Phenomenon is open on load: a drag on the shape's body moves it and leaves the picture alone.
    open(element, "group-shape")
    drag(element, { x: 320, y: 180 }, { x: 340, y: 180 })
    expect(shapeX()).toBeCloseTo(320, 6)
    expect(headingOf()).toBe(275)
    // Pictures open: the same drag turns the picture and leaves the shape alone.
    open(element, "group-reference")
    await linedUp(element)
    drag(element, { x: 320, y: 180 }, { x: 340, y: 180 })
    expect(headingOf()).toBeGreaterThan(275)
    expect(shapeX()).toBeCloseTo(320, 6)
    // Any other group: the shape is not moved from here either — a click on it goes to its panel.
    open(element, "group-decor")
    const before = shapeX()
    drag(element, { x: 320, y: 180 }, { x: 360, y: 180 })
    expect(shapeX()).toBe(before)
    expect(element.shadowRoot!.getElementById("group-shape")!.hidden).toBe(false)
  })

  it("looks for ghosts in the selected picture in English, the template's own language, whose messages are never applied", async () => {
    const { GhostSearchView } = await import("../../src/component/GhostSearchView.js")
    const search = vi.spyOn(GhostSearchView.prototype, "search").mockResolvedValue(undefined)
    try {
      const element = await mount()
      element.sightingData = withPicture()
      open(element, "group-reference")
      element.shadowRoot!.getElementById("reference-find-ghosts")!.click()
      await vi.waitFor(() => expect(search).toHaveBeenCalledWith("https://example.org/vue.jpg"))
    } finally {
      search.mockRestore()
    }
  })

  it("hides the ghosts found from the scene, and shows them again, with a toggle that is there only once some were found", async () => {
    const { GhostSearchView } = await import("../../src/component/GhostSearchView.js")
    const found = { width: 100, height: 80, lights: [], spots: [], confidence: "low" as const, centre: { x: 50, y: 40 }, scale: -1,
      pairs: [{ ghost: { x: 30, y: 20, peak: 200, contrast: 100, background: 20, radius: 2, color: [200, 200, 200] as [number, number, number] },
        light: { x: 70, y: 60, peak: 255, contrast: 200, background: 20, radius: 3, color: [255, 255, 255] as [number, number, number] }, residualPx: 0 }] }
    const search = vi.spyOn(GhostSearchView.prototype, "search").mockResolvedValue(found)
    try {
      const element = await mount()
      element.sightingData = withPicture()
      open(element, "group-reference")
      const toggle = element.shadowRoot!.getElementById("reference-ghosts-shown") as HTMLButtonElement
      expect(toggle.hidden).toBe(true)
      element.shadowRoot!.getElementById("reference-find-ghosts")!.click()
      await vi.waitFor(() => expect(toggle.hidden).toBe(false))
      expect(toggle.textContent).toBe("Hide ghosts")
      expect(toggle.getAttribute("aria-pressed")).toBe("true")
      toggle.click()
      expect(toggle.textContent).toBe("Show ghosts")
      expect(toggle.getAttribute("aria-pressed")).toBe("false")
      toggle.click()
      expect(toggle.textContent).toBe("Hide ghosts")
    } finally {
      search.mockRestore()
    }
  })

  it("keeps a reading's lanterns in the scene while the shapes are edited, without its bodies", async () => {
    const element = await mount()
    const lanterns = [{ id: "l", site: { eastM: 0, northM: 1500 }, group: { count: 3, fromT: 0, untilT: 10000 } }]
    // The lanterns' code is loaded the first time a reading has some (see InterpretationKind.compute): here, before.
    await InterpretationKinds.load({ bodies: [], lanterns } as never, InterpretationRegistry.kinds())
    element.sightingData = { ...withPicture(), interpretation: { bodies: [{ id: "b", model: { id: "sphere" }, track: [] }], lanterns } }
    open(element, "group-shape")
    // What the scene holds is computed: the lanterns as bodies of their own, and none of the reading's.
    const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as { interpretation?: { bodies: { id: string }[] } }
    const ids = scene.interpretation?.bodies.map(body => body.id) ?? []
    expect(ids).toContain("l-lantern-1")
    expect(ids).not.toContain("b")
  })

  it("turns the observer, not the picture, when the drag starts outside the picture", async () => {
    const element = await mount()
    element.sightingData = withPicture()
    lookingAsTheObserver(element)
    open(element, "group-reference")
    await linedUp(element)
    const pictureHeading = () => element.sightingData.references![0]!.registration.headingDeg
    const observerHeading = () => element.sightingData.observerTrack!.keyframes[0]!.pose.headingDeg
    // The observer faces 288° with 60° of height; the picture, 27° high at 275°, ends well before
    // the right edge of the frame, which is sky and ground only.
    drag(element, { x: 610, y: 180 }, { x: 630, y: 180 })
    expect(pictureHeading()).toBe(275)
    expect(observerHeading()).not.toBe(288)
    // On the picture itself, the same gesture still turns the picture.
    drag(element, { x: 280, y: 180 }, { x: 300, y: 180 })
    expect(pictureHeading()).not.toBe(275)
  })
})

describe("SightingEditorElement toolbar groups", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function tabs(element: SightingEditorElement): HTMLButtonElement[] {
    return [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")]
  }

  function openPanelIds(element: SightingEditorElement): string[] {
    return [...element.shadowRoot!.querySelectorAll<HTMLElement>(".group-panel")].filter(panel => !panel.hidden).map(panel => panel.id)
  }

  it("renders one handle per group on a single strip, each pointing at its own panel", async () => {
    const element = await mount()
    expect(tabs(element).map(tab => tab.querySelector("span")!.id)).toEqual([
      "label-observation-group",
      "label-observer-group",
      "label-temporal-group",
      "label-decor-group",
      "label-weather-group",
      "label-shape-group",
      "label-sound-group",
      "label-reference-group",
      "label-file-group"
    ])
    for (const tab of tabs(element)) {
      expect(element.shadowRoot!.getElementById(tab.getAttribute("aria-controls")!)).not.toBeNull()
    }
  })

  describe("the File group", () => {
    const fileTab = (element: SightingEditorElement) => tabs(element).find(tab => tab.getAttribute("aria-controls") === "group-file")!
    const cmEditor = (element: SightingEditorElement) => element.shadowRoot!.querySelector<HTMLElement>("#file-editor .cm-editor")
    // Nothing while the text is made again for another recording given (see resetHistory).
    const text = (element: SightingEditorElement) => { const dom = cmEditor(element); return dom ? EditorView.findFromDOM(dom)!.state.doc.toString() : "" }

    it("holds the controls that bring a recording in and take it out", async () => {
      const element = await mount()
      const panel = element.shadowRoot!.getElementById("group-file")!
      for (const id of ["import-file", "import-url", "import-url-button", "export"]) {
        expect(panel.querySelector(`#${id}`), id).not.toBeNull()
      }
    })

    it("loads its text editor only when it is first opened", async () => {
      const element = await mount()
      expect(cmEditor(element)).toBeNull()
      fileTab(element).click()
      await waitFor(() => cmEditor(element) !== null)
      expect(JSON.parse(text(element)).version).toBe(element.sightingData.version)
    })

    it("follows the form: a change made elsewhere reaches the text", async () => {
      const element = await mount()
      fileTab(element).click()
      await waitFor(() => cmEditor(element) !== null)
      element.sightingData = { ...element.sightingData, tags: ["from-the-form"] }
      await waitFor(() => text(element).includes("from-the-form"))
    })

    it("forgets what was done to a recording when another is given: Undo does not give it back", async () => {
      const element = await mount()
      fileTab(element).click()
      await waitFor(() => cmEditor(element) !== null)
      const type = (tags: string[]) => {
        const view = EditorView.findFromDOM(cmEditor(element)!)!
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: JSON.stringify({ ...element.sightingData, tags }, null, 2) } })
      }
      const undo = element.historyControls.querySelector("button")!
      type(["first"])
      await waitFor(() => element.sightingData.tags?.[0] === "first" && !undo.disabled)
      element.sightingData = { ...element.sightingData, tags: ["another"] }
      await waitFor(() => text(element).includes("another"))
      expect(undo.disabled).toBe(true)
      type(["typed"])
      await waitFor(() => element.sightingData.tags?.[0] === "typed" && !undo.disabled)
      // As far back as Undo goes, it stops at the recording given: never the one before it.
      for (let step = 0; step < 5 && !undo.disabled; step++) {
        undo.click()
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      await waitFor(() => undo.disabled)
      expect(element.sightingData.tags).toEqual(["another"])
    })

    it("drives the form: a text that parses becomes the recording, and one that does not changes nothing", async () => {
      const element = await mount()
      fileTab(element).click()
      await waitFor(() => cmEditor(element) !== null)
      const view = EditorView.findFromDOM(cmEditor(element)!)!
      const replace = (insert: string) => view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert } })
      replace(JSON.stringify({ ...element.sightingData, tags: ["typed"] }, null, 2))
      await waitFor(() => element.sightingData.tags?.[0] === "typed")
      replace('{ "version": 1, ')
      await new Promise(resolve => setTimeout(resolve, 800))
      expect(element.sightingData.tags?.[0]).toBe("typed")
    })

    it("leaves the arrow keys and Delete to the text rather than to the shapes", async () => {
      const element = await mount()
      fileTab(element).click()
      await waitFor(() => cmEditor(element) !== null)
      const shapes = element.sightingData.timeline?.keyframes?.length
      cmEditor(element)!.querySelector(".cm-content")!.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Delete", bubbles: true, composed: true }))
      expect(element.sightingData.timeline?.keyframes?.length).toBe(shapes)
    })
  })

  it("opens shape on load and nothing else — the group whose every field changes what the canvas right below it draws", async () => {
    const element = await mount()
    expect(openPanelIds(element)).toEqual(["group-shape"])
  })

  // The whole point of the strip: eight panels open at once is the 1210px-tall form it replaced,
  // with the render pushed off the bottom and the impact of an edit invisible as it's made.
  it("opens one group at a time, and closes it again when its own handle is clicked", async () => {
    const element = await mount()
    const observerTab = tabs(element)[1]
    observerTab.click()
    expect(openPanelIds(element)).toEqual(["group-observer"])
    expect(observerTab.getAttribute("aria-expanded")).toBe("true")
    tabs(element)[4].click()
    expect(openPanelIds(element)).toEqual(["group-weather"])
    expect(observerTab.getAttribute("aria-expanded")).toBe("false")
    tabs(element)[4].click()
    expect(openPanelIds(element)).toEqual([])
  })

  // 575 characters of prose about that night's sky, left to flow, were most of this group's
  // height — and on a phone that alone put the render back off the screen.
  it("says the record and sky lines whole, as information, with nothing to unfold them", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const lines = [shadow.getElementById("weather-source")!, shadow.getElementById("sky-candidates")!]
    expect(lines.some(line => line.classList.contains("clamped"))).toBe(false)
    expect(shadow.getElementById("sky-details")).toBeNull()
  })

  it("gives decor its own group instead of a fieldset with the witness's position — the single largest thing this editor asks for", async () => {
    const element = await mount()
    const decorPanel = element.shadowRoot!.getElementById("group-decor")!
    expect(decorPanel.querySelector("#decor")).not.toBeNull()
    // What the kind of the selected object publishes (floors, windows…) is drawn into this host, once there is an object.
    expect(decorPanel.querySelector("#decor-parameters")).not.toBeNull()
    expect(element.shadowRoot!.getElementById("observer-principal")!.querySelector("#decorBase.eastM")).toBeNull()
    expect(element.shadowRoot!.getElementById("observer-principal")!.querySelector("#lat")).not.toBeNull()
  })

  // A witness who moves has no one place: where they were is said with them, there is no group of the place.
  it("says where this account's witness was in the Witness group, the night sky in the Sky group and what is heard around in the Environment group", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    expect(shadow.getElementById("group-location")).toBeNull()
    for (const id of ["placeSaid", "placeName", "lat", "elevation", "heading", "pitch", "events-section"]) {
      expect(shadow.getElementById("observer-principal")!.querySelector(`#${id}`), id).not.toBeNull()
    }
    expect(shadow.getElementById("group-weather")!.querySelector("#lightPollution")).not.toBeNull()
    expect(shadow.getElementById("group-decor")!.querySelector("#around-section")).not.toBeNull()
  })

  it("keeps the record button and sampling rate inside the shape group", async () => {
    const element = await mount()
    const shapePanel = element.shadowRoot!.getElementById("group-shape")!
    expect(shapePanel.querySelector("#record")).not.toBeNull()
    expect(shapePanel.querySelector("#samplingRate")).not.toBeNull()
  })
})

describe("SightingEditorElement parameter summary", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function chips(element: SightingEditorElement): HTMLButtonElement[] {
    return [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".param-chip")]
  }

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  it("sits in the Summary section, where what the recording states is read", async () => {
    const root = (await mount()).shadowRoot!
    expect(root.getElementById("group-observation")!.contains(root.getElementById("param-summary"))).toBe(true)
    // Folded by default: the form already says it field by field, and the room is the scene's.
    expect((root.getElementById("param-summary-fold") as HTMLDetailsElement).open).toBe(false)
  })

  it("states only what is set, so it reads as a statement rather than a second copy of the form", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "tags", "")
    expect(chips(element).some(chip => chip.dataset.field === "tags")).toBe(false)
    setInput(element.shadowRoot!, "tags", "landing")
    const chip = chips(element).find(c => c.dataset.field === "tags")!
    expect(chip.textContent).toContain("landing")
  })

  it("says what the field it points at says — same label, same value, same unit", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "elevation", "220")
    const chip = chips(element).find(c => c.dataset.field === "elevation")!
    expect(chip.textContent).toBe(`${element.shadowRoot!.getElementById("label-elevation")!.textContent} 220 m`)
  })

  // A label shared across groups says two different things under one word — the observer's own
  // height above the sea, and a building's. Containment is the answer: the building's chips are
  // inside one that says Environment, so neither Altitude needs a word of explanation.
  it("boxes a sub-element's chips inside a chip bearing its name", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "elevation", "220")
    element.shadowRoot!.getElementById("option-decor-building")!.dispatchEvent(new MouseEvent("click", { bubbles: true }))
    setInput(element.shadowRoot!, "decorBase.altitudeM", "12")

    const decorNest = chips(element).find(c => c.dataset.field === "decorBase.altitudeM")!.closest(".param-nest")!
    expect(decorNest.querySelector(".param-nest-label")!.textContent)
      .toBe(element.shadowRoot!.getElementById("label-decor-group")!.textContent)
    // The sighting's own altitude is in the location's box, not the decor's, and neither one wears a prefix any more.
    expect(chips(element).find(c => c.dataset.field === "elevation")!.closest(".param-nest")).not.toBe(decorNest)
    expect(chips(element).find(c => c.dataset.field === "elevation")!.textContent).not.toContain("·")
    expect(chips(element).find(c => c.dataset.field === "decorBase.altitudeM")!.textContent).not.toContain("·")
  })

  it("boxes what is said about the observer under the observer", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "observerTitle", "Lonnie Zamora")
    const nest = chips(element).find(c => c.dataset.field === "observerTitle")!.closest(".param-nest")!
    expect(nest.querySelector(".param-nest-label")!.textContent)
      .toBe(element.shadowRoot!.getElementById("label-observer-group")!.textContent)
  })

  it("boxes the chips of every group under a chip bearing the group's name", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "tags", "landing")
    setInput(element.shadowRoot!, "cloudCover", "0.4")
    setInput(element.shadowRoot!, "elevation", "220")
    for (const [field, group] of [["tags", "observation"], ["cloudCover", "weather"], ["elevation", "location"]]) {
      const nest = chips(element).find(c => c.dataset.field === field)!.closest<HTMLElement>(".param-nest")
      expect(nest?.dataset.group).toBe(group)
    }
  })

  // The summary is where a wrong value is noticed, so the click that says so should leave the
  // author able to type the right one.
  it("takes a click back to the field itself: opens its group and puts the caret in it", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "elevation", "220")
    chips(element).find(c => c.dataset.field === "elevation")!.click()
    expect([...element.shadowRoot!.querySelectorAll<HTMLElement>(".group-panel")].filter(p => !p.hidden).map(p => p.id)).toEqual(["group-observer"])
    expect(element.shadowRoot!.activeElement!.id).toBe("elevation")
  })

  // Who answered isn't what was seen — and the credit text a picker carries made chips several
  // lines long. The provenance itself is kept, as the mark on every value a record supplied.
  it("leaves the data-source pickers out of the summary entirely", async () => {
    const element = await mount()
    expect(chips(element).some(chip => chip.dataset.field?.endsWith("Source"))).toBe(false)
  })

  it("says a 0..1 slider the way it is read, not the way it is stored", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "cloudCover", "0.35")
    expect(chips(element).find(c => c.dataset.field === "cloudCover")!.textContent).toContain("35 %")
  })

  // A recording holds several shapes and the strip summarises the OBSERVATION, so an appearance
  // here could only be the selected one's — a fact about the editor rather than the sighting, and
  // one that changes under the reader as they click. The way to a shape's fields is the shape.
  it("says nothing about a shape's appearance, however it is set", async () => {
    const element = await mount()
    setInput(element.shadowRoot!, "transparency", "0.35")
    setInput(element.shadowRoot!, "shapeTitle", "Flame")
    const shapeFields = ["transparency", "shapeTitle", "color", "haloScale", "blur", "brightness"]
    expect(chips(element).filter(chip => shapeFields.includes(chip.dataset.field!))).toEqual([])
  })
})

describe("SightingEditorElement i18n", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("loads French labels when navigator.languages prefers fr, with no language picker", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR", "fr"])
    const element = await mount()
    const addShapeButton = element.shadowRoot!.getElementById("add-shape") as HTMLButtonElement
    // The dynamic import() of the fr messages module resolves over more than one tick under
    // Vitest's transform pipeline — poll rather than assume a single setTimeout(0) is enough.
    await waitFor(() => addShapeButton.title === "Ajouter une forme")

    expect(element.shadowRoot!.getElementById("label-color")!.textContent).toBe("Couleur")
    expect(element.shadowRoot!.getElementById("label-duration")!.textContent).toBe("Durée")
    // The two are deliberately different words now. "Enregistrer" belongs to the RECORD button, and
    // it used to be on the export one as well — in the editor of a recorder, where recording is a
    // thing one does, that was the same verb for two unrelated acts.
    expect(element.shadowRoot!.getElementById("export")!.textContent).toBe("Sauver")
    expect(element.shadowRoot!.getElementById("add-shape-oval")!.textContent).toBe("Ovale")
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    expect(durationInput.placeholder).toBe("durée de l'observation")
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement
    expect(recordButton.title).toBe("Enregistrer")
    const deleteShapeButton = element.shadowRoot!.getElementById("delete-shape") as HTMLButtonElement
    expect(deleteShapeButton.title).toBe("Supprimer la forme")

    spy.mockRestore()
  })

  /** An account written in both languages — read, and written back, in the interface's one. See
   * SightingEditorElement.loadLocaleMessages. */
  const bilingual = { fr: "Une lumière au-dessus du champ.", en: "A light over the field." }

  function withBilingualAccount(element: SightingEditorElement): void {
    element.sightingData = { ...element.sightingData, description: bilingual }
  }

  function typeDescription(element: SightingEditorElement, value: string): void {
    const input = element.shadowRoot!.getElementById("description") as HTMLTextAreaElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  it("reads and writes the recording's texts in French when navigator.languages prefers fr", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr", "en"])
    const element = await mount()
    await waitFor(() => (element.shadowRoot!.getElementById("add-shape") as HTMLButtonElement).title === "Ajouter une forme")
    withBilingualAccount(element)

    expect((element.shadowRoot!.getElementById("description") as HTMLTextAreaElement).value).toBe(bilingual.fr)
    typeDescription(element, "Une lumière orange.")
    expect(element.sightingData.description).toEqual({ ...bilingual, fr: "Une lumière orange." })
    spy.mockRestore()
  })

  it("takes the page's language when put in it after being created, for its labels and the recording's texts alike", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr", "en"])
    const section = document.createElement("section")
    section.lang = "en"
    document.body.appendChild(section)
    // Created before being put anywhere: the constructor sees no [lang] and only the browser's list.
    const element = document.createElement(ELEMENT_NAME) as SightingEditorElement
    element.weatherProvider = NO_RECORD_PROVIDER
    withBilingualAccount(element)
    section.appendChild(element)
    // Long enough for a French decision taken at construction to have landed, had it survived.
    await new Promise(resolve => setTimeout(resolve, 50))

    expect(element.shadowRoot!.getElementById("add-shape")!.title).toBe("Add shape")
    expect((element.shadowRoot!.getElementById("description") as HTMLTextAreaElement).value).toBe(bilingual.en)
    // And what the author types goes back under the language it was read in, the French untouched.
    typeDescription(element, "An orange light.")
    expect(element.sightingData.description).toEqual({ ...bilingual, en: "An orange light." })
    spy.mockRestore()
  })

  it("falls back to the English defaults when navigator.languages has no supported match", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-DE", "de"])
    const element = await mount()
    await new Promise(resolve => setTimeout(resolve, 20)) // no fr/en module load is triggered; just let any microtasks settle

    expect(element.shadowRoot!.getElementById("add-shape")!.title).toBe("Add shape")
    expect(element.shadowRoot!.getElementById("delete-shape")!.title).toBe("Delete shape")
    spy.mockRestore()
  })
})

describe("SightingEditorElement multi-select", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function nestedCanvas(element: SightingEditorElement): HTMLCanvasElement {
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return canvas
  }

  function clickAt(canvas: HTMLCanvasElement, x: number, y: number, options: { shiftKey?: boolean } = {}): void {
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: x, clientY: y, shiftKey: options.shiftKey ?? false }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: x, clientY: y }))
  }

  function dragFromTo(canvas: HTMLCanvasElement, from: { x: number; y: number }, to: { x: number; y: number }, options: { shiftKey?: boolean } = {}): void {
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: from.x, clientY: from.y, shiftKey: options.shiftKey ?? false }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: to.x, clientY: to.y }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: to.x, clientY: to.y }))
  }

  function rightClickAt(canvas: HTMLCanvasElement, x: number, y: number): void {
    canvas.dispatchEvent(new MouseEvent("contextmenu", { clientX: x, clientY: y, bubbles: true, cancelable: true, composed: true }))
  }

  function pressKey(element: SightingEditorElement, key: string, options: { shiftKey?: boolean } = {}): void {
    element.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey: options.shiftKey ?? false, bubbles: true }))
  }

  function selectedIdsOf(element: SightingEditorElement): string[] {
    const ufo = nestedUfo(element) as unknown as { selectedSourceIds: Set<string> }
    return [...ufo.selectedSourceIds].sort()
  }

  function twoShapesJson() {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } },
              { sourceId: "ufo-2", shape: { kind: "oval" as const, bounds: { x: 100, y: 100, width: 20, height: 20 }, color: "#ff0000", angle: 0, transparency: 0, haloScale: 0, selected: false } }
            ]
          }
        ]
      }
    }
  }

  function threeShapesJson() {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } },
              { sourceId: "ufo-2", shape: { kind: "oval" as const, bounds: { x: 100, y: 100, width: 20, height: 20 }, color: "#ff0000", angle: 0, transparency: 0, haloScale: 0, selected: false } },
              { sourceId: "ufo-3", shape: { kind: "oval" as const, bounds: { x: 200, y: 200, width: 20, height: 20 }, color: "#0000ff", angle: 0, transparency: 0, haloScale: 0, selected: false } }
            ]
          }
        ]
      }
    } // z-order: ufo-1 (back), ufo-2, ufo-3 (front)
  }

  it("shift-click adds a shape to the selection instead of replacing it", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.

    clickAt(canvas, 105, 105, { shiftKey: true }) // adds ufo-2

    expect(selectedIdsOf(element)).toEqual(["ufo-1", "ufo-2"])
  })

  it("shift-clicking an already-selected shape removes it from the selection", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true }) // both selected

    clickAt(canvas, 105, 105, { shiftKey: true }) // removes ufo-2 again

    expect(selectedIdsOf(element)).toEqual(["ufo-1"])
  })

  it("shift-clicking away the last remaining selected shape is a no-op — the selection never empties", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    clickAt(canvas, 10, 10) // only ufo-1 selected

    clickAt(canvas, 10, 10, { shiftKey: true })

    expect(selectedIdsOf(element)).toEqual(["ufo-1"])
  })

  it("plain click on a shape not already selected collapses the selection to just that shape", async () => {
    const element = await mount()
    element.sightingData = threeShapesJson()
    const canvas = nestedCanvas(element)
    clickAt(canvas, 10, 10)
    clickAt(canvas, 105, 105, { shiftKey: true }) // ufo-1 + ufo-2 selected

    clickAt(canvas, 205, 205) // plain click on ufo-3, not part of the current selection

    expect(selectedIdsOf(element)).toEqual(["ufo-3"])
  })

  it("dragging an already-selected multi-selection moves every member by the same delta", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true }) // both ufo-1 and ufo-2 selected

    dragFromTo(canvas, { x: 10, y: 10 }, { x: 30, y: 25 }) // dx=+20, dy=+15, starting inside ufo-1's body

    expect(selectedIdsOf(element)).toEqual(["ufo-1", "ufo-2"]) // selection survives the drag
    const shapes = element.sightingData.timeline.keyframes[0].shapes
    expect(shapes.find(s => s.sourceId === "ufo-1")!.shape.bounds).toMatchObject({ x: 20, y: 15 })
    expect(shapes.find(s => s.sourceId === "ufo-2")!.shape.bounds).toMatchObject({ x: 120, y: 115 })
  })

  it("shift-clicking a grouped shape selects/deselects the whole group at once", async () => {
    const element = await mount()
    element.sightingData = threeShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true })
    const groupButton = element.shadowRoot!.getElementById("context-group") as HTMLButtonElement
    rightClickAt(canvas, 105, 105) // re-open the menu for the current ufo-1+ufo-2 selection
    groupButton.click() // ufo-1 and ufo-2 are now a group

    clickAt(canvas, 205, 205) // plain click on the ungrouped ufo-3 first — selection is now just {ufo-3}
    clickAt(canvas, 105, 105, { shiftKey: true }) // shift-click one grouped member (ufo-2) — adds its whole group

    expect(selectedIdsOf(element)).toEqual(["ufo-1", "ufo-2", "ufo-3"]) // the whole group added on top of ufo-3

    clickAt(canvas, 105, 105, { shiftKey: true }) // shift-click it again — removes the whole group as one unit

    expect(selectedIdsOf(element)).toEqual(["ufo-3"]) // only ufo-3 (never part of the group) remains
  })

  it("clicking any single grouped shape re-selects the whole group", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true })
    const groupButton = element.shadowRoot!.getElementById("context-group") as HTMLButtonElement
    rightClickAt(canvas, 105, 105)
    groupButton.click()

    clickAt(canvas, 10, 10) // a click again on a member of the selected group deselects the whole group
    expect(selectedIdsOf(element)).toEqual([])
    clickAt(canvas, 10, 10) // plain click on just one member

    expect(selectedIdsOf(element)).toEqual(["ufo-1", "ufo-2"])
  })

  it("Group is disabled with fewer than 2 shapes selected, enabled with 2+", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    const groupButton = element.shadowRoot!.getElementById("context-group") as HTMLButtonElement

    rightClickAt(canvas, 10, 10) // selects only ufo-1
    expect(groupButton.disabled).toBe(true)
    expect(groupButton.title).toBe("Select at least two shapes to group them")

    clickAt(canvas, 105, 105, { shiftKey: true }) // add ufo-2 to the selection
    rightClickAt(canvas, 105, 105)
    expect(groupButton.disabled).toBe(false)
    expect(groupButton.title).toBe("")
  })

  it("Ungroup is disabled unless the current shape is actually grouped", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    const ungroupButton = element.shadowRoot!.getElementById("context-ungroup") as HTMLButtonElement

    rightClickAt(canvas, 10, 10)
    expect(ungroupButton.disabled).toBe(true)
    expect(ungroupButton.title).toBe("This shape isn't part of a group")

    clickAt(canvas, 105, 105, { shiftKey: true })
    const groupButton = element.shadowRoot!.getElementById("context-group") as HTMLButtonElement
    rightClickAt(canvas, 105, 105)
    groupButton.click()

    rightClickAt(canvas, 10, 10) // right-click a (now grouped) member
    expect(ungroupButton.disabled).toBe(false)
  })

  it("Ungroup dissolves the whole group — a later click on either shape selects only itself", async () => {
    const element = await mount()
    element.sightingData = threeShapesJson()
    const canvas = nestedCanvas(element)
    clickAt(canvas, 10, 10)
    clickAt(canvas, 105, 105, { shiftKey: true }) // ufo-1 + ufo-2
    const groupButton = element.shadowRoot!.getElementById("context-group") as HTMLButtonElement
    rightClickAt(canvas, 105, 105)
    groupButton.click()

    const ungroupButton = element.shadowRoot!.getElementById("context-ungroup") as HTMLButtonElement
    rightClickAt(canvas, 10, 10)
    ungroupButton.click()

    clickAt(canvas, 205, 205) // reset the selection away from the (now former) group first
    clickAt(canvas, 10, 10) // then click just ufo-1 again

    expect(selectedIdsOf(element)).toEqual(["ufo-1"])
  })

  it("Ungroup immediately collapses the selection to the anchor shape — a visible signal something happened", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true }) // ufo-1 + ufo-2
    const groupButton = element.shadowRoot!.getElementById("context-group") as HTMLButtonElement
    rightClickAt(canvas, 105, 105)
    groupButton.click()

    const ungroupButton = element.shadowRoot!.getElementById("context-ungroup") as HTMLButtonElement
    rightClickAt(canvas, 10, 10) // right-clicking a still-selected member doesn't collapse first
    expect(selectedIdsOf(element)).toEqual(["ufo-1", "ufo-2"]) // still both, right up to the click

    ungroupButton.click()

    expect(selectedIdsOf(element)).toEqual(["ufo-1"]) // collapsed with no extra click needed
  })

  it("bulk delete removes every selected shape, and may delete every shape", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true }) // both selected — deleting both empties the recording's shapes

    const deleteShapeButton = element.shadowRoot!.getElementById("delete-shape") as HTMLButtonElement
    expect(deleteShapeButton.disabled).toBe(false)

    element.sightingData = threeShapesJson()
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true }) // 2 of 3 selected — a real, allowed bulk delete

    deleteShapeButton.click()

    const sourceIds = element.sightingData.timeline.keyframes[0].shapes.map(s => s.sourceId)
    expect(sourceIds).toEqual(["ufo-3"])
  })

  it("bulk bring-to-front/send-to-back preserve the selected shapes' own relative order", async () => {
    const element = await mount()
    element.sightingData = threeShapesJson() // z-order: ufo-1, ufo-2, ufo-3
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 205, 205, { shiftKey: true }) // + ufo-3 (non-adjacent to ufo-1)
    const frontButton = element.shadowRoot!.getElementById("context-bring-to-front") as HTMLButtonElement
    rightClickAt(canvas, 10, 10)

    frontButton.click()

    // ufo-2 (unselected) stays where the selection left it; ufo-1/ufo-3 move to the front as a
    // block, preserving their own relative order (ufo-1 was behind ufo-3 before, stays behind it).
    expect(element.sightingData.timeline.order).toEqual(["ufo-2", "ufo-1", "ufo-3"])

    // Reset the selection cleanly first — bringSelectedToFront doesn't itself change
    // selectedSourceIds, and re-shift-clicking an already-selected ufo-3 would toggle it OFF
    // instead of re-adding it.
    clickAt(canvas, 105, 105) // plain click on the unselected ufo-2 first
    clickAt(canvas, 10, 10) // plain click on ufo-1 (not currently selected) -> selection = {ufo-1}
    clickAt(canvas, 205, 205, { shiftKey: true }) // + ufo-3 -> {ufo-1, ufo-3}
    const backButton = element.shadowRoot!.getElementById("context-send-to-back") as HTMLButtonElement
    rightClickAt(canvas, 10, 10)
    backButton.click()

    expect(element.sightingData.timeline.order).toEqual(["ufo-1", "ufo-3", "ufo-2"])
  })

  it("group-resize scales both members proportionally via a shared corner handle", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson() // ufo-1 (0,0,20,20), ufo-2 (100,100,20,20) -> group bbox (0,0,120,120)
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true })

    // "se" handle of the shared bbox is at (120,120); drag it out to (240,240) -> scale x2.
    dragFromTo(canvas, { x: 120, y: 120 }, { x: 240, y: 240 })

    const shapes = element.sightingData.timeline.keyframes[0].shapes
    expect(shapes.find(s => s.sourceId === "ufo-1")!.shape.bounds).toEqual({ x: 0, y: 0, width: 40, height: 40 })
    expect(shapes.find(s => s.sourceId === "ufo-2")!.shape.bounds).toEqual({ x: 200, y: 200, width: 40, height: 40 })
  })

  it("group-rotate revolves both members around the shared center and spins each shape's own angle", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson() // ufo-1 (0,0,20,20), ufo-2 (100,100,20,20) -> group bbox (0,0,120,120), center (60,60)
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true })

    // Rotate handle sits at (60,-24) (center.x, bbox.top - 24). Drag it to (144,60) — a quarter
    // turn (delta = +PI/2) — start and end are both 84px from the group's center (60,60).
    dragFromTo(canvas, { x: 60, y: -24 }, { x: 144, y: 60 })

    const shapes = element.sightingData.timeline.keyframes[0].shapes
    const ufo1 = shapes.find(s => s.sourceId === "ufo-1")!.shape
    const ufo2 = shapes.find(s => s.sourceId === "ufo-2")!.shape
    // ufo-1's center (10,10) was 50px left+up of the group center -> swings to 50px right+down.
    expect(ufo1.bounds.x).toBeCloseTo(100)
    expect(ufo1.bounds.y).toBeCloseTo(0)
    // ufo-2's center (110,110) was 50px right+down of the group center -> swings to 50px left+up.
    expect(ufo2.bounds.x).toBeCloseTo(0)
    expect(ufo2.bounds.y).toBeCloseTo(100)
    // Widths/heights untouched — a rotate revolves position and spins angle, it never scales.
    expect(ufo1.bounds.width).toBe(20)
    expect(ufo2.bounds.width).toBe(20)
    // Each member's own angle advances by the same delta.
    expect(ufo1.angle).toBeCloseTo(Math.PI / 2)
    expect(ufo2.angle).toBeCloseTo(Math.PI / 2)
  })

  it("arrow keys nudge every selected shape by the same delta", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson()
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true })

    pressKey(element, "ArrowRight")
    pressKey(element, "ArrowDown")

    const shapes = element.sightingData.timeline.keyframes[0].shapes
    expect(shapes.find(s => s.sourceId === "ufo-1")!.shape.bounds).toMatchObject({ x: 4, y: 4 })
    expect(shapes.find(s => s.sourceId === "ufo-2")!.shape.bounds).toMatchObject({ x: 104, y: 104 })
  })

  it("Shift+arrow resizes the group's shared bounding box, scaling every member", async () => {
    const element = await mount()
    element.sightingData = twoShapesJson() // group bbox (0,0,120,120)
    const canvas = nestedCanvas(element)
    // ufo-1 is selected on load: a click on it would deselect it.
    clickAt(canvas, 105, 105, { shiftKey: true })

    pressKey(element, "ArrowRight", { shiftKey: true }) // group bbox width 120 -> 124, symmetric about center

    const shapes = element.sightingData.timeline.keyframes[0].shapes
    // Both members scale by the same factor (124/120) and translate to match the new, still
    // center-anchored bbox — just confirm they both grew and stayed distinct, not exact pixels.
    expect(shapes.find(s => s.sourceId === "ufo-1")!.shape.bounds.width).toBeGreaterThan(20)
    expect(shapes.find(s => s.sourceId === "ufo-2")!.shape.bounds.width).toBeGreaterThan(20)
  })
})

describe("SightingEditorElement playback controls", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setDuration(element: SightingEditorElement, seconds: string): void {
    const durationInput = element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement
    durationInput.value = seconds
    durationInput.dispatchEvent(new Event("input"))
  }

  it("the external duration label uses real elapsed time, not the raw recording's own timeline-ms length", async () => {
    const element = await mount()
    // A 10-real-second raw recording (two keyframes 10000ms apart) with declared duration = the
    // same 10s, so playbackRate starts at 1 (raw timeline-ms == real-ms, the one case a naive
    // mm:ss-of-raw-value read would happen to get right by coincidence).
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 10_000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
    setDuration(element, "10")
    const timeEndLabel = element.shadowRoot!.getElementById("time-end") as HTMLElement
    expect(timeEndLabel.textContent).toBe("0:10")

    // Now declare a shorter real duration (5s) *without* touching the raw 10000ms recording —
    // playbackRate becomes 2x, so raw timeline-ms no longer equals real-ms. Before the fix, this
    // label read seekableDuration (pinned to the raw recording's own length, 10000) directly as
    // if it were real ms, staying stuck at "0:10" — reproducing the exact user report ("les
    // compteurs de temps affichés restent à 10").
    setDuration(element, "5")

    expect(timeEndLabel.textContent).toBe("0:05")
    // Also matches whatever UfoElement's own (hidden) internal label computed — proves this is
    // reading the real delegated value, not a coincidence of this test's specific numbers.
    const nested = nestedUfo(element) as unknown as { durationLabel: string }
    expect(timeEndLabel.textContent).toBe(nested.durationLabel)
  })

  it("the nested ufo's own overlay toolbar is hidden — this recorder drives an external one instead", async () => {
    const element = await mount()
    const nestedToolbar = nestedUfo(element).shadowRoot!.getElementById("toolbar") as HTMLElement
    expect(nestedToolbar.classList.contains("hidden")).toBe(true)
  })

  it("Play/Pause is disabled with no known duration, and enabled once one is set", async () => {
    const element = await mount()
    const playPauseButton = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    expect(playPauseButton.disabled).toBe(true)
    expect(playPauseButton.title).toBe("No sighting duration")

    setDuration(element, "5")

    expect(playPauseButton.disabled).toBe(false)
  })

  it("clicking Play/Pause toggles playback and its own icon/title", async () => {
    const element = await mount()
    setDuration(element, "5")
    const playPauseButton = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement

    playPauseButton.click()

    expect(playPauseButton.dataset.icon).toBe("⏸")
    expect(playPauseButton.title).toBe("Pause (K)")

    playPauseButton.click()

    expect(playPauseButton.dataset.icon).toBe("▶")
    expect(playPauseButton.title).toBe("Play (K)")
  })

  it("uses the editor's playback controls and keeps focus inside the scene for a second F", async () => {
    const editor = await mount()
    setDuration(editor, "10")
    const player = nestedUfo(editor).shadowRoot!
    const canvas = player.getElementById("canvas")!
    const fullscreen = vi.spyOn(player.getElementById("fullscreen")!, "click").mockImplementation(() => {})
    const play = editor.shadowRoot!.getElementById("play-pause")!
    const press = (target: Element, key: string, repeat = false) =>
      target.dispatchEvent(new KeyboardEvent("keydown", { key, repeat, bubbles: true, composed: true, cancelable: true }))
    play.focus()
    press(play, "F")
    expect(player.activeElement).toBe(canvas)
    press(canvas, "f", true)
    expect(fullscreen).toHaveBeenCalledTimes(1)
    press(canvas, "f")
    expect(fullscreen).toHaveBeenCalledTimes(2)
    press(canvas, " ")
    expect(play.dataset.icon).toBe("⏸")
    press(editor, "k")
    expect(play.dataset.icon).toBe("▶")
  })

  it("U affects the editor's picture and the enclosing scene together", async () => {
    const editor = await mount()
    const scene = editor.shadowRoot!.querySelector("rr0-scene")!.shadowRoot!.getElementById("stage")!
    const root = nestedUfo(editor).shadowRoot!
    const canvas = root.getElementById("canvas")!
    const press = () => canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "u", bubbles: true, composed: true }))
    canvas.focus()
    for (const hidden of [true, false]) {
      press()
      for (const layer of [scene, root.getElementById("stage")!]) expect(layer.classList.contains("controls-hidden")).toBe(hidden)
    }
  })

  it("leaves typing, selection and other forms alone, including nested text editors", async () => {
    const editor = await mount()
    setDuration(editor, "10")
    const fields = document.createElement("div")
    fields.innerHTML = '<input><textarea></textarea><select></select><div contenteditable="true"><span></span></div><div class="cm-editor"></div>'
    editor.shadowRoot!.appendChild(fields)
    const fullscreen = vi.spyOn(nestedUfo(editor).shadowRoot!.getElementById("fullscreen")!, "click").mockImplementation(() => {})
    for (const field of [...fields.querySelectorAll("*"), document.body]) {
      for (const key of ["f", "k", "m", "u", " "]) {
        const event = new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true })
        field.dispatchEvent(event)
        expect(event.defaultPrevented).toBe(false)
      }
    }
    expect(fullscreen).not.toHaveBeenCalled()
  })

  it("dragging the seek input moves the nested ufo's own currentTime", async () => {
    const element = await mount()
    setDuration(element, "10")
    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    expect(Number(seekInput.max)).toBe(10_000)

    seekInput.value = "4000"
    seekInput.dispatchEvent(new Event("input"))

    const ufo = nestedUfo(element) as unknown as { currentTime: number }
    expect(ufo.currentTime).toBe(4000)
  })

  it("seekTo takes seconds, as an interview's passage says them, and moves the seek bar with the player", async () => {
    const element = await mount()
    setDuration(element, "10")
    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    element.seekTo(4.5)
    expect((nestedUfo(element) as unknown as { currentTime: number }).currentTime).toBe(4500)
    expect(Number(seekInput.value)).toBe(4500)
  })

  it("resyncs (max/value) after an unrelated timeline change, via the existing timeupdate mechanism", async () => {
    const element = await mount()
    setDuration(element, "5")
    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    const addShapeButton = element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement

    addShapeButton.click() // an unrelated edit — should still refresh the playback row

    expect(Number(seekInput.max)).toBe(5000)
  })
})

describe("SightingEditorElement decor group", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("starts with no decor, showing only the Add row — the picker/delete button/property fields are hidden entirely, not just disabled", async () => {
    const element = await mount()
    expect(element.sightingData.decor).toEqual([])
    const shadow = element.shadowRoot!
    const rowHidden = (id: string) => {
      const el = shadow.getElementById(id) as HTMLElement
      return (el.closest("label") ?? el).hidden
    }
    expect((shadow.getElementById("delete-decor") as HTMLButtonElement).disabled).toBe(true)
    expect(rowHidden("decor")).toBe(true)
    expect(rowHidden("delete-decor")).toBe(true)
    // The properties are drawn once there is an object to have them: until then their hosts are empty and hidden.
    for (const host of ["decor-base", "decor-state", "decor-parameters"]) {
      expect((shadow.getElementById(host) as HTMLElement).hidden, host).toBe(true)
      expect((shadow.getElementById(host) as HTMLElement).children.length, host).toBe(0)
    }
    // The adding is the one thing that's never hidden — always reachable even with nothing to edit yet, after what says there is none.
    const add = shadow.getElementById("add-decor-building") as HTMLButtonElement
    expect(add.hidden).toBe(false)
    expect(add.closest(".element-list-row")!.querySelector<HTMLElement>(".element-list-empty")!.hidden).toBe(false)
    expect((shadow.getElementById("decor-item") as HTMLElement).hidden).toBe(true)
  })

  it("shows the picker/delete button/property fields again once a decor object exists", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const rowHidden = (id: string) => {
      const el = shadow.getElementById(id) as HTMLElement
      return (el.closest("label") ?? el).hidden
    }
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    expect(rowHidden("decor")).toBe(false)
    expect(rowHidden("delete-decor")).toBe(false)
    expect(rowHidden("decorBase.title")).toBe(false)
    expect(rowHidden("decorBase.eastM")).toBe(false)
  })

  it("shows what the built-in shape measures as a PLACEHOLDER, leaving the size unstated", async () => {
    // The distinction the whole field exists for: grey text saying "this is what you are looking
    // at" is not the same claim as a value saying "a observer measured this".
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-vehicle") as HTMLButtonElement).click()

    const length = shadow.getElementById("decorBase.sizeM.lengthM") as HTMLInputElement
    expect(length.value).toBe("")
    expect(Number(length.placeholder)).toBeCloseTo(4.35, 2)
    expect(element.sightingData.decor![0].sizeM).toBeUndefined()
  })

  it("states only the axis that was actually filled in, leaving the other two unmeasured", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-vehicle") as HTMLButtonElement).click()

    const length = shadow.getElementById("decorBase.sizeM.lengthM") as HTMLInputElement
    length.value = "5.44"
    length.dispatchEvent(new Event("input"))

    expect(element.sightingData.decor![0].sizeM).toEqual({ widthM: undefined, lengthM: 5.44, heightM: undefined })
  })

  it("drops the size entirely once every field is cleared again", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    const height = shadow.getElementById("decorBase.sizeM.heightM") as HTMLInputElement
    height.value = "3"
    height.dispatchEvent(new Event("input"))
    expect(element.sightingData.decor![0].sizeM).toEqual({ widthM: undefined, lengthM: undefined, heightM: 3 })

    height.value = ""
    height.dispatchEvent(new Event("input"))
    expect(element.sightingData.decor![0].sizeM).toBeUndefined()
  })

  it("chooses the model an object is drawn as through the generic form, and adopts the size of what it depicts when none is stated", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const entry = (id: string, lengthM?: number) => ({ id, kind: "vehicle", name: id, url: `https://example.test/${id}.glb`, credit: { title: id, license: "CC0 1.0" }, sizeM: lengthM ? { lengthM } : undefined })
    const entries = [entry("first"), entry("second", 5.4)]
    ;(element as unknown as { decorModelProvider: unknown }).decorModelProvider = {
      entries: () => Promise.resolve(entries), entry: (id: string) => Promise.resolve(entries.find(candidate => candidate.id === id))
    }
    ;(shadow.getElementById("option-decor-vehicle") as HTMLButtonElement).click()
    await new Promise(resolve => setTimeout(resolve, 20))
    const select = shadow.getElementById("decorBase.model.id") as HTMLSelectElement
    expect([...select.options].map(option => option.value)).toEqual(["", "first", "second"])
    expect(element.sightingData.decor![0].model).toEqual({ id: "first" })

    select.value = "second"
    select.dispatchEvent(new Event("input"))
    expect(element.sightingData.decor![0].model).toEqual({ id: "second" })
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(element.sightingData.decor![0].sizeM?.lengthM).toBe(5.4)

    select.value = ""
    select.dispatchEvent(new Event("input"))
    expect(element.sightingData.decor![0].model).toBeUndefined()
  })

  it("shows the model an object at an address is drawn as without offering it as a choice of the catalogue", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    element.sightingData = {
      ...element.sightingData,
      decor: [{ id: "d1", kind: "building", eastM: 0, northM: 10, model: { url: "https://example.test/shed.glb", credit: { title: "Shed", license: "CC0 1.0" } } }]
    }
    expect((shadow.getElementById("decorBase.model.id") as HTMLSelectElement).value).toBe("")
    expect(element.sightingData.decor![0].model?.url).toBe("https://example.test/shed.glb")
  })

  it("hides only 'other observer' from the generic Decor group's own kind dropdown", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    expect((shadow.getElementById("option-decor-building") as HTMLOptionElement).hidden).toBe(false)
    expect((shadow.getElementById("option-decor-observer") as HTMLOptionElement).hidden).toBe(true)
    expect((shadow.getElementById("option-decor-tree") as HTMLOptionElement).hidden).toBe(false)
  })

  it("adds a observer decor object from the Observer group's own button, not the generic dropdown", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("add-decor-observer") as HTMLButtonElement).click()

    const decor = element.sightingData.decor!
    expect(decor).toHaveLength(1)
    expect(decor[0].kind).toBe("observer")
  })

  it("lists the observers in the Observer group, this account's own first, and edits another there rather than among the decor", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const observerTab = [...shadow.querySelectorAll<HTMLButtonElement>(".group-tab")].find(tab => tab.getAttribute("aria-controls") === "group-observer")!
    observerTab.click()
    const pick = shadow.getElementById("observer-pick") as HTMLSelectElement
    expect([...pick.options].map(option => option.value)).toEqual(["principal"])
    expect((shadow.getElementById("delete-observer") as HTMLButtonElement).disabled).toBe(true)
    ;(shadow.getElementById("add-decor-observer") as HTMLButtonElement).click()
    const id = element.sightingData.decor![0].id
    expect(pick.value).toBe(id)
    expect((shadow.getElementById("observer-principal") as HTMLElement).hidden).toBe(true)
    expect(shadow.getElementById("observer-decor-host")!.contains(shadow.getElementById("decor-item"))).toBe(true)
    expect([...(shadow.getElementById("decor") as HTMLSelectElement).options].map(option => option.value)).not.toContain(id)
    pick.value = "principal"
    pick.dispatchEvent(new Event("change"))
    expect((shadow.getElementById("observer-principal") as HTMLElement).hidden).toBe(false)
    expect(shadow.getElementById("observer-decor-host")!.contains(shadow.getElementById("decor-item"))).toBe(false)
  })

  it("adds a building decor object (with its default floor count) when Building is picked in the Kind dropdown", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    let kind = "building"
    kind = "building"
    ;(shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click()

    const decor = element.sightingData.decor!
    expect(decor).toHaveLength(1)
    expect(decor[0].kind).toBe("building")
    expect(decor[0].floors).toBe(2)
  })

  it("adds a decor object of the picked kind, offset from previously added ones", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    let kind = "building"
    const addButton = { click: () => (shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click() }

    kind = "tree"
    addButton.click()
    kind = "streetlight"
    addButton.click()

    const decor = element.sightingData.decor!
    expect(decor).toHaveLength(2)
    expect(decor[0].kind).toBe("tree")
    expect(decor[1].kind).toBe("streetlight")
    expect(decor[1].eastM).not.toBe(decor[0].eastM) // staggered, not stacked on the same spot

    const decorSelect = shadow.getElementById("decor") as HTMLSelectElement
    expect(decorSelect.options[1].value).toBe(decor[1].id)
    expect((shadow.getElementById("decorBase.eastM") as HTMLInputElement).disabled).toBe(false)
  })

  it("fills the Name field with the same numbered label the dropdown shows, so an untouched decor object is never nameless", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    let kind = "building"
    const addButton = { click: () => (shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click() }
    kind = "streetlight"

    addButton.click()
    addButton.click()

    const decor = element.sightingData.decor!
    expect(decor.map(d => d.title)).toEqual(["Streetlight 1", "Streetlight 2"])
    const decorSelect = shadow.getElementById("decor") as HTMLSelectElement
    expect(decorSelect.options[1].textContent).toBe("Streetlight 2")
    const titleInput = shadow.getElementById("decorBase.title") as HTMLInputElement
    expect(titleInput.value).toBe("Streetlight 2") // the just-added, now-selected one
  })

  it("flags the Name field invalid when cleared, clears the flag once it's non-empty again", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    const titleInput = shadow.getElementById("decorBase.title") as HTMLInputElement
    expect(titleInput.classList.contains("invalid")).toBe(false)

    titleInput.value = ""
    titleInput.dispatchEvent(new Event("input"))
    expect(titleInput.classList.contains("invalid")).toBe(true)
    expect(titleInput.getAttribute("aria-invalid")).toBe("true")

    titleInput.value = "Renamed"
    titleInput.dispatchEvent(new Event("input"))
    expect(titleInput.classList.contains("invalid")).toBe(false)
    expect(titleInput.getAttribute("aria-invalid")).toBe("false")
  })

  it("writes East/North/Heading edits back onto the selected decor object", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()

    const eastInput = shadow.getElementById("decorBase.eastM") as HTMLInputElement
    const northInput = shadow.getElementById("decorBase.northM") as HTMLInputElement
    const headingInput = shadow.getElementById("decorBase.headingDeg") as HTMLInputElement

    eastInput.value = "12.5"
    eastInput.dispatchEvent(new Event("input"))
    northInput.value = "-4"
    northInput.dispatchEvent(new Event("input"))
    headingInput.value = "90"
    headingInput.dispatchEvent(new Event("input"))

    const [decor] = element.sightingData.decor!
    expect(decor).toMatchObject({ eastM: 12.5, northM: -4, headingDeg: 90 })
  })

  it("records the Lit checkbox as a keyframe at the current playhead, not a plain static field", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const durationInput = shadow.getElementById("durationSeconds") as HTMLInputElement
    durationInput.value = "10"
    durationInput.dispatchEvent(new Event("input"))
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    const litInput = shadow.getElementById("decorState.lit") as HTMLInputElement

    litInput.checked = true
    litInput.dispatchEvent(new Event("input"))

    const [decor] = element.sightingData.decor!
    expect(decor.litKeyframes).toEqual([{ t: 0, lit: true }])
  })

  it("resyncs the Lit checkbox from the resolved value as the playhead moves", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const durationInput = shadow.getElementById("durationSeconds") as HTMLInputElement
    durationInput.value = "10"
    durationInput.dispatchEvent(new Event("input"))
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    const litInput = shadow.getElementById("decorState.lit") as HTMLInputElement
    litInput.checked = true
    litInput.dispatchEvent(new Event("input"))

    const seekInput = shadow.getElementById("seek") as HTMLInputElement
    seekInput.value = "5000"
    seekInput.dispatchEvent(new Event("input"))
    litInput.checked = false
    litInput.dispatchEvent(new Event("input"))

    expect(litInput.checked).toBe(false)
    seekInput.value = "0"
    seekInput.dispatchEvent(new Event("input"))
    expect(litInput.checked).toBe(true)

    const [decor] = element.sightingData.decor!
    expect(decor.litKeyframes).toEqual([
      { t: 0, lit: true },
      { t: 5000, lit: false }
    ])
  })

  it("deletes the selected decor object and falls back to whichever one remains, or none", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const addButton = { click: () => (shadow.getElementById("option-decor-building") as HTMLButtonElement).click() }
    const deleteButton = shadow.getElementById("delete-decor") as HTMLButtonElement
    addButton.click()
    addButton.click()
    expect(element.sightingData.decor).toHaveLength(2)

    deleteButton.click()
    expect(element.sightingData.decor).toHaveLength(1)
    deleteButton.click()
    expect(element.sightingData.decor).toEqual([])
    expect(deleteButton.disabled).toBe(true)
  })

  it("round-trips decor through the sightingData setter/getter", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: { keyframes: [] },
      decor: [{ id: "decor-1", kind: "streetlight", eastM: 5, northM: -8, lit: true, title: "Lamp" }]
    }
    expect(element.sightingData.decor).toEqual([{ id: "decor-1", kind: "streetlight", eastM: 5, northM: -8, lit: true, title: "Lamp" }])
  })

  it("names a decor object via the Name field, updating both the data and the dropdown label", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()

    const titleInput = shadow.getElementById("decorBase.title") as HTMLInputElement
    titleInput.value = "Streetlight on Elm St"
    titleInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.decor![0].title).toBe("Streetlight on Elm St")
    const decorSelect = shadow.getElementById("decor") as HTMLSelectElement
    expect(decorSelect.options[0].textContent).toBe("Streetlight on Elm St")
  })

  it("round-trips a observer's own sightingUrl via the generic properties form", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("add-decor-observer") as HTMLButtonElement).click()

    const urlInput = shadow.getElementById("decorParam.sightingUrl") as HTMLInputElement
    urlInput.value = "https://example.org/observer-2/sighting.json"
    urlInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.decor![0].sightingUrl).toBe("https://example.org/observer-2/sighting.json")
  })

  it("gives a freshly created vehicle real windows on every side by default (50%, or FIXED_WINDOW_MIN_OPACITY_PERCENT on a fixed side) instead of starting as a windowless box, and a building none of its own", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    let kind = "building"
    kind = "building"
    ;(shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click()
    // A building's windows are its facade's (see DecorFacade.windows): nothing to state for one just added.
    expect(element.sightingData.decor![0].windows).toBeUndefined()

    kind = "vehicle"
    ;(shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click()
    expect(element.sightingData.decor![1].windows).toEqual({
      front: 90,
      behind: 90,
      "front-left": 50,
      "front-right": 50,
      "behind-left": 50,
      "behind-right": 50
    })
  })

  it("sets a window through the menu opened on it, written where it is into the building's facade, and takes it away once it states nothing again", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    const editor = element as unknown as { toggleWindow(window: object): void, showDecorContextMenu(x: number, y: number, decor: object, window?: object): void }
    // No Window part in the form: a window is set from its own menu.
    expect(shadow.getElementById("decorParam.window.face")).toBeNull()
    const menuOn = (place: object) => {
      const decor = element.sightingData.decor![0]
      editor.toggleWindow({ decorId: decor.id, place })
      editor.showDecorContextMenu(10, 10, decor, place)
    }
    const items = shadow.getElementById("context-window-items")!
    const choose = (label: string, choice: string) => {
      const trigger = [...items.querySelectorAll(".submenu-trigger")].find(candidate => candidate.querySelector(".submenu-label")!.textContent === label)!
      const radio = [...trigger.querySelectorAll("label")].find(row => row.textContent === choice)!.querySelector("input")!
      radio.checked = true
      radio.dispatchEvent(new Event("change"))
    }
    const place = { face: "left", floor: 1, bay: 2 }
    menuOn(place)
    choose("Shutters", "Closed")
    choose("Lamp inside", "On")
    expect(element.sightingData.decor![0].facade?.windows).toEqual([{ ...place, shutters: "closed", lit: true }])
    // Its submenus show it as it now is; a lamp kept dark has no brightness nor colour to choose.
    expect(items.querySelectorAll(".submenu-trigger")).toHaveLength(5)
    choose("Lamp inside", "Off")
    expect(items.querySelectorAll(".submenu-trigger")).toHaveLength(3)

    // Another window, the first stays as it was set.
    menuOn({ face: "left", floor: 1, bay: 1 })
    const open = items.querySelector<HTMLInputElement>("label > input[type=checkbox]")!
    expect(open.checked).toBe(false)
    open.checked = true
    open.dispatchEvent(new Event("change"))
    expect(element.sightingData.decor![0].facade?.windows).toHaveLength(2)

    items.querySelector<HTMLInputElement>("label > input[type=checkbox]")!.click()
    menuOn(place)
    choose("Shutters", "Open")
    choose("Lamp inside", "As the hour has it")
    expect(element.sightingData.decor![0].facade).toBeUndefined()
  })

  it("clamps a fixed (non-openable) side's opacity up to FIXED_WINDOW_MIN_OPACITY_PERCENT even if a lower value is typed, but leaves an openable door window free down to 0", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    let kind = "building"
    kind = "vehicle"
    ;(shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click()

    expect((shadow.getElementById("decorParam.windows.front") as HTMLInputElement).min).toBe("90")
    expect((shadow.getElementById("decorParam.windows.behind") as HTMLInputElement).min).toBe("90")
    expect((shadow.getElementById("decorParam.windows.front-left") as HTMLInputElement).min).toBe("0")
    expect((shadow.getElementById("decorParam.windows.front-right") as HTMLInputElement).min).toBe("0")
    expect((shadow.getElementById("decorParam.windows.behind-left") as HTMLInputElement).min).toBe("0")
    expect((shadow.getElementById("decorParam.windows.behind-right") as HTMLInputElement).min).toBe("0")

    const frontInput = shadow.getElementById("decorParam.windows.front") as HTMLInputElement
    frontInput.value = "10"
    frontInput.dispatchEvent(new Event("input"))
    const frontLeftInput = shadow.getElementById("decorParam.windows.front-left") as HTMLInputElement
    frontLeftInput.value = "10"
    frontLeftInput.dispatchEvent(new Event("input"))

    expect(element.sightingData.decor![0].windows).toEqual({
      front: 90,
      behind: 90,
      "front-left": 10,
      "front-right": 50,
      "behind-left": 50,
      "behind-right": 50
    })
  })

  it("puts the witness at the window picked on a building through its menu, and takes them out of it the same way", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    // Where they stand is no field of its Interior: a window picked in the scene, then its menu.
    expect(shadow.getElementById("decorParam.observerSide")).toBeNull()
    // The seat of the state fieldset is a vehicle's: a building's is in its Interior.
    expect(shadow.getElementById("decorState.observerSide")!.closest("label")!.hidden).toBe(true)
    const editor = element as unknown as {
      toggleWindow(window: object): void
      showDecorContextMenu(x: number, y: number, decor: object, window?: object): void
    }
    const item = shadow.getElementById("context-window-witness") as HTMLButtonElement
    const building = () => element.sightingData.decor![0]
    const place = { face: "front", floor: 1, bay: 1 }
    // Anywhere on a building nobody observes from, no such item.
    editor.showDecorContextMenu(10, 10, building())
    expect(item.hidden).toBe(true)
    editor.toggleWindow({ decorId: building().id, place })
    editor.showDecorContextMenu(10, 10, building(), place)
    expect(item.hidden).toBe(false)
    item.click()
    expect(building()).toMatchObject({ observerSide: "front", occupiedFloor: 1, observerBay: 1 })
    expect((shadow.getElementById("decorParam.observerFacing") as HTMLElement).closest("label")!.hidden).toBe(false)
    // From anything else the menu is opened on (seen from their window, the scene is all outside), a way out of the building, named.
    ;(shadow.getElementById("option-decor-tree") as HTMLButtonElement).click()
    editor.showDecorContextMenu(10, 10, element.sightingData.decor![1])
    expect(item.hidden).toBe(false)
    expect(item.textContent).toBe(`Leave ${building().title}`)
    // From the room behind it too.
    editor.showDecorContextMenu(10, 10, building())
    expect(item.hidden).toBe(false)
    item.click()
    expect(building().observerSide).toBeUndefined()
    expect(building().occupiedFloor).toBeUndefined()
  })

  it("adds a lamp lit under the ceiling of the room of the window the witness stands at, in a lampshade, so that it lights that room", async () => {
    const element = await mount()
    const home = { id: "home", kind: "building", eastM: 0, northM: 0, headingDeg: 215, sizeM: { widthM: 12, lengthM: 10, heightM: 9 }, observerSide: "front",
      occupiedFloor: 1, observerBay: 2, lit: false, title: "Home" }
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: 5, decor: [home] } as never
    ;(element.shadowRoot!.getElementById("option-decor-lamp") as HTMLButtonElement).click()
    const lamp = element.sightingData.decor![1]
    expect(lamp).toMatchObject({ kind: "lamp", lit: true, lamp: { shade: true } })
    const room = DecorSystem.roomSizeOf(home as never, { face: "front", floor: 1, bay: 2 })!
    const altitudeM = lamp.track![0].altitudeM!
    // Floor 1 of three-metre floors, under its ceiling.
    expect(altitudeM).toBeGreaterThan(room.heightM)
    expect(altitudeM).toBeLessThan(2 * room.heightM)
    // Inside the building, a few metres from its middle, not out in the street.
    expect(Math.hypot(lamp.eastM, lamp.northM)).toBeLessThan(6)
  })

  it("names in the recording each object of the decor that came without a name, so that the name shown is one the file holds", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5, timeline: { keyframes: [] }, durationSeconds: 5,
      decor: [
        { id: "a", kind: "building", eastM: 0, northM: 10, headingDeg: 0, lit: false, title: "Building 2" },
        { id: "opposite", kind: "building", eastM: 5, northM: 10, headingDeg: 0, lit: false },
        { id: "t", kind: "tree", eastM: 9, northM: 10, headingDeg: 0, lit: false }
      ]
    } as never
    const titles = element.sightingData.decor!.map(object => object.title)
    expect(titles[0]).toBe("Building 2")
    expect(titles[1]).toMatch(/ 3$/)
    expect(titles[2]).toMatch(/ 1$/)
    const options = [...(element.shadowRoot!.getElementById("decor") as HTMLSelectElement).options].map(option => option.textContent)
    expect(options).toEqual(titles)
  })

  it("takes the witness out of the building they were in when they are put at a window of another: one witness, one place", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const editor = element as unknown as { toggleWindow(window: object): void, showDecorContextMenu(x: number, y: number, decor: object, window?: object): void }
    const putAt = (index: number, face: string) => {
      const decor = element.sightingData.decor![index]
      const place = { face, floor: 1, bay: 1 }
      editor.toggleWindow({ decorId: decor.id, place })
      editor.showDecorContextMenu(10, 10, decor, place)
      ;(shadow.getElementById("context-window-witness") as HTMLButtonElement).click()
    }
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    putAt(0, "front")
    ;(shadow.getElementById("option-decor-building") as HTMLButtonElement).click()
    putAt(1, "behind")
    const [first, second] = element.sightingData.decor!
    expect(first.observerSide).toBeUndefined()
    expect(first.occupiedFloor).toBeUndefined()
    expect(second.observerSide).toBe("behind")
  })

  it("never writes floors/occupiedFloor/observerSide onto a non-building/non-observer-holding kind, even if the shared inputs still display a leftover value from a previously selected building", async () => {
    // Regression test: editing an unrelated field (heading) on a freshly added vehicle right
    // after a building was selected used to silently write the building's own leftover `floors`
    // value onto the vehicle too, since decorFloorsInput/decorOccupiedFloorInput are single shared
    // elements reused across every decor object, and syncDecorFields fills them with a display
    // fallback (e.g. DEFAULT_BUILDING_FLOORS) even when the newly selected object has no such
    // field at all.
    const element = await mount()
    const shadow = element.shadowRoot!
    let kind = "building"
    kind = "building"
    ;(shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click()

    kind = "vehicle"
    ;(shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click()

    const decorSelect = shadow.getElementById("decor") as HTMLSelectElement
    const vehicle = element.sightingData.decor!.find(d => d.kind === "vehicle")!
    decorSelect.value = vehicle.id
    decorSelect.dispatchEvent(new Event("change"))

    const headingInput = shadow.getElementById("decorBase.headingDeg") as HTMLInputElement
    headingInput.value = "15"
    headingInput.dispatchEvent(new Event("input"))

    const updatedVehicle = element.sightingData.decor!.find(d => d.kind === "vehicle")!
    expect(updatedVehicle.floors).toBeUndefined()
    expect(updatedVehicle.occupiedFloor).toBeUndefined()
  })

  describe("the properties a kind publishes", () => {
    const added = async (kind: string) => {
      const element = await mount()
      const shadow = element.shadowRoot!
      ;(shadow.getElementById("decorKind") as HTMLSelectElement).value = kind
      ;(shadow.getElementById(`option-decor-${kind}`) as HTMLButtonElement).click()
      const field = (key: string) => shadow.getElementById(`decorParam.${key}`) as HTMLInputElement
      const type = (key: string, value: string) => {
        const input = field(key)
        input.value = value
        input.dispatchEvent(new Event("input", { bubbles: true }))
      }
      return { element, shadow, field, type }
    }

    it("draws the fields of a bridge, which the editor had no field for, and writes them where the renderer reads them", async () => {
      const { element, field, type } = await added("bridge")
      expect(field("bridge.railing.heightM")).not.toBeNull()
      expect(field("bridge.railing.heightM").placeholder).toBe("1.05")
      type("bridge.railing.heightM", "1.4")
      type("bridge.spanM", "30")
      expect(element.sightingData.decor![0].bridge).toEqual({ railing: { heightM: 1.4 }, spanM: 30 })
      type("bridge.railing.heightM", "")
      expect(element.sightingData.decor![0].bridge).toEqual({ spanM: 30 })
    })

    it("draws the poles of an overhead line as a choice, showing the default", async () => {
      const { element, shadow, field } = await added("wire")
      const poles = field("wire.poles") as unknown as HTMLSelectElement
      expect(poles.options[0].textContent).toBe("Both")
      poles.value = "none"
      poles.dispatchEvent(new Event("input", { bubbles: true }))
      expect(element.sightingData.decor![0].wire).toEqual({ poles: "none" })
      expect(shadow.getElementById("decor-parameters")!.hidden).toBe(false)
    })

    it("draws nothing for a kind that publishes nothing, and no longer for a tree what only a building has", async () => {
      const { shadow } = await added("tree")
      expect(shadow.getElementById("decor-parameters")!.hidden).toBe(true)
      expect(shadow.querySelector('[data-key="floors"]')).toBeNull()
    })

    it("an edit of the object elsewhere (its heading) does not undo a property typed here, nor the other way round", async () => {
      const { element, shadow, type } = await added("building")
      type("floors", "4")
      const heading = shadow.getElementById("decorBase.headingDeg") as HTMLInputElement
      heading.value = "40"
      heading.dispatchEvent(new Event("input"))
      type("roof.shape", "hip")
      const decor = element.sightingData.decor![0]
      expect([decor.floors, decor.headingDeg, decor.roof?.shape]).toEqual([4, 40, "hip"])
    })

    it("a model that publishes a costume colour gets that field and not the single colour, which only a built-in shape has", async () => {
      const { DecorParameterSets } = await import("../../src/engine/model/DecorParameterSets.js")
      const { DecorTraits } = await import("../../src/engine/model/DecorTraits.js")
      const published = { parameters: [{ type: "colour" as const, key: "costumeColor", label: "Costume colour" }], bindings: { costumeColor: { materials: ["suit"] } } }
      const being = { kind: "entity" as const, model: { id: "makehuman-woman" } }
      expect(DecorTraits.of(being, published).color).toBe(false)
      expect(DecorParameterSets.of(being, published)?.parameters.map(spec => spec.key)).toEqual(["modelParameters.costumeColor"])
      expect(DecorTraits.of({ kind: "building" }).color).toBe(true)
    })

    it("a catalogue model's own parameters would be drawn the same way: the set takes them from the model", async () => {
      const { DecorParameterSets } = await import("../../src/engine/model/DecorParameterSets.js")
      const set = DecorParameterSets.of({ kind: "vehicle", model: { id: "catalogue-car" } }, {
        parameters: [{ type: "number", key: "doorsOpenDeg", label: "Doors", min: 0, max: 90, step: 1, unit: "°" }]
      })
      // What every vehicle has (its engine) and what this model adds to it.
      expect(set?.parameters.map(spec => spec.key)).toEqual(["engine.kind", "engine.noise", "modelParameters.doorsOpenDeg"])
    })
  })
})

describe("SightingEditorElement decor context menu", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function rightClickCanvas(element: SightingEditorElement): void {
    const canvas = nestedUfo(element).shadowRoot!.querySelector("canvas")!
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 }) as DOMRect
    canvas.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, composed: true, clientX: 400, clientY: 300 }))
  }

  it("opens the decor menu (not the shape one) when the 3D pick hits a observer", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: { keyframes: [] },
      decor: [{ id: "decor-1", kind: "observer", eastM: 0, northM: 10, sightingUrl: "https://example.org/w.json" }]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-1"

    rightClickCanvas(element)

    expect((element.shadowRoot!.getElementById("decor-context-menu") as HTMLElement).hidden).toBe(false)
    expect((element.shadowRoot!.getElementById("context-menu") as HTMLElement).hidden).toBe(true)
    const viewButton = element.shadowRoot!.getElementById("context-view-account") as HTMLButtonElement
    expect(viewButton.disabled).toBe(false)
  })

  it("disables 'view account' (with an explanatory title) for a observer with no sightingUrl", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: { keyframes: [] },
      decor: [{ id: "decor-1", kind: "observer", eastM: 0, northM: 10 }]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-1"

    rightClickCanvas(element)

    const viewButton = element.shadowRoot!.getElementById("context-view-account") as HTMLButtonElement
    expect(viewButton.disabled).toBe(true)
    expect(viewButton.title).not.toBe("")
  })

  it("opens the decor menu for a non-observer decor kind too, but disables 'view account'", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: { keyframes: [] },
      decor: [{ id: "decor-1", kind: "tree", eastM: 0, northM: 10 }]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-1"

    rightClickCanvas(element)

    expect((element.shadowRoot!.getElementById("decor-context-menu") as HTMLElement).hidden).toBe(false)
    const viewButton = element.shadowRoot!.getElementById("context-view-account") as HTMLButtonElement
    expect(viewButton.disabled).toBe(true)
  })

  it("Masks flyout lists every shape as a checkbox, checked per DecorObject.occludesSourceIds", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } },
              { sourceId: "ufo-2", shape: { kind: "oval", bounds: { x: 20, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }
            ]
          }
        ]
      },
      decor: [{ id: "decor-1", kind: "tree", eastM: 0, northM: 10, occludesSourceIds: ["ufo-2"] }]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-1"

    rightClickCanvas(element)

    const checkboxes = [...element.shadowRoot!.getElementById("context-masks-submenu")!.querySelectorAll("input[type=checkbox]")] as HTMLInputElement[]
    expect(checkboxes.map(c => c.checked)).toEqual([false, true])
  })

  it("toggling a Masks checkbox writes DecorObject.occludesSourceIds without closing the menu", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      },
      decor: [{ id: "decor-1", kind: "tree", eastM: 0, northM: 10 }]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-1"

    rightClickCanvas(element)
    const checkbox = element.shadowRoot!.querySelector("#context-masks-submenu input[type=checkbox]") as HTMLInputElement
    checkbox.checked = true
    checkbox.dispatchEvent(new Event("change", { bubbles: true }))

    expect(element.sightingData.decor?.[0].occludesSourceIds).toEqual(["ufo-1"])
    expect((element.shadowRoot!.getElementById("decor-context-menu") as HTMLElement).hidden).toBe(false)
  })

  it("loads the observer's own recording when 'view account' is clicked", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: { keyframes: [] },
      decor: [{ id: "decor-1", kind: "observer", eastM: 0, northM: 10, sightingUrl: "https://example.org/w.json" }]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-1"
    const observerJson = { version: 5 as const, observer: { id: "other-observer" }, timeline: { keyframes: [] } }
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, json: async () => observerJson } as Response)

    rightClickCanvas(element)
    ;(element.shadowRoot!.getElementById("context-view-account") as HTMLButtonElement).click()
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(fetchSpy).toHaveBeenCalledWith("https://example.org/w.json")
    expect(element.sightingData.observer).toEqual({ id: "other-observer" })
    expect((element.shadowRoot!.getElementById("decor-context-menu") as HTMLElement).hidden).toBe(true)
    fetchSpy.mockRestore()
  })
})

describe("SightingEditorElement decor click-to-select", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  // jsdom has no global PointerEvent — a plain MouseEvent dispatched as "pointerdown" exercises
  // the same handler, which only reads clientX/clientY/shiftKey (same convention as this file's
  // other clickAt/rightClickAt helpers).
  function clickCanvas(element: SightingEditorElement): void {
    const canvas = nestedUfo(element).shadowRoot!.querySelector("canvas")!
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 }) as DOMRect
    canvas.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, composed: true, clientX: 400, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 400, clientY: 300 }))
  }

  it("selects a decor object clicked in the 3D scene — the picker/property fields sync to it", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: { keyframes: [] },
      decor: [
        { id: "decor-1", kind: "building", eastM: 0, northM: 10, title: "Maison" },
        { id: "decor-2", kind: "tree", eastM: 5, northM: 10, title: "Chêne" }
      ]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-2"

    clickCanvas(element)

    const shadow = element.shadowRoot!
    expect((shadow.getElementById("decor") as HTMLSelectElement).value).toBe("decor-2")
    expect((shadow.getElementById("decorBase.title") as HTMLInputElement).value).toBe("Chêne")
  })

  it("turns the view when dragged from over a decor object, and does not select it", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      observerTrack: { keyframes: [{ t: 0, pose: { lat: undefined, lng: undefined, elevationM: 0, headingDeg: 180, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] },
      decor: [
        { id: "decor-1", kind: "building", eastM: 0, northM: 10, title: "Maison" },
        { id: "decor-2", kind: "tree", eastM: 0, northM: -50, title: "Lisière" }
      ]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    sceneEl.pickDecorAt = () => "decor-2"
    const canvas = nestedUfo(element).shadowRoot!.querySelector("canvas")!
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 }) as DOMRect

    canvas.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, composed: true, clientX: 400, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 500, clientY: 300 }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 500, clientY: 300 }))

    expect(element.sightingData.observerTrack?.keyframes[0].pose.headingDeg).not.toBe(180)
    expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value).toBe("decor-1")
  })

  it("a shape under the pointer wins over decor beneath it — decor is never even picked at that point", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        // clickCanvas clicks at clientX=400/clientY=300 against an 800x600 CSS rect, which
        // canvasPointFromEvent maps to (320,180) in the fixed 640x360 canvas space — bounds must
        // surround that point for the shape hit test to actually succeed.
        keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-9", shape: { kind: "oval", bounds: { x: 300, y: 160, width: 40, height: 40 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }]
      },
      decor: [{ id: "decor-1", kind: "building", eastM: 0, northM: 10, title: "Maison" }]
    }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => string }
    let pickDecorAtCalls = 0
    sceneEl.pickDecorAt = () => { pickDecorAtCalls++; return "decor-1" }

    clickCanvas(element)

    const shadow = element.shadowRoot!
    expect(pickDecorAtCalls).toBe(0)
    expect((shadow.getElementById("source") as HTMLSelectElement).value).toBe("ufo-9")
  })

  it("clicking empty space (no shape, no decor hit) is a harmless no-op for decor selection — falls through to the existing camera-drag behavior instead", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] } }
    const sceneEl = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickDecorAt: () => undefined }
    sceneEl.pickDecorAt = () => undefined

    expect(() => clickCanvas(element)).not.toThrow()
    expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).disabled).toBe(true)
  })
})

describe("SightingEditorElement polygon vertex editing", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function nestedCanvas(element: SightingEditorElement): HTMLCanvasElement {
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return canvas
  }

  function dragFromTo(canvas: HTMLCanvasElement, from: { x: number; y: number }, to: { x: number; y: number }): void {
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: from.x, clientY: from.y }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: to.x, clientY: to.y }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: to.x, clientY: to.y }))
  }

  function rightClickAt(canvas: HTMLCanvasElement, x: number, y: number): void {
    canvas.dispatchEvent(new MouseEvent("contextmenu", { clientX: x, clientY: y, bubbles: true, cancelable: true, composed: true }))
  }

  function polygonShapeJson(points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }, { x: 0, y: 50 }]) {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              {
                sourceId: "ufo-1",
                shape: {
                  kind: "polygon" as const,
                  bounds: { x: 100, y: 100, width: 100, height: 50 },
                  points,
                  color: "#39ff14",
                  angle: 0,
                  transparency: 0,
                  haloScale: 0,
                  selected: false
                }
              }
            ]
          }
        ]
      }
    }
  }

  function ovalShapeJson() {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          {
            t: 0,
            shapes: [
              { sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 100, y: 100, width: 20, height: 20 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 0, selected: false } }
            ]
          }
        ]
      }
    }
  }

  it("adding a polygon creates an editable 4-point quad", async () => {
    const element = await mount()
    ;(element.shadowRoot!.getElementById("add-shape-polygon") as HTMLButtonElement).click()

    const shape = element.sightingData.timeline.keyframes[0].shapes.at(-1)!.shape as { kind: string; points?: unknown[] }
    expect(shape.kind).toBe("polygon")
    expect(shape.points).toHaveLength(4)
  })

  it("dragging a vertex handle moves only that vertex, leaving bounds and other points alone", async () => {
    const element = await mount()
    element.sightingData = polygonShapeJson()
    const canvas = nestedCanvas(element)

    dragFromTo(canvas, { x: 100, y: 100 }, { x: 120, y: 110 }) // vertex 0, at the bounds origin

    const shape = element.sightingData.timeline.keyframes[0].shapes[0].shape as PolygonShape
    expect(shape.points[0].x).toBeCloseTo(20)
    expect(shape.points[0].y).toBeCloseTo(10)
    expect(shape.points[1]).toEqual({ x: 100, y: 0 })
    expect(shape.bounds).toEqual({ x: 100, y: 100, width: 100, height: 50 })
  })

  it("enables Delete vertex only when the right-click landed on a real vertex", async () => {
    const element = await mount()
    element.sightingData = polygonShapeJson()
    const canvas = nestedCanvas(element)
    const deleteVertexButton = element.shadowRoot!.getElementById("context-delete-vertex") as HTMLButtonElement

    rightClickAt(canvas, 100, 100) // vertex 0
    expect(deleteVertexButton.disabled).toBe(false)

    rightClickAt(canvas, 150, 125) // well inside the body, not near any vertex
    expect(deleteVertexButton.disabled).toBe(true)
  })

  it("opens the menu for a vertex right outside the shape's own bounding box — the real bug this fixes: hitTest's box-inclusion check has zero margin exactly at a corner vertex, where real display/canvas-scale rounding can easily place a click a pixel or two outside it", async () => {
    const element = await mount()
    element.sightingData = polygonShapeJson() // vertex 0 sits exactly at bounds (100,100), its own corner
    const canvas = nestedCanvas(element)
    const menu = element.shadowRoot!.getElementById("context-menu") as HTMLElement
    const deleteVertexButton = element.shadowRoot!.getElementById("context-delete-vertex") as HTMLButtonElement

    // 3px outside the bounding box on both axes (bounds start at x:100,y:100) — a plain
    // timeline.hitTest (bounds-only) would miss this; hitTestVertex's own generous circular
    // tolerance (8px default) still catches it.
    rightClickAt(canvas, 97, 97)

    expect(menu.hidden).toBe(false)
    expect(deleteVertexButton.disabled).toBe(false)
  })

  it("Delete vertex removes the vertex the menu was opened nearest to", async () => {
    const element = await mount()
    element.sightingData = polygonShapeJson()
    const canvas = nestedCanvas(element)
    const deleteVertexButton = element.shadowRoot!.getElementById("context-delete-vertex") as HTMLButtonElement

    rightClickAt(canvas, 100, 100) // vertex 0
    deleteVertexButton.click()

    const shape = element.sightingData.timeline.keyframes[0].shapes[0].shape as PolygonShape
    expect(shape.points).toEqual([
      { x: 100, y: 0 },
      { x: 100, y: 50 },
      { x: 0, y: 50 }
    ])
  })

  it("refuses to delete a vertex once only MIN_POLYGON_VERTICES (3) remain", async () => {
    const element = await mount()
    element.sightingData = polygonShapeJson([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 50, y: 50 }
    ])
    const canvas = nestedCanvas(element)
    const deleteVertexButton = element.shadowRoot!.getElementById("context-delete-vertex") as HTMLButtonElement

    rightClickAt(canvas, 100, 100) // vertex 0
    expect(deleteVertexButton.disabled).toBe(true)
  })

  it("Add vertex inserts a point on the edge nearest to where the menu was opened", async () => {
    const element = await mount()
    element.sightingData = polygonShapeJson()
    const canvas = nestedCanvas(element)
    const addVertexButton = element.shadowRoot!.getElementById("context-add-vertex") as HTMLButtonElement

    rightClickAt(canvas, 150, 100) // midpoint of the top edge (points 0->1)
    expect(addVertexButton.disabled).toBe(false)
    addVertexButton.click()

    const shape = element.sightingData.timeline.keyframes[0].shapes[0].shape as PolygonShape
    expect(shape.points).toHaveLength(5)
    expect(shape.points[1]).toEqual({ x: 50, y: 0 })
  })

  it("disables Add/Delete vertex for an oval — it has no points at all", async () => {
    const element = await mount()
    element.sightingData = ovalShapeJson()
    const canvas = nestedCanvas(element)
    const addVertexButton = element.shadowRoot!.getElementById("context-add-vertex") as HTMLButtonElement
    const deleteVertexButton = element.shadowRoot!.getElementById("context-delete-vertex") as HTMLButtonElement

    rightClickAt(canvas, 110, 110)

    expect(addVertexButton.disabled).toBe(true)
    expect(deleteVertexButton.disabled).toBe(true)
  })
})

/**
 * The canvas's contents are drawn, not DOM, so the component hit-tests them itself and states
 * what the pointer is over in a `data-cursor` attribute — the actual cursor shapes are plain CSS
 * rules keyed on it (see ufoTemplate). These tests therefore assert the attribute, which is the
 * component's whole share of the feature.
 */
describe("SightingEditorElement hover cursor", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function nestedCanvas(element: SightingEditorElement): HTMLCanvasElement {
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return canvas
  }

  /** jsdom has no global PointerEvent — a plain MouseEvent dispatched as "pointermove" exercises
   * the same handler, which only reads clientX/clientY. */
  function hoverAt(canvas: HTMLCanvasElement, x: number, y: number): string | undefined {
    canvas.dispatchEvent(new MouseEvent("pointermove", { clientX: x, clientY: y }))
    return canvas.dataset.cursor
  }

  function selectedShape(element: SightingEditorElement): Shape {
    return element.sightingData.timeline.keyframes[0].shapes[0].shape as Shape
  }

  it("offers to move whatever shape is under the pointer", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const { x, y, width, height } = selectedShape(element).bounds

    expect(hoverAt(canvas, x + width / 2, y + height / 2)).toBe("move")
  })

  it("names the axis each resize handle stretches along", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const points = ShapeHandles.handlePointsFor(selectedShape(element))

    expect(hoverAt(canvas, points.e.x, points.e.y)).toBe("resize-ew")
    expect(hoverAt(canvas, points.s.x, points.s.y)).toBe("resize-ns")
    expect(hoverAt(canvas, points.nw.x, points.nw.y)).toBe("resize-nwse")
    expect(hoverAt(canvas, points.ne.x, points.ne.y)).toBe("resize-nesw")
  })

  it("turns the resize axes with the shape once it has been rotated", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const before = selectedShape(element)
    const center = { x: before.bounds.x + before.bounds.width / 2, y: before.bounds.y + before.bounds.height / 2 }
    const rotateHandle = ShapeHandles.handlePointsFor(before).rotate

    // Drags the rotate handle a quarter turn clockwise (straight out to the shape's right).
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: rotateHandle.x, clientY: rotateHandle.y }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: center.x + 60, clientY: center.y }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: center.x + 60, clientY: center.y }))

    const rotated = selectedShape(element)
    expect(rotated.angle).toBeCloseTo(Math.PI / 2)
    const points = ShapeHandles.handlePointsFor(rotated)
    expect(hoverAt(canvas, points.e.x, points.e.y)).toBe("resize-ns")
    expect(hoverAt(canvas, points.n.x, points.n.y)).toBe("resize-ew")
  })

  it("advertises the rotate handle with its own cursor", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const { rotate } = ShapeHandles.handlePointsFor(selectedShape(element))

    expect(hoverAt(canvas, rotate.x, rotate.y)).toBe("rotate")
  })

  it("advertises a polygon's vertex handles, which sit on top of the bounding box's own", async () => {
    const element = await mount()
    ;(element.shadowRoot!.getElementById("add-shape-polygon") as HTMLButtonElement).click()
    const canvas = nestedCanvas(element)
    const shape = element.sightingData.timeline.keyframes[0].shapes.at(-1)!.shape as PolygonShape
    const vertex = ShapeHandles.vertexPointsFor(shape)[0]

    expect(hoverAt(canvas, vertex.x, vertex.y)).toBe("vertex")
  })

  it("offers the empty landscape as a grabbable pan, and closes the hand while it is being dragged", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)

    expect(hoverAt(canvas, 20, 20)).toBe("pan")
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 20, clientY: 20 }))
    expect(canvas.dataset.cursor).toBe("panning")
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 60, clientY: 20 }))
    expect(canvas.dataset.cursor).toBe("pan")
  })

  it("keeps the drag's own cursor while the pointer wanders away from the handle it grabbed", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const { e } = ShapeHandles.handlePointsFor(selectedShape(element))

    expect(hoverAt(canvas, e.x, e.y)).toBe("resize-ew")
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: e.x, clientY: e.y }))
    expect(hoverAt(canvas, 20, 20)).toBe("resize-ew") // empty canvas, but a resize is in progress
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 20, clientY: 20 }))
  })

  it("switches the whole canvas to the recording cursor while recording, and back afterwards", async () => {
    const element = await mount()
    const canvas = nestedCanvas(element)
    const recordButton = element.shadowRoot!.getElementById("record") as HTMLButtonElement

    recordButton.click()
    expect(canvas.dataset.cursor).toBe("record")
    expect(hoverAt(canvas, 20, 20)).toBe("record") // hover detection stays out of the way

    recordButton.click()
    expect(canvas.dataset.cursor).toBeUndefined()
  })
})

/**
 * `src` is what makes a per-observation editor URL possible: rr0.org's editor page maps its own
 * `?sighting=` parameter onto it, so ufoathome.org/<path> opens that recording for editing
 * instead of an empty canvas.
 */
describe("SightingEditorElement src attribute", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  const recording = {
    version: 5 as const,
    durationSeconds: 4,
    id: "1964-04-24-ZamoraLonnie",
    timeline: {
      keyframes: [
        { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 1, y: 2, width: 10, height: 6 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
      ]
    }
  }

  it("loads the recording it points at on connect", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(recording) })
    vi.stubGlobal("fetch", fetchMock)

    const element = document.createElement(ELEMENT_NAME) as SightingEditorElement
    element.weatherProvider = NO_RECORD_PROVIDER
    element.setAttribute("src", "/science/crypto/ufo/enquete/dossier/Socorro/sighting.json")
    document.body.appendChild(element)
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(fetchMock).toHaveBeenCalledWith("/science/crypto/ufo/enquete/dossier/Socorro/sighting.json")
    expect(element.sightingData.id).toBe("1964-04-24-ZamoraLonnie")
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.bounds.width).toBe(10)
  })

  it("re-loads when src changes afterwards", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(recording) })
    vi.stubGlobal("fetch", fetchMock)

    const element = await mount()
    element.setAttribute("src", "other.json")
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(fetchMock).toHaveBeenCalledWith("other.json")
  })
})

/**
 * How high the observer was decides which part of the sky they are even inside — a DC-3's 1500 m
 * puts them above the cloud layer and, before this was rendered properly, outside the star shell
 * altogether. The field also has to READ back: writing 0 unconditionally, as this did, flattened
 * an imported recording's own altitude the moment anything else in the panel was touched.
 */
describe("SightingEditorElement observer altitude", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setField(element: SightingEditorElement, id: string, value: string): void {
    const input = element.shadowRoot!.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  it("records the altitude the observer was at", async () => {
    const element = await mount()
    setField(element, "lat", "32.3792")
    setField(element, "lng", "-86.3077")
    setField(element, "elevation", "1500")

    const pose = element.sightingData.observerTrack!.keyframes[0].pose
    expect(pose.elevationM).toBe(1500)
    expect(pose.lat).toBeCloseTo(32.3792)
  })

  it("keeps it when another observer field is edited afterwards", async () => {
    const element = await mount()
    setField(element, "elevation", "1500")
    setField(element, "heading", "40")

    const keyframes = element.sightingData.observerTrack!.keyframes
    expect(keyframes[keyframes.length - 1].pose.elevationM).toBe(1500)
  })

  it("shows the altitude of a loaded recording instead of a hardcoded ground level", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      durationSeconds: 10,
      timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 32.3792, lng: -86.3077, elevationM: 1500, headingDeg: 40, pitchDeg: 0, fovDeg: 60 } }] }
    }

    expect((element.shadowRoot!.getElementById("elevation") as HTMLInputElement).value).toBe("1500")
  })
})

/**
 * The Circumstances group is the one part of this editor that isn't account: weather is a
 * measurable fact about a place at an instant, and the Location and Temporal groups already state
 * both. So it is looked up from a real record and shown read-only on that basis — unless the
 * observer takes the fields back, in which case their account outranks the record for good. See
 * SightingEditorElement.inferWeather and engine/weather/WeatherInference.ts.
 */
describe("SightingEditorElement inferred weather", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  const SOURCE = { id: "era5", name: "ERA5 (Open-Meteo)", url: "https://example.org/archive?start_date=1965-07-01" }

  /** Cloud cover sits on a step-0.05 range input, so the fixture uses values that survive the
   * browser's own value sanitization unchanged. */
  const ON_RECORD: Weather = {
    cloudCover: 0.1,
    cloudDarkness: 0.15,
    cloudBaseM: 8000,
    precipitationType: "none",
    precipitationIntensity: 0,
    windDirectionDeg: 229,
    windSpeed: 1.5,
    storm: false
  }

  function recordProvider(weather: Weather = ON_RECORD): WeatherProvider {
    return {
      getWeather: query =>
        Promise.resolve({ source: SOURCE, samples: query.points.map(point => ({ time: point.time, weather })) })
    }
  }

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  /** States where and when the observation happened — everything the record needs to be asked. */
  function stateDateAndPlace(element: SightingEditorElement): void {
    const shadow = element.shadowRoot!
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.983")
    setInput(shadow, "utcOffsetHours", "1")
    setInput(shadow, "obs-time", "1965-07-01T05:00")
  }

  function weatherField(element: SightingEditorElement, id: string): HTMLInputElement | HTMLSelectElement {
    return element.shadowRoot!.getElementById(id) as HTMLInputElement | HTMLSelectElement
  }

  function sourceLink(element: SightingEditorElement): HTMLAnchorElement {
    return element.shadowRoot!.getElementById("weather-source-link") as HTMLAnchorElement
  }

  function sourceText(element: SightingEditorElement): HTMLElement {
    return element.shadowRoot!.getElementById("weather-source-text")!
  }

  it("looks the weather up as soon as the sighting says where and when", async () => {
    const element = await mount(recordProvider())
    stateDateAndPlace(element)

    await waitFor(() => element.sightingData.weatherSource !== undefined)
    expect(element.sightingData.weatherSource).toEqual(SOURCE)
    expect(element.sightingData.weatherTrack?.keyframes[0].weather.cloudCover).toBe(0.1)
  })

  it("asks another record again as soon as it is picked, rather than leaving the last one's weather under its name", async () => {
    const element = await mount(recordProvider())
    stateDateAndPlace(element)
    await waitFor(() => element.sightingData.weatherSource !== undefined)
    const other = { id: "acme-weather", name: "ACME Weather", url: "https://api.acme.example/history" }
    ModuleRegistry.install({
      id: "acme",
      name: "ACME",
      contributes: {
        weather: [{
          id: other.id, name: other.name, credit: "© ACME", creditUrl: "https://acme.example",
          create: () => ({
            getWeather: async ({ points }) => ({
              source: other,
              samples: points.map(({ time }) => ({ time, weather: { ...DEFAULT_WEATHER, cloudCover: 0.7 } }))
            })
          })
        }]
      }
    })
    try {
      const picker = weatherField(element, "weatherSource") as HTMLSelectElement
      picker.value = other.id
      picker.dispatchEvent(new Event("change"))
      await waitFor(() => element.sightingData.weatherSource?.id === other.id)
      expect(element.sightingData.weatherSource).toEqual(other)
      expect(element.sightingData.weatherTrack?.keyframes[0].weather.cloudCover).toBe(0.7)
    } finally {
      ModuleRegistry.uninstall("acme")
    }
  })

  describe("a recording whose weather came from a module's record", () => {
    const ACME = { id: "acme-weather", name: "ACME Weather", url: "https://api.acme.example/history" }
    const installAcme = (getWeather = vi.fn<WeatherProvider["getWeather"]>(async ({ points }) => ({
      source: ACME,
      samples: points.map(({ time }) => ({ time, weather: { ...DEFAULT_WEATHER, cloudCover: 0.7 } }))
    }))) => {
      ModuleRegistry.install({
        id: "acme",
        name: "ACME",
        contributes: {
          weather: [{ id: ACME.id, name: ACME.name, credit: "© ACME", creditUrl: "https://acme.example/terms", create: () => ({ getWeather }) }]
        }
      })
      return getWeather
    }
    afterEach(() => ModuleRegistry.uninstall("acme"))

    /** An editor that opened, its record having said its weather, a recording this module's record answered for. */
    async function openedFromAcme(): Promise<{ element: SightingEditorElement, record: ReturnType<typeof vi.fn> }> {
      const record = vi.fn(async () => undefined)
      const element = await mount({ getWeather: record })
      stateDateAndPlace(element)
      await waitFor(() => record.mock.calls.length > 0)
      const keyframes = [{ t: 0, weather: { ...DEFAULT_WEATHER, cloudCover: 0.7 } }]
      element.sightingData = { ...element.sightingData, weatherSource: ACME, weatherTrack: { keyframes } }
      record.mockClear()
      return { element, record }
    }
    const credit = (element: SightingEditorElement) => element.shadowRoot!.getElementById("weather-credit") as HTMLAnchorElement
    const picker = (element: SightingEditorElement) => weatherField(element, "weatherSource") as HTMLSelectElement

    it("names that record and asks it again when the module is there", async () => {
      const acme = installAcme()
      const { element, record } = await openedFromAcme()
      expect(picker(element).value).toBe(ACME.id)
      expect(credit(element).hidden).toBe(false)
      expect(credit(element).textContent).toBe("© ACME")

      setInput(element.shadowRoot!, "lat", "44.5")
      await waitFor(() => acme.mock.calls.length > 0)
      expect(record).not.toHaveBeenCalled()
      expect(element.sightingData.weatherSource).toEqual(ACME)
    })

    it("credits nobody else while the module is missing, and leaves its weather alone", async () => {
      const { element, record } = await openedFromAcme()
      expect(picker(element).value).toBe(ACME.id)
      expect(picker(element).selectedOptions[0].textContent).toBe(ACME.name)
      expect(credit(element).hidden).toBe(true)
      expect(sourceLink(element).href).toBe(ACME.url)

      setInput(element.shadowRoot!, "lat", "44.5")
      await new Promise(resolve => setTimeout(resolve, 700))
      expect(record).not.toHaveBeenCalled()
      expect(element.sightingData.weatherSource).toEqual(ACME)
    })

    it("follows the module that arrives after the recording", async () => {
      const { element } = await openedFromAcme()
      const acme = installAcme()
      expect(picker(element).value).toBe(ACME.id)
      expect([...picker(element).options].filter(option => option.value === ACME.id)).toHaveLength(1)
      expect(credit(element).textContent).toBe("© ACME")
      setInput(element.shadowRoot!, "lat", "44.5")
      await waitFor(() => acme.mock.calls.length > 0)
    })

    it("no longer asks a record once its module is gone", async () => {
      const acme = installAcme()
      const { element } = await openedFromAcme()
      ModuleRegistry.uninstall("acme")
      expect(picker(element).selectedOptions[0].textContent).toBe(ACME.name)
      setInput(element.shadowRoot!, "lat", "44.5")
      await new Promise(resolve => setTimeout(resolve, 700))
      expect(acme).not.toHaveBeenCalled()
    })

    it("keeps the record the author picks over the one the recording states", async () => {
      installAcme()
      const { element, record } = await openedFromAcme()
      picker(element).value = "open-meteo-best-match"
      picker(element).dispatchEvent(new Event("change"))
      expect(picker(element).value).toBe("open-meteo-best-match")
      expect(credit(element).textContent).not.toBe("© ACME")
      expect(record).not.toHaveBeenCalled()
    })
  })

  it("keeps the looked-up values and their record when the weather is read from the file, until they are changed", async () => {
    const element = await mount(recordProvider())
    stateDateAndPlace(element)
    await waitFor(() => sourceLink(element).hidden === false)
    const picker = weatherField(element, "weatherSource") as HTMLSelectElement
    picker.value = "file"
    picker.dispatchEvent(new Event("change"))
    expect(element.sightingData.weatherSource).toEqual(SOURCE)
    expect(element.sightingData.snapshots?.weather).toEqual({})
    expect(weatherField(element, "cloudCover").disabled).toBe(false)
    setInput(element.shadowRoot!, "cloudCover", "0.7")
    expect(element.sightingData.weatherSource).toBeUndefined()
  })

  it("shows the looked-up values, read-only, with the record and the instant they describe", async () => {
    const element = await mount(recordProvider())
    stateDateAndPlace(element)
    await waitFor(() => sourceLink(element).hidden === false)

    expect((weatherField(element, "cloudCover") as HTMLInputElement).value).toBe("0.1")
    expect((weatherField(element, "windSpeed") as HTMLInputElement).value).toBe("1.5")
    for (const id of ["cloudCover", "cloudDarkness", "cloudBase", "precipitationType", "windSpeed", "storm"]) {
      expect(weatherField(element, id).disabled).toBe(true)
    }
    expect(sourceLink(element).href).toBe(SOURCE.url)
    // The record that answered is named by the picker of where the weather comes from, not baked into the line.
    expect((weatherField(element, "weatherSource") as HTMLSelectElement).value).toBe("open-meteo-best-match")
    // 05:00 on the UTC+1 clock the sighting declares — a wrong time zone shows up here first.
    expect(sourceLink(element).textContent).toContain("1965-07-01 04:00 UTC")
  })

  // "Disabled" means two unrelated things in this toolbar: a value a record owns, and a field that
  // doesn't apply. The summary marks only the first — marking both had it claim that a silent
  // sighting's loudness came out of an archive, which is a statement about provenance, the one
  // thing here that must not be guessed.
  it("marks the summary chips a record owns, and leaves the author's own values unmarked", async () => {
    // A record that saw ice cloud, because the alignment below only means something under one:
    // with no high deck the summary drops that chip entirely, and there is nothing left to ask
    // about its provenance (see SightingSummary's second rule).
    const element = await mount(recordProvider({ ...ON_RECORD, highCloudCover: 0.4 }))
    stateDateAndPlace(element)
    await waitFor(() => sourceLink(element).hidden === false)

    const alignment = weatherField(element, "iceCrystalAlignment") as HTMLInputElement
    alignment.value = "0.2"
    alignment.dispatchEvent(new Event("input", { bubbles: true }))

    const chipFor = (field: string): HTMLElement =>
      element.shadowRoot!.querySelector<HTMLElement>(`.param-chip[data-field="${field}"]`)!
    expect(chipFor("cloudCover").classList).toContain("from-source")
    // Stated by hand, over a sighting a record otherwise answers for — and no record holds it.
    expect(chipFor("iceCrystalAlignment").classList).not.toContain("from-source")
  })

  it("leaves the crystal alignment editable, because no record holds it", async () => {
    // The one weather control a lookup cannot answer: what the ice crystals eight kilometres up
    // were doing was never measured anywhere, so locking it because ERA5 answered about the CLOUDS
    // would claim a reading that does not exist — and would leave a reader unable to try the very
    // thing that decides whether the sky showed a bare ring or a display of six forms.
    const element = await mount(recordProvider())
    stateDateAndPlace(element)
    await waitFor(() => sourceLink(element).hidden === false)

    expect(weatherField(element, "cloudCover").disabled).toBe(true)
    expect(weatherField(element, "iceCrystalAlignment").disabled).toBe(false)
  })

  it("keeps the record when the crystal alignment is the only thing stated", async () => {
    // Typing into any OTHER weather field is a observer taking their account back, and rightly
    // discards the record. This one contradicts no record, so it must not.
    const element = await mount(recordProvider())
    stateDateAndPlace(element)
    await waitFor(() => sourceLink(element).hidden === false)

    const alignment = weatherField(element, "iceCrystalAlignment") as HTMLInputElement
    alignment.value = "0.2"
    alignment.dispatchEvent(new Event("input", { bubbles: true }))

    expect(element.sightingData.weatherSource?.id).toBe("era5")
    expect(weatherField(element, "cloudCover").disabled).toBe(true)
    expect((weatherField(element, "cloudCover") as HTMLInputElement).value).toBe("0.1")
  })

  it("leaves the fields editable, and says why, when no record covers the sighting", async () => {
    const element = await mount()
    stateDateAndPlace(element)

    await waitFor(() => sourceText(element).textContent!.includes("No record"))
    // Nothing is being claimed, so nothing is locked: a pre-1940 case is filled in by hand.
    expect(weatherField(element, "cloudCover").disabled).toBe(false)
    expect(element.sightingData.weatherSource).toBeUndefined()
  })

  it("says a lookup that couldn't be made isn't the same as no record existing", async () => {
    const element = await mount({ getWeather: () => Promise.reject(new Error("offline")) })
    stateDateAndPlace(element)

    await waitFor(() => sourceText(element).textContent!.includes("unreachable"))
    expect(weatherField(element, "cloudCover").disabled).toBe(false)
  })

  // Nothing to ask means nothing to ask WITH: the control is unavailable, and what it needs is on
  // the control itself rather than printed in the space reserved for what a record answered.
  it("disables the control until the sighting states a date and a place, and says so on it", async () => {
    const element = await mount(recordProvider())
    const shadow = element.shadowRoot!
    const checkbox = shadow.getElementById("weatherInferred") as HTMLInputElement
    const label = shadow.getElementById("label-weather-inferred")!

    expect(checkbox.disabled).toBe(true)
    // Unticked too: a ticked box would say the weather below was read from a record when nothing
    // has been asked for one.
    expect(checkbox.checked).toBe(false)
    expect(checkbox.title).toContain("full date and a place")
    expect(label.title).toContain("full date and a place")
    // The reason is the tooltip of the greyed "Sky from the sources", whose words lead to the fields: not a line of its own.
    expect(shadow.getElementById("sky-sources-why")!.textContent!.trim()).toContain("full date and a place")
    expect(sourceText(element).textContent!.trim()).toBe("")
    // No record was asked, so its picker would be crediting data nobody produced.
    expect(shadow.getElementById("weather-source-row")!.hidden).toBe(true)

    stateDateAndPlace(element)
    await waitFor(() => element.sightingData.weatherSource !== undefined)

    expect(checkbox.disabled).toBe(false)
    // And ticked by itself: asking the record is what this editor does by default.
    expect(checkbox.checked).toBe(true)
    expect(checkbox.title).not.toContain("full date and a place")
    expect(label.title).toBe(checkbox.title)
  })

  it("unticks itself again when the sighting stops saying where it happened", async () => {
    const element = await mount(recordProvider())
    const shadow = element.shadowRoot!
    const checkbox = shadow.getElementById("weatherInferred") as HTMLInputElement
    stateDateAndPlace(element)
    await waitFor(() => checkbox.checked)

    setInput(shadow, "lat", "")
    setInput(shadow, "lng", "")

    expect(checkbox.disabled).toBe(true)
    expect(checkbox.checked).toBe(false)
  })

  // Ticking itself back on must not undo a decision the observer made: their account outranks the
  // record for good (see Sighting.weatherSource).
  // The regression this exists for: a observer described the weather BEFORE saying when and where,
  // watched the box tick itself the moment they typed those, and the record replaced their
  // account — with no way to stop it, since the only control that could was disabled until then.
  it("treats typing a weather value as taking the fields back, even before a lookup is possible", async () => {
    const element = await mount(recordProvider())
    const shadow = element.shadowRoot!
    const checkbox = shadow.getElementById("weatherInferred") as HTMLInputElement
    expect(checkbox.disabled).toBe(true)

    setInput(shadow, "precipitationType", "rain")
    setInput(shadow, "precipitationIntensity", "0.9")
    stateDateAndPlace(element)
    await waitFor(() => !checkbox.disabled)
    // Long enough for a lookup to have landed, had one been allowed to run.
    await new Promise(resolve => setTimeout(resolve, 900))

    expect(checkbox.checked).toBe(false)
    expect(element.sightingData.weatherSource).toBeUndefined()
    expect(element.sightingData.weatherTrack?.keyframes.at(-1)?.weather.precipitationType).toBe("rain")
    expect((weatherField(element, "precipitationType") as HTMLSelectElement).value).toBe("rain")
  })

  it("never re-ticks itself over a observer who turned it off", async () => {
    const element = await mount(recordProvider())
    const shadow = element.shadowRoot!
    const checkbox = shadow.getElementById("weatherInferred") as HTMLInputElement
    stateDateAndPlace(element)
    await waitFor(() => element.sightingData.weatherSource !== undefined)

    checkbox.checked = false
    checkbox.dispatchEvent(new Event("change"))
    // Out of, and back into, the state where a lookup is possible at all.
    setInput(shadow, "lat", "")
    setInput(shadow, "lng", "")
    setInput(shadow, "lat", "43.837")
    setInput(shadow, "lng", "5.983")
    await waitFor(() => !checkbox.disabled)

    expect(checkbox.checked).toBe(false)
    expect(element.sightingData.weatherSource).toBeUndefined()
  })

  // A date alone isn't a question either — the record is asked about a place at an instant.
  it("stays disabled while only one half of the requirement is stated", async () => {
    const element = await mount(recordProvider())
    const shadow = element.shadowRoot!
    setInput(shadow, "obs-time", "1965-07-01T05:00")

    expect((shadow.getElementById("weatherInferred") as HTMLInputElement).disabled).toBe(true)
  })

  it("hands the fields back to the observer on demand, keeping the record's values as a start", async () => {
    const element = await mount(recordProvider())
    stateDateAndPlace(element)
    await waitFor(() => element.sightingData.weatherSource !== undefined)

    const inferredCheckbox = element.shadowRoot!.getElementById("weatherInferred") as HTMLInputElement
    inferredCheckbox.checked = false
    inferredCheckbox.dispatchEvent(new Event("change"))

    expect(weatherField(element, "cloudCover").disabled).toBe(false)
    expect((weatherField(element, "cloudCover") as HTMLInputElement).value).toBe("0.1")
    // The values are no longer claimed as measurements — and no later lookup may overwrite them.
    expect(element.sightingData.weatherSource).toBeUndefined()
  })

  it("never re-derives weather a observer declared", async () => {
    const provider = recordProvider()
    const getWeather = vi.spyOn(provider, "getWeather")
    const element = await mount(provider)
    element.sightingData = {
      version: 5,
      time: "1965-07-01T05:00",
      utcOffsetHours: 1,
      place: { locations: [{ lat: 43.837, lng: 5.983 }] },
      timeline: { keyframes: [] },
      weatherTrack: { keyframes: [{ t: 0, weather: { ...ON_RECORD, cloudCover: 0.6, storm: true } }] }
    }

    await new Promise(resolve => setTimeout(resolve, 900))
    expect(getWeather).not.toHaveBeenCalled()
    expect((weatherField(element, "cloudCover") as HTMLInputElement).value).toBe("0.6")
    expect(weatherField(element, "cloudCover").disabled).toBe(false)
  })

  it("replays a recording's own stored record instead of looking it up again", async () => {
    const provider = recordProvider()
    const getWeather = vi.spyOn(provider, "getWeather")
    const element = await mount(provider)
    element.sightingData = {
      version: 5,
      time: "1965-07-01T05:00",
      utcOffsetHours: 1,
      place: { locations: [{ lat: 43.837, lng: 5.983 }] },
      timeline: { keyframes: [] },
      weatherTrack: { keyframes: [{ t: 0, weather: { ...ON_RECORD, cloudCover: 0.45 } }] },
      weatherSource: SOURCE
    }

    await new Promise(resolve => setTimeout(resolve, 900))
    // A published case file must replay identically offline, and years after it was authored.
    expect(getWeather).not.toHaveBeenCalled()
    expect((weatherField(element, "cloudCover") as HTMLInputElement).value).toBe("0.45")
    expect(weatherField(element, "cloudCover").disabled).toBe(true)
    expect(sourceLink(element).hidden).toBe(false)
  })
})

/**
 * Account names a place, it never gives coordinates — so the Location group leads with the name,
 * and the latitude/longitude below are what searching it produces. See
 * SightingEditorElement.searchPlace and engine/place/PlaceProvider.ts.
 */
describe("SightingEditorElement place search", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  const VALENSOLE = { name: "Valensole, Alpes-de-Haute-Provence, France", lat: 43.8379283, lng: 5.9839867 }
  const SPRINGFIELDS = [
    { name: "Springfield, Illinois, United States", lat: 39.8, lng: -89.6 },
    { name: "Springfield, Massachusetts, United States", lat: 42.1, lng: -72.6 }
  ]

  function placeProvider(matches: PlaceMatch[]): PlaceProvider {
    return {
      attribution: { text: "© OpenStreetMap", url: "https://osm.org/copyright" },
      search: () => Promise.resolve(matches),
      reverse: () => Promise.resolve(matches[0])
    }
  }

  async function mountWith(matches: PlaceMatch[] | PlaceProvider): Promise<SightingEditorElement> {
    const element = await mount()
    element.placeSearchProvider = Array.isArray(matches) ? placeProvider(matches) : matches
    return element
  }

  function field(element: SightingEditorElement, id: string): HTMLInputElement | HTMLSelectElement {
    return element.shadowRoot!.getElementById(id) as HTMLInputElement | HTMLSelectElement
  }

  function statusText(element: SightingEditorElement): string {
    return element.shadowRoot!.getElementById("place-status-text")!.textContent!
  }

  async function searchFor(element: SightingEditorElement, name: string): Promise<void> {
    const input = field(element, "placeName") as HTMLInputElement
    input.value = name
    input.dispatchEvent(new Event("input"))
    ;(element.shadowRoot!.getElementById("search-place") as HTMLButtonElement).click()
    await waitFor(() => statusText(element) !== "" && !statusText(element).includes("Looking up"))
  }

  it("fills latitude and longitude from a searched name", async () => {
    const element = await mountWith([VALENSOLE])
    await searchFor(element, "Valensole")

    expect((field(element, "lat") as HTMLInputElement).value).toBe("43.8379283")
    expect((field(element, "lng") as HTMLInputElement).value).toBe("5.9839867")
    // Found, not said: derived, with the geocoder as source (see sayPlaceFound).
    expect(element.sightingData.place).toEqual({ name: expect.objectContaining({ value: VALENSOLE.name, basis: "derived", source: { tool: "Nominatim" } }), locations: [{
      lat: expect.objectContaining({ value: 43.8379283, basis: "derived", source: { tool: "Nominatim" } }),
      lng: expect.objectContaining({ value: 5.9839867, basis: "derived", source: { tool: "Nominatim" } })
    }] })
  })

  it("replaces the typed name with the qualified one it actually resolved", async () => {
    const element = await mountWith([VALENSOLE])
    await searchFor(element, "Valensole")

    // The coordinates came from THAT place; leaving a vaguer name beside them would claim a
    // precision the typed text never had.
    expect((field(element, "placeName") as HTMLInputElement).value).toBe(VALENSOLE.name)
  })

  it("keyframes the observer pose, exactly as a hand-typed coordinate would", async () => {
    const element = await mountWith([VALENSOLE])
    await searchFor(element, "Valensole")

    // A spot (no extent given) is where the observer stood, derived as the place is.
    expect(element.sightingData.observerTrack?.keyframes[0].pose.lat).toEqual(expect.objectContaining({ value: 43.8379283, basis: "derived" }))
  })

  it("offers every candidate when a name is ambiguous, and applies the best one", async () => {
    const element = await mountWith(SPRINGFIELDS)
    await searchFor(element, "Springfield")

    const picker = field(element, "placeMatch") as HTMLSelectElement
    expect(element.shadowRoot!.getElementById("place-match-row")!.hidden).toBe(false)
    expect([...picker.options].map(option => option.textContent)).toEqual(SPRINGFIELDS.map(match => match.name))
    expect(statusText(element)).toContain("2")
    expect((field(element, "lat") as HTMLInputElement).value).toBe("39.8")
  })

  it("moves the observer when another candidate is picked", async () => {
    const element = await mountWith(SPRINGFIELDS)
    await searchFor(element, "Springfield")

    const picker = field(element, "placeMatch") as HTMLSelectElement
    picker.selectedIndex = 1
    picker.dispatchEvent(new Event("change"))

    expect((field(element, "lat") as HTMLInputElement).value).toBe("42.1")
    // The name found, worked out as its coordinates are (see sayPlaceFound).
    expect(element.sightingData.place?.name).toMatchObject({ value: SPRINGFIELDS[1].name, basis: "derived" })
  })

  it("says so when no place bears the name", async () => {
    const element = await mountWith([])
    await searchFor(element, "Zzzzz")

    expect(statusText(element)).toContain("No place")
    expect(element.shadowRoot!.getElementById("place-match-row")!.hidden).toBe(true)
  })

  it("says a search that couldn't be made isn't the same as no such place", async () => {
    const element = await mountWith({
      attribution: { text: "© OpenStreetMap", url: "https://osm.org/copyright" },
      search: () => Promise.reject(new Error("offline")),
      reverse: () => Promise.resolve(undefined)
    })
    await searchFor(element, "Valensole")

    expect(statusText(element)).toContain("unavailable")
  })

  it("keeps a name no geocoder knows, typed by hand", async () => {
    const element = await mountWith([])
    const input = field(element, "placeName") as HTMLInputElement
    input.value = "the lavender field east of the farm"
    input.dispatchEvent(new Event("input"))
    const lat = field(element, "lat") as HTMLInputElement
    lat.value = "43.84"
    lat.dispatchEvent(new Event("input"))
    const lng = field(element, "lng") as HTMLInputElement
    lng.value = "5.99"
    lng.dispatchEvent(new Event("input"))

    expect(element.sightingData.place?.name).toBe("the lavender field east of the farm")
  })

  it("restores the place name a recording carries", async () => {
    const element = await mountWith([])
    element.sightingData = {
      version: 5,
      place: { name: "Socorro, New Mexico, United States", locations: [{ lat: 34.058, lng: -106.891 }] },
      timeline: { keyframes: [] }
    }

    expect((field(element, "placeName") as HTMLInputElement).value).toBe("Socorro, New Mexico, United States")
  })

  it("keeps the name of a place the witness does not set off from, until they are moved", async () => {
    const reverse = vi.fn().mockResolvedValue(VALENSOLE)
    const element = await mountWith({ attribution: { text: "©", url: "https://example.org" }, search: () => Promise.resolve([]), reverse })
    // A drive: the car sets off 340 m up the road from where what was seen was met.
    element.sightingData = {
      version: 5,
      place: { name: "Cash-Landrum", locations: [{ lat: 30.092, lng: -95.1109 }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 30.0951, lng: -95.1109, elevationM: 0, headingDeg: 180, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] }
    }
    const change = async (id: string, value: string) => {
      const input = field(element, id) as HTMLInputElement
      input.value = value
      input.dispatchEvent(new Event("input"))
      await new Promise(resolve => setTimeout(resolve, 1100))
    }
    await change("heading", "170")
    expect(reverse).not.toHaveBeenCalled()
    expect(element.sightingData.place?.name).toBe("Cash-Landrum")

    await change("lat", "30.2")
    expect(reverse).toHaveBeenCalled()
  })

  it("searches only when asked, never as the name is typed", async () => {
    const search = vi.fn().mockResolvedValue([VALENSOLE])
    const element = await mountWith({ attribution: { text: "©", url: "https://example.org" }, search, reverse: () => Promise.resolve(undefined) })
    const input = field(element, "placeName") as HTMLInputElement
    for (const text of ["V", "Va", "Val"]) {
      input.value = text
      input.dispatchEvent(new Event("input"))
    }
    await new Promise(resolve => setTimeout(resolve, 800))

    // Nominatim's usage policy rules out per-keystroke autocomplete — see its provider.
    expect(search).not.toHaveBeenCalled()
  })

  it("searches on Enter as well as on the button", async () => {
    const search = vi.fn().mockResolvedValue([VALENSOLE])
    const element = await mountWith({ attribution: { text: "©", url: "https://example.org" }, search, reverse: () => Promise.resolve(undefined) })
    const input = field(element, "placeName") as HTMLInputElement
    input.value = "Valensole"
    input.dispatchEvent(new Event("input"))
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    await waitFor(() => search.mock.calls.length > 0)

    expect(search).toHaveBeenCalledWith("Valensole", expect.anything())
  })
})

/**
 * `durationSeconds` and `endTime` are two ways of saying one thing, and sightingDurationMs gives
 * the first precedence — so editing "Observation end" on any recording carrying a durationSeconds
 * (which is every published case file) used to do nothing at all, silently. The more recent edit
 * wins now. See SightingEditorElement.dropDurationOutrankedByDates.
 */
describe("SightingEditorElement instrument roll", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setField(element: SightingEditorElement, id: string, value: string): void {
    const input = element.shadowRoot!.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function pose(element: SightingEditorElement): { rollDeg?: number } {
    return element.sightingData.observerTrack!.keyframes[0].pose as { rollDeg?: number }
  }

  it("states how the instrument was held, alongside where it pointed", async () => {
    const element = await mount()
    setField(element, "heading", "180")
    setField(element, "roll", "25")

    expect(pose(element).rollDeg).toBe(25)
  })

  /*
   * Absent already means upright, so a zero on every pose would add a field to every recording
   * ever made in order to say what saying nothing says.
   */
  it("writes nothing at all for an instrument held straight", async () => {
    const element = await mount()
    setField(element, "heading", "180")
    setField(element, "roll", "0")

    expect(pose(element).rollDeg).toBeUndefined()
  })
})

describe("SightingEditorElement stated blur", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function control<T extends HTMLElement>(element: SightingEditorElement, id: string): T {
    return element.shadowRoot!.getElementById(id) as T
  }

  function setRange(element: SightingEditorElement, id: string, value: string): void {
    const input = control<HTMLInputElement>(element, id)
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function shape(element: SightingEditorElement): { blur?: number } {
    return element.sightingData.timeline.keyframes[0].shapes[0].shape as { blur?: number }
  }

  function bound(element: SightingEditorElement): string {
    return control(element, "blur-bound").textContent ?? ""
  }

  it("states the blur on the shape, keyframed like every other appearance field", async () => {
    const element = await mount()
    expect(shape(element).blur).toBe(0)

    setRange(element, "blur", "0.4")
    expect(shape(element).blur).toBe(0.4)
    expect(element.appearance.blur).toBe(0.4)
  })

  /*
   * The point of the whole thing, and what DepthOfField's own doc comment asked for before there
   * was anything to state it with: the scene's depth of field blurs the WORLD from its distance
   * and leaves the observer's object alone, because that distance is the unknown. A blur the
   * observer stated runs the same geometry backwards and bounds it.
   */
  it("reads a stated blur back as a bound on distance, through the lens the recording names", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      instrument: "slr-35mm-zoom",
      timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 10, y: 10, width: 20, height: 20 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }] },
      durationSeconds: 10
    }
    setRange(element, "blur", "0.1")
    const slight = bound(element)
    setRange(element, "blur", "0.5")
    const heavy = bound(element)

    expect(slight).toMatch(/nearer than/)
    // More blur is a nearer object, and by the same geometry that draws the world's own blur.
    const metres = (text: string): number => Number(/([\d.]+)\s*m/.exec(text)![1])
    expect(metres(heavy)).toBeLessThan(metres(slight))
  })

  // The handles, the picks and the frame of a body are measured on the shapes' canvas and mean a place of the sky: the scene has to stand where that canvas
  // does, or everything the pointer says is off by the difference (a Roamer's frame drawn over a sixteen-by-nine sky).
  it("gives the scene the format of the picture a loaded recording was made in, as it gives it to the shapes' canvas", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      instrument: "roamer-1-120",
      timeline: { keyframes: [{ t: 0, shapes: [] }] },
      durationSeconds: 10
    }
    const scene = element.shadowRoot!.querySelector("rr0-scene") as HTMLElement
    const aspectOf = (host: Element | ShadowRoot) => (host.querySelector(".frame") as HTMLElement).style.getPropertyValue("--frame-aspect")
    const sceneAspect = aspectOf(scene.shadowRoot!)
    expect(sceneAspect).not.toBe("")
    expect(sceneAspect).toBe(aspectOf(nestedUfo(element).shadowRoot!))
  })

  // An eye has no film for a circle of confusion to land on, and a lens focused at a stated
  // distance blurs on both sides of it — two answers, so it gives none.
  it("says why it cannot bound anything, rather than saying nothing", async () => {
    const element = await mount()
    setRange(element, "blur", "0.4")
    expect(bound(element)).toBe(sightingEditorMessages_en.blurBoundNoInstrument)
  })

  it("says nothing at all while no blur is stated", async () => {
    const element = await mount()
    expect(bound(element)).toBe("")
  })
})

describe("SightingEditorElement date picker", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function control<T extends HTMLElement>(element: SightingEditorElement, id: string): T {
    return element.shadowRoot!.getElementById(id) as T
  }

  function pick(element: SightingEditorElement, id: string, value: string): void {
    const input = control<HTMLInputElement>(element, id)
    input.value = value
    input.dispatchEvent(new Event("change"))
  }

  /** Whether the start date shows its text rather than its picker: each date has a toggle of its own. */
  function edtfMode(element: SightingEditorElement): boolean {
    return !control<HTMLInputElement>(element, "obs-time").hidden
  }

  function toggleOf(element: SightingEditorElement, name: string): HTMLButtonElement {
    // A word of its label, after its name (see FieldQualifier), no longer inside the date's element.
    const date = element.shadowRoot!.querySelector(`rr0-date-input[name="${name}"]`)!
    return (date.querySelector("button.edtf-mode") ?? date.parentElement!.querySelector(".label-line > button.edtf-mode")) as HTMLButtonElement
  }

  const COMPLETE = { version: 5 as const, time: "1948-07-24T02:45", timeline: { keyframes: [] }, durationSeconds: 10 }

  // The picker writes through the text field, so there is one parse and one write path — and the
  // stored raw string stays canonical, which formatEdtfTime returns verbatim.
  it("states a picked instant, and stores it as canonical EDTF", async () => {
    const element = await mount()
    pick(element, "obs-time-native", "1965-07-01T05:45")

    expect(element.sightingData.time).toBe("1965-07-01T05:45")
    expect(control<HTMLInputElement>(element, "obs-time").value).toBe("1965-07-01T05:45")
  })

  // "Around 05:45" is a doubt, which a picker cannot say: it is said in EDTF, as the last character of the text.
  it("says a doubt in EDTF, where the text carries it as its last character", async () => {
    const element = await mount()
    const typeIn = (value: string): void => {
      const input = control<HTMLInputElement>(element, "obs-time")
      input.value = value
      input.dispatchEvent(new Event("input"))
    }
    toggleOf(element, "obs-time").click()
    typeIn("1965-07-01T05:45~")
    expect(element.sightingData.time).toBe("1965-07-01T05:45~")
    typeIn("1965-07-01T05:45?")
    expect(element.sightingData.time).toBe("1965-07-01T05:45?")
    typeIn("1965-07-01T05:45")
    expect(element.sightingData.time).toBe("1965-07-01T05:45")
  })

  it("opens a date in doubt in EDTF, and an exact full instant in the picker", async () => {
    const element = await mount()
    element.sightingData = { ...COMPLETE, time: "1948-07-24T02:45~" }
    expect(edtfMode(element)).toBe(true)
    element.sightingData = COMPLETE
    expect(edtfMode(element)).toBe(false)
  })

  it("opens on the picker for an instant it can hold, and on the text field for one it cannot", async () => {
    const element = await mount()
    element.sightingData = COMPLETE
    expect(edtfMode(element)).toBe(false)
    expect(control<HTMLInputElement>(element, "obs-time-native").value).toBe("1948-07-24T02:45")

    // A real recording: eight of the nine that exist state a full instant, this is the ninth.
    element.sightingData = { version: 5, time: "1987-06-12", timeline: { keyframes: [] }, durationSeconds: 10 }
    expect(edtfMode(element)).toBe(true)
    expect(control<HTMLInputElement>(element, "obs-time").value).toBe("1987-06-12")
    expect(control<HTMLInputElement>(element, "obs-time-native").value).toBe("")
  })

  // A time stated to the second keeps the picker, stepped to the second so the second survives: sent
  // to the text field instead, Chiles-Whitted lost its picker and its qualifier.
  it("opens on the picker for a time stated to the second, and keeps the second", async () => {
    const element = await mount()
    element.sightingData = { version: 5, time: "1948-07-24T02:45:30", timeline: { keyframes: [] }, durationSeconds: 10 }
    expect(edtfMode(element)).toBe(false)
    const picker = control<HTMLInputElement>(element, "obs-time-native")
    expect(picker.step).toBe("1")
    // "02:45:30" or "02:45:30.000", as the browser pleases.
    expect(picker.value).toMatch(/^1948-07-24T02:45:30(\.0+)?$/)
    picker.dispatchEvent(new Event("change", { bubbles: true }))
    expect(element.sightingData.time).toBe("1948-07-24T02:45:30")
  })

  // A mode is a way of saying something, not a statement.
  it("changes nothing in the recording when the mode is switched", async () => {
    const element = await mount()
    element.sightingData = COMPLETE
    const before = JSON.stringify(element.sightingData.time)

    toggleOf(element, "obs-time").click()
    expect(edtfMode(element)).toBe(true)
    expect(JSON.stringify(element.sightingData.time)).toBe(before)

    toggleOf(element, "obs-time").click()
    expect(JSON.stringify(element.sightingData.time)).toBe(before)
  })

  /*
   * A datetime-local reports "" while it is still half typed, and applyEdtfTimeInput reads "" as
   * "no time at all" — so without this guard, entering a date and moving on to type its hour
   * erased the date. badInput is what tells a field in mid-entry from one a observer has actually
   * cleared.
   */
  it("does not erase the date while the picker is still half typed", async () => {
    const element = await mount()
    element.sightingData = COMPLETE
    const picker = control<HTMLInputElement>(element, "obs-time-native")
    Object.defineProperty(picker, "validity", { value: { badInput: true }, configurable: true })
    picker.value = ""
    picker.dispatchEvent(new Event("change"))

    expect(element.sightingData.time).toBe("1948-07-24T02:45")
  })

  it("withdraws the time when the picker is genuinely cleared", async () => {
    const element = await mount()
    element.sightingData = COMPLETE
    const picker = control<HTMLInputElement>(element, "obs-time-native")
    Object.defineProperty(picker, "validity", { value: { badInput: false }, configurable: true })
    picker.value = ""
    picker.dispatchEvent(new Event("change"))

    expect(element.sightingData.time).toBeUndefined()
  })
})

describe("SightingEditorElement duration and dates", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(element: SightingEditorElement, id: string, value: string): void {
    const input = element.shadowRoot!.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function duration(element: SightingEditorElement): string {
    return (element.shadowRoot!.getElementById("durationSeconds") as HTMLInputElement).value
  }

  it("derives the duration from a start and an end", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    setInput(element, "obs-end-time", "1965-07-01T05:50")

    expect(duration(element)).toBe("300")
  })

  it("lets a new end time override a duration that was already stated", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    setInput(element, "durationSeconds", "42")
    setInput(element, "obs-end-time", "1965-07-01T06:00")

    expect(duration(element)).toBe("900")
    expect(element.sightingData.durationSeconds).toBeUndefined()
  })

  it("lets a new duration override the dates right back", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    setInput(element, "obs-end-time", "1965-07-01T06:00")
    setInput(element, "durationSeconds", "7")

    expect(element.sightingData.durationSeconds).toBe(7)
  })

  it("keeps a stated duration when the dates are too imprecise to replace it", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    setInput(element, "durationSeconds", "42")
    // Known to the month only: there is no exact length to subtract here, so wiping the explicit
    // one would leave the recording with no duration at all.
    setInput(element, "obs-end-time", "1965-07")

    expect(duration(element)).toBe("42")
    expect(element.sightingData.durationSeconds).toBe(42)
  })

  it("overrides a duration a loaded recording carried, once its end time is edited", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      time: "1948-07-24T02:45",
      durationSeconds: 10,
      timeline: { keyframes: [] }
    }
    setInput(element, "obs-end-time", "1948-07-24T02:50")

    expect(duration(element)).toBe("300")
  })
})

/**
 * The credits became pickers, sitting where the data is reported — "2 places found according to
 * [Nominatim]" — because which source answered is part of the answer. See
 * engine/source/DataSource.ts and SightingEditorElement.sourcePicker.
 */
describe("SightingEditorElement data sources", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function select(element: SightingEditorElement, kind: string): HTMLSelectElement {
    return element.shadowRoot!.getElementById(`${kind}Source`) as HTMLSelectElement
  }

  function creditNextTo(select: HTMLSelectElement): HTMLAnchorElement {
    return select.parentElement!.querySelector(".source-credit") as HTMLAnchorElement
  }

  it("offers a picker for every kind of real-world data it pulls in", async () => {
    const element = await mount()
    for (const kind of ["place", "weather", "elevation", "imagery"]) {
      expect(select(element, kind)).not.toBeNull()
    }
  })

  it("says in the sentence reporting what it found who found it, and picks it with the other data of the place", async () => {
    const element = await mount()
    element.placeSearchProvider = {
      attribution: { text: "© OpenStreetMap", url: "https://osm.org/copyright" },
      search: () => Promise.resolve([{ name: "Valensole, France", lat: 43.8, lng: 5.9 }]),
      reverse: () => Promise.resolve(undefined)
    }
    const row = element.shadowRoot!.getElementById("place-source-row")!
    // Nothing found yet is nothing to attribute.
    expect(row.hidden).toBe(true)

    const input = element.shadowRoot!.getElementById("placeName") as HTMLInputElement
    input.value = "Valensole"
    input.dispatchEvent(new Event("input"))
    ;(element.shadowRoot!.getElementById("search-place") as HTMLButtonElement).click()
    await waitFor(() => !row.hidden)

    expect(element.shadowRoot!.getElementById("place-status-text")!.textContent).toContain("1")
    expect(row.textContent).toContain("according to")
    expect(row.querySelector(".source-credit")!.textContent).toContain("OpenStreetMap")
    expect(select(element, "place").value).toBe("nominatim")
  })

  it("shows the source of one kind of data at a time, the kind picked first", async () => {
    const element = await mount()
    const kind = element.shadowRoot!.getElementById("decor-source-kind") as HTMLSelectElement
    expect([...kind.options].map(option => option.value)).toEqual(["decor-model", "place", "elevation", "imagery", "place-mesh", "roads", "water", "railways", "crops"])
    const shown = () => [...element.shadowRoot!.querySelectorAll<HTMLElement>("#decor-source-rows .source-picker")].filter(span => !span.hidden).map(span => span.dataset.kind)
    expect(shown()).toEqual(["decor-model"])
    kind.value = "elevation"
    kind.dispatchEvent(new Event("change"))
    expect(shown()).toEqual(["elevation"])
    expect([...select(element, "elevation").options].map(option => option.value)).toContain("file")
  })

  it("has the models' source behind the Environment group's gear, and the scenery's survey in its own section, with its radius", async () => {
    const element = await mount()
    const kind = element.shadowRoot!.getElementById("decor-source-kind") as HTMLSelectElement
    expect([...kind.options].map(option => option.value)[0]).toBe("decor-model")
    expect(element.shadowRoot!.querySelector("#scenery #scenery-source")).not.toBeNull()
    expect(element.shadowRoot!.querySelector("#scenery #scenery-radius")).not.toBeNull()
  })

  it("has the air traffic's source in a tab of the Sky group, with no file to read it from: it is searched for, never written", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    expect(shadow.querySelector("#weather-aircraft #aircraftSource")).not.toBeNull()
    expect(shadow.querySelector('#weather-tabs [aria-controls="weather-aircraft"]')).not.toBeNull()
    expect([...select(element, "aircraft").options].map(option => option.value)).not.toContain("file")
  })

  it("asks for a key only for a source that needs one, holds it for the page without storing it", async () => {
    SourceCredentials.forget()
    const element = await mount()
    const source = select(element, "aircraft")
    const key = element.shadowRoot!.getElementById("aircraftSourceKey") as HTMLInputElement
    expect(source.value).toBe("adsb-lol")
    expect(key.closest("label")!.hidden).toBe(true)

    source.value = "flightradar24"
    source.dispatchEvent(new Event("change"))
    expect(key.closest("label")!.hidden).toBe(false)
    expect(key.type).toBe("password")

    key.value = "  my-key "
    key.dispatchEvent(new Event("change"))
    expect(SourceCredentials.of("flightradar24")).toBe("my-key")
    expect(JSON.stringify({ ...localStorage })).not.toContain("my-key")

    SourceCredentials.forget()
    expect(SourceCredentials.of("flightradar24")).toBeUndefined()
    source.value = "adsb-lol"
    source.dispatchEvent(new Event("change"))
    expect(key.closest("label")!.hidden).toBe(true)
  })

  it("takes a key once its typing pauses, or as the panel holding it closes, without waiting for the field to be left", async () => {
    SourceCredentials.forget()
    const element = await mount()
    const source = select(element, "place-mesh")
    source.value = "google-photorealistic"
    source.dispatchEvent(new Event("change"))
    const key = element.shadowRoot!.getElementById("place-meshSourceKey") as HTMLInputElement
    expect(key.closest("label")!.hidden).toBe(false)

    key.value = "typed-key"
    key.dispatchEvent(new Event("input"))
    expect(SourceCredentials.of("google-photorealistic")).toBeUndefined()
    await waitFor(() => SourceCredentials.of("google-photorealistic") === "typed-key")

    key.dispatchEvent(new Event("focus"))
    key.value = "pasted-then-closed"
    key.dispatchEvent(new Event("input"))
    key.closest("[popover]")!.dispatchEvent(Object.assign(new Event("toggle"), { newState: "closed" }))
    expect(SourceCredentials.of("google-photorealistic")).toBe("pasted-then-closed")
    SourceCredentials.forget()
  })

  it("says under the mesh of the place that a key is needed, when a source that needs one is chosen without it", async () => {
    SourceCredentials.forget()
    const element = await mount()
    const status = element.shadowRoot!.getElementById("place-mesh-status")!
    expect(status.hidden).toBe(true)
    const source = select(element, "place-mesh")
    source.value = "google-photorealistic"
    source.dispatchEvent(new Event("change"))
    await waitFor(() => !status.hidden)
    expect(status.textContent).toBe(element["messages"].placeMeshNoKey)
    source.value = "none"
    source.dispatchEvent(new Event("change"))
    await waitFor(() => status.hidden)
  })

  it("offers to hide, under the mesh of the place chosen, each survey the decor holds objects of, and writes it in the recording", async () => {
    const element = await mount()
    const sighting = (element as unknown as { ufoElement: { sighting: { decor?: unknown[], placeMeshHides?: Record<string, string[]> } } }).ufoElement.sighting
    sighting.decor = [
      { id: "b1", kind: "building", eastM: 10, northM: 0, origin: "ms-buildings" },
      { id: "b2", kind: "building", eastM: 20, northM: 0, origin: "ms-buildings" },
      { id: "shed", kind: "building", eastM: 30, northM: 0 }
    ]
    const row = element.shadowRoot!.getElementById("place-mesh-hides")!
    const source = select(element, "place-mesh")
    source.value = "google-photorealistic"
    source.dispatchEvent(new Event("change"))
    expect(row.hidden).toBe(false)
    const boxes = [...row.querySelectorAll<HTMLInputElement>("input[type=checkbox]")]
    expect(boxes.map(box => box.value)).toEqual(["ms-buildings"])
    expect(row.textContent).toContain("ms-buildings (2)")
    boxes[0].checked = true
    boxes[0].dispatchEvent(new Event("change"))
    expect(sighting.placeMeshHides).toEqual({ "google-photorealistic": ["ms-buildings"] })
    boxes[0].checked = false
    boxes[0].dispatchEvent(new Event("change"))
    expect(sighting.placeMeshHides).toBeUndefined()
    source.value = "none"
    source.dispatchEvent(new Event("change"))
    expect(row.hidden).toBe(true)
  })

  it("shows the weather's source, the air aloft's and the night sky's in the Weather group, one at a time", async () => {
    const element = await mount()
    const kind = element.shadowRoot!.getElementById("weather-source-kind") as HTMLSelectElement
    expect([...kind.options].map(option => option.value)).toEqual(["weather", "upper-air", "light-pollution"])
    const picker = (id: string) => element.shadowRoot!.getElementById(id)!.closest<HTMLElement>(".source-picker")!
    expect(picker("weatherSource").hidden).toBe(false)
    expect(picker("upper-airSource").hidden).toBe(true)
    kind.value = "upper-air"
    kind.dispatchEvent(new Event("change"))
    expect(picker("weatherSource").hidden).toBe(true)
    expect(picker("upper-airSource").hidden).toBe(false)
  })

  it("keeps the weather read from the file, and the record it came from, and asks the record nothing more", async () => {
    const element = await mount()
    const weather = element.shadowRoot!.getElementById("weatherSource") as HTMLSelectElement
    weather.value = "file"
    weather.dispatchEvent(new Event("change"))
    expect(element.sightingData.snapshots?.weather).toEqual({})
    expect((element.shadowRoot!.getElementById("weatherInferred") as HTMLInputElement).checked).toBe(false)
    weather.value = "open-meteo-best-match"
    weather.dispatchEvent(new Event("change"))
    expect(element.sightingData.snapshots?.weather).toBeUndefined()
  })

  it("asks no geocoder for a place read from the file", async () => {
    const element = await mount()
    const search = vi.fn(() => Promise.resolve([{ name: "Valensole, France", lat: 43.8, lng: 5.9 }]))
    element.placeSearchProvider = { attribution: { text: "© OSM", url: "https://osm.org/copyright" }, search, reverse: () => Promise.resolve(undefined) }
    const place = select(element, "place")
    place.value = "file"
    place.dispatchEvent(new Event("change"))
    expect(element.sightingData.snapshots?.place).toEqual({})
    const input = element.shadowRoot!.getElementById("placeName") as HTMLInputElement
    input.value = "Valensole"
    input.dispatchEvent(new Event("input"))
    ;(element.shadowRoot!.getElementById("search-place") as HTMLButtonElement).click()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(search).not.toHaveBeenCalled()
    place.value = "nominatim"
    place.dispatchEvent(new Event("change"))
    expect(element.sightingData.snapshots?.place).toBeUndefined()
  })

  it("carries each source's own attribution beside its picker", async () => {
    const element = await mount()
    const credits = [...element.shadowRoot!.querySelectorAll(".source-credit")] as HTMLAnchorElement[]
    const text = credits.map(credit => credit.textContent).join(" ")

    expect(text).toContain("OpenStreetMap")
    expect(text).toContain("Copernicus")
    expect(credits.every(credit => credit.href.startsWith("http"))).toBe(true)
  })

  it("swaps the attribution when a different source is picked", async () => {
    const element = await mount()
    const imagery = select(element, "imagery")
    expect(creditNextTo(imagery).textContent).toContain("Esri")

    imagery.value = "eox-s2cloudless"
    imagery.dispatchEvent(new Event("change"))

    expect(creditNextTo(imagery).textContent).toContain("EOx")
  })

  it("keeps every option's attribution honest — a picker that credited nobody would be worse than a static line", async () => {
    const element = await mount()
    for (const kind of ["place", "weather", "elevation", "imagery"]) {
      expect(select(element, kind).options.length).toBeGreaterThan(0)
      expect(creditNextTo(select(element, kind)).textContent!.length).toBeGreaterThan(0)
    }
  })
})

/**
 * An hour of time zone is an hour of Earth's rotation and a different row of the weather record,
 * and both obey what is declared here in silence — so a value that cannot belong to the declared
 * longitude has to say so. See SightingEditorElement.updateUtcOffsetValidity.
 */
describe("SightingEditorElement time zone", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(element: SightingEditorElement, id: string, value: string): void {
    const input = element.shadowRoot!.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function utcOffset(element: SightingEditorElement): HTMLInputElement {
    return element.shadowRoot!.getElementById("utcOffsetHours") as HTMLInputElement
  }

  it("flags a time zone no country has ever placed on that longitude", async () => {
    const element = await mount()
    setInput(element, "lat", "48.892")
    setInput(element, "lng", "2.207")
    setInput(element, "utcOffsetHours", "-6")

    expect(utcOffset(element).classList.contains("invalid")).toBe(true)
    expect(utcOffset(element).title).toContain("UTC+0")
  })

  it("stays silent on legal time that merely departs from solar time", async () => {
    const element = await mount()
    setInput(element, "lat", "43.837")
    setInput(element, "lng", "5.983")
    // France really was on UTC+1 in 1965, an hour off its own meridian.
    setInput(element, "utcOffsetHours", "1")

    expect(utcOffset(element).classList.contains("invalid")).toBe(false)
  })

  it("clears the flag once the place it contradicted moves", async () => {
    const element = await mount()
    setInput(element, "lat", "48.892")
    setInput(element, "lng", "2.207")
    setInput(element, "utcOffsetHours", "-6")
    expect(utcOffset(element).classList.contains("invalid")).toBe(true)

    setInput(element, "lng", "-106.891")

    expect(utcOffset(element).classList.contains("invalid")).toBe(false)
  })

  it("resyncs from a loaded recording instead of leaving the previous one's zone on screen", async () => {
    const element = await mount()
    setInput(element, "utcOffsetHours", "-6")
    element.sightingData = {
      version: 5,
      time: "1965-07-01T05:45",
      utcOffsetHours: 1,
      place: { locations: [{ lat: 43.837, lng: 5.993 }] },
      timeline: { keyframes: [] }
    }

    // The number shown described a sighting the editor was no longer holding.
    expect(utcOffset(element).value).toBe("1")
  })

  it("empties the field for a recording that declares no zone at all", async () => {
    const element = await mount()
    setInput(element, "utcOffsetHours", "-6")
    element.sightingData = { version: 5, timeline: { keyframes: [] } }

    expect(utcOffset(element).value).toBe("")
  })
})

/**
 * The Location group's two halves state one thing between them, so neither may drift: a name
 * resolved from a search follows coordinates edited by hand, and the altitude is measured from the
 * ground that location actually has. See SightingEditorElement.schedulePlaceReverse /
 * applyGroundElevation.
 */
describe("SightingEditorElement location coherence", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  const VALENSOLE = { name: "Valensole, Alpes-de-Haute-Provence, France", lat: 43.837, lng: 5.983 }
  const RIEZ = { name: "Riez, Alpes-de-Haute-Provence, France", lat: 43.817, lng: 6.093 }

  function setInput(element: SightingEditorElement, id: string, value: string): void {
    const input = element.shadowRoot!.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function placeName(element: SightingEditorElement): HTMLInputElement {
    return element.shadowRoot!.getElementById("placeName") as HTMLInputElement
  }

  async function searchValensole(element: SightingEditorElement, reverse: () => Promise<PlaceMatch | undefined>): Promise<void> {
    element.placeSearchProvider = {
      attribution: { text: "© OpenStreetMap", url: "https://osm.org/copyright" },
      search: () => Promise.resolve([VALENSOLE]),
      reverse
    }
    const input = placeName(element)
    input.value = "Valensole"
    input.dispatchEvent(new Event("input"))
    ;(element.shadowRoot!.getElementById("search-place") as HTMLButtonElement).click()
    await waitFor(() => input.value === VALENSOLE.name)
  }

  it("re-derives the shown name when the coordinates are moved by hand", async () => {
    const element = await mount()
    await searchValensole(element, () => Promise.resolve(RIEZ))

    setInput(element, "lat", "43.817")
    setInput(element, "lng", "6.093")
    await waitFor(() => placeName(element).value === RIEZ.name)

    expect(element.sightingData.place?.name).toBe(RIEZ.name)
  })

  it("clears a name the coordinates have moved away from any place at all", async () => {
    const element = await mount()
    await searchValensole(element, () => Promise.resolve(undefined))

    setInput(element, "lat", "0")
    setInput(element, "lng", "-30")
    await waitFor(() => placeName(element).value === "")

    // A name left describing somewhere the sighting is not at would be worse than none.
    expect(element.sightingData.place?.name).toBeUndefined()
  })

  it("leaves a name the observer typed themselves alone", async () => {
    const reverse = vi.fn().mockResolvedValue(RIEZ)
    const element = await mount()
    element.placeSearchProvider = {
      attribution: { text: "© OpenStreetMap", url: "https://osm.org/copyright" },
      search: () => Promise.resolve([]),
      reverse
    }
    const input = placeName(element)
    input.value = "the lavender field east of the farm"
    input.dispatchEvent(new Event("input"))
    setInput(element, "lat", "43.817")
    setInput(element, "lng", "6.093")
    await new Promise(resolve => setTimeout(resolve, 1200))

    // Their words describe a place no gazetteer lists; replacing them would lose the account.
    expect(reverse).not.toHaveBeenCalled()
    expect(placeName(element).value).toBe("the lavender field east of the farm")
  })

  it("keeps the name of a recording whose observer travels when an edit is made down the road", async () => {
    // The Concorde of 1976: a camera flying, a file naming the region, and an edit made mid-flight renamed
    // the whole sighting after a town (Timaru) the lookup answered for the playhead's own position.
    const reverse = vi.fn().mockResolvedValue(RIEZ)
    const element = await mount()
    element.placeSearchProvider = { attribution: { text: "© OSM", url: "https://osm.org/copyright" }, search: () => Promise.resolve([]), reverse }
    element.sightingData = {
      version: 5,
      durationSeconds: 10,
      place: { name: "the plateau", locations: [{ lat: VALENSOLE.lat, lng: VALENSOLE.lng }] },
      timeline: { keyframes: [] },
      weatherTrack: { keyframes: [] },
      observerTrack: {
        keyframes: [
          { t: 0, pose: { lat: VALENSOLE.lat, lng: VALENSOLE.lng, pitchDeg: 0 } },
          { t: 10_000, pose: { lat: RIEZ.lat, lng: RIEZ.lng, pitchDeg: 0 } }
        ]
      }
    } as never
    const ufo = element.shadowRoot!.querySelector("rr0-scene")!.shadowRoot!.querySelector("rr0-ufo") as unknown as { currentTime: number }
    ufo.currentTime = 10_000
    setInput(element, "pitch", "5")
    await new Promise(resolve => setTimeout(resolve, 1200))

    expect(reverse).not.toHaveBeenCalled()
    expect(placeName(element).value).toBe("the plateau")
    expect(element.sightingData.place).toEqual({ name: "the plateau", locations: [{ lat: VALENSOLE.lat, lng: VALENSOLE.lng }] })
  })

  it("doesn't re-ask about a move too small to be a different place", async () => {
    const reverse = vi.fn().mockResolvedValue(RIEZ)
    const element = await mount()
    await searchValensole(element, reverse)

    // ~1 m: finer than any place name is.
    setInput(element, "lat", "43.83701")
    await new Promise(resolve => setTimeout(resolve, 1200))

    expect(reverse).not.toHaveBeenCalled()
  })
})

/**
 * A time zone is a rule, and the number it produces depends on the date it is asked about — summer
 * time included, and as it was then. See engine/time/TimeZones.ts.
 */
describe("SightingEditorElement time zone picker", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(element: SightingEditorElement, id: string, value: string): void {
    const input = element.shadowRoot!.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input"))
  }

  function pickZone(element: SightingEditorElement, zone: string): void {
    const select = element.shadowRoot!.getElementById("timeZone") as HTMLSelectElement
    select.value = zone
    select.dispatchEvent(new Event("change"))
  }

  function offset(element: SightingEditorElement): HTMLInputElement {
    return element.shadowRoot!.getElementById("utcOffsetHours") as HTMLInputElement
  }

  it("offers the platform's zones, and \"unknown\" first", async () => {
    const element = await mount()
    const options = [...(element.shadowRoot!.getElementById("timeZone") as HTMLSelectElement).options]

    expect(options[0].value).toBe("")
    expect(options.map(option => option.value)).toContain("Europe/Paris")
  })

  it("derives the offset from the zone's rules at the observation's own date", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    pickZone(element, "Europe/Paris")

    // France reintroduced summer time only in 1976 — July 1965 was UTC+1.
    expect(element.sightingData.utcOffsetHours).toBe(1)
    expect(offset(element).value).toBe("1")
  })

  it("re-derives it when the date moves to the other side of a summer-time rule", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    pickZone(element, "Europe/Paris")
    expect(element.sightingData.utcOffsetHours).toBe(1)

    setInput(element, "obs-time", "2026-07-01T05:45")

    expect(element.sightingData.utcOffsetHours).toBe(2)
  })

  // Dual sync: a zone gives a number, a number picks a zone, and the only other state is "unknown", which has no number.
  it("picks a zone from a typed offset, keeping the zone already chosen when it still reads that number", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    const select = element.shadowRoot!.getElementById("timeZone") as HTMLSelectElement
    pickZone(element, "Europe/Paris")

    setInput(element, "utcOffsetHours", "1") // Paris' own number that day
    expect(select.value).toBe("Europe/Paris")

    setInput(element, "utcOffsetHours", "-7")
    expect(select.value).not.toBe("")
    expect(select.value).not.toBe("Europe/Paris")
    expect(element.sightingData.timeZone).toBe(select.value)
    expect(element.sightingData.utcOffsetHours).toBe(-7)
  })

  it("keeps a typed number when the date moves, the zone following it to one that still reads it", async () => {
    const element = await mount()
    setInput(element, "utcOffsetHours", "1")
    setInput(element, "obs-time", "1965-07-01T05:45")
    expect(element.sightingData.utcOffsetHours).toBe(1)
    expect(element.sightingData.timeZone).toBeTruthy()
  })

  it("has no number for an unknown zone: choosing it clears the number, and clearing the number chooses it", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    const select = element.shadowRoot!.getElementById("timeZone") as HTMLSelectElement
    pickZone(element, "Europe/Paris")
    expect(offset(element).value).toBe("1")

    pickZone(element, "")
    expect(offset(element).value).toBe("")
    expect(element.sightingData.utcOffsetHours).toBeUndefined()
    expect(element.sightingData.timeZone).toBeUndefined()

    pickZone(element, "Europe/Paris")
    setInput(element, "utcOffsetHours", "")
    expect(select.value).toBe("")
    expect(element.sightingData.timeZone).toBeUndefined()
    expect(element.sightingData.utcOffsetHours).toBeUndefined()
  })

  it("does not accept a number that no zone reads on that day, and says so", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    setInput(element, "utcOffsetHours", "1")
    setInput(element, "utcOffsetHours", "1.3")
    expect(offset(element).classList.contains("invalid")).toBe(true)
    expect(element.sightingData.utcOffsetHours).toBe(1) // the last one that a zone reads
  })

  it("names no zone for a number alone, with no place to tell which: a list's first would say something nobody said", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      time: "1965-07-01T05:45",
      utcOffsetHours: 1,
      timeline: { keyframes: [] }
    }
    expect((element.shadowRoot!.getElementById("timeZone") as HTMLSelectElement).value).toBe("")
    expect(element.sightingData.timeZone).toBeUndefined()
    expect(element.sightingData.utcOffsetHours).toBe(1)
  })

  it("records the rule alongside the number it produced", async () => {
    const element = await mount()
    setInput(element, "obs-time", "1965-07-01T05:45")
    pickZone(element, "Europe/Paris")

    expect(element.sightingData.timeZone).toBe("Europe/Paris")
    expect(element.sightingData.utcOffsetHours).toBe(1)
  })

  describe("a zone looked up from the place", () => {
    /** Answers "Europe/Paris" wherever it is asked, and counts how often it is. */
    const stubLookup = (element: SightingEditorElement) => {
      const zoneAt = vi.fn(async () => "Europe/Paris")
      ;(element as unknown as { timeZoneProvider: { zoneAt: typeof zoneAt } }).timeZoneProvider = { zoneAt }
      return zoneAt
    }
    const recording = (extra: object) => ({
      version: 5,
      time: "2025-12-30T16:10",
      place: { locations: [{ lat: 48.99, lng: 2.45 }] },
      timeline: { keyframes: [] },
      ...extra
    })

    const zoneField = (element: SightingEditorElement) => element.shadowRoot!.getElementById("timeZone") as HTMLSelectElement
    const warning = (element: SightingEditorElement) => element.shadowRoot!.getElementById("time-zone-warning")!

    it("asks the zone of a recording's place as it opens, and shows it for an offset it reads, without writing it", async () => {
      const element = await mount()
      const zoneAt = stubLookup(element)
      element.sightingData = recording({ utcOffsetHours: 1 }) as never
      await vi.waitFor(() => expect(zoneField(element).value).toBe("Europe/Paris"), { timeout: 3000 })

      expect(zoneAt).toHaveBeenCalledWith(48.99, 2.45)
      expect(element.sightingData.timeZone).toBeUndefined()
      expect(element.sightingData.utcOffsetHours).toBe(1)
      expect(warning(element).hidden).toBe(true)
      expect(zoneField(element).classList.contains("inconsistent")).toBe(false)
    })

    it("flags an offset its place's zone did not read that day, and leaves it as stated", async () => {
      const element = await mount()
      stubLookup(element)
      element.sightingData = recording({ utcOffsetHours: 0 }) as never
      await vi.waitFor(() => expect(warning(element).hidden).toBe(false), { timeout: 3000 })

      expect(warning(element).textContent).toContain("Europe/Paris")
      expect(warning(element).textContent).toContain("UTC+1")
      expect(offset(element).classList.contains("inconsistent")).toBe(true)
      expect(element.sightingData.utcOffsetHours).toBe(0)
      expect(element.sightingData.timeZone).toBeUndefined()
    })

    it("flags a stated zone that reads another hour than its place's, and keeps it", async () => {
      const element = await mount()
      stubLookup(element)
      element.sightingData = recording({ timeZone: "America/New_York", utcOffsetHours: -5 }) as never
      await vi.waitFor(() => expect(zoneField(element).classList.contains("inconsistent")).toBe(true), { timeout: 3000 })

      expect(zoneField(element).value).toBe("America/New_York")
      expect(element.sightingData.timeZone).toBe("America/New_York")
    })

    it("does not flag a zone of another name that read the same hour as its place's", async () => {
      const element = await mount()
      const zoneAt = stubLookup(element)
      element.sightingData = recording({ timeZone: "Europe/Brussels", utcOffsetHours: 1 }) as never
      await vi.waitFor(() => expect(zoneAt).toHaveBeenCalled(), { timeout: 3000 })
      await new Promise(resolve => setTimeout(resolve, 50))

      expect(warning(element).hidden).toBe(true)
    })

    it("does not write a zone into a recording that states neither just because it was opened", async () => {
      const element = await mount()
      const zoneAt = stubLookup(element)
      element.sightingData = recording({}) as never
      await vi.waitFor(() => expect(zoneAt).toHaveBeenCalled(), { timeout: 3000 })
      await new Promise(resolve => setTimeout(resolve, 50))

      expect(element.sightingData.timeZone).toBeUndefined()
      expect(element.sightingData.utcOffsetHours).toBeUndefined()
    })

    it("does not move a stated offset when the place is edited: what the author states outranks what a service infers", async () => {
      const element = await mount()
      stubLookup(element)
      element.sightingData = recording({ utcOffsetHours: 0 }) as never
      setInput(element, "lat", "47")
      await new Promise(resolve => setTimeout(resolve, 1500))

      expect(element.sightingData.utcOffsetHours).toBe(0)
      expect(element.sightingData.timeZone).toBeUndefined()
    })

    it("still looks the zone up for a recording that states neither, and derives the offset from it", async () => {
      const element = await mount()
      const zoneAt = stubLookup(element)
      element.sightingData = recording({}) as never
      setInput(element, "lat", "48.99")
      await vi.waitFor(() => expect(element.sightingData.timeZone).toBe("Europe/Paris"), { timeout: 3000 })

      expect(zoneAt).toHaveBeenCalled()
      expect(element.sightingData.utcOffsetHours).toBe(1)
    })
  })

  it("restores a loaded recording's zone", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      time: "1965-07-01T05:45",
      utcOffsetHours: 1,
      timeZone: "Europe/Paris",
      timeline: { keyframes: [] }
    }

    expect((element.shadowRoot!.getElementById("timeZone") as HTMLSelectElement).value).toBe("Europe/Paris")
  })
})

describe("the map of where the observer stood, in the editor", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  const stationary = (extra: object = {}) => ({
    version: 5,
    place: { locations: [{ lat: 48.99, lng: 2.45 }] },
    timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 20000, shapes: [] }] },
    observerTrack: {
      keyframes: [
        { t: 0, pose: { lat: 48.99, lng: 2.45, elevationM: 0, headingDeg: 95, pitchDeg: 28, fovDeg: 60 } },
        { t: 20000, pose: { lat: 48.99, lng: 2.45, elevationM: 0, headingDeg: 95, pitchDeg: 28, fovDeg: 60 } }
      ]
    },
    ...extra
  })
  const panelOf = (element: SightingEditorElement) =>
    (nestedUfo(element) as unknown as { shadowRoot: ShadowRoot }).shadowRoot.getElementById("observer-map-panel") as HTMLElement

  it("is not forced open for a recording that did not have it: what is edited is what is shown", async () => {
    const element = await mount()
    element.sightingData = stationary() as never
    expect(panelOf(element).hidden).toBe(true)
  })

  it("is open for a recording that asked for it", async () => {
    const element = await mount()
    element.sightingData = stationary({ observerMap: true }) as never
    expect(panelOf(element).hidden).toBe(false)
  })

  it("writes what the author leaves open or closed into the recording, so that a reader is shown the same", async () => {
    const element = await mount()
    element.sightingData = stationary() as never
    let changes = 0
    element.addEventListener("sightingchange", () => { changes++ })
    ;(nestedUfo(element) as unknown as { toggleObserverMap(): void }).toggleObserverMap()
    expect(element.sightingData.observerMap).toBe(true)
    expect(changes).toBeGreaterThan(0)
    ;(nestedUfo(element) as unknown as { toggleObserverMap(): void }).toggleObserverMap()
    expect(element.sightingData.observerMap).toBe(false)
  })

  it("says nothing of it for a recording the author never touched the map of", async () => {
    const element = await mount()
    element.sightingData = stationary() as never
    expect(element.sightingData.observerMap).toBeUndefined()
  })
})

describe("showing the next meteor", () => {
  /** The meteor the scene will report, wherever the button is asked to look. */
  const SOMEWHERE_IN_THE_SKY = { t: 5000, altitudeDeg: 42, azimuthDeg: 137 }

  async function armedWithAMeteor(): Promise<{
    element: SightingEditorElement
    ufo: { currentTime: number; durationSeconds?: number; playbackState: string; togglePlayPause: () => void }
    toggles: () => number
  }> {
    const element = await mount()
    const ufo = nestedUfo(element) as unknown as {
      currentTime: number
      durationSeconds?: number
      playbackState: string
      togglePlayPause: () => void
    }
    ufo.durationSeconds = 300
    const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as { meteorByRank: () => unknown }
    scene.meteorByRank = () => SOMEWHERE_IN_THE_SKY
    let toggled = 0
    ufo.togglePlayPause = () => {
      toggled++
    }
    return { element, ufo, toggles: () => toggled }
  }

  function clickShowMeteor(element: SightingEditorElement): void {
    const button = element.shadowRoot!.getElementById("show-meteor") as HTMLButtonElement
    // This mount has no date nor place, so the sky line leaves the button disabled; what is tested
    // here is what a click does once there is one to show.
    button.disabled = false
    button.click()
  }

  it("stops a running recording, so the streak is still there when the eye arrives", async () => {
    // The bug this exists for: a meteor is lit for about half a second. Seeking to one while the
    // recording keeps running lands on it and leaves it behind within a frame or two of the click —
    // which looks exactly like a button that does nothing, even though it aimed perfectly.
    const { element, ufo, toggles } = await armedWithAMeteor()
    Object.defineProperty(ufo, "playbackState", { get: () => "playing", configurable: true })
    clickShowMeteor(element)
    expect(toggles()).toBe(1)
    expect(ufo.currentTime).toBe(SOMEWHERE_IN_THE_SKY.t)
    expect((element.shadowRoot!.getElementById("heading") as HTMLInputElement).value).toBe("137")
    expect((element.shadowRoot!.getElementById("pitch") as HTMLInputElement).value).toBe("42")
  })

  it("leaves an already-stopped recording alone rather than starting it", async () => {
    // The trap on the other side: the pause is a toggle, so calling it unconditionally would set a
    // paused recording PLAYING and sweep straight past the meteor it was asked to show.
    const { element, ufo, toggles } = await armedWithAMeteor()
    Object.defineProperty(ufo, "playbackState", { get: () => "paused", configurable: true })
    clickShowMeteor(element)
    expect(toggles()).toBe(0)
    expect(ufo.currentTime).toBe(SOMEWHERE_IN_THE_SKY.t)
  })
})

describe("every weather control actually reaching the scene", () => {
  it("listens to every input the weather is read from", async () => {
    // The bug this exists for: an input left out of the listener list still WRITES its value — on
    // the NEXT edit of some other field — so the recording lags one change behind and a reader
    // moving one slider watches the sky not respond. That is how the ice-cloud slider shipped.
    //
    // Pinned structurally rather than behaviourally, and deliberately. Reading sightingData back
    // does not catch it (the getter rebuilds the weather from the inputs, so it always agrees with
    // them), and the readout refreshes through a different path, so both of those pass whether the
    // listener exists or not. What actually has to hold is this: the template marks every weather
    // input with a class, and every one of them has to be in the list the element listens to.
    const element = await mount()
    const shadow = element.shadowRoot!
    const inTemplate = [...shadow.querySelectorAll(".weather-field")].map(field => field.id).filter(Boolean)
    const listened = new Set(((element as unknown as { weatherFields: HTMLElement[] }).weatherFields ?? []).map(field => field.id))
    expect(inTemplate.length).toBeGreaterThan(5)
    for (const id of inTemplate) {
      expect(listened.has(id), `#${id} is a weather field the element never listens to`).toBe(true)
    }
  })
})

describe("the sky under an observation being edited", () => {
  function typeInto(element: SightingEditorElement, id: string, value: string): void {
    const field = element.shadowRoot!.getElementById(id) as HTMLInputElement
    field.value = value
    field.dispatchEvent(new Event("input", { bubbles: true }))
    field.dispatchEvent(new Event("change", { bubbles: true }))
  }

  it("works out the meteors again once the date and place have been typed in", async () => {
    // The bug every "je ne vois rien" came through. The fall was cached against the Sighting's
    // IDENTITY — and this element edits ONE instance in place, so the schedule computed before any
    // date or place existed (necessarily empty) survived every edit a reader could make. The sky
    // line, which recomputes from the shower tables directly, would then announce 146 meteors an
    // hour while the renderer held none and the button offering to show one stayed hidden.
    //
    // Typed field by field on purpose: assigning sightingData replaces the Sighting wholesale,
    // which changes its identity and hides the bug completely.
    const element = await mount()
    const button = element.shadowRoot!.getElementById("show-meteor") as HTMLButtonElement
    expect(button.disabled).toBe(true)
    // The Geminid peak over Provence — radiant 77 degrees up at 3 a.m., about 146 an hour.
    typeInto(element, "obs-time", "2023-12-14 03:00")
    typeInto(element, "lat", "43.8379")
    typeInto(element, "lng", "5.9822")
    typeInto(element, "durationSeconds", "300")
    await waitFor(() => !button.disabled)
    expect(button.disabled).toBe(false)
    // Either language: the test environment's own locale decides which, and the point here is that
    // the shower is named at all.
    expect(element.shadowRoot!.getElementById("sky-candidates")!.textContent).toMatch(/G[ée]minid/)
  })

  /** Provence, on the evening of 1 April 1997, which is Hale-Bopp at its own recorded peak — and
   * also the place four of this project's own case files stand in. The offset is typed rather than
   * left to the longitude, because an hour is a different sky. */
  function overProvence(element: SightingEditorElement, when: string, offsetHours: string): void {
    typeInto(element, "obs-time", when)
    typeInto(element, "utcOffsetHours", offsetHours)
    typeInto(element, "lat", "43.8379")
    typeInto(element, "lng", "5.9822")
  }

  function skyLine(element: SightingEditorElement): string {
    return element.shadowRoot!.getElementById("sky-candidates")!.textContent ?? ""
  }

  it("names the comet that really stood over that evening, and offers to look at it", async () => {
    const element = await mount()
    const button = element.shadowRoot!.getElementById("show-comet") as HTMLButtonElement
    expect(button.disabled).toBe(true)
    overProvence(element, "1997-04-01 21:00", "2")

    await waitFor(() => !button.disabled)
    expect(skyLine(element)).toMatch(/Hale-Bopp/)
    // Where it actually was: about 27 degrees up in the north-west, with some twenty degrees of
    // tail. Checked against JPL Horizons in test/engine/astronomy/Comets.test.ts.
    expect(skyLine(element)).toMatch(/\b27\b/)
    button.click()
    // Within a degree: the readout rounds, and the button aims from the ground elevation the
    // recorder has resolved rather than from the one a bare lookup would assume.
    expect(Number((element.shadowRoot!.getElementById("pitch") as HTMLInputElement).value)).toBeGreaterThan(26)
    expect(Number((element.shadowRoot!.getElementById("pitch") as HTMLInputElement).value)).toBeLessThan(29)
    const heading = Number((element.shadowRoot!.getElementById("heading") as HTMLInputElement).value)
    expect(heading).toBeGreaterThan(300)
    expect(heading).toBeLessThan(311)
  })

  it("names the compass point beside the heading field, and follows the field as it changes", async () => {
    const element = await mount()
    const unit = element.shadowRoot!.getElementById("heading-unit")!
    typeInto(element, "lat", "48.8566")
    typeInto(element, "lng", "2.3522")
    typeInto(element, "heading", "157")
    expect(unit.textContent).toMatch(/^° \(SSE\)$/)
    typeInto(element, "heading", "250")
    expect(unit.textContent).toMatch(/^° \((WSW|OSO)\)$/)
  })

  it("names the new star shining that night, and aims at it: V603 Aql over Paris, June 1918", async () => {
    const element = await mount()
    const button = element.shadowRoot!.getElementById("show-nova") as HTMLButtonElement
    expect(button.disabled).toBe(true)
    typeInto(element, "obs-time", "1918-06-10 23:30")
    typeInto(element, "utcOffsetHours", "1")
    typeInto(element, "lat", "48.8566")
    typeInto(element, "lng", "2.3522")

    await waitFor(() => !button.disabled)
    expect(skyLine(element)).toMatch(/1918/)
    button.click()
    const date = new Date("1918-06-10T22:30:00Z")
    const expected = Novae.brightestAt(date, { lat: 48.8566, lng: 2.3522, elevationM: 0 })!
    expect(expected.outburst.id).toBe("v603-aql-1918")
    expect(expected.position.altitudeDeg).toBeGreaterThan(10)
    // Within a degree: the button aims from the ground elevation the recorder resolved.
    expect(Math.abs(Number((element.shadowRoot!.getElementById("pitch") as HTMLInputElement).value) - expected.position.altitudeDeg)).toBeLessThan(1)
    expect(Math.abs(Number((element.shadowRoot!.getElementById("heading") as HTMLInputElement).value) - expected.position.azimuthDeg)).toBeLessThan(1)
  })

  it("says SN 1987A was there and below the horizon, and offers nothing to aim at, from Provence", async () => {
    const element = await mount()
    overProvence(element, "1987-05-20 23:00", "2")
    await waitFor(() => /1987A/.test(skyLine(element)))
    expect((element.shadowRoot!.getElementById("show-nova") as HTMLButtonElement).disabled).toBe(true)
  })

  it("says nothing about a nova outside its recorded light curve", async () => {
    const element = await mount()
    overProvence(element, "1918-06-01 23:00", "1")
    await waitFor(() => skyLine(element).length > 0)
    expect(skyLine(element)).not.toMatch(/1918/)
    expect((element.shadowRoot!.getElementById("show-nova") as HTMLButtonElement).disabled).toBe(true)
  })

  describe("real satellite passes", () => {
    /** Paris, 29 July 2025 at 23:05, two days after a Starlink launch: the case the demo shows. */
    function overParis(element: SightingEditorElement): void {
      typeInto(element, "obs-time", "2025-07-29 23:05")
      typeInto(element, "utcOffsetHours", "2")
      typeInto(element, "lat", "48.8566")
      typeInto(element, "lng", "2.3522")
    }

    /** A pass as SatellitePasses states one, peaking `seconds` after 21:05 UTC. */
    function pass(name: string, seconds: number, magnitude: number, extra: { kind?: "visual" | "starlink"; launch?: string } = {}) {
      const date = new Date(Date.UTC(2025, 6, 29, 21, 5, seconds))
      const object = { norad: 1, name, kind: extra.kind ?? "visual", launch: extra.launch, elements: {} as never, ageDays: 0.4 }
      const peak = { object, date, azimuthDeg: 297, altitudeDeg: 28, rangeKm: 560, heightKm: 265, sunlitFraction: 1, phaseAngleDeg: 60, magnitude }
      return { object, start: date, end: date, peak }
    }

    /** Stands in for the scene's archive answer, so no element set is fetched. */
    function withPasses(element: SightingEditorElement, passes: ReturnType<typeof pass>[]): void {
      const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as Record<string, unknown> & EventTarget
      Object.defineProperty(scene, "satelliteState", {
        configurable: true,
        get: () => ({ status: "ready", coverage: [{ kind: "starlink", status: "covered", from: "", to: "" }] })
      })
      scene.satellitePassesDuring = () => passes
      scene.dispatchEvent(new CustomEvent("satellites-change"))
    }

    const TRAIN = [
      pass("ARIANE 40 R/B", 80, 2.9),
      ...[0, 10, 20].map(offset => pass(`STARLINK-347${offset}`, 60 + offset, 3.2, { kind: "starlink", launch: "2025-07-27" })),
      pass("TOO FAINT", 90, 9)
    ]

    it("names the brightest satellite, when on the observer's clock, and the train it crossed with", async () => {
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("no network in tests"))
      const element = await mount()
      typeInto(element, "durationSeconds", "240")
      overParis(element)
      withPasses(element, TRAIN)
      const button = element.shadowRoot!.getElementById("show-satellite") as HTMLButtonElement
      await waitFor(() => /satellites crossed/.test(skyLine(element)))
      // Four, not five: the magnitude-9 pass was lit and above the horizon and nobody could see it.
      expect(skyLine(element)).toMatch(/4 satellites crossed this sky bright enough to be seen, the brightest ARIANE 40 R\/B/)
      expect(skyLine(element)).toMatch(/23:06:20|11:06:20/)
      expect(skyLine(element)).toMatch(/a train of 3 Starlinks launched on/)
      expect(button.disabled).toBe(false)
      button.click()
      expect(Number((element.shadowRoot!.getElementById("heading") as HTMLInputElement).value)).toBe(297)
      expect(Number((element.shadowRoot!.getElementById("pitch") as HTMLInputElement).value)).toBe(28)
      fetchSpy.mockRestore()
    })

    it("says so in French", async () => {
      const languages = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR", "fr"])
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("no network in tests"))
      const element = await mount()
      await waitFor(() => (element.shadowRoot!.getElementById("add-shape") as HTMLButtonElement).title === "Ajouter une forme")
      typeInto(element, "durationSeconds", "240")
      overParis(element)
      withPasses(element, TRAIN)
      await waitFor(() => /satellites ont traversé/.test(skyLine(element)))
      expect(skyLine(element)).toMatch(/le plus brillant ARIANE 40 R\/B/)
      expect(skyLine(element)).toMatch(/dont un train de 3 Starlink lancés le 27 juillet 2025/)
      expect((element.shadowRoot!.getElementById("show-satellite") as HTMLButtonElement).title).toBe("Montrer un satellite")
      fetchSpy.mockRestore()
      languages.mockRestore()
    })
  })

  it("says nothing about a comet that was still a telescopic smudge", async () => {
    // Valensole, 1 July 1965. Ikeya-Seki IS in the window — it reached perihelion that October and
    // became the brightest comet of the century — but on this date it was magnitude twelve and had
    // not even been discovered yet. A readout that named it would be offering a candidate no
    // observer could possibly have seen, which is the opposite of what this line is for.
    const element = await mount()
    overProvence(element, "1965-07-01 05:45", "1")
    await waitFor(() => skyLine(element).length > 0)

    expect(Comets.aroundDate(new Date("1965-07-01T04:45:00Z")).map(comet => comet.id)).toContain("ikeya-seki-1965")
    expect(skyLine(element)).not.toMatch(/Ikeya/)
    expect((element.shadowRoot!.getElementById("show-comet") as HTMLButtonElement).disabled).toBe(true)
  })

  it("says how close to the Sun a comet stood, and stops there", async () => {
    // Ikeya-Seki at noon on 21 October 1965: magnitude -9, thirty-six degrees up, and two degrees
    // from the Sun. An earlier version of this line concluded for the reader — "lost in its glare" —
    // and was wrong about the one comet it most mattered for: people really did see this one that
    // afternoon, by blocking the Sun with a hand, and the scene draws it because at magnitude -9 it
    // beats the daylight sky. The line states the geometry the reader needs and leaves the
    // conclusion to them.
    const element = await mount()
    overProvence(element, "1965-10-21 12:00", "1")
    await waitFor(() => /Ikeya/.test(skyLine(element)))

    expect(skyLine(element)).toMatch(/Sun|Soleil/)
    expect(skyLine(element)).not.toMatch(/tail|queue/)
  })

  it("keeps both candidates in one line when the sky had both", async () => {
    // Mid-October 1965 had the Orionids running and Ikeya-Seki in the morning sky. Two candidates
    // are two clauses of one statement about that sky, not two competing announcements.
    const element = await mount()
    overProvence(element, "1965-10-21 05:00", "1")
    await waitFor(() => /Ikeya/.test(skyLine(element)))

    expect(skyLine(element)).toMatch(/Orionid/)
    expect(skyLine(element).match(/Sky:|Ciel :/g)).toHaveLength(1)
  })
})

describe("how precisely the gaze fields read back", () => {
  it("shows degrees to a tenth, not to sixteen digits", async () => {
    // What a reader actually saw in the Orientation box after dragging the view:
    // "312.7835073245701". A field asking for degrees should not print a float's full mantissa —
    // and a tenth of a degree is about one pixel across this canvas, so nothing visible is lost.
    const element = await mount()
    const heading = element.shadowRoot!.getElementById("heading") as HTMLInputElement
    const pitch = element.shadowRoot!.getElementById("pitch") as HTMLInputElement
    element.sightingData = {
      version: 5,
      durationSeconds: 10,
      timeline: { keyframes: [] },
      weatherTrack: { keyframes: [] },
      observerTrack: {
        keyframes: [
          { t: 0, pose: { headingDeg: 312.7835073245701, pitchDeg: 61.13732147026157 } },
          { t: 10_000, pose: { headingDeg: 313.9112223334445, pitchDeg: 61.55566677788899 } }
        ]
      }
    } as never
    const ufo = element.shadowRoot!.querySelector("rr0-scene")!.shadowRoot!.querySelector("rr0-ufo") as unknown as { currentTime: number }
    ufo.currentTime = 5000
    expect(heading.value).toBe("313.3")
    expect(pitch.value).toBe("61.3")
  })
})

describe("SightingEditorElement account", () => {
  const field = <T extends HTMLElement>(element: SightingEditorElement, id: string): T =>
    element.shadowRoot!.getElementById(id) as T

  const type = (element: SightingEditorElement, id: string, value: string, event = "input"): void => {
    const input = field<HTMLInputElement | HTMLSelectElement>(element, id)
    input.value = value
    input.dispatchEvent(new Event(event))
  }

  it("writes who saw it and how the account travelled into the recording", async () => {
    // None of it is about the phenomenon, and until now a recording could state none of it — which
    // left Poher's credibility criteria and Ballester-Guasp's information quality uncomputable from
    // a file, by those methods' own definitions. See Account.
    const element = await mount()

    type(element, "observerAge", "38")
    type(element, "observerOccupation", "boulanger")
    type(element, "accountSource", "on-site", "change")
    type(element, "accountFollowedUp", "yes", "change")

    expect(element.sightingData.account).toEqual({
      observerAgeYears: 38,
      observerOccupation: "boulanger",
      source: "on-site",
      followedUp: true
    })
  })

  it("says nothing about a observer nobody described", async () => {
    const element = await mount()

    expect(element.sightingData.account).toBeUndefined()
  })

  it("offers no observer count, because a recording is one person's account", async () => {
    // Where other people stood is in the decor and is this observer's own belief about them, not a
    // census. Two observers write two recordings; it is the case that has several. See Account.
    const element = await mount()

    expect(element.shadowRoot!.getElementById("observerCount")).toBeNull()
  })

  it("keeps 'not followed up' apart from 'nobody said'", async () => {
    const element = await mount()

    type(element, "accountFollowedUp", "no", "change")
    expect(element.sightingData.account?.followedUp).toBe(false)

    type(element, "accountFollowedUp", "", "change")
    expect(element.sightingData.account).toBeUndefined()
  })

  it("shows back what a loaded recording states", async () => {
    const element = await mount()

    element.sightingData = {
      version: 5,
      timeline: { keyframes: [] },
      account: { observerAgeYears: 38, observerOccupation: "boulanger", source: "press" }
    }

    expect(field<HTMLInputElement>(element, "observerAge").value).toBe("38")
    expect(field<HTMLInputElement>(element, "observerOccupation").value).toBe("boulanger")
    expect(field<HTMLSelectElement>(element, "accountSource").value).toBe("press")
    // Absent, not "no": the recording says nothing about follow-up.
    expect(field<HTMLSelectElement>(element, "accountFollowedUp").value).toBe("")
  })
})

describe("SightingEditorElement assessment", () => {
  const nest = (element: SightingEditorElement): HTMLElement | null =>
    element.shadowRoot!.querySelector('.param-nest[data-group="assessment"]')

  it("nests what each assessor concluded in a chip of its own, after the recording's", async () => {
    // Its own nest and not a loose chip: the strip is what the recording states, and this is what
    // was made OF it. Same containment the observer and the decor already use.
    const element = await mount()

    await waitFor(() => nest(element) !== null)

    expect(nest(element)!.querySelector(".param-nest-label")!.textContent)
      .toBe(sightingEditorMessages_en.assessmentGroup)
    // Coverage's score, Ballester-Guasp's "to be assessed" while the account says nothing of how it was obtained, and Poher's note.
    expect([...nest(element)!.querySelectorAll<HTMLElement>(".param-chip")].map(chip => chip.dataset.field)).toEqual(["coverage", "ballester-guasp", "poher"])
    // Last, which is both its own run of the group and the right place to read it.
    const chips = [...element.shadowRoot!.getElementById("param-summary")!.children]
    expect(chips[chips.length - 1]).toBe(nest(element))
  })

  it("scores the account the way Ballester-Guasp do once it says how it was obtained, Q, Σ and Π in its tooltip", async () => {
    const element = await mount()
    const select = (id: string) => element.shadowRoot!.getElementById(id) as HTMLSelectElement
    const chip = () => nest(element)?.querySelector<HTMLElement>('.param-chip[data-field="ballester-guasp"]') ?? null
    await waitFor(() => nest(element) !== null)
    // No score while the account does not say how it was obtained, or its strangeness is not judged: to be assessed.
    expect(chip()!.textContent).toContain(sightingLabels_en.assessmentVerdicts["ballester-guasp.pending"])
    for (const [id, value] of [["accountSource", "interview"], ["strangeness-appearance", "yes"]]) {
      select(id).value = value
      select(id).dispatchEvent(new Event("change"))
    }
    // Read again after each change: waited for until it has read the last.
    await waitFor(() => /Σ 0\.14/.test(chip()?.title ?? ""))
    expect(chip()!.title).toMatch(/^Q 0\.80 × Σ 0\.14 × Π 0\.\d\d$/)
    expect(element.sightingData.account).toMatchObject({ source: "interview", strangeness: { appearance: true } })
    // What it still counts as 0 is marked as a field an author can fill.
    expect(select("strangeness-movement").classList.contains("wanted")).toBe(true)
  })

  it("states a reported trace by a tick of its kind, and keeps what its source says of the others", async () => {
    const element = await mount()
    const box = (kind: string) => element.shadowRoot!.getElementById(`physicalTrace-${kind}`) as HTMLInputElement
    const tick = (kind: string, checked: boolean) => {
      box(kind).checked = checked
      box(kind).dispatchEvent(new Event("change"))
    }
    tick("imprint", true)
    tick("burn", true)
    expect(element.sightingData.account?.physicalTraces).toEqual([{ id: "trace-imprint", kind: "imprint" }, { id: "trace-burn", kind: "burn" }])
    element.sightingData = { ...element.sightingData, account: { physicalTraces: [{ id: "hole", kind: "imprint", title: "A hole" }] } }
    expect(box("imprint").checked).toBe(true)
    expect(box("burn").checked).toBe(false)
    tick("soil", true)
    expect(element.sightingData.account?.physicalTraces).toEqual([{ id: "hole", kind: "imprint", title: "A hole" }, { id: "trace-soil", kind: "soil" }])
    tick("imprint", false)
    tick("soil", false)
    expect(element.sightingData.account?.physicalTraces).toBeUndefined()
  })

  it("says, in one line, what share of the questions the observer answered", async () => {
    // A chip is one line and half its value is the shape of it. What the figure cannot say — WHICH
    // questions went unanswered — is said by the marks on the fields that would answer them.
    const element = await mount()

    await waitFor(() => nest(element) !== null)
    const chip = nest(element)!.querySelector(".param-chip")!

    expect(chip.querySelector(".param-chip-label")!.textContent!.trim())
      .toBe(sightingEditorMessages_en.assessmentNames.coverage)
    expect(chip.querySelector(".param-chip-value")!.textContent).toBe("20%")
  })

  it("leads to the group the reading is about, so the figure can be acted on", async () => {
    const element = await mount()
    await waitFor(() => nest(element) !== null)

    ;(nest(element)!.querySelector(".param-chip") as HTMLButtonElement).click()

    expect(element.shadowRoot!.getElementById("group-observer")!.hidden).toBe(false)
  })

  it("marks the fields that would answer a question nothing answers", async () => {
    // A need shows where it can be met. Not `invalid`: nobody typed anything wrong, the observer
    // said nothing.
    const element = await mount()

    await waitFor(() => element.shadowRoot!.querySelectorAll(".wanted").length > 0)

    const wanted = [...element.shadowRoot!.querySelectorAll(".wanted")].map(e => e.id).filter(id => id !== "")
    expect(wanted).toContain("lat")
    // The VISIBLE one of the moment's two inputs. A moment is typed either as a native picker or as
    // EDTF text and only one of the pair is on screen; marking the hidden one showed nothing.
    expect(wanted).toContain("obs-time-native")
    expect(wanted).not.toContain("obs-time")
    // And nothing that already holds a value: "0" cloud cover and "none" for sound are answers, so
    // outlining them would tell a reader to fill in what is filled.
    expect(wanted).not.toContain("cloudCover")
    expect(wanted).not.toContain("soundKind")
    expect(element.shadowRoot!.getElementById("lat")!.title)
      .toBe(sightingEditorMessages_en.questionUnanswered)
  })

  it("counts exactly what a reader will find marked in that panel", async () => {
    // A number rather than a mark: "three" and "one" send somebody to different panels first. And
    // the number is the number of MARKS, so a badge is never a panel where nothing is highlighted.
    const element = await mount()

    await waitFor(() => element.shadowRoot!.querySelectorAll(".tab-badge:not([hidden])").length > 0)

    const shadow = element.shadowRoot!
    for (const tab of shadow.querySelectorAll<HTMLElement>(".group-tab")) {
      const badge = tab.querySelector<HTMLElement>(".tab-badge")!
      const panel = shadow.getElementById(tab.getAttribute("aria-controls")!)!
      const marked = panel.querySelectorAll(".wanted, .missing-required").length
      expect(badge.hidden ? 0 : Number(badge.textContent)).toBe(marked)
    }
  })

  it("counts a panel's marks on that panel's own tab, whatever the tab order", async () => {
    // The tabs were once matched to panels by a hand-kept list that the Pictures tab never made it
    // into: from there on every index was one off, and an empty recording's unanswered appearance
    // was counted on Pictures, which asks for nothing.
    const element = await mountEmpty()
    const shadow = element.shadowRoot!
    await waitFor(() => shadow.querySelector("#group-shape .wanted") !== null)

    const badgeOf = (panel: string) => shadow.querySelector<HTMLElement>(`.group-tab[aria-controls="group-${panel}"] .tab-badge`)
    expect(badgeOf("reference")?.hidden ?? true).toBe(true)
    expect(badgeOf("shape")!.hidden).toBe(false)
    expect(Number(badgeOf("shape")!.textContent)).toBe(shadow.querySelectorAll("#group-shape .wanted").length)
  })

  it("puts no badge on a panel whose gaps are answered by drawing or already defaulted", async () => {
    // Phenomenon's apparent size and place in the sky are drawn; the Sky's cloud cover and Sound's
    // kind already hold accepted values. Real gaps, counted in the coverage figure, with nothing in
    // the panel to point at — so no badge promising something to find.
    const element = await mount()
    await waitFor(() => element.shadowRoot!.querySelectorAll(".tab-badge:not([hidden])").length > 0)

    const badgeOf = (name: string) => [...element.shadowRoot!.querySelectorAll<HTMLElement>(".group-tab")]
      .find(t => t.querySelector("span")!.textContent === name)!.querySelector<HTMLElement>(".tab-badge")!
    for (const name of ["Phenomenon", "Sky", "Sound"]) {
      expect(badgeOf(name).hidden).toBe(true)
    }
  })

  it("unmarks a field once the recording answers its question", async () => {
    const element = await mount()
    await waitFor(() => element.shadowRoot!.getElementById("lat")!.classList.contains("wanted"))

    const shadow = element.shadowRoot!
    for (const [id, value] of [["lat", "48.288"], ["lng", "-4.29"]] as const) {
      const input = shadow.getElementById(id) as HTMLInputElement
      input.value = value
      input.dispatchEvent(new Event("input"))
    }

    await waitFor(() => !element.shadowRoot!.getElementById("lat")!.classList.contains("wanted"))
    expect(element.shadowRoot!.getElementById("lat")!.title).toBe("")
  })

  it("opens on the section that lacks the most", async () => {
    // Where the author has the most left to fill in, by the count each tab shows.
    const element = await mount()
    const shadow = element.shadowRoot!
    // For the assessment itself: the Date tab's count of the required duration comes before it.
    await waitFor(() => shadow.querySelectorAll(".wanted").length > 0)

    const marksOf = (tab: HTMLElement) => {
      const badge = tab.querySelector<HTMLElement>(".tab-badge")!
      return badge.hidden ? 0 : Number(badge.textContent)
    }
    const tabs = [...shadow.querySelectorAll<HTMLElement>(".group-tab")]
    const most = Math.max(...tabs.map(marksOf))
    const open = tabs.find(tab => tab.getAttribute("aria-expanded") === "true")!
    expect(most).toBeGreaterThan(0)
    expect(marksOf(open)).toBe(most)
  })

  it("leaves the section the author opened before the assessment arrived", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    shadow.querySelector<HTMLElement>('.group-tab[aria-controls="group-sound"]')!.click()
    await waitFor(() => shadow.querySelectorAll(".wanted").length > 0)

    expect(shadow.getElementById("group-sound")!.hidden).toBe(false)
  })


})

describe("SightingEditorElement missing-value marks", () => {
  const field = (element: SightingEditorElement, id: string): HTMLElement =>
    element.shadowRoot!.getElementById(id)!
  const tab = (element: SightingEditorElement, name: string): HTMLElement =>
    [...element.shadowRoot!.querySelectorAll<HTMLElement>(".group-tab")]
      .find(t => t.querySelector("span")!.textContent === name)!
  const badge = (element: SightingEditorElement, name: string): HTMLElement =>
    tab(element, name).querySelector(".tab-badge")!

  it("marks the one required blank differently from a question nobody answered", async () => {
    // Two marks, one vocabulary. Solid: the reconstruction cannot be computed without it. Dashed:
    // the account simply never said. Neither is input.invalid's red box, which means a value was
    // typed wrongly — here nothing was typed at all.
    const element = await mount()
    await waitFor(() => element.shadowRoot!.querySelectorAll(".wanted").length > 0)

    expect(field(element, "durationSeconds").classList.contains("missing-required")).toBe(true)
    expect(field(element, "durationSeconds").classList.contains("wanted")).toBe(false)
    expect(field(element, "lat").classList.contains("wanted")).toBe(true)
    expect(field(element, "lat").classList.contains("missing-required")).toBe(false)
  })

  it("shows a panel holding the required blank at full strength, and the rest faded", async () => {
    // Opacity rather than a second colour: the two are the same statement at two strengths, and a
    // reader should not have to learn a palette.
    const element = await mount()
    await waitFor(() => element.shadowRoot!.querySelectorAll(".tab-badge:not([hidden])").length > 0)

    expect(badge(element, "Date").classList.contains("optional")).toBe(false)
    expect(badge(element, "Witness").classList.contains("optional")).toBe(true)
  })

  it("lets the count follow the duration without waiting for another assessment", async () => {
    const element = await mount()
    // For the ASSESSMENT to have landed, not merely for the duration to be empty: the strength of
    // the badge is read off the duration and is right from the first frame, while its number needs
    // the assessment, and waiting on the wrong one of the two reads a count of zero.
    await waitFor(() => badge(element, "Date").textContent === "2")

    const duration = field(element, "durationSeconds") as HTMLInputElement
    duration.value = "270"
    duration.dispatchEvent(new Event("input"))

    expect(duration.classList.contains("missing-required")).toBe(false)
    // Faded at once, because that reads off the duration. The number still says 2 until the next
    // assessment comes back and drops "how long" from it, which is the honest thing for it to say:
    // nothing has re-counted yet.
    expect(badge(element, "Date").classList.contains("optional")).toBe(true)
    await waitFor(() => badge(element, "Date").textContent === "1")
  })
})

describe("SightingEditorElement missing-value marks, in detail", () => {
  const field = (element: SightingEditorElement, id: string): HTMLInputElement =>
    element.shadowRoot!.getElementById(id) as HTMLInputElement

  it("marks one gap once, even when two fields could answer it", async () => {
    // A length may be stated as a duration or as an end time. The duration carries the solid mark,
    // so dashing the end time would say the same absence a second time in a weaker hand.
    const element = await mount()
    // Waited on the ASSESSMENT and not on the solid mark: the latter is true from the first frame,
    // read straight off the empty field, while the dashes need the questions to have been counted.
    await waitFor(() => field(element, "obs-time-native").classList.contains("wanted"))

    expect(field(element, "durationSeconds").classList.contains("missing-required")).toBe(true)
    expect(field(element, "obs-end-time-native").classList.contains("wanted")).toBe(false)
  })

  it("leaves a field alone once it holds an accepted value", async () => {
    const element = await mount()
    await waitFor(() => element.shadowRoot!.querySelectorAll(".wanted").length > 0)

    expect(field(element, "cloudCover").value).toBe("0")
    expect(field(element, "cloudCover").classList.contains("wanted")).toBe(false)
    expect(field(element, "soundKind").value).toBe("none")
    expect(field(element, "soundKind").classList.contains("wanted")).toBe(false)
  })
})

describe("integrated cloud weather editor", () => {
  // Imports a large fixture and edits the weather through the whole editor: slow on a loaded runner, where the 30 s default timed it out once (CI of 0.97.0).
  it("edits at the playhead, preserves future weather, and round-trips individual clouds", async () => {
    const { default: fixture } = await import("../../public/demo-data/sky-test-clouds.json")
    const { fromSightingJson } = await import("../../src/engine/persistence/sightingJson.js")
    const element = await mount()
    element.sightingData = fixture as unknown as import("../../src/engine/persistence/sightingJson.js").SightingRecordingJson
    element.showWeatherEditor()
    const ufo = nestedUfo(element) as import("../../src/component/UfoElement.js").UfoElement
    const shadow = element.shadowRoot!
    const input = (id: string, value: string) => {
      const field = shadow.getElementById(id) as HTMLInputElement
      field.value = value
      field.dispatchEvent(new Event("input", { bubbles: true }))
    }
    ufo.currentTime = 30000
    expect((shadow.getElementById("cloud-scope") as HTMLSelectElement).value).toBe("instant")
    input("cloudLayer.coverage", "0")
    expect(ufo.sighting.weatherTrack.getInterpolatedWeatherAt(30000)!.cloudLayers![0].coverage).toBe(0)
    expect(ufo.sighting.weatherTrack.getInterpolatedWeatherAt(120000)!.cloudLayers![0].coverage).toBe(0.55)
    expect(ufo.sighting.weatherTrack.getInterpolatedWeatherAt(30000)!.windSpeed).toBe(12.5)
    const scope = shadow.getElementById("cloud-scope") as HTMLSelectElement
    scope.value = "observation"
    input("cloudLayer.coverage", "0")
    ;(shadow.getElementById("cloud-instance-add") as HTMLButtonElement).click()
    const addedCloudId = (shadow.getElementById("cloud-instance") as HTMLSelectElement).value
    input("cloudInstance.widthM", "2345")
    const restored = fromSightingJson(JSON.parse(JSON.stringify(element.sightingData)))
    for (const frame of restored.weatherTrack.allKeyframes) {
      expect(frame.weather.cloudLayers![0].coverage).toBe(0)
      expect(frame.weather.cloudLayers![0].instances!.find(instance => instance.id === addedCloudId)!.widthM).toBe(2345)
    }
    ufo.currentTime = 120000
    expect((shadow.getElementById("cloudLayer.coverage") as HTMLInputElement).value).toBe("0")
    ;(shadow.getElementById("cloud-instance") as HTMLSelectElement).value = addedCloudId
    ;(shadow.getElementById("cloud-instance") as HTMLSelectElement).dispatchEvent(new Event("change", { bubbles: true }))
    expect((shadow.getElementById("cloudInstance.widthM") as HTMLInputElement).value).toBe("2345")
    const { cloudOffsetAt } = await import("../../src/render3d/CloudMotion.js")
    const { resolveObserverPoseAt, resolveWeatherAt } = await import("../../src/engine/model/Sighting.js")
    const pose = resolveObserverPoseAt(ufo.sighting, 120000)!
    const layer = resolveWeatherAt(ufo.sighting, 120000).cloudLayers![0]
    const instance = layer.instances!.find(instance => instance.id === addedCloudId)!
    const offset = cloudOffsetAt(120000, ufo.sighting.weatherTrack, resolveWeatherAt(ufo.sighting, 0), resolveObserverPoseAt(ufo.sighting, 0), pose, layer.id)
    const east = instance.eastM - offset.x, north = instance.northM + offset.z
    const horizontal = Math.hypot(east, north)
    const up = instance.baseM + instance.thicknessM / 2 - (pose.elevationM ?? 0) - 1.6 - horizontal ** 2 / (2 * 6371000)
    const weatherBeforeAim = JSON.stringify(ufo.sighting.weatherTrack.toJSON())
    ;(shadow.getElementById("cloud-instance-point") as HTMLButtonElement).click()
    const aimed = resolveObserverPoseAt(ufo.sighting, 120000)!
    const heading = (Math.atan2(east, north) * 180 / Math.PI + 360) % 360
    expect(aimed.headingDeg).toBeCloseTo(Math.round(heading * 10) / 10)
    expect(aimed.pitchDeg).toBeCloseTo(Math.round(Math.atan2(up, horizontal) * 180 / Math.PI * 10) / 10)
    expect(JSON.stringify(ufo.sighting.weatherTrack.toJSON())).toBe(weatherBeforeAim)
    await new Promise(resolve => setTimeout(resolve, 100))
  }, 120_000)
  it("adds and removes layers and preserves an explicitly empty sky on export", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("cloud-layer-add") as HTMLButtonElement).click()
    const ufo = nestedUfo(element) as import("../../src/component/UfoElement.js").UfoElement
    expect(ufo.sighting.weatherTrack.getInterpolatedWeatherAt(0)!.cloudLayers).toHaveLength(1)
    ;(shadow.getElementById("cloud-layer-delete") as HTMLButtonElement).click()
    expect(ufo.sighting.weatherTrack.getInterpolatedWeatherAt(0)!.cloudLayers).toEqual([])
    expect(JSON.stringify(element.sightingData)).toContain('"cloudLayers":[]')
    await new Promise(resolve => setTimeout(resolve, 100))
  })
})

describe("SightingEditorElement and a observer's own interpretation", () => {
  it("draws the angles it edits, never the observer's bodies over them", async () => {
    const element = await mount()
    const body = { id: "craft", model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 100, width: 20, height: 10 } } }] }] }, interpretation: { bodies: [body] } } as never
    const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as { interpretation: unknown }
    expect(scene.interpretation).toBeUndefined()
  })
})

describe("SightingEditorElement bodies", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("draws the observer's bodies, beside the shapes' outlines, everywhere but in the Shapes part", async () => {
    const element = await mount()
    const interpretation = { title: "A craft", bodies: [{ id: "craft", explains: ["ufo-1"], model: { id: "ellipsoid" }, track: [{ t: 0, eastM: 0, northM: 50, onGround: true }] }] }
    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 100, y: 100, width: 20, height: 10 } } }] }] }, interpretation } as never
    const shadow = element.shadowRoot!
    const scene = shadow.querySelector("rr0-scene") as unknown as { interpretation?: unknown, compareAccount: boolean }
    const tab = (id: string, selector: string) => [...shadow.querySelectorAll<HTMLButtonElement>(selector)].find(t => t.getAttribute("aria-controls") === id)!
    expect(scene.interpretation).toBeUndefined()
    // The group's handle opens and closes it: opened here only if it is not already.
    if (shadow.getElementById("group-shape")!.hidden) tab("group-shape", ".group-tab").click()
    expect(scene.interpretation).toBeUndefined()
    element.openBodies()
    expect(scene.interpretation).toEqual(interpretation)
    // Its fields are a chunk of their own, fetched on this first opening.
    await waitFor(() => shadow.getElementById("body.title") !== null)
    expect(scene.compareAccount).toBe(true)
    // An edit of a body is drawn at once.
    const title = shadow.getElementById("body.title") as HTMLInputElement
    title.value = "The craft"
    title.dispatchEvent(new Event("input", { bubbles: true }))
    expect((scene.interpretation as typeof interpretation).bodies[0]).toMatchObject({ title: "The craft" })
    element.readingOf = undefined
    expect(scene.interpretation).toBeUndefined()
    expect(scene.compareAccount).toBe(false)
    // Another group is not where shapes are edited: the bodies stay drawn there.
    tab("group-temporal", ".group-tab").click()
    expect(scene.interpretation).toMatchObject({ bodies: [{ id: "craft" }] })
    expect(scene.compareAccount).toBe(true)
  })
})

describe("SightingEditorElement new recording", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("starts with no shape at all, and + adds the first one as Shape 1", async () => {
    const element = await mountEmpty()
    const shadow = element.shadowRoot!
    const picker = shadow.getElementById("source") as HTMLSelectElement
    expect(element.sightingData.timeline.keyframes.flatMap(k => k.shapes)).toEqual([])
    expect(picker.options).toHaveLength(0)
    ;(shadow.getElementById("add-shape-oval") as HTMLButtonElement).click()
    expect(element.sightingData.timeline.keyframes.flatMap(k => k.shapes.map(shape => shape.sourceId))).toEqual(["ufo-1"])
    expect([...picker.options].map(option => option.value)).toEqual(["ufo-1"])
  })

  it("keeps an appearance chosen before any shape for the next one, drawing nothing", async () => {
    const element = await mountEmpty()
    const shadow = element.shadowRoot!
    const color = shadow.getElementById("color") as HTMLInputElement
    color.value = "#ff0000"
    color.dispatchEvent(new Event("input"))
    color.dispatchEvent(new Event("change"))
    expect(element.sightingData.timeline.keyframes.flatMap(k => k.shapes)).toEqual([])
    ;(shadow.getElementById("add-shape-oval") as HTMLButtonElement).click()
    expect(element.sightingData.timeline.keyframes[0].shapes[0].shape.color).toBe("#ff0000")
  })
})

describe("SightingEditorElement body handles", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  async function withBody(): Promise<{ element: SightingEditorElement, canvas: HTMLCanvasElement }> {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, interpretation: { bodies: [{ id: "craft", model: { id: "ellipsoid" }, track: [{ t: 0, eastM: 0, northM: 50, onGround: true, sizeM: { widthM: 4, lengthM: 6, heightM: 2 } }] }] } }
    const shadow = element.shadowRoot!
    const tab = (id: string, selector: string) => [...shadow.querySelectorAll<HTMLButtonElement>(selector)].find(t => t.getAttribute("aria-controls") === id)!
    if (shadow.getElementById("group-shape")!.hidden) tab("group-shape", ".group-tab").click()
    element.openBodies()
    await waitFor(() => shadow.getElementById("body.title") !== null)
    const canvas = nestedUfo(element)!.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return { element, canvas }
  }

  function drag(canvas: HTMLCanvasElement, from: [number, number], to: [number, number]): void {
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: from[0], clientY: from[1] }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: to[0], clientY: to[1] }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: to[0], clientY: to[1] }))
  }

  const keyOf = (element: SightingEditorElement) => element.sightingData.interpretation!.bodies[0].track[0]

  it("sizes a body as a whole from a corner of its frame", async () => {
    const { element, canvas } = await withBody()
    // The frame runs from (288, 162) to (352, 198); its middle is (320, 180).
    drag(canvas, [352, 198], [384, 216])
    expect(keyOf(element).sizeM).toEqual({ widthM: 8, lengthM: 12, heightM: 4 })
  })

  it("stretches it level from a side, and raises it from the top", async () => {
    const { element, canvas } = await withBody()
    drag(canvas, [352, 180], [368, 180])
    expect(keyOf(element).sizeM).toEqual({ widthM: 6, lengthM: 9, heightM: 2 })
    drag(canvas, [320, 162], [320, 144])
    expect(keyOf(element).sizeM).toEqual({ widthM: 6, lengthM: 9, heightM: 4 })
  })

  it("turns it about the vertical from the rotation handle, as the pointer goes right", async () => {
    const { element, canvas } = await withBody()
    drag(canvas, [320, 138], [360, 138])
    expect(keyOf(element).attitude!.headingDeg).toBeGreaterThan(0)
    expect(keyOf(element).sizeM).toEqual({ widthM: 4, lengthM: 6, heightM: 2 })
  })

  it("pitches it up and rolls it from the rotation handle with Shift held, leaving its heading", async () => {
    const { element, canvas } = await withBody()
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 320, clientY: 136 }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 340, clientY: 106, shiftKey: true }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 340, clientY: 106, shiftKey: true }))
    const attitude = keyOf(element).attitude!
    expect(attitude.headingDeg).toBe(0)
    expect(attitude.pitchDeg).toBeGreaterThan(0)
    expect(attitude.rollDeg).toBeGreaterThan(0)
  })
})

describe("SightingEditorElement optics bounds", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("holds the one field to what it is showing: a field of view, not a focal length", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const field = shadow.getElementById("focalLength") as HTMLInputElement
    // A naked eye: the field states a field of view, which cannot reach a half-turn.
    expect(shadow.getElementById("unit-focal-length")!.textContent).toBe("°")
    expect(field.max).toBe("179")
    field.value = "1810.2"
    field.dispatchEvent(new Event("input", { bubbles: true }))
    expect(field.value).toBe("179")
    // An eye states its field itself: nothing to read beside it.
    expect(shadow.getElementById("focal-fov")!.textContent).toBe("")
  })

  it("reads out the field a device's own lens takes in, beside its millimetres", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const instrument = shadow.getElementById("instrument") as HTMLSelectElement
    instrument.value = "slr-35mm-50"
    instrument.dispatchEvent(new Event("change"))
    const field = shadow.getElementById("focalLength") as HTMLInputElement
    expect(shadow.getElementById("unit-focal-length")!.textContent).toBe("mm")
    // Fixed at 50 mm on 24x36: nothing to type, and 27° of field (its height) to read.
    expect(field.disabled).toBe(true)
    expect(field.max).toBe("2000")
    expect(shadow.getElementById("focal-fov")!.textContent).toBe("27° of field")
  })
})

describe("SightingEditorElement investigator's lines", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  const KML = `<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Enquête</name>
    <Placemark><name>Visée</name><LineString><coordinates>2.30,49.00,0 2.31,49.01,0</coordinates></LineString></Placemark>
    <Placemark><name>Clocher</name><Point><coordinates>2.32,49.02</coordinates></Point></Placemark></Document></kml>`

  async function importFile(element: SightingEditorElement, name: string, content: string): Promise<void> {
    const input = element.shadowRoot!.getElementById("trace-import-file") as HTMLInputElement
    const file = new File([content], name)
    Object.defineProperty(input, "files", { configurable: true, value: [file] })
    input.dispatchEvent(new Event("change"))
    // Read asynchronously, and slow on a shared Windows runner (a second was not always enough there).
    await vi.waitFor(() => expect(element.shadowRoot!.getElementById("trace-status")!.textContent).not.toBe(""), { timeout: 10000 })
  }

  it("adds what a KML file draws, credited to the file, and says how many", async () => {
    const element = await mount()
    await importFile(element, "lignes.kml", KML)
    const traces = element.sightingData.traces!
    expect(traces.map(trace => [trace.id, trace.kind, trace.title])).toEqual([["trace-1", "line", "Visée"], ["trace-2", "point", "Clocher"]])
    expect(traces[0]!.source).toBe("Enquête")
    expect(element.shadowRoot!.getElementById("trace-status")!.textContent).toBe("2 imported from lignes.kml.")
    expect([...(element.shadowRoot!.getElementById("trace") as HTMLSelectElement).options].map(option => option.textContent)).toEqual(["Visée (line)", "Clocher (place)"])
  })

  it("says so, and adds nothing, when the file holds no line or place", async () => {
    const element = await mount()
    await importFile(element, "vide.kml", `<kml xmlns="http://www.opengis.net/kml/2.2"><Document/></kml>`)
    expect(element.shadowRoot!.getElementById("trace-status")!.textContent).toBe(sightingEditorMessages_en.traceNone)
    expect(element.sightingData.traces).toBeUndefined()
  })

  it("renames a trace and deletes it", async () => {
    const element = await mount()
    await importFile(element, "lignes.kml", KML)
    const title = element.shadowRoot!.getElementById("traceTitle") as HTMLInputElement
    title.value = "Ligne de visée"
    title.dispatchEvent(new Event("input"))
    expect(element.sightingData.traces![0]!.title).toBe("Ligne de visée")
    element.shadowRoot!.getElementById("delete-trace")!.click()
    expect(element.sightingData.traces!.map(trace => trace.id)).toEqual(["trace-2"])
  })
})

describe("Phenomenon controls", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("follows the event when switching between an account and a reading with the panel open", async () => {
    const element = await mountEmpty()
    const root = element.shadowRoot!
    element.sightingData = { version: 5, timeline: { keyframes: [] } } as never
    if (root.getElementById("group-shape")!.hidden) root.querySelector<HTMLButtonElement>('[aria-controls="group-shape"]')!.click()
    expect(root.querySelector("#group-shape .subgroup-tab, #account-view, #shape-tabs")).toBeNull()
    const shapes = root.getElementById("shape-shapes")!
    expect(shapes.querySelector("#label-section-shapes")).toBeTruthy()
    expect(shapes.contains(root.getElementById("source"))).toBe(true)
    expect(shapes.contains(root.getElementById("reconstruction"))).toBe(false)
    for (const reading of [false, true, false]) {
      element.readingOf = reading ? element.sightingData : undefined
      expect(root.getElementById("shape-bodies")!.hidden).toBe(!reading)
      expect(root.getElementById("shape-shapes")!.hidden).toBe(reading)
      expect(root.getElementById("reconstruction-row")!.hidden).toBe(true)
      if (reading) await waitFor(() => !!root.getElementById("body-add"))
    }
  })

  it("opens a standalone reconstruction and returns to the shapes without changing the body", async () => {
    const element = await mountEmpty()
    const root = element.shadowRoot!
    const body = { id: "craft", model: { id: "disc" }, track: [{ t: 0, eastM: 0, northM: 30, altitudeAboveGroundM: 5 }] }
    element.sightingData = { version: 5, timeline: { keyframes: [] }, witnessReading: { bodies: [body] } } as never
    element.openBodies()
    await waitFor(() => !!root.getElementById("body-add"))
    expect(root.getElementById("shape-bodies")!.hidden).toBe(false)
    expect(root.getElementById("reconstruction-row")!.hidden).toBe(true)
    element.readingOf = undefined
    expect(root.getElementById("shape-shapes")!.hidden).toBe(false)
    expect(element.sightingData.witnessReading?.bodies[0].id).toBe("craft")
  })
})

describe("SightingEditorElement header", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("offers no Save until something is changed, and says nothing else of whether it is saved", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    expect(root.querySelector(".editor-state")).toBeNull()
    expect((root.getElementById("save") as HTMLButtonElement).disabled).toBe(true)
  })

  it("goes when another editor holds this one, which says what is open, saves it, and puts Undo and Redo where it wants", async () => {
    const element = await mount() as unknown as HTMLElement & { embedded: boolean, historyControls: HTMLElement }
    element.embedded = true
    expect(element.shadowRoot!.getElementById("editor-head")!.hidden).toBe(true)
    const controls = element.historyControls
    expect([...controls.querySelectorAll("button")].map(button => button.id)).toEqual(["undo", "redo"])
    const holder = document.createElement("div")
    holder.append(controls)
    expect(holder.querySelector("#undo")).not.toBeNull()
  })

  it("lays the tracks out under the scene, and folds them back", async () => {
    const root = (await mount()).shadowRoot!
    const toggle = root.getElementById("toggle-tracks") as HTMLButtonElement
    toggle.click()
    expect(root.getElementById("timeline-tracks")!.hidden).toBe(false)
    expect(root.querySelector(".scene-card")!.hasAttribute("data-tracks")).toBe(true)
    expect(root.querySelectorAll("#timeline-tracks .track-name")).toHaveLength(4)
    toggle.click()
    expect(root.getElementById("timeline-tracks")!.hidden).toBe(true)
  })

  it("opens each section on its fields, what it is for said by its chip when pointed at", async () => {
    const root = (await mount()).shadowRoot!
    expect(root.querySelector("#group-shape > .panel-head")).toBeNull()
    expect((root.querySelector('[aria-controls="group-shape"]') as HTMLElement).title).not.toBe("")
  })
})

describe("SightingEditorElement witness error model", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  function setInput(shadow: ShadowRoot, id: string, value: string): void {
    const input = shadow.getElementById(id) as HTMLInputElement
    input.value = value
    input.dispatchEvent(new Event("input", { bubbles: true }))
  }

  it("marks the basis of the values whose error the studies measured, and says the law of each under it", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    for (const id of ["heading", "apparentWidth"]) expect(root.getElementById(id)!.closest("label")!.querySelector(".basis-mark")).not.toBeNull()
    setInput(root, "heading", "120")
    expect(root.getElementById("heading")!.closest("label")!.querySelector(".law")!.textContent).toContain("45")
  })

  it("marks the basis of the other values the witness gave, the shape's look and the gaze's tilt, with no law under them", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    root.getElementById("add-shape")!.click()
    const label = root.getElementById("color")!.closest("label")!
    expect(label.querySelector(".basis-label > rr0-input-basis")).not.toBeNull()
    expect(root.getElementById("pitch")!.closest("label")!.querySelector(".basis-label > rr0-input-basis")).not.toBeNull()
    label.querySelector("rr0-input-basis")!.dispatchEvent(new CustomEvent("basischange", { detail: { entry: { basis: "assumed", rationale: "the photo" } } }))
    const sighting = (element as unknown as { ufoElement: { sighting: { provenance: { paths(): string[] } } } }).ufoElement.sighting
    expect(sighting.provenance.paths().some(path => /^timeline\.keyframes\.\d+\.shapes\.\d+\.shape\.color$/.test(path))).toBe(true)
    expect(label.dataset.basis).toBe("assumed")
    expect(label.querySelector(".law")!.textContent).toBe("")
  })

  it("links a passage to the value clicked while pointing, and gives up on Escape", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    root.getElementById("add-shape")!.click()
    const sighting = (element as unknown as { ufoElement: { sighting: { provenance: { paths(): string[], at(path: string): { basis: string, source?: unknown } | undefined } } } }).ufoElement.sighting
    // Given up: nothing is linked, and the banner goes.
    const givenUp = element.pointSource({ said: { segment: 1 } }, "“green”")
    expect(root.getElementById("point-banner")!.hidden).toBe(false)
    expect(root.getElementById("color")!.closest("label")!.querySelector("rr0-input-basis")!.hasAttribute("data-pointing")).toBe(true)
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
    expect(await givenUp).toBeUndefined()
    expect(root.getElementById("point-banner")!.hidden).toBe(true)
    expect(root.getElementById("color")!.closest("label")!.querySelector("rr0-input-basis")!.hasAttribute("data-pointing")).toBe(false)
    // Pointed at: the click on the field's label links it, and edits nothing.
    const linked = element.pointSource({ said: { segment: 2 } }, "“green”")
    const label = root.getElementById("color")!.closest("label")!
    label.click()
    expect(await linked).toBe(label.querySelector(".basis-label")!.firstChild!.textContent!.trim())
    const path = sighting.provenance.paths().find(candidate => candidate.endsWith(".shape.color"))!
    expect(sighting.provenance.at(path)).toMatchObject({ basis: "stated", source: { said: { segment: 2 } } })
    expect(root.getElementById("point-text")!.textContent).toContain(label.querySelector(".basis-label")!.firstChild!.textContent!.trim())
  })

  it("keeps the witness's Moon gauge in the account, and makes their size factor individual", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const moon = root.querySelector<HTMLInputElement>(".moon-side input")!
    moon.value = "1.56"
    moon.dispatchEvent(new Event("change"))
    expect(element.sightingData.account?.conditions?.moonShownDeg).toBe(1.56)
    expect(root.querySelector(".moon-side .note")!.textContent).toContain("×3")
    // Another field of the account typed afterwards keeps it.
    setInput(root, "observerAge", "40")
    expect(element.sightingData.account?.conditions?.moonShownDeg).toBe(1.56)
  })
})

describe("SightingEditorElement night sky from the atlas", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  // The atlas gives back the figure the file already holds as derived: opening the file must not rewrite what the file says of it (its
  // rationale in two languages became the atlas's one line in English, and an untouched recording looked changed).
  it("keeps a file's own rationale for the figure the atlas gives again", async () => {
    const element = await mountEmpty()
    const rationale = { en: "The atlas, at the garden", fr: "L'atlas, au jardin" }
    element.sightingData = {
      version: 5,
      time: "2015-07-12T00:45",
      place: { locations: [{ lat: 50.6, lng: 4.1 }] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 50.6, lng: 4.1, elevationM: 0, headingDeg: 215, pitchDeg: 0, fovDeg: 60 } }] },
      timeline: { keyframes: [] },
      lightPollution: { value: 20.05, basis: "derived", rationale }
    } as unknown as import("../../src/engine/persistence/sightingJson.js").SightingRecordingJson
    const editor = element as unknown as {
      lightPollutionProvider: unknown, lookUpLightPollution(): Promise<void>, fileText(): string,
      ufoElement: { sighting: { lightPollution?: number, provenance: { at(path: string): { rationale?: unknown } | undefined } } }
    }
    editor.lightPollutionProvider = {
      year: 2014, citation: "Falchi et al. 2016",
      lookUp: () => Promise.resolve({ status: "found", lightPollution: 20.05, artificialMcdPerM2: 0.858, lat: 50.6, lng: 4.1 })
    }
    const before = editor.fileText()
    await editor.lookUpLightPollution()
    expect(editor.ufoElement.sighting.provenance.at("lightPollution")?.rationale).toEqual(rationale)
    expect(editor.fileText()).toBe(before)
    // Another figure is the atlas's to say, with its own rationale.
    editor.lightPollutionProvider = {
      year: 2014, citation: "Falchi et al. 2016",
      lookUp: () => Promise.resolve({ status: "found", lightPollution: 19.5, artificialMcdPerM2: 1.4, lat: 50.6, lng: 4.1 })
    }
    await editor.lookUpLightPollution()
    expect(editor.ufoElement.sighting.lightPollution).toBe(19.5)
    expect(String(editor.ufoElement.sighting.provenance.at("lightPollution")?.rationale)).toContain("Falchi et al. 2016")
  })
})
