import { Euler, Quaternion, Vector3 } from "three"
import { computeBodyPosition } from "../astronomy/CelestialPositions.js"
import { Instruments } from "../instrument/Instrument.js"
import { LensGhosts } from "../instrument/LensGhost.js"
import { parseEdtfTime } from "../model/Sighting.js"
import { TimeSpan } from "../model/TimeSpan.js"
import { Provenance } from "../persistence/Provenance.js"
import type { SightingLighting, SightingRecordingJson } from "../persistence/sightingJson.js"
import type { BodyJson, BodyKeyframe, FindingGround, ReadingFinding, ReadingMechanism } from "./Interpretation.js"
import type { ReadingCheckTexts } from "./messages/ReadingCheckTexts.js"

const DEG = Math.PI / 180

/** A point of the picture, as the tangent of its angle off the lens's axis each way: +x right, +y up. Where a ghost's factor is linear. */
interface Tangent { x: number, y: number }

/** The camera at an instant: its rotation, camera frame to world, and its field, degrees from the top of the picture to its bottom. */
interface Frame { rotation: Quaternion, inverse: Quaternion, fovDeg: number }

/** The phenomenon where the account shows it at an instant, in the camera's frame then. */
interface Sample { t: number, at: Tangent, frame: Frame }

/** How far a mechanism at its best stays from the phenomenon, degrees, over all the instants the account shows it. */
interface Miss { medianDeg: number, maxDeg: number }

/** A pose of the camera's track. */
interface PoseKeyframe { t: number, pose: { headingDeg?: number, pitchDeg?: number, rollDeg?: number, fovDeg?: number } }

/** A Sun, by where it is from the way the instrument looked at the start and how high. */
interface SunAt { bearing: number, altitudeDeg: number }

/** What the search needs of the account: the phenomenon, the camera, the bounds of the Sun. */
interface Setting {
  samples: Sample[]
  /** The camera's track, as the account states it. */
  keyframes: readonly PoseKeyframe[]
  sizeDeg: number
  travelDeg: number
  aspect: number
  headingDeg: number
  lighting?: SightingLighting
  lightingGround: FindingGround
  /** How high the Sun can be over the days the account allows, and how low and still seen from where the instrument stood. */
  altitudes: { minDeg: number, maxDeg: number }
}

/**
 * The best case of a reading that says the phenomenon is something its instrument added to the picture (see ReadingMechanism), searched
 * for within what is known of the observation and measured against the picture: the findings it comes to, computed rather than written.
 *
 * Everything is worked out in the camera's own frame, from the phenomenon where the account shows it (its shapes' aims under the camera's
 * pose at each instant: what the picture shows, measured on it). What a mechanism leaves free is set to what keeps it nearest the
 * phenomenon all along: the one place in the frame of a speck; the Sun of a ghost, within the heights the days the account allows give it
 * and, when the account says how the picture is lit (see SightingLighting), on the side that light comes from; the factor and offset of the
 * ghost of an optic no catalogue holds; the way something driven across the glass goes. The heading is taken as free, the Sun's bearing with
 * it: a camera aboard an aircraft recorded no compass. How far it then stays from the phenomenon is the finding: it holds within the
 * phenomenon's own size.
 */
export class BestCaseSearch {

  /** How finely the Sun is searched, degrees: a first pass over the whole sky, then about its best. */
  private static readonly COARSE_DEG = 2
  private static readonly FINE_DEG = 0.25

  constructor(private readonly words: ReadingCheckTexts) {}

  /** The findings of a reading's best case, none for a reading that says no mechanism, or an account with no phenomenon to measure it on. */
  findingsOf(accountJson: SightingRecordingJson, readingJson: SightingRecordingJson): ReadingFinding[] {
    const reading = Provenance.strip(readingJson).recording
    const mechanism = (reading.interpretation as { mechanism?: ReadingMechanism } | undefined)?.mechanism
    if (!mechanism) return []
    const setting = BestCaseSearch.settingOf(accountJson, mechanism.explains)
    if (!setting) return []
    const path = "interpretation.mechanism"
    switch (mechanism.kind) {
      case "fixed-in-frame": {
        const miss = BestCaseSearch.missOf(setting.samples, BestCaseSearch.fixedPoint(setting.samples))
        return [this.finding(this.words.bestFixed, miss, setting, {}, "established", path)]
      }
      case "driven-one-way": {
        const { miss, directionDeg } = BestCaseSearch.oneWay(setting.samples)
        return [this.finding(this.words.bestOneWay, miss, setting, { direction: Math.round(directionDeg) }, "established", path)]
      }
      case "lens-ghost":
        return this.lensGhostFindings(setting, reading, path)
      case "stated-ghost":
        return this.statedGhostFindings(setting, reading, path)
      case "ghost-of":
        return this.ghostOfFindings(setting, reading, mechanism.of, path)
      case "real-object":
        return [this.realObjectFinding(setting, reading, mechanism.explains, path)]
    }
  }

