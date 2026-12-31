import { describe, expect, it, afterEach, beforeAll, vi } from "vitest"

import { register } from "../../src/component/CaseEditorElement.js"
// Defined by the case editor only when an interview is shown, fetched then: loaded here first, as the editor's own chunk would be in a build.
import "../../src/component/InterviewEditorElement.js"
import type { CaseEditorElement } from "../../src/component/CaseEditorElement.js"
import { EDIT_EVENT, IN_PLACE_ATTRIBUTE, MODE_CHANGE_EVENT } from "../../src/component/ReadEditEvents.js"
import { OpenFiles } from "../../src/engine/net/OpenFiles.js"
import { NARRATIVE_READINGS_EVENT, NARRATIVE_TITLE_EVENT } from "../../src/engine/narrative/NarrativeProvider.js"
import { register as registerUfoAtHome, type UfoAtHomeElement } from "../../src/component/UfoAtHomeElement.js"
import { SightingFetch } from "../../src/engine/net/SightingFetch.js"
import { Provenance } from "../../src/engine/persistence/Provenance.js"
import { QuestionnaireTemplates, type QuestionnaireTemplate } from "../../src/engine/questionnaire/QuestionnaireTemplate.js"
import { LocalCaseTemplate } from "../../src/engine/questionnaire/CaseTemplate.js"
import { ModuleConsent } from "../../src/modules/ModuleConsent.js"
import sightingForm from "../fixtures/questionnaires/sighting-form.json"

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
  // The nested <rr0-scene> lazily fetches the star catalog on connect — stub a tiny valid
  // response so that fire-and-forget fetch resolves instead of rejecting (jsdom's fetch can't
  // resolve a relative URL against a real page origin anyway). Plain assignment, not
  // vi.stubGlobal: the "export button" describe block below calls vi.unstubAllGlobals() in its
  // own afterEach to clean up its own Blob/URL stubs, which would otherwise also wipe these two
  // needed by every other describe block's mount().
  globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  // jsdom has no ResizeObserver — SceneElement.connectedCallback() (also nested now) uses one to
  // track its canvas size.
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver
})


const account = { version: 5, id: "x-1", observer: { id: "x", title: "Witness" }, timeline: { keyframes: [] } }
const reading = { version: 5, id: "x-1-interpretation-1", tags: ["interpretation"], timeline: { keyframes: [] }, interpretation: { title: { en: "A model" }, bodies: [] } }
const caseJson = () => ({
  id: "X",
  events: [
    { type: "event", eventType: "sighting", title: "An account", url: "account.json" },
    { type: "event", eventType: "sighting", interpretationOf: "x-1", time: "2013-04", title: { en: "A model" }, url: "reading.json" }
  ]
})
const files: Record<string, unknown> = {}
const wait = (ms = 30) => new Promise(resolve => setTimeout(resolve, ms))
/** Waits for `check` to hold, up to `ms`: a chunk loaded on demand comes in its own time on a busy runner, never in a set one. */
const until = async (check: () => boolean, ms = 10000): Promise<void> => {
  for (const end = Date.now() + ms; !check() && Date.now() < end;) await wait(10)
}

const open = async (track?: string, own?: Record<string, unknown>, readingJson: unknown = reading, accountJson: unknown = account): Promise<CaseEditorElement> => {
  files["https://example.org/d/case.json"] = { ...caseJson(), ...own }
  files["https://example.org/d/account.json"] = accountJson
  files["https://example.org/d/reading.json"] = readingJson
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
    ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0))
  })))
  const element = document.createElement("rr0-case-editor") as CaseEditorElement
  if (track) element.setAttribute("track", track)
  document.body.appendChild(element)
  element.setAttribute("src", "https://example.org/d/case.json")
  await wait()
  return element
}

const parts = (element: CaseEditorElement) => {
  const root = element.shadowRoot!
  const get = <T extends HTMLElement>(id: string) => root.getElementById(id) as T
  return {
    row: get("case-panel"), select: get<HTMLSelectElement>("track"),
    add: get<HTMLButtonElement>("add"), remove: get<HTMLButtonElement>("delete"), exportButton: get<HTMLButtonElement>("export"),
    form: get<HTMLFormElement>("form"), field: (id: string) => get<HTMLInputElement>(id), error: get("dialog-error")
  }
}

const submit = async (element: CaseEditorElement) => {
  parts(element).form.dispatchEvent(new Event("submit", { cancelable: true }))
  await wait()
}

