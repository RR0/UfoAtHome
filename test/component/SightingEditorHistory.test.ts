import { describe, expect, it, beforeAll, vi } from "vitest"
import { register, ELEMENT_NAME } from "../../src/component/SightingEditorElement.js"
import type { SightingEditorElement } from "../../src/component/SightingEditorElement.js"
import type { WeatherProvider } from "../../src/engine/weather/WeatherProvider.js"
import type { Surroundings, SurroundingsProvider } from "../../src/render3d/terrain/SurroundingsProvider.js"
import * as woodland from "../../src/render3d/terrain/snapshot/WoodlandSnapshot.js"
import { Scene } from "../render3d/terrain/Scene.js"

register()

/*
 * Deleting scenery, and taking back what was edited. Apart from SightingEditorElement.test.ts, whose jsdom worker
 * already uses about 4 GB of the 4 GB the CI gives Node: more tests there take it over (heap out of memory), where
 * here they cost a fresh worker.
 */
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
    // be the same one. Plain no-ops, not vi.fn(): vitest keeps every mock it ever made, and the `this` each
    // was called on (here the context, so its canvas and the editor around it), for the life of the worker.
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
  // needed by every other describe block's await mount().
  globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  // jsdom has no ResizeObserver — SceneElement.connectedCallback() (also nested now) uses one to
  // track its canvas size.
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver
})

/** No meteorological record: the suite never reaches the network (see SightingEditorElement.test.ts). */
const NO_RECORD_PROVIDER: WeatherProvider = { getWeather: () => Promise.resolve(undefined) }

/** An editor holding one shape, as an author would add it with +. */
async function mount(): Promise<SightingEditorElement> {
  const element = document.createElement(ELEMENT_NAME) as SightingEditorElement
  element.weatherProvider = NO_RECORD_PROVIDER
  document.body.appendChild(element)
  ;(element.shadowRoot!.getElementById("add-shape-oval") as HTMLButtonElement).click()
  await element.ready
  return element
}

async function waitFor(check: () => boolean, timeoutMs = 20000): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error("waitFor timed out")
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

function addBuildings(element: SightingEditorElement, count: number): void {
  const add = element.shadowRoot!.getElementById("option-decor-building") as HTMLButtonElement
  for (let i = 0; i < count; i++) add.click()
}

