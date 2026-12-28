/**
 * Writes the balloon demos (see src/modules/interpretations/balloons), each over the one already there:
 *
 * - public/demo-data/sky-test-balloons-dusk.json: twenty minutes after sunset over the plains of eastern New Mexico, the Sun 5° under the
 *   horizon: a stratospheric balloon floating at 30 km, the kind the Columbia Scientific Balloon Facility lets go from Fort Sumner, and
 *   a weather balloon a few hundred metres under its burst, both still in the Sun while the ground is in the dusk.
 * - public/demo-data/sky-test-balloons-day.json: a morning's mass ascension of hot-air balloons, their burners firing as they climb, and a
 *   foil party balloon lost high over them, flashing the Sun as it turns, and a child's figure balloon drifting off low.
 * - public/demo-data/sky-test-balloons-prank.json: prank balloons let go from a beach on the Vendée coast on a summer night, three over
 *   candles and one over a red road flare, drifting out over the sea.
 * - public/demo-data/sky-test-balloons-anti-hail.json: anti-hail balloons let go from three firing posts of the Savoie vineyards as a storm
 *   comes, their torches of salts lit at 600 m and coming down glowing orange under their parachutes.
 * - public/demo-data/sky-test-balloons-night.json: LED balloons let go one after the other from a garden in the Beauce on a summer night, drifting off
 *   in a loose line, red, white and blue.
 *
 * The places, the dates and the balloons are ASSUMED, chosen to show what such balloons look like, not taken from a case.
 *
 * Run with: node --import tsx scripts/data/balloons/build_balloons_demos.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { BodyConfrontation } from "../../../src/engine/interpretation/BodyConfrontation.js"
import { BodyPlacement } from "../../../src/engine/interpretation/BodyPlacement.js"
import { BalloonFlight, type BalloonFlightJson } from "../../../src/modules/interpretations/balloons/BalloonFlight.js"

const here = path.dirname(fileURLToPath(import.meta.url))
const out = (name: string) => path.join(here, "..", "..", "..", "public", "demo-data", name)

/** A demo written over the one already there, keeping what other tools added to it (see scripts/data/birds/build_birds_demos.ts). */
function write(name: string, recording: { version: number, id: string, [key: string]: unknown }): void {
  const file = out(name)
  const kept: Record<string, unknown> = {}
  if (existsSync(file)) {
    const before = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>
    for (const key of ["snapshots", "sources", "image", "summaryTime"]) if (before[key] !== undefined) kept[key] = before[key]
  }
  // Keep the share card after the id, where ShareCards.link updates it.
  const { version, id, ...fields } = recording
  const { image, ...metadata } = kept
  writeFileSync(file, JSON.stringify({ version, id, image, ...fields, ...metadata }, null, 2) + "\n")
}

const clear = (windDirectionDeg: number, windSpeed: number) => ({
  keyframes: [{ t: 0, weather: { cloudCover: { value: 0, basis: "assumed", rationale: "Assumed for the demo." }, cloudDarkness: 0, cloudBaseM: 3000, lowerCloudCover: 0, highCloudCover: 0, precipitationType: "none", precipitationIntensity: 0, windDirectionDeg, windSpeed, storm: false } }]
})

const recording = (id: string, description: Record<string, string>, time: string, utcOffsetHours: number, durationSeconds: number,
  place: { name: string, lat: number, lng: number }, pose: { headingDeg: number, pitchDeg: number, fovDeg: number }, lightPollution: number,
  weatherTrack: object, title: Record<string, string>, balloons: BalloonFlightJson[]) => ({
  version: 5, id, tags: ["balloons", "misidentification"], description,
  time, utcOffsetHours, durationSeconds,
  place: { name: place.name, locations: [{ lat: place.lat, lng: place.lng }] },
  instrument: "eye", lightPollution, weatherTrack,
  timeline: { keyframes: [{ t: 0, shapes: [] }], order: [], groups: [] },
  observerTrack: { keyframes: [{ t: 0, pose: { lat: place.lat, lng: place.lng, elevationM: 0, ...pose } }] },
  soundTrack: { keyframes: [] },
  decor: [],
  interpretation: { title, bodies: [], balloons }
})