describe("CaseEditorElement", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  })

  it("lists the case's recordings, accounts and readings, and opens on the first account", async () => {
    const element = await open()
    const { row, select } = parts(element)
    expect(row.hidden).toBe(false)
    expect([...select.options]).toHaveLength(2)
    expect(element.sightingData.id).toBe("x-1")
  })

  it("opens an account whose reading says on what its interpretation rests as a whole, the interpretation then being under `value`", async () => {
    const body = { id: "b", track: [] }
    const wrapped = { ...reading, interpretation: { value: { title: { en: "A model" }, bodies: [body] }, basis: "assumed", rationale: { en: "a paper's" } } }
    const element = await open(undefined, undefined, wrapped)
    await until(() => element.sightingData.id === "x-1")
    expect(element.sightingData.id).toBe("x-1")
    expect(parts(element).error.hidden).toBe(true)
    expect(element.sightingEditor.readings.map(candidate => candidate.interpretation.bodies)).toEqual([[body]])
  })

  it("creates a witness reading from the phenomenon panel and opens its bodies", async () => {
    const element = await open()
    const editor = element.sightingEditor
    const root = editor.shadowRoot!
    const select = root.getElementById("reconstruction") as HTMLSelectElement
    expect(root.getElementById("reconstruction-row")!.hidden).toBe(false)
    expect([...select.options].map(option => option.value)).toEqual(["1"])
    expect(select.selectedIndex).toBe(-1)
    expect(select.options[0].text).toBe("A model")
    expect(root.querySelector("#group-shape .subgroup-tab, #account-view, #shape-tabs")).toBeNull()
    const add = root.getElementById("add-reconstruction")!
    expect(select.nextElementSibling).toBe(add)
    await until(() => !!add.getAttribute("aria-label"))
    expect(add.getAttribute("aria-label")).toBe("Add a witness interpretation")
    add.click()
    await until(() => editor.reading && !root.getElementById("shape-bodies")!.hidden)
    expect(editor.reading).toBe(true)
    expect(root.getElementById("reconstruction-row")!.hidden).toBe(true)
    expect(root.getElementById("phenomenon-intro")!.textContent).toContain("what the witness said")
    expect(root.getElementById("label-section-bodies")!.textContent).toBe("Bodies")
    expect(root.getElementById("shape-bodies")!.hidden).toBe(false)
    expect(element.sightingData.tags).toContain("interpretation")
    expect(parts(element).select.options).toHaveLength(3)
    await until(() => !!root.getElementById("body-add"))
    expect(root.getElementById("body-add")).toBeTruthy()
    await wait()
  })

  it("navigates only between the current account and its own readings", async () => {
    const own = caseJson()
    own.events.push({ type: "event", eventType: "sighting", interpretationOf: "another", title: "Other", url: "other.json" } as never)
    const element = await open(undefined, own)
    const root = element.sightingEditor.shadowRoot!
    const select = root.getElementById("reconstruction") as HTMLSelectElement
    expect([...select.options].map(option => option.value)).toEqual(["1"])
    const back = root.getElementById("back-to-account")!
    const compare = root.getElementById("account-compare") as HTMLInputElement
    const row = root.getElementById("account-compare-row")!
    expect(row.hidden).toBe(true)
    await until(() => !!root.getElementById("phenomenon-intro")!.textContent)
    expect(root.getElementById("phenomenon-intro")!.textContent).toContain("2D")
    for (const value of ["1", ""]) {
      if (value) {
        select.value = value
        select.dispatchEvent(new Event("change"))
      } else {
        expect(back.getAttribute("href")).toBe("#account")
        const checked = compare.checked
        back.click()
        expect(compare.checked).toBe(checked)
      }
      await until(() => row.hidden === !value)
      expect(row.hidden).toBe(!value)
      expect(element.sightingData.id).toBe(value === "1" ? reading.id : account.id)
      expect(element.sightingEditor.reading).toBe(value === "1")
      expect(parts(element).select.options).toHaveLength(3)
      if (value === "1") await until(() => !!root.getElementById("body-add"))
    }
    await wait()
  })

  it("hides and restores the reading with the eye without losing its edited title", async () => {
    const element = await open("reading.json")
    const root = element.shadowRoot!
    const title = root.getElementById("crumb-title")!
    title.textContent = "Edited reading"
    title.dispatchEvent(new Event("input"))
    expect(root.getElementById("back-to-case")).toBeNull()
    const eye = root.getElementById("render-button")!
    expect(eye.querySelector("svg")).toBeTruthy()
    expect(eye.getAttribute("aria-pressed")).toBe("true")
    eye.click()
    expect(eye.getAttribute("aria-pressed")).toBe("false")
    expect(root.getElementById("case-overview")!.hidden).toBe(false)
    expect(root.getElementById("event-item")!.hidden).toBe(true)
    expect(root.querySelector(".event-card[data-kind=reading] .event-open")!.textContent).toBe("Edited reading")
    eye.click()
    expect(eye.getAttribute("aria-pressed")).toBe("true")
    expect(root.getElementById("event-item")!.hidden).toBe(false)
    expect(title.textContent).toBe("Edited reading")
    root.getElementById("label-analysis-group")!.click()
    expect(eye.getAttribute("aria-pressed")).toBe("false")
    eye.click()
    expect(root.getElementById("group-analysis")!.hidden).toBe(true)
    expect(eye.getAttribute("aria-pressed")).toBe("true")
  })

  it("opens on the recording the track attribute names", async () => {
    const element = await open("reading.json")
    expect(element.sightingData.id).toBe("x-1-interpretation-1")
    expect(element.sightingEditor.reading).toBe(true)
    expect(element.sightingEditor.shadowRoot!.getElementById("reconstruction-row")!.hidden).toBe(true)
  })

  it("lists the reading each account carries before that account is opened, nothing changed", async () => {
    const account = (id: string) => ({ version: 5, id, timeline: { keyframes: [] }, witnessReading: { title: "What " + id + " saw", bodies: [] } })
    files["https://example.org/d/one.json"] = account("one")
    files["https://example.org/d/two.json"] = account("two")
    files["https://example.org/d/both.json"] = { id: "both", events: ["one", "two"].map(id => ({ type: "event", eventType: "sighting", time: "1965-07-01", url: id + ".json" })) }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })))
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(element)
    element.setAttribute("src", "https://example.org/d/both.json")
    await wait()
    const session = element.caseSession!
    await vi.waitFor(() => expect(session.tracks.filter(track => track.kind === "reading").map(track => track.event.title)).toEqual(["What one saw", "What two saw"]))
    const listed = element.shadowRoot!.getElementById("event-scroll")!.textContent
    expect(listed).toContain("What one saw")
    expect(listed).toContain("What two saw")
    expect(session.dirty).toBe(false)
    await element.openTrack("https://example.org/d/two.json")
    expect(session.dirty).toBe(false)
  })

  it("opens a recording that is not a case in a case made beside it, listing it under its own name, nothing changed", async () => {
    files["https://example.org/d/plain.json"] = { version: 5, id: "plain", timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })))
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(element)
    element.setAttribute("src", "https://example.org/d/plain.json")
    await wait()
    expect(parts(element).row.hidden).toBe(false)
    expect(element.sightingData.id).toBe("plain")
    const session = element.caseSession!
    expect(session.url).toBe("https://example.org/d/case.json")
    expect(session.tracks.map(track => track.url)).toEqual(["https://example.org/d/plain.json"])
    expect(session.dirty).toBe(false)
    // Its relative addresses mean what they meant: the recording stands where it stood.
    expect(element.sightingEditor.documentUrl).toBe("https://example.org/d/plain.json")
    // Saved, the recording goes with the case even unchanged.
    expect(session.files().map(file => file.path)).toEqual(["case.json", "plain.json"])
    // Shared by its own address while it is all the case holds.
    expect((element.shadowRoot!.getElementById("share-case") as HTMLButtonElement).disabled).toBe(false)
  })

  it("starts blank as a case with a blank observation in it, nothing to save", async () => {
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(element)
    await element.ready
    expect(parts(element).row.hidden).toBe(false)
    const session = element.caseSession!
    expect(session.tracks).toHaveLength(1)
    expect(session.tracks[0].kind).toBe("observer")
    expect(session.dirty).toBe(false)
    expect((element.shadowRoot!.getElementById("save-case") as HTMLButtonElement).disabled).toBe(true)
  })

  /** Adds a reading of the account at `index`: a reading is a type of event of its own, which then asks what it reads. */
  const chooseAccount = (element: CaseEditorElement, index: string) => {
    const kind = element.shadowRoot!.getElementById("kind") as HTMLSelectElement
    kind.value = "reading"
    kind.dispatchEvent(new Event("change"))
    const of = element.shadowRoot!.getElementById("of") as HTMLSelectElement
    of.value = index
    of.dispatchEvent(new Event("change"))
  }

  it("makes a case around a recording opened alone, the edits made in it kept", async () => {
    files["https://example.org/d/plain.json"] = { version: 5, id: "1965-07-01-Plain", observer: { id: "Plain", title: "A witness" }, time: "1965-07-01T05:00", timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })))
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(element)
    element.setAttribute("src", "https://example.org/d/plain.json")
    await wait()
    expect(element.shadowRoot!.getElementById("make-case")).toBeNull()
    expect(parts(element).row.hidden).toBe(false)
    expect([...parts(element).select.options]).toHaveLength(1)
    // An edit, kept in the case.
    const description = element.sightingEditor.shadowRoot!.getElementById("description") as HTMLTextAreaElement
    description.value = "Edited, not saved"
    description.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
    await wait(700)
    expect(element.caseSession!.dirty).toBe(true)
    expect(element.sightingData.description).toBe("Edited, not saved")
    const written = element.caseSession!.files()
    expect(written.map(file => file.path)).toEqual(["case.json", "plain.json"])
    expect(JSON.parse(written[0].content).time).toBe("1965-07-01 05:00")
    expect(JSON.parse(written[1].content).description).toBe("Edited, not saved")
  })

  it("adds to a case made around a recording the questionnaire its case template asks its witness to fill in, held with them; none without a template", async () => {
    files["https://example.org/d/plain.json"] = { version: 5, id: "1965-07-01-Plain", observer: { id: "Plain", title: "A witness" }, time: "1965-07-01T05:00", timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })))
    const bare = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(bare)
    bare.setAttribute("src", "https://example.org/d/plain.json")
    await wait()
    await until(() => bare.caseSession !== undefined)
    await wait(200)
    expect(bare.caseSession!.interviews).toHaveLength(0)
    bare.remove()
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    QuestionnaireTemplates.add(sightingForm as QuestionnaireTemplate)
    element.caseStart = { id: "qt", title: "QT", questionnaires: ["sighting-form"] }
    element.setAttribute("src", "https://example.org/d/plain.json")
    document.body.appendChild(element)
    await wait()
    await until(() => element.caseSession?.interviews.length === 1)
    const interview = element.caseSession!.interviews[0]
    expect(interview).toMatchObject({ medium: "questionnaire", interviewOf: element.caseSession!.tracks[0].event.id, url: `${interview.id}.json` })
    const transcript = JSON.parse(element.caseSession!.transcriptText(interview)!)
    expect(transcript.questionnaire.id).toBe("sighting-form")
    expect(transcript.segments.every((segment: { speaker: string }) => segment.speaker === "interviewer")).toBe(true)
  })

  it("gives an event no field for its id: one is made from its title when the case gives none, and is written in the case's file only", async () => {
    const element = await open()
    const root = element.shadowRoot!
    expect(root.getElementById("recording-id")).toBeNull()
    const session = element.caseSession!
    expect(session.tracks[0].event.id).toBeUndefined()
    expect(session.proposedId(session.tracks[0])).not.toBe("")
  })

  it("adds a reading through the one + button: naming the account it interprets, with a title and an author", async () => {
    const element = await open()
    const { select, add, remove, field } = parts(element)
    add.click()
    chooseAccount(element, "0")
    field("title").value = "A hubcap"
    field("author").value = "Cousyn"
    await submit(element)
    expect([...select.options]).toHaveLength(3)
    expect(element.sightingData.id).toBe("x-1-interpretation-2")
    expect(element.sightingData.interpretation?.title).toBe("A hubcap")
    const event = element.caseSession!.json.events!.at(-1)!
    // The reading names the account by its event's id in the case, which the case now bears.
    expect(event.interpretationOf).toBe(element.caseSession!.tracks[0].event.id)
    expect(event.interpretationOf).toBe("x")
    remove.click()
    expect([...select.options]).toHaveLength(3)
    await submit(element)
    expect([...select.options]).toHaveLength(2)
    expect(element.sightingData.id).toBe("x-1")
  })

  it("adds the readings a draft gave beside the observation on show, staying on it, and says it did", async () => {
    const element = await open()
    const { select } = parts(element)
    const editor = element.shadowRoot!.querySelector("rr0-sighting-editor")! as unknown as { sightingData: Record<string, unknown> }
    editor.sightingData = { ...editor.sightingData, time: "2026-09-03T13:00" }
    const body = { id: "aircraft", model: { id: "amvlab-a320" }, track: [{ t: 0, azimuthDeg: 0, altitudeDeg: 20, distanceM: 16000 }] }
    const event = new CustomEvent(NARRATIVE_READINGS_EVENT, {
      detail: { readings: [{ title: "An airliner", by: "The investigator", time: "2026-09-20", interpretation: { bodies: [body] } }] },
      bubbles: true, composed: true, cancelable: true
    })
    ;(editor as unknown as HTMLElement).dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect([...select.options]).toHaveLength(3)
    expect(element.sightingData.id).toBe("x-1")
    const reading = element.caseSession!.tracks.at(-1)!
    expect(reading.event).toMatchObject({ interpretationOf: "x", time: "2026-09-20", title: "An airliner", by: [{ title: "The investigator" }] })
    expect(reading.recording!.interpretation).toEqual({ title: "An airliner", bodies: [body] })
    // In the observation's scene as it stands, drafted a moment before and not yet marked edited.
    expect(reading.recording!.time).toBe("2026-09-03T13:00")
  })

  it("titles an untitled observation with the title its draft gave, never over one it has, nor a frozen one", async () => {
    const handOver = (element: CaseEditorElement, title: string) => {
      const editor = element.shadowRoot!.querySelector("rr0-sighting-editor")! as unknown as HTMLElement
      const event = new CustomEvent(NARRATIVE_TITLE_EVENT, { detail: { title }, bubbles: true, composed: true, cancelable: true })
      editor.dispatchEvent(event)
      return event.defaultPrevented
    }
    const untitled = () => ({ ...caseJson(), events: [{ ...caseJson().events[0], title: undefined }, caseJson().events[1]] })

    const element = await open(undefined, untitled())
    expect(handOver(element, "  Vernoil-le-Fourrier (49), 7 April 2026 ")).toBe(true)
    expect(element.caseSession!.tracks[0].event.title).toBe("Vernoil-le-Fourrier (49), 7 April 2026")
    // A second draft does not retitle it: the title is the author's now, to keep or change.
    expect(handOver(element, "Somewhere else")).toBe(false)
    expect(element.caseSession!.tracks[0].event.title).toBe("Vernoil-le-Fourrier (49), 7 April 2026")
    element.remove()

    const titled = await open()
    expect(handOver(titled, "Vernoil-le-Fourrier (49), 7 April 2026")).toBe(false)
    expect(titled.caseSession!.tracks[0].event.title).toBe("An account")
    titled.remove()

    const frozen = untitled()
    ;(frozen.events[0] as Record<string, unknown>).sealed = true
    const sealed = await open(undefined, frozen)
    expect(handOver(sealed, "Vernoil-le-Fourrier (49), 7 April 2026")).toBe(false)
    expect(sealed.caseSession!.tracks[0].event.title).toBeUndefined()
  })

  it("asks an observation for its witness and its date, and a reading for what it reads, its title and its investigator, dated today", async () => {
    const element = await open()
    const root = element.shadowRoot!
    parts(element).add.click()
    expect((root.getElementById("row-observer") as HTMLElement).hidden).toBe(false)
    expect((root.getElementById("row-title") as HTMLElement).hidden).toBe(false)
    chooseAccount(element, "0")
    expect((root.getElementById("row-observer") as HTMLElement).hidden).toBe(true)
    expect((root.getElementById("row-title") as HTMLElement).hidden).toBe(false)
    expect((root.getElementById("row-author") as HTMLElement).hidden).toBe(false)
    expect(root.getElementById("label-author")!.textContent).toBe("Investigator")
    // A reading is made today: its date is not one to choose.
    const date = root.getElementById("date") as HTMLInputElement
    expect(date.disabled).toBe(true)
    expect(date.value).toBe(new Date().toISOString().slice(0, 10))
  })

  it("shows the case above the recording being edited, which stands inside a frame of its own", async () => {
    const element = await open()
    const root = element.shadowRoot!
    const panel = root.getElementById("case-panel")!
    const frame = root.getElementById("event-item")!
    expect(panel.hidden).toBe(false)
    // One container for the case, holding the case's own part and the recording's, which is a container of its own.
    const container = root.getElementById("case")!
    expect(container.classList.contains("in-case")).toBe(true)
    expect(container.contains(panel) && container.contains(frame)).toBe(true)
    // The event on show is inside the Events panel, in the frame every list puts its picked element in, under the picker.
    expect(frame.parentElement).toBe(root.getElementById("group-events"))
    expect(frame.parentElement!.contains(parts(element).select)).toBe(true)
    expect(frame.contains(parts(element).select)).toBe(false)
    expect(panel.compareDocumentPosition(frame) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(frame.classList.contains("in-case")).toBe(true)
    expect(frame.contains(root.getElementById("editor"))).toBe(true)
    // The export is in the File group, with what loads and shows the case's file; the heading's line holds the title and its mark.
    expect(root.getElementById("group-case-file")!.contains(parts(element).exportButton)).toBe(true)
    expect(root.querySelector(".case-panel .header")!.contains(parts(element).exportButton)).toBe(false)
    // What is selected is not repeated inside the observation's container.
    expect(root.getElementById("recording-heading")).toBeNull()
  })

  it("edits the case's own fields in its head, its title and its id, and has no date of its own: one its file has is kept as it is", async () => {
    const element = await open(undefined, { id: "X", title: "Old", time: "1950" })
    const root = element.shadowRoot!
    expect(root.getElementById("case-heading")!.textContent).toBe("Old")
    expect(root.getElementById("case-id")!.textContent).toBe("X")
    root.getElementById("case-heading")!.textContent = "New"
    root.getElementById("case-heading")!.dispatchEvent(new Event("input"))
    root.getElementById("case-id")!.textContent = "Y2"
    root.getElementById("case-id")!.dispatchEvent(new Event("input"))
    const json = element.caseSession!.json as unknown as Record<string, unknown>
    expect(json.title).toBe("New")
    expect(json.id).toBe("Y2")
    // Dates are the events' (rr0.org dates a case by its first observation): no field, and the file's left alone.
    expect(root.querySelector("rr0-date-input")).toBeNull()
    expect(json.time).toBe("1950")
  })

  it("edits the case description in place and preserves its other languages", async () => {
    const element = await open(undefined, { id: "X", summary: { en: "Before", fr: "Avant" } })
    const root = element.shadowRoot!
    const summary = root.getElementById("case-summary")!
    const info = root.getElementById("case-info")!
    expect(summary.hidden).toBe(true)
    info.click()
    expect(info.getAttribute("aria-expanded")).toBe("true")
    expect(summary.hidden).toBe(false)
    expect(summary.textContent).toBe("Before")
    summary.textContent = "After"
    summary.dispatchEvent(new Event("input"))
    info.click()
    expect(summary.hidden).toBe(true)
    expect(element.caseSession!.json.summary).toEqual({ en: "After", fr: "Avant" })
    expect(element.caseSession!.dirty).toBe(true)
    for (const id of ["case-info", "save-case", "read-case", "share-case"]) {
      const action = root.getElementById(id)!
      expect(action.querySelector("svg")).not.toBeNull()
      expect(action.getAttribute("aria-label")).toBeTruthy()
    }
  })

  it("lists what the recording on show owes to others behind a link in its own information panel", async () => {
    const root = (await open("account.json")).shadowRoot!
    const [info, panel, link, list] = ["event-info", "event-info-panel", "event-credits", "event-credits-list"].map(id => root.getElementById(id)!)
    expect(info.hidden).toBe(false)
    expect(panel.hidden).toBe(true)
    info.click()
    expect(panel.hidden).toBe(false)
    expect(list.hidden).toBe(true)
    link.click()
    expect(list.hidden).toBe(false)
    expect(list.textContent).toContain("Thunder")
    // Shut and opened again, the panel starts from its link.
    info.click()
    info.click()
    expect(list.hidden).toBe(true)
  })

  it("shows a case title said in several languages in the editor's, and writes an edit there without losing the others", async () => {
    const element = await open(undefined, { id: "X", title: { en: "Phantom airships", fr: "Dirigeables fantômes" } })
    const root = element.shadowRoot!
    expect(root.getElementById("case-heading")!.textContent).toBe("Phantom airships")
    root.getElementById("case-heading")!.textContent = "The phantom airships"
    root.getElementById("case-heading")!.dispatchEvent(new Event("input"))
    expect((element.caseSession!.json as unknown as Record<string, unknown>).title).toEqual({ en: "The phantom airships", fr: "Dirigeables fantômes" })
  })

  it("adds a blank observation to the case and opens it", async () => {
    const element = await open()
    const { add, select, field } = parts(element)
    add.click()
    field("observer").value = "Second Witness"
    field("title").value = "Evening encounter"
    field("date").value = "1950-05-11"
    await submit(element)
    expect([...select.options]).toHaveLength(3)
    expect(element.sightingData.observer?.title).toBe("Second Witness")
    const root = element.shadowRoot!
    expect(root.getElementById("event-item")!.hidden).toBe(false)
    const witness = root.getElementById("crumb-author")!
    expect(root.getElementById("crumb-by")!.hidden).toBe(false)
    expect(witness.textContent).toBe("Second Witness")
    const identity = element.sightingEditor.shadowRoot!.getElementById("observerId")!.closest(".form-section")!
    expect(identity.querySelector(".more-toggle")).toBeNull()
    expect(root.getElementById("crumb-title")!.textContent).toBe("Evening encounter")
    witness.textContent = "Another Witness"
    witness.dispatchEvent(new Event("input"))
    expect(root.getElementById("crumb-title")!.textContent).toBe("Evening encounter")
    expect(element.caseSession!.tracks.at(-1)!.recording!.observer?.title).toBe("Another Witness")
    expect(element.caseSession!.tracks.at(-1)!.event.by).toBeUndefined()
    const event = element.caseSession!.json.events!.at(-1)!
    expect(event.eventType).toBe("sighting")
    expect(event.interpretationOf).toBeUndefined()
    expect(element.caseSession!.tracks.at(-1)!.kind).toBe("observer")
  })

  it("asks, in a dialog, whether to export the observations too, and exports the case alone as a plain file", async () => {
    const element = await open()
    const downloads: string[] = []
    const click = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) { downloads.push(this.download) }
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }))
    try {
      const { exportButton, field } = parts(element)
      exportButton.click()
      expect(element.shadowRoot!.getElementById("dialog-title")!.textContent).toBeTruthy()
      expect(field("export-recordings").checked).toBe(true)
      field("export-recordings").checked = false
      await submit(element)
      await wait()
      expect(downloads).toEqual(["case.json"])
    } finally {
      HTMLAnchorElement.prototype.click = click
    }
  })

  it("automatically checks the smaller export when all recordings are frozen", async () => {
    const element = await open()
    const session = element.caseSession!
    for (const track of session.tracks) session.seal(track, true)
    const { exportButton, field } = parts(element)
    exportButton.click()
    const playback = field("export-playback")
    expect(playback.checked).toBe(true)
    expect(playback.disabled).toBe(true)
    field("export-recordings").click()
    expect(playback.checked).toBe(false)
    field("export-recordings").click()
    expect(playback.checked).toBe(true)
    expect(playback.disabled).toBe(true)
  })

  it("offers a playback export only with observations and leaves the editable case unsaved", async () => {
    const element = await open()
    const root = element.shadowRoot!
    root.getElementById("case-heading")!.textContent = "Another title"
    root.getElementById("case-heading")!.dispatchEvent(new Event("input"))
    const downloads: string[] = []
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download)
    })
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }))
    try {
      const { exportButton, field } = parts(element)
      exportButton.click()
      const playback = field("export-playback")
      expect(playback.type).toBe("checkbox")
      expect(playback.checked).toBe(false)
      expect(playback.disabled).toBe(false)
      playback.click()
      expect(downloads).toEqual([])
      field("export-recordings").click()
      expect(playback.disabled).toBe(true)
      expect(playback.checked).toBe(false)
      field("export-recordings").click()
      expect(playback.disabled).toBe(false)
      expect(playback.checked).toBe(false)
      playback.click()
      await submit(element)
      await vi.waitFor(() => expect(downloads[0]).toMatch(/\.playback\.zip$/))
      expect(element.dirty).toBe(true)
      exportButton.click()
      expect(playback.checked).toBe(false)
      await submit(element)
      await vi.waitFor(() => expect(downloads).toHaveLength(2))
      expect(downloads[1]).not.toContain(".playback.")
      expect(element.dirty).toBe(false)
    } finally {
      click.mockRestore()
    }
  })

  it("adds an observation read from an address", async () => {
    const element = await open()
    files["https://example.org/other.json"] = { version: 5, id: "other-1", observer: { title: "Other" }, timeline: { keyframes: [] } }
    const { add, select, field } = parts(element)
    add.click()
    const source = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    source.value = "file"
    source.dispatchEvent(new Event("change"))
    ;(element.shadowRoot!.getElementById("add-source-mode") as HTMLButtonElement).click()
    field("add-source-url").value = "https://example.org/other.json"
    await submit(element)
    expect([...select.options]).toHaveLength(3)
    expect(element.sightingData.id).toBe("other-1")
  })

  it("refuses to add a case as an observation, and says so in the dialog", async () => {
    const element = await open()
    files["https://example.org/another-case.json"] = caseJson()
    const { add, field, error } = parts(element)
    add.click()
    const source = element.shadowRoot!.getElementById("source") as HTMLSelectElement
    source.value = "file"
    source.dispatchEvent(new Event("change"))
    ;(element.shadowRoot!.getElementById("add-source-mode") as HTMLButtonElement).click()
    field("add-source-url").value = "https://example.org/another-case.json"
    await submit(element)
    expect(error.hidden).toBe(false)
    expect(parts(element).select.options).toHaveLength(2)
  })

  it("refuses to delete an observation a reading still interprets, and deletes it once none does", async () => {
    const element = await open()
    const { select, remove } = parts(element)
    remove.click()
    await submit(element)
    expect([...select.options]).toHaveLength(2) // the reading still interprets it
    select.value = "1"
    select.dispatchEvent(new Event("change"))
    await wait()
    remove.click()
    await submit(element) // the reading goes
    expect([...select.options]).toHaveLength(1)
    remove.click()
    expect(remove.disabled).toBe(true) // the last recording stays
  })

  it("opens a plain recording loaded into the editor in a case of its own, in place of the case open", async () => {
    const element = await open()
    files["https://example.org/d/plain.json"] = { version: 5, id: "plain", timeline: { keyframes: [] } }
    const editorRoot = element.sightingEditor.shadowRoot!
    ;(editorRoot.getElementById("import-url") as HTMLInputElement).value = "https://example.org/d/plain.json"
    ;(editorRoot.getElementById("import-url-button") as HTMLButtonElement).click()
    await wait()
    expect(parts(element).row.hidden).toBe(false)
    expect(element.sightingData.id).toBe("plain")
    expect(element.caseSession!.tracks.map(track => track.url)).toEqual(["https://example.org/d/plain.json"])
  })

  describe("leaving with changes not exported", () => {
    const leave = (): BeforeUnloadEvent => {
      const event = new Event("beforeunload", { cancelable: true }) as BeforeUnloadEvent
      window.dispatchEvent(event)
      return event
    }

    it("lets a case that was only opened be left, and warns once a field of it, or a recording, has changed", async () => {
      const element = await open()
      expect(element.dirty).toBe(false)
      expect(leave().defaultPrevented).toBe(false)
      element.shadowRoot!.getElementById("case-heading")!.textContent = "Another title"
      element.shadowRoot!.getElementById("case-heading")!.dispatchEvent(new Event("input"))
      expect(element.dirty).toBe(true)
      expect(leave().defaultPrevented).toBe(true)
    })

    it("shows that there is something to lose, and stops once the case is exported", async () => {
      const element = await open()
      const root = element.shadowRoot!
      const indicator = root.getElementById("dirty")!
      expect(indicator.hidden).toBe(true)
      element.shadowRoot!.getElementById("case-heading")!.textContent = "Another title"
      element.shadowRoot!.getElementById("case-heading")!.dispatchEvent(new Event("input"))
      await wait(700)
      expect(indicator.hidden).toBe(false)
      const click = HTMLAnchorElement.prototype.click
      HTMLAnchorElement.prototype.click = () => {}
      vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }))
      try {
        parts(element).exportButton.click()
        ;(root.getElementById("export-recordings") as HTMLInputElement).checked = true
        await submit(element)
        await wait()
      } finally {
        HTMLAnchorElement.prototype.click = click
      }
      expect(element.dirty).toBe(false)
      expect(indicator.hidden).toBe(true)
    })

    it("asks before replacing what is open by what the editor loads, and loads nothing if the author declines", async () => {
      const element = await open()
      element.shadowRoot!.getElementById("case-heading")!.textContent = "Another title"
      element.shadowRoot!.getElementById("case-heading")!.dispatchEvent(new Event("input"))
      files["https://example.org/d/plain.json"] = { version: 5, id: "plain", timeline: { keyframes: [] } }
      const editorRoot = element.sightingEditor.shadowRoot!
      const load = () => {
        ;(editorRoot.getElementById("import-url") as HTMLInputElement).value = "https://example.org/d/plain.json"
        ;(editorRoot.getElementById("import-url-button") as HTMLButtonElement).click()
      }
      load()
      await wait()
      expect((element.shadowRoot!.getElementById("dialog") as HTMLDialogElement).open).toBe(true)
      expect(element.sightingData.id).toBe("x-1") // nothing was replaced
      element.shadowRoot!.getElementById("cancel")!.click()
      await wait()
      expect(parts(element).row.hidden).toBe(false)
      expect(element.sightingData.id).toBe("x-1")
      // And once the author agrees, the load goes on and the case is left.
      load()
      await wait()
      await submit(element)
      await wait(60)
      expect(element.sightingData.id).toBe("plain")
      expect(element.caseSession!.tracks.map(track => track.url)).toEqual(["https://example.org/d/plain.json"])
    })

    it("warns for a recording alone as well, and not for one that was only opened", async () => {
      files["https://example.org/d/plain.json"] = { version: 5, id: "plain", observer: { id: "p" }, timeline: { keyframes: [] } }
      vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })))
      const element = document.createElement("rr0-case-editor") as CaseEditorElement
      document.body.appendChild(element)
      element.setAttribute("src", "https://example.org/d/plain.json")
      await wait()
      expect(element.dirty).toBe(false)
      expect(leave().defaultPrevented).toBe(false)
      const description = element.sightingEditor.shadowRoot!.getElementById("description") as HTMLTextAreaElement
      description.value = "Something the author typed"
      description.dispatchEvent(new Event("input"))
      expect(element.dirty).toBe(true)
      expect(leave().defaultPrevented).toBe(true)
    })

    it("exports every observation next to the case, the ones never opened included, when asked", async () => {
      const element = await open()
      const fetched: string[] = []
      const before = globalThis.fetch
      vi.stubGlobal("fetch", vi.fn(async (url: string) => {
        fetched.push(url)
        return { ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }
      }))
      const written: string[] = []
      const click = HTMLAnchorElement.prototype.click
      HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) { written.push(this.download) }
      vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }))
      try {
        parts(element).exportButton.click()
        await submit(element)
        await wait(100)
      } finally {
        HTMLAnchorElement.prototype.click = click
        void before
      }
      // Never opened, and written all the same: read now, or already when the account it interprets was shown (its readings are
      // candidates there, see CandidatesView).
      const reading = (element as unknown as { session: { tracks: { url: string, recording?: unknown }[] } }).session.tracks.find(track => track.url === "https://example.org/d/reading.json")!
      expect(fetched.includes(reading.url) || reading.recording !== undefined).toBe(true)
      expect(reading.recording).toBeDefined()
      expect(written).toEqual(["X.zip"])
      expect(element.dirty).toBe(false)
    })

    it("marks a recording that was changed, in a case or alone, apart from the case", async () => {
      const element = await open()
      const root = element.shadowRoot!
      const recordingMark = root.getElementById("recording-dirty")!
      expect(recordingMark.hidden).toBe(true)
      const description = element.sightingEditor.shadowRoot!.getElementById("description") as HTMLTextAreaElement
      description.value = "Something the author typed"
      // As a browser sends it: it crosses the editor's shadow root.
      description.dispatchEvent(new Event("input", { bubbles: true, composed: true }))
      await wait(700)
      expect(recordingMark.hidden).toBe(false)
      expect(root.getElementById("dirty")!.hidden).toBe(false)
    })

    const requestExit = async () => {
      const element = await open()
      const root = element.shadowRoot!
      root.getElementById("case-heading")!.textContent = "Another title"
      root.getElementById("case-heading")!.dispatchEvent(new Event("input"))
      const link = document.createElement("a")
      link.href = "https://example.org/elsewhere"
      document.body.appendChild(link)
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
      link.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      const dialog = root.querySelector<HTMLDialogElement>("#dialog")!
      expect(dialog.open).toBe(true)
      expect(dialog.classList.contains("anchored")).toBe(true)
      expect(root.querySelector("[data-dialog-anchor]")).toBe(root.getElementById("save-case"))
      const navigate = vi.fn()
      // Replace the browser navigation, which jsdom cannot perform.
      Object.assign(element, { pendingLoad: navigate })
      return { element, root, dialog, navigate }
    }

    it("offers the same save options on exit and stays in the editor on close", async () => {
      const { element, root, dialog, navigate } = await requestExit()
      expect(root.getElementById("dialog-title")!.textContent).toBe("Save the case before leaving?")
      expect(root.getElementById("fields-export")!.hidden).toBe(false)
      expect(parts(element).field("export-recordings").checked).toBe(true)
      expect(parts(element).field("export-playback").closest<HTMLElement>("#playback-option")!.hidden).toBe(true)
      expect(root.getElementById("ok")!.textContent).toBe("Save")
      expect(root.getElementById("cancel")!.textContent).toBe("Leave without saving")
      dialog.querySelector<HTMLButtonElement>(".window-close")!.click()
      expect(dialog.open).toBe(false)
      expect(element.dirty).toBe(true)
      parts(element).exportButton.click()
      expect(root.getElementById("cancel")!.textContent).toBe("Cancel")
      root.getElementById("cancel")!.click()
      expect(navigate).not.toHaveBeenCalled()
    })

    it("leaves without saving when the secondary action is chosen", async () => {
      const { element, root, dialog, navigate } = await requestExit()
      root.getElementById("cancel")!.click()
      expect(navigate).toHaveBeenCalledOnce()
      expect(dialog.open).toBe(false)
      expect(element.dirty).toBe(true)
    })

    it.each([true, false])("starts the download before leaving, include observations %s", async include => {
      const { element, dialog, navigate } = await requestExit()
      const checkbox = parts(element).field("export-recordings")
      if (!include) checkbox.click()
      expect(dialog.querySelector<HTMLElement>("#dialog-message")!.hidden).toBe(include)
      vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }))
      const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
      try {
        await submit(element)
        await until(() => !dialog.open)
        expect(download).toHaveBeenCalledBefore(navigate)
        expect(navigate).toHaveBeenCalledOnce()
        expect(element.dirty).toBe(false)
      } finally {
        download.mockRestore()
      }
    })

    it("keeps the changes and stays in the editor if the download fails", async () => {
      const { element, dialog, navigate } = await requestExit()
      parts(element).field("export-recordings").checked = false
      vi.stubGlobal("URL", class extends URL { static createObjectURL(): string { throw new Error("failed") } })
      try {
        await submit(element)
        expect(dialog.open).toBe(true)
        expect(parts(element).error.hidden).toBe(false)
        expect(element.dirty).toBe(true)
        expect(navigate).not.toHaveBeenCalled()
      } finally {
        vi.unstubAllGlobals()
      }
    })

    it("lets a link be followed when nothing would be lost", async () => {
      const element = await open()
      const link = document.createElement("a")
      link.href = "https://example.org/elsewhere"
      document.body.appendChild(link)
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
      link.addEventListener("click", e => e.preventDefault()) // so that jsdom does not try to navigate
      link.dispatchEvent(event)
      expect((element.shadowRoot!.getElementById("dialog") as HTMLDialogElement).open).toBe(false)
    })
  })
})

