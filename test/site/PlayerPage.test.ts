import { afterEach, describe, expect, it, vi } from "vitest"
import { PlayerPage } from "../../site/content/PlayerPage.js"

const path = "/demo-data/sky-test-crepuscular-rays.json"
const demo = location.origin + path

// Exercise the script emitted by the site with and without a working scene.
function player(search = "") {
  const page = new PlayerPage()
  document.body.innerHTML = page.render("fr")
  const host = document.getElementById("player-stage")!
  const scene = document.createElement("div")
  const canvas = document.createElement("canvas")
  canvas.id = "scene-canvas"
  scene.attachShadow({ mode: "open" }).append(canvas)
  const play = vi.fn()
  const loadFromSrc = vi.fn().mockResolvedValue(undefined)
  const enable3d = () => Object.assign(host, {
    loadFromSrc, scene: Object.assign(scene, { ufoElement: { play, currentTime: 12500, playRequested: true } })
  })
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ timeline: {}, description: { fr: "Simulation" } }) })
  const open = new Function("fetch", "location", "history", page.script("fr") + "\nreturn openUrl")(
    fetch, new URL("/play/" + search, location.href), { replaceState: vi.fn() })
  const status = document.getElementById("player-status")!
  const video = () => document.querySelector("video")
  return { open, fetch, enable3d, status, video, canvas, play, loadFromSrc }
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe("Player page when WebGL is blocked or lost", () => {
  it.each([path, "/demo-data/sky-test-clouds.json"])("plays the matching capture for %s and honours play=false", async src => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
    for (const search of ["", "?play=false"]) {
      const { open, video, status } = player(search)
      await open(location.origin + src)
      expect(video()?.getAttribute("src")).toBe(src.replace(".json", ".mp4"))
      expect(video()?.autoplay).toBe(!search)
      expect(video()?.muted).toBe(true)
      expect(status.textContent).toBe("")
      expect(document.getElementById("player-stage-box")?.hidden).toBe(false)
    }
  })

  it("never substitutes a catalogue video for an unrelated URL with the same path", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
    const { open, video, status } = player()
    await open("https://example.net" + path)
    expect(video()).toBeNull()
    expect(status.textContent).toContain("WebGL 2")
  })

  it("keeps normal playback until context loss and then continues at the same instant", async () => {
    const probe = vi.spyOn(HTMLCanvasElement.prototype, "getContext")
    const { open, enable3d, video, canvas, play, loadFromSrc } = player()
    enable3d()
    await open(demo)
    expect(loadFromSrc).toHaveBeenCalledWith(demo)
    expect(play).toHaveBeenCalledOnce()
    expect(video()).toBeNull()
    expect(probe).not.toHaveBeenCalled()
    canvas.dispatchEvent(new Event("webglcontextlost"))
    expect(video()?.currentTime).toBe(12.5)
    expect(video()?.autoplay).toBe(true)
  })

  it("does not mistake an HTTP error or a broken recording for missing WebGL", async () => {
    const { open, fetch, video, status } = player()
    fetch.mockResolvedValueOnce({ ok: false })
    await open(demo)
    expect(status.textContent).toContain("Vérifiez l'adresse")
    fetch.mockResolvedValueOnce({ ok: true, json: async () => { throw new Error("JSON") } })
    await open(demo)
    expect(status.textContent).toContain("JSON")
    expect(video()).toBeNull()
  })
})
