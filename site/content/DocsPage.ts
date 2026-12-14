import type { PageMeta, Said, SiteLanguage, SitePage } from "../SitePage.js"
import { DocsMap } from "./DocsMap.js"
import { DocsUseCases } from "./DocsUseCases.js"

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
      en: "What a UFO case is, its sightings and interviews, how to create a recording, share a reconstruction by link "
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
    const useCases = new DocsUseCases()
    // What UFO@home is for and whom first, then (after the map) the investigator's work in the order it is done. A witness recording their
    // own sighting comes last: it can be done, but few witnesses will without training.
    const intro: ReadonlyArray<string> = ({
      en: [
        `UFO@home is first of all a tool for testing by simulation. It is against "reality", meaning the most faithful simulation possible of
         the context and of the laws of physics, that a reported <a data-concept="observation" href="/docs/format/">sighting</a> can be put in context and understood, and so can any hypothesis
         put forward to explain it. It is meant first for the investigator working on a <a data-concept="case" href="/docs/case/">case</a>:`,
        `The investigator starts from what the <a data-concept="witness" href="/docs/witness/">witness</a> said: one or more <a data-concept="interview" href="/docs/interview/">interviews</a> (audio, video, text…), often prepared by a questionnaire and gathered without showing them anything. What they draw themselves is part of it: their sketch becomes a shape. From them they reconstruct the sighting, synchronizing what the witness said with the features of the rendering. Then they
         propose <a data-concept="reading" href="/docs/format/readings/">readings</a>, hypotheses that might explain it. Testimony and readings are treated as equals: each is a simulation, replayed
         under the same conditions. The reconstruction is not shown to the witness while their account is being gathered: a picture can blend into their memory
         (see the <a href="/faq/#why-build-this-at-all">FAQ</a>). If it is shown to them afterwards, what they say of it is a new interview, kept apart. For the same reason, a
         witness recording their own sighting in the editor, alone or with the help of an AI, exposes their memory to what the tool shows them (the sky, the place, the rendering): better
         to write down their account first. The tool also takes a learning that few witnesses will have without training.`
      ],
      fr: [
        `UFO@home est avant tout un outil de test par simulation. C'est à l'épreuve du « réel », au sens de la simulation la plus fidèle possible
         du contexte et des lois physiques, qu'une <a data-concept="observation" href="/docs/format/">observation</a> rapportée peut être contextualisée et comprise, mais aussi toute hypothèse
         avancée pour l'expliquer. Il s'adresse d'abord à l'enquêteur qui travaille sur un <a data-concept="case" href="/docs/case/">dossier</a> :`,
        `L'enquêteur part de ce que le <a data-concept="witness" href="/docs/witness/">témoin</a> a dit : une ou plusieurs <a data-concept="interview" href="/docs/interview/">interviews</a> (audio, vidéo, texte…), souvent préparées par un questionnaire et recueillies sans rien lui montrer. Ce qu'il dessine lui-même en fait partie : son croquis devient une forme. Il en tire la reconstitution de l'observation, en synchronisant les déclarations du témoin avec les caractéristiques du rendu.
         Puis il propose des <a data-concept="reading" href="/docs/format/readings/">lectures</a>, des hypothèses qui pourraient l'expliquer. Témoignage et lectures sont logés à la même enseigne :
         chacun est une simulation, rejouée dans les mêmes conditions. La reconstitution n'est pas montrée au témoin pendant qu'on recueille son récit : une image peut s'intégrer à son souvenir
         (voir la <a href="/faq/#why-build-this-at-all">FAQ</a>). Si on la lui montre ensuite, ce qu'il en dit est une nouvelle interview, gardée à part. Pour la même raison, un
         témoin qui enregistre lui-même son observation dans l'éditeur, seul ou avec l'aide d'une IA, expose son souvenir à ce que l'outil lui montre (le ciel, le lieu, le rendu) :
         mieux vaut qu'il écrive d'abord son récit. L'outil demande d'ailleurs une prise en main que peu de témoins auront sans formation.`
      ],
      es: [
        `UFO@home es ante todo una herramienta de prueba por simulación. Es frente a la «realidad», en el sentido de la simulación más fiel posible
         del contexto y de las leyes físicas, como una <a data-concept="observation" href="/docs/format/">observación</a> relatada puede contextualizarse y comprenderse, y también cualquier hipótesis
         propuesta para explicarla. Se dirige ante todo al investigador que trabaja en un <a data-concept="case" href="/docs/case/">caso</a>:`,
        `El investigador parte de lo que dijo el <a data-concept="witness" href="/docs/witness/">testigo</a>: una o varias <a data-concept="interview" href="/docs/interview/">entrevistas</a> (audio, vídeo, texto…), a menudo preparadas con un cuestionario y recogidas sin mostrarle nada. Lo que dibuja él mismo forma parte de ellas: su croquis se convierte en una forma. De ellas saca la reconstrucción de la observación, sincronizando las declaraciones del testigo con las características de la
         representación. Luego propone <a data-concept="reading" href="/docs/format/readings/">lecturas</a>, hipótesis que podrían explicarla. Testimonio y lecturas se tratan por igual: cada uno es una
         simulación, reproducida en las mismas condiciones. La reconstrucción no se muestra al testigo mientras se recoge su relato: una imagen puede integrarse en su recuerdo
         (véase las <a href="/faq/#why-build-this-at-all">preguntas frecuentes</a>). Si se le muestra después, lo que diga de ella es una nueva entrevista, guardada aparte. Por la
         misma razón, un testigo que graba él mismo su observación en el editor, solo o con ayuda de una IA, expone su recuerdo a lo que la herramienta le muestra (el cielo, el lugar, la representación):
         mejor que escriba antes su relato. La herramienta exige además un aprendizaje que pocos testigos tendrán sin formación.`
      ],
      it: [
        `UFO@home è prima di tutto uno strumento di verifica tramite simulazione. È alla prova della «realtà», nel senso della simulazione più fedele
         possibile del contesto e delle leggi fisiche, che un'<a data-concept="observation" href="/docs/format/">osservazione</a> riferita può essere contestualizzata e compresa, così come ogni ipotesi
         avanzata per spiegarla. Si rivolge anzitutto all'investigatore che lavora su un <a data-concept="case" href="/docs/case/">caso</a>:`,
        `L'investigatore parte da ciò che ha detto il <a data-concept="witness" href="/docs/witness/">testimone</a>: una o più <a data-concept="interview" href="/docs/interview/">interviste</a> (audio, video, testo…), spesso preparate da un questionario e raccolte senza mostrargli nulla. Ciò che disegna lui stesso ne fa parte: il suo schizzo diventa una forma. Ne ricava la ricostruzione dell'osservazione, sincronizzando le dichiarazioni del testimone con le caratteristiche della resa.
         Poi propone <a data-concept="reading" href="/docs/format/readings/">letture</a>, ipotesi che potrebbero spiegarla. Testimonianza e letture sono trattate alla pari: ciascuna è una simulazione,
         riprodotta nelle stesse condizioni. La ricostruzione non viene mostrata al testimone mentre si raccoglie il suo racconto: un'immagine può integrarsi nel suo
         ricordo (vedi le <a href="/faq/#why-build-this-at-all">FAQ</a>). Se gli viene mostrata dopo, ciò che ne dice è una nuova intervista, tenuta a parte. Per la stessa
         ragione, un testimone che registra da sé la propria osservazione nell'editor, da solo o con l'aiuto di un'IA, espone il suo ricordo a ciò che lo strumento gli mostra (il cielo, il luogo, la resa): meglio che scriva prima il suo racconto. Lo strumento richiede inoltre una pratica che pochi testimoni avranno senza formazione.`
      ]
    } satisfies Said<ReadonlyArray<string>>)[language]
    // What a case is comes first, the three pages that say it; then what to do; then what a builder needs.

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
${useCases.groups(language).map(group => `    <h3>${group.heading}</h3>
    <p class="prose-wide">${group.intro}</p>
    <div class="uses">
${useCases.grid(group.cards)}
    </div>`).join("\n")}

  </div>
</section>
`
  }
}
