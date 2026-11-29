/**
 * Writes the DOW-UAP-PR135 case (public/demo-data/case-pr135.json and the files it names): the infrared video of a military aircraft's sensor
 * turret over the northern Persian Gulf on 29 July 2025, 23:22 local time, to 0:48, while the turret holds Qaruh Island and six points cross
 * it, then slews down to them and follows the group; the account the video itself gives of them, measured by UfoAtHome's own video analysis; and two readings of it, the
 * crew's six spheres taken literally (at the sea, at the speed a targeting system gives them) and Haqq-Misra et al.'s six birds.
 *
 * Sources: the video (DVIDS 1023397, public domain) and its mission report DOW-UAP-D108 (PURSUE release 6, 18 September 2026); J. Haqq-Misra,
 * R. Kopparapu, R. Cloete, O. Eldadi, M. Shermer, A. Loeb, "Six objects reported at 480 mph in a declassified military infrared video show
 * brightness flicker at bird wingbeat rates", arXiv:2610.08692 (v5), for the island, the viewing geometry (0.32 m a pixel at the island, 12.1°
 * under the horizontal toward 325°, a 0.85° field, the island 28 km away, the aircraft 5.8 km up) and the six wingbeats.
 *
 * What is STATED: the video; the report's six "small spherical objects grouped together", "48OMPH" south-east at FL220, all estimated, the
 * aircraft north-west at 120 knots indicated, the contact at 2022:32Z, the clear weather. What is DERIVED by the article from the pixels and a
 * map, and taken from it: the geometry above. What is MEASURED here: the six objects' directions, by the video analysis of the crossing
 * (scripts/data/cases/pr135/pr135-crossing-analysis.json, exported from rr0-video-analysis with the held scene taken away), then the slew,
 * the north pointer and the six followed (pr135-tracking-analysis.json, written by measure_pr135.ts with the same analysis). What is ASSUMED:
 * that the aircraft flew straight at its true airspeed toward the line of sight (no wind), that the video's first frame is 2022:26Z (so that
 * the crossing brackets the contact's 2022:32Z), and where the turret pointed between the instants the island fixes it.
 *
 * While it follows the group (0:11.5 to 0:48), how far down the turret looks is ASSUMED: the display's line-of-sight elevation is redacted,
 * and over open water the sea's texture, under the sensor's own fixed pattern, gives no fixed point to measure the turret's turn by (tried:
 * no shift of the sea between frames stands out). It is held where the slew had brought it when the island left the frame; the six's
 * directions then are written as assumed, and only their sizes are set against the readings.
 *
 * Run with: node --import tsx scripts/data/cases/pr135/build_pr135.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { SceneReference } from "../../../../src/engine/model/Reference.js"
import { PictureRegistration } from "../../../../src/engine/reference/PictureRegistration.js"
import { Kinematics } from "../../../../src/engine/video/Kinematics.js"
import type { PointTrack } from "../../../../src/engine/video/PointTracks.js"
import type { TrackMeasure } from "../../../../src/engine/video/TrackMeasures.js"
import { TrackShapes } from "../../../../src/engine/video/TrackShapes.js"
import { geoToLocalMeters, localMetersToGeo } from "../../../../src/render3d/terrain/GeoProjection.js"

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, "..", "..", "..", "..")
const demoData = path.join(root, "public", "demo-data")

type Text = { en: string, fr: string }
interface ValueSourceJson { document: Text, url: string }
const said = (value: unknown, basis: string, en: string, fr: string, source?: ValueSourceJson) => ({ value, basis, rationale: { en, fr }, ...(source ? { source } : {}) })
const r1 = (v: number) => Math.round(v * 10) / 10
const r2 = (v: number) => Math.round(v * 100) / 100
const r5 = (v: number) => Math.round(v * 1e5) / 1e5
const DEG = Math.PI / 180

const DVIDS_URL = "https://www.dvidshub.net/video/1023397"
const REPORT_URL = "https://www.war.gov/medialink/ufo/sept-18/release-06/assets/DOW-UAP-D108_Mission-Report-Middle-East-2025.pdf"
const PAPER_URL = "https://arxiv.org/abs/2610.08692"
const PAPER: ValueSourceJson = {
  document: { en: "Haqq-Misra et al., \"Six objects reported at 480 mph in a declassified military infrared video show brightness flicker at bird wingbeat rates\" (2026), arXiv:2610.08692", fr: "Haqq-Misra et al., « Six objects reported at 480 mph in a declassified military infrared video show brightness flicker at bird wingbeat rates » (2026), arXiv:2610.08692" },
  url: PAPER_URL
}
const REPORT: ValueSourceJson = { document: { en: "Mission report DOW-UAP-D108 (65th Special Operations Squadron, 2025)", fr: "Compte rendu de mission DOW-UAP-D108 (65th Special Operations Squadron, 2025)" }, url: REPORT_URL }
const SOURCES = [
  { title: "DOW-UAP-PR135, Unresolved UAP Report, Middle East, 2025", authors: ["All-domain Anomaly Resolution Office"], url: DVIDS_URL, publication: { publisher: "DVIDS", time: "2026-09-18" } },
  { title: "DOW-UAP-D108, Mission Report, Middle East, 2025", authors: ["65th Special Operations Squadron"], url: REPORT_URL, publication: { publisher: "U.S. Department of War (PURSUE release 6)", time: "2026-09-18" } },
  { title: "Six objects reported at 480 mph in a declassified military infrared video show brightness flicker at bird wingbeat rates", authors: ["Jacob Haqq-Misra", "Ravi Kopparapu", "Richard Cloete", "Omer Eldadi", "Michael Shermer", "Abraham Loeb"], url: PAPER_URL, publication: { publisher: "arXiv", time: "2026-11-20" } }
]

// ---- Where, when, from how high ----

const osm = JSON.parse(readFileSync(path.join(here, "qaruh-osm.json"), "utf8")) as { ways: { id: number, tags: Record<string, string>, points: [number, number][] }[] }
const towerWay = osm.ways.find(way => way.tags.man_made === "tower")!
const centroid = (points: [number, number][]) => {
  const ring = points.slice(0, -1)
  return { lat: ring.reduce((a, p) => a + p[0], 0) / ring.length, lng: ring.reduce((a, p) => a + p[1], 0) / ring.length }
}
/** The base of the lattice tower, the middle of its mapped footprint: what the turret holds. */
const TOWER = centroid(towerWay.points)
/** The aircraft's height above the sea (Haqq-Misra et al. 2026, from the crossing's curvature and the island's growth: 5.4 to 6.3 km). */
const HEIGHT_M = 5800
/** Its true airspeed for 120 knots indicated at that height (standard atmosphere), m/s. */
const SPEED_MS = Kinematics.trueAirspeed(120 * Kinematics.KNOT_MS, HEIGHT_M)
/** The direction it flew, toward the line of sight it held (ASSUMED, no wind: the report says north-west, the north pointer turns 2.7° in 36 s). */
const TRACK_DEG = 325
/** Its range to the island at 3 s (the middle of the frames the article averaged), metres, and so its distance along the ground. */
const RANGE_AT_3S_M = 28000
const GROUND_AT_3S_M = Math.sqrt(RANGE_AT_3S_M ** 2 - HEIGHT_M ** 2)
/** The island phase, as it was first built: the turret holds the island until 0:10.4, when it slews down to the group. */
const ISLAND_MS = 10000
/** The end of what is followed: at 0:48 the display flashes white and changes mode, and the objects are not seen again. */
const DURATION_MS = 48000

