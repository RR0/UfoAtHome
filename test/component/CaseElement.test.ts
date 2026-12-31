import { beforeAll, describe, expect, it, afterEach, vi } from "vitest"

import { register, CASE_ELEMENT_NAME } from "../../src/component/CaseElement.js"
import type { CaseElement } from "../../src/component/CaseElement.js"
import { SightingAssessments } from "../../src/component/SightingAssessments.js"
import { ReportedBeings } from "../../src/engine/interpretation/ReportedBeings.js"

// The case reader wraps the player, which mounts a scene: the renderer, the 2D context and the
// observers jsdom lacks are stubbed exactly as the player's own tests stub them.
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


register()

const account = { version: 5, id: "qb", observer: { title: "Q. B." }, timeline: { keyframes: [{ t: 0, shapes: [{ sourceId: "ufo", shape: {
    kind: "oval", bounds: { x: 10, y: 10, width: 10, height: 10 }, color: "#fff", angle: 0, transparency: 0, haloScale: 0, selected: false
  } }] }] } }
const caseJson = {
  id: "Case", title: "Saint-Lô", summary: { en: "A night in Normandy." },
  events: [
    { type: "event", eventType: "sighting", id: "qb", time: "2026-08-11 02:30", title: "Q. B.", url: "observer.json" },
    { type: "event", eventType: "sighting", id: "reading", interpretationOf: "qb", time: "2026-09-01", title: { en: "A balloon" },
      by: [{ people: "CousynAntoine" }, { org: "GEIPAN" }], url: "reading.json" },
    { type: "event", eventType: "interview", id: "i1", interviewOf: "qb", time: "2026-10-13", title: { en: "Interview of Q. B." }, url: "interview.json" }
  ]
}

const files: Record<string, unknown> = {}
const mount = async (src = "case.json", attributes: Record<string, string> = {}): Promise<CaseElement> => {
  files[new URL("case.json", location.href).href] = caseJson
  files[new URL("observer.json", location.href).href] = account
  files[new URL("reading.json", location.href).href] = { ...account, id: "reading", tags: ["interpretation"], interpretation: { title: { en: "A balloon" }, bodies: [] } }
  files[new URL("interview.json", location.href).href] = {
    version: 1, id: "i1", language: "en", interviewOf: "qb", speakers: { witness: { role: "witness", title: "Q. B." } },
    segments: [
      { speaker: "witness", start: 0, end: 5, text: "It came from the north.", refs: [{ at: 1 }] },
      { speaker: "witness", start: 6, end: 9, text: "And it spiralled down." }
    ]
  }
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
    ok: true, status: 200, json: () => Promise.resolve(files[url]), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0))
  })))
  const element = document.createElement(CASE_ELEMENT_NAME) as CaseElement
  element.setAttribute("src", src)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  document.body.appendChild(element)
  // Waited for, not timed: the words are a chunk of their own, and a cold runner takes its time over the first import.
  for (let left = 400; left > 0 && element.shadowRoot!.getElementById("case-title")!.textContent === ""; left--) {
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  return element
}