describe("CaseEditorElement's events", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  })

  const interviewed = () => ({
    events: [
      { type: "event", eventType: "sighting", id: "w", title: "An account", url: "account.json" },
      { type: "event", eventType: "interview", id: "interview-w-1", interviewOf: "w", time: "2026-10-13 21:27", title: { en: "Video interview" }, summary: { en: "It fixed the figures." } }
    ]
  })
  const interviewPart = (element: CaseEditorElement) => element.shadowRoot!.getElementById("interview") as HTMLElement
  const interviewField = (element: CaseEditorElement, id: string) => interviewPart(element).shadowRoot!.getElementById(id) as HTMLInputElement
  const choose = async (element: CaseEditorElement, index: number) => {
    const { select } = parts(element)
    select.value = String(index)
    select.dispatchEvent(new Event("change"))
    await wait()
  }

  it("offers an account by its title alone and an interview as 'Interview of', the witness it names", async () => {
    const element = await open(undefined, interviewed())
    expect([...parts(element).select.options].map(option => option.textContent)).toEqual(["An account", "Interview of Witness"])
  })

  it("tells apart the interviews of a witness heard more than once, by their own titles", async () => {
    const twice = interviewed()
    twice.events.push({ type: "event", eventType: "interview", id: "interview-w-2", interviewOf: "w", time: "2026-11-02 10:00", title: { en: "Letter" }, summary: { en: "It wrote it down." } })
    const element = await open(undefined, twice)
    await wait()
    expect([...parts(element).select.options].map(option => option.textContent))
      .toEqual(["An account", "Interview of Witness (Video interview)", "Interview of Witness (Letter)"])
  })

  const withPassages = () => {
    files["https://example.org/d/interview.json"] = {
      version: 1, interviewOf: "w", speakers: { witness: { role: "witness", title: "A. W." } },
      segments: [{ speaker: "witness", start: 0, end: 3, text: "It reached the zenith at once.", refs: [{ at: 0.5 }] }, { speaker: "witness", start: 4, end: 6, text: "No ref here." }]
    }
    const own = interviewed()
    ;(own.events[1] as Record<string, unknown>).url = "interview.json"
    return own
  }

  it("lists, under an observation's Moments, the passages of the interviews that tell of them, each linking to its passage and its moment", async () => {
    const element = await open(undefined, withPassages())
    await wait(100)
    const root = element.shadowRoot!
    const passages = () => root.querySelector("rr0-sighting-editor")!.shadowRoot!.getElementById("moment-passages")!
    // Listed once the transcript is read and the language has come, which a loaded machine (the CI's) takes longer than 100 ms to do.
    await vi.waitFor(() => expect(passages().hidden).toBe(false), { timeout: 5000 })
    expect(passages().closest(".form-section")!.querySelector("#label-milestones")).not.toBeNull()
    const items = [...passages().querySelectorAll("li")]
    expect(items).toHaveLength(1)
    // The player's own play icon, then the moment.
    expect(items[0].querySelector(".at")!.textContent).toBe("00:00.5")
    expect(items[0].querySelector(".at svg")).not.toBeNull()
    // The quotation is the link, and names the interview it is from.
    expect(items[0].querySelectorAll("button")).toHaveLength(2)
    expect(items[0].querySelector(".excerpt")!.textContent).toContain("It reached the zenith at once.")
    expect((items[0].querySelector(".excerpt") as HTMLElement).title).toBe("Reported in Interview of Witness")
    const seek = vi.fn()
    ;(element as unknown as { editor: { seekTo: (t: number) => void } }).editor.seekTo = seek
    items[0].querySelector<HTMLButtonElement>(".at")!.click()
    expect(seek).toHaveBeenCalledWith(0.5)
    items[0].querySelector<HTMLButtonElement>(".excerpt")!.click()
    // The interview opens once its part is loaded and its transcript read: as for the list, longer than 100 ms on the CI's runner.
    await vi.waitFor(() => expect(interviewPart(element)?.shadowRoot?.getElementById("group-exchanges")?.hidden).toBe(false), { timeout: 5000 })
    expect(root.getElementById("interview-section")!.hidden).toBe(false)
    expect(passages().hidden).toBe(true)
    expect(interviewPart(element).shadowRoot!.getElementById("group-exchanges")!.hidden).toBe(false)
  })

  it("shows the render, not the interview's form, when a passage is followed to its moment", async () => {
    const element = await open(undefined, withPassages())
    await wait(100)
    const editor = (element as unknown as { editor: { seekTo: (t: number) => void, showRender: () => void } }).editor
    const calls: string[] = []
    editor.seekTo = t => calls.push(`seek ${t}`)
    editor.showRender = () => calls.push("render")
    await choose(element, 1)
    interviewPart(element).dispatchEvent(new CustomEvent("interviewseek", { bubbles: true, composed: true, detail: { sighting: "w", at: 2 } }))
    await wait(100)
    expect(calls).toEqual(["seek 2", "render"])
  })

  it("offers the case's interviews, with their turns of speech, as what a value of the observation rests on", async () => {
    const element = await open(undefined, withPassages())
    await wait(100)
    const editor = element.shadowRoot!.querySelector("rr0-sighting-editor")! as unknown as {
      valueSources(): { choices: { interviews?: { id?: string, label: string, segments: { index: number, label: string }[] }[] } } | undefined
    }
    const interviews = editor.valueSources()!.choices.interviews!
    // The one interview of the case, which needs no id in what is written (see SaidIn.interview), and both of its turns of speech: the
    // editor of a recording knows none of this on its own.
    expect(interviews.map(interview => [interview.id, interview.label])).toEqual([[undefined, "Interview of Witness"]])
    expect(interviews[0].segments).toEqual([
      { index: 0, label: "A. W.: It reached the zenith at once." },
      { index: 1, label: "A. W.: No ref here." }
    ])
  })

  it("shows no passages under an observation that no interview tells of", async () => {
    const element = await open(undefined, interviewed())
    await wait(100)
    expect(element.shadowRoot!.querySelector("rr0-sighting-editor")!.shadowRoot!.getElementById("moment-passages")!.hidden).toBe(true)
  })

  it("names every witness an interview was held with, in the picker", async () => {
    const own = interviewed()
    own.events.splice(1, 0, { type: "event", eventType: "sighting", id: "x", title: "Another account", url: "reading.json" } as never)
    ;(own.events[2] as Record<string, unknown>).interviewOf = ["w", "x"]
    const element = await open(undefined, own)
    expect([...parts(element).select.options].map(option => option.textContent)[2]).toMatch(/^Interview of .+, .+/)
  })

  it("shows an interview in an <rr0-interview-editor> in place of the recording, and the recording again when an account is chosen", async () => {
    const element = await open(undefined, interviewed())
    const root = element.shadowRoot!
    expect(root.getElementById("interview-section")!.hidden).toBe(true)
    await choose(element, 1)
    expect(root.getElementById("interview-section")!.hidden).toBe(false)
    expect(root.getElementById("recording")!.hidden).toBe(true)
    // Its title, freely ("Call with somebody" as well), under its Interview chip, written where it is shown rather than in a field of the
    // interview's; and its card says it as it is, whom it was held with being no part of it.
    const own = root.getElementById("crumb-title")!
    expect(own.textContent).toBe("Video interview")
    expect(own.getAttribute("contenteditable")).toBe("plaintext-only")
    expect(interviewPart(element).shadowRoot!.getElementById("title")).toBeNull()
    own.textContent = "Phone interview"
    own.dispatchEvent(new Event("input"))
    expect(element.caseSession!.interviews[0].title).toMatchObject({ en: "Phone interview" })
    expect(element.dirty).toBe(true)
    expect([...root.querySelectorAll<HTMLElement>(".event-card")].map(card => card.querySelector(".event-open")!.textContent)).toContain("Phone interview")
    expect(interviewField(element, "time").value).toBe("2026-10-13 21:27")
    expect([...interviewPart(element).shadowRoot!.querySelectorAll<HTMLInputElement>("#witness input:checked")].map(box => box.value)).toEqual(["w"])
    await choose(element, 0)
    expect(root.getElementById("interview-section")!.hidden).toBe(true)
    expect(root.getElementById("recording")!.hidden).toBe(false)
  })

  it("edits the interview's event in place, which changes the case and keeps the other languages", async () => {
    const element = await open(undefined, interviewed())
    await choose(element, 1)
    expect(element.caseSession!.dirty).toBe(false)
    const field = interviewField(element, "summary")
    field.value = "It fixed the figures and the azimuth."
    field.dispatchEvent(new Event("input", { bubbles: true }))
    const event = element.caseSession!.interviews[0]
    expect(event.summary).toEqual({ en: "It fixed the figures and the azimuth." })
    expect(element.caseSession!.dirty).toBe(true)
    const by = interviewField(element, "by")
    by.value = "BeauJerome, Chabin"
    by.dispatchEvent(new Event("input", { bubbles: true }))
    expect(event.by).toEqual([{ people: "BeauJerome" }, { people: "Chabin" }])
    // The transcript file is optional: an address is kept, and emptied it is not.
    const url = interviewField(element, "url")
    url.value = "interview-saint-lo.json"
    url.dispatchEvent(new Event("input", { bubbles: true }))
    expect(event.url).toBe("interview-saint-lo.json")
    url.value = " "
    url.dispatchEvent(new Event("input", { bubbles: true }))
    expect("url" in event).toBe(false)
  })

  it("keeps the interview in what is exported, and drops it when it is deleted", async () => {
    const element = await open(undefined, interviewed())
    expect(JSON.parse(element.caseSession!.files(false)[0].content).events.map((event: { eventType: string }) => event.eventType)).toEqual(["sighting", "interview"])
    await choose(element, 1)
    parts(element).remove.click()
    await wait()
    await submit(element)
    expect(element.caseSession!.interviews).toHaveLength(0)
    expect(parts(element).select.options).toHaveLength(1)
    expect(element.shadowRoot!.getElementById("recording")!.hidden).toBe(false)
  })

  it("keeps an interview naming an account by the account's new id when that id is changed", async () => {
    const element = await open(undefined, interviewed())
    // Changed by the session (the case's file is where it is written): the interview follows.
    expect(element.caseSession!.setId(element.caseSession!.tracks[0], "qb")).toBe("ok")
    expect(element.caseSession!.interviews[0].interviewOf).toBe("qb")
  })

  it("opens a titled add dialog from a plus icon, with confirmation after cancel", async () => {
    const element = await open(undefined, interviewed())
    const root = element.shadowRoot!
    const { add } = parts(element)
    expect(add.textContent).toBe("")
    expect(add.getAttribute("aria-label")).toBe("Add an item")
    add.click()
    expect(root.getElementById("dialog-title")!.hidden).toBe(false)
    expect(root.getElementById("dialog-title")!.textContent).toBe("Add an item to the case")
    expect(root.getElementById("cancel")!.nextElementSibling).toBe(root.getElementById("ok"))
    expect(parts(element).add.title).toBe("Add an item")
    expect(element.shadowRoot!.getElementById("label-recording")).toBeNull()
    expect(parts(element).select.getAttribute("aria-label")).toBe("Item")
  })

  it("opens on the case, its events listed in the order of time, and an event in place of the list", async () => {
    const element = await open(undefined, interviewed())
    const root = element.shadowRoot!
    expect(root.getElementById("case-overview")!.hidden).toBe(false)
    expect(root.getElementById("event-item")!.hidden).toBe(true)
    const cards = [...root.querySelectorAll<HTMLElement>(".event-card")]
    expect(cards.length).toBe(root.querySelectorAll("#track option").length)
    expect(root.getElementById("events-count")!.textContent).toBe(String(cards.length))
    // No "Open" link: the card's title opens it, its hit area stretched over the card.
    expect(cards[0].textContent).not.toContain("Open")
    expect(cards[0].querySelector(".event-open")!.textContent).toBe(cards[0].querySelector(".event-main")!.firstChild!.textContent)
    cards[0].querySelector<HTMLButtonElement>(".event-open")!.click()
    expect(root.getElementById("case-overview")!.hidden).toBe(true)
    expect(root.getElementById("event-item")!.hidden).toBe(false)
    expect(root.getElementById("event-crumbs")!.hidden).toBe(false)
    root.getElementById("render-button")!.click()
    expect(root.getElementById("case-overview")!.hidden).toBe(false)
  })

  it("marks on a reading the time it took beyond what is known of its account's, and clears it once back within", async () => {
    files["https://example.org/d/dated.json"] = { ...account, time: { value: "1976-06-15T16:00", basis: "assumed", range: "1976-06/1976-07" } }
    files["https://example.org/d/late.json"] = { ...reading, time: "1976-09-01T16:00" }
    const element = await open("late.json", {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1976", title: "An account", url: "dated.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", title: { en: "Late" }, url: "late.json" }
      ]
    })
    await wait()
    const editor = element.sightingEditor
    const field = editor.shadowRoot!.getElementById("obs-time")!
    // September, where the sources give June or July: what is known contradicted, on the field, with why.
    expect(field.getAttribute("aria-invalid")).toBe("true")
    expect(field.getAttribute("title")).toContain("1976-06/1976-07")
    // And its picker offers only what is known: June and July.
    const picker = editor.shadowRoot!.getElementById("obs-time-native") as HTMLInputElement
    expect([picker.min, picker.max]).toEqual(["1976-06-01T00:00", "1976-07-31T23:59"])
    editor.sightingData = { ...editor.sightingData, time: "1976-07-02T16:00" }
    editor.dispatchEvent(new CustomEvent("sightingchange"))
    // Checked again once the changes stop, not at each: the editor says "sightingchange" at every tick of its playback too.
    await new Promise(resolve => setTimeout(resolve, 300))
    expect(field.hasAttribute("aria-invalid")).toBe(false)
  })

  it("does not check a reading again at every tick of its playback, only once its changes stop", async () => {
    files["https://example.org/d/dated.json"] = { ...account, time: { value: "1976-06-15T16:00", basis: "assumed", range: "1976-06/1976-07" } }
    files["https://example.org/d/late.json"] = { ...reading, time: "1976-09-01T16:00" }
    const element = await open("late.json", {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1976", title: "An account", url: "dated.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", title: { en: "Late" }, url: "late.json" }
      ]
    })
    await wait()
    const editor = element.sightingEditor
    const field = editor.shadowRoot!.getElementById("obs-time")!
    editor.sightingData = { ...editor.sightingData, time: "1976-07-02T16:00" }
    for (let tick = 0; tick < 5; tick++) {
      editor.dispatchEvent(new CustomEvent("sightingchange"))
      await new Promise(resolve => setTimeout(resolve, 50))
    }
    expect(field.getAttribute("aria-invalid")).toBe("true")
    await new Promise(resolve => setTimeout(resolve, 300))
    expect(field.hasAttribute("aria-invalid")).toBe(false)
  })

  it("says on a reading's card what its findings come to, each test with its mark, the failed ones with what they failed against", async () => {
    const found = {
      ...reading,
      interpretation: {
        ...reading.interpretation,
        findings: [
          { text: { en: "Tied to the camera" }, outcome: "holds", against: "established" },
          { text: { en: "The Sun is not where it needs it" }, outcome: "fails", against: "supposed" },
          { text: { en: "The aircraft's attitude is not known" }, outcome: "untested" }
        ]
      }
    }
    files["https://example.org/d/found.json"] = found
    const element = await open(undefined, {
      events: [
        { type: "event", eventType: "sighting", interpretationOf: "x-1", time: "2013-04", title: { en: "A model" }, url: "reading.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", title: { en: "Undated" }, url: "found.json" },
        { type: "event", eventType: "sighting", time: "1950", title: "An account", url: "account.json" }
      ]
    })
    await wait()
    const cards = [...element.shadowRoot!.querySelectorAll<HTMLElement>(".event-card")]
    // A reading nobody dated takes the time of the account it reads: not before it.
    expect(cards.map(card => card.querySelector(".event-open")!.textContent)).toEqual(["An account", "Undated", "A model"])
    // Every event on the same footing, in the order of time: a reading is no longer drawn inside the account it reads, it names it.
    expect(cards.map(card => card.dataset.kind)).toEqual(["observation", "reading", "reading"])
    expect(cards[1].querySelector(".event-links")!.textContent).toContain("of An account")
    const undated = cards[1]
    // It fails only against a supposition, and could not be tested on one point: not settled, orange.
    expect(undated.dataset.verdict).toBe("unsettled")
    expect(undated.querySelector(".verdict")!.textContent).toBe("Not settled")
    expect([...undated.querySelectorAll(".findings li")].map(line => (line as HTMLElement).dataset.outcome)).toEqual(["holds", "fails", "untested"])
    expect(undated.querySelectorAll(".finding-mark")[1].textContent).toBe("✗")
    expect(undated.querySelector(".finding-against")!.textContent).toContain("against a supposition")
    // A reading with no findings has no verdict: untested is not sound.
    expect(cards[2].dataset.verdict).toBeUndefined()
    expect(cards[2].querySelector(".findings")).toBeNull()
  })

  it("says whose a reading is, and lets the author be named or corrected where the case holds it", async () => {
    const element = await open(undefined, {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1950", title: "An account", url: "account.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", time: "2013-04", title: { en: "A model" },
          by: [{ people: "CousynAntoine" }], url: "reading.json" }
      ]
    })
    await wait(80)
    const root = element.shadowRoot!
    const card = () => [...root.querySelectorAll<HTMLElement>(".event-card")].find(one => one.dataset.kind === "reading")!
    // The account names its witness and the reading names its author.
    expect([...root.querySelectorAll<HTMLElement>(".event-card")].find(one => one.dataset.kind === "observation")!
      .querySelector(".event-links")!.textContent).toContain("by Witness")
    expect(card().querySelector(".event-links")!.textContent).toContain("of An account by CousynAntoine")
    card().querySelector<HTMLButtonElement>(".event-open")!.click()
    await wait()
    const author = root.getElementById("crumb-author")!
    expect(root.getElementById("row-event-author")!.hidden).toBe(true)
    expect(root.getElementById("crumb-by")!.hidden).toBe(false)
    expect(root.getElementById("crumb-by-label")!.textContent).toBe("by")
    expect(author.getAttribute("contenteditable")).toBe("plaintext-only")
    expect(author.textContent).toBe("CousynAntoine")
    expect(element.sightingEditor.shadowRoot!.getElementById("phenomenon-intro")!.textContent).toContain("CousynAntoine")
    // A second author, the first one untouched: it stays the entry of RR0 it named, the new one is a name.
    author.textContent = "CousynAntoine, GEIPAN"
    author.dispatchEvent(new Event("input", { bubbles: true }))
    await wait()
    const written = JSON.parse(element.caseSession!.files(false)[0].content).events[1]
    expect(written.by).toEqual([{ people: "CousynAntoine" }, { title: "GEIPAN" }])
    // The reading's own recording says it too, so that it stands alone when it is shared on its own.
    expect(element.caseSession!.tracks[1].recording!.interpretation!.by).toEqual(written.by)
    expect(card().querySelector(".event-links")!.textContent).toContain("by CousynAntoine and GEIPAN")
  })

  it("writes the author of a reading that says on what its interpretation rests as a whole under `value`, where its file is read", async () => {
    const wrapped = { ...reading, interpretation: { value: { title: { en: "A model" }, bodies: [] }, basis: "assumed", rationale: { en: "a paper's" } } }
    const element = await open(undefined, {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1950", title: "An account", url: "account.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", time: "2013-04", title: { en: "A model" }, url: "reading.json" }
      ]
    }, wrapped)
    await wait(80)
    const root = element.shadowRoot!
    ;[...root.querySelectorAll<HTMLElement>(".event-card")].find(one => one.dataset.kind === "reading")!.querySelector<HTMLButtonElement>(".event-open")!.click()
    await wait()
    const author = root.getElementById("crumb-author")!
    author.textContent = "GEIPAN"
    author.dispatchEvent(new Event("input", { bubbles: true }))
    await wait()
    const interpretation = element.caseSession!.tracks[1].recording!.interpretation as unknown as Record<string, unknown>
    expect((interpretation.value as Record<string, unknown>).by).toEqual([{ title: "GEIPAN" }])
    expect(interpretation.by).toBeUndefined()
    // The rest of the file keeps on what it rests, as written.
    expect(interpretation.basis).toBe("assumed")
    expect(interpretation.rationale).toEqual({ en: "a paper's" })
    expect(Provenance.strip(interpretation).recording).toEqual({ title: { en: "A model" }, bodies: [], by: [{ title: "GEIPAN" }] })
  })

  it("calls a reading whose event has no title what its interpretation says, when that is written with its provenance as a whole", async () => {
    const wrapped = { ...reading, interpretation: { value: { title: { en: "A wrapped model" }, bodies: [] }, basis: "assumed" } }
    const element = await open(undefined, {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1950", title: "An account", url: "account.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", time: "2013-04", url: "reading.json" }
      ]
    }, wrapped)
    await until(() => [...parts(element).select.options].some(option => option.textContent?.includes("A wrapped model")))
    expect([...parts(element).select.options].map(option => option.textContent)).toContainEqual(expect.stringContaining("A wrapped model"))
  })

  it("filters the list by kind of event, saying how many of each the case holds, and never empties it", async () => {
    const element = await open(undefined, interviewed())
    // The words come from a catalog fetched after the case: the chips are named once they are there.
    await wait(80)
    const root = element.shadowRoot!
    const chips = () => [...root.querySelectorAll<HTMLButtonElement>(".filter-chip")]
    const shown = () => [...root.querySelectorAll<HTMLElement>(".event-card")].map(card => card.dataset.kind)
    expect(chips().map(chip => chip.textContent)).toEqual(["Sightings1", "Interviews1"])
    expect(chips().map(chip => chip.getAttribute("aria-pressed"))).toEqual(["true", "true"])
    expect(shown()).toEqual(["observation", "interview"])
    chips()[1].click()
    await wait()
    expect(shown()).toEqual(["observation"])
    expect(root.getElementById("events-count")!.textContent).toBe("1")
    // The last kind shown stays: a list of nothing says nothing about the case.
    chips()[0].click()
    await wait()
    expect(shown()).toEqual(["observation"])
    chips()[1].click()
    await wait()
    expect(shown()).toEqual(["observation", "interview"])
  })

  it("keeps in the list only the events that hold every word typed in its search field, as the reader does", async () => {
    const element = await open(undefined, {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1950", title: "An account", url: "account.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", time: "2013-04", title: { en: "A model" }, url: "reading.json" }
      ]
    })
    await wait(80)
    const root = element.shadowRoot!
    const search = root.getElementById("events-search") as HTMLInputElement
    const shown = () => [...root.querySelectorAll<HTMLElement>(".event-card")].filter(card => !card.hidden).map(card => card.dataset.kind)
    const type = async (text: string) => {
      search.value = text
      search.dispatchEvent(new Event("input"))
      await wait()
    }
    expect(search.placeholder).toBe("Search the items")
    expect(search.hidden).toBe(false)
    const head = root.querySelector(".events-head")!
    expect(head.firstElementChild).toBe(search)
    expect(head.querySelectorAll("button")).toHaveLength(1)
    expect(head.lastElementChild).toBe(root.getElementById("add"))
    const filters = root.getElementById("event-filter")!
    expect(head.nextElementSibling).toBe(filters.parentElement)
    expect(filters.nextElementSibling).toBe(root.getElementById("group-readings"))
    await type("MODEL")
    expect(shown()).toEqual(["reading"])
    await type("nothing like it")
    expect(shown()).toEqual([])
    expect(root.getElementById("events-none")!.hidden).toBe(false)
    await type("")
    expect(shown()).toEqual(["observation", "reading"])
    expect(root.getElementById("events-none")!.hidden).toBe(true)
  })

  it("opens the selected sensitivity in Analysis from a reading card", async () => {
    const body = { id: "b", model: { id: "ellipsoid" }, explains: ["ufo"],
      track: { value: [0, 1000].map(t => ({ t, azimuthDeg: 0, altitudeDeg: 10, distanceM: 100 })), basis: "assumed" } }
    const shape = { kind: "oval", bounds: { x: 0, y: 0, width: 1, height: 1 }, color: "#fff", angle: 0,
      transparency: 0, haloScale: 0, selected: false, angular: { widthDeg: 1, heightDeg: 1 },
      aim: { value: { azimuthDeg: 0, altitudeDeg: 10 }, basis: "stated", rationale: "report" } }
    const element = await open(undefined, undefined, { ...reading, interpretation: { bodies: [body] } }, {
      ...account, place: { locations: [{ lat: 48, lng: 2 }] },
      timeline: { keyframes: [0, 1000].map(t => ({ t, shapes: [{ sourceId: "ufo", shape }] })) },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: 48, lng: 2, elevationM: 0, headingDeg: 0, pitchDeg: 10, fovDeg: 60 } }] }
    })
    const root = element.shadowRoot!
    const shortcut = () => root.querySelector(".event-tools rr0-reading-sensitivity")?.shadowRoot?.querySelector("button")
    await vi.waitFor(() => expect(shortcut()).toBeTruthy())
    shortcut()!.click()
    const page = () => root.querySelector("rr0-case-analysis")?.shadowRoot
    const table = () => page()?.querySelector("rr0-readings-comparison")?.shadowRoot
    const detail = () => table()?.querySelector("tr.sensitivity rr0-reading-sensitivity")
    await vi.waitFor(() => expect(detail()?.shadowRoot?.querySelector("li")).toBeTruthy())
    expect(detail()?.closest("tr")?.previousElementSibling?.textContent).toContain("A model")
    const [events, analysis] = root.querySelectorAll<HTMLButtonElement>("#case-tabs .group-tab")
    events.click()
    analysis.click()
    await wait()
    expect(detail()).toBeTruthy()
    table()!.querySelector<HTMLButtonElement>("button.inspect")!.click()
    expect(detail()).toBeNull()
    events.click()
    analysis.click()
    await wait()
    expect(detail()).toBeNull()
    expect(root.getElementById("group-analysis")!.hidden).toBe(false)
  })

  it("sets its readings side by side in the analysis tab, loaded when it is opened, each a link back to its reading among the events", async () => {
    const element = await open(undefined, {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1950", title: "An account", url: "account.json" },
        { type: "event", eventType: "sighting", interpretationOf: "x-1", time: "2013-04", title: { en: "A model" }, url: "reading.json" }
      ]
    })
    await wait(80)
    const root = element.shadowRoot!
    // Nothing of the analysis under the events any more, and nothing of it loaded until its tab is opened.
    expect(root.getElementById("readings-comparison")).toBeNull()
    expect(root.querySelector("rr0-case-analysis")).toBeNull()
    const [events, analysis] = [...root.querySelectorAll<HTMLButtonElement>("#case-tabs .group-tab")]
    analysis.click()
    await vi.waitFor(() => expect(root.querySelector("rr0-case-analysis")).not.toBeNull())
    expect(root.getElementById("group-analysis")!.hidden).toBe(false)
    expect(root.getElementById("group-events")!.hidden).toBe(true)
    const page = root.querySelector("rr0-case-analysis")!.shadowRoot!
    const table = () => page.querySelector("rr0-readings-comparison")?.shadowRoot
    await vi.waitFor(() => expect(table()?.querySelector("button.link")).toBeTruthy())
    ;(table()!.querySelector("button.link") as HTMLButtonElement).click()
    await wait(40)
    expect(events.getAttribute("aria-expanded")).toBe("true")
    expect(root.getElementById("group-analysis")!.hidden).toBe(true)
    expect((root.getElementById("track") as HTMLSelectElement).value).toBe("1")
  })

  it("makes every reference to another event of the case a link that opens it", async () => {
    const element = await open(undefined, {
      events: [
        { type: "event", eventType: "sighting", id: "x-1", time: "1950", title: "An account", url: "account.json" },
        { type: "event", eventType: "sighting", id: "close", time: "1950", title: { en: "A close-up" }, url: "closeup.json" },
        { type: "event", eventType: "sighting", interpretationOf: ["x-1", "close"], time: "2013-04", title: { en: "A model" }, url: "reading.json" }
      ]
    })
    files["https://example.org/d/closeup.json"] = { ...account, id: "close" }
    await wait()
    const root = element.shadowRoot!
    const reading = [...root.querySelectorAll<HTMLElement>(".event-card")].find(card => card.dataset.kind === "reading")!
    // It reads two accounts: it names both, wherever they sit in the chronology, and naming one is a way to it.
    const refs = [...reading.querySelectorAll<HTMLElement>(".event-ref")]
    expect(refs.map(ref => ref.textContent)).toEqual(["An account", "A close-up"])
    expect(reading.querySelector(".event-links")!.textContent).toContain(" and ")
    // Pointed at, the card it leads to is lit, and no other.
    const aimed = () => [...root.querySelectorAll<HTMLElement>(".event-card.event-aimed")]
      .map(card => card.querySelector(".event-open")!.textContent)
    refs[1].dispatchEvent(new Event("mouseenter"))
    expect(aimed()).toEqual(["A close-up"])
    refs[1].dispatchEvent(new Event("mouseleave"))
    expect(aimed()).toEqual([])
    refs[1].click()
    await wait()
    expect(root.getElementById("event-item")!.hidden).toBe(false)
    // Its title, freely, under the chip that says it is an observation: no "Observation of" before it, and written in place, the case's
    // event taking it.
    const own = root.getElementById("crumb-title")!
    expect(own.textContent).toBe("A close-up")
    expect(own.getAttribute("contenteditable")).toBe("plaintext-only")
    own.textContent = "A closer look"
    own.dispatchEvent(new Event("input"))
    expect(element.caseSession!.tracks.find(track => track.event.id === "close")!.event.title).toMatchObject({ en: "A closer look" })
    expect([...root.querySelectorAll<HTMLElement>(".event-card")].some(card => card.querySelector(".event-open")!.textContent === "A closer look")).toBe(true)
    // A reading's title is all of what is said over it, and written there just as well.
    reading.querySelector<HTMLElement>(".event-open")!.click()
    await wait()
    expect(own.textContent).toBe("A model")
    own.textContent = "A hubcap"
    own.dispatchEvent(new Event("input"))
    expect(element.caseSession!.tracks.find(track => track.kind === "reading")!.event.title).toMatchObject({ en: "A hubcap" })
  })

  it("clones an event of the case from its \"+\": the copy has a file and an id of its own, reads what the original read, and opens", async () => {
    const element = await open()
    await wait()
    const root = element.shadowRoot!
    const cards = () => [...root.querySelectorAll<HTMLElement>(".event-card")]
    const session = element.caseSession!
    expect(session.tracks).toHaveLength(2)
    // The account's clone is another account of the case, not a second file at the same address.
    cards()[0].querySelector<HTMLElement>("[id$='-clone']")!.click()
    await wait()
    expect(session.tracks).toHaveLength(3)
    const copy = session.tracks[2]
    expect(copy.kind).toBe("observer")
    expect(copy.event.url).not.toBe(session.tracks[0].event.url)
    expect(copy.recording!.id).not.toBe(session.tracks[0].recording!.id)
    // What the author carries on with: the copy is the one opened.
    expect(root.getElementById("event-item")!.hidden).toBe(false)
    // A reading's clone still reads the account the original read: a reading of nothing would be no reading.
    cards().find(card => card.dataset.kind === "reading")!.querySelector<HTMLElement>("[id$='-clone']")!.click()
    await wait()
    expect(session.tracks).toHaveLength(4)
    const readingCopy = session.tracks[3]
    expect(readingCopy.kind).toBe("reading")
    // The same account, though the copy names it by that event's id while the original still names it by the recording's (the older form).
    expect(session.accountOf(readingCopy)).toBe(session.accountOf(session.tracks[1]))
    expect(session.accountOf(readingCopy)).toBe(session.tracks[0])
  })

  it("offers from an observation's \"+\" a reading of it, and an interview that shows it to the witness once frozen", async () => {
    const element = await open()
    await wait()
    const root = element.shadowRoot!
    const session = element.caseSession!
    const account = root.querySelectorAll<HTMLElement>(".event-card")[0]
    // A reading of it: the dialog, set on this observation.
    account.querySelector<HTMLElement>("[id$='-reading']")!.click()
    await wait()
    expect((root.getElementById("kind") as HTMLSelectElement).value).toBe("reading")
    expect((root.getElementById("of") as HTMLSelectElement).value).toBe("0")
    // A reading has no reading of its own to offer.
    const reading = [...root.querySelectorAll<HTMLElement>(".event-card")].find(card => card.dataset.kind === "reading")!
    expect(reading.querySelector<HTMLElement>("[id$='-reading']")!.hidden).toBe(true)
    root.querySelectorAll<HTMLElement>(".event-card")[0].querySelector<HTMLElement>("[id$='-presentation']")!.click()
    await wait()
    const shown = session.tracks[0]
    expect(shown.event.sealed).toBe(true)
    const interview = session.interviews.at(-1)!
    expect(interview.shows).toBe(shown.event.id)
    expect(interview.interviewOf).toBe(shown.event.id)
    const transcript = JSON.parse(session.transcriptText(interview)!)
    expect(transcript.segments[0]).toMatchObject({ speaker: "interviewer", shows: { event: shown.event.id } })
    // Shown, it cannot be thawed.
    expect(session.seal(shown, false)).toBe(false)
  })

  it("freezes an event: it says so, takes no edit, cannot be deleted, and comes back when thawed", async () => {
    const element = await open()
    await wait()
    const root = element.shadowRoot!
    const card = () => root.querySelector<HTMLElement>(".event-card")!
    const session = element.caseSession!
    const track = session.tracks[0]
    expect(card().querySelector<HTMLButtonElement>(".event-freeze")!.title).toBe("Freeze this item, so that work resting on it stays true")
    card().querySelector<HTMLButtonElement>(".event-freeze")!.click()
    await wait()
    // Written in the case, so that the freezing outlives the session.
    expect(JSON.parse(session.files(false)[0].content).events[0].sealed).toBe(true)
    expect(card().dataset.sealed).toBe("")
    expect(card().querySelector(".sealed-chip")!.textContent).toBe("Frozen")
    // Nothing can be typed into it, and it says why rather than dropping what was typed.
    expect(element.sightingEditor.hasAttribute("inert")).toBe(true)
    expect(root.getElementById("frozen-note")!.hidden).toBe(false)
    expect(root.getElementById("frozen-text")!.textContent).toContain("frozen")
    // An edit that reaches the session anyway is refused, not written.
    session.keep(track, { ...track.recording!, description: { en: "typed after it was frozen" } } as never)
    expect((track.recording as { description?: unknown }).description).toBeUndefined()
    // And it does not leave the case while it is frozen: what rests on it would be left citing nothing.
    expect(card().querySelector<HTMLButtonElement>(".event-delete")!.disabled).toBe(true)
    expect(parts(element).remove.disabled).toBe(true)
    expect(session.deleteObservation(track)).toEqual({ deleted: false, readings: 0 })
    root.getElementById("thaw")!.click()
    await wait()
    expect(JSON.parse(session.files(false)[0].content).events[0].sealed).toBeUndefined()
    expect(card().dataset.sealed).toBeUndefined()
    expect(element.sightingEditor.hasAttribute("inert")).toBe(false)
    session.keep(track, { ...track.recording!, description: { en: "typed once thawed" } } as never)
    expect((track.recording as { description?: { en: string } }).description!.en).toBe("typed once thawed")
  })

  it("asks before deleting an event beside the bin that was pressed, not in a window at the top of the page", async () => {
    const element = await open()
    await wait()
    const root = element.shadowRoot!
    root.querySelector<HTMLButtonElement>(".event-card .event-delete")!.click()
    await wait()
    const dialog = root.getElementById("dialog") as HTMLDialogElement
    expect(dialog.open).toBe(true)
    expect(dialog.classList.contains("anchored")).toBe(true)
    const anchor = root.querySelector(".event-delete[data-dialog-anchor]")!
    expect(anchor).toBeTruthy()
    expect(anchor.nextElementSibling?.classList.contains("event-more")).toBe(true)
    root.getElementById("cancel")!.click()
    expect(root.querySelector("[data-dialog-anchor]")).toBeNull()
  })

  it("enables Save with Undo for a change made inside the observation editor", async () => {
    const element = await open()
    const root = element.shadowRoot!
    const form = element.sightingEditor.shadowRoot!
    const save = root.querySelector<HTMLButtonElement>("#save-case")!
    const undo = root.querySelector<HTMLButtonElement>("#undo")!
    expect(save.disabled).toBe(true)
    form.getElementById("add-decor-building")!.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    form.getElementById("option-decor-building")!.click()
    await until(() => !undo.disabled)
    expect(undo.disabled).toBe(false)
    expect(save.disabled).toBe(false)
    expect(element.caseSession!.tracks[0].recording!.decor).toHaveLength(1)
  })

  it("offers Save only when the case is not saved, and says nothing else of it in its header", async () => {
    const element = await open()
    const root = element.shadowRoot!
    expect((root.getElementById("save-case") as HTMLButtonElement).disabled).toBe(true)
    expect(root.querySelector(".editor-state")).toBeNull()
    expect(root.getElementById("save-options")).toBeNull()
    const title = root.getElementById("crumb-title")!
    title.textContent = "Changed observation"
    title.dispatchEvent(new Event("input"))
    const save = root.querySelector<HTMLButtonElement>("#save-case")!
    await until(() => !save.disabled)
    expect(save.disabled).toBe(false)
    save.click()
    expect(save.hasAttribute("data-dialog-anchor")).toBe(true)
    expect(root.getElementById("dialog-title")!.hidden).toBe(false)
    expect(parts(element).field("export-recordings").checked).toBe(true)
    root.getElementById("cancel")!.click()
    expect(save.disabled).toBe(false)
  })

  it("adds an event of the type chosen in the dialog: an interview asks whom it was held with, a title and who held it", async () => {
    const element = await open()
    const root = element.shadowRoot!
    const hidden = (id: string) => (root.getElementById(id) as HTMLElement).hidden
    parts(element).add.click()
    expect(hidden("row-source")).toBe(false)
    expect(hidden("row-witness")).toBe(true)
    const kind = root.getElementById("kind") as HTMLSelectElement
    kind.value = "interview"
    kind.dispatchEvent(new Event("change"))
    expect([hidden("row-source"), hidden("row-of"), hidden("row-observer"), hidden("row-witness"), hidden("row-medium"), hidden("row-title"), hidden("row-author")])
      .toEqual([true, true, true, false, false, false, false])
    expect(hidden("row-medium")).toBe(false)
    // The media are fetched when an interview is the kind chosen.
    await wait()
    ;(root.getElementById("medium") as HTMLSelectElement).value = "phone"
    parts(element).field("title").value = "Phone interview"
    parts(element).field("author").value = "BeauJerome"
    parts(element).field("date").value = "2026-10-13"
    await submit(element)
    const [interview] = element.caseSession!.interviews
    expect(interview).toMatchObject({ eventType: "interview", title: "Phone interview", time: "2026-10-13", medium: "phone", by: [{ people: "BeauJerome" }] })
    // Held with the first account, which now has the id the interview names it by.
    expect(interview.interviewOf).toBe(element.caseSession!.tracks[0].event.id)
    expect(interview.interviewOf).toBeTruthy()
    expect(root.getElementById("interview-section")!.hidden).toBe(false)
    expect(element.caseSession!.dirty).toBe(true)
  })

  it("still adds an observation by default, as before", async () => {
    const element = await open()
    parts(element).add.click()
    const root = element.shadowRoot!
    expect((root.getElementById("kind") as HTMLSelectElement).value).toBe("observation")
    expect(element.caseSession!.interviews).toHaveLength(0)
  })

  it("offers items, analysis and file as labelled icons in the header, with items open first", async () => {
    const element = await open(undefined, interviewed())
    const root = element.shadowRoot!
    const tabs = [...root.querySelectorAll<HTMLButtonElement>("#case-tabs .group-tab")]
    expect(tabs.map(tab => tab.getAttribute("aria-controls"))).toEqual(["group-events", "group-analysis", "group-case-file"])
    for (const button of tabs) {
      expect(button.closest(".head-actions")).not.toBeNull()
      expect(button.querySelector("svg")).not.toBeNull()
      expect(button.getAttribute("aria-label")).toBeTruthy()
      expect(button.title).toContain(button.getAttribute("aria-label"))
      expect(button.querySelector("span:not([hidden])")).toBeNull()
    }
    expect(tabs[0].title).toContain(`(${root.getElementById("events-count")!.textContent})`)
    expect(tabs.map(tab => tab.getAttribute("aria-expanded"))).toEqual(["true", "false", "false"])
    expect(root.getElementById("group-analysis")!.hidden).toBe(true)
    const events = root.getElementById("group-events")!
    expect(events.hidden).toBe(false)
    expect(root.getElementById("group-case-file")!.hidden).toBe(true)
    // What is selected is in the events panel, in a container of its own: the recording, then the interview when that is chosen.
    expect(events.contains(root.getElementById("recording"))).toBe(true)
    await choose(element, 1)
    expect(events.contains(root.getElementById("interview-section"))).toBe(true)
    expect(root.getElementById("interview-section")!.hidden).toBe(false)
  })

  it("shows the file instead of the events when its tab is opened, and the event again when the events are", async () => {
    const element = await open(undefined, interviewed())
    const root = element.shadowRoot!
    const [events, , file] = [...root.querySelectorAll<HTMLButtonElement>("#case-tabs .group-tab")]
    file.click()
    expect(root.getElementById("group-events")!.hidden).toBe(true)
    expect(root.getElementById("group-case-file")!.hidden).toBe(false)
    expect(file.getAttribute("aria-expanded")).toBe("true")
    expect(events.getAttribute("aria-expanded")).toBe("false")
    // The file group has what loads, saves and shows the case's file.
    expect(root.getElementById("group-case-file")!.contains(parts(element).exportButton)).toBe(true)
    expect(root.getElementById("import-file")).not.toBeNull()
    expect(root.getElementById("import-url")).not.toBeNull()
    events.click()
    expect(root.getElementById("group-events")!.hidden).toBe(false)
    expect(root.getElementById("group-case-file")!.hidden).toBe(true)
    expect(root.getElementById("recording")!.hidden).toBe(false)
  })

  it("loads a case from an address in the place of the one open, and says so when that is not a case", async () => {
    const element = await open(undefined, interviewed())
    files["https://example.org/other/case.json"] = { id: "Other", events: [{ type: "event", eventType: "sighting", id: "o", title: "Other witness", url: "account.json" }] }
    files["https://example.org/other/account.json"] = account
    files["https://example.org/other/plain.json"] = { version: 5, id: "plain", timeline: { keyframes: [] } }
    const root = element.shadowRoot!
    const load = async (address: string) => {
      const url = root.getElementById("import-url") as HTMLInputElement
      url.value = address
      ;(root.getElementById("import-url-button") as HTMLButtonElement).click()
      await wait(60)
    }
    await load("https://example.org/other/plain.json")
    expect(root.getElementById("case-file-note")!.hidden).toBe(false)
    expect(element.caseSession!.json.id).toBe("X")
    await load("https://example.org/other/case.json")
    expect(element.caseSession!.json.id).toBe("Other")
    expect([...parts(element).select.options].map(option => option.textContent)).toEqual(["Other witness"])
  })

  it("asks before it loads a case over changes not exported, and loads nothing if the author declines", async () => {
    const element = await open(undefined, interviewed())
    files["https://example.org/other/case.json"] = { id: "Other", events: [{ type: "event", eventType: "sighting", id: "o", title: "Other witness", url: "account.json" }] }
    files["https://example.org/other/account.json"] = account
    const root = element.shadowRoot!
    element.shadowRoot!.getElementById("case-heading")!.textContent = "Changed"
    element.shadowRoot!.getElementById("case-heading")!.dispatchEvent(new Event("input", { bubbles: true }))
    ;(root.getElementById("import-url") as HTMLInputElement).value = "https://example.org/other/case.json"
    ;(root.getElementById("import-url-button") as HTMLButtonElement).click()
    await wait(60)
    expect((root.getElementById("dialog") as HTMLDialogElement).open).toBe(true)
    expect(element.caseSession!.json.id).toBe("X")
    ;(root.getElementById("cancel") as HTMLButtonElement).click()
    await wait()
    expect(element.caseSession!.json.id).toBe("X")
  })
})

