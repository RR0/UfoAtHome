import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { register, INTERVIEW_CHANGE_EVENT } from "../../src/component/InterviewEditorElement.js"
import { QUESTIONNAIRE_FEED_EVENT } from "../../src/component/interviewEvents.js"
import type { InterviewEditorElement, InterviewEvent } from "../../src/component/InterviewEditorElement.js"
import { ModuleRegistry } from "../../src/modules/ModuleRegistry.js"
import { TranscriptionError } from "../../src/engine/transcription/TranscriptionError.js"

register()

// The File group's text editor is a chunk of its own, imported the first time the group opens: cold, on a loaded CI machine, that import alone
// outlasted the first test's wait for the transcript to show. Imported once here, every test waits for the component's own work only.
beforeAll(async () => {
  await Promise.all([import("../../src/component/SightingFileEditor.js"), import("../../src/generated/interviewSchema.json")])
})

// A browser lays text out; jsdom does not, and CodeMirror asks for the boxes of what it draws: none, here.
Range.prototype.getClientRects = () => [] as unknown as DOMRectList
Range.prototype.getBoundingClientRect = () => new DOMRect()

const transcript = { version: 1, speakers: { witness: { role: "witness", title: "Q. B." } }, segments: [{ speaker: "witness", start: 0, end: 2, text: "Bonjour tout le monde" }] }
const files: Record<string, unknown> = {}
const wait = (ms = 40) => new Promise(resolve => setTimeout(resolve, ms))

const fetched = (): string[] => (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map(call => String(call[0]))

const make = async (event: InterviewEvent, prepare?: (element: InterviewEditorElement) => void): Promise<{ element: InterviewEditorElement, changes: { field: string, text?: string }[] }> => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
    ok: url in files, status: url in files ? 200 : 404, json: () => Promise.resolve(structuredClone(files[url])), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0))
  })))
  const element = document.createElement("rr0-interview-editor") as InterviewEditorElement
  document.body.appendChild(element)
  element.documentUrl = "https://example.org/d/case.json"
  prepare?.(element)
  element.event = event
  const changes: { field: string, text?: string }[] = []
  element.addEventListener(INTERVIEW_CHANGE_EVENT, e => changes.push((e as CustomEvent<{ field: string, text?: string }>).detail))
  await element.ready
  return { element, changes }
}
const part = (element: InterviewEditorElement, id: string) => element.shadowRoot!.getElementById(id) as HTMLElement
const tabs = (element: InterviewEditorElement) => [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>("#tabs .group-tab:not([hidden])")]
const shown = (element: InterviewEditorElement): string => element.shadowRoot!.querySelector("#file-editor .cm-content")?.textContent ?? ""

