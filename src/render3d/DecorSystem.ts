import { TreeGroup } from "./TreeGroup.js"
import { SurfaceTile } from "./SurfaceTile.js"
import { RoadGrain } from "./RoadGrain.js"
import { GrassDetail } from "./terrain/GrassDetail.js"
import { Indicators } from "../engine/model/Indicators.js"
import { BackSide, Box3, DoubleSide, FrontSide, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Quaternion, SphereGeometry, Uint32BufferAttribute, Vector3 } from "three"
import { FigureSkeleton } from "./FigureSkeleton.js"
import { PosedPicking } from "./PosedPicking.js"
import { SkinnedMesh, type Material, type Object3D, type Side } from "three"
import type { ModelParameters } from "../engine/model/DecorTraits.js"
import { Boarding } from "../engine/place/Boarding.js"
import { DecorBase } from "../engine/model/DecorBase.js"
import { LightRigs } from "../engine/model/LightRig.js"
import type { DecorFacade, DecorKind, DecorLight, DecorObject, DecorSide, DecorSize, FacadeFace, FacadeWindow, FacadeWindowPlace, MeasuredDecorSize, StreetLampSpec } from "../engine/model/Decor.js"
import { FacadeLayout, FacadeWindows } from "../engine/model/FacadeLayout.js"
import type { SidePoint } from "../engine/place/RoofDodge.js"
import { CabinSky } from "./CabinSky.js"
import { CropPlants } from "./CropPlants.js"
import { canHoldObserver, DECOR_LAMP_CANDELA, decorModelOf, DEFAULT_BUILDING_FLOORS, lightOnFractionBetween, lightShareAt, lightStateAt } from "../engine/model/Decor.js"
import type { RgbColor } from "./skyColors.js"
import type { ModelCabin } from "./decor/DecorModelProvider.js"
import { BridgeGeometry } from "./BridgeGeometry.js"
import { RoofGeometry } from "./RoofGeometry.js"
import { StoneSurface } from "./StoneSurface.js"
import { FacadeGeometry, type FacadeWindowSource } from "./FacadeGeometry.js"
import { FacadeTexture } from "./FacadeTexture.js"
import { WireGeometry } from "./WireGeometry.js"
import { DryStoneWall } from "./DryStoneWall.js"
import { ShipGeometry } from "./ShipGeometry.js"
import { StreetFurnitureGeometry } from "./StreetFurnitureGeometry.js"
import { TrafficSignals } from "../engine/model/LightRig.js"
import { LampMark } from "./colorSpace.js"
import { LampColour } from "./LampColour.js"
import { ModelWindows } from "./ModelWindows.js"

const DEG_TO_RAD = Math.PI / 180

/** Self-illuminated parts (a declared lamp) stay MeshBasicMaterial — a real light
 * source must read as bright regardless of how dark the surrounding night is, and must not itself
 * cast a shadow of its own glow. Everything else is MeshLambertMaterial, real-lit by
 * SceneRenderer's celestialLight/skyLight (see updateCelestialLight) so it actually receives real
 * shadows and self-shades — no more manual per-frame ambient-tint multiply (see this class's own
 * former applyLighting, removed once real lights replaced it). Stashed on userData so
 * SceneRenderer.addStreetlightLight can find a streetlight's own lamp-head mesh to place a real
 * PointLight at, without hardcoding which child index that is. */
interface DecorMeshUserData {
  emissive: boolean
  /** Set on a lamp built from DecorObject.lights — see DecorSystem.addLights. Lets setLights find
   * its own mesh again per tick, and keeps setLit (which re-tints every OTHER emissive part as one)
   * from repainting a navigation light the colour of a headlight. */
  lightId?: string
  /** The colour that lamp emits at full brightness, kept because setLights now DIMS it by the
   * fraction of an instant the lamp was lit — a material read back as its own base would fade a
   * little further every instant of a pose. */
  lightColor?: RgbColor
}

/** What of a window its light depends on. */
type LitWindow = Pick<FacadeWindowSource, "rank" | "light" | "cover" | "areaM2">

function addPart(group: Group, geometry: BufferGeometry, baseColor: RgbColor, y: number, emissive = false, glass?: RgbColor): Mesh {
  // A lamp behind a glass (a streetlight's globe, a car's headlight) is that glass, lit by the day like the column under it, and its light added
  // over it: a MeshBasicMaterial is only its light, so a lamp out by day was a black ball against the sky (see setLit).
  const material = emissive && glass
    ? new MeshLambertMaterial({ color: new Color(...glass), emissive: new Color(...baseColor) })
    : emissive ? new MeshBasicMaterial({ color: new Color(...baseColor) }) : new MeshLambertMaterial({ color: new Color(...baseColor) })
  const mesh = new Mesh(geometry, material)
  mesh.position.y = y
  mesh.userData = { emissive } satisfies DecorMeshUserData
  // A lamp/headlight casting a shadow of its own small bulb geometry back onto itself looks like a
  // rendering glitch, not a real effect — only non-emissive (actually opaque, physically-shadowed)
  // parts participate in the shadow system at all.
  mesh.castShadow = !emissive
  mesh.receiveShadow = !emissive
  group.add(mesh)
  return mesh
}

/** The modelled radius of a declared lamp, before setLights scales it for distance. */
const LAMP_RADIUS_M = 0.25
/**
 * The angular radius a lamp is never drawn smaller than: 0.115 degrees, so an ordinary navigation
 * light spreads to about 0.23 degrees across — under half the Moon — and a wingtip strobe (four
 * times the intensity, hence twice the radius) to about 0.46, roughly the Moon's own width.
 *
 * Raised from a third of this after the first real look at an aircraft: at cruising distance the
 * lamps came out under a pixel each, so turning the lights on changed nothing at all on screen.
 * That is not fidelity — a strobe at five kilometres is unmistakable in life, because what reaches
 * the eye is its bloom and not its bulb, and a bulb rendered true to size reaches nobody. Tuned by
 * eye against what a bright point really spreads to at night; the air between dims it with
 * distance and haze like everything else real in the scene (see AerialFog).
 *
 * The SAME size for every lamp, whatever it emits: this is the size of a bloom the optics make, not
 * of a bulb, and a brighter lamp is brighter rather than bigger (see LAMP_CANDELA). It used to
 * grow with intensity, which put a strobe's whole difference into its area — and on a pose that
 * spread its light instead of concentrating it, so the dots a strobe is supposed to leave came out
 * fainter than the line the steady lamps draw, which is the opposite of every such photograph.
 */
const LAMP_MIN_ANGULAR_RADIUS_RAD = 0.002

/**
 * What a declared lamp of intensity 1 gives out, candela: an aircraft's navigation light is about a
 * hundred, and DecorLight.intensity is a ratio of peak candela — a position light some tenths of
 * one, an anticollision beacon a few, a wingtip strobe a couple of dozen.
 *
 * A lamp is drawn as its light spread over the disc drawn for it (see LAMP_MIN_ANGULAR_RADIUS_RAD):
 * its intensity over that disc's area is its luminance, relative like every light in the scene. On
 * a POSE a lamp crossing the frame lays that light over hundreds of pixels, each receiving its
 * share — the trail an aircraft leaves in the Gennevilliers photograph — and on an ordinary frame
 * the eye's response, which keeps a colour's hue, shows a red light red however bright it burns.
 */
const LAMP_CANDELA = DECOR_LAMP_CANDELA
/**
 * The most a lamp's brightest channel is drawn at, in the scene's relative units. The picture is held in half floats, which stop at 65 504; a
 * 300 cd lens of ten centimetres, to an eye adapted to the night, is some ten million, so its weak channels overflowed with its strong one and a
 * red light came out yellow, a green one cyan. Thirty thousand times the eye's semi-saturation is white for anything but a lamp, and a
 * lamp keeps its colour there (see LampMark).
 */
const LAMP_MAX_RELATIVE = 30000
/** A streetlamp's head: a ten-thousand-lumen road lamp, some 1 500 candela, from a globe of the
 * lamp head's size. */
const STREETLIGHT_HEAD_CANDELA = 1500
const STREETLIGHT_HEAD_RADIUS_M = 0.25
/** A car's headlamp seen off its beam, where a observer beside the road stands: a thousand candela
 * (twenty times that straight down the beam), from a lamp of the headlight's size. */
const HEADLIGHT_CANDELA = 1000
const HEADLIGHT_RADIUS_M = 0.15

/** `#rrggbb` to the linear 0-1 triple every material here takes. Falls back to white rather than throwing:
 * a lamp of an unparseable colour should still light up. */
function hexToRgb(hex: string): RgbColor {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match) return [1, 1, 1]
  const value = parseInt(match[1], 16)
  // A CSS colour is sRGB, and the scene's light is linear: taken as it is, the 0x1e of a traffic light's red was a green of 12 % instead of 1 %,
  // and the red came out orange.
  const linear = (byte: number): number => {
    const c = byte / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return [linear((value >> 16) & 0xff), linear((value >> 8) & 0xff), linear(value & 0xff)]
}

/** What a streetlight's globe gives back of the day that falls on it, out or lit: a frosted glass, pale grey. */
const LAMP_GLASS_ALBEDO: RgbColor = [0.62, 0.62, 0.6]
const LIT_LAMP_COLOR: RgbColor = [1, 0.85, 0.5]
/** The same of a car's headlight: a clear glass over a reflector, darker. */
const HEADLIGHT_GLASS_ALBEDO: RgbColor = [0.25, 0.25, 0.25]
const LIT_HEADLIGHT_COLOR: RgbColor = [1, 0.97, 0.85]

/** No entry at all for a side gets no mesh — a plain, unremarkable stretch of wall, not a distinct
 * patch stuck onto it (an earlier version always rendered a pane there regardless of state, which
 * read as a bricked-up window rather than a genuinely windowless wall — see this project's own
 * memory notes). A PRESENT entry always gets one real glass-tinted 3D box pane, with the material's
 * own `opacity` driven directly by DecorObject.windows' 0-100 value — 0 renders fully transparent
 * (genuinely invisible, not a solid color that merely reads as "dark" — an earlier "open" state
 * used an opaque near-black color instead of real transparency, which looked like a physically
 * blocked-up window rather than an opening, see this project's own memory notes), 100 fully
 * opaque. Sits WINDOW_MARGIN proud of the body's own face to avoid z-fighting with it; a real 3D
 * box with actual thickness, so it reads correctly from the room's own interior too (see addRoom
 * below), no extra double-sided material needed. */
const WINDOW_COLOR: RgbColor = [0.55, 0.68, 0.72]
/** How much of its own colour a pane keeps: it darkens what is behind it, it does not light it. */
const PANE_DARKNESS = 0.12
const WINDOW_MARGIN = 0.03
const WINDOW_THICKNESS = 0.05

/** Rotation.y that makes buildObserver's own "nose" (see its own doc comment — points -Z by
 * default) face outward through the given side of the object it's placed inside, matching the
 * front=-Z/behind=+Z/right=+X/left=-X convention buildVehicle's own body/headlights already use.
 * The 4 vehicle-only corners share their plain left/right counterpart's own yaw — looking out the
 * left side of a car faces the same -X direction whether you're in the front or rear seat, only
 * WHERE along the cabin you're sitting differs (see sideOffset). */
const SIDE_YAW_RAD: Record<DecorSide, number> = {
  front: 0,
  behind: Math.PI,
  left: Math.PI / 2,
  right: -Math.PI / 2,
  "front-left": Math.PI / 2,
  "behind-left": Math.PI / 2,
  "front-right": -Math.PI / 2,
  "behind-right": -Math.PI / 2
}

function windowOpacityPercent(windows: DecorObject["windows"], side: DecorSide): number | undefined {
  return windows?.[side]
}

function addWindowPane(group: Group, sizeX: number, sizeY: number, sizeZ: number, x: number, y: number, z: number, opacityPercent: number | undefined): void {
  if (opacityPercent === undefined) return
  // Unlit, and dark: glass takes light out of what is behind it (a few per cent, grey) and adds next
  // to none of its own. A lit pale pane mixed in a share of the Sun's whole illumination, so a 12 %
  // pane veiled the view like frosted plastic, the more so the more the sun faced it.
  const material = new MeshBasicMaterial({ color: new Color(...WINDOW_COLOR).multiplyScalar(PANE_DARKNESS), transparent: true, opacity: opacityPercent / 100,
    depthWrite: false })
  const mesh = new Mesh(new BoxGeometry(sizeX, sizeY, sizeZ), material)
  mesh.position.set(x, y, z)
  // After the relief (renderOrder 1, itself transparent) and before the flame and the clouds. A pane
  // that wrote its depth, drawn before the relief, hid everything behind it from the relief: the
  // ground was simply never drawn there, and the window showed only the sky shading down to the
  // bottom of the frame, which read as frosted glass.
  mesh.renderOrder = 2
  group.add(mesh)
}

const ROOM_PANEL_THICKNESS = 0.05

/** The inside of a room the witness is in, in its own frame (see DecorSystem.describeRoom). */
export interface RoomBox {
  min: [number, number, number]
  max: [number, number, number]
}

/** A window of a room the witness is in, in the room's frame (see DecorSystem.describeRoom). */
export interface RoomPane {
  center: [number, number, number]
  /** Out of the room. */
  normal: [number, number, number]
  /** Half its width and half its height, along the glass. */
  u: [number, number, number]
  v: [number, number, number]
  /** Whether glass closes it, which gives the room back. */
  glazed: boolean
}
const ROOM_WALL_COLOR: RgbColor = [0.6, 0.58, 0.53]
const ROOM_FLOOR_CEILING_COLOR: RgbColor = [0.5, 0.5, 0.48]

/** What a room's walls, floor and ceiling are painted, which is what they give back of its lamps, and in its windows' glass. */
interface RoomColors {
  wall: RgbColor
  floor: RgbColor
  ceiling: RgbColor
}

const HOUSE_ROOM_COLORS: RoomColors = { wall: ROOM_WALL_COLOR, floor: ROOM_FLOOR_CEILING_COLOR, ceiling: ROOM_FLOOR_CEILING_COLOR }

/** A car's inside: dark door trims and carpet, a light headliner. Painted as a house's room, a lit cabin gave its whole box back in the windshield
 * as brightly as a lit room's walls. */
const CAR_CABIN_COLORS: RoomColors = { wall: [0.1, 0.1, 0.1], floor: [0.06, 0.06, 0.06], ceiling: [0.45, 0.44, 0.42] }

function addRoomPanel(group: Group, sizeX: number, sizeY: number, sizeZ: number, x: number, y: number, z: number, color: RgbColor, floor = false): void {
  // Lit by the lamps inside as a room's walls are (see DecorSystem.roomLitMaterial), and given back by its windows' glass (see
  // SceneRenderer.reflectRoom).
  const mesh = new Mesh(new BoxGeometry(sizeX, sizeY, sizeZ), DecorSystem.roomLitMaterial(color, BackSide))
  mesh.position.set(x, y, z)
  mesh.userData.reflected = true
  if (floor) mesh.userData.roomFloor = true
  group.add(mesh)
}

/** One window gap to leave in a room wall — `main` its size along the wall's own main axis,
 * `center` its position along that axis (0 = wall center), matching whatever addWindowPane's own
 * call sites for this kind/side already build it at (the single source of truth
 * addFramedRoomWall needs; the numbers are pure duplication of addWindowPane's own literals, kept
 * in sync by hand — both are read together in buildBuilding/buildVehicle, not spread across the
 * file). An explicit center (not always 0) is what lets a wall carry more than one gap — see
 * addFramedRoomWall's own doc comment for why a vehicle's left/right walls need that. */
interface WallWindow {
  main: number
  center: number
}

/** Builds one side of the room as a picture frame around zero or more window gaps along its own
 * main axis, instead of a single solid panel — used whenever this side has ANY window entry
 * (regardless of opacity, even 0): the window pane itself (addWindowPane) is usually much smaller
 * than the whole wall (e.g. a building's BUILDING_WINDOW_WIDTH=1.4 out of BUILDING_WIDTH=6), so
 * skipping the ENTIRE wall panel there — an earlier version's behavior — left most of that side as
 * an unintended void straight through to the sky, not a wall with a window in it (seen directly in
 * a user screenshot: two side walls framing a huge open gap instead of a recognizable window).
 * `mainIsX` picks the wall's own horizontal axis: true for a front/behind wall (its plane is X-Y,
 * thin along Z), false for a left/right wall (its plane is Z-Y, thin along X) — same distinction
 * addWindowPane's own call sites already make explicitly per side. More than one gap is what a
 * vehicle's own left/right wall needs now (front-door window + rear-door window — see DecorSide's
 * own doc comment on why a car's side isn't a single window the way a building's is); every other
 * wall today passes exactly one. Decomposition: two full-width caps (top/bottom, above/below the
 * windows' own shared height) plus one strip per gap, tiling every stretch of wall before/between/
 * after the (center-sorted) gaps — together covering the whole panel minus the gaps themselves,
 * with no overlap, for any gap count including zero (see addRoom's own solid-panel branch for why
 * zero never actually reaches here in practice). */
function addFramedRoomWall(
  group: Group,
  mainIsX: boolean,
  fullMain: number,
  fullHeight: number,
  windows: WallWindow[],
  windowHeight: number,
  crossFixed: number,
  yCenter: number,
  color: RgbColor
): void {
  const capHeight = (fullHeight - windowHeight) / 2
  const panel = (main: number, y: number, mainOffset: number, yOffset: number) => {
    if (main <= 0) return
    if (mainIsX) addRoomPanel(group, main, y, ROOM_PANEL_THICKNESS, mainOffset, yCenter + yOffset, crossFixed, color)
    else addRoomPanel(group, ROOM_PANEL_THICKNESS, y, main, crossFixed, yCenter + yOffset, mainOffset, color)
  }
  panel(fullMain, capHeight, 0, fullHeight / 2 - capHeight / 2)
  panel(fullMain, capHeight, 0, -(fullHeight / 2 - capHeight / 2))
  const sorted = [...windows].sort((a, b) => a.center - b.center)
  let cursor = -fullMain / 2
  for (const w of sorted) {
    const gapStart = w.center - w.main / 2
    const stripMain = gapStart - cursor
    panel(stripMain, windowHeight, cursor + stripMain / 2, 0)
    cursor = w.center + w.main / 2
  }
  const tailMain = fullMain / 2 - cursor
  panel(tailMain, windowHeight, cursor + tailMain / 2, 0)
}

/** The enclosure of the room the observer stands inside, visible only from within (BackSide
 * materials — the object's own exterior shell already covers the outside view, this would just
 * double up on top of it there): 4 side walls plus a floor and ceiling. A side passed an empty
 * window list gets one plain solid panel; a non-empty one (any opacity, even 0 — still an opening,
 * not a wall) gets a framed wall instead (see addFramedRoomWall) so the rest of that side, outside
 * the window gap(s), still reads as a wall rather than a void. Only ever built when observerSide is
 * set — see buildBuilding/buildVehicle's own call sites — a room nobody stands in is never
 * rendered from its own inside. `windowHeight` is shared by every gap on a given wall (true for
 * every caller today — even a vehicle's own front-door/rear-door pair are always the same
 * height). */
function addRoom(
  group: Group,
  halfWidth: number,
  halfDepth: number,
  floorY: number,
  ceilingY: number,
  windowHeight: number,
  front: WallWindow[],
  behind: WallWindow[],
  left: WallWindow[],
  right: WallWindow[],
  colors: RoomColors = HOUSE_ROOM_COLORS
): void {
  const centerY = (floorY + ceilingY) / 2
  const height = ceilingY - floorY
  const wall = (windows: WallWindow[], mainIsX: boolean, fullMain: number, crossFixed: number) => {
    if (windows.length === 0) {
      if (mainIsX) addRoomPanel(group, fullMain, height, ROOM_PANEL_THICKNESS, 0, centerY, crossFixed, colors.wall)
      else addRoomPanel(group, ROOM_PANEL_THICKNESS, height, fullMain, crossFixed, centerY, 0, colors.wall)
    } else {
      addFramedRoomWall(group, mainIsX, fullMain, height, windows, windowHeight, crossFixed, centerY, colors.wall)
    }
  }
  wall(front, true, halfWidth * 2, -halfDepth + ROOM_PANEL_THICKNESS)
  wall(behind, true, halfWidth * 2, halfDepth - ROOM_PANEL_THICKNESS)
  wall(left, false, halfDepth * 2, -halfWidth + ROOM_PANEL_THICKNESS)
  wall(right, false, halfDepth * 2, halfWidth - ROOM_PANEL_THICKNESS)
  addRoomPanel(group, halfWidth * 2, ROOM_PANEL_THICKNESS, halfDepth * 2, 0, floorY + ROOM_PANEL_THICKNESS, 0, colors.floor, true)
  addRoomPanel(group, halfWidth * 2, ROOM_PANEL_THICKNESS, halfDepth * 2, 0, ceilingY - ROOM_PANEL_THICKNESS, 0, colors.ceiling)
}

/** Local (x,z) offset, within a decor object's own UNROTATED local space, of where someone
 * standing at `side` ends up — center along the wall/cabin they're not next to, `inset` in from
 * the wall/cabin they are. The single source of truth for this math: both addOccupant (the visible
 * figure) and SceneRenderer's camera placement (occupantView, below — "look outward from inside
 * this decor object") must agree exactly, or the camera would render from a different spot than
 * where the figure appears to stand. The 4 vehicle-only corners reuse their plain left/right
 * counterpart's own X inset (same distance from the door) but additionally offset along Z by
 * VEHICLE_DOOR_WINDOW_Z, toward whichever of the front/rear seats they name — see that constant's
 * own doc comment for why this specific Z value (it's the same one the door windows themselves
 * are centered at, so a seated occupant always lines up with their own window). */
function sideOffset(side: DecorSide, halfWidth: number, halfDepth: number, inset: number): { x: number; z: number } {
  switch (side) {
    case "front":
      return { x: 0, z: -(halfDepth - inset) }
    case "behind":
      return { x: 0, z: halfDepth - inset }
    case "left":
      return { x: -(halfWidth - inset), z: 0 }
    case "right":
      return { x: halfWidth - inset, z: 0 }
    case "front-left":
      return { x: -(halfWidth - inset), z: -VEHICLE_DOOR_WINDOW_Z }
    case "front-right":
      return { x: halfWidth - inset, z: -VEHICLE_DOOR_WINDOW_Z }
    case "behind-left":
      return { x: -(halfWidth - inset), z: VEHICLE_DOOR_WINDOW_Z }
    case "behind-right":
      return { x: halfWidth - inset, z: VEHICLE_DOOR_WINDOW_Z }
  }
}

