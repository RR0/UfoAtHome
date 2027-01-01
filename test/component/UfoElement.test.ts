import { describe, expect, it, afterEach, beforeAll, vi } from "vitest"
import { registerUfo, UFO_ELEMENT_NAME } from "../../src/component/UfoElement.js"
import type { UfoElement } from "../../src/component/UfoElement.js"
import { css as ufoCss } from "../../src/component/ufoTemplate.js"
import { ApparentSize } from "../../src/engine/shape/ApparentSize.js"
import { ImageProjection } from "../../src/engine/instrument/ImageProjection.js"
import { Instruments } from "../../src/engine/instrument/Instrument.js"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"
import { ObserverRide } from "../../src/engine/place/ObserverRide.js"
import { ViewingPreferences } from "../../src/component/ViewingMenu.js"
import { resolveObserverPoseAt } from "../../src/engine/model/Sighting.js"
import { EsriWorldImageryProvider } from "../../src/modules/providers/terrain/EsriWorldImageryProvider.js"
import type { GeoBounds } from "../../src/render3d/terrain/GeoBounds.js"
import type { DecorObject } from "../../src/engine/model/Decor.js"

registerUfo()

// jsdom's <canvas> has no real 2D context (getContext("2d") returns null without the
// native `canvas` package) — stub it, same as test/render/CanvasRenderer.test.ts's mock.
beforeAll(() => {
  // mockImplementation rather than mockReturnValue, so `ctx.canvas` is the real element this
  // context was asked of — a renderer sizing itself from its own canvas (see ObserverMapRenderer)
  // reads it, and a single shared stub would have every canvas claiming to be the same one.
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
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
      arc: noop,
      moveTo: noop,
      lineTo: noop,
      translate: noop,
      rotate: noop,
      clearRect: noop,
      strokeRect: noop,
      stroke: noop,
      fillRect: noop,
      fillText: noop,
      strokeText: noop,
      drawImage: noop,
      createRadialGradient: () => ({ addColorStop: noop }),
      rect: noop,
      measureText: (text: string) => ({ width: text.length * 5 })
    } as unknown as CanvasRenderingContext2D
  } as unknown as typeof HTMLCanvasElement.prototype.getContext
})

// jsdom doesn't implement the Fullscreen API at all — stub it as configurable so tests can
// vi.spyOn() document.exitFullscreen/fullscreenElement (spyOn needs the property to already exist).
beforeAll(() => {
  if (!("exitFullscreen" in document)) {
    Object.defineProperty(document, "exitFullscreen", {
      value: () => Promise.resolve(),
      writable: true,
      configurable: true
    })
  }
  if (!("fullscreenElement" in document)) {
    Object.defineProperty(document, "fullscreenElement", { value: null, writable: true, configurable: true })
  }
})

async function mount(): Promise<UfoElement> {
  const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
  document.body.appendChild(element)
  await element.ready
  return element
}

