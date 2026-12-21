import { TrackProfile } from "../../TrackProfile.js"
import type { Sighting } from "../../../engine/model/Sighting.js"
import type { ObserverPose } from "../../../engine/model/ObserverTrack.js"
import { geoToLocalMeters, type LocalMeters } from "../GeoProjection.js"
import { RoadsSeen } from "../RoadsSeen.js"
import { TerrainReach } from "../TerrainReach.js"
import type { RailwayLine } from "../RailwayProvider.js"
import type { RoadWay } from "../RoadProvider.js"
import { SurveyEra } from "../SurveyEra.js"
import { VectorAnnex, type VectorAnnexData } from "./VectorAnnex.js"

export type NetworkKind = "roads" | "railways"
type Surveys = Partial<Record<NetworkKind, Uint8Array>>

type Place = { lat: number, lng: number }
type Sector = LocalMeters & { radius: number, heading: number, half: number }
const RAD = Math.PI / 180

/** Broad phase for the published recording. Leave relief, walls and the final visibility test to the renderer. */
export class PlaybackNetwork {
  /** Same selection in an editor download and a site build. Keep the original survey when the selection saves no bytes. */
  static compact(sighting: Sighting, full: Surveys): Surveys {
    const network = new PlaybackNetwork(sighting)
    const result: Surveys = {}
    const decoder = new TextDecoder()
    const encoder = new TextEncoder()
    const smaller = (kind: NetworkKind, data: unknown, original: Uint8Array) => {
      const bytes = encoder.encode(JSON.stringify(data))
      if (bytes.length < original.length) result[kind] = bytes
    }
    let tracks: RailwayLine[] = []
    if (full.railways) {
      const lines = network.railways(JSON.parse(decoder.decode(full.railways)))
      smaller("railways", lines, full.railways)
      tracks = lines.items
    }
    if (full.roads) smaller("roads", network.roads(JSON.parse(decoder.decode(full.roads)), tracks), full.roads)
    return result
  }

  private readonly origin: Place
  private readonly sectors: Sector[] = []
  private readonly date?: Date

  constructor(sighting: Sighting) {
    const time = sighting.event.time
    if (time?.year !== undefined) this.date = new Date(Date.UTC(time.year, (time.month ?? 1) - 1, time.day ?? 1))
    const frames = sighting.observerTrack.allKeyframes
    const first = frames[0]?.pose
    this.origin = { lat: first?.lat ?? 0, lng: first?.lng ?? 0 }
    // A follow event can aim anywhere the interpretation puts its target.
    const follow = sighting.events?.some(event => event.eventType === "follow")
    for (let i = 0; i < frames.length; i++) {
      const a = frames[i].pose, b = frames[i + 1]?.pose ?? a
      if (a.lat === undefined || a.lng === undefined || b.lat === undefined || b.lng === undefined) {
        this.sectors.length = 0
        return
      }
      const start = this.local({ lat: a.lat, lng: a.lng }), end = this.local({ lat: b.lat, lng: b.lng })
      // Enclose the rectangle of the two independently interpolated coordinates, and sweep the short arc through north.
      const known = a.headingDeg !== undefined && b.headingDeg !== undefined && !follow
      const turn = (((b.headingDeg ?? 0) - (a.headingDeg ?? 0) + 540) % 360) - 180
      // Half the sweep either side of the midpoint, plus the 10% overshoot allowed by HumanMotion.settle.
      const half = known ? this.halfField(a, b) + Math.abs(turn) * 0.6 : 180
      this.sectors.push({
        x: (start.x + end.x) / 2, z: (start.z + end.z) / 2,
        radius: Math.hypot(end.x - start.x, end.z - start.z) / 2,
        heading: ((a.headingDeg ?? 0) + turn / 2) * RAD, half: Math.min(180, half) * RAD
      })
    }
  }

  /** Allow a 2:1 frame, including a radial lens, tilt and a margin for gait and settling. Near a pole keep every bearing. */
  private halfField(a: ObserverPose, b: ObserverPose): number {
    const diagonal = Math.max(a.fovDeg, b.fovDeg) * Math.hypot(2, 1) / 2
    const pitch = Math.max(Math.abs(a.pitchDeg), Math.abs(b.pitchDeg))
    if (!(diagonal + pitch < 90)) return 180
    return Math.asin(Math.sin(diagonal * RAD) / Math.cos(pitch * RAD)) / RAD + 8
  }

