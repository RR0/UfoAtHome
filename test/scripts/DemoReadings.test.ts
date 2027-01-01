import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { DemoCatalogue, demoPlayUrl } from "../../site/content/DemoCatalogue.js"
import { DemoReadings } from "../../site/content/DemoReadings.js"
import { DemoCards } from "../../site/content/DemoCards.js"
import { DemoIndex } from "../../site/content/DemoIndex.js"
import { HomePage } from "../../site/content/HomePage.js"
import { CaseSession } from "../../src/component/CaseSession.js"
import { sightingDurationMs } from "../../src/engine/model/Sighting.js"
import { fromSightingJson } from "../../src/engine/persistence/sightingJson.js"

const read = (path: string) => JSON.parse(readFileSync("public" + path, "utf8"))
const readings = new DemoReadings(read)
const catalogue = new DemoCatalogue(demo => readings.resolve(demo))
const cases = catalogue.demos.filter(demo => demo.playSrc)
const demo = (id: string) => catalogue.demos.find(d => d.id === id)!

describe("Catalogue playback", () => {
  it.each(cases)("$id opens the featured observation or its selected reading", item => {
    const url = new URL(demoPlayUrl(item), "https://ufoathome.org")
    const session = new CaseSession(read(item.playSrc!), url.searchParams.get("file")!)
    const accounts = session.tracks.filter(t => t.kind === "observer")
    const featured = accounts.find(t => new URL(t.url).pathname === item.observerSrc)!
    expect(featured).toBeDefined()
    for (const track of accounts) {
      track.recording = read(new URL(track.url).pathname)
      session.separateWitnessReading(track)
    }
    const key = url.searchParams.get("events")
    const matches = session.tracks.filter(t => t.event.id === key || t.url.endsWith("/" + key + ".json"))
    expect(matches).toHaveLength(1)
    const chosen = matches[0]
    const available = session.readingsOf(featured)
    if (item.showObservation || !available.length) {
      expect(chosen).toBe(featured)
      expect(item.readingSrc).toBeUndefined()
      // A frozen account keeps the witness's own reading in its file (see CaseSession.separateWitnessReading), where the player finds it.
      const kept = CaseSession.sealed(featured.event) && !!featured.recording!.witnessReading
      if (!available.length && !kept) expect(["saint-lo", "chelyabinsk", "reentry", "csg2"]).toContain(item.id)
    } else {
      expect(available).toContain(chosen)
      const own = available.find(t => t.aside)
      if (own && !item.readingSrc) expect(chosen).toBe(own)
      else expect(item.readingSrc).toBe(new URL(chosen.url).pathname)
    }
    const preview = new DemoCards().render(item, "fr")
    expect(preview).toContain(`data-src="${item.readingSrc ?? item.observerSrc}"`)
    expect(preview).toContain(`href="${demoPlayUrl(item)}"`)
  })

  it("prefers a separate reading by the featured witness, even if an analyst comes first", () => {
    const resolve = new DemoReadings(path => path === "/case.json" ? {
      events: [
        { eventType: "sighting", id: "observer", url: "account.json" },
        { eventType: "sighting", interpretationOf: "observer", url: "first.json", by: [{ org: "Lab" }] },
        { eventType: "sighting", interpretationOf: "observer", url: "own.json", by: [{ people: "Witness" }] }
      ]
    } : { version: 5, observer: { id: "Witness" } })
    const chosen = resolve.resolve({ ...demo("cussac"), src: "/account.json", playSrc: "/case.json" })
    expect(chosen.openEvents).toBe("own")
    expect(chosen.readingSrc).toBe("/own.json")
  })

  it("opens the Concorde window reflection in the preview and full player", () => {
    const item = demo("concorde-1976")
    expect(item.openEvents).toBe("window")
    expect(item.readingSrc).toBe("/demo-data/interpretation-concorde-1976-window.json")
    expect(new HomePage(catalogue).script("fr")).toContain(`"interpretation":"${item.readingSrc}"`)
  })

  it.each([
    ["duboc", "duboc"], ["airships-1897", "davis-street"], ["pr135", "turret"]
  ])("opens the observation for %s even with other readings on offer", (id, event) => {
    const item = demo(id)
    expect(item.openEvents).toBe(event)
    expect(new HomePage(catalogue).script("fr")).toContain(`"observation":"${event}"`)
    expect(item.observerSrc).toBe(item.src)
    expect(item.readingSrc).toBeUndefined()
    expect(fromSightingJson(read(item.src)).timeline.hasVisibleShapes).toBe(true)
  })

  it.each(catalogue.demos.filter(item => item.preview))("$id has a playable carousel cut in timeline seconds", item => {
    const { start, end } = item.preview!
    const sighting = fromSightingJson(read(item.observerSrc ?? item.src))
    const duration = sighting.timeline.duration || sightingDurationMs(sighting.event)!
    expect(start).toBeGreaterThanOrEqual(0)
    expect(end).toBeGreaterThan(start)
    expect(end * 1000).toBeLessThanOrEqual(duration)
    const speed = item.preview!.speed ?? 1
    expect(speed).toBeGreaterThanOrEqual(1)
    expect((end - start) / speed).toBeLessThanOrEqual(25)
  })

  it("shows the path and the turn at Maffliers, and keeps the tracked CSG-2 ascent short", () => {
    const turn = demo("maffliers").preview!
    expect(turn.start).toBeLessThan(3.6)
    expect(turn.end).toBeGreaterThan(4.9)
    expect(turn.end).toBeLessThanOrEqual(6.9)
    const ascent = demo("csg2").preview!
    expect(ascent.end - ascent.start).toBeLessThanOrEqual(5)
    expect(ascent.start).toBeLessThan(180)
    expect(ascent.end).toBeGreaterThan(180)
  })

  it("opens at the launch off the Canaries and shows the departure at Valensole", () => {
    expect(demo("canarias-1976").preview?.start).toBe(0)
    const { start, end } = demo("valensole").preview!
    expect(start).toBeGreaterThanOrEqual(246)
    expect(start).toBeLessThan(250)
    expect(end).toBeGreaterThanOrEqual(262.5)
    expect(end).toBeLessThanOrEqual(264.5)
  })

  it("shows the witness walking before the departure at Trans-en-Provence, and Duboc and the eclipse from their start", () => {
    const { start, end } = demo("trans-en-provence").preview!
    expect(start).toBeLessThanOrEqual(12.5) // He walks until 16.5 s.
    expect(end).toBeGreaterThanOrEqual(35.1) // The craft is gone at 35.1 s.
    expect(demo("duboc").preview?.start).toBe(0)
    expect(demo("eclipse").preview?.start).toBe(0)
  })

  it("opens the analysts' 60 m craft from the carousel, card and full player", () => {
    const item = demo("mont-rainier")
    expect(item.openEvents).toBe("interpretation-mont-rainier-aaf")
    expect(item.readingSrc).toBe("/demo-data/interpretation-mont-rainier-aaf.json")
    expect(new HomePage(catalogue).script("fr")).toContain(`"interpretation":"${item.readingSrc}"`)
    expect(() => readings.resolve({ ...item, readingSrc: "/wrong.json" })).toThrow("not a reading")
  })

  it("shows Cutler’s drone while it is still visible beside the house", () => {
    const item = demo("montclair")
    expect(item.openEvents).toMatch(/^interpretation-montclair-2024-11-30-road-/)
    expect(item.showObservation).not.toBe(true)
    expect(read(item.src).witnessReading.bodies[0].id).toBe("drone")
    expect(item.preview!.start).toBeLessThan(222)
    expect(item.preview!.end).toBeGreaterThan(250)
  })

  it("favours the witness over the flight analysis and the GEPAN by default", () => {
    for (const id of ["montclair", "trans-en-provence"]) {
      expect(demo(id).openEvents).toMatch(/^interpretation-/)
      expect(demo(id).readingSrc).toBeUndefined()
    }
  })

  it("says in the moments of the Western US flares reading what it shows, not the witness's words", () => {
    const { milestones } = read("/demo-data/interpretation-western-us-event-w3-1-aaro-flares.json")
    const account = read("/demo-data/observer-western-us-event-w3-1.json").milestones
    expect(milestones).not.toEqual(account)
    // The first flare leaves at 3 s, the three others from 4.5 s: a moment names each.
    expect(milestones!.map(moment => moment.t)).toEqual([0, 3000, 4500, 7500, 11000])
  })

  it("links each search result and carousel caption to the same selection as its card", async () => {
    const index = await new DemoIndex(process.cwd(), catalogue).build()
    const home = new HomePage(catalogue).script("fr")
    for (const item of catalogue.demos) {
      const href = demoPlayUrl(item)
      for (const entries of Object.values(index)) expect(entries.find(e => e.id === item.id)?.href).toBe(href)
      expect(home).toContain(JSON.stringify(href))
    }
  })
})
