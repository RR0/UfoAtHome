import { afterEach, describe, expect, it, vi } from "vitest"
import { PlayShareCard } from "../../netlify/edge-functions/play-share-card.js"
import { ShareCard } from "../../site/ShareCard.js"

const PAGE = `<!doctype html><html><head>
  <title>Play any reconstruction — UFO@home</title>
  <meta name="description" content="General description.">
  <link rel="canonical" href="https://ufoathome.org/play/">
  <meta property="og:title" content="Play any reconstruction — UFO@home">
  <meta property="og:description" content="General description.">
  <meta property="og:url" content="https://ufoathome.org/play/">
  ${ShareCard.META}
</head><body></body></html>`

const reply = (body: unknown, type = "application/json") =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { headers: { "content-type": type } })

const page = () => reply(PAGE, "text/html; charset=utf-8")

describe("PlayShareCard", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("resolves a bare name where the Player looks for it, and a path from the site", () => {
    expect(PlayShareCard.candidates("Cussac", "https://ufoathome.org").slice(0, 2))
      .toEqual(["https://ufoathome.org/demo-data/observer-cussac.json", "https://ufoathome.org/demo-data/sky-test-cussac.json"])
    expect(PlayShareCard.candidates("/demo-data/case-cussac.json", "https://ufoathome.org"))
      .toEqual(["https://ufoathome.org/demo-data/case-cussac.json"])
    expect(PlayShareCard.candidates("javascript:alert(1)//x", "https://ufoathome.org")).toEqual([])
  })

  it("makes the card of an account from its observer, its summary's first paragraph and its picture", () => {
    const card = PlayShareCard.cardOf({
      observer: { firstNames: ["Lonnie"], lastName: "Zamora" },
      description: "A long account that is not what a card says.",
      summary: { en: "A police officer saw it.\n\nSecond paragraph.", fr: "Un policier l'a vu." },
      image: "photos/zamora.jpg"
    }, "https://ufoathome.org/demo-data/observer-zamora.json", "fr")
    expect(card).toEqual({
      title: "Lonnie Zamora",
      description: "Un policier l'a vu.",
      image: "https://ufoathome.org/demo-data/photos/zamora.jpg"
    })
  })

  it("names a case by its title and takes an RR0 image path from the root of its site", () => {
    const card = PlayShareCard.cardOf({ title: "Socorro", events: [], image: "/ufo/Socorro/portrait.jpg" },
      "https://rr0.org/ufo/Socorro/case.json", "en")
    expect(card).toMatchObject({ title: "Socorro", image: "https://rr0.org/ufo/Socorro/portrait.jpg" })
  })

  it("names a case, or an observer, said in several languages in the page's language, then English", () => {
    const title = { en: "Phantom airships and Betelgeuse (1896-1897)", fr: "Les dirigeables fantômes et Bételgeuse (1896-1897)" }
    expect(PlayShareCard.cardOf({ id: "Airships", title, events: [] }, "https://ufoathome.org/demo-data/airships-1897/case.json", "fr").title)
      .toBe("Les dirigeables fantômes et Bételgeuse (1896-1897)")
    expect(PlayShareCard.cardOf({ id: "Airships", title, events: [] }, "https://ufoathome.org/demo-data/airships-1897/case.json", "it").title)
      .toBe("Phantom airships and Betelgeuse (1896-1897)")
    const crowd = { title: { en: "The crowd of Davis Street", fr: "La foule de Davis Street" } }
    expect(PlayShareCard.cardOf({ observer: crowd }, "https://a.org/x.json", "fr").title).toBe("La foule de Davis Street")
  })

  it("says of an account without summary who saw it, in which case and when", () => {
    const time = { year: 2024, month: 8, day: 12, hour: 22, minute: 30 }
    const named = PlayShareCard.cardOf({ observer: { title: "Anne Martin" }, time }, "https://rr0.org/science/crypto/ufo/enquete/dossier/Cussac/sighting.json", "fr")
    expect(named.description).toBe("Anne Martin — Cussac, 12 août 2024, 22:30")
    const alone = PlayShareCard.cardOf({ observer: { title: "Anne Martin" }, time }, "https://ufoathome.org/demo-data/observer-x.json", "en")
    expect(alone.description).toBe("Anne Martin — August 12, 2024, 22:30")
  })

  it("says of an account without observer, or of a case, its date and what can be done with it", () => {
    const recording = PlayShareCard.cardOf({ time: "2024-08-12T22:30", place: [{ name: "Grenoble, Isère, France" }] }, "https://a.org/x/", "fr")
    expect(recording.description).toBe("12 août 2024, 22:30 · Grenoble, Isère, France. À rejouer sous le ciel réel de la date et du lieu qu'elle énonce.")
    const aCase = PlayShareCard.cardOf({ title: "Cussac", events: [], time: "1967-08-29 10:30" }, "https://a.org/case.json", "en")
    expect(aCase.description).toBe("August 29, 1967, 10:30. Replay it in the real sky of the date and place it states.")
  })

  it("derives only as much as the time states, and nothing without one", () => {
    expect(PlayShareCard.cardOf({ time: "1954", events: [] }, "https://a.org/x.json", "en").description).toMatch(/^1954\. /)
    expect(PlayShareCard.cardOf({ time: "1954-06", events: [] }, "https://a.org/x.json", "en").description).toMatch(/^June 1954\. /)
    expect(PlayShareCard.cardOf({ time: "~-3150", events: [] }, "https://a.org/x.json", "en").description).toBeUndefined()
    expect(PlayShareCard.cardOf({ id: "x" }, "https://a.org/x.json", "en").description).toBeUndefined()
  })

  it("prefers the summary the file states, on a case as on a recording", () => {
    expect(PlayShareCard.cardOf({ id: "x", time: "1954", summary: { en: "Said." } }, "https://a.org/x.json", "en").description).toBe("Said.")
    expect(PlayShareCard.cardOf({ title: "C", events: [], time: "1954", summary: "Dite." }, "https://a.org/case.json", "fr").description).toBe("Dite.")
  })

  it("gives a case without picture the one of its first account, not of a reading of it", async () => {
    const recordings: Record<string, unknown> = {
      "https://a.org/x/reading.json": { image: "reading.jpg", timeline: {} },
      "https://a.org/x/first.json": { image: "pics/first.jpg", timeline: {} }
    }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => recordings[url] ? reply(recordings[url]) : new Response("", { status: 404 })))
    const aCase = { title: "C", events: [
      { eventType: "sighting", interpretationOf: "z", url: "reading.json" },
      { eventType: "sighting", url: "first.json" }
    ] }
    expect(await PlayShareCard.firstAccountImage(aCase, "https://a.org/x/case.json")).toBe("https://a.org/x/pics/first.jpg")
    expect(await PlayShareCard.firstAccountImage({ events: [] }, "https://a.org/x/case.json")).toBeUndefined()
  })

  it("gives a link to a case opened on a reading the reading's picture, and keeps what it opens on in its address", async () => {
    const recordings: Record<string, unknown> = {
      "https://ufoathome.org/demo-data/case.json": { title: "C", events: [
        { eventType: "sighting", id: "a", url: "account.json" },
        { eventType: "sighting", interpretationOf: "a", url: "interpretation-x-aaf.json" },
        { eventType: "sighting", interpretationOf: "a", url: "interpretation-x-bare.json" }
      ] },
      "https://ufoathome.org/demo-data/account.json": { image: "share/account.jpg", timeline: {} },
      "https://ufoathome.org/demo-data/interpretation-x-aaf.json": { image: "share/aaf.jpg", timeline: {} },
      "https://ufoathome.org/demo-data/interpretation-x-bare.json": { timeline: {} }
    }
    vi.stubGlobal("fetch", vi.fn(async (url: string) => recordings[url] ? reply(recordings[url]) : new Response("", { status: 404 })))
    const aCase = recordings["https://ufoathome.org/demo-data/case.json"] as Record<string, unknown>
    const at = "https://ufoathome.org/demo-data/case.json"
    expect(await PlayShareCard.openedImage(aCase, at, "interpretation-x-aaf")).toBe("https://ufoathome.org/demo-data/share/aaf.jpg")
    // A reading without a picture says nothing, and the case falls back on its first account's; so does `all`.
    expect(await PlayShareCard.openedImage(aCase, at, "interpretation-x-bare.json")).toBeUndefined()
    expect(await PlayShareCard.openedImage(aCase, at, "all")).toBeUndefined()
    const result = await (await PlayShareCard.handle(
      new Request(`https://ufoathome.org/play/?file=${encodeURIComponent(at)}&events=interpretation-x-aaf&timeline=0`), { next: async () => page() })).text()
    expect(result).toContain("https://ufoathome.org/demo-data/share/aaf.jpg")
    expect(result).toContain("events=interpretation-x-aaf&amp;timeline=0")
  })

  it("refuses a picture that is not a web address, and cuts a long description at a word", () => {
    const card = PlayShareCard.cardOf({ id: "x", summary: "word ".repeat(100), image: "javascript:alert(1)" }, "https://a.org/x.json", "en")
    expect(card.image).toBeUndefined()
    expect(card.description!.length).toBeLessThanOrEqual(PlayShareCard.MAX_DESCRIPTION + 1)
    expect(card.description!.endsWith("word…")).toBe(true)
  })

  it("rewrites the card, escaping what the file says, and gives the link its own address", () => {
    const html = PlayShareCard.apply(PAGE, { title: 'A "quoted" <b>', description: "Said.", image: "https://x.org/a.jpg" },
      "https://ufoathome.org/play/?file=a")
    expect(html).toContain('<meta property="og:title" content="A &quot;quoted&quot; &lt;b&gt; — UFO@home">')
    expect(html).toContain('<meta property="og:image" content="https://x.org/a.jpg">')
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">')
    expect(html).toContain('<meta property="og:url" content="https://ufoathome.org/play/?file=a">')
    expect(html).toContain('<link rel="canonical" href="https://ufoathome.org/play/?file=a">')
    expect(html).not.toContain("og:image:width")
    expect(html).not.toContain("logo.png")
  })

  it("keeps the logo, and its size, when the recording has no picture", () => {
    const html = PlayShareCard.apply(PAGE, { title: "Cussac" }, "https://ufoathome.org/play/?file=cussac")
    expect(html).toContain("https://ufoathome.org/logo.png")
    expect(html).toContain('property="og:image:width" content="512"')
    expect(html).toContain('<meta name="twitter:card" content="summary">')
  })

  it("serves the page rewritten for a link to an observation", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply({ id: "x", observer: { title: "Cussac" }, timeline: {}, image: "c.jpg" })))
    const result = await PlayShareCard.handle(new Request("https://ufoathome.org/play/?file=/demo-data/x.json"), { next: async () => page() })
    const html = await result.text()
    expect(html).toContain('content="Cussac — UFO@home"')
    expect(html).toContain('<meta property="og:image" content="https://ufoathome.org/demo-data/c.jpg">')
  })

  it("serves the page untouched when there is nothing to read", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 404 })))
    const untouched = async (url: string) => (await PlayShareCard.handle(new Request(url), { next: async () => page() })).text()
    expect(await untouched("https://ufoathome.org/play/")).toBe(PAGE)
    expect(await untouched("https://ufoathome.org/play/?file=/missing.json")).toBe(PAGE)
  })

  it("serves the page untouched when the file is not JSON, or the request is not a page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => reply("<html>", "text/html")))
    expect(await (await PlayShareCard.handle(new Request("https://ufoathome.org/play/?file=/a.json"), { next: async () => page() })).text()).toBe(PAGE)
    const css = await PlayShareCard.handle(new Request("https://ufoathome.org/play/?file=/a.json"), { next: async () => reply("a{}", "text/css") })
    expect(await css.text()).toBe("a{}")
  })
})