describe("Sharing from an editor", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  })

  const dialogOf = (root: ShadowRoot) => {
    const dialog = root.getElementById("share-dialog")!.shadowRoot!
    return {
      link: () => (dialog.getElementById("link") as HTMLTextAreaElement).value,
      markup: () => (dialog.getElementById("embed-markup") as HTMLTextAreaElement).value,
      note: dialog.getElementById("note")!
    }
  }

  it("shares the editor on the case at its address, opening on the recording on show, and nothing else", async () => {
    const element = await open("reading.json")
    const root = element.shadowRoot!
    const button = root.getElementById("share-case") as HTMLButtonElement
    expect(button.disabled).toBe(false)
    button.click()
    const dialog = dialogOf(root)
    expect(dialog.link()).toBe(`https://ufoathome.org/edit/?file=${encodeURIComponent("https://example.org/d/case.json")}&track=${encodeURIComponent("https://example.org/d/reading.json")}`)
    expect(dialog.markup()).toContain('<rr0-case-editor src="https://example.org/d/case.json" track="https://example.org/d/reading.json"></rr0-case-editor>')
    expect(dialog.markup()).toContain("rr0-sighting-editor.mjs")
    expect(dialog.markup()).not.toContain("<rr0-sighting ")
    expect(dialog.note.hidden).toBe(true)
  })

  it("shares a recording that is not a case from the recording's own editor", async () => {
    files["https://example.org/d/plain.json"] = { version: 5, id: "plain", timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })))
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(element)
    element.setAttribute("src", "https://example.org/d/plain.json")
    await wait()
    const editorRoot = element.sightingEditor.shadowRoot!
    const button = editorRoot.getElementById("share") as HTMLButtonElement
    expect(button.disabled).toBe(false)
    button.click()
    const dialog = dialogOf(editorRoot)
    expect(dialog.link()).toBe(`https://ufoathome.org/edit/?file=${encodeURIComponent("https://example.org/d/plain.json")}`)
    expect(dialog.markup()).toContain('<rr0-sighting-editor src="https://example.org/d/plain.json"></rr0-sighting-editor>')
  })

  it("cannot share a case that has no address, and says why", async () => {
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(element)
    await wait()
    const button = element.sightingEditor.shadowRoot!.getElementById("share") as HTMLButtonElement
    expect(button.disabled).toBe(true)
    expect(button.title).toContain("address")
  })
})

