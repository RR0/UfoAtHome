import { ApparentSize } from "../shape/ApparentSize.js"
import { Magnification } from "../instrument/Magnification.js"
import { ImageProjection, type CameraDirection } from "../instrument/ImageProjection.js"
import type { Shape, ShapeAim, ShapeBounds } from "../shape/Shape.js"
import { Sighting, resolveRecordedPoseAt } from "../model/Sighting.js"
import type { ObserverPose } from "../model/ObserverTrack.js"
import { Instruments } from "../instrument/Instrument.js"
import type { Instrument } from "../instrument/Instrument.js"

/**
 * Reconciles a recording's stated angular sizes with the pixel boxes it is drawn as — the one
 * place the two representations of a shape's size ever meet.
 *
 * A file states an angle (see BaseShape.angular): that is what the observer perceived, and it is
 * independent of the canvas it was authored on or the field of view it was authored at. A drawing
 * needs pixels. So the angle is projected to pixels on the way IN and recovered from them on the
 * way OUT, and nothing in between has to think about it: every editing gesture, hit-test and
 * renderer keeps working on `bounds` exactly as before.
 *
 * The projection runs against the pose's own field of view AT THAT KEYFRAME's instant, not a fixed
 * 60 degrees — a recording whose observer zooms (or one authored at another fov entirely) then
 * still draws each instant at the size its own angle implies — and through the sighting's own
 * INSTRUMENT, since an eye and a camera lens turn the same angle into different pixels (see
 * ImageProjection).
 */
export class SightingShapes {
  /** What a recording without any observer track is assumed to have been seen through: its own
   * INSTRUMENT's field (see Instruments.fieldOfViewDeg), which for an eye is the unaided sixty
   * degrees and for a 50 mm lens is twenty-seven. Only ever reached by a file too old to carry a
   * observerTrack, or one that never stated a pose. */
  static fovOf(sighting: Sighting, t: number): number {
    return resolveRecordedPoseAt(sighting, t)?.fovDeg ?? Instruments.fieldOfViewDeg(sighting.instrumentAt(t))
  }

  /**
   * Fills in every shape's angular extent from the box it is currently drawn as — run just before
   * writing a file, so what gets stored is the perception rather than the pixels.
   *
   * Deliberately unconditional: it overwrites any angular extent already there rather than
   * preserving it. Between load and save, `bounds` is the live value every editing gesture moves,
   * so at save time the drawing IS the newer statement; keeping a stale angle would silently undo
   * the author's last resize.
   */
  static toAngular(sighting: Sighting): void {
    this.eachKeyframe(sighting, (shape, projection) => {
      const angular = projection.ofBounds(shape.bounds)
      // The same shape when it already says so: a shape left as it is lets what was written of it be written again as it was.
      return shape.angular?.widthDeg === angular.widthDeg && shape.angular.heightDeg === angular.heightDeg ? shape : { ...shape, angular }
    })
  }

  /**
   * Re-derives every shape's drawn size from the angle it states — run just after reading a file,
   * which is what makes the angle authoritative rather than decorative.
   *
   * Resizes about the shape's own center: `bounds.x/y` is a position, which the angular extent
   * says nothing about and must not disturb. A polygon's `points` are relative to the box and are
   * rescaled with it, exactly as a handle drag would (see ShapeHandles.resizeShape) — otherwise an
   * outline would keep the old box's scale and drift off its own shape.
   *
   * Shapes with no stated angle are left exactly as drawn. That is a recording made before this
   * existed: its pixels are all it ever had, and inventing an angle for it here would be no more
   * informed than reading them at load time — which toAngular will do anyway the first time it is
   * saved.
   */
  static toBounds(sighting: Sighting): void {
    this.eachKeyframe(sighting, (shape, projection) => this.sizedFromAngle(shape, projection))
  }