/** Places a scaled-down buildObserver figure inside `group`, standing/sitting at `y` (local, i.e.
 * the occupied floor's own ground level for a building, roughly seat height for a vehicle), offset
 * from center toward `side` so it reads as standing near that side's window, and rotated to look
 * outward through it. `halfExtentAlongSide`/`inset` control how close to the wall it stands. */
function addOccupant(group: Group, side: DecorSide, facing: DecorSide, y: number, scale: number, halfWidth: number, halfDepth: number, inset: number): void {
  const figure = buildObserver()
  figure.scale.setScalar(scale)
  figure.rotation.y = SIDE_YAW_RAD[facing]
  const { x, z } = sideOffset(side, halfWidth, halfDepth, inset)
  figure.position.set(x, y, z)
  group.add(figure)
}

const BUILDING_WIDTH = 6
const BUILDING_DEPTH = 6
const BUILDING_FLOOR_HEIGHT = 3
const BUILDING_WINDOW_WIDTH = 1.4
const BUILDING_WINDOW_HEIGHT = BUILDING_FLOOR_HEIGHT * 0.5
const BUILDING_OBSERVER_INSET = 1.2
const VEHICLE_OBSERVER_INSET = 0.35
/** Half the width of a narrow-body airliner's cabin at its windows (an A320's is 3.7 m), where a model does not say where its seats are. */
const AIRLINER_CABIN_HALF_WIDTH = 1.85
/** Where the visible occupant FIGURE's own base (feet) sits — a plausible seated pose relative to
 * the vehicle body, chosen purely by how the scaled-down buildObserver figure looks there. Not the
 * same thing as the camera's own eye height (VEHICLE_EYE_Y, defined near the vehicle's other
 * cabin constants below) — occupantView used to reuse this single value for BOTH, which put the
 * camera's eye above the cabin's own ceiling (addRoom's room spans VEHICLE_CABIN_Y ±
 * VEHICLE_CABIN_HEIGHT/2, nowhere near 0.75) — a real bug caught by a user testing the vehicle
 * interior view, seeing only the cabin's own roof from above instead of being inside the cabin at
 * all. */
const VEHICLE_OBSERVER_Y = 0.75
/** Eye height a standing observer has above whatever floor they're on — building's own
 * occupantView adds this to the occupied floor's own ground level. Not reused for the vehicle
 * case (see VEHICLE_EYE_Y) — nobody stands fully upright inside a car-sized cabin. */
const EYE_HEIGHT_M = 1.6

function buildBuilding(floors: number, windows: DecorObject["windows"], observerSide: DecorSide | undefined, occupiedFloor: number | undefined, facing?: DecorSide): Group {
  const group = new Group()
  // "floors" counts upper stories above the ground floor (French "étages", not counting the "rez-
  // de-chaussée") — a building with floors=2 has 3 levels total, matching the previous fixed
  // height of 9 (3 levels * BUILDING_FLOOR_HEIGHT=3) exactly when DEFAULT_FLOORS=2.
  const levels = Math.max(1, floors + 1)
  const height = levels * BUILDING_FLOOR_HEIGHT
  addPart(group, new BoxGeometry(BUILDING_WIDTH, height, BUILDING_DEPTH), [0.55, 0.54, 0.5], height / 2)
  const halfWidth = BUILDING_WIDTH / 2
  const halfDepth = BUILDING_DEPTH / 2
  for (let level = 0; level < levels; level++) {
    const y = level * BUILDING_FLOOR_HEIGHT + BUILDING_FLOOR_HEIGHT / 2
    addWindowPane(group, BUILDING_WINDOW_WIDTH, BUILDING_WINDOW_HEIGHT, WINDOW_THICKNESS, 0, y, -halfDepth - WINDOW_MARGIN, windowOpacityPercent(windows, "front"))
    addWindowPane(group, BUILDING_WINDOW_WIDTH, BUILDING_WINDOW_HEIGHT, WINDOW_THICKNESS, 0, y, halfDepth + WINDOW_MARGIN, windowOpacityPercent(windows, "behind"))
    addWindowPane(group, WINDOW_THICKNESS, BUILDING_WINDOW_HEIGHT, BUILDING_WINDOW_WIDTH, -halfWidth - WINDOW_MARGIN, y, 0, windowOpacityPercent(windows, "left"))
    addWindowPane(group, WINDOW_THICKNESS, BUILDING_WINDOW_HEIGHT, BUILDING_WINDOW_WIDTH, halfWidth + WINDOW_MARGIN, y, 0, windowOpacityPercent(windows, "right"))
  }
  if (observerSide) {
    const level = Math.min(Math.max(occupiedFloor ?? 0, 0), levels - 1)
    addOccupant(group, observerSide, facing ?? observerSide, level * BUILDING_FLOOR_HEIGHT, 0.72, halfWidth, halfDepth, BUILDING_OBSERVER_INSET)
    const wallWindow = (side: DecorSide): WallWindow[] => (windowOpacityPercent(windows, side) !== undefined ? [{ main: BUILDING_WINDOW_WIDTH, center: 0 }] : [])
    addRoom(
      group,
      halfWidth,
      halfDepth,
      level * BUILDING_FLOOR_HEIGHT,
      (level + 1) * BUILDING_FLOOR_HEIGHT,
      BUILDING_WINDOW_HEIGHT,
      wallWindow("front"),
      wallWindow("behind"),
      wallWindow("left"),
      wallWindow("right")
    )
  }
  return group
}

/**
 * A shrub: five rounded crowns of foliage in a clump, sitting on the ground with no trunk, about
 * 1.4 m across and 1 m high before it is sized — the shape of a greasewood in a New Mexico wash, dark
 * olive and matt.
 */
function buildShrub(): Group {
  const group = new Group()
  const crowns: [number, number, number, number][] = [[0, 0, 0.55, 0.5], [0.4, 0.1, 0.35, 0.4], [-0.35, -0.2, 0.4, 0.38], [0.1, -0.4, 0.35, 0.36], [-0.15, 0.4, 0.3, 0.34]]
  for (const [x, z, radius, y] of crowns) {
    const crown = new SphereGeometry(radius, 10, 7)
    crown.scale(1, 0.85, 1)
    crown.translate(x, 0, z)
    addPart(group, crown, [0.26, 0.28, 0.17], y)
  }
  return group
}

/**
 * A road bridge at its own measurements (see BridgeGeometry): grey concrete deck and abutments,
 * dark road, grassed embankments, galvanised railing. Never stretched afterwards — see scaleFor.
 * The banks and the road on them are drawn from both sides: seen from under the span, the inside
 * of a bank is what an observer driving through looks at.
 */
function buildBridge(object: DecorObject): Group {
  const group = new Group()
  const parts = new BridgeGeometry(DecorSystem.sizeOf(object), object.bridge).build()
  const concrete = addPart(group, parts.concrete, [0.6, 0.6, 0.58], 0)
  SurfaceTile.apply(concrete, object.surfaces?.wall ?? "concrete")
  const deck = object.surfaces?.deck ?? "paved"
  const road = addPart(group, parts.road, deck === "paved" ? [0.2, 0.2, 0.21] : RoadGrain.ALBEDO[deck], 0)
  RoadGrain.install(road.material as MeshLambertMaterial, deck)
  const earth = addPart(group, parts.earth, [0.3, 0.36, 0.22], 0)
  GrassDetail.install(earth.material as MeshLambertMaterial, true)
  for (const mesh of [road, earth]) (mesh.material as MeshLambertMaterial).side = DoubleSide
  addPart(group, parts.railing, [0.5, 0.52, 0.55], 0)
  return group
}

/** An overhead line: its strands, dark against the sky, and its poles of weathered wood. */
function buildWire(object: DecorObject): Group {
  const group = new Group()
  const parts = new WireGeometry(DecorSystem.sizeOf(object), object.wire).build()
  for (const strand of parts.strands) addPart(group, strand, [0.1, 0.1, 0.11], 0)
  for (const pole of parts.poles) addPart(group, pole, [0.3, 0.24, 0.18], 0)
  return group
}

function buildTree(): Group {
  const group = new Group()
  addPart(group, new CylinderGeometry(0.15, 0.22, 2, 8), [0.32, 0.22, 0.14], 1)
  addPart(group, new ConeGeometry(1.4, 3, 8), [0.16, 0.32, 0.14], 3.5)
  return group
}

/** One lavender clump, read off the photographs of Masse's own field: a dome about 55 cm across and
 * 35 cm tall, and clumps set about 90 cm apart along the row, so the gaps between them are nearly as
 * wide as the plants. */
const CROP_CLUMP_RADIUS_M = 0.275
const CROP_CLUMP_HEIGHT_M = 0.35
const CROP_CLUMP_SPACING_M = 0.9
/** Each patch holds thirty metres of rows; individual plants follow the rendered terrain. */
const CROP_CLUMPS_PER_ROW = 34
/** How many rows one of these objects holds, and how far apart they are — 1.4 m, which is what a
 * field hoed by tractor leaves between rows and what the aerial photograph of this one shows.
 *
 * A PIECE OF FIELD rather than a single row, and that is a decision about cost rather than about
 * shape: the rows are drawn exactly the same either way, but one object per row put five hundred and
 * fifty objects in Masse's field, and every one of them is a placement and a ground lookup on every
 * frame. Eight rows to an object is seventy objects for the same field and the same picture. */
const CROP_ROWS_PER_PATCH = 8
const CROP_ROW_SPACING_M = 1.4

/**
 * One row of a cultivated field: a line of separate domed clumps along the object's own length.
 *
 * SEPARATE, and that is the whole point of the shape. A row of lavender photographed in this very
 * field is not a hedge and not a ridge — it is a line of round bushes with bare stony ground showing
 * between them, each gap about as wide as the plant beside it. A continuous ridge was the first
 * thing built here and it was wrong: it would have hidden the ground a observer says he walked over
 * ("marchant parmi les rochers"), and it would have given the near foreground one long unbroken edge
 * where the real one is a broken line of them. The edges are what the whole thing contributes: a row
 * is the near thing a observer walking through a field has beside them, and near is the only distance
 * at which their own movement shows (see Gait).
 *
 * ONE MESH, not eleven. Every clump of a row is merged into a single geometry, so a field of seventy
 * rows costs seventy draw calls rather than seven hundred and seventy — the reason a row rather than
 * a plant is the unit a recording places.
 *
 * Hemispheres rather than spheres half sunk into the ground: an open dome's own bounding box IS the
 * plant standing above the soil, so the height a recording states is the height a reader measures
 * (see scaleFor and naturalSize).
 */
function buildCrop(object?: Pick<DecorObject, "id" | "standing">): Group {
  const group = new Group()
  // Seven facets round and three up: a plant is half a metre across, and the ring after that is
  // invisible at any distance a reader is ever looking at one from. Every segment here is paid for
  // two hundred and seventy-two times per object.
  const clump = new SphereGeometry(CROP_CLUMP_RADIUS_M, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2)
  clump.scale(1, CROP_CLUMP_HEIGHT_M / CROP_CLUMP_RADIUS_M, 1)
  const patch = DecorSystem.repeatOnGrid(clump, CROP_CLUMPS_PER_ROW, CROP_CLUMP_SPACING_M, CROP_ROWS_PER_PATCH, CROP_ROW_SPACING_M)
  if (object?.standing !== undefined) DecorSystem.thin(patch, clump.getAttribute("position").count, object.standing, object.id)
  const mesh = addPart(group, patch, [0.26, 0.28, 0.22], 0)
  // Casts, as a plant does. It was once left out for its cost — a field is tens of thousands of
  // plants drawn a second time into the shadow map — on the argument that nobody would see it; a
  // reader did, at once: under a Sun a few degrees up, a thirty-five-centimetre clump throws a
  // shadow three metres long across the bare row beside it, and domes shaded on one side with no
  // shadow behind them read as lit by nothing. The shadow map only draws the patches its own
  // frustum takes in.
  mesh.castShadow = true
  mesh.userData.cropBasePositions = patch.getAttribute("position").array.slice()
  mesh.userData.cropVerticesPerClump = clump.getAttribute("position").count
  clump.dispose()
  return group
}

/**
 * A heap: a rough dome, faceted rather than smooth because it is stones and not a hill.
 *
 * Two metres across and one high at its natural size, which is nothing in particular — a heap has no
 * proportions of its own worth preserving, so a recording states all three of its own (see
 * scaleFor), and Masse's clapier states the one he gave: two metres of height.
 */
function buildMound(): Group {
  const group = new Group()
  const heap = new SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2)
  addPart(group, heap, [0.38, 0.36, 0.32], 0)
  return group
}

/**
 * One terrace, before it is laid on the ground (see fitTerrace): a flat block of the size stated,
 * which is all an editor with no relief under it can show. Two meshes, in this order: the wall
 * (dry stone) and the level's top (grass and bare earth, the colour of the field it is part of).
 */
// Darker than they look in daylight: at dusk a Lambert surface here is lit by the whole sky, and a terrace
// as bright as the dry grass it is would stand out of the textured ground it lies on, and lift the light the
// scene measures round the observer (the undersides of every bush then took its pale colour).
const TERRACE_WALL_COLOR: RgbColor = [0.24, 0.22, 0.18]
const TERRACE_TOP_COLOR: RgbColor = [0.14, 0.17, 0.08]

function buildTerrace(object: DecorObject): Group {
  const group = new Group()
  const wall = addPart(group, new BoxGeometry(1, 1, 1), TERRACE_WALL_COLOR, 0.5)
  const ground = object.surfaces?.ground ?? "grass"
  const color: RgbColor = ground === "grass" ? TERRACE_TOP_COLOR : ground === "leafLitter" ? [.29, .21, .12] : ground === "dirt" || ground === "gravel"
    ? RoadGrain.ALBEDO[ground] : [0.35, 0.34, 0.31]
  const top = addPart(group, new BoxGeometry(1, 0.03, 1), color, 1.015)
  for (const mesh of [wall, top]) (mesh.material as MeshLambertMaterial).side = DoubleSide
  // The top receives the shadow of what stands on it but throws none: a plane that is both a double-sided
  // caster and a receiver shadows itself in bands, whose width and direction follow the Sun's (shadow acne).
  // What the level throws over the one below is its wall's.
  top.castShadow = false
  SurfaceTile.apply(wall, object.surfaces?.wall ?? "stone")
  if (ground === "grass") GrassDetail.install(top.material as MeshLambertMaterial, true)
  else SurfaceTile.apply(top, ground, undefined, true)
  return group
}

function buildStreetlight(lit: boolean, mount?: StreetLampSpec["mount"], lamp?: StreetLampSpec): Group {
  const group = new Group()
  // A lamp on a wall bracket has no column of its own: the facade holds it.
  if (mount !== "wall") addPart(group, new CylinderGeometry(0.05, 0.08, 5, 8), [0.28, 0.28, 0.3], 2.5)
  // The lamp head is ALWAYS emissive (true, not `lit`) — lit can now change mid-recording (see
  // Decor.ts's own resolveDecorLitAt/DecorSystem.setLit), and a mesh built non-emissive here
  // (MeshLambertMaterial, receiving real scene lighting) could never later be toggled to read as
  // a genuine light source in place — only its *color* changes at runtime, never its material
  // class. Building it emissive from the start, in whichever color matches this initial `lit`,
  // is what setLit's own later re-tints actually assume.
  const head = addPart(group, new SphereGeometry(0.25, 12, 8), lit ? DecorSystem.lampHue(lamp) : [0, 0, 0], 5.1, true, LAMP_GLASS_ALBEDO)
  // A lamp, whose colour the finish keeps (see LampMark): a sodium lamp's orange was white at night.
  LampMark.applyOpaque(head.material as MeshLambertMaterial)
  return group
}

/**
 * A lamp of a room or a terrace (see DecorKind "lamp"): a lampshade of cloth, open at both ends, glowing with the bulb it hides, or the bare bulb.
 * Emissive from the start whatever its state, as a streetlight's head is (see buildStreetlight): setLit gives it its light. And, as that head is, a
 * thing lit by what is around it, its light added over it: a lamp that was only its light was nothing once switched off, where a bulb out is a
 * glass bulb, as a streetlight out is its globe.
 */
function buildRoomLamp(lit: boolean, lamp?: StreetLampSpec, filter?: string): Group {
  const group = new Group()
  const hue = lit ? DecorSystem.filtered(DecorSystem.roomLampHue(lamp), filter) : [0, 0, 0] as RgbColor
  const part = lamp?.shade
    ? addPart(group, new CylinderGeometry(ROOM_LAMP_SHADE_TOP_M, ROOM_LAMP_SHADE_RADIUS_M, ROOM_LAMP_SHADE_HEIGHT_M, 20, 1, true), hue, 0, true, ROOM_LAMP_SHADE_ALBEDO)
    : addPart(group, new SphereGeometry(ROOM_LAMP_BULB_RADIUS_M, 12, 8), hue, 0, true, LAMP_GLASS_ALBEDO)
  // A shade is seen from inside as well as out.
  ;(part.material as MeshLambertMaterial).side = DoubleSide
  LampMark.applyOpaque(part.material as MeshLambertMaterial)
  return group
}

/** The cloth of a lampshade: an off-white linen or cotton, which gives back some sixty per cent. */
const ROOM_LAMP_SHADE_ALBEDO: RgbColor = [0.6, 0.58, 0.52]

/** A lampshade's lower and upper radius and its height, metres, and a bare bulb's radius. */
const ROOM_LAMP_SHADE_RADIUS_M = 0.2
const ROOM_LAMP_SHADE_TOP_M = 0.14
const ROOM_LAMP_SHADE_HEIGHT_M = 0.24
const ROOM_LAMP_BULB_RADIUS_M = 0.04

const WHEEL_COLOR: RgbColor = [0.08, 0.08, 0.08]
const VEHICLE_CABIN_HALF_WIDTH = 0.8
const VEHICLE_CABIN_HALF_DEPTH = 1.0
const VEHICLE_CABIN_Y = 1.7
const VEHICLE_CABIN_HEIGHT = 0.6
/** Glazing as large as a car's really is within the cabin box: from inside, with the eye a third of
 * a metre from the door, a pillar a fifth of a metre thick hid a sixth of the field. */
const VEHICLE_WINDOW_HEIGHT = 0.46
const VEHICLE_WINDSHIELD_WIDTH = 1.5
/** Was one VEHICLE_SIDE_WINDOW_LENGTH=1.6 pane spanning nearly the whole cabin depth per side —
 * replaced by two shorter door windows (front-left/front-right/behind-left/behind-right, see
 * DecorSide's own doc comment) once a real car's left/right side turned out to have 2 windows
 * each, not 1. */
const VEHICLE_DOOR_WINDOW_LENGTH = 0.8
/** Front door window centered at -this along Z, behind door at +this — cabin half-depth is
 * VEHICLE_CABIN_HALF_DEPTH=1.0, so this leaves ~0.1 margin at the cabin's own front/rear edges
 * and a ~0.2 gap at Z=0 for the B-pillar between the two doors. Also what sideOffset uses to seat
 * a front-left/front-right/behind-left/behind-right occupant exactly under their own window. */
const VEHICLE_DOOR_WINDOW_Z = 0.5
/** The camera's own absolute eye height while inside a vehicle — set to VEHICLE_CABIN_Y itself
 * (the cabin's own vertical center, which is also where every window pane is centered), well
 * within the room addRoom builds (VEHICLE_CABIN_Y +/- VEHICLE_CABIN_HEIGHT/2). Deliberately NOT
 * EYE_HEIGHT_M (a standing observer's eye height) — nobody stands upright inside a car-sized cabin
 * — and deliberately NOT VEHICLE_OBSERVER_Y either (see that constant's own doc comment on why a
 * figure's visual base and the camera's own eye height are different concerns). */
const VEHICLE_EYE_Y = VEHICLE_CABIN_Y

