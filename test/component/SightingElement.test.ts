import { SnapshotTerrain } from "../../src/render3d/terrain/snapshot/SnapshotTerrain.js"
import { describe, expect, it, afterEach, beforeAll, beforeEach, vi } from "vitest"
import { registerSighting, SIGHTING_ELEMENT_NAME } from "../../src/component/SightingElement.js"
import { sightingLabels_en } from "../../src/component/messages/SightingLabels_en.js"
import { loadSceneNames, loadSightingMessages, loadTagNames } from "../../src/component/messages/index.js"
import type { SightingElement } from "../../src/component/SightingElement.js"

registerSighting()

// SightingElement nests a <rr0-scene> (see its own class doc comment), so mounting it also
// constructs a SceneRenderer — which jsdom's <canvas> can't back with a real WebGL context (no
// native `canvas` package here, same reason as the 2D mock below). Stubbed out entirely, same as
// test/component/SightingEditorElement.test.ts's identical mock.
vi.mock("../../src/render3d/SceneRenderer.js", () => ({
  SceneRenderer: class {
    resize(): void {}
    setObserverPose(): void {}
    setCloudRendering(): void {}
    setCloudOffset(): void {}
    setGait(): void {}
    setTerrainOrigin(): void {}
    setObserverRoute(): void {}
    setPlaceMeshHides(): void {}
    setObserverHeadlights(): void {}
    setStatedRoads(): void {}
    setAdoptedRoads(): void {}
    surveyedRoads(): undefined { return undefined }
    setTraces(): void {}
    setTracesShown(): void {}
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
    referenceAspect(): undefined {
      return undefined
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
    setMeteorShower(): void {}
    get meteorSchedule(): unknown[] {
      return []
    }
    groundHidesDirection(altitudeDeg: number): boolean {
      return altitudeDeg < 0
    }
    get groundKey(): string {
      return ""
    }
    meteorMidpoint(): undefined {
      return undefined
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

// jsdom's <canvas> has no real 2D context — stub it, same as test/component/UfoElement.test.ts's mock (the
// nested <rr0-ufo> needs this to paint its initial frame without throwing).
// The French modules an element loads when it finds itself in a French page, imported once here
// rather than for the first time inside a test: that first import is a cold transform by Vite,
// which on a loaded runner (windows-latest, two workers) outlasted waitFor's 500 ms. Warmed, the
// element's own dynamic import still runs, but resolves from the module cache in a few ticks, so
// what the tests wait for is the element's work and not the toolchain's.
beforeAll(async () => {
  await Promise.all([loadSightingMessages("fr"), loadTagNames("fr"), loadSceneNames("fr")])
})

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    // A fresh object per canvas, not one shared: a renderer that sizes itself from its own canvas
    // (see ObserverMapRenderer) reads ctx.canvas, and one shared object makes every canvas claim to
    // be the same one.
    // Plain no-ops, not vi.fn(): vitest keeps every mock it ever made, and the `this` each was called on
    // (here the context, so its canvas and the element around it), for the life of the worker.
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
  // The nested <rr0-scene> lazily fetches the star catalog on connect — a safe default so that
  // fire-and-forget fetch resolves instead of rejecting whenever a test's own stubFetch() (below)
  // isn't active yet/covers other URLs. Plain assignment, not vi.stubGlobal, so per-test
  // vi.stubGlobal("fetch", ...) calls (via stubFetch) restore back to *this* on their own
  // afterEach's vi.unstubAllGlobals(), same reasoning as SightingEditorElement.test.ts's identical stub.
  globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  // jsdom has no ResizeObserver — SceneElement.connectedCallback() (also nested now) uses one to
  // track its canvas size.
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver
})

// CodeMirror, which the share dialog loads for the embed code, measures text with ranges jsdom lacks.
Range.prototype.getClientRects ??= () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect ??= () => new DOMRect()

function mount(): SightingElement {
  const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
  document.body.appendChild(element)
  return element
}

/** The nested <rr0-ufo> lives inside the element's own nested <rr0-scene> (see SightingElement's
 * class doc comment) — SceneElement exposes it via its own public `ufoElement` field, no need to
 * query the shadow DOM a second level down. */
function nestedScene(element: SightingElement): { ufoElement: { canvasElement: unknown }; sightingData: unknown } {
  return element.shadowRoot!.querySelector("rr0-scene") as unknown as {
    ufoElement: { canvasElement: unknown }
    sightingData: unknown
  }
}

async function waitFor(check: () => boolean, timeoutMs = 500): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error("waitFor timed out")
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

const johnSighting = {
  version: 5 as const,
  observer: { id: "john", title: "Clarence Chiles" },
  timeline: { keyframes: [{ t: 0, shapes: [] }] }
}
const drawn = { ...johnSighting, timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo", shape: {
    kind: "oval", bounds: { x: 10, y: 10, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false
  } }] }] } }
const janeSighting = {
  version: 5 as const,
  observer: { id: "jane", title: "John Whitted" },
  timeline: { keyframes: [{ t: 100, shapes: [] }] }
}

function stubFetch(bySrc: Record<string, unknown>): ReturnType<typeof vi.fn> {
  // arrayBuffer() too, not just json() — the nested <rr0-scene>'s own star-catalog fetch (an
  // unrelated URL not present in bySrc) calls response.arrayBuffer(), not .json(); a real fetch
  // handled via this same mock still needs a well-formed response to resolve instead of throwing.
  // `ok`/`status` are part of what a Response IS, and a double that omitted them stopped standing
  // in for one the moment the loader started reading them — see SightingFetch, which distinguishes
  // a server that answered "no" from one that did not answer.
  const fetchMock = vi.fn().mockImplementation((url: string) =>
    Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve(bySrc[url]),
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0))
    })
  )
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