// Clovis, New Mexico, 1 300 m above the sea, 140 km east of Fort Sumner.
const plains = { name: "East of Clovis, New Mexico (assumed)", lat: 34.40, lng: -103.20 }
const dusk = recording("sky-test-balloons-dusk", {
  en: "Twenty minutes after sunset in eastern New Mexico, two white points still catch the sunlight. The simulation zooms in first on a stratospheric balloon floating at 30 km, then on a weather balloon climbing until it bursts. Place, date and balloons assumed.",
  fr: "Vingt minutes après le coucher du Soleil, dans l’est du Nouveau-Mexique, deux points blancs captent encore sa lumière. La simulation zoome sur un ballon stratosphérique qui flotte à 30 km d’altitude, puis sur un ballon-sonde qui monte jusqu’à éclater. Lieu, date et ballons supposés.",
  es: "Veinte minutos después de la puesta del Sol en el este de Nuevo México, dos puntos blancos aún reflejan su luz. La simulación amplía primero un globo estratosférico que flota a 30 km de altitud y luego un globo sonda que asciende hasta estallar. Lugar, fecha y globos supuestos.",
  it: "Venti minuti dopo il tramonto nel Nuovo Messico orientale, due punti bianchi riflettono ancora la luce del Sole. La simulazione ingrandisce prima un pallone stratosferico che galleggia a 30 km di quota, poi un pallone sonda che sale fino a scoppiare. Luogo, data e palloni ipotizzati."
}, "2026-09-16T19:20:00", -6, 150, plains, { headingDeg: 58, pitchDeg: 25, fovDeg: 60 }, 21.5, clear(200, 3),
{ en: "Balloons in the Sun", fr: "Ballons au Soleil", es: "Globos al Sol", it: "Palloni al Sole" }, [
  { id: "stratospheric", balloon: "stratospheric", site: { eastM: 38000, northM: 14000, originElevationM: 1300 }, releases: [{ t: 0, altitudeM: 28900 }],
    wind: { towardDeg: 30, speedMS: 3 }, windsAloft: [{ atM: 10000, towardDeg: 60, speedMS: 15 }, { atM: 25000, towardDeg: 270, speedMS: 8 }], durationS: 600 },
  { id: "weather", balloon: "weather", site: { eastM: 30000, northM: 30000, originElevationM: 1300 }, releases: [{ t: 0, altitudeM: 28000 }],
    wind: { towardDeg: 30, speedMS: 3 }, windsAloft: [{ atM: 10000, towardDeg: 60, speedMS: 15 }, { atM: 25000, towardDeg: 270, speedMS: 8 }], durationS: 600 }
])