async function waitFor(check: () => boolean, timeoutMs = 500): Promise<void> {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error("waitFor timed out")
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

const sampleJson = {
  version: 5 as const,
  time: "1948-07-24",
  place: { locations: [{ lat: 32.3792, lng: -86.3077 }] },
  observer: { id: "ChilesWhitted" },
  timeline: {
    keyframes: [
      { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#163a8f", angle: 0, transparency: 0, haloScale: 1, selected: false } }] }
    ]
  },
  observerTrack: { keyframes: [] },
  weatherTrack: { keyframes: [] }
}

/** What the fixture's 10x10 px shape subtends on the 360 px canvas at the default 60 degree field
 * of view, through the naked eye every recording is assumed to have used — added to every shape on
 * the way out, since a recording states an angle and not the pixels it happened to be drawn as
 * (see BaseShape.angular). */
const SAMPLE_ANGULAR = new ImageProjection("equidistant", ApparentSize.CANVAS_HEIGHT_PX, 60).ofBounds({
  width: 10,
  height: 10
})

/** sampleJson's own keyframes, as they come back out: same shapes, each now stating its angle. */
const sampleKeyframesOut = sampleJson.timeline.keyframes.map(keyframe => ({
  ...keyframe,
  shapes: keyframe.shapes.map(state => ({ ...state, shape: { ...state.shape, angular: SAMPLE_ANGULAR } }))
}))

describe("UfoElement", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  it("hit-tests the PICTURE and not the instant: a pose long enough draws the object all along its path, and a click on the streak used to fall through to the landscape", async () => {
    const element = await mount()
    // A shape crossing the frame over five seconds, photographed with the shutter open ten.
    element.sightingData = {
      ...sampleJson,
      durationSeconds: 10,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 40, height: 40 }, color: "#0f0", angle: 0, transparency: 0, haloScale: 1, selected: false } }] },
          { t: 5000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 300, y: 160, width: 40, height: 40 }, color: "#0f0", angle: 0, transparency: 0, haloScale: 1, selected: false } }] }
        ]
      },
      exposureSeconds: 10,
      observerTrack: { keyframes: [{ t: 0, pose: { elevationM: 0, pitchDeg: 0, fovDeg: 60 } }] }
    }
    // At the end of the crossing: the pose behind the playhead holds the whole of it.
    element.currentTime = 5000

    // Where the object IS at the playhead — it has always been possible to hit that.
    expect(element.shapeAt(320, 180)?.sourceId).toBe("ufo-1")
    // ...and where the same photograph plainly shows it, at the start of the pose.
    expect(element.shapeAt(20, 20)?.sourceId).toBe("ufo-1")
    // Sky the object never crossed stays empty, or every click would select something.
    expect(element.shapeAt(600, 20)).toBeUndefined()
  })

  it("samples a long pose by how far the object TRAVELLED, not only by how long it lasted — 48 paintings over 300 px is what left the streak beaded", async () => {
    const element = await mount()
    const moving = {
      ...sampleJson,
      durationSeconds: 10,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 40, height: 40 }, color: "#0f0", angle: 0, transparency: 0, haloScale: 1, selected: false } }] },
          { t: 10000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 300, y: 0, width: 40, height: 40 }, color: "#0f0", angle: 0, transparency: 0, haloScale: 1, selected: false } }] }
        ]
      },
      exposureSeconds: 10,
      observerTrack: { keyframes: [{ t: 0, pose: { elevationM: 0, pitchDeg: 0, fovDeg: 60 } }] }
    }
    element.sightingData = moving
    element.currentTime = 10000
    // 300 px of travel at one painting every couple of pixels — well past the 48 the clock alone asks for.
    expect(element.exposureTimes(10000).length).toBe(150)
    // The pose stands BEHIND the instant and ends on it: the object's present place is the end of
    // its own streak (see ExposureSampling.windowEndingAt).
    const times = element.exposureTimes(10000)
    expect(times[0]).toBe(0)
    expect(times[times.length - 1]).toBe(10000)
    // Halfway through the exposure, the plate holds only what it has gathered so far.
    const half = element.exposureTimes(5000)
    expect(half[0]).toBe(0)
    expect(half[half.length - 1]).toBe(5000)
    expect(half.length).toBeLessThan(150)
    expect(half.length).toBeGreaterThan(48)
    // And at the very start, nothing yet: one instant.
    expect(element.exposureTimes(0)).toEqual([0])

    // An object that did not move gets the old count: there is nothing to bead, and a pose can
    // still hold something changing in place.
    element.sightingData = {
      ...moving,
      timeline: { keyframes: [moving.timeline.keyframes[0]] }
    }
    element.currentTime = 10000
    expect(element.exposureTimes(10000).length).toBe(48)
  })

  it("takes a snapshot as one instant, whatever moved", async () => {
    const element = await mount()
    element.sightingData = sampleJson
    expect(element.exposureTimes(0)).toEqual([0])
  })

  it("is ready (canvasElement/renderer/sighting available) immediately after construction", async () => {
    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    expect(element.canvasElement).toBeInstanceOf(HTMLCanvasElement)
    expect(element.renderer).toBeDefined()
    expect(element.sighting).toBeDefined()
  })

  it("sightingData round-trips through the setter/getter", async () => {
    const element = await mount()
    element.sightingData = sampleJson
    // timeline.order/groups are always present on the way out (order: z-order support, groups:
    // multi-select grouping), even though the hand-written fixture above predates both and omits
    // them. decor is likewise always present (see Decor.ts), empty here since none was set, and so
    // is soundTrack (see SoundTrack.ts) — empty meaning nothing was recorded about sound.
    expect(element.sightingData).toEqual({
      ...sampleJson,
      version: 5,
      time: "1948-07-24",
      place: { locations: [{ lat: 32.3792, lng: -86.3077 }] },
      timeline: { keyframes: sampleKeyframesOut, order: ["ufo-1"], groups: [] },
      soundTrack: { keyframes: [] },
      decor: []
    })
  })

  it("fetches and loads the sighting referenced by the src attribute on connect", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(sampleJson) })
    vi.stubGlobal("fetch", fetchMock)

    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    element.setAttribute("src", "sighting.json")
    document.body.appendChild(element)
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(fetchMock).toHaveBeenCalledWith("sighting.json")
    expect(element.sightingData.observer?.id).toBe("ChilesWhitted")
    expect(element.sightingData.timeline.keyframes).toHaveLength(1)
  })

  it("re-fetches when the src attribute changes after connect", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(sampleJson) })
    vi.stubGlobal("fetch", fetchMock)

    const element = await mount()
    element.setAttribute("src", "other-sighting.json")
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(fetchMock).toHaveBeenCalledWith("other-sighting.json")
  })

  it("seek updates the reported frame via the timeline's interpolated lookup", async () => {
    const element = await mount()
    element.sightingData = sampleJson
    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    expect(Number(seekInput.max)).toBe(0)

    seekInput.value = "0"
    seekInput.dispatchEvent(new Event("input"))
    // A single-keyframe timeline has duration 0; seeking shouldn't throw.
    expect(seekInput.value).toBe("0")
  })

  // Dicté : the preview over the bar is for passing over it; while the bar is dragged the scene shows the instant, and the preview hid it.
  it("shows the preview while the pointer passes over the bar, and hides it while the bar is dragged", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 10, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
    const root = element.shadowRoot!
    const seekInput = root.getElementById("seek") as HTMLInputElement
    seekInput.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 20, right: 200, bottom: 20, x: 0, y: 0, toJSON: () => ({}) })
    const preview = root.getElementById("seek-preview")!
    seekInput.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 10, buttons: 0 }))
    expect(preview.hidden).toBe(false)
    seekInput.dispatchEvent(new MouseEvent("pointermove", { clientX: 120, clientY: 10, buttons: 1 }))
    expect(preview.hidden).toBe(true)
  })

  it("currentTime/playbackState reflect seek() and play/pause/stop", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 10, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
    expect(element.playbackState).toBe("stopped")

    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    seekInput.value = "400"
    seekInput.dispatchEvent(new Event("input"))
    expect(element.currentTime).toBe(400)

    const playPauseButton = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playPauseButton.click()
    expect(element.playbackState).toBe("playing")
    playPauseButton.click()
    expect(element.playbackState).toBe("paused")
  })

  it("moves the observer's body only while the replay plays at about its own pace", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 10, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
    // Stopped, and dragged through: a tremor that gets in the way of seeing the whole.
    expect(element.steadyBody).toBe(true)
    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    seekInput.value = "400"
    seekInput.dispatchEvent(new Event("input"))
    expect(element.steadyBody).toBe(true)

    element.togglePlayPause()
    expect(element.playbackState).toBe("playing")
    expect(element.steadyBody).toBe(false)

    // Run fast, the same waves turn into a tremor again.
    const player = (element as unknown as { player: { playbackRate: number } }).player
    const rate = player.playbackRate
    player.playbackRate = 20
    expect(element.steadyBody).toBe(true)
    player.playbackRate = rate

    // The carousel accelerates the preview without changing the recorded duration.
    element.viewingSpeed = 40
    expect(element.steadyBody).toBe(true)
    element.viewingSpeed = 1
    expect(element.steadyBody).toBe(false)

    // The threshold follows the same clock as the animation, including a stretched recording.
    player.playbackRate = 0.5
    element.viewingSpeed = 4
    expect(element.steadyBody).toBe(false)
    element.viewingSpeed = 5
    expect(element.steadyBody).toBe(true)
    element.viewingSpeed = 1
    player.playbackRate = rate

    // An editor keeps it still under the author's pointer, playing or not.
    element.steadyObserver = true
    expect(element.steadyBody).toBe(true)
    element.togglePlayPause()
    expect(element.steadyBody).toBe(true)
  })

  it("dispatches timeupdate with the current time on seek", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 10, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
    const onTimeUpdate = vi.fn()
    element.addEventListener("timeupdate", onTimeUpdate)

    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    seekInput.value = "250"
    seekInput.dispatchEvent(new Event("input"))

    expect(onTimeUpdate).toHaveBeenCalled()
    const lastCall = onTimeUpdate.mock.calls[onTimeUpdate.mock.calls.length - 1][0] as CustomEvent
    expect(lastCall.detail.time).toBe(250)
  })

  it("time labels default to 0:00/0:00 before any sighting is loaded", async () => {
    const element = await mount()
    const start = element.shadowRoot!.getElementById("time-start") as HTMLElement
    const end = element.shadowRoot!.getElementById("time-end") as HTMLElement
    expect(start.textContent).toBe("0:00")
    expect(end.textContent).toBe("0:00")
  })

  it("time labels fall back to the recording's own elapsed duration without a known real duration", async () => {
    const element = await mount()
    element.sightingData = sampleJson // has a start date but no endTime/durationSeconds
    const start = element.shadowRoot!.getElementById("time-start") as HTMLElement
    const end = element.shadowRoot!.getElementById("time-end") as HTMLElement
    expect(start.textContent).toBe("0:00")
    expect(end.textContent).toBe("0:00") // single-keyframe timeline: recorded duration is 0
  })

  it("time labels show real clock start/end when time and durationSeconds are both known", async () => {
    const element = await mount()
    element.sightingData = {
      ...sampleJson,
      time: "1948-07-24T02:45",
      durationSeconds: 300
    }
    const start = element.shadowRoot!.getElementById("time-start") as HTMLElement
    const end = element.shadowRoot!.getElementById("time-end") as HTMLElement
    expect(start.textContent).toBe("02:45")
    expect(end.textContent).toBe("02:50")
  })

  it("durationSeconds getter/setter patches the sighting's event and rescales the end label, without rebuilding the timeline", async () => {
    const element = await mount()
    element.sightingData = { ...sampleJson, time: "1948-07-24T02:45" }
    expect(element.durationSeconds).toBeUndefined()
    const end = element.shadowRoot!.getElementById("time-end") as HTMLElement
    expect(end.textContent).toBe("0:00") // single-keyframe timeline: recorded duration is 0

    element.durationSeconds = 300

    expect(element.durationSeconds).toBe(300)
    expect(element.sightingData.durationSeconds).toBe(300)
    expect(end.textContent).toBe("02:50") // now scaled by the real reported duration
    expect(element.sightingData.timeline.keyframes).toEqual(sampleKeyframesOut) // untouched

    element.durationSeconds = undefined // clearing falls back to the recording's own length
    expect(end.textContent).toBe("0:00")
  })

  it("setting durationSeconds extends the seek bar's own range, not just the end label", async () => {
    const element = await mount() // fresh, empty timeline — duration 0, nothing recorded yet
    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement
    expect(Number(seekInput.max)).toBe(0)

    element.durationSeconds = 10 // 10s declared duration, still nothing actually recorded

    expect(Number(seekInput.max)).toBe(10_000)
    // Previously the seek bar stayed capped at timeline.duration (still 0 here) even after
    // declaring a real duration — dragging it (or calling seek() directly) would silently
    // clamp right back to 0, i.e. "the cursor stays stuck."
    seekInput.value = "4000"
    seekInput.dispatchEvent(new Event("input"))
    expect(element.currentTime).toBe(4000)

    const start = element.shadowRoot!.getElementById("time-start") as HTMLElement
    expect(start.textContent).toBe("0:04") // reflects the actual scrub position, not stuck at 0:00
  })

  it("play actually advances once a duration is set on a not-yet-recorded (duration 0) timeline", async () => {
    // Regression: playbackRate used to be timeline.duration/realDurationMs unconditionally,
    // i.e. 0/10000 = 0 here — Play would never advance at all.
    let now = 1000
    let frame: FrameRequestCallback | undefined
    const nowSpy = vi.spyOn(performance, "now").mockImplementation(() => now)
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frame = cb
      return 1
    })
    vi.stubGlobal("cancelAnimationFrame", () => {})

    const element = await mount() // duration 0 — nothing recorded yet
    element.durationSeconds = 10

    const playPauseButton = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playPauseButton.click()
    now += 3000
    frame?.(now)

    expect(element.currentTime).toBe(3000)

    vi.unstubAllGlobals()
    nowSpy.mockRestore()
  })

  it("the single play/pause button toggles its icon and title on click", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting() // needs a real duration — see "disables Play..." below
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    expect(button.title).toBe("Play (K)")

    button.click()
    expect(button.title).toBe("Pause (K)")

    button.click()
    expect(button.title).toBe("Play (K)")
  })

  it("clicking the canvas also toggles play/pause", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    expect(button.title).toBe("Play (K)")

    element.canvasElement.click()
    expect(button.title).toBe("Pause (K)")

    element.canvasElement.click()
    expect(button.title).toBe("Play (K)")
  })

  it("disables Play (button and canvas click) when the observation has zero duration — nothing to play", async () => {
    const element = await mount() // default sighting: empty timeline, no durationSeconds → duration 0
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    expect(button.disabled).toBe(true)

    element.canvasElement.click() // guarded the same way as the button — should stay stopped
    expect(element.playbackState).toBe("stopped")

    element.sightingData = twoKeyframeSighting() // now has a real duration
    expect(button.disabled).toBe(false)
  })

  it("canvas click-to-play can be disabled (e.g. by SightingEditorElement, which uses the canvas for drag-to-record)", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting() // a real duration — otherwise Play is disabled regardless, see above
    element.enableClickToPlay = false
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    expect(button.title).toBe("Play (K)")

    element.canvasElement.click()
    expect(button.title).toBe("Play (K)")
  })

  it("loads French labels when navigator.languages prefers fr, with no language picker", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR", "fr"])
    const element = await mount()
    element.sightingData = twoKeyframeSighting() // a real duration, so the label is "Lecture" and not the disabled one
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    // The dynamic import() of the fr messages module resolves over more than one tick under
    // Vitest's transform pipeline — poll rather than assume a single setTimeout(0) is enough.
    await waitFor(() => button.title === "Lecture (K)")
    spy.mockRestore()
  })

  it("falls back to the English defaults when navigator.languages has no supported match", async () => {
    const spy = vi.spyOn(navigator, "languages", "get").mockReturnValue(["de-DE", "de"])
    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    await new Promise(resolve => setTimeout(resolve, 20)) // no fr/en module load is triggered; just let any microtasks settle
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    expect(button.title).toBe("Play (K)")
    spy.mockRestore()
  })

  it("explains why Play is disabled instead of leaving a stale label", async () => {
    const element = await mount()
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    expect(button.title).toBe("No sighting duration")
    expect(button.getAttribute("aria-label")).toBe("No sighting duration")

    element.sightingData = twoKeyframeSighting()
    expect(button.title).toBe("Play (K)")
  })

  it("the toolbar shows only under the pointer, playing or paused", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    const button = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    const toolbar = element.shadowRoot!.getElementById("toolbar") as HTMLElement
    expect(toolbar.classList.contains("auto-hide")).toBe(true)

    button.click() // play
    expect(toolbar.classList.contains("auto-hide")).toBe(true)

    button.click() // pause
    expect(toolbar.classList.contains("auto-hide")).toBe(true)
  })

  it("offers no auto-replay button, and so does not loop unless a page asks it to", async () => {
    const element = await mount()
    expect(element.shadowRoot!.getElementById("loop")).toBeNull()
    expect(element.autoReplayEnabled).toBe(false)
    element.autoReplayEnabled = true
    expect(element.autoReplayEnabled).toBe(true)
  })

  it("showToolbar hides the overlay toolbar for a composing element with its own external controls", async () => {
    const element = await mount()
    const toolbar = element.shadowRoot!.getElementById("toolbar") as HTMLElement
    expect(toolbar.classList.contains("hidden")).toBe(false)

    element.showToolbar = false

    expect(toolbar.classList.contains("hidden")).toBe(true)

    element.showToolbar = true

    expect(toolbar.classList.contains("hidden")).toBe(false)
  })

  it("seekableDuration mirrors the seek input's own max (0 with nothing recorded, real duration once known)", async () => {
    const element = await mount()
    expect(element.seekableDuration).toBe(0)

    element.durationSeconds = 10

    expect(element.seekableDuration).toBe(10_000)
  })

  it("currentTime setter seeks the player, moving the seek input's value", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    const seekInput = element.shadowRoot!.getElementById("seek") as HTMLInputElement

    element.currentTime = 400

    expect(element.currentTime).toBe(400)
    expect(seekInput.value).toBe("400")
  })

  it("togglePlayPause/toggleLoop are callable directly (public), same effect as clicking the buttons", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting()

    element.togglePlayPause()
    expect(element.playbackState).toBe("playing")
    element.togglePlayPause()
    expect(element.playbackState).toBe("paused")

    element.toggleLoop()
    expect(element.autoReplayEnabled).toBe(true)
  })

  it("the corner buttons auto-hide alongside the toolbar", async () => {
    // The whole corner row, not the fullscreen button alone: the map button moved in beside it, and
    // one of the two fading out while the other stayed would be a stray icon over the scene.
    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    const playPause = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    const corner = element.shadowRoot!.getElementById("corner-buttons")!
    expect(corner.classList.contains("auto-hide")).toBe(true)

    playPause.click() // play
    expect(corner.classList.contains("auto-hide")).toBe(true)

    playPause.click() // pause
    expect(corner.classList.contains("auto-hide")).toBe(true)
  })

  it("defaults fullscreenTarget to the component's own stage", async () => {
    const element = await mount()
    expect(element.fullscreenTarget).toBe(element.shadowRoot!.getElementById("stage"))
  })

  it("clicking fullscreen requests fullscreen on fullscreenTarget when not already fullscreen", async () => {
    const element = await mount()
    const requestFullscreen = vi.fn().mockResolvedValue(undefined)
    element.fullscreenTarget.requestFullscreen = requestFullscreen
    Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true })
    const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement

    button.click()

    expect(requestFullscreen).toHaveBeenCalledOnce()
  })

  it("fills the viewport with CSS where the browser has no Fullscreen API — every iPhone browser", async () => {
    // Reported from Chrome on an iPhone, where the button did nothing. Every iOS browser is WebKit
    // underneath, and WebKit on the phone exposes no Element.requestFullscreen at all: the call did
    // not reject, it threw, because the method is not there. jsdom is in exactly that position, so
    // this is the path it takes by default.
    const element = await mount()
    delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
    const target = element.fullscreenTarget
    const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
    expect(target.style.position).toBe("")

    button.click()

    expect(target.style.position).toBe("fixed")
    expect(target.style.height).not.toBe("")
    // Measured, not assumed: with the stage's own 640:360 still applying, an explicit width and
    // height did not stop it taking 1541 px inside a 601 px viewport.
    expect(target.style.aspectRatio).toBe("auto")
    expect(document.body.style.overflow).toBe("hidden")
    expect(button.title).toBe("Exit fullscreen (F)")
  })

  it("hides fullscreen controls at rest even while paused, and wakes on a move or a key", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const stage = root.getElementById("stage")!
    const button = root.getElementById("fullscreen")!
    const idle = () => stage.classList.contains("fullscreen-idle")
    vi.useFakeTimers()
    try {
      button.click()
      vi.advanceTimersByTime(2500)
      element.canvasElement.dispatchEvent(new MouseEvent("pointermove", { bubbles: true }))
      vi.advanceTimersByTime(2500)
      expect(idle()).toBe(false)
      vi.advanceTimersByTime(500)
      expect(idle()).toBe(true)
      element.canvasElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }))
      expect(idle()).toBe(false)
      vi.advanceTimersByTime(3000)
      expect(idle()).toBe(true)
      stage.dispatchEvent(new MouseEvent("pointermove"))
      expect(idle()).toBe(false)
      button.click()
      stage.dispatchEvent(new MouseEvent("pointermove"))
      vi.advanceTimersByTime(4000)
      expect(idle()).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it("waits for the end of a drag and resets the picture and the enclosing scene on exit", async () => {
    const scene = document.createElement("div")
    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    scene.appendChild(element)
    element.fullscreenTarget = scene
    document.body.appendChild(scene)
    await element.ready
    const stage = element.shadowRoot!.getElementById("stage")!
    const button = element.shadowRoot!.getElementById("fullscreen")!
    vi.useFakeTimers()
    try {
      button.click()
      const seek = element.shadowRoot!.getElementById("seek")!
      seek.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, composed: true }))
      vi.advanceTimersByTime(4000)
      expect(stage.classList.contains("fullscreen-idle")).toBe(false)
      seek.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, composed: true }))
      vi.advanceTimersByTime(3000)
      for (const layer of [scene, stage]) expect(layer.classList.contains("fullscreen-idle")).toBe(true)
      button.click()
      for (const layer of [scene, stage]) expect(layer.classList.contains("fullscreen-idle")).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it("keeps the existing touch behaviour in fullscreen", async () => {
    const element = await mount()
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(hover: none)" }))
    vi.useFakeTimers()
    try {
      element.shadowRoot!.getElementById("fullscreen")!.click()
      vi.advanceTimersByTime(4000)
      expect(element.fullscreenTarget.classList.contains("fullscreen-idle")).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  describe("a finger on the fullscreen button", () => {
    /** Lifts a finger at that point from the button, which is 34 pixels wide at the origin. */
    function lift(button: HTMLButtonElement, clientX: number, clientY: number): Event {
      vi.spyOn(button, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, right: 34, bottom: 34 } as DOMRect)
      const event = Object.assign(new Event("touchend", { bubbles: true, cancelable: true }), { touches: [], changedTouches: [{ clientX, clientY }] })
      button.dispatchEvent(event)
      return event
    }

    it("goes fullscreen when lifted, without the click Safari may hold back, and cancels that click", async () => {
      const element = await mount()
      delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
      const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
      expect(lift(button, 17, 17).defaultPrevented).toBe(true)
      expect(element.fullscreenTarget.style.position).toBe("fixed")
      lift(button, 17, 17)
      expect(element.fullscreenTarget.style.position).toBe("")
    })

    it("does nothing when it slid off the button first", async () => {
      const element = await mount()
      delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
      const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
      expect(lift(button, 80, 17).defaultPrevented).toBe(false)
      expect(element.fullscreenTarget.style.position).toBe("")
    })
  })

  it("falls back on the stand-in when the browser refuses the real fullscreen", async () => {
    const element = await mount()
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    element.fullscreenTarget.requestFullscreen = vi.fn().mockRejectedValue(new TypeError("refused"))
    Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true })
    const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
    button.click()
    await vi.waitFor(() => expect(element.fullscreenTarget.style.position).toBe("fixed"))
    button.click()
    expect(element.fullscreenTarget.style.position).toBe("")
  })

  it("puts the stand-in in the top layer, which no ancestor's containment holds, and takes it out again", async () => {
    // In WebKit the container-type of <rr0-case> held the fixed stage in the case's own box: shifted, and cut by its frame.
    const element = await mount()
    delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
    const target = element.fullscreenTarget
    const shownAs: (string | null)[] = []
    target.showPopover = vi.fn(() => { shownAs.push(target.getAttribute("popover")) })
    const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement

    button.click()
    expect(shownAs).toEqual(["manual"])

    button.click()
    expect(target.hasAttribute("popover")).toBe(false)
    expect(target.style.position).toBe("")
  })

  describe("in fullscreen, an eye's picture widened to the screen (issue 1)", () => {
    /** Fullscreen through the CSS stand-in, on a screen of that size. */
    async function fullscreenOn(screenWidth: number, screenHeight: number, fillsScreen = true) {
      const element = await mount()
      element.fillsScreen = fillsScreen
      element.sightingData = twoKeyframeSighting()
      delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
      vi.spyOn(element.fullscreenTarget, "getBoundingClientRect").mockReturnValue({ width: screenWidth, height: screenHeight } as DOMRect)
      const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
      button.click()
      return { element, button, canvas: element.canvasElement }
    }

    it("shows more sky to either side of a wider screen, at the same scale, its own frame in the middle", async () => {
      const { element, canvas } = await fullscreenOn(2560, 1080)
      expect(canvas.height).toBe(360)
      expect(canvas.width).toBe(853)
      expect(element.frameShiftPx.x).toBeCloseTo((853 - 640) / 2)
    })

    it("finds a shape where it is painted, in the widened picture", async () => {
      const { element } = await fullscreenOn(2560, 1080)
      const margin = element.frameShiftPx.x
      const timeline = element.sighting.timeline
      const shape = timeline.getInterpolatedShapeAt(element.currentTime, [...timeline.sourceIds][0])!
      const x = shape.bounds.x + shape.bounds.width / 2
      const y = shape.bounds.y + shape.bounds.height / 2
      expect(element.shapeAt(x + margin, y)).toBeDefined()
    })

    it("shows more sky above and below on a screen narrower than the frame, its whole width kept", async () => {
      const { element, canvas } = await fullscreenOn(1440, 900)
      expect(canvas.width).toBe(640)
      expect(canvas.height).toBe(400)
      expect(element.frameShiftPx).toEqual({ x: 0, y: 20 })
    })

    it("finds a shape where it is painted, in the taller picture", async () => {
      const { element } = await fullscreenOn(768, 1024)
      const { x: dx, y: dy } = element.frameShiftPx
      expect(dy).toBeGreaterThan(0)
      const timeline = element.sighting.timeline
      const shape = timeline.getInterpolatedShapeAt(element.currentTime, [...timeline.sourceIds][0])!
      expect(element.shapeAt(shape.bounds.x + shape.bounds.width / 2 + dx, shape.bounds.y + shape.bounds.height / 2 + dy)).toBeDefined()
    })

    it("never shows more than an eye takes in: 200 degrees across, 135 from top to bottom, the rest of the screen black", async () => {
      // At the 60 degrees the frame's height holds, a degree is six pixels.
      const wide = await fullscreenOn(5000, 1000)
      expect(wide.canvas.width).toBe(1200)
      expect(wide.canvas.height).toBe(360)
      wide.element.remove()
      const tall = await fullscreenOn(390, 2000)
      expect(tall.canvas.width).toBe(640)
      expect(tall.canvas.height).toBe(810)
    })

    it("keeps a device's frame, which is what it recorded", async () => {
      const { element, canvas } = await fullscreenOn(2560, 1080)
      element.sighting.instrumentId = "phone-landscape"
      element.refresh()
      expect(canvas.height).toBe(360)
      expect(canvas.width).toBe(Instruments.frameWidthPx(Instruments.byId("phone-landscape"), 360))
    })

    it("never widens in an editor, which stores what is drawn in the frame's own pixels", async () => {
      const { element, canvas } = await fullscreenOn(2560, 1080, false)
      expect(canvas.width).toBe(640)
      expect(element.frameShiftPx.x).toBe(0)
    })

    it("widens in the browser's own fullscreen too, where the document only names the stage's host", async () => {
      // A shadow root's fullscreen element is retargeted for the document: in Chrome, Edge or Firefox on a desktop,
      // document.fullscreenElement is the <rr0-ufo>, never its stage, and the picture stayed sixteen by nine (issue 1).
      const element = await mount()
      element.sightingData = twoKeyframeSighting()
      const target = element.fullscreenTarget
      const root = element.shadowRoot!
      Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true })
      target.requestFullscreen = vi.fn().mockImplementation(async () => {
        Object.defineProperty(root, "fullscreenElement", { value: target, configurable: true })
        Object.defineProperty(document, "fullscreenElement", { value: element, configurable: true, writable: true })
        document.dispatchEvent(new Event("fullscreenchange"))
      })
      vi.spyOn(target, "getBoundingClientRect").mockReturnValue({ width: 2560, height: 1080 } as DOMRect)
      const button = root.getElementById("fullscreen") as HTMLButtonElement
      try {
        button.click()
        await Promise.resolve()
        expect(element.canvasElement.width).toBe(853)
        expect(button.title).toBe("Exit fullscreen (F)")
      } finally {
        delete (root as { fullscreenElement?: Element }).fullscreenElement
        Object.defineProperty(document, "fullscreenElement", { value: null, writable: true, configurable: true })
        delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
      }
    })

    it("goes back to the frame on leaving fullscreen", async () => {
      const { element, button, canvas } = await fullscreenOn(2560, 1080)
      button.click()
      expect(canvas.width).toBe(640)
      expect(canvas.height).toBe(360)
      expect(element.frameShiftPx.x).toBe(0)
    })
  })

  describe("through a window onto the witness's sky, the screen seen under the angle the reader says (issue 1)", () => {
    afterEach(() => localStorage.clear())

    /** Fullscreen through the CSS stand-in on a screen of that size, the reader seeing its width under `screenDeg`. */
    async function windowOn(screenWidth: number, screenHeight: number, screenDeg: number, fillsScreen = true) {
      localStorage.setItem(ViewingPreferences.WINDOW_KEY, "true")
      localStorage.setItem(ViewingPreferences.SCREEN_KEY, String(screenDeg))
      const element = await mount()
      element.fillsScreen = fillsScreen
      element.sightingData = twoKeyframeSighting()
      delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
      vi.spyOn(element.fullscreenTarget, "getBoundingClientRect").mockReturnValue({ width: screenWidth, height: screenHeight } as DOMRect)
      const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
      button.click()
      return { element, button, canvas: element.canvasElement }
    }

    it("draws the whole screen as a pinhole picture as wide as the reader sees it", async () => {
      const { element, canvas } = await windowOn(2560, 1080, 90)
      expect(canvas.width).toBe(853)
      expect(canvas.height).toBe(360)
      // 853 pixels seen 90° across: a focal of 426.5 pixels, under which the frame's 360 take in 2·atan(180/426.5).
      const viewing = element.sighting.viewing!
      expect(viewing.projection).toBe("rectilinear")
      expect(viewing.fovDeg).toBeCloseTo(2 * Math.atan(180 / 426.5) * 180 / Math.PI, 6)
      expect(element.sighting.instrumentAt(0).projection).toBe("rectilinear")
    })

    it("finds a shape where it is painted through the window", async () => {
      const { element } = await windowOn(2560, 1080, 90)
      const margin = element.frameShiftPx
      const timeline = element.sighting.timeline
      const shape = timeline.getInterpolatedShapeAt(element.currentTime, [...timeline.sourceIds][0])!
      expect(element.shapeAt(shape.bounds.x + shape.bounds.width / 2 + margin.x, shape.bounds.y + shape.bounds.height / 2 + margin.y)).toBeDefined()
    })

    it("gives the account back as it is drawn, not as it is looked at", async () => {
      const plain = await mount()
      plain.sightingData = twoKeyframeSighting()
      const drawn = plain.sightingData
      const { element } = await windowOn(2560, 1080, 90)
      const given = element.sightingData
      const boundsOf = (json: SightingRecordingJson) => json.timeline.keyframes.flatMap(keyframe => keyframe.shapes.map(state => state.shape.bounds))
      expect(boundsOf(given).filter(Boolean).length).toBeGreaterThan(0)
      boundsOf(given).forEach((bounds, index) => {
        const expected = boundsOf(drawn)[index]
        if (!bounds || !expected) return
        expect(bounds.x).toBeCloseTo(expected.x, 6)
        expect(bounds.y).toBeCloseTo(expected.y, 6)
        expect(bounds.width).toBeCloseTo(expected.width, 6)
      })
      // And it is still looked at through the window.
      expect(element.sighting.viewing).toBeDefined()
    })

    it("is neither offered nor used in an editor, which stores what is drawn", async () => {
      const { element } = await windowOn(2560, 1080, 90, false)
      expect(element.sighting.viewing).toBeUndefined()
      expect((element.shadowRoot!.getElementById("viewing-button") as HTMLButtonElement).hidden).toBe(true)
    })

    it("leaves a device's frame as it recorded it, and says so", async () => {
      localStorage.setItem(ViewingPreferences.WINDOW_KEY, "true")
      const element = await mount()
      element.sightingData = { ...twoKeyframeSighting(), instrument: "phone-landscape" } as SightingRecordingJson
      expect(element.sighting.viewing).toBeUndefined()
      expect((element.shadowRoot!.getElementById("viewing-window") as HTMLInputElement).disabled).toBe(true)
      expect((element.shadowRoot!.getElementById("viewing-device") as HTMLElement).hidden).toBe(false)
    })

    it("goes back to the eye's own picture when the reader unticks it", async () => {
      const { element } = await windowOn(2560, 1080, 90)
      const box = element.shadowRoot!.getElementById("viewing-window") as HTMLInputElement
      box.checked = false
      box.dispatchEvent(new Event("input"))
      expect(element.sighting.viewing).toBeUndefined()
      expect(element.sighting.instrumentAt(0).projection).toBe("equidistant")
    })
  })

  it("puts back exactly the inline styles the page had, on the way out", async () => {
    const element = await mount()
    delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
    const target = element.fullscreenTarget
    target.setAttribute("style", "outline: 1px solid red")
    const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement

    button.click()
    button.click()

    expect(target.getAttribute("style")).toBe("outline: 1px solid red")
    expect(document.body.style.overflow).toBe("")
    expect(button.title).toBe("Fullscreen (F)")
  })

  it("leaves the CSS stand-in on Escape, the way real fullscreen does", async () => {
    const element = await mount()
    delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
    const target = element.fullscreenTarget
    ;(element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement).click()
    expect(target.style.position).toBe("fixed")

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))

    expect(target.style.position).toBe("")
    expect(document.body.style.overflow).toBe("")
  })

  it("gives the page its scrolling back when the element goes away mid-stand-in", async () => {
    const element = await mount()
    delete (document as { fullscreenEnabled?: boolean }).fullscreenEnabled
    ;(element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement).click()
    expect(document.body.style.overflow).toBe("hidden")

    element.remove()

    expect(document.body.style.overflow).toBe("")
  })

  it("clicking fullscreen while already fullscreen exits instead of re-requesting", async () => {
    const element = await mount()
    const requestFullscreen = vi.fn().mockResolvedValue(undefined)
    element.fullscreenTarget.requestFullscreen = requestFullscreen
    Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true })
    const exitFullscreenSpy = vi.spyOn(document, "exitFullscreen").mockResolvedValue(undefined)
    const fullscreenElementSpy = vi
      .spyOn(document, "fullscreenElement", "get")
      .mockReturnValue(element.fullscreenTarget)

    const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
    button.click()

    expect(exitFullscreenSpy).toHaveBeenCalledOnce()
    expect(requestFullscreen).not.toHaveBeenCalled()
    // Restore only these two spies (not vi.restoreAllMocks(), which would also undo the shared
    // HTMLCanvasElement.getContext mock from the top-level beforeAll and break later tests' await mount()).
    exitFullscreenSpy.mockRestore()
    fullscreenElementSpy.mockRestore()
  })

  it("fullscreenchange updates the button's title between Fullscreen and Exit fullscreen", async () => {
    const element = await mount()
    const button = element.shadowRoot!.getElementById("fullscreen") as HTMLButtonElement
    expect(button.title).toBe("Fullscreen (F)")

    // As a browser has it: the stage's own shadow root names the stage, the document only its host.
    const root = element.shadowRoot!
    let current: Element | null = element.fullscreenTarget
    Object.defineProperty(root, "fullscreenElement", { get: () => current, configurable: true })
    const spy = vi.spyOn(document, "fullscreenElement", "get").mockReturnValue(element)
    try {
      document.dispatchEvent(new Event("fullscreenchange"))
      expect(button.title).toBe("Exit fullscreen (F)")

      current = null
      spy.mockReturnValue(null)
      document.dispatchEvent(new Event("fullscreenchange"))
      expect(button.title).toBe("Fullscreen (F)")
    } finally {
      spy.mockRestore()
      delete (root as { fullscreenElement?: Element }).fullscreenElement
    }
  })

  it("selectedSourceIds flags that source's shape as selected on the next paint, only", async () => {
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
      }
    }
    const paintShape = vi.spyOn(element.renderer, "paintShape")

    element.selectedSourceIds = new Set(["ufo-2"])

    const paintedSelected = paintShape.mock.calls
      .map(([shape]) => shape as { selected: boolean; bounds: { x: number } })
      .filter(shape => shape.selected)
    expect(paintedSelected).toHaveLength(1)
    expect(paintedSelected[0].bounds.x).toBe(20)
    expect([...element.selectedSourceIds]).toEqual(["ufo-2"])
  })

  it("setting the same selectedSourceIds again doesn't trigger a redundant repaint", async () => {
    const element = await mount()
    element.selectedSourceIds = new Set(["ufo-1"])
    const onTimeUpdate = vi.fn()
    element.addEventListener("timeupdate", onTimeUpdate)

    element.selectedSourceIds = new Set(["ufo-1"])

    expect(onTimeUpdate).not.toHaveBeenCalled()
  })

  it("with paintsShapes off, paints no shape at all and only the selection's handles", async () => {
    const element = await mount()
    // What a composing <rr0-scene> does: the shapes stand in its three.js scene, and this overlay
    // keeps only what edits them — see UfoElement.paintsShapes.
    element.paintsShapes = false
    // Handles are an editor's, and an editor holds the observer still — see UfoElement.steadyObserver.
    element.steadyObserver = true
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
      }
    }
    const paintShape = vi.spyOn(element.renderer, "paintShape")
    const paintSelectionOnly = vi.spyOn(element.renderer, "paintSelectionOnly")

    element.selectedSourceIds = ["ufo-1"]

    expect(paintShape).not.toHaveBeenCalled()
    expect(paintSelectionOnly.mock.calls.map(([shape]) => (shape as { bounds: { x: number } }).bounds.x)).toEqual([0])
  })

  it("selecting multiple sources paints individual outlines plus one shared group-handle overlay", async () => {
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
      }
    }
    const paintShape = vi.spyOn(element.renderer, "paintShape")
    const paintMemberOutline = vi.spyOn(element.renderer, "paintMemberOutline")
    const paintGroupHandles = vi.spyOn(element.renderer, "paintGroupHandles")

    element.selectedSourceIds = new Set(["ufo-1", "ufo-2"])

    // Neither shape gets the single-shape `selected: true` treatment when >1 is selected.
    expect(paintShape.mock.calls.map(([shape]) => (shape as { selected: boolean }).selected)).toEqual([false, false])
    expect(paintMemberOutline).toHaveBeenCalledTimes(2)
    expect(paintGroupHandles).toHaveBeenCalledTimes(1)
    expect(paintGroupHandles).toHaveBeenCalledWith({ x: 0, y: 0, width: 30, height: 10 })
  })

  describe("inspecting the scene from the witness's place (issue 2)", () => {
    /** What a scene lends the inspection: its turn is the player's own (see SceneElement.setLookOffset). */
    function lend(element: UfoElement, unclipped: boolean[] = [], inspections: boolean[] = []) {
      element.inspectionScene = {
        setLookOffset: (yawDeg, pitchDeg) => element.setLookOffset(yawDeg, pitchDeg),
        horizonPointAt: () => undefined,
        directionAt: () => ({ x: 0, y: 0, z: -1 }),
        compassPoint: () => "N",
        setInspecting: value => inspections.push(value),
        setUnclipped: value => unclipped.push(value)
      }
    }

    function posedSighting() {
      return {
        ...twoKeyframeSighting(),
        place: { locations: [{ lat: 45, lng: 5 }] },
        observerTrack: { keyframes: [{ t: 0, pose: { lat: 45, lng: 5, elevationM: 1.6, headingDeg: 90, pitchDeg: 0, fovDeg: 60 } }] }
      } as SightingRecordingJson
    }

    it("is offered only where a scene is lent, to a reader", async () => {
      const element = await mount()
      const button = element.shadowRoot!.getElementById("inspect") as HTMLButtonElement
      expect(button.hidden).toBe(true)
      lend(element)
      expect(button.hidden).toBe(false)
      element.fillsScreen = false
      expect(button.hidden).toBe(true)
    })

    it("pauses, and a click on the picture then never plays", async () => {
      const element = await mount()
      element.sightingData = posedSighting()
      lend(element)
      element.togglePlayPause()
      expect(element.playbackState).toBe("playing")
      await element.toggleInspection()
      expect(element.inspecting).toBe(true)
      expect(element.playbackState).not.toBe("playing")
      // A finger turning the view does not scroll the page too.
      expect(element.canvasElement.style.touchAction).toBe("none")
      element.canvasElement.click()
      expect(element.playbackState).not.toBe("playing")
      expect(element.shadowRoot!.getElementById("inspect")!.getAttribute("aria-pressed")).toBe("true")
    })

    it("goes back to the witness's own look on Escape, and on playing", async () => {
      const element = await mount()
      element.sightingData = posedSighting()
      const inspections: boolean[] = []
      lend(element, [], inspections)
      expect(inspections).toEqual([])
      await element.toggleInspection()
      expect(inspections).toEqual([true])
      element.setLookOffset(30, 10)
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))
      expect(element.inspecting).toBe(false)
      expect(element.canvasElement.style.touchAction).not.toBe("none")
      expect(element.frameShiftPx).toEqual({ x: 0, y: 0 })
      expect(inspections).toEqual([true, false])
      await element.toggleInspection()
      element.togglePlayPause()
      expect(element.inspecting).toBe(false)
      expect(element.playbackState).toBe("playing")
      expect(inspections).toEqual([true, false, true, false])
    })

    it("leaves the objective view when playback starts after a load or the player is removed", async () => {
      const element = await mount()
      element.sightingData = posedSighting()
      const inspections: boolean[] = []
      lend(element, [], inspections)
      await element.toggleInspection()
      element.holdClock(true)
      element.play()
      element.holdClock(false)
      expect(element.inspecting).toBe(false)
      await element.toggleInspection()
      element.remove()
      expect(inspections).toEqual([true, false, true, false])
    })

    it("shows the picture without what its exposure burns out while Shift is held, never once it is let go or the inspection left", async () => {
      const element = await mount()
      element.sightingData = posedSighting()
      const unclipped: boolean[] = []
      lend(element, unclipped)
      await element.toggleInspection()
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", shiftKey: true }))
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", shiftKey: true }))
      expect(unclipped).toEqual([true])
      document.dispatchEvent(new KeyboardEvent("keyup", { key: "Shift" }))
      expect(unclipped).toEqual([true, false])
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", shiftKey: true }))
      await element.toggleInspection()
      expect(unclipped).toEqual([true, false, true, false])
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift", shiftKey: true }))
      expect(unclipped).toEqual([true, false, true, false])
    })

    it("widens beyond a narrow field of the account's, up to a limit, and gives the account back exactly", async () => {
      const element = await mount()
      const data = posedSighting()
      data.observerTrack!.keyframes[0].pose.fovDeg = 10
      element.sightingData = data
      const drawn = JSON.stringify(element.sightingData)
      lend(element)
      await element.toggleInspection()
      element.canvasElement.dispatchEvent(new WheelEvent("wheel", { deltaY: 300, cancelable: true }))
      const widened = element.sighting.magnification
      expect(widened).toBeLessThan(1)
      expect(JSON.stringify(element.sightingData)).toBe(drawn)
      element.canvasElement.dispatchEvent(new WheelEvent("wheel", { deltaY: 100000, cancelable: true }))
      const widest = element.sighting.magnification
      expect(widest).toBeLessThan(widened)
      expect(10 / widest).toBeLessThan(180)
      await element.toggleInspection()
      expect(element.sighting.magnification).toBe(1)
      expect(JSON.stringify(element.sightingData)).toBe(drawn)
    })

    it("says the tilt the picture has, the slope the witness goes down included", async () => {
      const element = await mount()
      element.sightingData = posedSighting()
      lend(element)
      element.inspectionScene!.horizonPointAt = azimuthDeg => azimuthDeg >= 60 && azimuthDeg <= 120 ? { x: (azimuthDeg - 60) / 60, y: 0.5 } : undefined
      element.inspectionScene!.roadGradeDeg = () => -2.3
      await element.toggleInspection()
      await vi.waitFor(() => expect(element.shadowRoot!.querySelector(".scene-field-overlay")!.textContent).toMatch(/-2[.,]3°/))
    })

    it("magnifies with the keys around the mouse while it is over the picture, else around its centre", async () => {
      const element = await mount()
      element.sightingData = posedSighting()
      lend(element)
      const asked: { x: number, y: number }[] = []
      element.inspectionScene!.directionAt = (x, y) => {
        asked.push({ x, y })
        return { x: 0, y: 0, z: -1 }
      }
      await element.toggleInspection()
      const canvas = element.canvasElement
      canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect
      const plus = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "+" }))
      canvas.dispatchEvent(new MouseEvent("pointermove", { clientX: 150, clientY: 25 }))
      plus()
      expect(asked[0]).toEqual({ x: 0.5, y: 0.5 })
      asked.length = 0
      canvas.dispatchEvent(new MouseEvent("pointerleave"))
      plus()
      expect(asked[0]).toEqual({ x: 0, y: 0 })
    })

    it("magnifies with the wheel, and gives the account back exactly as it is drawn", async () => {
      const element = await mount()
      element.sightingData = posedSighting()
      const drawn = JSON.stringify(element.sightingData)
      lend(element)
      await element.toggleInspection()
      element.canvasElement.dispatchEvent(new WheelEvent("wheel", { deltaY: -300, cancelable: true }))
      expect(element.sighting.magnification).toBeGreaterThan(1)
      expect(JSON.stringify(element.sightingData)).toBe(drawn)
      await element.toggleInspection()
      expect(element.sighting.magnification).toBe(1)
      expect(JSON.stringify(element.sightingData)).toBe(drawn)
    })
  })

  function twoKeyframeSighting() {
    return {
      version: 5 as const,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 1000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
  }

  it("suppresses the selection highlight while playing", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    const playPauseButton = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playPauseButton.click()
    expect(element.playbackState).toBe("playing")

    const paintShape = vi.spyOn(element.renderer, "paintShape")
    element.selectedSourceIds = new Set(["ufo-1"]) // forces a synchronous repaint via refresh()

    const paintedSelected = paintShape.mock.calls
      .map(([shape]) => shape as { selected: boolean })
      .filter(shape => shape.selected)
    expect(paintedSelected).toHaveLength(0)
  })

  it("pausing immediately repaints with the highlight restored, not just eventually", async () => {
    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    element.selectedSourceIds = new Set(["ufo-1"])
    const playPauseButton = element.shadowRoot!.getElementById("play-pause") as HTMLButtonElement
    playPauseButton.click()
    expect(element.playbackState).toBe("playing")

    const paintShape = vi.spyOn(element.renderer, "paintShape")
    playPauseButton.click()
    expect(element.playbackState).toBe("paused")

    const paintedSelected = paintShape.mock.calls
      .map(([shape]) => shape as { selected: boolean })
      .filter(shape => shape.selected)
    expect(paintedSelected).toHaveLength(1)
  })

  it("switching sightingData mid-playback cancels the old player's animation loop instead of leaking it", async () => {
    // Regression: SightingElement assigns a new sightingData when the visitor switches
    // observers. Doing that mid-playback used to leave the *old* Player's requestAnimationFrame
    // loop running — nothing had ever paused/stopped it, so it kept ticking in the background,
    // calling this same onFrame with the *old* timeline's positions and fighting the new player
    // for the canvas/seek bar. Symptom: after switching observers mid-play, clicking to pause
    // only paused the *new* player while the old one kept looping underneath it — which looked
    // exactly like "pause resets to the start," since the old player's loop kept repainting
    // frame 0 onward once the new player's own (correct) pause had gone still.
    let now = 1000
    let frame: FrameRequestCallback | undefined
    const cancelSpy = vi.fn()
    vi.spyOn(performance, "now").mockImplementation(() => now)
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frame = cb
      return 1
    })
    vi.stubGlobal("cancelAnimationFrame", cancelSpy)

    const element = await mount()
    element.sightingData = twoKeyframeSighting()
    element.canvasElement.click() // start playing
    now += 300
    frame?.(now) // one tick — schedules the next pending frame

    element.sightingData = twoKeyframeSighting() // simulates switching observers mid-play

    expect(cancelSpy).toHaveBeenCalled() // the old player's pending frame was actually cancelled
  })
})