describe("InterviewEditorElement's groups", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    for (const key of Object.keys(files)) delete files[key]
  })

  const event = (): InterviewEvent => ({ type: "event", eventType: "interview", id: "interview-qb-1", time: "2026-10-13 21:27", title: { en: "Video interview" }, summary: { en: "It fixed the figures." } })

  it("has a summary and a file, the summary on show first, with the event's fields in it", async () => {
    const { element } = await make(event())
    expect(tabs(element).map(tab => tab.getAttribute("aria-controls"))).toEqual(["group-summary", "group-exchanges", "group-transcript"])
    expect(tabs(element).map(tab => tab.getAttribute("aria-expanded"))).toEqual(["true", "false", "false"])
    expect(part(element, "group-summary").hidden).toBe(false)
    expect(part(element, "group-transcript").hidden).toBe(true)
    // Its title is the case's to show, and written where it shows it (see CaseEditorElement): no field of its own here.
    expect(element.shadowRoot!.getElementById("title")).toBeNull()
    expect(element.interviewTitle).toBe("Video interview")
    expect(part(element, "group-summary").contains(part(element, "summary"))).toBe(true)
    expect((part(element, "summary") as HTMLTextAreaElement).value).toBe("It fixed the figures.")
    expect(part(element, "group-summary").contains(part(element, "medium"))).toBe(true)
    // The transcript's address is the file group's, not the summary's.
    expect(part(element, "group-summary").contains(part(element, "url"))).toBe(false)
    expect(part(element, "group-transcript").contains(part(element, "url"))).toBe(true)
  })

  it("shows the file group in place of the summary, and the summary again", async () => {
    const { element } = await make(event())
    tabs(element)[2].click()
    expect(part(element, "group-summary").hidden).toBe(true)
    expect(part(element, "group-transcript").hidden).toBe(false)
    expect(part(element, "group-transcript").contains(part(element, "save"))).toBe(true)
    expect(part(element, "group-transcript").contains(part(element, "import-file"))).toBe(true)
    expect(part(element, "group-transcript").contains(part(element, "import-url"))).toBe(true)
    tabs(element)[0].click()
    expect(part(element, "group-summary").hidden).toBe(false)
  })

  it("shows in the file the transcript at the event's address, fetched relative to the case", async () => {
    files["https://example.org/d/interview.json"] = transcript
    const { element } = await make({ ...event(), url: "interview.json" })
    tabs(element)[2].click()
    await wait(200)
    expect(fetched()).toContain("https://example.org/d/interview.json")
    expect(shown(element)).toContain("Bonjour tout le monde")
    // Looking at a transcript is not editing it: nothing was kept, and the host was told nothing.
    expect(element.transcriptText).toBeUndefined()
  })

  it("shows a transcript with nobody speaking when the interview has none, and gives it no address until it is written", async () => {
    const { element, changes } = await make(event())
    tabs(element)[2].click()
    await wait(200)
    expect(shown(element)).toContain('"segments"')
    expect(element.event!.url).toBeUndefined()
    expect(changes).toEqual([])
  })

  it("shows what the host kept rather than fetching it again", async () => {
    files["https://example.org/d/interview.json"] = transcript
    const { element } = await make({ ...event(), url: "interview.json" }, editor => {
      editor.transcriptText = '{ "version": 1, "segments": [], "language": "edited" }'
    })
    tabs(element)[2].click()
    await wait(200)
    expect(shown(element)).toContain("edited")
    expect(fetched()).not.toContain("https://example.org/d/interview.json")
  })

  it("loads a transcript from an address, keeps it, gives the interview the address of a file beside the case, and tells the host", async () => {
    files["https://example.org/d/other.json"] = transcript
    const { element, changes } = await make(event())
    tabs(element)[2].click()
    await wait(100)
    ;(part(element, "import-url") as HTMLInputElement).value = "https://example.org/d/other.json"
    part(element, "import-url-button").click()
    await wait(200)
    expect(element.transcriptText).toContain("Bonjour tout le monde")
    expect(element.event!.url).toBe("interview-qb-1.json")
    expect((part(element, "url") as HTMLInputElement).value).toBe("interview-qb-1.json")
    expect(changes.map(change => change.field)).toEqual(["url", "transcript"])
    expect(changes[1].text).toContain("Bonjour tout le monde")
    expect(shown(element)).toContain("Bonjour tout le monde")
  })

  it("refuses a file that is not an interview transcript, and keeps nothing of it", async () => {
    files["https://example.org/d/plain.json"] = { version: 5, id: "plain", timeline: { keyframes: [] } }
    const { element, changes } = await make(event())
    tabs(element)[2].click()
    await wait(100)
    ;(part(element, "import-url") as HTMLInputElement).value = "https://example.org/d/plain.json"
    part(element, "import-url-button").click()
    await wait(100)
    expect(part(element, "file-note").hidden).toBe(false)
    expect(element.transcriptText).toBeUndefined()
    expect(changes).toEqual([])
  })

  it("reads a filled questionnaire as an interview when it is held through one: a question and its answer per field, nothing for a field left empty", async () => {
    files["https://example.org/d/qt.json"] = { fields: [{ number: 1, question: "Durée ?", answer: "Je ne sais pas" }, { number: 2, question: "Bruit ?", answer: "aucun" }, { number: 3, question: "Forme ?", answer: "" }] }
    const { element } = await make({ ...event(), medium: "questionnaire" })
    // Summary, Questionnaire, Exchanges, File.
    tabs(element)[3].click()
    await wait(100)
    ;(part(element, "import-url") as HTMLInputElement).value = "https://example.org/d/qt.json"
    part(element, "import-url-button").click()
    await wait(200)
    const json = JSON.parse(element.transcriptText!) as { medium: string, segments: { speaker: string, field?: string, text?: string }[] }
    expect(json.medium).toBe("questionnaire")
    expect(json.segments.map(segment => [segment.speaker, segment.field, segment.text])).toEqual([
      ["interviewer", "1", "Durée ?"], ["witness", "1", "Je ne sais pas"], ["interviewer", "2", "Bruit ?"], ["witness", "2", "aucun"], ["interviewer", "3", "Forme ?"]
    ])
  })

  /** An interview held through the neutral questionnaire a case template would bring, nothing answered yet. */
  const heldThroughForm = async () => {
    const { QuestionnaireTemplates } = await import("../../src/engine/questionnaire/QuestionnaireTemplate.js")
    const form = (await import("../fixtures/questionnaires/sighting-form.json")).default as never
    QuestionnaireTemplates.add(form)
    files["https://example.org/d/form.json"] = QuestionnaireTemplates.interview(form)
    return { ...event(), medium: "questionnaire" as const, url: "form.json" }
  }

  it("opens an interview held through a questionnaire on its form, the questions of the questionnaire it names by section, and writes an answer after its question", async () => {
    const { element, changes } = await make(await heldThroughForm())
    await wait(50)
    await element.formShown
    expect(part(element, "group-form").hidden).toBe(false)
    const legends = [...element.shadowRoot!.querySelectorAll("#form-fields .form-section-title")].map(legend => legend.textContent)
    expect(legends[0]).toBe("Your observation")
    expect(legends).toContain("The phenomenon")
    const date = element.shadowRoot!.querySelector<HTMLInputElement>('[data-field="Q3"] input')!
    expect(date.type).toBe("date")
    date.value = "2024-03-12"
    date.dispatchEvent(new Event("change"))
    await wait(100)
    const json = JSON.parse(element.transcriptText!) as { medium: string, questionnaire: { id: string }, segments: { speaker: string, field?: string, text?: string }[] }
    expect(json.medium).toBe("questionnaire")
    expect(json.questionnaire.id).toBe("sighting-form")
    const at = json.segments.findIndex(segment => segment.field === "Q3" && segment.speaker === "interviewer")
    expect(json.segments[at + 1]).toEqual({ speaker: "witness", field: "Q3", text: "2024-03-12" })
    expect(json.segments.filter(segment => segment.speaker === "interviewer").length).toBe(14)
    expect(changes.map(change => change.field)).toContain("transcript")
    // A choice is a set of buttons, the ticked ones the answer.
    const hum = element.shadowRoot!.querySelector<HTMLInputElement>('[data-field="Q8"] input[value="hum"]')!
    hum.checked = true
    hum.dispatchEvent(new Event("change"))
    await wait(100)
    expect(JSON.parse(element.transcriptText!).segments.find((segment: { field?: string, speaker: string }) => segment.field === "Q8" && segment.speaker === "witness").text).toBe("hum")
  })

  it("asks its host to set the answers in the observation, and says what it did", async () => {
    const { element } = await make(await heldThroughForm())
    await wait(50)
    await element.formShown
    const answer = element.shadowRoot!.querySelector<HTMLInputElement>('[data-field="Q7"] input')!
    answer.value = "orange"
    answer.dispatchEvent(new Event("change"))
    await wait(100)
    const asked: { field?: string, text?: string }[][] = []
    element.addEventListener(QUESTIONNAIRE_FEED_EVENT, e => {
      const detail = (e as CustomEvent<{ json: { segments: { field?: string, text?: string }[] }, report: (n: number) => void }>).detail
      asked.push(detail.json.segments)
      detail.report(1)
    })
    part(element, "form-feed").click()
    await wait(50)
    expect(asked[0].some(segment => segment.field === "Q7" && segment.text === "orange")).toBe(true)
    expect(part(element, "form-fed").hidden).toBe(false)
    expect(part(element, "form-fed").textContent).toContain("1")
  })

  it("has no form for an interview held otherwise", async () => {
    const { element } = await make(event())
    expect(part(element, "form-tab").hidden).toBe(true)
  })

  it("refuses, for an interview held through a questionnaire, a file with no field in it", async () => {
    files["https://example.org/d/empty.json"] = { fields: [] }
    const { element } = await make({ ...event(), medium: "questionnaire" })
    // Summary, Questionnaire, Exchanges, File.
    tabs(element)[3].click()
    await wait(100)
    ;(part(element, "import-url") as HTMLInputElement).value = "https://example.org/d/empty.json"
    part(element, "import-url-button").click()
    await wait(100)
    expect(part(element, "file-note").hidden).toBe(false)
    expect(element.transcriptText).toBeUndefined()
  })

  it("says so when the transcript at the interview's address cannot be read, and shows a blank one", async () => {
    const { element } = await make({ ...event(), url: "missing.json" })
    tabs(element)[2].click()
    await wait(200)
    expect(part(element, "file-note").hidden).toBe(false)
    expect(shown(element)).toContain('"segments"')
  })

  it("shows the file at a new address once it is typed", async () => {
    files["https://example.org/d/typed.json"] = transcript
    const { element } = await make(event())
    tabs(element)[2].click()
    await wait(100)
    const url = part(element, "url") as HTMLInputElement
    url.value = "typed.json"
    url.dispatchEvent(new Event("input", { bubbles: true }))
    url.dispatchEvent(new Event("change", { bubbles: true }))
    await wait(200)
    expect(element.event!.url).toBe("typed.json")
    expect(shown(element)).toContain("Bonjour tout le monde")
  })
})

