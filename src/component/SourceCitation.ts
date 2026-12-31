import type { RecordingSource } from "../engine/model/RecordingSource.js"
import type { SaidTexts } from "../engine/model/SaidText.js"

/** A source as RR0 cites one: its title, a link when it has a web address, then its authors, publisher and date. */
export class SourceCitation {

  /** The citation of `source`, in the language `said` reads. */
  static nodes(source: RecordingSource, said: SaidTexts): Node[] {
    const name = said.read(source.title) ?? source.url ?? ""
    const details = [
      source.authors?.join(", "), source.publication?.publisher, source.publication?.time, source.index
    ].filter(Boolean)
    const nodes: Node[] = [SourceCitation.title(name, source.url)]
    if (details.length > 0) nodes.push(document.createTextNode(`, ${details.join(", ")}`))
    return nodes
  }

  /** Only an http(s) address is made a link: the file is somebody else's, and a javascript: URL in it must not become a click. */
  private static title(name: string, url?: string): Node {
    if (!url || !/^https?:\/\//i.test(url)) return document.createTextNode(name)
    const link = document.createElement("a")
    link.href = url
    link.target = "_blank"
    link.rel = "noopener noreferrer"
    link.textContent = name
    return link
  }
}