describe("SightingElement", () => {
  beforeEach(() => {
    // Default stub so tests that don't care about the resulting fetch (just about the
    // element's own DOM state) don't leave an unhandled rejection from a real jsdom fetch
    // to a relative URL with no document base — tests that DO care override this themselves.
    stubFetch({ "john.json": johnSighting })
  })

  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  it("is ready (nests a real, upgraded rr0-scene) immediately after construction", () => {
    const element = mount()
    const scene = element.shadowRoot!.querySelector("rr0-scene")
    expect(scene).not.toBeNull()
    expect(nestedScene(element).ufoElement.canvasElement).toBeDefined()
  })

  it("hides the whole toolbar when nothing has loaded yet", () => {
    const element = mount()
    const toolbar = element.shadowRoot!.getElementById("toolbar") as HTMLElement
    expect(toolbar.hidden).toBe(true)
  })

  it("shows the toolbar with a plain-text observer name for a single observer, so the info button stays reachable", async () => {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const toolbar = element.shadowRoot!.getElementById("toolbar") as HTMLElement
    const observerText = element.shadowRoot!.getElementById("observer-text") as HTMLElement
    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    expect(toolbar.hidden).toBe(false)
    expect(observerText.hidden).toBe(false)
    expect(observerText.textContent).toBe("Clarence Chiles")
    expect(select.hidden).toBe(true)
  })

  it("tells the page which recording is on show, on load and on every change of observer", async () => {
    stubFetch({ "chiles.json": johnSighting, "whitted.json": janeSighting })
    const element = mount()
    const seen: string[] = []
    element.addEventListener("observerchange", event => seen.push((event as CustomEvent<{ src: string }>).detail.src))

    element.observerUrls = ["chiles.json", "whitted.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(seen).toEqual(["chiles.json"])

    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    select.value = "whitted.json"
    select.dispatchEvent(new Event("change"))
    expect(seen).toEqual(["chiles.json", "whitted.json"])
    expect(element.sightingData).toEqual({ ...janeSighting, version: 5 })
  })

  it("shows the live select, not plain text, once there's more than one observer", async () => {
    stubFetch({ "chiles.json": johnSighting, "whitted.json": janeSighting })
    const element = mount()

    element.observerUrls = ["chiles.json", "whitted.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const toolbar = element.shadowRoot!.getElementById("toolbar") as HTMLElement
    const observerText = element.shadowRoot!.getElementById("observer-text") as HTMLElement
    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    expect(toolbar.hidden).toBe(false)
    expect(observerText.hidden).toBe(true)
    expect(select.hidden).toBe(false)
    expect([...select.options].map(o => ({ value: o.value, label: o.textContent }))).toEqual([
      { value: "chiles.json", label: "Clarence Chiles" },
      { value: "whitted.json", label: "John Whitted" }
    ])
  })

  it("always shows the account sentence, even for a single observer — just the observer, no date/location duplicated from the info panel", async () => {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const account = element.shadowRoot!.getElementById("account") as HTMLElement
    expect(account.textContent).toContain("Sighting of")
    expect(account.textContent).toContain("Clarence Chiles")
  })

  it("falls back to observer.id, and then to a place in the list — never to the URL", async () => {
    // The URL used to be the last resort, and it was a bad one: several recordings this component
    // is pointed at have no observer at all (a sky set up to show a halo is not account), and
    // "Observation of /demo-data/sky-test-halos.json" read as a fault rather than as a name.
    const anonymousById = { version: 5 as const, observer: { id: "w2" }, timeline: { keyframes: [] } }
    const anonymousNoId = { version: 5 as const, timeline: { keyframes: [] } }
    stubFetch({ "a.json": johnSighting, "b.json": anonymousById, "c.json": anonymousNoId })
    const element = mount()

    element.observerUrls = ["a.json", "b.json", "c.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    expect([...select.options].map(o => o.textContent)).toEqual(["Clarence Chiles", "w2", "Witness 3"])
  })

  it("says nothing at all where a single recording names no observer", async () => {
    // A sky with no observer is not an account, so the whole "Observation of …" line goes — the ?
    // button that carries the observation's own metadata stays either way.
    const noObserver = { version: 5 as const, id: "sky-test-halos", timeline: { keyframes: [] } }
    stubFetch({ "sky.json": noObserver, "john.json": johnSighting })
    const element = mount()

    element.setAttribute("src", "sky.json")
    await new Promise(resolve => setTimeout(resolve, 0))

    const account = element.shadowRoot!.getElementById("account")!
    expect(account.hidden).toBe(true)
    // And nothing stale left inside it for a screen reader to find.
    expect(element.shadowRoot!.getElementById("observer-text")!.textContent).toBe("")

    // A named one brings the line back.
    element.setAttribute("src", "john.json")
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(account.hidden).toBe(false)
    expect(element.shadowRoot!.getElementById("observer-text")!.textContent).toBe("Clarence Chiles")
  })

  it("loads the first observer's sighting automatically once the list is set", async () => {
    stubFetch({ "john.json": johnSighting, "jane.json": janeSighting })
    const element = mount()

    element.observerUrls = ["john.json", "jane.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const scene = nestedScene(element) as unknown as { sightingData: typeof johnSighting }
    expect(scene.sightingData.observer?.id).toBe("john")
  })

  it("switching the select loads the chosen observer's already-fetched sighting, without re-fetching", async () => {
    const fetchMock = stubFetch({ "john.json": johnSighting, "jane.json": janeSighting })
    const element = mount()
    element.observerUrls = ["john.json", "jane.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    const callsAfterLoad = fetchMock.mock.calls.length

    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    select.value = "jane.json"
    select.dispatchEvent(new Event("change"))

    const scene = nestedScene(element) as unknown as { sightingData: typeof janeSighting }
    expect(scene.sightingData.observer?.id).toBe("jane")
    expect(fetchMock.mock.calls.length).toBe(callsAfterLoad) // no new fetch on selection
  })

  it("keeps the instant only across views of the same timed interval", async () => {
    const interval = {
      time: "1968-03-03T21:45:35", utcOffsetHours: -5, durationSeconds: 145,
      timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 145000, shapes: [] }] }
    }
    stubFetch({
      "eye.json": { ...johnSighting, ...interval },
      "video.json": { ...janeSighting, ...interval, instrument: "phone-landscape" },
      "later.json": { ...johnSighting, ...interval, time: "1968-03-03T21:46:35" }
    })
    const element = mount()
    element.observerUrls = ["eye.json", "video.json", "later.json"]
    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    await waitFor(() => select.options.length === 3)
    element.seekTo(30.25)
    select.value = "video.json"
    select.dispatchEvent(new Event("change"))
    expect(element.playedSeconds).toBe(30.25)
    select.value = "later.json"
    select.dispatchEvent(new Event("change"))
    expect(element.playedSeconds).toBe(0)
  })

  it("preserves the current selection when the observer list is refreshed, instead of resetting to the first", async () => {
    stubFetch({ "john.json": johnSighting, "jane.json": janeSighting })
    const element = mount()
    element.observerUrls = ["john.json", "jane.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    select.value = "jane.json"
    select.dispatchEvent(new Event("change"))

    // Same two observers, re-set (e.g. a manifest refresh) — "jane.json" should stay selected.
    element.observerUrls = ["john.json", "jane.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(select.value).toBe("jane.json")
  })


  const connect = async (src: string) => {
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    element.setAttribute("src", src)
    document.body.appendChild(element)
    await new Promise(resolve => setTimeout(resolve, 0))
    await new Promise(resolve => setTimeout(resolve, 0))
    return element
  }
  const sightingEvent = (url: string) => ({ type: "event", eventType: "sighting", url })

  it("keeps the first frame held across the case and its recording requests", async () => {
    const element = mount()
    const hold = vi.spyOn(element.scene, "holdForNewScene")
    let finish!: (value: unknown) => void
    const recording = new Promise(resolve => { finish = resolve })
    element.readRecording = async url => url === "case.json" ? { events: [sightingEvent("john.json")] } : recording
    const loading = element.loadFromSrc("case.json")
    const released = vi.fn()
    const arrival = hold.mock.calls[0][0]!
    void arrival.then(released)
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(released).not.toHaveBeenCalled()
    finish(johnSighting)
    await loading
    expect(released).toHaveBeenCalledOnce()
  })

  it("reuses a preloaded case and its witnesses without changing the active scene early", async () => {
    const element = mount()
    const hold = vi.spyOn(element.scene, "holdForNewScene")
    const read = vi.fn(async (url: string) => url === "case.json" ? { events: [sightingEvent("john.json")] } : johnSighting)
    element.readRecording = read
    element.preloadFromSrc("case.json")
    await Promise.resolve()
    expect(read).toHaveBeenCalledTimes(2)
    expect(hold).not.toHaveBeenCalled()
    expect(element.observerUrls).toEqual([])
    await element.loadFromSrc("case.json")
    expect(element.observerUrls).toEqual([new URL("john.json", location.href).href])
    expect(read).toHaveBeenCalledTimes(2)
  })

  it("preloads terrain only for the next selected witness without touching the displayed recording", async () => {
    const element = mount()
    const hold = vi.spyOn(element.scene, "holdForNewScene")
    const warm = vi.spyOn(SnapshotTerrain, "preload").mockResolvedValue()
    const snapshots = { roads: { src: "second.roads.json" } }
    element.readRecording = async url => url === "case.json" ? { events: [sightingEvent("first.json"), sightingEvent("second.json")] }
      : { ...johnSighting, snapshots: url.endsWith("second.json") ? snapshots : undefined }
    try {
      element.preloadFromSrc("case.json", undefined, "second.json")
      await vi.waitFor(() => expect(warm).toHaveBeenCalledExactlyOnceWith(snapshots, new URL("second.json", location.href).href))
      expect(hold).not.toHaveBeenCalled()
      expect(element.observerUrls).toEqual([])
    } finally { warm.mockRestore() }
  })

  it("uses a single prefetched file for the chosen reading and waits for its scene before starting", async () => {
    const element = mount()
    const reading = new URL("reading.json", location.href).href
    let finish!: (file: unknown) => void
    const pending = new Promise<unknown>(resolve => { finish = resolve })
    const read = vi.fn(async (url: string) => url === "case.json" ? { events: [
      { ...sightingEvent("john.json"), id: "john" },
      { type: "event", eventType: "sighting", interpretationOf: "john", title: "Later", url: "reading.json" }
    ] } : url === reading ? pending : drawn)
    element.readRecording = read
    element.preloadFromSrc("case.json", undefined, "john.json", "reading.json")
    expect(read).toHaveBeenCalledWith(reading)
    const ready = vi.fn()
    const loading = element.loadFromSrc("case.json").then(ready)
    element.setAttribute("interpretation", reading)
    await waitFor(() => element.observerUrls.length === 1)
    expect(ready).not.toHaveBeenCalled()
    finish({ ...drawn, id: "later", time: "1948-07-24T05:00", interpretation: { title: "Later", bodies: [] } })
    await loading
    expect(element.scene.ufoElement.sighting.id).toBe("later")
    expect(read.mock.calls.filter(([url]) => url === reading)).toHaveLength(1)
  })

  it("keeps the rendered frame on a poster-free switch, including manual navigation", async () => {
    const element = mount()
    element.setAttribute("no-poster", "")
    element.readRecording = async () => johnSighting
    const hold = vi.spyOn(element.scene, "holdForNewScene")
    await element.loadFromSrc("first.json")
    expect(hold.mock.calls[0][1]).toBe("keep-frame")
    hold.mockClear()
    await element.loadFromSrc("second.json")
    expect(hold.mock.calls[0][1]).toBe("keep-frame")
  })

  it("retries a failed speculative request when the recording is selected", async () => {
    const element = mount()
    const read = vi.fn(async () => johnSighting).mockRejectedValueOnce(new Error("offline"))
    element.readRecording = read
    element.preloadFromSrc("john.json")
    await new Promise(resolve => setTimeout(resolve, 0))
    await element.loadFromSrc("john.json")
    expect(read).toHaveBeenCalledTimes(2)
  })

  it("leaves the loader in place for an autoplaying host without a poster", async () => {
    const element = mount()
    element.setAttribute("no-poster", "")
    element.readRecording = async () => ({ ...johnSighting, image: "cover.jpg" })
    const poster = element.scene.shadowRoot!.getElementById("scene-poster")!
    await element.loadFromSrc("john.json")
    expect(poster.hidden).toBe(true)
    expect(poster.hasAttribute("src")).toBe(false)
  })

  it("reads the observers of a case.json from its sighting events", async () => {
    const johnUrl = new URL("john.json", location.href).href
    stubFetch({ "case.json": { id: "Case", title: "A case", events: [sightingEvent("john.json")] }, [johnUrl]: johnSighting })

    const element = await connect("case.json")

    expect(element.observerUrls).toEqual([johnUrl])
  })

  it("names the case an observation was read from, beside the account, even where the case lists one", async () => {
    const johnUrl = new URL("john.json", location.href).href
    stubFetch({ "case.json": { id: "Case", title: "A case", events: [sightingEvent("john.json")] }, [johnUrl]: johnSighting })

    const element = await connect("case.json")

    const line = element.shadowRoot!.getElementById("case-of")!
    expect(line.hidden).toBe(false)
    expect(line.textContent).toContain("A case")
    // A recording read on its own is no case's, and says nothing of one. By its full address, as the stub holds it: a relative one is
    // fetched as written and would answer nothing.
    const alone = await connect(johnUrl)
    expect(alone.shadowRoot!.getElementById("case-of")!.hidden).toBe(true)
    // Both loads are let finish before the stub goes: a fetch landing after it throws where nothing can catch it.
    await new Promise(resolve => setTimeout(resolve, 30))
  })

  it("plays the portable witness reading separately from the account", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    stubFetch({ "john.json": { ...drawn, image: "cover.jpg", durationSeconds: 10, witnessReading: { title: "Own", bodies: [body] } } })
    const element = await connect("john.json")
    const select = element.shadowRoot!.getElementById("interpretation") as HTMLSelectElement
    expect(select.value).toBe("witness")
    expect(element.scene.interpretation?.title).toBe("Own")
    element.seekTo(3)
    select.value = "account"
    select.dispatchEvent(new Event("change"))
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(element.scene.interpretation).toBeUndefined()
    expect(element.scene.shadowRoot!.getElementById("scene-poster")!.hidden).toBe(true)
  })

  it("names a reading opened on its own by its title, and only the witness's as the witness's", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    const labels = (element: SightingElement) =>
      [...element.shadowRoot!.querySelectorAll<HTMLOptionElement>("#interpretation option")].map(option => option.textContent)
    stubFetch({
      "airliner.json": { ...drawn, interpretation: { title: "An airliner", bodies: [body] } },
      "own.json": { ...drawn, witnessReading: { title: "Own", bodies: [body] } }
    })
    expect(labels(await connect("airliner.json"))).toEqual(["Sighting", "An airliner"])
    expect(labels(await connect("own.json"))).toEqual(["Sighting", "Witness interpretation"])
  })

  it("offers only the portable reading when the witness drew no shapes", async () => {
    const body = { id: "craft", model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    stubFetch({ "john.json": { ...johnSighting, witnessReading: { title: "Own", bodies: [body] } } })
    const element = await connect("john.json")
    const root = element.shadowRoot!
    const menu = root.querySelector<HTMLSelectElement>("#interpretation")!
    expect([...menu.options].map(option => option.value)).toEqual(["witness"])
    expect(root.getElementById("interpretation-choice")!.hidden).toBe(true)
    expect(root.getElementById("compare-account")!.hidden).toBe(true)
    expect(element.scene.interpretation?.title).toBe("Own")
  })

  it("separates the drawing from a legacy witness reading and the case's interpretations", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    const withId = { ...drawn, id: "1948-07-24-ChilesClarence", place: { locations: [{ lat: 32.4, lng: -86.3 }] }, interpretation: { title: "Own", bodies: [body] } }
    const johnUrl = new URL("john.json", location.href).href
    stubFetch({
      "case.json": { events: [sightingEvent("john.json"), { type: "event", eventType: "interpretation", sighting: "1948-07-24-ChilesClarence", title: "Balloon", by: [{ people: "HynekJosefAllen" }], bodies: [body] }] },
      [johnUrl]: withId
    })
    const element = await connect("case.json")
    const shadow = element.shadowRoot!
    const select = shadow.getElementById("interpretation") as HTMLSelectElement
    expect((shadow.getElementById("interpretation-choice") as HTMLElement).hidden).toBe(false)
    expect([...select.options].map(option => option.textContent)).toEqual(["Sighting", "Witness interpretation", "Balloon, after Josef Allen Hynek"])
    expect(select.value).toBe("witness")
    expect(element.scene.interpretation?.title).toBe("Own")

    element.setAttribute("interpretation", withId.id)
    expect(select.value).toBe("account")
    expect(element.scene.interpretation).toBeUndefined()

    select.value = "case-0"
    select.dispatchEvent(new Event("change"))
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(element.scene.interpretation?.title).toBe("Balloon")

    select.value = "account"
    select.dispatchEvent(new Event("change"))
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(element.scene.interpretation).toBeUndefined()
    select.value = "witness"
    select.dispatchEvent(new Event("change"))
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(element.scene.interpretation?.title).toBe("Own")
  })

  it("plays the reading a page asks for, over an account that has an interpretation of its own, with the reading's own cover", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    const withId = { ...drawn, id: "1948-07-24-ChilesClarence", place: { locations: [{ lat: 32.4, lng: -86.3 }] }, image: "account.jpg",
      interpretation: { title: "Own", bodies: [body] } }
    const johnUrl = new URL("john.json", location.href).href
    const readingUrl = new URL("reading.json", location.href).href
    // The account's scene, its bodies alone another: Mount Rainier's analysts' craft over Arnold's own.
    const reading = { ...withId, id: "reading", image: "reading.jpg", interpretation: { title: "Analysts", bodies: [body] } }
    stubFetch({
      "case.json": { events: [{ ...sightingEvent("john.json"), id: "chiles" }, { type: "event", eventType: "sighting", interpretationOf: "chiles", title: "Analysts", url: "reading.json" }] },
      [johnUrl]: withId, [readingUrl]: reading
    })
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    element.setAttribute("src", "case.json")
    element.setAttribute("interpretation", readingUrl)
    document.body.appendChild(element)
    for (let left = 200; left > 0 && element.scene.interpretation?.title !== "Analysts"; left--) await new Promise(resolve => setTimeout(resolve, 5))
    expect((element.shadowRoot!.getElementById("interpretation") as HTMLSelectElement).value).toBe("case-0")
    // Named in the menu, and played: it was only named, the account's own going on being played.
    expect(element.scene.interpretation?.title).toBe("Analysts")
    expect((element.scene.shadowRoot!.getElementById("scene-poster") as HTMLImageElement).src).toBe(new URL("reading.jpg", location.href).href)
  })

  it("offers a witness's account and their own reading from a click on them, their reading first, and shows the one picked", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    const place = { locations: [{ lat: 32.4, lng: -86.3 }] }
    const jane = { ...drawn, id: "jane-account", place, observer: janeSighting.observer }
    const [johnUrl, janeUrl, readingUrl] = ["john.json", "jane.json", "reading.json"].map(name => new URL(name, location.href).href)
    stubFetch({
      "case.json": { events: [
        { ...sightingEvent("john.json"), id: "chiles" }, { ...sightingEvent("jane.json"), id: "whitted" },
        { type: "event", eventType: "sighting", interpretationOf: "whitted", title: "An analyst's", by: [{ people: "HynekJosefAllen" }], url: "other.json" },
        { type: "event", eventType: "sighting", interpretationOf: "whitted", title: "A craft", by: [{ id: "jane" }], url: "reading.json" }
      ] },
      [johnUrl]: { ...drawn, id: "john-account", place }, [janeUrl]: jane,
      [readingUrl]: { ...jane, id: "reading", interpretation: { title: "A craft", bodies: [body] } }
    })
    const element = await connect("case.json")
    const messages = await loadSightingMessages("en")
    const ufo = element.scene.ufoElement
    const key = ufo.caseWitnesses!.accounts[1].key
    const ask = (of: string) => {
      const event = new MouseEvent("click", { cancelable: true })
      ufo.askWitnessMenu(event, of)
      return { event, items: [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".action-menu:not([hidden]) button")] }
    }
    const { event, items } = ask(key)
    // Answered: the click neither plays nor pauses.
    expect(event.defaultPrevented).toBe(true)
    expect(items.map(item => item.textContent)).toEqual([messages.viewInterpretation, messages.viewTestimony])
    items[0].click()
    for (let left = 200; left > 0 && element.scene.interpretation?.title !== "A craft"; left--) await new Promise(resolve => setTimeout(resolve, 5))
    expect(element.shownRecordingUrl).toBe(janeUrl)
    expect(element.shownReadingUrl).toBe(readingUrl)
    const again = ask(key).items
    expect(again.map(item => item.disabled)).toEqual([true, false])
    again[1].click()
    for (let left = 200; left > 0 && element.scene.interpretation; left--) await new Promise(resolve => setTimeout(resolve, 5))
    expect(element.shownReadingUrl).toBeUndefined()
    // John gave no reading of his own: none is offered.
    expect(ask(ufo.caseWitnesses!.accounts[0].key).items).toHaveLength(1)
    expect(ask("unknown.json").event.defaultPrevented).toBe(false)
  })

  it("names the moments of the reading on show, and the witness's again with the account", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    const account = { ...drawn, id: "1948-07-24-ChilesClarence", durationSeconds: 10, place: { locations: [{ lat: 32.4, lng: -86.3 }] },
      milestones: [{ t: 0, label: "A", note: "An orb expels three others" }] }
    const readings = {
      own: { ...account, id: "own", interpretation: { title: "Flares", bodies: [body] }, milestones: [{ t: 0, label: "A", note: "A flare lights up" }] },
      none: { ...account, id: "none", interpretation: { title: "Balloon", bodies: [body] }, milestones: undefined }
    }
    const reads = (title: string, url: string) => ({ type: "event", eventType: "sighting", interpretationOf: "chiles", title, url })
    stubFetch({
      "case.json": { events: [{ ...sightingEvent("john.json"), id: "chiles" }, reads("Flares", "own.json"), reads("Balloon", "none.json")] },
      [new URL("john.json", location.href).href]: account,
      [new URL("own.json", location.href).href]: readings.own,
      [new URL("none.json", location.href).href]: readings.none
    })
    const element = await connect("case.json")
    const select = element.shadowRoot!.getElementById("interpretation") as HTMLSelectElement
    const moments = () => [...element.scene.ufoElement.shadowRoot!.querySelectorAll<HTMLElement>(".milestone-mark")].map(mark => mark.title)
    const choose = async (value: string) => {
      select.value = value
      select.dispatchEvent(new Event("change"))
      await new Promise(resolve => setTimeout(resolve, 20))
      return moments()
    }
    expect(await choose("case-0")).toEqual(["A — A flare lights up"])
    // One that names none of its own leaves the witness's.
    expect(await choose("case-1")).toEqual(["A — An orb expels three others"])
    await choose("case-0")
    expect(await choose("account")).toEqual(["A — An orb expels three others"])
  })

  it("shows no cover for a reading whose only picture is its account's, copied with the rest of the account", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    const withId = { ...drawn, id: "1948-07-24-ChilesClarence", place: { locations: [{ lat: 32.4, lng: -86.3 }] }, image: "account.jpg" }
    const johnUrl = new URL("john.json", location.href).href
    const readingUrl = new URL("reading.json", location.href).href
    // Written as a copy of the account, it kept the account's picture: shown, it stood over the reading as if the account were on show.
    const reading = { ...withId, id: "reading", interpretation: { title: "Analysts", bodies: [body] } }
    stubFetch({
      "case.json": { events: [{ ...sightingEvent("john.json"), id: "chiles" }, { type: "event", eventType: "sighting", interpretationOf: "chiles", title: "Analysts", url: "reading.json" }] },
      [johnUrl]: withId, [readingUrl]: reading
    })
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    element.setAttribute("src", "case.json")
    element.setAttribute("interpretation", readingUrl)
    document.body.appendChild(element)
    for (let left = 200; left > 0 && element.scene.interpretation?.title !== "Analysts"; left--) await new Promise(resolve => setTimeout(resolve, 5))
    expect(element.scene.interpretation?.title).toBe("Analysts")
    const poster = element.scene.shadowRoot!.getElementById("scene-poster") as HTMLImageElement
    expect(poster.getAttribute("src") ?? "").not.toContain("account.jpg")
  })

  it("compares a reading in its own scene with the shapes drawn by the original observation’s events", async () => {
    const base = { ...johnSighting, place: { locations: [{ lat: 49, lng: 2.7 }] }, timeline: { keyframes: [] } }
    const account = { ...base, events: [
      { type: "event", eventType: "stand", who: "pan", t: 0, until: 10000,
        params: { place: { lat: 49.01, lng: 2.7 }, metres: [{ t: 0, widthM: 30, heightM: 20 }] } },
      { type: "event", eventType: "appearance", who: "pan", t: 0,
        params: { parts: [{ sourceId: "pan", kind: "oval", color: "#fff", widthShare: 1 }] } }
    ] }
    const body = { id: "craft", explains: ["pan"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 1000, onGround: true }] }
    const reading = { ...base, id: "reading", time: "2015-05-31T00:50", interpretation: { title: "Aircraft", bodies: [body] } }
    stubFetch({
      "case.json": { events: [{ ...sightingEvent("account.json"), id: "t1" },
        { type: "event", eventType: "sighting", interpretationOf: "t1", title: "Aircraft", url: "aircraft.json" }] },
      [new URL("account.json", location.href).href]: account,
      [new URL("aircraft.json", location.href).href]: reading
    })
    const element = await connect("case.json")
    const select = element.shadowRoot!.getElementById("interpretation") as HTMLSelectElement
    expect(element.scene.ufoElement.sighting.timeline.sourceIds).toContain("pan")
    select.value = "case-0"
    select.dispatchEvent(new Event("change"))
    await waitFor(() => element.scene.ufoElement.sighting.id === reading.id)
    expect(element.scene.ufoElement.sighting.timeline.sourceIds).toContain("pan")
    expect(element.scene.ufoElement.sighting.timeline.hasVisibleShapes).toBe(true)
  })

  it("shows a reading of the case whole, in its own recording, with what it was tested against, and the account again after", async () => {
    const withId = { ...drawn, id: "1948-07-24-ChilesClarence", place: { locations: [{ lat: 32.4, lng: -86.3 }] } }
    const johnUrl = new URL("john.json", location.href).href
    const readingUrl = new URL("reading.json", location.href).href
    // Another hour, which is the reading's claim: its scene is not the account's.
    const reading = {
      ...withId, id: "reading", time: "1948-07-24T05:00", timeline: { keyframes: [{ t: 0, shapes: [] }] },
      interpretation: { title: "Later", bodies: [], findings: [{ text: { en: "The Sun is too low" }, outcome: "fails", against: "supposed" }] }
    }
    stubFetch({
      "case.json": { events: [{ ...sightingEvent("john.json"), id: "chiles" }, { type: "event", eventType: "sighting", interpretationOf: "chiles", title: "Later", url: "reading.json" }] },
      [johnUrl]: withId, [readingUrl]: reading
    })
    const element = await connect("case.json")
    const shadow = element.shadowRoot!
    const select = shadow.getElementById("interpretation") as HTMLSelectElement
    const findings = shadow.getElementById("reading-findings") as HTMLElement
    expect(findings.hidden).toBe(true)
    select.value = "case-0"
    select.dispatchEvent(new Event("change"))
    await waitFor(() => element.scene.ufoElement.sighting.id === "reading")
    // Drawn with the account's phenomenon, to be compared with: the reading states none of its own.
    expect(element.scene.ufoElement.sighting.timeline.sourceIds).toEqual(["ufo"])
    expect(findings.hidden).toBe(false)
    expect(findings.dataset.verdict).toBe("unsettled")
    // In a chip, as the description: its verdict and how many tests, the tests a click away.
    const chip = shadow.getElementById("reading-chip") as HTMLButtonElement
    expect(chip.textContent).toBe("Not settled · 1 finding")
    const list = shadow.getElementById("reading-findings-list") as HTMLElement
    expect(list.hidden).toBe(true)
    chip.click()
    expect(list.hidden).toBe(false)
    expect(findings.querySelector("li")!.textContent).toContain("The Sun is too low")
    // Editing opens the reading shown, in its case.
    expect(element.editorHref).toContain(encodeURIComponent(readingUrl))

    select.value = "account"
    select.dispatchEvent(new Event("change"))
    await waitFor(() => element.scene.ufoElement.sighting.id === "1948-07-24-ChilesClarence")
    expect(findings.hidden).toBe(true)
  })

  it("shows what a reading was tested against when it says on what its interpretation rests as a whole, its findings under `value`", async () => {
    const withId = { ...drawn, id: "1948-07-24-ChilesClarence", place: { locations: [{ lat: 32.4, lng: -86.3 }] } }
    const johnUrl = new URL("john.json", location.href).href
    const readingUrl = new URL("reading.json", location.href).href
    const reading = {
      ...withId, id: "reading", time: "1948-07-24T05:00", timeline: { keyframes: [] },
      interpretation: {
        value: { title: "Later", bodies: [], findings: [{ text: { en: "The Sun is too low" }, outcome: "fails", against: "supposed" }] },
        basis: "assumed", rationale: "a paper's"
      }
    }
    stubFetch({
      "case.json": { events: [{ ...sightingEvent("john.json"), id: "chiles" }, { type: "event", eventType: "sighting", interpretationOf: "chiles", title: "Later", url: "reading.json" }] },
      [johnUrl]: withId, [readingUrl]: reading
    })
    const element = await connect("case.json")
    const shadow = element.shadowRoot!
    const select = shadow.getElementById("interpretation") as HTMLSelectElement
    select.value = "case-0"
    select.dispatchEvent(new Event("change"))
    await waitFor(() => element.scene.ufoElement.sighting.id === "reading")
    expect((shadow.getElementById("reading-findings") as HTMLElement).hidden).toBe(false)
    expect((shadow.getElementById("reading-chip") as HTMLButtonElement).textContent).toBe("Not settled · 1 finding")
  })

  it("offers the variants the recording keeps, by verdict, as chips under the render that strike what each moves", async () => {
    const variant = (candidate: string, verdict: string, cost: number) => ({
      title: `Variant: ${candidate}`, bodies: [],
      variant: { candidate, label: candidate, parameters: { clockMinutes: 0, headingDeg: 20, elevationFactor: 1, sizeFactor: 1 },
        moved: [{ field: "heading", stated: 200, variant: 220, parameter: "heading", amount: 20, z: 1, status: "consolidated" }], cost, verdict, modelId: "consolidated" }
    })
    stubFetch({ "john.json": { ...drawn, variants: [variant("Saturn", "contested", 2.1), variant("Venus", "consolidated", 0.8)] } })
    const element = await connect("john.json")
    const shadow = element.shadowRoot!
    const select = shadow.getElementById("interpretation") as HTMLSelectElement
    expect([...select.options].map(option => option.textContent)).toEqual(["Sighting", "Variant: Venus (compatible with consolidated biases)",
      "Variant: Saturn (only by invoking contested biases)"])
    const chips = [...shadow.querySelectorAll<HTMLButtonElement>("#variant-chips button")]
    expect(chips.map(chip => chip.textContent)).toEqual(["Sighting", "Venus", "Saturn"])
    expect(chips[1].dataset.verdict).toBe("consolidated")
    expect((shadow.getElementById("variant-moved") as HTMLElement).hidden).toBe(true)

    chips[1].click()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(select.value).toBe("variant-1")
    expect(chips[1].getAttribute("aria-pressed")).toBe("true")
    const moved = shadow.getElementById("variant-moved") as HTMLElement
    expect(moved.hidden).toBe(false)
    expect(moved.querySelector("s")!.textContent).toBe("200°")
    expect(moved.querySelector("b")!.textContent).toBe("220°")
    // A body of the sky draws none of its own: the account is what is replayed.
    expect(element.scene.interpretation).toBeUndefined()

    chips[0].click()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(moved.hidden).toBe(true)
  })

  it("draws a account that says nothing in metres as the angles it states, with nothing to choose or compare", async () => {
    const element = await connect("john.json")
    const shadow = element.shadowRoot!
    expect(element.scene.interpretation).toBeUndefined()
    expect((shadow.getElementById("interpretation-choice") as HTMLElement).hidden).toBe(true)
    expect((shadow.getElementById("compare-account") as HTMLButtonElement).hidden).toBe(true)
  })

  it("shows the account in the round alone until the reader asks to compare it with what was seen", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    stubFetch({ "john.json": { ...drawn, id: "x", place: { locations: [{ lat: 32.4, lng: -86.3 }] }, interpretation: { title: "Own", bodies: [body] } } })
    const element = await connect("john.json")
    const shadow = element.shadowRoot!
    const compare = shadow.getElementById("compare-account") as HTMLButtonElement
    const panel = shadow.getElementById("confrontation") as HTMLElement
    expect(compare.hidden).toBe(false)
    expect(compare.getAttribute("aria-pressed")).toBe("false")
    expect(element.scene.compareAccount).toBe(false)
    expect(panel.hidden).toBe(true)

    compare.click()
    expect(element.scene.compareAccount).toBe(true)
    expect(compare.getAttribute("aria-pressed")).toBe("true")
    expect(panel.hidden).toBe(false)
  })

  it("keeps the choice and the scene in step when moved into a page of another language, and relabels its toggle", async () => {
    const body = { id: "craft", explains: ["ufo"], model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
    stubFetch({ "john.json": { ...drawn, id: "x", place: { locations: [{ lat: 32.4, lng: -86.3 }] }, interpretation: { title: "Own", bodies: [body] } } })
    const element = await connect("john.json")
    const shadow = element.shadowRoot!
    const select = shadow.getElementById("interpretation") as HTMLSelectElement

    const french = document.createElement("div")
    french.lang = "fr"
    document.body.appendChild(french)
    french.appendChild(element)
    const compare = shadow.getElementById("compare-account") as HTMLButtonElement
    // The French messages arrive by a dynamic import, which takes what it takes under load.
    await waitFor(() => compare.title === "Comparer à l’observation")

    // Put somewhere else, it reads its recording again: the choice and the scene say the same thing.
    expect(select.value).toBe("witness")
    expect(element.scene.interpretation?.title).toBe("Own")
  })

  it("starts comparing where the page asks, and lets the reader stop", async () => {
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    element.setAttribute("compare-account", "")
    document.body.appendChild(element)
    expect(element.scene.compareAccount).toBe(true)
    ;(element.shadowRoot!.getElementById("compare-account") as HTMLButtonElement).click()
    expect(element.scene.compareAccount).toBe(false)
  })

  it("shows no choice where the raw account is all there is", async () => {
    const element = await connect("john.json")
    expect((element.shadowRoot!.getElementById("interpretation-choice") as HTMLElement).hidden).toBe(true)
  })

  it("names the case in the info panel by the case's own title, since no recording names its case", async () => {
    const johnUrl = new URL("john.json", location.href).href
    stubFetch({ "case.json": { id: "Case", title: "A case", events: [sightingEvent("john.json")] }, [johnUrl]: johnSighting, "john.json": johnSighting })
    const element = await connect("case.json")
    const shadow = element.shadowRoot!
    const rows = (): string[] => [...shadow.querySelectorAll("#info-observation-list dd")].map(dd => dd.textContent!)
    ;(shadow.getElementById("info-button") as HTMLButtonElement).click()
    expect(rows()).toContain("A case")
    // Even while the strip states the rest: the strip reads the recording, which cannot say it.
    ;(shadow.getElementById("labels-button") as HTMLButtonElement).click()
    expect(rows()).toContain("A case")

    // The same recording given directly belongs to no case at all.
    element.setAttribute("src", "john.json")
    await new Promise(resolve => setTimeout(resolve, 0))
    ;(shadow.getElementById("labels-button") as HTMLButtonElement).click()
    expect(rows()).not.toContain("A case")
  })

  it("names the case by its title in the reader's language when the case says it in several", async () => {
    const johnUrl = new URL("john.json", location.href).href
    stubFetch({ "case.json": { id: "Case", title: { en: "Phantom airships", fr: "Dirigeables fantômes" }, events: [sightingEvent("john.json")] }, [johnUrl]: johnSighting, "john.json": johnSighting })
    const element = await connect("case.json")
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("info-button") as HTMLButtonElement).click()
    const rows = [...shadow.querySelectorAll("#info-observation-list dd")].map(dd => dd.textContent!)
    expect(rows).toContain("Phantom airships")
    expect(rows).not.toContain("[object Object]")
  })

  it("reads a case's recordings as sitting BESIDE it, not beside the page — which is what lets one case file serve two hosts unchanged", async () => {
    // The same case is read from its rr0.org dossier's own page and from this site's player: resolved
    // against the page, the second would look for /play/observer-chiles.json.
    const chilesUrl = new URL("/dossier/ChilesWhitted/observer-chiles.json", location.href).href
    stubFetch({ "/dossier/ChilesWhitted/case.json": { events: [sightingEvent("observer-chiles.json")] }, [chilesUrl]: johnSighting })

    const element = await connect("/dossier/ChilesWhitted/case.json")

    expect(element.observerUrls).toEqual([chilesUrl])
  })

  it("replays only a case's sightings, not its other events — an analysis, a film, a confession", async () => {
    const johnUrl = new URL("john.json", location.href).href
    stubFetch({
      "case.json": { events: [
        { type: "event", eventType: "book", title: "The article" },
        sightingEvent("john.json"),
        { type: "event", eventType: "sighting" }
      ] },
      [johnUrl]: johnSighting
    })

    const element = await connect("case.json")

    expect(element.observerUrls).toEqual([johnUrl])
  })

  it("leaves an absolute sighting address alone, so a case can point at a recording on another host", async () => {
    stubFetch({ "case.json": { events: [sightingEvent("https://elsewhere.test/observer.json")] }, "https://elsewhere.test/observer.json": johnSighting })

    const element = await connect("case.json")

    expect(element.observerUrls).toEqual(["https://elsewhere.test/observer.json"])
  })

  it("refuses a bare list of recordings, the observer manifest of before cases, rather than misreading it", async () => {
    stubFetch({ "observers.json": ["john.json"] })
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement

    await expect(element.loadFromSrc("observers.json")).rejects.toThrow(/case\.json/)
    expect(element.observerUrls).toEqual([])
  })

  it("accepts src pointing directly at a single sighting.json, with no manifest file needed", async () => {
    stubFetch({ "sighting.json": johnSighting })

    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    element.setAttribute("src", "sighting.json")
    document.body.appendChild(element)
    await new Promise(resolve => setTimeout(resolve, 0))
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(element.observerUrls).toEqual(["sighting.json"])
    const scene = nestedScene(element) as unknown as { sightingData: typeof johnSighting }
    expect(scene.sightingData.observer?.id).toBe("john")
    const toolbar = element.shadowRoot!.getElementById("toolbar") as HTMLElement
    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    expect(toolbar.hidden).toBe(false) // info button still reachable
    expect(select.hidden).toBe(true) // nothing to pick between, plain text instead
  })

  it("opens the info panel on click, showing the app version link and the selected observer's observation metadata (date/location/case, not the observer name — already in the toolbar's account line)", async () => {
    stubFetch({ "john.json": { ...johnSighting, time: "1948-07-24T02:45", place: { locations: [{ lat: 32.4, lng: -86.3 }] } } })
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const infoButton = element.shadowRoot!.getElementById("info-button") as HTMLButtonElement
    const infoPanel = element.shadowRoot!.getElementById("info-panel") as HTMLElement
    expect(infoPanel.hidden).toBe(true)

    infoButton.click()

    expect(infoPanel.hidden).toBe(false)
    // The pen opens THIS observation in the editor — and it NAMES the recording rather than
    // shortening a same-origin one to a bare path: that shortening relied on ufoathome.org
    // redirecting any unknown path into the editor, which stopped being true once that domain
    // became a site with files of its own. The version link is now the application's home.
    const editLink = element.shadowRoot!.getElementById("edit-link") as HTMLAnchorElement
    expect(editLink.hidden).toBe(false)
    expect(editLink.href).toBe(
      `https://ufoathome.org/edit/?file=${encodeURIComponent(new URL("john.json", location.href).href)}`)
    const appLink = element.shadowRoot!.getElementById("info-app-link") as HTMLAnchorElement
    expect(appLink.href).toBe("https://ufoathome.org/")
    expect(appLink.textContent).toMatch(/^UFO@home v\d+\.\d+\.\d+$/)
    const observationList = element.shadowRoot!.getElementById("info-observation-list") as HTMLElement
    expect(observationList.textContent).toContain("32.4000, -86.3000")
    expect(observationList.textContent).not.toContain("Clarence Chiles") // already in the account line, not repeated here

    infoButton.click()
    expect(infoPanel.hidden).toBe(true)
  })

  it("shows description and tags in the info panel when present, omits both when absent", async () => {
    stubFetch({ "john.json": { ...johnSighting, description: "Bright light hovering over the field.", tags: ["hovering", "night"] } })
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const infoButton = element.shadowRoot!.getElementById("info-button") as HTMLButtonElement
    infoButton.click()

    const observationList = element.shadowRoot!.getElementById("info-observation-list") as HTMLElement
    expect(observationList.textContent).toContain("Bright light hovering over the field.")
    expect(observationList.textContent).toContain("hovering, night")
  })

  it("cites the account's sources, linked only when the address is a web one", async () => {
    stubFetch({
      "john.json": { ...johnSighting, sources: [{ title: "The post", authors: ["@someone"], url: "https://example.org/post/1" }] },
      "jane.json": { ...johnSighting, sources: [{ title: "Not a link", url: "javascript:alert(1)" }] }
    })
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    ;(element.shadowRoot!.getElementById("info-button") as HTMLButtonElement).click()
    const list = element.shadowRoot!.getElementById("info-observation-list") as HTMLElement
    expect(list.querySelector("a")?.getAttribute("href")).toBe("https://example.org/post/1")
    expect(list.textContent).toContain("The post, @someone")

    element.observerUrls = ["jane.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    ;(element.shadowRoot!.getElementById("info-button") as HTMLButtonElement).click()
    expect((element.shadowRoot!.getElementById("info-observation-list") as HTMLElement).querySelector("a")).toBeNull()
  })

  it("reads a recording whose values carry their provenance, instead of opening an empty panel", async () => {
    stubFetch({
      "john.json": {
        ...johnSighting,
        description: "An orb.",
        time: "2026-09-28T19:45",
        utcOffsetHours: { value: -7, basis: "derived", rationale: "PDT" },
        place: { value: { locations: [{ lat: 33.6, lng: -117.672 }] }, basis: "assumed", rationale: "city centre" }
      }
    })
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    ;(element.shadowRoot!.getElementById("info-button") as HTMLButtonElement).click()

    const list = element.shadowRoot!.getElementById("info-observation-list") as HTMLElement
    expect(list.textContent).toContain("33.6000, -117.6720")
    expect(list.textContent).toContain("An orb.")
    // Each line says how it is known: the date rests on a derived offset, the place on a guess.
    const tags = [...list.querySelectorAll(".basis")] as HTMLElement[]
    expect(tags.map(tag => tag.textContent)).toEqual(["derived", "assumed"])
    expect(tags[1].title).toBe("city centre")
  })

  it("shows neither description nor tags rows when the sighting has none", async () => {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const infoButton = element.shadowRoot!.getElementById("info-button") as HTMLButtonElement
    infoButton.click()

    const observationList = element.shadowRoot!.getElementById("info-observation-list") as HTMLElement
    expect(observationList.textContent).not.toContain("Description")
    expect(observationList.textContent).not.toContain("Tags")
  })

  it("closes the info panel on a click outside it, but not on a click inside it", async () => {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const infoButton = element.shadowRoot!.getElementById("info-button") as HTMLButtonElement
    const infoPanel = element.shadowRoot!.getElementById("info-panel") as HTMLElement
    const observationList = element.shadowRoot!.getElementById("info-observation-list") as HTMLElement
    infoButton.click()
    expect(infoPanel.hidden).toBe(false)

    observationList.click() // inside the panel — stays open
    expect(infoPanel.hidden).toBe(false)

    document.body.click() // outside the component entirely — closes it
    expect(infoPanel.hidden).toBe(true)

    // Re-opens cleanly afterwards — the outside-click listener wasn't left in some stuck state.
    infoButton.click()
    expect(infoPanel.hidden).toBe(false)
  })

  it("keeps the credits list collapsed until the credits link is clicked, and re-collapses when the panel closes", async () => {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const infoButton = element.shadowRoot!.getElementById("info-button") as HTMLButtonElement
    const creditsToggle = element.shadowRoot!.getElementById("info-credits-toggle") as HTMLButtonElement
    const creditsList = element.shadowRoot!.getElementById("info-credits-list") as HTMLElement
    infoButton.click()
    expect(creditsList.hidden).toBe(true)

    creditsToggle.click()
    expect(creditsList.hidden).toBe(false)

    infoButton.click() // close the panel
    infoButton.click() // reopen it
    expect(creditsList.hidden).toBe(true) // collapsed again, not left open from before
  })

  it("always lists the thunder sound credit, regardless of weather", async () => {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))

    const infoButton = element.shadowRoot!.getElementById("info-button") as HTMLButtonElement
    infoButton.click()

    const creditsList = element.shadowRoot!.getElementById("info-credits-list") as HTMLElement
    expect(creditsList.textContent).toContain("Thunder")
  })
})