function buildVehicle(lit: boolean, windows: DecorObject["windows"], observerSide: DecorSide | undefined, facing?: DecorSide): Group {
  const group = new Group()
  // BoxGeometry(width=X, height=Y, depth=Z) — the car's LENGTH must be along Z, not X: heading 0
  // faces -Z (see DecorSystem's own module doc comment on headingDeg / GeoProjection's "north
  // -> -Z" convention), so anything meant to sit at "the front" only ends up there if the body's
  // long axis actually runs along Z. (A first version swapped this, leaving the headlights below
  // stranded 1.2 units past the real front face — floating detached from the body.)
  addPart(group, new BoxGeometry(1.8, 1.4, 4.2), [0.45, 0.14, 0.14], 0.7)
  addPart(group, new BoxGeometry(VEHICLE_CABIN_HALF_WIDTH * 2, VEHICLE_CABIN_HEIGHT, VEHICLE_CABIN_HALF_DEPTH * 2), [0.4, 0.12, 0.12], VEHICLE_CABIN_Y)
  // Every part here is a child of `group` (see addPart), so it's carried along automatically by
  // the group's own position/rotation set in SceneRenderer.setDecor — a wheel never needs (and
  // must never get) its own east/north/heading tracking independent of the body.
  for (const z of [-1.4, 1.4]) {
    for (const x of [-0.95, 0.95]) {
      // CylinderGeometry's own axis defaults to local Y (a can standing upright) — rotating it
      // 90deg around Z tips that axis onto X, so the wheel's flat face reads as a proper circle
      // when viewed from the side (+-X, where it actually sits) instead of from the front.
      const wheel = addPart(group, new CylinderGeometry(0.4, 0.4, 0.3, 12), WHEEL_COLOR, 0.4)
      wheel.rotation.z = Math.PI / 2
      wheel.position.x = x
      wheel.position.z = z
    }
  }
  const headlightColor: RgbColor = lit ? LIT_HEADLIGHT_COLOR : [0, 0, 0]
  for (const sideX of [-0.7, 0.7]) {
    // The front, -length/2 along Z (see the body's own comment above on why Z is the facing axis).
    // Always emissive (true, not `lit`) — see buildStreetlight's own doc comment on why: lit can
    // change mid-recording, and only a mesh already built emissive can be re-tinted in place later
    // by DecorSystem.setLit.
    const headlight = addPart(group, new SphereGeometry(0.15, 8, 6), headlightColor, 0.7, true, HEADLIGHT_GLASS_ALBEDO)
    headlight.position.set(sideX, 0.7, -2.1)
  }
  // Windshield/rear window sit on the cabin box's own front/behind faces — never openable for a
  // vehicle (isWindowOpenable in Decor.ts returns false there, so the editor UI clamps their
  // opacity to FIXED_WINDOW_MIN_OPACITY_PERCENT); the 4 door windows go all the way to 0 —
  // windowOpacityPercent() itself applies with no special-casing either way.
  addWindowPane(group, VEHICLE_WINDSHIELD_WIDTH, VEHICLE_WINDOW_HEIGHT, WINDOW_THICKNESS, 0, VEHICLE_CABIN_Y, -VEHICLE_CABIN_HALF_DEPTH - WINDOW_MARGIN, windowOpacityPercent(windows, "front"))
  addWindowPane(group, VEHICLE_WINDSHIELD_WIDTH, VEHICLE_WINDOW_HEIGHT, WINDOW_THICKNESS, 0, VEHICLE_CABIN_Y, VEHICLE_CABIN_HALF_DEPTH + WINDOW_MARGIN, windowOpacityPercent(windows, "behind"))
  // 2 door windows per side (front seat/rear seat), not 1 — see VEHICLE_DOOR_WINDOW_LENGTH/Z's own
  // doc comment.
  addWindowPane(group, WINDOW_THICKNESS, VEHICLE_WINDOW_HEIGHT, VEHICLE_DOOR_WINDOW_LENGTH, -VEHICLE_CABIN_HALF_WIDTH - WINDOW_MARGIN, VEHICLE_CABIN_Y, -VEHICLE_DOOR_WINDOW_Z, windowOpacityPercent(windows, "front-left"))
  addWindowPane(group, WINDOW_THICKNESS, VEHICLE_WINDOW_HEIGHT, VEHICLE_DOOR_WINDOW_LENGTH, -VEHICLE_CABIN_HALF_WIDTH - WINDOW_MARGIN, VEHICLE_CABIN_Y, VEHICLE_DOOR_WINDOW_Z, windowOpacityPercent(windows, "behind-left"))
  addWindowPane(group, WINDOW_THICKNESS, VEHICLE_WINDOW_HEIGHT, VEHICLE_DOOR_WINDOW_LENGTH, VEHICLE_CABIN_HALF_WIDTH + WINDOW_MARGIN, VEHICLE_CABIN_Y, -VEHICLE_DOOR_WINDOW_Z, windowOpacityPercent(windows, "front-right"))
  addWindowPane(group, WINDOW_THICKNESS, VEHICLE_WINDOW_HEIGHT, VEHICLE_DOOR_WINDOW_LENGTH, VEHICLE_CABIN_HALF_WIDTH + WINDOW_MARGIN, VEHICLE_CABIN_Y, VEHICLE_DOOR_WINDOW_Z, windowOpacityPercent(windows, "behind-right"))
  if (observerSide) {
    addOccupant(group, observerSide, facing ?? observerSide, VEHICLE_OBSERVER_Y, 0.5, VEHICLE_CABIN_HALF_WIDTH, VEHICLE_CABIN_HALF_DEPTH, VEHICLE_OBSERVER_INSET)
    const doorWindow = (frontSide: DecorSide, behindSide: DecorSide): WallWindow[] => {
      const result: WallWindow[] = []
      if (windowOpacityPercent(windows, frontSide) !== undefined) result.push({ main: VEHICLE_DOOR_WINDOW_LENGTH, center: -VEHICLE_DOOR_WINDOW_Z })
      if (windowOpacityPercent(windows, behindSide) !== undefined) result.push({ main: VEHICLE_DOOR_WINDOW_LENGTH, center: VEHICLE_DOOR_WINDOW_Z })
      return result
    }
    const windshield: WallWindow[] = windowOpacityPercent(windows, "front") !== undefined ? [{ main: VEHICLE_WINDSHIELD_WIDTH, center: 0 }] : []
    const rearWindow: WallWindow[] = windowOpacityPercent(windows, "behind") !== undefined ? [{ main: VEHICLE_WINDSHIELD_WIDTH, center: 0 }] : []
    // The cabin is the witness's room: lit by what is lit in it, and given back by each of its windows' glass (see DecorSystem.describeRoom).
    const cabin = new Group()
    cabin.name = DecorSystem.ROOM_NAME
    group.add(cabin)
    addRoom(
      cabin,
      VEHICLE_CABIN_HALF_WIDTH,
      VEHICLE_CABIN_HALF_DEPTH,
      VEHICLE_CABIN_Y - VEHICLE_CABIN_HEIGHT / 2,
      VEHICLE_CABIN_Y + VEHICLE_CABIN_HEIGHT / 2,
      VEHICLE_WINDOW_HEIGHT,
      windshield,
      rearWindow,
      doorWindow("front-left", "behind-left"),
      doorWindow("front-right", "behind-right"),
      CAR_CABIN_COLORS
    )
    DecorSystem.describeCabin(cabin, windows, sideOffset(observerSide, VEHICLE_CABIN_HALF_WIDTH, VEHICLE_CABIN_HALF_DEPTH, VEHICLE_OBSERVER_INSET))
  }
  return group
}

/** Natural (unstated) sizes, measured once per kind — see DecorSystem.naturalSize. */
const NATURAL_SIZES = new Map<string, MeasuredDecorSize>()

/** A door of a loaded model: the part that turns, how it stands shut, and how far it opens about what is upright where it hangs. */
interface ModelDoor {
  side: DecorSide
  node: Object3D
  shut: Quaternion
  upright: Vector3
  openRad: number
}

/** What applyModel needs beyond the object itself — the model file's own quirks, and what the
 * catalogue knows about the real thing it depicts. */
export interface ApplyModelOptions {
  /** Degrees to turn the model so its nose faces -Z (see DecorModelRef.headingOffsetDeg). */
  headingOffsetDeg?: number
  /** What the real object this model depicts measures, per the catalogue — used only when the
   * recording itself measured nothing (see applyModel). */
  depictedSizeM?: DecorSize
  /** The model's inside, which the witness sits in (see ModelCabin): the room is then its, not the kind's. */
  cabin?: ModelCabin
}

/** The uniform factor that makes `natural` match the first axis `stated` actually states, in the
 * order length, height, width — or undefined when it states none of them, which is what lets
 * applyModel fall through to the catalogue's own figure. */
function fitScale(stated: DecorSize | undefined, natural: MeasuredDecorSize): number | undefined {
  if (!stated) return undefined
  const axes = [
    [stated.lengthM, natural.lengthM],
    [stated.heightM, natural.heightM],
    [stated.widthM, natural.widthM]
  ] as const
  for (const [target, own] of axes) {
    if (target !== undefined && own > 1e-6) return target / own
  }
  return undefined
}

/** Stated over natural, guarding the axis a primitive has no thickness on (nothing has one today,
 * but a future flat one would divide by zero here rather than anywhere useful). */
function ratio(stated: number, natural: number): number {
  return natural > 1e-6 ? stated / natural : 1
}

const FACE_INDICATOR_COLOR: RgbColor = [0.95, 0.9, 0.82]

/** How pale a reported being stands against a companion who was simply there — see buildEntity. */
const ENTITY_BODY_COLOR: RgbColor = [0.72, 0.74, 0.78]
/** An animal drawn without its model: a cow's brown, the beast most often met in a field. */
const ANIMAL_COLOR: RgbColor = [0.42, 0.27, 0.17]

/**
 * A being the observer reported — the same silhouette as a person, in a colour of its own.
 *
 * The silhouette is deliberately not a claim. An account that says "two beings of about a metre"
 * says nothing about their form, so drawing anything more specific would be inventing what nobody
 * described; a head-and-body outline is the least a figure can be while still reading as one. Its
 * HEIGHT is where the strangeness lives, and that comes from the recording's own sizeM — a metre
 * tall beside a car says more than any modelling would. Anything better known goes in a real model
 * (see DecorModelRef), which is exactly the seam for it.
 *
 * The colour is the one thing that must differ: a companion standing beside the observer and a being
 * standing beside the craft are the same shape and opposite claims, and a reader has to be able to
 * see which is which without clicking.
 */
function buildEntity(): Group {
  const group = new Group()
  addPart(group, new CylinderGeometry(0.25, 0.3, 1.5, 10), ENTITY_BODY_COLOR, 0.75)
  addPart(group, new SphereGeometry(0.26, 10, 8), ENTITY_BODY_COLOR, 1.74)
  // Which way it faced, same convention and same reason as the observer figure's own.
  const nose = addPart(group, new ConeGeometry(0.07, 0.16, 8), FACE_INDICATOR_COLOR, 1.74)
  nose.rotation.x = -Math.PI / 2
  nose.position.z = -0.22
  return group
}

/** An animal of the place without a model of its own: a body on four legs and a head forward, facing -Z (see DecorKind "animal"). */
function buildAnimal(): Group {
  const group = new Group()
  addPart(group, new BoxGeometry(0.6, 0.7, 1.6), ANIMAL_COLOR, 1.05)
  const head = addPart(group, new BoxGeometry(0.32, 0.36, 0.5), ANIMAL_COLOR, 1.2)
  head.position.z = -0.95
  for (const [x, z] of [[-0.2, -0.6], [0.2, -0.6], [-0.2, 0.6], [0.2, 0.6]]) {
    const leg = addPart(group, new CylinderGeometry(0.07, 0.06, 0.7, 6), ANIMAL_COLOR, 0.35)
    leg.position.x = x
    leg.position.z = z
  }
  return group
}

function buildObserver(): Group {
  const group = new Group()
  addPart(group, new CylinderGeometry(0.25, 0.3, 1.5, 10), [0.3, 0.3, 0.35], 0.75)
  addPart(group, new SphereGeometry(0.22, 10, 8), [0.62, 0.52, 0.46], 1.72)
  // A small "nose" marking which way the observer is facing/looking (headingDeg) — otherwise a
  // plain cylinder+sphere silhouette reads as facing every direction at once. Bright/pale rather
  // than skin-toned so it stays legible against the head at a glance, not just on close zoom.
  // ConeGeometry's apex points +Y by default; rotating -90deg around X tips that onto -Z, the
  // same "front" convention as the vehicle's own headlights (see buildVehicle's own comment).
  const nose = addPart(group, new ConeGeometry(0.07, 0.16, 8), FACE_INDICATOR_COLOR, 1.72)
  nose.rotation.x = -Math.PI / 2
  nose.position.z = -0.2
  return group
}

/** A narrow-body airliner's own dimensions, in meters — 35 m of span, 37 of length. Kept crude on
 * purpose: at the distance an aircraft is mistaken for something else, its silhouette is a couple
 * of pixels and it is the LIGHTS that make the image (see LightRig.ts). A real airframe belongs
 * with the downloadable 3D models, not here. */
const AIRCRAFT_HALF_SPAN = 17
const AIRCRAFT_HALF_LENGTH = 18.5
const AIRCRAFT_BODY_COLOR: RgbColor = [0.16, 0.16, 0.18]

function buildAircraft(): Group {
  const group = new Group()
  const fuselage = addPart(group, new CylinderGeometry(1.8, 1.8, AIRCRAFT_HALF_LENGTH * 2, 10), AIRCRAFT_BODY_COLOR, 0)
  // Cylinders stand up by default; an aeroplane lies along its own +z.
  fuselage.rotation.x = Math.PI / 2
  addPart(group, new BoxGeometry(AIRCRAFT_HALF_SPAN * 2, 0.5, 4.5), AIRCRAFT_BODY_COLOR, 0)
  const fin = addPart(group, new BoxGeometry(0.4, 5.5, 4), AIRCRAFT_BODY_COLOR, 3)
  fin.position.z = -AIRCRAFT_HALF_LENGTH + 2
  return group
}

/**
 * Builds/lights the compound Three.js primitive objects for decor (buildings/trees/streetlights/
 * vehicles/other observers) — static methods, not an instance class: each call is a single,
 * independent build with no state shared across decor objects (unlike e.g. ShapeGroup, which holds
 * a member list reused across a whole drag gesture — see [[rr0-code-style-no-free-functions]]).
 */
export class DecorSystem {
  /** The angular radius an eye's glare gives a lamp too far to show its size, radians (see setLights). */
  static readonly EYE_GLARE_RADIUS_RAD = LAMP_MIN_ANGULAR_RADIUS_RAD

  /** Highest terrain height under an object's complete oriented footprint — or the LOWEST, for
   * what grows out of the ground (see GROWS_FROM_GROUND).
   *
   * Not for an object in the air: what the sweep buys is a wheel that is never in the ground, and
   * an airliner three hundred metres up has no wheel near it. It costs 441 ground reads for a 60 m
   * aircraft, and a twenty-second exposure restates the scene forty-odd times a frame — nearly
   * two million reads a second, which is what made the airliner demo stutter. An object higher
   * than it is tall stands on the ground under its centre, read once. */
  /**
   * The kinds that stand on the LOWEST ground under them rather than the highest: vegetation and
   * banks of earth. A car on a slope must not have a wheel in the ground, so it stands on the
   * highest point; a bush or a mound grows out of the slope, and its uphill side going into the
   * ground is what one sees in any field, while its downhill side floating is what one never sees —
   * at a wood's edge half a kilometre off, it was a band of sky under the whole edge.
   *
   * A building too, for the same reason and one more: it is built INTO the slope, its uphill side in the ground and never its downhill
   * side in the air, and the scene's relief is far smoother than the ground (cells of tens of metres), so a building of tens of metres
   * stood on the highest point of its footprint hung over the whole downhill half of it, by a metre or more.
   */
  private static readonly GROWS_FROM_GROUND: ReadonlySet<DecorKind> = new Set(["tree", "shrub", "crop", "mound", "terrace", "wall", "building", "bridge"])

  static groundUnderFootprint(object: DecorObject, x: number, z: number, headingDeg: number | undefined,
    ground: (x: number, z: number) => number, altitudeM = 0): number {
    const size = DecorSystem.sizeOf(object)
    // Afloat: the sea is level under it, and hides the bottom of it.
    if (object.kind === "ship") return ground(x, z) - ShipGeometry.SUBMERGED_SHARE * size.heightM
    if (altitudeM > size.heightM) return ground(x, z)
    const heading = (headingDeg ?? 0) * Math.PI / 180
    // A bridge stands on the ground UNDER ITS SPAN, the road it crosses: its deck is `heightM` above it, and its two ends come down to that same level
    // (see BridgeGeometry). Read over the whole length, which takes in the embankments the road climbs, and on the highest ground as for a car, it put the
    // deck `heightM` above the top of the banks: raised over the hills it was meant to join (the RD548 over the RN2 at Silly-le-Long).
    const lengthM = object.kind === "bridge" ? Math.min(size.lengthM, object.bridge?.spanM ?? size.lengthM) : size.lengthM
    const lengthSamples = Math.min(21, Math.max(2, Math.ceil(lengthM / 0.75) + 1))
    const widthSamples = Math.min(21, Math.max(2, Math.ceil(size.widthM / 0.75) + 1))
    const grows = DecorSystem.GROWS_FROM_GROUND.has(object.kind)
    const sin = Math.sin(heading), cos = Math.cos(heading)
    let highest = grows ? Infinity : -Infinity
    for (let alongIndex = 0; alongIndex < lengthSamples; alongIndex++) {
      const along = (alongIndex / (lengthSamples - 1) - 0.5) * lengthM
      const rowX = x + sin * along
      const rowZ = z - cos * along
      for (let acrossIndex = 0; acrossIndex < widthSamples; acrossIndex++) {
        const across = (acrossIndex / (widthSamples - 1) - 0.5) * size.widthM
        const px = rowX + cos * across
        const pz = rowZ + sin * across
        highest = grows ? Math.min(highest, ground(px, pz)) : Math.max(highest, ground(px, pz))
      }
    }
    return Number.isFinite(highest) ? highest : ground(x, z)
  }

  /**
   * How wide, high and long an object is as drawn, metres, along its own axes: a model comes at its own size, which is not always the one
   * the decor states. Measured once for each body it is given (see BODY_NAME).
   */
  static drawnSize(group: Object3D): Vector3 {
    const body = DecorSystem.bodyOf(group)
    const key = body.children.map(child => child.uuid).join()
    const measured = group.userData.drawnSize as { key: string, size: Vector3 } | undefined
    if (measured?.key === key) return measured.size
    group.updateWorldMatrix(true, true)
    const toGroup = group.matrixWorld.clone().invert()
    const box = new Box3()
    body.traverse(child => {
      const mesh = child as Mesh
      if (!mesh.isMesh) return
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      box.union(mesh.geometry.boundingBox!.clone().applyMatrix4(toGroup.clone().multiply(mesh.matrixWorld)))
    })
    const size = box.getSize(new Vector3())
    group.userData.drawnSize = { key, size }
    return size
  }

  /**
   * How a vehicle rests on the ground: leaning as the slope under it does, on the plane that fits its footprint best (least squares),
   * raised until no ground of the footprint comes through it. Set level on the highest ground instead (see groundUnderFootprint), its
   * downhill wheels hung in the air, by 18 cm on a slope of 8 %, over a shadow that did not touch them.
   *
   * @returns The height under its middle, and its attitude for a group turned in the order YXZ: nose up, then right side up, radians.
   */
  static vehicleStance(object: DecorObject, x: number, z: number, headingDeg: number | undefined,
    ground: (x: number, z: number) => number): { y: number, pitchRad: number, rollRad: number } {
    const { widthM, lengthM } = DecorSystem.sizeOf(object)
    const heading = (headingDeg ?? 0) * DEG_TO_RAD
    const sin = Math.sin(heading), cos = Math.cos(heading)
    const rows = Math.min(21, Math.max(2, Math.ceil(lengthM / 0.75) + 1))
    const columns = Math.min(21, Math.max(2, Math.ceil(widthM / 0.75) + 1))
    const samples: { along: number, across: number, y: number }[] = []
    let sum = 0, alongY = 0, acrossY = 0, alongSquare = 0, acrossSquare = 0
    for (let row = 0; row < rows; row++) {
      const along = (row / (rows - 1) - 0.5) * lengthM
      for (let column = 0; column < columns; column++) {
        const across = (column / (columns - 1) - 0.5) * widthM
        const y = ground(x + sin * along + cos * across, z - cos * along + sin * across)
        samples.push({ along, across, y })
        // The samples are even about the middle: the three terms of the plane are found each on its own.
        sum += y
        alongY += along * y
        acrossY += across * y
        alongSquare += along * along
        acrossSquare += across * across
      }
    }
    const middle = sum / samples.length
    const climb = alongSquare > 0 ? alongY / alongSquare : 0
    const bank = acrossSquare > 0 ? acrossY / acrossSquare : 0
    const above = samples.reduce((most, each) => Math.max(most, each.y - (middle + climb * each.along + bank * each.across)), 0)
    const pitchRad = Math.atan(climb)
    return { y: middle + above, pitchRad, rollRad: Math.atan(bank * Math.cos(pitchRad)) }
  }

  /**
   * Where the two ends of an overhead line stand: the ground under the end its heading points away from (where the line is laid) and how much
   * higher or lower the ground is under the end it points to.
   *
   * A span stands on the ground at BOTH its poles. Laid on the highest ground along its whole length, as a car is, a span of four hundred metres
   * on a hillside had every pole but one in the air, by as much as the hill falls. The line is then sheared to meet the ground at its two ends
   * (see shearWire), so each pole stands on its own ground and the conductors run from one top to the other.
   */
  static wireGround(object: DecorObject, x: number, z: number, headingDeg: number | undefined,
    ground: (x: number, z: number) => number): { startY: number, dropM: number } {
    const half = DecorSystem.sizeOf(object).lengthM / 2
    const heading = (headingDeg ?? 0) * Math.PI / 180
    // Along the heading, as groundUnderFootprint reads it: the end the heading points to is at +half.
    const end = ground(x + Math.sin(heading) * half, z - Math.cos(heading) * half)
    const start = ground(x - Math.sin(heading) * half, z + Math.cos(heading) * half)
    return { startY: start, dropM: end - start }
  }

  /**
   * Raises the end of an overhead line that its heading points to by `dropM`, the line rising linearly from its start: the strands slope, and each
   * pole, which is a vertical thing at one end, is lifted whole. Done on the geometry as it was built, remembered, so doing it again
   * (the ground changed under the line, or the observer moved the patch) replaces the shear and never adds to it.
   */
  static shearWire(group: Group, lengthM: number, dropM: number): void {
    if (lengthM <= 0) return
    group.traverse(child => {
      const mesh = child as Mesh
      if (!mesh.isMesh) return
      const positions = mesh.geometry.getAttribute("position")
      const rest = (mesh.userData.wireRest ??= Float32Array.from(positions.array as ArrayLike<number>)) as Float32Array
      for (let i = 0; i < positions.count; i++) {
        // The end the heading points to is at -Z in the object's own frame, whatever its heading.
        const towardsEnd = 0.5 - rest[i * 3 + 2] / lengthM
        positions.setY(i, rest[i * 3 + 1] + dropM * towardsEnd)
      }
      positions.needsUpdate = true
      mesh.geometry.computeBoundingSphere()
      mesh.geometry.computeBoundingBox()
    })
  }