describe("What the summary shows is what the file holds, and the other way round", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    for (const key of Object.keys(files)) delete files[key]
  })

  const event = (): InterviewEvent => ({
    type: "event", eventType: "interview", id: "interview-qb-1", interviewOf: "qb", time: "2026-10-13 21:27", by: [{ people: "BeauJerome" }],
    title: { en: "Video interview" }, summary: { en: "It fixed the figures." }
  })
  const typed = (element: InterviewEditorElement, id: string, value: string) => {
    const field = part(element, id) as HTMLInputElement
    field.value = value
    field.dispatchEvent(new Event("input", { bubbles: true }))
  }
  const fileJson = (element: InterviewEditorElement): Record<string, unknown> => JSON.parse(element.shadowRoot!.querySelector<HTMLElement>("#file-editor .cm-content")!.textContent!.replace(/\u00a0/g, " "))

  it("has, in the file of a new interview, everything the summary shows", async () => {
    const { element } = await make(event())
    tabs(element)[2].click()
    await wait(200)
    expect(element.transcriptText).toBeUndefined()
    const json = fileJson(element)
    expect(json).toMatchObject({
      title: { en: "Video interview" }, time: "2026-10-13 21:27", by: [{ people: "BeauJerome" }], interviewOf: "qb", summary: { en: "It fixed the figures." }
    })
    // The speakers are those the event names.
    expect(json.speakers).toMatchObject({ interviewer: { by: { people: "BeauJerome" } }, witness: { of: "qb" } })
  })

  it("writes in the file what is edited in the summary, and tells the host the transcript is now that", async () => {
    const { element, changes } = await make(event())
    tabs(element)[2].click()
    await wait(200)
    typed(element, "summary", "It fixed the figures and the azimuth.")
    typed(element, "time", "2026-10-13 21:30")
    typed(element, "by", "BeauJerome, Chabin")
    const json = fileJson(element)
    expect(json.summary).toEqual({ en: "It fixed the figures and the azimuth." })
    expect(json.time).toBe("2026-10-13 21:30")
    expect(json.by).toEqual([{ people: "BeauJerome" }, { people: "Chabin" }])
    expect(element.transcriptText).toContain("azimuth")
    expect(changes.filter(change => change.field === "transcript").length).toBeGreaterThanOrEqual(3)
  })

  it("leaves the file alone while there is no transcript text to say it in", async () => {
    const { element, changes } = await make(event())
    typed(element, "summary", "Changed.")
    expect(element.transcriptText).toBeUndefined()
    expect(changes.map(change => change.field)).toEqual(["summary"])
  })

  it("changes the summary when the text of the file is edited, and clears what the text no longer has", async () => {
    const { element, changes } = await make(event())
    tabs(element)[2].click()
    await wait(200)
    const edited = { version: 1, title: { en: "Renamed" }, time: "2026-10-14", interviewOf: "other", speakers: {}, segments: [] }
    ;(element as unknown as { onEdited(text: string): void }).onEdited(JSON.stringify(edited))
    expect(element.event).toMatchObject({ title: { en: "Renamed" }, time: "2026-10-14", interviewOf: "other" })
    expect(element.event!.summary).toBeUndefined()
    expect(element.event!.by).toBeUndefined()
    expect(element.interviewTitle).toBe("Renamed")
    expect((part(element, "summary") as HTMLTextAreaElement).value).toBe("")
    expect(changes.map(change => change.field)).toContain("file")
  })

  it("takes the fields a loaded file says, and keeps the ones it does not", async () => {
    files["https://example.org/d/other.json"] = { version: 1, title: { en: "From the file" }, summary: { en: "Its own summary." }, speakers: {}, segments: [{ speaker: "a", start: 0, end: 1, text: "Hi" }] }
    const { element } = await make(event())
    tabs(element)[2].click()
    await wait(100)
    ;(part(element, "import-url") as HTMLInputElement).value = "https://example.org/d/other.json"
    part(element, "import-url-button").click()
    await wait(200)
    expect(element.event).toMatchObject({ title: { en: "From the file" }, summary: { en: "Its own summary." }, time: "2026-10-13 21:27", interviewOf: "qb" })
    // And the text now says what the summary has that the file did not.
    expect(fileJson(element)).toMatchObject({ title: { en: "From the file" }, time: "2026-10-13 21:27", interviewOf: "qb", by: [{ people: "BeauJerome" }] })
    expect(element.interviewTitle).toBe("From the file")
  })

  it("reconciles a file fetched at the interview's address the same way, and says it changed the summary", async () => {
    files["https://example.org/d/interview.json"] = { version: 1, summary: { en: "Written in the file." }, speakers: {}, segments: [] }
    const { element, changes } = await make({ ...event(), url: "interview.json" })
    tabs(element)[2].click()
    await wait(300)
    expect(element.event!.summary).toEqual({ en: "Written in the file." })
    expect(changes.map(change => change.field)).toContain("file")
    expect(fileJson(element)).toMatchObject({ summary: { en: "Written in the file." }, title: { en: "Video interview" }, by: [{ people: "BeauJerome" }] })
  })

  const boxes = (element: InterviewEditorElement): HTMLInputElement[] => [...part(element, "witness").querySelectorAll<HTMLInputElement>("input[type=checkbox]")]
  const toggle = (box: HTMLInputElement): void => {
    box.checked = !box.checked
    box.dispatchEvent(new Event("change", { bubbles: true }))
  }

  it("offers the case's observers as witnesses, those the interview was held with checked", async () => {
    const { element } = await make({ ...event(), interviewOf: "qb" })
    element.witnesses = [{ id: "qb", label: "Q. B." }, { id: "jd", label: "J. D." }]
    expect(boxes(element).map(box => [box.value, box.checked])).toEqual([["qb", true], ["jd", false]])
  })

  it("is held with one witness, or several, written as an id or as a list of ids", async () => {
    const { interviewOf: _none, ...unnamed } = event()
    const { element, changes } = await make(unnamed)
    element.witnesses = [{ id: "qb", label: "Q. B." }, { id: "jd", label: "J. D." }]
    expect(boxes(element).every(box => !box.checked)).toBe(true)
    toggle(boxes(element)[0])
    expect(element.event!.interviewOf).toBe("qb")
    toggle(boxes(element)[1])
    expect(element.event!.interviewOf).toEqual(["qb", "jd"])
    expect(changes.map(change => change.field)).toContain("witness")
  })

  it("is held with somebody: the last witness cannot be unchecked", async () => {
    const { element } = await make({ ...event(), interviewOf: "qb" })
    element.witnesses = [{ id: "qb", label: "Q. B." }]
    toggle(boxes(element)[0])
    expect(element.event!.interviewOf).toBe("qb")
    expect(boxes(element)[0].checked).toBe(true)
  })

  /** Picks a kind in the exchanges' "+", fills the draft's fields named, and adds it. */
  const addTurn = async (element: InterviewEditorElement, kind: string, values: Record<string, string>): Promise<HTMLFormElement> => {
    const root = element.shadowRoot!
    root.getElementById(`turn-add-${kind}`)!.click()
    const form = root.getElementById("turn-draft") as HTMLFormElement
    for (const [name, value] of Object.entries(values)) (form.querySelector(`[name="${name}"]`) as HTMLInputElement).value = value
    form.querySelector<HTMLButtonElement>("button[type=submit]")!.click()
    await wait(100)
    return form
  }
  const lastTranscript = (changes: { field: string, text?: string }[]) =>
    JSON.parse(changes.filter(change => change.field === "transcript").at(-1)!.text!) as { segments: { speaker: string, start?: number, end?: number, text?: string, shows?: Record<string, unknown> }[] }

  it("says each speaker's gender in the summary, never guessed, and keeps it in the transcript", async () => {
    const { element, changes } = await make({ ...event(), interviewOf: "qb" })
    const root = element.shadowRoot!
    // A transcript is written with its first turn; the summary says its speakers then.
    tabs(element)[1].click()
    await wait(100)
    await addTurn(element, "say", { text: "Hello." })
    tabs(element)[0].click()
    const selects = [...root.querySelectorAll<HTMLSelectElement>("#speakers select")]
    expect(root.getElementById("speakers")!.hidden).toBe(false)
    // Not said until somebody says it.
    expect(selects.map(select => select.value).every(value => value === "")).toBe(true)
    const witness = selects.find(select => select.dataset.speaker !== "interviewer")!
    witness.value = "male"
    witness.dispatchEvent(new Event("change"))
    await wait(100)
    const speakers = (JSON.parse(changes.filter(change => change.field === "transcript").at(-1)!.text!) as { speakers: Record<string, { gender?: string }> }).speakers
    expect(speakers[witness.dataset.speaker!].gender).toBe("male")
    const again = root.querySelector<HTMLSelectElement>(`#speakers select[data-speaker="${witness.dataset.speaker}"]`)!
    again.value = ""
    again.dispatchEvent(new Event("change"))
    await wait(100)
    const unsaid = (JSON.parse(changes.filter(change => change.field === "transcript").at(-1)!.text!) as { speakers: Record<string, { gender?: string }> }).speakers
    expect(unsaid[witness.dataset.speaker!].gender).toBeUndefined()
  })

  it("adds from the exchanges' \"+\" a turn that shows a frozen reconstruction, its part played, and says it in the event as the turns do", async () => {
    const { element, changes } = await make({ ...event(), interviewOf: "qb" })
    element.reconstructions = [{ id: "qb", label: "Q. B.", sealed: true }, { id: "balloon", label: "A balloon", sealed: false }]
    const root = element.shadowRoot!
    tabs(element)[1].click()
    await wait(100)
    root.getElementById("turn-add-show-event")!.click()
    const select = root.querySelector<HTMLSelectElement>("#turn-draft select[name=event]")!
    // One not frozen is listed, so that the author knows why it cannot be chosen.
    expect([...select.options].map(option => [option.value, option.disabled])).toEqual([["qb", false], ["balloon", true]])
    const form = await addTurn(element, "show-event", { from: "0:12", to: "45" })
    expect(form.hidden).toBe(true)
    expect(element.event!.shows).toBe("qb")
    expect(lastTranscript(changes).segments.at(-1)).toMatchObject({ speaker: "interviewer", start: 0, end: 33, shows: { event: "qb", from: 12, to: 45 } })
    const shown = root.querySelector<HTMLElement>("#exchanges .turn.shows .shown")!
    expect(shown.textContent).toContain("Q. B.")
    expect(shown.querySelector(".ref")).not.toBeNull()
    // Nothing said in it: no words to edit or take out, its speaker named.
    const turn = shown.closest<HTMLElement>(".turn")!
    expect(turn.querySelector(":scope > .said")).toBeNull()
    expect(turn.classList.contains("goes-on")).toBe(false)
    expect([...turn.querySelectorAll(".turn-tools button")].map(button => button.textContent).filter(Boolean)).toEqual([])
  })

  it("offers no reconstruction to show while none is frozen, and refuses a time that says no duration", async () => {
    const { element } = await make({ ...event(), interviewOf: "qb" })
    element.reconstructions = [{ id: "qb", label: "Q. B.", sealed: false }]
    const root = element.shadowRoot!
    expect(root.getElementById("turn-add-show-event")!.getAttribute("aria-disabled")).toBe("true")
    element.reconstructions = [{ id: "qb", label: "Q. B.", sealed: true }]
    const form = await addTurn(element, "show-event", { from: "soon" })
    expect(form.hidden).toBe(false)
    expect(form.querySelector<HTMLInputElement>("[name=from]")!.validationMessage).not.toBe("")
    expect(element.event).not.toHaveProperty("shows")
  })

  it("puts a turn added where the last one ends, a second after it starts at least, and a reconstruction shown whole lasting its replay", async () => {
    files["https://example.org/d/interview.json"] = { version: 1, interviewOf: "qb", speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness" } },
      segments: [{ speaker: "witness", start: 10, text: "No end said." }] }
    const { element, changes } = await make({ ...event(), interviewOf: "qb", url: "interview.json" })
    element.reconstructions = [{ id: "qb", label: "Q. B.", sealed: true, duration: 20 }]
    tabs(element)[1].click()
    await wait(100)
    const root = element.shadowRoot!
    root.getElementById("turn-add-show-event")!.click()
    expect(root.querySelector<HTMLInputElement>("#turn-draft [name=at]")!.value).toBe("0:11")
    await addTurn(element, "show-event", { from: "5" })
    expect(lastTranscript(changes).segments.at(-1)).toMatchObject({ start: 11, end: 26, shows: { event: "qb", from: 5 } })
    root.getElementById("turn-add-say")!.click()
    expect(root.querySelector<HTMLInputElement>("#turn-draft [name=at]")!.value).toBe("0:26")
  })

  it("adds speech, and a picture shown, each at the time of the interview typed, among the turns", async () => {
    files["https://example.org/d/interview.json"] = { version: 1, interviewOf: "qb", speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness" } },
      segments: [{ speaker: "interviewer", start: 0, end: 4, text: "Look." }, { speaker: "witness", start: 60, end: 64, text: "That is it." }] }
    const { element, changes } = await make({ ...event(), interviewOf: "qb", url: "interview.json" })
    tabs(element)[1].click()
    await wait(100)
    const root = element.shadowRoot!
    root.getElementById("turn-add-say")!.click()
    // Where the last turn ends, already typed.
    expect(root.querySelector<HTMLInputElement>("#turn-draft [name=at]")!.value).toBe("1:04")
    // Who speaks next is the other party than the last who did.
    expect(root.querySelector<HTMLSelectElement>("#turn-draft [name=speaker]")!.value).toBe("interviewer")
    await addTurn(element, "say", { at: "0:30", text: "And then?" })
    await addTurn(element, "show-file", { at: "0:05", src: "https://example.org/sketch.jpg" })
    expect(lastTranscript(changes).segments.map(segment => [segment.start, segment.text ?? segment.shows?.src])).toEqual([
      [0, "Look."], [5, "https://example.org/sketch.jpg"], [30, "And then?"], [60, "That is it."]])
  })

  it("keeps in the file a speaker for each interviewer and each witness the summary names", async () => {
    const { element } = await make({ ...event(), by: [{ people: "BeauJerome" }, { people: "Ufologue2" }], interviewOf: ["qb", "jd"] })
    tabs(element)[2].click()
    await wait(200)
    // The editor draws only what is in view: the text it holds is the file.
    const json = JSON.parse((element as unknown as { fileEditor: { text: string } }).fileEditor.text) as { speakers: Record<string, unknown> }
    expect(json.speakers).toMatchObject({ interviewer2: { role: "interviewer", by: { people: "Ufologue2" } }, witness2: { role: "witness", of: "jd" } })
  })

  const dialogue = {
    version: 1, interviewOf: "qb",
    speakers: { interviewer: { role: "interviewer", by: { people: "BeauJerome" } }, witness: { role: "witness", title: "Q. B." } },
    proofreading: { interviewer: { status: "approved" }, witness: { status: "pending" } },
    segments: [
      { speaker: "interviewer", start: 0, end: 4, text: "Where were you?" },
      { speaker: "witness", start: 5, end: 9, text: "In the park.", refs: [{ at: 0.5 }] },
      { speaker: "witness", start: 10, end: 12, redacted: { reason: { en: "Private life" } } },
      { speaker: "interviewer", start: 12, end: 14, redacted: { reason: { en: "Private life" } } },
      { speaker: "witness", start: 15, end: 17, text: "Then it left." },
      { speaker: "witness", start: 18, end: 20, parts: [{ text: "No lights." }, { redacted: { reason: { en: "Place" } } }, { text: "That is all." }] }
    ]
  }

  it("reads the interview as a dialogue: who said what, the passages taken out as one gap with their reason, who has not proofread it", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element } = await make({ ...event(), url: "interview.json" })
    tabs(element)[1].click()
    await wait(100)
    const turns = [...element.shadowRoot!.querySelectorAll<HTMLElement>("#exchanges .turn")]
    expect(turns.map(turn => turn.querySelector(".who > :is(span, .who-pick)")!.textContent)).toEqual(["Jerome Beau", "Q. B.", "", "Q. B.", "Q. B."])
    // Whose voice a turn is, said by a click on its name: no other tool says it.
    expect(turns[1].querySelector(".who > .who-pick")!.getAttribute("popovertarget")).toBe("speaker-menu-1")
    expect([...turns[1].querySelectorAll(".turn-tools button")].map(button => button.textContent)).not.toContain("Who speaks…")
    expect(turns[1].querySelector(".said")!.textContent).toBe("In the park.")
    expect(turns[2].classList.contains("is-redacted")).toBe(true)
    // The reason is said, not left to a tooltip.
    expect((turns[2].querySelector(".redacted .bar") as HTMLElement).dataset.tip).toBe("Passage removed: Private life")
    // In the editor, a passage taken out says so where it was (and how many words, when that is known).
    expect(turns[2].querySelector(".redacted")!.textContent).toBe("Passage removed")
    // Only a stretch taken out: the rest is still there, the gap said in its place.
    expect(turns[4].querySelector(".said")!.textContent).toBe("No lights. Passage removed That is all.")
    expect((turns[4].querySelector(".said .bar") as HTMLElement).dataset.tip).toBe("Passage removed: Place")
    expect(turns[4].querySelectorAll(".said .bar")).toHaveLength(1)
    expect(element.shadowRoot!.querySelector("#exchanges .rr0-interview-status")!.textContent).toBe("Not proofread yet by: Q. B.")
    // The time of a turn is its tooltip: nothing of it is in the layout.
    expect(turns[0].dataset.time).toBe("00:00.0")
    expect(turns[1].dataset.time).toBe("00:05.0")
    expect(turns[0].querySelector(".when")).toBeNull()
  })

  const edited = (changes: { field: string, text?: string }[]) => JSON.parse(changes.filter(change => change.field === "transcript").at(-1)!.text!)

  it("says who has proofread it, and keeps it when a participant's box is ticked", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element, changes } = await make({ ...event(), url: "interview.json" })
    tabs(element)[1].click()
    await wait(100)
    const root = element.shadowRoot!
    expect(root.getElementById("review")!.textContent).toContain("Not proofread yet by: Q. B.")
    const boxes = [...root.querySelectorAll<HTMLInputElement>("#review input[type=checkbox]")]
    expect(boxes.map(box => box.checked)).toEqual([true, false])
    boxes[1].checked = true
    boxes[1].dispatchEvent(new Event("change"))
    await wait(100)
    expect(edited(changes).proofreading.witness.status).toBe("approved")
  })

  it("asks, of words a witness said, whether to link them to a value or take them out, where its host links them", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element, changes } = await make({ ...event(), url: "interview.json" })
    element.linksValues = true
    tabs(element)[1].click()
    await wait(100)
    const root = element.shadowRoot!
    const select = (segment: number, from: number, to: number) => {
      const said = root.querySelector(`#exchanges .turn[data-segment='${segment}'] .said`)!
      const text = [...said.childNodes].find(node => node.nodeType === Node.TEXT_NODE)!
      const range = document.createRange()
      range.setStart(text, from)
      range.setEnd(text, to)
      ;(root as ShadowRoot & { getSelection: () => unknown }).getSelection = () => ({ rangeCount: 1, getRangeAt: () => range, removeAllRanges: () => undefined })
      root.querySelector("#exchanges")!.dispatchEvent(new Event("pointerup"))
    }
    const choice = root.querySelector<HTMLElement>("#selection-choice")!
    const asked: unknown[] = []
    element.addEventListener("interviewlinkvalue", event => asked.push((event as CustomEvent).detail))
    // "it left", of "Then it left.": linked, with the words it rests on.
    select(4, 5, 12)
    await wait(10)
    expect(choice.hidden).toBe(false)
    root.querySelector<HTMLButtonElement>("#selection-link")!.click()
    expect(asked).toEqual([{ segment: 4, range: [5, 12], refs: [], quote: "it left" }])
    expect(root.querySelector<HTMLElement>("#redact-pop")!.hidden).toBe(true)
    // Taken out instead: the reason is asked, as ever.
    select(4, 0, 4)
    await wait(10)
    root.querySelector<HTMLButtonElement>("#selection-take-out")!.click()
    expect(choice.hidden).toBe(true)
    root.querySelector<HTMLInputElement>("#redact-reason")!.value = "noise"
    root.querySelector<HTMLButtonElement>("#redact-take")!.click()
    await wait(100)
    expect(edited(changes).segments[4].parts![0]).toEqual({ redacted: { reason: "noise", words: 1 } })
    // What the interviewer says is not a value: taken out only.
    select(0, 0, 5)
    await wait(10)
    expect(choice.hidden).toBe(true)
  })

  it("says under a turn the values it is the source of, each opening its value and with its way out", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element } = await make({ ...event(), url: "interview.json" })
    tabs(element)[1].click()
    await wait(100)
    const opened: string[] = []
    element.valueLinks = [
      { segment: 4, label: "Heading · A", open: () => opened.push("heading"), unlink: () => opened.push("unlinked") },
      { segment: 4, range: [5, 12], label: "Colour", open: () => opened.push("colour") }
    ]
    const refs = element.shadowRoot!.querySelector("#exchanges .turn[data-segment='4'] .value-refs")!
    const buttons = [...refs.querySelectorAll<HTMLButtonElement>(".value-ref")]
    expect(buttons.map(button => button.textContent)).toEqual(["Heading · A", "Colour it left"])
    buttons[1].click()
    refs.querySelector<HTMLButtonElement>(".ref-unlink")!.click()
    expect(opened).toEqual(["colour", "unlinked"])
    expect(element.shadowRoot!.querySelector("#exchanges .turn[data-segment='1'] .value-refs")).toBeNull()
  })

  it("takes a whole turn out and puts it back while its text is known", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element, changes } = await make({ ...event(), url: "interview.json" })
    tabs(element)[1].click()
    await wait(100)
    const tool = (index: number, label: string) => [...element.shadowRoot!.querySelectorAll<HTMLButtonElement>(`#exchanges .turn[data-segment="${index}"] .turn-tools button`)]
      .find(button => button.textContent === label)!
    tool(4, "Take all out").click()
    await wait(100)
    expect(edited(changes).segments[4]).toMatchObject({ redacted: { words: 3, reason: "taken out at proofreading" } })
    expect(edited(changes).segments[4].text).toBeUndefined()
    tool(4, "Restore all").click()
    await wait(100)
    expect(edited(changes).segments[4].text).toBe("Then it left.")
  })

  it("asks why where a passage is taken out, and says it again of a passage taken out pressed: free, the interview's own reasons offered first", async () => {
    files["https://example.org/d/interview.json"] = {
      ...dialogue,
      segments: dialogue.segments.map((segment, n) => n === 2 || n === 3 ? { ...segment, redacted: { reason: { en: "Private life", fr: "Vie privée" } } } : segment)
    }
    const { element, changes } = await make({ ...event(), url: "interview.json" })
    tabs(element)[1].click()
    await wait(100)
    const root = element.shadowRoot!
    const tool = (index: number, label: string) => [...root.querySelectorAll<HTMLButtonElement>(`#exchanges .turn[data-segment="${index}"] .turn-tools button`)]
      .find(button => button.textContent === label)!
    const pop = root.querySelector<HTMLElement>("#redact-pop")!
    const reason = root.querySelector<HTMLInputElement>("#redact-reason")!
    expect(pop.hidden).toBe(true)
    // The interview's own first, the most given first, then what passages are most often taken out for.
    const offered = [...root.querySelectorAll("#redact-reasons option")].map(option => option.textContent)
    expect(offered.slice(0, 3)).toEqual(["Private life", "Place", "identifying detail"])

    tool(0, "Take all out").click()
    await wait(100)
    expect(pop.hidden).toBe(false)
    expect(reason.value).toBe("taken out at proofreading")
    expect(root.querySelector<HTMLButtonElement>("#redact-restore")!.hidden).toBe(false)
    reason.value = "Private life"
    reason.dispatchEvent(new Event("change"))
    await wait(100)
    // One the interview gives is given again whole, its other languages with it.
    expect(edited(changes).segments[0].redacted!.reason).toEqual({ en: "Private life", fr: "Vie privée" })
    reason.value = "a reason of my own"
    reason.dispatchEvent(new Event("change"))
    await wait(100)
    expect(edited(changes).segments[0].redacted!.reason).toBe("a reason of my own")
    root.querySelector<HTMLButtonElement>("#redact-restore")!.click()
    await wait(100)
    expect(pop.hidden).toBe(true)
    expect(edited(changes).segments[0].text).toBe("Where were you?")

    // A gap standing for two turns taken out for the same reason is one gap: its reason changes for both.
    root.querySelector<HTMLElement>('#exchanges .turn[data-segment="2"] .bar')!.click()
    expect(pop.hidden).toBe(false)
    expect(reason.value).toBe("Private life")
    expect(root.querySelector<HTMLButtonElement>("#redact-restore")!.hidden).toBe(true)
    reason.value = "family"
    reason.dispatchEvent(new Event("change"))
    await wait(100)
    expect([edited(changes).segments[2].redacted!.reason, edited(changes).segments[3].redacted!.reason]).toEqual(["family", "family"])
  })

  it("links a witness's passage to a moment of their observation, named after it", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element, changes } = await make({ ...event(), url: "interview.json" })
    element.witnesses = [{ id: "qb", label: "Q. B.", moments: [{ at: 0.5, label: "A", note: "A light" }, { at: 3, label: "B", note: "It turns" }] }]
    tabs(element)[1].click()
    await wait(100)
    const root = element.shadowRoot!
    expect(root.querySelector("#exchanges .turn[data-segment='1'] .ref")!.textContent).toBe("AMoment A · A light")
    root.querySelector<HTMLButtonElement>("#moment-4-3")!.click()
    await wait(100)
    expect(edited(changes).segments[4].refs).toEqual([{ at: 3 }])
  })

  it("plays nothing without a recording, and says how to get one", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element } = await make({ ...event(), url: "interview.json" })
    await wait(100)
    const root = element.shadowRoot!
    expect(root.querySelector<HTMLButtonElement>(".player-play")!.disabled).toBe(true)
    expect(root.querySelector(".player-empty")!.textContent).toContain("No recording")
    expect(root.querySelector(".player-recordings")!.textContent).toBe("Recordings (0)")
    expect(root.querySelectorAll(".speaker-track .seg")).toHaveLength(6)
  })

  it("follows a passage to the moment of the observation it tells of", async () => {
    files["https://example.org/d/interview.json"] = dialogue
    const { element } = await make({ ...event(), url: "interview.json" })
    const seen: { sighting?: string, at: number }[] = []
    element.addEventListener("interviewseek", e => seen.push((e as CustomEvent<{ sighting?: string, at: number }>).detail))
    tabs(element)[1].click()
    await wait(100)
    element.shadowRoot!.querySelector<HTMLButtonElement>("#exchanges .ref")!.click()
    // With what was said there, for the observation to say where its moment was quoted.
    expect(seen).toEqual([{ sighting: "qb", at: 0.5, quote: "In the park." }])
  })

  it("says nothing was said when the interview has no transcript", async () => {
    const { element } = await make(event())
    tabs(element)[1].click()
    await wait(100)
    expect(part(element, "exchanges").textContent).toBe("Nothing was said yet.")
  })

  const load = async (element: InterviewEditorElement, name: string, content: string): Promise<void> => {
    const input = part(element, "import-file") as HTMLInputElement
    Object.defineProperty(input, "files", { configurable: true, value: [{ name, text: async () => content }] })
    input.dispatchEvent(new Event("change"))
    await wait(250)
  }

  it("loads a transcript that is not in our format, as best it can be read, naming the speakers the case names", async () => {
    const { element, changes } = await make({ ...event(), by: [{ people: "BeauJerome" }], interviewOf: "qb" })
    element.witnesses = [{ id: "qb", label: "Q. B." }]
    tabs(element)[2].click()
    await wait(200)
    await load(element, "call.txt", "[00:00:05] BeauJerome: Where were you?\n[00:00:09] Q. B.: In the park.\n[00:00:20] BeauJerome: And then?\n[00:00:25] Q. B.: It left.")
    // Read in its own time, which a loaded machine stretches past the load's fixed wait.
    for (let tries = 0; element.transcriptText === undefined && tries < 50; tries++) await wait(100)
    const json = JSON.parse(element.transcriptText!) as { segments: { speaker: string, start: number, text: string }[], speakers: Record<string, unknown>, transcription: { note: string } }
    expect(json.segments.map(segment => [segment.speaker, segment.start, segment.text])).toEqual([
      ["interviewer", 5, "Where were you?"], ["witness", 9, "In the park."], ["interviewer", 20, "And then?"], ["witness", 25, "It left."]
    ])
    expect(json.speakers).toMatchObject({ interviewer: { by: { people: "BeauJerome" } }, witness: { of: "qb" } })
    expect(json.transcription.note).toContain("call.txt")
    expect(changes.map(change => change.field)).toContain("transcript")
  })

  it("says so when a file holds nothing that reads as an interview", async () => {
    const { element } = await make(event())
    tabs(element)[2].click()
    await wait(200)
    await load(element, "empty.txt", "   ")
    expect(part(element, "file-note").hidden).toBe(false)
    expect(part(element, "file-note").textContent).toContain("not an interview transcript")
  })

  describe("transcribing the recording", () => {
    afterEach(() => ModuleRegistry.uninstall("test-transcription"))

    /** A way of transcribing given by a module: what it was asked, and what it finds. */
    const fake = (sendsAudio = false) => {
      const asked: number[] = []
      ModuleRegistry.install({
        id: "test-transcription", name: "Test",
        contributes: {
          transcription: [{
            id: "fake", name: "Fake", credit: "© test", creditUrl: "https://test.example",
            create: () => ({
              sendsAudio, engine: "fake-engine", downloadBytes: 5_000_000,
              transcribe: async ({ samples }: { samples: Float32Array }) => {
                asked.push(samples.length)
                return [{ start: 0.5, end: 2, text: "Where were you?" }, { start: 2.5, end: 4, text: "In the park." }]
              }
            })
          }]
        }
      })
      return asked
    }
    const withRecording = { ...transcript, recordings: [{ kind: "audio", src: "call.m4a" }] }
    /** The recording's bytes, and a browser's decoding of them: three seconds of 16 kHz sound. */
    const decodable = () => {
      const plain = fetch as unknown as (url: string) => Promise<unknown>
      vi.stubGlobal("fetch", vi.fn(async (url: string) => url.endsWith(".m4a")
        ? { ok: true, status: 200, headers: new Headers(), arrayBuffer: async () => new ArrayBuffer(8) }
        : plain(url)))
      vi.stubGlobal("OfflineAudioContext", class {
        async decodeAudioData() {
          return { numberOfChannels: 1, getChannelData: () => new Float32Array(48_000) }
        }
      })
    }
    const choose = (element: InterviewEditorElement, id: string) => {
      const select = part(element, "transcribe-source") as HTMLSelectElement
      select.value = id
      select.dispatchEvent(new Event("change"))
    }

    it("offers no transcription without a recording to transcribe, and offers it once there is one", async () => {
      fake()
      const { element } = await make(event())
      tabs(element)[1].click()
      expect(part(element, "transcribe").hidden).toBe(true)
      document.body.innerHTML = ""
      files["https://example.org/d/interview.json"] = withRecording
      const { element: recorded } = await make({ ...event(), url: "interview.json" })
      tabs(recorded)[1].click()
      await wait(100)
      expect(part(recorded, "transcribe").hidden).toBe(false)
    })

    it("says what each way does before anything goes: download a model, or send the recording to a service", async () => {
      files["https://example.org/d/interview.json"] = withRecording
      const { element } = await make({ ...event(), url: "interview.json" })
      tabs(element)[1].click()
      await wait(100)
      expect([...(part(element, "transcribe-source") as HTMLSelectElement).options].map(option => option.value).slice(0, 3)).toEqual(["whisper-browser", "groq", "openai"])
      expect(part(element, "transcribe-note").textContent).toContain("Nothing leaves your computer")
      expect(part(element, "transcribe-note").textContent).toContain("760 MB")
      expect(part(element, "transcribe-note").textContent).toContain("The current transcript will be replaced")
      expect(part(element, "transcribe-key-row").hidden).toBe(true)
      choose(element, "groq")
      expect(part(element, "transcribe-note").textContent).toContain("The recording will be sent to Groq")
      expect(part(element, "transcribe-note").classList.contains("message-warning")).toBe(true)
      expect(part(element, "transcribe-key-row").hidden).toBe(false)
      choose(element, "whisper-browser")
    })

    it("can be pressed for a service only once its key is typed", async () => {
      files["https://example.org/d/interview.json"] = withRecording
      const { element } = await make({ ...event(), url: "interview.json" })
      tabs(element)[1].click()
      await wait(100)
      const start = part(element, "transcribe-start") as HTMLButtonElement
      expect(start.disabled).toBe(false)
      choose(element, "groq")
      expect(start.disabled).toBe(true)
      const key = part(element, "transcribe-key") as HTMLInputElement
      key.value = "gsk_test"
      key.dispatchEvent(new Event("input"))
      expect(start.disabled).toBe(false)
      key.value = ""
      key.dispatchEvent(new Event("input"))
      expect(start.disabled).toBe(true)
      choose(element, "whisper-browser")
      expect(start.disabled).toBe(false)
    })

    it("opens where words of the exchanges are selected, to take them out for the reason typed there", async () => {
      files["https://example.org/d/interview.json"] = withRecording
      const { element, changes } = await make({ ...event(), url: "interview.json" })
      tabs(element)[1].click()
      await wait(100)
      const root = element.shadowRoot!
      const pop = root.querySelector<HTMLElement>("#redact-pop")!
      const said = root.querySelector("#exchanges .turn[data-segment='0'] .said")!
      const text = [...said.childNodes].find(node => node.nodeType === Node.TEXT_NODE)!
      const range = document.createRange()
      range.setStart(text, 0)
      range.setEnd(text, 5)
      // What Chromium gives of a selection within a shadow tree, which jsdom does not keep.
      ;(root as ShadowRoot & { getSelection: () => unknown }).getSelection = () => ({ rangeCount: 1, getRangeAt: () => range, removeAllRanges: () => undefined })
      // The words stay marked once the reason's field has taken the selection away.
      const highlights = new Map<string, unknown>()
      vi.stubGlobal("CSS", { highlights })
      vi.stubGlobal("Highlight", class { constructor(readonly range: Range) {} })
      root.querySelector("#exchanges")!.dispatchEvent(new Event("pointerup"))
      await wait(10)
      expect(pop.hidden).toBe(false)
      expect(highlights.has("rr0-redact-pending")).toBe(true)
      expect(root.querySelector<HTMLButtonElement>("#redact-take")!.hidden).toBe(false)
      const reason = root.querySelector<HTMLInputElement>("#redact-reason")!
      reason.value = "private life"
      root.querySelector<HTMLButtonElement>("#redact-take")!.click()
      await wait(100)
      expect(pop.hidden).toBe(true)
      expect(highlights.has("rr0-redact-pending")).toBe(false)
      expect(edited(changes).segments[0].parts![0]).toEqual({ redacted: { reason: "private life", words: 1 } })
    })

    it("makes what was found the transcript, every turn a voice to attribute, which a turn's Who speaks gives to a speaker", async () => {
      const asked = fake()
      files["https://example.org/d/interview.json"] = withRecording
      const { element, changes } = await make({ ...event(), url: "interview.json", by: [{ people: "BeauJerome" }], interviewOf: "qb" })
      element.witnesses = [{ id: "qb", label: "Q. B." }]
      decodable()
      tabs(element)[1].click()
      await wait(100)
      choose(element, "fake")
      ;(part(element, "transcribe-start") as HTMLButtonElement).click()
      for (let tries = 0; !part(element, "transcribe-note").textContent!.includes("Transcribed") && tries < 50; tries++) await wait(50)

      expect(asked).toEqual([48_000])
      expect(part(element, "transcribe-note").textContent).toContain("Transcribed by Fake")
      const json = JSON.parse(changes.filter(change => change.field === "transcript").at(-1)!.text!)
      expect(json.segments.map((segment: { speaker: string, text: string }) => [segment.speaker, segment.text])).toEqual([["voice", "Where were you?"], ["voice", "In the park."]])
      expect(json.speakers).toMatchObject({ interviewer: { by: { people: "BeauJerome" } }, witness: { of: "qb" }, voice: { role: "unattributed" } })
      expect(json.transcription).toMatchObject({ method: "automatic", engine: "fake-engine" })
      // The recording is the interview's still.
      expect(json.recordings).toEqual([{ kind: "audio", src: "call.m4a" }])

      const root = element.shadowRoot!
      for (let tries = 0; !root.querySelector("#speaker-1-witness") && tries < 50; tries++) await wait(50)
      root.querySelector<HTMLButtonElement>("#speaker-0-interviewer")!.click()
      await wait(100)
      root.querySelector<HTMLButtonElement>("#speaker-1-witness")!.click()
      await wait(100)
      const attributed = JSON.parse(changes.filter(change => change.field === "transcript").at(-1)!.text!)
      expect(attributed.segments.map((segment: { speaker: string }) => segment.speaker)).toEqual(["interviewer", "witness"])
      // No turn is the voice's any more: it is gone, and nobody waits for it to proofread.
      expect(Object.keys(attributed.speakers)).toEqual(["interviewer", "witness"])
      expect(Object.keys(attributed.proofreading)).toEqual(["interviewer", "witness"])
    })

    it("says why it could not, and changes nothing", async () => {
      ModuleRegistry.install({
        id: "test-transcription", name: "Test",
        contributes: {
          transcription: [{
            id: "fake", name: "Fake", credit: "© test", creditUrl: "https://test.example",
            create: () => ({ sendsAudio: true, engine: "fake", transcribe: async () => { throw new TranscriptionError("key") } })
          }]
        }
      })
      files["https://example.org/d/interview.json"] = withRecording
      const { element, changes } = await make({ ...event(), url: "interview.json" })
      decodable()
      tabs(element)[1].click()
      await wait(100)
      choose(element, "fake")
      ;(part(element, "transcribe-start") as HTMLButtonElement).click()
      for (let tries = 0; !part(element, "transcribe-note").classList.contains("message-error") && tries < 50; tries++) await wait(50)
      expect(part(element, "transcribe-note").textContent).toBe("The service refused the key.")
      expect(changes.filter(change => change.field === "transcript")).toEqual([])
      expect(part(element, "transcribe-stop").hidden).toBe(true)
    })
  })

  it("says what the interview was held through, among the media, and not nothing once one is said", async () => {
    const { element } = await make({ ...event(), medium: "phone" })
    const select = part(element, "medium") as HTMLSelectElement
    expect([...select.options].map(option => option.value)).toEqual(["in-person", "phone", "video", "chat", "email", "letter", "questionnaire", "other"])
    expect(select.value).toBe("phone")
    expect([...select.options].find(option => option.value === "video")!.textContent).toBe("Video call")
  })

  it("shows a placeholder for an interview that says none, which cannot be chosen and goes once a medium is", async () => {
    const { element, changes } = await make(event())
    const select = part(element, "medium") as HTMLSelectElement
    expect([...select.options][0]).toMatchObject({ value: "", disabled: true, hidden: true })
    select.value = "video"
    select.dispatchEvent(new Event("change", { bubbles: true }))
    expect(element.event!.medium).toBe("video")
    expect(changes.map(change => change.field)).toContain("medium")
    expect([...(part(element, "medium") as HTMLSelectElement).options].map(option => option.value)).not.toContain("")
  })

  it("keeps in the file the medium the summary says, and in the summary the medium the file says", async () => {
    const { element } = await make({ ...event(), medium: "phone" })
    tabs(element)[2].click()
    await wait(200)
    expect(fileJson(element).medium).toBe("phone")
    const select = part(element, "medium") as HTMLSelectElement
    select.value = "chat"
    select.dispatchEvent(new Event("change", { bubbles: true }))
    expect(fileJson(element).medium).toBe("chat")
    ;(element as unknown as { onEdited(text: string): void }).onEdited(JSON.stringify({ version: 1, medium: "email", speakers: {}, segments: [] }))
    expect(element.event!.medium).toBe("email")
    expect((part(element, "medium") as HTMLSelectElement).value).toBe("email")
  })
})


