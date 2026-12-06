import { afterEach, describe, expect, it, vi } from "vitest"
import { PageReader } from "../../netlify/edge-functions/read-page.js"
import { CasePages } from "../../src/engine/narrative/CasePages.js"

const CASE = `<!doctype html><html><head><title>VERNOIL-LE-FOURRIER (49) 07.04.2026 | GEIPAN</title>
<script>var tracking = "not text"</script><style>.a{}</style></head><body>
<nav><a href="/fr/recherche">Recherche de cas</a></nav>
<main><h1>VERNOIL-LE-FOURRIER (49) 07.04.2026</h1>
<div>Date d'observation</div><div>07/04/2026</div>
<div>Classification</div><div>A</div>
<p>Le 07 avril 2026 &agrave; 22h14, l&#039;objet se d&eacute;place&nbsp;en ligne droite.</p>
<ul>
<li><a href="https://www.cnes-geipan.fr/sites/default/files/Compte%20rendu%20enquete851.pdf">Compte rendu enquete.pdf</a></li>
<li><a href='/sites/default/files/Temoin_photo%20PAN.jpg'>Temoin_photo PAN.jpg</a></li>
<li><a href="/sites/default/files/Temoin_video.mp4"><span>Temoin_video.mp4</span></a></li>
<li><a href="/sites/default/files/Compte%20rendu%20enquete851.pdf">Same PDF again</a></li>
<li><a href="javascript:alert(1)">x.pdf</a></li>
</ul></main><footer>Mentions légales</footer></body></html>`

describe("PageReader", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("reads only the listed sites, over http(s), with no credentials in the address", () => {
    expect(PageReader.allowed("https://www.cnes-geipan.fr/fr/cas/2026-04-51742?page=42")?.hostname).toBe("www.cnes-geipan.fr")
    expect(PageReader.allowed("https://cnes-geipan.fr/fr/cas/1")).toBeDefined()
    expect(PageReader.allowed("https://example.org/fr/cas/1")).toBeUndefined()
    expect(PageReader.allowed("https://cnes-geipan.fr.example.org/")).toBeUndefined()
    expect(PageReader.allowed("https://evilcnes-geipan.fr/")).toBeUndefined()
    expect(PageReader.allowed("ftp://www.cnes-geipan.fr/")).toBeUndefined()
    expect(PageReader.allowed("https://user:secret@www.cnes-geipan.fr/")).toBeUndefined()
    expect(PageReader.allowed("not a url")).toBeUndefined()
  })

  it("reads a page's text without its scripts, styles or navigation, one block per line", () => {
    const page = PageReader.extract(CASE, "https://www.cnes-geipan.fr/fr/cas/2026-04-51742")
    expect(page.title).toBe("VERNOIL-LE-FOURRIER (49) 07.04.2026 | GEIPAN")
    expect(page.text.split("\n")).toEqual(expect.arrayContaining(["Date d'observation", "07/04/2026", "Classification", "A"]))
    expect(page.text).toContain("Le 07 avril 2026 à 22h14, l'objet se déplace en ligne droite.")
    expect(page.text).not.toContain("tracking")
    expect(page.text).not.toContain("Recherche de cas")
    expect(page.text).not.toContain("Mentions légales")
  })

  it("lists the documents a page links to, absolute, once each, with their labels and kinds", () => {
    const page = PageReader.extract(CASE, "https://www.cnes-geipan.fr/fr/cas/2026-04-51742")
    expect(page.documents).toEqual([
      { url: "https://www.cnes-geipan.fr/sites/default/files/Compte%20rendu%20enquete851.pdf", label: "Compte rendu enquete.pdf", kind: "pdf" },
      { url: "https://www.cnes-geipan.fr/sites/default/files/Temoin_photo%20PAN.jpg", label: "Temoin_photo PAN.jpg", kind: "image" },
      { url: "https://www.cnes-geipan.fr/sites/default/files/Temoin_video.mp4", label: "Temoin_video.mp4", kind: "video" }
    ])
  })

  it("refuses a site off the list without reading it, and answers a listed page as JSON", async () => {
    const fetched = vi.fn().mockResolvedValue(new Response(CASE, { headers: { "content-type": "text/html; charset=UTF-8" } }))
    vi.stubGlobal("fetch", fetched)

    const refused = await PageReader.handle(new Request("https://ufoathome.org/api/read-page?url=https%3A%2F%2Fexample.org%2F"))
    expect(refused.status).toBe(403)
    expect(fetched).not.toHaveBeenCalled()

    const read = await PageReader.handle(new Request(
      `https://ufoathome.org/api/read-page?url=${encodeURIComponent("https://www.cnes-geipan.fr/fr/cas/2026-04-51742")}`))
    expect(read.status).toBe(200)
    expect((await read.json()).documents).toHaveLength(3)
    expect(fetched.mock.calls[0][1].headers["user-agent"]).toContain("UFO@home")
  })

  it("reads no more than text, and no more than its size", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("%PDF", { headers: { "content-type": "application/pdf" } })))
    expect((await PageReader.read("https://www.cnes-geipan.fr/x")).status).toBe(415)
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x", {
      headers: { "content-type": "text/html", "content-length": String(PageReader.MAX_BYTES + 1) }
    })))
    expect((await PageReader.read("https://www.cnes-geipan.fr/x")).status).toBe(413)
  })
})

