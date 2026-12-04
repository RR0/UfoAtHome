import type { DecorObject, FacadeFace, FacadeWindow, FacadeWindowLight, FacadeWindowPlace } from "./Decor.js"

/** One face of a facade: how long it is and how many bays it is cut into. */
export interface FacadeFaceLayout {
  lengthM: number
  bays: number
  bayM: number
}

/**
 * How the walls of a building are cut into faces, floors and bays (see FacadeGeometry, which draws them, and FacadeWindowPlace, which names a
 * window by them): a bay of about three metres along each face, as many floors as the walls' height holds storeys.
 *
 * Kept apart from the drawing so that a window can be named, found and bounded where nothing is drawn: by the editor, which offers the floors and
 * the bays a building has, and by the renderer, which has to put the witness at the window they stand at.
 *
 * In the building's own frame, before its heading turns it: the front at -z, faces -z; behind at +z; left at -x; right at +x. Along each face the
 * bays run from the left of someone outside facing it.
 */
export class FacadeLayout {

  static readonly FACES: readonly FacadeFace[] = ["front", "behind", "left", "right"]

  /** A bay of a house: about three metres (see FacadeTexture.BAY_M). */
  static readonly BAY_M = 3
  /** A storey of a house, where none is stated (see DecorFacade.storeyM). */
  static readonly STOREY_M = 3
  /** A church's bays and tiers (see DecorFacade.openings "lancet"). */
  static readonly LANCET_BAY_M = 6
  static readonly LANCET_TIER_M = 10

  /** Where each face starts and which way it runs on the ground (x, z), and which way it looks out. */
  private static readonly FRAMES: Record<FacadeFace, { start: (halfWidth: number, halfLength: number) => [number, number], direction: [number, number], outward: [number, number] }> = {
    front: { start: (hw, hl) => [hw, -hl], direction: [-1, 0], outward: [0, -1] },
    behind: { start: (hw, hl) => [-hw, hl], direction: [1, 0], outward: [0, 1] },
    left: { start: (hw, hl) => [-hw, -hl], direction: [0, 1], outward: [-1, 0] },
    right: { start: (hw, hl) => [hw, hl], direction: [0, -1], outward: [1, 0] }
  }

  readonly levels: number
  readonly floorM: number
  readonly faces: Readonly<Record<FacadeFace, FacadeFaceLayout>>

  constructor(readonly widthM: number, readonly lengthM: number, readonly heightM: number, lancet = false, storeyM: number = FacadeLayout.STOREY_M) {
    this.levels = Math.max(1, Math.round(heightM / (lancet ? FacadeLayout.LANCET_TIER_M : Math.max(storeyM, 1))))
    this.floorM = heightM / this.levels
    const bayM = lancet ? FacadeLayout.LANCET_BAY_M : FacadeLayout.BAY_M
    const face = (length: number): FacadeFaceLayout => {
      const bays = Math.max(1, Math.round(length / bayM))
      return { lengthM: length, bays, bayM: length / bays }
    }
    this.faces = { front: face(widthM), behind: face(widthM), left: face(lengthM), right: face(lengthM) }
  }

  /** Where a face starts on the ground, which way its bays run, and which way it looks out. */
  frameOf(face: FacadeFace): { start: [number, number], direction: [number, number], outward: [number, number] } {
    const frame = FacadeLayout.FRAMES[face]
    return { start: frame.start(this.widthM / 2, this.lengthM / 2), direction: frame.direction, outward: frame.outward }
  }

  /** The place, brought within the facade: a floor it has, a bay its face has. */
  clamp(place: FacadeWindowPlace): FacadeWindowPlace {
    const bays = this.faces[place.face].bays
    return {
      face: place.face,
      floor: Math.min(Math.max(Math.round(place.floor), 0), this.levels - 1),
      bay: Math.min(Math.max(Math.round(place.bay), 1), bays)
    }
  }

  /** The middle bay of a face: where a witness who says no bay stands. */
  middleBay(face: FacadeFace): number {
    return Math.floor((this.faces[face].bays - 1) / 2) + 1
  }

  /** The middle of a bay on the wall, at the foot of its floor: (x, z) on the ground, y its floor's. */
  footOf(place: FacadeWindowPlace): { x: number, y: number, z: number } {
    const { face, floor, bay } = this.clamp(place)
    const { start, direction } = this.frameOf(face)
    const along = (bay - 0.5) * this.faces[face].bayM
    return { x: start[0] + direction[0] * along, y: floor * this.floorM, z: start[1] + direction[1] * along }
  }

  /** The window at a point of the walls, in the building's frame: the face it is nearest, the floor and the bay it is in. */
  placeAt(x: number, y: number, z: number): FacadeWindowPlace {
    const fromSide = this.widthM / 2 - Math.abs(x)
    const fromEnd = this.lengthM / 2 - Math.abs(z)
    const face: FacadeFace = fromEnd <= fromSide ? (z < 0 ? "front" : "behind") : (x < 0 ? "left" : "right")
    const { start, direction } = this.frameOf(face)
    const along = (x - start[0]) * direction[0] + (z - start[1]) * direction[1]
    return this.clamp({ face, floor: Math.floor(y / this.floorM), bay: Math.floor(along / this.faces[face].bayM) + 1 })
  }

