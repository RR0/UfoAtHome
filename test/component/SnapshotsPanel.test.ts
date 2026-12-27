import { afterEach, describe, expect, it, vi } from "vitest"
import { SnapshotRefreshError, SnapshotsPanel } from "../../src/component/SnapshotsPanel.js"
import { register as registerInputFile, type InputFileElement } from "../../src/component/InputFileElement.js"
import { sightingEditorMessages_fr } from "../../src/component/messages/SightingEditorMessages_fr.js"
import { Sighting } from "../../src/engine/model/Sighting.js"
import { SnapshotAnnexes } from "../../src/render3d/terrain/snapshot/SnapshotAnnexes.js"
import { SnapshotTerrain } from "../../src/render3d/terrain/snapshot/SnapshotTerrain.js"
import type { HeldGroup } from "../../src/engine/model/Snapshots.js"
import type { SnapshotSources } from "../../src/render3d/terrain/snapshot/TerrainSnapshotTaker.js"
import type { GeoBounds } from "../../src/render3d/terrain/GeoBounds.js"

registerInputFile()

const SILLY = { lat: 49.0789, lng: 2.3273 }

function standing(at = SILLY): Sighting {
  const sighting = Sighting.create(undefined, [at])
  sighting.observerTrack.addKeyframe(0, { ...at, elevationM: 0, headingDeg: 353, pitchDeg: 1, fovDeg: 40 })
  return sighting
}

function mounted(sighting: Sighting, sources: SnapshotSources) {
  const root = document.createElement("div")
  // As the editor's Files group has it (see sightingEditorTemplate).
  root.innerHTML = `<span id="label-annex-source"></span> <rr0-input-file id="annex-source" name="annex-source" no-button></rr0-input-file>
    <button id="annex-export" type="button"></button>
    <span id="snapshot-state"></span> <button id="snapshot-refresh" type="button"></button>
    <label><input id="snapshot-live" type="checkbox"/> <span id="label-snapshot-live"></span></label>
    <p id="snapshot-note" hidden></p><div id="annex-editor" hidden></div>`
  document.body.appendChild(root)
  const changed = vi.fn()
  const downloads: { blob: Blob; fileName: string }[] = []
  const panel = new SnapshotsPanel(root, {
    sighting: () => sighting, documentUrl: () => "https://example.org/case/sighting.json", sources: () => sources,
    upperAirHeard: () => undefined, changed, base: () => "silly-sighting", masterUrl: () => "https://example.org/case/sighting.json", download: (blob, fileName) => downloads.push({ blob, fileName })
  })
  panel.localize(sightingEditorMessages_fr)
  return { root, panel, changed, downloads }
}

function sources(): SnapshotSources & { asked: GeoBounds[] } {
  const asked: GeoBounds[] = []
  return {
    asked,
    elevation: {
      getElevationGrid: vi.fn(async (bounds: GeoBounds) => {
        // The patches alone: the far relief is asked too, sixty kilometres of it, to know whether land rises round them.
        if (bounds.north - bounds.south < 0.1) asked.push(bounds)
        return { heights: new Float32Array(9).fill(80), width: 3, height: 3, bounds }
      })
    },
    elevationCredit: "Relief © IGN",
    imagery: "esri-world",
    roads: { attribution: "BD TOPO", contemporary: true, getRoads: vi.fn(async () => []) }
  }
}

afterEach(() => {
  SnapshotAnnexes.release()
  document.body.replaceChildren()
})

