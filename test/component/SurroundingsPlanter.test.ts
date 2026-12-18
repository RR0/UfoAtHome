import { describe, expect, it, vi } from "vitest"
import type { DecorObject } from "../../src/engine/model/Decor.js"
import type { RecordingSource } from "../../src/engine/model/RecordingSource.js"
import { sightingEditorMessages_en } from "../../src/component/messages/SightingEditorMessages_en.js"
import { SurroundingsPlanter } from "../../src/component/SurroundingsPlanter.js"
import type { Surroundings, SurroundingsProvider } from "../../src/render3d/terrain/SurroundingsProvider.js"
import { SurroundingsUnavailableError } from "../../src/render3d/terrain/SurroundingsProvider.js"
import { Scene } from "../render3d/terrain/Scene.js"

const OAK = { eastM: 8.5, northM: 15.5, heightM: 13.8, widthM: 12.5 }
const BEECH = { eastM: -53, northM: -55.5, heightM: 19.9, widthM: 15.1 }
const HOUSE = { eastM: 30, northM: -12, widthM: 14, lengthM: 8, heightM: 7.4, headingDeg: 40 }

/** A survey that answers with this, or fails with this, and remembers what it was asked. */
class FakeSurvey implements SurroundingsProvider {
  readonly id = "fake-lidar"
  readonly name = "Fake LiDAR"
  readonly attribution = "© nobody"
  readonly creditUrl = "https://survey.example/"
  readonly contemporary = true
  asked: { centre: { lat: number, lng: number }, radiusM: number }[] = []

  constructor(public answer: Surroundings | SurroundingsUnavailableError) {}

  covers(): boolean {
    return true
  }

  async getSurroundings(centre: { lat: number, lng: number }, radiusM: number): Promise<Surroundings> {
    this.asked.push({ centre, radiusM })
    if (this.answer instanceof Error) throw this.answer
    return this.answer
  }
}

/** The editor a planter stands in, reduced to what it reads and writes. */
class FakeEditor {
  removed: DecorObject[] = []
  decor: DecorObject[] = []
  sources: RecordingSource[] = []
  readonly status = document.createElement("span")
  /** What the reader was told about waiting, in order: the label while it waits, empty when it is over. */
  readonly busy: string[] = []
  /** How many times the editor was told the scenery it asked for has come. */
  surveyed = 0
  /** Whether the scene's roads were held or let go, in order, and how many objects the decor had each time. */
  readonly roads: { held: boolean, decor: number }[] = []

  /** Where the observer goes after the place he starts from, if he moves. */
  path: { lat: number, lng: number }[] = []

  planter(survey: SurroundingsProvider | undefined): SurroundingsPlanter {
    return new SurroundingsPlanter(this.status, {
      track: () => this.path,
      centre: () => PLACE,
      decor: () => this.decor,
      removed: () => this.removed,
      setDecor: decor => { this.decor = decor },
      kindName: kind => kind,
      cite: source => { this.sources.push(source) },
      busy: (_on, label) => { this.busy.push(label) },
      holdRoads: held => { this.roads.push({ held, decor: this.decor.length }) },
      surveyed: () => { this.surveyed++ }
    }, sightingEditorMessages_en, async () => survey, { debounceMs: 5 })
  }

  get text(): string {
    return this.status.textContent ?? ""
  }
}

const PLACE = { lat: 49.1049, lng: -1.0754 }