describe("SightingElement i18n", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  it("loads the French 'Observation de' prefix when navigator.languages prefers fr", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR", "fr"])
    const element = mount()

    await waitFor(() => element.shadowRoot!.getElementById("account-prefix")!.textContent === "Observation de")

    spy.mockRestore()
  })

  /** A recording's own texts are read in the language the interface is in — see
   * SightingElement.loadLocaleMessages, and the "Celle du observateur : A craft standing on its legs"
   * that told them apart. */
  const bilingual = {
    ...johnSighting,
    description: { fr: "Un engin posé sur ses pieds", en: "A craft standing on its legs" }
  }

  /** The recording's own description, as the info panel reads it out. */
  function description(element: SightingElement): string {
    const shadow = element.shadowRoot!
    if ((shadow.getElementById("info-observation-list") as HTMLElement).childElementCount === 0) {
      ;(shadow.getElementById("info-button") as HTMLButtonElement).click()
    }
    return shadow.getElementById("info-observation-list")!.textContent ?? ""
  }

  it("reads the recording's own texts in French when navigator.languages prefers fr", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr", "en"])
    stubFetch({ "john.json": bilingual })
    const element = mount()
    element.observerUrls = ["john.json"]

    await waitFor(() => description(element).includes("Un engin posé sur ses pieds"))
    expect(description(element)).not.toContain("A craft standing on its legs")
    spy.mockRestore()
  })

  it("names the observers of a case in the reader's language when it comes after the case", async () => {
    const event = (url: string, en: string, fr: string) => ({ type: "event", eventType: "sighting", time: "2013-02-15", title: { en, fr }, url })
    const unnamed = { ...bilingual, observer: undefined }
    stubFetch({
      "case.json": { events: [event("eye.json", "Naked eye", "À l'œil nu"), event("dashcam.json", "Dashcam", "Caméra de tableau de bord")] },
      [new URL("eye.json", location.href).href]: unnamed, [new URL("dashcam.json", location.href).href]: unnamed
    })
    const section = document.createElement("section")
    section.lang = "en"
    document.body.appendChild(section)
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    section.appendChild(element)
    await element.loadFromSrc("case.json")
    const select = element.shadowRoot!.getElementById("observer") as HTMLSelectElement
    const names = () => [...select.options].map(option => option.textContent)
    await waitFor(() => names().join() === "Naked eye,Dashcam")
    select.value = select.options[1]!.value
    select.dispatchEvent(new Event("change"))

    const french = document.createElement("section")
    french.lang = "fr"
    document.body.appendChild(french)
    french.appendChild(element)
    await waitFor(() => names().join() === "À l'œil nu,Caméra de tableau de bord")
    expect(select.selectedIndex).toBe(1)
  })

  it("takes the page's language when put in it after being created, for its messages and the recording's texts alike", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr", "en"])
    stubFetch({ "john.json": bilingual })
    const section = document.createElement("section")
    section.lang = "en"
    document.body.appendChild(section)
    // Created before being put anywhere: the constructor sees no [lang] and only the browser's list.
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    section.appendChild(element)
    element.observerUrls = ["john.json"]

    await waitFor(() => description(element).length > 0)
    // Long enough for a French decision taken at construction to have landed, had it survived.
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(description(element)).toContain("A craft standing on its legs")
    expect(element.shadowRoot!.getElementById("account-prefix")!.textContent).toBe("Sighting of")
    spy.mockRestore()
  })

  it("falls back to the English 'Observation of' prefix when navigator.languages has no supported match", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-DE", "de"])
    const element = mount()
    await new Promise(resolve => setTimeout(resolve, 20))

    expect(element.shadowRoot!.getElementById("account-prefix")!.textContent).toBe("Sighting of")
    spy.mockRestore()
  })
})

