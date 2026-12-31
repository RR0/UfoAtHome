import { afterEach, describe, expect, it, vi } from "vitest"
import { register, INTERVIEW_SEEK_EVENT } from "../../src/component/InterviewElement.js"
import type { InterviewElement } from "../../src/component/InterviewElement.js"

register()

const files: Record<string, unknown> = {}
const wait = (ms = 40) => new Promise(resolve => setTimeout(resolve, ms))

const interview = {
  version: 1, interviewOf: "jv",
  speakers: { interviewer: { role: "interviewer", by: { people: "CoulthartRoss" } }, witness: { role: "witness", by: { people: "ValleeJacques" } } },
  segments: [
    { speaker: "interviewer", text: "When did you meet him?" },
    { speaker: "witness", text: "I met <a href=\"../people/h/HynekJosefAllen/\" title=\"J. Allen Hynek\">Allen Hynek</a> in 1960.", refs: [{ at: 12 }] },
    { speaker: "interviewer", text: "Since <i lang=\"en\">Fastwalker</i> and <a href=\"../book/si/\"><i>Science interdite</i></a>&nbsp;? 5 < 6 <script>window.hacked = true</script><b onclick=\"window.hacked = true\">!</b>" },
    { speaker: "witness", parts: [{ text: "He lived in" }, { redacted: { reason: { en: "Address" } } }, { text: ", near <i>Chicago</i>." }] }
  ]
}

const make = async (attributes: Record<string, string>): Promise<InterviewElement> => {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
    ok: url in files, status: url in files ? 200 : 404, json: () => Promise.resolve(structuredClone(files[url]))
  })))
  const element = document.createElement("rr0-interview") as InterviewElement
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
  document.body.appendChild(element)
  await wait()
  return element
}

