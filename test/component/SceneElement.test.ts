import { UfoElement } from "../../src/component/UfoElement.js"
import { DecorAircraftHearing } from "../../src/engine/place/DecorAircraftHearing.js"
import { describe, expect, it, afterEach, beforeAll, beforeEach, vi } from "vitest"
import { registerScene, SCENE_ELEMENT_NAME, AIRCRAFT_CHANGE_EVENT } from "../../src/component/SceneElement.js"
import type { AircraftProvider, AircraftTraffic } from "../../src/engine/traffic/AircraftProvider.js"
import type { UpperAir, UpperAirProvider } from "../../src/engine/traffic/UpperAirProvider.js"
import { AircraftAudio } from "../../src/audio/AircraftAudio.js"
import type { DataSource } from "../../src/engine/source/DataSource.js"
import type { SceneElement } from "../../src/component/SceneElement.js"

registerScene()

/** Calls the element makes into the two things that animate the weather — the renderer's own frame
 * loop and the ambient beds. Recorded module-side (the element builds both itself and exposes
 * neither) and cleared per test. */
const animationsRunning: boolean[] = []
const audioPaused: boolean[] = []
/** What the element told the renderer about being in sight or not. */
const sightCalls: string[] = []
/** The offsets the element hands the renderer for the clouds, per tick. */
const cloudOffsets: { global: { x: number; z: number }; layers: Record<string, { x: number; z: number }> }[] = []
const thunderPlayed: number[] = []
/** What the bed of what is around was last asked to play at, as the scene asked it (see WeatherAudio.setAround). */
const aroundPlayed: number[] = []
/** Every sky the element hands the renderer, so a test can see whether editing the observation
 * actually rebuilt the fall or silently left the previous one standing. */
const meteorShowersSet: { count: number; altitudeDeg: number }[] = []
const astronomySet = vi.fn()
/** Every setting of the observer's own lamps the element hands the renderer: undefined is no beam at all. */
const headlightsSet: unknown[] = []
/** The id the mocked renderer answers to a pick of air traffic, if a test points at one. */
const pickedTraffic: { id?: string } = {}
/** Every decor list and presence table the element hands the renderer, to see what air traffic reaches it. */
const decorSet: { id: string }[][] = []
/** What the mocked renderer says its 3D models are credited as: one entry per object that wears one, so the same credit as often as it is worn. */
const rendererModelCredits: { title: string; author?: string; license: string; sourceUrl?: string }[] = []
const presenceSet: ReadonlyMap<string, { fromMs: number; untilMs: number }>[] = []
/** Every list of trails the element hands the renderer. */
const contrailsSet: { id: string; points: { forms: boolean; persistent: boolean }[] }[][] = []
/**
 * What the record of the air aloft answers: nothing real, ever. "Could not be read" unless a test says otherwise (see upperAirSource), and the
 * places it was asked for, so that a test can see where.
 */
const upperAirAsked: { lat: number; lng: number }[] = []
let upperAirAnswer: UpperAir = { status: "failed" }
const upperAirSource: DataSource<UpperAirProvider> = {
  id: "stub-air", name: "Stub air", credit: "Weather data by Open-Meteo.com (stub)", creditUrl: "https://example.test/air",
  create: () => ({ between: async place => { upperAirAsked.push(place); return upperAirAnswer } })
}

// jsdom's <canvas> can back neither WebGL nor Web Audio, so both are stubbed whole — same reason
// and shape as SightingElement.test.ts's identical SceneRenderer mock.
vi.mock("../../src/render3d/SceneRenderer.js", () => ({
  SceneRenderer: class {
    resize(): void {}
    setObserverPose(): void {}
    setCloudRendering(): void {}
    setCloudOffset(global: { x: number; z: number }, layers: Record<string, { x: number; z: number }>): void {
      cloudOffsets.push({ global, layers })
    }
    setGait(): void {}
    setTerrainOrigin(): void {}
    setObserverRoute(): void {}
    setPlaceMeshHides(): void {}
    setObserverHeadlights(headlights: unknown): void { headlightsSet.push(headlights) }
    setStatedRoads(): void {}
    setAdoptedRoads(): void {}
    surveyedRoads(): undefined { return undefined }
    setTraces(): void {}
    setTracesShown(): void {}
    get currentTerrainAttribution(): undefined {
      return undefined
    }
    setDecorModelProvider(): void {}
    get currentDecorModelCredits(): unknown[] {
      return rendererModelCredits
    }
    setAstronomy(): void { astronomySet() }
    setShowCompass(): void {}
    setCompassPoints(): void {}
    setCompassForced(): void {}
    setWeather(): void {}
    setDecor(decor: { id: string }[]): void { decorSet.push(decor) }
    groundAltitudeM = 0
    setDecorPresence(presence: ReadonlyMap<string, { fromMs: number; untilMs: number }>): void { presenceSet.push(presence) }
    setDecorSunlight(): void {}
    setContrails(trails: { id: string; points: { forms: boolean; persistent: boolean }[] }[]): void { contrailsSet.push(trails) }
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
    pickTrafficAt(): string | undefined {
      return pickedTraffic.id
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
    setMeteorShower(meteors: { t: number; durationMs: number }[], altitudeDeg: number): void {
      this.meteors = meteors
      meteorShowersSet.push({ count: meteors.length, altitudeDeg })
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
    suspend(): void {
      sightCalls.push("suspend")
    }
    resume(): void {
      sightCalls.push("resume")
    }
    releaseContext(): void {}
    restoreContext(): void {}
    stopTwinkle(): void {}
    setAnimationsRunning(running: boolean): void {
      animationsRunning.push(running)
    }
  }
}))

vi.mock("../../src/render3d/WeatherAudio.js", () => ({
  WeatherAudio: class {
    resume(): void {}
    setAmbient(): void {}
    setAround(rms: number): void {
      aroundPlayed.push(rms)
    }
    setOutsideHeard(): void {}
    setLevel(): void {}
    dispose(): void {}
    playThunder(): void {
      thunderPlayed.push(1)
    }
    setPaused(paused: boolean): void {
      audioPaused.push(paused)
    }
  }
}))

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
  globalThis.fetch = (() => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })) as unknown as typeof fetch
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver
})

const rainyJson = {
  version: 5 as const,
  durationSeconds: 4,
  timeline: {
    keyframes: [
      {
        t: 0,
        shapes: [
          {
            sourceId: "ufo-1",
            shape: {
              kind: "oval" as const,
              bounds: { x: 10, y: 10, width: 40, height: 20 },
              color: "#39ff14",
              angle: 0,
              transparency: 0,
              haloScale: 1,
              selected: false
            }
          }
        ]
      }
    ]
  },
  weatherTrack: {
    keyframes: [
      {
        t: 0,
        weather: {
          cloudCover: 0.9,
          cloudDarkness: 0.8,
          precipitationType: "rain" as const,
          precipitationIntensity: 0.7,
          windDirectionDeg: 0,
          windSpeed: 4,
          storm: true
        }
      }
    ]
  }
}

function mount(): SceneElement {
  const element = document.createElement(SCENE_ELEMENT_NAME) as SceneElement
  document.body.appendChild(element)
  element.sightingData = rainyJson
  animationsRunning.length = 0
  audioPaused.length = 0
  thunderPlayed.length = 0
  aroundPlayed.length = 0
  meteorShowersSet.length = 0
  return element
}

it("shows the compass while the pointer is over the scene, or when forced", async () => {
  const element = mount()
  const renderer = (element as unknown as { sceneRenderer: { setCompassForced(shown: boolean): void } }).sceneRenderer
  const shown = vi.spyOn(renderer, "setCompassForced")
  const canvas = element.ufoElement.canvasElement
  canvas.dispatchEvent(new MouseEvent("pointermove", { clientX: 10, clientY: 10, bubbles: true, composed: true }))
  expect(shown).toHaveBeenLastCalledWith(true)
  canvas.dispatchEvent(new MouseEvent("pointerleave"))
  expect(shown).toHaveBeenLastCalledWith(false)
  element.setCompassForced(true)
  expect(shown).toHaveBeenLastCalledWith(true)
  element.setCompassForced(false)
  expect(shown).toHaveBeenLastCalledWith(false)
  // What is under the pointer is asked again at the next frame (see handlePointerMove): let it be, before the page goes.
  await new Promise(resolve => requestAnimationFrame(resolve))
  element.remove()
})

