import { describe, expect, it, afterEach, beforeAll, vi } from "vitest"
import { register, ELEMENT_NAME, SightingEditorElement } from "../../src/component/SightingEditorElement.js"
import type { NarrativeDraft, NarrativeRequest } from "../../src/engine/narrative/NarrativeProvider.js"
import { NarrativeError } from "../../src/engine/narrative/NarrativeError.js"
import { sightingEditorMessages_en } from "../../src/component/messages/SightingEditorMessages_en.js"

register()

/**
 * Its own file rather than another describe in SightingEditorElement.test.ts, for the same reason
 * the ground-elevation one is: it mocks a source registry, and a vi.mock is module-scoped.
 *
 * What it guards is the rule that makes drafting safe to leave on direct application — a
 * correction restates the whole recording, including everything it was not asked about, and only
 * what actually moved may be written. See DraftPatch, and NarrativeProvider on why a draft carries
 * its quotes with it.
 */
let asked: NarrativeRequest[] = []
let answer: (request: NarrativeRequest) => Promise<NarrativeDraft> = () =>
  Promise.reject(new NarrativeError("malformed"))

vi.mock("../../src/modules/providers/narrative/narrativeSources.js", () => ({
  NARRATIVE_SOURCES: [
    {
      id: "test-narrative",
      name: "Test reader",
      credit: "test",
      creditUrl: "https://example.org",
      create: () => ({
        settings: [
          { id: "key", kind: "secret", label: { en: "Test key", fr: "Clé de test" }, required: true, remembered: "credential" },
          {
            id: "model", kind: "choice", label: "Model", remembered: "preference",
            choices: [{ value: "small", label: "Small" }, { value: "large", label: "Large" }]
          }
        ],
        draft: (request: NarrativeRequest) => {
          asked.push(request)
          return answer(request)
        }
      })
    }
  ]
}))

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

beforeAll(() => {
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
  globalThis.fetch = vi.fn().mockResolvedValue({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) }) as typeof fetch
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver
})
async function mount(): Promise<SightingEditorElement> {
  const element = document.createElement(ELEMENT_NAME) as SightingEditorElement
  document.body.appendChild(element)
  asked = []
  await element.ready
  return element
}

function field<T extends HTMLElement>(element: SightingEditorElement, id: string): T {
  return element.shadowRoot!.getElementById(id) as T
}

function type(element: SightingEditorElement, id: string, value: string): void {
  const input = field<HTMLInputElement | HTMLTextAreaElement>(element, id)
  input.value = value
  // Dispatched, not just assigned: the button enables itself off these events (see
  // syncNarrativeEnabled), and a disabled button ignores click(), so a test that only assigned
  // would press nothing and prove nothing.
  input.dispatchEvent(new Event("input"))
}

/** Types an account and a key, then presses the button — the whole gesture, since none of it works
 * without the other parts. */
async function draft(element: SightingEditorElement, ask: string, key = "sk-test"): Promise<void> {
  type(element, "description", ask)
  type(element, "narrative-key", key)
  field<HTMLButtonElement>(element, "narrative-draft").click()
  await new Promise(resolve => setTimeout(resolve, 0))
}

afterEach(() => {
  document.body.replaceChildren()
  localStorage.clear()
  SightingEditorElement.forgetCredentials()
  answer = () => Promise.reject(new NarrativeError("malformed"))
})

