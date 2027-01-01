import type { BodyAppearance, BodyAttitude, BodyFlame, BodyJson, BodyThermal, BodyKeyframe, BodySize } from "./Interpretation.js"
import type { DecorLight, DecorModelRef } from "../model/Decor.js"
import type { Sighting } from "../model/Sighting.js"
import { resolveObserverPoseAt } from "../model/Sighting.js"
import { geoToLocalMeters } from "../../render3d/terrain/GeoProjection.js"
import { Footpath, type FootState } from "../movement/Footpath.js"
import { SmoothPath } from "../movement/SmoothPath.js"

const DEG_TO_RAD = Math.PI / 180

/**
 * The height of the ground, metres, in the frame bodies are placed in: east and north from where the
 * observer stood at the start of the recording, up from the ground THERE. Supplied by whoever holds
 * the relief — the renderer, which already stands the decor on it.
 */
export interface Ground {
  heightAt(eastM: number, northM: number): number
  /**
   * How far the ground at that point curves away under the line of sight, below where it is at the origin, metres (see
   * TerrainReach.curvatureDropM): what a body at a set height above the sea, tens of kilometres off, sinks by with the ground under it, so
   * that it keeps its height over that ground. None where the ground is drawn flat.
   */
  dropAt?(eastM: number, northM: number): number
}

/** A point of that same frame. */
export interface LocalPoint {
  eastM: number
  northM: number
  upM: number
}

/** A body at one instant, resolved: where its CENTRE stands, and everything it looks like. */
export interface BodyState {
  id: string
  model: DecorModelRef
  /** See BodyJson.modelParameters. */
  modelParameters?: Record<string, string | number | boolean>
  /** See BodyJson.flicker. */
  flicker?: number
  explains: string[]
  /** See BodyJson.ensemble. */
  ensemble?: string
  /** See BodyJson.shadow. */
  shadow?: boolean
  /** See BodyJson.lightFromBelow. */
  lightFromBelow?: { lux: number, color?: string }
  /** See BodyJson.thermal. */
  thermal?: BodyThermal
  /** See BodyJson.outlineNode. */
  outlineNode?: string
  eastM: number
  northM: number
  upM: number
  sizeM: BodySize
  attitude: Required<BodyAttitude>
  appearance: Required<BodyAppearance>
  /** The flame it is throwing at this instant, if any is lit. */
  flame?: BodyFlame
  /** How far along each of its model's movements it is — see BodyKeyframe.motions. None stated,
   * none played: the model stands as it was built. */
  motions?: Record<string, number>
  /** How it goes on its legs, for one that moves on the ground: what a model with the joints of a body is posed by (see FigureWalk). */
  steps?: FootState
  /** How far each named part of its model has turned about its own upright axis, degrees — see BodyKeyframe.turns. */
  turns?: Record<string, number>
  /** The luminance of each of its model's lights the track names — see BodyKeyframe.lights. */
  lights?: Record<string, number>
  /** See BodyJson.lamps. */
  lamps?: DecorLight[]
  /** Whether it throws one at any instant at all — what lets a renderer ready the light once rather
   * than add and remove it as the flame comes and goes (see FlameEffect). */
  throwsFlame: boolean
}

/** Where a keyframe's vertical position comes from: the ground under it, or a fixed height. */
/** `fromGround`: a height counted from the ground at that point rather than at the origin (see BodyJson.altitudeFrom). */
type Vertical = { aboveGroundM: number } | { upM: number, fromGround?: { eastM: number, northM: number } }

/** A keyframe, once its position has been put in the world. */
interface PlacedKey {
  t: number
  eastM: number
  northM: number
  vertical: Vertical
  sizeM: BodySize
  attitude: Required<BodyAttitude>
  appearance: BodyState["appearance"]
  flame?: BodyFlame
  present: boolean
  /** Where it stands from the eye at its own instant, for a body that goes with the observer (BodyJson.withObserver). */
  carried?: { eastM: number, northM: number, upM: number }
}