/**
 * The info panel hands the reader the two lines it takes to put this very observation on their
 * own page — either as a replay or as the editor, both taking the same absolute `src`.
 */
/** The share button stands among the player's own, in a shadow tree of its own: found by walking down. */
function findDeep(root: ShadowRoot, id: string): HTMLElement | null {
  const direct = root.getElementById(id)
  if (direct) return direct
  for (const el of root.querySelectorAll("*")) {
    if (el.shadowRoot) {
      const found = findDeep(el.shadowRoot, id)
      if (found) return found
    }
  }
  return null
}

describe("SightingElement sharing", () => {
  beforeEach(() => {
    stubFetch({ "john.json": johnSighting })
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  async function mounted(): Promise<ShadowRoot> {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    return element.shadowRoot!
  }

  /** The share dialog's own tree, where the link and the code are: what the player slots in (its options) stays in its own. */
  const dialogOf = (shadow: ShadowRoot): ShadowRoot => shadow.getElementById("share-dialog")!.shadowRoot!

  it("offers the link that replays this very recording on the site's player", async () => {
    const shadow = await mounted()
    ;(findDeep(shadow, "share-button") as HTMLButtonElement).click()
    expect((dialogOf(shadow).getElementById("link") as HTMLTextAreaElement).value)
      .toBe("https://ufoathome.org/play/?file=" + encodeURIComponent("http://localhost:3000/john.json") + "&labels=0")
    expect(dialogOf(shadow).getElementById("dialog")!.hasAttribute("open")).toBe(true)
  })

  it("shares the replay and nothing else: the editor shares itself", async () => {
    const shadow = await mounted()
    ;(findDeep(shadow, "share-button") as HTMLButtonElement).click()
    expect(findDeep(shadow, "embed-kind-edit")).toBeNull()
    expect((dialogOf(shadow).getElementById("embed-markup") as HTMLTextAreaElement).value).not.toContain("editor")
  })

  it("carries the share options, each offered as the player is now", async () => {
    const shadow = await mounted()
    ;(findDeep(shadow, "share-button") as HTMLButtonElement).click()
    const tick = (id: string) => {
      const box = shadow.getElementById(id) as HTMLInputElement
      box.checked = !box.checked
      box.dispatchEvent(new Event("input"))
    }
    const link = () => (dialogOf(shadow).getElementById("link") as HTMLTextAreaElement).value
    const markup = () => (dialogOf(shadow).getElementById("embed-markup") as HTMLTextAreaElement).value
    expect((shadow.getElementById("share-opt-labels") as HTMLInputElement).checked).toBe(false)
    expect((shadow.getElementById("share-opt-milestones") as HTMLInputElement).checked).toBe(true)
    expect(link()).toContain("&labels=0")
    tick("share-opt-labels")
    expect(link()).not.toContain("labels=")
    expect(markup()).toContain(" show-labels></rr0-sighting>")
    tick("share-opt-labels")
    tick("share-opt-map")
    tick("share-opt-milestones")
    tick("share-opt-compare")
    expect(link()).toContain("&map=1&moments=0&compare=1")
    expect(link()).toContain("labels=0")
    expect(markup()).toContain(' show-observer-map hide-milestones compare-account></rr0-sighting>')
    expect(markup()).not.toContain("show-labels")
  })

  it("gives the link or the embed code on one screen, under the same options", async () => {
    const shadow = await mounted()
    ;(findDeep(shadow, "share-button") as HTMLButtonElement).click()
    const dialog = dialogOf(shadow)
    expect(dialog.getElementById("embed-box")!.hidden).toBe(true)
    expect(dialog.getElementById("link-box")!.hidden).toBe(false)
    ;(dialog.getElementById("embed-option") as HTMLButtonElement).click()
    expect(dialog.getElementById("embed-box")!.hidden).toBe(false)
    expect(dialog.getElementById("link-box")!.hidden).toBe(true)
    expect(shadow.getElementById("share-replay-options")).not.toBeNull()
    ;(dialog.getElementById("link-option") as HTMLButtonElement).click()
    expect(dialog.getElementById("link-box")!.hidden).toBe(false)
  })

  it("copies what is on show, the link or the code, from one line under either with Freeze beside Copy", async () => {
    const shadow = await mounted()
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } })
    ;(findDeep(shadow, "share-button") as HTMLButtonElement).click()
    const dialog = dialogOf(shadow)
    const copy = dialog.getElementById("copy") as HTMLButtonElement
    expect(copy.parentElement).toBe(dialog.getElementById("pin")!.closest("label")!.parentElement)
    copy.click()
    await Promise.resolve()
    expect(writeText).toHaveBeenLastCalledWith((dialog.getElementById("link") as HTMLTextAreaElement).value)
    ;(dialog.getElementById("embed-option") as HTMLButtonElement).click()
    copy.click()
    await Promise.resolve()
    expect(writeText).toHaveBeenLastCalledWith((dialog.getElementById("embed-markup") as HTMLTextAreaElement).value)
    vi.unstubAllGlobals()
  })

  it("no longer has the embed in the info panel", async () => {
    const shadow = await mounted()
    expect(shadow.getElementById("info-embed-toggle")).toBeNull()
  })
})