  /**
   * A ghost of a light the reading places (a glint on an aircraft, say): where that light is, it is, so nothing is free but which of the
   * lens's factors throws it; the one that keeps it nearest the phenomenon. Nothing found for a reading that places no such light.
   */
  private ghostOfFindings(setting: Setting, reading: SightingRecordingJson, of: string | undefined, path: string): ReadingFinding[] {
    const source = reading.interpretation?.bodies?.find(body => body.id === of)
    if (!source) return []
    const lights = setting.samples.map(sample => {
      const world = BestCaseSearch.bodyDirectionAt(source, sample.t)
      if (!world) return undefined
      const local = world.applyQuaternion(sample.frame.inverse)
      return local.z < 0 ? { x: local.x / -local.z, y: local.y / -local.z } : undefined
    })
    const factors = LensGhosts.of(Instruments.byId(reading.instrument)).filter(ghost => !LensGhosts.scatters(ghost)).map(ghost => ghost.scale)
    let best: { miss: Miss, k: number, track: (Tangent | undefined)[] } | undefined
    for (const k of factors) {
      const track = lights.map(light => light ? { x: k * light.x, y: k * light.y } : undefined)
      const miss = BestCaseSearch.missOfTrack(setting.samples, track)
      if (!best || miss.medianDeg < best.miss.medianDeg) best = { miss, k, track }
    }
    if (!best) return []
    const shown = best.track.filter((point): point is Tangent => point !== undefined)
    let ghostTravel = 0
    for (const a of shown) for (const b of shown) ghostTravel = Math.max(ghostTravel, BestCaseSearch.angleDeg(a, b))
    return [this.finding(this.words.bestGhostOf, best.miss, setting, { k: this.number(best.k), ghostTravel: this.number(ghostTravel) }, "established", path)]
  }

  /**
   * Something really in the sky: along the line of sight it is where the phenomenon is at every instant, at any distance, so it holds;
   * what the finding says is what that asks of it at the distance the reading places it (the phenomenon's size there, and the speed across
   * the line of sight its turns take at the least), each in proportion to the distance.
   */
  private realObjectFinding(setting: Setting, reading: SightingRecordingJson, explains: string, path: string): ReadingFinding {
    const said = reading.interpretation?.bodies?.find(body => body.explains?.includes(explains))?.track[0]
    const distanceM = said?.distanceM ?? BestCaseSearch.DEFAULT_DISTANCE_M
    const worlds = setting.samples.map(sample => new Vector3(sample.at.x, sample.at.y, -1).normalize().applyQuaternion(sample.frame.rotation))
    // The fastest it turns across the sky, over half a second at the least: the measure's own jitter is not a speed.
    let rate = 0
    for (let i = 0; i < worlds.length; i++) {
      const j = setting.samples.findIndex(sample => sample.t >= setting.samples[i].t + BestCaseSearch.RATE_WINDOW_MS)
      if (j < 0) break
      rate = Math.max(rate, worlds[i].angleTo(worlds[j]) / ((setting.samples[j].t - setting.samples[i].t) / 1000))
    }
    return {
      text: this.fill(this.words.bestRealObject, { medianDeg: 0, maxDeg: 0 }, setting, {
        distance: Math.round(distanceM), width: this.number(distanceM * setting.sizeDeg * DEG), speed: Math.round(distanceM * rate)
      }),
      outcome: "holds", against: "established", path
    }
  }

