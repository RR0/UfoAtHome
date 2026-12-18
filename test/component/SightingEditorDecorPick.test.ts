import { describe, expect, it, beforeAll, vi } from "vitest"
import { register, ELEMENT_NAME } from "../../src/component/SightingEditorElement.js"
import type { SightingEditorElement } from "../../src/component/SightingEditorElement.js"
import type { WeatherProvider } from "../../src/engine/weather/WeatherProvider.js"

register()

/*
 * Picking scenery on the picture. Apart from SightingEditorElement.test.ts, whose jsdom worker
 * already uses about 4 GB of the 4 GB the CI gives Node: more tests there take it over (heap out of memory), where
 * here they cost a fresh worker.
 */
// SightingEditorElement now nests a <rr0-scene> (see its own class doc comment) instead of a bare
// <rr0-ufo>, so mounting it also constructs a SceneRenderer — which jsdom's <canvas> can't back
// with a real WebGL context (no native `canvas` package here, same reason as the 2D mock below).
// Stubbed out entirely: these tests exercise the 2D shape/appearance/observer/time editing logic,
// not 3D rendering, which has no unit tests of its own for the same jsdom-has-no-WebGL reason
// (see SceneRenderer.ts's own lack of a dedicated test file).
/** What the picture says is under the pointer: set by each test. */
let pickedDecor: string | undefined
let pickedBody: string | undefined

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
    /** What the tooltip names: a body of the interpretation, with a little allowed round it. */
    pickInterpretationBodyAt(): string | undefined { return pickedBody }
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

    pickDecorAt(): string | undefined {
      return pickedDecor
    }
    /** The object's frame: the middle of the picture, half of it across and up. */
    decorDistanceM() {
      return undefined
    }
    pickFacadeWindowAt(): undefined {
      return undefined
    }
    windowScreenQuad(): undefined {
      return undefined
    }
    decorScreenBox() {
      return { minX: -0.5, minY: -0.5, maxX: 0.5, maxY: 0.5 }
    }
    /** Where the pointer meets the ground: east and south from it, as the picture's own coordinates say. */
    decorMetresPerNdcY() {
      return 10
    }
    decorGrabHeightAt() {
      return 0
    }
    decorGroundPointAt(_id: string, ndcX: number, ndcY: number) {
      return { x: ndcX * 100, z: -ndcY * 100 }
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

function nestedCanvas(element: SightingEditorElement): HTMLCanvasElement {
  const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as { ufoElement: HTMLElement }
  const canvas = scene.ufoElement.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
  return canvas
}

/** Waits for what the click started in the background (the body editor loads on demand), so that none of it outlives the test. */
async function waitFor(check: () => boolean, timeoutMs = 20000): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error("waitFor timed out")
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

function bodyShown(element: SightingEditorElement): boolean {
  return (element as unknown as { bodyEditor?: { currentBodyId?: string } }).bodyEditor?.currentBodyId === "craft"
}

function press(canvas: HTMLCanvasElement, init: MouseEventInit = {}): void {
  canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 300, clientY: 200, bubbles: true, composed: true, ...init }))
  document.dispatchEvent(new MouseEvent("pointerup", { clientX: 300, clientY: 200, ...init }))
}

