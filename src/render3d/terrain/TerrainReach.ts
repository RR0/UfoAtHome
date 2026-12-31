import type { ElevationGrid } from "./ElevationProvider.js"
import type { DecorObject } from "../../engine/model/Decor.js"
import { EarthCurve } from "../../engine/model/EarthCurve.js"
import type { BeamJson } from "../../modules/sky-events/beams/LaserBeam.js"
import { geoToLocalMeters } from "./GeoProjection.js"

/**
 * How much real ground a scene builds round its observer, and when it builds more: the rules SceneRenderer builds its patches by, apart so
 * that what works out the patches a recording plays through (see TerrainSnapshotTaker) follows the very same ones.
 */
export class TerrainReach {
  /** The ground disc's radius at eye level, metres. */
  static readonly GROUND_RADIUS_M = 900
  /** Mean Earth radius, for the one thing this scene needs it for: how far an observer can actually see the ground from a given height. */
  static readonly EARTH_RADIUS_M = 6_371_000
  /** How far the ground stays worth drawing through real air — a clear day's visibility. Beyond it everything is haze whatever the geometry
   * says, so there is nothing to gain by building more. */
  static readonly MAX_GROUND_VISIBILITY_M = 30_000
  /** How far an observer goes from the centre of a 900 m patch before another is built — see SceneRenderer.setTerrainOrigin. */
  static readonly REBUILD_DISTANCE_M = 150
  /** Past this radius a patch gets no roads, water or railways — see SceneRenderer.buildRoads. */
  static readonly ROADS_MAX_RADIUS_M = 5000
  /**
   * How far round the observer roads are asked and laid, m. A carriageway lies flat: from an eye 1.7 m above it, one 6 m wide is 6 × 1.7 / d² of
   * a radian high at d, a hundredth of a pixel of a 60° picture at 1.5 km, and still less than one on ground sloping 10° towards the witness.
   * Further off a road is the photograph's under the relief, which draws it anyway; laid, it was a town's worth of ribbons (1 412 ways, 230 000
   * triangles round a village of the Beauce) nobody can see.
   */
  static readonly ROADS_SEEN_M = 1500
  /**
   * Whether an observer `elevationM` over the ground under them (a height, not an altitude) is flying: they get no roads, water or railways, which
   * the photograph under the scene shows from up there (see SceneRenderer.buildRoads). Not a patch wider than ROADS_MAX_RADIUS_M, as it was: a
   * patch reaches the horizon, past 5 km two metres up, and a witness at a window or on a bank lost every road round them.
   */
  static flying(elevationM: number): boolean {
    return elevationM >= TerrainReach.AIRBORNE_FROM_M
  }

  /**
   * How far round the observer water and railways are asked and laid, for a patch of `patchRadiusM`: no further than they ever were, the patch of
   * someone on the ground (a cliff top's reaches thirty kilometres, a county's ponds).
   */
  static networkRadiusFor(patchRadiusM: number): number {
    return Math.min(patchRadiusM, TerrainReach.ROADS_MAX_RADIUS_M)
  }

  /** How far round the observer roads are asked and laid, for a patch of `patchRadiusM` (see ROADS_SEEN_M). */
  static roadsRadiusFor(patchRadiusM: number): number {
    return Math.min(patchRadiusM, TerrainReach.ROADS_SEEN_M)
  }

  /** A route that stays within this of its start is a still observer's (a stance, a turn of the head, a few steps). */
  private static readonly STILL_OBSERVER_M = 60
  private static readonly PATCH_WHOLE_SHARE = 700 / 900
  private static readonly MAX_DECOR_TERRAIN_M = 3000

