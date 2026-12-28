import { afterEach, describe, expect, it, vi } from "vitest"
import { SITE_LANGUAGES, type SiteLanguage } from "../../site/SitePage.js"
import { DemoCatalogue, demoPlayUrl } from "../../site/content/DemoCatalogue.js"
import { HomePage } from "../../site/content/HomePage.js"

describe("HomePage carousel", () => {
  const catalogue = new DemoCatalogue()

  function mount(language: SiteLanguage, load = vi.fn(async (_src: string) => {})) {
    vi.useFakeTimers()
    const page = new HomePage(catalogue)
    document.body.innerHTML = page.render(language)
    const stage = document.getElementById("hero-stage")!
    const picker = document.querySelector<HTMLSelectElement>("#hero-picker")!
    const player = Object.assign(new EventTarget(), {
      play: vi.fn(), pause: vi.fn(), currentTime: 0, seekableDuration: 270000, playbackState: "paused"
    })
    player.play.mockImplementation(() => {
      player.playbackState = "playing"
      player.dispatchEvent(new Event("playbackchange"))
    })
    player.pause.mockImplementation(() => {
      player.playbackState = "paused"
      player.dispatchEvent(new Event("playbackchange"))
    })
    const preload = vi.fn()
    const immediate = vi.fn()
    Object.assign(stage, { preloadFromSrc: preload, loadFromSrc: load, scene: { ufoElement: player, requestImmediateLoader: immediate }, sightingData: { summaryTime: 59 } })
    new Function("IntersectionObserver", page.script(language))(class { observe() {} })
    return { stage, picker, player, load, preload, immediate }
  }

  afterEach(() => {
    vi.useRealTimers()
    document.body.replaceChildren()
  })

  it.each(SITE_LANGUAGES)("offers the whole catalogue once in a single %s menu", language => {
    const { picker } = mount(language)
    const titles = Array.from(picker.options, option => option.text.replace(/^\d+\. /, ""))
    expect(titles.slice(0, 3)).toEqual(["chelyabinsk", "valensole", "csg2"].map(id =>
      catalogue.demos.find(demo => demo.id === id)!.title[language]))
    expect(titles.sort()).toEqual(catalogue.demos.map(demo => demo.title[language]).sort())
    expect(document.querySelector(".carousel-dot")).toBeNull()
    expect(document.getElementById("hero-stage")!.hasAttribute("no-poster")).toBe(true)
  })

  it.each(SITE_LANGUAGES)("opens the %s film on demand and holds the carousel until dismissal", async language => {
    const { player, load } = mount(language)
    await vi.advanceTimersByTimeAsync(0)
    const film = document.querySelector<HTMLDialogElement>("#method-film")!
    const video = film.querySelector("video")!
    expect(video.hasAttribute("src")).toBe(false)
    expect(video.querySelector("track")?.getAttribute("srclang")).toBe(language)
    const links = document.querySelectorAll<HTMLAnchorElement>('[aria-controls="method-film"]')
    expect(links).toHaveLength(2)
    expect(links[0].getAttribute("href")).toBe("/docs/method/")
    film.showModal = () => { film.open = true }
    film.close = () => { film.open = false; film.dispatchEvent(new Event("close")) }
    video.play = vi.fn(async () => {})
    video.pause = vi.fn()
    player.pause.mockClear()
    player.play.mockClear()
    links[0].click()
    expect(player.pause).toHaveBeenCalledOnce()
    expect(video.getAttribute("src")).toBe("/method/method-" + language + ".mp4")
    expect(video.play).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(65000)
    expect(load).toHaveBeenCalledOnce()
    expect(player.play).not.toHaveBeenCalled()
    film.querySelector("button")!.click()
    expect(video.pause).toHaveBeenCalledOnce()
    expect(player.play).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(25000)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("prepares only the next demo on playback, never on a seek or on every tick", async () => {
    const { player, preload, load } = mount("fr")
    await vi.advanceTimersByTimeAsync(0)
    player.playbackState = "paused"
    player.dispatchEvent(new Event("timeupdate"))
    expect(preload).not.toHaveBeenCalled()
    player.playbackState = "playing"
    player.dispatchEvent(new Event("timeupdate"))
    player.dispatchEvent(new Event("timeupdate"))
    const demo = catalogue.demos.find(demo => demo.id === "valensole")!
    expect(preload).toHaveBeenCalledExactlyOnceWith(demo.playSrc, undefined, demo.observerSrc ?? demo.src, demo.readingSrc)
    expect(load).toHaveBeenCalledOnce()
  })

  it("does not consume the preview window while a loaded recording waits for its first frame", async () => {
    const { player, load } = mount("fr")
    player.play.mockImplementation(() => {}) // The renderer still holds the clock.
    await vi.advanceTimersByTimeAsync(30000)
    expect(load).toHaveBeenCalledOnce()
    player.playbackState = "playing"
    player.dispatchEvent(new Event("playbackchange"))
    await vi.advanceTimersByTimeAsync(23999)
    expect(load).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(1001)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it("opens the case at the featured account, keeps its full-player link and clears it on a standalone demo", async () => {
    const { stage, picker, player, load } = mount("fr")
    await vi.advanceTimersByTimeAsync(25000)
    const demo = catalogue.demos.find(demo => demo.id === "valensole")!
    expect(load).toHaveBeenLastCalledWith(demo.playSrc)
    expect(stage.getAttribute("observer")).toBe(demo.src)
    expect(player.currentTime).toBe(247000)
    expect(document.getElementById("hero-title")!.getAttribute("href")).toBe(demoPlayUrl(demo))
    expect(picker.selectedIndex).toBe(1)
    picker.selectedIndex = 3
    picker.dispatchEvent(new Event("change"))
    expect(stage.hasAttribute("observer")).toBe(false)
    expect(document.getElementById("hero-position")!.textContent).toBe("4 / " + catalogue.demos.length)
  })

  it("cuts on the recording clock and leaves the full timeline to a reader using the player", async () => {
    const { picker, player, stage, load } = mount("fr")
    await vi.advanceTimersByTimeAsync(25000)
    player.currentTime = 263499
    player.dispatchEvent(new Event("timeupdate"))
    await vi.advanceTimersByTimeAsync(0)
    expect(picker.selectedIndex).toBe(1)
    player.currentTime = 263500
    player.dispatchEvent(new Event("timeupdate"))
    await vi.advanceTimersByTimeAsync(0)
    expect(picker.selectedIndex).toBe(2)
    document.querySelector<HTMLButtonElement>(".is-prev")!.click()
    await vi.advanceTimersByTimeAsync(0)
    expect(player.currentTime).toBe(247000)
    stage.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    player.currentTime = 263501
    player.dispatchEvent(new Event("timeupdate"))
    await vi.advanceTimersByTimeAsync(26000)
    expect(load).toHaveBeenCalledTimes(4)
    expect(picker.selectedIndex).toBe(1)
  })

  it("labels accelerated previews and restores normal speed on interaction and on the next slide", async () => {
    const { picker, player, stage } = mount("fr")
    await vi.advanceTimersByTimeAsync(0)
    const gavarnie = catalogue.demos.find(demo => demo.id === "gavarnie-2026")!
    const title = document.getElementById("hero-title")!
    const select = async () => {
      picker.selectedIndex = [...picker.options].findIndex(option => option.text.endsWith(gavarnie.title.fr))
      picker.dispatchEvent(new Event("change"))
      await vi.advanceTimersByTimeAsync(0)
      expect(player).toHaveProperty("viewingSpeed", 40)
      expect(title.textContent).toContain("×40")
    }
    await select()
    stage.dispatchEvent(new Event("pointerdown"))
    expect(player).toHaveProperty("viewingSpeed", 1)
    expect(title.textContent).toBe(gavarnie.title.fr)
    await select()
    player.currentTime = gavarnie.preview!.end * 1000
    player.dispatchEvent(new Event("timeupdate"))
    await vi.advanceTimersByTimeAsync(0)
    expect(player).toHaveProperty("viewingSpeed", 1)
    expect(title.textContent).not.toContain("×40")
  })

  it("honours a zero start even on a long recording with a later cover", async () => {
    const { picker, player } = mount("fr")
    await vi.advanceTimersByTimeAsync(0)
    const canarias = catalogue.demos.find(demo => demo.id === "canarias-1976")!
    picker.selectedIndex = [...picker.options].findIndex(option => option.text.endsWith(canarias.title.fr))
    picker.dispatchEvent(new Event("change"))
    await vi.advanceTimersByTimeAsync(0)
    expect(player.currentTime).toBe(0)
  })

  it("keeps the last choice when a case is still loading and wraps both ways", async () => {
    let finish!: () => void
    const load = vi.fn(async (_src: string) => {}).mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve }))
    const { picker, player, immediate } = mount("fr", load)
    expect(immediate).not.toHaveBeenCalled()
    const previous = document.querySelector<HTMLButtonElement>(".is-prev")!
    previous.click()
    expect(immediate).toHaveBeenCalledOnce()
    expect(picker.selectedIndex).toBe(catalogue.demos.length - 1)
    document.querySelector<HTMLButtonElement>(".is-next")!.click()
    expect(immediate).toHaveBeenCalledTimes(2)
    expect(picker.selectedIndex).toBe(0)
    previous.click()
    finish()
    await vi.advanceTimersByTimeAsync(0)
    expect(load).toHaveBeenCalledTimes(2)
    expect(load).toHaveBeenLastCalledWith(catalogue.demos.at(-1)!.src)
    expect(player.play).toHaveBeenCalledTimes(1)
  })
})
