import { afterEach, describe, expect, it, vi } from "vitest"
import { RecordingExport } from "../../src/component/RecordingExport.js"
import { SnapshotsPanel } from "../../src/component/SnapshotsPanel.js"
import { SnapshotAnnexes } from "../../src/render3d/terrain/snapshot/SnapshotAnnexes.js"
import { SnapshotGroups } from "../../src/engine/model/Snapshots.js"
import type { SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"
import type { SnapshotSources } from "../../src/render3d/terrain/snapshot/TerrainSnapshotTaker.js"

const place = { lat: 48, lng: 2 }
const url = "https://example.org/case/a.json"
const src = "shared.roads.json"
const ways = [48.005, 47.995].map((lat, i) => ({
  id: i ? "south" : "north", surface: "paved" as const, widthM: 6, points: [{ lat, lng: 2 }, { lat, lng: 2.0001 }]
}))
function survey(items: unknown[]) {
  return new TextEncoder().encode(JSON.stringify({
    version: 1, takenOn: "2026-01-01", attribution: "survey", patches: [{ ...place, radiusM: 1500, items }]
  }))
}
function recording(headingDeg: number): SightingRecordingJson {
  return {
    version: 5, timeline: { keyframes: [] }, snapshots: { roads: { src, playbackSrc: "old.json" } },
    observerTrack: { keyframes: [{ t: 0, pose: { ...place, headingDeg, pitchDeg: 0, fovDeg: 30, elevationM: 0 } }] }
  }
}
const items = (bytes: Uint8Array) => JSON.parse(new TextDecoder().decode(bytes)).items

afterEach(() => SnapshotAnnexes.release())

describe("RecordingExport", () => {
  it("recalculates the selection on every save from both full surveys and leaves the working copy alone", async () => {
    const original = survey(ways)
    const rails = survey(ways.map(way => ({ ...way, kind: "rail", tracks: 1, gaugeMm: 1435, level: 0 })))
    const json = recording(0)
    const working = { roads: { src }, railways: { src: "lines.json" } }
    for (const heading of [0, 180]) {
      json.snapshots = working
      json.observerTrack!.keyframes[0].pose.headingDeg = heading
      const files = new Map([[src, original], ["lines.json", rails]])
      await RecordingExport.playback(json, "witness", files)
      expect(files.get(src)).toBe(original)
      for (const kind of ["roads", "railways"] as const) {
        expect(working[kind]).not.toHaveProperty("playbackSrc")
        const path = json.snapshots![kind]!.playbackSrc!
        expect(path).toBe("witness.playback." + kind + ".json")
        expect(items(files.get(path)!)).toMatchObject([{ id: heading ? "south" : "north" }])
      }
    }
  })

  it("ships only the playback files and leaves both original surveys available for a later save", async () => {
    const json = recording(0)
    const working = json.snapshots!
    working.railways = { src: "lines.json", attribution: "rail" }
    const original = survey(ways)
    const rails = survey(ways.map(way => ({ ...way, level: 0 })))
    const files = new Map([[src, original], ["lines.json", rails], ["map.zip", new Uint8Array()]])
    const editable = new Map(files)
    await RecordingExport.playback(json, "copy", files, "playback")
    expect([...files.keys()].sort()).toEqual(["copy.playback.railways.json", "copy.playback.roads.json", "map.zip"])
    expect(json.snapshots?.roads).toEqual({ src: "copy.playback.roads.json", partialView: expect.any(String) })
    expect(json.snapshots?.railways).toEqual({ src: "copy.playback.railways.json", attribution: "rail", partialView: expect.any(String) })
    for (const kind of ["roads", "railways"] as const) {
      expect(items(files.get(json.snapshots![kind]!.src!)!)).toMatchObject([{ id: "north" }])
    }
    json.snapshots = working
    await RecordingExport.playback(json, "copy", editable)
    expect(editable.get(src)).toBe(original)
    expect(editable.get("lines.json")).toBe(rails)
    expect(json.snapshots?.roads).toEqual({ src, playbackSrc: "copy.playback.roads.json" })
  })

  it("replaces inline surveys in a playback copy and omits disabled data", async () => {
    const json = recording(180)
    const full = SnapshotsPanel.dataUrl("roads", survey(ways))
    json.snapshots!.roads!.src = full
    json.snapshots!.railways = { live: true, src: full }
    const files = new Map()
    await RecordingExport.playback(json, "copy", files, "playback")
    expect(files.size).toBe(0)
    expect(JSON.stringify(json)).not.toContain(full)
    expect(json.snapshots?.roads?.playbackSrc).toBeUndefined()
    expect(items(await SnapshotAnnexes.bytes(json.snapshots!.roads!.src!))).toEqual([ways[1]])
  })

  it("can resave an unchanged inline copy offline and restores the survey for a full save", async () => {
    const json = recording(0)
    json.snapshots!.roads!.src = SnapshotsPanel.dataUrl("roads", survey(ways))
    await RecordingExport.playback(json, "copy", new Map(), "playback")
    const reduced = json.snapshots!.roads!
    expect(reduced.partialView).toBeTruthy()
    const getRoads = vi.fn(async () => ways)
    const sources = (): SnapshotSources => ({
      elevation: { getElevationGrid: vi.fn() }, elevationCredit: "", imagery: "",
      roads: { attribution: "fresh", contemporary: true, getRoads }
    })
    await RecordingExport.caseFiles(json, url, "copy", sources, false, "playback")
    expect(getRoads).not.toHaveBeenCalled()
    expect(json.snapshots!.roads!).toEqual(reduced)
    await RecordingExport.caseFiles(json, url, "copy", sources, false)
    expect(getRoads).toHaveBeenCalledOnce()
    expect(json.snapshots!.roads!.partialView).toBeUndefined()
    expect(items(await SnapshotAnnexes.bytes(json.snapshots!.roads!.src!))).toEqual(ways)
    expect(items(await SnapshotAnnexes.bytes(json.snapshots!.roads!.playbackSrc!))).toEqual([ways[0]])
  })

  it("keeps a single required survey when there is no smaller selection", async () => {
    const json = recording(0)
    const files = new Map([[src, survey([ways[0]])]])
    await RecordingExport.playback(json, "copy", files, "playback")
    expect(json.snapshots?.roads).toEqual({ src })
    expect([...files.keys()]).toEqual([src])
  })

  it("writes independent playback copies for witnesses sharing a survey", async () => {
    const bytes = survey(ways)
    SnapshotAnnexes.hold(new URL(src, url).href, bytes)
    for (const heading of [0, 180]) {
      const json = recording(heading)
      const files = await RecordingExport.caseFiles(json, url, "w" + heading, vi.fn(), false, "playback")
      const path = "w" + heading + ".playback.roads.json"
      expect([...files.keys()]).toEqual([path])
      expect(json.snapshots?.roads).toEqual({ src: path, partialView: expect.any(String) })
      expect(items(files.get(path)!)).toEqual([ways[heading / 180]])
    }
    expect(await SnapshotAnnexes.bytes(new URL(src, url).href)).toBe(bytes)
  })

  it("minimizes only the frozen witness by default, without touching the shared survey", async () => {
    SnapshotAnnexes.hold(new URL(src, url).href, survey(ways))
    const sources = vi.fn()
    const frozen = recording(0)
    const editable = recording(180)
    const first = await RecordingExport.caseFiles(frozen, url, "first", sources, true)
    const second = await RecordingExport.caseFiles(editable, url, "second", sources, false)
    expect([...first.keys()]).toEqual(["first.playback.roads.json"])
    expect(frozen.snapshots!.roads!.partialView).toBeTruthy()
    expect([...second.keys()]).toEqual([src, "second.playback.roads.json"])
    expect(sources).not.toHaveBeenCalled()
  })

  it("restores a thawed witness after a turn even inside the same geographic patch", async () => {
    SnapshotAnnexes.hold(new URL(src, url).href, survey(ways))
    const json = recording(0)
    const first = await RecordingExport.caseFiles(json, url, "first", vi.fn(), true)
    for (const [file, bytes] of first) SnapshotAnnexes.hold(new URL(file, url).href, bytes)
    const getRoads = vi.fn(async () => ways)
    const sources = (): SnapshotSources => ({
      elevation: { getElevationGrid: vi.fn() }, elevationCredit: "", imagery: "",
      roads: { attribution: "fresh", contemporary: true, getRoads }
    })
    await RecordingExport.caseFiles(json, url, "first", sources, false, "playback")
    expect(getRoads).not.toHaveBeenCalled()
    json.observerTrack!.keyframes[0].pose.headingDeg = 180
    const second = await RecordingExport.caseFiles(json, url, "second", sources, false, "playback")
    expect(getRoads).toHaveBeenCalledOnce()
    expect(items(second.get(json.snapshots!.roads!.src!)!)).toMatchObject([{ id: "south" }])
  })

  it("drops the previous selection when the entire survey is needed or the source is live", async () => {
    const json = recording(0)
    const files = new Map([[src, survey([ways[0]])]])
    await RecordingExport.playback(json, "view", files)
    expect(json.snapshots?.roads).toEqual({ src })
    expect(files.size).toBe(1)
    json.snapshots = { roads: { src, live: true, playbackSrc: "old.json" } }
    await RecordingExport.playback(json, "view", new Map())
    expect(json.snapshots.roads?.playbackSrc).toBeUndefined()
  })

  it("keeps a self-contained recording inline, with both versions available offline", async () => {
    const json = recording(0)
    const full = SnapshotsPanel.dataUrl("roads", survey(ways))
    json.snapshots!.roads!.src = full
    const files = new Map()
    await RecordingExport.playback(json, "view", files)
    expect(files.size).toBe(0)
    expect(SnapshotGroups.forEditing(json.snapshots)?.roads?.src).toBe(full)
    const selected = json.snapshots!.roads!.playbackSrc!
    expect(selected).toMatch(/^data:/)
    expect(items(await SnapshotAnnexes.bytes(selected))).toEqual([ways[0]])
  })

  it("packages a URL under a local name without overwriting an existing file", async () => {
    const json = recording(180)
    json.snapshots!.roads!.src = url
    const files = new Map([[url, survey(ways)], ["view.playback.roads.json", new Uint8Array()]])
    await RecordingExport.playback(json, "view", files)
    expect(json.snapshots?.roads).toEqual({ src: "view.roads.json", playbackSrc: "view.playback-2.roads.json" })
    expect(files.has(url)).toBe(false)
    expect(files.get("view.playback.roads.json")).toHaveLength(0)
  })

  it("shares the original across case recordings but writes each selection beside its recording", async () => {
    const bytes = survey(ways)
    SnapshotAnnexes.hold(new URL(src, url).href, bytes)
    const sources = vi.fn()
    for (const heading of [0, 180]) {
      const json = recording(heading)
      const files = await RecordingExport.caseFiles(json, url, "view-" + heading, sources, false)
      expect(files.get(src)).toBe(bytes)
      expect(items(files.get("view-" + heading + ".playback.roads.json")!)).toEqual([ways[heading / 180]])
    }
    expect(sources).not.toHaveBeenCalled()
  })

  it("refreshes a moved witness before selecting and leaves the shared survey intact", async () => {
    const json = recording(0)
    json.observerTrack!.keyframes[0].pose.lat = 49
    const bytes = survey(ways)
    SnapshotAnnexes.hold(new URL(src, url).href, bytes)
    const moved = ways.map(way => ({ ...way, points: way.points.map(p => ({ ...p, lat: p.lat + 1 })) }))
    const getRoads = vi.fn(async () => moved)
    const sources = () => ({ roads: { attribution: "roads", contemporary: true, getRoads } }) as unknown as SnapshotSources
    const files = await RecordingExport.caseFiles(json, url, "moved", sources, false)
    expect(getRoads).toHaveBeenCalledTimes(1)
    expect(items(files.get(json.snapshots!.roads!.src!)!)).toEqual(moved)
    expect(items(files.get(json.snapshots!.roads!.playbackSrc!)!)).toEqual([moved[0]])
    expect(await SnapshotAnnexes.bytes(new URL(src, url).href)).toBe(bytes)
  })
})
