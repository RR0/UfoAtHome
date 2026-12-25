import { SkyGaze } from "./SkyGaze.js"
import { EmbedScript } from "../src/component/EmbedScript.js"
import { Licence } from "./Licence.js"
import { Headings } from "./Headings.js"
import { Shots } from "./Shots.js"
import { ExcerptHeads } from "./ExcerptHeads.js"
import { OfflineKit } from "./OfflineKit.js"
import { ShareCard } from "./ShareCard.js"
import { PageOutline } from "./PageOutline.js"
import {
  FALLBACK_LANGUAGE, type PageMeta, SITE_LANGUAGES, type SiteLanguage, type SitePage
} from "./SitePage.js"

/** The site shell's own words, in every language a page can be written out in. */
interface ShellWords {
  readonly locale: string
  readonly mainNavigation: string
  readonly sectionLink: string
  readonly onThisPage: string
  readonly licensed: (version: string) => string
  readonly createdBy: string
  readonly thisSite: string
  readonly theCode: string
  readonly contact: string
  readonly requestFeature: string
  readonly licence: string
  readonly previousPage: string
  readonly nextPage: string
}

/**
 * Wraps a page's own content in the site shell: head, header, footer.
 *
 * It owns the URL scheme, and the scheme has one rule: **an address does not depend on the
 * language it is read in.**
 *
 * The reason is what an address is FOR — one reader handing it to another. An English reader must
 * be able to send a link to a French one and have them arrive at that page in French, and the
 * other way round. So an address cannot carry a language: the moment it does, the sender decides
 * what language the recipient reads in, and the two of them no longer have one thing to point at.
 *
 * So `ufoathome.org/edit/` is the editor for everybody, and which translation is served is
 * decided on arrival. One directory per page, holding `index.html` (English, the fallback) beside
 * `index_fr.html` — the sibling-file convention rr0.org and cosmochrony.org already use — and every
 * link on this site, in either language, points at the directory.
 *
 * The same reason carries the rule past the path and into the fragment: two people discussing one
 * section have to be able to name it to each other, so `#interpret-nothing` is that section for a
 * French reader as much as for an English one. See `anchors` for how, and `Headings` for why the
 * ids have to come from the fallback language rather than from each translation.
 */
export class Layout {

  static readonly ORIGIN = ShareCard.ORIGIN

  /** Tab icon, home-screen icon: one logo, in the sizes each of those asks for. */
  static readonly ICON_LINKS = `<link rel="icon" href="/favicon.ico" sizes="48x48 32x32 16x16">
  <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">`

  private static readonly SHELL: Record<SiteLanguage, ShellWords> = {
    en: {
      locale: "en_US", mainNavigation: "Main navigation", sectionLink: "Link to this section", onThisPage: "On this page",
      licensed: version => `UFO@home v${version} — ${Licence.mit()} licensed`,
      createdBy: `Created and maintained by <a href="https://rr0.org">RR0</a> — usable without it.`,
      thisSite: "This site", theCode: "The code", contact: "Contact", requestFeature: "Request a feature", licence: "MIT licence",
      previousPage: "Previous page", nextPage: "Next page"
    },
    fr: {
      locale: "fr_FR", mainNavigation: "Navigation principale", sectionLink: "Lien vers cette section", onThisPage: "Sur cette page",
      licensed: version => `UFO@home v${version} — sous licence ${Licence.mit()}`,
      createdBy: `Créé et maintenu par <a href="https://rr0.org">RR0</a> — utilisable sans lui.`,
      thisSite: "Le site", theCode: "Le code", contact: "Contact", requestFeature: "Proposer une amélioration", licence: "Licence MIT",
      previousPage: "Page précédente", nextPage: "Page suivante"
    },
    es: {
      locale: "es_ES", mainNavigation: "Navegación principal", sectionLink: "Enlace a esta sección", onThisPage: "En esta página",
      licensed: version => `UFO@home v${version} — con licencia ${Licence.mit()}`,
      createdBy: `Creado y mantenido por <a href="https://rr0.org">RR0</a> — utilizable sin él.`,
      thisSite: "Este sitio", theCode: "El código", contact: "Contacto", requestFeature: "Proponer una mejora", licence: "Licencia MIT",
      previousPage: "Página anterior", nextPage: "Página siguiente"
    },
    it: {
      locale: "it_IT", mainNavigation: "Navigazione principale", sectionLink: "Link a questa sezione", onThisPage: "In questa pagina",
      licensed: version => `UFO@home v${version} — con licenza ${Licence.mit()}`,
      createdBy: `Creato e mantenuto da <a href="https://rr0.org">RR0</a> — utilizzabile senza di esso.`,
      thisSite: "Questo sito", theCode: "Il codice", contact: "Contatti", requestFeature: "Proporre un miglioramento", licence: "Licenza MIT",
      previousPage: "Pagina precedente", nextPage: "Pagina successiva"
    }
  }