describe("SurroundingsPlanter", () => {
  it("replaces only the untouched objects after edits, additions and deletions", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK, BEECH], [HOUSE]))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    const [oak, , house] = editor.decor
    const edited = { ...house, floors: 8, localEdit: { eastM: house.eastM, northM: house.northM } }
    const added = { ...oak, origin: undefined, id: "added", eastM: 10, localEdit: { eastM: 10, northM: 0 } }
    editor.removed = [oak]
    editor.decor = [added, edited]
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(editor.decor).toEqual([added, edited, expect.objectContaining({ eastM: BEECH.eastM })])
  })

  it("does not suppress a surveyed tree at the starting point of a historical addition", async () => {
    const editor = new FakeEditor()
    const planter = editor.planter(new FakeSurvey(Scene.of([OAK], [])))
    await planter.survey(PLACE.lat, PLACE.lng)
    const [oak] = editor.decor
    const added = { ...oak, origin: undefined, id: "own", eastM: 32,
      localEdit: { eastM: OAK.eastM, northM: OAK.northM }, historicalCorrection: { date: "2012", source: "Photo" } }
    editor.decor = [added]
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(editor.decor).toEqual([added, expect.objectContaining({ id: oak.id, eastM: oak.eastM, northM: oak.northM })])
  })

  it("keeps a corrected tree while refreshing other trees and removing survey-only objects", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK], [HOUSE]))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    const corrected = { ...editor.decor[0], eastM: 27, historicalCorrection: {
      date: "2012", source: "Field notes", surveyPosition: { eastM: OAK.eastM, northM: OAK.northM }
    } }
    editor.decor = [corrected, ...editor.decor.slice(1)]
    survey.answer = Scene.of([BEECH, OAK], [])
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(editor.decor).toHaveLength(2)
    expect(editor.decor[0]).toEqual(corrected)
    expect(editor.decor[1].eastM).toBe(BEECH.eastM)
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(editor.decor).toHaveLength(2)
    planter.withdraw()
    expect(editor.decor).toEqual([corrected])
  })

  it("puts the trees and the buildings of the survey at their measured place, height and width, and says which survey", async () => {
    const editor = new FakeEditor()
    await editor.planter(new FakeSurvey(Scene.of([OAK, BEECH], [HOUSE]))).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor.map(object => object.kind)).toEqual(["tree", "tree", "building"])
    expect(editor.decor[0]).toMatchObject({ eastM: 8.5, northM: 15.5, origin: "fake-lidar", title: "tree 1", sizeM: { widthM: 12.5, lengthM: 12.5, heightM: 13.8 } })
    expect(editor.decor[2]).toMatchObject({ eastM: 30, northM: -12, headingDeg: 40, floors: 2, title: "building 1", sizeM: { widthM: 14, lengthM: 8, heightM: 7.4 } })
    expect(new Set(editor.decor.map(object => object.id)).size).toBe(3)
    expect(editor.text).toContain("trees 2, buildings 1")
    expect(editor.text).toContain("Fake LiDAR")
    expect(editor.sources).toEqual([expect.objectContaining({ url: "https://survey.example/" })])
  })

  it("calls what the survey names by its name, the parts of it after the first numbered, and a bridge by the road it carries and a line by its voltage", async () => {
    const editor = new FakeEditor()
    const hall = { eastM: 30, northM: -12, widthM: 14, lengthM: 8, heightM: 7.4, headingDeg: 40, name: "Mairie de Saint-Lô" }
    const bridge = { eastM: -20, northM: 5, lengthM: 24, widthM: 9.4, heightM: 6.2, headingDeg: 80, name: "Rue de Carentan" }
    const span = { eastM: 10, northM: 60, lengthM: 180, headingDeg: 95, heightM: 18.5, poleHeightM: 22, acrossM: [0], voltage: "90 kV" }
    await editor.planter(new FakeSurvey(Scene.of([OAK], [hall, { ...hall, eastM: 50 }, HOUSE], [bridge], [span]))).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor.map(object => object.title)).toEqual([
      "tree 1", "Mairie de Saint-Lô", "Mairie de Saint-Lô (2)", "building 1", "bridge (Rue de Carentan)", "wire (90 kV)"
    ])
  })

  it("takes away what a survey brought when it is withdrawn, and nothing the author placed", async () => {
    const editor = new FakeEditor()
    editor.decor = [{ id: "decor-1", kind: "wall", title: "Wall 1", eastM: 3, northM: 4, headingDeg: 0, lit: false }]
    const planter = editor.planter(new FakeSurvey(Scene.of([OAK, BEECH], [HOUSE])))
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(editor.decor).toHaveLength(4)
    planter.withdraw()
    expect(editor.decor.map(object => object.id)).toEqual(["decor-1"])
    expect(editor.text).toBe("")
  })

  it("plants the bridges and the spans of electric line as the survey drew them, a line with its conductors and its poles", async () => {
    const editor = new FakeEditor()
    const bridge = { eastM: -20, northM: 5, lengthM: 24, widthM: 9.4, heightM: 6.2, headingDeg: 80 }
    const span = { eastM: 10, northM: 60, lengthM: 180, headingDeg: 95, heightM: 18.5, poleHeightM: 22, acrossM: [-3.5, 0, 3.5], voltage: "90 kV" }
    await editor.planter(new FakeSurvey(Scene.of([], [], [bridge], [span]))).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor.map(object => object.kind)).toEqual(["bridge", "wire"])
    expect(editor.decor[0]).toMatchObject({ eastM: -20, northM: 5, headingDeg: 80, origin: "fake-lidar", sizeM: { lengthM: 24, widthM: 9.4, heightM: 6.2 } })
    expect(editor.decor[1]).toMatchObject({
      headingDeg: 95, sizeM: { lengthM: 180, heightM: 18.5 },
      wire: { poles: "both", poleHeightM: 22, strands: [{ heightM: 18.5, acrossM: -3.5 }, { heightM: 18.5, acrossM: 0 }, { heightM: 18.5, acrossM: 3.5 }] }
    })
    expect(editor.text).toContain("bridges 1, electric lines 1")
  })

  it("plants no bridge where the author placed one, no line where the author placed one", async () => {
    const editor = new FakeEditor()
    editor.decor = [
      { id: "decor-1", kind: "bridge", title: "Bridge 1", eastM: 3, northM: 4, headingDeg: 0, lit: false },
      { id: "decor-2", kind: "wire", title: "Overhead line 1", eastM: 9, northM: 4, headingDeg: 0, lit: false }
    ]
    const bridge = { eastM: -20, northM: 5, lengthM: 24, widthM: 9.4, heightM: 6.2, headingDeg: 80 }
    const span = { eastM: 10, northM: 60, lengthM: 180, headingDeg: 95, heightM: 18.5, poleHeightM: 22, acrossM: [0], voltage: "90 kV" }
    await editor.planter(new FakeSurvey(Scene.of([OAK], [], [bridge], [span]))).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor.map(object => object.kind)).toEqual(["bridge", "wire", "tree"])
  })

  it("can be turned off, then asks nothing of a place that is given, and is asked for a place again when turned on", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK]))
    const planter = editor.planter(survey)
    planter.setEnabled(false)
    planter.placeChanged(PLACE.lat, PLACE.lng)
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(survey.asked).toEqual([])
    expect(editor.decor).toEqual([])
    planter.setEnabled(true)
    // Turned on, nothing is asked until a place is given: another survey is chosen by asking for the place it stands at.
    await new Promise(resolve => setTimeout(resolve, 20))
    expect(survey.asked).toEqual([])
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(survey.asked).toHaveLength(1)
    expect(editor.decor).toHaveLength(1)
    // Turned off again, what it planted stays.
    planter.setEnabled(false)
    expect(editor.decor).toHaveLength(1)
  })

  it("asks by itself, once the place has stayed where it is, and not again for the same place", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK], []))
    const planter = editor.planter(survey)
    // Typed digit by digit: a place after each one, and only the last is asked.
    for (const lng of [-1, -1.07, -1.0754]) planter.placeChanged(PLACE.lat, lng)
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(survey.asked).toHaveLength(1)
    expect(survey.asked[0].centre.lng).toBe(-1.0754)
    expect(editor.decor).toHaveLength(1)
    // The same place, a few metres off: not another question.
    planter.placeChanged(PLACE.lat + 0.00005, -1.0754)
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(survey.asked).toHaveLength(1)
  })

  it("does not ask for a recording that was loaded, whose scenery is its own, but asks when the author then moves it elsewhere", async () => {
    const editor = new FakeEditor()
    editor.decor = [{ id: "decor-1", kind: "wall", title: "Wall 1", eastM: 3, northM: 4, headingDeg: 0, lit: false }]
    const survey = new FakeSurvey(Scene.of([OAK], []))
    const planter = editor.planter(survey)
    planter.placeLoaded(PLACE.lat, PLACE.lng)
    planter.placeChanged(PLACE.lat, PLACE.lng)
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(survey.asked).toEqual([])
    planter.placeChanged(PLACE.lat + 0.01, PLACE.lng)
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(survey.asked).toHaveLength(1)
    expect(editor.decor.map(object => object.kind)).toEqual(["wall", "tree"])
  })

  it("replaces what a survey planted when the place changes, and never touches what the author placed", async () => {
    const editor = new FakeEditor()
    editor.decor = [{ id: "decor-1", kind: "wall", title: "Wall 1", eastM: 3, northM: 4, headingDeg: 0, lit: false }]
    const survey = new FakeSurvey(Scene.of([OAK, BEECH], [HOUSE]))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(editor.decor).toHaveLength(4)
    survey.answer = Scene.of([BEECH], [])
    await planter.survey(PLACE.lat + 0.01, PLACE.lng)
    expect(editor.decor.map(object => object.kind)).toEqual(["wall", "tree"])
    expect(editor.decor[0].origin).toBeUndefined()
  })

  it("plants no tree where the author has placed trees, nor building where the author has placed buildings, and says so", async () => {
    const editor = new FakeEditor()
    editor.decor = [{ id: "decor-1", kind: "tree", title: "Tree 1", eastM: 3, northM: 4, headingDeg: 0, lit: false }]
    await editor.planter(new FakeSurvey(Scene.of([OAK, BEECH], [HOUSE]))).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor.map(object => object.kind)).toEqual(["tree", "building"])
    expect(editor.decor[0].id).toBe("decor-1")
    expect(editor.text).toContain("left as it is")

    const careful = new FakeEditor()
    careful.decor = [{ id: "decor-1", kind: "tree", title: "Tree 1", eastM: 3, northM: 4, headingDeg: 0, lit: false }]
    await careful.planter(new FakeSurvey(Scene.of([OAK], []))).survey(PLACE.lat, PLACE.lng)
    expect(careful.decor).toHaveLength(1)
    expect(careful.text).toContain("left as it is")
  })

  it("says nothing where no survey covers the place, and takes away what an earlier place had brought", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK], []))
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor).toHaveLength(1)

    const nowhere = editor.planter(undefined)
    await nowhere.survey(40.4, -3.7)
    expect(editor.decor).toEqual([])
    expect(editor.text).toBe("")

    survey.answer = new SurroundingsUnavailableError("no-coverage", "not here")
    await editor.planter(survey).survey(50.85, 4.35)
    expect(editor.text).toBe("")
  })

  it("tells the editor once the scenery it asked for has come, for it to ask what to keep, and not when the survey failed", async () => {
    const editor = new FakeEditor()
    await editor.planter(new FakeSurvey(Scene.of([OAK], []))).survey(PLACE.lat, PLACE.lng)
    expect(editor.surveyed).toBe(1)
    await editor.planter(new FakeSurvey(new SurroundingsUnavailableError("unreachable", "503"))).survey(PLACE.lat, PLACE.lng)
    expect(editor.surveyed).toBe(1)
  })

  it("says the survey is out of reach when it is, and leaves the scenery as it was", async () => {
    const editor = new FakeEditor()
    editor.decor = [{ id: "decor-1", kind: "wall", title: "Wall 1", eastM: 3, northM: 4, headingDeg: 0, lit: false }]
    await editor.planter(new FakeSurvey(new SurroundingsUnavailableError("unreachable", "503"))).survey(PLACE.lat, PLACE.lng)
    expect(editor.text).toContain("could not be reached")
    expect(editor.decor).toHaveLength(1)
  })

  it("says there is nothing when there is no tree and no building, and drops an answer that a later question has overtaken", async () => {
    const editor = new FakeEditor()
    await editor.planter(new FakeSurvey(Scene.of([], []))).survey(PLACE.lat, PLACE.lng)
    expect(editor.text).toBe("No tree, building, bridge or electric line found within 100 m.")

    // Two questions in a row, the second answered first: only the second is what the author last asked.
    const slowEditor = new FakeEditor()
    const answers: (() => void)[] = []
    const slow = new FakeSurvey(Scene.of([], []))
    slow.getSurroundings = () => new Promise<Surroundings>(resolve => {
      const mine = answers.length === 0 ? [OAK] : [BEECH, OAK]
      answers.push(() => resolve(Scene.of(mine)))
    })
    const planter = slowEditor.planter(slow)
    const first = planter.survey(PLACE.lat, PLACE.lng)
    await new Promise(resolve => setTimeout(resolve, 0))
    const second = planter.survey(PLACE.lat + 0.01, PLACE.lng)
    await new Promise(resolve => setTimeout(resolve, 0))
    answers[1]()
    await second
    answers[0]()
    await first
    expect(slowEditor.decor).toHaveLength(2)
  })

  it("asks again for the same place with the new radius once it has stayed, and not when it is the same or when nothing is chosen", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK]))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    expect(survey.asked.map(ask => ask.radiusM)).toEqual([100])
    planter.radiusChanged(100, PLACE.lat, PLACE.lng)
    planter.radiusChanged(1, PLACE.lat, PLACE.lng)
    planter.radiusChanged(1500, PLACE.lat, PLACE.lng)
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(survey.asked.map(ask => ask.radiusM)).toEqual([100, 1500])
    planter.setEnabled(false)
    planter.radiusChanged(800, PLACE.lat, PLACE.lng)
    await new Promise(resolve => setTimeout(resolve, 40))
    expect(survey.asked).toHaveLength(2)
  })

  it("plants a building with the roof the survey read, and counts its floors from the walls under it", async () => {
    const editor = new FakeEditor()
    const roofed = { ...HOUSE, heightM: 10, roof: { shape: "gable" as const, riseM: 3, color: "#717684" } }
    const survey = new FakeSurvey({ trees: [], buildings: [roofed], bridges: [], lines: [] })
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    const [house] = editor.decor
    expect(house.roof).toEqual(roofed.roof)
    expect(house.sizeM?.heightM).toBe(10)
    expect(house.floors).toBe(2)
  })

  it("plants the public lamps of the survey as streetlights, left to their photocell, and none where the author placed one", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey({ trees: [], buildings: [], bridges: [], lines: [], lamps: [{ eastM: 5, northM: 6 }, { eastM: -4, northM: 2, heightM: 8 }] })
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor.map(object => object.kind)).toEqual(["streetlight", "streetlight"])
    expect(editor.decor[0].lit).toBeUndefined()
    expect(editor.decor[1].sizeM).toEqual({ heightM: 8 })
    expect(editor.decor[0].origin).toBe("fake-lidar")
    const own = new FakeEditor()
    own.decor = [{ id: "mine", kind: "streetlight", eastM: 0, northM: 0 }]
    await own.planter(survey).survey(PLACE.lat, PLACE.lng)
    expect(own.decor).toHaveLength(1)
  })

  it("holds the scene's roads from the moment a place is given till its buildings are planted, so that what they hide is not asked for", async () => {
    const editor = new FakeEditor()
    const planter = editor.planter(new FakeSurvey(Scene.of([OAK], [HOUSE])))
    planter.setEnabled(true)
    planter.placeChanged(PLACE.lat, PLACE.lng)
    expect(editor.roads).toEqual([{ held: true, decor: 0 }])
    await vi.waitFor(() => expect(editor.roads.at(-1)?.held).toBe(false))
    expect(editor.roads.at(-1)).toEqual({ held: false, decor: 2 })
    // Turned off while waiting: the roads are not held for a survey that will not be asked.
    const off = new FakeEditor()
    const stopped = off.planter(new FakeSurvey(Scene.of([OAK])))
    stopped.setEnabled(true)
    stopped.placeChanged(PLACE.lat, PLACE.lng)
    stopped.setEnabled(false)
    expect(off.roads.at(-1)?.held).toBe(false)
  })

  it("tells the reader it is waiting while the survey is asked, and that it is over when it answers, fails, or is dropped for a newer question", async () => {
    const editor = new FakeEditor()
    await editor.planter(new FakeSurvey(Scene.of([OAK]))).survey(PLACE.lat, PLACE.lng)
    expect(editor.busy).toEqual([sightingEditorMessages_en.surveyBusy, ""])
    const failing = new FakeEditor()
    await failing.planter(new FakeSurvey(new SurroundingsUnavailableError("unreachable", "down"))).survey(PLACE.lat, PLACE.lng)
    expect(failing.busy.at(-1)).toBe("")
    // Two questions in a row: the first one finishing late does not end the wait of the second.
    const rushed = new FakeEditor()
    const slow = new FakeSurvey(Scene.of([OAK]))
    const planter = rushed.planter(slow)
    const first = planter.survey(PLACE.lat, PLACE.lng)
    const second = planter.survey(PLACE.lat + 0.01, PLACE.lng)
    await first
    expect(rushed.busy.filter(label => label === "").length).toBeLessThanOrEqual(1)
    await second
    expect(rushed.busy.at(-1)).toBe("")
  })

  it("plants a building with the facade the survey gave it", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey({ trees: [], buildings: [{ ...HOUSE, facade: { color: "#a65f48" } }], bridges: [], lines: [] })
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    expect(editor.decor[0].facade).toEqual({ color: "#a65f48" })
  })

  it("dates what it plants by the surveys it was drawn from, the newest of them, and says the days", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey({
      trees: [OAK], buildings: [{ ...HOUSE, roof: { shape: "flat", riseM: 0, color: "#717684" } }], bridges: [], lines: [], lamps: [{ eastM: 1, northM: 2 }],
      dates: { laser: "2022-10-07", photo: "2026-05-23", map: "2026-01-15", lamps: "2026-10-13" }
    })
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    const dated = Object.fromEntries(editor.decor.map(object => [object.kind, object.surveyedOn]))
    expect(dated).toEqual({ tree: "2022-10-07", building: "2026-05-23", streetlight: "2026-10-13" })
    expect(editor.status.textContent).toContain(`${sightingEditorMessages_en.surveyLaserLabel} 2022-10-07`)
    expect(editor.status.textContent).toContain(`${sightingEditorMessages_en.surveyPhotoLabel} 2026-05-23`)
  })

  it("asks round each place the observer goes through and not only the one he sets off from, and once for one who stays", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK]))
    editor.path = [{ lat: PLACE.lat, lng: PLACE.lng }, { lat: PLACE.lat + 0.01, lng: PLACE.lng }]
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    expect(survey.asked.length).toBeGreaterThan(1)
    expect(Math.max(...survey.asked.map(ask => ask.centre.lat))).toBeCloseTo(PLACE.lat + 0.01)
    const still = new FakeEditor()
    const staying = new FakeSurvey(Scene.of([OAK]))
    still.path = [{ lat: PLACE.lat, lng: PLACE.lng }, { lat: PLACE.lat, lng: PLACE.lng }]
    await still.planter(staying).survey(PLACE.lat, PLACE.lng)
    expect(staying.asked).toHaveLength(1)
  })
})

