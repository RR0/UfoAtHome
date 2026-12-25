/**
 * Keeps rr0.org's case dossiers holding exactly the recordings this project publishes.
 *
 * The same four cases are served from two hosts. ufoathome.org serves them because this is where
 * the demos live; rr0.org serves them because its own case pages embed `<rr0-sighting src="...">`
 * with a RELATIVE address, and a dossier that fetched its recording from another domain would stop
 * working the day that domain did. Both copies are wanted. What is not wanted is for them to drift:
 * a reconstruction improved here and not there means the dossier page quietly shows an older, worse
 * one, which is exactly how the Socorro decor came to be a warehouse on one host and a shack on the
 * other.
 *
 * So the copies are made by a command rather than by hand. The mapping below is the whole truth
 * about which file is which — there is no second list anywhere.
 *
 * Run with:
 *   npm run sync:cases          copies, reporting what changed
 *   npm run sync:cases -- --check   changes nothing, exits non-zero if anything has drifted
 *
 * The check mode is what belongs in a release routine: it answers "is what rr0.org serves the same
 * reconstruction I just improved?" without needing rr0.org's build to have run.
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import path from "node:path"

/** One recording — or a file a recording points at by a relative address — and where each host
 * keeps it. */
interface CaseRecording {
  /** Under public/demo-data/ here. */
  published: string
  /** Under science/crypto/ufo/enquete/dossier/ there. */
  dossier: string
}

/**
 * Every file that exists on both hosts.
 *
 * The names differ between them and always will: this project names a file after the OBSERVER
 * (several may share a case), while a dossier names it after what the page beside it embeds. Only
 * the bytes have to match.
 *
 * A case.json is NOT copied: it is RR0's record of the case (its title, its classification, its
 * events), written on rr0.org. What each host's case lists are these recordings, by the same
 * relative names on both, so the recordings are what must not drift.
 */