/** Where the aircraft is at `t` ms, east and north of the tower's base, metres. */
function aircraftFromTower(t: number): { east: number, north: number } {
  const along = -GROUND_AT_3S_M + SPEED_MS * (t / 1000 - 3)
  return { east: along * Math.sin(TRACK_DEG * DEG), north: along * Math.cos(TRACK_DEG * DEG) }
}
const start = aircraftFromTower(0)
const towerToGeo = (east: number, north: number) => localMetersToGeo(east, -north, TOWER.lat, TOWER.lng)
/** The recording's place: the aircraft at the first frame. */
const PLACE = towerToGeo(start.east, start.north)
/** East and north of the place, metres, of a point of the map. */
const local = (lat: number, lng: number) => {
  const m = geoToLocalMeters(lat, lng, PLACE.lat, PLACE.lng)
  return { east: m.x, north: -m.z }
}
const aircraftAt = (t: number) => {
  const a = aircraftFromTower(t)
  return { east: a.east - start.east, north: a.north - start.north }
}

/** Where the tower's base is in the picture (pixels, from the frame at 8 s): the boresight is that far right of it and below it. */
const TOWER_PX = { x: 505, y: 345 }
const WIDTH = 1280
const HEIGHT = 720
const FIELD_ACROSS_DEG = 0.85
const DEG_PER_PX = FIELD_ACROSS_DEG / WIDTH
const FOV_VERTICAL_DEG = r5(FIELD_ACROSS_DEG * HEIGHT / WIDTH)

/** Where the turret points at `t` while it holds the island: at the tower's base from the aircraft, then the boresight's offset from it on the picture. */
function islandAimAt(t: number): { headingDeg: number, pitchDeg: number } {
  const a = aircraftAt(t)
  const tower = local(TOWER.lat, TOWER.lng)
  const east = tower.east - a.east
  const north = tower.north - a.north
  const ground = Math.hypot(east, north)
  // The sea curves away under a line of sight 28 km long (see TerrainReach.SIGHT_EARTH_RADIUS_M): the tower's base is that much lower.
  const drop = ground * ground / (2 * 6_371_000 * 7 / 6)
  const azimuth = (Math.atan2(east, north) / DEG + 360) % 360
  const depression = Math.atan2(HEIGHT_M + drop, ground) / DEG
  return {
    headingDeg: r5(azimuth + (WIDTH / 2 - TOWER_PX.x) * DEG_PER_PX / Math.cos(depression * DEG)),
    pitchDeg: r5(-depression - (HEIGHT / 2 - TOWER_PX.y) * DEG_PER_PX)
  }
}

/**
 * What measure_pr135.ts measured of the tracking phase: the tower's base through the slew from the island, the north pointer, and the six
 * objects followed from 0:12 to 0:48.
 */
const tracking = JSON.parse(readFileSync(path.join(here, "pr135-tracking-analysis.json"), "utf8")) as {
  slew: [number, number, number, number][]
  pointer: [number, number, number][]
  objects: { label: string, frames: number, cleanShare: number, rate: TrackMeasure["rate"], sizePx?: number, beatHz?: number, track: [number, number, number][] }[]
}
/** A series of [seconds, …values] read at `seconds`, linearly between its samples, held beyond them. */
function seriesAt(series: readonly (readonly number[])[], seconds: number, column: number): number {
  if (seconds <= series[0][0]) return series[0][column]
  for (let i = 1; i < series.length; i++) {
    const [t1] = series[i]
    if (seconds <= t1) {
      const [t0] = series[i - 1]
      const f = (seconds - t0) / (t1 - t0)
      return series[i - 1][column] + f * (series[i][column] - series[i - 1][column])
    }
  }
  return series[series.length - 1][column]
}
/** The slew's samples while the tower's base was still in the frame (its last ones, once it reached the frame's top, are left out). */
const SLEW = tracking.slew.slice(0, Math.max(1, tracking.slew.findIndex(([, , dy]) => TOWER_PX.y + dy <= 40)))
/** When the island left the frame, seconds: what the slew is measured to. */
const SLEW_END_S = SLEW[SLEW.length - 1][0]
/** The slew from the island measured while it could be seen: the turret turned down by as many pixels as the island rose. */
function slewAimAt(seconds: number): { headingDeg: number, pitchDeg: number } {
  const t = seconds * 1000
  const island = islandAimAt(t)
  const dx = seriesAt(SLEW, seconds, 1)
  const dy = seriesAt(SLEW, seconds, 2)
  return {
    headingDeg: r5(island.headingDeg - dx * DEG_PER_PX / Math.cos(-island.pitchDeg * DEG)),
    pitchDeg: r5(island.pitchDeg + dy * DEG_PER_PX)
  }
}
const SLEW_END_AIM = slewAimAt(SLEW_END_S)
/** The north pointer's angle when the island left: the turret's azimuth turns from there as the pointer turns the other way. */
const POINTER_AT_SLEW_END = seriesAt(tracking.pointer, SLEW_END_S, 1)