describe("The observation's editor, in a case or on its own", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  })

  it("leaves its header to the case's for a recording opened alone, which is in a case of its own", async () => {
    files["https://example.org/d/plain.json"] = { version: 5, id: "plain", timeline: { keyframes: [] } }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })))
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    document.body.appendChild(element)
    element.setAttribute("src", "https://example.org/d/plain.json")
    await wait()
    expect(element.sightingEditor.shadowRoot!.getElementById("editor-head")!.hidden).toBe(true)
    expect(element.shadowRoot!.getElementById("case-panel")!.hidden).toBe(false)
    expect((element.shadowRoot!.querySelector(".event-id-row") as HTMLElement).hidden).toBe(false)
  })

  it("leaves its header to the case's, its Undo and Redo where the events before and after were stepped to, beside its title", async () => {
    const element = await open()
    expect(element.sightingEditor.shadowRoot!.getElementById("editor-head")!.hidden).toBe(true)
    const crumbs = element.shadowRoot!.getElementById("event-crumbs")!
    expect(crumbs.querySelector("#history-slot")!.childElementCount).toBe(1)
    expect(element.shadowRoot!.getElementById("previous-event")).toBeNull()
    expect(element.shadowRoot!.getElementById("next-event")).toBeNull()
  })
})

describe("Reading what is edited", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    OpenFiles.clear()
    vi.unstubAllGlobals()
    globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  })

  it("opens the player on the case's address, on the event on show, in a tab of its own, when the page does not switch in place", async () => {
    const element = await open("reading.json")
    const opened = vi.fn()
    vi.stubGlobal("open", opened)
    const button = element.shadowRoot!.getElementById("read-case") as HTMLButtonElement
    expect(button.hidden).toBe(false)
    button.click()
    expect(opened).toHaveBeenCalledWith(`https://ufoathome.org/play/?file=${encodeURIComponent("https://example.org/d/case.json")}&events=reading`, "_blank", "noopener")
    expect(element.hidden).toBe(false)
  })

  it("switches in place to the case's reader, which reads what the editor holds, changes and all, and back to the editor on its pencil", async () => {
    const element = await open("reading.json")
    element.setAttribute(IN_PLACE_ATTRIBUTE, "")
    const session = element.caseSession!
    const track = session.tracks.find(candidate => candidate.url === "https://example.org/d/reading.json")!
    session.keep(track, { ...track.recording!, observer: { title: "Changed here" } } as never)
    const modes: unknown[] = []
    document.addEventListener(MODE_CHANGE_EVENT, event => modes.push((event as CustomEvent).detail))
    const fetched = globalThis.fetch as ReturnType<typeof vi.fn>
    fetched.mockClear()
    ;(element.shadowRoot!.getElementById("read-case") as HTMLButtonElement).click()
    await until(() => element.nextElementSibling !== null && element.hidden)
    const reader = element.nextElementSibling as HTMLElement
    expect(reader.tagName).toBe("RR0-CASE")
    expect(reader.getAttribute("src")).toBe("https://example.org/d/case.json")
    expect(reader.getAttribute("open-events")).toBe("reading")
    expect(element.hidden).toBe(true)
    expect(modes).toEqual([{ mode: "read", src: "https://example.org/d/case.json", track: "https://example.org/d/reading.json" }])
    // What the reader reads is what the editor holds, not what stands at the address: nothing was fetched of what is held.
    expect((await SightingFetch.recording("https://example.org/d/reading.json") as { observer: { title: string } }).observer.title).toBe("Changed here")
    expect(fetched.mock.calls.map(([url]) => url)).not.toContain("https://example.org/d/case.json")
    expect(OpenFiles.changed("https://example.org/d/reading.json")).toBe(true)
    expect(OpenFiles.local("https://example.org/d/case.json")).toBe(false)

    reader.dispatchEvent(new CustomEvent(EDIT_EVENT, { detail: { src: "https://example.org/d/case.json", track: "https://example.org/d/account.json" }, bubbles: true, composed: true, cancelable: true }))
    await until(() => element.nextElementSibling === null && !element.hidden)
    expect(element.nextElementSibling).toBeNull()
    expect(element.hidden).toBe(false)
    expect(modes.at(-1)).toEqual({ mode: "edit" })
    expect(OpenFiles.read("https://example.org/d/reading.json")).toBeUndefined()
    // On the recording the reader asked to edit, the change made before reading still there.
    expect(element.sightingData.observer?.title).not.toBe("Changed here")
    expect((track.recording as { observer: { title: string } }).observer.title).toBe("Changed here")
  })

  it("reads a case started blank, which has no address, beside the page, with nothing to share of it", async () => {
    const element = document.createElement("rr0-case-editor") as CaseEditorElement
    element.setAttribute(IN_PLACE_ATTRIBUTE, "")
    document.body.appendChild(element)
    await element.ready
    const read = element.shadowRoot!.getElementById("read-case") as HTMLButtonElement
    expect(read.hidden).toBe(false)
    // Among the case's actions, in its header.
    expect(read.parentElement).toBe(element.shadowRoot!.getElementById("share-case")!.parentElement)
    expect((element.shadowRoot!.getElementById("share-case") as HTMLButtonElement).disabled).toBe(true)
    read.click()
    await until(() => element.nextElementSibling !== null)
    const reader = element.nextElementSibling as HTMLElement
    expect(reader.tagName).toBe("RR0-CASE")
    expect(OpenFiles.local(reader.getAttribute("src")!)).toBe(true)
  })
})