describe("InterviewElement", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.unstubAllGlobals()
    for (const key of Object.keys(files)) delete files[key]
  })

  it("shows a player over the dialogue when asked, reading it aloud with a voice of the device's when there is no recording, and none it cannot play", async () => {
    files["https://example.org/time/talk.json"] = { ...interview, language: "en" }
    const voices = [{ name: "Daniel", lang: "en-GB", localService: true }]
    vi.stubGlobal("speechSynthesis", { getVoices: () => voices, speak: vi.fn(), cancel: vi.fn(), addEventListener: vi.fn() })
    vi.stubGlobal("SpeechSynthesisUtterance", class {})
    const plain = await make({ src: "https://example.org/time/talk.json" })
    expect(plain.querySelector(".rr0-interview-player")).toBeNull()
    const playable = await make({ src: "https://example.org/time/talk.json", playable: "" })
    const player = playable.querySelector<HTMLElement>(".rr0-interview-player")!
    expect(player.hidden).toBe(false)
    expect(player.querySelector<HTMLButtonElement>(".player-play")!.disabled).toBe(false)
    // A reader gives no recording: that is the editor's.
    expect(player.querySelector<HTMLElement>(".player-recordings")!.hidden).toBe(true)
    // Playing, the voice tells its time at every frame: the button keeps its insides, or a press and its release would land on two
    // different nodes and Pause would take no click.
    const play = player.querySelector<HTMLButtonElement>(".player-play")!
    play.click()
    const icon = play.firstChild
    const voice = (playable as unknown as { player: { voice: { tick(): void, playing: boolean } } }).player.voice
    voice.tick()
    voice.tick()
    expect(play.firstChild).toBe(icon)
    play.click()
    expect(voice.playing).toBe(false)
    // A voice that would send the text away is no voice to read it: nothing to play, no player.
    voices[0].localService = false
    playable.setAttribute("src", "https://example.org/time/talk.json?again")
    files["https://example.org/time/talk.json?again"] = { ...interview, language: "en" }
    await wait()
    expect(playable.querySelector<HTMLElement>(".rr0-interview-player")!.hidden).toBe(true)
  })

  it("plays what a turn showed along with the interview, in its turn: its part at the time spent there, at its own rate, stopped at its end", async () => {
    files["https://example.org/time/feedback.json"] = {
      version: 1, interviewOf: "qb", speakers: { interviewer: { role: "interviewer" }, witness: { role: "witness" } },
      segments: [
        { speaker: "interviewer", start: 0, end: 4, text: "Look." },
        { speaker: "interviewer", start: 4, end: 14, shows: { event: "qb", from: 10, to: 26 } },
        { speaker: "witness", start: 14, end: 18, text: "Higher." }
      ]
    }
    const calls: string[] = []
    let played = 0
    const element = await make({ src: "https://example.org/time/feedback.json" })
    element.shownPlayer = id => Object.defineProperty(Object.assign(document.createElement("div"), {
      seekTo: (seconds: number) => { played = seconds; calls.push(`seek ${id} ${seconds}`) },
      play: () => calls.push("play"), pause: () => calls.push("pause"), playbackRate: 2
    }), "playedSeconds", { get: () => played }) as never
    element.playAlong(2, true)
    expect(element.querySelector(".shown-replay")).toBeNull()
    element.playAlong(6, true)
    // Two seconds into the turn, at twice its pace: four seconds after where it was shown from.
    expect(element.querySelector(".turn.shows .shown .shown-replay")).not.toBeNull()
    expect(calls).toEqual(["seek qb 14", "play"])
    element.playAlong(6.2, true)
    expect(calls.slice(2)).toEqual(["play"])
    // Past its end, it stays there; paused with the interview, or left, it stops.
    element.playAlong(13, true)
    expect(calls.slice(3)).toEqual(["seek qb 26", "pause"])
    element.playAlong(15, true)
    expect(calls.at(-1)).toBe("pause")
  })

  it("reads the file at its address as a dialogue, in its own children where the page's styles reach", async () => {
    files["https://example.org/time/interview.json"] = interview
    const element = await make({ src: "https://example.org/time/interview.json" })
    expect(element.shadowRoot).toBeNull()
    const turns = [...element.querySelectorAll<HTMLElement>(".turn")]
    expect(turns.map(turn => turn.querySelector(".who")!.textContent)).toEqual(["Ross Coulthart", "Jacques Vallee", "Ross Coulthart", "Jacques Vallee"])
    expect(document.head.querySelectorAll("style[data-rr0-interview]")).toHaveLength(1)
  })

  it("shows what was said as the HTML it is, its addresses relative to the file", async () => {
    files["https://example.org/time/interview.json"] = interview
    const element = await make({ src: "https://example.org/time/interview.json" })
    const said = element.querySelectorAll(".turn .said")
    const link = said[1].querySelector("a")!
    expect(link.textContent).toBe("Allen Hynek")
    expect(link.href).toBe("https://example.org/people/h/HynekJosefAllen/")
    expect(link.title).toBe("J. Allen Hynek")
    expect(said[1].textContent).toBe("I met Allen Hynek in 1960.")
    const [foreign, title] = [...said[2].querySelectorAll("i")]
    expect(foreign.lang).toBe("en")
    expect(title.closest("a")!.href).toBe("https://example.org/book/si/")
    expect(said[2].textContent).toBe("Since Fastwalker and Science interdite\u00a0? 5 < 6 !")
  })

  it("leaves scripts and handlers out of what was said", async () => {
    files["https://example.org/time/interview.json"] = interview
    const element = await make({ src: "https://example.org/time/interview.json" })
    const said = element.querySelectorAll(".turn .said")[2]
    expect(said.querySelector("script")).toBeNull()
    expect(said.querySelector("b")!.hasAttribute("onclick")).toBe(false)
  })

  it("keeps a stretch taken out as a bar that says why, the rest as said", async () => {
    files["https://example.org/time/interview.json"] = interview
    const element = await make({ src: "https://example.org/time/interview.json" })
    const said = element.querySelectorAll(".turn .said")[3]
    expect((said.querySelector(".bar") as HTMLElement).dataset.tip).toBe("Passage removed: Address")
    expect(said.querySelector("i")!.textContent).toBe("Chicago")
    expect(said.textContent).toBe("He lived in , near Chicago.")
  })

  it("does not name again a speaker who goes on", async () => {
    const element = await make({})
    element.interview = { version: 1, speakers: { a: { role: "interviewer" }, b: { role: "witness" } }, segments: [
      { speaker: "a", text: "Q" }, { speaker: "b", text: "A1" }, { speaker: "b", text: "A2" }, { speaker: "a", text: "Q2" }
    ] }
    expect([...element.querySelectorAll(".turn")].map(turn => turn.classList.contains("goes-on"))).toEqual([false, false, true, false])
    // What one speaker says before another speaks is one intervention, pointed at as a whole.
    expect([...element.querySelectorAll(".intervention")].map(intervention => intervention.querySelectorAll(".turn").length)).toEqual([1, 2, 1])
  })

  it("keeps an intervention whole across a passage of its speaker taken out, and ends it when another speaker takes the floor", async () => {
    const element = await make({})
    const gone = { reason: { en: "Private life" } }
    element.interview = { version: 1, speakers: { a: { role: "interviewer" }, b: { role: "witness", title: "Q. B." } }, segments: [
      { speaker: "b", redacted: gone }, { speaker: "b", text: "B1" }, { speaker: "b", redacted: { reason: { en: "Place" } } }, { speaker: "b", text: "B2" },
      { speaker: "a", text: "A1" }, { speaker: "a", redacted: gone }, { speaker: "b", redacted: gone }, { speaker: "a", text: "A2" }
    ] }
    const interventions = [...element.querySelectorAll(".intervention")]
    expect(interventions.map(intervention => intervention.querySelectorAll(".turn").length)).toEqual([4, 2, 1])
    // Named once, at its first turn that is not taken out.
    expect([...interventions[0].querySelectorAll(".turn")].map(turn => turn.classList.contains("goes-on"))).toEqual([false, false, false, true])
    expect(interventions[2].querySelector(".turn")!.classList.contains("goes-on")).toBe(false)
  })

  it("says nothing of proofreading when the file does not say who has proofread it", async () => {
    files["https://example.org/time/interview.json"] = interview
    const element = await make({ src: "https://example.org/time/interview.json" })
    expect(element.querySelector<HTMLElement>(".rr0-interview-status")!.hidden).toBe(true)
  })

  it("says where the interview can be checked: a link for a web address, no click for any other, nothing when the file does not say", async () => {
    files["https://example.org/sources.json"] = { ...interview, speakers: { ...interview.speakers, witness: { role: "witness", title: { fr: "Un témoin", en: "A witness" } } }, sources: [
      { title: { en: "The interview", fr: "L'entretien" }, authors: ["Rayl, A. J. S."], publication: { publisher: "Omni", time: "1994-04" }, url: "https://example.org/omni" },
      { title: "Not a page", url: "javascript:alert(1)" }
    ] }
    const element = await make({ src: "https://example.org/sources.json" })
    const sources = element.querySelector<HTMLElement>(".rr0-interview-sources")!
    // At hand, not over the dialogue: a popover its button opens.
    expect(element.sourcesButton.hidden).toBe(false)
    expect(element.sourcesButton.textContent).toBe("Sources")
    expect(element.sourcesButton.getAttribute("popovertarget")).toBe(sources.id)
    expect(sources.hasAttribute("popover")).toBe(true)
    const items = [...sources.querySelectorAll("li")]
    expect(items.map(item => item.textContent)).toEqual(["The interview, Rayl, A. J. S., Omni, 1994-04", "Not a page"])
    expect(sources.querySelectorAll("a")).toHaveLength(1)
    expect(sources.querySelector("a")!.href).toBe("https://example.org/omni")
    // Named in the reader's language, whichever the file gives first.
    expect(element.querySelectorAll(".who")[1].textContent).toBe("A witness")
    files["https://example.org/unsourced.json"] = interview
    expect((await make({ src: "https://example.org/unsourced.json" })).sourcesButton.hidden).toBe(true)
  })

  it("follows a passage to its moment: told to the page, and shown by the player it names", async () => {
    files["https://example.org/time/interview.json"] = interview
    const player = document.createElement("div") as HTMLDivElement & { seekTo: (seconds: number, sighting?: string) => void }
    player.id = "player"
    const seeks: [number, string | undefined][] = []
    player.seekTo = (seconds, sighting) => seeks.push([seconds, sighting])
    document.body.appendChild(player)
    const element = await make({ src: "https://example.org/time/interview.json", player: "player" })
    const told: unknown[] = []
    element.addEventListener(INTERVIEW_SEEK_EVENT, event => told.push((event as CustomEvent).detail))
    // Played from that moment, as the player's own play button says.
    expect(element.querySelector(".ref svg")).not.toBeNull()
    expect(element.querySelector(".ref")!.textContent).toBe("00:12.0")
    element.querySelector<HTMLButtonElement>(".ref")!.click()
    expect(told).toEqual([{ sighting: "jv", at: 12, quote: "I met Allen Hynek in 1960." }])
    expect(seeks).toEqual([[12, "jv"]])
  })

  it("fetches its file once when it is in the page before it is defined", async () => {
    files["https://example.org/time/interview.json"] = interview
    await make({})
    document.body.innerHTML = `<rr0-interview src="https://example.org/time/interview.json"></rr0-interview>`
    await wait()
    expect((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls).toHaveLength(1)
    expect(document.querySelectorAll("rr0-interview .turn")).toHaveLength(4)
  })

  it("says nothing was said when the file cannot be read", async () => {
    const element = await make({ src: "https://example.org/time/missing.json" })
    expect(element.querySelector(".rr0-interview-turns")!.textContent).toBe("Nothing was said yet.")
  })
})