/**
 * Where a body stands at any instant — the one place its keyframes become metres in the world.
 *
 * A keyframe stated FROM THE OBSERVER is fixed in the world with their pose at its own instant, and
 * only then blended with its neighbours: a craft the observer walked around does not walk with them.
 *
 * A body on the ground is SUBJECT TO THE RELIEF. It stands on the highest of five readings under its
 * footprint (its centre and four corners — at its centre alone, the uphill half of a wide thing is
 * underground, see DecorSystem.groundUnderFootprint), and between two keyframes that both put it on
 * the ground it follows the ground rather than cutting through a rise. A direction with no distance
 * finds the distance where that line meets the relief (see lineOfSightMeetsGround).
 *
 * What the relief is, this class does not know: it is handed a Ground. So the same body stands on a
 * flat plane in a test and on the patch of real terrain in the renderer, and its arithmetic is
 * checkable on the first.
 */
export class BodyPlacement {
  /** Where a observer's eye is above the ground they stand on — the renderer's own figure. */
  static readonly EYE_HEIGHT_M = 1.6
  /** No line of sight is followed further than this looking for the ground, metres. */
  static readonly MAX_RANGE_M = 30000
  /** What a body that never states a size is drawn at: one metre, a size nobody could take for a
   * claim. */
  static readonly DEFAULT_SIZE: BodySize = { widthM: 1, lengthM: 1, heightM: 1 }
  static readonly DEFAULT_APPEARANCE: BodyState["appearance"] = { color: "#c8c8c8", albedo: 0.5, finish: "matt", luminanceCdM2: 0, transparency: 0, haloScale: 1 }

  private readonly keys: PlacedKey[]

  /**
   * @param eyeAt Where the observer's eye is at an instant, in the same frame — see eyeOf.
   */
  constructor(private readonly body: BodyJson, private readonly ground: Ground, private readonly eyeAt: (t: number) => (LocalPoint & { headingDeg?: number }) | undefined) {
    // A track stated in the world alone places the same whatever the eye and the relief (the ground is read when a state is asked for, see
    // at): placed once per body, not each time a body is stood. A flock of eighty birds of six hundred keyframes each cost 6 ms a frame.
    const known = BodyPlacement.placedInWorld.get(body)
    if (known) {
      this.keys = known.keys
      this.motionKeys = known.motionKeys
      this.turnKeys = known.turnKeys
      this.lightKeys = known.lightKeys
      return
    }
    const track = [...body.track].sort((a, b) => a.t - b.t)
    this.keys = this.place(track, eyeAt)
    this.motionKeys = new Map()
    this.turnKeys = new Map()
    this.lightKeys = new Map()
    // Each movement from the keyframes that state IT: one stated at 248 s and again at 262 s turns
    // all the way between, whatever keyframes moved the body in the meantime.
    // The same for each light, from the keyframes that name it.
    for (const key of track) {
      BodyPlacement.collect(this.motionKeys, key.t, key.motions)
      BodyPlacement.collect(this.turnKeys, key.t, key.turns)
      BodyPlacement.collect(this.lightKeys, key.t, key.lights)
    }
    if (!body.withObserver && track.every(key => key.azimuthDeg === undefined && key.altitudeDeg === undefined)) {
      BodyPlacement.placedInWorld.set(body, { keys: this.keys, motionKeys: this.motionKeys, turnKeys: this.turnKeys, lightKeys: this.lightKeys })
    }
  }

  /** The keyframes of the bodies whose track is stated in the world alone, placed, by body (see the constructor). */
  private static readonly placedInWorld = new WeakMap<BodyJson, { keys: PlacedKey[], motionKeys: Map<string, { t: number, value: number }[]>,
    turnKeys: Map<string, { t: number, value: number }[]>, lightKeys: Map<string, { t: number, value: number }[]> }>()

  private readonly motionKeys: Map<string, { t: number, value: number }[]>
  private readonly turnKeys: Map<string, { t: number, value: number }[]>
  private readonly lightKeys: Map<string, { t: number, value: number }[]>

  private static collect(channels: Map<string, { t: number, value: number }[]>, t: number, values: Record<string, number> | undefined): void {
    for (const [name, value] of Object.entries(values ?? {})) {
      const stated = channels.get(name) ?? []
      stated.push({ t, value })
      channels.set(name, stated)
    }
  }

  /** Every movement at `t`: blended between the keyframes that state it, held after the last,
   * nought before the first. */
  private motionsAt(t: number): Record<string, number> {
    return BodyPlacement.channelsAt(this.motionKeys, t, 0)
  }

  /** Every named light at `t`, the same way — but one not yet named is left out, so it glows at
   * its share of the body's own luminance until the track takes it over. */
  private lightsAt(t: number): Record<string, number> | undefined {
    return this.lightKeys.size > 0 ? BodyPlacement.channelsAt(this.lightKeys, t, undefined) : undefined
  }

