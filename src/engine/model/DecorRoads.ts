import type { DecorObject } from "./Decor.js"
import type { StatedRoad } from "./Road.js"
import type { RoadWay } from "../../render3d/terrain/RoadProvider.js"
import { SaidPositions } from "./SaidPosition.js"

/** A point of a road's centre line, in metres from the observer's place at t=0. */
export interface RoadPoint {
  eastM: number
  northM: number
}

/**
 * Roads as decor objects of the kind "road" (see DecorKind): what an account's own plan draws and what a survey reports, one model.
 *
 * The older form of a stated road, a `roads` list beside the decor (see StatedRoad), is read into the decor here and never written again; the
 * renderer still draws a road from a StatedRoad, which `stated` gives it for the roads of the decor.
 */
export class DecorRoads {
  /** How long a road is when nothing says, m: a stretch that runs past the witness either way. */
  static readonly DEFAULT_LENGTH_M = 200
  /** How wide its carriageway is when nothing says, m: a two-lane road. */
  static readonly DEFAULT_WIDTH_M = 6

  /** Whether an object is a road. */
  static isRoad(object: DecorObject): boolean {
    return object.kind === "road"
  }

  /**
   * A road's centre line: its own path when it bends, else the straight stretch its place, heading and length say, centred on its place. A path
   * of fewer than two points is no line, and falls back the same way.
   */
  static pathOf(road: DecorObject): RoadPoint[] {
    if (road.path && road.path.length >= 2) return road.path
    const half = (road.sizeM?.lengthM ?? DecorRoads.DEFAULT_LENGTH_M) / 2
    const heading = ((road.headingDeg ?? 90) * Math.PI) / 180
    const east = Math.sin(heading) * half
    const north = Math.cos(heading) * half
    return [{ eastM: road.eastM - east, northM: road.northM - north }, { eastM: road.eastM + east, northM: road.northM + north }]
  }

  /** The roads of the older `roads` list as decor objects: placed at the first point of their path, which they keep. */
  static fromStated(roads: readonly StatedRoad[] | undefined): DecorObject[] {
    return (roads ?? []).map(road => ({
      id: road.id,
      kind: "road" as const,
      ...(road.title !== undefined ? { title: road.title } : {}),
      eastM: road.path[0]?.eastM ?? 0,
      northM: road.path[0]?.northM ?? 0,
      path: road.path.map(point => ({ eastM: point.eastM, northM: point.northM })),
      surface: road.surface,
      sizeM: { widthM: road.widthM },
      ...(road.source !== undefined ? { source: road.source } : {})
    }))
  }

  /** The roads of a decor as the renderer draws a stated road (see RoadSystem.setStated). */
  static stated(decor: readonly DecorObject[]): StatedRoad[] {
    return decor.filter(DecorRoads.isRoad).map(road => ({
      id: road.id,
      ...(road.title !== undefined ? { title: road.title } : {}),
      surface: road.surface ?? "paved",
      widthM: road.sizeM?.widthM ?? DecorRoads.DEFAULT_WIDTH_M,
      path: DecorRoads.pathOf(road),
      ...(road.source !== undefined ? { source: road.source } : {})
    }))
  }

  /**
   * The line of a road that bends, carried with its place: the author moves and turns a road by its place and heading (see DecorBase), and every
   * point of its path goes with them, turned about the place by as much as the heading turned.
   */
  static carried(path: readonly RoadPoint[], from: Pick<DecorObject, "eastM" | "northM" | "headingDeg">, to: Pick<DecorObject, "eastM" | "northM" | "headingDeg">): RoadPoint[] {
    const turn = (((to.headingDeg ?? 0) - (from.headingDeg ?? 0)) * Math.PI) / 180
    const cos = Math.cos(turn)
    const sin = Math.sin(turn)
    return path.map(point => {
      const east = point.eastM - from.eastM
      const north = point.northM - from.northM
      // Clockwise seen from above, as a heading turns.
      return { eastM: to.eastM + east * cos + north * sin, northM: to.northM - east * sin + north * cos }
    })
  }

  /** The ids of the surveyed ways the decor's roads were adopted from (see DecorObject.wayId): what the survey's network no longer draws. */
  static adopted(decor: readonly DecorObject[]): Set<string> {
    return new Set(decor.flatMap(object => DecorRoads.isRoad(object) && object.wayId !== undefined ? [object.wayId] : []))
  }

  /**
   * A surveyed way as what a road of the decor says of it (see DecorObject.wayId): its line in metres from `origin` (where the recording sets off),
   * its surface and width, its name; and the survey it is of, said as its credit says it. Its place is the first point of its line, as a stated
   * road's is (see fromStated).
   */
  static fromSurveyed(way: RoadWay, origin: { lat: number, lng: number }, attribution?: string): Partial<DecorObject> {
    const path = way.points.map(point => SaidPositions.toLocal(point, origin)).map(point => ({ eastM: DecorRoads.metres(point.eastM), northM: DecorRoads.metres(point.northM) }))
    return {
      wayId: way.id,
      eastM: path[0]?.eastM ?? 0,
      northM: path[0]?.northM ?? 0,
      path,
      surface: way.surface,
      sizeM: { widthM: way.widthM },
      ...(way.name ? { title: way.name } : {}),
      ...(attribution ? { source: attribution } : {})
    }
  }

  /** How far a point is from a line, m: from the nearest of its stretches. */
  static distance(path: readonly RoadPoint[], point: RoadPoint): number {
    let nearest = Infinity
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]
      const b = path[i]
      const dx = b.eastM - a.eastM
      const dy = b.northM - a.northM
      const length2 = dx * dx + dy * dy
      const along = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((point.eastM - a.eastM) * dx + (point.northM - a.northM) * dy) / length2))
      nearest = Math.min(nearest, Math.hypot(a.eastM + along * dx - point.eastM, a.northM + along * dy - point.northM))
    }
    return path.length === 1 ? Math.hypot(path[0].eastM - point.eastM, path[0].northM - point.northM) : nearest
  }

  /** To the decimetre, as a file keeps a place. */
  private static metres(value: number): number {
    return Math.round(value * 10) / 10
  }
}