describe("SightingEditorElement drafting from an account", () => {
  it("writes what a first draft states into the editor", async () => {
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { id: "valensole", durationSeconds: 270, time: "1965-07-01" },
      claims: [{ path: "time", basis: "stated" as const, rationale: "le 1er juillet 1965" }],
      gaps: ["the account gives no heading"]
    })

    await draft(element, "Maurice Masse, 1er juillet 1965, 4 minutes 30.")

    expect(element.sightingData.id).toBe("valensole")
    expect(element.sightingData.durationSeconds).toBe(270)
    // Wrapped, because the claim gave that value a rationale — the file says where it came from.
    expect(element.sightingData.time).toMatchObject({ value: "1965-07-01", rationale: "le 1er juillet 1965" })
  })

  it("never writes the account back over itself", async () => {
    // The field the reader typed into is the one field a draft may not touch: it is what the observer
    // said, and it does not change because somebody read it. Stripped rather than trusted absent.
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { id: "valensole", description: "A summary of the reconstruction." },
      claims: [],
      gaps: []
    })

    await draft(element, "Maurice Masse, 1er juillet 1965.")

    expect(field<HTMLTextAreaElement>(element, "description").value).toBe("Maurice Masse, 1er juillet 1965.")
    expect(element.sightingData.description).toBe("Maurice Masse, 1er juillet 1965.")
    expect(element.sightingData.id).toBe("valensole")
  })

  it("leaves alone what the account is silent about", async () => {
    // A place geocoded by hand is not in a account, so no reading of one may take it away.
    const element = await mount()
    type(element, "lat", "43.837")
    type(element, "lng", "5.993")
    answer = () => Promise.resolve({ recording: { id: "valensole" }, claims: [], gaps: [] })

    await draft(element, "The account.")

    expect(element.sightingData.place?.locations?.[0]).toMatchObject({ lat: 43.837, lng: 5.993 })
    expect(element.sightingData.id).toBe("valensole")
  })

  it("reads the account whole every time, with no conversation behind it", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "a" }, claims: [], gaps: [] })
    await draft(element, "The account.")
    answer = () => Promise.resolve({ recording: { id: "b" }, claims: [], gaps: [] })
    await draft(element, "The account, reworded.")

    expect(asked.map(request => request.ask)).toEqual(["The account.", "The account, reworded."])
    // What is already settled goes along, so a draft does not overrule a geocoded place or a
    // chosen instrument — see NarrativeRequest.current.
    expect(asked[1].current?.id).toBe("a")
  })

  it("sends the author's note beside the account, and never saves it", async () => {
    // Directions to the assistant are not testimony: they go with the ask, and nowhere in the file.
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "a" }, claims: [], gaps: [] })
    type(element, "narrative-note", "The PDF is the second witness's questionnaire.")
    await draft(element, "The account.")

    expect(asked[0].ask).toBe("The account.")
    expect(asked[0].note).toBe("The PDF is the second witness's questionnaire.")
    expect(JSON.stringify(element.sightingData)).not.toContain("second witness")
  })

  it("drafts from the documents alone, sends them named, and takes the account from them", async () => {
    // No account typed: the documents hold it, so the draft's description (the observer's words,
    // copied from them) is the one it may write.
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { id: "valensole", description: "J'ai vu un engin dans mon champ." }, claims: [], gaps: []
    })
    const report = new File(["Rapport de gendarmerie"], "report.txt", { type: "text/plain" })
    const sheet = new File(["{}"], "notes.json", { type: "application/json" })
    field(element, "narrative-attachments").dispatchEvent(
      new CustomEvent("filepick", { detail: { file: report, files: [report, sheet] } }))
    await new Promise(resolve => setTimeout(resolve, 0))

    // A type a draft cannot read is said, and left out.
    expect(field(element, "narrative-status").textContent).toContain("notes.json")
    expect(field(element, "narrative-attachment-list").textContent).toContain("report.txt")
    type(element, "narrative-key", "sk-test")
    expect(field<HTMLButtonElement>(element, "narrative-draft").disabled).toBe(false)
    field<HTMLButtonElement>(element, "narrative-draft").click()
    // Reading the files' bytes takes more than one turn of the loop.
    await vi.waitFor(() => expect(element.sightingData.description).toBe("J'ai vu un engin dans mon champ."))

    expect(asked[0].ask).toBe("")
    expect(asked[0].attachments).toEqual([
      { name: "report.txt", mediaType: "text/plain", data: btoa("Rapport de gendarmerie") }
    ])
  })

  it("hands a page given by its address to the provider to read, and shows it as a chip", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "case" }, claims: [], gaps: [] })
    field(element, "narrative-attachments").dispatchEvent(
      new CustomEvent("filepick", { detail: { url: "https://www.example.org/fr/cas/2026-09-51804" } }))

    expect(field(element, "narrative-attachment-list").textContent).toContain("example.org › 2026-09-51804")
    type(element, "narrative-key", "sk-test")
    field<HTMLButtonElement>(element, "narrative-draft").click()
    await vi.waitFor(() => expect(asked).toHaveLength(1))

    expect(asked[0].pages).toEqual(["https://www.example.org/fr/cas/2026-09-51804"])
  })

  it("sends a page the site's reader reads as a document, and the PDFs it links to as pages", async () => {
    // A case page closed to the assistant's reader (robots.txt) is read by the site's relay instead; its documents stay open.
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "case" }, claims: [], gaps: [] })
    const page = "https://www.cnes-geipan.fr/fr/cas/2026-04-51742"
    const pdf = "https://www.cnes-geipan.fr/sites/default/files/report.pdf"
    const relayed = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      url: page, title: "VERNOIL (49) 07.04.2026", text: "Date d'observation 07/04/2026",
      documents: [{ url: pdf, label: "Compte rendu", kind: "pdf" }, { url: "https://www.cnes-geipan.fr/sites/default/files/a.jpg", label: "Photo", kind: "image" }]
    }), { headers: { "content-type": "application/json" } }))
    globalThis.fetch = relayed as typeof fetch
    field(element, "narrative-attachments").dispatchEvent(new CustomEvent("filepick", { detail: { url: page } }))
    type(element, "narrative-key", "sk-test")
    field<HTMLButtonElement>(element, "narrative-draft").click()
    await vi.waitFor(() => expect(asked).toHaveLength(1))

    expect(relayed.mock.calls[0][0]).toBe(`/api/read-page?url=${encodeURIComponent(page)}`)
    expect(asked[0].pages).toEqual([pdf])
    expect(asked[0].attachments).toHaveLength(1)
    expect(asked[0].attachments![0]).toMatchObject({ name: page, mediaType: "text/plain" })
    const text = new TextDecoder().decode(Uint8Array.from(atob(asked[0].attachments![0].data), c => c.charCodeAt(0)))
    expect(text).toContain("Date d'observation 07/04/2026")
    expect(text).toContain("- Photo (image): https://www.cnes-geipan.fr/sites/default/files/a.jpg")
  })

  it("names the observation after the case page it read, before the title the assistant gives", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ title: "Vernoil-le-Fourrier (49), 7 April 2026", recording: { id: "case" }, claims: [], gaps: [] })
    const page = "https://www.cnes-geipan.fr/fr/cas/2026-04-51742"
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      url: page, title: "VERNOIL-LE-FOURRIER (49) 07.04.2026 | GEIPAN", text: "Classification A", documents: []
    }), { headers: { "content-type": "application/json" } })) as typeof fetch
    const titles: string[] = []
    element.addEventListener("narrativetitle", event => titles.push((event as CustomEvent<{ title: string }>).detail.title))
    field(element, "narrative-attachments").dispatchEvent(new CustomEvent("filepick", { detail: { url: page } }))
    type(element, "narrative-key", "sk-test")
    field<HTMLButtonElement>(element, "narrative-draft").click()
    await vi.waitFor(() => expect(titles).toHaveLength(1))

    expect(titles).toEqual(["VERNOIL-LE-FOURRIER (49) 07.04.2026"])
  })

  it("does not draft from a page the site's reader could not read when there is nothing else, and says why as an error", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "case" }, claims: [], gaps: [] })
    const page = "https://www.cnes-geipan.fr/fr/cas/2026-04-51742?page=42"
    globalThis.fetch = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ error: "the site did not answer in time" }),
      { status: 504, headers: { "content-type": "application/json" } }))) as typeof fetch
    field(element, "narrative-attachments").dispatchEvent(new CustomEvent("filepick", { detail: { url: page } }))
    type(element, "narrative-key", "sk-test")
    field<HTMLButtonElement>(element, "narrative-draft").click()
    const status = field(element, "narrative-status")
    await vi.waitFor(() => expect(status.classList.contains("error")).toBe(true))

    expect(asked).toHaveLength(0)
    expect(status.textContent).toBe(sightingEditorMessages_en.narrativePageUnread
      .replace("{pages}", "cnes-geipan.fr › 2026-04-51742")
      .replace("{reason}", sightingEditorMessages_en.narrativeUnreadReasons.timeout.replace("{status}", "504")))
    expect(field<HTMLButtonElement>(element, "narrative-draft").disabled).toBe(false)
  })

  it("drafts from what else there is when a page could not be read, and says so beside the result", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "case" }, claims: [], gaps: [] })
    globalThis.fetch = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ error: "the site answered 503" }),
      { status: 502, headers: { "content-type": "application/json" } }))) as typeof fetch
    field(element, "narrative-attachments").dispatchEvent(new CustomEvent("filepick", { detail: { url: "https://www.cnes-geipan.fr/fr/cas/1" } }))
    await draft(element, "The account.")
    await vi.waitFor(() => expect(asked).toHaveLength(1))
    const unread = await vi.waitFor(() => {
      const line = field(element, "narrative-status").querySelector(".unread")
      expect(line).not.toBeNull()
      return line!
    })

    expect(unread.textContent).toContain(sightingEditorMessages_en.narrativeUnreadReasons.site.replace("{status}", "502"))
  })

  it("does not call a page closed when the site's reader read it", async () => {
    const element = await mount()
    const page = "https://www.cnes-geipan.fr/fr/cas/2026-04-51742?page=42"
    answer = () => Promise.resolve({ recording: { id: "case" }, claims: [], gaps: [], closedPages: ["https://www.cnes-geipan.fr/fr/cas/2026-04-51742"] })
    globalThis.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ url: page, text: "Le cas", documents: [] }),
      { headers: { "content-type": "application/json" } })) as typeof fetch
    field(element, "narrative-attachments").dispatchEvent(new CustomEvent("filepick", { detail: { url: page } }))
    type(element, "narrative-key", "sk-test")
    field<HTMLButtonElement>(element, "narrative-draft").click()
    await vi.waitFor(() => expect(field(element, "narrative-status").textContent)
      .toMatch(new RegExp(`fields written|${sightingEditorMessages_en.narrativeUnchanged}`)))

    expect(field(element, "narrative-status").textContent).not.toContain("robots")
  })

  it("says which pages the assistant's reader was refused, and how to get past it", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "case" }, claims: [], gaps: [], closedPages: ["https://www.example.org/fr/cas/2026-09-51804"] })
    await draft(element, "The account.")

    expect(field(element, "narrative-status").textContent).toContain(sightingEditorMessages_en.narrativePagesClosed
      .replace("{pages}", "example.org › 2026-09-51804"))
  })

  it("writes the source a value rests on into the recording, beside its basis", async () => {
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { durationSeconds: 270 },
      claims: [{
        path: "durationSeconds", basis: "stated" as const, rationale: "4 minutes 30",
        source: { document: "report.pdf", at: "p. 2" }
      }],
      gaps: []
    })
    await draft(element, "The account.")

    expect(element.sightingData.durationSeconds).toMatchObject({
      value: 270, rationale: "4 minutes 30", source: { document: "report.pdf", at: "p. 2" }
    })
  })

  it("groups the report by basis, guesses first, and marks what nothing could settle", async () => {
    // What was guessed is what an author has to go and check; burying it among forty quoted values
    // is how it stops being checked.
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { time: "1974", durationSeconds: 120, utcOffsetHours: 1 },
      claims: [
        { path: "time", basis: "stated" as const, rationale: "lundi 20 mai 1974" },
        { path: "durationSeconds", basis: "assumed" as const, rationale: "\"quelques mn\" gives no number" },
        { path: "utcOffsetHours", basis: "derived" as const, rationale: "France had no summer time in 1974" }
      ],
      gaps: ["nothing bears on the phenomenon's colour"]
    })

    await draft(element, "The account.")
    const report = field(element, "narrative-report")

    expect(report.hidden).toBe(false)
    expect([...report.querySelectorAll("h4")].map(h => h.textContent)).toEqual([
      sightingEditorMessages_en.narrativeAssumed,
      sightingEditorMessages_en.narrativeDerived,
      sightingEditorMessages_en.narrativeStated,
      sightingEditorMessages_en.narrativeGaps
    ])
    expect([...report.querySelectorAll(".claim code")].map(c => c.textContent))
      .toEqual(["durationSeconds", "utcOffsetHours", "time"])
    // A quotation for a quotation, plain text for a piece of reasoning.
    expect(report.querySelector(".claim.stated q")?.textContent).toBe("lundi 20 mai 1974")
    expect(report.querySelector(".claim.assumed q")).toBeNull()
    expect(report.querySelector(".gaps li")?.textContent).toBe("nothing bears on the phenomenon's colour")
  })

  it("writes each basis into the recording, so the file says which values were guessed", async () => {
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { durationSeconds: 120, utcOffsetHours: 1, id: "landevennec" },
      claims: [
        { path: "durationSeconds", basis: "assumed" as const, rationale: "\"quelques mn\" gives no number" },
        { path: "utcOffsetHours", basis: "derived" as const, rationale: "France had no summer time in 1974" },
        { path: "id", basis: "stated" as const, rationale: "boulanger à Landévennec" }
      ],
      gaps: []
    })

    await draft(element, "The account.")
    const written = element.sightingData as unknown as Record<string, unknown>

    expect(written.durationSeconds).toEqual({
      value: 120, basis: "assumed", rationale: "\"quelques mn\" gives no number"
    })
    expect(written.utcOffsetHours).toEqual({
      value: 1, basis: "derived", rationale: "France had no summer time in 1974"
    })
    // A stated value keeps its rationale, which is the account's own words, but not a "basis" that
    // is already the default.
    expect(written.id).toEqual({ value: "landevennec", rationale: "boulanger à Landévennec" })
  })

  it("lets a guess expire the moment the author types over it", async () => {
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { durationSeconds: 120 },
      claims: [{ path: "durationSeconds", basis: "assumed" as const, rationale: "no number given" }],
      gaps: []
    })
    await draft(element, "The account.")

    type(element, "durationSeconds", "300")

    // Theirs now: crediting an author's own duration to a machine that guessed a different one is
    // the confusion this whole mechanism exists to prevent.
    expect(element.sightingData.durationSeconds).toBe(300)
  })

  it("lets the time zone decide the offset, ignoring one a draft states", async () => {
    // Not account and not a reading of one: it is what that zone's own rules give at that date,
    // and the editor reads them out of the platform's IANA database. France ran no summer time
    // between 1945 and 1976, so May 1974 in Brittany is +1 however confidently a draft says +2.
    const element = await mount()
    answer = () => Promise.resolve({
      recording: {
        time: "1974-05-20T19:00",
        timeZone: "Europe/Paris",
        utcOffsetHours: 2
      },
      claims: [{ path: "timeZone", basis: "derived" as const, rationale: "Bretagne, France" }],
      gaps: []
    })

    await draft(element, "The account.")

    // Wrapped, because the claim gave the zone a rationale — see Provenance.
    expect(element.sightingData.timeZone).toMatchObject({ value: "Europe/Paris" })
    // The offset is bare: the software worked it out, so there is nobody to credit it to.
    expect(element.sightingData.utcOffsetHours).toBe(1)
  })

  it("keeps an offset a draft states when it named no zone to derive one from", async () => {
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { time: "1974", utcOffsetHours: 2 },
      claims: [],
      gaps: []
    })

    await draft(element, "The account.")

    expect(element.sightingData.utcOffsetHours).toBe(2)
  })

  it("says when the account yielded nothing, rather than leaving the reader guessing", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: {}, claims: [], gaps: ["nothing datable here"] })

    await draft(element, "Something went past.")

    expect(field(element, "narrative-status").textContent).toBe(sightingEditorMessages_en.narrativeUnchanged)
  })

  it("says which of the failures happened, since their remedies differ", async () => {
    const element = await mount()
    answer = () => Promise.reject(new NarrativeError("credential"))
    await draft(element, "The account.")
    expect(field(element, "narrative-status").textContent)
      .toBe(sightingEditorMessages_en.narrativeErrorCredential)

    answer = () => Promise.reject(new NarrativeError("rate-limited"))
    await draft(element, "The account.")
    expect(field(element, "narrative-status").textContent)
      .toBe(sightingEditorMessages_en.narrativeErrorRateLimited)
  })

  it("says nothing when the reader stopped it themselves", async () => {
    const element = await mount()
    answer = () => Promise.reject(new NarrativeError("cancelled"))

    await draft(element, "The account.")

    expect(field(element, "narrative-status").textContent).toBe("")
  })

  it("does nothing at all on an empty account", async () => {
    const element = await mount()

    await draft(element, "   ")

    expect(asked).toEqual([])
  })

  it("offers the button only when pressing it would do something, and says what is missing", async () => {
    // A button that silently does nothing is worse than a disabled one: a reader who forgot the key
    // cannot tell a missing field from a broken feature.
    const element = await mount()
    const button = field<HTMLButtonElement>(element, "narrative-draft")

    expect(button.disabled).toBe(true)
    expect(button.title).toBe(sightingEditorMessages_en.narrativeNeedsSetting
      .replace("{setting}", "Test key").replace("{source}", "Test reader"))

    type(element, "narrative-key", "sk-test")
    expect(button.disabled).toBe(true)
    expect(button.title).toBe(sightingEditorMessages_en.narrativeNeedsAsk)

    type(element, "description", "The account.")
    expect(button.disabled).toBe(false)
    expect(button.title).toBe("")
  })

  it("renders the settings the provider declares, and sends what the reader gave them", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "a" }, claims: [], gaps: [] })

    expect(field<HTMLSelectElement>(element, "narrative-model").value).toBe("small")
    const model = field<HTMLSelectElement>(element, "narrative-model")
    model.value = "large"
    model.dispatchEvent(new Event("change"))
    await draft(element, "The account.")

    expect(asked.at(-1)?.settings).toEqual({ key: "sk-test", model: "large" })
  })

  it("keeps a preference without being asked, and restores it", async () => {
    const element = await mount()
    const model = field<HTMLSelectElement>(element, "narrative-model")
    model.value = "large"
    model.dispatchEvent(new Event("change"))

    expect(localStorage.getItem("rr0-sighting-editor.narrative.test-narrative.model")).toBe("large")
    expect(field<HTMLSelectElement>(await mount(), "narrative-model").value).toBe("large")
  })

  it("says an identification it read was not added when the observation is in no case to add it to", async () => {
    const element = await mount()
    answer = () => Promise.resolve({
      recording: { id: "a" }, claims: [], gaps: [], readings: [{ title: "An airliner", interpretation: { bodies: [] } }]
    })

    await draft(element, "The account.")

    expect(field(element, "narrative-report").textContent).toContain("An airliner")
    expect(field(element, "narrative-report").textContent).toMatch(/not added|non ajoutées/)
  })

  it("hands the draft's title to the case it is in", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ title: "Vernoil-le-Fourrier (49), 7 April 2026", recording: { id: "a" }, claims: [], gaps: [] })
    const titles: string[] = []
    element.addEventListener("narrativetitle", event => titles.push((event as CustomEvent<{ title: string }>).detail.title))

    await draft(element, "The account.")

    expect(titles).toEqual(["Vernoil-le-Fourrier (49), 7 April 2026"])
  })

  it("stays available after a draft, since the account is still there to be reworded", async () => {
    const element = await mount()
    answer = () => Promise.resolve({ recording: { id: "a" }, claims: [], gaps: [] })

    await draft(element, "The account.")

    expect(field<HTMLButtonElement>(element, "narrative-draft").disabled).toBe(false)
  })

  it("keeps the key for the page only, never in the browser, and clears what an earlier version stored", async () => {
    // Whatever else runs on this origin could read the browser's storage: a credential is not kept there.
    const stored = "rr0-sighting-editor.narrative.test-narrative.key"
    localStorage.setItem(stored, "sk-old")
    localStorage.setItem("rr0-sighting-editor.narrative-key", "sk-older")
    const element = await mount()

    expect(field<HTMLInputElement>(element, "narrative-key").value).toBe("")
    expect(localStorage.getItem(stored)).toBeNull()
    expect(localStorage.getItem("rr0-sighting-editor.narrative-key")).toBeNull()

    type(element, "narrative-key", "sk-test")
    expect(localStorage.getItem(stored)).toBeNull()
    expect(field<HTMLInputElement>(await mount(), "narrative-key").value).toBe("sk-test")
  })

  it("credits the provider it drafts with, on the picker that names it", async () => {
    const element = await mount()
    const row = field(element, "narrative-source-row")

    expect(row.querySelector("select")?.value).toBe("test-narrative")
    const credit = row.querySelector<HTMLAnchorElement>(".source-credit")!
    expect(credit.textContent).toBe("test")
    expect(credit.href).toBe("https://example.org/")
  })
})
