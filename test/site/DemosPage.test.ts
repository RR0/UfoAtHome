import { afterEach, describe, expect, it, vi } from "vitest"
import { DemoCatalogue } from "../../site/content/DemoCatalogue.js"
import { DemoSearch } from "../../site/content/DemoSearch.js"
import { DemoSectionPage } from "../../site/content/DemoSectionPage.js"
import { DemosPage } from "../../site/content/DemosPage.js"
import { Headings } from "../../site/Headings.js"
import { PageOutline } from "../../site/PageOutline.js"

describe("DemoSectionPage", () => {
  const catalogue = new DemoCatalogue()
  const html = catalogue.sections.map(section => new DemoSectionPage(section, catalogue).render("fr")).join("\n")

  it("lists the crepuscular rays recording in the sky section", () => {
    const sky = catalogue.sections.find(section => section.id === "sky")!
    const page = new DemoSectionPage(sky, catalogue).render("fr")
    expect(page).toContain('id="crepuscular-rays"')
    expect(page).toContain("Rayons crépusculaires")
    expect(page).toContain("sky-test-crepuscular-rays.json")
  })

  it("gives each card's title an id, so that the site adds no anchor link beside it", () => {
    const titles = [...html.matchAll(/<h3\b([^>]*)>/g)]
    expect(titles.length).toBeGreaterThan(10)
    expect(titles.every(([, attributes]) => /\bid="[^"]+-title"/.test(attributes))).toBe(true)
  })

  it("leaves no heading anchor in a card once the site has laid its anchors", () => {
    const anchored = new Headings().withAnchors(html, "Link to this section")
    const cards = [...anchored.matchAll(/<figure class="demo-card"[\s\S]*?<\/figure>/g)].map(match => match[0])
    expect(cards.length).toBeGreaterThan(10)
    expect(cards.some(card => card.includes("heading-anchor"))).toBe(false)
    // The page's own sections keep theirs.
    expect(anchored).toContain("heading-anchor")
  })

  it("has an outline of its groups, without the cards", () => {
    const page = new DemoSectionPage(catalogue.sections.find(section => section.id === "instruments")!, catalogue)
    const outline = new PageOutline().render(new Headings().withAnchors(page.render("fr"), "Lien"), "Sur cette page")!
    expect([...outline.matchAll(/<li class="h2">/g)]).toHaveLength(catalogue.groups.filter(group => group.section === "instruments").length)
    expect(outline).not.toContain("-title")
  })

  it("keeps the card itself addressable by the demo's own id", () => {
    expect(html).toContain('<figure class="demo-card" id="air-traffic"')
    expect(html).toContain('<figure class="demo-card" id="aircraft"')
  })

  it("ends each card's description with its recording's tags, as chips in the reader's language that lead to the demos sharing one", () => {
    const sightings = catalogue.sections.find(section => section.id === "sightings")!
    const tagged = new DemoSectionPage(sightings, catalogue, undefined, src => src.includes("vernoil") ? ["aerial observation", "video", "GEIPAN A"] : [])
    const card = tagged.render("fr").split('<figure class="demo-card" id="vernoil-2026"')[1]!.split("</figure>")[0]!
    expect(card).toMatch(/<p>[^<]+ <span class="demo-card-tags"><a class="tag-chip" href="\?tag=aerial%20observation" data-tag="aerial observation">observation aérienne<\/a>/)
    expect(card).toContain('data-tag="GEIPAN A">GEIPAN A</a></span></p>')
    expect(tagged.render("en")).toContain('data-tag="aerial observation">aerial observation</a>')
    expect(html).not.toContain("demo-card-tags")
  })

  it("shows each card as its cover until the mouse goes over it, nothing of the player loaded before", () => {
    const covered = catalogue.sections.map(section => new DemoSectionPage(section, catalogue, src => `/covers${src}.jpg`))
    const page = covered[0].render("fr")
    expect(page).toContain('<img class="demo-cover" src="/covers/demo-data/')
    expect(page).toContain('data-cover="/covers/demo-data/')
    expect(page).not.toContain("<rr0-scene")
    expect(covered[0].meta.modulesOnDemand).toBe(true)
    const script = covered[0].script("fr")
    expect(script).toContain("await loadModules()")
    expect(script).toContain('addEventListener("pointerenter"')
  })

  it("shows a dark frame for a recording without a cover", () => {
    expect(html).toContain('<span class="demo-cover" aria-hidden="true"></span>')
    expect(html).not.toContain('class="loading"')
  })

  it("puts every demo of the catalogue on exactly one sub-page", () => {
    const count = catalogue.groups.reduce((total, group) => total + group.demos.length, 0)
    expect([...html.matchAll(/<figure class="demo-card"/g)]).toHaveLength(count)
  })
})

describe("DemosPage", () => {
  const page = new DemosPage()
  const html = page.render("fr")

  it("keeps the preview grid hidden and the player on demand until filtering", () => {
    for (const section of new DemoCatalogue().sections) expect(html).toContain(`href="/demos/${section.id}/"`)
    expect(html).toContain('id="demo-results" class="demo-grid" hidden')
    expect(page.meta.modulesOnDemand).toBe(true)
    const catalogue = new DemoCatalogue()
    const sightings = catalogue.sections.find(section => section.id === "sightings")!
    const section = new DemoSectionPage(sightings, catalogue).render("fr")
    const rainier = section.match(/<figure class="demo-card" id="mont-rainier"[^]*?<\/figure>/)![0]
    expect(html).toContain(rainier)
  })

  it("sends a link to a card's old address to the sub-page that holds it", () => {
    expect(page.script("fr")).toContain('"cussac":"/demos/sightings/#cussac"')
  })
})

describe("demoPlayUrl", () => {
  it("uses the selected reading's event key and preserves the case controls", async () => {
    const { demoPlayUrl } = await import("../../site/content/DemoCatalogue.js")
    const rainier = new DemoCatalogue(demo => ({ ...demo, openEvents: "reading-1" })).demos.find(demo => demo.id === "mont-rainier")!
    const url = new URL(demoPlayUrl(rainier), "https://ufoathome.org")
    expect(url.searchParams.get("file")).toBe("https://ufoathome.org/demo-data/case-mont-rainier.json")
    expect(url.searchParams.get("events")).toBe("reading-1")
    expect(url.searchParams.get("timeline")).toBe("0")
  })
})

describe("The demos' search", () => {
  const catalogue = new DemoCatalogue()

  afterEach(() => {
    vi.useRealTimers()
    document.body.replaceChildren()
  })

  it.each([50, 500])("keeps the focused query while the index takes %i ms to arrive", async delay => {
    vi.useFakeTimers()
    document.body.innerHTML = DemoSearch.form("fr") + '<div id="demo-results"></div><div id="demo-sections"></div>'
    const input = document.querySelector<HTMLInputElement>("#demo-q")!
    const fetch = async () => {
      await new Promise(resolve => setTimeout(resolve, delay))
      return { ok: true, json: async () => [] }
    }
    const start = new Function("fetch", "location", "history", DemoSearch.script("fr"))
    const replaceState = vi.fn()
    start(fetch, new URL("/demos/?q=lu", location.href), { replaceState })
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe("lu")
    input.value += "ne"
    input.dispatchEvent(new Event("input"))
    await vi.advanceTimersByTimeAsync(100)
    expect(replaceState).not.toHaveBeenCalled()
    await vi.runAllTimersAsync()
    expect(replaceState).toHaveBeenCalledExactlyOnceWith(null, "", "/demos/?q=lune")
    expect(input.value).toBe("lune")
  })

  it("reports a failed index even with a search pending", async () => {
    vi.useFakeTimers()
    document.body.innerHTML = DemoSearch.form("fr")
    const start = new Function("fetch", DemoSearch.script("fr"))
    start(async () => ({ ok: false }))
    document.querySelector("input")!.dispatchEvent(new Event("input"))
    await vi.runAllTimersAsync()
    expect(document.getElementById("demo-status")!.textContent).toBe("Recherche indisponible.")
  })

  async function mountSearch(section?: "sky") {
    vi.useFakeTimers()
    document.body.innerHTML = DemoSearch.form("fr") + `
      <div id="demo-results" hidden>
        <figure class="demo-card" id="moon"></figure>
        <figure class="demo-card" id="sun"></figure>
      </div>
      <div id="demo-sections"></div>`
    const entries = [
      { id: "moon", title: "Lune", section: "sky", tags: ["sky"], tagNames: ["Ciel"] },
      { id: "sun", title: "Soleil", section: "sky", tags: ["sky"], tagNames: ["Ciel"] }
    ]
    const replaceState = vi.fn()
    const start = new Function("fetch", "location", "history", DemoSearch.script("fr", section))
    const path = section ? "/demos/sky/" : "/demos/"
    start(async () => ({ ok: true, json: async () => entries }), new URL(path, location.href), { replaceState })
    await vi.advanceTimersByTimeAsync(0)
    replaceState.mockClear()
    const input = document.querySelector<HTMLInputElement>("#demo-q")!
    const type = (value: string) => {
      input.value = value
      input.dispatchEvent(new Event("input"))
    }
    return { type, replaceState, status: document.getElementById("demo-status")! }
  }

  it("defers filtering until typing pauses and applies only the latest text", async () => {
    const { type, replaceState, status } = await mountSearch()
    for (const text of ["s", "so", "l", "lu", "lune"]) {
      type(text)
      vi.advanceTimersByTime(100)
      expect(status.textContent).toBe("Recherche…")
      expect(document.getElementById("demo-results")!.hidden).toBe(true)
      expect(replaceState).not.toHaveBeenCalled()
    }
    vi.advanceTimersByTime(100)
    expect(replaceState).toHaveBeenCalledExactlyOnceWith(null, "", "/demos/?q=lune")
    expect(status.textContent).toBe("1 / 2 démos")
    expect(document.getElementById("demo-results")!.hidden).toBe(false)
    expect(document.getElementById("moon")!.hidden).toBe(false)
    expect(document.getElementById("sun")!.hidden).toBe(true)
    type("l")
    type("")
    vi.runAllTimers()
    expect(document.getElementById("demo-sections")!.hidden).toBe(false)
    expect(status.textContent).toBe("2 démos")
  })

  it("applies a tag or Enter on the next turn without replaying a pending section search", async () => {
    const { type, replaceState } = await mountSearch("sky")
    type("soleil")
    const chip = document.querySelector<HTMLButtonElement>("#demo-tags button")!
    chip.click()
    expect(chip.getAttribute("aria-pressed")).toBe("true")
    expect(replaceState).not.toHaveBeenCalled()
    vi.advanceTimersByTime(0)
    expect(replaceState).toHaveBeenCalledExactlyOnceWith(null, "", "/demos/sky/?q=soleil&tag=sky")
    type("lune")
    document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }))
    vi.advanceTimersByTime(0)
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/demos/sky/?q=lune&tag=sky")
    vi.runAllTimers()
    expect(replaceState).toHaveBeenCalledTimes(2)
  })

  it("leaves focus alone on section pages and links to a specific demo", () => {
    for (const section of [undefined, catalogue.sections[0].id]) {
      document.body.innerHTML = DemoSearch.form("fr")
      const start = new Function("fetch", "location", DemoSearch.script("fr", section))
      start(async () => ({ ok: false }), { search: "", hash: section ? "" : "#cussac" })
      expect(document.activeElement).toBe(document.body)
    }
  })

  it("is on every part of the catalogue as on its hub, over that part's demos only, filtering its cards in place", () => {
    for (const section of catalogue.sections) {
      const page = new DemoSectionPage(section, catalogue)
      expect(page.render("fr")).toContain('id="demo-search"')
      const script = page.script("fr")
      expect(script).toContain(`const section = ${JSON.stringify(section.id)}`)
      expect(script).toContain('document.querySelectorAll(".demo-card")')
    }
    expect(new DemosPage().render("fr")).toContain('id="demo-search"')
    expect(new DemosPage().script("fr")).toContain("const section = null")
  })

  it("splits what is typed on spaces, not on the letter s", () => {
    // The pattern as the page's script reads it, out of the template it is written in.
    expect(new DemosPage().script("fr")).toContain("split(/\\s+/)")
  })
})
