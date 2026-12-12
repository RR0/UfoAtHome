import type { DecorObject } from "./Decor.js"
import type { StatedRoad } from "./Road.js"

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
}