function openEnvironment(element: SightingEditorElement): void {
  const tab = [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")].find(candidate => candidate.getAttribute("aria-controls") === "group-decor")!
  tab.click()
}

describe("historical scenery", () => {
  it("can restore a deleted adopted way after saving and reopening", async () => {
    const element = await mount()
    const road = { id: "route-1", kind: "road" as const, title: "Road", wayId: "osm-17", eastM: 2, northM: 4, headingDeg: 0, lit: false }
    element.sightingData = { ...element.sightingData, decor: [road] }
    openEnvironment(element)
    const root = element.shadowRoot!
    ;(root.getElementById("delete-decor") as HTMLButtonElement).click()
    expect(element.sightingData.decor).toHaveLength(0)
    expect(element.sightingData.decorRemovals?.[0].wayId).toBe("osm-17")
    element.sightingData = JSON.parse(JSON.stringify(element.sightingData))
    expect(root.getElementById("decor-removed")!.hidden).toBe(false)
    root.querySelector<HTMLButtonElement>("#decor-removed button")!.click()
    expect(element.sightingData.decor![0]).toMatchObject(road)
    expect(element.sightingData.decorRemovals).toBeUndefined()
  })

  it("dates and sources the selected object, reloads it and can release it", async () => {
    const element = await mount()
    openEnvironment(element)
    addBuildings(element, 1)
    const root = element.shadowRoot!
    const input = (id: string) => root.getElementById("decor-history-" + id) as HTMLInputElement
    const save = () => input("save").click()
    input("date").value = "2012-02-30"
    input("source").value = "Site photograph"
    save()
    expect(element.sightingData.decor![0].historicalCorrection).toBeUndefined()
    input("date").value = "2012-06"
    input("source-date").value = "2026-12-03"
    input("source").value = "  "
    save()
    expect(element.sightingData.decor![0].historicalCorrection).toBeUndefined()
    input("source").value = "Site photograph"
    save()
    const saved = { date: "2012-06", source: "Site photograph", sourceDate: "2026-12-03" }
    expect(element.sightingData.decor![0].historicalCorrection).toEqual(saved)
    element.sightingData = JSON.parse(JSON.stringify(element.sightingData))
    expect(element.sightingData.decor![0].historicalCorrection).toEqual(saved)
    expect(input("source").value).toBe(saved.source)
    input("remove").click()
    expect(element.sightingData.decor![0].historicalCorrection).toBeUndefined()
    expect(element.sightingData.decor).toHaveLength(1)
  })
})

describe("deleting scenery", () => {
  it("deletes at once from the bin, with nothing asked, and undo puts it back", async () => {
    const element = await mount()
    addBuildings(element, 2)
    const shadow = element.shadowRoot!
    const bin = shadow.getElementById("delete-decor") as HTMLButtonElement
    bin.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }))
    await new Promise(resolve => setTimeout(resolve, 50))
    bin.click()
    expect(element.sightingData.decor ?? []).toHaveLength(1)
    const undo = shadow.getElementById("undo") as HTMLButtonElement
    await waitFor(() => !undo.disabled)
    undo.click()
    expect(element.sightingData.decor ?? []).toHaveLength(2)
  })

  it("is deleted by the Delete key and by Backspace when it is the scenery being edited", async () => {
    for (const key of ["Delete", "Backspace"]) {
      const element = await mount()
      addBuildings(element, 2)
      openEnvironment(element)
      element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true }))
      expect(element.sightingData.decor ?? [], key).toHaveLength(1)
    }
  })

  it("leaves the shapes alone when the key is pressed over the scenery", async () => {
    const element = await mount()
    addBuildings(element, 1)
    openEnvironment(element)
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, composed: true }))
    expect(element.sightingData.decor ?? []).toHaveLength(0)
    expect(element.sightingData.timeline.keyframes.length).toBeGreaterThan(0)
  })

  it("leaves the scenery alone when the key is pressed over a shape", async () => {
    const element = await mount()
    addBuildings(element, 1)
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, composed: true }))
    expect(element.sightingData.decor ?? []).toHaveLength(1)
  })
})

describe("undo and redo", () => {
  /** The step that is taken once the form has been quiet for a moment (see SightingEditorElement.scheduleHistoryRecord). */
  async function edited(element: SightingEditorElement, change: () => void): Promise<void> {
    const shadow = element.shadowRoot!
    // The press that comes before any change: it is what takes the recording as it stood.
    shadow.getElementById("add-decor-building")!.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }))
    const undo = shadow.getElementById("undo") as HTMLButtonElement
    await new Promise(resolve => setTimeout(resolve, 50))
    change()
    await waitFor(() => !undo.disabled)
  }

  it("starts with nothing to take back, and takes back the last change, then puts it back", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const undo = shadow.getElementById("undo") as HTMLButtonElement
    const redo = shadow.getElementById("redo") as HTMLButtonElement
    expect(undo.disabled).toBe(true)
    expect(redo.disabled).toBe(true)
    await edited(element, () => addBuildings(element, 1))
    expect(element.sightingData.decor ?? []).toHaveLength(1)
    expect(redo.disabled).toBe(true)

    undo.click()
    expect(element.sightingData.decor ?? []).toHaveLength(0)
    expect(redo.disabled).toBe(false)
    redo.click()
    expect(element.sightingData.decor ?? []).toHaveLength(1)
  })

  it("answers Ctrl+Z and Ctrl+Shift+Z on the editor, but leaves the keys to a field that has its own", async () => {
    const element = await mount()
    await edited(element, () => addBuildings(element, 1))
    const key = (init: KeyboardEventInit, target: EventTarget = element) =>
      target.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, composed: true, ...init }))
    const field = element.shadowRoot!.getElementById("decorBase.title") as HTMLInputElement
    key({ key: "z", ctrlKey: true }, field)
    expect(element.sightingData.decor ?? []).toHaveLength(1)
    key({ key: "z", ctrlKey: true })
    expect(element.sightingData.decor ?? []).toHaveLength(0)
    key({ key: "z", ctrlKey: true, shiftKey: true })
    expect(element.sightingData.decor ?? []).toHaveLength(1)
  })

  it("forgets the history when another recording is loaded", async () => {
    const element = await mount()
    const undo = element.shadowRoot!.getElementById("undo") as HTMLButtonElement
    await edited(element, () => addBuildings(element, 1))
    expect(undo.disabled).toBe(false)
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true, json: () => Promise.resolve({ version: 5, timeline: { keyframes: [] }, decor: [] })
    }) as unknown as typeof fetch
    ;(element.shadowRoot!.getElementById("import-url") as HTMLInputElement).value = "https://example.org/other.json"
    ;(element.shadowRoot!.getElementById("import-url-button") as HTMLButtonElement).click()
    await waitFor(() => (element.sightingData.decor ?? []).length === 0)
    expect(undo.disabled).toBe(true)
  })
})