  /** Where a body of a reading is from the observer at `t`, between the two keyframes of its track that say it about it. */
  private static bodyDirectionAt(body: BodyJson, t: number): Vector3 | undefined {
    const aimed = body.track.filter(keyframe => keyframe.azimuthDeg !== undefined && keyframe.altitudeDeg !== undefined)
    if (aimed.length === 0) return undefined
    const after = aimed.findIndex(keyframe => keyframe.t > t)
    const a = aimed[after <= 0 ? (after === 0 ? 0 : aimed.length - 1) : after - 1]
    const b = after <= 0 ? a : aimed[after]
    const s = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0
    const turn = ((((b.azimuthDeg! - a.azimuthDeg!) % 360) + 540) % 360) - 180
    return BestCaseSearch.direction(a.azimuthDeg! + turn * s, a.altitudeDeg! + (b.altitudeDeg! - a.altitudeDeg!) * s)
  }

  /** Where a reading says nothing of how far what it places is: a kilometre. */
  private static readonly DEFAULT_DISTANCE_M = 1000

  /** The least span a speed is measured over, ms. */
  private static readonly RATE_WINDOW_MS = 500

  /** Whether the best case of a mechanism is one this search can lay in the reading's scene (see bestSceneOf). */
  static lays(mechanism: ReadingMechanism | undefined): boolean {
    return mechanism?.kind === "fixed-in-frame" || mechanism?.kind === "driven-one-way" || mechanism?.kind === "real-object"
  }

  /**
   * The reading in its most favourable configuration, as its findings measure it, which is how it is shown (see CaseEditorElement and
   * SightingElement): what stands still in the frame, a body carried with the camera at the one point of the picture nearest the phenomenon
   * all along; what is driven across the glass, one drop placed on it along the track that never goes back nearest the phenomenon; what is
   * really in the sky, a body on the phenomenon's line of sight at every instant. What the reading's file places there is replaced. The rest of the reading is left as it is, and what it said of that body or drop
   * (how far, how big, how bright) kept; what it did not, the phenomenon's own size, at a kilometre. Undefined for a mechanism whose best
   * case is not the reading's to lay (a ghost: its Sun is the account's, with all that hangs on its heading), or an account with no
   * phenomenon to measure it on.
   */
  bestSceneOf(accountJson: SightingRecordingJson, readingJson: SightingRecordingJson): SightingRecordingJson | undefined {
    const reading = Provenance.strip(readingJson).recording
    const mechanism = (reading.interpretation as { mechanism?: ReadingMechanism } | undefined)?.mechanism
    if (!BestCaseSearch.lays(mechanism)) return undefined
    const setting = BestCaseSearch.settingOf(accountJson, mechanism!.explains)
    if (!setting) return undefined
    // The scene is the file as it is, its provenance kept: what is said of the body is read as plain values (`reading`), and what is laid
    // written where a reader of the file finds it, under `value` when a part says on what it rests as a whole (see Provenance.within).
    // Written beside `value`, the laid body was lost on reading.
    const scene = structuredClone(readingJson)
    if (mechanism!.kind === "fixed-in-frame" || mechanism!.kind === "real-object") {
      const interpretation = scene.interpretation === undefined ? undefined : Provenance.within(scene.interpretation)
      const bodies = (interpretation?.bodies === undefined ? undefined : Provenance.within(interpretation.bodies)) ?? []
      const index = (reading.interpretation?.bodies ?? []).findIndex(body => body.explains?.includes(mechanism!.explains))
      const said = index >= 0 ? reading.interpretation!.bodies[index] : undefined
      const body = mechanism!.kind === "fixed-in-frame" ? BestCaseSearch.stillBody(setting, mechanism!.explains, said) : BestCaseSearch.sightLineBody(setting, mechanism!.explains, said)
      // The body the file wrote keeps what it says of itself, with its provenance: only its track is the one laid.
      const laid = index >= 0 ? BestCaseSearch.withTrack(bodies[index], body.track) : body
      const laidBodies = index >= 0 ? bodies.map((other, i) => i === index ? laid : other) : [...bodies, body]
      if (interpretation) interpretation.bodies = laidBodies
      else scene.interpretation = { bodies: laidBodies }
    } else {
      const { track } = BestCaseSearch.oneWay(setting.samples)
      const said = reading.lens?.placedDrops?.[0]
      const first = setting.samples[0]
      const radius = said?.radius ?? BestCaseSearch.round(setting.sizeDeg / first.frame.fovDeg, 4)
      const placed = setting.samples.map((sample, i) => {
        const halfHeight = Math.tan(sample.frame.fovDeg / 2 * DEG)
        return {
          t: sample.t,
          x: BestCaseSearch.round(0.5 + track[i].x / (2 * halfHeight * setting.aspect), 4),
          y: BestCaseSearch.round(0.5 - track[i].y / (2 * halfHeight), 4)
        }
      })
      const lens = scene.lens === undefined ? undefined : Provenance.within(scene.lens)
      if (lens) lens.placedDrops = [{ radius, track: placed }]
      else scene.lens = { placedDrops: [{ radius, track: placed }] }
    }
    return scene
  }

