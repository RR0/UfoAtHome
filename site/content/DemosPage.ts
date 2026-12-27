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

  constructor(private readonly cards = new DemoCards(), private readonly catalogue = new DemoCatalogue()) {}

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
      en: "No videos: each simulation is computed as you watch it, for a real date, time and place.",
      fr: "Aucune vidéo&nbsp;: chaque simulation est calculée sous vos yeux, pour une date, une heure et un lieu réels.",
      es: "Ningún vídeo: cada simulación se calcula mientras la miras, para una fecha, una hora y un lugar reales.",
      it: "Nessun video: ogni simulazione è calcolata mentre la guardi, per una data, un'ora e un luogo reali."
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