describe("A confidential answer sealed for a recipient", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    ModuleRegistry.uninstall("test-sealed")
    for (const key of Object.keys(files)) delete files[key]
  })

  const sealed = { version: 1, medium: "questionnaire", questionnaire: { id: "q", recipient: { id: "org", name: "Org", publicKey: { kty: "RSA", n: "x", e: "AQAB" } } },
    speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness" } },
    segments: [{ speaker: "interviewer", field: "A1", text: "Address" },
      { speaker: "witness", field: "A1", redacted: { reason: { en: "Precise address" }, sealed: { for: "org", alg: "RSA-OAEP-256+A256GCM", key: "k", iv: "i", data: "d" } } }] }
  const event = (): InterviewEvent => ({ type: "event", eventType: "interview", id: "interview-q", url: "interview-q.json", time: "2026-11-23", title: { en: "Q" } })
  const opening = (element: InterviewEditorElement) => element.shadowRoot!.querySelector<HTMLElement>("#exchanges .sealed-open")

  it("is opened in the exchanges by the module of its recipient, shown in the page only, and offers nothing without that module", async () => {
    files["https://example.org/d/interview-q.json"] = sealed
    const { element: bare } = await make(event())
    tabs(bare)[1].click()
    await wait(100)
    expect(opening(bare)).toBeNull()
    document.body.innerHTML = ""
    const opened: unknown[] = []
    ModuleRegistry.install({ id: "test-sealed", name: "Test", contributes: { sealed: [{ id: "org-sealed", name: "Org", credit: "", creditUrl: "",
      create: () => ({ recipient: "org", open: async (seal: unknown) => { opened.push(seal); return "12 rue des Lilas" } }) }] } })
    const { element, changes } = await make(event())
    tabs(element)[1].click()
    await wait(100)
    const button = opening(element)!.querySelector("button")!
    expect(button.textContent).toContain("Org")
    button.click()
    await wait(50)
    expect(opened).toHaveLength(1)
    expect(opening(element)!.querySelector(".opened")!.textContent).toBe("12 rue des Lilas")
    expect(changes).toEqual([])
    expect(element.transcriptText ?? "").not.toContain("Lilas")
  })
})

describe("The recordings of an interview", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
  })

  it("adds no recording after one left without its file, until it has one", async () => {
    const { element } = await make({ type: "event", eventType: "interview", id: "interview-r", time: "2026-11-23", title: { en: "R" } })
    const window = element.shadowRoot!.querySelector<HTMLDialogElement>(".recordings-window")!
    element.shadowRoot!.querySelector<HTMLButtonElement>(".player-recordings")!.click()
    const add = window.querySelector<HTMLButtonElement>(".recording-add")!
    expect(add.disabled).toBe(false)
    add.click()
    await wait(100)
    expect(window.querySelectorAll(".recording-row")).toHaveLength(1)
    expect(add.disabled).toBe(true)
    expect(add.title).not.toBe("")
    const src = window.querySelector<HTMLInputElement>(".recording-row input[type='text']")!
    src.value = "interview.mp3"
    src.dispatchEvent(new Event("input"))
    expect(add.disabled).toBe(false)
    src.dispatchEvent(new Event("change"))
    await wait(100)
    expect(window.querySelector<HTMLButtonElement>(".recording-add")!.disabled).toBe(false)
  })
})