function openGroups(element: SightingEditorElement): string[] {
  return [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")]
    .filter(tab => tab.getAttribute("aria-expanded") === "true").map(tab => tab.getAttribute("aria-controls")!)
}

async function twoBuildings(): Promise<SightingEditorElement> {
  const element = await mount()
  const add = element.shadowRoot!.getElementById("option-decor-building") as HTMLButtonElement
  add.click()
  add.click()
  // Nothing open: the picture is the scene, as when the author has just loaded a recording.
  for (const tab of element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")) {
    if (tab.getAttribute("aria-expanded") === "true") tab.click()
  }
  return element
}

describe("naming a body of the reading under the pointer", () => {
  it("names a body the reading leaves unnamed after the phenomenon it explains: Mount Rainier's craft were named nothing", async () => {
    pickedBody = "craft"
    try {
      const element = await mount()
      const json = element.sightingData as unknown as { timeline: { keyframes: { shapes: { sourceId: string, shape: { title?: unknown } }[] }[] } }
      const shape = json.timeline.keyframes[0].shapes[0]
      shape.shape.title = { en: "Object 1", fr: "Objet 1" }
      element.sightingData = { ...json, interpretation: { bodies: [{ id: "craft", explains: [shape.sourceId], model: { id: "x" }, track: [{ t: 0, eastM: 10, northM: -20 }] }] } } as unknown as typeof element.sightingData
      const view = element.shadowRoot!.getElementById("account-view") as HTMLSelectElement
      view.value = "bodies"
      view.dispatchEvent(new Event("change", { bubbles: true }))
      const scene = element.shadowRoot!.querySelector("rr0-scene") as unknown as { pickAt(x: number, y: number): { kind: string, name: string } | undefined }

      expect(scene.pickAt(0, 0)).toMatchObject({ kind: "body", name: "Object 1" })
    } finally {
      pickedBody = undefined
    }
  })
})

describe("picking scenery on the picture", () => {
  it("selects it with a plain click, and opens the Environment group where it is framed, without the author going there first", async () => {
    pickedDecor = "decor-1"
    const element = await twoBuildings()
    expect(openGroups(element)).toEqual([])
    expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value).toBe("decor-2")

    press(nestedCanvas(element))

    expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value).toBe("decor-1")
    expect(openGroups(element)).toEqual(["group-decor"])
  })

  it("selects the body standing on the scenery, not the scenery under it: the craft on its platform", async () => {
    pickedDecor = "decor-1"
    pickedBody = "craft"
    try {
      const element = await twoBuildings()
      const json = element.sightingData
      element.sightingData = { ...json, interpretation: { bodies: [{ id: "craft", title: "The craft", model: { id: "x" }, track: [{ t: 0, eastM: 10, northM: -20 }] }] } } as unknown as typeof json

      // The interpretation is on show (the same condition as for its tooltip, which this click follows), with nothing open.
      const view = element.shadowRoot!.getElementById("account-view") as HTMLSelectElement
      view.value = "bodies"
      view.dispatchEvent(new Event("change", { bubbles: true }))
      for (const tab of element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")) {
        if (tab.getAttribute("aria-expanded") === "true") tab.click()
      }
      const selected = (element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value
      press(nestedCanvas(element))

      // The scenery is left as it was, and the Bodies part of the Phenomenon group opens on the body.
      expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value).toBe(selected)
      expect(openGroups(element)).toEqual(["group-shape"])
      expect(element.shadowRoot!.getElementById("shape-bodies")!.hidden).toBe(false)
      await waitFor(() => bodyShown(element))
    } finally {
      pickedBody = undefined
    }
  })

  it("lets the scenery be selected again once a body is: what the tooltip names is what a click selects, whatever is selected", async () => {
    pickedDecor = "decor-1"
    pickedBody = "craft"
    try {
      const element = await twoBuildings()
      const json = element.sightingData
      element.sightingData = { ...json, interpretation: { bodies: [{ id: "craft", title: "The craft", model: { id: "x" }, track: [{ t: 0, eastM: 10, northM: -20 }] }] } } as unknown as typeof json
      const view = element.shadowRoot!.getElementById("account-view") as HTMLSelectElement
      view.value = "bodies"
      view.dispatchEvent(new Event("change", { bubbles: true }))
      for (const tab of element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")) {
        if (tab.getAttribute("aria-expanded") === "true") tab.click()
      }
      press(nestedCanvas(element))
      expect(openGroups(element)).toEqual(["group-shape"])
      await waitFor(() => bodyShown(element))

      // Now over the scenery, with nothing of the body under the pointer: the scenery is what is selected, and its group opens.
      pickedBody = undefined
      press(nestedCanvas(element))

      expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value).toBe("decor-1")
      expect(openGroups(element)).toEqual(["group-decor"])
    } finally {
      pickedBody = undefined
    }
  })

  it("leaves it alone when a key is held with the press, so that the press turns the view as over bare ground", async () => {
    for (const modifier of ["shiftKey", "ctrlKey", "altKey", "metaKey"] as const) {
      pickedDecor = "decor-1"
      const element = await twoBuildings()
      press(nestedCanvas(element), { [modifier]: true })
      expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value, modifier).toBe("decor-2")
      expect(openGroups(element), modifier).toEqual([])
    }
  })

  it("selects nothing where nothing stands", async () => {
    pickedDecor = undefined
    const element = await twoBuildings()
    press(nestedCanvas(element))
    expect((element.shadowRoot!.getElementById("decor") as HTMLSelectElement).value).toBe("decor-2")
    expect(openGroups(element)).toEqual([])
  })

  it("carries the selected object from anywhere in its frame, even where the picture shows only the ground behind it", async () => {
    // Pressed in the frame away from the shape the recording holds at the middle, which a press on would select instead.
    pickedDecor = undefined
    const element = await twoBuildings()
    ;[...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")].find(tab => tab.getAttribute("aria-controls") === "group-decor")!.click()
    const east = element.shadowRoot!.getElementById("decorBase.eastM") as HTMLInputElement
    const before = east.value
    const canvas = nestedCanvas(element)

    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 200, clientY: 120, bubbles: true, composed: true }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 120, bubbles: true }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 300, clientY: 120, bubbles: true }))

    expect(east.value).not.toBe(before)
  })

  it("selects a shape painted in front of the selected object, rather than carrying the object behind it", async () => {
    pickedDecor = undefined
    const element = await twoBuildings()
    ;[...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")].find(tab => tab.getAttribute("aria-controls") === "group-decor")!.click()
    const east = element.shadowRoot!.getElementById("decorBase.eastM") as HTMLInputElement
    const before = east.value
    const canvas = nestedCanvas(element)
    canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 320, clientY: 180, bubbles: true, composed: true }))
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 330, clientY: 180, bubbles: true }))
    document.dispatchEvent(new MouseEvent("pointerup", { clientX: 330, clientY: 180, bubbles: true }))
    expect(east.value).toBe(before)
    expect(openGroups(element)).toEqual(["group-shape"])
  })

  it("does not carry it when another object stands in front of that point, nor when Cmd is held", async () => {
    const element = await twoBuildings()
    ;[...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")].find(tab => tab.getAttribute("aria-controls") === "group-decor")!.click()
    const east = element.shadowRoot!.getElementById("decorBase.eastM") as HTMLInputElement
    const before = east.value
    const canvas = nestedCanvas(element)
    const drag = (init: MouseEventInit) => {
      canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 200, clientY: 120, bubbles: true, composed: true, ...init }))
      document.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 120, bubbles: true, ...init }))
      document.dispatchEvent(new MouseEvent("pointerup", { clientX: 300, clientY: 120, bubbles: true, ...init }))
    }

    pickedDecor = "decor-1" // not the selected one (decor-2, the last added): a nearer object
    drag({})
    expect(east.value).toBe(before)

    pickedDecor = undefined
    drag({ metaKey: true })
    expect(east.value).toBe(before)
  })

  it("restricts the carry to one axis with Shift (east-west) or Alt (north-south)", async () => {
    pickedDecor = undefined
    const element = await twoBuildings()
    ;[...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".group-tab")].find(tab => tab.getAttribute("aria-controls") === "group-decor")!.click()
    const east = element.shadowRoot!.getElementById("decorBase.eastM") as HTMLInputElement
    const north = element.shadowRoot!.getElementById("decorBase.northM") as HTMLInputElement
    const canvas = nestedCanvas(element)
    const drag = (init: MouseEventInit) => {
      canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: 200, clientY: 120, bubbles: true, composed: true, ...init }))
      document.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, clientY: 170, bubbles: true, ...init }))
      document.dispatchEvent(new MouseEvent("pointerup", { clientX: 300, clientY: 170, bubbles: true, ...init }))
    }
    const startEast = east.value
    const startNorth = north.value

    drag({ shiftKey: true })
    expect(east.value).not.toBe(startEast)
    expect(north.value).toBe(startNorth)

    const movedEast = east.value
    drag({ altKey: true })
    expect(east.value).toBe(movedEast)
    expect(north.value).not.toBe(startNorth)
  })
})
