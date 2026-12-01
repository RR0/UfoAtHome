import type { PageMeta, Said, SiteLanguage, SitePage } from "../SitePage.js"
import { DocsMap } from "./DocsMap.js"

/**
 * The documentation hub.
 *
 * It used to be one page, and the trouble with that was not its length but that length was the
 * only way through it: somebody who had a recording and wanted a link to send had to scroll past
 * the component bundles and the whole recording format to find two sentences. The pages below
 * are split by the QUESTION being asked, not by subject — which is why sharing a link and putting
 * it on a page are separate although both are two lines long. They are asked by different people.
 *
 * The format is the exception, a page about a THING: every other one talks about the same file, and
 * needs somewhere to send the reader for what is in it (see DocsFormatPage).
 */
export class DocsPage implements SitePage {

  readonly meta: PageMeta = {
    slug: "docs",
    navLabel: { en: "Documentation", fr: "Documentation", es: "Documentación", it: "Documentazione" },
    // The tab reads "Documentation — UFO@home" already (see Layout); the heading names it in full.
    title: { en: "Documentation", fr: "Documentation", es: "Documentación", it: "Documentazione" },
    description: {
      en: "What a UFO case is, its observations and interviews, how to create a recording, share a reconstruction by link "
        + "or on your own page, drive the components, and see where every piece of data comes from.",
      fr: "Ce qu'est un dossier ufologique, ses observations et ses interviews, comment créer un enregistrement, partager une reconstitution "
        + "par lien ou sur votre page, piloter les composants, et voir d'où vient chaque donnée.",
      es: "Qué es un caso ovni, sus observaciones y entrevistas, cómo crear una grabación, compartir una reconstrucción mediante un enlace "
        + "o en tu propia página, manejar los componentes y ver de dónde procede cada dato.",
      it: "Che cos'è un caso ufologico, le sue osservazioni e interviste, come creare una registrazione, condividere una ricostruzione con un link "
        + "o sulla propria pagina, pilotare i componenti e vedere da dove viene ogni dato."
    }
  }