/**
 * Where the turret points at `t`. Holding the island (to 0:10), at the tower's base; through the slew down to the group, by as much as the
 * island rose in the frame, while it could be seen (to 0:11.5, 0.21° down); then, following the group, its azimuth as the display's north
 * pointer turns (2.9° to 0:48) and its depression held where the slew had brought it when the island left (ASSUMED: how far down it looks
 * is redacted on the display, and the sea gives no fixed point to measure it by).
 */
function aimAt(t: number): { headingDeg: number, pitchDeg: number } {
  const seconds = t / 1000
  if (seconds <= SLEW[0][0]) return islandAimAt(t)
  if (seconds <= SLEW_END_S) return slewAimAt(seconds)
  const turned = seriesAt(tracking.pointer, seconds, 1) - POINTER_AT_SLEW_END
  return { headingDeg: r5((SLEW_END_AIM.headingDeg - turned + 360) % 360), pitchDeg: SLEW_END_AIM.pitchDeg }
}

// ---- The video, and the account it gives ----

/** The turret's pose sampled: the island phase as before, every tenth of a second through the slew, every half second while it follows. */
const keys = [
  0, 3000, 6000, 8000, ISLAND_MS,
  ...SLEW.filter((_, i) => i % 3 === 0).map(([seconds]) => Math.round(seconds * 1000)).filter(t => t > ISLAND_MS),
  Math.round(SLEW_END_S * 1000),
  ...Array.from({ length: Math.floor((DURATION_MS - 12000) / 500) + 1 }, (_, i) => 12000 + i * 500)
].filter((t, i, all) => all.indexOf(t) === i).sort((a, b) => a - b)
const REFERENCE: SceneReference = {
  id: "pr135-video",
  kind: "video",
  // A copy of DVIDS's file beside the recordings (public domain, the same bytes as DVIDS's own copy, d34w7g4gy10iej.cloudfront.net/video/2609/DOD_111985782/DOD_111985782.mp4): a case played from its snapshots asks no other
  // server for anything, and DVIDS's address may not last.
  src: "pr135/DOW-UAP-PR135.mp4",
  title: { en: "DOW-UAP-PR135 (the turret's infrared video, black hot)", fr: "DOW-UAP-PR135 (la vidéo infrarouge de la tourelle, noir chaud)" },
  credit: "U.S. Department of War / AARO, via DVIDS (public domain)",
  creditUrl: DVIDS_URL,
  t: 0,
  // No `from`: the picture was taken from the turret wherever it was, not from one spot the eye could leave (see SceneReference.from), and
  // stated, it faded the video out as the aircraft flew on.
  opacity: 0.5,
  video: { fromS: 0, toS: DURATION_MS / 1000 },
  registration: { ...aimAt(0), fovDeg: FOV_VERTICAL_DEG },
  registrationTrack: keys.map(t => ({ t, ...aimAt(t) }))
}

const analysis = JSON.parse(readFileSync(path.join(here, "pr135-crossing-analysis.json"), "utf8")) as {
  objects: { label: string, frames: number, cleanShare: number, rate: TrackMeasure["rate"], sizePx?: number, track: [number, number, number][] }[]
}
const tracks: PointTrack[] = analysis.objects.map(o => ({
  label: o.label,
  seen: o.track.length,
  samples: o.track.map(([t, x, y], index) => ({ index, t, x, y, point: { x, y, peak: 255, area: 0, background: 0, flux: 0 } }))
}))
const measures: TrackMeasure[] = analysis.objects.map(o => ({ label: o.label, frames: o.frames, cleanShare: o.cleanShare, rate: o.rate, ...(o.sizePx !== undefined ? { sizePx: o.sizePx } : {}) }))
const shapes = TrackShapes.of(tracks, measures, REFERENCE, WIDTH, HEIGHT)
const followedTracks: PointTrack[] = tracking.objects.map(o => ({
  label: o.label,
  seen: o.track.length,
  samples: o.track.map(([t, x, y], index) => ({ index, t, x, y, point: { x, y, peak: 255, area: 0, background: 0, flux: 0 } }))
}))
const followedMeasures: TrackMeasure[] = tracking.objects.map(o => ({ label: o.label, frames: o.frames, cleanShare: o.cleanShare, rate: o.rate, ...(o.sizePx !== undefined ? { sizePx: o.sizePx } : {}) }))
/** The six followed from 0:12 to 0:48, a key every half second: their directions rest on an assumed depression, their sizes do not. */
const followed = TrackShapes.of(followedTracks, followedMeasures, REFERENCE, WIDTH, HEIGHT, 500)
/** The video, as the source of what is measured on it. */
const VIDEO: ValueSourceJson = { document: { en: "DOW-UAP-PR135 (DVIDS 1023397), measured with UfoAtHome's video analysis", fr: "DOW-UAP-PR135 (DVIDS 1023397), mesuré par l'analyse vidéo d'UfoAtHome" }, url: DVIDS_URL }
const MEASURED_AIM = {
  en: "where the object's spot is in the frame, followed from frame to frame by the video analysis (the held scene taken away), turned into a direction by the turret's pointing at that instant: the tower's base held at its measured pixel, the field 0.85° across",
  fr: "où est la tache de l'objet dans l'image, suivie d'image en image par l'analyse vidéo (la scène tenue retirée), changée en direction par le pointage de la tourelle à cet instant : la base de la tour tenue à son pixel mesuré, le champ de 0,85° de large"
}
const MEASURED_SIZE = {
  en: "the angle the spot's standing-out pixels span (the diameter of as many pixels, median over the frames it was seen alone in): an upper bound, a point being at least as wide as the sensor's blur",
  fr: "l'angle que couvrent les pixels de la tache qui ressortent (le diamètre d'autant de pixels, médiane sur les images où elle était seule) : une borne supérieure, un point étant au moins aussi large que le flou du capteur"
}
const FOLLOWED_AIM = {
  en: "where the object's spot is in the frame, followed by the video analysis (the held scene taken away), turned into a direction by the turret's pointing at that instant, which is not known: its azimuth follows the display's north pointer, but how far down it looks is redacted on the display, and the sea gives no fixed point to measure it by once the island has left the frame; held at what the slew down to the group had reached when the island left (0.21° under the island's line of sight at 0:11.5, ASSUMED: a least, the turret still turning then)",
  fr: "où est la tache de l'objet dans l'image, suivie par l'analyse vidéo (la scène tenue retirée), changée en direction par le pointage de la tourelle à cet instant, qui n'est pas connu : son azimut suit l'indicateur du nord de l'affichage, mais jusqu'où elle regarde vers le bas est caviardé sur l'affichage, et la mer ne donne aucun point fixe pour le mesurer une fois l'île sortie de l'image ; tenu là où le pivot vers le groupe était arrivé quand l'île est sortie (0,21° sous la visée de l'île à 0:11,5, SUPPOSÉ : un minimum, la tourelle tournant encore)"
}
const followedId = (label: string) => `followed-${label.toLowerCase()}`
const COLOURS = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#008300"]
const sourceId = (label: string) => `object-${label.toLowerCase()}`

