import { CaseSession, type CaseTrack } from "../../src/component/CaseSession.js"
import { CaseFile, type CaseJson } from "../../src/engine/persistence/caseJson.js"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"
import type { Demo } from "./DemoCatalogue.js"

/** Resolve the same events as the case player, once when the site is built.
 * A portable reading has a generated event in the case, but no file of its own
 * for a card or a carousel to fetch. Those players read it from its observer. */
export class DemoReadings {
  constructor(private readonly read: (path: string) => CaseJson | SightingRecordingJson) {}

  resolve(demo: Demo): Demo {
    if (!demo.playSrc) return demo
    const url = new URL(demo.playSrc, "https://ufoathome.org")
    const json = this.read(url.pathname)
    if (!CaseFile.isCase(json)) throw new Error(`Expected a case at ${demo.playSrc}`)
    const session = new CaseSession(structuredClone(json), url.href)
    const featured = session.tracks.find(track => track.url === new URL(demo.src, url).href)
    if (!featured) throw new Error(`${demo.src} is missing from ${demo.playSrc}`)

    // In the same order as CaseElement: the generated filenames depend on
    // earlier observers and on readings that already occupy a name.
    const portable = new Map<CaseTrack, CaseTrack>()
    for (const track of session.tracks.filter(track => track.kind === "observer")) {
      track.recording = this.read(new URL(track.url).pathname) as SightingRecordingJson
      const reading = session.separateWitnessReading(track)
      if (reading) portable.set(track, reading)
    }
    const account = featured.kind === "observer" ? featured : session.accountOf(featured)
    if (!account) throw new Error(`No observation for ${demo.src}`)
    const readings = session.readingsOf(account)
    const own = portable.get(account)
    const authored = readings.find(track => CaseFile.isWitness(account.recording?.observer, track.event.by, agent => {
      if ("org" in agent || "people" in agent) return ""
      const title = agent.title
      return typeof title === "string" ? title : title?.fr ?? title?.en ?? ""
    }))
    const requested = demo.readingSrc && new URL(demo.readingSrc, url).href
    const selected = readings.find(track => track.url === requested)
    if (requested && !selected) throw new Error(`${demo.readingSrc} is not a reading of ${account.url}`)
    const reading = demo.showObservation ? undefined
      : selected ?? own ?? authored ?? (featured.kind === "reading" ? featured : readings[0])
    // Sky simulations and cases without a reconstruction keep their featured scene.
    const target = reading ?? account
    const openEvents = target.event.id ?? new URL(target.url).pathname.split("/").pop()!.replace(/\.json$/i, "")
    return {
      ...demo, openEvents,
      observerSrc: new URL(account.url).pathname,
      readingSrc: reading && reading !== own ? new URL(reading.url).pathname : undefined
    }
  }
}
