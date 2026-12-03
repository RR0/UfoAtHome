import { describe, expect, it } from "vitest"
import { SkyBodyAspects } from "../../../src/engine/astronomy/SkyBodyAspect.js"
import { SkyBodyTooltip } from "../../../src/component/SkyBodyTooltip.js"
import { sceneNames_fr } from "../../../src/component/messages/SceneNames_fr.js"
import { Compass } from "../../../src/engine/astronomy/Compass.js"

describe("SkyBodyAspects", () => {
  const paris = { lat: 48.8566, lng: 2.3522, elevationM: 35 }

  it("names the eight phases of the Moon on arcs centred on them", () => {
    expect([0, 0.06, 0.07, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 0.97].map(fraction => SkyBodyAspects.moonPhaseName(fraction)))
      .toEqual(["new", "new", "waxingCrescent", "firstQuarter", "waxingGibbous", "full", "waningGibbous", "lastQuarter", "waningCrescent", "new"])
  })

  it("finds the Moon full, about half a degree wide, on the night of a full Moon", () => {
    // Full Moon of 2024-08-19 18:26 UTC, risen in the south-east over Paris at 22:00 UTC.
    const moon = SkyBodyAspects.of("Moon", new Date("2024-08-19T22:00:00Z"), paris)
    expect(moon.moonPhase).toBe("full")
    expect(moon.illuminatedFraction).toBeGreaterThan(0.99)
    expect(moon.diameterDeg).toBeGreaterThan(0.48)
    expect(moon.diameterDeg).toBeLessThan(0.57)
    expect(moon.altitudeDeg).toBeGreaterThan(0)
    expect(moon.azimuthDeg).toBeGreaterThan(90)
    expect(moon.azimuthDeg).toBeLessThan(200)
  })

  it("finds the Moon half lit at its first quarter", () => {
    // First quarter of 2024-08-12 15:19 UTC.
    const moon = SkyBodyAspects.of("Moon", new Date("2024-08-12T15:19:00Z"), paris)
    expect(moon.moonPhase).toBe("firstQuarter")
    expect(moon.illuminatedFraction!).toBeCloseTo(0.5, 1)
  })

  it("gives the Sun its half degree and no share lit, and Venus a crescent near inferior conjunction", () => {
    const sun = SkyBodyAspects.of("Sun", new Date("2024-01-03T12:00:00Z"), paris)
    expect(sun.illuminatedFraction).toBeUndefined()
    // Perihelion: the widest the Sun gets, 32.5′.
    expect(sun.diameterDeg).toBeCloseTo(0.542, 2)
    // Inferior conjunction of 2023-08-13: a thin, wide crescent (about a minute of arc).
    const venus = SkyBodyAspects.of("Venus", new Date("2023-08-05T12:00:00Z"), paris)
    expect(venus.illuminatedFraction!).toBeLessThan(0.05)
    expect(venus.diameterDeg * 3600).toBeGreaterThan(55)
    expect(venus.diameterDeg * 3600).toBeLessThan(65)
  })
})

describe("SkyBodyTooltip", () => {
  const texts = sceneNames_fr.skyBodyTooltip
  const point = (azimuthDeg: number) => Compass.point(azimuthDeg, sceneNames_fr.compassPoints)

  it("says the Moon's phase, its lit share, its height, azimuth and size", () => {
    const text = SkyBodyTooltip.detail("Lune", { altitudeDeg: 23.4, azimuthDeg: 134.2, diameterDeg: 0.523, illuminatedFraction: 0.52, moonPhase: "firstQuarter" }, texts, point, "fr")
    expect(text).toBe("Lune (premier quartier), 52 % du disque éclairé — 23° au-dessus de l'horizon, azimut 134° (SE), 0,52° de diamètre")
  })

  it("says a planet's size in seconds of arc, its lit share only where it is not a full disc, and a body below the horizontal", () => {
    expect(SkyBodyTooltip.detail("Jupiter", { altitudeDeg: 40, azimuthDeg: 180, diameterDeg: 45 / 3600, illuminatedFraction: 0.995 }, texts, point, "fr"))
      .toBe("Jupiter — 40° au-dessus de l'horizon, azimut 180° (S), 45″ de diamètre")
    expect(SkyBodyTooltip.detail("Vénus", { altitudeDeg: -2.36, azimuthDeg: 290, diameterDeg: 30 / 3600, illuminatedFraction: 0.48 }, texts, point, "fr"))
      .toBe("Vénus, 48 % du disque éclairé — 2,4° sous l'horizontale, azimut 290° (ONO), 30″ de diamètre")
  })
})