  /** One shape as toBounds draws it: its box at the size its angle states, about its own centre, its outline with it. */
  private static sizedFromAngle(shape: Shape, projection: ImageProjection): Shape {
    if (!shape.angular) return shape
    const { width, height } = projection.toBoundsSize(shape.angular)
    const bounds = {
      x: shape.bounds.x + (shape.bounds.width - width) / 2,
      y: shape.bounds.y + (shape.bounds.height - height) / 2,
      width,
      height
    }
    if (shape.kind !== "polygon") return { ...shape, bounds }
    const scaleX = shape.bounds.width === 0 ? 1 : width / shape.bounds.width
    const scaleY = shape.bounds.height === 0 ? 1 : height / shape.bounds.height
    return { ...shape, bounds, points: shape.points.map(point => ({ x: point.x * scaleX, y: point.y * scaleY })) }
  }

  /**
   * Fills in every shape's DIRECTION from where it is currently drawn and where the observer was
   * looking — run just before writing a file, alongside toAngular, and unconditional for the same
   * reason: between load and save `bounds` is what every editing gesture moved, so the drawing is
   * the newer statement.
   *
   * Skipped for a keyframe whose pose states no heading. There is nothing to measure an azimuth
   * from, and a shape aimed from an assumed north would be worse than one aimed from nothing.
   *
   * And skipped for a shape still drawn exactly where its own stated direction puts it, which is
   * every shape nobody has moved. The drawing is only the newer statement once it has been moved;
   * until then it is a copy of the direction, and a lossy one: a direction off the side of the
   * picture is drawn at a fixed OFF_CANVAS_PX, the same pixel for 100° off and for 170°, and reading
   * a direction back from that pixel turned Zamora's craft, behind him while he ran, from 197° to
   * 263°. Since anything that serialises the recording runs this — an assessor reading the plain
   * values did, the moment a player loaded — that was a file corrupted by being looked at.
   */
  static toAim(sighting: Sighting): void {
    this.eachKeyframe(sighting, (shape, projection, pose, instrument) => {
      const stated = shape.aim && this.positionOf(instrument, shape.aim, shape.bounds, projection, pose)
      if (stated && Math.abs(stated.x - shape.bounds.x) < SightingShapes.UNMOVED_PX && Math.abs(stated.y - shape.bounds.y) < SightingShapes.UNMOVED_PX) {
        return shape
      }
      const aim = this.aimFrom(instrument, projection, pose, shape.bounds)
      return aim ? { ...shape, aim } : shape
    })
  }

  /** Under this, a box is where its direction put it and has not been moved — a gesture is whole
   * pixels, a round trip through the projection is a rounding error. */
  private static readonly UNMOVED_PX = 0.01

  /**
   * The direction a box drawn at `bounds` states at instant `t` — what an editing gesture has to
   * write beside the box it moved, so that the scene, which stands a shape along its stated
   * direction, and the overlay, which draws the box, keep saying the same thing between two
   * saves. Undefined when the pose states no heading, for toAim's own reason.
   */
  static aimOf(sighting: Sighting, t: number, bounds: ShapeBounds): ShapeAim | undefined {
    const instrument = sighting.instrumentAt(t)
    const projection = ImageProjection.of(instrument, ApparentSize.CANVAS_HEIGHT_PX, this.fovOf(sighting, t))
    return this.aimFrom(instrument, projection, resolveRecordedPoseAt(sighting, t), bounds)
  }

  private static aimFrom(
    instrument: Instrument,
    projection: ImageProjection,
    pose: ObserverPose | undefined,
    bounds: ShapeBounds
  ): ShapeAim | undefined {
    if (pose?.headingDeg === undefined) return undefined
    const centre = this.frameCentre(instrument)
    // Which direction of the camera the point stands for: what a picture has of a direction, whatever the projection.
    const { across, up, ahead } = projection.directionAt(bounds.x + bounds.width / 2 - centre.x, centre.y - (bounds.y + bounds.height / 2))
    const roll = (pose.rollDeg ?? 0) * SightingShapes.RAD
    const pitch = pose.pitchDeg * SightingShapes.RAD
    // Out of the camera: its roll, then its pitch, then its heading, as the scene turns it (see SceneRenderer.setObserverPose).
    const right = across * Math.cos(roll) - up * Math.sin(roll)
    const above = across * Math.sin(roll) + up * Math.cos(roll)
    const forward = ahead * Math.cos(pitch) - above * Math.sin(pitch)
    const height = ahead * Math.sin(pitch) + above * Math.cos(pitch)
    const turn = Math.atan2(right, forward) / SightingShapes.RAD
    return {
      azimuthDeg: (((pose.headingDeg + turn) % 360) + 360) % 360,
      altitudeDeg: Math.asin(Math.max(-1, Math.min(1, height))) / SightingShapes.RAD
    }
  }