function timeline() {
  const byT = new Map<number, { sourceId: string, shape: Record<string, unknown> }[]>()
  shapes.forEach((shape, k) => shape.keys.forEach((key, i) => {
    const list = byT.get(key.t) ?? []
    list.push({
      sourceId: sourceId(shape.label),
      shape: i === 0
        ? {
          kind: "oval", title: { en: `Object ${shape.label}, measured on the video`, fr: `Objet ${shape.label}, relevé sur la vidéo` }, color: COLOURS[k], transparency: 0, brightness: 0, blur: 0, haloScale: 0, angle: 0,
          angular: said(key.angular, "measured", MEASURED_SIZE.en, MEASURED_SIZE.fr, VIDEO),
          aim: said(key.aim, "measured", MEASURED_AIM.en, MEASURED_AIM.fr, VIDEO)
        }
        : { angular: key.angular, aim: key.aim }
    })
    byT.set(key.t, list)
  }))
  followed.forEach((shape, k) => shape.keys.forEach((key, i) => {
    const list = byT.get(key.t) ?? []
    list.push({
      sourceId: followedId(shape.label),
      shape: i === 0
        ? {
          kind: "oval", title: { en: `Object ${shape.label} followed, measured on the video`, fr: `Objet ${shape.label} suivi, relevé sur la vidéo` }, color: COLOURS[k], transparency: 0, brightness: 0, blur: 0, haloScale: 0, angle: 0,
          angular: said(key.angular, "measured", MEASURED_SIZE.en, MEASURED_SIZE.fr, VIDEO),
          aim: said(key.aim, "assumed", FOLLOWED_AIM.en, FOLLOWED_AIM.fr, VIDEO)
        }
        : { angular: key.angular, aim: key.aim }
    })
    byT.set(key.t, list)
  }))
  const ids = shapes.map(shape => sourceId(shape.label))
  const followedIds = followed.map(shape => followedId(shape.label))
  return {
    keyframes: [...byT.entries()].sort((a, b) => a[0] - b[0]).map(([t, list]) => ({ t, shapes: list })),
    order: [...ids, ...followedIds],
    groups: [
      { id: "six-objects", title: { en: "The six objects crossing the island", fr: "Les six objets traversant l'île" }, members: ids },
      { id: "six-followed", title: { en: "The six objects followed", fr: "Les six objets suivis" }, members: followedIds }
    ],
    span: DURATION_MS
  }
}

// ---- The island ----

function decor() {
  const coast = osm.ways.find(way => way.tags.natural === "coastline")!
  const lats = coast.points.map(p => p[0])
  const lngs = coast.points.map(p => p[1])
  const middle = local((Math.min(...lats) + Math.max(...lats)) / 2, (Math.min(...lngs) + Math.max(...lngs)) / 2)
  const span = (from: [number, number], to: [number, number]) => {
    const a = local(from[0], from[1])
    const b = local(to[0], to[1])
    return Math.hypot(b.east - a.east, b.north - a.north)
  }
  const island = {
    id: "qaruh-island", kind: "mound", title: { en: "Qaruh Island (sand)", fr: "Île de Qaruh (sable)" },
    eastM: r1(middle.east), northM: r1(middle.north), headingDeg: 0,
    sizeM: {
      widthM: r1(span([lats[0], Math.min(...lngs)], [lats[0], Math.max(...lngs)])),
      lengthM: r1(span([Math.min(...lats), lngs[0]], [Math.max(...lats), lngs[0]])),
      heightM: 2
    },
    origin: "osm"
  }
  const tower = local(TOWER.lat, TOWER.lng)
  const towerDecor = {
    id: "qaruh-tower", kind: "building", title: { en: "Qaruh's communication tower (lattice, 86 m)", fr: "Tour de télécommunication de Qaruh (treillis, 86 m)" },
    eastM: r1(tower.east), northM: r1(tower.north), headingDeg: 41,
    sizeM: { widthM: 12.5, lengthM: 13, heightM: 86 }, floors: 1, origin: "osm"
  }
  const buildings = osm.ways.filter(way => way.tags.building && !way.tags.man_made).map((way, i) => {
    const c = centroid(way.points)
    const at = local(c.lat, c.lng)
    const la = way.points.map(p => p[0])
    const ln = way.points.map(p => p[1])
    return {
      id: `qaruh-building-${i + 1}`, kind: "building", title: { en: `Building ${i + 1}`, fr: `Bâtiment ${i + 1}` },
      eastM: r1(at.east), northM: r1(at.north), headingDeg: 0,
      sizeM: {
        widthM: r1(Math.max(3, span([la[0], Math.min(...ln)], [la[0], Math.max(...ln)]))),
        lengthM: r1(Math.max(3, span([Math.min(...la), ln[0]], [Math.max(...la), ln[0]]))),
        heightM: 4
      },
      floors: 1, origin: "osm"
    }
  })
  return [island, towerDecor, ...buildings]
}

