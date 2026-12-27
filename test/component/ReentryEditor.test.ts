import { afterEach, describe, expect, test } from "vitest"
import { ReentryEditor } from "../../src/modules/sky-events/reentries/ReentryEditor.js"
import type { ReentryJson } from "../../src/modules/sky-events/reentries/Reentry.js"
import { SaidTexts } from "../../src/engine/model/SaidText.js"
import type { Sighting } from "../../src/engine/model/Sighting.js"
import type { SkyEventsJson } from "../../src/engine/model/SkyEvents.js"

const chelyabinsk = (): ReentryJson => ({
  id: "chelyabinsk",
  track: [{ t: -2000, lat: 54.5, lng: 64, altitudeKm: 95 }, { t: 10000, lat: 54.9, lng: 61, altitudeKm: 30 }],
  fragments: [{ id: "main", absoluteMagnitude: -27.5, lightCurve: [{ t: -2000, absoluteMagnitude: -3 }, { t: 8000, absoluteMagnitude: -27.5 }] }]
})

describe("ReentryEditor", () => {
  const container = document.createElement("div")
  document.body.append(container)
  afterEach(() => container.replaceChildren())

  const build = async (skyEvents?: SkyEventsJson, at = 0, pointed?: { azimuthDeg: number, altitudeDeg: number }[]) => {
    const sighting = { skyEvents, magnification: 1, event: { place: [{ lat: 48, lng: 2 }] }, observerTrack: { getInterpolatedPoseAt: () => ({ headingDeg: 90 }) } } as unknown as Sighting
    let changes = 0
    const time = { now: at, seeks: [] as number[] }
    const editor = new ReentryEditor(container, {
      sighting: () => sighting, said: () => new SaidTexts(["en"]), writingLanguage: () => "en",
      currentTime: () => time.now, duration: () => 20000, seekTo: t => { time.seeks.push(t); time.now = t }, changed: () => changes++,
      ...(pointed ? { pointAt: (azimuthDeg: number, altitudeDeg: number) => pointed.push({ azimuthDeg, altitudeDeg }) } : {})
    }, "en")
    await editor.ready
    editor.sync()
    return { sighting, changes: () => changes, time }
  }
  const typed = (target: Element, value: string) => {
    ;(target as HTMLInputElement).value = value
    target.dispatchEvent(new Event("input", { bubbles: true }))
  }
  const lanes = () => [...container.querySelectorAll<HTMLElement>("#reentry-timeline .track-lane")]
  const adds = () => [...container.querySelectorAll<HTMLButtonElement>("#reentry-timeline .track-add")]
  /** A lane laid out 220 px wide from x = 0: over −3.2 s to 11.2 s for Chelyabinsk's −2 s to 10 s, a tenth more on either side. */
  const laidOut = (lane: HTMLElement) => {
    lane.getBoundingClientRect = () => ({ left: 0, width: 220, top: 0, height: 24, right: 220, bottom: 24, x: 0, y: 0, toJSON: () => undefined })
    lane.setPointerCapture = () => undefined
    return lane
  }
  const pointer = (lane: HTMLElement, type: string, x: number) => lane.dispatchEvent(new MouseEvent(type, { clientX: x, bubbles: true }) as PointerEvent)

  test("adds a fireball in front of the observer, from the playhead on", async () => {
    const { sighting, changes } = await build(undefined, 4000)
    container.querySelector<HTMLButtonElement>("#reentry-add")!.click()
    container.querySelector<HTMLElement>("#reentry-add-fireball")?.click()
    const reentries = sighting.skyEvents!.reentries!
    expect(reentries).toHaveLength(1)
    expect(reentries[0].id).toBe("fireball-1")
    expect(reentries[0].track.map(place => place.t)).toEqual([4000, 7000])
    // East of the observer, who faces east.
    expect(reentries[0].track[0].lng).toBeGreaterThan(2)
    expect(reentries[0].fragments[0].absoluteMagnitude).toBeLessThanOrEqual(-4)
    expect(changes()).toBeGreaterThan(0)
  })

  test("points the view at the re-entry shown, where it is at the playhead, or a second into its path", async () => {
    const pointed: { azimuthDeg: number, altitudeDeg: number }[] = []
    const { time } = await build({ reentries: [chelyabinsk()] }, 4000, pointed)
    const button = container.querySelector<HTMLButtonElement>("[title='Point at it']")!
    button.click()
    expect(time.seeks).toEqual([])
    // From Paris, Chelyabinsk is far east, and under the horizon.
    expect(pointed[0].azimuthDeg).toBeGreaterThan(45)
    expect(pointed[0].azimuthDeg).toBeLessThan(90)
    expect(pointed[0].altitudeDeg).toBeLessThan(0)
    time.now = 15000
    button.click()
    expect(time.seeks).toEqual([-1000])
    expect(pointed).toHaveLength(2)
  })

  test("has no button to point with when the editor cannot turn the view", async () => {
    await build({ reentries: [chelyabinsk()] })
    expect(container.querySelector("[title='Point at it']")).toBeNull()
  })

  test("lays the path and each piece out on a timeline of its own, in place of lists of instants", async () => {
    await build({ reentries: [chelyabinsk()] })
    expect(lanes()).toHaveLength(2)
    expect(container.querySelector("#reentry-place")).toBeNull()
    const [path, piece] = lanes()
    expect(path.querySelectorAll(".kf")).toHaveLength(2)
    expect(path.querySelector('.kf[data-selected="true"]')!.getAttribute("data-t")).toBe("-2000")
    expect(piece.querySelectorAll(".kf")).toHaveLength(2)
    expect(piece.querySelector(".span")).not.toBeNull()
  })

  test("writes an edit of the path as a new re-entry in a new list, so that the scene sees it", async () => {
    const reentry = chelyabinsk()
    const { sighting } = await build({ reentries: [reentry] })
    const before = sighting.skyEvents!.reentries!
    typed(container.querySelector('#reentry-place-parameters [data-key="altitudeKm"]')!, "96")
    const after = sighting.skyEvents!.reentries!
    expect(after).not.toBe(before)
    expect(after[0]).not.toBe(reentry)
    expect(after[0].track[0].altitudeKm).toBe(96)
    expect(reentry.track[0].altitudeKm).toBe(95)
  })

  test("the dust parameters belong to the selected fragment and editing preserves earlier recordings", async () => {
    const event = chelyabinsk()
    event.fragments[0].ablation = { massKg: 50 }
    const { sighting } = await build({ reentries: [event] })
    typed(container.querySelector('#reentry-fragment-parameters [data-key="ablation.massKg"]')!, "120")
    typed(container.querySelector('#reentry-fragment-parameters [data-key="ablation.sigma"]')!, "0.025")
    expect(sighting.skyEvents!.reentries![0].fragments[0].ablation).toEqual({ massKg: 120, sigma: 0.025 })
    expect(event.fragments[0].ablation).toEqual({ massKg: 50 })
  })

  test("the + of the path puts a point at the playhead, where the fireball is then, and shows it", async () => {
    const { sighting } = await build({ reentries: [chelyabinsk()] }, 4000)
    adds()[0].click()
    const track = sighting.skyEvents!.reentries![0].track
    expect(track.map(place => place.t)).toEqual([-2000, 4000, 10000])
    expect(track[1].altitudeKm).toBeCloseTo(62.5, 1)
    expect((container.querySelector('#reentry-place-parameters [data-key="t"]') as HTMLInputElement).value).toBe("4")
  })

  test("the + of a piece puts a point of its light curve at the playhead, as bright as it is then", async () => {
    const { sighting } = await build({ reentries: [chelyabinsk()] }, 4000)
    adds()[1].click()
    const curve = sighting.skyEvents!.reentries![0].fragments[0].lightCurve!
    expect(curve.map(point => point.t)).toEqual([-2000, 4000, 8000])
    // Six tenths of the way from −3 to −27.5.
    expect(curve[1].absoluteMagnitude).toBeCloseTo(-17.7, 5)
  })

  test("a diamond pressed shows its point and takes the playhead there; dragged, it moves in time", async () => {
    const { sighting, time } = await build({ reentries: [chelyabinsk()] })
    const path = laidOut(lanes()[0])
    // The second point, at 10 s, is 13.2 s from the lane's start, of 14.4: 201.7 px.
    pointer(path, "pointerdown", 202)
    expect(time.seeks.at(-1)).toBe(10000)
    expect((container.querySelector('#reentry-place-parameters [data-key="altitudeKm"]') as HTMLInputElement).value).toBe("30")
    // 156 px is 7.01 s, put at the tenth of a second.
    pointer(path, "pointermove", 156)
    pointer(path, "pointerup", 156)
    expect(sighting.skyEvents!.reentries![0].track.map(place => place.t)).toEqual([-2000, 7000])
    // Nothing is there before the recording's start: the playhead stays at it.
    const again = laidOut(lanes()[0])
    pointer(again, "pointerdown", 0)
    pointer(again, "pointerup", 0)
    expect(time.seeks.at(-1)).toBe(0)
  })

  test("shows under the timeline the details of its row picked alone, and marks that row", async () => {
    await build({ reentries: [chelyabinsk()] })
    const shown = (id: string) => !container.querySelector<HTMLElement>(`#${id}`)!.hidden
    const rows = () => [...container.querySelectorAll<HTMLElement>("#reentry-timeline .track-row")].map(row => row.dataset.active)
    expect(shown("reentry-path")).toBe(true)
    expect(shown("reentry-fragments")).toBe(false)
    expect(rows()).toEqual(["true", "false"])
    // A press on the piece's row, away from its diamonds: 140 px is about 6 s.
    const piece = laidOut(lanes()[1])
    pointer(piece, "pointerdown", 140)
    pointer(piece, "pointerup", 140)
    expect(shown("reentry-path")).toBe(false)
    expect(shown("reentry-fragments")).toBe(true)
    expect(container.querySelector("#reentry-fragment-legend")!.textContent).toBe("Piece main")
    expect(rows()).toEqual(["false", "true"])
    // Its name picks it too, and the path's picks the path again.
    container.querySelector<HTMLButtonElement>("#reentry-timeline .track-name")!.click()
    expect(shown("reentry-path")).toBe(true)
    expect(rows()).toEqual(["true", "false"])
  })

  test("edits a piece's brightness and its light curve, keeping one piece at least", async () => {
    const { sighting } = await build({ reentries: [chelyabinsk()] })
    typed(container.querySelector('#reentry-fragment-parameters [data-key="absoluteMagnitude"]')!, "-27")
    expect(sighting.skyEvents!.reentries![0].fragments[0].absoluteMagnitude).toBe(-27)
    typed(container.querySelector('#reentry-fragment-parameters [data-key="trainRadiusM"]')!, "24")
    typed(container.querySelector('#reentry-fragment-parameters [data-key="trainLightRatio"]')!, "15")
    expect(sighting.skyEvents!.reentries![0].fragments[0]).toMatchObject({ trainRadiusM: 24, trainLightRatio: 0.15 })
    expect(container.querySelector<HTMLButtonElement>("#reentry-fragment-delete")!.disabled).toBe(true)
    typed(container.querySelector('#reentry-curve-parameters [data-key="absoluteMagnitude"]')!, "-4")
    expect(sighting.skyEvents!.reentries![0].fragments[0].lightCurve![0].absoluteMagnitude).toBe(-4)
    container.querySelector<HTMLButtonElement>("#reentry-fragment-add")!.click()
    expect(sighting.skyEvents!.reentries![0].fragments).toHaveLength(2)
    expect(sighting.skyEvents!.reentries![0].fragments[1].lagS).toBe(1)
    expect(lanes()).toHaveLength(3)
  })

  test("taking out the last points of a light curve leaves the piece without one", async () => {
    const { sighting } = await build({ reentries: [chelyabinsk()] })
    container.querySelector<HTMLButtonElement>("#reentry-curve-delete")!.click()
    container.querySelector<HTMLButtonElement>("#reentry-curve-delete")!.click()
    expect(sighting.skyEvents!.reentries![0].fragments[0].lightCurve).toBeUndefined()
    expect(container.querySelector<HTMLElement>("#reentry-curve-empty")!.hidden).toBe(false)
  })

  test("deleting the last re-entry leaves no event of the sky behind", async () => {
    const { sighting } = await build({ reentries: [chelyabinsk()] })
    container.querySelector<HTMLButtonElement>("#reentry-delete")!.click()
    expect(sighting.skyEvents).toBeUndefined()
  })

  test("offers every type of re-entry the registry has, each new one as its type usually is", async () => {
    const { sighting } = await build(undefined, 1000)
    container.querySelector<HTMLButtonElement>("#reentry-add")!.click()
    const offered = [...container.querySelectorAll<HTMLElement>("[id^='reentry-add-']")].map(item => item.id).filter(id => id !== "reentry-add-kind")
    expect(offered).toEqual(expect.arrayContaining(["reentry-add-meteor", "reentry-add-fireball", "reentry-add-satellite", "reentry-add-rocket-stage", "reentry-add-capsule"]))
    container.querySelector<HTMLElement>("#reentry-add-rocket-stage")!.click()
    const stage = sighting.skyEvents!.reentries![0]
    expect(stage.id).toBe("rocket-stage-1")
    expect(stage.type).toBe("rocket-stage")
    // 7.5 km/s for a minute, in a train of pieces.
    expect(stage.track.map(place => place.t)).toEqual([1000, 61000])
    expect(stage.fragments.length).toBeGreaterThan(1)
    container.querySelector<HTMLButtonElement>("#reentry-add")!.click()
    container.querySelector<HTMLElement>("#reentry-add-meteor")!.click()
    const meteor = sighting.skyEvents!.reentries![1]
    expect(meteor.type).toBe("meteor")
    expect(meteor.track[1].t - meteor.track[0].t).toBeLessThanOrEqual(2000)
  })

  test("names an object of the catalogue only for what may have been put in orbit", async () => {
    const { sighting } = await build({ reentries: [{ ...chelyabinsk(), type: "fireball" }] })
    const objectShown = () => !container.querySelector('#reentry-parameters [data-key="object.name"]')!.closest("[hidden]")
    expect(objectShown()).toBe(false)
    const type = container.querySelector<HTMLSelectElement>('#reentry-parameters [data-key="type"]')!
    expect([...type.options].map(option => option.value)).toEqual(expect.arrayContaining(["", "meteor", "fireball", "satellite", "rocket-stage", "capsule"]))
    type.value = "satellite"
    type.dispatchEvent(new Event("input", { bubbles: true }))
    expect(sighting.skyEvents!.reentries![0].type).toBe("satellite")
    expect(objectShown()).toBe(true)
  })

  test("works its path out from where the witness saw it, once all of it is said", async () => {
    const { sighting } = await build({ reentries: [{ ...chelyabinsk(), type: "meteor" }] })
    const field = (key: string) => container.querySelector(`#reentry-parameters [data-key="seen.${key}"]`)!
    typed(field("fromAzimuthDeg"), "90")
    typed(field("fromAltitudeDeg"), "30")
    typed(field("toAzimuthDeg"), "120")
    typed(field("toAltitudeDeg"), "20")
    // Not all said yet: the path is the one it had.
    expect(sighting.skyEvents!.reentries![0].track[0].lat).toBe(54.5)
    typed(field("durationS"), "2")
    const reentry = sighting.skyEvents!.reentries![0]
    expect(reentry.seen).toEqual({ fromAzimuthDeg: 90, fromAltitudeDeg: 30, toAzimuthDeg: 120, toAltitudeDeg: 20, durationS: 2 })
    expect(reentry.track.map(place => place.t)).toEqual([-2000, 0])
    // East of the witness, at 48° N 2° E.
    expect(reentry.track[0].lng).toBeGreaterThan(2)
    expect(Math.abs(reentry.track[0].lat - 48)).toBeLessThan(1)
  })
})
