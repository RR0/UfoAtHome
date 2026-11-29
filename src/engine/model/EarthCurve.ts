import type { Ground } from "../interpretation/BodyPlacement.js"

/**
 * The Earth's curve as a line of sight near the ground bends round it: what a far thing sinks by under the plane through the observer.
 *
 * The radius is 7/6 of the real one, standard refraction. What the ground drops by at a distance d from where it is built round, d² / 2R:
 * 10 m at 12 km, 51 m at 27 km, 540 m at 90 km. The renderer lowers its far relief and its bodies by it (see TerrainReach); whatever judges
 * where a body is seen from has to as well, or a body 27 km off, drawn where the video shows it, is found 0.1° above it (DOW-UAP-PR135).
 */
export class EarthCurve {
  static readonly SIGHT_RADIUS_M = 6_371_000 * 7 / 6

  /** How far under the plane through the origin the ground is at `distanceM` from it, metres. */
  static dropM(distanceM: number): number {
    return distanceM * distanceM / (2 * EarthCurve.SIGHT_RADIUS_M)
  }

  /**
   * The ground a reading's bodies are placed on without the relief: at the observer's own height, curving away with the Earth round where the
   * observer stood at the start, as the renderer's far ground does round its patch. A body tens of metres off moves by centimetres with it;
   * one tens of kilometres off, by tens of metres.
   */
  static readonly GROUND: Ground = {
    heightAt: () => 0,
    dropAt: (eastM, northM) => EarthCurve.dropM(Math.hypot(eastM, northM))
  }
}