describe("UfoElement sound", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  /** The element's own SightingAudio. jsdom has no Web Audio at all, so it is a no-op object — what
   * these tests check is which calls it is asked to make, which is where the wiring lives. */
  function audioOf(element: UfoElement): { setSound: ReturnType<typeof vi.spyOn>; silence: ReturnType<typeof vi.spyOn> } {
    const audio = (element as unknown as { sightingAudio: Record<string, () => void> }).sightingAudio
    return { setSound: vi.spyOn(audio, "setSound"), silence: vi.spyOn(audio, "silence") }
  }

  const humming = {
    ...sampleJson,
    durationSeconds: 4,
    soundTrack: { keyframes: [{ t: 0, sound: { kind: "hum" as const, volume: 0.8, pitchHz: 200 } }] }
  }

  it("says nothing about sound while paused, whatever the track holds", async () => {
    const element = await mount()
    element.sightingData = humming
    const audio = audioOf(element)
    element.refresh()
    expect(audio.setSound).not.toHaveBeenCalled()
    expect(audio.silence).toHaveBeenCalled()
  })

  it("plays what the track holds at the played instant", async () => {
    const element = await mount()
    element.sightingData = humming
    const audio = audioOf(element)
    element.togglePlayPause()
    element.currentTime = 1000
    expect(audio.setSound).toHaveBeenCalledWith(expect.objectContaining({ kind: "hum", volume: 0.8 }))
  })

  // The regression this exists for: a preview used to be silenced by the very next repaint, and on
  // a real case page a repaint follows an edit within a frame or two — so it was audible for about
  // a tenth of a second, exactly where the observer needed to hear it.
  it("keeps a preview alive across repaints", async () => {
    const element = await mount()
    element.sightingData = humming
    const audio = audioOf(element)
    element.previewSound({ kind: "whistle", volume: 0.5, pitchHz: 1200 })
    audio.setSound.mockClear()
    audio.silence.mockClear()
    element.refresh()
    expect(audio.setSound).toHaveBeenCalledWith(expect.objectContaining({ kind: "whistle" }))
    expect(audio.silence).not.toHaveBeenCalled()
  })

  it("ends a preview on stopSoundPreview, and never revives it", async () => {
    const element = await mount()
    element.sightingData = humming
    const audio = audioOf(element)
    element.previewSound({ kind: "whistle", volume: 0.5, pitchHz: 1200 })
    element.stopSoundPreview()
    audio.setSound.mockClear()
    element.refresh()
    expect(audio.setSound).not.toHaveBeenCalled()
    expect(audio.silence).toHaveBeenCalled()
  })

  it("drops a preview once playback starts — the recording is what should be heard then", async () => {
    const element = await mount()
    element.sightingData = humming
    const audio = audioOf(element)
    element.previewSound({ kind: "whistle", volume: 0.5, pitchHz: 1200 })
    element.togglePlayPause()
    audio.setSound.mockClear()
    element.currentTime = 500
    expect(audio.setSound).toHaveBeenCalledWith(expect.objectContaining({ kind: "hum" }))
    expect(audio.setSound).not.toHaveBeenCalledWith(expect.objectContaining({ kind: "whistle" }))
  })

  it("silences the outgoing recording's sound when another is loaded", async () => {
    const element = await mount()
    element.sightingData = humming
    const audio = audioOf(element)
    element.previewSound({ kind: "whistle", volume: 0.5, pitchHz: 1200 })
    element.sightingData = sampleJson
    audio.setSound.mockClear()
    element.refresh()
    expect(audio.setSound).not.toHaveBeenCalled()
  })
})

