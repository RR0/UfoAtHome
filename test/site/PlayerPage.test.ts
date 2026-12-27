import { afterEach, describe, expect, it, vi } from "vitest"
import { DemoCatalogue, demoPlayUrl } from "../../site/content/DemoCatalogue.js"
import { PlayerPage } from "../../site/content/PlayerPage.js"

const path = "/demo-data/sky-test-crepuscular-rays.json"
const demo = location.origin + path

// Exercise the script emitted by the site with and without a working scene.
function player(search = "") {
  const page = new PlayerPage()
  document.body.innerHTML = page.render("fr")
  const play = vi.fn()
  const loadFromSrc = vi.fn().mockResolvedValue(undefined)
  const create = vi.fn(() => Object.assign(document.createElement("rr0-sighting"), {
    loadFromSrc, scene: { ufoElement: { play } }
  }))
  const registry = { get: () => class { constructor() { return create() } } }
  const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ timeline: {}, description: { fr: "Simulation" } }) })
  const open = new Function("customElements", "fetch", "location", "history", page.script("fr") + "\nreturn openUrl")(
    registry, fetch, new URL("/play/" + search, location.href), { replaceState: vi.fn() })
  const status = document.getElementById("player-status")!
  const video = () => document.querySelector("video")
  return { open, fetch, create, status, video, play, loadFromSrc }
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe("Player page when WebGL is blocked or lost", () => {
  it("never substitutes a video for any catalogue entry when WebGL refuses to start", async () => {
    const { open, create, status, video } = player()
    create.mockImplementation(() => { throw new DOMException("GPU disabled", "WebGLUnavailableError") })
    const entries = new DemoCatalogue().demos
    expect(entries.length).toBeGreaterThan(0)
    for (const entry of entries) {
      const file = new URL(demoPlayUrl(entry), location.origin).searchParams.get("file")!
      expect(new URL(file).pathname).toMatch(/\.json$/)
      await open(file)
      expect(video(), entry.id).toBeNull()
      expect(status.textContent, entry.id).toContain("WebGL 2")
    }
    expect(create).toHaveBeenCalledTimes(entries.length)
  })

  it.each([path, "/demo-data/sky-test-clouds.json"])("can retry %s after a refused context without a video", async src => {
    const { open, create, video, status, play } = player()
    expect(create).not.toHaveBeenCalled()
    create.mockImplementationOnce(() => { throw new DOMException("GPU disabled", "WebGLUnavailableError") })
    await open(location.origin + src)
    expect(video()).toBeNull()
    expect(status.textContent).toContain("WebGL 2")
    expect(document.getElementById("player-stage-box")?.hidden).toBe(true)
    expect(play).not.toHaveBeenCalled()
    await open(location.origin + src)
    expect(play).toHaveBeenCalledOnce()
    expect(status.textContent).toBe("")
    expect(document.getElementById("player-stage-box")?.hidden).toBe(false)
  })

  it("keeps the mounted scene across context loss and honours a paused start", async () => {
    const { open, create, status, video, play, loadFromSrc } = player("?play=false&d=12")
    await open(demo)
    expect(loadFromSrc).toHaveBeenCalledWith(demo)
    const scene = document.getElementById("player-stage")!
    expect(scene.getAttribute("start-time")).toBe("12")
    const report = (lost: boolean) => scene.dispatchEvent(new CustomEvent("scenecontextchange", { bubbles: true, detail: { lost } }))
    report(true)
    expect(status.textContent).toContain("WebGL 2")
    expect(video()).toBeNull()
    report(false)
    expect(status.textContent).toBe("")
    expect(document.getElementById("player-stage")).toBe(scene)
    expect(create).toHaveBeenCalledOnce()
    expect(play).not.toHaveBeenCalled()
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