// ---- The recording ----

const PLACE_RATIONALE = {
  en: `the aircraft at the video's first frame: ${(GROUND_AT_3S_M / 1000).toFixed(1)} km south-east of Qaruh Island's tower at 3 s, where the island seen 12.1° under the horizontal toward 325° at a range of 28 km puts it (Haqq-Misra et al.), flying ${TRACK_DEG}° at ${SPEED_MS.toFixed(1)} m/s, its true airspeed for the report's 120 knots indicated at 5.8 km (no wind ASSUMED)`,
  fr: `l'avion à la première image de la vidéo : à ${(GROUND_AT_3S_M / 1000).toFixed(1).replace(".", ",")} km au sud-est de la tour de l'île de Qaruh à 3 s, là où l'île vue à 12,1° sous l'horizontale vers 325° à 28 km la place (Haqq-Misra et al.), volant au ${TRACK_DEG}° à ${SPEED_MS.toFixed(1).replace(".", ",")} m/s, sa vitesse vraie pour les 120 nœuds indiqués du rapport à 5,8 km (pas de vent SUPPOSÉ)`
}

function common() {
  const legs = keys.map(t => {
    const a = aircraftAt(t)
    const geo = localMetersToGeo(a.east, -a.north, PLACE.lat, PLACE.lng)
    return { t, lat: r5(geo.lat), lng: r5(geo.lng) }
  })
  return {
    version: 4,
    time: said("2025-07-29T23:22:26", "assumed", "the contact is at 2022:32Z on 29 July 2025 (report D108); the video's first frame is put six seconds before, so that the crossing (0:06 to 0:09) brackets it. Arabia Standard Time, UTC+3", "le contact est à 2022:32Z le 29 juillet 2025 (rapport D108) ; la première image de la vidéo est placée six secondes avant, pour que la traversée (0:06 à 0:09) l'encadre. Heure d'Arabie, UTC+3", REPORT),
    utcOffsetHours: said(3, "derived", "Arabia Standard Time", "heure normale d'Arabie"),
    timeZone: "Asia/Kuwait",
    durationSeconds: said(DURATION_MS / 1000, "stated", "the video to 0:48, when its display flashes white and changes mode and the objects are not seen again: the island held and the six crossing it (to 0:10), the turret slewing down to the group (0:10.4 to 0:12), then following it", "la vidéo jusqu'à 0:48, quand son affichage flashe en blanc et change de mode et que les objets ne sont plus revus : l'île tenue et les six qui la traversent (jusqu'à 0:10), la tourelle qui pivote vers le bas jusqu'au groupe (0:10,4 à 0:12), puis qui le suit"),
    place: said({ name: "Over the northern Persian Gulf, south-east of Qaruh Island, Kuwait", locations: [{ lat: r5(PLACE.lat), lng: r5(PLACE.lng) }] }, "derived", PLACE_RATIONALE.en, PLACE_RATIONALE.fr, PAPER),
    instrument: "airborne-thermal-turret",
    observerTrack: {
      keyframes: legs.map(leg => ({
        t: leg.t,
        pose: { lat: leg.lat, lng: leg.lng, elevationM: HEIGHT_M, ...aimAt(leg.t), fovDeg: FOV_VERTICAL_DEG }
      }))
    },
    weatherTrack: {
      keyframes: [{
        t: 0,
        weather: {
          cloudCover: said(0, "stated", "\"(UNCLASSIFIED) CLEAR WX\" (report D108)", "« (UNCLASSIFIED) CLEAR WX » (rapport D108)", REPORT),
          cloudDarkness: 0, lowerCloudCover: 0, highCloudCover: 0,
          temperatureC: said(38, "derived", "the air 2 m above the sea at the island, 38.1 and 37.7 °C at 20:00 and 21:00 UTC (ERA5, as Haqq-Misra et al. read it)", "l'air à 2 m au-dessus de la mer à l'île, 38,1 et 37,7 °C à 20 h et 21 h UTC (ERA5, lu par Haqq-Misra et al.)", PAPER),
          seaSurfaceTemperatureC: said(33.3, "derived", "the sea near the island that day, NOAA's daily OISST v2.1 (as Haqq-Misra et al. read it)", "la mer près de l'île ce jour-là, OISST v2.1 quotidien de la NOAA (lu par Haqq-Misra et al.)", PAPER),
          relativeHumidity: said(0.15, "derived", "a dew point of 7 °C for 38 °C (Kuwait International Airport, 20:00 and 21:00 UTC)", "un point de rosée de 7 °C pour 38 °C (aéroport international de Koweït, 20 h et 21 h UTC)", PAPER),
          precipitationType: "none", precipitationIntensity: 0,
          windDirectionDeg: said(130, "derived", "from 300–320° at 5–8 m/s at Kuwait International Airport: blowing toward 130°", "du 300–320° à 5–8 m/s à l'aéroport international de Koweït : soufflant vers le 130°", PAPER),
          windSpeed: 6.5, storm: false
        }
      }]
    },
    soundTrack: { keyframes: [{ t: 0, sound: said({ kind: "none", volume: 0, pitchHz: 0 }, "stated", "the video has no sound of the scene", "la vidéo n'a pas de son de la scène") }] },
    references: [REFERENCE],
    decor: decor()
  }
}

