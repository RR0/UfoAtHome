import type { Keyframe, ShapeState } from "./Keyframe.js"
import type { Shape } from "../shape/Shape.js"
import { lerpShape, shapeContains } from "../shape/Shape.js"
import { ShapePath } from "../shape/ShapePath.js"
import { KeyframeCompletion } from "./KeyframeCompletion.js"
import type { RecordingIssue } from "../persistence/RecordingIssue.js"
import type { SaidText } from "./SaidText.js"

/**
 * Shapes grouped under one id, so that one id can say all of them: clicking any member selects the whole group, and an event of the
 * recording can be about the group (the phenomenon stands, appears, vanishes) or about one part of it (a group of lights blinks) by its id
 * (see RecordingEventJson.who). A member is a shape's sourceId or another group's id: a group may hold groups, as a phenomenon holds the
 * lights that blink together. A shape or a group is in at most one group, and a group always has at least 2 members.
 */
export interface ShapeGroupJson {
  /** Unique among the recording's ids: its shapes', its groups', its bodies', its decor's and its observer's. */
  id: string
  title?: SaidText
  members: string[]
  /**
   * What the witness said of the sky between the lights of the group: that no star showed between them (`none`, the usual ground for a
   * dark body they outline), or that stars did (`seen`). Absent: nothing was said. What it is worth depends on the stars that were there
   * to see, which StarsBetween counts.
   */
  starsBetween?: "none" | "seen"
}

export interface TimelineJson {
  keyframes: Keyframe[]
  /** Back-to-front paint/hit-test order — see Timeline's own `order` field. Optional: absent on
   * anything saved before z-order control existed, or hand-written JSON; fromJSON() then falls
   * back to first-appearance order (the old implicit behavior), same as if this were `[]`. */
  order?: string[]
  /** The groups of shapes (see ShapeGroupJson). Optional: absent means none. Version 2 of the format wrote each as the list of its
   * members' sourceIds, without an id (see scripts/migration, which brings such a file forward). */
  groups?: ShapeGroupJson[]
  /** The length of the observation the keyframes were placed against, in ms, when it is longer than
   * the last keyframe — a shape placed at 0 s then moved at 5 s of a 10 s observation has keyframes
   * at 0 and 5000 only, and without this the recording would end (and be stretched over the whole
   * observation) at 5 s. Optional: absent means the last keyframe is the end. */
  span?: number
}

/**
 * A keyframe store, sorted by time, replacing the original DrawModel's
 * Hashtable<formatted-date-string, Vector<DrawEvent>> with a plain numeric
 * millisecond-offset clock.
 */
export class Timeline {
  private readonly keyframes: Keyframe[] = []
  /** Explicit back-to-front paint/hit-test order (index 0 = bottommost/backmost, last = topmost/
   * frontmost) — see sourceIds, bringToFront, sendToBack. A source joins at the front (pushed to
   * the end) the first time it's ever written, matching the old implicit "most recently added
   * paints on top" behavior; from then on this array, not keyframe insertion order, is the
   * single source of truth for both painting (Player) and click hit-testing (below) — the two
   * MUST agree, or a click could hit a shape while its own paint order shows something else on
   * top of it. */
  private order: string[] = []
  /** The groups of shapes, see ShapeGroupJson and group()/ungroup(). */
  private groups: ShapeGroupJson[] = []
  /** Authored length when it outlasts the last keyframe — see TimelineJson.span and setSpan. */
  private span = 0

  /**
   * Merges `shapes` into any existing keyframe at `t` by sourceId — untouched sources keep
   * their prior entry, incoming ones replace/add theirs — rather than replacing the whole
   * keyframe wholesale. This matters once more than one source can be recorded/edited
   * independently: two takes recorded separately very likely sample the same elapsed `t`
   * (both start at 0), and a naive full-replace would silently wipe one source's data
   * whenever the other's write landed on the same instant.
   */
  addKeyframe(t: number, shapes: ShapeState[]): void {
    const index = this.findInsertIndex(t)
    if (this.keyframes[index]?.t === t) {
      const incomingIds = new Set(shapes.map(s => s.sourceId))
      this.keyframes[index] = {
        t,
        shapes: [...this.keyframes[index].shapes.filter(s => !incomingIds.has(s.sourceId)), ...shapes]
      }
    } else {
      this.keyframes.splice(index, 0, { t, shapes: [...shapes] })
    }
    for (const shape of shapes) {
      if (!this.order.includes(shape.sourceId)) this.order.push(shape.sourceId)
    }
  }

