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
    const useCases = new DocsUseCases()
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