describe("A file read or edited in place, each half loaded when first asked for", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    OpenFiles.clear()
    vi.unstubAllGlobals()
    globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  })

  it("opens on the reader with no editor, and makes the editor on the same file, on the recording asked, only when the pencil is used", async () => {
    await open()
    document.body.innerHTML = ""
    registerUfoAtHome()
    const element = document.createElement("rr0-ufoathome") as UfoAtHomeElement
    element.setAttribute("src", "https://example.org/d/case.json")
    document.body.appendChild(element)
    await element.ready
    expect(element.firstElementChild?.tagName).toBe("RR0-CASE")
    expect(element.switcher.editorLoaded).toBe(false)
    expect(element.querySelector("rr0-case-editor")).toBeNull()

    element.firstElementChild!.dispatchEvent(new CustomEvent(EDIT_EVENT, { detail: { src: "https://example.org/d/case.json", track: "https://example.org/d/reading.json" }, bubbles: true, composed: true, cancelable: true }))
    await until(() => (element.querySelector("rr0-case-editor") as CaseEditorElement | null)?.caseSession !== undefined)
    const editor = element.querySelector("rr0-case-editor") as CaseEditorElement
    expect(editor).not.toBeNull()
    expect(element.childElementCount).toBe(1)
    expect(editor.getAttribute("src")).toBe("https://example.org/d/case.json")
    expect(editor.getAttribute("track")).toBe("https://example.org/d/reading.json")
    expect(editor.hasAttribute(IN_PLACE_ATTRIBUTE)).toBe(true)
    expect(editor.caseSession?.url).toBe("https://example.org/d/case.json")

    // Its Read goes back to a reader, in the same element: the editor stays, hidden.
    ;(editor.shadowRoot!.getElementById("read-case") as HTMLButtonElement).click()
    await until(() => element.lastElementChild?.tagName === "RR0-CASE" && editor.hidden)
    expect(element.lastElementChild?.tagName).toBe("RR0-CASE")
    expect(editor.hidden).toBe(true)
  })

  it("opens on a blank editor when given no file", async () => {
    registerUfoAtHome()
    const element = document.createElement("rr0-ufoathome") as UfoAtHomeElement
    document.body.appendChild(element)
    await element.ready
    expect(element.firstElementChild?.tagName).toBe("RR0-CASE-EDITOR")
    expect(element.switcher.reading).toBe(false)
  })
})