  private static readonly RAD = Math.PI / 180

  /**
   * Re-derives every shape's drawn POSITION from the direction it states — run just after reading a
   * file, which is what makes the direction authoritative rather than decorative, exactly as
   * toBounds does for the stated size.
   *
   * This is the step that lets a observer turn their head. Without it a recording only ever said
   * "so many degrees left of wherever I was facing", so editing the pose swung the phenomenon
   * around the sky along with the camera — and a thing described as sitting on the ground went with
   * the observer when they turned away from it.
   *
   * A direction more than a right angle off the axis is not on this canvas at all, and is placed
   * frankly off it rather than through a tangent that would fold it back into view. That is not a
   * failure: it is a observer who has looked away, and it is the whole reason this exists.
   */
  static toPosition(sighting: Sighting): void {
    this.eachKeyframe(sighting, (shape, projection, pose, instrument) => this.placedByAim(instrument, shape, projection, pose))
  }

  /**
   * A shape resolved at `t`, its box where the direction it states puts it through the pose of that instant: between two keyframes the
   * direction goes along the sky, a curve on the picture, where the box alone went straight from one pixel to the other, and a frame or a
   * click beside the phenomenon the scene draws. The very shape given when its box is already there, or when it states no direction.
   */
  static drawnAt(sighting: Sighting, t: number, shape: Shape): Shape {
    if (!shape.aim) return shape
    const pose = resolveRecordedPoseAt(sighting, t)
    if (pose?.headingDeg === undefined) return shape
    const instrument = sighting.instrumentAt(t)
    const projection = ImageProjection.of(instrument, ApparentSize.CANVAS_HEIGHT_PX, pose.fovDeg)
    const position = this.positionOf(instrument, shape.aim, shape.bounds, projection, pose)
    if (!position) return shape
    const unmoved = Math.abs(position.x - shape.bounds.x) < SightingShapes.UNMOVED_PX && Math.abs(position.y - shape.bounds.y) < SightingShapes.UNMOVED_PX
    return unmoved ? shape : { ...shape, bounds: { ...shape.bounds, ...position } }
  }

  /** One shape as toPosition draws it: its box where its direction puts it, when the pose has a heading to put it from. */
  private static placedByAim(instrument: Instrument, shape: Shape, projection: ImageProjection, pose: ObserverPose | undefined): Shape {
    const position = shape.aim && this.positionOf(instrument, shape.aim, shape.bounds, projection, pose)
    if (!position) return shape
    // The very shape when it is already there: a turn of the look at one instant leaves those of the others as they are.
    if (Math.abs(position.x - shape.bounds.x) < SightingShapes.SAME_PX && Math.abs(position.y - shape.bounds.y) < SightingShapes.SAME_PX) return shape
    return { ...shape, bounds: { ...shape.bounds, ...position } }
  }