  private local(point: Place): LocalMeters {
    return geoToLocalMeters(point.lat, point.lng, this.origin.lat, this.origin.lng)
  }

  /** Enclose each segment in a disc, so even a way with both ends outside the picture can cross it.
   * Keep the whole way for joins, shadows, kerbs and markings. */
  private visible(points: readonly Place[], reach: number): boolean {
    if (!this.sectors.length) return true
    let a = this.local(points[0])
    for (let i = 1; i < points.length; i++) {
      const b = this.local(points[i])
      const r = Math.hypot(b.x - a.x, b.z - a.z) / 2 + 40
      for (const sector of this.sectors) {
        const x = (a.x + b.x) / 2 - sector.x, z = (a.z + b.z) / 2 - sector.z
        const margin = r + sector.radius
        const d = Math.hypot(x, z)
        if (d > reach + margin) continue
        if (d <= margin || sector.half >= Math.PI) return true
        const delta = Math.abs((Math.atan2(x, -z) - sector.heading + 5 * Math.PI) % (2 * Math.PI) - Math.PI)
        if (delta <= sector.half + Math.asin(margin / d)) return true
      }
      a = b
    }
    return false
  }

  private filter<T extends RoadWay | RailwayLine>(source: VectorAnnexData<T>, select: (items: T[], patch: Place) => T[]) {
    const { takenOn, attribution, contemporary } = source
    const patches = VectorAnnex.patchesOf(source).map(({ items, ...patch }) => ({
      ...patch, items: select(items.filter(item => item.points.length >= 2 &&
        (contemporary === false || SurveyEra.stood(this.date, item.since, item.until))), patch)
    }))
    return VectorAnnex.of({ takenOn, attribution, contemporary }, patches)
  }

  railways(source: VectorAnnexData<RailwayLine>) {
    return this.filter(source, (items, patch) => {
      const above = items.filter(line => line.level >= 0)
      const keep = new Set(above.filter(line => this.visible(line.points, Infinity)))
      if (!keep.size) return []
      // A shared vertical datum depends on every surveyed height (RailwaySystem.altitudeOffset).
      if (above.some(line => line.points.some(point => point.altitudeM !== undefined))) return above
      // Preserve whole connected profiles, including approaches just outside the picture.
      const ends = (line: RailwayLine) => [line.points[0], line.points[line.points.length - 1]].map(p =>
        TrackProfile.key(geoToLocalMeters(p.lat, p.lng, patch.lat, patch.lng)))
      const touching = new Map<string, RailwayLine[]>()
      for (const line of above) for (const key of ends(line)) {
        const list = touching.get(key)
        if (list) list.push(line)
        else touching.set(key, [line])
      }
      // Set iteration also visits lines added during the walk.
      for (const line of keep) for (const key of ends(line)) {
        for (const next of touching.get(key)!) keep.add(next)
        touching.set(key, [])
      }
      return above.filter(line => keep.has(line))
    })
  }

  roads(source: VectorAnnexData<RoadWay>, tracks: readonly RailwayLine[]) {
    // Even an unseen service road can determine where a bridge spans a cutting.
    const crossings = tracks.flatMap(line => line.points.slice(1).map((b, i) => {
      const a = line.points[i]
      return { west: Math.min(a.lng, b.lng), east: Math.max(a.lng, b.lng), south: Math.min(a.lat, b.lat), north: Math.max(a.lat, b.lat) }
    }))
    const kept = new Map<RoadWay, boolean>()
    return this.filter(source, items => items.filter(way => {
      const known = kept.get(way)
      if (known !== undefined) return known
      const reach = way.minor ? RoadsSeen.MINOR_NEAR_M * Math.SQRT2 : TerrainReach.ROADS_SEEN_M + RoadsSeen.MARGIN_M
      const keep = this.visible(way.points, reach) || way.points.some((b, i) => {
        if (!i) return false
        const a = way.points[i - 1]
        return crossings.some(box => Math.min(a.lng, b.lng) <= box.east && Math.max(a.lng, b.lng) >= box.west &&
          Math.min(a.lat, b.lat) <= box.north && Math.max(a.lat, b.lat) >= box.south)
      })
      kept.set(way, keep)
      return keep
    }))
  }
}