  private findInsertIndex(t: number): number {
    let low = 0
    let high = this.keyframes.length
    while (low < high) {
      const mid = (low + high) >>> 1
      if (this.keyframes[mid].t < t) {
        low = mid + 1
      } else {
        high = mid
      }
    }
    return low
  }

  getKeyframeAt(t: number): Keyframe | undefined {
    const index = this.findInsertIndex(t)
    const candidate = this.keyframes[index]
    return candidate?.t === t ? candidate : undefined
  }

  getShapeAt(t: number, sourceId: string): Shape | undefined {
    return this.getKeyframeAt(t)?.shapes.find(s => s.sourceId === sourceId)?.shape
  }

  /**
   * Finds the most recent shape recorded at-or-before t for that source (hold-last-value),
   * which is what playback needs since not every source has a keyframe at every sampled tick.
   */
  getLatestShapeAt(t: number, sourceId: string): Shape | undefined {
    let index = this.findInsertIndex(t)
    if (this.keyframes[index]?.t !== t) {
      index -= 1
    }
    for (; index >= 0; index--) {
      const found = this.keyframes[index].shapes.find(s => s.sourceId === sourceId)
      if (found) return found.shape
    }
    return undefined
  }

  /**
   * Like getLatestShapeAt, but blends toward the source's next keyframe instead of holding the
   * last one — this is what Player uses for smooth motion. Falls back to hold-last-value at the
   * ends of the source's recorded range (before its first keyframe, or after its last).
   *
   * Consequence worth stating for anyone writing a recording by hand: **leaving a source out of
   * later keyframes does not hide it, it FREEZES it** at whatever it last was, forever — and
   * likewise a source that only starts at t=5000 is already painted, in that same state, from
   * t=0. To make a shape stop being visible, keyframe it with transparency 1; to make one appear,
   * keyframe it transparent beforehand. A real case file got this wrong: Valensole's six landing
   * legs were simply dropped from the keyframes after the craft vanished, and stayed hanging in
   * the sky at full size while the craft they belong to faded out.
   */
  getInterpolatedShapeAt(t: number, sourceId: string): Shape | undefined {
    const shape = this.blendedShapeAt(t, sourceId)
    return shape && this.drawn ? this.drawn(t, shape) : shape
  }

  /**
   * How a shape resolved at an instant is drawn then, given by the recording, which alone knows how the observer looked (see
   * SightingShapes.drawnAt): everything that asks where a shape is, its frame, its handles, a click on it, then agrees with the scene.
   */
  drawn?: (t: number, shape: Shape) => Shape

  /**
   * The shape as it was seen at `t`: with what the recording's events say of it (see SeenShapes), which getInterpolatedShapeAt leaves out, as
   * an edit writes what it reads into a keyframe. What draws it, or asks whether it could be seen, reads this one.
   */
  getSeenShapeAt(t: number, sourceId: string): Shape | undefined {
    const shape = this.getInterpolatedShapeAt(t, sourceId)
    return shape && this.seen ? this.seen(t, sourceId, shape) : shape
  }

  /** How a shape resolved at an instant was seen then, given by the recording, which alone has its events (see SeenShapes.at). */
  seen?: (t: number, sourceId: string, shape: Shape) => Shape

  private blendedShapeAt(t: number, sourceId: string): Shape | undefined {
    const from = this.findShapeAtOrBefore(t, sourceId)
    if (from?.t === t) return from.shape
    const to = this.findShapeAtOrAfter(t, sourceId)
    if (!from) return to?.shape
    if (!to) return from.shape
    // It stands still before its first keyframe and after its last, while the recording goes on.
    const before = this.findShapeAtOrBefore(from.t, sourceId, true)
    const after = this.findShapeAtOrAfter(to.t, sourceId, true)
    return ShapePath.eased(lerpShape(from.shape, to.shape, (t - from.t) / (to.t - from.t)), { before, from, to, after }, t,
      from.t > 0, to.t < this.duration)
  }

  /** @param strictly Not at `t` itself. */
  private findShapeAtOrBefore(t: number, sourceId: string, strictly = false): { t: number; shape: Shape } | undefined {
    let index = this.findInsertIndex(t)
    if (strictly || this.keyframes[index]?.t !== t) {
      index -= 1
    }
    for (; index >= 0; index--) {
      const found = this.keyframes[index].shapes.find(s => s.sourceId === sourceId)
      if (found) return { t: this.keyframes[index].t, shape: found.shape }
    }
    return undefined
  }