  render(language: SiteLanguage): string {
    type Card = readonly [string, string, string]
    /** A group of use cases: what it is about, then a card for each thing to do. */
    interface UseCases { readonly heading: string, readonly intro: string, readonly cards: ReadonlyArray<Card> }
    const share = "/docs/share/"
    const link = `${share}#1-a-link-to-ufoathome-s-player`
    const embed = `${share}#2-on-your-own-page`
    const options = `${share}#what-each-one-writes`
    // Publishing first, since every file ends there; then creating them; then, for whoever writes code, extending.
    const useCases: ReadonlyArray<UseCases> = ({
      en: [
        {
          heading: "Publish",
          intro: `An observation, an interview or a case is a file (JSON) that UFO@home's player or editor reads. The file can be anywhere: on
            your disk, loaded locally, but also on a server from which it can be downloaded, if you want it shared or shown on the web.`,
          cards: [
            [link, "Share an observation", "A link to ufoathome.org's player, to send: it opens your file as it is. With an example to try and copy."],
            [embed, "Show an observation", "Two lines of HTML to show it on your own page, in the embedded player."],
            [options, "Share an interview", "A link to its case, opened on the interview the link names."],
            ["/docs/interview/#rr0-interview", "Show an interview", "<code>&lt;rr0-interview&gt;</code> on your page: the transcript, in step with the observation's player."],
            [link, "Share a case", "The same link as for an observation, to the <code>case.json</code>: all its witnesses and its readings."],
            [embed, "Show a case", "The embedded player reads a <code>case.json</code> too: the whole case on your page."]
          ]
        },
        {
          heading: "Create",
          intro: `Creating an observation is sometimes enough. Often, though, it needs an interview of the witness alongside, and above all
            hypotheses to explain it: readings. Everything is then gathered in a case.`,
          cards: [
            ["/docs/create/", "Create an observation", "In the editor, or by writing the file yourself. Both produce the same thing: one JSON file that is yours."],
            ["/docs/case/#in-the-case-editor", "Create a case", "In the editor, around an observation: add interviews and readings to it, in the order of time."],
            ["/docs/create/interview/", "Create an interview", "In the case editor, or in the files: who took part, how, and the transcript if you have one."],
            ["/docs/create/interpretation/", "Create a reading", "In the case editor, or in the case file: an alternative explanation of what was seen, as an observation of its own."]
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
            [link, "Partager une observation", "Un lien vers le lecteur d'ufoathome.org, à envoyer : il ouvre votre fichier tel quel. Avec un exemple à essayer et à copier."],
            [embed, "Afficher une observation", "Deux lignes de HTML pour la montrer sur votre propre page, dans le lecteur intégré."],
            [options, "Partager une interview", "Un lien vers son dossier, ouvert sur l'interview que le lien nomme."],
            ["/docs/interview/#rr0-interview", "Afficher une interview", "<code>&lt;rr0-interview&gt;</code> sur votre page : la transcription, synchronisée avec le lecteur de l'observation."],
            [link, "Partager un dossier", "Le même lien que pour une observation, vers le <code>case.json</code> : tous ses témoins et ses lectures."],
            [embed, "Afficher un dossier", "Le lecteur intégré lit aussi un <code>case.json</code> : le dossier entier sur votre page."]
          ]
        },
        {
          heading: "Créer",
          intro: `Créer une observation suffit parfois. Mais souvent, on a besoin d'y adjoindre une interview du témoin, et surtout des hypothèses
            d'explication : des lectures. On regroupe alors le tout dans un dossier.`,
          cards: [
            ["/docs/create/", "Créer une observation", "Dans l'éditeur, ou en écrivant le fichier vous-même. Les deux produisent la même chose : un fichier JSON qui est le vôtre."],
            ["/docs/case/#in-the-case-editor", "Créer un dossier", "Dans l'éditeur, autour d'une observation : y ajouter des interviews et des lectures, dans l'ordre du temps."],
            ["/docs/create/interview/", "Créer une interview", "Dans l'éditeur de dossier, ou dans les fichiers : qui y a pris part, comment, et la transcription si vous en avez une."],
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
            [link, "Compartir una observación", "Un enlace al reproductor de ufoathome.org, para enviar: abre tu archivo tal cual. Con un ejemplo para probar y copiar."],
            [embed, "Mostrar una observación", "Dos líneas de HTML para mostrarla en tu propia página, en el reproductor integrado."],
            [options, "Compartir una entrevista", "Un enlace a su caso, abierto en la entrevista que el enlace nombra."],
            ["/docs/interview/#rr0-interview", "Mostrar una entrevista", "<code>&lt;rr0-interview&gt;</code> en tu página: la transcripción, sincronizada con el reproductor de la observación."],
            [link, "Compartir un caso", "El mismo enlace que para una observación, hacia el <code>case.json</code>: todos sus testigos y sus lecturas."],
            [embed, "Mostrar un caso", "El reproductor integrado también lee un <code>case.json</code>: el caso entero en tu página."]
          ]
        },
        {
          heading: "Crear",
          intro: `Crear una observación puede bastar. Pero a menudo hace falta añadirle una entrevista del testigo y, sobre todo, hipótesis que la
            expliquen: lecturas. Todo se reúne entonces en un caso.`,
          cards: [
            ["/docs/create/", "Crear una observación", "En el editor, o escribiendo tú mismo el archivo. Ambos producen lo mismo: un archivo JSON que es tuyo."],
            ["/docs/case/#in-the-case-editor", "Crear un caso", "En el editor, en torno a una observación: añadirle entrevistas y lecturas, en orden cronológico."],
            ["/docs/create/interview/", "Crear una entrevista", "En el editor de casos, o en los archivos: quién participó, cómo, y la transcripción si la tienes."],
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
            [link, "Condividere un'osservazione", "Un link al lettore di ufoathome.org, da inviare: apre il tuo file così com'è. Con un esempio da provare e copiare."],
            [embed, "Mostrare un'osservazione", "Due righe di HTML per mostrarla sulla tua pagina, nel lettore integrato."],
            [options, "Condividere un'intervista", "Un link al suo caso, aperto sull'intervista che il link nomina."],
            ["/docs/interview/#rr0-interview", "Mostrare un'intervista", "<code>&lt;rr0-interview&gt;</code> sulla tua pagina: la trascrizione, sincronizzata con il lettore dell'osservazione."],
            [link, "Condividere un caso", "Lo stesso link di un'osservazione, verso il <code>case.json</code>: tutti i suoi testimoni e le sue letture."],
            [embed, "Mostrare un caso", "Il lettore integrato legge anche un <code>case.json</code>: il caso intero sulla tua pagina."]
          ]
        },
        {
          heading: "Creare",
          intro: `Creare un'osservazione può bastare. Spesso però serve affiancarle un'intervista del testimone e, soprattutto, ipotesi che la
            spieghino: letture. Si riunisce allora il tutto in un caso.`,
          cards: [
            ["/docs/create/", "Creare un'osservazione", "Nell'editor, o scrivendo tu stesso il file. Entrambi producono la stessa cosa: un file JSON che è tuo."],
            ["/docs/case/#in-the-case-editor", "Creare un caso", "Nell'editor, attorno a un'osservazione: aggiungervi interviste e letture, in ordine di tempo."],
            ["/docs/create/interview/", "Creare un'intervista", "Nell'editor di casi, o nei file: chi ha preso parte, come, e la trascrizione se c'è."],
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
    } satisfies Said<ReadonlyArray<UseCases>>)[language]
    // What UFO@home is for, then (after the map) how an interview feeds an observation's simulation.
    const intro: ReadonlyArray<string> = ({
      en: [
        `UFO@home is first of all a tool for testing by simulation. It is against "reality", meaning the most faithful simulation possible of
         the context and of the laws of physics, that a reported <a data-concept="observation" href="/docs/format/">observation</a> can be put in context and understood, and so can any hypothesis
         put forward to explain it. The testimony and the <a data-concept="reading" href="/docs/format/readings/">readings</a> of a same <a data-concept="case" href="/docs/case/">case</a> are treated as equals: each is a simulation, replayed under the same conditions.`,
        `For a <a data-concept="witness" href="/docs/witness/">witness</a>'s observation, one or more <a data-concept="interview" href="/docs/interview/">interviews</a> (audio, video, text…) can help to produce the simulation and then to refine it,
         by synchronizing what the witness said with the features of the rendering.`
      ],
      fr: [
        `UFO@home est avant tout un outil de test par simulation. C'est à l'épreuve du « réel », au sens de la simulation la plus fidèle possible
         du contexte et des lois physiques, qu'une <a data-concept="observation" href="/docs/format/">observation</a> rapportée peut être contextualisée et comprise, mais aussi toute hypothèse
         avancée pour l'expliquer. Le témoignage et les <a data-concept="reading" href="/docs/format/readings/">lectures</a> d'un même <a data-concept="case" href="/docs/case/">dossier</a> sont logés à la même enseigne : chacun est une simulation, rejouée dans les mêmes conditions.`,
        `Pour l'observation d'un <a data-concept="witness" href="/docs/witness/">témoin</a>, une ou plusieurs <a data-concept="interview" href="/docs/interview/">interviews</a> (audio, vidéo, texte…) peuvent aider à produire la simulation, puis à l'affiner,
         en synchronisant les déclarations du témoin avec les caractéristiques du rendu.`
      ],
      es: [
        `UFO@home es ante todo una herramienta de prueba por simulación. Es frente a la «realidad», en el sentido de la simulación más fiel posible
         del contexto y de las leyes físicas, como una <a data-concept="observation" href="/docs/format/">observación</a> relatada puede contextualizarse y comprenderse, y también cualquier hipótesis
         propuesta para explicarla. El testimonio y las <a data-concept="reading" href="/docs/format/readings/">lecturas</a> de un mismo <a data-concept="case" href="/docs/case/">caso</a> se tratan por igual: cada uno es una simulación, reproducida en las mismas condiciones.`,
        `Para la observación de un <a data-concept="witness" href="/docs/witness/">testigo</a>, una o varias <a data-concept="interview" href="/docs/interview/">entrevistas</a> (audio, vídeo, texto…) pueden ayudar a producir la simulación y luego a afinarla,
         sincronizando las declaraciones del testigo con las características de la representación.`
      ],
      it: [
        `UFO@home è prima di tutto uno strumento di verifica tramite simulazione. È alla prova della «realtà», nel senso della simulazione più fedele
         possibile del contesto e delle leggi fisiche, che un'<a data-concept="observation" href="/docs/format/">osservazione</a> riferita può essere contestualizzata e compresa, così come ogni ipotesi
         avanzata per spiegarla. La testimonianza e le <a data-concept="reading" href="/docs/format/readings/">letture</a> di uno stesso <a data-concept="case" href="/docs/case/">caso</a> sono trattate alla pari: ciascuna è una simulazione, riprodotta nelle stesse condizioni.`,
        `Per l'osservazione di un <a data-concept="witness" href="/docs/witness/">testimone</a>, una o più <a data-concept="interview" href="/docs/interview/">interviste</a> (audio, video, testo…) possono aiutare a produrre la simulazione e poi ad affinarla,
         sincronizzando le dichiarazioni del testimone con le caratteristiche della resa.`
      ]
    } satisfies Said<ReadonlyArray<string>>)[language]
    // What a case is comes first, the three pages that say it; then what to do; then what a builder needs.
    const grid = (cards: ReadonlyArray<Card>) => cards.map(([href, title, blurb]) => `      <a class="use" href="${href}">
        <h3>${title}</h3>
        <p>${blurb}</p>
      </a>`).join("\n")

    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">${({ en: "Documentation", fr: "Documentation", es: "Documentación", it: "Documentazione" })[language]}</p>
    <h1>${({
      en: "How to use UFO@home?",
      fr: "Comment utiliser UFO@home ?",
      es: "¿Cómo usar UFO@home?",
      it: "Come usare UFO@home?"
    })[language]}</h1>
    <p class="lede">${({
      en: "Understand the concepts UFO@home uses, and how to use them to create and publish.",
      fr: "Comprendre les concepts utilisés dans UFO@home, et comment les utiliser pour créer et publier.",
      es: "Comprender los conceptos que usa UFO@home, y cómo usarlos para crear y publicar.",
      it: "Capire i concetti usati in UFO@home, e come usarli per creare e pubblicare."
    })[language]}</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <h2>${({ en: "Concepts", fr: "Concepts", es: "Conceptos", it: "Concetti" })[language]}</h2>
    <p class="prose-wide">${intro[0]}</p>
    ${new DocsMap().render(language)}
    <p class="prose-wide">${intro[1]}</p>
    <h2>${({ en: "Use cases", fr: "Cas d'utilisation", es: "Casos de uso", it: "Casi d'uso" })[language]}</h2>
${useCases.map(group => `    <h3>${group.heading}</h3>
    <p class="prose-wide">${group.intro}</p>
    <div class="uses">
${grid(group.cards)}
    </div>`).join("\n")}

  </div>
</section>
`
  }
}