// The two dots are only 2 and 0.4 minutes of arc across. Follow each actual trajectory through
// the close-up, then show both together at their original scale. These are illustrative enlargements.
const eye = { eastM: 0, northM: 0, upM: BodyPlacement.EYE_HEIGHT_M }
const balloons = dusk.interpretation.balloons.flatMap(flight => BalloonFlight.bodiesOf(flight))
const burstMs = balloons[1].track.at(-1)!.t
/** The pose that holds a body in the middle of a field of `fovDeg` at `t`, let go from ground `groundM` over the witness's. */
const following = (body: ReturnType<typeof BalloonFlight.bodiesOf>[number], groundM = 0) => {
  const path = new BodyPlacement(body, { heightAt: () => groundM }, () => eye)
  return (t: number, fovDeg: number) => {
    const { aim } = BodyConfrontation.projectionOf(path.at(t)!, eye)!
    return { t, pose: { elevationM: 0, headingDeg: +aim.azimuthDeg.toFixed(5), pitchDeg: +aim.altitudeDeg.toFixed(5), fovDeg } }
  }
}
const [high, weather] = balloons.map(body => following(body))
const wide = dusk.observerTrack.keyframes[0]
const both = (t: number) => ({ t, pose: { elevationM: 0, headingDeg: 57, pitchDeg: 34, fovDeg: 22 } })
write("sky-test-balloons-dusk.json", {
  ...dusk,
  sway: 0,
  observerTrack: { keyframes: [
    wide, high(1800, 15), high(2800, 3), high(3800, 0.6), high(5000, 0.14), high(6500, 0.095),
    high(7500, 0.45), high(8500, 3), high(9100, 10), both(10000),
    weather(11000, 9), weather(12000, 1.5), weather(13000, 0.23), weather(14000, 0.05), weather(15500, 0.024),
    weather(16500, 0.042), weather(17500, 0.2), weather(18500, 1.4), weather(19500, 10), { ...wide, t: 21000 },
    // Back in the full-length demo, follow the smaller balloon up until it bursts.
    weather(45000, 13), weather(60000, 1.5), weather(69000, 0.25), weather(75000, 0.08), weather(burstMs - 1, 0.045),
    both(burstMs + 2200), high(100000, 6), high(120000, 0.8), high(135000, 0.18), high(142000, 2), { ...wide, t: 150000 }
  ] },
  milestones: [
    { t: 0, label: { en: "Dusk on the ground", fr: "Crépuscule au sol", es: "Crepúsculo en tierra", it: "Crepuscolo a terra" } },
    { t: 1800, label: { en: "Zoom on the stratospheric balloon", fr: "Zoom sur le ballon stratosphérique", es: "Zoom al globo estratosférico", it: "Zoom sul pallone stratosferico" } },
    { t: 10000, label: { en: "Zoom on the weather balloon", fr: "Zoom sur le ballon-sonde", es: "Zoom al globo sonda", it: "Zoom sul pallone sonda" } },
    { t: 21000, label: { en: "Both balloons are still in sunlight", fr: "Le Soleil éclaire encore les deux ballons", es: "El Sol aún ilumina los dos globos", it: "Il Sole illumina ancora i due palloni" } },
    { t: 45000, label: { en: "The weather balloon rises", fr: "Le ballon-sonde monte", es: "El globo sonda asciende", it: "Il pallone sonda sale" } },
    { t: burstMs, label: { en: "The weather balloon bursts", fr: "Le ballon-sonde éclate", es: "El globo sonda estalla", it: "Il pallone sonda scoppia" } },
    { t: burstMs + 2200, label: { en: "The stratospheric balloon drifts at 30 km", fr: "Le ballon stratosphérique dérive à 30 km d’altitude", es: "El globo estratosférico deriva a 30 km de altitud", it: "Il pallone stratosferico va alla deriva a 30 km di quota" } }
  ]
})