  private readonly headings = new Headings()
  private readonly shots = new Shots()
  private readonly excerptHeads = new ExcerptHeads()
  private readonly outline = new PageOutline()

  constructor(private readonly pages: readonly SitePage[], private readonly version: string) {
  }

  /** A page's canonical, language-independent address. This is what every link uses. */
  path(meta: PageMeta): string {
    return meta.slug ? `/${meta.slug}/` : "/"
  }

  /** Where a given language's file actually sits — the canonical path for the fallback, a
   * `_<lang>` sibling for the rest. Used for the files written, for `hreflang`, and by the
   * redirect. */
  fileUrl(meta: PageMeta, language: SiteLanguage): string {
    const path = this.path(meta)
    return language === FALLBACK_LANGUAGE ? path : `${path}index_${language}.html`
  }

  /** Where the built file goes, relative to the output root. */
  fileName(meta: PageMeta, language: SiteLanguage): string {
    const name = language === FALLBACK_LANGUAGE ? "index.html" : `index_${language}.html`
    return `${this.path(meta)}${name}`.replace(/^\//, "")
  }

  /**
   * The ids this page's headings take in EVERY language: the fallback language's own, which the
   * other languages are then handed rather than slugging their own translated headings.
   *
   * Undefined for the fallback language, which is where they come from. A translation that has
   * grown or lost a heading would silently shift every id after it onto the wrong section, so the
   * counts are compared here — the page is named in the message, because that is the one thing the
   * text of a heading cannot tell you.
   */
  private anchors(page: SitePage, language: SiteLanguage): readonly string[] | undefined {
    if (language === FALLBACK_LANGUAGE) {
      return undefined
    }
    const reference = this.headings.ids(page.render(FALLBACK_LANGUAGE))
    const own = this.headings.ids(page.render(language))
    if (own.length !== reference.length) {
      throw new Error(`${this.fileUrl(page.meta, language)} has ${own.length} headings where `
        + `${this.fileUrl(page.meta, FALLBACK_LANGUAGE)} has ${reference.length}: they are `
        + `translations of each other, and every anchor after the first difference would point at `
        + `the wrong section.`)
    }
    return reference
  }

  /**
   * Where this site's own pages load the modules from: `/lib/<version>/`, never `/lib/` itself.
   *
   * The four entry modules are named without a content hash on purpose — their names are the
   * published API, pasted into other people's pages — so the same URL means different bytes at
   * every release, and a browser holding last week's copy (a week-long cache rule served them
   * until 0.46.0, and a phone that opened a dossier under it kept its copy for a week) runs last
   * week's component on today's page: an information panel in the wrong language, an account
   * printed as "[object Object]". A `?v=` query fixed the entry and broke the rest: the chunks a
   * module loads on demand (the French messages, the model loader, the assessors) import the entry
   * by its plain name, which the browser takes for a DIFFERENT module from the one the page loaded
   * with a query — the megabyte parsed and evaluated twice, two copies of three.js, and a chunk
   * bound to whichever copy it found. A directory named after the version has neither fault: no
   * browser has it cached before the release exists, and a chunk resolved beside the entry finds
   * the entry that loaded it. build.ts writes the copy; the documentation's copy-paste snippet
   * stays on the plain `/lib/`, since an embedder wants the current component, not the one that
   * was current the day they copied it.
   */
  versioned(url: string): string {
    return url.replace(/^\/lib(?=\/|$)/, `/lib/${this.version}`)
  }

  /**
   * What loads a page's modules, before its own script runs (which uses the elements they define).
   *
   * This version's copy (see versioned), unless the address asks for another (`?v=0.135.0`, what a pinned link adds: see
   * EmbedScript.pinnedLink): the player and the editor of that version then come from the package as published on npm, the page
   * around them staying today's. Imported rather than written as a script tag, since which one is only known from the address; the
   * head preloads this version's copy, so the usual case starts fetching as early as a tag would. A version that cannot be loaded
   * (none published under that number) falls back to this one, said on the console.
   */
  private moduleLoader(sources: string[]): string {
    if (sources.length === 0) return ""
    const entries = sources.map(src => {
      const name = src.split("/").pop()!.replace(/\.mjs$/, "")
      const pinned = EmbedScript.pinnable(name) ? EmbedScript.pinned(name, "\u0000").split("\u0000") : undefined
      return { local: this.versioned(src), pinned }
    })
    return `{
  const asked = new URLSearchParams(location.search).get(${JSON.stringify(EmbedScript.VERSION_PARAMETER)})
  const pinnedVersion = asked !== null && /^\\d+\\.\\d+\\.\\d+$/.test(asked) && asked !== ${JSON.stringify(this.version)} ? asked : undefined
  await Promise.all(${JSON.stringify(entries)}.map(entry => pinnedVersion && entry.pinned
    ? import(entry.pinned.join(pinnedVersion)).catch(error => {
      console.warn("UFO@home " + pinnedVersion + " could not be loaded; this version is used instead.", error)
      return import(entry.local)
    })
    : import(entry.local)))
}
`
  }

  render(page: SitePage, language: SiteLanguage): string {
    const meta = page.meta
    const words = Layout.SHELL[language]
    const self = this.fileUrl(meta, language)
    const alternates = SITE_LANGUAGES
      .map(other => `<link rel="alternate" hreflang="${other}" href="${Layout.ORIGIN}${this.fileUrl(meta, other)}">`)
      .concat(`<link rel="alternate" hreflang="x-default" href="${Layout.ORIGIN}${this.path(meta)}">`)
      .join("\n  ")
    const modules = meta.modulesOnDemand ? "" : (meta.modules ?? [])
      .map(src => `<link rel="modulepreload" href="${this.versioned(src)}">`)
      .join("\n  ")
    const awaited = this.moduleLoader(meta.modules ?? [])
    // On demand (see PageMeta.modulesOnDemand), the same loading, once, when the page's script first asks for it.
    const loader = awaited && meta.modulesOnDemand
      ? `let modulesLoading\nconst loadModules = () => modulesLoading ??= (async () => ${awaited.trim()})()\n`
      : awaited
    const script = page.script?.(language)
    const app = meta.shell === "app"
    const content = this.excerptHeads.insert(this.shots.insert(this.headings.withAnchors(page.render(language), words.sectionLink, this.anchors(page, language)), meta.slug, language), language)
    // The hero's way back is also at the top of the outline, and seen there while the outline is shown (see PageOutline.render).
    const crumb = /<p class="eyebrow">\s*(<a class="crumb"[^>]*>[\s\S]*?<\/a>)\s*<\/p>/.exec(content)
    const outline = app ? undefined : this.outline.render(content, words.onThisPage, crumb?.[1])
    const scripts = loader || script ? `<script type="module">\n// Where this site's own pages load their modules from — see Layout.versioned.\nconst SITE_LIB = ${JSON.stringify(this.versioned("/lib"))}\n${loader}${script ?? ""}\n</script>` : ""
    return `<!doctype html>
<html lang="${language}" style="--gaze: ${SkyGaze.of(meta)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
${this.languageRedirect(page, language)}
${SkyGaze.SCRIPT}
  <title>${this.text(meta.title[language])} — UFO@home</title>
  <meta name="description" content="${this.attribute(meta.description[language])}">
  <link rel="canonical" href="${Layout.ORIGIN}${self}">
  ${alternates}
  <meta property="og:type" content="website">
  <meta property="og:title" content="${this.attribute(meta.title[language])} — UFO@home">
  <meta property="og:description" content="${this.attribute(meta.description[language])}">
  <meta property="og:url" content="${Layout.ORIGIN}${self}">
  <meta property="og:locale" content="${words.locale}">
  ${ShareCard.META}
  ${Layout.ICON_LINKS}
  ${OfflineKit.HEAD}
  ${OfflineKit.APP}
  <link rel="stylesheet" href="/style.css">
  ${modules}
</head>
<body${outline ? ` class="has-outline"` : app ? ` class="app-shell"` : ""}>
${app ? this.appHeader(language) : this.header(page, language)}
${outline ?? ""}
<main>
${SkyGaze.behind(content)}
</main>
${app ? "" : this.siteFooter(language)}
${scripts}
${outline ? PageOutline.SCRIPT : ""}
${OfflineKit.REGISTER}
</body>
</html>
`
  }

  /**
   * Sends a reader to their own language's copy of THIS page.
   *
   * Blocking, inline, and first in the head: it has to decide before anything is painted, or a
   * French reader sees the English page flash past on every single navigation. That is also why it
   * is plain ES5 in a classic script rather than a module — a module is deferred by definition, and
   * deferred is too late.
   *
   * `location.search` and `location.hash` are carried across, which is not a nicety:
   * `/play/?file=…` is the whole point of that page, and a redirect that dropped the query
   * would turn every shared link into an empty player for anyone whose browser is not English.
   *
   * There is no picker, here or anywhere — same rule the components follow. And no server-side
   * `Language=` rule either: one mechanism, in one place, that a reader can see the effect of.
   */
  private languageRedirect(page: SitePage, pageLanguage: SiteLanguage): string {
    const supported = JSON.stringify([...SITE_LANGUAGES])
    const path = this.path(page.meta)
    return `  <script>
    (function () {
      var supported = ${supported}, pageLanguage = ${JSON.stringify(pageLanguage)}, path = ${JSON.stringify(path)}
      var preferences = navigator.languages || [navigator.language || "${FALLBACK_LANGUAGE}"]
      var chosen = "${FALLBACK_LANGUAGE}"
      for (var i = 0; i < preferences.length; i++) {
        var base = String(preferences[i]).toLowerCase().split("-")[0]
        if (supported.indexOf(base) >= 0) { chosen = base; break }
      }
      if (chosen !== pageLanguage) {
        location.replace(path + (chosen === "${FALLBACK_LANGUAGE}" ? "" : "index_" + chosen + ".html")
          + location.search + location.hash)
      }
    })()
  </script>`
  }

  /**
   * The app's header (see PageMeta.shell): the way back and forward an installed app has no bar for, and the name, leading to the site.
   * Nothing else: the page is the tool.
   */
  private appHeader(language: SiteLanguage): string {
    return `<header class="site-header app-header">
  ${this.historyButtons(language)}
  <a class="brand" href="/"><img class="brand-logo" src="/logo-96.png" width="28" height="28" alt="">UFO<span class="at">@</span>home</a>
</header>`
  }

  /** Shown by OfflineKit.APP in the installed app only, which has no browser bar to offer them. */
  private historyButtons(language: SiteLanguage): string {
    const words = Layout.SHELL[language]
    return `<span class="app-history" hidden>
    <button type="button" class="app-back" title="${words.previousPage}" aria-label="${words.previousPage}">‹</button>
    <button type="button" class="app-forward" title="${words.nextPage}" aria-label="${words.nextPage}">›</button>
  </span>`
  }

  private header(current: SitePage, language: SiteLanguage): string {
    const links = this.pages.filter(page => !page.meta.asideFromNav).map(page => {
      const currentAttr = page === current ? ` aria-current="page"` : ""
      return `<a href="${this.path(page.meta)}"${currentAttr}>${this.text(page.meta.navLabel[language])}</a>`
    }).join("\n    ")
    const words = Layout.SHELL[language]
    return `<header class="site-header">
  ${this.historyButtons(language)}
  <a class="brand" href="/"><img class="brand-logo" src="/logo-96.png" width="28" height="28" alt="">UFO<span class="at">@</span>home</a>
  <nav class="site-nav" aria-label="${words.mainNavigation}">
    ${links}
  </nav>
</header>`
  }

  private siteFooter(language: SiteLanguage): string {
    const words = Layout.SHELL[language]
    const nav = this.pages
      .filter(page => !page.meta.asideFromFooter)
      .map(page => `<li><a href="${this.path(page.meta)}">${this.text(page.meta.navLabel[language])}</a></li>`)
      .join("\n      ")
    return `<footer class="site-footer">
  <div class="wrap">
    <div>
      <h4>UFO@home</h4>
      <p>${words.licensed(this.version)}<br>
      ${words.createdBy}</p>
    </div>
    <div>
      <h4>${words.thisSite}</h4>
      <ul>
      ${nav}
      </ul>
    </div>
    <div>
      <h4>${words.theCode}</h4>
      <ul>
        <li><a href="https://github.com/RR0/UfoAtHome">GitHub</a></li>
        <li><a href="https://www.npmjs.com/package/@rr0/ufoathome">npm</a></li>
        <li><a href="https://github.com/RR0/UfoAtHome/issues/new">${words.requestFeature}</a></li>
        <li><a href="${Licence.OWN_URL}">${words.licence}</a></li>
      </ul>
    </div>
    <div>
      <h4>${words.contact}</h4>
      <ul>
        <li><a href="mailto:contact@ufoathome.org">contact@ufoathome.org</a></li>
        <li><a href="https://x.com/ufo_at_home" rel="me">@ufo_at_home</a></li>
      </ul>
    </div>
  </div>
</footer>`
  }

  /** A title or a label as TEXT, not as markup. A component's page is called `<rr0-scene>`, and left
   * raw the browser reads that as a tag: the heading came out empty and an unknown element was
   * created inside it. Titles are written plainly and escaped where they are placed, rather than
   * being written pre-escaped, which would have to be undone for every attribute. */
  private text(value: string): string {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  }

  private attribute(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
  }
}