function recording() {
  return {
    ...common(),
    id: "2025-07-29-PR135",
    observer: { id: "65SOS", title: { en: "Crew of the 65th Special Operations Squadron (the sensor's video)", fr: "Équipage du 65th Special Operations Squadron (la vidéo du capteur)" } },
    account: { source: said("report", "stated", "the mission report DOW-UAP-D108 and the video DOW-UAP-PR135, released by the Department of War on 18 September 2026", "le compte rendu de mission DOW-UAP-D108 et la vidéo DOW-UAP-PR135, publiés par le Department of War le 18 septembre 2026", REPORT) },
    description: {
      en: "On 29 July 2025 at 2022Z, an aircraft of the 65th Special Operations Squadron flying north-west at 120 knots over the northern Persian Gulf recorded with its infrared turret \"6X SMALL SPHERICAL OBJECTS GROUPED TOGETHER\" that \"SEEMED TO BE AGILE, FREQUENTLY CHANGING DIRECTION\", their speed estimated at 480 mph, south-east, at flight level 220 (report D108). The account here is what the video shows of them to 0:48, each followed and measured by the video analysis: the turret holds Qaruh Island, and from 0:06 to 0:09 the six cross the picture from top to bottom; at 0:10.4 it slews down to them and follows the group to 0:48. Where it looks while it follows is only half known: its azimuth turns with the display's north pointer, but how far down it looks is redacted, and is held at what the slew had reached when the island left the frame (assumed): the directions of the six then are not set against the readings, only their sizes.",
      fr: "Le 29 juillet 2025 à 2022Z, un appareil du 65th Special Operations Squadron volant vers le nord-ouest à 120 nœuds au-dessus du nord du golfe Persique enregistre avec sa tourelle infrarouge « 6X SMALL SPHERICAL OBJECTS GROUPED TOGETHER » qui « SEEMED TO BE AGILE, FREQUENTLY CHANGING DIRECTION », leur vitesse estimée à 480 mph, vers le sud-est, au niveau de vol 220 (rapport D108). Le témoignage est ici ce que la vidéo en montre jusqu'à 0:48, chacun suivi et mesuré par l'analyse vidéo : la tourelle tient l'île de Qaruh, et de 0:06 à 0:09 les six traversent l'image de haut en bas ; à 0:10,4 elle pivote vers le bas jusqu'à eux et suit le groupe jusqu'à 0:48. Où elle regarde pendant qu'elle suit n'est connu qu'à moitié : son azimut tourne avec l'indicateur du nord de l'affichage, mais jusqu'où elle regarde vers le bas est caviardé, et tenu là où le pivot était arrivé quand l'île est sortie de l'image (supposé) : les directions des six ne sont alors pas confrontées aux lectures, seulement leurs tailles."
    },
    tags: ["PURSUE", "infrared", "military"],
    sources: SOURCES,
    timeline: timeline()
  }
}

// ---- The two readings ----

/** Where the line of sight along `aim` from the aircraft at `t` is at the height `heightM` above the sea, east and north of the place. */
function onLineOfSight(t: number, aim: { azimuthDeg: number, altitudeDeg: number }, heightM: number): { east: number, north: number, up: number } {
  const a = aircraftAt(t)
  const direction = PictureRegistration.worldDirection(aim)
  // Down by (aircraft − object) along a line whose vertical share is direction.y (negative, looking down), to a height counted from the sea
  // where the object is, which the Earth's curve lowers there as the renderer's ground (see TerrainReach.SIGHT_EARTH_RADIUS_M): a few fixed
  // point steps, the drop depending on the distance it gives.
  let range = (heightM - HEIGHT_M) / direction.y
  for (let i = 0; i < 4; i++) {
    const ground = range * Math.hypot(direction.x, direction.z)
    const drop = ground * ground / (2 * 6_371_000 * 7 / 6)
    range = (heightM - drop - HEIGHT_M) / direction.y
  }
  return { east: a.east + direction.x * range, north: a.north - direction.z * range, up: heightM }
}

/**
 * Straight paths at one shared speed and direction through where each object's measured directions meet a height, fitted together by least
 * squares (each its own place, all one velocity), and that speed and direction. A group: the report's six were "grouped together" and changed
 * direction "simultaneously", and an object followed over a few frames does not say its own direction (A, 15 frames over 0.47 s: at 4.5 km
 * and 12° under the horizontal, a pixel up or down is 0.34 m along the line of sight, and its 2.7 m of path turn by some twenty degrees for
 * one pixel); the group's frames together do.
 */
function fittedGroup(group: readonly (typeof shapes[number])[], heightM: number) {
  const tracks = group.map(shape => shape.keys.map(key => ({ t: key.t, ...onLineOfSight(key.t, key.aim, heightM) })))
  const means = tracks.map(points => ({
    t: points.reduce((a, p) => a + p.t, 0) / points.length,
    east: points.reduce((a, p) => a + p.east, 0) / points.length,
    north: points.reduce((a, p) => a + p.north, 0) / points.length
  }))
  let ve = 0, vn = 0, den = 0
  tracks.forEach((points, i) => points.forEach(p => {
    const dt = p.t - means[i].t
    ve += dt * (p.east - means[i].east)
    vn += dt * (p.north - means[i].north)
    den += dt * dt
  }))
  const east = den > 0 ? ve / den : 0
  const north = den > 0 ? vn / den : 0
  const speedMs = Math.hypot(east, north) * 1000
  const headingDeg = (Math.atan2(east, north) / DEG + 360) % 360
  return group.map((shape, i) => ({
    at: (t: number) => ({ eastM: r1(means[i].east + east * (t - means[i].t)), northM: r1(means[i].north + north * (t - means[i].t)) }),
    t0: tracks[i][0].t,
    t1: tracks[i][tracks[i].length - 1].t,
    speedMs, headingDeg
  }))
}

