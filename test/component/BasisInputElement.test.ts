import { describe, expect, it } from "vitest"
import { BasisInputElement, register } from "../../src/component/BasisInputElement.js"
import { HintElement } from "../../src/component/HintElement.js"

const sourceMessages = {
  field: "What it rests on",
  kinds: { none: "Nothing named", said: "What the witness said", document: "A document", picture: "A picture", tool: "A tool" },
  interviewField: "Interview", segmentField: "Passage", documentField: "Title", atField: "Where in it", urlField: "Address",
  pictureField: "Picture", toolField: "Tool",
  fitted: "Fitted by the author of a reading.",
  segmentUnnamed: "Turn {n}", interviewOnly: "The case's interview", openSaid: "See it in the interview",
  incoherence: { "established-on-said": "Established owes nothing to the account.", "fitted-with-source": "Fitted rests on nothing else." }
}

const messages = {
  title: "How this value was obtained", basisField: "Basis", howField: "How", rationaleField: "Rationale",
  basis: { established: "established", stated: "stated", measured: "measured", derived: "derived", assumed: "assumed", fitted: "fitted" }
}

function mounted(): BasisInputElement {
  register()
  const element = document.createElement(BasisInputElement.TAG) as BasisInputElement
  element.messages = messages
  document.body.append(element)
  return element
}