  /** @param strictly Not at `t` itself. */
  private findShapeAtOrAfter(t: number, sourceId: string, strictly = false): { t: number; shape: Shape } | undefined {
    for (let index = this.findInsertIndex(t); index < this.keyframes.length; index++) {
      if (strictly && this.keyframes[index].t === t) continue
      const found = this.keyframes[index].shapes.find(s => s.sourceId === sourceId)
      if (found) return { t: this.keyframes[index].t, shape: found.shape }
    }
    return undefined
  }

  /**
   * Hit-tests against each source's INTERPOLATED shape at `t`, not just a literal keyframe —
   * otherwise clicking a shape at any scrubbed instant that isn't an exact keyframe (the
   * normal case) would find nothing. Iterates sourceIds in reverse so the most-recently-added
   * source — painted last/on top by Player/onFrame — wins when shapes overlap.
   *
   * `excludeSourceIds` skips whichever sources it names as though they weren't there at all —
   * used by UfoElement's own hover tooltip to hit-test only against currently-VISIBLE shapes
   * (excluding ones a composing SceneElement has occluded behind decor, see
   * SceneRenderer.isScreenPointOccluded), so hovering an invisible shape's former screen position
   * doesn't surface its name. Editing hit-tests (selecting/dragging/right-clicking a shape) call
   * this with no 3rd argument and deliberately keep finding an occluded shape — you still need to
   * be able to select and move something you can't currently see.
   */
  hitTest(t: number, x: number, y: number, excludeSourceIds?: ReadonlySet<string>): ShapeState | undefined {
    const ids = this.sourceIds
    for (let i = ids.length - 1; i >= 0; i--) {
      if (excludeSourceIds?.has(ids[i])) continue
      const shape = this.getInterpolatedShapeAt(t, ids[i])
      if (shape && shapeContains(shape, x, y)) {
        return { sourceId: ids[i], shape }
      }
    }
    return undefined
  }

  /**
   * hitTest, where a shape smaller than `reach` each side of its centre is aimed at from anywhere within `reach` of its centre: a point of
   * light a few hundredths of a degree wide is drawn smaller than a pixel, and a pointer could never stand on it, so its name could never be
   * asked for (dicté : « il faut toujours que le phénomène soit repérable par tooltip »). A shape larger than that is aimed at on itself
   * only, as hitTest does: a click beside it stays a click beside it. The nearest centre wins among the small ones.
   */
  hitNear(t: number, x: number, y: number, reach: number, excludeSourceIds?: ReadonlySet<string>): ShapeState | undefined {
    const exact = this.hitTest(t, x, y, excludeSourceIds)
    if (exact || reach <= 0) return exact
    let nearest: ShapeState | undefined
    let nearestDistance = Number.POSITIVE_INFINITY
    const ids = this.sourceIds
    for (let i = ids.length - 1; i >= 0; i--) {
      if (excludeSourceIds?.has(ids[i])) continue
      const shape = this.getInterpolatedShapeAt(t, ids[i])
      if (!shape) continue
      const { bounds } = shape
      const dx = Math.abs(x - (bounds.x + bounds.width / 2))
      const dy = Math.abs(y - (bounds.y + bounds.height / 2))
      if (dx > Math.max(bounds.width / 2, reach) || dy > Math.max(bounds.height / 2, reach)) continue
      const distance = Math.hypot(dx, dy)
      if (distance < nearestDistance) {
        nearest = { sourceId: ids[i], shape }
        nearestDistance = distance
      }
    }
    return nearest
  }

  /**
   * Strips one source out of every keyframe it appears in — the counterpart to addKeyframe's
   * own per-source merge, so deleting a shape can't touch any other source's data. Keyframes
   * left with no shapes at all are dropped entirely rather than kept as empty entries, matching
   * addKeyframe never producing one in the first place.
   */
  removeSource(sourceId: string): void {
    for (let i = this.keyframes.length - 1; i >= 0; i--) {
      const shapes = this.keyframes[i].shapes.filter(s => s.sourceId !== sourceId)
      if (shapes.length === 0) {
        this.keyframes.splice(i, 1)
      } else if (shapes.length !== this.keyframes[i].shapes.length) {
        this.keyframes[i] = { t: this.keyframes[i].t, shapes }
      }
    }
    this.order = this.order.filter(id => id !== sourceId)
    this.removeFromGroup(sourceId)
  }