/** The six wingbeats Haqq-Misra et al. measured over 41.3 to 46.3 s (A and C 7.85, E and F 7.60–7.64, B 7.38, D 7.11 Hz): which object of the crossing each is, 30 s earlier, is not known, and they are given in order. */
const WINGBEATS_HZ = [7.85, 7.38, 7.85, 7.11, 7.6, 7.64]
/** A still object showing the measured 665 mph over the sea is at 78 % of the aircraft's height (Haqq-Misra et al., 76 to 81 %). */
const BIRD_HEIGHT_M = Math.round(0.78 * HEIGHT_M)

function birdsReading() {
  const followed = shapes.filter(shape => shape.keys.length >= 2)
  const paths = fittedGroup(followed, BIRD_HEIGHT_M)
  const flocks = followed.map((shape, k) => {
    const p = paths[k]
    return {
      flock: {
        id: `bird-${shape.label.toLowerCase()}`, species: "american-golden-plover", count: 1, formation: { kind: "single" }, seed: 135 + k,
        wingbeatHz: WINGBEATS_HZ[k % WINGBEATS_HZ.length],
        title: { en: `Bird ${shape.label}`, fr: `Oiseau ${shape.label}` },
        originElevationM: 0,
        // The six followed too: which of them each is, across the slew, is not known, and the bird that answers one best is the one taken.
        explains: [sourceId(shape.label), ...followed.map(other => followedId(other.label))],
        path: [0, p.t0, p.t1, DURATION_MS].map(t => ({ t, ...p.at(t), altitudeM: BIRD_HEIGHT_M }))
      },
      speedMs: p.speedMs, headingDeg: p.headingDeg
    }
  })
  const speeds = flocks.map(f => f.speedMs)
  const en = `Haqq-Misra et al. (2026): each object's brightness beats at 7.1 to 7.9 Hz, each at its own rate and out of step with the others, as the wings of birds do in infrared video, and a slow object at about three quarters of the aircraft's height shows over the sea the speed the crew estimated, by parallax alone. Placed here at ${BIRD_HEIGHT_M} m, 78 % of the aircraft's 5.8 km, on each object's measured directions, the six move together at ${speeds[0].toFixed(1)} m/s (straight paths at one velocity fitted through them all, a group's: the report saw them grouped, changing direction simultaneously): a bird's speed. Drawn as American golden plovers (68 cm across), the nearest of the project's models to the grey plover the article counts among the species beating at those rates; each beats at one of the six rates measured 30 s later. At that height a pixel is 7 cm, and the article bounds them at 0.3 m across: a plover fits only seen within 20 to 27° of side on. Their plumage is 4 K over the air there (ASSUMED, see BirdFlock.PLUMAGE), which is 8 °C, against a sea at 33 °C: colder, light on a black-hot display, as the video shows them.`
  const fr = `Haqq-Misra et al. (2026) : la luminosité de chaque objet bat de 7,1 à 7,9 Hz, chacun à son rythme et décalé des autres, comme les ailes des oiseaux dans une vidéo infrarouge, et un objet lent aux trois quarts environ de la hauteur de l'avion montre au-dessus de la mer la vitesse estimée par l'équipage, par la seule parallaxe. Placés ici à ${BIRD_HEIGHT_M} m, 78 % des 5,8 km de l'avion, sur les directions mesurées de chaque objet, les six vont ensemble à ${speeds[0].toFixed(1).replace(".", ",")} m/s (des trajets rectilignes à une même vitesse ajustés sur tous, ceux d'un groupe : le rapport les a vus groupés, changeant de direction simultanément) : une vitesse d'oiseau. Dessinés en pluviers bronzés (68 cm d'envergure), le plus proche des modèles du projet du pluvier argenté que l'article compte parmi les espèces battant à ces rythmes ; chacun bat à l'un des six rythmes mesurés 30 s plus tard. À cette hauteur un pixel fait 7 cm, et l'article les borne à 0,3 m de large : un pluvier n'y tient que vu à moins de 20 à 27° du profil. Leur plumage est à 4 K au-dessus de l'air (SUPPOSÉ, voir BirdFlock.PLUMAGE), à 8 °C là-haut, contre une mer à 33 °C : plus froid, clair sur un affichage noir chaud, comme la vidéo les montre.`
  return {
    ...common(),
    id: "2025-07-29-PR135-birds",
    tags: ["PURSUE", "birds", "misidentification"],
    timeline: { keyframes: [], order: [], groups: [] },
    interpretation: said({
      title: { en: "Six birds at 4.5 km, beating their wings at 7.1–7.9 Hz (Haqq-Misra et al.)", fr: "Six oiseaux à 4,5 km, battant des ailes à 7,1–7,9 Hz (Haqq-Misra et al.)" },
      bodies: [],
      birds: flocks.map(f => f.flock)
    }, "assumed", en, fr, PAPER),
    speeds
  }
}