  /**
   * Which shapes of which keyframes need not state their box and their outline in a file written thin (see KeyframeCompletion.thin):
   * those whose box and outline loading draws again by itself, from their angle and their direction (see toBounds, toPosition), within
   * a rounding error. Worked out by loading the shapes as they would be written: each held from what was written of it before, its
   * box and outline left out, then sized and placed as a load does; where that is not the box and outline in memory, they are written.
   * A shape is written whole where it first appears. Keyed by the keyframe's index and the shape's source.
   */
  static derivable(sighting: Sighting): (keyframe: number, sourceId: string) => boolean {
    const leftOut = new Set<string>()
    const held = new Map<string, Shape>()
    const previous = new Map<string, Shape>()
    sighting.timeline.allKeyframes.forEach((keyframe, index) => {
      const pose = resolveRecordedPoseAt(sighting, keyframe.t)
      const instrument = sighting.instrumentAt(keyframe.t)
      const projection = ImageProjection.of(instrument, ApparentSize.CANVAS_HEIGHT_PX, this.fovOf(sighting, keyframe.t))
      for (const { sourceId, shape } of keyframe.shapes) {
        const was = previous.get(sourceId)
        const before = held.get(sourceId)
        previous.set(sourceId, shape)
        if (!was || !before) {
          held.set(sourceId, shape)
          continue
        }
        // What is written of it but its box and outline (what changed), over what loading holds of it.
        const written = Object.fromEntries(Object.entries(shape).filter(([key, value]) =>
          key !== "bounds" && key !== "points" && JSON.stringify(value) !== JSON.stringify((was as unknown as Record<string, unknown>)[key])))
        const read = { ...before, ...written } as Shape
        const loaded = this.placedByAim(instrument, this.sizedFromAngle(read, projection), projection, pose)
        if (SightingShapes.near(loaded, shape)) {
          leftOut.add(`${index}:${sourceId}`)
          held.set(sourceId, read)
        } else {
          // Written: what changed, and the box and outline again when they were left out before (see KeyframeCompletion.thin), so that
          // what loading holds of it is what memory holds.
          held.set(sourceId, shape)
        }
      }
    })
    return (keyframe, sourceId) => leftOut.has(`${keyframe}:${sourceId}`)
  }

  /** How far apart, in pixels, a box or a point drawn again may be from the one in memory and be the same: rounding, not a move. */
  private static readonly SAME_PX = 1e-6

  private static near(loaded: Shape, shape: Shape): boolean {
    const close = (a: number, b: number) => Math.abs(a - b) <= SightingShapes.SAME_PX * Math.max(1, Math.abs(b))
    const a = loaded.bounds
    const b = shape.bounds
    if (!close(a.x, b.x) || !close(a.y, b.y) || !close(a.width, b.width) || !close(a.height, b.height)) return false
    if (shape.kind !== "polygon" || loaded.kind !== "polygon") return true
    return loaded.points.length === shape.points.length && loaded.points.every((point, i) => close(point.x, shape.points[i].x) && close(point.y, shape.points[i].y))
  }

  /** Where a box of these dimensions is drawn when it states this direction, or undefined when the
   * pose states no heading to draw it from. */
  private static positionOf(instrument: Instrument, aim: ShapeAim, bounds: ShapeBounds, projection: ImageProjection, pose: ObserverPose | undefined):
    { x: number; y: number } | undefined {
    if (pose?.headingDeg === undefined) return undefined
    const centre = this.frameCentre(instrument)
    const turn = (aim.azimuthDeg - pose.headingDeg) * SightingShapes.RAD
    const altitude = aim.altitudeDeg * SightingShapes.RAD
    const pitch = pose.pitchDeg * SightingShapes.RAD
    const roll = (pose.rollDeg ?? 0) * SightingShapes.RAD
    const right = Math.cos(altitude) * Math.sin(turn)
    const forward = Math.cos(altitude) * Math.cos(turn)
    const height = Math.sin(altitude)
    // Into the camera: aimFrom read backwards.
    const ahead = forward * Math.cos(pitch) + height * Math.sin(pitch)
    const above = height * Math.cos(pitch) - forward * Math.sin(pitch)
    const across = right * Math.cos(roll) + above * Math.sin(roll)
    const up = above * Math.cos(roll) - right * Math.sin(roll)
    const offset = this.offsetPx(projection, { across, up, ahead })
    return { x: centre.x + offset.x - bounds.width / 2, y: centre.y - offset.y - bounds.height / 2 }
  }

  /** Where the axis of the image falls, in the pixels every shape's bounds are expressed in. */
  private static frameCentre(instrument: Instrument): { x: number; y: number } {
    return {
      x: Instruments.frameWidthPx(instrument, ApparentSize.CANVAS_HEIGHT_PX) / 2,
      y: ApparentSize.CANVAS_HEIGHT_PX / 2
    }
  }

