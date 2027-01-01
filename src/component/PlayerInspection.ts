import { TouchHold } from "./TouchHold.js"
import { SceneFieldOverlay } from "./SceneFieldOverlay.js"
import { Magnification } from "../engine/instrument/Magnification.js"
import type { ProjectionKind } from "../engine/instrument/Instrument.js"
import type { UfoMessages } from "./messages/UfoMessages.js"

const RAD_TO_DEG = 180 / Math.PI

/**
 * What a composing element that draws the scene in 3D lends an inspection (see SceneElement): a bare player has nothing around the
 * phenomenon to look at, and so offers none.
 */
export interface InspectionScene {
  /** Turns the view away from the recorded pose, the scene and what is painted over it together (see SceneRenderer.setLookOffset). */
  setLookOffset(yawDeg: number, pitchDeg: number): void
  /** How much the slope the witness goes along raises their view, degrees, over what the pose says (see RoadGrade). */
  roadGradeDeg?(): number
  /** Where a point of the horizon `azimuthDeg` clockwise from north lands on the picture, in fractions of it (see SceneElement.horizonPointAt). */
  horizonPointAt(azimuthDeg: number): { x: number, y: number } | undefined
  /** The direction of the world a point of the picture shows as it is drawn now, from normalised device coordinates (-1..1, +y up), in
   * the scene's axes: x east, y up, z south (see SceneElement.directionAt). */
  directionAt(ndcX: number, ndcY: number): { x: number, y: number, z: number }
  /** The reader's name for the point of the compass at `azimuthDeg`. */
  compassPoint(azimuthDeg: number): string
  /** Shows the picture without what the device's exposure burns out, or as the device took it (see SceneRenderer.setUnclipped). */
  setUnclipped(unclipped: boolean): void
  setInspecting(active: boolean): void
  /** Runs `change`, which only turns the view or narrows its field: the world round the witness stays as it was (see SceneRenderer.turningView). */
  turningView?(change: () => void): void
}

/** What the player lends an inspection (see UfoElement.toggleInspection). */
export interface InspectionHost {
  readonly scene: InspectionScene
  /** The stage the picture and its controls are laid in, which the overlay is laid in too. */
  readonly stage: HTMLElement
  /** The picture: what the gestures are made on, and what the overlay lies exactly over. */
  readonly canvas: HTMLCanvasElement
  /** Where the overlay's styles go. */
  readonly root: ShadowRoot
  /** The recorded look at the instant on show, before any turn of the reader's, the field the account draws it at, unmagnified,
   * and the widest one it can be widened to (see Magnification.widestFieldDeg). */
  pose(): { headingDeg?: number, pitchDeg: number, fovDeg: number, widestDeg: number, projection: ProjectionKind, visual: boolean } | undefined
  /** How far the view is turned now (see setLookOffset). */
  look(): { yawDeg: number, pitchDeg: number }
  /** How much the picture is magnified now, and magnifies it (see Sighting.magnification). */
  readonly magnification: number
  magnify(factor: number): void
  messages(): UfoMessages | undefined
  language(): string
  /** Told when the inspection ends, by whatever gesture. */
  ended(): void
}

/**
 * Inspecting the scene from the witness's place (issue 2): the view turned by a drag, magnified by the wheel or a pinch, the heading, the
 * horizon and the field said over it, until the reader leaves it, or plays. The record is never touched: the turn is a look offset, the
 * magnification a display setting, both undone on leaving.
 *
 * Loaded only when a reader first asks to inspect (see UfoElement.toggleInspection): nobody watching a recording pays for it.
 */
export class PlayerInspection {
  static readonly CSS = `${SceneFieldOverlay.CSS}
.inspecting canvas#canvas, .inspecting #canvas { cursor: grab; }
.inspecting #canvas[data-cursor="select"] { cursor: pointer; }
.inspecting.inspect-dragging canvas#canvas, .inspecting.inspect-dragging #canvas { cursor: grabbing; }
/* Under the heading, clear of the bar the controls show in at the bottom. */
.sfo-inspect { left: 50%; top: 40px; transform: translateX(-50%); color: #fff; }
/* Under the title when there is one, and in the middle of the width the map leaves (its own width, see .observer-map-panel) until the
   reader has placed it elsewhere (see MapPanelFrame). */
.stage:has(.player-title:not([hidden])) .sfo-heading { top: 44px; }
.stage:has(.player-title:not([hidden])) .sfo-inspect { top: 74px; }
.stage:has(.observer-map-panel:not([hidden], .placed)) :is(.sfo-heading, .sfo-inspect) {
  left: calc((100% - clamp(140px, 30%, 280px)) / 2); max-width: calc(100% - clamp(140px, 30%, 280px) - 24px);
  box-sizing: border-box; white-space: normal; text-align: center;
}
.stage:has(.observer-map-panel.on-the-left:not([hidden], .placed)) :is(.sfo-heading, .sfo-inspect) { left: calc((100% + clamp(140px, 30%, 280px)) / 2); }
/* A narrow picture shows no map (see ufoTemplate) and has no room for a title over these. */
@container (max-width: 420px) {
  .stage.inspecting .player-title { display: none; }
  .stage.stage.stage.stage .sfo-heading { top: 10px; left: 50%; max-width: none; }
  .stage.stage.stage.stage .sfo-inspect { top: 40px; left: 50%; max-width: none; white-space: nowrap; }
}
`