describe("SightingElement embed markup", () => {
  beforeEach(() => {
    stubFetch({ "john.json": johnSighting })
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  /** The share dialog's tree, on its embed view. */
  async function openEmbed(): Promise<ShadowRoot> {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    ;(findDeep(element.shadowRoot!, "share-button") as HTMLButtonElement).click()
    const dialog = element.shadowRoot!.getElementById("share-dialog")!.shadowRoot!
    ;(dialog.getElementById("embed-option") as HTMLButtonElement).click()
    return dialog
  }

  it("offers a self-contained replay snippet with an absolute src", async () => {
    const dialog = await openEmbed()
    const markup = (dialog.getElementById("embed-markup") as HTMLTextAreaElement).value

    expect(markup).toContain("<rr0-sighting src=\"http://localhost:3000/john.json\"></rr0-sighting>")
    expect(markup).toContain("rr0-sighting.mjs")
    expect(markup).toContain("<script type=\"module\"")
  })

  it("gives the current component, or this version for good once frozen, in the code and in the link", async () => {
    const dialog = await openEmbed()
    const markup = () => (dialog.getElementById("embed-markup") as HTMLTextAreaElement).value
    const link = () => (dialog.getElementById("link") as HTMLTextAreaElement).value
    const freeze = dialog.getElementById("pin") as HTMLInputElement
    expect(freeze.checked).toBe(false)
    expect(markup()).not.toContain("jsdelivr")
    expect(link()).not.toContain("v=")
    freeze.checked = true
    freeze.dispatchEvent(new Event("change"))
    expect(markup()).toContain(`src="https://cdn.jsdelivr.net/npm/@rr0/ufoathome@${__APP_VERSION__}/dist-embed-sighting/rr0-sighting.mjs"`)
    expect(link()).toContain(`&v=${__APP_VERSION__}`)
  })
})

/**
 * A account's time is what the observer's own clock said, never what the reader's clock would
 * say for the same instant: Chiles and Whitted saw their object at 02:45 over Montgomery, and
 * that stays 02:45 whoever opens the page from wherever.
 */
describe("SightingElement observation time", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  async function dateRowFor(time: string, extra: object = {}): Promise<string> {
    stubFetch({
      "x.json": { version: 5, time, place: { locations: [{ lat: 32.3792, lng: -86.3077 }] }, timeline: { keyframes: [] }, ...extra }
    })
    const element = mount()
    element.observerUrls = ["x.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    ;(element.shadowRoot!.getElementById("info-button") as HTMLButtonElement).click()
    const list = element.shadowRoot!.getElementById("info-observation-list")!
    return list.querySelector("dd")?.textContent ?? ""
  }

  it("shows the observer's own wall-clock time, with an explicit time zone", async () => {
    const shown = await dateRowFor("1948-07-24T02:45", { utcOffsetHours: -6 })
    expect(shown).toContain("2:45") // "July 24, 1948 at 2:45 AM" — the observer's clock, not the reader's
  })

  it("shows it unchanged when the time zone is only approximated from the longitude", async () => {
    const shown = await dateRowFor("1948-07-24T02:45")
    expect(shown).toContain("2:45") // "July 24, 1948 at 2:45 AM" — the observer's clock, not the reader's
  })
})

/**
 * Where the browser has the popover API, the info panel goes into the top layer — the one
 * placement a host page's own `overflow: hidden` wrapper cannot clip. rr0.org has exactly such a
 * wrapper (`div.wide`), which was cutting the panel's footer, and with it the link to the
 * observation's editor, clean off the page: nothing could scroll it back into view because an
 * absolutely-positioned panel adds nothing to the document's own height.
 */
describe("SightingElement info panel placement", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    delete (HTMLElement.prototype as { showPopover?: unknown }).showPopover
    delete (HTMLElement.prototype as { hidePopover?: unknown }).hidePopover
  })

  /** jsdom implements no popover at all, so the API is stubbed to exercise that path. */
  function withPopoverSupport(): { shown: string[] } {
    const shown: string[] = []
    ;(HTMLElement.prototype as { showPopover?: unknown }).showPopover = function (this: HTMLElement) {
      shown.push("show")
      this.dispatchEvent(Object.assign(new Event("toggle"), { newState: "open" }))
    }
    ;(HTMLElement.prototype as { hidePopover?: unknown }).hidePopover = function (this: HTMLElement) {
      shown.push("hide")
      this.dispatchEvent(Object.assign(new Event("toggle"), { newState: "closed" }))
    }
    return { shown }
  }

  it("declares the panel a popover and lets the browser's own invoker open it", () => {
    withPopoverSupport()
    const element = mount()
    const panel = element.shadowRoot!.getElementById("info-panel")!
    const button = element.shadowRoot!.getElementById("info-button")!

    expect(panel.getAttribute("popover")).toBe("auto")
    expect(panel.hasAttribute("hidden")).toBe(false) // the popover mechanism controls visibility
    expect(button.getAttribute("popovertarget")).toBe("info-panel")
  })

  it("follows the panel when the browser closes it on its own (Escape, click outside)", () => {
    withPopoverSupport()
    const element = mount()
    const panel = element.shadowRoot!.getElementById("info-panel")!
    const button = element.shadowRoot!.getElementById("info-button")!

    panel.dispatchEvent(Object.assign(new Event("toggle"), { newState: "open" }))
    expect(button.getAttribute("aria-expanded")).toBe("true")

    panel.dispatchEvent(Object.assign(new Event("toggle"), { newState: "closed" }))
    expect(button.getAttribute("aria-expanded")).toBe("false")
  })

  it("keeps the plain overlay, and its own outside-click close, without the API", () => {
    const element = mount()
    const panel = element.shadowRoot!.getElementById("info-panel")!
    const button = element.shadowRoot!.getElementById("info-button") as HTMLButtonElement

    expect(panel.hasAttribute("popover")).toBe(false)
    expect(button.hasAttribute("popovertarget")).toBe(false)

    button.click()
    expect(panel.hidden).toBe(false)
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }))
    expect(panel.hidden).toBe(true)
  })
})