  /**
   * Whether a point of the walls is on the window of its bay, not on the wall round it: within `glass` (the share of the bay across, centred in it,
   * and of the storey up, from its floor), widened by `margin` of each for the frame.
   */
  onWindow(x: number, y: number, z: number, glass: { u0: number, u1: number, v0: number, v1: number }, margin = 0.08): boolean {
    const place = this.placeAt(x, y, z)
    const { start, direction } = this.frameOf(place.face)
    const along = (x - start[0]) * direction[0] + (z - start[1]) * direction[1]
    const across = along / this.faces[place.face].bayM - (place.bay - 0.5)
    const up = y / this.floorM - place.floor
    return Math.abs(across) <= (glass.u1 - glass.u0) / 2 + margin && up >= glass.v0 - margin && up <= glass.v1 + margin
  }
}

/**
 * The windows a facade states (see DecorFacade.windows): found by their place, and edited one at a time through a view of the building that
 * carries the one being edited as `window`, the way the editor's generic form edits any object (see ParameterForm).
 */
export class FacadeWindows {

  static same(a: FacadeWindowPlace, b: FacadeWindowPlace): boolean {
    return a.face === b.face && a.floor === b.floor && a.bay === b.bay
  }

  /** The window stated at a place, if any. */
  static find(windows: readonly FacadeWindow[] | undefined, place: FacadeWindowPlace): FacadeWindow | undefined {
    return windows?.find(window => FacadeWindows.same(window, place))
  }

  /** Whether a window states anything besides its place: one that does not is as the renderer assumes it, and is not kept. */
  static states(window: FacadeWindow): boolean {
    const light = window.light
    return window.open !== undefined || window.shutters !== undefined || window.curtains !== undefined || window.lit !== undefined
      || (light !== undefined && (light.level !== undefined || light.tint !== undefined))
  }

  /** The windows with this one put in place of the one at its place, or that one taken away when this one states nothing. */
  static with(windows: readonly FacadeWindow[] | undefined, window: FacadeWindow): FacadeWindow[] | undefined {
    const light = window.light && (window.light.level !== undefined || window.light.tint !== undefined) ? { ...window.light } : undefined
    const kept: FacadeWindow = { face: window.face, floor: window.floor, bay: window.bay }
    // Closed, with its shutters open, is what a window is when nothing is said of it: saying so states nothing.
    if (window.open) kept.open = true
    if (window.shutters === "closed") kept.shutters = "closed"
    if (window.curtains !== undefined) kept.curtains = window.curtains
    if (window.lit !== undefined) kept.lit = window.lit
    if (light) kept.light = light
    const others = (windows ?? []).filter(other => !FacadeWindows.same(other, window))
    const all = FacadeWindows.states(kept) ? [...others, kept] : others
    all.sort((a, b) => FacadeLayout.FACES.indexOf(a.face) - FacadeLayout.FACES.indexOf(b.face) || a.floor - b.floor || a.bay - b.bay)
    return all.length > 0 ? all : undefined
  }
}

/** A window as the editor's fields show it (see DecorParameterSets.interior): its lamp a choice ("on", "off", or as the hour has it), not a switch. */
export interface FacadeWindowFields extends FacadeWindowPlace {
  open?: boolean
  shutters?: "open" | "closed"
  curtains?: "none" | "sheer" | "opaque"
  lamp?: "on" | "off"
  light?: FacadeWindowLight
}

/**
 * A building as the editor edits it: the object, with the window on show as `window` (see FacadeWindowFields). An edit of the window's place moves
 * what is on show to another window and changes nothing of the building; an edit of its state is written into the facade's windows (see
 * FacadeWindows.with), where a window that is back to what the renderer assumes is taken away.
 */
export class FacadeWindowView {

  static of<T extends DecorObject>(decor: T, place: FacadeWindowPlace): T & { window: FacadeWindowFields } {
    const stated = FacadeWindows.find(decor.facade?.windows, place)
    const window: FacadeWindowFields = { face: place.face, floor: place.floor, bay: place.bay }
    if (stated?.open !== undefined) window.open = stated.open
    if (stated?.shutters !== undefined) window.shutters = stated.shutters
    if (stated?.curtains !== undefined) window.curtains = stated.curtains
    if (stated?.lit !== undefined) window.lamp = stated.lit ? "on" : "off"
    if (stated?.light) window.light = { ...stated.light }
    return { ...decor, window }
  }

  /** The building the edited view stands for, and the window on show after the edit. */
  static applied(view: DecorObject & { window?: FacadeWindowFields }, before: FacadeWindowPlace): { decor: DecorObject, place: FacadeWindowPlace } {
    const { window: fields, ...decor } = view
    if (!fields) return { decor, place: before }
    const place: FacadeWindowPlace = { face: fields.face, floor: Number(fields.floor), bay: Number(fields.bay) }
    if (!FacadeWindows.same(place, before)) return { decor, place }
    const window: FacadeWindow = { ...place }
    if (fields.open !== undefined) window.open = fields.open
    if (fields.shutters !== undefined) window.shutters = fields.shutters
    if (fields.curtains !== undefined) window.curtains = fields.curtains
    if (fields.lamp !== undefined) window.lit = fields.lamp === "on"
    // How a lamp is lit says nothing of a window kept dark.
    if (fields.light && fields.lamp !== "off") window.light = { ...fields.light }
    const windows = FacadeWindows.with(decor.facade?.windows, window)
    const facade = { ...(decor.facade ?? {}) }
    if (windows) facade.windows = windows
    else delete facade.windows
    const next: DecorObject = { ...decor }
    if (Object.keys(facade).length > 0) next.facade = facade
    else delete next.facade
    return { decor: next, place }
  }
}