/** A survey whose furniture comes late: its answer says it is incomplete, and `later` gives the furniture when the test lets it. */
class LateSurvey extends FakeSurvey {
  laterAsked = 0
  private settle?: { resolve: (found: Partial<Surroundings>) => void, reject: (error: Error) => void }

  later(): Promise<Partial<Surroundings>> {
    this.laterAsked++
    return new Promise((resolve, reject) => { this.settle = { resolve, reject } })
  }

  arrive(found: Partial<Surroundings>): void {
    this.settle?.resolve(found)
  }

  giveUp(): void {
    this.settle?.reject(new Error("Overpass did not answer"))
  }
}

describe("SurroundingsPlanter with furniture that comes late", () => {
  const LAMP = { eastM: 3, northM: 4 }
  const LIGHT = { eastM: 6, northM: 8, headingDeg: 180, for: "vehicles" as const, phase: 0 as const }
  const flush = () => new Promise(resolve => setTimeout(resolve, 0))

  it("says it waits for it, then plants it into what was planted, in one change, without touching the author's objects", async () => {
    const editor = new FakeEditor()
    editor.decor = [{ id: "mine", kind: "vehicle", eastM: 1, northM: 1 }]
    const survey = new LateSurvey({ ...Scene.of([OAK], []), incomplete: true })
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    expect(editor.text).toContain("waiting for OpenStreetMap")
    const before = editor.decor
    expect(before.map(object => object.kind)).toEqual(["vehicle", "tree"])
    survey.arrive({ lamps: [LAMP], signals: [LIGHT], dates: { lamps: "2026-10-19" } })
    await flush()
    // A new decor, put in place once: one step of the history.
    expect(editor.decor).not.toBe(before)
    expect(editor.decor.map(object => object.kind)).toEqual(["vehicle", "tree", "streetlight", "trafficlight"])
    expect(editor.decor[0]).toBe(before[0])
    expect(editor.decor[3].lights).toHaveLength(3)
    expect(editor.text).toContain("street lamps 1, traffic lights 1, crossings 0, signs 0")
    expect(editor.text).not.toContain("waiting")
  })

  it("says when it is not to be had for now, and asks again when the reader says so", async () => {
    const editor = new FakeEditor()
    const survey = new LateSurvey({ ...Scene.of([OAK], []), incomplete: true })
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    survey.giveUp()
    await flush()
    expect(editor.text).toContain("unavailable for now")
    const retry = editor.status.querySelector("button")!
    expect(retry.textContent).toBe("Retry")
    retry.click()
    expect(survey.laterAsked).toBe(2)
    expect(editor.text).toContain("waiting for OpenStreetMap")
    survey.arrive({ lamps: [LAMP] })
    await flush()
    expect(editor.decor.map(object => object.kind)).toEqual(["tree", "streetlight"])
  })

  it("drops what comes for a place the author has since left", async () => {
    const editor = new FakeEditor()
    const survey = new LateSurvey({ ...Scene.of([OAK], []), incomplete: true })
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    survey.answer = Scene.of([BEECH], [])
    await planter.survey(PLACE.lat + 0.01, PLACE.lng)
    survey.arrive({ lamps: [LAMP] })
    await flush()
    expect(editor.decor.map(object => object.kind)).toEqual(["tree"])
  })
})