  private static channelsAt(channels: Map<string, { t: number, value: number }[]>, t: number, before: number | undefined): Record<string, number> {
    const values: Record<string, number> = {}
    for (const [name, stated] of channels) {
      let index = stated.length - 1
      while (index >= 0 && stated[index].t > t) index--
      if (index < 0) {
        if (before !== undefined) values[name] = before
        continue
      }
      const from = stated[index]
      const to = stated[Math.min(index + 1, stated.length - 1)]
      const fraction = to === from || to.t === from.t ? 0 : Math.min(1, (t - from.t) / (to.t - from.t))
      values[name] = BodyPlacement.lerp(from.value, to.value, fraction)
    }
    return values
  }

  /**
   * Where the observer's eye is at `t`, in the frame bodies are placed in — the recording's own
   * track, from where it started, at eye height above the ground there. A recording with no
   * position yet keeps its observer where the scene stands them, at the origin, on the flat ground
   * its decor stands on: undefined here left no body drawn at all, and nothing for "Look at it" to
   * aim at, in a recording just begun (an airliner added before the place was typed).
   */
  static eyeOf(sighting: Sighting, t: number, ground: Ground): (LocalPoint & { headingDeg?: number }) | undefined {
    const origin = resolveObserverPoseAt(sighting, 0)
    const pose = resolveObserverPoseAt(sighting, t)
    const located = origin?.lat !== undefined && origin.lng !== undefined && pose?.lat !== undefined && pose.lng !== undefined
    const local = located ? geoToLocalMeters(pose.lat!, pose.lng!, origin.lat!, origin.lng!) : undefined
    const eastM = local ? local.x : 0
    const northM = local ? -local.z : 0
    return {
      eastM,
      northM,
      upM: ground.heightAt(eastM, northM) + BodyPlacement.EYE_HEIGHT_M + (pose?.elevationM ?? 0),
      headingDeg: pose?.headingDeg
    }
  }

  /**
   * How far along a line of sight from `eye` it first meets the ground, metres — or undefined when
   * it never does within MAX_RANGE_M (a direction above the horizon, over a plain).
   *
   * Marched in steps that lengthen with distance (a hundredth of the way so far, never under half a
   * metre), then narrowed down by halving between the last step above ground and the first below.
   */
  static lineOfSightMeetsGround(eye: LocalPoint, azimuthDeg: number, altitudeDeg: number, ground: Ground): number | undefined {
    const direction = BodyPlacement.directionOf(azimuthDeg, altitudeDeg)
    const clearance = (d: number): number =>
      eye.upM + direction.upM * d - ground.heightAt(eye.eastM + direction.eastM * d, eye.northM + direction.northM * d)
    let near = 0
    let far = 0
    while (far < BodyPlacement.MAX_RANGE_M) {
      far = near + Math.max(0.5, near * 0.01)
      if (clearance(far) <= 0) {
        for (let i = 0; i < 30; i++) {
          const middle = (near + far) / 2
          if (clearance(middle) <= 0) far = middle
          else near = middle
        }
        return far
      }
      near = far
    }
    return undefined
  }

  /** A unit vector of the local frame, from an azimuth clockwise from north and an altitude. */
  static directionOf(azimuthDeg: number, altitudeDeg: number): LocalPoint {
    const azimuth = azimuthDeg * DEG_TO_RAD
    const altitude = altitudeDeg * DEG_TO_RAD
    return {
      eastM: Math.sin(azimuth) * Math.cos(altitude),
      northM: Math.cos(azimuth) * Math.cos(altitude),
      upM: Math.sin(altitude)
    }
  }

