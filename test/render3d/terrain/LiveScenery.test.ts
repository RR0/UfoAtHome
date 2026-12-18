import { describe, expect, it } from "vitest"
import { LiveScenery } from "../../../src/render3d/terrain/LiveScenery.js"
import type { Surroundings, SurroundingsProvider } from "../../../src/render3d/terrain/SurroundingsProvider.js"
import { toSightingJson, fromSightingJson, type SightingRecordingJson } from "../../../src/engine/persistence/sightingJson.js"
import { Scene } from "./Scene.js"

const OAK = { eastM: 8.5, northM: 15.5, heightM: 13.8, widthM: 12.5 }
const BEECH = { eastM: -53, northM: -55.5, heightM: 19.9, widthM: 15.1 }
const HOUSE = { eastM: 30, northM: -12, widthM: 14, lengthM: 8, heightM: 7.4, headingDeg: 40 }

/** A survey that answers with this, or fails, and remembers what it was asked. */
class FakeSurvey implements SurroundingsProvider {
  readonly id = "fake-lidar"
  readonly name = "Fake LiDAR"
  readonly attribution = "© nobody"
  readonly creditUrl = "https://survey.example/"
  readonly contemporary = true
  asked: { lat: number, lng: number }[] = []

  constructor(public answer: Surroundings | Error) {}

  covers(): boolean {
    return true
  }

  async getSurroundings(centre: { lat: number, lng: number }): Promise<Surroundings> {
    this.asked.push(centre)
    if (this.answer instanceof Error) throw this.answer
    return this.answer
  }
}

function recording(extra: Partial<SightingRecordingJson> = {}) {
  return fromSightingJson({
    version: 5, timeline: { keyframes: [] }, place: { locations: [{ lat: 49.1, lng: -1.08 }] },
    snapshots: { decor: { live: true, survey: { source: "fake-lidar", radiusM: 100 } } },
    ...extra
  } as unknown as SightingRecordingJson)
}

const kindName = (kind: string) => kind[0].toUpperCase() + kind.slice(1)