describe("CasePages", () => {
  it("sends a page read as a document and its PDFs as pages, and leaves an unread page to the assistant", async () => {
    const read = (url: string) => Promise.resolve(url.includes("cnes-geipan")
      ? PageReader.extract(CASE, url)
      : undefined)
    const resolved = await CasePages.resolve(["https://www.cnes-geipan.fr/fr/cas/2026-04-51742", "https://example.org/report"], read)

    expect(resolved.pages).toEqual([
      "https://www.cnes-geipan.fr/sites/default/files/Compte%20rendu%20enquete851.pdf",
      "https://example.org/report"
    ])
    expect(resolved.documents).toHaveLength(1)
    expect(resolved.documents[0].name).toBe("https://www.cnes-geipan.fr/fr/cas/2026-04-51742")
    expect(resolved.documents[0].text).toMatch(/^Page: https:\/\/www\.cnes-geipan\.fr\/fr\/cas\/2026-04-51742\nTitle: VERNOIL/)
    expect(resolved.documents[0].text).toContain("- Temoin_video.mp4 (video): https://www.cnes-geipan.fr/sites/default/files/Temoin_video.mp4")
  })

  it("tries a page twice when the site did not answer, then says why; leaves a page off the list unsaid", async () => {
    const json = (status: number, error: string) => new Response(JSON.stringify({ error }), { status, headers: { "content-type": "application/json" } })
    const answers = [
      json(504, "the site did not answer in time"), json(504, "the site did not answer in time"),
      json(403, "not a page this reader reads"),
      json(413, "too big"),
      json(403, "redirected off the listed sites")
    ]
    const fetched = vi.fn().mockImplementation(() => Promise.resolve(answers.shift()))
    vi.stubGlobal("fetch", fetched)
    expect(await CasePages.read("https://www.cnes-geipan.fr/fr/cas/1")).toEqual({ reason: "timeout", status: 504 })
    expect(fetched).toHaveBeenCalledTimes(2)
    expect(await CasePages.read("https://example.org/")).toBeUndefined()
    // Not tried again: a second try would get the same.
    expect(await CasePages.read("https://www.cnes-geipan.fr/big")).toEqual({ reason: "too-big", status: 413 })
    expect(await CasePages.read("https://www.cnes-geipan.fr/away")).toEqual({ reason: "redirected", status: 403 })
    expect(fetched).toHaveBeenCalledTimes(5)

    const resolved = await CasePages.resolve(["https://www.cnes-geipan.fr/fr/cas/1"], () => Promise.resolve({ reason: "timeout" as const, status: 504 }))
    expect(resolved).toEqual({
      pages: ["https://www.cnes-geipan.fr/fr/cas/1"], documents: [], titles: [], unread: [{ url: "https://www.cnes-geipan.fr/fr/cas/1", reason: "timeout", status: 504 }]
    })
    vi.unstubAllGlobals()
  })

  it("names the observation after a page read, its title without the site's name", async () => {
    expect(CasePages.titleOf("VERNOIL-LE-FOURRIER (49) 07.04.2026 | GEIPAN")).toBe("VERNOIL-LE-FOURRIER (49) 07.04.2026")
    expect(CasePages.titleOf("  Saint-Lô - 1954 ")).toBe("Saint-Lô - 1954")
    expect(CasePages.titleOf(" | ")).toBeUndefined()
    expect(CasePages.titleOf(undefined)).toBeUndefined()
    const resolved = await CasePages.resolve(["https://www.cnes-geipan.fr/fr/cas/2026-04-51742"], url => Promise.resolve(PageReader.extract(CASE, url)))
    expect(resolved.titles).toEqual(["VERNOIL-LE-FOURRIER (49) 07.04.2026"])
  })

  it("takes a page with or without www., query or trailing slash as the same page", () => {
    expect(CasePages.samePage("https://www.cnes-geipan.fr/fr/cas/2026-04-51742?page=42", "http://cnes-geipan.fr/fr/cas/2026-04-51742/")).toBe(true)
    expect(CasePages.samePage("https://www.cnes-geipan.fr/fr/cas/2026-04-51742", "https://www.cnes-geipan.fr/fr/cas/2026-04-51743")).toBe(false)
  })

  it("encodes a document's text as UTF-8 base64", () => {
    const attachment = CasePages.attachment({ name: "page", text: "déplace" })
    expect(attachment.mediaType).toBe("text/plain")
    expect(new TextDecoder().decode(Uint8Array.from(atob(attachment.data), c => c.charCodeAt(0)))).toBe("déplace")
  })
})