it("uses the current sway for both camera rotation and movement on a seek", () => {
  const element = mount()
  const scene = element as unknown as {
    applySceneAt(t: number): void
    sceneRenderer: { setGait(): void, setObserverPose(): void, updateDecorAnchoring(): void }
  }
  const sway = vi.spyOn(scene.sceneRenderer, "setGait")
  const pose = vi.spyOn(scene.sceneRenderer, "setObserverPose")
  const position = vi.spyOn(scene.sceneRenderer, "updateDecorAnchoring")
  scene.applySceneAt(750)
  expect(sway).toHaveBeenCalledBefore(pose)
  expect(sway).toHaveBeenCalledBefore(position)
  element.remove()
})

it("does not rebuild astronomy for centimetres of observer motion, but follows a significant move", () => {
  const element = mount()
  element.sightingData = {
    ...rainyJson,
    time: "1965-07-01T05:45",
    utcOffsetHours: 1,
    place: { locations: [{ lat: 43.84, lng: 5.96 }] }
  }
  const internal = element as unknown as { applySceneAt(t: number): void; lastSkyKey?: string; sceneCanvas: HTMLCanvasElement }
  internal.sceneCanvas.height = 600
  const location = { lat: 43.84, lng: 5.96, pitchDeg: 0, fovDeg: 60, elevationM: 0 }
  element.ufoElement.sighting.observerTrack.addKeyframe(0, location)
  internal.lastSkyKey = undefined
  internal.applySceneAt(0)
  astronomySet.mockClear()
  // Edit the resolved geographic position without replacing the recording or resetting its cache.
  for (let i = 1; i <= 10; i++) {
    location.lat += 1e-8
    element.ufoElement.sighting.observerTrack.addKeyframe(0, location)
    internal.applySceneAt(0)
  }
  expect(astronomySet).not.toHaveBeenCalled()
  location.lat += 1
  element.ufoElement.sighting.observerTrack.addKeyframe(0, location)
  internal.applySceneAt(0)
  expect(astronomySet).toHaveBeenCalledOnce()
  element.remove()
})

