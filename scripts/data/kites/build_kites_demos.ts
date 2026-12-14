/**
 * Writes the kite demos (see src/modules/interpretations/kites), each over the one already there:
 *
 * - public/demo-data/sky-test-kites-day.json: the beach of Dieppe on a September afternoon, the Sun low over the sea, a sea breeze from the
 *   north-west, seen from the beach just behind their fliers, the Sun at their back: a Circoflex, a ring of Mylar hanging nearly still and glinting, a delta weaving high, and a box kite.
 * - public/demo-data/sky-test-kites-night.json: the same beach at night: a delta strung with blue LEDs let out while the recording runs,
 *   a Circoflex lit white, and a diamond kite with three paper lanterns, red, white and green, hung on its line.
 *
 * Dieppe, where the Circoflex was shown in 1996, holds an international kite festival every other September. The place, the dates, the
 * wind and the kites are ASSUMED, chosen to show what such kites look like, not taken from a case.
 *
 * Run with: node --import tsx scripts/data/kites/build_kites_demos.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { KiteFlightJson } from "../../../src/modules/interpretations/kites/KiteFlight.js"

class KiteDemos {
  static readonly here = path.dirname(fileURLToPath(import.meta.url))
  /** The beach of Dieppe. */
  static readonly SEA_FRONT = { name: "Beach of Dieppe (assumed)", lat: 49.9285, lng: 1.0790 }
  /** A sea breeze from the north-west, blowing towards the south-east: the kites fly inland of the fliers, towards the town. */
  static readonly BREEZE = { towardDeg: 135, speedMS: 6 }

  static out(name: string): string {
    return path.join(KiteDemos.here, "..", "..", "..", "public", "demo-data", name)
  }

  /** A demo written over the one already there, keeping what other tools added to it (see scripts/data/birds/build_birds_demos.ts). */
  static write(name: string, recording: object): void {
    const file = KiteDemos.out(name)
    const kept: Record<string, unknown> = {}
    if (existsSync(file)) {
      const before = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>
      for (const key of ["snapshots", "sources", "image", "summaryTime"]) if (before[key] !== undefined) kept[key] = before[key]
    }
    writeFileSync(file, JSON.stringify({ ...recording, ...kept }, null, 2) + "\n")
  }

  /** A clear sky whose wind blows as `winds` say, each from its instant (ms) on, read between them: towards where, and how fast. */
  static clear(winds: { t: number, towardDeg: number, speedMS: number }[]): object {
    return {
      keyframes: winds.map(({ t, towardDeg, speedMS }) => ({ t, weather: { cloudCover: { value: 0.1, basis: "assumed", rationale: "Assumed for the demo." }, cloudDarkness: 0, cloudBaseM: 1500, lowerCloudCover: 0.1, highCloudCover: 0, precipitationType: "none", precipitationIntensity: 0, windDirectionDeg: towardDeg, windSpeed: speedMS, storm: false } }))
    }
  }

  /**
   * A gust from 45 s: the breeze veers by 25 degrees and freshens by half in three seconds, holds eight, and drops back in six (SUPPOSED, a
   * gust factor of 1.5 being usual by a sea). It blows on every kite at once, their lines swinging round their fliers' hands together.
   */
  static readonly GUST = [
    { t: 0, ...KiteDemos.BREEZE }, { t: 45000, ...KiteDemos.BREEZE },
    { t: 48000, towardDeg: 160, speedMS: 9 }, { t: 56000, towardDeg: 160, speedMS: 9 }, { t: 62000, ...KiteDemos.BREEZE }
  ]

  /** The moment the gust comes, marked on the timeline. */
  static readonly GUST_MILESTONES = [{
    t: 45000, label: "A", note: {
      en: "A gust: the wind veers 25 degrees and freshens to 9 m/s. All three kites swing together round their fliers' hands, lanterns and all, and come back as it drops.",
      fr: "Une rafale : le vent tourne de 25° et forcit à 9 m/s. Les trois cerfs-volants pivotent ensemble autour de la main de leurs cerfs-volistes, lanternes comprises, puis reviennent quand elle retombe.",
      es: "Una ráfaga: el viento gira 25 grados y arrecia hasta 9 m/s. Las tres cometas pivotan juntas alrededor de la mano de quienes las vuelan, farolillos incluidos, y vuelven cuando amaina.",
      it: "Una raffica: il vento gira di 25 gradi e rinforza a 9 m/s. I tre aquiloni ruotano insieme attorno alla mano di chi li fa volare, lanterne comprese, e tornano quando cala."
    }
  }]

  static recording(id: string, description: Record<string, string>, time: string, durationSeconds: number,
                   pose: { headingDeg: number, pitchDeg: number, fovDeg: number }, lightPollution: number, title: Record<string, string>, kites: KiteFlightJson[],
                   winds = [{ t: 0, ...KiteDemos.BREEZE }], milestones?: object[]): object {
    const place = KiteDemos.SEA_FRONT
    return {
      version: 5, id, tags: ["kites", "misidentification"], description,
      time, utcOffsetHours: 2, durationSeconds,
      place: { name: place.name, locations: [{ lat: place.lat, lng: place.lng }] },
      // The weather's wind is where it blows TOWARDS, as the kites' is (see Weather.windDirectionDeg): from the north-west, so to the south-east.
      instrument: "eye", lightPollution, weatherTrack: KiteDemos.clear(winds),
      timeline: { keyframes: [{ t: 0, shapes: [] }], order: [], groups: [] },
      observerTrack: { keyframes: [{ t: 0, pose: { lat: place.lat, lng: place.lng, elevationM: 0, ...pose } }] },
      soundTrack: { keyframes: [] },
      decor: [],
      interpretation: { title, bodies: [], kites },
      ...(milestones ? { milestones } : {})
    }
  }

  static build(): void {
    const wind = KiteDemos.BREEZE
    KiteDemos.write("sky-test-kites-day.json", KiteDemos.recording("sky-test-kites-day", {
      en: "The beach of Dieppe on a September afternoon, the Sun low over the sea and a sea breeze from the north-west, seen from the beach just behind their fliers, the Sun at their back: a Circoflex, a ring of Mylar a few metres across hanging nearly still and glinting as it quivers, a blue delta weaving high, and a box kite. Place, date and kites assumed.",
      fr: "La plage de Dieppe un après-midi de septembre, le Soleil bas sur la mer et une brise de mer du nord-ouest, vus de la plage juste derrière leurs cerfs-volistes, le Soleil dans le dos : un Circoflex, un anneau de Mylar de quelques mètres, suspendu presque immobile et qui scintille en frémissant, un delta bleu qui louvoie haut, et un cerf-volant cellulaire. Lieu, date et cerfs-volants supposés.",
      es: "La playa de Dieppe una tarde de septiembre, el Sol bajo sobre el mar y una brisa marina del noroeste, vistas desde la playa justo detrás de quienes las vuelan, con el Sol a la espalda: un Circoflex, un anillo de Mylar de unos metros, suspendido casi inmóvil y que centellea al temblar, un delta azul que zigzaguea alto, y una cometa de caja. Lugar, fecha y cometas supuestos.",
      it: "La spiaggia di Dieppe un pomeriggio di settembre, il Sole basso sul mare e una brezza marina da nord-ovest, visti dalla spiaggia appena dietro chi li fa volare, con il Sole alle spalle: un Circoflex, un anello di Mylar di qualche metro, sospeso quasi immobile e che scintilla tremando, un delta blu che ondeggia in alto, e un aquilone a scatola. Luogo, data e aquiloni ipotizzati."
    }, "2026-09-12T18:40:00", 120, { headingDeg: 135, pitchDeg: 38, fovDeg: 50 }, 19.5,
    { en: "Kites on the beach", fr: "Cerfs-volants sur la plage", es: "Cometas en la playa", it: "Aquiloni sulla spiaggia" }, [
      // Their fliers a few tens of metres down the beach from whoever watches, the kites flying inland of them, the Sun behind.
      { id: "circoflex", kite: "circoflex", site: { eastM: 12, northM: -12, originElevationM: 5 }, lineM: 60, wind, durationS: 140, seed: 1 },
      { id: "delta", kite: "delta", site: { eastM: 30, northM: -5, originElevationM: 5 }, lineM: 80, wind, durationS: 140, seed: 2 },
      { id: "box", kite: "box", site: { eastM: 0, northM: -28, originElevationM: 5 }, lineM: 50, wind, durationS: 140, seed: 3 }
    ]))
    KiteDemos.write("sky-test-kites-night.json", KiteDemos.recording("sky-test-kites-night", {
      en: "The beach of Dieppe on a September night, a sea breeze from the north-west: a delta strung with blue LEDs let out from the beach while the recording runs, a Circoflex lit white, and a diamond kite with three paper lanterns, red, white and green, hung on its line. A gust at 45 s veers the wind for some fifteen seconds, and swings them all round their fliers' hands. Place, date, gust and kites assumed.",
      fr: "La plage de Dieppe une nuit de septembre, une brise de mer du nord-ouest : un delta garni de LED bleues lâché de la plage pendant l'enregistrement, un Circoflex éclairé en blanc, et un cerf-volant losange qui porte sur sa ligne trois lanternes de papier, rouge, blanche et verte. Une rafale à 45 s fait tourner le vent une quinzaine de secondes, et les fait tous pivoter autour de la main de leurs cerfs-volistes. Lieu, date, rafale et cerfs-volants supposés.",
      es: "La playa de Dieppe una noche de septiembre, una brisa marina del noroeste: un delta adornado con LED azules soltado desde la playa durante la grabación, un Circoflex iluminado en blanco, y una cometa de rombo que lleva en su hilo tres farolillos de papel, rojo, blanco y verde. Una ráfaga a los 45 s hace girar el viento unos quince segundos, y las hace pivotar a todas alrededor de la mano de quienes las vuelan. Lugar, fecha, ráfaga y cometas supuestos.",
      it: "La spiaggia di Dieppe una notte di settembre, una brezza marina da nord-ovest: un delta ornato di LED blu lasciato salire dalla spiaggia durante la registrazione, un Circoflex illuminato di bianco, e un aquilone a rombo che porta sul filo tre lanterne di carta, rossa, bianca e verde. Una raffica a 45 s fa girare il vento per una quindicina di secondi, e li fa ruotare tutti attorno alla mano di chi li fa volare. Luogo, data, raffica e aquiloni ipotizzati."
    }, "2026-09-12T22:30:00", 120, { headingDeg: 135, pitchDeg: 38, fovDeg: 50 }, 19.5,
    { en: "Kites at night", fr: "Cerfs-volants de nuit", es: "Cometas de noche", it: "Aquiloni di notte" }, [
      { id: "delta", kite: "delta", site: { eastM: 30, northM: -5, originElevationM: 5 }, lineM: 80, flown: { fromT: 5000 }, wind, durationS: 120, seed: 4,
        leds: { candela: 20, color: "#3a7bff" } },
      { id: "circoflex", kite: "circoflex", site: { eastM: 12, northM: -12, originElevationM: 5 }, lineM: 60, wind, durationS: 140, seed: 5,
        leds: { candela: 30, color: "#ffffff" } },
      { id: "lanterns", kite: "diamond", site: { eastM: 0, northM: -28, originElevationM: 5 }, lineM: 80, wind, durationS: 140, seed: 6,
        lanterns: { count: 3, fromKiteM: 4, spacingM: 6, colors: ["#e8402a", "#fff4e0", "#3fae4a"], massKg: 0.05 } }
    ], KiteDemos.GUST, KiteDemos.GUST_MILESTONES))
    console.log("written")
  }
}

KiteDemos.build()