  /** How much one notch of a wheel (deltaY of 100) magnifies. */
  private static readonly WHEEL_ZOOM_PER_100 = 1.25
  /** How much one press of + or - magnifies. */
  private static readonly KEY_ZOOM = 1.5
  /** How many turns at most keep a point of the sky under the pointer, and how close is held, degrees (see keepUnder). */
  private static readonly HOLD_PASSES = 12
  private static readonly HELD_DEG = 0.001
  /** How close to 1 a magnification is none. */
  private static readonly UNMAGNIFIED = 1e-6

  private readonly overlay: SceneFieldOverlay
  /** A finger turns the view while inspecting, and scrolls the page again once done. */
  private readonly touchHold: TouchHold
  private active = false
  /** The pointers down on the picture: one turns the view, two pinch it. */
  private readonly pointers = new Map<number, { x: number, y: number }>()
  private drag?: { sky: { azimuthDeg: number, altitudeDeg: number } }
  private pinch?: { distance: number, factor: number }
  /** Where the mouse is over the picture, on the page: what the keys magnify around. Undefined while it is elsewhere. */
  private hover?: { x: number, y: number }
  private hudFrame = 0

  constructor(private readonly host: InspectionHost) {
    if (!host.root.getElementById("player-inspection-css")) {
      const style = document.createElement("style")
      style.id = "player-inspection-css"
      style.textContent = PlayerInspection.CSS
      host.root.append(style)
    }
    this.touchHold = new TouchHold(host.canvas)
    this.overlay = new SceneFieldOverlay(host.stage, () => host.canvas)
  }

  get isActive(): boolean {
    return this.active
  }

  start(): void {
    if (this.active) return
    this.active = true
    this.host.scene.setInspecting(true)
    const { canvas, stage } = this.host
    stage.classList.add("inspecting")
    this.touchHold.hold()
    canvas.addEventListener("pointerdown", this.onPointerDown)
    canvas.addEventListener("pointermove", this.onPointerMove)
    canvas.addEventListener("pointerup", this.onPointerUp)
    canvas.addEventListener("pointercancel", this.onPointerUp)
    canvas.addEventListener("pointerleave", this.onPointerLeave)
    canvas.addEventListener("wheel", this.onWheel, { passive: false })
    document.addEventListener("keydown", this.onKey, true)
    document.addEventListener("keyup", this.onKeyUp, true)
    window.addEventListener("blur", this.onBlur)
    this.showHud()
  }

  /** Back to the witness's own look: the view turned back and the magnification undone. */
  stop(): void {
    if (!this.active) return
    this.active = false
    this.host.scene.setInspecting(false)
    const { canvas, stage } = this.host
    stage.classList.remove("inspecting", "inspect-dragging")
    this.touchHold.release()
    canvas.removeEventListener("pointerdown", this.onPointerDown)
    canvas.removeEventListener("pointermove", this.onPointerMove)
    canvas.removeEventListener("pointerup", this.onPointerUp)
    canvas.removeEventListener("pointercancel", this.onPointerUp)
    canvas.removeEventListener("pointerleave", this.onPointerLeave)
    canvas.removeEventListener("wheel", this.onWheel)
    document.removeEventListener("keydown", this.onKey, true)
    document.removeEventListener("keyup", this.onKeyUp, true)
    window.removeEventListener("blur", this.onBlur)
    this.unclip(false)
    this.pointers.clear()
    this.drag = undefined
    this.pinch = undefined
    this.hover = undefined
    cancelAnimationFrame(this.hudFrame)
    this.overlay.hide()
    this.host.magnify(1)
    this.host.scene.setLookOffset(0, 0)
    this.host.ended()
  }

  /** The instant on show has changed (a seek), or the picture its size: the heading and the horizon said again. */
  refresh(): void {
    if (!this.active) return
    // Another instant may be drawn at another field, which the same magnification would take out of bounds.
    this.zoom(this.host.magnification)
    this.showHud()
  }