describe("UfoElement hover tooltip", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  // 1:1 scale (matches the canvas's own 640x360 drawing buffer) so pointer coordinates map
  // directly onto Shape.bounds — same trick as SightingEditorElement.test.ts's nestedCanvas().
  function canvasSized(element: UfoElement): HTMLCanvasElement {
    const canvas = element.shadowRoot!.getElementById("canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 } as DOMRect)
    return canvas
  }

  // jsdom has no global PointerEvent — a plain MouseEvent dispatched as "pointermove"/
  // "pointerleave" exercises the same handlers, which only read clientX/clientY.
  function moveTo(canvas: HTMLCanvasElement, x: number, y: number): void {
    canvas.dispatchEvent(new MouseEvent("pointermove", { clientX: x, clientY: y }))
  }

  it("shows a tooltip with the shape's title when hovering it", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1, selected: false, title: "Vaisseau principal" } }] }
        ]
      }
    }
    const canvas = canvasSized(element)
    const tooltip = element.shadowRoot!.getElementById("tooltip") as HTMLElement

    moveTo(canvas, 5, 5)

    expect(tooltip.hidden).toBe(false)
    expect(tooltip.textContent).toBe("Vaisseau principal")
  })

  it.each([
    ["by its number", "ufo-2", 0, "Shape 2"],
    ["by its id when that is not a number", "insignia", 0, "insignia"],
    ["not at all when nobody sees it", "ufo-2", 1, undefined]
  ])("names an untitled shape %s", async (_how, sourceId, transparency, said) => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId, shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency, haloScale: 1, selected: false } }] }
        ]
      }
    }
    const canvas = canvasSized(element)
    const tooltip = element.shadowRoot!.getElementById("tooltip") as HTMLElement

    moveTo(canvas, 5, 5)

    expect(tooltip.hidden ? undefined : tooltip.textContent).toBe(said)
  })

  it("keeps the tooltip hidden when hovering empty canvas", async () => {
    const element = await mount()
    const canvas = canvasSized(element)
    const tooltip = element.shadowRoot!.getElementById("tooltip") as HTMLElement

    moveTo(canvas, 300, 300)

    expect(tooltip.hidden).toBe(true)
  })

  it("hides the tooltip on pointerleave", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#39ff14", angle: 0, transparency: 0, haloScale: 1, selected: false, title: "Vaisseau principal" } }] }
        ]
      }
    }
    const canvas = canvasSized(element)
    const tooltip = element.shadowRoot!.getElementById("tooltip") as HTMLElement
    moveTo(canvas, 5, 5)
    expect(tooltip.hidden).toBe(false)

    canvas.dispatchEvent(new MouseEvent("pointerleave"))

    expect(tooltip.hidden).toBe(true)
  })
})

