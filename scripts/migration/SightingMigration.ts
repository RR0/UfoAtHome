import type { PlaceJson } from "@rr0/place"
import { formatEdtfTime, type SightingTime } from "../../src/engine/model/Sighting.js"
import type { SightingLocation, Snapshots, SightingRecordingJson, TimelineJson } from "../../src/engine/persistence/sightingJson.js"

/**
 * The shapes the format had before the current version, which only this knows now: the engine reads one version (see FormatVersion), and
 * what the versions before it wrote lives here, with the code that brings a file forward from them.
 */
/** A recording in version 4 of the format: the vehicle the observer rode in a field of its own, not drawn (see Version4Vehicle). */
export type SightingRecordingJsonV4 = Omit<SightingRecordingJson, "version"> & { version: 4, vehicle?: Version4Vehicle }

/** A recording in version 3 of the format: its snapshots under the name `frozen`. */
export type SightingRecordingJsonV3 = Omit<SightingRecordingJsonV4, "version" | "snapshots"> & { version: 3, frozen?: Snapshots }

/** A recording in version 2: its groups of shapes as lists of members, its events' `who` "observer" or "phenomenon". */
export type SightingRecordingJsonV2 = Omit<SightingRecordingJsonV3, "version" | "timeline"> & {
  version: 2
  timeline: Omit<TimelineJson, "groups"> & { groups?: string[][] }
}

/** A recording in version 1: its time as the fields of a date, its place as a list of named locations. */
export type SightingRecordingJsonV1 = Omit<SightingRecordingJsonV3, "version" | "time" | "endTime" | "place"> & {
  version?: 1
  time?: SightingTime
  endTime?: SightingTime
  place?: SightingLocation[]
}

/** What a recording may be brought forward from: the current version of the format, or any older one. */
export type ReadableSightingJson = SightingRecordingJson | SightingRecordingJsonV4 | SightingRecordingJsonV3 | SightingRecordingJsonV2 | SightingRecordingJsonV1

/** A value as a file may write it: bare, or with its provenance beside it (see Provenance). */
type Wrapped<T> = T | { value: T, basis?: string, rationale?: string, how?: string }

/** Version 4's `vehicle`: what was heard and lit of the vehicle the observer rode, which the decor did not draw. */
interface Version4Vehicle {
  kind: string
  windowsOpen?: boolean
  noise?: number
  headlights?: string
  headlightKeyframes?: { t: number, mode: string }[]
  engineKeyframes?: { t: number, running: boolean }[]
  indicators?: string
  indicatorKeyframes?: { t: number, mode: string }[]
}

/** A location of version 1's `place`. */
interface Version1Location {
  lat: number
  lng: number
  name?: string
}

/**
 * Brings a recording written in an older version of the format to the current one, before anything else reads it (see FormatVersion):
 * the rest of the engine only ever sees the current version.
 *
 * Version 2 (2026-11) writes an observation's time and place as RR0 does (see @rr0/data's RR0EventJson), so that a recording and an
 * event of RR0 say "when" and "where" alike:
 * - `time` and `endTime` are EDTF text ("2015-05-31T00:50:34", "1965-07-01~"), not the fields of a date ({ year, month, … });
 * - `place` is one place (@rr0/place's PlaceJson: its name, its locations), not a list of locations each with its own name.
 *
 * What a value said of its provenance stays with it: a time stated `{ value: { year… }, basis: "derived" }` becomes
 * `{ value: "2015-07-12T00:45:00", basis: "derived" }`, and the place takes the provenance its locations had.
 *
 * Version 3 (2026-11) says whom every event is about by an id (see RecordingEventJson.who), as there may be several phenomena, and an
 * event may be about a part of one:
 * - a group of shapes has an id (`{ id, members }`, see ShapeGroupJson), and may hold groups, where version 2 wrote the list of its members;
 * - an event of the observer says their id, where version 2 left `who` out (or wrote "observer");
 * - an event of the account's phenomenon says the id of the shape or group it is about, where version 2 wrote "phenomenon": the group of all
 *   the account's shapes, made when there is more than one; and a blink is about the shapes that blink, where version 2 listed them in
 *   its `parts`: one of them, or a group of them, made where they were.
 *
 * Version 4 (2026-11) calls `snapshots` what version 3 called `frozen`: the copies of what third parties answered, kept beside the recording
 * (see Snapshots). The data is copied, not the original frozen somewhere; the shape is the same.
 *
 * Version 5 (2026-12) says the vehicle the observer rode as a vehicle of the decor, which version 4 said in a field of its own (`vehicle`) and did
 * not draw: one vehicle, set in one place, the observer inside it or outside. It becomes an object of the decor that the observer sits in, a road
 * vehicle at the driver's seat, an aircraft at a window, with no track of its own, so that it goes where the observer's track goes (see
 * ObserverRide.carriedTrack); what was heard and lit of it stays as it was. An engine of version 4 would seat the observer in it where it stands:
 * the observer would no longer go where their track goes.
 */
