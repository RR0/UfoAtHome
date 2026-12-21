import { readFileSync, statSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { DemoCatalogue } from "../../site/content/DemoCatalogue.js"
import { sightingTimeToDate } from "../../src/engine/astronomy/CelestialPositions.js"
import { resolveObserverPoseAt } from "../../src/engine/model/Sighting.js"
import { CaseFile } from "../../src/engine/persistence/caseJson.js"
import { RecordingSections, SnapshotGroups, type SnapshotGroupName } from "../../src/engine/model/Snapshots.js"
import { fromSightingJson, type SightingRecordingJson } from "../../src/engine/persistence/sightingJson.js"
import { PlaybackNetwork } from "../../src/render3d/terrain/snapshot/PlaybackNetwork.js"
import { TerrainSnapshotTaker } from "../../src/render3d/terrain/snapshot/TerrainSnapshotTaker.js"

const root = new URL("https://ufoathome.org/demo-data/")

const trafficDays = new Set<string>(JSON.parse(readFileSync("public/aircraft/index.json", "utf8")).days)

function local(src: string, parent: URL): URL {
  const url = new URL(src, parent)
  expect(url.href.startsWith(root.href), url.href).toBe(true)
  expect(statSync("public" + url.pathname).size, url.pathname).toBeGreaterThan(0)
  return url
}

function read(url: URL) {
  return JSON.parse(readFileSync("public" + url.pathname, "utf8"))
}

function check(url: URL, seen: Set<string>) {
  if (seen.has(url.href)) return
  seen.add(url.href)
  const data = read(url)
  if (CaseFile.isCase(data)) {
    for (const event of data.events ?? []) {
      if (event.url && event.eventType !== CaseFile.INTERVIEW_EVENT) check(local(event.url, url), seen)
    }
    return
  }

  const recording: SightingRecordingJson = data
  const snapshots = recording.snapshots
  for (const name of RecordingSections.NAMES) {
    const section = snapshots?.[name]
    if (!section) continue
    expect(section.live || section.refresh, url.pathname + " " + name).toBeFalsy()
    if (section.src) RecordingSections.put(name, data, read(local(section.src, url)))
  }
  // High-altitude and far patches only draw the relief and its imagery.
  const sighting = fromSightingJson(recording)
  const plan = TerrainSnapshotTaker.plan(sighting)
  const groups: SnapshotGroupName[] = ["relief", "imagery", "map"]
  if (plan.some(patch => !patch.flying && !patch.far)) groups.push("roads", "water", "railways", "crops")
  // Check every view of shared surveys against the full recording, including linked sections.
  const survey = (kind: "roads" | "railways") => {
    const group = SnapshotGroups.held(snapshots, kind)
    if (!group) return
    const path = local(group.src, url).pathname
    expect(path, url.pathname).toMatch(new RegExp("[.]" + kind + "[.]json$"))
    return readFileSync("public" + path)
  }
  const compact = PlaybackNetwork.compact(sighting, { roads: survey("roads"), railways: survey("railways") })
  for (const kind of ["roads", "railways"] as const) {
    const src = snapshots?.[kind]?.playbackSrc
    const expected = compact[kind]
    const message = url.pathname + " " + kind + " (npm run build:playback)"
    if (!expected) expect(src, message).toBeUndefined()
    else {
      expect(src, message).toBeTruthy()
      expect(readFileSync("public" + local(src!, url).pathname).equals(expected), message).toBe(true)
    }
  }
  // Archived aircraft can prompt a second request for the weather at cruising altitude.
  const pose = resolveObserverPoseAt(sighting, 0)
  const date = pose?.lng === undefined ? undefined
    : sightingTimeToDate(sighting.event.time ?? {}, pose.lng, sighting.event.utcOffsetHours)
  if (snapshots?.upperAir || (sighting.skySources !== false && date && trafficDays.has(date.toISOString().slice(0, 10)))) {
    groups.push("upperAir")
  }
  for (const name of groups) {
    const held = SnapshotGroups.held(snapshots, name)
    expect(held, url.pathname + " " + name).toBeDefined()
    local(held!.src, url)
  }
}

describe("Demo snapshots", () => {
  it.each(new DemoCatalogue().demos)("$id carries local surveys for its previews, observations and readings", demo => {
    const seen = new Set<string>()
    for (const src of [demo.src, demo.playSrc, demo.editSrc, demo.observerSrc, demo.readingSrc]) {
      if (src) check(local(src, root), seen)
    }
  })
})