describe("SnapshotsPanel and the map's backdrop", () => {
  const SHEET = { id: "usgs-topo:107663", period: "USGS 1959, 1:24000", covers: async () => true, imagery: undefined as never }
  const SOCORRO = { lat: 34.0445, lng: -106.8955 }

  it("keeps the map the author chose, read back from its annex alone, and forgets it when today's photograph is chosen again", async () => {
    const network = vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/jpeg" } }))
    vi.stubGlobal("fetch", network)
    vi.stubGlobal("createImageBitmap", async () => ({ width: 1536, height: 1536 }))
    try {
      const sighting = standing(SOCORRO)
      const { panel } = mounted(sighting, sources())
      await panel.chooseMapBackdrop(SHEET)
      const map = sighting.snapshots!.map!
      expect(map).toMatchObject({ src: "silly-sighting.usgs-topo-107663.map.zip", backdrop: { source: SHEET.id, period: SHEET.period } })
      expect(network).toHaveBeenCalledTimes(1)

      const kept = SnapshotTerrain.map(map as HeldGroup, "https://example.org/case/sighting.json")
      expect(kept.period).toBe(SHEET.period)
      expect((await kept.getImagery()).width).toBe(1536)
      expect(network).toHaveBeenCalledTimes(1)

      // Today's photograph of the ground asked live again leaves the map as its author chose it.
      await panel.setLiveAll(["imagery", "map"], true)
      expect(sighting.snapshots!.map).toEqual(map)

      await panel.chooseMapBackdrop(undefined)
      expect(sighting.snapshots?.map).toBeUndefined()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("leaves the recording as it was when the source does not answer", async () => {
    vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }))
    try {
      const sighting = standing(SOCORRO)
      const { panel, root } = mounted(sighting, sources())
      await panel.chooseMapBackdrop(SHEET)
      expect(sighting.snapshots).toBeUndefined()
      expect((root.querySelector("#snapshot-note") as HTMLElement).hidden).toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("SnapshotsPanel", () => {
  it("builds no editor for a panel gone by the time the editor's code has come: it would need a document that may be gone too", async () => {
    const { root, panel } = mounted(standing(), sources())
    await panel.prepare("silly-sighting")
    panel.show("roads")
    const host = root.querySelector<HTMLElement>("#annex-editor")!
    root.remove()
    await import("../../src/component/SightingFileEditor.js")
    await new Promise(resolve => setTimeout(resolve, 50))
    expect(host.childElementCount).toBe(0)
  })

  it("takes nothing at export that the author did not keep: an observation is light by default", async () => {
    const sighting = standing()
    const from = sources()
    const { panel } = mounted(sighting, from)
    expect(panel.hasWork()).toBe(false)
    expect(panel.isLive("relief")).toBe(true)
    expect(panel.keepable()).toEqual(["relief", "imagery", "roads", "water", "railways", "crops", "map"])
    expect([...(await panel.prepare("silly-sighting")).keys()]).toEqual([])
    expect(sighting.snapshots).toBeUndefined()
    expect(from.asked).toHaveLength(0)
  })

  it("takes the groups kept at once, names the annexes after the recording, and carries them at export", async () => {
    const sighting = standing()
    const from = sources()
    const { panel } = mounted(sighting, from)
    // No canvas here: the photograph could not be taken, and the recording says nothing of it; it stays live.
    expect(await panel.keepNow(["relief", "roads", "imagery"])).toEqual(["imagery"])
    expect(sighting.snapshots?.relief).toMatchObject({ src: "silly-sighting.relief.zip", attribution: "Relief © IGN" })
    expect(sighting.snapshots?.roads?.src).toBe("silly-sighting.roads.json")
    expect(sighting.snapshots?.imagery).toBeUndefined()
    expect(panel.isLive("imagery")).toBe(true)
    expect(panel.keepable()).not.toContain("relief")
    expect(from.asked).toHaveLength(1)
    const files = await panel.prepare("silly-sighting")
    expect([...files.keys()].sort()).toEqual(["silly-sighting.relief.zip", "silly-sighting.roads.json"])
    expect(from.asked).toHaveLength(1)
  })

  it("takes a kept group again at export once the place has moved, and nothing again for the same ground", async () => {
    const sighting = standing()
    const from = sources()
    const { panel } = mounted(sighting, from)
    await panel.keepNow(["relief"])
    await panel.prepare("silly-sighting")
    expect(from.asked).toHaveLength(1)
    sighting.observerTrack.addKeyframe(0, { lat: SILLY.lat + 0.01, lng: SILLY.lng, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 40 })
    await panel.prepare("silly-sighting")
    expect(from.asked).toHaveLength(2)
  })

  it("opens a light archive locally and shares the lookup on a change of heading with Save", async () => {
    const sighting = standing()
    sighting.snapshots = { roads: { src: "test.playback.roads.json" } }
    const from = sources()
    const { panel } = mounted(sighting, from)
    panel.opened()
    expect(sighting.snapshots.roads?.partialView).toBeTruthy()
    await panel.ensureNetworks()
    expect(from.roads!.getRoads).not.toHaveBeenCalled()
    sighting.observerTrack.addKeyframe(0, { ...SILLY, elevationM: 0, headingDeg: 120, pitchDeg: 1, fovDeg: 40 })
    await Promise.all([panel.ensureNetworks(), panel.prepare("silly")])
    expect(from.roads!.getRoads).toHaveBeenCalledOnce()
    expect(sighting.snapshots.roads?.partialView).toBeUndefined()
    expect(sighting.snapshots.roads?.src).toBe("silly-sighting.survey.roads.json")
  })

  it("retries a wider inline view after a failed lookup and ignores an obsolete response", async () => {
    const sighting = standing()
    const from = sources()
    const roads = from.roads!
    const { panel } = mounted(sighting, from)
    const src = SnapshotsPanel.dataUrl("roads", new Uint8Array())
    sighting.snapshots = { roads: { src, partialView: "old" } }
    panel.opened()
    from.roads = undefined
    await expect(panel.ensureNetworks()).rejects.toThrow(SnapshotRefreshError)
    from.roads = roads
    const pending = panel.prepare("silly")
    sighting.observerTrack.addKeyframe(0, { ...SILLY, elevationM: 0, headingDeg: 353, pitchDeg: 1, fovDeg: 80 })
    await expect(pending).rejects.toThrow(SnapshotRefreshError)
    expect(sighting.snapshots.roads).toEqual({ src, partialView: "old" })
    await panel.ensureNetworks()
    expect(sighting.snapshots.roads?.partialView).toBeUndefined()
    expect(sighting.snapshots.roads?.src).toMatch(/^data:/)
    expect(roads.getRoads).toHaveBeenCalledTimes(2)
  })

  it("keeps the previous roads and retries a moved observation when the new survey was unavailable", async () => {
    const sighting = standing()
    const from = sources()
    const { panel } = mounted(sighting, from)
    await panel.keepNow(["roads"])
    const original = (await panel.prepare("silly")).get("silly-sighting.roads.json")
    sighting.observerTrack.addKeyframe(0, { ...SILLY, lat: 50, elevationM: 0, headingDeg: 0, pitchDeg: 0, fovDeg: 40 })
    const roads = from.roads
    from.roads = undefined
    await expect(panel.prepare("silly")).rejects.toThrow(SnapshotRefreshError)
    expect(await SnapshotAnnexes.bytes("https://example.org/case/silly-sighting.roads.json")).toBe(original)
    from.roads = roads
    const refreshed = (await panel.prepare("silly")).get(sighting.snapshots!.roads!.src!)
    expect(JSON.parse(new TextDecoder().decode(refreshed)).patches[0].lat).toBe(50)
  })

  it("takes nothing of a group asked live, says so, drops its annex once saved so, and takes it at once when kept again", async () => {
    const sighting = standing()
    const from = sources()
    const { root, panel, changed } = mounted(sighting, from)
    await panel.keepNow(["relief", "roads"])
    expect(sighting.snapshots?.relief?.src).toBe("silly-sighting.relief.zip")
    await panel.setLive("relief", true)
    expect(changed).toHaveBeenCalled()
    expect(sighting.snapshots?.relief).toMatchObject({ live: true, src: "silly-sighting.relief.zip" })
    panel.show("relief")
    expect(root.querySelector("#snapshot-state")!.textContent).toContain("demandé en direct")
    expect(panel.itemLabel("relief")).toBe("Relief")
    expect(panel.where("relief")).toContain("demandé en direct")
    const files = await panel.prepare("silly-sighting")
    expect([...files.keys()]).toEqual(["silly-sighting.roads.json"])
    expect(sighting.snapshots?.relief).toBeUndefined()
    expect(from.asked).toHaveLength(1)
    // Kept again: taken now, not at the next save.
    await panel.setLive("relief", false)
    expect(from.asked).toHaveLength(2)
    expect(sighting.snapshots?.relief?.src).toBe("silly-sighting.relief.zip")
  })

  it("reads every group but one live when the recording asked them all live", async () => {
    const sighting = standing()
    sighting.snapshots = { live: true }
    const { panel } = mounted(sighting, sources())
    await panel.setLive("roads", false)
    expect(sighting.snapshots.live).toBeUndefined()
    expect(panel.isLive("roads")).toBe(false)
    expect(panel.isLive("relief")).toBe(true)
    expect(sighting.snapshots?.roads?.src).toBe("silly-sighting.roads.json")
    await panel.prepare("silly-sighting")
    expect(sighting.snapshots?.relief).toBeUndefined()
  })

  it("takes one group again on Refresh, and states the day it was taken", async () => {
    const sighting = standing()
    const from = sources()
    const { root, panel } = mounted(sighting, from)
    await panel.keepNow(["relief"])
    sighting.snapshots!.relief!.takenOn = "2020-01-01"
    panel.show("relief")
    expect(root.querySelector("#snapshot-state")!.textContent).toContain("relevé le 2020-01-01")
    expect(root.querySelector<InputFileElement>("#annex-source")!.url).toBe("https://example.org/case/silly-sighting.relief.zip")
    ;(root.querySelector("#snapshot-refresh") as HTMLButtonElement).click()
    await vi.waitFor(() => expect(from.asked).toHaveLength(2))
    await vi.waitFor(() => expect(sighting.snapshots!.relief!.takenOn).toBe(new Date().toISOString().slice(0, 10)))
  })

  it("keeps an annex inside the recording, as a data: URL that goes with it, and back in a file beside it", async () => {
    const sighting = standing()
    const { root, panel } = mounted(sighting, sources())
    await panel.keepNow(["relief", "roads"])
    panel.show("roads")
    const source = root.querySelector<InputFileElement>("#annex-source")!
    expect(source.url).toBe("https://example.org/case/silly-sighting.roads.json")
    // The recording's own file given as where it is: kept inside the recording.
    source.controls.url.value = "sighting.json"
    source.controls.url.dispatchEvent(new Event("change"))
    await vi.waitFor(() => expect(sighting.snapshots!.roads!.src).toMatch(/^data:application\/json;base64,/))
    expect(panel.isInlineGroup("roads")).toBe(true)
    expect(source.url).toBe("https://example.org/case/sighting.json")
    expect(panel.where("roads")).toBe(sightingEditorMessages_fr.annexStorageInline)
    // Inside the recording, it is no file of the archive; and taken again, it stays inside.
    expect([...(await panel.prepare("silly-sighting")).keys()]).toEqual(["silly-sighting.relief.zip"])
    await panel.refresh("roads")
    expect(sighting.snapshots!.roads!.src).toMatch(/^data:/)
    // Another file, where there is none yet: written there at save, with what it holds.
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 404 }) as Response))
    await panel.replace("roads", { url: "silly-sighting.roads.json" })
    vi.unstubAllGlobals()
    expect(sighting.snapshots!.roads!.src).toBe("silly-sighting.roads.json")
    expect([...(await panel.prepare("silly-sighting")).keys()].sort()).toEqual(["silly-sighting.relief.zip", "silly-sighting.roads.json"])
  })

  it("takes a file of the author's as the annex, says when it was taken, and refuses one that is not an annex", async () => {
    const sighting = standing()
    const { root, panel } = mounted(sighting, sources())
    await panel.prepare("silly-sighting")
    panel.show("roads")
    const text = JSON.stringify({ version: 1, takenOn: "2019-05-04", attribution: "Somebody's roads", patches: [] })
    const input = root.querySelector<InputFileElement>("#annex-source")!.controls.file
    Object.defineProperty(input, "files", { configurable: true, value: [new File([text], "roads.json")] })
    input.dispatchEvent(new Event("change"))
    await vi.waitFor(() => expect(sighting.snapshots!.roads).toEqual({ src: "silly-sighting.roads.json", takenOn: "2019-05-04", attribution: "Somebody's roads" }))
    expect(new TextDecoder().decode(await SnapshotAnnexes.bytes("https://example.org/case/silly-sighting.roads.json"))).toBe(text)
    await panel.replace("roads", { file: new File(["not json"], "x.json") })
    expect(sighting.snapshots!.roads!.takenOn).toBe("2019-05-04")
    expect(root.querySelector("#snapshot-note")!.textContent).toBe(sightingEditorMessages_fr.annexUnreadable)
  })

  it("saves an annex under the name it has beside the recording", async () => {
    const sighting = standing()
    const { root, panel, downloads } = mounted(sighting, sources())
    await panel.keepNow(["relief"])
    panel.show("relief")
    ;(root.querySelector("#annex-export") as HTMLButtonElement).click()
    await vi.waitFor(() => expect(downloads).toHaveLength(1))
    expect(downloads[0].fileName).toBe("silly-sighting.relief.zip")
    expect(downloads[0].blob.type).toBe("application/zip")
  })
})