describe("LiveScenery", () => {
  it("replays additions, edits and exclusions independently of a survey snapshot", async () => {
    const sighting = recording()
    const survey = new FakeSurvey(Scene.of([OAK, BEECH], [HOUSE]))
    await LiveScenery.plant(sighting, async () => survey, kindName)
    const [oak, beech, house] = sighting.decor
    const edited = { ...house, floors: 7, localEdit: { eastM: house.eastM, northM: house.northM } }
    const added = { ...oak, origin: undefined, id: "own", eastM: 65, localEdit: { eastM: 65, northM: 0 } }
    sighting.decorRemovals = [oak]
    sighting.decor = [edited, added, beech]
    const json = toSightingJson(sighting)
    LiveScenery.strip(json as unknown as Record<string, unknown>, LiveScenery.unchanged(sighting))
    const restored = fromSightingJson(JSON.parse(JSON.stringify(json)))
    await LiveScenery.plant(restored, async () => survey, kindName)
    expect(restored.decor.map(o => o.id)).toEqual([house.id, "own", beech.id])
    expect(restored.decor[0].floors).toBe(7)
  })

  it("keeps historical changes through a live export and another provider's survey", async () => {
    const sighting = recording()
    await LiveScenery.plant(sighting, async () => new FakeSurvey(Scene.of([OAK, BEECH], [])), kindName)
    const first = sighting.decor[0]
    const corrected = { ...first, origin: "older-provider", id: "archive-tree", historicalCorrection: { date: "2012-06-29", source: "Photo" } }
    sighting.decor[0] = corrected
    LiveScenery.remember(sighting.decor)
    const json = toSightingJson(sighting)
    LiveScenery.strip(json as unknown as Record<string, unknown>, LiveScenery.unchanged(sighting))
    expect(json.decor).toHaveLength(1)
    const restored = fromSightingJson(JSON.parse(JSON.stringify(json)))
    await LiveScenery.plant(restored, async () => new FakeSurvey(Scene.of([OAK, BEECH], [])), kindName)
    expect(restored.decor).toHaveLength(2)
    expect(restored.decor[0]).toMatchObject(corrected)
    expect(restored.decor[1].eastM).toBe(BEECH.eastM)
  })

  it("asks the survey the recording names round its place, and puts what it gives after what the recording states", async () => {
    const sighting = recording({ decor: [{ id: "van", kind: "vehicle", eastM: 0, northM: 0, headingDeg: 0, lit: false }] } as unknown as Partial<SightingRecordingJson>)
    const survey = new FakeSurvey(Scene.of([OAK, BEECH], [HOUSE]))
    const result = await LiveScenery.plant(sighting, async source => source === "fake-lidar" ? survey : undefined, kindName)
    expect(survey.asked).toEqual([{ lat: 49.1, lng: -1.08 }])
    expect(result).toEqual({ planted: 3, missing: [], sourceName: "Fake LiDAR" })
    expect(sighting.decor.map(object => object.id)).toEqual(["van", "fake-lidar-tree-e9n16", "fake-lidar-tree-w53s55", "fake-lidar-building-e30s12"])
  })

  it("gives each object the id it had, whatever the survey gained meanwhile, and lets an object the author changed stand in for it", async () => {
    const before = recording()
    await LiveScenery.plant(before, async () => new FakeSurvey(Scene.of([OAK], [HOUSE])), kindName)
    const house = before.decor.find(object => object.kind === "building")!
    // The author has the witness stand in the house: theirs from now on, held by the recording.
    const changed = { ...house, observerSide: "south" }
    const after = recording({ decor: [changed] } as unknown as Partial<SightingRecordingJson>)
    await LiveScenery.plant(after, async () => new FakeSurvey(Scene.of([BEECH, OAK], [HOUSE])), kindName)
    expect(after.decor.map(object => object.id)).toEqual(["fake-lidar-building-e30s12", "fake-lidar-tree-w53s55", "fake-lidar-tree-e9n16"])
    expect(after.decor[0]).toMatchObject({ observerSide: "south" })
  })

  it("leaves out at save the surveyed objects as the survey gave them, and keeps those the author changed", async () => {
    const sighting = recording()
    await LiveScenery.plant(sighting, async () => new FakeSurvey(Scene.of([OAK], [HOUSE])), kindName)
    sighting.decor = sighting.decor.map(object => object.kind === "building" ? { ...object, floors: 5 } : object)
    const unchanged = LiveScenery.unchanged(sighting)
    expect([...unchanged]).toEqual(["fake-lidar-tree-e9n16"])
    const json: Record<string, unknown> = { decor: sighting.decor.map(object => ({ ...object })) }
    LiveScenery.strip(json, unchanged)
    expect((json.decor as { id: string }[]).map(object => object.id)).toEqual(["fake-lidar-building-e30s12"])
  })

  it("says what the recording names that the survey no longer gives, and when the survey did not answer", async () => {
    const sighting = recording({ events: [{ eventType: "vanish", who: "fake-lidar-tree-e9n16", t: 0 }] } as unknown as Partial<SightingRecordingJson>)
    const result = await LiveScenery.plant(sighting, async () => new FakeSurvey(Scene.of([BEECH])), kindName)
    expect(result.missing).toEqual([{ path: "events.0.who", id: "fake-lidar-tree-e9n16" }])
    const found = recording({ events: [{ eventType: "vanish", who: "fake-lidar-tree-e9n16", t: 0 }] } as unknown as Partial<SightingRecordingJson>)
    expect((await LiveScenery.plant(found, async () => new FakeSurvey(Scene.of([OAK])), kindName)).missing).toEqual([])
    const down = recording()
    expect(await LiveScenery.plant(down, async () => new FakeSurvey(new Error("503")), kindName)).toMatchObject({ planted: 0, failed: true })
  })

  it("asks nothing of a recording that holds its scenery", async () => {
    const sighting = recording({ snapshots: undefined } as Partial<SightingRecordingJson>)
    const survey = new FakeSurvey(Scene.of([OAK]))
    expect(await LiveScenery.plant(sighting, async () => survey, kindName)).toEqual({ planted: 0, missing: [] })
    expect(survey.asked).toEqual([])
  })
})