const RECORDINGS: CaseRecording[] = [
  { published: "observer-socorro.json", dossier: "Socorro/sighting.json" },
  { published: "interpretation-socorro-1.json", dossier: "Socorro/interpretation-socorro-1.json" },
  { published: "interpretation-socorro-2.json", dossier: "Socorro/interpretation-socorro-2.json" },
  { published: "observer-valensole.json", dossier: "Valensole/sighting.json" },
  { published: "observer-valensole-pv-1965-07-02.json", dossier: "Valensole/observer-valensole-pv-1965-07-02.json" },
  { published: "observer-wilcox.json", dossier: "Wilcox/sighting.json" },
  { published: "observer-cussac.json", dossier: "Cussac/sighting.json" },
  { published: "observer-cussac-anne-marie.json", dossier: "Cussac/observer-cussac-anne-marie.json" },
  { published: "interpretation-cussac-alouette.json", dossier: "Cussac/interpretation-cussac-alouette.json" },
  { published: "interpretation-cussac-ballon.json", dossier: "Cussac/interpretation-cussac-ballon.json" },
  { published: "observer-chiles.json", dossier: "ChilesWhitted/observer-chiles.json" },
  { published: "observer-whitted.json", dossier: "ChilesWhitted/observer-whitted.json" },
  { published: "observer-maffliers.json", dossier: "Maffliers/observer-maffliers.json" },
  // What that recording lays over the scene, at the address it states: relative to the file, so
  // it has to sit at the same place beside it on both hosts.
  { published: "maffliers/vue-p024-2012-09-09.jpg", dossier: "Maffliers/maffliers/vue-p024-2012-09-09.jpg" },
  { published: "observer-silly-le-long.json", dossier: "SillyLeLong/observer-silly-le-long.json" },
  { published: "observer-silly-le-long-temoins.json", dossier: "SillyLeLong/observer-silly-le-long-temoins.json" },
  { published: "observer-duboc.json", dossier: "Duboc/observer-duboc.json" },
  { published: "observer-duboc-copilot.json", dossier: "Duboc/observer-duboc-copilot.json" },
  { published: "observer-duboc-steward.json", dossier: "Duboc/observer-duboc-steward.json" },
  { published: "interpretation-duboc-hoax.json", dossier: "Duboc/interpretation-duboc-hoax.json" },
  { published: "interpretation-duboc-copilot-hoax.json", dossier: "Duboc/interpretation-duboc-copilot-hoax.json" },
  { published: "interpretation-duboc-steward-hoax.json", dossier: "Duboc/interpretation-duboc-steward-hoax.json" },
  { published: "observer-mcminnville.json", dossier: "McMinnville/observer-mcminnville.json" },
  { published: "observer-mcminnville-closeup.json", dossier: "McMinnville/observer-mcminnville-closeup.json" },
  // The readings of a case are recordings too (see InterpretationEventJson): the ones its case.json lists.
  { published: "interpretation-silly-le-long-1.json", dossier: "SillyLeLong/interpretation-silly-le-long-1.json" },
  { published: "interpretation-braine-le-comte-akh-1.json", dossier: "BraineLeComte/interpretation-braine-le-comte-akh-1.json" },
  { published: "interpretation-braine-le-comte-akh-2.json", dossier: "BraineLeComte/interpretation-braine-le-comte-akh-2.json" },
  { published: "interpretation-braine-le-comte-bjn-1.json", dossier: "BraineLeComte/interpretation-braine-le-comte-bjn-1.json" },
  { published: "interpretation-braine-le-comte-bjn-2.json", dossier: "BraineLeComte/interpretation-braine-le-comte-bjn-2.json" },
  { published: "interpretation-braine-le-comte-fwy-1.json", dossier: "BraineLeComte/interpretation-braine-le-comte-fwy-1.json" },
  { published: "interpretation-braine-le-comte-fwy-2.json", dossier: "BraineLeComte/interpretation-braine-le-comte-fwy-2.json" },
  { published: "interpretation-mcminnville-1.json", dossier: "McMinnville/interpretation-mcminnville-1.json" },
  { published: "interpretation-mcminnville-2.json", dossier: "McMinnville/interpretation-mcminnville-2.json" },
  { published: "interpretation-mcminnville-3.json", dossier: "McMinnville/interpretation-mcminnville-3.json" },
  { published: "interpretation-mcminnville-4.json", dossier: "McMinnville/interpretation-mcminnville-4.json" },
  { published: "interpretation-mcminnville-5.json", dossier: "McMinnville/interpretation-mcminnville-5.json" },
  // The two plates the recording lays over the scene, at the address it states.
  { published: "mcminnville/mm1.jpg", dossier: "McMinnville/mcminnville/mm1.jpg" },
  { published: "mcminnville/mm2.jpg", dossier: "McMinnville/mcminnville/mm2.jpg" },
  { published: "observer-braine-le-comte-akh.json", dossier: "BraineLeComte/observer-braine-le-comte-akh.json" },
  { published: "observer-braine-le-comte-bjn.json", dossier: "BraineLeComte/observer-braine-le-comte-bjn.json" },
  { published: "observer-braine-le-comte-fwy.json", dossier: "BraineLeComte/observer-braine-le-comte-fwy.json" },
  { published: "observer-arnold.json", dossier: "MontRainier/observer-arnold.json" },
  { published: "observer-arnold-1960s.json", dossier: "MontRainier/observer-arnold-1960s.json" },
  { published: "interpretation-mont-rainier-pelicans.json", dossier: "MontRainier/interpretation-mont-rainier-pelicans.json" },
  { published: "interpretation-mont-rainier-aaf.json", dossier: "MontRainier/interpretation-mont-rainier-aaf.json" },
  { published: "interpretation-mont-rainier-1960s-pelicans.json", dossier: "MontRainier/interpretation-mont-rainier-1960s-pelicans.json" },
  // The accounts its values cite, which its case.json lists as interviews of the witness.
  { published: "interview-arnold-radio-1947-06-25.json", dossier: "MontRainier/interview-arnold-radio-1947-06-25.json" },
  { published: "interview-arnold-east-oregonian-1947-06-26.json", dossier: "MontRainier/interview-arnold-east-oregonian-1947-06-26.json" },
  { published: "interview-arnold-oregon-journal-1947-06-27.json", dossier: "MontRainier/interview-arnold-oregon-journal-1947-06-27.json" },
  { published: "interview-arnold-aaf-1947-07.json", dossier: "MontRainier/interview-arnold-aaf-1947-07.json" },
  { published: "interview-arnold-book-1952.json", dossier: "MontRainier/interview-arnold-book-1952.json" },
  { published: "observer-lubbock-robinson.json", dossier: "Lubbock/observer-lubbock-robinson.json" },
  { published: "observer-lubbock-oberg.json", dossier: "Lubbock/observer-lubbock-oberg.json" },
  { published: "observer-lubbock-ducker.json", dossier: "Lubbock/observer-lubbock-ducker.json" },
  { published: "observer-lubbock-george.json", dossier: "Lubbock/observer-lubbock-george.json" },
  { published: "observer-lubbock-hart.json", dossier: "Lubbock/observer-lubbock-hart.json" },
  { published: "interpretation-lubbock-hart-ducks.json", dossier: "Lubbock/interpretation-lubbock-hart-ducks.json" },
  { published: "interpretation-lubbock-hart-plovers.json", dossier: "Lubbock/interpretation-lubbock-hart-plovers.json" },
  { published: "interpretation-lubbock-robinson-ducks.json", dossier: "Lubbock/interpretation-lubbock-robinson-ducks.json" },
  { published: "interpretation-lubbock-robinson-plovers.json", dossier: "Lubbock/interpretation-lubbock-robinson-plovers.json" },
  { published: "interpretation-lubbock-oberg-ducks.json", dossier: "Lubbock/interpretation-lubbock-oberg-ducks.json" },
  { published: "interpretation-lubbock-oberg-plovers.json", dossier: "Lubbock/interpretation-lubbock-oberg-plovers.json" },
  { published: "interpretation-lubbock-ducker-ducks.json", dossier: "Lubbock/interpretation-lubbock-ducker-ducks.json" },
  { published: "interpretation-lubbock-ducker-plovers.json", dossier: "Lubbock/interpretation-lubbock-ducker-plovers.json" },
  { published: "interpretation-lubbock-george-ducks.json", dossier: "Lubbock/interpretation-lubbock-george-ducks.json" },
  { published: "interpretation-lubbock-george-plovers.json", dossier: "Lubbock/interpretation-lubbock-george-plovers.json" },
  { published: "observer-trans-en-provence.json", dossier: "TransEnProvence/observer-trans-en-provence.json" },
  { published: "interpretation-trans-en-provence-gepan.json", dossier: "TransEnProvence/interpretation-trans-en-provence-gepan.json" },
  // The Canaries, 22 June 1976: two ships, a physician, and the missiles' gas seen from each.
  { published: "observer-canarias-osaka-bay.json", dossier: "Canarias/observer-canarias-osaka-bay.json" },
  { published: "observer-canarias-atrevida.json", dossier: "Canarias/observer-canarias-atrevida.json" },
  { published: "observer-canarias-padron.json", dossier: "Canarias/observer-canarias-padron.json" },
  { published: "interpretation-canarias-osaka-bay-poseidon.json", dossier: "Canarias/interpretation-canarias-osaka-bay-poseidon.json" },
  { published: "interpretation-canarias-atrevida-poseidon.json", dossier: "Canarias/interpretation-canarias-atrevida-poseidon.json" },
  { published: "interpretation-canarias-padron-poseidon.json", dossier: "Canarias/interpretation-canarias-padron-poseidon.json" },
  { published: "interpretation-canarias-padron-poseidon-2220.json", dossier: "Canarias/interpretation-canarias-padron-poseidon-2220.json" },
  // The photograph of the Capitol, and the lamps reflected in a filter.
  { published: "observer-washington-capitol.json", dossier: "Washington/observer-washington-capitol.json" },
  { published: "sky-test-washington-capitol.json", dossier: "Washington/sky-test-washington-capitol.json" },
  // The airships of 1896-1897: the case names its recordings beside itself, in a directory of its own here.
  { published: "airships-1897/observer-sacramento-snyder.json", dossier: "Airships/observer-sacramento-snyder.json" },
  { published: "airships-1897/observer-waterloo-casebeer-ewald.json", dossier: "Airships/observer-waterloo-casebeer-ewald.json" },
  { published: "airships-1897/observer-evanston-davis-street.json", dossier: "Airships/observer-evanston-davis-street.json" },
  { published: "airships-1897/interpretation-evanston-balloon.json", dossier: "Airships/interpretation-evanston-balloon.json" },
  { published: "airships-1897/observer-evanston-hough.json", dossier: "Airships/observer-evanston-hough.json" },
  { published: "airships-1897/observer-milwaukee-moore.json", dossier: "Airships/observer-milwaukee-moore.json" },
  { published: "airships-1897/interpretation-milwaukee-kite.json", dossier: "Airships/interpretation-milwaukee-kite.json" },
  // The Western US Event: one recording for each video and its readings, under the same names on both hosts.,
  { published: "interpretation-western-us-event-w1-1-luu2.json", dossier: "WesternUSEvent/interpretation-western-us-event-w1-1-luu2.json" },
  { published: "interpretation-western-us-event-w1-2-aaro-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w1-2-aaro-flares.json" },
  { published: "interpretation-western-us-event-w1-3-aaro-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w1-3-aaro-flares.json" },
  { published: "interpretation-western-us-event-w1-4-drone.json", dossier: "WesternUSEvent/interpretation-western-us-event-w1-4-drone.json" },
  { published: "interpretation-western-us-event-w1-4-vehicle.json", dossier: "WesternUSEvent/interpretation-western-us-event-w1-4-vehicle.json" },
  { published: "interpretation-western-us-event-w1-5-drone.json", dossier: "WesternUSEvent/interpretation-western-us-event-w1-5-drone.json" },
  { published: "interpretation-western-us-event-w1-5-gossamer.json", dossier: "WesternUSEvent/interpretation-western-us-event-w1-5-gossamer.json" },
  { published: "interpretation-western-us-event-w2-1-aaro-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w2-1-aaro-flares.json" },
  { published: "interpretation-western-us-event-w2-1-black-mountain.json", dossier: "WesternUSEvent/interpretation-western-us-event-w2-1-black-mountain.json" },
  { published: "interpretation-western-us-event-w2-1-triangulation.json", dossier: "WesternUSEvent/interpretation-western-us-event-w2-1-triangulation.json" },
  { published: "interpretation-western-us-event-w3-1-aaro-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w3-1-aaro-flares.json" },
  { published: "interpretation-western-us-event-w3-1-flares-aircraft-high.json", dossier: "WesternUSEvent/interpretation-western-us-event-w3-1-flares-aircraft-high.json" },
  { published: "interpretation-western-us-event-w3-1-flares-aircraft-low.json", dossier: "WesternUSEvent/interpretation-western-us-event-w3-1-flares-aircraft-low.json" },
  { published: "interpretation-western-us-event-w3-1-flares-quiet-prototype.json", dossier: "WesternUSEvent/interpretation-western-us-event-w3-1-flares-quiet-prototype.json" },
  { published: "interpretation-western-us-event-w3-1-triangulation.json", dossier: "WesternUSEvent/interpretation-western-us-event-w3-1-triangulation.json" },
  { published: "interpretation-western-us-event-w4-1-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w4-1-flares.json" },
  { published: "interpretation-western-us-event-w4-2-aaro-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w4-2-aaro-flares.json" },
  { published: "interpretation-western-us-event-w5-1-luu2.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-1-luu2.json" },
  { published: "interpretation-western-us-event-w5-2-aaro-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-2-aaro-flares.json" },
  { published: "interpretation-western-us-event-w5-3-aaro-flares.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-3-aaro-flares.json" },
  { published: "interpretation-western-us-event-w5-4-drone.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-4-drone.json" },
  { published: "interpretation-western-us-event-w5-4-vehicle.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-4-vehicle.json" },
  { published: "interpretation-western-us-event-w5-4-windshield.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-4-windshield.json" },
  { published: "interpretation-western-us-event-w5-5-drone.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-5-drone.json" },
  { published: "interpretation-western-us-event-w5-5-gossamer.json", dossier: "WesternUSEvent/interpretation-western-us-event-w5-5-gossamer.json" },
  // Its readings played at the bounds of what the case leaves open: each candidate place and date (see docs/uncertain-conditions.md).
  { published: "interpretation-western-us-event-scenario-w1-5-gossamer-frenchman-15.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w1-5-gossamer-frenchman-15.json" },
  { published: "interpretation-western-us-event-scenario-w1-5-gossamer-groom-15.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w1-5-gossamer-groom-15.json" },
  { published: "interpretation-western-us-event-scenario-w1-5-gossamer-groom-16.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w1-5-gossamer-groom-16.json" },
  { published: "interpretation-western-us-event-scenario-w3-1-lanterns-alamo-14.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w3-1-lanterns-alamo-14.json" },
  { published: "interpretation-western-us-event-scenario-w3-1-lanterns-alamo-15.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w3-1-lanterns-alamo-15.json" },
  { published: "interpretation-western-us-event-scenario-w3-1-lanterns-fitted-wind.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w3-1-lanterns-fitted-wind.json" },
  { published: "interpretation-western-us-event-scenario-w3-1-lanterns-pahranagat-14.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w3-1-lanterns-pahranagat-14.json" },
  { published: "interpretation-western-us-event-scenario-w3-1-lanterns-pahranagat-15.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w3-1-lanterns-pahranagat-15.json" },
  { published: "interpretation-western-us-event-scenario-w5-5-gossamer-frenchman-15.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w5-5-gossamer-frenchman-15.json" },
  { published: "interpretation-western-us-event-scenario-w5-5-gossamer-groom-15.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w5-5-gossamer-groom-15.json" },
  { published: "interpretation-western-us-event-scenario-w5-5-gossamer-groom-16.json", dossier: "WesternUSEvent/interpretation-western-us-event-scenario-w5-5-gossamer-groom-16.json" },
  { published: "observer-western-us-event-w1-1.json", dossier: "WesternUSEvent/observer-western-us-event-w1-1.json" },
  { published: "observer-western-us-event-w1-2.json", dossier: "WesternUSEvent/observer-western-us-event-w1-2.json" },
  { published: "observer-western-us-event-w1-3.json", dossier: "WesternUSEvent/observer-western-us-event-w1-3.json" },
  { published: "observer-western-us-event-w1-4.json", dossier: "WesternUSEvent/observer-western-us-event-w1-4.json" },
  { published: "observer-western-us-event-w1-5.json", dossier: "WesternUSEvent/observer-western-us-event-w1-5.json" },
  { published: "observer-western-us-event-w2-1.json", dossier: "WesternUSEvent/observer-western-us-event-w2-1.json" },
  { published: "observer-western-us-event-w3-1.json", dossier: "WesternUSEvent/observer-western-us-event-w3-1.json" },
  { published: "observer-western-us-event-w4-1.json", dossier: "WesternUSEvent/observer-western-us-event-w4-1.json" },
  { published: "observer-western-us-event-w4-2.json", dossier: "WesternUSEvent/observer-western-us-event-w4-2.json" },
  { published: "observer-western-us-event-w5-1.json", dossier: "WesternUSEvent/observer-western-us-event-w5-1.json" },
  { published: "observer-western-us-event-w5-2.json", dossier: "WesternUSEvent/observer-western-us-event-w5-2.json" },
  { published: "observer-western-us-event-w5-3.json", dossier: "WesternUSEvent/observer-western-us-event-w5-3.json" },
  { published: "observer-western-us-event-w5-4.json", dossier: "WesternUSEvent/observer-western-us-event-w5-4.json" },
  { published: "observer-western-us-event-w5-5.json", dossier: "WesternUSEvent/observer-western-us-event-w5-5.json" }
]