/**
 * A recorded timeline is a normalized parameterization of the observation's real declared
 * duration (playbackRate stretches one onto the other), so the seek bar has exactly one time
 * base. Extending its range past the last keyframe used to mix in a second one, which made the
 * displayed clock run backwards mid-bar — reproduced live on rr0.org's Socorro page (a 6 s
 * timeline declared as a 20 s observation showed 17:50:20 at 30% of the bar, then 17:50:07).
 */
describe("UfoElement seek range vs. declared duration", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  /** A 6-second recording declared as a 20-second observation — Socorro's own shape. */
  function shortRecordingLongObservation() {
    return {
      version: 5 as const,
      durationSeconds: 20,
      time: "1964-04-24T17:50",
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 6000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval" as const, bounds: { x: 100, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
  }

  it("keeps the seek range on the recorded timeline once there is motion to stretch", async () => {
    const element = await mount()
    element.sightingData = shortRecordingLongObservation()

    expect(element.seekableDuration).toBe(6000)
  })

  it("advances the displayed clock monotonically across the whole bar", async () => {
    const element = await mount()
    element.sightingData = shortRecordingLongObservation()
    const seen: string[] = []
    for (let t = 0; t <= element.seekableDuration; t += 500) {
      element.currentTime = t
      seen.push(element.positionLabel)
    }

    expect(seen[0]).toBe("17:50")
    expect(seen[seen.length - 1]).toBe("17:50:20") // the full declared duration, reached at the end
    const seconds = seen.map(label => Number(label.split(":")[2] ?? 0))
    expect(seconds).toEqual([...seconds].sort((a, b) => a - b)) // never runs backwards
  })

  it("still extends the range to the declared duration while nothing is recorded yet — an editor needs somewhere to place its first keyframes", async () => {
    const element = await mount()
    element.durationSeconds = 10

    expect(element.seekableDuration).toBe(10_000)
  })
})

/**
 * The clock the player shows is built from a cached copy of the observation's own start time, so
 * editing that start (an EDTF field in the recorder, which mutates event.time in place) has to
 * re-derive it — otherwise the labels keep reading the previous time until a full reload.
 */
describe("UfoElement observation start", () => {
  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("re-reads the observation's start time on refresh", async () => {
    const element = await mount()
    element.sightingData = {
      version: 5,
      durationSeconds: 20,
      time: "1964-04-24T17:50",
      timeline: {
        keyframes: [
          { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 0, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
          { t: 6000, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 90, y: 0, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
        ]
      }
    }
    expect(element.durationLabel).toBe("17:50:20")

    element.sighting.event.time = { year: 1964, month: 4, day: 24, hour: 21, minute: 5 }
    element.refresh()

    expect(element.durationLabel).toBe("21:05:20")
    expect(element.positionLabel).toBe("21:05")
  })
})

describe("switching the counters between clock time and elapsed time", () => {
  /** An observation with a real start time: 17:50, running twenty seconds. */
  const timedSighting = {
    ...sampleJson,
    time: "1964-04-24T17:50",
    durationSeconds: 20
  }

  async function mountUfo(sighting: object): Promise<UfoElement> {
    const element = await mount()
    element.sightingData = sighting as typeof sampleJson
    return element
  }

  function counters(element: UfoElement): { start: HTMLElement; end: HTMLElement } {
    const shadow = element.shadowRoot!
    return { start: shadow.getElementById("time-start")!, end: shadow.getElementById("time-end")! }
  }

  it("starts on the clock, which is how a account is written", async () => {
    const element = await mountUfo(timedSighting)
    const { start, end } = counters(element)
    expect(start.textContent).toBe("17:50")
    expect(end.textContent).toBe("17:50:20")
  })

  it("switches both counters together when either is clicked", async () => {
    // Both or neither: one counter reading 17:50 beside another reading 0:20 would be two time
    // bases on one bar, which is exactly the confusion this is meant to remove.
    const element = await mountUfo(timedSighting)
    const { start, end } = counters(element)
    start.click()
    expect(start.textContent).toBe("0:00")
    expect(end.textContent).toBe("0:20")
    // And back, from the other one.
    end.click()
    expect(start.textContent).toBe("17:50")
    expect(end.textContent).toBe("17:50:20")
  })

  it("says in its title what the click will do, and updates that after the click", async () => {
    const element = await mountUfo(timedSighting)
    const { start } = counters(element)
    expect(start.title).toContain("elapsed")
    start.click()
    expect(start.title).toContain("time of day")
  })

  it("offers nothing to switch to when the observation has no start time", async () => {
    // With no clock there is only one reading available, so the counter stays plain text rather
    // than advertising a control that cannot do anything.
    const { time: _omitted, ...noTime } = sampleJson
    const element = await mountUfo({ ...noTime, durationSeconds: 20 })
    const { start } = counters(element)
    const pill = element.shadowRoot!.getElementById("time")!
    expect(pill.getAttribute("role")).toBe(null)
    expect(start.title).not.toContain("click")
    const before = start.textContent
    start.click()
    expect(start.textContent).toBe(before)
  })

  it("is reachable from the keyboard, as its role promises", async () => {
    const element = await mountUfo(timedSighting)
    const { start } = counters(element)
    const pill = element.shadowRoot!.getElementById("time")!
    expect(pill.getAttribute("role")).toBe("button")
    expect(pill.getAttribute("tabindex")).toBe("0")
    pill.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    expect(start.textContent).toBe("0:00")
  })
})

describe("UfoElement sequencing API", () => {

  const twoSecondSighting = (): SightingRecordingJson => ({
    version: 5,
    durationSeconds: 2,
    timeline: {
      keyframes: [
        { t: 0, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 10, y: 10, width: 20, height: 20 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] },
        { t: 200, shapes: [{ sourceId: "ufo-1", shape: { kind: "oval", bounds: { x: 40, y: 10, width: 20, height: 20 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false } }] }
      ]
    }
  })

  it("turns auto-replay on and off, idempotently", async () => {
    const element = document.createElement("rr0-ufo") as UfoElement
    document.body.append(element)
    expect(element.autoReplayEnabled).toBe(false)
    element.autoReplayEnabled = true
    expect(element.autoReplayEnabled).toBe(true)
    // Idempotent: setting it to what it already is must not toggle it back.
    element.autoReplayEnabled = true
    expect(element.autoReplayEnabled).toBe(true)
    element.autoReplayEnabled = false
    expect(element.autoReplayEnabled).toBe(false)
    element.remove()
  })

  it("play() starts and pause() stops, whatever the current state is", async () => {
    const element = document.createElement("rr0-ufo") as UfoElement
    document.body.append(element)
    element.sightingData = twoSecondSighting()
    element.play()
    expect(element.playbackState).toBe("playing")
    // Unlike togglePlayPause, calling it again must NOT stop it.
    element.play()
    expect(element.playbackState).toBe("playing")
    element.pause()
    expect(element.playbackState).toBe("paused")
    element.pause()
    expect(element.playbackState).toBe("paused")
    element.remove()
  })

  it("fires a bubbling, composed `ended` only on the playing -> stopped transition", async () => {
    let now = 1000
    let frame: FrameRequestCallback | undefined
    const nowSpy = vi.spyOn(performance, "now").mockImplementation(() => now)
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      frame = cb
      return 1
    })
    vi.stubGlobal("cancelAnimationFrame", () => {})

    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    document.body.append(element)
    element.sightingData = twoSecondSighting()
    element.autoReplayEnabled = false

    let ended = 0
    let bubbled = false
    let composed = false
    element.addEventListener("ended", event => {
      ended++
      bubbled = event.bubbles
      composed = (event as CustomEvent).composed
    })

    // A scrub to the very end of a recording that was never playing is not an ending.
    element.currentTime = element.seekableDuration
    expect(ended).toBe(0)

    element.currentTime = 0
    element.play()
    // Pausing partway is not one either.
    now += 500
    frame?.(now)
    element.pause()
    expect(ended).toBe(0)

    element.play()
    now += 5000 // well past the declared two seconds
    frame?.(now)

    expect(element.playbackState).toBe("stopped")
    expect(ended).toBe(1)
    expect(bubbled).toBe(true)
    expect(composed).toBe(true)

    element.remove()
    vi.unstubAllGlobals()
    nowSpy.mockRestore()
  })
})

describe("double-click on the canvas", () => {

  const oval = (x: number) => ({
    kind: "oval" as const, bounds: { x, y: 10, width: 20, height: 20 }, color: "#fff",
    angle: 0, transparency: 0, haloScale: 0, selected: false
  })
  const sighting = (): SightingRecordingJson => ({
    version: 5,
    durationSeconds: 2,
    timeline: {
      keyframes: [
        { t: 0, shapes: [{ sourceId: "ufo-1", shape: oval(10) }] },
        { t: 200, shapes: [{ sourceId: "ufo-1", shape: oval(40) }] }
      ]
    }
  })

  const clickPair = (canvas: HTMLCanvasElement): void => {
    // A real double-click is two clicks and then dblclick, in that order — reproduced here because
    // the whole design of the handler is about what those two clicks have already done.
    canvas.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }))
    canvas.dispatchEvent(new MouseEvent("click", { detail: 2, bubbles: true }))
    canvas.dispatchEvent(new MouseEvent("dblclick", { detail: 2, bubbles: true, cancelable: true }))
  }

  const withFullscreenStub = (element: UfoElement): { requested: () => number; exits: () => number } => {
    let requested = 0
    let exits = 0
    // Both halves of "this browser has fullscreen": the method AND document.fullscreenEnabled. The
    // element checks the second too, because it is what an <iframe> without allow="fullscreen" (or
    // a Permissions-Policy that forbids it) turns off — and there, as on an iPhone, the CSS
    // stand-in is what the reader should get instead of a dead button.
    Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true })
    const stage = element.shadowRoot!.querySelector(".stage") as HTMLElement
    ;(stage as unknown as { requestFullscreen(): Promise<void> }).requestFullscreen = () => {
      requested++
      return Promise.resolve()
    }
    ;(document as unknown as { exitFullscreen(): Promise<void> }).exitFullscreen = () => {
      exits++
      return Promise.resolve()
    }
    return { requested: () => requested, exits: () => exits }
  }

  it("asks for fullscreen, and leaves playback where it found it", async () => {
    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    document.body.append(element)
    element.sightingData = sighting()
    const fullscreen = withFullscreenStub(element)
    const canvas = element.canvasElement

    // Somewhere inside the recording, so the pair of clicks really does move the playhead: the
    // first of them plays on from here and the second stops it wherever that got to.
    element.currentTime = 150
    expect(element.playbackState).toBe("stopped")

    clickPair(canvas)

    expect(fullscreen.requested()).toBe(1)
    // Two clicks toggled play then pause; the position they moved is put back.
    expect(element.currentTime).toBe(150)
    element.remove()
  })

  it("leaves a PLAYING recording playing", async () => {
    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    document.body.append(element)
    element.sightingData = sighting()
    withFullscreenStub(element)

    element.play()
    expect(element.playbackState).toBe("playing")

    clickPair(element.canvasElement)

    expect(element.playbackState).toBe("playing")
    element.remove()
  })

  it("is not ours to take where the canvas has been given to something else", async () => {
    // What the recorder does: the canvas is its editing surface, so neither click nor double-click
    // belongs to playback there.
    const element = document.createElement(UFO_ELEMENT_NAME) as UfoElement
    document.body.append(element)
    element.sightingData = sighting()
    element.enableClickToPlay = false
    const fullscreen = withFullscreenStub(element)

    clickPair(element.canvasElement)

    expect(fullscreen.requested()).toBe(0)
    expect(element.playbackState).toBe("stopped")
    element.remove()
  })
})

