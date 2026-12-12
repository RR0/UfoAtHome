/**
 * What a kite is: how big its sail is, what it weighs, how the wind lifts and pushes it, and how it looks, as the flight computes it (see
 * KiteFlight) and the models of scripts/build-kites.ts draw it.
 *
 * A kite is held by its line against the wind: the air going past it lifts it (L = ½ρV²·A·CL, upwards) and pushes it downwind
 * (D = ½ρV²·A·CD), its weight pulls it down, and its line pulls it back towards whoever holds it. Where these balance is where it flies:
 * the steeper the more it lifts for what it is pushed, its lift over its drag (CL/CD), and the lower the heavier it and its line are. Under
 * some wind it no longer lifts its own weight and comes down.
 *
 * Its coefficients are those of its sail at the angle its bridle sets it to the wind (`angleOfAttackDeg`), taken as they are whatever the
 * wind: a kite's bridle keeps that angle nearly as it is as the wind changes. The figures below are of common kites, after makers' listings
 * for the sizes and weights; its coefficients are SUPPOSED, of the order of those NASA Glenn's "Beginner's Guide to Kites" and its
 * KiteModeler give a flat or a bowed sail, and chosen so that each flies at the angle such kites are seen flying at (a diamond some 50°, a
 * delta 60 to 70°, a box kite some 45°) and comes down under the wind kite fliers give for it. A recording changes any of them (see
 * KiteFlightJson.kite).
 */
export interface KiteType {
  id: KiteTypeId
  /** The model of the catalogue it is drawn as (public/models/index.json). */
  modelId: string
  /** How wide it is across the wind, m, spars included. */
  spanM: number
  /** How long its sail is from its nose to its tail along its keel, m (a box kite: from its front cell to its back one). */
  lengthM: number
  /** How long the tail it trails is, m: part of what is drawn, nothing of what flies it (its drag is in `dragCoefficient`). None when absent. */
  tailM?: number
  /** How thick it is, m: a box kite's cells, a flat kite's spars. */
  depthM: number
  /** The area of its lifting surfaces, m². */
  areaM2: number
  /** What it weighs, kg: sail, spars, bridle and tail. */
  massKg: number
  /** Its lift coefficient over `areaM2`, at the angle its bridle sets it to the wind. */
  liftCoefficient: number
  /** Its drag coefficient over `areaM2`, its tail's drag included. */
  dragCoefficient: number
  /** The angle its sail makes with the wind, degrees, nose up: what it is drawn at. */
  angleOfAttackDeg: number
  /**
   * How far it strays to either side of downwind, degrees: the spread of its wandering across the wind, gusts apart. A delta weaves; a
   * diamond with its long tail holds still. SUPPOSED.
   */
  wanderDeg: number
  /** How long one of its strays lasts, s. SUPPOSED. */
  wanderS: number
  /** Its sail's colour, CSS. */
  color: string
  /** Its tail's, CSS. Its sail's when absent. */
  tailColor?: string
  /** How much of the light on it its sail sends back, 0-1. */
  albedo: number
  /** A polished sail sends back what it faces (see BodyAppearance.finish): a Circoflex's Mylar. Matt when absent. */
  finish?: "matt" | "mirror"
  /** The column of RR0's version of Poher's matrix it is assessed as (see InterpretationKind.phenomenon). */
  phenomenon: string
}

export type KiteTypeId = "diamond" | "delta" | "box" | "circoflex"

/** The kites a recording can name (see KiteFlightJson.kite). */
export class KiteTypes {
  static readonly ALL: readonly KiteType[] = [
    {
      // A diamond ("Eddy") kite: two crossed spars, a bowed sail, a long tail that keeps it still.
      id: "diamond", modelId: "ufoathome-kite-diamond", spanM: 0.91, lengthM: 1.1, tailM: 2.5, depthM: 0.07, areaM2: 0.5, massKg: 0.12,
      liftCoefficient: 0.8, dragCoefficient: 0.45, angleOfAttackDeg: 25, wanderDeg: 4, wanderS: 4, color: "#d8263a", tailColor: "#f2c12e",
      albedo: 0.35, phenomenon: "Kite"
    },
    {
      // A delta: a triangle of sail on a spine and two leading edges, a keel under it; it flies high and weaves.
      id: "delta", modelId: "ufoathome-kite-delta", spanM: 1.81, lengthM: 0.91, depthM: 0.25, areaM2: 0.8, massKg: 0.15,
      liftCoefficient: 0.9, dragCoefficient: 0.3, angleOfAttackDeg: 18, wanderDeg: 8, wanderS: 3, color: "#2a6fd6", albedo: 0.35,
      phenomenon: "Kite"
    },
    {
      // A box kite (Hargrave's cellular kite): two square cells of sail on four longerons, open front and back.
      id: "box", modelId: "ufoathome-kite-box", spanM: 0.77, lengthM: 1.0, depthM: 0.77, areaM2: 1.0, massKg: 0.35,
      liftCoefficient: 0.7, dragCoefficient: 0.5, angleOfAttackDeg: 20, wanderDeg: 5, wanderS: 4, color: "#f2ece0", albedo: 0.55,
      phenomenon: "Kite"
    },
    {
      // A Circoflex (Helmut Schieffer and Ton Oostveen, shown at Dieppe in 1996): a ring of Mylar a few metres across, an open cylinder
      // along the wind held round by a batten in its leading edge, on a bridle of many strands. It hangs nearly still, quivering in the
      // gusts, its crumpled film glinting (meprises-du-ciel.fr, "Cerfs-volants"). Its figures are SUPPOSED, a ring wing's lift taken over
      // twice its diameter times its depth.
      id: "circoflex", modelId: "ufoathome-kite-circoflex", spanM: 2.5, lengthM: 0.6, depthM: 2.5, areaM2: 3.0, massKg: 0.45,
      liftCoefficient: 0.5, dragCoefficient: 0.35, angleOfAttackDeg: 15, wanderDeg: 2, wanderS: 6, color: "#e8e8ec", albedo: 0.7,
      finish: "mirror", phenomenon: "Kite"
    }
  ]

  static byId(id: string | undefined): KiteType | undefined {
    return KiteTypes.ALL.find(type => type.id === id)
  }
}