/**
 * Both fold-outs live above the panel's sticky footer. After it, they open UNDERNEATH it — which
 * is how clicking Credits came to reveal a list nobody could see once the panel had a height cap.
 */
describe("SightingElement parameter labels", () => {
  beforeEach(() => {
    stubFetch({ "john.json": johnSighting })
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  async function mounted(showLabels = false): Promise<SightingElement> {
    const element = mount()
    if (showLabels) {
      element.setAttribute("show-labels", "")
    }
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    return element
  }

  function labels(element: SightingElement): string[] {
    return [...element.shadowRoot!.querySelectorAll(".param-label")].map(item => item.textContent!)
  }

  // A player dropped into an article is there to be watched, not to be a data sheet.
  it("shows no strip at all until a page or a reader asks for one", async () => {
    const element = await mounted()
    expect(element.shadowRoot!.getElementById("param-summary")!.hidden).toBe(true)
    expect(labels(element)).toEqual([])
  })

  it("brings the button it hangs off into view before opening, so the panel can be read", async () => {
    // The panel sizes itself to the room its anchor leaves. An anchor scrolled half out of the
    // window offers a region running past the bottom of it, and the panel then hangs off the screen
    // with nothing to scroll — its own box was never overfull, only partly invisible, which is how
    // a long description became unreachable.
    const element = await mounted()
    const button = element.shadowRoot!.getElementById("info-button")!
    const scrolled: unknown[] = []
    button.getBoundingClientRect = () => ({ top: 900, bottom: 1200, left: 0, right: 0, width: 0, height: 300 }) as DOMRect
    button.scrollIntoView = (...args: unknown[]) => scrolled.push(args)

    button.click()
    expect(scrolled).toHaveLength(1)

    // And nothing at all for a button the reader could already see, which is nearly every click.
    scrolled.length = 0
    button.getBoundingClientRect = () => ({ top: 10, bottom: 40, left: 0, right: 0, width: 0, height: 30 }) as DOMRect
    button.click()
    button.click()
    expect(scrolled).toHaveLength(0)
  })

  it("takes the map's licence line off the map, because this element has a credits list", async () => {
    // The licence has to be shown, not shown twice. This element has an info panel with credits in
    // it, so the map need not print the same words over the ground in 8-pixel type.
    const element = await mounted()
    const player = element.shadowRoot!.querySelector("rr0-scene")!.shadowRoot!.querySelector("rr0-ufo")! as unknown as {
      creditShownExternally: boolean
    }
    expect(player.creditShownExternally).toBe(true)
  })

  it("hands both player overlays down the two tags between the page and the player", async () => {
    // A page writes <rr0-sighting>, and the map and the moments live on a <rr0-ufo> two levels down
    // that the page has never heard of. Both the attributes already on the tag when it upgrades and
    // those set later have to arrive: the nested elements do not exist yet when the first is parsed.
    const player = (element: SightingElement) =>
      element.shadowRoot!.querySelector("rr0-scene")!.shadowRoot!.querySelector("rr0-ufo")!

    const preset = mount()
    preset.setAttribute("show-observer-map", "")
    preset.setAttribute("hide-milestones", "")
    preset.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(player(preset).hasAttribute("show-observer-map")).toBe(true)
    expect(player(preset).hasAttribute("hide-milestones")).toBe(true)

    const later = await mounted()
    for (const attribute of ["show-observer-map", "hide-milestones"]) {
      expect(player(later).hasAttribute(attribute)).toBe(false)
      later.setAttribute(attribute, "")
      expect(player(later).hasAttribute(attribute)).toBe(true)
      later.removeAttribute(attribute)
      expect(player(later).hasAttribute(attribute)).toBe(false)
    }
  })

  it("states the recording when the page asks with show-labels", async () => {
    stubFetch({ "john.json": { ...johnSighting, place: { locations: [{ lat: 32.4, lng: -86.3 }] } } })
    const element = await mounted(true)
    expect(element.shadowRoot!.getElementById("param-summary")!.hidden).toBe(false)
    expect(labels(element).some(text => text.includes("32°24′00″ N"))).toBe(true)
  })

  it("takes the same instruction from a script as from the markup", async () => {
    const element = await mounted()
    expect(element.showLabels).toBe(false)

    element.showLabels = true
    expect(element.hasAttribute("show-labels")).toBe(true)
    expect(labels(element).length).toBeGreaterThan(0)

    element.showLabels = false
    expect(element.hasAttribute("show-labels")).toBe(false)
    expect(labels(element)).toEqual([])
  })

  /*
   * The attribute IS the state, the way <details open> works — not a one-time instruction a
   * reader's click then silently invalidates. Without that, a page that declared show-labels and
   * a reader who closed the strip left the property lying, and setting it back to true did
   * nothing at all: the attribute had never come off.
   */
  it("reports what the reader did, and can be reopened afterwards", async () => {
    const element = await mounted(true)
    ;(element.shadowRoot!.getElementById("labels-button") as HTMLButtonElement).click()
    expect(element.showLabels).toBe(false)
    expect(element.hasAttribute("show-labels")).toBe(false)

    element.showLabels = true
    expect(labels(element).length).toBeGreaterThan(0)
  })

  // Same switch as the attribute, so a reader can always close what a page opened.
  it("lets the reader turn it on and off from the toolbar, beside the editor and the panel", async () => {
    const element = await mounted()
    const toggle = element.shadowRoot!.getElementById("labels-button") as HTMLButtonElement
    expect(toggle.getAttribute("aria-pressed")).toBe("false")

    toggle.click()
    expect(toggle.getAttribute("aria-pressed")).toBe("true")
    expect(labels(element).length).toBeGreaterThan(0)

    toggle.click()
    expect(labels(element)).toEqual([])
  })

  /*
   * With the strip showing, the panel's own date/place/case rows say again, in a worse form, what
   * is spelled out under the render. The description never goes: it is the one thing the strip
   * refuses to carry, because prose doesn't fit on a chip.
   */
  it("stops the info panel repeating what the strip already states, and leaves it the description", async () => {
    stubFetch({ "john.json": { ...johnSighting, description: "What John saw, at length.", place: { locations: [{ lat: 32.4, lng: -86.3 }] } } })
    const element = await mounted()
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("info-button") as HTMLButtonElement).click()
    const rows = (): string[] => [...shadow.querySelectorAll("#info-observation-list dt")].map(dt => dt.textContent!)
    expect(rows()).toContain("Location")

    ;(shadow.getElementById("labels-button") as HTMLButtonElement).click()
    expect(rows()).not.toContain("Location")
    expect(rows()).not.toContain("Date")
    // The description stays, in full: a recording opened with its strip on had a panel with a heading and nothing under it.
    expect(rows()).toContain("Description")
    expect([...shadow.querySelectorAll("#info-observation-list dd")].map(dd => dd.textContent)).toContain("What John saw, at length.")

    // And gives them back. The toggle lives inside the panel it re-cuts, so an earlier version
    // that only repopulated "while the panel is open" left these rows gone for good.
    ;(shadow.getElementById("labels-button") as HTMLButtonElement).click()
    expect(rows()).toContain("Location")
  })

  // Read-only: there is no form behind a player to send anyone back to.
  it("makes the labels statements, not controls", async () => {
    const element = await mounted(true)
    expect(element.shadowRoot!.querySelectorAll(".param-label button").length).toBe(0)
    expect([...element.shadowRoot!.querySelectorAll(".param-label")].every(item => item.tagName === "SPAN")).toBe(true)
  })

  /**
   * What a scheme concludes is a fact about the observation, so it belongs where the observation is
   * read — and for most people that is a page embedding this player, never the editor. The reading
   * ran in the editor alone at first, which meant nobody reading a case ever saw one.
   */
  it("states what the assessors made of the recording, as the editor does", async () => {
    const element = await mounted(true)
    await waitFor(() => labels(element).some(label => label.includes(sightingLabels_en.assessmentNames.coverage)), 2000)

    const nests = [...element.shadowRoot!.querySelectorAll(".param-nest")]
    const assessment = nests.find(nest => nest.querySelector(".param-nest-label")!.textContent === sightingLabels_en.assessmentGroup)!
    // Named by its group, and holding one line per scheme rather than one per criterion.
    const stated = [...assessment.querySelectorAll(".param-label")].map(item => item.textContent!)
    expect(stated.some(label => /%/.test(label))).toBe(true)
    expect(stated.every(label => label.trim() !== "")).toBe(true)
  })
})

describe("SightingElement info panel fold-outs", () => {
  beforeEach(() => {
    stubFetch({ "john.json": johnSighting })
  })

  afterEach(() => {
    document.body.innerHTML = ""
  })

  async function openPanel(): Promise<ShadowRoot> {
    const element = mount()
    element.observerUrls = ["john.json"]
    await new Promise(resolve => setTimeout(resolve, 0))
    ;(element.shadowRoot!.getElementById("info-button") as HTMLButtonElement).click()
    return element.shadowRoot!
  }

  it("puts the fold-out before the footer, so it does not open underneath it", async () => {
    const shadow = await openPanel()
    const children = [...shadow.getElementById("info-panel")!.children]
    const footer = children.findIndex(el => el.classList.contains("info-footer"))

    expect(children.findIndex(el => el.id === "info-credits-list")).toBeLessThan(footer)
  })

  it("folds the credits back when the panel is closed, so it reopens on the metadata", async () => {
    const shadow = await openPanel()
    ;(shadow.getElementById("info-credits-toggle") as HTMLButtonElement).click()

    ;(shadow.getElementById("info-button") as HTMLButtonElement).click() // close the panel
    ;(shadow.getElementById("info-button") as HTMLButtonElement).click() // and reopen it

    expect(shadow.getElementById("info-credits-list")!.hidden).toBe(true)
  })
})

describe("Where a recording opens, as the element's attributes say it", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  const recording = (time?: string) => ({
    version: 5 as const,
    observer: { id: "w", title: "A witness" },
    ...(time ? { time } : {}),
    timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 600_000, shapes: [] }] }
  })
  const openedAt = (attributes: Record<string, string>, time?: string): number => {
    const element = document.createElement(SIGHTING_ELEMENT_NAME) as SightingElement
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
    document.body.appendChild(element)
    element.sightingData = recording(time) as never
    return (nestedScene(element).ufoElement as unknown as { currentTime: number }).currentTime / 1000
  }

  it("opens at the start when nothing is said", () => {
    expect(openedAt({})).toBe(0)
  })

  it("takes start-time as a length of time from the start, as durations are said", () => {
    expect(openedAt({ "start-time": "125" })).toBe(125)
    expect(openedAt({ "start-time": "1:30" })).toBe(90)
    expect(openedAt({ "start-time": "1m30s" })).toBe(90)
    expect(openedAt({ "start-time": "PT2M" })).toBe(120)
  })

  it("opens at the start for a length it cannot read", () => {
    expect(openedAt({ "start-time": "soon" })).toBe(0)
    expect(openedAt({ "start-time": "" })).toBe(0)
  })

  it("takes start-clock as a time said during the observation, placed by the recording's own start", () => {
    const start = "2026-08-11T02:30"
    expect(openedAt({ "start-clock": "02:33:15" }, start)).toBe(195)
    expect(openedAt({ "start-clock": "2026-08-11T02:31" }, start)).toBe(60)
  })

  it("lets the time said win over the length when the recording can place it, and falls back on the length when it cannot", () => {
    const start = "2026-08-11T02:30"
    expect(openedAt({ "start-clock": "02:33", "start-time": "10" }, start)).toBe(180)
    // A recording with no time of day gives a time said nothing to count from.
    expect(openedAt({ "start-clock": "02:33", "start-time": "10" }, "2026")).toBe(10)
    expect(openedAt({ "start-clock": "02:33" })).toBe(0)
  })
})