  /** `body` as its file wrote it, with `track` in place of its own: inside its wrapper when it says on what it rests as a whole. */
  private static withTrack(body: BodyJson, track: BodyJson["track"]): BodyJson {
    if (!Provenance.isWrapper(body)) return { ...body, track }
    const wrapper = body as unknown as { value: BodyJson }
    return { ...wrapper, value: BestCaseSearch.withTrack(wrapper.value, track) } as unknown as BodyJson
  }

  /** A body standing still in the frame at its best, carried with the camera at every pose of its track while the phenomenon is shown. */
  private static stillBody(setting: Setting, explains: string, said: BodyJson | undefined): BodyJson {
    const point = BestCaseSearch.fixedPoint(setting.samples)
    const from = setting.samples[0].t, to = setting.samples[setting.samples.length - 1].t
    const times = [...new Set([...setting.samples.map(sample => sample.t), ...setting.keyframes.map(keyframe => keyframe.t).filter(t => t > from && t < to)])].sort((a, b) => a - b)
    return BestCaseSearch.bodyAlong(setting, explains, said, times, () => point)
  }

  /** A body really in the sky, where the phenomenon is at every instant the account shows it, along its line of sight. */
  private static sightLineBody(setting: Setting, explains: string, said: BodyJson | undefined): BodyJson {
    return BestCaseSearch.bodyAlong(setting, explains, said, setting.samples.map(sample => sample.t), (_t, i) => setting.samples[i].at)
  }

  /**
   * A body at a point of the picture at each of `times`, as the camera looks then: at the distance, size and look the reading said of it,
   * or the phenomenon's own size at a kilometre; gone after the last.
   */
  private static bodyAlong(setting: Setting, explains: string, said: BodyJson | undefined, times: readonly number[], pointAt: (t: number, i: number) => Tangent): BodyJson {
    const to = times[times.length - 1]
    const saidFirst = said?.track[0]
    const distanceM = saidFirst?.distanceM ?? BestCaseSearch.DEFAULT_DISTANCE_M
    const sizeM = saidFirst?.sizeM ?? (() => {
      const m = BestCaseSearch.round(distanceM * setting.sizeDeg * DEG, 4)
      return { widthM: m, lengthM: m, heightM: m }
    })()
    const appearance = saidFirst?.appearance ?? { color: "#f4f6f5" }
    const along: BodyKeyframe[] = times.map((t, i) => {
      const point = pointAt(t, i)
      const world = new Vector3(point.x, point.y, -1).normalize().applyQuaternion(BestCaseSearch.frameAt(setting.keyframes, t).rotation)
      return {
        t, ...(i === 0 ? { present: true, sizeM, appearance } : {}),
        azimuthDeg: BestCaseSearch.round(((Math.atan2(world.x, -world.z) / DEG) + 360) % 360, 3),
        altitudeDeg: BestCaseSearch.round(Math.asin(Math.min(1, Math.max(-1, world.y))) / DEG, 3),
        distanceM
      }
    })
    const step = times.length > 1 ? times[times.length - 1] - times[times.length - 2] : 40
    return {
      ...(said ?? { id: explains, explains: [explains], model: { id: "sphere" } }),
      track: [...along, { t: to + step, present: false }]
    }
  }

  private static round(value: number, digits: number): number {
    return Math.round(value * 10 ** digits) / 10 ** digits
  }

