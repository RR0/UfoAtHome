import { DemoCards } from "./DemoCards.js"
import { DemoCatalogue } from "./DemoCatalogue.js"
import { DemoSearch } from "./DemoSearch.js"
import type { PageMeta, SiteLanguage, SitePage } from "../SitePage.js"

/** Show the catalogue sections until a search reveals individual demos. */
export class DemosPage implements SitePage {

  readonly meta: PageMeta = {
    modules: ["/lib/rr0-scene.mjs"],
    modulesOnDemand: true,
    slug: "demos",
    navLabel: { en: "Demos", fr: "Démos", es: "Demos", it: "Demo" },
    title: { en: "Demonstrations", fr: "Démonstrations", es: "Demostraciones", it: "Dimostrazioni" },
    description: {
      en: "Real sightings reconstructed, and skies set up for one sight at a time: haloes, rainbows, "
        + "the Milky Way, a comet, a new star, a meteor shower, a Starlink train, a storm, snow, hail, an airliner on a long exposure.",
      fr: "Des observations réelles reconstituées, et des ciels réglés pour un phénomène à la fois : "
        + "halos, arcs-en-ciel, Voie lactée, comète, étoile nouvelle, pluie de météores, train de Starlink, orage, neige, grêle, avion en pose longue.",
      es: "Avistamientos reales reconstruidos, y cielos preparados para un fenómeno cada vez: halos, arcoíris, "
        + "la Vía Láctea, un cometa, una estrella nueva, una lluvia de meteoros, un tren de Starlink, una tormenta, nieve, granizo, un avión de línea en exposición larga.",
      it: "Avvistamenti reali ricostruiti, e cieli preparati per un fenomeno alla volta: aloni, arcobaleni, "
        + "la Via Lattea, una cometa, una stella nuova, uno sciame meteorico, un treno di Starlink, un temporale, neve, grandine, un aereo di linea in posa lunga."
    }
  }

  private readonly catalogue = new DemoCatalogue()

  constructor(private readonly cards = new DemoCards()) {}

  /** The redirect of old links, and the search over every demo (see DemoSearch). */
  script(language: SiteLanguage): string {
    const where: Record<string, string> = {}
    for (const group of this.catalogue.groups) {
      for (const demo of group.demos) where[demo.id] = `/demos/${group.section}/#${demo.id}`
    }
    return `// Links given out before the catalogue was split: /demos/#cussac now lives on a sub-page.
const where = ${JSON.stringify(where)}
const moved = where[decodeURIComponent(location.hash.slice(1))]
if (moved) location.replace(moved)

${DemoCards.script()}
${DemoSearch.script(language)}`
  }

  render(language: SiteLanguage): string {
    const cards = this.catalogue.sections.map(section => {
      return `      <a class="use" href="/demos/${section.id}/">
        <h3>${section.title[language]}</h3>
        <p>${section.blurb[language]}</p>
      </a>`
    }).join("\n")
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow">${({ en: "Examples", fr: "Exemples", es: "Ejemplos", it: "Esempi" })[language]}</p>
    <h1>${this.meta.title[language]}</h1>
    <p class="lede">${({
      en: "Each of these simulations aims to demonstrate what UFO@home can do, whether typical phenomena or misidentifications, "
        + "or genuine reconstructions of sightings. None of them is a video: each is computed while you watch it, "
        + "from a real date, time and place.",
      fr: "Chacune de ces simulations vise à démontrer ce que UFO@home sait faire, qu'il s'agisse de phénomènes ou méprises typiques, "
        + "ou de véritables reconstitutions d'observations. Aucune n'est une vidéo&nbsp;: chacune est calculée pendant "
        + "que vous la regardez, à partir d'une date, d'une heure et d'un lieu réels.",
      es: "Cada una de estas simulaciones pretende demostrar lo que UFO@home sabe hacer, ya se trate de fenómenos o confusiones típicos, "
        + "o de verdaderas reconstrucciones de avistamientos. Ninguna es un vídeo: cada una se calcula mientras la miras, "
        + "a partir de una fecha, una hora y un lugar reales.",
      it: "Ognuna di queste simulazioni mira a dimostrare ciò che UFO@home sa fare, che si tratti di fenomeni o abbagli tipici, "
        + "o di vere ricostruzioni di avvistamenti. Nessuna è un video: ognuna viene calcolata mentre la guardi, "
        + "a partire da una data, un'ora e un luogo reali."
    })[language]}</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    ${DemoSearch.form(language)}
    <div id="demo-results" class="demo-grid" hidden>
      ${this.catalogue.groups.flatMap(group => group.demos.map(demo => this.cards.render(demo, language))).join("\n      ")}
    </div>
    <div id="demo-sections" class="uses">
${cards}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap prose-wide">
    <h2>${({
      en: "What is not here yet",
      fr: "Ce qui n'est pas encore là",
      es: "Lo que aún no está",
      it: "Ciò che non c'è ancora"
    })[language]}</h2>
    <p>${({
      en: `Radar propagation anomalies. What that one is waiting
         on is on <a href="/roadmap/">the roadmap</a>.`,
      fr: `Les anomalies de propagation radar.
         Le détail, et ce qu'elles attendent, est sur <a href="/roadmap/">la page des futures évolutions</a>.`,
      es: `Las anomalías de propagación del radar. Lo que
         esperan está en <a href="/roadmap/">la hoja de ruta</a>.`,
      it: `Le anomalie di propagazione radar. Ciò che
         aspettano è nella <a href="/roadmap/">tabella di marcia</a>.`
    })[language]}</p>
  </div>
</section>
`
  }
}
