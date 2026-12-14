import type { Said, SiteLanguage } from "../SitePage.js"

/** One use case: where it is told, its name, and what it does in a sentence. */
export type UseCaseCard = readonly [href: string, title: string, blurb: string]

/** A group of use cases: what it is about, then a card for each thing to do. */
export interface UseCaseGroup {
  readonly heading: string
  readonly intro: string
  readonly cards: ReadonlyArray<UseCaseCard>
}

/**
 * The use cases of the documentation, as cards: the hub lists them all (DocsPage), and a page about one concept recalls the ones about it
 * (the observation's, DocsFormatPage), with the same words, so that a card never says one thing on one page and another elsewhere.
 */
export class DocsUseCases {

  private static readonly SHARE = "/docs/share/"
  private static readonly LINK = `${DocsUseCases.SHARE}#1-a-link-to-ufoathome-s-player`
  private static readonly EMBED = `${DocsUseCases.SHARE}#2-on-your-own-page`
  private static readonly OPTIONS = `${DocsUseCases.SHARE}#what-each-one-writes`

  // Publishing first, since every file ends there; then creating them, in the order an investigator does (case, interview, sighting,
  // reading); then, for whoever writes code, extending.
  private static readonly GROUPS: Said<ReadonlyArray<UseCaseGroup>> = {
    en: [
      {
        heading: "Publish",
        intro: `A sighting, an interview or a case is a file (JSON) that UFO@home's player or editor reads. The file can be anywhere: on
          your disk, loaded locally, but also on a server from which it can be downloaded, if you want it shared or shown on the web.`,
        cards: [
          [DocsUseCases.LINK, "Share a sighting", "A link to ufoathome.org's player, to send: it opens your file as it is. With an example to try and copy."],
          [DocsUseCases.EMBED, "Show a sighting", "Two lines of HTML to show it on your own page, in the embedded player."],
          [DocsUseCases.OPTIONS, "Share an interview", "A link to its case, opened on the interview the link names."],
          ["/docs/interview/#rr0-interview", "Show an interview", "<code>&lt;rr0-interview&gt;</code> on your page: the transcript, in step with the sighting's player."],
          [DocsUseCases.LINK, "Share a case", "The same link as for a sighting, to the <code>case.json</code>: all its witnesses and its readings."],
          [DocsUseCases.EMBED, "Show a case", "The embedded player reads a <code>case.json</code> too: the whole case on your page."]
        ]
      },
      {
        heading: "Create",
        intro: `The usual work starts from an interview of the witness, often after a questionnaire, draws the reconstruction of the sighting
          from it, then tests hypotheses to explain it against it: readings. Everything is gathered in a case.`,
        cards: [
          ["/docs/case/#in-the-case-editor", "Create a case", "In the editor, around a sighting: add interviews and readings to it, in the order of time."],
          ["/docs/create/interview/", "Create an interview", "In the case editor, or in the files: who took part, how, and the transcript if you have one."],
          ["/docs/create/", "Create a sighting", "In the editor, or by writing the file yourself. Both produce the same thing: one JSON file that is yours."],
          ["/docs/create/interpretation/", "Create a reading", "In the case editor, or in the case file: an alternative explanation of what was seen, as a sighting of its own."]
        ]
      },
      {
        heading: "Extend (advanced)",
        intro: `UFO@home tries to meet many needs (a phenomenon to simulate, an assessment to add, a data source…), but something may be
          missing, or you may want to keep it private. UFO@home is built from modules and providers: as long as you can produce code,
          yourself or with the help of an AI, you can add your own.`,
        cards: [
          ["/docs/modules/", "Extend UFO@home with your own modules",
            "A weather source, a phenomenon drawn in the sky, your imagery, relief or 3D models: how to do it, step by step."],
          ["/docs/install/", "Getting the sources", "Clone UFO@home to debug a behaviour, change something, or take the code and make it your own."]
        ]
      }
    ],
    fr: [
      {
        heading: "Publier",
        intro: `Une observation, une interview ou un dossier sont des fichiers (JSON), que lisent le lecteur et l'éditeur d'UFO@home. Ces fichiers
          peuvent être n'importe où : sur votre disque, chargés localement, mais aussi sur un serveur d'où on peut les télécharger, si vous voulez
          les partager ou les afficher sur le web.`,
        cards: [
          [DocsUseCases.LINK, "Partager une observation", "Un lien vers le lecteur d'ufoathome.org, à envoyer : il ouvre votre fichier tel quel. Avec un exemple à essayer et à copier."],
          [DocsUseCases.EMBED, "Afficher une observation", "Deux lignes de HTML pour la montrer sur votre propre page, dans le lecteur intégré."],
          [DocsUseCases.OPTIONS, "Partager une interview", "Un lien vers son dossier, ouvert sur l'interview que le lien nomme."],
          ["/docs/interview/#rr0-interview", "Afficher une interview", "<code>&lt;rr0-interview&gt;</code> sur votre page : la transcription, synchronisée avec le lecteur de l'observation."],
          [DocsUseCases.LINK, "Partager un dossier", "Le même lien que pour une observation, vers le <code>case.json</code> : tous ses témoins et ses lectures."],
          [DocsUseCases.EMBED, "Afficher un dossier", "Le lecteur intégré lit aussi un <code>case.json</code> : le dossier entier sur votre page."]
        ]
      },
      {
        heading: "Créer",
        intro: `Le travail type part d'une interview du témoin, souvent après un questionnaire, en tire la reconstitution de l'observation, puis
          l'éprouve par des hypothèses d'explication : des lectures. Le tout est regroupé dans un dossier.`,
        cards: [
          ["/docs/case/#in-the-case-editor", "Créer un dossier", "Dans l'éditeur, autour d'une observation : y ajouter des interviews et des lectures, dans l'ordre du temps."],
          ["/docs/create/interview/", "Créer une interview", "Dans l'éditeur de dossier, ou dans les fichiers : qui y a pris part, comment, et la transcription si vous en avez une."],
          ["/docs/create/", "Créer une observation", "Dans l'éditeur, ou en écrivant le fichier vous-même. Les deux produisent la même chose : un fichier JSON qui est le vôtre."],
          ["/docs/create/interpretation/", "Créer une lecture", "Dans l'éditeur de dossier, ou dans le fichier de dossier : une explication alternative de ce qui a été vu, comme une observation à part."]
        ]
      },
      {
        heading: "Augmenter (avancé)",
        intro: `UFO@home s'efforce de répondre à beaucoup de besoins (un phénomène à simuler, une évaluation à ajouter, une source de données…),
          mais il se peut que quelque chose manque, ou que vous souhaitiez le garder privé. UFO@home est conçu comme un ensemble de modules et
          de fournisseurs : pour peu que vous sachiez produire du code, vous-même ou avec l'aide d'une IA, vous pouvez y ajouter le vôtre.`,
        cards: [
          ["/docs/modules/", "Étendre UFO@home avec vos propres modules",
            "Une source météo, un phénomène dessiné dans le ciel, votre imagerie, votre relief ou vos modèles 3D : comment faire, pas à pas."],
          ["/docs/install/", "Installer les sources", "Cloner UFO@home pour déboguer un comportement, changer quelque chose, ou partir de ce code et en faire le vôtre."]
        ]
      }
    ],
    es: [
      {
        heading: "Publicar",
        intro: `Una observación, una entrevista o un caso son archivos (JSON) que leen el reproductor y el editor de UFO@home. Esos archivos pueden
          estar en cualquier parte: en tu disco, cargados localmente, pero también en un servidor desde el que se puedan descargar, si quieres
          compartirlos o mostrarlos en la web.`,
        cards: [
          [DocsUseCases.LINK, "Compartir una observación", "Un enlace al reproductor de ufoathome.org, para enviar: abre tu archivo tal cual. Con un ejemplo para probar y copiar."],
          [DocsUseCases.EMBED, "Mostrar una observación", "Dos líneas de HTML para mostrarla en tu propia página, en el reproductor integrado."],
          [DocsUseCases.OPTIONS, "Compartir una entrevista", "Un enlace a su caso, abierto en la entrevista que el enlace nombra."],
          ["/docs/interview/#rr0-interview", "Mostrar una entrevista", "<code>&lt;rr0-interview&gt;</code> en tu página: la transcripción, sincronizada con el reproductor de la observación."],
          [DocsUseCases.LINK, "Compartir un caso", "El mismo enlace que para una observación, hacia el <code>case.json</code>: todos sus testigos y sus lecturas."],
          [DocsUseCases.EMBED, "Mostrar un caso", "El reproductor integrado también lee un <code>case.json</code>: el caso entero en tu página."]
        ]
      },
      {
        heading: "Crear",
        intro: `El trabajo habitual parte de una entrevista del testigo, a menudo tras un cuestionario, saca de ella la reconstrucción de la
          observación y luego la pone a prueba con hipótesis que la expliquen: lecturas. Todo se reúne en un caso.`,
        cards: [
          ["/docs/case/#in-the-case-editor", "Crear un caso", "En el editor, en torno a una observación: añadirle entrevistas y lecturas, en orden cronológico."],
          ["/docs/create/interview/", "Crear una entrevista", "En el editor de casos, o en los archivos: quién participó, cómo, y la transcripción si la tienes."],
          ["/docs/create/", "Crear una observación", "En el editor, o escribiendo tú mismo el archivo. Ambos producen lo mismo: un archivo JSON que es tuyo."],
          ["/docs/create/interpretation/", "Crear una lectura", "En el editor de casos, o en el archivo del caso: una explicación alternativa de lo que se vio, como una observación aparte."]
        ]
      },
      {
        heading: "Ampliar (avanzado)",
        intro: `UFO@home procura responder a muchas necesidades (un fenómeno que simular, una evaluación que añadir, una fuente de datos…), pero
          puede que falte algo, o que quieras mantenerlo privado. UFO@home está hecho de módulos y proveedores: si sabes producir código, tú
          mismo o con ayuda de una IA, puedes añadir el tuyo.`,
        cards: [
          ["/docs/modules/", "Ampliar UFO@home con tus propios módulos",
            "Una fuente meteorológica, un fenómeno dibujado en el cielo, tus imágenes, tu relieve o tus modelos 3D: cómo hacerlo, paso a paso."],
          ["/docs/install/", "Obtener el código fuente", "Clonar UFO@home para depurar un comportamiento, cambiar algo, o partir de este código y hacerlo tuyo."]
        ]
      }
    ],
    it: [
      {
        heading: "Pubblicare",
        intro: `Un'osservazione, un'intervista o un caso sono file (JSON) che il lettore e l'editor di UFO@home leggono. Questi file possono essere
          ovunque: sul tuo disco, caricati localmente, ma anche su un server da cui si possano scaricare, se vuoi condividerli o mostrarli sul web.`,
        cards: [
          [DocsUseCases.LINK, "Condividere un'osservazione", "Un link al lettore di ufoathome.org, da inviare: apre il tuo file così com'è. Con un esempio da provare e copiare."],
          [DocsUseCases.EMBED, "Mostrare un'osservazione", "Due righe di HTML per mostrarla sulla tua pagina, nel lettore integrato."],
          [DocsUseCases.OPTIONS, "Condividere un'intervista", "Un link al suo caso, aperto sull'intervista che il link nomina."],
          ["/docs/interview/#rr0-interview", "Mostrare un'intervista", "<code>&lt;rr0-interview&gt;</code> sulla tua pagina: la trascrizione, sincronizzata con il lettore dell'osservazione."],
          [DocsUseCases.LINK, "Condividere un caso", "Lo stesso link di un'osservazione, verso il <code>case.json</code>: tutti i suoi testimoni e le sue letture."],
          [DocsUseCases.EMBED, "Mostrare un caso", "Il lettore integrato legge anche un <code>case.json</code>: il caso intero sulla tua pagina."]
        ]
      },
      {
        heading: "Creare",
        intro: `Il lavoro tipico parte da un'intervista del testimone, spesso dopo un questionario, ne ricava la ricostruzione dell'osservazione,
          poi la mette alla prova con ipotesi che la spieghino: letture. Il tutto è riunito in un caso.`,
        cards: [
          ["/docs/case/#in-the-case-editor", "Creare un caso", "Nell'editor, attorno a un'osservazione: aggiungervi interviste e letture, in ordine di tempo."],
          ["/docs/create/interview/", "Creare un'intervista", "Nell'editor di casi, o nei file: chi ha preso parte, come, e la trascrizione se c'è."],
          ["/docs/create/", "Creare un'osservazione", "Nell'editor, o scrivendo tu stesso il file. Entrambi producono la stessa cosa: un file JSON che è tuo."],
          ["/docs/create/interpretation/", "Creare una lettura", "Nell'editor di casi, o nel file del caso: una spiegazione alternativa di ciò che è stato visto, come osservazione a parte."]
        ]
      },
      {
        heading: "Estendere (avanzato)",
        intro: `UFO@home cerca di rispondere a molte esigenze (un fenomeno da simulare, una valutazione da aggiungere, una fonte di dati…), ma
          può mancare qualcosa, o puoi volerlo tenere privato. UFO@home è costruito da moduli e fornitori: se sai produrre codice, da solo o
          con l'aiuto di un'IA, puoi aggiungere il tuo.`,
        cards: [
          ["/docs/modules/", "Estendere UFO@home con i tuoi moduli",
            "Una fonte meteo, un fenomeno disegnato nel cielo, le tue immagini, il tuo rilievo o i tuoi modelli 3D: come fare, passo dopo passo."],
          ["/docs/install/", "Ottenere i sorgenti", "Clonare UFO@home per fare il debug di un comportamento, cambiare qualcosa, o partire da questo codice e farlo tuo."]
        ]
      }
    ]
  }

  /** Publish, Create, Extend: every use case, in the reader's language. */
  groups(language: SiteLanguage): ReadonlyArray<UseCaseGroup> {
    return DocsUseCases.GROUPS[language]
  }

  /** The cards about an observation: creating one and a reading of it, then sharing and showing one. */
  observationCards(language: SiteLanguage): ReadonlyArray<UseCaseCard> {
    const [publish, create] = this.groups(language)
    return [create.cards[2], create.cards[3], publish.cards[0], publish.cards[1]]
  }

  /** Cards as links, each a title and its sentence. */
  grid(cards: ReadonlyArray<UseCaseCard>): string {
    return cards.map(([href, title, blurb]) => `      <a class="use" href="${href}">
        <h3>${title}</h3>
        <p>${blurb}</p>
      </a>`).join("\n")
  }
}