  /** Where that direction falls from the picture's centre, pixels (y up) — pushed frankly off the canvas, the way it lies, past where its
   * projection has an answer (a rectilinear one's tangent would fold it back into view, pointing behind the observer at something in
   * front of them). Straight behind, any way out of the picture is as good as another. */
  private static offsetPx(projection: ImageProjection, direction: CameraDirection): { x: number; y: number } {
    const offset = projection.offsetPx(direction)
    if (offset) return offset
    const sideways = Math.hypot(direction.across, direction.up)
    return sideways === 0
      ? { x: SightingShapes.OFF_CANVAS_PX, y: 0 }
      : { x: SightingShapes.OFF_CANVAS_PX * direction.across / sideways, y: SightingShapes.OFF_CANVAS_PX * direction.up / sideways }
  }

  /** Far enough outside any canvas this project draws that nothing of the shape reaches it. */
  private static readonly OFF_CANVAS_PX = 100000

  /**
   * Re-expresses a whole recording for a different instrument — what has to happen the moment the
   * declared instrument changes, and what the case files themselves went through when they stopped
   * being rendered as photographs.
   *
   * Sizes follow from the stated angles, as always. POSITIONS have to move too, and that is the
   * part it would be easy to miss: a pixel only names a direction once a projection is named, so a
   * shape 9 degrees off-axis sits 371 px across a lens's image and 375 px across an eye's. Leaving
   * positions alone while resizing each shape about its own old centre is exactly how an object
   * drawn in several parts comes apart — the fuselage grows, its windows stay put.
   *
   * Radially, about the centre of the image: an angle off-axis is an angle off-axis whichever way
   * the point lies, and only its distance from the axis is projection-dependent.
   */
  static reproject(sighting: Sighting, previous: Instrument, fieldBefore?: ReadonlyMap<number, number>): void {
    // The two frames are not the same size. A change of instrument is a change of FORMAT as well as
    // of projection — the same silicon held upright is 270 pixels wide where an eye's frame is 640 —
    // and every stored bound is measured from its own frame's left edge. So a shape is taken out of
    // the old centre and put back around the new one; leaving the centre where it was would slide
    // every shape sideways by half the difference, which is a account being edited by a picker.
    // The HEIGHT never moves (see Instruments.frameWidthPx), so nothing shifts vertically.
    const fromHalfWidth = Instruments.frameWidthPx(previous, ApparentSize.CANVAS_HEIGHT_PX) / 2
    const toHalfWidth = Instruments.frameWidthPx(sighting.instrument, ApparentSize.CANVAS_HEIGHT_PX) / 2
    const halfHeight = ApparentSize.CANVAS_HEIGHT_PX / 2
    for (const keyframe of [...sighting.timeline.allKeyframes]) {
      // A keyframe seen through another instrument than the recording's (see ObserverPose.instrument) was drawn in that one's frame,
      // which changing the recording's own does not touch.
      if (!sighting.ownInstrumentAt(keyframe.t)) continue
      // TWO fields, not one, and getting this wrong moved every off-centre shape in the sky. An
      // instrument brings its own field with it (see Instruments.fieldOfViewDeg), so by the time
      // this runs the recording may already state a different one than the pixels were drawn under.
      // The old pixels have to be read under the OLD field and written under the new: read both
      // under the new one and a shape 19 degrees off-axis comes out at 9, which is the reconstruction
      // quietly moving what a observer drew.
      const toFovDeg = this.fovOf(sighting, keyframe.t)
      const fromFovDeg = fieldBefore?.get(keyframe.t) ?? toFovDeg
      const from = ImageProjection.of(previous, ApparentSize.CANVAS_HEIGHT_PX, fromFovDeg)
      const to = ImageProjection.of(sighting.instrument, ApparentSize.CANVAS_HEIGHT_PX, toFovDeg)
      sighting.timeline.addKeyframe(
        keyframe.t,
        keyframe.shapes.map(state => {
          const { bounds } = state.shape
          // The direction the old picture put it in, put where the new one puts that direction.
          const direction = from.directionAt(bounds.x + bounds.width / 2 - fromHalfWidth, halfHeight - (bounds.y + bounds.height / 2))
          const offset = this.offsetPx(to, direction)
          const moved = {
            ...bounds,
            x: toHalfWidth + offset.x - bounds.width / 2,
            y: halfHeight - offset.y - bounds.height / 2
          }
          return { ...state, shape: { ...state.shape, bounds: moved } }
        })
      )
    }
    // Now that every shape sits where the new projection puts it, its size follows from its own
    // stated angle — about the centre it has just been moved to.
    this.toBounds(sighting)
  }