  /** Where the camera should sit/face to render "from inside" `object`, at the side its
   * observerSide names — local (x,z) offset from the object's own anchor point (before that
   * object's own headingDeg rotation/world position are applied — SceneRenderer.
   * updateDecorAnchoring does that part, the same way it already anchors decor to the observer's
   * real-world drift), the camera's own ABSOLUTE eye height (not an offset — SceneRenderer sets
   * camera.position.y to this value directly, no "+1.6" added on top; see EYE_HEIGHT_M's own doc
   * comment for why building/vehicle can't share that formula), and the heading (same convention
   * as ObserverPose.headingDeg) that makes the camera look outward through that side. (x,z) reuse
   * sideOffset — the exact same numbers addOccupant places the visible figure at — so the camera
   * always renders from exactly where that figure appears to stand, never a different spot; eyeY
   * is deliberately its OWN number for vehicle (VEHICLE_EYE_Y), not tied to the figure's own base
   * position (VEHICLE_OBSERVER_Y) — a figure's visual "feet" placement and a camera's own eye
   * height serve different purposes and don't need to be the same value. Throws if
   * object.observerSide is unset — callers (SceneRenderer) only call this after finding an object
   * that has one.
   *
   * `headingDeg` is where the object points AT THE INSTANT: a car that drives has a heading per
   * keyframe (see resolveDecorPlacementAt), and the view out of it turns with it. It defaults to the
   * object's fixed one, which is the whole story for a car that stands. Through the window the
   * observer's `observerFacing` names, or else the one at their seat. */
  static occupantView(object: DecorObject, headingDeg = object.headingDeg): { x: number; z: number; eyeY: number; headingDeg: number } {
    const side = object.observerSide
    if (!side) throw new Error("occupantView requires object.observerSide to be set")
    const facade = DecorSystem.facadeLayoutOf(object)
    const place = facade && DecorSystem.witnessWindowOf(object, facade)
    if (facade && place) {
      // At the window they stand at, a little inside the room behind it (see addFacadeRoom), at a standing eye's height over its floor.
      const foot = facade.footOf(place)
      const stand = DecorSystem.standInRoom(object, facade, place)
      // In the room's own frame (see addFacadeRoom): across to +x, back from the glass to +z, turned to its face.
      const at = new Vector3(stand.acrossM, 0, stand.backM).applyAxisAngle(DecorSystem.UP, SIDE_YAW_RAD[place.face])
      const lookDeg = (headingDeg ?? 0) - SIDE_YAW_RAD[object.observerFacing ?? side] / DEG_TO_RAD
      return { x: foot.x + at.x, z: foot.z + at.z, eyeY: foot.y + EYE_HEIGHT_M, headingDeg: lookDeg }
    }
    const { x, z } =
      object.kind === "vehicle"
        ? sideOffset(side, VEHICLE_CABIN_HALF_WIDTH, VEHICLE_CABIN_HALF_DEPTH, VEHICLE_OBSERVER_INSET)
        : object.kind === "aircraft"
          ? sideOffset(side, AIRLINER_CABIN_HALF_WIDTH, 0, VEHICLE_OBSERVER_INSET)
          : sideOffset(side, BUILDING_WIDTH / 2, BUILDING_DEPTH / 2, BUILDING_OBSERVER_INSET)
    // An airframe is built around its middle (see applyModel): a window seat's eye is about at its height.
    const eyeY = object.kind === "vehicle" ? VEHICLE_EYE_Y : object.kind === "aircraft" ? 0 : (object.occupiedFloor ?? 0) * BUILDING_FLOOR_HEIGHT + EYE_HEIGHT_M
    const lookDeg = (headingDeg ?? 0) - SIDE_YAW_RAD[object.observerFacing ?? side] / DEG_TO_RAD
    // Scaled the same way the body is (see build/scaleFor): the seat is a place ON the object, so
    // in a car stated a meter longer than the primitive, the driver sits a proportionate distance
    // further forward and the camera has to follow. Without this the viewpoint stayed at the
    // primitive's own seat and the observer ended up looking out through their own door.
    const scale = this.scaleFor(object)
    return { x: x * scale.x, z: z * scale.z, eyeY: eyeY * scale.y, headingDeg: lookDeg }
  }

  /**
   * Where the eye of a witness going through the doorway beside `side` is, in the vehicle's own frame: just outside its body, by the seat, bent
   * under the edge of the roof.
   */
  static doorway(object: DecorObject, side: DecorSide): { x: number, z: number, eyeY: number } {
    const seat = DecorSystem.occupantView({ ...object, observerSide: side, observerFacing: "front" })
    const size = DecorSystem.sizeOf(object)
    return { x: Math.sign(seat.x) * (size.widthM / 2 + DecorSystem.DOORWAY_CLEARANCE_M), z: seat.z, eyeY: Math.min(seat.eyeY, size.heightM * DecorSystem.DOORWAY_HEIGHT) }
  }

  /** How far out of the body the middle of a head is that has just come through a doorway. */
  private static readonly DOORWAY_CLEARANCE_M = 0.2
  /** A car's doorway ends at about nine tenths of its height: an eye that goes under it is some fifteen centimetres lower. */
  private static readonly DOORWAY_HEIGHT = 0.78

  /** Finds the doors of a model that has some (see ModelCabin.doors), and keeps how each stands shut. */
  private static adoptDoors(group: Object3D, model: Object3D, cabin: ModelCabin | undefined): void {
    const doors: ModelDoor[] = []
    for (const [side, door] of Object.entries(cabin?.doors ?? {}) as [DecorSide, { node: string, openDeg: number }][]) {
      const node = model.getObjectByName(door.node)
      if (!node?.parent) continue
      // Its hinge is upright in the car: that direction in the frame the door is turned in.
      const upright = new Vector3(0, 1, 0).applyQuaternion(DecorSystem.turnWithin(node.parent, model).invert())
      // The hinge is ahead: the door's free edge goes out to its own side.
      doors.push({ side, node, shut: node.quaternion.clone(), upright, openRad: (side.endsWith("left") ? -1 : 1) * door.openDeg * DEG_TO_RAD })
    }
    group.userData.doors = doors
  }

  /** How `node` is turned in the frame `root` stands in. */
  private static turnWithin(node: Object3D, root: Object3D): Quaternion {
    const turn = node.quaternion.clone()
    for (let above = node; above !== root && above.parent; above = above.parent) turn.premultiply(above.parent.quaternion)
    return turn
  }

  /** Opens and shuts the doors of a vehicle as they are at `t` (see Boarding.doorAt). */
  static moveDoors(group: Object3D, object: DecorObject, t: number): void {
    if (!object.observerKeyframes && !object.doorKeyframes) return
    for (const { side, node, shut, upright, openRad } of (group.userData.doors ?? []) as ModelDoor[]) {
      node.quaternion.setFromAxisAngle(upright, openRad * Boarding.doorAt(object, side, t)).multiply(shut)
    }
  }

  /** What a car's model calls the parts that stay on the road when its body moves on its springs. */
  private static readonly ON_THE_ROAD = /wheel|tire|tyre|rims?(_|$)|dis[ck](_|$)|caliper/i
  /** A steering wheel moves with the body. */
  private static readonly IN_THE_CABIN = /steer/i

  /**
   * Leaves the wheels of a vehicle on the road while its body pitches by `pitchRad` on its springs (see VehicleMotion), when its model has them
   * apart. Those of one that has not go with the body.
   */
  static keepWheelsDown(group: Object3D, pitchRad: number): void {
    const body = DecorSystem.bodyOf(group)
    const key = body.children.map(child => child.uuid).join()
    let wheels = group.userData.wheels as { key: string, pitchRad: number, parts: { node: Object3D, rest: Matrix4, toGroup: Matrix4 }[] } | undefined
    if (wheels?.key !== key) {
      const parts: { node: Object3D, rest: Matrix4, toGroup: Matrix4 }[] = []
      group.updateWorldMatrix(true, true)
      const fromWorld = group.matrixWorld.clone().invert()
      const find = (node: Object3D): void => {
        if (DecorSystem.ON_THE_ROAD.test(node.name) && !DecorSystem.IN_THE_CABIN.test(node.name)) {
          node.updateMatrix()
          parts.push({ node, rest: node.matrix.clone(), toGroup: fromWorld.clone().multiply(node.parent!.matrixWorld) })
        } else for (const child of node.children) find(child)
      }
      for (const child of body.children) find(child)
      wheels = group.userData.wheels = { key, pitchRad: 0, parts }
    }
    if (wheels!.pitchRad === pitchRad) return
    wheels!.pitchRad = pitchRad
    const back = new Matrix4().makeRotationX(-pitchRad)
    for (const { node, rest, toGroup } of wheels!.parts) {
      toGroup.clone().invert().multiply(back).multiply(toGroup).multiply(rest).decompose(node.position, node.quaternion, node.scale)
    }
  }

  /** The seat behind a vehicle's wheel: front-left, or front-right in a right-hand drive one (see DecorObject.steering). */
  static driverSeat(object: DecorObject): DecorSide {
    return object.steering === "right" ? "front-right" : "front-left"
  }

  /**
   * Where the driver's eye is in a vehicle drawn as its primitive, as the camera is put there (see occupantView): at the seat behind the wheel. A
   * model with a cabin states its own (see ModelCabin.eyes).
   */
  static driverEye(object: DecorObject): { x: number, z: number, eyeY: number } {
    return DecorSystem.occupantView({ ...object, observerSide: DecorSystem.driverSeat(object), observerFacing: "front" })
  }

  /** headingDeg rotates the whole group around Y, same "-heading, clockwise from north" convention
   * as SceneRenderer.setObserverPose's camera yaw — meaningful for vehicle/observer, a harmless
   * no-op on a rotationally-symmetric building/tree/streetlight. Takes the whole DecorObject
   * (rather than each field as its own parameter, as this used to) now that building/vehicle need
   * several more fields (windows/observerSide/floors/occupiedFloor) — `lit` alone stays a
   * separate parameter since callers pass a time-resolved value (resolveDecorLitAt), not the
   * object's own static `lit` field. */
  /** Name of the sub-group holding whatever currently stands for the object — the primitive's own
   * parts, or a loaded model that replaced them. It is the node the stated size scales (see build),
   * so everything about "what this object looks like" is swappable in one place while the outer
   * group keeps the placement, the heading and the lamps. */
  static readonly BODY_NAME = "decor-body"

  /** The sub-group named above, or the group itself for anything built before it existed. */
  static bodyOf(group: Object3D): Object3D {
    return group.getObjectByName(DecorSystem.BODY_NAME) ?? group
  }

  /** Leaves only `share` of the copies repeatOnGrid made, each of `vertices` vertices: the others are no longer drawn. The same ones for a same seed. */
  static thin(grid: BufferGeometry, vertices: number, share: number, seed: string): void {
    let state = 2166136261
    for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
    const kept = Array.from({ length: grid.getAttribute("position").count / vertices }, () => {
      state = state + 0x6d2b79f5 | 0
      let mixed = Math.imul(state ^ state >>> 15, 1 | state)
      mixed = mixed + Math.imul(mixed ^ mixed >>> 7, 61 | mixed) ^ mixed
      return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296 < share
    })
    const index = grid.getIndex()!
    grid.setIndex(new Uint32BufferAttribute(Uint32Array.from(index.array).filter((_, i) => kept[Math.floor(index.array[i] / vertices)]), 1))
  }

  /**
   * One geometry holding a grid of copies of another, centred on the origin — what turns a piece of
   * a planted field into a single mesh: `alongZ` plants every `spacingZM` down a row, `alongX` rows
   * every `spacingXM` across.
   *
   * Merged here by hand rather than through three's own BufferGeometryUtils: that module lives under
   * three/examples and is imported statically nowhere in this renderer (see loadGltfScene, which
   * pulls the GLTF loader in dynamically precisely so it stays out of the bundle). Copying two
   * attribute arrays and an index is less code than the import would cost every reader of every
   * page.
   */
  static repeatOnGrid(
    source: BufferGeometry,
    alongZ: number,
    spacingZM: number,
    alongX: number,
    spacingXM: number
  ): BufferGeometry {
    const position = source.getAttribute("position")
    const normal = source.getAttribute("normal")
    const index = source.getIndex()
    if (!index) throw new Error("repeatOnGrid needs an indexed geometry")
    const vertices = position.count
    const copies = alongZ * alongX
    const positions = new Float32Array(vertices * copies * 3)
    const normals = new Float32Array(vertices * copies * 3)
    const indices = new Uint32Array(index.count * copies)
    const firstZ = -((alongZ - 1) * spacingZM) / 2
    const firstX = -((alongX - 1) * spacingXM) / 2
    let copy = 0
    for (let row = 0; row < alongX; row++) {
      for (let step = 0; step < alongZ; step++, copy++) {
        const x = firstX + row * spacingXM
        const z = firstZ + step * spacingZM
        for (let vertex = 0; vertex < vertices; vertex++) {
          const at = (copy * vertices + vertex) * 3
          positions[at] = position.getX(vertex) + x
          positions[at + 1] = position.getY(vertex)
          positions[at + 2] = position.getZ(vertex) + z
          normals[at] = normal.getX(vertex)
          normals[at + 1] = normal.getY(vertex)
          normals[at + 2] = normal.getZ(vertex)
        }
        for (let at = 0; at < index.count; at++) {
          indices[copy * index.count + at] = index.getX(at) + copy * vertices
        }
      }
    }
    const merged = new BufferGeometry()
    merged.setAttribute("position", new Float32BufferAttribute(positions, 3))
    merged.setAttribute("normal", new Float32BufferAttribute(normals, 3))
    merged.setIndex(new Uint32BufferAttribute(indices, 1))
    return merged
  }

  /**
   * Lays a terrace on the ground it is part of: a LEVEL, flat on top, at `heightM` above the relief under
   * its centre. A terrace is cut into a slope and filled on its low side, so its wall is high where the
   * ground falls away from it and gone where the slope rises into it (there the relief shows through the
   * top, as the bank of the cut). Walls on the front (the face looks down the slope), the back and both
   * ends, carried down to the lowest ground under them and 0.8 m into it so that no seam shows.
   * `ground` reads the relief at a point of the terrace's OWN frame (x along the wall, z across it), as a
   * height in the frame the group is placed in; the group stands at height 0.
   * Returns the height of the top, in that frame.
   */
  static fitTerrace(group: Group, object: DecorObject, ground: (x: number, z: number) => number): number {
    const size = DecorSystem.sizeOf(object)
    const halfW = size.widthM / 2
    const halfL = size.lengthM / 2
    const level = ground(0, 0) + size.heightM
    const nz = Math.min(16, Math.max(1, Math.ceil(size.lengthM / 3)))
    const meshes = DecorSystem.bodyOf(group).children.filter(child => (child as Mesh).isMesh) as Mesh[]
    if (meshes.length < 2) return level
    // The two ends are not walls: the level runs out as a bank that comes down to the ground over
    // END_BANK_M, the way a cut terrace ends in a field, so that nothing reads as the end of a box.
    const END_BANK_M = Math.min(10, size.widthM / 4)
    const xs: number[] = [-halfW]
    for (const share of [0.25, 0.5, 0.75, 1]) xs.push(-halfW + END_BANK_M * share)
    // The middle is cut every 3 m, which is how often the relief is read along the foot of the wall.
    const middle = Math.max(1, Math.ceil((size.widthM - 2 * END_BANK_M) / 3))
    for (let k = 1; k < middle; k++) xs.push(-halfW + END_BANK_M + ((size.widthM - 2 * END_BANK_M) * k) / middle)
    for (const share of [1, 0.75, 0.5, 0.25, 0]) xs.push(halfW - END_BANK_M * share)
    const zs = (j: number) => -halfL + (size.lengthM * j) / nz
    const SINK_M = 0.8
    const topAt = (x: number, z: number): number => {
      const into = Math.min(1, Math.max(0, (halfW - Math.abs(x)) / END_BANK_M))
      const eased = into * into * (3 - 2 * into)
      return eased * level + (1 - eased) * Math.min(level, ground(x, z))
    }
    const wall: number[] = []
    const strip = (from: number[], to: number[]) => {
      const lowA = ground(from[0], from[1]) - SINK_M, lowB = ground(to[0], to[1]) - SINK_M
      const highA = Math.max(topAt(from[0], from[1]), lowA), highB = Math.max(topAt(to[0], to[1]), lowB)
      wall.push(from[0], lowA, from[1], to[0], lowB, to[1], from[0], highA, from[1])
      wall.push(to[0], lowB, to[1], to[0], highB, to[1], from[0], highA, from[1])
    }
    for (let i = 0; i < xs.length - 1; i++) {
      strip([xs[i], -halfL], [xs[i + 1], -halfL])
      strip([xs[i], halfL], [xs[i + 1], halfL])
    }
    const top: number[] = []
    for (let i = 0; i < xs.length - 1; i++) {
      for (let j = 0; j < nz; j++) {
        const a = [xs[i], zs(j)], b = [xs[i + 1], zs(j)], c = [xs[i], zs(j + 1)], d = [xs[i + 1], zs(j + 1)]
        for (const [p, q, r] of [[a, c, b], [b, c, d]]) for (const v of [p, q, r]) top.push(v[0], topAt(v[0], v[1]), v[1])
      }
    }
    const lay = (mesh: Mesh, positions: number[]) => {
      const geometry = new BufferGeometry()
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
      geometry.computeVertexNormals()
      mesh.geometry.dispose()
      mesh.geometry = geometry
      mesh.position.y = 0
    }
    lay(meshes[0], wall)
    lay(meshes[1], top)
    // Fitting replaces both geometries. Keep the same metre grid over the entire fitted level.
    SurfaceTile.layOn(meshes[0].geometry, object.surfaces?.wall ?? "stone")
    const groundFinish = object.surfaces?.ground
    if (groundFinish && groundFinish !== "grass") SurfaceTile.layOn(meshes[1].geometry, groundFinish, undefined, undefined, true)
    group.userData.terraceColor = (meshes[1].material as MeshLambertMaterial).color
    return level
  }

  /** Keep each plant upright, with its own base on the terrain, even across a sloping patch.
   * Heights are restored from the original geometry on every update, so seeking cannot accumulate
   * deformation. The caller caches the terrain-relative placement to avoid work during playback. */
  static fitCropToGround(group: Group, ground: (x: number, z: number) => number): void {
    group.updateMatrixWorld(true)
    const point = new Vector3()
    group.traverse(part => {
      const mesh = part as Mesh
      const base = mesh.userData.cropBasePositions as Float32Array | undefined
      const count = mesh.userData.cropVerticesPerClump as number | undefined
      if (!mesh.isMesh || !base || !count) return
      const position = mesh.geometry.getAttribute("position")
      // All plants in this mesh share one transform; worldToLocal would update the ancestor
      // matrices and invert this same matrix again for every plant.
      const inverse = new Matrix4().copy(mesh.matrixWorld).invert()
      for (let first = 0; first < position.count; first += count) {
        // The first vertex is the dome's pole, directly over the plant's centre.
        point.set(base[first * 3], 0, base[first * 3 + 2]).applyMatrix4(mesh.matrixWorld)
        point.y = ground(point.x, point.z)
        point.applyMatrix4(inverse)
        for (let i = first; i < first + count; i++) position.setY(i, base[i * 3 + 1] + point.y)
      }
      position.needsUpdate = true
      mesh.geometry.computeBoundingBox()
      mesh.geometry.computeBoundingSphere()
    })
  }

  /**
   * Applies the settings a model publishes (see ModelParameters.bindings) to its parts, found by the names its own file
   * gives them: a colour tints the materials that match (and filters what they give out, when they glow), on copies of them since a model's materials are shared by every
   * copy of it on the page (the copies are freed with the object: see dispose); a switch hides or shows the nodes that match,
   * on the copy of the model, which is the object's own. What is not bound keeps the model's own colours and parts, which
   * is what a model carries.
   */
  static applyModelParameters(model: Object3D, values: DecorObject["modelParameters"], bindings: ModelParameters["bindings"]): void {
    if (!values || !bindings) return
    for (const [key, binding] of Object.entries(bindings)) {
      const value = values[key]
      if ("materials" in binding) {
        if (typeof value === "string") DecorSystem.tint(model, binding.materials, value)
      } else if (typeof value === "boolean") {
        const patterns = binding.nodes.map(source => new RegExp(source))
        const hidden = value === (binding.hideWhen ?? true)
        model.traverse(part => {
          if (patterns.some(pattern => pattern.test(part.name))) part.visible = !hidden
        })
      }
    }
  }

  /** Gives the materials of a model whose names match a colour, each on a copy of its own. */
  private static tint(model: Object3D, materials: string[], color: string): void {
    const patterns = materials.map(source => new RegExp(source))
    model.traverse(part => {
      const mesh = part as Mesh
      if (!mesh.isMesh) return
      const owned: Material[] = (mesh.userData.tintedMaterials as Material[] | undefined) ?? []
      const tinted = (material: Material): Material => {
        const coloured = material as MeshLambertMaterial
        if (!coloured.color || !patterns.some(pattern => pattern.test(material.name))) return material
        const copy = material.clone() as MeshLambertMaterial
        copy.color.set(color)
        // A part that glows of itself lets its light through its colour, as paper does a flame's: what it gives out is filtered by it,
        // and keeps how strong it was.
        const glow = copy.emissive ? Math.max(copy.emissive.r, copy.emissive.g, copy.emissive.b) : 0
        if (glow > 0) {
          copy.emissive.multiply(copy.color)
          copy.emissive.multiplyScalar(glow / (Math.max(copy.emissive.r, copy.emissive.g, copy.emissive.b) || 1))
        }
        owned.push(copy)
        return copy
      }
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(tinted) : tinted(mesh.material)
      if (owned.length > 0) mesh.userData.tintedMaterials = owned
    })
  }

  /** Repaints every part of a built body that is not a light — see DecorObject.color. */
  private static paint(body: Object3D, color: string): void {
    body.traverse(part => {
      const mesh = part as Mesh
      const userData = mesh.userData as DecorMeshUserData
      if (!mesh.isMesh || userData?.emissive) return
      const material = mesh.material as MeshLambertMaterial
      if (material?.color) material.color.set(color)
    })
  }

  /** The roof stands on the walls at their stated height, at its own size, and keeps its own colour (see DecorRoof). */
  private static addRoof(group: Group, object: DecorObject): void {
    const roof = RoofGeometry.normalised(object.roof!)
    const size = DecorSystem.sizeOf(object)
    // A height nobody stated is the walls' own (the floors it counts): the roof rises above it, not into its last floor.
    const walls = object.sizeM?.heightM === undefined ? size.heightM : DecorSystem.wallHeightOf(object, size.heightM)
    const rgb = DecorSystem.roofColor(roof.color)
    const geometry = RoofGeometry.build(roof, size.widthM, size.lengthM)
    if (object.roof!.material === "stone") StoneSurface.layOn(geometry)
    const mesh = addPart(group, geometry, rgb, walls)
    const material = mesh.material as MeshLambertMaterial
    // Seen from below too: the pitched sides are single faces, and a roof is the one part of a building a low observer looks up at.
    material.side = DoubleSide
    // A stone terrace shows its slabs, their grain and their joints, in its colour and in its relief (see StoneSurface).
    if (object.roof!.material === "stone") {
      material.map = StoneSurface.texture()
      material.bumpMap = material.map
      material.bumpScale = DecorSystem.STONE_BUMP
    }
    mesh.name = DecorSystem.ROOF_NAME
  }

  /**
   * The walls' height: the stated one less the rise of the roof, never under one storey, and never over the height stated. A building lower than
   * a storey is a shed, a hut, a pump's shelter, as tall as it was measured: Trans-en-Provence's 2.4 m stone cabin, raised to a storey, hid
   * the craft rising over it from the observer standing behind it.
   */
  private static wallHeightOf(object: DecorObject, heightM: number): number {
    return Math.min(heightM, Math.max(BUILDING_FLOOR_HEIGHT, heightM - (object.roof ? RoofGeometry.normalised(object.roof).riseM : 0)))
  }

  /** A roof's own colour as the linear-ish triple a part is built from, tile red by default: a roof nobody measured is not the colour of its walls. */
  private static roofColor(color: string | undefined): RgbColor {
    const hex = /^#([0-9a-f]{6})$/i.exec(color ?? "")?.[1]
    if (!hex) return [0.45, 0.25, 0.2]
    // Read as the sRGB it is written in: a part's colour is in the renderer's own (linear) space.
    const linear = new Color(`#${hex}`)
    return [linear.r, linear.g, linear.b]
  }