describe("<rr0-case>, a case read", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  it("says what the case is and lists what it holds, in the order of time", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    expect(root.getElementById("case-title")!.textContent).toBe("Saint-Lô")
    expect(root.getElementById("case-id")!.textContent).toBe("Case")
    expect(root.querySelector(".open-heading .crumb-by")!.textContent).toContain("Q. B.")
    expect(root.querySelector(".open-heading .kind-pill")!.getAttribute("data-kind")).toBe("observation")
    // On the player's own row, beside its buttons, and under a heading of its own that tells it from the list.
    expect(root.querySelector(".open-heading")!.closest("rr0-sighting > [slot=case-item-title]")).not.toBeNull()
    expect(root.getElementById("render-heading")!.textContent).not.toBe("")
    expect(root.querySelector("[contenteditable]")).toBeNull()
    expect(root.getElementById("case-summary")!.textContent).toBe("A night in Normandy.")
    const cards = [...root.querySelectorAll<HTMLElement>(".event-card")]
    expect(cards.map(card => card.dataset.kind)).toEqual(["observation", "reading", "interview"])
    expect(cards.map(card => card.querySelector(".event-open")!.textContent)).toEqual(["Q. B.", "A balloon", "Interview of Q. B."])
    // Nothing of the editor's: no removal, no padlock, no clone.
    expect(root.querySelector(".event-delete")).toBeNull()
    expect(root.querySelector(".event-freeze")).toBeNull()
  })

  it("filters cards before grouping and search without changing the open player or the original indices", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const filter = root.getElementById("event-filter")!
    const chip = (kind: string) => filter.querySelector<HTMLButtonElement>(`[data-kind="${kind}"]`)!
    const cards = () => [...root.querySelectorAll<HTMLElement>(".event-card:not([hidden])")].map(card => card.dataset.kind)
    expect(filter.hidden).toBe(false)
    expect([...filter.querySelectorAll(".filter-count")].map(count => count.textContent)).toEqual(["1", "1", "1"])
    const player = element.player
    const group = root.getElementById("group-readings")!
    if (group.getAttribute("aria-pressed") !== "true") group.click()
    chip("observation").click()
    expect(cards()).toEqual(["reading", "interview"])
    expect(chip("observation").getAttribute("aria-pressed")).toBe("false")
    expect(element.player).toBe(player)
    const search = root.getElementById("events-search") as HTMLInputElement
    search.value = "balloon"
    search.dispatchEvent(new Event("input"))
    expect(cards()).toEqual(["reading"])
    chip("interview").click()
    chip("reading").click()
    expect(chip("reading").getAttribute("aria-pressed")).toBe("true")
    root.querySelector<HTMLButtonElement>(".event-open")!.click()
    expect(element.player!.getAttribute("interpretation")).toBe(new URL("reading.json", location.href).href)
    group.click()
    chip("observation").click()
    search.value = ""
    search.dispatchEvent(new Event("input"))
    expect(cards()).toEqual(["observation", "reading"])
  })

  it("keeps in its history only the events that hold every word typed, whatever their case or accents, and says when none does", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const search = root.getElementById("events-search") as HTMLInputElement
    const shown = () => [...root.querySelectorAll<HTMLElement>(".event-card")].filter(card => !card.hidden).map(card => card.querySelector(".event-open")!.textContent)
    const type = (text: string) => {
      search.value = text
      search.dispatchEvent(new Event("input"))
    }
    expect(search.placeholder).not.toBe("")
    type("BALLOON")
    expect(shown()).toEqual(["A balloon"])
    // Every word, wherever on the card: its title, and what it names (the observation names the interview it was told in).
    type("q. b. interview")
    expect(shown()).toEqual(["Q. B.", "Interview of Q. B."])
    type("lanterne")
    expect(shown()).toEqual([])
    expect(root.getElementById("events-none")!.hidden).toBe(false)
    type("")
    expect(shown()).toEqual(["Q. B.", "A balloon", "Interview of Q. B."])
    expect(root.getElementById("events-none")!.hidden).toBe(true)
  })

  // Braine-le-Comte's six readings, undated, were listed before the three accounts they read.
  it("lists a reading nobody dated after the account it reads, never before it", async () => {
    const [sighting, reading, interview] = caseJson.events
    const undated = { ...reading, time: undefined }
    caseJson.events = [undated, sighting, interview] as typeof caseJson.events
    try {
      const element = await mount()
      const cards = [...element.shadowRoot!.querySelectorAll<HTMLElement>(".event-card")]
      expect(cards.map(card => card.dataset.kind)).toEqual(["observation", "reading", "interview"])
    } finally {
      caseJson.events = [sighting, reading, interview]
    }
  })

  it("edits the case itself from its own pencil, whatever is open below", async () => {
    const element = await mount()
    const opened = vi.spyOn(window, "open").mockReturnValue(null)
    ;(element.shadowRoot!.getElementById("edit") as HTMLButtonElement).click()
    const where = new URL(opened.mock.calls[0][0] as string)
    expect(where.pathname).toBe("/edit/")
    expect(where.searchParams.get("file")).toMatch(/case.*\.json$/)
    // No event named: the editor opens on the case, its events listed, not on the observation open below.
    expect(where.searchParams.has("track")).toBe(false)
    opened.mockRestore()
  })

  it("shares the case itself, as a case: its player's address on the case.json, and <rr0-case> on it", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    root.getElementById("share")!.click()
    const dialog = root.getElementById("share-dialog")!.shadowRoot!
    const link = (dialog.getElementById("link") as HTMLTextAreaElement).value
    expect(new URL(link).pathname).toBe("/play/")
    expect(new URL(link).searchParams.get("file")).toMatch(/case.*\.json$/)
    const markup = (dialog.getElementById("embed-markup") as HTMLTextAreaElement).value
    expect(markup).toMatch(/<rr0-case src="[^"]*case[^"]*\.json"><\/rr0-case>/)
    expect(markup).not.toContain("<rr0-sighting")
  })

  it("shares the case as it is looked at: the reading chosen, by its event's id, in the link and on the element", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const cards = () => [...root.querySelectorAll<HTMLElement>(".event-card")]
    // The reading chosen: its card opens it alone, the observation it reads put away. What is looked at is the reading alone.
    cards()[1].querySelector<HTMLButtonElement>(".event-open")!.click()
    for (let left = 200; left > 0 && root.querySelector('.open-event[data-at="1"]') === null; left--) await new Promise(resolve => setTimeout(resolve, 5))
    expect([...root.querySelectorAll<HTMLElement>(".open-event")].map(block => block.dataset.at)).toEqual(["1"])
    root.getElementById("share")!.click()
    const dialog = root.getElementById("share-dialog")!.shadowRoot!
    const link = new URL((dialog.getElementById("link") as HTMLTextAreaElement).value)
    expect(link.searchParams.get("events")).toBe("reading")
    expect((dialog.getElementById("embed-markup") as HTMLTextAreaElement).value).toContain(` open-events="reading"`)
    // The history on show, the link says nothing of it; put away, it is put away for whoever follows the link too.
    expect(link.searchParams.has("timeline")).toBe(false)
    root.getElementById("timeline-button")!.click()
    root.getElementById("share")!.click()
    expect(new URL((dialog.getElementById("link") as HTMLTextAreaElement).value).searchParams.get("timeline")).toBe("0")
    expect((dialog.getElementById("embed-markup") as HTMLTextAreaElement).value).toContain(` show-timeline="false"`)
  })

  it("shares the reading picked in a player's own menu, and tells the page so", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const announced: string[] = []
    element.addEventListener("openchange", event => announced.push((event as CustomEvent).detail.events))
    const player = () => root.querySelector(".open-event rr0-sighting") as HTMLElement | null
    for (let left = 200; left > 0 && !player()?.shadowRoot?.querySelector("#interpretation option[value='case-0']"); left--) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    const menu = player()!.shadowRoot!.getElementById("interpretation") as HTMLSelectElement
    menu.value = "case-0"
    menu.dispatchEvent(new Event("change"))
    for (let left = 200; left > 0 && !announced.includes("reading"); left--) await new Promise(resolve => setTimeout(resolve, 5))
    expect(announced).toContain("reading")
    root.getElementById("share")!.click()
    const dialog = root.getElementById("share-dialog")!.shadowRoot!
    expect(new URL((dialog.getElementById("link") as HTMLTextAreaElement).value).searchParams.get("events")).toBe("reading")
    // Back to the account: the case opens on it anyway, and the link says nothing of what is open.
    menu.value = "account"
    menu.dispatchEvent(new Event("change"))
    for (let left = 200; left > 0 && announced[announced.length - 1] !== ""; left--) await new Promise(resolve => setTimeout(resolve, 5))
    root.getElementById("share")!.click()
    expect(new URL((dialog.getElementById("link") as HTMLTextAreaElement).value).searchParams.has("events")).toBe(false)
  })

  it("shows its analysis in place of what is open, loaded when asked for, its readings each a link back to the reading", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const analysis = root.getElementById("analysis")!
    const button = root.getElementById("analysis-button")!
    // Nothing of the analysis under the history any more, and nothing of it made before it is asked for.
    expect(root.querySelector(".case-timeline rr0-readings-comparison")).toBeNull()
    expect(analysis.hidden).toBe(true)
    expect(root.querySelector("rr0-case-analysis")).toBeNull()
    expect(button.title).not.toBe("")
    button.click()
    await vi.waitFor(() => expect(root.querySelector("rr0-case-analysis")).not.toBeNull())
    expect(analysis.hidden).toBe(false)
    expect(root.getElementById("open-events")!.hidden).toBe(true)
    expect(button.getAttribute("aria-pressed")).toBe("true")
    // The link says so, as the share dialog does.
    root.getElementById("share")!.click()
    const dialog = root.getElementById("share-dialog")!.shadowRoot!
    expect(new URL((dialog.getElementById("link") as HTMLTextAreaElement).value).searchParams.get("analysis")).toBe("1")
    expect((dialog.getElementById("embed-markup") as HTMLTextAreaElement).value).toContain(" show-analysis")
    const table = () => root.querySelector("rr0-case-analysis")!.shadowRoot!.querySelector("rr0-readings-comparison")?.shadowRoot
    await vi.waitFor(() => expect(table()?.querySelector("button.link")).toBeTruthy())
    ;(table()!.querySelector("button.link") as HTMLButtonElement).click()
    await vi.waitFor(() => expect([...root.querySelectorAll<HTMLElement>(".open-event")].map(block => block.dataset.at)).toEqual(["1"]))
    expect(analysis.hidden).toBe(true)
    expect(root.getElementById("open-events")!.hidden).toBe(false)
    expect(button.getAttribute("aria-pressed")).toBe("false")
  })

  it("shows its analysis when the page asks for it, and puts it away when it no longer does", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    element.setAttribute("show-analysis", "")
    await vi.waitFor(() => expect(root.querySelector("rr0-case-analysis")).not.toBeNull())
    expect(root.getElementById("analysis")!.hidden).toBe(false)
    element.removeAttribute("show-analysis")
    expect(root.getElementById("analysis")!.hidden).toBe(true)
  })

  it("puts what is open away behind its eye, lit while it shows, the analysis and it taking each other's place, an event opened bringing it back", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const eye = root.getElementById("render-button")!
    const open = root.getElementById("open-events")!
    const analysis = root.getElementById("analysis-button")!
    expect(eye.getAttribute("aria-pressed")).toBe("true")
    expect(eye.title).not.toBe("")
    eye.click()
    expect(open.hidden).toBe(true)
    expect(eye.getAttribute("aria-pressed")).toBe("false")
    root.getElementById("share")!.click()
    const dialog = root.getElementById("share-dialog")!.shadowRoot!
    expect(new URL((dialog.getElementById("link") as HTMLTextAreaElement).value).searchParams.get("render")).toBe("0")
    expect((dialog.getElementById("embed-markup") as HTMLTextAreaElement).value).toContain(' show-render="false"')
    analysis.click()
    await vi.waitFor(() => expect(analysis.getAttribute("aria-pressed")).toBe("true"))
    expect(eye.getAttribute("aria-pressed")).toBe("false")
    eye.click()
    expect(open.hidden).toBe(false)
    expect(root.getElementById("analysis")!.hidden).toBe(true)
    expect([eye.getAttribute("aria-pressed"), analysis.getAttribute("aria-pressed")]).toEqual(["true", "false"])
    eye.click()
    root.querySelectorAll<HTMLElement>(".event-card")[0].querySelector<HTMLButtonElement>(".event-open")!.click()
    await vi.waitFor(() => expect(open.hidden).toBe(false))
    expect(eye.getAttribute("aria-pressed")).toBe("true")
  })

  it("shows the list when the eye hides a demo opened without the list", async () => {
    const root = (await mount("case.json", { "show-timeline": "false" })).shadowRoot!
    root.getElementById("render-button")!.click()
    expect(root.getElementById("open-events")!.hidden).toBe(true)
    expect(root.getElementById("timeline-button")!.getAttribute("aria-pressed")).toBe("true")
    expect(root.getElementById("case-timeline")!.hidden).toBe(false)
  })

  it("opens without what is open when the page asks for it", async () => {
    const element = await mount("case.json", { "show-render": "false" })
    expect(element.shadowRoot!.getElementById("open-events")!.hidden).toBe(true)
    expect(element.shadowRoot!.getElementById("render-button")!.getAttribute("aria-pressed")).toBe("false")
  })

  it("opens on the events a link names, by their event's id or by their file's name", async () => {
    const opened = async (asked: string, count: number) => {
      files[new URL("case.json", location.href).href] = caseJson
      const element = document.createElement(CASE_ELEMENT_NAME) as CaseElement
      element.setAttribute("src", "case.json")
      element.setAttribute("open-events", asked)
      document.body.appendChild(element)
      const root = element.shadowRoot!
      for (let left = 400; left > 0 && root.querySelectorAll(".open-event").length < count; left--) await new Promise(resolve => setTimeout(resolve, 5))
      const open = [...root.querySelectorAll<HTMLElement>(".open-event")].map(block => block.dataset.at)
      element.remove()
      return open
    }
    await mount()
    // A reading alone: it is what the link is about, not the account it reads.
    expect(await opened("reading", 1)).toEqual(["1"])
    // By its file's name, with or without its extension; several, in the order of time whatever the order asked.
    expect(await opened("interview.json, qb", 2)).toEqual(["0", "2"])
    // Naming nothing the case holds, it opens as it would unasked: on its first observation.
    expect(await opened("nothing-here", 1)).toEqual(["0"])
  })

  it("is read, its first player with it, when a page that plays it next is told so", async () => {
    await mount()
    const element = document.createElement(CASE_ELEMENT_NAME) as CaseElement
    document.body.appendChild(element)
    await element.loadFromSrc("case.json")
    // A player with no recording yet plays nothing: the player's page asked it to, and a link to a case never started.
    expect((element.sightingData as { observer?: unknown } | undefined)?.observer).toEqual(account.observer)
    element.remove()
  })

  it("leaves its observations to be shared one at a time by their players", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const player = root.querySelector("rr0-sighting")!
    expect(player.hasAttribute("case-named")).toBe(true)
    ;(player.shadowRoot!.getElementById("share-button") as HTMLButtonElement | null)?.click()
    // No choice of the whole case: the case is shared from the reader.
    expect(player.shadowRoot!.getElementById("share-scope-row")!.hidden).toBe(true)
  })

  it("says what reads what, and whose a reading is", async () => {
    const element = await mount()
    const links = [...element.shadowRoot!.querySelectorAll<HTMLElement>(".event-card")][1].querySelector(".event-links")!
    expect(links.textContent).toContain("of Q. B.")
    expect(links.textContent).toContain("by CousynAntoine and GEIPAN")
    // The observation says where it was told.
    const told = [...element.shadowRoot!.querySelectorAll<HTMLElement>(".event-card")][0].querySelector(".event-links")!
    expect(told.textContent).toContain("Told in Interview of Q. B.")
  })

  it("adds and removes individual cards with Ctrl or Cmd and selects just one on plain click", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const cards = () => [...root.querySelectorAll<HTMLElement>(".event-card")]
    const open = () => [...root.querySelectorAll<HTMLElement>(".open-event")].map(block => block.dataset.at)
    const waitFor = async (check: () => boolean) => {
      for (let left = 200; left > 0 && !check(); left--) await new Promise(resolve => setTimeout(resolve, 5))
      expect(check()).toBe(true)
    }
    const heading = () => root.getElementById("render-heading")!.textContent
    expect(heading()).toBe("Simulation")
    // It opens on the first observation, and its card says so.
    expect(open()).toEqual(["0"])
    expect(cards()[0].dataset.open).toBe("")
    // By the recording's own address: the id of an event of the case is not a name the player answers to.
    expect(element.player!.getAttribute("observer")).toBe(new URL("observer.json", location.href).href)
    const click = (at: number, options: MouseEventInit) => cards()[at].querySelector(".event-open")!.dispatchEvent(new MouseEvent("click", options))
    expect(cards()[0].querySelector(".event-open")!.getAttribute("aria-pressed")).toBe("true")
    click(2, { ctrlKey: true })
    await waitFor(() => root.querySelector(".open-event rr0-interview") !== null)
    expect(open()).toEqual(["0", "2"])
    // A replay and a transcript together are neither.
    expect(heading()).toBe("")
    expect(root.querySelector(".open-event rr0-interview")!.getAttribute("src")).toBe(new URL("interview.json", location.href).href)
    // The reading, added last, takes its own place in time: between the observation and the interview.
    click(1, { metaKey: true })
    await waitFor(() => open().length === 3)
    expect(open()).toEqual(["0", "1", "2"])
    click(0, { ctrlKey: true })
    expect(open()).toEqual(["1", "2"])
    expect(cards()[0].dataset.open).toBeUndefined()
    // Its card opens it alone, whatever else was open; chosen again, it stays open.
    cards()[2].querySelector<HTMLButtonElement>(".event-open")!.click()
    await waitFor(() => open().length === 1)
    expect(open()).toEqual(["2"])
    expect(heading()).toBe("Transcript")
    cards()[2].querySelector<HTMLButtonElement>(".event-open")!.click()
    expect(open()).toEqual(["2"])
  })

  it("extends and shrinks a range from the same anchor, skipping filtered cards", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const click = (index: number, shiftKey = false) => root.querySelector(`.event-card[data-at="${index}"] .event-open`)!
      .dispatchEvent(new MouseEvent("click", { shiftKey }))
    const open = () => [...root.querySelectorAll<HTMLElement>(".open-event")].map(block => block.dataset.at)
    click(0)
    click(2, true)
    await vi.waitFor(() => expect(open()).toEqual(["0", "1", "2"]))
    click(1, true)
    await vi.waitFor(() => expect(open()).toEqual(["0", "1"]))
    click(2)
    await vi.waitFor(() => expect(open()).toEqual(["2"]))
    root.querySelector<HTMLButtonElement>('.filter-chip[data-kind="reading"]')!.click()
    click(0, true)
    await vi.waitFor(() => expect(open()).toEqual(["0", "2"]))
  })

  it("never offers a blank drawing, even when returning from another reading through the history", async () => {
    const observation = { ...caseJson.events[0], url: "empty.json" }
    files[new URL("no-drawing.json", location.href).href] = { ...caseJson, events: [observation, caseJson.events[1]] }
    files[new URL("empty.json", location.href).href] = { ...account, timeline: { keyframes: [{ t: 0, shapes: [] }] },
      witnessReading: { title: "My reconstruction", bodies: [] } }
    const element = await mount("no-drawing.json", { "show-timeline": "false", "open-events": "reading" })
    const player = element.player!
    await player.loaded
    const menu = player.shadowRoot!.querySelector<HTMLSelectElement>("#interpretation")!
    expect([...menu.options].map(option => option.value)).toEqual(["case-0", "case-1"])
    expect(menu.value).toBe("case-0")
    element.shadowRoot!.getElementById("timeline-button")!.click()
    element.shadowRoot!.querySelector<HTMLButtonElement>('.event-card[data-kind="observation"] .event-open')!.click()
    await vi.waitFor(() => expect(player.scene.interpretation?.title).toBe("My reconstruction"))
    element.shadowRoot!.getElementById("timeline-button")!.click()
    expect(menu.value).toBe("case-1")
    expect(menu.querySelector('[value="account"]')).toBeNull()
  })

  it("lists portable readings in a small demo, turns its player and hides the rendering without discarding it", async () => {
    files[new URL("demo.json", location.href).href] = { ...caseJson, events: [{ ...caseJson.events[0], url: "portable.json" }] }
    files[new URL("portable.json", location.href).href] = { ...account, witnessReading: { title: "My reconstruction", bodies: [] } }
    const element = await mount("demo.json", { "show-timeline": "false" })
    const root = element.shadowRoot!
    root.getElementById("timeline-button")!.click()
    expect(root.getElementById("events-search")!.hidden).toBe(false)
    const items = () => [...root.querySelectorAll<HTMLButtonElement>(".event-open")]
    expect(items().map(item => item.textContent)).toEqual(["Q. B.", "My reconstruction"])
    await element.player!.loaded
    const menu = element.player!.shadowRoot!.getElementById("interpretation") as HTMLSelectElement
    expect(menu.value).toBe("account")
    items()[1].click()
    await vi.waitFor(() => expect(menu.value).toBe("case-0"))
    expect(root.querySelector(".crumb-title")!.textContent).toBe("My reconstruction")
    expect(root.querySelector(".close-item")).toBeNull()
    const player = element.player
    const eye = root.getElementById("render-button")!
    eye.click()
    expect(root.getElementById("open-events")!.hidden).toBe(true)
    eye.click()
    expect(element.player).toBe(player)
    expect(menu.value).toBe("case-0")
    eye.click()
    items()[0].click()
    expect(root.getElementById("open-events")!.hidden).toBe(false)
  })

  it("gives the evaluation methods the witness's reading it lists apart, whose beings the account reports", async () => {
    const read = vi.spyOn(SightingAssessments.prototype, "read")
    files[new URL("beings-case.json", location.href).href] = { ...caseJson, events: [{ ...caseJson.events[0], url: "beings.json" }] }
    files[new URL("beings.json", location.href).href] = { ...account, witnessReading: { title: "What I saw", bodies: [
      { id: "being", being: true, model: { id: "figure" }, track: { keyframes: [{ t: 0, position: { eastM: 0, northM: 20, upM: 0 } }] } }] } }
    const element = await mount("beings-case.json", { "show-timeline": "false" })
    await element.player!.loaded
    await vi.waitFor(() => expect(read.mock.calls.map(([sighting]) => ReportedBeings.paths(sighting))).toContainEqual(["interpretation.bodies.0"]))
    // The scene still shows the account alone.
    expect(element.player!.scene.ufoElement.sighting.interpretation).toBeUndefined()
    read.mockRestore()
  })

  it("turns the player open to the reading chosen from its card, and back to the observation, rather than building another", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const cards = () => [...root.querySelectorAll<HTMLElement>(".event-card")]
    const open = () => [...root.querySelectorAll<HTMLElement>(".open-event")].map(block => block.dataset.at)
    const first = element.player!
    // A new player flashed white while it made its scene from nothing, and showed the account's cover before the reading's.
    cards()[1].querySelector<HTMLButtonElement>(".event-open")!.click()
    expect(open()).toEqual(["1"])
    expect(element.player).toBe(first)
    expect(first.getAttribute("interpretation")).toBe(new URL("reading.json", location.href).href)
    expect(first.getAttribute("observer")).toBe(new URL("observer.json", location.href).href)
    cards()[0].querySelector<HTMLButtonElement>(".event-open")!.click()
    expect(open()).toEqual(["0"])
    expect(element.player).toBe(first)
    expect(first.hasAttribute("interpretation")).toBe(false)
  })

  it("sets each reading under the observation it reads when asked, no longer naming it, and remembers the choice", async () => {
    localStorage.removeItem("rr0-case-group-readings")
    const element = await mount()
    const root = element.shadowRoot!
    const cards = () => [...root.querySelectorAll<HTMLElement>(".event-card")]
    const group = root.getElementById("group-readings")!
    expect(group.getAttribute("aria-pressed")).toBe("false")
    expect(cards()[1].hasAttribute("data-nested")).toBe(false)
    expect(cards()[1].querySelector(".event-links")!.textContent).toContain("of Q. B.")
    expect(cards()[0].textContent).toContain("Told in")
    group.click()
    expect(group.getAttribute("aria-pressed")).toBe("true")
    expect(cards().map(card => card.dataset.at)).toEqual(["0", "1", "2"])
    expect(cards()[1].hasAttribute("data-nested")).toBe(true)
    // The interview held with Q. B. goes under the observation too, after its reading, which no longer says it was told in it.
    expect(cards()[2].hasAttribute("data-nested")).toBe(true)
    expect(cards()[0].textContent).not.toContain("Told in")
    // Where it stands says what it reads; who made it is still said.
    expect(cards()[1].querySelector(".event-links")!.textContent).not.toContain("Reading of")
    expect(cards()[1].querySelector(".event-links")!.textContent).toContain("by CousynAntoine and GEIPAN")
    expect(localStorage.getItem("rr0-case-group-readings")).toBe("1")
    // The observation folds its readings away, and unfolds them again.
    const fold = () => cards()[0].querySelector<HTMLButtonElement>(".event-fold")!
    expect(fold().getAttribute("aria-expanded")).toBe("true")
    expect(fold().textContent).toBe("2")
    fold().click()
    expect(cards().map(card => card.dataset.at)).toEqual(["0"])
    expect(fold().getAttribute("aria-expanded")).toBe("false")
    fold().click()
    expect(cards().map(card => card.dataset.at)).toEqual(["0", "1", "2"])
    // A reading open stays shown when its observation's readings are folded.
    cards()[1].querySelector<HTMLButtonElement>(".event-open")!.click()
    for (let left = 200; left > 0 && root.querySelector('.open-event[data-at="1"]') === null; left--) await new Promise(resolve => setTimeout(resolve, 5))
    fold().click()
    expect(cards().map(card => card.dataset.at)).toEqual(["0", "1"])
    expect(fold().getAttribute("aria-expanded")).toBe("false")
    fold().click()
    group.click()
    expect(root.querySelector(".event-fold")).toBeNull()
    expect(localStorage.getItem("rr0-case-group-readings")).toBe("0")
  })

  it("names what a turn of an interview showed the witness as the case names it, not by its id", async () => {
    const element = await mount()
    files[new URL("interview.json", location.href).href] = {
      version: 1, id: "i1", language: "en", interviewOf: "qb", speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness", title: "Q. B." } },
      segments: [{ speaker: "interviewer", start: 0, end: 5, shows: { event: "reading" } }]
    }
    const root = element.shadowRoot!
    root.querySelectorAll<HTMLElement>(".event-card")[2].querySelector(".event-open")!.dispatchEvent(new MouseEvent("click", { ctrlKey: true }))
    let shown: Element | null = null
    for (let left = 400; left > 0 && !(shown = root.querySelector(".open-event rr0-interview .turn .shown")); left--) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    expect(shown!.textContent).toContain("A balloon")
    expect(shown!.textContent).not.toContain("reading")
  })

  it("opens an interview with a player, which replays in its turn what a turn showed the witness", async () => {
    const element = await mount()
    files[new URL("interview.json", location.href).href] = {
      version: 1, id: "i1", language: "en", interviewOf: "qb", speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness", title: "Q. B." } },
      segments: [{ speaker: "interviewer", start: 0, end: 5, shows: { event: "reading" } }]
    }
    const root = element.shadowRoot!
    root.querySelectorAll<HTMLElement>(".event-card")[2].querySelector(".event-open")!.dispatchEvent(new MouseEvent("click", { ctrlKey: true }))
    let reader: (HTMLElement & { shownPlayer?: (id: string) => HTMLElement | undefined }) | null = null
    for (let left = 400; left > 0 && !(reader = root.querySelector(".open-event rr0-interview")); left--) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    expect(reader!.hasAttribute("playable")).toBe(true)
    const replay = reader!.shownPlayer!("reading")!
    // A reading replays the account it reads, as that reading.
    expect(replay.tagName.toLowerCase()).toBe("rr0-sighting")
    expect(replay.getAttribute("interpretation")).toBeTruthy()
    expect(reader!.shownPlayer!("nothing")).toBeUndefined()
  })

  it("follows a replay in the dialogues open beside it, passage by passage", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const cards = [...root.querySelectorAll<HTMLElement>(".event-card")]
    cards[2].querySelector(".event-open")!.dispatchEvent(new MouseEvent("click", { ctrlKey: true }))
    for (let left = 200; left > 0 && root.querySelector(".open-event rr0-interview") === null; left--) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    const reader = root.querySelector(".open-event rr0-interview") as HTMLElement & { revealAt?: unknown }
    await new Promise(resolve => setTimeout(resolve, 40))
    const shown: unknown[] = []
    ;(reader as unknown as { revealAt: (s: number, of?: string) => undefined }).revealAt = (seconds, of) => {
      shown.push([seconds, of])
      return undefined
    }
    // What the replay says as it moves: the case passes it on to every dialogue open beside it.
    const player = element.player!
    root.querySelector(".open-event")!.dispatchEvent(new CustomEvent("timechange", { bubbles: true, composed: true, detail: { at: 1.2 } }))
    // Where the replay stands, and which observation it is of: the dialogue needs both to find the passage.
    expect(shown).toEqual([[player.playedSeconds, "qb"]])
  })

  it("takes its options from the page: what to show from the start, and passes them on to its players", async () => {
    files[new URL("case.json", location.href).href] = caseJson
    files[new URL("observer.json", location.href).href] = account
    files[new URL("reading.json", location.href).href] = account
    files[new URL("interview.json", location.href).href] = { version: 5, id: "i1", language: "en", speakers: {}, segments: [] }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
      ok: true, status: 200, json: () => Promise.resolve(files[url]), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0))
    })))
    const element = document.createElement(CASE_ELEMENT_NAME) as CaseElement
    element.setAttribute("src", "case.json")
    element.setAttribute("show-info", "")
    element.setAttribute("show-labels", "")
    element.setAttribute("start-clock", "00:41:30")
    element.setAttribute("show-timeline", "false")
    document.body.appendChild(element)
    for (let left = 400; left > 0 && element.shadowRoot!.getElementById("case-title")!.textContent === ""; left--) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    const root = element.shadowRoot!
    // What the case says of itself is open, its chronology is not, and what is open is still open.
    expect(root.getElementById("case-summary")!.hidden).toBe(false)
    expect(root.querySelector(".case-timeline")!.hasAttribute("hidden")).toBe(true)
    expect(root.getElementById("timeline-button")!.getAttribute("aria-pressed")).toBe("false")
    expect([...root.querySelectorAll(".open-event")].length).toBe(1)
    // The player opened wears the options the case was given, but not the case's own information: its panel would cover the picture.
    expect(element.player!.hasAttribute("show-labels")).toBe(true)
    expect(element.player!.hasAttribute("show-info")).toBe(false)
    // Where the link opens it is said to the player too, which lost it: a link to a moment of a case opened at its start.
    expect(element.player!.getAttribute("start-clock")).toBe("00:41:30")
    // And the button gives the chronology back.
    root.getElementById("timeline-button")!.click()
    expect(root.querySelector(".case-timeline")!.hasAttribute("hidden")).toBe(false)
  })

  it("lights the card a reference points at while it is pointed at, and lets the players pick only when the history is away", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    // The observation names the interview it was told in: pointing at that name lights the interview's own card, and no other.
    const ref = root.querySelector<HTMLElement>(".event-ref")!
    ref.dispatchEvent(new Event("mouseenter"))
    expect([...root.querySelectorAll<HTMLElement>(".event-card.event-aimed")].map(card => card.dataset.at)).toEqual(["2"])
    ref.dispatchEvent(new Event("mouseleave"))
    expect(root.querySelectorAll(".event-card.event-aimed").length).toBe(0)
    // While the history is there, it is the way through the case: the player says nothing of the other witnesses or readings.
    const player = element.player!
    expect(player.hasAttribute("hide-pickers")).toBe(true)
    root.getElementById("timeline-button")!.click()
    expect(player.hasAttribute("hide-pickers")).toBe(false)
    root.getElementById("timeline-button")!.click()
    expect(player.hasAttribute("hide-pickers")).toBe(true)
  })

  it("opens everything the case holds when the page asks for it", async () => {
    files[new URL("case.json", location.href).href] = caseJson
    files[new URL("observer.json", location.href).href] = account
    files[new URL("reading.json", location.href).href] = account
    files[new URL("interview.json", location.href).href] = { version: 1, id: "i1", language: "en", speakers: {}, segments: [] }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
      ok: true, status: 200, json: () => Promise.resolve(files[url]), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0))
    })))
    const element = document.createElement(CASE_ELEMENT_NAME) as CaseElement
    element.setAttribute("src", "case.json")
    element.setAttribute("open-events", "all")
    document.body.appendChild(element)
    const root = element.shadowRoot!
    for (let left = 400; left > 0 && root.querySelectorAll(".open-event").length < 3; left--) {
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    // Every event, in the order of time, each in its own player or reader.
    expect([...root.querySelectorAll<HTMLElement>(".open-event")].map(block => block.dataset.at)).toEqual(["0", "1", "2"])
    expect(root.querySelectorAll(".open-event rr0-sighting").length).toBe(2)
    expect(root.querySelectorAll(".open-event rr0-interview").length).toBe(1)
  })

  it("says of itself only what the i asks for, and leads to the editor on what is open", async () => {
    const element = await mount()
    const root = element.shadowRoot!
    const summary = root.getElementById("case-summary")!
    expect(summary.hidden).toBe(true)
    root.getElementById("info")!.click()
    expect(summary.hidden).toBe(false)
    expect(summary.textContent).toBe("A night in Normandy.")
    root.getElementById("info")!.click()
    expect(summary.hidden).toBe(true)
  })
})