  /** Strips one source out of the keyframe at exactly `t`, the keyframe itself going with it when nothing else is in it — what
   * removeSource does at every instant, done at one. Recorder uses it to thin a take. */
  removeShapeAt(t: number, sourceId: string): void {
    const index = this.findInsertIndex(t)
    const keyframe = this.keyframes[index]
    if (keyframe?.t !== t) return
    const shapes = keyframe.shapes.filter(s => s.sourceId !== sourceId)
    if (shapes.length === 0) {
      this.keyframes.splice(index, 1)
    } else if (shapes.length !== keyframe.shapes.length) {
      this.keyframes[index] = { t, shapes }
    }
  }

  /**
   * Groups the given sources into one new group: each source's whole top group joins as one member when all of its shapes are given (a group
   * of groups, then), and a source is otherwise first taken out of the group it was in (shrinking it, or dissolving it if fewer than 2
   * members would remain). No-op unless that makes at least 2 members.
   *
   * @return the new group's id, or undefined when none was made.
   */
  group(sourceIds: string[], id?: string): string | undefined {
    const given = new Set(sourceIds)
    const members: string[] = []
    for (const sourceId of sourceIds) {
      const top = this.topOf(sourceId)
      const unit = top !== sourceId && this.leavesOf(top).every(leaf => given.has(leaf)) ? top : sourceId
      if (unit === sourceId && top !== sourceId) this.removeFromGroup(sourceId)
      if (!members.includes(unit)) members.push(unit)
    }
    if (members.length < 2) return undefined
    const groupId = id ?? this.freshGroupId()
    this.groups.push({ id: groupId, members })
    return groupId
  }

  /** Dissolves the top group containing sourceId (its members, shapes or groups, are no longer in it) — standard vector-editor "Ungroup"
   * semantics, deliberately different from removeFromGroup's shrink-if-possible behavior. No-op if sourceId isn't grouped. */
  ungroup(sourceId: string): void {
    const top = this.topOf(sourceId)
    if (top === sourceId) return
    this.groups = this.groups.filter(group => group.id !== top)
  }

  /** The shapes of the top group containing sourceId (what one click on it selects), else undefined. */
  groupMembers(sourceId: string): string[] | undefined {
    const top = this.topOf(sourceId)
    return top === sourceId ? undefined : this.leavesOf(top)
  }

  /** The groups, as the file writes them. */
  get allGroups(): ReadonlyArray<ShapeGroupJson> {
    return this.groups
  }

  /** Groups the shapes as `groups` say, what they hold that is not drawn left out (see pruneGroups) unless `pruned` is false. */
  setGroups(groups: ReadonlyArray<ShapeGroupJson>, pruned = true): void {
    this.groups = groups.map(group => ({ ...group, members: [...group.members] }))
    if (pruned) this.pruneGroups()
  }

  /** The group of that id. */
  groupOf(id: string): ShapeGroupJson | undefined {
    return this.groups.find(group => group.id === id)
  }

  /** The shapes `id` says: a group's, through the groups it holds; a shape's (or any other id's) itself. */
  leavesOf(id: string, seen = new Set<string>()): string[] {
    const group = this.groupOf(id)
    if (!group) return [id]
    if (seen.has(id)) return []
    seen.add(id)
    return group.members.flatMap(member => this.leavesOf(member, seen))
  }

  /** The group `id` is a member of. */
  parentOf(id: string): ShapeGroupJson | undefined {
    return this.groups.find(group => group.members.includes(id))
  }

  /** The outermost group `id` is in, through the groups that hold it; itself when it is in none: what one click on it selects. */
  topOf(id: string): string {
    let top = id
    for (let parent = this.parentOf(top), guard = 0; parent && guard < 100; parent = this.parentOf(top), guard++) top = parent.id
    return top
  }

  /** "group-3": the first such id no shape or group has. */
  private freshGroupId(): string {
    for (let n = this.groups.length + 1; ; n++) {
      const id = `group-${n}`
      if (!this.groupOf(id) && !this.order.includes(id)) return id
    }
  }

  /** Takes `id` (a shape or a group) out of the group it is a member of (see collapse). Used by removeSource (a deleted shape can't remain a
   * group member, but its former groupmates should stay grouped if enough remain) and by group() (to detach a member being re-grouped
   * elsewhere). */
  private removeFromGroup(id: string): void {
    const parent = this.parentOf(id)
    if (!parent) return
    parent.members = parent.members.filter(member => member !== id)
    this.collapse()
  }

  /**
   * Drops from the groups any member that is neither a shape of the timeline nor a group (see collapse) — never inventing membership for a
   * shape that doesn't exist. Done once the shapes are all there: a recording whose shapes the events give (see RecordingEvents) groups
   * shapes that no keyframe of the file has yet.
   */
  pruneGroups(): void {
    const known = (member: string) => this.order.includes(member) || this.groupOf(member) !== undefined
    for (const group of this.groups) group.members = group.members.filter(known)
    this.collapse()
  }

