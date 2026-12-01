import type { Said, SiteLanguage } from "./SitePage.js"

/**
 * Names the file each JSON excerpt of a page is taken from, on a bar joined to the top of the excerpt, with the editor's (?) beside it
 * that says what can be done with it.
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

  private static readonly HINT: Said<{ text: string }> = {
    en: {
      text: "A read-only excerpt, which knows the format: put the caret inside an object and press Ctrl+Space (⌥+I on a Mac) to list every key that could go there, with what the model says of each. The same completion is offered in UFO@home's editor, in the tab that shows the file as text, where it can also be changed."
    },
    fr: {
      text: "Un extrait en lecture seule, qui connaît le format : placez le curseur dans un objet et faites Ctrl+Espace (⌥+I sur Mac) pour lister toutes les clés qui pourraient y figurer, avec ce que le modèle dit de chacune. La même complétion est proposée dans l'éditeur d'UFO@home, dans l'onglet qui montre le fichier en texte, où l'on peut aussi le modifier."
    },
    es: {
      text: "Un extracto de solo lectura, que conoce el formato: pon el cursor dentro de un objeto y pulsa Ctrl+Espacio (⌥+I en Mac) para listar todas las claves que podrían ir ahí, con lo que el modelo dice de cada una. La misma completación se ofrece en el editor de UFO@home, en la pestaña que muestra el archivo como texto, donde también puede modificarse."
    },
    it: {
      text: "Un estratto in sola lettura, che conosce il formato: metti il cursore dentro un oggetto e premi Ctrl+Spazio (⌥+I su Mac) per elencare tutte le chiavi che potrebbero andarci, con ciò che il modello dice di ciascuna. Lo stesso completamento è offerto nell'editor di UFO@home, nella scheda che mostra il file come testo, dove lo si può anche modificare."
    }
  }

  /** `html` with the name of its file and a (?) before each of its JSON excerpts. */
  insert(html: string, language: SiteLanguage): string {
    const hint = ExcerptHeads.HINT[language]
    // The (?) itself is the editor's (rr0-hint), added by the page's script with the excerpts' code view (see DocsSection.excerptsScript):
    // without the script there is no code view either, and the name alone still says what the listing is.
    return html.replace(ExcerptHeads.EXCERPT, (tag, attributes: string) =>
      `<div class="excerpt-head" data-hint="${hint.text}"><code>${this.fileOf(attributes)}</code></div>${tag}`)
  }

  /**
   * The file an excerpt is from, by the format it is checked against: `data-schema` when it names one, and a recording otherwise.
   */
  private fileOf(attributes: string): string {
    const schema = /\bdata-schema="([^"]*)"/.exec(attributes)?.[1]
    if (schema === "module") {
      return "ufoathome-module.json"
    }
    if (schema) {
      return `${schema}.json`
    }
    return "sighting.json"
  }
}
