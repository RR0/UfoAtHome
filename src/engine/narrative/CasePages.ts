import type { ReadPage } from "../../../netlify/edge-functions/read-page.js"
import type { NarrativeAttachment } from "./NarrativeProvider.js"

/** A page of the case read by the site's page reader, as a document of the case. */
export interface CasePageDocument {
  /** The page's address: what the document is called, so the assistant knows where it comes from. */
  name: string
  text: string
}

/** Why the site's reader could not read a page it should have: the site did not answer in time, answered an error, sent something
 * too big or not text, or redirected off the listed sites. */
export type UnreadReason = "timeout" | "site" | "too-big" | "not-text" | "redirected"

/** A page the site's reader should have read and could not. */
export interface UnreadPage {
  url: string
  reason: UnreadReason
  /** The HTTP status the reader answered. */
  status: number
}

/** What a draft is sent of the pages an author gave. */
export interface ResolvedPages {
  /** For the assistant's own reader (web_fetch): the pages that could not be read here, and the PDFs the read ones link to. */
  pages: string[]
  /** The pages read here, as text. */
  documents: CasePageDocument[]
  /** The pages the reader should have read and could not, with why: said to the author, since the assistant may not read them either. */
  unread: UnreadPage[]
  /** The titles of the pages read, as their sites give them without the site's own name (see CasePages.titleOf): what the observation
   * is called, a case page's title being the case's own name for it ("VERNOIL-LE-FOURRIER (49) 07.04.2026"). */
  titles: string[]
}

/**
 * The pages of a case, read before a draft where the site's page reader reads them (netlify/edge-functions/read-page.ts).
 *
 * The assistant reads pages itself (web_fetch), but its reader respects robots.txt, and some investigation bodies close their case
 * pages to every robot: the GEIPAN's answer it `url_not_allowed`. Their documents usually stay open (the GEIPAN's PDFs). So a page
 * the reader reads is sent as a document, and the PDFs it links to as pages the assistant reads; a page it does not read (not a
 * listed site, a reader that is not there, as on a page embedding the editor elsewhere) is left to the assistant, as before.
 */
export class CasePages {

  /** Where the site's page reader answers, on the editor's own origin. */
  static readonly RELAY = "/api/read-page"

  /**
   * The page as the reader reads it; `{ reason, status }` when the reader is there and should have read it but could not (a site that
   * did not answer is tried twice); undefined when the reader does not read it at all (a site off its list, no reader on this origin).
   * Either way the page is not read here.
   */
  static async read(url: string, signal?: AbortSignal): Promise<ReadPage | Omit<UnreadPage, "url"> | undefined> {
    let failure: Omit<UnreadPage, "url"> | undefined
    for (let tries = 0; tries < 2 && !signal?.aborted; tries++) {
      try {
        const response = await fetch(`${CasePages.RELAY}?url=${encodeURIComponent(url)}`, { signal })
        if (!(response.headers.get("content-type") ?? "").includes("application/json")) return undefined
        const page = await response.json() as Partial<ReadPage> & { error?: string }
        if (response.ok) {
          return typeof page.text === "string" && page.text.trim() !== "" && Array.isArray(page.documents) ? page as ReadPage : undefined
        }
        const reason = CasePages.reasonOf(response.status, page.error)
        if (!reason) return undefined
        failure = { reason, status: response.status }
        // Only a site that did not answer may answer the second time.
        if (reason !== "timeout" && reason !== "site") return failure
      } catch {
        return undefined
      }
    }
    return failure
  }

  /** Why the reader did not read a page, from what it answered; undefined for a page it does not read at all (off its list). */
  static reasonOf(status: number, error = ""): UnreadReason | undefined {
    switch (status) {
      case 504: return "timeout"
      case 502: return "site"
      case 413: return "too-big"
      case 415: return "not-text"
      case 403: return error.startsWith("redirected") ? "redirected" : undefined
      default: return undefined
    }
  }

  /** The pages, each read where it can be. `read` is the reader (CasePages.read, but for a test). */
  static async resolve(pages: string[], read: (url: string) => Promise<ReadPage | Omit<UnreadPage, "url"> | undefined>): Promise<ResolvedPages> {
    const resolved: ResolvedPages = { pages: [], documents: [], unread: [], titles: [] }
    const add = (url: string) => {
      if (!resolved.pages.includes(url)) resolved.pages.push(url)
    }
    for (const url of pages) {
      const page = await read(url)
      if (!page || "reason" in page) {
        if (page) resolved.unread.push({ url, ...page })
        add(url)
        continue
      }
      resolved.documents.push({ name: url, text: CasePages.text(page) })
      const title = CasePages.titleOf(page.title)
      if (title) resolved.titles.push(title)
      for (const document of page.documents) {
        if (document.kind === "pdf" || document.kind === "text") add(document.url)
      }
    }
    return resolved
  }

  /**
   * A page's title without the name of its site, which sites add after a separator ("VERNOIL-LE-FOURRIER (49) 07.04.2026 | GEIPAN"):
   * the page's own name, as the page writes it. Only a last part after " | " goes: a dash may be the title's own.
   */
  static titleOf(title: string | undefined): string | undefined {
    const parts = (title ?? "").split(/\s+\|\s+/)
    const own = (parts.length > 1 ? parts.slice(0, -1).join(" | ") : parts[0]).replace(/\s+/g, " ").trim()
    return own === "" ? undefined : own
  }

  /** Whether two addresses name the same page: same host (www. or not) and path, whatever their query or fragment. */
  static samePage(a: string, b: string): boolean {
    try {
      const [x, y] = [new URL(a), new URL(b)]
      const host = (url: URL) => url.hostname.toLowerCase().replace(/^www\./, "")
      const path = (url: URL) => url.pathname.replace(/\/+$/, "")
      return host(x) === host(y) && path(x) === path(y)
    } catch {
      return a === b
    }
  }

  /** The page as the assistant is sent it: where it was read, its text, then what it links to, the ones it cannot read included
   * (a photo, a video), so that it knows the case has them. */
  static text(page: ReadPage): string {
    const head = [`Page: ${page.url}`, ...(page.title ? [`Title: ${page.title}`] : [])]
    const linked = page.documents.length > 0
      ? ["", "Documents this page links to:", ...page.documents.map(document => `- ${document.label} (${document.kind}): ${document.url}`)]
      : []
    return [...head, "", page.text, ...linked].join("\n")
  }

  /** A page read, as an attachment of the draft: a text document named after its address. */
  static attachment(document: CasePageDocument): NarrativeAttachment {
    const bytes = new TextEncoder().encode(document.text)
    let binary = ""
    for (let start = 0; start < bytes.length; start += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000))
    }
    return { name: document.name, mediaType: "text/plain", data: btoa(binary) }
  }
}