describe("the observer's own map", () => {
  /** Zamora leaving the Socorro road, cut down to what the map reads: two places, a heading and
   * one named moment. */
  function movingObserver(): object {
    return {
      version: 5 as const,
      timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 83000, shapes: [] }] },
      observerTrack: {
        keyframes: [
          { t: 0, pose: { lat: 34.052376, lng: -106.89344, elevationM: 0, headingDeg: 200, pitchDeg: -5, fovDeg: 60 } },
          { t: 83000, pose: { lat: 34.042635, lng: -106.89775, elevationM: 0, headingDeg: 200, pitchDeg: -5, fovDeg: 60 } }
        ]
      },
      milestones: [{ t: 0, label: "A" }, { t: 83000, label: "F" }]
    }
  }

  /** Someone who stayed where they were: two fixes three metres apart, the same spot. */
  function stationaryObserver(): object {
    return {
      version: 5 as const,
      timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 20000, shapes: [] }] },
      observerTrack: {
        keyframes: [
          { t: 0, pose: { lat: 49.07890, lng: 2.32730, elevationM: 0, headingDeg: 353, pitchDeg: 1, fovDeg: 40 } },
          { t: 20000, pose: { lat: 49.07892, lng: 2.32733, elevationM: 0, headingDeg: 353, pitchDeg: 1, fovDeg: 40 } }
        ]
      }
    }
  }

  /** A player whose page has asked for the map — see OBSERVER_MAP_ATTRIBUTE. */
  async function mountWithMap(sighting: object): Promise<UfoElement> {
    const element = await mount()
    element.setAttribute("show-observer-map", "")
    element.sightingData = sighting as never
    return element
  }

  function mapParts(element: UfoElement) {
    const shadow = element.shadowRoot!
    return {
      button: shadow.getElementById("observer-map") as HTMLButtonElement,
      panel: shadow.getElementById("observer-map-panel")!
    }
  }

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("offers the photographs of other times this ground has, says which is shown, and goes back to today's", async () => {
    const element = await mountWithMap(movingObserver())
    const select = element.shadowRoot!.getElementById("map-backdrop") as HTMLSelectElement
    expect(select.hidden).toBe(true)
    const asked: string[] = []
    const backdrop = (period: string, covered: boolean) => ({
      id: `survey:${period}`,
      period,
      covers: async () => covered,
      imagery: {
        attribution: `${period} survey`,
        getImageryTexture: async (bounds: object) => {
          asked.push(period)
          return { source: document.createElement("canvas"), width: 1, height: 1, bounds: bounds as never }
        }
      }
    })
    element.creditShownExternally = true
    element.observerMapBackdrops = [backdrop("1965-1980", false), backdrop("1950-1965", true)]
    await vi.waitFor(() => expect(select.hidden).toBe(false))
    expect([...select.options].map(option => option.value)).toEqual(["", "1950-1965"])
    expect(asked).toEqual([])

    const footer = () => (element as unknown as { observerMapFooterLine?: string }).observerMapFooterLine
    select.value = "1950-1965"
    select.dispatchEvent(new Event("input"))
    await vi.waitFor(() => expect(asked).toEqual(["1950-1965"]))
    // The period stays on the map; whose photograph it is goes with the other credits.
    expect(footer()).toBe("1950-1965")
    await vi.waitFor(() => expect(element.observerMapCredit).toBe("1950-1965 survey"))

    // Another recording starts from today's photograph again.
    element.sightingData = movingObserver() as never
    expect(select.value).toBe("")
    expect(footer()).not.toBe("1950-1965")
  })

  it("shows a reader the backdrop the recording keeps, with no choice of another unless they inspect the scene", async () => {
    const element = await mountWithMap(movingObserver())
    const select = element.shadowRoot!.getElementById("map-backdrop") as HTMLSelectElement
    const footer = () => (element as unknown as { observerMapFooterLine?: string }).observerMapFooterLine
    const asked = vi.fn(async () => ({ source: document.createElement("canvas"), width: 1, height: 1, bounds: { south: 0, north: 1, west: 0, east: 1 } }))
    element.creditShownExternally = true
    element.observerMapSnapshot = { attribution: "USGS", period: "USGS 1959, 1:24000", getImagery: asked } as never
    await vi.waitFor(() => expect(asked).toHaveBeenCalled())
    expect(footer()).toBe("USGS 1959, 1:24000")
    expect(select.hidden).toBe(true)

    // Inspecting, as an inspection already loaded would have it.
    const other = { id: "survey:1979", period: "USGS 1979, 1:24000", covers: async () => true, imagery: { attribution: "USGS", getImageryTexture: asked } }
    const inside = element as unknown as { inspection?: object, inspectionMapBackdrops: object[], offerMapBackdropsAgain(): void, inspectionEnded(): void }
    inside.inspection = { isActive: true, stop: () => undefined, refresh: () => undefined }
    inside.inspectionMapBackdrops = [other]
    inside.offerMapBackdropsAgain()
    await vi.waitFor(() => expect(select.hidden).toBe(false))
    expect([...select.options].map(option => option.value)).toEqual(["", "USGS 1979, 1:24000", "USGS 1959, 1:24000"])
    expect(select.value).toBe("USGS 1959, 1:24000")
    const told = vi.fn()
    element.addEventListener("mapbackdropchange", told)
    select.value = "USGS 1979, 1:24000"
    select.dispatchEvent(new Event("input"))
    expect(footer()).toBe("USGS 1979, 1:24000")
    expect(told).not.toHaveBeenCalled()

    inside.inspection = undefined
    inside.inspectionEnded()
    expect(footer()).toBe("USGS 1959, 1:24000")
    expect(select.hidden).toBe(true)
  })

  it("U hides the controls and open map until U is pressed again, without editing the recording", async () => {
    const element = await mountWithMap(movingObserver())
    const { button, panel } = mapParts(element)
    const root = element.shadowRoot!
    const stage = root.getElementById("stage")!
    const changed = vi.fn()
    element.addEventListener("observermapchange", changed)
    const press = (key: string, options: KeyboardEventInit = {}) =>
      root.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true, ...options }))
    button.focus()
    expect(press("u", { ctrlKey: true })).toBe(true)
    expect(stage.classList.contains("controls-hidden")).toBe(false)
    expect(press("U")).toBe(false)
    expect(root.activeElement).toBe(element.canvasElement)
    press("u", { repeat: true })
    stage.dispatchEvent(new MouseEvent("pointermove"))
    expect(stage.classList.contains("controls-hidden")).toBe(true)
    expect(element.observerMapOpen).toBe(true)
    expect(button.getAttribute("aria-pressed")).toBe("true")
    press("u")
    expect(stage.classList.contains("controls-hidden")).toBe(false)
    expect(panel.hidden).toBe(false)
    expect(changed).not.toHaveBeenCalled()
  })

  it("one U brings back idle fullscreen controls without opening a closed map", async () => {
    const element = await mount()
    element.sightingData = stationaryObserver() as never
    const stage = element.fullscreenTarget
    const toolbar = element.shadowRoot!.getElementById("toolbar")!
    vi.useFakeTimers()
    try {
      element.shadowRoot!.getElementById("fullscreen")!.click()
      vi.advanceTimersByTime(3000)
      // jsdom does not apply the hover media query. Mirror the toolbar's hit testing at rest.
      const css = vi.spyOn(window, "getComputedStyle").mockImplementation(() =>
        ({ pointerEvents: stage.classList.contains("fullscreen-idle") ? "none" : "auto" } as CSSStyleDeclaration))
      element.canvasElement.dispatchEvent(new KeyboardEvent("keydown", { key: "u", bubbles: true, composed: true }))
      expect(css).toHaveBeenCalledWith(toolbar)
      expect(stage.classList.contains("fullscreen-idle")).toBe(false)
      expect(stage.classList.contains("controls-hidden")).toBe(false)
      expect(element.observerMapOpen).toBe(false)
      vi.advanceTimersByTime(3000)
      expect(stage.classList.contains("fullscreen-idle")).toBe(true)
    } finally {
      vi.restoreAllMocks()
      vi.useRealTimers()
    }
  })

  it("offers the button to every recording that states a place, asked for or not", async () => {
    // The button depends on the RECORDING, the open state on the page — two different questions.
    // A reader wanting to know where this happened is not something a page can predict, so the
    // button is there whether or not any page thought to ask.
    const element = await mount()
    element.sightingData = stationaryObserver() as never
    const { button, panel } = mapParts(element)
    expect(button.hidden).toBe(false)
    expect(panel.hidden).toBe(true)
  })

  it("starts open for an observer who went somewhere, closed for one who stayed put", async () => {
    const moving = await mount()
    moving.sightingData = movingObserver() as never
    expect(mapParts(moving).panel.hidden).toBe(false)
    document.body.innerHTML = ""
    const standing = await mount()
    standing.sightingData = stationaryObserver() as never
    expect(mapParts(standing).panel.hidden).toBe(true)
  })

  it("puts the automatic map away after the drive, including on a direct seek into Zamora's run", async () => {
    const { default: socorro } = await import("../../public/demo-data/observer-socorro.json")
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [] }, durationSeconds: socorro.durationSeconds, observerTrack: socorro.observerTrack }
    const { button, panel } = mapParts(element)
    const changed = vi.fn()
    element.addEventListener("observermapchange", changed)
    const visibility = vi.fn()
    element.onObserverMapVisibility = visibility
    element.currentTime = 83000
    expect(panel.hidden).toBe(true)
    expect(button.getAttribute("aria-pressed")).toBe("false")
    element.currentTime = 70000
    expect(panel.hidden).toBe(false)
    element.currentTime = 75000
    expect(panel.hidden).toBe(true)
    expect(visibility.mock.calls).toEqual([[false], [true], [false]])
    expect(changed).not.toHaveBeenCalled()
    button.click()
    expect(visibility).toHaveBeenLastCalledWith(true)
    expect(changed).toHaveBeenCalledTimes(1)
    element.currentTime = 88000
    expect(panel.hidden).toBe(false)
    button.click()
    element.currentTime = 0
    expect(panel.hidden).toBe(true)
    element.setAttribute("show-observer-map", "")
    element.currentTime = 86000
    expect(panel.hidden).toBe(false)
  })

  it("follows the recording's own word on the map when the page says nothing, whichever way the observer moved", async () => {
    const shown = await mount()
    shown.sightingData = { ...stationaryObserver(), observerMap: true } as never
    expect(mapParts(shown).panel.hidden).toBe(false)
    document.body.innerHTML = ""
    const hidden = await mount()
    hidden.sightingData = { ...movingObserver(), observerMap: false } as never
    expect(mapParts(hidden).panel.hidden).toBe(true)
  })

  it("lets the page overrule the recording's own word, as it overrules the default", async () => {
    const element = await mount()
    element.setAttribute("show-observer-map", "false")
    element.sightingData = { ...movingObserver(), observerMap: true } as never
    expect(mapParts(element).panel.hidden).toBe(true)
    document.body.innerHTML = ""
    const forced = await mount()
    forced.setAttribute("show-observer-map", "")
    forced.sightingData = { ...stationaryObserver(), observerMap: false } as never
    expect(mapParts(forced).panel.hidden).toBe(false)
  })

  it("says so when the map is opened or closed by hand, for an editor to write it into the recording", async () => {
    const element = await mount()
    element.sightingData = stationaryObserver() as never
    const heard: boolean[] = []
    element.addEventListener("observermapchange", event => heard.push((event as CustomEvent<{ open: boolean }>).detail.open))
    mapParts(element).button.click()
    mapParts(element).button.click()
    expect(heard).toEqual([true, false])
  })

  it("lets the page overrule that default either way", async () => {
    const element = await mount()
    element.setAttribute("show-observer-map", "false")
    element.sightingData = movingObserver() as never
    expect(mapParts(element).panel.hidden).toBe(true)
    element.setAttribute("show-observer-map", "")
    expect(mapParts(element).panel.hidden).toBe(false)
  })

  it("starts open when the page says so, and shuts again when it takes that back", async () => {
    const element = await mount()
    element.sightingData = stationaryObserver() as never
    expect(mapParts(element).panel.hidden).toBe(true)

    element.setAttribute("show-observer-map", "")
    expect(mapParts(element).panel.hidden).toBe(false)

    // The carousel needs this half: one stage plays every reconstruction in turn, so a page that
    // said "open for this one" must be able to say "not for the next".
    element.removeAttribute("show-observer-map")
    expect(mapParts(element).panel.hidden).toBe(true)
  })

  it("leaves a map the reader opened alone while the recording is edited", async () => {
    // refresh() runs on every keystroke in the editor. A default re-applied there would slam shut
    // a map the author had just opened, and reopen one they had just closed.
    const element = await mount()
    element.sightingData = stationaryObserver() as never
    mapParts(element).button.click()
    expect(mapParts(element).panel.hidden).toBe(false)

    element.refresh()
    expect(mapParts(element).panel.hidden).toBe(false)
  })

  it("is not offered for a recording that never said where it happened, asked for or not", async () => {
    // Most recordings in this project say nothing about coordinates, and a control that is there
    // and opens onto nothing is worse than one that appears when it has an answer.
    const element = await mountWithMap({ version: 5, timeline: { keyframes: [] } })
    expect(mapParts(element).button.hidden).toBe(true)
    expect(mapParts(element).panel.hidden).toBe(true)
  })

  it("is offered as soon as a recording names one place, tracked or not", async () => {
    const element = await mountWithMap({ version: 5, timeline: { keyframes: [] }, place: { locations: [{ lat: 34.05, lng: -106.89 }] } })
    expect(mapParts(element).button.hidden).toBe(false)
  })

  it("costs no tile fetch until something actually opens it", async () => {
    // These are real requests to a third party. A page listing a dozen case dossiers would fire
    // them all on load for maps nobody opened.
    const fetchSpy = vi.spyOn(globalThis, "fetch")
    const element = await mount()
    element.sightingData = stationaryObserver() as never
    expect(mapParts(element).panel.hidden).toBe(true)
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it("gets out of the phenomenon's way, and comes back once the sky is clear", async () => {
    // The top-right corner is the emptiest part of nearly every sky here, which is why the map is
    // there — but a map covering the very thing a reader opened it to place is worse than no map.
    const element = await mountWithMap(movingObserver())
    const panel = element.shadowRoot!.getElementById("observer-map-panel")!
    const canvas = element.canvasElement
    // jsdom lays nothing out, so the panel's own box is stated rather than measured.
    ;(element as unknown as { observerMapBoxPx: unknown }).observerMapBoxPx = { aside: 0, width: 200, top: 40, bottom: 240 }

    const put = (x: number) => {
      element.sighting.timeline.addKeyframe(0, [
        {
          sourceId: "ufo-1",
          shape: { kind: "oval", bounds: { x, y: 100, width: 40, height: 20 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false }
        }
      ])
      element.refresh()
    }

    put(canvas.width - 100) // under the map
    expect(panel.classList.contains("on-the-left")).toBe(true)

    put(canvas.width / 2 - 20) // back in the middle of the sky
    expect(panel.classList.contains("on-the-left")).toBe(false)
  })

  it("avoids both ends of a 3D exposure trail and hides when neither corner is free", async () => {
    const element = await mountWithMap(movingObserver())
    const panel = element.shadowRoot!.getElementById("observer-map-panel")!
    const canvas = element.canvasElement
    ;(element as unknown as { observerMapBoxPx: unknown }).observerMapBoxPx = { aside: 0, width: 200, top: 40, bottom: 240 }
    const right = { x: 1 - 100 / canvas.width, y: 100 / canvas.height, width: 40 / canvas.width, height: 20 / canvas.height }
    const left = { ...right, x: 50 / canvas.width }
    element.setMapSubjectBounds([right])
    expect(panel.classList.contains("on-the-left")).toBe(true)
    element.setMapSubjectBounds([right, left])
    expect(panel.classList.contains("subject-overlap")).toBe(true)
    expect(panel.hidden).toBe(false) // user visibility preference remains enabled
    element.setMapSubjectBounds([left])
    expect(panel.classList.contains("subject-overlap")).toBe(false)
    expect(panel.classList.contains("on-the-left")).toBe(false)
    element.setMapSubjectBounds([])
    expect(panel.classList.contains("subject-overlap")).toBe(false)
  })

  it("moves for the end of a phenomenon trail even when its first instant is clear", async () => {
    const element = await mountWithMap(movingObserver())
    const panel = element.shadowRoot!.getElementById("observer-map-panel")!
    const canvas = element.canvasElement
    ;(element as unknown as { observerMapBoxPx: unknown }).observerMapBoxPx = { aside: 0, width: 200, top: 40, bottom: 240 }
    const shape = (x: number) => ({ kind: "oval", bounds: { x, y: 100, width: 40, height: 20 },
      color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false })
    const internal = element as unknown as { exposureInstants: () => unknown }
    internal.exposureInstants = () => [
      { shapes: new Map([["ufo", shape(canvas.width / 2)]]), share: 0.5 },
      { shapes: new Map([["ufo", shape(canvas.width - 100)]]), share: 0.5 }
    ]
    element.refresh()
    expect(panel.classList.contains("on-the-left")).toBe(true)
  })

  it("turns to the witness's gaze and back to the north from its north mark, and a click still lands where it was made", async () => {
    const element = await mountWithMap(movingObserver())
    const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: canvas.width, height: canvas.height }) as DOMRect
    const map = element as unknown as {
      observerMapTurn: { upDeg: number }, observerMapViewBounds: GeoBounds
      observerMapRenderer: { targets: Array<{ kind: string; x: number; y: number }>, toCanvas: (bounds: GeoBounds, lat: number, lng: number) => { x: number, y: number } }
    }
    const click = (clientX: number, clientY: number) => canvas.dispatchEvent(new MouseEvent("click", { clientX, clientY }))
    const north = () => map.observerMapRenderer.targets.find(target => target.kind === "north")!
    const gaze = resolveObserverPoseAt(element.sighting, element.currentTime)!.headingDeg!
    expect(gaze).not.toBe(0)

    click(north().x, north().y)
    expect(map.observerMapTurn.upDeg).toBe(gaze)

    element.observerPlacing = true
    let placed: { lat: number, lng: number } | undefined
    element.addEventListener("observerplace", event => { placed = (event as CustomEvent).detail })
    click(20, canvas.height - 20)
    // Answered once it can no longer be the first half of a double click.
    expect(placed).toBeUndefined()
    await new Promise(resolve => setTimeout(resolve, 320))
    const shown = map.observerMapRenderer.toCanvas(map.observerMapViewBounds, placed!.lat, placed!.lng)
    expect(shown.x).toBeCloseTo(20, 3)
    expect(shown.y).toBeCloseTo(canvas.height - 20, 3)

    click(north().x, north().y)
    expect(map.observerMapTurn.upDeg).toBe(0)
  })

  it("keeps what only makes up the setting for who edits it", async () => {
    const element = await mountWithMap(movingObserver())
    element.sighting.decor.push(
      { id: "car", kind: "vehicle", eastM: 5, northM: 5 } as DecorObject,
      { id: "tree", kind: "tree", eastM: 9, northM: 5 } as DecorObject
    )
    const map = element as unknown as { observerMapDecorAt: (t: number) => Array<{ setting?: boolean }> }
    expect(map.observerMapDecorAt(0).map(object => object.setting)).toEqual([false])
    element.observerMapShowsSetting = true
    expect(map.observerMapDecorAt(0).map(object => object.setting)).toEqual([false, true])
  })

  it("goes to a named moment on the map the way its mark on the bar does", async () => {
    const element = await mountWithMap(movingObserver())
    const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: canvas.width, height: canvas.height }) as DOMRect
    const renderer = (element as unknown as { observerMapRenderer: { targets: Array<{ kind: string; t?: number; x: number; y: number }> } })
      .observerMapRenderer
    const last = renderer.targets.find(target => target.kind === "milestone" && target.t === 83000)!

    element.currentTime = 0
    const click = () => canvas.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: last.x, clientY: last.y }))
    const answered = () => new Promise(resolve => setTimeout(resolve, 320))
    click()
    await answered()
    expect(element.currentTime).toBe(0) // not for who only watches
    element.observerPlacing = true
    click()
    await answered()
    expect(element.currentTime).toBe(83000)
  })

  it("stays where a drag put it while inspecting, however far from the witness, and follows them again after", async () => {
    const element = await mountWithMap(movingObserver())
    const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: canvas.width, height: canvas.height }) as DOMRect
    const map = element as unknown as { observerMapViewBounds: { west: number, east: number } }
    const holds = (t: number) => {
      const { lng } = resolveObserverPoseAt(element.sighting, t)!
      return lng! > map.observerMapViewBounds.west && lng! < map.observerMapViewBounds.east
    }
    element.inspectionScene = {
      setLookOffset: (yawDeg, pitchDeg) => element.setLookOffset(yawDeg, pitchDeg),
      horizonPointAt: () => undefined,
      directionAt: () => ({ x: 0, y: 0, z: -1 }),
      compassPoint: () => "N",
      setInspecting: () => {},
      setUnclipped: () => {}
    }
    await element.toggleInspection()
    expect(element.inspecting).toBe(true)
    element.currentTime = 0
    const at = (type: string, x: number) => canvas.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: 50 }))
    at("pointerdown", 10)
    at("pointermove", 10 + canvas.width * 3)
    at("pointerup", 10 + canvas.width * 3)
    const put = { ...map.observerMapViewBounds }
    expect(holds(0)).toBe(false)
    element.currentTime = 83000
    expect(map.observerMapViewBounds).toEqual(put)

    await element.toggleInspection()
    element.currentTime = 0
    expect(holds(0)).toBe(true)
  })

  it("asks live for the ground past the photograph the recording keeps, only for who inspects the scene", async () => {
    const live = vi.spyOn(EsriWorldImageryProvider.prototype, "getImageryTexture").mockImplementation(async bounds =>
      ({ source: document.createElement("canvas"), width: 1, height: 1, bounds }))
    const element = await mountWithMap(movingObserver())
    const inside = element as unknown as {
      inspection?: object, observerMapBounds: GeoBounds, observerMapImagery?: { bounds: GeoBounds }, observerMapViewBounds: GeoBounds
      observerMapView: { panBy(x: number, y: number): void }, observerMapViewChanged(): void, inspectionEnded(): void
      observerMapSurroundings: { imagery?: { bounds: GeoBounds } }
    }
    const kept = { ...inside.observerMapBounds }
    element.observerMapSnapshot = {
      attribution: "Kept", getImagery: async () => ({ source: document.createElement("canvas"), width: 1, height: 1, bounds: kept })
    } as never
    await vi.waitFor(() => expect(inside.observerMapImagery?.bounds).toEqual(kept))
    const settled = () => new Promise(resolve => setTimeout(resolve, 350))
    // The players of the tests before may still have a request to send.
    await settled()
    live.mockClear()

    inside.observerMapView.panBy(0.2, 0)
    inside.observerMapViewChanged()
    await settled()
    expect(live).not.toHaveBeenCalled() // only watching

    inside.inspection = { isActive: true, stop: () => undefined, refresh: () => undefined }
    inside.observerMapView.panBy(2, 0)
    inside.observerMapViewChanged()
    await vi.waitFor(() => expect(inside.observerMapSurroundings.imagery).toBeDefined())
    expect(live).toHaveBeenCalledTimes(1)
    const got = inside.observerMapSurroundings.imagery!.bounds
    expect(got.west).toBeLessThan(inside.observerMapViewBounds.west)
    expect(got.east).toBeGreaterThan(inside.observerMapViewBounds.east)
    expect(element.observerMapCredits).toHaveLength(2)
    // The photograph kept is still the recording's own.
    expect(inside.observerMapImagery?.bounds).toEqual(kept)
    await settled()
    expect(live).toHaveBeenCalledTimes(1)

    inside.inspection = undefined
    inside.inspectionEnded()
    expect(element.observerMapCredits).toEqual(["Kept"])
    live.mockRestore()
  })

  it("asks whoever owns the 3D to turn toward a place on it", async () => {
    // This element draws the map but cannot turn a view — it has no scene. So it says what was
    // clicked and lets the element that does own one decide, which is also what keeps a bare
    // <rr0-ufo> from pretending it can look somewhere.
    const element = await mountWithMap(movingObserver())
    const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: canvas.width, height: canvas.height }) as DOMRect
    const renderer = (element as unknown as { observerMapRenderer: { targets: Array<{ kind: string; x: number; y: number }> } })
      .observerMapRenderer
    const observer = renderer.targets.find(target => target.kind === "observer")!
    const asked: Array<{ kind: string }> = []
    element.addEventListener("lookat", event => asked.push((event as CustomEvent).detail))

    const click = () => canvas.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: observer.x, clientY: observer.y }))
    const answered = () => new Promise(resolve => setTimeout(resolve, 320))
    // To who only watches, the map shows and turns nobody.
    click()
    await answered()
    expect(asked).toEqual([])
    element.observerPlacing = true
    click()
    await answered()
    expect(asked).toEqual([expect.objectContaining({ kind: "observer" })])
  })

  it("is maximized by a double click and restored by another, which does nothing else, and moved by a drag while watching", async () => {
    const element = await mountWithMap(movingObserver())
    const { panel } = mapParts(element)
    const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
    panel.parentElement!.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 500 }) as DOMRect
    panel.getBoundingClientRect = () => ({ left: 700, top: 0, width: 200, height: 200, right: 900, bottom: 200 }) as DOMRect
    canvas.getBoundingClientRect = () => ({ left: 700, top: 0, width: 200, height: 200 }) as DOMRect
    const at = (type: string, clientX: number, clientY: number) => canvas.dispatchEvent(new MouseEvent(type, { clientX, clientY, button: 0 }))
    const double = () => { at("click", 705, 150); at("click", 705, 150) }
    const placed = vi.fn()
    element.addEventListener("observerplace", placed)

    element.observerPlacing = true
    panel.classList.add("on-the-left")
    double()
    expect(panel.classList.contains("maximized")).toBe(true)
    double()
    expect(panel.classList.contains("maximized")).toBe(false)
    // In the corner it had stepped aside to.
    expect(panel.classList.contains("on-the-left")).toBe(true)
    await new Promise(resolve => setTimeout(resolve, 320))
    expect(placed).not.toHaveBeenCalled()

    const drag = () => { at("pointerdown", 705, 150); at("pointermove", 605, 200); at("pointerup", 605, 200); at("click", 605, 200) }
    // An author's drag moves the ground.
    drag()
    expect(panel.style.left).toBe("")
    element.observerPlacing = false
    drag()
    expect([panel.style.left, panel.style.top]).toEqual(["60%", "10%"])
  })

  it("offers to hide it from a right click anywhere on it, and opens a witness from a click, even to who only watches", async () => {
    const element = await mountWithMap(movingObserver())
    const { panel } = mapParts(element)
    const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: canvas.width, height: canvas.height }) as DOMRect
    const { targets } = (element as unknown as { observerMapRenderer: { targets: Array<{ kind: string, x: number, y: number, account?: string }> } }).observerMapRenderer
    const observer = targets.find(target => target.kind === "observer")!
    observer.account = "jane.json"
    const asked = vi.fn((event: Event) => event.preventDefault())
    element.addEventListener("witnessmenu", asked)
    const at = (type: string) => {
      const event = new MouseEvent(type, { clientX: observer.x, clientY: observer.y, cancelable: true })
      canvas.dispatchEvent(event)
      return event
    }
    expect(at("contextmenu").defaultPrevented).toBe(true)
    expect(asked).not.toHaveBeenCalled()
    const items = [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(".action-menu:not([hidden]) button")]
    expect(items).toHaveLength(1)
    at("click")
    expect(asked).toHaveBeenCalledTimes(1)
    expect((asked.mock.calls[0][0] as CustomEvent).detail.key).toBe("jane.json")
    expect(panel.hidden).toBe(false)
    items[0].click()
    expect(panel.hidden).toBe(true)
  })

  it("asks to be looked at rather than closing, when a mark on it is clicked", async () => {
    // Clicking the map used to shut it. Its marks now answer the pointer instead: a named moment is
    // an instant, so going to it moves the playhead, and anything else is a PLACE, so going to it
    // means asking whatever owns the 3D to turn the view — this element cannot turn one.
    const element = await mountWithMap(movingObserver())
    const asked: unknown[] = []
    element.addEventListener("lookat", event => asked.push((event as CustomEvent).detail))
    const canvas = element.shadowRoot!.getElementById("observer-map-canvas") as HTMLCanvasElement
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: canvas.width, height: canvas.height }) as DOMRect

    canvas.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: -50, clientY: -50 }))
    expect(asked).toHaveLength(0) // nothing there
    expect(mapParts(element).panel.hidden).toBe(false) // and it did NOT close
  })

  it("opens and closes on the button, and says which it will do", async () => {
    const element = await mount()
    element.sightingData = stationaryObserver() as never
    const { button, panel } = mapParts(element)

    button.click()
    expect(panel.hidden).toBe(false)
    expect(button.getAttribute("aria-pressed")).toBe("true")
    expect(button.title).toBe("Hide where the witness was")

    button.click()
    expect(panel.hidden).toBe(true)
    expect(button.title).toBe("Show where the witness was")
  })

  it("closes itself when the recording it was showing is replaced by one with no place", async () => {
    // A page playing several recordings in turn does exactly this. Leaving the panel up would show
    // the previous observer's ground under the new one's recording.
    const element = await mountWithMap(movingObserver())
    expect(mapParts(element).panel.hidden).toBe(false)

    element.sightingData = { version: 5, timeline: { keyframes: [] } } as never
    expect(mapParts(element).panel.hidden).toBe(true)
    expect(mapParts(element).button.hidden).toBe(true)
  })

  it("applies the page's default again for each recording that arrives", async () => {
    // A carousel swaps recordings under one stage. The map opening is about the recording being
    // loaded, not the one it replaced.
    const element = await mountWithMap({ version: 5, timeline: { keyframes: [] } })
    expect(mapParts(element).panel.hidden).toBe(true) // nowhere to point it

    element.sightingData = movingObserver() as never
    expect(mapParts(element).panel.hidden).toBe(false)
  })
})