export class SightingMigration {

  /** `json` in the current version of the format: itself when it already is (a copy otherwise; the original is left as it was). */
  static toCurrent(json: ReadableSightingJson): SightingRecordingJson
  static toCurrent<T extends object>(json: T): T
  static toCurrent<T extends object>(json: T): T {
    const version = (json as { version?: unknown }).version
    const stated = typeof version === "object" && version !== null && "value" in version ? (version as { value: unknown }).value : version
    if (stated !== undefined && stated !== 1 && stated !== 2 && stated !== 3 && stated !== 4) return json
    let current = json as unknown as Record<string, unknown>
    if (stated === undefined || stated === 1) current = SightingMigration.fromVersion1(current)
    if (stated !== 3 && stated !== 4) current = SightingMigration.fromVersion2(current)
    if (stated !== 4) current = SightingMigration.fromVersion3(current)
    return SightingMigration.fromVersion4(current) as unknown as T
  }

  /** The id version 4's vehicle takes in the decor, unless an object there has it already. */
  static readonly RIDE_ID = "observer-vehicle"

  /** The opacity of a clear pane of glass, % (see DecorObject.windows), as the cars of the demonstrations have it. */
  private static readonly GLASS = 12

  /** The kinds version 4 wrote of a road vehicle: every other one was an aircraft. */
  private static readonly ROAD_KINDS: readonly string[] = ["car", "van", "truck", "motorcycle", "generic"]

  /** Version 4's `vehicle` as an object of the decor, the observer seated in it (see the class comment). */
  private static fromVersion4(json: Record<string, unknown>): Record<string, unknown> {
    const { vehicle, ...rest } = json as Record<string, unknown> & { vehicle?: Version4Vehicle }
    const migrated: Record<string, unknown> = { ...rest, version: 5 }
    if (!vehicle) return migrated
    const decor = Array.isArray(json.decor) ? [...json.decor as { id?: string }[]] : []
    const taken = new Set(decor.map(object => object.id))
    let id = SightingMigration.RIDE_ID
    for (let n = 2; taken.has(id); n++) id = `${SightingMigration.RIDE_ID}-${n}`
    const road = SightingMigration.ROAD_KINDS.includes(vehicle.kind)
    const said = <K extends keyof Version4Vehicle>(key: K) => vehicle[key] === undefined ? {} : { [key]: vehicle[key] }
    const ride: Record<string, unknown> = road
      ? {
        id, kind: "vehicle", eastM: 0, northM: 0, observerSide: "front-left", observerFacing: "front",
        engine: { kind: vehicle.kind, ...said("noise"), ...(vehicle.engineKeyframes ? { keyframes: vehicle.engineKeyframes } : {}) },
        // Drawn now, and seen out of: its windscreen and its front windows, glass a vehicle that states none would not have (see DecorObject.windows).
        windows: { front: SightingMigration.GLASS, "front-left": vehicle.windowsOpen === true ? 0 : SightingMigration.GLASS, "front-right": vehicle.windowsOpen === true ? 0 : SightingMigration.GLASS },
        headlights: vehicle.headlights ?? "auto", ...said("headlightKeyframes"), ...said("indicators"), ...said("indicatorKeyframes")
      }
      : {
        id, kind: "aircraft", eastM: 0, northM: 0, observerSide: "left", aircraftSound: vehicle.kind,
        ...(vehicle.noise === undefined ? {} : { engine: { noise: vehicle.noise } }),
        ...(vehicle.windowsOpen === true ? { windows: { left: 0 } } : {})
      }
    migrated.decor = [...decor, ride]
    return migrated
  }