// The field of a balloon fiesta's mass ascension, its balloons let go a few at a time; a lost foil balloon high over them.
const field = { name: "South of a balloon field, Albuquerque, New Mexico (assumed)", lat: 35.180, lng: -106.597 }
const day = recording("sky-test-balloons-day", {
  en: "A morning's mass ascension of hot-air balloons, their burners firing as they climb and level off at a few hundred metres, and a foil party balloon lost high over them, flashing the Sun as it turns. Place, date and balloons assumed.",
  fr: "L'envol groupé matinal de montgolfières, leurs brûleurs qui s'allument tandis qu'elles montent puis se stabilisent à quelques centaines de mètres, et un ballon métallisé perdu haut au-dessus d'elles, qui renvoie le Soleil en tournant. Lieu, date et ballons supposés.",
  es: "El despegue matinal en masa de globos aerostáticos, sus quemadores encendiéndose mientras suben y se estabilizan a unos cientos de metros, y un globo metalizado perdido muy por encima, que refleja el Sol al girar. Lugar, fecha y globos supuestos.",
  it: "Il decollo mattutino in massa di mongolfiere, i bruciatori che si accendono mentre salgono e si stabilizzano a qualche centinaio di metri, e un palloncino metallizzato perso in alto sopra di loro, che riflette il Sole girando. Luogo, data e palloni ipotizzati."
}, "2026-10-03T07:40:00", -6, 180, field, { headingDeg: 5, pitchDeg: 16, fovDeg: 60 }, 19, clear(180, 2),
{ en: "Balloons by day", fr: "Ballons de jour", es: "Globos de día", it: "Palloni di giorno" }, [
  // Let go from four minutes before the recording starts: some are already up, others still on the ground.
  { id: "ascension", balloon: "hot-air", site: { eastM: 0, northM: 700, originElevationM: 1520 },
    group: { count: 8, fromT: -240_000, untilT: 60_000, radiusM: 200, colors: ["#c8202f", "#1f5fbf", "#f08a00", "#2f9e44", "#7b2fbf", "#e0e0e0", "#d43f8d", "#14a3a3"], seed: 3 },
    plan: [{ t: 0, altitudeM: 350 }], wind: { towardDeg: 200, speedMS: 2 }, windsAloft: [{ atM: 400, towardDeg: 20, speedMS: 3 }], durationS: 300 },
  { id: "foil", balloon: "foil", site: { eastM: 500, northM: 1800, originElevationM: 1520 }, releases: [{ t: 0, altitudeM: 1200 }],
    wind: { towardDeg: 200, speedMS: 2 }, windsAloft: [{ atM: 1500, towardDeg: 60, speedMS: 6 }], durationS: 300 },
  // A child's figure balloon lost at the fiesta, drifting off low over the field, a pink and orange pillow turning in the Sun.
  { id: "figure", balloon: "foil", shape: "figure", site: { eastM: -150, northM: 350, originElevationM: 1520 }, releases: [{ t: 0, altitudeM: 120 }],
    wind: { towardDeg: 20, speedMS: 3 }, durationS: 300 },
  // One that left another field, four kilometres off: a quarter of a degree across, a speck nobody could name without a closer look, dark
  // blue so as to stand out on the pale sky.
  { id: "far", balloon: "hot-air", site: { eastM: 2110, northM: 3970, originElevationM: 1520 }, group: { count: 1, fromT: -900_000, untilT: -900_000, radiusM: 0, colors: ["#1b2a4a"], seed: 9 }, partColors: { stripe: "#5a1420" },
    plan: [{ t: -900_000, altitudeM: 500 }], wind: { towardDeg: 200, speedMS: 0.5 }, durationS: 1200 }
])
const far = following(day.interpretation.balloons.filter(flight => flight.id === "far").flatMap(flight => BalloonFlight.bodiesOf(flight))[0], 15.3)
const morning = day.observerTrack.keyframes[0]
write("sky-test-balloons-day.json", {
  ...day,
  sway: 0,
  // An illustrative enlargement, as at dusk: the speck in the whole view, then close enough to tell what it is, then the view again.
  observerTrack: { keyframes: [
    morning, { ...morning, t: 4000 }, far(6000, 12), far(8000, 2.5),
    // Twice a second at the closest: it climbs and sinks all the while, as its pilot fires and lets it cool.
    ...Array.from({ length: 10 }, (_, i) => far(9500 + i * 500, 0.7)), far(16000, 4), { ...morning, t: 19000 }
  ] },
  milestones: [
    { t: 0, label: { en: "Balloons near, and a speck far off to the right", fr: "Des montgolfières proches, et un point au loin à droite", es: "Globos cercanos y un punto lejano a la derecha", it: "Mongolfiere vicine e un puntino lontano a destra" } },
    { t: 4000, label: { en: "Zoom on the speck, 4 km away", fr: "Zoom sur le point, à 4 km", es: "Zoom al punto, a 4 km", it: "Zoom sul puntino, a 4 km" } },
    { t: 9500, label: { en: "It is a hot-air balloon too", fr: "C’est aussi une montgolfière", es: "También es un globo aerostático", it: "Anche questa è una mongolfiera" } },
    { t: 19000, label: { en: "Back to the whole view", fr: "Retour à la vue d’ensemble", es: "Vuelta a la vista general", it: "Ritorno alla vista d’insieme" } }
  ]
})

