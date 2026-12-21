// @vitest-environment node
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { expect, it } from "vitest"
import { buildPlaybackAnnexes } from "../../site/PlaybackAnnexes.js"
import { Sighting } from "../../src/engine/model/Sighting.js"
import { toSightingJson } from "../../src/engine/persistence/sightingJson.js"

it("publishes separate views of a shared survey in a case directory without changing the editor's source", async () => {
  const root = await mkdtemp(join(tmpdir(), "playback-"))
  try {
    const folder = join(root, "case")
    await mkdir(folder)
    const place = { lat: 48, lng: 2 }
    const items = [48.005, 47.995].map(lat => ({
      id: String(lat), surface: "paved", widthM: 6, points: [{ lat, lng: 2 }, { lat, lng: 2.0001 }]
    }))
    const survey = JSON.stringify({ version: 1, takenOn: "2026-01-01", attribution: "survey", patches: [{ ...place, radiusM: 900, items }] })
    const src = "shared.roads.json"
    await writeFile(join(folder, src), survey)
    for (const headingDeg of [0, 180]) {
      const sighting = Sighting.create(undefined, [place])
      sighting.observerTrack.addKeyframe(0, { ...place, headingDeg, pitchDeg: 0, fovDeg: 40, elevationM: 0 })
      sighting.snapshots = { roads: { src } }
      await writeFile(join(folder, headingDeg + ".json"), JSON.stringify(toSightingJson(sighting)))
    }
    await buildPlaybackAnnexes(root)
    const read = async (name: string) => JSON.parse(await readFile(join(folder, name), "utf8"))
    for (const headingDeg of [0, 180]) {
      const { roads } = (await read(headingDeg + ".json")).snapshots
      expect(roads.src).toBe(src)
      expect((await read(roads.playbackSrc)).items).toEqual([items[headingDeg / 180]])
    }
    expect(await readFile(join(folder, src), "utf8")).toBe(survey)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