  /**
   * How far the ground disc has to reach for a observer at `elevationM`: their real horizon distance
   * (sqrt(2Rh) — 4.5 km at eye height, 138 km at a DC-3's 1500 m), capped by what air lets anyone
   * see anyway, and never smaller than the 900 m this always used at ground level.
   *
   * A fixed 900-unit disc was fine for a observer standing on it and nothing else: from a few hundred
   * metres up its own rim curved away into view with a void beyond — the "fish-eye ground" of a
   * observer in an aircraft. Deliberately NOT an attempt to render Earth's curvature: the horizon
   * only starts visibly bending around 10-15 km up, and at the altitudes a sighting is reported from
   * the real correction is the 1.24deg horizon dip at 1500 m, well under what any observer could
   * judge, while the missing ground was impossible to miss.
   */
  static groundRadiusFor(elevationM: number): number {
    const horizonM = Math.sqrt(2 * TerrainReach.EARTH_RADIUS_M * Math.max(elevationM, 0))
    return Math.max(TerrainReach.GROUND_RADIUS_M, Math.min(horizonM, TerrainReach.MAX_GROUND_VISIBILITY_M))
  }

  /** From this height an observer is flying: what they look at is well below them, and their reach is all the air lets them see. */
  static readonly AIRBORNE_FROM_M = 300
  /** How many of their own heights the sharp ground reaches round someone flying: at 30 degrees below the horizon they look two heights away. */
  private static readonly SHARP_GROUND_HEIGHTS = 4
  /** The least of it: a little over ROADS_MAX_RADIUS_M, for no network to be asked for from an aircraft. */
  private static readonly SHARP_GROUND_MIN_M = 6000
  /** The most of it: past this a photograph is stretched too thin again, some 19 m a pixel here. What is looked at further off has its own (see lookPatchFor). */
  private static readonly SHARP_GROUND_MAX_M = 12000

  /**
   * How wide the patch of the place is built round an observer whose ground reaches `groundRadiusM`, at `elevationM`. Their whole reach for
   * someone on the ground. For someone flying, not: one photograph of a given size stretched over thirty kilometres each way gives 47 m a
   * pixel, a field of 250 m five pixels, a blur where a camera at 3 km sees a field pattern. Round them the patch is what they can read,
   * sharper as they are lower, and the far ring (see needsFarRing, which it then calls for) carries the ground out to their reach.
   */
  static patchRadiusFor(groundRadiusM: number, elevationM: number): number {
    if (elevationM < TerrainReach.AIRBORNE_FROM_M) return groundRadiusM
    const sharpM = Math.min(TerrainReach.SHARP_GROUND_MAX_M, Math.max(TerrainReach.SHARP_GROUND_MIN_M, elevationM * TerrainReach.SHARP_GROUND_HEIGHTS))
    return Math.min(groundRadiusM, sharpM)
  }

  /** How far the look patch reaches, as a share of how far away it is looked at: a telephoto's field and more. */
  private static readonly LOOK_PATCH_SHARE = 0.4
  /** Past this share of the patch's radius, what is looked at has left the patch's sharp part. */
  private static readonly LOOK_WITHIN_SHARE = 0.6
  /** Looking less steeply down than this, the eye reads no ground point: only the land going off to the horizon. */
  private static readonly LOOK_DOWN_FROM_DEG = 3

  /**
   * Whether someone flying looks at ground the patch round them cannot show sharply, and where: high up, a lens aimed down reads ground many
   * kilometres off, past even a patch of four heights; so that ground gets a sharp patch of its own, round the point looked at.
   * Undefined when the patch round the observer does.
   */
  static lookPatchFor(elevationM: number, pitchDeg: number, patchRadiusM: number): { distanceM: number, radiusM: number } | undefined {
    if (elevationM < TerrainReach.AIRBORNE_FROM_M || pitchDeg > -TerrainReach.LOOK_DOWN_FROM_DEG) return undefined
    const distanceM = elevationM / Math.tan(-pitchDeg * Math.PI / 180)
    if (distanceM <= patchRadiusM * TerrainReach.LOOK_WITHIN_SHARE || distanceM > TerrainReach.MAX_GROUND_VISIBILITY_M) return undefined
    return { distanceM, radiusM: Math.max(TerrainReach.SHARP_GROUND_MIN_M, distanceM * TerrainReach.LOOK_PATCH_SHARE) }
  }

