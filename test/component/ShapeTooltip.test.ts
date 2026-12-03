import { describe, expect, it } from "vitest"
import { ShapeTooltip } from "../../src/component/ShapeTooltip.js"
import { sceneNames_fr } from "../../src/component/messages/SceneNames_fr.js"
import { Compass } from "../../src/engine/astronomy/Compass.js"

describe("ShapeTooltip", () => {
  const texts = sceneNames_fr.shapeTooltip
  const point = (azimuthDeg: number) => Compass.point(azimuthDeg, sceneNames_fr.compassPoints)
  const distance = (metres: number) => `${metres} m`

  it("says where a shape stands in the witness's sky and how big it looks", () => {
    expect(ShapeTooltip.detail("Forme 1", { aim: { altitudeDeg: 22.15, azimuthDeg: 185.1 }, widthDeg: 1.6, heightDeg: 0.5 }, texts, point, distance, "fr"))
      .toBe("Forme 1 — 22° au-dessus de l'horizon, azimut 185° (S), taille apparente 1,60° × 0,50°")
  })

  it("says one size for a round shape, seconds of arc for a point, and a shape below the horizontal", () => {
    expect(ShapeTooltip.detail("Lumière", { aim: { altitudeDeg: -1.24, azimuthDeg: 359.8 }, widthDeg: 20 / 3600, heightDeg: 20 / 3600 }, texts, point, distance, "fr"))
      .toBe("Lumière — 1,2° sous l'horizontale, azimut 0° (N), taille apparente 20″")
  })

  it("says how far the scene established it was, from one bound or both", () => {
    const view = { aim: { altitudeDeg: 5, azimuthDeg: 90 }, widthDeg: 0.5, heightDeg: 0.5 }
    expect(ShapeTooltip.detail("A", { ...view, distance: { minM: 65 } }, texts, point, distance, "fr")).toMatch(/, à plus de 65 m$/)
    expect(ShapeTooltip.detail("A", { ...view, distance: { maxM: 300 } }, texts, point, distance, "fr")).toMatch(/, à moins de 300 m$/)
    expect(ShapeTooltip.detail("A", { ...view, distance: { minM: 65, maxM: 300 } }, texts, point, distance, "fr")).toMatch(/, entre 65 m et 300 m$/)
    expect(ShapeTooltip.detail("A", { ...view, distance: {} }, texts, point, distance, "fr")).toMatch(/0,50°$/)
  })
})