  private lensGhostFindings(setting: Setting, reading: SightingRecordingJson, path: string): ReadingFinding[] {
    const factors = LensGhosts.of(Instruments.byId(reading.instrument)).filter(ghost => !LensGhosts.scatters(ghost)).map(ghost => ghost.scale)
    const reach = reading.lens?.reachDeg ?? LensGhosts.OFF_FRAME_REACH_DEG
    const score = (sun: SunAt) => {
      const suns = BestCaseSearch.sunTrack(setting, sun, reach)
      if (!suns) return undefined
      let best: { miss: Miss, k: number } | undefined
      for (const k of factors) {
        const miss = BestCaseSearch.missOfTrack(setting.samples, suns.map(s => ({ x: k * s.x, y: k * s.y })))
        if (!best || miss.medianDeg < best.miss.medianDeg) best = { miss, k }
      }
      return best
    }
    const within = BestCaseSearch.bestSun(setting, true, score)
    const findings: ReadingFinding[] = []
    if (!within) findings.push({ text: this.words.bestNoGhost, outcome: "fails", against: setting.lightingGround, path })
    else findings.push(this.finding(this.words.bestGhost, within.result.miss, setting, { ...this.sunWords(within.sun), k: this.number(within.result.k) }, setting.lightingGround, path))
    if (setting.lighting && (!within || within.result.miss.medianDeg > setting.sizeDeg)) {
      const anywhere = BestCaseSearch.bestSun(setting, false, score)
      if (anywhere && (!within || anywhere.result.miss.medianDeg < within.result.miss.medianDeg - 1e-6)) {
        findings.push({
          text: this.fill(this.words.bestGhostNeeds, anywhere.result.miss, setting, { ...this.sunWords(anywhere.sun), k: this.number(anywhere.result.k) }),
          outcome: "fails", against: setting.lightingGround, path: "lighting"
        })
      }
    }
    return findings
  }

  private statedGhostFindings(setting: Setting, reading: SightingRecordingJson, path: string): ReadingFinding[] {
    const reach = reading.lens?.reachDeg ?? LensGhosts.OFF_FRAME_REACH_DEG
    const score = (sun: SunAt) => {
      const suns = BestCaseSearch.sunTrack(setting, sun, reach)
      if (!suns) return undefined
      const fit = BestCaseSearch.linearFit(suns, setting.samples.map(sample => sample.at))
      const ghosts = suns.map(s => ({ x: fit.k * s.x + fit.offset.x, y: fit.k * s.y + fit.offset.y }))
      return { miss: BestCaseSearch.missOfTrack(setting.samples, ghosts), ...fit }
    }
    const within = BestCaseSearch.bestSun(setting, true, score)
    if (!within) return [{ text: this.words.bestNoGhost, outcome: "fails", against: setting.lightingGround, path }]
    const offsetDeg = Math.atan(Math.hypot(within.result.offset.x, within.result.offset.y)) / DEG
    return [this.finding(this.words.bestStatedGhost, within.result.miss, setting,
      { ...this.sunWords(within.sun), k: this.number(within.result.k), offset: this.number(offsetDeg) }, setting.lightingGround, path)]
  }

  private finding(template: string, miss: Miss, setting: Setting, values: Record<string, string | number>, against: FindingGround, path: string): ReadingFinding {
    return { text: this.fill(template, miss, setting, values), outcome: miss.medianDeg <= setting.sizeDeg ? "holds" : "fails", against, path }
  }

  private fill(template: string, miss: Miss, setting: Setting, values: Record<string, string | number>): string {
    const all: Record<string, string | number> = {
      median: this.number(miss.medianDeg), max: this.number(miss.maxDeg), size: this.number(setting.sizeDeg), travel: this.number(setting.travelDeg), ...values
    }
    return template.replace(/\{(\w+)\}/g, (whole, key: string) => key in all ? String(all[key]) : whole)
  }

  private sunWords(sun: SunAt): Record<string, string | number> {
    return { bearing: Math.round(sun.bearing), altitude: this.number(sun.altitudeDeg) }
  }

  /** A value of the findings, to a tenth (to the hundredth under one), with the decimal mark of the reader's language. */
  private number(value: number): string {
    const digits = Math.abs(value) < 1 ? 2 : 1
    return value.toFixed(digits).replace(".", this.words.decimal)
  }