  /** How far an observer goes from the centre of a patch of `radiusM` before another is built: 150 m matters for a 900 m patch and is meaningless for a 30 km one. */
  static rebuildDistanceFor(radiusM: number): number {
    return TerrainReach.REBUILD_DISTANCE_M * (radiusM / TerrainReach.GROUND_RADIUS_M)
  }

  /**
   * How wide the patch of real ground has to be for the scenery of a still observer to stand on it: the farthest of the objects that stand on the ground, and the
   * ground round it, out to where the patch begins to fade (see TerrainMeshBuilder), and at most 3 km. Nothing for an observer who goes somewhere (a drive's patches
   * follow it, and what is out of reach now is within reach later), for scenery that is all near, and for what flies.
   */
  static decorReachFor(decor: readonly DecorObject[], route: readonly { lat: number; lng: number }[] | undefined): number {
    if (route && route.length >= 2) {
      const first = route[0]
      for (const place of route) {
        const move = geoToLocalMeters(place.lat, place.lng, first.lat, first.lng)
        if (Math.hypot(move.x, move.z) > TerrainReach.STILL_OBSERVER_M) return 0
      }
    }
    let reach = 0
    for (const object of decor) {
      if (object.kind === "aircraft" || object.kind === "observer" || object.track) continue
      const half = Math.max(object.sizeM?.widthM ?? 0, object.sizeM?.lengthM ?? 0) / 2
      reach = Math.max(reach, Math.hypot(object.eastM, object.northM) + half)
    }
    // The patch is whole to 700 of its 900 and fades to nothing at the rim: what must stand on whole ground is inside the first.
    const needed = Math.ceil(reach / TerrainReach.PATCH_WHOLE_SHARE / 100) * 100
    return needed > TerrainReach.GROUND_RADIUS_M * TerrainReach.PATCH_WHOLE_SHARE ? Math.min(needed, TerrainReach.MAX_DECOR_TERRAIN_M) : 0
  }

  /**
   * How far the far ring of ground reaches (see SceneRenderer.buildFarRing): what the air lets anyone see. A ring is coarse whatever its size,
   * so it reaches all the way rather than as far as the reason it was built for.
   */
  static readonly FAR_RING_RADIUS_M = TerrainReach.MAX_GROUND_VISIBILITY_M
  /**
   * The farthest a far ring reaches, whatever the day: past 150 km a mountain three thousand metres high is under the horizon of anyone below
   * two thousand, and the air of the clearest day has taken nearly all its contrast.
   */
  static readonly MAX_FAR_RING_RADIUS_M = 150_000
  /** The spacing of a far ring's grid, at best: a summit a few kilometres across keeps its height (Mount Rainier is 15 km wide at its foot). */
  private static readonly FAR_RING_SPACING_M = 500
  /** The finest grid a far ring asks for, vertices a side: 257, past which a ring of 150 km would cost more than the scene round it. */
  private static readonly FAR_RING_MAX_GRID = 513
  /**
   * The Earth's radius as a line of sight near the ground bends round it: 7/6 of the real one, standard refraction. What the ground drops by
   * at a distance d from where it is built round, d² / 2R: 10 m at 12 km, 540 m at 90 km, where Mount Adams stood a third of a degree too high
   * on a flat ground.
   */
  static readonly SIGHT_EARTH_RADIUS_M = EarthCurve.SIGHT_RADIUS_M

  /**
   * How far the far ring reaches on a day of `visibilityKm`: as far as the air lets anyone see, when the recording says so and it is more than
   * the ring's usual 30 km (a day "clear as crystal", objects made out at fifty miles), up to MAX_FAR_RING_RADIUS_M. The usual 30 km when the
   * recording says nothing of its visibility: a farther ring is asked for, not assumed.
   */
  static farRingRadiusFor(visibilityKm: number | undefined): number {
    if (visibilityKm === undefined || !(visibilityKm * 1000 > TerrainReach.FAR_RING_RADIUS_M)) return TerrainReach.FAR_RING_RADIUS_M
    return Math.min(TerrainReach.MAX_FAR_RING_RADIUS_M, visibilityKm * 1000)
  }

