/**
 * Derives the three instrument demos (the naked eye, an Instamatic, a 50 mm lens) from the Socorro reconstruction: the same
 * eighteen seconds of it, the same craft as a 3D body, the same decor, seen through three devices. Derived and not copied by hand, so that they
 * follow the reconstruction when it changes.
 *
 * What is each demo's own is kept from its file: its names and words, its place, weather and snapshots (taken round that place), its
 * instrument and its field. What Zamora did meanwhile is left out: he ran and looked away, where these stay and keep looking at the phenomenon.
 *
 * Run with: node --import tsx scripts/build-instrument-demos.ts
 */
import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

type Json = any

class InstrumentDemos {

  private static readonly DATA = fileURLToPath(new URL("../public/demo-data/", import.meta.url))
  /** Out of the car, the flame lit and the craft still on its legs, until it is a dot in the distance. */
  private static readonly FROM_MS = 77000
  private static readonly TO_MS = 95500
  /** Each demo, and the field of its instrument from top to bottom, degrees. */
  private static readonly FIELDS: Record<string, number> = { "instrument-eye": 60, "instrument-instamatic": 36.1, "instrument-slr": 27 }
  /**
   * Where all three stand, metres from the middle of the car: beside its left door, the driver out of it, nothing between them and the
   * craft. Zamora went round to the other side of the car and then ran; these do not move, so that only the instrument differs.
   */
  private static readonly STAND = { eastM: 0.99, northM: -2.13 }
  /**
   * Where all three look, in milliseconds of the demo: at the craft while it stands and rises, the hills kept below it, then past the
   * dynamite shack it clears by little, and after it.
   */
  private static readonly GAZE = [
    { t: 0, headingDeg: 202, pitchDeg: -1 }, { t: 2000, headingDeg: 202, pitchDeg: -1 }, { t: 4000, headingDeg: 202, pitchDeg: 2 },
    { t: 7000, headingDeg: 202, pitchDeg: 7 }, { t: 8500, headingDeg: 202, pitchDeg: 10 }, { t: 10500, headingDeg: 202, pitchDeg: 10 },
    { t: 11000, headingDeg: 221, pitchDeg: 5 }, { t: 12000, headingDeg: 234, pitchDeg: 1 }, { t: 12500, headingDeg: 226, pitchDeg: 1 },
    { t: 13500, headingDeg: 215, pitchDeg: 1 }, { t: 18500, headingDeg: 217, pitchDeg: 2 }
  ]
  /** What the demos leave out: the figures in white, gone by then. */
  private static readonly GONE = /^(silhouette|figure)-/

  private readonly origin: { eastM: number, northM: number }

  constructor(private readonly socorro: Json) {
    // A recording counts its metres from where its witness first stands.
    const car = socorro.decor.find((item: Json) => item.id === "patrol-car")
    const { STAND } = InstrumentDemos
    this.origin = { eastM: car.eastM + STAND.eastM, northM: car.northM + STAND.northM }
  }

  static build(): void {
    const demos = new InstrumentDemos(InstrumentDemos.read("observer-socorro"))
    for (const [name, fovDeg] of Object.entries(InstrumentDemos.FIELDS)) {
      const { durationSeconds, timeline, observerTrack, soundTrack, decor, interpretation, summaryTime, ...own } = InstrumentDemos.read(name)
      const derived = {
        ...own, durationSeconds: (InstrumentDemos.TO_MS - InstrumentDemos.FROM_MS) / 1000, ...demos.scene(fovDeg), summaryTime: 1.5
      }
      writeFileSync(`${InstrumentDemos.DATA}${name}.json`, JSON.stringify(derived, null, 2) + "\n")
    }
  }

  private static read(name: string): Json {
    return JSON.parse(readFileSync(`${InstrumentDemos.DATA}${name}.json`, "utf8"))
  }

  private scene(fovDeg: number): Json {
    const { timeline, interpretation, soundTrack } = this.socorro
    const present = (id: string) => !InstrumentDemos.GONE.test(id)
    return {
      timeline: {
        ...(timeline.order ? { order: timeline.order.filter(present) } : {}),
        keyframes: this.window(timeline.keyframes)
          .map(frame => ({ ...frame, shapes: frame.shapes.filter((state: Json) => present(state.sourceId)) }))
      },
      observerTrack: { keyframes: this.poses(fovDeg) },
      soundTrack: { keyframes: this.window(soundTrack.keyframes) },
      decor: this.socorro.decor.map((item: Json) => this.moved(this.parked(item))),
      interpretation: {
        ...interpretation,
        ...(interpretation.smoke ? { smoke: this.smoke(interpretation.smoke) } : {}),
        bodies: interpretation.bodies.filter((body: Json) => present(body.id))
          .map((body: Json) => ({ ...body, track: this.window(body.track).map(frame => this.moved(frame)) }))
      }
    }
  }

  /** The keyframes of these seconds, timed from their start. The first holds all that the ones before it had stated and that still stands. */
  private window(keyframes: Json[]): Json[] {
    const { FROM_MS, TO_MS } = InstrumentDemos
    const start = keyframes.filter(frame => frame.t <= FROM_MS).reduce((state, frame) => {
      // A place is stated one way at a time: a new one replaces the whole of the last.
      const placed = "eastM" in frame || "azimuthDeg" in frame
      const { eastM, northM, onGround, altitudeAboveGroundM, azimuthDeg, altitudeDeg, distanceM, ...rest } = state
      return { ...(placed ? rest : state), ...frame }
    }, {})
    const after = keyframes.filter(frame => frame.t > FROM_MS && frame.t <= TO_MS)
    return [{ ...start, t: FROM_MS }, ...after].map(frame => ({ ...frame, t: frame.t - FROM_MS }))
  }

  private poses(fovDeg: number): Json[] {
    const { lat, lng } = this.stand()
    return InstrumentDemos.GAZE.map(({ t, headingDeg, pitchDeg }) => ({ t, pose: { lat, lng, elevationM: 0, headingDeg, pitchDeg, fovDeg } }))
  }

  /** The coordinates of where they stand: Socorro's first pose, moved by the metres counted from it. */
  private stand(): { lat: number, lng: number } {
    const { lat, lng } = this.socorro.observerTrack.keyframes[0].pose
    const metresPerDegree = 111320
    return {
      lat: Number((lat + this.origin.northM / metresPerDegree).toFixed(6)),
      lng: Number((lng + this.origin.eastM / (metresPerDegree * Math.cos(lat * Math.PI / 180))).toFixed(6))
    }
  }

  /** The car where it stopped, its driver out of it. */
  private parked(item: Json): Json {
    const { track, observerKeyframes, observerFacing, ...rest } = item
    return track ? rest : item
  }

  private smoke(smoke: Json): Json {
    const shifted = (plumes: Json[]) => plumes.map(plume => this.moved({ ...plume, fromT: Math.max(0, plume.fromT - InstrumentDemos.FROM_MS) }))
    return Array.isArray(smoke) ? shifted(smoke) : { ...smoke, value: shifted(smoke.value) }
  }

  /** From the metres of Socorro's start to those of the place where the car stops. */
  private moved(placed: Json): Json {
    if (typeof placed.eastM !== "number") return placed
    const metres = (value: number) => Number(value.toFixed(2))
    return {
      ...placed, eastM: metres(placed.eastM - this.origin.eastM), northM: metres(placed.northM - this.origin.northM),
      ...(placed.localEdit ? { localEdit: this.moved(placed.localEdit) } : {})
    }
  }
}

InstrumentDemos.build()