  /** The account as the search needs it, or undefined when it does not show the phenomenon in a picture it says the camera of. */
  private static settingOf(accountJson: SightingRecordingJson, explains: string): Setting | undefined {
    const { recording: account, provenance } = Provenance.strip(accountJson)
    const keyframes = account.observerTrack?.keyframes ?? []
    if (keyframes.length === 0) return undefined
    const aspect = Instruments.aspectOf(Instruments.byId(account.instrument))
    const samples: Sample[] = []
    const sizes: number[] = []
    for (const keyframe of account.timeline?.keyframes ?? []) {
      for (const entry of keyframe.shapes ?? []) {
        const shape = entry.shape as { aim?: { azimuthDeg: number, altitudeDeg: number }, angular?: { widthDeg?: number } }
        if (entry.sourceId !== explains || !shape.aim) continue
        const frame = BestCaseSearch.frameAt(keyframes, keyframe.t)
        const local = BestCaseSearch.direction(shape.aim.azimuthDeg, shape.aim.altitudeDeg).applyQuaternion(frame.inverse)
        if (local.z >= 0) continue
        samples.push({ t: keyframe.t, at: { x: local.x / -local.z, y: local.y / -local.z }, frame })
        if (shape.angular?.widthDeg) sizes.push(shape.angular.widthDeg)
      }
    }
    if (samples.length === 0) return undefined
    sizes.sort((a, b) => a - b)
    let travelDeg = 0
    for (const a of samples) for (const b of samples) travelDeg = Math.max(travelDeg, BestCaseSearch.angleDeg(a.at, b.at))
    const start = keyframes[0].pose
    const lat = start.lat ?? 0
    return {
      samples, keyframes, sizeDeg: sizes.length > 0 ? sizes[Math.floor(sizes.length / 2)] : 0.5, travelDeg, aspect, headingDeg: start.headingDeg ?? 0,
      lighting: account.lighting, lightingGround: Provenance.free(provenance.at("lighting")) ? "supposed" : "established",
      altitudes: {
        minDeg: -Math.acos(6371000 / (6371000 + Math.max(start.elevationM ?? 0, 0))) / DEG,
        maxDeg: BestCaseSearch.highestSun(account.time, provenance.at("time")?.range, lat, start.lng ?? 0)
      }
    }
  }

  /** How high the Sun gets over the days a time allows (its range when it says one), at that place: what a reading's Sun cannot pass. */
  private static highestSun(time: string | undefined, range: unknown, lat: number, lng: number): number {
    const [start, end] = (typeof range === "string" ? range : time ?? "").split("/")
    const first = start ? parseEdtfTime(start) : undefined
    const last = end ? parseEdtfTime(end) : first
    if (!first || !last) return 90
    const from = TimeSpan.earliestOf(first), to = TimeSpan.latestOf(last)
    const DAY = 86400000
    let highest = -90
    for (let day = Math.floor(from / DAY) * DAY; day <= to; day += DAY) {
      // About local noon, every ten minutes: the Sun's highest that day, to a fraction of a degree.
      const noon = day + (12 - lng / 15) * 3600000
      for (let minutes = -60; minutes <= 60; minutes += 10) {
        highest = Math.max(highest, computeBodyPosition("Sun", new Date(noon + minutes * 60000), { lat, lng, elevationM: 0 }).altitudeDeg)
      }
    }
    return highest
  }

  /** The camera at `t`, between the two poses of the track about it (headings the short way round), at the nearer end outside them. */
  private static frameAt(keyframes: readonly PoseKeyframe[], t: number): Frame {
    const after = keyframes.findIndex(keyframe => keyframe.t > t)
    const a = keyframes[after <= 0 ? (after === 0 ? 0 : keyframes.length - 1) : after - 1]
    const b = after <= 0 ? a : keyframes[after]
    const s = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0
    const mix = (x: number | undefined, y: number | undefined, fallback: number) => (x ?? fallback) + ((y ?? x ?? fallback) - (x ?? fallback)) * s
    const turn = ((((b.pose.headingDeg ?? 0) - (a.pose.headingDeg ?? 0)) % 360) + 540) % 360 - 180
    const heading = (a.pose.headingDeg ?? 0) + turn * s
    // The renderer's own camera: heading about the vertical, then pitch, then roll about the picture's axis (see SceneRenderer).
    const rotation = new Quaternion().setFromEuler(new Euler(mix(a.pose.pitchDeg, b.pose.pitchDeg, 0) * DEG, -heading * DEG, mix(a.pose.rollDeg, b.pose.rollDeg, 0) * DEG, "YXZ"))
    return { rotation, inverse: rotation.clone().invert(), fovDeg: mix(a.pose.fovDeg, b.pose.fovDeg, 50) }
  }

  /** A direction from the observer: east +x, up +y, north −z. */
  private static direction(azimuthDeg: number, altitudeDeg: number): Vector3 {
    const azimuth = azimuthDeg * DEG, altitude = altitudeDeg * DEG
    return new Vector3(Math.sin(azimuth) * Math.cos(altitude), Math.sin(altitude), -Math.cos(azimuth) * Math.cos(altitude))
  }