  static readonly ROOF_NAME = "decor-roof"
  /** How deep a stone roof's relief reads (see StoneSurface): its joints sunk, its grain rough, enough for a grazing light to show them. */
  private static readonly STONE_BUMP = 2
  /** The wall of a facade that states no colour. */
  private static readonly PLASTER = "#d3cab8"

  /**
   * Whether the walls of this building are drawn from its facade (see DecorFacade) at its size, never stretched: the size it states, or the
   * built-in shape's where it states none. A witness inside stands at one of its windows (see witnessWindowOf): the building is the same seen from
   * the street and from the room, the one the box drew with a window a side was another building.
   */
  private static hasFacade(object: DecorObject): boolean {
    return object.kind === "building" && DecorSystem.facadeOf(object) !== undefined
  }

  /** How the walls of a building drawn from its facade are cut into faces, floors and bays (see FacadeLayout); none for a building drawn as the box. */
  static facadeLayoutOf(object: DecorObject): FacadeLayout | undefined {
    if (!DecorSystem.hasFacade(object)) return undefined
    const facade = DecorSystem.facadeOf(object)!
    const size = DecorSystem.sizeOf(object)
    // A height nobody stated is the walls' own, its floors', and a roof stands above them (see addRoof).
    const wallsM = object.sizeM?.heightM === undefined ? size.heightM : DecorSystem.wallHeightOf(object, size.heightM)
    return new FacadeLayout(size.widthM, size.lengthM, wallsM, facade.openings === "lancet", facade.storeyM)
  }

  /** Whether the windows of this building can be stated one by one (see DecorFacade.windows): a facade of a house's or an old building's. */
  static hasSettableWindows(object: DecorObject): boolean {
    const facade = DecorSystem.facadeOf(object)
    return facade !== undefined && DecorSystem.hasFacade(object) && !DecorSystem.isBare(facade) && facade.openings !== "lancet"
  }

  /** The window the witness stands at in a building drawn from its facade: the face of their side, their floor, their bay or the middle one. */
  static witnessWindowOf(object: DecorObject, layout: FacadeLayout): FacadeWindowPlace | undefined {
    const side = object.observerSide
    if (!side || !(FacadeLayout.FACES as readonly string[]).includes(side)) return undefined
    const face = side as FacadeFace
    return layout.clamp({ face, floor: object.occupiedFloor ?? 0, bay: object.observerBay ?? layout.middleBay(face) })
  }

  /** How deep the room behind a witness's window is: four metres, or less in a building too shallow for it. */
  private static roomDepthOf(layout: FacadeLayout, face: FacadeFace): number {
    const across = face === "front" || face === "behind" ? layout.lengthM : layout.widthM
    return Math.max(1, Math.min(DecorSystem.ROOM_DEPTH_M, across - 0.3))
  }

  private static readonly ROOM_DEPTH_M = 4

  /**
   * Where a point of the room behind a window of a building is, as a decor object's place: `acrossM` from the middle of the window (to the right
   * seen from inside), `depthM` into the room from it, `heightM` over its floor. A lamp added to the witness's room is put so (see
   * SightingEditorElement.addDecor).
   */
  static roomPointOf(object: DecorObject, place: FacadeWindowPlace, acrossM: number, depthM: number, heightM: number): { eastM: number, northM: number, altitudeM: number } | undefined {
    const layout = DecorSystem.facadeLayoutOf(object)
    if (!layout) return undefined
    const at = layout.clamp(place)
    const foot = layout.footOf(at)
    const depth = Math.min(depthM, DecorSystem.roomDepthOf(layout, at.face) - 0.2)
    // The room is drawn turned to its face (see addFacadeRoom), and its building to its heading.
    const point = new Vector3(-acrossM, heightM, depth).applyAxisAngle(DecorSystem.UP, SIDE_YAW_RAD[at.face])
      .add(new Vector3(foot.x, foot.y, foot.z)).applyAxisAngle(DecorSystem.UP, -(object.headingDeg ?? 0) * DEG_TO_RAD)
    return { eastM: object.eastM + point.x, northM: object.northM - point.z, altitudeM: point.y }
  }

  private static readonly UP = new Vector3(0, 1, 0)

  /**
   * Where the witness stands in the room of their window (see DecorObject.observerStand), kept off its walls: across from the window's middle,
   * to the right of whoever faces it, and back from its glass, metres.
   */
  static standInRoom(object: DecorObject, layout: FacadeLayout, place: FacadeWindowPlace): { acrossM: number, backM: number } {
    const halfWidth = layout.faces[place.face].bayM / 2 - DecorSystem.STAND_OFF_WALL_M
    const depth = DecorSystem.roomDepthOf(layout, place.face)
    const back = object.observerStand?.backM ?? Math.min(BUILDING_OBSERVER_INSET, depth / 2)
    return {
      acrossM: Math.min(Math.max(object.observerStand?.acrossM ?? 0, -Math.max(halfWidth, 0)), Math.max(halfWidth, 0)),
      backM: Math.min(Math.max(back, DecorSystem.STAND_OFF_WALL_M), depth - DecorSystem.STAND_OFF_WALL_M)
    }
  }

  /** How near a wall of their room the witness stands at most, metres: a body's half. */
  private static readonly STAND_OFF_WALL_M = 0.25

  /**
   * Where a step of `stepM` (back if negative) takes the witness in the room of their window, looking `lookYawDeg` to the right of the way the
   * room puts their gaze (its window's heading): undefined when they are in none.
   */
  static stepInRoom(object: DecorObject, lookYawDeg: number, stepM: number): { acrossM: number, backM: number } | undefined {
    const layout = DecorSystem.facadeLayoutOf(object)
    const place = layout && DecorSystem.witnessWindowOf(object, layout)
    if (!layout || !place || !object.observerSide) return undefined
    const from = DecorSystem.standInRoom(object, layout, place)
    // In the room's frame the window is toward -z; the gaze is turned from it as the room turns the witness (see addFacadeRoom), then by their head.
    const turn = SIDE_YAW_RAD[object.observerFacing ?? place.face] - SIDE_YAW_RAD[place.face] - lookYawDeg * DEG_TO_RAD
    return DecorSystem.standInRoom({ ...object, observerStand: { acrossM: from.acrossM - stepM * Math.sin(turn), backM: from.backM - stepM * Math.cos(turn) } }, layout, place)
  }

  /** The size of the room of the witness's window (see addFacadeRoom), across, high and deep, metres. */
  static roomSizeOf(object: DecorObject, place: FacadeWindowPlace): { widthM: number, heightM: number, depthM: number } | undefined {
    const layout = DecorSystem.facadeLayoutOf(object)
    if (!layout) return undefined
    const at = layout.clamp(place)
    return { widthM: layout.faces[at.face].bayM, heightM: layout.floorM, depthM: DecorSystem.roomDepthOf(layout, at.face) }
  }

  /**
   * The facade a building is drawn with: the one it states, or else a house's (a window every three metres of every floor, a door) where its
   * walls are at least a storey high. A building that states none was a plain box, and a street of them, a block of flats at dawn, a row of
   * houses, had not a window between them (Chelyabinsk, Braine-le-Comte). Lower than a storey it is a shed, a hut, a pump's shelter, which has
   * no house's windows, and stays a plain wall. What is known of a building's use is stated in its facade, and so wins: a surveyed warehouse
   * states a bare wall, a shop windows dark at night (see BuildingStyles), and a building written by hand states its own kind ("plain", or
   * "none" for no facade at all).
   */
  static facadeOf(object: DecorObject): DecorFacade | undefined {
    if (object.kind !== "building") return undefined
    // "none" is the author's: the plain box, whatever its height.
    if (object.facade?.openings === "none") return undefined
    if (object.facade) return object.facade
    // A height nobody stated is the walls' of the built-in shape, its floors' (see naturalSize), with any roof above them (see addRoof).
    const stated = object.sizeM?.heightM
    // The walls as tall as they are, not held to a storey as wallHeightOf holds them for drawing.
    const wallsM = stated === undefined ? DecorSystem.naturalSize("building", object.floors).heightM : stated - (object.roof ? RoofGeometry.normalised(object.roof).riseM : 0)
    return wallsM >= BUILDING_FLOOR_HEIGHT ? DecorSystem.HOUSE_FACADE : undefined
  }

  /** Whether a facade is a bare wall, no window and no door: "plain", or the first way of saying it. */
  static isBare(facade: DecorFacade): boolean {
    return facade.openings === "plain" || facade.plain === true
  }