describe("SceneElement weather follows the player", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

describe("the clouds of a record along the day", () => {
  const record = { id: "era5", name: "ERA5 (Open-Meteo)", url: "https://example.org/era5" }
  const layers = [{ id: "record-mid", type: "unknown", baseM: 3500, thicknessM: 800, coverage: 0.6, sizeM: 2500, density: 1 }]
  const weather = { cloudLayers: layers, cloudCover: 0.6, windSpeed: 10, windDirectionDeg: 90 }

  /** The offset of the middle layer at the start of an observation at `hour` UTC. */
  function offsetAt(hour: number, source: boolean, extra: object = {}): { x: number; z: number } {
    const element = document.createElement(SCENE_ELEMENT_NAME) as SceneElement
    document.body.appendChild(element)
    cloudOffsets.length = 0
    element.sightingData = {
      ...rainyJson,
      time: `2026-10-03T${String(hour).padStart(2, "0")}:00`,
      utcOffsetHours: 0,
      place: { locations: [{ lat: 48.9, lng: 2.2 }] },
      weatherTrack: { keyframes: [{ t: 0, weather }] },
      ...(source ? { weatherSource: record } : {}),
      ...extra
    } as never
    element.ufoElement.currentTime = 0
    const last = cloudOffsets.at(-1)!
    element.remove()
    return last.layers["record-mid"]
  }

  it("drifts them with the wind as the hours go by, when the weather is a record's", () => {
    const noon = offsetAt(12, true)
    const one = offsetAt(13, true)
    expect(noon.x - one.x).toBeCloseTo(36_000, -1)
  })

  it("leaves a sky somebody wrote where it is, whatever the hour", () => {
    expect(offsetAt(12, false)).toEqual(offsetAt(13, false))
  })

  it("leaves a layer holding clouds somebody placed where they put them", () => {
    const held = [{ ...layers[0], instances: [{ id: "c", eastM: 0, northM: 1000, baseM: 3500, thicknessM: 800, widthM: 1500, depthM: 1500, rotationDeg: 0, density: 1 }] }]
    const track = { keyframes: [{ t: 0, weather: { ...weather, cloudLayers: held } }] }
    expect(offsetAt(12, true, { weatherTrack: track })).toEqual(offsetAt(13, true, { weatherTrack: track }))
  })
})

describe("the lamps of what the observer rides", () => {
  /** The last setting the element gave the observer's lamps, for a recording whose witness rides `kind`. */
  function lampsAboard(kind: string): unknown {
    const element = document.createElement(SCENE_ELEMENT_NAME) as SceneElement
    document.body.appendChild(element)
    headlightsSet.length = 0
    const road = ["car", "van", "truck", "motorcycle", "generic"].includes(kind)
    // Seated, with no track of its own: the vehicle that goes with the witness (see ObserverRide.carriedTrack).
    const ride = road
      ? { id: "ride", kind: "vehicle", eastM: 0, northM: 0, observerSide: "front-left", engine: { kind } }
      : { id: "ride", kind: "aircraft", eastM: 0, northM: 0, observerSide: "left", aircraftSound: kind }
    element.sightingData = { ...rainyJson, place: { locations: [{ lat: 48.9, lng: 2.2 }] }, decor: [ride] } as never
    element.ufoElement.currentTime = 0
    const last = headlightsSet.at(-1)
    element.remove()
    return last
  }

  it("lights a road vehicle's beam", () => {
    expect(lampsAboard("van")).toMatchObject({ setting: "auto" })
  })

  // Two spot lights given to Duboc's A320 left every lit surface undrawn, its flight deck first.
  it("gives no beam to a machine that is flown", () => {
    expect(lampsAboard("airliner-narrow")).toBeUndefined()
    expect(lampsAboard("business-jet")).toBeUndefined()
  })
})

describe("the loader of a scene", () => {
  it("shows the project's logo while the first frame waits, over a black that is whole", () => {
    const element = mount()
    const root = element.shadowRoot!
    const loader = root.getElementById("scene-loader")!
    const logo = loader.querySelector("img.scene-loader-logo") as HTMLImageElement
    expect(logo).not.toBeNull()
    expect(logo.alt).toBe("UFO@home")
    // A data URI: what waits must not itself wait for a request, nor be missing from a page that embeds the scene from another site.
    expect(logo.src.startsWith("data:image/png;base64,")).toBe(true)
    expect(logo.src.length).toBeLessThan(3000)
    const css = root.querySelector("style")!.textContent!
    const rule = /\.scene-loader \{[^}]*\}/.exec(css)![0]
    expect(rule).toMatch(/background:\s*#000\b/)
  })

  it("puts \"this is not a video\" above the logo, and the other sentence under it", () => {
    const loader = mount().shadowRoot!.getElementById("scene-loader")!
    const order = [...loader.children].map(child => child.id || child.tagName)
    const meter = loader.querySelector(".scene-loader-meter")!
    expect(order.indexOf("scene-loader-not-video")).toBeLessThan(order.indexOf(meter.tagName))
    expect(order.indexOf(meter.tagName)).toBeLessThan(order.indexOf("scene-loader-note"))
  })

  it("fills the same logo as the accessible progress bar and clears it on a new selection", () => {
    const scene = mount()
    const loader = scene.shadowRoot!.getElementById("scene-loader")!
    const renderer = (scene as unknown as { sceneRenderer: {
      onFirstFrameHold(holding: boolean): void
      onFirstFrameProgress(percent: number): void
    } }).sceneRenderer
    const check = (percent: number) => {
      expect(loader.getAttribute("aria-valuenow")).toBe(String(percent))
      expect(loader.style.getPropertyValue("--progress")).toBe(`${percent}%`)
    }
    expect(loader.querySelector<HTMLImageElement>(".scene-loader-fill")!.src)
      .toBe(loader.querySelector<HTMLImageElement>(".scene-loader-logo")!.src)
    renderer.onFirstFrameHold(true)
    check(0)
    renderer.onFirstFrameProgress(48)
    check(48)
    renderer.onFirstFrameHold(true)
    check(0)
    renderer.onFirstFrameHold(false)
    check(100)
    expect(loader.hidden).toBe(true)
  })
})

describe("a scene out of sight", () => {
  let notify: (visible: boolean) => void
  const original = globalThis.IntersectionObserver

  beforeEach(() => {
    sightCalls.length = 0
    globalThis.IntersectionObserver = class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        notify = visible => callback([{ isIntersecting: visible }])
      }
      observe(): void {}
      disconnect(): void {}
    } as unknown as typeof IntersectionObserver
  })

  afterEach(() => {
    globalThis.IntersectionObserver = original
  })

  it("is suspended when it leaves the screen, and woken when it returns", () => {
    mount()
    notify(false)
    expect(sightCalls.at(-1)).toBe("suspend")
    notify(true)
    expect(sightCalls.at(-1)).toBe("resume")
  })

  it("is never suspended when it says it is always live, as the scene a seek preview is drawn from is", () => {
    const Watching = globalThis.IntersectionObserver
    let watchers = 0
    globalThis.IntersectionObserver = class extends (Watching as unknown as new (callback: IntersectionObserverCallback) => object) {
      constructor(callback: IntersectionObserverCallback) {
        super(callback)
        watchers++
      }
    } as unknown as typeof IntersectionObserver
    const element = document.createElement(SCENE_ELEMENT_NAME) as SceneElement
    element.setAttribute("always-live", "")
    document.body.appendChild(element)
    element.sightingData = rainyJson
    expect(watchers).toBe(0)
    // And one that does not say so is watched.
    document.body.appendChild(document.createElement(SCENE_ELEMENT_NAME))
    expect(watchers).toBe(1)
  })

  it("waits for a promised recording instead of preparing the empty placeholder on connection", () => {
    const element = document.createElement(SCENE_ELEMENT_NAME) as SceneElement
    const internal = element as unknown as { sceneRenderer: { recordingPending: boolean }, updateAstronomy(t: number): void }
    internal.sceneRenderer.recordingPending = true
    const update = vi.spyOn(internal, "updateAstronomy")
    document.body.appendChild(element)
    expect(update).not.toHaveBeenCalled()
    element.sightingData = rainyJson
    expect(update).toHaveBeenCalled()
  })

  it("prepares the requested opening pose without computing the scene at zero first", () => {
    const element = mount()
    const update = vi.spyOn(element as unknown as { updateAstronomy(t: number): void }, "updateAstronomy")
    element.setRecording({ ...rainyJson, timeline: { keyframes: [{ t: 5000, shapes: [] }] } }, 3200)
    expect(element.ufoElement.currentTime).toBe(3200)
    expect(update.mock.calls).toEqual([[3200]])
    update.mockClear()
    element.sightingData = rainyJson
    expect(update.mock.calls).toEqual([[0]])
  })

  it("holds the clock behind the loader and starts a replay from where it was", async () => {
    const element = mount()
    element.ufoElement.togglePlayPause()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(element.ufoElement.playbackState).toBe("playing")
    // The loader comes: what was playing stops, and a request to play waits for it to go.
    element.ufoElement.holdClock(true)
    expect(element.ufoElement.playbackState).not.toBe("playing")
    element.ufoElement.play()
    expect(element.ufoElement.playbackState).not.toBe("playing")
    element.ufoElement.holdClock(false)
    expect(element.ufoElement.playbackState).toBe("playing")
  })

  it("shows a manual switch at once, skips the outgoing copy and delays the next automatic hold again", () => {
    const element = mount()
    const loader = element.shadowRoot!.getElementById("scene-loader")!
    const renderer = (element as unknown as { sceneRenderer: {
      framesDrawn: number, frame(): void, onFirstFrameHold(holding: boolean): void
    } }).sceneRenderer
    renderer.framesDrawn = 1
    renderer.frame = vi.fn()
    element.requestImmediateLoader()
    expect(loader.hidden).toBe(true)
    element.holdForNewScene(Promise.resolve(), "keep-frame")
    renderer.onFirstFrameHold(true)
    expect(loader.hidden).toBe(false)
    expect(loader.classList.contains("immediate")).toBe(true)
    expect(renderer.frame).not.toHaveBeenCalled()
    renderer.onFirstFrameHold(false)
    expect(loader.hidden).toBe(true)
    expect(loader.classList.contains("immediate")).toBe(false)
    element.holdForNewScene(Promise.resolve(), "keep-frame")
    renderer.onFirstFrameHold(true)
    expect(loader.classList.contains("delayed")).toBe(true)
    element.requestImmediateLoader()
    expect(loader.classList.contains("immediate")).toBe(true)
    renderer.onFirstFrameHold(false)
  })

  it("retains the outgoing picture outside the resizing frame until the next render", () => {
    const element = mount()
    const shadow = element.shadowRoot!
    const renderer = (element as unknown as { sceneRenderer: {
      framesDrawn: number, frame(): void, onFirstFrameHold(holding: boolean): void
    } }).sceneRenderer
    renderer.framesDrawn = 1
    renderer.frame = () => { renderer.framesDrawn++ }
    const source = shadow.querySelector<HTMLCanvasElement>("#scene-canvas")!
    source.width = 800
    element.holdForNewScene(Promise.resolve(), "keep-frame")
    renderer.onFirstFrameHold(true)
    const retained = shadow.querySelector<HTMLCanvasElement>(".scene-transition")!
    expect(retained.parentElement).toBe(shadow.getElementById("stage"))
    source.width = 600
    element.holdForNewScene()
    element.holdForNewScene(Promise.resolve(), "keep-frame")
    expect(shadow.querySelector(".scene-transition")).toBe(retained)
    expect(retained.width).toBe(800)
    expect(renderer.framesDrawn).toBe(2)
    const loader = shadow.getElementById("scene-loader")!
    expect(loader.parentElement).toBe(retained.parentElement)
    expect(loader.hidden).toBe(false)
    expect(loader.classList.contains("delayed")).toBe(true)
    expect(shadow.querySelector("style")!.textContent).toMatch(/\.scene-loader\.delayed \{[^}]*animation-delay: 1s/)
    renderer.onFirstFrameHold(false)
    expect(loader.hidden).toBe(true)
    expect(retained.isConnected).toBe(false)
  })

  it("keeps a decoded transition cover through play and observer selection until the first frame", () => {
    const element = mount()
    const loader = element.shadowRoot!.getElementById("scene-loader")!
    const hold = (element as unknown as { sceneRenderer: { onFirstFrameHold: (holding: boolean) => void } }).sceneRenderer.onFirstFrameHold
    const cover = new Image()
    element.holdForNewScene(Promise.resolve(), cover)
    hold(true)
    element.holdForNewScene()
    hold(true)
    element.ufoElement.play()
    expect(cover.isConnected).toBe(true)
    expect(loader.hidden).toBe(true)
    hold(false)
    expect(cover.isConnected).toBe(false)
    expect(loader.hidden).toBe(true)
    hold(true)
    expect(loader.hidden).toBe(false)
  })

  it("shows the cover instead of the loader until play is asked, then the loader for what is left of the wait", () => {
    const element = mount()
    const shadow = element.shadowRoot!
    const loader = shadow.getElementById("scene-loader")!
    const poster = shadow.getElementById("scene-poster") as HTMLImageElement
    const hold = (element as unknown as { sceneRenderer: { onFirstFrameHold: (holding: boolean) => void } }).sceneRenderer.onFirstFrameHold
    hold(true)
    expect(loader.hidden).toBe(false)
    element.showPoster("https://example.test/cover.jpg")
    expect(poster.hidden).toBe(false)
    expect(loader.hidden).toBe(true)
    // Neither controls nor account's moment over it, as over the loader.
    const stage = element.ufoElement.shadowRoot!.getElementById("stage")!
    expect(stage.classList.contains("controls-held")).toBe(true)
    expect(stage.classList.contains("caption-held")).toBe(true)
    // Prepared behind it: the scene is whole, and play lets it be seen with no loader.
    hold(false)
    expect(stage.classList.contains("controls-held")).toBe(true)
    element.ufoElement.play()
    expect(poster.hidden).toBe(true)
    expect(loader.hidden).toBe(true)
    expect(stage.classList.contains("controls-held")).toBe(false)
    // Another recording, not ready when play is asked: the loader takes the poster's place.
    element.showPoster("https://example.test/cover.jpg")
    hold(true)
    expect(loader.hidden).toBe(true)
    element.ufoElement.play()
    expect(poster.hidden).toBe(true)
    expect(loader.hidden).toBe(false)
  })

  it("puts up the cover of a recording it reads from an address, relative to that address", async () => {
    const fetched = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ ...rainyJson, image: "cover.svg" })))
    try {
      const element = mount()
      await element.loadFromSrc("https://example.test/demo/rec.json")
      const poster = element.shadowRoot!.getElementById("scene-poster") as HTMLImageElement
      expect(poster.hidden).toBe(false)
      expect(poster.src).toBe("https://example.test/demo/cover.svg")
    } finally {
      fetched.mockRestore()
    }
  })

  it("leaves a replay that was paused paused when the loader goes", async () => {
    const element = mount()
    element.ufoElement.holdClock(true)
    element.ufoElement.holdClock(false)
    expect(element.ufoElement.playbackState).not.toBe("playing")
  })

  it("pauses a replay that is playing, and leaves it paused on its return", async () => {
    const element = mount()
    element.ufoElement.togglePlayPause()
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(element.ufoElement.playbackState).toBe("playing")
    notify(false)
    expect(element.ufoElement.playbackState).not.toBe("playing")
    notify(true)
    expect(element.ufoElement.playbackState).not.toBe("playing")
  })
})

  // A paused replay is one frozen instant of a sighting: rain still falling and still audible over
  // it would be the reader's own room, not the observer's evening.
  it("runs the animations and the beds only while playing", async () => {
    const element = mount()
    element.ufoElement.togglePlayPause()
    // Play starts animating on the player's first frame, not synchronously: the scene follows the
    // nested player's own timeupdate, which is what a frame produces (pause, below, forces one).
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(animationsRunning.at(-1)).toBe(true)
    expect(audioPaused.at(-1)).toBe(false)

    element.ufoElement.togglePlayPause()
    expect(animationsRunning.at(-1)).toBe(false)
    expect(audioPaused.at(-1)).toBe(true)
  })

  it("leaves them stopped while merely scrubbing", () => {
    const element = mount()
    element.ufoElement.currentTime = 2000
    expect(animationsRunning.every(running => !running)).toBe(true)
    expect(audioPaused.every(paused => paused)).toBe(true)
  })

  // Paused is paused for the picture as for the sound, in an editor as in a replay: a sky that moves
  // while no time passes is wrong, and an editor left open cost a graphics card's worth of redrawing.
  it("leaves the picture and the sound stopped while paused, whoever composes the element", () => {
    const element = mount()
    element.ufoElement.currentTime = 2000
    expect(animationsRunning.every(running => !running)).toBe(true)
    expect(audioPaused.length).toBeGreaterThan(0)
    expect(audioPaused.every(paused => paused)).toBe(true)
  })

  // The clap is deliberately delayed by the distance sound travels (see handleLightningFlash), so
  // one can outlive the flash that caused it.
  it("drops a thunderclap still in flight when the replay is paused", () => {
    vi.useFakeTimers()
    try {
      const element = mount()
      element.ufoElement.togglePlayPause()
      // What playback does on reaching a flash 3.4 km away: its clap is due ten seconds later.
      const flash = { t: 0, azimuthDeg: 0, distanceM: 3430, cloudToGround: true, strokes: [{ offsetMs: 0, intensity: 1 }], channelSeed: 1 }
      ;(element as unknown as { handleLightningFlash: (f: typeof flash) => void }).handleLightningFlash(flash)
      element.ufoElement.togglePlayPause()
      vi.advanceTimersByTime(10_000)
      expect(thunderPlayed).toHaveLength(0)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe("meteor scheduling", () => {
  // The in-place-editing regression this pairs with lives in SightingEditorElement.test.ts: it only
  // bites through the recorder's own form, which mutates ONE Sighting, where assigning sightingData
  // here builds a fresh one every time and would hide it.
  /** The Geminid peak over Provence: the radiant stands 77 degrees up at 3 a.m., which is about as
   * strong as any sky this project can look up ever gets. */
  const geminidNight = {
    time: "2023-12-14T03:00",
    utcOffsetHours: 1,
    place: { locations: [{ lat: 43.8379, lng: 5.9822 }] },
    durationSeconds: 300
  }

  function edit(element: SceneElement, changes: Record<string, unknown>): void {
    // Edited IN PLACE, the way the recorder's own form does it — the same instance, mutated.
    const data = element.sightingData
    Object.assign(data, changes)
    element.sightingData = data
  }

  it("answers a request for the next meteor from the sky as it is now, not as it was", () => {
    // nextMeteor is asked by the toolbar, which may run before the scene next paints. It has to
    // schedule on demand rather than report "no meteors" from a sky not yet worked out.
    const element = mount()
    edit(element, geminidNight)
    meteorShowersSet.length = 0
    edit(element, { ...geminidNight, durationSeconds: 600 })
    element.meteorByRank(0)
    expect(meteorShowersSet.length).toBeGreaterThan(0)
  })

  it("leaves the sky alone when nothing it was built from has moved", () => {
    const element = mount()
    edit(element, geminidNight)
    meteorShowersSet.length = 0
    element.meteorByRank(0)
    element.meteorByRank(0)
    expect(meteorShowersSet).toEqual([])
  })

  it("offers only meteors the playhead can actually be moved to", () => {
    // The fall covers the DECLARED observation, which is routinely far longer than what was
    // recorded of it: a five-minute sighting with forty seconds of drawn track has most of its
    // meteors beyond the end of the timeline. Seeking to one of those clamps to the last frame,
    // where nothing is burning — the button then looks broken while doing exactly what it says.
    const element = mount()
    edit(element, geminidNight)
    const schedule = [...(element as unknown as { sceneRenderer: { meteorSchedule: { t: number; durationMs: number }[] } }).sceneRenderer.meteorSchedule]
    expect(schedule.length).toBeGreaterThan(1)
    // Only the recording's own first forty seconds can be played back.
    const recordedMs = 40_000
    const ufo = element.shadowRoot!.querySelector("rr0-ufo")!
    Object.defineProperty(ufo, "seekableDuration", { get: () => recordedMs, configurable: true })
    expect(schedule.some(meteor => meteor.t > recordedMs)).toBe(true)
    for (let rank = 0; rank < 6; rank++) {
      const answer = element.meteorByRank(rank)
      if (!answer) break
      expect(answer.t).toBeLessThanOrEqual(recordedMs)
    }
  })

  it("offers nothing at all when the recording ends before the first meteor falls", () => {
    const element = mount()
    edit(element, geminidNight)
    const ufo = element.shadowRoot!.querySelector("rr0-ufo")!
    Object.defineProperty(ufo, "seekableDuration", { get: () => 1000, configurable: true })
    expect(element.meteorByRank(0)).toBeUndefined()
  })
})

describe("which meteor gets offered", () => {
  const geminidNight = {
    time: "2023-12-14T03:00",
    utcOffsetHours: 1,
    place: { locations: [{ lat: 43.8379, lng: 5.9822 }] },
    durationSeconds: 300
  }

  function edit(element: SceneElement, changes: Record<string, unknown>): void {
    const data = element.sightingData
    Object.assign(data, changes)
    element.sightingData = data
  }

  function scheduleOf(element: SceneElement): { t: number; durationMs: number; brightness: number }[] {
    return [...(element as unknown as { sceneRenderer: { meteorSchedule: { t: number; durationMs: number; brightness: number }[] } }).sceneRenderer.meteorSchedule]
  }

  it("offers the brightest one first, not whichever fell first", () => {
    // Measured before this existed: walking the night in order opened on a meteor of brightness
    // 0.007 — rendering three times dimmer than the stars around it. Brightness is a cubed draw,
    // so most of a shower sits near the threshold of being seen at all and chronological order
    // lands there nearly every time. A control that says "show me one" owes the reader one they
    // can actually see. The sky is untouched; only the order the examples come in.
    const element = mount()
    edit(element, geminidNight)
    const schedule = scheduleOf(element)
    const brightest = schedule.reduce((a, b) => (b.brightness > a.brightness ? b : a))
    const first = element.meteorByRank(0)!
    expect(first.t).toBe(Math.round(brightest.t + brightest.durationMs * 0.45))
    expect(schedule.some(meteor => meteor.t < brightest.t)).toBe(true)
  })

  it("walks down the ranking, never repeating until it wraps", () => {
    const element = mount()
    edit(element, geminidNight)
    const count = scheduleOf(element).length
    const seen = new Set<number>()
    for (let rank = 0; rank < count; rank++) seen.add(element.meteorByRank(rank)!.t)
    expect(seen.size).toBe(count)
    // And round again rather than running out.
    expect(element.meteorByRank(count)!.t).toBe(element.meteorByRank(0)!.t)
  })

  it("gives the same answer for the same rank, so asking is free of side effects", () => {
    // The toolbar asks for rank 0 purely to decide whether to offer the button at all.
    const element = mount()
    edit(element, geminidNight)
    expect(element.meteorByRank(0)).toEqual(element.meteorByRank(0))
  })
})

describe("A account whose observer said what it was", () => {
  const body = { id: "craft", model: { id: "sphere" }, track: [{ t: 0, eastM: 0, northM: 10, onGround: true }] }
  const recording = { version: 5 as const, place: { locations: [{ lat: 34, lng: -106.9 }] }, timeline: { keyframes: [] }, interpretation: { title: "Own", bodies: [body] } }

  it("is drawn in the round, the way they gave it, by every scene", () => {
    const element = mount()
    element.sightingData = recording
    expect(element.interpretation?.title).toBe("Own")
    // And a recording that says nothing in metres, as its angles.
    element.sightingData = { ...recording, interpretation: undefined }
    expect(element.interpretation).toBeUndefined()
  })

  it("is drawn as its angles where the scene is told to, as the editor's is", () => {
    const element = mount()
    element.accountInTheRound = false
    element.sightingData = recording
    expect(element.interpretation).toBeUndefined()
  })
})

describe("SceneElement air traffic", () => {
  const AT = "2025-12-30T12:00"
  const paris = { lat: 48.99, lng: 2.45, pitchDeg: 0, fovDeg: 60, elevationM: 0 }
  const noon = Date.UTC(2025, 11, 30, 12)
  let sourceNumber = 0

  afterEach(() => {
    document.body.innerHTML = ""
    decorSet.length = 0
    presenceSet.length = 0
  })

  /**
   * A source whose provider answers as told, and counts what it was asked: for the aircraft drawn (`asked`), and apart, over the hour
   * before, for the trails alone (`trailsAsked`, see SceneElement.TRAIL_LOOKBACK_MS).
   */
  const stubSource = (answer: AircraftTraffic, mayCover = true) => {
    const asked: { startMs: number; endMs: number }[] = []
    const trailsAsked: { startMs: number; endMs: number }[] = []
    const provider: AircraftProvider = {
      citation: "stub citation",
      mayCover: () => mayCover,
      between: async (_observer, startMs, endMs) => {
        ;(endMs - startMs > 1_800_000 ? trailsAsked : asked).push({ startMs, endMs })
        return answer
      }
    }
    const source: DataSource<AircraftProvider> = { id: `stub-${++sourceNumber}`, name: "Stub", credit: "Stub credit", creditUrl: "https://example.test/", create: () => provider }
    return { source, asked, trailsAsked }
  }

  /** One aircraft flying over the observer for a minute from the recording's start. */
  const overhead: AircraftTraffic = {
    status: "found",
    tracks: [{ icao: 0xabc123, nonIcao: false, points: [0, 20_000, 40_000, 60_000].map(t => ({ t: noon + t, lat: 48.99, lng: 2.45 + t * 1e-7, altitudeFt: 30000 })) }]
  }

  const weatherOf = (weather: object) => ({ keyframes: [{ t: 0, weather: { cloudCover: 0, cloudDarkness: 0, cloudBaseM: 2000, precipitationType: "none", precipitationIntensity: 0, windDirectionDeg: 0, windSpeed: 0, storm: false, ...weather } }] })
  const mountAt = (time: string | undefined, source: DataSource<AircraftProvider>, weather?: object) => {
    const element = mount()
    element.setAircraftSource(source)
    element.setUpperAirSource(upperAirSource)
    element.sightingData = { ...rainyJson, ...(weather ? { weatherTrack: weatherOf(weather) } : {}), time, utcOffsetHours: 0, place: { locations: [{ lat: paris.lat, lng: paris.lng }] } } as never
    element.ufoElement.sighting.observerTrack.addKeyframe(0, paris)
    const internal = element as unknown as { applySceneAt(t: number): void; sceneCanvas: HTMLCanvasElement }
    internal.sceneCanvas.height = 600
    return { element, tick: (t = 0) => internal.applySceneAt(t) }
  }

  it("puts the aircraft of the record into the scene's decor, each there only while it was recorded", async () => {
    const { source, asked } = stubSource(overhead)
    const { element, tick } = mountAt(AT, source)
    const changed = vi.fn()
    element.addEventListener(AIRCRAFT_CHANGE_EVENT, changed)
    tick()
    expect(element.aircraftState.status).toBe("loading")
    // The traffic runtime is a chunk imported on first use, which under the whole suite's load takes longer than waitFor's default second.
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"), { timeout: 10_000 })
    expect(changed).toHaveBeenCalled()
    expect(asked).toHaveLength(1)
    tick()
    const decor = decorSet[decorSet.length - 1]
    expect(decor.map(object => object.id)).toEqual(["traffic-abc123-0"])
    expect(presenceSet[presenceSet.length - 1].get("traffic-abc123-0")).toEqual({ fromMs: 0, untilMs: 60_000 })
    expect(element.aircraftState).toMatchObject({ status: "ready", shown: 1, total: 1, credit: "Stub credit" })
    element.remove()
  })

  it("credits a 3D model once however many aircraft wear it", () => {
    const { element } = mountAt(AT, stubSource({ status: "found", tracks: [] }).source)
    const a320 = { title: "Airbus A320, logo-free variant", author: "amvlab", license: "CC BY 4.0", sourceUrl: "https://github.com/amvlab/aircraft-models" }
    rendererModelCredits.push(a320, { ...a320 }, { ...a320 }, { title: "Boeing 737, logo-free variant", author: "amvlab", license: "CC BY 4.0" })
    try {
      expect(element.decorModelCredits.map(credit => credit.title)).toEqual(["Airbus A320, logo-free variant", "Boeing 737, logo-free variant"])
    } finally {
      rendererModelCredits.length = 0
      element.remove()
    }
  })

  describe("the trails of the aircraft", () => {
    /** The air aloft as the record states it: the same at every level, hour by hour. */
    const air = (temperatureC: number, relativeHumidity: number): UpperAir => {
      const level = (pressureHpa: number) => ({ pressureHpa, temperatureC, relativeHumidity, windSpeedMs: 20, windFromDeg: 270 })
      const levels = [500, 400, 300, 250, 200, 150].map(level)
      return { status: "found", source: { id: "stub-air", name: "Stub air", url: "https://example.test/air" }, samples: [{ t: noon - 3_600_000, levels }, { t: noon + 3_600_000, levels }] }
    }

    afterEach(() => {
      contrailsSet.length = 0
      upperAirAsked.length = 0
      upperAirAnswer = { status: "failed" }
    })

    it("asks the air aloft at the observer's place and gives the renderer the trails the exhaust makes in it", async () => {
      upperAirAnswer = air(-58, 0.6)
      const { source } = stubSource(overhead)
      const { element, tick } = mountAt(AT, source)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      await vi.waitFor(() => expect(element.aircraftState.trailCredit).toBeDefined())
      tick()
      expect(upperAirAsked).toContainEqual({ lat: 48.99, lng: 2.45 })
      const trails = contrailsSet[contrailsSet.length - 1]
      expect(trails.map(trail => trail.id)).toEqual(["traffic-abc123-0"])
      expect(trails[0].points.every(point => point.forms)).toBe(true)
      expect(element.aircraftState.trailCredit).toMatchObject({ credit: expect.stringContaining("Open-Meteo") })
      element.remove()
    })

    it("says what the air makes of the exhaust of an aircraft pointed at", async () => {
      upperAirAnswer = air(-58, 0.6)
      const { source } = stubSource(overhead)
      const { element, tick } = mountAt(AT, source)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.trailCredit).toBeDefined())
      tick()
      expect(element.trafficInfoAt("traffic-abc123-0")?.contrail).toMatchObject({ persistent: expect.any(Boolean) })
      element.remove()
    })

    it("draws no trail when the record of the air could not be read, and leaves the aircraft as they are", async () => {
      const { source } = stubSource(overhead)
      const { element, tick } = mountAt(AT, source)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      await vi.waitFor(() => expect(upperAirAsked.length).toBeGreaterThan(0))
      tick()
      expect(contrailsSet.every(trails => trails.length === 0)).toBe(true)
      expect(element.aircraftState.trailCredit).toBeUndefined()
      expect(decorSet[decorSet.length - 1].map(object => object.id)).toEqual(["traffic-abc123-0"])
      element.remove()
    })

    it("asks nothing for a scene whose record holds no aircraft", async () => {
      const { source } = stubSource({ status: "found", tracks: [] })
      const { element, tick } = mountAt(AT, source)
      const before = upperAirAsked.length
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      expect(upperAirAsked).toHaveLength(before)
      element.remove()
    })
  })

  it("asks apart, for their trails alone, the aircraft of the hour before the recording, once there are aircraft to draw", async () => {
    const { source, asked, trailsAsked } = stubSource(overhead)
    const { element, tick } = mountAt(AT, source)
    tick()
    await vi.waitFor(() => expect(trailsAsked).toHaveLength(1))
    expect(trailsAsked[0].startMs).toBe(noon - 3_600_000)
    expect(trailsAsked[0].endMs).toBe(asked[0].endMs)
    element.remove()
  })

  it("asks five minutes before the recording and a minute after: its first instant is not an empty sky, and the sound of what is heard then left earlier", async () => {
    const { source, asked } = stubSource({ status: "found", tracks: [] })
    const { element, tick } = mountAt(AT, source)
    tick()
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    expect(asked[0].startMs).toBe(noon - 300_000)
    expect(asked[0].endMs).toBeGreaterThanOrEqual(noon + 60_000)
    element.remove()
  })

  it("hands the renderer the same list while nothing has changed, so that it does not rebuild the decor", async () => {
    const { source } = stubSource(overhead)
    const { element, tick } = mountAt(AT, source)
    tick()
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    tick(0)
    tick(10_000)
    tick(20_000)
    const last = decorSet.slice(-3)
    expect(last[1]).toBe(last[0])
    expect(last[2]).toBe(last[0])
    element.remove()
  })

  it("asks once per window and place, not once per tick", async () => {
    const { source, asked } = stubSource(overhead)
    const { element, tick } = mountAt(AT, source)
    for (let t = 0; t < 5; t++) tick(t * 1000)
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    for (let t = 0; t < 5; t++) tick(t * 1000)
    expect(asked).toHaveLength(1)
    element.remove()
  })

  it("does not ask a source about a date it cannot hold", () => {
    const { source, asked } = stubSource(overhead, false)
    const { element, tick } = mountAt("1965-07-01T05:45", source)
    tick()
    expect(element.aircraftState.status).toBe("outside")
    expect(asked).toHaveLength(0)
    element.remove()
  })

  it("does not ask without a date", () => {
    const { source, asked } = stubSource(overhead)
    const { element, tick } = mountAt(undefined, source)
    tick()
    expect(element.aircraftState.status).toBe("outside")
    expect(asked).toHaveLength(0)
    element.remove()
  })

  it("leaves the recording's own decor as it was when the record does not cover the window or cannot be read", async () => {
    for (const status of ["outside", "failed"] as const) {
      const { source } = stubSource({ status })
      const { element, tick } = mountAt(AT, source)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe(status === "failed" ? "unavailable" : "outside"))
      tick()
      expect(decorSet[decorSet.length - 1]).toBe(element.ufoElement.sighting.decor)
      element.remove()
    }
  })

  it("draws them again as what they are once the record says: a helicopter's size and lamps, from its type", async () => {
    const described = stubSource(overhead)
    ;(described.source as { create: () => AircraftProvider }).create = () => ({
      citation: "stub", mayCover: () => true, between: async () => overhead,
      describe: async () => ({ registration: "F-HABC", type: "EC35", category: "A7" })
    })
    const { element, tick } = mountAt(AT, described.source)
    tick()
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    // Drawn at once as a generic airliner, then refined.
    await vi.waitFor(() => {
      tick()
      const object = decorSet[decorSet.length - 1].find(candidate => candidate.id === "traffic-abc123-0") as { sizeM?: { widthM: number } } | undefined
      expect(object?.sizeM?.widthM).toBeCloseTo(10.2, 1)
    })
    const refined = decorSet[decorSet.length - 1].find(candidate => candidate.id === "traffic-abc123-0") as { lights?: { id: string }[] }
    // By day, a light helicopter's lamps are taken as off.
    expect(refined.lights).toEqual([])
    element.remove()
  })

  it("keeps drawing what it has when the record cannot say what the aircraft are", async () => {
    const failing = stubSource(overhead)
    ;(failing.source as { create: () => AircraftProvider }).create = () => ({
      citation: "stub", mayCover: () => true, between: async () => overhead,
      describe: async () => { throw new Error("shard unreachable") }
    })
    const { element, tick } = mountAt(AT, failing.source)
    tick()
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    await new Promise(resolve => setTimeout(resolve, 20))
    tick()
    const object = decorSet[decorSet.length - 1].find(candidate => candidate.id === "traffic-abc123-0") as { sizeM?: { widthM: number } } | undefined
    expect(object?.sizeM?.widthM).toBeCloseTo(34.1, 1)
    element.remove()
  })

  /** Hovers the canvas, as the reader's pointer does, and returns what the tooltip says. */
  const hover = (element: SceneElement, altKey = false): string | undefined => {
    const canvas = element.ufoElement.canvasElement
    canvas.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: canvas.width, height: canvas.height, right: canvas.width, bottom: canvas.height, x: 0, y: 0, toJSON: () => "" }) as DOMRect
    // Away from the recording's own shape, which is painted over everything and would answer for it.
    canvas.dispatchEvent(new MouseEvent("pointermove", { clientX: 200, clientY: 100, altKey, bubbles: true, composed: true }))
    const tooltip = element.shadowRoot!.getElementById("hover-tooltip")!
    return tooltip.hidden ? undefined : tooltip.textContent!
  }

  it("repaints what the player laid over the picture from a body once an edited interpretation has moved it", () => {
    const { element } = mountAt(AT, stubSource(overhead).source)
    const repaint = vi.spyOn(element.ufoElement, "repaintChrome")
    element.interpretation = { title: "Edited", bodies: [] } as never
    expect(repaint).toHaveBeenCalled()
    repaint.mockClear()
    element.compareAccount = true
    expect(repaint).toHaveBeenCalled()
    element.remove()
  })

  it("switches between a trail name and its measurements without moving the pointer", () => {
    const { element } = mountAt(AT, stubSource(overhead).source)
    const name = "Luminous trail"
    const detail = () => name + " — Zond IV, 60 km up, 500 km away"
    vi.spyOn(element, "pickAt").mockReturnValue({ kind: "reentry", id: "entry", name, detail })
    expect(hover(element)).toBe(name)
    const tooltip = element.shadowRoot!.getElementById("hover-tooltip")!
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Alt", altKey: true }))
    expect(tooltip.textContent).toBe(detail())
    document.dispatchEvent(new KeyboardEvent("keyup", { key: "Alt" }))
    expect(tooltip.textContent).toBe(name)
    element.remove()
  })

  it("opens the menu of a witness clicked in the picture, which then neither plays nor pauses, but not at the end of a look round", () => {
    const { element } = mountAt(AT, stubSource(overhead).source)
    const canvas = element.ufoElement.canvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 }) as DOMRect
    const inside = element as unknown as { witnessAt: () => string | undefined }
    const witness = vi.spyOn(inside, "witnessAt").mockReturnValue("jane.json")
    const toggled = vi.spyOn(element.ufoElement, "togglePlayPause").mockImplementation(() => {})
    const asked = vi.fn((event: Event) => event.preventDefault())
    element.ufoElement.addEventListener("witnessmenu", asked)
    const click = (from = 100) => {
      canvas.dispatchEvent(new MouseEvent("pointerdown", { clientX: from, clientY: 100 }))
      canvas.dispatchEvent(new MouseEvent("click", { clientX: 100, clientY: 100 }))
    }
    click()
    expect([asked.mock.calls.length, toggled.mock.calls.length]).toEqual([1, 0])
    click(300)
    expect(asked).toHaveBeenCalledTimes(1)
    // A right click asks for the same, in place of the browser's menu.
    const right = new MouseEvent("contextmenu", { clientX: 100, clientY: 100, cancelable: true })
    canvas.dispatchEvent(right)
    expect([asked.mock.calls.length, right.defaultPrevented]).toEqual([2, true])
    asked.mockClear()
    toggled.mockClear()
    witness.mockReturnValue(undefined)
    click()
    expect([asked.mock.calls.length, toggled.mock.calls.length]).toEqual([0, 1])
    element.remove()
  })

  it("gives a decor object's size and distance only while Alt is held, and measures them only then", () => {
    const { element } = mountAt(AT, stubSource(overhead).source)
    const detail = vi.fn(() => "Tree 1 — 2 × 2 × 11.8 m, 540 m away")
    vi.spyOn(element, "pickAt").mockReturnValue({ kind: "decor", id: "t1", name: "Tree 1", detail })
    expect(hover(element)).toBe("Tree 1")
    expect(detail).not.toHaveBeenCalled()
    expect(hover(element, true)).toBe("Tree 1 — 2 × 2 × 11.8 m, 540 m away")
    expect(detail).toHaveBeenCalledTimes(1)
    element.remove()
  })

  it("tells who an aircraft pointed at is, how it flies, where it is and how it sounds", async () => {
    const described = stubSource(overhead)
    ;(described.source as { create: () => AircraftProvider }).create = () => ({
      citation: "stub", mayCover: () => true, between: async () => overhead,
      describe: async () => ({ registration: "F-GKXA", type: "A320", category: "A3" })
    })
    const { element, tick } = mountAt(AT, described.source)
    tick()
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    await vi.waitFor(() => expect(element.trafficInfoAt("traffic-abc123-0")?.registration).toBe("F-GKXA"))
    // Half way through its minute over the observer.
    ;(element as unknown as { lastTimeMs: number }).lastTimeMs = 30_000
    pickedTraffic.id = "traffic-abc123-0"
    const lines = hover(element)!.split("\n")
    pickedTraffic.id = undefined
    expect(lines[0]).toBe("F-GKXA · Airbus A320")
    expect(lines[1]).toBe("30,000 ft")
    expect(lines[2]).toMatch(/km away, \d+° above the horizon/)
    expect(lines[lines.length - 1]).toBe("A compatible candidate, not an identification")
    expect(lines.some(line => /Heard at|Not audible|cannot be worked out/.test(line))).toBe(true)
    element.remove()
  })

  it("says nothing of an id that is not an aircraft of the record, nor of one no longer in the sky", async () => {
    const { source } = stubSource(overhead)
    const { element, tick } = mountAt(AT, source)
    tick()
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    expect(element.trafficInfoAt("shack")).toBeUndefined()
    expect(element.trafficInfoAt("traffic-abc123-0")).toBeDefined()
    ;(element as unknown as { lastTimeMs: number }).lastTimeMs = 10 * 60_000
    expect(element.trafficInfoAt("traffic-abc123-0")).toBeUndefined()
    pickedTraffic.id = "traffic-abc123-0"
    expect(hover(element)).toBeUndefined()
    pickedTraffic.id = undefined
    element.remove()
  })

  describe("the sound of the aircraft", () => {
    const calm = {}
    /** An aircraft low over the observer, near enough to be heard: 600 m up, passing at a minute into the recording, from a minute before it to `untilS` seconds in. */
    const lowUntil = (untilS: number): AircraftTraffic => ({
      status: "found",
      tracks: [{
        icao: 0xabc123, nonIcao: false,
        points: Array.from({ length: Math.floor((untilS + 60) / 5) + 1 }, (_, i) => -60_000 + i * 5000)
          .map(t => ({ t: noon + t, lat: 48.99, lng: 2.45 + (t - 60_000) * 1.5e-6, altitudeFt: 2000 }))
      }]
    })
    const low = lowUntil(180)

    /** Only the spies of these tests are taken off: the file's own (the canvas's context, the fetch) stand for all of them. */
    const spies: { mockRestore(): void }[] = []
    const spyOn = <M extends "setVoices" | "setPaused" | "resume" | "prepare">(method: M) => {
      const spy = vi.spyOn(AircraftAudio.prototype, method)
      spies.push(spy)
      return spy
    }
    afterEach(() => {
      for (const spy of spies) spy.mockRestore()
      spies.length = 0
    })

    it("gives the ear of the decor's aircraft a height over the ground, as their tracks are, whatever the altitude of the place", async () => {
      const voices = vi.spyOn(DecorAircraftHearing.prototype, "voices")
      spies.push(voices)
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      ;(element as unknown as { sceneRenderer: { groundAltitudeM: number } }).sceneRenderer.groundAltitudeM = 1400
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      tick(60_000)
      expect(voices.mock.calls[voices.mock.calls.length - 1][2].heightM).toBe(0)
    })

    it("plays what is heard at the instant shown, from the first tick, once there are aircraft", async () => {
      const setVoices = spyOn("setVoices")
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      tick(60_000)
      const heard = setVoices.mock.calls[setVoices.mock.calls.length - 1][0]
      expect(heard.map(voice => voice.id)).toEqual(["traffic-abc123-0"])
      expect(heard[0].levelDbA).toBeGreaterThan(50)
      expect(heard[0].bandAmplitudes.some(amplitude => amplitude > 0)).toBe(true)
      expect(typeof setVoices.mock.calls[setVoices.mock.calls.length - 1][1]).toBe("number")
      element.remove()
    })

    it("keeps the sound of an aircraft after it has left the record, which is still arriving", async () => {
      const setVoices = spyOn("setVoices")
      // Recorded until 65 s into the recording, five seconds after it passes over: at 67 s it is gone from the record and its sound, which left it two seconds before, is not.
      const { source } = stubSource(lowUntil(66))
      const { element, tick } = mountAt(AT, source, calm)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      tick(67_000)
      expect(setVoices.mock.calls[setVoices.mock.calls.length - 1][0].map(voice => voice.id)).toEqual(["traffic-abc123-0"])
      element.remove()
    })

    it("plays an aircraft against the calm and not against a wind that masks it, as the same sound is no louder for the weather", async () => {
      const setVoices = spyOn("setVoices")
      // Twelve kilometres off, at 2 000 ft: a faint rumble over a calm night, and nothing over a fresh wind in the trees.
      const farOff: AircraftTraffic = { status: "found", tracks: [{ icao: 0xabc123, nonIcao: false, points: Array.from({ length: 49 }, (_, i) => i * 5000 - 120_000).map(t => ({ t: noon + 60_000 + t, lat: 48.99 + 0.11, lng: 2.45 + t * 1.5e-6, altitudeFt: 2000 })) }] }
      const voicesIn = async (weather: object) => {
        setVoices.mockClear()
        const { source } = stubSource(farOff)
        const { element, tick } = mountAt(AT, source, weather)
        tick()
        await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
        tick(70_000)
        const voices = setVoices.mock.calls[setVoices.mock.calls.length - 1][0]
        element.remove()
        return voices
      }
      expect((await voicesIn({})).length).toBe(1)
      expect((await voicesIn({ windSpeed: 12 })).length).toBe(0)
    })

    it("is played in proportion to the weather the scene plays: as loud as its bed for a sound at the weather's own level", async () => {
      const setVoices = spyOn("setVoices")
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, { windSpeed: 4 })
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      tick(60_000)
      const [voice] = setVoices.mock.calls[setVoices.mock.calls.length - 1][0]
      // A bed of wind at 4 m/s over 20 is played at a fifth, and a sound over it by that much, at the amplitude of the level over it.
      expect(voice.bandAmplitudes.some(amplitude => amplitude > 0.04)).toBe(true)
      element.remove()
    })

    it("plays nothing before there are aircraft, and builds no sound for a scene that never has any", async () => {
      const setVoices = spyOn("setVoices")
      const { source } = stubSource(low, false)
      const { element, tick } = mountAt("1965-07-01T05:45", source, calm)
      tick()
      tick(1000)
      expect(setVoices).not.toHaveBeenCalled()
      element.remove()
    })

    it("is silenced when the traffic goes", async () => {
      const setVoices = spyOn("setVoices")
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      tick(60_000)
      expect(setVoices.mock.calls[setVoices.mock.calls.length - 1][0]).toHaveLength(1)
      element.setAircraftSource(stubSource({ status: "outside" }).source)
      tick(60_000)
      expect(setVoices.mock.calls[setVoices.mock.calls.length - 1][0]).toEqual([])
      element.remove()
    })

    it("prepares on a primary play press and again when a held playback actually starts", async () => {
      const prepare = spyOn("prepare")
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      tick(60_000)
      const player = element.ufoElement
      const button = player.shadowRoot!.getElementById("play-pause")!
      button.dispatchEvent(new MouseEvent("pointerdown", { button: 2 }))
      expect(prepare).not.toHaveBeenCalled()
      button.dispatchEvent(new MouseEvent("pointerdown", { button: 0 }))
      expect(prepare).toHaveBeenCalledTimes(1)
      player.holdClock(true)
      player.play()
      expect(player.playbackState).not.toBe("playing")
      expect(prepare).toHaveBeenCalledTimes(1)
      player.holdClock(false)
      expect(prepare).toHaveBeenCalledTimes(2)
      player.pause()
      element.remove()
    })

    it("is paused with the clock, as every sound of the scene is", async () => {
      const setPaused = spyOn("setPaused")
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      // Made paused, since the recording is not playing.
      expect(setPaused).toHaveBeenCalledWith(true)
      element.remove()
    })

    /** A scene whose recording is playing, as the player's page makes it. */
    const playingScene = async () => {
      const resume = spyOn("resume")
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      resume.mockClear()
      return { element, resume }
    }
    // Defined on the instance, not spied: a spy is kept by vitest, and keeps the element it was set on.
    const playbackOf = (element: HTMLElement, state: string) =>
      Object.defineProperty((element as unknown as { ufoElement: object }).ufoElement, "playbackState", { get: () => state, configurable: true })

    /** A recording with nothing to hear of its own: no vehicle, no rain, no wind. */
    const silentJson = {
      ...rainyJson,
      weatherTrack: { keyframes: [{ t: 0, weather: { cloudCover: 0, cloudDarkness: 0, precipitationType: "none" as const, precipitationIntensity: 0, windDirectionDeg: 0, windSpeed: 0, storm: false } }] }
    }

    it("hears the record's aircraft against what is around the observer, which it does not play: a busy road masks an airliner at cruise", async () => {
      const { source } = stubSource(overhead)
      const quiet = mountAt(AT, source, calm)
      quiet.tick()
      await vi.waitFor(() => expect(quiet.element.aircraftState.status).toBe("ready"))
      quiet.tick(20_000)
      const heardInQuiet = (quiet.element as unknown as { traffic?: { audible?: Set<string> } }).traffic?.audible?.size ?? 0
      expect(aroundPlayed.at(-1) ?? 0).toBe(0)
      quiet.element.remove()

      const busy = mountAt(AT, stubSource(overhead).source, calm)
      busy.element.ufoElement.sighting.decor = [{ id: "road", kind: "road", eastM: 0, northM: 10, headingDeg: 90, sizeM: { lengthM: 2000 }, emits: { sound: { traffic: { vehiclesPerMinute: 30 } } } }]
      busy.tick()
      await vi.waitFor(() => expect(busy.element.aircraftState.status).toBe("ready"))
      busy.tick(20_000)
      // Not played: a road's bed was a hiss over the aircraft (see AmbientNoise.AROUND_BED_PLAYED).
      expect(aroundPlayed.at(-1) ?? 0).toBe(0)
      const heardBusy = (busy.element as unknown as { traffic?: { audible?: Set<string> } }).traffic?.audible?.size ?? 0
      expect(heardInQuiet).toBe(1)
      expect(heardBusy).toBe(0)
      busy.element.remove()
    })

    it("lets the sound be turned down for a scene whose only sound is the aircraft of its record, once some are found within hearing", async () => {
      const refresh = vi.spyOn(UfoElement.prototype, "refreshSoundControls")
      spies.push(refresh)
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      expect(element.ufoElement.audible).toBe(false)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      tick(60_000)
      expect(element.ufoElement.audible).toBe(true)
      // And the button is drawn again when they are, not left as it was drawn before the record answered.
      expect(refresh).toHaveBeenCalled()
      element.remove()
    })

    it("lets the sound be turned down for an aircraft of the decor in flight, which states no engine: what flies is heard by itself", () => {
      const element = mount()
      element.sightingData = silentJson as never
      expect(element.ufoElement.audible).toBe(false)
      const flying = { id: "concorde", kind: "aircraft", eastM: 70, northM: 110, track: [{ t: 0, eastM: 70, northM: 110, altitudeM: 2932 }] }
      element.sightingData = { ...silentJson, decor: [flying] } as never
      expect(element.ufoElement.audible).toBe(true)
      // What its author silenced is silent, and the button says so again.
      element.sightingData = { ...silentJson, decor: [{ ...flying, aircraftSound: "silent" }] } as never
      expect(element.ufoElement.audible).toBe(false)
      element.remove()
    })

    it("makes no aircraft sound player for an aircraft of the decor its author silenced: the code of the sound comes only for one heard", () => {
      const element = mount()
      const flying = { id: "craft", kind: "aircraft", eastM: 70, northM: 110, aircraftSound: "silent", track: [{ t: 0, eastM: 70, northM: 110, altitudeM: 300 }] }
      element.sightingData = { ...silentJson, decor: [flying] } as never
      const internal = element as unknown as { applySceneAt(t: number): void; aircraftAudio?: unknown }
      internal.applySceneAt(0)
      internal.applySceneAt(1000)
      expect(internal.aircraftAudio).toBeUndefined()
      element.remove()
    })

    it("lets the sound be turned down for a body of the reading on show that is heard", () => {
      const element = mount()
      element.sightingData = silentJson as never
      expect(element.ufoElement.audible).toBe(false)
      element.interpretation = { bodies: [{ id: "craft", model: { id: "sphere" }, sound: { kind: "hum" }, track: [{ t: 0, azimuthDeg: 0, altitudeDeg: 20, distanceM: 300 }] }] } as never
      expect(element.ufoElement.audible).toBe(true)
      element.interpretation = undefined
      expect(element.ufoElement.audible).toBe(false)
      element.remove()
    })

    it("follows the player's volume and mute button, as the weather and the vehicles do", async () => {
      const setLevel = vi.spyOn(AircraftAudio.prototype, "setLevel")
      const { element } = await playingScene()
      setLevel.mockClear()
      const ufo = (element as unknown as { ufoElement: HTMLElement }).ufoElement
      Object.defineProperty(ufo, "level", { get: () => 0, configurable: true })
      ufo.dispatchEvent(new CustomEvent("mutedchange", { bubbles: true, composed: true, detail: { muted: true, volume: 1 } }))
      expect(setLevel).toHaveBeenCalledWith(0)
      element.remove()
    })

    it("is unlocked by a gesture anywhere on the page while it plays: the button that loads it is not inside the scene", async () => {
      const { element, resume } = await playingScene()
      playbackOf(element, "playing")
      document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
      expect(resume).toHaveBeenCalled()
      element.remove()
    })

    it("is not unlocked by a gesture elsewhere while it is paused: a page of many scenes does not open them all", async () => {
      const { element, resume } = await playingScene()
      playbackOf(element, "paused")
      document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
      expect(resume).not.toHaveBeenCalled()
      element.remove()
    })

    it("is unlocked as soon as it plays when the reader has already pressed something on the page", async () => {
      const { element, resume } = await playingScene()
      Object.defineProperty(navigator, "userActivation", { value: { hasBeenActive: true }, configurable: true })
      try {
        playbackOf(element, "playing")
        ;(element as unknown as { syncAnimationsToPlayback(): void }).syncAnimationsToPlayback()
        expect(resume).toHaveBeenCalled()
      } finally {
        Reflect.deleteProperty(navigator, "userActivation")
      }
      element.remove()
    })

    it("stops listening to the page once it is removed", async () => {
      const { element, resume } = await playingScene()
      playbackOf(element, "playing")
      element.remove()
      resume.mockClear()
      document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
      expect(resume).not.toHaveBeenCalled()
    })

    it("is unlocked by the reader's first gesture, whenever it was made", async () => {
      const resume = spyOn("resume")
      const { source } = stubSource(low)
      const { element, tick } = mountAt(AT, source, calm)
      tick()
      await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
      element.resumeWeatherAudio()
      expect(resume).toHaveBeenCalled()
      element.remove()
    })
  })

  it("asks again when another source is chosen", async () => {
    const first = stubSource(overhead)
    const second = stubSource({ status: "found", tracks: [] })
    const { element, tick } = mountAt(AT, first.source)
    tick()
    await vi.waitFor(() => expect(element.aircraftState.status).toBe("ready"))
    element.setAircraftSource(second.source)
    tick()
    await vi.waitFor(() => expect(second.asked).toHaveLength(1))
    expect(first.asked).toHaveLength(1)
    await vi.waitFor(() => expect(element.aircraftState.shown).toBe(0))
    expect(element.aircraftState.credit).toBe("Stub credit")
    element.remove()
  })
})