function seaReading() {
  const followed = shapes.filter(shape => shape.keys.length >= 2)
  const paths = fittedGroup(followed, 0.6)
  const bodies = followed.map((shape, k) => {
    const p = paths[k]
    return {
      body: {
        id: `sphere-${shape.label.toLowerCase()}`,
        title: { en: `Sphere ${shape.label}`, fr: `Sphère ${shape.label}` },
        explains: [sourceId(shape.label), ...followed.map(other => followedId(other.label))],
        model: { id: "sphere" },
        track: [0, p.t0, p.t1, DURATION_MS].map(t => ({ t, ...p.at(t), altitudeM: 0.6, sizeM: { widthM: 1.2, heightM: 1.2, lengthM: 1.2 }, appearance: { color: "#d8d8d8", albedo: 0.5 } }))
      },
      speedMs: p.speedMs, headingDeg: p.headingDeg, k
    }
  })
  const speeds = bodies.map(b => b.speedMs)
  const mph = (ms: number) => Math.round(ms / Kinematics.MPH_MS)
  const en = `The crew's six "small spherical objects grouped together" taken as a targeting system takes a spot when no laser has measured its range: where its line of sight meets the sea. On each object's measured directions, at the sea, they move together at ${mph(speeds[0])} mph toward the south-east (straight paths at one velocity fitted through them all, a group's, as the report saw them), the speed and direction of the report's estimate (480 mph, south-east) and of the article's measure against the island (665 mph). The size is the article's bound for an object there, 1.2 m (a pixel at the sea is 0.32 m). The altitude the report gives, flight level 220 (6.7 km), is above the aircraft's 5.8 km, where nothing seen 12° under the horizontal can be. Their temperature is not known: drawn at the air's, which over a 33 °C sea at night is warmer, dark on a black-hot display, where the video shows them light.`
  const fr = `Les six « petits objets sphériques groupés » de l'équipage pris comme un système de visée prend une tache quand aucun laser n'a mesuré sa distance : là où sa ligne de visée rencontre la mer. Sur les directions mesurées de chaque objet, à la mer, ils vont ensemble à ${mph(speeds[0])} mph vers le sud-est (des trajets rectilignes à une même vitesse ajustés sur tous, ceux d'un groupe, comme le rapport les a vus), la vitesse et la direction de l'estimation du rapport (480 mph, sud-est) et de la mesure de l'article contre l'île (665 mph). La taille est la borne de l'article pour un objet là, 1,2 m (un pixel à la mer fait 0,32 m). L'altitude que donne le rapport, le niveau de vol 220 (6,7 km), est au-dessus des 5,8 km de l'avion, où rien de ce qui est vu à 12° sous l'horizontale ne peut être. Leur température n'est pas connue : dessinés à celle de l'air, plus chaude la nuit qu'une mer à 33 °C, sombres sur un affichage noir chaud, là où la vidéo les montre clairs.`
  return {
    ...common(),
    id: "2025-07-29-PR135-sea",
    tags: ["PURSUE"],
    timeline: { keyframes: [], order: [], groups: [] },
    interpretation: said({
      title: { en: "Six spheres skimming the sea at about 670 mph (the crew's estimate, taken as a targeting system takes it)", fr: "Six sphères au ras de la mer à quelque 670 mph (l'estimation de l'équipage, prise comme un système de visée la prend)" },
      bodies: bodies.map(b => b.body)
    }, "assumed", en, fr, REPORT),
    speeds
  }
}

function main(): void {
  // Written over the file already there, keeping what other tools added to it, as Lubbock's generator does: its cover, and its snapshots
  // taken by scripts/snapshot.
  const write = (name: string, value: Record<string, unknown>) => {
    const { speeds: _speeds, ...recording } = value
    const file = path.join(demoData, name)
    const kept: Record<string, unknown> = {}
    if (existsSync(file)) {
      const before = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>
      if (before.image !== undefined) kept.image = before.image
      if (before.snapshots !== undefined) kept.snapshots = before.snapshots
    }
    writeFileSync(file, JSON.stringify({ ...recording, ...kept }) + "\n")
  }
  write("observer-pr135.json", recording())
  const birds = birdsReading()
  const sea = seaReading()
  write("interpretation-pr135-birds.json", birds)
  write("interpretation-pr135-sea.json", sea)
  writeFileSync(path.join(demoData, "case-pr135.json"), JSON.stringify({
    id: "PR135-2025",
    title: "DOW-UAP-PR135",
    summary: {
      en: "29 July 2025, 23:22, over the northern Persian Gulf. The infrared turret of a military aircraft holds Qaruh Island when six points cross it, which the crew reported as six small spheres at 480 mph. The video to 0:48, the island and the group the turret then follows, the six measured on it by UfoAtHome's video analysis, and two readings: the crew's spheres taken as a targeting system takes them, at the sea, and Haqq-Misra et al.'s six birds at 4.5 km.",
      fr: "29 juillet 2025, 23 h 22, au-dessus du nord du golfe Persique. La tourelle infrarouge d'un appareil militaire tient l'île de Qaruh quand six points la traversent, que l'équipage rapporte comme six petites sphères à 480 mph. La vidéo jusqu'à 0:48, l'île puis le groupe que la tourelle suit, les six mesurés dessus par l'analyse vidéo d'UfoAtHome, et deux lectures : les sphères de l'équipage prises comme un système de visée les prend, à la mer, et les six oiseaux à 4,5 km de Haqq-Misra et al."
    },
    time: "2025-07-29 23:22",
    events: [
      { type: "event", eventType: "sighting", id: "turret", time: "2025-07-29 23:22", title: "DOW-UAP-PR135", url: "observer-pr135.json" },
      { type: "event", eventType: "sighting", interpretationOf: "turret", title: (sea.interpretation as { value: { title: Text } }).value.title, url: "interpretation-pr135-sea.json" },
      { type: "event", eventType: "sighting", interpretationOf: "turret", title: (birds.interpretation as { value: { title: Text } }).value.title, url: "interpretation-pr135-birds.json" }
    ]
  }, null, 1) + "\n")
  console.log(`place ${PLACE.lat.toFixed(5)}, ${PLACE.lng.toFixed(5)}; aim at 0 s ${JSON.stringify(aimAt(0))}, at 8 s ${JSON.stringify(aimAt(8000))}`)
  console.log(`shapes: ${shapes.map(s => `${s.label} ${s.keys.length}`).join(", ")}`)
  console.log(`birds at ${BIRD_HEIGHT_M} m: ${birds.speeds.map(v => v.toFixed(1)).join(", ")} m/s`)
  console.log(`spheres at the sea: ${sea.speeds.map(v => Math.round(v / Kinematics.MPH_MS)).join(", ")} mph`)
}

main()
