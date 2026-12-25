import { readFileSync } from "node:fs"
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { buildPlaybackAnnexes } from "./PlaybackAnnexes.js"
import { Layout } from "./Layout.js"
import { ModelIndex } from "./ModelIndex.js"
import { ShareCard } from "./ShareCard.js"
import { SITE_LANGUAGES, type SiteLanguage, type SitePage } from "./SitePage.js"
import { HomePage } from "./content/HomePage.js"
import { PlayerPage } from "./content/PlayerPage.js"
import { EditorPage } from "./content/EditorPage.js"
import { AppPage } from "./content/AppPage.js"
import { DemoCards } from "./content/DemoCards.js"
import { DemosPage } from "./content/DemosPage.js"
import { DemoSectionPage } from "./content/DemoSectionPage.js"
import { DemoReadings } from "./content/DemoReadings.js"
import { DemoCatalogue } from "./content/DemoCatalogue.js"
import { DemoIndex } from "./content/DemoIndex.js"
import { DocsMethodPage } from "./content/DocsMethodPage.js"
import { DocsPage } from "./content/DocsPage.js"
import { DocsCreatePage } from "./content/DocsCreatePage.js"
import { DocsFormatPage } from "./content/DocsFormatPage.js"
import { DocsFormatContextPage } from "./content/DocsFormatContextPage.js"
import { DocsFormatReadingsPage } from "./content/DocsFormatReadingsPage.js"
import { DocsFormatComponentsPage } from "./content/DocsFormatComponentsPage.js"
import { DocsFormatSourcesPage } from "./content/DocsFormatSourcesPage.js"
import { DocsSharePage } from "./content/DocsSharePage.js"
import { DocsModulesPage } from "./content/DocsModulesPage.js"
import { DocsInstallPage } from "./content/DocsInstallPage.js"
import { DocsWitnessPage } from "./content/DocsWitnessPage.js"
import { DocsFormatTimelinePage } from "./content/DocsFormatTimelinePage.js"
import { DocsInterviewPage } from "./content/DocsInterviewPage.js"
import { DocsCasePage } from "./content/DocsCasePage.js"
import { DocsCreateEventPage } from "./content/DocsCreateEventPage.js"
import { FaqPage } from "./content/FaqPage.js"
import { PrivacyPage } from "./content/PrivacyPage.js"
import { HtmlPageTree } from "./HtmlPageTree.js"
import { ContextPage, ContextSectionPage } from "./content/ContextPage.js"
import { CONTEXT_SECTIONS } from "./content/ContextSections.js"
import { SkillPackage } from "./SkillPackage.js"
import { OfflineKit } from "./OfflineKit.js"
import { FormatVersion } from "../src/engine/persistence/FormatVersion.js"

/**
 * Builds ufoathome.org into `dist-site/`.
 *
 * Not a Vite build, and deliberately: these pages import the four component bundles that
 * `npm run build:embed*` already produces, and have nothing else to bundle. Running them through
 * Vite would mean re-emitting those bundles under hashed names — the opposite of what a page that
 * hands out a copy-pasteable `<script src>` needs. So the pages are generated, the bundles are
 * copied as they are, and `public/demo-data/` (Vite's own static directory, and the source of the
 * demo recordings for the local dev demo too) is copied alongside them.
 */
class SiteBuilder {

  private readonly root = dirname(dirname(fileURLToPath(import.meta.url)))
  private readonly out = join(this.root, "dist-site")

  /**
   * Set once the example recording has been read off disk — see `build`.
   *
   * The documentation quotes a whole file, and quoting it by hand would have been one more copy to
   * keep in step with the real one. It is read from `public/demo-data/`, which is also where the
   * page LINKS to it, so what is printed and what is served can never disagree.
   */
  private pages: readonly SitePage[] = []

  /** Every built embed directory, flattened into `/lib`. Their hashed assets (the star catalogue,
   * the weather audio) carry identical names and identical bytes across the four, so flattening
   * them de-duplicates instead of colliding — and `base: "./"` in each Vite config is what makes
   * the `new URL(asset, import.meta.url)` references keep working from there. */
  private readonly bundleDirs = [
    "dist-embed-scene", "dist-embed-sighting", "dist-embed-sighting-editor", "dist-embed-interview", "dist-embed-ufoathome", "dist-site-lib"
  ]