  /** Every group left with fewer than 2 members goes: its one member, if any, takes its place in the group that held it. */
  private collapse(): void {
    for (let small = this.groups.find(group => group.members.length < 2); small; small = this.groups.find(group => group.members.length < 2)) {
      const gone = small
      this.groups = this.groups.filter(group => group !== gone)
      for (const group of this.groups) group.members = group.members.flatMap(member => member === gone.id ? gone.members : [member])
    }
  }

  /** Moves a source to the front (painted/hit-tested last, i.e. on top of everything else) — a
   * no-op for an unknown sourceId, same as removeSource. */
  bringToFront(sourceId: string): void {
    const index = this.order.indexOf(sourceId)
    if (index === -1) return
    this.order.splice(index, 1)
    this.order.push(sourceId)
  }

  /** Moves a source to the back (painted/hit-tested first, i.e. behind everything else). */
  sendToBack(sourceId: string): void {
    const index = this.order.indexOf(sourceId)
    if (index === -1) return
    this.order.splice(index, 1)
    this.order.unshift(sourceId)
  }

  get duration(): number {
    const lastKeyframeMs = this.keyframes.length === 0 ? 0 : this.keyframes[this.keyframes.length - 1].t
    return Math.max(lastKeyframeMs, this.span)
  }

  /** Whether keyframes were placed against a fixed observation length (see setSpan). */
  get hasSpan(): boolean {
    return this.span > 0
  }

  /**
   * Pins the recording's length to `ms` even when its last keyframe is earlier. A keyframe placed
   * at 5 s of a declared 10 s observation is at 5 s of it, not at its end: without a span the last
   * keyframe IS the end, and the player stretches [0, last keyframe] over the declared duration —
   * the playhead the author just put at 5 s jumped to 10 s. 0 releases it.
   */
  setSpan(ms: number): void {
    this.span = Math.max(0, ms)
  }

  /** Back-to-front: index 0 is bottommost/backmost, the last entry is topmost/frontmost — see
   * the `order` field's own doc comment. Player paints in this order (later = on top); hitTest
   * (above) walks it in reverse so the topmost shape wins a click. */
  get sourceIds(): string[] {
    return [...this.order]
  }

  /** A saved order or a pair of empty timing frames alone cannot replay an observation. */
  get hasVisibleShapes(): boolean {
    return this.keyframes.some(frame => frame.shapes.some(({ shape }) =>
      shape.transparency < 1 && shape.bounds.width > 0 && shape.bounds.height > 0))
  }

  get allKeyframes(): ReadonlyArray<Keyframe> {
    return this.keyframes
  }

  /** Copies of its keyframes and order, not the arrays it goes on editing (see WeatherTrack.toJSON), as its groups already are. */
  toJSON(): TimelineJson {
    return this.span > 0
      ? { keyframes: [...this.keyframes], order: [...this.order], groups: this.groupsJson(), span: this.span }
      : { keyframes: [...this.keyframes], order: [...this.order], groups: this.groupsJson() }
  }

  /** The groups as the file writes them: copies, so that a later edit does not change what was written. */
  private groupsJson(): ShapeGroupJson[] {
    return this.groups.map(group => ({ ...group, members: [...group.members] }))
  }

  /**
   * `issues` receives what the file left out and had to be made up — see KeyframeCompletion. `pruned` false keeps the groups as written,
   * members not yet drawn included, for pruneGroups to sort out once the events have drawn them.
   */
  static fromJSON(json: TimelineJson, issues?: RecordingIssue[], pruned = true): Timeline {
    const timeline = new Timeline()
    for (const keyframe of KeyframeCompletion.complete(json.keyframes ?? [], issues)) {
      timeline.addKeyframe(keyframe.t, keyframe.shapes)
    }
    if (json.span !== undefined && json.span > 0) timeline.span = json.span
    if (json.order) {
      // Respects a saved custom arrangement, but never silently drops a source the keyframes
      // actually contain just because an incomplete/stale `order` list omitted it — appended at
      // the end (arbitrary but safe) rather than left unpaintable.
      const missing = timeline.order.filter(id => !json.order!.includes(id))
      timeline.order = [...json.order, ...missing]
    }
    if (json.groups) {
      timeline.groups = json.groups.filter(group => typeof group?.id === "string" && Array.isArray(group.members))
        .map(group => ({ ...group, members: [...group.members] }))
      if (pruned) timeline.pruneGroups()
    }
    return timeline
  }
}