  /**
   * Moves every shape to where its direction falls once the field it is drawn at has changed with the instrument unchanged — a reader
   * magnifying the picture (see Sighting.magnification) — each keyframe through the instrument it was seen through, and sizes it to its
   * stated angle. `fieldBefore` is the field each keyframe was drawn at, captured before the change, as for reproject.
   */
  static refield(sighting: Sighting, fieldBefore: ReadonlyMap<number, number>): void {
    const halfHeight = ApparentSize.CANVAS_HEIGHT_PX / 2
    for (const keyframe of [...sighting.timeline.allKeyframes]) {
      const toFovDeg = this.fovOf(sighting, keyframe.t)
      const fromFovDeg = fieldBefore.get(keyframe.t) ?? toFovDeg
      if (Math.abs(fromFovDeg - toFovDeg) < 1e-9) continue
      const instrument = sighting.instrumentAt(keyframe.t)
      const halfWidth = Instruments.frameWidthPx(instrument, ApparentSize.CANVAS_HEIGHT_PX) / 2
      const from = ImageProjection.of(instrument, ApparentSize.CANVAS_HEIGHT_PX, fromFovDeg)
      const to = ImageProjection.of(instrument, ApparentSize.CANVAS_HEIGHT_PX, toFovDeg)
      sighting.timeline.addKeyframe(
        keyframe.t,
        keyframe.shapes.map(state => {
          const { bounds } = state.shape
          const direction = from.directionAt(bounds.x + bounds.width / 2 - halfWidth, halfHeight - (bounds.y + bounds.height / 2))
          const offset = this.offsetPx(to, direction)
          // A shape that states its angle is sized from it below; one drawn before angles were stated keeps its pixels, magnified alike.
          const scale = state.shape.angular ? 1 : Magnification.factorFor(fromFovDeg, toFovDeg, instrument.projection)
          const width = bounds.width * scale
          const height = bounds.height * scale
          const moved = { x: halfWidth + offset.x - width / 2, y: halfHeight - offset.y - height / 2, width, height }
          const shape = state.shape.kind === "polygon" && scale !== 1
            ? { ...state.shape, bounds: moved, points: state.shape.points.map(point => ({ x: point.x * scale, y: point.y * scale })) }
            : { ...state.shape, bounds: moved }
          return { ...state, shape }
        })
      )
    }
    this.toBounds(sighting)
  }

  /** Rewrites every shape of every keyframe through `transform`, going through the timeline's own
   * addKeyframe rather than mutating its keyframes in place — same reason anything else does: the
   * timeline owns its ordering and its per-source merge, and a shape rewritten behind its back
   * would be the one write in the codebase that doesn't. */
  private static eachKeyframe(
    sighting: Sighting,
    transform: (shape: Shape, projection: ImageProjection, pose: ObserverPose | undefined, instrument: Instrument) => Shape
  ): void {
    const { timeline } = sighting
    for (const keyframe of [...timeline.allKeyframes]) {
      const pose = resolveRecordedPoseAt(sighting, keyframe.t)
      const fovDeg = this.fovOf(sighting, keyframe.t)
      // Through the instrument looked through then (see Sighting.instrumentAt): its frame is the one the shapes were drawn in.
      const instrument = sighting.instrumentAt(keyframe.t)
      const projection = ImageProjection.of(instrument, ApparentSize.CANVAS_HEIGHT_PX, fovDeg)
      // A keyframe none of whose shapes changed is left as it is, the very same object: every save used to make them all new.
      let changed = false
      const shapes = keyframe.shapes.map(state => {
        const shape = transform(state.shape, projection, pose, instrument)
        if (shape === state.shape) return state
        changed = true
        return { ...state, shape }
      })
      if (changed) timeline.addKeyframe(keyframe.t, shapes)
    }
  }
}