  /** Version 3's `frozen` as version 4's `snapshots`, where it stood among the keys. */
  private static fromVersion3(json: Record<string, unknown>): Record<string, unknown> {
    const migrated: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(json)) {
      if (key === "frozen") migrated.snapshots = value
      else migrated[key] = value
    }
    migrated.version = 4
    return migrated
  }

  /** The observer's id, as version 3 says whom an event is about: theirs, or "observer" for an observer without one. */
  static observerIdOf(json: { observer?: { id?: string } }): string {
    return json.observer?.id ?? "observer"
  }

  private static fromVersion2(json: Record<string, unknown>): Record<string, unknown> {
    const migrated: Record<string, unknown> = { ...json, version: 3 }
    const timeline = { ...(json.timeline as Record<string, unknown> | undefined ?? { keyframes: [] }) }
    const taken = new Set<string>()
    const keyframes = (timeline.keyframes as { shapes?: { sourceId: string }[] }[] | undefined) ?? []
    for (const keyframe of keyframes) for (const shape of keyframe.shapes ?? []) taken.add(shape.sourceId)
    const groups: { id: string, members: string[] }[] = []
    const fresh = (wanted?: string) => {
      let id = wanted
      for (let n = groups.length + 1; id === undefined || taken.has(id); n++) id = `group-${n}`
      taken.add(id)
      return id
    }
    const written = Array.isArray(timeline.groups) ? timeline.groups as unknown[] : []
    for (const group of written) {
      if (Array.isArray(group)) groups.push({ id: fresh(), members: [...group as string[]] })
      else if (typeof group === "object" && group !== null) groups.push(group as { id: string, members: string[] })
    }
    const events = Array.isArray(json.events) ? (json.events as Record<string, unknown>[]).map(event => ({ ...event })) : undefined
    if (events) {
      const observer = SightingMigration.observerIdOf(json as { observer?: { id?: string } })
      const phenomenon = events.filter(event => event.who === "phenomenon")
      // The account's shapes: drawn, or those its looks draw.
      const shapes = new Set(taken)
      for (const event of phenomenon) {
        const parts = SightingMigration.unwrapped((event.params as Record<string, unknown> | undefined)?.parts)
        if (event.eventType === "appearance" && Array.isArray(parts)) for (const part of parts as { sourceId?: string }[]) if (part.sourceId) shapes.add(part.sourceId)
      }
      for (const id of shapes) taken.add(id)
      const parentOf = (id: string) => groups.find(group => group.members.includes(id))
      const topOf = (id: string): string => {
        const parent = parentOf(id)
        return parent ? topOf(parent.id) : id
      }
      const units = [...new Set([...shapes].map(topOf))]
      const whole = units.length === 1 ? units[0] : units.length > 1 ? fresh("phenomenon") : "phenomenon"
      if (units.length > 1) groups.push({ id: whole, members: units })
      for (const event of events) {
        if (event.who === undefined || event.who === "observer") event.who = observer
        else if (event.who === "phenomenon") {
          event.who = whole
          const params = event.params as Record<string, unknown> | undefined
          if (event.eventType !== "blink" || !params || !Array.isArray(params.parts)) continue
          const parts = params.parts as string[]
          const { parts: _, ...rest } = params
          event.params = rest
          event.who = SightingMigration.groupFor(parts, groups, fresh) ?? whole
        }
      }
      migrated.events = events
    }
    if (groups.length > 0 || written.length > 0) migrated.timeline = { ...timeline, groups }
    return migrated
  }

  /**
   * The id that says `parts` (shapes): the one shape; the group that has exactly them; or a group of them made where they were (in the group
   * that held them all). Undefined when they are held by different groups, which no group can say without changing those.
   */
  private static groupFor(parts: string[], groups: { id: string, members: string[] }[], fresh: () => string): string | undefined {
    if (parts.length === 1) return parts[0]
    const leaves = (id: string): string[] => {
      const group = groups.find(candidate => candidate.id === id)
      return group ? group.members.flatMap(leaves) : [id]
    }
    const same = groups.find(group => {
      const own = leaves(group.id)
      return own.length === parts.length && parts.every(part => own.includes(part))
    })
    if (same) return same.id
    const parents = new Set(parts.map(part => groups.find(group => group.members.includes(part))))
    if (parents.size !== 1) return undefined
    const [parent] = parents
    const id = fresh()
    if (parent) {
      const at = parent.members.findIndex(member => parts.includes(member))
      parent.members = parent.members.filter(member => !parts.includes(member))
      parent.members.splice(at, 0, id)
    }
    groups.push({ id, members: [...parts] })
    return id
  }

  private static unwrapped(value: unknown): unknown {
    return SightingMigration.isWrapped(value as Wrapped<unknown>) ? (value as { value: unknown }).value : value
  }

  private static fromVersion1(json: Record<string, unknown>): Record<string, unknown> {
    const migrated: Record<string, unknown> = { ...json, version: 2 }
    for (const key of ["time", "endTime"]) {
      if (json[key] !== undefined) migrated[key] = SightingMigration.edtf(json[key] as Wrapped<SightingTime | string>)
    }
    if (Array.isArray(json.place)) {
      const place = SightingMigration.place(json.place as Wrapped<Version1Location>[])
      if (place === undefined) delete migrated.place
      else migrated.place = place
    }
    return migrated
  }

  /** A time of version 1 (its fields), as EDTF text, its provenance kept. */
  private static edtf(time: Wrapped<SightingTime | string>): Wrapped<string> | undefined {
    if (SightingMigration.isWrapped(time)) {
      const value = SightingMigration.edtf(time.value)
      return value === undefined ? undefined : { ...time, value: value as string }
    }
    if (typeof time === "string") return time
    // A field of the date stated with its provenance of its own (`year: { value: 1965, basis: "stated" }`): the date is one text now, and
    // takes the first such provenance.
    const fields = time as unknown as Record<string, Wrapped<unknown>>
    const inner = Object.values(fields).find(field => SightingMigration.isWrapped(field)) as { basis?: string, rationale?: string, how?: string } | undefined
    const bare = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, SightingMigration.isWrapped(field) ? field.value : field])) as SightingTime
    const text = formatEdtfTime(bare)
    if (text === "") return undefined
    if (!inner) return text
    const { basis, rationale, how } = inner
    return { value: text, ...(basis === undefined ? {} : { basis }), ...(rationale === undefined ? {} : { rationale }), ...(how === undefined ? {} : { how }) }
  }

  /** The locations of version 1 as one place: the first one's name, every one's coordinates; the provenance the first wrapped one had. */
  private static place(locations: Wrapped<Version1Location>[]): Wrapped<PlaceJson> | undefined {
    if (locations.length === 0) return undefined
    const bare = locations.map(location => (SightingMigration.isWrapped(location) ? location.value : location))
    const name = bare.find(location => location.name)?.name
    const place: PlaceJson = { ...(name ? { name } : {}), locations: bare.map(({ lat, lng }) => ({ lat, lng })) }
    const provenance = locations.find(location => SightingMigration.isWrapped(location)) as { basis?: string, rationale?: string, how?: string } | undefined
    if (!provenance) return place
    const { basis, rationale, how } = provenance
    return { value: place, ...(basis === undefined ? {} : { basis }), ...(rationale === undefined ? {} : { rationale }), ...(how === undefined ? {} : { how }) }
  }

  /** Provenance's own test (see Provenance.isWrapper): a `value` key, which no field of a recording has of its own. */
  private static isWrapped<T>(value: Wrapped<T>): value is { value: T, basis?: string, rationale?: string, how?: string } {
    return typeof value === "object" && value !== null && !Array.isArray(value) && "value" in value
  }
}
