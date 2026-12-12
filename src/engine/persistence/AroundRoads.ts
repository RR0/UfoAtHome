import type { SightingRecordingJson } from "./sightingJson.js"

/**
 * The roads a recording said were heard around the observer (`around.roads`, a distance and a traffic each), read as roads of the decor that
 * emit their traffic (see DecorObject.emits), and written back so: the noise of a place comes from where its sources are (see DecorNoise).
 *
 * Done on the file as it is read, before its provenance is taken off (see Provenance.strip): a figure said with its basis and its reason keeps
 * both on the field it moves to. A distance is all such a road said of where it is, so its direction is supposed, and said to be: a straight
 * road running east and west, that far north of where the observer set off, long enough that it is heard as the endless road it was taken to be.
 */
export class AroundRoads {
  /** How long a road heard at a distance is drawn, m. */
  static readonly LENGTH_M = 2000
  /** The id of the road read from the `index`th road said around. */
  static idOf(index: number): string {
    return `around-road-${index + 1}`
  }

  /** The recording, its roads around moved into its decor; the same object when it says none. */
  static intoDecor(json: SightingRecordingJson): SightingRecordingJson {
    const around = json.around as { roads?: unknown[] } | undefined
    const roads = around?.roads
    if (!Array.isArray(roads) || roads.length === 0) return json
    const { roads: _roads, ...rest } = around!
    const decor = [...(json.decor ?? []) as unknown[], ...roads.map((road, index) => AroundRoads.decorOf(road as Record<string, unknown>, index))]
    const moved: Record<string, unknown> = { ...json, decor }
    if (Object.keys(rest).length > 0) moved.around = rest
    else delete moved.around
    return moved as unknown as SightingRecordingJson
  }

  /** A value said with what `as` was said with, when `as` was said with anything. */
  private static likewise(as: unknown, value: number): unknown {
    if (!as || typeof as !== "object" || !("value" in as)) return value
    const { value: _value, ...said } = as as Record<string, unknown>
    return { value, ...said }
  }

  private static decorOf(road: Record<string, unknown>, index: number): Record<string, unknown> {
    const traffic: Record<string, unknown> = { vehiclesPerMinute: road.vehiclesPerMinute }
    if (road.trucksPerMinute !== undefined) traffic.trucksPerMinute = road.trucksPerMinute
    if (road.speedKmh !== undefined) traffic.speedKmh = road.speedKmh
    return {
      id: AroundRoads.idOf(index),
      kind: "road",
      // The distance said, with what was said of it: the place it gives (see the class), east and north alike, rests on it.
      eastM: AroundRoads.likewise(road.distanceM, 0),
      northM: road.distanceM,
      // Which way it ran is not what was said of it.
      headingDeg: { value: 90, basis: "assumed" },
      sizeM: { lengthM: AroundRoads.LENGTH_M },
      emits: { sound: { traffic } }
    }
  }
}
