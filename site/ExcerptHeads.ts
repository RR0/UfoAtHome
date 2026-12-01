import type { Said, SiteLanguage } from "./SitePage.js"

/**
 * Names the file each JSON excerpt of a page is taken from, with a (?) that says what can be done with it.
 *
 * It used to be said once, above the first excerpt of a page ("Every excerpt below is read-only…"), where a reader who came to an excerpt
 * through a link or a search never saw it. Said at each excerpt, it is where it is needed, and the excerpt says what file it is from: a
 * recording, a case, an interview or a module's manifest, which the reader would otherwise have to tell from its keys.
 *
 * Done on the built page rather than by each page, so that no excerpt can be left without one.
 */
export class ExcerptHeads {

  /** An excerpt's opening tag: a JSON listing, which the page's script turns into a code view (see DocsSection.excerptsScript). */
  private static readonly EXCERPT = /<pre\b(?=[^>]*\bdata-(?:json|schema)=)([^>]*)>/g

  private static readonly HINT: Said<{ label: string, text: string }> = {
    en: {
      label: "About this excerpt",
      text: "A read-only excerpt, which knows the format: put the caret inside an object and press <kbd>Ctrl</kbd>+<kbd>Space</kbd> (<kbd>⌥</kbd>+<kbd>I</kbd> on a Mac) to list every key that could go there, with what the model says of each."
    },
    fr: {
      label: "À propos de cet extrait",
      text: "Un extrait en lecture seule, qui connaît le format : placez le curseur dans un objet et faites <kbd>Ctrl</kbd>+<kbd>Espace</kbd> (<kbd>⌥</kbd>+<kbd>I</kbd> sur Mac) pour lister toutes les clés qui pourraient y figurer, avec ce que le modèle dit de chacune."
    },
    es: {
      label: "Sobre este extracto",
      text: "Un extracto de solo lectura, que conoce el formato: pon el cursor dentro de un objeto y pulsa <kbd>Ctrl</kbd>+<kbd>Espacio</kbd> (<kbd>⌥</kbd>+<kbd>I</kbd> en Mac) para listar todas las claves que podrían ir ahí, con lo que el modelo dice de cada una."
    },
    it: {
      label: "Su questo estratto",
      text: "Un estratto in sola lettura, che conosce il formato: metti il cursore dentro un oggetto e premi <kbd>Ctrl</kbd>+<kbd>Spazio</kbd> (<kbd>⌥</kbd>+<kbd>I</kbd> su Mac) per elencare tutte le chiavi che potrebbero andarci, con ciò che il modello dice di ciascuna."
    }
  }

  /** `html` with the name of its file and a (?) before each of its JSON excerpts. */
  insert(html: string, language: SiteLanguage): string {
    const hint = ExcerptHeads.HINT[language]
    return html.replace(ExcerptHeads.EXCERPT, (tag, attributes: string) => `<div class="excerpt-head"><code>${this.fileOf(attributes)}</code>
      <details class="excerpt-hint"><summary aria-label="${hint.label}">(?)</summary><p>${hint.text}</p></details></div>
    ${tag}`)
  }

  /**
   * The file an excerpt is from, by the format it is checked against: `data-schema` when it names one, a case for an excerpt that is not
   * a recording (`data-json="none"`, the cases that list readings), and a recording otherwise.
   */
  private fileOf(attributes: string): string {
    const schema = /\bdata-schema="([^"]*)"/.exec(attributes)?.[1]
    if (schema === "module") {
      return "ufoathome-module.json"
    }
    if (schema) {
      return `${schema}.json`
    }
    return /\bdata-json="none"/.test(attributes) ? "case.json" : "sighting.json"
  }
}