  /** Where the body stands and what it looks like at `t`, or undefined before its first keyframe:
   * a body exists from the first instant its interpreter put it somewhere. After its last keyframe
   * it stays as that one left it. */
  at(t: number): BodyState | undefined {
    const keys = this.keys
    if (keys.length === 0 || t < keys[0].t) return undefined
    // The last keyframe at or before t, by halves: a computed flight (a lantern, a flare) has hundreds.
    let low = 0, high = keys.length - 1
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if (keys[middle].t > t) high = middle - 1
      else low = middle
    }
    const index = low
    const from = keys[index]
    if (!from.present) return undefined
    const to = keys[Math.min(index + 1, keys.length - 1)]
    const fraction = to === from || to.t === from.t ? 0 : Math.min(1, (t - from.t) / (to.t - from.t))
    // A body that goes with the observer is where their eye is NOW, plus its offsets blended.
    const eyeNow = this.body.withObserver && from.carried && to.carried ? this.eyeAt(t) : undefined
    const off = to === from || !to.present ? BodyPlacement.ON_TRACK : this.offTrack(index, t, eyeNow !== undefined)
    const eastM = off[0] + (eyeNow ? eyeNow.eastM + BodyPlacement.lerp(from.carried!.eastM, to.carried!.eastM, fraction) : BodyPlacement.lerp(from.eastM, to.eastM, fraction))
    const northM = off[1] + (eyeNow ? eyeNow.northM + BodyPlacement.lerp(from.carried!.northM, to.carried!.northM, fraction) : BodyPlacement.lerp(from.northM, to.northM, fraction))
    const sizeM: BodySize = {
      widthM: BodyPlacement.lerp(from.sizeM.widthM, to.sizeM.widthM, fraction),
      lengthM: BodyPlacement.lerp(from.sizeM.lengthM, to.sizeM.lengthM, fraction),
      heightM: BodyPlacement.lerp(from.sizeM.heightM, to.sizeM.heightM, fraction)
    }
    const attitude = {
      headingDeg: (BodyPlacement.lerpAngle(from.attitude.headingDeg, to.attitude.headingDeg, fraction) + off[3] + 360) % 360,
      pitchDeg: BodyPlacement.lerp(from.attitude.pitchDeg, to.attitude.pitchDeg, fraction) + off[4],
      rollDeg: BodyPlacement.lerp(from.attitude.rollDeg, to.attitude.rollDeg, fraction) + off[5]
    }
    let upM: number
    if (eyeNow) {
      upM = eyeNow.upM + BodyPlacement.lerp(from.carried!.upM, to.carried!.upM, fraction) + off[2]
    } else if ("aboveGroundM" in from.vertical && "aboveGroundM" in to.vertical) {
      // Both on (or a set height over) the ground: the ground is followed, not cut through.
      const aboveM = BodyPlacement.lerp(from.vertical.aboveGroundM, to.vertical.aboveGroundM, fraction) + off[2]
      upM = this.groundUnderFootprint(eastM, northM, sizeM, attitude.headingDeg) + aboveM + sizeM.heightM / 2
    } else {
      upM = BodyPlacement.lerp(this.centreUpOf(from), this.centreUpOf(to), fraction) + off[2]
    }
    return {
      id: this.body.id,
      model: this.body.model,
      modelParameters: this.body.modelParameters,
      flicker: this.body.flicker,
      explains: this.body.explains ?? [],
      ...(this.body.ensemble ? { ensemble: this.body.ensemble } : {}),
      ...(this.body.shadow === false ? { shadow: false } : {}),
      ...(this.body.lightFromBelow ? { lightFromBelow: this.body.lightFromBelow } : {}),
      ...(this.body.thermal ? { thermal: this.body.thermal } : {}),
      outlineNode: this.body.outlineNode,
      eastM,
      northM,
      upM,
      sizeM,
      attitude,
      appearance: {
        color: BodyPlacement.lerpColor(from.appearance.color, to.appearance.color, fraction),
        albedo: BodyPlacement.lerp(from.appearance.albedo, to.appearance.albedo, fraction),
        // A surface is polished or not: as the keyframe before says, until the next.
        finish: fraction < 1 ? from.appearance.finish : to.appearance.finish,
        // Blended like a size: a thing that brightens does it over the interval that says so.
        luminanceCdM2: BodyPlacement.lerp(from.appearance.luminanceCdM2, to.appearance.luminanceCdM2, fraction),
        transparency: BodyPlacement.lerp(from.appearance.transparency, to.appearance.transparency, fraction),
        haloScale: BodyPlacement.lerp(from.appearance.haloScale, to.appearance.haloScale, fraction)
      },
      flame: BodyPlacement.flameBetween(from.flame, to.flame, fraction),
      motions: this.motionsAt(t),
      ...(!eyeNow && this.footpath ? { steps: this.footpath.at(t) } : {}),
      ...(this.turnKeys.size > 0 ? { turns: BodyPlacement.channelsAt(this.turnKeys, t, 0) } : {}),
      lights: this.lightsAt(t),
      ...(this.body.lamps?.length ? { lamps: this.body.lamps } : {}),
      throwsFlame: this.body.track.some(key => key.flame !== undefined && key.flame.luminanceCdM2 > 0)
    }
  }

  private static readonly ON_TRACK: readonly number[] = [0, 0, 0, 0, 0, 0]

  /**
   * How far it is at `t`, after keyframe `index`, from where a constant speed to the next would have it (see SmoothPath): east, north, up, metres,
   * then heading, pitch and roll, degrees. Somebody on their feet goes at the pace of their steps, which has its own way of setting off (see Footpath).
   */
  private offTrack(index: number, t: number, carried: boolean): readonly number[] {
    const start = this.keys[index - 1]?.present ? index - 1 : index
    const keys = this.keys.slice(start, this.keys[index + 2]?.present ? index + 3 : index + 2)
    const at = index - start
    const [from, to] = [keys[at], keys[at + 1]]
    if (t <= from.t || t >= to.t) return BodyPlacement.ON_TRACK
    const times = keys.map(key => key.t)
    const headings: number[] = []
    for (const key of keys) {
      const last = headings[headings.length - 1]
      headings.push(last === undefined ? key.attitude.headingDeg : last + ((((key.attitude.headingDeg - last) % 360) + 540) % 360) - 180)
    }
    const turned = SmoothPath.offsetAt({ times, values: keys.map((key, i) => [headings[i], key.attitude.pitchDeg, key.attitude.rollDeg]) }, at, t)
    const onFeet = !carried && BodyPlacement.onFeet(from) && BodyPlacement.onFeet(to) && this.footpath !== undefined
    const moved = onFeet ? undefined : SmoothPath.offsetAt({ times, values: this.pathOf(keys, carried) }, at, t)
    return turned || moved ? [...moved ?? [0, 0, 0], ...turned ?? [0, 0, 0]] : BodyPlacement.ON_TRACK
  }

  /** Where each of `keys` has it, in one and the same frame: from the observer's eye, over the ground when it follows it, or in the world. */
  private pathOf(keys: readonly PlacedKey[], carried: boolean): number[][] {
    if (carried && keys.every(key => key.carried)) return keys.map(({ carried }) => [carried!.eastM, carried!.northM, carried!.upM])
    const over = (key: PlacedKey) => "aboveGroundM" in key.vertical ? key.vertical.aboveGroundM : undefined
    if (keys.every(key => over(key) !== undefined)) return keys.map(key => [key.eastM, key.northM, over(key)!])
    return keys.map(key => [key.eastM, key.northM, this.centreUpOf(key)])
  }

  private static onFeet(key: PlacedKey): boolean {
    return key.present && "aboveGroundM" in key.vertical && Math.abs(key.vertical.aboveGroundM) < BodyPlacement.ON_FEET_M
  }

  /** The steps of a body along its track, wherever it is on the ground, or undefined when it never moves there: worked out once a track. */
  private get footpath(): Footpath | undefined {
    const known = BodyPlacement.footpaths.get(this.keys)
    if (known !== undefined) return known ?? undefined
    const onFeet = BodyPlacement.onFeet
    const points = this.keys.map((key, i) => ({
      t: key.t, eastM: key.eastM, northM: key.northM, aloft: !onFeet(key) || (i + 1 < this.keys.length && this.keys[i + 1].present && !onFeet(this.keys[i + 1]))
    }))
    const path = points.every(point => point.aloft) ? undefined : new Footpath(points, t => this.headingAt(t), this.keys[0].sizeM.heightM)
    BodyPlacement.footpaths.set(this.keys, path?.moves ? path : null)
    return path?.moves ? path : undefined
  }

  /** Metres over the ground under which a body is on it. */
  private static readonly ON_FEET_M = 0.05
  private static readonly footpaths = new WeakMap<PlacedKey[], Footpath | null>()

  private headingAt(t: number): number {
    const next = this.keys.findIndex(key => key.t > t)
    if (next <= 0) return this.keys[next < 0 ? this.keys.length - 1 : 0].attitude.headingDeg
    const [a, b] = [this.keys[next - 1], this.keys[next]]
    return BodyPlacement.lerpAngle(a.attitude.headingDeg, b.attitude.headingDeg, (t - a.t) / (b.t - a.t))
  }

  /** A flame between two keyframes: its sizes and brightness blended, its colours and node those of
   * the nearer end. A flame is lit AT the keyframe that first states it, not faded in over the
   * interval before — an exhaust catches, it does not dawn; one is put out by stating
   * `luminanceCdM2: 0`, and dies down over the interval that leads to that. */
  private static flameBetween(from: BodyFlame | undefined, to: BodyFlame | undefined, fraction: number): BodyFlame | undefined {
    // A flame already out is no flame: one lit again later catches at its keyframe, as the first did.
    if (!from || from.luminanceCdM2 <= 0) return fraction >= 1 && to && to.luminanceCdM2 > 0 ? to : undefined
    const start = from
    const end = to ?? from
    const flame = {
      ...(fraction < 1 ? start : end),
      lengthM: BodyPlacement.lerp(start.lengthM, end.lengthM, fraction),
      widthM: BodyPlacement.lerp(start.widthM, end.widthM, fraction),
      luminanceCdM2: BodyPlacement.lerp(start.luminanceCdM2, end.luminanceCdM2, fraction)
    }
    return flame.luminanceCdM2 > 0 ? flame : undefined
  }

  /** The height of a key's centre, whichever way its vertical was stated. */
  private centreUpOf(key: PlacedKey): number {
    if (!("upM" in key.vertical)) {
      return this.groundUnderFootprint(key.eastM, key.northM, key.sizeM, key.attitude.headingDeg) + key.vertical.aboveGroundM + key.sizeM.heightM / 2
    }
    const from = key.vertical.fromGround
    if (!from) return key.vertical.upM - (this.ground.dropAt?.(key.eastM, key.northM) ?? 0)
    // Counted from the ground it left, and never under the ground it passes over: a lantern drifting low over a rise of the relief (or
    // of what the relief makes of a hedge) rides over it rather than through it.
    const up = key.vertical.upM + this.ground.heightAt(from.eastM, from.northM)
    return Math.max(up, this.groundUnderFootprint(key.eastM, key.northM, key.sizeM, key.attitude.headingDeg) + key.sizeM.heightM / 2)
  }

  /** The highest of the ground at the centre and the four corners of the footprint. */
  private groundUnderFootprint(eastM: number, northM: number, size: BodySize, headingDeg: number): number {
    const heading = headingDeg * DEG_TO_RAD
    // Across the body is to its right, fore and aft along its heading.
    const across = { eastM: Math.cos(heading), northM: -Math.sin(heading) }
    const along = { eastM: Math.sin(heading), northM: Math.cos(heading) }
    let highest = this.ground.heightAt(eastM, northM)
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const dx = (sx * size.widthM) / 2
      const dy = (sy * size.lengthM) / 2
      highest = Math.max(highest, this.ground.heightAt(
        eastM + across.eastM * dx + along.eastM * dy,
        northM + across.northM * dx + along.northM * dy))
    }
    return highest
  }

  /** Every keyframe put in the world, with what it leaves unstated carried over from the one
   * before. A keyframe whose position cannot be worked out (a direction with neither a distance
   * nor the ground to meet) keeps the previous position; the first one, having none, is dropped. */
  private place(track: BodyKeyframe[], eyeAt: (t: number) => (LocalPoint & { headingDeg?: number }) | undefined): PlacedKey[] {
    const placed: PlacedKey[] = []
    let previous: PlacedKey | undefined
    for (const key of track) {
      const sizeM = key.sizeM ?? previous?.sizeM ?? BodyPlacement.DEFAULT_SIZE
      const attitude = {
        headingDeg: key.attitude?.headingDeg ?? previous?.attitude.headingDeg ?? 0,
        pitchDeg: key.attitude?.pitchDeg ?? previous?.attitude.pitchDeg ?? 0,
        rollDeg: key.attitude?.rollDeg ?? previous?.attitude.rollDeg ?? 0
      }
      const appearance = {
        color: key.appearance?.color ?? previous?.appearance.color ?? BodyPlacement.DEFAULT_APPEARANCE.color,
        albedo: key.appearance?.albedo ?? previous?.appearance.albedo ?? BodyPlacement.DEFAULT_APPEARANCE.albedo,
        finish: key.appearance?.finish ?? previous?.appearance.finish ?? BodyPlacement.DEFAULT_APPEARANCE.finish,
        luminanceCdM2: key.appearance?.luminanceCdM2 ?? previous?.appearance.luminanceCdM2 ?? BodyPlacement.DEFAULT_APPEARANCE.luminanceCdM2,
        transparency: key.appearance?.transparency ?? previous?.appearance.transparency ?? BodyPlacement.DEFAULT_APPEARANCE.transparency,
        haloScale: key.appearance?.haloScale ?? previous?.appearance.haloScale ?? BodyPlacement.DEFAULT_APPEARANCE.haloScale
      }
      const position = this.positionOf(key, sizeM, eyeAt) ?? (previous && {
        eastM: previous.eastM,
        northM: previous.northM,
        vertical: this.verticalOf(key, sizeM) ?? previous.vertical
      })
      if (!position) continue
      const flame = key.flame ?? previous?.flame
      const present = key.present ?? previous?.present ?? true
      previous = { t: key.t, ...position, sizeM, attitude, appearance, flame, present }
      if (this.body.withObserver && key.azimuthDeg !== undefined && key.distanceM !== undefined) {
        const direction = BodyPlacement.directionOf(key.azimuthDeg, key.altitudeDeg ?? 0)
        previous.carried = { eastM: direction.eastM * key.distanceM, northM: direction.northM * key.distanceM, upM: direction.upM * key.distanceM }
      }
      placed.push(previous)
    }
    return placed
  }

  private verticalOf(key: BodyKeyframe, sizeM: BodySize): Vertical | undefined {
    if (key.onGround) return { aboveGroundM: 0 }
    if (key.altitudeAboveGroundM !== undefined) return { aboveGroundM: key.altitudeAboveGroundM }
    // Its lowest point is where it says: the middle is half its height above that.
    if (key.altitudeM !== undefined) return { upM: key.altitudeM + sizeM.heightM / 2, fromGround: this.body.altitudeFrom }
    return undefined
  }

  private positionOf(key: BodyKeyframe, sizeM: BodySize, eyeAt: (t: number) => (LocalPoint & { headingDeg?: number }) | undefined):
    Pick<PlacedKey, "eastM" | "northM" | "vertical"> | undefined {
    if (key.eastM !== undefined && key.northM !== undefined) {
      return { eastM: key.eastM, northM: key.northM, vertical: this.verticalOf(key, sizeM) ?? { aboveGroundM: 0 } }
    }
    if (key.azimuthDeg === undefined || key.altitudeDeg === undefined) return undefined
    const eye = eyeAt(key.t)
    if (!eye) return undefined
    const distanceM = key.distanceM ?? (key.onGround
      ? BodyPlacement.lineOfSightMeetsGround(eye, key.azimuthDeg, key.altitudeDeg, this.ground)
      : undefined)
    if (distanceM === undefined) return undefined
    const direction = BodyPlacement.directionOf(key.azimuthDeg, key.altitudeDeg)
    const eastM = eye.eastM + direction.eastM * distanceM
    const northM = eye.northM + direction.northM * distanceM
    // Where the observer said it was, the line of sight passes through its centre — unless it is
    // on the ground, which then decides its height whatever the line said.
    return {
      eastM,
      northM,
      vertical: this.verticalOf(key, sizeM) ?? { upM: eye.upM + direction.upM * distanceM }
    }
  }

  private static lerp(from: number, to: number, fraction: number): number {
    return from + (to - from) * fraction
  }

  /** Blends two headings the short way round. */
  /** Two colours blended like a size is, channel by channel; a colour that is not #rgb or #rrggbb steps at the end instead. */
  private static lerpColor(from: string, to: string, fraction: number): string {
    const a = BodyPlacement.rgbOf(from), b = BodyPlacement.rgbOf(to)
    if (!a || !b) return fraction < 1 ? from : to
    return "#" + a.map((channel, i) => Math.round(BodyPlacement.lerp(channel, b[i], fraction)).toString(16).padStart(2, "0")).join("")
  }

  private static rgbOf(colour: string): [number, number, number] | undefined {
    const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(colour)
    if (!match) return undefined
    const hex = match[1].length === 3 ? match[1].replace(/./g, "$&$&") : match[1]
    return [0, 2, 4].map(at => parseInt(hex.slice(at, at + 2), 16)) as [number, number, number]
  }

  private static lerpAngle(from: number, to: number, fraction: number): number {
    const turn = ((((to - from) % 360) + 540) % 360) - 180
    return (((from + turn * fraction) % 360) + 360) % 360
  }
}