  /**
   * A number from 0 up to 1000 for an object, the same as long as it is the same object: what draws which of a building's windows are lit.
   * WHY by its id and not by where it stands: its place is the witness's (eastM, northM move as the witness does, see
   * SightingEditorElement.keepDecorInPlace), so a building rebuilt after an edit of one of its windows lit others than before.
   */
  static seedOf(id: string): number {
    let hash = 0x811c9dc5
    for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193) >>> 0
    return (hash % 100000) / 100
  }

  /** The facade of a building that states none and is at least a storey high: see facadeOf. */
  private static readonly HOUSE_FACADE: DecorFacade = {}

  /** The walls of a building with a facade: one mesh at its real size, whose colour is the wall's and whose picture is the windows and the door. */
  private static buildFacade(object: DecorObject): Group {
    const group = new Group()
    const size = DecorSystem.sizeOf(object)
    const facade = DecorSystem.facadeOf(object)!
    const kind = facade.openings === "tall" || facade.openings === "lancet" ? facade.openings : undefined
    const layout = DecorSystem.facadeLayoutOf(object)!
    const witness = DecorSystem.witnessWindowOf(object, layout)
    const geometry = FacadeGeometry.build(size.widthM, size.lengthM, layout.heightM, !DecorSystem.isBare(facade), DecorSystem.seedOf(object.id), kind,
      facade.storeyM, facade.windows, witness)
    if (facade.closedAtNight) {
      // A window is lit where its rank is under the share of those lit: ranks stretched over a wider span light a smaller share of them, the same rule.
      const ranks = geometry.getAttribute("litRank")
      for (let i = 0; i < ranks.count; i++) ranks.setX(i, ranks.getX(i) / DecorSystem.CLOSED_AT_NIGHT_SHARE)
      for (const source of geometry.userData.windows as FacadeWindowSource[]) source.rank /= DecorSystem.CLOSED_AT_NIGHT_SHARE
    }
    const material = new MeshLambertMaterial({
      color: new Color(facade.color ?? (object.surfaces?.wall === "brick" ? "#a65f48" : DecorSystem.PLASTER)),
      map: FacadeTexture.texture(object.surfaces?.wall),
      // The glass glows where the window's rank is under the share of lit windows, which is nothing by day (see litWindowShare).
      emissiveMap: FacadeTexture.emissive(), emissive: new Color(1, 1, 1)
    })
    material.onBeforeCompile = shader => {
      shader.uniforms.uLitShare = DecorSystem.litWindowShare
      shader.uniforms.uWindowLuminance = DecorSystem.windowLuminance
      shader.vertexShader = `attribute float litRank;\nattribute vec3 windowLight;\nattribute vec3 windowCover;\nvarying float vLitRank;\nvarying vec3 vWindowLight;\nvarying vec3 vWindowCover;\n${shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLitRank = litRank;\nvWindowLight = windowLight;\nvWindowCover = windowCover;")}`
      shader.fragmentShader = `uniform float uLitShare;\nuniform float uWindowLuminance;\nvarying float vLitRank;\nvarying vec3 vWindowLight;\nvarying vec3 vWindowCover;\n${shader.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
${DecorSystem.WINDOW_STATE_GLSL}`)}`
    }
    // One program for every facade, whatever its colour: the share is a uniform they all hold.
    material.customProgramCacheKey = () => "facade-lit-windows"
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData = { facade: true }
    group.add(mesh)
    if (witness) DecorSystem.addFacadeRoom(group, object, layout, witness, kind === "tall" ? FacadeTexture.TALL : FacadeTexture.UPPER)
    return group
  }

  /** The window of a facade at a point a ray met it (in the scene's frame), if what it met is a facade's wall (see buildFacade). */
  static windowAt(object: DecorObject, hit: Object3D, point: Vector3): FacadeWindowPlace | undefined {
    if (!hit.userData.facade) return undefined
    const layout = DecorSystem.facadeLayoutOf(object)
    if (!layout) return undefined
    const local = hit.worldToLocal(point.clone())
    // The window, not the wall round it: a building picked by its wall picks none of its windows.
    const glass = FacadeTexture.glassOf(DecorSystem.facadeOf(object)?.openings === "tall" ? FacadeTexture.TALL : FacadeTexture.UPPER)
    return layout.onWindow(local.x, local.y, local.z, glass) ? layout.placeAt(local.x, local.y, local.z) : undefined
  }

  /** The four corners of the glass of a window of the object's facade, in the object's own frame (before its heading), a little proud of the wall. */
  static windowCorners(object: DecorObject, place: FacadeWindowPlace): Vector3[] | undefined {
    const layout = DecorSystem.facadeLayoutOf(object)
    if (!layout) return undefined
    const at = layout.clamp(place)
    const foot = layout.footOf(at)
    const { direction, outward } = layout.frameOf(at.face)
    const glass = FacadeTexture.glassOf(DecorSystem.facadeOf(object)?.openings === "tall" ? FacadeTexture.TALL : FacadeTexture.UPPER)
    const half = (glass.u1 - glass.u0) * layout.faces[at.face].bayM / 2
    const proud = 0.05
    const corner = (across: number, up: number) =>
      new Vector3(foot.x + direction[0] * across + outward[0] * proud, foot.y + up * layout.floorM, foot.z + direction[1] * across + outward[1] * proud)
    return [corner(-half, glass.v0), corner(half, glass.v0), corner(half, glass.v1), corner(-half, glass.v1)]
  }

  /** A shutter's paint, a curtain's cloth, in the renderer's linear colour. */
  private static readonly SHUTTER_RGB: RgbColor = [0.2, 0.2, 0.18]
  private static readonly OPAQUE_CURTAIN_RGB: RgbColor = [0.28, 0.22, 0.17]
  private static readonly SHEER_CURTAIN_RGB: RgbColor = [0.55, 0.54, 0.5]
  /** What share of the light behind it a pane of window glass takes away, and how much of the room's light a curtain lets through, against the
   * curtain WINDOW_LUMINANCE_CD_M2 assumes (0.3 to 0.5): none at all, a sheer one, a lined one. */
  private static readonly GLASS_OPACITY = 0.15
  private static readonly CURTAIN_THROUGH: Readonly<Record<"none" | "sheer" | "opaque", number>> = { none: 2.5, sheer: 1, opaque: 0.15 }

  /**
   * What the facade's shader does with each window's state (see FacadeGeometry.stateOf), on the glass of the tile only: shutters closed paint it
   * with a shutter's slats and keep its light in; an open window shows the dark of the room, not the sky in a pane; a curtain shows its cloth by
   * day and dims the room's light by night. A window lit or dark whatever the hour, of a level or a colour of its own, is lit so.
   */
  private static get WINDOW_STATE_GLSL(): string {
    const vec = (rgb: readonly number[]) => `vec3(${rgb.map(c => c.toFixed(4)).join(", ")})`
    const float = (value: number) => value.toFixed(4)
    const house = FacadeTexture.glassOf(FacadeTexture.UPPER)
    const tall = FacadeTexture.glassOf(FacadeTexture.TALL)
    const tiles = float(FacadeTexture.TILES)
    const through = DecorSystem.CURTAIN_THROUGH
    return `
  float facadeTile = floor(vMapUv.x * ${tiles});
  float acrossTile = fract(vMapUv.x * ${tiles});
  bool tallTile = abs(facadeTile - ${float(FacadeTexture.TALL)}) < 0.5;
  float isWindowTile = (facadeTile < ${float(FacadeTexture.GROUND_WINDOW)} + 0.5 || tallTile) ? 1.0 : 0.0;
  float sill = tallTile ? ${float(tall.v0)} : ${float(house.v0)};
  float head = tallTile ? ${float(tall.v1)} : ${float(house.v1)};
  float onGlass = isWindowTile * step(${float(house.u0)}, acrossTile) * step(acrossTile, ${float(house.u1)}) * step(sill, vMapUv.y) * step(vMapUv.y, head);
  float curtains = vWindowCover.x;
  float shut = vWindowCover.y;
  float opened = vWindowCover.z;
  vec3 pane = diffuseColor.rgb * mix(1.0, 0.45, opened);
  pane = curtains > 1.5 ? ${vec(DecorSystem.OPAQUE_CURTAIN_RGB)} : curtains > 0.5 ? mix(pane, ${vec(DecorSystem.SHEER_CURTAIN_RGB)}, 0.55) : pane;
  pane = mix(pane, ${vec(DecorSystem.SHUTTER_RGB)} * (0.8 + 0.2 * step(0.5, fract((vMapUv.y - sill) * 60.0))), shut);
  diffuseColor.rgb = mix(diffuseColor.rgb, pane, onGlass);
  float litNow = vWindowLight.x > 0.5 ? 1.0 : (vWindowLight.x < -0.5 ? 0.0 : step(vLitRank, uLitShare));
  float roomLevel = vWindowLight.y > 0.0 ? vWindowLight.y : ${DecorSystem.WINDOW_LEVEL_VARIETY_GLSL};
  vec3 roomTint = vWindowLight.z > 1.5 ? ${vec(LampColour.ofTemperature(DecorSystem.COLD_ROOM_LIGHT_K))} : (vWindowLight.z > 0.5 ? ${vec(LampColour.ofTemperature(DecorSystem.ROOM_LIGHT_K))} : ${DecorSystem.WINDOW_TINT_VARIETY_GLSL});
  float curtained = curtains < -0.5 ? 1.0 : (curtains < 0.5 ? ${float(through.none)} : (curtains < 1.5 ? ${float(through.sheer)} : ${float(through.opaque)}));
  totalEmissiveRadiance *= litNow * uWindowLuminance * roomLevel * roomTint * curtained * mix(1.0, 1.25, opened) * (1.0 - shut);`
  }

  /**
   * The room behind the window a witness stands at, cut out of the wall (see FacadeGeometry's `cut`): one bay wide, a floor high, four metres deep,
   * seen from inside only (see addRoomPanel), with the wall round the window, what is in the window (glass, a curtain, a shutter: its state from
   * DecorFacade.windows, as the street sees it), and the witness standing at it. Built in the frame of the window: its face looks out along -z.
   */
  private static addFacadeRoom(group: Group, object: DecorObject, layout: FacadeLayout, place: FacadeWindowPlace, tile: number): void {
    const room = new Group()
    const foot = layout.footOf(place)
    room.position.set(foot.x, foot.y, foot.z)
    room.rotation.y = SIDE_YAW_RAD[place.face]
    const width = layout.faces[place.face].bayM
    const height = layout.floorM
    const depth = DecorSystem.roomDepthOf(layout, place.face)
    const t = ROOM_PANEL_THICKNESS
    const panel = (sizeX: number, sizeY: number, sizeZ: number, x: number, y: number, z: number, color: RgbColor, reflected = false, floor = false): void => {
      // The face of a panel that bounds the room is the one turned to it: its far face lies on the building's own shell (the ceiling of the top
      // floor on the top of the walls and the foot of the roof), where the two fought for the same depth. The wall round the window is unchanged.
      const mesh = new Mesh(new BoxGeometry(sizeX, sizeY, sizeZ), DecorSystem.roomLitMaterial(color, reflected ? FrontSide : BackSide))
      mesh.position.set(x, y, z)
      // What the window's glass shows of the room (see SceneRenderer.reflectRoom): the wall the window is in is beside the glass, not before it.
      SurfaceTile.apply(mesh, floor ? object.surfaces?.floor ?? "concrete" : "plaster")
      mesh.userData.reflected = reflected
      room.add(mesh)
    }
    panel(width, t, depth, 0, t / 2, depth / 2, ROOM_FLOOR_CEILING_COLOR, true, true)
    panel(width, t, depth, 0, height - t / 2, depth / 2, ROOM_FLOOR_CEILING_COLOR, true)
    panel(width, height, t, 0, height / 2, depth - t / 2, ROOM_WALL_COLOR, true)
    panel(t, height, depth, -(width / 2 - t / 2), height / 2, depth / 2, ROOM_WALL_COLOR, true)
    panel(t, height, depth, width / 2 - t / 2, height / 2, depth / 2, ROOM_WALL_COLOR, true)
    // The wall round the window, from inside: under its sill, over its head, either side of it.
    const glass = FacadeTexture.glassOf(tile)
    const sill = glass.v0 * height
    const head = glass.v1 * height
    const side = glass.u0 * width
    const glassWidth = width - 2 * side
    const glassHeight = head - sill
    panel(width, sill, t, 0, sill / 2, t / 2, ROOM_WALL_COLOR)
    panel(width, height - head, t, 0, (head + height) / 2, t / 2, ROOM_WALL_COLOR)
    panel(side, glassHeight, t, -(width - side) / 2, (sill + head) / 2, t / 2, ROOM_WALL_COLOR)
    panel(side, glassHeight, t, (width - side) / 2, (sill + head) / 2, t / 2, ROOM_WALL_COLOR)
    const state: FacadeWindow | undefined = FacadeWindows.find(DecorSystem.facadeOf(object)?.windows, place)
    const leaf = (rgb: RgbColor, z: number, opacity = 1): void => {
      // A curtain is lit by the room it hangs in; a shutter, outside, is not.
      const material = z > 0 ? DecorSystem.roomLitMaterial(rgb, DoubleSide) : new MeshLambertMaterial({ color: new Color(...rgb), side: DoubleSide })
      if (opacity < 1) Object.assign(material, { transparent: true, opacity, depthWrite: false })
      const mesh = new Mesh(new BoxGeometry(glassWidth, glassHeight, 0.02), material)
      mesh.position.set(0, (sill + head) / 2, z)
      if (opacity < 1) mesh.renderOrder = 2
      room.add(mesh)
    }
    // Shutters are outside the glass, curtains inside it; the curtains a witness looks out through are none, unless the recording says so.
    if (state?.shutters === "closed") leaf(DecorSystem.SHUTTER_RGB, -0.03)
    if (state?.curtains === "opaque") leaf(DecorSystem.OPAQUE_CURTAIN_RGB, 0.2)
    else if (state?.curtains === "sheer") leaf(DecorSystem.SHEER_CURTAIN_RGB, 0.2, 0.45)
    if (!state?.open) {
      // Dark and unlit, as a pane of the box was (see addWindowPane): glass takes a little of what is behind it away and adds none of its own.
      const pane = new Mesh(new BoxGeometry(glassWidth, glassHeight, WINDOW_THICKNESS),
        new MeshBasicMaterial({ color: new Color(...WINDOW_COLOR).multiplyScalar(PANE_DARKNESS), transparent: true, opacity: DecorSystem.GLASS_OPACITY, depthWrite: false }))
      pane.position.set(0, (sill + head) / 2, 0.02)
      pane.renderOrder = 2
      room.add(pane)
    }
    // The witness, standing where the eye is put (see occupantView), turned to what they look at.
    const figure = buildObserver()
    // Lit by the lamp of the room they stand in, as its walls are.
    figure.traverse(part => {
      if (part instanceof Mesh && part.material instanceof MeshLambertMaterial) part.material = DecorSystem.roomLitMaterial(part.material.color.toArray() as RgbColor, part.material.side)
    })
    figure.scale.setScalar(0.72)
    figure.rotation.y = SIDE_YAW_RAD[object.observerFacing ?? place.face] - SIDE_YAW_RAD[place.face]
    const stand = DecorSystem.standInRoom(object, layout, place)
    const inset = stand.backM
    figure.position.set(stand.acrossM, 0, inset)
    room.add(figure)
    // What the window is of the half of the world the witness faces, from where they stand: the rest of it is their room (see
    // SceneRenderer.adaptedInRoom). The solid angle of a rectangle seen square on from its middle.
    const windowSr = 4 * Math.asin(glassWidth * glassHeight / Math.sqrt((glassWidth ** 2 + 4 * inset ** 2) * (glassHeight ** 2 + 4 * inset ** 2)))
    room.name = DecorSystem.ROOM_NAME
    room.userData.outsideShare = windowSr / (2 * Math.PI)
    // Its size, in its own frame (the window's face at z = 0, the room toward +z), and whether a glass closes the window, which mirrors it.
    room.userData.size = { widthM: width, heightM: height, depthM: depth }
    room.userData.glazed = !state?.open
    DecorSystem.describeRoom(room, { min: [-(width / 2 - t), t, 0], max: [width / 2 - t, height - t, depth - t] }, [{
      center: [0, (sill + head) / 2, 0], normal: [0, 0, -1], u: [glassWidth / 2, 0, 0], v: [0, glassHeight / 2, 0], glazed: !state?.open
    }])
    group.add(room)
  }

  /** The share of its windows a place nobody is in at night lights, against a home's at the same hour (see DecorFacade.closedAtNight). */
  static readonly CLOSED_AT_NIGHT_SHARE = 0.2

  /** What share of the windows of every facade is lit (0: none, as by day), held by one number all their materials read: see buildFacade. */
  private static readonly litWindowShare = { value: 0 }

  /**
   * What a lit window gives out, in candela per square metre: a room lit for the evening (a hundred to three hundred lux on walls of a reflectance of
   * a half, 16 to 48 cd/m²) seen through its glass (0.8) and its curtain (0.3 to 0.5), which is 4 to 20. It was 50, the room seen bare: the windows
   * of a town at one in the morning, curtained, shone from a kilometre off brighter than anything else in the night (Silly-le-Long). Before that it
   * was the emissive colour's 1, about one candela per square metre in a scene that counts in them (see setLit): grey beside the lamps of the street.
   */
  static readonly WINDOW_LUMINANCE_CD_M2 = 15

  /** The light of a room in the evening: a lamp's, two thousand nine hundred kelvins, as orange to an eye balanced for the day as the street's. */
  static readonly ROOM_LIGHT_K = 2900
  /** The colder light of one window in seven: a white LED, a screen. */
  static readonly COLD_ROOM_LIGHT_K = 4000

  /** The luminance of a lit window in the scene's own light, which follows the eye (see setWindowLuminance). */
  private static readonly windowLuminance = { value: 0 }

  /**
   * One room is not another: by its rank (see FacadeGeometry), each window is lit from a third to twice the mean, in the colour of a room's lamp
   * (ROOM_LIGHT_K), one in seven in a colder light (COLD_ROOM_LIGHT_K), each of unit luminance (see LampColour). The mean of the factor is about one.
   * A window that states its level or its colour (see DecorFacade.windows) has that one instead.
   */
  private static readonly WINDOW_LEVEL_VARIETY_GLSL = "mix(0.35, 2.0, fract(vLitRank * 97.13) * fract(vLitRank * 97.13))"
  private static get WINDOW_TINT_VARIETY_GLSL(): string {
    const vec = (rgb: readonly number[]) => `vec3(${rgb.map(c => c.toFixed(4)).join(", ")})`
    const warm = LampColour.ofTemperature(DecorSystem.ROOM_LIGHT_K)
    const cold = LampColour.ofTemperature(DecorSystem.COLD_ROOM_LIGHT_K)
    return `mix(${vec(warm)}, ${vec(cold)}, step(0.86, fract(vLitRank * 53.71)))`
  }

  /** Lights the windows of a building drawn as a model, each as that of a facade is (see ModelWindows). */
  static setModelWindows(group: Object3D, object: DecorObject, relativeScale: number): void {
    ModelWindows.light(group, object.facade?.windows, (stated, rank) => {
      const window = { ...FacadeGeometry.stateOf(stated), rank, areaM2: 1 }
      const luminance = DecorSystem.windowCandela(window, DecorSystem.litShare) * relativeScale
      const [r, g, b] = DecorSystem.windowTint(window)
      const fit = Math.min(1, LAMP_MAX_RELATIVE / Math.max(r * luminance, g * luminance, b * luminance, 1e-30))
      return [r * luminance * fit, g * luminance * fit, b * luminance * fit]
    })
  }

  /** The luminance of a lit window in the scene's light, set at every frame: what a candela per square metre is changes with the eye (see SceneRenderer.relativeScale). */
  static setWindowLuminance(relativeScale: number): void {
    DecorSystem.windowLuminance.value = DecorSystem.WINDOW_LUMINANCE_CD_M2 * relativeScale
  }

  /** The share of the windows lit now (see setLitWindowShare). */
  static get litShare(): number {
    return DecorSystem.litWindowShare.value
  }

  /** What a pane of window glass lets through (see WINDOW_LUMINANCE_CD_M2). */
  static readonly GLASS_THROUGH = 0.8
  /** The mean reflectance of the walls of a room (see ROOM_WALL_COLOR). */
  private static readonly ROOM_WALL_ALBEDO = (ROOM_WALL_COLOR[0] + ROOM_WALL_COLOR[1] + ROOM_WALL_COLOR[2]) / 3

  /** Whether a window is lit at this share of the windows lit, as the facade's shader has it (see WINDOW_STATE_GLSL): stated so, or by its rank. */
  static windowLitAt(window: LitWindow, share: number): boolean {
    return window.light[0] > 0.5 ? true : window.light[0] < -0.5 ? false : window.rank <= share
  }

  /** How bright the room of a window is lit, against the mean of a town's windows: stated, or the variety of WINDOW_LEVEL_VARIETY_GLSL. */
  static windowLevel(window: LitWindow): number {
    if (window.light[1] > 0) return window.light[1]
    const f = DecorSystem.fract(window.rank * 97.13)
    return 0.35 + (2 - 0.35) * f * f
  }

  /** The colour of the lamp of a window's room, of unit luminance: stated, or the variety of WINDOW_TINT_VARIETY_GLSL. */
  static windowTint(window: LitWindow): RgbColor {
    const cold = window.light[2] > 1.5 || (window.light[2] < 0.5 && DecorSystem.fract(window.rank * 53.71) >= 0.86)
    return LampColour.ofTemperature(cold ? DecorSystem.COLD_ROOM_LIGHT_K : DecorSystem.ROOM_LIGHT_K)
  }

  /**
   * The luminous intensity of a window straight out of it, candela, at this share of the windows lit: the luminance its glass shows (the same
   * the facade's shader draws it with, see WINDOW_STATE_GLSL) times the area of that glass. A window is a lit surface, so out of its plane, at an
   * angle θ from straight out, it gives that times cos θ (see EmitterLights' facing emitters): 25 candela for a curtained window of 1.7 m²,
   * which puts half a lux on the wall across a street ten metres wide, more than the full Moon, and some 65 with no curtain at all.
   */
  static windowCandela(window: LitWindow, share: number): number {
    if (!DecorSystem.windowLitAt(window, share)) return 0
    const [curtains, shut, open] = window.cover
    const through = DecorSystem.CURTAIN_THROUGH
    const curtained = curtains < -0.5 ? 1 : curtains < 0.5 ? through.none : curtains < 1.5 ? through.sheer : through.opaque
    return DecorSystem.WINDOW_LUMINANCE_CD_M2 * DecorSystem.windowLevel(window) * curtained * (1 + 0.25 * open) * (1 - shut) * window.areaM2
  }

  /**
   * The illuminance of the room of the window a witness stands at, over π, that its walls, its floor, its curtain and the witness give back as
   * much of as they reflect (see roomLitMaterial): 0 with its lamp out. The room seen bare through its glass is what a lit window shows from the
   * street without its curtain, WINDOW_LUMINANCE_CD_M2 over what a curtain and the glass let through (some 47 cd/m²), on walls of
   * ROOM_WALL_ALBEDO: about 250 lux, an evening's room. A room lit evenly is what a room is, its light given back from wall to wall.
   */
  static setRoomLight(window: FacadeWindowSource | undefined, share: number, relativeScale: number): void {
    const room = DecorSystem.roomLight.value
    if (!window || !DecorSystem.windowLitAt(window, share)) {
      room.set(0, 0, 0)
      DecorSystem.roomWallLuminance = 0
      return
    }
    const wallLuminance = DecorSystem.WINDOW_LUMINANCE_CD_M2 * DecorSystem.CURTAIN_THROUGH.none / DecorSystem.GLASS_THROUGH * DecorSystem.windowLevel(window)
    DecorSystem.roomWallLuminance = wallLuminance
    const overPi = wallLuminance / DecorSystem.ROOM_WALL_ALBEDO * relativeScale
    const [r, g, b] = DecorSystem.windowTint(window)
    room.set(r * overPi, g * overPi, b * overPi)
  }

  /**
   * The luminous intensity straight out of the window a witness stands at when its room is lit by its own lamps (see setRoomLightFromLamps): its
   * walls' luminance `wallLuminance` seen through its glass and its curtain, over its area, as windowCandela has it for a room it supposes.
   */
  static roomWindowCandela(window: FacadeWindowSource, wallLuminance: number): number {
    const [curtains, shut, open] = window.cover
    const through = DecorSystem.CURTAIN_THROUGH
    // CURTAIN_THROUGH counts against the curtain of an average window, which lets through some 0.4 of the room's light.
    const curtained = 0.4 * (curtains < -0.5 ? 1 : curtains < 0.5 ? through.none : curtains < 1.5 ? through.sheer : through.opaque)
    const glass = open > 0.5 ? 1 : DecorSystem.GLASS_THROUGH
    return wallLuminance * glass * curtained * (1 - shut) * window.areaM2
  }

  /** The room of the window the witness stands at (see addFacadeRoom). */
  static readonly ROOM_NAME = "facade-room"

  /**
   * What a room the witness is in is to the scene (see SceneRenderer.lightRoom, reflectRoom): `box`, its inside, between the faces of its walls,
   * floor and ceiling, in its own frame; `panes`, its windows, each its glass's middle, the way it faces out of the room, and half its width and
   * height as vectors along it. A window without glass (open, or rolled down) gives nothing back.
   */
  static describeRoom(room: Object3D, box: RoomBox, panes: RoomPane[]): void {
    room.userData.box = box
    room.userData.panes = panes
    room.userData.glazed = panes.some(pane => pane.glazed)
  }

  /**
   * A car's cabin as the witness's room (see describeRoom): its box inside the panels addRoom puts round it, its six windows, glazed when their
   * glass is there (`windows`, an opacity over 0), and what its windows are of the world seen from the witness's eye at `seat`.
   */
  static describeCabin(cabin: Object3D, windows: DecorObject["windows"], seat: { x: number, z: number }): void {
    const t = ROOM_PANEL_THICKNESS
    const halfWidth = VEHICLE_CABIN_HALF_WIDTH, halfDepth = VEHICLE_CABIN_HALF_DEPTH
    const floorY = VEHICLE_CABIN_Y - VEHICLE_CABIN_HEIGHT / 2, ceilingY = VEHICLE_CABIN_Y + VEHICLE_CABIN_HEIGHT / 2
    const box: RoomBox = { min: [-halfWidth + 1.5 * t, floorY + 1.5 * t, -halfDepth + 1.5 * t], max: [halfWidth - 1.5 * t, ceilingY - 1.5 * t, halfDepth - 1.5 * t] }
    const halfHeight = VEHICLE_WINDOW_HEIGHT / 2
    const pane = (side: DecorSide, center: [number, number, number], normal: [number, number, number], u: [number, number, number]): RoomPane[] => {
      const opacity = windowOpacityPercent(windows, side)
      return opacity === undefined ? [] : [{ center, normal, u, v: [0, halfHeight, 0], glazed: opacity > 0 }]
    }
    const y = VEHICLE_CABIN_Y
    const panes = [
      ...pane("front", [0, y, -halfDepth], [0, 0, -1], [VEHICLE_WINDSHIELD_WIDTH / 2, 0, 0]),
      ...pane("behind", [0, y, halfDepth], [0, 0, 1], [VEHICLE_WINDSHIELD_WIDTH / 2, 0, 0]),
      ...pane("front-left", [-halfWidth, y, -VEHICLE_DOOR_WINDOW_Z], [-1, 0, 0], [0, 0, VEHICLE_DOOR_WINDOW_LENGTH / 2]),
      ...pane("behind-left", [-halfWidth, y, VEHICLE_DOOR_WINDOW_Z], [-1, 0, 0], [0, 0, VEHICLE_DOOR_WINDOW_LENGTH / 2]),
      ...pane("front-right", [halfWidth, y, -VEHICLE_DOOR_WINDOW_Z], [1, 0, 0], [0, 0, VEHICLE_DOOR_WINDOW_LENGTH / 2]),
      ...pane("behind-right", [halfWidth, y, VEHICLE_DOOR_WINDOW_Z], [1, 0, 0], [0, 0, VEHICLE_DOOR_WINDOW_LENGTH / 2])
    ]
    DecorSystem.describeRoom(cabin, box, panes)
    cabin.userData.size = { widthM: 2 * halfWidth, heightM: VEHICLE_CABIN_HEIGHT, depthM: 2 * halfDepth }
    // What its surfaces give back on the whole, each as much as it is large (see setRoomLightFromLamps).
    const mean = (color: RgbColor) => (color[0] + color[1] + color[2]) / 3
    const across = 4 * halfWidth * halfDepth, sides = 4 * (halfWidth + halfDepth) * VEHICLE_CABIN_HEIGHT
    cabin.userData.albedo = (across * (mean(CAR_CABIN_COLORS.floor) + mean(CAR_CABIN_COLORS.ceiling)) + sides * mean(CAR_CABIN_COLORS.wall)) / (2 * across + sides)
    const eye = new Vector3(seat.x, VEHICLE_EYE_Y, seat.z)
    const solid = panes.reduce((sum, each) => sum + DecorSystem.paneSolidAngle(each, eye), 0)
    cabin.userData.outsideShare = Math.min(1, solid / (4 * Math.PI))
  }

  /**
   * The inside of a model the witness sits in, as their room (see describeRoom): what its catalogue entry says of it (see ModelCabin), placed
   * as the model is (`at` a point, `along` half a side, `turned` a direction). It draws nothing: the model is what is seen of it. Its glass is
   * there unless the recording says a window is open (`windows`, an opacity of 0), and the eye is the seat's.
   */
  static modelRoom(object: DecorObject, cabin: ModelCabin, at: (p: [number, number, number]) => [number, number, number],
    along: (p: [number, number, number]) => [number, number, number], turned: (p: [number, number, number]) => [number, number, number]): Group {
    const room = new Group()
    room.name = DecorSystem.ROOM_NAME
    const corners = [at(cabin.box.min), at(cabin.box.max)]
    const box: RoomBox = {
      min: [0, 1, 2].map(axis => Math.min(corners[0][axis], corners[1][axis])) as [number, number, number],
      max: [0, 1, 2].map(axis => Math.max(corners[0][axis], corners[1][axis])) as [number, number, number]
    }
    const panes: RoomPane[] = cabin.panes.map(pane => ({
      center: at(pane.center), normal: turned(pane.normal), u: along(pane.u), v: along(pane.v),
      glazed: (windowOpacityPercent(object.windows, pane.side) ?? 100) > 0
    }))
    DecorSystem.describeRoom(room, box, panes)
    room.userData.modelled = true
    room.userData.size = { widthM: box.max[0] - box.min[0], heightM: box.max[1] - box.min[1], depthM: box.max[2] - box.min[2] }
    room.userData.albedo = cabin.albedo ?? DecorSystem.CAR_CABIN_ALBEDO
    const eye = at(cabin.eyes[object.observerSide!]!)
    room.userData.seatEye = eye
    const solid = panes.reduce((sum, each) => sum + DecorSystem.paneSolidAngle(each, new Vector3(...eye)), 0)
    room.userData.outsideShare = Math.min(1, solid / (4 * Math.PI))
    return room
  }

  /** A car's inside on the whole (see CAR_CABIN_COLORS): what is given back of its lamps from surface to surface. */
  static readonly CAR_CABIN_ALBEDO = 0.19

  /** The solid angle a window subtends from `eye`, steradians: its two triangles' (Van Oosterom and Strackee, 1983). */
  static paneSolidAngle(pane: RoomPane, eye: Vector3): number {
    const c = new Vector3(...pane.center), u = new Vector3(...pane.u), v = new Vector3(...pane.v)
    const corners = [c.clone().sub(u).sub(v), c.clone().add(u).sub(v), c.clone().add(u).add(v), c.clone().sub(u).add(v)].map(corner => corner.sub(eye))
    const triangle = (a: Vector3, b: Vector3, d: Vector3): number => {
      const la = a.length(), lb = b.length(), ld = d.length()
      const numerator = Math.abs(a.dot(new Vector3().crossVectors(b, d)))
      const denominator = la * lb * ld + a.dot(b) * ld + a.dot(d) * lb + b.dot(d) * la
      return 2 * Math.atan2(numerator, denominator)
    }
    return triangle(corners[0], corners[1], corners[2]) + triangle(corners[0], corners[2], corners[3])
  }

  /** How thick the floor, ceiling and walls of the witness's room are drawn, metres (see addFacadeRoom). */
  static readonly ROOM_PANEL_THICKNESS = ROOM_PANEL_THICKNESS

  /**
   * What holds a lamp standing in a room up, `toFloorM` over its floor and `toCeilingM` under its ceiling: a bare bulb nearer the ceiling hangs
   * from it by its cord, any other stands on the floor on its pole and foot. Nothing but the lamp where `toFloorM` is undefined (a lamp out of
   * any room, whose floor nothing gives). Made again only when where it stands changes (see `userData.holderKey`).
   */
  static holdLamp(group: Group, shade: boolean, toFloorM?: number, toCeilingM?: number): void {
    const key = toFloorM === undefined || toCeilingM === undefined ? undefined : `${toFloorM.toFixed(3)}:${toCeilingM.toFixed(3)}:${shade}`
    if (group.userData.holderKey === key) return
    const old = group.getObjectByName(DecorSystem.LAMP_HOLDER_NAME)
    if (old) {
      DecorSystem.dispose(old)
      old.removeFromParent()
    }
    group.userData.holderKey = key
    if (toFloorM === undefined || toCeilingM === undefined) return
    const holder = new Group()
    holder.name = DecorSystem.LAMP_HOLDER_NAME
    // In metres of the world, whatever the lamp's group is scaled by.
    const scale = group.getWorldScale(new Vector3()).y || 1
    holder.scale.setScalar(1 / scale)
    const part = (radiusM: number, fromM: number, toM: number): void => {
      if (toM - fromM <= 0) return
      const mesh = new Mesh(new CylinderGeometry(radiusM, radiusM, toM - fromM, 12), DecorSystem.roomLitMaterial(DecorSystem.LAMP_HOLDER_RGB, FrontSide))
      mesh.position.y = (fromM + toM) / 2
      mesh.userData = { emissive: false } satisfies DecorMeshUserData
      holder.add(mesh)
    }
    const bulb = shade ? 0 : ROOM_LAMP_BULB_RADIUS_M
    if (!shade && toCeilingM < toFloorM) {
      part(DecorSystem.LAMP_SOCKET_RADIUS_M, bulb, bulb + DecorSystem.LAMP_SOCKET_M)
      part(DecorSystem.LAMP_CORD_RADIUS_M, bulb + DecorSystem.LAMP_SOCKET_M, toCeilingM)
    } else {
      if (!shade) part(DecorSystem.LAMP_SOCKET_RADIUS_M, -bulb - DecorSystem.LAMP_SOCKET_M, -bulb)
      part(DecorSystem.LAMP_POLE_RADIUS_M, -toFloorM + DecorSystem.LAMP_FOOT_M, -bulb - (shade ? 0 : DecorSystem.LAMP_SOCKET_M))
      part(DecorSystem.LAMP_FOOT_RADIUS_M, -toFloorM, -toFloorM + DecorSystem.LAMP_FOOT_M)
    }
    group.add(holder)
  }

  static readonly LAMP_HOLDER_NAME = "lamp-holder"
  /** A lamp's dark metal pole and foot, a bulb's socket and its cord, metres. */
  private static readonly LAMP_HOLDER_RGB: RgbColor = [0.12, 0.11, 0.1]
  private static readonly LAMP_POLE_RADIUS_M = 0.012
  private static readonly LAMP_FOOT_RADIUS_M = 0.12
  private static readonly LAMP_FOOT_M = 0.02
  private static readonly LAMP_SOCKET_RADIUS_M = 0.016
  private static readonly LAMP_SOCKET_M = 0.05
  private static readonly LAMP_CORD_RADIUS_M = 0.004

  /** The luminance of the walls of the witness's room, cd/m², 0 with its lamp out (see setRoomLight): what an eye in it adapts to. */
  static roomWallLuminance = 0

  /** The illuminance over π of the witness's room, per channel, in the scene's light (see setRoomLight). */
  private static readonly roomLight = { value: new Vector3() }

  /** The illuminance over π its walls give back to one another in the witness's room, per channel, in the scene's light (see setRoomLightFromLamps). */
  static get roomLightOverPi(): Vector3 {
    return DecorSystem.roomLight.value
  }

  /** How many lamps of the witness's room light it directly (see setRoomLamps): past them, a room is lit by what its walls give back. */
  static readonly ROOM_LAMPS = 4
  private static readonly IDENTITY = { value: new Matrix4() }

  /** The lamps of the witness's room, where they are in the scene and the light they give, candela per channel in the scene's light (see
   * setRoomLamps); and the same lamps as the window's glass mirrors them, for the room it mirrors (see roomLitMaterial). */
  private static readonly roomLamps = DecorSystem.lampUniforms()

  private static lampUniforms(): { position: { value: Vector3[] }, light: { value: Vector3[] } } {
    return {
      position: { value: Array.from({ length: DecorSystem.ROOM_LAMPS }, () => new Vector3()) },
      light: { value: Array.from({ length: DecorSystem.ROOM_LAMPS }, () => new Vector3()) }
    }
  }

  /**
   * The lamps that light the witness's room straight (see roomLitMaterial), at most ROOM_LAMPS of them: where each is in the scene, and its
   * intensity all round, candela, per channel of its colour, in the scene's light. What a window's glass gives back of the room is lit by the same
   * lamps, where the room is (see roomLitMaterial).
   */
  static setRoomLamps(lamps: readonly { position: Vector3, light: RgbColor }[]): void {
    for (let i = 0; i < DecorSystem.ROOM_LAMPS; i++) {
      const lamp = lamps[i]
      DecorSystem.roomLamps.position.value[i].copy(lamp?.position ?? DecorSystem.NOWHERE)
      DecorSystem.roomLamps.light.value[i].set(...(lamp?.light ?? [0, 0, 0]))
    }
  }

  private static readonly NOWHERE = new Vector3(0, -1e6, 0)

  /**
   * The illuminance over π of the witness's room lit by its own lamps, whatever their number: the light the walls give back from one to the other,
   * which a room spreads evenly, as an integrating sphere does, the flux `lumens` over its walls' area times ρ / (1 - ρ) (each lamp's own first
   * light on them is drawn apart, see setRoomLamps). `lumens` is per channel of the lamps' colours. The luminance of its walls, with that first
   * light on average, is what an eye in it adapts to (see roomWallLuminance).
   */
  static setRoomLightFromLamps(lumens: RgbColor, size: { widthM: number, heightM: number, depthM: number }, relativeScale: number,
    albedo = DecorSystem.ROOM_WALL_ALBEDO): void {
    const area = 2 * (size.widthM * size.heightM + size.widthM * size.depthM + size.heightM * size.depthM)
    const between = albedo / (area * (1 - albedo) * Math.PI) * relativeScale
    DecorSystem.roomLight.value.set(lumens[0] * between, lumens[1] * between, lumens[2] * between)
    const luminous = 0.2126 * lumens[0] + 0.7152 * lumens[1] + 0.0722 * lumens[2]
    DecorSystem.roomWallLuminance = albedo * luminous / (area * (1 - albedo) * Math.PI)
  }

  /**
   * What an eye at `eye` sees of its room lit by `lamps` (all in the room's frame, see describeRoom), cd/m²: the logarithmic mean, over every
   * direction, of the luminance of the wall it meets there, its lamps' light straight on it (cos θ / d², nothing in the way) and `between`, the
   * light the walls give back (see setRoomLightFromLamps). In a room of a few metres the two are of a size; along the 24 metres of an airliner's
   * cabin what its walls give back is spread over all of them, and what the eye sees most of is the near seats and wall a phone lights straight:
   * an eye adapted to the mean of the walls saw the whole cabin lit to its last row by a screen.
   */
  static roomSeenLuminance(box: RoomBox, eye: Vector3, lamps: readonly { position: Vector3, lumens: number }[], between: number,
    albedo = DecorSystem.ROOM_WALL_ALBEDO): number {
    let logSum = 0
    const hit = new Vector3(), normal = new Vector3(), toLamp = new Vector3()
    for (const direction of DecorSystem.SEEN_DIRECTIONS) {
      // Where the ray leaves the box, and the wall it leaves by, whose face looks back towards the eye.
      let nearest = Infinity, axis = 0
      for (let a = 0; a < 3; a++) {
        const d = direction.getComponent(a)
        if (Math.abs(d) < 1e-9) continue
        const t = ((d > 0 ? box.max[a] : box.min[a]) - eye.getComponent(a)) / d
        if (t >= 0 && t < nearest) {
          nearest = t
          axis = a
        }
      }
      if (!Number.isFinite(nearest)) continue
      hit.copy(direction).multiplyScalar(nearest).add(eye)
      normal.set(0, 0, 0).setComponent(axis, direction.getComponent(axis) > 0 ? -1 : 1)
      let illuminance = 0
      for (const lamp of lamps) {
        toLamp.subVectors(lamp.position, hit)
        const squared = Math.max(toLamp.lengthSq(), DecorSystem.SEEN_NEAREST_M * DecorSystem.SEEN_NEAREST_M)
        const cosine = toLamp.dot(normal) / Math.sqrt(squared)
        if (cosine > 0) illuminance += lamp.lumens / (4 * Math.PI) * cosine / squared
      }
      logSum += Math.log(Math.max(albedo * illuminance / Math.PI + between, DecorSystem.SEEN_DARKEST_CD_M2))
    }
    return Math.exp(logSum / DecorSystem.SEEN_DIRECTIONS.length)
  }

  /** The directions roomSeenLuminance looks in: evenly over the sphere (a Fibonacci lattice). */
  private static readonly SEEN_DIRECTIONS: readonly Vector3[] = Array.from({ length: 64 }, (_, i) => {
    const y = 1 - (2 * i + 1) / 64
    const radius = Math.sqrt(1 - y * y)
    const angle = i * Math.PI * (3 - Math.sqrt(5))
    return new Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius)
  })

  /** Nearer than this to a lamp, a wall is lit as at this distance: a bulb is not a point. */
  private static readonly SEEN_NEAREST_M = 0.1

  /** The least luminance roomSeenLuminance counts, cd/m², so that an unlit corner does not make the mean nothing: below a starlit night's ground. */
  private static readonly SEEN_DARKEST_CD_M2 = 1e-6

  /** What the glass of a window gives back of the room in front of it: four per cent at each of a pane's two faces, seen square on. */
  static readonly GLASS_REFLECTANCE = 0.08

  /**
   * A surface of the witness's room: lit by the day and the street as any, by the light its walls give back (see setRoomLight), and by each of its
   * lamps straight (see setRoomLamps), as cos θ / d², giving back its colour's share of it. `mirrored` for the room the window's glass shows,
   * which is lit by the lamps the glass shows.
   */
  static roomLitMaterial(color: RgbColor, side: Side, mirror?: { value: Matrix4 }): MeshLambertMaterial {
    // The image in the glass stands outside, where the scene's lights would light it as if it were out of doors, the Moon full on a wall it never
    // reaches: it takes no light of the scene, only the room's, its colour given apart. It is lit where it stands in the room: `mirror`, the
    // window's, takes it back there (a mirror is its own inverse), so that one set of lamps lights the room and its image in every window.
    const mirrored = mirror !== undefined
    const material = new MeshLambertMaterial({ color: mirrored ? new Color(0, 0, 0) : new Color(...color), side })
    // The material's own colour where it has one, so that what repaints it repaints what the room's light gives back of it.
    const albedo = { value: mirrored ? new Color(...color) : material.color }
    const lamps = DecorSystem.roomLamps
    const count = DecorSystem.ROOM_LAMPS
    const toRoom = mirror ?? DecorSystem.IDENTITY
    material.onBeforeCompile = shader => {
      shader.uniforms.uRoomLight = DecorSystem.roomLight
      shader.uniforms.uRoomAlbedo = albedo
      shader.uniforms.uRoomLampPosition = lamps.position
      shader.uniforms.uRoomLampLight = lamps.light
      shader.uniforms.uRoomMirror = toRoom
      shader.vertexShader = `uniform mat4 uRoomMirror;\nvarying vec3 vRoomWorld;\nvarying vec3 vRoomNormal;\n${shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\nvRoomWorld = (uRoomMirror * modelMatrix * vec4(transformed, 1.0)).xyz;\nvRoomNormal = mat3(uRoomMirror * modelMatrix) * objectNormal;")}`
      shader.fragmentShader = `uniform vec3 uRoomLight;\nuniform vec3 uRoomAlbedo;\nuniform vec3 uRoomLampPosition[${count}];\nuniform vec3 uRoomLampLight[${count}];\nvarying vec3 vRoomWorld;\nvarying vec3 vRoomNormal;\n${shader.fragmentShader.replace("#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
vec3 roomAlbedo = uRoomAlbedo;
#ifdef USE_MAP
  roomAlbedo *= sampledDiffuseColor.rgb;
#endif
totalEmissiveRadiance += roomAlbedo * uRoomLight;
vec3 roomNormal = normalize(vRoomNormal) * (gl_FrontFacing ? 1.0 : -1.0);
for (int i = 0; i < ${count}; i++) {
  vec3 toLamp = uRoomLampPosition[i] - vRoomWorld;
  float d2 = max(dot(toLamp, toLamp), 0.01);
  totalEmissiveRadiance += roomAlbedo * uRoomLampLight[i] * max(dot(roomNormal, toLamp * inversesqrt(d2)), 0.0) / (d2 * PI);
}`)}`
    }
    material.customProgramCacheKey = () => mirrored ? "facade-room-mirrored" : "facade-room"
    material.userData.roomLit = true
    return material
  }

  private static fract(value: number): number {
    return value - Math.floor(value)
  }

  static setLitWindowShare(share: number): void {
    DecorSystem.litWindowShare.value = Math.max(0, Math.min(1, share))
  }

  static build(object: DecorObject, lit: boolean): Group {
    // A summit is the relief's (see DecorKind "peak"): nothing to draw, only a place to name. A road is drawn on the ground with the others
    // (see RoadSystem, DecorRoads.stated), and stands up nowhere.
    if (object.kind === "peak" || object.kind === "road") {
      const group = new Group()
      group.name = DecorSystem.BODY_NAME
      return group
    }
    const body =
      DecorSystem.hasFacade(object)
        ? DecorSystem.buildFacade(object)
        : object.kind === "building"
        // The box (a building that states no facade, see facadeOf): its windows are a facade's, and it has none but the witness's opening.
        ? buildBuilding(object.floors ?? DEFAULT_BUILDING_FLOORS, object.observerSide ? { [object.observerSide]: 0 } : undefined, object.observerSide, object.occupiedFloor, object.observerFacing)
        : object.kind === "tree"
          ? buildTree()
          : object.kind === "shrub"
            ? buildShrub()
          : object.kind === "bridge"
            ? buildBridge(object)
          : object.kind === "wire"
            ? buildWire(object)
          : object.kind === "wall"
            ? DryStoneWall.build(object)
          : object.kind === "crop"
            ? buildCrop(object)
            : object.kind === "terrace"
              ? buildTerrace(object)
            : object.kind === "mound"
              ? buildMound()
              : object.kind === "streetlight"
            ? buildStreetlight(lit, object.lamp?.mount, object.lamp)
            : object.kind === "trafficlight"
              ? StreetFurnitureGeometry.trafficLight(TrafficSignals.isPedestrian(object.lights))
            : object.kind === "crossing"
              ? StreetFurnitureGeometry.crossing(DecorSystem.sizeOf(object).widthM, DecorSystem.sizeOf(object).lengthM)
            : object.kind === "roadsign"
              ? StreetFurnitureGeometry.roadSign(object.sign)
            : object.kind === "ship"
              ? ShipGeometry.build()
            : object.kind === "lamp"
              ? buildRoomLamp(lit, object.lamp, object.color)
            : object.kind === "vehicle"
              ? buildVehicle(lit, object.windows, object.observerSide, object.observerFacing)
              : object.kind === "aircraft"
                ? buildAircraft()
                : object.kind === "entity"
                  ? buildEntity()
                  : object.kind === "animal"
                    ? buildAnimal()
                    : buildObserver()
    // The primitive is built at its own natural size and then stretched to whatever the recording
    // measured, rather than every builder taking three more parameters: the builders place their
    // parts by proportion (a headlight at -length/2, a window row per floor), so a scale on the
    // whole body moves all of it consistently and no builder can be updated and left inconsistent
    // with the others.
    if (object.color) this.paint(body, object.color)
    const scale = this.scaleFor(object)
    if (object.kind === "mound") {
      SurfaceTile.apply(body.children[0] as Mesh, object.surfaces?.ground === "gravel" ? "gravel" : "dirt", scale, true)
    } else if (object.kind === "building" && !this.hasFacade(object)) {
      const shell = body.children[0] as Mesh
      SurfaceTile.apply(shell, object.surfaces?.wall ?? "plaster", scale)
      for (const panel of body.children) {
        if (panel instanceof Mesh && panel.userData.reflected) {
          SurfaceTile.apply(panel, panel.userData.roomFloor ? object.surfaces?.floor ?? "concrete" : "plaster", scale)
        }
      }
    }
    const group = object.kind === "tree" && !object.lights?.length ? new TreeGroup() : new Group()
    if (object.kind === "building" && object.roof) this.addRoof(group, object)
    body.name = DecorSystem.BODY_NAME
    // The body is scaled inside a group that ISN'T, so a lamp added below keeps both its real size
    // and its real offset (see addLights): DecorLight.offsetM is already in meters on the real
    // object, and scaling it a second time would move a wingtip strobe off the wingtip.
    body.scale.copy(scale)
    group.add(body)
    if (object.headingDeg !== undefined) group.rotation.y = -object.headingDeg * DEG_TO_RAD
    this.addLights(group, object.lights)
    // A size the recording states carries the lamps of a recognised rig with it; unstated, the shape is the size the rig was written for.
    DecorSystem.fitLights(group, object, object.sizeM ?? {})
    // No longer taken out of the fog, as aircraft had to be: the fog was a disguise for the ground
    // disc's rim that erased anything past 900 m. It is the air now (see AerialFog), and an
    // aircraft ten kilometres off is dimmed and blued by it, as one is.
    return group
  }

  /**
   * How much the primitive has to be stretched to be the size the recording says it is.
   *
   * Per axis, not uniform: the object's own width, length and height were each measured (or each
   * left unmeasured), and a box has no proportions of its own worth preserving. A real 3D MODEL is
   * a different matter and is fitted differently — see fitToSize.
   */
  private static scaleFor(object: DecorObject): Vector3 {
    const size = object.sizeM
    // A bridge is built at its own size already: stretching it would turn its posts into planks.
    if (!size || DecorSystem.hasFacade(object) || object.kind === "bridge" || object.kind === "wire" || object.kind === "terrace" || object.kind === "wall" || object.kind === "crossing") return new Vector3(1, 1, 1)
    const natural = this.naturalSize(object.kind, object.floors, object.lamp?.shade)
    // Axis by axis, because a size is allowed to be partial: an axis nobody measured keeps the
    // built-in shape's own proportion rather than being invented to match the ones that were.
    return new Vector3(
      size.widthM === undefined ? 1 : ratio(size.widthM, natural.widthM),
      size.heightM === undefined ? 1 : ratio(object.kind === "building" ? this.wallHeightOf(object, size.heightM) : size.heightM, natural.heightM),
      size.lengthM === undefined ? 1 : ratio(size.lengthM, natural.lengthM)
    )
  }

  /**
   * The size the built-in primitive for this kind comes out at when nothing is stated — measured
   * off the geometry rather than written down beside it.
   *
   * A table of "a vehicle is 1.8 x 4.2 x 2.0" would be a second statement of what buildVehicle
   * already says, and the two would drift the first time a wheel moved. Measuring the real bounding
   * box cannot drift. Memoised per kind (and per floor count, the only thing that changes a
   * building's own box), because updateDecorAnchoring asks for it every frame through occupantView.
   */
  static naturalSize(kind: DecorKind, floors?: number, shade?: boolean): MeasuredDecorSize {
    const levels = kind === "building" ? Math.max(1, (floors ?? DEFAULT_BUILDING_FLOORS) + 1) : 0
    // Stated rather than measured: a bridge has no stock shape, its geometry IS its size.
    if (kind === "bridge") return BridgeGeometry.NATURAL_SIZE
    if (kind === "wire") return WireGeometry.NATURAL_SIZE
    // Stated rather than measured: a terrace is laid on the ground at its own size (see fitTerrace).
    if (kind === "terrace" || kind === "wall") return { widthM: 1, lengthM: 1, heightM: 1 }
    // Laid on the ground along its line (see DecorRoads): no stock shape, a two-lane road of the default length.
    if (kind === "road") return { widthM: 6, lengthM: 200, heightM: 0 }
    // A crossing's bands are laid at the width of the road (see StreetFurnitureGeometry.crossing): this is a town street's, at the French minimum length.
    if (kind === "crossing") return { widthM: 6, lengthM: 2.5, heightM: StreetFurnitureGeometry.CROSSING_LIFT_M }
    // A lamp is measured as it is built: a bare bulb is a fifth of a lampshade's width, and measured as one a bulb stated a dial's size came out
    // a fifth of it.
    const key = `${kind}:${levels}${kind === "lamp" && shade ? ":shade" : ""}`
    const cached = NATURAL_SIZES.get(key)
    if (cached) return cached
    const probe =
      kind === "building"
        ? buildBuilding(levels - 1, undefined, undefined, undefined)
        : kind === "tree"
          ? buildTree()
          : kind === "shrub"
            ? buildShrub()
          : kind === "crop"
            ? buildCrop()
            : kind === "mound"
              ? buildMound()
              : kind === "streetlight"
            ? buildStreetlight(false)
            : kind === "trafficlight"
              ? StreetFurnitureGeometry.trafficLight(false)
            : kind === "roadsign"
              ? StreetFurnitureGeometry.roadSign(undefined)
            : kind === "ship"
              ? ShipGeometry.build()
            : kind === "lamp"
              ? buildRoomLamp(false, { shade: !!shade })
            : kind === "vehicle"
              ? buildVehicle(false, undefined, undefined)
              : kind === "aircraft"
                ? buildAircraft()
                : kind === "entity"
                  ? buildEntity()
                  : kind === "animal"
                    ? buildAnimal()
                    : buildObserver()
    const box = new Box3().setFromObject(probe)
    const size: MeasuredDecorSize = {
      widthM: box.max.x - box.min.x,
      heightM: box.max.y - box.min.y,
      lengthM: box.max.z - box.min.z
    }
    this.dispose(probe)
    NATURAL_SIZES.set(key, size)
    return size
  }

  /**
   * Whether this object may be drawn as a loaded model at all.
   *
   * No, once the recording places the observer INSIDE it (see DecorObject.observerSide). A downloaded
   * model is a hull: from inside one, with front-facing materials, you see straight through it and
   * the object simply is not there — where what the recording placed the observer to look at is the
   * room the built-in shape builds around them, its window openings sized from the data and the
   * pillar between two door windows included. Looking out through a real model is the objective,
   * and it needs three things nothing here has yet: models with a modelled interior, glazing made
   * genuinely transparent rather than painted, and the occupant's viewpoint taken from the model
   * instead of from the primitive's own seat. A model whose catalogue entry says what its inside is (see ModelCabin) has all three: it is
   * drawn, and the witness sits in it.
   */
  static usesModel(object: DecorObject, cabin?: ModelCabin): boolean {
    if (decorModelOf(object) === undefined) return false
    const side = object.observerSide !== undefined && canHoldObserver(object.kind) ? object.observerSide : undefined
    // A model that says where the eye is at this seat is seen from within (see ModelCabin).
    return side === undefined || cabin?.eyes[side] !== undefined
  }

  /** Stands a model of ONE plant where each dome of the piece of field stood, as many of them and at the same places (see CropPlants). */
  private static plantCrop(group: Object3D, object: DecorObject, model: Object3D): void {
    const body = this.bodyOf(group)
    const field = CropPlants.build(model, {
      alongZ: CROP_CLUMPS_PER_ROW, spacingZM: CROP_CLUMP_SPACING_M, alongX: CROP_ROWS_PER_PATCH, spacingXM: CROP_ROW_SPACING_M, heightM: CROP_CLUMP_HEIGHT_M
    }, body.scale, object.id)
    if (!field) return
    if (object.standing !== undefined) DecorSystem.thin(field.geometry, field.userData.cropVerticesPerClump, object.standing, object.id)
    for (const dome of [...body.children]) {
      dome.removeFromParent()
      this.dispose(dome)
    }
    body.add(field)
    // Each plant is still to be stood on its own ground (see fitCropToGround).
    delete group.userData.cropGroundKey
  }

  /**
   * Puts a loaded 3D model in the primitive's place, sized and oriented to this object.
   *
   * Everything about the object OUTSIDE its own appearance — where it stands, which way it faces,
   * the lamps it carries — belongs to the outer group and is untouched here: only the body (see
   * BODY_NAME) is swapped, so a model can arrive seconds after the scene was first drawn without
   * anything moving.
   *
   * The fit is UNIFORM, on ONE axis. A model has proportions of its own, and stretching them onto
   * three separately-stated numbers would produce a car that is neither the model nor the
   * measurement; a model whose proportions then disagree with the other two is the wrong model for
   * the object, which is a curation problem and not something to hide by squashing it. Which axis
   * decides is whichever the recording actually measured, in the order length, height, width —
   * length first because it is the axis the heading is defined by and the one a vehicle, an
   * airframe or a building is most reliably described by, but a observer who gave only the height of
   * a lamp post has measured the thing about it that matters, and that is what should set its size.
   *
   * Failing all three, the catalogue's own statement of what the real object DEPICTED measures is
   * used (see DecorModelEntry.sizeM). That is not a fallback for tidiness: a downloaded model is in
   * whatever unit its author worked in — Kenney's kits are a car of 2.9 units, not of 2.9 metres —
   * so with nothing to fit to, an unmeasured object would come out at an arbitrary scale that looks
   * like a claim and is not one.
   *
   * It is then seated the way the primitives are: centred on its own vertical axis, and resting on
   * the ground — except an aircraft, which the primitive also builds around y=0 because its height
   * comes from its altitude, not from standing on anything.
   */
  static applyModel(group: Object3D, object: DecorObject, model: Object3D, options: ApplyModelOptions = {}): void {
    if (object.kind === "crop") return this.plantCrop(group, object, model)
    const body = this.bodyOf(group)
    const holder = new Group()
    holder.name = DecorSystem.BODY_NAME
    // The correction turns the model, not the object: the object's own headingDeg is already on the
    // outer group, and the two must not be added together anywhere a reader could see only one.
    model.rotation.y = -(options.headingOffsetDeg ?? 0) * DEG_TO_RAD
    PosedPicking.follow(model)
    if (object.kind === "observer" || object.kind === "entity") FigureSkeleton.read(group, model, options.headingOffsetDeg)
    model.updateMatrixWorld(true)
    const box = new Box3().setFromObject(model)
    const natural = { lengthM: box.max.z - box.min.z, heightM: box.max.y - box.min.y, widthM: box.max.x - box.min.x }
    // A tree is fitted by its height: that is what a tree's size says (a crown is as wide as it is), and a
    // photographed or surveyed trunk-and-crown never was the footprint of the cone the primitive draws.
    const stated = object.kind === "tree" && object.sizeM?.heightM !== undefined ? { heightM: object.sizeM.heightM } : object.sizeM
    const scale = fitScale(stated, natural) ?? fitScale(options.depictedSizeM, natural) ?? 1
    model.scale.multiplyScalar(scale)
    const centre = box.getCenter(new Vector3()).multiplyScalar(scale)
    model.position.x -= centre.x
    model.position.z -= centre.z
    model.position.y -= object.kind === "aircraft" ? centre.y : box.min.y * scale
    // A loaded glTF arrives with castShadow/receiveShadow OFF on every mesh — that is three.js's
    // default, and a file has no way to say otherwise. Left as they came, a model was the one thing
    // in the scene that threw no shadow: the primitives set both in addPart, the terrain receives,
    // and a car standing in a low sun with nothing on the ground beside it is exactly the tell that
    // it was pasted on rather than lit.
    model.traverse(child => {
      if (!(child instanceof Mesh)) return
      child.castShadow = true
      child.receiveShadow = true
      // What bends is culled by a sphere measured once, whenever it is first asked for: between two moves of its bones it is metres away, and the
      // people in a car were then not drawn until the scene was built again.
      if (child instanceof SkinnedMesh) child.frustumCulled = false
    })
    holder.add(model)
    if (object.kind === "tree") holder.add(DecorSystem.trunkShadow(natural.heightM * scale))
    if (options.cabin && object.observerSide && canHoldObserver(object.kind)) {
      // Where the file's points are once the model is turned, scaled and set down as above.
      model.updateMatrix()
      const placed = model.matrix, offset = model.position
      const at = (p: [number, number, number]) => new Vector3(...p).applyMatrix4(placed).toArray() as [number, number, number]
      const along = (p: [number, number, number]) => new Vector3(...p).applyMatrix4(placed).sub(offset).toArray() as [number, number, number]
      const turned = (p: [number, number, number]) => new Vector3(...p).transformDirection(placed).toArray() as [number, number, number]
      holder.add(DecorSystem.modelRoom(object, options.cabin, at, along, turned))
      // Lit inside by the sky its windows let in, not by the whole of it (see CabinSky).
      CabinSky.apply(model)
    }
    // Replaced rather than hidden: the primitive's geometry and materials are real GPU resources,
    // and a scene can rebuild its decor many times.
    if (body.parent) {
      body.parent.add(holder)
      body.removeFromParent()
    } else {
      group.add(holder)
    }
    this.dispose(body)
    if (group instanceof TreeGroup) group.fitted()
    DecorSystem.adoptDoors(group, model, options.cabin)
    const windscreen = options.cabin?.panes.find(pane => pane.side === "front")
    model.updateMatrix()
    if (windscreen) group.userData.roofEdge = DecorSystem.topOf(windscreen.center, windscreen.v, p => new Vector3(...p).applyMatrix4(model.matrix))
    // The driver's eye as the model's catalogue entry states it (see ModelCabin.eyes), at the seat behind the wheel.
    const driverSeat = options.cabin?.eyes[DecorSystem.driverSeat(object)]
    model.updateMatrix()
    const driverEye = driverSeat ? new Vector3(...driverSeat).applyMatrix4(model.matrix) : undefined
    DecorSystem.fitLights(group, object, { widthM: natural.widthM * scale, heightM: natural.heightM * scale, lengthM: natural.lengthM * scale },
      driverEye && { x: driverEye.x, eyeY: driverEye.y, z: driverEye.z })
  }

  /** The top of a window `v` high either side of `center`, in the axes `placed` gives: where the roof starts (see RoofDodge). */
  private static topOf(center: [number, number, number], v: [number, number, number], placed: (p: [number, number, number]) => Vector3): SidePoint {
    const [a, b] = [-1, 1].map(way => placed([center[0] + way * v[0], center[1] + way * v[1], center[2] + way * v[2]]))
    const top = a.y > b.y ? a : b
    return { upM: top.y, aheadM: -top.z }
  }

  /**
   * Carries the lamps of a ready-made rig to where they stand on a machine of `size`: the rig's offsets are those of the machine
   * it was written for (LightRig.referenceSizeM), and an airliner model of eighty metres has its wingtips further out than an
   * A320's. An axis the size does not say stays as the rig has it; lamps that no rig made are the author's own and are left alone.
   */
  private static fitLights(group: Object3D, object: DecorObject, size: Partial<MeasuredDecorSize>, driverEye?: { x: number, z: number, eyeY: number }): void {
    if (!object.lights) return
    // The indicators' lamps were placed on a car of their own size (see Indicators), whatever rig the rest came from.
    const own = object.lights.filter(light => !Indicators.isLamp(light.id))
    const rig = LightRigs.byId(DecorBase.rigOf({ kind: object.kind, lights: own }) || undefined)?.referenceSizeM
    const by = (stated: number | undefined, wanted: number) => stated === undefined || wanted === 0 ? 1 : stated / wanted
    const offsets = new Map(object.lights.map(light => [light.id, light.offsetM]))
    const driver = object.kind === "vehicle" ? driverEye ?? DecorSystem.driverEye(object) : undefined
    group.traverse(child => {
      const lightId = (child.userData as DecorMeshUserData).lightId
      const offset = lightId === undefined ? undefined : offsets.get(lightId)
      // A tell-tale is where the driver reads it, whatever the vehicle is drawn as: from their eye, which the camera has in it too.
      if (offset && driver && Indicators.isTelltale(lightId!)) {
        child.position.set(driver.x + offset.x, driver.eyeY + offset.y, driver.z - offset.z)
        return
      }
      const reference = lightId !== undefined && Indicators.isLamp(lightId) ? Indicators.REFERENCE_SIZE_M : rig
      if (!offset || !reference) return
      const x = by(size.widthM, reference.widthM)
      const y = by(size.heightM, reference.heightM)
      const z = by(size.lengthM, reference.lengthM)
      child.position.copy(DecorSystem.lampPlace({ x: offset.x * x, y: offset.y * y, z: offset.z * z }))
    })
  }

  /**
   * Where a lamp at `offset` (see DecorLight.offsetM: +z is the object's front) is in the object's group, whose front is its −z, where its heading
   * points and a model's nose is (see beamShare). Taken as it was written, every front lamp was drawn at the back: a car's headlights at its boot
   * and its tail lights at its bonnet, an airliner's white tail light on its nose and its landing lights at its tail.
   */
  static lampPlace(offset: { x: number, y: number, z: number }): Vector3 {
    return new Vector3(offset.x, offset.y, -offset.z)
  }

  /**
   * What the trunk of a tree throws on the ground, which its model cannot.
   *
   * A tree fitted to a stated height of four or five metres has a trunk of a few centimetres, and the
   * sun's shadow map is a texel of a quarter of a metre: the crown's shadow came out on the ground and
   * the trunk's did not, so that nothing led from the foot of the tree to the shadow it threw. A real trunk
   * of such a tree is a hand's breadth or two across. This is that trunk for the light and for nothing
   * else: it casts and draws nothing, and every tree shares the one geometry.
   */
  private static trunkShadow(treeHeightM: number): Mesh {
    DecorSystem.trunkProxy ??= {
      geometry: new CylinderGeometry(1, 1.15, 1, 8),
      material: new MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    }
    const mesh = new Mesh(DecorSystem.trunkProxy.geometry, DecorSystem.trunkProxy.material)
    const radiusM = Math.min(0.3, Math.max(0.12, treeHeightM * 0.035))
    const heightM = treeHeightM * 0.45
    mesh.scale.set(radiusM, heightM, radiusM)
    mesh.position.y = heightM / 2
    mesh.castShadow = true
    mesh.receiveShadow = false
    // Shared by every tree: DecorSystem.dispose leaves what carries this flag alone.
    mesh.userData.sharedModel = true
    mesh.name = "trunk-shadow"
    return mesh
  }
  private static trunkProxy?: { geometry: CylinderGeometry, material: MeshBasicMaterial }

  /**
   * The size a decor object is actually drawn at: what it says, or what its primitive naturally is.
   *
   * The one place to ask, so the editor can show a real number in an unfilled field (rather than a
   * blank the reader has to guess at) and mean exactly what the scene will draw.
   */
  static sizeOf(object: DecorObject): MeasuredDecorSize {
    const natural = this.naturalSize(object.kind, object.floors, object.lamp?.shade)
    return {
      widthM: object.sizeM?.widthM ?? natural.widthM,
      lengthM: object.sizeM?.lengthM ?? natural.lengthM,
      heightM: object.sizeM?.heightM ?? natural.heightM
    }
  }

  /** One small emissive sphere per declared lamp, at its own place on the body. Built dark: every
   * one of them is switched by setLights on the very first tick, from the pattern it declares. */
  private static addLights(group: Group, lights: DecorLight[] | undefined): void {
    for (const light of lights ?? []) {
      const colour = hexToRgb(light.color)
      // A pedestrian's lens shows a figure, not a disc (see TrafficSignals.figureOf), nine tenths of its width tall.
      const figure = TrafficSignals.figureOf(light)
      const geometry = figure
        ? StreetFurnitureGeometry.pedestrianFigure(figure, 1.8 * (light.radiusM ?? LAMP_RADIUS_M))
        : new SphereGeometry(light.radiusM ?? LAMP_RADIUS_M, 8, 6)
      const mesh = addPart(group, geometry, colour, light.offsetM.y, true)
      mesh.position.copy(DecorSystem.lampPlace(light.offsetM))
      mesh.userData = { emissive: true, lightId: light.id, lightColor: colour } satisfies DecorMeshUserData
      mesh.visible = false
      // A lamp ADDS its light to what is behind it: an opaque disc of the lamp's (small, relative) luminance would
      // REPLACE the sky with a near-black point, which on a night sky nobody can tell from the sky and by day, or at dusk,
      // is a black dot where a light should be lost in the glare. Additive, then, and out of the fog: the air between
      // dims the lamp (see setLights' `transmittance`) and lays its own light over the sky behind it, which the sky
      // already holds — drawn through the fog, the lamp would add that airlight a second time and shine brighter the
      // further it was.
      const material = mesh.material as MeshBasicMaterial
      // Marked as a lamp's besides: too bright for the screen, it keeps its colour rather than going white (see LampMark).
      LampMark.apply(material)
      material.transparent = true
      material.depthWrite = false
      material.fog = false
    }
  }

  /**
   * Switches every declared lamp for the instant `t`, and sizes it for its distance.
   *
   * A real navigation light is a point: at three kilometres its bulb subtends far less than a
   * pixel, and rendering it true to size would make an aircraft that is plainly visible in life
   * disappear here. What the eye and the sensor actually see at that range is not the bulb but its
   * glare, whose size comes from the optics rather than from the lamp — so the mesh is scaled to
   * hold a constant small ANGLE instead of a constant size, which is the same argument (and the
   * same remedy) as the floor already applied to the planets in SceneRenderer.
   *
   * `distanceM` is measured to the object as a whole; a wingtip is not meaningfully further away
   * than a tail at any distance where this matters.
   *
   * `transmittance` is what the air between the eye and the object lets through of its light, per channel: a lamp
   * is out of the fog (see addLights), so the haze has to be taken off its light here. A lamp ten kilometres off
   * through the haze of a low sun is a small part of what it is at one.
   *
   * `bloomRadiusRad` is that glare's own size, the eye's by default. A camera's is its grain's
   * (see SceneRenderer.lampBloomRadiusRad), several times smaller: drawn with an eye's bloom, a
   * lamp on a pose spread its light along a trail five times too wide, and the trail an aircraft
   * leaves in a photograph came out fainter than the sky it crossed.
   */
  static setLights(
    group: Group,
    lights: DecorLight[] | undefined,
    t: number,
    distanceM: number,
    stepMs = 0,
    relativeScale = 1,
    bloomRadiusRad = LAMP_MIN_ANGULAR_RADIUS_RAD,
    transmittance: readonly [number, number, number] = [1, 1, 1],
    eye?: Vector3
  ): void {
    if (!lights || lights.length === 0) return
    const byId = new Map(lights.map(light => [light.id, light]))
    // Where the eye is in the object's own frame, for a lamp seen from its front only (see DecorLight.beamDeg) or whose beams turn (see RotatingBeam).
    let eyeLocal: Vector3 | undefined
    if (eye && lights.some(light => light.beamDeg !== undefined || light.pattern.kind === "rotating" || light.keyframes?.some(key => key.pattern?.kind === "rotating"))) {
      group.updateWorldMatrix(true, false)
      eyeLocal = group.worldToLocal(DecorSystem.eyeScratch.copy(eye))
    }
    for (const child of group.children) {
      if (!(child instanceof Mesh)) continue
      const lightId = (child.userData as DecorMeshUserData).lightId
      if (!lightId) continue
      const light = byId.get(lightId)
      if (!light) continue
      // An instant of a POSE asks what fraction of its own interval the lamp was lit and dims it by
      // that; an instant of a MOMENT (stepMs 0, ordinary playback) asks whether it was lit at all.
      // The first is why a strobe survives at any sampling rate — its flash lands in one instant
      // with its own energy, instead of being hit or missed (see lightOnFractionBetween) — and it
      // is what draws dots at the light's own rate along a streak rather than a dotted line at the
      // sampler's. The second keeps a blink on screen a blink.
      const bearingDeg = eyeLocal && Math.atan2(eyeLocal.x - child.position.x, child.position.z - eyeLocal.z) * 180 / Math.PI
      const share = stepMs > 0 ? lightOnFractionBetween(light, t, t + stepMs, bearingDeg) : lightShareAt(light, t, bearingDeg)
      const towardEye = eyeLocal && light.beamDeg !== undefined ? DecorSystem.beamShare(light.beamDeg, child.position, eyeLocal) : 1
      child.visible = share > 0 && towardEye > 0
      const lens = light.radiusM ?? LAMP_RADIUS_M
      const scale = Math.max(1, (distanceM * bloomRadiusRad) / lens)
      const radiusM = lens * scale
      const luminancePerCandela = relativeScale / (Math.PI * radiusM * radiusM)
      const material = child.material as MeshBasicMaterial
      const base = (child.userData as DecorMeshUserData).lightColor
      if (base) {
        // As bright as it is switched then (see DecorLight.keyframes); a share of its interval lit at all already says when it was off.
        const intensity = light.keyframes?.length ? Math.max(lightStateAt(light, t).intensity, lightStateAt(light, t + stepMs).intensity) : light.intensity ?? 1
        const emitted = share * towardEye * LAMP_CANDELA * intensity * luminancePerCandela
        const rgb = [base[0] * emitted * transmittance[0], base[1] * emitted * transmittance[1], base[2] * emitted * transmittance[2]]
        // Held where the picture's half floats still tell its channels apart (see LAMP_MAX_RELATIVE): far above white, and the hue kept.
        const fit = Math.min(1, LAMP_MAX_RELATIVE / Math.max(rgb[0], rgb[1], rgb[2], 1e-30))
        material.color.setRGB(rgb[0] * fit, rgb[1] * fit, rgb[2] * fit)
      }
      child.scale.setScalar(scale)
    }
  }

  private static readonly eyeScratch = new Vector3()

  /**
   * What share of its light on its axis a lamp at `lamp` with a beam (see DecorLight.beamDeg) sends toward an eye at `eyeLocal`, both in the object's frame: a
   * cosine law raised to the power that halves it at the beam's angle, and nothing behind it. A traffic light read from across the junction is
   * dimmer than from in front of it, and dark from behind.
   */
  static beamShare(beamDeg: number, lamp: Vector3, eyeLocal: Vector3): number {
    const dx = eyeLocal.x - lamp.x
    const dy = eyeLocal.y - lamp.y
    const dz = eyeLocal.z - lamp.z
    const length = Math.hypot(dx, dy, dz)
    if (length === 0) return 1
    // The front of a decor object is its −z, where its heading points.
    const cosine = -dz / length
    if (cosine <= 0) return 0
    const exponent = Math.log(0.5) / Math.log(Math.cos((beamDeg * Math.PI) / 180))
    return Math.pow(cosine, exponent)
  }

  /** Re-tints a streetlight's lamp head / vehicle's headlights in place when their lit state
   * changes mid-recording (see Decor.ts's own resolveDecorLitAt) — every emissive part in the
   * group gets the same on/off color, which is correct today (a streetlight has one lamp, a
   * vehicle's two headlights always switch together) without needing to track parts individually.
   * A no-op for building/tree/observer: they have no emissive children (see addPart's own
   * `emissive` flag), so the loop below simply finds nothing to retint. */
  static setLit(group: Group, kind: DecorKind, lit: boolean, relativeScale = 1, lamp?: StreetLampSpec, filter?: string): void {
    // Lit, its light over its own disc (see LAMP_CANDELA); dark, a glass that gives out nothing. A streetlight's lamp as its inventory says it is,
    // where it says (see DecorObject.lamp).
    const [candela, radiusM, hue] = kind === "streetlight"
      ? [STREETLIGHT_HEAD_CANDELA * DecorSystem.lampShare(lamp), STREETLIGHT_HEAD_RADIUS_M, DecorSystem.lampHue(lamp)]
      // A lamp's flux the same all round, over the disc its shade or its bulb shows.
      : kind === "lamp"
        ? [DecorSystem.roomLampLumens(lamp) / (4 * Math.PI), lamp?.shade ? ROOM_LAMP_SHADE_RADIUS_M : ROOM_LAMP_BULB_RADIUS_M, DecorSystem.filtered(DecorSystem.roomLampHue(lamp), filter)]
        : [HEADLIGHT_CANDELA, HEADLIGHT_RADIUS_M, LIT_HEADLIGHT_COLOR]
    const luminance = lit ? (candela * relativeScale) / (Math.PI * radiusM * radiusM) : 0
    // Held where the picture's half floats still tell the channels apart, as a declared lamp is (see LAMP_MAX_RELATIVE).
    const fit = Math.min(1, LAMP_MAX_RELATIVE / Math.max(hue[0] * luminance, hue[1] * luminance, hue[2] * luminance, 1e-30))
    const color: RgbColor = [hue[0] * luminance * fit, hue[1] * luminance * fit, hue[2] * luminance * fit]
    // Traversed, not iterated over the direct children: a headlight sits inside the body group the
    // stated size scales (see build), a rung below where it used to be.
    group.traverse(child => {
      const data = child.userData as DecorMeshUserData
      // A declared lamp keeps its own regulated colour — a red port light must not be repainted
      // the warm white of a headlight just because both are emissive.
      if (!(child instanceof Mesh) || !data.emissive || data.lightId) return
      // A lamp behind a glass gives out its light over the glass the day lights (see addPart); a bare light is only its light.
      if (child.material instanceof MeshLambertMaterial) child.material.emissive.setRGB(...color)
      else (child.material as MeshBasicMaterial).color.setRGB(...color)
    })
  }

  /** The road lamp a streetlight's figures are written for: ten thousand lumens. */
  static readonly REFERENCE_LUMENS = 10000

  /** How much a streetlight's lamp gives out against the road lamp its figures are written for (see REFERENCE_LUMENS): one where nothing says. */
  static lampShare(lamp: StreetLampSpec | undefined): number {
    return lamp?.lumens ? lamp.lumens / DecorSystem.REFERENCE_LUMENS : 1
  }

  /** The colour of a streetlight's light: its colour temperature's (see LampColour), else the warm white every streetlight had. */
  static lampHue(lamp: StreetLampSpec | undefined): RgbColor {
    return lamp?.colorTemperatureK ? LampColour.ofTemperature(lamp.colorTemperatureK) : LIT_LAMP_COLOR
  }

  /** A lamp's flux, lumens: what it states, or a sixty-watt bulb's (see DecorKind "lamp"). */
  static roomLampLumens(lamp: StreetLampSpec | undefined): number {
    return lamp?.lumens ?? DecorSystem.ROOM_LAMP_LUMENS
  }

  /** A lamp's colour, of unit luminance: what it states, or a warm bulb's (ROOM_LIGHT_K). */
  static roomLampHue(lamp: StreetLampSpec | undefined): RgbColor {
    return LampColour.ofTemperature(lamp?.colorTemperatureK ?? DecorSystem.ROOM_LIGHT_K)
  }

  /**
   * A light through a coloured cloth or glass, "#rrggbb" (see DecorObject.color): each channel times what the colour lets through of it. A lamp's
   * colour is its lampshade's cloth, which its glow is seen through, or its bulb's glass, which all its light goes through (see
   * SceneRenderer.lightRoom). No colour: white, which lets all through.
   */
  static filtered(hue: RgbColor, filter: string | undefined): RgbColor {
    if (!filter) return hue
    const through = new Color(filter)
    return [hue[0] * through.r, hue[1] * through.g, hue[2] * through.b]
  }

  /** A sixty-watt incandescent bulb's flux, or the LED sold for it. */
  static readonly ROOM_LAMP_LUMENS = 800

  /** Disposes every mesh's geometry/material — Group itself owns no GPU resource of its own.
   * Traversed rather than iterated over the direct children: the body group the stated size scales
   * (see build) is one, and so were the occupant figure and a loaded model's own scene graph, whose
   * meshes this used to walk straight past and leak. */
  static dispose(group: Object3D): void {
    group.traverse(child => {
      // A cloned model's meshes share the loaded file's resources with the next build (see
      // SceneRenderer.reuseLoadedDecorModel); disposing them would blank every later copy.
      if (!(child instanceof Mesh)) return
      // SkeletonUtils gives each copy its own skeleton, including the texture of its bone poses.
      if (child instanceof SkinnedMesh) child.skeleton.dispose()
      // Only the copy's own tinted materials are its to free: the rest is the loaded file's.
      if (child.userData.sharedModel) {
        for (const own of (child.userData.tintedMaterials as Material[] | undefined) ?? []) own.dispose()
        return
      }
      child.geometry.dispose()
      if (child.userData.sharedMaterial) return
      const material = child.material
      for (const one of Array.isArray(material) ? material : [material]) one.dispose()
    })
  }
}