class CaseRecordingSync {

  private readonly here: string
  private readonly there: string

  constructor(root: string, private readonly checkOnly: boolean) {
    this.here = path.join(root, "public", "demo-data")
    // A sibling checkout, which is how this project's repositories sit next to each other — there
    // is no workspace tying them together, and none is wanted for two sites that deploy apart.
    this.there = path.join(root, "..", "rr0.org", "science", "crypto", "ufo", "enquete", "dossier")
  }

  run(): number {
    if (!existsSync(this.there)) {
      console.error(`No rr0.org checkout beside this one (looked in ${this.there}) — nothing to sync.`)
      return 1
    }
    let drifted = 0
    for (const recording of this.withAnnexes(RECORDINGS)) {
      const source = path.join(this.here, recording.published)
      const target = path.join(this.there, recording.dossier)
      const published = readFileSync(source)
      const served = existsSync(target) ? readFileSync(target) : undefined
      if (served && published.equals(served)) continue
      drifted++
      if (this.checkOnly) {
        console.error(`drifted: ${recording.dossier} ${served ? "differs from" : "is missing, against"} ${recording.published}`)
        continue
      }
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, published)
      console.log(`updated: ${recording.dossier} <- ${recording.published}`)
    }
    if (drifted === 0) {
      console.log(`${RECORDINGS.length} recordings and the files they name, both hosts identical.`)
      return 0
    }
    // Copying is a success; finding drift in check mode is the failure the mode exists to report.
    return this.checkOnly ? 1 : 0
  }

  /**
   * The recordings, each followed by the files it names by an address relative to itself: the annexes its frozen data and its own sections
   * are kept in (relief, imagery, roads… see Snapshots), and the pictures laid over its scene. Read relative to the recording, they have to
   * sit beside it on both hosts, and a recording copied without them asks for files the dossier does not have: Cussac's ground, synced with
   * its frozen data and not its annexes, came out without its photograph on rr0.org.
   */
  private withAnnexes(recordings: CaseRecording[]): CaseRecording[] {
    const all: CaseRecording[] = []
    const seen = new Set<string>()
    const add = (recording: CaseRecording) => {
      if (seen.has(recording.dossier)) return
      seen.add(recording.dossier)
      all.push(recording)
    }
    for (const recording of recordings) {
      add(recording)
      if (!recording.published.endsWith(".json")) continue
      const json = JSON.parse(readFileSync(path.join(this.here, recording.published), "utf8")) as {
        snapshots?: Record<string, { src?: unknown, playbackSrc?: unknown } | boolean | undefined>
        references?: { src?: unknown }[]
      }
      const named = [
        ...Object.values(json.snapshots ?? {}).flatMap(group => typeof group === "object" ? [group?.src, group?.playbackSrc] : []),
        ...(json.references ?? []).map(reference => reference.src)
      ]
      for (const src of named) {
        if (typeof src !== "string" || /^([a-z]+:|\/)/i.test(src)) continue
        add({
          published: path.posix.join(path.posix.dirname(recording.published), src),
          dossier: path.posix.join(path.posix.dirname(recording.dossier), src)
        })
      }
    }
    return all
  }
}

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
process.exit(new CaseRecordingSync(root, process.argv.includes("--check")).run())