  /** The grid a far ring of `radiusM` asks for, vertices a side (odd): one every 234 m for the usual ring, every half kilometre or so for a farther one. */
  static farRingGridFor(radiusM: number): number {
    if (radiusM <= TerrainReach.FAR_RING_RADIUS_M) return TerrainReach.USUAL_RING_GRID
    if (radiusM <= TerrainReach.RISING_RING_RADIUS_M) return TerrainReach.RISING_RING_GRID
    const half = Math.ceil(radiusM / TerrainReach.FAR_RING_SPACING_M)
    return Math.min(TerrainReach.FAR_RING_MAX_GRID, 2 * half + 1)
  }

  /** How far the ground at `distanceM` from where it is built round lies under the plane through that point, metres (see SIGHT_EARTH_RADIUS_M). */
  static curvatureDropM(distanceM: number): number {
    return distanceM * distanceM / (2 * TerrainReach.SIGHT_EARTH_RADIUS_M)
  }

  /** How far the horizon of a calm sea is from an eye `heightM` above it, metres. */
  static horizonDistanceM(heightM: number): number {
    return Math.sqrt(2 * TerrainReach.SIGHT_EARTH_RADIUS_M * Math.max(0, heightM))
  }
  /**
   * How far above the lowest ground of the patch of the place the eye has to be for the land beyond it to show: from a hill, a valley and the
   * plain past it are in view out to the horizon of that height (sqrt(2Rh): 16 km at 20 m), far past the patch, where the sky below the horizon
   * showed instead as a band of blue taken for a sea (the Seine valley from the terrace of Meudon, 100 m above it).
   */
  static readonly OVERLOOK_M = 20

  /**
   * The grid of the usual ring, vertices a side. The mountains round Valensole, 25 to 30 km off, stand 0.025° (rms) from where the relief puts
   * them, half a pixel; with a posting every kilometre their crest was off by an eighth of a degree, and by half of one at its worst.
   */
  private static readonly USUAL_RING_GRID = 257
  /**
   * How far the ring goes where land rises round the witness, on a day that says nothing of its air: a ring fades over its last two ninths, and the
   * usual one was already going from 23 km, which took more than half the height off mountains 26 to 31 km away. This one is whole out to 30 km.
   */
  static readonly RISING_RING_RADIUS_M = Math.round(TerrainReach.FAR_RING_RADIUS_M / TerrainReach.PATCH_WHOLE_SHARE)
  /** Its grid, vertices a side: as fine as the usual ring's. */
  private static readonly RISING_RING_GRID = 331
  /** How far the ring reaches round a witness land rises about, on a day of `visibilityKm` (see farRingRadiusFor). */
  static risingRingRadiusFor(visibilityKm: number | undefined): number {
    return Math.max(TerrainReach.RISING_RING_RADIUS_M, TerrainReach.farRingRadiusFor(visibilityKm))
  }
  /** How high the land past the patch has to stand over the witness's level for it to be worth drawing: half the Moon's width. */
  static readonly SKYLINE_MIN_DEG = 0.25