  /** The angle between two points of the picture, degrees. */
  static angleDeg(a: Tangent, b: Tangent): number {
    const dot = (a.x * b.x + a.y * b.y + 1) / Math.sqrt((a.x * a.x + a.y * a.y + 1) * (b.x * b.x + b.y * b.y + 1))
    return Math.acos(Math.min(1, Math.max(-1, dot))) / DEG
  }

  private static missOf(samples: readonly Sample[], point: Tangent): Miss {
    return BestCaseSearch.missOfTrack(samples, samples.map(() => point))
  }

  /** How far a track stays from the phenomenon, instant by instant: an instant it says nothing of is as far as can be. */
  private static missOfTrack(samples: readonly Sample[], track: readonly (Tangent | undefined)[]): Miss {
    const misses = samples.map((sample, i) => track[i] ? BestCaseSearch.angleDeg(sample.at, track[i]!) : 180).sort((a, b) => a - b)
    return { medianDeg: misses[Math.floor(misses.length / 2)], maxDeg: misses[misses.length - 1] }
  }

  /** The one point of the frame nearest the phenomenon all along: the geometric median of where it was (Weiszfeld). */
  static fixedPoint(samples: readonly Sample[]): Tangent {
    let point = { x: samples.reduce((sum, s) => sum + s.at.x, 0) / samples.length, y: samples.reduce((sum, s) => sum + s.at.y, 0) / samples.length }
    for (let iteration = 0; iteration < 100; iteration++) {
      let x = 0, y = 0, weights = 0
      for (const sample of samples) {
        const weight = 1 / Math.max(Math.hypot(sample.at.x - point.x, sample.at.y - point.y), 1e-9)
        x += sample.at.x * weight; y += sample.at.y * weight; weights += weight
      }
      point = { x: x / weights, y: y / weights }
    }
    return point
  }

  /**
   * Something driven across the frame one way at its best: along a straight line, never back, as near the phenomenon as that lets it be.
   * The way that keeps it nearest, every five degrees; along it, the track that never goes back that is nearest (pool adjacent violators),
   * across it, the one line nearest.
   */
  static oneWay(samples: readonly Sample[]): { miss: Miss, directionDeg: number, track: Tangent[] } {
    let best: { miss: Miss, directionDeg: number, track: Tangent[] } | undefined
    for (let directionDeg = 0; directionDeg < 360; directionDeg += 5) {
      const along = { x: Math.sin(directionDeg * DEG), y: Math.cos(directionDeg * DEG) }
      const across = { x: along.y, y: -along.x }
      const forward = samples.map(sample => sample.at.x * along.x + sample.at.y * along.y)
      const side = samples.map(sample => sample.at.x * across.x + sample.at.y * across.y).sort((a, b) => a - b)
      const line = side[Math.floor(side.length / 2)]
      const fitted = BestCaseSearch.neverBack(forward)
      const track = fitted.map(a => ({ x: a * along.x + line * across.x, y: a * along.y + line * across.y }))
      const miss = BestCaseSearch.missOfTrack(samples, track)
      if (!best || miss.medianDeg < best.miss.medianDeg || (miss.medianDeg === best.miss.medianDeg && miss.maxDeg < best.miss.maxDeg)) best = { miss, directionDeg, track }
    }
    return best!
  }

  /** The values nearest these that never decrease, least squares: pool adjacent violators. */
  static neverBack(values: readonly number[]): number[] {
    const blocks: { sum: number, count: number }[] = []
    for (const value of values) {
      blocks.push({ sum: value, count: 1 })
      while (blocks.length > 1 && blocks[blocks.length - 2].sum / blocks[blocks.length - 2].count > blocks[blocks.length - 1].sum / blocks[blocks.length - 1].count) {
        const last = blocks.pop()!
        blocks[blocks.length - 1].sum += last.sum
        blocks[blocks.length - 1].count += last.count
      }
    }
    return blocks.flatMap(block => new Array<number>(block.count).fill(block.sum / block.count))
  }

