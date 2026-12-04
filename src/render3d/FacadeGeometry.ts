import { BufferGeometry, Float32BufferAttribute } from "three"
import { FacadeTexture } from "./FacadeTexture.js"
import type { FacadeWindow, FacadeWindowPlace } from "../engine/model/Decor.js"
import { FacadeLayout, FacadeWindows } from "../engine/model/FacadeLayout.js"

/**
 * A window of a facade as a source of light (see DecorSystem.windowCandela): the middle of its glass and the way it looks out, in the building's
 * frame, the area of its glass, and the rank and the state its tile has in the attributes the shader reads, so that what lights the street is
 * the window the street sees lit.
 */
export interface FacadeWindowSource {
  readonly x: number
  readonly y: number
  readonly z: number
  /** Out of the wall, a unit vector on the ground plane: [east-west, north-south] as the frame has them. */
  readonly outward: readonly [number, number]
  readonly areaM2: number
  /** See FacadeGeometry's rank: stretched afterwards for a place closed at night (see DecorSystem.buildFacade). */
  rank: number
  readonly light: readonly [number, number, number]
  readonly cover: readonly [number, number, number]
  /** The window the witness stands at: its room is lit from it (see DecorSystem.roomLight). */
  readonly witness: boolean
}

/**
 * The walls of a building at its real size: four faces, each cut into bays of about three metres and into floors of about three, every bay
 * mapped to a variant of the facade picture (see FacadeTexture), so that a house of any size has windows the size of windows. A door is on the
 * ground floor of the front face, in the middle bay; the other faces have windows only. The top is plain: the roof covers it, or it is the flat roof.
 *
 * Each window has a rank, from 0 up to 1, the same every time for the same building: at night it is lit when the share of the windows that are lit
 * exceeds its rank, so that the ones lit at midnight are still lit at nine in the evening, and a building does not change its mind (a door or a plain
 * wall has a rank of 2, which no share reaches).
 *
 * Built at the size it is drawn at and never stretched afterwards (a stretched window is a different window), the way a roof is.
 *
 * Each window also carries what the recording states of it (see DecorFacade.windows), as two attributes the facade's shader reads (see
 * DecorSystem.buildFacade): `windowLight` (lit or dark whatever the hour, how bright, what colour) and `windowCover` (curtains, shutters, open).
 * Every window of a building is one draw whatever is stated of it: a state is a number per corner, not an object per window.
 *
 * The window a witness stands at is cut out of the wall (see `cut`): its glass is a hole, through which they see out and the street sees in.
 *
 * The openings are those of its kind (see DecorFacade.openings): a house's, an old building's tall windows on storeys as high as it states, or a church's
 * bays, six metres apart in tiers of about ten, every other tier from the top (a tower is bare stone below its belfry), with no door and nothing lit.
 */
export class FacadeGeometry {
  /** A number from 0 up to 1 that is the same for the same two, and unlike the one beside it: which windows are lit does not change between two looks. */
  private static hash(seed: number, index: number): number {
    const value = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453
    return value - Math.floor(value)
  }

  /** `windowLight.x`: as the hour has it, lit whatever the hour, dark whatever the hour. */
  static readonly LIT_BY_HOUR = 0
  static readonly LIT_ON = 1
  static readonly LIT_OFF = -1
  /** `windowLight.y`: how bright, against the mean of a town's windows; 0 is the variety of the renderer (see DecorSystem.WINDOW_LEVEL_VARIETY_GLSL). */
  static readonly LEVELS: Readonly<Record<"dim" | "normal" | "bright", number>> = { dim: 0.35, normal: 1, bright: 2 }
  /** `windowLight.z`: the lamp's colour, 0 the variety of the renderer. */
  static readonly TINTS: Readonly<Record<"warm" | "cold", number>> = { warm: 1, cold: 2 }
  /** `windowCover.x`: the curtains, -1 the renderer's assumption. */
  static readonly CURTAINS: Readonly<Record<"none" | "sheer" | "opaque", number>> = { none: 0, sheer: 1, opaque: 2 }
  static readonly CURTAINS_ASSUMED = -1

  /** The two attributes of a window, from what the recording states of it. */
  static stateOf(window: FacadeWindow | undefined): { light: [number, number, number], cover: [number, number, number] } {
    const lit = window?.lit === undefined ? FacadeGeometry.LIT_BY_HOUR : window.lit ? FacadeGeometry.LIT_ON : FacadeGeometry.LIT_OFF
    const level = window?.light?.level ? FacadeGeometry.LEVELS[window.light.level] : 0
    const tint = window?.light?.tint ? FacadeGeometry.TINTS[window.light.tint] : 0
    const curtains = window?.curtains ? FacadeGeometry.CURTAINS[window.curtains] : FacadeGeometry.CURTAINS_ASSUMED
    return { light: [lit, level, tint], cover: [curtains, window?.shutters === "closed" ? 1 : 0, window?.open ? 1 : 0] }
  }