  /**
   * How high the land of `grid` farther than `beyondM` stands over the level of an eye at (lat, lng), `eyeM` above the sea, degrees: the highest
   * of its postings, the Earth's curve taken off. Negative where it all lies below. Whoever stands on a plain among mountains sees them, however
   * little they overlook.
   */
  static skylineDeg(grid: ElevationGrid, lat: number, lng: number, eyeM: number, beyondM: number): number {
    const { bounds, heights, width, height } = grid
    let highest = -90
    for (let row = 0; row < height; row++) {
      const south = bounds.north + (bounds.south - bounds.north) * row / (height - 1)
      for (let col = 0; col < width; col++) {
        const elevation = heights[row * width + col]
        const { x, z } = geoToLocalMeters(south, bounds.west + (bounds.east - bounds.west) * col / (width - 1), lat, lng)
        const distanceM = Math.hypot(x, z)
        if (distanceM < beyondM || !(elevation > -1000)) continue
        const deg = Math.atan2(elevation - eyeM - TerrainReach.curvatureDropM(distanceM), distanceM) * 180 / Math.PI
        if (deg > highest) highest = deg
      }
    }
    return highest
  }

  /**
   * Whether a patch of the place `nearRadiusM` wide needs a far ring round it: the eye overlooks land lower than itself by OVERLOOK_M, so that
   * the ground it sees goes on far past the patch, a beam of light the recording claims or its scenery goes past it (`reachM`, see beamReachFor and
   * farDecorReachFor), or the day is clear
   * enough for the ring to reach past its usual 30 km (`farRadiusM`, see farRingRadiusFor). Land that rises past the patch needs one as much:
   * that takes the far relief to know (see skylineDeg).
   */
  static needsFarRing(nearRadiusM: number, eyeAboveLowestM: number, reachM: number, farRadiusM = TerrainReach.FAR_RING_RADIUS_M): boolean {
    if (nearRadiusM >= farRadiusM) return false
    // A day clear enough to see past the usual ring shows the mountains far off, from a valley as from the air.
    return eyeAboveLowestM >= TerrainReach.OVERLOOK_M || reachM > nearRadiusM || farRadiusM > TerrainReach.FAR_RING_RADIUS_M
  }

  /** Up to this many times the patch's radius, scenery past it stands on the height of its edge: a wood that goes on a little past it needs no far ground. */
  private static readonly DECOR_PAST_PATCH = 2

  /**
   * How far the farthest scenery that stands on the ground is from the witness's way, metres, where that is well past a patch of `nearRadiusM` and
   * so calls for the far ring (see needsFarRing); 0 otherwise. `reference` is the place the offsets of the decor are from, `route` where the
   * witness goes: what a drive leaves behind had a patch of its own as it went by, and calls for nothing. A lighthouse 8.5 km off, with no ground
   * of its own, stood on the height of the patch's edge, ten metres too high, its foot over the horizon.
   */
  static farDecorReachFor(decor: readonly DecorObject[], reference: { lat: number; lng: number }, route: readonly { lat: number; lng: number }[] | undefined, nearRadiusM: number): number {
    const farM = nearRadiusM * TerrainReach.DECOR_PAST_PATCH
    let way: { x: number, z: number }[] | undefined
    let reach = 0
    for (const object of decor) {
      if (object.kind === "aircraft" || object.kind === "observer" || object.track) continue
      // Most scenery is near the first place: the way is only walked for what is not.
      if (Math.hypot(object.eastM, object.northM) <= farM) continue
      way ??= [{ x: 0, z: 0 }, ...(route ?? []).map(place => geoToLocalMeters(place.lat, place.lng, reference.lat, reference.lng))]
      let distanceM = Infinity
      for (const place of way) distanceM = Math.min(distanceM, Math.hypot(object.eastM - place.x, object.northM + place.z))
      if (distanceM > farM) reach = Math.max(reach, distanceM)
    }
    return reach
  }

  /** How far from `centre` the beams of light a recording claims go (see BeamJson): the farthest point of their paths, metres, wherever they move. */
  static beamReachFor(beams: readonly BeamJson[], centre: { lat: number; lng: number }): number {
    let reach = 0
    for (const beam of beams) {
      for (const point of [...beam.path, ...(beam.moves ?? []).flatMap(key => key.path)]) {
        const offset = geoToLocalMeters(point.lat, point.lng, centre.lat, centre.lng)
        reach = Math.max(reach, Math.hypot(offset.x, offset.z))
      }
    }
    return reach
  }
}