describe("Opening files in the app", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    OpenFiles.clear()
    vi.unstubAllGlobals()
    globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  })

  const app = async (src?: string): Promise<UfoAtHomeElement> => {
    registerUfoAtHome()
    const element = document.createElement("rr0-ufoathome") as UfoAtHomeElement
    if (src) element.setAttribute("src", src)
    document.body.appendChild(element)
    await element.ready
    return element
  }
  const json = (name: string, content: unknown) => new File([JSON.stringify(content)], name, { type: "application/json" })

  it("opens a case picked from the disk with its observation in the reader when reading, held beside each other with no address", async () => {
    await open()
    document.body.innerHTML = ""
    const element = await app("https://example.org/d/case.json")
    await element.openFiles([json("account.json", account), json("case.json", caseJson())])
    await until(() => /\/local\//.test(element.querySelector("rr0-case")?.getAttribute("src") ?? ""))
    const reader = element.querySelector("rr0-case")!
    const src = reader.getAttribute("src")!
    // The case is the one opened, whichever was picked first; its observation is beside it, held as well.
    expect(src).toMatch(/\/local\/[a-z0-9]+\/case\.json$/)
    expect(OpenFiles.local(src)).toBe(true)
    expect(OpenFiles.read(new URL("account.json", src).href)).toEqual(account)
    // The case also names reading.json, which was not picked.
    await until(() => !!reader.shadowRoot?.querySelector('.event-card[data-kind="observation"]'))
    expect(reader.shadowRoot!.querySelectorAll(".event-card")).toHaveLength(1)
    expect(reader.shadowRoot!.querySelector('.event-card[data-kind="reading"]')).toBeNull()
    expect(element.switcher.editorLoaded).toBe(false)
  })

  it("opens a file picked from the disk in the editor when editing, which then has no address to share", async () => {
    const element = await app()
    const editor = element.querySelector("rr0-case-editor") as CaseEditorElement
    await element.openFiles([json("plain.json", { version: 5, id: "plain", timeline: { keyframes: [] } })])
    await until(() => /\/local\//.test(editor.getAttribute("src") ?? ""))
    expect(editor.getAttribute("src")).toMatch(/\/local\/[a-z0-9]+\/plain\.json$/)
    expect((editor.sightingEditor.shadowRoot!.getElementById("share") as HTMLButtonElement).disabled).toBe(true)
  })

  it("edits, on the pencil, the file read since rather than the one the editor held", async () => {
    await open()
    document.body.innerHTML = ""
    const element = await app()
    const editor = element.querySelector("rr0-case-editor") as CaseEditorElement
    ;(editor.shadowRoot!.getElementById("read-case") as HTMLButtonElement).click()
    await until(() => element.querySelector("rr0-case, rr0-sighting") !== null)
    await element.openAddress("https://example.org/d/case.json")
    await until(() => element.querySelector("rr0-case") !== null)
    element.querySelector("rr0-case")!.dispatchEvent(new CustomEvent(EDIT_EVENT, { detail: { src: "https://example.org/d/case.json" }, bubbles: true, composed: true, cancelable: true }))
    await until(() => editor.caseSession?.url === "https://example.org/d/case.json")
    expect(element.querySelector("rr0-case-editor")).toBe(editor)
    expect(editor.caseSession?.url).toBe("https://example.org/d/case.json")
  })

  /** The app on a blank editor, New offering the starts of the case template served at `url`. */
  const templated = async (starts: unknown[], url = "https://example.org/templates/t.json"): Promise<UfoAtHomeElement> => {
    // The questionnaire its starts name, brought by the template itself.
    const template = { format: 1, id: "t", title: { en: "Start" }, questionnaires: [sightingForm], starts }
    const served = globalThis.fetch
    vi.stubGlobal("fetch", vi.fn(async (asked: string, init?: unknown) => asked === url
      ? { ok: true, json: () => Promise.resolve(structuredClone(template)) }
      : (served as (asked: string, init?: unknown) => Promise<unknown>)(asked, init)))
    registerUfoAtHome()
    const element = document.createElement("rr0-ufoathome") as UfoAtHomeElement
    element.setAttribute("case-template", url)
    document.body.appendChild(element)
    await element.ready
    return element
  }
  const qtStart = { id: "qt", title: { en: "Fill in the questionnaire" }, questionnaires: ["sighting-form"], start: "questionnaire" }

  it("starts a case with a blank observation on New when the page names no case template: no questionnaire", async () => {
    const element = await app()
    const before = element.querySelector("rr0-case-editor") as CaseEditorElement
    ;(element.shadowRoot!.getElementById("new") as HTMLButtonElement).click()
    await until(() => element.querySelector("rr0-case-editor") !== before && element.querySelector("rr0-case-editor") !== null, 3000)
    await wait(200)
    const editor = element.querySelector("rr0-case-editor") as CaseEditorElement
    expect(editor.caseStart).toBeUndefined()
    expect(editor.caseSession!.tracks).toHaveLength(1)
    expect(editor.caseSession!.interviews).toHaveLength(0)
  })

  it("offers the starts of the page's case template on a blank start as on New, and starts the one chosen", async () => {
    const element = await templated([qtStart, { id: "blank", title: { en: "A blank observation" }, description: { en: "No questionnaire." } }])
    // Arrived on the blank editor, the template's starts are offered in place of a blank observation.
    await until(() => element.shadowRoot!.querySelectorAll("#starts button").length === 2, 3000)
    ;(element.shadowRoot!.getElementById("new") as HTMLButtonElement).click()
    await until(() => element.shadowRoot!.querySelectorAll("#starts button").length === 2, 3000)
    const buttons = [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>("#starts button")]
    expect(buttons.map(button => button.textContent)).toEqual(["Fill in the questionnaire", "A blank observationNo questionnaire."])
    buttons[1].click()
    await until(() => (element.querySelector("rr0-case-editor") as CaseEditorElement | null)?.caseStart?.id === "blank", 3000)
    await wait(200)
    expect((element.querySelector("rr0-case-editor") as CaseEditorElement).caseSession!.interviews).toHaveLength(0)
  })

  it("starts a testimony on arriving when the case template offers only that: a case around a blank observation, the witness's questionnaire open on its form, its answers set in the observation", async () => {
    const element = await templated([qtStart], "https://example.org/templates/testimony.json")
    await until(() => (element.querySelector("rr0-case-editor") as CaseEditorElement | null)?.caseSession?.interviews.length === 1, 3000)
    const editor = element.querySelector("rr0-case-editor") as CaseEditorElement
    const session = editor.caseSession!
    const interview = session.interviews[0]
    expect(interview).toMatchObject({ eventType: "interview", medium: "questionnaire", interviewOf: session.tracks[0].event.id })
    const form = editor.shadowRoot!.getElementById("interview") as HTMLElement & { formShown: Promise<void> }
    await until(() => form.shadowRoot!.querySelector('[data-field="Q4"]') !== null, 3000)
    expect(form.shadowRoot!.getElementById("group-form")!.hidden).toBe(false)
    for (const [field, answer] of [["Q3", "2024-03-12"], ["Q4", "21:10:00"], ["Q7", "orange"], ["Q9", "sud-ouest"], ["Q10", "30°"]]) {
      const input = form.shadowRoot!.querySelector<HTMLInputElement>(`[data-field="${field}"] input`)!
      input.value = answer
      input.dispatchEvent(new Event("change"))
      await wait(60)
    }
    ;(form.shadowRoot!.getElementById("form-feed") as HTMLButtonElement).click()
    await until(() => !form.shadowRoot!.getElementById("form-fed")!.hidden, 3000)
    expect(form.shadowRoot!.getElementById("form-fed")!.textContent).toMatch(/^5 /)
    const recording = session.tracks[0].recording as unknown as { time: { value: string, source: { said: { interview: string } } }, timeline: { keyframes: { shapes: { shape: { aim: { value: unknown } } }[] }[] },
      observerTrack: { keyframes: { pose: { headingDeg: { value: number, basis: string } } }[] } }
    expect(recording.time.value).toBe("2024-03-12T21:10:00")
    expect(recording.time.source.said.interview).toBe(interview.id)
    expect(recording.timeline.keyframes[0].shapes[0].shape.aim.value).toEqual({ azimuthDeg: 225, altitudeDeg: 30 })
    // The witness's view is turned there: worked out from their answers, not typed again.
    expect(recording.observerTrack.keyframes[0].pose.headingDeg).toMatchObject({ value: 225, basis: "derived" })
    // The case is written with the questionnaire's file beside it, the answers in it.
    const written = session.files().map(file => file.path)
    expect(written).toContain(`${interview.id}.json`)
  })

  it("keeps a case template the reader picks from a file of theirs, offers it on New, and forgets it", async () => {
    LocalCaseTemplate.forget()
    const element = await app()
    const text = JSON.stringify({ format: 1, id: "mine", title: { en: "My template" }, modules: ["https://cdn.example/m.json"], questionnaires: [sightingForm],
      starts: [qtStart, { id: "blank", title: { en: "A blank observation" } }] })
    element.shadowRoot!.getElementById("template-file")!.dispatchEvent(new CustomEvent("filepick", { detail: { file: new File([text], "mine.json") } }))
    await until(() => LocalCaseTemplate.read() !== undefined, 3000)
    // It names a module: the app's own dialog asks whether to run its code, saying where it would come from.
    await until(() => element.shadowRoot!.getElementById("consent-origins")?.textContent === "https://cdn.example", 3000)
    ;(element.shadowRoot!.getElementById("consent-without") as HTMLButtonElement).click()
    expect([LocalCaseTemplate.read()!.origin, LocalCaseTemplate.read()!.fileName]).toEqual(["file", "mine.json"])
    const said: string[] = []
    await until(() => {
      said.push(element.shadowRoot!.getElementById("status")!.textContent ?? "")
      return /My template/.test(said[said.length - 1])
    }, 3000)
    // Its modules come without their scripts, and it says so.
    expect(said[said.length - 1]).toMatch(/without their scripts/)
    expect(element.shadowRoot!.getElementById("template-now")!.textContent).toBe("My template, from the file mine.json, kept in this browser.")
    ;(element.shadowRoot!.getElementById("new") as HTMLButtonElement).click()
    await until(() => element.shadowRoot!.querySelectorAll("#starts button").length === 2, 3000)
    ;(element.shadowRoot!.getElementById("template-forget") as HTMLButtonElement).click()
    await until(() => element.shadowRoot!.getElementById("template-now")!.textContent === "None: New starts a blank sighting.", 3000)
    expect(LocalCaseTemplate.read()).toBeUndefined()
  })

  it("keeps a case template read at an address of another site, its questionnaires read there too, and runs its modules' code once the reader agrees", async () => {
    LocalCaseTemplate.forget()
    const site = "https://other.example/pack/"
    const template = { format: 1, id: "pack", title: { en: "Pack" }, modules: ["module/ufoathome-module.json"], starts: [{ ...qtStart, questionnaires: ["form/questionnaire.json"] }] }
    const served = globalThis.fetch
    vi.stubGlobal("fetch", vi.fn(async (asked: string, init?: unknown) => asked === `${site}case-template.json`
      ? { ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(template)), json: () => Promise.resolve(structuredClone(template)) }
      : asked === `${site}form/questionnaire.json` ? { ok: true, status: 200, json: () => Promise.resolve({ ...structuredClone(sightingForm), id: "pack-form" }) }
      : (served as (asked: string, init?: unknown) => Promise<unknown>)(asked, init)))
    const element = await app()
    element.shadowRoot!.getElementById("template-file")!.dispatchEvent(new CustomEvent("filepick", { detail: { url: `${site}case-template.json` } }))
    await until(() => element.shadowRoot!.getElementById("consent-origins")?.textContent === "https://other.example", 3000)
    ;(element.shadowRoot!.getElementById("consent-run") as HTMLButtonElement).click()
    await until(() => ModuleConsent.granted("https://other.example/pack/module/ufoathome-module.json"), 3000)
    const kept = LocalCaseTemplate.read()!
    expect([kept.origin, kept.url, kept.starts[0].questionnaires]).toEqual(["address", `${site}case-template.json`, [`${site}form/questionnaire.json`]])
    expect((await QuestionnaireTemplates.load(`${site}form/questionnaire.json`))?.id).toBe("pack-form")
    await until(() => /Pack, read at https:\/\/other\.example\/pack\/case-template\.json/.test(element.shadowRoot!.getElementById("template-now")!.textContent ?? ""), 3000)
    // Forgotten, it takes the agreement to its site with it: nothing else the reader keeps comes from there.
    ;(element.shadowRoot!.getElementById("template-forget") as HTMLButtonElement).click()
    await until(() => !ModuleConsent.granted("https://other.example/x.json"), 3000)
    expect(LocalCaseTemplate.read()).toBeUndefined()
  })

  it("says nothing was picked that could be opened when no file is a reconstruction", async () => {
    const element = await app()
    await element.openFiles([new File(["not json"], "notes.txt")])
    expect(element.shadowRoot!.getElementById("status")!.hidden).toBe(false)
  })
})
