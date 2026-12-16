import { expect, it, vi } from "vitest"
import { PlaybackDiagnostics } from "../../src/component/PlaybackDiagnostics.js"
import type { SceneElement } from "../../src/component/SceneElement.js"

function recording() {
  const player = Object.assign(new EventTarget(), { currentTime: 0, playbackState: "playing" })
  const sample = { drawn: 0, ratio: 1.5, width: 1500, height: 900, terrainLoaded: true, programs: 12 }
  const diagnostics = new PlaybackDiagnostics({ ufoElement: player, get playbackSample() { return { ...sample } } } as unknown as SceneElement)
  function tick(time: number, draw = true) {
    player.currentTime = time
    if (draw) sample.drawn++
    player.dispatchEvent(new Event("timeupdate"))
  }
  return { player, tick, diagnostics }
}

it("records only drawn frames, excludes pauses and detaches when stopped", () => {
  const { player, tick, diagnostics } = recording()
  const now = vi.spyOn(performance, "now")
  try {
    now.mockReturnValue(0)
    tick(10)
    tick(20, false)
    now.mockReturnValue(70)
    tick(80)
    player.playbackState = "paused"
    tick(90)
    player.playbackState = "playing"
    now.mockReturnValue(1000)
    tick(100)
    diagnostics.stop()
    tick(120)
    const result = diagnostics.report()
    expect(result.frames.map(f => f.intervalMs)).toEqual([null, 70, null])
    expect(result.p95Ms).toBe(70)
    expect(result.gapsOver50Ms).toBe(1)
    expect(result.truncated).toBe(false)
  } finally {
    now.mockRestore()
  }
})

it("bounds the report and keeps the latest frames in order", () => {
  const { tick, diagnostics } = recording()
  for (let i = 0; i < PlaybackDiagnostics.LIMIT + 3; i++) tick(i)
  const report = diagnostics.report()
  expect(report.truncated).toBe(true)
  expect(report.frames).toHaveLength(PlaybackDiagnostics.LIMIT)
  expect(report.frames[0].timeMs).toBe(3)
  expect(report.frames.at(-1)?.timeMs).toBe(PlaybackDiagnostics.LIMIT + 2)
  diagnostics.stop()
})