// A garden on a summer night, some 400 m away across the flat fields of the Beauce: a party lets its LED balloons go one after the other.
const village = { name: "Edge of a village in the Beauce (assumed)", lat: 48.30, lng: 1.70 }
write("sky-test-balloons-night.json", recording("sky-test-balloons-night", {
  en: "LED balloons let go one after the other from a garden some 400 m away on a summer night, drifting off over the fields in a loose line, red, white and blue. Place, date and balloons assumed.",
  fr: "Des ballons à LED lâchés l'un après l'autre depuis un jardin à quelque 400 m par une nuit d'été, qui s'éloignent au-dessus des champs en une ligne lâche, rouges, blancs et bleus. Lieu, date et ballons supposés.",
  es: "Globos de LED soltados uno tras otro desde un jardín a unos 400 m en una noche de verano, que se alejan sobre los campos en una línea suelta, rojos, blancos y azules. Lugar, fecha y globos supuestos.",
  it: "Palloncini a LED lasciati andare uno dopo l'altro da un giardino a circa 400 m in una notte d'estate, che si allontanano sopra i campi in una fila irregolare, rossi, bianchi e blu. Luogo, data e palloni ipotizzati."
}, "2026-07-04T23:30:00", 2, 180, village, { headingDeg: 20, pitchDeg: 10, fovDeg: 60 }, 20, clear(240, 3),
{ en: "LED balloons", fr: "Ballons à LED", es: "Globos de LED", it: "Palloncini a LED" }, [
  { id: "led", balloon: "led", site: { eastM: 120, northM: 380, originElevationM: 140 },
    group: { count: 15, fromT: -30_000, untilT: 60_000, radiusM: 6, colors: ["#ff3030", "#ffffff", "#3070ff"], seed: 11 },
    wind: { towardDeg: 60, speedMS: 3 }, windsAloft: [{ atM: 500, towardDeg: 75, speedMS: 6 }], durationS: 240 }
]))
// A beach on the Vendée coast on a summer night: a party on the sand lets prank balloons go over the sea, three bags over candles and
// one over a red road flare, as were reported off the Île d'Yeu (2008) and Oléron (2010).
const coast = { name: "Beach on the Vendée coast (assumed)", lat: 46.79, lng: -2.09 }
write("sky-test-balloons-prank.json", recording("sky-test-balloons-prank", {
  en: "Prank balloons let go from a beach on the Vendée coast on a summer night, drifting out over the sea: three bags over candles, a ring of small orange lights under a faint glowing dome each, turning and swinging, and one over a red road flare. Place, date and balloons assumed.",
  fr: "Des ballons farceurs lâchés d'une plage de la côte vendéenne par une nuit d'été, qui dérivent au-dessus de la mer : trois sacs au-dessus de bougies, chacun un anneau de petites lumières orange sous un dôme qui luit faiblement, qui tournent et se balancent, et un au-dessus d'un feu de détresse rouge. Lieu, date et ballons supposés.",
  es: "Globos de broma soltados desde una playa de la costa de Vendée en una noche de verano, que derivan sobre el mar: tres bolsas sobre velas, cada una un anillo de lucecitas naranjas bajo una cúpula que brilla débilmente, girando y balanceándose, y una sobre una bengala roja. Lugar, fecha y globos supuestos.",
  it: "Palloni scherzo lasciati andare da una spiaggia della costa della Vandea in una notte d'estate, che derivano sopra il mare: tre sacchetti sopra candele, ciascuno un anello di lucine arancioni sotto una cupola che brilla debolmente, che girano e oscillano, e uno sopra un razzo rosso. Luogo, data e palloni ipotizzati."
}, "2026-07-18T23:40:00", 2, 180, coast, { headingDeg: 260, pitchDeg: 10, fovDeg: 60 }, 20.5, clear(80, 3),
{ en: "Prank balloons", fr: "Ballons farceurs", es: "Globos de broma", it: "Palloni scherzo" }, [
  { id: "candles", balloon: "prank-candles", site: { eastM: -500, northM: -150, originElevationM: 5 },
    group: { count: 3, fromT: -90_000, untilT: 20_000, radiusM: 8, seed: 5 }, wind: { towardDeg: 260, speedMS: 3 }, windsAloft: [{ atM: 400, towardDeg: 245, speedMS: 5 }], durationS: 900 },
  { id: "flare", balloon: "prank-flares", site: { eastM: -520, northM: -120, originElevationM: 5 }, releases: [{ t: -40_000 }],
    wind: { towardDeg: 260, speedMS: 3 }, windsAloft: [{ atM: 400, towardDeg: 245, speedMS: 5 }], durationS: 900 }
]))
// The vineyards of the Combe de Savoie on a summer evening as a storm comes: three firing posts, each guarding some 60 ha, let an
// anti-hail balloon go at the radar's alert; at 600 m each lights its torch of salts, which comes down glowing orange under its parachute.
const vines = { name: "Vineyards of the Combe de Savoie (assumed)", lat: 45.49, lng: 6.03 }
const stormy = {
  keyframes: [{ t: 0, weather: { cloudCover: { value: 0.85, basis: "assumed", rationale: "Assumed for the demo: a storm coming." }, cloudDarkness: 0.7, cloudBaseM: 1100, lowerCloudCover: 0.85, highCloudCover: 0.6, precipitationType: "none", precipitationIntensity: 0, windDirectionDeg: 240, windSpeed: 4, storm: false } }]
}
write("sky-test-balloons-anti-hail.json", recording("sky-test-balloons-anti-hail", {
  en: "The vineyards of the Combe de Savoie on a summer night as a storm comes: three firing posts let an anti-hail balloon go each; at 600 m each lights its torch of hygroscopic salts, which comes down glowing orange under its parachute, seeming to hang still, and goes out. Place, date and balloons assumed.",
  fr: "Les vignes de la Combe de Savoie une nuit d'été à l'approche d'un orage : trois postes de tir lâchent chacun un ballon anti-grêle ; à 600 m, chacun allume sa torche de sels hygroscopiques, qui descend en luisant orange sous son parachute, semblant immobile, puis s'éteint. Lieu, date et ballons supposés.",
  es: "Los viñedos de la Combe de Savoie una noche de verano al acercarse una tormenta: tres puestos de tiro sueltan cada uno un globo antigranizo; a 600 m, cada uno enciende su antorcha de sales higroscópicas, que baja brillando naranja bajo su paracaídas, como inmóvil, y se apaga. Lugar, fecha y globos supuestos.",
  it: "I vigneti della Combe de Savoie una notte d'estate all'arrivo di un temporale: tre postazioni di tiro lasciano andare ciascuna un pallone antigrandine; a 600 m ciascuno accende la sua torcia di sali igroscopici, che scende brillando arancione sotto il paracadute, come immobile, e si spegne. Luogo, data e palloni ipotizzati."
}, "2026-07-24T22:40:00", 2, 240, vines, { headingDeg: 60, pitchDeg: 12, fovDeg: 60 }, 20, stormy,
{ en: "Anti-hail balloons", fr: "Ballons anti-grêle", es: "Globos antigranizo", it: "Palloni antigrandine" },
// Let go so that the first torch lights two seconds into the recording: until then there is nothing to see.
[[1200, 1500, -164_700], [1700, 900, -154_700], [800, 1900, -139_700]].map(([eastM, northM, t], i): BalloonFlightJson => ({
  id: `post-${i + 1}`, balloon: "anti-hail", site: { eastM, northM, originElevationM: 300 }, releases: [{ t, seed: 31 + i }],
  wind: { towardDeg: 60, speedMS: 4 }, windsAloft: [{ atM: 800, towardDeg: 70, speedMS: 7 }], durationS: 900
}))))
console.log("written")