  private turn(yawDeg: number, pitchDeg: number): void {
    const pose = this.host.pose()
    const recorded = pose?.pitchDeg ?? 0
    // Never past the zenith nor the nadir: the whole look, recorded and turned, stays within a quarter turn of the horizon.
    const pitch = Math.max(-90 - recorded, Math.min(90 - recorded, pitchDeg))
    const yaw = ((yawDeg % 360) + 540) % 360 - 180
    this.host.scene.setLookOffset(yaw, pitch)
    this.showHud()
  }

  /** A point of the picture, from the pointer's place on the page, in normalised device coordinates (-1..1, +y up). */
  private ndc(clientX: number, clientY: number): { x: number, y: number } {
    const rect = this.host.canvas.getBoundingClientRect()
    return { x: (clientX - rect.left) / rect.width * 2 - 1, y: 1 - (clientY - rect.top) / rect.height * 2 }
  }

  /** The point of the sky the picture shows at `at` as it is drawn now, degrees clockwise from north and above the horizon. */
  private skyAt(at: { x: number, y: number }): { azimuthDeg: number, altitudeDeg: number } {
    // The scene's axes: x east, y up, z south.
    const { x, y, z } = this.host.scene.directionAt(at.x, at.y)
    return { azimuthDeg: Math.atan2(x, -z) * RAD_TO_DEG, altitudeDeg: Math.asin(Math.max(-1, Math.min(1, y))) * RAD_TO_DEG }
  }

  /**
   * Turns the view until the point of the sky `sky` is under `at` again: the sky held by the pointer that grabbed it, or under the one that
   * magnifies it. Asked of the scene itself (see SceneElement.directionAt), so that it holds whatever the projection, the field and the
   * tilt: turning by the difference is exact at the horizon, a second turn makes it so above it,
   * and near the edges of a very wide field it takes up to ten.
   */
  private keepUnder(sky: { azimuthDeg: number, altitudeDeg: number }, at: { x: number, y: number }): void {
    for (let pass = 0; pass < PlayerInspection.HOLD_PASSES; pass++) {
      const now = this.skyAt(at)
      const azimuthDeg = ((sky.azimuthDeg - now.azimuthDeg) % 360 + 540) % 360 - 180
      const altitudeDeg = sky.altitudeDeg - now.altitudeDeg
      if (Math.abs(azimuthDeg) < PlayerInspection.HELD_DEG && Math.abs(altitudeDeg) < PlayerInspection.HELD_DEG) return
      const look = this.host.look()
      this.turn(look.yawDeg + azimuthDeg, look.pitchDeg + altitudeDeg)
    }
  }