describe("the scenery spinner", () => {
  it("shows a spinner and what is being waited for over the picture, and takes it away", () => {
    const element = mount()
    const busy = element.shadowRoot!.getElementById("scene-busy")!
    expect(busy.hidden).toBe(true)
    element.setBusy(true, "Looking up the scenery")
    expect(busy.hidden).toBe(false)
    expect(busy.getAttribute("aria-busy")).toBe("true")
    expect(element.shadowRoot!.getElementById("scene-busy-note")!.textContent).toBe("Looking up the scenery")
    element.setBusy(false)
    expect(busy.hidden).toBe(true)
    expect(element.shadowRoot!.getElementById("scene-busy-note")!.textContent).toBe("")
  })
})

describe("what the scene establishes of a phenomenon's size", () => {
  it("reads it again from what is played after the decor is edited: a crossing read before the edit is not kept", async () => {
    const element = mount()
    const internal = element as unknown as { applySceneAt(t: number): void, sceneCanvas: HTMLCanvasElement, sceneRenderer: { decorDistancesAt(): object } }
    element.ufoElement.canvasElement.width = 800
    element.ufoElement.canvasElement.height = 600
    const distances = vi.spyOn(internal.sceneRenderer, "decorDistancesAt").mockReturnValue({ inFrontM: 5, inFrontId: "car" })
    internal.applySceneAt(0)
    expect(element.sizeRangeOf("ufo-1").maxM).toBeDefined()
    expect(element.sizeBasisOf("ufo-1").upper).toMatchObject({ decorId: "car", t: 0, distanceM: 5 })
    // The car is declared to hide it: it was behind the car, and never in front of it.
    distances.mockReturnValue({ behindM: 5, behindId: "car" })
    element.ufoElement.sighting.decor = [{ id: "car", kind: "vehicle", eastM: 0, northM: 5, occludesSourceIds: ["ufo-1"] }]
    internal.applySceneAt(0)
    expect(element.sizeRangeOf("ufo-1").maxM).toBeUndefined()
    expect(element.sizeRangeOf("ufo-1").minM).toBeDefined()
    expect(element.sizeContradictory("ufo-1")).toBe(false)
    // What loads after the first frame is let be before the page goes.
    await new Promise(resolve => setTimeout(resolve, 50))
    element.remove()
  })
})