describe("SurroundingsPlanter and the sources of the furniture", () => {
  it("says where the furniture came from, and cites each source among the recording's", async () => {
    const editor = new FakeEditor()
    const paris = { name: "Ville de Paris, Éclairage public", url: "https://opendata.paris.fr/explore/dataset/eclairage-public/", licence: "ODbL" }
    const survey = new FakeSurvey({ ...Scene.of([OAK], []), lamps: [{ eastM: 3, northM: 4, colorTemperatureK: 2000, lumens: 1630, mount: "wall" }], credits: [paris] })
    await editor.planter(survey).survey(PLACE.lat, PLACE.lng)
    expect(editor.text).toContain("From Ville de Paris, Éclairage public: street lamps 1")
    expect(editor.sources).toContainEqual(expect.objectContaining({ title: "Ville de Paris, Éclairage public (ODbL)", url: paris.url }))
    expect(editor.decor.find(object => object.kind === "streetlight")?.lamp).toEqual({ colorTemperatureK: 2000, lumens: 1630, mount: "wall" })
  })
})

describe("SurroundingsPlanter while the observer walks", () => {
  const settle = () => new Promise(resolve => setTimeout(resolve, 30))
  const north = (metres: number) => PLACE.lat + metres / 111320

  it("replaces nothing and shows no spinner: what stands ahead is asked about in the background and added", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK], [HOUSE]))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    const first = editor.decor.map(object => object.id)
    editor.busy.length = 0
    // Ahead of the first place by more than half a radius: asked about. The survey answers the same ground, measured from there.
    planter.walked(north(10), PLACE.lng, 0)
    await settle()
    expect(survey.asked).toHaveLength(2)
    expect(survey.asked[1].centre.lat).toBeGreaterThan(north(10))
    expect(editor.busy).toEqual([])
    // What was planted is all still there, and the same objects seen from further on are new ones further on.
    expect(editor.decor.slice(0, first.length).map(object => object.id)).toEqual(first)
    expect(editor.decor.length).toBe(first.length * 2)
    expect(new Set(editor.decor.map(object => object.id)).size).toBe(editor.decor.length)
  })

  it("does not ask again round a place already asked about, and does not take a step for another place", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK], []))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    // At one instant: the pace of the walk, from the time between steps, is not what this is about (a slow machine would make it one).
    planter.walked(north(10), PLACE.lng, 0, 0)
    planter.walked(north(11), PLACE.lng, 0, 0)
    planter.placeChanged(north(80), PLACE.lng)
    planter.walked(north(80), PLACE.lng, 0, 0)
    await settle()
    // The first place, then one ahead of the first step; the second step's ahead is near it; the place change was the walk, which asks ahead of it.
    expect(survey.asked.map(asked => Math.round((asked.centre.lat - PLACE.lat) * 111320))).toEqual([0, 70, 140])
  })

  it("asks no further ahead than a radius, however fast two steps a millisecond apart seem to go", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK], []))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    planter.walked(north(10), PLACE.lng, 0, 1000)
    planter.walked(north(20), PLACE.lng, 0, 1001)
    await settle()
    const last = survey.asked[survey.asked.length - 1]
    expect((last.centre.lat - north(20)) * 111320).toBeLessThanOrEqual(last.radiusM + 1)
  })

  it("adds nothing it already brought: a survey of more of the same ground answers what is near again", async () => {
    const editor = new FakeEditor()
    const survey = new FakeSurvey(Scene.of([OAK], [HOUSE]))
    const planter = editor.planter(survey)
    await planter.survey(PLACE.lat, PLACE.lng)
    const count = editor.decor.length
    // Asked from a place ahead, the survey answers with nothing moved: the same objects, measured from where it was asked, are elsewhere. Asked
    // for the same objects at the same ground (the planter's own frame), they are not added twice.
    survey.answer = Scene.of([{ ...OAK, northM: OAK.northM - 70 }], [{ ...HOUSE, northM: HOUSE.northM - 70 }])
    planter.walked(north(10), PLACE.lng, 0)
    await settle()
    expect(editor.decor.length).toBe(count)
  })
})