  /** Magnifies to `factor`, or widens under 1 (an account drawn at a narrow field is not the end of what stood round the witness), the point of the sky at `at` (normalised device coordinates) staying under it. */
  private zoom(factor: number, at = { x: 0, y: 0 }): void {
    const pose = this.host.pose()
    if (!pose) return
    // The account's own field is always within reach, however narrow or wide.
    const max = Math.max(1, Magnification.factorFor(pose.fovDeg, Magnification.MIN_FIELD_DEG, pose.projection))
    const min = Math.min(1, Magnification.factorFor(pose.fovDeg, pose.widestDeg, pose.projection))
    // Notches in and out again come back to the account's own field, not a rounding away from it.
    const exact = Math.abs(factor - 1) < PlayerInspection.UNMAGNIFIED ? 1 : factor
    const clamped = Math.max(min, Math.min(max, exact))
    if (clamped === this.host.magnification) return
    const sky = this.skyAt(at)
    this.host.magnify(clamped)
    this.keepUnder(sky, at)
    this.showHud()
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.pointerType === "mouse") return
    event.preventDefault()
    this.host.canvas.setPointerCapture(event.pointerId)
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    this.beginGesture()
  }

  /** A drag from the one pointer down, or a pinch between two: each from where it starts, so that nothing drifts. */
  private beginGesture(): void {
    const points = [...this.pointers.values()]
    if (points.length === 1) {
      this.drag = { sky: this.skyAt(this.ndc(points[0].x, points[0].y)) }
      this.pinch = undefined
      this.host.stage.classList.add("inspect-dragging")
    } else if (points.length === 2) {
      this.drag = undefined
      this.pinch = { distance: Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y), factor: this.host.magnification }
    }
  }

  private readonly onPointerLeave = (): void => {
    this.hover = undefined
  }

  /** The middle of what the keys magnify: the point under the mouse, or the picture's centre when it is not over the picture. */
  private keyCentre(): { x: number, y: number } | undefined {
    return this.hover && this.ndc(this.hover.x, this.hover.y)
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") this.hover = { x: event.clientX, y: event.clientY }
    if (!this.pointers.has(event.pointerId)) return
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const points = [...this.pointers.values()]
    if (this.drag && points.length === 1) {
      // The sky is grabbed: the point of it pressed on stays under the pointer.
      this.keepUnder(this.drag.sky, this.ndc(event.clientX, event.clientY))
    } else if (this.pinch && points.length === 2 && this.pinch.distance > 0) {
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
      this.zoom(this.pinch.factor * distance / this.pinch.distance, this.ndc((points[0].x + points[1].x) / 2, (points[0].y + points[1].y) / 2))
    }
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId)
    this.host.stage.classList.remove("inspect-dragging")
    // One finger left of a pinch goes on turning the view from where it now is.
    if (this.pointers.size > 0) this.beginGesture()
    else {
      this.drag = undefined
      this.pinch = undefined
    }
  }

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault()
    // Lines and pages counted as notches, as the browsers that report them mean.
    const delta = event.deltaMode === 0 ? event.deltaY : event.deltaY * 100
    this.zoom(this.host.magnification * Math.pow(PlayerInspection.WHEEL_ZOOM_PER_100, -delta / 100), this.ndc(event.clientX, event.clientY))
  }

  /** Whether the picture is shown without what the device's exposure burns out: while Shift is held, Alt being the tooltip's detail. */
  private unclipped = false

  private unclip(unclipped: boolean): void {
    if (unclipped === this.unclipped) return
    this.unclipped = unclipped
    this.host.scene.setUnclipped(unclipped)
    if (this.active) this.showHud()
  }

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (event.key === "Shift") this.unclip(false)
  }

  /** A Shift let go in another window is never heard here. */
  private readonly onBlur = (): void => this.unclip(false)

  private readonly onKey = (event: KeyboardEvent): void => {
    if (event.key === "Shift") {
      this.unclip(true)
      return
    }
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === "Escape") {
      // Leaves the inspection, not the fullscreen: the browser's own Escape has already been had by then if it was fullscreen.
      event.preventDefault()
      this.stop()
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault()
      this.zoom(this.host.magnification * PlayerInspection.KEY_ZOOM, this.keyCentre())
    } else if (event.key === "-") {
      event.preventDefault()
      this.zoom(this.host.magnification / PlayerInspection.KEY_ZOOM, this.keyCentre())
    }
  }

  /** Says the heading, the horizon and the field, once the scene has been drawn with the turn just made (on the next frame). */
  private showHud(): void {
    cancelAnimationFrame(this.hudFrame)
    this.hudFrame = requestAnimationFrame(() => this.paintHud())
  }

  private paintHud(): void {
    const messages = this.host.messages()
    const pose = this.host.pose()
    if (!this.active || !messages || !pose) return
    const look = this.host.look()
    const language = this.host.language()
    const shown = (value: number) => (Math.round(value * 10) / 10).toLocaleString(language, { maximumFractionDigits: 1 })
    // Widened, a tenth is too coarse: ×0.08 would be said ×0.1.
    const times = this.host.magnification < 1
      ? this.host.magnification.toLocaleString(language, { maximumSignificantDigits: 2 }) : shown(this.host.magnification)
    const pointAt = (azimuth: number) => this.host.scene.horizonPointAt(azimuth)
    const name = (azimuth: number) => this.host.scene.compassPoint(azimuth)
    let heading: Parameters<SceneFieldOverlay["orientation"]>[0]
    if (pose.headingDeg !== undefined) {
      const facing = (((pose.headingDeg + look.yawDeg) % 360) + 360) % 360
      heading = {
        label: messages.inspectHeading.replaceAll("{deg}", shown(facing)).replaceAll("{point}", name(facing)),
        compass: SceneFieldOverlay.compass(pointAt, name)
      }
    }
    const horizon = {
      line: SceneFieldOverlay.horizonLine(pointAt),
      label: messages.inspectHorizon.replaceAll("{deg}", shown(pose.pitchDeg + (this.host.scene.roadGradeDeg?.() ?? 0) + look.pitchDeg))
    }
    const badge = document.createElement("div")
    badge.className = "sfo-pill sfo-inspect"
    const field = Magnification.fieldDeg(pose.fovDeg, this.host.magnification, pose.projection)
    badge.textContent = messages.inspectBadge.replaceAll("{deg}", shown(field)).replaceAll("{times}", times)
      + (pose.visual ? ` · ${messages.inspectObjective}` : "")
      + (!pose.visual && this.unclipped ? ` · ${messages.inspectUnclipped}` : "")
    this.overlay.orientation(heading, horizon, badge)
  }
}
