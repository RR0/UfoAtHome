/**
 * Reads one page of a case for the sighting editor's drafting, on an author's click: `/api/read-page?url=…` answers the page's
 * readable text and the documents it links to, as JSON.
 *
 * Why the SERVER reads it: a browser may not read a page of another origin that sends no CORS header, and the drafting
 * assistant's own reader (Anthropic's web_fetch) respects robots.txt, which some investigation bodies close to every robot
 * (the GEIPAN's case pages: `Disallow: *\/fr/cas/`). Reading the one page an author asked for, when they asked, is what their
 * browser would do; it is not crawling, and it is said so in the User-Agent.
 *
 * Not an open proxy: only the hosts listed in HOSTS are read, only text or HTML, within MAX_BYTES and TIMEOUT_MS, and what
 * goes back is text, never the page's own markup.
 *
 * Self-contained on purpose, as play-share-card.ts is: Netlify bundles edge functions with Deno, which resolves neither the
 * `.js` suffixes the rest of this repository imports with, nor its path mappings. The Vite dev server serves the same path
 * with this same class (see vite.config.ts), so that it can be tried locally.
 */

/** A document a page links to, absolute, with what the page calls it. */
export interface PageDocument {
  url: string
  label: string
  kind: "pdf" | "image" | "video" | "audio" | "text"
}

/** What a page is read as. */
export interface ReadPage {
  /** The address read, after redirects. */
  url: string
  title?: string
  /** Its readable text: the markup, scripts, styles and navigation dropped, one block per line. */
  text: string
  documents: PageDocument[]
}

export class PageReader {

  /** The path the editor asks, here and on the dev server. */
  static readonly PATH = "/api/read-page"

  /** The sites whose pages are read: investigation bodies whose case pages hold the case. A host covers its subdomains. */
  static readonly HOSTS = ["cnes-geipan.fr"]

  /** A page that does not answer within this is not waited for. */
  static readonly TIMEOUT_MS = 15_000

  /** A case page is a few hundred kilobytes; this stops a link to something else from being read whole. */
  static readonly MAX_BYTES = 3_000_000

  /** What is said to the site: who reads, and why. */
  static readonly USER_AGENT = "UFO@home page reader (one page, on an author's request; https://ufoathome.org)"

  private static readonly EXTENSIONS: Record<string, PageDocument["kind"]> = {
    pdf: "pdf",
    jpg: "image", jpeg: "image", png: "image", gif: "image", webp: "image", tif: "image", tiff: "image",
    mp4: "video", mov: "video", webm: "video", avi: "video", mkv: "video",
    mp3: "audio", wav: "audio", ogg: "audio", m4a: "audio",
    txt: "text"
  }

  /** The address, if it is one this reader reads: http(s), on a listed host, with no credentials in it. */
  static allowed(address: string): URL | undefined {
    let url: URL
    try {
      url = new URL(address)
    } catch {
      return undefined
    }
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) return undefined
    const host = url.hostname.toLowerCase()
    return PageReader.HOSTS.some(listed => host === listed || host.endsWith(`.${listed}`)) ? url : undefined
  }

  /** The text of an HTML fragment: tags dropped, entities decoded, blanks folded. */
  static plain(html: string): string {
    return PageReader.decode(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim()
  }

  private static decode(text: string): string {
    const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", hellip: "…", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç" }
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] === "#") {
        const value = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
        return Number.isFinite(value) && value > 0 && value < 0x110000 ? String.fromCodePoint(value) : whole
      }
      return named[code.toLowerCase()] ?? whole
    })
  }

  /** What a page says and links to, read from its HTML. `base` resolves its relative links. */
  static extract(html: string, base: string): ReadPage {
    const title = PageReader.plain(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "") || undefined
    const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1] ?? html
    const content = body
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|noscript|template|svg|head|nav|header|footer|form|button|select)\b[\s\S]*?<\/\1>/gi, " ")
    // One line per block, so that the page's fields ("Date d'observation 07/04/2026") stay apart.
    const lines = content
      .replace(/<(br|hr)\b[^>]*>/gi, "\n")
      .replace(/<\/?(p|div|section|article|main|aside|li|ul|ol|dl|dt|dd|tr|table|h[1-6]|blockquote|figure|figcaption)\b[^>]*>/gi, "\n")
      .split("\n")
      .map(line => PageReader.plain(line))
      .filter(line => line !== "")
    const text = lines.filter((line, index) => line !== lines[index - 1]).join("\n")
    const documents: PageDocument[] = []
    for (const [, attributes, inner] of body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
      const href = /\bhref\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attributes)
      const raw = href ? PageReader.decode(href[2] ?? href[3] ?? "") : ""
      let url: URL
      try {
        url = new URL(raw, base)
      } catch {
        continue
      }
      if (url.protocol !== "https:" && url.protocol !== "http:") continue
      const extension = /\.([a-z0-9]+)$/i.exec(url.pathname)?.[1]?.toLowerCase()
      const kind = extension ? PageReader.EXTENSIONS[extension] : undefined
      if (!kind || documents.some(document => document.url === url.href)) continue
      const label = PageReader.plain(inner) || decodeURIComponent(url.pathname.split("/").pop() ?? "")
      documents.push({ url: url.href, label, kind })
    }
    return { url: base, ...(title ? { title } : {}), text, documents }
  }

  /** The page, read: undefined with the reason when it may not be or could not be. */
  static async read(address: string): Promise<{ page?: ReadPage, status: number, error?: string }> {
    const url = PageReader.allowed(address)
    if (!url) return { status: 403, error: "not a page this reader reads" }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), PageReader.TIMEOUT_MS)
    try {
      const response = await fetch(url.href, {
        signal: controller.signal,
        redirect: "follow",
        headers: { "user-agent": PageReader.USER_AGENT, accept: "text/html,text/plain;q=0.9" }
      })
      // A redirect off the list is not followed into.
      if (!PageReader.allowed(response.url || url.href)) return { status: 403, error: "redirected off the listed sites" }
      if (!response.ok) return { status: 502, error: `the site answered ${response.status}` }
      const type = (response.headers.get("content-type") ?? "").toLowerCase()
      if (!type.startsWith("text/html") && !type.startsWith("text/plain")) return { status: 415, error: `not text: ${type || "no type"}` }
      const declared = Number(response.headers.get("content-length") ?? 0)
      if (declared > PageReader.MAX_BYTES) return { status: 413, error: "too big" }
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (bytes.byteLength > PageReader.MAX_BYTES) return { status: 413, error: "too big" }
      const body = new TextDecoder().decode(bytes)
      const page = type.startsWith("text/html")
        ? PageReader.extract(body, response.url || url.href)
        : { url: response.url || url.href, text: body.trim(), documents: [] }
      return { page, status: 200 }
    } catch (error) {
      return { status: 504, error: controller.signal.aborted ? "the site did not answer in time" : String(error) }
    } finally {
      clearTimeout(timer)
    }
  }

  static async handle(request: Request): Promise<Response> {
    if (request.method !== "GET") return PageReader.json({ error: "GET only" }, 405)
    const address = new URL(request.url).searchParams.get("url") ?? ""
    if (address === "" || address.length > 2000) return PageReader.json({ error: "no url" }, 400)
    const { page, status, error } = await PageReader.read(address)
    return PageReader.json(page ?? { error }, status)
  }

  private static json(body: unknown, status: number): Response {
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
    })
  }
}

export default (request: Request): Promise<Response> => PageReader.handle(request)

// A literal: Netlify reads this without running the module.
export const config = { path: "/api/read-page" }