describe("the scenery taken from a survey of the place", () => {
  /** A survey that has found this, wherever it is asked. */
  function surveyOf(found: Surroundings): SurroundingsProvider {
    return {
      id: "test-lidar", name: "Test LiDAR", attribution: "© test", creditUrl: "https://survey.test/", contemporary: true,
      covers: () => true, getSurroundings: async () => found
    }
  }

  function placeAt(element: SightingEditorElement, lat: string, lng: string): void {
    for (const [id, value] of [["lat", lat], ["lng", lng]]) {
      const input = element.shadowRoot!.getElementById(id) as HTMLInputElement
      input.value = value
      input.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
    }
  }

  const FOUND: Surroundings = Scene.of(
    [{ eastM: 8.5, northM: 15.5, heightM: 13.8, widthM: 12.5 }, { eastM: -53, northM: -55.5, heightM: 19.9, widthM: 15.1 }],
    [{ eastM: 30, northM: -12, widthM: 14, lengthM: 8, heightM: 7.4, headingDeg: 40 }]
  )

  it("stores dated canopy alongside the local survey and discards late answers after None", async () => {
    const grid = { lat: 49.1049, lng: -1.0754, cellM: 10, year: 2017, source: "Sentinel-2 2017", rows: ["64"] }
    const fetch = vi.spyOn(woodland, "freezeWoodland").mockResolvedValue([grid])
    const key = "rr0-sighting-editor.surroundings"
    localStorage.removeItem(key)
    try {
      const element = await mount()
      element.surroundingsProvider = surveyOf(FOUND)
      const shadow = element.shadowRoot!
      const select = shadow.getElementById("scenery-source") as HTMLSelectElement
      await waitFor(() => select.options.length > 1)
      placeAt(element, "49.1049", "-1.0754")
      await waitFor(() => !!element.sightingData.snapshots?.woodland)
      expect(element.sightingData.snapshots?.woodland).toMatchObject(grid)
      expect(shadow.getElementById("woodland-status")!.textContent).toContain(grid.source)
      expect(fetch.mock.calls[0][0]).toEqual([{ lat: grid.lat, lng: grid.lng, radiusM: 900 }])
      let release!: () => void
      fetch.mockImplementationOnce(() => new Promise(resolve => { release = () => resolve([grid]) }))
      select.value = "ign-bd-topo"
      select.dispatchEvent(new Event("change"))
      await waitFor(() => !!release)
      select.value = "none"
      select.dispatchEvent(new Event("change"))
      release()
      await new Promise(resolve => setTimeout(resolve, 10))
      expect(element.sightingData.snapshots?.woodland).toBeUndefined()
    } finally {
      fetch.mockRestore()
      localStorage.removeItem(key)
    }
  })

  it("puts the trees and buildings of the place into the scenery when the author gives the recording a place, without being asked, and undo takes them away", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    element.surroundingsProvider = surveyOf(FOUND)
    // The author's hand is on the field: the history is armed, as it is by any pointer or key that edits the form.
    shadow.getElementById("lat")!.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }))
    placeAt(element, "49.1049", "-1.0754")
    await waitFor(() => (element.sightingData.decor ?? []).length === 3)
    const decor = element.sightingData.decor!
    expect(decor.map(object => object.kind)).toEqual(["tree", "tree", "building"])
    expect(decor.every(object => object.origin === "test-lidar")).toBe(true)
    expect(decor[0].sizeM).toEqual({ widthM: 12.5, lengthM: 12.5, heightM: 13.8 })
    expect(shadow.getElementById("scenery-status")!.textContent).toContain("trees 2, buildings 1")
    expect(element.sightingData.sources?.some(source => source.url === "https://survey.test/")).toBe(true)
    const undo = shadow.getElementById("undo") as HTMLButtonElement
    await waitFor(() => !undo.disabled)
    undo.click()
    expect(element.sightingData.decor ?? []).toHaveLength(0)
  })

  it("leaves a place alone that is not an author's doing: no survey is asked for a recording that is loaded", async () => {
    const element = await mount()
    element.surroundingsProvider = surveyOf(FOUND)
    // A recording is loaded where it stands: its own scenery, whatever it is, is its own.
    element.sightingData = { ...element.sightingData, place: { locations: [{ lat: 49.1049, lng: -1.0754 }] } }
    await new Promise(resolve => setTimeout(resolve, 1200))
    expect(element.sightingData.decor ?? []).toHaveLength(0)
  })

  it("says a recording loaded where it stands with no scenery of a survey takes none, and one with some takes the survey it came from", async () => {
    const KEY = "rr0-sighting-editor.surroundings"
    localStorage.removeItem(KEY)
    try {
      const element = await mount()
      const select = element.shadowRoot!.getElementById("scenery-source") as HTMLSelectElement
      await waitFor(() => select.options.length > 1)
      element.surroundingsProvider = surveyOf(FOUND)
      element.sightingData = { ...element.sightingData, place: { locations: [{ lat: 49.1049, lng: -1.0754 }] } }
      expect(select.value).toBe("none")
      expect((element.shadowRoot!.getElementById("scenery-radius-row") as HTMLElement).hidden).toBe(true)
      const building = { id: "b1", kind: "building", eastM: 10, northM: 0, origin: "osm-buildings" }
      element.sightingData = { ...element.sightingData, decor: [building] } as typeof element.sightingData
      expect(select.value).toBe("osm-buildings")
      // What the browser remembers is left as it was: the recording says what it takes, not the reader's preference.
      expect(localStorage.getItem(KEY)).toBeNull()
    } finally {
      localStorage.removeItem(KEY)
    }
  })

  it("offers the surveys of the registry, and none, takes the first by default, and remembers what the author chose: none asks nothing, another asks at once for the place", async () => {
    const KEY = "rr0-sighting-editor.surroundings"
    localStorage.removeItem(KEY)
    try {
      const element = await mount()
      const select = element.shadowRoot!.getElementById("scenery-source") as HTMLSelectElement
      // The registry is loaded in the background: the choice is there a moment after the editor.
      await waitFor(() => select.options.length > 1)
      expect([...select.options].map(option => option.value)).toEqual(["none", "ign-lidar-topo", "ign-lidar-hd", "ign-bd-topo", "osm-buildings", "file"])
      expect([...select.options].map(option => option.textContent)).toEqual(["None (all by hand)", "IGN LiDAR HD + BD TOPO", "IGN LiDAR HD", "IGN BD TOPO", "OpenStreetMap buildings", "File"])
      expect(select.value).toBe("ign-lidar-topo")
      select.value = "none"
      select.dispatchEvent(new Event("change", { bubbles: true, composed: true }))
      expect(localStorage.getItem(KEY)).toBe("none")
      element.surroundingsProvider = surveyOf(FOUND)
      placeAt(element, "49.1049", "-1.0754")
      await new Promise(resolve => setTimeout(resolve, 1200))
      expect(element.sightingData.decor ?? []).toHaveLength(0)
      // A page opened later finds it as it was left.
      const later = (await mount()).shadowRoot!.getElementById("scenery-source") as HTMLSelectElement
      await waitFor(() => later.options.length > 1)
      expect(later.value).toBe("none")
      // Another survey than none is asked at once for the place the recording stands at.
      select.value = "ign-bd-topo"
      select.dispatchEvent(new Event("change", { bubbles: true, composed: true }))
      await waitFor(() => (element.sightingData.decor ?? []).length === 3)
      expect(localStorage.getItem(KEY)).toBe("ign-bd-topo")
    } finally {
      localStorage.removeItem(KEY)
    }
  })

  it("keeps the scenery the file says, asks no survey as the place changes, and leaves the survey the browser remembers as it was", async () => {
    const KEY = "rr0-sighting-editor.surroundings"
    localStorage.removeItem(KEY)
    try {
      const element = await mount()
      const shadow = element.shadowRoot!
      const select = shadow.getElementById("scenery-source") as HTMLSelectElement
      await waitFor(() => select.options.length > 1)
      element.surroundingsProvider = surveyOf(FOUND)
      shadow.getElementById("lat")!.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }))
      placeAt(element, "49.1049", "-1.0754")
      await waitFor(() => (element.sightingData.decor ?? []).length === 3)
      select.value = "file"
      select.dispatchEvent(new Event("change", { bubbles: true, composed: true }))
      expect(element.sightingData.snapshots?.decor).toEqual({})
      expect(localStorage.getItem(KEY)).toBeNull()
      expect(shadow.getElementById("scenery-file-link")!.hidden).toBe(false)
      element.surroundingsProvider = surveyOf({ trees: [], buildings: [], bridges: [], lines: [] })
      placeAt(element, "49.2049", "-1.1754")
      await new Promise(resolve => setTimeout(resolve, 1200))
      expect(element.sightingData.decor ?? []).toHaveLength(3)
    } finally {
      localStorage.removeItem(KEY)
    }
  })

  it("takes away what a survey brought when none is chosen, and Undo brings it back", async () => {
    const KEY = "rr0-sighting-editor.surroundings"
    localStorage.removeItem(KEY)
    try {
      const element = await mount()
      const shadow = element.shadowRoot!
      const select = shadow.getElementById("scenery-source") as HTMLSelectElement
      await waitFor(() => select.options.length > 1)
      element.surroundingsProvider = surveyOf(FOUND)
      shadow.getElementById("lat")!.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }))
      placeAt(element, "49.1049", "-1.0754")
      await waitFor(() => (element.sightingData.decor ?? []).length === 3)
      // The history takes what the form says once it has been quiet for a moment: the planting is a step of its own, and the withdrawal another.
      await new Promise(resolve => setTimeout(resolve, 600))
      select.value = "none"
      select.dispatchEvent(new Event("change", { bubbles: true, composed: true }))
      expect(element.sightingData.decor ?? []).toHaveLength(0)
      expect(shadow.getElementById("scenery-status")!.textContent).toBe("")
      const undo = shadow.getElementById("undo") as HTMLButtonElement
      await waitFor(() => !undo.disabled)
      undo.click()
      expect(element.sightingData.decor ?? []).toHaveLength(3)
    } finally {
      localStorage.removeItem(KEY)
    }
  })

  it("says nothing and plants nothing where no survey covers the place", async () => {
    const element = await mount()
    element.surroundingsProvider = { ...surveyOf(FOUND), covers: () => false, getSurroundings: async () => { throw new Error("must not be asked") } }
    placeAt(element, "40.4", "-3.7")
    await new Promise(resolve => setTimeout(resolve, 1200))
    expect(element.sightingData.decor ?? []).toHaveLength(0)
    expect(element.shadowRoot!.getElementById("scenery-status")!.textContent).toBe("")
  })
})

describe("undo after typing in the File group", () => {
  it("is available as soon as the text has been edited, without the form being touched", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    const undo = shadow.getElementById("undo") as HTMLButtonElement
    const inside = element as unknown as { fileEditor?: { view: { state: { doc: { length: number } }, dispatch(spec: unknown): void } } }
    const tab = [...shadow.querySelectorAll<HTMLButtonElement>(".group-tab")].find(candidate => candidate.getAttribute("aria-controls") === "group-file")!
    tab.click()
    await waitFor(() => inside.fileEditor !== undefined)
    expect(undo.disabled).toBe(true)

    const view = inside.fileEditor!.view
    // Whitespace after the closing brace: an edit that leaves the JSON as it was.
    view.dispatch({ changes: { from: view.state.doc.length, insert: "\n" } })

    expect(undo.disabled).toBe(false)
  })
})