describe("BasisInputElement", () => {
  it("says what a value stands on, its rationale as its tooltip", () => {
    const element = mounted()
    expect(element.pill.dataset.basis).toBe("stated")
    element.entry = { basis: "assumed", rationale: "Nobody measured it" }
    expect(element.pill.textContent).toBe("assumed")
    expect(element.pill.title).toContain("Nobody measured it")
  })

  it("opens a window where its basis and rationale are said, and reports each change", () => {
    const element = mounted()
    const reported: unknown[] = []
    element.addEventListener("basischange", event => reported.push((event as CustomEvent).detail.entry))
    element.pill.click()
    const window = element.openWindow!
    const basis = window.querySelector("select")!
    basis.value = "derived"
    basis.dispatchEvent(new Event("change"))
    const rationale = window.querySelector("textarea")!
    rationale.value = "From the road's width"
    rationale.dispatchEvent(new Event("change"))
    expect(reported).toEqual([{ basis: "derived" }, { basis: "derived", rationale: "From the road's width" }])
    // Every basis the format knows, strongest first: a reader of the window sees the whole scale, not the three in the middle.
    expect([...basis.options].map(option => option.value)).toEqual(["established", "measured", "stated", "derived", "assumed", "fitted"])
    // No list of ways given: none shown.
    expect(window.querySelectorAll("select").length).toBe(1)
    basis.value = "stated"
    rationale.value = ""
    rationale.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toBeUndefined()
  })

  it("says what the value rests on: the turn of speech of an interview the witness said it in", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.choices = { interviews: [
      { id: "interview-1", label: "Interview of Q. B.", segments: [{ index: 0, label: "Q. B.: a light over the wood" }, { index: 1, label: "" }] },
      { id: "interview-2", label: "Second interview of Q. B.", segments: [{ index: 0, label: "Q. B.: higher than I said" }] }
    ] }
    const reported: unknown[] = []
    element.addEventListener("basischange", event => reported.push((event as CustomEvent).detail.entry))
    element.pill.click()
    const window = element.openWindow!
    const kind = [...window.querySelectorAll("select")].find(select => [...select.options].some(option => option.value === "said"))!
    kind.value = "said"
    kind.dispatchEvent(new Event("change"))
    // The interview corrected is the one cited: which interview each value cites IS the history of what the witness said.
    const selects = [...window.querySelectorAll("select")]
    const which = selects[selects.indexOf(kind) + 1]!
    which.value = "interview-2"
    which.dispatchEvent(new Event("change"))
    // No passage is taken for the author: an interview picked says nothing until one of its turns is.
    expect(reported.at(-1)).toBeUndefined()
    const turn = [...window.querySelectorAll("select")].at(-1)!
    turn.value = "0"
    turn.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toEqual({ basis: "stated", source: { said: { interview: "interview-2", segment: 0 } } })
    // A turn whose text is not known is still one to point at.
    which.value = "interview-1"
    which.dispatchEvent(new Event("change"))
    const segment = [...window.querySelectorAll("select")].at(-1)!
    expect([...segment.options].map(option => option.text)).toEqual(["—", "Q. B.: a light over the wood", "Turn 2"])
    segment.value = "1"
    segment.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toEqual({ basis: "stated", source: { said: { interview: "interview-1", segment: 1 } } })
    // A value that names what it rests on says so on its pill, without being opened.
    expect(element.pill.dataset.sourced).toBe("yes")
  })

  it("takes the author back to the passage a value rests on, once one is picked", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.choices = { interviews: [{ id: "interview-1", label: "Interview of Q. B.", segments: [{ index: 0, label: "a" }, { index: 1, label: "b" }] }] }
    element.entry = { basis: "stated", source: { said: { interview: "interview-1", segment: 1, range: [3, 9] } } }
    const asked: unknown[] = []
    element.addEventListener(BasisInputElement.OPEN_SAID_EVENT, event => asked.push((event as CustomEvent).detail.said))
    element.pill.click()
    const window = element.openWindow!
    const open = window.querySelector<HTMLButtonElement>(".basis-open-said")!
    expect(open.hidden).toBe(false)
    open.click()
    expect(asked).toEqual([{ interview: "interview-1", segment: 1, range: [3, 9] }])
    // No passage picked: nowhere to go.
    const turn = [...window.querySelectorAll("select")].at(-1)!
    turn.value = ""
    turn.dispatchEvent(new Event("change"))
    expect(open.hidden).toBe(true)
  })

  it("names a document with where in it and its address, and a picture only among the recording's", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.choices = { pictures: [{ id: "photo-1", label: "From the wall, 1968" }] }
    const reported: unknown[] = []
    element.addEventListener("basischange", event => reported.push((event as CustomEvent).detail.entry))
    element.pill.click()
    const window = element.openWindow!
    const kind = [...window.querySelectorAll("select")].find(select => [...select.options].some(option => option.value === "document"))!
    // No interview to point at: that kind is not offered at all, rather than offered empty.
    expect([...kind.options].map(option => option.value)).toEqual(["none", "document", "picture", "tool"])
    kind.value = "document"
    kind.dispatchEvent(new Event("change"))
    const [title, at, url] = [...window.querySelectorAll("input")]
    title!.value = "GEIPAN questionnaire"
    at!.value = "question 14"
    url!.value = "https://example.org/q.pdf"
    url!.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toEqual({ basis: "stated", source: { document: "GEIPAN questionnaire", at: "question 14", url: "https://example.org/q.pdf" } })
    kind.value = "picture"
    kind.dispatchEvent(new Event("change"))
    const picture = [...window.querySelectorAll("select")].at(-1)!
    picture.value = "photo-1"
    picture.dispatchEvent(new Event("change"))
    // One source at a time: the document it named is gone, not kept beside the picture.
    expect(reported.at(-1)).toEqual({ basis: "stated", source: { picture: "photo-1" } })
  })

  it("leaves a fitted value resting on the reading alone: no fields, and whatever was named goes", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.entry = { basis: "derived", source: { tool: "QGIS" } }
    const reported: unknown[] = []
    element.addEventListener("basischange", event => reported.push((event as CustomEvent).detail.entry))
    element.pill.click()
    const window = element.openWindow!
    const basis = window.querySelector("select")!
    basis.value = "fitted"
    basis.dispatchEvent(new Event("change"))
    expect(window.querySelector(".basis-source-free")?.textContent).toBe(sourceMessages.fitted)
    // Nothing to fill in, and the tool it rested on is not carried over: it comes from the reading that turned it.
    expect(reported.at(-1)).toEqual({ basis: "fitted" })
    expect(element.pill.dataset.sourced).toBeUndefined()
  })

  it("proposes stated for an established value once it rests on what the witness said, and warns when turned back", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.choices = { interviews: [{ id: "interview-1", label: "Interview of Q. B.", segments: [{ index: 0, label: "a" }] }] }
    element.entry = { basis: "established", rationale: "The register" }
    const reported: unknown[] = []
    element.addEventListener("basischange", event => reported.push((event as CustomEvent).detail.entry))
    element.pill.click()
    const window = element.openWindow!
    const basis = window.querySelector("select")!
    const warning = window.querySelector<HTMLElement>(".basis-incoherent")!
    expect(warning.hidden).toBe(true)
    const kind = [...window.querySelectorAll("select")].find(select => [...select.options].some(option => option.value === "said"))!
    kind.value = "said"
    kind.dispatchEvent(new Event("change"))
    const turn = [...window.querySelectorAll("select")].at(-1)!
    turn.value = "0"
    turn.dispatchEvent(new Event("change"))
    expect(basis.value).toBe("stated")
    expect(reported.at(-1)).toEqual({ basis: "stated", rationale: "The register", source: { said: { interview: "interview-1", segment: 0 } } })
    // Proposed, not imposed: turned back, it is kept, and the window and the pill say why it does not hold.
    basis.value = "established"
    basis.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toMatchObject({ basis: "established", source: { said: { segment: 0 } } })
    expect(warning.hidden).toBe(false)
    expect(warning.textContent).toBe(sourceMessages.incoherence["established-on-said"])
    expect(element.pill.dataset.incoherent).toBe("established-on-said")
    expect(element.pill.title).toContain(sourceMessages.incoherence["established-on-said"])
  })

  it("keeps what an assumed value was guessed from", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.entry = { basis: "assumed", rationale: "The hour is not given", source: { document: "Ruppelt", at: "ch. 8" } }
    const reported: unknown[] = []
    element.addEventListener("basischange", event => reported.push((event as CustomEvent).detail.entry))
    element.pill.click()
    const window = element.openWindow!
    expect(window.querySelector(".basis-source-free")).toBeNull()
    const rationale = window.querySelector("textarea")!
    rationale.value = "The hour is not given; the night is"
    rationale.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toEqual({ basis: "assumed", rationale: "The hour is not given; the night is", source: { document: "Ruppelt", at: "ch. 8" } })
    expect(element.pill.dataset.incoherent).toBeUndefined()
  })

  it("shows a document's title said in several languages in the reader's, and keeps the others when it is edited", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.entry = { basis: "assumed", source: { document: { en: "The Report", fr: "Le rapport" }, at: "ch. 8" } }
    const reported: unknown[] = []
    element.addEventListener("basischange", event => reported.push((event as CustomEvent).detail.entry))
    element.pill.click()
    const [title, at] = [...element.openWindow!.querySelectorAll("input")]
    expect(title!.value).toBe("The Report")
    at!.value = "ch. 9"
    at!.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toEqual({ basis: "assumed", source: { document: { en: "The Report", fr: "Le rapport" }, at: "ch. 9" } })
    title!.value = "The Report on UFOs"
    title!.dispatchEvent(new Event("change"))
    expect(reported.at(-1)).toEqual({ basis: "assumed", source: { document: { en: "The Report on UFOs", fr: "Le rapport" }, at: "ch. 9" } })
  })

  it("says a fitted value that names a source does not hold", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.entry = { basis: "fitted", source: { tool: "QGIS" } }
    expect(element.pill.dataset.incoherent).toBe("fitted-with-source")
    element.pill.click()
    expect(element.openWindow!.querySelector<HTMLElement>(".basis-incoherent")!.textContent).toBe(sourceMessages.incoherence["fitted-with-source"])
  })

  it("makes an established value stated when a passage is pointed at for it", () => {
    const element = mounted()
    element.entry = { basis: "established" }
    element.adoptSource({ said: { segment: 2 } })
    expect(element.pill.dataset.basis).toBe("stated")
    element.entry = { basis: "measured" }
    element.adoptSource({ said: { segment: 2 } })
    expect(element.pill.dataset.basis).toBe("measured")
    // A guess made from what was said stays a guess; a fitted value owes nothing to the account, so resting on it makes it stated.
    element.entry = { basis: "assumed" }
    element.adoptSource({ said: { segment: 2 } })
    expect(element.pill.dataset.basis).toBe("assumed")
    element.entry = { basis: "fitted" }
    element.adoptSource({ said: { segment: 2 } })
    expect(element.pill.dataset.basis).toBe("stated")
  })

  it("is not asked for where its host does not keep it", () => {
    const element = mounted()
    element.sourceMessages = sourceMessages
    element.sourceKept = false
    element.pill.click()
    expect(element.openWindow!.querySelector(".basis-source")).toBeNull()
  })
})

