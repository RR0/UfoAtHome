import { describe, expect, it, beforeAll, vi } from "vitest"
import { register, ELEMENT_NAME } from "../../src/component/SightingEditorElement.js"
import type { SightingEditorElement } from "../../src/component/SightingEditorElement.js"
import type { WeatherProvider } from "../../src/engine/weather/WeatherProvider.js"

register()

/*
 * What the editor says of the sky and of the instrument for an eclipse, the Moon and the filter. Apart from
 * SightingEditorElement.test.ts, whose jsdom worker already uses about 4 GB of the 4 GB the CI gives Node:
 * five more tests there took it over (heap out of memory), where here they cost a fresh worker.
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

function typeInto(element: SightingEditorElement, id: string, value: string): void {
  const field = element.shadowRoot!.getElementById(id) as HTMLInputElement
  field.value = value
  field.dispatchEvent(new Event("input", { bubbles: true }))
  field.dispatchEvent(new Event("change", { bubbles: true }))
}

function skyLine(element: SightingEditorElement): string {
  return element.shadowRoot!.getElementById("sky-candidates")!.textContent ?? ""
}

describe("the sky and the instrument for an eclipse, the Moon and a filter", () => {
  /** Anywhere: Reims for the eclipse of 1999, Paris for the Moon. The offset is typed, as above. */
  function overPlace(element: SightingEditorElement, when: string, offsetHours: string, lat: string, lng: string): void {
    typeInto(element, "obs-time", when)
    typeInto(element, "utcOffsetHours", offsetHours)
    typeInto(element, "lat", lat)
    typeInto(element, "lng", lng)
  }

  it("waits for its words to say anything of the sky, then says it without being asked again", async () => {
    const errors: unknown[] = []
    const onError = (event: ErrorEvent): void => {
      errors.push(event.error ?? event.message)
    }
    window.addEventListener("error", onError)
    try {
      const element = document.createElement(ELEMENT_NAME) as SightingEditorElement
      element.weatherProvider = NO_RECORD_PROVIDER
      document.body.appendChild(element)
      // Before anything has been awaited: their chunks cannot have come. A sky at dusk, satellites still lit: a list of names (Intl.ListFormat
      // takes only strings, and a blank name is none), as on the first load of a page that opens on a recording.
      overPlace(element, "2025-12-30T16:10", "0", "48.99", "2.45")
      expect(skyLine(element)).toBe("")
      await element.ready
      expect(errors).toEqual([])
      expect(skyLine(element)).not.toBe("")
    } finally {
      window.removeEventListener("error", onError)
    }
  })

  it("puts a solar filter on at the playhead, takes it off later, and says so only where it takes something off", async () => {
    const element = await mount()
    const select = element.shadowRoot!.getElementById("filter") as HTMLSelectElement
    const choose = (value: string) => {
      select.value = value
      select.dispatchEvent(new Event("change"))
    }
    const poses = () => element.sightingData!.observerTrack!.keyframes
    typeInto(element, "durationSeconds", "60")
    expect([...select.options].map(option => option.value)).toEqual(["none", "solar-visual", "solar-photo"])
    expect(select.value).toBe("none")
    // Choosing none where nothing was on says nothing, and leaves no keyframe.
    choose("none")
    expect(poses().filter(keyframe => keyframe.pose.filter !== undefined)).toHaveLength(0)
    choose("solar-visual")
    expect(poses().find(keyframe => keyframe.t === 0)?.pose.filter).toBe("solar-visual")
    // Later on the timeline, the glasses come off: that keyframe states "none" outright.
    ;(element as unknown as { ufoElement: { currentTime: number } }).ufoElement.currentTime = 5000
    choose("none")
    expect(poses().find(keyframe => keyframe.t === 5000)?.pose.filter).toBe("none")
    expect(poses().find(keyframe => keyframe.t === 0)?.pose.filter).toBe("solar-visual")
  })

  it("names a total eclipse, and its two minutes, without anyone declaring it", async () => {
    const element = await mount()
    overPlace(element, "1999-08-11 12:23", "2", "49.2583", "4.0317")
    await waitFor(() => /eclipse|éclipse/i.test(skyLine(element)))
    expect(skyLine(element)).toMatch(/Total solar eclipse|Éclipse totale de Soleil/)
    expect(skyLine(element)).toMatch(/2 min \d+ s/)
  })

  it("says how much of the Sun a partial eclipse hides", async () => {
    const element = await mount()
    overPlace(element, "1999-08-11 12:23", "2", "48.8566", "2.3522")
    await waitFor(() => /eclipse|éclipse/i.test(skyLine(element)))
    expect(skyLine(element)).toMatch(/hides 99% of the Sun|cache 99 % du Soleil/)
  })

  it("calls a perigee full Moon a supermoon, with its width, and does not make the horizon one", async () => {
    const element = await mount()
    overPlace(element, "2016-11-14 17:50", "1", "48.8566", "2.3522")
    await waitFor(() => /supermoon|super-lune/i.test(skyLine(element)))
    expect(skyLine(element)).toMatch(/0[.,]55\d°/)
    expect(skyLine(element)).toMatch(/no bigger on the horizon than overhead|pas plus grosse à l'horizon qu'au zénith/)
  })

  it("names the lune rousse only in the lunation after Easter", async () => {
    const element = await mount()
    overPlace(element, "2026-05-01 21:40", "2", "48.8566", "2.3522")
    await waitFor(() => /lune rousse/.test(skyLine(element)))
    expect(skyLine(element)).toMatch(/after Easter|suit Pâques/)
    overPlace(element, "2026-05-31 22:00", "2", "48.8566", "2.3522")
    await waitFor(() => !/lune rousse/.test(skyLine(element)))
  })
})