  /**
   * Fails the build when a page prints a version that is not the one being built.
   *
   * The roadmap's eyebrow read "version 0.37" for eight releases — on the one page whose entire
   * subject is what is current. That is the failure mode of a typed-in number: it is right the day
   * it is typed and nobody ever looks at it again, least of all the person who changed the thing it
   * describes. So no version is typed. Every one that reaches a page comes from package.json, and
   * this is what makes that a rule instead of an intention.
   *
   * It reads what a page SAYS is a version — "version 0.37", "v0.37", "@rr0/ufoathome@0.37" — and
   * anything semver-shaped, which is this project's own shape. A dependency's version is caught by
   * the same net, deliberately: if one ever has to be printed, it has to be read from that
   * dependency's own record too, not from a keystroke. The rendered page is what is checked rather
   * than the source, so it covers the shell (the footer says the version) as well as the content,
   * and cannot be fooled by a number assembled from pieces.
   */
  private checkPrintedVersions(html: string, page: string, version: string): void {
    const claims = [
      /\bversions?\s+v?(\d+(?:\.\d+)+)/gi,
      /(?:^|[\s(>/@])v(\d+(?:\.\d+)+)\b/g,
      /\b(\d+\.\d+\.\d+)\b/g
    ]
    for (const claim of claims) {
      for (const [said, printed] of html.matchAll(claim)) {
        if (printed !== version) {
          throw new Error(`${page} prints "${said.trim()}" where this build is ${version}. `
            + `A version is never typed into a page: take it from package.json — an HTML page `
            + `writes <!--#echo var="version" -->, and the layout puts it in the footer.`)
        }
      }
    }
  }

  /**
   * The cover picture a demo's recording states (its `image`), as a page links it: from the site's root when it is one of the site's own
   * pictures, so that the project's server shows the one it has (see ScenePoster.resolve). Undefined when the recording has none.
   */
  private coverOf(src: string): string | undefined {
    try {
      const json = JSON.parse(readFileSync(join(this.root, "public", src), "utf8")) as { image?: unknown }
      if (typeof json.image !== "string" || json.image.trim() === "") return undefined
      const url = new URL(json.image.trim(), `${Layout.ORIGIN}${src}`)
      return url.origin === Layout.ORIGIN ? url.pathname : url.href
    } catch {
      return undefined
    }
  }

  /** The tags a demo's recording carries, as stored (see DemoTags), none when it cannot be read. */
  private tagsOf(src: string): readonly string[] {
    try {
      const json = JSON.parse(readFileSync(join(this.root, "public", src), "utf8")) as { tags?: unknown }
      return Array.isArray(json.tags) ? json.tags.filter((tag): tag is string => typeof tag === "string") : []
    } catch {
      return []
    }
  }

  async build(): Promise<void> {
    const version = JSON.parse(await readFile(join(this.root, "package.json"), "utf8")).version as string
    const example = await readFile(join(this.root, "public", "demo-data", "example-minimal.json"), "utf8")
    const readings = new DemoReadings(path => JSON.parse(readFileSync(join(this.root, "public", path), "utf8")))
    const catalogue = new DemoCatalogue(demo => readings.resolve(demo))
    this.pages = [
      new HomePage(catalogue), new PlayerPage(), new EditorPage(), new AppPage(), new DemosPage(new DemoCards(src => this.coverOf(src), src => this.tagsOf(src)), catalogue), ...catalogue.sections.map(section => new DemoSectionPage(section, catalogue, src => this.coverOf(src), src => this.tagsOf(src))), new DocsPage(),
      // The documentation pages sit under the hub above and stay out of the navigation, which names
      // only it — see DocsSection for why they are split by question rather than by subject.
      new DocsMethodPage(), new DocsCreatePage(), new DocsCreateEventPage("interpretation"), new DocsCreateEventPage("interview"), new DocsCasePage(), new DocsFormatPage(example.trim()), new DocsFormatContextPage(), new DocsFormatTimelinePage(), new DocsFormatReadingsPage(), new DocsFormatComponentsPage(), new DocsFormatSourcesPage(), new DocsInterviewPage(), new DocsSharePage(), new DocsModulesPage(), new DocsInstallPage(), new DocsWitnessPage(),
      new FaqPage(),
      new PrivacyPage(),
      // Written as HTML, with its sub-pages as sub-directories — see HtmlPage and HtmlPageTree.
      ...await HtmlPageTree.read(join(this.root, "site", "pages", "roadmap"), "roadmap", version, { asideFromNav: true }),
      ...await HtmlPageTree.read(join(this.root, "site", "pages", "history"), "history", version, { asideFromNav: true }),
      // The long form of the home page's "Contextualise" cards.
      new ContextPage(),
      ...CONTEXT_SECTIONS.map(section => new ContextSectionPage(section))
    ]
    const layout = new Layout(this.pages, version)

    await rm(this.out, { recursive: true, force: true })
    await mkdir(this.out, { recursive: true })

    const written: string[] = []
    const rendered: string[] = []
    for (const page of this.pages) {
      for (const language of SITE_LANGUAGES) {
        const file = join(this.out, layout.fileName(page.meta, language))
        const html = layout.render(page, language)
        this.checkPrintedVersions(html, layout.fileUrl(page.meta, language), version)
        await mkdir(dirname(file), { recursive: true })
        await writeFile(file, html, "utf8")
        written.push(file)
        rendered.push(html)
      }
    }

    // The demos' search index, one file per language, fetched by the hub (see DemosPage).
    const demoIndex = await new DemoIndex(this.root, catalogue).build()
    for (const language of SITE_LANGUAGES) {
      await writeFile(join(this.out, "demos", `index.${language}.json`), JSON.stringify(demoIndex[language]), "utf8")
    }
    await writeFile(join(this.out, "style.css"), await this.styleSheet(), "utf8")
    for (const asset of ["favicon.ico", "icon-192.png", "apple-touch-icon.png", "logo.png", "logo-96.png"]) {
      await cp(join(this.root, "site", "assets", asset), join(this.out, asset))
    }
    await cp(join(this.root, "site", "assets", "method"), join(this.out, "method"), { recursive: true })
    await cp(join(this.root, "site", "assets", "sky"), join(this.out, "sky"), { recursive: true })
    await cp(join(this.root, "site", "shots"), join(this.out, "shots"), { recursive: true })
    await cp(join(this.root, "public", "demo-data"), join(this.out, "demo-data"), { recursive: true })
    await buildPlaybackAnnexes(join(this.out, "demo-data"))
    // The formats as JSON Schemas, generated from the types by build:schema, so that a file written by hand or by a language model can
    // be checked before it is played: a recording's (linked from the format page), a case's (which the editor of a case completes
    // from) and an interview transcript's. Each at two addresses: under the version of its format, which is its $id and what a file
    // names in its own $schema, and at the root, the current version, where links made before formats had versions point.
    // The schemas of the versions before the current one stay at their addresses, for the files that name them: kept in site/schema/,
    // as they were published, since the types only describe the current one.
    await cp(join(this.root, "site", "schema"), join(this.out, "schema"), { recursive: true })
    for (const format of ["sighting", "case", "interview"] as const) {
      const schema = join(this.root, "src", "generated", `${format}.schema.json`)
      const versioned = join(this.out, new URL(FormatVersion.schemaUrl(format)).pathname)
      await mkdir(dirname(versioned), { recursive: true })
      await cp(schema, versioned)
      await cp(schema, join(this.out, `${format}.schema.json`))
    }
    // The skill that teaches an AI assistant to write a recording from a case file (see SkillPackage):
    // the zip to install, and its SKILL.md alone for a reader who wants to see what it says first.
    const skill = new SkillPackage(this.root, version)
    await mkdir(join(this.out, "skill"), { recursive: true })
    await writeFile(join(this.out, "skill", `${SkillPackage.NAME}.zip`), await skill.zip())
    await writeFile(join(this.out, "skill", "SKILL.md"), (await skill.files())["SKILL.md"], "utf8")
    // The 3D models the decor can be drawn with, and the catalogue that says what each id means.
    // Published for the same reason the recordings are: they are fetched from other people's pages
    // — an rr0.org case dossier embedding <rr0-scene> resolves a model named in its recording
    // straight from here (see UfoAtHomeModelCatalogue).
    await cp(join(this.root, "public", "models"), join(this.out, "models"), { recursive: true })
    await new ModelIndex(join(this.out, "models")).stamp()
    // The dated orbital elements the satellite passes are computed from (see TleArchive), fetched
    // from here by every page embedding a scene, rr0.org's dossiers included. Rebuilt by
    // `npm run build:tle` from a local copy of Laurent Chabin's archive.
    await cp(join(this.root, "public", "tle"), join(this.out, "tle"), { recursive: true })
    // The roads each published recording stands on, frozen so no reader's browser has to ask
    // Overpass for them — see ArchivedRoadProvider, and `npm run build:roads`. Absent until that
    // script has been run at least once, which is not a failure: a scene then draws no roads.
    await cp(join(this.root, "public", "roads"), join(this.out, "roads"), { recursive: true })
      .catch(() => undefined)
    // The water of the same places, frozen for the same reason (see ArchivedWaterProvider, and `npm run build:water`).
    await cp(join(this.root, "public", "water"), join(this.out, "water"), { recursive: true })
      .catch(() => undefined)
    // The railways of the same places, frozen for the same reason (see ArchivedRailwayProvider, and `npm run build:railways`).
    await cp(join(this.root, "public", "railways"), join(this.out, "railways"), { recursive: true })
      .catch(() => undefined)
    // The World Atlas of the artificial night sky brightness, cut into tiles the editor reads a
    // place's night sky from (see AtlasLightPollutionProvider, and `npm run build:light-pollution`).
    await cp(join(this.root, "public", "light-pollution"), join(this.out, "light-pollution"), { recursive: true })
    // The re-entries on record, one file per year, which the editor's sky line reads the year of a
    // recording from (see ReentryArchive, and `npm run build:reentries`).
    await cp(join(this.root, "public", "reentries"), join(this.out, "reentries"), { recursive: true })
    // The fireballs the Global Meteor Network recorded, one file per month, which a scene draws in a
    // recording since December 2018 (see FireballArchive, and `npm run build:fireballs`).
    await cp(join(this.root, "public", "fireballs"), join(this.out, "fireballs"), { recursive: true })
    // The GFZ's planetary index of geomagnetic activity, one file per year since 1932, from which a scene draws the aurora of its night
    // (see GeomagneticArchive, and `npm run build:kp`).
    await cp(join(this.root, "public", "kp"), join(this.out, "kp"), { recursive: true })

    // A slice of the aircraft archive, one hour round Gonesse: what the air traffic demonstration reads, beside the page (see
    // AdsbLolArchiveProvider.defaultIndexUrls, and `npm run build:aircraft-demo`). The archive itself is not hosted.
    await cp(join(this.root, "public", "aircraft"), join(this.out, "aircraft"), { recursive: true })

    await mkdir(join(this.out, "lib"), { recursive: true })
    for (const dir of this.bundleDirs) {
      await cp(join(this.root, dir), join(this.out, "lib"), { recursive: true })
      // The same bundles again under the version, for this site's OWN pages (see Layout.versioned):
      // a directory nobody has cached at each release, whose lazy chunks resolve beside the entry
      // that loaded them. /lib itself stays the published API. The hashed files are the same bytes
      // under both, which the host de-duplicates on upload.
      await cp(join(this.root, dir), join(this.out, "lib", version), { recursive: true })
    }
    await this.writeOfflineKit(layout, version, rendered)

    await this.writeNetlifyFiles(layout)
    await this.writeSitemap(layout)
    await this.requireShareCards()
    console.log(`dist-site: ${written.length} pages, ${this.bundleDirs.length} bundles, v${version}`)
  }

  /**
   * Fails the build if any page it wrote would be shared without the logo as its image (see ShareCard):
   * the generated pages, the 404 and the offline page alike. A page added later that forgot it is found here,
   * not by whoever shares its link.
   */
  private async requireShareCards(): Promise<void> {
    const pages: string[] = []
    const walk = async (directory: string): Promise<void> => {
      for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name)
        // The bundles, the recordings and the models hold no page of the site.
        if (entry.isDirectory()) {
          if (!["lib", "demo-data", "models", "roads", "water", "railways", "tle", "aircraft", "fireballs", "reentries", "kp", "light-pollution"].includes(entry.name)) await walk(path)
        } else if (entry.name.endsWith(".html")) pages.push(path)
      }
    }
    await walk(this.out)
    const without: string[] = []
    for (const page of pages) {
      if (!(await readFile(page, "utf8")).includes(`property="og:image" content="${ShareCard.ORIGIN}/logo.png"`)) without.push(page)
    }
    if (without.length > 0) throw new Error(`Pages without the share card (see ShareCard):\n${without.join("\n")}`)
  }

  /**
   * Makes the site installable and usable offline: the manifest, the page shown when an unvisited
   * address is asked for without a network, and the service worker with the list of what an
   * installation fetches (see OfflineKit, and site/assets/sw.js for how the worker uses it).
   */
  private async writeOfflineKit(layout: Layout, version: string, rendered: readonly string[]): Promise<void> {
    const kit = new OfflineKit()
    // The app first: it is what the home screen opens, and it has to open without a network.
    const installed = [new AppPage().meta, new HomePage().meta, new PlayerPage().meta]
    const pageUrls = installed.flatMap(meta => SITE_LANGUAGES.map(language => layout.fileUrl(meta, language)))
    const libDir = join(this.out, "lib", version)
    const libFiles = [...new Set(await Promise.all(
      ["rr0-ufoathome.mjs", "rr0-sighting.mjs"].map(entry => kit.closure(libDir, entry))).then(closures => closures.flat()))]
    const precache = kit.precache(pageUrls, libFiles, version)

    const manifest = kit.manifest()
    const offline = kit.offlinePage()
    await writeFile(join(this.out, "manifest.webmanifest"), manifest, "utf8")
    await writeFile(join(this.out, "offline.html"), offline, "utf8")
    const closure = await Promise.all(libFiles.map(file => readFile(join(libDir, file))))
    const build = kit.buildId([...rendered, manifest, offline, await readFile(join(this.root, "site", "style.css")),
      ...closure, JSON.stringify(precache)])
    const template = await readFile(join(this.root, "site", "assets", "sw.js"), "utf8")
    await writeFile(join(this.out, "sw.js"), await kit.worker(template, precache, build), "utf8")
  }

  /**
   * `_headers` is read by Netlify from the DEPLOYED directory, so it is emitted here rather than
   * committed anywhere.
   *
   * `_redirects` holds no language rule. Language is decided by each page, in the head, so a
   * server-side `Language=` rule would be a second mechanism doing the same job from somewhere the
   * reader cannot see. And the one other thing a redirect rule was wanted for — turning `/Socorro`
   * into a player link — would have sat ahead of every path this site might ever add, so it lives
   * in 404.html, which by definition only runs where nothing else matched. What is left in it is
   * the retired French tree; see `retiredFrenchPaths`.
   */
  /** The style sheet, the previews of the sky written into it: there with the page's first paint, when a file of their own would not be. */
  private async styleSheet(): Promise<string> {
    let css = await readFile(join(this.root, "site", "style.css"), "utf8")
    for (const [url, name] of [...css.matchAll(/url\("\/sky\/([\w-]+-preview\.webp)"\)/g)]) {
      const bytes = await readFile(join(this.root, "site", "assets", "sky", name))
      css = css.replace(url, `url("data:image/webp;base64,${bytes.toString("base64")}")`)
    }
    return css
  }

  /**
   * The one thing a redirect rule is still for here: the French tree this site had for about an
   * hour on 2026-09-05, before its addresses stopped depending on the language they were read in.
   *
   * A short-lived scheme, but it was live and it was in a sitemap, so those URLs may have been
   * taken down or crawled — and left alone they would have reached 404.html, which reads an unknown
   * path as the NAME OF AN OBSERVATION and would have offered to play `fr/editeur`. Hardcoded
   * rather than derived, because the slugs it maps no longer exist anywhere in this source: this is
   * a record of what was, and it can be deleted once nothing follows it.
   */
  private readonly retiredFrenchPaths: ReadonlyArray<readonly [string, string]> = [
    ["/fr/", "/"],
    ["/fr/lecteur/", "/play/"],
    ["/fr/editeur/", "/edit/"],
    // The two pages' own first addresses, shortened in 0.55.0. Netlify carries the query string of
    // a 301 across, so a saved `/player/?file=…` still opens that observation.
    ["/player/", "/play/"],
    ["/editor/", "/edit/"],
    ["/fr/demos/", "/demos/"],
    ["/fr/documentation/", "/docs/"],
    ["/fr/faq/", "/faq/"],
    ["/fr/plan/", "/roadmap/"],
    // The components' pages and the sources' page, now pages under the observation's (see DocsFormatSubpage).
    ["/docs/sources/", "/docs/format/sources/"],
    ["/docs/components/", "/docs/format/components/"],
    ["/docs/components/scene/", "/docs/format/components/#rr0-scene"],
    ["/docs/components/sighting/", "/docs/format/components/#rr0-sighting"],
    ["/docs/components/edit/", "/docs/format/components/#rr0-sighting-editor"]
  ]

  /**
   * Other names bought for this site, each a domain alias of the same Netlify project. Redirected
   * rather than served, so there is one address to share and one to index. Forced (`301!`) because
   * every path exists on the alias too, and an unforced rule only fires where nothing matched.
   */
  private readonly aliasDomains: ReadonlyArray<string> = ["panathome.org", "uapathome.org", "ovniathome.org"]

  private async writeNetlifyFiles(layout: Layout): Promise<void> {
    const aliases = this.aliasDomains
      .flatMap(domain => [domain, `www.${domain}`])
      .flatMap(host => [`http://${host}/*`, `https://${host}/*`])
      .map(from => `${from.padEnd(32)} https://ufoathome.org/:splat 301!`)
      .join("\n")
    const retired = this.retiredFrenchPaths
      .map(([from, to]) => `${from.padEnd(20)} ${to.padEnd(10)} 301`)
      .join("\n")
    await writeFile(join(this.out, "_redirects"), `# Generated by site/build.ts — do not edit in dist-site/.

# The other domain names of this site, sent to the one address it is known by.
${aliases}

# NOT language negotiation: each page decides that itself, in its own head, and nothing here does.
# These are the addresses of the French tree this site briefly had, kept pointing at the pages that
# replaced them. A reader who saved one still lands where they meant to, and the language they get
# is settled on arrival like everyone else's.
${retired}
`, "utf8")

    await writeFile(join(this.out, "_headers"), `# Generated by site/build.ts — do not edit in dist-site/.

# What a page tells the third parties it fetches from (relief and imagery tiles, weather, place
# names). Those requests carry the reader's address anyway; the page's own address (which can name a
# recording) is not worth adding to it, so only the origin goes cross-site and nothing at all goes
# over plain http. The site asks for no camera, microphone, position or payment, so the browser is
# told to refuse them to this page and to anything it embeds, rather than leave that to a prompt.
/*
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()

# The sky every page's head stands in: kept, or a phone asks for it again at each page.
/sky/*
  Cache-Control: public, max-age=604800

# The whole point of this site is that its components run on OTHER people's pages: a page elsewhere
# loads /lib/rr0-sighting.mjs cross-origin, and that module then fetches its own hashed assets
# (the star catalogue, the weather audio) from beside itself. Both need this header, and so do the
# demo recordings, which exist to be pointed at from anywhere.
#
# Everything under /lib except the four entry modules carries a content hash in its own name, so
# the same name is always the same bytes and a year is as safe as a week. (Lighthouse asks for the
# year, and "immutable" spares a returning reader even the conditional request.)
/lib/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=31536000, immutable

# The four entry modules do NOT carry a hash — their names are the published API, pasted into other
# people's pages — so the same name means different bytes at every release. A week of hard caching
# on those meant a reader who had opened a dossier kept last week's components for another week:
# 0.46.0 taught recordings to hold several languages, and an older component printed
# "[object Object]" where the account should be, on a page whose data had already moved on. So they
# are revalidated instead: a conditional request per visit, answered by a 304 that costs nothing
# while the bytes are unchanged, and picked up within one visit when they change.
/lib/*.mjs
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

# The service worker and the manifest are revalidated on every visit: a worker the browser keeps for
# a week is an app that cannot be updated for a week. (Browsers cap the worker's own cache at a day,
# but a CDN in front of it is not bound by that.)
/sw.js
  Cache-Control: public, max-age=0, must-revalidate

/manifest.webmanifest
  Content-Type: application/manifest+json
  Cache-Control: public, max-age=0, must-revalidate

/demo-data/*
  Access-Control-Allow-Origin: *

# The schemas, at the root (the current version of each format) and under /schema/<version>/. Revalidated there too: a version of a
# format still gains the fields added to it (which do not change its version, see FormatVersion), so its schema changes with them.
/schema/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

/sighting.schema.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

/case.schema.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

/interview.schema.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

# Same, for the 3D models: a case dossier on rr0.org fetches both the catalogue and the .glb files
# it names from here. Cached hard because the catalogue names each by its content
# (see ModelIndex): a model drawn again has another address.
/models/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=604800

# The catalogue itself is the exception, for the same reason as /lib/*.mjs above: its name never
# changes but its contents gain an entry at every release, so a week of hard caching left readers
# with a catalogue from before a model existed — the scene fell back to its placeholder shape with
# nothing in the console to say why. Revalidated instead; the components also ask for it under
# their own version, so this costs one 304 per visit at most.
/models/index.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

# The orbital element archive: fetched by scenes embedded anywhere. A day of cache, because a rebuild
# adds the latest weeks under the same index.
/tle/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=86400

# The frozen road networks, one file per published place. Cached hard for the same reason as the
# models: a place's file is rewritten only when its roads are re-frozen, which is a deliberate act.
/roads/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=604800

# Its index is the exception, as it is for the models: the name never changes and the contents gain
# an entry every time a case is published.
/roads/index.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

# The frozen water of the same places, cached as the roads are, its index revalidated.
/water/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=604800

/water/index.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

# The frozen railways of the same places, as the water.
/railways/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=604800

/railways/index.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

# The night sky atlas tiles: one survey (2015), cut once. Cached hard; the index is revalidated in
# case the tiles are ever cut again at another resolution.
/light-pollution/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=604800

/light-pollution/index.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate

# The re-entries on record: a day of cache, like the orbital elements, since a rebuild from a newer
# CORDS export rewrites the latest years under the same names.
/reentries/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=86400

# The recorded fireballs: fetched by scenes embedded anywhere, a day of cache for the same reason.
/fireballs/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=86400

# The archived geomagnetic activity: fetched by scenes embedded anywhere, a day of cache for the same reason.
/kp/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=86400

# The recorded air traffic: fetched by scenes embedded anywhere, which showed an empty sky without it. A day of cache, the index
# revalidated since it gains a day each time one is archived.
/aircraft/*
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=86400

/aircraft/index.json
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=0, must-revalidate
`, "utf8")

    await writeFile(join(this.out, "robots.txt"),
      `User-agent: *\nAllow: /\nSitemap: ${Layout.ORIGIN}/sitemap.xml\n`, "utf8")

    await this.write404(layout)
  }

  /**
   * The only place the `ufoathome.org/<something>` convention still lives.
   *
   * Before this site existed the domain redirected to a single page of rr0.org, handing on whatever
   * path it was asked for as the observation to open — so links of that shape are already out
   * there. Reproducing that from a 404 page rather than from a redirect rule means it can never
   * shadow a real page of this site, whatever gets added later.
   *
   * It lands on the PLAYER, not the editor. Someone following a link of that shape was handed it to
   * SEE an account, not to change one — and the player says so on the page itself, so sending them
   * to the editor would have made the site contradict its own documentation.
   */
  private async write404(layout: Layout): Promise<void> {
    const player = layout.path(new PlayerPage().meta)
    await writeFile(join(this.out, "404.html"), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Not found — UFO@home</title>
<meta name="robots" content="noindex">
${ShareCard.META}
${Layout.ICON_LINKS}
<link rel="stylesheet" href="/style.css">
</head>
<body>
<main>
<section class="band hero">
  <div class="wrap">
    <h1>Nothing here.</h1>
    <p class="lede" id="message">This page does not exist. <a href="/">Start from the home page</a>,
      or go straight to <a href="${player}">the player</a>.</p>
  </div>
</section>
</main>
</body>
</html>
`, "utf8")
  }

  private async writeSitemap(layout: Layout): Promise<void> {
    const urls = this.pages.map(page => {
      const alternates = SITE_LANGUAGES
        .map((language: SiteLanguage) =>
          `    <xhtml:link rel="alternate" hreflang="${language}" href="${Layout.ORIGIN}${layout.fileUrl(page.meta, language)}"/>`)
        .join("\n")
      return `  <url>\n    <loc>${Layout.ORIGIN}${layout.path(page.meta)}</loc>\n${alternates}\n  </url>`
    }).join("\n")
    await writeFile(join(this.out, "sitemap.xml"),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
      "utf8")
  }
}

await new SiteBuilder().build()