describe("A justification in several languages", () => {
  it("is edited in the interface's language, the others kept, and a plain one stays plain", () => {
    expect(BasisInputElement.rationaleWritten("the report", "le rapport", "fr")).toEqual({ rationale: "le rapport" })
    expect(BasisInputElement.rationaleWritten({ en: "the report", fr: "le rapport" }, "le rapport, p. 3", "fr"))
      .toEqual({ rationale: { en: "the report", fr: "le rapport, p. 3" } })
    // Emptied in one language, it goes from that one; emptied in its last, it goes.
    expect(BasisInputElement.rationaleWritten({ en: "the report", fr: "le rapport" }, "", "fr")).toEqual({ rationale: { en: "the report" } })
    expect(BasisInputElement.rationaleWritten({ fr: "le rapport" }, "", "fr")).toEqual({})
  })
})

describe("HintElement", () => {
  it("says what a label leaves out, on hover and pressed", () => {
    const hint = HintElement.of("width, and height above the eye")
    document.body.append(hint)
    const button = hint.querySelector("button")!
    expect(button.title).toBe("width, and height above the eye")
    const popup = hint.querySelector<HTMLElement>(".hint-pop")!
    expect(popup.hidden).toBe(true)
    button.click()
    expect(popup.hidden).toBe(false)
  })
})
