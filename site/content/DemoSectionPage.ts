import { DemoCatalogue, type DemoSection } from "./DemoCatalogue.js"
import { DemoSearch } from "./DemoSearch.js"
import { DemoCards } from "./DemoCards.js"
import type { PageMeta, SiteLanguage, SitePage } from "../SitePage.js"

/**
 * One part of the catalogue, under the hub at `/demos/`: every entry has its own live player, grouped by what they show.
 *
 * What the page shows at first is only what it is written with: each card's cover picture (read from its recording when the site is
 * built) and its words. Nothing of the player is loaded then, not even its module: mounting a sky as its card came near the viewport
 * put the page's first seconds into fetching and building scenes the reader had not asked for, the covers and descriptions waiting
 * behind them. A scene is mounted when the mouse first goes over its card, and once the page is shown and quiet the cards on screen are
 * prepared one by one behind their covers, so that a hover then plays at once. At most a handful of WebGL contexts stay alive: a browser
 * hands out about sixteen and silently loses the oldest beyond that.
 */
export class DemoSectionPage implements SitePage {

  readonly meta: PageMeta

  private readonly groups

  /**
   * @param coverOf The cover picture a demo's recording states (its `image`), by the recording's `src`, as the page links it; undefined
   * when it has none. Read by the build, which has the files (see SiteBuilder.coverOf).
   * @param tagsOf The tags a demo's recording carries, by its `src`, shown as chips at the end of its description (see DemoCards).
   */
  constructor(private readonly section: DemoSection, catalogue: DemoCatalogue, private readonly coverOf: (src: string) => string | undefined = () => undefined,
              private readonly tagsOf: (src: string) => readonly string[] = () => []) {
    this.groups = catalogue.groups.filter(group => group.section === section.id)
    this.meta = {
      slug: `demos/${section.id}`,
      navLabel: section.title,
      title: section.title,
      description: section.blurb,
      modules: ["/lib/rr0-scene.mjs"],
      modulesOnDemand: true,
      asideFromNav: true,
      asideFromFooter: true,
      // A handful of groups, each of several cards: what comes further down is not in sight.
      outlineFrom: 2
    }
  }

  script(language: SiteLanguage): string {
    return `${DemoCards.script()}
${DemoSearch.script(language, this.section.id)}`
  }

  render(language: SiteLanguage): string {
    const cards = new DemoCards(this.coverOf, this.tagsOf)
    const groups = this.groups.map(group => `
    <section class="demo-group">
      <h2>${group.heading[language]}</h2>
      <p class="prose-wide">${group.intro[language]}</p>
      <div class="demo-grid">
        ${group.demos.map(demo => cards.render(demo, language)).join("\n        ")}
      </div>
    </section>`).join("\n")

    const count = this.groups.reduce((total, group) => total + group.demos.length, 0)
    const back = { en: "Demonstrations", fr: "Démonstrations", es: "Demostraciones", it: "Dimostrazioni" }
    return `
<section class="band hero">
  <div class="wrap">
    <p class="eyebrow"><a class="crumb" href="/demos/">← ${back[language]}</a></p>
    <h1>${this.section.title[language]}</h1>
    <p class="lede">${this.section.blurb[language]} ${({
      en: `${count} reconstructions, none of them a video: each is computed while you watch it.`,
      fr: `${count} reconstitutions, aucune n'est une vidéo : chacune est calculée pendant que vous la regardez.`,
      es: `${count} reconstrucciones, ninguna es un vídeo: cada una se calcula mientras la miras.`,
      it: `${count} ricostruzioni, nessuna è un video: ognuna viene calcolata mentre la guardi.`
    })[language]}</p>
  </div>
</section>

<section class="band">
  <div class="wrap">
    ${DemoSearch.form(language)}
${groups}
  </div>
</section>
`
  }
}