  /**
   * Where a Sun is in the picture at each instant the phenomenon is, or undefined when at one of them it is out of the lens's reach (behind
   * it, or further off the frame's corner than `reachDeg`): a ghost the lens did not throw then cannot be the phenomenon then.
   */
  private static sunTrack(setting: Setting, sun: SunAt, reachDeg: number): Tangent[] | undefined {
    const world = BestCaseSearch.direction(setting.headingDeg + sun.bearing, sun.altitudeDeg)
    const track: Tangent[] = []
    for (const sample of setting.samples) {
      const local = world.clone().applyQuaternion(sample.frame.inverse)
      const offAxisDeg = Math.acos(Math.min(1, Math.max(-1, -local.z))) / DEG
      const halfHeight = Math.tan(sample.frame.fovDeg / 2 * DEG)
      const cornerDeg = Math.atan(halfHeight * Math.hypot(1, setting.aspect)) / DEG
      if (local.z >= 0 || offAxisDeg >= cornerDeg + reachDeg) return undefined
      track.push({ x: local.x / -local.z, y: local.y / -local.z })
    }
    return track
  }

  /** The factor and offset that lay a track of the Sun nearest the phenomenon, least squares: what an optic's geometry would have to give. */
  private static linearFit(suns: readonly Tangent[], targets: readonly Tangent[]): { k: number, offset: Tangent } {
    const n = suns.length
    const mean = (points: readonly Tangent[]) => ({ x: points.reduce((s, p) => s + p.x, 0) / n, y: points.reduce((s, p) => s + p.y, 0) / n })
    const s = mean(suns), p = mean(targets)
    let num = 0, den = 0
    for (let i = 0; i < n; i++) {
      num += (suns[i].x - s.x) * (targets[i].x - p.x) + (suns[i].y - s.y) * (targets[i].y - p.y)
      den += (suns[i].x - s.x) ** 2 + (suns[i].y - s.y) ** 2
    }
    const k = den > 1e-12 ? num / den : 0
    return { k, offset: { x: p.x - k * s.x, y: p.y - k * s.y } }
  }

  /**
   * The Sun that scores best, over every bearing and every height the account allows (and, `lit`, only where the picture's light says it
   * was): a pass over the whole sky, then a finer one about its best.
   */
  private static bestSun<R extends { miss: Miss }>(setting: Setting, lit: boolean, score: (sun: SunAt) => R | undefined): { sun: SunAt, result: R } | undefined {
    const allowed = (sun: SunAt) => sun.altitudeDeg >= setting.altitudes.minDeg && sun.altitudeDeg <= setting.altitudes.maxDeg
      && (!lit || !setting.lighting || BestCaseSearch.lights(setting.lighting, sun))
    let best: { sun: SunAt, result: R } | undefined
    const consider = (sun: SunAt) => {
      if (!allowed(sun)) return
      const result = score(sun)
      if (result && (!best || result.miss.medianDeg < best.result.miss.medianDeg)) best = { sun, result }
    }
    const { minDeg, maxDeg } = setting.altitudes
    for (let bearing = 0; bearing < 360; bearing += BestCaseSearch.COARSE_DEG) {
      for (let altitudeDeg = minDeg; altitudeDeg <= maxDeg; altitudeDeg += BestCaseSearch.COARSE_DEG / 2) consider({ bearing, altitudeDeg })
      consider({ bearing, altitudeDeg: maxDeg })
    }
    if (!best) return undefined
    const around: SunAt = best.sun
    for (let db = -BestCaseSearch.COARSE_DEG; db <= BestCaseSearch.COARSE_DEG; db += BestCaseSearch.FINE_DEG) {
      for (let da = -BestCaseSearch.COARSE_DEG; da <= BestCaseSearch.COARSE_DEG; da += BestCaseSearch.FINE_DEG) {
        consider({ bearing: ((around.bearing + db) % 360 + 360) % 360, altitudeDeg: around.altitudeDeg + da })
      }
    }
    return best
  }

  /** Whether a Sun there lights the scene as `lighting` says the picture shows it (as ReadingCheck.lights, which this repeats so as not to import it back). */
  private static lights(lighting: SightingLighting, sun: SunAt): boolean {
    const arc = lighting.sunFromViewDeg
    const along = arc ? ((sun.bearing - arc.fromDeg) % 360 + 360) % 360 : 0
    const span = arc ? ((arc.toDeg - arc.fromDeg) % 360 + 360) % 360 : 360
    const inAltitude = !lighting.sunAltitudeDeg || (sun.altitudeDeg >= lighting.sunAltitudeDeg.minDeg && sun.altitudeDeg <= lighting.sunAltitudeDeg.maxDeg)
    return along <= span && inAltitude
  }
}