describe("the account's named moments", () => {
  function withMilestones(): object {
    return {
      version: 5 as const,
      timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 1000, shapes: [] }] },
      milestones: [{ t: 0, label: "A", note: "He hears a roar" }, { t: 500, label: "B", note: "The sound stops" }]
    }
  }

  function parts(element: UfoElement) {
    const shadow = element.shadowRoot!
    return {
      button: shadow.getElementById("milestones") as HTMLButtonElement,
      marks: shadow.getElementById("milestone-marks")!,
      caption: shadow.getElementById("milestone-caption")!
    }
  }

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("cuts the bar into segments where the moments begin, and leaves it whole without them", async () => {
    // A moment at the very start cuts nothing: the bar would begin with a gap.
    const element = await mount()
    element.sightingData = withMilestones() as never
    const segments = () => element.shadowRoot!.querySelectorAll(".seek-segment").length
    expect(segments()).toBe(2)
    parts(element).button.click() // moments off
    expect(segments()).toBe(1)
  })

  it("lets the words of a moment be selected while inspecting only", async () => {
    const element = await mount()
    element.ambientSound = () => true
    element.sightingData = withMilestones() as never
    const inside = element as unknown as { inspection?: { isActive: boolean }, updateCaptionSelectable: () => void, inspectionEnded: () => void }
    const selectable = () => element.shadowRoot!.querySelector(".stage")!.classList.contains("caption-selectable")
    element.play()
    element.pause()
    expect(parts(element).caption.textContent).toBe("A — He hears a roar")
    expect(selectable()).toBe(false)
    inside.inspection = { isActive: true }
    inside.updateCaptionSelectable()
    expect(selectable()).toBe(true)
    inside.inspection = undefined
    inside.inspectionEnded()
    expect(selectable()).toBe(false)
  })

  it("ends the timeline with the fullscreen button, and puts the moments' toggle before it", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    const right = [...element.shadowRoot!.getElementById("controls-right")!.children].map(child => child.id)
    expect(right[right.length - 1]).toBe("fullscreen")
    expect(right).toContain("milestones")
  })

  it("toggles fullscreen on F from anywhere in the player, but not while typing", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    let toggles = 0
    ;(element as unknown as { toggleFullscreen: () => void }).toggleFullscreen = () => { toggles++ }
    const seek = element.shadowRoot!.getElementById("seek")!
    seek.dispatchEvent(new KeyboardEvent("keydown", { key: "f", bubbles: true, composed: true }))
    expect(toggles).toBe(1) // a slider is not a text field: it keeps no letters
    const field = document.createElement("input")
    element.shadowRoot!.appendChild(field)
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "F", bubbles: true, composed: true }))
    expect(toggles).toBe(1)
    seek.dispatchEvent(new KeyboardEvent("keydown", { key: "f", ctrlKey: true, bubbles: true, composed: true }))
    expect(toggles).toBe(1)
  })

  it("keeps playback shortcuts in the focused player and lets buttons handle Space", async () => {
    const element = await mount()
    const other = await mount()
    element.ambientSound = () => true
    element.sightingData = withMilestones() as never
    other.sightingData = withMilestones() as never
    const canvas = element.canvasElement
    const press = (target: Element, key: string, options: KeyboardEventInit = {}) =>
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, composed: true, cancelable: true, ...options }))
    canvas.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
    expect(element.shadowRoot!.activeElement).toBe(canvas)
    expect(press(canvas, " ")).toBe(false)
    expect(element.playbackState).toBe("playing")
    expect(other.playbackState).toBe("stopped")
    const mute = element.shadowRoot!.getElementById("mute")!
    expect(press(mute, " ")).toBe(true)
    press(canvas, "k", { repeat: true })
    press(canvas, "k", { isComposing: true })
    press(canvas, "k", { metaKey: true })
    press(document.body, "k")
    expect(element.playbackState).toBe("playing")
    press(mute, "K")
    expect(element.playbackState).toBe("paused")
    const muted = element.muted
    press(canvas, "m")
    expect(element.muted).toBe(!muted)
    press(element.shadowRoot!.getElementById("seek")!, " ")
    expect(element.playbackState).toBe("playing")
    element.pause()
  })

  it("follows a finger dragged along the bar, which the zero-wide thumb cannot be grabbed by", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    const seek = element.shadowRoot!.getElementById("seek")!
    // jsdom lays nothing out: the bar is given the box a phone would.
    seek.getBoundingClientRect = () => ({ left: 0, top: 0, right: 200, bottom: 20, width: 200, height: 20, x: 0, y: 0, toJSON: () => ({}) })
    const touch = (type: string, clientX: number) =>
      seek.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX }), { pointerType: "touch", pointerId: 3 }))
    touch("pointerdown", 20)
    touch("pointermove", 100)
    expect(element.currentTime).toBe(500)
    touch("pointermove", 180)
    expect(element.currentTime).toBe(900)
    touch("pointerup", 180)
    touch("pointermove", 20) // no longer held: the bar is left alone
    expect(element.currentTime).toBe(900)
  })

  it("holds playback while the bar is held, and goes on from where it is let go", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    const seek = element.shadowRoot!.getElementById("seek")!
    element.togglePlayPause()
    expect(element.playbackState).toBe("playing")
    seek.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
    expect(element.playbackState).toBe("paused") // the playhead is not to fight the finger
    document.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }))
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(element.playbackState).toBe("playing")
  })

  it("leaves a paused recording paused when the bar is let go", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    const seek = element.shadowRoot!.getElementById("seek")!
    seek.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }))
    document.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }))
    await new Promise(resolve => setTimeout(resolve, 10))
    expect(element.playbackState).not.toBe("playing")
  })

  it("stops playing when the page is hidden, and stays stopped when it is back", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    element.togglePlayPause()
    expect(element.playbackState).toBe("playing")
    const visibility = Object.getOwnPropertyDescriptor(Document.prototype, "visibilityState")
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" })
    try {
      document.dispatchEvent(new Event("visibilitychange"))
      expect(element.playbackState).toBe("paused")
    } finally {
      if (visibility) Object.defineProperty(document, "visibilityState", visibility)
      else delete (document as unknown as Record<string, unknown>).visibilityState
    }
    document.dispatchEvent(new Event("visibilitychange"))
    expect(element.playbackState).toBe("paused") // the reader starts it again
  })

  it("puts the picture opacity slider after the pictures button, as the volume's follows the sound's", async () => {
    const element = await mount()
    const ids = [...element.shadowRoot!.getElementById("controls-right")!.children].map(child => child.id)
    expect(ids.indexOf("reference-opacity")).toBe(ids.indexOf("references") + 1)
  })

  describe("with several pictures", () => {
    const picture = (id: string, opacity: number) => ({
      id, kind: "view", src: `${id}.jpg`, title: { en: `Picture ${id}` }, opacity, registration: { headingDeg: 0, pitchDeg: 0, fovDeg: 30 }
    })
    const withPictures = (...pictures: ReturnType<typeof picture>[]) => ({ version: 5, timeline: { keyframes: [] }, references: pictures })

    it("keeps the single button for one picture, and opens a list of them for several", async () => {
      const element = await mount()
      const shadow = element.shadowRoot!
      element.sightingData = withPictures(picture("a", 0.5)) as never
      shadow.getElementById("references")!.click()
      expect(shadow.getElementById("references-menu")!.hidden).toBe(true)
      expect(element.referencesShown).toBe(false)

      element.sightingData = withPictures(picture("a", 0.5), picture("b", 0.3)) as never
      shadow.getElementById("references")!.click()
      expect(shadow.getElementById("references-menu")!.hidden).toBe(false)
      expect(shadow.querySelectorAll("#references-menu .reference-row")).toHaveLength(2)
      expect(shadow.getElementById("reference-opacity")!.hidden).toBe(true)
    })

    it("tells each picture's own view when one is hidden or faded", async () => {
      const element = await mount()
      const shadow = element.shadowRoot!
      element.sightingData = withPictures(picture("a", 0.5), picture("b", 0.3)) as never
      const seen: { views: Record<string, { shown: boolean, opacity: number }> }[] = []
      element.addEventListener("referenceview", event => seen.push((event as CustomEvent).detail))
      shadow.getElementById("references")!.click()
      const [boxA] = shadow.querySelectorAll<HTMLInputElement>("#references-menu .reference-row input[type=checkbox]")
      boxA.checked = false
      boxA.dispatchEvent(new Event("change"))
      const sliders = shadow.querySelectorAll<HTMLInputElement>("#references-menu input[type=range]")
      sliders[1].value = "0.8"
      sliders[1].dispatchEvent(new Event("input"))
      const last = seen[seen.length - 1]!
      expect(last.views).toEqual({ a: { shown: false, opacity: 0.5 }, b: { shown: true, opacity: 0.8 } })
      shadow.getElementById("references")!.click()
      expect(shadow.getElementById("references-menu")!.hidden).toBe(true)
    })
  })

  it("offers a picker of the account's moments after the time, and going to one is choosing it", async () => {
    const element = await mount()
    const shadow = element.shadowRoot!
    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [] }, { t: 1000, shapes: [] }] } } as never
    expect(shadow.getElementById("moments")!.hidden).toBe(true) // nothing to choose from

    element.sightingData = withMilestones() as never
    const box = shadow.getElementById("moments")!
    expect(box.hidden).toBe(false)
    const items = [...shadow.querySelectorAll<HTMLButtonElement>("#moments-menu button")]
    expect(items.map(item => item.textContent)).toEqual(["A — He hears a roar", "B — The sound stops"])

    ;(shadow.getElementById("moments-button") as HTMLButtonElement).click()
    expect(shadow.getElementById("moments-menu")!.hidden).toBe(false)
    items[1]!.click()
    expect(element.currentTime).toBe(500)
    expect(shadow.getElementById("moments-menu")!.hidden).toBe(true)
    expect(shadow.getElementById("moments-current")!.textContent).toBe("B")
  })

  it("takes the picker away with the moments themselves", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    const shadow = element.shadowRoot!
    ;(shadow.getElementById("milestones") as HTMLButtonElement).click()
    expect(shadow.getElementById("moments")!.hidden).toBe(true)
  })

  it("shows the sound button as a muted speaker that cannot be pressed, with no volume, when the recording has no sound track", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    const mute = element.shadowRoot!.getElementById("mute") as HTMLButtonElement
    const volume = element.shadowRoot!.getElementById("volume") as HTMLInputElement
    expect(mute.disabled).toBe(true)
    expect(volume.hidden).toBe(true)
    expect(mute.title).toBe("No sound recorded")
    mute.click()
    expect(element.muted).toBe(false) // a button that does nothing, and says so
    element.sightingData = { ...withMilestones(), soundTrack: { keyframes: [{ t: 0, sound: { kind: "hum", volume: 0.8, pitchHz: 200 } }] } } as never
    expect(mute.disabled).toBe(false)
    expect(volume.hidden).toBe(false)
  })

  it("enables the sound button for what the scene plays around the recording: the van it rode in", async () => {
    const element = await mount()
    element.ambientSound = sighting => ObserverRide.of(sighting) !== undefined
    element.sightingData = { ...withMilestones(), decor: [{ id: "van", kind: "vehicle", eastM: 0, northM: 0, observerSide: "front-left", engine: { kind: "van" } }] } as never
    const mute = element.shadowRoot!.getElementById("mute") as HTMLButtonElement
    expect(mute.disabled).toBe(false)
    element.sightingData = withMilestones() as never
    expect(mute.disabled).toBe(true)
  })

  it("mutes and unmutes from the button beside play, and says so", async () => {
    const element = await mount()
    element.sightingData = { ...withMilestones(), soundTrack: { keyframes: [{ t: 0, sound: { kind: "hum", volume: 0.8, pitchHz: 200 } }] } } as never
    const mute = element.shadowRoot!.getElementById("mute") as HTMLButtonElement
    const events: boolean[] = []
    element.addEventListener("mutedchange", event => events.push((event as CustomEvent<{ muted: boolean }>).detail.muted))
    mute.click()
    expect(element.muted).toBe(true)
    expect(mute.getAttribute("aria-pressed")).toBe("true")
    mute.click()
    expect(element.muted).toBe(false)
    expect(events).toEqual([true, false])
  })

  it("stacks the caption on the controls instead of guessing their height", async () => {
    // It used to sit a fixed 2.6em from the bottom edge, which is a guess at how tall the toolbar
    // is — and Socorro's (E), long enough to wrap to two lines, then lost its second line under it.
    // jsdom lays nothing out, so what is guarded here is the structure that makes the layout right:
    // one bottom-anchored box, caption first, controls second.
    const element = await mount()
    const stack = element.shadowRoot!.getElementById("bottom-stack")!
    const order = [...stack.children].map(child => child.id)
    expect(order).toEqual(["milestone-caption", "toolbar"])
  })

  it("gives the caption the toolbar's space when U hides the controls under the pointer", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never
    const { caption } = parts(element)
    const canvas = element.shadowRoot!.getElementById("canvas")!
    canvas.focus()
    canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "u", bubbles: true, composed: true }))
    expect(caption.hidden).toBe(false)
    expect(caption.nextElementSibling?.matches(".stage.controls-hidden .toolbar")).toBe(true)
    // jsdom has no layout. Visibility alone leaves a full-height bar below the caption.
    expect(ufoCss).toMatch(/\.stage\.controls-hidden \.toolbar\s*\{[^}]*height:\s*0;/)
  })

  it("offers no button to a recording that names no moment", async () => {
    const element = await mount()
    element.sightingData = { version: 5, timeline: { keyframes: [{ t: 0, shapes: [] }] } } as never
    expect(parts(element).button.hidden).toBe(true)
  })

  it("is on by default wherever there are moments to show", async () => {
    // Unlike the map: these are the recording's own words about itself, so they belong wherever
    // they exist rather than waiting for a page to ask.
    const element = await mount()
    element.sightingData = withMilestones() as never
    const { button, marks, caption } = parts(element)
    expect(button.hidden).toBe(false)
    expect(marks.hidden).toBe(false)
    expect(caption.hidden).toBe(false)
    expect(button.title).toBe("Hide the account's moments")
  })

  it("takes them off on the button, marks and caption together", async () => {
    // Three views of the same few facts — the ticks on the bar, the sentence over the controls and
    // the lettered points on the map. Hiding one and leaving another would be showing half a thing.
    const element = await mount()
    element.sightingData = withMilestones() as never
    const { button, marks, caption } = parts(element)

    button.click()
    expect(marks.hidden).toBe(true)
    expect(caption.hidden).toBe(true)
    expect(button.getAttribute("aria-pressed")).toBe("false")
    expect(button.title).toBe("Show the account's moments")

    button.click()
    expect(marks.hidden).toBe(false)
    expect(caption.hidden).toBe(false)
  })

  it("lets a page take them off, and put them back", async () => {
    const element = await mount()
    element.sightingData = withMilestones() as never

    element.setAttribute("hide-milestones", "")
    expect(parts(element).marks.hidden).toBe(true)
    expect(parts(element).caption.hidden).toBe(true)
    // Still offered: a page hiding them by default is not a page forbidding them.
    expect(parts(element).button.hidden).toBe(false)

    element.removeAttribute("hide-milestones")
    expect(parts(element).marks.hidden).toBe(false)
  })
})

describe("the title laid over the picture", () => {
  const css = ufoCss

  it("never takes the pointer, whatever the rule that gives the controls theirs while the stage is hovered says: it lies over the observer's map", async () => {
    // The controls of the picture are given the pointer while the stage is hovered, with a rule more specific than the title's own: the title, which spans the
    // top of the picture, took the pointer from the map's corner, and the zoom buttons that show while the map is hovered went before the pointer reached them.
    const rule = /\.player-title \{[^}]*\}/.exec(css)![0]
    expect(rule).toMatch(/pointer-events:\s*none\s*!important/)
    expect(css).toMatch(/\.stage:not\(\.fullscreen-idle\)[^{]*:hover[^{]* \.auto-hide[^{]*\{[^}]*pointer-events:\s*auto/)
  })
})
