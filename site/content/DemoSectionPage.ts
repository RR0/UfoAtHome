import { DemoCatalogue, demoPlayUrl, type DemoSection } from "./DemoCatalogue.js"
import { DemoSearch } from "./DemoSearch.js"
import { DemoTags } from "./DemoTags.js"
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
   * @param tagsOf The tags a demo's recording carries, by its `src`, shown as chips at the end of its description (see DemoTags).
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
      asideFromFooter: true
    }
  }

  /**
   * Mounts a scene as its card nears the viewport, plays it while it is actually on screen, and
   * takes the oldest ones down once too many are alive at once. Then the search over this part's demos.
   */
  script(language: SiteLanguage): string {
    return `// A browser hands out about sixteen WebGL contexts and silently loses the oldest past that. A card taken down gives its context back
// at once (see SceneElement's disconnection), so twelve alive stay well inside that.
const MAX_LIVE = 12
// No hover on a phone: a tap opens the full player (below), so no scene is ever mounted there, and the page is its covers and words.
const hovering = matchMedia("(hover: hover) and (pointer: fine)").matches
const cards = [...document.querySelectorAll(".demo-card")]
const live = []

/** The card's own cover, the static picture the page was written with, kept to be put back when its scene is taken down. */
const covers = new Map(cards.map(card => [card, card.querySelector(".demo-mount").firstElementChild]))

/**
 * Puts a live scene in place of the card's cover. The cover stays until the scene is defined and shows the same picture as its own
 * poster, so the card never goes back to a loader: the reader sees the cover, then the cover playing.
 */
const mount = async card => {
  if (card.dataset.mounted) return card.mounting
  card.dataset.mounted = "1"
  live.push(card)
  while (live.length > MAX_LIVE) {
    // Never the one being looked at, nor one the mouse is over. If every live card is on screen there is nothing to give up: going one
    // over the budget is better than blanking a scene under the reader's eyes.
    const victim = live.find(other => other !== card && !other.dataset.visible && !other.matches(":hover"))
    if (!victim) break
    unmount(victim)
  }
  card.mounting = (async () => {
    await loadModules()
    await customElements.whenDefined("rr0-scene")
    if (!card.dataset.mounted) return
    const scene = document.createElement("rr0-scene")
    // No map open on a card, even for an observer who travelled (see OBSERVER_MAP_ATTRIBUTE, whose default would open it): the map is
    // 140 px square in a card 181 px tall. The button stays, and the full-size View page opens the map on its own.
    scene.setAttribute("show-observer-map", "false")
    // A thumbnail as on a list of videos: the mouse over it plays it, leaving pauses it under its cover (see MINIFIED_ATTRIBUTE).
    scene.setAttribute("minified", "")
    if (card.dataset.cover) scene.showPoster(card.dataset.cover)
    card.querySelector(".demo-mount").replaceChildren(scene)
    await scene.loadFromSrc(card.dataset.src)
  })()
  return card.mounting
}

const unmount = card => {
  const index = live.indexOf(card)
  if (index >= 0) live.splice(index, 1)
  delete card.dataset.mounted
  delete card.mounting
  // Removing the element runs its own disconnectedCallback, which disposes the renderer and hands the context back. The cover goes back.
  card.querySelector(".demo-mount").replaceChildren(covers.get(card))
}

const onScreen = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const card = entry.target
    card.dataset.visible = entry.isIntersecting ? "1" : ""
    if (entry.isIntersecting) {
      prepareSoon()
      continue
    }
    // What is automatic is STOPPING: a scene the reader has scrolled past keeps its context but gives back the frames.
    card.querySelector("rr0-scene")?.ufoElement?.pause()
  }
}, { threshold: 0.1 })

/**
 * Once the page is shown and the browser has nothing else to do, the cards on screen are prepared behind their covers, one at a time
 * and each when the browser is idle again, so that a hover plays at once instead of loading. Only within the budget: preparing never
 * takes a scene down.
 */
let preparing = false
const prepareSoon = () => {
  if (!hovering || preparing || document.readyState !== "complete") return
  preparing = true
  const idle = window.requestIdleCallback ?? (callback => setTimeout(callback, 200))
  const next = () => idle(async () => {
    const card = cards.find(card => card.dataset.visible && !card.dataset.mounted && !card.hidden)
    if (!card || live.length >= MAX_LIVE) {
      preparing = false
      return
    }
    try {
      await mount(card)
    } catch (error) {
      console.warn("This demo could not be prepared:", card.id, error)
    }
    next()
  }, { timeout: 3000 })
  next()
}
if (document.readyState === "complete") prepareSoon()
else addEventListener("load", prepareSoon, { once: true })

for (const card of cards) {
  onScreen.observe(card)
  // The mouse over a card that is not prepared yet mounts it at once; the scene plays when its recording arrives (see MINIFIED_ATTRIBUTE).
  if (hovering) card.querySelector(".demo-mount").addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") void mount(card)
  })
  // The picture is the way in, as its title is: a thumbnail's click opens the recording in the full player.
  const link = card.querySelector("h3 a")
  card.querySelector(".demo-mount").addEventListener("click", () => { if (link) location.href = link.href })
}

// The search, over this part's demos only: its cards filtered in place (see DemoSearch).
${DemoSearch.script(language, this.section.id)}`
  }

  render(language: SiteLanguage): string {
    const playerPath = "/play/"
    // The title is the way to watch a demo in full, and editing is one button away from there:
    // a "View · Edit" pair under each card repeated both.

    // The heading has an id of its own, so that the site does not give it the "#" link it gives every other: a card is already a link, to its
    // player, and the card itself (by the demo's id) is what a reader would share.
    const groups = this.groups.map(group => `
    <section class="demo-group">
      <h2>${group.heading[language]}</h2>
      <p class="prose-wide">${group.intro[language]}</p>
      <div class="demo-grid">
        ${group.demos.map(demo => {
          const played = demoPlayUrl(demo, playerPath)
          const cover = this.coverOf(demo.src)
          // The cover is the card until the mouse goes over it: decoded off the main thread, fetched as it nears the viewport. A
          // recording without one shows its dark frame, and the scene's own loader when it is mounted.
          const mount = cover
            ? `<img class="demo-cover" src="${cover}" alt="" loading="lazy" decoding="async" width="1200" height="630">`
            : `<span class="demo-cover" aria-hidden="true"></span>`
          return `<figure class="demo-card" id="${demo.id}" data-src="${demo.src}"${cover ? ` data-cover="${cover}"` : ""}>
          <div class="demo-mount">${mount}</div>
          <figcaption>
            <h3 id="${demo.id}-title"><a href="${played}">${demo.title[language]}</a></h3>
            <p>${demo.blurb[language]}${DemoTags.chips(this.tagsOf(demo.src), language)}</p>
          </figcaption>
        </figure>`
        }).join("\n        ")}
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