  static build(widthM: number, lengthM: number, heightM: number, openings = true, seed = 0, kind?: "tall" | "lancet", storeyM: number = FacadeTexture.FLOOR_M,
    windows?: readonly FacadeWindow[], cut?: FacadeWindowPlace): BufferGeometry {
    const positions: number[] = []
    const uvs: number[] = []
    const ranks: number[] = []
    const lights: number[] = []
    const covers: number[] = []
    const sources: FacadeWindowSource[] = []
    const lancet = kind === "lancet"
    const layout = new FacadeLayout(widthM, lengthM, heightM, lancet, storeyM)
    const floor = layout.floorM
    const levels = layout.levels
    const hole = cut && layout.clamp(cut)
    // A window's rank follows its tile's place on the walls, not what was drawn before it: cutting the witness's window open, which draws
    // more there, must not change which of the others are lit. 18 is the floats of one tile's two triangles, as the rank first counted them.
    let tileIndex = 0
    for (const faceName of FacadeLayout.FACES) {
      const { start, direction } = layout.frameOf(faceName)
      const { bays, bayM: bay } = layout.faces[faceName]
      const front = faceName === "front"
      for (let level = 0; level < levels; level++) {
        for (let at = 0; at < bays; at++) {
          const place = { face: faceName, floor: level, bay: at + 1 }
          const cutHere = hole !== undefined && FacadeWindows.same(hole, place)
          const door = front && level === 0 && at === Math.floor((bays - 1) / 2)
          const drawn = !openings ? FacadeTexture.PLAIN
            : lancet ? ((levels - 1 - level) % 2 === 0 ? FacadeTexture.LANCET : FacadeTexture.PLAIN)
              : door ? FacadeTexture.GROUND_DOOR
                : kind === "tall" ? FacadeTexture.TALL
                  : level > 0 ? FacadeTexture.UPPER : FacadeTexture.GROUND_WINDOW
          // The window a witness stands at is a window, whatever the wall had there: a door, a bare wall.
          const tile = cutHere && !FacadeTexture.isWindow(drawn) ? (kind === "tall" ? FacadeTexture.TALL : level > 0 ? FacadeTexture.UPPER : FacadeTexture.GROUND_WINDOW) : drawn
          // The window is lit when the share of the lit ones reaches its rank (see DecorSystem): a door, a plain wall, a church's glass are never.
          const rank = FacadeTexture.isWindow(tile) ? FacadeGeometry.hash(seed, tileIndex * 18) : 2
          tileIndex++
          const state = FacadeGeometry.stateOf(FacadeTexture.isWindow(tile) ? FacadeWindows.find(windows, place) : undefined)
          if (FacadeTexture.isWindow(tile) && rank < 2) {
            const glass = FacadeTexture.glassOf(tile)
            const across = bay * (at + (glass.u0 + glass.u1) / 2)
            const { outward } = layout.frameOf(faceName)
            sources.push({
              x: start[0] + direction[0] * across, y: (level + (glass.v0 + glass.v1) / 2) * floor, z: start[1] + direction[1] * across, outward,
              areaM2: (glass.u1 - glass.u0) * bay * (glass.v1 - glass.v0) * floor, rank, light: state.light, cover: state.cover, witness: cutHere
            })
          }
          const u0 = tile / FacadeTexture.TILES + 0.002
          const u1 = (tile + 1) / FacadeTexture.TILES - 0.002
          /** A rectangle of the tile, from (a0, b0) to (a1, b1) across and up it as fractions, at its place on the wall and in the picture. */
          const quad = (a0: number, b0: number, a1: number, b1: number): void => {
            if (a1 <= a0 || b1 <= b0) return
            const x0 = start[0] + direction[0] * bay * (at + a0)
            const z0 = start[1] + direction[1] * bay * (at + a0)
            const x1 = start[0] + direction[0] * bay * (at + a1)
            const z1 = start[1] + direction[1] * bay * (at + a1)
            const y0 = (level + b0) * floor
            const y1 = (level + b1) * floor
            const ua = u0 + (u1 - u0) * a0
            const ub = u0 + (u1 - u0) * a1
            const va = 0.002 + 0.996 * b0
            const vb = 0.002 + 0.996 * b1
            positions.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0)
            uvs.push(ua, va, ub, va, ub, vb, ua, va, ub, vb, ua, vb)
            for (let corner = 0; corner < 6; corner++) {
              ranks.push(rank)
              lights.push(...state.light)
              covers.push(...state.cover)
            }
          }
          if (cutHere) {
            // The wall round the glass: under the sill, over the head, and either side of it.
            const glass = FacadeTexture.glassOf(tile)
            quad(0, 0, 1, glass.v0)
            quad(0, glass.v1, 1, 1)
            quad(0, glass.v0, glass.u0, glass.v1)
            quad(glass.u1, glass.v0, 1, glass.v1)
          } else quad(0, 0, 1, 1)
        }
      }
    }
    // The top, at the height of the walls, plain.
    const halfWidth = widthM / 2
    const halfLength = lengthM / 2
    const plain = FacadeTexture.PLAIN / FacadeTexture.TILES + 0.01
    positions.push(-halfWidth, heightM, -halfLength, -halfWidth, heightM, halfLength, halfWidth, heightM, halfLength,
      -halfWidth, heightM, -halfLength, halfWidth, heightM, halfLength, halfWidth, heightM, -halfLength)
    const none = FacadeGeometry.stateOf(undefined)
    for (let i = 0; i < 6; i++) { uvs.push(plain, 0.5); ranks.push(2); lights.push(...none.light); covers.push(...none.cover) }
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
    geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2))
    geometry.setAttribute("litRank", new Float32BufferAttribute(ranks, 1))
    geometry.setAttribute("windowLight", new Float32BufferAttribute(lights, 3))
    geometry.setAttribute("windowCover", new Float32BufferAttribute(covers, 3))
    geometry.computeVertexNormals()
    geometry.userData.windows = sources
    return geometry
  }
}
